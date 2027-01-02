"""Shorts als 2D-Zeichentrick (Besitzer 30.12.2026, abgenommen an «Kain»: «Das Passt so perfekt»): Hochformat, rund 45 s, Schleife ohne Naht.

Aufbau: Der Short beginnt mit einer Frage, die Antwort kommt erst im letzten Satz. Zuerst gehetzt (schnelle Schnitte, Herzschlag, der schneller wird),
ab der «wende» Stille, dann langsam und ruhig. Erzähler Toni, Verse liest Hans (Gott bekommt nie eine eigene Stimme), Figuren haben eigene Stimmen.
Zweiter Stil ohne OpenArt: papier.py (flache Figuren aus Code, Besitzer 2.1.2027), gleiche hook.json mit «stil»: «papier».
Jede Szene ist ein eigenes Bild, passend zum gesprochenen Satz, mit denselben Figuren (Figurenblatt als Vorlage), danach von Vivix W1 bewegt.
Schluss: «Abonnieren für mehr» nur im Bild, das letzte Bild geht in das erste über.
Ablauf und Aufrufe: nl.py hook. Vorlage: longform/J1F07/hook.json. Braucht numpy, pillow und ffmpeg; der Schnitt kostet 0 Credits."""
import re, subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H, FPS, SR = 1080, 1920, 24, 44100
KURZ, LANG = 20, 59
F = Path(__file__).resolve().parent / "fonts"
GOLD, WEISS = (255, 205, 80), (255, 255, 255)
TEMPO = {"narr": 1.15, "figur": 1.15, "vers": 1.1}      # vor der Wende; danach 1
LUFT, LUFT_RUHIG, STILLE = .09, .7, 1.0                 # Pause zwischen zwei Teilen: gehetzt, ruhig, direkt vor der Wende
ATEM = .45                                              # längere Pausen in einer Aufnahme werden vor der Wende gekürzt
SCHLUSS, UEBER, ABO = .75, .4, 2.0                      # nach dem letzten Wort, Übergang in die Schleife, so lange steht «Abonnieren»
MB = 22                                                 # grösser darf der Short nicht sein: das Büro nimmt Pakete bis 32 MB (base64 braucht ein Drittel mehr)
TEXT_Y = 1330                                           # Mitte der Untertitel, wenn die Szene kein «y» hat

STIL = ("clean confident ink outlines, flat two-tone cel shading, bold simple shapes. NOT a painting, NOT photorealistic, NOT 3D.")
FIGUR = "Character model sheet for a hand-drawn 2D animated feature film: " + STIL + " Slightly stylised proportions, expressive faces. Plain light grey background. {} Show each character full body from the front and from behind and one large close-up of the face, clearly different from each other. Same line weight and colours everywhere. Modest ancient Near Eastern clothing. No text, no letters, no labels, no signature."
BILD = "Vertical film still from a hand-drawn 2D animated feature film, same style as Image 1: " + STIL + " The characters are the ones from Image 1, exactly the same faces, hair and clothes. {} Everyone modestly dressed. God is never shown as a person, only as light. No text, no letters, no signature."
CLIP = "Hand-drawn 2D animated film, clean ink outlines and flat cel shading stay exactly like the start image, never photorealistic, no 3D. {} Hands keep exactly five fingers each. No new people, no figure or face in the sky, no text."


def schrift(g):
    return ImageFont.truetype(str(F / "IN800.otf"), g)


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


def bloecke(ws, breit=21):
    """Wörter in kurze Einblendungen teilen, am Satzzeichen, sonst nahe der Mitte. Liste von (von, bis)."""
    def teile(a, b):
        if len(" ".join(ws[a:b])) <= breit or b - a == 1:
            return [(a, b)]
        ganz = len(" ".join(ws[a:b]))
        wo = min(range(a + 1, b), key=lambda i: abs(len(" ".join(ws[a:i])) - ganz / 2))
        return teile(a, wo) + teile(wo, b)
    out, a = [], 0
    for i, w in enumerate(ws, 1):
        if i == len(ws) or re.search(r"[.:;,?!]»?$", w):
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


# ---------------------------------------------------------------- Prüfen und planen

def szenen(d):
    """Alle Szenen in Reihenfolge; Kennung 01, 02 …"""
    return [(f"{i:02d}", s) for i, s in enumerate((s for p in d["teile"] for s in p["stuecke"] if "bild" in s), 1)]


