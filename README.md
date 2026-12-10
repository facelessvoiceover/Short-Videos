# ShortFactory

> **HANDOVER — read this first in a new chat.**
> Claude has no memory between conversations and the working machine is wiped each
> session. Everything needed to resume lives in the GitHub repo
> `facelessvoiceover/Short-Videos` on `main` (code, defaults, prices, character sheets),
> so **nothing has to be uploaded**; if a chat does not have the repo, Claude attaches it.
>
> **Fast start:** `python3 playbook.py` prints the defaults, decisions, runbook and
> gotchas (read from this file and `config.py`). Before any credits are spent run
> `python3 plan.py cost`; before a long render run `python3 build.py briefs/<id>.json
> --check` (seconds, renders nothing). `CLAUDE.md` has the start sequence.

## State as of 8 Dec 2026

**9 videos built, all delivered:**

| File | Story | Len | Look | Credits |
|---|---|---|---|---|
| `demo01_night_shift` | Hospital 4th floor, room 412 | 66s | cold_clinical + tiktok_punch | 12,543 |
| `b02a_level_b4` | Car park lift, the unmarked button | 70s | restrained + quiet | 3,878 |
| `b02b_lane_nine` | Swimming pool, the ninth lane | 69s | restrained + quiet | 3,878 |
| `b02c_extension_12` | Call centre, the dead desk rings | 64s | restrained + quiet | 3,877 |
| `p1_every_man_aboard` | Every Man Aboard, part 1 of 2 | n/a | illustrated + comic_red | ~2,650 + sheet 1,218 |
| `p2_every_man_aboard` | Every Man Aboard, part 2 of 2 | n/a | illustrated + comic_red | ~2,650 |
| `p1_level_minus_7` | Level -7, part 1 of 3 (Tom Brandt, cliffhanger) | 72s | illustrated + comic_red | ~2,560 + sheet ~127 |
| `p2_level_minus_7` | Level -7, part 2 of 3 (turn) | 70s | illustrated + comic_red | 2,595 |
| `p3_level_minus_7` | Level -7, part 3 of 3 (resolved; reuses 3 stills of part 2) | 79s | illustrated + comic_red | 2,564 |

**ElevenLabs account** (a snapshot; read the live balance with `account_get_usage`):
Starter, 40,000 credits/month, **39,763 used on 9 Dec 2026** (237 left; incl. a 298-credit voice sample and a 346-credit Scribe run on an attached video), resets
**3 Jan 2027, 00:37 Zurich**, no rollover. Images are about two thirds of an
illustrated video's cost, the voice is ~870-940 credits. Scribe is free only on the speech node of your own flow, after the voice has finished. Run on an attached or uploaded audio/video file it is billed at about 5.6 credits per second (346 for a 61 s video on 9 Dec 2026) and `estimate_only` under-reports it (19 per file): never feed outside media to a speech-to-text node.
The comic format also cost 1,599 for the consistency test (sheet + 3 shots).

**Flows (live in the ElevenLabs account, these do survive):**
- `I1dbGApTV8tAverhlW0o` — demo 01
- `2hz05c7gqkB3Nkm3URVq` — batch 02 (the three above)
- `eTGRBDpN3Gc8kYfljUdW` — pricing probe, no generations run
- `AS2lvVn5glvPwUsAmqXa` — holds the `peterhead_cook` character sheet (node `Fw0chrg7Cus0YaCp3XSt`)
- `ffvd5ZQml7in9iNU0Zoe` — Level -7, all three parts and the `tom_brandt` sheet (node `EE2NJXV04Gm7fcC2Ffkp`). Voices and
  stills live here, so a part can be rebuilt for free: `creative_get_flow_node` gives each node's `session_id`,
  `creative_get_flow_run_status` the signed `content_url`, download it byte for byte. Part 2's `fix*.png` were free
  crops of the raw stills (stray eyes painted out with `cv2.inpaint`, then cropped).

