# Video auf Wunsch (Sonntag): zuerst Interview, dann Produktion

Regel des Besitzers (30.12.2026): Automatisch laufen nur Mittwoch und Samstag (plus Feiertagsfolgen am Feiertag). Am Sonntag entscheidet er selbst: Er meldet sich mit einem Abschnitt oder Vers, Claude interviewt ihn, **erst danach** entsteht das Video. Meldet er sich nicht, gibt es kein Video und keine Erinnerung.
In öffentlichen Texten (Shop, YouTube, Instagram, TikTok) steht nur «Mittwoch und Samstag neue Folgen», der Sonntag wird **nie** erwähnt.

## 1. Vorbereiten (0 Credits, vor der ersten Frage)
(`nl` = `python3 northloom/nl.py`)
- `nl vers "<Stelle>"` lesen: Wörter zählen, Sinnabschnitte finden, Kontext davor und danach ansehen.
- `account_get_usage` und `openart_account_get`: Rest und wie viele Videos das noch erlaubt. Bis zur Erneuerung geplante Folgen abziehen (`stand.py`), 10'000 Reserve bleibt.
- `grep -n "<Buch Kapitel>" -B5 northloom/longform/plan_year1.json`: War oder ist die Stelle schon eine Folge? Dann sagen.
- Ideen des Besitzers aus dem Büro lesen: ArtifactData `list`, Sammlung `ideen` ({titel, stelle, ton, laenge, gedanke}). Passt eine zu seinem Wunsch oder nennt er keinen: im Interview anbieten, ihre Angaben nicht nochmals fragen. Nach dem Eintragen (Abschnitt 3) diese Idee löschen.
- Bekanntes nicht fragen (Stil, Stimmen, Übersetzung, Regeln stehen in `ABLAUF_KURZ.md`).

## 2. Interview (einzeln, zum Anklicken, je mit Empfehlung und Fakt)
1. **Von wo bis wo?** Sinnvolle Grenzen vorschlagen, mit Wortzahl und geschätzter Länge.
2. **Wie lang?** Ganze Verse und Erklärung brauchen rund 2,6 × Bibelwörter ÷ 2,3 Sekunden. Höchstens 12 Minuten (GitHub nimmt pro Datei nur 100 MB, 10½ Minuten waren 89 MB). Kürzer geht immer.
3. **Was soll im Zentrum stehen?** Zwei bis drei Kernaussagen des Textes zur Wahl, oder seine eigene.
4. **Welche Auslegungen?** Die verbreiteten Lesarten kurz nennen: alle nebeneinander (Empfehlung) oder nur bestimmte. Gewertet wird nicht.
5. **Eigener Gedanke, Anlass oder Beispiel**, das hinein soll?
6. **Ton und Schluss:** wie die Serie (ruhig, Gebet und Segen) oder anders?
7. **Bilder:** besondere Szene, etwas, das nicht vorkommen soll?
8. **Titel und Vorschaubild:** zwei bis drei Vorschläge.
9. **Wann soll es erscheinen** (heute geht, wenn bis zum Termin rund 3 Stunden bleiben; nicht an einem Tag mit Folge), **und willst du vorher etwas sehen?** (Skript vor der Stimme, fertiges Video vor dem Upload, oder beides nicht.) Uhrzeit 16:00, wenn er nichts anderes sagt.
Weitere Fragen nur, wenn die Antwort das Video ändert. Dann alles in höchstens zehn Zeilen zusammenfassen, mit **Kosten** (ElevenLabs, OpenArt), Rest danach und Folgen, die noch möglich sind. **Erst nach seinem Ja** etwas erzeugen. Diese Videos sind nicht in der Freigabe der Serie enthalten.

## 3. Eintragen
Kennung `J1S<NN>` = nächste freie Spezialnummer im Plan. Erst nach seinem Ja eintragen: `--sofort` erlaubt die Produktion am selben Tag durch diese Session. Bricht sie ab, steht die Folge als «geplant» im Plan: dem Besitzer sagen, nie doppelt kaufen (`gen.json`). In `gedanke` darum immer «Zuerst interview.md im Folgenordner lesen» schreiben.
```
printf '%s' '{"nr":"wunsch-JJJJMMTT","aenderungen":[{"neu":{"id":"J1S11","datum":"JJJJ-MM-TT","titel":"…","stelle":"Psalm 23","botschaft":"…","wunsch":{"ton":"…","laenge":"…","gedanke":"…"}}}]}' > auftrag.json
python3 northloom/nl.py plan auftrag.json --sofort --sha256 $(sha256sum auftrag.json | cut -c1-64)
```
**Erscheint es später als heute:** `"vorlauf":<Tage von heute bis zum Termin>` in `neu` (höchstens 7), sonst sperrt `nl upload` bis zum Termin. Andere Uhrzeit: `"uhrzeit":"18:00"`.
Mehrere Stellen: `stelle` leer lassen, in `meta.json` `"stellen":["…"]`. Liegt schon eine Folge auf dem Tag, meldet es der Code: anderen Tag vorschlagen, nie die Folge verschieben, ohne zu fragen.
Alle Antworten als `northloom/longform/J1S<NN>/interview.md` speichern (keine privaten Angaben, das Repo ist öffentlich).

## 4. Produzieren
Wie `ABLAUF_KURZ.md` ab Schritt 2, ohne `nl heute`, mit diesen Unterschieden:
- Das Interview geht vor den Standardregeln, ausser: Verse wörtlich, Jesus nie mit Gesicht, keine Wertung von Konfessionen, nichts bezahlen.
- Will er etwas vorher sehen: Skript als Text in den Chat, fertiges Video über das Büro oder den Chat, auf sein Ja warten.
- YouTube-Titel mit `"titel"` in `meta.json`, wie im Interview gewählt.
- **Windsor: 1 Upload pro Tag** (Zähler 09:00). Nie an einem Tag hochladen, an dem eine Folge läuft (Mi, Sa, Feiertag), dort braucht sie ihn; ist heute so ein Tag, erst morgen eintragen und hochladen.
- Danach `python3 buero/folgen.py`, Büro-Seite aktualisieren.
