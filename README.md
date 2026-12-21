# Northloom – automatische Glaubens-Werbung, YouTube-Bibelserie und Social-Media-Posting

Repo des christlichen Shops **Northloom** (https://northloom-ch.com, Shopify, Schweiz, CHF) von Sandro Dias Bravo.
Alles läuft über geplante Claude-Aufgaben; dieses Repo enthält Pläne, Warteschlangen, Renderer und Regeln.
**Vollständige Übergabe:** `northloom/README_NEUE_SESSION.md` · **Backup in einer Datei:** `northloom/BACKUP_GESAMTDOKUMENTATION.md`.

## Was automatisch passiert (Europe/Zurich)
| Zeit | Aufgabe | Was |
|---|---|---|
| ~~täglich 05:11~~ gelöscht 21.12.2026 | ~~Northloom producer~~ | (Werbung eingestellt) macht die Werbe-Videos des Tages aus `northloom/plan.csv` (ElevenLabs-Stimme + `northloom/render_ad.py`), legt sie in `media/` und `northloom/QUEUE.md` |
| ~~täglich 07:07 + 19:07~~ gelöscht 21.12.2026 | ~~Northloom poster~~ | (nichts wird mehr gepostet ausser YouTube-Folgen) postete `QUEUE.md` als Instagram-Reel (Titelbild `northloom/assets/reel_cover.jpg`) + Facebook-Reel, Serien-Ausschnitte aus `northloom/longform/TEASERS.md` als Instagram-Karussell + Facebook-Reel, Quiz-Auflösung als Kommentar |
| täglich 07:41 | Northloom Desktop-Ablage | kopiert neue lange Folgen und das Backup-Dokument auf den PC (`C:\Users\sandr\Desktop\Nortloom Videos`) |
| täglich 08:07 | Daily credits and performance report | ElevenLabs-Credits, Warteschlangen, Zahlen der letzten 7 Tage (Push) |
| täglich 10:47 (Folge Mi/Sa/So + Feiertage) | Northloom Serie | produziert die YouTube-Folge «Die Geschichte von Jesus» (`northloom/longform/episode2.py`), Upload für 16:00, Ausschnitt für 19:07 |
| ~~Montag 17:43~~ gelöscht 21.12.2026 | ~~Northloom Montags-Recherche~~ | Zahlen + Internet-Recherche → `northloom/research/<datum>.md` (Vorschläge ja/nein) |
| Montag 19:30 | mit dem Besitzer | TikTok-Upload der Woche in TikTok Studio (Chrome), Vorschläge besprechen |

## Wichtige Dateien
- `northloom/PRODUCER.md` – Regeln Werbe-Video · `northloom/longform/SERIES.md` – Regeln YouTube-Serie · `northloom/TASKS.md` – Volltexte aller Aufgaben
- `northloom/plan.csv` – Werbeplan · `northloom/longform/plan_year1.json` – Folgenplan · `northloom/QUEUE.md`, `northloom/longform/TEASERS.md` – Warteschlangen
- `northloom/render_ad.py` – Werbe-Renderer · `northloom/longform/episode2.py` – Folgen-Renderer · `northloom/longform/make_post.py` – Instagram-Karussell
- `northloom/bible/bible.py` – Lutherbibel 1912 (wortgetreu zitieren) · `northloom/check.py` – Gratis-Selbsttest

## Feste Regeln
Nichts bezahlen · Bestellungen bestätigt der Besitzer · Bibelverse wortgetreu Luther 1912, «ss» statt «ß» · kein @-Handle in Texten ·
KI-Kennzeichnung an · nie einen ElevenLabs-Aufruf wiederholen · Repo nur per kurzem Branch + PR (REST) · nach jeder Änderung Dokumente + Backup aktualisieren.

**Stand 21.12.2026 (Besitzer):** Werbung eingestellt; Producer und Poster gelöscht; automatisch läuft nur noch die YouTube-Folge (Aufgabe «Northloom Serie»). Titel muss in jeder Folge gut lesbar sein (Titelkarte 9 s, Thumbnail mit grossem Titel: `northloom/longform/make_thumb.py`). Windsor erlaubt nur **1 YouTube-Upload pro Tag** (Zähler springt täglich um 09:00 Zürich-Zeit zurück). **Interview 21.12.2026:** neue Gestaltung der Folgen (Ölgemälde mit sanft einblendenden Farbflecken (zufällige Flecken, die sich über das Bild ausbreiten), zweite Stimme «Hans» für Bibelverse, ganze Untertitel, Wir-Form, Hook, Gebet + Segen, ein Kapitel pro Folge, Folgen 8–12 Min, zu lange Kapitel auf mehrere Folgen geteilt (Obergrenze 760 Bibelwörter), Staffeln im Wechsel chronisch ↔ Jesus: Staffel 1 Urgeschichte, Staffel 2 Lukas, Staffel 3 1. Mose 12–50, Staffel 4 Jesus, …; Playlist-ID `PLRX3wy7r1Acc`; unabhängige Prüfung). Hauptanleitung für die automatische Video-Erstellung und den Upload: `northloom/longform/YOUTUBE_AUTOMATION.md`. Die Serie-Aufgabe ist seit 21.12.2026 abends eingeschaltet (Besitzer hat die neue Optik freigegeben); Folge 5 am Mi 23.12.2026.
