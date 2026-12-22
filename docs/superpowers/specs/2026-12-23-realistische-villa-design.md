# Realistische Villa und Agenten: Konzept

Status: Interview vom 22.12.2026 abends festgehalten, wartet auf Freigabe.

**Warum:** Das Büro soll echt wirken. Heute halten die Agenten das Buch falsch (es steckt in den Händen), alle bewegen sich gleich,
Schultern sind Kugeln, Beine Rohre ohne Knie. Die Villa ist von aussen offen, Licht, Wasser und Schnee sind einfach gehalten.

## Entscheide des Besitzers
- Nur Code: keine Credits, keine gekauften oder geladenen Modelle, keine KI-Bilder.
- **Aussen geschlossen:** alle Wände und das Dach. Beim Näherzoomen verschwindet zuerst das Dach, bei noch näherem Zoom die Wände.
- **Innenhof:** Glasdach (Wintergarten), spiegelt den Himmel, leuchtet nachts. Kein Schnee im Hof.
- **Schilder:** erst beim Näherkommen. Von weitem ein Knopf für die Zimmerliste. Was auf sein OK wartet, bleibt immer sichtbar.
- **Gerät:** PC oder Laptop mit voller Qualität, Handy vereinfacht.
- **Aussehen:** gleiche Personen, echter. Haare, Kleider und Farben bleiben.
- **Gesten:** zufällig, passend zur Tätigkeit, je nach Charakter verschieden.
- **Pool im Winter:** beheizt mit Dampf.
- **Wasser:** Brunnen, Regentropfen, Füsse im Pool (Sommer), Giesskanne, Küchenhahn, Pfützen nach Regen.
- **Realismus:** Spiegel spiegeln, bewegtes Wasser verzerrt die Spiegelung, Schnee ist uneben und behält Fussspuren, heisse Getränke dampfen,
  Schatten dort, wo kein Licht hinkommt.
- **Reihenfolge:** 1. Agenten, 2. Villa, 3. Licht und Natur. Nach jeder Etappe die Seite aktualisieren.

## Wege, wie man es bauen kann
1. **Gewählt: vorhandene Szene ausbauen.** three.js bleibt, Körper als durchgehende Haut aus einer Formel, Bewegungen aus einer eigenen Gestensammlung,
   Spiegel und Wasser durch ein zweites Bild aus der gespiegelten Kamera. Alle Knöpfe, Laufwege und Zimmer bleiben.
2. Fertige Menschenmodelle mit aufgezeichneten Bewegungen: echter, aber nicht «lediglich Codierung». Ausgeschieden.
3. Lichtberechnung Strahl für Strahl: fotoecht, ruckelt aber auf normalen PCs. Ausgeschieden.

## Etappe 1: Agenten
- Körper aus einem Guss: Schulter, Brust, Hüfte, Knie, Knöchel und Hals gehen weich ineinander über. Natürliche Proportionen, leicht gebeugte Gelenke im Stand.
- Hände: jeder Finger einzeln. Eigene Griffe für Buch, Tasse am Henkel, Feder, Pinsel, Lupe, Handy, Giesskanne, Mappe.
  Der Griff richtet sich nach dem Gegenstand, nie durchdringen sich Hand und Gegenstand.
- Buch: beide Daumen innen, Finger aussen am Einband, Seiten gewölbt, echtes Umblättern.
- Gesten: je Tätigkeit mindestens fünf, dazu allgemeine (Gewicht verlagern, Nacken strecken, Haar oder Brille richten, Ärmel richten, umschauen).
  Zufällig gewählt, nie zweimal dieselbe hintereinander, weicher Übergang. Reden: mit Zuhören, Nicken, Lachen.
- Charakter: Tempo, Grösse der Gesten, Pausenlänge, Haltung und Lieblingsgesten je Agent. Buchhalter ruhig und genau, Shorts-Macherin quirlig,
  Autorin verträumt, Prüferin aufmerksam, Publisher souverän, Community herzlich. Die übrigen fünf legt der Bau fest.
- Gang: Ferse zuerst, Hüfte und Schultern gegenläufig, Schrittlänge passend zum Tempo, Füsse rutschen nicht. Gang ebenfalls je Charakter.
- Blick: Augen bewegen sich vor dem Kopf. Die Katze bleibt im Verhalten gleich.

## Etappe 2: Villa
- Ziegeldach mit First, Traufe, Dachrinne und Kamin über allen Flügeln, Fassade ringsum geschlossen, Glasdach über dem Hof.
- Drei Stufen beim Zoomen, je mit weichem Übergang: weit = alles zu, nah = Dach weg und Schilder da, sehr nah = Wände im Blickweg weg.
  Beim Herauszoomen umgekehrt, mit kleinem Spielraum, damit nichts flackert.
- Antippen eines Zimmers fliegt weiterhin hinein, dort ist es rundum geschlossen wie heute.
- Feinere Bauteile: gerundete Kanten, Fensterlaibungen, Türgriffe, Sockel, Wandlampen.

## Etappe 3: Licht und Natur
- Sonnenstand nach echter Zürcher Uhrzeit, warmes Licht aus Fenstern und Lampen, weiche Schatten, dunklere Ecken, Glanz auf Böden.
- Spiegel zeigen das echte Zimmer mit den Agenten. Pool, Brunnen und Pfützen spiegeln, Wellen verzerren die Spiegelung.
- Wasser: Strahl, Tropfen, Ringe und Spritzer als Teilchen. Dampf über Getränken und im Winter über dem Pool. Regen läuft an Glas ab.
- Schnee: unebene Oberfläche mit Verwehungen, Spuren von Agenten und Katze. Frischer Schneefall deckt sie langsam zu.
  Dafür gehen die Agenten im Winter bei klarem Wetter kurz in den Garten (heute bleiben sie im Winter drinnen).

## Grenzen
- Kein Foto: Mit reinem Code entstehen glaubwürdige, warme Figuren, aber keine Gesichter wie im Film.
- Es spiegeln höchstens zwei Flächen gleichzeitig scharf, die nächsten zur Kamera. Die anderen spiegeln einfacher.
- Leistung: PC flüssig, Ziel 60 Bilder pro Sekunde. Wird es langsamer, schaltet das Büro wie heute Effekte ab. Echte Grafikkarten kann nur der Besitzer prüfen.
- «Weniger Bewegung» im Betriebssystem bleibt beachtet.
- Knöpfe, Aufgaben, Uploads, Chat und Shop werden nicht verändert.

## Fertig heisst
- Bilder jeder Tätigkeit von vorne, seitlich und nah: Kein Gegenstand steckt in einer Hand oder im Körper.
- Zwei Agenten mit derselben Tätigkeit bewegen sich sichtbar verschieden.
- Alle bestehenden Tests bleiben grün, dazu neue für Gestenwahl, Griffe, Zoomstufen und Schneespuren.
- Handy und PC geprüft, Konsole ohne Fehler.
