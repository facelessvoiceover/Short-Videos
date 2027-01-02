# Northloom – YouTube-Serie «Die Geschichte von Jesus»
## Automatische Video-Erstellung und Upload (Stand 23.12.2026)

Besitzer: Sandro Dias Bravo · Shop: https://northloom-ch.com · Repo: facelessvoiceover/Short-Videos
Dieses Dokument ist die **Hauptanleitung** für jede Claude-Session und für die Serie-Aufgabe. Es enthält den ganzen Ablauf,
alle Vorgaben aus dem Interview, alle Änderungen sowie alle Fehler und Korrekturen. Wo ältere Dateien (`SERIES.md`, `TASKS.md`,
`README_NEUE_SESSION.md`) widersprechen, gilt **dieses Dokument**.

> **Tageslauf (seit 21.12.2026 spät): `ABLAUF_KURZ.md` + `python3 northloom/nl.py`.** Dieses Dokument nur zum Nachschlagen (grep), nicht ganz lesen: spart Tokens.
> Regeln hier und Code dort müssen gleich bleiben: wird hier etwas geändert, auch `nl.py` und `ABLAUF_KURZ.md` anpassen.

---------------------------------------------------------------------------------------------------

## 0. Kurzfassung

- Es wird **nichts mehr automatisch gepostet ausser der YouTube-Folge** (Besitzer, 21.12.2026). Keine Werbung, keine Teaser, kein Instagram/Facebook/TikTok.
- Rhythmus (Besitzer 30.12.2026): **Mittwoch und Samstag 16:00 Uhr (Schweizer Zeit)** plus Spezialfolgen am Feiertag selbst. Sonntag nur auf Wunsch nach einem Interview (`SONNTAG.md`), öffentlich nie erwähnen. Die Serie-Aufgabe läuft täglich 08:47, produziert am Folgentag die Folge und lädt sie privat mit Termin 16:00 hoch.
- **Neue Optik ab Freigabe** (Interview): Ölgemälde-Bilder, die Strich für Strich skizziert und dann ausgemalt werden · zwei Stimmen (Erzähler + Bibelvers-Stimme «Hans») · Farbe erscheint als zufällige Farbflecken, die sich über das ganze Bild ausbreiten · ganze Untertitel · Wir-Form · Hook am Anfang · Gebet + Segen am Schluss · Endkarte mit Shop-Zeile · unabhängige Prüfung vor jedem Upload.
- **Status:** neue Optik am 21.12.2026 freigegeben, Folge 5 war die erste damit (öffentlich seit 23.12.2026). Aktueller Stand der Folgen: `python3 northloom/stand.py`.
- ElevenLabs-Credits: immer live lesen (`account_get_usage`), nie aus einem Dokument.

---------------------------------------------------------------------------------------------------

## 1. Freigabe-Schalter (so geht die Serie weiter)

Der Besitzer wollte: *«erst nach deiner Freigabe der Tests»*. **Freigabe erfolgt am 21.12.2026 abends** (nach Test v4: «das ist nun gut so, Task fortführen wie geplant»). Der folgende Ablauf ist erledigt und bleibt als Anleitung für künftige Neustarts stehen.

1. Besitzer schreibt «freigegeben» (oder nennt weitere Änderungen). Stand 21.12. abends: Stimme «Hans» ist bestätigt; die Farbeinführung als Farbflecken ist umgesetzt und läuft flüssig (Test v4) und ist **freigegeben** (21.12.2026 abends); Schritte 2 und 3 sind erledigt.
2. Claude setzt den neuen Prompt (Abschnitt 11) bei der Aufgabe **«Northloom Serie – Folge Mi+Sa»** (`trig_018zRiixGXnribNPvy1BfE8y`, täglich 08:47) und schaltet sie ein (`update_trigger enabled=true`).
3. Die nächste Folge ist **Folge 5, Mittwoch 23.12.2026**. Ist die Freigabe nach 08:47 am 23.12. eingetroffen, löst Claude die Aufgabe einmal von Hand aus (`fire_trigger`) und meldet dem Besitzer, dass die Folge später erscheint.
4. Wird der Test abgelehnt: Stil/Stimme anpassen, **neuen Test nur nach Rückfrage** (Credits).

