# Northloom – Übergabe für eine neue Claude-Session

Stand: **Dienstag, 15. Dezember 2026, 21:30 (Europe/Zurich)**; Änderungen vom **21.12.2026** stehen im Kasten direkt darunter und gehen allem anderen vor. Geschrieben von Claude am Ende der Session, in der
Shop, Werbe-Videos, YouTube-Serie, Facebook, Instagram-Shop, TikTok und das dunkle Shop-Design eingerichtet wurden.
Backup dieses Wissens: `northloom/BACKUP_GESAMTDOKUMENTATION.md` (auch auf dem PC im Ordner «Nortloom Videos»).

> **An die neue Session:** Lies dieses Dokument ganz, bevor du etwas tust. Es ersetzt alle älteren Notizen.
> Danach: Abschnitt 1 «Erste Schritte» abarbeiten. Sprich mit dem Besitzer **Deutsch** (Schweizer Schreibweise:
> «ss», nie «ß»), kurz und direkt («Bring me facts, what to do, how to do. Be direct»).

---

## NEU 21.12.2026 – Betrieb geändert (geht allem anderen in diesem Dokument vor)

Anweisung des Besitzers (21.12.2026): «nur Folge 3 und Folge 4 nachholen, sämtliche Werbungen werden eingestellt und nicht länger erstellt. Bei den Folgen darauf achten, dass der Titel ersichtlich wird. Es wird nichts mehr automatisch gepostet fürs erste ausser die Folgen auf YouTube. Demnach die Tasks löschen.»

