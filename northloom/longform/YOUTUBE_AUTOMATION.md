# Northloom – YouTube-Serie «Die Geschichte von Jesus»
## Automatische Video-Erstellung und Upload (Stand 21.12.2026, nach dem Interview mit dem Besitzer)

Besitzer: Sandro Dias Bravo · Shop: https://northloom-ch.com · Repo: facelessvoiceover/Short-Videos
Dieses Dokument ist die **Hauptanleitung** für jede Claude-Session und für die Serie-Aufgabe. Es enthält den ganzen Ablauf,
alle Vorgaben aus dem Interview, alle Änderungen sowie alle Fehler und Korrekturen. Wo ältere Dateien (`SERIES.md`, `TASKS.md`,
`README_NEUE_SESSION.md`) widersprechen, gilt **dieses Dokument**.

---------------------------------------------------------------------------------------------------

## 0. Kurzfassung

- Es wird **nichts mehr automatisch gepostet ausser der YouTube-Folge** (Besitzer, 21.12.2026). Keine Werbung, keine Teaser, kein Instagram/Facebook/TikTok.
- Rhythmus: **Mittwoch, Samstag, Sonntag 16:00 Uhr (Schweizer Zeit)** plus Spezialfolgen an Feiertagen. Die Serie-Aufgabe läuft täglich 10:47, produziert am Folgentag die Folge und lädt sie privat mit Termin 16:00 hoch.
- **Neue Optik ab Freigabe** (Interview): Ölgemälde-Bilder, die Strich für Strich skizziert und dann ausgemalt werden · zwei Stimmen (Erzähler + Bibelvers-Stimme) · ganze Untertitel · Wir-Form · Hook am Anfang · Gebet + Segen am Schluss · Endkarte mit Shop-Zeile · unabhängige Prüfung vor jedem Upload.
- **Status heute:** Der Test der neuen Optik ist erstellt (Video «Test neue Optik.mp4», 315 Credits). Die Serie-Aufgabe ist **pausiert**, bis der Besitzer den Test freigibt (Abschnitt 1).
- ElevenLabs-Credits: **85'632 übrig** (35'605 von 121'237 verbraucht, Stand 21.12.2026 nach den Tests, Erneuerung 14.01.2027).

---------------------------------------------------------------------------------------------------

## 1. Freigabe-Schalter (so geht die Serie weiter)

Der Besitzer wollte: *«erst nach deiner Freigabe der Tests»*. Bis dahin ist die Serie-Aufgabe ausgeschaltet.

1. Besitzer schreibt «freigegeben» (oder nennt Änderungen am Test: Stimme, Bildstil, Untertitel).
2. Claude setzt den neuen Prompt (Abschnitt 11) bei der Aufgabe **«Northloom Serie – Folge Mi+Sa+So»** (`trig_014Sf9PhCPcQViX4B2Dxxzo5`, täglich 10:47) und schaltet sie ein (`update_trigger enabled=true`).
3. Die nächste Folge ist **Folge 5, Mittwoch 23.12.2026**. Ist die Freigabe nach 10:47 am 23.12. eingetroffen, löst Claude die Aufgabe einmal von Hand aus (`fire_trigger`) und meldet dem Besitzer, dass die Folge später erscheint.
4. Wird der Test abgelehnt: Stil/Stimme anpassen, **neuen Test nur nach Rückfrage** (Credits).

Weitere offene Termine:
- **Folge 4** (fertig gerendert, alter Aquarell-Stil) wird am **22.12.2026 ab 09:15** hochgeladen (Windsor erlaubt 1 Upload pro Tag, Zähler springt um 09:00 Zürich-Zeit zurück), Termin 22.12. 16:00. Erinnerung: `send_later` `trig_01C6PMdNrcxgQbraCBqLohUV` in der Session, die dieses Dokument geschrieben hat. Details im Plan (`plan_year1.json`, Zeile «Folge 4») und im README (Abschnitt «NEU 21.12.2026»).
- **Folge 3** ist hochgeladen (YouTube-ID `VfTYAjetaUo`, Termin 21.12. 16:00). Folge 1 `WX4WrHmEqMo` und Folge 2 `rcVxJDE2Jkk` sind öffentlich.

---------------------------------------------------------------------------------------------------

## 2. Die Antworten des Besitzers (Interview vom 21.12.2026)

Die Spalte «Vorher» ist der Stand bis Folge 4. «Umsetzung» sagt, wie es im Ablauf gilt.

### 2.1 Länge und Aufbau
| Thema | Antwort | Vorher | Umsetzung |
|---|---|---|---|
| Länge | **6–8 Minuten** (bei langen Kapiteln bis **12 Minuten**, siehe 2.7) | 6–8 Min | 8–18 Szenen, je ein Bild |
| Bildtempo | **Ein Bild pro Bibelabschnitt** (Anzahl richtet sich nach dem Inhalt) | fix 14 Bilder | pro sinnvollem Abschnitt (3–8 Verse) ein Bild, plus ein Bild für Hook/Rückblick und eines für Schluss/Gebet |
| Einstieg | **Zuerst ein Hook** | Rückblick zuerst | erste gesprochene Szene = packende Frage oder Aussage (ca. 10 s), danach Rückblick in 1–2 Sätzen |
| Bibeltext | **Ganze Verse wörtlich** (Luther 1912) | wörtlich | Verse wörtlich lesen, danach erklären; Text nur aus `bible.py` |

