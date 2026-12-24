"""TEST (24.12.2026, noch nicht Teil der Serie): Gratis-Bewegung für fertige Ölbilder, 0 Credits.
Aus Bild + Tiefenkarte entstehen Kamerafahrt mit Tiefeneffekt, Wasser, Feuer, Wind, Wolken, Sterne, Lichtstrahlen, Staub, Atmen.
Usage: python3 bewegung.py <szenen.json> <NN> <out.mp4> [Sekunden]          Clip rendern
       python3 bewegung.py <szenen.json> <NN> <out.jpg> <s1,s2,...>         Einzelbilder zur Kontrolle
szenen.json: {"14": {"bild": "14.png", "tiefe": "14_d.npy", "masken": "14_m.npz", "kamera": [1, 0], ...}}, Koordinaten in 1280 x 720.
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


def rein(m, r):
    """Weicher Rand NUR nach innen: ausserhalb der Maske exakt 0, damit Steine, Ufer, Stämme und Hügel nie mitwackeln."""
    d = cv2.distanceTransform(np.pad(m.astype(np.uint8), 1, mode='edge'), cv2.DIST_L2, 5)[1:-1, 1:-1]
    d = np.clip(d / r, 0, 1).astype(np.float32)
    return d * d * (3 - 2 * d) * m


class Bewegung:
    def __init__(self, c, ordner, dauer):
        self.c, self.T = c, dauer
        im = cv2.imread(os.path.join(ordner, c['bild']))
        self.im = cv2.resize(im, (W, H), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
        self.D0 = cv2.resize(np.load(os.path.join(ordner, c['tiefe'])), (W, H), interpolation=cv2.INTER_CUBIC).clip(0, 1)
        self.D = cv2.resize(cv2.GaussianBlur(cv2.resize(self.D0, (W // 8, H // 8), interpolation=cv2.INTER_AREA), (0, 0), 11), (W, H))   # sehr weich: Kamera verzerrt keine Gegenstände
        self.tiere = []
        if c.get('tiere'):                                       # Tiere als eigene Ebenen, siehe tiere.py
            import tiere
            al = np.load(os.path.join(ordner, c['tiermasken']))
            q = lambda n: (cv2.imread(os.path.join(ordner, n[0] + '.png')), np.load(os.path.join(ordner, n[0] + '_t.npz'))[n[1]])
            self.tiere = [tiere.Tier(z, self.im, al[z['name']], S, 3 + 5 * k, q) for k, z in enumerate(c['tiere'])]
            self.im = tiere.leerer_hintergrund(self.im, [al[z['name']] for z in c['tiere']], S, self.tiere)
        self.lum = self.im.mean(2)
        z = np.load(os.path.join(ordner, c['masken']))
        self.M = M = {k: cv2.resize(z[k].astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR) > 0.5 for k in z.files}
        nix = np.zeros((H, W), bool)
        fall = M.get('fall', nix)
        self.wasser = rein(M.get('wasser', nix) & ~fall, 9)
        # Laub darf sich über freiem Himmel bewegen, sonst nirgends
        laub = M.get('laub', nix)
        frei = laub | (M.get('luft', nix) & (cv2.dilate(laub.astype(np.uint8), np.ones((25, 25))) > 0))
        self.wind = rein(frei, 12) + 0.55 * rein(M.get('blumen', nix), 14)
        self.himmel = rein(M.get('himmel', nix) & ~frei, 40)
        if c.get('wolkenzone'): self.himmel *= poly([c['wolkenzone']], 25)
        for x, y, r in c.get('sonne_fest', []):
            self.himmel *= 1 - np.clip(1.5 * blob(x, y, r, r), 0, 1)
        person = rein(M.get('person', nix), 34)
        self.atem = [(blob(x, y, rx, ry) * person, a) for x, y, rx, ry, a in c.get('atem', [])]
        r = np.random.default_rng(5)
        self.sterne = None
        if c.get('sterne'):
            hell = np.clip((self.lum - cv2.GaussianBlur(self.lum, (0, 0), 6) - 14) / 30, 0, 1) * poly(c['sterne'], 5) * (self.D0 < 0.04)
            self.sterne = cv2.GaussianBlur(cv2.dilate(hell.astype(np.float32), np.ones((5, 5))), (0, 0), 1.5)
            ph = r.uniform(0, TAU, (H // 60 + 1, W // 60 + 1)).astype(np.float32)
            self.sph = cv2.resize(ph, (W, H), interpolation=cv2.INTER_NEAREST)
        self.fluss = []
        for f in c.get('fluss', []):                             # Wasserfall: drei versetzte Phasen, damit nichts pulsiert
            x0, y0, x1, y1 = [int(v * S) for v in f['box']]
            m = fall[y0:y1, x0:x1]
            nur = cv2.inpaint(self.im[y0:y1, x0:x1].clip(0, 255).astype(np.uint8), (~m).astype(np.uint8), 5, cv2.INPAINT_TELEA)   # nur Wasser als Quelle, nie Fels
            self.fluss.append((rein(fall, 7)[y0:y1, x0:x1, None], nur.astype(np.float32), y0, y1, x0, x1, f['v'], f.get('dauer', 0.9)))
        self.feuer = c.get('feuer')
        if self.feuer:                                           # Flamme als eigene Lichtschicht über unbewegtem Hintergrund
            F = self.feuer
            fl = cv2.dilate(M['flamme'].astype(np.uint8), np.ones((9, 9)))
            klein = cv2.resize(self.im.clip(0, 255).astype(np.uint8), (W // 2, H // 2), interpolation=cv2.INTER_AREA)
            leer = cv2.inpaint(klein, cv2.resize(fl, (W // 2, H // 2), interpolation=cv2.INTER_NEAREST), 7, cv2.INPAINT_TELEA)
            leer = cv2.resize(leer, (W, H)).astype(np.float32)
            a = cv2.GaussianBlur(fl.astype(np.float32), (0, 0), 2)[..., None] * fl[..., None]
            self.flamme = np.maximum(self.im - leer, 0) * a
            self.ohne = self.im - self.flamme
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

    def verschiebung(self, t):
        """Eigenbewegung im Bild in Pixeln (ohne Kamera, Wasserfall und Flamme)."""
        c = self.c
        dx = np.zeros((H, W), np.float32); dy = np.zeros((H, W), np.float32); gl = None
        if 'wasser' in self.M:
            wx, wy, gl = self.welle(t)
            dx += wx * self.wasser; dy += wy * self.wasser
        boe = 0.65 + 0.35 * np.sin(0.7 * t)
        dx += self.wind * boe * (3.4 * np.sin(1.5 * t + XX * 0.0065 + YY * 0.004) + 1.5 * np.sin(3.1 * t + XX * 0.021 - YY * 0.017))
        dy += self.wind * boe * (1.8 * np.sin(1.9 * t + XX * 0.009 - YY * 0.006) + 1.0 * np.sin(3.7 * t - XX * 0.019 + YY * 0.023))
        dx -= self.himmel * c.get('wolken', 3.0) * (t - self.T / 2)
        for m, a in self.atem:
            dy += m * a * np.sin(TAU * t / 4.6)
        return dx, dy, gl

    def szene(self, t):
        """Bild mit Eigenbewegung, noch ohne Kamera und Licht."""
        t = float(t)
        src = (self.ohne if self.feuer else self.im).copy()
        dx, dy, gl = self.verschiebung(t)
        for m, nur, a, b, e, g, v, T in self.fluss:
            res = 0
            for k in (0, 1 / 3, 2 / 3):
                p = (t / T + k) % 1
                mx = XX[a:b, e:g] - e - v[0] * S * T * (p - 0.5); my = YY[a:b, e:g] - a - v[1] * S * T * (p - 0.5)
                res = res + cv2.remap(nur, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT) * (1 - np.cos(TAU * p)) / 3
            src[a:b, e:g] = src[a:b, e:g] * (1 - m) + res * m
        if gl is not None:
            src *= (1 + self.wasser * gl * np.clip((self.lum - 50) / 130, 0, 1) * 0.42)[..., None]
        if self.sterne is not None:
            src *= (1 + self.sterne * (0.1 + 0.75 * np.sin(2.1 * t + self.sph) * np.sin(1.3 * t + 2 * self.sph)))[..., None]
        out = cv2.remap(src.clip(0, 255), XX + dx, YY + dy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
        still = (dx == 0) & (dy == 0)
        out[still] = src[still]
        if self.feuer:
            f = 0.12 + self.fh
            fx = f * (9 * np.sin(YY * 0.035 + 9.5 * t + XX * 0.01) + 6 * np.sin(YY * 0.071 + 14.0 * t - XX * 0.03))
            fy = f * (13 * np.sin(XX * 0.045 + 7.3 * t + YY * 0.012) + 9 * np.sin(XX * 0.085 - 11.1 * t + YY * 0.03))
            flackern = 0.5 * np.sin(7.1 * t) * np.sin(3.3 * t + 1) + 0.3 * np.sin(12.7 * t + 2) + 0.2 * np.sin(19.1 * t)
            out = out * (1 + (self.fschein * (0.03 + 0.12 * flackern))[..., None] * np.float32([0.55, 0.85, 1.15]))
            out += cv2.remap(self.flamme, XX + fx, YY + fy, cv2.INTER_LINEAR) * (0.94 + 0.08 * flackern) * np.float32([0.8, 0.93, 1.0])
        for z in self.tiere: z.male(out, t)
        return out.clip(0, 255)

    def frame(self, t):
        c = self.c
        # Kamera: ruhige Fahrt, Vordergrund bewegt sich stärker als der Hintergrund
        p = t / self.T; q = p * p * (3 - 2 * p) * 0.6 + p * 0.4
        kx, ky = c.get('kamera', [1, 0]); st = c.get('tiefe_px', 16)
        zz = c.get('zoom', 0.05)
        mx, my = XX, YY
        for _ in range(2):
            D = cv2.remap(self.D, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            z = 1.045 + zz * q * (0.9 + 0.1 * D)
            mx = (XX - W / 2) / z + W / 2 + kx * st * (q - 0.5) * (D - 0.35)
            my = (YY - H / 2) / z + H / 2 + ky * st * (q - 0.5) * (D - 0.35)
        out = cv2.remap(self.szene(t), mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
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
