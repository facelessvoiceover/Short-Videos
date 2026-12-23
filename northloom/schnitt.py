"""Schnittliste einer Folge: Regeln und Zeiten. Dieselben Regeln stehen in buero/schnitt.js; buero/schnitt_beispiele.json prüft beide.

Liste: {"clips":[{"szene","von","bis","zoom","uebergang","bild"?,"stumm"?,"texte"?}], "titel":{l1,l2,l3,dauer}, "ende":{l1..l4,dauer},
"musik":1, "stimme":1, "untertitel":true}. von/bis = Sekunden im Ton der Szene. Ohne Liste gilt die Standardfassung.
Material: {"03": {"dauer": 31.2, "cues": [[a, b, "Text"]], "vers": true}}"""
ZOOM, UEBERGANG = ("aus", "rein", "raus"), ("wischen", "blende", "hart")
VOR, NACH, WISCH, KARTE, NAH = 0.7, 1.2, 1.5, 9.0, 0.06


def standard(material):
    return {"clips": [{"szene": k, "von": 0, "bis": round(m["dauer"], 2), "zoom": "aus", "uebergang": "wischen"} for k, m in sorted(material.items())],
            "musik": 1, "stimme": 1, "untertitel": True}


def zeiten(liste, material):
    """Pro Clip Start und Teile der Dauer; danach Beginn der Endkarte und Gesamtlänge."""
    c, t, aus, z1 = liste["clips"], (liste.get("titel") or {}).get("dauer", KARTE), [], 1.0
    weiter = [i > 0 and x["szene"] == c[i - 1]["szene"] and x.get("bild") == c[i - 1].get("bild") and abs(x["von"] - c[i - 1]["bis"]) < 0.05 for i, x in enumerate(c)] + [False]
    for i, x in enumerate(c):
        hart = x["uebergang"] == "hart" and i < len(c) - 1
        vor, nach, wisch = 0 if weiter[i] else VOR, 0 if weiter[i + 1] else 0.5 if hart else NACH, 0 if weiter[i + 1] or hart else WISCH
        z0 = z1 if weiter[i] else 1 + NAH if x["zoom"] == "raus" else 1.0
        z1 = 1 + NAH if x["zoom"] == "rein" else 1.0 if x["zoom"] == "raus" else z0
        d = x["bis"] - x["von"]
        aus.append({"start": round(t, 2), "vor": vor, "ton": round(d, 2), "nach": nach, "wisch": wisch, "weiter": weiter[i], "z0": z0, "z1": z1})
        t += vor + d + nach + wisch
    return aus, round(t, 2), round(t + (liste.get("ende") or {}).get("dauer", KARTE), 2)


def cues(clip, material):
    if clip.get("stumm"):
        return []
    aus = []
    for i, (a, b, t) in enumerate(material[clip["szene"]]["cues"]):
        a, b = max(a, clip["von"]) - clip["von"], min(b, clip["bis"]) - clip["von"]
        if b - a > 0.15:
            aus.append([round(a, 2), round(b, 2), (clip.get("texte") or {}).get(str(i), t)])
    return aus


def _zahl(x, lo, hi):
    return type(x) in (int, float) and lo <= x <= hi


def pruefe(liste, material):
    f, w = [], []
    c = liste.get("clips")
    if not isinstance(c, list) or not 1 <= len(c) <= 60:
        return ["Es braucht 1 bis 60 Szenenteile"], w
    if set(liste) - {"clips", "titel", "ende", "musik", "stimme", "untertitel"}:
        f.append("Unbekannte Angabe in der Schnittliste")
    for i, x in enumerate(c, 1):
        m = material.get(x.get("szene"))
        if not m or x.get("bild") is not None and x["bild"] not in material:
            f.append(f"Teil {i}: Szene oder Bild gibt es nicht")
            continue
        if not _zahl(x.get("von"), 0, m["dauer"]) or not _zahl(x.get("bis"), 0, m["dauer"] + 0.02) or x["bis"] - x["von"] < 1:
            f.append(f"Teil {i}: Anfang und Ende prüfen, mindestens 1 Sekunde")
        if x.get("zoom") not in ZOOM or x.get("uebergang") not in UEBERGANG:
            f.append(f"Teil {i}: Zoom oder Übergang ungültig")
        f += [f"Teil {i}: Untertitel ungültig" for t in (x.get("texte") or {}).values() if not _text(t, 140)]
    for n, felder in (("titel", ("l1", "l2", "l3")), ("ende", ("l1", "l2", "l3", "l4"))):
        k = liste.get(n)
        if k is not None and (set(k) - {*felder, "dauer"} or not _zahl(k.get("dauer", KARTE), 5, 15) or any(k.get(l) and not _text(k[l], 80) for l in felder)):
            f.append(f"{'Titelkarte' if n == 'titel' else 'Endkarte'}: Text oder Dauer ungültig")
    if not _zahl(liste.get("musik", 1), 0, 2) or not _zahl(liste.get("stimme", 1), 0.5, 1.2):
        f.append("Lautstärke ungültig")
    if f:
        return f, w
    ges = zeiten(liste, material)[2]
    if not 60 <= ges <= 750:
        f.append(f"Video wäre {ges / 60:.1f} Minuten lang, erlaubt sind 1 bis 12.5")
    elif ges < 450:
        w.append(f"Video wäre nur {ges / 60:.1f} Minuten lang, üblich sind 8 bis 12")
    for k, m in sorted(material.items()):
        da = sorted((x["von"], x["bis"]) for x in c if x["szene"] == k)
        ende, luecke = 0, 0
        for a, b in da:
            luecke, ende = luecke + max(0, a - ende), max(ende, b)
        if m.get("vers") and luecke + m["dauer"] - ende > 0.5:
            w.append(f"Szene {k} enthält einen Bibelvers und ist gekürzt oder gelöscht")
    return f, w


def _text(t, n):
    return isinstance(t, str) and len(t) <= n and not any(z in t for z in "ß@[]<>")


def passe_an(liste, dauern):
    """Neu gesprochene Szenen (dauern: Szene -> neue Länge) laufen wieder ganz, ihre übrigen Teile fallen weg. Wie passeAn in buero/schnitt.js."""
    aus, da = [], set()
    for c in liste["clips"]:
        if c["szene"] in dauern:
            if c["szene"] in da:
                continue
            da.add(c["szene"])
            c = {**{k: v for k, v in c.items() if k != "texte"}, "von": 0, "bis": dauern[c["szene"]]}
        aus.append(c)
    return {**liste, "clips": aus}


def marken(paare):
    """Kapitel aus (Sekunde, Name): YouTube zeigt sie nur, wenn sie bei 0:00 beginnen und jedes mindestens 10 s dauert."""
    aus = []
    for t, n in paare:
        if not aus:
            aus = [(0, n)] if t < 10 else [(0, "Titel"), (t, n)]
        elif t - aus[-1][0] >= 10:
            aus.append((t, n))
    return aus or [(0, "Titel")]


def kapitel(liste, material, namen):
    """[(Sekunde, Name)]: jede Szene beim ersten Auftritt."""
    aus, da = [], set()
    for x, z in zip(liste["clips"], zeiten(liste, material)[0]):
        if x["szene"] in namen and x["szene"] not in da:
            da.add(x["szene"])
            aus.append((z["start"], namen[x["szene"]]))
    return marken(aus)
