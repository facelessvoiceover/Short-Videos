#!/usr/bin/env python3
"""Free end-to-end check of the whole pipeline: made-up stills and a made-up
voice go in, one MP4 comes out. Spends no credits.

    python3 smoke_test.py [seconds=20] [visual_style=cinematic_35mm] [code_dir]

Prints time, CPU, memory, file size and loudness. KEEP=1 keeps the temp folder.
Env: QUALITY=high|balanced|light and PLATFORM=name (default: the project's), STILLS=n shows
n stills across the 8 shots (default 8; fewer = the reused-still path).
"""
import glob
import itertools
import json
import os
import re
import resource
import shutil
import subprocess
import sys
import tempfile
import time
import wave

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SENTENCES = ["The corridor was empty and the lights hummed.",
             "Then I heard a door open behind me.",
             "[whispering] Nobody was there.",
             "I counted the doors twice.",
             "There was one more than before."]


def make_inputs(root, seconds, stills=8):
    d = os.path.join(root, "assets", "smoke")
    os.makedirs(d)
    os.makedirs(os.path.join(root, "briefs"))
    rng = np.random.default_rng(1)
    for i in range(stills):                     # 1536x2736 = a 9:16 "2K" still
        field = Image.fromarray((rng.random((17, 9, 3)) * 255).astype(np.uint8))
        arr = np.asarray(field.resize((1536, 2736), Image.BICUBIC), np.float32)
        arr = arr * 0.45 + rng.normal(0, 6, arr.shape)
        Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(f"{d}/shot{i + 1:02d}.png")

    words, t, sents = [], 0.3, itertools.cycle(SENTENCES)
    while t < seconds - 3:
        for w in next(sents).split():
            words.append({"text": w, "start": round(t, 3), "end": round(t + 0.3, 3), "type": "word"})
            t += 0.35
        t += 0.7
    words += [{"text": " ", "type": "spacing"},
              {"text": "(footsteps)", "type": "audio_event", "start": 1.0, "end": 1.5}]
    json.dump({"words": words}, open(f"{d}/words.json", "w"))

    sr = 44100
    pcm = np.zeros(int(t * sr), np.float32)
    for w in words[:-2]:
        i0, n = int(w["start"] * sr), int(0.3 * sr)
        x = np.arange(n) / sr
        voice = np.sin(2 * np.pi * (110 + 30 * rng.random()) * x) + 0.4 * rng.standard_normal(n)
        pcm[i0:i0 + n] += np.hanning(n) * voice * 0.25
    with wave.open(f"{d}/vo.wav", "wb") as f:
        f.setnchannels(1), f.setsampwidth(2), f.setframerate(sr)
        f.writeframes((np.clip(pcm, -1, 1) * 32767).astype("<i2").tobytes())
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{d}/vo.wav", "-b:a", "128k",
                    f"{d}/vo.mp3"], check=True)
    return t


def main():
    seconds = float(sys.argv[1]) if len(sys.argv) > 1 else 20
    style = sys.argv[2] if len(sys.argv) > 2 else "cinematic_35mm"
    code = sys.argv[3] if len(sys.argv) > 3 else HERE
    root = tempfile.mkdtemp(prefix="shortfactory_smoke_")
    try:
        for f in glob.glob(os.path.join(code, "*.py")):
            if not os.path.basename(f).startswith(("smoke_test", "test_")):
                shutil.copy(f, root)
        stills = int(os.environ.get("STILLS", 8))
        vo_len = make_inputs(root, seconds, stills)
        crit = {"visual_style": style}
        for key in ("quality", "platform"):
            if os.environ.get(key.upper()):
                crit[key] = os.environ[key.upper()]
        json.dump({"id": "smoke", "criteria": crit,
                   "vo_file": "assets/smoke/vo.mp3", "words_file": "assets/smoke/words.json",
                   "images": [f"assets/smoke/shot{i % stills + 1:02d}.png" for i in range(8)],
                   "hook_words": 12, "tail_sec": 1.8},
                  open(os.path.join(root, "briefs", "smoke.json"), "w"))

        t0 = time.time()
        r = subprocess.run([sys.executable, "build.py", "briefs/smoke.json"], cwd=root,
                           capture_output=True, text=True)
        wall = time.time() - t0
        assert r.returncode == 0, "build failed:\n" + (r.stdout + r.stderr)[-3000:]
        ru = resource.getrusage(resource.RUSAGE_CHILDREN)
        out = os.path.join(root, "out", "smoke.mp4")

        info = json.loads(subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration,size:stream=codec_name,width,height",
             "-of", "json", out], capture_output=True, text=True, check=True).stdout)
        dur = float(info["format"]["duration"])
        assert abs(dur - (vo_len + 1.8)) < 0.4, f"length {dur:.2f}s, expected {vo_len + 1.8:.2f}s"
        assert (info["streams"][0]["width"], info["streams"][0]["height"]) == (1080, 1920)

        e = subprocess.run(["ffmpeg", "-nostats", "-i", out, "-af", "ebur128=peak=true", "-f", "null", "-"],
                           capture_output=True, text=True).stderr
        lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1])
        peak = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", e)[-1])
        print(f"OK  style={style}  video={dur:.1f}s  render={wall:.0f}s  cpu={ru.ru_utime + ru.ru_stime:.0f}s  "
              f"peak_mem={ru.ru_maxrss / 1024:.0f}MB  size={int(info['format']['size']) / 1e6:.1f}MB  "
              f"loudness={lufs:.1f}LUFS  true_peak={peak:.1f}dBFS")
    finally:
        if os.environ.get("KEEP"):
            print("kept:", root)
        else:
            shutil.rmtree(root, ignore_errors=True)


if __name__ == "__main__":
    main()
