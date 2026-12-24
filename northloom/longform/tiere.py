#!/usr/bin/env python3
"""Tiere im fertigen Bild beleben (Zusatz zu bewegung.py, 0 Credits): herumschauen, Ohren zucken, blinzeln, grasen, atmen,
Vögel schlagen mit den Flügeln und fliegen. Jedes Tier ist eine ausgeschnittene Ebene (NN_t.npz) über nachgemaltem Hintergrund.
Nur die genannten Gelenke bewegen sich, Körper und Beine bleiben stehen. Koordinaten im 1280x720-Bild, Winkel in Grad (+ = im Uhrzeigersinn).

Vogelflug nach Zeitlupen-Messungen (Quellen: bewegung_test/VOGELFLUG.md): Abschlag länger als Aufschlag, oben kurzer Halt, Flügel faltet
sich beim Hochziehen, Singvögel fliegen in Schüben (Schläge, dann Flügel zu und fallen), Körper hebt sich verzögert, Kopf bleibt ruhig.

Eintrag in szenen.json unter "tiere": {"name": ..., "kopf": [{"gelenk": [x,y], "voll": [x,y], "grad": 5, "takt": 3}],
"schaedel": [{"poly": Kopf samt Ohren, "gelenk": [x,y], "hals": px, "grad": 5}] (starrer Kopf, für grosse Tiere immer dies statt "kopf"/"gier"), "gier": [[x,y,rx,ry,px]], "ohren": [[ansatz_x,ansatz_y,spitze_x,spitze_y,grad]], "augen": [[x,y,rx,ry]], "atem": [[x,y,rx,ry,px]],
"grasen": px (Ruck nach oben pro Biss), "kiefer": [[x,y,rx,ry,px]] (kaut), "schweif": [[ansatz x,y, spitze x,y, grad, bereich x,y,r]], "schaedel"."seit": px, "wende": [mitte_x, hals_y, weich], "eng": hals_y (sitzender Vogel, darunter bleibt der Hintergrund bis auf "eng_px" ums Tier Original), "fluegel": [...], "flug": {...}, "flattern": [start_s, ...]}
"""
import cv2, numpy as np
TAU = 2 * np.pi
DAUER = 10.                                                          # Länge der Szene in Sekunden (leben.py setzt sie), damit der Hintergrund für jede Stellung reicht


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


def ohrstellung(t, seed, takt=2.2):
    """Ohr dreht zügig in eine neue Stellung und bleibt dort (0..1), dazwischen selten ein kurzes Doppelzucken gegen Fliegen."""
    a = .5 + .5 * blicke(t, seed, takt, .2, 1)[0]; return .75 * a + .8 * pulse(t, seed + 9, 5, .08) + .6 * pulse(t - .17, seed + 9, 5, .08)


def rupfen(t, seed, hz=1.15):
    """Grasen: Biss für Biss ein kurzer Ruck nach oben (0..1), in Serien mit kleinen Suchpausen."""
    r = np.random.default_rng(seed); z = np.cumsum(r.uniform(.85, 1.2, 200) / hz); z = z[(np.arange(200) + seed) % 7 != 0]; u = t - z[z <= t].max() if (z <= t).any() else 9
    return float(st(u / .13) * (1 - st((u - .13) / .42)))


def atemzug(t, dauer, s0):
    """-1..1: Einatmen 40 %, Ausatmen 45 %, dann kurze Ruhe."""
    u = (t / dauer + s0 * .37) % 1; return 2 * float(st(u / .4) if u < .4 else 1 - st((u - .4) / .45)) - 1


def feld(X, Y, g, v, grad_, grenze=None):
    """Gewicht 0 am Gelenk bis 1 am Kopf, dazu die Verschiebung einer Drehung um das Gelenk."""
    u = np.float32(v) - np.float32(g); L = np.hypot(*u); u /= L
    w = st(((X - g[0]) * u[0] + (Y - g[1]) * u[1]) / L)
    if grenze is not None: w = w * st(1.6 - np.hypot(X - grenze[0], Y - grenze[1]) / grenze[2])
    a = np.deg2rad(grad_) * w; c, s = np.cos(a), np.sin(a); x, y = X - g[0], Y - g[1]
    return c * x + s * y - x, -s * x + c * y - y                    # Rückwärts-Verschiebung (woher der Bildpunkt kommt)


AB = .6                                                              # Anteil des Abschlags an einem Flügelschlag


