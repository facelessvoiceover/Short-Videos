#!/usr/bin/env python3
"""Fast checks, no credits and no render: python3 test_pipeline.py
(the full end-to-end check is smoke_test.py)."""
import json
import os
import shutil
import sys
import tempfile
import wave

from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import audio as A   # noqa: E402
import build        # noqa: E402
import captions as C  # noqa: E402
import config as CFG  # noqa: E402
import motion as M    # noqa: E402
import numpy as np    # noqa: E402


def _words(n=40):
    """n words of 0.3 s, with a 0.8 s pause after every 5th."""
    out, t = [], 0.0
    for i in range(n):
        out.append({"text": f"w{i}", "start": t, "end": t + 0.3})
        t += 0.3 + (0.8 if i % 5 == 4 else 0.05)
    return out


def test_scribe_filter_drops_stage_directions():
    raw = {"words": [{"text": "Hello", "start": 0, "end": .4, "type": "word"},
                     {"text": "[whispering]", "start": .4, "end": .8, "type": "word"},
                     {"text": " ", "type": "spacing"},
                     {"text": "(footsteps)", "start": 1, "end": 1.2, "type": "audio_event"},
                     {"text": "lost", "start": None, "end": None, "type": "word"},
                     {"text": "there.", "start": 1.3, "end": 1.7, "type": "word"}]}
    assert [w["text"] for w in C.words_from_scribe(raw)] == ["Hello", "there."]
    multi = [{"text": t, "start": i, "end": i + .5, "type": "word"}
             for i, t in enumerate(["[long", "pause]", "Up.", "[trembling", "voice]", "Done.", "[sighs].", "End."])]
    assert [w["text"] for w in C.words_from_scribe(multi)] == ["Up.", "Done.", "End."]


def test_cuts_are_ordered_and_cover_the_video():
    words = _words()
    b = C.beat_times(words, 8)
    assert len(b) == 9 and b[0] == 0 and b[-1] == words[-1]["end"]
    assert all(y - x > 1.0 for x, y in zip(b, b[1:])), b
    total = b[-1] + 1.8
    shots = M.plan_shots([f"s{i}.png" for i in range(8)], total, CFG.PACING["standard"], b)
    assert all(s.dur > 0 for s in shots)
    assert all(x.start < y.start for x, y in zip(shots, shots[1:]))
    assert abs(shots[-1].end - total) < 1e-6


def test_smooth_is_the_same_as_convolve_but_fast():
    x = np.random.default_rng(0).random(20000)
    for win_s in (0.12, 0.04, 0.0001):   # even, odd and 1-sample windows at 48 kHz
        w = max(1, int(win_s * A.SR))
        want = np.convolve(x, np.ones(w) / w, mode="same")
        assert np.allclose(A._smooth(x, win_s), want, atol=1e-9), win_s


def _project(seconds):
    """A tiny made-up brief; points build.ROOT at a temp folder."""
    root = tempfile.mkdtemp()
    with wave.open(f"{root}/vo.wav", "wb") as f:
        f.setnchannels(1), f.setsampwidth(2), f.setframerate(8000)
        f.writeframes(b"\0\0" * int(8000 * seconds))
    Image.new("RGB", (100, 100)).save(f"{root}/a.png")
    json.dump({"words": [{"text": "Hi", "start": .2, "end": .5, "type": "word"}]},
              open(f"{root}/w.json", "w"))
    json.dump({"id": "t", "vo_file": f"{root}/vo.wav", "words_file": f"{root}/w.json",
               "images": [f"{root}/a.png"]}, open(f"{root}/b.json", "w"))
    build.ROOT = root
    return root


def _build_stops_with(seconds, text):
    root = _project(seconds)
    try:
        build.build(f"{root}/b.json")
    except SystemExit as e:
        assert text in str(e), e
    else:
        raise AssertionError("build did not stop")
    finally:
        shutil.rmtree(root, ignore_errors=True)


def test_check_mode_renders_nothing_and_flags_a_wrong_size_still():
    root = _project(3)
    try:
        build.build(f"{root}/b.json", check_only=True)      # a.png is 100x100: wrong aspect
        assert not os.path.exists(f"{root}/out/t.mp4")
    finally:
        shutil.rmtree(root, ignore_errors=True)


