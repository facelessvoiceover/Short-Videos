"""TEST (24.12.2026, noch nicht Teil der Serie): Gratis-Bewegung für fertige Ölbilder, 0 Credits.
Aus Bild + Tiefenkarte entstehen Kamerafahrt mit Tiefeneffekt, Wasser, Feuer, Wind, Wolken, Sterne, Lichtstrahlen, Staub, Atmen.
Usage: python3 bewegung.py <szenen.json> <NN> <out.mp4> [Sekunden]          Clip rendern
       python3 bewegung.py <szenen.json> <NN> <out.jpg> <s1,s2,...>         Einzelbilder zur Kontrolle
szenen.json: {"14": {"bild": "14.png", "tiefe": "14_d.npy", "kamera": [1, 0], "wasser": [[[x,y],...]], ...}}, Koordinaten in 1280 x 720.
Tiefenkarte (0 = fern, 1 = nah): Depth Anything V2 small als ONNX (GitHub fabio-sim/Depth-Anything-ONNX, v2.0.0)."""
import json, os, subprocess, sys
import cv2, numpy as np

W, H, FPS = 1920, 1080, 30
S = W / 1280
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
TAU = 2 * np.pi


def poly(polys, feather):
    m = np.zeros((H, W), np.float32)
    for p in polys or []:
        cv2.fillPoly(m, [np.int32(np.array(p) * S)], 1.0)
    return cv2.GaussianBlur(m, (0, 0), feather * S)


def blob(x, y, rx, ry):
    return np.exp(-(((XX - x * S) / (rx * S)) ** 2 + ((YY - y * S) / (ry * S)) ** 2))


