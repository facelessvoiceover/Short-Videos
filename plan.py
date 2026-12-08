#!/usr/bin/env python3
"""
ShortFactory — planner.

Two jobs, both done before any paid generation happens:

  1. `prompts`  turn a list of plain-English shot descriptions into finished
                image prompts carrying the chosen visual style, so every shot
                in a video looks like it came off the same camera.
  2. `brief`    scaffold the brief.json the assembler consumes.

    python3 plan.py prompts cold_clinical "empty corridor" "door ajar" ...
    python3 plan.py brief demo02 --genre haunted_place --style moonlit_woods \\
                    --captions blood --pacing slow_burn --shots 8
"""
from __future__ import annotations

import argparse
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import config as CFG  # noqa: E402

# Appended to every prompt regardless of style: these are the constraints that
# keep a horror short cheap and consistent. "Nobody present" is the big one —
# no people means no face/hand artefacts and no character-continuity problem
# across shots, which is what usually betrays an AI-made video.
HARD_RULES = ("nobody present, no people, no readable text, no lettering, "
              "no watermark, no logo, no signature")


def make_prompts(style_key: str, beats: list[str]) -> list[str]:
    style = CFG.VISUAL_STYLES[style_key]
    return [f"{b.rstrip('.')}. {style['prompt_suffix']}, {HARD_RULES}."
            for b in beats]


def estimate(chars: int, stills: int, opener: str, model: str) -> tuple[int, int]:
    """Credits for one video as (voice, pictures). The first still is the opener."""
    return (round(chars * CFG.VOICE_CREDITS_PER_CHAR),
            CFG.IMAGE_CREDITS[opener] + (stills - 1) * CFG.IMAGE_CREDITS[model])


def cost_report(chars: int, shots: int, stills: int, opener: str, model: str,
                left: int | None = None) -> str:
    price = CFG.IMAGE_CREDITS
    voice, pics = estimate(chars, stills, opener, model)
    base = voice + pics
    out = [f"Voice          {chars:,} characters{'':<20}{voice:>7,}",
           f"Opening still  {opener} x1{'':<20}{price[opener]:>7,}",
           f"Other stills   {model} x{stills - 1}{'':<14}{(stills - 1) * price[model]:>7,}",
           f"TOTAL          {shots} shots from {stills} stills: {base:,} credits "
           f"(~${base * CFG.USD_PER_CREDIT:.2f})"]
    ideas = []
    if stills > 2:
        s2 = max(2, stills - 2)
        ideas.append((f"--stills {s2}   ({stills - s2} shot(s) re-frame a still)", sum(estimate(chars, s2, opener, model))))
    if opener != model:
        ideas.append((f"--opener-model {model}   (cheap opening still too)",
                      sum(estimate(chars, stills, model, model))))
    if len(ideas) == 2:
        ideas.append(("both", sum(estimate(chars, max(2, stills - 2), model, model))))
    if ideas:
        out.append("Ways to spend less (same script):")
        out += [f"  {label:<52}{t:>7,}  saves {base - t:,}" for label, t in ideas]
    out.append(f"Every 100 characters of script is ~{round(100 * CFG.VOICE_CREDITS_PER_CHAR)} credits.")
    if left is not None:
        out.append(f"Credits left {left:,}: {left // base} video(s) like this before the reset.")
    return "\n".join(out)


