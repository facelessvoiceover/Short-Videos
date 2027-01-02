# Northloom – Übergabe für eine neue Claude-Session

Stand: **Donnerstag, 24. Dezember 2026, 17:15 (Europe/Zurich)**, Punkt C6 nachgeführt am 28. Dezember 2026, Büro-Umbau am 30. Dezember 2026. Backup: `northloom/BACKUP_GESAMTDOKUMENTATION.md`.

> **An die neue Session:** Der Besitzer sagt nur, was er will. Dieses Dokument ersetzt alle älteren Notizen. Was sich täglich ändert, liest du live (Abschnitt 1).
> Für die YouTube-Serie ist **`northloom/longform/YOUTUBE_AUTOMATION.md` die Hauptanleitung** (geht `SERIES.md` vor), nur mit grep nachschlagen.
> Sprich **Deutsch** (Schweizer Schreibweise «ss», nie «ß»), kurz und direkt («Bring me facts, what to do, how to do. Be direct»).

---

## 0. Worum es geht

1. **Northloom** ist ein christlicher Dropshipping-Shop von **Sandro Dias Bravo** (Wetzikon ZH): https://northloom-ch.com (Shopify, CHF, Deutsch).
2. **YouTube-Serie «Die Geschichte von Jesus»:** jeden **Mittwoch und Samstag 16:00** (plus Spezialfolgen am Feiertag selbst) eine lange Folge, automatisch produziert und hochgeladen. **Sonntag macht der Besitzer** (30.12.2026): Er meldet sich mit einer Bibelstelle, Claude interviewt ihn, erst dann entsteht ein Video (`longform/SONNTAG.md`). Öffentlich heisst es immer nur «Mittwoch und Samstag neue Folgen», Sonntag nie erwähnen.
3. **3D-Büro:** private Claude-Seite «Northloom Büro». Eine Villa, in der Agenten den Stand zeigen und der Besitzer Serie und Shop per Klick steuert. Alle Etappen sind fertig (`buero/README.md`).
4. **Werbung ist eingestellt** (Besitzer, 21.12.2026): nichts wird automatisch gepostet ausser der YouTube-Folge.
5. **Fünf geplante Aufgaben** in Anthropics Cloud (Abschnitt 5), Volltexte in `northloom/TASKS.md`.
6. **Mechanisches macht Code:** `python3 northloom/nl.py --help`. Nie von Hand nachbauen, was `nl.py` kann.

---

## 1. Erste Schritte in jeder neuen Session

1. **Repo:** fehlt es, mit `add_repo` (owner `facelessvoiceover`, repo `Short-Videos`, access `push`) anhängen und klonen. `git checkout main && git pull --ff-only`.
2. **Stand live lesen, soweit der Wunsch ihn braucht:**
   - Credits: `account_get_usage` (`character_limit − character_count`), dem Besitzer immer nennen.
   - Folgen: `python3 northloom/stand.py <Credits übrig> <Erneuerung JJJJ-MM-TT>`.
   - Aufgaben: `list_triggers`, die fünf aus Abschnitt 5 müssen `enabled` sein, letzter Lauf SUCCEEDED. Nie löschen und neu anlegen, sondern `update_trigger`.
   - Shop: Shopify `graphql_query`. YouTube: Windsor `get_data` (Felder `video`, `privacy_status`, `published_at`).
3. **Weg zum Wunsch:** Tabelle in `CLAUDE.md`.
4. **Vor und nach Code-Änderungen:** `python3 northloom/check.py` («ALLES OK») und `node --test buero/*.test.mjs`. Bei Änderungen an `episode2.py`, `leben.py`, `tiere.py` auch `python3 northloom/test/test_leben.py` (1 Minute), an `nl.py` auch `python3 northloom/test/test_nl.py` (über 2 Minuten; die Tests einzeln parallel starten geht schneller). In frischer Session für das Rendern zuerst `pip install --break-system-packages opencv-python-headless scikit-image pillow numpy`.
5. **`nl.py` auf main nur ändern, wenn die Serie nicht läuft** (Start 08:47 Zürich, fertig nach ca. 45 Minuten).
6. **Am Schluss:** Abschnitt 12.

Konnektoren: **ElevenLabs**, **Windsor.ai for Social Media** (nur YouTube), **Shopify**, **Firecrawl** (Web-Recherche), **Claude Code Remote** (Aufgaben, add_repo), **claude-artifacts** (Büro-Seite).

---

## 2. Feste Regeln des Besitzers

**Geld & Sicherheit**
- «Du hast die Erlaubnis für alles, nur **nichts bezahlen**.» Keine Käufe, keine Abos.
- **Bestellungen** (DSers/AliExpress) bestätigt und bezahlt der Besitzer selbst – nie automatisch bestellen.
- Nie Karten-, Bank- oder Passwortdaten eingeben; CAPTCHAs und Anmeldungen macht der Besitzer.
- Freigaben im Chat erfragen.
- Browser: **Claude in Chrome**, nur wenn verbunden, immer `list_connected_browsers` prüfen.

**Credits**
- Freigegeben: die Serie (Folgen laut `plan_year1.json`, ab Folge 10 rund 10'200 ElevenLabs- und 1'300 OpenArt-Credits pro Folge).
- Alles andere, was Credits kostet (Tests, Extra-Videos): **zuerst fragen** – Kosten, Credits danach, wie viele Folgen das noch erlaubt.
- **Budget:** höchstens 11'000 Credits pro Folge (bis 1.1.2027 9'000; angehoben mit dem Ja zu rund 10'200 pro Folge), 10'000 Reserve pro Credits-Monat; darüber stoppt `nl.py skript` vor dem ersten bezahlten Schritt und fragt.
- Nie einen Generierungsaufruf wiederholen (kostet doppelt). `generations_count: 1`.

