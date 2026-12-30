"""Wortgenauer Bibeltext für Skripte, nur zitieren, was hier steht. Standard: Menge-Bibel 1939 (gemeinfrei seit 2010).

  python3 bible.py "1. Mose 1,1-5"      python3 bible.py "Johannes 3,16"      python3 bible.py "Psalm 23"
  python3 bible.py --find "Es werde Licht"      (Suche)
  python3 bible.py --luther "1. Mose 4,9"       (Lutherbibel 1912: Folgen 1 bis 8, Spezialfolge 1, Wort des Tages im Büro)
  python3 bible.py --bsb "1. Mose 6"            (Berean Standard Bible, englische Folgen; nur 1. Mose, seit 30.4.2023 gemeinfrei: berean.bible/terms.htm)

menge1939.json: Quelle scrollmapper/bible_databases (GerMenge), 1. Mose und Lukas Wort für Wort mit einer zweiten Ausgabe
(renehamburger/Menge-Bibel) verglichen. Deutsche Verszählung. Für die Stimme angepasst, der Wortlaut bleibt: Anführungszeichen im
Vers und Klammerzeichen um kurze Ergänzungen weggelassen, Fussnoten in Klammern entfernt, Ziffern und Abkürzungen ausgeschrieben.
bsb.json: gleiche Quelle (BSB), gleich angepasst.
"""
import json, os, re, sys

LUTHER, BSB = '--luther' in sys.argv, '--bsb' in sys.argv
D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bsb.json' if BSB else 'luther1912.json' if LUTHER else 'menge1939.json'), encoding='utf-8'))
T = D['text']
ALIAS = {}
for num, name in D['books'].items():
    for k in {name, name.replace('ae', 'ä').replace('oe', 'ö').replace('ue', 'ü'), name.replace(' ', '. ', 1)}:
        ALIAS[k.lower().replace(' ', '')] = num
ALIAS.update({'römer': '45', 'hiob': '18', 'psalmen': '19', 'sprüche': '20', 'micha': '33', 'genesis': '1', 'exodus': '2',
              'levitikus': '3', 'numeri': '4', 'deuteronomium': '5', 'könige1': '11'})


# shortcut: the Luther data uses English (KJV) verse numbers. Where Luther counts differently (psalm titles as verse 1,
# Jesaja 8/9, Joel 2/3, Maleachi 3/4, Hosea 11-14) warn instead of mapping; upgrade to a full map if it bites often.
DIFFER = {'19': None, '23': {'8', '9'}, '29': {'2', '3'}, '39': {'3', '4'}, '28': {'11', '12', '13', '14'}}


def warn(book, ch):
    if LUTHER and book in DIFFER and (DIFFER[book] is None or ch in DIFFER[book]):
        print('HINWEIS: hier kann die Luther-Zählung um 1 Vers abweichen (Daten nach englischer Zählung). '
              'Prüfe den Nachbarvers und nenne im Video die Luther-Stelle.', file=sys.stderr)


def ref(s):
    m = re.match(r'\s*(.+?)\s+(\d+)(?:,(\d+)(?:\s*[-–]\s*(\d+))?)?\s*$', s)
    if not m: raise SystemExit(f'Unbekannte Stelle: {s}')
    book = ALIAS.get(m.group(1).lower().replace(' ', '').replace('.', '.').replace('..', '.'))
    if book is None: book = ALIAS.get(m.group(1).lower().replace(' ', '').replace('.', ''))
    if book is None: raise SystemExit(f'Unbekanntes Buch: {m.group(1)}')
    if book not in T: raise SystemExit(f'{D["books"][book]} fehlt in {D["translation"]}')
    ch = T[book][m.group(2)]
    warn(book, m.group(2))
    a = int(m.group(3) or 1); b = int(m.group(4) or (m.group(3) or max(map(int, ch))))
    return [(f'{D["books"][book]} {m.group(2)},{v}', ch[str(v)]) for v in range(a, b + 1) if str(v) in ch]


if __name__ == '__main__':
    args = [x for x in sys.argv[1:] if x not in ('--luther', '--bsb')]
    if args[0] == '--find':
        q = args[1].lower()
        for b, chs in T.items():
            for c, vs in chs.items():
                for v, t in vs.items():
                    if q in t.lower(): print(f'{D["books"][b]} {c},{v}: {t}')
    else:
        for r, t in ref(' '.join(args)): print(f'{r}  {t}')
