"""YouTube thumbnail (1280x720) for a long episode: the episode drawing with a cream fade on the left and the TITLE big
and readable (owner 21 Dec 2026: the title must be visible). Look as J1F02/thumb.jpg.
Usage: python3 make_thumb.py <scene image> <out.jpg> "Folge 3" "<title>" "<sub line>" [mirror]
  mirror = flip the drawing so its subject is on the right (text sits on the left)."""
import os, sys
from PIL import Image, ImageDraw, ImageFont
img, out, label, title, sub = sys.argv[1:6]
mirror = 'mirror' in sys.argv[6:]
serie = next((x[8:] for x in sys.argv[6:] if x.startswith('--serie=')), 'DIE GESCHICHTE VON JESUS')
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fonts') + '/'
W, H = 1280, 720
bg = Image.open(img).convert('RGB').resize((W, H), Image.LANCZOS)
if mirror: bg = bg.transpose(Image.FLIP_LEFT_RIGHT)
# cream fade from the left so the text is readable on any drawing
fade = Image.new('L', (W, H), 0); px = fade.load()
for x in range(W):
    a = 235 if x < 380 else int(235 * max(0, 1 - (x - 380) / 560))
    for y in range(H): px[x, y] = a
bg.paste(Image.new('RGB', (W, H), (247, 240, 228)), (0, 0), fade)
d = ImageDraw.Draw(bg)
GOLD, DARK = (150, 110, 40), (32, 28, 26)
X, MAXW = 60, 720
def wrap(text, font):
    lines, cur = [], ''
    for w in text.split():
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=font) <= MAXW or not cur: cur = t
        else: lines.append(cur); cur = w
    return lines + [cur]
size = 104
while True:
    ft = ImageFont.truetype(F + 'CG600.ttf', size); lines = wrap(title, ft)
    if (len(lines) <= 3 and max(d.textlength(l, font=ft) for l in lines) <= MAXW) or size <= 60: break
    size -= 4
lh = int(size * 1.08)
y0 = 250 - (len(lines) - 2) * lh // 2 if len(lines) > 2 else 250
d.text((X, y0 - 100), label, font=ImageFont.truetype(F + 'CG500i.ttf', 56), fill=GOLD)
for i, l in enumerate(lines): d.text((X, y0 + i * lh - 12), l, font=ft, fill=DARK)
d.text((X, y0 + len(lines) * lh + 14), sub, font=ImageFont.truetype(F + 'CG500i.ttf', 38), fill=(60, 55, 60))
d.text((X, 650), serie, font=ImageFont.truetype(F + 'MR600.ttf', 26), fill=GOLD)
bg.save(out, quality=92)
print('ok', out, size, len(lines))