def make_brief(vid: str, args) -> dict:
    n = args.shots
    return {
        "id": vid,
        "title": args.title or vid.replace("_", " ").title(),
        "criteria": {
            "platform": args.platform,
            "genre": args.genre,
            "visual_style": args.style,
            "caption_style": args.captions,
            "pacing": args.pacing,
            "sound_bed": args.bed,
            "voice": args.voice,
            "quality": args.quality,
        },
        "vo_file": f"assets/{vid}/vo.mp3",
        "words_file": f"assets/{vid}/words.json",
        # fewer stills than shots: the extra shots show a still again (re-framed)
        "images": [f"assets/{vid}/shot{i % args.stills + 1:02d}.png" for i in range(n)],
        "hook_words": args.hook_words,
        "tail_sec": 1.8,
        "bed_db": -19.0,
        "seed": 7,
        "source": {
            "voice_id": CFG.VOICES[args.voice]["voice_id"],
            "tts_model": CFG.VOICES[args.voice]["model"],
            "opener_model": args.opener_model,
            "image_model": args.image_model,
            "image_params": {"aspect_ratio": "9:16", "resolution": "2K"},
        },
    }


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)

    pp = sub.add_parser("prompts", help="style-ify shot descriptions")
    pp.add_argument("style", choices=sorted(CFG.VISUAL_STYLES))
    pp.add_argument("beats", nargs="+")

    bp = sub.add_parser("brief", help="scaffold a brief.json")
    bp.add_argument("id")
    bp.add_argument("--title", default="")
    bp.add_argument("--genre", default=CFG.DEFAULTS["genre"], choices=sorted(CFG.GENRES))
    bp.add_argument("--style", default=CFG.DEFAULTS["visual_style"], choices=sorted(CFG.VISUAL_STYLES))
    bp.add_argument("--captions", default=CFG.DEFAULTS["caption_style"], choices=sorted(CFG.CAPTION_STYLES))
    bp.add_argument("--pacing", default=CFG.DEFAULTS["pacing"], choices=sorted(CFG.PACING))
    bp.add_argument("--bed", default=CFG.DEFAULTS["sound_bed"], choices=sorted(CFG.SOUND_BEDS))
    bp.add_argument("--voice", default=CFG.DEFAULTS["voice"], choices=sorted(CFG.VOICES))
    bp.add_argument("--platform", default=CFG.DEFAULTS["platform"], choices=sorted(CFG.PLATFORMS))
    bp.add_argument("--quality", default=CFG.DEFAULTS["quality"], choices=sorted(CFG.QUALITY))
    bp.add_argument("--image-model", default=CFG.DEFAULTS["image_model"], choices=sorted(CFG.IMAGE_CREDITS))
    bp.add_argument("--opener-model", default=CFG.DEFAULTS["opener_model"], choices=sorted(CFG.IMAGE_CREDITS))
    bp.add_argument("--shots", type=int, default=8)
    bp.add_argument("--stills", type=int, help="stills to pay for (default: one per shot, 2 minimum)")
    bp.add_argument("--hook-words", type=int, default=12)

    cp = sub.add_parser("cost", help="credits one video costs, and ways to spend less")
    cp.add_argument("--script", help="text file with the script (tags included)")
    cp.add_argument("--chars", type=int, default=900, help="script length if no --script")
    cp.add_argument("--shots", type=int, default=8)
    cp.add_argument("--stills", type=int, help="default: one per shot")
    cp.add_argument("--opener-model", default=CFG.DEFAULTS["opener_model"], choices=sorted(CFG.IMAGE_CREDITS))
    cp.add_argument("--image-model", default=CFG.DEFAULTS["image_model"], choices=sorted(CFG.IMAGE_CREDITS))
    cp.add_argument("--credits-left", type=int, help="from your ElevenLabs account")

    sub.add_parser("menu", help="print every available choice")

    a = ap.parse_args()
    if a.cmd in ("brief", "cost"):
        a.stills = a.stills or a.shots
        if not 2 <= a.stills <= a.shots:
            ap.error(f"--stills must be between 2 and --shots ({a.shots})")
    if a.cmd == "menu":
        print(CFG.menu())
    elif a.cmd == "cost":
        chars = len(open(a.script).read().strip()) if a.script else a.chars
        print(cost_report(chars, a.shots, a.stills, a.opener_model, a.image_model, a.credits_left))
    elif a.cmd == "prompts":
        for i, p in enumerate(make_prompts(a.style, a.beats), 1):
            print(f"--- SHOT {i:02d} ---\n{p}\n")
    else:
        b = make_brief(a.id, a)
        os.makedirs("briefs", exist_ok=True)
        path = os.path.join("briefs", f"{a.id}.json")
        with open(path, "w") as fh:
            json.dump(b, fh, indent=2)
        print(f"wrote {path}")
        print(f"now put {a.stills} stills + vo.mp3 + words.json in assets/{a.id}/")
        print(f"estimate for a 900-character script: "
              f"{sum(estimate(900, a.stills, a.opener_model, a.image_model)):,} credits "
              f"- run `python3 plan.py cost` before generating anything")


if __name__ == "__main__":
    main()
