"""Shorts mit starkem Anfang (Besitzer 30.12.2026, abgenommen an der Probe «Kain»): Hochformat, das Bild füllt den Schirm, Schleife ohne Naht.

Aufbau: überraschender erster Satz auf einem eigenen, bewegten Hochformat-Gemälde, danach Bilder der Folge, neu gesprochen (Toni, Verse Hans).
Schluss: «Abonnieren für mehr» steht nur im Bild, der letzte Satz führt zurück in den ersten.
Regel des Besitzers: In jedem Bild muss man erkennen, was es zeigt. Darum hat jedes Bild der Folge einen Rahmen («box») um sein Motiv;
rahmen() rechnet den Ausschnitt so, dass das Motiv die ganze Zeit gross, ganz und frei von Text im Bild ist, sonst gibt es einen Fehler.
Ablauf und Aufrufe: nl.py hook. Braucht opencv, numpy, pillow und ffmpeg. 0 Credits."""
import re, subprocess
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H, FPS, SR = 1080, 1920, 30, 48000
BW, BH = 1920, 1080                             # Bilder der Folge
KURZ, LANG = 20, 59
F = Path(__file__).resolve().parent / "fonts"
HELL, GOLD = (255, 247, 230), (255, 200, 80)
ZOOM = 600                                      # kleinster Ausschnitt in Bildpunkten Höhe, sonst wird es unscharf
MOTIV = 380                                     # so breit oder hoch ist das Motiv auf dem Schirm mindestens
UNTEN, OBEN = 1330, 170                         # Text endet hier (unten) oder beginnt hier (oben)
ABO_Y, ABO_SEK = 1405, 5.0
LUFT = {"narr": 0.45, "vers": 0.3}              # Pause vor einem neuen Teil
SCHLEIFE = 0.23


def schrift(n, g):
    return ImageFont.truetype(str(F / n), g)


GROSS, NORM, VERS = schrift("CG600.ttf", 128), schrift("CG600.ttf", 98), schrift("CG500i.ttf", 98)


# ---------------------------------------------------------------- Text

def ohne_tags(t):
    return " ".join(re.sub(r"\[[^\]]*\]", " ", t).split())


def woerter(t):
    """Wörter wie angezeigt; ein einzelner Strich hängt am Wort davor."""
    out = []
    for w in ohne_tags(t).split():
        if out and not re.search(r"\w", w):
            out[-1] += " " + w
        else:
            out.append(w)
    return out


def umbruch(ws, f, breit=960):
    """So wenige Zeilen wie möglich, möglichst gleich lang."""
    lang = lambda a, b: f.getlength(" ".join(ws[a:b]))
    n = len(ws)
    best = {0: (0, 0.0, [])}
    for j in range(1, n + 1):
        moeglich = [(best[i][0] + 1, best[i][1] + lang(i, j) ** 2, best[i][2] + [ws[i:j]]) for i in range(j) if i in best and (lang(i, j) <= breit or j - i == 1)]
        best[j] = min(moeglich, key=lambda x: x[:2])
    return best[n][2]


def bloecke(ws, f, zeilen):
    """Wörter in Einblendungen teilen: am Satzende immer, am Komma, wenn es sonst zu viele Zeilen gibt. Liste von (von, bis)."""
    def teile(a, b):
        if len(umbruch(ws[a:b], f)) <= zeilen or b - a == 1:
            return [(a, b)]
        ganz = len(" ".join(ws[a:b]))
        wo = min(range(a + 1, b), key=lambda i: abs(len(" ".join(ws[a:i])) - ganz / 2) - (ganz / 4 if re.search(r"[,;–]$", ws[i - 1]) else 0))
        return teile(a, wo) + teile(wo, b)
    out, a = [], 0
    for i, w in enumerate(ws, 1):
        if i == len(ws) or re.search(r"[.:?!]»?$", w):
            out += teile(a, i)
            a = i
    return out


