import numpy as np, json
from nilearn import datasets, image
import nibabel as nib
d=np.load('maps.npz'); mk=d['mask']; aff=d['aff']
ab=['letgo','ask','imagine','cause','build','break','teach','doubt']; iq=['iq_memory','iq_words','iq_patterns','iq_speed']
gm=nib.load('venv/lib/python3.13/site-packages/nilearn/datasets/data/mni_icbm152_gm_tal_nlin_sym_09a_converted.nii.gz')
g=image.resample_to_img(gm,nib.Nifti1Image(mk.astype(np.uint8),aff),interpolation='linear',copy_header=True,force_resample=True).get_fdata()
g=g/ g.max(); G=(g>.35)&mk; gv=G[mk]; print('grey voxels',gv.sum())
# fdr per map
from scipy.stats import norm
def fdr(z,q=.01):
    p=norm.sf(z); s=np.sort(p); n=len(p); ok=s<=q*np.arange(1,n+1)/n
    return norm.isf(s[ok].max()) if ok.any() else np.inf
thr={k:fdr(d[k][gv]) for k in ab+iq+['IQ','NOVUM']}
print({k:round(float(v),2) for k,v in thr.items()})
I=np.zeros(gv.sum(),bool)
for k in iq: I|=d[k][gv]>thr[k]
A=np.zeros(gv.sum(),bool)
for k in ab: A|=d[k][gv]>thr[k]
print('IQ any',I.mean().round(3),'ability any',A.mean().round(3),'both',(I&A).mean().round(3),'ability only',(A&~I).mean().round(3),'IQ only',(I&~A).mean().round(3),'neither',(~A&~I).mean().round(3))
for k in ab:
    a=d[k][gv]>thr[k]; print(k,'n',a.sum(),'share outside IQ map',round(float((a&~I).sum()/max(1,a.sum())),3))
# pooled
a=d['NOVUM'][gv]>thr['NOVUM']; b=d['IQ'][gv]>thr['IQ']; print('pooled: IQ',b.mean().round(3),'NOVUM',a.mean().round(3),'both',(a&b).mean().round(3),'NOVUM outside IQ',((a&~b).sum()/a.sum()).round(3))
print('corr pooled z', np.corrcoef(d['NOVUM'][gv],d['IQ'][gv])[0,1].round(3))
for k in ab: print(k,'corr with IQ',np.corrcoef(d[k][gv],d['IQ'][gv])[0,1].round(3))
# medial wall share: |x|<14
ijk=np.argwhere(mk)[gv]; xyz=(np.c_[ijk,np.ones(len(ijk))]@aff.T)[:,:3]
med=np.abs(xyz[:,0])<14; pole=xyz[:,1]>45
print('medial share: all grey',med.mean().round(3),'IQ',med[b].mean().round(3),'NOVUM',med[a].mean().round(3)); print('front pole y>45: all',pole.mean().round(3),'IQ',pole[b].mean().round(3),'NOVUM',pole[a].mean().round(3))