Erledigt:
- **Folge 4** (alter Aquarell-Stil) ist am **22.12.2026 um 09:15 hochgeladen** (YouTube-ID `pw7JOc2c7uA`, https://www.youtube.com/watch?v=pw7JOc2c7uA, privat mit Termin 22.12. 16:00, Thumbnail gesetzt, in der Playlist `PLRX3wy7r1Acc`). Einmal-Auftrag `trig_01C6PMdNrcxgQbraCBqLohUV` erledigt. Windsor erlaubt 1 Upload pro Tag (Zähler springt um 09:00 Zürich-Zeit zurück): Folge 5 (Mi 23.12.) ist der nächste Upload. Details im Plan (`plan_year1.json`, Zeile «Folge 4») und im README (Abschnitt «NEU 21.12.2026»).
- **Folge 3** ist hochgeladen (YouTube-ID `VfTYAjetaUo`, Termin 21.12. 16:00). Folge 1 `WX4WrHmEqMo` und Folge 2 `rcVxJDE2Jkk` sind öffentlich.

---------------------------------------------------------------------------------------------------

## 2. Die Antworten des Besitzers (Interview vom 21.12.2026)

Die Spalte «Vorher» ist der Stand bis Folge 4. «Umsetzung» sagt, wie es im Ablauf gilt.

### 2.1 Länge und Aufbau
| Thema | Antwort | Vorher | Umsetzung |
|---|---|---|---|
| Länge | **6–8 Minuten**; Folgen dürfen länger sein: Ziel **8–12 Minuten** (Besitzer, Nachtrag 21.12.), nie über 12 Min | 6–8 Min | 8–18 Szenen, je ein Bild |
| Bildtempo | **Ein Bild pro Bibelabschnitt** (Anzahl richtet sich nach dem Inhalt) | fix 14 Bilder | pro sinnvollem Abschnitt (3–8 Verse) ein Bild, plus ein Bild für Hook/Rückblick und eines für Schluss/Gebet |
| Einstieg | **Zuerst ein Hook** | Rückblick zuerst | erste gesprochene Szene = packende Frage oder Aussage (ca. 10 s), danach Rückblick in 1–2 Sätzen |
| Bibeltext | **Ganze Verse wörtlich** (Menge 1939 ab Folge 9, vorher Luther 1912) | wörtlich | Verse wörtlich lesen, danach erklären; Text nur aus `bible.py` |

### 2.2 Stimme und Ton
| Thema | Antwort | Vorher | Umsetzung |
|---|---|---|---|
| Stimme | **Zweite Stimme für Bibelverse** | nur Toni | Erzähler: Toni V. Brant `tmYF5Z1Yc5mCe9XaxNwf`. Verse: «Hans – Deep German Audiobook» `Ww469mKooWKdMb51iYZD` (**vom Besitzer bestätigt**, 21.12.: «Stimme Okey, Hans»; Lautstärke ±1 dB wie Toni). Modell `eleven_v4`. |
| Ton | **ruhig-andächtig** | ruhig-andächtig | Regie-Tags wie bisher `[slowly, reverent]`, `[gently, personal]`, `[pause]` |
| Anrede | **Wir-Form** | «du», sparsam | «Wir sehen hier …», «Was bedeutet das für uns?». Kein «du» ausser im Gebet. |
| Gebet/Segen | **Immer kurzes Gebet + Segen** | nur Segenswort | letzte Szene: Gebet (1–2 Sätze, Wir-Form) + Segenswort + Ausblick auf die nächste Folge |

### 2.3 Look
| Thema | Antwort | Vorher | Umsetzung |
|---|---|---|---|
| Bildstil | **Malerisch / Ölgemälde** | Tusche + Aquarell auf Papier | neuer Bild-Prompt (Abschnitt 5), Renderer `"style": "oil"` |
| Farbeinführung | **sanft, nicht zu schnell, ein Augenschmaus** (Besitzer, Nachtrag 21.12.) | Farbe blühte in ca. 8 s auf | v2: zwei Stufen (Untermalung, dann Farbe). **v3 (Besitzer, 21.12. abends, flüssiger einmischen): Farbflecken tauchen an zufälligen Stellen zu verschiedenen Zeiten auf (ca. 11 Startpunkte pro Bild) und breiten sich mit unregelmässigem, weichem Rand über das ganze Bild aus, bis es komplett farbig ist.** Am Rand jedes Flecks läuft eine helle, warme Untermalung kurz voraus (wie eingemischt). Die Flecken sind pro Szene zufällig (Startwert = Szenennummer), die Fläche wächst gleichmässig. Farbeinführung dauert **mind. 10 s** und füllt die zweite Hälfte des Sprechtexts (bei 30 s Szene ca. 15 s) |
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
| Tiefe | **alles**: alte Wörter, Hebräisch/Griechisch, historischer Hintergrund, Alltagsbeispiele | **Seit 30.12.2026 ersetzt:** wenig Wörter, dafür Sinn und Auslegungen (`ABLAUF_KURZ.md`, Skript-Regeln). Vorher pro Folge: mind. 3 alte Wörter erklärt, 1–2 Grundbegriffe Hebräisch/Griechisch kurz (z. B. «bara», «Schabbat», «Agape»), 1 Hintergrund (Ort, Zeit, Kultur), 1 Alltagsbeispiel |
| Streitthemen | *«Wir vertreten die Botschaft von Gottes Wort … nach ihr wird erklärt, am besten die Botschaft im Zentrum»* | Der Text wird als Gottes Wort gelesen und nach seiner Botschaft erklärt. Streitfragen (Alter der Erde, Wissenschaft) nicht ausbreiten, nicht verspotten, nicht polemisieren: die Aussage des Textes steht im Zentrum. |
| Richtung | *«Keine konfessionelle Richtung, einfach der Glaube an Jesus und dem Wort Gottes»* | keine Kirche, keine Konfession erwähnen oder bevorzugen |
| Jesus-Bezug | **später ausbauen** | Altes Testament zuerst neutral; Hinweise auf Jesus nur, wo der Text klar darauf zeigt; ab Staffel 2 (Evangelium) voll auf Jesus |

### 2.6 Veröffentlichung und Kanal
| Thema | Antwort | Umsetzung |
|---|---|---|
| Rhythmus | **Mi/Sa 16:00** (seit 30.12.2026, vorher auch So) | plus Spezialfolgen an Feiertagen laut Plan |
| YouTube-Titel | **wie jetzt** | `<Titel> – <Stelle> erklärt | Die Geschichte von Jesus, Folge N` (≤ 100 Zeichen) |
| Beschreibung | **Kapitel mit Zeitmarken, Kurztext + Bibelstelle, Shop-Hinweis, Link zur Playlist/nächsten Folge** | Format in Abschnitt 8 |
| Extras | **Playlist «Die Geschichte von Jesus»** (die zweite Antwort «Nichts davon» siehe 3) | Playlist ist **angelegt** (Besitzer, 21.12.), ID `PLRX3wy7r1Acc`, Folge 1–3 sind drin; jede neue Folge wird nach dem Upload hinzugefügt (4.8) |

### 2.7 Plan und Qualität
| Thema | Antwort | Umsetzung |
|---|---|---|
| Reihenfolge | **Themen-Staffeln**, Staffel 2 über **Jesus**; danach **im Wechsel**: eine Staffel in chronologischer Reihenfolge, dann eine Jesus-Staffel, dann wieder chronologisch … (Besitzer, Nachtrag 21.12.) | S1 Urgeschichte (1. Mose 1–11, chronologisch) → S2 Jesus (Lukas) → S3 chronologisch (1. Mose 12–50) → S4 Jesus → S5 chronologisch … (Abschnitt 9) |
| Abschnitt | **Immer ein Kapitel** | eine Folge = ein Kapitel (Ausnahme: Folge 5 = Rest von 1. Mose 2) |
| Zu langes Kapitel | **Nachtrag 21.12. (ersetzt die erste Antwort):** passt ein Kapitel in der gewohnten Art (ganze Verse + Erklärung) nicht in 8–12 Min, wird es in **2 oder mehr Teile** geteilt – aber die Folgen sollen **möglichst lang** sein, damit es **weniger Teile** gibt | Regel: höchstens **760 Wörter Bibeltext** pro Folge (≈ 12 Min); darüber wird das Kapitel in gleich lange Teile (Anzahl = aufgerundet Wörter ÷ 760) geteilt; Schnitt an Abschnittsgrenzen (Abschnitt 3, Punkt 2) |
| Feiertage | **Spezialfolge am Feiertag** | wie bisher laut Plan (Weihnachten 24.12., Karfreitag, Ostern, Auffahrt, Pfingsten, Bettag, Erntedank, Reformationstag, Advent) |
| Kontrolle | **Unabhängige Kontrolle** | zweiter Agent prüft vor jedem Upload (Abschnitt 7), danach automatischer Upload |
| Start | **Erst nach Freigabe der Tests** (erfolgt am 21.12.2026 abends) | Abschnitt 1 |

---------------------------------------------------------------------------------------------------

## 3. Widersprüche und Annahmen von Claude (bitte dem Besitzer sagen, wenn etwas nicht stimmt)

1. **Extras:** Der Besitzer hatte «Playlist» **und** «Nichts davon» angekreuzt. Angenommen und inzwischen umgesetzt: **Playlist ja**, keine separate Untertitel-Datei (die Untertitel sind im Video), kein angepinnter Kommentar. Der Besitzer hat die Playlist «Die Geschichte von Jesus» am 21.12. selbst angelegt und Folge 1–3 hineingelegt (Windsor kann keine Playlist anlegen); ID `PLRX3wy7r1Acc` (mit `youtube_add_video_to_playlist` geprüft). Folge 4 kommt nach ihrem Upload (22.12.) dazu.
2. **Kapitel teilen (Regel des Besitzers vom 21.12., ersetzt meine frühere «Kernverse»-Annahme):** Ein Kapitel = eine Folge. Passt es nicht in 12 Min, wird es geteilt. Damit es **weniger Teile** gibt, sind die Folgen lang (bis 12 Min). Berechnung (Claude, gemessen an Folge 3/4: Gesamttext ≈ 2,6 × Bibeltext, 2,3 Wörter pro Sekunde): *Obergrenze 760 Wörter Bibeltext pro Folge* (Erklärung dann knapper: Sinn, Auslegungen, ein Hintergrund, die Botschaft). Teile = aufgerundet (Wörter des Kapitels ÷ 760), je ungefähr gleich lang, Schnitt an einer Abschnittsgrenze (der Plan schneidet zuerst nach Wörtern, das Skript justiert den Schnitt auf die nächste Sinneinheit). Titel «<Titel> (Teil 1/2)». Jeder Teil hat Hook, Rückblick, Mitnehmen, Gebet und Segen; Teil 2 knüpft an Teil 1 an. Die Zahl 760 ist eine Schätzung: wird eine Folge im Skript über 12 Min, kürzt Claude die Erklärung, nicht den Bibeltext.
3. **Ölgemälde + «Strich für Strich»:** Beides geht zusammen: Aus dem Gemälde werden die Hauptkonturen als Tuschezeichnung Strich für Strich gezeichnet, dann blüht das fertige Ölgemälde auf. (Test liegt vor.)
4. **Alter Stil:** Folge 1–4 bleiben Aquarell und werden nicht ersetzt (neuer Upload = neue Adresse). Die Serie wechselt mit Folge 5 sichtbar in den Ölgemälde-Stil.
5. **Staffel 2 = Lukasevangelium** (24 Kapitel, mit Teilung 43 Folgen). Der Besitzer bestätigte «Staffel zwei soll über Jesus sein», nicht das Buch. Lukas, weil es das vollständigste Leben Jesu von der Geburt bis zur Himmelfahrt erzählt und zu Lukas 2 (Weihnachten) passt. **Staffel 3 = 1. Mose 12–50** (chronologisch, Väter), **Staffel 4 = Johannesevangelium** (Vorschlag), danach 2. Mose usw. Alles änderbar.
6. **Zweite Stimme = «Hans»:** vom Besitzer bestätigt (21.12.).
7. **Titel zuerst, dann Hook:** Der Besitzer will die Titelkarte wie jetzt (9 s) **und** einen Hook. Der erste gesprochene Satz ist daher der Hook, nach den 9 s Titelkarte.
8. **Credits der neuen Folgen:** (Bis Folge 9. Ab Folge 10 steht in jeder Zeile 10'200, Besitzer 2.1.2027.) Je Folge 5'700 (≈ 8 Min), 7'000 (9–10 Min) oder 8'500 (≈ 12 Min); im Mittel ca. 7'000. Mit 121'237 Credits pro Monat sind das rund 17 Folgen, geplant sind rund 9 pro Monat plus Spezialfolgen (Abschnitt 10).
9. **Lukas 22–24 (Passion, Auferstehung)** liegen durch die Teilung erst am 02.–19.06.2027, nach Karfreitag (26.03.) und Ostern (28.03.). Die Spezialfolgen bleiben an ihren Feiertagen; auf Wunsch lässt sich die Reihenfolge verschieben.

---------------------------------------------------------------------------------------------------

## 4. Der Ablauf einer Folge (Schritt für Schritt)

Voraussetzung: Repo `/home/claude/short-videos` (sonst klonen, nur `main`, `git pull --ff-only`). Container neu? Dann zuerst
`pip install --break-system-packages "rembg[cpu]" opencv-python-headless scikit-image` (sonst scheitern `check.py` und der Renderer; `nl.py skript` prüft das vor dem Ausgeben von Credits).

### 4.1 Planzeile und Credits
1. `northloom/longform/plan_year1.json` lesen: Zeile mit **heutigem Datum (Europe/Zurich)** und Status «geplant». Keine Zeile: still beenden. Sind nach heute **weniger als 6** Zeilen «geplant» übrig: dem Besitzer melden, dass der Plan verlängert werden muss (Abschnitt 9).
2. ElevenLabs `account_get_usage`: übrig = `character_limit − character_count`. Liegt der Rest unter **Folgenkosten + 500** (mind. 7'000): nichts generieren, Besitzer informieren, Schluss.
3. Dieses Dokument und `SERIES.md` lesen (Regeln, Stil). Spezialfolgen (Feiertag) haben Vorrang.

### 4.2 Skript schreiben (`new_scenes.json`)
- Bibeltext **nur** mit `python3 northloom/bible/bible.py "<Stelle>"` (Menge 1939, deutsche Verszählung). `--luther` nur für Folgen 1 bis 8. `ß` immer als `ss`. Seit 22.12.2026 ist der Text mit zwei unabhängigen Ausgaben abgeglichen (fehlende Leerzeichen vor Ä/Ö/Ü, verstümmelte Wörter); bekannte Tippfehler bereinigt `nl vers`.
- Nur diese eine Stelle (so, wie sie in `plan_year1.json` steht, bei Teilen nur die Verse dieses Teils), nie Bücher oder Kapitel mischen. Spezialfolgen: Hintergrund des Feiertags, Bibelzitate nur aus der genannten Stelle.
- **Teile:** Steht in der Planzeile «(Teil 1/2)», dann nur diese Verse lesen, den Schnitt bei Bedarf auf die nächste Sinneinheit verschieben (Plan und Titel von Teil 2 anpassen) und die Folge auf höchstens **12 Min** halten (ca. 1'500 Wörter Gesamttext).
- **Aufbau:**
  1. *Hook* (ca. 10 s): packende Frage/Aussage zum Kern der Folge.
  2. *Rückblick* (1–2 Sätze, knüpft an die letzte Folge an) und was wir heute lesen.
  3. *Abschnitte* (je 3–8 Verse): erst die **Verse wörtlich** (Bibelvers-Stimme), dann die **Erklärung** (Erzähler): Sinn des Verses, verschiedene Auslegungen ohne Wertung, Hintergrund, Alltagsbeispiel. Ein Bild pro Abschnitt.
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
3. Pro Szene `creative_generate_image`: `gpt-image-2.5-sunburst`, Standardgrösse 1280×720, Qualität **medium = 63 Credits** (Standard), **high = 190** nur für detailreiche Schlüsselszenen (Rabattplätze sind aufgebraucht). Prompt = Szenenbeschreibung + Stil-Suffix (Abschnitt 5).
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
3. **Playlist:** `youtube_add_video_to_playlist` (Konto 174106, Playlist-ID `PLRX3wy7r1Acc`, Video-ID).
4. **Vorherige Folge ergänzen:** Beschreibung zuerst mit `get_data` von YouTube lesen, dann `nl link <vorherige> <url> --text <Datei>`: ersetzt nur die Zeile «Nächste Folge», Änderungen des Besitzers bleiben. Titel nie ändern.
5. **Limit:** Scheitert der Upload am Tageslimit («1 upload a day»), **nicht umgehen**: Besitzer melden (Zähler springt um Mitternacht Pazifik-Zeit zurück: 09:00 Zürich, vom 14. bis 28.3.2027 schon um 08:00).
6. **Windsor bleibt kostenlos** (Entscheid des Besitzers, 23.12.2026: kein Abo). Die Testphase endet voraussichtlich um den 8. Januar 2027, danach gilt «Forever Free»: $0, **1 Datenquelle, 1 Konto**, Schreibaktionen laut Windsor inbegriffen. Verbunden ist nur YouTube (174106). **Nie ein weiteres Konto verbinden**, sonst sperrt Windsor das Lesen für alle Quellen. Offen: Ob das Limit von 1 Upload pro Tag im Gratis-Tarif gleich bleibt, steht nicht in den geprüften Seiten. Erster Prüfpunkt: Folge 11 am 9. Januar 2027. Scheitert der Upload: nicht wiederholen, Besitzer melden, er lädt die Folge in YouTube Studio hoch. Notlösung wäre Basic ($23 pro Monat, keine Rückerstattung, verlängert sich automatisch), nur nach neuem Entscheid. Quellen: windsor.ai/pricing, windsor.ai/answers, windsor.ai/documentation/reference/limits (Stand 23.12.2026).

### 4.9 Abschluss
1. `plan_year1.json`: Status auf `veröffentlicht <Datum> <YouTube-URL>` setzen (kurzer Branch → PR → mergen).
2. Nach jeder Änderung am Ablauf: Dokumente anpassen, `python3 northloom/make_backup.py`, Backup committen, «Northloom BACKUP Gesamtdokumentation.md» in den PC-Ordner `C:\Users\sandr\Desktop\Nortloom Videos` schreiben (aus der Cloud nicht erreichbar → dem Besitzer sagen). Die Aufgabe «Desktop-Ablage» gibt es nicht mehr. Das Backup-Dokument enthält diese Anleitung vollständig (`make_backup.py`); dem Besitzer beide Dateien zusätzlich als Anhang schicken (`SendUserFile`), damit er sie von Hand in den PC-Ordner legen kann.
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
<Kurztext 3–4 Sätze: Frage/Hook, was in der Folge erklärt wird (Sinn, Auslegungen, Hintergrund), Botschaft>

Wir gehen die ganze Bibel der Reihe nach durch – gemalt wie ein altes Bibelbuch.

Kapitel:
0:00 <Hook>
…
<letzte Zeitmarke> Mitnehmen, Gebet und nächste Folge

Bibeltext: Menge-Bibel (1939).
Vorherige Folge: <YouTube-Link>
Playlist: https://www.youtube.com/playlist?list=PLRX3wy7r1Acc
Nächste Folge: <Titel> (<Stelle>).     (der Link wird beim Upload der nächsten Folge ergänzt)

Abonniere den Kanal, damit du keine Folge verpasst. Gott segne dich!
🌿 northloom-ch.com
```
Kapitel-Zeitmarken (YouTube-Regel: erste Marke 0:00, mindestens 3 Marken, **jedes Kapitel mindestens 10 s**, sonst zeigt YouTube gar keine): Die Titelkarte ist kürzer als 10 s und bekommt darum keine eigene Marke. Jede Szene beginnt bei `9 + Σ (0,7 + Audiolänge + 1,2 + 1,5)`; Zeitmarken auf Sekunden runden. Keine @-Handles. Der Shop steht nur als Fussnote (Besitzer: Serie erklärt die Bibel, Shop nicht aufdrängen).

---------------------------------------------------------------------------------------------------

## 9. Folgenplan und Staffeln

Quelle: `northloom/longform/plan_year1.json` (Zeilen: Folge, Datum, Wochentag, Typ, Titel, Stelle, Botschaft, Credits, Status).

**Wechsel der Staffeln (Besitzer, 21.12.2026 abends):** abwechselnd «chronisch» (Bibel der Reihe nach) und «Jesus» (eine Staffel nur über Jesus). Staffel 2 = Jesus. Danach immer hin und her:

| Staffel | Art | Inhalt | Folgen | Zeitraum |
|---|---|---|---|---|
| 1 | chronisch | Urgeschichte, 1. Mose 1–11 | Folge 1–14 | 14.12.2026 – Mi 20.01.2027 |
| 2 | **Jesus** | Lukasevangelium 1–24 (Leben und Wirken) | Folge 15–57 (43 Folgen) | Sa 23.01. – Sa 19.06.2027 |
| 3 | chronisch | 1. Mose 12–50 («Die Väter»: Abraham bis Josef) | Folge 58–110 (53 Folgen) | Mi 23.06. – Mi 22.12.2027 |
| 4 | **Jesus** | Vorschlag: Johannesevangelium (andere Sicht auf Jesus als Lukas) | noch nicht geplant | – |
| 5 | chronisch | Vorschlag: 2. Mose (Auszug) und weiter der Reihe nach | noch nicht geplant | – |
| 6 | **Jesus** | Vorschlag: Matthäus (Bergpredigt, Gleichnisse) | noch nicht geplant | – |

- **Staffel 1 – Urgeschichte:** Folge 1–4 sind fertig. Folge 5 Adam und Eva (Mi 23.12.), Folge 6 Der Sündenfall (1. Mose 3 als **eine** Folge, 8'500), 7 Kain und Abel, 8 Von Adam bis Noah, 9–12 Noah/Sintflut/Regenbogen (je ein Kapitel), 13 Die Völker der Erde, 14 Turmbau zu Babel (letzte Folge am **Mi 20.01.2027**).
- **Staffel 2 – Jesus (Lukas):** die meisten Kapitel sind zu lang für eine Folge und werden in **zwei Teile** geteilt (Titel «… (Teil 1/2)»). Passion und Auferstehung (Lukas 22–24) liegen **nach** Karfreitag (26.03.) und Ostern (28.03.): Lukas 22 beginnt Mi 02.06., Lukas 24 endet Sa 19.06.2027. Die Spezialfolgen «Karfreitag» und «Ostern» bleiben an ihren Feiertagen und erzählen den Hintergrund; Annahme von Claude, der Besitzer kann die Reihenfolge ändern.
- **Staffel 3 – Die Väter (1. Mose 12–50):** ein Kapitel pro Folge, lange Kapitel in 2–3 Teile (z. B. 1. Mose 24 in 3 Teilen, Folge 72–74).
- **Folgen-Nummern:** Teile eines Kapitels zählen als eigene Folgen, jede Folge hat eine eigene Planzeile.
- **Neue Staffeln anlegen:** Die Planzeilen für Staffel 4 werden **vor dem Ende von Staffel 3** angelegt (Kapitel zählen, Teilungsregel anwenden, Credits aus den Bibelwörtern). Die Serie-Aufgabe meldet bei weniger als 6 geplanten Zeilen, dass der Plan verlängert werden muss.
- **Spezialfolgen (fester Termin, Typ «Spezial»):** 1 Weihnachten 24.12.2026 · 2 Karfreitag 26.03. · 3 Ostern 28.03. · 4 Auffahrt 06.05. · 5 Pfingsten 16.05. · 6 Bettag 19.09. · 7 Erntedank 03.10. · 8 Reformationstag 31.10. · 9 Advent 28.11. · 10 Weihnachten II 24.12.2027. Reguläre Folgen (Mi/Sa) überspringen diese Daten.

**Teilungsregel (Besitzer, 21.12.2026):** Eine Folge dauert 8–12 Minuten. Passt ein Kapitel in dieser «gewohnten Art» (ganze Verse, Erklärung, Hook, Gebet) nicht in 12 Minuten, wird es auf **zwei oder mehr Folgen** verteilt, aber die Folgen sind **so lang wie möglich**, damit es insgesamt weniger Teile gibt. Rechnung:
- Bibelwörter des Kapitels zählen (`python3 northloom/bible/bible.py "<Stelle>"`, Wörter zählen).
- **Obergrenze 760 Bibelwörter pro Folge** (≈ 12 Minuten; Messwert: Skript-Wörter insgesamt ≈ 2,6 × Bibelwörter, Sprechtempo ≈ 2,3 Wörter pro Sekunde).
- Mit der Menge-Bibel haben acht Folgen 763 bis 823 Wörter (29, 41, 44, 81, 86, 88, 90, 93): sie bleiben ganz, die Erklärung wird kürzer (Claude, 30.12.2026).
- Teile = aufrunden(Kapitelwörter ÷ 760); gleich lange Teile, Schnitt am Versende (am besten an einem Sinnabschnitt). Titel «<Titel> (Teil 1/2)», Stelle zeigt den Versbereich, `Botschaft` ist bei allen Teilen dieselbe.
- Teil 2 beginnt mit einem Satz «Letztes Mal …» (Rückblick), Teil 1 endet mit «Wie es weitergeht, hörst du in der nächsten Folge».
- Passt das Kapitel in 760 Wörter, bleibt es **eine** Folge. Ist es kurz, wird die Folge mit mehr Erklärung (Sinn, Auslegungen, Hintergrund, Alltagsbeispiele) auf mindestens 8 Minuten gebracht, nicht mit zusätzlichen Versen aus anderen Kapiteln.
- Die Zahl 760 ist eine Schätzung: wird eine fertige Folge länger als 12:30 oder kürzer als 7:30, den Wert hier anpassen und dem Besitzer sagen.

**Planwerte Credits pro Planzeile** (Bis Folge 9. Ab Folge 10 steht in jeder Zeile 10'200, Besitzer 2.1.2027.) (aus den Bibelwörtern **pro Teil**): bis 450 Wörter **5'700**, bis 600 Wörter **7'000**, über 600 Wörter **8'500**; Spezial **6'100**. Durchschnitt Staffel 2: ca. 7'300 pro Folge, Staffel 3: ca. 6'900. Nach jeder Folge den **gemessenen** Wert in die Planzeile schreiben.

---------------------------------------------------------------------------------------------------

## 10. Credits und Kosten

- Konto: ElevenLabs «creator», 121'237 Credits pro Monat, **Erneuerung Do 14.01.2027**. Nichts bezahlen, keine Karten.
- Gemessen: Folge 3 = 5'556 (Sprache 2'896 + 14 × 190), Folge 4 = 5'663 (Sprache 3'003 + 14 × 190). Sprache ≈ **7,5 Credits pro Sekunde** (≈ 450 pro Minute). Bild **190** (voller Preis). Test der neuen Optik: **315** (Bild 190, Stimmprobe 125).
- Rechnung bis zur Erneuerung: `python3 northloom/stand.py <Credits übrig> 2027-01-14`. Stand 23.12.2026 abends: **81'318 übrig**, 10 Folgen für 68'000 geplant, danach rund 13'300. Folge 5 kostete gemessen 4'147.
- Planwerte pro Planzeile: (Bis Folge 9. Ab Folge 10 steht in jeder Zeile 10'200, Besitzer 2.1.2027.) 5'700 / 7'000 / 8'500 je nach Bibelwörtern des Teils (Abschnitt 9). Mittel ca. **7'000 pro Folge**.
- Nach der Erneuerung: 121'237 Credits ≈ **11 Folgen** zu 10'200 (ab Folge 10; vorher 17 zu 7'000). Pro Woche 2 Folgen (Mi/Sa) ≈ 9 Folgen pro Monat ≈ 63'000 Credits plus Spezialfolgen (6'100 pro Stück): es bleibt Platz für Sonntagsvideos auf Wunsch (je rund 7'000). Der Tagesbericht meldet die Zahlen.
- **Tagesbericht** (Aufgabe «Daily credits and performance report», täglich 05:07): meldet **nur** Credits übrig, wie viele Folgen damit möglich sind (Credits ÷ 7'000, abgerundet), wie viele bis zur Erneuerung geplant sind (**Summe der Spalte «Credits»** der Planzeilen mit Status «geplant» und Datum bis zur Erneuerung) und wie viele Folgen danach übrig bleiben würden (negativ: fehlende Credits ÷ 7'000, aufgerundet). Eine Push-Nachricht. Geändert am 21.12.2026 abends, weil die Planzeilen nicht mehr alle gleich viel kosten. Seit 30.12.2026 hängt er zusätzlich die OpenArt-Credits an (`nl.py credits … --openart <Credits laut openart_account_get>`, Folgen animierbar = Credits ÷ 1'350, abgerundet); ist OpenArt nicht erreichbar, steht «OpenArt: nicht erreichbar.» dran.
- Vor allem, was Credits kostet und nicht freigegeben ist: **fragen** (Kosten, Rest, wie viele Videos das noch erlaubt).

---------------------------------------------------------------------------------------------------

## 11. Aufgaben (Scheduled Tasks) und Prompt nach der Freigabe

Alle fünf aktiven Aufgaben mit Text: `northloom/TASKS.md`. Für die Serie wichtig:
| Aufgabe | ID | Stand |
|---|---|---|
| Northloom Serie – Folge Mi+Sa | `trig_018zRiixGXnribNPvy1BfE8y` | **eingeschaltet seit 21.12.2026 abends** (Freigabe), täglich 08:47, neuer Prompt unten, Modell Standardmodell |
| Daily credits and performance report | `trig_01UJyTA4jvrLDbYXJJQ5GKWF` | täglich 05:07, nur Credits (Rechnung seit 21.12. abends: Summe der Plan-Credits, Mittel 7'000 pro Folge; seit 30.12. mit OpenArt) |
| Northloom Desktop-Ablage | – | nicht mehr vorhanden (geprüft 23.12.2026). Ersatz ohne Claude: `northloom/desktop_ablage.ps1` |
| Einmalig: Folge 4 hochladen | `trig_01C6PMdNrcxgQbraCBqLohUV` | **erledigt** Di 22.12.2026 09:15 (Zürich): Folge 4 = `pw7JOc2c7uA` |

Gelöscht am 21.12.2026 (Besitzer: nur die YouTube-Serie bleibt): Producer (Werbevideos), Poster, Montags-Recherche, Erinnerung Meta-App Produkt-Markierung.

**Prompt der Serie-Aufgabe:** steht mit Volltext in `northloom/TASKS.md` Abschnitt 3 (einzige Quelle; der lange Prompt vom 21.12.2026 steht in der Git-Historie).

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
- Serie-Aufgabe **pausiert** bis zur Freigabe der Tests (Freigabe: siehe unten, 21.12. abends).
- Windsor-Prüfung: es gab noch keine Playlist; Windsor kann keine anlegen.

**21.12.2026 (abends, Rückmeldung des Besitzers nach dem ersten Test)**
- **Playlist** vom Besitzer angelegt: «Die Geschichte von Jesus», ID `PLRX3wy7r1Acc`, Folge 1–3 sind drin (geprüft per Windsor `get_data`, `youtube_add_video_to_playlist` meldete «already in playlist», Firecrawl-Abruf der Playlist-Seite). Folge 4 kommt nach dem Upload am 22.12. dazu; Link steht in `youtube.txt` jeder Folge.
- **Ölgemälde: Farbe sanfter einführen** («ein Augenschmaus»): `episode2.py` blendet die Farbe in **zwei Stufen** ein (graue, dann sepiafarbene Untermalung, danach die Farben), Übergang mind. ca. 10 s statt vorher ca. 8 s; Wasserfarben-Stil unverändert. Testclip v2 dem Besitzer geschickt.
- **Farbe als Flecken (zweite Rückmeldung, gleicher Abend):** Besitzer: «die Farbe soll flüssiger eingemischt werden, am besten indem Farbflecken zufällig auftauchen und sich über das ganze Bild verbreiten». `episode2.py`: neue Funktion `patch_arrival()` (Ankunftszeit-Karte: ca. 11 zufällige Startpunkte mit eigener Startzeit und Geschwindigkeit, Rand durch Rauschen verformt, Rang-Abgleich für gleichmässiges Wachstum); die Farbe läuft pro Pixel nach dieser Karte ein, die Untermalung (hell, warm) läuft knapp voraus. Testclip v3 dem Besitzer geschickt.
- **Farbe flüssig statt ruckelnd (dritte Rückmeldung, gleicher Abend):** Besitzer: «die Farbausbreitung soll nicht frame für frame sein, sondern flüssig; nicht mehrere Bilder, sondern eine Animation». Ursache: der Zwischenspeicher-Schlüssel in `Scene.frame()` war `round(c·FPS·2)`, die Farbe änderte sich dadurch nur ca. 6-mal pro Sekunde, 4 von 5 Videobildern waren Kopien des vorherigen (gemessen: 261 von 361 Bildern identisch). Fix: während der Farbeinblendung wird **jedes** Videobild berechnet (`round(t·FPS)` im Schlüssel). Messung danach: im Bereich 16–25,5 s ändert sich jedes Bild, Schrittgrösse gleichmässig (Median 0,5 auf 255); die einzigen Sprünge sind Untertitelwechsel (0,15 s Überblendung) und der Szenenwechsel. Rendern dauert dafür ca. 40 % länger (Testclip 38 s statt 26 s für 37,6 s Video). Gilt auch für den Wasserfarben-Stil (kein Unterschied sichtbar, nur flüssiger).
- **Stimme Hans bestätigt** (Bibelverse).
- **Teilungsregel** statt «Kernverse»: lange Kapitel werden auf 2 oder mehr Folgen verteilt, Folgen so lang wie möglich (Obergrenze 760 Bibelwörter ≈ 12 Min), damit es weniger Teile gibt.
- **Staffeln im Wechsel** chronisch ↔ Jesus (Abschnitt 9): Staffel 2 Lukas (Jesus), Staffel 3 1. Mose 12–50 (chronisch), Staffel 4 Jesus (Johannes), Staffel 5 chronisch usw.
- **Plan neu gerechnet** (`plan_year1.json`, 120 Zeilen): Staffel 2 = 43 Folgen (bis 25.04.2027), Staffel 3 = 53 Folgen (bis 29.08.2027); Credits pro Zeile aus den Bibelwörtern (5'700 / 7'000 / 8'500).
- **Tagesbericht-Prompt** angepasst (Summe der Plan-Credits statt Anzahl × 5'700; Mittel 7'000).
- **Dokumente**: README_NEUE_SESSION.md, TASKS.md, README.md, Backup nachgeführt. PC-Ordner: Computer aus der Cloud nicht erreichbar, siehe Abschnitt 11.
- **Farbe in drei Runden angepasst:** zwei Stufen (v2) → zufällige Farbflecken (v3) → flüssig statt ruckelnd, jedes Videobild berechnet (v4).
- **FREIGABE (Besitzer, 21.12.2026 abends): «das ist nun gut so, Task fortführen wie geplant».** Serie-Aufgabe `trig_018zRiixGXnribNPvy1BfE8y` mit dem kurzen Prompt (Abschnitt 11) eingeschaltet; Folge 5 «Adam und Eva» am Mi 23.12.2026.

**21.12.2026 (spät, Besitzer: Aufgaben in Code umwandeln, Tokens sparen)** – `northloom/nl.py` (Plan, Verse, Skriptprüfung vor dem Bezahlen, Sperre gegen doppelte Generierung, Download, Schnitt, Render, Prüfungen, PR, Upload-Daten, Planstatus), `ABLAUF_KURZ.md`, `desktop_ablage.ps1`; Prompts von Serie und Tagesbericht gekürzt. Test: `python3 northloom/test/test_nl.py` (0 Credits). **Bildqualität (Besitzer nach Vergleichsbild, gleicher Abend):** Standard «medium» (63 Credits), «high» (190) nur für wichtige, detailreiche Szenen wie den Turm von Babel (`"qualitaet":"high"` pro Szene, üblich höchstens 4 pro Folge); Ersatzbilder immer «high». Planwerte der Credits bleiben vorerst, bis Folge 5 gemessen ist.

**24.12.2026 (Besitzer: «integrier das in zukünftigen folgen»)** – Gratis-Bewegung in den Ölbildern ab Folge 6 (0 Credits). `leben.py`: der Agent nennt pro Bild Punkte (`bewegung.json`), der Code schneidet aus (Segment Anything, Depth Anything), prüft, dass sich ausserhalb der erlaubten Flächen nichts bewegt, und rendert Clips, die `episode2.py` in das fertig gemalte Bild einsetzt. Masken liegen in `material/bew*.{json,npz}`, darum bleibt die Bewegung auch nach einem Schnitt im Büro. Wird ein Bild getauscht, gelten seine Masken nicht mehr (Bild bleibt still, bis `leben masken J NN` lief). Schritt 6b in `ABLAUF_KURZ.md`. Test: `python3 northloom/test/test_leben.py`.

**2.1.2027, 01:16 und 01:32 (Besitzer: «Ja, ab Folge 10», «dann bitte so komprimieren das es untet 100mb ist. Zukünftige folgen ab folge 10 demnach so einplanen wie in der probe»)** – Serie ab Folge 10 mit vielen bewegten Ölgemälden wie im Short. Neu: `new_scenes.json` Feld `bilder` und `bewegung` pro Szene, `meta.json` Feld `figuren`, Bilder von ElevenLabs (63 statt 305 Credits, weil die Figur im Text statt als Vorlage steht), Clips mit genauer Länge (5 Credits pro Sekunde), harte Schnitte an Satzanfängen nach den Wortzeiten, Untertitel enden am Bildwechsel, 24 statt 30 Bilder pro Sekunde, kein Angleichen mit `schaerfe.py` (die Kamera fährt mit). Kompression in zwei Durchgängen auf höchstens 95 MB (Windsor und GitHub: 100 MB). Plan-Credits ab Folge 10 und Spezialfolgen 10'200, Grenze pro Folge 11'000 statt 9'000, Schätzung der Stimmen 1 Credit pro Zeichen. Gratis getestet mit Bildern und Clips der Probe; erster echter Lauf ist Folge 10 (C14).

**1.1.2027, 21:20 (Besitzer: «Auf 1'000 erhöhen»)** – Grenze pro Short 1'000 statt 700 ElevenLabs-Credits (OpenArt bleibt 800), dauerhaft, auch für bestellte Shorts. Grund: Preisabfrage am 1.1.2027: Stimmen 1 Credit pro Zeichen, am 31.12.2026 noch 0,5 (Einführungsrabatt weg). `CR_SEK` in `nl.py` (7,5 Credits pro Sekunde) stammt noch aus der Rabattzeit: erst mit der nächsten echten Abbuchung messen, dann anpassen. Ein Folgenbild mit Figuren-Vorlage kostet bei ElevenLabs 305 statt 63 Credits: Figuren lieber im Text beschreiben.

**30.12.2026 (Besitzer, Interview: Sendetage und Übersetzung)** – automatisch nur noch Mi und Sa, Feiertagsfolgen bleiben am Feiertag, Sonntag auf Wunsch nach Interview (`SONNTAG.md`). Folge 9 bis 110 neu datiert (Reihenfolge gleich, letzte am 22.12.2027). Ab Folge 9 **Menge-Bibel 1939** statt Luther 1912: gemeinfrei seit 2010, heutiges Deutsch. Nicht gewählt: Schlachter 1951 (CC BY, kaum moderner), Luther 2017, BasisBibel, Gute Nachricht, NeÜ (geschützt, ganze Kapitel nur mit Erlaubnis). Erklärt wird der Sinn und wie man ihn verschieden versteht, nicht mehr mindestens drei alte Wörter. 1. Mose 31 hat in der deutschen Zählung 54 Verse (Folge 85 angepasst).

**30.12.2026, 17:21 (Besitzer: «Das Passt so perfekt, danke dir, bitte einbauen»)** – Shorts als 2D-Zeichentrick, Pause aufgehoben, ab Folge 9 wieder automatisch. Weg dorthin an «Kain»: Frage zuerst und Antwort zuletzt, Stil Zeichentrick statt Gemälde, Gott ohne eigene Stimme, erst gehetzt und ab Gottes Antwort ruhig, mit Herzschlag. 44,6 s, 542 ElevenLabs- und 594 OpenArt-Credits, keine Wiederholung nötig. Grenzen vom Besitzer: 700 und 800. Technik: `hook.py` schneidet Pausen aus den Aufnahmen, 1,15-faches Tempo bis zur Wende; Figurenblatt als Vorlage hält die Gesichter gleich; höchstens 8 Videos gleichzeitig; harte Schnitte, weil ein überblendetes Gesicht am Himmel wie Gott aussah.

**30.12.2026, 16:35 (Besitzer 30.12.2026, 16:35: «der short ist nicht wie ich es mir forgestellt habe»)** – automatische Shorts pausiert (Schritt 11b). Wunsch: Frage am Anfang, Antwort erst am Schluss, passende Bilder; zuerst nur Skript mit Stimme.

**30.12.2026 (Besitzer: «Darauf achten das man die Bilder erkennt … Ansonsten so einbauen»)** – neue Shorts ab Folge 9 (`nl.py hook`, `northloom/hook.py`, Ablauf `ABLAUF_KURZ.md` «Short»). Befund an den alten: Gemälde nach rund 3 s weg, danach fast leeres Papier; mehr als die Hälfte der Zuschauer geht zwischen Sekunde 4 und 9; schwache erste Sätze. Probe «Kain» 32 s, 315 ElevenLabs- und 50 OpenArt-Credits, Render rund 1 Min, 14 MB.

**29.12.2026 (Besitzer: «einbauen. Videos so animieren wie soeben besprochen», davor «Standart 720p nur bei komplexe szenen 1080p»)** – ab Folge 8. Verse zum Mitlesen (`vers.py`): verblasstes Gemälde, Text in der Mitte, gesprochenes Wort farbig, Stelle darunter; lange Verse auf mehreren Seiten. Während ein Vers läuft, steht die Uhr des gemalten Bildes still, die Länge der Szene bleibt gleich (Kapitel, Schnittplatz, Shorts unverändert). Erklärung: gezeichnet, ausgemalt, dann 10 s Vivix-Clip (`nl.py clips`, Ablauf in `ABLAUF_KURZ.md` «Animation»). `schaerfe.py` überträgt die Feinheiten des Gemäldes auf den Clip, Bild 0 ist genau das Gemälde. Clips liegen bei OpenArt, im Repo nur Adresse und Beleg (`clips_stand.json`), Sperre gegen doppelten Kauf wie bei ElevenLabs. Wird ein Bild ersetzt, gilt sein Clip nicht mehr. Probe mit dem Testvideo-Material (0 Credits): 135 s Video in 3,6 Minuten gebaut, eigener Schnitt mitten im Vers und Short geprüft; Folgen ohne Wortzeiten (bis Folge 7) rendern Bild für Bild wie vorher.

**28.12.2026 (Kontrolle Folge 6, Punkt C6, 0 Credits, Video nicht geändert)** – geprüft am mp4 im Repo, nicht an der YouTube-Fassung.
- **Bild:** alle 15 Bilder bewegen sich. Standbilder aus jedem Bild (halb gemalt und fertig), 16 vergrösserte Ausschnitte (Laub, Wasser, Tiere, Flammen) und die Bild-zu-Bild-Differenz ab Beginn der Farbe: keine Verzerrung, kein Riss am Rand, kein Sprung der Bewegung. Gesichter und feste Dinge stehen still.
- **Schwächen, kein Fehler:** Beim Laub bewegt sich nur das eingezeichnete Vieleck, der Rest des Baums steht (deutlich in Bild 2). Das Flammenschwert in Bild 12 leuchtet nur, die Flammen stehen. Ganz fertig gemalt ist jedes Bild nur 1,7 bis 3,3 s zu sehen, vorher läuft die Bewegung schon in den gemalten Teilen.
- **Technik:** alle 8,3 s (Schlüsselbild des Encoders) frischt die Bildstruktur ganz leicht auf (im Mittel rund 2 von 255 Stufen). Folge 5 zeigt das auch, es kommt also nicht von der Bewegung.
- **Zahlen:** Video 10:38 (638,2 s), 88,9 MB (Grenze 100 MB). Lauf laut Büro-Meldungen 08:48 bis 09:19, rund 31 Minuten, davon Bewegung, Rendern und Schnitt rund 21 Minuten. Die reine Renderzeit der Bewegung ist nicht festgehalten.

---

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
| 21.12. | Ölgemälde-Test v1: Farbe kam zu schnell (ca. 8 s) und zu hart | ein einziger Übergang mit schmaler Front | Zwei Stufen (Untermalung grau → sepia, dann Farbe), Front breiter, Übergang mind. ca. 10 s; Standbilder-Kontrollbogen geprüft |
| 21.12. | **Test v3: Farbausbreitung ruckelte («frame für frame», mehrere Einzelbilder statt Animation)** | Bildzwischenspeicher: Schlüssel `round(c*FPS*2)` ergab nur ca. 6 verschiedene Bilder pro Sekunde, 4 von 5 Videobildern waren identisch (261 von 361) | Schlüssel pro Videobild (`round(t*FPS)`) während der Einblendung; danach jedes Bild verschieden, Schrittgrösse gleichmässig; Rendern ca. 40 % langsamer. **Regel: Animationen immer mit dem fertigen mp4 prüfen (Bild-zu-Bild-Differenz), nicht nur mit Standbildern.** |
| 21.12. | Test v2: Besitzer will die Farbe «flüssiger eingemischt» | Übergang war ein globaler Schleier (Rauschen, ganzes Bild gleichzeitig) | v3: zufällige Farbflecken, die sich ausbreiten (`patch_arrival`). Zwischenstände verworfen: (a) Flecken fertig nach ca. 60 % der Zeit, weil die Ankunftszeiten ungleich verteilt waren → Rang-Abgleich; (b) dunkle graue «Rauch»-Ränder → Untermalung hell und warm; (c) S-Kurve der Zeit liess Anfang und Ende leer wirken → fast lineare Zeit |
| 21.12. | Skizzenlinien zuerst zu unruhig, dann zu leer | Canny-Schwellen und Unschärfe | σ 2,2, Canny 22/70, kleine Linien ab 30 px behalten |
| 21.12. | Untertitel schnitten mitten im Satz | erster Cue-Teiler nach Zeichenzahl | `make_scene.py`: Satz-Einheiten, Schnitt möglichst an Komma/Strichpunkt, kurze Nachbarn zusammenführen |
| 21.12. | Untertitel-Cache brauchte viel Arbeitsspeicher (ca. 6 MB pro Cue) | alle Cues gleichzeitig im Speicher | Cache wird bei mehr als 3 Einträgen geleert |
| 21.12. | Tagesbericht rechnete jede geplante Folge mit 5'700 | Plan hat jetzt Zeilen zu 5'700 / 7'000 / 8'500 | Prompt: Summe der Plan-Credits, Mittel 7'000 pro Folge |
| 21.12. | Erste Regel «lange Kapitel auf Kernverse kürzen» | eigene Annahme von Claude, nicht vom Besitzer | Besitzer: Kapitel teilen, Folgen lang halten. Regel 760 Bibelwörter (Abschnitt 9) |
| 21.12. | Änderung des Desktop-Ablage-Prompts (Anleitung in den PC-Ordner) wurde nicht übernommen | Aufgabe ist an den Computer gebunden, Freigabe nur im Desktop-App-Chat dort | dem Besitzer die Zeile gegeben; Anhänge per `SendUserFile`; Backup-Dokument enthält die Anleitung |
| 21.12. | Frischer Container: `cv2` fehlt trotz `rembg[cpu]`, Rendern wäre erst **nach** der Generierung gescheitert | `rembg` installiert OpenCV nicht mehr zuverlässig mit | `opencv-python-headless scikit-image` zusätzlich installieren; `nl.py skript` prüft es vorher |
| 21.12. | Schriftpfad in `episode2.py` fest auf `/home/claude/short-videos` | Repo kann anderswo liegen | Pfad relativ zur Datei |
| 21.12. | Quelle 1. Mose 2,19: «denn der wie Mensch» | Tippfehler der Datenbasis | `nl.py vers` korrigiert zu «denn wie der Mensch» |
| 23.12. | **YouTube zeigte bei Folge 4 und 5 keine Kapitel** | erstes Kapitel «0:00 Titel» dauerte nur 9 s, YouTube verlangt mindestens 10 s | `nl.py`: erstes Kapitel beginnt bei 0:00 mit der ersten Szene; beide Beschreibungen auf YouTube korrigiert |
| 23.12. | **Link «Nächste Folge» überschrieb die korrigierte Beschreibung von Folge 4** | der Text kam aus dem Repo statt von YouTube | `nl.py link` ändert nur diese Zeile in der Beschreibung, die auf YouTube steht |
| 23.12. | **Winzige Pseudo-Signaturen in 6 von 14 Bildern** (Folge 5) | Bildmodell malt gern eine Signatur in die Ecke | bei der Sichtprüfung auf die Ecken achten, gratis wegretuschieren und neu rendern, nie neu erzeugen |
| 23.12. | **Short zu Folge 5 zeigte Untertitel doppelt** | eingebrannte Untertitel wurden nur an `material/` erkannt | `nl.py short` liest es aus `episode.json` |

---------------------------------------------------------------------------------------------------

## 14. Wichtige Konten, Werkzeuge, Befehle

- **YouTube:** Windsor-Konto `174106`. Werkzeuge: `youtube_upload_video`, `youtube_update_video_thumbnail`, `youtube_add_video_to_playlist`, `youtube_update_video_details`. Daten: `get_data` mit Feld `video`, `video_title`, `playlist_id`.
- **ElevenLabs:** `account_get_usage`, `creative_create_flow`, `creative_generate_speech`, `creative_generate_image`, `creative_get_flow_run_status`.
- **Selbsttest vor und nach jeder Code-Änderung:** `python3 northloom/check.py` (muss «ALLES OK» melden).
- **Backup:** `python3 northloom/make_backup.py`, committen, PC-Kopie (Abschnitt 4.9).
- **Anmeldungen, CAPTCHAs, Passwörter, Zahlungen:** macht nur der Besitzer.
- **Web-Recherche:** standardmässig Firecrawl.
- **Mit dem Besitzer:** Deutsch, Schweizer Schreibweise, kurze Fakten, immer die Credits nennen.
- Videos 1–4: Folge 1 https://www.youtube.com/watch?v=WX4WrHmEqMo · Folge 2 https://www.youtube.com/watch?v=rcVxJDE2Jkk · Folge 3 https://www.youtube.com/watch?v=VfTYAjetaUo · Folge 4 https://www.youtube.com/watch?v=pw7JOc2c7uA (hochgeladen 22.12.2026, erscheint 22.12. 16:00) · Playlist «Die Geschichte von Jesus»: https://www.youtube.com/playlist?list=PLRX3wy7r1Acc (ID `PLRX3wy7r1Acc`).

---------------------------------------------------------------------------------------------------

## 15. Test der neuen Optik (21.12.2026) – Ergebnisse

- Bild (Ölgemälde, Adam und Eva): 190 Credits, 1280×720, Gesichter und Tiere sauber, kein Text. Adam trug nur ein Tuch → Suffix mit «No nudity».
- Stimme «Hans» (Verse 1. Mose 2,18 und 2,22): 125 Credits, 15,8 s, Wortzeiten vorhanden (47 Wörter).
- Renderer: Skizze mit Gesicht und Tieren erkennbar, Ölgemälde blüht danach auf; Untertitel in dunkler Box, gut lesbar; Endkarte mit Shop-Zeile. 37,6 s Video in 26 s gerendert, 4,2 MB.
- Lautstärke Hans −20,6 dB (Mittel), Toni −19,5 dB: passt zusammen.
- Rückmeldung des Besitzers: Stimme Hans in Ordnung; Farbe soll sanfter und langsamer einblenden.
- **Test v2 (sanfte Farbe):** Skizze Strich für Strich → graue Untermalung → sepiafarbene Untermalung → Farben; Übergang mind. 10 s. Kontrollbogen mit Standbildern geprüft, Wasserfarben-Stil unverändert (Regressionsprüfung an Folge 4). `check.py` «ALLES OK».
- **Test v3 (Farbflecken):** Skizze Strich für Strich → erste Farbflecken ca. 1 s nach Beginn der Einblendung (an verschiedenen Stellen), weitere tauchen auf und wachsen zusammen → Bild nach ca. 10 s komplett. Kontrollbogen mit 9 Standbildern und 3 Standbildern aus dem fertigen Video geprüft; Video 37,6 s, 1920×1080, 30 fps, h264 + aac, 4,6 MB, Render 26 s; Wasserfarben-Stil (Folge 4) unverändert. `check.py` «ALLES OK». Beobachtung: helle Bildteile (weisse Kleider) wirken in der Mitte der Einblendung kurz wie «Löcher», das ist normal.
- **Test v4 (flüssig):** gleiche Optik wie v3, aber jedes Videobild einzeln berechnet. Gemessen am fertigen mp4 (Bild-zu-Bild-Differenz): vorher 261 von 361 Bildern identisch, jetzt ändert sich die Farbe in jedem Bild, bis sie fertig ist. Video 37,6 s, 1920×1080, 30 fps, h264 + aac, Render 38 s. `check.py` «ALLES OK».
- **Ergebnis: Besitzer gibt Test v4 frei** («das ist nun gut so, Task fortführen wie geplant», 21.12.2026 abends). Serie-Aufgabe mit neuem Prompt eingeschaltet. Folge 5 ist der erste echte Lauf der ganzen neuen Pipeline (zwei Stimmen, `make_scene.py`, Ölgemälde, Untertitel, Teilung); falls etwas hakt, meldet der Lauf per PushNotification, die Korrektur kommt in Abschnitt 13.