**Inhalt**
- Bibelverse **wortgetreu aus der Menge-Bibel 1939** ab Folge 9 (Besitzer 30.12.2026; Folgen 1 bis 8 und Spezialfolge 1 Luther 1912, `nl.py luther()`), Text nur aus `northloom/bible/bible.py`, ß → ss. Nie einen Vers erfinden.
- **Folge 9 (1. Mose 6, Sa 2.1.2027) ist englisch** (Test, Besitzer 30.12.2026, ersetzt die deutsche): George erzählt, Toni liest die Verse, Berean Standard Bible. Gefällt sie nicht, kommt sie auf Deutsch mit denselben Bildern. Weg: `ABLAUF_KURZ.md`, «Folge auf Englisch». Alle anderen Folgen bleiben deutsch, bis er anders entscheidet.
- **Wenig Wörter erklären, dafür den Sinn des Verses und die verschiedenen Auslegungen**, fair nebeneinander, ohne zu werten. Die Zuschauer entscheiden selbst (Besitzer 30.12.2026, Regeln in `ABLAUF_KURZ.md`).
- Keine Konfession, keine Streitpolemik, Botschaft des Textes im Zentrum. Wir-Form.
- **Jesus nie mit Gesicht** (von hinten, Silhouette, Licht); Gott nie als Person. Menschen bekleidet, keine Nacktheit.
- **Kein @-Handle in Texten** (führt auf Instagram zu einem fremden Konto).
- Horror-Projekt (ShortFactory) ist beendet und gelöscht: nie Horror machen.

---

## 3. Konten, IDs und Zugänge

