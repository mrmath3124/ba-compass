import re,json,sys
lines=open(sys.argv[1]).read().split('\n')[5900:9200]
ACC=r'\d{2}-[\dX]{3}-[\dX]{3}-[\dXx]{3}'
rows=[]; cur=None
def flush():
    global cur
    if cur: rows.append(cur); cur=None
for ln in lines:
    if re.search(r'Date Issued|^\s*A-\d+\s*$|Account Number|School-Based|^\s*Number\s*$|^\s*Ren\s*$|^\s*Line\s*$',ln): continue
    if not ln.strip(): continue
    accs=re.findall(ACC,ln)
    cm=re.search(r'([X\-])\s+([X\-])\s+([X\-])\s+([X\-])\s*$',ln); cols=''.join(cm.groups()) if cm else ''
    # remove account numbers and the right-hand X/- columns
    body=re.sub(ACC,' ',ln)
    body=re.sub(r'\b(Number|Ren)\b',' ',body); m=re.search(r'\s(\d{4,5})\s',body+' ')
    lineno=m.group(1) if m else None
    desc=body[:m.start()] if m else body
    desc=re.sub(r'\s+[X\-](\s+[X\-]){2,3}\s*$','',desc)
    desc=re.sub(r'^\s*-\s+',' ',desc).strip(' -')
    desc=re.sub(r'\s{2,}',' ',desc).strip()
    if accs:
        if cur and not cur['acc'] and cur.get('pending'):
            cur['acc']=accs[0]; cur['sb']=accs[1] if len(accs)>1 else ''
            if desc: cur['desc']=(cur['desc']+' '+desc).strip()
            if lineno: cur['line']=lineno
            if cols: cur['cols']=cols
            continue
        flush()
        cur={'acc':accs[0],'sb':accs[1] if len(accs)>1 else '','desc':desc,'line':lineno or '','cols':cols}
    else:
        if lineno and cur is not None and not desc:
            cur['line']=cur['line'] or lineno; continue
        if desc and re.fullmatch(r"[A-Za-z0-9 ,/()&'’–—\-\.]+",desc) and len(desc)<70:
            if re.search(r'[X\-]\s+[X\-]\s+[X\-]\s*$',ln) or (lineno and not ln.startswith(' '*20)):
                flush(); cur={'acc':'','sb':'','desc':desc,'line':lineno or '','pending':True,'cols':cols}
            elif cur is not None and ln.startswith(' '*20):
                cur['desc']=(cur['desc']+' '+desc).strip()
            else:
                flush()
flush()
rows=[r for r in rows if r['acc']]
for r in rows: r.pop('pending',None)
tot={}
for r in rows:
    if re.search(r'X$',r['acc'].upper()) and re.search(r'total',r['desc'],re.I):
        tot.setdefault(r['acc'][:10].upper(), re.sub(r'^.*?Total\s+','',r['desc'],flags=re.I))
FUND={'11':'General Fund - Current Expense','12':'General Fund - Capital Outlay','13':'Special Schools','15':'School-Based Budget','20':'Special Revenue Fund','30':'Capital Projects Fund','40':'Debt Service Fund','50':'Enterprise Funds','60':'Food Service Fund'}
out=[]
for r in rows:
    if r['acc'].upper().endswith('X'): continue
    p3=r['acc'][:10]
    grp=tot.get(p3)
    if not grp:
        cands=[]
        grp=tot[cands[0]] if cands else ''
    d=re.sub(r'^\d{2}-\d{3}-\S+\s*-\s*.*?Fund\s+','',r['desc'])
    if not grp: grp=FUND.get(r['acc'][:2],'')
    out.append({'a':r['acc'],'d':d,'g':grp,'l':r['line'],'k':r.get('cols','')})
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False)
print(len(out),'accounts;',len(tot),'groups')
