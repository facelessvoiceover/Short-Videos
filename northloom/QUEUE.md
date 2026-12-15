# Northloom posting queue

Written by the "Northloom producer" task, read and updated by the "Northloom poster" task.
One row per video. Title, description and quiz answer come from `northloom/posts/<id>.txt`.

- slot = date and time (Europe/Zurich) the video goes out. Every day 07:00 (the producer makes the day's videos from 05:11), Saturday and Sunday also 19:00.
- link = jsDelivr URL of the hosting copy, pinned to a full commit sha (also the TikTok download link).
- IG / YT: `queued` -> `claimed <date>` -> `posted <media id>` / `uploaded <video id>`, or `failed: <error>`, `missed`, `skipped`.
  Only `queued` is ever acted on, so nothing is posted twice. A cell stuck on `claimed` or `failed` is never retried.
- FB: Facebook-Seite «Northloom Shop», als Reel (seit 15.12.2026). Same states as IG. Waits as `queued` while Windsor has no facebook_organic account; `missed` when older than 2 days.
- ANS: quiz answer comment under the Instagram Reel, about one day later: `queued` -> `commented` / `failed: <error>`.
- TT: TikTok. The poster tries Windsor's TikTok post with the link; while TikTok refuses the host (URL not verified for Windsor's app) the cell becomes `manual` and the push carries the link for a manual upload.
- YT: one upload a day (Windsor free plan): the 07:00 video, published at once. The weekend 19:00 video gets `skipped` on YouTube.

| slot | id | title | link | IG | FB | YT | TT | ANS |
|---|---|---|---|---|---|---|---|---|
| 2026-12-15 07:00 | nl001 | Dir ist vergeben | https://cdn.jsdelivr.net/gh/facelessvoiceover/Short-Videos@81a1321e93a3d6f5a6414d7d218c5de4dbcb1588/media/nl001.mp4 | posted 17914265115605475 | claimed 2026-12-15 | skipped (nur Instagram) | claimed 2026-12-15 | queued |
