"""
ShortFactory — motion engine.

Turns still images into a continuous moving-camera sequence. This is the part
that replaces paid AI video clips: instead of $2.80 per 5-second clip we do
sub-pixel virtual camera moves on high-resolution stills, which for horror
reads *better* than generative video (no face/limb warping, total control of
pace, and the slow creeping push-in is the genre's signature move anyway).

Technique: per output frame we build an affine matrix mapping output pixels
back into the source image, so zoom/pan/roll are all continuous and
sub-pixel — no integer-step judder the way ffmpeg's zoompan gives you.
Frames are written as raw RGB24 to a pipe for ffmpeg to encode.

Public entry point: render(shots, spec, out_pipe)
"""
from __future__ import annotations

import math
import subprocess
from dataclasses import dataclass

import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None


# ---------------------------------------------------------------------------
# easing
# ---------------------------------------------------------------------------
def ease_in_out(t: float) -> float:
    """Smootherstep. Camera accelerates and settles instead of starting hard."""
    t = min(1.0, max(0.0, t))
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0)


# ---------------------------------------------------------------------------
# camera moves
#   zoom: multiplier on the source window (>1 = tighter crop = pushed in)
#   dx/dy: pan as a fraction of the visible window, + = move right/down
#   roll: degrees
# ---------------------------------------------------------------------------
MOVES = {
    "push_in":      dict(z0=1.00, z1=1.18, dx0=0, dx1=0,     dy0=0,     dy1=0,     r0=0,    r1=0),
    "push_in_hard": dict(z0=1.00, z1=1.34, dx0=0, dx1=0,     dy0=0,     dy1=0,     r0=0,    r1=0),
    "pull_out":     dict(z0=1.22, z1=1.00, dx0=0, dx1=0,     dy0=0,     dy1=0,     r0=0,    r1=0),
    "drift_left":   dict(z0=1.14, z1=1.18, dx0=0.07, dx1=-0.07, dy0=0,   dy1=0,     r0=0,    r1=0),
    "drift_right":  dict(z0=1.14, z1=1.18, dx0=-0.07, dx1=0.07, dy0=0,   dy1=0,     r0=0,    r1=0),
    "rise":         dict(z0=1.16, z1=1.12, dx0=0, dx1=0,     dy0=0.09,  dy1=-0.09, r0=0,    r1=0),
    "fall":         dict(z0=1.12, z1=1.16, dx0=0, dx1=0,     dy0=-0.09, dy1=0.09,  r0=0,    r1=0),
    # unease: zoom plus a touch of roll — reads as "something is wrong"
    "vertigo":      dict(z0=1.02, z1=1.26, dx0=0, dx1=0,     dy0=0,     dy1=0,     r0=-0.8, r1=0.9),
    "tilt_creep":   dict(z0=1.10, z1=1.22, dx0=-0.04, dx1=0.03, dy0=0.03, dy1=-0.03, r0=0.6, r1=-0.5),
}

# A default move order that keeps a sequence from feeling repetitive.
MOVE_CYCLE = ["push_in", "drift_right", "rise", "push_in_hard", "drift_left",
              "pull_out", "vertigo", "fall", "tilt_creep", "push_in"]


# Showing one still twice saves a paid image. The second time it is cropped
# tighter and off-centre, with a gentle move. shortcut: 1.25x means the crop is
# upscaled up to ~1.3x (slightly soft, hidden by grain); a still shown more than
# 4 times would repeat a framing.
REFRAME_ZOOM = 1.25
REFRAME_MOVES = ["push_in", "pull_out", "vertigo"]
REFRAME_FOCUS = [(-0.10, -0.08), (0.10, 0.10), (-0.08, 0.12)]


@dataclass
class Shot:
    image: str                  # path to the still
    start: float                # seconds on the master timeline
    dur: float                  # seconds, including its outgoing transition
    move: str = "push_in"
    move_scale: float = 1.0     # from the pacing preset
    handheld: float = 0.35      # 0 = locked off, 1 = very loose
    trans_in: float = 0.0       # dissolve length coming in
    zoom_boost: float = 1.0     # >1 = tighter crop; used when a still is shown again
    focus: tuple = (0.0, 0.0)   # crop centre shift (x, y), fraction of the window
    clip: str | None = None     # a generated video of this shot: played instead of a camera move on the still

    @property
    def end(self) -> float:
        return self.start + self.dur


