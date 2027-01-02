"""Shorts im Papier-Stil (Besitzer 2.1.2027, gewählt am Test «Jona»): flache 2D-Figuren mit Tuschekontur in einer gemalten 3D-Welt.

Zweiter Stil neben dem Zeichentrick (hook.py), im Büro wählbar, Kennung J1F03-en-papier oder J1F03-de-papier. Gleiche hook.json («stil»: «papier»), gleiche Stimmen
und Regeln, aber kein OpenArt: jede Szene ist Code in szenen.js, gezeichnet mit dem Baukasten papier/kit.js (Anleitung papier/README.md), gerechnet von Chromium.
Musik und Geräusche sind ebenfalls gerechnet. Kosten: nur die Stimmen bei ElevenLabs, 0 OpenArt-Credits. Ablauf: nl.py hook, Probe mit --probe, Film mit --bauen."""
import json, shutil, subprocess, tempfile, wave
from pathlib import Path
import numpy as np
from hook import MB, SR, kacheln, stimmspur

HIER, FPS = Path(__file__).resolve().parent / "papier", 30
TEXT_Y = 1400                                           # Mitte der Untertitel, wenn die Szene kein «y» hat
KLANG = {}                                              # Geräusche für «klang» in hook.json, siehe unten


# ---------------------------------------------------------------- Plan für die Seite