def pruefe(d):
    """Fehler und Warnungen zu hook.json, ohne Bibeltext (den prüft nl.py)."""
    f, warn = [], []
    t = d.get("titel")
    if not isinstance(t, str) or not 10 <= len(t) <= 60 or re.search(r"[ß@<>\n«»]", t) or not t.endswith("?"):
        f.append("titel: die Frage am Anfang, 10 bis 60 Zeichen, endet mit «?», ohne ß, @ und « »")
    papier = d.get("stil") == "papier"                  # flache Figuren aus Code (papier.py): kein Figurenblatt, keine Clips
    if not papier and (not isinstance(d.get("figuren"), str) or not 60 <= len(d["figuren"]) <= 1500):
        f.append("figuren: Aussehen und Kleider der Hauptfiguren, englisch, 60 bis 1500 Zeichen")
    teile = d.get("teile") or []
    if not teile or any(p.get("voice") not in TEMPO or not p.get("stuecke") or any(not isinstance(s.get("text"), str) or not woerter(s["text"]) for s in p["stuecke"]) for p in teile):
        return f + ["jeder Teil braucht voice (narr, vers oder figur) und stuecke mit text"], warn
    if teile[0]["voice"] != "narr" or teile[-1]["voice"] != "narr":
        f.append("Erster und letzter Teil spricht der Erzähler (narr)")
    if ohne_tags(teile[0]["stuecke"][0]["text"]) != t or "bild" not in teile[0]["stuecke"][0]:
        f.append("Das erste Stück ist genau die Frage (titel) und hat ein eigenes Bild")
    w = d.get("wende")
    if type(w) is not int or not 3 <= w <= len(teile) or "bild" not in teile[w - 1]["stuecke"][0]:
        f.append("wende: Nummer des Teils, mit dem es ruhig wird (Gottes Antwort); er beginnt mit einem eigenen Bild")
    elif w < len(teile) / 2:
        warn.append("Die Wende kommt früh: die Antwort gehört ganz an den Schluss")
    for i, p in enumerate(teile, 1):
        if p["voice"] == "figur" and not re.fullmatch(r"\w{15,30}", str(p.get("stimme"))):
            f.append(f"Teil {i}: Figur braucht «stimme» (voice_id aus creative_list_voices)")
        if any(re.search(r"[ß@]|abonnier", s["text"], re.I) for s in p["stuecke"]):
            f.append(f"Teil {i}: ohne ß, @ und ohne gesprochene Aufforderung zum Abo")
    for k, s in szenen(d):
        if papier and (not isinstance(s["bild"], str) or len(s["bild"]) < 10):
            f.append(f"Szene {k}: bild sagt auf Deutsch, was man sieht (ab 10 Zeichen)")
        for n in () if papier else ("bild", "bewegung"):
            if not isinstance(s.get(n), str) or not 40 <= len(s[n]) <= 1500:
                f.append(f"Szene {k}: {n} englisch, 40 bis 1500 Zeichen")
        if not papier and (not isinstance(s.get("zeigt"), str) or len(s["zeigt"]) < 5):
            f.append(f"Szene {k}: «zeigt» sagt auf Deutsch, was man erkennen muss")
        for n, w, u, v in (("y", TEXT_Y, 150, 1560), ("ab", 0, 0, 10)):
            w = s.get(n, w)
            if type(w) not in (int, float) or not u <= w <= v:
                f.append(f"Szene {k}: {n} ist eine Zahl zwischen {u} und {v}")
    n, sz = sum(len(woerter(s["text"])) for p in teile for s in p["stuecke"]), len(szenen(d))
    if not 55 <= n <= 120:
        f.append(f"{n} Wörter, erlaubt 55 bis 120 (gut: 90 bis 115, rund 45 s)")
    if not 8 <= sz <= 16:
        f.append(f"{sz} Szenen, erlaubt 8 bis 16 (gut: 12 bis 14)")
    if teile[-1]["stuecke"][-1]["text"].rstrip().endswith("?"):
        f.append("Der letzte Satz ist die Antwort, keine Frage")
    return f, warn


