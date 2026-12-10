# Hook experiments (retention log)

Goal: more viewers still watching at second 3, then more watch time. Only NEW videos take part;
nothing already posted is re-made. The producer reads this file before it writes scripts; the
daily report fills the numbers.
Status: **test 1 (bold open) starts with the first new story** (made from 3 Jan 2027, posts from
15 Jan 2027). Revised 10 Dec 2026 after the hook research (see Decisions).

## Why the plan looks like this

- At about 250 views per video, 88% of the difference between two videos is the story itself and
  only 12% is viewer sampling. Small effects (+20%) are invisible; only a bold contrast shows.
- Our own TikTok curve (9 videos, 10 Dec 2026): 62% still watching at 1 s, 34% at 2 s, 25% at 3 s,
  7% at 10 s. The hook has about 3 seconds, which is 7-8 spoken words.
- Planned cadence is one part every 2 days (about 15 a month), so 15 Jan to 30 Mar 2027 holds
  about 37 parts: room for two tests of 16-20 parts each.

## Rules

0. **Standing script rule (every part, both arms, not a variable):** the first sentence has 8 words
   or fewer. The first 12 words are shown oversized on screen already (`--hook-words`).
1. **No baseline phase.** Randomise from the first new part, so control and variant run at the same
   time and drift in topic and audience cancels out.
2. **One variable at a time**, in this order. Skip a variable the pipeline cannot do without a code
   change and write "skipped: needs code" in the Decisions table (a code change starts with the
   ponytail skill, see CLAUDE.md).

   | # | Variable | Control | Variant | Extra credits per part |
   | --- | --- | --- | --- | --- |
   | 1 | Bold open (one bundle) | Calm scene-setting first line, establishing first still | Cold open: the most alarming line first, context after; first still is a character close-up with the threat in frame | 0 to about 29 (price with `plan.py cost`) |
   | 2 | Length | 165-200 words, 12 shots | 100-120 words, 8 shots, about 35-45 s | about -850 |
   | 3 | On-screen hook words | `--hook-words 12` | `--hook-words 6` | 0 |
   | 4 | Voice, line one | Standard audio tags | A whisper tag on the first line (slows delivery, so it runs last) | 0 |

   The opener and the first frame are one bundle on purpose: separately they are too small to see.
3. **Assignment.** Draw the arm for each part when its script is written
   (`python3 -c "import random; print(random.choice(['control','variant']))"`). If one arm is
   ahead by 2 or more videos, give the other arm. Never choose by taste. Log the part number; part 1
   and later parts differ, so the report checks part 1 alone as a sanity read.
4. **Cost rule.** A variant that prices more than 5% above the control is not made (`plan.py cost`).
5. **Metrics at 72 hours after posting**, from Windsor `get_data`, one value per video:
   - **Primary: retention at 3 s.** TikTok: `video_view_retention_percentage` where
     `video_view_retention_second` is 3 (a fraction, 0.25 = 25%). Instagram, for confirmation:
     100 minus `media_reel_skip_rate`. YouTube, logged only: `engaged_views` divided by `views`.
   - **Secondary:** average watch seconds (TikTok `video_average_time_watched`, Instagram
     `media_reel_avg_watch_time` divided by 1000).
   - **Logged, never decisive:** views, full-watch rate, watch share (average seconds / `Len s`;
     it rewards a shorter video mechanically), and Instagram sends per reach (`media_shares` /
     `media_reach`).
   - Store the TikTok retention at 1, 2, 3, 5 and 10 s in the Log: Windsor's trial plan keeps only
     30 days, so the curve is lost if it is not written down.
   - Never average a rate across videos. Compare per-video values by arm (mean and median).
6. **Decision, after a fixed number of videos with 72 h data per arm** (8 for a free variable, 10
   for one that adds more than 1% to the price; no peeking, no early stop):
   - **Free or cheaper variable** (adds at most 1% to the price): the arm with the higher mean
     retention at 3 s becomes the default. A wrong pick costs nothing.
   - **Variable that adds more than 1%:** the variant's mean must be at least 20% above the
     control's, and Instagram (once it has 6 or more videos per arm) must point the same way.
   - **Length (variable 2):** adopt the shorter format if credits per average watched second fall
     by at least 15% (credits of the part divided by average watch seconds), whatever the
     retention at 3 s says.
   - The winner goes into the Decisions table and the daily report tells the owner.
7. **No chance-driven stop.** Each test runs to its planned number of videos, then the next
   variable starts. Review with the owner after 12 weeks (about 30 Mar 2027), or earlier if output
   falls below 8 parts a month, and propose the findings as a skill.
8. **Instagram Trial Reels (optional):** `create_video_post` takes `trial_params`; a Trial Reel is
   shown to non-followers first. Eligibility is disputed (200 or 1,000 followers), so a new account
   probably cannot use it yet. Try only after the normal post path has worked once.

## Story variety (not a test)

The art style stays comic. To avoid a one-template channel, rotate the story genre instead:
`plan.py brief --genre <g>` has 10 genres (backrooms, cosmic_dread, creature, cursed_object,
folk_horror, haunted_place, nosleep_liminal, sleep_paralysis, true_crime_eerie, ai_horror).
Never repeat the previous story's genre; prefer a genre not used yet (`grep genre briefs/*.json`).
Also vary the narrator pattern (diary, transcript, witness account). This applies to every part,
and is not a hook variable. The rule is enforced by `python3 plan.py variety` against
`posts/STORIES.md` (README settled decision 9).

**What every new part shares:** Instagram and TikTok posts carry a share line and one disclosure
sentence, so all arms have them. The five finished parts (no share line) are not comparable with
new parts, and no new part posts before 15 Jan 2027 (README settled decision 10).

## Context snapshot, 10 Dec 2026 (not the control)

TikTok, 9 videos on the channel (the five finished parts among them), 60-90 s long:
about 80-520 views each, average watch 3-8 s, full-watch rate 0-4%. Retention: 62% at 1 s, 34% at
2 s, 25% at 3 s, 7% at 10 s. Instagram and YouTube have no data yet.

## Log (one row per posted part; the daily report fills the numbers at 72 h)

| Posted | Id | Story | Part | Genre | Len s | Variable | Arm | TikTok ret. % at 1 / 2 / 3 / 5 / 10 s | TikTok avg s / full % | IG avg s / skip % / sends per reach % | YouTube engaged / views % |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

## Decisions

| Date | Decision |
| --- | --- |
| 2026-12-10 | Plan set: baseline of 6 new parts, then one variable at a time. |
| 2026-12-10 | Plan revised after the hook research (owner delegated the decision): no baseline phase, bold open bundle first, retention at 3 s as primary metric, fixed videos per arm, no chance-driven stop, 8-word first sentence for every part. |