| Was | Wert |
|---|---|
| Besitzer | Sandro Dias Bravo, Wetzikon ZH; E-Mail Shop/Konten: facelessvoiceover2026@gmail.com |
| Shopify | Shop «Northloom», Admin-Handle `northloom-ch`, `vmr11i-sr.myshopify.com`, Domain `northloom-ch.com`, CHF |
| YouTube | Kanal @northloom-ch – Windsor-Konto-ID **174106**, telefon-verifiziert (eigene Thumbnails). **Nur 1 Upload pro Tag** über Windsor (Zähler springt um 09:00 Zürich-Zeit zurück) |
| Playlist | «Die Geschichte von Jesus», ID **`PLRX3wy7r1Acc`** (https://www.youtube.com/playlist?list=PLRX3wy7r1Acc) |
| ElevenLabs | Plan «creator», 121'237 Credits/Monat, Erneuerung **Do 14.01.2027**. Erzähler **Toni V. Brant `tmYF5Z1Yc5mCe9XaxNwf`**, Bibelverse **Hans `Ww469mKooWKdMb51iYZD`**, Modell **`eleven_v4`**, Bilder `gpt-image-2.5-sunburst` (Standard medium = 63 Credits, high = 190 nur für detailreiche Szenen) |
| Instagram / Facebook / TikTok | @northloom.ch (Windsor 17841453736579788) · Seite «Northloom Shop» (Windsor 1511398055392948) · @northloom.ch (Windsor `_000P5-sNEGKnCY59VqTSE0RkiQGco2PiT09`) – **in Windsor getrennt, keine automatischen Posts** |
| Meta | Business-Portfolio 1487562320175294, Katalog 2643000889549823, Pixel 1723122095895117 |
| OpenArt | Animation der Serie, Modell `vivix-w1`, 10 s = 50 Credits (720p) oder 100 (1080p). Rest live mit `openart_account_get`. Credits verfallen monatlich. Käufe macht nur der Besitzer |
| Firecrawl | Gratis-Plan, 1'000 Credits/Monat, Erneuerung 11.01.2027 |
| PC-Ordner | `C:\Users\sandr\Desktop\Nortloom Videos` (lange Folgen, Backup, README, YouTube-Anleitung) |

Windsor-Aktionen ändern echte Konten: jede Aktion **genau einmal** aufrufen, nie nach einem Fehler wiederholen.

---

## 4. YouTube-Serie «Die Geschichte von Jesus» (Kurzfassung – Details in `YOUTUBE_AUTOMATION.md`)

**Neue Optik ab Folge 5** (Interview + Freigabe 21.12.2026, Besitzer nach Test v4: «das ist nun gut so, Task fortführen wie geplant»):
- **Ölgemälde-Bilder** (`"style": "oil"` in `episode2.py`): Skizze Strich für Strich, dann **Farbflecken**, die an zufälligen Stellen auftauchen und sich flüssig über das ganze Bild ausbreiten (mind. ca. 10 s, `patch_arrival()`, jedes Videobild berechnet).
- **Bewegung in den Bildern (ab Folge 6, Freigabe Besitzer 24.12.2026, 0 Credits):** sobald das Bild gemalt ist, bewegen sich Wasser, Flammen, Wolken, Sterne, Laub, Lichtstrahlen und Tiere (`longform/leben.py`). Feste Dinge nie, Köpfe nie verbogen, Gesichter von Menschen nie. Fehlt oder misslingt etwas, bleibt das Bild still wie bisher. Seit 29.12.2026 nur noch Ersatz für Szenen ohne Clip.
- **Animation und Verse zum Mitlesen, gilt ab Folge 8 (Besitzer 29.12.2026: «einbauen. Videos so animieren wie soeben besprochen»):** Verse stehen gross in der Mitte auf einem verblassten, stillen, zum Vers passenden Gemälde, das gesprochene Wort leuchtet (`longform/vers.py`, 0 Credits, eigenes Vers-Bild 63 ElevenLabs-Credits). Die Erklärung wird gezeichnet, ausgemalt und danach 10 s mit OpenArt Vivix W1 animiert (`nl.py clips`, `longform/schaerfe.py`). **720p ist Standard, 1080p nur für komplexe Szenen** (höchstens 3), Grenze 1'350 OpenArt-Credits pro Folge. Fehlt OpenArt oder reichen die Credits nicht, läuft die Folge trotzdem, mit Versen zum Mitlesen und Gratis-Bewegung.
- **Viele bewegte Gemälde, gilt ab Folge 10 (Besitzer 2.1.2027: «Ja, ab Folge 10»):** rund zwei Drittel der Erklärung wie im Short, aber als Ölgemälde: rund 38 Bilder pro Folge (ElevenLabs), pro Satzgruppe eines, sofort bewegt (OpenArt Vivix 720p, 5–15 s), Kamerafahrt, harte Schnitte, 24 Bilder pro Sekunde; der Rest wird gezeichnet und ausgemalt, Verse bleiben ruhig. Folge 9 und älter bleiben unverändert. Regeln: `longform/ABLAUF_KURZ.md`, «Viele bewegte Gemälde».
- **Videos immer unter 100 MB (Besitzer 2.1.2027: «bitte so komprimieren das es untet 100mb ist»):** GitHub **und** der YouTube-Upload über Windsor nehmen höchstens 100 MB. `nl.py bauen` komprimiert selbst (`auf_groesse`, zwei Durchgänge, Ziel 95 MB). Eine andere Ablage löst das nicht.
- **Entscheid Besitzer 29.12.2026: Die Serie bleibt bei Ölgemälden.** 3D-Szenen aus Blender für die Erzählung wurden als Probe gebaut (Folge 7, 7,5 s 3D, 0 Credits, 64 Minuten Rechenzeit in 720p) und nicht übernommen. Nicht erneut vorschlagen.
- **Zwei Stimmen:** Toni (Erzähler), Hans (nur wörtliche Bibelverse in « »).
  **Entscheid Besitzer 28.12.2026: Die Serie bleibt bei Toni und Hans (ElevenLabs).** Gratis-Stimmen (VoxCPM2, VoiceStudio) getestet und abgelehnt: roboterhaft, verzerrt. Nicht erneut vorschlagen. Toni und Hans nie nachbauen (Stimmen echter Sprecher). `eleven_v4`, `eleven_multilingual_v2` und `eleven_flash_v2_5` kosten gleich viel.
- **Ganze Untertitel** (Wortzeiten gratis von ElevenLabs, `make_scene.py`).
- **Aufbau:** Titelkarte 9 s → Hook → Rückblick → Abschnitte (Verse wörtlich, dann Erklärung: Sinn des Verses, Auslegungen nebeneinander, Hintergrund, Alltagsbeispiel) → drei Dinge zum Mitnehmen → Gebet + Segen → Endkarte 9 s mit «Northloom · northloom-ch.com».
- **Länge 8–12 Min**, ein Kapitel pro Folge. Zu lange Kapitel (> 760 Bibelwörter, bis ca. 825 bleiben sie ganz) werden auf 2 oder mehr Folgen geteilt, Folgen so lang wie möglich («… (Teil 1/2)»).
- **Titel muss lesbar sein:** Vorschau `python3 northloom/longform/episode2.py episode.json 4,6,8` ist Pflicht; Thumbnail mit `make_thumb.py`.
- **Unabhängige Prüfung** durch einen zweiten Agenten vor jedem Upload.
- Upload privat mit `publish_at` 16:00, Thumbnail setzen, **in die Playlist** aufnehmen, vorherige Folge um «Nächste Folge: <Link>» ergänzen.
- Folge 1–4 bleiben im alten Aquarell-Stil (Ersatz wäre ein neuer Upload mit neuer Adresse).

**Staffeln im Wechsel chronologisch ↔ Jesus:**
| Staffel | Inhalt | Folgen | Zeitraum |
|---|---|---|---|
| 1 | Urgeschichte, 1. Mose 1–11 | 1–14 | bis Mi 20.01.2027 |
| 2 | **Jesus: Lukasevangelium** | 15–57 | Sa 23.01. – Sa 19.06.2027 |
| 3 | 1. Mose 12–50 («Die Väter») | 58–110 | Mi 23.06. – Mi 22.12.2027 |
| 4 / 5 / 6 | Vorschläge: Johannes / 2. Mose / Matthäus | noch nicht geplant | vor Ende Staffel 3 planen |

Spezialfolgen: Weihnachten 24.12.2026, Karfreitag 26.03., Ostern 28.03., Auffahrt 06.05., Pfingsten 16.05., Bettag 19.09., Erntedank 03.10., Reformationstag 31.10., Advent 28.11., Weihnachten 24.12.2027.

**Stand der Folgen:** `python3 northloom/stand.py` (liest `plan_year1.json`, dort trägt die Serie jede Folge selbst ein). Am 23.12.2026 waren Folge 1 bis 5 öffentlich.

**Shorts als 2D-Zeichentrick** (Besitzer 30.12.2026, 17:21, am Muster «Kain»: «Das Passt so perfekt, danke dir, bitte einbauen»), ab Folge 9 automatisch nach jeder Folge, Folge 7 (Kain) liegt im Büro:
- Ziel ist das Abo. Beginnt mit einer Frage, die Antwort kommt erst im letzten Satz. Rund 45 s, 12 bis 14 Szenen.
- Zuerst gehetzt (schnelle Schnitte, Herzschlag wird schneller), ab Gottes Antwort still, langsam und ruhig.
- Animationsfilm, keine bewegten Gemälde. Zu jedem Satz ein eigenes Bild, das Motiv sofort erkennbar. Alles über OpenArt: Figurenblatt, Bilder (GPT Image 2.5 Sunburst), Clips (Vivix W1, 720p).
- Toni erzählt, Hans liest die Verse, Figuren haben eigene Stimmen, **Gott nie**. Mutig, aber genau nach dem Bibeltext.
- Schluss: «Abonnieren für mehr» nur im Bild, Schleife ohne Naht. Der Besitzer lädt selbst hoch.
- Freigegeben pro Short samt Wiederholungen: höchstens 1'000 ElevenLabs- und 800 OpenArt-Credits (Besitzer 1.1.2027, vorher 700; Kain: 542 und 594 noch mit 50 % Stimmen-Rabatt). Bei 9 im Monat rund 8'000 und 5'400, die Serie wird dafür nicht kürzer. Unter der Reserve gibt es keinen Short.
- Code `northloom/hook.py`, Ablauf `ABLAUF_KURZ.md` «Short». Messen: Anteil der Zuschauer, die nicht wegwischen (Weihnachts-Short alt: 83 von 527 = 16 %).
- Abgelehnt am selben Tag: «überraschender erster Satz» mit bewegtem Gemälde und Bildern der Folge.

**Knopf «Neuer Short»** (bis 1.1.2027 «Neuer Zeichentrick-Short»; Büro, Shorts-Macher; Besitzer 31.12.2026: «einbauen, aber auf englisch», Sprachwahl mit Englisch voreingestellt):
- Folge wählen, Englisch oder Deutsch, Frage schreiben oder von Claude vorschlagen lassen, Kosten bestätigen. Startet die Aufgabe «Northloom Serie» mit «SHORT J1F03-en» (`ABLAUF_KURZ.md` «Bestellter Short»). Rund 700 bis 1'000 ElevenLabs- und 600 OpenArt-Credits, höchstens 1'000 und 800 pro Short, freigegeben nur durch den Klick.
- Eigene Kennung und eigener Ordner (`J1F03/en/`, `J1F03/de/`), der bisherige Short bleibt. Ein Short pro Folge und Sprache. Englisch nur 1. Mose (BSB). Folge 7 deutsch und alle ab Folge 9 in ihrer Sprache macht die Serie selbst. Englische Shorts bekommen englische YouTube-Texte mit Hinweis, wenn die Folge deutsch ist. Noch nicht: Cutter für diese Shorts.
- **Zwei Stile zur Wahl** (Besitzer 2.1.2027): «Zeichentrick wie bei Kain» oder «Neu: flache Figuren» (sein Urteil zum Test «Jona»: «erster test ist besser», die Knetfiguren sind abgelehnt). Flache Figuren: alles aus Code, **0 OpenArt**, rund 600 bis 1'000 ElevenLabs für die Stimmen, gleiche Sprecher, Sprache wählbar, geht auch bei Folgen, deren Zeichentrick-Short die Serie macht. Kennung `J1F03-en-papier`. Code `northloom/papier.py`, Anleitung `northloom/papier/README.md`. Vorerst nur auf Klick: der automatische Short nach jeder Folge bleibt Zeichentrick.

**Alte Shorts** (0 Credits, `nl.py short`): Nr. 1 bis 5 liegen fertig im Büro, der Besitzer lädt sie hoch. An Tagen ohne Folge, ab 09:00: Short 1 am 25.12., 2 am 28.12., 3 am 29.12., 4 am 31.12., 5 am 1.1.2027.

---

## 5. Die geplanten Aufgaben (Volltext in `TASKS.md`)

| Name | ID | Wann | Stand 23.12.2026 |
|---|---|---|---|
| Northloom Serie – Folge Mi+Sa | trig_018zRiixGXnribNPvy1BfE8y | täglich 08:47, sonst still | läuft; Folge 5 war der erste ganze Lauf der neuen Pipeline |
| Daily credits and performance report | trig_01UJyTA4jvrLDbYXJJQ5GKWF | täglich 05:07 | läuft, Push mit ElevenLabs- und OpenArt-Credits (OpenArt seit 30.12.2026) |
| Northloom Abendmeldung | trig_01PbevWU2dkkK9giqjGAJdtK | täglich 18:08 | erster Lauf 23.12. ohne Fehler |
| Northloom Büro-Ausführer | trig_01YKcKsjKWCNetZgyAiTh8Vv | nur per Klick im Büro | Probe 23.12. bestanden |
| Northloom Shop-Auftrag | trig_01Epxbnm7AdqbnX6z2SLfbyi | nur per Klick im Büro | benutzt am 23.12. |

Die zwei Klick-Aufgaben haben einen Platzhalter-Termin am 1. Dezember. Das ist gewollt. Nicht mehr vorhanden und nicht neu anlegen: Producer, Poster, Montags-Recherche, Desktop-Ablage.
Die Serie nie zum Testen starten (kostet Credits). Verbindungen einer Aufgabe trägt der Besitzer in ihren Einstellungen ein.

---

## 6. 3D-Büro

- **Seite finden:** `list_artifacts`, Titel «Northloom Büro» (gehört dem Besitzer, privat). **Adresse und Kennung nie ins Repo schreiben.**
- **Quelle:** `buero/` auf main. Am 29.12.2026 waren Seite und Repo gleich.
- **Aktualisieren:** zuerst `get_artifact` (aktuelle Version), dann `publish_files` mit dieser Version als `base_version`, nur die geänderten Dateien. Dem Besitzer gegenüber «aktualisiert» sagen, nie «veröffentlicht».
- **Regeln des Besitzers:** «Benutze für alles aber lediglich Codierungen. Keine Credits.» three.js liegt in `buero/vendor/`, keine weiteren Bibliotheken, nichts von fremden Servern laden.
- **Doppelte Regeln** (Plan, Schnitt, Budget) stehen in JavaScript und Python, `buero/*_beispiele.json` prüfen beide. Immer beide Seiten ändern.
- **Datenfluss:** Klick → Datenbank der Seite → Aufgabe Büro-Ausführer → `nl.py plan` → Repo → Rückmeldung. Preise und Texte im Shop und Termine auf YouTube ändert die Seite direkt, nach Klick und mit Sperre gegen Doppeltes.
- **Entscheide des Besitzers vom 28.12.2026:** Geplante Aufgaben nur im Uhrenzimmer. Vier Zimmer bleiben leer für spätere Agenten, noch keine einplanen. Beim Agenten sieht man laufende Aufträge mit Schritten. Rundgang zu Fuss (W A S D, Maus, Daumen). Im Salon höchstens drei Gemälde, täglich andere. Kapelle frei gestaltet: Glasfenster, Kerzen, Glocke, Wort des Tages. Technik: `buero/README.md`, letzte Punkte.
- **Zweite Runde vom 28.12.2026:** Reden im Rundgang an Ort und Stelle. Alles hat eine Hitbox, Springen geht. Grösseres Anwesen mit Golf, Basketball und Boccia zum Selberspielen. Laufende Aufträge zeigen Jetzt, Weil und Als Nächstes; Serie, Büro-Ausführer und Shop-Auftrag schreiben dafür `warum` und `naechstes`. Charakter-Sheets aus ElevenLabs waren die einzige Ausnahme von «Keine Credits» (Rahmen 3000, verbraucht 2220). Ab jetzt gilt wieder: vorher fragen.
- **Dritte Runde vom 29.12.2026:** Figuren möglichst identisch mit den Charakter-Sheets, nicht vereinfacht. Umgesetzt mit eigenem Code aus den vorhandenen Sheets, 0 Credits: `buero/blatt.js`, Dateien in `buero/figuren/`, neu bauen mit `buero/figuren/bauen/bauen.sh` (siehe `buero/README.md`). Beim Aktualisieren der Seite gehören die Dateien in `buero/figuren/` dazu, der Unterordner `bauen` nicht.
- **Vierte Runde vom 29.12.2026:** Alle zwölf Figuren selbst in 3D gebaut (Kopf, Haar, Brillen, Kopfhörer, Kleider, Schuhe als eigene Form, Farben aus den Sheets), nach dem Okay des Besitzers zur Probe Planer. 0 Credits, eigener Code in `buero/figuren/bauen/`. Bekannt noch nicht wie das Sheet: Haare und Kragen von der Seite, Übergang Weste zu Ärmel, Schritt sitzt etwas tief.
- **Figuren in Blender, 29.12.2026** («vorschlag ausführen, bei den anderen ebenfalls gleiche Mühe geben»): Alle zwölf nahen Figuren in Blender neu gebaut, Haare aus einzelnen Strähnen, 0 Credits. Blender läuft gratis in der Cloud (`bpy` über PyPI). Code `buero/figuren/bauen/`, Technik `buero/README.md`. Neu auf der Seite nötig: `<id>_haar.bin`, `<id>_nah_r.webp`, `haar.webp`. Bekannt offen: Schnürung der Stiefel (community), Gürtel hinten (ich), Bund der Jeans (shorts).
- **Gesichter, 29.12.2026** («zu eckig, zu viele Kanten»): Grundkopf aller zwölf Figuren gerundet, Hals schmaler, Ohren und Haaransatz weicher, 0 Credits. Code `buero/figuren/bauen/grundkopf.py`.
- **Cartoon-Figuren, 29.12.2026, gilt jetzt** («so simpel wie möglich, runde Köpfe, ovale Körper, Cartoonish, simpel und lustig, jedoch behalte die Bewegungen»): Alle zwölf Figuren neu als einfache Cartoon-Figuren, reiner Code in `buero/koerper.js`, 0 Credits. Die Runden oben zu Sheets, 3D und Blender sind damit überholt, `buero/blatt.js` und `buero/figuren/` gibt es nicht mehr. Nicht mehr realistisch bauen. Technik: `buero/README.md`.
- **Tempo, 29.12.2026** («Ladezeit zu lange, Kamerabewegung stockt, flüssig auch auf dem Handy, nichts entfernen oder umgestalten»): Nur optimiert, 0 Credits. Bibliothek 2,1 auf 0,7 MB, Grafikprogramme entstehen gleichzeitig statt nacheinander, Eckpunkte halbiert, von weitem ein Drittel weniger Dreiecke und halb so viele Zeichenaufrufe, kein Neubau der Programme mehr beim Herunterstufen. Aussehen mit Bildern vorher und nachher verglichen. Auf keinem echten Handy geprüft. Technik: `buero/README.md`, Test `buero/tempo.test.mjs`.
- **Bewegung, 29.12.2026** (Rückfrage des Besitzers «sollten sie sich so bewegen?»): Beim Gehen ist das Standbein gestreckt, die Arme pendeln locker um die Schulter, Tempo 1.22 m/s. Wer die Richtung wechselt, dreht sich zuerst. Geprüft in `buero/figuren.test.mjs`, Code in `gangfuss` und `pose` (`buero/figuren.js`).
- **Echte Vorbilder, 29.12.2026** (Auftrag: «Überprüfe die Vila, nimm aus dem Internet echte referenzen und passe sie so an»): Villa mit Fotos der Villa Gamberaia (Florenz) und eines mediterranen Landhauses in Texas verglichen und angepasst: Himmel, Landschaft, Laub, Ockerputz, Terrakotta, Sandstein, Laternen, dunkles Fensterglas, Nachtlicht, Perserteppiche, Eichenparkett, Balken, Küche. 0 Credits, alles gerechnet, die Fotos liegen nicht im Repo. Technik: `buero/README.md`, Punkt «Echte Vorbilder». Offen: Möbelstoffe, mehr Möbel in grossen Zimmern, Rasenhalme aus der Nähe.
- **Umbau vom 30.12.2026** (Auftrag des Besitzers, 0 Credits): Credits, geplante Folgen und «Letzte Aufträge» aus der Übersicht entfernt. Küche, Salon und freie Zimmer sind Räume ohne Knopf. Studio mit Ablage aller Bilder, Clips und Stimmen. **Eigener Editor im Cutter** für fertige Folgen und Shorts. Publisher zeigt Unveröffentlichtes, nächste Veröffentlichung und nächsten freien Upload. Buchhalter mit OpenArt, ohne YouTube-Zahlen. Autor: Ideen nur für ungeplante Videos, **sie warten auf ein Sonntagsvideo mit Interview**, dazu Skripte zum Lesen. Analyst: alle Folgen und Shorts im Überblick, Tipps mit **Vorschau und echtem Test**. Shorts: an den Cutter senden, herunterladen. Planer, Community und Shop-Betreuer: «perfekt», nicht ändern. Technik: `buero/README.md`.
- Neue Fassung = neues YouTube-Video (eigener Link, 0 Aufrufe), weil YouTube kein Video austauscht.
- «Wartende Folge» szenenweise schneiden geht ab Folge 6 (Material in `<J>/material/`), der neue Editor bei jedem fertigen Video.

---

## 7. Credits

- ElevenLabs «creator», 121'237 pro Monat, Erneuerung **Do 14.01.2027**. Immer live lesen.
- Stand 29.12.2026: **63'381 übrig** (2220 gingen am 28.12. in die Charakter-Sheets des Büros).
- Stand 23.12.2026 abends: **81'318 übrig**, bis zur Erneuerung 10 Folgen für 68'000 geplant, danach rund 13'300. Reserve also klein: nichts anderes ausgeben.
- Gemessen: Folge 3 = 5'556, Folge 4 = 5'663, Folge 5 = 4'147. Sprache ≈ 7,5 Credits pro Sekunde (mit Rabatt, seit 1.1.2027 laut Preisabfrage 1 Credit pro Zeichen).
- Ab Folge 10: 9 Folgen und 9 Shorts pro Monat brauchen rund 99'900 ElevenLabs- und 17'300 OpenArt-Credits (geschätzt). Geplant rund 9 Folgen plus Spezialfolgen, dazu Platz für Sonntagsvideos auf Wunsch.
- OpenArt «Pro», 24'000 pro Monat (Animation höchstens 1'350 pro Folge, Short höchstens 800): Stand 30.12.2026, 17:21 **22'656 Credits**. Immer live lesen (`openart_account_get`); der Tagesbericht nennt sie mit `nl.py credits … --openart <Credits>`.

