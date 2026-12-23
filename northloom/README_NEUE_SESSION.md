# Northloom – Übergabe für eine neue Claude-Session

Stand: **Montag, 21. Dezember 2026, 21:45 (Europe/Zurich)**. Neu geschrieben nach den Änderungen vom 21.12.2026 (Werbung eingestellt,
neue Optik der YouTube-Serie freigegeben). Backup: `northloom/BACKUP_GESAMTDOKUMENTATION.md` (auch im PC-Ordner «Nortloom Videos»).

> **An die neue Session:** Lies dieses Dokument ganz, bevor du etwas tust. Es ersetzt alle älteren Notizen.
> Für die YouTube-Serie ist **`northloom/longform/YOUTUBE_AUTOMATION.md` die Hauptanleitung** (geht `SERIES.md` vor).
> Sprich mit dem Besitzer **Deutsch** (Schweizer Schreibweise «ss», nie «ß»), kurz und direkt («Bring me facts, what to do, how to do. Be direct»).

---

## 0. Worum es geht (Stand 21.12.2026)

1. **Northloom** ist ein christlicher Dropshipping-Shop von **Sandro Dias Bravo** (Wetzikon ZH): https://northloom-ch.com (Shopify, CHF, Deutsch).
2. **Automatisch läuft nur noch die YouTube-Serie «Die Geschichte von Jesus»**: jeden **Mittwoch, Samstag und Sonntag 16:00** (plus Spezialfolgen an Feiertagen) eine lange Folge, automatisch produziert und hochgeladen.
3. **Werbung ist eingestellt** (Besitzer, 21.12.2026): keine Werbe-Videos, **nichts wird automatisch gepostet** ausser der YouTube-Folge (kein Instagram, Facebook, TikTok, keine Teaser, keine Quiz-Auflösungen).
4. Alles Technische liegt im GitHub-Repo **`facelessvoiceover/Short-Videos`** (nur Branch `main`), Ordner **`northloom/`**.
5. **Drei geplante Aufgaben** in Anthropics Cloud (Serie, Desktop-Ablage, Tagesbericht); Volltexte in `northloom/TASKS.md`.

6. **Mechanisches macht Code:** `python3 northloom/nl.py --help`, Ablauf in `northloom/longform/ABLAUF_KURZ.md`. Nie von Hand nachbauen, was `nl.py` kann (spart Tokens).

---

## 1. Erste Schritte in jeder neuen Session

1. **Repo holen:** liegt es nicht unter `/home/claude/short-videos`, mit `add_repo` (owner `facelessvoiceover`, repo `Short-Videos`, access `push`) anhängen und klonen. Immer `git checkout main && git pull --ff-only`.
2. **Lesen:** dieses Dokument, `northloom/longform/YOUTUBE_AUTOMATION.md`, `northloom/TASKS.md`.
3. **ElevenLabs-Credits** abfragen (`account_get_usage`: `character_limit − character_count`) und dem Besitzer nennen (immer, mit Werkzeug).
4. **Geplante Aufgaben prüfen:** `list_triggers` – die 3 Aufgaben aus Abschnitt 5 müssen da und `enabled` sein. Fehlt eine: aus `TASKS.md` neu anlegen. Nie eine bestehende löschen und neu anlegen, sondern `update_trigger`.
5. **Folgenplan ansehen:** `northloom/longform/plan_year1.json` – nächste Zeilen «geplant», letzte Zeilen «veröffentlicht …».
6. **Gratis-Selbsttest:** in frischer Session zuerst `pip install --break-system-packages "rembg[cpu]" opencv-python-headless scikit-image`, dann `python3 northloom/check.py` (muss «ALLES OK» melden).
7. **Nach jeder Änderung** am Ablauf: Abschnitt 12 «Dokumente pflegen» befolgen – online (Repo) **und** PC-Ordner.

Konnektoren: **ElevenLabs**, **Windsor.ai for Social Media** (YouTube), **Claude Code Remote** (Aufgaben, add_repo), **Shopify**, **Firecrawl** (Standard für Web-Recherche), **Claude in Chrome** (nur bei Bedarf), **memory**, Gerät (PC-Ordner).

---

## 2. Feste Regeln des Besitzers