def plan_js(plan, d, spur):
    """Zeitplan aus hook.zeitplan für index.html: Szenen, einzelne Wörter, Bibelstellen und Lautstärke der Stimme je Bild (für den Mund)."""
    sz = [s for p in d["teile"] for s in p["stuecke"] if "bild" in s]
    wer = [d["teile"][int(i) - 1]["voice"] for i in teil_je_szene(d)]
    worte, stellen = [], []
    for x in plan["texte"]:
        for w, z in zip(x["ws"], x["zeit"]):
            worte.append({"w": w, "a": z, "vers": bool(x["stelle"])})
        if x["stelle"]:
            if stellen and stellen[-1]["s"] == x["stelle"] and x["a"] - stellen[-1]["b"] < .6:
                stellen[-1]["b"] = x["b"]
            else:
                stellen.append({"s": x["stelle"], "a": x["a"], "b": x["b"]})
    ende = {round(b, 2) for _, _, b, _ in plan["saetze"]}
    for w, n in zip(worte, worte[1:] + [None]):         # ein Wort steht bis zum nächsten, in einer Pause verschwindet es
        satz = min((b for b in ende if b > w["a"]), default=plan["lang"]) + .25
        w["b"] = min(n["a"] - .03, satz) if n else satz
    f, e = SR // FPS, spur[:int(plan["lang"] * SR)]
    env = np.sqrt((e[:len(e) // f * f].reshape(-1, f) ** 2).mean(1))
    env = env / (np.percentile(env[env > .01], 95) if (env > .01).any() else 1) * .25
    return {"lang": plan["lang"], "wende": plan["wende"], "abo": plan.get("abo", "Abonnieren für mehr"), "worte": worte, "stellen": stellen, "env": [round(float(x), 3) for x in env],
            "szenen": [{"k": s["k"], "t": s["t"], "bis": s["bis"], "y": r.get("y", TEXT_Y), "figur": v == "figur"} for s, r, v in zip(plan["szenen"], sz, wer)]}


def teil_je_szene(d):
    return [i for i, p in enumerate(d["teile"], 1) for s in p["stuecke"] if "bild" in s]


# ---------------------------------------------------------------- Ton (alles gerechnet)

_z = np.random.default_rng(3)
q = lambda d: np.arange(int(d * SR)) / SR
rausch = lambda e: _z.standard_normal(len(e))


def tief(x, k):
    """Einfacher Tiefpass: gleitendes Mittel über k Werte."""
    c = np.cumsum(np.pad(x, (int(k), 0)))
    return (c[int(k):] - c[:-int(k)]) / k


def klang(name):
    def merke(f):
        KLANG[name] = f
        return f
    return merke


@klang("donner")
def _(d=.9): e = q(d * 3); return .45 * (tief(rausch(e), 70) * np.exp(-e / d) * 5 + tief(rausch(e), 8) * np.exp(-e / .06) * .8)
@klang("platsch")
def _(d=1): e = q(d); x = rausch(e); return .4 * (tief(x, 5) * np.exp(-e / .16) + tief(x, 30) * 2 * np.exp(-e / .3))
@klang("wusch")
def _(d=.35): e = q(d); return .5 * tief(rausch(e), 14) * np.sin(np.pi * e / d) ** 2
@klang("plopp")
def _(d=.12): e = q(d); return .22 * np.sin(2 * np.pi * (300 * e + 600 * e * e / 2 / d)) * np.sin(np.pi * e / d)
@klang("schlag")
def _(d=.3): e = q(d); return .6 * np.sin(2 * np.pi * (60 * e + 2.2 * (1 - np.exp(-e * 28)))) * np.exp(-e * 13)
@klang("schritte")
def _(d=1):
    e, y = q(d), np.zeros(int(d * SR))
    for a in np.arange(0, d - .08, .185):
        s = q(.07); i = int(a * SR); y[i:i + len(s)] += .13 * np.sin(2 * np.pi * 170 * s) * np.exp(-s * 55) + .03 * rausch(s) * np.exp(-s * 60)
    return y
@klang("wind")
def _(d=2): e = q(d); return tief(rausch(e), 24) * .28 * (1 + .5 * np.sin(e * 3)) * np.sin(np.pi * e / d)
@klang("regen")
def _(d=2): e = q(d); x = rausch(e); return ((x - tief(x, 4)) * .02 + tief(x, 20) * .12) * np.minimum(1, np.minimum(e, d - e) / .15)
@klang("feuer")
def _(d=2): e = q(d); x = rausch(e); return (tief(x, 40) * .22 + (x - tief(x, 4)) * (_z.random(len(e)) > .9985) * .5) * np.minimum(1, np.minimum(e, d - e) / .15)
@klang("licht")
def _(d=1.8): e = q(d); return .05 * sum(np.sin(2 * np.pi * f * e) * np.minimum(np.maximum(e - i * .09, 0) / .05, 1) * np.exp(-np.maximum(e - i * .09, 0) * 2.2) for i, f in enumerate((1047, 1319, 1568, 2093, 2637)))
@klang("beben")
def _(d=1.5): e = q(d); return tief(rausch(e), 110) * 3 * np.sin(np.pi * e / d)
@klang("biss")
def _(d=.22): e = q(d); x = rausch(e); return .3 * (x - tief(x, 5)) * (np.exp(-e * 40) + .7 * np.exp(-np.abs(e - .1) * 60))
@klang("zischen")
def _(d=.8): e = q(d); x = rausch(e); return .1 * (x - tief(x, 3)) * np.sin(np.pi * e / d)


def musik(n, wende, still=1.0):
    """Gehetzt in d-Moll bis zur Wende, dann ein Moment Stille, danach warme Flächen in F-Dur und am Schluss ein leises Glitzern."""
    m, lang, f = np.zeros(n), n / SR, lambda x: 440 * 2 ** ((x - 69) / 12)
    def lege(a, y, g):
        i = int(a * SR)
        if 0 <= i < n:
            y = y[:n - i]; m[i:i + len(y)] += y * g
    zupf = lambda x, d=.35: (lambda e: sum(np.sin(2 * np.pi * f(x) * h * e) * np.exp(-e * (9 + 5 * h)) / h for h in (1, 2, 3, 4)) * np.minimum(e / .004, 1))(q(d))
    bass = lambda x: (lambda e: (np.sin(2 * np.pi * f(x) * e) + .35 * np.sin(4 * np.pi * f(x) * e)) * np.exp(-e * 6) * np.minimum(e / .005, 1))(q(.4))
    def flaeche(ns, d, a=.5):
        e = q(d)
        return (sum(np.sin(2 * np.pi * f(x) * (1 + c) * e + c * 900) for x in ns for c in (-.0018, .0018)) + .25 * sum(np.sin(4 * np.pi * f(x) * e) for x in ns)) * np.minimum(e / a, 1) * np.minimum((d - e) / a, 1).clip(0) / len(ns)
    b, i, x = .4, 0, 0.0
    folge = [(50, 57, 62, 65), (50, 57, 62, 65), (46, 53, 58, 62), (45, 52, 57, 61), (43, 50, 55, 58), (50, 57, 62, 65), (46, 53, 58, 62), (45, 52, 57, 61)]
    while x < wende - .1:
        c, g = folge[int(x // (4 * b)) % len(folge)], .75 + .25 * x / wende          # wird bis zur Wende dichter
        lege(x, zupf(c[i % 4] + 12), .10 * g); lege(x + b / 2, zupf(c[(i + 1) % 4] + 12), .06 * g)
        if i % 2 == 0:
            lege(x, bass(c[0] - 12), .22 * g); lege(x, KLANG["schlag"](), .42 * g)
        x += b; i += 1
    a, i, warm = wende + still * .6, 0, [(50, 57, 62, 65), (46, 53, 58, 62), (48, 55, 60, 64), (53, 57, 60, 65)]
    while a < lang - 1:
        d = lang - a if lang - a < 6.5 else 3.4
        lege(a, flaeche((53, 57, 60, 65, 69) if d != 3.4 else warm[i % 4], d), .2)
        a += d - .4 if d == 3.4 else d; i += 1
    for i, x in enumerate((72, 76, 77, 81, 84)):
        lege(lang - 4 + i * .55, zupf(x, 1.2), .07)
    return m


def ton(plan, d, spur):
    """Stimme, Musik und Geräusche; die Musik weicht der Stimme. Geräusche: an jedem Schnitt ein Wusch, dazu «klang» der Szene: [[name, sekunde, lautstärke, dauer], …]."""
    n = int(plan["lang"] * SR)
    v, fx = spur[:n].astype(np.float64), np.zeros(n)
    def lege(a, y, g=1.0):
        i = max(0, int(a * SR))
        if i < n:
            y = y[:n - i]; fx[i:i + len(y)] += y * g
    for s, r in zip(plan["szenen"], [s for p in d["teile"] for s in p["stuecke"] if "bild" in s]):
        if s["t"] > 0:
            lege(s["t"] - .18, KLANG["wusch"](), 1 if s["t"] < plan["wende"] else .35)
        for k in r.get("klang", []):
            lege(s["t"] + (k[1] if len(k) > 1 else 0), KLANG[k[0]](*k[3:4]), k[2] if len(k) > 2 else 1)
    en = np.sqrt(tief(v ** 2, 4410).clip(0) + 1e-9)
    weg = 1 / (1 + 1.4 * np.minimum(tief(en, 8820), .2) / .2)
    y = np.tanh((v * 1.25 + musik(n, plan["wende"]) * .62 * weg + fx * .55 * weg) * 1.05)
    y[-2000:] *= np.linspace(1, 0, 2000)
    return y * .88 / np.abs(y).max()


def pruefe(d):
    """Fehler, die nur der Papier-Stil kennt: Geräusche."""
    out = []
    for i, s in enumerate((s for p in d.get("teile") or [] for s in p.get("stuecke") or [] if "bild" in s), 1):
        for k in s.get("klang", []):
            if not isinstance(k, list) or not k or k[0] not in KLANG or any(type(x) not in (int, float) or not 0 <= x <= 20 for x in k[1:]) or len(k) > 4:
                out.append(f"Szene {i:02d}: klang ist [name, sekunde, lautstärke, dauer], Namen: {', '.join(KLANG)}")
    return out


# ---------------------------------------------------------------- Bild und Film

def node(ordner, plan, ziel, breite, was):
    return subprocess.Popen(["node", str(HIER / "render.cjs"), str(ordner), str(plan), str(ziel), str(breite), was], stderr=subprocess.PIPE, text=True)


def warte(ps):
    for p in ps:
        text = p.communicate()[1]
        if p.returncode:
            for x in ps:
                x.poll() is None and x.kill()
            raise ValueError("Zeichnen ging nicht: " + (text.strip() or f"Chromium brach ab ({p.returncode})"))


def probe(ordner, d, plan, stimmen, ziel, zeiten=None):
    """Kontrollblatt ohne Film: je Szene ein Bild früh und eines spät (oder zu den Zeiten in Sekunden)."""
    zeiten = zeiten or [round(s["t"] + (s["bis"] - s["t"]) * a, 2) for s in plan["szenen"] for a in (.3, .85)]
    with tempfile.TemporaryDirectory() as t:
        t = Path(t)
        (t / "plan.json").write_text(json.dumps(plan_js(plan, d, stimmspur(plan, stimmen))))
        warte([node(ordner, t / "plan.json", t, 540, ",".join(map(str, zeiten)))])
        kacheln(sorted(t.glob("still_*.jpg")), ziel, 8)


def rendere(ordner, d, plan, stimmen, ziel, teile=4):
    """Ganzer Film nach ziel (mp4). Gibt je Szene ein Bild fürs Kontrollblatt zurück. Rund 3 Minuten Rechenzeit für 45 Sekunden."""
    spur = stimmspur(plan, stimmen)
    t = Path(tempfile.mkdtemp(prefix="papier_"))
    try:
        pj = plan_js(plan, d, spur)
        (t / "plan.json").write_text(json.dumps(pj))
        y = ton(plan, d, spur)
        with wave.open(str(t / "ton.wav"), "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype("<i2").tobytes())
        warte([node(ordner, t / "plan.json", t, 1080, f"voll:{i}:{teile}") for i in range(teile)])
        rate = int(min(5000, MB * 8000 / plan["lang"] - 192))
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", str(t / "%05d.jpg"), "-i", str(t / "ton.wav"), "-af", "loudnorm=I=-14.5:TP=-1.5", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-maxrate", f"{rate}k", "-bufsize", f"{2 * rate}k",
                        "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-ac", "2", "-t", f"{plan['lang']:.4f}", "-movflags", "+faststart", str(ziel)], check=True)
        bilder = [str(t / f"{round((s['t'] + (s['bis'] - s['t']) * .6) * FPS):05d}.jpg") for s in plan["szenen"]]
        from PIL import Image
        return [np.asarray(Image.open(b).convert("RGB")) for b in bilder]
    finally:
        shutil.rmtree(t, ignore_errors=True)
