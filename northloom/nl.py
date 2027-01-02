#!/usr/bin/env python3
"""Northloom: alles Mechanische der YouTube-Serie als Code (statt als Claude-Arbeit).

Claude schreibt nur noch das Skript, ruft ElevenLabs/Windsor auf und schaut Bilder an.
Ablauf und Befehle: northloom/longform/ABLAUF_KURZ.md. Nur Standardbibliothek + ffmpeg, git, gh.
Exit-Code 0 = gut, 1 = Fehler (Text sagt was), 3 = heute keine Folge.
"""
import argparse, base64, datetime as dt, hashlib, importlib.util, json, math, os, re, shutil, subprocess, sys, tempfile, time
from difflib import SequenceMatcher
from pathlib import Path
from zoneinfo import ZoneInfo

sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path(__file__).resolve().parent / "longform")]
import abend as ab
import schnitt as sn

ROOT = Path(os.environ.get("NL_ROOT") or Path(__file__).resolve().parent.parent)
LONG = ROOT / "northloom/longform"
PLAN = LONG / "plan_year1.json"
EINST = LONG / "einstellungen.json"             # aus dem 3D-Büro: Freigabe, Uhrzeit, Vorproduktion; fehlt sie, gilt der Standard
TZ = ZoneInfo("Europe/Zurich")
REPO = "facelessvoiceover/Short-Videos"
KONTO, PLAYLIST = "174106", "PLRX3wy7r1Acc"
STIMMEN = {"narr": "tmYF5Z1Yc5mCe9XaxNwf", "vers": "Ww469mKooWKdMb51iYZD"}
STIL = ("Classical oil painting in the style of a 19th-century Bible illustration, rich painterly brushwork, "
        "visible canvas texture, warm golden light, deep earthy colours, reverent peaceful mood. People are modestly "
        "dressed in simple long robes, with clearly visible kind faces. No nudity. No text, no letters, no frame, "
        "wide 16:9 landscape composition.")
CR_SEK = 7.5                                    # Stimmen pro Sekunde, gemessen 21.12.2026 mit Rabatt; nur noch im Short, bis C13 gemessen ist
CR_ZEICHEN, CR_FOLGE = 1.0, 10200              # Preisabfrage 1.1.2027: Stimmen 1 Credit pro Zeichen (Rabatt weg); Folge mit vielen Gemälden, Besitzer 2.1.2027
CR_QUAL = {"medium": 63, "high": 190}           # Besitzer 21.12.2026: medium ist Standard, high nur für wichtige, detailreiche Szenen
BUDGET = {"folge": 11000, "reserve": 10000}        # Besitzer 22.12.2026; 0 = aus. Gleicher Startwert in buero/konto.js
MAX_HIGH = 4                                    # mehr als so viele high-Bilder pro Folge: Warnung
CR_CLIP = {"720p": 50, "1080p": 100}             # OpenArt Vivix W1, 10 s. Besitzer 29.12.2026: 720p ist Standard, 1080p nur für komplexe Szenen
CLIP_BUDGET, MAX_1080 = 1350, 3                 # OpenArt-Credits pro Folge samt Wiederholungen (besprochen: 15'600 bis 18'000 für 13 bis 15 Folgen)
SHORT_BUDGET = 1000                             # ElevenLabs-Credits pro Short samt Wiederholungen (Besitzer 1.1.2027, vorher 700; Stimmen-Rabatt von 50 % ist weg)
CLIP_MIN = 9.0                                  # so viele Sekunden muss das gemalte Bild zu sehen sein, sonst lohnt sich kein Clip
CLIP_REGELN = ("A classical oil painting comes gently alive, keeping its visible brushstrokes, canvas texture and warm colours the whole time. Static locked camera, no zoom, no cut. "
               "Every person keeps the same size and place and stays fully in frame; faces stay the same, mouths stay closed. Buildings, mountains and rocks stay perfectly still. Nothing new appears, no text. Quiet, reverent mood.")
# Viele Gemälde pro Szene, bewegt wie im Short, im Ölstil (Besitzer 2.1.2027: «Ja, ab Folge 10»)
AB_BEWEGT, CR_CLIP_SEK, CLIP_KURZ, CLIP_LANG, MAL_MIN = "2027-01-06", 5, 5, 15, 5.0      # Sendetag Folge 10; Vivix 720p kostet 5 Credits pro Sekunde, 5 bis 15 s; so lange braucht das Malen
STIL_BEWEGT = ("Classical oil painting in the style of a 19th-century Bible illustration, rich painterly brushwork, visible canvas texture, warm golden light, deep earthy colours. "
               "People are modestly dressed in simple long robes. No nudity. No text, no letters, no signature, no frame, wide 16:9 landscape composition.")
BEWEGT = ("A moving classical oil painting, visible brushstrokes, canvas texture and warm colours stay exactly like the start image, never photorealistic, no 3D. Immediate motion from the first frame: {} "
          "One continuous shot, no cut. Hands keep exactly five fingers each, faces stay the same, whoever is turned away stays turned away. No new people, no figure or face in the sky, no text.")
WOERTER_SEK = 2.2                               # 130 Wörter = ca. 60 s
KARTE, SZENE_EXTRA = 9.0, 0.7 + 1.2 + 1.5       # Sekunden, YOUTUBE_AUTOMATION.md Abschnitt 8
MAX_SEK, MIN_SEK = 720, 480
MAX_MB = 100
# Spalten plan_year1.json
NR, DATUM, TAG, TYP, TITEL, STELLE, BOTSCHAFT, CREDITS, STATUS = range(9)


class Fehler(Exception):
    pass


def jetzt():
    fix = os.environ.get("NL_JETZT")            # nur für Tests
    return dt.datetime.fromisoformat(fix).replace(tzinfo=TZ) if fix else dt.datetime.now(TZ)


def lies(p):
    return json.loads(Path(p).read_text(encoding="utf-8"))


def schreib(p, daten):
    p = Path(p)
    tmp = p.with_name(p.name + ".tmp")
    tmp.write_text(json.dumps(daten, ensure_ascii=False, indent=1), encoding="utf-8")
    tmp.replace(p)


def lauf(cmd, cwd=None):
    r = subprocess.run([str(c) for c in cmd], cwd=cwd, capture_output=True, text=True)
    if r.returncode:
        raise Fehler(f"{' '.join(map(str, cmd[:4]))} …: {(r.stderr or r.stdout).strip()[-600:]}")
    return r


def zeige(**k):
    print(json.dumps(k, ensure_ascii=False, separators=(",", ":")))


# ---------------------------------------------------------------- Plan

def plan():
    return [z for z in lies(PLAN) if isinstance(z, list) and len(z) > STATUS
            and re.fullmatch(r"\d{4}-\d\d-\d\d", str(z[DATUM]))]


def nummer(z):
    m = re.search(r"\d+", str(z[NR]))
    if not m:
        raise Fehler(f"Keine Folgennummer in Planzeile {z[:5]}")
    return int(m.group())


def spezial(z):
    return "spezial" in f"{z[TYP]} {z[NR]}".lower()


def kennung(z):
    return f"J1{'S' if spezial(z) else 'F'}{nummer(z):02d}"


def zeile(kenn):
    for z in plan():
        if kennung(z) == kenn:
            return z
    raise Fehler(f"{kenn} steht nicht in plan_year1.json")


def einstellungen():
    return {"freigabe": "auto", "stopp": [], "folgen": {}, "auftraege": [], "budget": dict(BUDGET), **(lies(EINST) if EINST.exists() else {})}


def termin(z, e=None):
    """(Veröffentlichung, Produktionstag). Vor 14:00 mindestens ein Tag Vorlauf: die Serie startet erst am Vormittag."""
    x = (e or einstellungen())["folgen"].get(kennung(z), {})
    zeit = x.get("uhrzeit", "16:00")
    t = dt.datetime.fromisoformat(f"{z[DATUM]}T{zeit}").replace(tzinfo=TZ)
    return t, t.date() - dt.timedelta(days=max(x.get("vorlauf", 0), 1 if zeit < "14:00" else 0))


def gestrichen(z):
    return str(z[STATUS]).startswith("gestrichen")


def nachbarn(z):
    zz = sorted((x for x in plan() if not gestrichen(x)), key=lambda x: x[DATUM])
    i = [kennung(x) for x in zz].index(kennung(z))
    vor = next((x for x in reversed(zz[:i]) if "http" in str(x[STATUS]) and "wartet auf Freigabe" not in x[STATUS]), None)     # nie auf ein privates Video verweisen
    return vor, (zz[i + 1] if i + 1 < len(zz) else None)


def url(z):
    m = re.search(r"https?://\S+", str(z[STATUS])) if z else None
    return m.group() if m else None


def titel(z):
    return re.sub(r"^Spezial:\s*", "", z[TITEL])


def stelle(z):
    """Bibelstelle ohne «(Hintergrund)»; leer, wenn die Spezialfolge keine feste Stelle hat."""
    t = re.sub(r"\s*\(?Hintergrund\)?\s*$", "", z[STELLE])
    return t if re.search(r"\d", t) else ""


def label(z):
    return f"{'Spezialfolge' if spezial(z) else 'Folge'} {nummer(z)}"


def haengt_ab(seit):
    """Ab wann ein Lauf als tot gilt: 110 Minuten, über den Wechsel des Tageslimits hinweg länger (er wartet dann auf den Upload)."""
    return seit + dt.timedelta(minutes=230 if tageswechsel(seit) - seit < dt.timedelta(minutes=230) else 110)


def short_offen(ausser):
    """Folgen, deren neuer Short bezahlt, aber nie fertig gebaut wurde (Lauf abgebrochen)."""
    art = lambda o: lies(o / "short.json").get("art") if (o / "short.json").exists() else None
    return [p.parent.name for p in sorted(LONG.glob("J1*/hook_gen.json")) if p.parent.name != ausser and lies(p).get("jobs") and art(p.parent) != "hook"]


def heute(a):
    tag = jetzt().date().isoformat()
    offen = [z for z in plan() if z[STATUS] == "geplant"]
    e = einstellungen()
    if a.weiter:                                # Klick «Weiter» im Büro
        z, s = zeile(a.weiter), stand(a.weiter)
        haengt = s.get("weiter_ab") and s.get("seit") and jetzt() > haengt_ab(dt.datetime.fromisoformat(s["seit"]))
        if z[STATUS] != "geplant" or not (s.get("wartet") or haengt):
            raise Fehler(f"{a.weiter} wartet auf nichts" + (f", der letzte Lauf darf noch bis {haengt_ab(dt.datetime.fromisoformat(s['seit'])):%H:%M} arbeiten" if z[STATUS] == "geplant" and s.get("weiter_ab") and s.get("seit") else "") + ". Nicht nochmals produzieren.")
        heutige = [z]
        if a.neu and (s.get("wartet") or s["weiter_ab"]) not in ("skript", "budget", "skript neu"):
            raise Fehler("Skript neu geht nur, solange noch keine Stimme bezahlt ist.")
        if s.get("wartet"):
            s = {"frei": sorted({*s.get("frei", []), s["wartet"]} - ({"skript", "budget"} if a.neu else set())), "weiter_ab": "skript neu" if a.neu else s["wartet"]}
        schreib(LONG / a.weiter / "stand.json", {**s, "seit": jetzt().isoformat(timespec="minutes")})      # hängt der Lauf, darf der Besitzer später nochmals starten
    else:
        heutige = sorted((z for z in offen if termin(z, e)[1].isoformat() == tag and not stand(kennung(z)).get("wartet")), key=lambda z: not spezial(z))
    if not heutige:
        print("KEINE FOLGE")
        return 3
    z = heutige[0]
    vor, nach = nachbarn(z)
    rest = sum(x[DATUM] > tag and not spezial(x) for x in offen)
    begonnen = LONG / kennung(z) / "gen.json"
    fertig, lief = not a.weiter and (LONG / kennung(z) / f"{kennung(z)}.mp4").exists(), (LONG / kennung(z) / "upload.json").exists()
    gesehen = fertig and (LONG / kennung(z) / "sicht.json").exists() and lies(LONG / kennung(z) / "sicht.json").get("mp4") == abdruck(LONG / kennung(z) / f"{kennung(z)}.mp4")
    frage = f"Zuerst mit get_data prüfen, ob «{label(z)}» schon auf YouTube ist. Ja: nichts hochladen, nur Schritt 11 mit dieser Video-ID."
    (LONG / kennung(z)).mkdir(exist_ok=True)
    zeige(folge=kennung(z), label=label(z), titel=titel(z), stelle=stelle(z) or "frei: Stellen in meta.json «stellen» angeben", botschaft=z[BOTSCHAFT],
          plan_credits=z[CREDITS], mindest_credits=max(7000, int(z[CREDITS]) + 500),
          vorher=vor and [label(vor), titel(vor)], naechste=nach and [titel(nach), stelle(nach)],
          plan_verlaengern=rest < 6, **({"termin": termin(z, e)[0].isoformat(), "freigabe": e["freigabe"]} if e["freigabe"] != "auto" or kennung(z) in e["folgen"] else {}),
          **({"angefangen": "Aufträge stehen schon im Repo: new_scenes.json und meta.json nicht ändern, weiter mit Schritt 5"} if not (fertig or lief) and begonnen.exists() and lies(begonnen).get("jobs") else {}),
          **({"upload_lief_schon": f"Nichts neu erzeugen. {frage} Nein: Schritt 9, dann Schritt 10 mit --fehlt"} if lief else {"video_liegt_schon_im_repo": f"Nichts neu erzeugen. {frage} Nein: weiter mit `nl pruefen` (Schritt 7)" + (", Schritt 8 ist schon gemacht" if gesehen else "")} if fertig else {}),
          **({"wunsch": e["folgen"][kennung(z)]["wunsch"]} if e["folgen"].get(kennung(z), {}).get("wunsch") else {}),
          **({"short_offen": k} if (k := short_offen(kennung(z))) else {}),
          **({"weiter_ab": stand(a.weiter)["weiter_ab"]} if a.weiter and not lief else {}))


def credits(a):
    links = a.limit - a.verbraucht
    reset = dt.datetime.fromtimestamp(a.reset_unix, TZ).date()
    tag = jetzt().date().isoformat()
    offen = [z for z in plan() if z[STATUS] == "geplant" and tag <= z[DATUM] <= reset.isoformat()]
    kosten = sum(int(z[CREDITS]) for z in offen)
    danach = links - kosten
    f = lambda n: f"{n:,}".replace(",", "'")
    ende = (f"Danach blieben {f(danach)} Credits (≈ {danach // CR_FOLGE} Folgen)." if danach >= 0 else
            f"Es fehlen {f(-danach)} Credits (≈ {math.ceil(-danach / CR_FOLGE)} Folgen nicht gedeckt).")
    zeile = (f"ElevenLabs: {f(links)} Credits übrig = {max(links, 0) // CR_FOLGE} Folgen möglich. Bis Erneuerung "
             f"({reset:%d.%m.%Y}) geplant: {len(offen)} Folgen ({f(kosten)} Credits). {ende}")
    if a.openart is not None:  # OpenArt-Credits laut openart_account_get, Animation höchstens CLIP_BUDGET pro Folge
        zeile += f" OpenArt: {f(a.openart)} Credits übrig = {max(a.openart, 0) // CLIP_BUDGET} Folgen animierbar (höchstens {f(CLIP_BUDGET)} pro Folge)."
    print(zeile)


# ---------------------------------------------------------------- Anhalten und weitermachen (Schalter im 3D-Büro)

SCHRITTE = ("skript", "bilder", "schnitt")


def budget_grund(gesamt, offen, rest, b):
    """Leer oder der Grund, warum die Folge vor dem ersten bezahlten Aufruf stoppt. buero/budget_beispiele.json prüft auch buero/konto.js."""
    f = lambda n: f"{n:,}".replace(",", "'")
    if b["folge"] and gesamt > b["folge"]:
        return f"Die Folge kostet rund {f(gesamt)} Credits, deine Grenze pro Folge ist {f(b['folge'])}."
    if b["reserve"] and offen and rest - offen < b["reserve"]:
        return f"Danach blieben {f(rest - offen)} Credits, deine Reserve ist {f(b['reserve'])}."
    return ""


def stand(folge):
    p = LONG / folge / "stand.json"
    return lies(p) if p.exists() else {}


def halt(a):
    """Nach einem Schritt: WEITER, oder HALT, wenn der Besitzer diesen Schritt zuerst sehen will."""
    s = stand(a.folge)
    if a.schritt == "budget" and not s.get("budget"):
        raise Fehler("Die Budgetgrenze ist nicht erreicht.")
    if a.schritt != "budget" and a.schritt not in einstellungen()["stopp"] or a.schritt in s.get("frei", []):
        print("WEITER")
        return
    material_speichern(a.folge)
    schreib(LONG / a.folge / "stand.json", {**{k: v for k, v in s.items() if k in ("frei", *(["budget"] if a.schritt == "budget" else []))}, "wartet": a.schritt, "zeit": jetzt().isoformat(timespec="minutes")})
    paket(a)
    zeige(halt=a.schritt, danach=[f'nl repo "{a.folge}: wartet nach {a.schritt}" --folge {a.folge}' + ("" if a.schritt == "schnitt" else " --teil"), *PAKET_SCHRITTE(a.folge, a.schritt, s.get("budget", "") if a.schritt == "budget" else ""), "Lauf beenden, Push: wartet im Büro auf dich"])


def PAKET_SCHRITTE(folge, was, grund=""):
    return [f"Werkzeug Artifact, genau ein Aufruf: action \"publish\", asset true, file_path = voller Pfad von northloom/longform/{folge}/paket.json, url = Adresse des Büros (steht in der Aufgabe) → Asset-ID",
            f'ArtifactData set collection "pakete" doc_id "{folge}": {{"asset":"<Asset-ID>","sha":"<sha aus nl repo>","stand":"{was}",{f'"grund":"{grund}",' if grund else ""}"zeit":"<UTC>"}}',
            f"nl bericht {folge} → den gezeigten ArtifactData-Aufruf einmal ausführen"]


# ---------------------------------------------------------------- Bibel + Skript

def bereinige(t):
    t = t.replace("ß", "ss").replace("ẞ", "SS")
    for falsch, richtig in (("uns blies", "und blies"), ("achthundertundfünzig", "achthundertundfünfzehn"), ("fünfundfünzig", "fünfundfünfzig"), ("um um", "um"), ("denn der wie Mensch", "denn wie der Mensch")):
        t = re.sub(rf"\b{falsch}\b", richtig, t)      # bekannte Tippfehler der Quelle
    return t


def luther(kenn):
    """Folgen 1 bis 8 und Spezialfolge 1 zitieren Luther 1912, alle anderen die Menge-Bibel 1939 (Besitzer 30.12.2026)."""
    return bool(re.fullmatch(r"J1(F0[1-8]|S01)", basis(kenn)))


def uebersetzung(kenn):
    return "Berean Standard Bible (public domain)" if englisch(kenn) else "Lutherbibel 1912" if luther(kenn) else "Menge-Bibel (1939)"


# ---------------------------------------------------------------- Folge auf Englisch (Besitzer 30.12.2026, Folge 9)
# meta.json: "sprache":"en", "titel_en", "naechste_en" (Titel der nächsten Folge), "stimmen":{"narr","vers"}. Im Skript bleiben « » die Zeichen für Bibelworte.
BUCH_EN = {"1. Mose": "Genesis"}                # nur Bücher, die in bible/bsb.json stehen


# Zusätzlicher Short aus dem Büro (Besitzer 31.12.2026): «J1F03-en» oder «J1F03-de», Dateien in J1F03/en/ oder J1F03/de/. Im Papier-Stil (papier.py, Besitzer 2.1.2027) «J1F03-en-papier» und «J1F03-de-papier». Der bisherige Short der Folge bleibt unberührt.
STIMMEN_EN = {"narr": "JBFqnCBsd6RMkjVDRZzb", "vers": "tmYF5Z1Yc5mCe9XaxNwf"}      # George erzählt, Toni liest die Verse


def basis(kenn):
    return re.sub(r"-(en|de)(-papier)?$", "", kenn or "")


def papierstil(kenn):
    """Short aus flachen Figuren statt gemaltem Zeichentrick: 0 OpenArt-Credits."""
    return (kenn or "").endswith("-papier")


def ort(kenn):
    """Ordner einer Folge oder eines zusätzlichen Shorts."""
    return LONG / basis(kenn) / kenn[len(basis(kenn)) + 1:]


def meta_von(kenn):
    if kenn and basis(kenn) != kenn:
        return {"sprache": "en", "stimmen": STIMMEN_EN} if kenn[len(basis(kenn)):].startswith("-en") else {"sprache": "de"}
    p = LONG / (kenn or "-") / "meta.json"
    return lies(p) if p.exists() else {}


def englisch(kenn):
    return meta_von(kenn).get("sprache") == "en"


def stelle_en(t):
    """«1. Mose 6,5–7» -> «Genesis 6:5–7»"""
    for de, en in BUCH_EN.items():
        t = t.replace(de, en)
    return re.sub(r"(\d),(\d)", r"\1:\2", t)


def anzeige(z):
    """(Folge, Titel, Stelle), wie die Zuschauer sie sehen."""
    k = kennung(z)
    if not englisch(k):
        return label(z), titel(z), stelle(z)
    if not meta_von(k).get("titel_en"):
        raise Fehler(f"{k}/meta.json: titel_en fehlt")
    return f"{'Special' if spezial(z) else 'Episode'} {nummer(z)}", meta_von(k)["titel_en"], stelle_en(stelle(z))


def stimme(kenn, wer):
    return meta_von(kenn).get("stimmen", {}).get(wer) or STIMMEN[wer]


def sprechtext(kenn, t):
    return t.replace("«", "“").replace("»", "”") if englisch(kenn) else t


def thumb_args(z, name, spiegeln):
    la, _, st = anzeige(z)
    en = englisch(kennung(z))
    return [la, name, " – ".join(filter(None, [st, "simply explained" if en else "einfach erklärt"])), *(["mirror"] if spiegeln else []), *(["--serie=THE STORY OF JESUS"] if en else [])]


def bibel(stelle, kenn=None):
    """Text in der Übersetzung der Folge «kenn»; ohne Kennung die aktuelle."""
    out = lauf([sys.executable, ROOT / "northloom/bible/bible.py", *(["--bsb"] if englisch(kenn) else ["--luther"] if luther(kenn) else []), stelle]).stdout
    return bereinige(out).strip()


def woerter(t):
    return re.findall(r"[^\W\d_]+", bereinige(t).casefold())


def quelle(stelle, kenn=None):
    """Bibelwörter ohne Stellenangabe/Versnummer am Zeilenanfang."""
    kopf = r"^\s*(?:\d\.?\s*)?[A-ZÄÖÜ][a-zäöü]+\.?\s+\d+[,:]\s*\d+(?:\s*[-–]\s*\d+)?\s*[:.)]?\s*"
    return woerter("\n".join(re.sub(kopf, "", l) for l in bibel(stelle, kenn).splitlines()))


def enthaelt(gross, klein):
    n = len(klein)
    return n > 0 and any(gross[i:i + n] == klein for i in range(len(gross) - n + 1))


def ohne_tags(t):
    return re.sub(r"\[[^\]]*\]", " ", t)


def vers(a):
    t = bibel(a.stelle, a.folge)
    print(t)
    print(f"[{len(quelle(a.stelle, a.folge))} Bibelwörter]", file=sys.stderr)


def szenen(ordner):
    s = lies(ordner / "new_scenes.json")
    return [(k, s[k]) for k in sorted(s)]


