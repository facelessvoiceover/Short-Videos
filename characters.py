#!/usr/bin/env python3
"""
ShortFactory — character library for multi-part stories.

A character is a text look plus one reference sheet image. Every shot of every part
is generated with that sheet wired in as a reference, so a 2-3 part story keeps the
same face, clothes and art style. For each new video pick a saved character or make
a new one:

    python3 characters.py list                      # what exists; reuse it with
                                                    #   plan.py brief <video> --character <id> --story "..." --part N
    python3 characters.py new <id> --name "..." --look "..."     # prints the sheet prompt
    python3 characters.py sheet <id> --model M --flow F --node N --generation G --file sheet.png
    python3 characters.py link <id> <video> --story "..." --part N
    python3 characters.py show <id>
    python3 characters.py selftest

Stored as characters/<id>/character.json, plus characters/<id>/sheet.png once saved.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import sys
import tempfile
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import config as CFG  # noqa: E402

LIB = os.path.join(HERE, "characters")


def _path(cid: str) -> str:
    return os.path.join(LIB, cid, "character.json")


def list_characters() -> list[dict]:
    """Every saved character, newest first (CLAUDE.md offers the newest 3 for a new order).

    Characters saved before the date was recorded have no "created" and come last, by id.
    """
    if not os.path.isdir(LIB):
        return []
    out = []
    for cid in sorted(os.listdir(LIB)):
        if os.path.exists(_path(cid)):
            with open(_path(cid), encoding="utf-8") as fh:
                out.append(json.load(fh))
    return sorted(out, key=lambda c: c.get("created", ""), reverse=True)  # stable: ties stay by id


def load(cid: str) -> dict:
    """One character by id; the error lists the saved ids."""
    if not os.path.exists(_path(cid)):
        known = ", ".join(c["id"] for c in list_characters()) or "none yet"
        raise SystemExit(f"no character {cid!r}; saved: {known}")
    with open(_path(cid), encoding="utf-8") as fh:
        return json.load(fh)


def _save(c: dict) -> None:
    os.makedirs(os.path.dirname(_path(c["id"])), exist_ok=True)
    with open(_path(c["id"]), "w", encoding="utf-8") as fh:
        json.dump(c, fh, indent=2, ensure_ascii=False)
        fh.write("\n")


def new(cid: str, name: str, look: str) -> dict:
    """Create a character with no sheet yet. Ids: lowercase letters, digits, underscores."""
    if not re.fullmatch(r"[a-z0-9_]+", cid):
        raise SystemExit("id: lowercase letters, digits and underscores only")
    if os.path.exists(_path(cid)):
        raise SystemExit(f"character {cid!r} already exists")
    c = {"id": cid, "name": name, "look": look, "sheet": {}, "videos": [],
         "created": datetime.now(timezone.utc).isoformat()}
    _save(c)
    return c


def set_sheet(cid: str, model: str, flow_id: str, node_id: str, generation_id: str,
              file: str | None = None) -> dict:
    """Record where the reference sheet lives (ElevenLabs flow, node, generation) and,
    with `file`, keep a copy of the PNG in the library so it survives the flow."""
    c = load(cid)
    c["sheet"] = {"model": model, "flow_id": flow_id, "node_id": node_id,
                  "generation_id": generation_id}
    if file:
        shutil.copyfile(file, os.path.join(LIB, cid, "sheet.png"))
        c["sheet"]["file"] = f"characters/{cid}/sheet.png"
    _save(c)
    return c


def link(cid: str, video_id: str, story: str, part: int) -> None:
    """Record a video as one part of a story with this character (safe to repeat)."""
    c = load(cid)
    c["videos"] = [v for v in c["videos"] if v["video"] != video_id]
    c["videos"].append({"story": story, "part": part, "video": video_id})
    c["videos"].sort(key=lambda v: (v["story"], v["part"]))
    _save(c)


def sheet_prompt(look: str, style_key: str | None = None) -> str:
    """The prompt that makes a character reference sheet: three stacked panels (full
    body, three-quarter, alarmed front) in the story's art style."""
    style = CFG.VISUAL_STYLES[style_key or CFG.DEFAULTS["visual_style"]]
    art = style.get("sheet_suffix", style["prompt_suffix"])
    return (
        "A character reference sheet on a plain flat dark slate background, arranged as "
        "three stacked panels in one vertical image. Top panel: full-body standing front "
        "view. Middle panel: head and shoulders, three-quarter view. Bottom panel: head "
        "and shoulders, direct front view, mouth open in alarm.\n\n"
        f"The same fictional character in all three: {look}.\n\n"
        f"Art style: {art}. Consistent character design turnaround, clean separation "
        "between panels, no text, no lettering, no labels, no panel titles, no captions, "
        "no watermark.")


