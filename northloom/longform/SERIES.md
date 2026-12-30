# YouTube series «Die Geschichte von Jesus» – rules (owner, 14 Dec 2026)

> **21 Dec 2026: the master guide is now `YOUTUBE_AUTOMATION.md`** (interview with the owner: oil-painting look, second voice for Bible verses, full subtitles,
> we-form, hook, prayer + blessing, one chapter per episode, themed seasons, independent check before upload). Where this file disagrees, `YOUTUBE_AUTOMATION.md` wins.
> Folge 1–4 (watercolour, one voice) stay as they are; everything below about watercolour/Toni-only is the archive for those.
> **30 Dec 2026:** rhythm (now Wed + Sat), translation (now Menge 1939) and the "explain old words" rule below are archive too; see `ABLAUF_KURZ.md`.

- Runs 5–10 years. Chronological through the whole Bible, starting at 1. Mose 1 (roadmap: Claude Sheet
  "Northloom YouTube-Serie", sheet "Fahrplan 10 Jahre"; year 1 detail: plan_year1.json and sheet "Jahr 1 (2027)").
- One coherent passage per episode, never mix books in one episode. Bible quotes word for word from
  `northloom/bible/luther1912.json` (Luther 1912, public domain) – look them up with `python3 northloom/bible/bible.py "1. Mose 1,1-5"`.
- Explain what God means, in plain words; explain old words, idioms and repeated phrases (e.g. «wüst und leer»,
  «es ward», the refrain «da ward aus Abend und Morgen»). Speak directly to the viewer and name their feelings
  and thoughts (owner likes this). Everyone must understand the story.
- Special episodes on Christian holidays (Weihnachten, Karfreitag, Ostern, Auffahrt, Pfingsten, Bettag, Erntedank,
  Reformationstag, Advent): origin, how it changed, modern view. Otherwise follow the chronological script.
- Length 6–8 min, voice Toni V. Brant (tmYF5Z1Yc5mCe9XaxNwf, eleven_v4) – owner: "Länge ist gut, Stimme ist gut".
- Look (renderer `episode2.py`): no pencil pre-sketch; soft dark-brown line drawing drawn stroke by stroke (slower),
  then light watercolour soaks in, warm cream paper stays visible. Image prompt suffix: "Clean hand-drawn ink outline
  illustration like a storybook line drawing, clear continuous outlines, only light transparent watercolor tints added
  sparingly in a few soft colors, most of the warm white paper left blank and visible, no heavy painting, no dark fills,
  no shading crosshatch, no text, no letters, no frame, wide 16:9 landscape composition." (gpt-image-2.5-sunburst)
- Cost measured 14 Dec 2026: speech ≈ 7.5 credits per second of narration; image 95 (MCP discount) / 190 (full).
  Episode ≈ 4,400 credits with discount, ≈ 6,100 without.

## Title must be visible (owner, 21 Dec 2026 – Folge 1 and 2 were wrong)
- The title card shows series name, EPISODE TITLE big, and «Folge N · Bibelstelle», fully readable for >= 4 s (card is 9 s:
  drawn by 2.2 s, colour by 3.2 s, readable until the wipe at 7.5 s). The end card «Nächste Folge» is 9 s as well.
- Cause of the old bug (fixed in `episode2.py`): text cards have a flat background, the «bright» mask was empty, the colour
  layer turned black and the title was only legible ~1 s. Long lines now shrink automatically.
- Before every upload: `python3 northloom/longform/episode2.py episode.json 4,6,8` and look at `prev_4.jpg`, `prev_6.jpg`, `prev_8.jpg`
  (title readable, not black, not cut off); after rendering extract a still at ~5 s and one from the end card.
- Thumbnail (also title big and readable): `python3 northloom/longform/make_thumb.py <scene image> thumb.jpg "Folge N" "<title>" "<Bibelstelle> – einfach erklärt" [mirror]`
  (pick a scene image with the subject on the right, or use `mirror`), then look at it before upload.

