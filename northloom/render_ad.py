"""Northloom ad renderer (template of video 1 «Dir ist vergeben», approved 14 Dec 2026).

Usage: python3 northloom/render_ad.py spec.json out.mp4 [--stills 1.5,12,30]
Run from the repo root. Free: no credits, only ffmpeg/OpenCV/Pillow.

spec.json keys
  vo        main voice-over mp3 (one take, sentences in the order of `lines`)
  quiz_vo   quiz voice-over mp3 ("Und jetzt du: <Frage>? A – x. B – y. C – z. Schreib deine Antwort in die Kommentare!")
  lines     [{"text": ..., "role": hook|sub|verse|product|grace|close}] exactly the sentences spoken in `vo`
            hook  = first sentence (shown big over the Seedance intro)
            sub   = shown as subtitle over the slow candle scene
            verse = the Bible verse incl. spoken reference (shown as verse card, no subtitle)
            product / grace = subtitles over the two product cards
            close = last sentence ("Gott segne dich."), the quiz is inserted before it
  verse_display, verse_ref   verse text in «» and reference, e.g. "1. Johannes 1,9"
  img1, img2  {"path": ..., "crop": [x0,y0,x1,y1] or null, "cutout": true}  img1 = packshot, img2 = second view
            cutout (default true, owner 15 Dec 2026): the product is cut out with rembg (free, local) and set on a
            dark warm card that matches the candle background; false keeps the photo as it is (e.g. an explanation picture)
  product, price            end card, price as "CHF 12.90"
  quiz      {"q": ..., "opts": [a, b, c]}
  answer_vo, answer   optional (owner 15 Dec 2026): voice and card that reveal the PREVIOUS video's quiz before the new quiz,
            answer = {"q": previous question, "letter": "B", "a": "Rot"}; answer_vo = "Die Auflösung vom letzten Quiz: <q> [pause] Richtig ist <letter> – <a>!"
Timing comes from the voice itself (silence detection, sentences snapped to pauses).
"""
import json, os, re, subprocess, sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 1080, 1920, 30
OFF = 0.4
CREAM = (250, 246, 238); GOLD = (227, 194, 122)
F = lambda n, s: ImageFont.truetype(os.path.join(HERE, 'fonts', f'{n}.ttf'), s)
ease = lambda x: 0.5 - 0.5 * np.cos(np.pi * min(max(x, 0), 1))


# ---------------------------------------------------------------- audio timing
def dur(path):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path]))


def speech_segments(path, noise='-38dB', d=0.22):
    out = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', f'silencedetect=noise={noise}:d={d}', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', out)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', out)]
    total = dur(path)
    gaps = list(zip(st, en + [total] * (len(st) - len(en))))
    segs, t = [], 0.0
    for a, b in gaps:
        if a > t + 0.05: segs.append((t, a))
        t = b
    if total > t + 0.05: segs.append((t, total))
    return segs, gaps, total


def line_times(lines, segs, gaps):
    """start/end of every line: the N-1 sentence breaks are chosen among the pauses (in order) so that the
    speech time before each break matches the line's share of characters best (dynamic programming)."""
    w = lambda t: len(t) + 14 * t.count('…') + 4 * t.count(',') + 5 * t.count(':') + 6 * len(re.findall(r'[.!?»](?=\s)', t))
    chars = [max(w(l['text']), 1) for l in lines]
    tot = sum(chars); n = len(lines)
    speech = sum(b - a for a, b in segs)
    cand = [(a, b) for a, b in gaps if b - a >= 0.15 and a > segs[0][0] + 0.2 and b < segs[-1][1] - 0.1]
    def spoken_before(t):
        return sum(min(b, t) - a for a, b in segs if a < t)
    pos = [spoken_before(a) / speech for a, b in cand]
    target, c = [], 0
    for x in chars[:-1]:
        c += x; target.append(c / tot)
    G, K = len(cand), n - 1
    if G < K:                                  # not enough pauses: fall back to proportional cuts
        out, st = [], segs[0][0]
        for tg in target:
            e = segs[0][0] + (segs[-1][1] - segs[0][0]) * tg; out.append((st, e)); st = e
        return out + [(st, segs[-1][1])]
    INF = 1e9
    dp = [[INF] * G for _ in range(K)]; bk = [[-1] * G for _ in range(K)]
    for g in range(G): dp[0][g] = (pos[g] - target[0]) ** 2
    for k in range(1, K):
        best, bi = INF, -1
        for g in range(G):
            if g - 1 >= 0 and dp[k - 1][g - 1] < best: best, bi = dp[k - 1][g - 1], g - 1
            if bi >= 0: dp[k][g] = best + (pos[g] - target[k]) ** 2; bk[k][g] = bi
    g = min(range(G), key=lambda x: dp[K - 1][x]); picks = [g]
    for k in range(K - 1, 0, -1):
        g = bk[k][g]; picks.append(g)
    picks.reverse()
    out, st = [], segs[0][0]
    for g in picks:
        out.append((st, cand[g][0])); st = cand[g][1]
    return out + [(st, segs[-1][1])]


