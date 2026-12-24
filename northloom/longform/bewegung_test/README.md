# Test «Gratis-Bewegung» (24.12.2026, noch nicht in der Serie)
7 Bilder aus Folge 5 (02, 05, 06, 07, 11, 13, 14), 0 Credits. Renderer: `../bewegung.py`. Protokoll der Skripte, Pfade zeigen auf den Test-Ordner der Session.
1. Tiefenkarte: Depth Anything V2 small (ONNX, GitHub fabio-sim/Depth-Anything-ONNX v2.0.0).
2. `sam.py`, `masken.py`, `masken2.py`: Segment Anything (ONNX aus den GitHub-Releases von danielgatis/rembg, `vit_b-*-quant`) + Farbe + Tiefe -> `NN_m.npz`.
3. `pruefen.py`: ausserhalb der Masken muss sich 0 Pixel bewegen (Kamera und Licht aus).
Besitzer 24.12.2026: Bewegung gefällt, aber feste Gegenstände (Steine, Stämme, Landschaft) dürfen sich nie bewegen. Darum Masken mit weichem Rand nur nach innen, Flamme als eigene Schicht, Kamera fast ohne Tiefenverzerrung.
4. Tiere (`../tiere.py`, Wunsch des Besitzers 24.12.2026): `tiermasken.py` schneidet jedes Tier aus (`NN_t.npz`), Gelenke stehen in `szenen.json` unter "tiere". Köpfe, Ohren, Lider, Atmung, Flügel und Flug bewegen sich, Körper und Beine stehen. Sitzende Vögel leihen sich fürs Flattern den offenen Flügel des blauen Vogels aus Bild 05.
5. `tiere_pruefen.py`: jedes Tier vergrössert Bild für Bild plus Messung der Sprünge. Behobene Fehler (24.12.2026): Naht am Flügel, doppelte Umrisse, Löwenpfoten drehten mit, fehlendes Ohr, zu hektischer Flügelschlag, ruckartiges Kopfdrehen.
6. Köpfe grosser Tiere (Szene 05): `schaedel` statt `kopf`/`gier` in `szenen.json`. Der Kopf dreht starr, nur der Hals biegt sich (vorher bis 4,9 px Verbiegung im Gesicht). Vögel: `weg`, `dunkel`, `kante` entfernen Himmelsreste. Szenen 02 und 06 nutzen noch `kopf`.
7. Reh in Szene 05: Nasenspitze und Unterlippe von Hand in die Maske genommen (SAM hörte davor auf). Bei neuen Tieren immer den Hintergrund ohne Tiere (`Bewegung(...).im`) ansehen: dort darf kein Körperteil stehen bleiben.
8. Vogelflug nach echten Messungen (`VOGELFLUG.md`), Wunsch des Besitzers 24.12.2026 «flüssiger, wie echte Tiere». `voegel_pruefen.py NN name:start:schritt:anzahl` zeigt jeden Vogel gross. `eng` in `szenen.json`: bei sitzenden Vögeln bleiben Ast, Zaun und Füsse unter dem Hals Original (vorher verwischt).
