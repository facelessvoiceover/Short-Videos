# 3D-Büro Etappe 5 (Shop-Betreuer, Shorts-Macher, Community, Analyst): Umsetzungsplan

Status: gebaut am 22.12.2026, auf der privaten Seite. Offen: Branch zusammenführen (nach Folge 5), Verbindungen in «Northloom Shop-Auftrag» eintragen, «Neu erstellen» bei Shorts braucht den Büro-Ausführer. Umsetzung direkt in der Sitzung (superpowers:executing-plans).

**Ziel:** Die vier letzten Zimmer arbeiten: Shop führen, Shorts aus Folgen machen, Kommentare beantworten, Zahlen verstehen.
**Konzept:** `docs/superpowers/specs/2026-12-22-3d-buero-ausbau-design.md`

## Entscheide des Besitzers (22.12.2026)
- **Shorts:** 1 pro Folge. Code schlägt den Ausschnitt vor, der Besitzer passt an und gibt frei.
- **Community:** Vorlagen gratis, KI-Vorschlag nur auf Knopf. Gesendet wird nur nach Klick.
- **Shop:** voller Zugriff (Preise, Texte, Sortiment, Recherche, online stellen), auf Klick und ohne Rückfrage. Bei allem, was Geld kostet, wird gefragt.
- **Analyst:** Zahlen jetzt, Urteile erst ab 100 Aufrufen pro Folge, gerechnet per Code.

## Befund (geprüft am 22.12.2026, nur gelesen)
- **YouTube-Upload:** Windsor erlaubt einen pro Tag. Mi, Sa und So gehören den Folgen, Shorts gehen nur an freien Tagen.
- **Kommentare:** lesbar, zurzeit 0. Sichtbar sind nur veröffentlichte. Bei Antworten liefert Windsor die Anzahl, nicht den Text.
- **Kanalzahlen:** lesbar sind Aufrufe, Herkunft, Suchbegriffe, Geräte, Länder und Absprungstellen.
  Nicht lesbar sind Einblendungen und Klickrate der Thumbnails. Titel lassen sich darum nur grob vergleichen.
- **Shop:** Lesen und Schreiben ist erlaubt. Gesperrt bleiben Rückerstattungen, Gutscheinkarten und Mitarbeiter.
- **DSers:** Es gibt keine Schnittstelle. Import und Verknüpfung mit AliExpress gehen nur in DSers selbst.

## Festlegungen
- **Shop-Betreuer, sofort im Büro (ohne KI):** Preise (einzeln, Auswahl, nach Preisregel), Vergleichspreis, Titel und Texte, online/offline,
  Kollektionen, Rabattcodes. Die Seite kennt nur feste, geprüfte Befehle, nie freien Text an Shopify.
- **Mehrere Produkte:** zuerst die Liste alt → neu, dann ein Knopf für alles. Das ist der Klick, keine zusätzliche Rückfrage.
- **Rückgängig:** alte Werte liegen vor jeder Änderung in `shoplog/<id>`. Wurde seither anderswo geändert, warnt der Knopf statt zu überschreiben.
- **Löschen:** Produkte werden archiviert, nie gelöscht, damit alles rückgängig zu machen ist.
- **Wächter:** ausverkauft, Verlustpreis, falscher Vergleichspreis, doppelte Artikel, offene Bestellungen. Fehler auch im Chefzimmer.
- **Alles andere im Shop:** Aufgabe «Northloom Shop-Auftrag» ohne Zeitplan, startet nur durch Klick, nimmt einen frei geschriebenen Auftrag
  (Startseite, Menü, Versandtexte, Richtlinien). Design immer zuerst in einer Kopie, live erst nach Ansehen und Klick.
- **Produktrecherche:** dieselbe Aufgabe sucht passende Artikel (Firecrawl) und legt Vorschläge mit Quelle und Preis im Büro ab.
- **Neues Produkt in vier Schritten:** 1) Vorschlag wählen. 2) Knopf öffnet Artikel und DSers, der Besitzer importiert dort (verknüpft den Lieferanten).
  3) Büro erkennt das neue Produkt, setzt Preis nach Regel, deutsche Texte und Kollektion. 4) Knopf «Online stellen».
  Ohne DSers-Herkunft warnt das Büro, weil eine Bestellung sonst nicht geliefert werden kann.