# ---------------------------------------------------------------- layers
def wrap(d, text, font, maxw):
    words, out, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=font) <= maxw: cur = t
        else: out.append(cur); cur = w
    out.append(cur); return out


def text_rgba(spec, shadow=14):
    L = Image.new('RGBA', (W, H), (0, 0, 0, 0)); S = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(L); ds = ImageDraw.Draw(S)
    for text, font, color, yc, maxw in spec:
        ls = wrap(d, text, font, maxw); lh = font.size * 1.22; y = yc - lh * len(ls) / 2
        for l in ls:
            w = d.textlength(l, font=font)
            ds.text(((W - w) / 2, y + 4), l, font=font, fill=210)
            d.text(((W - w) / 2, y), l, font=font, fill=color + (255,))
            y += lh
    S = S.filter(ImageFilter.GaussianBlur(shadow))
    sh = np.array(S).astype(np.float32)[..., None] / 255 * 0.85
    t = np.array(L).astype(np.float32); ta = t[..., 3:4] / 255
    rgb = t[..., :3] * ta; a = ta + sh * (1 - ta)
    ys, xs = np.nonzero(a[..., 0] > 0.004)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return (rgb[y0:y1, x0:x1], a[y0:y1, x0:x1], (y0, y1, x0, x1))


def fit_font(name, text, maxw, sizes, maxlines):
    d = ImageDraw.Draw(Image.new('L', (1, 1)))
    for s in sizes:
        f = F(name, s)
        if len(wrap(d, text, f, maxw)) <= maxlines: return f
    return F(name, sizes[-1])


def over(frame, layer, k):
    if layer is None or k <= 0.002: return frame
    rgb, a, (y0, y1, x0, x1) = layer
    reg = frame[y0:y1, x0:x1].astype(np.float32)
    frame[y0:y1, x0:x1] = (reg * (1 - a * k) + rgb * k).astype(np.uint8)
    return frame


def cutout_card(img, maxw, maxh=900):
    """product without its background (rembg) on a dark warm card with a soft candle glow."""
    from rembg import remove, new_session                      # pip install "rembg[cpu]"; model is downloaded once
    p = remove(img, session=new_session('isnet-general-use'))
    p = p.crop(p.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox() or (0, 0, *p.size))
    s = min((maxw - 140) / p.width, (maxh - 140) / p.height); p = p.resize((int(p.width * s), int(p.height * s)), Image.LANCZOS)
    w, h = maxw, min(maxh, p.height + 140)
    yy, xx = np.mgrid[0:h, 0:w]; r = np.hypot((xx - w / 2) / w, (yy - h * 0.45) / h)
    glow = np.clip(1 - r * 1.6, 0, 1)[..., None]
    bg = np.array([22, 19, 18]) * (1 - glow) + np.array([78, 56, 36]) * glow
    card = Image.fromarray(bg.astype(np.uint8)).convert('RGBA')
    card.alpha_composite(p, ((w - p.width) // 2, (h - p.height) // 2))
    return card.convert('RGB')


def make_card(img, maxw, maxh=1000, radius=34):
    w = maxw; h = int(img.height * w / img.width)
    if h > maxh: h = maxh; w = int(img.width * h / img.height)
    img = img.resize((w, h), Image.LANCZOS)
    a = np.array(img).astype(np.float32) * 0.94 + np.array([255, 200, 130]) * 0.06
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    pad = 90
    C = Image.new('RGBA', (w + 2 * pad, h + 2 * pad), (0, 0, 0, 0))
    sh = Image.new('L', C.size, 0); ImageDraw.Draw(sh).rounded_rectangle((pad, pad + 24, pad + w, pad + h + 24), radius, fill=150)
    C.paste(Image.new('RGBA', C.size, (0, 0, 0, 255)), (0, 0), sh.filter(ImageFilter.GaussianBlur(34)))
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), radius, fill=255)
    C.paste(img, (pad, pad), m)
    ImageDraw.Draw(C).rounded_rectangle((pad, pad, pad + w - 1, pad + h - 1), radius, outline=GOLD + (120,), width=3)
    return np.array(C)