**Geld & Sicherheit**
- «Du hast die Erlaubnis für alles, nur **nichts bezahlen**.» Keine Käufe, keine Abos.
- **Bestellungen** (DSers/AliExpress) bestätigt und bezahlt der Besitzer selbst – nie automatisch bestellen.
- Nie Karten-, Bank- oder Passwortdaten eingeben; CAPTCHAs und Anmeldungen macht der Besitzer.
- Freigaben im Chat erfragen.
- Browser: **Claude in Chrome**, immer `list_connected_browsers` prüfen (zuletzt `deviceId 976b0014-…`, eingeloggt bei Meta, Instagram, TikTok, YouTube, Shopify).

**Credits**
- Freigegeben: die Serie (Folgen laut `plan_year1.json`, ca. 5'700–8'500 Credits pro Folge).
- Alles andere, was Credits kostet (Tests, Extra-Videos): **zuerst fragen** – Kosten, Credits danach, wie viele Folgen das noch erlaubt.
- Nie einen Generierungsaufruf wiederholen (kostet doppelt). `generations_count: 1`.

**Inhalt**
- Bibelverse **wortgetreu aus der Lutherbibel 1912** (`northloom/bible/bible.py`), ß → ss. Nie einen Vers erfinden.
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
| Instagram / Facebook / TikTok | @northloom.ch (Windsor 17841453736579788) · Seite «Northloom Shop» (Windsor 1511398055392948) · @northloom.ch (Windsor `_000P5-sNEGKnCY59VqTSE0RkiQGco2PiT09`) – **zurzeit keine automatischen Posts** |
| Meta | Business-Portfolio 1487562320175294, Katalog 2643000889549823, Pixel 1723122095895117 |
| Firecrawl | Gratis-Plan, 1'000 Credits/Monat, Erneuerung 11.01.2027 |
| PC-Ordner | `C:\Users\sandr\Desktop\Nortloom Videos` (lange Folgen, Backup, README, YouTube-Anleitung) |

Windsor-Aktionen ändern echte Konten: jede Aktion **genau einmal** aufrufen, nie nach einem Fehler wiederholen.

---

## 4. YouTube-Serie «Die Geschichte von Jesus» (Kurzfassung – Details in `YOUTUBE_AUTOMATION.md`)

**Neue Optik ab Folge 5** (Interview + Freigabe 21.12.2026, Besitzer nach Test v4: «das ist nun gut so, Task fortführen wie geplant»):
- **Ölgemälde-Bilder** (`"style": "oil"` in `episode2.py`): Skizze Strich für Strich, dann **Farbflecken**, die an zufälligen Stellen auftauchen und sich flüssig über das ganze Bild ausbreiten (mind. ca. 10 s, `patch_arrival()`, jedes Videobild berechnet).
- **Zwei Stimmen:** Toni (Erzähler), Hans (nur wörtliche Bibelverse in « »).
- **Ganze Untertitel** (Wortzeiten gratis von ElevenLabs, `make_scene.py`).
- **Aufbau:** Titelkarte 9 s → Hook → Rückblick → Abschnitte (Verse wörtlich, dann Erklärung: alte Wörter, Hebräisch/Griechisch, Hintergrund, Alltagsbeispiel) → drei Dinge zum Mitnehmen → Gebet + Segen → Endkarte 9 s mit «Northloom · northloom-ch.com».
- **Länge 8–12 Min**, ein Kapitel pro Folge. Zu lange Kapitel (> 760 Bibelwörter) werden auf 2 oder mehr Folgen geteilt, Folgen so lang wie möglich («… (Teil 1/2)»).
- **Titel muss lesbar sein:** Vorschau `python3 northloom/longform/episode2.py episode.json 4,6,8` ist Pflicht; Thumbnail mit `make_thumb.py`.
- **Unabhängige Prüfung** durch einen zweiten Agenten vor jedem Upload.
- Upload privat mit `publish_at` 16:00, Thumbnail setzen, **in die Playlist** aufnehmen, vorherige Folge um «Nächste Folge: <Link>» ergänzen.
- Folge 1–4 bleiben im alten Aquarell-Stil (Ersatz wäre ein neuer Upload mit neuer Adresse).

