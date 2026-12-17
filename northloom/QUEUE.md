# Northloom posting queue

Written by the "Northloom producer" task, read and updated by the "Northloom poster" task.
One row per video. Title, description and quiz answer come from `northloom/posts/<id>.txt`.

- slot = date and time (Europe/Zurich) the video goes out. Every day 07:00 (the producer makes the day's videos from 05:11), Saturday and Sunday also 19:00.
- link = jsDelivr URL of the hosting copy, pinned to a full commit sha (also the TikTok download link).
- IG / YT: `queued` -> `claimed <date>` -> `posted <media id>` / `uploaded <video id>`, or `failed: <error>`, `missed`, `skipped`.
  Only `queued` is ever acted on, so nothing is posted twice. A cell stuck on `claimed` or `failed` is never retried.
- FB: Facebook-Seite «Northloom Shop», als Reel (seit 15.12.2026). Same states as IG. Waits as `queued` while Windsor has no facebook_organic account; `missed` when older than 2 days.
- TT for shop ads (owner, 15 Dec 2026): `wöchentlich` = uploaded and scheduled by hand in TikTok Studio in the Monday evening session with the owner (Claude in Chrome); the poster ignores it. Then `posted (TikTok Studio <date>)` / `scheduled <date time>`.
- ANS: quiz answer comment under the Instagram Reel, about one day later: `queued` -> `commented` / `failed: <error>`.
- TT: TikTok. The poster tries Windsor's TikTok post with the link; while TikTok refuses the host (URL not verified for Windsor's app) the cell becomes `manual` and the push carries the link for a manual upload.
- YT: one upload a day (Windsor free plan): the 07:00 video, published at once. The weekend 19:00 video gets `skipped` on YouTube.

| slot | id | title | link | IG | FB | YT | TT | ANS |
|---|---|---|---|---|---|---|---|---|
| 2026-12-15 07:00 | nl001 | Dir ist vergeben | https://cdn.jsdelivr.net/gh/facelessvoiceover/Short-Videos@81a1321e93a3d6f5a6414d7d218c5de4dbcb1588/media/nl001.mp4 | posted 17914265115605475 | posted 1650931870312201 | skipped (nur Instagram) | posted (TikTok Studio 15.12.) | commented |
| 2026-12-15 11:30 | nl002 | Gott kommt zu dir – mitten in den Advent | https://cdn.jsdelivr.net/gh/facelessvoiceover/Short-Videos@eeddfa8a49d1eb3880f1a3979f116912039116df/media/nl002.mp4 | posted 18463154605193033 | posted 2243146329950709 | skipped (nur Instagram) | posted (TikTok Studio 15.12.) | commented |
| 2026-12-15 11:30 | nl007 | Mach Platz für Jesus | https://cdn.jsdelivr.net/gh/facelessvoiceover/Short-Videos@eeddfa8a49d1eb3880f1a3979f116912039116df/media/nl007.mp4 | posted 18104645894081131 | posted 2528127121049341 | skipped (nur Instagram) | posted (TikTok Studio 15.12.) | commented |
| 2026-12-15 11:30 | nl008 | Ein Geschenk mit Bedeutung | https://cdn.jsdelivr.net/gh/facelessvoiceover/Short-Videos@eeddfa8a49d1eb3880f1a3979f116912039116df/media/nl008.mp4 | posted 17873208177661471 | posted 1907541080602331 | skipped (nur Instagram) | posted (TikTok Studio 15.12.) | commented |
| 2026-12-15 11:30 | nl011 | Gottes Wort spielend entdecken | https://cdn.jsdelivr.net/gh/facelessvoiceover/Short-Videos@eeddfa8a49d1eb3880f1a3979f116912039116df/media/nl011.mp4 | posted 18122945159468139 | posted 1964745847825491 | skipped (nur Instagram) | posted (TikTok Studio 15.12.) | commented |
| 2026-12-15 11:30 | nl016 | Starte das neue Jahr mit Gott | https://cdn.jsdelivr.net/gh/facelessvoiceover/Short-Videos@eeddfa8a49d1eb3880f1a3979f116912039116df/media/nl016.mp4 | posted 18115902059463778 | posted 1735311244690338 | skipped (nur Instagram) | posted (TikTok Studio 15.12.) | commented |
| 2026-12-17 07:00 | nl003 | Sein Name bedeutet Rettung | https://cdn.jsdelivr.net/gh/facelessvoiceover/Short-Videos@d4508105c67545be52b1c7d756b94792a37e0d7e/media/nl003.mp4 | posted 18184648372442698 | posted 1888938235575685 | skipped (nur Instagram) | wöchentlich | queued |