---

## 8. Repo-Aufbau (`facelessvoiceover/Short-Videos`, öffentlich, nur `main`)

```
README.md                         Kurzüberblick (von Graphify indexiert)
CLAUDE.md                         Anweisungen für jede Claude-Session
buero/                            3D-Büro (README.md dort, Quelle der privaten Seite)
docs/superpowers/                 Konzepte und Pläne des Büros
northloom/
  README_NEUE_SESSION.md          dieses Dokument  ← zuerst lesen
  BACKUP_GESAMTDOKUMENTATION.md   Gesamt-Backup (make_backup.py)
  TASKS.md                        Volltexte der Aufgaben (aktive + Archiv)
  stand.py                        Stand der Folgen auf einen Blick
  nl.py                           Werkzeug für alles Mechanische der Serie (test/test_nl.py)
  desktop_ablage.ps1              PC-Ablage ohne Claude (Windows-Aufgabenplanung)
  check.py / make_backup.py       Gratis-Selbsttest / Backup bauen
  bible/bible.py                  Menge-Bibel 1939 nachschlagen (--luther: Lutherbibel 1912, --bsb: Berean Standard Bible, erst 1. Mose)
  fonts/                          Schriften
  longform/
    YOUTUBE_AUTOMATION.md         HAUPTANLEITUNG Serie  ← verbindlich
    SERIES.md                     ältere Regeln (Archiv Folge 1–4)
    plan_year1.json               Folgenplan (Folge, Datum, Tag, Typ, Titel, Stelle, Botschaft, Credits, Status)
    ABLAUF_KURZ.md                Tageslauf der Serie (Kurzfassung für nl.py)
    SONNTAG.md                    Video auf Wunsch: Interview, dann Produktion
    episode2.py                   Renderer (Aquarell oder "style": "oil", Untertitel, Titel-/Endkarte)
    leben.py                      Bewegung im Ölbild: Punkte -> Masken -> Prüfung -> Clips (0 Credits)
    bewegung.py / tiere.py        Bausteine dazu (Wasser, Licht / Tiere), Herleitung in bewegung_test/
    make_scene.py                 Sprachteile verbinden + Untertitel + Wortzeiten
    vers.py                       Vers gross zum Mitlesen auf verblasstem Gemälde
    schaerfe.py                   OpenArt-Clip an das Gemälde angleichen, 24 -> 30 Bilder/s
    dl.py                         ElevenLabs-Ergebnisse herunterladen
    make_thumb.py                 Thumbnail mit grossem Titel
    J1F01 … /                      fertige Folgen (mp4, thumb.jpg, youtube.txt, episode.json, new_scenes.json)
  ARCHIV (Werbung, eingestellt 21.12.2026): PRODUCER.md, render_ad.py, plan.csv, QUEUE.md, posts/, media/,
    longform/TEASERS.md, longform/make_post.py, research/, assets/ (reel_cover, seed_v, branding, shop)
```

