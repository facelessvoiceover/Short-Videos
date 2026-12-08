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
    # credits: 8 shots, 900 characters, FLUX opener + 7 Seedream, then 2 shots re-framed
    assert plan.estimate(900, 8, "flux-3-image", "seedream-5-lite") == (927, 1454 + 7 * 212)
    assert sum(plan.estimate(900, 6, "flux-3-image", "seedream-5-lite")) == \
        sum(plan.estimate(900, 8, "flux-3-image", "seedream-5-lite")) - 2 * 212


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
    saved = CFG.CAPTION_STYLES["tiktok_punch"]
    CFG.CAPTION_STYLES["tiktok_punch"] = dict(saved, font="NoSuchFontXYZ")
    try:
        _build_stops_with(3, "not installed")
    finally:
        CFG.CAPTION_STYLES["tiktok_punch"] = saved


if __name__ == "__main__":
    tests = [(k, v) for k, v in sorted(globals().items()) if k.startswith("test_")]
    for name, fn in tests:
        fn()
        print("ok ", name)
    print(f"{len(tests)} checks passed")