### 2.2 Stimme und Ton
| Thema | Antwort | Vorher | Umsetzung |
|---|---|---|---|
| Stimme | **Zweite Stimme für Bibelverse** | nur Toni | Erzähler: Toni V. Brant `tmYF5Z1Yc5mCe9XaxNwf`. Verse: «Hans – Deep German Audiobook» `Ww469mKooWKdMb51iYZD` (Vorschlag von Claude, Test liegt vor, Lautstärke ±1 dB wie Toni). Modell `eleven_v4`. |
| Ton | **ruhig-andächtig** | ruhig-andächtig | Regie-Tags wie bisher `[slowly, reverent]`, `[gently, personal]`, `[pause]` |
| Anrede | **Wir-Form** | «du», sparsam | «Wir sehen hier …», «Was bedeutet das für uns?». Kein «du» ausser im Gebet. |
| Gebet/Segen | **Immer kurzes Gebet + Segen** | nur Segenswort | letzte Szene: Gebet (1–2 Sätze, Wir-Form) + Segenswort + Ausblick auf die nächste Folge |

### 2.3 Look
| Thema | Antwort | Vorher | Umsetzung |
|---|---|---|---|
| Bildstil | **Malerisch / Ölgemälde** | Tusche + Aquarell auf Papier | neuer Bild-Prompt (Abschnitt 5), Renderer `"style": "oil"` |
| Personen | **Mit Gesicht; Jesus nie** | von hinten / klein | Menschen normal mit sichtbaren, freundlichen Gesichtern, **bekleidet** (einfache lange Gewänder, keine Nacktheit). **Jesus nie mit Gesicht**: nur von hinten, von weitem, als Licht oder Silhouette. Gott (Vater, Geist) nie als Person: Licht, Wolke, Wirkung. |
| Animation | **Strich für Strich** (bleibt) | Strich für Strich | beim Ölgemälde wird die Skizze (Hauptkonturen) Strich für Strich gezeichnet, danach blüht das fertige Gemälde auf (getestet) |
| Bildtext | **Ganze Untertitel** | keine | alles Gesprochene als Untertitel eingebrannt (Wortzeiten kommen gratis von ElevenLabs, siehe Abschnitt 4.4) |

### 2.4 Titelkarte, Thumbnail, Musik, Endkarte
| Thema | Antwort | Umsetzung |
|---|---|---|
| Titelkarte | **wie jetzt** | 9 s, Titel in 3 s komplett, lesbar bis 7,5 s. Vorschau 4/6/8 s prüfen (Pflicht). |
| Thumbnail | **wie jetzt** | `make_thumb.py`, Titel gross links, «Folge N», «DIE GESCHICHTE VON JESUS» |
| Musik | **leises Pad** | selbst erzeugt, kostenlos, kein Urheberrecht |
| Endkarte | **mit Shop-Hinweis** | 9 s: «Nächste Folge», Titel, «Gott segne dich», Zeile «Northloom · northloom-ch.com» (`end.l4`). Kein Abo-Aufruf auf der Karte. |

### 2.5 Inhalt und Haltung
| Thema | Antwort | Umsetzung |
|---|---|---|
| Tiefe | **alles**: alte Wörter, Hebräisch/Griechisch, historischer Hintergrund, Alltagsbeispiele | pro Folge: mind. 3 alte Wörter erklärt, 1–2 Grundbegriffe Hebräisch/Griechisch kurz (z. B. «bara», «Schabbat», «Agape»), 1 Hintergrund (Ort, Zeit, Kultur), 1 Alltagsbeispiel |
| Streitthemen | *«Wir vertreten die Botschaft von Gottes Wort … nach ihr wird erklärt, am besten die Botschaft im Zentrum»* | Der Text wird als Gottes Wort gelesen und nach seiner Botschaft erklärt. Streitfragen (Alter der Erde, Wissenschaft) nicht ausbreiten, nicht verspotten, nicht polemisieren: die Aussage des Textes steht im Zentrum. |
| Richtung | *«Keine konfessionelle Richtung, einfach der Glaube an Jesus und dem Wort Gottes»* | keine Kirche, keine Konfession erwähnen oder bevorzugen |
| Jesus-Bezug | **später ausbauen** | Altes Testament zuerst neutral; Hinweise auf Jesus nur, wo der Text klar darauf zeigt; ab Staffel 2 (Evangelium) voll auf Jesus |

### 2.6 Veröffentlichung und Kanal
| Thema | Antwort | Umsetzung |
|---|---|---|
| Rhythmus | **Mi/Sa/So 16:00** (wie bisher) | plus Spezialfolgen an Feiertagen laut Plan |
| YouTube-Titel | **wie jetzt** | `<Titel> – <Stelle> erklärt | Die Geschichte von Jesus, Folge N` (≤ 100 Zeichen) |
| Beschreibung | **Kapitel mit Zeitmarken, Kurztext + Bibelstelle, Shop-Hinweis, Link zur Playlist/nächsten Folge** | Format in Abschnitt 8 |
| Extras | **Playlist «Die Geschichte von Jesus»** (die zweite Antwort «Nichts davon» siehe 3) | Playlist-Schritt nach dem Upload, sobald die Playlist existiert (Abschnitt 3, Punkt 1) |

### 2.7 Plan und Qualität
| Thema | Antwort | Umsetzung |
|---|---|---|
| Reihenfolge | **Themen-Staffeln** | Staffel 1 Urgeschichte (1. Mose 1–11), Staffel 2 **Jesus: Leben und Wirken**, weitere Staffeln legt Claude fest (Abschnitt 9) |
| Abschnitt | **Immer ein Kapitel** | eine Folge = ein Kapitel (Ausnahme: Folge 5 = Rest von 1. Mose 2) |
| Zu langes Kapitel | **Folge wird länger (bis 12 Min)** | Kapitel bleibt eine Folge, bis 12 Minuten, ca. 8'500 Credits (Fallback siehe 3, Punkt 2) |
| Feiertage | **Spezialfolge am Feiertag** | wie bisher laut Plan (Weihnachten 24.12., Karfreitag, Ostern, Auffahrt, Pfingsten, Bettag, Erntedank, Reformationstag, Advent) |
| Kontrolle | **Unabhängige Kontrolle** | zweiter Agent prüft vor jedem Upload (Abschnitt 7), danach automatischer Upload |
| Start | **Erst nach Freigabe der Tests** | Abschnitt 1 |

