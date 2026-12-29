"""Short aus einer fertigen Folge: Sätze mit Zeiten, Vorschlag nach Regel, Hochformat 1080x1920 auf Papier. 0 Credits.
Folgen mit Material (ab Folge 6) haben genaue Untertitelzeiten. Bei Folge 1 bis 5 werden die Satzgrenzen über Sprechpausen gesucht."""
import math, re, subprocess, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import schnitt as sn

W, H, KURZ, LANG, ZIEL = 1080, 1920, 20, 59, 36
VORLAUF, NACHLAUF = 0.25, 0.8
BILD = (0, 420, 1080, 860)                       # x, y, Breite, Höhe des Bildes
SCHRIFT = Path(__file__).resolve().parent / "fonts"
ENDE = re.compile(r"[.!?…:][»\"]?$")
ANSCHLUSS = re.compile(r"^(und|aber|doch|denn|dann|darum|deshalb|er|sie|es|das|dieser?|diese[sm]|so|auch|also|dort|da|beides?|damit|dabei|dazu|hör|jetzt|zuerst|zum schluss|dieser)\b", re.I)
RAHMEN = re.compile(r"letzte[nrs]? (folge|mal)|nächste[nrs]? folge|nächste[ns]? mal|heute (lesen|hören|schauen)|abonnier|kanal|willkommen|gebet|amen|lass(t)? uns beten|shop|die ganze bibel", re.I)


def saetze_text(vo):
    """Gesprochener Text ohne Regieanweisungen, in Sätze geteilt. Ein Zitat bleibt mit seinem Schlusszeichen zusammen."""
    t = re.sub(r"\s+", " ", re.sub(r"\[[^\]]*\]", " ", vo)).strip()
    return [x.strip() for x in re.findall(r".+?(?:[.!?…]+[»\"]?(?=\s|$)|$)", t) if x.strip()]


def teile(satz, a, b, laenge=64):
    """Lange Sätze in lesbare Untertitel teilen, Zeit nach Zeichenzahl."""
    n, w, aus = max(1, math.ceil(len(satz) / laenge)), satz.split(), [[]]
    for i, x in enumerate(w):
        if len(aus) < n and aus[-1] and len(" ".join(aus[-1] + [x])) > len(satz) / n + 4:
            aus.append([])
        aus[-1].append(x)
    aus, summe, t, r = [" ".join(x) for x in aus], len(satz), a, []
    for i, x in enumerate(aus):
        e = b if i == len(aus) - 1 else t + (b - a) * (len(x) + 1) / summe
        r.append([round(t, 2), round(min(e, b), 2), x]); t = e
    return r