def put(frame, card, cx, cy, scale, alpha):
    if alpha <= 0.002: return frame
    c = cv2.resize(card, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_LINEAR)
    h, w = c.shape[:2]; x0 = int(cx - w / 2); y0 = int(cy - h / 2)
    xa, ya, xb, yb = max(x0, 0), max(y0, 0), min(x0 + w, W), min(y0 + h, H)
    cc = c[ya - y0:yb - y0, xa - x0:xb - x0].astype(np.float32)
    al = cc[..., 3:4] / 255 * alpha
    reg = frame[ya:yb, xa:xb].astype(np.float32)
    frame[ya:yb, xa:xb] = (reg * (1 - al) + cc[..., :3] * al).astype(np.uint8)
    return frame


def pill(letter, text, y):
    L = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    x0, x1, h = 150, W - 150, 128
    d.rounded_rectangle((x0, y, x1, y + h), 64, fill=(14, 17, 26, 200), outline=GOLD + (230,), width=4)
    d.ellipse((x0 + 22, y + 20, x0 + 110, y + 108), fill=GOLD + (255,))
    f1 = F('MR600', 50); w = d.textlength(letter, font=f1)
    d.text((x0 + 66 - w / 2, y + 34), letter, font=f1, fill=(14, 17, 26, 255))
    f2 = F('CG600', 66)
    for s in (66, 58, 50, 44):
        f2 = F('CG600', s)
        if d.textlength(text, font=f2) <= x1 - x0 - 190: break
    d.text((x0 + 150, y + 64 - f2.size * 0.55), text, font=f2, fill=CREAM + (255,))
    a = np.array(L).astype(np.float32); al = a[..., 3:4] / 255
    return (a[y - 10:y + h + 10, :, :3] * al[y - 10:y + h + 10], al[y - 10:y + h + 10], (y - 10, y + h + 10, 0, W))


def chunks(text, maxc=44):
    """split a sentence into subtitle pieces of at most ~maxc characters, preferring commas/colons."""
    if len(text) <= maxc: return [text]
    parts = re.split(r'(?<=[,:;–])\s+', text)
    out, cur = [], ''
    for p in parts:
        if cur and len(cur) + 1 + len(p) > maxc: out.append(cur); cur = p
        else: cur = (cur + ' ' + p).strip()
    out.append(cur)
    res = []
    for p in out:
        while len(p) > maxc + 12:
            cut = p.rfind(' ', 0, maxc + 4); res.append(p[:cut]); p = p[cut + 1:]
        res.append(p)
    return res