---------------------------------------------------------------------------------------------------

## 3. Widersprüche und Annahmen von Claude (bitte dem Besitzer sagen, wenn etwas nicht stimmt)

1. **Extras:** Der Besitzer hat «Playlist» **und** «Nichts davon» angekreuzt. Angenommen: **Playlist ja**, keine separate Untertitel-Datei (die Untertitel sind im Video), kein angepinnter Kommentar. *Es gibt noch keine Playlist* (geprüft 21.12.: Folge 1–3 haben keine). Windsor kann keine Playlist anlegen. **Der Besitzer legt die Playlist «Die Geschichte von Jesus» einmal in YouTube Studio an** und nennt Claude den Link; dann fügt Claude Folge 1–4 und jede neue Folge mit `youtube_add_video_to_playlist` hinzu. Bis dahin: Playlist-Schritt überspringen und nichts erfinden.
2. **Kapitel + wörtliche Verse + Zeit:** Lange Kapitel passen nicht in 12 Minuten (Lukas hat 31–80 Verse). Regel: *bis 35 Verse* alle Verse wörtlich (6–9 Min); *36–50 Verse* alle Verse wörtlich, Erklärung knapp, bis 12 Min; *über 50 Verse* **Kernverse wörtlich** (mind. 50 % des Textes), der Rest in eigenen Worten erzählt, **hart 12 Minuten**. Kein Kapitel wird aufgeteilt (Antwort des Besitzers).
3. **Ölgemälde + «Strich für Strich»:** Beides geht zusammen: Aus dem Gemälde werden die Hauptkonturen als Tuschezeichnung Strich für Strich gezeichnet, dann blüht das fertige Ölgemälde auf. (Test liegt vor.)
4. **Alter Stil:** Folge 1–4 bleiben Aquarell und werden nicht ersetzt (neuer Upload = neue Adresse). Die Serie wechselt mit Folge 5 sichtbar in den Ölgemälde-Stil.
5. **Staffel 2 = Lukasevangelium** (24 Kapitel). Der Besitzer wählte «Jesus: Leben und Wirken», nicht das Buch. Lukas, weil es das vollständigste Leben Jesu von der Geburt bis zur Himmelfahrt erzählt und zu Lukas 2 (Weihnachten) passt. Kann geändert werden (Markus kürzer, Johannes tiefer).
6. **Zweite Stimme = «Hans»** ist ein Vorschlag aus der Bibliothek. Stimme wechseln kostet nur ein neues Sample (ca. 125 Credits).
7. **Titel zuerst, dann Hook:** Der Besitzer will die Titelkarte wie jetzt (9 s) **und** einen Hook. Der erste gesprochene Satz ist daher der Hook, nach den 9 s Titelkarte.
8. **Credits der neuen Folgen:** Lange Lukas-Kapitel kosten 7'500–8'500 Credits. Mit 121'237 Credits pro Monat sind das rund 14–16 Folgen, nicht 21 (Abschnitt 10).

---------------------------------------------------------------------------------------------------

## 4. Der Ablauf einer Folge (Schritt für Schritt)

Voraussetzung: Repo `/home/claude/short-videos` (sonst klonen, nur `main`, `git pull --ff-only`). Container neu? Dann zuerst
`pip install --break-system-packages "rembg[cpu]"` (sonst schlägt `check.py` fehl).

