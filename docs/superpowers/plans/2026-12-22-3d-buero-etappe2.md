# 3D-Büro Etappe 2 (Publisher und Planer): Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Umsetzung direkt in der Sitzung.

Status: wartet auf Freigabe (22.12.2026).

**Ziel:** Termin, Texte, Thumbnail, Freigabe und Folgenplan im Büro selbst bedienen.
**Aufbau:** Alles an einem hochgeladenen Video ändert die Seite direkt über Windsor, ohne KI. Änderungen am Folgenplan
trägt eine neue Aufgabe «Northloom Büro-Ausführer» mit `nl.py` ins Repo ein. Das Repo bleibt die einzige Wahrheit für die Serie.
**Technik:** JavaScript-Module ohne Build, `node --test`, Python-Standardbibliothek, `unittest`, Playwright.
**Konzept:** `docs/superpowers/specs/2026-12-22-3d-buero-ausbau-design.md`

## Geprüft am 22.12.2026 (nur gelesen)
- Windsor meldet auch private, geplante Videos (Folge 4: `private`) mit Titel, Tags und Bildadresse. Feld `video_description` gibt es laut Feldliste.
- Den **geplanten Zeitpunkt** liefert Windsor nicht. Das Büro merkt ihn sich selbst (`videos/<video_id>`).
- `nl.py upload` erlaubt nur «heute 16:00». Szenenbilder werden nicht gespeichert, nur `thumb.jpg`.
- Kein Tag im Plan ist doppelt belegt.

## Festlegungen
- **Freigabe:** Steht der Schalter auf «wartet auf mich», lädt die Serie das Video **privat ohne Termin** hoch. Du schaust es auf
  YouTube an. «Freigeben» setzt im Büro nur noch den Termin. Kein zweiter Upload, kein weiterer Claude-Lauf.
- **Schalter:** In dieser Etappe nur vor der Veröffentlichung. Skript und Bilder folgen in Etappe 3, weil ein Lauf nicht stundenlang warten kann.
- **Uhrzeit:** Standard 16:00. Vor 14:00 wird die Folge am Vortag produziert, weil die Serie erst um 10:47 startet.
- **Vorproduzieren:** 0 bis 7 Tage vor dem Termin. Höchstens eine Produktion pro Tag.
- **Verpasste Produktion** wird nie automatisch nachgeholt (Schutz vor doppelten Credits).
- **Pausentage:** Reguläre Folgen rücken auf den nächsten Mi, Sa oder So nach, Spezialfolgen behalten ihr Datum.
- **Reihenfolge:** Ändert ein Verschieben die Bibel-Reihenfolge, warnt das Büro. Bereits produzierte Folgen nennen die nächste Folge fest im Video.
- **Spezialfolge hinzufügen:** zeigt vorher rund 6'100 Credits, den Rest und wie viele Folgen er noch erlaubt.

## Feste Regeln
- Serie nie zum Testen starten, keine ElevenLabs-Credits. Kein Schreibaufruf an YouTube ohne Klick des Besitzers.
- Ein Windsor-Aufruf wird nie automatisch wiederholt. Bei unklarem Ausgang: Stand neu lesen und anzeigen.
- Ohne neue Einstellungen muss `nl.py` genau dasselbe ausgeben wie heute.
- `nl.py` erst nach dem ersten Live-Lauf (Folge 5, 23.12.) nach `main`, nie zwischen 09:45 und 16:00 Uhr.
- Adresse der Seite nie ins Repo. Fremde Werte nur mit `textContent`. Zeiten in Europe/Zurich, Schweizer «ss».

## Worauf besonders achten (je ein Test)
1. Termin in der Vergangenheit, in unter 15 Minuten oder in der nicht vorhandenen Stunde der Sommerzeit: abgelehnt.
2. Video ist inzwischen öffentlich: Termin gesperrt, Texte weiter änderbar.
3. Zwei Folgen am selben Tag oder zwei Produktionen am selben Tag: abgelehnt.
4. Auftrag verändert, unvollständig oder doppelt gesendet: Prüfsumme und Auftragsnummer verhindern eine falsche oder zweite Ausführung.
5. Titel über 100, Beschreibung über 5000 Zeichen, «ß» oder «@», fehlende Shop-Fussnote: Speichern gesperrt.

## Teil A: Publisher für hochgeladene Videos (ohne neue Aufgabe)

### Aufgabe 1: Machbarkeit an der Seite
- [ ] Seite um Windsor erweitern: `get_data`, `youtube_update_video_details`, `youtube_update_video_thumbnail`. Lesen auf der echten Seite prüfen.
- [ ] Der Besitzer ändert per Klick bei einem privaten Video die Uhrzeit um 5 Minuten. Erwartet: neue Zeit in YouTube Studio.
- [ ] Einmal-Aufgabe prüft, ob ein geplanter Lauf Bilder als Dateien der Seite hochladen kann. Wenn nein: Szenen werden mit
  Beschreibung und Link zum Bild gewählt statt mit Vorschau.

### Aufgabe 2: `buero/termin.js` (reine Logik), Test `buero/termin.test.mjs`
- `zuerich(datum: 'JJJJ-MM-TT', zeit: 'HH:MM') -> string|null`: ISO mit Zeitzone, `null` bei nicht vorhandener Zeit
- `pruefeTermin(iso, video, jetzt) -> {ok, grund}`
- `pruefeTexte({titel, beschreibung, tags}) -> string[]` (Fehlerliste)
- [ ] Tests: `zuerich('2026-12-23','18:00') === '2026-12-23T18:00:00+01:00'`, `zuerich('2027-06-02','18:00')` endet auf `+02:00`,
  `zuerich('2027-03-28','02:30') === null`, dazu Punkte 1, 2 und 5 der Liste oben

