> **Veraltet.** Massgebend sind `SERIES.md` (Regeln), `plan_year1.json` (Plan), `episode2.py` (Renderer) und `../README_NEUE_SESSION.md`.

# Long-form YouTube series (owner decision 14 Dec 2026)

Series «Die Geschichte von Jesus» – plan in the Claude Sheet "Northloom YouTube-Serie" (69 episodes, Staffel 1,
Sundays 16:00 from 17 Jan 2027, ordered by the church year). 16:9, 6-8 min, ~18 scenes.

Approved look (test 14 Dec 2026): NO drawing hand. Per scene a light pencil sketch appears, then the black
ink lines are drawn stroke by stroke over it, warm paper texture, soft eraser wipe between scenes.
`sketch_render.py` renders one scene from `draw.png` (black line art on white, 16:9, gpt-image-2.5-sunburst,
prompt in the test flow) and `vo.mp3` (Toni V. Brant tmYF5Z1Yc5mCe9XaxNwf, eleven_v4). `sketch.py` holds
the stroke order (skeleton, big outlines near the focus first, details top to bottom).
Cost per episode ~7,000 credits (voice ~3,500 + ~18 drawings at 95-190).
Not automated yet; hosting needs files over 20 MB, so jsDelivr does not work for long videos.
