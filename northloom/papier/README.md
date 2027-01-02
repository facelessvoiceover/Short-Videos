# Papier-Stil: Shorts aus flachen Figuren, ohne OpenArt

Flache 2D-Figuren mit dicker Tuschekontur laufen durch eine gemalte 3D-Welt (Besitzer 2.1.2027, gewählt am Test «Jona»). Alles ist Code. Kosten: nur die Stimmen bei ElevenLabs.
Im Büro beim Shorts-Macher wählbar («Neu: flache Figuren»), Kennung `J1F03-en-papier` oder `J1F03-de-papier`. Ablauf: `longform/ABLAUF_KURZ.md`, «Bestellter Short».

## Dateien
- `kit.js`: Baukasten (Figuren, Tiere, Kulissen, Licht, Kamera). Gehört allen Shorts: für eine Geschichte nie ändern, Fehlendes in der eigenen `szenen.js` zeichnen.
- `index.html`, `render.cjs`: zeichnen Bild für Bild mit Chromium. `../papier.py`: Zeiten, Musik, Geräusche, Film.
- `muster/`: fertiges Beispiel (Adam und Eva, 14 Szenen). **Zuerst `muster/szenen.js` lesen, dann so aufbauen.**

## hook.json
Gleich wie beim Zeichentrick, aber `"stil":"papier"`, ohne `figuren`, `zeigt` und `bewegung`. `bild`: ein deutscher Satz, was man sieht. Dazu freiwillig:
- `"klang":[["donner",0.1,0.6,1.5]]`: Geräusch, Sekunde in der Szene, Lautstärke (1 = normal), Dauer. Namen: donner, platsch, wusch, plopp, schlag, schritte, wind, regen, feuer, licht, beben, biss, zischen. Musik und das Wusch am Schnitt kommen von selbst.
- `"y"`: Höhe der Untertitel (150 bis 1560, sonst 1400; tiefer als 1450 verdeckt die YouTube-App die Bibelstelle). Nur ändern, wenn sie ein Gesicht verdecken.

## szenen.js
```js
import * as K from '/kit.js';
const { welt, mensch, kamera, nah, mix, ease, sm, STIMMUNG } = K;
const A = welt({ ...STIMMUNG.abend, boden: '#c99a5a' });            // Welten und Figuren einmal oben bauen
const noah = mensch({ robe: '#8a6a3a', hair: '#d8d4cc', beard: '#d8d4cc', alt: true }); A.add(noah.G);
const arche = K.arche(); arche.position.set(3, 0, -8); A.add(arche);
export const szenen = {                                              // eine Funktion je Szene, Kennung 01, 02 … wie in hook.json
  '01': ({ t, p, mund }) => { noah.at(0, 0, 0).face(1, mund).arms(-.2, 1.4).atme(t); nah(noah, { d: mix(8, 5, ease(t)) }); return A; },
};
```
Jede Funktion stellt **alles** neu (Ort, Gesicht, Arme, Sichtbarkeit, Kamera) und gibt die Welt zurück. Vier Prozesse rechnen die Bilder durcheinander: nichts aus dem Bild davor übernehmen, in der Funktion kein Zufall und nichts Neues bauen.
- `t` Sekunden seit dem Schnitt, `p` 0 bis 1 durch die Szene, `dauer`, `zeit` Sekunde im Film (für Schritte), `mund` 0 bis 3 (bewegt sich nur, wenn eine Figur selbst spricht), `stimme` dasselbe bei jeder Stimme.
- Masse: Ein Mensch ist rund 4,2 hoch und 1,7 breit. Boden y = 0, x nach rechts, z zum Zuschauer. Hochformat: Bei Abstand 12 sieht man rund 4,9 in der Breite, bei 16 rund 6,5. Sichtbare Breite = Abstand × 0,41: was breiter steht, ist abgeschnitten (die Arche ist 12 breit und braucht rund 30 Abstand, im Sturm dafür `nebel` weiter weg setzen). Wer kniet, braucht hinten rund 1 mehr Platz.
- Überlappen sich flache Figuren oder Tiere, immer verschiedenes z (mindestens 0,1), sonst flimmern sie.
- **Figur:** `.at(x,y,z,grösse,-1 = schaut nach links)` immer zuerst, dann `.face(augen,mund)`, `.arms(links,rechts)`, `.run(zeit*17)`, `.run(zeit*8,.5)` gehen, `.knie()`, `.sitzt()`, `.liegt()`, `.beten()`, `.dreh(winkel)`, `.hinten()` (ganz am Schluss statt face), `.atme(t)`. Beim Bauen: `.halte('A2', K.kugel('#d33'))`, `.traene()`.
  Augen: 0 normal, 1 erschrocken, 2 wütend, 3 hoch, 4 zu, 5 traurig, 6 schaut zurück. Mund: 0 zu, 1 bis 3 offen, 4 lächelt. Kleidung: `robe`, `sash`, `cloth` (Kopftuch), `frau`, `kind`, `alt`, `fell`, `blatt`, `barfuss`.
- **Kamera:** `kamera([von],[schaut auf],{nach,aufNach,k,fov,wackel,t})` oder `nah(figur,{d,x,y,blick})`. In jeder Szene leicht bewegen: vor der Wende schnell und hart (`ease(t/.8)`), danach langsam (`sm(p)`).
- **Dinge:** baum (frucht), palme, busch (blueten), stein, zelt, haus, stadt, turm (unfertig), altar, arche, schiff, krug, korb, kugel, schild, gewand, wolke; `sc`-Dinge, die sich selbst bewegen: feuer(sc,x,y,z), sterne(sc), regen(sc), wehen(sc,farbe); dazu `const l = K.licht(sc,x,z)` mit `l.op(0 bis .25)` je Bild, `const s = K.spritzer(sc)` mit `s.los(t - 1, x, y, z, 1)` je Bild (1 = Sekunde des Aufpralls), Regen abstellen mit `r.visible = false`. Meer: `const m = K.meer('#1c4a6a'); sc.add(m)` mit `welt({boden:null})`, je Bild `m.upd(t, .1)` (Sturm .5). Fisch: `const f = K.fisch(); sc.add(f.F)`, Maul `f.jaw.rotation.x = -1`.
- **Tiere:** schaf, schlange, taube, loewe, esel (flach, schauen nach rechts, `.scale.x = -1` dreht um). Anderes selbst zeichnen: `K.karte(breite, höhe, g => { K.P(g, '#farbe', g => g.ellipse(…)); }, breiteInWelt, höheInWelt)`.
- **Stimmung:** tag, morgen, abend, bedrohlich, nacht, sturm, gnade. Vor der Wende dunkel und unruhig, danach hell (gnade).

## Regeln
- Gott nur als Licht (`K.licht`), nie Gestalt, Gesicht, Hand oder Stimme. Jesus nur `.hinten()`. Alle anständig bekleidet, kein Blut, Gewalt nur andeuten.
- Jede Szene zeigt genau den gesprochenen Satz: Hauptsache gross, in der Mitte, sofort erkennbar. Untertitel liegen bei knapp drei Vierteln der Höhe: dort keine Gesichter. Oben beim Schlussbild Platz lassen für «Abonnieren».
- Vor der Wende keine Szene über 3,5 s ohne Bewegung: laufen, zeigen, zurückweichen, fallen.
- `nl hook K --probe` nach jeder Änderung (rund 10 s, gratis), jedes Bild ansehen: Ist die Figur ganz im Bild? Stimmen Gesicht und Gefühl? Verdeckt etwas die Hauptsache? Erst dann `--bauen` (im Hintergrund, 3 bis 8 Minuten).
