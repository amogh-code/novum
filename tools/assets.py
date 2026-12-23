# Builds the eight plates and the hero plate from the 0.2 mm scan and the study maps.
import numpy as np, json
from scipy import ndimage as ndi
from PIL import Image
import plates as P
from multiprocessing import Pool
OUT='/tmp/novum/assets/'
ab=['letgo','ask','imagine','cause','build','break','teach','doubt']
SL={'hero':(0,-6),'lateral':(0,-46),'letgo':(2,-9),'ask':(0,7),'imagine':(0,-9),'cause':(1,13),'build':(0,-32),'break':(1,-68),'teach':(2,24),'doubt':(1,28)}
def nrm(k):
    V=ndi.gaussian_filter(P.vol(P.d[k]),.75); hi=max(4.1,np.percentile(V[P.mk],99.7)); return V,hi
def circle(m):
    y,x=np.nonzero(m); pts=np.c_[x,y].astype(float); 
    from scipy.spatial import ConvexHull
    h=pts[ConvexHull(pts[::7]).vertices] if len(pts)>5000 else pts
    h=pts[::7][ConvexHull(pts[::7]).vertices]
    c=h.mean(0)
    for i in range(4000):
        d=np.hypot(*(h-c).T); j=d.argmax(); c+=(h[j]-c)*(1/(i+2))
    return c,np.hypot(*(h-c).T).max()
def one(name):
    ax,mm=SL[name]; s=P.brain(ax,mm,avg=1); 
    b=ndi.gaussian_filter(s,2.2)>66; b=ndi.binary_opening(b,iterations=3); lab,n=ndi.label(b); sz=ndi.sum(b,lab,range(1,n+1)); keep=np.isin(lab,1+np.nonzero(sz>max(sz)*.03)[0])
    keep=ndi.binary_dilation(ndi.binary_fill_holes(ndi.binary_closing(keep,iterations=10)),iterations=3); M=np.clip(ndi.gaussian_filter(keep.astype(np.float32),2.5)*2-.5,0,1)
    c,r=circle(keep); r*=1.02; S=1440; # output covers the enclosing circle
    t=np.clip((s-52)/152,0,1.0)*M
    yy,xx=np.mgrid[0:S,0:S]; k=2*r/S; cx=c[0]-r+(xx+.5)*k; cy=c[1]-r+(yy+.5)*k
    T=ndi.map_coordinates(ndi.gaussian_filter(t,max(.01,(k-1)*.5)),[cy,cx],order=1,cval=0)
    Image.fromarray((T*255).astype(np.uint8)).save(OUT+name+'.webp',quality=88,method=6)
    def ev(k,lo):
        V,hi=nrm(k); q=256; yy,xx=np.mgrid[0:q,0:q]; kk=2*r/q; X=c[0]-r+(xx+.5)*kk; Y=c[1]-r+(yy+.5)*kk
        oth=[a for a in range(3) if a!=ax]; u=X*.2+P.BA[oth[0],3]; v=(s.shape[0]-1-Y)*.2+P.BA[oth[1],3]
        C=[None]*3; C[ax]=np.full(u.shape,(mm-P.aff[ax,3])/P.aff[ax,ax]); C[oth[0]]=(u-P.aff[oth[0],3])/P.aff[oth[0],oth[0]]; C[oth[1]]=(v-P.aff[oth[1],3])/P.aff[oth[1],oth[1]]
        z=ndi.map_coordinates(V,C,order=3,prefilter=True); return np.clip((z-lo)/(hi-lo),0,1)
    if name in('hero','lateral'):
        E=[ev(k,2.0) for k in ab]+[ev('IQ',2.9)]
        A=np.vstack([np.hstack(E[i:i+3]) for i in (0,3,6)])
    else: A=ev(name,1.9)
    Image.fromarray((ndi.gaussian_filter(A,.6)*255).astype(np.uint8)).save(OUT+name+'_e.webp',quality=88,method=6)
    import os; return name,round(float(r*.2),1),os.path.getsize(OUT+name+'.webp'),os.path.getsize(OUT+name+'_e.webp')
if __name__=='__main__':
    with Pool(4) as p:
        for x in p.imap(one,SL): print(x,flush=True)
