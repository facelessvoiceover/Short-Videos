# ShortFactory

> **HANDOVER — read this first in a new chat.**
> Claude has no memory between conversations and the working machine is wiped
> each session. To pick up where this left off: upload `shortfactory.zip`,
> unzip it, and tell Claude "this is my ShortFactory toolkit, read the README".
> Everything needed to resume is in this file.

> **Update 8 Dec 2026:** the code now lives in the GitHub repo
> `facelessvoiceover/Short-Videos`, so no zip is needed to resume. `CHANGES.md`
> lists what was fixed and improved, and how to rewind it. Before any credits
> are spent run `python3 plan.py cost`; before a long render run
> `python3 build.py briefs/<id>.json --check` (seconds, renders nothing).

## State as of 3 Dec 2026

**4 videos built, all delivered:**

| File | Story | Len | Look | Credits |
|---|---|---|---|---|
| `demo01_night_shift` | Hospital 4th floor, room 412 | 66s | cold_clinical + tiktok_punch | 12,543 |
| `b02a_level_b4` | Car park lift, the unmarked button | 70s | restrained + quiet | 3,878 |
| `b02b_lane_nine` | Swimming pool, the ninth lane | 69s | restrained + quiet | 3,878 |
| `b02c_extension_12` | Call centre, the dead desk rings | 64s | restrained + quiet | 3,877 |

**ElevenLabs account:** Starter, 40,000 credits/month, **24,388 used**, resets
**2 Jan 2027**, no rollover. Images are ~93% of every video's cost; the voice
is a rounding error. Transcription is free.

**Flows (live in the ElevenLabs account, these do survive):**
- `I1dbGApTV8tAverhlW0o` — demo 01
- `2hz05c7gqkB3Nkm3URVq` — batch 02 (the three above)
- `eTGRBDpN3Gc8kYfljUdW` — pricing probe, no generations run

**The user's standing preferences, as expressed so far:** horror, 60–90s,
James voice, "less flashy" look (hence the `restrained` + `quiet` presets),
wants one finished MP4 per video with nothing left to edit, and wants to be
told the credit cost before anything is spent.

## Settled decisions — don't re-litigate these

1. **Motion is code, not AI video.** AI video is ~$2.80 per 5s clip, so a 75s
   short would be ~$28. `motion.py` does it for free and looks better for
   horror. Revisit only for a single hero shot (LTX-2 Fast, ~1,454 credits).
2. **Shot 1 = FLUX 3, shots 2-8 = Seedream 5 Lite.** FLUX is 1,454 credits and
   photoreal; Seedream is 212 and slightly synthetic-looking. The opening
   frame decides whether anyone watches, so it gets the expensive model.
   This mix cut cost per video by 69% with no visible loss.
   Measured at 9:16/2K: Seedream 5 Lite 212 · Krea 3 (fast) 604 ·
   Gemini 3.1 Flash 612 · FLUX 3 1,454. Krea 3 is untested and may be the
   better middle option — worth 604 credits to find out.
3. **Never ask an image model for readable text.** Use visual equivalents:
   clock *hands* at 4:14, handwriting left illegible, blank buttons.
4. **"nobody present" in every image prompt.** No people means no warped faces
   and no character-continuity problem across shots.



A pipeline for producing 60–90 second vertical horror shorts (YouTube Shorts,
TikTok, Instagram Reels) from a handful of criteria. Output is a single
upload-ready MP4 — voiceover, word-synced captions, moving picture and score
already merged. Nothing to edit afterwards.

---

## How you order one

Say the criteria in chat. Anything you leave out uses the default.

> "Make me one. Genre `sleep_paralysis`, style `analog_vhs`, captions
> `one_word`, pacing `rapid`, bed `heartbeat`."

Or just: **"make me a scary one"** — that gives you
`nosleep_liminal` + `cinematic_35mm` + `tiktok_punch` + `standard` +
`sub_drone` + James, at 75 seconds.

`python3 plan.py menu` prints every choice. Current menu:

