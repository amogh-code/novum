import numpy as np
# CIE 1931 colour matching functions, multi-lobe Gaussian fit (Wyman, Sloan, Shirley 2013)
def g(x,m,s1,s2): s=np.where(x<m,s1,s2); return np.exp(-.5*((x-m)*s)**2)
def cmf(l):
    X=1.056*g(l,599.8,.0264,.0323)+.362*g(l,442.0,.0624,.0374)-.065*g(l,501.1,.0490,.0382)
    Y=.821*g(l,568.8,.0213,.0247)+.286*g(l,530.9,.0613,.0322)
    Z=1.217*g(l,437.0,.0845,.0278)+.681*g(l,459.0,.0385,.0725)
    return np.stack([X,Y,Z],1)
def d65ish(l):  # Planck 6500K normalised, close enough to daylight for this purpose
    lm=l*1e-9; return 1/(lm**5*(np.exp(1.4388e-2/(lm*6500))-1))*1e-30
def lut(n=1024,gmax=2600.):
    l=np.arange(380,731,2.); C=cmf(l); S=d65ish(l); S/=S.max(); G=np.linspace(0,gmax,n)
    I=np.sin(np.pi*G[:,None]/l[None])**2
    XYZ=(I*S)@C/((S@C)[1])
    M=np.array([[3.2406,-1.5372,-.4986],[-.9689,1.8758,.0415],[.0557,-.2040,1.0570]])
    W=((S@C)/((S@C)[1])); rgbw=M@W
    rgb=XYZ@M.T/rgbw  # white-balance to the lamp
    # gamut: pull towards grey of same luminance only as far as needed
    Y=XYZ[:,1:2]; mn=rgb.min(1,keepdims=True); t=np.where(mn<0,Y/(Y-mn+1e-9),1); rgb=Y+(rgb-Y)*t
    return G,np.clip(rgb,0,None)
def enc(x): x=np.clip(x,0,1); return np.where(x<=.0031308,12.92*x,1.055*x**(1/2.4)-.055)
if __name__=='__main__':
    from PIL import Image
    G,r=lut(); a=enc(r); im=(np.repeat(a[None],120,0)*255).astype(np.uint8); Image.fromarray(im).save('lut.png'); print(r.max(0))
