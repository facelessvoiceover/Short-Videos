#!/usr/bin/env python3
"""Tiere im fertigen Bild beleben (Zusatz zu bewegung.py, 0 Credits): herumschauen, Ohren zucken, blinzeln, grasen, atmen,
Vögel schlagen mit den Flügeln und fliegen. Jedes Tier ist eine ausgeschnittene Ebene (NN_t.npz) über nachgemaltem Hintergrund.
Nur die genannten Gelenke bewegen sich, Körper und Beine bleiben stehen. Koordinaten im 1280x720-Bild, Winkel in Grad (+ = im Uhrzeigersinn).

Eintrag in szenen.json unter "tiere": {"name": ..., "kopf": [{"gelenk": [x,y], "voll": [x,y], "grad": 5, "takt": 3}],
"gier": [[x,y,rx,ry,px]], "ohren": [[ansatz_x,ansatz_y,spitze_x,spitze_y,grad]], "augen": [[x,y,rx,ry]], "atem": [[x,y,rx,ry,px]],
"grasen": 5, "wende": [mitte_x, hals_y, weich], "fluegel": [...], "flug": {...}, "flattern": [start_s, ...]}
"""
import cv2, numpy as np
TAU = 2 * np.pi


def st(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)


def blicke(t, seed, takt, dauer=0.55, zahl=2):
    """Blickrichtungen -1..1: hält still, dreht zügig weiter, hält wieder (so schauen Tiere wirklich)."""
    r = np.random.default_rng(seed); wechsel = 0.4 + np.cumsum(r.uniform(0.6, 1.4, 40) * takt) - takt * 0.6
    ziel = r.uniform(0.55, 1, (41, zahl)) * np.where(np.arange(41) % 2, 1, -1)[:, None] * r.choice([1, 1, 1, -0.4], (41, zahl)); ziel[0] = 0
    v = ziel[0].copy()
    for k, w in enumerate(wechsel): v = v + (ziel[k + 1] - ziel[k]) * st((t - w) / dauer)
    return v


def pulse(t, seed, takt, breite):
    r = np.random.default_rng(seed); z = r.uniform(0.3, 1) * takt + np.cumsum(np.r_[0, r.uniform(0.6, 1.5, 40) * takt])
    d = np.abs(t - z); return float(st(1 - d.min() / breite))


def feld(X, Y, g, v, grad_, grenze=None):
    """Gewicht 0 am Gelenk bis 1 am Kopf, dazu die Verschiebung einer Drehung um das Gelenk."""
    u = np.float32(v) - np.float32(g); L = np.hypot(*u); u /= L
    w = st(((X - g[0]) * u[0] + (Y - g[1]) * u[1]) / L)
    if grenze is not None: w = w * st(1.6 - np.hypot(X - grenze[0], Y - grenze[1]) / grenze[2])
    a = np.deg2rad(grad_) * w; c, s = np.cos(a), np.sin(a); x, y = X - g[0], Y - g[1]
    return c * x + s * y - x, -s * x + c * y - y                    # Rückwärts-Verschiebung (woher der Bildpunkt kommt)