def listing() -> str:
    """Saved characters, newest first, with their stories and parts, for choosing one."""
    cs = list_characters()
    if not cs:
        return ("CHARACTERS\n  none saved yet - create one: "
                "python3 characters.py new <id> --name ... --look ...")
    lines = ["CHARACTERS  (reuse: plan.py brief <video> --character <id> --story ... --part N)"]
    for c in cs:
        parts: dict[str, list[int]] = {}
        for v in c["videos"]:
            parts.setdefault(v["story"], []).append(v["part"])
        done = "; ".join(f"{s}: part {', '.join(map(str, p))}"
                         for s, p in parts.items()) or "no videos yet"
        lines.append(f"  {c['id']:<18} {c['name']}  [sheet: "
                     f"{c['sheet'].get('model', 'NONE YET')}]  {done}")
    return "\n".join(lines)


def selftest() -> None:
    global LIB
    real, LIB = LIB, tempfile.mkdtemp()
    try:
        assert list_characters() == []
        new("t_one", "Test", "a tall man in a red coat")
        for bad in (("t_one", "again", "x"), ("Bad Id", "x", "x")):
            try:
                new(*bad)
                raise AssertionError(f"accepted {bad[0]!r}")
            except SystemExit:
                pass
        assert load("t_one")["sheet"] == {}
        png = os.path.join(LIB, "in.png")
        with open(png, "wb") as fh:
            fh.write(b"png")
        set_sheet("t_one", "m", "F", "N", "G", png)
        assert load("t_one")["sheet"]["file"] == "characters/t_one/sheet.png"
        link("t_one", "v1", "Story", 1)
        link("t_one", "v1", "Story", 1)
        link("t_one", "v2", "Story", 2)
        assert [v["part"] for v in load("t_one")["videos"]] == [1, 2]
        sp = sheet_prompt("a tall man in a red coat")
        assert "red coat" in sp and "no panels" not in sp
        import plan  # the prompts must use the saved look, only on "@" beats
        c = load("t_one")
        ps = plan.make_prompts("illustrated", ["@ he looks up", "an empty corridor"], c)
        assert "red coat" in ps[0] and "nobody present" not in ps[0] and "shoulders" in ps[0]
        assert "nobody present" in ps[1] and "red coat" not in ps[1]
        new("a_two", "Two", "a short woman")           # newer than t_one, sorts before it by id
        new("0_legacy", "Old", "an old man")
        legacy = load("0_legacy")
        del legacy["created"]                         # saved before the date was recorded
        _save(legacy)
        assert [c["id"] for c in list_characters()] == ["a_two", "t_one", "0_legacy"]
        assert "nobody present, no people" in plan.make_prompts("restrained", ["x"])[0]
    finally:
        shutil.rmtree(LIB, ignore_errors=True)
        LIB = real
    print("selftest ok")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list", help="saved characters")
    s = sub.add_parser("show", help="one character in full")
    s.add_argument("id")
    n = sub.add_parser("new", help="create a character and print its sheet prompt")
    n.add_argument("id")
    n.add_argument("--name", required=True)
    n.add_argument("--look", required=True, help="face, hair, build and clothes, in one sentence")
    n.add_argument("--style", default=CFG.DEFAULTS["visual_style"],
                   choices=sorted(CFG.VISUAL_STYLES))
    h = sub.add_parser("sheet", help="record the generated reference sheet")
    h.add_argument("id")
    h.add_argument("--model", required=True)
    h.add_argument("--flow", required=True)
    h.add_argument("--node", required=True)
    h.add_argument("--generation", required=True)
    h.add_argument("--file", help="PNG of the sheet, copied to characters/<id>/sheet.png")
    k = sub.add_parser("link", help="record a video as a part of a story")
    k.add_argument("id")
    k.add_argument("video")
    k.add_argument("--story", required=True)
    k.add_argument("--part", type=int, required=True)
    sub.add_parser("selftest", help="check the library against a temporary folder")
    a = ap.parse_args()

    if a.cmd == "list":
        print(listing())
    elif a.cmd == "show":
        print(json.dumps(load(a.id), indent=2, ensure_ascii=False))
    elif a.cmd == "new":
        c = new(a.id, a.name, a.look)
        print(f"created characters/{c['id']}/character.json\n")
        print(f"1. Generate the sheet with {CFG.DEFAULTS['character_sheet_model']} "
              "(9:16, 2K) from this prompt:\n")
        print(sheet_prompt(a.look, a.style))
        print(f"\n2. Save it: python3 characters.py sheet {a.id} --model <model> "
              "--flow <flow> --node <node> --generation <generation> --file sheet.png")
    elif a.cmd == "sheet":
        set_sheet(a.id, a.model, a.flow, a.node, a.generation, a.file)
        print(f"sheet recorded for {a.id}")
    elif a.cmd == "link":
        link(a.id, a.video, a.story, a.part)
        print(f"{a.video} recorded as part {a.part} of {a.story!r} for {a.id}")
    else:
        selftest()


if __name__ == "__main__":
    main()
