# So bewegen sich Vögel (Recherche 24.12.2026, umgesetzt in `../tiere.py`)
Ausgewertet: Messungen aus Hochgeschwindigkeitsfilmen und Einzelbilder aus Zeitlupen. Die Videos selbst liefen hier nicht (YouTube/Vimeo gesperrt).

| Beobachtung | Quelle | Im Code |
|---|---|---|
| Abschlag dauert länger als Aufschlag (Taube 58 % / 42 %, Uhu 9,25 zu 5,2 Bilder) | PMC3250151 (250 B/s); brendanbody.co.uk/flight_tutorial | `AB = .6` |
| Oben kurzer Halt, bis der Flügel gestreckt ist | brendanbody.co.uk (Weisskopfseeadler) | Exponent 1.12 im Abschlag |
| Beim Aufschlag faltet sich der Flügel am Handgelenk, je kleiner der Vogel, desto stärker | brendanbody.co.uk, Tobalske 1999 | `falt` (.8 Singvogel, .3 Adler) |
| Singvögel fliegen in Schüben: einige Schläge, dann Flügel zu und fallen | Pennycuick 2001 (Buchfink immer, Star teils), Tobalske 1999 (Zebrafink) | `flugplan`: `schlaege`, `pause` |
| Greifvögel wechseln Schlagen und Gleiten | Pennycuick 2001 | `gleiten` |
| Körper steigt beim Abschlag, verzögert zum Flügel; der Kopf gleicht aus | brendanbody.co.uk | `kraft`, `flug.kopf` |
| Kopf: schneller Ruck (76 ms), dann ganz still | PMC12356099 (Meisen) | `blicke(..., .95, .09)`, `wende` .13 s |

Absichtlich anders als echt: Buchfinken schlagen rund 18-mal pro Sekunde. Bei 30 Bildern/s flackert das, darum 2,8 bis 3,4 Schläge/s (wirkt wie leichte Zeitlupe).