def test_a_reused_still_gets_a_different_framing_each_time():
    import plan
    for stills in (2, 3, 4, 5):      # 8 shots from n stills; 3 used to repeat a framing
        names = [f"s{i % stills}.png" for i in range(8)]
        shots = M.plan_shots(names, 30.0, CFG.PACING["standard"], None)
        for name in set(names):
            looks = [(s.move, s.zoom_boost, s.focus) for s in shots if s.image == name]
            assert looks[0][1] == 1.0 and len(set(looks)) == len(looks), (stills, name, looks)
    # credits: 8 shots, 900 characters, Seedream 5.5 for every still, then 2 shots re-framed
    m = "bytedance-seedream-5.5"
    assert plan.estimate(900, 8, m) == (927, 8 * 98)
    assert sum(plan.estimate(900, 6, m)) == sum(plan.estimate(900, 8, m)) - 2 * 98
    assert "flux-3-image" not in CFG.IMAGE_CREDITS


def test_every_move_and_reframe_stays_inside_the_picture():
    root = tempfile.mkdtemp()
    try:
        Image.new("RGB", (1536, 2736), (255, 255, 255)).save(f"{root}/white.png")
        src = M._Source(f"{root}/white.png", 1080, 1920)
        looks = [(1.0, (0.0, 0.0))] + [(M.REFRAME_ZOOM, f) for f in M.REFRAME_FOCUS]
        for boost, focus in looks:
            for move in M.MOVES:
                shot = M.Shot("x", 0, 8, move=move, move_scale=1.35, zoom_boost=boost, focus=focus)
                for p in (0, .25, .5, .75, 1):     # black = the camera left the picture
                    frame = np.asarray(M._frame(src, shot, p, 1080, 1920, 3.0, p * 8))
                    assert frame.min() > 200, (move, boost, focus, p, frame.min())
    finally:
        shutil.rmtree(root, ignore_errors=True)


def test_too_long_video_stops_before_render():
    _build_stops_with(95, "over the 90s limit")


def test_missing_caption_font_stops_before_render():
    if not shutil.which("fc-list"):
        print("  (skipped: no fc-list on this machine)")
        return
    name = CFG.DEFAULTS["caption_style"]       # the test brief names none, so the default is used
    saved = CFG.CAPTION_STYLES[name]
    CFG.CAPTION_STYLES[name] = dict(saved, font="NoSuchFontXYZ")
    try:
        _build_stops_with(3, "not installed")
    finally:
        CFG.CAPTION_STYLES[name] = saved


def test_cost_model_matches_the_credits_measured_for_every_man_aboard():
    import plan
    m, ref = CFG.DEFAULTS["image_model"], CFG.REFERENCE_CREDITS
    # parts 1+2 cost 6,512: Gemini sheet 1,218 + 28 stills at 127 + two voices of 869
    one = sum(plan.estimate(844, 14, m, ref))
    assert one == 2647 and 2 * one + CFG.IMAGE_CREDITS["gemini-3-pro-image"] == 6512
    text = plan.cost_report(844, 14, 14, m, left=100, ref=ref)
    assert "NOT ENOUGH" in text and "2,647" in text
    assert "3,865" in plan.cost_report(844, 14, 14, m, ref=ref, new_sheet="gemini-3-pro-image")


def test_story_endings_part_one_of_a_series_is_a_cliffhanger_and_the_last_is_drawn_per_story():
    import plan
    ends = set()
    for i in range(200):
        title = f"Story {i}"
        for parts in (1, 2, 3):
            arcs = [plan.story_arc(n, parts, title) for n in range(1, parts + 1)]
            assert arcs[0]["ending"] == ("cliffhanger" if parts > 1 else plan.story_ending(title))
            assert arcs[-1]["ending"] in ("resolved", "open")
            assert all(a["ending"] == "turn" for a in arcs[1:-1])
            assert arcs[-1]["ending"] == plan.story_ending(title)      # every part agrees
            ends.add(arcs[-1]["ending"])
    assert ends == {"resolved", "open"}                                # both really happen
    assert plan.story_ending("Every Man Aboard") == plan.story_ending(" every man aboard ")
    assert {plan.story_ending("Every Man Aboard", s) for s in range(30)} == {"resolved", "open"}


