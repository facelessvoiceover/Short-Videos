"""Bibelvers zum Mitlesen (Besitzer 29.12.2026): verblasstes, stilles Gemälde, der Vers gross in der Mitte, das gesprochene Wort leuchtet, darunter die Stelle.
Die Erklärung derselben Szene bleibt wie immer: gezeichnet, ausgemalt und danach animiert. Während ein Vers läuft, steht die Uhr dieses Bildes still.

episode.json, pro Szene: "verse": [{"a", "b" (Sekunden im Ton), "stelle": "1. Mose 4,6", "bild": Pfad, "woerter": [["«Und", a, b], …]}]. Ohne «verse» ändert sich nichts.
Benutzt von episode2.py. Die Gesamtlänge der Szene bleibt gleich, darum gelten Kapitel, Schnittplatz und Shorts unverändert."""
import os
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H = 1920, 1080
SCHRIFT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "fonts")
GROESSEN = ((104, 5), (92, 5), (82, 6))                         # Schriftgrösse, höchstens so viele Zeilen; sonst mehrere Seiten
BREIT = 1500
LEISE, JETZT, FERTIG, STELLE = np.float32([92, 108, 124]), np.float32([18, 62, 158]), np.float32([26, 30, 36]), np.float32([24, 70, 112])       # BGR
_mess = ImageDraw.Draw(Image.new("L", (8, 8)))


def weich(x):
    return 0.5 - 0.5 * np.cos(np.pi * min(max(x, 0.0), 1.0))


def zeilen(woerter, f):
    """Umbruch mit möglichst gleich langen Zeilen."""
    lang = lambda z: _mess.textlength(" ".join(w[0] for w in z), font=f)

    def brich(breite):
        aus, z = [], []
        for w in woerter:
            if z and lang(z + [w]) > breite: aus.append(z); z = []
            z.append(w)
        return aus + [z]
    n = len(brich(BREIT))
    return next(r for r in (brich(b) for b in range(500, BREIT + 1, 20)) if len(r) == n)


def seiten(woerter):
    """[(Wörter, Schriftgrösse, Zeilen)]: lange Verse werden beim Satzzeichen nahe der Mitte geteilt."""
    for g, hoch in GROESSEN:
        z = zeilen(woerter, ImageFont.truetype(os.path.join(SCHRIFT, "CG600.ttf"), g))
        if len(z) <= hoch or len(woerter) < 8: return [(woerter, g, z)]
    m = len(woerter) / 2
    i = min(range(3, len(woerter) - 3), key=lambda i: abs(i - m) - (len(woerter) / 5 if woerter[i - 1][0].rstrip("»«”").endswith((",", ";", ":", ".", "!", "?")) else 0))
    return seiten(woerter[:i]) + seiten(woerter[i:])


