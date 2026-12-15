# ShortFactory → Northloom (since 14 Dec 2026)

**The horror project is retired.** The owner turned all short videos into faith ads for the shop
Northloom (northloom-ch.com). Everything current is in `northloom/`: `PRODUCER.md` (runbook and rules),
`render_ad.py` (the approved template), `plan.csv` (what posts when), `QUEUE.md` (posting queue).
The horror instructions below are kept for reference only; do not make horror videos.
The horror genre analyses (posts/TRENDS.md, HOOKS.md, STORIES.md) were deleted on 15 Dec 2026 at the owner's request. The full handover is `northloom/README_NEUE_SESSION.md`.


60-90 s vertical horror shorts (YouTube Shorts / TikTok / Reels): comic-style, 1-3 part
stories with one recurring character, one upload-ready MP4 per part. Everything is posted
on TikTok.
`README.md` is the long-form handover; this file says what to do first.

Priority on every video: **as few credits as possible, same quality.** Everything below
exists to find and use what is already built instead of rebuilding or re-paying for it.
Talk to the user in German; the videos, scripts and post texts are in English.

## The order

The user orders in one sentence, for example "Erstelle mir ein 3-Part-Video" (1, 2 or 3
parts; 1 part is one standalone video). That is the whole order. **Nothing is uploaded:**
code, defaults, prices and the character sheets are in this repo on `main`. If a session
does not have the repo, attach `facelessvoiceover/Short-Videos` yourself (add_repo). If the
user gives no topic or title, invent the story and its title (horror, comic style, one
recurring character) and show it at the approval step; do not ask for it. If the number of
parts is missing, ask it together with the sheet question.

## Start of every order (in this order, none skipped)

1. ElevenLabs credits: call `account_get_usage` (`character_limit` minus `character_count`)
   and tell the user the credits left. README numbers are a dated snapshot, never trust them.
2. Run `python3 playbook.py`. It prints the live defaults and prices, the saved characters,
   the settled decisions, story rules, post text rules, credit levers, runbook and gotchas.
   No need to read all of README.md or config.py.
