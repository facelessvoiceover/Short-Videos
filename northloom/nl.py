#!/usr/bin/env python3
"""Northloom: alles Mechanische der YouTube-Serie als Code (statt als Claude-Arbeit).

Claude schreibt nur noch das Skript, ruft ElevenLabs/Windsor auf und schaut Bilder an.
Ablauf und Befehle: northloom/longform/ABLAUF_KURZ.md. Nur Standardbibliothek + ffmpeg, git, gh.
Exit-Code 0 = gut, 1 = Fehler (Text sagt was), 3 = heute keine Folge.
"""
import argparse, datetime as dt, hashlib, importlib.util, json, math, os, re, shutil, subprocess, sys, time
from difflib import SequenceMatcher
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(os.environ.get("NL_ROOT") or Path(__file__).resolve().parent.parent)
LONG = ROOT / "northloom/longform"
PLAN = LONG / "plan_year1.json"
TZ = ZoneInfo("Europe/Zurich")
REPO = "facelessvoiceover/Short-Videos"
KONTO, PLAYLIST = "174106", "PLRX3wy7r1Acc"
STIMMEN = {"narr": "tmYF5Z1Yc5mCe9XaxNwf", "vers": "Ww469mKooWKdMb51iYZD"}
STIL = ("Classical oil painting in the style of a 19th-century Bible illustration, rich painterly brushwork, "
        "visible canvas texture, warm golden light, deep earthy colours, reverent peaceful mood. People are modestly "
        "dressed in simple long robes, with clearly visible kind faces. No nudity. No text, no letters, no frame, "
        "wide 16:9 landscape composition.")
CR_SEK, CR_FOLGE = 7.5, 7000      # gemessen 21.12.2026
CR_QUAL = {"medium": 63, "high": 190}           # Besitzer 21.12.2026: medium ist Standard, high nur für wichtige, detailreiche Szenen
MAX_HIGH = 4                                    # mehr als so viele high-Bilder pro Folge: Warnung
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


def nachbarn(z):
    zz = sorted(plan(), key=lambda x: x[DATUM])
    i = [kennung(x) for x in zz].index(kennung(z))
    vor = next((x for x in reversed(zz[:i]) if "http" in str(x[STATUS])), None)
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


def heute(a):
    tag = jetzt().date().isoformat()
    offen = [z for z in plan() if z[STATUS] == "geplant"]
    heutige = sorted((z for z in offen if z[DATUM] == tag), key=lambda z: not spezial(z))
    if not heutige:
        print("KEINE FOLGE")
        return 3
    z = heutige[0]
    vor, nach = nachbarn(z)
    rest = sum(x[DATUM] > tag for x in offen)
    (LONG / kennung(z)).mkdir(exist_ok=True)
    zeige(folge=kennung(z), label=label(z), titel=titel(z), stelle=stelle(z) or "frei: Stellen in meta.json «stellen» angeben", botschaft=z[BOTSCHAFT],
          plan_credits=z[CREDITS], mindest_credits=max(7000, int(z[CREDITS]) + 500),
          vorher=vor and [label(vor), titel(vor)], naechste=nach and [titel(nach), stelle(nach)],
          plan_verlaengern=rest < 6)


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
    print(f"ElevenLabs: {f(links)} Credits übrig = {max(links, 0) // CR_FOLGE} Folgen möglich. Bis Erneuerung "
          f"({reset:%d.%m.%Y}) geplant: {len(offen)} Folgen ({f(kosten)} Credits). {ende}")


# ---------------------------------------------------------------- Bibel + Skript

def bereinige(t):
    t = t.replace("ß", "ss").replace("ẞ", "SS")
    for falsch, richtig in (("uns blies", "und blies"), ("um um", "um"), ("denn der wie Mensch", "denn wie der Mensch")):
        t = re.sub(rf"\b{falsch}\b", richtig, t)      # bekannte Tippfehler der Quelle
    return t


def bibel(stelle):
    out = lauf([sys.executable, ROOT / "northloom/bible/bible.py", stelle]).stdout
    return bereinige(out).strip()


