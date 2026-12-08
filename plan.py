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
    python3 plan.py story --parts 2                   # reveal/withhold plan, then write the script
    python3 plan.py cost --script script.txt --credits-left N   # price BEFORE generating
"""
from __future__ import annotations

import argparse
import json
import os
import random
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


def estimate(chars: int, stills: int, opener: str, model: str, ref: int = 0) -> tuple[int, int]:
    """Credits for one video as (voice, pictures). The first still is the opener.

    ref is added to every still that has the character sheet wired in
    (config.REFERENCE_CREDITS: Seedream 5.5 is 98 plain, 127 with the sheet).
    Voice is config.VOICE_CREDITS_PER_CHAR per script character, tags included.
    """
    return (round(chars * CFG.VOICE_CREDITS_PER_CHAR),
            CFG.IMAGE_CREDITS[opener] + (stills - 1) * CFG.IMAGE_CREDITS[model] + stills * ref)


def cost_report(chars: int, shots: int, stills: int, opener: str, model: str,
                left: int | None = None, ref: int = 0, new_sheet: str | None = None) -> str:
    """The price of one video before anything is generated, and ways to spend less.

    new_sheet is the model that makes the sheet of a NEW character (once per character;
    the other parts of the story reuse it). left is character_limit - character_count
    from ElevenLabs account_get_usage.
    """
    price = CFG.IMAGE_CREDITS
    voice, pics = estimate(chars, stills, opener, model, ref)
    sheet = price[new_sheet] if new_sheet else 0
    base = voice + pics
    total = base + sheet
    out = [f"Voice          {chars:,} characters{'':<20}{voice:>7,}",
           f"Opening still  {opener} x1{'':<20}{price[opener]:>7,}",
           f"Other stills   {model} x{stills - 1}{'':<14}{(stills - 1) * price[model]:>7,}"]
    if ref:
        out.append(f"Sheet wired in +{ref} x{stills}{'':<19}{stills * ref:>7,}")
    if sheet:
        out.append(f"New character sheet {new_sheet}{'':<8}{sheet:>7,}")
    out.append(f"TOTAL          {shots} shots from {stills} stills: {total:,} credits "
               f"(~${total * CFG.USD_PER_CREDIT:.2f})")
    ideas = []
    if stills > 2:
        s2 = max(2, stills - 2)
        ideas.append((f"--stills {s2}   ({stills - s2} shot(s) re-frame a still)",
                      sum(estimate(chars, s2, opener, model, ref)) + sheet))
    if opener != model:
        ideas.append((f"--opener-model {model}   (cheap opening still too)",
                      sum(estimate(chars, stills, model, model, ref)) + sheet))
    if len(ideas) == 2:
        ideas.append(("both", sum(estimate(chars, max(2, stills - 2), model, model, ref)) + sheet))
    if new_sheet and new_sheet != "bytedance-seedream-5.5":
        ideas.append(("--new-sheet bytedance-seedream-5.5   (cheaper sheet, untested)",
                      total - sheet + price["bytedance-seedream-5.5"]))
    if ideas:
        out.append("Ways to spend less (same script):")
        out += [f"  {label:<52}{t:>7,}  saves {total - t:,}" for label, t in ideas]
    out.append(f"Every 100 characters of script is ~{round(100 * CFG.VOICE_CREDITS_PER_CHAR)} credits.")
    if left is not None:
        if left < total:
            out.append(f"Credits left {left:,}: NOT ENOUGH, short by {total - left:,}.")
        else:
            out.append(f"Credits left {left:,}: {left - total:,} after this video, "
                       f"then {(left - total) // base} more like it before the reset.")
    return "\n".join(out)


def story_arc(part: int, parts: int, beats: int, seed: int) -> dict:
    """How one part of a 2-3 part story reveals and withholds, shot by shot.

    A "reveal" shot gives the viewer a fact they did not have. A "withhold" shot shows
    something that raises or deepens a question and answers nothing. The viewer always
    understands what is happening on screen: only the cause stays hidden, so nobody is
    left in the dark about what happened. The kinds are drawn at random from `seed`
    (same seed, same plan), never three of one kind in a row. The ending is fixed:
      part 1       cliffhanger  the last shot withholds, always
      middle part  turn         one answer, then a bigger question (reveal, withhold)
      last part    resolution   the last two shots reveal; every question any part
                                raised is answered, it feels like a mystery solved
    """
    if not 2 <= parts <= 3 or not 1 <= part <= parts or beats < 6:
        raise SystemExit("stories have 2-3 parts, part is 1..parts, and need at least 6 shots")
    rules = {"cliffhanger": "End on a threat or an open question. This part answers nothing about it.",
             "turn": "Answer one question, then raise a bigger one in the last shot.",
             "resolution": "Answer every question any part raised: what happened, who, why. "
                           "The last shot closes the loop. No new mystery."}
    ending, tail = (("cliffhanger", ["withhold"]) if part == 1 else
                    ("resolution", ["reveal", "reveal"]) if part == parts else
                    ("turn", ["reveal", "withhold"]))
    rng = random.Random(f"{seed}-{part}")
    rev = tail[::-1]    # built from the end, so the fixed ending cannot make a run of three
    while len(rev) < beats:
        pick = rng.choice(["reveal", "withhold"])
        if len(rev) > 1 and rev[-1] == rev[-2] == pick:
            pick = "withhold" if pick == "reveal" else "reveal"
        rev.append(pick)
    return {"part": part, "of": parts, "ending": ending, "rule": rules[ending],
            "seed": seed, "shots": rev[::-1]}


def story_text(parts: int, beats: int, seed: int) -> str:
    """The reveal/withhold plan of every part, ready to write the script against."""
    out = []
    for n in range(1, parts + 1):
        a = story_arc(n, parts, beats, seed)
        out.append(f"PART {n} of {parts}: {a['ending'].upper()}. {a['rule']}")
        out.append("  " + "  ".join(f"{i:02d}{'R' if m == 'reveal' else 'W'}"
                                    for i, m in enumerate(a["shots"], 1)))
    out.append("R = reveal a fact, W = withhold (raise a question, answer nothing). "
               f"Same plan again: --seed {seed}")
    return "\n".join(out)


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
    if args.character:
        c = CH.load(args.character)
        if not c["sheet"]:
            raise SystemExit(f"character {c['id']!r} has no sheet yet: generate it, "
                             "then run characters.py sheet")
        brief["character"] = {"id": c["id"], "story": args.story, "part": args.part}
        seed = args.arc_seed if args.arc_seed is not None else random.randrange(10 ** 6)
        brief["arc"] = story_arc(args.part, args.parts, n, seed)
        brief["source"]["character_sheet"] = c["sheet"]
        CH.link(c["id"], vid, args.story, args.part)
    return brief


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)

    pp = sub.add_parser("prompts", help="style-ify shot descriptions")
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
    bp.add_argument("--image-model", default=CFG.DEFAULTS["image_model"], choices=sorted(CFG.IMAGE_CREDITS))
    bp.add_argument("--opener-model", default=CFG.DEFAULTS["opener_model"], choices=sorted(CFG.IMAGE_CREDITS))
    bp.add_argument("--shots", type=int, default=CFG.DEFAULTS["shots"])
    bp.add_argument("--stills", type=int, help="stills to pay for (default: one per shot, 2 minimum)")
    bp.add_argument("--hook-words", type=int, default=12)
    bp.add_argument("--character", default=None,
                    help="saved character id (python3 characters.py list)")
    bp.add_argument("--story", default="", help="story title, with --character")
    bp.add_argument("--part", type=int, default=0, help="part number, with --character")
    bp.add_argument("--parts", type=int, default=2, choices=(2, 3), help="parts in the story")
    bp.add_argument("--arc-seed", type=int, default=None, help="repeat a reveal/withhold plan")

    cp = sub.add_parser("cost", help="credits one video costs, and ways to spend less")
    cp.add_argument("--script", help="text file with the script (tags included)")
    cp.add_argument("--chars", type=int, default=900, help="script length if no --script")
    cp.add_argument("--shots", type=int, default=CFG.DEFAULTS["shots"])
    cp.add_argument("--stills", type=int, help="default: one per shot")
    cp.add_argument("--opener-model", default=CFG.DEFAULTS["opener_model"], choices=sorted(CFG.IMAGE_CREDITS))
    cp.add_argument("--image-model", default=CFG.DEFAULTS["image_model"], choices=sorted(CFG.IMAGE_CREDITS))
    cp.add_argument("--credits-left", type=int, help="from your ElevenLabs account")
    cp.add_argument("--no-sheet", action="store_true", help="price the stills without a character sheet")
    cp.add_argument("--new-sheet", choices=sorted(CFG.IMAGE_CREDITS),
                    help="model that makes the sheet of a NEW character (once per character)")

    st = sub.add_parser("story", help="reveal/withhold plan for every part of a story")
    st.add_argument("--parts", type=int, default=2, choices=(2, 3))
    st.add_argument("--shots", type=int, default=CFG.DEFAULTS["shots"])
    st.add_argument("--seed", type=int, default=None)

    sub.add_parser("menu", help="print every available choice")

    a = ap.parse_args()
    if a.cmd == "brief" and a.character and not (a.story and a.part):
        ap.error("--character needs --story and --part")
    if a.cmd == "brief" and a.character and a.part > a.parts:
        ap.error(f"--part {a.part} is more than --parts {a.parts}: add --parts {a.part}")
    if a.cmd in ("brief", "cost"):
        a.stills = a.stills or a.shots
        if not 2 <= a.stills <= a.shots:
            ap.error(f"--stills must be between 2 and --shots ({a.shots})")
    if a.cmd == "menu":
        print(CFG.menu())
        print("\n" + CH.listing())
    elif a.cmd == "story":
        print(story_text(a.parts, a.shots, a.seed if a.seed is not None else random.randrange(10 ** 6)))
    elif a.cmd == "cost":
        chars = len(open(a.script).read().strip()) if a.script else a.chars
        ref = 0 if a.no_sheet else CFG.REFERENCE_CREDITS
        print(cost_report(chars, a.shots, a.stills, a.opener_model, a.image_model,
                          a.credits_left, ref, a.new_sheet))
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
        print(f"now put {a.stills} stills + vo.mp3 + words.json in assets/{a.id}/")
        ref = CFG.REFERENCE_CREDITS if a.character else 0
        print(f"estimate for a 900-character script: "
              f"{sum(estimate(900, a.stills, a.opener_model, a.image_model, ref)):,} credits "
              f"- run `python3 plan.py cost` before generating anything")
        if a.character:
            arc = b["arc"]
            print(f"story plan (seed {arc['seed']}), part {arc['part']} of {arc['of']}: "
                  f"{arc['ending'].upper()}. {arc['rule']}")


if __name__ == "__main__":
    main()
