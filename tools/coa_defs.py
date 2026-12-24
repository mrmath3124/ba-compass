"""Pull Program, Function and Object definitions out of the NJDOE chart of accounts text
(pdftotext -layout). Usage: python tools/coa_defs.py coa.txt defs.json, then keep only the codes coa.json uses (see README)"""
import re, json, sys
L = open(sys.argv[1], encoding='utf-8').read().split('\n')
def find(pat, start=0):
    for i in range(start, len(L)):
        if re.search(pat, L[i]): return i
    raise SystemExit('not found: ' + pat)
sec_p = find(r'^Program Codes:', find(r'^Section 3\. Expenditure Classifications', 1000))
sec_f = find(r'^Function Codes:', sec_p)
sec_o = find(r'^Object Codes:', sec_f)
sec_end = find(r'^Section 4\. Balance Sheet Accounts', sec_o)
SKIP = re.compile(r'Date Issued|^(Program|Function|Object) codes\s+\d+\s*$|^\s*(Program|Function|Object) Code\s|^\s*\d{1,3}\s*$')
HEAD = re.compile(r'^\s{0,8}(\d{3})(?:\s*[-–]\s*\d{3})?\s+(?:[*a-z†]{1,3}\s+)?(\S.*)$')
def parse(a, b):
    out, cur = {}, None
    for ln in L[a:b]:
        if SKIP.search(ln) or not ln.strip(): continue
        m = HEAD.match(ln)
        if m and len(ln) - len(ln.lstrip()) <= 8:
            code, txt = m.groups()
            cur = code; out.setdefault(code, [])
            out[code].append(txt.strip()); continue
        if cur and len(ln) - len(ln.lstrip()) >= 8:
            out[cur].append(ln.strip())
    res = {}
    for c, parts in out.items():
        t = re.sub(r'\s+', ' ', ' '.join(parts)).strip()
        t = re.sub(r'(\w)- (\w)', r'\1-\2', t)
        res[c] = t
    return res
defs = {'p': parse(sec_p, sec_f), 'f': parse(sec_f, sec_o), 'o': parse(sec_o, sec_end)}
json.dump(defs, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
print({k: len(v) for k, v in defs.items()})