1. **Werbung ist eingestellt.** Keine Werbe-Videos mehr erstellen oder posten (`plan.csv`, `QUEUE.md`, `PRODUCER.md`, Abschnitt 7 und 9 sind nur noch Archiv). Die Aufgaben **Northloom producer** (trig_01CYVG9F3DMeZsERRn21o4kN) und **Northloom poster** (trig_01E9ZVbB2woigYNcw8m3CqNd) wurden am 21.12.2026 **gelöscht** – nicht neu anlegen, ausser der Besitzer verlangt es.
2. **Automatisch läuft nur noch die YouTube-Folge** (Aufgabe «Northloom Serie», täglich 10:47, Folge laut `plan_year1.json`, Upload privat mit `publish_at` 16:00). Teaser-Clips, Instagram-Karussell, Facebook-Reel, TikTok und Quiz-Auflösungen: **nichts mehr posten.**
3. **Titel muss ersichtlich sein** (Folge 1 + 2 waren fehlerhaft: Titelkarte nur ~1 s lesbar, Text schwarz). Ursache und Fix: `episode2.py` – Textkarten hatten eine leere helle Maske (Farbschicht schwarz), Titelkarte wurde Strich für Strich gezeichnet und war nur ~1 s lesbar. Jetzt: Titelkarte 9 s (gezeichnet bis 2,2 s, Farbe bis 3,2 s, lesbar bis 7,5 s), Endkarte «Nächste Folge» ebenso 9 s, zu lange Zeilen verkleinern sich automatisch. Neu: `longform/make_thumb.py` (Thumbnail mit grossem Titel). Prüfung vor jedem Upload: `python3 northloom/longform/episode2.py episode.json 4,6,8` (Vorschaubilder `prev_*.jpg`) und Thumbnail ansehen. Details in `longform/SERIES.md`.
4. **Folge 3 und 4 nachgeholt** (am 21.12. produziert): Folge 3 «Tiere und Menschen – Gottes Ebenbild» (https://www.youtube.com/watch?v=VfTYAjetaUo, erscheint **Mo 21.12. 16:00**), Folge 4 «Der siebte Tag und der Garten Eden» (fertig im Repo `longform/J1F04/`; Windsor erlaubt nur **1 YouTube-Upload pro Tag**, der Upload von Folge 3 hat den 21.12. verbraucht → Folge 4 wird am **22.12. ab 09:15** hochgeladen, `publish_at` **22.12. 16:00**; Stand/Link siehe `plan_year1.json`). Folge 1 + 2 haben noch die alte, schlecht lesbare Titelkarte (nicht ersetzt; Ersetzen = neuer Upload/neue URL, nur auf Wunsch).
5. **Weitere Aufgaben gelöscht (21.12.2026, Besitzer: «Jegliche Aufgaben löschen, die nicht mit der YouTube-Serie zu tun haben»):** «Northloom Montags-Recherche» (trig_017Vfwqw2mapFEuZavc7AXW7) und «Erinnerung Meta-App Produkt-Markierung» (trig_01UfjBvc9puteowawEKM7T1d). **Es bleiben:** «Northloom Serie» (täglich 10:47: Folge produzieren + hochladen), «Northloom Desktop-Ablage» (kopiert Folgen + Backup auf den PC; pausiert, PC nicht erreichbar), «Daily credits and performance report» (täglich 08:07, seit 21.12.2026 nur noch Credits: Credits übrig = Folgen möglich, geplante Folgen bis zur Erneuerung, was danach bliebe), Einmal-Auftrag «Folge 4 auf YouTube hochladen» (22.12. 09:15). **Erledigt 21.12.2026 (Besitzer: ja):** Prompt von «Northloom Serie» gekürzt – Teaser-Clips, Instagram-Beitrag, `TEASERS.md` und TikTok entfernt; dafür Titel-Prüfung (Vorschau 4,6,8 s), `make_thumb.py`, Merge-SHA in der Video-URL und Hinweis auf das Windsor-Limit (1 Upload/Tag) im Prompt.
6. **Kosten:** Folge 3 = 5'556 Credits (Sprache 2'896 + 14 Bilder × 190), Folge 4 = 5'663 (Sprache 3'003 + 2'660). Ohne Werbung braucht der Rest bis zur Erneuerung (14.01.2027) nur noch die Folgen (~5'600–6'100 pro Folge).
7. **Selbsttest:** `python3 northloom/check.py` braucht in einer frischen Session `pip install --break-system-packages "rembg[cpu]"` (sonst schlägt «render_ad.py: Standbilder» fehl).
8. **Interview 21.12.2026 → neue Gestaltung der Folgen (Hauptanleitung: `northloom/longform/YOUTUBE_AUTOMATION.md`, geht `SERIES.md` vor):** Ölgemälde-Bilder (Skizze Strich für Strich, dann Gemälde), zweite Stimme für Bibelverse («Hans» `Ww469mKooWKdMb51iYZD`, vom Besitzer bestätigt, Erzähler weiter Toni), ganze Untertitel, Wir-Form, Hook am Anfang, Gebet + Segen am Schluss, Endkarte mit Shop-Zeile, ein Kapitel pro Folge, Folgen 8–12 Min, unabhängige Prüfung vor dem Upload. **Nachtrag 21.12.2026 abends (Besitzer):** (a) **Ölgemälde: Farbe sanft und flüssig einführen:** zufällige Farbflecken tauchen auf und breiten sich über das ganze Bild aus (mind. ca. 10 s; `episode2.py`, `patch_arrival()`; Besitzer-Rückmeldung in drei Runden am 21.12. abends; dritte Runde: Ruckeln behoben, jedes Videobild wird berechnet, Animationen immer am fertigen mp4 prüfen); (b) **zu langes Kapitel → auf 2 oder mehr Folgen teilen, Folgen so lang wie möglich** (Obergrenze 760 Bibelwörter ≈ 12 Min; Titel «… (Teil 1/2)»; YOUTUBE_AUTOMATION.md Abschnitt 9); (c) **Staffeln im Wechsel chronisch ↔ Jesus:** Staffel 1 Urgeschichte (Folge 1–14, bis 13.01.2027), Staffel 2 **Jesus/Lukas** (Folge 15–57, 16.01.–25.04.2027), Staffel 3 chronisch (1. Mose 12–50, Folge 58–110, bis 29.08.2027), Staffel 4 Jesus (Vorschlag Johannes), Staffel 5 chronisch usw.; (d) **Playlist «Die Geschichte von Jesus» existiert** (ID `PLRX3wy7r1Acc`, Folge 1–3 drin; jede neue Folge per `youtube_add_video_to_playlist` hinzufügen); (e) Tagesbericht rechnet mit der Summe der Plan-Credits (Mittel 7'000 pro Folge). Neu im Code: `episode2.py` (`"style": "oil"`, `"subs"`, `end.l4`), `longform/make_scene.py`, `longform/dl.py`; `plan_year1.json` neu aufgebaut. **Die Aufgabe «Northloom Serie» ist seit 21.12.2026 abends wieder EINGESCHALTET** (Besitzer nach Test v4: «das ist nun gut so, Task fortführen wie geplant»); neuer kurzer Prompt: YOUTUBE_AUTOMATION.md Abschnitt 11. Folge 5 «Adam und Eva» erscheint Mi 23.12.2026. Test: 315 Credits, Rest 85'632.

---

## 0. Worum es geht (in 6 Sätzen)

1. **Northloom** ist ein christlicher Dropshipping-Shop von **Sandro Dias Bravo** (Wetzikon ZH): https://northloom-ch.com (Shopify, CHF, Deutsch).
2. **Jeden Tag** (seit 15.12.2026 auch Mi/Sa/So) gehen **Werbe-Videos** («im Glauben», mit Bibelvers und Quiz) auf **Instagram (Reel)** und **Facebook (Reel)** raus – automatisch. **TikTok** bekommt sie einmal pro Woche von Hand (Montags-Sitzung).
3. Jeden **Mittwoch, Samstag und Sonntag** (plus Spezial-Feiertage) erscheint auf **YouTube** eine lange Folge der Bibel-Serie **«Die Geschichte von Jesus»** (16:00), automatisch produziert.
4. Ein **Ausschnitt** jeder Folge geht am selben Abend (19:07) auf **Instagram als Karussell-Beitrag** (nie Reel), **Facebook als Reel** und **TikTok** (TikTok von Hand).
5. Alles Technische liegt im GitHub-Repo **`facelessvoiceover/Short-Videos`** (nur Branch `main`), Ordner **`northloom/`**.
6. **Geplante Aufgaben** in Anthropics Cloud machen die Arbeit (seit 21.12.2026 nur noch Serie, Desktop-Ablage, Tagesbericht; Producer, Poster, Montags-Recherche gelöscht); ihre vollständigen Texte stehen in **`northloom/TASKS.md`**.

---

## 1. Erste Schritte in jeder neuen Session

1. **Repo holen:** liegt es nicht unter `/home/claude/short-videos`, mit `add_repo` (owner `facelessvoiceover`, repo `Short-Videos`, access `push`) anhängen und klonen. Immer `git checkout main && git pull --ff-only`.
2. **Dieses Dokument und `northloom/TASKS.md` lesen.** Für Werbe-Videos zusätzlich `northloom/PRODUCER.md`, für die Serie `northloom/longform/SERIES.md`.
3. **ElevenLabs-Credits** abfragen (`account_get_usage`: `character_limit − character_count`) und dem Besitzer nennen (Präferenz: immer Credits nennen, mit Werkzeug).
4. **Geplante Aufgaben prüfen:** `list_triggers` – es müssen die 6 Aufgaben aus Abschnitt 6 da und `enabled` sein. Fehlt eine: aus `TASKS.md` neu anlegen. Nie eine bestehende löschen und neu anlegen (Verlauf geht verloren), sondern `update_trigger`.
5. **Warteschlangen ansehen:** `northloom/QUEUE.md` (Werbung) und `northloom/longform/TEASERS.md` (Serien-Ausschnitte): steht etwas auf `failed`, `missed` oder hängt auf `claimed`? TT-Zellen `wöchentlich`/`manual` warten auf die Montags-Sitzung.
6. **Offene Punkte** (Abschnitt 13) im Kopf behalten und nur ansprechen, wenn passend.
7. **Gratis-Selbsttest:** `python3 northloom/check.py` (kompiliert die Skripte, prüft Bibel, Pläne, Warteschlangen, rendert 2 Standbilder; kostet keine Credits). Bei FAIL zuerst das beheben.
8. **Nach jeder Änderung** am Ablauf (Aufgabe, Regel, Skript, Plan): Abschnitt 17 «Dokumente pflegen» befolgen – online (Repo) **und** Backup-Dokument im PC-Ordner.

Werkzeuge, die gebraucht werden (Konnektoren): **Shopify**, **Windsor.ai for Social Media**, **ElevenLabs**, **Claude Code Remote** (geplante Aufgaben, add_repo), **Claude in Chrome** (TikTok Studio, Meta, Shopify-Admin), **Firecrawl** (Standard für Web-Recherche – Präferenz des Besitzers), **memory**, **Claude Docs / Artifacts** (Tabellen), Gerät/Kalender (claude-device, nur vom Handy aus).

---

## 2. Feste Regeln des Besitzers (immer einhalten)

**Geld & Sicherheit**
- «Du hast die Erlaubnis für alles, nur **nichts bezahlen**.» Keine Käufe, keine Abos, keine Bezahl-Apps.
- **Bestellungen** (DSers/AliExpress) bestätigt der Besitzer selbst – nie automatisch bestellen.
- Nie Karten-, Bank- oder Passwortdaten eingeben; CAPTCHAs löst der Besitzer. Anmeldungen (Facebook, Windsor, Google) macht er selbst.
- Ist er unterwegs: **Freigaben im Chat erfragen** (nicht über Desktop-Dialoge).
- Browser: **Claude in Chrome**. Seit 15.12.2026 abends ist sein angemeldeter Chrome `deviceId 976b0014-af16-435e-b647-d52a4d7d66d1` (überall eingeloggt: Facebook/Meta, Instagram, TikTok Studio, YouTube Studio, Shopify-Admin). Der frühere `86cc7431-…` meldet sich nicht mehr. Die Namen «Browser 1/2» wechseln – immer `list_connected_browsers` prüfen und den nehmen, der eingeloggt ist.

**Credits**
- Vor allem, was ElevenLabs-Credits kostet und nicht schon freigegeben ist (z. B. Extra-Videos), **zuerst fragen**: Kosten, Credits danach, wie viele Videos derselben Art das noch erlaubt. Freigegeben sind: der tägliche Producer (~350–450/Video) und die Serie (~4'400–6'100/Folge).
- Nie einen Generierungsaufruf wiederholen (kostet doppelt). `generations_count: 1`. Kein Speech-to-Text auf fremden Dateien (teuer).

**Inhalt**
- Werbung «**im Glauben**»: Gott preisen, Evangelium, heilig und respektvoll. Zuschauer sollen hören: Gott liebt und vergibt dir. **Keine Angst-Werbung, kein Druck, keine falschen Versprechen** (ein Kreuz schützt nicht, eine Karte heilt nicht).
- Bibelverse **wortgetreu aus der Lutherbibel 1912** (`northloom/bible/bible.py`), mit gesprochener Stelle, ß → ss. Nie einen Vers erfinden.
- **Kein @-Handle in Texten** (z. B. «@northloom-ch» führt auf Instagram zu einem fremden Konto). Stattdessen «Kanal «Northloom» (Link im Profil)». Im Videobild darf «@northloom-ch» stehen (nicht anklickbar).
- Nur **echte Shop-Bilder** (`northloom/products/<handle>/`), nie KI-Produktbilder; keine Bilder mit Gesichtern als Hauptmotiv.
- Kennzeichnung: Instagram `is_ai_generated: true`, TikTok «KI-generierter Inhalt» an + «Beitragsinhalt offenlegen → Deine Marke», Hashtag `#Werbung` in Werbetexten.
- Horror-Projekt (ShortFactory) ist **beendet** und sein Code am 15.12.2026 gelöscht: nie Horror machen.

**Plattform-Regeln (Stand 15.12.2026)**

| Inhalt | Instagram @northloom.ch | Facebook «Northloom Shop» | TikTok @northloom.ch | YouTube @northloom-ch |
|---|---|---|---|---|
| Werbe-Video (täglich) | **Reel** (auto 07:07), Titelbild `assets/reel_cover.jpg` (Kreuz + Kerze) | **Reel**, klickbarer Produkt-Link (auto 07:07) | wöchentlich von Hand (Montag), Titelbild `assets/reel_cover.jpg` | **nein** |
| Lange Serien-Folge (Mi + Sa + So + Spezial-Tage) | – | – | – | **ja**, 16:00 (auto) |
| Ausschnitt der Folge | **Karussell-Beitrag** (post.mp4 + post_card.jpg), **nie Reel** (auto 19:07) | **Reel** mit YouTube-Link (auto 19:07) | von Hand (Montag, oder sofort wenn Chrome da) | – |
| Quiz-Auflösung | **im nächsten Werbe-Video** (Karte + Stimme vor dem neuen Quiz); zusätzlich Kommentar unter dem Reel am Folgeabend (auto) | – | – | – |

---

## 3. Konten, IDs und Zugänge

| Was | Wert |
|---|---|
| Besitzer | Sandro Dias Bravo, Stationsstrasse 19, 8623 Wetzikon ZH; E-Mail Shop/Konten: facelessvoiceover2026@gmail.com |
| Shopify | Shop «Northloom», Admin-Handle `northloom-ch`, `vmr11i-sr.myshopify.com`, Domain `northloom-ch.com`, CHF |
| Instagram | @northloom.ch – Windsor-Konto-ID **17841453736579788** (heisst in Windsor noch «scary_story_content», alter Name) |
| Facebook-Seite | «Northloom Shop» – Windsor-Konto-ID **1511398055392948** (Profil-ID 61597715155902). Seit 15.12.2026 mit Windsor verbunden |
| TikTok | @northloom.ch – Windsor-Konto-ID **_000P5-sNEGKnCY59VqTSE0RkiQGco2PiT09** (heisst in Windsor «Creepy Scary Niche») |
| YouTube | Kanal @northloom-ch – Windsor-Konto-ID **174106** (facelessvoiceover2026@gmail.com), telefon-verifiziert → eigene Thumbnails gehen |
| Meta Business-Portfolio | «Shopify: vmr11isr 1797323539», ID **1487562320175294** |
| Meta-Katalog | «Shopify Product Catalog (vmr11i-sr.myshopify.com)», ID **2643000889549823**, 83 Produkte genehmigt |
| Meta-Pixel / Datensatz | «Shopify: vmr11isr 1797323539's pixel», ID **1723122095895117**, mit dem Shop verbunden (15.12.2026) |
| ElevenLabs | Plan «creator», 121'237 Credits/Monat; Stimme **Toni V. Brant `tmYF5Z1Yc5mCe9XaxNwf`**, Modell **`eleven_v4`** |
| Firecrawl | Gratis-Plan, 1'000 Credits/Monat, Erneuerung 11.01.2027 |
| PC-Ordner | `C:\Users\sandr\Desktop\Nortloom Videos` (nur lange Folgen; Aufgabe «Desktop-Ablage») |
| Kalender (Handy) | jeden Montag 19:30–20:15 «Northloom: TikTok-Upload der Woche (mit Claude)», ab 21.12.2026 |

Windsor-Aktionen ändern echte Konten: jede Post-Aktion **genau einmal** aufrufen, nie nach einem Fehler wiederholen.

---

## 4. Repo-Aufbau (`facelessvoiceover/Short-Videos`, öffentlich, nur `main`)

```
README.md                  Kurzüberblick (wird von Graphify indexiert)
CLAUDE.md                  Anweisungen für jede Claude-Session im Repo
media/<id>.mp4             Hosting der Werbe-Videos (jsDelivr-Link, an Commit-SHA gebunden)
northloom/
  README_NEUE_SESSION.md   dieses Dokument (Übergabe)  ← zuerst lesen
  BACKUP_GESAMTDOKUMENTATION.md  Gesamt-Backup: dieses Dokument + TASKS + PRODUCER + SERIES in einer Datei
  TASKS.md                 Volltexte der 6 geplanten Aufgaben
  PRODUCER.md              Runbook Werbe-Video (Vorlage, Regeln, Bilder, Prüfung, Hosting, Post-Text)  ← verbindlich
  check.py                 Gratis-Selbsttest der ganzen Pipeline
  render_ad.py             Renderer Werbe-Video (Vorlage «Dir ist vergeben», freigegeben 14.12.2026)
  plan.csv                 Werbeplan bis 31.01.2027 (nr,date,day,time,handle,product,price,title,verse_ref,quiz_q,A,B,C,answer,status)
  QUEUE.md                 Warteschlange Werbung (slot,id,title,link,IG,FB,YT,TT,ANS)
  posts/<id>.txt           Post-Texte (TITLE / DESCRIPTION / ANSWER)
  research/<datum>.md      Montags-Recherche: Zahlen, Vorschläge (ja/nein), Tipps, Quellen, Entscheide
  products/<handle>/       echte Shop-Bilder (46 Produkte) + catalog.json
  assets/seed_v.mp4        Kerze-Kreuz-Einstieg (einmal bezahlt, wird immer wiederverwendet), amb.wav
  assets/reel_cover.jpg    Titelbild aller Werbe-Reels (Kreuz + Kerze)
  assets/branding/         Facebook-Titelbild, YouTube-Banner + make_banners.py
  assets/shop/             freigestellte Produktbilder fürs Shop-Design (auch in Shopify-Dateien)
  fonts/                   Schriften (Cormorant Garamond, Manrope)
  bible/bible.py           Luther 1912 Nachschlagen; luther1912.json (warnt bei abweichender Zählung)
  test/                    Vorlage-Spec von Video 1 (für check.py)
  longform/
    SERIES.md              Regeln der YouTube-Serie  ← verbindlich
    plan_year1.json        Folgenplan Jahr 1 (Mi + Sa + So + Spezial-Feiertage; neu datiert 15.12.2026)
    TEASERS.md             Warteschlange Ausschnitte (date,episode,title,youtube,link,IG,FB,TT)
    episode2.py            Renderer der langen Folgen (Strich-für-Strich-Zeichnung + Aquarell)
    make_post.py           baut post.mp4 (1080x1350) + post_card.jpg für das Instagram-Karussell
    J1F01/                 Folge 1 (Vorbild): J1F01.mp4, thumb.jpg, teaser.mp4, teaser.txt, youtube.txt, episode.json, new_scenes.json, post.mp4, post_card.jpg
```
Der alte Horror-Code (ShortFactory) wurde am 15.12.2026 vollständig aus dem Repo gelöscht (liegt nur noch in der Git-Historie).

Änderungen am Repo: **kurzer Branch → Pull Request per `gh api` (REST) → sofort mergen**. `gh pr create` und GraphQL sind blockiert, **Branch löschen ist blockiert** (Branches stehen lassen; der Besitzer kann sie auf GitHub löschen). Nie die Historie umschreiben (Links hängen an Commit-SHAs). Commit-Nachrichten enden mit `Co-Authored-By: Claude <noreply@anthropic.com>`.

Video-Links:
- Werbung: `https://cdn.jsdelivr.net/gh/facelessvoiceover/Short-Videos@<voller SHA>/media/<id>.mp4` (max. 18.5 MB).
- Serie/Ausschnitte: `https://raw.githubusercontent.com/facelessvoiceover/Short-Videos/main/<Pfad>` (max. 100 MB).

---

## 5. Wochenrhythmus (alles Zürich-Zeit) – ab 21.12.2026 laufen Producer (05:11) und Poster (07:07/19:07) nicht mehr, siehe Kasten oben

| Zeit | Mo | Di | Mi | Do | Fr | Sa | So |
|---|---|---|---|---|---|---|---|
| 05:11 Producer macht Werbung (laut plan.csv; Sa/So teils 2×) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 07:07 Poster: Werbung IG + FB | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 07:41 Desktop-Ablage | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 08:07 Report (Push) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 10:47 Serie: Folge produzieren, Upload für 16:00 (+ Spezial-Tage wie Do 24.12.) | – | – | ✓ | – | – | ✓ | ✓ |
| 16:00 YouTube-Folge erscheint | – | – | ✓ | – | – | ✓ | ✓ |
| 19:07 Poster: Sa-Werbung 19:00, Ausschnitt IG-Karussell + FB-Reel, Quiz-Auflösungen | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 17:43 Montags-Recherche → `northloom/research/<datum>.md` + Push | ✓ | | | | | | |
| 19:30 TikTok-Sitzung mit dem Besitzer (mit Vorschlägen aus der Recherche) | ✓ | | | | | | |

Nächste Termine: **Mi 16.12.2026** Folge 2 «Himmel, Meer, Land und Sterne», **Sa 19.12.** Folge 3, **So 20.12.** Folge 4, **Mi 23.12.** Folge 5, **Do 24.12.** Spezial Weihnachten (siehe `plan_year1.json`, neu datiert am 15.12.; reguläre Folgen enden mit Folge 47 am **03.04.2027** → Plan vor März verlängern). Werbung: **Do 17.12.** nl003 «Sein Name bedeutet Rettung», Fr 18.12. nl004, Sa 19.12. nl005 + nl006, Mo 21.12. nl009 …

---

## 6. Die geplanten Aufgaben (Kurzfassung; Volltext in `TASKS.md`)

| Name | ID | Wann |
|---|---|---|
| ~~Northloom producer~~ **gelöscht 21.12.2026** | trig_01CYVG9F3DMeZsERRn21o4kN | (war täglich 05:11) |
| ~~Northloom poster~~ **gelöscht 21.12.2026** | trig_01E9ZVbB2woigYNcw8m3CqNd | (war täglich 07:07 + 19:07) |
| Northloom Serie – Folge Mi+Sa+So | trig_014Sf9PhCPcQViX4B2Dxxzo5 | täglich 10:47 (Folge an Mi, Sa, So und Spezial-Tagen laut Plan; sonst still) |
| Northloom Desktop-Ablage | trig_01EGbANjEDZA3qFtcXaozHAm | täglich 07:41 (braucht den PC) |
| Daily credits and performance report | trig_01UJyTA4jvrLDbYXJJQ5GKWF | täglich 08:07 (nur Credits: Folgen möglich / geplant / was bliebe; seit 21.12.2026) |
| ~~Northloom Montags-Recherche~~ **gelöscht 21.12.2026** | trig_017Vfwqw2mapFEuZavc7AXW7 | (war Montag 17:43) |

Zustände in `QUEUE.md`/`TEASERS.md`: `queued` → `claimed <Datum>` → `posted <id>` / `failed: <Fehler>` / `missed` / `skipped (nur Instagram)` / `manual` / `wöchentlich`. **Nur `queued` wird gepostet** – so gibt es keine Doppelposts. Wer von Hand postet, setzt vorher `claimed`, danach `posted <id>` (Poster ignoriert dann die Zeile).

---

## 7. Werbe-Video von Hand machen (z. B. «mach X Werbe-Videos»)

Kosten zuerst nennen und Freigabe holen (ca. **350–450 Credits pro Video**; Credits danach und wie viele Videos das noch erlaubt).

1. **Welche Zeilen?** Seit 15.12.2026 macht der Producer **jeden Tag** die Zeilen des Tages. Extra-Videos daher am besten aus Zeilen, die der Producer sonst doppelt an einem Tag machen würde (Sa/So 19:00), oder neue Zeilen ans Ende von `plan.csv` anhängen. Zeilen, die von Hand gemacht werden, bekommen Status «fertig (vorgezogen <Datum>)» (der Producer macht nur «geplant»). Am 15.12.2026 vorgezogen: nl002, nl007, nl008, nl011, nl016 → am 16.12., 20.12., 23.12. gibt es deshalb keine bzw. nur die 19:00-Werbung.
2. **Produkt prüfen:** Shopify `productByIdentifier(identifier:{handle:"<handle>"})` → aktiv? Preis = plan.csv?
3. **Vers holen:** `python3 northloom/bible/bible.py "<Stelle>"`. **Achtung Zählung:** bible.py zählt manche Kapitel englisch (z. B. «Jesaja 9,5» liefert Luthers 9,4; Luthers 9,5 = `Jesaja 9,6`; «Psalm 5,4» liefert Luthers 5,5, Luthers 5,4 = `Psalm 5,3`). Text gegen die Luther-Stelle prüfen, im Video **Luther-Zählung** nennen. ß → ss. Höchstens ~30 Wörter, Kürzung nur am Satzende.
4. **Skript** (70–95 Wörter) nach PRODUCER.md: hook (Frage ≤ 8 Wörter) · 2× sub · verse (+ gesprochene Stelle) · product · grace · «Gott segne dich.» Mit Regie-Tags `[softly, with compassion]`, `[warmly]`, `[reverently, slowly]`, `[hopeful]`, `[gently]`. Quiz-Take: `[warmly, inviting] Und jetzt du: <Frage> [pause] A – … B – … C – … [smiling] Schreib deine Antwort in die Kommentare!`
5. **Stimme:** pro Video `creative_create_flow`, dann `creative_generate_speech` für Haupttext, Quiz und – wenn es ein früheres Video gibt – die **Auflösung des letzten Quiz** (`[warmly] Die Auflösung vom letzten Quiz: <Frage> [pause] Richtig ist <B> – <Antwort>!`, ~40–60 Credits) mit `voice_id tmYF5Z1Yc5mCe9XaxNwf`, `model_id eleven_v4`, `generations_count 1`. Nach ~25 s `creative_get_generations`, `preview_url` mit curl laden (`vo.mp3`, `quiz.mp3`). Kosten am 15.12.: Haupttext 254–307, Quiz 79–104.
6. **Bilder wählen:** Kontaktbogen der Produktbilder bauen und ansehen; img1 = Packshot, img2 = zweite Ansicht des Produkts (Produkt gross und vollständig, keine Hände/Gesichter). **Seit 15.12.2026 stellt `render_ad.py` das Produkt automatisch frei** (rembg, kostenlos, lokal; vorher `pip install --break-system-packages -q "rembg[cpu]"`) und setzt es auf eine dunkle, warme Karte passend zum Kerzen-Hintergrund – keine Autos, Landschaften, Räume. `"cutout": false` nur, wenn ein Bild ohne Hintergrund keinen Sinn ergibt. `crop` = Pixelbox im gespeicherten Bild.
7. **Spec** `spec.json` wie `northloom/test/spec.json` (Bildpfade **absolut**, Pfade sonst relativ zum Spec-Ordner), dazu `"answer_vo": "answer.mp3", "answer": {"q": "<Frage des letzten Videos>", "letter": "B", "a": "<Antwort>"}`. Das Video zeigt dann nach dem Produkt die Karte «Auflösung vom letzten Quiz» und danach das neue Quiz (Wunsch des Besitzers, 15.12.2026).
8. **Standbilder:** `python3 northloom/render_ad.py <spec> <ordner> --stills 2,9,15,22,28,34,40` – ansehen (Text lesbar, nichts überlappt, Quiz komplett). **Nicht mehrere Renders parallel** (Speicher reicht nicht; Prozesse werden beendet).
9. **Video:** `python3 northloom/render_ad.py <spec> <id>.mp4`; ffprobe: 1080x1920, 35–70 s, Ton, ≤ 18.5 MB.
10. **Post-Text** `northloom/posts/<id>.txt` exakt nach PRODUCER.md (**ohne** Auflösungs-Zeile – die Auflösung ist im Video; mit «<Produkt> findest du über den Link im Profil.», «👉 northloom-ch.com/products/<handle>», Hashtags inkl. `#Werbung`).
11. **Hosting:** `media/<id>.mp4` + post.txt committen, SHA notieren, dann QUEUE-Zeile mit jsDelivr-Link auf diesen SHA; PR mergen; `curl -sI` → 200 + `video/mp4`.
12. **Posten** (wenn sofort gewünscht; QUEUE-Zellen vorher auf `claimed <Datum>`):
    - Instagram: `instagram_create_video_post` (account 17841453736579788, caption = TITLE + Leerzeile + DESCRIPTION, `share_to_feed true`, `is_ai_generated true`).
    - Facebook: `facebook_organic_create_reel` (account 1511398055392948, description wie IG, aber die zwei Link-Zeilen ersetzt durch «Hier entdecken: https://northloom-ch.com/products/<handle>»).
    - TikTok: siehe Abschnitt 9.
    - Danach Zellen auf `posted <id>` setzen, ANS bleibt `queued` (der Poster kommentiert am Folgeabend).

---

## 8. YouTube-Serie «Die Geschichte von Jesus»

- Regeln: `northloom/longform/SERIES.md` (verbindlich). Kurz: 5–10 Jahre, chronologisch ab 1. Mose 1, **eine zusammenhängende Stelle pro Folge**, nie Bücher mischen; erklären, was Gott meint, alte Wörter und Redewendungen erklären, Zuschauer direkt ansprechen; Feiertags-Spezialfolgen (Entstehung, Wandel, heutige Sicht). 6–8 Min., 12–14 Szenen, Stimme Toni V. Brant. Look: dunkelbraune Linienzeichnung Strich für Strich, dann leichtes Aquarell, warmes Papier sichtbar (`episode2.py`, Bilder `gpt-image-2.5-sunburst` 1280x720 mit festem Prompt-Suffix aus SERIES.md).
- Kosten: ~4'400 Credits mit MCP-Rabatt, ~6'100 ohne. Die Aufgabe bricht ab, wenn < 7'000 Credits übrig sind.
- Ablauf (automatisch, Mi + Sa + So + Spezial-Tage): Folge bauen → `J1F<NN>/` committen → YouTube-Upload privat mit `publish_at` 16:00, Kategorie 27, nicht für Kinder → Thumbnail setzen → `TEASERS.md`-Zeile mit **heutigem** Datum → Poster postet 19:07 IG-Karussell + FB-Reel; TikTok → `manual`.
- Folge 1 «Am Anfang» (1. Mose 1,1–5): https://www.youtube.com/watch?v=WX4WrHmEqMo (14.12.2026, Ausnahme-Montag). IG-Karussell 18174588958470627; TikTok 5'264 Aufrufe (15.12.); Facebook-Reel kommt heute 19:07.
- Planung: Claude-Tabelle «Northloom YouTube-Serie – Die Geschichte von Jesus» (Artefakt, Blatt «Fahrplan 10 Jahre», «Jahr 1 (2027)» – Achtung: dort stehen noch alte Sonntags-Daten; massgebend ist `plan_year1.json`).

---

## 9. TikTok – die Montags-Sitzung (und jede andere TikTok-Veröffentlichung)

Warum von Hand: Windsor/TikTok laden nur Videos von Adressen, die für Windsors TikTok-App freigeschaltet sind; unsere (GitHub/jsDelivr) werden abgelehnt (Windsor-Support-Ref 72757602). Die geplanten Aufgaben haben keinen Chrome.

Der Besitzer schreibt montags «**TikTok-Upload der Woche**». Dann:
0. **Zuerst die Recherche:** `northloom/research/<heutiges Datum>.md` lesen (von der Montags-Recherche um 17:43). Die Vorschläge kurz zeigen und je Vorschlag fragen «Willst du das? ja/nein» (AskUserQuestion, mehrere Fragen). Dazu immer die Punkte aus `northloom/research/OFFENE_VORSCHLAEGE.md` (z. B. Repo-Speicher, Meta-App). Antworten unter «Entscheide» eintragen, erledigte Punkte aus OFFENE_VORSCHLAEGE.md entfernen; die mit «ja» umsetzen (Kosten vorher nennen) und danach Abschnitt 17 befolgen. Fehlt der Bericht: kurz selbst recherchieren (Firecrawl, höchstens 4 Suchen).
1. In `QUEUE.md` alle Zeilen mit TT `wöchentlich`, in `TEASERS.md` alle mit TT `manual`/`queued` sammeln.
2. Pro Video Datei verkleinern (Claude in Chrome nimmt nur ~3.8 MB):
   ```
   d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 in.mp4)
   br=$(python3 -c "print(int(3.4*8*1024/$d - 96))")
   ffmpeg -y -i in.mp4 -c:v libx264 -preset veryfast -b:v ${br}k -maxrate ${br}k -bufsize $((br*2))k -vf scale=720:1280 -c:a aac -b:a 96k /home/claude/<id>_tt.mp4
   ```
   (Datei muss unter `/home/claude` liegen.)
3. Chrome (Browser 1): `tabs_context_mcp`, Tab auf `https://www.tiktok.com/tiktokstudio/upload?from=upload`. `find` → verstecktes `file-input`; `file_upload` mit `origin: "https://www.tiktok.com"` (vorher muss ein Ergebnis die Seite des Tabs zeigen, sonst wird der Aufruf im Auto-Modus abgewiesen).
4. ~10 s warten, Hinweise «Verstanden» schliessen. Dialog «Automatische Inhaltsprüfungen aktivieren?» → **Abbrechen** (keine Konto-Einstellungen ändern).
5. Beschreibung: `[contenteditable=true]` fokussieren, alles markieren, löschen, neuen Text tippen. Werbung: Titel + Emoji, Botschaft, Quiz-Frage «A, B oder C? Schreib's in die Kommentare!», «<Produkt> gibt es im Shop northloom-ch.com», 6–7 Hashtags (ohne #Werbung, dafür die Offenlegung). Ausschnitt: Inhalt von `teaser.txt`.
5b. **Titelbild (Cover) wie beim ersten Werbe-Video** (Besitzer, 15.12.2026): bei Werbe-Videos auf «Titelbild bearbeiten» → «Hochladen» → `northloom/assets/reel_cover.jpg` (Kreuz + Kerze; vorher nach /home/claude kopieren, file_upload). Gibt es kein Hochladen: Bild bei ca. 4 s wählen (Kreuz + Kerze, ohne Text). Nie das schwarze erste Bild lassen.
6. «Mehr anzeigen» → **«KI-generierter Inhalt» an** (beim ersten Mal Dialog «Aktivieren») → **«Beitragsinhalt offenlegen» an → «Deine Marke» anhaken** (nicht «Markeninhalt»). Mit JS prüfen: alle Checkbox-Zustände.
7. **Veröffentlichen** (sofort) – oder «Zeitplan» für eine spätere Uhrzeit (bis 10 Tage im Voraus) für die Woche.
8. In der Liste «Beiträge» prüfen (neuer Beitrag zuerst «Inhalt wird überprüft», danach öffentlich). TT-Zelle auf `posted (TikTok Studio <Datum>)` bzw. `scheduled <Datum Zeit>` setzen, committen.
9. **Produkte markieren (Instagram):** geht nur in der Instagram-App (nicht Web, nicht Business Suite, nicht Windsor). Dem Besitzer die Liste «Reel → Produkt» der neuen Reels der Woche geben (Produkt = `product` aus plan.csv). Automatisch erst mit eigener Meta-App (Berechtigung `instagram_shopping_tag_products`; Erinnerung Mo 21.12.2026).

Produkt-Link auf TikTok: TikTok Shop gibt es in der Schweiz nicht; Links im Text sind nicht klickbar; ein Link im Profil braucht ≥ 1'000 Follower **oder** ein verifiziertes Unternehmenskonto (offen, Abschnitt 13).

---

## 10. Shop (Shopify)

- 85 aktive Produkte (inkl. der zwei iPhone-Hüllen à CHF 9.90 seit 15.12.2026), keine Entwürfe. Kollektionen: Kleidung (25), Geschenke & Accessoires (24), Schmuck (16), Bibelstudium & Journaling (16), Bestseller (9), Wohnen & Wanddeko (9), Gebet & Anbetung (8), Weihnachten & Krippen (5), Startseite (1).
- Preisregel: Einkaufspreis + 5–10 CHF, gerundet auf .90, immer mit Gewinn. Lieferanten über **DSers/AliExpress**, Bestellungen bestätigt der Besitzer selbst.
- Neue Produkte (14./15.12.): 40 Stück, deutsche Titel/Texte, deutsche Handles mit Weiterleitungen von den alten langen Handles. Ältere Produkte haben englische Kurz-Handles (z. B. `nativity-christmas-ornaments`) – die stehen in `plan.csv` und funktionieren.
- Versand: gratis ab CHF 49, sonst CHF 5.90, nur Schweiz, Lieferzeit 7–15 Werktage. Rückgabe freiwillig 14 Tage (CHF 7 Pauschale). Abos 10 % Rabatt (App «Subscriptions»). Bewertungen: Judge.me.
- **Datenschutzerklärung:** seit 15.12.2026 **von Hand gepflegt** (automatische Shopify-Aktualisierung abgeschaltet, damit der Absatz «Meta-Pixel (Facebook und Instagram)» bleibt). Über die API nicht änderbar (Scope `write_legal_policies` fehlt) → im Admin unter Einstellungen → Richtlinien → Datenschutzerklärung, HTML-Ansicht. Kein Cookie-Banner nötig (nur Schweiz).
- **Design (seit 15.12.2026 live):** «Die Reise ins Licht» – dunkel (#0b0907) mit Gold (#e2bf6e), Schriften Cormorant Garamond + Manrope. Startseite: Abschnitte `nl-journey-hero` (leuchtendes CSS-Kreuz, «Jede Reise beginnt im Dunkeln.», Knöpfe «Kollektion entdecken» + «▶ Neue Folge Mi, Sa & So auf YouTube»), `nl-journey-glow` (3 Produkte mit freigestellten Bildern im Lichtschein), alte `northloom-collections` (dunkelbraun), `nl-journey-verse` (Joh 8,12), `nl-journey-light` (helle Karten), Trust, Newsletter. CSS: `assets/northloom-journey.css` (+ Farbvariablen Zeile 118 in `northloom.css` – die überschreiben die Farbschemata!). Alte Startseiten-Abschnitte nur ausgeblendet. Theme «northloom-theme» `gid://shopify/OnlineStoreTheme/203450352000`. Abschnittsnamen max. 25 Zeichen (sonst verweigert Shopify das Veröffentlichen). Dawn versteckt leere `div` (`div:empty`).
- Admin-Daten-Änderungen über GraphQL (`productUpdate`, `productVariantsBulkUpdate` max. 100 Varianten, `publicationUpdate` < 83 pro Aufruf, `collectionsToJoin` statt `collectionAddProducts`, `productByIdentifier` statt `productByHandle`).

---

## 11. Facebook, Instagram-Shop, Meta

- Facebook-Seite «Northloom Shop»: Profilbild (goldenes Kreuz), Titelbild, Bio, Vorstellungs-Beitrag (angeheftet), Shop-Link, Links zu Instagram/TikTok/YouTube – fertig.
- Shopify-Kanal **«Facebook & Instagram»**: **Facebook-Shop und Instagram-Shop «Aktiv»** (15.12.2026), 85 Produkte genehmigt, Pixel verbunden. @northloom.ch ist mit der Seite «Northloom Shop» verknüpft.
- Produkte in Reels markieren: nur in der Instagram-App (siehe Abschnitt 9, Schritt 9).
- Meta-Anmeldefenster öffnen sich als Popup **ausserhalb** der Chrome-Tabgruppe – Claude sieht sie nicht; der Besitzer bedient sie.
---

## 12. Kosten & Stand (15.12.2026, 11:40; Stand 21.12.2026 siehe Kasten oben: nach Folge 3 + 4 ca. 86'000 Credits übrig)

- Kosten pro Werbe-Video ab 16.12.: ~400–450 Credits (3 Aufnahmen). Pro Folge ~6'100 (ohne Rabatt).
- **ElevenLabs: 102'490 Credits übrig** (18'747 von 121'237 verbraucht), Erneuerung **Do 14.01.2027, 14:38**. Heute verbraucht: 1'887 für 5 Werbe-Videos.
- Bedarf bis zur Erneuerung (16.12.–14.01., neuer Rhythmus): ~33 Werbe-Videos × ~430 + 14 Folgen (inkl. Spezial Weihnachten) × ~6'100 ≈ 99'600 von 102'490 → **knapp**. Die Sicherungen stoppen rechtzeitig (Serie < 7'000, Werbung < 8'000 Credits). Monatlich danach (121'237): ~13 Folgen + ~30 Werbe-Videos ≈ 92'000.
- Werbeplan `plan.csv` endet am **31.01.2027** → vorher (Mitte Januar) neuen Plan erstellen (gleiches Format; Producer meldet sich, wenn er leer läuft).
- Bisher gepostet: nl001 «Dir ist vergeben» (IG, FB, TikTok), nl002, nl007, nl008, nl011, nl016 (je IG, FB, TikTok, 15.12.); Folge 1 (YouTube, IG-Karussell, TikTok).

---

## 13. Offene Punkte (Stand 15.12.2026, 12:40) – vollständige Liste

### A. Muss der Besitzer selbst machen
| # | Was | Wie / wo | Frist |
|---|---|---|---|
| A1 | ~~Instagram-Shop verknüpfen~~ – **erledigt 15.12.2026 20:40**: @northloom.ch mit Seite «Northloom Shop» verknüpft, Shopify «Facebook & Instagram»: Facebook-Shop **und** Instagram-Shop **Aktiv**, 85 Produkte genehmigt | Facebook-App als Seite «Northloom Shop» → Einstellungen → Verknüpfte Konten → Instagram; oder Meta Business Suite → «Verknüpfe ein Instagram-Profil»; danach Shopify → Facebook & Instagram → Kachel «Instagram-Shop» → «Einrichtung starten» (Abschnitt 11). Erinnerung 15.12. 19:00 gesetzt | so bald wie möglich |
| A2 | **TWINT** im Checkout aktivieren | Shopify-Admin → Einstellungen → Zahlungen → Shopify Payments → Zahlungsmethoden | bald (viele Schweizer Käufer zahlen so) |
| A3 | **TikTok verifiziertes Unternehmenskonto** (für klickbaren Shop-Link im Profil) | TikTok-App → Konto → Zu Unternehmenskonto wechseln → Unternehmen registrieren; danach northloom-ch.com im Profil eintragen. Bio war im Web wegen CAPTCHA nicht änderbar | offen |
| A4 | **TikTok-Text von Folge 1** enthält noch «@northloom-ch» | TikTok Studio → Beiträge → Folge 1 → Beschreibung ändern (oder in der Montags-Sitzung mit Claude) | Montag 21.12. |
| A5 | **Eigene Shop-E-Mail** (z. B. info@northloom-ch.com statt Gmail) | Entscheidung offen; braucht ein E-Mail-Postfach (kostet evtl. Geld → nur auf Wunsch) | offen |
| A6 | **TikTok-Upload der Woche** | jeden Montag 19:30–20:15 mit Claude (Kalendertermin ab 21.12.); Ablauf Abschnitt 9 | wöchentlich |
| A7 | **Bestellungen bestätigen** (DSers/AliExpress) | DSers → Bestellungen → manuell bestätigen und bezahlen | bei jeder Bestellung |
| A8 | Alte GitHub-Branches löschen (nl-queue, nl-batch, caption-product-link, fb-column, no-at, q-nl001, nl-plan-mi-sa-so …) | GitHub → Branches → löschen (für Claude blockiert). nl-queue nicht löschen, solange die Aufgaben laufen (wird neu erstellt, schadet aber nicht) | ohne Eile |

### B. Wartet auf andere (Meta)
| # | Was | Stand |
|---|---|---|
| B1 | ~~Facebook-Shop~~ | **Aktiv** seit 15.12.2026 |
| B2 | **Produkte in Instagram-Reels markieren** | jetzt möglich (Instagram-Shop aktiv); geht nur in der Instagram-App, nicht über Windsor |

### C. Macht Claude (in einer Session, mit Frist)
| # | Was | Frist |
|---|---|---|
| C1 | **Neuer Werbeplan `plan.csv`** (gleiches Format, neue Produkte/Verse/Quizfragen, Status «geplant», jeden Tag 07:00, an manchen Wochenendtagen auch 19:00) | **vor 31.01.2027** (Mitte Januar); der Producer meldet sich, wenn er leer läuft |
| C2 | **Folgenplan verlängern** (`longform/plan_year1.json`, nach 1. Mose weiter laut Fahrplan in SERIES.md, Mi + Sa + So + Spezial-Feiertage wie Ostern 28.03.2027) | **vor März 2027** (letzte Folge 03.04.2027); die Serien-Aufgabe warnt bei < 6 übrigen Folgen |
| C3 | **Credits beobachten**: bis 14.01.2027 knapp (≈ 99'600 Bedarf von 102'490). Stoppt eine Sicherung (Werbung < 8'000, Serie < 7'000), dem Besitzer Optionen geben (Werbung pausieren oder Folge auslassen) – nichts kaufen | bis 14.01.2027 |
| C4 | Tabelle «Jahr 1 (2027)» im Serien-Artefakt hat noch alte Daten (massgebend: `plan_year1.json`) – auf Mi + Sa + So aktualisieren, wenn er es wünscht | ohne Eile |
| C6 | **Repo-Speicher:** lange Folgen-Dateien nach Upload aus dem Repo entfernen (~750 MB/Monat Wachstum) – Vorschlag liegt in `research/OFFENE_VORSCHLAEGE.md`, Entscheid in der Montags-Sitzung 21.12. | Mo 21.12.2026 |
| C5 | Montags-Sitzung: TikTok-Uploads aller Werbe-Videos der Woche (QUEUE.md, TT «wöchentlich») und der Serien-Ausschnitte (TEASERS.md, TT «manual») | wöchentlich |

### D. Hinweise zum Plan (kein Handeln nötig)
- Am **16.12.** kommt keine neue Werbung, am **20.12.** und **23.12.** höchstens das 19:00-Video: diese Plan-Videos (nl002, nl007, nl008, nl011, nl016) wurden am 15.12. vorgezogen und schon gepostet.
- Die Weihnachts-Spezialfolge kommt am **Do 24.12.** (Serien-Aufgabe läuft täglich und produziert sie).

### E. Ideen (angeboten, nicht beauftragt)
Lieferzeit-Hinweis auf Produktseiten, Gratis-Versand-Balken, Willkommens-Rabatt, Warenkorb-Erinnerungs-Mails, Gutscheine, Sets/Bundles, Quiz-Rabattcode, Produkt-Links in YouTube-Beschreibungen. Nur auf Wunsch umsetzen.

### Erledigt am 15.12.2026
Spezialfolgen erlaubt (Serie täglich 10:47) · Plan auf Mi + Sa + So + tägliche Werbung · iPhone-Hüllen live (CHF 9.90, alle Kanäle) · Meta-Pixel · Facebook-Auto-Posting · 5 Werbe-Videos überall gepostet · Freisteller + Quiz-Auflösung im Video · Genre-Analysen und alte Aufgaben gelöscht.

---

## 14. Stolperfallen (gelernt)

- **Instagram über Windsor:** `instagram_create_video_post` macht **immer** ein Reel. Für einen normalen Beitrag (Serien-Ausschnitt) `instagram_create_carousel_post` mit 2 Elementen (post.mp4 + post_card.jpg).
- **Instagram-Texte können per API nicht nachträglich geändert werden** – nur im Browser/App. Kein @ in Texten!
- **TikTok über Windsor** lehnt unsere URLs ab → immer TikTok Studio im Chrome; Datei ≤ 3.8 MB; `origin` angeben.
- **Facebook/Instagram/Windsor-Anmeldungen** öffnen Popups oder verlangen Passwörter → der Besitzer macht sie selbst. Windsor-Verbindungs-Link für Facebook: `get_connector_connect_info` (Konnektor `facebook_organic`), im Handy-Browser öffnen, Seite «Northloom Shop» auswählen, «Finish».
- **bible.py-Zählung** (Abschnitt 7.3) prüfen; ß → ss.
- **render_ad.py**: Bildpfade absolut; nicht parallel rendern (Speicher).
- **ElevenLabs:** Ergebnis-URLs (`preview_url`) sind direkt per curl ladbar; nie eine Generierung wiederholen.
- **Repo-Schreiben:** nur per PR (REST); Branch-Löschen blockiert; nie Historie umschreiben.
- **Shopify-Admin-Seiten** im Chrome: die App «Facebook & Instagram» läuft in einem iframe – `get_page_text` liefert nichts, mit Screenshots arbeiten.
- **Meta Commerce Manager:** Katalog-Auswahl dort scheitert («erfüllt die Anforderungen an Shops nicht») – Shop-Einrichtung nur über die Shopify-App «Facebook & Instagram» → «Einrichtung starten».
- **YouTube über Windsor:** nur **1 Upload pro Tag** im Gratis-Plan (Zähler wird täglich um Mitternacht Pacific = 09:00 Zürich zurückgesetzt). Zwei Folgen am selben Tag gehen nicht; die zweite am nächsten Tag nach 09:00 hochladen (`publish_at` frei wählbar).
- **Einmal-Erinnerungen** (`send_later`) feuern in die Session, die sie angelegt hat – in einer neuen Session neu anlegen, wenn gewünscht.

---

## 15. Was am 15.12.2026 aufgeräumt wurde

- Gelöscht: 5 abgelaufene Einmal-Aufgaben aus der Horror-Zeit; Dokumente «Horror Shorts: Money-Making Playbook», «Instagram Reels Hook Research», «ShortFactory Status and Open Items», «ShortFactory: Creepy-Musik und Sprecher-Update», Webseite «Shorts Posting Plan»; Repo-Dateien `posts/TRENDS.md`, `posts/HOOKS.md`, `posts/STORIES.md` (Genre-/Trend-Analysen). Genre-Analysen gibt es keine mehr; stattdessen seit 15.12.2026 die Montags-Recherche (Verbesserungen für Werbung, Serie, Posten, Shop).
- Behalten: Design «Northloom Shopify store design», Tabelle «Northloom Videoplan Januar 2027», Tabelle «Northloom YouTube-Serie – Die Geschichte von Jesus», leere Design-Fläche «Untitled».

---

## 16. Schnell-Prüfliste «läuft alles?»

- [ ] `list_triggers`: 6 Aufgaben aktiv, `last_run` SUCCEEDED.
- [ ] `python3 northloom/check.py` → ALLES OK.
- [ ] `get_connectors` (Windsor): instagram, facebook_organic, tiktok_organic, youtube verbunden.
- [ ] `QUEUE.md`: heutige Werbung `posted` auf IG + FB; keine `failed`/`claimed`-Leichen.
- [ ] `TEASERS.md`: Ausschnitt der letzten Folge IG + FB `posted`, TT `manual` → Montag.
- [ ] YouTube: letzte Folge öffentlich, Thumbnail gesetzt.
- [ ] ElevenLabs-Credits genug bis zur Erneuerung; `plan.csv` reicht über die nächsten 2 Wochen hinaus.

---

## 17. Dokumente pflegen und Backup (Regel des Besitzers, 15.12.2026)

Bei **jeder** Änderung am Ablauf oder jeder Optimierung (Aufgabe, Regel, Skript, Plan, Konto, Design):
1. **Online:** betroffene Dateien im Repo anpassen (`README_NEUE_SESSION.md`, `TASKS.md` bei Aufgaben-Texten, `PRODUCER.md`, `longform/SERIES.md`, `README.md`) und per PR mergen. Geänderte Aufgaben-Texte immer auch in `TASKS.md` übernehmen.
2. **Backup neu bauen:** `python3 northloom/make_backup.py` erzeugt `northloom/BACKUP_GESAMTDOKUMENTATION.md` aus diesen Dokumenten plus den aktuellen Aufgaben-Texten; mit committen.
3. **Ordner auf dem PC:** die Datei als «Northloom BACKUP Gesamtdokumentation.md» nach `C:\Users\sandr\Desktop\Nortloom Videos` schreiben (`device_commit_files`, `force: true`). Ist der PC nicht erreichbar: dem Besitzer sagen; die Desktop-Ablage (07:41) kopiert die Datei beim nächsten Lauf.
4. Graphify indexiert nur `README.md` und Code (Free-Plan): wichtige Fakten gehören in `README.md` oder in Docstrings.