Repo-Änderungen: **kurzer Branch → Pull Request per `gh api` (REST) → sofort mergen**. `gh pr create`/GraphQL blockiert, **Branch löschen blockiert**. Nie die Historie umschreiben (Video-Links hängen an Commit-SHAs). Video-URL für Windsor: `https://raw.githubusercontent.com/facelessvoiceover/Short-Videos/<Merge-SHA>/northloom/longform/J1F<NN>/J1F<NN>.mp4` (max. 100 MB).

---

## 9. Shop (Shopify)

**Stand 23.12.2026, abends (vor Änderungen immer live prüfen):**
- **40 aktive Produkte**, 72 archiviert. 25 davon kamen am 23.12. um 13:15 dazu.
- **Live-Theme:** «Northloom Licht im Fenster (Entwurf)», `gid://shopify/OnlineStoreTheme/204024250752` (der Name täuscht, es ist live). Dunkler Start mit Psalm 119,105, danach hell. Frühere Themes liegen unveröffentlicht im Shop («northloom-theme», «Northloom ohne Jesus-Bilder (Entwurf)»).
- **Menü:** Bestseller, Schmuck, Bibelstudium, Gebet & Anbetung, Wohnen & Deko, Geschenke. Die Kollektionen «Kleidung» und «Weihnachten & Krippen» haben keine aktiven Produkte und sind nicht im Menü, aber per Link noch erreichbar.

