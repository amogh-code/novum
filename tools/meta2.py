import pandas as pd, numpy as np, scipy.sparse as sp, nibabel as nib, re, json
from nilearn import datasets
D='/tmp/data/neurosynth/'
c=pd.read_csv(D+'data-neurosynth_version-7_coordinates.tsv.gz',sep='\t')
m=pd.read_csv(D+'data-neurosynth_version-7_metadata.tsv.gz',sep='\t')
T=m.title.fillna('').str.lower()
def has(p,no=None):
    s=T.str.contains(p,regex=True).values
    if no: s=s & ~T.str.contains(no,regex=True).values
    return s
CL=r'schizo|autis|psychos|alzheim|parkinson|depress|bipolar|anxiety|disorder|disease|syndrome|patients|dementia|addict|abus|depend|stroke|epilep|injury|sclerosis|obes|smok|pain|fear|emotion|affective|cocaine|alcohol|atrophy|resting|parcell|morphomet|algorithm|method'
S={
 'letgo': has(r'(?:belief|value|expectation|memory|model|probabilit\w+).{0,12}updat|updating|volatil|reversal learning|bayesian surprise|surpris(?:e|ing)\b|change.?point|prediction error|unexpected uncertain|learning rate|contingency change', CL+r'|surprised|updating of (?:the )?(?:map|atlas)|working memory'),
 'ask': has(r'exploration.exploitation|explor\w+ (?:decision|choice|behav|and exploit|versus|vs)|information.?seek|curiosity|uncertain|information (?:search|gather|sampl|value|gain)|active learning|exploratory (?:decision|behav|choice)|ambiguity', CL+r'|syntactic|lexical|word|sentence'),
 'imagine': has(r'counterfactual|imagin(?:ed|ing|ation)\b.{0,30}(?:future|event|scenar|scene|episod|experience|past)|episodic (?:future|simulation)|prospection|future (?:thinking|events?|simulation|thought)|mental simulation|simulat(?:ed|ing|ion).{0,16}(?:event|future)|imagin\w+ the future|constructive', CL),
 'cause': has(r'causal|causality|causation|hypothesis (?:test|gener)\w*|intuitive physics|physical (?:reasoning|inference|event)|deductive|inductive|hypothetical|inferen(?:ce|tial)|scientific', CL+r'|dynamic causal|granger|causal (?:model|connect|influence|interaction)|effective connect|connectivity|syntactic|sentence|statistical|bayesian infer'),
 'build': has(r'abstract (?:rule|representation|relation|concept|thought|knowledge)|abstraction|hierarch\w+.{0,18}(?:control|rule|cognit|structure|learn|plan|behav|action|goal)|rule (?:learn|abstract|use|represent)|chunking|tower of (?:london|hanoi)|\bplanning\b|subgoal|cognitive branching|compositional|frontal.{0,24}hierarch', CL+r'|motor plan|movement plan|reach|saccad|grasp|speech'),
 'break': has(r'insight problem|insight solution|\binsightful|\binsight\b.{0,20}(?:solv|aha|riddle|chunk|creativ)|aha|riddle|set.?shift|cognitive flexib|creativ|divergent think|problem.?solving|mental set|restructur|task.?switch|chunk decompos', CL),
 'teach': has(r'theory of mind|mentali[sz]|false belief|mental state|others.? (?:mind|belief|thought|intention)|communicative inten|perspective.?taking|teach', CL),
 'doubt': has(r'metacog|confidence|introspect|error (?:monitor|aware)|awareness of error|subjective certainty|feeling.of.knowing|judge?ments? of learning|sense of certainty|decision certainty', CL),
}
IQ={
 'memory': has(r'working memory|digit span|n-?back|short.term memory|memory span|recognition memory|episodic (?:retrieval|memory|encoding)|memory (?:retrieval|encoding|load|mainten)', CL),
 'words': has(r'vocabular|semantic (?:memory|knowledge|process|retriev|judg|categor)|word (?:meaning|recognition|retriev|generat)|verbal (?:fluency|knowledge|compreh)|lexical', CL),
 'patterns': has(r'visual (?:pattern|search|shape|form)|pattern recogn|object (?:recogn|identif)|shape (?:percep|recogn|process)|mental rotation|visuo.?spatial|spatial (?:percep|process|transform)|matri(?:x|ces) reason|raven|fluid (?:intel|reason)|relational reason|analog(?:y|ical)', CL),
 'speed': has(r'processing speed|symbol (?:digit|search|coding)|digit symbol|speeded|arithmetic|calculation|number (?:process|compar)|numerical|mental arith', CL),
}
pm=dict(zip(m.id,range(len(m)))); c['s']=c.id.map(pm)
xyz=c[['x','y','z']].values.astype(float); space=m.space.values[c.s.values]
# Talairach -> MNI (Lancaster et al. 2007, pooled icbm transform, inverse)
A=np.array([[0.9357,0.0029,-0.0072,-1.0423],[-0.0065,0.9396,-0.0726,-1.3940],[0.0103,0.0752,0.8967,3.6475],[0,0,0,1]])
Ai=np.linalg.inv(A); t=space=='TAL'; xyz[t]=(np.c_[xyz[t],np.ones(t.sum())]@Ai.T)[:,:3]
mask=datasets.load_mni152_brain_mask(resolution=3); aff=mask.affine; mk=mask.get_fdata()>0
idx=np.full(mk.shape,-1); idx[mk]=np.arange(mk.sum()); print('mask vox',mk.sum(),mk.shape)
ijk=np.rint((np.c_[xyz,np.ones(len(xyz))]@np.linalg.inv(aff).T)[:,:3]).astype(int)
r=9; g=np.arange(-3,4)*3; O=np.array([(a//3,b//3,d//3) for a in g for b in g for d in g if a*a+b*b+d*d<=r*r])
rows=[];cols=[]
for o in O:
    q=ijk+o; ok=((q>=0)&(q<np.array(mk.shape))).all(1); q=q[ok]; j=idx[q[:,0],q[:,1],q[:,2]]; k=j>=0
    rows.append(c.s.values[ok][k]); cols.append(j[k])
M=sp.csr_matrix((np.ones(sum(map(len,rows)),np.float32),(np.concatenate(rows),np.concatenate(cols))),shape=(len(m),mk.sum())); M.data[:]=1; 
M.sum_duplicates(); M.data[:]=1
inb=np.zeros(len(xyz),bool); ok=((ijk>=0)&(ijk<np.array(mk.shape))).all(1); inb[ok]=mk[ijk[ok,0],ijk[ok,1],ijk[ok,2]]
print('foci in mask',inb.sum())
K=np.asarray(M.sum(0)).ravel(); N=len(m)
def assoc(s):
    n=s.sum(); k=np.asarray(M[s].sum(0)).ravel(); p1=k/n; p0=(K-k)/(N-n); p=K/N
    z=(p1-p0)/np.sqrt(np.maximum(p*(1-p),1e-6)*(1/n+1/(N-n))); return z,p1
out={}; info={}
def peaks(z,n=6):
    V=np.full(mk.shape,-9.);V[mk]=z; res=[]
    W=V.copy()
    for _ in range(n):
        i=np.unravel_index(W.argmax(),W.shape); res.append((tuple(int(a) for a in (aff@np.r_[i,1])[:3]),round(float(W[i]),1)))
        g=np.ogrid[tuple(slice(0,d) for d in W.shape)]; W[(g[0]-i[0])**2+(g[1]-i[1])**2+(g[2]-i[2])**2<(18/3)**2]=-9
    return res
allq=np.zeros(N,bool)
for k,s in IQ.items(): allq|=s
alln=np.zeros(N,bool)
for k,s in S.items(): alln|=s
for k,s in {**S,**{'iq_'+a:b for a,b in IQ.items()},'IQ':allq,'NOVUM':alln}.items():
    z,p=assoc(s); out[k]=z.astype(np.float32); f=int(inb[s[c.s.values]].sum()); info[k]=dict(studies=int(s.sum()),foci=f,peaks=peaks(z))
    print(k,info[k]['studies'],f,info[k]['peaks'])
np.savez_compressed('maps.npz',mask=mk,aff=aff,K=K,**out)
np.savez_compressed('sets2.npz',**S,**{'iq_'+a:b for a,b in IQ.items()})
json.dump(info,open('info.json','w'),indent=1)
for k in S:
    ix=np.where(S[k])[0]; print('\n##',k); rng=np.random.default_rng(3)
    for i in rng.choice(ix,min(12,len(ix)),replace=False): print('   ',m.title[i][:130])