| Criterion | Options |
|---|---|
| **genre** | `nosleep_liminal` `haunted_place` `cosmic_dread` `creature` `cursed_object` `sleep_paralysis` `backrooms` `folk_horror` `true_crime_eerie` `ai_horror` |
| **visual_style** | `cinematic_35mm` `analog_vhs` `cold_clinical` `moonlit_woods` `grayscale_dread` `neon_noir` `thermal_cctv` `oil_painting_dread` |
| **caption_style** | `tiktok_punch` `blood` `one_word` `clean_sub` `typewriter` `none` |
| **pacing** | `slow_burn` `standard` `rapid` |
| **sound_bed** | `sub_drone` `room_tone` `heartbeat` `tape_hum` `silence` |
| **voice** | `james` (default) + 4 other James variants |
| **platform** | `all_platforms` (default, safe on all three) `youtube_shorts` `tiktok` `instagram_reels` |
| **quality** | `high` `balanced` `light` |

---

## The model stack, and why

| Stage | Tool | Why this one |
|---|---|---|
| Story | written per video | The script is the product. Everything else serves it. |
| Voice | **ElevenLabs `eleven_v4`**, voice `James – Husky, Engaging and Bold` (`EkK5I93UQWFDigLMpZcX`) | Deep, bassy, unhurried. v4 honours inline direction tags like `[whispering]`, which is most of the performance in horror narration. |
| Caption timing | **ElevenLabs Scribe v1** (`include_timestamps: true`) | Word-level start/end, and **free** on this account. Captions land on the syllable instead of drifting. |
| Picture | **FLUX 3 Image** at `9:16` / `2K` | Natively vertical at 1536×2736, strong at atmospheric light. Renders above 1080p, so the camera can push in without softening. |
| Motion | **`motion.py`** (local) | See below — the big decision. |
| Score | **`audio.py`** (local, procedural) | Free, and it can be locked to the picture cuts, which bought music cannot. |
| Assembly | **ffmpeg 6.1 + libass** | Grade, film emulation and caption burn-in in one pass. |

### Why the motion is not AI video

Priced at the start of the build:

| | cost |
|---|---|
| One AI video clip (Seedance 2.5, ~5 s) | **$2.80** |
| A 75 s short needs ~10 of them | **~$28 per video** |
| One FLUX 3 still at 2K | **$0.29** |