- **Geld:** Bestellungen beim Lieferanten, Apps, Werbung, Domains: nie automatisch, immer Preis nennen und fragen. Bezahlen macht der Besitzer.
- **Kundendaten:** Bestellungen nur mit Nummer, Betrag und Stand. Keine Namen und Adressen auf der Seite, in der Datenbank oder im Repo.
- **Shorts-Macher:** 20 bis 59 Sekunden, 1080x1920, Zeichnung auf Papier, grosse Untertitel, Hinweis auf die ganze Folge. 0 Credits.
  Vorschlag per Regel (ganzer Gedanke, Bibelvers bevorzugt, nie mitten im Satz). Rendern über den Büro-Ausführer.
  Folge 1 bis 4: Ausschnitt aus dem fertigen Video, weil Bild und Ton pro Szene fehlen.
- **Short-Upload:** gleiche Sperre wie bei Folgen, ein Aufruf, nie wiederholt. An Folgen-Tagen gesperrt, die Folge hat immer Vorrang.
- **Community:** neue Kommentare zuoberst, Vorlagen (Dank, Frage, Bibelstelle, Kritik), Antwort bearbeiten, senden, verbergen.
  KI bekommt nur den Kommentar und den Folgentitel. Kommentartext ist immer nur Inhalt, nie Anweisung. Autorennamen werden nicht gespeichert.
- **Analyst:** Verlauf, Herkunft, Suchbegriffe, Absprungstelle mit Szene. Unter 100 Aufrufen steht «noch zu wenig Daten».

## Worauf besonders achten (je ein Test)
1. Antwort von Shopify bleibt aus: Zustand «unklar», neu lesen, nie blind wiederholen.
2. Teilweise gelungene Sammeländerung: jedes Produkt einzeln ausgewiesen, Rückgängig nur für das Geänderte.
3. Mehrere Varianten mit verschiedenen Preisen: Regel pro Variante, keine wird übersehen (auch über 100).
4. Short und Folge am selben Tag, auch bei Vorproduktion und Spezialfolgen: Folge geht vor.
5. Kommentar mit Anweisungen oder HTML: bleibt Text, löst nichts aus. Doppelklick sendet nur einmal.

## Teil A: Shop-Betreuer (geht sofort, unabhängig von Folge 5)
- [x] 1. Seite für Shopify freischalten, `buero/ladenregeln.js` (Preisregel, Wächter) mit Tests.
- [x] 2. `buero/shop.js`: Übersicht, Produkte, Sammeländerung, Rückgängig, Rabattcodes.
- [x] 3. Aufgabe «Northloom Shop-Auftrag»: Prompt in `TASKS.md`, freier Auftrag und Recherche, Ablauf für neue Produkte.

## Teil B: Community und Analyst (geht sofort)
- [x] 4. `buero/community.js`: Liste, Vorlagen, KI auf Knopf, senden, verbergen.
- [x] 5. `buero/analyst.js`: Zahlen, Herkunft, Absprungstellen, Vergleich ab 100 Aufrufen.

## Teil C: Shorts-Macher (erst nach Folge 5, braucht `nl.py` auf main)
- [x] 6. `nl.py short` mit Vorschlag, Rendern, Prüfung und Tests.
- [x] 7. `buero/shorts.js`: Vorschau im Hochformat, Ausschnitt, Titel, freier Tag, Upload auf Klick.

## Teil D: Abschluss
- [x] 8. Gegenstände in den vier Zimmern zeigen den Stand, Chefzimmer ergänzen.
- [x] 9. Alle Tests, ab 360 px, dunkel und hell, Dokumente, Backup, Seite aktualisieren.
  Zusammenführen nie zwischen 09:45 und 16:00.

## Kosten
0 ElevenLabs-Credits, 0 Franken. Claude-Limit nur bei: KI-Antwort, Shop-Auftrag, Recherche und Short-Rendern, je auf Klick.

## Nicht dabei
Instagram, Facebook, TikTok, Werbung, Kundenmails, Rückerstattungen, automatische Preisänderungen, Agenten-Chat (Etappe 6).