def woerter(t):
    return re.findall(r"[^\W\d_]+", bereinige(t).casefold())


def quelle(stelle):
    """Bibelwörter ohne Stellenangabe/Versnummer am Zeilenanfang."""
    kopf = r"^\s*(?:\d\.?\s*)?[A-ZÄÖÜ][a-zäöü]+\.?\s+\d+[,:]\s*\d+(?:\s*[-–]\s*\d+)?\s*[:.)]?\s*"
    return woerter("\n".join(re.sub(kopf, "", l) for l in bibel(stelle).splitlines()))


def enthaelt(gross, klein):
    n = len(klein)
    return n > 0 and any(gross[i:i + n] == klein for i in range(len(gross) - n + 1))


def ohne_tags(t):
    return re.sub(r"\[[^\]]*\]", " ", t)


def vers(a):
    t = bibel(a.stelle)
    print(t)
    print(f"[{len(quelle(a.stelle))} Bibelwörter]", file=sys.stderr)


def szenen(ordner):
    s = lies(ordner / "new_scenes.json")
    return [(k, s[k]) for k in sorted(s)]


def abdruck(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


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
    return f


def pruefe_skript(z, sz):
    fehler, warn = [], []
    o = LONG / kennung(z)
    meta = lies(o / "meta.json") if (o / "meta.json").exists() else {}
    wo_steht = [stelle(z)] if stelle(z) else meta.get("stellen", []) if spezial(z) else []
    q, gelesen = [w for x in wo_steht for w in quelle(x) + ["|"]], 0     # «|» trennt Stellen
    if not q:
        fehler.append("keine Bibelstelle: in meta.json «stellen» angeben")
    wo_steht = "; ".join(wo_steht)
    alles = []
    for n, (k, s) in enumerate(sz):
        if not s.get("img") or not s.get("parts"):
            fehler.append(f"{k}: img oder parts fehlt")
            continue
        if qualitaet(s) not in CR_QUAL:
            fehler.append(f"{k}: qualitaet muss medium oder high sein")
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
    sprech = len(alles) / WOERTER_SEK
    dauer = sprech + 2 * KARTE + SZENE_EXTRA * len(sz)
    if dauer > MAX_SEK:
        fehler.append(f"geschätzt {dauer / 60:.1f} Min, erlaubt sind 12: Erklärung kürzen")
    elif dauer < MIN_SEK:
        warn.append(f"geschätzt nur {dauer / 60:.1f} Min (Ziel 8–12)")
    return fehler, warn, len(alles), dauer, round(sprech * CR_SEK + sum(CR_QUAL.get(qualitaet(s), 190) for _, s in sz))


def skript(a):
    o, z = LONG / a.folge, zeile(a.folge)
    fehler, warn, n, dauer, kosten = pruefe_skript(z, szenen(o))
    noetig = max(7000, kosten + 500)
    fehler += umgebung()
    if a.rest < noetig:
        fehler.append(f"zu wenig Credits: {a.rest} übrig, {noetig} nötig")
    if not fehler:
        g = lies(o / "gen.json") if (o / "gen.json").exists() else {"jobs": {}}
        neu = abdruck(o / "new_scenes.json")
        if g["jobs"] and g.get("skript") != neu:
            raise Fehler("Skript nach dem Start der Generierung geändert. Bezahlte Teile passen evtl. nicht mehr.")
        schreib(o / "gen.json", {**g, "skript": neu})
    zeige(ok=not fehler, fehler=fehler, warnungen=warn, woerter=n, minuten=round(dauer / 60, 1), credits_geschaetzt=kosten)
    return bool(fehler)


# ---------------------------------------------------------------- ElevenLabs-Aufträge mit Doppelkauf-Sperre

def qualitaet(s):
    return s.get("qualitaet", "medium")


def alle_jobs(sz, ersatz=False):
    for k, s in sz:
        for i, p in enumerate(s["parts"], 1):
            yield f"{k}_{i}", "creative_generate_speech", dict(prompt=p["vo"], model_id="eleven_v4", voice_id=STIMMEN[p["voice"]])
        yield f"{k}_bild", "creative_generate_image", dict(prompt=f"{s['img'].rstrip('. ')}. {STIL}", model_id="gpt-image-2.5-sunburst", 
                                                         model_parameters={"quality": "high" if ersatz else qualitaet(s), "aspect_ratio": "16:9", "resolution": "1K"})


def auftrag(a):
    """Gibt jeden Generierungsauftrag genau einmal aus."""
    o = LONG / a.folge
    g = lies(o / "gen.json") if (o / "gen.json").exists() else {}
    if g.get("skript") != abdruck(o / "new_scenes.json"):
        raise Fehler("Zuerst «nl.py skript» bestehen (Skript ist neu oder geändert).")
    if g.setdefault("flow", a.flow) != a.flow:
        raise Fehler(f"Diese Folge gehört zu Flow {g['flow']}, nicht {a.flow}.")
    jobs = g["jobs"]
    if a.bild_neu:
        alt = jobs.get(f"{a.bild_neu}_bild")
        if not alt or not alt["session"]:
            raise Fehler("Dieses Bild wurde noch nicht erzeugt.")
        if alt.get("ersatz"):
            raise Fehler("Dieses Bild wurde schon einmal ersetzt (Regel: höchstens einmal).")
        jobs[f"{a.bild_neu}_bild"] = {"session": None, "ersatz": True, "alt": alt["session"], "vorher": alt.get("credits", 0)}
        neue = [j for j in alle_jobs(szenen(o), ersatz=True) if j[0] == f"{a.bild_neu}_bild"]     # Ersatz immer in high
    else:
        neue = [j for j in alle_jobs(szenen(o)) if j[0] not in jobs][:a.anzahl]
        for k, *_ in neue:
            jobs[k] = {"session": None}
    schreib(o / "gen.json", g)                  # zuerst merken, dann ausgeben: nie doppelt bezahlen
    for k, werkzeug, args in neue:
        zeige(id=k, tool=werkzeug, args={"flow_id": a.flow, "generations_count": 1, **args})
    unklar = [k for k, v in jobs.items() if not v["session"] and k not in {n[0] for n in neue}]
    if unklar:
        print("UNKLAR (schon ausgegeben, keine Session gemeldet; im Flow nachsehen, NICHT neu aufrufen): " + " ".join(unklar))
    if not neue and not unklar:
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
    gesamt = len(list(alle_jobs(szenen(o))))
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
    wer = {v["session"]: k for k, v in g["jobs"].items() if v["session"]}
    for datei in a.status:
        d = lies(datei)
        d = d if "generation_links" in d else json.loads(d[0]["text"]) if isinstance(d, list) else d
        preis = {x["id"]: (x.get("price") or {}).get("credits", 0) for x in d.get("generations", [])}
        for link in d.get("generation_links", []):
            gid = link["generation_id"]
            k = next((v for s, v in wer.items() if f"/{s}/" in link.get("download_url", "") + link.get("fallback_download_url", "")), None)
            if not k:
                print(f"übersprungen (gehört nicht zu {a.folge}): {gid}")
                continue
            if k.endswith("_bild"):
                hole(link, o / f"i/{k[:-5]}.png")
            else:
                hole(link, o / f"p/{k}.mp3")
                schreib(o / f"p/{k}.json", {"media": [m for m in d.get("media", []) if m["generation_id"] == gid]})
            g["jobs"][k].update(da=True, credits=round(preis.get(gid, 0), 1))
    schreib(o / "gen.json", g)
    fertig = []
    for k, s in sz:
        teile = [f"{k}_{i}" for i in range(1, len(s["parts"]) + 1)]
        if all(g["jobs"].get(t, {}).get("da") for t in teile):
            lauf([sys.executable, LONG / "make_scene.py", f"a/{k}", *(f"p/{t}.mp3:p/{t}.json" for t in teile)], cwd=o)
            fertig.append(k)
    fehlt = [k for k, *_ in alle_jobs(sz) if not g["jobs"].get(k, {}).get("da")]
    print(f"{len(fertig)}/{len(sz)} Szenen geschnitten, bezahlt laut ElevenLabs: {verbraucht(g):.0f} Credits"
          + (f", es fehlen: {' '.join(fehlt)}" if fehlt else ""))
    return bool(fehlt)


def verbraucht(g):
    return sum(v.get("credits", 0) + v.get("vorher", 0) for v in g["jobs"].values())


# ---------------------------------------------------------------- Bauen

def dauer(p):
    return float(lauf(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]).stdout)


