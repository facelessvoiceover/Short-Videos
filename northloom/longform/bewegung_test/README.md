# Test «Gratis-Bewegung» (24.12.2026, noch nicht in der Serie)
5 Bilder aus Folge 5 (02, 07, 11, 13, 14), 0 Credits. Renderer: `../bewegung.py`. Protokoll der Skripte, Pfade zeigen auf den Test-Ordner der Session.
1. Tiefenkarte: Depth Anything V2 small (ONNX, GitHub fabio-sim/Depth-Anything-ONNX v2.0.0).
2. `sam.py`, `masken.py`, `masken2.py`: Segment Anything (ONNX aus den GitHub-Releases von danielgatis/rembg, `vit_b-*-quant`) + Farbe + Tiefe -> `NN_m.npz`.
3. `pruefen.py`: ausserhalb der Masken muss sich 0 Pixel bewegen (Kamera und Licht aus).
Besitzer 24.12.2026: Bewegung gefällt, aber feste Gegenstände (Steine, Stämme, Landschaft) dürfen sich nie bewegen. Darum Masken mit weichem Rand nur nach innen, Flamme als eigene Schicht, Kamera fast ohne Tiefenverzerrung.
