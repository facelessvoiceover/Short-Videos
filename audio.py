"""
ShortFactory — sound design, generated procedurally.

A horror short needs a bed under the voice or it sounds like a memo. Buying
generated music per video costs credits every time, so the default bed is
synthesised here for free: sub drone, a dissonant music pad that tightens, air,
heartbeat, beat stingers and a riser into the final line. Swap in ElevenLabs music later with --music if you
want a scored one.

Everything is FFT-filtered rather than looped IIR so it stays vectorised and
fast on a 2-core box.
"""
from __future__ import annotations

import numpy as np

SR = 48000


# ---------------------------------------------------------------------------
# helpers
# ---------------------------------------------------------------------------
def _fft_filter(x: np.ndarray, lo: float | None, hi: float | None,
                slope: float = 2.0) -> np.ndarray:
    """Zero-phase band filter with a smooth rolloff."""
    n = len(x)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1.0 / SR)
    g = np.ones_like(f)
    if hi:
        g *= 1.0 / (1.0 + (f / hi) ** (2 * slope))
    if lo:
        with np.errstate(divide="ignore", invalid="ignore"):
            g *= 1.0 / (1.0 + (lo / np.maximum(f, 1e-9)) ** (2 * slope))
    return np.fft.irfft(X * g, n=n)


