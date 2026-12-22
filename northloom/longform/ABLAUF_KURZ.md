# Serie: Kurzablauf (ersetzt im Tageslauf das Lesen von YOUTUBE_AUTOMATION.md und SERIES.md)

`nl` = `python3 northloom/nl.py`, `J` = Kennung aus Schritt 1 (z. B. J1F05), Dateien in `northloom/longform/J/`. Bei «FEHLER» nichts umgehen.
Nur bei einem Problem in `YOUTUBE_AUTOMATION.md` nachschlagen (mit grep, nicht ganz lesen).

1. `nl heute` → «KEINE FOLGE»: still beenden. `plan_verlaengern:true`: am Schluss melden. Folge fällig: zuerst `pip install --break-system-packages opencv-python-headless scikit-image pillow numpy`.
2. `account_get_usage` → Rest = character_limit − character_count. Unter `mindest_credits`: Push an den Besitzer, Ende.
3. `nl vers "<stelle>"` → `new_scenes.json` und `meta.json` schreiben (Regeln unten).
4. `nl skript J --rest <Rest>` bis `ok:true` (gratis; prüft auch, ob der Container rendern kann, und nennt sonst den pip-Befehl). Warnungen beheben, wo sie stimmen.
5. `creative_create_flow`, dann `nl auftrag J --flow <id>`: jede Zeile **genau einmal** mit `tool`/`args` aufrufen.
   `nl session J 01_1=<session> 01_bild=<session> …`. «UNKLAR»: im Flow nachsehen, nie neu aufrufen.
6. `nl status J` → `creative_get_flow_run_status` pro Zeile, bis `all_completed`; jede Antwort als Datei `status1.json`, `status2.json` … im Folgenordner
   (wird die Antwort automatisch in eine Datei gespeichert, diesen Pfad nehmen, nicht abtippen). Dann `nl laden J <dateien>`: lädt, schneidet, baut Untertitel.
7. `nl bauen J` **im Hintergrund** starten (rendert ca. 10 Min) → `nl pruefen J` bis `ok:true`.
8. Zweiter Agent (frischer Kontext) bekommt nur `kontrollbogen.jpg` und `new_scenes.json`. Er prüft, was Code nicht kann:
   Titel/Endkarte lesbar · Gesichter sauber · keine Schrift im Bild · bekleidet · Jesus nie mit Gesicht · keine Gewalt im Detail ·
   Botschaft im Zentrum, keine Konfession, Hook, Gebet + Segen. Schlechtes Bild (wird in high ersetzt): einmal `nl auftrag J --flow <id> --bild-neu NN` (190 Credits).
   Bleibt ein Fehler: nicht hochladen, Push an den Besitzer.
9. `nl repo "J: <Titel>" --folge J --zusatz "<Commit-Attribution>" --fuss "<PR-Attribution>"` → `sha`.
10. `nl upload J --sha <sha> --sicht-ok` → Aufruf **einmal** ausführen, `args` genau wie ausgegeben. Tageslimit: Push, Ende.
   Steht dort `hinweis` (Besitzer will zuerst freigeben): ohne `publish_at` privat hochladen, nie selbst einen Termin setzen. Die letzte Büro-Meldung hat dann `zustand` «wartet» statt «ende» und den Text «Bitte ansehen und freigeben», der Push sagt dasselbe.
11. `account_get_usage` erneut; `nl nachher J --video-id <id>` (Credits kommen aus den ElevenLabs-Preisen) → gezeigte Aufrufe ausführen (bei Vorproduktion oder Freigabe ohne Link in der vorherigen Folge), dann den gezeigten `nl repo`-Befehl.
12. Meldung: Titel, Link, Termin aus Schritt 10 (Standard 16:00), Thumbnail, Playlist, Credits verbraucht/übrig, Folgen möglich, Probleme.

## Skript-Regeln
- Aufbau: Hook (10 s) → Rückblick 1–2 Sätze → Abschnitte von 3–8 Versen (Verse wörtlich, dann Erklärung) → drei Dinge zum Mitnehmen → Gebet, Segen, Ausblick.
- Pro Folge: mind. 3 alte Wörter, 1–2 Begriffe Hebräisch/Griechisch, 1 Hintergrund, 1 Alltagsbeispiel. 8–12 Min, höchstens ca. 1'450 Wörter.
- Nur die Planstelle. Teil 1 endet «Wie es weitergeht, hörst du in der nächsten Folge», Teil 2 beginnt «Letztes Mal …».
- Schweizer «ss», Wir-Form (kein «du» ausser im Schluss), ruhig-andächtig, keine Konfession, keine Polemik, kein @.
- Tags nur `[slowly, reverent]`, `[gently, personal]`, `[pause]`. Jesus im Bild nie mit Gesicht, Gott nie als Person. Bildtext englisch, **ohne** Stil-Suffix.
- **Bildqualität:** Standard «medium» (63 Credits), nichts angeben. `"qualitaet":"high"` (190) nur bei Szenen, wo viele feine Details zählen:
  Menschenmengen, grosse Bauwerke oder viele kleine Figuren (Turmbau zu Babel, Arche mit Tieren, Tempel, Speisung der 5000) und der Höhepunkt der Folge
  (z. B. Kreuzigung, Auferstehung). Üblich 0–4 pro Folge. Landschaften und Szenen mit 1–3 Personen bleiben medium.

```json
new_scenes.json: {"01":{"img":"…","parts":[{"voice":"narr","vo":"[slowly, reverent] …"},{"voice":"vers","vo":"«…»"}]}}
meta.json: {"kurztext":"3–4 Sätze","kapitel":{"01":"Hook-Titel","02":"…"},"thumb_szene":"03","spiegeln":false}
```
Spezialfolge ohne feste Stelle: in `meta.json` `"stellen":["Johannes 19,16-30"]` angeben; nur daraus wörtlich zitieren.
`meta.json` darf `"titel"` enthalten, wenn der YouTube-Titel sonst über 100 Zeichen wäre.