**The user's standing preferences, as expressed so far:** horror, 60–90s,
James voice, one finished MP4 per video with nothing left to edit, and being
told the credit cost before anything is spent. Look: since 8 Dec 2026 the comic
story format (`illustrated` + `comic_red`, 12 shots (14 until 10 Dec 2026), 1-3 part stories with one
recurring character, quality `balanced`, everything through Seedream). The
earlier photoreal "less flashy" presets (`restrained` + `quiet`) stay available.

## Settled decisions — don't re-litigate these

1. **Motion is code (stills with a virtual camera); animated clips are built but OFF (10 Dec 2026).** A fully
   generated 75 s short would cost far too much, and `motion.py` pushes in on a still for free. The owner decided on
   10 Dec 2026 to look at animation only after the first months of data (the 27 Jan format review), so
   `animate` is 0 in `config.py`. The option exists: `--animate 3` makes the hook shot and two more shots clips (the
   still is the start frame; LTX-2 Fast makes 6 s for **1,455 credits** each, +4,365 a part, the cheapest model measured:
   Kling 2.5 Turbo 2,121, Veo 3.1 Lite 2,424), `--animate 1` is the hook shot only. A missing clip shows its still.
   Do not turn it on without the owner's word. Background: YouTube's July 2026 rules list slideshows as non-monetizable.
2. **Every shot = Seedream 5.5, nothing else (8 Dec 2026).** FLUX is gone from the
   price table, the defaults and the tests. The comic look needs no photoreal hero shot.
   Measured at 9:16/2K: Seedream 5.5 98 credits, **127 with the character sheet wired
   in**; Gemini 3 Pro 1,218 (only for a sheet or a real close-up).
3. **Never ask an image model for readable text.** Use visual equivalents:
   clock *hands* at 4:14, handwriting left illegible, blank buttons.
4. **"nobody present" in every beat that does not show the character.** Beats
   that do (marked `@` in `plan.py prompts`) use the character sheet instead, so the
   face stays the same. The prompt wording lives in `plan.py`.
5. **The look is the comic story format:** `illustrated` + `comic_red`, 12 shots,
   no film grain, quality `balanced`. All defaults are in `config.py`.
6. **One character per story, one sheet per character.** The sheet is wired into
   every shot of every part (style and identity); see "Characters" below.
7. **Hook experiments run on new videos only (10 Dec 2026).** Goal: more watch time. The first
   new part is already randomised (control or variant by coin flip, so both run at the same time), one
   variable at a time, judged at 72 h by retention at 3 s with a fixed number of videos per arm. Every
   script's first sentence has 8 words or fewer. Rules, order and the log are in `posts/HOOKS.md`; read it
   before writing a script and add each posted part to its log.
8. **Daily trend research (10 Dec 2026).** A scheduled task researches platform news, viral horror
   formats and viewer demand every morning and rewrites `posts/TRENDS.md`. The producer uses its
   brief for topic-level choices only (setting, genre weighting, premise angle, title, one hashtag).
9. **Every story needs its own shape (10 Dec 2026).** YouTube's July 2026 rules list templated storylines
   and the same situation repeated as non-monetizable. `posts/STORIES.md` holds one row per story
   (genre, narrator, structure, ending, setting, title pattern). Before a script is written,
   `python3 plan.py variety ...` must say OK: at most 2 of the 6 axes may match the last story, never genre or
   ending. Add the row after the build.
10. **The first stories made from research start after the finished ones (10 Dec 2026).** The five finished
   parts (Level -7 1-3, Every Man Aboard 1-2) post first, Instagram slots 5 to 13 Jan 2027. Every story made
   from the trend brief, the variety rule or the share line posts on 15 Jan 2027 or later; no earlier slot.

A pipeline for producing 60–90 second vertical horror shorts (YouTube Shorts,
TikTok, Instagram Reels) from a handful of criteria. Output is a single
upload-ready MP4 — voiceover, word-synced captions, moving picture and score
already merged. Nothing to edit afterwards.

---

## How you order one

**The short way:** one sentence, for example "Erstelle mir ein 3-Part-Video" (1, 2 or 3
parts; 1 part is one standalone video). Claude invents the story and its title, asks only
which character sheet to use, then shows title, premise, price and the credits left once
for the whole order and waits for the yes.

Or say the criteria in chat. Anything you leave out uses the default.