class Bewegung:
    def __init__(self, c, ordner, dauer):
        self.c, self.T = c, dauer
        im = cv2.imread(os.path.join(ordner, c['bild']))
        self.im = cv2.resize(im, (W, H), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
        d = cv2.resize(np.load(os.path.join(ordner, c['tiefe'])), (W, H), interpolation=cv2.INTER_CUBIC).clip(0, 1)
        self.D0 = d
        d = cv2.dilate(d, np.ones((17, 17)))                     # Kanten gehören zum Vordergrund, sonst zieht es Fäden
        self.D = cv2.GaussianBlur(cv2.GaussianBlur(d, (0, 0), 9), (0, 0), 6)     # weich genug, dass sich nichts überfaltet
        lum = self.im.mean(2)
        self.lum = lum
        fern = (self.D0 < 0.04).astype(np.float32)
        self.wasser = poly(c.get('wasser'), 4)
        for x, y, rx, ry in c.get('steine', []):                 # Steine im Wasser bleiben ruhig
            self.wasser *= 1 - np.clip(1.6 * blob(x, y, rx, ry), 0, 1)
        self.wind = poly(c.get('wind'), 25)
        self.himmel = poly(c.get('himmel'), 14) * cv2.GaussianBlur(fern, (0, 0), 3)
        for x, y, r in c.get('sonne_fest', []):
            self.himmel *= 1 - np.clip(1.5 * blob(x, y, r, r), 0, 1)
        self.atem = [(blob(x, y, rx, ry), a) for x, y, rx, ry, a in c.get('atem', [])]
        r = np.random.default_rng(5)
        self.sterne = None
        if c.get('sterne'):
            hell = np.clip((lum - cv2.GaussianBlur(lum, (0, 0), 6) - 14) / 30, 0, 1) * poly(c['sterne'], 5) * fern
            self.sterne = cv2.GaussianBlur(cv2.dilate(hell, np.ones((5, 5))), (0, 0), 1.5)
            ph = r.uniform(0, TAU, (H // 60 + 1, W // 60 + 1)).astype(np.float32)
            self.sph = cv2.resize(ph, (W, H), interpolation=cv2.INTER_NEAREST)
        self.fluss = []
        for f in c.get('fluss', []):                             # fliessende Stellen (Wasserfall): drei versetzte Phasen, damit nichts pulsiert
            m = poly([f['p']], f.get('weich', 5))
            ys, xs = np.where(m > 0.01)
            a, b, e, g = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            self.fluss.append((m[a:b, e:g, None], a, b, e, g, f['v'], f.get('dauer', 0.9)))
        self.feuer = c.get('feuer')
        if self.feuer:
            F = self.feuer; m = poly([F['p']], 4)
            warm = np.clip((self.im[..., 2] - 150) / 70, 0, 1) * np.clip((self.im[..., 1] - 85) / 60, 0, 1)
            self.fm = m * cv2.GaussianBlur(cv2.dilate(warm, np.ones((13, 13))), (0, 0), 6)
            self.fh = np.clip((F['basis'] * S - YY) / (F['hoehe'] * S), 0, 1)
            self.fschein = blob(F['x'], F['basis'] - 40, 420, 300)
        if c.get('licht'):
            x, y = c['licht']['x'] * S, c['licht']['y'] * S
            yy, xx = YY[::4, ::4], XX[::4, ::4]
            self.lr = np.hypot(xx - x, yy - y) / W
            self.la = np.arctan2(yy - y, xx - x)
        n = c.get('staub', 60)
        self.sp = dict(x=r.uniform(0, W, n), y=r.uniform(0, H, n), z=r.uniform(0.3, 1, n) ** 1.5, p=r.uniform(0, TAU, n),
                       vx=r.uniform(-14, 22, n), vy=r.uniform(-16, 5, n))
        self.funken = dict(t0=r.uniform(0, 3, 40), x=r.normal(0, 38, 40), v=r.uniform(130, 260, 40), p=r.uniform(0, TAU, 40), l=r.uniform(1.3, 3, 40))

    def welle(self, t):
        """Ruhiges Wasser: flache Wellen, nah grösser als fern."""
        k = 0.35 + 1.1 * (YY / H)
        dx = 2.6 * np.sin(YY * 0.110 / k + XX * 0.006 + 2.3 * t) + 1.8 * np.sin(YY * 0.063 / k - XX * 0.011 - 1.7 * t)
        dy = 1.3 * np.sin(XX * 0.021 / k + YY * 0.05 + 2.0 * t) + 0.9 * np.sin(XX * 0.037 / k - 2.7 * t)
        glanz = np.sin(YY * 0.19 / k + XX * 0.013 + 3.1 * t) * np.sin(XX * 0.028 / k - YY * 0.06 - 2.2 * t)
        return dx * k, dy * k, glanz

    def frame(self, t):
        c = self.c; src = self.im.copy()
        dx = np.zeros((H, W), np.float32); dy = np.zeros((H, W), np.float32)
        for m, a, b, e, g, v, T in self.fluss:
            res = 0
            for k in (0, 1 / 3, 2 / 3):
                p = (t / T + k) % 1
                mx = XX[a:b, e:g] - v[0] * S * T * (p - 0.5); my = YY[a:b, e:g] - v[1] * S * T * (p - 0.5)
                res = res + cv2.remap(self.im, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT) * (1 - np.cos(TAU * p)) / 3
            src[a:b, e:g] = src[a:b, e:g] * (1 - m) + res * m
        if c.get('wasser'):
            wx, wy, gl = self.welle(t)
            dx += wx * self.wasser; dy += wy * self.wasser
            src *= (1 + self.wasser * gl * np.clip((self.lum - 50) / 130, 0, 1) * 0.42)[..., None]
        if self.sterne is not None:
            src *= (1 + self.sterne * (0.1 + 0.75 * np.sin(2.1 * t + self.sph) * np.sin(1.3 * t + 2 * self.sph)))[..., None]
        if self.feuer:
            f = self.fm * (0.25 + self.fh)
            dx += f * (9 * np.sin(YY * 0.035 + 9.5 * t + XX * 0.01) + 6 * np.sin(YY * 0.071 + 14.0 * t - XX * 0.03))
            dy += f * (13 * np.sin(XX * 0.045 + 7.3 * t + YY * 0.012) + 9 * np.sin(XX * 0.085 - 11.1 * t + YY * 0.03))
            fl = 0.5 * np.sin(7.1 * t) * np.sin(3.3 * t + 1) + 0.3 * np.sin(12.7 * t + 2) + 0.2 * np.sin(19.1 * t)
            src *= 1 + (self.fschein * (0.05 + 0.13 * fl))[..., None] * np.float32([0.55, 0.85, 1.15])
            src = np.minimum(src, 255) * (1 - self.fm[..., None] * np.float32([0.30, 0.21, 0.0]))        # Kern bleibt warm
            src *= (1 - 0.07 * self.fm * (1 + np.sin(XX * 0.05 + YY * 0.04 + 13 * t)))[..., None]
        if c.get('wind'):
            boe = 0.65 + 0.35 * np.sin(0.7 * t)
            dx += self.wind * boe * (3.4 * np.sin(1.5 * t + XX * 0.0065 + YY * 0.004) + 1.5 * np.sin(3.1 * t + XX * 0.021 - YY * 0.017))
            dy += self.wind * boe * (1.8 * np.sin(1.9 * t + XX * 0.009 - YY * 0.006) + 1.0 * np.sin(3.7 * t - XX * 0.019 + YY * 0.023))
        if c.get('himmel'):
            dx -= self.himmel * c.get('wolken', 3.0) * (t - self.T / 2)
        for m, a in self.atem:
            dy += m * a * np.sin(TAU * t / 4.6)
        # Kamera: ruhige Fahrt, Vordergrund bewegt sich stärker als der Hintergrund
        p = t / self.T; q = p * p * (3 - 2 * p) * 0.6 + p * 0.4
        kx, ky = c.get('kamera', [1, 0]); st = c.get('tiefe_px', 36)
        zz = c.get('zoom', 0.05)
        mx, my = XX, YY
        for _ in range(5):
            D = cv2.remap(self.D, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            z = 1.045 + zz * q * (0.75 + 0.35 * D)
            mx = (XX - W / 2) / z + W / 2 + kx * st * (q - 0.5) * (D - 0.35)
            my = (YY - H / 2) / z + H / 2 + ky * st * (q - 0.5) * (D - 0.35)
        ax = cv2.remap(dx, mx, my, cv2.INTER_LINEAR); ay = cv2.remap(dy, mx, my, cv2.INTER_LINEAR)
        out = cv2.remap(src.clip(0, 255), mx + ax, my + ay, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
        add = np.zeros((H, W, 3), np.float32)
        if c.get('licht'):
            L = c['licht']; a = self.la
            ray = np.clip(0.5 + 0.28 * np.sin(17 * a + 0.35 * t) + 0.25 * np.sin(29 * a - 0.5 * t + 1) + 0.2 * np.sin(47 * a + 0.3 * t + 2), 0, 1)
            puls = 1 + 0.18 * np.sin(0.9 * t)
            g = (ray * np.exp(-self.lr / L.get('weite', 0.3)) * L.get('strahl', 60) + np.exp(-(self.lr / 0.07) ** 2) * L.get('schein', 45)) * puls
            if L.get('winkel'):
                w0, w1 = np.deg2rad(L['winkel']); g *= np.clip(np.minimum(a - w0, w1 - a) / 0.2, 0, 1)
            g = cv2.resize(g.astype(np.float32), (W, H)) * (1 - 0.6 * D)
            add += g[..., None] * np.float32([0.42, 0.78, 1.0])
        self.punkte(add, t, q, kx * st)
        out = out + add * (1 - np.clip(out, 0, 255) / 255 * 0.75)
        return np.clip(out, 0, 255).astype(np.uint8)

    def stempel(self, add, x, y, r, col):
        R = int(r * 3) + 1; xi, yi = int(x), int(y)
        if not (R <= xi < W - R and R <= yi < H - R): return
        g = np.arange(-R, R + 1, dtype=np.float32)
        gx = np.exp(-((g - (x - xi)) / r) ** 2 / 2); gy = np.exp(-((g - (y - yi)) / r) ** 2 / 2)
        add[yi - R:yi + R + 1, xi - R:xi + R + 1] += (gy[:, None] * gx[None])[..., None] * col

    def punkte(self, add, t, q, fahrt):
        s = self.sp; far = np.float32(self.c.get('staubfarbe', [120, 190, 235]))
        zone = self.c.get('staubzone')
        for i in range(len(s['x'])):
            z = s['z'][i]
            x = (s['x'][i] + s['vx'][i] * t * (0.5 + z) - fahrt * 1.4 * z * q + 14 * np.sin(0.6 * t + s['p'][i])) % W
            y = (s['y'][i] + s['vy'][i] * t * (0.5 + z) + 9 * np.sin(0.8 * t + 2 * s['p'][i])) % H
            hell = (0.45 + 0.55 * np.sin(1.1 * t + 3 * s['p'][i])) * (0.75 - 0.4 * z)
            rand = min(x, W - x, y, H - y) / 80
            if zone:
                hell *= np.exp(-((x / S - zone[0]) / zone[2]) ** 2 - ((y / S - zone[1]) / zone[3]) ** 2) * 1.6
            if hell > 0.02: self.stempel(add, x, y, 1.1 + 3.2 * z * z, far * hell * min(1, rand))
        if self.feuer:
            f, F = self.funken, self.feuer
            for i in range(40):
                a = (t + f['t0'][i]) % f['l'][i]; k = a / f['l'][i]
                x = F['x'] * S + f['x'][i] * (1 + 2.2 * k) + 16 * np.sin(4 * a + f['p'][i]); y = (F['basis'] - 60) * S - f['v'][i] * a
                self.stempel(add, x, y, 1.5 * (1 - 0.5 * k), np.float32([40, 150, 255]) * (1 - k) ** 1.2 * 1.6)


if __name__ == '__main__':
    datei, nn, ziel = sys.argv[1:4]; rest = sys.argv[4] if len(sys.argv) > 4 else '10'
    cfg = json.load(open(datei))[nn]; ordner = os.path.dirname(os.path.abspath(datei))
    if ziel.endswith('.jpg'):
        b = Bewegung(cfg, ordner, 10.0)
        cv2.imwrite(ziel, np.hstack([b.frame(float(x)) for x in rest.split(',')]), [cv2.IMWRITE_JPEG_QUALITY, 92])
    else:
        T = float(rest); b = Bewegung(cfg, ordner, T)
        ff = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                               '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', ziel], stdin=subprocess.PIPE)
        for i in range(int(T * FPS)): ff.stdin.write(b.frame(i / FPS).tobytes())
        ff.stdin.close(); sys.exit(ff.wait())