def flugplan(hz, seed, schlaege, pause, kraft, halt):
    """Zeitplan eines fliegenden Vogels, 240 Werte/s ab t=-8: Schlagphase, Pause (0..1), Höhe (px, + = oben) und der schnelle Anteil davon."""
    dt = 1 / 240; n = int(20 / dt); r = np.random.default_rng(seed); ph = np.zeros(n); b = np.zeros(n); P = r.uniform(0, 1); rest = 0.; ziel = np.floor(P) + r.integers(*schlaege) + halt
    for i in range(n):
        if rest > 0: rest -= dt; b[i] = 1
        else:
            P += hz * dt
            if P >= ziel: P = ziel; rest = r.uniform(*pause); ziel = np.floor(P) + r.integers(*schlaege) + halt
        ph[i] = P
    g = lambda z, s_: np.convolve(np.pad(z, 400, 'edge'), (lambda k: k / k.sum())(np.exp(-.5 * (np.arange(-400, 401) * dt / s_) ** 2)), 'valid')
    ph, b = g(ph, .012), g(b, .035); q = ph % 1; hub = np.where(q < AB, np.sin(np.pi * np.clip(q / AB, 0, 1)) ** 2, 0) * (1 - b); a = kraft * (hub / hub.mean() - 1)
    y = np.zeros(n); v = 0.; w = 1.6
    for i in range(1, n): v += (a[i] - 1.3 * w * v - w * w * y[i - 1]) * dt; y[i] = y[i - 1] + v * dt
    return ph, b, y, y - g(y, .6 / hz)


