# Northloom – YouTube-Bibelserie «Die Geschichte von Jesus» (automatisch) und Shop

Repo des christlichen Shops **Northloom** (https://northloom-ch.com, Shopify, Schweiz, CHF) von Sandro Dias Bravo.
**Vollständige Übergabe:** `northloom/README_NEUE_SESSION.md` · **Hauptanleitung Serie:** `northloom/longform/YOUTUBE_AUTOMATION.md` ·
**Backup in einer Datei:** `northloom/BACKUP_GESAMTDOKUMENTATION.md`.

**Neue Session:** `CLAUDE.md` zeigt zu jedem Wunsch den Weg, `python3 northloom/stand.py` den Stand der Folgen.

**Entscheid 21.12.2026 (Besitzer):** Werbung eingestellt, nichts wird automatisch gepostet ausser der YouTube-Folge.
Neue Optik der Serie ab Folge 5 (öffentlich seit 23.12.2026): Ölgemälde mit sich ausbreitenden Farbflecken, zweite Stimme «Hans»
für Bibelverse, ganze Untertitel, Wir-Form, Hook, Gebet + Segen, 8–12 Min, lange Kapitel geteilt (max. 760 Bibelwörter pro Folge),
Staffeln im Wechsel chronologisch ↔ Jesus (1 Urgeschichte, 2 Lukas, 3 1. Mose 12–50 …), Playlist `PLRX3wy7r1Acc`, unabhängige Prüfung vor dem Upload.

**Entscheid 30.12.2026 (Besitzer):** automatisch nur Mittwoch und Samstag, Feiertagsfolgen am Feiertag. Sonntag meldet sich der Besitzer mit einer Bibelstelle, zuerst Interview, dann Video (`northloom/longform/SONNTAG.md`); öffentlich nie erwähnen. Menge-Bibel statt Luther 1912, wenig Wörter erklären, dafür Sinn und verschiedene Auslegungen ohne Wertung.

## Was automatisch passiert (Europe/Zurich)
| Zeit | Aufgabe | Was |
|---|---|---|
| täglich 05:07 | Daily credits and performance report | nur ElevenLabs-Credits: übrig, Folgen möglich, geplante Folgen bis zur Erneuerung (Push) |
| täglich 08:47 (Folge Mi/Sa + Feiertage) | Northloom Serie | produziert die Folge (`northloom/longform/episode2.py`, `"style": "oil"`), Upload privat für 16:00, Thumbnail, Playlist |
| täglich 18:08 | Northloom Abendmeldung | höchstens eine Push-Nachricht, nur wenn etwas offen oder bestellt ist |
| per Klick im 3D-Büro | Northloom Büro-Ausführer, Northloom Shop-Auftrag | trägt Aufträge in den Folgenplan ein; erledigt Shop-Aufträge |

Gelöscht: Producer (Werbe-Videos), Poster, Montags-Recherche (21.12.2026), Desktop-Ablage (nicht mehr vorhanden, geprüft 23.12.2026; Ersatz `northloom/desktop_ablage.ps1`). Windsor erlaubt **1 YouTube-Upload pro Tag** (Reset 09:00 Zürich) und bleibt kostenlos, nur YouTube ist verbunden.

## Wichtige Dateien
- **`northloom/nl.py`** – Werkzeug für alles Mechanische der Serie (Plan, Prüfungen, Download, Render, PR, Upload-Daten) · `northloom/longform/ABLAUF_KURZ.md` – Tageslauf · `northloom/stand.py` – Stand der Folgen auf einen Blick · `northloom/desktop_ablage.ps1` – PC-Ablage ohne Claude
- `northloom/longform/YOUTUBE_AUTOMATION.md` – Ablauf einer Folge · `northloom/longform/plan_year1.json` – Folgenplan · `northloom/TASKS.md` – Aufgaben-Texte
- `northloom/longform/episode2.py` – Renderer · `leben.py` (mit `bewegung.py`, `tiere.py`) – Gratis-Bewegung in den Ölbildern ab Folge 6 (Besitzer 24.12.2026: Wasser, Feuer, Himmel, Laub, Tiere; feste Dinge nie; bei Fehlern bleibt das Bild still) · `make_scene.py` – Stimmen + Untertitel · `make_thumb.py` – Thumbnail · `dl.py` – Downloads
- Ab Folge 8 (Besitzer 29.12.2026): `northloom/longform/vers.py` – Bibelvers gross zum Mitlesen auf verblasstem Gemälde · `nl.py clips` und `northloom/longform/schaerfe.py` – Erklärbilder nach dem Ausmalen 10 s mit OpenArt Vivix W1 animiert (720p Standard, 1080p nur komplexe Szenen, höchstens 1'350 OpenArt-Credits pro Folge)
- Ab Folge 10 (Besitzer 2.1.2027): mehrere bewegte Ölgemälde pro Szene mit harten Schnitten, Feld `bilder` in `new_scenes.json` (`nl.py` `schuesse`, `clip_wuensche`, `cues_teilen`; `episode2.py` Klasse `Bilder`); `auf_groesse` hält jedes Video unter 100 MB
- `northloom/bible/bible.py` – Menge-Bibel 1939 ab Folge 9, `--luther` für Lutherbibel 1912 (wortgetreu zitieren) · `northloom/check.py` – Gratis-Selbsttest
- Archiv (Werbung): `northloom/PRODUCER.md`, `render_ad.py`, `plan.csv`, `QUEUE.md`, `longform/TEASERS.md`

## Feste Regeln
Nichts bezahlen · Bestellungen bestätigt der Besitzer · Bibelverse wortgetreu Menge 1939 (Folgen 1 bis 8 Luther 1912), «ss» statt «ß» · Jesus nie mit Gesicht ·
kein @-Handle in Texten · nie einen ElevenLabs-Aufruf wiederholen · Repo nur per kurzem Branch + PR (REST) · nach jeder Änderung Dokumente + Backup aktualisieren.

## 3D-Büro (`buero/`)

Private Claude-Seite: zeigt die Agenten in einer Villa mit eigenen Zimmern, den Live-Stand der Serie, Credits und die geplanten Aufgaben. Aufbau in `buero/README.md`, Konzept in `docs/superpowers/specs/`.
Publisher ändert Termin und Texte auf YouTube erst nach Klick. Planer schickt Aufträge, `nl.py plan` prüft sie und schreibt `plan_year1.json` und `longform/einstellungen.json` (Freigabe auto/warten, Uhrzeit, Vorproduktion).
Buchhalter zeigt Kosten und Reichweite (`nl.py` stoppt über 11'000 Credits pro Folge oder unter 10'000 Reserve), Prüfer die Checkliste (`nl.py bericht`), das Archiv im Salon jede Folge mit Ablauf.
Shop-Betreuer, Community, Analyst und Shorts-Macher arbeiten auf Klick: Shop führen (mit Rückgängig), Kommentare beantworten, Zahlen lesen, Shorts hochladen.
Seit 31.12.2026 bestellt der Besitzer dort zusätzliche Zeichentrick-Shorts zu fertigen Folgen, englisch oder deutsch (`buero/shortneu.js`, `nl.py hook J1F03-en`). Seit 2.1.2027 wählt er dort auch den Stil: Zeichentrick wie bei Kain oder flache Figuren aus Code ohne OpenArt (`nl.py hook J1F03-en-papier`, `northloom/papier.py`, `northloom/papier/`).
Shorts seit 30.12.2026 als 2D-Zeichentrick, automatisch nach jeder Folge ab Folge 9 (vom Besitzer am Muster «Kain» abgenommen): `nl.py hook <J>` (`northloom/hook.py`). Frage am Anfang, Antwort erst im letzten Satz; zuerst gehetzt mit Herzschlag, ab Gottes Antwort still und ruhig; je Satz ein eigenes Bild (GPT Image 2.5 Sunburst mit Figurenblatt) und ein Clip (Vivix W1), beides über OpenArt; Erzähler Toni, Verse Hans, Figuren eigene Stimmen, Gott nie. Rund 700 bis 1'000 ElevenLabs- und 600 OpenArt-Credits, höchstens 1'000 und 800. Alte Art `nl.py short` (0 Credits) nur noch für alte Folgen.
Chat mit jedem Agenten und im Chefzimmer (`buero/chat.js`, Regeln `buero/chatregeln.js`): Claude schlägt vor, der Code prüft und zeigt eine Karte, ausgeführt wird nur nach Klick. Abends rechnet `nl.py abend` (`northloom/abend.py`) höchstens eine Push-Nachricht.