> "Make me one. Genre `sleep_paralysis`, style `analog_vhs`, captions
> `one_word`, pacing `rapid`, bed `heartbeat`."

Or just: **"make me a scary one"** — that gives you
`nosleep_liminal` + `illustrated` + `comic_red` + `standard` +
`creepy_music` + James, 12 shots, `balanced` quality, at 75 seconds, with a
character you pick or create first.

`python3 plan.py menu` prints every choice. Current menu:

| Criterion | Options |
|---|---|
| **genre** | `nosleep_liminal` `haunted_place` `cosmic_dread` `creature` `cursed_object` `sleep_paralysis` `backrooms` `folk_horror` `true_crime_eerie` `ai_horror` |
| **visual_style** | `illustrated` (default) `cinematic_35mm` `analog_vhs` `cold_clinical` `moonlit_woods` `grayscale_dread` `neon_noir` `thermal_cctv` `restrained` `oil_painting_dread` |
| **caption_style** | `comic_red` (default) `tiktok_punch` `blood` `one_word` `quiet` `clean_sub` `typewriter` `none` |
| **pacing** | `slow_burn` `standard` `rapid` |
| **sound_bed** | `creepy_music` (default: dissonant music pad that tightens, drone, heartbeat, stingers, riser) `sub_drone` `room_tone` `heartbeat` `tape_hum` `silence` |
| **voice** | `james` (default) + 4 other James variants |
| **platform** | `all_platforms` (default, safe on all three) `youtube_shorts` `tiktok` `instagram_reels` |
| **quality** | `balanced` (default) `high` `light` |
| **character** | saved in `characters/`: `python3 characters.py list`, or create a new one |

---

## The model stack, and why

| Stage | Tool | Why this one |
|---|---|---|
| Story | written per video | The script is the product. Everything else serves it. |
| Voice | **ElevenLabs `eleven_v4`**, voice `James – Husky, Engaging and Bold` (`EkK5I93UQWFDigLMpZcX`) | Deep, bassy, unhurried. v4 honours inline direction tags like `[whispering]`, which is most of the performance in horror narration. |
| Caption timing | **ElevenLabs Scribe v1** (`include_timestamps: true`) | Word-level start/end, and **free** on the flow's own speech node (not on attached files). Captions land on the syllable instead of drifting. |
| Picture | **Seedream 5.5** at `9:16` / `2K`, the character sheet wired into every shot | 127 credits a still, holds identity and art style across the shots of a story. |
| Character sheet | **Seedream 5.5** (default, untested as a sheet) or **Gemini 3 Pro** (proven, 1,218 credits) | One reference image per character, reused by every part of the story. |
| Motion | **`motion.py`** (local) | See below — the big decision. |
| Score | **`audio.py`** (local, procedural) | Free, and it can be locked to the picture cuts, which bought music cannot. |
| Assembly | **ffmpeg 6.1 + libass** | Grade, film emulation and caption burn-in in one pass. |

### Why the motion is not AI video

Priced at the start of the build:

| | cost |
|---|---|
| One AI video clip (Seedance 2.5, ~5 s) | **$2.80** |
| A 75 s short needs ~10 of them | **~$28 per video** |
| One Seedream 5.5 still at 2K (sheet wired in) | **$0.025** |

