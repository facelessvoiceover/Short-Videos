# Northloom – BACKUP Gesamtdokumentation

Stand: 21.12.2026 18:48 (Europe/Zurich). Automatisch erzeugt aus dem Repo `facelessvoiceover/Short-Videos` (`northloom/make_backup.py`).
Dieses Dokument ist die Sicherung: geht etwas verloren (Chat, Aufgaben, Repo), lässt sich damit alles neu aufbauen.

## So baust du alles neu auf (Kurzanleitung)

1. **Repo:** existiert `github.com/facelessvoiceover/Short-Videos` noch → in einer neuen Claude-Session mit `add_repo`
   anhängen und `northloom/README_NEUE_SESSION.md` lesen lassen. Ist das Repo weg: neues öffentliches Repo anlegen;
   die Regeln und Abläufe stehen unten vollständig. Renderer-Code (`render_ad.py`, `episode2.py`, `make_post.py`,
   `bible.py`) ist nur im Repo – dann neu schreiben lassen nach PRODUCER.md bzw. SERIES.md.
2. **Geplante Aufgaben:** in der neuen Session `list_triggers`. Fehlt eine: mit `create_trigger` aus dem Abschnitt
   «Alle geplanten Aufgaben» unten neu anlegen (Name, Zeitplan, Text 1:1). Nie bestehende löschen und neu anlegen.
3. **Konten verbinden** (macht der Besitzer selbst): Windsor.ai (Instagram, Facebook-Seite «Northloom Shop», TikTok,
   YouTube), ElevenLabs, Shopify, Claude in Chrome (eingeloggt bei Meta, Instagram, TikTok, YouTube, Shopify).
4. **Prüfen:** `python3 northloom/check.py` und die Schnell-Prüfliste (Übergabe, Abschnitt 16).

## Inhalt
1. Übergabe (README_NEUE_SESSION.md)
2. Alle geplanten Aufgaben mit Volltext (TASKS.md)
3. Runbook Werbe-Video (PRODUCER.md)
4. Hauptanleitung YouTube-Serie: Erstellung und Upload (YOUTUBE_AUTOMATION.md)
5. Regeln YouTube-Serie (SERIES.md)
6. Anweisungen für Claude im Repo (CLAUDE.md)
7. Kurzüberblick (README.md)


---

# 1. Übergabe (README_NEUE_SESSION.md)

## Northloom – Übergabe für eine neue Claude-Session

Stand: **Dienstag, 15. Dezember 2026, 21:30 (Europe/Zurich)**; Änderungen vom **21.12.2026** stehen im Kasten direkt darunter und gehen allem anderen vor. Geschrieben von Claude am Ende der Session, in der
Shop, Werbe-Videos, YouTube-Serie, Facebook, Instagram-Shop, TikTok und das dunkle Shop-Design eingerichtet wurden.
Backup dieses Wissens: `northloom/BACKUP_GESAMTDOKUMENTATION.md` (auch auf dem PC im Ordner «Nortloom Videos»).

> **An die neue Session:** Lies dieses Dokument ganz, bevor du etwas tust. Es ersetzt alle älteren Notizen.
> Danach: Abschnitt 1 «Erste Schritte» abarbeiten. Sprich mit dem Besitzer **Deutsch** (Schweizer Schreibweise:
> «ss», nie «ß»), kurz und direkt («Bring me facts, what to do, how to do. Be direct»).

---

### NEU 21.12.2026 – Betrieb geändert (geht allem anderen in diesem Dokument vor)

Anweisung des Besitzers (21.12.2026): «nur Folge 3 und Folge 4 nachholen, sämtliche Werbungen werden eingestellt und nicht länger erstellt. Bei den Folgen darauf achten, dass der Titel ersichtlich wird. Es wird nichts mehr automatisch gepostet fürs erste ausser die Folgen auf YouTube. Demnach die Tasks löschen.»

