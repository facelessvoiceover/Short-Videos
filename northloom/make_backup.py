"""Builds northloom/BACKUP_GESAMTDOKUMENTATION.md: one file with everything needed to rebuild the Northloom process
(handover, all scheduled-task texts, ad runbook, series rules, plans' format). Run after every process change:
    python3 northloom/make_backup.py
Then commit it and copy it to the owner's PC folder (README_NEUE_SESSION.md, section 17)."""
import datetime, os, zoneinfo

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PARTS = [
    ('Übergabe (README_NEUE_SESSION.md)', 'northloom/README_NEUE_SESSION.md'),
    ('Alle geplanten Aufgaben mit Volltext (TASKS.md)', 'northloom/TASKS.md'),
    ('Runbook Werbe-Video (PRODUCER.md)', 'northloom/PRODUCER.md'),
    ('Hauptanleitung YouTube-Serie: Erstellung und Upload (YOUTUBE_AUTOMATION.md)', 'northloom/longform/YOUTUBE_AUTOMATION.md'),
    ('Tageslauf der Serie mit nl.py (ABLAUF_KURZ.md)', 'northloom/longform/ABLAUF_KURZ.md'),
    ('Regeln YouTube-Serie (SERIES.md)', 'northloom/longform/SERIES.md'),
    ('Anweisungen für Claude im Repo (CLAUDE.md)', 'CLAUDE.md'),
    ('Kurzüberblick (README.md)', 'README.md'),
]
now = datetime.datetime.now(zoneinfo.ZoneInfo('Europe/Zurich')).strftime('%d.%m.%Y %H:%M')

head = f"""# Northloom – BACKUP Gesamtdokumentation

Stand: {now} (Europe/Zurich). Automatisch erzeugt aus dem Repo `facelessvoiceover/Short-Videos` (`northloom/make_backup.py`).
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
""" + '\n'.join(f'{i + 1}. {t}' for i, (t, _) in enumerate(PARTS)) + '\n'

body = []
for i, (title, path) in enumerate(PARTS):
    text = open(os.path.join(ROOT, path), encoding='utf-8').read().strip()
    text = '\n'.join(('#' + l) if l.startswith('#') else l for l in text.splitlines())   # one heading level down
    body.append(f'\n\n---\n\n# {i + 1}. {title}\n\n{text}\n')

out = os.path.join(HERE, 'BACKUP_GESAMTDOKUMENTATION.md')
open(out, 'w', encoding='utf-8').write(head + ''.join(body))
print(out, os.path.getsize(out), 'Bytes')