def zeiten(ws, gesprochen):
    """Sprechzeit je angezeigtem Wort. Zählt ElevenLabs die Wörter anders, wird nach Buchstaben verteilt."""
    if len(ws) == len(gesprochen):
        return [(a, b) for _, a, b in gesprochen]
    punkte, n, ges = [(0.0, gesprochen[0][1])], 0, sum(len(x[0]) for x in gesprochen)
    for t, a, b in gesprochen:
        punkte.append((n / ges + 1e-6, a))
        n += len(t)
        punkte.append((n / ges, b))
    x, y = zip(*punkte)
    alle, n, out = sum(map(len, ws)), 0, []
    for w in ws:
        a, n = n, n + len(w)
        out.append((float(np.interp(a / alle + 1e-6, x, y)), float(np.interp(n / alle, x, y))))
    return out


# ---------------------------------------------------------------- Ausschnitt: das Motiv muss erkennbar sein

def frei(zeilen, oben):
    """Bereich des Schirms ohne Text: (links, oben, rechts, unten)."""
    return (40, OBEN + zeilen * 106 + 90, W - 40, 1390) if oben else (40, 110, W - 40, UNTEN - zeilen * 105 - 25)


def lage(box, x, y, h):
    """Motiv auf dem Schirm bei Ausschnittmitte x/y und Ausschnitthöhe h."""
    k = H / h
    return tuple((v - m) * k + s / 2 for v, m, s in zip(box, (x, y, x, y), (W, H, W, H)))


def drin(r, z):
    return r[0] >= z[0] - .5 and r[1] >= z[1] - .5 and r[2] <= z[2] + .5 and r[3] <= z[3] + .5


def ausschnitt(box, h, z):
    """Mitte des Ausschnitts, damit das Motiv in der Mitte des freien Bereichs steht, soweit das Gemälde reicht. None: geht nicht."""
    k, w = H / h, h * W / H
    x = np.clip((box[0] + box[2]) / 2 - ((z[0] + z[2]) / 2 - W / 2) / k, w / 2, BW - w / 2)
    y = np.clip((box[1] + box[3]) / 2 - ((z[1] + z[3]) / 2 - H / 2) / k, h / 2, BH - h / 2)
    return (float(x), float(y), float(h)) if drin(lage(box, x, y, h), z) else None


def rahmen(box, zeilen, nah=False):
    """(Anfang, Ende, Text oben?); nah: so gross wie möglich statt mit Umgebung. Eine langsame Fahrt auf das Motiv zu; Text unten, wenn möglich. Sonst ValueError."""
    b, t = box[2] - box[0], box[3] - box[1]
    if not (0 <= box[0] < box[2] <= BW and 0 <= box[1] < box[3] <= BH):
        raise ValueError("box liegt nicht im Bild (Koordinaten 1920x1080: links, oben, rechts, unten)")
    for oben in (False, True):
        z = frei(zeilen, oben)
        eng = max(ZOOM, b * H / (z[2] - z[0]), t * H / (z[3] - z[1]))
        if eng > BH:
            continue
        for h in np.linspace(min(BH, max(eng, 1.25 * eng if eng * 1.25 < BH else eng)) if not nah else eng, eng, 12):      # so viel Umgebung wie möglich
            if max(b, t) * H / h < MOTIV:
                continue
            ende = ausschnitt(box, h, z)
            if not ende:
                continue
            for mehr in (1.18, 1.12, 1.07, 1.03):
                anfang = ausschnitt(box, min(BH, h * mehr), z)
                if anfang and max(b, t) * H / anfang[2] >= MOTIV * .8:
                    return anfang, ende, oben
            return ende, ende, oben
    if max(b, t) * H / ZOOM < MOTIV:
        raise ValueError(f"Motiv zu klein ({b}x{t}), auf dem Handy nicht erkennbar: anderes Bild nehmen")
    raise ValueError(f"Motiv {b}x{t} passt nicht ganz und ohne Text darüber ins Hochformat: box enger um das Wichtigste legen (z. B. Gesicht statt ganze Figur) oder anderes Bild")


def heller(bild, box):
    """Dunkle Motive aufhellen: Gamma, bis die Stelle im Rahmen etwa mittelhell ist."""
    g = cv2.cvtColor(bild[box[1]:box[3], box[0]:box[2]], cv2.COLOR_BGR2GRAY).mean() / 255
    return float(np.clip(np.log(.34) / np.log(max(g, .02)), .68, 1)) if g < .34 else 1.0


