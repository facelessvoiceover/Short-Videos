# Northloom producer runbook (since 14 Dec 2026)

This folder makes the Northloom faith ads for the shop
northloom-ch.com. Owner-approved template: video 1 «Dir ist vergeben» (`posts/nl001.txt`,
`test/spec.json`). Talk to the owner in German. Videos, post texts and scripts are German
(Swiss spelling: "ss", never "ß"). Free self-check before and after any code change: `python3 northloom/check.py`.
Every ad Reel gets the cover `assets/reel_cover.jpg` (cross + candle) on Instagram (poster: `cover_url`) and TikTok (Monday session).

## What one video is

~40-50 s, 1080x1920, built by `render_ad.py` from a spec (see its docstring):

1. Seedance candle-and-cross intro (`assets/seed_v.mp4`, paid once, reused for every video), hook question on screen.
2. The candle scene slows down, subtitles.
3. Rack focus into blurred candle light, the Bible verse as a card.
4. Product image 1 (explanation or packshot) as a floating card, subtitles.
5. Product image 2 (in use: worn, on a table, in a hand) as a floating card.
6. Answer of the PREVIOUS video's quiz (owner, 15 Dec 2026): card «Auflösung vom letzten Quiz», its question and the
   right answer as a gold pill, spoken (`answer_vo`). Then the new quiz: question and A/B/C, spoken,
   "Schreib deine Antwort in die Kommentare" / "Die Auflösung kommt im nächsten Video".
7. End card: Northloom, "Gott segne dich.", product, price, "Link im Profil".

No hard cuts, everything blends, same warm gold grade. Only real shop photos from
`products/<handle>/` (never AI product pictures, never images from elsewhere).
Product cards (owner, 15 Dec 2026): the product alone, cut out (rembg, free and local) on a dark warm card that
matches the candle background – no cars, landscapes, rooms or other objects. `render_ad.py` does this by default
(`"cutout": true`); install once per run: `pip install --break-system-packages -q "rembg[cpu]"` (the model downloads
on first use). Use `"cutout": false` only for a picture that would lose its meaning without its background.

## Message rules (owner, 14 Dec 2026)

- Ads "im Glauben": praise God, proclaim the gospel, stay holy and respectful. Viewers must
  hear that God loves and forgives them. Never fear-selling, never pressure, no false promises
  about what a product does (a cross does not protect, a verse card does not heal).
- Hope and empathy: speak to a real need (guilt, fear, loneliness, tiredness, a new year,
  Christmas), then God's answer, then the product as a reminder of that answer.
- The verse is quoted from the **Luther Bible 1912** (public domain) word for word, at most
  about 30 words, with the reference spoken ("Erster Johannes eins, Vers neun"). Never invent a verse.
- Quiz questions are Bible knowledge with exactly one correct answer (the plan has them).

## Script (one voice take, 70-95 words before the quiz)

Sentences in this order, each its own line in the spec with its role:
`hook` (a question, 8 words or fewer) · `sub` 1-2 sentences of need/empathy · `sub` God's answer ·
`verse` (the quote plus the spoken reference) · `product` 1-2 sentences tying the product to the
message · `grace` one short line of grace/hope · `close` "Gott segne dich."
Voice direction tags for eleven_v4 go in front of sentences, e.g. `[softly, with compassion]`,
`[warmly]`, `[reverently, slowly]`, `[hopeful]`, `[gently]`; they are not part of the spec text.
Avoid "…" pauses in the middle of a sentence (the timing snaps sentences to pauses).

Quiz voice (second take): `[warmly, inviting] Und jetzt du: <Frage> [pause] A – <a>. B – <b>. C – <c>. [smiling] Schreib deine Antwort in die Kommentare!`

Answer voice (third take, only when an earlier video exists – the most recent earlier row in QUEUE.md; ~40-60
credits): `[warmly] Die Auflösung vom letzten Quiz: <previous question> [pause] Richtig ist <letter> – <answer>!`
In the spec: `"answer_vo": "answer.mp3", "answer": {"q": "<previous question>", "letter": "B", "a": "<answer text>"}`
(question and answer from that row's plan.csv line).

## ElevenLabs (owner-approved settings)

- Voice: Toni V. Brant `tmYF5Z1Yc5mCe9XaxNwf`, model `eleven_v4`, `generations_count: 1`, one flow per video
  (`creative_create_flow`, then the speech calls – main, quiz, answer – with that flow_id).
- Never repeat a generation call (charges twice). No video or image generation in the daily run.
- Cost: ~270 credits main voice + ~85 quiz voice + ~50 answer voice = ~400-450 per video (measured 15 Dec 2026: main 254-307, quiz 79-104).
- After ~20 s call `creative_get_generations` with the generation ids, download `preview_url` with curl
  (elevenlabsusercontent.com is reachable). Never use speech-to-text on anything.

## Images

`products/catalog.json` lists title, price, handle and image count. Look at the product's images
(make a contact sheet with Pillow and Read it) and pick:
- img1: the clearest packshot of the product alone.
- img2: a second, different view of the product (other angle, detail, set). The background is removed anyway,
  so pick pictures where the product is large and complete; avoid pictures where people hold or wear it.
Crop away visible non-German marketing text, watermarks and borders with `crop` (pixel box on the
stored image, which is at most 1000 px). Never use a picture with a person's face as the main subject.

## Build and check (free)

1. `python3 northloom/render_ad.py <spec> <dir> --stills 2,9,15,22,28,34,40` and Read the stills (plus one still
   between the printed `answer` and `quiz` times): readable text, nothing overlapping, the cut-out product clean and
   complete (no leftover background, nothing cut off), answer card correct, quiz options complete.
   Render one video at a time (memory).
   Check the printed timing: every line has a sensible start/end, card1 < card2 < quiz < end.
2. `python3 northloom/render_ad.py <spec> out/<id>.mp4`; ffprobe: 1080x1920, 35-70 s, audio present,
   size at most 18,500,000 bytes (else re-encode with a lower bitrate).
3. Host: `media/<id>.mp4` in Short-Videos (public), committed on a branch and merged by PR;
   link = `https://cdn.jsdelivr.net/gh/facelessvoiceover/Short-Videos@<full sha>/media/<id>.mp4`,
   check with `curl -sI` (200, video/mp4).

## Post text (`posts/<id>.txt`)

```
TITLE: <plan title, max 100 characters>

DESCRIPTION:
<one or two sentences of the message, one emoji at most>
Quiz: <question> A, B oder C? Schreib's in die Kommentare!
<product> findest du über den Link im Profil.
👉 northloom-ch.com/products/<handle from plan.csv>
#Glaube #Jesus #Bibelquiz #Bibelvers #Christ #Schweiz #Northloom #Werbung (+1-2 fitting tags)

ANSWER: <letter> – <answer>
```
Ids are `nl` + the plan number with 3 digits (`nl002`). The `#Werbung` tag stays (it is an ad).
The product line names the matching product's shop address (plan.csv `handle`; old handles redirect).
Caption links are not clickable on Instagram/TikTok, so "Link im Profil" stays. Once Instagram
Shopping is approved, the poster also tags that product on the Reel (in the app, by browser).