### 4.1 Planzeile und Credits
1. `northloom/longform/plan_year1.json` lesen: Zeile mit **heutigem Datum (Europe/Zurich)** und Status «geplant». Keine Zeile: still beenden. Sind nach heute **weniger als 6** Zeilen «geplant» übrig: dem Besitzer melden, dass der Plan verlängert werden muss (Abschnitt 9).
2. ElevenLabs `account_get_usage`: übrig = `character_limit − character_count`. Liegt der Rest unter **Folgenkosten + 500** (mind. 7'000): nichts generieren, Besitzer informieren, Schluss.
3. Dieses Dokument und `SERIES.md` lesen (Regeln, Stil). Spezialfolgen (Feiertag) haben Vorrang.

### 4.2 Skript schreiben (`new_scenes.json`)
- Bibeltext **nur** mit `python3 northloom/bible/bible.py "<Stelle>"` (Luther 1912). Zählung prüfen (englisch gezählte Kapitel bei Psalmen/Jesaja), im Video Luther-Zählung nennen. `ß` immer als `ss`. Bekannte Tippfehler der Quelle: «uns blies» → «und blies», «um um» → «um».
- Nur diese eine Stelle, nie Bücher oder Kapitel mischen. Spezialfolgen: Hintergrund des Feiertags, Bibelzitate nur aus der genannten Stelle.
- **Aufbau:**
  1. *Hook* (ca. 10 s): packende Frage/Aussage zum Kern der Folge.
  2. *Rückblick* (1–2 Sätze, knüpft an die letzte Folge an) und was wir heute lesen.
  3. *Abschnitte* (je 3–8 Verse): erst die **Verse wörtlich** (Bibelvers-Stimme), dann die **Erklärung** (Erzähler): alte Wörter, Hebräisch/Griechisch, historischer Hintergrund, Alltagsbeispiel. Ein Bild pro Abschnitt.
  4. *Drei Dinge zum Mitnehmen* (Wir-Form), die Botschaft im Zentrum.
  5. *Gebet* (1–2 Sätze) + *Segenswort* + Satz zur nächsten Folge laut Plan.
- Sprache: Deutsch, **Schweizer Schreibweise** (ss), **Wir-Form**, ruhig-andächtig. Kein @-Handle, keine Konfession, keine Streitpolemik.
- **Format** (`northloom/longform/J1F<NN>/new_scenes.json`, Spezial: `J1S<NN>`):
```json
{
 "01": {"img": "<Bildbeschreibung ohne Stil-Suffix>",
        "parts": [{"voice": "narr", "vo": "[slowly, reverent] Hook …"}]},
 "02": {"img": "…",
        "parts": [{"voice": "vers", "vo": "[slowly, reverent] «Im Anfang schuf Gott …»"},
                  {"voice": "narr", "vo": "[gently, personal] Wir sehen hier …"}]}
}
```
  `voice` = `narr` (Toni) oder `vers` (Hans). Verse stehen in **« »** und stammen 1:1 aus `bible.py`.
- Längenbudget: ca. 130 Wörter ≈ 60 s. 6–8 Min ≈ 850–1050 Wörter; 12 Min ≈ 1600 Wörter.

### 4.3 Generieren (kostet Credits, **jeder Aufruf genau einmal**)
1. `creative_create_flow` → `flow_id`.
2. Pro Sprachteil `creative_generate_speech`: `model_id eleven_v4`, `generations_count 1`, Stimme je `voice`. ≈ **7,5 Credits pro Sekunde**.
3. Pro Szene `creative_generate_image`: `gpt-image-2.5-sunburst`, Standardgrösse 1280×720, **190 Credits** (Rabattplätze sind aufgebraucht). Prompt = Szenenbeschreibung + Stil-Suffix (Abschnitt 5).
4. Status mit `creative_get_flow_run_status` (flow_id + session_ids, **max. 20 Session-IDs pro Aufruf**, also Sprache und Bilder getrennt abfragen, `_save_result_to_file` setzen), bis `all_completed`. Meldung «concurrency limit … retrying» ist normal, **nicht** neu aufrufen.
5. Herunterladen: `python3 northloom/longform/dl.py <status.json> <ordner> <mp3|png> <id1,id2,…>`.
6. Pro Szene Sprachteile zusammenfügen und Untertitel bauen:
   `python3 northloom/longform/make_scene.py a/NN part1.mp3:status1.json part2.mp3:status2.json …`
   → `a/NN.mp3` und `a/NN.subs.json` (Wortzeiten stammen aus der Status-Datei, gratis).

### 4.4 `episode.json` und Rendern
```json
{"out": "J1F05.mp4", "style": "oil",
 "title": {"series": "Die Geschichte von Jesus", "episode": "<Titel>", "ref": "Folge 5  ·  1. Mose 2,18–25"},
 "end": {"l1": "Nächste Folge", "l2": "<nächster Titel>", "l3": "Gott segne dich", "l4": "Northloom  ·  northloom-ch.com"},
 "scenes": [{"audio": "a/01.mp3", "image": "i/01.png", "subs": "a/01.subs.json"}, …]}
```
1. **Vorschau Titelkarte (Pflicht, Besitzer 21.12.2026):** `python3 northloom/longform/episode2.py episode.json 4,6,8` → `prev_4.jpg`, `prev_6.jpg`, `prev_8.jpg` ansehen: Titel steht ganz, gross, lesbar, nicht schwarz, nicht abgeschnitten.
2. `python3 northloom/longform/episode2.py episode.json` rendern (1920×1080, 30 fps; Ölstil ca. 0,7 s Rechenzeit pro Videosekunde). Hintergrundmusik (Pad) wird eingemischt, Stimme zuerst.
3. Dateigrösse **≤ 100 MB** (Windsor-Grenze). Darüber: neu kodieren mit `ffmpeg -crf 25`.
4. Nach dem Rendern Standbilder ansehen: Titelkarte (~5 s), 3 Szenen (Untertitel sichtbar), Endkarte (mit Shop-Zeile). `ffprobe`: Dauer, h264 1920×1080, aac.

### 4.5 Thumbnail und Beschreibung
- `python3 northloom/longform/make_thumb.py <Szenenbild> thumb.jpg "Folge N" "<Titel>" "<Stelle> – einfach erklärt" [mirror]` (Bild mit Motiv rechts oder `mirror`), ansehen. JPEG ≤ 2 MB, 1280×720.
- `youtube.txt` im Format von Abschnitt 8.

### 4.6 Unabhängige Prüfung (Pflicht vor dem Upload) → Abschnitt 7.

### 4.7 Ins Repo
- Ordner `northloom/longform/J1F<NN>/` (Spezial `J1S<NN>`) mit `J1F<NN>.mp4`, `thumb.jpg`, `youtube.txt`, `episode.json`, `new_scenes.json`.
- Kurzer Branch → Pull Request per `gh api` (REST) → sofort mergen (`gh api -X PUT repos/facelessvoiceover/Short-Videos/pulls/<n>/merge -f merge_method=merge`). Branch löschen ist blockiert, stehen lassen. **Nie die Historie umschreiben** (Video-Links hängen an Commit-SHAs).
- Commit-Nachrichten enden mit den Attributionszeilen der Session.

### 4.8 Upload (Windsor, nur 1 Upload pro Tag)
1. `youtube_upload_video`: Konto **174106**, `video_url` = `https://raw.githubusercontent.com/facelessvoiceover/Short-Videos/<SHA des Merge-Commits>/northloom/longform/J1F<NN>/J1F<NN>.mp4`, Titel/Beschreibung aus `youtube.txt`, `privacy_status private`, `publish_at` = heute 16:00 Europe/Zurich (ISO mit Offset, z. B. `2026-12-23T16:00:00+01:00`), `category_id 27`, `made_for_kids false`, Tags: Bibel, Bibel erklärt, Lutherbibel, christlich, Die Geschichte von Jesus, <Buch>, <Thema>.
2. `youtube_update_video_thumbnail` mit der raw-URL von `thumb.jpg` (Kanal ist verifiziert). Fehler nur notieren.
3. **Playlist** (sobald vorhanden): `youtube_add_video_to_playlist` (Konto 174106, Playlist-ID, Video-ID).
4. **Vorherige Folge ergänzen:** In der Beschreibung der vorherigen Folge die Zeile «Nächste Folge: <YouTube-Link>» ergänzen (`youtube_update_video_details`, Titel und Text aus deren `youtube.txt` plus die Zeile; Titel nie ändern).
5. **Limit:** Scheitert der Upload am Tageslimit («1 upload a day»), **nicht umgehen**: Besitzer melden (Zähler springt um 09:00 Zürich-Zeit zurück).

### 4.9 Abschluss
1. `plan_year1.json`: Status auf `veröffentlicht <Datum> <YouTube-URL>` setzen (kurzer Branch → PR → mergen).
2. Nach jeder Änderung am Ablauf: Dokumente anpassen, `python3 northloom/make_backup.py`, Backup committen, «Northloom BACKUP Gesamtdokumentation.md» in den PC-Ordner `C:\Users\sandr\Desktop\Nortloom Videos` schreiben (aus der Cloud nicht erreichbar → dem Besitzer sagen). Aufgabe «Desktop-Ablage» ist pausiert (kein Computer erreichbar).
3. Meldung an den Besitzer per `SendUserMessage`: Titel, YouTube-Link, Veröffentlichungszeit, Thumbnail gesetzt?, **verbrauchte und übrige Credits**, wie viele Folgen damit noch möglich sind, Probleme.

---------------------------------------------------------------------------------------------------

## 5. Bild-Prompts (Ölgemälde)

Prompt = Szenenbeschreibung (Englisch) + **Stil-Suffix**:

> *Classical oil painting in the style of a 19th-century Bible illustration, rich painterly brushwork, visible canvas texture, warm golden light, deep earthy colours, reverent peaceful mood. People are modestly dressed in simple long robes, with clearly visible kind faces. No nudity. No text, no letters, no frame, wide 16:9 landscape composition.*

Regeln für die Szenenbeschreibung:
- Menschen (Adam, Eva, Noah, Maria, Jünger …) dürfen mit Gesicht gezeigt werden, immer bekleidet.
- **Jesus nie mit Gesicht:** von hinten, von weitem, als Lichtgestalt oder Silhouette; oft besser: nur die Wirkung (Hände, die ihn berühren, Menschen, die aufschauen). Gott nie als Person (Licht, Wolke, Hand weglassen).
- Keine Schrift im Bild (Untertitel setzt der Renderer).
- Das Test-Bild (Adam und Eva) hatte Adam mit freiem Oberkörper: darum im Suffix «modestly dressed … No nudity».
- Alter Aquarell-Suffix (Folge 1–4, Archiv): *«Clean hand-drawn ink outline illustration like a storybook line drawing, clear continuous outlines, only light transparent watercolor tints …»*.

---------------------------------------------------------------------------------------------------

## 6. Stimmen, Ton und Technik der Audiospur

| Rolle | Stimme | voice_id | Einsatz |
|---|---|---|---|
| Erzähler | Toni V. Brant | `tmYF5Z1Yc5mCe9XaxNwf` | Hook, Rückblick, Erklärung, Mitnehmen, Gebet, Segen |
| Bibelverse | Hans – Deep German Audiobook | `Ww469mKooWKdMb51iYZD` | nur wörtliche Verse in « » |

- Modell `eleven_v4`, immer `generations_count 1`. Regie-Tags nur in eckigen Klammern: `[slowly, reverent]`, `[gently, personal]`, `[pause]`. Sie erscheinen **nicht** in den Untertiteln.
- Zwischen zwei Sprachteilen einer Szene: 0,35 s Pause (`make_scene.py`).
- Lautstärke: Toni ≈ −19,5 dB, Hans ≈ −20,6 dB (Mittel); fertiges Video ≈ −23 bis −27 dB mit Pad. Maximum nicht über −3 dB.

---------------------------------------------------------------------------------------------------

## 7. Unabhängige Prüfung (vor jedem Upload)

Claude startet einen **zweiten Agenten** (Agent-Werkzeug, frischer Kontext), der nur die Dateien bekommt, nicht die Argumentation. Auftrag:

1. **Bibeltext:** Jeder Vers in « » in `new_scenes.json` stimmt Wort für Wort mit `python3 northloom/bible/bible.py "<Stelle>"` überein (ss statt ß). Keine Verse ausserhalb der Stelle.
2. **Untertitel:** `*.subs.json` entspricht dem gesprochenen Text (stichprobenartig 5 Cues), keine Regie-Tags, keine Tippfehler, Schweizer Schreibweise.
3. **Titelkarte:** `prev_4/6/8.jpg` ansehen: Titel ganz und lesbar. **Endkarte:** «Nächste Folge», Titel, «Gott segne dich», Shop-Zeile.
4. **Bilder** (Kontaktbogen): Gesichter sauber, keine Schrift im Bild, bekleidet, **Jesus nie mit Gesicht**, kein Horror oder Gewalt im Detail.
5. **Ton:** `ffprobe` Dauer, Maximum ≤ −3 dB, keine Stille > 3 s, beide Stimmen hörbar vorhanden (Anzahl Sprachteile = erwartete Anzahl).
6. **Inhalt:** Wir-Form, kein Konfessionsbezug, Botschaft im Zentrum, Hook am Anfang, Gebet + Segen am Schluss, Länge 6–8 bzw. höchstens 12 Min.
7. **youtube.txt:** Titel ≤ 100 Zeichen, Kapitel-Zeitmarken passen zur Länge, Shop-Fussnote, kein @-Handle.

Ergebnis: «bestanden» oder Liste der Fehler. Behebung: Texte/Render/Untertitel **gratis** korrigieren. Ein unbrauchbares Bild darf **einmal** neu erzeugt werden (190 Credits, im Bericht nennen). Bleibt ein Fehler, **nicht hochladen**, Besitzer per `PushNotification` informieren.

---------------------------------------------------------------------------------------------------

## 8. YouTube-Text (`youtube.txt`)

```
TITEL:
<Titel> – <Stelle> erklärt | Die Geschichte von Jesus, Folge N

BESCHREIBUNG:
<Kurztext 3–4 Sätze: Frage/Hook, was in der Folge erklärt wird (alte Wörter, Hintergrund), Botschaft>

Wir gehen die ganze Bibel der Reihe nach durch – gemalt wie ein altes Bibelbuch.

Kapitel:
0:00 Titel
0:09 <Hook>
…
<letzte Zeitmarke> Mitnehmen, Gebet und nächste Folge

Bibeltext: Lutherbibel 1912.
Vorherige Folge: <YouTube-Link>
Playlist: <Link>          (sobald vorhanden)
Nächste Folge: <Titel> (<Stelle>).     (der Link wird beim Upload der nächsten Folge ergänzt)

Abonniere den Kanal, damit du keine Folge verpasst. Gott segne dich!
🌿 northloom-ch.com
```
Kapitel-Zeitmarken: Titelkarte 9 s, jede Szene beginnt bei `9 + Σ (0,7 + Audiolänge + 1,2 + 1,5)`; Zeitmarken auf Sekunden runden. Keine @-Handles. Der Shop steht nur als Fussnote (Besitzer: Serie erklärt die Bibel, Shop nicht aufdrängen).

---------------------------------------------------------------------------------------------------

## 9. Folgenplan und Staffeln

Quelle: `northloom/longform/plan_year1.json` (Zeilen: Folge, Datum, Wochentag, Typ, Titel, Stelle, Botschaft, Credits, Status).

- **Staffel 1 – Urgeschichte (1. Mose 1–11):** Folge 1–4 sind fertig. Folge 5 Adam und Eva (23.12.), Folge 6 Der Sündenfall (1. Mose 3 als **eine** Folge), 7 Kain und Abel, 8 Von Adam bis Noah, 9–12 Noah/Sintflut/Regenbogen (je ein Kapitel), 13 Die Völker der Erde, 14 Turmbau zu Babel (letzte Folge am **Mi 13.01.2027**, einen Tag vor der Credit-Erneuerung).
- **Staffel 2 – Jesus: Leben und Wirken (Lukasevangelium 1–24):** Folge 15 (Sa 16.01.2027) bis Folge 38 (Mi 10.03.2027). Passion und Auferstehung (Lukas 22–24) liegen damit rund zweieinhalb Wochen vor Karfreitag (26.03.) und Ostern (28.03.); die Spezialfolgen «Karfreitag» und «Ostern» bleiben an ihren Feiertagen.
- **Staffel 3 (Vorschlag):** «Die Väter», 1. Mose 12–50, je ein Kapitel (39 Folgen). Weitere Vorschläge: Mose und der Auszug (2. Mose), Hiob, Psalmen und Sprüche, Apostelgeschichte. Die Zeilen werden **vor dem Ende von Staffel 2** angelegt; die Serie-Aufgabe meldet bei weniger als 6 geplanten Zeilen, dass der Plan verlängert werden muss.
- **Spezialfolgen (fester Termin, Typ «Spezial»):** 1 Weihnachten 24.12.2026 · 2 Karfreitag 26.03. · 3 Ostern 28.03. · 4 Auffahrt 06.05. · 5 Pfingsten 16.05. · 6 Bettag 19.09. · 7 Erntedank 03.10. · 8 Reformationstag 31.10. · 9 Advent 28.11. · 10 Weihnachten II 24.12.2027.
- Planwerte Credits: bis 35 Verse **5'700**, 36–50 Verse **7'500**, über 50 Verse **8'500**, Spezial 6'100.

---------------------------------------------------------------------------------------------------

## 10. Credits und Kosten

- Konto: ElevenLabs «creator», 121'237 Credits pro Monat, **Erneuerung Do 14.01.2027**. Nichts bezahlen, keine Karten.
- Gemessen: Folge 3 = 5'556 (Sprache 2'896 + 14 × 190), Folge 4 = 5'663 (Sprache 3'003 + 14 × 190). Sprache ≈ **7,5 Credits pro Sekunde** (≈ 450 pro Minute). Bild **190** (voller Preis). Test der neuen Optik: **315** (Bild 190, Stimmprobe 125).
- Stand 21.12.2026 nach den Tests: **85'632 übrig**. Geplant bis 13.01.2027 (Folge 5–14 + Spezial Weihnachten): ca. **63'100** → danach ca. **22'500** übrig (≈ 3 Folgen Reserve).
- Nach der Erneuerung: 121'237 Credits ≈ 14–16 Folgen à 7'500–8'500 (Lukas) oder ≈ 21 Folgen à 5'700 (kurze Kapitel). Der Tagesbericht meldet die Zahlen.
- **Tagesbericht** (Aufgabe «Daily credits and performance report», täglich 08:07): meldet **nur** Credits übrig, wie viele Folgen damit möglich sind, wie viele bis zur Erneuerung geplant sind und wie viele danach übrig bleiben würden. Eine Push-Nachricht.
- Vor allem, was Credits kostet und nicht freigegeben ist: **fragen** (Kosten, Rest, wie viele Videos das noch erlaubt).

