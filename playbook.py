#!/usr/bin/env python3
"""
ShortFactory — new-video playbook: order of operations, output spec and price.

Start here when asked to make a video. Resolution, voice, captions, quality, characters
and cost per video are one command away. Order of operations:

  0. Remind the user to upload the ShortFactory files. Read the live ElevenLabs
     balance (account_get_usage) and tell the user - README figures go stale.
  1. Character: `python3 characters.py list`; ask the user which saved character to use
     or to make a new one, plus story title and part number. Parts 2-3 of a story
     reuse the character of part 1.
  2. Price it: `python3 playbook.py cost --credits-left N`, add `--sheet MODEL` for a
     new character. Tell the user before generating anything.
  3. Script (165-200 words, genre structure from config.GENRES).
  4. ElevenLabs, one flow per story: voiceover -> Scribe word timings -> one Seedream 5.5
     still per beat with the character sheet wired into every shot (README runbook).
  5. Download the signed URLs byte-for-byte into assets/<id>/.
  6. `python3 plan.py brief <id> --character <char> --story "..." --part N`, then
     `python3 build.py briefs/<id>.json`.
  7. Deliver out/<id>.mp4 and add a row to README's State table.

    python3 playbook.py            # this text + defaults + characters + decisions + runbook + gotchas
    python3 playbook.py cost ...   # credits and USD before anything is generated
    python3 playbook.py selftest   # cost model vs the figures measured in README
"""
from __future__ import annotations

import argparse
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import characters as CH  # noqa: E402
import config as CFG  # noqa: E402

README_SECTIONS = ("Output spec", "Settled decisions", "Characters", "Runbook", "Gotchas")


def readme_sections(*titles: str) -> str:
    """Pull whole '## ' sections out of README.md, so the runbook lives in one place."""
    with open(os.path.join(HERE, "README.md"), encoding="utf-8") as fh:
        parts = re.split(r"^## ", fh.read(), flags=re.M)[1:]
    out = []
    for t in titles:
        hit = next((p for p in parts if p.startswith(t)), None)
        if hit is None:
            raise SystemExit(f"README.md has no '## {t}' section - update playbook.py")
        out.append("## " + hit.rstrip().removesuffix("---").rstrip())
    return "\n\n".join(out)


def spec() -> str:
    """Resolution, fps, voice, captions, quality, shot count and image model defaults, read live from config.py."""
    d = CFG.DEFAULTS
    plat, q, v = CFG.PLATFORMS[d["platform"]], CFG.QUALITY[d["quality"]], CFG.VOICES[d["voice"]]
    return "\n".join([
        f"platform  {d['platform']}: {plat['w']}x{plat['h']} @ {plat['fps']} fps, max {plat['max_sec']} s",
        f"look      genre={d['genre']} style={d['visual_style']} captions={d['caption_style']} "
        f"pacing={d['pacing']} bed={d['sound_bed']} target={d['target_sec']} s",
        f"voice     {d['voice']} ({v['voice_id']}, {v['model']})",
        f"quality   {d['quality']}: crf {q['crf']}, maxrate {q['maxrate']} - {q['label']}",
        f"images    {d['image_model']} at 9:16 / 2K, {d['shots']} shots, the character sheet wired into each",
        f"sheets    new character sheets by {d['character_sheet_model']}",
        "all choices: python3 plan.py menu",
    ])


def estimate_cost(shots: int = 14, words: int = 170, sheet: str | None = None,
                  credits_left: int | None = None) -> dict:
    """Credits and USD for one finished short, before anything is generated.

    Every shot is Seedream 5.5 with the character sheet wired in: 127 credits at
    9:16 / 2K (98 without a reference). Voice is ~1 credit per character (~5.5 per
    word). A new character adds its sheet once: `sheet` is the model that makes it
    ("bytedance-seedream-5.5" or "gemini-3-pro-image"); leave it None when the sheet
    already exists. Transcription, motion, score, captions and assembly are free.
    Pass credits_left (character_limit - character_count from ElevenLabs
    account_get_usage) to see what is left after this video.
    """
    # Measured credits, kept inside the function because Graphify indexes functions,
    # not module-level constants. Seedream 5.5 as a sheet is a plain 98-credit still.
    per_shot = 127
    sheets = {"bytedance-seedream-5.5": 98, "gemini-3-pro-image": 1218}
    if sheet is not None and sheet not in sheets:
        raise ValueError(f"unknown sheet model {sheet!r}; known: {', '.join(sheets)}")
    if shots < 1 or words < 1:
        raise ValueError("shots and words must be >= 1")
    voice = round(words * 5.5)
    stills = shots * per_shot
    sheet_cost = sheets[sheet] if sheet else 0
    total = voice + stills + sheet_cost
    out = {"voice": voice, "per_shot": per_shot, "shots": stills, "sheet": sheet_cost,
           "total": total, "usd": round(total * 0.0002, 2)}  # README: $0.29 per 1,454 credits
    if credits_left is not None:
        out["left_after"] = credits_left - total
        out["fits"] = max(0, credits_left // total)
    return out


def selftest() -> None:
    # Every Man Aboard 1+2 (Dec 2026) cost 6,512: Gemini sheet 1,218 + 28 shots x 127
    # + two voiceovers of 869 credits (158 words) each.
    first = estimate_cost(14, words=158, sheet="gemini-3-pro-image")["total"]
    second = estimate_cost(14, words=158)["total"]
    assert first + second == 6512, (first, second)
    assert estimate_cost(credits_left=8719)["fits"] == 3
    assert estimate_cost(credits_left=100)["left_after"] < 0
    print(f"selftest ok: new character {first}, next part {second}")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd")
    c = sub.add_parser("cost", help="credits and USD for one video")
    c.add_argument("--shots", type=int, default=CFG.DEFAULTS["shots"])
    c.add_argument("--words", type=int, default=170, help="script words (165-200 = 60-90 s)")
    c.add_argument("--sheet", help="model that makes the sheet of a NEW character; "
                                   "leave out when the sheet already exists")
    c.add_argument("--credits-left", type=int,
                   help="character_limit - character_count from account_get_usage")
    sub.add_parser("selftest", help="check the cost model against the figures measured in README")
    a = ap.parse_args()

    if a.cmd == "selftest":
        selftest()
    elif a.cmd == "cost":
        try:
            r = estimate_cost(a.shots, a.words, a.sheet, a.credits_left)
        except ValueError as e:
            raise SystemExit(str(e))
        print(f"voice   {r['voice']:>6} credits  ({a.words} words)")
        print(f"shots   {r['shots']:>6} credits  ({a.shots} x {r['per_shot']}, sheet wired in)")
        if a.sheet:
            print(f"sheet   {r['sheet']:>6} credits  ({a.sheet}, once per character)")
        print(f"total   {r['total']:>6} credits  ~ ${r['usd']:.2f}")
        if "left_after" in r:
            warn = "" if r["left_after"] >= 0 else "  NOT ENOUGH CREDITS"
            print(f"left    {r['left_after']:>6} credits after this video; "
                  f"{r['fits']} of this size fit{warn}")
    else:
        print(__doc__.strip())
        print("\nDEFAULTS (config.py, live)\n" + spec())
        print("\n" + CH.listing())
        print("\n" + readme_sections(*README_SECTIONS))


if __name__ == "__main__":
    main()