3. Sheet: **before every order** ask the user (AskUserQuestion): use an existing character
   sheet or create a new one? One option per saved character from step 2 (at most 3, newest
   first; when the order is one more part of an earlier story, the first option is "same
   character as part 1") plus "New character / new sheet". All parts of one order share one
   character, so this is asked once per order, not once per part. A new character needs its
   sheet first: `python3 characters.py new ...` prints the prompt, `characters.py sheet`
   saves the result.
4. Story plan: `python3 plan.py story --story "<title>" --parts N`. Write every script
   (165-200 words) against it and save it as `script_p<N>.txt`. Story rules, always:
   - Part 1 of a 2-3 part story **always ends on a cliffhanger.**
   - The last part's ending is **drawn at random once per story** (the plan prints it):
     *resolved* (the mystery is solved, every question answered) or *open* (one central
     riddle stays open on purpose). Never redraw it to taste; `--arc-seed` only on request.
     A 1-part video stands alone and ends like a last part.
   - A middle part ends on a turn: one answer, then a bigger question.
   - In every part the viewer understands what is on screen and is never lost; only the
     cause may stay hidden.
   - **Trend brief:** read `posts/TRENDS.md` ("Current brief" and "Standing lessons") when you
     invent the story. It steers setting, genre weighting, premise angle, title wording and one
     hashtag, never a hook variable, the ending rules or the art style. Nothing made from it, from the
     variety rule or the share line posts before **15 Jan 2027**: the five finished parts
     post first (Instagram slots 5-13 Jan).
   - **Every story its own shape** (YouTube's July 2026 rules name templated storylines and slideshows
     as non-monetizable): before the script, `python3 plan.py variety --genre G --narrator N --structure S
     --ending E --setting X --title T` must say OK (at most 2 of 6 axes like the last story, never the
     same genre or ending). After the build add the story's row to `posts/STORIES.md`.
   - **Hook experiment:** read `posts/HOOKS.md` first. It says whether this part is control
     or which variant to write (coin flip, rules inside). Never change a variable on your own.
     Every first sentence has 8 words or fewer.
   - **Direct the narrator with audio tags** (README "Voice direction"): tense, partly afraid,
     following the story (calm hook, rising fear, breathless peak; a whisper and a long pause
     on the cliffhanger). 6-12 tags, a tag before the first word, none for actions. `plan.py
     cost --script` checks it before anything is paid.
5. Price and approval, **once for the whole order**: `python3 plan.py cost --script
   script_p<N>.txt --credits-left <N>` for each part (add `--new-sheet
   bytedance-seedream-5.5` to part 1 only, for a new character; no animated clips unless the
   user asks, then `--animate N` adds them). **Always ask first**
   (AskUserQuestion): show the title and a two-sentence premise, the price per part and in
   total, the credits left after the whole order and how many more videos of the same kind
   fit, and do not generate anything before the yes. If the total is more than the credits
   left, say so and offer fewer parts. The same goes for a new sheet and for any test that
   spends credits. Do not generate a voice until its script is final: a second voiceover
   costs the full price again.
6. Generate part by part with the runbook (ElevenLabs, below), then
   `python3 plan.py brief <id> --character <char> --story "<title>" --part N --parts P`,
   `python3 build.py briefs/<id>.json --check` (free), then the build. Animated shots only if the
   user asked for them (`--animate N`): the brief lists them (`clips`); make the first clip alone, look at it,
   then the others (README "Spending fewer credits").
7. Look and sound: the defaults are the comic story format (`illustrated` + `comic_red`, 12
   shots, `balanced` quality, `standard` pacing, every shot Seedream 5.5, no FLUX) with the
   `creepy_music` bed built into the video, ~18 dB under the narrator while he speaks and
   ~11 dB in the pauses (set by `audio.duck_and_mix`, guarded by a test), and no animated clips
   (`animate` is 0 in `config.py`; the owner looks at clips after the first months of data). Change these only
   if the user names something else.
8. Deliver every MP4 **with its post text** (README "Post text"): a title, a description with
   3-5 hashtags and a share line (README "Post text"), in the reply and saved as `posts/<id>.txt`
   (`TITLE:` and `DESCRIPTION:` blocks). Captions and hashtags talk about the story only, never about AI or tools. Add one row per part to `posts/QUEUE.md` (slot date, id, title, link,
   `queued`, `queued`): the recurring task "ShortFactory poster" does the rest; never post or create scheduled
   tasks yourself. The link is the jsDelivr URL of the hosting copy you committed as `media/<id>.mp4` (README
   "Posting", Hosting); the producer's next run moves it to the media repo once it is posted. Then add one row per part to the README State table and update its credit line with today's date.

## Use all the tools, every video

- **Graphify** (repo `facelessvoiceover/Short-Videos`): to find code, use `graphify_find` /
  `query_graph` (try `estimate`, `story_arc`, `make_prompts`, `sheet_prompt`) before opening
  files, and `graphify_impact` before changing a shared function. It indexes `main` only and
  only functions and docstrings: compare its `commitSha` with `git rev-parse HEAD`, and on an
  unmerged branch read the files instead. Facts that must be findable belong in docstrings.
- **ElevenLabs**: `estimate_only: true` before every batch, never repeat a generation call
  (it charges twice), one flow per story, the character sheet wired into every still with
  `connect_from`, stills built with `creative_add_flow_node` (9:16, 2K), speech with the
  James `voice_id` from config and `generations_count: 1`, Scribe with `include_timestamps`
  set before it runs. Scribe is free only on the speech node of your own flow, after the voice has finished. Run on an attached or uploaded audio/video file it is billed at about 5.6 credits per second (346 for a 61 s video on 9 Dec 2026) and `estimate_only` under-reports it (19 per file): never feed outside media to a speech-to-text node. README "Runbook" has the details.
- **Ponytail**: any change to code or config starts with the `ponytail` skill (smallest
  complete change), and `ponytail-review` runs before a commit. Making a video needs no code
  change; do not edit code just to make a video. Defaults live in `config.py`.
- **Free checks first**: `build.py ... --check`, `python3 test_pipeline.py`, `python3
  smoke_test.py` spend no credits. Run the tests after any code change.
- **Credit levers** (README "Spending fewer credits"): finish the script before the voice,
  reuse the character sheet, `--stills N` is an option to offer, never a silent default.
  Since 10 Dec 2026 the default is 12 shots, and parts 2-3 reuse 3 location stills of an earlier part
  (`plan.py brief --reuse POS=FILE`, price with `--stills 9`; README "Spending fewer credits").
  Ask before spending credits to test an unproven model.
- **Branches**: only `main` exists. Graphify and new sessions read `main`, so a change goes in
  as a short-lived branch plus pull request, merged and deleted at once. No other branch stays.

`python3 characters.py selftest` checks the character library. When a model's credit price
changes, edit `IMAGE_CREDITS` in `config.py`; the tests will tell you what else moves.