**Regeln des Besitzers:**
- Keine Bilder von Jesus, ausser am Kreuz. Kein 2D-Kreuz. Nur Produkte, die auf Deutsch bestellbar sind (23.12.2026).
- Voller Zugriff ist erlaubt, nur bei Bezahlung fragen. Bestellungen bestätigt und bezahlt der Besitzer.
- Design nur in einer unveröffentlichten Theme-Kopie ändern; live erst nach seinem Ja. Produkte archivieren statt löschen.
- Preisregel: Einkaufspreis + 5 bis 10 CHF, gerundet auf .90. Nie Kundendaten lesen oder speichern.

**Technik:** Lieferanten über **DSers/AliExpress**, Link je Produkt im Metafeld `custom.supplier_url` (fehlt bei «Maria-Figur minimalistisch» und «Kreuz-Halskette silberfarben»). Claude hat keinen Zugang zu DSers. Versand gratis ab CHF 49, sonst CHF 5.90, nur Schweiz, 7–15 Werktage. Bewertungen Judge.me. Datenschutzerklärung von Hand gepflegt. Änderungen über GraphQL (`productUpdate`, `productVariantsBulkUpdate`).

---

## 10. Offene Punkte (23.12.2026)

**Besitzer**
| # | Was | Wie / wo |
|---|---|---|
| A1 | **DSers:** Lieferant bei allen 40 Produkten prüfen, Lagerabgleich einschalten | DSers → My Products / Einstellungen. Der Bestand wurde laut Prüfung vom 23.12. seit dem Import am 14.12. nie durch DSers geändert |
| A2 | Drei neue Produkte ansehen (Regel «kein Jesus ausser am Kreuz, kein 2D-Kreuz») | «Jesus trägt das Kreuz – Figur 12 cm», «Standkreuz mit Jesus aus Holz», «Wandkreuz Dornenkrone, flach bedruckt» |
| A3 | Testkauf am Handy bis zur Kasse (nach dem neuen Design nicht getestet) | northloom-ch.com |
| A4 | **TWINT** aktivieren; Kollektionen «Kleidung» und «Weihnachten & Krippen» ausblenden | Shopify-Admin |
| A5 | Shorts ansehen und hochladen (Termine Abschnitt 4) | Büro, Zimmer Shorts-Macher |
| A6 | Chat im Büro mit einem Agenten testen (mit echtem Claude noch nie getestet) | Büro |
| A7 | PC-Kopie der Folgen, falls gewünscht: `desktop_ablage.ps1` einmal mit `-Einrichten` starten | PowerShell am PC |
| A8 | Alte GitHub-Branches löschen; eigene Shop-E-Mail (kostet evtl. Geld) | freiwillig |

