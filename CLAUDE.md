# ShortFactory

60-90 s vertical horror shorts (YouTube Shorts / TikTok / Reels): comic-style, 2-3 part
stories with one recurring character, one upload-ready MP4 per part.
`README.md` is the long-form handover; this file says what to do first.

## Making a new video

1. Remind the user to upload the ShortFactory files first. It is their standing request, every time.
2. Read the live ElevenLabs balance (`account_get_usage`: `character_limit` minus
   `character_count`) and tell the user the credits left. Credit numbers in the
   README are a dated snapshot, so never trust them.
3. Run `python3 playbook.py`. It prints the order of operations, the defaults
   (resolution, voice, quality, captions), the saved characters, the settled
   decisions, the runbook and the gotchas. There is no need to read all of
   README.md or config.py.
4. Character: ask the user (AskUserQuestion) which saved character to use, with one
   option per entry in the list from step 3 plus "New character", and ask for the
   story title and part number. Parts 2 and 3 of a story reuse the character of
   part 1. A new character needs its sheet first: `python3 characters.py new ...`
   prints the prompt, and `characters.py sheet` saves the result.
5. Price it and tell the user before generating anything:
   `python3 playbook.py cost --credits-left <N>` (add `--sheet bytedance-seedream-5.5`
   for a new character).
6. Follow the runbook. Use `estimate_only: true` before any batch and never repeat a
   generation call, because it charges twice.
7. Look: the defaults are the comic story format (`illustrated` + `comic_red`, 14 shots,
   `balanced` quality, every shot Seedream 5.5, no FLUX). Change them only if the
   user names something else.
8. Deliver the MP4, then add one row to the README State table and update its credit
   line with today's date.

`python3 playbook.py selftest` and `python3 characters.py selftest` check the cost model
and the character library. When a model's credit price changes, edit `estimate_cost()`.