So the picture is AI **stills** driven by a virtual camera written in
`motion.py`: per output frame it builds an affine matrix mapping output pixels
back into a high-resolution still, giving continuous sub-pixel zoom, pan and
roll (ffmpeg's own `zoompan` judders on integer steps). On top of that sits a
handheld drift built from incommensurate sine waves, so it breathes without
ever looping.

This is not only ~10× cheaper — for this genre it is **better**. Generative
video warps faces and hands and cannot hold a location across eight shots. A
slow creeping push-in on a still is the horror genre's signature move anyway,
and every shot stays rock-solid consistent.

AI video is still worth it for one hero shot in a video. It is a per-video
choice, not a default.

### Cost per finished 65 s short

| | |
|---|---|
| Voiceover (~900 chars) | $0.18 |
| 8 stills at 2K | $2.33 |
| Transcription | $0.00 |
| Motion, score, captions, assembly | $0.00 |
| **Total** | **≈ $2.51** |

Levers: drop to 6 shots (**$1.93**), or 1K stills (**~$0.65**, but they need
upscaling and go soft).

---

## Runbook

1. **Script** — written to the genre's `structure`, 165–200 words for 60–90 s.
   The first sentence is the hook and gets oversized captions.
2. **Voiceover** — `creative_create_flow` first, then
   `creative_generate_speech` on that flow with the James `voice_id` and
   `generations_count: 1`.
3. **Timings** — add the speech node as the source of a `speech-to-text` node,
   set `include_timestamps: true` **before running it**, then run.
   *The default is `false` and silently gives you a transcript with no times.*
4. **Stills** — one `image-generation` node per beat.
   `creative_generate_image` cannot set parameters, so build the nodes with
   `creative_add_flow_node` carrying
   `model_parameters: {"aspect_ratio": "9:16", "resolution": "2K"}`,
   then fire them together with `creative_run_flow_nodes`.
   Use `plan.py prompts <style> "<beat>" ...` to style the prompts.
5. **Fetch** — download `full_res_url` **byte-for-byte**. ElevenLabs signs the
   whole query string including the `response-content-disposition` filename;
   rewriting any part of it returns 403.
6. **Build** — `python3 plan.py brief <id> --genre ... --style ...`, drop the
   assets into `assets/<id>/`, run `python3 build.py briefs/<id>.json --check`
   (stops early on a missing font, a video over the platform limit, or a still
   made at the wrong size), then `python3 build.py briefs/<id>.json`.

Before step 2 spends anything: `python3 plan.py cost --script script.txt
--credits-left <n>` prints the credits for the video and the cheaper options.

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
test_pipeline.py  fast checks, no credits: python3 test_pipeline.py
smoke_test.py     free end-to-end build from made-up stills and voice
CHANGES.md  what changed on 8 Dec 2026, stats, open items, how to rewind
```

## Output spec

1080×1920, H.264 High, yuv420p, 30 fps, `+faststart`; AAC 192 kbps 48 kHz
stereo, loudness-normalised to −14 LUFS with true peak ≤ −1.5 dBFS — the
target all three platforms normalise to. Captions sit inside the tightest
safe area of the three, so one file is safe to post everywhere.

## Known limits

- **Render time** ≈ 4–5 min per 65 s video on this 2-core box. CPU bound.
  After the 8 Dec speed-ups (x264 `faster`): about 25% less for the heavy
  styles, see `CHANGES.md` for measured numbers.
- **File size** — film grain is incompressible. `high` ≈ 75 MB/min. Use
  `balanced` or `light` if uploading from a phone over mobile data.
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
   `captions.py` filters bracketed tokens — keep that filter.
5. **Film grain is incompressible.** First build was 248 MB at CRF 19. Capped
   VBR fixed it. The `restrained` style (grain 4) lands at ~45 MB/70s and
   renders in 2.5 min; the heavy styles (grain 9+) at ~77 MB and 4.5 min.
6. **Always `estimate_only: true` before a batch**, and never re-issue a
   generation call to retry — it charges twice.

## Cost model

| | Credits | USD |
|---|---|---|
| Voiceover, ~170 words | ~930 | $0.19 |
| FLUX 3 hero still @ 9:16 2K | 1,454 | $0.29 |
| Seedream 5 Lite still @ 9:16 2K | 212 | $0.04 |
| Transcription, motion, score, captions, assembly | 0 | $0 |
| **Mixed 8-shot video** | **~3,878** | **~$0.78** |

~10 videos/month on the current 40,000 allowance. Creator ($22, 121,000
credits) would give ~31/month.

## Spending fewer credits

`python3 plan.py cost` prices a video before anything is generated. For the
default 8 shots and a 900-character script (credits, from the table above):

| Setup | Credits |
|---|---|
| FLUX opener + 7 Seedream stills (default, 8 stills) | ~3,865 |
| `--stills 6`: 2 shots re-use a still, re-framed | ~3,441 |
| `--opener-model seedream-5-lite`: cheap opening still too | ~2,623 |
| both | ~2,199 |

A re-used still is shown again tighter and off-centre (about 1.25x, so slightly
softer; grain hides most of it). Judge the first one by eye before relying on
it. The opening still stays FLUX by default (settled decision 2).

## Rebuilding from the zip

```bash
unzip shortfactory.zip && cd shortfactory
python3 plan.py menu                      # all criteria
python3 plan.py prompts restrained "<beat>" "<beat>" ...
python3 plan.py brief <id> --style restrained --captions quiet --pacing slow_burn
# generate VO + stills on ElevenLabs, drop them in assets/<id>/
python3 build.py briefs/<id>.json
```

Needs: ffmpeg with libass, Python 3 with numpy + Pillow, a bold font
(Montserrat/Poppins). No other dependencies. Only the ElevenLabs steps need
network; `build.py` runs fully offline.
