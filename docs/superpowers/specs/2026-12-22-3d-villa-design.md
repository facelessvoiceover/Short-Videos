# 3D-Villa: Konzept (nach Etappe 3)

Status: Interview vom 22.12.2026 festgehalten. Bau nach Etappe 3, vorher kurzer Plan und Freigabe.

**Warum:** Die Agenten sitzen heute in zwei Reihen nebeneinander. Der Besitzer will eine Villa mit eigenen Räumen und natürlichere Bewegung.

## Entscheide des Besitzers
- **Grundriss:** Villa um einen Innenhof mit Brunnen, zwei Stockwerke. Die Agenten schauen in verschiedene Richtungen.
- **Stil:** mediterran und warm (Putz, Bögen, Terrakotta, Holzbalken).
- **Ansicht:** Puppenhaus ohne Dach, rundum drehbar. Wände, die im Weg stehen, werden durchsichtig.
- **Räume:** jeder Agent hat ein eigenes Zimmer, dazu Küche, Salon, Hof und Chefzimmer.
- **Themen:** Autor Bibliothek, Studio Maler- und Tonatelier, Cutter Kinoraum, Buchhalter Tresorzimmer, Publisher Sendezimmer,
  Planer Kartenzimmer, Prüfer Lesezimmer, Shorts-Macher Handystudio, Analyst Sternwarte, Community Postzimmer, Shop-Betreuer Ladenzimmer.
- **Arbeit:** eigene Tätigkeit pro Beruf (Feder, Staffelei, Regler, Münzen, Lupe, Karten).
- **Pause:** Kaffee in der Küche, zu zweit reden, lesen und ausruhen, umhergehen und Pflanzen giessen.
- **Übergabe:** Der Agent trägt die Mappe persönlich ins nächste Zimmer.
- **Figuren:** heutiger Stil, feiner: Hände mit Fingern, schönere Gesichter, Blinzeln.
- **Aussen:** Garten, Pool mit Terrasse, Kapelle (läutet bei fertiger Folge), Einfahrt mit Tor und Kurier.
- **Kamera:** ruhig, der Besitzer steuert. Weiche Fahrten.
- **Handy:** zuerst die ganze Villa klein, Antippen fährt ins Zimmer, Wischen ins nächste.
- **Stimmung:** Tageszeit und Jahreszeit (Schnee, Weihnachtsschmuck, Blüten), ab und zu Wetter mit Regen und Sturm.
- **Extras:** Katze oder Hund, Bildergalerie der Folgen (Antippen öffnet YouTube), grosse Uhr bis zur nächsten Folge,
  Chefzimmer mit allem, was auf das OK wartet.

## Fehler von heute, die mit der Villa behoben sein müssen
- **Becher:** hängt starr am Unterarm (`figuren.js`, `tasse`) und kippt mit ihm fast waagrecht. Soll: Hand am Henkel, Becher immer aufrecht, nur beim Trinken geneigt.
- **Ruckeln:** Die Bildschleife überspringt Bilder nach einer festen 30-ms-Schwelle (`szene.js`). Vermutete Ursache, vor der Änderung messen.
  Soll: gleichmässige Bildfolge, auf schwachen Geräten weniger Details statt weniger Bilder.
- **Kamera:** Fahrten laufen gerade durch Wände. Soll: im Bogen um die Villa, sanfter Anfang und sanftes Ende, jederzeit unterbrechbar.

## Offen, mein Vorschlag
- Oben: Analyst, Planer, Publisher, Community, Chefzimmer. Unten: die übrigen Zimmer, Küche, Salon.
- Eine Katze statt eines Hundes (weniger Laufwege). Wetterereignis zufällig, etwa jeden vierten Tag, nicht das echte Wetter.