---------------------------------------------------------------------------------------------------

## 11. Aufgaben (Scheduled Tasks) und Prompt nach der Freigabe

Bestehende Aufgaben (21.12.2026):
| Aufgabe | ID | Stand |
|---|---|---|
| Northloom Serie – Folge Mi+Sa+So | `trig_014Sf9PhCPcQViX4B2Dxxzo5` | **pausiert** bis zur Freigabe, danach täglich 10:47 |
| Daily credits and performance report | `trig_01UJyTA4jvrLDbYXJJQ5GKWF` | täglich 08:07, nur Credits |
| Northloom Desktop-Ablage | `trig_01EGbANjEDZA3qFtcXaozHAm` | pausiert (Computer nicht erreichbar) |

Gelöscht am 21.12.2026 (Besitzer: nur die YouTube-Serie bleibt): Producer (Werbevideos), Poster, Montags-Recherche, Erinnerung Meta-App Produkt-Markierung.

**Prompt der Serie-Aufgabe nach der Freigabe** (Einzeiler-Verweis, damit dieses Dokument die einzige Quelle bleibt):

> Du produzierst die nächste Folge der YouTube-Serie «Die Geschichte von Jesus» für den Shop Northloom (Besitzer Sandro Dias Bravo; mit ihm Deutsch sprechen, Schweizer Schreibweise «ss», nie «ß»). Dieser Task läuft bereits nach Zeitplan (täglich 10:47, Folgen Mi/Sa/So und an Spezial-Tagen laut Plan); erstelle oder biete keine weiteren geplanten Tasks an. Der Besitzer hat die Produktion freigegeben: Credits dürfen dafür ausgegeben werden, aber nichts bezahlen. Es wird NICHTS ausser der YouTube-Folge gepostet. Lies im Repo facelessvoiceover/Short-Videos (normalerweise /home/claude/short-videos, nur main, `git pull --ff-only`) die Datei `northloom/longform/YOUTUBE_AUTOMATION.md` **komplett** und führe Abschnitt 4 (Ablauf) genau aus, inklusive unabhängiger Prüfung (Abschnitt 7). Heute keine Planzeile mit Status «geplant»: still beenden. Am Ende per SendUserMessage: Titel, YouTube-Link, Veröffentlichungszeit, Thumbnail gesetzt?, verbrauchte und übrige Credits, wie viele Folgen noch möglich sind, Probleme.