# ---------------------------------------------------------------------------
# handheld shake: sum of incommensurate sines = smooth, non-repeating drift
# ---------------------------------------------------------------------------
def _handheld(t: float, seed: float) -> tuple[float, float, float]:
    a = math.sin(t * 0.47 + seed) * 0.6 + math.sin(t * 1.13 + seed * 2.1) * 0.3 \
        + math.sin(t * 2.31 + seed * 3.7) * 0.1
    b = math.cos(t * 0.53 + seed * 1.7) * 0.6 + math.cos(t * 1.27 + seed * 2.9) * 0.3 \
        + math.cos(t * 2.09 + seed * 4.3) * 0.1
    c = math.sin(t * 0.31 + seed * 5.1) * 0.7 + math.sin(t * 0.97 + seed * 1.3) * 0.3
    return a, b, c


class _Source:
    """A pre-conditioned source image: cropped to the target aspect and scaled
    to exactly the resolution the widest camera move needs — no more, so the
    affine transform stays fast."""

    def __init__(self, path: str, out_w: int, out_h: int):
        img = Image.open(path).convert("RGB")
        # cover-crop to target aspect
        tgt = out_w / out_h
        w, h = img.size
        if w / h > tgt:
            nw = int(round(h * tgt))
            img = img.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
        else:
            nh = int(round(w / tgt))
            img = img.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
        # Scale so that at the *loosest* framing we still have >= 1 source px
        # per output px, with 12% margin for pan and roll.
        need_w = int(round(out_w * 1.12))
        need_h = int(round(out_h * 1.12))
        if img.size[0] < need_w:
            img = img.resize((need_w, need_h), Image.LANCZOS)
        elif img.size[0] > need_w * 1.9:
            img = img.resize((int(need_w * 1.9), int(need_h * 1.9)), Image.LANCZOS)
        self.img = img
        self.w, self.h = img.size


def _frame(src: _Source, shot: Shot, p: float, out_w: int, out_h: int,
           seed: float, t_abs: float) -> Image.Image:
    """Render one frame of one shot at progress p in [0,1]."""
    m = MOVES.get(shot.move, MOVES["push_in"])
    e = ease_in_out(p)
    s = shot.move_scale

    # interpolate the move, scaled around its start so pacing changes the
    # amount of travel rather than the starting framing
    zoom = m["z0"] + (m["z1"] - m["z0"]) * e * s
    dx = (m["dx0"] + (m["dx1"] - m["dx0"]) * e) * s
    dy = (m["dy0"] + (m["dy1"] - m["dy0"]) * e) * s
    roll = (m["r0"] + (m["r1"] - m["r0"]) * e) * s

    if shot.handheld > 0:
        hx, hy, hr = _handheld(t_abs, seed)
        k = shot.handheld
        dx += hx * 0.006 * k
        dy += hy * 0.006 * k
        roll += hr * 0.18 * k

    zoom = max(1.0, zoom) * shot.zoom_boost
    # visible window in source pixels
    win_w = src.w / (1.12 * zoom)
    win_h = src.h / (1.12 * zoom)
    cx = src.w / 2.0 + (dx + shot.focus[0]) * win_w
    cy = src.h / 2.0 + (dy + shot.focus[1]) * win_h
    th = math.radians(roll)
    cos_t, sin_t = math.cos(th), math.sin(th)
    # keep the whole rotated window inside the source (its bounding box, +1 px
    # for the filter). Without the roll term a window pressed against an edge
    # showed a black corner sliver, e.g. the end of "rise" with rapid pacing.
    hx = (win_w * abs(cos_t) + win_h * abs(sin_t)) / 2 + 1
    hy = (win_w * abs(sin_t) + win_h * abs(cos_t)) / 2 + 1
    cx = min(max(cx, hx), src.w - hx)
    cy = min(max(cy, hy), src.h - hy)

    sx = win_w / out_w          # source px per output px
    sy = win_h / out_h

    a = cos_t * sx
    b = -sin_t * sy
    d = sin_t * sx
    e2 = cos_t * sy
    c = cx - (a * out_w / 2 + b * out_h / 2)
    f = cy - (d * out_w / 2 + e2 * out_h / 2)

    return src.img.transform((out_w, out_h), Image.AFFINE,
                             (a, b, c, d, e2, f), resample=Image.BILINEAR)


