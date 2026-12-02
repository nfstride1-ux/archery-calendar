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
chk('friday and sunday listed with no archers',
    all(d.get('archers', []) == [] for d in data['days'] if d['date'] in ('2026-12-04', '2026-12-06')))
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