## Status 21 Dec 2026 (owner): ads stopped, only YouTube episodes are automatic
- Shop ads are discontinued (no more videos, no posting). Producer and Poster tasks were deleted. Nothing is posted
  automatically except the YouTube episode itself: NO teaser clips, NO Instagram carousel, NO Facebook reel, NO TikTok,
  NO quiz comments. The teaser/TEASERS.md/TikTok rules below are archive until the owner says otherwise.
- Folge 3 + 4 were produced late on 21 Dec 2026. Windsor allows only ONE YouTube upload per day (resets 09:00 Zurich time):
  Folge 3 was uploaded on 21 Dec (publishes 21 Dec 16:00), Folge 4 follows on 22 Dec after 09:00 (publishes 22 Dec 16:00).

## Publishing (owner, 14 Dec 2026)
- Episodes appear every WEDNESDAY, SATURDAY and SUNDAY (owner, 15 Dec 2026; before: Wed + Sun), plus the special
  episodes on their holiday dates; upload 16:00 Swiss time (the one free Windsor YouTube upload of the day). Shop ads
  run EVERY day (owner, 15 Dec 2026) as Instagram + Facebook Reels (TikTok weekly by hand); episode clips: see below.
  plan_year1.json was re-dated on 15 Dec 2026; its regular episodes end with Folge 47 on 3 Apr 2027 (end of 1. Mose):
  extend the plan (next books, same format) before March 2027.
  Order and dates: plan_year1.json (Folge 1 published 14 Dec 2026 as an exception:
  https://www.youtube.com/watch?v=WX4WrHmEqMo). Each episode lives in northloom/longform/J1Fnn/ (mp4, thumb.jpg,
  teaser.mp4, teaser.txt, youtube.txt, episode.json). The channel is phone-verified (15 Dec 2026): set the custom thumbnail with
  Windsor youtube_update_video_thumbnail after every upload.
- Teaser clips (owner correction 14 Dec 2026: NOT photo posts): for every episode a short vertical clip cut from the
  episode, preferably the LAST section (30–60 s), 1080x1920: the 16:9 drawing centred on warm paper, a small line
  "Ganze Folge auf YouTube · @northloom-ch". Instagram (owner, 15 Dec 2026): the episode clip goes as a FEED POST (Beitrag), never as a Reel. The Instagram API
  turns every single video into a Reel, so the post is a carousel: item 1 = post.mp4 (1080x1350 clip), item 2 =
  post_card.jpg (call to action). Make both with `python3 northloom/longform/make_post.py <folder> <start_s> <dur_s>
  "Die Geschichte von Jesus" "<title>" "<ref>"` (same start/length as the teaser). TikTok gets teaser.mp4 (9:16).
  Shop ads stay Instagram Reels. Log every teaser in TEASERS.md.
  TikTok: Windsor refuses every URL of ours (support ref 72757602); posting works in TikTok Studio in the owner's Chrome
  (Claude in Chrome file_upload of the teaser copied to /home/claude, then caption, then Veröffentlichen), only in a
  session that has Chrome. Caption: 1–2 sentences about the passage / what the episode
  explains, then "Ganze Folge auf YouTube: Kanal «Northloom» (Link im Profil)", 3–5 hashtags. Never write "@northloom-ch" (or any @handle) in captions: on Instagram it links to a stranger's account (owner, 15 Dec 2026).
- Profiles: YouTube description and links updated 14 Dec 2026 (series explains the Bible and life, shop only as a
  footnote). Instagram bio updated 14 Dec 2026 (mentions YouTube @northloom-ch); the website/link field can only be set in the app. TikTok bio still open: saving the bio asks for a slider CAPTCHA (owner must do it).
- Desktop: only the long episodes are copied to C:\Users\sandr\Desktop\Nortloom Videos (task "Northloom Desktop-Ablage").
