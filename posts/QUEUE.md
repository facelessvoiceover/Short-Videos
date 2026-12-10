# Posting queue (videos made by the producer; the five finished parts are posted by their own one-shot tasks)

The producer adds one row per part here and never posts or creates scheduled tasks itself (scheduled runs may
not create scheduled tasks). Two recurring scheduled tasks do the posting:

- **ShortFactory YouTube uploader**, daily 10:27 Zurich: uploads the next row whose YouTube cell is `queued`
  (earliest slot first, one a day, private with `publish_at` = slot 18:00 Zurich) and writes `uploaded <video id>`.
- **ShortFactory Instagram poster**, daily 18:03 Zurich: posts the next row whose Instagram cell is `queued`
  and whose slot is today or earlier (one per run) and writes `posted <media id>`.

Slot = the day (Zurich) the part goes public; 18:00. Part k of a story is two days after part k-1. No slot before 2027-01-15.
Link = the SHA-pinned jsDelivr URL of the hosting copy. The texts are in `posts/<id>.txt` (README "Post text").
A cell says `queued`, `uploaded <id>`, `posted <id>` or `failed <reason>` (a failed row is never retried by itself).
TikTok stays manual: the Instagram poster's report gives the link and the TikTok text on the day.

| Slot | Id | Link | YouTube | Instagram |
| --- | --- | --- | --- | --- |
| 2027-01-09 | p3_level_minus_7 | https://pub-a499e17e159047e59d646168d275ae20.r2.dev/p3_level_minus_7.mp4 | queued | scheduled (own one-shot task) |
