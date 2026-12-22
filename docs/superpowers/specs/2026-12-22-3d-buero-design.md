# Northloom 3D-Büro: Konzept

Stand 22.12.2026. Status: wartet auf Freigabe des Besitzers.

## Zweck

Eine private Seite zeigt das Northloom-Team als 3D-Figuren in einem Miniatur-Studio. Der Besitzer sieht auf einen
Blick, wer gerade woran arbeitet, was geplant ist und ob etwas schiefging. Er kann seine geplanten Aufgaben dort
starten, pausieren und zeitlich ändern.

## Vom Besitzer entschieden

- Northloom-Team statt einer Figur pro Aufgabe
- Echter Live-Stand; der Ablauf darf dafür um Statusmeldungen ergänzt werden (Änderung vorher zeigen)
- Steuerung: jetzt starten, pausieren, Zeitplan ändern
- Stil: Miniatur-Studio, Blick schräg von oben
- Handy und Computer gleich wichtig
- Private Claude-Seite

## Nicht-Ziele

- Keine normalen Claude-Sitzungen anzeigen (technisch nicht möglich), nur ein Link zu claude.ai/code
- Keine Aufgaben neu anlegen oder löschen, keine Aufgabentexte im Büro bearbeiten
- Kein Bearbeiten des Folgenplans, keine YouTube-Statistik

## Das darf nicht passieren

- Eine Folge wird doppelt produziert oder doppelt hochgeladen.
- Eine Statusmeldung bricht eine Folge ab oder verzögert sie.
- Das Büro zeigt Arbeit, die nicht stattfindet.

## Ansätze

1. **Private Claude-Seite (gewählt).** Läuft auf Handy und Computer, nutzt die Claude-Anmeldung, kein Server.
   Nachteil: nur mit Claude-Login; Zugriff auf Aufgaben muss zuerst getestet werden.
2. Eigene Website über Cloudflare. Eigene Adresse, aber eigenes Login und ein gespeicherter Zugang nötig.
3. Programm auf dem PC. Nicht am Handy nutzbar.

## Figuren und Schritte

Die Schritte beziehen sich auf `northloom/longform/ABLAUF_KURZ.md`.

| Figur | Schritt-Kennung | Ablauf | Gerät im Raum |
|---|---|---|---|
| Planer | `plan` | 1 | Wandkalender |
| Buchhalter | `credits` | 2, dazu Credits-Bericht | Tresor mit Anzeige |
| Autor | `skript` | 3–4 | Schreibtisch, Bücher |
| Studio | `studio` | 5–6 | Staffelei, Mikrofon |
| Cutter | `schnitt` | 7 | Schnittplatz |
| Prüfer | `pruefung` | 8 | Leuchttisch |
| Publisher | `upload` | 9–12 | Sendepult |

Zustände: **arbeitet** (tippt, Licht an), **fertig** (Haken), **Pause** (Kaffee-Ecke), **Problem** (hebt die Hand).
Jeder Zustand steht auch als Text da, nicht nur als Farbe oder Bewegung. Beim Schrittwechsel wandert ein Paket von
Tisch zu Tisch. Die Figuren sind aus einfachen 3D-Formen gebaut, ohne bezahlte Modelle.

## Bedienung

- **Computer:** Büro links gross, Aufgabenliste rechts. **Handy:** Büro oben, Liste darunter.
- Büro drehen und zoomen in engen Grenzen; Knopf «Ansicht zurücksetzen».
- Figur antippen, oder ihren Namen in einer Liste wählen (auch per Tastatur): Karte mit Schritt, letzter Meldung,
  Uhrzeit und Fehler.
- Aufgabenliste: Name, Zeitplan in Klartext, nächster Start, letztes Ergebnis. Neue Aufgaben erscheinen automatisch.
- «Nächste Folgen»: die nächsten 5 Einträge mit Datum, Titel und Bibelstelle.
- Credits-Anzeige: letzter gemeldeter Rest mit Uhrzeit.

### Regeln für die Steuerung

- **Starten:** immer mit Rückfrage. Bei der Serie nennt sie die geplante Folge und die Plan-Credits, oder dass laut
  Plan heute keine Folge fällig ist.
- **Sperre gegen Doppelstart:** Der Folgenplan bleibt bis zum Ende eines Laufs auf «geplant», ein zweiter Lauf würde
  die Folge also erneut produzieren. Die Serie ist darum gesperrt, solange ein Lauf offen ist, 60 Minuten nach jedem
  Start (auch dem planmässigen) und nach einem Lauf mit Problem am selben Tag. Nach einem Problem geht es nur über
  eine zweite, deutliche Warnung. Ohne lesbaren Laufstand bleibt der Startknopf gesperrt.