class Tier:
    def __init__(self, q, im, alpha, S, seed, quelle=None):
        self.q, self.S, self.seed = q, S, seed; H, W = im.shape[:2]
        a = cv2.resize(alpha, (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255
        ys, xs = np.where(a > 0.05); f = q.get('flug'); m = 45
        ex = [0, 0] if not f else [abs(f.get('v', [0, 0])[k]) * 5.2 * S + 12 * S for k in (0, 1)]
        if q.get('flattern'): ex = [70 * S, 60 * S]
        self.x0, self.x1 = int(max(0, xs.min() - m - ex[0])), int(min(W, xs.max() + m + ex[0]))
        self.y0, self.y1 = int(max(0, ys.min() - m - ex[1])), int(min(H, ys.max() + m + ex[1]))
        r = np.s_[self.y0:self.y1, self.x0:self.x1]; self.r = r
        Y, X = np.mgrid[self.y0:self.y1, self.x0:self.x1].astype(np.float32); self.X, self.Y = (X + .5) / S - .5, (Y + .5) / S - .5
        F_ = im[r]; A_ = a[r]
        for poly in q.get('weg', []): A_ = A_ * (1 - cv2.GaussianBlur(self.flaeche(poly, W, H), (0, 0), .8)[r])   # Himmel oder Laub, das nicht zum Tier gehört
        for poly in q.get('dunkel', []):                             # Füsse: nur die dunklen Zehen gehören zum Tier, der helle Himmel dazwischen nicht
            w = self.flaeche(poly, W, H)[r]; A_ = A_ * (1 - w * np.clip((F_.mean(2) - 95) / 45, 0, 1))
        if q.get('saum'):                                            # Himmelsfarbe aus den Rändern rechnen, sonst liegt sie beim Abschlag als heller Strich auf dem Körper
            um = cv2.dilate((A_ > .03).astype(np.uint8), np.ones((9, 9))); hin = cv2.inpaint(F_.clip(0, 255).astype(np.uint8), um, 5, cv2.INPAINT_TELEA).astype(np.float32)
            F_ = np.clip((F_ - (1 - A_[..., None]) * hin) / np.maximum(A_[..., None], .12), 0, 255)
            fest = (A_ > .97).astype(np.uint8); innen = cv2.erode(fest, np.ones((3, 3)))   # Randsaum: Farbe von innen
            if innen.any():
                rand = (fest | (A_ > .03)) & (1 - innen) & cv2.dilate(innen, np.ones((7, 7))); voll_ = cv2.inpaint(F_.astype(np.uint8), rand.astype(np.uint8) | (A_ <= .03), 3, cv2.INPAINT_TELEA)
                F_ = np.where(rand[..., None] > 0, .3 * F_ + .7 * voll_, F_)
            F_ = np.where((self.Y > q['saum'])[..., None], im[r], F_)            # Füsse bleiben im Original
        self.L = np.dstack([F_ * A_[..., None], A_]).astype(np.float32)
        self.schaedel = []; self.lider = {}
        for h in q.get('schaedel', []):                              # Kopf starr (Gewicht 1 samt Ohren und Kiefer), nur der Hals daneben biegt sich
            p = np.zeros((720, 1280), np.uint8); cv2.fillPoly(p, [np.int32(h['poly'])], 1)
            d = cv2.resize(cv2.distanceTransform(1 - p, cv2.DIST_L2, 5), (W, H))[r]; self.schaedel.append((h, st(1 - d / h['hals'])))
        self.teile = []; abzug = []
        for f_ in q.get('fluegel', []):
            if f_.get('leih'):                                       # Vogel sitzt mit angelegten Flügeln: offener Flügel aus einem anderen eigenen Bild
                bild, al = quelle(f_['leih']); a2 = al.astype(np.float32) / 255
            else: bild, a2 = None, None
            if bild is None:
                p = cv2.GaussianBlur(self.flaeche(f_['poly'], W, H), (0, 0), .8)[r][..., None]
                T = self.L * p; abzug.append(T)                      # vom Körper wird die Originalfläche abgezogen, nicht die umgefärbte
                if f_.get('kante'):                                  # heller Himmelssaum der Flügelkante bekommt die Farbe von weiter innen
                    k = (T[..., 3] > .9).astype(np.uint8); i_ = cv2.erode(k, np.ones((3, 3)), iterations=int(f_['kante'])); roh = (T[..., :3] / np.maximum(T[..., 3:], .02)).clip(0, 255).astype(np.uint8)
                    nah = cv2.dilate(k, np.ones((9, 9))); T = np.dstack([np.where((nah & (1 - i_))[..., None] > 0, cv2.inpaint(roh, nah & (1 - i_), 3, cv2.INPAINT_TELEA), roh) * T[..., 3:], T[..., 3]]).astype(np.float32)
                self.teile.append((f_, T, None))
            else:
                p = np.zeros((720, 1280), np.uint8); cv2.fillPoly(p, [np.int32(f_['poly'])], 1)
                b = bild.astype(np.float32); al = a2 * p
                if f_.get('farbe'):
                    g = b.mean(2); g = (g - np.median(g[al > .5])) / 190 + .9; b = np.clip(g, .72, 1.08)[..., None] * np.float32(f_['farbe'])
                self.teile.append((f_, cv2.GaussianBlur(np.dstack([b * al[..., None], al]).astype(np.float32), (0, 0), .75), 1))
        self.K = self.L
        eigene = [T for _, T, leih in self.teile if not leih]
        for T in abzug: self.K = np.clip(self.K - T, 0, None)
        if q.get('ruecken'):                                         # Flügelwurzel bleibt auch auf dem Rücken stehen, sonst reisst dort eine Lücke auf
            p = np.zeros((720, 1280), np.uint8); cv2.fillPoly(p, [np.int32(q['ruecken'])], 1); p = cv2.GaussianBlur(cv2.resize(p, (W, H)).astype(np.float32), (0, 0), 1.5)[r][..., None]
            self.K = self.K + (self.L - self.K) * p
        if eigene and q.get('schliessen', 11):                       # Unter den Flügelansätzen Körper und Kopf ergänzen, sonst klafft beim Abschlag eine Naht
            n = int(q.get('schliessen', 11) * S) | 1; k = (self.K[..., 3] > .5).astype(np.uint8)
            zu = cv2.morphologyEx(np.pad(k, n), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)))[n:-n, n:-n]
            loch = zu * (np.max([T[..., 3] for T in eigene], axis=0) > .1) * (1 - cv2.erode(k, np.ones((3, 3))))
            farbe = cv2.inpaint((self.K[..., :3] / np.maximum(self.K[..., 3:], .02)).clip(0, 255).astype(np.uint8), 1 - cv2.erode(k, np.ones((3, 3))), 4, cv2.INPAINT_TELEA) if loch.any() else None
            if farbe is not None:
                w = cv2.GaussianBlur(loch.astype(np.float32), (0, 0), .8)[..., None] * (self.L[..., 3:] > .05)
                self.K = self.K * (1 - w) + np.dstack([farbe.astype(np.float32), np.ones(k.shape, np.float32)]) * w
        k = np.argwhere(self.K[..., 3] > .004); self.kasten = (*k.min(0), *(k.max(0) + 1)) if len(k) else (0, 0, 1, 1)
        if f: self.plan = flugplan(f.get('hz', 4), seed, f.get('schlaege', [4, 8]), f.get('pause', [.22, .36]), f.get('kraft', 300), .4 * AB if f.get('gleiten') else (1 + AB) / 2)
        self.streifen = []
        for f_, T, leih in self.teile:                               # Flügel in Streifen von der Schulter zur Spitze: die Spitze schwingt nach
            U = np.float32(f_['spitze']) - f_['gelenk']; v = np.float32(f_['achse']); inv = np.linalg.inv(np.stack([v, U], 1)); h_, w_ = T.shape[:2]
            yy, xx = np.mgrid[0:h_, 0:w_].astype(np.float32)
            if not leih: xx, yy = (xx + self.x0 + .5) / S - .5, (yy + self.y0 + .5) / S - .5
            sp = inv[1, 0] * (xx - f_['gelenk'][0]) + inv[1, 1] * (yy - f_['gelenk'][1]); N = 5; Q = []
            ja = T[..., 3] > .01; pix = 1 / (np.hypot(*U) * (1 if leih else S))
            for i in range(N):
                u = np.ones_like(sp) if i == 0 else np.clip((sp - i / N) / pix + .5, 0, 1); o = np.zeros_like(sp) if i == N - 1 else np.clip((sp - (i + 1) / N) / pix + .5, 0, 1)
                w = u - o; ys, xs = np.where((w > 0) & ja)
                if not len(ys): Q.append((np.zeros((1, 1, 4), np.float32), np.zeros(2, np.float32))); continue
                bx = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; Q.append(((T[bx] * w[bx][..., None]).astype(np.float32), np.float32([xs.min(), ys.min()])))
            self.streifen.append((Q, inv))

    @staticmethod
    def flaeche(poly, W, H):                                         # Vieleck in Bruchteilen von Pixeln, direkt in Videogrösse
        p = np.zeros((H, W), np.uint8); f = W / 1280; cv2.fillPoly(p, [np.int32(np.round((np.float32(poly) * f + (f - 1) / 2) * 16))], 255, cv2.LINE_AA, 4); return p.astype(np.float32) / 255

    def lage(self, t):
        """Schlagphase, Pause, Höhe und schneller Höhenanteil zur Zeit t."""
        i = (t + 8) * 240; k = int(i); u = i - k; return [z[k] * (1 - u) + z[k + 1] * u for z in self.plan]

    def flatterphase(self, t, a, d):                                 # sitzender Vogel: ganze Schläge, Anfang und Ende gefaltet (Mitte Aufschlag)
        n = max(1, round(d * self.q.get('hz', 3.6))); u = np.clip((t - a) / d, 0, 1); return (1 + AB) / 2 - 1 + n * u

    def fluegelbild(self, t, nr, f_, leih, e, G, fl):
        S = self.S; F = self.q.get('flug', {})
        g = np.float32(f_['gelenk']); U = np.float32(f_['spitze']) - g; Hh = np.float32(f_['quer']); v = np.float32(f_['achse'])
        zur = np.float32(f_.get('zurueck', -v * np.hypot(*U))); gleit = F.get('gleiten'); falt = f_.get('falt', .8)
        Q, inv = self.streifen[nr]; N = len(Q); out = np.zeros_like(self.L); von, bis = f_.get('von', -4), f_.get('bis', 118)
        weg = np.hypot(*U) * (S * f_['mass'] if leih else S) * np.deg2rad(bis - von) * F.get('hz', self.q.get('hz', 3.6)) * .55 / 30 * 3.7; n = int(np.clip(weg / 1.5, 9, 35)) | 1   # so viele Zwischenbilder, dass die Unschärfe glatt ist
        ecken = []
        for dt in np.linspace(-.5, .5, n) * .55 / 30:                # Verschluss gut halb offen, wie bei einer Filmkamera
            tt = t + dt; P = np.zeros(2, np.float32); lage = out
            ph, b = (self.flatterphase(tt, *fl), 0) if leih else self.lage(tt)[:2]
            sicht = 1.
            if not leih and not gleit:                               # angelegter Flügel liegt am Körper; der hintere verschwindet unten hinter dem Körper
                sicht = 1 - st((b - .35) / .4) if not f_.get('hinten') else (1 - st((b - .05) / .4)) * (1 - st((.5 - .5 * np.cos(np.pi * np.clip((ph % 1) / AB if ph % 1 < AB else (1 - ph % 1) / (1 - AB), 0, 1)) - .45) / .3))
            if sicht < .01: continue
            auf = float(.12 + .88 * st((tt - fl[0]) / .16) * st((fl[0] + fl[1] - tt) / .2)) if leih else 1.   # aufklappen und wieder einfalten
            for i in range(N):
                a = i / (N - 1); q = (ph - .1 * a) % 1               # die Spitze läuft nach
                sch = .5 - .5 * np.cos(np.pi * (q / AB) ** 1.12) if q < AB else .5 + .5 * np.cos(np.pi * (q - AB) / (1 - AB))   # oben kurzer Halt
                f = falt * np.sin(np.pi * (q - AB) / (1 - AB)) ** 1.5 if q > AB else 0
                if not gleit: f = f + (1 - f) * b
                phi = np.deg2rad(von + (bis - von) * sch); k = f * (.4 + .6 * a)
                d = ((U * np.cos(phi) + Hh * np.sin(phi)) * (1 - .68 * k) + zur * .5 * k) * (1 - (0 if gleit else .5 * b)) * auf
                M = np.stack([v * (1 - .3 * k), d], 1) @ inv; z = g; pv = P - d * i / N   # Streifen i schliesst genau an Streifen i-1 an
                if leih:
                    w = np.deg2rad(f_.get('dreh', 0)); R = np.float32([[np.cos(w), -np.sin(w)], [np.sin(w), np.cos(w)]]) * f_['mass']
                    if f_.get('spiegel'): R = np.diag([-1, 1]) @ R
                    M = R @ M; pv = R @ pv; z = np.float32(f_['an'])
                z = G[:, :2] @ (z + pv) + G[:, 2]; M = G[:, :2] @ M; o = np.float32([self.x0, self.y0])
                A = np.c_[M * S, (z - M @ g) * S - o] if leih else np.c_[M, z * S - o - M @ (g * S - o)]
                B, ecke = Q[i]; A[:, 2] += A[:, :2] @ ecke
                qh, qw = B.shape[:2]; E = A[:, :2] @ np.float32([[0, qw, 0, qw], [0, 0, qh, qh]]) + A[:, 2:]   # nur den betroffenen Ausschnitt rechnen
                a0, b0 = np.maximum(np.floor(E.min(1)).astype(int) - 2, 0); a1, b1 = np.minimum(np.ceil(E.max(1)).astype(int) + 3, [lage.shape[1], lage.shape[0]])
                if a1 > a0 and b1 > b0:
                    A[:, 2] -= [a0, b0]; lage[b0:b1, a0:a1] += sicht * cv2.warpAffine(B, np.float32(A), (int(a1 - a0), int(b1 - b0)), flags=cv2.INTER_LINEAR); ecken.append((a0, b0, a1, b1))
                P = P + d / N
        if not ecken: return out[:1, :1], (0, 0)
        c = np.array(ecken); a0, b0 = c[:, :2].min(0); a1, b1 = c[:, 2:].max(0); T = out[b0:b1, a0:a1].copy(); T /= np.maximum(T[..., 3:], n)
        return T * (st(e / .5) if leih else 1), (a0, b0)

    def ebene(self, t):
        q, S, s0 = self.q, self.S, self.seed; X, Y = self.X, self.Y
        dx = np.zeros_like(X); dy = np.zeros_like(X); K = self.K
        def dazu(d): nonlocal dx, dy; dx = dx + d[0]; dy = dy + d[1]
        # Ohren und Augen zuerst (sie sitzen auf dem Kopf), danach Kopf und Hals
        for k, (ax, ay, sx, sy, gr) in enumerate(q.get('ohren', [])):
            z = ohrstellung(t, s0 * 7 + k)
            L = np.hypot(sx - ax, sy - ay)
            if z > 0:
                nur = st((.7 - np.abs((X - ax) * (sy - ay) - (Y - ay) * (sx - ax)) / L ** 2) / .3)   # nur das Ohr selbst, nie Nase oder Nacken daneben
                ex, ey = feld(X, Y, (ax, ay), (ax + .5 * (sx - ax), ay + .5 * (sy - ay)), gr * z, ((ax + sx) / 2, (ay + sy) / 2, .62 * L)); dazu((ex * nur, ey * nur))
        yaw, nick = blicke(t, s0, q.get('takt', 2.6), q.get('dauer', 0.6))
        for x, y, rx, ry, px in q.get('gier', []):
            d2 = np.clip(1 - ((X - x) / rx) ** 2 - ((Y - y) / ry) ** 2, 0, 1); dazu((-px * yaw * d2 * d2 * (3 - 2 * d2) * .9, -.35 * px * nick * d2 * d2))
        ga = q.get('grasen', 0)
        zug = rupfen(t, s0) if ga else 0.
        if ga: nick, yaw = .8 * zug + .15 * nick, .5 * yaw
        for h in q.get('kopf', []): dazu(feld(X, Y, h['gelenk'], h['voll'], h['grad'] * (nick if h.get('nick', 1) else yaw), h.get('grenze')))
        for h, w in self.schaedel:
            a_ = np.deg2rad(h['grad'] * nick) * w; co, si = np.cos(a_), np.sin(a_); gx, gy = X - h['gelenk'][0], Y - h['gelenk'][1]
            dazu((co * gx + si * gy - gx - h.get('seit', 0) * yaw * w, -si * gx + co * gy - gy + ga * zug * w))   # seit: schaut zur Seite, ganzer Kopf ohne Verbiegen
        for x, y, rx, ry, px in q.get('kiefer', []):                 # Wiederkäuen: gleichmässig seitlich mahlend, 1,4-mal pro Sekunde, mit Schluckpausen
            d2 = np.clip(1 - ((X - x) / rx) ** 2 - ((Y - y) / ry) ** 2, 0, 1); an = st(1.5 + 2.5 * np.sin(.75 * t + s0)); u = TAU * 1.4 * t; dazu((-px * an * np.sin(u) * d2, -.7 * px * an * (.5 - .5 * np.cos(u)) * d2))
        for ax, ay, sx, sy, gr, cx, cy, cr in q.get('schweif', []):  # Schwanz: zwei, drei schnelle Schläge, dann hängt er wieder still
            z = np.cumsum(np.random.default_rng(s0 + 63).uniform(2.2, 4.5, 60)) - 1.2; u = t - z[z <= t].max() if (z <= t).any() else 9
            dazu(feld(X, Y, (ax, ay), (ax + .7 * (sx - ax), ay + .7 * (sy - ay)), gr * np.exp(-u / .45) * np.sin(TAU * 2.4 * u), (cx, cy, cr)))
        for x, y, rx, ry, px in q.get('atem', []):
            g = np.exp(-((X - x) / rx) ** 2 - ((Y - y) / ry) ** 2); b = atemzug(t, q.get('atemzug', 3.2), s0); dazu((-px * b * g * (X - x) / rx, -px * b * g * (Y - y) / ry))
        self.feld_ = (dx, dy)
        z = pulse(t, s0 * 11 + 3, 3.1, 0.13)
        if z > 0 and q.get('augen'):                                 # Lid: Fellton von oberhalb legt sich kurz über das Auge
            K = K.copy()
            for x, y, rx, ry in q['augen']:
                if (x, y) not in self.lider:                         # geschlossenes Lid: Fell rundum über das Auge weitergemalt, mit derselben Körnung
                    au = (np.hypot((X - x) / rx, (Y - y) / ry) < 1.45).astype(np.uint8); roh = K[..., :3].clip(0, 255).astype(np.uint8); fell = cv2.GaussianBlur(cv2.inpaint(roh, au, 4, cv2.INPAINT_TELEA).astype(np.float32), (0, 0), 1.2)
                    fein = np.roll(roh - cv2.GaussianBlur(roh.astype(np.float32), (0, 0), 1.5), -int(2.6 * ry * S), 0).clip(-9, 9); self.lider[(x, y)] = np.dstack([fell + fein, np.ones_like(X)])
                unten = y - 1.15 * ry + 2.2 * ry * z - .35 * ry * ((X - x) / rx) ** 2
                w = st((1.3 - np.hypot((X - x) / rx, (Y - y) / ry)) / .4) * st((unten - Y) / (.3 * ry) + .5)
                naht = np.exp(-((Y - unten + .1 * ry) / (.22 * ry)) ** 2) * st((1.25 - np.hypot((X - x) / rx, (Y - y) / ry)) / .4)
                K = K * (1 - w[..., None]) + self.lider[(x, y)] * w[..., None]
                K[..., :3] *= (1 - .55 * z * naht)[..., None]
        if q.get('wende'):                                           # Vogelkopf: blitzschnell umdrehen, wie es Vögel tun
            cx, hy, weich = q['wende']; w = st((hy + weich - Y) / (2 * weich))[..., None]
            r = np.random.default_rng(s0 + 50); zeit = np.cumsum(r.uniform(1.9, 3.6, 30)); seite, p = 1, 0
            zeit = [z for z in zeit if not any(a - .3 < z < a + d + .1 for a, d in q.get('flattern', []))]   # beim Flattern schaut er geradeaus
            for z in zeit:
                if t >= z + .13: seite = -seite
                elif t >= z: p = (t - z) / .13
            c = 1 - .45 * np.sin(np.pi * p); be = st((p - .3) / .4); my = ((Y + .5) * S - .5 - self.y0).astype(np.float32); Kw = K * w; K = K * (1 - w)
            n1, n2 = blicke(t, s0 + 77, .95, .09); n1 = np.deg2rad(q.get('neige', 6) * n1); co, si = np.cos(n1), np.sin(n1)   # dazwischen kleine Rucke, dann wieder still
            Xk, Yk = X - cx - .5 * n2, Y - hy; Xd, Yd = cx + co * Xk + si * Yk, hy - si * Xk + co * Yk; my = ((Yd + .5) * S - .5 - self.y0).astype(np.float32)
            for vz, an in ((seite, 1 - be), (-seite, be)):
                if an > 0: K = K + an * cv2.remap(Kw, ((cx + (Xd - cx) / (c * vz) + .5) * S - .5 - self.x0).astype(np.float32), my, cv2.INTER_LINEAR)
        F = q.get('flug'); e = 1.0; fl = None; vs = np.zeros(2, np.float32); wi = 0.; schnell = 0.; c = np.float32([(self.kasten[1] + self.kasten[3]) / 2 + self.x0, (self.kasten[0] + self.kasten[2]) / 2 + self.y0]) / S
        if q.get('schwanz'):                                         # Schwanz wippt kurz nach unten und schwingt zurück
            jx, jy, sx, sy, gr = q['schwanz']; r = np.random.default_rng(s0 + 31); z = np.cumsum(r.uniform(.8, 2.6, 25)); u = t - z[z <= t].max() if (z <= t).any() else 9
            dazu(feld(X, Y, (jx, jy), (jx + .6 * (sx - jx), jy + .6 * (sy - jy)), gr * np.exp(-u / .16) * np.sin(TAU * u / .42)))
        if F:
            v = F.get('v', [0, 0]); _, b, y, schnell = self.lage(t); steig = (self.lage(t + .06)[2] - self.lage(t - .06)[2]) / .12
            vs = np.float32([v[0] * (t - 5) + 3 * np.sin(.8 * t + s0), v[1] * (t - 5) + 3 * np.sin(.7 * t + 2 * s0) - y]); wi = np.deg2rad(np.clip(-steig * F.get('neigung', .12), -7, 7))   # im Fallen Schnabel leicht runter
        if q.get('flattern'):
            for a, d in q['flattern']:
                if a - .5 < t < a + d + .5: fl = (a, d)
            e = 0.
            if fl: a, d = fl; e = float(st((t - a) / .07) * st((a + d - t) / .07)); ph = self.flatterphase(t, a, d) % 1; vs = np.float32([0, -q.get('sprung', 2.5) * float(st((t - a) / .25) * st((a + d - t) / .25)) * (1 + .4 * np.sin(TAU * (ph - .3)))])
        co, si = np.cos(wi), np.sin(wi); R2 = np.float32([[co, -si], [si, co]]); G = np.c_[R2, c + vs - R2 @ c]
        b0, a0, b1, a1 = self.kasten; ganz = np.abs(vs).max() < 1e-4 and abs(wi) < 1e-5 and np.abs(dx).max() < 1e-4 and np.abs(dy).max() < 1e-4; ecke = (0, 0)
        if not ganz:
            E = np.float32([[a0, a1, a0, a1], [b0, b0, b1, b1]]) / S + np.float32([[self.x0], [self.y0]]) / S; E = ((R2 @ E + G[:, 2:]) * S - np.float32([[self.x0], [self.y0]])); m = 14
            x0, y0 = np.maximum(E.min(1).astype(int) - m, 0); x1, y1 = np.minimum(E.max(1).astype(int) + m, [K.shape[1], K.shape[0]])
            if x1 > x0 and y1 > y0:
                s_ = np.s_[y0:y1, x0:x1]; qx, qy = X[s_] - c[0] - vs[0], Y[s_] - c[1] - vs[1]; rx, ry = c[0] + co * qx + si * qy, c[1] - si * qx + co * qy
                if F and F.get('kopf'): hx, hy, hr = F['kopf']; ry = ry - .8 * schnell * st((1.9 - np.hypot(rx - hx, ry - hy) / hr) / .9)   # der Kopf gleicht das Auf und Ab aus
                ex = dx[s_] if np.ndim(dx) else 0; ey = dy[s_] if np.ndim(dy) else 0
                K = cv2.remap(K, ((rx + ex + .5) * S - .5 - self.x0).astype(np.float32), ((ry + ey + .5) * S - .5 - self.y0).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT); ecke = (x0, y0)
            else: K = K[:1, :1] * 0
        R = np.zeros_like(self.L)
        lagen = [(f_, self.fluegelbild(t, i, f_, l, e, G, fl)) for i, (f_, T, l) in enumerate(self.teile) if not l or (fl and e > .02)]
        for E, (x, y) in [b for f_, b in lagen if f_.get('hinten')] + [(K, ecke)] + [b for f_, b in lagen if not f_.get('hinten')]:
            s_ = np.s_[y:y + E.shape[0], x:x + E.shape[1]]; a = np.clip(E[..., 3:], 0, 1); R[s_] = R[s_] * (1 - a) + np.dstack([E[..., :3], a])
        return R

    def bewegt(self):
        """Wo sich dieses Tier je bewegt (0..1). Nur dort wird der Hintergrund nachgemalt, sonst bleibt das Original scharf."""
        m = np.zeros(self.L.shape[:2], np.float32); ruhe = self.L
        for t in np.arange(0, DAUER, .1 if self.q.get('fluegel') else .2): m = np.maximum(m, np.abs(self.ebene(t) - ruhe)[..., :3].max(2))
        return cv2.dilate(cv2.morphologyEx((m > 11).astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2))), np.ones((13, 13)))

    def male(self, out, t):
        R = self.ebene(float(t)); out[self.r] = out[self.r] * (1 - R[..., 3:]) + R[..., :3]


