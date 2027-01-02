"""Abendmeldung fürs Handy: rechnet aus gelesenen Daten einen kurzen Text und was sich das Büro merken soll. Kein Netz, keine Kundendaten.
Aufruf über «nl.py abend <Ordner>». Ordner: je eine Datei <Sammlung>.json (Antwort aus der Büro-Datenbank), shop.json, sonntags youtube.json und credits.json.
Fehlt eine Datei oder ist sie nicht lesbar, steht das im Text statt einer Null."""
import datetime as dt, json, re
from pathlib import Path

SAMMLUNGEN = ("events", "pakete", "weiter", "uploads", "kaeufe", "auftraege", "ergebnisse", "videos", "meldungen")
PAKET = {"budget": "Budgetgrenze erreicht", "skript": "Skript ansehen", "bilder": "Bilder und Stimme ansehen", "schnitt": "fertiges Video hochladen"}
WIEDER, MAX = 3, 200                              # Tage bis zur Erinnerung, Zeichen pro Meldung
tausend = lambda n: f"{n:,}".replace(",", "'")
mehr = lambda n, eins, viele: f"{n} {eins if n == 1 else viele}"
def zeit(t):
    t = dt.datetime.fromisoformat(str(t).replace("Z", "+00:00"))
    return t if t.tzinfo else t.replace(tzinfo=dt.timezone.utc)


def alt(t, jetzt, stunden):
    try:
        return jetzt - zeit(t) > dt.timedelta(hours=stunden)
    except (ValueError, TypeError):
        return True


def offenes(db, plan, jetzt):
    """[(Schlüssel, Text)], das Wichtigste zuerst."""
    l, name = [], {p["id"]: p["label"] for p in plan}
    n = lambda f: name.get(f, f)
    weiter, videos, up = ({d["id"]: d for d in db[k]} for k in ("weiter", "videos", "uploads"))
    neu = {}
    for e in sorted((e for e in db["events"] if e.get("folge")), key=lambda e: str(e.get("zeit"))):
        neu[e["folge"]] = e
    for f, e in neu.items():
        video = next((p["video"] for p in plan if p["id"] == f), "")
        if e.get("zustand") == "wartet" and e.get("schritt") == "upload" and video not in videos and not alt(e.get("zeit"), jetzt, 14 * 24):
            l.append((f"frei:{f}", f"{n(f)} freigeben"))
    l += [(f"verpasst:{p['id']}", f"{p['label']} wurde nicht produziert") for p in plan if p.get("verpasst") and up.get(p["id"], {}).get("zustand", "frei") == "frei" and alt(neu.get(p["id"], {}).get("zeit"), jetzt, 3)
          and (jetzt.date() - dt.date.fromisoformat(p["datum"])).days <= 21]     # arbeitet gerade ein Lauf daran, wäre es ein Fehlalarm
    for p in db["pakete"]:
        if p.get("stand") in PAKET and weiter.get(p["id"], {}).get("asset", "") != p.get("asset") and up.get(p["id"], {}).get("zustand", "frei") == "frei":
            l.append((f"paket:{p['id']}:{p['stand']}", f"{n(p['id'])}, {PAKET[p['stand']]}"))
    unklar = lambda d: d.get("zustand") == "unklar" or d.get("zustand") == "gesendet" and alt(d.get("zeit"), jetzt, 1)
    for k in db["kaeufe"]:
        if unklar(k):
            l.append((f"kauf:{k['id']}", f"{n(k.get('folge', ''))}, Kauf unklar"))
    for u in db["uploads"]:
        if unklar(u):
            f = re.sub(r"(-(en|de)(-papier)?)?(-short)?$", "", u["id"])
            l.append((f"upload:{u['id']}", f"{'Short zu ' if f != u['id'] else ''}{n(f)}, Upload unklar"))
    a, erg = max(db["auftraege"], key=lambda a: str(a.get("zeit")), default=None), {d["id"]: d for d in db["ergebnisse"]}
    if a and erg.get(a["id"], {}).get("ok") is False and not alt(a.get("zeit"), jetzt, 48):
        l.append((f"auftrag:{a['id']}", "Auftrag abgelehnt"))
    return l


def geld(l):
    return f"{sum(float(b['currentTotalPriceSet']['shopMoney']['amount']) for b in l):.2f} Franken"


