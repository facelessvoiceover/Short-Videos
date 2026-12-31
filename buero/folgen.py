"""Auszug des Folgenplans fürs Büro. Nach Planänderungen: python3 buero/folgen.py, dann die Seite aktualisieren.
enthalten = Büro-Aufträge, die schon im Plan stehen; die Seite wendet sie nicht nochmals an."""
import json, sys
from pathlib import Path

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER.parent / "northloom"))
import nl

folgen = []
for z in nl.plan():
    x = nl.einstellungen()["folgen"].get(nl.kennung(z), {})
    folgen.append({"id": nl.kennung(z), "label": nl.label(z), "datum": z[nl.DATUM], "titel": nl.titel(z), "stelle": nl.stelle(z), "credits": int(z[nl.CREDITS]),
                   **({"gestrichen": True} if nl.gestrichen(z) else {}), **{k: x[k] for k in ("uhrzeit", "vorlauf", "wunsch") if k in x},
                   **({"sprache": "en"} if nl.englisch(nl.kennung(z)) else {}), **({"video": nl.url(z).split("v=")[-1]} if nl.url(z) else {})})
text = ",\n".join(json.dumps(f, ensure_ascii=False) for f in folgen)
(HIER / "folgen.json").write_text(f'{{"enthalten": {json.dumps(nl.einstellungen()["auftraege"])}, "folgen": [\n{text}\n]}}\n', encoding="utf-8")
print(len(folgen), "Folgen")