def plan_shots(images: list[str], total: float, pacing: dict,
               beat_times: list[float] | None = None,
               clips: dict[int, str] | None = None) -> list[Shot]:
    """Lay images out across `total` seconds.

    If beat_times is given (narration beat boundaries from the word timings),
    cuts land on those instead of on a fixed grid — which is what makes the
    picture feel like it is following the story rather than running beside it.
    """
    n = len(images)
    trans = pacing["trans_sec"]
    if beat_times and len(beat_times) >= n + 1:
        bounds = beat_times[: n + 1]
        bounds[-1] = total
    else:
        step = total / n
        bounds = [i * step for i in range(n)] + [total]

    shots: list[Shot] = []
    uses: dict[str, int] = {}
    for i, path in enumerate(images):
        start = bounds[i]
        end = bounds[i + 1]
        # each shot runs to the next cut, plus the overlap it dissolves across
        dur = (end - start) + (trans if i < n - 1 else 0.0)
        uses[path] = uses.get(path, 0) + 1          # 1 = first time this still is shown
        move, boost, focus = MOVE_CYCLE[i % len(MOVE_CYCLE)], 1.0, (0.0, 0.0)
        if uses[path] > 1:   # shown again: tighter and off-centre, so it reads as a new shot
            # +index of the still: neighbouring re-used stills do not all get the same look
            r = (uses[path] - 2 + list(uses).index(path)) % len(REFRAME_FOCUS)
            move, boost, focus = REFRAME_MOVES[r], REFRAME_ZOOM, REFRAME_FOCUS[r]
        shots.append(Shot(
            image=path, start=start, dur=max(dur, 0.6),
            move=move,
            move_scale=pacing["move_scale"],
            handheld=0.35,
            trans_in=trans if i > 0 else 0.0,
            zoom_boost=boost, focus=focus,
            clip=(clips or {}).get(i),
        ))
    return shots


def _clip_frames(path: str, out_w: int, out_h: int, fps: int, dur: float):
    """The frames of a generated clip, cropped to cover out_w x out_h. A clip shorter than its
    shot holds its last frame; a longer one is cut. Yields forever, so the caller needs no count."""
    cmd = ["ffmpeg", "-v", "error", "-i", path, "-t", f"{dur:.3f}", "-vf",
           f"fps={fps},scale={out_w}:{out_h}:force_original_aspect_ratio=increase,"
           f"crop={out_w}:{out_h},tpad=stop_mode=clone:stop_duration={dur:.3f}",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    size, last = out_w * out_h * 3, None
    try:
        while (buf := proc.stdout.read(size)) and len(buf) == size:
            last = Image.frombytes("RGB", (out_w, out_h), buf)
            yield last
        if last is None:
            raise SystemExit(f"cannot read the clip {path}")
        while True:
            yield last
    finally:
        proc.kill()
        proc.wait()


def render(shots: list[Shot], out_w: int, out_h: int, fps: int,
           total: float, out_pipe, log=lambda *_: None) -> int:
    """Render the whole timeline as raw RGB24 frames into out_pipe."""
    srcs, clips = {}, {}
    for s in shots:
        if not s.clip and s.image not in srcs:
            srcs[s.image] = _Source(s.image, out_w, out_h)

    n_frames = int(round(total * fps))
    seeds = {s.image: (i * 7.31) % 10 for i, s in enumerate(shots)}

    for fi in range(n_frames):
        t = fi / fps
        # which shots are live at t
        live = [s for s in shots if s.start - 1e-6 <= t < s.end]
        if not live:
            live = [min(shots, key=lambda s: abs(s.start - t))]

        rendered = []
        for s in live:
            p = (t - s.start) / s.dur if s.dur > 0 else 0.0
            if s.clip:
                if id(s) not in clips:
                    clips[id(s)] = _clip_frames(s.clip, out_w, out_h, fps, s.dur)
                rendered.append((s, next(clips[id(s)])))
            else:
                rendered.append((s, _frame(srcs[s.image], s, p, out_w, out_h,
                                           seeds[s.image], t)))

        if len(rendered) == 1:
            frame = rendered[0][1]
        else:
            # dissolve: newest shot fades in over its trans_in
            rendered.sort(key=lambda r: r[0].start)
            base = np.asarray(rendered[0][1], dtype=np.float32)
            for s, img in rendered[1:]:
                tr = s.trans_in if s.trans_in > 0 else 1e-6
                w = min(1.0, max(0.0, (t - s.start) / tr))
                w = ease_in_out(w)
                top = np.asarray(img, dtype=np.float32)
                base = base * (1.0 - w) + top * w
            frame = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8))

        out_pipe.write(frame.tobytes())
        if fi % (fps * 10) == 0:
            log(f"  motion: {t:5.1f}s / {total:.1f}s")

    for g in clips.values():
        g.close()
    return n_frames