---------------------------------------------------------------------------------------------------

## 12. Änderungen (Chronik)

**14.12.2026** – Serie gestartet. Folge 1 als Ausnahme am Montag. Stil Tusche + Aquarell, Stimme Toni, Renderer `episode2.py` (Strich für Strich gezeichnet, Aquarell, Papier-Wisch, Pad-Musik).
**15.12.2026** – Rhythmus Mi/Sa/So 16:00; Plan neu datiert; Kanal per Telefon verifiziert (eigene Thumbnails möglich). Teaser/Instagram/TikTok-Regeln (inzwischen Archiv).
**21.12.2026 (Betrieb)** – Werbung eingestellt, keine automatischen Posts ausser YouTube-Folgen. Aufgaben Producer, Poster, Montags-Recherche, Meta-Erinnerung gelöscht. Serie-Aufgabe gekürzt (ohne Teaser/Instagram/Facebook/TikTok), Tagesbericht nur Credits. Folge 3 und 4 nachproduziert. Dokumente (README, TASKS, SERIES, Wurzel-`README.md`, Backup) angepasst. Pull Requests #66–#70.
**21.12.2026 (Renderer)** – Titelkarte repariert, Titel 9 s sichtbar; Endkarte 9 s; `make_thumb.py` neu; `check.py` kompiliert `make_thumb.py`.
**21.12.2026 (Interview)** – Alle Antworten aus Abschnitt 2. Dazu neu im Repo:
- `episode2.py`: Option `"style": "oil"` (Skizze Strich für Strich, dann Ölgemälde), Untertitel pro Szene (`"subs"`), vierte Endkarten-Zeile `end.l4`.
- `make_scene.py` (Sprachteile verbinden + Untertitel aus ElevenLabs-Wortzeiten), `dl.py` (Download-Hilfe, war bisher nur im Arbeitsordner).
- `plan_year1.json` neu aufgebaut (Staffel 1 Rest, Staffel 2 Lukas, Spezialfolgen unverändert).
- Serie-Aufgabe **pausiert** bis zur Freigabe der Tests.
- Windsor-Prüfung: es gibt noch keine Playlist; Windsor kann keine anlegen.

