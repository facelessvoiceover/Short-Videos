"""Fertige Folgen und Shorts nachträglich zuschneiden (Cutter im 3D-Büro, Besitzer 30.12.2026). 0 Credits.

Der Besitzer wählt im Büro ein fertiges Video und schneidet es mit Bildern, Clips, Stimmen und Text aus dem Studio.
Hier wird die Liste geprüft (dieselben Regeln wie buero/film.js, buero/film_beispiele.json prüft beide) und aus den
Originalen im Repo gerendert. Das veröffentlichte Video bleibt unverändert: YouTube kann ein Video nicht austauschen.

Liste: {"quelle": "J1F05" oder "J1F05-short",
        "teile": [{"art":"film","von":0,"bis":60,"stumm":true?}, {"art":"bild","q":"J1F08/b03","dauer":5,"zoom":"aus|rein|raus"}, {"art":"clip","q":"J1F08/v03","von":0,"bis":8}],
        "ueber": [{"art":"bild|clip","q":…,"ab":12,"dauer":4,"von":0?}, {"art":"stimme","q":"J1F08/s03","ab":3,"von":0,"dauer":9,"leiser":0.2}, {"art":"text","text":"…","ab":1,"dauer":3,"lage":"oben|mitte|unten"}]}
Kennung im Studio: b Bild, v Clip (Video), s Stimme; hb, hv, hs, hf aus dem Zeichentrick-Short; x… im Studio neu erzeugt.
"""
import json
import re
import subprocess
import tempfile
from pathlib import Path

QUELLE = re.compile(r"J1[FS]\d\d+(-short)?")
STOFF = re.compile(r"J1[FS]\d\d+/[a-z]{1,2}[\w]{1,12}")
ZOOM, LAGE = ("aus", "rein", "raus"), ("oben", "mitte", "unten")
MAX_TEILE, MAX_UEBER, KURZ, LANG, LANG_SHORT, MAX_MB, NAH = 80, 60, 5, 750, 59.5, 95, 0.06
SCHRIFT = Path(__file__).resolve().parent / "fonts/CG600.ttf"


def zahl(x, lo, hi):
    return type(x) in (int, float) and lo <= x <= hi


def laenge(t):
    return t["dauer"] if t["art"] == "bild" else t["bis"] - t["von"]


def pruefe(li, sek, stoff):
    """Fehler einer Schnittliste. sek: Länge des Originals; stoff: {Kennung: [art, Sekunden oder None]}."""
    f = []
    if not isinstance(li, dict) or not QUELLE.fullmatch(str(li.get("quelle"))) or set(li) - {"quelle", "teile", "ueber"}:
        return ["Schnittliste hat ein unbekanntes Format"]
    te, ue = li.get("teile"), li.get("ueber", [])
    if not isinstance(te, list) or not 1 <= len(te) <= MAX_TEILE or not isinstance(ue, list) or len(ue) > MAX_UEBER or any(not isinstance(x, dict) for x in [*te, *ue]):
        return [f"Es braucht 1 bis {MAX_TEILE} Teile und höchstens {MAX_UEBER} Einblendungen"]

    def da(x, art):
        s = stoff.get(x.get("q"))
        return s if s and s[0] == art else None

    for n, x in enumerate(te, 1):
        a = x.get("art")
        if a == "film":
            if not zahl(x.get("von"), 0, sek) or not zahl(x.get("bis"), 0, sek + 0.05) or x["bis"] - x["von"] < 0.3:
                f.append(f"Teil {n}: Anfang und Ende prüfen")
        elif a == "bild":
            if not da(x, "bild"):
                f.append(f"Teil {n}: Bild gibt es nicht")
            if not zahl(x.get("dauer"), 0.5, 60) or x.get("zoom", "aus") not in ZOOM:
                f.append(f"Teil {n}: Dauer oder Zoom ungültig")
        elif a == "clip":
            s = da(x, "clip")
            if not s:
                f.append(f"Teil {n}: Clip gibt es nicht")
            elif not zahl(x.get("von"), 0, s[1]) or not zahl(x.get("bis"), 0, s[1] + 0.05) or x["bis"] - x["von"] < 0.3:
                f.append(f"Teil {n}: Anfang und Ende prüfen")
        else:
            f.append(f"Teil {n}: Art unbekannt")
    if f:
        return f
    ganz, grenze = sum(map(laenge, te)), LANG_SHORT if li["quelle"].endswith("-short") else LANG
    if not KURZ <= ganz <= grenze:
        f.append(f"Das Video dauert {round(ganz)} Sekunden, erlaubt sind {KURZ} bis {int(grenze)}")
    stimmen = []
    for n, x in enumerate(ue, 1):
        a = x.get("art")
        if not zahl(x.get("ab"), 0, ganz) or not zahl(x.get("dauer"), 0.3, 750) or x["ab"] + x["dauer"] > ganz + 0.05:
            f.append(f"Einblendung {n}: liegt nicht im Video")
            continue
        if a == "text":
            t = x.get("text")
            if not isinstance(t, str) or not 1 <= len(t.strip()) <= 120 or re.search(r"[ß@<>\n]", t) or x.get("lage", "unten") not in LAGE:
                f.append(f"Einblendung {n}: Text mit 1 bis 120 Zeichen, ohne ß, @, < und >")
            continue
        s = da(x, a) if a in ("bild", "clip", "stimme") else None
        if not s:
            f.append(f"Einblendung {n}: Material gibt es nicht")
        elif a != "bild" and (not zahl(x.get("von", 0), 0, s[1]) or x.get("von", 0) + x["dauer"] > s[1] + 0.05):
            f.append(f"Einblendung {n}: länger als das Material")
        elif a == "stimme":
            if not zahl(x.get("leiser", 0.2), 0, 1):
                f.append(f"Einblendung {n}: Lautstärke 0 bis 1")
            stimmen.append((x["ab"], x["ab"] + x["dauer"]))
    stimmen.sort()
    if any(b[0] < a[1] - 0.05 for a, b in zip(stimmen, stimmen[1:])):
        f.append("Zwei Stimmen überlappen sich")
    return f