So the picture is AI **stills** driven by a virtual camera written in
`motion.py`: per output frame it builds an affine matrix mapping output pixels
back into a high-resolution still, giving continuous sub-pixel zoom, pan and
roll (ffmpeg's own `zoompan` judders on integer steps). On top of that sits a
handheld drift built from incommensurate sine waves, so it breathes without
ever looping.

This is not only ~50× cheaper — for this genre it is **better**. Generative
video warps faces and hands and cannot hold a location from shot to shot. A
slow creeping push-in on a still is the horror genre's signature move anyway,
and every shot stays rock-solid consistent.

AI video is still worth it for one hero shot in a video. It is a per-video
choice, not a default.

### Cost per finished short (12 shots, existing character)

| | |
|---|---|
| Voiceover (~870 credits) | $0.17 |
| 12 stills at 2K, sheet wired in (12 × 127) | $0.31 |
| Transcription (own speech node only) | $0.00 |
| Motion, score, captions, assembly | $0.00 |
| **Total** | **≈ $0.48** (~2,400 credits) |

A new character adds its sheet once: Seedream 5.5 ~98 credits (untested as a
sheet), Gemini 3 Pro 1,218 (proven). `python3 playbook.py cost` does the sums.

---

## Characters and multi-part stories

Videos are 1-3 part stories with one recurring character. Each character lives in
`characters/<id>/`: `character.json` (look text, where its sheet is, which videos
use it) and `sheet.png`. The sheet is a three-panel reference image in the comic
style; every shot of every part is generated with it wired in, which is what keeps
the face and the art style the same (consistency test: three scenes, one man).

- **Choose:** `python3 characters.py list` shows what exists. Reuse one, or make a new one.
- **New:** `python3 characters.py new <id> --name ... --look ...` prints the sheet prompt;
  generate it (9:16, 2K), then `characters.py sheet <id> --model ... --flow ... --node ...
  --generation ... --file sheet.png` saves it into the library.
- **Part N:** `plan.py brief <video> --character <id> --story "<title>" --part N`.
- **Sheet model:** the default is Seedream 5.5 (~98 credits, **not yet tested as a
  sheet**). Gemini 3 Pro (1,218 credits) is the proven one: set `character_sheet_model`
  in `config.py` if Seedream's sheets do not hold up.
- **Close-ups drift:** an extreme close-up stops matching the sheet. Prompts therefore
  ask to keep head, shoulders and clothing in frame; for a real close-up use Gemini 3 Pro.
- **Story rules** (`python3 plan.py story --story "<title>" --parts N` prints the plan, the
  brief keeps it as `arc`):
  - Part 1 of a 2-3 part story **always ends on a cliffhanger**: the last shot withholds,
    nothing about it is answered in that part.
  - The last part's ending is **drawn at random once per story**: *resolved* (the mystery is
    solved, every question answered) or *open* (one central riddle stays open on purpose).
    The draw uses the story title, so every part agrees; `--arc-seed N` draws again, only on
    request. A 1-part video stands alone and ends like a last part.
  - A middle part (3-part stories) ends on a turn: one answer, then a bigger question.
  - In every part the viewer understands what is on screen and is never lost; only the
    cause may stay hidden.
  - Write the script against the plan, not before it. After a *resolved* ending check that
    no question any part raised is left unanswered.
- The first sheet carries printed panel titles although its prompt said no text; the
  prompt template now also says "no panel titles, no captions".

## Runbook

0. **Character** — `python3 characters.py list`, then pick a saved character or
   make a new one (`characters.py new` prints the sheet prompt; generate it, then
   register it with `characters.py sheet`). Parts 2 and 3 of a story always reuse
   the character of part 1. Use one ElevenLabs flow per story: the sheet node has to
   sit on the same flow as the shots that use it (bringing a sheet into another flow
   with `creative_add_flow_asset_node` and its `generation_id` is untested).