def starts(o, sz):
    t, out = KARTE, []
    for k, _ in sz:
        out.append(t)
        t += dauer(o / f"a/{k}.mp3") + SZENE_EXTRA
    return out, t


def uhr(s):
    s = round(s)
    return f"{s // 60}:{s % 60:02d}"


def yt_titel(z, meta):
    was = f"{stelle(z)} erklärt" if stelle(z) else "einfach erklärt"
    return meta.get("titel") or f"{titel(z)} – {was} | Die Geschichte von Jesus, {label(z)}"


def yt_text(z, meta, sz, st):
    vor, nach = nachbarn(z)
    kap = [f"{uhr(0)} Titel"] + [f"{uhr(t)} {meta['kapitel'][k]}" for (k, _), t in zip(sz, st) if k in meta["kapitel"]]
    t = [meta["kurztext"].strip(), "", "Wir gehen die ganze Bibel der Reihe nach durch – gemalt wie ein altes Bibelbuch.", "",
         "Kapitel:", *kap, "", "Bibeltext: Lutherbibel 1912."]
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
    fehlt = [str(p) for k, _ in sz for p in (f"a/{k}.mp3", f"a/{k}.subs.json", f"i/{k}.png") if not (o / p).exists()]
    fehlt += [f"meta.json:{k}" for k in ("kurztext", "kapitel", "thumb_szene") if k not in meta]
    if fehlt:
        raise Fehler("Es fehlt: " + ", ".join(fehlt))
    _, nach = nachbarn(z)
    mp4 = f"{a.folge}.mp4"
    schreib(o / "episode.json", {
        "out": mp4, "style": "oil",
        "title": {"series": "Die Geschichte von Jesus", "episode": titel(z), "ref": "  ·  ".join(filter(None, [label(z), stelle(z)]))},
        "end": {"l1": "Nächste Folge", "l2": titel(nach) if nach else "", "l3": "Gott segne dich", "l4": "Northloom  ·  northloom-ch.com"},
        "scenes": [{"audio": f"a/{k}.mp3", "image": f"i/{k}.png", "subs": f"a/{k}.subs.json"} for k, _ in sz]})
    st, ende = starts(o, sz)
    (o / "youtube.txt").write_text(yt_text(z, meta, sz, st), encoding="utf-8")
    ep = LONG / "episode2.py"
    lauf([sys.executable, ep, "episode.json", "4,6,8"], cwd=o)
    if not a.nur_vorschau:
        lauf([sys.executable, ep, "episode.json"], cwd=o)
        if (o / mp4).stat().st_size > MAX_MB * 1e6:
            lauf(["ffmpeg", "-y", "-v", "error", "-i", mp4, "-crf", "25", "-c:a", "copy", "klein.mp4"], cwd=o)
            (o / "klein.mp4").replace(o / mp4)
    lauf([sys.executable, LONG / "make_thumb.py", f"i/{meta['thumb_szene']}.png", "thumb.jpg", label(z), titel(z),
          " – ".join(filter(None, [stelle(z), "einfach erklärt"])), *(["mirror"] if meta.get("spiegeln") else [])], cwd=o)
    bogen(o, mp4, st, ende, a.nur_vorschau)
    print(f"gebaut: {o / 'kontrollbogen.jpg'} ansehen (Reihenfolge: Titel 4/6/8 s, Thumbnail, Szenen, Endkarte)")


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
    ein, filt = [], ""
    for i, b in enumerate(bilder):
        ein += ["-i", b]
        filt += f"[{i}:v]scale=480:270,setsar=1,format=yuvj420p[v{i}];"
    lage = "|".join(f"{(i % 4) * 480}_{(i // 4) * 270}" for i in range(len(bilder)))
    filt += "".join(f"[v{i}]" for i in range(len(bilder))) + f"xstack=inputs={len(bilder)}:layout={lage}:fill=black"
    lauf(["ffmpeg", "-y", "-v", "error", *ein, "-filter_complex", filt, "-frames:v", "1", "-update", "1", o / "kontrollbogen.jpg"])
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


