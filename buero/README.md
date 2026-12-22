# Northloom 3D-Büro

Private Claude-Seite mit dem Team in 3D, Live-Stand und Steuerung der geplanten Aufgaben.
Konzept und Plan: `docs/superpowers/`. Adresse der Seite nie hier eintragen (Repo ist öffentlich).

- `logik.js`: Zustände, Sperre gegen Doppelstart, Zeitplan. Test: `node --test buero/logik.test.mjs`
- `szene.js`: Kamera, Licht, Bewegung (three.js 0.187.0 in `vendor/`, MIT)
- `loft.js`: Räume und Möbel; `figuren.js`: Agenten; `bauteile.js`: Baukasten, verschmilzt feste Teile
- `wege.js`: Laufwege über Gang und Treppe; `licht.js`: Tageslicht nach Zürcher Uhrzeit; `klang.js`: Geräusche ohne Dateien
- `app.js`, `index.html`: Daten und Bedienung
- `folgen.json`: Auszug aus `northloom/longform/plan_year1.json`. Nach Planänderungen neu erzeugen und Seite aktualisieren.
- Live-Stand: Aufgabe «Northloom Serie» schreibt Meldungen (Wortlaut in `northloom/TASKS.md`, Abschnitt 3). Credits liest die Seite direkt aus ElevenLabs.
- Neue Agenten (Shorts-Macher, Analyst, Community, Shop-Betreuer) sind Platzhalter bis zu ihrer Etappe.