1. **Werbung ist eingestellt.** Keine Werbe-Videos mehr erstellen oder posten (`plan.csv`, `QUEUE.md`, `PRODUCER.md`, Abschnitt 7 und 9 sind nur noch Archiv). Die Aufgaben **Northloom producer** (trig_01CYVG9F3DMeZsERRn21o4kN) und **Northloom poster** (trig_01E9ZVbB2woigYNcw8m3CqNd) wurden am 21.12.2026 **gelöscht** – nicht neu anlegen, ausser der Besitzer verlangt es.
2. **Automatisch läuft nur noch die YouTube-Folge** (Aufgabe «Northloom Serie», täglich 10:47, Folge laut `plan_year1.json`, Upload privat mit `publish_at` 16:00). Teaser-Clips, Instagram-Karussell, Facebook-Reel, TikTok und Quiz-Auflösungen: **nichts mehr posten.**
3. **Titel muss ersichtlich sein** (Folge 1 + 2 waren fehlerhaft: Titelkarte nur ~1 s lesbar, Text schwarz). Ursache und Fix: `episode2.py` – Textkarten hatten eine leere helle Maske (Farbschicht schwarz), Titelkarte wurde Strich für Strich gezeichnet und war nur ~1 s lesbar. Jetzt: Titelkarte 9 s (gezeichnet bis 2,2 s, Farbe bis 3,2 s, lesbar bis 7,5 s), Endkarte «Nächste Folge» ebenso 9 s, zu lange Zeilen verkleinern sich automatisch. Neu: `longform/make_thumb.py` (Thumbnail mit grossem Titel). Prüfung vor jedem Upload: `python3 northloom/longform/episode2.py episode.json 4,6,8` (Vorschaubilder `prev_*.jpg`) und Thumbnail ansehen. Details in `longform/SERIES.md`.
4. **Folge 3 und 4 nachgeholt** (am 21.12. produziert): Folge 3 «Tiere und Menschen – Gottes Ebenbild» (https://www.youtube.com/watch?v=VfTYAjetaUo, erscheint **Mo 21.12. 16:00**), Folge 4 «Der siebte Tag und der Garten Eden» (fertig im Repo `longform/J1F04/`; Windsor erlaubt nur **1 YouTube-Upload pro Tag**, der Upload von Folge 3 hat den 21.12. verbraucht → Folge 4 wird am **22.12. ab 09:15** hochgeladen, `publish_at` **22.12. 16:00**; Stand/Link siehe `plan_year1.json`). Folge 1 + 2 haben noch die alte, schlecht lesbare Titelkarte (nicht ersetzt; Ersetzen = neuer Upload/neue URL, nur auf Wunsch).
5. **Weitere Aufgaben gelöscht (21.12.2026, Besitzer: «Jegliche Aufgaben löschen, die nicht mit der YouTube-Serie zu tun haben»):** «Northloom Montags-Recherche» (trig_017Vfwqw2mapFEuZavc7AXW7) und «Erinnerung Meta-App Produkt-Markierung» (trig_01UfjBvc9puteowawEKM7T1d). **Es bleiben:** «Northloom Serie» (täglich 10:47: Folge produzieren + hochladen), «Northloom Desktop-Ablage» (kopiert Folgen + Backup auf den PC; pausiert, PC nicht erreichbar), «Daily credits and performance report» (täglich 08:07, seit 21.12.2026 nur noch Credits: Credits übrig = Folgen möglich, geplante Folgen bis zur Erneuerung, was danach bliebe), Einmal-Auftrag «Folge 4 auf YouTube hochladen» (22.12. 09:15). **Erledigt 21.12.2026 (Besitzer: ja):** Prompt von «Northloom Serie» gekürzt – Teaser-Clips, Instagram-Beitrag, `TEASERS.md` und TikTok entfernt; dafür Titel-Prüfung (Vorschau 4,6,8 s), `make_thumb.py`, Merge-SHA in der Video-URL und Hinweis auf das Windsor-Limit (1 Upload/Tag) im Prompt.
6. **Kosten:** Folge 3 = 5'556 Credits (Sprache 2'896 + 14 Bilder × 190), Folge 4 = 5'663 (Sprache 3'003 + 2'660). Ohne Werbung braucht der Rest bis zur Erneuerung (14.01.2027) nur noch die Folgen (~5'600–6'100 pro Folge).
7. **Selbsttest:** `python3 northloom/check.py` braucht in einer frischen Session `pip install --break-system-packages "rembg[cpu]"` (sonst schlägt «render_ad.py: Standbilder» fehl).
8. **Interview 21.12.2026 → neue Gestaltung der Folgen (Hauptanleitung: `northloom/longform/YOUTUBE_AUTOMATION.md`, geht `SERIES.md` vor):** Ölgemälde-Bilder (Skizze Strich für Strich, dann Gemälde), zweite Stimme für Bibelverse («Hans» `Ww469mKooWKdMb51iYZD`, vom Besitzer bestätigt, Erzähler weiter Toni), ganze Untertitel, Wir-Form, Hook am Anfang, Gebet + Segen am Schluss, Endkarte mit Shop-Zeile, ein Kapitel pro Folge, Folgen 8–12 Min, unabhängige Prüfung vor dem Upload. **Nachtrag 21.12.2026 abends (Besitzer):** (a) **Ölgemälde: Farbe sanft und flüssig einführen:** zufällige Farbflecken tauchen auf und breiten sich über das ganze Bild aus (mind. ca. 10 s; `episode2.py`, `patch_arrival()`; Besitzer-Rückmeldung in drei Runden am 21.12. abends; dritte Runde: Ruckeln behoben, jedes Videobild wird berechnet, Animationen immer am fertigen mp4 prüfen); (b) **zu langes Kapitel → auf 2 oder mehr Folgen teilen, Folgen so lang wie möglich** (Obergrenze 760 Bibelwörter ≈ 12 Min; Titel «… (Teil 1/2)»; YOUTUBE_AUTOMATION.md Abschnitt 9); (c) **Staffeln im Wechsel chronisch ↔ Jesus:** Staffel 1 Urgeschichte (Folge 1–14, bis 13.01.2027), Staffel 2 **Jesus/Lukas** (Folge 15–57, 16.01.–25.04.2027), Staffel 3 chronisch (1. Mose 12–50, Folge 58–110, bis 29.08.2027), Staffel 4 Jesus (Vorschlag Johannes), Staffel 5 chronisch usw.; (d) **Playlist «Die Geschichte von Jesus» existiert** (ID `PLRX3wy7r1Acc`, Folge 1–3 drin; jede neue Folge per `youtube_add_video_to_playlist` hinzufügen); (e) Tagesbericht rechnet mit der Summe der Plan-Credits (Mittel 7'000 pro Folge). Neu im Code: `episode2.py` (`"style": "oil"`, `"subs"`, `end.l4`), `longform/make_scene.py`, `longform/dl.py`; `plan_year1.json` neu aufgebaut. **Die Aufgabe «Northloom Serie» ist PAUSIERT, bis der Besitzer den Test der neuen Optik freigibt** (Besitzer: «erst nach deiner Freigabe der Tests»); Freigabe-Schritte und neuer Prompt: YOUTUBE_AUTOMATION.md Abschnitte 1 und 11. Test: 315 Credits, Rest 85'632.

---

### 0. Worum es geht (in 6 Sätzen)

1. **Northloom** ist ein christlicher Dropshipping-Shop von **Sandro Dias Bravo** (Wetzikon ZH): https://northloom-ch.com (Shopify, CHF, Deutsch).
2. **Jeden Tag** (seit 15.12.2026 auch Mi/Sa/So) gehen **Werbe-Videos** («im Glauben», mit Bibelvers und Quiz) auf **Instagram (Reel)** und **Facebook (Reel)** raus – automatisch. **TikTok** bekommt sie einmal pro Woche von Hand (Montags-Sitzung).
3. Jeden **Mittwoch, Samstag und Sonntag** (plus Spezial-Feiertage) erscheint auf **YouTube** eine lange Folge der Bibel-Serie **«Die Geschichte von Jesus»** (16:00), automatisch produziert.
4. Ein **Ausschnitt** jeder Folge geht am selben Abend (19:07) auf **Instagram als Karussell-Beitrag** (nie Reel), **Facebook als Reel** und **TikTok** (TikTok von Hand).
5. Alles Technische liegt im GitHub-Repo **`facelessvoiceover/Short-Videos`** (nur Branch `main`), Ordner **`northloom/`**.
6. **Geplante Aufgaben** in Anthropics Cloud machen die Arbeit (seit 21.12.2026 nur noch Serie, Desktop-Ablage, Tagesbericht; Producer, Poster, Montags-Recherche gelöscht); ihre vollständigen Texte stehen in **`northloom/TASKS.md`**.

---

### 1. Erste Schritte in jeder neuen Session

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

### 2. Feste Regeln des Besitzers (immer einhalten)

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

### 3. Konten, IDs und Zugänge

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

### 4. Repo-Aufbau (`facelessvoiceover/Short-Videos`, öffentlich, nur `main`)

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

### 5. Wochenrhythmus (alles Zürich-Zeit) – ab 21.12.2026 laufen Producer (05:11) und Poster (07:07/19:07) nicht mehr, siehe Kasten oben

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

### 6. Die geplanten Aufgaben (Kurzfassung; Volltext in `TASKS.md`)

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

### 7. Werbe-Video von Hand machen (z. B. «mach X Werbe-Videos»)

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

### 8. YouTube-Serie «Die Geschichte von Jesus»

- Regeln: `northloom/longform/SERIES.md` (verbindlich). Kurz: 5–10 Jahre, chronologisch ab 1. Mose 1, **eine zusammenhängende Stelle pro Folge**, nie Bücher mischen; erklären, was Gott meint, alte Wörter und Redewendungen erklären, Zuschauer direkt ansprechen; Feiertags-Spezialfolgen (Entstehung, Wandel, heutige Sicht). 6–8 Min., 12–14 Szenen, Stimme Toni V. Brant. Look: dunkelbraune Linienzeichnung Strich für Strich, dann leichtes Aquarell, warmes Papier sichtbar (`episode2.py`, Bilder `gpt-image-2.5-sunburst` 1280x720 mit festem Prompt-Suffix aus SERIES.md).
- Kosten: ~4'400 Credits mit MCP-Rabatt, ~6'100 ohne. Die Aufgabe bricht ab, wenn < 7'000 Credits übrig sind.
- Ablauf (automatisch, Mi + Sa + So + Spezial-Tage): Folge bauen → `J1F<NN>/` committen → YouTube-Upload privat mit `publish_at` 16:00, Kategorie 27, nicht für Kinder → Thumbnail setzen → `TEASERS.md`-Zeile mit **heutigem** Datum → Poster postet 19:07 IG-Karussell + FB-Reel; TikTok → `manual`.
- Folge 1 «Am Anfang» (1. Mose 1,1–5): https://www.youtube.com/watch?v=WX4WrHmEqMo (14.12.2026, Ausnahme-Montag). IG-Karussell 18174588958470627; TikTok 5'264 Aufrufe (15.12.); Facebook-Reel kommt heute 19:07.
- Planung: Claude-Tabelle «Northloom YouTube-Serie – Die Geschichte von Jesus» (Artefakt, Blatt «Fahrplan 10 Jahre», «Jahr 1 (2027)» – Achtung: dort stehen noch alte Sonntags-Daten; massgebend ist `plan_year1.json`).

---

### 9. TikTok – die Montags-Sitzung (und jede andere TikTok-Veröffentlichung)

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

### 10. Shop (Shopify)

- 85 aktive Produkte (inkl. der zwei iPhone-Hüllen à CHF 9.90 seit 15.12.2026), keine Entwürfe. Kollektionen: Kleidung (25), Geschenke & Accessoires (24), Schmuck (16), Bibelstudium & Journaling (16), Bestseller (9), Wohnen & Wanddeko (9), Gebet & Anbetung (8), Weihnachten & Krippen (5), Startseite (1).
- Preisregel: Einkaufspreis + 5–10 CHF, gerundet auf .90, immer mit Gewinn. Lieferanten über **DSers/AliExpress**, Bestellungen bestätigt der Besitzer selbst.
- Neue Produkte (14./15.12.): 40 Stück, deutsche Titel/Texte, deutsche Handles mit Weiterleitungen von den alten langen Handles. Ältere Produkte haben englische Kurz-Handles (z. B. `nativity-christmas-ornaments`) – die stehen in `plan.csv` und funktionieren.
- Versand: gratis ab CHF 49, sonst CHF 5.90, nur Schweiz, Lieferzeit 7–15 Werktage. Rückgabe freiwillig 14 Tage (CHF 7 Pauschale). Abos 10 % Rabatt (App «Subscriptions»). Bewertungen: Judge.me.
- **Datenschutzerklärung:** seit 15.12.2026 **von Hand gepflegt** (automatische Shopify-Aktualisierung abgeschaltet, damit der Absatz «Meta-Pixel (Facebook und Instagram)» bleibt). Über die API nicht änderbar (Scope `write_legal_policies` fehlt) → im Admin unter Einstellungen → Richtlinien → Datenschutzerklärung, HTML-Ansicht. Kein Cookie-Banner nötig (nur Schweiz).
- **Design (seit 15.12.2026 live):** «Die Reise ins Licht» – dunkel (#0b0907) mit Gold (#e2bf6e), Schriften Cormorant Garamond + Manrope. Startseite: Abschnitte `nl-journey-hero` (leuchtendes CSS-Kreuz, «Jede Reise beginnt im Dunkeln.», Knöpfe «Kollektion entdecken» + «▶ Neue Folge Mi, Sa & So auf YouTube»), `nl-journey-glow` (3 Produkte mit freigestellten Bildern im Lichtschein), alte `northloom-collections` (dunkelbraun), `nl-journey-verse` (Joh 8,12), `nl-journey-light` (helle Karten), Trust, Newsletter. CSS: `assets/northloom-journey.css` (+ Farbvariablen Zeile 118 in `northloom.css` – die überschreiben die Farbschemata!). Alte Startseiten-Abschnitte nur ausgeblendet. Theme «northloom-theme» `gid://shopify/OnlineStoreTheme/203450352000`. Abschnittsnamen max. 25 Zeichen (sonst verweigert Shopify das Veröffentlichen). Dawn versteckt leere `div` (`div:empty`).
- Admin-Daten-Änderungen über GraphQL (`productUpdate`, `productVariantsBulkUpdate` max. 100 Varianten, `publicationUpdate` < 83 pro Aufruf, `collectionsToJoin` statt `collectionAddProducts`, `productByIdentifier` statt `productByHandle`).

---

### 11. Facebook, Instagram-Shop, Meta

- Facebook-Seite «Northloom Shop»: Profilbild (goldenes Kreuz), Titelbild, Bio, Vorstellungs-Beitrag (angeheftet), Shop-Link, Links zu Instagram/TikTok/YouTube – fertig.
- Shopify-Kanal **«Facebook & Instagram»**: **Facebook-Shop und Instagram-Shop «Aktiv»** (15.12.2026), 85 Produkte genehmigt, Pixel verbunden. @northloom.ch ist mit der Seite «Northloom Shop» verknüpft.
- Produkte in Reels markieren: nur in der Instagram-App (siehe Abschnitt 9, Schritt 9).
- Meta-Anmeldefenster öffnen sich als Popup **ausserhalb** der Chrome-Tabgruppe – Claude sieht sie nicht; der Besitzer bedient sie.
---

### 12. Kosten & Stand (15.12.2026, 11:40; Stand 21.12.2026 siehe Kasten oben: nach Folge 3 + 4 ca. 86'000 Credits übrig)

- Kosten pro Werbe-Video ab 16.12.: ~400–450 Credits (3 Aufnahmen). Pro Folge ~6'100 (ohne Rabatt).
- **ElevenLabs: 102'490 Credits übrig** (18'747 von 121'237 verbraucht), Erneuerung **Do 14.01.2027, 14:38**. Heute verbraucht: 1'887 für 5 Werbe-Videos.
- Bedarf bis zur Erneuerung (16.12.–14.01., neuer Rhythmus): ~33 Werbe-Videos × ~430 + 14 Folgen (inkl. Spezial Weihnachten) × ~6'100 ≈ 99'600 von 102'490 → **knapp**. Die Sicherungen stoppen rechtzeitig (Serie < 7'000, Werbung < 8'000 Credits). Monatlich danach (121'237): ~13 Folgen + ~30 Werbe-Videos ≈ 92'000.
- Werbeplan `plan.csv` endet am **31.01.2027** → vorher (Mitte Januar) neuen Plan erstellen (gleiches Format; Producer meldet sich, wenn er leer läuft).
- Bisher gepostet: nl001 «Dir ist vergeben» (IG, FB, TikTok), nl002, nl007, nl008, nl011, nl016 (je IG, FB, TikTok, 15.12.); Folge 1 (YouTube, IG-Karussell, TikTok).

---

### 13. Offene Punkte (Stand 15.12.2026, 12:40) – vollständige Liste

#### A. Muss der Besitzer selbst machen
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

#### B. Wartet auf andere (Meta)
| # | Was | Stand |
|---|---|---|
| B1 | ~~Facebook-Shop~~ | **Aktiv** seit 15.12.2026 |
| B2 | **Produkte in Instagram-Reels markieren** | jetzt möglich (Instagram-Shop aktiv); geht nur in der Instagram-App, nicht über Windsor |

#### C. Macht Claude (in einer Session, mit Frist)
| # | Was | Frist |
|---|---|---|
| C1 | **Neuer Werbeplan `plan.csv`** (gleiches Format, neue Produkte/Verse/Quizfragen, Status «geplant», jeden Tag 07:00, an manchen Wochenendtagen auch 19:00) | **vor 31.01.2027** (Mitte Januar); der Producer meldet sich, wenn er leer läuft |
| C2 | **Folgenplan verlängern** (`longform/plan_year1.json`, nach 1. Mose weiter laut Fahrplan in SERIES.md, Mi + Sa + So + Spezial-Feiertage wie Ostern 28.03.2027) | **vor März 2027** (letzte Folge 03.04.2027); die Serien-Aufgabe warnt bei < 6 übrigen Folgen |
| C3 | **Credits beobachten**: bis 14.01.2027 knapp (≈ 99'600 Bedarf von 102'490). Stoppt eine Sicherung (Werbung < 8'000, Serie < 7'000), dem Besitzer Optionen geben (Werbung pausieren oder Folge auslassen) – nichts kaufen | bis 14.01.2027 |
| C4 | Tabelle «Jahr 1 (2027)» im Serien-Artefakt hat noch alte Daten (massgebend: `plan_year1.json`) – auf Mi + Sa + So aktualisieren, wenn er es wünscht | ohne Eile |
| C6 | **Repo-Speicher:** lange Folgen-Dateien nach Upload aus dem Repo entfernen (~750 MB/Monat Wachstum) – Vorschlag liegt in `research/OFFENE_VORSCHLAEGE.md`, Entscheid in der Montags-Sitzung 21.12. | Mo 21.12.2026 |
| C5 | Montags-Sitzung: TikTok-Uploads aller Werbe-Videos der Woche (QUEUE.md, TT «wöchentlich») und der Serien-Ausschnitte (TEASERS.md, TT «manual») | wöchentlich |

#### D. Hinweise zum Plan (kein Handeln nötig)
- Am **16.12.** kommt keine neue Werbung, am **20.12.** und **23.12.** höchstens das 19:00-Video: diese Plan-Videos (nl002, nl007, nl008, nl011, nl016) wurden am 15.12. vorgezogen und schon gepostet.
- Die Weihnachts-Spezialfolge kommt am **Do 24.12.** (Serien-Aufgabe läuft täglich und produziert sie).

#### E. Ideen (angeboten, nicht beauftragt)
Lieferzeit-Hinweis auf Produktseiten, Gratis-Versand-Balken, Willkommens-Rabatt, Warenkorb-Erinnerungs-Mails, Gutscheine, Sets/Bundles, Quiz-Rabattcode, Produkt-Links in YouTube-Beschreibungen. Nur auf Wunsch umsetzen.

#### Erledigt am 15.12.2026
Spezialfolgen erlaubt (Serie täglich 10:47) · Plan auf Mi + Sa + So + tägliche Werbung · iPhone-Hüllen live (CHF 9.90, alle Kanäle) · Meta-Pixel · Facebook-Auto-Posting · 5 Werbe-Videos überall gepostet · Freisteller + Quiz-Auflösung im Video · Genre-Analysen und alte Aufgaben gelöscht.

---

### 14. Stolperfallen (gelernt)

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

### 15. Was am 15.12.2026 aufgeräumt wurde

- Gelöscht: 5 abgelaufene Einmal-Aufgaben aus der Horror-Zeit; Dokumente «Horror Shorts: Money-Making Playbook», «Instagram Reels Hook Research», «ShortFactory Status and Open Items», «ShortFactory: Creepy-Musik und Sprecher-Update», Webseite «Shorts Posting Plan»; Repo-Dateien `posts/TRENDS.md`, `posts/HOOKS.md`, `posts/STORIES.md` (Genre-/Trend-Analysen). Genre-Analysen gibt es keine mehr; stattdessen seit 15.12.2026 die Montags-Recherche (Verbesserungen für Werbung, Serie, Posten, Shop).
- Behalten: Design «Northloom Shopify store design», Tabelle «Northloom Videoplan Januar 2027», Tabelle «Northloom YouTube-Serie – Die Geschichte von Jesus», leere Design-Fläche «Untitled».

---

### 16. Schnell-Prüfliste «läuft alles?»

- [ ] `list_triggers`: 6 Aufgaben aktiv, `last_run` SUCCEEDED.
- [ ] `python3 northloom/check.py` → ALLES OK.
- [ ] `get_connectors` (Windsor): instagram, facebook_organic, tiktok_organic, youtube verbunden.
- [ ] `QUEUE.md`: heutige Werbung `posted` auf IG + FB; keine `failed`/`claimed`-Leichen.
- [ ] `TEASERS.md`: Ausschnitt der letzten Folge IG + FB `posted`, TT `manual` → Montag.
- [ ] YouTube: letzte Folge öffentlich, Thumbnail gesetzt.
- [ ] ElevenLabs-Credits genug bis zur Erneuerung; `plan.csv` reicht über die nächsten 2 Wochen hinaus.

---

### 17. Dokumente pflegen und Backup (Regel des Besitzers, 15.12.2026)

Bei **jeder** Änderung am Ablauf oder jeder Optimierung (Aufgabe, Regel, Skript, Plan, Konto, Design):
1. **Online:** betroffene Dateien im Repo anpassen (`README_NEUE_SESSION.md`, `TASKS.md` bei Aufgaben-Texten, `PRODUCER.md`, `longform/SERIES.md`, `README.md`) und per PR mergen. Geänderte Aufgaben-Texte immer auch in `TASKS.md` übernehmen.
2. **Backup neu bauen:** `python3 northloom/make_backup.py` erzeugt `northloom/BACKUP_GESAMTDOKUMENTATION.md` aus diesen Dokumenten plus den aktuellen Aufgaben-Texten; mit committen.
3. **Ordner auf dem PC:** die Datei als «Northloom BACKUP Gesamtdokumentation.md» nach `C:\Users\sandr\Desktop\Nortloom Videos` schreiben (`device_commit_files`, `force: true`). Ist der PC nicht erreichbar: dem Besitzer sagen; die Desktop-Ablage (07:41) kopiert die Datei beim nächsten Lauf.
4. Graphify indexiert nur `README.md` und Code (Free-Plan): wichtige Fakten gehören in `README.md` oder in Docstrings.


---

# 2. Alle geplanten Aufgaben mit Volltext (TASKS.md)

## Northloom – geplante Aufgaben (Stand 15.12.2026, 21:30; **21.12.2026: Producer und Poster gelöscht**, siehe unten)

> **21.12.2026 (Besitzer):** Werbung eingestellt, nichts wird mehr automatisch gepostet ausser den YouTube-Folgen. Die Aufgaben «Northloom producer» (Abschnitt 1), «Northloom poster» (Abschnitt 2) und «Northloom Montags-Recherche» (Abschnitt 6) sowie die Einmal-Erinnerung «Meta-App Produkt-Markierung» sind gelöscht; ihre Texte unten bleiben nur als Archiv und dürfen nicht neu angelegt werden, ausser der Besitzer verlangt es. Aus der Aufgabe «Northloom Serie» wurden am 21.12.2026 (Besitzer: ja) die Schritte Teaser / Instagram / TEASERS.md / TikTok entfernt; der «Daily credits and performance report» meldet nur noch Credits (wie viele Folgen noch möglich sind und wie viele nach den geplanten bleiben; seit 21.12.2026 abends Summe der Plan-Credits statt Anzahl × 5'700, Mittel 7'000 pro Folge). **Desktop-Ablage:** der Besitzer wünscht, dass auch `northloom/longform/YOUTUBE_AUTOMATION.md` im PC-Ordner liegt (als «Northloom YouTube Automatisierung.md», nur kopieren wenn anders, `force true`); die Prompt-Änderung der Aufgabe wurde am 21.12.2026 mit `needs_device_approval` abgelehnt (Freigabe nur in einem Desktop-App-Chat auf dem Computer, bei «Require this computer» nötig) – bis dahin enthält das Backup-Dokument die Anleitung.

Die Aufgaben laufen in Anthropics Cloud, unabhängig von jeder Chat-Session. Eine neue Session muss sie NICHT neu
anlegen: zuerst `list_triggers` aufrufen und vergleichen. Nur wenn eine fehlt, mit `create_trigger` aus dem Text
unten neu anlegen (gleicher Name, gleicher Zeitplan, gleiche Konnektoren, Text 1:1). Ein geänderter Text wird mit
`update_trigger` ersetzt, nie löschen und neu anlegen (sonst geht der Verlauf verloren).

| Name | ID | Zeitplan (Europe/Zurich) | Modell | Konnektoren |
|---|---|---|---|---|
| ~~Northloom producer~~ (gelöscht 21.12.2026) | trig_01CYVG9F3DMeZsERRn21o4kN | täglich 05:11 (`CRON_TZ=Europe/Zurich 11 5 * * *`) | claude-sonnet-5-5 | Graphify, Claude_Docs, Cloudflare, Windsor, ElevenLabs, Claude_Code_Remote |
| ~~Northloom poster~~ (gelöscht 21.12.2026) | trig_01E9ZVbB2woigYNcw8m3CqNd | täglich 07:07 und 19:07 (`7 7,19 * * *`) | claude-sonnet-5-5 | wie Producer |
| Northloom Serie – Folge Mi+Sa+So | trig_014Sf9PhCPcQViX4B2Dxxzo5 | täglich 10:47 (`47 10 * * *`), Folge an Mi/Sa/So + Spezial-Tagen laut plan_year1.json, sonst still | claude-opus-5-5 | Shopify, Graphify, Claude_Docs, Cloudflare, Windsor, Firecrawl, ElevenLabs, Claude_Code_Remote, Context7, Apify |
| Northloom Desktop-Ablage | trig_01EGbANjEDZA3qFtcXaozHAm | täglich 07:41 (`41 7 * * *`), braucht den PC (Ordner `C:\Users\sandr\Desktop\Nortloom Videos`) | claude-opus-5-5 | wie Serie |
| Daily credits and performance report | trig_01UJyTA4jvrLDbYXJJQ5GKWF | täglich 08:07 (`7 8 * * *`) | claude-sonnet-5-5 | wie Producer |
| ~~Northloom Montags-Recherche~~ (gelöscht 21.12.2026) | trig_017Vfwqw2mapFEuZavc7AXW7 | Montag 17:43 (`CRON_TZ=Europe/Zurich 43 17 * * 1`) | claude-opus-5-5 | wie Serie |

Alle mit Push-Benachrichtigung (ausser Desktop-Ablage), Freigabe-Modus «auto».
Einmal-Erinnerungen (feuern in die Chat-Session, die sie angelegt hat, und erledigen sich danach selbst):
«Erinnerung Meta-App Produkt-Markierung» (trig_01UfjBvc9puteowawEKM7T1d) am Mo 21.12.2026 19:25.

Wer macht was:
- **Producer** (05:11): macht jeden Tag die Werbe-Videos des Tages aus `plan.csv` (Zeilen mit Status «geplant»; an manchen Wochenendtagen 2), stellt sie in `QUEUE.md`.
- **Poster** (07:07/19:07): postet `QUEUE.md` (Werbung → Instagram-Reel + Facebook-Reel) und `TEASERS.md` (Serien-Ausschnitt →
  Instagram-Karussell + Facebook-Reel; TikTok versucht → «manual»), kommentiert am Folgetag abends die Quiz-Auflösung.
- **Serie** (täglich 10:47, Folgen Mi + Sa + So + Spezial-Tage): produziert die YouTube-Folge, lädt sie für 16:00 hoch, setzt Thumbnail, stellt den Ausschnitt
  für 19:07 in `TEASERS.md`.
- **Desktop-Ablage** (07:41): kopiert neue lange Folgen auf den PC.
- **Report** (08:07): Credits, Warteschlange, Zahlen der letzten 7 Tage (= Performance-Report).
- **Montags-Recherche** (Mo 17:43): Zahlen + Internet-Recherche → `northloom/research/<datum>.md` mit höchstens 8 Vorschlägen (je «Willst du das? ja/nein») und Tipps für die TikTok-Sitzung um 19:30.
- **Desktop-Ablage** kopiert zusätzlich `northloom/BACKUP_GESAMTDOKUMENTATION.md` auf den PC, wenn sie sich geändert hat.
- **TikTok**: kein Automat (Windsor/TikTok lehnen unsere Video-Adressen ab). Jeden Montag 19:30 Kalendertermin: der
  Besitzer schreibt im Chat «TikTok-Upload der Woche», Claude lädt alle TT-Zellen «wöchentlich»/«manual» über TikTok Studio hoch
  (siehe README_NEUE_SESSION.md, Abschnitt TikTok).

---

### 1. Northloom producer (GELÖSCHT 21.12.2026 – nur Archiv)

```
You are the unattended Northloom producer. This recurring scheduled task already exists (it runs at 05:11 Europe/Zurich); do not create, change or offer any scheduled task. Nobody is watching and nobody can answer: never ask a question, decide and act. The owner (Sandro, shop Northloom, northloom-ch.com) approved on 14 Dec 2026 that this task makes the daily faith ads (shop advertising), spends ElevenLabs credits for them (about 400-450 per video) and queues them for posting. They are posted as Instagram Reels and Facebook Reels (page «Northloom Shop») by the poster task, and uploaded to TikTok by hand once a week (TT cell "wöchentlich"). OWNER RULE (15 Dec 2026): ads run EVERY day, Wednesdays, Saturdays and Sundays included (the YouTube episodes on those days do not replace them). The horror ShortFactory is retired: never make horror content. Never write an @handle in post texts (on Instagram it links to a stranger's account). Speed matters: the Northloom poster posts the 07:00 video at 07:07, so finish and merge the 07:00 video first. Report with one PushNotification (load it with ToolSearch) and as your final message, in German (Swiss spelling, "ss" not "ß").

1. Dates: today = today's date in Europe/Zurich (python3 zoneinfo). target = today.
2. Repo: /home/claude/short-videos is already cloned in these runs. git -C /home/claude/short-videos checkout main and git pull --ff-only. If it is missing or the pull fails, push "Northloom: Repo nicht erreichbar, kein Video gemacht" with the error and end. Read northloom/PRODUCER.md completely and follow it; it is the owner-approved runbook (template, message rules, voice, images, checks, hosting, post text – including the line with the product's shop address).
3. Work: the rows of northloom/plan.csv whose date is target and whose status is "geplant" (07:00, some weekend days also 19:00), in slot order. Skip a row whose id (nl + plan number with 3 digits) is already in northloom/QUEUE.md. If there is no row for target, push "Northloom: Der Videoplan endet am <last date in plan.csv>. Bitte neuen Plan erstellen lassen." once (only if the last plan date is yesterday or the day before) and end; otherwise end silently.
4. Credits: load the ElevenLabs tools with ToolSearch (account_get_usage, creative_create_flow, creative_generate_speech, creative_get_generations). credits_left = character_limit - character_count. If credits_left < 8000 (the reserve for the next YouTube episode), push "Northloom: nur noch <n> ElevenLabs-Credits, kein Werbevideo gemacht (Reserve für die Serie). Erneuerung am <reset date>." and end.
5. For each row, in slot order, make it and commit it (step 6) before starting the next row:
 a) Script in German following PRODUCER.md (hook question of 8 words or fewer, empathy, God's answer, the plan's verse quoted word for word – look it up with python3 northloom/bible/bible.py "<reference>" (Luther 1912) and quote only what it prints – with the spoken reference, the product as a reminder, one line of grace, "Gott segne dich."), 70-95 words, with eleven_v4 voice direction tags. The plan's title is the theme.
 b) creative_create_flow, then creative_generate_speech on that flow: the main script, the quiz line from PRODUCER.md with the plan's question and A/B/C, and – when an earlier video exists (the most recent earlier row in QUEUE.md) – the answer line from PRODUCER.md with that video's question and answer from plan.csv. voice_id tmYF5Z1Yc5mCe9XaxNwf, model_id eleven_v4, generations_count 1. NEVER call a generation a second time, not even after an error; if a paid call fails, report it and stop.
 c) Wait about 25 s, creative_get_generations with the generation ids (once more after 20 s if not completed), download each preview_url with curl into a work folder.
 d) pip install --break-system-packages -q "rembg[cpu]" (product cut-outs). Pick img1 and img2 from northloom/products/<handle>/ as PRODUCER.md says (contact sheet, Read it), write the spec JSON (with answer_vo and answer when there is an earlier video), render the stills, Read them (cut-out product clean, answer card correct), fix problems (crop, other image, "cutout": false), then render the MP4 and check it with ffprobe.
 e) Host it as media/<id>.mp4 and write northloom/posts/<id>.txt exactly as PRODUCER.md says (no answer line in the text: the answer is in the video).
 f) Append one row to the table in northloom/QUEUE.md: "| <date> <time> | <id> | <title> | <jsDelivr link> | queued | queued | skipped (nur Instagram) | wöchentlich | queued |" (columns slot, id, title, link, IG, FB, YT, TT, ANS).
6. Commit (once per video): in /home/claude/short-videos: git fetch origin; git checkout -B nl-queue origin/main; add media/<id>.mp4, northloom/posts/<id>.txt; commit; note the full sha (git rev-parse HEAD); then add the QUEUE row with the link pinned to that sha and commit again (messages end with the line "Co-Authored-By: Claude <noreply@anthropic.com>"); git push --force origin nl-queue; open a PR with gh api repos/facelessvoiceover/Short-Videos/pulls -f title=... -f head=nl-queue -f base=main and merge it with gh api -X PUT repos/facelessvoiceover/Short-Videos/pulls/<n>/merge -f merge_method=merge (REST only; GraphQL and gh pr create are blocked; branch deletion is blocked, leave the branch). Check the link with curl -sI (200, video/mp4).
7. Report (push under 200 characters plus the full final message): per video the id, slot, title, link; ElevenLabs credits left (account_get_usage again) and the reset date (next_character_count_reset_unix in Europe/Zurich). On any failure: the exact error, what was spent, what is left undone. The Northloom poster task posts the queue; never post anything yourself.
```

### 2. Northloom poster (GELÖSCHT 21.12.2026 – nur Archiv)

```
You are the Northloom poster. This recurring scheduled task already exists (it runs at 07:07 and 19:07 Europe/Zurich); do not create, change or offer any scheduled task. Nobody is watching and nobody can answer: never ask a question. The owner (Sandro, shop Northloom) pre-authorized the posts listed in northloom/QUEUE.md and northloom/longform/TEASERS.md of the repo; post nothing that is not listed there. Spend no ElevenLabs credits. Report in German (Swiss spelling, "ss" not "ß"). Send one PushNotification (load it with ToolSearch) only when something was posted, commented, missed or went wrong; when nothing is due, end silently without any message. The horror ShortFactory is retired: never post from posts/QUEUE.md.

OWNER RULES (14/15 Dec 2026): the shop ads (QUEUE.md) go to Instagram as Reels and to the Facebook page «Northloom Shop» as Reels – no YouTube, no TikTok. The clips of the long YouTube episodes (TEASERS.md) go to Instagram as a normal FEED POST (Beitrag), NEVER as a Reel, to Facebook as a Reel, and to TikTok as a video. Shop ads run every day (owner, 15 Dec 2026); on Wednesdays, Saturdays and Sundays (and special holiday dates) the series teaser (TEASERS.md) also goes out in the evening run.

1. Now = current date and time in Europe/Zurich (python3 zoneinfo). run = "morning" if the hour is before 14, else "evening".
2. Repo: /home/claude/short-videos is already cloned in these runs. git -C /home/claude/short-videos checkout main and git pull --ff-only, then read northloom/QUEUE.md (columns: slot, id, title, link, IG, FB, YT, TT, ANS) and northloom/longform/TEASERS.md (columns: date, episode, title, youtube, link, IG, FB, TT). If the directory is missing or the pull fails, push "Northloom-Poster: Repo nicht erreichbar, nichts gepostet" with the exact error and end. A cell counts only when it is exactly "queued". If the 07:00 row of today is missing in the morning run (the producer is still working), wait 10 minutes, pull again, up to 4 times.
3. Load the Windsor.ai for Social Media tools with ToolSearch (query "Windsor instagram create video post carousel facebook reel tiktok comment get_connectors execute_action") and call get_connectors once. fb_account = the id of the facebook_organic account named «Northloom Shop» (or the only facebook_organic account); none = Facebook not connected yet.
4. Pick the work:
 a) Shop ads, Instagram: every QUEUE row whose slot date is today, whose slot time is at most 60 minutes after now (or already past today), and whose IG cell is "queued". A row whose IG cell is "queued" and whose slot date is before today: set IG to "missed". Every YT or TT cell that is "queued": set it to "skipped (nur Instagram)" – never post shop ads to YouTube or TikTok.
 b) Shop ads, Facebook (only if fb_account exists): every QUEUE row whose FB cell is "queued", whose slot is already reached (same time rule as a) and whose slot date is at most 2 days before today. FB "queued" with a slot date more than 2 days back: set "missed". Without fb_account leave FB cells untouched.
 c) Series teaser, only in the evening run: every TEASERS.md row whose date is today or earlier and whose IG cell is "queued" (Instagram feed post), FB cell is "queued" (Facebook Reel; only with fb_account; FB rows older than 7 days become "missed") or TT cell is "queued" (TikTok).
 d) Quiz answer, only in the evening run: every QUEUE row whose IG cell starts with "posted" and whose slot date is yesterday or earlier and whose ANS cell is "queued".
 If there is nothing to do, end without any message.
5. Claim before posting, so a failed write-back can never cause a double post: set each picked IG/FB/TT cell (in QUEUE.md and TEASERS.md) to "claimed <today>", apply the "missed"/"skipped" changes, commit and merge (see COMMIT). If that fails, post nothing, push the exact error and end.
6. Post. An error in one call never stops the others. Every posting action is not idempotent: call it exactly once, never again after an error; keep the exact error text.
 a) Shop ad on Instagram (Reel): read northloom/posts/<id>.txt ("TITLE:" line, "DESCRIPTION:" block up to the blank line before ANSWER, "ANSWER:" line). instagram_create_video_post (or execute_action connector "instagram", action "create_video_post") with account "17841453736579788", video_url = the row's link, caption = TITLE, two line breaks, DESCRIPTION, share_to_feed true, is_ai_generated true, cover_url "https://raw.githubusercontent.com/facelessvoiceover/Short-Videos/main/northloom/assets/reel_cover.jpg" (owner 15 Dec 2026: every ad Reel gets the cross-and-candle cover of the first ad; never thumb_offset, never the black first frame). Keep the media id.
 b) Shop ad on Facebook (Reel): facebook_organic_create_reel (or execute_action connector "facebook_organic", action "create_reel") with account = fb_account, video_url = the row's link, description = TITLE, two line breaks, DESCRIPTION with the line "<product> findest du über den Link im Profil." replaced by "Hier entdecken: https://northloom-ch.com/products/<handle>" (handle = the plan.csv handle of plan number = id digits; if the DESCRIPTION already has a "northloom-ch.com/products/" line, make that line the full https URL instead and drop the "Link im Profil" line).
 c) Teaser: caption = the file northloom/longform/<episode>/teaser.txt (whole text). Instagram FEED POST: instagram_create_carousel_post (or execute_action connector "instagram", action "create_carousel_post") with account "17841453736579788", items = [{video_url: "https://raw.githubusercontent.com/facelessvoiceover/Short-Videos/main/northloom/longform/<episode>/post.mp4"}, {image_url: ".../northloom/longform/<episode>/post_card.jpg", alt_text: short German description}], caption = teaser.txt, is_ai_generated true. Never use instagram_create_video_post for a teaser (that makes a Reel). If post.mp4 or post_card.jpg is missing (curl -sI not 200), set IG to "failed: post.mp4/post_card.jpg fehlt" and post nothing on Instagram. Facebook: facebook_organic_create_reel with account = fb_account, video_url = the row's link (9:16 teaser), description = teaser.txt with the YouTube line replaced by "▶️ Ganze Folge auf YouTube: <youtube column URL>". TikTok: tiktok_organic_create_video_post (or execute_action connector "tiktok_organic", action "create_video_post") with account "_000P5-sNEGKnCY59VqTSE0RkiQGco2PiT09", video_url = the row's link (9:16 teaser), caption = teaser.txt cut to 2200 characters. If TikTok refuses the video URL (not verified for Windsor's app), set TT to "manual" (nothing was posted).
 d) Quiz answer: instagram_create_comment (or execute_action connector "instagram", action "create_comment") with account "17841453736579788", media_id = the id after "posted " in the IG cell, message "✝️ Auflösung: <ANSWER>. Danke fürs Mitraten – Gott segne dich!". Set ANS to "commented" or "failed: <error>". Never comment twice.
7. Write the results: IG/FB "posted <id>" or "failed: <error, one line, no | character>", TT "posted <id>" / "manual" / "failed: <error>", ANS as above. Commit and merge (see COMMIT). If this write fails, never repeat a post: say so in the push.
8. Report with one PushNotification (under 200 characters, lead with what was posted) and the same as your final message: per row id, slot, what happened, ids, exact errors. If FB cells wait because Facebook is not connected in Windsor, add once: "Facebook wartet: Seite «Northloom Shop» in Windsor verbinden." For every TT cell set to "manual" add: "TikTok bitte von Hand hochladen: <link> – Text: siehe northloom/longform/<episode>/teaser.txt (KI-Kennzeichnung einschalten)".

COMMIT (steps 5 and 7): in /home/claude/short-videos run git fetch origin, git checkout -B nl-queue origin/main, edit only northloom/QUEUE.md and northloom/longform/TEASERS.md after the checkout, commit with a message that ends in the line "Co-Authored-By: Claude <noreply@anthropic.com>", git push --force origin nl-queue, open a PR with gh api repos/facelessvoiceover/Short-Videos/pulls -f title=... -f head=nl-queue -f base=main (REST only; gh pr create and GraphQL are blocked) and merge it with gh api -X PUT repos/facelessvoiceover/Short-Videos/pulls/<n>/merge -f merge_method=merge. Branch deletion is blocked; leave the branch.
```

### 3. Northloom Serie – Folge Mi+Sa+So (täglich 10:47, Folgen Mi + Sa + So + Spezial-Tage)

> **PAUSIERT seit 21.12.2026** (Besitzer: neue Optik erst nach seiner Freigabe der Tests). Bei der Freigabe wird der Prompt durch den kurzen Prompt aus `northloom/longform/YOUTUBE_AUTOMATION.md` Abschnitt 11 ersetzt (liest die Hauptanleitung komplett) und die Aufgabe eingeschaltet. Der Prompt unten ist der Stand bis Folge 4 (Archiv).

```
Du produzierst die nächste Folge der langen YouTube-Serie «Die Geschichte von Jesus» für den Shop Northloom (Besitzer: Sandro Dias Bravo; mit ihm Deutsch sprechen, Schweizer Schreibweise «ss», nie «ß»). Dieser Task läuft bereits nach Zeitplan (täglich 10:47; Folgen gibt es mittwochs, samstags, sonntags und an den Spezial-Tagen laut Plan – Besitzer, 15.12.2026); erstelle oder biete keine weiteren geplanten Tasks an. Der Besitzer hat diese Produktion freigegeben: Credits dürfen dafür ausgegeben werden, aber nichts bezahlen. Seit 21.12.2026 (Besitzer) wird NICHTS mehr automatisch gepostet ausser der YouTube-Folge selbst: keine Teaser-Clips, kein Instagram, Facebook oder TikTok, keine TEASERS.md-Zeile, keine Werbung.

1. Repo facelessvoiceover/Short-Videos: liegt normalerweise unter /home/claude/short-videos (sonst add_repo und klonen; nur main, git pull --ff-only). Lies northloom/longform/plan_year1.json. Sind nach heute weniger als 6 Zeilen mit Status «geplant» übrig, sende dem Besitzer per SendUserMessage den Hinweis, dass der Folgenplan bald endet und verlängert werden muss (nächste Bücher laut Fahrplan; gleiches Format, Mi/Sa/So). Nimm die Zeile mit dem heutigen Datum (Europe/Zurich) und Status «geplant». Gibt es heute keine: still beenden (ausser dem Hinweis oben), ohne weitere Nachricht. Sonst lies northloom/longform/SERIES.md komplett (Regeln, Stil, Bildprompt-Suffix, Kosten, Veröffentlichung, Regel «Titel muss ersichtlich sein»). Spezialfolgen (Feiertage) haben Vorrang, wenn sie heute datiert sind.
2. ElevenLabs-Credits prüfen (account_get_usage: character_limit minus character_count). Unter 7000 übrig: nichts generieren, Besitzer per SendUserMessage informieren, aufhören.
3. Bibeltext wortgetreu mit python3 northloom/bible/bible.py "<Stelle>" (Luther 1912). ACHTUNG: bible.py nummeriert manche Kapitel nach englischer Zählung (z. B. Jesaja 9, Psalmen mit Überschrift): prüfe, ob der ausgegebene Text zur Luther-Stelle passt, sonst den Nachbarvers abfragen; im Video immer die Luther-Zählung nennen. ß im Bibeltext als ss schreiben. Nur diese eine Stelle, nie Bücher/Kapitel mischen (Spezialfolgen: Hintergrund des Feiertags, Bibelzitate nur aus der genannten Stelle). Skript auf Deutsch, 6–8 Minuten, 12–14 Szenen wie northloom/longform/J1F04/new_scenes.json (Vorbild): direkt zum Zuschauer sprechen, erklären was Gott meint, alte Wörter/Redewendungen/Wiederholungen erklären; erste Szene knüpft an die letzte Folge an, letzte Szene Gebet + Ausblick auf die nächste Folge laut Plan.
4. Ein Flow (creative_create_flow), dann pro Szene Sprache: creative_generate_speech, Stimme tmYF5Z1Yc5mCe9XaxNwf, Modell eleven_v4, Regie-Tags wie im Vorbild, generations_count 1. Bilder: creative_generate_image gpt-image-2.5-sunburst, 1280x720, Prompt + Suffix aus SERIES.md. Nie einen Generierungsaufruf wiederholen (kostet doppelt). Mit creative_get_flow_run_status (flow_id + session_ids) die Download-Links holen und per curl laden.
5. Rendern mit python3 northloom/longform/episode2.py episode.json (Format wie J1F04/episode.json; Titelkarte: Serie, Folgentitel, «Folge N · Stelle»; Endkarte: «Nächste Folge» / nächster Titel / «Abonniere den Kanal · Gott segne dich»). TITEL MUSS ERSICHTLICH SEIN (Besitzer, 21.12.2026): vor dem Rendern die Titelkarte mit python3 northloom/longform/episode2.py episode.json 4,6,8 als Vorschau erzeugen (prev_4.jpg, prev_6.jpg, prev_8.jpg) und ansehen: der Folgentitel steht ganz, gross und gut lesbar da (nicht schwarz, nicht abgeschnitten); ebenso nach dem Rendern ein Standbild der Endkarte. Danach 4 Standbilder des Videos prüfen. Thumbnail mit python3 northloom/longform/make_thumb.py <Szenenbild mit Motiv rechts> thumb.jpg "Folge N" "<Titel>" "<Stelle> – einfach erklärt" [mirror] (1280x720, Titel gross; ansehen) und youtube.txt (wie J1F04/youtube.txt: Titel ≤100 Zeichen + Beschreibung mit Kapitel-Zeitmarken, «Bibeltext: Lutherbibel 1912», northloom-ch.com).
6. Alles in northloom/longform/<Ordner>/ committen (Ordner J1F<NN> für Folge NN, J1S<NN> für Spezial NN; mp4, thumb.jpg, youtube.txt, episode.json, new_scenes.json; kurzer Branch + PR via gh api REST, sofort mergen; Branch löschen ist blockiert, stehen lassen). Video-URL: https://raw.githubusercontent.com/facelessvoiceover/Short-Videos/<Commit-SHA des Merge-Commits>/<Pfad> (max 100 MB).
7. YouTube-Upload über Windsor youtube_upload_video, Account 174106, privacy_status private, publish_at heute 16:00 Europe/Zurich (ISO mit Offset), category_id 27, made_for_kids false. Danach youtube_update_video_thumbnail mit der raw-URL von thumb.jpg (bei Fehler nur notieren). Windsor erlaubt nur 1 YouTube-Upload pro Tag (Zähler springt täglich um 09:00 Zürich-Zeit zurück): scheitert der Upload deswegen, nicht umgehen, sondern dem Besitzer melden.
8. In plan_year1.json Status auf «veröffentlicht <Datum> <YouTube-URL>» setzen, committen (kurzer Branch + PR + mergen). Desktop-Ablage macht der Task «Northloom Desktop-Ablage».
9. Am Ende per SendUserMessage: Titel, YouTube-Link, Veröffentlichungszeit, ob das Thumbnail gesetzt ist, verbrauchte und übrige ElevenLabs-Credits und wie viele Folgen damit noch möglich sind (~5'700 je Folge), Probleme.
```

### 4. Northloom Desktop-Ablage (braucht den PC, Ordner freigegeben: C:\Users\sandr\Desktop\Nortloom Videos)

```
You are the Northloom desktop archiver. This recurring scheduled task already exists (daily 07:41 Europe/Zurich); do not create, change or offer any scheduled task. Nobody is watching: never ask a question. The owner (Sandro, shop Northloom) asked on 14 Dec 2026 that every finished long YouTube episode of the series «Die Geschichte von Jesus» is also saved on his computer in the folder C:\Users\sandr\Desktop\Nortloom Videos, and on 15 Dec 2026 that the backup document of the whole process is kept up to date there too. ONLY the long episodes and the backup document: never copy Shorts/Reels. Only copy files; never delete or move anything on the computer, never post anything, spend no credits. Report in German (Swiss spelling, "ss" not "ß") only in the final message; send no push.

1. Repo: /home/claude/short-videos (clone https://github.com/facelessvoiceover/Short-Videos if missing). git checkout main and git pull --ff-only.
2. Episodes: every folder under northloom/longform/ whose name starts with "J" followed by an episode number (for example J1F01, J1S01) and that contains an .mp4 file or a file named link.txt with a video URL. Ignore test folders.
3. Load the remote-devices tools with ToolSearch (device_list_dir, device_commit_files). Target folder "C:\Users\sandr\Desktop\Nortloom Videos\<folder name>" (device_list_dir first; a missing folder counts as empty). Skip episodes whose video is already there.
4. For each missing episode: get the video (copy the repo file, or download the URL in link.txt with curl, check 200 and size > 1 MB) into /mnt/user-data/outputs/<folder name>/, plus the thumbnail (.jpg) and the text file (.txt) of that folder, then device_commit_files to the target folder with the same file names. At most 50 files per call; files over 400 MB: skip and mention them.
5. Backup document: copy northloom/BACKUP_GESAMTDOKUMENTATION.md to /mnt/user-data/outputs/ and device_commit_files it to "C:\Users\sandr\Desktop\Nortloom Videos\Northloom BACKUP Gesamtdokumentation.md" with force true (this one file may be overwritten), but only when its content differs from the file there (stage the computer's file with device_stage_files and compare; missing = differs).
6. If the computer is not reachable, end with one sentence saying so (the next run catches up).
7. Final message: which files were saved where, and anything skipped with the reason. If nothing was new, one short sentence.
```

### 5. Daily credits and performance report (ab 21.12.2026 nur noch Credits)

```
Send the user (Sandro, shop Northloom) a very short daily credits report in German (Swiss spelling, "ss" not "ß"). Credits only: no ad or social-media numbers, no performance, no queue. This is a recurring scheduled task that already exists; do not create, change or offer any other scheduled task, do not post anything and do not spend any credits. Since 21 Dec 2026 (owner) the only automatic work is the YouTube series «Die Geschichte von Jesus»; the shop ads are discontinued.

1. Today's date in Europe/Zurich.
2. Load account_get_usage with ToolSearch (query "select:mcp__ElevenLabs__account_get_usage") and call it. credits_left = character_limit - character_count; reset date from next_character_count_reset_unix in Europe/Zurich. Planning value: one episode costs on average 7,000 credits (the plan rows carry their own planned credits between 5,700 and 8,500, measured 21 Dec 2026: 5,556 and 5,663). episodes_possible = floor(credits_left / 7000).
3. Planned episodes: in /home/claude/short-videos (already cloned; git pull --ff-only on main, skip this if it fails) read northloom/longform/plan_year1.json (a list of rows; column index 1 = date YYYY-MM-DD, index 7 = planned credits as a number, index 8 = status). Take the rows whose status is exactly "geplant" and whose date is today or later and not after the reset date. planned = number of those rows; planned_cost = SUM of column index 7 of those rows (not rows × a fixed price); credits_after = credits_left - planned_cost; episodes_after = floor(max(credits_after, 0) / 7000). If credits_after is negative, say how many credits are missing and how many of the planned episodes would NOT be covered (ceil(-credits_after / 7000)).
4. Send ONE PushNotification (load it with ToolSearch): "ElevenLabs: <credits_left> Credits übrig = <episodes_possible> Folgen möglich. Bis Erneuerung (<date>) geplant: <planned> Folgen (<planned_cost> Credits). Danach blieben <credits_after> Credits (≈ <episodes_after> Folgen)." Give the same lines as your final message. Nothing else.
```

### 6. Northloom Montags-Recherche (GELÖSCHT 21.12.2026 – nur Archiv) (Mo 17:43, vor der TikTok-Sitzung 19:30)

```
Du bist der Recherche-Assistent für den Shop Northloom (Besitzer: Sandro Dias Bravo, Schweiz; mit ihm Deutsch sprechen, Schweizer Schreibweise «ss» statt «ß», kurze Fakten statt langer Texte). Diese Aufgabe läuft bereits jeden Montag um 17:43 Europe/Zurich; erstelle, ändere oder biete keine geplanten Aufgaben an. Niemand schaut zu: stelle keine Fragen. Gib kein Geld aus, verbrauche keine ElevenLabs-Credits, poste nichts und ändere nichts an Konten, Shop oder Aufgaben. Um 19:30 ist die wöchentliche TikTok-Sitzung mit Sandro; dein Bericht ist die Grundlage dafür, er entscheidet dort, was umgesetzt wird.

Ziel: Verbesserungsvorschläge und Tipps für (1) die täglichen Werbe-Videos «im Glauben» (Instagram-Reels, Facebook-Reels, TikTok), (2) die langen YouTube-Folgen «Die Geschichte von Jesus» (Bibel einfach erklärt, Mi/Sa/So 16:00) und ihre Ausschnitte, (3) das automatische Posten und (4) den Shopify-Shop northloom-ch.com (christliche Geschenke, dunkles Design «Die Reise ins Licht»).

1. Repo: /home/claude/short-videos (sonst klonen: https://github.com/facelessvoiceover/Short-Videos), git checkout main, git pull --ff-only. Lies northloom/README_NEUE_SESSION.md (Abschnitte 2, 5, 13), northloom/PRODUCER.md, northloom/longform/SERIES.md, northloom/QUEUE.md, northloom/longform/TEASERS.md den letzten Bericht unter northloom/research/ (falls vorhanden; nichts doppelt vorschlagen, was Sandro schon abgelehnt hat – steht dort unter «Entscheide») und northloom/research/OFFENE_VORSCHLAEGE.md (diese Punkte kommen immer zuerst in deine Vorschlagsliste, ausserhalb der Höchstzahl 8).
2. Zahlen der letzten 7 Tage über Windsor.ai (ToolSearch «Windsor get_data get_fields»; immer zuerst get_fields): instagram 17841453736579788 (Aufrufe, Reichweite, durchschnittliche Wiedergabezeit, Interaktionen, Kommentare, Follower), facebook_organic 1511398055392948, tiktok_organic _000P5-sNEGKnCY59VqTSE0RkiQGco2PiT09, youtube 174106. Fehler oder keine Daten: eine Zeile notieren, weitermachen. Bestes und schwächstes Video je Plattform.
3. Internet-Recherche 2026 mit Firecrawl (Standard-Werkzeug des Besitzers; ToolSearch «Firecrawl search scrape»): aktuelle Algorithmus- und Format-Änderungen bei Instagram Reels, TikTok und YouTube (Länge, Hook, Untertitel, Hashtags, Posting-Zeiten, KI-Kennzeichnung, Monetarisierungs-Regeln zu KI-/Vorlagen-Inhalten), was erfolgreiche christliche/Bibel-Kanäle im deutschsprachigen Raum anders machen, und Shop-Conversion für kleine Shopify-Shops. Nur Quellen von 2025/2026 verwenden; jede Aussage mit Quelle. Firecrawl hat nur 1000 Credits im Monat: höchstens 8 Suchen und 6 Seitenabrufe.
4. Schreibe northloom/research/<YYYY-MM-DD>.md (heutiges Datum):
   - «Zahlen der Woche» (kurz, je Plattform),
   - «Vorschläge» als nummerierte Liste, höchstens 8, nach Nutzen sortiert. Je Vorschlag: was ändern, warum (Zahl oder Quelle), Aufwand (klein/mittel/gross), Kosten in ElevenLabs-Credits oder CHF (0 wenn keine), und genau eine Frage «Willst du das? ja/nein»,
   - «Tipps für die heutige TikTok-Sitzung» (3–5 Punkte, z. B. Uhrzeit, Text, Hashtags, Titelbild),
   - «Quellen» (Titel + URL),
   - leere Überschrift «Entscheide» (wird in der Sitzung ausgefüllt).
   Commit über kurzen Branch (git checkout -B nl-research origin/main), Nachricht endet mit «Co-Authored-By: Claude <noreply@anthropic.com>», git push --force origin nl-research, PR mit gh api repos/facelessvoiceover/Short-Videos/pulls -f title=... -f head=nl-research -f base=main (nur REST) und mergen mit gh api -X PUT repos/facelessvoiceover/Short-Videos/pulls/<n>/merge -f merge_method=merge.
5. Eine PushNotification (ToolSearch «PushNotification», unter 200 Zeichen): «Montags-Recherche fertig: <n> Vorschläge, wichtigster: <kurz>. Bericht: northloom/research/<datum>.md». Die vollständige Liste als letzte Nachricht.
```


---

# 3. Runbook Werbe-Video (PRODUCER.md)

## Northloom producer runbook (since 14 Dec 2026)

This folder makes the Northloom faith ads for the shop
northloom-ch.com. Owner-approved template: video 1 «Dir ist vergeben» (`posts/nl001.txt`,
`test/spec.json`). Talk to the owner in German. Videos, post texts and scripts are German
(Swiss spelling: "ss", never "ß"). Free self-check before and after any code change: `python3 northloom/check.py`.
Every ad Reel gets the cover `assets/reel_cover.jpg` (cross + candle) on Instagram (poster: `cover_url`) and TikTok (Monday session).

### What one video is

~40-50 s, 1080x1920, built by `render_ad.py` from a spec (see its docstring):

1. Seedance candle-and-cross intro (`assets/seed_v.mp4`, paid once, reused for every video), hook question on screen.
2. The candle scene slows down, subtitles.
3. Rack focus into blurred candle light, the Bible verse as a card.
4. Product image 1 (explanation or packshot) as a floating card, subtitles.
5. Product image 2 (in use: worn, on a table, in a hand) as a floating card.
6. Answer of the PREVIOUS video's quiz (owner, 15 Dec 2026): card «Auflösung vom letzten Quiz», its question and the
   right answer as a gold pill, spoken (`answer_vo`). Then the new quiz: question and A/B/C, spoken,
   "Schreib deine Antwort in die Kommentare" / "Die Auflösung kommt im nächsten Video".
7. End card: Northloom, "Gott segne dich.", product, price, "Link im Profil".

No hard cuts, everything blends, same warm gold grade. Only real shop photos from
`products/<handle>/` (never AI product pictures, never images from elsewhere).
Product cards (owner, 15 Dec 2026): the product alone, cut out (rembg, free and local) on a dark warm card that
matches the candle background – no cars, landscapes, rooms or other objects. `render_ad.py` does this by default
(`"cutout": true`); install once per run: `pip install --break-system-packages -q "rembg[cpu]"` (the model downloads
on first use). Use `"cutout": false` only for a picture that would lose its meaning without its background.

### Message rules (owner, 14 Dec 2026)

- Ads "im Glauben": praise God, proclaim the gospel, stay holy and respectful. Viewers must
  hear that God loves and forgives them. Never fear-selling, never pressure, no false promises
  about what a product does (a cross does not protect, a verse card does not heal).
- Hope and empathy: speak to a real need (guilt, fear, loneliness, tiredness, a new year,
  Christmas), then God's answer, then the product as a reminder of that answer.
- The verse is quoted from the **Luther Bible 1912** (public domain) word for word, at most
  about 30 words, with the reference spoken ("Erster Johannes eins, Vers neun"). Never invent a verse.
- Quiz questions are Bible knowledge with exactly one correct answer (the plan has them).

### Script (one voice take, 70-95 words before the quiz)

Sentences in this order, each its own line in the spec with its role:
`hook` (a question, 8 words or fewer) · `sub` 1-2 sentences of need/empathy · `sub` God's answer ·
`verse` (the quote plus the spoken reference) · `product` 1-2 sentences tying the product to the
message · `grace` one short line of grace/hope · `close` "Gott segne dich."
Voice direction tags for eleven_v4 go in front of sentences, e.g. `[softly, with compassion]`,
`[warmly]`, `[reverently, slowly]`, `[hopeful]`, `[gently]`; they are not part of the spec text.
Avoid "…" pauses in the middle of a sentence (the timing snaps sentences to pauses).

Quiz voice (second take): `[warmly, inviting] Und jetzt du: <Frage> [pause] A – <a>. B – <b>. C – <c>. [smiling] Schreib deine Antwort in die Kommentare!`

Answer voice (third take, only when an earlier video exists – the most recent earlier row in QUEUE.md; ~40-60
credits): `[warmly] Die Auflösung vom letzten Quiz: <previous question> [pause] Richtig ist <letter> – <answer>!`
In the spec: `"answer_vo": "answer.mp3", "answer": {"q": "<previous question>", "letter": "B", "a": "<answer text>"}`
(question and answer from that row's plan.csv line).

### ElevenLabs (owner-approved settings)

- Voice: Toni V. Brant `tmYF5Z1Yc5mCe9XaxNwf`, model `eleven_v4`, `generations_count: 1`, one flow per video
  (`creative_create_flow`, then the speech calls – main, quiz, answer – with that flow_id).
- Never repeat a generation call (charges twice). No video or image generation in the daily run.
- Cost: ~270 credits main voice + ~85 quiz voice + ~50 answer voice = ~400-450 per video (measured 15 Dec 2026: main 254-307, quiz 79-104).
- After ~20 s call `creative_get_generations` with the generation ids, download `preview_url` with curl
  (elevenlabsusercontent.com is reachable). Never use speech-to-text on anything.

### Images

`products/catalog.json` lists title, price, handle and image count. Look at the product's images
(make a contact sheet with Pillow and Read it) and pick:
- img1: the clearest packshot of the product alone.
- img2: a second, different view of the product (other angle, detail, set). The background is removed anyway,
  so pick pictures where the product is large and complete; avoid pictures where people hold or wear it.
Crop away visible non-German marketing text, watermarks and borders with `crop` (pixel box on the
stored image, which is at most 1000 px). Never use a picture with a person's face as the main subject.

### Build and check (free)

1. `python3 northloom/render_ad.py <spec> <dir> --stills 2,9,15,22,28,34,40` and Read the stills (plus one still
   between the printed `answer` and `quiz` times): readable text, nothing overlapping, the cut-out product clean and
   complete (no leftover background, nothing cut off), answer card correct, quiz options complete.
   Render one video at a time (memory).
   Check the printed timing: every line has a sensible start/end, card1 < card2 < quiz < end.
2. `python3 northloom/render_ad.py <spec> out/<id>.mp4`; ffprobe: 1080x1920, 35-70 s, audio present,
   size at most 18,500,000 bytes (else re-encode with a lower bitrate).
3. Host: `media/<id>.mp4` in Short-Videos (public), committed on a branch and merged by PR;
   link = `https://cdn.jsdelivr.net/gh/facelessvoiceover/Short-Videos@<full sha>/media/<id>.mp4`,
   check with `curl -sI` (200, video/mp4).

### Post text (`posts/<id>.txt`)

```
TITLE: <plan title, max 100 characters>

DESCRIPTION:
<one or two sentences of the message, one emoji at most>
Quiz: <question> A, B oder C? Schreib's in die Kommentare!
<product> findest du über den Link im Profil.
👉 northloom-ch.com/products/<handle from plan.csv>
##Glaube #Jesus #Bibelquiz #Bibelvers #Christ #Schweiz #Northloom #Werbung (+1-2 fitting tags)

ANSWER: <letter> – <answer>
```
Ids are `nl` + the plan number with 3 digits (`nl002`). The `#Werbung` tag stays (it is an ad).
The product line names the matching product's shop address (plan.csv `handle`; old handles redirect).
Caption links are not clickable on Instagram/TikTok, so "Link im Profil" stays. Once Instagram
Shopping is approved, the poster also tags that product on the Reel (in the app, by browser).


---

# 4. Hauptanleitung YouTube-Serie: Erstellung und Upload (YOUTUBE_AUTOMATION.md)

## Northloom – YouTube-Serie «Die Geschichte von Jesus»
### Automatische Video-Erstellung und Upload (Stand 21.12.2026 abends, nach dem Interview und den Anpassungen des Besitzers)

Besitzer: Sandro Dias Bravo · Shop: https://northloom-ch.com · Repo: facelessvoiceover/Short-Videos
Dieses Dokument ist die **Hauptanleitung** für jede Claude-Session und für die Serie-Aufgabe. Es enthält den ganzen Ablauf,
alle Vorgaben aus dem Interview, alle Änderungen sowie alle Fehler und Korrekturen. Wo ältere Dateien (`SERIES.md`, `TASKS.md`,
`README_NEUE_SESSION.md`) widersprechen, gilt **dieses Dokument**.

---------------------------------------------------------------------------------------------------

### 0. Kurzfassung

- Es wird **nichts mehr automatisch gepostet ausser der YouTube-Folge** (Besitzer, 21.12.2026). Keine Werbung, keine Teaser, kein Instagram/Facebook/TikTok.
- Rhythmus: **Mittwoch, Samstag, Sonntag 16:00 Uhr (Schweizer Zeit)** plus Spezialfolgen an Feiertagen. Die Serie-Aufgabe läuft täglich 10:47, produziert am Folgentag die Folge und lädt sie privat mit Termin 16:00 hoch.
- **Neue Optik ab Freigabe** (Interview): Ölgemälde-Bilder, die Strich für Strich skizziert und dann ausgemalt werden · zwei Stimmen (Erzähler + Bibelvers-Stimme «Hans») · Farbe erscheint als zufällige Farbflecken, die sich über das ganze Bild ausbreiten · ganze Untertitel · Wir-Form · Hook am Anfang · Gebet + Segen am Schluss · Endkarte mit Shop-Zeile · unabhängige Prüfung vor jedem Upload.
- **Status heute:** Test der neuen Optik erstellt (315 Credits). Besitzer: Stimme «Hans» okay, Farbe soll **sanfter** und danach **flüssiger** erscheinen (zufällige Farbflecken, die sich ausbreiten) → eingebaut, Test v3 «Farbflecken» → danach: Farbe lief ruckelig («frame für frame») → Ruckeln behoben, Test «Test neue Optik v4 fluessig.mp4» (gratis gerendert). Playlist ist angelegt. Die Serie-Aufgabe ist **pausiert**, bis der Besitzer die neue Fassung freigibt (Abschnitt 1).
- ElevenLabs-Credits: **85'632 übrig** (35'605 von 121'237 verbraucht, Stand 21.12.2026 nach den Tests, Erneuerung 14.01.2027).

---------------------------------------------------------------------------------------------------

### 1. Freigabe-Schalter (so geht die Serie weiter)

Der Besitzer wollte: *«erst nach deiner Freigabe der Tests»*. Bis dahin ist die Serie-Aufgabe ausgeschaltet.

1. Besitzer schreibt «freigegeben» (oder nennt weitere Änderungen). Stand 21.12. abends: Stimme «Hans» ist bestätigt; die Farbeinführung als Farbflecken ist umgesetzt und läuft flüssig (Test v4) und wartet auf sein «freigegeben».
2. Claude setzt den neuen Prompt (Abschnitt 11) bei der Aufgabe **«Northloom Serie – Folge Mi+Sa+So»** (`trig_014Sf9PhCPcQViX4B2Dxxzo5`, täglich 10:47) und schaltet sie ein (`update_trigger enabled=true`).
3. Die nächste Folge ist **Folge 5, Mittwoch 23.12.2026**. Ist die Freigabe nach 10:47 am 23.12. eingetroffen, löst Claude die Aufgabe einmal von Hand aus (`fire_trigger`) und meldet dem Besitzer, dass die Folge später erscheint.
4. Wird der Test abgelehnt: Stil/Stimme anpassen, **neuen Test nur nach Rückfrage** (Credits).

Weitere offene Termine:
- **Folge 4** (fertig gerendert, alter Aquarell-Stil) wird am **22.12.2026 ab 09:15** hochgeladen (Windsor erlaubt 1 Upload pro Tag, Zähler springt um 09:00 Zürich-Zeit zurück), Termin 22.12. 16:00. Erinnerung: `send_later` `trig_01C6PMdNrcxgQbraCBqLohUV` in der Session, die dieses Dokument geschrieben hat. Details im Plan (`plan_year1.json`, Zeile «Folge 4») und im README (Abschnitt «NEU 21.12.2026»).
- **Folge 3** ist hochgeladen (YouTube-ID `VfTYAjetaUo`, Termin 21.12. 16:00). Folge 1 `WX4WrHmEqMo` und Folge 2 `rcVxJDE2Jkk` sind öffentlich.

---------------------------------------------------------------------------------------------------

### 2. Die Antworten des Besitzers (Interview vom 21.12.2026)

Die Spalte «Vorher» ist der Stand bis Folge 4. «Umsetzung» sagt, wie es im Ablauf gilt.

#### 2.1 Länge und Aufbau
| Thema | Antwort | Vorher | Umsetzung |
|---|---|---|---|
| Länge | **6–8 Minuten**; Folgen dürfen länger sein: Ziel **8–12 Minuten** (Besitzer, Nachtrag 21.12.), nie über 12 Min | 6–8 Min | 8–18 Szenen, je ein Bild |
| Bildtempo | **Ein Bild pro Bibelabschnitt** (Anzahl richtet sich nach dem Inhalt) | fix 14 Bilder | pro sinnvollem Abschnitt (3–8 Verse) ein Bild, plus ein Bild für Hook/Rückblick und eines für Schluss/Gebet |
| Einstieg | **Zuerst ein Hook** | Rückblick zuerst | erste gesprochene Szene = packende Frage oder Aussage (ca. 10 s), danach Rückblick in 1–2 Sätzen |
| Bibeltext | **Ganze Verse wörtlich** (Luther 1912) | wörtlich | Verse wörtlich lesen, danach erklären; Text nur aus `bible.py` |

#### 2.2 Stimme und Ton
| Thema | Antwort | Vorher | Umsetzung |
|---|---|---|---|
| Stimme | **Zweite Stimme für Bibelverse** | nur Toni | Erzähler: Toni V. Brant `tmYF5Z1Yc5mCe9XaxNwf`. Verse: «Hans – Deep German Audiobook» `Ww469mKooWKdMb51iYZD` (**vom Besitzer bestätigt**, 21.12.: «Stimme Okey, Hans»; Lautstärke ±1 dB wie Toni). Modell `eleven_v4`. |
| Ton | **ruhig-andächtig** | ruhig-andächtig | Regie-Tags wie bisher `[slowly, reverent]`, `[gently, personal]`, `[pause]` |
| Anrede | **Wir-Form** | «du», sparsam | «Wir sehen hier …», «Was bedeutet das für uns?». Kein «du» ausser im Gebet. |
| Gebet/Segen | **Immer kurzes Gebet + Segen** | nur Segenswort | letzte Szene: Gebet (1–2 Sätze, Wir-Form) + Segenswort + Ausblick auf die nächste Folge |

#### 2.3 Look
| Thema | Antwort | Vorher | Umsetzung |
|---|---|---|---|
| Bildstil | **Malerisch / Ölgemälde** | Tusche + Aquarell auf Papier | neuer Bild-Prompt (Abschnitt 5), Renderer `"style": "oil"` |
| Farbeinführung | **sanft, nicht zu schnell, ein Augenschmaus** (Besitzer, Nachtrag 21.12.) | Farbe blühte in ca. 8 s auf | v2: zwei Stufen (Untermalung, dann Farbe). **v3 (Besitzer, 21.12. abends, flüssiger einmischen): Farbflecken tauchen an zufälligen Stellen zu verschiedenen Zeiten auf (ca. 11 Startpunkte pro Bild) und breiten sich mit unregelmässigem, weichem Rand über das ganze Bild aus, bis es komplett farbig ist.** Am Rand jedes Flecks läuft eine helle, warme Untermalung kurz voraus (wie eingemischt). Die Flecken sind pro Szene zufällig (Startwert = Szenennummer), die Fläche wächst gleichmässig. Farbeinführung dauert **mind. 10 s** und füllt die zweite Hälfte des Sprechtexts (bei 30 s Szene ca. 15 s) |
| Personen | **Mit Gesicht; Jesus nie** | von hinten / klein | Menschen normal mit sichtbaren, freundlichen Gesichtern, **bekleidet** (einfache lange Gewänder, keine Nacktheit). **Jesus nie mit Gesicht**: nur von hinten, von weitem, als Licht oder Silhouette. Gott (Vater, Geist) nie als Person: Licht, Wolke, Wirkung. |
| Animation | **Strich für Strich** (bleibt) | Strich für Strich | beim Ölgemälde wird die Skizze (Hauptkonturen) Strich für Strich gezeichnet, danach blüht das fertige Gemälde auf (getestet) |
| Bildtext | **Ganze Untertitel** | keine | alles Gesprochene als Untertitel eingebrannt (Wortzeiten kommen gratis von ElevenLabs, siehe Abschnitt 4.4) |

#### 2.4 Titelkarte, Thumbnail, Musik, Endkarte
| Thema | Antwort | Umsetzung |
|---|---|---|
| Titelkarte | **wie jetzt** | 9 s, Titel in 3 s komplett, lesbar bis 7,5 s. Vorschau 4/6/8 s prüfen (Pflicht). |
| Thumbnail | **wie jetzt** | `make_thumb.py`, Titel gross links, «Folge N», «DIE GESCHICHTE VON JESUS» |
| Musik | **leises Pad** | selbst erzeugt, kostenlos, kein Urheberrecht |
| Endkarte | **mit Shop-Hinweis** | 9 s: «Nächste Folge», Titel, «Gott segne dich», Zeile «Northloom · northloom-ch.com» (`end.l4`). Kein Abo-Aufruf auf der Karte. |

#### 2.5 Inhalt und Haltung
| Thema | Antwort | Umsetzung |
|---|---|---|
| Tiefe | **alles**: alte Wörter, Hebräisch/Griechisch, historischer Hintergrund, Alltagsbeispiele | pro Folge: mind. 3 alte Wörter erklärt, 1–2 Grundbegriffe Hebräisch/Griechisch kurz (z. B. «bara», «Schabbat», «Agape»), 1 Hintergrund (Ort, Zeit, Kultur), 1 Alltagsbeispiel |
| Streitthemen | *«Wir vertreten die Botschaft von Gottes Wort … nach ihr wird erklärt, am besten die Botschaft im Zentrum»* | Der Text wird als Gottes Wort gelesen und nach seiner Botschaft erklärt. Streitfragen (Alter der Erde, Wissenschaft) nicht ausbreiten, nicht verspotten, nicht polemisieren: die Aussage des Textes steht im Zentrum. |
| Richtung | *«Keine konfessionelle Richtung, einfach der Glaube an Jesus und dem Wort Gottes»* | keine Kirche, keine Konfession erwähnen oder bevorzugen |
| Jesus-Bezug | **später ausbauen** | Altes Testament zuerst neutral; Hinweise auf Jesus nur, wo der Text klar darauf zeigt; ab Staffel 2 (Evangelium) voll auf Jesus |

#### 2.6 Veröffentlichung und Kanal
| Thema | Antwort | Umsetzung |
|---|---|---|
| Rhythmus | **Mi/Sa/So 16:00** (wie bisher) | plus Spezialfolgen an Feiertagen laut Plan |
| YouTube-Titel | **wie jetzt** | `<Titel> – <Stelle> erklärt | Die Geschichte von Jesus, Folge N` (≤ 100 Zeichen) |
| Beschreibung | **Kapitel mit Zeitmarken, Kurztext + Bibelstelle, Shop-Hinweis, Link zur Playlist/nächsten Folge** | Format in Abschnitt 8 |
| Extras | **Playlist «Die Geschichte von Jesus»** (die zweite Antwort «Nichts davon» siehe 3) | Playlist ist **angelegt** (Besitzer, 21.12.), ID `PLRX3wy7r1Acc`, Folge 1–3 sind drin; jede neue Folge wird nach dem Upload hinzugefügt (4.8) |

#### 2.7 Plan und Qualität
| Thema | Antwort | Umsetzung |
|---|---|---|
| Reihenfolge | **Themen-Staffeln**, Staffel 2 über **Jesus**; danach **im Wechsel**: eine Staffel in chronologischer Reihenfolge, dann eine Jesus-Staffel, dann wieder chronologisch … (Besitzer, Nachtrag 21.12.) | S1 Urgeschichte (1. Mose 1–11, chronologisch) → S2 Jesus (Lukas) → S3 chronologisch (1. Mose 12–50) → S4 Jesus → S5 chronologisch … (Abschnitt 9) |
| Abschnitt | **Immer ein Kapitel** | eine Folge = ein Kapitel (Ausnahme: Folge 5 = Rest von 1. Mose 2) |
| Zu langes Kapitel | **Nachtrag 21.12. (ersetzt die erste Antwort):** passt ein Kapitel in der gewohnten Art (ganze Verse + Erklärung) nicht in 8–12 Min, wird es in **2 oder mehr Teile** geteilt – aber die Folgen sollen **möglichst lang** sein, damit es **weniger Teile** gibt | Regel: höchstens **760 Wörter Bibeltext** pro Folge (≈ 12 Min); darüber wird das Kapitel in gleich lange Teile (Anzahl = aufgerundet Wörter ÷ 760) geteilt; Schnitt an Abschnittsgrenzen (Abschnitt 3, Punkt 2) |
| Feiertage | **Spezialfolge am Feiertag** | wie bisher laut Plan (Weihnachten 24.12., Karfreitag, Ostern, Auffahrt, Pfingsten, Bettag, Erntedank, Reformationstag, Advent) |
| Kontrolle | **Unabhängige Kontrolle** | zweiter Agent prüft vor jedem Upload (Abschnitt 7), danach automatischer Upload |
| Start | **Erst nach Freigabe der Tests** | Abschnitt 1 |

---------------------------------------------------------------------------------------------------

### 3. Widersprüche und Annahmen von Claude (bitte dem Besitzer sagen, wenn etwas nicht stimmt)

1. **Extras:** Der Besitzer hatte «Playlist» **und** «Nichts davon» angekreuzt. Angenommen und inzwischen umgesetzt: **Playlist ja**, keine separate Untertitel-Datei (die Untertitel sind im Video), kein angepinnter Kommentar. Der Besitzer hat die Playlist «Die Geschichte von Jesus» am 21.12. selbst angelegt und Folge 1–3 hineingelegt (Windsor kann keine Playlist anlegen); ID `PLRX3wy7r1Acc` (mit `youtube_add_video_to_playlist` geprüft). Folge 4 kommt nach ihrem Upload (22.12.) dazu.
2. **Kapitel teilen (Regel des Besitzers vom 21.12., ersetzt meine frühere «Kernverse»-Annahme):** Ein Kapitel = eine Folge. Passt es nicht in 12 Min, wird es geteilt. Damit es **weniger Teile** gibt, sind die Folgen lang (bis 12 Min). Berechnung (Claude, gemessen an Folge 3/4: Gesamttext ≈ 2,6 × Bibeltext, 2,3 Wörter pro Sekunde): *Obergrenze 760 Wörter Bibeltext pro Folge* (Erklärung dann knapper: alle alten Wörter, ein Hintergrund, die Botschaft). Teile = aufgerundet (Wörter des Kapitels ÷ 760), je ungefähr gleich lang, Schnitt an einer Abschnittsgrenze (der Plan schneidet zuerst nach Wörtern, das Skript justiert den Schnitt auf die nächste Sinneinheit). Titel «<Titel> (Teil 1/2)». Jeder Teil hat Hook, Rückblick, Mitnehmen, Gebet und Segen; Teil 2 knüpft an Teil 1 an. Die Zahl 760 ist eine Schätzung: wird eine Folge im Skript über 12 Min, kürzt Claude die Erklärung, nicht den Bibeltext.
3. **Ölgemälde + «Strich für Strich»:** Beides geht zusammen: Aus dem Gemälde werden die Hauptkonturen als Tuschezeichnung Strich für Strich gezeichnet, dann blüht das fertige Ölgemälde auf. (Test liegt vor.)
4. **Alter Stil:** Folge 1–4 bleiben Aquarell und werden nicht ersetzt (neuer Upload = neue Adresse). Die Serie wechselt mit Folge 5 sichtbar in den Ölgemälde-Stil.
5. **Staffel 2 = Lukasevangelium** (24 Kapitel, mit Teilung 43 Folgen). Der Besitzer bestätigte «Staffel zwei soll über Jesus sein», nicht das Buch. Lukas, weil es das vollständigste Leben Jesu von der Geburt bis zur Himmelfahrt erzählt und zu Lukas 2 (Weihnachten) passt. **Staffel 3 = 1. Mose 12–50** (chronologisch, Väter), **Staffel 4 = Johannesevangelium** (Vorschlag), danach 2. Mose usw. Alles änderbar.
6. **Zweite Stimme = «Hans»:** vom Besitzer bestätigt (21.12.).
7. **Titel zuerst, dann Hook:** Der Besitzer will die Titelkarte wie jetzt (9 s) **und** einen Hook. Der erste gesprochene Satz ist daher der Hook, nach den 9 s Titelkarte.
8. **Credits der neuen Folgen:** Je Folge 5'700 (≈ 8 Min), 7'000 (9–10 Min) oder 8'500 (≈ 12 Min); im Mittel ca. 7'000. Mit 121'237 Credits pro Monat sind das rund 17 Folgen, geplant sind 13–14 pro Monat plus Spezialfolgen (Abschnitt 10).
9. **Lukas 22–24 (Passion, Auferstehung)** liegen durch die Teilung erst am 14.–25.04.2027, nach Karfreitag (26.03.) und Ostern (28.03.). Die Spezialfolgen bleiben an ihren Feiertagen; auf Wunsch lässt sich die Reihenfolge verschieben.

---------------------------------------------------------------------------------------------------

### 4. Der Ablauf einer Folge (Schritt für Schritt)

Voraussetzung: Repo `/home/claude/short-videos` (sonst klonen, nur `main`, `git pull --ff-only`). Container neu? Dann zuerst
`pip install --break-system-packages "rembg[cpu]"` (sonst schlägt `check.py` fehl).

#### 4.1 Planzeile und Credits
1. `northloom/longform/plan_year1.json` lesen: Zeile mit **heutigem Datum (Europe/Zurich)** und Status «geplant». Keine Zeile: still beenden. Sind nach heute **weniger als 6** Zeilen «geplant» übrig: dem Besitzer melden, dass der Plan verlängert werden muss (Abschnitt 9).
2. ElevenLabs `account_get_usage`: übrig = `character_limit − character_count`. Liegt der Rest unter **Folgenkosten + 500** (mind. 7'000): nichts generieren, Besitzer informieren, Schluss.
3. Dieses Dokument und `SERIES.md` lesen (Regeln, Stil). Spezialfolgen (Feiertag) haben Vorrang.

#### 4.2 Skript schreiben (`new_scenes.json`)
- Bibeltext **nur** mit `python3 northloom/bible/bible.py "<Stelle>"` (Luther 1912). Zählung prüfen (englisch gezählte Kapitel bei Psalmen/Jesaja), im Video Luther-Zählung nennen. `ß` immer als `ss`. Bekannte Tippfehler der Quelle: «uns blies» → «und blies», «um um» → «um».
- Nur diese eine Stelle (so, wie sie in `plan_year1.json` steht, bei Teilen nur die Verse dieses Teils), nie Bücher oder Kapitel mischen. Spezialfolgen: Hintergrund des Feiertags, Bibelzitate nur aus der genannten Stelle.
- **Teile:** Steht in der Planzeile «(Teil 1/2)», dann nur diese Verse lesen, den Schnitt bei Bedarf auf die nächste Sinneinheit verschieben (Plan und Titel von Teil 2 anpassen) und die Folge auf höchstens **12 Min** halten (ca. 1'500 Wörter Gesamttext).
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

#### 4.3 Generieren (kostet Credits, **jeder Aufruf genau einmal**)
1. `creative_create_flow` → `flow_id`.
2. Pro Sprachteil `creative_generate_speech`: `model_id eleven_v4`, `generations_count 1`, Stimme je `voice`. ≈ **7,5 Credits pro Sekunde**.
3. Pro Szene `creative_generate_image`: `gpt-image-2.5-sunburst`, Standardgrösse 1280×720, **190 Credits** (Rabattplätze sind aufgebraucht). Prompt = Szenenbeschreibung + Stil-Suffix (Abschnitt 5).
4. Status mit `creative_get_flow_run_status` (flow_id + session_ids, **max. 20 Session-IDs pro Aufruf**, also Sprache und Bilder getrennt abfragen, `_save_result_to_file` setzen), bis `all_completed`. Meldung «concurrency limit … retrying» ist normal, **nicht** neu aufrufen.
5. Herunterladen: `python3 northloom/longform/dl.py <status.json> <ordner> <mp3|png> <id1,id2,…>`.
6. Pro Szene Sprachteile zusammenfügen und Untertitel bauen:
   `python3 northloom/longform/make_scene.py a/NN part1.mp3:status1.json part2.mp3:status2.json …`
   → `a/NN.mp3` und `a/NN.subs.json` (Wortzeiten stammen aus der Status-Datei, gratis).

#### 4.4 `episode.json` und Rendern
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

#### 4.5 Thumbnail und Beschreibung
- `python3 northloom/longform/make_thumb.py <Szenenbild> thumb.jpg "Folge N" "<Titel>" "<Stelle> – einfach erklärt" [mirror]` (Bild mit Motiv rechts oder `mirror`), ansehen. JPEG ≤ 2 MB, 1280×720.
- `youtube.txt` im Format von Abschnitt 8.

#### 4.6 Unabhängige Prüfung (Pflicht vor dem Upload) → Abschnitt 7.

#### 4.7 Ins Repo
- Ordner `northloom/longform/J1F<NN>/` (Spezial `J1S<NN>`) mit `J1F<NN>.mp4`, `thumb.jpg`, `youtube.txt`, `episode.json`, `new_scenes.json`.
- Kurzer Branch → Pull Request per `gh api` (REST) → sofort mergen (`gh api -X PUT repos/facelessvoiceover/Short-Videos/pulls/<n>/merge -f merge_method=merge`). Branch löschen ist blockiert, stehen lassen. **Nie die Historie umschreiben** (Video-Links hängen an Commit-SHAs).
- Commit-Nachrichten enden mit den Attributionszeilen der Session.

#### 4.8 Upload (Windsor, nur 1 Upload pro Tag)
1. `youtube_upload_video`: Konto **174106**, `video_url` = `https://raw.githubusercontent.com/facelessvoiceover/Short-Videos/<SHA des Merge-Commits>/northloom/longform/J1F<NN>/J1F<NN>.mp4`, Titel/Beschreibung aus `youtube.txt`, `privacy_status private`, `publish_at` = heute 16:00 Europe/Zurich (ISO mit Offset, z. B. `2026-12-23T16:00:00+01:00`), `category_id 27`, `made_for_kids false`, Tags: Bibel, Bibel erklärt, Lutherbibel, christlich, Die Geschichte von Jesus, <Buch>, <Thema>.
2. `youtube_update_video_thumbnail` mit der raw-URL von `thumb.jpg` (Kanal ist verifiziert). Fehler nur notieren.
3. **Playlist:** `youtube_add_video_to_playlist` (Konto 174106, Playlist-ID `PLRX3wy7r1Acc`, Video-ID).
4. **Vorherige Folge ergänzen:** In der Beschreibung der vorherigen Folge die Zeile «Nächste Folge: <YouTube-Link>» ergänzen (`youtube_update_video_details`, Titel und Text aus deren `youtube.txt` plus die Zeile; Titel nie ändern).
5. **Limit:** Scheitert der Upload am Tageslimit («1 upload a day»), **nicht umgehen**: Besitzer melden (Zähler springt um 09:00 Zürich-Zeit zurück).

#### 4.9 Abschluss
1. `plan_year1.json`: Status auf `veröffentlicht <Datum> <YouTube-URL>` setzen (kurzer Branch → PR → mergen).
2. Nach jeder Änderung am Ablauf: Dokumente anpassen, `python3 northloom/make_backup.py`, Backup committen, «Northloom BACKUP Gesamtdokumentation.md» in den PC-Ordner `C:\Users\sandr\Desktop\Nortloom Videos` schreiben (aus der Cloud nicht erreichbar → dem Besitzer sagen). Aufgabe «Desktop-Ablage» ist pausiert (kein Computer erreichbar). Das Backup-Dokument enthält diese Anleitung vollständig (`make_backup.py`); dem Besitzer beide Dateien zusätzlich als Anhang schicken (`SendUserFile`), damit er sie von Hand in den PC-Ordner legen kann.
3. Meldung an den Besitzer per `SendUserMessage`: Titel, YouTube-Link, Veröffentlichungszeit, Thumbnail gesetzt?, **verbrauchte und übrige Credits**, wie viele Folgen damit noch möglich sind, Probleme.

---------------------------------------------------------------------------------------------------

### 5. Bild-Prompts (Ölgemälde)

Prompt = Szenenbeschreibung (Englisch) + **Stil-Suffix**:

> *Classical oil painting in the style of a 19th-century Bible illustration, rich painterly brushwork, visible canvas texture, warm golden light, deep earthy colours, reverent peaceful mood. People are modestly dressed in simple long robes, with clearly visible kind faces. No nudity. No text, no letters, no frame, wide 16:9 landscape composition.*

Regeln für die Szenenbeschreibung:
- Menschen (Adam, Eva, Noah, Maria, Jünger …) dürfen mit Gesicht gezeigt werden, immer bekleidet.
- **Jesus nie mit Gesicht:** von hinten, von weitem, als Lichtgestalt oder Silhouette; oft besser: nur die Wirkung (Hände, die ihn berühren, Menschen, die aufschauen). Gott nie als Person (Licht, Wolke, Hand weglassen).
- Keine Schrift im Bild (Untertitel setzt der Renderer).
- Das Test-Bild (Adam und Eva) hatte Adam mit freiem Oberkörper: darum im Suffix «modestly dressed … No nudity».
- Alter Aquarell-Suffix (Folge 1–4, Archiv): *«Clean hand-drawn ink outline illustration like a storybook line drawing, clear continuous outlines, only light transparent watercolor tints …»*.

---------------------------------------------------------------------------------------------------

### 6. Stimmen, Ton und Technik der Audiospur

| Rolle | Stimme | voice_id | Einsatz |
|---|---|---|---|
| Erzähler | Toni V. Brant | `tmYF5Z1Yc5mCe9XaxNwf` | Hook, Rückblick, Erklärung, Mitnehmen, Gebet, Segen |
| Bibelverse | Hans – Deep German Audiobook | `Ww469mKooWKdMb51iYZD` | nur wörtliche Verse in « » |

- Modell `eleven_v4`, immer `generations_count 1`. Regie-Tags nur in eckigen Klammern: `[slowly, reverent]`, `[gently, personal]`, `[pause]`. Sie erscheinen **nicht** in den Untertiteln.
- Zwischen zwei Sprachteilen einer Szene: 0,35 s Pause (`make_scene.py`).
- Lautstärke: Toni ≈ −19,5 dB, Hans ≈ −20,6 dB (Mittel); fertiges Video ≈ −23 bis −27 dB mit Pad. Maximum nicht über −3 dB.

---------------------------------------------------------------------------------------------------

### 7. Unabhängige Prüfung (vor jedem Upload)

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

### 8. YouTube-Text (`youtube.txt`)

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
Playlist: https://www.youtube.com/playlist?list=PLRX3wy7r1Acc
Nächste Folge: <Titel> (<Stelle>).     (der Link wird beim Upload der nächsten Folge ergänzt)

Abonniere den Kanal, damit du keine Folge verpasst. Gott segne dich!
🌿 northloom-ch.com
```
Kapitel-Zeitmarken: Titelkarte 9 s, jede Szene beginnt bei `9 + Σ (0,7 + Audiolänge + 1,2 + 1,5)`; Zeitmarken auf Sekunden runden. Keine @-Handles. Der Shop steht nur als Fussnote (Besitzer: Serie erklärt die Bibel, Shop nicht aufdrängen).

---------------------------------------------------------------------------------------------------

### 9. Folgenplan und Staffeln

Quelle: `northloom/longform/plan_year1.json` (Zeilen: Folge, Datum, Wochentag, Typ, Titel, Stelle, Botschaft, Credits, Status).

**Wechsel der Staffeln (Besitzer, 21.12.2026 abends):** abwechselnd «chronisch» (Bibel der Reihe nach) und «Jesus» (eine Staffel nur über Jesus). Staffel 2 = Jesus. Danach immer hin und her:

| Staffel | Art | Inhalt | Folgen | Zeitraum |
|---|---|---|---|---|
| 1 | chronisch | Urgeschichte, 1. Mose 1–11 | Folge 1–14 | 14.12.2026 – Mi 13.01.2027 |
| 2 | **Jesus** | Lukasevangelium 1–24 (Leben und Wirken) | Folge 15–57 (43 Folgen) | Sa 16.01. – So 25.04.2027 |
| 3 | chronisch | 1. Mose 12–50 («Die Väter»: Abraham bis Josef) | Folge 58–110 (53 Folgen) | Mi 28.04. – So 29.08.2027 |
| 4 | **Jesus** | Vorschlag: Johannesevangelium (andere Sicht auf Jesus als Lukas) | noch nicht geplant | – |
| 5 | chronisch | Vorschlag: 2. Mose (Auszug) und weiter der Reihe nach | noch nicht geplant | – |
| 6 | **Jesus** | Vorschlag: Matthäus (Bergpredigt, Gleichnisse) | noch nicht geplant | – |

- **Staffel 1 – Urgeschichte:** Folge 1–4 sind fertig. Folge 5 Adam und Eva (Mi 23.12.), Folge 6 Der Sündenfall (1. Mose 3 als **eine** Folge, 8'500), 7 Kain und Abel, 8 Von Adam bis Noah, 9–12 Noah/Sintflut/Regenbogen (je ein Kapitel), 13 Die Völker der Erde, 14 Turmbau zu Babel (letzte Folge am **Mi 13.01.2027**, einen Tag vor der Credit-Erneuerung).
- **Staffel 2 – Jesus (Lukas):** die meisten Kapitel sind zu lang für eine Folge und werden in **zwei Teile** geteilt (Titel «… (Teil 1/2)»). Passion und Auferstehung (Lukas 22–24) liegen **nach** Karfreitag (26.03.) und Ostern (28.03.): Lukas 22 beginnt Mi 14.04., Lukas 24 endet So 25.04.2027. Die Spezialfolgen «Karfreitag» und «Ostern» bleiben an ihren Feiertagen und erzählen den Hintergrund; Annahme von Claude, der Besitzer kann die Reihenfolge ändern.
- **Staffel 3 – Die Väter (1. Mose 12–50):** ein Kapitel pro Folge, lange Kapitel in 2–3 Teile (z. B. 1. Mose 24 in 3 Teilen, Folge 72–74).
- **Folgen-Nummern:** Teile eines Kapitels zählen als eigene Folgen, jede Folge hat eine eigene Planzeile.
- **Neue Staffeln anlegen:** Die Planzeilen für Staffel 4 werden **vor dem Ende von Staffel 3** angelegt (Kapitel zählen, Teilungsregel anwenden, Credits aus den Bibelwörtern). Die Serie-Aufgabe meldet bei weniger als 6 geplanten Zeilen, dass der Plan verlängert werden muss.
- **Spezialfolgen (fester Termin, Typ «Spezial»):** 1 Weihnachten 24.12.2026 · 2 Karfreitag 26.03. · 3 Ostern 28.03. · 4 Auffahrt 06.05. · 5 Pfingsten 16.05. · 6 Bettag 19.09. · 7 Erntedank 03.10. · 8 Reformationstag 31.10. · 9 Advent 28.11. · 10 Weihnachten II 24.12.2027. Reguläre Folgen (Mi/Sa/So) überspringen diese Daten.

**Teilungsregel (Besitzer, 21.12.2026):** Eine Folge dauert 8–12 Minuten. Passt ein Kapitel in dieser «gewohnten Art» (ganze Verse, Erklärung, Hook, Gebet) nicht in 12 Minuten, wird es auf **zwei oder mehr Folgen** verteilt, aber die Folgen sind **so lang wie möglich**, damit es insgesamt weniger Teile gibt. Rechnung:
- Bibelwörter des Kapitels zählen (`python3 northloom/bible/bible.py "<Stelle>"`, Wörter zählen).
- **Obergrenze 760 Bibelwörter pro Folge** (≈ 12 Minuten; Messwert: Skript-Wörter insgesamt ≈ 2,6 × Bibelwörter, Sprechtempo ≈ 2,3 Wörter pro Sekunde).
- Teile = aufrunden(Kapitelwörter ÷ 760); gleich lange Teile, Schnitt am Versende (am besten an einem Sinnabschnitt). Titel «<Titel> (Teil 1/2)», Stelle zeigt den Versbereich, `Botschaft` ist bei allen Teilen dieselbe.
- Teil 2 beginnt mit einem Satz «Letztes Mal …» (Rückblick), Teil 1 endet mit «Wie es weitergeht, hörst du in der nächsten Folge».
- Passt das Kapitel in 760 Wörter, bleibt es **eine** Folge. Ist es kurz, wird die Folge mit mehr Erklärung (alte Wörter, Hintergrund, Alltagsbeispiele) auf mindestens 8 Minuten gebracht, nicht mit zusätzlichen Versen aus anderen Kapiteln.
- Die Zahl 760 ist eine Schätzung: wird eine fertige Folge länger als 12:30 oder kürzer als 7:30, den Wert hier anpassen und dem Besitzer sagen.

**Planwerte Credits pro Planzeile** (aus den Bibelwörtern **pro Teil**): bis 450 Wörter **5'700**, bis 600 Wörter **7'000**, über 600 Wörter **8'500**; Spezial **6'100**. Durchschnitt Staffel 2: ca. 7'300 pro Folge, Staffel 3: ca. 6'900. Nach jeder Folge den **gemessenen** Wert in die Planzeile schreiben.

---------------------------------------------------------------------------------------------------

### 10. Credits und Kosten

- Konto: ElevenLabs «creator», 121'237 Credits pro Monat, **Erneuerung Do 14.01.2027**. Nichts bezahlen, keine Karten.
- Gemessen: Folge 3 = 5'556 (Sprache 2'896 + 14 × 190), Folge 4 = 5'663 (Sprache 3'003 + 14 × 190). Sprache ≈ **7,5 Credits pro Sekunde** (≈ 450 pro Minute). Bild **190** (voller Preis). Test der neuen Optik: **315** (Bild 190, Stimmprobe 125).
- Stand 21.12.2026 nach den Tests: **85'632 übrig**. Geplant bis 13.01.2027 (Folge 5–14 = 67'600 + Spezial Weihnachten 6'100): **73'700** → danach ca. **11'900** übrig (≈ 1–2 Folgen Reserve). Knapp, aber es reicht; wird eine Folge teurer als geplant, entfällt die Reserve.
- Planwerte pro Planzeile: 5'700 / 7'000 / 8'500 je nach Bibelwörtern des Teils (Abschnitt 9). Mittel ca. **7'000 pro Folge**.
- Nach der Erneuerung: 121'237 Credits ≈ **17 Folgen** zu 7'000. Pro Woche 3 Folgen (Mi/Sa/So) ≈ 13 Folgen pro Monat ≈ 91'000 Credits plus Spezialfolgen (6'100 pro Stück): das passt in ein Monatskontingent. Der Tagesbericht meldet die Zahlen.
- **Tagesbericht** (Aufgabe «Daily credits and performance report», täglich 08:07): meldet **nur** Credits übrig, wie viele Folgen damit möglich sind (Credits ÷ 7'000, abgerundet), wie viele bis zur Erneuerung geplant sind (**Summe der Spalte «Credits»** der Planzeilen mit Status «geplant» und Datum bis zur Erneuerung) und wie viele Folgen danach übrig bleiben würden (negativ: fehlende Credits ÷ 7'000, aufgerundet). Eine Push-Nachricht. Geändert am 21.12.2026 abends, weil die Planzeilen nicht mehr alle gleich viel kosten.
- Vor allem, was Credits kostet und nicht freigegeben ist: **fragen** (Kosten, Rest, wie viele Videos das noch erlaubt).

---------------------------------------------------------------------------------------------------

### 11. Aufgaben (Scheduled Tasks) und Prompt nach der Freigabe

Bestehende Aufgaben (21.12.2026):
| Aufgabe | ID | Stand |
|---|---|---|
| Northloom Serie – Folge Mi+Sa+So | `trig_014Sf9PhCPcQViX4B2Dxxzo5` | **pausiert** bis zur Freigabe, danach täglich 10:47 |
| Daily credits and performance report | `trig_01UJyTA4jvrLDbYXJJQ5GKWF` | täglich 08:07, nur Credits (Rechnung seit 21.12. abends: Summe der Plan-Credits, Mittel 7'000 pro Folge) |
| Northloom Desktop-Ablage | `trig_01EGbANjEDZA3qFtcXaozHAm` | pausiert (Computer nicht erreichbar, `device_absent`). Prompt soll zusätzlich diese Anleitung als «Northloom YouTube Automatisierung.md» in den PC-Ordner kopieren: Änderung am 21.12. **abgelehnt** (`needs_device_approval`, nur im Claude-Desktop-App-Chat auf dem Computer freigebbar); bis dahin steckt die Anleitung im Backup-Dokument (Abschnitt 4.9) |
| Einmalig: Folge 4 hochladen | `trig_01C6PMdNrcxgQbraCBqLohUV` | feuert Di 22.12.2026 09:15 (Zürich), danach erledigt |

Gelöscht am 21.12.2026 (Besitzer: nur die YouTube-Serie bleibt): Producer (Werbevideos), Poster, Montags-Recherche, Erinnerung Meta-App Produkt-Markierung.

**Prompt der Serie-Aufgabe nach der Freigabe** (Einzeiler-Verweis, damit dieses Dokument die einzige Quelle bleibt):

> Du produzierst die nächste Folge der YouTube-Serie «Die Geschichte von Jesus» für den Shop Northloom (Besitzer Sandro Dias Bravo; mit ihm Deutsch sprechen, Schweizer Schreibweise «ss», nie «ß»). Dieser Task läuft bereits nach Zeitplan (täglich 10:47, Folgen Mi/Sa/So und an Spezial-Tagen laut Plan); erstelle oder biete keine weiteren geplanten Tasks an. Der Besitzer hat die Produktion freigegeben: Credits dürfen dafür ausgegeben werden, aber nichts bezahlen. Es wird NICHTS ausser der YouTube-Folge gepostet. Lies im Repo facelessvoiceover/Short-Videos (normalerweise /home/claude/short-videos, nur main, `git pull --ff-only`) die Datei `northloom/longform/YOUTUBE_AUTOMATION.md` **komplett** und führe Abschnitt 4 (Ablauf) genau aus, inklusive unabhängiger Prüfung (Abschnitt 7). Heute keine Planzeile mit Status «geplant»: still beenden. Am Ende per SendUserMessage: Titel, YouTube-Link, Veröffentlichungszeit, Thumbnail gesetzt?, verbrauchte und übrige Credits, wie viele Folgen noch möglich sind, Probleme.

---------------------------------------------------------------------------------------------------

### 12. Änderungen (Chronik)

**14.12.2026** – Serie gestartet. Folge 1 als Ausnahme am Montag. Stil Tusche + Aquarell, Stimme Toni, Renderer `episode2.py` (Strich für Strich gezeichnet, Aquarell, Papier-Wisch, Pad-Musik).
**15.12.2026** – Rhythmus Mi/Sa/So 16:00; Plan neu datiert; Kanal per Telefon verifiziert (eigene Thumbnails möglich). Teaser/Instagram/TikTok-Regeln (inzwischen Archiv).
**21.12.2026 (Betrieb)** – Werbung eingestellt, keine automatischen Posts ausser YouTube-Folgen. Aufgaben Producer, Poster, Montags-Recherche, Meta-Erinnerung gelöscht. Serie-Aufgabe gekürzt (ohne Teaser/Instagram/Facebook/TikTok), Tagesbericht nur Credits. Folge 3 und 4 nachproduziert. Dokumente (README, TASKS, SERIES, Wurzel-`README.md`, Backup) angepasst. Pull Requests #66–#70.
**21.12.2026 (Renderer)** – Titelkarte repariert, Titel 9 s sichtbar; Endkarte 9 s; `make_thumb.py` neu; `check.py` kompiliert `make_thumb.py`.
**21.12.2026 (Interview)** – Alle Antworten aus Abschnitt 2. Dazu neu im Repo:
- `episode2.py`: Option `"style": "oil"` (Skizze Strich für Strich, dann Ölgemälde), Untertitel pro Szene (`"subs"`), vierte Endkarten-Zeile `end.l4`.
- `make_scene.py` (Sprachteile verbinden + Untertitel aus ElevenLabs-Wortzeiten), `dl.py` (Download-Hilfe, war bisher nur im Arbeitsordner).
- `plan_year1.json` neu aufgebaut (Staffel 1 Rest, Staffel 2 Lukas, Spezialfolgen unverändert).
- Serie-Aufgabe **pausiert** bis zur Freigabe der Tests.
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

---------------------------------------------------------------------------------------------------

### 13. Fehler und Korrekturen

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

---------------------------------------------------------------------------------------------------

### 14. Wichtige Konten, Werkzeuge, Befehle

- **YouTube:** Windsor-Konto `174106`. Werkzeuge: `youtube_upload_video`, `youtube_update_video_thumbnail`, `youtube_add_video_to_playlist`, `youtube_update_video_details`. Daten: `get_data` mit Feld `video`, `video_title`, `playlist_id`.
- **ElevenLabs:** `account_get_usage`, `creative_create_flow`, `creative_generate_speech`, `creative_generate_image`, `creative_get_flow_run_status`.
- **Selbsttest vor und nach jeder Code-Änderung:** `python3 northloom/check.py` (muss «ALLES OK» melden).
- **Backup:** `python3 northloom/make_backup.py`, committen, PC-Kopie (Abschnitt 4.9).
- **Anmeldungen, CAPTCHAs, Passwörter, Zahlungen:** macht nur der Besitzer.
- **Web-Recherche:** standardmässig Firecrawl.
- **Mit dem Besitzer:** Deutsch, Schweizer Schreibweise, kurze Fakten, immer die Credits nennen.
- Videos 1–4: Folge 1 https://www.youtube.com/watch?v=WX4WrHmEqMo · Folge 2 https://www.youtube.com/watch?v=rcVxJDE2Jkk · Folge 3 https://www.youtube.com/watch?v=VfTYAjetaUo · Folge 4 folgt am 22.12.2026 · Playlist «Die Geschichte von Jesus»: https://www.youtube.com/playlist?list=PLRX3wy7r1Acc (ID `PLRX3wy7r1Acc`).

---------------------------------------------------------------------------------------------------

### 15. Test der neuen Optik (21.12.2026) – Ergebnisse

- Bild (Ölgemälde, Adam und Eva): 190 Credits, 1280×720, Gesichter und Tiere sauber, kein Text. Adam trug nur ein Tuch → Suffix mit «No nudity».
- Stimme «Hans» (Verse 1. Mose 2,18 und 2,22): 125 Credits, 15,8 s, Wortzeiten vorhanden (47 Wörter).
- Renderer: Skizze mit Gesicht und Tieren erkennbar, Ölgemälde blüht danach auf; Untertitel in dunkler Box, gut lesbar; Endkarte mit Shop-Zeile. 37,6 s Video in 26 s gerendert, 4,2 MB.
- Lautstärke Hans −20,6 dB (Mittel), Toni −19,5 dB: passt zusammen.
- Rückmeldung des Besitzers: Stimme Hans in Ordnung; Farbe soll sanfter und langsamer einblenden.
- **Test v2 (sanfte Farbe):** Skizze Strich für Strich → graue Untermalung → sepiafarbene Untermalung → Farben; Übergang mind. 10 s. Kontrollbogen mit Standbildern geprüft, Wasserfarben-Stil unverändert (Regressionsprüfung an Folge 4). `check.py` «ALLES OK».
- **Test v3 (Farbflecken):** Skizze Strich für Strich → erste Farbflecken ca. 1 s nach Beginn der Einblendung (an verschiedenen Stellen), weitere tauchen auf und wachsen zusammen → Bild nach ca. 10 s komplett. Kontrollbogen mit 9 Standbildern und 3 Standbildern aus dem fertigen Video geprüft; Video 37,6 s, 1920×1080, 30 fps, h264 + aac, 4,6 MB, Render 26 s; Wasserfarben-Stil (Folge 4) unverändert. `check.py` «ALLES OK». Beobachtung: helle Bildteile (weisse Kleider) wirken in der Mitte der Einblendung kurz wie «Löcher», das ist normal.
- **Test v4 (flüssig):** gleiche Optik wie v3, aber jedes Videobild einzeln berechnet. Gemessen am fertigen mp4 (Bild-zu-Bild-Differenz): vorher 261 von 361 Bildern identisch, jetzt ändert sich die Farbe in jedem Bild, bis sie fertig ist. Video 37,6 s, 1920×1080, 30 fps, h264 + aac, Render 38 s. `check.py` «ALLES OK».
- Offen für den Besitzer: Gefällt ihm die sanfte Einblendung? Untertitel-Grösse und Box? Dann Freigabe der Serie («freigegeben»).


---

# 5. Regeln YouTube-Serie (SERIES.md)

## YouTube series «Die Geschichte von Jesus» – rules (owner, 14 Dec 2026)

> **21 Dec 2026: the master guide is now `YOUTUBE_AUTOMATION.md`** (interview with the owner: oil-painting look, second voice for Bible verses, full subtitles,
> we-form, hook, prayer + blessing, one chapter per episode, themed seasons, independent check before upload). Where this file disagrees, `YOUTUBE_AUTOMATION.md` wins.
> Folge 1–4 (watercolour, one voice) stay as they are; everything below about watercolour/Toni-only is the archive for those.

- Runs 5–10 years. Chronological through the whole Bible, starting at 1. Mose 1 (roadmap: Claude Sheet
  "Northloom YouTube-Serie", sheet "Fahrplan 10 Jahre"; year 1 detail: plan_year1.json and sheet "Jahr 1 (2027)").
- One coherent passage per episode, never mix books in one episode. Bible quotes word for word from
  `northloom/bible/luther1912.json` (Luther 1912, public domain) – look them up with `python3 northloom/bible/bible.py "1. Mose 1,1-5"`.
- Explain what God means, in plain words; explain old words, idioms and repeated phrases (e.g. «wüst und leer»,
  «es ward», the refrain «da ward aus Abend und Morgen»). Speak directly to the viewer and name their feelings
  and thoughts (owner likes this). Everyone must understand the story.
- Special episodes on Christian holidays (Weihnachten, Karfreitag, Ostern, Auffahrt, Pfingsten, Bettag, Erntedank,
  Reformationstag, Advent): origin, how it changed, modern view. Otherwise follow the chronological script.
- Length 6–8 min, voice Toni V. Brant (tmYF5Z1Yc5mCe9XaxNwf, eleven_v4) – owner: "Länge ist gut, Stimme ist gut".
- Look (renderer `episode2.py`): no pencil pre-sketch; soft dark-brown line drawing drawn stroke by stroke (slower),
  then light watercolour soaks in, warm cream paper stays visible. Image prompt suffix: "Clean hand-drawn ink outline
  illustration like a storybook line drawing, clear continuous outlines, only light transparent watercolor tints added
  sparingly in a few soft colors, most of the warm white paper left blank and visible, no heavy painting, no dark fills,
  no shading crosshatch, no text, no letters, no frame, wide 16:9 landscape composition." (gpt-image-2.5-sunburst)
- Cost measured 14 Dec 2026: speech ≈ 7.5 credits per second of narration; image 95 (MCP discount) / 190 (full).
  Episode ≈ 4,400 credits with discount, ≈ 6,100 without.

### Title must be visible (owner, 21 Dec 2026 – Folge 1 and 2 were wrong)
- The title card shows series name, EPISODE TITLE big, and «Folge N · Bibelstelle», fully readable for >= 4 s (card is 9 s:
  drawn by 2.2 s, colour by 3.2 s, readable until the wipe at 7.5 s). The end card «Nächste Folge» is 9 s as well.
- Cause of the old bug (fixed in `episode2.py`): text cards have a flat background, the «bright» mask was empty, the colour
  layer turned black and the title was only legible ~1 s. Long lines now shrink automatically.
- Before every upload: `python3 northloom/longform/episode2.py episode.json 4,6,8` and look at `prev_4.jpg`, `prev_6.jpg`, `prev_8.jpg`
  (title readable, not black, not cut off); after rendering extract a still at ~5 s and one from the end card.
- Thumbnail (also title big and readable): `python3 northloom/longform/make_thumb.py <scene image> thumb.jpg "Folge N" "<title>" "<Bibelstelle> – einfach erklärt" [mirror]`
  (pick a scene image with the subject on the right, or use `mirror`), then look at it before upload.

### Status 21 Dec 2026 (owner): ads stopped, only YouTube episodes are automatic
- Shop ads are discontinued (no more videos, no posting). Producer and Poster tasks were deleted. Nothing is posted
  automatically except the YouTube episode itself: NO teaser clips, NO Instagram carousel, NO Facebook reel, NO TikTok,
  NO quiz comments. The teaser/TEASERS.md/TikTok rules below are archive until the owner says otherwise.
- Folge 3 + 4 were produced late on 21 Dec 2026. Windsor allows only ONE YouTube upload per day (resets 09:00 Zurich time):
  Folge 3 was uploaded on 21 Dec (publishes 21 Dec 16:00), Folge 4 follows on 22 Dec after 09:00 (publishes 22 Dec 16:00).

### Publishing (owner, 14 Dec 2026)
- Episodes appear every WEDNESDAY, SATURDAY and SUNDAY (owner, 15 Dec 2026; before: Wed + Sun), plus the special
  episodes on their holiday dates; upload 16:00 Swiss time (the one free Windsor YouTube upload of the day). Shop ads
  run EVERY day (owner, 15 Dec 2026) as Instagram + Facebook Reels (TikTok weekly by hand); episode clips: see below.
  plan_year1.json was re-dated on 15 Dec 2026; its regular episodes end with Folge 47 on 3 Apr 2027 (end of 1. Mose):
  extend the plan (next books, same format) before March 2027.
  Order and dates: plan_year1.json (Folge 1 published 14 Dec 2026 as an exception:
  https://www.youtube.com/watch?v=WX4WrHmEqMo). Each episode lives in northloom/longform/J1Fnn/ (mp4, thumb.jpg,
  teaser.mp4, teaser.txt, youtube.txt, episode.json). The channel is phone-verified (15 Dec 2026): set the custom thumbnail with
  Windsor youtube_update_video_thumbnail after every upload.
- Teaser clips (owner correction 14 Dec 2026: NOT photo posts): for every episode a short vertical clip cut from the
  episode, preferably the LAST section (30–60 s), 1080x1920: the 16:9 drawing centred on warm paper, a small line
  "Ganze Folge auf YouTube · @northloom-ch". Instagram (owner, 15 Dec 2026): the episode clip goes as a FEED POST (Beitrag), never as a Reel. The Instagram API
  turns every single video into a Reel, so the post is a carousel: item 1 = post.mp4 (1080x1350 clip), item 2 =
  post_card.jpg (call to action). Make both with `python3 northloom/longform/make_post.py <folder> <start_s> <dur_s>
  "Die Geschichte von Jesus" "<title>" "<ref>"` (same start/length as the teaser). TikTok gets teaser.mp4 (9:16).
  Shop ads stay Instagram Reels. Log every teaser in TEASERS.md.
  TikTok: Windsor refuses every URL of ours (support ref 72757602); posting works in TikTok Studio in the owner's Chrome
  (Claude in Chrome file_upload of the teaser copied to /home/claude, then caption, then Veröffentlichen), only in a
  session that has Chrome. Caption: 1–2 sentences about the passage / what the episode
  explains, then "Ganze Folge auf YouTube: Kanal «Northloom» (Link im Profil)", 3–5 hashtags. Never write "@northloom-ch" (or any @handle) in captions: on Instagram it links to a stranger's account (owner, 15 Dec 2026).
- Profiles: YouTube description and links updated 14 Dec 2026 (series explains the Bible and life, shop only as a
  footnote). Instagram bio updated 14 Dec 2026 (mentions YouTube @northloom-ch); the website/link field can only be set in the app. TikTok bio still open: saving the bio asks for a slider CAPTCHA (owner must do it).
- Desktop: only the long episodes are copied to C:\Users\sandr\Desktop\Nortloom Videos (task "Northloom Desktop-Ablage").


---

# 6. Anweisungen für Claude im Repo (CLAUDE.md)

## Northloom – Anweisungen für jede Claude-Session in diesem Repo

Dieses Repo gehört zum christlichen Shop **Northloom** (Besitzer Sandro Dias Bravo). Das frühere Horror-Projekt
(ShortFactory) ist beendet und gelöscht: nie Horror-Inhalte machen.

1. Zuerst `northloom/README_NEUE_SESSION.md` ganz lesen (Übergabe, Regeln, Konten, IDs, Abläufe, offene Punkte).
   Für Werbe-Videos `northloom/PRODUCER.md`, für die YouTube-Serie `northloom/longform/SERIES.md`, für Aufgaben `northloom/TASKS.md`.
2. Mit dem Besitzer Deutsch sprechen, Schweizer Schreibweise («ss», nie «ß»), kurze Fakten statt langer Texte.
3. Immer die ElevenLabs-Credits nennen (Werkzeug `account_get_usage`). Vor allem, was Credits kostet und nicht schon freigegeben ist: fragen, Kosten, Rest und wie viele Videos das noch erlaubt.
4. Nichts bezahlen. Keine Passwörter/Karten eingeben; Anmeldungen und CAPTCHAs macht der Besitzer.
5. Gratis-Selbsttest vor und nach jeder Code-Änderung: `python3 northloom/check.py`.
6. Repo nur über kurzen Branch → Pull Request per `gh api` (REST) → sofort mergen. Branch löschen ist blockiert. Nie die Historie umschreiben (Video-Links hängen an Commit-SHAs).
7. **Nach jeder Änderung am Ablauf oder jeder Optimierung:** Dokumente online anpassen, `python3 northloom/make_backup.py` ausführen, Backup committen und als «Northloom BACKUP Gesamtdokumentation.md» in den PC-Ordner `C:\Users\sandr\Desktop\Nortloom Videos` schreiben (README_NEUE_SESSION.md, Abschnitt 17).
8. Graphify (Repo `facelessvoiceover/Short-Videos`) indexiert `main`, Code und nur `README.md` als Dokument: wichtige Fakten in `README.md` oder Docstrings festhalten; vor Code-Suche `graphify_find` / `query_graph` nutzen und `commitSha` mit `git rev-parse HEAD` vergleichen.
9. Web-Recherche standardmässig mit Firecrawl (Präferenz des Besitzers).


---

# 7. Kurzüberblick (README.md)

## Northloom – automatische Glaubens-Werbung, YouTube-Bibelserie und Social-Media-Posting

Repo des christlichen Shops **Northloom** (https://northloom-ch.com, Shopify, Schweiz, CHF) von Sandro Dias Bravo.
Alles läuft über geplante Claude-Aufgaben; dieses Repo enthält Pläne, Warteschlangen, Renderer und Regeln.
**Vollständige Übergabe:** `northloom/README_NEUE_SESSION.md` · **Backup in einer Datei:** `northloom/BACKUP_GESAMTDOKUMENTATION.md`.

### Was automatisch passiert (Europe/Zurich)
| Zeit | Aufgabe | Was |
|---|---|---|
| ~~täglich 05:11~~ gelöscht 21.12.2026 | ~~Northloom producer~~ | (Werbung eingestellt) macht die Werbe-Videos des Tages aus `northloom/plan.csv` (ElevenLabs-Stimme + `northloom/render_ad.py`), legt sie in `media/` und `northloom/QUEUE.md` |
| ~~täglich 07:07 + 19:07~~ gelöscht 21.12.2026 | ~~Northloom poster~~ | (nichts wird mehr gepostet ausser YouTube-Folgen) postete `QUEUE.md` als Instagram-Reel (Titelbild `northloom/assets/reel_cover.jpg`) + Facebook-Reel, Serien-Ausschnitte aus `northloom/longform/TEASERS.md` als Instagram-Karussell + Facebook-Reel, Quiz-Auflösung als Kommentar |
| täglich 07:41 | Northloom Desktop-Ablage | kopiert neue lange Folgen und das Backup-Dokument auf den PC (`C:\Users\sandr\Desktop\Nortloom Videos`) |
| täglich 08:07 | Daily credits and performance report | ElevenLabs-Credits, Warteschlangen, Zahlen der letzten 7 Tage (Push) |
| täglich 10:47 (Folge Mi/Sa/So + Feiertage) | Northloom Serie | produziert die YouTube-Folge «Die Geschichte von Jesus» (`northloom/longform/episode2.py`), Upload für 16:00, Ausschnitt für 19:07 |
| ~~Montag 17:43~~ gelöscht 21.12.2026 | ~~Northloom Montags-Recherche~~ | Zahlen + Internet-Recherche → `northloom/research/<datum>.md` (Vorschläge ja/nein) |
| Montag 19:30 | mit dem Besitzer | TikTok-Upload der Woche in TikTok Studio (Chrome), Vorschläge besprechen |

### Wichtige Dateien
- `northloom/PRODUCER.md` – Regeln Werbe-Video · `northloom/longform/SERIES.md` – Regeln YouTube-Serie · `northloom/TASKS.md` – Volltexte aller Aufgaben
- `northloom/plan.csv` – Werbeplan · `northloom/longform/plan_year1.json` – Folgenplan · `northloom/QUEUE.md`, `northloom/longform/TEASERS.md` – Warteschlangen
- `northloom/render_ad.py` – Werbe-Renderer · `northloom/longform/episode2.py` – Folgen-Renderer · `northloom/longform/make_post.py` – Instagram-Karussell
- `northloom/bible/bible.py` – Lutherbibel 1912 (wortgetreu zitieren) · `northloom/check.py` – Gratis-Selbsttest

### Feste Regeln
Nichts bezahlen · Bestellungen bestätigt der Besitzer · Bibelverse wortgetreu Luther 1912, «ss» statt «ß» · kein @-Handle in Texten ·
KI-Kennzeichnung an · nie einen ElevenLabs-Aufruf wiederholen · Repo nur per kurzem Branch + PR (REST) · nach jeder Änderung Dokumente + Backup aktualisieren.

**Stand 21.12.2026 (Besitzer):** Werbung eingestellt; Producer und Poster gelöscht; automatisch läuft nur noch die YouTube-Folge (Aufgabe «Northloom Serie»). Titel muss in jeder Folge gut lesbar sein (Titelkarte 9 s, Thumbnail mit grossem Titel: `northloom/longform/make_thumb.py`). Windsor erlaubt nur **1 YouTube-Upload pro Tag** (Zähler springt täglich um 09:00 Zürich-Zeit zurück). **Interview 21.12.2026:** neue Gestaltung der Folgen (Ölgemälde mit sanft einblendenden Farbflecken (zufällige Flecken, die sich über das Bild ausbreiten), zweite Stimme «Hans» für Bibelverse, ganze Untertitel, Wir-Form, Hook, Gebet + Segen, ein Kapitel pro Folge, Folgen 8–12 Min, zu lange Kapitel auf mehrere Folgen geteilt (Obergrenze 760 Bibelwörter), Staffeln im Wechsel chronisch ↔ Jesus: Staffel 1 Urgeschichte, Staffel 2 Lukas, Staffel 3 1. Mose 12–50, Staffel 4 Jesus, …; Playlist-ID `PLRX3wy7r1Acc`; unabhängige Prüfung). Hauptanleitung für die automatische Video-Erstellung und den Upload: `northloom/longform/YOUTUBE_AUTOMATION.md`. Die Serie-Aufgabe ist pausiert, bis der Besitzer den Test der neuen Optik freigibt.