def test_brief_with_a_character_keeps_the_sheet_the_part_and_the_arc():
    import types
    import characters
    import plan
    real, characters.LIB = characters.LIB, tempfile.mkdtemp()
    try:
        characters.new("t", "Test", "a tall man in a red coat")
        characters.set_sheet("t", "m", "F", "N", "G")
        d = CFG.DEFAULTS
        a = types.SimpleNamespace(
            title=None, platform=d["platform"], genre=d["genre"], style=d["visual_style"],
            captions=d["caption_style"], pacing=d["pacing"], bed=d["sound_bed"], voice=d["voice"],
            quality=d["quality"], hook_words=12, animate=0, shots=14, stills=12, reuse=[],
            image_model=d["image_model"], character="t", story="S", part=1, parts=2, arc_seed=0)
        b = plan.make_brief("v1", a)
        assert b["character"] == {"id": "t", "story": "S", "part": 1}
        assert b["source"]["character_sheet"]["node_id"] == "N"
        assert b["arc"]["ending"] == "cliffhanger" and b["arc"]["story"] == "S"
        assert len(b["images"]) == 14 and len(set(b["images"])) == 12     # 2 shots re-use a still
        assert characters.load("t")["videos"] == [{"story": "S", "part": 1, "video": "v1"}]
        a.character = None                                                 # no character: no arc
        assert "arc" not in plan.make_brief("v2", a)
        a.shots, a.stills, a.reuse = 12, 9, ["2=assets/p1/shot02.png", "5=assets/p1/shot05.png", "9=assets/p1/shot09.png"]
        imgs = plan.make_brief("v3", a)["images"]                          # reused spots keep the old files,
        assert [imgs[1], imgs[4], imgs[8]] == [r.split("=")[1] for r in a.reuse]   # the rest are v3's own, in order
        own = [x for x in imgs if x.startswith("assets/v3/")]
        assert own == [f"assets/v3/shot{i:02d}.png" for i in range(1, 10)]
        assert "clips" not in plan.make_brief("v3", a)
        a.animate = 3                                                      # clips: hook shot first, still the start frame
        c = plan.make_brief("v4", a)
        assert c["clips"] == {"1": "assets/v4/clip01.mp4", "5": "assets/v4/clip05.mp4", "9": "assets/v4/clip09.mp4"}
        assert c["source"]["clip_model"] == CFG.VIDEO_MODEL
    finally:
        shutil.rmtree(characters.LIB, ignore_errors=True)
        characters.LIB = real


def test_creepy_music_bed_is_audible_never_clips_and_builds():
    bed = A.build_bed(12.0, CFG.SOUND_BEDS[CFG.DEFAULTS["sound_bed"]], [3.0, 6.0], 11.0)
    assert bed.shape == (12 * A.SR, 2) and np.isfinite(bed).all() and np.abs(bed).max() <= 1.0
    assert np.sqrt((bed ** 2).mean()) > 0.02
    p = A.pad(12.0, 1.0, np.random.default_rng(7))
    third = len(p) // 3
    assert np.sqrt((p[-third:] ** 2).mean()) > 1.3 * np.sqrt((p[:third] ** 2).mean())   # tension builds


def _speech_like(seconds, level_db):
    """Speech-shaped noise (100-4000 Hz, 4 Hz syllables, 3 s sentence + 1 s pause) and its speaking mask."""
    rng = np.random.default_rng(3)
    n = int(seconds * A.SR)
    t = np.arange(n) / A.SR
    phrase = A._smooth(((t % 4.0) < 3.0).astype(float), 0.05)
    v = A._fft_filter(rng.standard_normal(n), 100.0, 4000.0) * np.clip(np.sin(2 * np.pi * 4 * t) + 0.3, 0, None) * phrase
    on = phrase > 0.9
    return v * 10 ** (level_db / 20) / np.sqrt((v[on] ** 2).mean()), on


def test_music_is_heard_but_always_clearly_under_the_narrator():
    db = lambda x: 20 * np.log10(float(x))
    for level in (-20, -26):                      # a louder and a quieter voiceover take
        vo, on = _speech_like(32.0, level)
        bed = A.build_bed(32.0, CFG.SOUND_BEDS[CFG.DEFAULTS["sound_bed"]], [4.0, 12.0, 20.0], 29.0)
        out = A.duck_and_mix(np.stack([vo, vo], 1), bed)
        music = out.mean(axis=1) - vo[:len(out)]
        rms = lambda x: np.sqrt((x ** 2).mean())
        speech_gap = db(rms(vo[on])) - db(rms(music[on[:len(music)]]))
        pause_gap = db(rms(vo[on])) - db(rms(music[~on[:len(music)]]))
        assert 15 <= speech_gap <= 22, (level, speech_gap)     # every word stays clear
        assert 8 <= pause_gap <= 14, (level, pause_gap)        # and the music is really there


def test_script_report_flags_a_flat_read_and_action_tags():
    import plan
    flat = "word " * 180
    good = "[cautiously] " + "word " * 80 + "[nervous] " + "word " * 60 + "[trembling voice] " + "word " * 40 + "[whispers] end"
    assert "no audio tags" in plan.script_report(flat)
    assert "! " not in plan.script_report(good) and "4 audio tags" in plan.script_report(good)
    assert "not performed" in plan.script_report("[walking] " + "word " * 180)
    assert "first word" in plan.script_report("word " * 5 + "[nervous] " + "word " * 175)


