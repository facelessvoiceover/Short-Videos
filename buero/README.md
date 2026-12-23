# Northloom 3D-Büro

Private Claude-Seite mit dem Team in 3D, Live-Stand und Steuerung der geplanten Aufgaben.
Konzept und Plan: `docs/superpowers/`. Adresse der Seite nie hier eintragen (Repo ist öffentlich).

- `logik.js`: Zustände, Sperre gegen Doppelstart, Zeitplan. Test: `node --test buero/logik.test.mjs`
- `szene.js`: Kamera, Licht, Bewegung (three.js 0.187.0 in `vendor/`, MIT)
- `grundriss.js`: 14 Zimmer, Arbeitsplätze, Pausenplätze, Wegnetz (reine Daten). `leben.js`: wer geht wann wohin, wer trägt die Mappe. `kamera.js`, `wetter.js`: Kamerafahrt, Jahreszeit und Wetter aus dem Datum. Test: `node --test buero/villa.test.mjs`
- `villa.js` Mauern, Treppen, Hof; `zimmer.js` Einrichtung; `garten.js` Kapelle, Einfahrt, Wetter; `pool.js` Becken, Deck, Lounge; `figuren.js` Agenten und Katze (Test `figuren.test.mjs`); `guss.js` formt weiche Oberflächen, `koerper.js` Körper, Gesicht, Haare und Kleider (ein Netz je Person, fern und nah), `griffe.js` Gegenstände samt Handhaltung, `gesten.js` Charakter und Gestenauswahl je Tätigkeit; `bauteile.js` Baukasten, verschmilzt feste Teile
- Aussen geschlossen: `dach.js` baut Ziegeldächer, Glasdach über dem Hof, Uhrgaube, Kamine und die Vorderfront mit Portal (öffnet, sobald jemand kommt). `stufen.js` legt die drei Zoomstufen fest: 0 alles zu, 1 Dach offen und Schilder da, 2 Wände im Blickweg weg. Im Zimmer bleibt das Dach ausgeblendet (sonst rund 200 ms mehr pro Bild in Software-Grafik). Von weitem zeigen sich nur Schilder, die auf den Besitzer warten; der Knopf «Zimmer» öffnet die Liste. Antippen der geschlossenen Villa fliegt näher heran. Unter dem Glasdach gibt es weder Regen noch Schnee.
- Licht und Natur (nur gerechnet, keine Bilder): `sonne.js` stellt die Sonne auf den echten Stand über Zürich; `wasser.js` Wellen, Ringe, Regen, Lichtnetz und Spiegelung für Pool, Brunnen, Pfützen und nasse Scheiben; `spiegel.js` zeichnet das Spiegelbild (Wandspiegel im gewählten Zimmer oder Wasser draussen, nie beides); `teilchen.js` Tropfen und Dampf (Tassen, Giesskanne, Hahn, Pool im Winter, Atem); `schnee.js` unebene Schneedecke und Fussspuren. Test: `node --test buero/natur.test.mjs`
- Spiegelbilder starten erst, wenn `messe()` flüssigen Lauf meldet (rund 8 s nach dem Öffnen), und fallen auf schwachen Geräten ab `guete` 2 weg, wie auch der Schatten des Leuchters; ab `guete` 3 auch Tropfen und Dampf. Wer etwas Neues spiegeln will, nimmt `wasserflaeche()` oder trägt den Spiegel mit `spiegel()` in `zimmer.js` ein.
- Zimmer gewählt: Die Kamera steht im geschlossenen Raum (`BLICK`, `halteDrin`, `wechsel` in `szene.js`), Wände und Decke bleiben deckend, nur die Türe ist offen. Nur in der Übersicht und während der Fahrt weichen Wände im Weg (`waende` in `zimmer.js`).
- Feinheiten, die man nur von innen sieht (`nah`, `wandnah` in `zimmer.js`, Decken in `villa.js`), hängen an `decken[id]` und werden draussen nicht gezeichnet.
- Werkstoffe (Holz, Stoff, Stein, Metall, Haut, Haar …) rechnet ein einziger Shader in `bauteile.js` (`ART`). Neue Teile mit `mattes()` statt `MATERIAL.matt.clone()`.
- Figuren haben zwei Fassungen: fein im Zimmer, leicht aus der Ferne (`f.nah`, `groeber`). Ein Zeichenaufruf pro Figur.
- `licht.js`: Tageslicht nach Zürcher Uhrzeit; `klang.js`: Geräusche, Regen, Donner, Glocke ohne Dateien
- `chef.js`: Chefzimmer (alles, was auf den Besitzer wartet) und Bilder im Salon. `galerie.py` baut `galerie/` und `galerie.json` aus Plan und Thumbnails: nach jeder veröffentlichten Folge ausführen und Seite aktualisieren.
- Grenzen: höchstens 250 Zeichenaufrufe, 510'000 sichtbare Dreiecke (dazu Schatten bei jedem zweiten Bild). Schwache Geräte zeigen weniger Details, nicht weniger Bilder.
- `app.js`, `index.html`: Daten und Bedienung; `dom.js`: kleine Helfer
- `publisher.js` + `termin.js`: Termin, Texte, Freigabe und Thumbnail auf YouTube (Windsor), immer erst nach Klick und Rückfrage, nie automatisch wiederholt
- `kalender.js` + `plan.js`: Folgenplan ändern. Regeln doppelt in `northloom/nl.py plan`; `plan_beispiele.json` prüft beide. Test: `node --test buero/plan.test.mjs`
- `cutter.js` + `schnitt.js`: Schnittplatz mit Vorschau. Gespeichert wird nur eine Liste (`schnitt.json`), das Original bleibt. Regeln doppelt in `northloom/schnitt.py`; `schnitt_beispiele.json` prüft beide. Test: `node --test buero/schnitt.test.mjs`
- `studio.js`: Bild ersetzen, Szene neu sprechen. Zuerst Preis, dann genau ein bezahlter Aufruf; vorher steht der Kauf in `kaeufe/<id>`. Bricht die Antwort ab: «unklar», nie automatisch nochmals.
- `autor.js`: Titel, Stelle, Wünsche; Skript neu schreiben lassen, solange nichts bezahlt ist.
- `buchhalter.js` + `konto.js`: Reichweite der Credits, Kosten pro Folge, Budgetgrenze (Regel doppelt in `nl.py budget_grund`, `budget_beispiele.json` prüft beide), YouTube-Zahlen auf Klick (`zahlen/youtube`).
- `pruefer.js`: Checkliste pro Folge aus `berichte/<J>` (schreibt der Lauf mit `nl.py bericht`). Offene Punkte gelten nie als bestanden.
- `verlauf.js`: Archiv im Salon, ein Ordner pro Folge (Ablauf, Kosten, Prüfung, Klicks, Link). Der Ablauf einer Folge wird beim Öffnen ganz aus `events` geladen und nur auf Knopfdruck gelöscht. Regal in `zimmer.js` (`archiv`), höchstens 58 Ordner sichtbar.
- Grosse Flächen immer in Felder teilen (`villa.js` Grundplatte): riesige Dreiecke verdecken bei naher Kamera den Boden.
- `hochladen.js`: fertige Folge aus dem Büro auf YouTube laden (ein Aufruf, Sperre in `uploads/<J>`), danach Planeintrag über den Ausführer.
- `pakete.js`: lädt `paket.json` einer wartenden Folge (Bilder klein, Ton, Untertitel, Texte; baut `nl.py paket`, liegt als Asset bei der Seite, Verweis in `pakete/<J>`).
- Schalter «Auf mich warten» nach Skript, Bildern oder Schnitt: `stopp` in `einstellungen.json`; Stand pro Folge in `<J>/stand.json`; «Weiter produzieren» startet die Serie mit «WEITER <J>».
- Aufträge: Seite schreibt `auftraege/<nr>`, startet die Aufgabe «Northloom Büro-Ausführer» mit Text und Prüfsumme; diese trägt mit `nl.py plan` ein und antwortet in `ergebnisse/<nr>`. Ohne diese Aufgabe bleibt Senden gesperrt.
- Einstellungen aus dem Büro: `northloom/longform/einstellungen.json` (Freigabe, Uhrzeit, Vorproduktion). Fehlt sie, gilt alles wie bisher.
- `folgen.json`: Auszug aus `northloom/longform/plan_year1.json`. Nach Planänderungen mit `python3 buero/folgen.py` neu erzeugen und die Seite aktualisieren.
- Live-Stand: Aufgabe «Northloom Serie» schreibt Meldungen (Wortlaut in `northloom/TASKS.md`, Abschnitt 3). Credits liest die Seite direkt aus ElevenLabs.
- `shop.js` + `laden.js` + `ladenregeln.js`: Shop-Betreuer. Nur feste Befehle an Shopify, vor jeder Änderung liegt der alte Wert in `shoplog/`, bei unklarer Antwort wird nachgelesen und nie wiederholt. Beträge in Rappen. Freie Aufträge und Recherche: Aufgabe «Northloom Shop-Auftrag» (`northloom/TASKS.md` 3c), Rückmeldung in `shopauftraege/`, Ideen in `vorschlaege/`.
- `community.js`: Kommentare. Kommentartext ist immer nur Inhalt. Vor dem Senden Eintrag in `antworten/`, genau ein Aufruf. Namen werden nicht gespeichert.
- `analyst.js` + `auswertung.js`: Verlauf, Herkunft, Suchbegriffe, Absprungstellen (`zahlen/analyse`). Vergleiche erst ab 100 Aufrufen pro Folge.
- `shorts.js`: Shorts. Rendern macht `northloom/nl.py short <J>` (Regeln in `northloom/short.py`, Längen stehen doppelt), Paket `shortpaket.json` als Asset, Verweis in `shorts/<J>`, Sperre in `uploads/<J>-short`. Ein Upload pro Tag von 9 bis 9 Uhr, Folgen haben Vorrang.
- **Aufräumen:** Jede Folge legt rund 11 MB Assets ab (`paket.json`, `shortpaket.json`), die Seite fasst 1 GB (rund 90 Folgen). Assets einer Folge, die seit 60 Tagen auf YouTube ist, darf Claude löschen (`list_assets`, dann `delete_asset`): zuerst `asset` in `pakete/<J>` und `shorts/<J>` leeren. Das Material bleibt im Repo.
- **Sperren:** `sperre.js` reserviert jeden zahlenden oder veröffentlichenden Aufruf vorher in der Datenbank. Wer länger als 12 Sekunden braucht, sendet nicht. `abschluss` überschreibt nie das «da» eines anderen Fensters.
- `chat.js` + `chatregeln.js` + `wissen.js`: Chat mit jedem Agenten und im Chefzimmer. Claude nennt nur Aktion und Werte; geprüft und auf die Karte geschrieben wird im Code. «Ausführen» prüft den Stand neu (sonst verfällt die Karte) und nimmt denselben Weg wie das Formular. Credits-Käufe, YouTube-Texte, Uploads und Kommentare öffnen nur das ausgefüllte Formular. Verlauf in `chats/<agent>` (30 Nachrichten). Test: `node --test buero/chat.test.mjs`
- Neue Aktion für den Chat: Eintrag in `AKTIONEN` und `PRUEFE` (`chatregeln.js`), Test, dann der Weg in `app.js` (`tue` oder `oeffne`).
- Abendmeldung: Aufgabe «Northloom Abendmeldung» (`northloom/TASKS.md` 3d), Text rechnet `northloom/abend.py`, Merkzettel in `meldungen/stand`. Test: `python3 northloom/test/test_abend.py`
- Offenes liegt sichtbar im Zimmer (`offenes` in `zimmer.js`): Pakete, Briefe, Handys; die Zahl steht auch am Namensschild.
