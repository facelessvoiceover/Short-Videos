# 3D-Büro Etappe 3 (Cutter, Studio, Autor): Umsetzungsplan

Status: wartet auf Freigabe (22.12.2026). Umsetzung direkt in der Sitzung (superpowers:executing-plans).

**Ziel:** Folgen im Büro selbst schneiden, Bilder und Stimme ersetzen, dem Autor Wünsche mitgeben.
**Konzept:** `docs/superpowers/specs/2026-12-22-3d-buero-ausbau-design.md`
**Voraussetzung:** Etappe 2 auf `main`, Aufgabe «Northloom Büro-Ausführer» läuft.

## Befund
- Bilder und Stimme pro Szene liegen nicht im Repo (`.gitignore`). Ohne sie ist kein neuer Schnitt möglich.
  **Folgen 1 bis 4 sind deshalb nicht schneidbar**, Folge 5 nur, wenn sich ihr Material aus ElevenLabs erneut laden lässt.
- YouTube kann ein hochgeladenes Video nicht austauschen. Schneiden muss **vor** dem Hochladen geschehen.
- `episode2.py` kennt feste Zeiten, keine Reihenfolge-, Zoom- oder Lautstärkewerte und erzeugt die Musik selbst (Akkordfläche).
- Die Seite darf keine fremden Bilder laden, nur eigene Dateien. Vorschaubilder und Ton müssen in die Seite hochgeladen werden.

## Festlegungen
- **Schalter pro Schritt:** Skript, Bilder und Stimme, Schnitt, Veröffentlichung. Start: alles automatisch.
  «Wartet» beendet den Lauf nach dem Schritt sauber. «Weiter» im Büro startet die Serie für genau diese Folge erneut.
  Bereits bezahlte Aufträge werden nie nochmals erteilt (`gen.json`).
- **Material:** `nl.py` speichert ab dann pro Folge `material/NN.jpg` (1920×1080), `NN.mp3`, `NN.subs.json`.
- **Schnitt:** Die Seite speichert nur eine Schnittliste `schnitt.json`, das Original bleibt immer erhalten.
  Der Ausführer rendert daraus (ca. 10 Min). Danach lädt der Besitzer per Klick aus dem Büro hoch, ohne KI.
- **Vorschau:** läuft im Büro mit Bild, Ton, Untertitel, Zoom und Übergang. Die gemalte Farb-Animation sieht man erst im fertigen Video.
- **Preis:** vor jedem bezahlten Klick: Kosten, Rest und wie viele Folgen noch möglich sind. Bild 63 oder 190 Credits, Stimme nach Zeichenzahl.
  Ein Klick ist genau ein Aufruf, nie automatisch wiederholt.
- **Nicht dabei** (so entschieden): Skript selbst lesen oder bearbeiten, eigene Bilder hochladen, andere Stimme.

## Worauf besonders achten (je ein Test)
1. Leere Schnittliste ergibt dasselbe Video wie heute (Bild für Bild verglichen an Testszenen).
2. Schnitt mitten im Wort: Schnittpunkte rasten auf Wortgrenzen ein.
3. Kapitel, Untertitel und Zeiten in der YouTube-Beschreibung folgen dem neuen Schnitt.
4. Gelöschte Bibelverse: Büro warnt, die Prüfung «Verse wörtlich» gilt nur für das, was bleibt.
5. Verbindung bricht während eines bezahlten Aufrufs ab: Anzeige «unklar», kein zweiter Aufruf.

## Teil A: Material und Machbarkeit
- [ ] 1. Einmaliger Versuch: Kann der Ausführer Vorschaubilder und Ton in die Seite hochladen? Wenn nein: verkleinert in die Datenbank der Seite.
- [ ] 2. `nl.py`: Material speichern, Schalter lesen, sauber anhalten und mit «Weiter» fortsetzen. Offline-Tests ohne Credits.

## Teil B: Cutter
- [ ] 3. `buero/schnitt.js` und `nl.py schnitt`: dieselben Regeln, gemeinsame Beispiele. Umstellen, kürzen, teilen, löschen.
- [ ] 4. `episode2.py`: Schnittliste, Zoom, Übergang (Wischen, Blende, hart), Titel- und Endkarte, Untertitel, Lautstärke Stimme und Musik.
- [ ] 5. Schnittplatz mit Zeitleiste und Vorschau, Rückgängig, Bedienung auch auf dem Handy.
- [ ] 6. «Video erstellen» über den Ausführer, danach «Hochladen» über den Publisher (Windsor, ein Aufruf).

## Teil C: Studio
- [ ] 7. Bilder ansehen und mit eigener Beschreibung ersetzen, Szene neu sprechen. Aufruf direkt aus dem Büro nach Klick auf den Preis.
  Regeln für Bilder (Jesus nie mit Gesicht, bekleidet, keine Schrift) werden immer angehängt.

## Teil D: Autor
- [ ] 8. Vor der Produktion: Thema, Bibelstelle und Wünsche (Ton, Länge, Gedanke) pro Folge, über den Planer-Auftrag gespeichert.
- [ ] 9. Bei «Skript wartet»: ganzes Skript oder eine Szene mit einem Wunsch neu schreiben lassen, solange noch keine Stimme bezahlt ist.

## Teil E: Abschluss
- [ ] 10. Alle Tests, Bildvergleich, Handy-Prüfung, Dokumente, Backup, PR. Änderungen an `nl.py` nie zwischen 09:45 und 16:00 auf `main`.

## Kosten
Bau und Tests: 0 ElevenLabs-Credits. Am Schluss **ein** echter Test von Bild und Stimme nur nach eigener Freigabe mit Preisangabe.