---------------------------------------------------------------------------------------------------

## 13. Fehler und Korrekturen

| Wann | Fehler | Ursache | Korrektur |
|---|---|---|---|
| 21.12. | **Titel in Folge 1 und 2 nicht lesbar** (Besitzer-Beschwerde) | Textkarten haben einen einfarbigen Hintergrund: die Maske «bright» war leer, die Farbebene wurde schwarz; die Karte war nur ca. 1 s lesbar | `episode2.py`: Maske nie leer, lange Zeilen verkleinern sich, Titelkarte 9 s (komplett nach 3 s, lesbar bis 7,5 s), Vorschau 4/6/8 s als Pflicht. Folge 1 und 2 blieben unverändert (ein Ersatz wäre ein neuer Upload mit neuer Adresse). Klärung des Besitzers: gemeint war die Titelkarte im Video, nicht der YouTube-Titel. |
| 21.12. | **Endkarte** nur ca. 1,5 s lesbar | gleiche Ursache | Endkarte 9 s; Folge 3 neu gerendert (`J1F03_v2.mp4`, das ist die hochgeladene Version) |
| 21.12. | `check.py` meldet «render_ad.py: Standbilder» FAIL | im frischen Container fehlte `rembg` | `pip install --break-system-packages "rembg[cpu]"`; danach «ALLES OK» |
| 21.12. | Windsor: «daily YouTube upload limit … 1 upload a day» | Folge 3 hatte den Tagesupload verbraucht | Folge 4 am 22.12. ab 09:15 (Zähler springt um 09:00 Zürich-Zeit zurück); nie umgehen; im Prompt und im README vermerkt |
| 21.12. | ElevenLabs «concurrency limit, retrying» (Sprache 14) | zu viele parallele Aufträge | Der Auftrag lief von selbst zu Ende; **nicht** neu aufrufen (würde doppelt kosten) |
| 21.12. | Geplante Läufe um 04:11, 06:11 und 07:09 scheiterten mit USAGE_LIMIT_REACHED (auch der Tagesbericht) | Nutzungsgrenze des Kontos | Tagesbericht danach erfolgreich; bei erneuten Fehlern dem Besitzer melden |
| 21.12. | Windsor `get_fields` ohne `search`, `get_data` ohne `limit`; Instagram-Feld `media_comments` ungültig; YouTube-Feld heisst `video` (nicht `video_id`) | andere API als angenommen | `media_comments_count`, `video`; Feldnamen immer zuerst mit `get_fields` prüfen |
| 21.12. | Windsor-Testkonto liefert nur 30 Tage Datenhistorie | Testplan | `date_preset last_30d` nutzen |
| 21.12. | Plan und `SERIES.md` rechneten mit 6'100 Credits pro Folge | Annahme vom 14.12. ohne Messung | Messwerte Folge 3/4: 5'556 / 5'663; neuer Planwert 5'700 (lange Kapitel 7'500–8'500) |
| früher | Bibel: `bible.py` zählt Psalmen/Jesaja englisch; Quelle mit Tippfehlern | Datenbasis | Zählung prüfen; «uns blies» → «und blies», «um um» → «um»; ß → ss |
| früher | `@northloom-ch` in Texten verlinkt ein Fremdkonto | Instagram-Verhalten | nie @-Handles in Post- oder YouTube-Texten |
| früher | TikTok-Upload über Windsor abgelehnt (Support-Ref. 72757602) | Windsor/TikTok | nur Archiv, TikTok ist eingestellt |
| 21.12. | Beim Löschen von Aufgaben können die Chats ihrer früheren Läufe verschwinden | Verhalten der Plattform | dem Besitzer gesagt, er hat bestätigt |
| 21.12. | Test neue Optik: Adam im Test-Bild mit freiem Oberkörper | Prompt ohne Kleidungsvorgabe | Suffix «modestly dressed … No nudity» |

