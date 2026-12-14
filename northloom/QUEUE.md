# Northloom posting queue

Written by the "Northloom producer" task, read and updated by the "Northloom poster" task.
One row per video. Title, description and quiz answer come from `northloom/posts/<id>.txt`.

- slot = date and time (Europe/Zurich) the video goes out. Weekdays 18:30, Saturday and Sunday 11:00 and 19:00.
- link = jsDelivr URL of the hosting copy, pinned to a full commit sha (also the TikTok download link).
- IG / YT: `queued` -> `claimed <date>` -> `posted <media id>` / `uploaded <video id>`, or `failed: <error>`, `missed`, `skipped`.
  Only `queued` is ever acted on, so nothing is posted twice. A cell stuck on `claimed` or `failed` is never retried.
- ANS: quiz answer comment under the Instagram Reel, about one day later: `queued` -> `commented` / `failed: <error>`.
- TikTok is uploaded by hand from the link (Windsor's TikTok app refuses jsDelivr), the poster's push reminds the owner.

| slot | id | title | link | IG | YT | ANS |
|---|---|---|---|---|---|---|
| 2026-12-15 18:30 | nl001 | Dir ist vergeben | https://cdn.jsdelivr.net/gh/facelessvoiceover/Short-Videos@81a1321e93a3d6f5a6414d7d218c5de4dbcb1588/media/nl001.mp4 | queued | queued | queued |
