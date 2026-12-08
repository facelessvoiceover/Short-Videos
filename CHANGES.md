> **Later on 8 Dec 2026:** FLUX is no longer used. Every shot is Seedream 5.5 (README
> settled decision 2), so the FLUX opener below is history. The credit table below is
> the old FLUX-based one; `python3 plan.py cost` has the current prices.

# What changed on 8 Dec 2026

Goal: spend as few credits as possible for the best quality, fix every problem
found, and change nothing you cannot undo. Every change is its own small commit.
**Credits spent while doing all this: 0** (31,281 of 40,000 used before and after;
8,719 left, resets 2 Jan 2027).

## Numbers (made-up 20 s test video, same 2-core machine, free to repeat)

Run it yourself any time: `python3 smoke_test.py 20 cinematic_35mm`.

| Look | | Before | After, same quality ("high") | After, new default ("balanced") |
|---|---|---|---|---|
| cinematic_35mm | render time | 70 s | **51 s (-27%)** | 49 s |
| | CPU time | 133 s | 98 s | 93 s |
| | peak memory | 788 MB | 664 MB | 624 MB |
| | file size | 23.8 MB | 23.8 MB | **16.0 MB (-33%)** |
| restrained | render time | 57 s | **49 s (-14%)** | 47 s |
| | file size | 18.5 MB | 19.0 MB | **13.7 MB (-26%)** |

- Loudness is the same before and after: -14.1 LUFS, true peak -2.0 dBFS. That
  matches the -14 / -1.5 the README promises.
- A 150 s video now builds without freezing (render 350 s, 116 MB). The old
  code freezes after about 5.6 minutes of rendering (measured: ffmpeg writes
  ~194 bytes/s of progress into a 64 KB pipe nobody reads).
- Encoder test on a grainy 5 s clip, quality measured against a lossless copy:
  `medium` 8.4 fps, SSIM 0.8479; `faster` 12.8 fps, SSIM 0.8526, same file size.
  On the quiet `restrained` look: 11.8 -> 15.0 fps, SSIM 0.9594 -> 0.9605.
- Voice smoothing: 3.3 s -> 0.008 s for a 70 s track.
- Code: 1,518 -> 1,500 lines in the toolkit, with more features. Tests: 0 -> 8
  fast checks plus one end-to-end test (270 lines).

### Credits per video (8 shots, 900-character script, from the README price table)

| Setup | Credits | Videos with the 8,719 left |
|---|---|---|
| Default: FLUX opener + 7 Seedream stills | 3,865 | 2 |
| `--stills 6` (2 shots re-use a still) | 3,441 (-424) | 2 |
| `--opener-model seedream-5-lite` | 2,623 (-1,242) | 3 |
| both | 2,199 (-1,666) | 3 |

Nothing here changes your defaults: the FLUX opening still stays (README
settled decision 2). These are options. `python3 plan.py cost` prints them for
your real script before you spend anything.

## Fixed (the 10 audit findings)

| # | Problem | Fix | Commit |
|---|---|---|---|
| 1 | Long renders froze forever | ffmpeg messages go to `work/ffmpeg.log`, not a pipe | 80e5818 |
| 2 | Missing caption font gave the wrong look, silently | build stops with a clear message | 59faaa5 |
| 3 | No check against the platform length limit | build stops if over `max_sec` | 59faaa5 |
| 4 | No `.gitignore`; a 90 s render (~112 MB) would break a push | added; small files (`words.json`, `briefs/`) stay tracked | d04fade, 99e2629 |
| 5 | Menu said "balanced" is default, code used "high" | default is now balanced | 4b2d1da |
| 6 | No tests | `test_pipeline.py` (8 checks), `smoke_test.py` | 59faaa5, 87f1211 |
| 7 | Dead download scripts with expired links | removed (143 lines) | b7551b4 |
| 8 | Six config keys nothing reads | removed, meaning kept as comments | 8a1c0d5 |
| 9 | Unused helpers (ease_out, linear, hold, max_zoom ...) | removed | d7b5b73 |
| 10 | Slow voice smoothing | running sum, same result, tested | b33cf54 |

## Found and fixed while working

- **Black corner sliver:** with `rapid` pacing the camera move `rise` ended with
  a black strip in a corner (the camera left the picture by a pixel). Proven on
  the old code, fixed in `motion.py`, guarded by a test over every move.
- **Repeated framing (my own bug, caught by the ponytail-review check):** with 3
  stills for 8 shots one still got the same re-framing twice. Fixed and tested.

## Improved

- x264 preset `medium` -> `faster`: faster, same size, equal or better quality.
- `python3 plan.py cost` (new): credits for a video, ways to spend less, how
  many videos your remaining credits give. Prices live in `config.py`
  (`IMAGE_CREDITS`); they come from the README table of 3 Dec.
- `--stills N` (new, optional): pay for N stills, show some twice. The second
  showing is tighter (1.25x) and off-centre with a different move.
- `python3 build.py briefs/<id>.json --check` (new): tests inputs in seconds,
  renders nothing. It also warns about stills made at the wrong size
  (README gotcha 3) before a 5-minute render is wasted.
- `plan.py brief` now prints the credit estimate, and its default image model
  matches the settled decision (opener FLUX, rest Seedream).

## Not done, and why

- **No real video was built.** That needs stills and a voice, which cost credits.
  Everything was proven on made-up inputs. How the re-framed shots look on real
  FLUX/Seedream stills is not judged yet.
- **Settled decisions untouched:** FLUX opener, Seedream for the rest, `eleven_v4`
  voice. The FLUX opener is the biggest remaining saving (1,242 credits).
- **Krea 3 / Gemini Flash not tested:** they are priced (604 / 612 credits) but
  never judged for looks. A test costs real credits, so it needs your yes.
- **Cheaper voice models not checked.** The voice is about 24% of a video's cost.
- **1K stills plus local upscaling not built.** It needs a good upscaler
  (for example Real-ESRGAN, which needs a GPU or a lot of CPU time).
- **Paid stills are not backed up by git** (`assets/*.png` and `*.mp3` are
  ignored because they are large). They can be re-downloaded from the
  ElevenLabs flows for free; keep your finished MP4s somewhere safe.

## Could not fix, and how to fix it yourself

1. **Branch `add-ponytail` is still on GitHub.** Deleting branches is blocked
   from here (error 403). On GitHub: repo -> Branches -> trash icon next to
   `add-ponytail` (and `optimize-shortfactory` once you are happy).
2. **The rewind tag `pre-optimize` exists only inside Claude's workspace.**
   Pushing tags is blocked. The old state is simply commit `50b8477`.
3. **Real-world check of the ponytail plugin prompt:** it is in
   `.claude/settings.json`; open the repo in Claude Code and accept the prompt.

## How to rewind (nothing is lost, history is kept)

- Undo everything: in Claude Code say "revert Short-Videos back to commit
  50b8477", or run `git revert --no-edit 50b8477..main` (adds new commits that
  undo the old ones).
- Undo one item: `git revert <commit>` using the commit in the tables above.
  For example, bring the old download scripts back with `git revert b7551b4`.
- Look at the old version only: `git checkout 50b8477` (then `git checkout main`).