---------------------------------------------------------------------------------------------------

## 14. Wichtige Konten, Werkzeuge, Befehle

- **YouTube:** Windsor-Konto `174106`. Werkzeuge: `youtube_upload_video`, `youtube_update_video_thumbnail`, `youtube_add_video_to_playlist`, `youtube_update_video_details`. Daten: `get_data` mit Feld `video`, `video_title`, `playlist_id`.
- **ElevenLabs:** `account_get_usage`, `creative_create_flow`, `creative_generate_speech`, `creative_generate_image`, `creative_get_flow_run_status`.
- **Selbsttest vor und nach jeder Code-Änderung:** `python3 northloom/check.py` (muss «ALLES OK» melden).
- **Backup:** `python3 northloom/make_backup.py`, committen, PC-Kopie (Abschnitt 4.9).
- **Anmeldungen, CAPTCHAs, Passwörter, Zahlungen:** macht nur der Besitzer.
- **Web-Recherche:** standardmässig Firecrawl.
- **Mit dem Besitzer:** Deutsch, Schweizer Schreibweise, kurze Fakten, immer die Credits nennen.
- Videos 1–4: Folge 1 https://www.youtube.com/watch?v=WX4WrHmEqMo · Folge 2 https://www.youtube.com/watch?v=rcVxJDE2Jkk · Folge 3 https://www.youtube.com/watch?v=VfTYAjetaUo · Folge 4 folgt am 22.12.2026.

---------------------------------------------------------------------------------------------------

## 15. Test der neuen Optik (21.12.2026) – Ergebnisse

- Bild (Ölgemälde, Adam und Eva): 190 Credits, 1280×720, Gesichter und Tiere sauber, kein Text. Adam trug nur ein Tuch → Suffix mit «No nudity».
- Stimme «Hans» (Verse 1. Mose 2,18 und 2,22): 125 Credits, 15,8 s, Wortzeiten vorhanden (47 Wörter).
- Renderer: Skizze mit Gesicht und Tieren erkennbar, Ölgemälde blüht danach auf; Untertitel in dunkler Box, gut lesbar; Endkarte mit Shop-Zeile. 37,6 s Video in 26 s gerendert, 4,2 MB.
- Lautstärke Hans −20,6 dB (Mittel), Toni −19,5 dB: passt zusammen.
- Offen für den Besitzer: Gefällt ihm die zweite Stimme? Ist die Skizze zu detailreich oder genau richtig? Untertitel-Grösse und Box?
