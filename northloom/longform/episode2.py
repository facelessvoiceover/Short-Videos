"""Long-form renderer v2 (owner feedback 14 Dec 2026): no pencil pre-sketch. Per scene the line drawing is drawn
stroke by stroke in a soft dark brown (not harsh black), then transparent watercolor blooms into it while the warm
paper stays visible; soft paper wipe between scenes. Images: ink line + light watercolor, generated in colour.
Interview 21 Dec 2026: optional  "style": "oil"  in episode.json = oil-painting scenes (ink sketch drawn stroke by stroke on paper,
then the finished painting blooms in); optional "subs": "<scene>.subs.json" per scene = burned-in subtitles (see make_scene.py).
Owner 29 Dec 2026: optional "verse" per scene = Bible verse to read along on a faded painting (vers.py); optional "clip" = Vivix video of the finished
painting (already matched to it by schaerfe.py), played after the painting is drawn and coloured, never during a verse.
Owner 2 Jan 2027, from Folge 10: optional "bilder" per scene = several paintings with hard cuts, each a moving clip or a slow push-in (class Bilder);
"hart" = no paper wipe at the end because the next scene starts moving; top level "fps" 24 (speed of the clips) and "crf".
Usage: python3 episode2.py [episode.json] [preview_seconds,...] [noaudio]"""
import json, os, shutil, signal, subprocess, sys, tempfile, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
from skimage.morphology import skeletonize
import vers

W, H, FPS = 1920, 1080, 30
FONTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fonts')      # works wherever the repo is cloned
FONT = os.path.join(FONTS, 'CG600.ttf')
FONT_I = os.path.join(FONTS, 'CG500i.ttf')
args = [a for a in sys.argv[1:]]
cfg = json.load(open(next((a for a in args if a.endswith('.json')), 'episode.json')))
FPS = cfg.get('fps', FPS)
STYLE = cfg.get('style', 'watercolor')           # 'watercolor' (Folge 1-4) or 'oil' (new look, owner interview 21 Dec 2026)
rng = np.random.default_rng(3)
INK = np.array([40, 46, 58], np.float32)            # BGR dark warm brown, softer than black
WASH = 0.8                                          # watercolour strength (1 = as generated)

