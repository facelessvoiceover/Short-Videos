# Agenten: Körper, Hände, Gesten – Bauplan (Etappe 1)

> Ausführung: superpowers:executing-plans, Aufgabe für Aufgabe in dieser Sitzung.

**Ziel:** Elf Agenten mit durchgehendem Körper, richtigen Griffen und zufälligen, zur Tätigkeit passenden Gesten je Charakter.
**Aufbau:** Oberflächen entstehen aus Abstandsformeln (weich verschmolzene Grundformen) und werden zu einem Netz pro Figur. Haltung = Grundhaltung der Tätigkeit + Geste + Charakter, danach weich gefedert, zuletzt Arme und Beine per Gelenkrechnung.
**Konzept:** `docs/superpowers/specs/2026-12-23-realistische-villa-design.md`

## Feste Regeln
- Nur Code, keine Credits, keine fremden Modelle. three.js wie vorhanden, kein Build.
- Eine Figur bleibt ein Zeichenaufruf (ohne Gegenstände). `pose(f, p, t, dt, ruhig)` und `baueFigur(id)` behalten ihre Signatur.
- Haare, Kleider und Farben bleiben. «Weniger Bewegung» zeigt eine ruhende Haltung.
- Knöpfe, Aufgaben, Chat, Uploads, Shop werden nicht berührt.

## Dateien
- `buero/guss.js`: `guss(f, xs, ys, zs)` → Punkte, Normalen, Index; `smin`, `kapsel`, `ei`.
- `buero/koerper.js`: `LOOK`, Masse, Skelett, Körper, Kopf, Haar, Hand; `baueKoerper(id, fern)`.
- `buero/griffe.js`: Gegenstände, Griffe je Hand, Fingerstellungen.
- `buero/gesten.js`: `CHARAKTER`, `GESTEN`, `grundhaltung`, `waehleGeste`; reine Rechnung ohne 3D.
- `buero/figuren.js`: `baueFigur`, `pose`, Katze.

## Aufgaben (je: Test rot → Code → Test grün → Bild ansehen → Commit)
1. **Guss:** Kugel mit Radius 0.1 → alle Punkte 0.1 ± 0.001 vom Mittelpunkt, Normalen nach aussen, Netz geschlossen.
2. **Körper:** Gewichte je Punkt = 1, höchstens 4 Knochen; Figur fern < 14'000 Dreiecke, nah < 75'000; Höhe 1.72 bis 1.85 m.
3. **Hände und Griffe:** jede Hand am Gegenstand sitzt auf ihrem Griff (< 1 cm), Handgelenk < 80° geknickt, kein Gegenstand im Rumpf.
4. **Gesten:** je Tätigkeit ≥ 5, nie zweimal dieselbe nacheinander, jede ohne Sprung (Hand < 6 m/s), Tischhände nicht im Tisch.
5. **Gang:** Standfuss rutscht < 2 cm, Füsse nicht unter dem Boden, Knie nie nach hinten.
6. **Szene:** Reden mit abwechselndem Sprechen, Nah-Fassung erst bei Bedarf bauen, Bilder pro Sekunde nicht schlechter als vorher.
7. **Abschluss:** alle Tests, Bilder jeder Tätigkeit, Handy und PC, README, Seite aktualisieren.

## Worauf bei der Prüfung achten
- Wechsel mitten in der Geste (Antippen, Alarm, Loslaufen) darf nicht springen.
- Nach langer Pause (Reiter im Hintergrund) stehen alle sofort richtig.
- Zwei mit derselben Tätigkeit bewegen sich nie im Gleichtakt.
- Sitzen am Tisch, auf Sofa, Bank und Liege: Beine nicht durch Möbel.
- Dunkle und helle Haut, Mann und Frau: Hände und Lider passen.
