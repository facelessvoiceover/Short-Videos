# Northloom 3D-Büro

Private Claude-Seite mit dem Team in 3D, Live-Stand und Steuerung der geplanten Aufgaben.
Konzept und Plan: `docs/superpowers/`. Adresse der Seite nie hier eintragen (Repo ist öffentlich).

- `logik.js`: Zustände, Sperre gegen Doppelstart, Zeitplan. Test: `node --test buero/logik.test.mjs`
- `szene.js`: 3D-Szene (three.js 0.187.0 in `vendor/`, MIT)
- `app.js`, `index.html`: Daten und Bedienung
- `folgen.json`: Auszug aus `northloom/longform/plan_year1.json`. Nach Planänderungen neu erzeugen und Seite aktualisieren.