def abdruck(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def skript_abdruck(o):
    """Erkennt Änderungen an bezahlten Teilen. «bewegung» zählt nicht: sie darf nach dem Kauf der Bilder noch ruhiger werden."""
    sz = lies(o / "new_scenes.json")
    if not any(ist_bewegt(s) for s in sz.values()):
        return abdruck(o / "new_scenes.json")
    ohne = lambda x: {a: b for a, b in x.items() if a not in ("bewegung", "bilder")}
    return hashlib.sha256(json.dumps({k: [ohne(s), [ohne(x) for x in s.get("bilder", [])]] for k, s in sz.items()}, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def umgebung():
    """Vor dem Geldausgeben prüfen, ob dieser Container überhaupt rendern kann."""
    f = [f"Programm fehlt: {x}" for x in ("ffmpeg", "ffprobe", "git", "gh") if not shutil.which(x)]
    if any(importlib.util.find_spec(m) is None for m in ("cv2", "skimage", "PIL", "numpy")):
        f.append("zuerst: pip install --break-system-packages opencv-python-headless scikit-image pillow numpy")
    if (ROOT / ".git").exists():        # ohne Schreibzugriff wäre die bezahlte Folge nicht hochladbar
        for was, cmd in (("git push", ["git", "-C", str(ROOT), "push", "--dry-run", "origin", "HEAD:refs/heads/claude/nl-probe"]),
                         ("gh api", ["gh", "api", f"repos/{REPO}"])):
            r = subprocess.run(cmd, capture_output=True, text=True)
            if r.returncode:
                f.append(f"kein GitHub-Zugriff ({was}): {r.stderr.strip()[-200:]}. Nichts erzeugen, Besitzer melden.")
        if subprocess.run(["curl", "-sI", "-m", "20", "--retry", "2", "-o", "/dev/null", "https://storage.googleapis.com"]).returncode:
            f.append("storage.googleapis.com ist gesperrt: Bilder und Stimmen liessen sich nicht laden. Nichts erzeugen, Besitzer melden.")
    return f


def ist_bewegt(s):
    return "bilder" in s or "bewegung" in s


def bildfolge(k, s):
    """Gemälde einer Szene: [(Kennung, Angaben)]. «03» ist das erste, weitere heissen 03b, 03c … (03v ist das Bild hinter dem Vers)."""
    return [(k, s), *((k + b, x) for b, x in zip("bcdefghijklmnopqrstuwxyz", s.get("bilder", [])))]


def figuren(t, kenn):
    """{NOAH} -> Beschreibung aus meta.json «figuren»: jedes Bild nennt dieselbe Figur wortgleich, nur so bleibt sie gleich."""
    f = meta_von(kenn).get("figuren", {})
    return re.sub(r"\{(\w+)\}", lambda m: f.get(m[1], m[0]), t)


def einsaetze(k, s):
    """[(Kennung, Teil, Wort)]: wo jedes weitere Gemälde beginnt («ab» = wörtlicher Anfang im Text des Erzählers, der Reihe nach)."""
    teile, aus, wo = [woerter(ohne_tags(p["vo"])) for p in s["parts"]], [], (0, 0)
    for q, x in bildfolge(k, s)[1:]:
        ab = woerter(x.get("ab") or "")
        t = next(((i, j) for i, p in enumerate(s["parts"]) if p["voice"] == "narr" and i >= wo[0]
                  for j in range(wo[1] if i == wo[0] else 0, len(teile[i]) - len(ab) + 1) if ab and teile[i][j:j + len(ab)] == ab), None)
        if not t:
            raise Fehler(f"{q}: «ab» steht nach dem vorigen Bild nicht beim Erzähler: «{x.get('ab')}»")
        aus.append((q, *t))
        wo = (t[0], t[1] + 1)
    return aus


def geschaetzte_laengen(k, s):
    """[(Kennung, Sekunden)], grob aus der Wortzahl; Verse zählen nicht, dort steht das verblasste Bild."""
    e = [(k, 0, 0), *einsaetze(k, s)]
    n = [len(woerter(ohne_tags(p["vo"]))) if p["voice"] == "narr" else 0 for p in s["parts"]]
    vor = [sum(n[:i]) + j for _, i, j in e] + [sum(n)]
    return [(q, (b - a) / WOERTER_SEK + (1.9 if i == len(e) - 1 else 0)) for i, ((q, *_), a, b) in enumerate(zip(e, vor, vor[1:]))]


def clip_sekunden(x):
    """Bezahlte Länge: ganze Sekunden, 5 bis 15. Bis 0.25 s steht am Ende das letzte Bild, das sieht niemand."""
    return min(CLIP_LANG, max(CLIP_KURZ, math.ceil(x - 0.25)))


def pruefe_bilder(z, sz):
    """Folgen mit vielen bewegten Gemälden: (Fehler, Warnungen, geschätzte OpenArt-Credits)."""
    f, w, kenn = [], [], kennung(z)
    if not any(ist_bewegt(s) for _, s in sz):
        if z[DATUM] >= AB_BEWEGT and not spezial(z):
            f.append("ab Folge 10 braucht jede Folge mehrere bewegte Gemälde pro Szene («bilder», ABLAUF_KURZ.md)")
        return f, w, 0
    cr, sek, alles = 0, 0.0, 0.0
    for k, s in sz:
        if not s.get("img") or not s.get("parts"):
            continue
        if len(s.get("bilder", [])) > 9:
            f.append(f"{k}: höchstens 9 weitere Bilder")
            continue
        for q, x in bildfolge(k, s):
            if not isinstance(x.get("img"), str) or len(x["img"]) < 20:
                f.append(f"{q}: img fehlt oder ist zu kurz")
            elif offen := re.findall(r"\{\w*\}", figuren(x["img"] + str(x.get("bewegung", "")), kenn)):
                f.append(f"{q}: {offen[0]} fehlt in meta.json «figuren»")
            if "bewegung" in x and (not isinstance(x["bewegung"], str) or not 20 <= len(x["bewegung"]) <= 900):
                f.append(f"{q}: «bewegung» mit 20 bis 900 Zeichen nötig (englisch)")
        if offen := re.findall(r"\{\w*\}", figuren(str(s.get("vers_img", "")), kenn)):
            f.append(f"{k}v: {offen[0]} fehlt in meta.json «figuren»")
        try:
            li = geschaetzte_laengen(k, s)
        except Fehler as e:
            f.append(str(e))
            continue
        d = dict(bildfolge(k, s))
        if len(li) > 1 and s["parts"][0]["voice"] == "narr" and li[0][1] < 1.5 and einsaetze(k, s)[0][1] == 0:
            f.append(f"{k}: das erste «ab» steht am Anfang der Szene, das Bild der Szene wäre nicht zu sehen. Diesen Anfang zeigt «img» der Szene, «bilder» beginnen später")
        for q, n in li:
            alles += n
            if "bewegung" in d[q]:
                if n > CLIP_LANG - 1:
                    f.append(f"{q}: geschätzt {n:.0f} s, höchstens {CLIP_LANG - 1}: ein weiteres Bild einfügen")
                elif q != k and n < 2:
                    w.append(f"{q}: nur {n:.1f} s zu sehen, bezahlt werden mindestens 5")
                if n > 0:
                    cr, sek = cr + clip_sekunden(n) * CR_CLIP_SEK, sek + n
            elif q == k and len(li) > 1 and 0 < n < MAL_MIN:
                f.append(f"{k}: das erste Bild ist nur {n:.1f} s zu sehen, das reicht nicht zum Malen. Zweites Bild später beginnen oder der Szene eine «bewegung» geben")
    if cr > CLIP_BUDGET:
        f.append(f"Animation geschätzt {cr} OpenArt-Credits, erlaubt sind {CLIP_BUDGET} pro Folge: einzelnen Bildern die «bewegung» nehmen")
    elif cr > CLIP_BUDGET - 75:
        w.append(f"Animation geschätzt {cr} von {CLIP_BUDGET} OpenArt-Credits: kein Platz für eine Wiederholung")
    if alles and not 0.55 <= sek / alles:
        (f if z[DATUM] >= AB_BEWEGT and not spezial(z) else w).append(f"nur {100 * sek / alles:.0f} % der Erklärung bewegt (Ziel rund zwei Drittel)")
    return f, w, cr


def pruefe_skript(z, sz):
    fehler, warn = [], []
    o = LONG / kennung(z)
    meta = lies(o / "meta.json") if (o / "meta.json").exists() else {}
    wo_steht = [stelle(z)] if stelle(z) else meta.get("stellen", []) if spezial(z) else []
    q, gelesen = [w for x in wo_steht for w in quelle(x, kennung(z)) + ["|"]], 0     # «|» trennt Stellen
    if not q:
        fehler.append("keine Bibelstelle: in meta.json «stellen» angeben")
    da = {k for k, _ in sz}                     # jetzt prüfen, nicht erst nach dem Rendern
    warn += [f"meta.json: {k} fehlt" for k in ("kurztext", "kapitel", "thumb_szene") if k not in meta]
    if meta.get("thumb_szene", "") and meta["thumb_szene"] not in da or set(meta.get("kapitel", {})) - da:
        fehler.append("meta.json: thumb_szene oder kapitel nennt eine Szene, die es nicht gibt (Schreibweise «03»)")
    t = yt_titel(z, meta)
    if len(t) > 100 or re.search(r"[ß@<>]", t):
        fehler.append(f"YouTube-Titel {len(t)} Zeichen (höchstens 100, ohne ß, @ und spitze Klammern): in meta.json «titel» setzen")
    if not re.search(rf"([Ff]olge|Episode|Special) {nummer(z)}\b", t):
        warn.append(f"YouTube-Titel ohne «{anzeige(z)[0]}»")
    wo_steht = "; ".join(wo_steht)
    alles = []
    for n, (k, s) in enumerate(sz):
        if not s.get("img") or not s.get("parts"):
            fehler.append(f"{k}: img oder parts fehlt")
            continue
        if qualitaet(s) not in CR_QUAL:
            fehler.append(f"{k}: qualitaet muss medium oder high sein")
        if "vers_img" in s and (not isinstance(s["vers_img"], str) or len(s["vers_img"]) < 10 or not any(p["voice"] == "vers" for p in s["parts"])):
            fehler.append(f"{k}: vers_img nur als Bildbeschreibung und nur in Szenen mit Bibelvers")
        for i, p in enumerate(s["parts"], 1):
            wo, vo = f"{k}/{i}", p["vo"]
            text = ohne_tags(vo)
            alles += woerter(text)
            zitate = re.findall(r"«([^»]*)»", text)
            if p["voice"] not in STIMMEN:
                fehler.append(f"{wo}: unbekannte Stimme {p['voice']}")
            if "ß" in vo:
                fehler.append(f"{wo}: ß statt ss")
            if "@" in vo:
                fehler.append(f"{wo}: @-Handle")
            if any(re.search(r"\d", c) for c in zitate) and p["voice"] == "vers":
                fehler.append(f"{wo}: Zahl im Vers als Wort schreiben, wie «nl vers» sie zeigt")     # Ziffern sieht der Wortvergleich nicht
            if p["voice"] == "vers":
                if not zitate:
                    fehler.append(f"{wo}: Vers ohne « »")
                if woerter(re.sub(r"«[^»]*»", " ", text)):
                    fehler.append(f"{wo}: Hans liest Text ausserhalb von « »")
            for c in zitate:
                w = woerter(c)
                if p["voice"] != "vers" and len(w) < 4:
                    continue                    # einzelne erklärte Wörter wie «bara»
                if enthaelt(q, w):
                    gelesen += len(w) if p["voice"] == "vers" else 0
                else:
                    (fehler if p["voice"] == "vers" else warn).append(
                        f"{wo}: nicht wortgleich in {wo_steht}: «{c[:70]}…»")
            if p["voice"] == "narr" and n < len(sz) - 1 and re.search(r"\b(du|dich|dir|deine?[mnrs]?)\b", re.sub(r"«[^»]*»", "", text), re.I):
                warn.append(f"{wo}: «du» statt Wir-Form")
    if q and not spezial(z) and gelesen < 0.95 * len(q):
        warn.append(f"nur {100 * gelesen // len(q)} % der Bibelstelle wörtlich gelesen")
    if sz and "gebet" not in (json.dumps(sz[-1][1], ensure_ascii=False)
                              + (json.dumps(sz[-2][1], ensure_ascii=False) if len(sz) > 1 else "")).lower() \
            and "amen" not in alles:
        warn.append("kein Gebet am Schluss gefunden")
    if not 8 <= len(sz) <= 18:
        warn.append(f"{len(sz)} Szenen (üblich 8–18)")
    hoch = sum(qualitaet(s) == "high" for _, s in sz)
    if hoch > MAX_HIGH:
        warn.append(f"{hoch} Bilder in high (üblich höchstens {MAX_HIGH}): nur wo nötig")
    f, w, _ = pruefe_bilder(z, sz)
    fehler, warn = fehler + f, warn + w
    sprech = len(alles) / WOERTER_SEK
    dauer = sprech + 2 * KARTE + SZENE_EXTRA * len(sz)
    if dauer > MAX_SEK:
        fehler.append(f"geschätzt {dauer / 60:.1f} Min, erlaubt sind 12: Erklärung kürzen")
    elif dauer < MIN_SEK:
        warn.append(f"geschätzt nur {dauer / 60:.1f} Min (Ziel 8–12)")
    return fehler, warn, len(alles), dauer, round(sum(c for k, s in sz for _, c in preise(k, s)))


def preise(k, s):
    """[(Auftrag, geschätzte ElevenLabs-Credits)] einer Szene."""
    return [*((f"{k}_{i}", len(p["vo"]) * CR_ZEICHEN) for i, p in enumerate(s.get("parts") or [], 1)),
            *((f"{q}_bild", CR_QUAL.get(qualitaet(x), 190)) for q, x in bildfolge(k, s)), *([(f"{k}v_bild", CR_QUAL["medium"])] if "vers_img" in s else [])]


def schaetzung(sz, g):
    """(ganze Folge, davon noch nicht beauftragt) in Credits: gemessen, wo ElevenLabs den Preis schon gemeldet hat."""
    gesamt = offen = 0
    for k, s in sz:
        for j, c in preise(k, s):
            v = g["jobs"].get(j)
            gesamt += v["credits"] + v.get("vorher", 0) if v and "credits" in v else c
            offen += 0 if v else c
    return round(gesamt), round(offen)


def skript(a):
    o, z = LONG / a.folge, zeile(a.folge)
    fehler, warn, n, dauer, kosten = pruefe_skript(z, szenen(o))
    noetig = max(7000, kosten + 500)
    if (o / "meta.json").exists() and len(lies(o / "meta.json").get("kapitel") or {}) < 3:
        fehler.append("meta.json: mindestens 3 Kapitel, sonst zeigt YouTube keine")
    if kosten > BUDGET["folge"] and any(ist_bewegt(s) for _, s in szenen(o)):
        fehler.append(f"geschätzt {kosten} ElevenLabs-Credits, freigegeben sind rund {CR_FOLGE}, höchstens {BUDGET['folge']}: Erklärung kürzen (1 Credit pro Zeichen) oder weniger Bilder (je 63)")
    fehler += umgebung()
    if a.rest < noetig:
        fehler.append(f"zu wenig Credits: {a.rest} übrig, {noetig} nötig")
    if not fehler:
        g = lies(o / "gen.json") if (o / "gen.json").exists() else {"jobs": {}}
        neu = skript_abdruck(o)
        if g["jobs"] and g.get("skript") != neu:
            raise Fehler("Skript nach dem Start der Generierung geändert. Bezahlte Teile passen evtl. nicht mehr.")
        s, b = stand(a.folge), einstellungen()["budget"]
        grund = "" if "budget" in s.get("frei", []) else budget_grund(*schaetzung(szenen(o), g), a.rest, b)
        if grund:                               # ohne «skript» in gen.json gibt «nl auftrag» nichts aus
            schreib(o / "stand.json", {**s, "budget": grund})
            zeige(ok=False, budget=grund, danach=f"Nichts erzeugen, Skript nicht kürzen: nl halt {a.folge} budget")
            return 1
        if "budget" in s:
            schreib(o / "stand.json", {k: v for k, v in s.items() if k != "budget"})
        schreib(o / "gen.json", {**g, "skript": neu, "plan": g.get("plan") or int(z[CREDITS]), "geschaetzt": g.get("geschaetzt") or kosten})
    oa = pruefe_bilder(z, szenen(o))[2]
    zeige(ok=not fehler, fehler=fehler, warnungen=warn, woerter=n, minuten=round(dauer / 60, 1), credits_geschaetzt=kosten, **({"gemaelde": sum(len(bildfolge(*x)) for x in szenen(o)), "openart_geschaetzt": oa} if oa else {}))
    return bool(fehler)


# ---------------------------------------------------------------- ElevenLabs-Aufträge mit Doppelkauf-Sperre

def qualitaet(s):
    return s.get("qualitaet", "medium")


def alle_jobs(sz, kenn, ersatz=False):
    for k, s in sz:
        for i, p in enumerate(s["parts"], 1):
            yield f"{k}_{i}", "creative_generate_speech", dict(prompt=sprechtext(kenn, p["vo"]), model_id="eleven_v4", voice_id=stimme(kenn, p["voice"]))
        for q, x in bildfolge(k, s):
            yield f"{q}_bild", "creative_generate_image", dict(prompt=f"{figuren(x['img'], kenn).rstrip('. ')}. {STIL_BEWEGT if ist_bewegt(s) else STIL}", model_id="gpt-image-2.5-sunburst",
                                                             model_parameters={"quality": "high" if ersatz else qualitaet(x), "aspect_ratio": "16:9", "resolution": "1K"})
        if "vers_img" in s:                     # eigenes Gemälde hinter dem Vers (Besitzer 29.12.2026: das verblasste Bild muss zum Vers passen)
            yield f"{k}v_bild", "creative_generate_image", dict(prompt=f"{figuren(s['vers_img'], kenn).rstrip('. ')}. {STIL}", model_id="gpt-image-2.5-sunburst",
                                                              model_parameters={"quality": "high" if ersatz else "medium", "aspect_ratio": "16:9", "resolution": "1K"})


def auftrag(a):
    """Gibt jeden Generierungsauftrag genau einmal aus."""
    o = LONG / a.folge
    g = lies(o / "gen.json") if (o / "gen.json").exists() else {}
    if g.get("skript") != skript_abdruck(o):
        raise Fehler("Zuerst «nl.py skript» bestehen (Skript ist neu oder geändert).")
    if g.setdefault("flow", a.flow) != a.flow:
        raise Fehler(f"Diese Folge gehört zu Flow {g['flow']}, nicht {a.flow}.")
    jobs = g["jobs"]
    if a.stimme_neu:
        alt = jobs.get(a.stimme_neu)
        if not alt or a.stimme_neu.endswith("_bild") or not alt["session"] or alt.get("da"):
            raise Fehler("Nur für eine Stimme, die beauftragt ist und laut Status fehlgeschlagen ist.")
        if alt.get("ersatz"):
            raise Fehler("Diese Stimme wurde schon einmal ersetzt (Regel: höchstens einmal).")
        jobs[a.stimme_neu] = {"session": None, "ersatz": True, "alt": alt["session"], "vorher": alt.get("credits", 0)}
        neue = [j for j in alle_jobs(szenen(o), o.name) if j[0] == a.stimme_neu]
    elif a.bild_neu:
        alt = jobs.get(f"{a.bild_neu}_bild")
        if not alt or not alt["session"]:
            raise Fehler("Dieses Bild wurde noch nicht erzeugt.")
        if alt.get("ersatz"):
            raise Fehler("Dieses Bild wurde schon einmal ersetzt (Regel: höchstens einmal).")
        jobs[f"{a.bild_neu}_bild"] = {"session": None, "ersatz": True, "alt": alt["session"], "vorher": alt.get("credits", 0)}
        neue = [j for j in alle_jobs(szenen(o), o.name, ersatz=True) if j[0] == f"{a.bild_neu}_bild"]     # Ersatz immer in high
    elif a.fehlt:                               # der Lauf starb zwischen Merken und Aufrufen: im Flow gibt es diese Aufträge nicht
        if schlecht := [k for k in a.fehlt if k not in jobs or jobs[k]["session"] or jobs[k].get("nochmal")]:
            raise Fehler(f"Nur für Aufträge ohne Session, und je höchstens einmal: {' '.join(schlecht)}")
        for k in a.fehlt:
            jobs[k]["nochmal"] = True
        neue = [j for er in (False, True) for j in alle_jobs(szenen(o), o.name, ersatz=er) if j[0] in a.fehlt and bool(jobs[j[0]].get("ersatz") and j[0].endswith("_bild")) == er]
    else:
        neue = [j for j in alle_jobs(szenen(o), o.name) if j[0] not in jobs and (not a.nur or j[0].endswith("_bild") == (a.nur == "bild"))][:a.anzahl]
        for k, *_ in neue:
            jobs[k] = {"session": None}
    schreib(o / "gen.json", g)                  # zuerst merken, dann ausgeben: nie doppelt bezahlen
    for k, werkzeug, args in neue:
        zeige(id=k, tool=werkzeug, args={"flow_id": a.flow, "generations_count": 1, **args})
    if neue:
        print(f'Vor dem ersten Aufruf merken (stirbt der Lauf, kauft der nächste nichts doppelt): nl repo "{a.folge}: Aufträge" --folge {a.folge} --teil')
    unklar = [k for k, v in jobs.items() if not v["session"] and k not in {n[0] for n in neue}]
    if unklar:
        print("UNKLAR (schon ausgegeben, keine Session gemeldet; im Flow nachsehen, NICHT neu aufrufen; nur was dort sicher fehlt: --fehlt NN_i …): " + " ".join(unklar))
    if not neue and not unklar and not a.nur:
        print("ALLE AUFTRÄGE ERTEILT")


def session(a):
    o = LONG / a.folge
    g = lies(o / "gen.json")
    for p in a.paare:
        k, _, s = p.partition("=")
        if k not in g["jobs"] or not s:
            raise Fehler(f"Unbekannter Auftrag: {p}")
        g["jobs"][k]["session"] = s
    schreib(o / "gen.json", g)
    fehlt = [k for k, v in g["jobs"].items() if not v["session"]]
    gesamt = len(list(alle_jobs(szenen(o), o.name)))
    print(f"{len(g['jobs']) - len(fehlt)}/{gesamt} Sessions gespeichert" + (f", offen: {' '.join(fehlt)}" if fehlt else ""))


def status(a):
    """Session-IDs in 20er-Gruppen für creative_get_flow_run_status, Sprache und Bilder getrennt."""
    g = lies(LONG / a.folge / "gen.json")
    for art, bild in (("mp3", False), ("png", True)):
        ks = sorted(k for k, v in g["jobs"].items() if k.endswith("_bild") == bild and v["session"])
        for i in range(0, len(ks), 20):
            zeige(art=art, ids=ks[i:i + 20], args=dict(flow_id=g["flow"], session_ids=[g["jobs"][k]["session"] for k in ks[i:i + 20]]))


def hole(link, ziel):
    for u in (link.get("download_url"), link.get("fallback_download_url")):
        if u and subprocess.run(["curl", "-sfL", "--retry", "2", "-o", str(ziel), u]).returncode == 0 and ziel.stat().st_size > 1000:
            return
    raise Fehler(f"Download fehlgeschlagen: {ziel.name}")


def laden(a):
    """Gespeicherte Status-Antworten → Ton, Bilder, Wortzeiten; danach Szenen schneiden. Kostet nichts, darf wiederholt werden."""
    o = LONG / a.folge
    g, sz = lies(o / "gen.json"), szenen(o)
    for d in "pia":
        (o / d).mkdir(exist_ok=True)
    wer, neu_da = {v["session"]: k for k, v in g["jobs"].items() if v["session"]}, set()
    for datei in a.status:
        d = lies(datei)
        d = d if "generation_links" in d else json.loads(d[0]["text"]) if isinstance(d, list) else d
        preis = {x["id"]: (x.get("price") or {}).get("credits", 0) for x in d.get("generations", [])}
        for link in d.get("generation_links", []):
            gid = link["generation_id"]
            k = next((v for s, v in wer.items() if f"/{s}/" in (link.get("download_url") or "") + (link.get("fallback_download_url") or "")), None)
            if not k:
                print(f"übersprungen (gehört nicht zu {a.folge}): {gid}")
                continue
            if k.endswith("_bild"):
                hole(link, o / f"i/{k[:-5]}.png")
            else:
                neu_da.add(k[:2])
                hole(link, o / f"p/{k}.mp3")
                schreib(o / f"p/{k}.json", {"media": [m for m in d.get("media", []) if m["generation_id"] == gid]})
            g["jobs"][k].update(da=True, credits=round(preis.get(gid, 0), 1))
    schreib(o / "gen.json", g)
    fertig = []
    for k, s in sz:
        teile = [f"{k}_{i}" for i in range(1, len(s["parts"]) + 1)]
        if all(g["jobs"].get(t, {}).get("da") for t in teile) and all((o / f"p/{t}.mp3").exists() for t in teile):
            lauf([sys.executable, LONG / "make_scene.py", f"a/{k}", *(f"p/{t}.mp3:p/{t}.json" for t in teile)], cwd=o)
            fertig.append(k)
    fehlt = [k for k, *_ in alle_jobs(sz, o.name) if not g["jobs"].get(k, {}).get("da")]
    print(f"{len(fertig)}/{len(sz)} Szenen geschnitten, bezahlt laut ElevenLabs: {verbraucht(g):.0f} Credits"
          + (f", es fehlen: {' '.join(fehlt)}" if fehlt else ""))
    return bool(fehlt)


def verbraucht(g):
    return sum(v.get("credits", 0) + v.get("vorher", 0) for v in g["jobs"].values())


# ---------------------------------------------------------------- Bauen

def datei(o, art, k):
    """Szenendatei aus dem Arbeitsordner, sonst aus dem gespeicherten Material."""
    p = o / {"mp3": f"a/{k}.mp3", "subs": f"a/{k}.subs.json", "bild": f"i/{k}.png", "woerter": f"a/{k}.woerter.json"}[art]
    return p if p.exists() else o / "material" / {"mp3": f"{k}.mp3", "subs": f"{k}.subs.json", "bild": f"{k}.jpg", "woerter": f"{k}.woerter.json"}[art]


def schnitt_anpassen(o):
    """Neu gesprochene Szene: ihr alter Schnitt passt nicht mehr, sie läuft wieder ganz. Wie passeAn in buero/schnitt.js."""
    if not (o / "schnitt.json").exists():
        return
    neu = {}
    for k, _ in szenen(o):
        a, b = o / f"a/{k}.mp3", o / f"material/{k}.mp3"
        if a.exists() and b.exists() and abs(dauer(a) - dauer(b)) > 0.02:
            neu[k] = round(dauer(a), 2)
    if neu:
        li = sn.passe_an(lies(o / "schnitt.json"), neu)
        schreib(o / "schnitt.json", li)
        print("Schnitt angepasst, neu gesprochen: " + " ".join(sorted(neu)))


def material_speichern(folge):
    """Bilder und Ton pro Szene behalten: ohne sie ist kein späterer Schnitt möglich."""
    o = LONG / folge
    schnitt_anpassen(o)
    (o / "material").mkdir(exist_ok=True)
    for k, s in szenen(o):
        for b in (*(q for q, _ in bildfolge(k, s)), f"{k}v"):
            if (o / f"i/{b}.png").exists():         # weitere Gemälde in Originalgrösse, spart Platz im Repo
                lauf(["ffmpeg", "-y", "-v", "error", "-i", f"i/{b}.png", *(["-vf", "scale=1920:1080:flags=lanczos"] if b[2:] in ("", "v") else []), "-q:v", "3", f"material/{b}.jpg"], cwd=o)
        if (o / f"a/{k}.woerter.json").exists():
            shutil.copy(o / f"a/{k}.woerter.json", o / f"material/{k}.woerter.json")
        if (o / f"a/{k}.mp3").exists():
            shutil.copy(o / f"a/{k}.mp3", o / f"material/{k}.mp3")
            shutil.copy(o / f"a/{k}.subs.json", o / f"material/{k}.subs.json")


def material(o, sz):
    return {k: {"dauer": round(dauer(datei(o, "mp3", k)), 2), "cues": lies(datei(o, "subs", k)), "vers": any(p["voice"] == "vers" for p in s["parts"])} for k, s in sz}


def versstelle(stellen, gesprochen, ab=0, kenn=None):
    """(«1. Mose 4,6–7», Ende) zu wörtlich gelesenen Versen. «ab»: gleiche Sätze (Stammbäume) gehören zur nächsten Stelle nach dem vorigen Vers."""
    alle, wo = [], []
    for s in stellen:
        for l in bibel(s, kenn).splitlines():
            m = re.match(r"\s*((?:\d\.?\s*)?[A-ZÄÖÜ][^\d]*?)\s*(\d+)[,:](\d+)\s+(.*)", l)
            if m:
                ws = woerter(m[4])
                alle += ws
                wo += [(re.sub(r"^(\d)\.?\s*", r"\1. ", m[1]), int(m[2]), int(m[3]))] * len(ws)
    n = len(gesprochen)
    treffer = [i for i in range(len(alle) - n + 1) if alle[i:i + n] == gesprochen] if n else []
    if not treffer:
        return "", ab
    i = next((t for t in treffer if t >= ab), treffer[0])
    (b, k, v), (b2, k2, v2) = wo[i], wo[i + n - 1]
    return f"{b} {k},{v}" + ("" if (b, k, v) == (b2, k2, v2) else f"–{v2}" if (b, k) == (b2, k2) else f"–{k2},{v2}"), i + n


def verse(o, z, sz):
    """Szene -> Verse zum Mitlesen für vers.py. Fehlen Wortzeiten (Folgen bis J1F07), bleibt die Szene wie früher."""
    meta = lies(o / "meta.json") if (o / "meta.json").exists() else {}
    stellen, aus, ab = [stelle(z)] if stelle(z) else meta.get("stellen", []), {}, 0
    for k, s in sz:
        p = datei(o, "woerter", k)
        teile = lies(p) if p.exists() else []
        if len(teile) != len(s["parts"]):
            continue
        bild = datei(o, "bild", f"{k}v")
        bild = bild if bild.exists() else datei(o, "bild", k)
        for t, w in zip(s["parts"], teile):
            if t["voice"] != "vers" or not w:
                continue
            wo, ab = versstelle(stellen, woerter(ohne_tags(t["vo"])), ab, kennung(z))
            aus.setdefault(k, []).append({"a": w[0][1], "b": w[-1][2], "stelle": stelle_en(wo) if englisch(kennung(z)) else wo, "bild": str(bild.relative_to(o)), "woerter": [[bereinige(x), a, b] for x, a, b in w]})
    return aus


def verse_im(vv, von, bis):
    """Verse eines Ausschnitts, Zeiten ab dessen Anfang."""
    aus = []
    for v in vv:
        w = [[x, round(a - von, 3), round(b - von, 3)] for x, a, b in v["woerter"] if von <= (a + b) / 2 <= bis]
        if w:
            aus.append({**v, "a": max(0, w[0][1]), "b": min(bis - von, w[-1][2]), "woerter": w, **({"mitten": True} if v["a"] < von - 0.05 else {})})
    return aus


# ---------------------------------------------------------------- Animation (OpenArt Vivix W1)

def clip_stand(o):
    return lies(o / "clips_stand.json") if (o / "clips_stand.json").exists() else {}


def bild_id(o, k):
    """Kennung des Gemäldes: wird das Bild ersetzt, gilt sein alter Clip nicht mehr."""
    return lies(o / "gen.json")["jobs"].get(f"{k}_bild", {}).get("session") if (o / "gen.json").exists() else None


def bild_sekunden(o, k, s):
    """So lange ist das gemalte Bild zu sehen (Szene ohne Verse)."""
    p = datei(o, "woerter", k)
    w = lies(p) if p.exists() else []
    v = sum(x[-1][2] - x[0][1] + 0.4 for t, x in zip(s["parts"], w) if t["voice"] == "vers" and x) if len(w) == len(s["parts"]) else 0
    return dauer(datei(o, "mp3", k)) + 1.9 - v


def schuesse(o, k, s, vv=(), hart=False):
    """Wann welches Gemälde zu sehen ist: [(Kennung, Beginn in Sekunden ab Szenenanfang, sichtbare Sekunden, Angaben)].
    Nach einem Vers beginnt ein neues Bild schon beim Ausblenden des Verses. «hart»: die nächste Szene beginnt ohne Wischen, das letzte Bild läuft bis zum Schluss."""
    import vers as vs
    lead, ton = 0.7, dauer(datei(o, "mp3", k))
    ende = lead + ton + SZENE_EXTRA - lead
    w = [[(t, x[1]) for x in teil for t in woerter(x[0])] for teil in (lies(datei(o, "woerter", k)) if datei(o, "woerter", k).exists() else [])]
    if len(w) != len(s["parts"]):
        raise Fehler(f"{k}: Wortzeiten fehlen, zuerst «nl laden»")
    fe, aus = vs.fenster(list(vv), lead, ton, ende), [(k, 0.0)]
    for q, i, j in einsaetze(k, s):
        if [t for t, _ in w[i]] != woerter(ohne_tags(s["parts"][i]["vo"])):
            raise Fehler(f"{q}: Wortzeiten passen nicht zum Text")
        t = lead + w[i][j][1] - 0.06
        aus.append((q, max([t, *(e for a, e in fe if a < t < e + 0.5)]) if j else next((e for a, e in fe if a < t and abs(e - t) < 1.2), t)))
    bis = [t for _, t in aus[1:]] + [ende if hart else ende - 1.5]
    d = dict(bildfolge(k, s))
    return [(q, round(t, 3), round(max(0.0, vs.uhr(fe, e) - vs.uhr(fe, t)), 2), d[q]) for (q, t), e in zip(aus, bis)]


def harte_wechsel(sz):
    """Szenen, auf die eine sofort bewegte folgt: dort wird nicht auf Papier gewischt."""
    return {k for (k, _), (_, n) in zip(sz, sz[1:]) if "bewegung" in n and n["parts"][0]["voice"] == "narr"}


def clip_wuensche(o, z, sz):
    """Folgen mit vielen Gemälden: {Kennung: {bewegung, sek}} aus new_scenes.json und den Wortzeiten."""
    vv, h = verse(o, z, sz), harte_wechsel(sz)
    li = [(q, n, x) for k, s in sz for q, _, n, x in schuesse(o, k, s, vv.get(k, ()), k in h) if "bewegung" in x and n > 0.3]
    if lang := [f"{q} ({n:.0f} s)" for q, n, _ in li if n > CLIP_LANG + 0.5]:
        print("ACHTUNG, länger als 15 s zu sehen, am Ende steht das Bild: " + " ".join(lang))
    return {q: {"bewegung": figuren(str(x["bewegung"]), o.name), "sek": clip_sekunden(n)} for q, n, x in li}


def clips(a):
    """Animation: Aufträge für OpenArt ausgeben (jeden genau einmal), Ergebnisse laden, Kontrollbild bauen."""
    o = LONG / a.folge
    sz, st = dict(szenen(o)), clip_stand(o)
    ausgegeben = lambda: sum(v["credits"] + v.get("vorher", 0) for v in st.values())
    if a.ids:                                   # 01=<historyId> …
        for p in a.ids:
            k, _, h = p.partition("=")
            if k not in st or not re.fullmatch(r"[\w-]{8,60}", h):
                raise Fehler(f"Unbekannter Clip: {p}")
            st[k]["id"] = h
        schreib(o / "clips_stand.json", st)
        print("gespeichert; danach je Clip openart_creation_get (gratis), bis COMPLETED, dann: nl clips " + a.folge + " --laden NN=<url> …")
        return 0
    if a.laden:                                 # 01=<url> …
        for p in a.laden:
            k, _, u = p.partition("=")
            if k not in st or not re.fullmatch(r"https://cdn\.openart\.ai/[\w./-]+\.mp4", u):
                raise Fehler(f"Unbekannter Clip oder Link: {p}")
            st[k]["url"] = u
        schreib(o / "clips_stand.json", st)
        da = [k for k in (p.partition("=")[0] for p in a.laden) if clip_datei(o, k, st[k])]
        clip_bogen(o, sorted(k for k in st if (o / f"clip/{k}.mp4").exists() and not st[k].get("weg")) if any(ist_bewegt(s) for s in sz.values()) else da)
        print(f"{len(da)}/{len(a.laden)} Clips geladen. Ansehen: " + " ".join(sorted(p.name for p in o.glob("clips_kontrolle_*.jpg"))))
        return len(da) < len(a.laden)
    if a.weg:
        for k in a.weg:
            if k in st:
                st[k]["weg"] = True
        schreib(o / "clips_stand.json", st)
        print("bleiben ohne Clip: " + " ".join(a.weg))
        return 0
    if a.rest is None:
        raise Fehler("--rest <OpenArt-Credits laut openart_account_get> angeben")
    viele = any(ist_bewegt(s) for s in sz.values())
    wunsch, fehler = clip_wuensche(o, zeile(a.folge), list(sz.items())) if viele else lies(o / "clips.json"), []
    for k, w in wunsch.items():
        if viele:                               # nach dem Bilderkauf darf «bewegung» noch ändern, darum hier nochmals prüfen
            if not isinstance(w["bewegung"], str) or not 20 <= len(w["bewegung"]) <= 900 or re.search(r"\{\w*\}", w["bewegung"]):
                fehler.append(f"{k}: «bewegung» mit 20 bis 900 Zeichen nötig (englisch), jede {{FIGUR}} aus meta.json")
        elif k not in sz or not any(p["voice"] == "narr" for p in sz[k]["parts"]):
            fehler.append(f"{k}: keine Szene mit Erklärung")
        elif not isinstance(w.get("bewegung"), str) or not 20 <= len(w["bewegung"]) <= 900:
            fehler.append(f"{k}: «bewegung» mit 20 bis 900 Zeichen nötig (englisch)")
        elif w.get("aufloesung", "720p") not in CR_CLIP:
            fehler.append(f"{k}: aufloesung 720p oder 1080p")
    if sum(w.get("aufloesung") == "1080p" for w in wunsch.values()) > MAX_1080:
        fehler.append(f"höchstens {MAX_1080} Szenen in 1080p")
    if fehler:
        raise Fehler("; ".join(fehler))
    if a.neu:
        alt = st.get(a.neu)
        if not alt or not alt.get("url") or a.neu not in wunsch:
            raise Fehler("Nur für einen Clip, der schon geladen ist.")
        if alt.get("vorher"):
            raise Fehler("Dieser Clip wurde schon einmal ersetzt (Regel: höchstens einmal). Mit --weg streichen, das Bild bewegt sich dann nicht oder nur gratis.")
        dran = [a.neu]
    else:
        dran = [k for k in sorted(wunsch) if k not in st]
    (o / "clip").mkdir(exist_ok=True)
    rest, neue, ohne, vorher = a.rest, [], [], ausgegeben()
    for k in dran:
        aufl = wunsch[k].get("aufloesung", "720p")
        cr = wunsch[k]["sek"] * CR_CLIP_SEK if viele else CR_CLIP[aufl]
        if not viele and bild_sekunden(o, k, sz[k]) < CLIP_MIN:
            ohne.append(f"{k} (Erklärung zu kurz)")
            continue
        if cr > rest or vorher + cr > CLIP_BUDGET:
            ohne.append(f"{k} ({'OpenArt-Credits reichen nicht' if cr > rest else 'Grenze pro Folge erreicht'})")
            continue
        rest, vorher = rest - cr, vorher + cr
        st[k] = {"credits": cr, "aufloesung": aufl, "bild": bild_id(o, k), **({"sek": wunsch[k]["sek"]} if viele else {}), **({"vorher": st[k]["credits"]} if a.neu else {})}
        for alt in (o / "clip").glob(f"{k}.*"):
            alt.unlink()
        lauf(["ffmpeg", "-y", "-v", "error", "-i", datei(o, "bild", k), "-vf", "scale=1920:1080:flags=lanczos", "-q:v", "2", o / f"clip/{k}.jpg"])
        neue.append(k)
    schreib(o / "clips_stand.json", st)         # zuerst merken, dann ausgeben: nie doppelt bezahlen
    for k in neue:
        g = (o / f"clip/{k}.jpg").stat().st_size
        zeige(id=k, credits=st[k]["credits"], sign=dict(mediaType="image", contentType="image/jpeg", size=g, filename=f"{k}.jpg", purpose="create-video"), datei=str(o / f"clip/{k}.jpg"),
              video=dict(model="vivix-w1", mode="image2video", params={"duration": st[k].get("sek", 10), "resolution": st[k]["aufloesung"], "aspectRatio": "16:9", "videoCount": 1, "startFrame": "<visualReference>", "prompt": BEWEGT.format(wunsch[k]["bewegung"].strip()) if viele else f"{wunsch[k]['bewegung'].strip()} {CLIP_REGELN}"}))
    if neue:
        print(f'Vor dem ersten Video-Aufruf merken: nl repo "{a.folge}: Clips" --folge {a.folge} --teil')
    print(f"Clips: {len(neue)} neu, {sum(st[k]['credits'] for k in neue)} OpenArt-Credits, diese Folge bisher {ausgegeben()}" + (f"; ohne Clip: {', '.join(ohne)}" if ohne else ""))
    unklar = [k for k, v in st.items() if not v.get("id") and not v.get("weg") and k not in neue]
    if unklar:
        print("UNKLAR (schon ausgegeben, keine historyId gemeldet, NICHT neu aufrufen; bleibt sonst ohne Clip): " + " ".join(unklar))


def clip_datei(o, k, v):
    """Clip aus dem Ordner, sonst neu geladen (die Dateien liegen bei OpenArt, nicht im Repo). None: Bild bleibt ohne Clip."""
    if v.get("weg") or not v.get("url") or v.get("bild") != bild_id(o, k):
        return None
    return clip_laden(v["url"], o / f"clip/{k}.mp4")


def clip_laden(url, p):
    if not p.exists():
        p.parent.mkdir(exist_ok=True)
        for u in (url, url.replace("https://cdn.openart.ai/", "https://storage.googleapis.com/cdn.openart.ai/")):
            if subprocess.run(["curl", "-sfL", "--retry", "2", "-m", "300", "-o", f"{p}.teil", u]).returncode == 0 and Path(f"{p}.teil").stat().st_size > 50000:
                Path(f"{p}.teil").replace(p)
                break
    return p if p.exists() else None


def clip_bogen(o, ks):
    """Je Clip eine Zeile mit fünf Standbildern von Anfang bis Ende, sechs Clips pro Blatt."""
    for p in o.glob("clips_kontrolle_*.jpg"):
        p.unlink()
    for n in range(0, len(ks), 6):
        bilder = []
        for k in ks[n:n + 6]:
            lang = dauer(o / f"clip/{k}.mp4") - 0.2
            for i, t in enumerate((0, lang / 4, lang / 2, lang * 3 / 4, lang)):
                p = o / f"clip/still_{k}_{i}.jpg"
                lauf(["ffmpeg", "-y", "-v", "error", "-ss", t, "-i", o / f"clip/{k}.mp4", "-frames:v", "1", "-vf", "scale=480:270", p])
                bilder.append(p)
        kacheln(bilder, o / f"clips_kontrolle_{n // 6 + 1}.jpg", 5)
        print(f"clips_kontrolle_{n // 6 + 1}.jpg, Zeilen von oben: {' '.join(ks[n:n + 6])}")
        for p in bilder:
            p.unlink()


def clips_roh(o, sz):
    """Folgen mit vielen Gemälden: Kennung -> Clip. Die Kamera fährt mit, darum kein Angleichen wie in clips_fertig. Fehlt einer, fährt die Kamera gratis langsam auf das Gemälde zu."""
    st, alle = clip_stand(o), [q for k, s in sz for q, x in bildfolge(k, s) if "bewegung" in x]
    aus = {q: f"clip/{q}.mp4" for q in alle if q in st and clip_datei(o, q, st[q])}
    print(f"Animiert: {len(aus)} von {len(alle)} Gemälden" + (f", ohne Clip: {' '.join(q for q in alle if q not in aus)}" if len(aus) < len(alle) else ""))
    return aus


def clips_fertig(o, sz):
    """Szene -> an das Gemälde angeglichener Clip (schaerfe.py). Misslingt einer, bleibt sein Bild still, die Folge läuft weiter."""
    st, los = clip_stand(o), []
    for k, _ in sz:
        p = k in st and clip_datei(o, k, st[k])
        if p and not (o / f"clip/{k}.mkv").exists():
            los.append(k)
    laufend, ab = {}, time.time()
    while los or laufend:                       # drei gleichzeitig: je rund 4 GB Arbeitsspeicher
        while los and len(laufend) < 3:
            k = los.pop(0)
            laufend[k] = subprocess.Popen([sys.executable, str(LONG / "schaerfe.py"), str(datei(o, "bild", k)), str(o / f"clip/{k}.mp4"), str(o / f"clip/{k}.teil.mkv")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(0.2)
        for k, p in list(laufend.items()):
            if time.time() - ab > 40 * 60:
                p.kill()
                los = []
            if p.poll() is not None:
                del laufend[k]
                if p.returncode == 0:
                    (o / f"clip/{k}.teil.mkv").replace(o / f"clip/{k}.mkv")
    aus = {k: f"clip/{k}.mkv" for k, _ in sz if k in st and clip_datei(o, k, st[k]) and (o / f"clip/{k}.mkv").exists()}
    if st:
        print(f"Animiert: {' '.join(aus) or 'keine'}")
    return aus


def cues_teilen(cues, teile, schnitte):
    """Untertitel enden mit dem Bild: läuft ein Satz über einen Bildwechsel, steht sein Rest beim neuen Bild."""
    w, aus = [x for t in teile for x in t], []
    for a, b, t in cues:
        stueck = [x for x in w if a - 0.05 <= x[1] < b]
        ganz = " ".join(x[0] for x in stueck) == t
        for c in schnitte:
            if not a + 0.05 < c < b - 0.05:
                continue
            vor, nach = [x for x in stueck if x[1] < c - 0.01], [x for x in stueck if x[1] >= c - 0.01]
            if not nach:
                b = c
            elif not vor:
                a = c
            elif ganz:
                aus.append([a, round(c, 2), " ".join(x[0] for x in vor)])
                a, t, stueck = c, " ".join(x[0] for x in nach), nach
        aus.append([round(a, 2), round(b, 2), t])
    for x in aus:                               # die Einblendung beginnt 0.1 s vorher: nie schon im alten Bild, nie noch im neuen
        for c in schnitte:
            x[0] = round(c + 0.1, 2) if c - 0.06 < x[0] < c + 0.1 else x[0]
            x[1] = round(c, 2) if c < x[1] < c + 0.06 else x[1]
    return aus


def bilder_fuer(o, k, li, clip, von=None, bis=None, vor=0.7, vv=()):
    """Gemälde einer Szene für episode2.py. Mit von/bis nur dieser Ausschnitt (Schnittplatz), dessen Ton bei «vor» beginnt."""
    e = [{"t": t, "bild": str(datei(o, "bild", q).relative_to(o)), **({"clip": clip[q]} if q in clip else {}), "gemalt": q == k and "bewegung" not in x} for q, t, n, x in li if q == k or n > 0]
    if von is None:
        return e
    import vers as vs
    ton = dauer(datei(o, "mp3", k))
    fe, neu = vs.fenster(list(vv), 0.7, ton, ton + SZENE_EXTRA), lambda x: x["t"] - 0.7 - von + vor
    vorn = [x for x in e if neu(x) <= vor + 0.01][-1:]
    return [{**x, "t": 0.0, "schon": round(max(0.0, vs.uhr(fe, 0.7 + von) - vs.uhr(fe, x["t"]) - vor), 2)} for x in vorn] + [{**x, "t": round(neu(x), 3)} for x in e if vor + 0.01 < neu(x) < bis - von + vor]


def auf_groesse(o, datei_, ziel_mb=MAX_MB - 5):
    """Zu grosses Video in zwei Durchgängen auf die erlaubte Grösse bringen: bei gleicher Grösse sichtbar besser als ein festes crf."""
    p = o / datei_
    if p.stat().st_size <= MAX_MB * 1e6:
        return
    kbit = int(ziel_mb * 8000 / dauer(p)) - 135
    gemeinsam = ["-c:v", "libx264", "-preset", "medium", "-b:v", f"{kbit}k", "-maxrate", f"{kbit * 4}k", "-bufsize", f"{kbit * 8}k", "-pix_fmt", "yuv420p", "-passlogfile", o / "x264"]
    lauf(["ffmpeg", "-y", "-v", "error", "-i", p, *gemeinsam, "-pass", "1", "-an", "-f", "null", "/dev/null"])
    lauf(["ffmpeg", "-y", "-v", "error", "-i", p, *gemeinsam, "-pass", "2", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", o / "klein.mp4"])
    (o / "klein.mp4").replace(p)
    for x in o.glob("x264*"):
        x.unlink()


def karten(z):
    _, nach = nachbarn(z)
    la, name, wo = anzeige(z)
    if englisch(kennung(z)):
        return ({"l1": "The Story of Jesus", "l2": name, "l3": "  ·  ".join(filter(None, [la, wo]))},
                {"l1": "Next episode", "l2": meta_von(kennung(z)).get("naechste_en", ""), "l3": "God bless you", "l4": "Northloom  ·  northloom-ch.com"})
    return ({"l1": "Die Geschichte von Jesus", "l2": name, "l3": "  ·  ".join(filter(None, [la, wo]))},
            {"l1": "Nächste Folge", "l2": titel(nach) if nach else "", "l3": "Gott segne dich", "l4": "Northloom  ·  northloom-ch.com"})


def ersatz(a):
    """Bild oder Stimme einer Szene, im Büro nach Preisanzeige gekauft, in die Folge übernehmen."""
    o, x = LONG / a["folge"], a["sessions"]
    g, erlaubt = lies(o / "gen.json"), {k for k, *_ in alle_jobs(szenen(o), o.name)}
    if not x or set(x) - erlaubt or any(not re.fullmatch(r"[\w-]{4,80}", str(s)) for s in x.values()):
        raise Fehler("Ersatz: Szene oder Session ungültig")
    for k in {k[:2] for k in x if not k.endswith("_bild")}:      # eine Szene wird immer ganz neu gesprochen
        if {j for j in erlaubt if j.startswith(k) and not j.endswith("_bild")} - set(x):
            raise Fehler(f"Ersatz: Stimme von Szene {k} ist unvollständig")
    for k, s in x.items():
        alt = g["jobs"].get(k, {})
        g["jobs"][k] = {"session": s, "alt": alt.get("session"), "vorher": alt.get("credits", 0) + alt.get("vorher", 0)}
    if a.get("flow"):
        g["flow"] = a["flow"]
    sz = lies(o / "new_scenes.json")
    for k, t in (a.get("bilder") or {}).items():
        if k not in sz or not isinstance(t, str) or not 10 <= len(t) <= 1200:
            raise Fehler("Ersatz: Bildbeschreibung ungültig")
        sz[k]["img"] = t
    schreib(o / "new_scenes.json", sz)
    g["skript"] = skript_abdruck(o)
    schreib(o / "gen.json", g)
    ks = sorted(x)
    zeige(tool="creative_get_flow_run_status", args=dict(flow_id=g["flow"], session_ids=[x[k] for k in ks]), hinweis="gratis; nur lesen, bis all_completed; Antwort als status1.json in den Folgenordner")


def paket(a):
    """Alles, was das Büro zum Ansehen und Schneiden braucht, in einer Datei (Bilder klein, Ton 64 kbit)."""
    o, z = LONG / a.folge, zeile(a.folge)
    sz, meta = szenen(o), lies(o / "meta.json")
    d = {"folge": a.folge, "label": label(z), "titel": titel(z), "stelle": stelle(z), "stand": stand(a.folge), "kapitel": meta.get("kapitel", {}),
         "woerter": sum(len(woerter(ohne_tags(p["vo"]))) for _, s in sz for p in s["parts"]), "karten": karten(z), "flow": None, "stil": STIL, "szenen": {}, "jobs": [[k, t, x] for k, t, x in alle_jobs(sz, o.name)]}
    if (o / "gen.json").exists():
        d["flow"] = lies(o / "gen.json").get("flow")
    if all(datei(o, art, k).exists() for k, _ in sz for art in ("mp3", "subs", "bild")):
        for (k, s), m in zip(sz, material(o, sz).values()):
            jpg = subprocess.run(["ffmpeg", "-v", "error", "-i", str(datei(o, "bild", k)), "-vf", "scale=960:540", "-q:v", "5", "-f", "mjpeg", "-"], capture_output=True, check=True).stdout
            mp3 = subprocess.run(["ffmpeg", "-v", "error", "-i", str(datei(o, "mp3", k)), "-ac", "1", "-b:a", "64k", "-f", "mp3", "-"], capture_output=True, check=True).stdout
            d["szenen"][k] = {**m, "jpg": base64.b64encode(jpg).decode(), "mp3": base64.b64encode(mp3).decode()}
    if (o / "schnitt.json").exists():
        d["schnitt"] = lies(o / "schnitt.json")
    if (o / "youtube.txt").exists():
        kopf, text = yt_lesen(o / "youtube.txt")
        d["youtube"] = {"title": kopf, "description": text, "tags": yt_tags(z)}
    (o / "paket.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Paket: northloom/longform/{a.folge}/paket.json ({(o / 'paket.json').stat().st_size / 1e6:.1f} MB)")


def short_saetze(folge):
    """Alle Sätze der fertigen Folge mit ihrer Zeit im Video."""
    import short as sh
    o, sz = LONG / folge, szenen(LONG / folge)
    if all(datei(o, art, k).exists() for k, _ in sz for art in ("mp3", "subs")):
        m = material(o, sz)
        return sh.aus_material(lies(o / "schnitt.json") if (o / "schnitt.json").exists() else sn.standard(m), m), True
    s, e = dict(sz), lies(o / "episode.json")
    reihe = [(k, s[k].get("vo") or " ".join(p["vo"] for p in s[k]["parts"]) if k in s else None) for k in (Path(x["audio"]).stem for x in e["scenes"])]
    zeit = [int(a) * 60 + int(b) for a, b in re.findall(r"^(\d+):(\d\d) ", yt_lesen(o / "youtube.txt")[1], re.M)]
    if len(zeit) == len(reihe):                 # Kapitel beginnen bei 0:00: die erste Szene spricht aber erst nach der Titelkarte
        zeit[0] = e.get("erste_szene", zeit[0])
    else:
        zeit = zeit[1:]                         # ältere Form mit «0:00 Titel»
    mp4 = o / f"{folge}.mp4"
    return sh.aus_video(mp4, reihe, folge, zeit, dauer(mp4)), False


def untertitel_im_bild(folge):
    """Ab Folge 5 sind Untertitel ins Video eingebrannt; nach eigenem Schnitt können sie fehlen."""
    return any(x.get("subs") or x.get("cues") for x in lies(LONG / folge / "episode.json")["scenes"])


def pruefe_short(s, i, j, name):
    import short as sh
    f = []
    if type(i) is not int or type(j) is not int or not 0 <= i <= j < len(s):
        return ["Ausschnitt gibt es nicht"]
    if not sh.KURZ <= sh.laenge(s, i, j) <= sh.LANG:
        f.append(f"{sh.laenge(s, i, j):.0f} Sekunden, erlaubt sind {sh.KURZ} bis {sh.LANG}")
    if not isinstance(name, str) or not 3 <= len(name.strip()) <= 60 or re.search(r"[ß@<>\n]", name):
        f.append("Titel: 3 bis 60 Zeichen, ohne ß, @ und spitze Klammern")
    return f


def short(a):
    """Short einer fertigen Folge: Vorschlag oder gewählter Ausschnitt, gerendert als short.mp4. 0 Credits."""
    import short as sh
    o, z = LONG / a.folge, zeile(a.folge)
    if not (o / f"{a.folge}.mp4").exists():
        raise Fehler(f"{a.folge}: fertiges Video fehlt")
    s, genau = short_saetze(a.folge)
    alt = lies(o / "short.json") if (o / "short.json").exists() else {}
    if alt.get("art") == "hook":
        raise Fehler("Zu dieser Folge gibt es schon einen neuen Short. Ändern: hook.json, dann nl hook J --bauen")
    i, j = (a.von, a.bis) if a.von is not None and a.bis is not None else (alt["von"], alt["bis"]) if alt else sh.vorschlag(s) or (None, None)
    if i is None:
        raise Fehler(f"{a.folge}: kein passender Ausschnitt gefunden, --von und --bis angeben")
    name = (a.titel or alt.get("titel") or sh.name(s, i, titel(z))).strip()
    fehler = pruefe_short(s, i, j, name)
    if fehler:
        raise Fehler("Short: " + "; ".join(fehler))
    lang = sh.rendere(o / f"{a.folge}.mp4", o / "short.mp4", s, i, j, name, f"{label(z)}, {titel(z)}", genau or untertitel_im_bild(a.folge), lies(o / "episode.json").get("vers_zeiten", []) if (o / "episode.json").exists() else [])
    schreib(o / "short.json", {"folge": a.folge, "von": i, "bis": j, "titel": name, "dauer": lang, "genau": genau, "saetze": [[x["szene"], x["a"], x["b"], x["text"]] for x in s]})
    fehler = pruefe_mp4(o / "short.mp4", lang)
    if fehler:
        raise Fehler("Short: " + "; ".join(fehler))
    short_paket(a.folge)
    print(f"Short: Satz {i} bis {j}, {lang} s, {(o / 'short.mp4').stat().st_size / 1e6:.1f} MB: {' '.join(x['text'] for x in s[i:j + 1])}")
    einst = f"{EINST.relative_to(ROOT)} " if EINST.exists() else ""
    zeige(danach=[f'nl repo "{a.folge}: Short" {einst}northloom/longform/{a.folge}/short.mp4 northloom/longform/{a.folge}/short.json', *SHORT_SCHRITTE(a.folge)])


def short_paket(folge):
    """Video und Sätze in einer Datei fürs Büro."""
    o = ort(folge)
    d = lies(o / "short.json")
    d["saetze"] = [dict(k=k, a=x, b=y, t=t) for k, x, y, t in d["saetze"]]
    d["mp4"] = base64.b64encode((o / "short.mp4").read_bytes()).decode()
    (o / "shortpaket.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


SHORT_OPENART = 800                             # OpenArt-Credits pro Short samt Wiederholungen (Besitzer 30.12.2026; Kain: 594)
SHORT_BILD, SHORT_BLATT, SHORT_SEK = 16, 10, 5  # Szenenbild mit Vorlage, Figurenblatt, Clip pro Sekunde (Vivix W1, 720p)


def hook_gen(o):
    g = lies(o / "hook_gen.json") if (o / "hook_gen.json").exists() else {"flow": None, "jobs": {}}
    g.setdefault("openart", {})
    return g


def hook_jobs(d, kenn):
    for i, p in enumerate(d["teile"], 1):
        yield str(i), dict(prompt=sprechtext(kenn, " ".join(s["text"].strip() for s in p["stuecke"])), model_id="eleven_v4", voice_id=p["stimme"] if p["voice"] == "figur" else stimme(kenn, p["voice"]))


def hook_lesen(o, kenn):
    """hook.json prüfen: Aufbau und Bibeltext wortgleich. Gibt (Daten, Warnungen)."""
    import hook as hk
    d = lies(o / "hook.json")
    fehler, warn = hk.pruefe(d)
    if (d.get("stil") == "papier") != papierstil(kenn):
        fehler.append('«stil»: «papier» gehört genau zu den Kennungen mit -papier')
    if papierstil(kenn) and not fehler:
        import papier
        fehler += papier.pruefe(d)
    for i, p in enumerate(d.get("teile") or [], 1):
        text = " ".join(ohne_tags(s.get("text") or "") for s in p.get("stuecke") or [])
        zitate = re.findall(r"«([^»]*)»", text)
        if p.get("voice") in ("vers", "figur"):
            if not p.get("stelle") or not zitate or woerter(re.sub(r"«[^»]*»", " ", text)):
                fehler.append(f"Teil {i}: Vers und Figur brauchen «stelle», und der ganze Text steht in « »")
                continue
            q = quelle(p["stelle"], kenn)
            fehler += [f"Teil {i}: nicht wortgleich in {p['stelle']}: «{c[:70]}»" for c in zitate if not enthaelt(q, woerter(c))]
        elif zitate:
            fehler.append(f"Teil {i}: Bibelworte liest der Vorleser (voice «vers») oder spricht die Figur (voice «figur»), eigener Teil")
    if fehler:
        raise Fehler("hook.json: " + "; ".join(fehler))
    return d, warn


def hook_plan(d, h):
    """Zeitplan aus den bezahlten Aufnahmen."""
    import hook as hk
    ms = importlib.util.spec_from_file_location("make_scene", Path(__file__).resolve().parent / "longform/make_scene.py")
    mk = importlib.util.module_from_spec(ms)
    ms.loader.exec_module(mk)
    pl = hk.zeitplan(d, [mk.strip_tags(mk.read_words(h / f"{i}.json")) for i in range(1, len(d["teile"]) + 1)])
    if not hk.KURZ <= pl["lang"] <= hk.LANG:
        raise Fehler(f"{pl['lang']:.0f} Sekunden, erlaubt sind {hk.KURZ} bis {hk.LANG}. Zu lang: wende einen Teil später setzen (gratis, mehr Teile laufen schneller) oder die langsamste Stimme einmal neu (--neu ID)")
    return pl


def hook_auftraege(d, pl, oa):
    """Alle OpenArt-Aufträge: FIG (Figurenblatt), B01 … (Szenenbilder), V01 … (Clips). Kennung -> (Werkzeug, Auftrag, Credits)."""
    import hook as hk
    out = {"FIG": ("image", dict(model="gpt-image-2-5-sunburst", mode="text2image", params=dict(prompt=hk.FIGUR.format(d["figuren"].strip()), aspectRatio="16:9", resolutionTier="2k", quality="medium", imageCount=1)), SHORT_BLATT)}
    vorlage = lambda k: {"type": "image", "id": f"resource:{oa.get(k, {}).get('res')}", "label": "Image 1"}
    clips = {}
    for (k, s), z in zip(hk.szenen(d), pl["szenen"]):
        ruhig, sek = z["t"] >= pl["wende"], hk.clip_dauer(z)
        out[f"B{k}"] = ("image", dict(model="gpt-image-2-5-sunburst", mode="image2image", params=dict(prompt=hk.BILD.format(s["bild"].strip().rstrip(".") + (". Quiet, calm, tender mood, soft light." if ruhig else ". Dramatic colours, tense mood.")),
                        visualReferences=[vorlage("FIG")], aspectRatio="9:16", resolutionTier="2k", quality="medium", imageCount=1)), SHORT_BILD)
        clips[f"V{k}"] = ("video", dict(model="vivix-w1", mode="image2video", params=dict(prompt=hk.CLIP.format(("Very calm, slow, gentle motion: " if ruhig else "Immediate motion from the first frame: ") + s["bewegung"].strip()),
                          startFrame=vorlage(f"B{k}"), duration=sek, resolution="720p", aspectRatio="9:16", videoCount=1)), SHORT_SEK * sek)
    return {**out, **clips}


def hook_teilung(d):
    """Welche Worte zu welcher Szene gehören; nach dem Bildkauf fest."""
    out = []
    for i, p in enumerate(d["teile"], 1):
        for s in p["stuecke"]:
            out += [[]] if "bild" in s else []
            out[-1].append(f"{i} {ohne_tags(s['text'])}")
    return out


def hook_blatt(o, d, art):
    """Kontrollblatt der Szenenbilder (B) oder Clips (V: je drei Bilder, Anfang, Mitte, Ende)."""
    import hook as hk
    ks = [k for k, _ in hk.szenen(d)]
    if art == "B":
        hk.kacheln([o / f"clip/B{k}.jpg" for k in ks], o / "hook_bilder.jpg")
        return "hook_bilder.jpg"
    stills = []
    for k in ks:
        p = o / f"clip/V{k}.mp4"
        for i, t in enumerate((0, .5, .92)):
            stills.append(o / f"clip/still_{k}_{i}.jpg")
            lauf(["ffmpeg", "-y", "-v", "error", "-ss", f"{dauer(p) * t:.2f}", "-i", p, "-frames:v", "1", "-update", "1", stills[-1]])
    hk.kacheln(stills, o / "hook_clips.jpg", 9)
    for p in stills:
        p.unlink(missing_ok=True)
    return "hook_clips.jpg (je Clip drei Bilder: Anfang, Mitte, Ende; drei Clips pro Zeile)"


def hook_datei(o, k, v):
    """Bild oder Clip von OpenArt, bei Bedarf neu geladen (liegt nicht im Repo)."""
    p = o / f"clip/{k}.{'mp4' if k[0] == 'V' else 'jpg'}"
    if p.exists():
        return p
    if k[0] == "V":
        return clip_laden(v["url"], p)
    roh = clip_laden(v["url"], o / f"clip/{k}.roh")
    if roh:
        lauf(["ffmpeg", "-y", "-v", "error", "-i", roh, "-vf", "scale=1080:-2", "-q:v", "3", "-frames:v", "1", "-update", "1", p])
        roh.unlink()
    return p if p.exists() else None


def hook_openart(a, o, d, g, pl, merke):
    """Nächste OpenArt-Aufträge ausgeben: Figurenblatt, dann alle Bilder, dann Clips in Gruppen zu 8. Jeder Auftrag höchstens einmal, dazu je eine Wiederholung."""
    import hook as hk
    oa = g["openart"]
    lang = [s["k"] for s in pl["szenen"] if s["laenge"] + s["ab"] + .1 > 15]
    if lang and not a.fehlt and not a.da and not a.geladen:
        raise Fehler(f"Szene {' '.join(lang)}: ein Clip dauert höchstens 15 s. Szene teilen (eigenes Bild für ein weiteres Stück).")
    teilung = hook_teilung(d)
    if any(k[0] == "B" for k in oa) and g.get("szenen") != teilung:
        raise Fehler("Einteilung der Szenen nach dem Bildkauf geändert: die gekauften Bilder gehören dann zu anderen Sätzen. Alte Einteilung wiederherstellen.")
    alle = hook_auftraege(d, pl, oa)
    if a.fehlt:
        for k in a.fehlt:
            if k not in oa or oa[k].get("url"):
                raise Fehler(f"{k}: kein offener Auftrag")
            if g.setdefault("fehlt", {}).get(k, 0) >= 3:
                raise Fehler(f"{k}: schon dreimal nicht angekommen. Keinen Short machen, melden.")
            g["fehlt"][k] = g["fehlt"].get(k, 0) + 1
            alt = oa.pop(k)
            if alt.get("vorher"):               # auch die Wiederholung kam nicht an: das alte Bild ist verworfen, ein Versuch bleibt
                g.setdefault("offen", {})[k] = {n: alt[n] for n in ("vorher", "alt", "ersatz")}
        merke()
        print("Vergessen (von OpenArt abgelehnt, nicht belastet): " + " ".join(a.fehlt) + ". Jetzt nochmals --openart <Rest>")
        return 0
    if a.da or a.geladen:
        treffer = {}
        for x in a.geladen or []:
            s = lies(x)
            s = json.loads(s[0]["text"]) if isinstance(s, list) else s
            for it in sorted(s["items"], key=lambda i: i["createdAt"]):
                for k, v in oa.items():
                    if not v.get("url") and it.get("url") and it["id"] != v.get("alt") and hashlib.sha256(it["prompt"].encode()).hexdigest()[:16] == v["prompt"]:
                        treffer[k] = (it["id"], it["url"])
        for x in a.da or []:
            m = re.fullmatch(r"(FIG|[BV]\d\d)=(?:resource:)?(\w{10,40}),(\S+)", x)
            if not m or m[1] not in oa:
                raise Fehler(f"Erwartet KENNUNG=resourceId,url eines ausgegebenen Auftrags: {x[:60]}")
            if m[2] == oa[m[1]].get("alt"):
                raise Fehler(f"{m[1]}: das ist das verworfene Ergebnis, das neuere nehmen")
            treffer[m[1]] = (m[2], m[3])
        for k, (res, u) in treffer.items():
            if not re.fullmatch(r"https://cdn\.openart\.ai/[\w./-]+\.(mp4|png|jpe?g|webp)", u):
                raise Fehler(f"{k}: unbekannter Link")
            if oa[k].get("url") and oa[k]["url"] != u:
                raise Fehler(f"{k}: schon geladen")
            if not hook_datei(o, k, {"url": u}):
                raise Fehler(f"{k}: Download gescheitert, Link prüfen")
            oa[k].update(res=res, url=u)
            merke()
        offen = [k for k, v in oa.items() if not v.get("url")]
        fertig = lambda art: all(oa.get(k, {}).get("url") and hook_datei(o, k, oa[k]) for k in alle if k[0] == art)
        blatt = hook_blatt(o, d, "V") if fertig("V") else hook_blatt(o, d, "B") if fertig("B") and not any(k[0] == "V" for k in oa) else "clip/FIG.jpg" if "FIG" in treffer else None
        print(f"Geladen: {' '.join(treffer) or 'nichts'}." + (f" Es fehlen noch: {' '.join(offen)}." if offen else "") + (f" Ansehen: {blatt}." if blatt else ""))
        print("Sollen zeigen: " + "; ".join(f"{k} {s['zeigt']}" for k, s in hk.szenen(d)) if blatt and blatt != "clip/FIG.jpg" else "")
        return bool(offen)
    if offen := [k for k, v in oa.items() if not v.get("url")]:
        seit = min((oa[k].get("zeit") or "2026-12-30T00:00:00Z") for k in offen)
        raise Fehler(f"Noch unterwegs: {' '.join(offen)}. NICHT neu aufrufen. Zuerst laden: openart_creation_list (limit 50, startDateAt {seit}, bei hasMore mit cursor weiter), dann --geladen <datei> oder --da KENNUNG=resourceId,url. --fehlt KENNUNG nur, wenn OpenArt den Auftrag ausdrücklich abgelehnt hat oder er auf failed steht; steht er bloss nicht in der Liste, aufhören und melden.")
    if a.neu:
        k = a.neu
        if k not in oa or oa[k].get("ersatz"):
            raise Fehler("Nur für einen geladenen Auftrag, und je höchstens einmal.")
        if k == "FIG" and any(x[0] == "B" for x in oa) or f"V{k[1:]}" in oa and k[0] == "B":
            raise Fehler("Zu spät: darauf bauen schon bezahlte Bilder oder Clips auf.")
        neue = [k]
    else:
        stufe = next((s for s in ("F", "B", "V") if any(k[0] == s and k not in oa for k in alle)), None)
        if not stufe:
            print("Alles beauftragt und geladen. Weiter: --bauen")
            return 0
        neue = [k for k in alle if k[0] == stufe and k not in oa][:8 if stufe == "V" else 16]
    preis = sum(alle[k][2] for k in neue)
    bisher = sum(v["credits"] + v.get("vorher", 0) for v in oa.values()) + sum(v["vorher"] for v in g.get("offen", {}).values())
    ganz = (preis if a.neu else 0) + sum(x[2] for k, x in alle.items() if k not in oa)      # nie anfangen, was nicht fertig werden kann
    if bisher + ganz > SHORT_OPENART:
        raise Fehler(f"Grenze pro Short: {bisher} OpenArt-Credits bisher, {ganz} dazu, erlaubt {SHORT_OPENART}. " + ("Mit dem Vorhandenen fertig machen." if oa else "Weniger Szenen."))
    if a.openart - ganz < (0 if oa else CLIP_BUDGET):
        raise Fehler(f"OpenArt: {a.openart} übrig, {ganz} nötig, {CLIP_BUDGET} bleiben für die nächste Folge. Keinen Short machen, in der Meldung sagen.")
    for k in neue:
        alt = oa.get(k)
        rest = g.get("offen", {}).pop(k, {})
        oa[k] = {"zeit": f"{dt.datetime.now(dt.timezone.utc):%Y-%m-%dT%H:%M:%SZ}", "credits": alle[k][2], "prompt": hashlib.sha256(alle[k][1]["params"]["prompt"].encode()).hexdigest()[:16], **rest, **({"vorher": alt["credits"], "alt": alt["res"], "ersatz": True} if alt else {})}
        if alt:
            (o / f"clip/{k}.{'mp4' if k[0] == 'V' else 'jpg'}").unlink(missing_ok=True)
    g["szenen"] = teilung
    merke()                                     # zuerst merken, dann ausgeben: nie doppelt bezahlen
    w = alle[neue[0]][0]
    if len(neue) > 1:
        zeige(ids=neue, credits=preis, tool=f"openart_generate_{w}_batch", args={"requests": [alle[k][1] for k in neue]})
    else:
        zeige(ids=neue, credits=preis, tool=f"openart_generate_{w}", args=alle[neue[0]][1])
    print(f'{bisher + preis} von höchstens {SHORT_OPENART} OpenArt-Credits. Vor dem Aufruf merken: nl repo "{a.folge}: Short-Aufträge" --folge {a.folge} --teil. Danach laden: openart_creation_list mit limit 50 und mediaType {w}, Antwort als Datei: --geladen <datei>, oder je Ergebnis --da KENNUNG=resourceId,url')
    return 0


def hook(a):
    """Short als 2D-Zeichentrick (Besitzer 30.12.2026). Ohne Schalter: hook.json gratis prüfen."""
    import hook as hk
    J, o = basis(a.folge), ort(a.folge)
    if not (LONG / J / f"{J}.mp4").exists():
        raise Fehler(f"{J}: fertiges Video fehlt")
    papier = papierstil(a.folge)
    if papier and (a.openart is not None or a.da or a.geladen or a.fehlt or a.neu and not a.neu.isdigit()):
        raise Fehler("Papier-Stil: kein OpenArt. Die Szenen stehen in szenen.js (Anleitung northloom/papier/README.md).")
    if a.probe is not None and not papier:
        raise Fehler("--probe gibt es nur im Papier-Stil")
    if J != a.folge and not papier and englisch(J) == englisch(a.folge) and ((LONG / J / "hook.json").exists() or not luther(J)):
        raise Fehler(f"{J} bekommt den Zeichentrick-Short in dieser Sprache von der Serie.")
    d, warn = hook_lesen(o, a.folge)
    g, h = hook_gen(o), o / "hook"
    merke = lambda: schreib(o / "hook_gen.json", g)
    alle = dict(hook_jobs(d, a.folge))
    text = {k: hashlib.sha256((x["prompt"] + x["voice_id"]).encode()).hexdigest()[:16] for k, x in alle.items()}
    if g["jobs"] and g.get("text") != text:
        raise Fehler("Sprechtext nach dem Kauf geändert. Ändern darf man nur noch bild, bewegung, zeigt, y, ab, blende, wende und, vor dem Bildkauf, die Einteilung in Stücke.")
    da = lambda k: g["jobs"].get(k, {}).get("da") and all((h / f"{k}.{x}").exists() for x in ("mp3", "json"))
    kosten = lambda: f"Short bisher: {verbraucht(g):.0f} ElevenLabs-Credits, {sum(v['credits'] + v.get('vorher', 0) for v in g['openart'].values())} OpenArt-Credits"
    schaetzung = lambda k: len(woerter(ohne_tags(alle[k]["prompt"]))) / WOERTER_SEK * CR_SEK * 1.1 * (2.5 if d["teile"][int(k) - 1]["voice"] == "figur" else 1)     # Stimmen aus der Bibliothek kosten bis 2,4-mal so viel
    if a.kaufen or a.neu and a.neu.isdigit():
        if a.rest is None:
            raise Fehler("--rest <ElevenLabs-Credits laut account_get_usage> angeben")
        if not g["flow"]:
            g["flow"] = a.flow or hook_flow(LONG / J)
        if a.neu:
            alt = g["jobs"].get(a.neu)
            if not alt or alt.get("ersatz"):
                raise Fehler("Nur für einen schon ausgegebenen Auftrag, und je höchstens einmal.")
            if g["openart"]:
                raise Fehler("Zu spät: die Clips sind schon auf diese Aufnahme abgestimmt.")
            neue = [a.neu]
        else:
            neue = [k for k in alle if k not in g["jobs"]]
        preis = sum(map(schaetzung, neue))
        reserve = einstellungen()["budget"].get("reserve", 0)
        if neue and a.rest - preis < reserve:
            raise Fehler(f"Zu wenig Credits: {a.rest} übrig, rund {preis:.0f} nötig, Reserve {reserve}. Nichts kaufen, keinen Short machen, in der Meldung sagen.")
        bisher = sum(v.get("vorher", 0) + (v.get("credits") or schaetzung(k)) for k, v in g["jobs"].items())
        if neue and bisher + preis > SHORT_BUDGET:
            raise Fehler(f"Grenze pro Short erreicht: {bisher:.0f} Credits bisher, {preis:.0f} dazu, erlaubt {SHORT_BUDGET}. " + ("Nichts neu kaufen, mit dem Vorhandenen fertig machen oder ohne Short melden." if g["jobs"] else "Text kürzen, vor allem die Worte der Figuren."))
        for k in neue:
            if a.neu:
                alt = g["jobs"][k]
                g["jobs"][k] = {"session": None, "ersatz": True, "alt": alt["session"], "vorher": alt.get("credits") or (schaetzung(k) if alt["session"] else 0)}
                for x in ("mp3", "json"):       # Verworfenes darf nie in den Short kommen
                    (h / f"{k}.{x}").unlink(missing_ok=True)
            else:
                g["jobs"][k] = {"session": None}
        g["text"] = text
        merke()                                 # zuerst merken, dann ausgeben: nie doppelt bezahlen
        for k in neue:
            zeige(id=k, tool="creative_generate_speech", args={"flow_id": g["flow"], "generations_count": 1, **alle[k]})
        if neue:
            print(f'Geschätzt {preis:.0f} Credits. Vor dem ersten Aufruf merken: nl repo "{a.folge}: Short-Aufträge" --folge {a.folge} --teil')
        if unklar := [k for k, v in g["jobs"].items() if not v["session"] and k not in neue]:
            print("UNKLAR (schon ausgegeben, keine Session gemeldet; im Flow nachsehen, NICHT neu aufrufen; nur was dort sicher fehlt oder misslang: --neu ID, je einmal): " + " ".join(unklar))
        return 0
    if a.session:
        for p in a.session:
            k, _, s = p.partition("=")
            if k not in g["jobs"] or not s:
                raise Fehler(f"Unbekannter Auftrag: {p}")
            g["jobs"][k]["session"] = s
        merke()
        ids = [v["session"] for v in g["jobs"].values() if v["session"] and not v.get("da")]
        zeige(status=dict(tool="creative_get_flow_run_status", args=dict(flow_id=g["flow"], session_ids=ids)), danach=f'Zuerst nl repo "{a.folge}: Short-Sessions" --folge {a.folge} --teil. Antwort als Datei speichern (z. B. status_short.json), dann nl hook {a.folge} --laden <datei>')
        return 0
    if a.laden:
        h.mkdir(exist_ok=True)
        wer = {v["session"]: k for k, v in g["jobs"].items() if v["session"]}
        for x in a.laden:
            s = lies(x)
            s = s if "generation_links" in s else json.loads(s[0]["text"]) if isinstance(s, list) else s
            preis = {y["id"]: (y.get("price") or {}).get("credits", 0) for y in s.get("generations", [])}
            for li in s.get("generation_links", []):
                gid = li["generation_id"]
                k = next((v for t, v in wer.items() if f"/{t}/" in (li.get("download_url") or "") + (li.get("fallback_download_url") or "")), None)
                if not k:
                    print(f"übersprungen (gehört nicht zum Short): {gid}")
                    continue
                hole(li, h / f"{k}.mp3")
                schreib(h / f"{k}.json", {"media": [m for m in s.get("media", []) if m["generation_id"] == gid]})
                g["jobs"][k].update(da=True, credits=round(preis.get(gid, 0), 1))
        merke()
        fehlt = [k for k in alle if not da(k)]
        print(kosten() + (f", es fehlen: {' '.join(fehlt)}" if fehlt else f". Länge {hook_plan(d, h)['lang']:.1f} s. Jetzt speichern, dann " + ("szenen.js schreiben und --probe" if papier else "--openart <Rest>")))
        return bool(fehlt)
    if not (a.bauen or a.probe is not None or a.openart is not None or a.da or a.geladen or a.fehlt or a.neu):
        print("Szenen: " + "; ".join(f"{k} {s.get('zeigt') or s['bild']}" for k, s in hk.szenen(d)))
        zeige(ok=True, warnungen=warn, woerter=sum(len(hk.woerter(s["text"])) for p in d["teile"] for s in p["stuecke"]), elevenlabs_rund=round(sum(map(schaetzung, alle))), openart_rund=0 if papier else SHORT_BLATT + len(hk.szenen(d)) * (SHORT_BILD + SHORT_SEK * 5.5))
        return 0
    if fehlt := [k for k in alle if not da(k)]:
        raise Fehler("Zuerst die Stimmen, es fehlt: " + " ".join(fehlt))
    pl = hook_plan(d, h)
    if englisch(a.folge):
        pl["abo"] = "Subscribe for more"
        for x in pl["texte"]:
            x["stelle"] = x["stelle"] and stelle_en(x["stelle"])
    ton = [h / f"{i}.mp3" for i in range(1, len(alle) + 1)]
    if papier:
        import papier as pp
        if not (o / "szenen.js").exists():
            raise Fehler("szenen.js fehlt: je Szene eine Funktion, Anleitung und Muster in northloom/papier/")
        try:
            if a.probe is not None:
                pp.probe(o, d, pl, ton, o / "hook_bogen.jpg", a.probe)
                print("Kontrollblatt: hook_bogen.jpg, je Szene ein Bild früh und eines spät" + (" (oder zu den genannten Sekunden)" if a.probe else "") + ". " + "; ".join(f"{s['k']} {s['t']:.1f}–{s['bis']:.1f} s" for s in pl["szenen"]))
                return 0
            bogen = pp.rendere(o, d, pl, ton, o / "short.mp4")
        except ValueError as e:
            raise Fehler(str(e))
        return hook_fertig(a, o, d, pl, bogen, kosten())
    if not a.bauen:
        if a.neu and a.openart is None:
            raise Fehler("--openart <OpenArt-Credits laut openart_account_get> angeben")
        return hook_openart(a, o, d, g, pl, merke)
    if g.get("szenen") != hook_teilung(d):
        raise Fehler("Einteilung der Szenen nach dem Bildkauf geändert. Alte Einteilung wiederherstellen.")
    clips = {s["k"]: g["openart"].get(f"V{s['k']}", {}) for s in pl["szenen"]}
    if fehlt := [k for k, v in clips.items() if not v.get("url") or not hook_datei(o, f"V{k}", v)]:
        raise Fehler("Es fehlen Clips: " + " ".join(fehlt))
    bogen = hk.rendere(pl, {k: o / f"clip/V{k}.mp4" for k in clips}, ton, o / "short.mp4")
    return hook_fertig(a, o, d, pl, bogen, kosten())


def hook_fertig(a, o, d, pl, bogen, kosten):
    """Gebauten Short prüfen, Kontrollblatt und Paket fürs Büro schreiben, nächste Schritte zeigen."""
    import hook as hk
    J = basis(a.folge)
    hk.kacheln(bogen, o / "hook_bogen.jpg")
    schreib(o / "short.json", {"folge": a.folge, "art": "hook", "von": 0, "bis": len(pl["saetze"]) - 1, "titel": d["titel"], "sprache": "en" if englisch(a.folge) else "de", "dauer": round(pl["lang"], 2), "genau": True, "saetze": pl["saetze"], **({"stil": "papier"} if papierstil(a.folge) else {})})
    fehler = pruefe_mp4(o / "short.mp4", pl["lang"])
    if fehler:
        raise Fehler("Short: " + "; ".join(fehler))
    short_paket(a.folge)
    lange = [f"Szene {s['k']} {s['laenge']:.1f} s" for s in pl["szenen"] if s["laenge"] > (4.5 if s["t"] < pl["wende"] else 7)]
    print(f"Short: {pl['lang']:.1f} s, {(o / 'short.mp4').stat().st_size / 1e6:.1f} MB. {kosten}. Ansehen: hook_bogen.jpg" + (f". Lange Einstellungen: {', '.join(lange)}" if lange else ""))
    pfade = [f"{o.relative_to(ROOT)}/{x}" for x in ("short.mp4", "short.json")]
    zeige(danach=[f'nl repo "{a.folge}: Short" --folge {a.folge} --teil {" ".join(pfade)}', *SHORT_SCHRITTE(a.folge), *([f'ArtifactData update collection "berichte" doc_id "{J}": ' + json.dumps({"openart": openart_kosten(LONG / J)})] if J != a.folge else [])])


def hook_flow(o):
    f = lies(o / "gen.json").get("flow") if (o / "gen.json").exists() else None
    if not f:
        raise Fehler("--flow <id> angeben (creative_create_flow)")
    return f


def pruefe_mp4(p, soll):
    v = lauf(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height", "-of", "csv=p=0", p]).stdout
    laut = re.search(r"max_volume: (-?[\d.]+)", lauf(["ffmpeg", "-hide_banner", "-i", p, "-vn", "-af", "volumedetect", "-f", "null", "-"]).stderr)
    return [t for ok, t in (("1080,1920" in v, "nicht 1080x1920"), ("audio" in v, "ohne Ton"), (abs(dauer(p) - soll) < 0.5, f"Länge {dauer(p):.1f} statt {soll}"), (laut and float(laut[1]) > -20, "zu leise")) if not ok]


def SHORT_SCHRITTE(folge):
    return [f"Werkzeug Artifact, genau ein Aufruf: action \"publish\", asset true, file_path = voller Pfad von {ort(folge).relative_to(ROOT)}/shortpaket.json, url = Adresse des Büros (steht in der Aufgabe) → Asset-ID",
            f'ArtifactData set collection "shorts" doc_id "{folge}": {{"asset":"<Asset-ID>","sha":"<sha aus nl repo>","zeit":"<UTC>"}}']


def dauer(p):
    return float(lauf(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]).stdout)


def starts(o, sz):
    t, out = KARTE, []
    for k, _ in sz:
        out.append(t)
        t += dauer(datei(o, "mp3", k)) + SZENE_EXTRA
    return out, t


def uhr(s):
    s = round(s)
    return f"{s // 60}:{s % 60:02d}"


def yt_titel(z, meta):
    if englisch(kennung(z)):
        la, name, wo = anzeige(z)
        return meta.get("titel") or next((t for t in (f"{name} – {wo} explained | The Story of Jesus, {la}", f"{name} – {wo} | The Story of Jesus, {la}") if len(t) <= 100), f"{name} | The Story of Jesus, {la}")
    was, ende = f"{stelle(z)} erklärt" if stelle(z) else "einfach erklärt", f" | Die Geschichte von Jesus, {label(z)}"
    lang = [f"{titel(z)} – {was}{ende}", *([f"{titel(z)} – {stelle(z)}{ende}"] if stelle(z) else []), titel(z) + ende]      # YouTube erlaubt 100 Zeichen
    return meta.get("titel") or next((t for t in lang if len(t) <= 100), lang[-1])


def yt_tags(z):
    if englisch(kennung(z)):
        _, name, wo = anzeige(z)
        return ["Bible", "Bible explained", "Berean Standard Bible", "Christian", "The Story of Jesus", *filter(None, [re.sub(r"\s*\d+(?::.*)?$", "", wo), wo, name])]
    buch = re.sub(r"\s*\d+(?:[,:].*)?$", "", stelle(z))
    return ["Bibel", "Bibel erklärt", "Lutherbibel" if luther(kennung(z)) else "Menge-Bibel", "christlich", "Die Geschichte von Jesus", *filter(None, [buch, titel(z)])]


def yt_text(z, meta, sz, st, kap=None):
    vor, nach = nachbarn(z)
    kap = [f"{uhr(t)} {n}" for t, n in kap or sn.marken((t, meta["kapitel"][k]) for (k, _), t in zip(sz, st) if k in meta["kapitel"])]
    if englisch(kennung(z)):
        t = [meta["kurztext"].strip(), "", "We are going through the whole Bible, chapter by chapter, painted like an old Bible storybook.", "",
             "Chapters:", *kap, "", f"Bible text: {uebersetzung(kennung(z))}.", *([f"Previous episode{'' if englisch(kennung(vor)) else ' (in German)'}: {url(vor)}"] if vor else []),
             f"Playlist: https://www.youtube.com/playlist?list={PLAYLIST}", *([f"Next episode: {meta['naechste_en']} ({stelle_en(stelle(nach))})."] if nach and meta.get("naechste_en") else []),
             "", "Subscribe so you don't miss an episode. God bless you!", "🌿 northloom-ch.com"]
        return f"TITEL:\n{yt_titel(z, meta)}\n\nBESCHREIBUNG:\n" + "\n".join(t) + "\n"
    t = [meta["kurztext"].strip(), "", "Wir gehen die ganze Bibel der Reihe nach durch – gemalt wie ein altes Bibelbuch.", "",
         "Kapitel:", *kap, "", f"Bibeltext: {uebersetzung(kennung(z))}."]
    if vor:
        t.append(f"Vorherige Folge: {url(vor)}")
    t.append(f"Playlist: https://www.youtube.com/playlist?list={PLAYLIST}")
    if nach:
        t.append(f"Nächste Folge: {titel(nach)}" + (f" ({stelle(nach)})." if stelle(nach) else "."))
    t += ["", "Abonniere den Kanal, damit du keine Folge verpasst. Gott segne dich!", "🌿 northloom-ch.com"]
    return f"TITEL:\n{yt_titel(z, meta)}\n\nBESCHREIBUNG:\n" + "\n".join(t) + "\n"


def bauen(a):
    o, z = LONG / a.folge, zeile(a.folge)
    sz, meta = szenen(o), lies(o / "meta.json")
    fehlt = [str(p) for k, s in sz for p in (datei(o, "mp3", k), datei(o, "subs", k), datei(o, "bild", k), *(datei(o, "bild", q) for q, _ in bildfolge(k, s)[1:]), *([datei(o, "bild", f"{k}v")] if "vers_img" in s else [])) if not p.exists()]
    fehlt += [f"meta.json:{k}" for k in ("kurztext", "kapitel", "thumb_szene") if k not in meta]
    if (o / "gen.json").exists():
        fehlt += [f"{k} (beauftragt, zuerst «nl laden»)" for k, v in lies(o / "gen.json")["jobs"].items() if not v.get("da")]
    if fehlt:
        raise Fehler("Es fehlt: " + ", ".join(fehlt))
    schnitt_anpassen(o)
    mp4, (kt, ke) = f"{a.folge}.mp4", karten(z)
    rel = lambda art, k: str(datei(o, art, k).relative_to(o))
    viele = any(ist_bewegt(s) for _, s in sz)
    vv, cl = verse(o, z, sz), {} if a.nur_vorschau or viele else clips_fertig(o, sz)
    roh, hart = clips_roh(o, sz) if viele and not a.nur_vorschau else {}, harte_wechsel(sz) if viele else set()
    plan_ = {k: schuesse(o, k, s, vv.get(k, ()), k in hart) for k, s in sz if ist_bewegt(s)}
    wo = lambda k: [t - 0.7 for _, t, *_ in plan_[k][1:]]
    dazu = lambda k: {**({"verse": vv[k]} if k in vv else {}), **({"clip": cl[k]} if k in cl else {}), **({"hart": True} if k in hart else {}),
                      **({"bilder": bilder_fuer(o, k, plan_[k], roh), "cues": cues_teilen(lies(datei(o, "subs", k)), lies(datei(o, "woerter", k)), wo(k))} if k in plan_ else {})}
    ep = {"out": mp4, "style": "oil", **({"fps": 24, "crf": 18} if viele else {}), "title": {"series": kt["l1"], "episode": kt["l2"], "ref": kt["l3"]}, "end": ke,
          "scenes": [{"audio": rel("mp3", k), "image": rel("bild", k), "subs": rel("subs", k), **dazu(k)} for k, _ in sz]}
    st, ende = starts(o, sz)
    kap = None
    if (o / "schnitt.json").exists():           # vom Besitzer im Büro geschnitten
        li, mat = lies(o / "schnitt.json"), material(o, sz)
        fehler, _ = sn.pruefe(li, mat)
        if fehler:
            raise Fehler("Schnittliste passt nicht zum Material: " + "; ".join(fehler))
        zt, ende, _ = sn.zeiten(li, mat)
        st, kap = [x["start"] for x in zt], sn.kapitel(li, mat, meta["kapitel"])
        t, e = {**kt, **(li.get("titel") or {})}, {**ke, **(li.get("ende") or {})}
        ep.update(title={"series": t["l1"], "episode": t["l2"], "ref": t["l3"], "dauer": t.get("dauer", KARTE)}, end={"dauer": KARTE, **e},
                  musik=li.get("musik", 1), stimme=li.get("stimme", 1),
                  scenes=[{"audio": rel("mp3", c["szene"]), "image": rel("bild", c.get("bild") or c["szene"]), "von": c["von"], "bis": c["bis"], "uebergang": c["uebergang"],
                           "cues": (cues_teilen(sn.cues(c, mat), [[[t, a - c["von"], b - c["von"]] for t, a, b in w] for w in lies(datei(o, "woerter", c["szene"]))], [t - c["von"] for t in wo(c["szene"])]) if c["szene"] in plan_ and not c.get("bild") else sn.cues(c, mat)) if li.get("untertitel", True) else [],
                           **({"bilder": bilder_fuer(o, c["szene"], plan_[c["szene"]], roh, c["von"], c["bis"], x["vor"], vv.get(c["szene"], ()))} if c["szene"] in plan_ and not c.get("bild") else {}), **({"verse": q} if (q := verse_im(vv.get(c["szene"], []), c["von"], c["bis"])) else {}), **({"clip": cl[b]} if (b := c.get("bild") or c["szene"]) in cl else {}),
                           **{n: x[n] for n in ("vor", "nach", "wisch", "weiter", "z0", "z1")}} for c, x in zip(li["clips"], zt)])
    ep["vers_zeiten"] = [[round(t + s.get("vor", 0.7) + v["a"], 2), round(t + s.get("vor", 0.7) + v["b"], 2)] for t, s in zip(st, ep["scenes"]) for v in s.get("verse", [])]     # im Video; für Shorts und Kontrollbild
    versz, ep_szenen = ep["vers_zeiten"], ep["scenes"]
    schreib(o / "episode.json", ep)
    (o / "youtube.txt").write_text(yt_text(z, meta, sz, st, kap), encoding="utf-8")
    ep = LONG / "episode2.py"
    lauf([sys.executable, ep, "episode.json", "4,6,8"], cwd=o)
    if not a.nur_vorschau:
        (o / "bewegung_stand.json").unlink(missing_ok=True)
        lauf([sys.executable, ep, "episode.json"], cwd=o)
        if (o / "bewegung_stand.json").exists():
            print("Bewegung:", (o / "bewegung_stand.json").read_text())
        material_speichern(a.folge)
        (o / "szenen").mkdir(exist_ok=True)     # klein, fürs spätere Thumbnail aus dem Büro
        for k, _ in sz:
            lauf(["ffmpeg", "-y", "-v", "error", "-i", datei(o, "bild", k), "-vf", "scale=1280:720", "-q:v", "4", f"szenen/{k}.jpg"], cwd=o)
        auf_groesse(o, mp4)
    lauf([sys.executable, LONG / "make_thumb.py", rel("bild", meta["thumb_szene"]), "thumb.jpg", *thumb_args(z, anzeige(z)[1], meta.get("spiegeln"))], cwd=o)
    bogen(o, mp4, st, ende, a.nur_vorschau)
    if plan_ and not a.nur_vorschau:            # jedes Gemälde einmal, aus der Mitte seiner Zeit
        bilder = []
        for t, s in zip(st, ep_szenen):
            x = s.get("bilder") or []
            ende_ = s.get("vor", 0.7) + (s["bis"] - s["von"] if "von" in s else dauer(o / s["audio"]))
            for i, y in enumerate(x):
                e = x[i + 1]["t"] if i + 1 < len(x) else ende_
                frei = [e - 0.3, (y["t"] + e) / 2, y["t"] + 1.0]
                im = [p for p in frei if not any(v["a"] - 0.5 < p - s.get("vor", 0.7) < v["b"] + 0.9 for v in s.get("verse", []))]
                if e - y["t"] > 0.3 and im:
                    bilder.append(o / f"still_b{len(bilder):03d}.jpg")
                    lauf(["ffmpeg", "-y", "-v", "error", "-ss", f"{t + im[-1 if len(im) < 3 else 1]:.2f}", "-i", o / mp4, "-frames:v", "1", bilder[-1]])
        for n in range(0, len(bilder), 20):
            kacheln(bilder[n:n + 20], o / f"kontrollbogen_bilder_{n // 20 + 1}.jpg")
        for b in bilder:
            b.unlink()
        print(f"Alle Gemälde im Video: {o}/kontrollbogen_bilder_*.jpg ansehen")
    if versz and not a.nur_vorschau:
        bilder = []
        for i, (x, y) in enumerate(versz):
            bilder.append(o / f"still_v{i:02d}.jpg")
            lauf(["ffmpeg", "-y", "-v", "error", "-ss", f"{(x + y) / 2:.2f}", "-i", o / mp4, "-frames:v", "1", bilder[-1]])
        kacheln(bilder, o / "kontrollbogen_verse.jpg")
        for b in bilder:
            b.unlink()
        print(f"Verse zum Mitlesen: {o / 'kontrollbogen_verse.jpg'} ansehen")
    print(f"gebaut: {o / 'kontrollbogen.jpg'} ansehen (Reihenfolge: Titel 4/6/8 s, Thumbnail, Szenen, Endkarte)")


def kacheln(bilder, ziel, breit=4):
    ein, filt = [], ""
    for i, b in enumerate(bilder):
        ein += ["-i", b]
        filt += f"[{i}:v]scale=480:270,setsar=1,format=yuvj420p[v{i}];"
    if len(bilder) == 1:
        return lauf(["ffmpeg", "-y", "-v", "error", *ein, "-vf", "scale=480:270", "-frames:v", "1", "-update", "1", ziel])
    lage = "|".join(f"{(i % breit) * 480}_{(i // breit) * 270}" for i in range(len(bilder)))
    filt += "".join(f"[v{i}]" for i in range(len(bilder))) + f"xstack=inputs={len(bilder)}:layout={lage}:fill=black"
    lauf(["ffmpeg", "-y", "-v", "error", *ein, "-filter_complex", filt, "-frames:v", "1", "-update", "1", ziel])


def bogen(o, mp4, st, ende, nur_vorschau):
    """Ein einziges Kontrollbild statt vieler: spart Bild-Tokens."""
    bilder = [o / f"prev_{n}.jpg" for n in (4, 6, 8)] + [o / "thumb.jpg"]
    if not nur_vorschau:
        grenzen = st[1:] + [ende]
        zeiten = [b - 3.2 for b in grenzen] + [dauer(o / mp4) - 4]
        for i, t in enumerate(zeiten):
            p = o / f"still_{i:02d}.jpg"
            lauf(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.2f}", "-i", o / mp4, "-frames:v", "1", p])
            bilder.append(p)
    kacheln(bilder, o / "kontrollbogen.jpg")
    for b in o.glob("still_*.jpg"):
        b.unlink()


# ---------------------------------------------------------------- Prüfen

def texte(x):
    if isinstance(x, str):
        yield x
    elif isinstance(x, dict):
        for v in x.values():
            yield from texte(v)
    elif isinstance(x, list):
        for v in x:
            yield from texte(v)


def yt_lesen(p):
    m = re.search(r"TITEL:\s*\n(.+?)\n\s*\nBESCHREIBUNG:\s*\n(.*)", Path(p).read_text(encoding="utf-8"), re.S)
    if not m:
        raise Fehler(f"{p}: TITEL/BESCHREIBUNG nicht gefunden")
    return m[1].strip(), m[2].strip()


# (Gruppe, Punkt, woran man seine Meldungen erkennt). Der erste Treffer zählt, der letzte Punkt fängt alles Übrige auf.
PUNKTE = [("YouTube-Texte", "Titel höchstens 100 Zeichen", r"^YouTube-Titel"), ("YouTube-Texte", "Beschreibung mit Shop-Hinweis", r"^Beschreibung|Shop-Fussnote"),
          ("YouTube-Texte", "Kein ß, kein @", r"^youtube\.txt"), ("YouTube-Texte", "Thumbnail unter 2 MB", r"^thumb"),
          ("Bild und Ton", "Full HD", r"^Format"), ("Bild und Ton", "Länge", r"^Video "), ("Bild und Ton", "Dateigrösse", r"^mp4"),
          ("Bild und Ton", "Lautstärke", r"^Ton-Maximum"), ("Bild und Ton", "Keine Stille über 3 Sekunden", r"Stille über"),
          ("Bild und Ton", "Untertitel wie gesprochen", r"Untertitel"), ("Bild und Ton", "Kapitelzeiten", r"^Kapitelzeiten"),
          ("Skript und Bibelverse", "Bibelverse wörtlich", r"wortgleich|Vers ohne|Hans liest|Bibelstelle"), ("Skript und Bibelverse", "Kein ß, kein @ im Skript", r"ß statt|@-Handle"),
          ("Skript und Bibelverse", "Wir-Form", r"Wir-Form"), ("Skript und Bibelverse", "Gebet am Schluss", r"Gebet"), ("Skript und Bibelverse", "Aufbau der Szenen", r"")]
SICHT = {"titel": "Titel und Endkarte lesbar", "gesichter": "Gesichter sauber", "schrift": "Keine Schrift im Bild", "kleidung": "Alle bekleidet", "jesus": "Jesus nie mit Gesicht",
         "gewalt": "Keine Gewalt im Detail", "botschaft": "Botschaft im Zentrum", "konfession": "Keine Konfession", "hook": "Starker Anfang", "segen": "Gebet und Segen"}


def punkte(fehler, warn, werte, offen=()):
    """Checkliste fürs Büro: [Gruppe, Punkt, ok | warnung | fehler | offen, Messwert oder Meldung]."""
    aus = {name: [] for _, name, _ in PUNKTE}
    for art, liste in (("fehler", fehler), ("warnung", warn)):
        for m in liste:
            aus[next(n for _, n, muster in PUNKTE if re.search(muster, m))].append((art, m))
    return [[g, n, "offen", ""] if n in offen and not aus[n] else [g, n, aus[n][0][0] if aus[n] else "ok",
             aus[n][0][1][:140] + (f" (und {len(aus[n]) - 1} weitere)" if len(aus[n]) > 1 else "") if aus[n] else werte.get(n, "")] for g, n, _ in PUNKTE]


def sicht(a):
    """Urteil der Sichtprüfung festhalten: alle Punkte, je «punkt=ok», «punkt=warnung:Grund» oder «punkt=fehler:Grund»."""
    d = {}
    for x in a.urteile:
        k, _, w = x.partition("=")
        z, _, grund = w.partition(":")
        if k not in SICHT or z not in ("ok", "warnung", "fehler") or z != "ok" and not grund.strip():
            raise Fehler(f"Sichtprüfung «{x}» ungültig. Punkte: {' '.join(SICHT)}")
        d[k] = [z, grund.strip()[:140]]
    if set(d) != set(SICHT):
        raise Fehler("Sichtprüfung unvollständig, es fehlen: " + " ".join(k for k in SICHT if k not in d))
    o = LONG / a.folge
    schreib(o / "sicht.json", {"mp4": abdruck(o / f"{a.folge}.mp4"), "punkte": d})
    schlecht = [k for k, v in d.items() if v[0] == "fehler"]
    print("Sichtprüfung gespeichert" + (f", nicht bestanden: {' '.join(schlecht)}. Nicht hochladen." if schlecht else ""))
    return bool(schlecht)


def openart_kosten(o):
    """OpenArt-Credits einer Folge: Clips, ihr Short und zusätzliche Shorts aus dem Büro."""
    oa = lambda l: sum(v.get("credits", 0) + v.get("vorher", 0) for v in l)
    s = lambda p: oa(lies(p / "hook_gen.json").get("openart", {}).values()) if (p / "hook_gen.json").exists() else 0
    return {"clips": oa(clip_stand(o).values()), "short": s(o), **({"zusatz": n} if (n := s(o / "en") + s(o / "de")) else {})}


def bericht(a):
    """Kosten und Prüfliste einer Folge als ein Aufruf fürs Büro. Kostet nichts, ändert nichts."""
    o, z = LONG / a.folge, zeile(a.folge)
    lade = lambda n: lies(o / n) if (o / n).exists() else {}
    g, p, s = lade("gen.json"), lade("pruefung.json"), lade("sicht.json")
    mp4 = abdruck(o / f"{a.folge}.mp4") if (o / f"{a.folge}.mp4").exists() else ""
    d = {"folge": a.folge, "zeit": jetzt().isoformat(timespec="seconds"), "plan": g.get("plan") or int(z[CREDITS]), "gemessen": a.gemessen, "szenen": [], "fehlt": 0,
         "punkte": p.get("punkte", []), "alt": bool(p) and p.get("mp4") != mp4, "nachtraeglich": bool(p.get("nachtraeglich")), "minuten": p.get("minuten"),
         "sicht": [[SICHT[k], *v] for k, v in s.get("punkte", {}).items()], "sicht_alt": bool(s) and s.get("mp4") != mp4}
    d["openart"] = openart_kosten(o)
    if g.get("jobs"):
        summe = {}
        for k, v in g["jobs"].items():
            summe.setdefault(k[:2], [0, 0])[0 if k.endswith("_bild") else 1] += v.get("credits", 0) + v.get("vorher", 0)
        d.update(gemessen=round(verbraucht(g)), szenen=[[k, *map(round, v)] for k, v in sorted(summe.items())], fehlt=sum("credits" not in v for v in g["jobs"].values()))
    zeige(tool="ArtifactData", args={"action": "set", "url": "<Adresse des Büros aus der Aufgabe>", "collection": "berichte", "doc_id": a.folge, "data": d})


def pruefen(a):
    o, z = LONG / a.folge, zeile(a.folge)
    sz, mp4, geschnitten = szenen(o), o / f"{a.folge}.mp4", (o / "schnitt.json").exists()
    nach = getattr(a, "nachtraeglich", False)      # alte Folgen: anderes Skriptformat, Ton und Untertitel pro Szene gibt es nicht mehr
    fehler, warn, *_ = ([], []) if nach else pruefe_skript(z, sz)
    fehler = [f for f in fehler if not f.startswith("geschätzt")]     # hier zählt die echte Länge
    warn = [w for w in warn if not w.startswith("geschätzt")]
    info = json.loads(lauf(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", mp4]).stdout)
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), {})
    au = next((s for s in info["streams"] if s["codec_type"] == "audio"), {})
    d = float(info["format"]["duration"])
    if (v.get("codec_name"), v.get("width"), v.get("height"), au.get("codec_name")) != ("h264", 1920, 1080, "aac"):
        fehler.append(f"Format {v.get('codec_name')} {v.get('width')}x{v.get('height')} {au.get('codec_name')} statt h264 1920x1080 aac")
    if d > MAX_SEK + 30:
        fehler.append(f"Video {d / 60:.1f} Min, erlaubt sind 12")
    elif d < (60 if geschnitten else 300):
        fehler.append(f"Video nur {d / 60:.1f} Min: da fehlt etwas")
    elif not MIN_SEK - 30 <= d <= MAX_SEK:
        warn.append(f"Video {d / 60:.1f} Min (Ziel 8–12)")
    soll_ende = d if nach else sn.zeiten(lies(o / "schnitt.json"), material(o, sz))[2] if geschnitten else starts(o, sz)[1] + KARTE
    if abs(soll_ende - d) > 3:
        warn.append(f"Kapitelzeiten evtl. verschoben: gerechnet {soll_ende:.0f} s, Video {d:.0f} s")
    if mp4.stat().st_size > MAX_MB * 1e6:
        fehler.append(f"mp4 über {MAX_MB} MB")
    m = re.search(r"max_volume:\s*(-?[\d.]+)", lauf(["ffmpeg", "-hide_banner", "-i", mp4, "-vn", "-af", "volumedetect", "-f", "null", "-"]).stderr)
    if not m or float(m[1]) > -3:
        fehler.append(f"Ton-Maximum {m[1] if m else '?'} dB (höchstens -3)")
    for k, s in [] if nach else sz:
        # Die Pad-Musik verdeckt Stille im fertigen Video, darum an der Sprachspur messen
        if "silence_start" in lauf(["ffmpeg", "-hide_banner", "-i", datei(o, "mp3", k), "-af", "silencedetect=n=-45dB:d=3", "-f", "null", "-"]).stderr:
            fehler.append(f"{k}: Stille über 3 s")
        sub = " ".join(texte(lies(datei(o, "subs", k))))
        if "[" in sub or "ß" in sub:
            fehler.append(f"{k}: Regie-Tag oder ß im Untertitel")
        soll = woerter(" ".join(ohne_tags(p["vo"]) for p in s["parts"]))
        if SequenceMatcher(None, soll, woerter(sub), autojunk=False).ratio() < 0.97:
            fehler.append(f"{k}: Untertitel weichen vom Sprechtext ab")
    titel, text = yt_lesen(o / "youtube.txt")
    if len(titel) > 100:
        fehler.append(f"YouTube-Titel {len(titel)} Zeichen (höchstens 100): in meta.json «titel» setzen")
    if len(text.encode()) > 5000:
        fehler.append("Beschreibung über 5000 Bytes (Umlaute zählen doppelt)")
    if re.search(r"[@ß<>]", titel + text):
        fehler.append("youtube.txt: @-Handle, ß oder spitze Klammer")
    if "northloom-ch.com" not in text:
        fehler.append("youtube.txt: Shop-Fussnote fehlt")
    if (o / "thumb.jpg").stat().st_size > 2e6:
        fehler.append("thumb.jpg über 2 MB")
    werte = {"Titel höchstens 100 Zeichen": f"{len(titel)} Zeichen", "Thumbnail unter 2 MB": f"{(o / 'thumb.jpg').stat().st_size / 1e6:.1f} MB", "Full HD": f"{v.get('width')}x{v.get('height')}",
             "Länge": f"{d / 60:.1f} Minuten", "Dateigrösse": f"{mp4.stat().st_size / 1e6:.0f} MB", "Lautstärke": f"höchstens {m[1]} dB" if m else "", "Aufbau der Szenen": f"{len(sz)} Szenen"}
    offen = ("Keine Stille über 3 Sekunden", "Untertitel wie gesprochen", "Kapitelzeiten", *(n for g, n, _ in PUNKTE if g.startswith("Skript"))) if nach else ()
    schreib(o / "pruefung.json", {"ok": not fehler and not nach, "nachtraeglich": nach, "minuten": round(d / 60, 1), "punkte": punkte(fehler, warn, werte, offen), "mp4": abdruck(mp4), "text": abdruck(o / "youtube.txt")})
    zeige(ok=not fehler, fehler=fehler, warnungen=warn, minuten=round(d / 60, 1))
    return bool(fehler)


# ---------------------------------------------------------------- Repo + Upload

def nochmal(tu, mal=3):
    """GitHub antwortet manchmal kurz mit einem Fehler."""
    for i in range(1, mal + 1):
        try:
            return tu()
        except (Fehler, json.JSONDecodeError):
            if i == mal:
                raise
            time.sleep(float(os.environ.get("NL_PAUSE", 4)) * i)


def mergen(nr):
    try:
        me = json.loads(lauf(["gh", "api", "-X", "PUT", f"repos/{REPO}/pulls/{nr}/merge", "-f", "merge_method=merge"]).stdout)
    except Fehler:                              # vielleicht hat es geklappt und nur die Antwort fehlt
        x = json.loads(lauf(["gh", "api", f"repos/{REPO}/pulls/{nr}"]).stdout)
        if not x.get("merged"):
            raise
        me = {"merged": True, "sha": x["merge_commit_sha"]}
    if not me.get("merged"):
        raise Fehler(f"PR {nr} nicht gemergt: {me}")
    return me


def repo(a):
    git = lambda *c: lauf(["git", "-C", ROOT, *c]).stdout.strip()
    if git("diff", "--cached", "--name-only"):
        raise Fehler("Im Git-Index liegt schon etwas. Zuerst klären.")
    if a.folge:
        wo = ort(a.folge)
        namen = [f"{a.folge}.mp4", "thumb.jpg", "youtube.txt", "episode.json", "new_scenes.json", "meta.json", "gen.json", "bewegung.json",
                 *(f"{d}/{p.name}" for d in ("szenen", "material", "hook") for p in sorted((wo / d).glob("*.*")))]
        namen = [n for n in namen if n != "bewegung.json" or (wo / n).exists()]
        namen += [n for n in ("stand.json", "schnitt.json", "pruefung.json", "sicht.json", "upload.json", "clips.json", "clips_stand.json", "hook.json", "hook_gen.json", "szenen.js") if (wo / n).exists()]
        if a.teil:
            namen = [n for n in namen if (wo / n).exists() and not n.endswith(".mp4")]
        pfade = [f"{wo.relative_to(ROOT)}/{n}" for n in namen]
    else:
        pfade = a.pfade
    pfade = [*dict.fromkeys([*pfade, *a.pfade])]
    if not pfade:
        raise Fehler("--folge oder Pfade angeben")
    pr, sha = speichern(pfade, a.nachricht + ("\n\n" + "\n".join(a.zusatz) if a.zusatz else ""), a.fuss)
    zeige(**({"pr": pr} if pr else {"hinweis": "war schon gespeichert"}), sha=sha)       # vor dem Pull: der SHA darf nie verloren gehen
    lauf(["git", "-C", ROOT, "pull", "--ff-only", "origin", "main"])


def speichern(pfade, nachricht, fuss=""):
    """Dateien über Branch und PR nach main. Gibt (PR, SHA) zurück; ist dort schon alles gleich: (None, SHA von main)."""
    git = lambda *c: lauf(["git", "-C", ROOT, *c]).stdout.strip()
    git("fetch", "origin", "main")
    zweig = f"claude/nl-{time.time_ns() // 10**6}"     # geplante Läufe dürfen evtl. nur claude/… pushen
    git("checkout", "-b", zweig, "origin/main")
    drin = fertig = False
    try:
        git("add", "--", *pfade)
        if not git("diff", "--cached", "--name-only"):
            fertig = True
            return None, git("rev-parse", "origin/main")
        git("commit", "-m", nachricht)
        drin = True
        nochmal(lambda: git("push", "-u", "origin", zweig))
        pr = nochmal(lambda: json.loads(lauf(["gh", "api", f"repos/{REPO}/pulls", "-f", f"title={nachricht.splitlines()[0]}", "-f", f"head={zweig}", "-f", "base=main", "-f", f"body={fuss}"]).stdout))
        me = nochmal(lambda: mergen(pr["number"]))
        fertig = True
    except (Fehler, json.JSONDecodeError, KeyError) as e:
        raise Fehler(f"{e}\nNichts verloren: die Dateien liegen wieder im Ordner{f' und auf dem Zweig {zweig}' if drin else ''}. Denselben Befehl nochmals ausführen. Kommt derselbe Fehler nochmals: aufhören, nichts von Hand mit git lösen, Push an den Besitzer mit diesem Text.")
    finally:
        if not fertig:
            git("reset", "-q")
        git("checkout", "main")
        if drin and not fertig:                 # der Wechsel nach main nimmt die Dateien sonst mit weg
            git("checkout", zweig, "--", *pfade)
            git("reset", "-q")
    return pr["number"], me["sha"]


def tageswechsel(t=None):
    """Nächste Mitternacht in Kalifornien: dann zählt das YouTube-Tageslimit neu (09:00, im März zwei Wochen lang 08:00)."""
    la = ZoneInfo("America/Los_Angeles")
    return dt.datetime.combine((t or jetzt()).astimezone(la).date() + dt.timedelta(days=1), dt.time(), la).astimezone(TZ)


def upload(a):
    """Argumente für youtube_upload_video, genau einmal pro Folge."""
    o, z = LONG / a.folge, zeile(a.folge)
    p = lies(o / "pruefung.json") if (o / "pruefung.json").exists() else {}
    if not p.get("ok") or p["mp4"] != abdruck(o / f"{a.folge}.mp4") or p["text"] != abdruck(o / "youtube.txt"):
        raise Fehler("«nl.py pruefen» fehlt, ist nicht bestanden oder veraltet.")
    if not a.sicht_ok:
        raise Fehler("Zuerst unabhängige Sichtprüfung, dann --sicht-ok.")
    s = lies(o / "sicht.json") if (o / "sicht.json").exists() else {}
    if s.get("mp4") == p["mp4"] and any(v[0] == "fehler" for v in s["punkte"].values()):
        raise Fehler("Die Sichtprüfung dieses Videos hat Fehler gefunden.")
    if not re.fullmatch(r"[0-9a-f]{40}", a.sha):
        raise Fehler("--sha muss der volle Merge-SHA sein.")
    wann, tag = termin(z)
    if not tag <= jetzt().date() <= wann.date() and not stand(a.folge).get("frei"):
        raise Fehler(f"{a.folge} ist für {z[DATUM]} geplant, nicht für heute.")
    warten = einstellungen()["freigabe"] == "warten"
    if stand(a.folge).get("frei") and jetzt() > wann - dt.timedelta(minutes=10):
        warten = True                           # Termin verstrich, während der Besitzer prüfte: Termin setzt er im Büro
    if not warten and jetzt() > wann - dt.timedelta(minutes=10):
        raise Fehler(f"{wann:%H:%M} ist vorbei oder zu nah. Besitzer fragen.")
    if stand(a.folge).get("wartet"):
        raise Fehler(f"{a.folge} wartet auf den Besitzer ({stand(a.folge)['wartet']}). Nicht hochladen.")
    marke = ROOT / ".git" / f"nl-upload-{a.folge}"      # derselbe Container: gilt auch, wenn der Pull nach dem Vormerken ausfiel
    lief = [lies(p) for p in (o / "upload.json", marke) if p.exists()]
    if lief and not a.fehlt:
        raise Fehler("Upload-Aufruf wurde schon ausgegeben. Auf YouTube nachsehen, NICHT wiederholen. Nur wenn get_data die Folge sicher nicht zeigt: --fehlt.")
    if lief and (her := jetzt() - max(dt.datetime.fromisoformat(x.get("zeit", "2026-01-01T00:00+01:00")) for x in lief)) < dt.timedelta(hours=1):
        raise Fehler(f"Der letzte Aufruf ist erst {her.total_seconds() // 60:.0f} Minuten her, YouTube zeigt ihn vielleicht noch nicht. Nach einer Stunde get_data nochmals lesen.")
    neu = tageswechsel()
    if neu - jetzt() < dt.timedelta(hours=2):   # der Upload von gestern zählt noch: kurz warten statt am Tageslimit scheitern
        raise Fehler(f"Noch nicht hochladen, das Tageslimit springt um {neu:%H:%M} um. Im Hintergrund `sleep {int((neu - jetzt()).total_seconds()) + 90}`, dann denselben Befehl nochmals.")
    kopf, text = yt_lesen(o / "youtube.txt")
    tags = yt_tags(z)
    vorher = (o / "upload.json").read_text(encoding="utf-8") if (o / "upload.json").exists() else None
    schreib(o / "upload.json", {"sha": a.sha, "warten": warten, "zeit": jetzt().isoformat(timespec="minutes")})
    if (ROOT / ".git").exists():                # zuerst merken, dann aufrufen: stirbt der Lauf, lädt der nächste nichts doppelt hoch
        try:
            merke = (o / "upload.json").read_text(encoding="utf-8")
            speichern([str((o / "upload.json").relative_to(ROOT))], f"{a.folge}: Upload beginnt")
        except Fehler as e:
            (o / "upload.json").unlink(missing_ok=True) if vorher is None else (o / "upload.json").write_text(vorher, encoding="utf-8")
            raise Fehler(f"Noch nicht hochladen, der Upload liess sich nicht im Repo vormerken: {e}")
        try:
            nochmal(lambda: lauf(["git", "-C", ROOT, "pull", "--ff-only", "origin", "main"]))
        except Fehler:                          # die Vormerkung ist auf main, nur der Ordner hinkt nach: der Aufruf gilt trotzdem
            pass
        marke.write_text(merke, encoding="utf-8")
    zeige(tool="youtube_upload_video", args=dict(
        account=KONTO, video_url=f"https://raw.githubusercontent.com/{REPO}/{a.sha}/northloom/longform/{a.folge}/{a.folge}.mp4",
        title=kopf, description=text, tags=tags, category_id="27", made_for_kids=False, privacy_status="private", **({} if warten else {"publish_at": wann.isoformat()})),
          **({"hinweis": "Wartet auf Freigabe im Büro: privat ohne Termin hochladen, Büro-Meldung «wartet»"} if warten else {}))


def nachher(a):
    """Thumbnail, Playlist, Link in der vorherigen Folge; Planzeile abschliessen."""
    o, z = LONG / a.folge, zeile(a.folge)
    if not re.fullmatch(r"[\w-]{11}", a.video_id):
        raise Fehler("Video-ID ungültig")
    if (ROOT / ".git").exists():                # der Plan kann sich während der Produktion geändert haben (Auftrag aus dem Büro)
        lauf(["git", "-C", ROOT, "pull", "--ff-only", "origin", "main"])
        z = zeile(a.folge)
    hoch = lies(o / "upload.json") if (o / "upload.json").exists() else {"warten": einstellungen()["freigabe"] == "warten", "sha": lauf(["git", "-C", ROOT, "rev-parse", "origin/main"]).stdout.strip()}
    warten, sha, link = hoch.get("warten", False), hoch["sha"], f"https://www.youtube.com/watch?v={a.video_id}"
    zeige(tool="youtube_update_video_thumbnail", args=dict(account=KONTO, video_id=a.video_id,
          image_url=f"https://raw.githubusercontent.com/{REPO}/{sha}/northloom/longform/{a.folge}/thumb.jpg"))
    zeige(tool="youtube_add_video_to_playlist", args=dict(account=KONTO, playlist_id=PLAYLIST, video_id=a.video_id))
    vor, _ = nachbarn(z)
    spaeter = warten or termin(z)[0].date() > jetzt().date()     # Link erst, wenn das Video bald sichtbar ist
    if spaeter:
        print("Vorherige Folge: Link noch nicht setzen, das Video ist noch privat")
    elif vor:
        zeige(tool="get_data", args=dict(connector="youtube", accounts=[KONTO], fields=["video", "video_description"], date_preset="last_30dT"),
              danach=f"Antwort als Datei speichern, dann: nl link {kennung(vor)} {link} --text <Datei>")
    daten = lies(PLAN)
    for x in daten:
        if isinstance(x, list) and x == z:
            x[STATUS] = f"{'hochgeladen (wartet auf Freigabe)' if warten else 'veröffentlicht'} {jetzt():%d.%m.%Y} {link}"
            kosten = a.credits or round(verbraucht(lies(o / "gen.json"))) if (o / "gen.json").exists() else a.credits
            if kosten:
                x[CREDITS] = kosten
    schreib(PLAN, daten)
    print("Planzeile gesetzt. Jetzt: nl.py repo \"Plan: " + a.folge + "\" northloom/longform/plan_year1.json")


def link(a):
    """«Nächste Folge» in der Beschreibung setzen. Grundlage ist die Beschreibung auf YouTube: Änderungen des Besitzers bleiben."""
    vid = re.search(r"[\w-]{11}$", url(zeile(a.folge)) or "")
    if not vid or not re.fullmatch(r"https://www\.youtube\.com/watch\?v=[\w-]{11}", a.ziel):
        raise Fehler("Folge ohne Video oder Link ungültig")
    d = ab._json(a.text)
    text = next((x["video_description"] for x in ab._suche(d, lambda x: "video_description" in x) or [] if str(x.get("video", ""))[-11:] == vid[0]), None)
    if not text:
        print("Beschreibung nicht gefunden: Link weglassen, in der Meldung erwähnen")
        return 1
    neu = f"{'Next episode' if englisch(a.folge) else 'Nächste Folge'}: {a.ziel}"
    t, n = re.subn(r"^(?:Nächste Folge|Next episode):.*$", neu, text, count=1, flags=re.M)
    t = t if n else f"{text}\n{neu}"
    if len(t.encode()) > 5000 or t == text:
        print("Nichts zu tun")
        return 0
    zeige(tool="youtube_update_video_details", args=dict(account=KONTO, video_id=vid[0], description=t))


# ---------------------------------------------------------------- Ablage im Studio und Schnitt fertiger Videos

BILDAUFTRAG = dict(model_id="gpt-image-2.5-sunburst", model_parameters={"quality": "medium", "aspect_ratio": "16:9", "resolution": "1K"})


def aus_dem_video(folge):
    """Folge 1 bis 4 (und jede ohne gespeichertes Material): Standbild und Ton jeder Szene aus dem fertigen Video holen, einmal."""
    o, ziel = LONG / folge, LONG / folge / "ablage"
    s, _ = short_saetze(folge)
    ziel.mkdir(exist_ok=True)
    for k in dict.fromkeys(x["szene"] for x in s):
        a, b = min(x["a"] for x in s if x["szene"] == k), max(x["b"] for x in s if x["szene"] == k)
        if not (ziel / f"{k}.jpg").exists():
            lauf(["ffmpeg", "-y", "-v", "error", "-ss", (a + b) / 2, "-i", o / f"{folge}.mp4", "-frames:v", "1", "-q:v", "3", ziel / f"{k}.jpg"])
        if not (ziel / f"{k}.mp3").exists():
            lauf(["ffmpeg", "-y", "-v", "error", "-ss", max(0, a - 0.1), "-t", b - a + 0.3, "-i", o / f"{folge}.mp4", "-vn", "-ac", "1", "-b:a", "128k", ziel / f"{k}.mp3"])


def ablage_dateien(folge):
    """Alles, was zu einer Folge erzeugt wurde: {Kennung: (Art, Name, Funktion -> Datei in voller Qualität)}. Kennungen siehe film.py."""
    o, aus = LONG / folge, {}
    kap = lies(o / "meta.json").get("kapitel", {}) if (o / "meta.json").exists() else {}
    wo = lambda n: next((p for p in (o / "material" / n, o / "ablage" / n) if p.exists()), None)
    ks = sorted({p.name[:2] for d in ("material", "ablage") for p in (o / d).glob("[0-9][0-9].jpg")})
    nenne = lambda k: f"Szene {int(k)}" + (f", {kap[k]}" if kap.get(k) else "")
    for k in ks:
        for q, n, art, zusatz in ((f"b{k}", f"{k}.jpg", "bild", ""), (f"b{k}v", f"{k}v.jpg", "bild", " (Vers)"), (f"s{k}", f"{k}.mp3", "stimme", "")):
            if wo(n):
                aus[q] = (art, nenne(k) + zusatz, lambda p=wo(n): p)
        for b in "bcdefghijklmnopqrstuwxyz":    # weitere Gemälde der Szene
            if wo(f"{k}{b}.jpg"):
                aus[f"b{k}{b}"] = ("bild", f"{nenne(k)}, Bild {ord(b) - 96}", lambda p=wo(f"{k}{b}.jpg"): p)
    st = clip_stand(o)
    for k in sorted(st):
        if st[k].get("url") and not st[k].get("weg"):
            aus[f"v{k}"] = ("clip", nenne(k[:2]) + (f", Bild {ord(k[2]) - 96}" if k[2:] else ""), lambda k=k: clip_laden(st[k]["url"], o / f"clip/{k}.mp4"))
    if (o / "hook_gen.json").exists():
        for k, v in sorted(hook_gen(o)["openart"].items()):
            if v.get("url"):
                q, art = {"F": ("hf", "bild"), "B": ("hb", "bild"), "V": ("hv", "clip")}[k[0]]
                aus[q + (k[1:] if k[0] != "F" else "01")] = (art, "Short, Figuren" if k[0] == "F" else f"Short, Bild {int(k[1:])}", lambda k=k, v=v: hook_datei(o, k, v))
        teile = lies(o / "hook.json")["teile"]
        for i, t in enumerate(teile, 1):
            if (o / f"hook/{i}.mp3").exists():
                aus[f"hs{i:02d}"] = ("stimme", "Short: " + ohne_tags(" ".join(x["text"] for x in t["stuecke"])).strip()[:70], lambda i=i: o / f"hook/{i}.mp3")
    for k, v in ablage_liste(o).items():
        if v.get("datei") and (o / "ablage" / v["datei"]).exists():
            aus[k] = (v["art"], v["name"], lambda v=v: o / "ablage" / v["datei"])
    return aus


def ablage_liste(o):
    """Im Studio neu erzeugte Fassungen: {x01: {art, name, flow, session, datei}}."""
    return lies(o / "ablage/liste.json") if (o / "ablage/liste.json").exists() else {}


def stoff_index(folge):
    """{J1F08/b03: [Art, Sekunden]} aus dem gespeicherten Verzeichnis; ohne Ablage leer."""
    p = LONG / folge / "ablage/stoff.json"
    return {f"{folge}/{k}": v[:2] for k, v in lies(p).items()} if p.exists() else {}


def ablage(a):
    """Bilder, Clips, Stimmen und eine kleine Fassung des fertigen Videos fürs Studio und den Cutter im Büro. 0 Credits."""
    import film as fi
    o, z = LONG / a.folge, zeile(a.folge)
    if not (o / f"{a.folge}.mp4").exists():
        raise Fehler(f"{a.folge}: fertiges Video fehlt")
    if not any(True for d in ("material", "ablage") for _ in (o / d).glob("[0-9][0-9].jpg")):
        aus_dem_video(a.folge)
    (o / "ablage").mkdir(exist_ok=True)
    teile, index, clips_, ab_, fehlt = [], {}, [], 0.0, []
    alt = lies(o / "ablage/stoff.json") if (o / "ablage/stoff.json").exists() else {}
    quellen = ablage_dateien(a.folge)
    # die Clip-Datei bleibt nur, wenn kein Clip dazukam; sonst entsteht sie ganz neu
    behalte = a.nur_stoff and all(len(alt.get(k, [])) == 5 for k, v in quellen.items() if v[0] == "clip")
    with tempfile.TemporaryDirectory() as t:
        t = Path(t)
        for k, (art, name, hol) in quellen.items():
            if behalte and art == "clip":
                teile.append({"id": k, "art": art, "name": name, "sek": alt[k][1], "hoch": alt[k][3], "ab": alt[k][4]})
                index[k] = alt[k]
                continue
            p = hol()
            if not p:
                fehlt.append(k)
                continue
            d = {"id": k, "art": art, "name": name}
            if art == "bild":
                d["jpg"] = base64.b64encode(subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-vf", "scale='if(gt(iw,ih),960,540)':-2", "-q:v", "5", "-frames:v", "1", "-f", "mjpeg", "-"], capture_output=True, check=True).stdout).decode()
            else:
                d["sek"] = math.floor(dauer(p) * 100) / 100
            if art == "stimme":
                d["mp3"] = base64.b64encode(subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-b:a", "64k", "-f", "mp3", "-"], capture_output=True, check=True).stdout).decode()
            if art == "clip":                   # alle Clips hintereinander in einer Datei, hoch und quer im selben Rahmen
                m, n = fi.daten(p), len(clips_)
                d.update(hoch=m["h"] > m["b"], ab=round(ab_, 3))
                bilder = math.ceil(d["sek"] * 24)
                lauf(["ffmpeg", "-y", "-v", "error", "-i", p, "-an", "-vf", "fps=24,scale=640:640:force_original_aspect_ratio=decrease,pad=640:640:(ow-iw)/2:(oh-ih)/2,setsar=1,tpad=stop_mode=clone:stop_duration=1", "-frames:v", bilder,
                      "-c:v", "libx264", "-preset", "veryfast", "-crf", "28", "-g", "12", "-pix_fmt", "yuv420p", t / f"{n}.mp4"])
                clips_.append(f"file '{n}.mp4'\n")
                ab_ += bilder / 24
            teile.append(d)
            index[k] = [art, d.get("sek"), name, *([d["hoch"], d["ab"]] if art == "clip" else [])]
        if weg := [k for k in fehlt if k in alt]:
            raise Fehler(f"{a.folge}: gerade nicht ladbar ({' '.join(weg)}). Nichts geändert, später nochmals.")
        if clips_:
            (t / "l.txt").write_text("".join(clips_))
            lauf(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-i", t / "l.txt", "-c", "copy", "-movflags", "+faststart", o / "ablage_clips.mp4"])
    if not a.nur_stoff:
        fi.klein(o / f"{a.folge}.mp4", o / "ablage_film.mp4")
    schreib(o / "ablage/stoff.json", index)
    g = lies(o / "gen.json") if (o / "gen.json").exists() else {}
    d = {"folge": a.folge, "label": label(z), "titel": titel(z), "flow": g.get("flow"), "stil": STIL, "bildauftrag": BILDAUFTRAG, "stimmen": {k: stimme(a.folge, k) for k in ("narr", "vers")}, "teile": teile}
    (o / "ablage_stoff.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    n = {x: sum(t["art"] == x for t in teile) for x in ("bild", "clip", "stimme")}
    print(f"Ablage {a.folge}: {n['bild']} Bilder, {n['clip']} Clips, {n['stimme']} Stimmen" + (f"; nicht mehr abrufbar: {' '.join(fehlt)}" if fehlt else ""))
    dateien = [("stoff", "ablage_stoff.json"), *([("clips", "ablage_clips.mp4")] if clips_ else []), *([] if a.nur_stoff else [("film", "ablage_film.mp4")])]
    if gross := [n for _, n in dateien if (o / n).stat().st_size > 31e6]:
        raise Fehler(f"Zu gross fürs Büro (höchstens 32 MB): {' '.join(gross)}")
    film_ = {} if a.nur_stoff else {"film": "<Asset-ID film>", "dauer": round(dauer(o / f"{a.folge}.mp4"), 2)}
    zeige(danach=[f'nl repo "{a.folge}: Ablage" {EINST.relative_to(ROOT)} northloom/longform/{a.folge}/ablage' if EINST.exists() else f'nl repo "{a.folge}: Ablage" northloom/longform/{a.folge}/ablage',
                  *(f"Werkzeug Artifact, genau ein Aufruf: action \"publish\", asset true, file_path = voller Pfad von northloom/longform/{a.folge}/{n}, url = Adresse des Büros → Asset-ID {k}" for k, n in dateien),
                  f'ArtifactData {"update" if a.nur_stoff else "set"} collection "ablage" doc_id "{a.folge}": ' + json.dumps({**{k: f"<Asset-ID {k}>" for k, _ in dateien if k != "film"}, **film_, "zeit": "<UTC>"}, ensure_ascii=False)])


SPEICHER = {"max": 1073741824, "ab": 700_000_000, "ziel": 600_000_000, "not": 900_000_000, "neu": 4}      # Bytes der Büro-Seite; die neusten 4 Folgen bleiben immer ganz


def speicher(a):
    """Speicher der Büro-Seite (1 GB) nie voll werden lassen (Besitzer 30.12.2026: «plan das so ein, das der speicher nie die maximal kapatzität erreicht»).
    Datei: {"assets": [{opaque_id, size_bytes, created_at}], "usage": {files, bytes}, "ablage": {J: daten}, "shorts": {}, "pakete": {}, "filme": {}, "weiter": {}, "uploads": {}, "entwuerfe": {},
    "anzahl": {Sammlung: Zahl der Dokumente laut Antwort}}. Alles geprüft, denn ein fehlender oder vertauschter Verweis würde die falsche Datei löschen.
    Löscht nichts selbst, zeigt nur die Schritte. Erst ab 700 MB, dann bis unter 600 MB: verwaiste Dateien, hochgeladene Fassungen,
    danach von der ältesten Folge her Paket, Video und Clips, der hochgeladene Short, zuletzt Bilder und Stimmen. Ab 900 MB auch alte, nie hochgeladene Shorts. Alles lässt sich mit nl ablage und nl hook --bauen neu bauen."""
    d = lies(a.datei)
    G = SPEICHER
    nutzung = d.get("usage") or {}
    if not isinstance(nutzung.get("bytes"), int):
        raise Fehler("usage.bytes fehlt (steht am Ende der Antwort von list_assets)")
    mb = lambda n: round(n / 1e6)
    if nutzung["bytes"] < G["ab"]:
        return zeige(belegt_mb=mb(nutzung["bytes"]), grenze_mb=mb(G["max"]), aufraeumen=False)
    da = {x["opaque_id"]: x for x in d.get("assets") or []}
    if len(da) != nutzung.get("files") or sum(x["size_bytes"] for x in da.values()) != nutzung["bytes"]:
        raise Fehler("Die Liste der Dateien ist unvollständig oder falsch abgeschrieben. Nichts löschen.")
    if fehlt := [n for n in ("ablage", "shorts", "pakete", "filme", "weiter", "uploads", "entwuerfe") if not isinstance(d.get(n), dict) or (d.get("anzahl") or {}).get(n) != len(d[n])]:
        raise Fehler(f"Sammlung fehlt oder ist unvollständig: {' '.join(fehlt)}. Nichts löschen.")
    felder = {"ablage": ("stoff", "clips", "film"), "shorts": ("asset",), "pakete": ("asset",), "filme": ("asset",), "weiter": ("asset",)}
    nutzt = {}
    for n, ff in felder.items():
        for i, x in d[n].items():
            for f in ff:
                if x.get(f):
                    nutzt.setdefault(x[f], []).append((n, i, f))
    if fremd := [f"{o[0][0]}/{o[0][1]}" for k, o in nutzt.items() if k not in da]:
        raise Fehler(f"Verweis ohne Datei: {' '.join(fremd)}. Falsch abgeschrieben? Nichts löschen.")
    if doppelt := [k for k, o in nutzt.items() if len({x[:2] for x in o if x[0] not in ("pakete", "weiter")}) > 1 or len({x[2] for x in o}) > 1]:
        raise Fehler(f"Dieselbe Datei an zwei Orten: {' '.join(doppelt)}. Falsch abgeschrieben? Nichts löschen.")
    utc = lambda t: dt.datetime.fromisoformat(str(t).replace("Z", "+00:00"))
    for k, o in nutzt.items():      # eine Datei kann nicht jünger sein als ihr Verweis: fängt vertauschte Kennungen
        for n, i, f in o:
            if n in ("ablage", "shorts") and utc(da[k]["created_at"]) > utc(d[n][i]["zeit"]) + dt.timedelta(hours=1):
                raise Fehler(f"{n}/{i}: Datei {k} ist jünger als ihr Eintrag. Vertauscht? Nichts löschen.")
    oben = [u for u in d["uploads"].values() if u.get("zustand") == "da"]
    reihe = sorted((z for z in plan() if url(z) and "wartet auf Freigabe" not in z[STATUS] and kennung(z) in d["ablage"]), key=lambda z: z[DATUM])
    alt = [kennung(z) for z in reihe][:-G["neu"]]
    grenze = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=3)).isoformat()[:19]
    fertig_ = [kennung(z) for z in plan() if url(z) and z[DATUM] < str(dt.date.today() - dt.timedelta(days=3))]
    luecke = [J for J in fertig_ if any(f not in d["ablage"].get(J, {}) for f in ("stoff", "film")) or "asset" not in d["shorts"].get(J, {})]     # ohne Verweis wäre ihre Datei scheinbar verwaist
    kann = [] if luecke else [(k, None) for k, x in sorted(da.items(), key=lambda y: y[1]["created_at"]) if k not in nutzt and x["created_at"][:19] < grenze]     # ein frischer Upload kann noch auf seinen Verweis warten
    kann += [(x["asset"], ("filme", i, "asset")) for i, x in d["filme"].items() if x.get("asset") and i.replace("-short", "") in alt and any(u.get("sha") == x.get("sha") and x.get("sha") for u in oben)]
    for J in alt:
        kann += [(d[n][J]["asset"], (n, J, "asset")) for n in ("pakete", "weiter") if d[n].get(J, {}).get("asset")]
        kann += [(d["ablage"][J][f], ("ablage", J, f)) for f in ("film", "clips") if d["ablage"][J].get(f)]
        kann += [(d["shorts"][s]["asset"], ("shorts", s, "asset")) for s in (J, *(f"{J}-{x}" for x in ("en", "de", "en-papier", "de-papier"))) if d["shorts"].get(s, {}).get("asset") and d["uploads"].get(f"{s}-short", {}).get("zustand") == "da"]
    kann += [(d["ablage"][J]["stoff"], ("ablage", J, "stoff")) for J in alt if d["ablage"][J].get("stoff") and f'"{J}/' not in json.dumps(d["entwuerfe"])]     # Entwürfe im Cutter brauchen ihr Material
    if nutzung["bytes"] >= G["not"]:      # Der Platz geht vor: short.mp4 bleibt im Repo
        kann += [(d["shorts"][J]["asset"], ("shorts", J, "asset")) for x in alt for J in (x, *(f"{x}-{y}" for y in ("en", "de", "en-papier", "de-papier"))) if d["shorts"].get(J, {}).get("asset")]
    rest, leer, weg = nutzung["bytes"], {}, []
    for k, _ in kann:
        if rest <= G["ziel"]:
            break
        if k in weg:
            continue
        weg.append(k)
        rest -= da[k]["size_bytes"]
        for n, i, f in nutzt.get(k, []):
            leer.setdefault((n, i), {})[f] = None
    zeige(belegt_mb=mb(nutzung["bytes"]), grenze_mb=mb(G["max"]), aufraeumen=bool(weg), nachher_mb=mb(rest),
          **({"warnung": "Der Platz reicht so nicht, dem Besitzer melden."} if rest >= G["ab"] else {}),
          **({"ohne_verweis": luecke} if luecke else {}), folgen=sorted({w[1] for w in leer}),
          danach=[*(f'ArtifactData update collection "{n}" doc_id "{i}": {json.dumps(x)}' for (n, i), x in leer.items()),
                  *(f"Asset löschen (delete_asset, Büro-Seite): {k}" for k in weg)])


def skripttext(a):
    """Skript einer Folge zum Lesen fürs Büro (Autor), ohne Regie-Hinweise. Kostet nichts."""
    o, z = LONG / a.folge, zeile(a.folge)
    if not (o / "new_scenes.json").exists():
        raise Fehler(f"{a.folge}: noch kein Skript")
    kap = lies(o / "meta.json").get("kapitel", {}) if (o / "meta.json").exists() else {}
    satz = lambda t: re.sub(r"\s+([.,;:!?])", r"\1", " ".join(ohne_tags(t).split()))
    sz = [[k, kap.get(k, ""), [[p.get("voice", "narr"), satz(p["vo"])] for p in s.get("parts") or [{"vo": s.get("vo", "")}]]] for k, s in sorted(lies(o / "new_scenes.json").items()) if isinstance(s, dict)]
    zeige(tool="ArtifactData", args={"action": "set", "url": "<Adresse des Büros aus der Aufgabe>", "collection": "skripte", "doc_id": a.folge,
                                     "data": {"titel": titel(z), "stelle": stelle(z), "szenen": json.dumps(sz, ensure_ascii=False, separators=(",", ":")), "woerter": sum(len(woerter(t)) for _, _, p in sz for _, t in p), "zeit": jetzt().isoformat(timespec="seconds")}})


def film_ort(quelle):
    f, kurz = quelle[:-6] if quelle.endswith("-short") else quelle, quelle.endswith("-short")
    o = LONG / f
    return f, kurz, o / ("short.mp4" if kurz else f"{f}.mp4"), o / ("film_short.json" if kurz else "film.json"), o / ("short_neu.mp4" if kurz else "neu.mp4")


def film_pruefen(li):
    """Schnittliste aus dem Büro prüfen; Fehler statt halber Videos."""
    import film as fi
    q = str(li.get("quelle")) if isinstance(li, dict) else ""
    if not fi.QUELLE.fullmatch(q):
        raise Fehler("Schnitt: Video ungültig")
    orig = film_ort(q)[2]
    if not orig.exists():
        raise Fehler(f"Schnitt: {q} ist nicht gespeichert")
    if any(not isinstance(li.get(k, []), list) for k in ("teile", "ueber")):
        raise Fehler("Schnitt: unbekanntes Format")
    folgen = {str(x.get("q")).split("/")[0] for x in [*(li.get("teile") or []), *(li.get("ueber") or [])] if isinstance(x, dict) and x.get("q")}
    stoff = {}
    for f in folgen:
        if not re.fullmatch(r"J1[FS]\d\d+", f):
            raise Fehler("Schnitt: Material ungültig")
        stoff.update(stoff_index(f))
    if fehler := fi.pruefe(li, dauer(orig), stoff):
        raise Fehler("Schnitt: " + "; ".join(fehler))


def film(a):
    """Geändertes Video aus film.json rendern (Liste aus dem Cutter). Das Original bleibt. 0 Credits."""
    import film as fi
    f, kurz, orig, liste, ziel = film_ort(a.folge + ("-short" if a.short else ""))
    li = lies(liste)
    film_pruefen(li)

    def hol(q):
        g, k = q.split("/")
        p = ablage_dateien(g)[k][2]()
        if not p:
            raise Fehler(f"{q} ist bei OpenArt nicht mehr abrufbar. Bitte im Cutter ersetzen.")
        return p
    sek = fi.rendere(li, orig, hol, ziel)
    m = fi.daten(ziel)
    laut = re.search(r"max_volume: (-?[\d.]+)", lauf(["ffmpeg", "-hide_banner", "-i", ziel, "-vn", "-af", "volumedetect", "-f", "null", "-"]).stderr)
    soll = fi.daten(orig)
    fehler = [t for ok, t in ((m["b"] == soll["b"] and m["h"] == soll["h"], "falsche Bildgrösse"), (m["ton"], "ohne Ton"), (abs(m["sek"] - sek) < 0.5, f"Länge {m['sek']:.1f} statt {sek}"),
                              (ziel.stat().st_size < 98e6, "über 98 MB"), (not laut or float(laut[1]) <= -1, "zu laut")) if not ok]
    if fehler:
        raise Fehler("Geändertes Video: " + "; ".join(fehler))
    klein_ = LONG / f / "ablage_neu.mp4"
    fi.klein(ziel, klein_, kurz)
    print(f"{ziel.name}: {sek} s, {ziel.stat().st_size / 1e6:.0f} MB")
    zeige(danach=[f'nl repo "{f}: im Büro zugeschnitten" {EINST.relative_to(ROOT)} {liste.relative_to(ROOT)} {ziel.relative_to(ROOT)}',
                  f"Werkzeug Artifact, genau ein Aufruf: action \"publish\", asset true, file_path = voller Pfad von {klein_.relative_to(ROOT)}, url = Adresse des Büros → Asset-ID",
                  f'ArtifactData set collection "filme" doc_id "{a.folge}{"-short" if kurz else ""}": ' + json.dumps({"asset": "<Asset-ID>", "sha": "<sha aus nl repo>", "datei": ziel.name, "dauer": sek, "zeit": "<UTC>"}, ensure_ascii=False)])


def stoff(a):
    """Im Studio erzeugte Fassung laden: mit --laden die Status-Antwort von ElevenLabs. Kostet nichts."""
    o = LONG / a.folge
    li = ablage_liste(o)
    offen = {v["session"]: k for k, v in li.items() if not v.get("datei")}
    for datei_ in a.laden or []:
        d = lies(datei_)
        d = d if "generation_links" in d else json.loads(d[0]["text"]) if isinstance(d, list) else d
        for l in d.get("generation_links", []):
            k = next((v for s, v in offen.items() if f"/{s}/" in (l.get("download_url") or "") + (l.get("fallback_download_url") or "")), None)
            if not k:
                continue
            if li[k]["art"] == "stimme":
                hole(l, o / f"ablage/{k}.mp3")
                li[k]["datei"] = f"{k}.mp3"
            else:
                hole(l, o / f"ablage/{k}.png")
                lauf(["ffmpeg", "-y", "-v", "error", "-i", o / f"ablage/{k}.png", "-vf", "scale='if(gt(iw,ih),1920,1080)':-2:flags=lanczos", "-q:v", "3", "-frames:v", "1", o / f"ablage/{k}.jpg"])
                (o / f"ablage/{k}.png").unlink()
                li[k]["datei"] = f"{k}.jpg"
    schreib(o / "ablage/liste.json", li)
    if fehlt := [k for k, v in li.items() if not v.get("datei")]:
        raise Fehler("Noch nicht geladen: " + " ".join(fehlt))
    a.nur_stoff = True
    ablage(a)


# ---------------------------------------------------------------- Aufträge aus dem 3D-Büro

def wende_an(zeilen, e, aenderungen, heute, sofort=False):
    """Plan ändern oder Fehler. Dieselben Regeln wie buero/plan.js; buero/plan_beispiele.json prüft beide."""
    nach, ids, neue = {kennung(z): z for z in zeilen}, [], set()
    for a in aenderungen:
        neu = a.get("neu")
        k = (neu or a).get("id", "")
        ids.append(k)
        if neu:
            if k in nach or not re.fullmatch(r"J1S\d\d+", k) or not str(neu.get("titel", "")).strip():
                raise Fehler(f"Neue Spezialfolge {k}: Kennung oder Titel ungültig")
            a = {**neu, "titel": neu["titel"]}
            nach[k] = [f"Spezial {int(k[3:])}", neu.get("datum"), "", "Spezial", "", "", "", CR_FOLGE, "geplant"]
            zeilen.append(nach[k])
            neue.add(k)
        z = nach.get(k)
        if not z:
            raise Fehler(f"{k} steht nicht in plan_year1.json")
        # Verpasste Folgen (Produktionstag vorbei, nichts hochgeladen) darf der Besitzer verschieben, wartende streichen
        if not neu and not gestrichen(z) and (z[STATUS] != "geplant" or termin(z, e)[1] == heute and not stand(k).get("wartet")):
            raise Fehler(f"{k} ist schon in Produktion oder hochgeladen")
        z[DATUM] = a.get("datum", z[DATUM])
        if "gestrichen" in a:
            z[STATUS] = f"gestrichen {heute:%d.%m.%Y}" if a["gestrichen"] else "geplant"
        for n, sp, lang in (("titel", TITEL, 80), ("stelle", STELLE, 60), ("botschaft", BOTSCHAFT, 300)):
            if n in a:
                if not isinstance(a[n], str) or len(a[n]) > lang or n == "titel" and not a[n].strip() or re.search(r"[ß@<>\n]", a[n]):
                    raise Fehler(f"{k}: {n} ungültig (ohne ß, @, spitze Klammern, höchstens {lang} Zeichen)")
                z[sp] = ("Spezial: " if n == "titel" and spezial(z) else "") + a[n].strip()
        if "stelle" in a and (stelle(z) or not spezial(z)):
            try:
                gibt = stelle(z) and quelle(stelle(z))
            except Fehler:
                gibt = None
            if not gibt:
                raise Fehler(f"{k}: Bibelstelle «{z[STELLE]}» nicht gefunden (Beispiel: 1. Mose 3,1–7)")
        if "wunsch" in a and (not isinstance(a["wunsch"], dict) or set(a["wunsch"]) - {"ton", "laenge", "gedanke", "test", "test_short"} or any(not isinstance(v, str) or len(v) > (3000 if n.startswith("test") else 400) for n, v in a["wunsch"].items())):
            raise Fehler(f"{k}: Wunsch ungültig")
        x = {**e["folgen"].get(k, {}), **{n: a[n] for n in ("uhrzeit", "vorlauf", "wunsch") if n in a}}
        if x:
            e["folgen"][k] = x
    for k in ids:
        z, x = nach[k], e["folgen"].get(k, {})
        if gestrichen(z):
            continue
        if not re.fullmatch(r"\d{4}-\d\d-\d\d", str(z[DATUM])) or not re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", str(x.get("uhrzeit", "16:00"))):
            raise Fehler(f"{k}: Datum oder Uhrzeit ungültig")
        if type(x.get("vorlauf", 0)) is not int or not 0 <= x.get("vorlauf", 0) <= 7:
            raise Fehler(f"{k}: Vorproduktion 0 bis 7 Tage")
        try:
            t, tag = termin(z, e)
        except ValueError:
            raise Fehler(f"{k}: Dieses Datum gibt es nicht")
        if t.astimezone(dt.timezone.utc).astimezone(TZ).replace(tzinfo=None) != t.replace(tzinfo=None):
            raise Fehler(f"{k}: Diese Uhrzeit gibt es an dem Tag nicht (Sommerzeit)")
        if tag < heute or tag == heute and not (sofort and k in neue):      # sofort: neues Video auf Wunsch, die Session produziert es selbst
            raise Fehler(f"{k}: Die Produktion müsste vor morgen starten")
        z[TAG] = "Mo Di Mi Do Fr Sa So".split()[t.weekday()]
    aktiv = [(kennung(z), *termin(z, e)) for z in zeilen if not gestrichen(z) and z[DATUM] >= heute.isoformat()]
    for was, i in (("Termin", 1), ("Produktion", 2)):
        gesehen = {}
        for x in aktiv:
            d = x[i].date() if i == 1 else x[i]
            if d in gesehen:
                raise Fehler(f"{was} von {gesehen[d]} und {x[0]} am selben Tag ({d})")
            gesehen[d] = x[0]
    zeilen.sort(key=lambda z: z[DATUM])


def plan_auftrag(a):
    """Auftrag aus dem Büro prüfen und eintragen. Gibt die Pfade für «nl.py repo» aus."""
    roh = Path(a.datei).read_text(encoding="utf-8").strip()
    if hashlib.sha256(roh.encode()).hexdigest() != a.sha256:
        raise Fehler("Prüfsumme stimmt nicht: Auftrag nicht genau übernommen. Nichts geändert.")
    auf, e, daten = json.loads(roh), einstellungen(), lies(PLAN)
    if not re.fullmatch(r"[\w-]{6,40}", str(auf.get("nr"))) or set(auf) - {"nr", "aenderungen", "freigabe", "thumb", "stopp", "schnitt", "ersatz", "hochgeladen", "budget", "short", "film", "stoff"}:
        raise Fehler("Auftrag hat ein unbekanntes Format. Nichts geändert.")
    if auf["nr"] in e["auftraege"]:
        raise Fehler(f"Auftrag {auf['nr']} ist schon ausgeführt. Nichts geändert.")
    if set(auf) & {"schnitt", "ersatz", "hochgeladen", "short", "film", "stoff"} and len(auf) != 2:
        raise Fehler("Schnitt, Ersatz, Hochgeladen, Short, Film und Stoff immer einzeln. Nichts geändert.")
    pfade, danach = [EINST], []
    if "stopp" in auf:
        if not isinstance(auf["stopp"], list) or set(auf["stopp"]) - set(SCHRITTE):
            raise Fehler("Stopp: nur " + ", ".join(SCHRITTE))
        e["stopp"] = sorted(set(auf["stopp"]))
    if "budget" in auf:
        b = auf["budget"]
        if not isinstance(b, dict) or set(b) != set(BUDGET) or any(type(v) is not int or not (v == 0 or 1000 <= v <= 200000) for v in b.values()):
            raise Fehler("Budget: folge und reserve, je 0 (aus) oder 1000 bis 200000")
        e["budget"] = b
    for was in ("schnitt", "ersatz", "hochgeladen"):
        if was in auf:
            f = str(auf[was].get("folge")) if isinstance(auf[was], dict) else ""
            if was == "hochgeladen" and re.fullmatch(r"J1[FS]\d\d+", f) and url(zeile(f)) and url(zeile(f)).endswith("=" + str(auf[was].get("video_id"))):
                del auf[was]                    # steht schon so im Plan: nur den Auftrag abhaken
                break
            if not re.fullmatch(r"J1[FS]\d\d+", f) or zeile(f)[STATUS] != "geplant" or not (stand(f).get("wartet") in ("bilder", "schnitt") or was == "hochgeladen" and (LONG / f / f"{f}.mp4").exists()):   # auch ein abgebrochener automatischer Lauf
                raise Fehler(f"{f} wartet nicht im Büro. Nichts geändert.")
    if "schnitt" in auf:
        f, li = auf["schnitt"]["folge"], auf["schnitt"]["liste"]
        fehler, _ = sn.pruefe(li, material(LONG / f, szenen(LONG / f)))
        if fehler:
            raise Fehler("Schnitt: " + "; ".join(fehler))
        schreib(LONG / f / "schnitt.json", li)
        danach = [f"nl bauen {f} (im Hintergrund, ca. 10 Min)", f"nl pruefen {f} (muss ok:true sein)", f"nl paket {f}", f'nl repo "{f}: Schnitt aus dem Büro" {EINST.relative_to(ROOT)} --folge {f}', *PAKET_SCHRITTE(f, "schnitt")]
    if "ersatz" in auf:
        f = auf["ersatz"]["folge"]
        ersatz(auf["ersatz"])
        schreib(LONG / f / "stand.json", {**stand(f), "wartet": "bilder"})      # das alte Video gilt nicht mehr, sonst liesse es sich hochladen
        danach = ["den oben gezeigten Status-Aufruf ausführen und speichern", f"nl laden {f} northloom/longform/{f}/status1.json", f"nl material {f}", f"nl paket {f}",
                  f'nl repo "{f}: Bild oder Stimme ersetzt" {EINST.relative_to(ROOT)} --folge {f} --teil', *PAKET_SCHRITTE(f, "bilder")]
    if "hochgeladen" in auf:
        f, v = auf["hochgeladen"]["folge"], str(auf["hochgeladen"].get("video_id"))
        if not re.fullmatch(r"[\w-]{11}", v):
            raise Fehler("Video-ID ungültig")
        if x := next((x for x in daten if isinstance(x, list) and len(x) > STATUS and x != zeile(f) and (url(x) or "").endswith("=" + v)), None):
            raise Fehler(f"Dieses Video gehört schon zu {label(x)}. Nichts geändert.")
        for x in daten:
            if isinstance(x, list) and len(x) > STATUS and x == zeile(f):
                x[STATUS] = f"hochgeladen aus dem Büro {jetzt():%d.%m.%Y} https://www.youtube.com/watch?v={v}"
                x[CREDITS] = (LONG / f / "gen.json").exists() and round(verbraucht(lies(LONG / f / "gen.json"))) or x[CREDITS]
        schreib(LONG / f / "stand.json", {"frei": list(SCHRITTE)})
        pfade += [PLAN, LONG / f / "stand.json"]
    if "short" in auf:
        x = auf["short"]
        f = str(x.get("folge")) if isinstance(x, dict) else ""
        if not re.fullmatch(r"J1[FS]\d\d+", f) or not (LONG / f / f"{f}.mp4").exists():
            raise Fehler("Short: Folge nicht gefunden")
        if (LONG / f / "short.json").exists() and lies(LONG / f / "short.json").get("art") == "hook":
            raise Fehler("Short: Diese neue Art hat keinen Ausschnitt zum Verschieben")
        fehler = pruefe_short(short_saetze(f)[0], x.get("von"), x.get("bis"), x.get("titel"))
        if fehler:
            raise Fehler("Short: " + "; ".join(fehler))
        schreib(LONG / f / "short.json", {"folge": f, "von": x["von"], "bis": x["bis"], "titel": x["titel"].strip()})
        danach = [f"nl short {f}", "die dort unter danach gezeigten Schritte"]
    if "film" in auf:                           # fertiges Video oder Short, im Cutter zugeschnitten
        film_pruefen(auf["film"])
        f, kurz, _, liste, _ = film_ort(auf["film"]["quelle"])
        schreib(liste, auf["film"])
        danach = [f"nl film {f}{' --short' if kurz else ''} (im Hintergrund, bis 15 Min)", "die dort unter danach gezeigten Schritte"]
    if "stoff" in auf:                          # im Studio gekauftes Bild oder gekaufte Stimme in die Ablage
        x = auf["stoff"]
        f = str(x.get("folge")) if isinstance(x, dict) else ""
        if not re.fullmatch(r"J1[FS]\d\d+", f) or not (LONG / f / "ablage/stoff.json").exists():
            raise Fehler("Ablage: Folge nicht gefunden")
        if x.get("art") not in ("bild", "stimme") or any(not re.fullmatch(r"[\w-]{4,80}", str(x.get(k))) for k in ("flow", "session")) or not isinstance(x.get("name"), str) or not 3 <= len(x["name"]) <= 80:
            raise Fehler("Ablage: Auftrag ungültig")
        li = ablage_liste(LONG / f)
        if any(v["session"] == x["session"] for v in li.values()):
            raise Fehler("Liegt schon in der Ablage. Nichts geändert.")
        li[f"x{len(li) + 1:02d}"] = {k: x[k] for k in ("art", "name", "flow", "session")}
        schreib(LONG / f / "ablage/liste.json", li)
        zeige(tool="creative_get_flow_run_status", args=dict(flow_id=x["flow"], session_ids=[x["session"]]), hinweis="gratis; nur lesen; Antwort als status1.json in den Folgenordner")
        danach = ["den oben gezeigten Status-Aufruf ausführen und speichern", f"nl stoff {f} --laden northloom/longform/{f}/status1.json", "die dort unter danach gezeigten Schritte"]
    if auf.get("aenderungen"):
        zeilen = [z for z in daten if isinstance(z, list) and len(z) > STATUS and re.fullmatch(r"\d{4}-\d\d-\d\d", str(z[DATUM]))]
        kopf = [z for z in daten if not any(z is x for x in zeilen)]
        wende_an(zeilen, e, auf["aenderungen"], jetzt().date(), a.sofort)
        pfade.append(PLAN)
        daten = kopf + zeilen
    if "freigabe" in auf:
        if auf["freigabe"] not in ("auto", "warten"):
            raise Fehler("Freigabe: nur auto oder warten")
        e["freigabe"] = auf["freigabe"]
    if auf.get("thumb"):
        t = auf["thumb"]
        if not re.fullmatch(r"J1[FS]\d\d+", str(t.get("folge"))) or not re.fullmatch(r"\d\d", str(t.get("szene"))) or not 1 <= len(str(t.get("titel", ""))) <= 80 or re.search(r"[ß@<>\n]", str(t["titel"])):
            raise Fehler("Thumbnail: Folge, Szene oder Text ungültig")
        z, o = zeile(t["folge"]), LONG / t["folge"]
        if not (o / f"szenen/{t['szene']}.jpg").exists():
            raise Fehler(f"Szene {t['szene']} von {t['folge']} ist nicht gespeichert")
        lauf([sys.executable, LONG / "make_thumb.py", f"szenen/{t['szene']}.jpg", "thumb.jpg", *thumb_args(z, t["titel"], t.get("spiegeln"))], cwd=o)
        pfade.append(o / "thumb.jpg")
    e["auftraege"] = [*e["auftraege"], auf["nr"]][-200:]
    schreib(EINST, e)
    if PLAN in pfade:
        schreib(PLAN, daten)
    zeige(ok=True, nr=auf["nr"], **({"danach": danach} if danach else {"pfade": [str(p.relative_to(ROOT)) for p in pfade]}))


# ---------------------------------------------------------------- Befehle

def abend(a):
    """Abendmeldung: Text für die Push und der Merkzettel fürs Büro. push leer = keine Nachricht senden."""
    p = [{"id": kennung(z), "label": label(z), "datum": z[DATUM], "video": (url(z) or "").split("v=")[-1],
          "verpasst": z[STATUS] == "geplant" and termin(z)[1] <= jetzt().date() and not stand(kennung(z)).get("wartet")} for z in plan() if not gestrichen(z)]
    d = ab.lies(a.ordner)
    r = ab.meldung(plan=p, jetzt=jetzt(), **d)
    zeige(push=r["text"], danach=None if d["db"].get("meldungen") is None else{"tool": "ArtifactData", "args": {"action": "set", "url": "<Adresse des Büros aus der Aufgabe>", "collection": "meldungen", "doc_id": "stand", "data": r["stand"]}})


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(required=True)

    def kennung_(muster):
        return lambda t: t if re.fullmatch(muster, t) else p.error(f"Folge {t}? (z. B. J1F05)")

    def b(f, hilfe, folge=True, muster=r"J1[FS]\d\d+"):
        x = s.add_parser(f.__name__, help=hilfe)
        x.set_defaults(f=f)
        if folge:
            x.add_argument("folge", type=kennung_(muster))
        return x
    x = b(heute, "Folge von heute", False)
    x.add_argument("--neu", action="store_true", help="mit --weiter: Skript nochmals schreiben, danach wieder warten")
    x.add_argument("--weiter", metavar="J1F05", type=lambda t: t if re.fullmatch(r"J1[FS]\d\d+", t) else p.error(f"Folge {t}?"))
    b(halt, "nach einem Schritt: weiter oder auf den Besitzer warten").add_argument("schritt", choices=(*SCHRITTE, "budget"))
    b(paket, "Datei fürs Büro: Bilder, Ton, Untertitel, Texte")
    x = b(short, "Short aus der fertigen Folge, 0 Credits")
    x.add_argument("--von", type=int)
    x.add_argument("--bis", type=int)
    x.add_argument("--titel")
    x = b(hook, "Short als Zeichentrick: prüfen, Aufträge (je einmal), laden, bauen. J1F03-en oder J1F03-de = zusätzlicher Short in dieser Sprache, mit -papier dahinter aus flachen Figuren", muster=r"J1[FS]\d\d+(-(en|de)(-papier)?)?")
    x.add_argument("--kaufen", action="store_true", help="ElevenLabs-Aufträge ausgeben, jeden genau einmal")
    x.add_argument("--rest", type=int, help="ElevenLabs-Credits laut account_get_usage")
    x.add_argument("--flow", help="nur nötig, wenn die Folge keinen Flow hat")
    x.add_argument("--neu", metavar="ID", help="misslungener Auftrag, einmal neu: Stimme 1, 2 …, Figurenblatt FIG, Bild B01 …, Clip V01 …")
    x.add_argument("--session", nargs="+", metavar="ID=session")
    x.add_argument("--laden", nargs="+", metavar="status.json")
    x.add_argument("--openart", type=int, help="OpenArt-Credits laut openart_account_get; gibt die nächsten OpenArt-Aufträge aus")
    x.add_argument("--geladen", nargs="+", metavar="liste.json", help="Antwort von openart_creation_list")
    x.add_argument("--da", nargs="+", metavar="KENNUNG=resourceId,url")
    x.add_argument("--fehlt", nargs="+", metavar="KENNUNG", help="von OpenArt abgelehnt und nicht belastet")
    x.add_argument("--bauen", action="store_true", help="short.mp4 rendern, 0 Credits")
    x.add_argument("--probe", nargs="*", type=float, metavar="SEKUNDE", help="nur Papier-Stil: Kontrollblatt aus szenen.js, 0 Credits")
    b(ablage, "Bilder, Clips, Stimmen und kleines Video fürs Studio im Büro, 0 Credits").add_argument("--nur-stoff", action="store_true", help="ohne das Video")
    x = b(film, "im Cutter geändertes Video rendern, 0 Credits")
    x.add_argument("--short", action="store_true")
    b(stoff, "im Studio erzeugte Fassung in die Ablage laden").add_argument("--laden", nargs="+", metavar="status.json")
    s.add_parser("speicher", help="alte Dateien der Büro-Seite finden, bevor 1 GB voll ist, löscht nichts selbst").set_defaults(f=speicher)
    s.choices["speicher"].add_argument("datei")
    b(skripttext, "Skript zum Lesen fürs Büro (Autor)")
    x = s.add_parser("material", help="Bilder und Ton pro Szene behalten")
    x.set_defaults(f=lambda a: material_speichern(a.folge))
    x.add_argument("folge")
    x = b(credits, "Credits-Bericht", False)
    for n in ("limit", "verbraucht", "reset_unix"):
        x.add_argument(n, type=int)
    x.add_argument("--openart", type=int, help="OpenArt-Credits laut openart_account_get")
    x = b(vers, "Bibeltext, bereinigt", False)
    x.add_argument("stelle")
    x.add_argument("folge", nargs="?", help="z. B. J1F07: Text in der Übersetzung dieser Folge")
    b(skript, "Skript gratis prüfen, bevor Credits fliessen").add_argument("--rest", type=int, required=True)
    x = b(auftrag, "nächste ElevenLabs-Aufrufe")
    x.add_argument("--flow", required=True)
    x.add_argument("--anzahl", type=int, default=100)
    x.add_argument("--nur", choices=["bild", "stimme"], help="nur Gemälde oder nur Stimmen ausgeben (z. B. solange die Stimmenwahl offen ist)")
    x.add_argument("--bild-neu", metavar="NN")
    x.add_argument("--fehlt", nargs="+", metavar="NN_i", help="im Flow nachweislich nie angekommen: diese Aufträge nochmals ausgeben, je einmal")
    x.add_argument("--stimme-neu", metavar="NN_i", help="fehlgeschlagene Stimme einmal neu, z. B. 02_2")
    b(session, "Session-IDs merken: 01_1=abc 01_bild=def").add_argument("paare", nargs="+")
    b(status, "Status-Abfragen in 20er-Gruppen")
    b(laden, "Status-Dateien: Ton, Bilder, Untertitel fertig machen").add_argument("status", nargs="+")
    x = b(clips, "Animation mit OpenArt Vivix: Aufträge, Sessions, Laden, Kontrollbild")
    x.add_argument("--rest", type=int, help="OpenArt-Credits laut openart_account_get")
    x.add_argument("--neu", metavar="NN", help="misslungener Clip, einmal neu mit geänderter «bewegung»")
    x.add_argument("--ids", nargs="+", metavar="NN=historyId")
    x.add_argument("--laden", nargs="+", metavar="NN=url")
    x.add_argument("--weg", nargs="+", metavar="NN", help="Clip nicht verwenden")
    b(bauen, "episode.json, youtube.txt, Render, Thumbnail, Kontrollbogen").add_argument("--nur-vorschau", action="store_true")
    b(pruefen, "alle messbaren Prüfungen").add_argument("--nachtraeglich", action="store_true", help="alte Folge ohne Szenendateien; gilt nie als bestanden")
    b(sicht, "Urteil der Sichtprüfung: titel=ok gesichter=fehler:Bild 7 …").add_argument("urteile", nargs="+")
    b(bericht, "Kosten und Prüfliste fürs Büro").add_argument("--gemessen", type=int, help="nur für alte Folgen ohne gen.json")
    x = b(repo, "Branch, PR, Merge; gibt den SHA aus", False)
    x.add_argument("nachricht")
    x.add_argument("pfade", nargs="*")
    x.add_argument("--folge")
    x.add_argument("--teil", action="store_true", help="Zwischenstand ohne Video")
    x.add_argument("--zusatz", action="append", help="Attributionszeile")
    x.add_argument("--fuss", default="", help="PR-Beschreibung samt Attributionszeile")
    x = b(upload, "Argumente für den YouTube-Upload")
    x.add_argument("--sha", required=True)
    x.add_argument("--sicht-ok", action="store_true")
    x.add_argument("--fehlt", action="store_true", help="get_data zeigt: der frühere Aufruf kam nie an")
    x = b(nachher, "Thumbnail, Playlist, vorherige Folge, Plan")
    x.add_argument("--video-id", required=True)
    x.add_argument("--credits", type=int, help="gemessener Verbrauch (sonst Summe laut ElevenLabs)")
    x = b(link, "Link «Nächste Folge» in der vorherigen Folge")
    x.add_argument("ziel")
    x.add_argument("--text", required=True, help="gespeicherte Antwort mit video_description")
    x = s.add_parser("plan", help="Auftrag aus dem 3D-Büro eintragen")
    x.set_defaults(f=plan_auftrag)
    x.add_argument("datei")
    x.add_argument("--sha256", required=True)
    x.add_argument("--sofort", action="store_true", help="neue Folge darf heute produziert werden (SONNTAG.md)")
    x = s.add_parser("abend", help="Abendmeldung aus gelesenen Daten rechnen")
    x.set_defaults(f=abend)
    x.add_argument("ordner")
    a = p.parse_args()
    try:
        return int(a.f(a) or 0)
    except (Fehler, OSError, LookupError, ValueError, TypeError, AttributeError, ImportError, subprocess.SubprocessError) as e:
        print(f"FEHLER: {type(e).__name__ + ': ' if not isinstance(e, Fehler) else ''}{e}")
        return 1


if __name__ == "__main__":
    sys.exit(main())