def scharf(f, s):
    return cv2.addWeighted(f, 1 + s, cv2.GaussianBlur(f, (0, 0), 2.2), -s, 0)


def zeige_bild(bild, a, b, p):
    """Fahrt von Ausschnitt a nach b, p von 0 bis 1."""
    p = p + .12 * np.sin(np.pi * p) * (1 - p)
    x, y, h = (u + (v - u) * p for u, v in zip(a, b))
    w, k = h * W / H, H / h
    x, y = np.clip(x, w / 2, BW - w / 2), np.clip(y, h / 2, BH - h / 2)
    return scharf(cv2.warpAffine(bild, np.float32([[k, 0, W / 2 - x * k], [0, k, H / 2 - y * k]]), (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), .45)


def laden_bild(p, box):
    b = cv2.imread(str(p))
    if b.shape[:2] != (BH, BW):
        b = cv2.resize(b, (BW, BH), interpolation=cv2.INTER_CUBIC)
    g = heller(b, box)
    return b if g == 1 else cv2.LUT(b, (np.linspace(0, 1, 256) ** g * 255).astype(np.uint8))


# ---------------------------------------------------------------- Prüfen und planen

def zeilenzahl(teil, stueck):
    f, n = (VERS, 3) if teil["voice"] == "vers" else (NORM, 2)
    ws = woerter(stueck["text"])
    return max(len(umbruch(ws[a:b], f)) for a, b in bloecke(ws, f, n))


def pruefe(d, bilder):
    """Fehler und Warnungen zu hook.json, ohne Bibeltext (den prüft nl.py). bilder: Szene -> Pfad."""
    f, warn, clip = [], [], 0
    t = d.get("titel")
    if not isinstance(t, str) or not 10 <= len(t) <= 85 or re.search(r"[ß@<>\n«»]", t):
        f.append("titel: 10 bis 85 Zeichen, ohne ß, @ und « »")
    for k in ("startbild", "bewegung"):
        if not isinstance(d.get(k), str) or not 20 <= len(d[k]) <= 900:
            f.append(f"{k}: 20 bis 900 Zeichen, englisch")
    teile = d.get("teile") or []
    if not teile or teile[0].get("voice") != "narr" or teile[-1].get("voice") != "narr":
        return f + ["teile: beginnt und endet mit «narr»"], warn
    alle = [(f"{i}/{j}", p, s) for i, p in enumerate(teile, 1) for j, s in enumerate(p.get("stuecke") or [], 1)]
    if any(p.get("voice") not in LUFT or not p.get("stuecke") for p in teile) or any(not isinstance(s.get("text"), str) or not woerter(s["text"]) for *_, s in alle):
        return f + ["jeder Teil braucht voice (narr oder vers) und stuecke mit text"], warn
    if ohne_tags(alle[0][2]["text"]) != t or alle[0][2].get("bild") != "start":
        f.append("Das erste Stück ist der Hook: sein Text ist genau der titel, sein Bild «start»")
    if len(woerter(t or "")) > 14:
        f.append("Hook höchstens 14 Wörter")
    elif len(umbruch(woerter(t or "x"), GROSS)) > 5:
        f.append("Hook zu lang für das Bild")
    for wo, p, s in alle:
        if re.search(r"[ß@]", s["text"]):
            f.append(f"{wo}: ohne ß und @")
        if s.get("bild") == "start":
            clip += 1
            continue
        if s.get("bild") not in bilder:
            f.append(f"{wo}: Bild {s.get('bild')} gibt es nicht")
        elif not isinstance(s.get("zeigt"), str) or len(s["zeigt"]) < 3 or not isinstance(s.get("box"), list) or len(s["box"]) != 4 or any(type(x) is not int for x in s["box"]):
            f.append(f"{wo}: «zeigt» (was man erkennen muss) und «box» [links, oben, rechts, unten] nötig")
        else:
            try:
                rahmen(s["box"], zeilenzahl(p, s), s.get("nah"))
            except ValueError as e:
                f.append(f"{wo}, Bild {s['bild']} ({s['zeigt']}): {e}")
    if clip > 2:
        f.append("Das Startbild höchstens zweimal zeigen (der Clip hat 10 s)")
    n = sum(len(woerter(s["text"])) for *_, s in alle)
    if not 45 <= n <= 90:
        f.append(f"{n} Wörter, erlaubt 45 bis 90 (gut: 60 bis 80, rund 30 s)")
    if alle[-1][2]["text"].rstrip()[-1:] == "." or len(alle) < 6:
        warn.append("Schluss soll in den ersten Satz führen (z. B. mit «:»), und mindestens 6 Bilder halten den Blick")
    return f, warn


def zeitplan(d, gesprochen):
    """Lage aller Teile, Bilder und Texte. gesprochen: je Teil [(Wort, Start, Ende), ...]."""
    t, ab, shots, texte, saetze = 0.0, [], [], [], []
    for i, (p, w) in enumerate(zip(d["teile"], gesprochen)):
        ws = [x for s in p["stuecke"] for x in woerter(s["text"])]
        z = zeiten(ws, w)
        o = (t + LUFT[p["voice"]] if i else min(z[0][0], .08)) - z[0][0]
        ab.append(o)
        n = 0
        for s in p["stuecke"]:
            m = len(woerter(s["text"]))
            q = [(a + o, b + o) for a, b in z[n:n + m]]
            erst = not shots
            fuer = VERS if p["voice"] == "vers" else NORM
            sh = {"t": 0.0 if erst else q[0][0] - .1, "stueck": s, "oben": False}
            if s["bild"] != "start":
                sh["a"], sh["b"], sh["oben"] = rahmen(s["box"], zeilenzahl(p, s), s.get("nah"))
            shots.append(sh)
            teile = bloecke(ws[n:n + m], GROSS if erst else fuer, 5 if erst else 3 if fuer is VERS else 2)
            for j, (a, b) in enumerate(teile):
                texte.append({"a": q[a][0], "b": q[b - 1][1], "zeit": q[a:b], "zeilen": umbruch(ws[n + a:n + b], GROSS if erst else fuer), "art": "hook" if erst else p["voice"],
                              "gold": erst and j == len(teile) - 1 and j > 0, "stelle": p.get("stelle"), "oben": sh["oben"]})
            saetze.append([str(i + 1), round(q[0][0], 2), round(q[-1][1], 2), ohne_tags(s["text"])])
            n += m
        t = z[-1][1] + o
    lang = int((t + SCHLEIFE) * FPS) / FPS
    texte[0]["a"] = 0.0
    for a, b in zip(texte, texte[1:]):
        a["b"] = b["a"] - .03 if b["a"] - a["b"] <= .4 or a["art"] == "hook" and b["art"] == "hook" else a["b"] + .35
    texte[-1]["b"] = lang
    for a, b in zip(shots, shots[1:] + [{"t": lang}]):
        a["bis"] = b["t"]
    v = 0.0
    for s in shots:                             # der Clip läuft beim zweiten Mal dort weiter, wo er aufhörte
        if s["stueck"]["bild"] == "start":
            s["clip"] = v
            v += s["bis"] - s["t"]
    return {"ab": ab, "shots": shots, "texte": texte, "saetze": saetze, "lang": lang}


# ---------------------------------------------------------------- Ton

def lautheit(p):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(p), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r)
    return float(m[-1]) if m and float(m[-1]) > -60 else -19.0


