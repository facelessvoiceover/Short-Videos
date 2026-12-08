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
    python3 plan.py brief demo03 --character peterhead_cook \\
                    --story "Every Man Aboard" --part 2
    python3 plan.py prompts illustrated --character peterhead_cook \\
                    "@ he grips the wheel" "an empty galley"
"""
from __future__ import annotations

import argparse
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import characters as CH  # noqa: E402
import config as CFG  # noqa: E402

# Appended to every prompt regardless of style: these are the constraints that
# keep a horror short cheap and consistent. "Nobody present" is the big one —
# no people means no face/hand artefacts and no character-continuity problem
# across shots, which is what usually betrays an AI-made video.
TEXT_RULES = "no readable text, no lettering, no watermark, no logo, no signature"
HARD_RULES = f"nobody present, no people, {TEXT_RULES}"
# A beat that shows the saved character swaps "nobody present" for this. Extreme
# close-ups drift away from the sheet, so the prompt keeps shoulders and clothing in frame.
CHAR_RULES = f"keep head, shoulders and clothing in frame, {TEXT_RULES}"


def make_prompts(style_key: str, beats: list[str],
                 character: dict | None = None) -> list[str]:
    """Finished image prompts, one per beat, all in the chosen look.

    With a saved character (characters.load) every shot is wired to its sheet: a
    beat starting with "@" shows the character, any other beat is an empty scene.
    """
    style = CFG.VISUAL_STYLES[style_key]
    if not character:
        return [f"{b.rstrip('.')}. {style['prompt_suffix']}, {HARD_RULES}."
                for b in beats]
    out = []
    for b in beats:
        if b.startswith("@"):
            out.append("Use the character from the reference sheet exactly: same face, same "
                       f"hair, same clothes ({character['look']}). Scene: "
                       f"{b[1:].strip().rstrip('.')}. {style['prompt_suffix']}, {CHAR_RULES}.")
        else:
            out.append("Match the art style of the reference sheet exactly. Scene: "
                       f"{b.rstrip('.')}. {style['prompt_suffix']}, {HARD_RULES}.")
    return out


def make_brief(vid: str, args) -> dict:
    n = args.shots
    brief = {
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
        "images": [f"assets/{vid}/shot{i + 1:02d}.png" for i in range(n)],
        "hook_words": args.hook_words,
        "tail_sec": 1.8,
        "bed_db": -19.0,
        "seed": 7,
        "source": {
            "voice_id": CFG.VOICES[args.voice]["voice_id"],
            "tts_model": CFG.VOICES[args.voice]["model"],
            "image_model": args.image_model,
            "image_params": {"aspect_ratio": "9:16", "resolution": "2K"},
        },
    }
    if args.character:
        c = CH.load(args.character)
        if not c["sheet"]:
            raise SystemExit(f"character {c['id']!r} has no sheet yet: generate it, "
                             "then run characters.py sheet")
        brief["character"] = {"id": c["id"], "story": args.story, "part": args.part}
        brief["source"]["character_sheet"] = c["sheet"]
        CH.link(c["id"], vid, args.story, args.part)
    return brief


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)

    pp = sub.add_parser("prompts", help="style-ify shot descriptions")
    pp.add_parser = None
    pp.add_argument("style", choices=sorted(CFG.VISUAL_STYLES))
    pp.add_argument("beats", nargs="+")
    pp.add_argument("--character", default=None,
                    help="saved character id; beats starting with @ show the character")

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
    bp.add_argument("--image-model", default=CFG.DEFAULTS["image_model"])
    bp.add_argument("--shots", type=int, default=CFG.DEFAULTS["shots"])
    bp.add_argument("--hook-words", type=int, default=12)
    bp.add_argument("--character", default=None,
                    help="saved character id (python3 characters.py list)")
    bp.add_argument("--story", default="", help="story title, with --character")
    bp.add_argument("--part", type=int, default=0, help="part number, with --character")

    sub.add_parser("menu", help="print every available choice")

    a = ap.parse_args()
    if a.cmd == "brief" and a.character and not (a.story and a.part):
        ap.error("--character needs --story and --part")
    if a.cmd == "menu":
        print(CFG.menu())
        print("\n" + CH.listing())
    elif a.cmd == "prompts":
        char = CH.load(a.character) if a.character else None
        for i, p in enumerate(make_prompts(a.style, a.beats, char), 1):
            print(f"--- SHOT {i:02d} ---\n{p}\n")
    else:
        b = make_brief(a.id, a)
        os.makedirs("briefs", exist_ok=True)
        path = os.path.join("briefs", f"{a.id}.json")
        with open(path, "w") as fh:
            json.dump(b, fh, indent=2)
        print(f"wrote {path}")
        print(f"now put {a.shots} stills + vo.mp3 + words.json in assets/{a.id}/")


if __name__ == "__main__":
    main()