**Staffeln im Wechsel chronologisch ↔ Jesus:**
| Staffel | Inhalt | Folgen | Zeitraum |
|---|---|---|---|
| 1 | Urgeschichte, 1. Mose 1–11 | 1–14 | bis Mi 13.01.2027 |
| 2 | **Jesus: Lukasevangelium** | 15–57 | Sa 16.01. – So 25.04.2027 |
| 3 | 1. Mose 12–50 («Die Väter») | 58–110 | bis So 29.08.2027 |
| 4 / 5 / 6 | Vorschläge: Johannes / 2. Mose / Matthäus | noch nicht geplant | vor Ende Staffel 3 planen |

Spezialfolgen: Weihnachten 24.12.2026, Karfreitag 26.03., Ostern 28.03., Auffahrt 06.05., Pfingsten 16.05., Bettag 19.09., Erntedank 03.10., Reformationstag 31.10., Advent 28.11., Weihnachten 24.12.2027.

**Stand der Folgen (21.12.2026):**
| Folge | Titel | Stand |
|---|---|---|
| 1 | Am Anfang | öffentlich https://www.youtube.com/watch?v=WX4WrHmEqMo |
| 2 | Himmel, Meer, Land und Sterne | öffentlich https://www.youtube.com/watch?v=rcVxJDE2Jkk |
| 3 | Tiere und Menschen – Gottes Ebenbild | erscheint Mo 21.12. 16:00, https://www.youtube.com/watch?v=VfTYAjetaUo |
| 4 | Der siebte Tag und der Garten Eden | fertig (`longform/J1F04/`); Upload **Di 22.12. 09:15** (Einmal-Aufgabe), erscheint 22.12. 16:00 |
| 5 | Adam und Eva (1. Mose 2,18–25) | **Mi 23.12.**, erste Folge im neuen Ölgemälde-Stil |
| Spezial 1 | Weihnachten | Do 24.12. |
| 6–14 | Sündenfall … Turmbau zu Babel | 26.12.2026 – 13.01.2027 |

---

## 5. Die geplanten Aufgaben (Volltext in `TASKS.md`)

| Name | ID | Wann | Stand 21.12.2026 |
|---|---|---|---|
| Northloom Serie – Folge Mi+Sa+So | trig_018zRiixGXnribNPvy1BfE8y | täglich 08:47 (Folge an Mi/Sa/So + Spezial-Tagen laut Plan, sonst still) | **eingeschaltet**, kurzer Prompt: `nl.py` + `ABLAUF_KURZ.md` |
| Daily credits and performance report | trig_01UJyTA4jvrLDbYXJJQ5GKWF | täglich 05:07 | nur noch Credits: übrig, Folgen möglich, Summe der geplanten Folgen bis zur Erneuerung, was danach bleibt |
| Northloom Desktop-Ablage | trig_01EGbANjEDZA3qFtcXaozHAm | täglich 07:41, an den PC gebunden | kopiert lange Folgen + Backup in den PC-Ordner (läuft nur, wenn der PC an ist) |
| Einmalig: Folge 4 auf YouTube hochladen | trig_01C6PMdNrcxgQbraCBqLohUV | Di 22.12.2026 09:15 | **erledigt**: https://www.youtube.com/watch?v=pw7JOc2c7uA (Thumbnail gesetzt, in Playlist, erscheint 22.12. 16:00) |

**Gelöscht am 21.12.2026** (Besitzer: «Jegliche Aufgaben löschen, die nicht mit der YouTube-Serie zu tun haben»): Northloom producer (Werbe-Videos), Northloom poster, Northloom Montags-Recherche, Erinnerung Meta-App Produkt-Markierung. **Nicht neu anlegen**, ausser der Besitzer verlangt es.

Offen bei der Desktop-Ablage: Der Besitzer möchte, dass auch `YOUTUBE_AUTOMATION.md` als «Northloom YouTube Automatisierung.md» in den PC-Ordner kopiert wird. Die Prompt-Änderung braucht eine Freigabe im Claude-Desktop-App-Chat auf dem Computer (`needs_device_approval`). Bis dahin legt Claude die Datei von Hand in den Ordner, wenn der PC verbunden ist.

---

## 6. Wochenrhythmus (Zürich-Zeit)