class Tier:
    def __init__(self, q, im, alpha, S, seed, quelle=None):
        self.q, self.S, self.seed = q, S, seed; H, W = im.shape[:2]
        a = cv2.resize(alpha, (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255
        ys, xs = np.where(a > 0.05); f = q.get('flug'); m = 45
        ex = [0, 0] if not f else [abs(f.get('v', [0, 0])[k]) * 8 * S + 12 * S for k in (0, 1)]
        if q.get('flattern'): ex = [70 * S, 60 * S]
        self.x0, self.x1 = int(max(0, xs.min() - m - ex[0])), int(min(W, xs.max() + m + ex[0]))
        self.y0, self.y1 = int(max(0, ys.min() - m - ex[1])), int(min(H, ys.max() + m + ex[1]))
        r = np.s_[self.y0:self.y1, self.x0:self.x1]; self.r = r
        Y, X = np.mgrid[self.y0:self.y1, self.x0:self.x1].astype(np.float32); self.X, self.Y = (X + .5) / S - .5, (Y + .5) / S - .5
        self.L = np.dstack([im[r] * a[r][..., None], a[r]]).astype(np.float32)
        self.teile = []
        for f_ in q.get('fluegel', []):
            if f_.get('leih'):                                       # Vogel sitzt mit angelegten Flügeln: offener Flügel aus einem anderen eigenen Bild
                bild, al = quelle(f_['leih']); a2 = al.astype(np.float32) / 255
            else: bild, a2 = None, None
            p = np.zeros((720, 1280), np.uint8); cv2.fillPoly(p, [np.int32(f_['poly'])], 1)
            if bild is None:
                p = cv2.GaussianBlur(cv2.resize(p, (W, H)).astype(np.float32), (0, 0), 1)[r][..., None]
                T = self.L * p; self.teile.append((f_, T, None))
            else:
                b = bild.astype(np.float32); al = a2 * p
                if f_.get('farbe'):
                    g = b.mean(2); g = (g - np.median(g[al > .5])) / 190 + .9; b = np.clip(g, .72, 1.08)[..., None] * np.float32(f_['farbe'])
                self.teile.append((f_, cv2.GaussianBlur(np.dstack([b * al[..., None], al]).astype(np.float32), (0, 0), .75), 1))
        self.K = self.L
        for f_, T, leih in self.teile:
            if not leih: self.K = np.clip(self.K - T, 0, None)

    def fluegelbild(self, t, f_, T, leih, e, verschub):
        S = self.S; F = self.q.get('flug', {}); hz = F.get('hz', 4.4 if leih else 3.0)
        g, sp = np.float32(f_['gelenk']), np.float32(f_['spitze']); U = sp - g; Hh = np.float32(f_['quer']); v = np.float32(f_['achse'])
        out = 0
        for dt in (-0.009, 0, 0.009):                                # leichte Bewegungsunschärfe
            tt = t + dt; ph = TAU * hz * tt + self.seed
            schlag = 0.5 - 0.5 * np.cos(ph + 0.35 * np.sin(ph))
            if not leih: schlag *= 0.35 + 0.65 * st(1.3 + 1.5 * np.sin(0.9 * tt + self.seed))   # dazwischen kurz gleiten
            phi = np.deg2rad(f_.get('von', -4) + (f_.get('bis', 118) - f_.get('von', -4)) * schlag)
            U2 = (U * np.cos(phi) + Hh * np.sin(phi)) * max(e, 0.02)
            M = np.stack([v, U2], 1) @ np.linalg.inv(np.stack([v, U], 1)); z = g
            if leih:
                w = np.deg2rad(f_.get('dreh', 0)); R = np.float32([[np.cos(w), -np.sin(w)], [np.sin(w), np.cos(w)]]) * f_['mass']
                if f_.get('spiegel'): R = np.diag([-1, 1]) @ R
                M = R @ M * (0.6 + 0.4 * e); z = np.float32(f_['an'])
            z = z + verschub
            if leih: A = np.c_[M * S, (z - M @ g) * S - [self.x0, self.y0]]
            else:
                o = np.float32([self.x0, self.y0]); A = np.c_[M, z * S - o - M @ (g * S - o)]
            out = out + cv2.warpAffine(T, np.float32(A), (self.x1 - self.x0, self.y1 - self.y0), flags=cv2.INTER_LINEAR) / 3
        return out

    def ebene(self, t):
        q, S, s0 = self.q, self.S, self.seed; X, Y = self.X, self.Y
        dx = np.zeros_like(X); dy = np.zeros_like(X); K = self.K
        def dazu(d): nonlocal dx, dy; dx = dx + d[0]; dy = dy + d[1]
        # Ohren und Augen zuerst (sie sitzen auf dem Kopf), danach Kopf und Hals
        for k, (ax, ay, sx, sy, gr) in enumerate(q.get('ohren', [])):
            z = pulse(t, s0 * 7 + k, 2.6, 0.13) + 0.8 * pulse(t - 0.24, s0 * 7 + k, 2.6, 0.12)
            L = np.hypot(sx - ax, sy - ay)
            if z > 0: dazu(feld(X, Y, (ax, ay), (ax + .5 * (sx - ax), ay + .5 * (sy - ay)), gr * z, ((ax + sx) / 2, (ay + sy) / 2, .62 * L)))
        yaw, nick = blicke(t, s0, q.get('takt', 2.6), q.get('dauer', 0.6))
        for x, y, rx, ry, px in q.get('gier', []):
            d2 = np.clip(1 - ((X - x) / rx) ** 2 - ((Y - y) / ry) ** 2, 0, 1); dazu((-px * yaw * d2 * d2 * (3 - 2 * d2) * .9, -.35 * px * nick * d2 * d2))
        ga = q.get('grasen', 0)
        if ga: nick = 0.5 * nick + 0.55 * np.sin(TAU * 1.15 * t + s0) * st(1.2 + 1.6 * np.sin(0.8 * t + s0))
        for h in q.get('kopf', []): dazu(feld(X, Y, h['gelenk'], h['voll'], h['grad'] * (nick if h.get('nick', 1) else yaw), h.get('grenze')))
        for x, y, rx, ry, px in q.get('atem', []):
            g = np.exp(-((X - x) / rx) ** 2 - ((Y - y) / ry) ** 2); b = np.sin(TAU * t / q.get('atemzug', 3.2) + s0); dazu((-px * b * g * (X - x) / rx, -px * b * g * (Y - y) / ry))
        z = pulse(t, s0 * 11 + 3, 3.1, 0.13)
        if z > 0 and q.get('augen'):                                 # Lid: Fellton von oberhalb legt sich kurz über das Auge
            K = K.copy()
            for x, y, rx, ry in q['augen']:
                j, i = [int((v + .5) * S - o) for v, o in ((y - 1.7 * ry, self.y0), (x, self.x0))]; n = max(1, int(.35 * ry * S)); k = max(1, int(.6 * rx * S))
                j2 = int((y + 1.9 * ry + .5) * S - self.y0); ton = (K[j - n:j + n + 1, i - k:i + k + 1].mean((0, 1)) + K[j2 - n:j2 + n + 1, i - k:i + k + 1].mean((0, 1))) / 2
                unten = y - 1.15 * ry + 2.2 * ry * z - .35 * ry * ((X - x) / rx) ** 2
                w = st((1.3 - np.hypot((X - x) / rx, (Y - y) / ry)) / .4) * st((unten - Y) / (.3 * ry) + .5)
                naht = np.exp(-((Y - unten + .1 * ry) / (.22 * ry)) ** 2) * st((1.25 - np.hypot((X - x) / rx, (Y - y) / ry)) / .4)
                f = ton[None, None] * np.float32([1, 1, 1, 1]); K = K * (1 - w[..., None]) + f * w[..., None]
                K[..., :3] *= (1 - .55 * z * naht)[..., None]
        if q.get('wende'):                                           # Vogelkopf: blitzschnell umdrehen, wie es Vögel tun
            cx, hy, weich = q['wende']; w = st((hy + weich - Y) / (2 * weich))[..., None]
            r = np.random.default_rng(s0 + 50); zeit = np.cumsum(r.uniform(.8, 2.4, 30)); c = 1.0
            for k, z in enumerate(zeit):
                p = np.clip((t - z) / .1, 0, 1); c = np.cos(np.pi * p) * (1 if k % 2 == 0 else -1) if t >= z else c
            c = np.sign(c + 1e-6) * max(abs(c), .62)
            mx = ((cx + (X - cx) / c + .5) * S - .5 - self.x0).astype(np.float32); my = ((Y + .5) * S - .5 - self.y0).astype(np.float32)
            K = K * (1 - w) + cv2.remap(K * w, mx, my, cv2.INTER_LINEAR)
        F = q.get('flug'); e = 1.0; vs = np.zeros(2, np.float32)
        if F:
            hz = F.get('hz', 3.0); v = F.get('v', [0, 0])
            vs = np.float32([v[0] * (t - 5) + 4 * np.sin(.8 * t + s0), v[1] * (t - 5) + 4 * np.sin(1.1 * t + 2 * s0) + F.get('hub', 1.6) * np.cos(TAU * hz * t + s0 - 2.2)])
        if q.get('flattern'):
            e = max(float(st((t - a) / .16) * st((a + d - t) / .2)) for a, d in q['flattern']); vs = np.float32([0, -q.get('sprung', 2.5) * e * (1 + .35 * np.sin(TAU * 4.4 * t))])
        if np.abs(dx).max() > 1e-4 or np.abs(dy).max() > 1e-4 or np.abs(vs).max() > 1e-4:
            K = cv2.remap(K, ((X + dx - vs[0] + .5) * S - .5 - self.x0).astype(np.float32), ((Y + dy - vs[1] + .5) * S - .5 - self.y0).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT)
        R = np.zeros_like(K)
        lagen = [(f_, self.fluegelbild(t, f_, T, l, e, vs)) for f_, T, l in self.teile if not l or e > .02]
        for E in [b for f_, b in lagen if f_.get('hinten')] + [K] + [b for f_, b in lagen if not f_.get('hinten')]:
            a = np.clip(E[..., 3:], 0, 1); R = R * (1 - a) + np.dstack([E[..., :3], a])
        return R

    def bewegt(self):
        """Wo sich dieses Tier je bewegt (0..1). Nur dort wird der Hintergrund nachgemalt, sonst bleibt das Original scharf."""
        m = np.zeros(self.L.shape[:2], np.float32); ruhe = self.L
        for t in np.arange(0, 10, .3): m = np.maximum(m, np.abs(self.ebene(t) - ruhe)[..., :3].max(2))
        return cv2.dilate(cv2.morphologyEx((m > 16).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3))), np.ones((9, 9)))

    def male(self, out, t):
        R = self.ebene(float(t)); out[self.r] = out[self.r] * (1 - R[..., 3:]) + R[..., :3]


