"""Free self-check of the Northloom pipeline (spends no credits). Run: python3 northloom/check.py
Checks: scripts compile, Bible lookup, plan files parse, queue tables are well formed, the ad template renders stills."""
import csv, importlib.util, json, os, py_compile, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ok = True


def check(name, cond, detail=''):
    global ok
    print(('OK   ' if cond else 'FAIL ') + name + (f' – {detail}' if detail and not cond else ''))
    ok &= bool(cond)


for f in ['render_ad.py', 'bible/bible.py', 'longform/episode2.py', 'longform/leben.py', 'longform/bewegung.py', 'longform/tiere.py', 'longform/make_post.py', 'longform/make_thumb.py', 'longform/make_scene.py', 'longform/vers.py', 'longform/schaerfe.py', 'longform/dl.py', 'make_backup.py', 'nl.py', 'hook.py', 'papier.py', 'abend.py', 'short.py', 'schnitt.py', 'stand.py', '../buero/folgen.py', '../buero/galerie.py']:
    try:
        py_compile.compile(os.path.join(HERE, f), doraise=True); check(f'kompiliert: {f}', True)
    except py_compile.PyCompileError as e:
        check(f'kompiliert: {f}', False, str(e))

out = subprocess.run([sys.executable, os.path.join(HERE, 'bible/bible.py'), 'Johannes 3,16'], capture_output=True, text=True).stdout
check('Bibel: Johannes 3,16 (Menge)', 'Denn so sehr hat Gott die Welt geliebt' in out, out[:80])
out = subprocess.run([sys.executable, os.path.join(HERE, 'bible/bible.py'), '--luther', 'Johannes 3,16'], capture_output=True, text=True).stdout
check('Bibel: Johannes 3,16 (Luther)', 'Also hat Gott die Welt geliebt' in out, out[:80])

rows = list(csv.DictReader(open(os.path.join(HERE, 'plan.csv'), encoding='utf-8')))
check('plan.csv lesbar', rows and {'nr', 'date', 'handle', 'title', 'status'} <= set(rows[0]), str(rows[:1]))
missing = sorted({r['handle'] for r in rows if not os.path.isdir(os.path.join(HERE, 'products', r['handle']))})
check('plan.csv: Produktbilder vorhanden', not missing, ', '.join(missing))

plan = json.load(open(os.path.join(HERE, 'longform/plan_year1.json'), encoding='utf-8'))
check('plan_year1.json lesbar', isinstance(plan, (list, dict)) and len(plan) > 0)

for f, cols in [('QUEUE.md', 9), ('longform/TEASERS.md', 8)]:
    lines = [l for l in open(os.path.join(HERE, f), encoding='utf-8') if l.startswith('| 20')]
    bad = [l[:40] for l in lines if l.count('|') != cols + 1]
    check(f'{f}: {len(lines)} Zeilen, {cols} Spalten', not bad, '; '.join(bad))

bibel = json.load(open(os.path.join(HERE, 'bible/luther1912.json'), encoding='utf-8'))
check('Bibel: Leerzeichen vor Umlauten', 'aber herrsche über' in json.dumps(bibel, ensure_ascii=False))
sys.path.insert(0, HERE)
import nl
check('Übersetzung je Folge', [nl.uebersetzung(k)[:5] for k in ('J1F08', 'J1S01', 'J1F11', 'J1F10', 'J1S02', None)] == ['Luthe', 'Luthe', 'Menge', 'Menge', 'Menge', 'Menge'])
bsb = [t for k in json.load(open(os.path.join(HERE, 'bible/bsb.json'), encoding='utf-8'))['text']['1'].values() for t in k.values()]
check('Bibel: BSB 1. Mose vollständig, ohne Ziffern und Anführungszeichen', len(bsb) == 1533 and not any(set(t) & set('0123456789«»“”‘') for t in bsb))
menge = [t for b in json.load(open(os.path.join(HERE, 'bible/menge1939.json'), encoding='utf-8'))['text'].values() for k in b.values() for t in k.values()]
fuss = subprocess.run([sys.executable, os.path.join(HERE, 'bible/bible.py'), '1. Mose 26,33'], capture_output=True, text=True).stdout
check('Bibel: Menge ohne Fussnoten im Text', 'ihn Sibea. Daher' in fuss and not any('das heisst Felsenmann' in t or '=' in t for t in menge), fuss)
check('Bibel: Menge vollständig und ohne Ziffern, Anführungszeichen, eckige Klammern', len(menge) == 31163 and not any(set(t) & set('0123456789«»‹›„“[]') for t in menge))

t = os.path.join(HERE, 'test')
if importlib.util.find_spec('rembg') is None:
    print('--   render_ad.py: übersprungen, rembg fehlt (nur für alte Produkt-Anzeigen nötig)')
else:
  with tempfile.TemporaryDirectory() as d:
    r = subprocess.run([sys.executable, os.path.join(HERE, 'render_ad.py'), os.path.join(t, 'spec.json'), d, '--stills', '2,20'],
                       capture_output=True, text=True, cwd=t)
    check('render_ad.py: Standbilder', r.returncode == 0 and len(os.listdir(d)) == 2, r.stderr[-300:])

print('ALLES OK' if ok else 'FEHLER GEFUNDEN')
sys.exit(0 if ok else 1)