def pruefen(a):
    o, z = LONG / a.folge, zeile(a.folge)
    sz, mp4 = szenen(o), o / f"{a.folge}.mp4"
    fehler, warn, *_ = pruefe_skript(z, sz)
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
    elif d < 300:
        fehler.append(f"Video nur {d / 60:.1f} Min: da fehlt etwas")
    elif not MIN_SEK - 30 <= d <= MAX_SEK:
        warn.append(f"Video {d / 60:.1f} Min (Ziel 8–12)")
    st, ende = starts(o, sz)
    if abs(ende + KARTE - d) > 3:
        warn.append(f"Kapitelzeiten evtl. verschoben: gerechnet {ende + KARTE:.0f} s, Video {d:.0f} s")
    if mp4.stat().st_size > MAX_MB * 1e6:
        fehler.append(f"mp4 über {MAX_MB} MB")
    m = re.search(r"max_volume:\s*(-?[\d.]+)", lauf(["ffmpeg", "-hide_banner", "-i", mp4, "-vn", "-af", "volumedetect", "-f", "null", "-"]).stderr)
    if not m or float(m[1]) > -3:
        fehler.append(f"Ton-Maximum {m[1] if m else '?'} dB (höchstens -3)")
    for k, s in sz:
        # Die Pad-Musik verdeckt Stille im fertigen Video, darum an der Sprachspur messen
        if "silence_start" in lauf(["ffmpeg", "-hide_banner", "-i", o / f"a/{k}.mp3", "-af", "silencedetect=n=-45dB:d=3", "-f", "null", "-"]).stderr:
            fehler.append(f"{k}: Stille über 3 s")
        sub = " ".join(texte(lies(o / f"a/{k}.subs.json")))
        if "[" in sub or "ß" in sub:
            fehler.append(f"{k}: Regie-Tag oder ß im Untertitel")
        soll = woerter(" ".join(ohne_tags(p["vo"]) for p in s["parts"]))
        if SequenceMatcher(None, soll, woerter(sub), autojunk=False).ratio() < 0.97:
            fehler.append(f"{k}: Untertitel weichen vom Sprechtext ab")
    titel, text = yt_lesen(o / "youtube.txt")
    if len(titel) > 100:
        fehler.append(f"YouTube-Titel {len(titel)} Zeichen (höchstens 100): in meta.json «titel» setzen")
    if len(text) > 5000:
        fehler.append("Beschreibung über 5000 Zeichen")
    if "@" in titel + text or "ß" in titel + text:
        fehler.append("youtube.txt: @-Handle oder ß")
    if "northloom-ch.com" not in text:
        fehler.append("youtube.txt: Shop-Fussnote fehlt")
    if (o / "thumb.jpg").stat().st_size > 2e6:
        fehler.append("thumb.jpg über 2 MB")
    schreib(o / "pruefung.json", {"ok": not fehler, "mp4": abdruck(mp4), "text": abdruck(o / "youtube.txt")})
    zeige(ok=not fehler, fehler=fehler, warnungen=warn, minuten=round(d / 60, 1))
    return bool(fehler)