def grund(bild, papier):
    """Verblasstes Gemälde, zur Mitte hin heller, damit der Text gut lesbar ist."""
    col = cv2.resize(cv2.imread(bild), (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32); P = papier.astype(np.float32)
    gr = cv2.cvtColor(col, cv2.COLOR_BGR2GRAY)[..., None]
    v = 255 * (np.clip(.62 * col + .38 * gr * np.float32([.82, .93, 1.0]), 0, 255) / 255) ** .72 * .46 + P * .54
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    k = np.clip(1.5 - np.sqrt(((xx - W / 2) / 900) ** 2 + ((yy - H / 2) / 420) ** 2), 0, 1)[..., None] ** 1.2 * .74
    return v * (1 - k) + P * k


class Seite:
    """Eine Textseite: Masken der Wörter mit ihren Zeiten."""
    def __init__(self, woerter, gross, zz, stelle):
        f, f2 = ImageFont.truetype(os.path.join(SCHRIFT, "CG600.ttf"), gross), ImageFont.truetype(os.path.join(SCHRIFT, "CG500i.ttf"), 62)
        lh = round(gross * 1.4); y0 = (H - lh * len(zz) - 90) / 2 - 10; self.m = []
        for i, z in enumerate(zz):
            x = (W - _mess.textlength(" ".join(w[0] for w in z), font=f)) / 2
            for t, a, b in z:
                self.m.append((*self._maske(t, x, y0 + i * lh, f), a, b)); x += _mess.textlength(t + " ", font=f)
        self.stelle = self._maske(stelle, (W - _mess.textlength(stelle, font=f2)) / 2, y0 + lh * len(zz) + 36, f2) if stelle else None
        self.a, self.b = woerter[0][1], woerter[-1][2]

    @staticmethod
    def _maske(t, x, y, f):
        im = Image.new("L", (W, H)); ImageDraw.Draw(im).text((x, y), t, font=f, fill=255); m = np.array(im)
        bx, by, bw, bh = cv2.boundingRect(m)
        return (bx, by, bw, bh), m[by:by + bh, bx:bx + bw].astype(np.float32)[..., None] / 255

    def male(self, o, t, h):
        """Text mit Deckkraft h auf o (float) schreiben; t = Sekunden im Ton."""
        if self.stelle:
            (x, y, w, hh), m = self.stelle; s = o[y:y + hh, x:x + w]; s[:] = s * (1 - m * h) + STELLE * m * h
        for i, ((x, y, w, hh), m, a, b) in enumerate(self.m):
            ende = self.m[i + 1][2] if i + 1 < len(self.m) else b + .3
            an, aus = weich((t - a + .12) / .16), weich((t - ende + .05) / .25)
            c = LEISE * (1 - an) + (JETZT * (1 - aus) + FERTIG * aus) * an
            s = o[y:y + hh, x:x + w]; s[:] = s * (1 - m * h) + c * m * h


class Buch:
    """Legt die Verse einer Szene über ihr gezeichnetes Bild. t = Sekunden seit Beginn der Szene, der Ton beginnt bei «vor»."""
    def __init__(self, verse, vor, ton, ende, papier):
        self.vor, self.papier, self.gruende = vor, papier, {}
        alle = [(v, x) for v in verse for x in seiten(v["woerter"])]
        self.s, self.bild = [Seite(*x, v["stelle"]) for v, x in alle], [v["bild"] for v, _ in alle]
        self.fenster = fenster(verse, vor, ton, ende)

    def uhr(self, t):
        return uhr(self.fenster, t)

    def deck(self, t):
        """Wie stark die Versansicht deckt (0 bis 1)."""
        d = 0.0
        for a, e in self.fenster:
            d = max(d, (1.0 if a < 0 else weich((t - a) / .7)) * (1 - weich((t - e + .1) / .7)))
        return d

    def ueber(self, f, t):
        d = self.deck(t)
        if d <= 0: return f
        ta = t - self.vor
        n = max([i for i, s in enumerate(self.s) if ta >= s.a - .35] or [0]); s = self.s[n]
        b = self.bild[n]
        if b not in self.gruende: self.gruende = {k: v for k, v in self.gruende.items() if n and k == self.bild[n - 1]}; self.gruende[b] = grund(b, self.papier)
        o = self.gruende[b].copy(); neu = weich((ta - s.a + .35) / .45) if n else 1.0
        if neu < 1 and self.bild[n - 1] != b and self.bild[n - 1] in self.gruende: o = o * neu + self.gruende[self.bild[n - 1]] * (1 - neu)
        if neu < 1: self.s[n - 1].male(o, ta, max(0.0, 1 - 2 * neu))        # alte Seite geht, dann kommt die neue
        s.male(o, ta, neu if n == 0 else max(0.0, 2 * neu - 1))
        return np.clip(o if d >= 1 else f.astype(np.float32) * (1 - d) + o * d, 0, 255).astype(np.uint8)


def fenster(verse, vor, ton, ende):
    """Zeiten der Versansicht in der Szene; Verse direkt nacheinander bleiben ein Fenster. Beginnt der Schnitt mitten im Vers, deckt sie sofort (Anfang -1)."""
    aus = []
    for v in verse:
        a = -1.0 if v.get("mitten") else 0.0 if v["a"] < .6 else vor + v["a"] - .45
        e = ende + 9 if ton - v["b"] < .4 else vor + v["b"] + .15
        if aus and a - aus[-1][1] < 1.0: aus[-1][1] = e
        else: aus.append([a, e])
    return aus


def uhr(fenster, t):
    """Uhr des gemalten Bildes: läuft nur ausserhalb der Verse."""
    return max(0.0, t - sum(max(0.0, min(t, e) - max(0.0, a)) for a, e in fenster))