| Zeit | Mo | Di | Mi | Do | Fr | Sa | So |
|---|---|---|---|---|---|---|---|
| 07:41 Desktop-Ablage | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 05:07 Credits-Bericht (Push) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 08:47 Serie: Folge produzieren + Upload (nur an Folgentagen) | – | – | ✓ | – | – | ✓ | ✓ |
| 16:00 YouTube-Folge erscheint | – | – | ✓ | – | – | ✓ | ✓ |

Plus Spezialfolgen an Feiertagen (z. B. Do 24.12.). Keine Montags-Sitzung mehr (TikTok eingestellt).

---

## 7. Credits (Stand 21.12.2026, 21:45)

- **ElevenLabs: 85'632 Credits übrig** (35'605 von 121'237 verbraucht), Erneuerung **Do 14.01.2027**.
- Gemessen: Folge 3 = 5'556, Folge 4 = 5'663 Credits; Sprache ≈ 7,5 Credits/Sekunde, Bild 190. Test der neuen Optik: 315.
- Geplant bis 13.01.2027: Folge 5–14 + Spezial Weihnachten ≈ **73'700** → danach ca. **11'900** Reserve. Knapp, reicht.
- Nach der Erneuerung: ~17 Folgen pro Monat möglich, geplant ~13 + Spezialfolgen.
- Sicherung: die Serie generiert nichts, wenn weniger als Folgenkosten + 500 (mind. 7'000) übrig sind, und meldet sich.

---

## 8. Repo-Aufbau (`facelessvoiceover/Short-Videos`, öffentlich, nur `main`)

```
README.md                         Kurzüberblick (von Graphify indexiert)
CLAUDE.md                         Anweisungen für jede Claude-Session
northloom/
  README_NEUE_SESSION.md          dieses Dokument  ← zuerst lesen
  BACKUP_GESAMTDOKUMENTATION.md   Gesamt-Backup (make_backup.py)
  TASKS.md                        Volltexte der Aufgaben (aktive + Archiv)
  nl.py                           Werkzeug für alles Mechanische der Serie (test/test_nl.py)
  desktop_ablage.ps1              PC-Ablage ohne Claude (Windows-Aufgabenplanung)
  check.py / make_backup.py       Gratis-Selbsttest / Backup bauen
  bible/bible.py                  Lutherbibel 1912 nachschlagen (warnt bei abweichender Zählung)
  fonts/                          Schriften
  longform/
    YOUTUBE_AUTOMATION.md         HAUPTANLEITUNG Serie  ← verbindlich
    SERIES.md                     ältere Regeln (Archiv Folge 1–4)
    plan_year1.json               Folgenplan (Folge, Datum, Tag, Typ, Titel, Stelle, Botschaft, Credits, Status)
    ABLAUF_KURZ.md                Tageslauf der Serie (Kurzfassung für nl.py)
    episode2.py                   Renderer (Aquarell oder "style": "oil", Untertitel, Titel-/Endkarte)
    make_scene.py                 Sprachteile verbinden + Untertitel
    dl.py                         ElevenLabs-Ergebnisse herunterladen
    make_thumb.py                 Thumbnail mit grossem Titel
    J1F01 … J1F04/                fertige Folgen (mp4, thumb.jpg, youtube.txt, episode.json, new_scenes.json)
  ARCHIV (Werbung, eingestellt 21.12.2026): PRODUCER.md, render_ad.py, plan.csv, QUEUE.md, posts/, media/,
    longform/TEASERS.md, longform/make_post.py, research/, assets/ (reel_cover, seed_v, branding, shop)
```

Repo-Änderungen: **kurzer Branch → Pull Request per `gh api` (REST) → sofort mergen**. `gh pr create`/GraphQL blockiert, **Branch löschen blockiert**. Nie die Historie umschreiben (Video-Links hängen an Commit-SHAs). Video-URL für Windsor: `https://raw.githubusercontent.com/facelessvoiceover/Short-Videos/<Merge-SHA>/northloom/longform/J1F<NN>/J1F<NN>.mp4` (max. 100 MB).

---

## 9. Shop (Shopify)

- 85 aktive Produkte, Kollektionen Kleidung, Geschenke & Accessoires, Schmuck, Bibelstudium & Journaling, Bestseller, Wohnen & Wanddeko, Gebet & Anbetung, Weihnachten & Krippen.
- Preisregel: Einkaufspreis + 5–10 CHF, gerundet auf .90. Lieferanten **DSers/AliExpress**; Bestellungen bestätigt und bezahlt der Besitzer.
- **Mapping in DSers prüfen:** Bei Bestellung #1002 (15.12., Bibelvers-iPhone-Hülle) fehlte das Lieferanten-Mapping. Die iPhone-Hüllen (CHF 9.90) haben keine gespeicherte AliExpress-URL; Mapping in DSers → Products → My Products → Mapping.
- Versand gratis ab CHF 49, sonst CHF 5.90, nur Schweiz, 7–15 Werktage. Bewertungen Judge.me.
- Design «Die Reise ins Licht» (dunkel #0b0907, Gold #e2bf6e, Cormorant Garamond + Manrope), Theme `gid://shopify/OnlineStoreTheme/203450352000`. Startseiten-Knopf «▶ Neue Folge Mi, Sa & So auf YouTube».
- Facebook-Shop + Instagram-Shop aktiv (Shopify-Kanal «Facebook & Instagram»), Meta-Pixel verbunden. Datenschutzerklärung von Hand gepflegt (Admin → Einstellungen → Richtlinien).
- Admin-Daten über GraphQL (`productUpdate`, `productVariantsBulkUpdate`, `productByIdentifier`).

---

## 10. Offene Punkte

**Besitzer**
| # | Was | Wie / wo |
|---|---|---|
| A1 | **TWINT** im Checkout aktivieren | Shopify-Admin → Einstellungen → Zahlungen |
| A2 | Bestellungen bestätigen + **DSers-Mapping** einstellen | DSers → Open Orders / My Products |
| A3 | `desktop_ablage.ps1` einmal am PC mit `-Einrichten` starten, danach Claude-Aufgabe «Desktop-Ablage» ausschalten | PowerShell am PC |
| A4 | Alte GitHub-Branches löschen | GitHub → Branches (für Claude blockiert) |
| A5 | Eigene Shop-E-Mail (statt Gmail) | Entscheidung offen, kostet evtl. Geld |

**Claude**
| # | Was | Frist |
|---|---|---|
| C1 | Folge 4 hochladen (Einmal-Aufgabe) und in die Playlist | Di 22.12. 09:15 |
| C2 | Folge 5 = erster echter Lauf der neuen Pipeline: Ergebnis prüfen, Fehler in `YOUTUBE_AUTOMATION.md` Abschnitt 13 nachtragen | Mi 23.12. |
| C3 | Credits beobachten bis 14.01.2027 (Reserve ca. 11'900) – nichts kaufen | bis 14.01.2027 |
| C4 | Staffel 4 (Vorschlag Johannes) planen | vor Ende Staffel 3 (Aug. 2027) |
| C5 | Repo-Speicher: lange Folgen-MP4 nach Upload aus dem Repo entfernen? (je Folge ca. 35–100 MB, 3 Folgen pro Woche) – Vorschlag in `research/OFFENE_VORSCHLAEGE.md`, nur auf Wunsch | offen |

---

- **3D-Büro Etappe 2** (22.12.2026): Publisher und Planer sind gebaut (`buero/README.md`). Offen: Aufgabe «Northloom Büro-Ausführer» anlegen (Prompt in `TASKS.md` 3b) und im Büro mit einer fernen Folge probeweise verschieben. `nl.py` nie zwischen 09:45 und 16:00 auf main ändern, dann läuft die Serie.
- **3D-Büro Etappe 3** (22.12.2026): Cutter, Studio und Autor sind gebaut. Freischalten nach Folge 5: Branch zusammenführen, Aufgabe «Northloom Büro-Ausführer» anlegen (`TASKS.md` 3b), Satz «WEITER» in die Aufgabe «Northloom Serie» (`TASKS.md` 3). Schneidbar sind Folgen ab dem Zusammenführen, weil `nl.py` erst dann Bilder und Ton pro Szene in `<J>/material/` behält.
- **3D-Büro als Villa** (22.12.2026): Haus mit 14 Zimmern, Garten, Chefzimmer und Bildergalerie ist gebaut und auf der privaten Seite (`buero/README.md`), Code im Branch `claude/3d-villa` (enthält Etappe 2 und 3). Nach Folge 5 zusammenführen. Nach jeder veröffentlichten Folge `python3 buero/galerie.py`, dann Seite aktualisieren.
- **3D-Büro Etappe 4** (22.12.2026): Buchhalter, Prüfer und Archiv sind gebaut und auf der privaten Seite, Code im Branch `claude/3d-buero-etappe4` (enthält alle früheren). Budget: höchstens 9'000 Credits pro Folge, 10'000 Reserve pro Credits-Monat; darüber stoppt `nl.py skript` vor dem ersten bezahlten Schritt und fragt. Nach Folge 5: zusammenführen, Satz für den Bericht in die Serie (`TASKS.md` 3), Bericht für Folge 5 nachtragen.
- **3D-Büro Etappe 5** (22.12.2026): Shop-Betreuer, Community, Analyst und Shorts-Macher sind gebaut und auf der privaten Seite, Code im Branch `claude/3d-buero-etappe4`. Shorts zu Folge 1 bis 4 sind gerendert (`short.mp4`). Aufgabe «Northloom Shop-Auftrag» ist angelegt (`TASKS.md` 3c), der Besitzer muss dort Shopify und Firecrawl eintragen. `nl.py short` läuft über den Büro-Ausführer erst, wenn der Branch auf main ist.
- **3D-Büro Etappe 6** (22.12.2026): Chat mit jedem Agenten (Karten, ausgeführt wird nur nach Klick) ist gebaut und auf der privaten Seite, Code im Branch `claude/3d-buero-etappe4`. Nach Folge 5: Branch zusammenführen, Aufgabe «Northloom Abendmeldung» anlegen (`TASKS.md` 3d, 18:08 Zürich), danach trägt der Besitzer Repo, Shopify, Windsor und ElevenLabs in ihren Einstellungen ein.
- **3D-Büro, edle Villa** (22.12.2026): Haus grösser, Nussbaumparkett und Marmor, geschlossene Zimmer, menschlichere Figuren, Pool mit Deck und Lounge. Auf der privaten Seite, Code im Branch `claude/3d-buero-etappe4`.

## 11. Stolperfallen (gelernt)

- **Windsor YouTube: 1 Upload pro Tag** (Zähler 09:00 Zürich). Nie umgehen; zweite Folge am nächsten Tag hochladen.
- **ElevenLabs:** nie eine Generierung wiederholen; «concurrency limit, retrying» ist normal. `creative_get_flow_run_status` max. 20 Session-IDs pro Aufruf.
- **Animationen immer am fertigen mp4 prüfen** (Bild-zu-Bild-Differenz), nicht nur an Standbildern (Ruckel-Fehler v3).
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
3. **PC-Ordner** `C:\Users\sandr\Desktop\Nortloom Videos`: «Northloom BACKUP Gesamtdokumentation.md», «Northloom README neue Session.md» und «Northloom YouTube Automatisierung.md» schreiben (`device_stage_files` → `device_commit_files` mit `expectedMtimeMs`). PC nicht erreichbar: dem Besitzer sagen und die Dateien per `SendUserFile` schicken.
4. Graphify indexiert nur `README.md` und Code: wichtige Fakten gehören in `README.md` oder Docstrings.

---

## 13. Archiv: Werbung und Social Media (bis 21.12.2026)

Nur zur Information, **nicht ausführen**, ausser der Besitzer verlangt es wieder:
- Tägliche Werbe-Videos «im Glauben» (Bibelvers + Quiz, `render_ad.py`, Runbook `PRODUCER.md`, Plan `plan.csv` bis 31.01.2027) als Instagram- und Facebook-Reels (Titelbild `assets/reel_cover.jpg`), TikTok wöchentlich von Hand über TikTok Studio (Windsor lehnt unsere Video-URLs ab, Support-Ref 72757602).
- Serien-Ausschnitte als Instagram-Karussell (`make_post.py`) und Facebook-Reel (`TEASERS.md`), Montags-Recherche mit Vorschlägen.
- Gepostet wurden nl001, nl002, nl007, nl008, nl011, nl016 (IG, FB, TikTok) und der Ausschnitt von Folge 1.
- Die alten Aufgaben-Texte stehen in `TASKS.md` (Abschnitte 1, 2, 6) und in der Git-Historie.