# ---------------------------------------------------------------- Repo + Upload

def repo(a):
    git = lambda *c: lauf(["git", "-C", ROOT, *c]).stdout.strip()
    if git("diff", "--cached", "--name-only"):
        raise Fehler("Im Git-Index liegt schon etwas. Zuerst klären.")
    if a.folge:
        namen = [f"{a.folge}.mp4", "thumb.jpg", "youtube.txt", "episode.json", "new_scenes.json", "meta.json", "gen.json"]
        pfade = [f"northloom/longform/{a.folge}/{n}" for n in namen]
    else:
        pfade = a.pfade
    if not pfade:
        raise Fehler("--folge oder Pfade angeben")
    git("fetch", "origin", "main")
    zweig = f"claude/nl-{int(time.time())}"     # geplante Läufe dürfen evtl. nur claude/… pushen
    git("checkout", "-b", zweig, "origin/main")
    try:
        git("add", "--", *pfade)
        if not git("diff", "--cached", "--name-only"):
            raise Fehler("Nichts zu speichern")
        git("commit", "-m", a.nachricht + ("\n\n" + "\n".join(a.zusatz) if a.zusatz else ""))
        git("push", "-u", "origin", zweig)
        pr = json.loads(lauf(["gh", "api", f"repos/{REPO}/pulls", "-f", f"title={a.nachricht}", "-f", f"head={zweig}", "-f", "base=main", "-f", f"body={a.fuss}"]).stdout)
        me = json.loads(lauf(["gh", "api", "-X", "PUT", f"repos/{REPO}/pulls/{pr['number']}/merge", "-f", "merge_method=merge"]).stdout)
        if not me.get("merged"):
            raise Fehler(f"PR {pr['number']} nicht gemergt: {me}")
    finally:
        git("checkout", "main")
    zeige(pr=pr["number"], sha=me["sha"])       # vor dem Pull: der SHA darf nie verloren gehen
    git("pull", "--ff-only", "origin", "main")


