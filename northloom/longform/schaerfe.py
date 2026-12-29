"""KI-Clip (480p) an das 1080p-Gemälde angleichen: Der Unterschied Gemälde minus erstes Clipbild wandert mit der Bewegung mit.
Bild 0 ist dadurch exakt das Gemälde (kein Sprung). Usage: schaerfe.py gemaelde.jpg clip.mp4 out.mkv dauer_s [still_s still_tempo]"""
import sys, subprocess, numpy as np, cv2
P, C, OUT = sys.argv[1:4]; still = [float(x) for x in sys.argv[4:6]] or [0, 1]
W, H, w, h = 1920, 1080, 960, 540
paint = cv2.resize(cv2.imread(P), (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
cap = cv2.VideoCapture(C); F = []
while True:
    ok, f = cap.read()
    if not ok: break
    F.append(f)
g = lambda a: cv2.cvtColor(a, cv2.COLOR_BGR2GRAY)
up0 = cv2.resize(F[0], (W, H), interpolation=cv2.INTER_CUBIC)
A = np.eye(2, 3, dtype=np.float32)
cc, A = cv2.findTransformECC(g(cv2.resize(paint, (w, h)).astype(np.uint8)), g(cv2.resize(up0, (w, h))), A, cv2.MOTION_AFFINE, (3, 200, 1e-6), None, 5)
print('Passung', round(cc, 4), A.round(4).tolist(), flush=True)
A2 = A.copy(); A2[:, 2] *= 2
U = lambda f: cv2.warpAffine(cv2.resize(f, (W, H), interpolation=cv2.INTER_LANCZOS4), A2, (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
F = [U(f) for f in F]; S = [cv2.resize(f, (w, h), interpolation=cv2.INTER_AREA) for f in F]
print('Abweichung Bild 0', np.abs(paint - F[0]).mean().round(2))
D = paint - F[0].astype(np.float32)
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
def dis(): d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); d.setFinestScale(1); return d
O = dis()
mx, my = xx.copy(), yy.copy(); conf = np.ones((h, w), np.float32); R = [paint.astype(np.uint8)]; s0 = S[0]
for t in range(1, len(F)):
    b = O.calc(g(S[t]), g(S[t - 1]), None)
    mx, my = (cv2.remap(m, xx + b[..., 0], yy + b[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for m in (mx, my))
    v = cv2.remap(s0, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    r = O.calc(g(S[t]), g(v), None); r = cv2.GaussianBlur(r, (0, 0), 3) * .5      # Drift nachführen
    mx, my = (cv2.remap(m, xx + r[..., 0], yy + r[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for m in (mx, my))
    v = cv2.remap(s0, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    e = cv2.GaussianBlur(np.abs(v.astype(np.float32) - S[t]).max(2), (0, 0), 3)
    j = cv2.GaussianBlur(np.abs(cv2.Sobel(mx, cv2.CV_32F, 1, 0, scale=.125) - 1) + np.abs(cv2.Sobel(my, cv2.CV_32F, 0, 1, scale=.125) - 1), (0, 0), 2)
    c = np.clip((22 - e) / 14, 0, 1) * np.clip((1.1 - j) / .6, 0, 1)
    conf = np.minimum(conf * .8 + c * .2, conf + .03)
    X, Y, K = (cv2.resize(m, (W, H), interpolation=cv2.INTER_LINEAR) for m in (mx, my, cv2.GaussianBlur(conf, (0, 0), 3)))
    d = cv2.remap(D, X * 2 + .5, Y * 2 + .5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    R.append(np.clip(F[t] + d * K[..., None], 0, 255).astype(np.uint8))
    if t % 40 == 0: print(t, 'Detailanteil', K.mean().round(2), flush=True)
# 24 -> 30 Bilder/s mit Zwischenbildern; ruhiger Anfang schneller
T = []; x = 0.0
while x < len(R) - 1:
    T.append(x); q = min(1, max(0, (x / 24 - still[0] + .4) / .8)); n = len(T) / 30
    x += 24 / 30 * (still[1] + (1 - still[1]) * q) * (min(1, .25 + n / .8) if len(T) < 24 else 1)     # sanfter Beginn
p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-g', '999', '-crf', '6', '-pix_fmt', 'yuv444p', OUT], stdin=subprocess.PIPE)
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32); last = -1
for x in T:
    i = int(x); a = x - i
    if a < .02: p.stdin.write(R[i].tobytes()); continue
    if i != last: fl = cv2.resize(O.calc(g(S[i]), g(S[i + 1]), None), (W, H)) * 2; last = i
    I = cv2.remap(R[i], XX - fl[..., 0] * a, YY - fl[..., 1] * a, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    J = cv2.remap(R[i + 1], XX + fl[..., 0] * (1 - a), YY + fl[..., 1] * (1 - a), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    p.stdin.write(cv2.addWeighted(I, 1 - a, J, a, 0).tobytes())
p.stdin.close(); p.wait(); print('Bilder', len(T), 'Sekunden', round(len(T) / 30, 2))
