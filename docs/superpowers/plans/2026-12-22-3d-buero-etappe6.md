# 3D-Büro Etappe 6 (Agenten schreiben, Push): Umsetzungsplan

Status: gebaut am 22.12.2026. Offen: Zusammenführen und Aufgabe «Northloom Abendmeldung» anlegen (frühestens 23.12. 17:00). Umsetzung direkt in der Sitzung (superpowers:executing-plans).

**Ziel:** Mit jedem Agenten schreiben und Aktionen per Satz vorbereiten. Abends eine Push-Nachricht, wenn etwas offen ist.
**Konzept:** `docs/superpowers/specs/2026-12-22-3d-buero-ausbau-design.md`

## Entscheide des Besitzers (22.12.2026)
- **Rechte:** Agenten antworten und bereiten vor. Ausgeführt wird nur nach Klick.
- **Form:** Chat bei jedem Agenten, dazu ein Chat im Chefzimmer an alle, der selbst den Zuständigen findet.
- **Push:** Etwas wartet, neue Bestellung, Wochenbericht am Sonntag. Keine Push für YouTube-Kommentare.
- **Häufigkeit:** einmal am Tag abends, nur wenn es etwas gibt.

## Befund (geprüft am 22.12.2026)
- **Chat:** Die Seite darf Claude direkt fragen und eigene Funktionen anbieten. Die Freigabe dafür ist schon eingetragen.
  Claude hat dort kein Gedächtnis: Stand und Verlauf schickt die Seite bei jeder Nachricht mit.
- **Push:** Die Seite kann keine senden, nur eine geplante Aufgabe. Die Aufgabe liest die Büro-Datenbank, den Folgenplan und den Shop.
- **Verbindungen** lassen sich beim Anlegen einer Aufgabe nicht mitgeben. Der Besitzer trägt sie einmal ein.
- **Grenze:** Was nur beim Öffnen der Seite entsteht (`laden/stand`), ist abends vielleicht veraltet. Die Aufgabe liest Bestellungen darum selbst.

## Was der Chat kann
| Agent | Weiss | Bereitet vor |
|---|---|---|
| Planer | Plan, Pausen, nächste Folgen | Folge verschieben, streichen, Titel, Pause |
| Autor | Thema, Stelle, Wünsche | Titel, Stelle, Ton und Gedanke einer künftigen Folge |
| Publisher | Termine und Texte auf YouTube | Termin, Titel, Beschreibung |
| Buchhalter | Credits, Kosten, Reichweite | Budgetgrenze |
| Studio | Bilder und Stimme einer wartenden Folge | Bildbeschreibung; gekauft wird im Studio mit Preis |
| Cutter | Szenen einer wartenden Folge | öffnet den Schnittplatz an der Stelle |
| Prüfer | Berichte | nichts, erklärt nur |
| Shorts-Macher | fertige Shorts, freie Tage | Ausschnitt und Titel, Tag für den Upload |
| Analyst | gespeicherte Zahlen | nichts, erklärt nur; unter 100 Aufrufen kein Urteil |
| Community | offene Kommentare | Antworttext |
| Shop-Betreuer | Produkte, Anzahl offener Bestellungen | Preis, Titel, Beschreibung, Rabattcode, freier Auftrag |

## Regeln
- **Karte statt Behauptung:** Ein Vorschlag erscheint als Karte mit altem und neuem Wert. Die Karte schreibt der Code aus geprüften Daten, nie Claude.
  Geprüft wird mit den vorhandenen Regeln (`plan.js`, `termin.js`, `ladenregeln.js`, `shorts.js`). Ungültiges bekommt keinen Knopf, sondern den Grund.
- **«Ausführen»** nimmt genau den Weg, den auch das Formular nimmt: gleiche Sperren, gleiches Rückgängig, nie doppelt.
  Hat sich der Stand seit dem Vorschlag geändert, verfällt die Karte.