def leerer_hintergrund(im, masken, S, tiere):
    """Bild ohne die Tiere: Lücken aus der Umgebung nachgemalt, mit Leinwand-Körnung aus dem Nachbarbereich."""
    H, W = im.shape[:2]; klein = cv2.resize(im.clip(0, 255).astype(np.uint8), (1280, 720), interpolation=cv2.INTER_AREA)
    m = np.zeros((720, 1280), np.uint8)
    for a, z in zip(masken, tiere):
        g = (a > 12).astype(np.uint8); d = cv2.dilate(g, np.ones((13, 13) if g.sum() < 6000 else (9, 9)))   # kleine Vögel grosszügiger (Schnabel)
        if z.q.get('eng'): d[int(z.q['eng']):] = cv2.dilate(g, np.ones((2 * int(z.q.get('eng_px', 2)) + 1,) * 2))[int(z.q['eng']):]   # sitzender Vogel: unter dem Hals bleiben Ast, Zaun und Füsse Original
        m = np.maximum(m, d)
    voll = cv2.inpaint(klein, m, 5, cv2.INPAINT_TELEA).astype(np.float32)
    glatt = cv2.GaussianBlur(voll, (0, 0), 2.2); korn = klein - cv2.GaussianBlur(klein.astype(np.float32), (0, 0), 2.2); korn = np.clip(korn, -7, 7)
    frei = 1 - m; k = np.zeros_like(korn); offen = m > 0
    for dx, dy in [(0, -40), (45, 0), (-45, 0), (0, 45), (90, 0), (-90, 0), (0, 110), (140, 0), (-140, 0), (220, 0), (-220, 0)]:
        A = np.float32([[1, 0, dx], [0, 1, dy]]); f = (cv2.warpAffine(frei, A, (1280, 720)) > 0) & offen
        k[f] = cv2.warpAffine(korn, A, (1280, 720))[f]; offen &= ~f
    bild = glatt + .7 * k
    for al, z in zip(masken, tiere):                                 # kleine Tiere: scharfe Struktur von der ähnlichsten Nachbarstelle
        q = cv2.dilate((al > 12).astype(np.uint8), np.ones((15, 15)))
        if not 0 < (al > 12).sum() < 6000 or z.q.get('hinter') == 'weich': continue
        ring = cv2.dilate(q, np.ones((17, 17))) - q; ry, rx = np.where((ring > 0) & (m == 0)); qy, qx = np.where(q > 0); best = (1e9, 0, 0)
        weich = cv2.GaussianBlur(voll, (0, 0), 1.5)
        for dy in range(-150, 151, 6):
            for dx in range(-200, 201, 6):
                y, x = qy + dy, qx + dx
                if y.min() < 0 or x.min() < 0 or y.max() > 719 or x.max() > 1279 or ry.min() + dy < 0 or rx.min() + dx < 0 or ry.max() + dy > 719 or rx.max() + dx > 1279 or m[y[::9], x[::9]].any(): continue
                f = np.abs(weich[ry[::3] + dy, rx[::3] + dx] - weich[ry[::3], rx[::3]]).mean()
                if f < best[0]: best = (f, dx, dy)
        if best[0] > 60: continue
        _, dx, dy = best; ver = cv2.warpAffine(klein.astype(np.float32), np.float32([[1, 0, -dx], [0, 1, -dy]]), (1280, 720), borderMode=cv2.BORDER_REFLECT)
        tief = lambda z: cv2.GaussianBlur(z, (0, 0), 9)
        w = cv2.GaussianBlur(q.astype(np.float32), (0, 0), 1.5)[..., None]; bild = bild * (1 - w) + (ver + .75 * (tief(voll) - tief(ver))) * w
    neu = cv2.resize(bild, (W, H), interpolation=cv2.INTER_CUBIC)
    b = np.zeros((H, W), np.uint8)
    for z in tiere: b[z.r] = np.maximum(b[z.r], z.bewegt())
    a = cv2.GaussianBlur(cv2.resize(m.astype(np.float32), (W, H)) * b, (0, 0), 1.2)[..., None]
    return im * (1 - a) + neu.clip(0, 255) * a