### Aufgabe 3: Arbeitsplatz Publisher in `buero/publisher.js`
- `erstellePublisher(wurzel, {mcp, db, frage, melde}) -> {zeige(video), schliesse()}`
- [ ] Liste: wartet auf OK, geplant, öffentlich. Bei fehlendem Zeitpunkt steht «Termin unbekannt, in YouTube Studio prüfen».
- [ ] Formular für Datum, Uhrzeit, Titel, Beschreibung, Schlagwörter, mit Zeichenzähler. Bestätigung zeigt Alt und Neu, gesendet wird nur Geändertes.
- [ ] «Freigeben» setzt den Termin und den Link «Nächste Folge» in der vorherigen Folge.
- [ ] Klicktests: Speichern sendet genau einen Aufruf, Doppelklick sendet keinen zweiten, Fehler lässt Eingaben stehen, öffentliches Video sperrt den Termin

## Teil B: Planer

### Aufgabe 4: `buero/plan.js` (reine Logik), Test `buero/plan.test.mjs`
- Änderung immer mit festen Werten, nie «plus 2 Tage»: `{id, datum?, uhrzeit?, vorlauf?, gestrichen?}` oder `{neu:{id, datum, titel, stelle, botschaft}}`
- `wende(folgen, aenderungen) -> Folge[]`, `pruefePlan(folgen) -> {fehler[], warnungen[]}`, `pausiere(folgen, von, bis) -> Aenderung[]`
- Gemeinsame Beispiele in `buero/plan_beispiele.json`, damit JavaScript und Python dasselbe Ergebnis liefern
- [ ] Tests: verschieben, streichen, Spezialfolge, Pause über ein Wochenende, Punkt 3 der Liste, Reihenfolge-Warnung

### Aufgabe 5: `nl.py` lernt Einstellungen, Test `northloom/test/test_nl.py`
- Neue Datei `northloom/longform/einstellungen.json`: `{"freigabe":"auto"|"warten","folgen":{"J1F07":{"uhrzeit":"18:00","vorlauf":1}},"auftraege":["<nr>"]}`; fehlt sie, gilt alles wie heute
- `nl plan <auftrag.json>`: prüft Prüfsumme und Nummer, ändert `plan_year1.json` und `einstellungen.json`, meldet `ok` oder Fehler
- `nl heute`: wählt nach Produktionstag (Termin minus `vorlauf`); `nl upload`: Termin aus den Einstellungen, bei «warten» privat ohne `publish_at`
- `nl nachher`: bei «warten» Status `hochgeladen, wartet auf OK <url>` und kein Link in der vorherigen Folge
- `nl repo --folge`: speichert zusätzlich `szenen/NN.jpg` (1280×720)
- [ ] Alle bestehenden Tests unverändert grün, neue Tests für jede Zeile oben, gleiche Ausgabe ohne Einstellungen
- [ ] `ABLAUF_KURZ.md` nachführen: Zeitangabe 16:00 durch den Termin aus `nl upload` ersetzen, neuer Zustand `wartet` für das Büro

### Aufgabe 6: Kalender in `buero/kalender.js`
- [ ] Monatsansicht am Computer, Liste am Handy. Antippen öffnet die Folge: verschieben, Uhrzeit, vorproduzieren, streichen.
- [ ] Änderungen sammeln, dann ein Knopf «Plan übernehmen». Stand pro Auftrag: entworfen, gesendet, übernommen, abgelehnt mit Grund.
- [ ] Klicktests: zwei Folgen am selben Tag abgelehnt, Abbruch verwirft, abgelehnter Auftrag bleibt sichtbar

### Aufgabe 7: Aufgabe «Northloom Büro-Ausführer»
- Ohne Zeitplan, startet nur durch Klick im Büro. Text des Starts enthält den Auftrag samt Nummer und SHA-256.
- Lauf: Repo aktualisieren, `nl plan`, `nl repo`, Ergebnis nach `auftraege/<nr>` im Büro. Kein ElevenLabs, kein Windsor.
- [ ] Der Besitzer trägt in den Einstellungen der Aufgabe das Repo ein (wie bei der Serie).
- [ ] Probe mit einer weit entfernten Folge verschieben und zurück. Erwartet: beide Änderungen in `main`, Plan am Ende wie vorher.

## Teil C: Freigabe und Thumbnail

### Aufgabe 8: Schalter und Thumbnail
- [ ] Schalter «automatisch / wartet auf mich» beim Publisher, Start: automatisch. Wechsel läuft über den Ausführer.
- [ ] Serie sendet bei «wartet» eine Push-Nachricht mit dem YouTube-Link. Der Publisher im Büro winkt.
- [ ] Thumbnail: Szene und Text wählen, Ausführer baut es mit `make_thumb.py`, danach setzt die Seite es per Klick ein. Nur für Folgen, die nach Aufgabe 5 entstehen.

### Aufgabe 9: Abschluss
- [ ] Logik- und Klicktests, Bildschirmfotos Handy und Computer, `check.py`
- [ ] `TASKS.md`, `README_NEUE_SESSION.md`, `buero/README.md`, Backup, Pull Request