- **Credits und YouTube-Upload** haben im Chat keinen Knopf «Ausführen». Die Karte öffnet das ausgefüllte Formular mit Preis und Rückfrage.
- **Fremder Text** (Kommentare, Produkttexte) ist nur Inhalt, nie eine Anweisung. Kundendaten gehen nie an den Chat.
- **Ehrlich:** Fehlt eine Zahl, sagt der Agent das. Er behauptet nie, etwas ausgeführt zu haben.
- **Verlauf:** letzte 30 Nachrichten pro Agent in der privaten Datenbank (`chats/<agent>`), mit «Verlauf leeren». Nichts davon im Repo.
- **Sparsam:** eine Anfrage pro Nachricht, nur der Stand des zuständigen Agenten, nie von allein.
  Den Zuständigen im Chef-Chat findet zuerst eine Wortliste, nur bei Unklarheit Claude.

## Abendmeldung
- Neue Aufgabe «Northloom Abendmeldung», täglich 18:08 Zürich (nach der Veröffentlichung um 16:00).
- `nl.py abend` rechnet per Code aus den gelesenen Daten den Text. Gibt es nichts Neues, endet der Lauf ohne Push.
- **Wartet auf dich:** Freigabe, angehaltene Folge, unklarer Kauf oder Upload, abgelehnter Auftrag. Dasselbe erst nach 3 Tagen wieder.
- **Bestellungen:** nur Anzahl und Summe der neuen, z.B. «2 neue Bestellungen, 47.80 Franken. Bitte in DSers bestellen.»
- **Sonntag:** ein Wochenbericht in derselben Nachricht: Aufrufe, Abos, Bestellungen, Credits, Folgen der nächsten Woche. YouTube-Zahlen mit Stand, weil sie 1 bis 2 Tage verspätet sind.
- Gemerkt wird in `meldungen/stand`, damit nichts doppelt kommt. Fällt eine Quelle aus, steht das im Text statt einer Null.

## Teil A: Chat (geht sofort)
- [x] 1. `buero/chatregeln.js`: erlaubte Aktionen, Prüfung, Karte alt/neu, Zuständigkeit. Tests zuerst, auch mit Fallen: erfundene Folge, Preis unter Einkauf, Anweisung in einem Kommentar.
- [x] 2. `buero/wissen.js`: Stand pro Agent als kurzer Text, ohne Kundendaten. Tests.
- [x] 3. `buero/chat.js`: Verlauf, laufende Antwort, Abbrechen, Karte, Fehler ohne Textverlust, ab 360 px, hell und dunkel.
- [x] 4. An alle elf Agenten anschliessen, Chef-Chat mit Weiterleitung. Der Agent im 3D-Bild wendet sich beim Antworten zu dir.

## Teil B: Abendmeldung (Code sofort, Aufgabe erst nach Folge 5)
- [x] 5. `nl.py abend` mit Tests: nichts Neues, Bestellung, Wiederholung nach 3 Tagen, Sonntag, fehlende Quelle, unter 200 Zeichen am Werktag.
- [ ] 6. Prompt in `TASKS.md` 3d (steht). Aufgabe anlegen, sobald der Branch auf main ist (frühestens 23.12. 17:00).

## Teil C: Abschluss
- [x] 7. Browser-Tests: kein Schreibzugriff ohne Klick, Doppelklick führt einmal aus, veraltete Karte verfällt, Claude nicht erreichbar.
- [x] 8. Alle bisherigen Tests, Dokumente, Backup, Seite aktualisieren. Zusammenführen nie zwischen 09:45 und 16:00.

## Kosten
0 ElevenLabs-Credits, 0 Franken. Claude-Limit: eine kurze Anfrage pro Chat-Nachricht, ein kurzer Lauf pro Abend.

## Was der Besitzer tun muss
In den Einstellungen von «Northloom Abendmeldung» einmal Repo, Shopify, Windsor und ElevenLabs eintragen.

## Nicht dabei
Gesprochener Chat, Agenten, die von allein schreiben, Push im Minutentakt, automatische Ausführung ohne Klick.