def ton(plan, stimmen):
    lang, n = plan["lang"], int(plan["lang"] * SR)
    spur = np.zeros(n * 2, np.float32)
    for o, p in zip(plan["ab"], stimmen):
        x = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"]), np.float32) * 10 ** ((-19 - lautheit(p)) / 20)
        a = int(o * SR)
        x, a = x[max(0, -a):], max(0, a)
        spur[a:a + len(x)] += x[:len(spur) - a]
    spur = spur[:n] + spur[n:]                  # was übersteht, läuft vorne weiter: Schleife
    tt, musik = np.arange(n) / SR, np.zeros(n, np.float32)
    for c, akk in enumerate([[130.81, 196, 261.63, 329.63], [110, 164.81, 220, 261.63], [87.31, 174.61, 220, 261.63], [98, 146.83, 196, 246.94]]):
        s = lang / 4
        x = (tt - c * s) % lang
        e = np.clip(np.minimum(x / 2, (s + 2 - x) / 2), 0, 1)
        for k, f in enumerate(akk):
            f = round(f * lang) / lang
            musik += (e * (np.sin(2 * np.pi * f * tt) + .25 * np.sin(4 * np.pi * f * tt)) * (.5 if k == 0 else .35)).astype(np.float32)
    return (spur + musik / np.abs(musik).max() * .045).astype(np.float32)


