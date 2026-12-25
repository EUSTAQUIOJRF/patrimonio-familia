import numpy as np, cv2, potrace, json
from PIL import Image
K=2
im=Image.open('/home/claude/patrimonio-familia/design/nuvyo-logomarca.png').convert('RGBA')
W0,H0=im.size
a=np.array(im).astype(np.float32)
big=cv2.resize(a,(W0*K,H0*K),interpolation=cv2.INTER_CUBIC)
al=cv2.GaussianBlur(big[...,3],(0,0),K*0.7)/255
rgb=big[...,:3]
navy=np.array([0,21,69],np.float32)
dist=np.linalg.norm(rgb-navy,axis=2)
sil=(al>0.5)
rib=(al>0.9)&(dist>32)
rib=cv2.morphologyEx(rib.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5*K,5*K),np.uint8))
rib=cv2.morphologyEx(rib,cv2.MORPH_CLOSE,np.ones((5*K,5*K),np.uint8)).astype(bool)
rib=(cv2.GaussianBlur(rib.astype(np.float32),(0,0),K*2.0)>0.5)
n,lab,st,_=cv2.connectedComponentsWithStats(rib.astype(np.uint8),connectivity=8)
big_i=1+int(np.argmax(st[1:,4])); rib=(lab==big_i)
print('ribbon bbox',st[big_i][:4]/K,'area',st[big_i][4]/K/K)
yy,xx=np.mgrid[0:H0*K,0:W0*K]/K
Rr,Gg,Bb=rgb[...,0],rgb[...,1],rgb[...,2]
tail=rib&(Gg<0.82*Bb)&(xx>340)
tail=cv2.morphologyEx(tail.astype(np.uint8),cv2.MORPH_OPEN,np.ones((7*K,7*K),np.uint8)).astype(bool)
sil1=cv2.dilate(sil.astype(np.uint8),np.ones((3*K,3*K),np.uint8)).astype(bool)
tail=cv2.dilate(tail.astype(np.uint8),np.ones((5*K,5*K),np.uint8)).astype(bool)&sil1&(rib|cv2.dilate(rib.astype(np.uint8),np.ones((5*K,5*K),np.uint8)).astype(bool))
main=rib&~tail
main=cv2.dilate(main.astype(np.uint8),np.ones((5*K,5*K),np.uint8)).astype(bool)&sil1&cv2.dilate(rib.astype(np.uint8),np.ones((5*K,5*K),np.uint8)).astype(bool)
def trace(mask,ts=30):
    bm=potrace.Bitmap(~mask.astype(bool))
    pl=bm.trace(turdsize=ts*K*K//4,turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY,alphamax=1.0,opticurve=True,opttolerance=0.4)
    f=lambda p:f"{p.x/K:.1f},{p.y/K:.1f}"; d=[]
    for c in pl:
        d.append('M'+f(c.start_point))
        for s in c.segments:
            d.append('L'+f(s.c)+' L'+f(s.end_point) if s.is_corner else 'C'+f(s.c1)+' '+f(s.c2)+' '+f(s.end_point))
        d.append('Z')
    return ' '.join(d)
hexc=lambda c:'#%02x%02x%02x'%tuple(int(round(v)) for v in c)
def grad(mask,gid,nb=9):
    er=cv2.erode(mask.astype(np.uint8),np.ones((7*K,7*K),np.uint8)).astype(bool)
    ys,xs=np.where(er if er.sum()>500 else mask)
    px,py=xs/K,ys/K
    # eixo principal por PCA
    c=np.array([px.mean(),py.mean()]); u,s,vt=np.linalg.svd(np.stack([px-c[0],py-c[1]],1),full_matrices=False)
    ax=vt[0]; 
    if ax[0]<0: ax=-ax
    t=(px-c[0])*ax[0]+(py-c[1])*ax[1]; t0,t1=np.percentile(t,1),np.percentile(t,99)
    cols=rgb[ys,xs]; stops=[]
    for k in np.linspace(0,1,nb):
        tt=t0+(t1-t0)*k; sel=np.abs(t-tt)<(t1-t0)*0.06
        if sel.sum()>20: stops.append((k,cols[sel].mean(axis=0)))
    p0=c+ax*t0; p1=c+ax*t1
    return f'<linearGradient id="{gid}" gradientUnits="userSpaceOnUse" x1="{p0[0]:.0f}" y1="{p0[1]:.0f}" x2="{p1[0]:.0f}" y2="{p1[1]:.0f}">'+''.join(f'<stop offset="{k:.2f}" stop-color="{hexc(c_)}"/>' for k,c_ in stops)+'</linearGradient>'
defs=grad(main,'fita')+grad(tail,'cauda',6)
x0,y0,x1,y1=[int(v) for v in (lambda b:(b[0]/K,b[1]/K,(b[0]+b[2])/K,(b[1]+b[3])/K))(cv2.boundingRect(sil.astype(np.uint8)))]
m=40
vb=f'{x0-m} {y0-m} {x1-x0+2*m} {y1-y0+2*m}'
body=f'<path d="{trace(sil)}" fill="#001545"/><path d="{trace(tail)}" fill="url(#cauda)"/><path d="{trace(main)}" fill="url(#fita)"/>'
svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{x1-x0+2*m}" height="{y1-y0+2*m}"><title>Nuvyo</title><defs>{defs}</defs>{body}</svg>'
open('logomarca.svg','w').write(svg); print(len(svg),vb)
