# Small real circuits from the worm: every body keeps only its strongest chemical input, so each has one driver.
import pandas as pd, random, json
d=pd.read_csv('/tmp/data/worm/c302_herm_full_edgelist.csv',skipinitialspace=True); d.columns=[c.strip() for c in d.columns]
for c in ('Source','Target','Type'): d[c]=d[c].str.strip()
d=d[(d.Type=='chemical')&(d.Source!=d.Target)]
import re
neuron=lambda s: bool(re.fullmatch(r'[A-Z]{2,4}\d{0,2}[LRDV]{0,2}\d{0,2}',s)) and not s.startswith(('BWM','MVU','GLR','CEPSH','HYP'))
src=set(d.Source); tg=sorted(set(d.Target)-src); print(len(tg),tg[:40])
d=d[d.Source.map(neuron)]
best=d.sort_values('Weight',ascending=False).groupby('Target').first()
par={t:(r.Source,int(r.Weight)) for t,r in best.iterrows() if neuron(t)}
print(len(par),'neurons with a strongest input'); kids={}
for t,(s,w) in par.items(): kids.setdefault(s,[]).append(t)
print(sorted(((len(v),k) for k,v in kids.items()),reverse=True)[:12])
def anc(x):
    o=[]; 
    while x in par and par[x][0] not in o and par[x][0]!=x: x=par[x][0]; o.append(x)
    return o
random.seed(4); out={}; names=list(par)
for tries in range(400000):
    heart=random.choice(names); A=anc(heart)
    if len(A)<2: continue
    up=A[:random.choice([2,2,3])]
    group=set(up)
    pool=[k for u in up for k in kids.get(u,[]) if k!=heart and k not in group]; below=[k for k in kids.get(heart,[]) if k not in group]
    random.shuffle(pool); random.shuffle(below); group|=set(pool[:random.choice([1,2])]); group|=set(below[:random.choice([0,1])])
    # a bystander family that has nothing to do with it
    far=[n for n in names if n not in group and n!=heart and heart not in anc(n) and not(set(anc(n))&set([up[-1]])) and up[-1] not in anc(n)]
    if not far: continue
    b=random.choice(far); fam=[b]+[k for k in kids.get(b,[]) if k in far][:1]
    for n in fam: 
        if len(group)<6: group.add(n)
    if len(group)!=6: continue
    g=sorted(group); 
    if len({x[:3] for x in g})<4: continue
    P={n:(par[n][0] if n in par and (par[n][0] in group or par[n][0]==heart) else None) for n in g}
    # no cycles, driver present
    if par[heart][0] not in group: continue
    key=(heart,tuple(g)); out[key]=[heart,g,[ -1 if P[n] is None else (6 if P[n]==heart else g.index(P[n])) for n in g],g.index(par[heart][0]),par[heart][1]]
    if len(out)>=900: break
def ok(e):
    h,g,p,dr,w=e
    for i in range(6):
        s=[];x=i
        while x!=-1:
            if x in s: return False
            s.append(x); x=dr if x==6 else p[x]
    fam=set(); 
    # suspects: everything that always fires with the heart when only roots fire on their own
    return True
L=[e for e in out.values() if ok(e)]; print(len(L)); print(L[:6]); json.dump(L,open('worm.json','w'),separators=(',',':'))