# ---------------------------------------------------------------- Bild

def tafel(t, aktiv):
    """Text mit weichem Schatten; das gesprochene Wort in Gold. Gibt (Faktor fürs Bild, Farbe) zurück."""
    f = GROSS if t["art"] == "hook" else VERS if t["art"] == "vers" else NORM
    im, sch = Image.new("RGBA", (W, H)), Image.new("L", (W, H))
    d, ds, n, lh = ImageDraw.Draw(im), ImageDraw.Draw(sch), 0, f.size * 1.08
    y = OBEN if t["oben"] or t["art"] == "hook" else UNTEN - len(t["zeilen"]) * 105
    for z, ws in enumerate(t["zeilen"]):
        x = (W - d.textlength(" ".join(ws), font=f)) / 2
        for w in ws:
            ds.text((x, y + z * lh), w, font=f, fill=255, stroke_width=10)
            d.text((x, y + z * lh), w, font=f, fill=GOLD if t["gold"] or t["art"] != "hook" and n == aktiv else HELL, stroke_width=3, stroke_fill=(20, 12, 6))
            x += d.textlength(w + " ", font=f)
            n += 1
    if t["art"] == "vers" and t["stelle"]:
        k = schrift("CG600.ttf", 46)
        x, q = (W - d.textlength(t["stelle"], font=k)) / 2, y + len(t["zeilen"]) * lh + 16
        ds.text((x, q), t["stelle"], font=k, fill=255, stroke_width=8)
        d.text((x, q), t["stelle"], font=k, fill=HELL, stroke_width=2, stroke_fill=(20, 12, 6))
    s = np.clip(cv2.GaussianBlur(np.array(sch), (0, 0), 16).astype(np.float32) * 1.5, 0, 215) / 255
    a = np.array(im).astype(np.float32)
    al = a[..., 3:] / 255
    return (1 - s[..., None]) * (1 - al), a[..., 2::-1] * al


def abo():
    im = Image.new("RGBA", (W, H))
    d, f, t = ImageDraw.Draw(im), schrift("MR600.ttf", 50), "Abonnieren für mehr"
    x = (W - d.textlength(t, font=f)) / 2 - 48
    d.rounded_rectangle((x, ABO_Y, W - x, ABO_Y + 104), 52, fill=(200, 30, 30, 240))
    d.text((W / 2, ABO_Y + 52), t, font=f, fill=(255, 255, 255), anchor="mm")
    a = np.array(im).astype(np.float32)
    al = a[..., 3:] / 255
    return 1 - al, a[..., 2::-1] * al


