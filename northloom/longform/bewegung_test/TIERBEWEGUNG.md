# So bewegen sich Reh, Schaf und Löwe (Recherche 24.12.2026, umgesetzt in `../tiere.py`)
Ausgewertet: Studien, die Tiere gefilmt und ausgezählt haben. Die Videos selbst liefen hier nicht (YouTube/Vimeo gesperrt).

| Beobachtung | Quelle | Im Code |
|---|---|---|
| Reh hebt den Kopf und hält ihn lange still (Median 11,5 s) | ResearchGate 282404426 (Video) | `blicke`: kurze Drehung, dann Ruhe. Im 10-s-Clip häufiger als in der Natur, sonst sähe man nichts |
| Ohren drehen unabhängig voneinander und bleiben in der Stellung | Reefmann (Schaf, ResearchGate 257017955); Reh: Jagdquellen | `ohrstellung` |
| Schaf beisst beim Grasen rund 65-mal pro Minute, bis 79, mit Pausen | Iason 2000 (Functional Ecology); academia.edu 117768180 | `rupfen`, 1,15 Bisse/s |
| Wiederkäuen ist ein gleichmässiger Rhythmus | Ungar 2025 (Sensors 25/4/1210, Rinder) | `kiefer`; 1,4 Hz ist geschätzt |
| Schaf atmet 16 bis 34-mal pro Minute | Merck Vet Manual | `atemzug` 2,0 bis 2,8 s |
| Löwe atmet 15 bis 17-mal pro Minute (narkotisiert gemessen) | PMC10052854 | `atemzug` 4 s |
| Lidschlag 0,1 bis 0,4 s | Rowe 2023 (ece3.9908) | `pulse(..., .13)`; Häufigkeit geschätzt |

Ohne Messwert, nach Augenmass: Schwanzschläge (`schweif`), Atemform (Einatmen 40 %), Atmung von Reh und Kitz.
