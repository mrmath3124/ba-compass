"""Build BA Compass data files from the index sheet export, calendar CSV and parsed COA."""
import csv, json, re, sys, os
from urllib.parse import urlparse, parse_qs, unquote

INDEX = sys.argv[1]      # sheet values JSON
CAL = sys.argv[2]        # sba_calendar.csv
COA = sys.argv[3]        # coa.json from coa_parse.py
OUT = sys.argv[4]        # output data dir
os.makedirs(OUT, exist_ok=True)

def clean_url(u):
    u = (u or '').strip()
    for _ in range(3):
        p = urlparse(u)
        if 'safelinks.protection.outlook.com' in p.netloc or (p.netloc.endswith('google.com') and p.path == '/url'):
            q = parse_qs(p.query)
            inner = (q.get('url') or q.get('q') or [''])[0]
            if not inner:
                break
            u = unquote(inner)
        else:
            break
    return u

# ---------- resources ----------
vals = json.load(open(INDEX))['values']
hdr = vals[0]
AREA = {'Finance': 'business', 'Law & Governance': 'law', 'Buildings': 'buildings', 'Grounds': 'grounds',
        'Risk': 'risk', 'Insurance': 'insurance', 'Security': 'security', 'Tech': 'technology', 'BA Support': 'lounge'}
TYPE_FIX = {'Web page': 'Web', 'News page': 'Web'}
PUBLIC_SWAP = {  # private Drive copies -> public source
    'Testing for Lead in School Drinking Water Broadcast 2024-25': 'https://www.nj.gov/education/lead/',
}
res, skipped = [], []
for r in vals[1:]:
    r = r + [''] * (11 - len(r))
    area, cat, title, typ, url, dl, date, status, notes, sort, need = r[:11]
    if area == 'Operations':
        b = 'transport' if 'transport' in (cat + title).lower() else 'business'
    else:
        b = AREA.get(area)
    url = clean_url(url)
    if title in PUBLIC_SWAP:
        url, typ = PUBLIC_SWAP[title], 'Web page'
    why = None
    if not b: why = 'no building'
    elif sort == 'Historical': why = 'historical'
    elif status in ('District only', 'Outdated'): why = status
    elif 'drive.google.com' in url or 'docs.google.com' in url: why = 'private drive copy'
    elif not url.startswith('http'): why = 'no link'
    if why:
        skipped.append((why, title)); continue
    st = sort or ('Current' if status == 'Current' else 'Check')
    res.append({
        'b': b, 'c': re.sub(r'\s*\((NJDEP|NJ Dept of Health|NJDOE)\)', '', cat).strip(), 't': title.strip(),
        'ty': TYPE_FIX.get(typ, typ), 'u': url, 'd': date,
        's': {'Current': 'current', 'Keep': 'current', 'Confirm': 'check', 'Replace': 'check'}.get(st, 'check'),
        'm': 'njasbo' if 'njasbo.com' in url else ('homeroom' if 'homeroom' in url else ''),
    })
# de-duplicate identical urls inside the same building
seen, dedup = set(), []
for x in res:
    k = (x['b'], x['u'])
    if k in seen: continue
    seen.add(k); dedup.append(x)
res = dedup
json.dump(res, open(f'{OUT}/resources.json', 'w'), ensure_ascii=False, separators=(',', ':'))

# ---------- homeroom applications (direct links; BAs sign in themselves) ----------
HR = [
    ('Budget', 'https://homeroom4.doe.state.nj.us/budget27/', r'\bbudget\b|A4F|user-friendly budget'),
    ('ASSA', 'https://homeroom4.doe.nj.gov/assa28/prelogin.jsp', r'\bASSA\b'),
    ('AudSum', 'https://homeroom4.doe.nj.gov/audsum26', r'audsum|audit summary'),
    ('Chapter 44', 'https://homeroom4.doe.nj.gov/chapter44/', r'chapter 44'),
    ('CFM (Comprehensive Maintenance)', 'https://homeroom6.doe.nj.gov/doefs/prj/cfmp', r'comprehensive maintenance|\bM-1\b|\bCMP\b'),
    ('School Aid notices', 'https://homeroom6.doe.nj.gov/doefs/prj/sanote', r'state aid notice'),
    ('ESEA Allocation Notices', 'https://homeroom6.doe.nj.gov/doefs/prj/nclben', r'ESEA'),
    ('QSAC', 'https://homeroom6.doe.nj.gov/doefs/prj/qsac', r'\bQSAC\b|statement of assurance'),
    ('ACFR Repository', 'https://homeroom6.doe.nj.gov/doefs/prj/acfr', r'\bACFR\b|\bCAFR\b'),
    ('Homeroom (all applications)', 'https://homeroom.doe.nj.gov/', r'DRTRS|TPAF|FICA|homeroom'),
]
json.dump([{'n': n, 'u': u} for n, u, _ in HR], open(f'{OUT}/homeroom.json', 'w'), separators=(',', ':'))

# ---------- calendar ----------
cal = []
for x in csv.DictReader(open(CAL)):
    area = x['Campus Area']; task = x['Task'].strip()
    if area == 'Operations':
        b = 'transport' if re.search(r'transport|bus|route|DRTRS|driver', task, re.I) else 'business'
    else:
        b = AREA.get(area, 'business')
    links = []
    for part in re.split(r';\s+(?=[^;]*?https?://)', x['Links (from NJASBO calendar)'] or ''):
        m = re.search(r'(https?://\S+)', part)
        if not m: continue
        u = clean_url(m.group(1).rstrip(').,'))
        label = part[:m.start()].strip().rstrip(':').strip() or 'Details'
        if 'drive.google.com' in u: continue
        links.append({'n': label[:60], 'u': u})
    flags = x['Check Flags'] or ''
    ref = '' if 'copied' in flags else x['Statutory Reference'].strip()
    hr = next(({'n': n, 'u': u} for n, u, pat in HR if re.search(pat, task, re.I)), None)
    cal.append({'dt': x['Due Date'], 't': task, 'b': b, 'r': ref, 'l': links[:3], 'h': hr,
                'v': 1 if 'older year' in flags else 0})
cal.sort(key=lambda e: e['dt'])
json.dump(cal, open(f'{OUT}/calendar.json', 'w'), ensure_ascii=False, separators=(',', ':'))

# ---------- chart of accounts ----------
coa = json.load(open(COA))
json.dump([{'a': c['a'], 'd': c['d'], 'g': c['g'], 'l': c['l'], 'r': 1 if c['k'][:1] == 'X' else 0} for c in coa],
          open(f'{OUT}/coa.json', 'w'), ensure_ascii=False, separators=(',', ':'))

from collections import Counter
print('resources', len(res), Counter(x['b'] for x in res))
print('skipped', Counter(w for w, _ in skipped))
print('calendar', len(cal), Counter(x['b'] for x in cal), 'homeroom-linked', sum(1 for x in cal if x['h']))
print('coa', len(coa))