def upload(a):
    """Argumente für youtube_upload_video, genau einmal pro Folge."""
    o, z = LONG / a.folge, zeile(a.folge)
    p = lies(o / "pruefung.json") if (o / "pruefung.json").exists() else {}
    if not p.get("ok") or p["mp4"] != abdruck(o / f"{a.folge}.mp4") or p["text"] != abdruck(o / "youtube.txt"):
        raise Fehler("«nl.py pruefen» fehlt, ist nicht bestanden oder veraltet.")
    if not a.sicht_ok:
        raise Fehler("Zuerst unabhängige Sichtprüfung, dann --sicht-ok.")
    if not re.fullmatch(r"[0-9a-f]{40}", a.sha):
        raise Fehler("--sha muss der volle Merge-SHA sein.")
    um16 = jetzt().replace(hour=16, minute=0, second=0, microsecond=0)
    if z[DATUM] != um16.date().isoformat():
        raise Fehler(f"{a.folge} ist für {z[DATUM]} geplant, nicht für heute.")
    if jetzt() > um16 - dt.timedelta(minutes=10):
        raise Fehler("16:00 ist vorbei oder zu nah. Besitzer fragen.")
    if (o / "upload.json").exists():
        raise Fehler("Upload-Aufruf wurde schon ausgegeben. Auf YouTube nachsehen, NICHT wiederholen.")
    kopf, text = yt_lesen(o / "youtube.txt")
    buch = re.sub(r"\s*\d+(?:[,:].*)?$", "", stelle(z))
    tags = ["Bibel", "Bibel erklärt", "Lutherbibel", "christlich", "Die Geschichte von Jesus", *filter(None, [buch, titel(z)])]
    schreib(o / "upload.json", {"sha": a.sha})
    zeige(tool="youtube_upload_video", args=dict(
        account=KONTO, video_url=f"https://raw.githubusercontent.com/{REPO}/{a.sha}/northloom/longform/{a.folge}/{a.folge}.mp4",
        title=kopf, description=text, tags=tags, category_id="27", made_for_kids=False, privacy_status="private", publish_at=um16.isoformat()))