def _env_rms(x: np.ndarray, win_s: float = 0.035) -> np.ndarray:
    """Fast rolling RMS via cumulative sums."""
    w = max(1, int(win_s * SR))
    p = np.concatenate(([0.0], np.cumsum(x.astype(np.float64) ** 2)))
    idx = np.arange(len(x))
    a = np.maximum(0, idx - w // 2)
    b = np.minimum(len(x), idx + w // 2)
    return np.sqrt((p[b] - p[a]) / np.maximum(1, b - a))


def _smooth(x: np.ndarray, win_s: float) -> np.ndarray:
    """Moving average; same result as np.convolve(x, ones(w) / w, "same"), but
    a running sum: 3.3 s -> 0.01 s for a 70 s track."""
    w = max(1, int(win_s * SR))
    c = np.concatenate(([0.0], np.cumsum(x, dtype=np.float64)))
    i = np.arange(len(x))
    lo = np.maximum(0, i - w // 2)
    hi = np.minimum(len(x), i + (w - 1) // 2 + 1)
    return (c[hi] - c[lo]) / w


def _norm(x: np.ndarray, peak: float = 0.9) -> np.ndarray:
    m = float(np.max(np.abs(x))) or 1.0
    return x * (peak / m)


# ---------------------------------------------------------------------------
# layers
# ---------------------------------------------------------------------------
def drone(dur: float, intensity: float, rng: np.random.Generator) -> np.ndarray:
    t = np.arange(int(dur * SR)) / SR
    out = np.zeros_like(t)
    # detuned low partials — the detune is what makes it feel unstable
    for f, a in ((36.7, 1.00), (55.0, 0.70), (55.31, 0.55), (73.4, 0.34),
                 (110.0, 0.20), (164.8, 0.08)):
        lfo = 1.0 + 0.22 * np.sin(2 * np.pi * (0.031 + f * 1e-4) * t + f)
        out += a * lfo * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28))
    # slow swell so it breathes across the whole piece
    swell = 0.55 + 0.45 * np.sin(2 * np.pi * t / max(dur, 1e-6) * 1.5 - 1.2)
    out = _fft_filter(out, None, 420.0) * swell
    return _norm(out) * intensity


def pad(dur: float, intensity: float, rng: np.random.Generator) -> np.ndarray:
    """Creepy music: a dissonant string-like pad (root, minor second, tritone, and a high
    voice a minor ninth above the root that creeps up a quarter tone). It tightens over
    the piece: louder, brighter, faster tremolo, so tension builds and never resolves."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    k = t / max(dur, 1e-6)                                   # 0 -> 1 across the piece
    trem = 1.0 - 0.3 * (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(2.5 + 4.5 * k) / SR))
    out = np.zeros(n)
    for i, (f, a, creep) in enumerate(((146.83, 1.0, 0.0), (155.56, 0.75, 0.0),
                                       (207.65, 0.6, 0.0), (554.37, 0.3, 0.0293))):
        ph = 2 * np.pi * np.cumsum(f * (1 + creep * k)) / SR + rng.uniform(0, 6.28)
        swell = 0.6 + 0.4 * np.sin(2 * np.pi * (0.05 + 0.017 * i) * t + rng.uniform(0, 6.28))
        voice = (np.sin(ph) + np.sin(1.006 * ph)              # detuned pair: slow beating
                 + (0.2 + 0.5 * k) * np.sin(2 * ph) + 0.45 * k * np.sin(3 * ph))
        out += a * swell * voice
    out = _fft_filter(out * trem, 90.0, 3000.0)
    return _norm(out) * intensity * (0.4 + 0.6 * k)


def air(dur: float, intensity: float, rng: np.random.Generator) -> np.ndarray:
    n = int(dur * SR)
    x = rng.standard_normal(n)
    x = _fft_filter(x, 180.0, 5200.0)
    # slow wavering so it reads as a room, not as hiss
    t = np.arange(n) / SR
    x *= 0.7 + 0.3 * np.sin(2 * np.pi * 0.07 * t) * np.sin(2 * np.pi * 0.019 * t)
    return _norm(x) * intensity * 0.5


def heartbeat(dur: float, intensity: float) -> np.ndarray:
    """Two-thump pulse that accelerates from ~52 to ~104 bpm."""
    n = int(dur * SR)
    out = np.zeros(n)
    if intensity <= 0:
        return out
    t_pos = 0.0
    while t_pos < dur:
        frac = t_pos / max(dur, 1e-6)
        bpm = 52.0 + 52.0 * (frac ** 1.7)
        period = 60.0 / bpm
        for off, amp in ((0.0, 1.0), (0.26, 0.62)):
            i0 = int((t_pos + off) * SR)
            if i0 >= n:
                continue
            ln = min(int(0.32 * SR), n - i0)
            lt = np.arange(ln) / SR
            thump = np.sin(2 * np.pi * (46.0 - 16.0 * lt / 0.32) * lt) \
                * np.exp(-lt * 13.0) * amp
            out[i0:i0 + ln] += thump
        t_pos += period
    return _norm(_fft_filter(out, None, 260.0)) * intensity * 0.8


def stingers(dur: float, marks: list[float], rng: np.random.Generator) -> np.ndarray:
    """A low metallic impact on each picture cut — glues sound to picture."""
    n = int(dur * SR)
    out = np.zeros(n)
    for m in marks:
        i0 = int(m * SR)
        if i0 <= 0 or i0 >= n:
            continue
        ln = min(int(1.6 * SR), n - i0)
        lt = np.arange(ln) / SR
        body = rng.standard_normal(ln) * np.exp(-lt * 7.0)
        body = _fft_filter(body, 60.0, 1800.0)
        thump = np.sin(2 * np.pi * (58 - 26 * lt) * lt) * np.exp(-lt * 5.0)
        out[i0:i0 + ln] += 0.55 * body + 0.9 * thump
    return _norm(out) * 0.45 if np.any(out) else out


def riser(dur: float, at: float, length: float, rng: np.random.Generator) -> np.ndarray:
    """Noise + pitch sweep into the final beat."""
    n = int(dur * SR)
    out = np.zeros(n)
    i0 = max(0, int(at * SR))
    ln = min(int(length * SR), n - i0)
    if ln <= 0:
        return out
    lt = np.arange(ln) / SR
    k = (lt / max(length, 1e-6))
    noise = rng.standard_normal(ln)
    # sweep the band upward
    sweep = _fft_filter(noise, 200.0, 900.0) * (k ** 2.2)
    sweep += _fft_filter(noise, 1200.0, 7000.0) * (k ** 4.0) * 0.6
    tone = np.sin(2 * np.pi * np.cumsum(90 + 320 * k ** 2) / SR) * (k ** 3) * 0.5
    seg = _norm(sweep + tone) * 0.5
    # drop to near-silence right at the hit
    tail = int(0.18 * SR)
    if ln > tail:
        seg[-tail:] *= np.linspace(1.0, 0.05, tail)
    out[i0:i0 + ln] += seg
    return out


# ---------------------------------------------------------------------------
# master
# ---------------------------------------------------------------------------
def build_bed(dur: float, bed: dict, cut_marks: list[float],
              final_beat: float | None, seed: int = 7) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    mix = np.zeros(n)
    if bed.get("drone"):
        mix += drone(dur, bed["drone"], rng) * 0.55
    if bed.get("music"):
        mix += pad(dur, bed["music"], rng) * 0.60
    if bed.get("hiss"):
        mix += air(dur, bed["hiss"], rng) * 0.40
    if bed.get("pulse"):
        mix += heartbeat(dur, bed["pulse"]) * 0.45
    if bed.get("stingers") and cut_marks:
        mix += stingers(dur, cut_marks, rng) * 0.85
    if bed.get("riser") and final_beat is not None:
        mix += riser(dur, max(0.0, final_beat - 4.5), 4.5, rng) * 0.8
    if not np.any(mix):
        return np.zeros((n, 2), dtype=np.float32)
    mix = _norm(mix, 0.85)
    # widen: tiny delay + inverted-noise decorrelation on the right
    d = int(0.011 * SR)
    r = np.concatenate((np.zeros(d), mix[:-d])) if d < n else mix
    return np.stack([mix, r * 0.96], axis=1).astype(np.float32)


def duck_and_mix(vo: np.ndarray, bed: np.ndarray,
                 bed_db: float = -4.0, duck_db: float = -8.0) -> np.ndarray:
    """Mix the music under the narration: heard in the pauses, clearly under every word.

    Levels are relative to the voice, not to full scale, so a louder or quieter voiceover
    take cannot drown the speaker or bury the music. bed_db is the level of the whole bed
    against the narrator's speaking level (both RMS); duck_db is how much further the bed
    drops while he speaks. Measured with speech-like test audio (test_pipeline.py checks
    it): the music sits ~18 dB under the voice during speech and ~11 dB under it in pauses.
    """
    n = min(len(vo), len(bed))
    vo, bed = vo[:n], bed[:n]
    mono_vo = vo.mean(axis=1) if vo.ndim > 1 else vo
    env = _env_rms(mono_vo, 0.040)
    env = _smooth(env, 0.18)     # long enough that the music does not pump between words
    e = float(np.percentile(env, 97)) or 1.0
    k = np.clip(env / (0.35 * e), 0.0, 1.0)[:, None]    # full duck once he speaks at 35% of his peak
    speaking = env > 0.25 * e
    voice_rms = float(np.sqrt((mono_vo[speaking] ** 2).mean())) if speaking.any() else 0.0
    bed_rms = float(np.sqrt((bed ** 2).mean())) or 1.0

    bed_gain = (voice_rms or 0.1) / bed_rms * 10 ** (bed_db / 20.0)
    duck = 10 ** (duck_db / 20.0)
    g = bed_gain * (duck + (1.0 - duck) * (1.0 - k))

    if vo.ndim == 1:
        vo = np.stack([vo, vo], axis=1)
    out = vo + bed * g
    peak = float(np.max(np.abs(out))) or 1.0
    if peak > 0.98:
        out *= 0.98 / peak
    return out.astype(np.float32)
