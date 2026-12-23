import numpy as np,re,sys
def read(p):
    b=open(p,'rb').read(); i=b.index(b'\n\n')+2; j=b.index(b'\n',i); m=re.match(rb'-Y (\d+) \+X (\d+)',b[i:j]); h,w=int(m[1]),int(m[2]); d=np.frombuffer(b,np.uint8,offset=j+1); o=np.zeros((h,w,4),np.uint8); k=0
    for y in range(h):
        assert d[k]==2 and d[k+1]==2; k+=4
        for c in range(4):
            x=0
            while x<w:
                n=int(d[k]);k+=1
                if n>128: o[y,x:x+n-128,c]=d[k];k+=1;x+=n-128
                else: o[y,x:x+n,c]=d[k:k+n];k+=n;x+=n
    return o[...,:3].astype(np.float32)*np.exp2(o[...,3:].astype(np.float32)-136)
def write(p,a):
    h,w,_=a.shape; m=np.maximum(a.max(2),1e-9); f,e=np.frexp(m); s=f*256/m; r=np.zeros((h,w,4),np.uint8); r[...,:3]=np.clip(a*s[...,None],0,255); r[...,3]=np.clip(e+128,0,255)
    out=[b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y %d +X %d\n'%(h,w)]
    for y in range(h):
        out.append(bytes([2,2,w>>8,w&255]))
        for c in range(4):
            l=r[y,:,c]; x=0
            while x<w:
                n=min(128,w-x); 
                run=1
                while x+run<w and run<127 and l[x+run]==l[x]: run+=1
                if run>3: out.append(bytes([128+run,int(l[x])])); x+=run
                else:
                    e2=x
                    while e2<w and e2-x<128 and not (e2+3<w and l[e2]==l[e2+1]==l[e2+2]==l[e2+3]): e2+=1
                    e2=max(e2,x+1); out.append(bytes([e2-x])+l[x:e2].tobytes()); x=e2
    open(p,'wb').write(b''.join(out))