def nachher(a):
    """Thumbnail, Playlist, Link in der vorherigen Folge; Planzeile abschliessen."""
    o, z = LONG / a.folge, zeile(a.folge)
    if not re.fullmatch(r"[\w-]{11}", a.video_id):
        raise Fehler("Video-ID ungültig")
    sha, link = lies(o / "upload.json")["sha"], f"https://www.youtube.com/watch?v={a.video_id}"
    zeige(tool="youtube_update_video_thumbnail", args=dict(account=KONTO, video_id=a.video_id,
          image_url=f"https://raw.githubusercontent.com/{REPO}/{sha}/northloom/longform/{a.folge}/thumb.jpg"))
    zeige(tool="youtube_add_video_to_playlist", args=dict(account=KONTO, playlist_id=PLAYLIST, video_id=a.video_id))
    vor, _ = nachbarn(z)
    alt = LONG / kennung(vor) / "youtube.txt" if vor else None
    if alt and alt.exists():
        _, text = yt_lesen(alt)
        neu = f"Nächste Folge: {link}"
        text, n = re.subn(r"^Nächste Folge:.*$", neu, text, count=1, flags=re.M)
        zeige(tool="youtube_update_video_details", args=dict(account=KONTO, video_id=re.search(r"[\w-]{11}$", url(vor)).group(),
              description=text if n else f"{text}\n{neu}"))
    else:
        print("Vorherige Folge: youtube.txt fehlt, Link von Hand ergänzen")
    daten = lies(PLAN)
    for x in daten:
        if isinstance(x, list) and x == z:
            x[STATUS] = f"veröffentlicht {jetzt():%d.%m.%Y} {link}"
            kosten = a.credits or round(verbraucht(lies(o / "gen.json"))) if (o / "gen.json").exists() else a.credits
            if kosten:
                x[CREDITS] = kosten
    schreib(PLAN, daten)
    print("Planzeile gesetzt. Jetzt: nl.py repo \"Plan: " + a.folge + "\" northloom/longform/plan_year1.json")


# ---------------------------------------------------------------- Befehle

def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(required=True)

    def b(f, hilfe, folge=True):
        x = s.add_parser(f.__name__, help=hilfe)
        x.set_defaults(f=f)
        if folge:
            x.add_argument("folge", type=lambda t: t if re.fullmatch(r"J1[FS]\d\d+", t) else p.error(f"Folge {t}? (z. B. J1F05)"))
        return x
    b(heute, "Folge von heute", False)
    x = b(credits, "Credits-Bericht", False)
    for n in ("limit", "verbraucht", "reset_unix"):
        x.add_argument(n, type=int)
    b(vers, "Bibeltext, bereinigt", False).add_argument("stelle")
    b(skript, "Skript gratis prüfen, bevor Credits fliessen").add_argument("--rest", type=int, required=True)
    x = b(auftrag, "nächste ElevenLabs-Aufrufe")
    x.add_argument("--flow", required=True)
    x.add_argument("--anzahl", type=int, default=100)
    x.add_argument("--bild-neu", metavar="NN")
    b(session, "Session-IDs merken: 01_1=abc 01_bild=def").add_argument("paare", nargs="+")
    b(status, "Status-Abfragen in 20er-Gruppen")
    b(laden, "Status-Dateien: Ton, Bilder, Untertitel fertig machen").add_argument("status", nargs="+")
    b(bauen, "episode.json, youtube.txt, Render, Thumbnail, Kontrollbogen").add_argument("--nur-vorschau", action="store_true")
    b(pruefen, "alle messbaren Prüfungen")
    x = b(repo, "Branch, PR, Merge; gibt den SHA aus", False)
    x.add_argument("nachricht")
    x.add_argument("pfade", nargs="*")
    x.add_argument("--folge")
    x.add_argument("--zusatz", action="append", help="Attributionszeile")
    x.add_argument("--fuss", default="", help="PR-Beschreibung samt Attributionszeile")
    x = b(upload, "Argumente für den YouTube-Upload")
    x.add_argument("--sha", required=True)
    x.add_argument("--sicht-ok", action="store_true")
    x = b(nachher, "Thumbnail, Playlist, vorherige Folge, Plan")
    x.add_argument("--video-id", required=True)
    x.add_argument("--credits", type=int, help="gemessener Verbrauch (sonst Summe laut ElevenLabs)")
    a = p.parse_args()
    try:
        return int(a.f(a) or 0)
    except (Fehler, OSError, KeyError, json.JSONDecodeError) as e:
        print(f"FEHLER: {type(e).__name__ + ': ' if not isinstance(e, Fehler) else ''}{e}")
        return 1


if __name__ == "__main__":
    sys.exit(main())
