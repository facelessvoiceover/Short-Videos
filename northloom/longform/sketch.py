"""Whiteboard draw-on test: a hand traces the drawing's strokes, then the board is wiped."""
import numpy as np, cv2, subprocess, sys
from PIL import Image
from skimage.morphology import skeletonize

W, H, FPS = 1920, 1080, 30
VO_OFF = 0.8
vo_dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', 'vo.mp3']))
DUR = VO_OFF + vo_dur + 2.6
T0, T1 = 0.7, VO_OFF + vo_dur - 1.6          # drawing window
T_EXIT, T_WIPE = T1 + 0.2, DUR - 2.0
PAPER = np.array([251, 250, 247], np.float32)

draw = cv2.cvtColor(cv2.imread('draw.png'), cv2.COLOR_BGR2GRAY)
draw = cv2.resize(draw, (W, H), interpolation=cv2.INTER_CUBIC)
ink = (draw < 150).astype(np.uint8)
skel = skeletonize(ink > 0).astype(np.uint8)

# stroke order: components nearest to Jesus first, each traced depth-first from an end point
n, lab, stats, cents = cv2.connectedComponentsWithStats(skel, connectivity=8)
focus = np.array([560, 330])
big = [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] >= 300]
small = [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] < 300]
comps = sorted(big, key=lambda i: np.linalg.norm(cents[i] - focus)) + sorted(small, key=lambda i: (cents[i][1] // 120, cents[i][0]))
nb = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
path = []
seen = np.zeros_like(skel, bool)
for c in comps:
    if stats[c, cv2.CC_STAT_AREA] < 6: continue
    ys, xs = np.nonzero(lab == c)
    pts = set(zip(ys.tolist(), xs.tolist()))
    deg = {p: sum((p[0] + dy, p[1] + dx) in pts for dy, dx in nb) for p in pts}
    start = min(pts, key=lambda p: (deg[p], p[1]))
    stack = [start]
    while stack:
        p = stack.pop()
        if seen[p]: continue
        seen[p] = True; path.append(p)
        for dy, dx in nb:
            q = (p[0] + dy, p[1] + dx)
            if q in pts and not seen[q]: stack.append(q)
path = np.array(path)
N = len(path); print('points', N, 'components', n - 1)

# hand
hand = np.array(Image.open('hand_ext.png')).astype(np.float32)
tip = np.load('tip.npy')
S = 0.78
hand = cv2.resize(hand, None, fx=S, fy=S, interpolation=cv2.INTER_AREA); tip = tip * S
hrgb = hand[..., :3]; ha = hand[..., 3:4] / 255
shadow = cv2.GaussianBlur(hand[..., 3], (0, 0), 14)[..., None] / 255 * 0.22
hh, hw = hand.shape[:2]


def paste(f, x, y):
    """tip of the pen at (x, y)."""
    x0, y0 = int(x - tip[0]), int(y - tip[1])
    for img_rgb, al, dx, dy in ((None, shadow, 26, 30), (hrgb, ha, 0, 0)):
        xa, ya = max(x0 + dx, 0), max(y0 + dy, 0)
        xb, yb = min(x0 + dx + hw, W), min(y0 + dy + hh, H)
        if xa >= xb or ya >= yb: continue
        sl = (slice(ya - y0 - dy, yb - y0 - dy), slice(xa - x0 - dx, xb - x0 - dx))
        reg = f[ya:yb, xa:xb]
        a = al[sl]
        reg[:] = reg * (1 - a) + (0 if img_rgb is None else img_rgb[sl]) * a
    return f


reveal = np.zeros((H, W), np.uint8)
done = 0
ink_f = (255 - draw.astype(np.float32))[..., None] / 255      # ink strength


def ease(x): return 0.5 - 0.5 * np.cos(np.pi * min(max(x, 0), 1))


def frame(t):
    global done
    if T0 <= t <= T1:
        u = (t - T0) / (T1 - T0)
        k = int(N * (u ** 0.92))
        for p in path[done:k:2]:
            cv2.circle(reveal, (int(p[1]), int(p[0])), 7, 255, -1)
        done = max(done, k)
    elif t > T1 and done < N:
        for p in path[done::2]: cv2.circle(reveal, (int(p[1]), int(p[0])), 7, 255, -1)
        done = N
    r = cv2.GaussianBlur(reveal, (5, 5), 0).astype(np.float32)[..., None] / 255
    f = PAPER - (PAPER - 20) * ink_f * r
    if t >= T_WIPE:                                           # wipe left to right with a soft edge
        e = ease((t - T_WIPE) / 1.4) * (W + 400) - 200
        xs = np.arange(W)[None, :, None]
        wipe = np.clip((e - xs) / 200, 0, 1)
        f = f * (1 - wipe) + PAPER * wipe
    # hand: enters, follows the pen point, leaves
    if t < T0:
        p = path[0]; s = ease(t / T0)
        x, y = p[1] + (1 - s) * 900, p[0] + (1 - s) * 700
    elif t <= T1:
        p = path[min(max(done - 1, 0), N - 1)]
        x, y = p[1] + 2 * np.sin(t * 37), p[0] + 2 * np.cos(t * 29)
    else:
        p = path[-1]; s = ease((t - T_EXIT) / 1.0)
        x, y = p[1] + s * 1300, p[0] + s * 900
    if t < T_EXIT + 1.0:
        f = paste(f, x, y)
    return np.clip(f, 0, 255).astype(np.uint8)


if __name__ == '__main__':
    if len(sys.argv) > 1:
        for s in map(float, sys.argv[1].split(',')):
            done = 0; reveal[:] = 0
            # replay reveal up to s
            for tt in np.arange(0, s, 1 / FPS): frame(tt)
            cv2.imwrite(f'st_{s:04.1f}.jpg', cv2.resize(frame(s), (640, 360))[..., ::-1])
        sys.exit()
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-i', 'vo.mp3', '-filter_complex', f'[1:a]adelay={int(VO_OFF * 1000)}:all=1,apad[a]', '-map', '0:v', '-map', '[a]',
                          '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k',
                          '-t', str(DUR), '-movflags', '+faststart', 'whiteboard_test.mp4'], stdin=subprocess.PIPE)
    for i in range(int(DUR * FPS)):
        p.stdin.write(frame(i / FPS).tobytes())
    p.stdin.close(); p.wait(); print('done', DUR)