# ---------------------------------------------------------------- build
def build(spec, out, stills=None):
    os.chdir(os.path.dirname(os.path.abspath(spec['_path'])) if spec.get('_path') else '.')
    lines = spec['lines']
    segs, gaps, vtot = speech_segments(spec['vo'])
    lt = line_times(lines, segs, gaps)
    ci = next(i for i, l in enumerate(lines) if l['role'] == 'close')
    cut = (lt[ci - 1][1] + lt[ci][0]) / 2
    qd = dur(spec['quiz_vo'])
    ad = dur(spec['answer_vo']) + 0.5 if spec.get('answer_vo') else 0   # previous answer + pause, before the quiz
    shift = 0.3 + ad + qd + 0.4
    A = lambda t: t + OFF if t < cut else t + OFF + shift          # audio time -> video time
    work = spec.get('_work', '/tmp/nl_render'); os.makedirs(work, exist_ok=True)
    vo_full = os.path.join(work, 'vo_full.wav')
    quiz_in = os.path.join(work, 'quiz_in.wav')
    if ad:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', spec['answer_vo'], '-i', spec['quiz_vo'], '-filter_complex',
                        '[0:a]aresample=44100,aformat=channel_layouts=mono[x];[1:a]aresample=44100,aformat=channel_layouts=mono[q];'
                        f'aevalsrc=0:d=0.5:s=44100[g];[x][g][q]concat=n=3:v=0:a=1[o]',
                        '-map', '[o]', quiz_in], check=True)
    else:
        quiz_in = spec['quiz_vo']
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', spec['vo'], '-i', quiz_in, '-filter_complex',
                    f'[0:a]aresample=44100,aformat=channel_layouts=mono,asplit[x][y];[x]atrim=0:{cut},asetpts=PTS-STARTPTS[a1];'
                    f'[y]atrim={cut},asetpts=PTS-STARTPTS[a2];[1:a]aresample=44100,aformat=channel_layouts=mono[q];'
                    'aevalsrc=0:d=0.3:s=44100[s1];aevalsrc=0:d=0.4:s=44100[s2];[a1][s1][q][s2][a2]concat=n=5:v=0:a=1[o]',
                    '-map', '[o]', vo_full], check=True)

    role_start = lambda r: next(A(lt[i][0]) for i, l in enumerate(lines) if l['role'] == r)
    hook_end = A(lt[0][1])
    A0 = cut + OFF + 0.3                                           # answer reveal starts (if any)
    Q0 = A0 + ad
    T_SLOW = 5.0
    T_VERSE = max(role_start('verse') - 0.3, 6.0)
    T_CARD1 = role_start('product') - 0.2
    prod_idx = [i for i, l in enumerate(lines) if l['role'] in ('product', 'grace')]
    T_QUIZ = A0 - 0.25
    p2 = [i for i, l in enumerate(lines) if l['role'] == 'product']
    T_CARD2 = A(lt[p2[1]][0]) - 0.2 if len(p2) > 1 else (T_CARD1 + T_QUIZ) / 2
    T_END = A(lt[ci][0]) - 0.4
    DUR = A(lt[ci][1]) + 2.2
    X = 1.0

    # Seedance clip and backgrounds
    cap = cv2.VideoCapture(os.path.join(HERE, 'assets', 'seed_v.mp4')); seed = []
    while True:
        ok, fr = cap.read()
        if not ok: break
        seed.append(cv2.cvtColor(fr, cv2.COLOR_BGR2RGB))
    NS = len(seed)

    def zoom(img, z, cy=H / 2):
        return cv2.warpAffine(img, cv2.getRotationMatrix2D((W / 2, cy), 0, z), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)

    def seed_slow(t):
        u = (t - T_SLOW) * FPS * 0.33
        u = u % 120; u = u if u <= 60 else 120 - u              # ping-pong over the last 2 s
        k = NS - 1 - u; i = int(k); fr = k - i
        f = cv2.addWeighted(seed[i], 1 - fr, seed[min(i + 1, NS - 1)], fr, 0)
        return zoom(f, 1.0 + 0.10 * ease((t - T_SLOW) / max(T_VERSE - T_SLOW + 1, 1)), cy=H * 0.42)

    small = cv2.GaussianBlur(cv2.resize(seed[-1], (W // 4, H // 4)), (0, 0), 9)
    bg_blur = cv2.convertScaleAbs(cv2.resize(small, (W, H), interpolation=cv2.INTER_CUBIC), alpha=0.55)
    navy = np.zeros((H, W, 3), np.uint8); navy[:] = (14, 17, 26)
    bg_end = cv2.addWeighted(bg_blur, 0.55, navy, 0.45, 0)
    bg_at = lambda t: zoom(bg_blur, 1.04 + 0.08 * ease((t - T_VERSE) / max(DUR - T_VERSE, 1)), cy=H * 0.45)

    def load(img):
        im = Image.open(img['path']).convert('RGB')
        if img.get('crop'): im = im.crop(tuple(img['crop']))
        return cutout_card(im, 900) if img.get('cutout', True) else im
    card1 = make_card(load(spec['img1']), 900)
    card2 = make_card(load(spec['img2']), 800)

    # text layers
    hook = lines[0]['text']
    intro = text_rgba([(hook, fit_font('CG600', hook, 880, (100, 90, 80), 3), CREAM, 520, 880)], shadow=18)
    vtxt = spec['verse_display']
    verse = text_rgba([(vtxt, fit_font('CG500i', vtxt, 900, (84, 76, 68, 60), 6), CREAM, 880, 900)], shadow=18)
    ref = text_rgba([(spec['verse_ref'], F('MR600', 46), GOLD, 1240, 900)], shadow=10)
    subs = []
    for i, l in enumerate(lines):
        if l['role'] not in ('sub', 'product', 'grace'): continue
        a, b = A(lt[i][0]), A(lt[i][1]); pieces = chunks(l['text'])
        tot = sum(len(p) for p in pieces); t = a
        for p in pieces:
            e = t + (b - a) * len(p) / tot
            subs.append((t, e, text_rgba([(p, F('MR600', 50), CREAM, 1650, 920)], shadow=12))); t = e
    q = spec['quiz']
    quiz_head = text_rgba([('QUIZ', F('MR600', 44), GOLD, 400, 900)], shadow=10)
    quiz_q = text_rgba([(q['q'], fit_font('CG600', q['q'], 880, (92, 82, 72, 64), 3), CREAM, 640, 880)], shadow=18)
    quiz_opts = [(Q0 + r * qd, pill(L, o, y)) for r, L, o, y in zip((0.395, 0.53, 0.68), 'ABC', q['opts'], (900, 1070, 1240))]
    quiz_cta = text_rgba([('Schreib deine Antwort in die Kommentare', F('MR600', 48), CREAM, 1500, 860),
                          ('Die Auflösung kommt im nächsten Video', F('MR500', 40), GOLD, 1630, 900)], shadow=12)
    if ad:
        an = spec['answer']
        ans_head = text_rgba([('AUFLÖSUNG VOM LETZTEN QUIZ', F('MR600', 44), GOLD, 400, 900)], shadow=10)
        ans_q = text_rgba([(an['q'], fit_font('CG600', an['q'], 880, (80, 72, 64, 58), 3), CREAM, 640, 880)], shadow=18)
        ans_pill = pill(an['letter'], an['a'], 980)
    prod = spec['product']
    endL = text_rgba([('Northloom', F('CG600', 150), CREAM, 760, 1000), ('Gott segne dich.', F('CG500i', 86), GOLD, 920, 1000),
                      (prod, fit_font('MR600', prod, 900, (46, 42, 38), 2), CREAM, 1210, 900), (spec['price'], F('MR600', 50), GOLD, 1310, 1000),
                      ('Link im Profil', F('MR500', 42), (200, 192, 178), 1450, 1000)], shadow=14)
    cross = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dc = ImageDraw.Draw(cross)
    dc.rounded_rectangle((W / 2 - 7, 440, W / 2 + 7, 630), 3, fill=GOLD + (255,)); dc.rounded_rectangle((W / 2 - 58, 492, W / 2 + 58, 506), 3, fill=GOLD + (255,))
    cr = np.array(Image.alpha_composite(cross.filter(ImageFilter.GaussianBlur(22)), cross)).astype(np.float32)
    cross_L = (cr[..., :3] * (cr[..., 3:4] / 255), cr[..., 3:4] / 255, (0, H, 0, W))

    def frame(t):
        if t < T_SLOW: f = seed[min(int(t * FPS), NS - 1)].copy()
        elif t < T_VERSE + X:
            f = seed_slow(t)
            if t >= T_VERSE: k = ease((t - T_VERSE) / X); f = cv2.addWeighted(f, 1 - k, bg_at(t), k, 0)
        elif t < T_END: f = bg_at(t)
        else: k = ease((t - T_END) / X); f = cv2.addWeighted(bg_at(t), 1 - k, bg_end, k, 0)
        he = min(max(hook_end + 0.4, 2.8), 4.4)
        if t < he: f = over(f, intro, min(ease((t - 0.3) / 0.6), ease((he - t) / 0.6)))
        if T_VERSE <= t < T_CARD1:
            f = over(f, verse, min(ease((t - T_VERSE - 0.3) / 0.9), ease((T_CARD1 - t) / 0.8)))
            f = over(f, ref, min(ease((t - T_VERSE - 1.2) / 0.8), ease((T_CARD1 - t) / 0.8)))
        if T_CARD1 <= t < T_CARD2 + 0.3:
            u = (t - T_CARD1) / max(T_CARD2 - T_CARD1, 1)
            k = min(ease((t - T_CARD1) / X), ease((T_CARD2 + 0.3 - t) / 0.8))
            f = put(f, card1, W / 2, 800 + 60 * (1 - ease((t - T_CARD1) / 1.2)) - 50 * ease((t - T_CARD2 + 0.5) / 0.8), 0.97 + 0.05 * u, k)
        if T_CARD2 <= t < T_QUIZ + 0.6:
            u = (t - T_CARD2) / max(T_QUIZ - T_CARD2, 1)
            k = min(ease((t - T_CARD2 - 0.1) / 0.9), ease((T_QUIZ + 0.6 - t) / 0.8))
            f = put(f, card2, W / 2, 790 + 60 * (1 - ease((t - T_CARD2) / 1.2)), 0.97 + 0.05 * u, k)
        if ad and A0 - 0.2 <= t < Q0:
            o = ease((Q0 - t) / 0.5)
            f = over(f, ans_head, min(ease((t - A0 + 0.2) / 0.6), o))
            f = over(f, ans_q, min(ease((t - A0 - 0.3) / 0.6), o))
            f = over(f, ans_pill, min(ease((t - A0 - 0.6 * (ad - 0.5)) / 0.45), o))
        if Q0 - 0.2 <= t < T_END + 0.4:
            o = ease((T_END + 0.4 - t) / 0.7)
            f = over(f, quiz_head, min(ease((t - Q0 + 0.2) / 0.6), o))
            f = over(f, quiz_q, min(ease((t - Q0 - 0.9) / 0.7), o))
            for ta, L in quiz_opts: f = over(f, L, min(ease((t - ta + 0.1) / 0.45), o))
            f = over(f, quiz_cta, min(ease((t - Q0 - 0.82 * qd) / 0.6), o))
        if t >= T_END:
            k = ease((t - T_END - 0.6) / 0.9); f = over(f, cross_L, k); f = over(f, endL, k)
        for a, b, L in subs:
            if a - 0.2 <= t < b + 0.2: f = over(f, L, min(ease((t - a + 0.2) / 0.3), ease((b + 0.2 - t) / 0.3)))
        if t < 0.4: f = cv2.convertScaleAbs(f, alpha=t / 0.4)
        if t > DUR - 0.7: f = cv2.convertScaleAbs(f, alpha=max(DUR - t, 0) / 0.7)
        return f

    info = {'duration': round(DUR, 2), 'lines': [(l['role'], round(A(a), 2), round(A(b), 2), l['text'][:40]) for l, (a, b) in zip(lines, lt)],
            'verse': round(T_VERSE, 2), 'card1': round(T_CARD1, 2), 'card2': round(T_CARD2, 2), 'answer': round(A0, 2) if ad else None, 'quiz': round(Q0, 2), 'end': round(T_END, 2)}
    print(json.dumps(info, ensure_ascii=False, indent=1))
    if stills:
        os.makedirs(out, exist_ok=True)
        for s in stills:
            cv2.imwrite(os.path.join(out, f'st_{s:05.1f}.jpg'), cv2.cvtColor(cv2.resize(frame(s), (360, 640)), cv2.COLOR_RGB2BGR))
        return info
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-i', vo_full, '-i', os.path.join(HERE, 'assets', 'amb.wav'), '-filter_complex',
                          f'[1:a]adelay={int(OFF * 1000)}:all=1[v];[2:a]volume=0.35,afade=t=out:st=4.0:d=1.2[am];[v][am]amix=inputs=2:duration=longest:normalize=0,apad[a]',
                          '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p',
                          '-c:a', 'aac', '-b:a', '192k', '-t', str(DUR), '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    for n in range(int(DUR * FPS)):
        p.stdin.write(frame(n / FPS).tobytes())
    p.stdin.close(); p.wait()
    return info


if __name__ == '__main__':
    spec = json.load(open(sys.argv[1])); spec['_path'] = sys.argv[1]
    out = os.path.abspath(sys.argv[2])
    stills = [float(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 and sys.argv[3] == '--stills' else None
    build(spec, out, stills)
    if not stills: print('done', out)