def leerer_hintergrund(im, masken, S, tiere):
    """Bild ohne die Tiere: Lücken aus der Umgebung nachgemalt, mit Leinwand-Körnung aus dem Nachbarbereich."""
    H, W = im.shape[:2]; klein = cv2.resize(im.clip(0, 255).astype(np.uint8), (1280, 720), interpolation=cv2.INTER_AREA)
    m = np.max([cv2.dilate((a > 12).astype(np.uint8), np.ones((13, 13) if (a > 12).sum() < 6000 else (9, 9))) for a in masken], axis=0)   # kleine Vögel grosszügiger (Schnabel)
    voll = cv2.inpaint(klein, m, 5, cv2.INPAINT_TELEA).astype(np.float32)
    glatt = cv2.GaussianBlur(voll, (0, 0), 2.2); korn = klein - cv2.GaussianBlur(klein.astype(np.float32), (0, 0), 2.2); korn = np.clip(korn, -7, 7)
    frei = 1 - m; k = np.zeros_like(korn); offen = m > 0
    for dx, dy in [(0, -40), (45, 0), (-45, 0), (0, 45), (90, 0), (-90, 0), (0, 110), (140, 0), (-140, 0), (220, 0), (-220, 0)]:
        A = np.float32([[1, 0, dx], [0, 1, dy]]); f = (cv2.warpAffine(frei, A, (1280, 720)) > 0) & offen
        k[f] = cv2.warpAffine(korn, A, (1280, 720))[f]; offen &= ~f
    neu = cv2.resize(glatt + .7 * k, (W, H), interpolation=cv2.INTER_CUBIC)
    b = np.zeros((H, W), np.uint8)
    for z in tiere: b[z.r] = np.maximum(b[z.r], z.bewegt())
    a = cv2.GaussianBlur(cv2.resize(m.astype(np.float32), (W, H)) * b, (0, 0), 1.2)[..., None]
    return im * (1 - a) + neu.clip(0, 255) * a