1. **Script** — write it against `python3 plan.py story --parts N` (see "Story
   rules") and the genre's `structure`, 165–200 words for 60–90 s. The first sentence
   is the hook and gets oversized captions. Save it as `script_p<N>.txt`, then price it
   with `plan.py cost --script script_p<N>.txt`; no credit is spent before that.
2. **Voiceover** — the script with its audio tags ("Voice direction"), `plan.py cost
   --script` first. Then `creative_create_flow`, then `creative_generate_speech` on that
   flow with the James `voice_id`, `generations_count: 1`, no `voice_settings`.
3. **Timings** — add the speech node as the source of a `speech-to-text` node,
   set `include_timestamps: true` **before running it**, then run.
   *The default is `false` and silently gives you a transcript with no times.*
4. **Stills** — one `image-generation` node per beat, model
   `bytedance-seedream-5.5`. `creative_generate_image` cannot set parameters, so
   build the nodes with `creative_add_flow_node` carrying
   `model_parameters: {"aspect_ratio": "9:16", "resolution": "2K"}` and
   `connect_from: [<sheet node id>]` (every shot gets the sheet: style and identity),
   then fire them together with `creative_run_flow_nodes`.
   Write the prompts with `plan.py prompts illustrated --character <id> "@<beat with
   him>" "<empty scene>" ...`: a beat starting with `@` shows the character.
5. **Fetch** — download `full_res_url` **byte-for-byte**. ElevenLabs signs the
   whole query string including the `response-content-disposition` filename;
   rewriting any part of it returns 403.
6. **Build** — `python3 plan.py brief <id> --character <char> --story "<title>"
   --part N --parts P`, drop the assets into `assets/<id>/`, run
   `python3 build.py briefs/<id>.json --check` (stops early on a missing font, a video
   over the platform limit, or a still made at the wrong size), then
   `python3 build.py briefs/<id>.json`. The brief records the video under the
   character and holds the part's ending rule (`arc`).

Before step 2 spends anything: `python3 plan.py cost --script script_p<N>.txt
--credits-left <n>` prints the credits for the video and the cheaper options
(`--new-sheet <model>` for a new character).

Always `estimate_only: true` before a batch. Never re-issue a generation call
to retry — it charges twice.

---

## Files

```
config.py   every preset: genres, styles, captions, pacing, beds, voices, quality
plan.py     style-ifies shot prompts; scaffolds briefs; prints the menu
motion.py   the virtual camera — affine per-frame transforms, easing, handheld
captions.py Scribe timings -> ASS; word cards, active-word highlight, pop-in
audio.py    procedural score: sub drone, air, heartbeat, cut stingers, riser
build.py    orchestrates everything into the final MP4 (--check = dry run)
characters.py  character library: list, new, sheet, link; characters/<id>/ holds the sheets
playbook.py    live defaults, characters and README sections in one command
test_pipeline.py  fast checks, no credits: python3 test_pipeline.py
smoke_test.py     free end-to-end build from made-up stills and voice
```

## Output spec

1080×1920, H.264 High, yuv420p, 30 fps, `+faststart`; AAC 192 kbps 48 kHz
stereo, loudness-normalised to −14 LUFS with true peak ≤ −1.5 dBFS — the
target all three platforms normalise to. Captions sit inside the tightest
safe area of the three, so one file is safe to post everywhere.

## Known limits

- **Render time** ≈ 4–5 min per 65 s video on this 2-core box. CPU bound.
  After the 8 Dec speed-ups (x264 `faster`): about 25% less for the heavy
  styles.
- **File size** — film grain is incompressible, the comic look has none. Quality
  caps the bitrate: `balanced` (default) ~6 Mbps ≈ 50 MB/min, `high` ~9 Mbps ≈ 75,
  `light` ~4 Mbps ≈ 33.
- **Text in images** — never ask the image model for readable words. Use
  visual equivalents (clock *hands* at 4:14, handwriting left illegible).
- **`true_crime_eerie`** — invented names and places only, never real cases
  or real people.
- The ElevenLabs steps need the MCP connector; only `build.py` runs offline.

---

## Gotchas learned the hard way (all cost time; don't repeat them)

1. **Signed URLs must be byte-for-byte.** ElevenLabs signs the *entire* query
   string including the `response-content-disposition` filename. Rewriting any
   part of it → 403. When a tool result is persisted to a file, parse it as
   JSON (it is `[{"type":"text","text":"<json string>"}]`, so decode twice) —
   regexing the raw bytes mangles the signature and every download fails.
2. **Scribe defaults `include_timestamps` to false**, silently. Set it on the
   node *before* running, or you get a transcript with no times and have to
   re-run.
3. **`creative_generate_image` cannot set parameters.** It defaults to 16:9 at
   1K. Build nodes with `creative_add_flow_node` carrying
   `{"aspect_ratio":"9:16","resolution":"2K"}`, then `creative_run_flow_nodes`.
4. **Scribe returns `[whispering]` / `[quietly]` as ordinary words.**
   `captions.py` filters bracketed tokens — keep that filter. A multi-word tag
   (`[long pause]`, `[trembling voice]`) arrives as two tokens (`[long`, `pause]`);
   the filter drops every token from the one starting with `[` to the one ending
   with `]` (before this, those tags were burned into the video).
5. **Film grain is incompressible.** First build was 248 MB at CRF 19. Capped
   VBR fixed it. The `restrained` style (grain 4) lands at ~45 MB/70s and
   renders in 2.5 min; the heavy styles (grain 9+) at ~77 MB and 4.5 min.
6. **Always `estimate_only: true` before a batch**, and never re-issue a
   generation call to retry — it charges twice.
7. **Run Scribe only after the voice has finished** (wait ~20 s): estimated too
   soon it shows credits, afterwards it costs 0. Only for the flow's own speech node: an attached
   video or audio file is billed (see "Cost model").
8. **Look at every still before building.** The eyes phrase of the `illustrated`
   style made Seedream paint eyes on hands, walls, a logbook and even cars with
   eyes (a Pixar lookalike): 4 of 12 stills of Level -7 part 2 were unusable and
   a retry costs 127 each. `plan.py prompts` now drops that phrase for empty
   scenes (beats without "@"). Free repairs: reuse a good still twice with a
   different crop, or crop the flaw out; inpainting only works on flat areas.
   Seedream also writes digits wrongly (a "6" came out as "3"): crop them out.

## Cost model

| | Credits | USD |
|---|---|---|
| Voiceover, ~160-170 words | ~870-930 | $0.17-0.19 |
| Seedream 5.5 still @ 9:16 2K, sheet wired in | 127 | $0.025 |
| Seedream 5.5 still, no reference | 98 | $0.02 |
| Character sheet, once per character: Seedream 5.5 / Gemini 3 Pro | ~98 / 1,218 | $0.02 / $0.24 |
| Transcription, motion, score, captions, assembly | 0 | $0 |
| **12-shot video, existing character** | **~2,400-2,470** | **~$0.48-0.49** |

~16 videos/month on the current 40,000 allowance, ~18 when parts 2-3 reuse location stills (more when a sheet is shared).
Creator ($22, 121,000 credits) would give ~44/month. `python3 playbook.py cost` does the sums.

## Voice direction and sound

**The narrator** has to sound tense and, in parts, afraid, and follow the story. On
`eleven_v4` that comes from **audio tags** in the script, not from voice settings (the
model guide says to leave `voice_settings` out of a new voiceover).

- Tags are free words in square brackets right before the words they color. A tag holds
  until the next one, so change it where the delivery changes, not every sentence. They
  describe how a line is spoken, not what he does: `[walking]` or `[music]` are not performed.
- Vocabulary for horror: `[cautiously]` `[nervous]` `[softly]` `[whispers]`
  `[trembling voice]` `[breathless]` `[gasps]` `[exhales]` `[slowly]` `[short pause]`
  `[pause]` `[long pause]`. Two can be stacked: `[nervous] [whispers]`.
- Let the fear build with the story: the hook is calm but uneasy (`[cautiously]`,
  `[softly]`), the middle rises (`[nervous]`, then `[trembling voice]`), the peak is
  breathless (`[breathless]`, `[gasps]`). A cliffhanger ends on `[whispers]` and a
  `[long pause]`. A *resolved* ending lets the fear drain (`[exhales]`, `[slowly]`); an
  *open* ending stays unsettled (`[softly]`, `[cautiously]`).
- Punctuation directs too: an ellipsis is a long pause, an em-dash a short beat, a
  CAPITALIZED key word sparingly for emphasis.
- Budget: about 6-12 tags per script. Tags are characters you pay for (~1.03 credits each),
  `plan.py cost --script` counts them and warns about a flat read (no tags), a single tag
  all the way, action tags and the word count.
- Not yet judged by ear: how strongly `[trembling voice]` plays with James. A second take
  costs the full price, so listen to the first one and ask before regenerating.

**The music** is the `creepy_music` bed: a dissonant pad that tightens over the video, with
drone, heartbeat, cut stingers and a riser into the last shot. It is part of the video, mixed
relative to the voice (`audio.duck_and_mix`): ~18 dB under the narrator while he speaks and
~11 dB under him in the pauses, so the music is felt and every word stays clear. Measured
with speech-like test audio and guarded by `test_pipeline.py`, for a louder and a quieter
voiceover. Before 8 Dec the bed sat ~26 dB under the voice and was hardly audible, and old
briefs with `bed_db: -19` are now relative too (quiet). If you want more music,
raise `bed_db` in the brief (`-4` is the default; `-2` is louder).

## Post text (TikTok)

Every finished video ships with its post text, because all of them go to TikTok. Save it
as `posts/<video_id>.txt` and show it in the reply, next to the MP4. Write it in the
language of the narration (English). The file has two blocks, the poster task copies them as they are:

    TITLE:
    <the title line>

    DESCRIPTION:
    <one sentence, then the share line as a second sentence>
    Fictional story. Illustrated with AI-generated images and narrated with an AI voice.
    <the hashtag line>

- **Disclosure line (new stories from 10 Dec 2026):** the fixed sentence above, on its own line before the
  hashtags. Labels cost no reach on Instagram or TikTok and no monetization on YouTube, and nobody has said
  whether an AI narrator needs one, so every post carries it (the Instagram flag `is_ai_generated` is set by
  the poster; set TikTok's AI-generated content switch and YouTube's AI-use attribute by hand).
- **Title:** a short hook line, no spoilers, ending with the part marker, e.g.
  `He signed on for one night. Part 1/2`.
- **Share line (new stories from 10 Dec 2026):** the last sentence of the description, before the
  hashtags, asking the viewer to send the video to someone, tied to the story's setting or job, e.g.
  `Send this to someone who works nights.` Instagram ranks sends per reach. Vary the wording, no "like and
  follow" bait. It sits inside `DESCRIPTION:`, so the poster task puts it on Instagram and YouTube alike.
- **Description:** one or two lines that set the scene without answering the cliffhanger,
  then 3-5 hashtags: one series tag (the same on every part, e.g. `#everymanaboard`), one
  or two genre tags (`#horror`, `#scarystories`, `#nosleep`) and one reach tag
  (`#fyp`). Part 1 does not name the ending; the last part may.
- **Length:** the web sources disagree on TikTok's caption cap (2,200 vs 4,000 characters,
  hashtags included; checked 8 Dec 2026), so stay far below 2,200. Only the first ~100
  characters show in the feed, so the hook goes first. Hashtags beyond the fifth may not
  count as hashtags.