def zeitplan(d, gesprochen):
    """Lage aller Teile, Szenen und Texte. gesprochen: je Teil [(Wort, Start, Ende), ...] in der Aufnahme."""
    t, teile, sz, texte, saetze, wende = 0.0, [], [], [], [], None
    nr = iter(k for k, _ in szenen(d))
    for i, (p, w) in enumerate(zip(d["teile"], gesprochen), 1):
        z = zeiten([x for s in p["stuecke"] for x in woerter(s["text"])], w)
        ruhig = i >= d["wende"]
        v = 1.0 if ruhig else TEMPO[p["voice"]]
        stuecke = [[max(0, z[0][0] - .04), z[-1][1] + .12]]
        for (_, x), (y, _) in zip(z, z[1:]):
            if not ruhig and y - x > ATEM and x > stuecke[-1][0]:       # lange Atempausen kürzen, solange es gehetzt ist
                stuecke[-1][1] = x + .12
                stuecke.append([y - .06, z[-1][1] + .12])
        def lage(q):
            """Zeit in der Aufnahme -> Zeit im Film."""
            weg = 0
            for a, b in stuecke:
                if q <= b:
                    return t + (weg + max(0, q - a)) / v
                weg += b - a
            return t + weg / v
        if i > 1:
            t += STILLE if i == d["wende"] else LUFT if i < d["wende"] else LUFT_RUHIG
        if i == d["wende"]:
            wende = t - STILLE
        teile.append({"t": t, "stuecke": stuecke, "tempo": v, "laut": -17.5 if ruhig else -15.5})
        z = [(lage(a), lage(b)) for a, b in z]
        n = 0
        for s in p["stuecke"]:
            ws = woerter(s["text"])
            q, n = z[n:n + len(ws)], n + len(ws)
            if "bild" in s:
                sz.append({"k": next(nr), "t": max(0, q[0][0] - .1) if sz else 0.0, "blende": .6 if s.get("blende") and sz else 0, "ab": s.get("ab", .2 if sz else 0), "y": s.get("y", TEXT_Y)})
            for a, b in bloecke(ws) if texte else [(0, len(ws))]:
                texte.append({"a": q[a][0], "b": q[b - 1][1], "ws": ws[a:b], "zeit": [x for x, _ in q[a:b]], "stelle": p.get("stelle"), "y": sz[-1]["y"], "frage": not texte})
            saetze.append([str(i), round(q[0][0], 2), round(q[-1][1], 2), ohne_tags(s["text"])])
        t += sum(b - a for a, b in stuecke) / v
    lang = int((z[-1][1] + SCHLUSS) * FPS) / FPS
    for a, b in zip(sz, sz[1:] + [{"t": lang, "blende": 0}]):
        a["bis"], a["laenge"] = b["t"], b["t"] + b["blende"] - a["t"]
    texte[0]["a"] = 0.0
    for a, b in zip(texte, texte[1:] + [{"a": lang - UEBER}]):      # Text bleibt kurz stehen, aber nie über den nächsten Text oder Schnitt hinaus
        a["b"] = min(a["b"] + .45, b["a"], *(max(s["t"], a["b"]) for s in sz if s["t"] > a["a"] + .3))
    return {"teile": teile, "szenen": sz, "texte": texte, "saetze": saetze, "wende": wende, "lang": lang}


def clip_dauer(s):
    """Sekunden, die der Clip einer Szene haben muss (OpenArt: 5 bis 15)."""
    return int(min(15, max(5, np.ceil(s["laenge"] + s["ab"] + .1))))


# ---------------------------------------------------------------- Ton

def pcm(ein, daten=None):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", *ein, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], input=daten, stdout=subprocess.PIPE, check=True).stdout, np.float32).copy()


