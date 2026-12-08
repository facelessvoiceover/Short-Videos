# ShortFactory

60-90 s vertical horror shorts (YouTube Shorts / TikTok / Reels): comic-style, 2-3 part
stories with one recurring character, one upload-ready MP4 per part.
`README.md` is the long-form handover; this file says what to do first.

Priority on every video: **as few credits as possible, same quality.** Everything below
exists to find and use what is already built instead of rebuilding or re-paying for it.

## Start of every new video (in this order, none skipped)

1. Remind the user to upload the ShortFactory files first. It is their standing request, every time.
2. ElevenLabs credits: call `account_get_usage` (`character_limit` minus `character_count`)
   and tell the user the credits left. README numbers are a dated snapshot, never trust them.
3. Run `python3 playbook.py`. It prints the live defaults and prices, the saved characters,
   the settled decisions, story rules, credit levers, runbook and gotchas. No need to read
   all of README.md or config.py.
4. Character, title, part: ask the user (AskUserQuestion) which saved character to use, one
   option per entry in the list from step 3 (at most 3, newest first) plus "New character",
   and ask for the story title, the part number and the number of parts (2 or 3). Parts 2
   and 3 reuse the character of part 1. A new character needs its sheet first:
   `python3 characters.py new ...` prints the prompt, `characters.py sheet` saves the result.
5. Story plan: `python3 plan.py story --parts N`. Write the script (165-200 words) against it
   and save it as `script.txt`. Story rules, always:
   - Part 1 **always ends on a cliffhanger.**
   - The last part **solves the mystery**: every question raised earlier is answered, the
     viewer knows what happened, who and why, and is never left in the dark.
   - Shots in between alternate at random between revealing and withholding (the plan
     draws them). The viewer always understands what is on screen; only the cause is hidden.
   - A middle part ends on a turn: one answer, then a bigger question.
6. Price: `python3 plan.py cost --script script.txt --credits-left <N>` (add
   `--new-sheet bytedance-seedream-5.5` for a new character). Tell the user the price before
   generating anything. Do not generate the voice until the script is final: a second
   voiceover costs the full price again.
7. Generate with the runbook (ElevenLabs, below), then
   `python3 plan.py brief <id> --character <char> --story "<title>" --part N --parts P`,
   `python3 build.py briefs/<id>.json --check` (free), then the build.
8. Look: the defaults are the comic story format (`illustrated` + `comic_red`, 14 shots,
   `balanced` quality, every shot Seedream 5.5, no FLUX). Change them only if the user names
   something else.
9. Deliver the MP4, then add one row to the README State table and update its credit line
   with today's date.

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
  set before it runs. Transcription is free. README "Runbook" has the details.
- **Ponytail**: any change to code or config starts with the `ponytail` skill (smallest
  complete change), and `ponytail-review` runs before a commit. Making a video needs no code
  change; do not edit code just to make a video. Defaults live in `config.py`.
- **Free checks first**: `build.py ... --check`, `python3 test_pipeline.py`, `python3
  smoke_test.py` spend no credits. Run the tests after any code change.
- **Credit levers** (README "Spending fewer credits"): finish the script before the voice,
  reuse the character sheet, `--stills N` is an option to offer, never a silent default.
  Ask before spending credits to test an unproven model.

`python3 characters.py selftest` checks the character library. When a model's credit price
changes, edit `IMAGE_CREDITS` in `config.py`; the tests will tell you what else moves.