def lauf(*b):
    r = subprocess.run([str(x) for x in b], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError((r.stderr or r.stdout)[-600:])
    return r.stdout


def daten(p):
    d = json.loads(lauf("ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height,r_frame_rate,channels:format=duration", "-of", "json", p))
    v = next((s for s in d["streams"] if s["codec_type"] == "video"), {})
    z, n = (v.get("r_frame_rate") or "30/1").split("/")
    return dict(b=v.get("width"), h=v.get("height"), fps=round(int(z) / int(n)) or 30, sek=float(d["format"].get("duration") or 0), ton=any(s["codec_type"] == "audio" for s in d["streams"]), mono=any(s.get("channels") == 1 for s in d["streams"]))


def stereo(m):
    """Mono gleich laut auf beide Seiten; aformat allein machte es 3 dB leiser als die Vorschau."""
    return "pan=stereo|c0=c0|c1=c0" if m["mono"] else "aformat=channel_layouts=stereo"


def textbild(t, lage, b, h, ziel):
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new("RGBA", (b, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    gross = round(min(b, h) * 0.062)
    f = ImageFont.truetype(str(SCHRIFT), gross)
    zeilen, r = [], ""
    for w in t.split():
        if r and d.textlength(f"{r} {w}", font=f) > b * 0.8:
            zeilen.append(r)
            r = w
        else:
            r = f"{r} {w}".strip()
    zeilen.append(r)
    hoch, br, rand = round(gross * 1.25), max(d.textlength(z, font=f) for z in zeilen), round(gross * 0.5)
    kasten = hoch * len(zeilen) + rand
    y = {"oben": h * 0.1, "mitte": (h - kasten) / 2, "unten": h * 0.88 - kasten}[lage]
    d.rounded_rectangle([(b - br) / 2 - rand, y, (b + br) / 2 + rand, y + kasten], rand * 0.7, fill=(24, 20, 17, 185))
    for i, z in enumerate(zeilen):
        d.text((b / 2, y + rand / 2 + hoch * (i + 0.5)), z, font=f, fill="#FAF3E4", anchor="mm")
    im.save(ziel)


def rendere(li, film, datei, ziel):
    """li geprüft; film: Originalvideo; datei(q) -> Pfad des Materials in voller Qualität. Gibt die Länge zurück."""
    m = daten(film)
    B, H, FPS = m["b"], m["h"], m["fps"]
    voll = f"scale={B}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={B}:{H},setsar=1"
    pfade = {x["q"]: Path(datei(x["q"])).resolve() for x in [*li["teile"], *li.get("ueber", [])] if x.get("q")}
    with tempfile.TemporaryDirectory(dir=Path(ziel).resolve().parent) as t:
        t = Path(t)
        stueck, ganz = [], 0                    # Bild und Ton getrennt, beide auf ganze Bilder genau: nichts läuft auseinander
        ende = 0.0
        for i, x in enumerate(li["teile"]):
            ende += laenge(x)
            n = max(1, round(ende * FPS) - ganz)
            ganz += n
            v, a, s = t / f"{i}.mkv", t / f"{i}.wav", n / FPS
            raus = ["-frames:v", n, "-c:v", "libx264", "-preset", "ultrafast", "-crf", "10", "-pix_fmt", "yuv420p", "-an", v]
            if x["art"] == "bild":
                z = {"aus": "1", "rein": f"1+{NAH}*on/{n}", "raus": f"{1 + NAH}-{NAH}*on/{n}"}[x.get("zoom", "aus")]
                gr = f"scale={B * 2}:{H * 2}:force_original_aspect_ratio=increase:flags=lanczos,crop={B * 2}:{H * 2},setsar=1"
                lauf("ffmpeg", "-y", "-v", "error", "-i", pfade[x["q"]], "-vf", f"{gr},zoompan=z='{z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s={B}x{H}:fps={FPS}", *raus)
            else:
                lauf("ffmpeg", "-y", "-v", "error", "-ss", x["von"], "-i", film if x["art"] == "film" else pfade[x["q"]], "-vf", f"fps={FPS},{voll},tpad=stop_mode=clone:stop_duration=1", *raus)
            if x["art"] == "film" and not x.get("stumm") and m["ton"]:
                blende = min(0.012, s / 4)      # kein Knacken an der Schnittstelle
                lauf("ffmpeg", "-y", "-v", "error", "-ss", x["von"], "-t", s, "-i", film, "-vn", "-af", f"aresample=48000,{stereo(m)},apad,atrim=0:{s:.6f},afade=t=in:d={blende},afade=t=out:st={s - blende:.4f}:d={blende}", a)
            else:
                lauf("ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", f"{s:.6f}", a)
            stueck.append(i)
        for e in ("mkv", "wav"):
            (t / f"{e}.txt").write_text("".join(f"file '{i}.{e}'\n" for i in stueck))
        sek, ein, kette, ton, v = ganz / FPS, [], [], [], "0:v"
        ue = li.get("ueber", [])
        for n, x in enumerate((x for x in ue if x["art"] != "stimme"), 2):
            ab, d = x["ab"], x["dauer"]
            if x["art"] == "text":
                textbild(x["text"].strip(), x.get("lage", "unten"), B, H, t / f"t{n}.png")
                ein += ["-loop", "1", "-framerate", FPS, "-t", d, "-i", t / f"t{n}.png"]
                form = "format=rgba"
            elif x["art"] == "bild":
                ein += ["-loop", "1", "-framerate", FPS, "-t", d, "-i", pfade[x["q"]]]
                form = voll
            else:
                ein += ["-ss", x.get("von", 0), "-t", d, "-i", pfade[x["q"]]]
                form = f"fps={FPS},{voll}"
            kette.append(f"[{n}:v]{form},setpts=PTS-STARTPTS+{ab}/TB[e{n}];[{v}][e{n}]overlay=eof_action=pass:enable='between(t,{ab},{ab + d - 0.5 / FPS:.4f})'[v{n}]")
            v = f"v{n}"
        n = 2 + sum(x["art"] != "stimme" for x in ue)
        st = [x for x in ue if x["art"] == "stimme"]
        grund = "[1:a]" + "".join(f"volume={x.get('leiser', 0.2)}:enable='between(t,{x['ab']},{x['ab'] + x['dauer']})'," for x in st) + "anull[g]"
        for i, x in enumerate(st):
            ein += ["-ss", x.get("von", 0), "-t", x["dauer"], "-i", pfade[x["q"]]]
            ton.append(f"[{n + i}:a]aresample=48000,{stereo(daten(pfade[x['q']]))},adelay={round(x['ab'] * 1000)}:all=1[s{i}]")
        misch = f"[g]{''.join(f'[s{i}]' for i in range(len(st)))}amix=inputs={len(st) + 1}:duration=first:normalize=0,alimiter=limit=0.68:level=0[a]"
        rate = min(12000, int(MAX_MB * 8000 / sek * 0.93) - 200)       # GitHub nimmt höchstens 100 MB
        teil = Path(f"{ziel}.teil.mp4")
        lauf("ffmpeg", "-y", "-v", "error", "-f", "concat", "-i", t / "mkv.txt", "-f", "concat", "-i", t / "wav.txt", *ein, "-filter_complex", ";".join([*kette, grund, *ton, misch]),
             "-map", f"[{v}]" if kette else "0:v", "-map", "[a]", "-r", FPS, "-c:v", "libx264", "-preset", "fast", "-crf", "19", "-maxrate", f"{rate}k", "-bufsize", f"{rate * 2}k", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-t", f"{sek:.4f}", "-movflags", "+faststart", teil)
        teil.replace(ziel)
    return round(sek, 2)


def klein(ein, aus, hochkant=False):
    """Kleine Fassung fürs Büro: 360 Punkte hoch, damit eine ganze Folge schnell lädt."""
    lauf("ffmpeg", "-y", "-v", "error", "-i", ein, "-vf", ("scale=360:640" if hochkant else "scale=640:360") + ",fps=15", "-c:v", "libx264", "-preset", "veryfast", "-crf", "30", "-g", "30", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ac", "1", "-b:a", "56k", "-movflags", "+faststart", aus)
