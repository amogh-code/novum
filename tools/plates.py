import numpy as np, json, sys
from scipy import ndimage as ndi
from PIL import Image, ImageDraw
from lut import lut,enc
B=np.load('/dev/shm/brain_u8.npy',mmap_mode='r'); BA=np.load('/dev/shm/brain_aff.npy')
d={k:v for k,v in np.load('maps.npz').items()}; mk=d['mask']; aff=d['aff']
G,L=lut(2048,3000.)
def color(gam,amp=None,sat=.9):
    k=np.clip(gam/3000*2047,0,2046); i=k.astype(int); f=(k-i)[...,None]; c=L[i]*(1-f)+L[i+1]*f
    if amp is not None: c=c*amp[...,None]
    Y=c@np.array([.2126,.7152,.0722]); c=Y[...,None]+(c-Y[...,None])*sat; return (enc(c)*255).astype(np.uint8)
def brain(ax,mmc,avg=1):
    i=int(round((mmc-BA[ax,3])/BA[ax,ax])); ix=[slice(None)]*3; ix[ax]=slice(i-avg,i+avg+1); s=np.asarray(B[tuple(ix)],dtype=np.float32).mean(ax); return np.rot90(s)
def vol(z): V=np.zeros(mk.shape,np.float32); V[mk]=np.nan_to_num(z); return ndi.gaussian_filter(V,.6)
def evid(V,ax,mmc,shape):
    # sample the 3 mm map on the 0.2 mm slice plane
    h,w=shape; oth=[a for a in range(3) if a!=ax]
    u=np.arange(w)*.2+BA[oth[0],3]; v=(np.arange(h)[::-1])*.2+BA[oth[1],3]
    U,W=np.meshgrid(u,v); c=[None]*3; c[ax]=np.full(U.shape,(mmc-aff[ax,3])/aff[ax,ax]); c[oth[0]]=(U-aff[oth[0],3])/aff[oth[0],oth[0]]; c[oth[1]]=(W-aff[oth[1],3])/aff[oth[1],oth[1]]
    return ndi.map_coordinates(V,c,order=1)
def tis(s): return np.clip((s-56)/150,0,1.05)
def render(s,E,base=230,add=640):
    t=tis(s); return color(t**.9*base+E*add*np.clip(t*1.6,0,1),np.clip(t*3,0,1))
def row_for(k):
    V=vol(d[k]); hi=max(4.5,np.percentile(V[mk],99.7)); T=np.clip((V-2.2)/(hi-2.2),0,1); row=[]
    for ax in range(3):
        prof=(T*mk).sum(tuple(a for a in range(3) if a!=ax)); i=int(ndi.gaussian_filter1d(prof,1).argmax()); mmc=float(aff[ax,3]+aff[ax,ax]*i)
        s=brain(ax,mmc); E=np.clip((evid(V,ax,mmc,s.shape)-2.2)/(hi-2.2),0,1)[::2,::2]; s=s[:s.shape[0]//2*2,:s.shape[1]//2*2]; s=(s[::2,::2]+s[1::2,::2]+s[::2,1::2]+s[1::2,1::2])/4; E=E[:s.shape[0],:s.shape[1]]
        im=Image.fromarray(render(s,E)); im=im.resize((im.width*2//3,im.height*2//3),Image.LANCZOS); ImageDraw.Draw(im).text((6,6),f'{k} ax{ax} {mmc:.0f}mm hi{hi:.1f}',fill=(200,200,200)); row.append(im)
    W=Image.new('RGB',(sum(r.width for r in row),max(r.height for r in row))); x=0
    for r in row: W.paste(r,(x,0)); x+=r.width
    return W
if __name__=='__main__':
    ab=['letgo','ask','imagine','cause','build','break','teach','doubt','IQ']
    from multiprocessing import Pool
    with Pool(4) as p: sheet=p.map(row_for,ab)
    for n,grp in enumerate([sheet[:3],sheet[3:6],sheet[6:]]):
        O=Image.new('RGB',(max(g.width for g in grp),sum(g.height for g in grp))); y=0
        for g in grp: O.paste(g,(0,y)); y+=g.height
        O.save(f'sheet{n}.jpg',quality=88); print(O.size)