## Spending fewer credits

Priority: as few credits as possible, same quality. Animation (off by default, opt-in) would be the big cost (below). `python3 plan.py cost --script
script.txt --credits-left N` prices a video before anything is generated. **Nothing is
generated without the user's yes** to that price: ask first, and show the credits left
afterwards and how many more videos of the same kind fit. Default
12 shots, 844-character script (credits, 8 Dec 2026 prices):

| Setup | Credits |
|---|---|
| 12 Seedream 5.5 stills with the sheet wired in + voice (default) | 2,393 |
| part 2 or 3 with 3 location stills of an earlier part (`--reuse`, `--stills 9`) | 2,012 |
| `--stills 10`: 2 shots re-use a still, re-framed | 2,139 |
| first part with a new character, sheet by Seedream 5.5 / by Gemini 3 Pro | 2,491 / 3,611 |
| (until 10 Dec 2026 the default was 14 stills: 2,647) | |
| **opt-in, off by default:** the same plus 3 clips (`--animate 3`, 1,455 each) | 6,758 |
| part 2 or 3 with 3 reused stills and 3 clips | 6,377 |
| `--animate 1` (hook shot only) / `--animate 2` / `--animate 4` | 3,848 / 5,303 / 8,213 |

On 40,000 credits a month: **17 parts with no clips (the default; every second day fits)**. If clips are ever
turned on: about 6 parts with 3 clips (a post every 5th day), about 5 with 4, about 8 with 2, about 11 with 1;
every second day with 3 clips needs about 100,000 credits a month.

