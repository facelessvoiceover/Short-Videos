# 3D-Büro Etappe 4 (Buchhalter, Prüfer, Verlauf): Umsetzungsplan

Status: gebaut am 22.12.2026, Schritte mit dem Besitzer abgestimmt. Offen: Satz für den Bericht in der Serie und Zusammenführen, beides nach Folge 5.

**Entscheide des Besitzers:** Grenze 9'000 pro Folge, Reserve 10'000, beim Überschreiten stoppen und fragen, Reichweite zuoberst. Prüfer: neuste Folge zuoberst, immer alle Punkte, Warnungen halten nicht auf, Chefzimmer nur bei Fehlern. Archiv: Regal rechts neben dem Kamin, Leder und Gold, Rot bei Fehler, Bernstein bei unvollständig; Ablauf bleibt, bis der Besitzer ihn per Knopf löscht.

**Ziel:** Im Büro sehen, was jede Folge gekostet hat, wie weit die Credits reichen, was geprüft wurde und was wann passiert ist.
**Konzept:** `docs/superpowers/specs/2026-12-22-3d-buero-ausbau-design.md`
**Voraussetzung:** Folge 5 ist sauber gelaufen, Etappen 2 und 3 und die Villa sind auf `main`, der Büro-Ausführer läuft.

## Befund
- **Kosten:** Der Plan zeigt für Folge 1 bis 4 den Schätzwert 6'100. Gemessen sind nur Folge 3 (5'556) und Folge 4 (5'663).
  Ab Folge 5 steht jeder Einzelpreis in `gen.json`.
- **Prüfung:** `nl.py pruefen` speichert nur «ok» und Prüfsummen. Einzelne Punkte und das Urteil des zweiten Agenten gehen verloren.
- **Verlauf:** Im Büro liegt noch keine Meldung, die erste kommt mit Folge 5. Die Seite liest höchstens die letzten 60.
- **Repo-Dateien** kann die Seite nicht lesen. Kosten und Prüfliste müssen in ihre Datenbank.
- **YouTube-Zahlen** kommen über Windsor. Geprüft am 22.12.: Aufrufe, Minuten, gesehener Anteil, Likes, Kommentare, neue Abos.
  Folge 3 und 4 fehlten noch, sie sind erst seit 21. und 22.12. öffentlich.

## Festlegungen
- **Bericht pro Folge:** Neuer Befehl `nl.py bericht J` baut ohne KI ein kleines JSON (unter 20 KB): Kosten je Szene für Bild und Stimme,
  Prüfpunkte, Dauer. Die Serie legt es am Ende mit einem Aufruf in `berichte/<J>` ab. Schlägt das fehl, läuft die Folge trotzdem weiter.
- **Buchhalter:** Kosten pro Folge, geschätzt gegen gemessen. Nachkäufe aus dem Studio zählen dazu. Fehlt eine Messung, steht «geschätzt».
  Vorschau bis Monatsende und bis zur Erneuerung der Credits.
- **Budgetgrenze:** zwei Werte, pro Folge und pro Credits-Monat. Start: beide aus. Gespeichert über den Ausführer in `einstellungen.json`.
  Würde eine Folge die Grenze überschreiten, stoppt sie **vor** dem ersten bezahlten Aufruf, mit Push und Eintrag im Chefzimmer.
  Dort: Grenze ändern oder diese Folge einmalig erlauben. Im Studio sperrt die Grenze den Kaufknopf.
- **Prüfer:** Checkliste pro Folge in vier Gruppen: Skript und Bibelverse, Bild und Ton, YouTube-Texte, Sichtprüfung.
  Jeder Punkt: bestanden, Warnung oder Fehler, mit Messwert. Nur lesen: kein Durchwinken von Hand, keine eigenen Regeln.
- **Verlauf:** Archivregal im Salon, ein Ordner pro Folge mit Ablauf und Uhrzeiten, Kosten, Prüfung, Aufträgen, Käufen und YouTube-Link.
  Filter: alle, Probleme, Aufträge. Nichts wird automatisch gelöscht.
- **YouTube-Zahlen:** Abruf beim Öffnen des Buchhalters, höchstens einmal pro Stunde, mit Stand-Angabe. Keine Bewertung, das macht später der Analyst.
- **Alte Folgen:** Folge 1 bis 5 bekommen eine nachträgliche Messung von Video und Texten, so beschriftet. Rest: «nicht aufgezeichnet».

## Worauf besonders achten (je ein Test)
1. Ersetztes Bild oder neue Stimme: der erste und der zweite Kauf zählen, keiner doppelt.
2. Grenze greift genau bei Gleichstand nicht, bei einem Credit darüber schon. Bei «Weiter» zählen bereits bezahlte Teile nicht nochmals.
3. Monatswechsel und Credits-Erneuerung am selben Tag: Vorschau rechnet nie mit altem Rest.
4. Bericht fehlt, ist halb oder alt: Anzeige sagt das, kein leerer Haken und kein falsches «bestanden».
5. YouTube liefert für eine neue Folge noch nichts: «noch keine Zahlen» statt 0.

## Teil A: Daten
- [x] 1. `pruefen` hält jeden Punkt mit Messwert fest, Verhalten beim Hochladen bleibt gleich. `upload --sicht` nimmt das Urteil des zweiten Agenten auf.
- [x] 2. `nl.py bericht J` mit Tests. Berichte für Folge 1 bis 5 nachtragen.
- [x] 3. Budgetgrenze in `nl.py` (vor `auftrag`) und in `buero/plan.js`, gemeinsame Beispiele prüfen beide.

## Teil B: Büro
- [x] 4. `buero/konto.js`: Kosten, Vorschau, Grenze als reine Rechnung mit Tests.
- [x] 5. `buero/buchhalter.js`: Übersicht, Balken pro Folge, Grenze einstellen, YouTube-Zahlen.
- [x] 6. `buero/pruefer.js`: Checkliste, Folge wählbar, Fehler zuoberst.
- [x] 7. `buero/verlauf.js`: Archivregal im Salon (Tippen aufs Regal öffnet es), Filter; der ganze Ablauf einer Folge wird beim Öffnen geladen, Löschen per Knopf.
- [x] 8. Chefzimmer: «Budgetgrenze erreicht» mit Sprung zum Buchhalter.

## Teil C: Anschluss
- [ ] 9. Ablauf und Prompt der Serie: ein Satz für den Bericht, per `update_trigger`, nie neu anlegen.
- [ ] 10. Alle Tests, Handy ab 360 px, dunkel und hell, Dokumente, Backup, Seite aktualisieren.
  Zusammenführen nie zwischen 09:45 und 16:00.

## Kosten
0 ElevenLabs-Credits für Bau, Tests und Betrieb. Die Serie braucht pro Folge einen zusätzlichen kurzen Aufruf.

## Nicht dabei
Kosten in Franken (die Seite kennt nur Credits), Einnahmen, Verbesserungsvorschläge, Ändern von Prüfregeln.
