# media/ – Hosting der Werbe-Videos

Die täglichen Northloom-Werbe-Videos liegen hier als `media/nl<NNN>.mp4` (max. ~18 MB) und werden über jsDelivr
an den Commit gebunden ausgeliefert:

    https://cdn.jsdelivr.net/gh/facelessvoiceover/Short-Videos@<voller Commit-SHA>/media/<id>.mp4

- Der Producer legt jede Datei hier ab und schreibt den SHA-Link in `northloom/QUEUE.md`.
- Dateien bleiben liegen (nicht verschieben, nicht löschen): geplante und gepostete Beiträge zeigen auf diese Links.
- Nie die Git-Historie umschreiben (force-push auf main): die SHA-Links würden brechen.
