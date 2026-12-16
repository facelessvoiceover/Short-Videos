"""Instagram feed post (carousel) for a long episode: post.mp4 (1080x1350 clip) + post_card.jpg (1080x1350).
Usage: python3 make_post.py <episode folder> <start_s> <dur_s> "<series>" "<title>" "<ref>"
Takes the clip from <folder>/<id>.mp4 (the 1280x720 episode). Instagram API posts every single video as a Reel;
a carousel (video + card) is a normal feed post ("Beitrag")."""
import sys, subprocess, glob, os
from PIL import Image, ImageDraw, ImageFont
d, st, du, series, title, ref = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4], sys.argv[5], sys.argv[6]
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fonts') + '/'
mp4 = [p for p in glob.glob(d + '/*.mp4') if os.path.basename(p) not in ('teaser.mp4', 'post.mp4')][0]
W, H, P = 1080, 1350, (245, 236, 221)
def txt(dr, t, f, y, col):
    w = dr.textlength(t, font=f); dr.text(((W - w) / 2, y), t, font=f, fill=col)
def fit(dr, t, path, size, maxw=1000):  # shrink long titles so they fit the 1080 px width
    while size > 40 and dr.textlength(t, font=ImageFont.truetype(path, size)) > maxw: size -= 4
    return ImageFont.truetype(path, size)
bg = Image.new('RGB', (W, H), P); dr = ImageDraw.Draw(bg)
txt(dr, series, ImageFont.truetype(F + 'CG500i.ttf', 50), 140, (150, 110, 40))
txt(dr, title, fit(dr, title, F + 'CG600.ttf', 96), 210, (40, 34, 30))
txt(dr, ref, ImageFont.truetype(F + 'CG500i.ttf', 44), 330, (60, 55, 60))
txt(dr, 'Ganze Folge auf YouTube', ImageFont.truetype(F + 'CG500i.ttf', 46), 1060, (40, 34, 30))
txt(dr, '@northloom-ch', ImageFont.truetype(F + 'MR600.ttf', 40), 1125, (150, 110, 40))
bg.save(d + '/post_bg.png')
y = 420  # 1080x608 clip area 420..1028
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(st), '-t', str(du), '-i', mp4, '-loop', '1', '-i', d + '/post_bg.png',
    '-filter_complex', f'[0:v]scale=1080:-2[v];[1:v][v]overlay=0:{y}:shortest=1,format=yuv420p',
    '-map', '0:a', '-c:v', 'libx264', '-crf', '22', '-preset', 'veryfast', '-c:a', 'aac', '-b:a', '128k', '-t', str(du),
    '-movflags', '+faststart', d + '/post.mp4'], check=True)
# card: frame from the clip end + call to action
fr = d + '/_f.jpg'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(st + du - 8.5), '-i', mp4, '-frames:v', '1', fr], check=True)
card = Image.new('RGB', (W, H), P); dr = ImageDraw.Draw(card)
im = Image.open(fr).convert('RGB').resize((1080, 608)); card.paste(im, (0, 300))
txt(dr, title, fit(dr, title, F + 'CG600.ttf', 88), 110, (40, 34, 30))
txt(dr, 'Ganze Folge jetzt auf YouTube', ImageFont.truetype(F + 'CG500i.ttf', 54), 980, (40, 34, 30))
txt(dr, 'YouTube: @northloom-ch  ·  Link im Profil', ImageFont.truetype(F + 'MR600.ttf', 36), 1070, (150, 110, 40))
txt(dr, 'Jeden Mittwoch, Samstag und Sonntag eine neue Folge', ImageFont.truetype(F + 'CG500i.ttf', 40), 1150, (60, 55, 60))
card.save(d + '/post_card.jpg', quality=92)
os.remove(fr); os.remove(d + '/post_bg.png')
print('ok', d + '/post.mp4', d + '/post_card.jpg')