**Claude**
| # | Was | Frist |
|---|---|---|
| C1 | Nach jeder veröffentlichten Folge das Büro nachführen (Abschnitt 12, Punkt 3) | laufend |
| C6 | **Erledigt 28.12.2026:** Folge 6 kontrolliert (erste Folge mit Bewegung). Alle 15 Bilder ohne Verzerrung, Riss oder Sprung, mp4 89 MB, Video 10:38, Lauf rund 31 Minuten. Befund: `longform/YOUTUBE_AUTOMATION.md`, Abschnitt 12, Eintrag 28.12.2026 | erledigt |
| C2 | Prüfen, ob die Folge vom 9.1. (Folge 11) nach dem Ende der Windsor-Testphase hochgeladen wurde | 9.1.2027 |
| C3 | Credits beobachten, nichts Zusätzliches ausgeben | bis 14.01.2027 |
| C7 | **Geschlossen (Besitzer, 29.12.2026):** neue Art der Folgen (Vers auf verblasstem, passendem Gemälde mit Überschrift; Erklärung gezeichnet, ausgemalt, an der Kernstelle animiert). Probe Folge 7 als «perfekt» abgenommen, am 29.12.2026 um 23:38 **eingebaut** (Abschnitt 4, «Animation und Verse zum Mitlesen») | erledigt |
| C8 | Animation: OpenArt ist in der Aufgabe «Northloom Serie» eingetragen (Besitzer, 29.12.2026). Noch zu tun: die erste Folge mit Clips ansehen: Bildqualität, Dateigrösse (Grenze 100 MB), Laufzeit | offen |
| C9 | Speicher der Büro-Seite: 315 von 1074 MB am 30.12.2026, rund 75 MB pro Folge. Räumt sich ab 700 MB selbst auf (Entscheid des Besitzers 30.12.2026, `ABLAUF_KURZ.md` 11d, `nl.py speicher`). Offen: prüfen, ob das erste echte Aufräumen geklappt hat | nach der ersten Folge über 700 MB, ungefähr 20. Januar 2027 |
| C10 | Editor im Cutter und «Neue Fassung» mit einem echten Auftrag noch nicht erprobt (nur nachgestellt). Beim ersten Klick des Besitzers Ergebnis prüfen. Analyst-Test: Eintrag klappt (30.12.2026) | offen |
| C11 | Folge 9 (2.1.2027) testet alle Analyst-Tipps zusammen, 3 für die Folge, 2 für den Short (Wunsch des Besitzers 30.12.2026: mehrere Tipps pro Folge erlaubt). Prüfen, ob Skript und Short sie umsetzen. Das Urteil gilt nur für das ganze Paket | nach Folge 9 |
| C12 | Knopf «Neuer Zeichentrick-Short» (31.12.2026) mit einem echten Auftrag noch nicht erprobt (nur nachgestellt, 0 Credits). Beim ersten Klick des Besitzers Lauf und Meldungen prüfen | offen |
| C13 | Stimmen kosten laut Preisabfrage vom 1.1.2027 doppelt (1 statt 0,5 Credits pro Zeichen). Beim nächsten Short oder der nächsten Folge die echte Abbuchung messen, dann `CR_SEK` (`nl.py`, heute 7,5, nur noch für Shorts), `CR_ZEICHEN` (1,0, Folgen) und die Zahlen in Abschnitt 7 anpassen: eine Folge kostet dann rund 8'300 statt 5'050 | offen |
| C14 | Folge 10 (Mi 6.1.2027): erster echter Lauf mit vielen bewegten Gemälden. Ansehen: Figuren gleich, Schnitte am Satzanfang, Dateigrösse, Laufzeit, echte Kosten gegen 10'200 und 1'300 | nach Folge 10 |
| C4 | Staffel 4 planen (Vorschlag Johannes) | vor Ende Staffel 3 (Dez. 2027) |
| C5 | Repo-Speicher: **vertagt** (Besitzer, 28.12.2026), nichts umbauen. Gemessen 748 MB, rund 110 MB pro Folge. GitHub empfiehlt unter 1 GB, dringend unter 5 GB (keine Sperre). Releases kann Claude in der Cloud nicht erstellen (403); Ausweg wäre ein zweites öffentliches Repo nur für Videos | wieder ansehen bei rund 5 GB (geschätzt Ende März 2027) |

