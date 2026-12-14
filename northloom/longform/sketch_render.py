"""No hand: a light pencil sketch appears first, then the ink lines are drawn over it stroke by stroke."""
import numpy as np, cv2, subprocess
exec(open('sketch.py').read().split('# hand')[0])          # reuse drawing, skeleton and stroke order
rng = np.random.default_rng(3)
paper = np.full((H, W, 3), [250, 248, 243], np.float32)
noise = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.2) * 3.0
paper += noise[..., None]
grain = cv2.GaussianBlur(rng.normal(0, 1, (H // 8, W // 8)).astype(np.float32), (0, 0), 2)
paper += cv2.resize(grain, (W, H))[..., None] * 2.5
ink_f = (255 - draw.astype(np.float32))[..., None] / 255
pencil = cv2.GaussianBlur(ink_f, (0, 0), 1.6)[..., None] if ink_f.ndim == 2 else cv2.GaussianBlur(ink_f[..., 0], (0, 0), 1.6)[..., None]
INK = np.array([28, 26, 30], np.float32); LEAD = np.array([150, 150, 155], np.float32)
S0, S1 = 0.5, 0.5 + (T1 - 0.5) * 0.22          # pencil sketch phase
I0 = S1 - 0.6                                   # ink starts slightly before the sketch is complete
sk = np.zeros((H, W), np.uint8); rev = np.zeros((H, W), np.uint8); dsk = 0; dink = 0
def ease(x): return 0.5 - 0.5 * np.cos(np.pi * min(max(x, 0), 1))
def frame(t):
    global dsk, dink
    k = int(N * min(max((t - S0) / (S1 - S0), 0), 1))
    for p in path[dsk:k:6]: cv2.circle(sk, (int(p[1]), int(p[0])), 16, 255, -1)
    dsk = max(dsk, k)
    k2 = int(N * min(max((t - I0) / (T1 - I0), 0), 1) ** 0.95)
    for p in path[dink:k2:2]: cv2.circle(rev, (int(p[1]), int(p[0])), 6, 255, -1)
    dink = max(dink, k2)
    s = cv2.GaussianBlur(sk, (0, 0), 6).astype(np.float32)[..., None] / 255
    r = cv2.GaussianBlur(rev, (3, 3), 0).astype(np.float32)[..., None] / 255
    f = paper - (paper - LEAD) * pencil * s * 0.55 * (1 - r)
    f = f - (f - INK) * ink_f * r
    if t >= T_WIPE:
        e = ease((t - T_WIPE) / 1.5) * (W + 500) - 250
        wipe = np.clip((e - np.arange(W)[None, :, None]) / 250, 0, 1)
        f = f * (1 - wipe) + paper * wipe
    return np.clip(f, 0, 255).astype(np.uint8)
p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                      '-i', 'vo.mp3', '-filter_complex', f'[1:a]adelay={int(VO_OFF * 1000)}:all=1,apad[a]', '-map', '0:v', '-map', '[a]',
                      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k',
                      '-t', str(DUR), '-movflags', '+faststart', 'sketch_test.mp4'], stdin=subprocess.PIPE)
for i in range(int(DUR * FPS)): p.stdin.write(frame(i / FPS).tobytes())
p.stdin.close(); p.wait(); print('done')