- **Pausieren:** Rückfrage; wieder einschalten ohne Rückfrage.
- **Zeitplan:** Uhrzeit und Wochentage, Zeitzone Europe/Zurich, neue Zeit vor dem Speichern in Klartext. Bei der Serie
  Warnung bei einer Uhrzeit nach 14:00 (Veröffentlichung 16:00) und beim Entfernen von Tagen (Spezialfolgen fallen auf
  beliebige Tage). Zeitpläne, die nicht in dieses Muster passen, sind nur lesbar.
- Nach jeder Aktion wird neu gelesen; angezeigt wird nur, was wirklich gespeichert ist. Ein Start wird nie automatisch
  wiederholt.

## Daten

- **Aufgaben:** live über den Connector `Claude Code Remote`: `list_triggers`, `fire_trigger`, `update_trigger`.
  Fehlt ein Werkzeug, ist der Knopf ausgegraut mit Begründung.
- **Datenbank der Seite,** alles nur für den Besitzer lesbar und schreibbar:
  - `events/<Folge>-<Datum>-<Uhrzeit>-<Schritt>`: `{lauf, folge, titel, schritt, zustand, text, zeit}`.
    Immer ein neuer Eintrag, nie überschreiben; so braucht eine Meldung genau einen Aufruf.
  - `credits/<Datum-Uhrzeit>`: `{rest, zeit}`
  - `folgen/<Folge>`: `{datum, titel, stelle, credits, status}`, erstmals aus `plan_year1.json` gefüllt.
- Aus dem neusten Lauf leitet die Seite alle Figuren ab: Der gemeldete Schritt arbeitet, alle davor sind fertig.
- Kommt 45 Minuten keine Meldung, steht «Keine Meldung seit …» statt «arbeitet». Der Schnitt allein dauert ca. 10 Min.
- Kein Eintrag und Lauf erfolgreich: «Keine Folge fällig».

## Änderung an den Aufgaben

- **Serie:** zu Beginn jedes der sieben Schritte ein `db_write`, dazu eines am Ende und eines bei einem Problem.
  Am Ende wird auch `folgen/<Folge>` nachgeführt. Bei «KEINE FOLGE» keine Meldung, damit stille Tage nichts kosten.
- **Credits-Bericht:** ein zusätzlicher `db_write` mit dem Rest.
- Feste Regel in beiden Texten: höchstens ein Versuch, Fehler ignorieren, nie warten.
- Die Adresse der Seite steht nur im Aufgabentext, nicht im Repo, weil das Repo öffentlich ist.
- Jede Textänderung wird dem Besitzer vorher gezeigt. Der bisherige Text wird gesichert.

## Reihenfolge und Prüfung

1. **Machbarkeit zuerst,** mit einer schlichten Testseite: Kann sie Aufgaben lesen? Kann ein geplanter Lauf in die
   Datenbank schreiben? Das prüft eine harmlose Einmal-Aufgabe, die nur eine Testmeldung schreibt und nichts kostet.
   Scheitert das Melden: nur Start, Ende und Ergebnis zeigen, klar beschriftet. Scheitert das Lesen: stoppen und den
   Besitzer fragen.
2. Büro bauen, mit Beispieldaten auf Handy- und Computergrösse prüfen: alle Zustände, Fehler, leere Daten.
3. Tests für die Logik: Figuren aus Meldungen ableiten, Startsperre, Zeitplan lesen und schreiben.
4. Pausieren und Zeitplan an der Test-Aufgabe prüfen, nie an der Serie. Die Serie wird zum Testen nicht gestartet.
5. Aufgabentexte nach Freigabe ergänzen; die nächste reguläre Folge ist der echte Test.

## Eigene Entscheidungen (bitte beim Lesen prüfen)

- «Bilder und Stimme» ist eine Figur, weil beides im selben Schritt entsteht.
- Text im Büro: Schweizer Schreibweise, Figuren mit Rollen- statt Personennamen.
- Kein Ton.
- Bei «weniger Bewegung» auf dem Gerät stehen die Figuren still; ohne 3D-Unterstützung erscheint die Liste allein.
- 3D mit three.js.

## Dem Umsetzer überlassen

Farben, Möbel, Kamerawinkel, genaue Animationen und Aufbau des Codes.
