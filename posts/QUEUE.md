# Posting queue

Written by the producer, read and updated by the "ShortFactory poster" task (daily, 17:41
Europe/Zurich). One row per part; title and description come from `posts/<id>.txt`.

- Slot date = the day the Reel goes out (18:00 Europe/Zurich). The producer sets it two days
  after the latest slot in this file or in the scheduled "Instagram Reel ..." tasks.
- IG and YT status: `queued` -> `claimed <date>` -> `posted <media id>` (IG) / `uploaded <video id>` (YT),
  or `failed: <error>`. Only `queued` is ever acted on, so nothing is posted twice. A row stuck on
  `claimed` or `failed` is never retried: look at it by hand.
- YouTube is uploaded private with `publish_at` = slot date 18:00, one upload a day, before the slot day.
- TikTok is uploaded by hand from the download link.

| slot date | id | title | TikTok download link | IG | YT |
|---|---|---|---|---|---|