def meldung(db, shop, plan, jetzt, youtube=None, credits=None):
    """db: Sammlung -> Liste von Dokumenten oder None (nicht lesbar). shop: Bestellungen oder None. Ergebnis: text ('' = keine Push) und stand."""
    heute, sonntag = jetzt.date(), jetzt.weekday() == 6
    stand = next((d for d in db.get("meldungen") or [] if d["id"] == "stand"), {})
    gemeldet = dict(stand.get("gemeldet") or {})
    if stand.get("tag") == heute.isoformat():
        return {"text": "", "stand": {k: v for k, v in stand.items() if k != "id"}}
    lesbar = all(db.get(k) is not None for k in SAMMLUNGEN)
    fehlt = [w for w, x in (("Büro", lesbar), ("Shop", shop is not None), ("YouTube", not sonntag or youtube is not None), ("Credits", not sonntag or credits is not None)) if not x]
    l = [*(offenes(db, plan, jetzt) if lesbar else []), *((f"quelle:{w}", "") for w in fehlt)]
    faellig = [x for x in l if x[0] not in gemeldet or alt(f"{gemeldet[x[0]]}T00:00:00+00:00", dt.datetime.combine(heute, dt.time(), dt.timezone.utc), WIEDER * 24 - 1)]
    # Bestellungen: nur Anzahl und Summe
    gut, bis = [b for b in shop or [] if not b.get("cancelledAt") and b.get("displayFinancialStatus") not in ("REFUNDED", "VOIDED")], stand.get("bestellt_bis")
    ab = zeit(bis) if bis else jetzt - dt.timedelta(days=1)
    neue, teile = [b for b in gut if zeit(b["createdAt"]) > ab], []
    if neue:
        teile.append(f"{mehr(len(neue), 'neue Bestellung', 'neue Bestellungen')}, {geld(neue)}. Bitte in DSers bestellen.")
    if sonntag:
        w = []
        if youtube is not None:
            von, zu = heute - dt.timedelta(days=8), heute - dt.timedelta(days=2)
            z = [y for y in youtube if von.isoformat() <= str(y.get("date")) <= zu.isoformat()]
            s = lambda f: sum(int(float(y.get(f) or 0)) for y in z)
            abo = s("subscribers_gained") - s("subscribers_lost")
            w.append(f"{mehr(s('views'), 'Aufruf', 'Aufrufe')} und {abo:+d} {'Abo' if abs(abo) == 1 else 'Abos'} ({von.day}.{von.month}. bis {zu.day}.{zu.month}.)")
        if shop is not None:
            woche = [b for b in gut if jetzt - zeit(b["createdAt"]) < dt.timedelta(days=7)]
            w.append(f"{mehr(len(woche), 'Bestellung', 'Bestellungen')} für {geld(woche)}" if woche else "keine Bestellung")
        folgen = sum(heute.isoformat() < p["datum"] <= (heute + dt.timedelta(days=7)).isoformat() for p in plan)
        teile.append(f"{'Woche: ' + ', '.join(w) + '. ' if w else ''}{'' if credits is None else 'Noch ' + tausend(credits['character_limit'] - credits['character_count']) + ' Credits. '}Nächste Woche {mehr(folgen, 'Folge', 'Folgen')}.")
    q = [k.split(":")[1] for k, _ in faellig if k.startswith("quelle:")]
    if q:
        teile.append(f"Nicht lesbar: {', '.join(q)}.")
    warten, kopf = [t for k, t in faellig if not k.startswith("quelle:")], ""
    for zeigen in range(min(2, len(warten)), -1, -1):              # so viele Namen, wie in eine Push passen
        rest = len(warten) - zeigen
        kopf = f"Wartet auf dich: {'; '.join(warten[:zeigen])}{f' und {rest} weitere' if rest else ''}." if zeigen else f"{mehr(rest, 'Sache wartet', 'weitere Sachen warten')} im Büro auf dich." if rest else ""
        if len(" ".join([kopf, *teile])) <= MAX:
            break
    text = " ".join(filter(None, [kopf, *teile]))
    if len(text) > MAX:
        text = text[:MAX - 1].rstrip() + "…"
    da = {k for k, _ in l}
    neu = {k: v for k, v in gemeldet.items() if k in da or not lesbar and not k.startswith("quelle:")}
    neu.update({k: heute.isoformat() for k, _ in faellig})
    letzte = max((b["createdAt"] for b in shop or []), key=zeit, default=None)
    bis_neu = max(filter(None, [bis, letzte]), key=zeit, default=None) if shop is not None else bis
    return {"text": text, "stand": {"tag": heute.isoformat(), "gemeldet": neu, **({"bestellt_bis": bis_neu} if bis_neu else {})}}


