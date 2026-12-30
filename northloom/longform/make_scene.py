"""Join the voice parts of ONE scene (narrator + Bible-verse voice) and build timed subtitles (owner interview 21 Dec 2026).

Usage:  python3 make_scene.py <out_base> <part1.mp3>:<part1.status.json> [<part2.mp3>:<part2.status.json> ...]

  <partN.status.json> = the result file of creative_get_flow_run_status for that speech generation
                        (it carries the word timings in media[0].words, free of charge).
Writes  <out_base>.mp3        all parts in the given order, GAP seconds of silence between them
        <out_base>.subs.json  [[start, end, "text"], ...] in seconds from the start of the scene audio

        <out_base>.woerter.json  [[["word", start, end], ...] per part]: verses to read along (vers.py)

episode.json then gets  "audio": "<out_base>.mp3", "subs": "<out_base>.subs.json"  for that scene (renderer: episode2.py).
Direction tags such as [slowly, reverent] or [pause] are not shown in the subtitles."""
import json, subprocess, sys

GAP = 0.35          # silence between two voice parts (s)
MAXCH = 70          # max characters per subtitle cue (renderer wraps to 2 lines)
ENDS = ('.', '!', '?', ':', ';', '»', '«', '”')


def dur(f):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))


def read_words(status):
    d = json.load(open(status))
    for m in d.get('media', []):
        if m.get('words'):
            return [w for w in m['words'] if w.get('type', 'word') == 'word']
    raise SystemExit(f'no word timings in {status}')


def strip_tags(words):
    out, intag = [], False
    for w in words:
        t = w['text']
        if intag:
            intag = not t.endswith(']'); continue
        if t.startswith('['):
            intag = not t.endswith(']'); continue
        out.append((t, w['start'], w['end']))
    return out


def txt(u): return ' '.join(x[0] for x in u)


def split_unit(u):
    """Cut a long sentence near its middle, preferably after a comma or semicolon."""
    if len(txt(u)) <= MAXCH: return [u]
    total, pos, best = len(txt(u)), 0, None
    for i, x in enumerate(u[:-1]):
        pos += len(x[0]) + 1
        score = abs(pos - total / 2) - (12 if x[0].endswith((',', ';')) else 0)
        if best is None or score < best[0]: best = (score, i + 1)
    return split_unit(u[:best[1]]) + split_unit(u[best[1]:])


def cues(words):
    units, cur = [], []
    for w in words:
        if cur and w[1] - cur[-1][2] > 0.9: units.append(cur); cur = []
        cur.append(w)
        if w[0].endswith(ENDS): units.append(cur); cur = []
    if cur: units.append(cur)
    parts = [p for u in units for p in split_unit(u)]
    merged = []
    for p in parts:                                   # join short neighbours into one cue
        if merged and len(txt(merged[-1])) + 1 + len(txt(p)) <= MAXCH and p[0][1] - merged[-1][-1][2] <= 0.9: merged[-1] = merged[-1] + p
        else: merged.append(p)
    out = []
    for i, c in enumerate(merged):
        st, e = c[0][1], c[-1][2] + 0.25
        if i + 1 < len(merged): e = min(e, merged[i + 1][0][1])
        out.append([round(st, 2), round(max(e, st + 0.8), 2), txt(c)])
    return out


def main():
    if len(sys.argv) < 3: raise SystemExit(__doc__)
    base, parts = sys.argv[1], [p.rsplit(':', 1) for p in sys.argv[2:]]
    words, off, ins = [], 0.0, []
    for mp3, st in parts:
        d = dur(mp3); ins += ['-i', mp3]
        words.append([(t, round(a + off, 3), round(b + off, 3)) for t, a, b in strip_tags(read_words(st))])
        off += d + GAP
    n = len(parts)
    fc = ''.join(f'[{i}:a]aresample=48000,apad=pad_dur={GAP}[a{i}];' for i in range(n)) + ''.join(f'[a{i}]' for i in range(n)) + f'concat=n={n}:v=0:a=1[o]'
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', fc, '-map', '[o]', '-ac', '1', '-c:a', 'libmp3lame', '-q:a', '2', base + '.mp3'])
    subs = [c for w in words if w for c in cues(w)]                      # per part: a subtitle never mixes narrator and verse
    for x, y in zip(subs, subs[1:]): x[1] = min(x[1], y[0])
    json.dump(subs, open(base + '.subs.json', 'w'), ensure_ascii=False)
    json.dump(words, open(base + '.woerter.json', 'w'), ensure_ascii=False)
    print(f'{base}.mp3 {dur(base + ".mp3"):.2f}s, {len(subs)} Untertitel-Cues')


if __name__ == '__main__':
    main()
