import numpy as np, cv2, potrace, json
from PIL import Image
K=4
lab=np.load('lab4.npy'); big=np.load('big.npy').astype(float)
def trace(mask):
    bm=potrace.Bitmap(~mask.astype(bool))
    pl=bm.trace(turdsize=40*K,turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY,alphamax=1.0,opticurve=True,opttolerance=0.5)
    f=lambda p:f"{p.x/K:.1f},{p.y/K:.1f}"
    d=[]
    for c in pl:
        d.append('M'+f(c.start_point))
        for s in c.segments:
            d.append('L'+f(s.c)+' L'+f(s.end_point) if s.is_corner else 'C'+f(s.c1)+' '+f(s.c2)+' '+f(s.end_point))
        d.append('Z')
    return ' '.join(d)
def hexc(c): return '#%02x%02x%02x'%tuple(int(round(v)) for v in c)
_c=json.load(open('comps.json')); SW,BARS=_c['sw'],_c['bars']
# --- bars: vertical gradient sampled per band
defs=[];body=[];D={'bars':[]}
for n,i in enumerate(BARS):
    mk=(lab==i); ys,xs=np.where(mk); y0,y1=ys.min()/K,ys.max()/K
    stops=[];sd=[]
    for t in np.linspace(0,1,7):
        ya=y0+(y1-y0)*max(t-0.07,0); yb=y0+(y1-y0)*min(t+0.07,1)
        sel=mk.copy(); sel[:int(ya*K)]=0; sel[int(yb*K):]=0
        # evita as bordas: erode
        sel=cv2.erode(sel.astype(np.uint8),np.ones((9,9),np.uint8)).astype(bool)
        c=big[sel].mean(axis=0) if sel.any() else big[mk].mean(axis=0)
        stops.append(f'<stop offset="{t:.2f}" stop-color="{hexc(c)}"/>'); sd.append([round(float(t),2),hexc(c)])
    D['bars'].append({'d':trace(mk),'y0':round(float(y0)),'y1':round(float(y1)),'stops':sd})
    defs.append(f'<linearGradient id="b{n}" gradientUnits="userSpaceOnUse" x1="0" y1="{y0:.0f}" x2="0" y2="{y1:.0f}">{"".join(stops)}</linearGradient>')
    body.append(f'<path d="{trace(mk)}" fill="url(#b{n})"/>')
# --- swoosh
mk=(lab==SW).copy(); mk[:,:150*K]=False
p0=np.array([82.,650.]); p1=np.array([745.,200.])
ax=p1-p0; L=ax@ax
ys,xs=np.where(mk); tt=((xs/K-p0[0])*ax[0]+(ys/K-p0[1])*ax[1])/L
er=cv2.erode(mk.astype(np.uint8),np.ones((9,9),np.uint8)).astype(bool)
ys2,xs2=np.where(er); tt2=((xs2/K-p0[0])*ax[0]+(ys2/K-p0[1])*ax[1])/L
cols=big[ys2,xs2]
stops=[];last=None
for t in np.linspace(0.0,1.0,11):
    sel=np.abs(tt2-t)<0.05
    if sel.sum()<50: continue
    c=cols[sel].mean(axis=0); 
    if t<0.2 and last is not None: c=last if False else c
    stops.append((t,c))
# primeiras cores já estão misturadas com o fundo: usa a cor do 1º ponto onde a curva é opaca (x>=170)
opq=[(t,c) for t,c in stops if t>=0.15]
c0=opq[0][1]
stops=[(0.0,c0)]+[(t,c) for t,c in stops if t>=0.15]
defs.append(f'<linearGradient id="sw" gradientUnits="userSpaceOnUse" x1="{p0[0]:.0f}" y1="{p0[1]:.0f}" x2="{p1[0]:.0f}" y2="{p1[1]:.0f}">'+''.join(f'<stop offset="{t:.2f}" stop-color="{hexc(c)}"/>' for t,c in stops)+'</linearGradient>')
defs.append('<linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="250" y2="0"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>')
defs.append('<mask id="mfade" maskUnits="userSpaceOnUse" x="-40" y="0" width="900" height="820"><rect x="-40" y="0" width="900" height="820" fill="url(#fade)"/></mask>')
# extensão para a esquerda
xcut=150*K
top=np.array([np.where(mk[:,x])[0].min() for x in range(xcut+2*K,xcut+90*K,K)])/K
bot=np.array([np.where(mk[:,x])[0].max() for x in range(xcut+2*K,xcut+90*K,K)])/K
xs_=np.arange(len(top))*1.0
st=np.polyfit(xs_,top,1)[0]; sb=np.polyfit(xs_,bot,1)[0]
xl=-40; dx=(152-xl)
ext=f'M153,{top[0]:.1f} L{xl},{top[0]-st*dx:.1f} L{xl},{bot[0]-sb*dx:.1f} L153,{bot[0]:.1f} Z'
sw=f'<g mask="url(#mfade)" fill="url(#sw)"><path d="{trace(mk)}"/><path d="{ext}"/></g>'
bg_defs=('<linearGradient id="fundo" gradientUnits="userSpaceOnUse" x1="0" y1="-25" x2="0" y2="830">'
 '<stop offset="0" stop-color="#1c4878"/><stop offset="0.35" stop-color="#061a48"/><stop offset="0.62" stop-color="#030f38"/><stop offset="1" stop-color="#020b34"/></linearGradient>'
 '<radialGradient id="brilho" gradientUnits="userSpaceOnUse" cx="842" cy="40" r="560"><stop offset="0" stop-color="#47a09a" stop-opacity="0.85"/><stop offset="0.55" stop-color="#2f7c8a" stop-opacity="0.35"/><stop offset="1" stop-color="#1f5c80" stop-opacity="0"/></radialGradient>')
D['sw']={'d':trace(mk),'ext':ext,'p0':[float(p0[0]),float(p0[1])],'p1':[float(p1[0]),float(p1[1])],'stops':[[round(float(t),2),hexc(c)] for t,c in stops]}
json.dump(D,open('dados.json','w'))
open('simbolo_defs.txt','w').write(''.join(defs))
sim=''.join(body)+sw
open('simbolo_body.txt','w').write(sim)
s=1024/842; ty=(1024-802*s)/2
svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs>{bg_defs}{"".join(defs)}</defs><g transform="translate(0 {ty:.2f}) scale({s:.4f})"><rect x="-20" y="-40" width="890" height="880" fill="url(#fundo)"/><rect x="-20" y="-40" width="890" height="880" fill="url(#brilho)"/>{sim}</g></svg>'
open('icone.svg','w').write(svg); print(len(svg))
