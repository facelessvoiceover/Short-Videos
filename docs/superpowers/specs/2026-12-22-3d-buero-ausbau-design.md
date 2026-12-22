# Northloom 3D-Büro, Ausbau: Konzept

Stand 22.12.2026, nach Interview. Status: Etappe 1 freigegeben und gebaut (22.12.2026), Etappen 2 bis 6 offen. Baut auf `2026-12-22-3d-buero-design.md` auf.

## Ziel
Aus der Anzeige wird ein Arbeitsplatz: Der Besitzer bedient die ganze Produktion im Büro. Dahinter läuft so viel wie
möglich als fester Code und so wenig wie möglich als KI.

## Vom Besitzer entschieden
- **Look:** warmes Design-Loft (Eiche, Leinen, Messing, grosse Fenster), deutlich grösser. Mischung aus offener Etage,
  Glasraum pro Agent und Galerie als zweite Ebene. Beim Anwählen fährt die Kamera in den Raum.
- **Figuren:** gleicher Stil, eleganter: schlanker, richtige Kleidung, feinere Gesichter, flüssigere Bewegung.
- **OK-Schalter** pro Schritt: «automatisch» oder «wartet auf mich». Start: alles automatisch.
- **Reihenfolge:** Look, Publisher, dann der Rest.

| Agent | Kann im Büro |
|---|---|
| Planer | Folgen verschieben, hinzufügen, streichen, vorproduzieren, Pausentage |
| Autor | Thema und Bibelstelle wählen, Wünsche mitgeben, Szene oder Skript neu schreiben lassen |
| Studio | Bilder ansehen und ersetzen, Szene neu sprechen lassen; Preis steht immer vorher |
| Cutter | Szenen umstellen, kürzen, teilen, löschen; Untertitel, Titel- und Endkarte; Bild, Zoom, Übergänge; Musik und Lautstärke |
| Prüfer | Ergebnis als Checkliste |
| Publisher | Datum und Uhrzeit, Titel, Beschreibung, Schlagwörter, Thumbnail, Freigabe, Kalender |
| Buchhalter | Kosten pro Folge, Budgetgrenze, Vorschau bis Monatsende, YouTube-Zahlen |
| Neu | Community-Manager, Shorts-Macher, Shop-Betreuer, Analyst |

Dazu: Push aufs Handy, Agenten schreiben, Geräusche und Tageszeit, Verlauf als Archiv-Regal.

## Ansätze
1. **Büro plus Ausführer (Empfehlung).** Was über Konnektoren geht (YouTube-Termine, Credits, Shop), macht die Seite direkt
   und ohne KI. Schweres wie Rendern startet eine geplante Aufgabe, die nur ein Programm ausführt. Nutzt alles Vorhandene.
   Nachteil: pro Auftrag ein kurzer Claude-Lauf.
2. **Eigener Server** (Cloudflare und GitHub Actions). Rendern ganz ohne Claude, aber eigene Zugänge zu YouTube und
   ElevenLabs, Schlüssel verwalten, deutlich mehr Aufwand und Pflege.
3. **Rendern im Browser.** Kein Hintergrundlauf, aber am Handy zu langsam und bei geschlossener Seite weg.

## Grenzen aus dem heutigen Ablauf
- **Nach dem Upload ist der Schnitt fix.** YouTube kann ein Video nicht austauschen. Heute wird am selben Tag produziert und
  hochgeladen. Eigenes Schneiden braucht darum Vorproduktion oder den OK-Schalter vor dem Upload.
- **Einzelteile fehlen im Repo:** Bilder und Tonspuren der Szenen werden bewusst nicht gespeichert, nur das fertige Video.
  Laut `.gitignore` lassen sie sich aus ElevenLabs erneut laden (ungeprüft). Ab Etappe 3 werden sie pro Folge aufbewahrt.
- **Termin:** `nl.py upload` kennt nur «heute 16:00» und muss freie Termine lernen. Verschieben geht nur, solange das Video
  privat ist und nie öffentlich war.
- **Vorschau:** Folgen sind rund 40 MB gross, eine Datei der Seite darf 32 MB haben. Es braucht eine kleinere Vorschau.
- **Push** kann die Seite selbst nicht senden, nur eine geplante Aufgabe.
- **Repo ist öffentlich:** Unveröffentlichte Folgen und Pläne sind dort schon heute sichtbar.

## Sicherheit
- Jede Aktion, die Geld kostet oder etwas öffentlich macht, zeigt vorher Preis oder Wirkung und braucht einen Klick.
- Kommentare und Kundendaten bleiben im privaten Büro und kommen nie ins Repo.
- Kein Auftrag läuft doppelt: Jeder hat eine Nummer und wird vor dem Start als «in Arbeit» markiert.
- «Automatisch» gilt nur für die normale Produktion, nie für Antworten an Kunden oder Zuschauer.

## Etappen (jede einzeln nutzbar)
1. **Loft:** neue Räume, Galerie, elf Plätze, elegante Figuren, Kamerafahrt, Licht nach Uhrzeit, abschaltbare Geräusche.
   Neue Agenten sind als «kommt bald» beschriftet. Dazu die Live-Meldungen der Serie.
2. **Publisher und Planer:** Kalender, Termin, Texte, Thumbnail, Freigabe, OK-Schalter, Vorproduktion, Pausentage.
3. **Cutter, Studio, Autor:** Schnittplatz mit Zeitleiste, Bilder, Stimme, Skriptwünsche, Ausführer.
4. **Buchhalter, Prüfer, Verlauf.**
5. **Neue Agenten:** Shorts-Macher, Analyst, Community-Manager, Shop-Betreuer.
6. **Agenten schreiben und Push.**

Vor den Etappen 2 bis 6 kommt je ein kurzer Plan mit Machbarkeitstest.

## Eigene Entscheidungen
- Am Handy startet die Ansicht beim aktiven Raum, mit Wischen von Raum zu Raum.
- Unten sitzt die Produktion (Autor, Studio, Cutter, Prüfer, Shorts), oben auf der Galerie Planer, Buchhalter, Analyst,
  Publisher, Community und Shop.
- Der Credits-Stand kommt direkt aus ElevenLabs. Der Tagesbericht muss dafür nicht geändert werden.