What drives the bill, and what to do about it:

- **Clips (opt-in only) are 1,455 credits each** (LTX-2 Fast, 6 s, 1080p; audio on or off costs the same, so turn it off).
  Make the first clip of a story alone and look at it before the other two: ffprobe it (about 6 s, 9:16)
  and check it moves and keeps the comic look. A clip that warps a face, or fails, is not used: leave the file out
  and the still plays. Per part: `plan.py brief` prints the shots, then one `video-generation` node per clip
  (`creative_add_flow_node`, model `ltx-v2-fast`, `model_parameters {"duration_secs": 6, "target_fps": 25,
  "resolution": "1080p", "generate_audio": false}`, `connect_from` the shot's still node, prompt = the still's
  scene + the clip prompt `plan.py` prints), `estimate_only` first, save as `assets/<id>/clipNN.mp4`.
- **Voice is ~1.03 credits per script character**, about a third of a video. Every
  100 characters cut from the script save ~103 credits. Finish and approve the script
  before the voice is generated: a second voiceover costs the full price again.
- **One sheet per character, reused by every part.** A new sheet is 98 credits
  (Seedream, untested) or 1,218 (Gemini 3 Pro, proven); parts 2 and 3 pay nothing.
- **Parts 2 and 3 reuse 3 location stills** (an establishing shot, the corridor, the room; never a close-up of the character) of an earlier part of the same story: `plan.py brief <id> ... --reuse 2=assets/<earlier id>/shot02.png 5=... 9=...`, and price and generate only the other 9 (`--stills 9`; the part's own files are numbered shot01.. over the paid shots in story order). Saves 381 credits a part. Part 3 of Level -7 did it by hand.
- **Stills are the rest** (127 each with the sheet). A re-used still is shown again
  tighter and off-centre (about 1.25x, so slightly softer). Film grain hid that in the
  photoreal looks; the comic look has no grain, so it may show more. Judge the first
  one by eye before relying on it.
- **Never pay twice:** `estimate_only: true` before every batch, never repeat a
  generation call, one ElevenLabs flow per story.
- **Everything else is free:** transcription (own speech node), motion, captions, score, assembly,
  `build.py --check`, `test_pipeline.py`, `smoke_test.py`. Run them before a render.
- **Untested option:** a cheaper voice model. It costs credits to judge, so it needs the user's yes.

## Posting (YouTube, Instagram; TikTok stays manual)

Posting runs through the Windsor.ai connector, account ids from `get_connectors`. Facts measured on 9 Dec 2026:

- **YouTube** `upload_video`: free plan allows **1 upload a day** (resets midnight Pacific). Upload private with
  `publish_at` set; the file comes from a public URL, at most 100 MB.
- **Instagram** `create_video_post` works from a jsDelivr link (tested). It publishes at once, it cannot
  schedule, and Windsor **cannot delete** media (no permission): never test-post, the post stays until deleted in the app.
- **TikTok**: Windsor's app refuses unverified domains, so TikTok is uploaded by hand from the full-quality MP4.
- **Hosting** (since 10 Dec 2026, Short-Videos is public): the shell cannot upload to Cloudflare R2. A new part's copy
  (at most 18.5 MB; jsDelivr limit 20 MB) is committed as `media/<id>.mp4` in this repo and served as
  `https://cdn.jsdelivr.net/gh/facelessvoiceover/Short-Videos@<commit sha>/media/<id>.mp4`. Always pin the full sha.
  Once the Reel is posted and the YouTube video uploaded, the producer task (step 4a of its run) moves the file to `main` of
  `facelessvoiceover/short-videos-media` (the archive, where the first five parts already are) and removes it from
  `media/`. The pinned link keeps working. Tag pushes and branch deletes are blocked by the proxy.
- **Scheduling** (10 Dec 2026): an unattended run cannot create scheduled tasks (the platform asks the
  user, and nobody is there), so the producer only appends rows to `posts/QUEUE.md`. The recurring task
  "ShortFactory poster" (daily 17:41 Zurich) does the posting: Instagram on the slot date, YouTube one
  upload a day ahead of it. Row format and statuses are at the top of `posts/QUEUE.md`.
  `add_repo` is not available in these runs either; the clones in `/home/claude` are already there.

## Requirements

Needs: ffmpeg with libass, Python 3 with numpy + Pillow, a bold font
(Montserrat/Poppins). No other dependencies. Only the ElevenLabs steps need
network; `build.py` runs fully offline.