---

## 11. Stolperfallen (gelernt)

- **Windsor YouTube: 1 Upload pro Tag** (Zähler 09:00 Zürich). Nie umgehen; zweite Folge am nächsten Tag hochladen.
- **Windsor bleibt kostenlos** (Entscheid 23.12.2026, kein Abo): nach der Testphase (Ende um den 8.1.2027) nur 1 Datenquelle und 1 Konto = YouTube. Nie Instagram, Facebook oder TikTok wieder verbinden. Erster Prüfpunkt: Folge 11 am 9.1.2027. Details: `longform/YOUTUBE_AUTOMATION.md`, Upload-Abschnitt Punkt 6.
- **ElevenLabs:** nie eine Generierung wiederholen; «concurrency limit, retrying» ist normal. `creative_get_flow_run_status` max. 20 Session-IDs pro Aufruf.
- **Animationen immer am fertigen mp4 prüfen** (Bild-zu-Bild-Differenz), nicht nur an Standbildern (Ruckel-Fehler v3).
- **`leben.py` startet parallele Teile immer mit `spawn`**: mit `fork` blieben sie hängen, sobald die KI-Modelle geladen waren (24.12.2026).
- **Titelkarte**: Vorschau 4/6/8 s ist Pflicht (Folge 1 + 2 waren kaum lesbar).
- **Bild-Prompt** immer mit «modestly dressed … No nudity»; Jesus nie mit Gesicht.
- **bible.py-Zählung** bei Psalmen/Jesaja prüfen; Tippfehler der Quelle «uns blies» → «und blies», «um um» → «um»; ß → ss.
- **check.py** braucht in frischer Session `rembg[cpu]`.
- Geplante Läufe können mit USAGE_LIMIT_REACHED scheitern (Nutzungsgrenze des Kontos) – dem Besitzer melden.
- Windsor-Felder immer zuerst mit `get_fields` prüfen (YouTube-Feld heisst `video`).
- **Einmal-Erinnerungen** (`send_later`) feuern in die Session, die sie angelegt hat.
- **Repo-Schreiben** nur per PR (REST); Branch-Löschen blockiert; nie Historie umschreiben.

---

## 12. Dokumente pflegen und Backup (Regel des Besitzers)

Bei **jeder** Änderung am Ablauf oder jeder Optimierung:
1. **Online:** betroffene Dateien anpassen (`README_NEUE_SESSION.md`, `longform/YOUTUBE_AUTOMATION.md`, `TASKS.md`, `README.md`) und per PR mergen. Geänderte Aufgaben-Texte immer auch in `TASKS.md`.
2. **Backup:** `python3 northloom/make_backup.py`, mit committen.
3. **3D-Büro:** nach jeder veröffentlichten Folge und jeder Planänderung `python3 buero/galerie.py` und `python3 buero/folgen.py`, committen, geänderte Dateien auf die Seite laden (Abschnitt 6).
4. **PC-Ordner** `C:\Users\sandr\Desktop\Nortloom Videos`: «Northloom BACKUP Gesamtdokumentation.md», «Northloom README neue Session.md» und «Northloom YouTube Automatisierung.md» schreiben (`device_stage_files` → `device_commit_files` mit `expectedMtimeMs`). PC nicht erreichbar: dem Besitzer sagen und die Dateien per `SendUserFile` schicken.
5. Graphify indexiert nur `README.md` und Code: wichtige Fakten gehören in `README.md` oder Docstrings.
6. **Dieses Dokument:** Stand oben und Abschnitte 9 und 10 nach jeder Arbeit nachführen. Zahlen, die sich täglich ändern (Credits, Folgen), nicht pflegen, sondern live lesen.

---

## 13. Archiv: Werbung und Social Media (bis 21.12.2026)

Nur zur Information, **nicht ausführen**, ausser der Besitzer verlangt es wieder:
- Tägliche Werbe-Videos «im Glauben» (Bibelvers + Quiz, `render_ad.py`, Runbook `PRODUCER.md`, Plan `plan.csv` bis 31.01.2027) als Instagram- und Facebook-Reels (Titelbild `assets/reel_cover.jpg`), TikTok wöchentlich von Hand über TikTok Studio (Windsor lehnt unsere Video-URLs ab, Support-Ref 72757602).
- Serien-Ausschnitte als Instagram-Karussell (`make_post.py`) und Facebook-Reel (`TEASERS.md`), Montags-Recherche mit Vorschlägen.
- Gepostet wurden nl001, nl002, nl007, nl008, nl011, nl016 (IG, FB, TikTok) und der Ausschnitt von Folge 1.
- Die alten Aufgaben-Texte stehen in `TASKS.md` (Abschnitte 1, 2, 6) und in der Git-Historie.
