"""Long-form episode renderer: per scene a pencil sketch appears, ink lines are drawn over it stroke by stroke,
then a soft eraser wipe. Title card and end card are drawn the same way. Usage: python3 episode.py [preview_seconds,...]"""
import json, subprocess, sys, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
from skimage.morphology import skeletonize

W, H, FPS = 1920, 1080, 30
FONT = '/home/claude/short-videos/northloom/fonts/CG600.ttf'
FONT_I = '/home/claude/short-videos/northloom/fonts/CG500i.ttf'
cfg = json.load(open('episode.json'))
rng = np.random.default_rng(3)

# paper texture, made once
paper = np.full((H, W, 3), [243, 248, 250], np.float32)          # BGR warm white
n1 = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.2) * 3.0
g = cv2.resize(cv2.GaussianBlur(rng.normal(0, 1, (H // 8, W // 8)).astype(np.float32), (0, 0), 2), (W, H)) * 2.5
paper = np.clip(paper + (n1 + g)[..., None], 0, 255)
PAPER = paper.astype(np.uint8)
INK = np.array([30, 26, 28], np.float32); LEAD = np.array([155, 150, 150], np.float32)


def text_card(lines):
    """lines: [(text, size, y, italic)] -> grayscale drawing (white bg, black text)."""
    im = Image.new('L', (W, H), 255); d = ImageDraw.Draw(im)
    for t, s, y, it in lines:
        f = ImageFont.truetype(FONT_I if it else FONT, s)
        w = d.textlength(t, font=f); d.text(((W - w) / 2, y), t, font=f, fill=0)
    return np.array(im)


def stroke_path(gray):
    ink = (gray < 150).astype(np.uint8)
    skel = skeletonize(ink > 0).astype(np.uint8)
    n, lab, st, ce = cv2.connectedComponentsWithStats(skel, connectivity=8)
    big = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] >= 300]
    small = [i for i in range(1, n) if 6 <= st[i, cv2.CC_STAT_AREA] < 300]
    if big:
        focus = ce[max(big, key=lambda i: st[i, cv2.CC_STAT_AREA])]
    else:
        focus = np.array([W / 2, H / 2])
    comps = sorted(big, key=lambda i: np.linalg.norm(ce[i] - focus)) + sorted(small, key=lambda i: (ce[i][1] // 120, ce[i][0]))
    nb = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    path = []; seen = np.zeros(skel.shape, bool)
    for c in comps:
        x, y, w, h = st[c, :4]
        sub = lab[y:y + h, x:x + w] == c
        ys, xs = np.nonzero(sub)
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


class Scene:
    def __init__(self, gray, dur, draw_end, wipe=1.2):
        gray = cv2.resize(gray, (W, H), interpolation=cv2.INTER_CUBIC)
        self.path = stroke_path(gray) // 2                  # masks at half size
        ink_f = (255 - gray.astype(np.float32))[..., None] / 255
        pencil = cv2.GaussianBlur(ink_f[..., 0], (0, 0), 1.6)[..., None]
        self.pencil_img = np.clip(paper - (paper - LEAD) * pencil * 0.55, 0, 255).astype(np.uint8)
        self.ink_img = np.clip(paper - (paper - INK) * ink_f, 0, 255).astype(np.uint8)
        self.dur, self.wipe = dur, wipe
        self.T0, self.T1 = 0.3, max(draw_end, 3.0)
        self.S1 = self.T0 + (self.T1 - self.T0) * 0.22
        self.I0 = max(self.T0 + 0.2, self.S1 - 0.6)
        self.sk = np.zeros((H // 2, W // 2), np.uint8); self.rev = np.zeros_like(self.sk)
        self.dsk = self.dink = 0; self.last = None; self.lastkey = None

    def frame(self, t):
        N = len(self.path)
        k = int(N * min(max((t - self.T0) / (self.S1 - self.T0), 0), 1))
        k2 = int(N * min(max((t - self.I0) / (self.T1 - self.I0), 0), 1) ** 0.95)
        wipe_t = t - (self.dur - self.wipe)
        fin = min(max((t - (self.T1 - 0.4)) / 1.0, 0), 1)
        key = (k, k2, round(fin * FPS), wipe_t > 0 and round(wipe_t * FPS))
        if key == self.lastkey: return self.last
        for p in self.path[self.dsk:k:4]: cv2.circle(self.sk, (int(p[1]), int(p[0])), 8, 255, -1)
        self.dsk = max(self.dsk, k)
        for p in self.path[self.dink:k2:2]: cv2.circle(self.rev, (int(p[1]), int(p[0])), 3, 255, -1)
        self.dink = max(self.dink, k2)
        s = cv2.resize(cv2.GaussianBlur(self.sk, (0, 0), 3), (W, H)).astype(np.float32) / 255
        r = cv2.resize(cv2.GaussianBlur(self.rev, (3, 3), 0), (W, H), interpolation=cv2.INTER_LINEAR).astype(np.float32) / 255
        if fin > 0:
            g = np.float32(ease(fin)); r = r + (1 - r) * g; s = s + (1 - s) * g
        f = cv2.blendLinear(self.pencil_img, PAPER, s, 1 - s)
        f = cv2.blendLinear(self.ink_img, f, r, 1 - r)
        if wipe_t > 0:
            e = ease(wipe_t / self.wipe) * (W + 500) - 250
            wv = np.clip((e - np.arange(W, dtype=np.float32)) / 250, 0, 1)
            wm = np.ascontiguousarray(np.broadcast_to(wv.astype(np.float32), (H, W)))
            f = cv2.blendLinear(PAPER, f, wm, 1 - wm)
        self.last, self.lastkey = f, key
        return f


def dur(f): return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))


# timeline
LEAD_IN, TAIL = 0.6, 0.9
segs = []      # (start, Scene builder args, audio file or None)
t = 0.0
title = cfg['title']
segs.append((t, ('card', [(title['series'], 64, 330, True), (title['episode'], 120, 430, False), (title['ref'], 58, 610, True)]), 5.5, 4.0, None)); t += 5.5
for i, sc in enumerate(cfg['scenes']):
    d = dur(sc['audio'])
    L = LEAD_IN + d + TAIL + 1.2
    segs.append((t, ('img', sc['image']), L, LEAD_IN + d - 0.8, (sc['audio'], t + LEAD_IN))); t += L
end = cfg['end']
segs.append((t, ('card', [(end['l1'], 58, 360, True), (end['l2'], 104, 450, False), (end['l3'], 52, 640, True)]), 7.0, 4.5, None)); t += 7.0
TOTAL = t
print('total', round(TOTAL, 1), 's')

# audio: voice clips placed on the timeline + soft synthesized pad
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
if 'noaudio' not in sys.argv:
    subprocess.run(['python3', '-c', ''], check=True)
    voice = np.zeros(int(TOTAL * SR), np.float32)
    for s in segs:
        if s[4]:
            pcm = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', s[4][0], '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'])
            a = np.frombuffer(pcm, np.float32); o = int(s[4][1] * SR); voice[o:o + len(a)] += a[:len(voice) - o]
    mix = voice * 0.95 + pad(TOTAL)
    np.clip(mix, -1, 1).astype(np.float32).tofile('mix.f32')

out = cfg['out']
preview = [float(x) for x in sys.argv[1].split(',')] if len(sys.argv) > 1 and sys.argv[1][0].isdigit() else None


def build(spec, L, de):
    kind, arg = spec
    gray = text_card(arg) if kind == 'card' else cv2.cvtColor(cv2.imread(arg), cv2.COLOR_BGR2GRAY)
    return Scene(gray, L, de)


if preview:
    for pt in preview:
        for s in segs:
            if s[0] <= pt < s[0] + s[2]:
                sc = build(s[1], s[2], s[3]); f = None
                for fi in range(int((pt - s[0]) * FPS) + 1): f = sc.frame(fi / FPS)
                cv2.imwrite(f'prev_{pt:.0f}.jpg', f, [cv2.IMWRITE_JPEG_QUALITY, 85])
    sys.exit()

p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                      '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', 'mix.f32', '-map', '0:v', '-map', '1:a',
                      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-tune', 'animation', '-pix_fmt', 'yuv420p',
                      '-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-movflags', '+faststart', '-t', f'{TOTAL:.3f}', out], stdin=subprocess.PIPE)
frame_no = 0
for s in segs:
    sc = build(s[1], s[2], s[3])
    nfr = int(round((s[0] + s[2]) * FPS)) - frame_no
    for fi in range(nfr):
        p.stdin.write(sc.frame(fi / FPS).tobytes())
    frame_no += nfr
    print('scene done', round(s[0] + s[2], 1), flush=True)
p.stdin.close(); p.wait(); print('done', out)
