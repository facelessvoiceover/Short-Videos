"""Bildergalerie im Salon: kleine Thumbnails und Links aller veröffentlichten Folgen. Aufruf: python3 buero/galerie.py"""
import json, re
from pathlib import Path
from PIL import Image

HIER = Path(__file__).parent
LANG = HIER.parent / 'northloom' / 'longform'

def main():
    liste = []
    for z in json.loads((LANG / 'plan_year1.json').read_text()):
        link = re.search(r'https://www\.youtube\.com/watch\?v=[\w-]{11}', str(z[-1]))
        nr = re.fullmatch(r'(Folge|Spezial) (\d+)', z[0])
        if not link or not nr:
            continue
        j = f"J1{'F' if nr[1] == 'Folge' else 'S'}{int(nr[2]):02d}"
        bild = LANG / j / 'thumb.jpg'
        if not bild.exists():
            continue
        Image.open(bild).convert('RGB').resize((480, 270), Image.LANCZOS).save(HIER / 'galerie' / f'{j}.jpg', quality=80, optimize=True)
        liste.append({'folge': j, 'label': z[0].replace('Spezial ', 'Spezialfolge '), 'titel': z[4].removeprefix('Spezial: '), 'url': link[0], 'bild': f'galerie/{j}.jpg'})
    liste.reverse()
    (HIER / 'galerie.json').write_text(json.dumps(liste, ensure_ascii=False, indent=1) + '\n')
    print(len(liste), 'Bilder')

if __name__ == '__main__':
    main()
