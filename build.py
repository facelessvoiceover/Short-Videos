#!/usr/bin/env python3
"""
ShortFactory — assembler.

    python3 build.py briefs/demo01.json

Takes a brief (criteria + script + voiceover + stills + word timings) and
produces one upload-ready vertical MP4 with motion, grade, film emulation,
burned word-synced captions and a ducked sound bed. No further editing.

Pipeline:
    word timings ─► beat cut points ─► shot plan
    stills       ─► motion engine ─► raw frames ─┐
                                                 ├─► ffmpeg (grade, grain,
    VO + procedural bed ─► ducked mix ─► wav ────┘    vignette, flicker,
    word timings ─► ASS captions ────────────────┘    captions) ─► MP4
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import time
import wave

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import audio as A              # noqa: E402
import captions as C           # noqa: E402
import config as CFG           # noqa: E402
import motion as M             # noqa: E402

ROOT = os.path.dirname(os.path.abspath(__file__))


def log(*a):
    print(*a, flush=True)


def run(cmd: list[str], **kw) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, check=True, capture_output=True, text=True, **kw)


# ---------------------------------------------------------------------------
# audio I/O without extra dependencies — decode via ffmpeg into numpy
# ---------------------------------------------------------------------------
def decode_audio(path: str, sr: int = A.SR) -> np.ndarray:
    p = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-acodec",
         "pcm_f32le", "-ac", "2", "-ar", str(sr), "-"],
        check=True, capture_output=True)
    return np.frombuffer(p.stdout, dtype=np.float32).reshape(-1, 2).copy()


def write_wav(path: str, x: np.ndarray, sr: int = A.SR) -> None:
    pcm = np.clip(x, -1.0, 1.0)
    pcm = (pcm * 32767.0).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())


# ---------------------------------------------------------------------------
# filter chain
# ---------------------------------------------------------------------------
def video_filters(style: dict, ass_path: str | None, w: int, h: int) -> str:
    f = []
    if style.get("grade"):
        f.append(style["grade"])

    bloom = float(style.get("bloom", 0))
    if bloom > 0.01:
        # Halation: screen a blurred copy back over the image.
        # The blur runs at quarter resolution — 16x fewer pixels for a result
        # that is visually identical at this radius, and it takes the filter
        # graph from ~6 fps to real time.
        f.append(f"split[bl_a][bl_b];"
                 f"[bl_b]scale=iw/4:ih/4,gblur=sigma=6,"
                 f"scale={w}:{h}:flags=bicubic[bl_c];"
                 f"[bl_a][bl_c]blend=all_mode=screen:all_opacity={bloom:.3f}")

    flick = float(style.get("flicker", 0))
    if flick > 0.001:
        # two incommensurate rates = mains hum, not a strobe
        expr = (f"{flick:.4f}*sin(2*PI*t*9.3)"
                f"+{flick * 0.55:.4f}*sin(2*PI*t*23.7)"
                f"+{flick * 0.3:.4f}*sin(2*PI*t*61.0)")
        f.append(f"eq=brightness='{expr}':eval=frame")

    van = float(style.get("vignette", 0))
    if van > 0.01:
        # vignette's angle: smaller angle = stronger darkening
        ang = 3.14159 / (2.0 + (1.0 - van) * 5.0)
        f.append(f"vignette=angle={ang:.4f}")

    grain = int(style.get("grain", 0))
    if grain > 0:
        f.append(f"noise=alls={grain}:allf=t+u")

    f.append("unsharp=5:5:0.35:5:5:0.0")

    if ass_path:
        esc = ass_path.replace("\\", "\\\\").replace(":", "\\:").replace("'", "\\'")
        f.append(f"ass='{esc}'")

    f.append("format=yuv420p")
    return ",".join(f)


def check_stills(images: list[str], W: int, H: int) -> None:
    """Warn before the slow render about stills that will come out soft or lose
    most of their picture, e.g. generated at the wrong size (README gotcha 3)."""
    for path in dict.fromkeys(images):
        w, h = Image.open(path).size
        a, tgt = w / h, W / H
        kept = min(a / tgt, tgt / a)                    # share of the picture left after the crop
        up = W * 1.12 / (h * tgt if a > tgt else w)     # > 1: the crop is enlarged, so it is soft
        notes = []
        if kept < 0.9:
            notes.append(f"{(1 - kept) * 100:.0f}% of the picture is cropped away")
        if up > 1.0:
            notes.append(f"enlarged {up:.1f}x (soft)")
        if notes:
            log(f"      !! {os.path.basename(path)} is {w}x{h}: {', '.join(notes)}. "
                f"Generated at the wrong size? (README gotcha 3)")


# ---------------------------------------------------------------------------
# main
# ---------------------------------------------------------------------------
def build(brief_path: str, check_only: bool = False) -> str:
    t_start = time.time()
    with open(brief_path) as fh:
        brief = json.load(fh)

    crit = {**CFG.DEFAULTS, **brief.get("criteria", {})}
    plat = CFG.PLATFORMS[crit["platform"]]
    style = CFG.VISUAL_STYLES[crit["visual_style"]]
    cap_style = CFG.CAPTION_STYLES[crit["caption_style"]]
    pacing = CFG.PACING[crit["pacing"]]
    bed = CFG.SOUND_BEDS[crit["sound_bed"]]
    q = CFG.QUALITY[crit.get("quality", "high")]

    W, H, FPS = plat["w"], plat["h"], plat["fps"]
    vid_id = brief.get("id", "short")
    work = os.path.join(ROOT, "work", vid_id)
    outdir = os.path.join(ROOT, "out")
    os.makedirs(work, exist_ok=True)
    os.makedirs(outdir, exist_ok=True)

    def p(rel: str) -> str:
        return rel if os.path.isabs(rel) else os.path.join(ROOT, rel)

    vo_path = p(brief["vo_file"])
    images = [p(x) for x in brief["images"]]
    missing = [x for x in images + [vo_path] if not os.path.exists(x)]
    if missing:
        raise SystemExit("missing inputs:\n  " + "\n  ".join(missing))

    # --- timing -------------------------------------------------------------
    vo = decode_audio(vo_path)
    vo_sec = len(vo) / A.SR
    tail = float(brief.get("tail_sec", 1.6))      # breathing room after the last word
    total = vo_sec + tail
    if total > plat["max_sec"]:
        raise SystemExit(f"video would be {total:.1f}s, over the {plat['max_sec']}s limit "
                         f"for platform '{crit['platform']}'. Shorten the script or pick "
                         f"another platform.")
    log(f"[1/6] voiceover {vo_sec:.2f}s  ->  timeline {total:.2f}s  "
        f"({W}x{H} @ {FPS}fps)")

    words: list[dict] = []
    wf = brief.get("words_file")
    if wf and os.path.exists(p(wf)):
        with open(p(wf)) as fh:
            words = C.words_from_scribe(json.load(fh))
    if words:
        log(f"      {len(words)} word timings loaded "
            f"(last word ends {words[-1]['end']:.2f}s)")
    else:
        log("      no word timings — captions will be skipped")

    # --- shot plan ----------------------------------------------------------
    beats = C.beat_times(words, len(images)) if words else []
    clips = {int(k) - 1: p(v) for k, v in brief.get("clips", {}).items()}
    for i, f in list(clips.items()):
        if not os.path.exists(f):       # a clip that failed or was skipped: the still plays instead
            log(f"!! shot {i + 1}: clip {os.path.basename(f)} is missing, its still plays instead")
            del clips[i]
    shots = M.plan_shots(images, total, pacing, beats or None, clips)
    cut_marks = [s.start for s in shots[1:]]
    check_stills(images, W, H)
    log("[2/6] shot plan")
    for i, s in enumerate(shots):
        log(f"      {i + 1:02d} {s.start:6.2f}s +{s.dur:5.2f}s  {'clip' if s.clip else s.move:<13} "
            f"{os.path.basename(s.clip or s.image)}")

    # --- captions -----------------------------------------------------------
    ass_path = None
    if words and not cap_style.get("disabled"):
        hook = brief.get("hook_words", 0)
        ass = C.build_ass(words, cap_style, style["accent"], W, H,
                          plat["caption_y"], hook_words=hook)
        ass_path = os.path.join(work, "captions.ass")
        with open(ass_path, "w") as fh:
            fh.write(ass)
        n_lines = ass.count("Dialogue:")
        log(f"[3/6] captions: {n_lines} events, style={crit['caption_style']}")
    else:
        log("[3/6] captions: skipped")

    # ffmpeg silently swaps in another font when this one is missing, and the
    # machine is rebuilt often. shortcut: skipped where fc-list does not exist.
    font = cap_style.get("font")
    if (ass_path and font and shutil.which("fc-list")
            and font.lower() not in run(["fc-list"]).stdout.lower()):
        raise SystemExit(f"caption font '{font}' is not installed; ffmpeg would "
                         f"silently use another font. Install it or pick another "
                         f"caption style.")

    if check_only:
        log("check done, nothing rendered. Fix any '!!' lines above before a real build.")
        return ""

    # --- audio --------------------------------------------------------------
    final_beat = shots[-1].start if len(shots) > 1 else None
    bed_buf = A.build_bed(total, bed, cut_marks, final_beat,
                          seed=brief.get("seed", 7))
    vo_pad = np.zeros((int(total * A.SR), 2), dtype=np.float32)
    vo_pad[:len(vo)] = vo
    mix = A.duck_and_mix(vo_pad, bed_buf,
                         bed_db=float(brief.get("bed_db", -4.0)))
    mix_path = os.path.join(work, "mix.wav")
    write_wav(mix_path, mix)
    log(f"[4/6] audio: bed={crit['sound_bed']}, {len(cut_marks)} stingers, "
        f"ducked under VO -> {os.path.basename(mix_path)}")

    # --- render -------------------------------------------------------------
    out_path = os.path.join(outdir, f"{vid_id}.mp4")
    vf = video_filters(style, ass_path, W, H)
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
        "-r", str(FPS), "-i", "-",
        "-i", mix_path,
        "-filter_complex", f"[0:v]{vf}[v]",
        "-map", "[v]", "-map", "1:a",
        # Film grain is incompressible, so an uncapped CRF ballooned the first
        # build to 248 MB. Capped VBR keeps it in the range the platforms
        # actually want (they re-encode anyway) and uploads fast on mobile.
        "-c:v", "libx264", "-preset", q["preset"], "-crf", str(q["crf"]),
        "-maxrate", q["maxrate"], "-bufsize", q["bufsize"],
        "-profile:v", "high", "-level", "4.1", "-g", str(FPS * 2),
        "-x264-params", "ref=3:bframes=3",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
        "-movflags", "+faststart",
        "-shortest", out_path,
    ]
    log(f"[5/6] rendering {int(total * FPS)} frames through ffmpeg...")
    log(f"      vf: {vf[:110]}...")

    # stderr goes to a file, not a pipe: a pipe nobody reads fills up at 64 KB
    # and freezes ffmpeg (and so this script) on any render longer than ~5 min.
    log_path = os.path.join(work, "ffmpeg.log")
    with open(log_path, "w") as ff_log:
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=ff_log)
        try:
            M.render(shots, W, H, FPS, total, proc.stdin, log=log)
            proc.stdin.close()
        except BrokenPipeError:
            pass
        rc = proc.wait()
    with open(log_path, errors="replace") as fh:
        err = fh.read()
    if rc != 0:
        raise SystemExit(f"ffmpeg failed ({rc}):\n{err[-4000:]}")
    if err.strip():
        log("      ffmpeg: " + err.strip().splitlines()[-1][:160])

    # --- verify -------------------------------------------------------------
    probe = run(["ffprobe", "-v", "error", "-show_entries",
                 "format=duration,size,bit_rate",
                 "-show_entries", "stream=codec_name,width,height,r_frame_rate,"
                                  "channels,sample_rate,nb_frames",
                 "-of", "json", out_path])
    info = json.loads(probe.stdout)
    dur = float(info["format"]["duration"])
    size_mb = int(info["format"]["size"]) / 1e6
    log(f"[6/6] done in {time.time() - t_start:.0f}s")
    log(f"      {out_path}")
    log(f"      {dur:.2f}s, {size_mb:.1f} MB")
    for s in info["streams"]:
        log(f"      {s.get('codec_name')} {s.get('width', '')}x{s.get('height', '')} "
            f"{s.get('r_frame_rate', '')} {s.get('channels', '')}ch "
            f"{s.get('sample_rate', '')}")
    return out_path


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--check"]
    usage = ("usage: build.py briefs/<brief>.json [--check]   "
             "(--check tests the inputs in seconds and renders nothing)")
    if args[:1] in (["-h"], ["--help"]):
        print(usage)
        raise SystemExit
    if not args:
        raise SystemExit(usage)
    build(args[0], check_only="--check" in sys.argv)