class Film:
    """bild(t) liefert das fertige Bild zur Sekunde t."""

    def __init__(self, plan, bilder, start, clip=None):
        self.p, self.cache, self.abo, self.clip = plan, {}, abo(), []
        self.g = [None if s["stueck"]["bild"] == "start" else laden_bild(bilder[s["stueck"]["bild"]], s["stueck"]["box"]) for s in plan["shots"]]
        self.start = cv2.imread(str(start))
        if clip:
            c = cv2.VideoCapture(str(clip))
            self.fps = c.get(cv2.CAP_PROP_FPS) or 24
            while (r := c.read())[0]:
                self.clip.append(r[1])
            noetig = sum(s["bis"] - s["t"] for s in plan["shots"] if "clip" in s)
            self.fps = min(self.fps, (len(self.clip) - 1) / noetig)      # etwas langsamer, wenn der Clip sonst zu Ende ginge und stehen bliebe

    def grund(self, t):
        i = max(j for j, s in enumerate(self.p["shots"]) if s["t"] <= t + 1e-6)
        s = self.p["shots"][i]
        q = (t - s["t"]) / (s["bis"] - s["t"])
        if self.g[i] is not None:
            return zeige_bild(self.g[i], s["a"], s["b"], q)
        if len(self.clip) > 1:
            x = min((s["clip"] + t - s["t"]) * self.fps, len(self.clip) - 1.001)
            j = int(x)
            f, z = cv2.addWeighted(self.clip[j], 1 - (x - j), self.clip[j + 1], x - j, 0), 1 + .05 * q
        else:                                   # ohne Clip: langsame Fahrt auf dem Startgemälde
            f, z = self.start, 1.02 + .13 * q
        z *= max(W / f.shape[1], H / f.shape[0])
        m = np.float32([[z, 0, W / 2 - f.shape[1] / 2 * z], [0, z, 0]])
        m[1, 2] = np.clip(H * .45 - f.shape[0] * .45 * z, H - f.shape[0] * z, 0)
        return scharf(cv2.warpAffine(f, m, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), .35)

    def bild(self, t):
        f = self.grund(t).astype(np.float32)
        for c, x in enumerate(self.p["texte"]):
            if x["a"] - .03 <= t < x["b"]:
                k = max((i for i, (q, _) in enumerate(x["zeit"]) if q <= t + .03), default=0) if x["art"] != "hook" else 0
                if (c, k) not in self.cache:
                    self.cache[c, k] = tafel(x, k)
                f = f * self.cache[c, k][0] + self.cache[c, k][1]
        s = min(1, max(0, (t - self.p["lang"] + ABO_SEK) / .25))
        if s:
            f = f * (1 - (1 - self.abo[0]) * s) + self.abo[1] * s
        return np.clip(f, 0, 255).astype(np.uint8)


def rendere(film, stimmen, ziel):
    lang = film.p["lang"]
    roh = Path(f"{ziel}.f32")
    ton(film.p, stimmen).tofile(roh)
    try:
        p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(roh),
                              "-af", "volume=4.5dB,alimiter=limit=0.84:level=false", "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-maxrate", "4500k", "-bufsize", "9M", "-pix_fmt", "yuv420p",
                              "-c:a", "aac", "-b:a", "192k", "-ac", "2", "-t", f"{lang:.4f}", "-movflags", "+faststart", str(ziel)], stdin=subprocess.PIPE)
        for i in range(round(lang * FPS)):
            p.stdin.write(film.bild(i / FPS).tobytes())
        p.stdin.close()
        if p.wait():
            raise RuntimeError("ffmpeg konnte den Short nicht schreiben")
    finally:
        roh.unlink(missing_ok=True)


def kacheln(bilder, ziel, breit=5):
    """Kontrollbild: 360x640 je Bild, von links nach rechts, oben links nummeriert."""
    k = [cv2.resize(b, (360, 640), interpolation=cv2.INTER_AREA) for b in bilder]
    for i, b in enumerate(k, 1):
        cv2.rectangle(b, (0, 0), (52, 40), (0, 0, 0), -1)
        cv2.putText(b, str(i), (8, 30), cv2.FONT_HERSHEY_SIMPLEX, .9, (255, 255, 255), 2)
    k += [np.zeros((640, 360, 3), np.uint8)] * (-len(k) % breit)
    cv2.imwrite(str(ziel), np.vstack([np.hstack(k[i:i + breit]) for i in range(0, len(k), breit)]), [cv2.IMWRITE_JPEG_QUALITY, 88])


def kontrolle(d, bilder, ziel):
    """Vor dem Kauf: jedes Bild der Folge so, wie es auf dem Handy steht, ohne Text (für den Blindtest)."""
    out = []
    for p in d["teile"]:
        for s in p["stuecke"]:
            if s["bild"] != "start":
                a, b, _ = rahmen(s["box"], zeilenzahl(p, s), s.get("nah"))
                out.append(zeige_bild(laden_bild(bilder[s["bild"]], s["box"]), a, b, .3))
    kacheln(out, ziel)
    return len(out)
