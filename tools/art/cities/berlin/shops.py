import numpy as np
from PIL import Image, ImageFilter
im=Image.open('assets/buildings/shops.webp').convert('RGB'); A=np.asarray(im).astype(float).copy(); k=2048/1400
def R(*v): return [round(x*k) for x in v]
def coons(x0,y0,x1,y1):
    x0,y0,x1,y1=R(x0,y0,x1,y1); h,w=y1-y0,x1-x0; u=np.linspace(0,1,w)[None,:,None]; v=np.linspace(0,1,h)[:,None,None]
    t,b=A[y0-1:y0,x0:x1],A[y1:y1+1,x0:x1]; l,r=A[y0:y1,x0-1:x0],A[y0:y1,x1:x1+1]
    c=(1-v)*t+v*b+(1-u)*l+u*r-((1-u)*(1-v)*A[y0-1,x0-1]+u*(1-v)*A[y0-1,x1]+(1-u)*v*A[y1,x0-1]+u*v*A[y1,x1]); A[y0:y1,x0:x1]=c
def mirror(x0,y0,x1,y1,axis,ramp=6):
    x0,y0,x1,y1=R(x0,y0,x1,y1); ax=round(axis*k); xs=np.clip(ax-np.arange(x0,x1),0,2047); xs=np.maximum(xs,1024); A[y0:y1,x0:x1]=A[y0:y1][:,xs].copy()
# toy shop and fashion: the left side, mirrored
mirror(1210,440,1397,630,2100)
keep=A.copy()
def down(x0,x1,ysrc,yend,amp=5):
    X0,X1=R(x0,x1); ys,ye=R(ysrc,yend); base=A[ys-6:ys].mean(0)
    for x in range(X0,X1):
        e=ye+int(amp*(np.sin(x*.21)+np.sin(x*.083)*1.4)); A[ys:e,x]=base[x]
mirror(1214,1130,1397,1322,2100)
x0,y0,x1,y1=R(1214,1130,1397,1322); P=A[y0:y1,x0:x1]; m=(P[...,0]>P[...,1]*1.32)&(P[...,0]<150); m[:, :R(8)[0]]=False; m[R(158)[0]:]=False
P[m]=P[m][:,[1,0,2]]*[1,.75,1.1]
for x in range(*R(1190,1214)): A[R(1262)[0]:R(1317)[0],x]=A[R(1262)[0]:R(1317)[0],R(1186)[0]]
# flower shop
X0,X1,Y0,Y1=R(158,543,792,878); yy,xx=np.mgrid[Y0:Y1,X0:X1]; u=(xx-X0)/(X1-X0)-.5; v=(yy-Y0)/(Y1-Y0)-.5
F=np.stack([np.ones_like(u),u,v,u*u,v*v,u*v,u**4,u*u*v],-1); W=A[Y0:Y1,X0:X1]; ok=np.ones(u.shape,bool)
for x0,y0,x1,y1 in [(188,808,270,878),(308,808,392,878),(430,808,512,878),(158,850,212,878),(488,850,543,878),(275,850,310,878),(395,850,440,878)]:
    a0,a1,b0,b1=R(x0,x1,y0,y1); ok[max(0,b0-Y0):b1-Y0,max(0,a0-X0):a1-X0]=False
co,*_=np.linalg.lstsq(F[ok],W[ok],rcond=None); fit=F@co; print('fit err',np.abs(fit-W)[ok].mean())
for x0,y0,x1,y1,man in [(190,810,268,877,0),(310,810,390,877,1),(432,810,510,877,0)]:
    a0,a1,b0,b1=R(x0,x1,y0,y1); w=np.ones((b1-b0,a1-a0)); e=8
    for i in range(e):
        w[i]*=i/e; w[-1-i]*=i/e; w[:,i]*=i/e; w[:,-1-i]*=i/e
    if man:
        mx=(np.arange(a0,a1)-359*k)/(15*k); my=(np.arange(b0,b1)-866*k)/(18.5*k); w[(mx[None]**2+my[:,None]**2)<1]=0
    A[b0:b1,a0:a1]=A[b0:b1,a0:a1]*(1-w[...,None])+fit[b0-Y0:b1-Y0,a0-X0:a1-X0]*w[...,None]
down(140,212,848,908); down(488,562,848,908)
for x0,x1 in ((138,214),(486,564)):
    a0,a1,b0,b1=R(x0,x1,893,925); P=A[b0:b1,a0:a1]; q=P.max(-1); lo=P.min(-1); m=(lo>120)&(np.arange(b0,b1)[:,None]>912*k); P[m]=[28,52,24]
Image.fromarray(np.clip(A,0,255).astype('uint8')).save('assets/cities/berlin/shops.webp',quality=82,method=6)
Image.open('assets/cities/berlin/shops.webp').resize((1400,1400)).crop((0,700,1400,1400)).save('/tmp/s/shopsb.jpg')
Image.open('assets/cities/berlin/signs.webp').resize((1000,1000)).save('/tmp/s/signsb.jpg')
