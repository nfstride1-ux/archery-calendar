#!/usr/bin/env python3
"""Line-times data and logic tests. Does not deploy or edit live files."""
import csv, json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV = '/workspace/marketing/startlist/Hoosier-690-Pro-Am-2026-Saturday-line-times.csv'
JSON = os.path.join(ROOT, 'data/line-times/nfaa-hoosier-690-pro-am-2026.json')
INDEX = os.path.join(ROOT, 'data/line-times/index.json')
JS = os.path.join(ROOT, 'line-times.js')
ok, bad = [], []

def chk(name, cond, info=''):
    (ok if cond else bad).append(name)
    print(('PASS ' if cond else 'FAIL ') + name + ((' — ' + str(info)) if info and not cond else ''))

data = json.load(open(JSON, encoding='utf-8'))
rows = list(csv.DictReader(open(CSV, encoding='utf-8')))
chk('csv has 386 archers', len(rows) == 386, len(rows))
sat = next(d for d in data['days'] if d['date'] == '2026-12-05')
chk('json saturday has 386', len(sat['archers']) == 386, len(sat['archers']))
chk('names as printed', [a['name'] for a in sat['archers']] == [r['name'] for r in rows])
chk('times as printed', [a['start_time'] for a in sat['archers']] == [r['start_time'] for r in rows])
chk('eskins eskins present', any(a['name'] == 'eskins eskins' for a in sat['archers']))
chk('friday listed with no archers',
    all(d.get('archers', []) == [] for d in data['days'] if d['date'] == '2026-12-04'))
sun = next(d for d in data['days'] if d['date'] == '2026-12-06')
chk('json sunday has 387', len(sun['archers']) == 387, len(sun['archers']))
from collections import Counter
sc = Counter(a['start_time'] for a in sun['archers'])
chk('sunday sessions are 8:00 AM, 10:00 AM, 1:00 PM as on Ianseo',
    sc == Counter({'8:00 AM': 123, '10:00 AM': 136, '1:00 PM': 128}), dict(sc))
chk('sunday credit cites Ianseo and has no organiser contact',
    'Ianseo' in sun.get('credit', '') and '6 Dec 2026' in sun.get('credit', '')
    and '@' not in sun.get('credit', '') and 'waldrip' not in sun.get('credit', '').lower()
    and 'phone' not in sun.get('credit', '').lower())
urls = {k['url']: k['label'] for k in sun.get('links', [])}
chk('sunday links to both Ianseo lists',
    urls.get('https://www.ianseo.net/TourData/2026/30519/ENE.php', '').lower().find('event') >= 0
    and urls.get('https://www.ianseo.net/TourData/2026/30519/ENS.php', '').lower().find('target') >= 0)
# Spot-check names, times and bales taken from the Ianseo by-event list (ENE.php), 6 Dec 2026.
def find(n):
    return next(a for a in sun['archers'] if a['name'] == n)
j = find('Jonathan Wagner')
chk('Jonathan Wagner 10:00 AM bale 5B Barebow Money',
    j['start_time']=='10:00 AM' and j.get('bale')=='5B' and j['style']=='Barebow Money' and j['class']=='Money' and j['gender']=='Male')
e = find('Emilia Jackson')
chk('Emilia Jackson 1:00 PM bale 1D Cub Barebow',
    e['start_time']=='1:00 PM' and e.get('bale')=='1D' and e['age_group']=='Cub' and e['style']=='Cub Barebow' and e['gender']=='Female')
r = find('Ryan Parks')
chk('Ryan Parks 8:00 AM bale 30A Barebow Trophy',
    r['start_time']=='8:00 AM' and r.get('bale')=='30A' and r['class']=='Trophy' and r['style']=='Barebow')
nobale = sorted(a['name'] for a in sun['archers'] if not a.get('bale'))
chk('ten archers have a line time but no bale, matching Ianseo by-event vs by-target',
    nobale == ['Ben Pitchkites', 'Chad Swartz', 'Eli Powell', 'Eric Griggs', 'Michael Morman',
               'Michael Short', 'Mitch Mull', 'Sheryl Mull', 'Tim Tibbs', 'William Ilg'], nobale)
chk('every sunday archer has a name, gender, age group and a known session time',
    all(a['name'] and a['gender'] and a['age_group'] and a['start_time'] in ('8:00 AM', '10:00 AM', '1:00 PM') for a in sun['archers']))
chk('sunday has no home address or personal email',
    'Calooli' not in open(JSON, encoding='utf-8').read() and 'nfstride1@' not in open(JSON, encoding='utf-8').read())
chk('timezone is Indiana', data.get('timezone') == 'America/Indiana/Indianapolis')
chk('credit present', '29 Nov 2026' in sat.get('credit', '') and 'organiser' in sat.get('credit', '').lower())
chk('no organiser contact in credit', '@' not in sat.get('credit', '') and 'waldrip' not in sat.get('credit', '').lower())
chk('logo path and alt', data['image']['alt'] == 'Indiana Field Archery Association logo'
    and data['image']['src'].endswith('indiana-field-archery-association-logo.png'))
chk('index lists the event', json.load(open(INDEX)) == ['nfaa-hoosier-690-pro-am-2026'])
# no bale on the real published Saturday list (assignments are not out yet)
chk('real saturday has no bale values', all(not a.get('bale') for a in sat['archers']))

# JS logic via node
r = subprocess.run(['node', os.path.join(ROOT, 'scripts', 'line_times_logic_test.js')], cwd=ROOT, capture_output=True, text=True)
print(r.stdout, end='')
if r.returncode != 0:
    print(r.stderr)
    chk('node tests ran', False, r.stderr[-400:])
else:
    chk('node tests ran', 'JS_DONE' in r.stdout)
    for line in r.stdout.splitlines():
        if line.startswith('JS_PASS '):
            chk(line[8:], True)
        elif line.startswith('JS_FAIL '):
            chk(line[8:], False, line)

print(f'\n{len(ok)} passed, {len(bad)} failed')
sys.exit(1 if bad else 0)