def rand(y, r):
    """Kurz ein- und ausblenden, damit ein Schnitt nicht knackt."""
    r = min(r, len(y) // 2)
    y[:r] *= np.linspace(0, 1, r)
    y[len(y) - r:] *= np.linspace(1, 0, r)
    return y


def stimmspur(plan, stimmen):
    """Alle Aufnahmen an ihrer Stelle im Film, geschnitten, im richtigen Tempo und gleich laut (eine Sekunde länger als der Film)."""
    n = int(plan["lang"] * SR)
    spur = np.zeros(n + SR, np.float32)
    for x, p in zip(plan["teile"], stimmen):
        roh, r, a = pcm(["-i", str(p)]), int(.008 * SR), int(x["t"] * SR)
        y = np.concatenate([rand(roh[int(u * SR):int(v * SR)], r) for u, v in x["stuecke"]])
        y = rand(pcm(["-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"atempo={x['tempo']},loudnorm=I={x['laut']}:TP=-1.5"], y.tobytes()), r)
        y = y[:len(spur) - a]
        spur[a:a + len(y)] += y
    return spur


def ton(plan, stimmen):
    """Stimmen, dazu ein Herzschlag, der bis zur Wende schneller wird und dann stoppt; danach ein leiser warmer Klang."""
    n, spur = int(plan["lang"] * SR), stimmspur(plan, stimmen)
    w, k = plan["wende"], 0.0

    def schlag(t, g):
        q = np.arange(int(.22 * SR)) / SR
        i = int(t * SR)
        spur[i:i + len(q)] += (np.sin(2 * np.pi * (48 * q + 1.6 * (1 - np.exp(-q * 30)))) * np.exp(-q * 16) * np.minimum(q / .004, 1) + .35 * np.sin(2 * np.pi * 110 * q) * np.exp(-q * 28)) * g
    while k < w - .1:
        a = k / w
        schlag(k, .20 + .12 * a)
        schlag(k + .17, .13 + .08 * a)
        k += 60 / (95 + 65 * a)
    spur, tt = spur[:n], np.arange(n) / SR
    e = np.clip((tt - w - STILLE - 1.5) / 4, 0, 1) * np.clip((plan["lang"] - tt) / 1.5, 0, 1)
    for f, g in ((130.81, 1), (196, .7), (261.63, .5), (329.63, .4)):
        spur += (e * g * .022 * np.sin(2 * np.pi * f * tt + .6 * np.sin(2 * np.pi * .18 * tt + f))).astype(np.float32)
    return (spur * min(1, .92 / np.abs(spur).max())).astype(np.float32)


# ---------------------------------------------------------------- Bild

def tafel(x, akt):
    """Text mit weichem Schatten, das gesprochene Wort in Gold, bei Versen die Stelle darunter."""
    im, sch = Image.new("RGBA", (W, H)), Image.new("RGBA", (W, H))
    d, s = ImageDraw.Draw(im), ImageDraw.Draw(sch)
    ws, m = x["ws"], len(x["ws"])
    if x["frage"]:                              # die Frage gross in zwei Zeilen, möglichst gleich lang
        m = min(range(1, m + 1), key=lambda i: max(len(" ".join(ws[:i])), len(" ".join(ws[i:]))))
    zeilen = [z for z in (list(enumerate(ws))[:m], list(enumerate(ws))[m:]) if z]
    g = 104 if x["frage"] else 88 if len(" ".join(ws)) < 19 else 76
    while max(schrift(g).getlength(" ".join(a for _, a in z)) for z in zeilen) > W - 140:
        g -= 2
    f, y0 = schrift(g), (270 if x["frage"] else x["y"]) - int(g * 1.18) * len(zeilen) // 2
    for j, z in enumerate(zeilen):
        px, y = (W - f.getlength(" ".join(a for _, a in z))) / 2, y0 + j * int(g * 1.18)
        for i, a in z:
            s.text((px, y + 5), a, font=f, fill=(0, 0, 0, 235), stroke_width=9, stroke_fill=(0, 0, 0, 235))
            d.text((px, y), a, font=f, fill=GOLD if i == akt else WEISS, stroke_width=4, stroke_fill=(15, 10, 8))
            px += f.getlength(a + " ")
    if x["stelle"]:
        knopf(d, x["stelle"], x["y"] + 100, 36, (20, 14, 10, 185), (255, 226, 160), 24, 32)
    return Image.alpha_composite(sch.filter(ImageFilter.GaussianBlur(9)), im)


def knopf(d, t, y, g, grund, farbe, rand, halb):
    f = schrift(g)
    b = f.getlength(t) / 2 + rand
    d.rounded_rectangle((W / 2 - b, y - halb, W / 2 + b, y + halb), halb, fill=grund)
    d.text((W / 2, y), t, font=f, fill=farbe, anchor="mm")


def lege(bild, ov, a=1.0):
    ys = np.where(ov[..., 3].any(1))[0]
    u, v = ys[0], ys[-1] + 1
    al = ov[u:v, :, 3:].astype(np.float32) / 255 * a
    bild[u:v] = (bild[u:v] * (1 - al) + ov[u:v, :, :3] * al).astype(np.uint8)


def clip_bilder(p, ab, dauer):
    r = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{ab:.3f}", "-i", str(p), "-t", f"{dauer + .1:.3f}", "-an", "-vf",
                        f"fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},unsharp=5:5:0.5", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    b = np.frombuffer(r, np.uint8).reshape(-1, H, W, 3)
    if len(b) < (dauer - .4) * FPS:
        raise ValueError(f"Clip {Path(p).stem} ist zu kurz: {len(b) / FPS:.1f} s, nötig {dauer:.1f} s. «ab» der Szene kleiner setzen")
    return b


def rendere(plan, clips, stimmen, ziel):
    """clips: Szene -> Pfad. Schreibt das mp4 und gibt je Szene ein Bild fürs Kontrollblatt zurück."""
    lang, sz, roh = plan["lang"], plan["szenen"], Path(f"{ziel}.f32")
    ton(plan, stimmen).tofile(roh)
    rate = int(min(5000, MB * 8000 / lang - 192))
    bogen, tafeln, im = [], {}, Image.new("RGBA", (W, H))
    knopf(ImageDraw.Draw(im), plan.get("abo", "Abonnieren für mehr"), 410, 58, (200, 30, 30, 240), WEISS, 48, 60)
    abo, erstes, alt, neu, k = np.asarray(im), clip_bilder(clips[sz[0]["k"]], sz[0]["ab"], .3)[0], None, None, -1
    p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(roh),
                          "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-maxrate", f"{rate}k", "-bufsize", f"{2 * rate}k", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ac", "2", "-t", f"{lang:.4f}", "-movflags", "+faststart", str(ziel)], stdin=subprocess.PIPE)
    try:
        for fr in range(round(lang * FPS)):
            t = fr / FPS
            if k + 1 < len(sz) and t >= sz[k + 1]["t"] - 1e-6:
                k += 1
                alt, neu = neu, clip_bilder(clips[sz[k]["k"]], sz[k]["ab"], sz[k]["laenge"])
                mitte = fr + round((sz[k]["bis"] - t) * FPS * .6)
            s = sz[k]
            bild = neu[min(round((t - s["t"]) * FPS), len(neu) - 1)].copy()
            if t - s["t"] < s["blende"]:
                a = (t - s["t"]) / s["blende"]
                bild = (alt[min(round((t - sz[k - 1]["t"]) * FPS), len(alt) - 1)] * (1 - a) + bild * a).astype(np.uint8)
            for c, x in enumerate(plan["texte"]):
                if x["a"] <= t < x["b"]:
                    akt = max((i for i, q in enumerate(x["zeit"]) if q <= t + .02), default=0)
                    if (c, akt) not in tafeln:
                        tafeln[c, akt] = np.asarray(tafel(x, akt))
                    lege(bild, tafeln[c, akt])
            if t > lang - ABO:
                lege(bild, abo, min(1, (t - lang + ABO) / .4, max(0, (lang - UEBER - t) / .2)))
            if t > lang - UEBER:
                a = min(1, (t - lang + UEBER) / (UEBER - 2 / FPS))
                bild = (bild * (1 - a) + erstes * a).astype(np.uint8)
            if fr == mitte:
                bogen.append(bild.copy())
            p.stdin.write(bild.tobytes())
        p.stdin.close()
        if p.wait():
            raise RuntimeError("ffmpeg konnte den Short nicht schreiben")
    finally:
        roh.unlink(missing_ok=True)
        if p.poll() is None:
            p.kill()
    return bogen


def kacheln(bilder, ziel, breit=7):
    """Kontrollblatt: Bilder (Arrays oder Pfade), 270x480 je Bild, oben links nummeriert."""
    k = []
    for i, b in enumerate(bilder, 1):
        b = (Image.open(b) if isinstance(b, (str, Path)) else Image.fromarray(b)).convert("RGB").resize((270, 480))
        d = ImageDraw.Draw(b)
        d.rectangle((0, 0, 44, 32), fill=(0, 0, 0))
        d.text((22, 16), str(i), font=schrift(22), fill=WEISS, anchor="mm")
        k.append(b)
    blatt = Image.new("RGB", (270 * min(breit, len(k)), 480 * -(-len(k) // breit)))
    for i, b in enumerate(k):
        blatt.paste(b, (270 * (i % breit), 480 * (i // breit)))
    blatt.save(ziel, quality=88)