def pausen(mp4):
    """Sprechpausen: Musik liegt tief, darum zählt nur, was über 1200 Hz still ist."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(mp4), "-vn", "-af", "highpass=f=1200,highpass=f=1200,silencedetect=-40dB:0.2", "-f", "null", "-"], capture_output=True, text=True).stderr
    return [(float(e) - float(d), float(e)) for e, d in re.findall(r"silence_end: ([\d.]+) \| silence_duration: ([\d.]+)", r)]


def verteile(saetze, a, b, stille):
    """Satzgrenzen auf Pausen legen: gesucht ist die Aufteilung mit dem gleichmässigsten Sprechtempo."""
    p = [(x, y) for x, y in stille if x > a + 0.3 and y < b - 0.3]
    if len(p) < len(saetze) - 1:
        p = []
    summe, zeit = sum(map(len, saetze)), (b - a) - 0.35 * (len(saetze) - 1)
    if not p:
        aus, t = [], a
        for s in saetze:
            e = t + (b - a) * len(s) / summe; aus.append((t, e)); t = e
        return aus
    tempo = summe / zeit
    kost = lambda n, d: n * math.log(max(d, 0.05) * tempo / n) ** 2
    best = {-1: (0.0, [])}                        # Index der letzten Pause -> Kosten, Weg
    for k, s in enumerate(saetze[:-1]):
        neu = {}
        for j, (x, y) in enumerate(p):
            m = min(((c + kost(len(s), x - (a if i < 0 else p[i][1])) - 6 * min(y - x, 0.8), w + [j]) for i, (c, w) in best.items() if i < j), default=None)
            if m:
                neu[j] = m
        best = neu
    _, weg = min((c + kost(len(saetze[-1]), b - (a if i < 0 else p[i][1])), w) for i, (c, w) in best.items())
    grenzen = [p[j] for j in weg]
    return list(zip([a] + [y for _, y in grenzen], [x for x, _ in grenzen] + [b]))


def aus_video(mp4, szenen, folge, kapitel, ende):
    """Folge 1 bis 4: [(Szene, Text)] in Reihenfolge des Videos, Text None = nicht erhalten."""
    if len(kapitel) != len(szenen):
        raise ValueError(f"{folge}: {len(szenen)} Szenen, aber {len(kapitel)} Kapitel")
    st = pausen(mp4); lang = [x for x in st if x[1] - x[0] > 2.4]; aus = []
    for i, ((k, text), t) in enumerate(zip(szenen, kapitel)):
        nah = lambda z, e: next((x for x in lang if abs(x[e] - z) < 2.6), None)
        v = nah(t + 0.9, 1); a = v[1] if v else t + 0.9
        z = kapitel[i + 1] if i + 1 < len(kapitel) else ende
        n = nah(z - 2.4, 0) if i + 1 < len(kapitel) else next((x for x in lang if x[0] > a + 5), None)
        b = n[0] if n else z - 2.7
        if text:
            s = saetze_text(text)
            aus += [{"szene": k, "a": round(x, 2), "b": round(y, 2), "text": q, "teile": teile(q, x, y)} for q, (x, y) in zip(s, verteile(s, a, b, st))]
    return aus


def aus_material(liste, material):
    """Ab Folge 5: genaue Zeiten aus den Untertiteln, auch nach eigenem Schnitt."""
    zeit, _, _ = sn.zeiten(liste, material); aus = []
    for c, z in zip(liste["clips"], zeit):
        offen = []
        for a, b, t in sn.cues(c, material):
            t0 = z["start"] + z["vor"]; offen.append([round(t0 + a, 2), round(t0 + b, 2), t])
            if ENDE.search(t):
                aus.append(offen); offen = []
        if offen:
            aus.append(offen)
        for i, x in enumerate(aus):
            if isinstance(x, list):
                aus[i] = {"szene": c["szene"], "a": x[0][0], "b": x[-1][1], "text": " ".join(q[2] for q in x), "teile": x}
    return aus


def name(s, i, sonst):
    """Beginnt der Ausschnitt mit einer kurzen Frage, ist sie der Titel."""
    t = s[i]["text"]
    return t if t.endswith("?") and 8 <= len(t) <= 60 else sonst


def laenge(s, i, j):
    return s[j]["b"] - s[i]["a"] + VORLAUF + NACHLAUF


def vorschlag(s):
    """Bester Ausschnitt innerhalb einer Szene: ganzer Gedanke, gern mit Bibelvers, kein Rückblick, kein Anschlusswort am Anfang."""
    best = None
    for i, x in enumerate(s):
        for j in range(i, len(s)):
            if s[j]["szene"] != x["szene"]:
                break
            d = laenge(s, i, j)
            if not KURZ <= d <= LANG:
                continue
            t = " ".join(y["text"] for y in s[i:j + 1])
            p = -abs(d - ZIEL) / 8 - (4 if ANSCHLUSS.match(x["text"]) else 0) - 5 * len(RAHMEN.findall(t))
            zitat = sum(map(len, re.findall(r"«([^»]+)»?", t))) / len(t)     # Vers plus Erklärung ist besser als nur Vorlesen
            p += (3 if 0.1 < zitat < 0.6 else 0) - 4 * (zitat > 0.75) + 1.5 * ("?" in x["text"]) + 1 * (i == 0 or s[i - 1]["szene"] != x["szene"]) + 1.5 * (j == len(s) - 1 or s[j + 1]["szene"] != x["szene"])
            p -= 4 * (s[j]["text"].rstrip("»\"").endswith(("?", ":")))
            if best is None or p > best[0]:
                best = (p, i, j)
    return best[1:] if best else None


def zeilen(d, text, f, breite):
    aus = [""]
    for w in text.split():
        t = f"{aus[-1]} {w}".strip()
        if d.textlength(t, font=f) > breite and aus[-1]:
            aus.append(w)
        else:
            aus[-1] = t
    return aus


def text(d, t, y, schrift, gross, farbe, breite, hoechstens):
    while True:
        f = ImageFont.truetype(str(SCHRIFT / schrift), gross); z = zeilen(d, t, f, breite)
        if len(z) <= hoechstens and max(d.textlength(x, font=f) for x in z) <= breite or gross < 34:
            break
        gross -= 4
    for i, x in enumerate(z):
        d.text(((W - d.textlength(x, font=f)) / 2, y + i * gross * 1.14), x, font=f, fill=farbe)
    return y + len(z) * gross * 1.14


def rendere(mp4, ziel, s, i, j, titel, folge, untertitel_im_bild, verse=()):
    """Ein ffmpeg-Lauf: Papier mit Titel, Bildausschnitt aus der Folge, grosse Untertitel, Ton aus der Folge.
    verse: Zeiten im Video, in denen der Vers gross im Bild steht. Dort zeigt der Short das ganze Bild, sonst wäre der Text abgeschnitten."""
    von, dauer = s[i]["a"] - VORLAUF, laenge(s, i, j); x, y, b, h = BILD
    hoch = 880 if untertitel_im_bild else 1080; breit = round(hoch * b / h / 2) * 2
    zeit = "+".join(f"between(t,{x0 - von - 0.45:.2f},{x1 - von + 0.4:.2f})" for x0, x1 in verse if x1 > von and x0 < von + dauer)
    voll = f"[1:v]scale={b}:-2:flags=lanczos,pad={b}:{h}:0:(oh-ih)/2:color=0xF5ECDD,setsar=1[w];[v0][w]overlay=0:0:enable='{zeit}'[v];" if zeit else "[v0]null[v];"
    with tempfile.TemporaryDirectory() as t:
        t = Path(t); papier = Image.new("RGB", (W, H), "#F5ECDD"); d = ImageDraw.Draw(papier)
        text(d, "Die Geschichte von Jesus", 150, "CG600.ttf", 46, "#8A6420", 900, 1)
        text(d, titel, 222, "CG600.ttf", 84, "#28221E", 960, 2)
        text(d, f"Ganze Folge auf unserem Kanal: {folge}", 1600, "CG600.ttf", 40, "#8A6420", 820, 2)
        papier.save(t / "papier.png"); leer = Image.new("RGBA", (W, 300), (0, 0, 0, 0)); leer.save(t / "leer.png")
        liste, jetzt = [], 0.0
        for n, (a, e, q) in enumerate(c for k in s[i:j + 1] for c in k["teile"]):
            a, e = max(0, a - von - 0.05), min(dauer, e - von + 0.05)
            if a - jetzt > 0.04:
                liste.append(("leer.png", a - jetzt)); jetzt = a
            if e - jetzt < 0.08:
                continue
            im = leer.copy(); text(ImageDraw.Draw(im), q, 0, "CG600.ttf", 72, "#28221E", 940, 3); im.save(t / f"{n}.png"); liste.append((f"{n}.png", e - jetzt)); jetzt = e
        liste.append(("leer.png", max(0.1, dauer - jetzt))); liste.append(("leer.png", 0.1))
        (t / "u.txt").write_text("".join(f"file '{f}'\nduration {z:.3f}\n" for f, z in liste))
        fertig = max(x["b"] for x in s if x["szene"] == s[i]["szene"]) + 0.4       # fertig gemaltes Bild zuerst: leeres Papier hält niemanden
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{fertig:.3f}", "-i", str(mp4), "-frames:v", "1", "-vf", f"crop={breit}:{hoch}:(iw-{breit})/2:0,scale={b}:{h}:flags=lanczos", str(t / "fertig.png")], check=True, capture_output=True)
        r = subprocess.run(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-framerate", "30", "-i", str(t / "papier.png"), "-ss", f"{von:.3f}", "-t", f"{dauer:.3f}", "-i", str(mp4), "-f", "concat", "-safe", "0", "-i", str(t / "u.txt"), "-loop", "1", "-framerate", "30", "-t", "3", "-i", str(t / "fertig.png"),
             "-filter_complex", f"[1:v]crop={breit}:{hoch}:(iw-{breit})/2:0,scale={b}:{h}:flags=lanczos,setsar=1[v0];{voll}[3:v]format=yuva420p,setsar=1,fade=t=out:st=2:d=0.8:alpha=1[s];[0][v]overlay={x}:{y}[k];[k][s]overlay={x}:{y}:eof_action=pass[g];[2:v]fps=30[u];[g][u]overlay=0:1320,format=yuv420p[o];"
             f"[1:a]afade=t=in:d=0.2,afade=t=out:st={dauer - 0.7:.3f}:d=0.7,loudnorm=I=-15:TP=-1.5:LRA=11[a]", "-map", "[o]", "-map", "[a]", "-t", f"{dauer:.3f}", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-r", "30",
             "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-movflags", "+faststart", str(ziel)], capture_output=True, text=True)
        if r.returncode:
            raise ValueError(f"Short: {r.stderr.strip()[-400:]}")
    return round(dauer, 2)
