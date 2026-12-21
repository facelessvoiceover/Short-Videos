# Northloom – Anweisungen für jede Claude-Session in diesem Repo

Dieses Repo gehört zum christlichen Shop **Northloom** (Besitzer Sandro Dias Bravo). Das frühere Horror-Projekt
(ShortFactory) ist beendet und gelöscht: nie Horror-Inhalte machen.

0. **Geplanter Lauf (Serie, Credits-Bericht)?** Dann nur den Prompt und `northloom/longform/ABLAUF_KURZ.md` befolgen (`python3 northloom/nl.py`), Punkt 1 überspringen (spart Tokens).
1. Sonst zuerst `northloom/README_NEUE_SESSION.md` ganz lesen (Übergabe, Regeln, Konten, IDs, Abläufe, offene Punkte).
   Für Werbe-Videos `northloom/PRODUCER.md`, für die YouTube-Serie `northloom/longform/SERIES.md`, für Aufgaben `northloom/TASKS.md`.
2. Mit dem Besitzer Deutsch sprechen, Schweizer Schreibweise («ss», nie «ß»), kurze Fakten statt langer Texte.
3. Immer die ElevenLabs-Credits nennen (Werkzeug `account_get_usage`). Vor allem, was Credits kostet und nicht schon freigegeben ist: fragen, Kosten, Rest und wie viele Videos das noch erlaubt.
4. Nichts bezahlen. Keine Passwörter/Karten eingeben; Anmeldungen und CAPTCHAs macht der Besitzer.
5. Gratis-Selbsttest vor und nach jeder Code-Änderung: `python3 northloom/check.py`.
6. Repo nur über kurzen Branch → Pull Request per `gh api` (REST) → sofort mergen. Branch löschen ist blockiert. Nie die Historie umschreiben (Video-Links hängen an Commit-SHAs).
7. **Nach jeder Änderung am Ablauf oder jeder Optimierung:** Dokumente online anpassen, `python3 northloom/make_backup.py` ausführen, Backup committen und als «Northloom BACKUP Gesamtdokumentation.md» in den PC-Ordner `C:\Users\sandr\Desktop\Nortloom Videos` schreiben (README_NEUE_SESSION.md, Abschnitt 17).
8. Graphify (Repo `facelessvoiceover/Short-Videos`) indexiert `main`, Code und nur `README.md` als Dokument: wichtige Fakten in `README.md` oder Docstrings festhalten; vor Code-Suche `graphify_find` / `query_graph` nutzen und `commitSha` mit `git rev-parse HEAD` vergleichen.
9. Web-Recherche standardmässig mit Firecrawl (Präferenz des Besitzers).
