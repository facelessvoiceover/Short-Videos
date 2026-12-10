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
    python3 plan.py story --story "Every Man Aboard" --parts 2   # how each part ends, then write the script
    python3 plan.py cost --script script.txt --credits-left N   # price BEFORE generating
"""
from __future__ import annotations

import argparse
import json
import os
import random
import re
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
            # no face to draw: the eyes phrase makes Seedream paint eyes on hands, walls and cars
            suffix = style['prompt_suffix'].replace("large expressive eyes with bright white sclera, ", "")
            out.append("Match the art style of the reference sheet exactly. Scene: "
                       f"{b.rstrip('.')}. {suffix}, {HARD_RULES}.")
    return out


# Said to the video model with every animated shot (the still is its first frame).
CLIP_PROMPT = ("Very slow camera push-in, only small natural motion (flicker, dust, breath, cloth), "
               "same illustrated comic style, no cut, no new person or object, no text.")


def animate_positions(shots: int, n: int) -> list[int]:
    """Shot positions (1-based) that become clips: the hook shot first, the rest spread evenly."""
    return sorted({1 + i * shots // n for i in range(n)})


STORIES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "posts", "STORIES.md")
AXES = ("genre", "narrator", "structure", "ending", "setting", "title")


def story_rows(path: str = STORIES) -> list[dict]:
    """The finished stories in posts/STORIES.md, oldest first, one dict per row (the six AXES, lower case)."""
    rows = []
    for line in open(path):
        cells = [c.strip().lower() for c in line.strip().strip("|").split("|")]
        if line.startswith("|") and len(cells) >= 1 + len(AXES) and cells[1] != "genre" and not set(cells[0]) <= set("-: "):
            rows.append(dict(zip(AXES, cells[1:])))
    return rows


def variety_problems(new: dict, rows: list[dict]) -> list[str]:
    """Why a new story is too close to the previous one (an empty list = fine).

    It may match the last story on at most 2 of the 6 axes, and never on genre or ending.
    shortcut: only the last story is compared; the Notes column covers older repeats.
    """
    if not rows:
        return []
    last = rows[-1]
    same = [a for a in AXES if new[a].strip().lower() == last[a]]
    out = [f"{a} is the same as the last story ({last[a]})" for a in ("genre", "ending") if a in same]
    if len(same) > 2:
        out.append(f"same as the last story on {len(same)} of {len(AXES)} axes ({', '.join(same)}): change at least 4")
    return out


def estimate(chars: int, stills: int, model: str, ref: int = 0) -> tuple[int, int]:
    """Credits for one video as (voice, pictures).

    ref is added to every still that has the character sheet wired in
    (config.REFERENCE_CREDITS: Seedream 5.5 is 98 plain, 127 with the sheet).
    Voice is config.VOICE_CREDITS_PER_CHAR per script character, tags included.
    """
    return (round(chars * CFG.VOICE_CREDITS_PER_CHAR),
            stills * (CFG.IMAGE_CREDITS[model] + ref))


def cost_report(chars: int, shots: int, stills: int, model: str,
                left: int | None = None, ref: int = 0, new_sheet: str | None = None,
                animate: int = 0) -> str:
    """The price of one video before anything is generated, and ways to spend less.

    new_sheet is the model that makes the sheet of a NEW character (once per character;
    the other parts of the story reuse it). left is character_limit - character_count
    from ElevenLabs account_get_usage.
    """
    price = CFG.IMAGE_CREDITS
    voice, pics = estimate(chars, stills, model, ref)
    sheet = price[new_sheet] if new_sheet else 0
    clip = CFG.VIDEO_CREDITS[CFG.VIDEO_MODEL]
    clips = animate * clip
    base = voice + pics + clips
    total = base + sheet
    out = [f"Voice          {chars:,} characters{'':<20}{voice:>7,}",
           f"Stills         {model} x{stills}{'':<14}{stills * price[model]:>7,}"]
    if ref:
        out.append(f"Sheet wired in +{ref} x{stills}{'':<19}{stills * ref:>7,}")
    if animate:
        out.append(f"Animated shots {CFG.VIDEO_MODEL} x{animate} (shots {', '.join(map(str, animate_positions(shots, animate)))}){'':<3}{clips:>7,}")
    if sheet:
        out.append(f"New character sheet {new_sheet}{'':<8}{sheet:>7,}")
    out.append(f"TOTAL          {shots} shots from {stills} stills: {total:,} credits "
               f"(~${total * CFG.USD_PER_CREDIT:.2f})")
    ideas = []
    if animate:
        ideas.append((f"--animate {animate - 1}   (one clip less)", total - clip))
    if stills > 2:
        s2 = max(2, stills - 2)
        ideas.append((f"--stills {s2}   ({stills - s2} shot(s) re-frame a still)",
                      sum(estimate(chars, s2, model, ref)) + sheet + clips))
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


def script_report(text: str) -> str:
    """Check a script BEFORE its voice is paid for (a second voiceover costs the full price).

    eleven_v4 plays [audio tags] as delivery ([nervous], [trembling voice], [whispers],
    [gasps], [long pause]) and the narrator has to sound tense and partly afraid, matching
    the story. Tags cost credits like any character. Reports the word count (165-200 words is
    60-90 s), the tags and their credits, and what would give a flat or wrong read.
    """
    tags = re.findall(r"\[[^\]]+\]", text)
    words = len(re.sub(r"\[[^\]]+\]", " ", text).split())
    notes = []
    if not 165 <= words <= 200:
        notes.append(f"{words} words: 165-200 words give 60-90 s")
    if not tags:
        notes.append("no audio tags: the read will be flat; direct the fear with tags (README 'Voice direction')")
    else:
        if not text.lstrip().startswith("["):
            notes.append("no tag before the first word: the hook needs a delivery too")
        if len(tags) > max(1, words // 10):
            notes.append(f"{len(tags)} tags is a lot: a tag holds until the next one, change it only where the delivery changes")
        if len(set(tags)) == 1:
            notes.append("one single tag all the way: the fear should build, so the delivery has to change")
    acts = [t for t in tags if re.search(r"music|pacing|walking|standing|grinning|looks|turns", t, re.I)]
    if acts:
        notes.append(f"{', '.join(acts)} describe actions, not how the line is spoken, and are not performed")
    tag_credits = round(sum(map(len, tags)) * CFG.VOICE_CREDITS_PER_CHAR)
    return "\n".join([f"Script         {words} words, {len(tags)} audio tags (~{tag_credits} credits of the voice are tags)"]
                      + [f"  ! {n}" for n in notes])


def story_ending(story: str, seed: int = 0) -> str:
    """How the LAST part of a story ends, drawn at random once per story: "resolved" (the
    mystery is solved) or "open" (the central riddle stays unanswered on purpose).

    The draw uses the story title and the seed, so every part of the same story gets the
    same answer without anything being stored. --arc-seed N draws again.
    """
    return random.Random(f"{story.strip().lower()}-{seed}").choice(["resolved", "open"])


def story_arc(part: int, parts: int, story: str, seed: int = 0) -> dict:
    """What the last shot of one part of a 1-3 part story must do.

      part 1       cliffhanger  always, when more parts follow: a threat or an open question,
                                nothing answered
      middle part  turn         one answer, then a bigger question
      last part    resolved or open, drawn per story by story_ending (a 1-part video
                   stands alone and ends like a last part)

    In every part the viewer understands what happens on screen and is never lost:
    only the cause may stay hidden, and only in part 1, in a middle part, or in an "open" ending.
    """
    if not 1 <= parts <= 3 or not 1 <= part <= parts:
        raise SystemExit("stories have 1-3 parts and the part is 1..parts")
    rules = {"cliffhanger": "End on a threat or an open question. This part answers nothing about it.",
             "turn": "Answer one question, then raise a bigger one in the last shot.",
             "resolved": "Solve the mystery: answer every question any part raised (what happened, "
                         "who, why). The last shot closes the loop. No new mystery.",
             "open": "Answer every small question, but leave ONE central riddle open on purpose "
                     "(what it really is, or why). The viewer understands everything that happened; "
                     "the last shot ends on that riddle."}
    ending = ("cliffhanger" if part == 1 and parts > 1 else
              "turn" if part < parts else story_ending(story, seed))
    return {"part": part, "of": parts, "story": story, "seed": seed,
            "ending": ending, "rule": rules[ending]}


def story_text(parts: int, story: str, seed: int = 0) -> str:
    """The ending every part of the story must have, ready to write the scripts against."""
    out = [f"STORY {story!r}, {parts} part{'s' if parts > 1 else ''}"]
    for n in range(1, parts + 1):
        a = story_arc(n, parts, story, seed)
        out.append(f"  PART {n}: {a['ending'].upper()}. {a['rule']}")
    out.append(f"The last part's ending was drawn at random for this story (seed {seed}); "
               f"draw again with --arc-seed {seed + 1}.")
    return "\n".join(out)


def make_brief(vid: str, args) -> dict:
    n = args.shots
    reuse = dict(r.split("=", 1) for r in args.reuse)   # shot position (1-based) -> a still of an earlier part
    free = [i for i in range(n) if str(i + 1) not in reuse]   # the shots this part pays for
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
        "images": [reuse.get(str(i + 1)) or f"assets/{vid}/shot{free.index(i) % args.stills + 1:02d}.png"
                   for i in range(n)],
        "hook_words": args.hook_words,
        "tail_sec": 1.8,
        "bed_db": -4.0,       # whole bed vs the voice, dB (audio.duck_and_mix)
        "seed": 7,
        "source": {
            "voice_id": CFG.VOICES[args.voice]["voice_id"],
            "tts_model": CFG.VOICES[args.voice]["model"],
            "image_model": args.image_model,
            "image_params": {"aspect_ratio": "9:16", "resolution": "2K"},
        },
    }
    if args.animate:
        pos = animate_positions(n, args.animate)
        brief["clips"] = {str(p): f"assets/{vid}/clip{p:02d}.mp4" for p in pos}
        brief["source"]["clip_model"] = CFG.VIDEO_MODEL
        brief["source"]["clip_params"] = {"duration_secs": CFG.CLIP_SECONDS, "prompt": CLIP_PROMPT}
    if args.character:
        c = CH.load(args.character)
        if not c["sheet"]:
            raise SystemExit(f"character {c['id']!r} has no sheet yet: generate it, "
                             "then run characters.py sheet")
        brief["character"] = {"id": c["id"], "story": args.story, "part": args.part}
        brief["arc"] = story_arc(args.part, args.parts, args.story, args.arc_seed)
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
    bp.add_argument("--shots", type=int, default=CFG.DEFAULTS["shots"])
    bp.add_argument("--stills", type=int, help="stills to pay for (default: one per shot, 2 minimum)")
    bp.add_argument("--reuse", nargs="*", default=[], metavar="POS=FILE",
                    help="shot positions that show a still of an earlier part, e.g. 2=assets/p1_x/shot02.png")
    bp.add_argument("--hook-words", type=int, default=12)
    bp.add_argument("--animate", type=int, default=CFG.DEFAULTS["animate"], choices=range(5),
                    help="shots that play a generated clip instead of a still (hook shot first)")
    bp.add_argument("--character", default=None,
                    help="saved character id (python3 characters.py list)")
    bp.add_argument("--story", default="", help="story title, with --character")
    bp.add_argument("--part", type=int, default=0, help="part number, with --character")
    bp.add_argument("--parts", type=int, default=2, choices=(1, 2, 3), help="parts in the story")
    bp.add_argument("--arc-seed", type=int, default=0, help="draw the last part's ending again")

    cp = sub.add_parser("cost", help="credits one video costs, and ways to spend less")
    cp.add_argument("--script", help="text file with the script (tags included)")
    cp.add_argument("--chars", type=int, default=900, help="script length if no --script")
    cp.add_argument("--shots", type=int, default=CFG.DEFAULTS["shots"])
    cp.add_argument("--stills", type=int, help="default: one per shot")
    cp.add_argument("--image-model", default=CFG.DEFAULTS["image_model"], choices=sorted(CFG.IMAGE_CREDITS))
    cp.add_argument("--animate", type=int, default=CFG.DEFAULTS["animate"], choices=range(5),
                    help="shots that play a generated clip (default from config.py)")
    cp.add_argument("--credits-left", type=int, help="from your ElevenLabs account")
    cp.add_argument("--no-sheet", action="store_true", help="price the stills without a character sheet")
    cp.add_argument("--new-sheet", choices=sorted(CFG.IMAGE_CREDITS),
                    help="model that makes the sheet of a NEW character (once per character)")

    st = sub.add_parser("story", help="how every part of a story ends (last part drawn at random)")
    st.add_argument("--story", required=True, help="story title: the draw depends on it")
    st.add_argument("--parts", type=int, default=2, choices=(1, 2, 3))
    st.add_argument("--arc-seed", type=int, default=0, help="draw the last part's ending again")

    vp = sub.add_parser("variety", help="check a new story against the last one (posts/STORIES.md)")
    vp.add_argument("--genre", choices=sorted(CFG.GENRES))
    for ax in AXES[1:]:
        vp.add_argument(f"--{ax}")

    sub.add_parser("menu", help="print every available choice")

    a = ap.parse_args()
    if a.cmd == "brief" and a.character and not (a.story and a.part):
        ap.error("--character needs --story and --part")
    if a.cmd == "brief" and a.character and a.part > a.parts:
        ap.error(f"--part {a.part} is more than --parts {a.parts}: add --parts {a.part}")
    if a.cmd in ("brief", "cost"):
        if a.animate > a.shots // 2:
            ap.error(f"--animate {a.animate} is more than half of --shots {a.shots}")
        paid = a.shots - len(getattr(a, "reuse", []))   # shots that need a new still
        a.stills = a.stills or paid
        if not 2 <= a.stills <= paid:
            ap.error(f"--stills must be between 2 and {paid} (--shots {a.shots} minus the reused ones)")
        pos = [r.partition("=")[0] for r in getattr(a, "reuse", [])]
        if len(set(pos)) < len(pos) or any(p not in map(str, range(1, a.shots + 1)) or "=" not in r
                                           for p, r in zip(pos, getattr(a, "reuse", []))):
            ap.error(f"--reuse takes POS=FILE with a different POS from 1 to {a.shots} each")
    if a.cmd == "menu":
        print(CFG.menu())
        print("\n" + CH.listing())
    elif a.cmd == "variety":
        rows = story_rows()
        new = {ax: getattr(a, ax) for ax in AXES}
        if not all(new.values()):
            print("Last stories (a new one may match the last on at most 2 of 6 axes, never on genre or ending):")
            for r in rows[-3:]:
                print("  " + " | ".join(f"{ax}={r[ax]}" for ax in AXES))
            sys.exit("give all of --genre --narrator --structure --ending --setting --title to check a story")
        bad = variety_problems(new, rows)
        print("\n".join(["NOT VARIED ENOUGH:"] + [f"  - {b}" for b in bad]) if bad else "OK: different enough from the last story")
        sys.exit(1 if bad else 0)
    elif a.cmd == "story":
        print(story_text(a.parts, a.story, a.arc_seed))
        print("Then check the idea against the last story: python3 plan.py variety (posts/STORIES.md)")
    elif a.cmd == "cost":
        text = None
        if a.script:
            try:
                text = open(a.script).read().strip()
            except OSError as e:
                ap.error(f"cannot read --script: {e}")
            if not text:  # an empty file would silently be priced as a 900-character script
                ap.error(f"--script {a.script} is empty")
        chars = len(text) if text else a.chars
        if text:
            print(script_report(text) + "\n")
        ref = 0 if a.no_sheet else CFG.REFERENCE_CREDITS
        print(cost_report(chars, a.shots, a.stills, a.image_model,
                          a.credits_left, ref, a.new_sheet, a.animate))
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
        if "clips" in b:
            print(f"then make {len(b['clips'])} clips ({CFG.VIDEO_MODEL}, {CFG.CLIP_SECONDS} s, start frame = that shot's still) "
                  f"for shots {', '.join(b['clips'])}, saved as assets/{a.id}/clipNN.mp4; "
                  f"a missing clip shows the still. Prompt: {CLIP_PROMPT}")
        ref = CFG.REFERENCE_CREDITS if a.character else 0
        print(f"estimate for a 900-character script: "
              f"{sum(estimate(900, a.stills, a.image_model, ref)) + a.animate * CFG.VIDEO_CREDITS[CFG.VIDEO_MODEL]:,} credits "
              f"- run `python3 plan.py cost` before generating anything")
        if a.character:
            arc = b["arc"]
            print(f"part {arc['part']} of {arc['of']} ends {arc['ending'].upper()}: {arc['rule']}")


if __name__ == "__main__":
    main()