# ---- Rohe Antworten der Werkzeuge lesen, egal wie sie verpackt sind
def _suche(x, passt):
    if isinstance(x, list):
        if x and all(isinstance(y, dict) and passt(y) for y in x):
            return x
        for y in x:
            r = _suche(y, passt)
            if r is not None:
                return r
    elif isinstance(x, dict):
        for y in x.values():
            r = _suche(y, passt)
            if r is not None:
                return r
    return None


def _json(p):
    """Datei als JSON, als Text mit einem JSON pro Zeile (so antwortet die Datenbank) oder als Ordner mit einer Datei pro Dokument."""
    p, d = Path(p), Path(p).with_suffix("")
    if not p.exists() and d.is_dir():
        return [{"id": f.stem, "data": _json(f)} for f in sorted(d.glob("**/*.json"))]
    try:
        roh = p.read_text(encoding="utf-8")
    except OSError:
        return None
    return _text(roh)


def _text(roh):
    try:
        x = json.loads(roh)
        if isinstance(x, list) and x and all(isinstance(y, dict) and y.get("type") == "text" and isinstance(y.get("text"), str) for y in x):
            return _text("\n".join(y["text"] for y in x))         # so speichert das Werkzeug grosse Antworten
        return x
    except ValueError:
        pass
    zeilen = []
    for z in roh.splitlines():
        try:
            zeilen.append(json.loads(z))
        except ValueError:
            pass
    zeilen = [z for z in zeilen if isinstance(z, dict)]
    docs = [z for z in zeilen if z.get("id") and isinstance(z.get("data"), dict)]
    if not docs and len(zeilen) == 1:
        return zeilen[0]
    n = next((z["count"] for z in zeilen if isinstance(z.get("count"), int)), len(docs))
    return docs if docs and n == len(docs) else None               # unvollständig übernommen gilt als nicht lesbar


def _leer(x, *namen):
    """Leere Liste nur, wenn die Antwort wirklich eine leere Liste der erwarteten Art enthält."""
    if x == []:
        return []
    return next(([] for k, v in x.items() if k in namen and v == [] or isinstance(v, dict) and _leer(v, *namen) == []), None) if isinstance(x, dict) else None


def dokumente(x):
    kennung = lambda d: d.get("id") or d.get("doc_id") or str(d.get("path", "")).split("/")[-1]
    l = _suche(x, lambda d: bool(kennung(d)))
    if l is None and isinstance(x, dict) and x.get("count") == 0:
        return []
    return _leer(x, "docs", "documents", "items", "results") if l is None else [{**(d["data"] if isinstance(d.get("data"), dict) else d), "id": kennung(d)} for d in l]


def sammlung(o, k):
    """Alle Seiten einer Sammlung (k.json, k-2.json …). Fehlt eine Seite, gilt die Sammlung als nicht lesbar."""
    alle, n, p = [], 1, o / f"{k}.json"
    while True:
        l = dokumente(_json(p))
        if l is None:
            return None
        alle += l
        weiter = p.exists() and re.search(r'\\*"nextCursor\\*"\s*:\s*\\*"[^"\\]', p.read_text(encoding="utf-8"))
        n += 1
        p = o / f"{k}-{n}.json"
        if not weiter and not p.exists():
            return alle


def lies(ordner):
    o = Path(ordner)
    shop, yt, cr = (_json(o / f"{n}.json") for n in ("shop", "youtube", "credits"))
    b = _suche(shop, lambda d: "createdAt" in d and "currentTotalPriceSet" in d)
    y = _suche(yt, lambda d: "date" in d and "views" in d)
    return {"db": {k: sammlung(o, k) for k in SAMMLUNGEN}, "shop": _leer(shop, "nodes") if b is None else b, "youtube": _leer(yt, "data") if y is None else y,
            "credits": cr if isinstance(cr, dict) and isinstance(cr.get("character_limit"), int) and isinstance(cr.get("character_count"), int) else None}
