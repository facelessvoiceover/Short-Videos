# ShortFactory

60-90 s vertical horror shorts (YouTube Shorts / TikTok / Reels), one upload-ready
MP4 per video. `README.md` is the long-form handover; this file says what to do first.

## Making a new video

1. Remind the user to upload the ShortFactory files first. It is their standing request, every time.
2. Read the live ElevenLabs balance (`account_get_usage`: `character_limit` minus
   `character_count`) and tell the user the credits left. Credit numbers in the
   README are a dated snapshot, so never trust them.
3. Run `python3 playbook.py`. It prints the order of operations, the defaults
   (resolution, voice, quality, captions), the settled decisions, the runbook and the
   gotchas. There is no need to read all of README.md or config.py.
4. Price it and tell the user before generating anything:
   `python3 playbook.py cost --shots 8 --words 170 --credits-left <N>`.
5. Follow the runbook. Use `estimate_only: true` before any batch and never repeat a
   generation call, because it charges twice.
6. Look: unless the user names one, use `--style restrained --captions quiet`. That is
   their "less flashy" preference from the README, not the config defaults.
7. Deliver the MP4, then add one row to the README State table and update its credit
   line with today's date.

`python3 playbook.py selftest` checks the cost model against the figures measured in
the README. When a model's credit price changes, edit the prices in `estimate_cost()`.