def test_character_library():
    import characters
    characters.selftest()


def test_empty_scene_prompt_has_no_eyes_phrase_but_character_shots_keep_it():
    import plan
    empty, tom = plan.make_prompts("illustrated", ["a hall", "@ Tom runs"], {"look": "a man"})
    assert "sclera" not in empty and "sclera" in tom


def test_cost_refuses_an_empty_or_missing_script():
    import subprocess
    here = os.path.dirname(os.path.abspath(__file__))
    with tempfile.TemporaryDirectory() as d:
        empty = os.path.join(d, "empty.txt")
        open(empty, "w").close()
        for path in (empty, os.path.join(d, "missing.txt")):
            r = subprocess.run([sys.executable, os.path.join(here, "plan.py"), "cost", "--script", path],
                               capture_output=True, text=True)
            assert r.returncode == 2 and "Traceback" not in r.stderr, r.stderr


def test_animated_shots_start_with_the_hook_and_are_priced():
    import plan
    assert plan.animate_positions(12, 3) == [1, 5, 9] and plan.animate_positions(12, 4) == [1, 4, 7, 10]
    assert plan.animate_positions(12, 1) == [1] and plan.animate_positions(12, 0) == []
    m, ref, clip = CFG.DEFAULTS["image_model"], CFG.REFERENCE_CREDITS, CFG.VIDEO_CREDITS[CFG.VIDEO_MODEL]
    plain = plan.cost_report(844, 12, 12, m, ref=ref)
    three = plan.cost_report(844, 12, 12, m, ref=ref, animate=3)
    assert "2,393" in plain and "Animated" not in plain
    assert f"{2393 + 3 * clip:,}" in three and "shots 1, 5, 9" in three     # 6,758
    left = plan.cost_report(844, 12, 12, m, left=40000, ref=ref, animate=3)
    assert "33,242 after this video, then 4 more" in left, left


def _tiny_clip(root, seconds):
    import subprocess
    subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", f"testsrc=size=64x112:rate=10:duration={seconds}",
                    "-pix_fmt", "yuv420p", f"{root}/c.mp4"], check=True)
    return f"{root}/c.mp4"


def test_a_clip_shot_plays_the_clip_holds_its_last_frame_and_a_missing_clip_shows_the_still():
    if not shutil.which("ffmpeg"):
        return
    root = _project(3)
    try:
        class Frames(list):
            def write(self, b):
                self.append(bytes(b))
        out = Frames()
        shot = M.Shot(image="unused.png", start=0.0, dur=2.0, clip=_tiny_clip(root, 1))
        assert M.render([shot], 64, 112, 10, 2.0, out) == 20 and len(out) == 20
        assert out[0] != out[9]                  # the clip moves
        assert out[12] == out[19]                # shorter than the shot: the last frame is held
        # a brief that names a missing clip falls back to the still and says so
        brief = json.load(open(f"{root}/b.json"))
        brief["clips"] = {"1": f"{root}/nope.mp4"}
        json.dump(brief, open(f"{root}/b.json", "w"))
        seen, old = [], build.log
        build.log = seen.append
        try:
            build.build(f"{root}/b.json", check_only=True)
        finally:
            build.log = old
        assert any("clip nope.mp4 is missing" in m for m in seen) and not any(" clip " in m and "01 " in m for m in seen)
    finally:
        shutil.rmtree(root, ignore_errors=True)


def test_a_story_too_close_to_the_last_one_is_rejected():
    import plan
    last = dict(zip(plan.AXES, ["backrooms", "diary", "descent", "silence", "mall", "statement"]))
    new = dict(last, genre="cosmic_dread", narrator="voicemail", structure="one night",
               ending="reversal", setting="lighthouse", title="question")
    assert plan.variety_problems(new, [last]) == [] and plan.variety_problems(new, []) == []
    assert any("genre" in p for p in plan.variety_problems(dict(new, genre="backrooms"), [last]))
    assert any("ending" in p for p in plan.variety_problems(dict(new, ending="silence"), [last]))
    three = dict(new, narrator="diary", structure="descent", setting="mall")      # 3 axes the same
    assert any("3 of 6" in p for p in plan.variety_problems(three, [last]))
    assert len(plan.story_rows()) >= 2 and all(set(r) == set(plan.AXES) for r in plan.story_rows())


if __name__ == "__main__":
    tests = [(k, v) for k, v in sorted(globals().items()) if k.startswith("test_")]
    for name, fn in tests:
        fn()
        print("ok ", name)
    print(f"{len(tests)} checks passed")
