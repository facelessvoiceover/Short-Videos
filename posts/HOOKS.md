# Hook experiments (watch-time log)

Goal: raise average watch time. Only NEW videos take part; nothing already posted is re-made.
The producer reads this file before it writes scripts; the daily report appends the numbers.
Status: **baseline phase** (no new video has been posted yet; posting starts 5 Jan 2027).

## Rules

1. **Baseline first.** The first 6 new parts use the standard format (no variant). Their
   72-hour numbers are the control.
2. **One variable at a time**, in this order. Skip a variable the pipeline cannot do without a
   code change and write "skipped: needs code" in the Decisions table (a code change starts
   with the ponytail skill, see CLAUDE.md).

   | # | Variable | Control | Variant |
   | --- | --- | --- | --- |
   | 1 | Opener | Calm scene-setting first line | Cold open: the most alarming line first, context after |
   | 2 | First frame | Establishing scene | Character close-up with the threat in frame |
   | 3 | Voice, line one | Standard audio tags | A whisper tag on the first line |
   | 4 | On-screen hook words | `--hook-words 12` (default: first 12 words oversized) | `--hook-words 6` (first 6 words oversized) |
   | 5 | Length (optional) | 165-200 words | 100-120 words, 8 shots, about 35-45 s |

3. **Assignment.** Draw the variant for each part when its script is written
   (`python3 -c "import random; print(random.choice(['control','variant']))"`). If one arm is
   ahead by 2 or more videos, give the other arm. Never choose by taste. Variants 1, 3 and 4
   change only the script, the tags or `--hook-words` (0 extra credits); price every other variant with
   `plan.py cost` first and stop if it is more than 5% above the control.
4. **Compare like with like:** part 1 against part 1, part 2 against part 2.
5. **Metrics at 72 hours after posting, per platform** (Windsor `get_data`; never average a rate
   across videos, use the median of per-video values):
   - TikTok: `video_average_time_watched`, `video_full_watched_rate`
   - YouTube: `average_view_percentage`, `average_view_duration`
   - Instagram: `media_reel_avg_watch_time` (milliseconds), `media_reel_skip_rate`
   - Views are logged but never decide a test: reach depends on distribution.
   - Watch share = average watch seconds / the row's `Len s` (video length from ffprobe).
     YouTube's `average_view_percentage` already is a share. Use the median over platforms with data.
6. **Winner:** at least 5 videos per arm, and the variant's median watch share is 20% or more
   above the control's on at least 2 platforms, same direction on the third. The winner becomes
   the new default (write it into the Decisions table and tell the owner in the daily report).
   Smaller gaps are noise at a few hundred views per video.
7. **Stop** when two tests in a row have no winner, after 12 weeks (about 30 Mar 2027), or if
   output falls below 8 parts a month. Then tell the owner and propose the findings as a skill.
8. **Instagram cold-audience reading (optional):** Windsor's Instagram `create_video_post` takes
   `trial_params`; a Trial Reel is shown to non-followers first. Use it for a test only after
   the normal post path has worked once.

## Story variety (not a test)

The art style stays comic. To avoid a one-template channel, rotate the story genre instead:
`plan.py brief --genre <g>` has 10 genres (backrooms, cosmic_dread, creature, cursed_object,
folk_horror, haunted_place, nosleep_liminal, sleep_paralysis, true_crime_eerie, ai_horror).
Never repeat the previous story's genre; prefer a genre not used yet (`grep genre briefs/*.json`).
Also vary the narrator pattern (diary, transcript, witness account). This applies to every part,
baseline included, and is not a hook variable. The rule is enforced by `python3 plan.py variety`
against `posts/STORIES.md` (README settled decision 9).

**What every new part shares:** 3 of 12 shots are clips and Instagram and TikTok posts carry a share line,
so the baseline already has both. The five finished parts (no clips, no share line) are not comparable with
new parts, and no new part posts before 15 Jan 2027 (README settled decision 10).

## Baseline snapshot, 9 Dec 2026 (context only, not the control)

TikTok, 5 old videos (Level -7 parts 1-3, Every Man Aboard parts 1-2), 60-90 s long: about
250-520 views each, average watch 3-8 s, full-watch rate 0-4%.

## Log (one row per posted part; the daily report fills the numbers at 72 h)

| Posted | Id | Story | Part | Len s | Variable | Arm | TikTok avg s / full % | YouTube avg % | IG avg s / skip % | Watch share |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

## Decisions

| Date | Decision |
| --- | --- |
| 2026-12-10 | Plan set: baseline of 6 new parts, then one variable at a time. |
