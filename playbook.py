#!/usr/bin/env python3
"""
ShortFactory — the live facts a new video needs, in one command.

    python3 playbook.py     defaults, saved characters, decisions, credit levers, runbook, gotchas

The order of operations is the start sequence in CLAUDE.md (it loads by itself): upload
reminder, credit balance, this command, character, story plan, script, price, build.
Other commands it points to:

    python3 characters.py list                                  saved characters
    python3 plan.py story --story "<title>" --parts 2            how each part ends
    python3 plan.py cost --script script.txt --credits-left N   price before generating
    python3 build.py briefs/<id>.json --check                   free dry run before the render
    python3 test_pipeline.py                                    fast checks, no credits
    python3 smoke_test.py                                       free end-to-end build
"""
from __future__ import annotations

import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import characters as CH  # noqa: E402
import config as CFG  # noqa: E402
import plan as PL  # noqa: E402

README_SECTIONS = ("Output spec", "Settled decisions", "Characters", "Voice direction", "Post text",
                   "Spending fewer credits", "Runbook", "Gotchas")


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
    """Resolution, fps, voice, captions, quality, shot count, image model and credit
    prices, read live from config.py (so they never go stale here)."""
    d = CFG.DEFAULTS
    plat, q, v = CFG.PLATFORMS[d["platform"]], CFG.QUALITY[d["quality"]], CFG.VOICES[d["voice"]]
    m, ref = d["image_model"], CFG.REFERENCE_CREDITS
    typical = sum(PL.estimate(900, d["shots"], d["opener_model"], m, ref))
    return "\n".join([
        f"platform  {d['platform']}: {plat['w']}x{plat['h']} @ {plat['fps']} fps, max {plat['max_sec']} s",
        f"look      genre={d['genre']} style={d['visual_style']} captions={d['caption_style']} "
        f"pacing={d['pacing']} bed={d['sound_bed']}",
        f"voice     {d['voice']} ({v['voice_id']}, {v['model']}), "
        f"{CFG.VOICE_CREDITS_PER_CHAR} credits per script character",
        f"quality   {d['quality']}: crf {q['crf']}, maxrate {q['maxrate']}, preset {q['preset']} - {q['label']}",
        f"images    {m} at 9:16 / 2K, {d['shots']} shots, {CFG.IMAGE_CREDITS[m]} credits "
        f"({CFG.IMAGE_CREDITS[m] + ref} with the character sheet wired in)",
        f"sheets    new character sheets by {d['character_sheet_model']} "
        f"({CFG.IMAGE_CREDITS[d['character_sheet_model']]} credits, once per character)",
        f"typical   ~{typical:,} credits for a 900-character script, {d['shots']} shots, sheet wired in "
        f"(~${typical * CFG.USD_PER_CREDIT:.2f}); plan.py cost prices yours",
        "all choices: python3 plan.py menu",
    ])


def main() -> None:
    print(__doc__.strip())
    print("\nDEFAULTS (config.py, live)\n" + spec())
    print("\n" + CH.listing())
    print("\n" + readme_sections(*README_SECTIONS))


if __name__ == "__main__":
    main()
