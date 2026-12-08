"""
ShortFactory — caption engine.

Takes word-level timings (from ElevenLabs Scribe, or any forced aligner) and
writes an ASS subtitle file with the look social video actually uses: a few
big words at a time, the spoken word highlighted and popping as it lands.

Why ASS and not drawtext: libass gives real outlines, per-word inline colour
overrides and sub-frame animation in one burn-in pass, which is both prettier
and much faster than stacking filters.
"""
from __future__ import annotations

import re

BREAK_PUNCT = re.compile(r"[.!?…]$")
SOFT_PUNCT = re.compile(r"[,;:—-]$")


def _ts(t: float) -> str:
    """Seconds -> ASS 0:00:00.00"""
    t = max(0.0, t)
    h = int(t // 3600)
    m = int((t % 3600) // 60)
    s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def _esc(s: str) -> str:
    return s.replace("\\", "\\\\").replace("{", "\\{").replace("}", "\\}")


def group_cards(words: list[dict], per_card: int, max_gap: float = 0.45,
                max_chars: int = 26) -> list[list[dict]]:
    """Group words into caption cards, breaking on punctuation, long pauses
    and length so a card never outruns the screen or the sentence."""
    cards: list[list[dict]] = []
    cur: list[dict] = []
    for i, w in enumerate(words):
        cur.append(w)
        text_len = sum(len(x["text"]) + 1 for x in cur)
        nxt = words[i + 1] if i + 1 < len(words) else None
        gap = (nxt["start"] - w["end"]) if nxt else 99.0
        hard = bool(BREAK_PUNCT.search(w["text"]))
        soft = bool(SOFT_PUNCT.search(w["text"]))
        full = len(cur) >= per_card or text_len >= max_chars
        if hard or gap > max_gap or full or (soft and len(cur) >= max(1, per_card - 1)):
            cards.append(cur)
            cur = []
    if cur:
        cards.append(cur)
    return cards


def build_ass(words: list[dict], style: dict, accent: str, w: int, h: int,
              caption_y: float, hook_words: int = 0) -> str:
    """Return a complete .ass document.

    hook_words: how many leading words to render in the oversized 'hook' style
    (the first line of a short is what decides whether anyone watches it).
    """
    font = style.get("font", "Montserrat")
    size = int(style.get("size", 96))
    bold = style.get("bold", -1)
    outline = style.get("outline", 7)
    shadow = style.get("shadow", 3)
    base_col = style.get("base", "&H00FFFFFF&")
    act_col = style.get("active") or accent
    per_card = int(style.get("words_per_card", 3))
    upper = bool(style.get("uppercase", True))
    pop = bool(style.get("pop", True))

    y = int(h * caption_y)
    y_hook = int(h * max(0.30, caption_y - 0.16))

    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {w}
PlayResY: {h}
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,{font},{size},{base_col},{base_col},&H00000000&,&HA0000000&,{bold},0,0,0,100,100,0.6,0,1,{outline},{shadow},5,100,100,60,1
Style: Hook,{font},{int(size * 1.22)},{base_col},{base_col},&H00000000&,&HA0000000&,{bold},0,0,0,100,100,0.6,0,1,{outline + 2},{shadow + 1},5,90,90,60,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

    lines: list[str] = []
    idx = 0
    cards = group_cards(words, per_card)

    for card in cards:
        is_hook = idx < hook_words
        stl = "Hook" if is_hook else "Cap"
        yy = y_hook if is_hook else y
        pieces = [(w_["text"].upper() if upper else w_["text"]) for w_ in card]

        for k, w_ in enumerate(card):
            start = w_["start"]
            # hold the last word of a card until the next card starts
            if k == len(card) - 1:
                nxt_idx = idx + len(card)
                end = words[nxt_idx]["start"] if nxt_idx < len(words) else w_["end"] + 0.35
                end = min(end, w_["end"] + 0.9)
            else:
                end = card[k + 1]["start"]
            if end <= start:
                end = start + 0.08

            body = []
            for j, txt in enumerate(pieces):
                t = _esc(txt)
                if j == k:
                    anim = (r"\fscx112\fscy112\t(0,110,\fscx100\fscy100)"
                            if pop else "")
                    body.append(f"{{\\c{act_col}{anim}}}{t}{{\\c{base_col}\\fscx100\\fscy100}}")
                else:
                    body.append(t)
            text = " ".join(body)

            fade = r"\fad(90,0)" if k == 0 else ""
            tag = f"{{\\pos({w // 2},{yy}){fade}}}"
            lines.append(f"Dialogue: 0,{_ts(start)},{_ts(end)},{stl},,0,0,0,,{tag}{text}")

        idx += len(card)

    return head + "\n".join(lines) + "\n"


def words_from_scribe(payload) -> list[dict]:
    """Normalise an ElevenLabs Scribe transcript into [{text,start,end}].

    Drops spacing/audio-event tokens, anything with no timing, and inline
    direction tags such as [whispering] — Scribe returns those as ordinary
    words because the TTS model spoke them as instructions, and they must
    never reach the screen.
    """
    out: list[dict] = []
    if isinstance(payload, list):
        raw = payload
    else:
        raw = payload.get("words") or []
    in_tag = False  # a multi-word tag ("[long pause]") arrives as "[long", "pause]"
    for w in raw:
        txt = (w.get("text") or "").strip()
        if not txt:
            continue
        if w.get("type") in ("spacing", "audio_event"):
            continue
        in_tag = in_tag or txt.startswith("[")  # shortcut: a stray "[" with no "]" hides the rest; scripts only use [tags]
        if in_tag:
            in_tag = "]" not in txt  # punctuation after the tag ("pause].") must still close it
            continue
        s, e = w.get("start"), w.get("end")
        if s is None or e is None:
            continue
        out.append({"text": txt, "start": float(s), "end": float(e)})
    return out


def beat_times(words: list[dict], n_beats: int) -> list[float]:
    """Pick n_beats+1 cut points that fall in the natural pauses of the
    narration, so the picture changes when the story does."""
    if not words:
        return []
    total = words[-1]["end"]
    # candidate pauses, scored by how long the silence is
    gaps = []
    for i in range(len(words) - 1):
        g = words[i + 1]["start"] - words[i]["end"]
        if g > 0.12:
            gaps.append((g, words[i]["end"] + g / 2))

    bounds = [0.0]
    for b in range(1, n_beats):
        ideal = total * b / n_beats
        # nearest strong pause to the ideal position, weighted by pause length
        if gaps:
            best = min(gaps, key=lambda gp: abs(gp[1] - ideal) - gp[0] * 1.6)
            cand = best[1]
        else:
            cand = ideal
        # keep cuts monotonic and not bunched
        if cand <= bounds[-1] + 1.4:
            cand = min(bounds[-1] + 1.8, total - 0.6)
        bounds.append(cand)
    bounds.append(total)
    return bounds