n1 = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.2) * 3.0
g = cv2.resize(cv2.GaussianBlur(rng.normal(0, 1, (H // 8, W // 8)).astype(np.float32), (0, 0), 2), (W, H)) * 2.5
GRAIN = (n1 + g)[..., None]
PAPER = np.clip(np.full((H, W, 3), (221, 236, 245), np.float32) + GRAIN, 0, 255).astype(np.uint8)   # warm cream #F5ECDD


def make_paper(tone):
    return np.clip(np.full((H, W, 3), tone, np.float32) + GRAIN, 0, 255).astype(np.uint8)


def smooth_noise(seed):
    r = np.random.default_rng(seed); acc = np.zeros((H // 4, W // 4), np.float32)
    for s, a in ((6, 1.0), (14, 0.6), (30, 0.4)):
        acc += cv2.GaussianBlur(r.normal(0, 1, acc.shape).astype(np.float32), (0, 0), s) * a * s / 6
    acc = (acc - acc.min()) / (np.ptp(acc) + 1e-6)
    return cv2.resize(acc, (W, H))


def patch_arrival(seed, n=11):
    """Oil style, owner 21 Dec 2026: colour appears as random patches that pop up at different moments and spread over the whole picture.
    Returns an arrival-time map A in [0, 1] (H x W): a patch seed starts at its own random time, grows outwards at its own speed with an organic,
    noise-warped edge, neighbouring patches merge; the last pixel is reached at 1.0."""
    h, w = H // 4, W // 4
    r = np.random.default_rng(seed + 7)
    pts = []
    for _ in range(600):                                          # random seeds, not too close to each other
        if len(pts) >= n: break
        p = (r.uniform(0.04, 0.96) * w, r.uniform(0.06, 0.94) * h)
        if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > (0.16 * w) ** 2 for q in pts): pts.append(p)
    start = r.uniform(0.0, 0.5, len(pts)); start[int(np.argmin(start))] = 0.0
    speed = r.uniform(0.75, 1.3, len(pts))
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    n1 = cv2.resize(smooth_noise(seed + 11), (w, h), interpolation=cv2.INTER_AREA)
    n2 = cv2.resize(smooth_noise(seed + 23), (w, h), interpolation=cv2.INTER_AREA)
    warp = 0.62 + 0.76 * n1                                       # lobes and fingers: the patch edge runs faster where the paper is "thirsty"
    A = np.full((h, w), 1e9, np.float32)
    for (px, py), s0, v in zip(pts, start, speed):
        d = np.sqrt((xx - px) ** 2 + (yy - py) ** 2) * warp
        A = np.minimum(A, s0 + d / (v * 0.9 * w))
    A += 0.05 * (n2 - 0.5)                                        # ragged, watery rim
    A = (A - A.min()) / (np.ptp(A) + 1e-6)
    rk = np.argsort(np.argsort(A.ravel())).reshape(A.shape).astype(np.float32) / (A.size - 1)
    A = 0.3 * A + 0.7 * rk                      # monotonic: same patch shapes, but the covered area grows evenly over the whole entry time
    return cv2.resize(cv2.GaussianBlur(A, (0, 0), 1.5), (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32)


def text_card(lines, tone=(221, 236, 245)):
    im = Image.new('RGB', (W, H), tuple(int(x) for x in tone[::-1])); d = ImageDraw.Draw(im)
    for t, s, y, it, col in lines:
        f = ImageFont.truetype(FONT_I if it else FONT, s)
        w = d.textlength(t, font=f)
        while w > W - 240 and s > 40:        # long titles shrink to fit, never run off the card
            s -= 4; f = ImageFont.truetype(FONT_I if it else FONT, s); w = d.textlength(t, font=f)
        d.text(((W - w) / 2, y), t, font=f, fill=col)
    return cv2.cvtColor(np.array(im), cv2.COLOR_RGB2BGR)


def stroke_path(lmask, min_small=8):
    skel = skeletonize(lmask).astype(np.uint8)
    n, lab, st, ce = cv2.connectedComponentsWithStats(skel, connectivity=8)
    big = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] >= 250]
    small = [i for i in range(1, n) if min_small <= st[i, cv2.CC_STAT_AREA] < 250]
    focus = ce[max(big, key=lambda i: st[i, cv2.CC_STAT_AREA])] if big else np.array([W / 2, H / 2])
    comps = sorted(big, key=lambda i: np.linalg.norm(ce[i] - focus)) + sorted(small, key=lambda i: (ce[i][1] // 150, ce[i][0]))
    nb = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    path = []; seen = np.zeros(skel.shape, bool)
    for c in comps:
        x, y, w, h = st[c, :4]
        ys, xs = np.nonzero(lab[y:y + h, x:x + w] == c)
        pts = set(zip((ys + y).tolist(), (xs + x).tolist()))
        deg = {p: sum((p[0] + dy, p[1] + dx) in pts for dy, dx in nb) for p in pts}
        stack = [min(pts, key=lambda p: (deg[p], p[1]))]
        while stack:
            p = stack.pop()
            if seen[p]: continue
            seen[p] = True; path.append(p)
            for dy, dx in nb:
                q = (p[0] + dy, p[1] + dx)
                if q in pts and not seen[q]: stack.append(q)
    return np.array(path, np.int32)


def ease(x): return 0.5 - 0.5 * np.cos(np.pi * min(max(x, 0.0), 1.0))


def weg(f, paper, x, fade):
    """End of a scene: soft paper wipe from the left, or the whole picture fades."""
    e = ease(x) * (W + 600) - 300
    wv = np.clip((e - np.arange(W, dtype=np.float32)) / 300, 0, 1).astype(np.float32)
    if fade: wv = np.full(W, ease(x), np.float32)
    wm = np.ascontiguousarray(np.broadcast_to(wv, (H, W)))
    return cv2.blendLinear(paper, f, wm, 1 - wm)


class Scene:
    """col: final colour image (BGR, W x H). t: draw lines in [T0,T1], bloom colour in [T1-0.3, T2], hold, wipe."""
    def __init__(self, col, dur, T1, T2, wipe=1.5, seed=0, oil=False, fade=False):
        self.fade = fade                              # Schnittplatz: ganzes Bild ausblenden statt wischen
        col = cv2.resize(col, (W, H), interpolation=cv2.INTER_CUBIC)
        gray = cv2.cvtColor(col, cv2.COLOR_BGR2GRAY)
        if oil:
            # oil painting: only the main contours are drawn as ink sketch on paper, the finished painting then blooms in unchanged
            ed = cv2.dilate(cv2.Canny(cv2.GaussianBlur(gray, (0, 0), 2.2), 22, 70), np.ones((3, 3), np.uint8))
            self.L = cv2.GaussianBlur(ed.astype(np.float32) / 255, (0, 0), 0.6)
            self.paper = PAPER
            self.path = stroke_path(self.L > 0.35, 30) // 2
            Lp = self.L[..., None]
            self.lines_img = np.clip(self.paper - (self.paper - INK) * Lp * 0.88, 0, 255).astype(np.uint8)
            self.col = col
            # gentle colour entry (owner 21 Dec 2026): first a soft warm monochrome underpainting, then the colours follow slowly
            gw = cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR).astype(np.float32) * np.array([0.80, 0.92, 1.0], np.float32)
            under = 0.82 * gw + 0.18 * col.astype(np.float32) + 18
            self.under = np.clip(0.5 * under + 0.5 * self.paper.astype(np.float32), 0, 255).astype(np.uint8)    # light, warm halo (no dark smoke)
            self.arrival = patch_arrival(seed)        # colour patches: random spots that spread over the whole picture (owner 21 Dec 2026, 2nd feedback)
        else:
            bright = gray > np.percentile(gray, 85)
            # text cards have a flat background: ">" finds no pixel, tone becomes NaN and the colour layer turns BLACK
            # (bug in Folge 1 and 2, title card unreadable, fixed 21 Dec 2026)
            if not bright.any(): bright = gray >= np.percentile(gray, 85)
            tone = np.median(col[bright], axis=0).astype(np.float32)
            self.paper = PAPER
            bh = cv2.morphologyEx(gray, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))).astype(np.float32)
            dark = np.clip((170 - gray.astype(np.float32)) / 90, 0, 1)
            L = np.clip(bh / 55, 0, 1) * np.clip(dark * 1.6, 0, 1)
            L[L < 0.12] = 0
            self.L = cv2.GaussianBlur(L, (0, 0), 0.6)
            self.path = stroke_path(L > 0.35) // 2
            Lp = self.L[..., None]
            self.lines_img = np.clip(self.paper - (self.paper - INK) * Lp * 0.88, 0, 255).astype(np.uint8)
            # watercolour layer moved onto our warm paper and kept light, then our soft ink lines on top
            ratio = np.clip(col.astype(np.float32) / np.maximum(tone, 1), 0, 1.05)
            wash = self.paper.astype(np.float32) * (1 - WASH + WASH * ratio)
            self.col = np.clip(wash - (wash - INK) * Lp * 0.88, 0, 255).astype(np.uint8)
        self.oil, self.leben = oil, None
        self.noise = smooth_noise(seed)
        self.dur, self.wipe, self.T0, self.T1, self.T2 = dur, wipe, 0.4, T1, T2
        self.rev = np.zeros((H // 2, W // 2), np.uint8); self.dink = 0; self.lastkey = None; self.last = None

    def frame(self, t):
        N = len(self.path)
        k = int(N * min(max((t - self.T0) / (self.T1 - self.T0), 0), 1))
        c = min(max((t - (self.T1 - 0.3)) / (self.T2 - self.T1 + 0.3), 0), 1)
        wipe_t = t - (self.dur - self.wipe)
        # cache key: during the colour entry EVERY video frame is computed (owner 21 Dec 2026: the colour spread must run smoothly, not
        # in steps; the old key round(c*FPS*2) changed only ~6 times per second, so 4 of 5 frames were identical copies)
        anim = (self.T1 - 0.3) <= t <= self.T2 + 1.0 / FPS
        if self.leben and c > 0:
            neu = self.leben.zu(int(round(t * FPS)))
            if neu is not None: self.col, anim = neu, True
        key = (k, round(t * FPS) if anim else None, wipe_t > 0 and round(wipe_t * FPS))
        if key == self.lastkey: return self.last
        for p in self.path[self.dink:k:2]: cv2.circle(self.rev, (int(p[1]), int(p[0])), 3, 255, -1)
        self.dink = max(self.dink, k)
        r = cv2.resize(cv2.GaussianBlur(self.rev, (3, 3), 0), (W, H)).astype(np.float32) / 255
        fin = min(max((t - (self.T1 - 0.3)) / 0.8, 0), 1)
        if fin > 0: r = r + (1 - r) * np.float32(ease(fin))
        f = cv2.blendLinear(self.lines_img, self.paper, r, 1 - r)
        if c > 0 and self.oil:
            # oil painting: colour patches pop up at random spots and flow over the whole picture; a soft warm underpainting runs just ahead
            # of the colour at every patch rim, so the paint seems to be mixed in
            p = 0.75 * c + 0.25 * ease(c); pu = min(p * 1.14, 1.0)     # nearly linear: patches show up from the first second and keep spreading until the end
            su, sc_ = 0.12, 0.12
            m = np.clip((pu * (1 + su) - self.arrival) / su, 0, 1).astype(np.float32)
            f = cv2.blendLinear(self.under, f, m, 1 - m)
            m = np.clip((p * (1 + sc_) - self.arrival) / sc_, 0, 1).astype(np.float32)
            f = cv2.blendLinear(self.col, f, m, 1 - m)
        elif c > 0:
            # watercolour soaks in: soft fronts driven by smooth noise
            m = np.clip((ease(c) * 1.35 - self.noise) / 0.35, 0, 1).astype(np.float32)
            f = cv2.blendLinear(self.col, f, m, 1 - m)
        if wipe_t > 0: f = weg(f, self.paper, wipe_t / self.wipe, self.fade)
        self.last, self.lastkey = f, key
        return f


def dur(f): return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))


class MitVers:
    """A scene whose Bible verses are shown as text on a faded painting; the drawn picture pauses meanwhile."""
    def __init__(self, sc, buch, dur, wipe, fade):
        self.sc, self.buch, self.dur, self.wipe, self.fade = sc, buch, dur, wipe, fade
        sc.dur = 1e9                                  # the wipe is done here, over picture or verse

    def frame(self, t):
        d = self.buch.deck(t); self.sc.t = t
        f = self.buch.ueber(self.sc.frame(self.buch.uhr(t)) if d < 1 else None, t)
        x = t - (self.dur - self.wipe)
        return weg(f, PAPER, x / self.wipe, self.fade) if x > 0 and self.wipe else f


class Bilder:
    """Several paintings in one scene with hard cuts. Each runs as a clip from its first frame; without a clip the camera slowly moves towards it.
    li: [{"t": second of the scene, "bild", "clip"?, "gemalt"?, "schon"?}]. frame(u): u = picture clock, it stands still during a verse (self.t = real time)."""
    def __init__(self, sc, li, dur, wipe, fade):
        self.sc, self.li, self.dur, self.wipe, self.fade, self.n, self.t, self.p = sc, li, dur, wipe, fade, -1, None, None
        self.papier = 0.0                             # a scene that begins with a verse comes from paper, no flash of the painting

    def start(self, n, u):
        x = self.li[n]; self.n, self.u0, self.i = n, u - x.get('schon', 0), -1
        if self.p: self.p.kill(); self.p.wait(); self.p = None
        self.im = self.stand = cv2.resize(cv2.imread(x['bild']), (W, H), interpolation=cv2.INTER_LANCZOS4)
        if x.get('clip'): self.p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', x['clip'], '-vf', f'fps={FPS},scale={W}:{H}:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE, bufsize=W * H * 3)

    def frame(self, u):
        t = u if self.t is None else self.t
        n = max([i for i, x in enumerate(self.li) if x['t'] <= t + 1e-3] or [0])
        if self.li[n].get('gemalt') and self.sc: f = self.sc.frame(u)
        else:
            if n != self.n: self.start(n, u)
            s = u - self.u0
            if self.p:
                while self.i < round(s * FPS):
                    roh = self.p.stdout.read(W * H * 3); self.i += 1
                    if len(roh) < W * H * 3: break                                   # clip over: its last frame stays
                    self.im = np.frombuffer(roh, np.uint8).reshape(H, W, 3)
                f = self.im
            else: f = zoomed(self.stand, 1.02 + 0.008 * s)
        if t < self.papier: f = PAPER
        x = t - (self.dur - self.wipe)
        return weg(f, PAPER, x / self.wipe, self.fade) if x > 0 and self.wipe and self.dur < 1e8 else f


CLIPS = {}         # segment index -> (video file, first frame on the picture's clock): Vivix animation of the finished painting
LEBEN = {}         # segment index -> Leser: finished picture with free motion (leben.py, owner 24 Dec 2026)
EXTRA = {}         # segment index -> scene entry with values from the cutting list (nl.py bauen, northloom/schnitt.py)
SUBS = {}          # segment index -> list of subtitle cues [start, end, text] (seconds from scene audio start)
SUB_CACHE = {}


def sub_band(text):
    """Subtitle as a dark rounded box with cream text at the bottom of the picture: returns (y0, alpha HxWx1, bgr)."""
    if text in SUB_CACHE: return SUB_CACHE[text]
    size = 46; f = ImageFont.truetype(FONT, size); probe = ImageDraw.Draw(Image.new('RGB', (10, 10)))
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if probe.textlength(t, font=f) > W - 420 and cur: lines.append(cur); cur = w
        else: cur = t
    lines.append(cur)
    lh = size + 14; bw = int(max(probe.textlength(l, font=f) for l in lines)) + 80; bh = lh * len(lines) + 36
    x0, y0 = (W - bw) // 2, H - 70 - bh
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((x0, y0, x0 + bw, y0 + bh), 22, fill=(24, 20, 17, 170))
    for i, l in enumerate(lines):
        d.text(((W - probe.textlength(l, font=f)) / 2, y0 + 18 + i * lh), l, font=f, fill=(250, 243, 228, 255))
    a = np.array(im)[max(y0 - 4, 0):]
    res = (max(y0 - 4, 0), a[..., 3:4].astype(np.float32) / 255, a[..., 2::-1].astype(np.float32))
    if len(SUB_CACHE) > 3: SUB_CACHE.clear()      # keep memory small: only the current cue is needed
    SUB_CACHE[text] = res
    return res


def zoomed(fr, z):
    """Langsamer Zoom auf die Bildmitte (Schnittplatz)."""
    if z == 1: return fr
    return cv2.warpAffine(fr, np.float32([[z, 0, W / 2 * (1 - z)], [0, z, H / 2 * (1 - z)]]), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def with_subs(fr, cues, ta):
    for a, b, text in cues:
        if a - 0.1 <= ta < b:
            y0, al, rgb = sub_band(text)
            al = al * np.float32(max(0.0, min(1, (ta - (a - 0.1)) / 0.15, (b - ta) / 0.15)))
            out = fr.copy(); out[y0:] = (fr[y0:].astype(np.float32) * (1 - al) + rgb * al).astype(np.uint8)
            return out
    return fr


LEAD_IN, TAIL, WIPE = 0.7, 1.2, 1.5
CLIP_SEK = 10.6    # Vivix clip of 10 s plus a short rest: painting ends this long before the scene does
segs = []
t = 0.0
ti = cfg['title']
GOLD, DARK = (150, 110, 40), (40, 34, 30)
TITLE_DUR = 9.0   # title card: drawn by 2.2 s, colour by 3.2 s, fully readable until the wipe starts at 7.5 s (owner 21 Dec 2026: title must be visible)
TITLE_DUR = float(ti.get('dauer', TITLE_DUR))
segs.append((t, ('card', [(ti['series'], 64, 330, True, GOLD), (ti['episode'], 120, 430, False, DARK), (ti['ref'], 58, 610, True, DARK)]), TITLE_DUR, 2.2, 3.2, None)); t += TITLE_DUR
for i, sc in enumerate(cfg['scenes']):
    d = dur(sc['audio']) if 'von' not in sc else sc['bis'] - sc['von']
    lead, tail, wipe = sc.get('vor', LEAD_IN), sc.get('nach', TAIL), sc.get('wisch', WIPE)
    L = lead + d + tail + wipe
    T1 = LEAD_IN + (0.50 if STYLE == 'oil' else 0.58) * d       # oil: colour has the second half of the narration to arrive
    T2 = LEAD_IN + (0.97 if STYLE == 'oil' else 0.88) * d
    if STYLE == 'oil': T1 = max(min(T1, T2 - 10.0), 3.5)           # colour entry lasts at least ~10 s (owner: gentle, not too fast)
    if sc.get('weiter'): T1, T2 = -9.0, -8.0                       # Fortsetzung desselben Bildes: ist schon fertig gemalt
    EXTRA[len(segs)] = sc
    if 'cues' in sc: SUBS[len(segs)] = sc['cues']
    elif sc.get('subs'): SUBS[len(segs)] = json.load(open(sc['subs']))
    ve = sc.get('verse') or []
    if ve:                                                         # the verse itself stands in the middle: no subtitle below it
        SUBS[len(segs)] = [c for c in SUBS.get(len(segs), []) if not any(v['a'] - 0.2 <= (c[0] + c[1]) / 2 <= v['b'] + 0.4 for v in ve)]
    if (ve or sc.get('clip')) and not sc.get('weiter'):
        fe = vers.fenster(ve, lead, d, L)
        frei = vers.uhr(fe, L - wipe)                              # seconds the drawn picture is on screen
        T2 = max(frei - (CLIP_SEK if sc.get('clip') else 2.0), 5.1); T1 = min(9.0, max(T2 - 10.0, min(3.5, 0.45 * T2)))
    if len(sc.get('bilder') or []) > 1 and not sc.get('weiter'):   # the first painting must be finished before the first cut
        frei = vers.uhr(vers.fenster(ve, lead, d, L), sc['bilder'][1]['t'])
        T2 = max(frei - 1.0, 3.4); T1 = min(9.0, max(T2 - 10.0, min(3.5, 0.45 * T2)))
    segs.append((t, ('img', sc['image']), L, T1, T2, (sc['audio'], t + lead))); t += L
e = cfg['end']
END_DUR = float(e.get('dauer', 9.0))     # end card: drawn by 2.2 s, colour by 3.2 s, readable until the wipe starts at 7.5 s (before: readable only ~1.5 s)
end_lines = [(e['l1'], 58, 330, True, GOLD), (e['l2'], 104, 420, False, DARK), (e['l3'], 52, 610, True, DARK)]
if e.get('l4'): end_lines.append((e['l4'], 46, 740, True, GOLD))    # optional shop line, owner interview 21 Dec 2026
segs.append((t, ('card', end_lines), END_DUR, 2.2, 3.2, None)); t += END_DUR
TOTAL = t
print('total', round(TOTAL, 1), 's')

SR = 48000
def pad(total):
    n = int(total * SR); tt = np.arange(n) / SR; out = np.zeros(n, np.float32)
    chords = [[130.81, 196.0, 261.63, 329.63], [110.0, 164.81, 220.0, 261.63], [87.31, 174.61, 220.0, 261.63], [98.0, 146.83, 196.0, 246.94]]
    seg = 9.0
    for ci in range(int(total / seg) + 2):
        ch = chords[ci % 4]; a = int(ci * seg * SR); b = min(n, int((ci * seg + seg + 3) * SR))
        if a >= n: break
        x = tt[a:b] - ci * seg
        env = np.minimum(1, x / 3) * np.minimum(1, np.maximum(0, (seg + 3 - x) / 3))
        for k, fr in enumerate(ch):
            out[a:b] += env * (np.sin(2 * np.pi * fr * x) + 0.25 * np.sin(4 * np.pi * fr * x)) * (0.5 if k == 0 else 0.35)
    out = cv2.GaussianBlur(out.reshape(1, -1), (0, 0), 3).ravel()
    out /= np.abs(out).max() + 1e-9
    fade = np.minimum(1, np.minimum(tt / 3, (total - tt) / 4)).clip(0, 1)
    return out * fade * 0.06


def build(s, i):
    kind, arg = s[1]
    col = text_card(arg) if kind == 'card' else cv2.imread(arg)
    x = EXTRA.get(i, {}); wisch = 0 if x.get('hart') else x.get('wisch', WIPE)
    fade = x.get('uebergang') == 'blende'
    if x.get('bilder'):
        li = x['bilder']; sc = None
        if li[0].get('gemalt') and (len(li) == 1 or li[1]['t'] > 1):
            sc = Scene(col, 1e9, s[3], s[4], WIPE, seed=i, oil=True)
            if x.get('weiter'): sc.T0 = -10.0
        sc = Bilder(sc, li, s[2], wisch, fade)
        if x.get('verse') and x['verse'][0]['a'] < .6 and not x['verse'][0].get('mitten') and not x.get('weiter'): sc.papier = 1.0
        if x.get('verse'): sc = MitVers(sc, vers.Buch(x['verse'], x.get('vor', LEAD_IN), s[2] - x.get('vor', LEAD_IN) - x.get('nach', TAIL) - x.get('wisch', WIPE), s[2], PAPER), s[2], wisch, fade)
        return sc
    sc = Scene(col, s[2], s[3], s[4], wisch, seed=i, oil=(STYLE == 'oil' and kind == 'img'), fade=x.get('uebergang') == 'blende')
    if x.get('weiter'): sc.T0 = -10.0
    sc.leben = LEBEN.get(i)
    if i in CLIPS: import leben; sc.leben = leben.Leser(*CLIPS[i])
    if x.get('verse'): sc = MitVers(sc, vers.Buch(x['verse'], x.get('vor', LEAD_IN), s[2] - x.get('vor', LEAD_IN) - x.get('nach', TAIL) - x.get('wisch', WIPE), s[2], PAPER), s[2], wisch, fade)
    return sc


def clips_verteilen():
    """Every clip runs once, in the part of its scene where the picture is seen longest; later parts keep its last frame."""
    teile = {}
    for i, s in enumerate(segs):
        x = EXTRA.get(i, {})
        if not x.get('clip'): continue
        fe = vers.fenster(x.get('verse') or [], x.get('vor', LEAD_IN), s[2] - x.get('vor', LEAD_IN) - x.get('nach', TAIL) - x.get('wisch', WIPE), s[2])
        teile.setdefault(x['clip'], []).append((vers.uhr(fe, s[2]), i))
    for datei, li in teile.items():
        haupt = max(li, key=lambda y: (y[0], -y[1]))[1]
        for _, i in li:
            if i == haupt: CLIPS[i] = (datei, int(max(segs[i][4] + 0.3, 0.4) * FPS))
            elif i > haupt: CLIPS[i] = (datei, -900)


clips_verteilen()


def finish(fr, i, t):
    """Zoom und Untertitel über das gemalte Bild."""
    x = EXTRA.get(i, {}); z0, z1 = x.get('z0', 1), x.get('z1', 1)
    fr = zoomed(fr, z0 + (z1 - z0) * min(1.0, t / segs[i][2]))
    return with_subs(fr, SUBS[i], t - x.get('vor', LEAD_IN)) if SUBS.get(i) else fr


preview = next(([float(x) for x in a.split(',')] for a in args if a[0].isdigit()), None)
if preview:
    for pt in preview:
        for i, s in enumerate(segs):
            if s[0] <= pt < s[0] + s[2]:
                sc = build(s, i); f = None
                for fi in range(int((pt - s[0]) * FPS) + 1): f = sc.frame(fi / FPS)
                f = finish(f, i, pt - s[0])
                cv2.imwrite(f'prev_{pt:.0f}.jpg', f, [cv2.IMWRITE_JPEG_QUALITY, 85])
    sys.exit()

def leben_bereit():
    """Render the motion clips (material/bew.json, made by leben.py) in a separate program. Any error or missing clip: the picture simply stays still."""
    if STYLE != 'oil' or FPS != 30 or not os.path.exists('material/bew.json') or all(EXTRA[i].get('clip') for i in EXTRA): return None
    d = None; hier = os.path.dirname(os.path.abspath(__file__))
    try:
        d = tempfile.mkdtemp(prefix='leben_')
        bew = json.load(open('material/bew.json')); a = []; ab = 0.0; frame0 = 0
        for i, s in enumerate(segs):
            n = int(round((s[0] + s[2]) * FPS)) - frame0; frame0 += n
            if s[1][0] != 'img': continue
            weiter = EXTRA[i].get('weiter'); ab = ab if weiter else 0.0                # cut inside one picture: the motion runs on
            k = os.path.splitext(os.path.basename(s[1][1]))[0]
            if k in bew and not EXTRA[i].get('clip'): a.append([i, k, ab, max(0, int((s[3] - 0.3) * FPS)), n, ab + n / FPS])
            ab += n / FPS
        for x, y in zip(a[-2::-1], a[:0:-1]):                                        # one common length for all parts of a picture
            if y[2] > 0 and x[1] == y[1]: x[5] = max(x[5], y[5])
        json.dump(a, open(f'{d}/a.json', 'w'))
        q = subprocess.Popen([sys.executable, f'{hier}/leben.py', 'clips', os.getcwd(), f'{d}/a.json'], start_new_session=True)
        try: q.wait(50 * 60)
        finally:                                                                     # never leave helpers behind: they would block nl.py
            try: os.killpg(q.pid, signal.SIGKILL)
            except ProcessLookupError: pass
        import leben
        for i, k, _, von, *_ in a:
            if os.path.exists(f'{d}/{i:02d}.mp4'): LEBEN[i] = leben.Leser(f'{d}/{i:02d}.mp4', von)
        json.dump({'bewegt': sorted({x[1] for x in a if x[0] in LEBEN}), 'still': sorted({x[1] for x in a if x[0] not in LEBEN})}, open('bewegung_stand.json', 'w'))
    except Exception as e: print('Bewegung fehlt, Bilder bleiben still:', type(e).__name__, e, flush=True)
    return d


LEBEN_DIR = leben_bereit()
voice = np.zeros(int(TOTAL * SR), np.float32)
for i, s in enumerate(segs):
    if s[5]:
        pcm = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', s[5][0], '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'])
        a = np.frombuffer(pcm, np.float32); x = EXTRA[i]
        if 'von' in x:
            a = a[int(x['von'] * SR):int(x['bis'] * SR)].copy(); n = min(480, len(a) // 2)      # 10 ms weich, sonst knackt der Schnitt
            if n: a[:n] *= np.linspace(0, 1, n, dtype=np.float32); a[-n:] *= np.linspace(1, 0, n, dtype=np.float32)
        o = int(s[5][1] * SR); voice[o:o + len(a)] += a[:len(voice) - o]
mix = voice * (0.95 * cfg.get('stimme', 1)) + pad(TOTAL) * cfg.get('musik', 1)
if 'stimme' in cfg: mix *= min(1.0, 0.66 / (float(np.abs(mix).max()) + 1e-9))       # Schnittplatz: nie lauter als die Prüfung erlaubt
np.clip(mix, -1, 1).astype(np.float32).tofile('mix.f32')
p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                      '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', 'mix.f32', '-map', '0:v', '-map', '1:a',
                      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', str(cfg.get('crf', 21)), '-pix_fmt', 'yuv420p',
                      '-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-movflags', '+faststart', '-t', f'{TOTAL:.3f}', cfg['out']], stdin=subprocess.PIPE)
frame_no = 0
for i, s in enumerate(segs):
    sc = build(s, i)
    nfr = int(round((s[0] + s[2]) * FPS)) - frame_no
    for fi in range(nfr):
        fr = sc.frame(fi / FPS)
        fr = finish(fr, i, fi / FPS)
        p.stdin.write(fr.tobytes())
    frame_no += nfr
    print('scene done', round(s[0] + s[2], 1), flush=True)
p.stdin.close(); p.wait(); print('done', cfg['out'])
if LEBEN_DIR: shutil.rmtree(LEBEN_DIR, ignore_errors=True)
