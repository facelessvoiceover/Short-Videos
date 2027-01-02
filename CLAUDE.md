# Northloom – Anweisungen für jede Claude-Session in diesem Repo

Dieses Repo gehört zum christlichen Shop **Northloom** (Besitzer Sandro Dias Bravo). Das frühere Horror-Projekt
(ShortFactory) ist beendet und gelöscht: nie Horror-Inhalte machen.

**Ziel des Besitzers:** In einer neuen Session sagt er nur, was er will. Stand, Regeln und Wege stehen im Repo. Nie nach Hintergrund fragen, der hier steht oder lesbar ist.

0. **Geplanter Lauf (Serie, Credits-Bericht, Abendmeldung, Büro-Ausführer, Shop-Auftrag)?** Dann nur den Prompt der Aufgabe befolgen (bei der Serie auch `northloom/longform/ABLAUF_KURZ.md`), den Rest hier überspringen (spart Tokens).
1. Sonst: `git pull --ff-only` auf main, `northloom/README_NEUE_SESSION.md` lesen (kurz: Stand, Regeln, offene Punkte), dann den Weg aus der Tabelle unten.
2. Mit dem Besitzer Deutsch sprechen, Schweizer Schreibweise («ss», nie «ß»), kurze Fakten statt langer Texte: was, wie, was er tun muss.
3. Immer die ElevenLabs-Credits nennen (Werkzeug `account_get_usage`), bei der Serie auch die OpenArt-Credits (`openart_account_get`). Vor allem, was Credits kostet und nicht schon freigegeben ist: fragen, Kosten, Rest und wie viele Videos das noch erlaubt.
4. Nichts bezahlen. Keine Passwörter/Karten eingeben; Anmeldungen und CAPTCHAs macht der Besitzer.
5. Gratis-Selbsttest vor und nach jeder Code-Änderung: `python3 northloom/check.py`, für das Büro `node --test buero/*.test.mjs`.
6. Repo nur über kurzen Branch → Pull Request per `gh api` (REST) → sofort mergen. Branch löschen ist blockiert. Nie die Historie umschreiben (Video-Links hängen an Commit-SHAs).
7. **Nach jeder Änderung am Ablauf, jeder Optimierung und jedem Entscheid des Besitzers, noch in derselben Session:** Dokumente online anpassen (`README_NEUE_SESSION.md`, Abschnitt 12), `python3 northloom/make_backup.py` ausführen, Backup committen. Ist der PC verbunden, das Backup auch in den PC-Ordner schreiben.
8. Graphify (Repo `facelessvoiceover/Short-Videos`) indexiert `main`, Code und nur `README.md` als Dokument: wichtige Fakten in `README.md` oder Docstrings festhalten; vor Code-Suche `graphify_find` / `query_graph` nutzen und `commitSha` mit `git rev-parse HEAD` vergleichen.
9. Web-Recherche standardmässig mit Firecrawl (Präferenz des Besitzers).
10. Das Repo ist öffentlich: nie die Adresse des 3D-Büros, Zugangsdaten oder Kundendaten hineinschreiben. Das Büro findet `list_artifacts` unter dem Titel «Northloom Büro».

## Was der Besitzer sagt → was du tust

| Wunsch | Weg |
|---|---|
| «Was steht an?», «Stand?» | `account_get_usage`, `python3 northloom/stand.py <Credits übrig> <Erneuerung JJJJ-MM-TT>`, `list_triggers` (letzter Lauf, eingeschaltet), offene Punkte in `README_NEUE_SESSION.md` Abschnitt 10 |
| Folge prüfen, YouTube-Texte, Upload | `northloom/longform/YOUTUBE_AUTOMATION.md` (mit grep), Windsor `get_data` (Konto 174106) |
| Video für Sonntag, eine Bibelstelle oder ein Vers als Video | `northloom/longform/SONNTAG.md`: zuerst Interview, dann Kosten nennen, erst nach seinem Ja produzieren. Sonntag nie öffentlich erwähnen |
| Folge verschieben, Thema oder Plan ändern | geht im Büro per Klick; sonst `northloom/longform/plan_year1.json`, danach `python3 buero/folgen.py` und Büro-Seite aktualisieren |
| 3D-Büro ändern | `buero/README.md`, dann `README_NEUE_SESSION.md` Abschnitt 6 (Seite aktualisieren) |
| Shop ändern | `README_NEUE_SESSION.md` Abschnitt 9, zuerst den Shopify-Skill laden und den Stand live lesen |
| Geplante Aufgabe ändern | `northloom/TASKS.md`, nur `update_trigger`, Text dort nachführen |
| Shorts | 2D-Zeichentrick, automatisch nach jeder Folge ab Folge 9 (Frage am Anfang, Antwort im letzten Satz): `northloom/longform/ABLAUF_KURZ.md`, Abschnitt «Short» (`nl.py hook <J>`, rund 700 bis 1'000 ElevenLabs- und 600 OpenArt-Credits, höchstens 1'000 und 800, freigegeben); hochladen im Büro, Zimmer Shorts-Macher. Zusätzliche Shorts (englisch oder deutsch) bestellt der Besitzer dort per Knopf, Abschnitt «Bestellter Short», im Stil Zeichentrick oder flache Figuren (`northloom/papier/README.md`, 0 OpenArt) |
| Werbung, Instagram, Facebook, TikTok | eingestellt (21.12.2026), nur auf ausdrücklichen Wunsch, Archiv in Abschnitt 13 |
