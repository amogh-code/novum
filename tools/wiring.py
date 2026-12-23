# Turns the public group-average human connectome (68 cortical regions) into one small file for the page.
import csv, json, base64, sys, numpy as np, nibabel as nib
E='/tmp/data/enigma/'; F='/tmp/work/venv/lib/python3.13/site-packages/nilearn/datasets/data/fsaverage5/'
W=np.array([[float(v) for v in r] for r in csv.reader(open(E+'strucMatrix_ctx.csv'))]); names=[s.strip() for s in open(E+'strucLabels_ctx.csv').read().strip().split(',')]
lab=np.array([int(float(v)) for v in open(E+'parc/aparc_fsa5.csv').read().split()])
print(W.shape,len(names),'sym',np.abs(W-W.T).max(),'nonzero links',(np.triu(W,1)>0).sum(),'max',W.max(),'labels',lab.min(),lab.max(),len(lab))
idx=list(range(1,4))+list(range(5,39))+list(range(40,71)); assert len(idx)==68
xyz=np.concatenate([nib.load(F+'pial_%s.gii.gz'%h).darrays[0].data for h in ('left','right')]); nrm=xyz
C=np.array([xyz[lab==i].mean(0) for i in idx])
for n,c in list(zip(names,C))[:68]:
    if any(k in n for k in ('cuneus','frontalpole','lingual','superiortemporal','pericalc')): print(n,c.round(0))
q=np.round(np.triu(W,1)/W.max()*255).astype(np.uint8); u=q[np.triu_indices(68,1)]
out={'names':names,'xyz':C.round(0).astype(int).tolist(),'links':base64.b64encode(u.tobytes()).decode()}
json.dump(out,open('/tmp/work/wiring.json','w')); print('bytes',len(json.dumps(out)))
