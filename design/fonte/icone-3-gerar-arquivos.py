import json, subprocess, numpy as np, cv2
from PIL import Image
D=json.load(open('dados.json'))
def stops(l): return ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o,c in l)
def sym_defs():
    d=''
    for n,b in enumerate(D['bars']):
        d+=f'<linearGradient id="b{n}" gradientUnits="userSpaceOnUse" x1="0" y1="{b["y0"]}" x2="0" y2="{b["y1"]}">{stops(b["stops"])}</linearGradient>'
    s=D['sw']
    d+=f'<linearGradient id="sw" gradientUnits="userSpaceOnUse" x1="{s["p0"][0]:.0f}" y1="{s["p0"][1]:.0f}" x2="{s["p1"][0]:.0f}" y2="{s["p1"][1]:.0f}">{stops(s["stops"])}</linearGradient>'
    d+='<linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="250" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.3" stop-color="#fff" stop-opacity="0.06"/><stop offset="0.6" stop-color="#fff" stop-opacity="0.33"/><stop offset="1" stop-color="#fff" stop-opacity="1"/></linearGradient>'
    d+='<mask id="mfade" maskUnits="userSpaceOnUse" x="-40" y="0" width="900" height="820"><rect x="-40" y="0" width="900" height="820" fill="url(#fade)"/></mask>'
    return d
def sym_body(mono=False):
    out=''
    for n,b in enumerate(D['bars']):
        out+=f'<path d="{b["d"]}" fill="{"#fff" if mono else f"url(#b{n})"}"/>'
    s=D['sw']
    out+=f'<g mask="url(#mfade)" fill="{"#fff" if mono else "url(#sw)"}"><path d="{s["d"]}"/><path d="{s["ext"]}"/></g>'
    return out
BG_DEFS=('<linearGradient id="fundo" gradientUnits="userSpaceOnUse" x1="0" y1="-25" x2="0" y2="830"><stop offset="0" stop-color="#1c4878"/><stop offset="0.35" stop-color="#061a48"/><stop offset="0.62" stop-color="#030f38"/><stop offset="1" stop-color="#020b34"/></linearGradient>'
 '<radialGradient id="brilho" gradientUnits="userSpaceOnUse" cx="842" cy="40" r="560"><stop offset="0" stop-color="#47a09a" stop-opacity="0.85"/><stop offset="0.55" stop-color="#2f7c8a" stop-opacity="0.35"/><stop offset="1" stop-color="#1f5c80" stop-opacity="0"/></radialGradient>')
def svg(w,h,vb,inner): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{vb}"><defs>{BG_DEFS}{sym_defs()}</defs>{inner}</svg>'
def render(path,svgtxt,size):
    open(path+'.svg','w').write(svgtxt)
    subprocess.run(['rsvg-convert','-w',str(size),'-h',str(size),path+'.svg','-o',path],check=True)
BGR='<rect x="-60" y="-60" width="1000" height="940" fill="url(#fundo)"/><rect x="-60" y="-60" width="1000" height="940" fill="url(#brilho)"/>'
# 1) icone completo, tela cheia (1024) sem transparência
s=1024/842; ty=(1024-802*s)/2
full=svg(1024,1024,'0 0 1024 1024',f'<g transform="translate(0 {ty:.2f}) scale({s:.4f})">{BGR}{sym_body()}</g>')
render('out_icon.png',full,1024)
Image.open('out_icon.png').convert('RGB').save('out_icon.png')
# 2) medir o símbolo (visível) em coordenadas do desenho
big=svg(1684,1604,'-421 -401 1684 1604',sym_body()); open('m.svg','w').write(big)
subprocess.run(['rsvg-convert','-w','1684','-h','1604','m.svg','-o','m.png'],check=True)
al=np.array(Image.open('m.png'))[...,3]
ys,xs=np.where(al>200); pts=np.stack([xs-421,ys-401],1).astype(np.float32)
(cx,cy),r=cv2.minEnclosingCircle(pts); print('centro',cx,cy,'raio',r)
x0,y0,x1,y1=pts[:,0].min(),pts[:,1].min(),pts[:,0].max(),pts[:,1].max(); print('bbox',x0,y0,x1,y1)
def sym_canvas(rtarget,mono=False,bgfn=''):
    sc=rtarget/r
    return svg(1024,1024,'0 0 1024 1024',f'{bgfn}<g transform="translate({512-cx*sc:.2f} {512-cy*sc:.2f}) scale({sc:.4f})">{sym_body(mono)}</g>')
render('out_adaptive.png',sym_canvas(335),1024)
render('out_mono.png',sym_canvas(335,True),1024)
render('out_splash.png',sym_canvas(400),1024)
render('out_fundo.png',svg(1024,1024,'0 0 1024 1024',f'<g transform="translate(0 {ty:.2f}) scale({s:.4f})">{BGR}</g>'),1024)
Image.open('out_fundo.png').convert('RGB').save('out_fundo.png')
Image.open('out_icon.png').resize((96,96),Image.LANCZOS).save('out_favicon.png')
# 3) símbolo isolado (recorte justo com margem)
m=60
open('out_simbolo.svg','w').write(svg(int(x1-x0+2*m),int(y1-y0+2*m),f'{x0-m:.0f} {y0-m:.0f} {x1-x0+2*m:.0f} {y1-y0+2*m:.0f}',sym_body()))
open('out_icone.svg','w').write(full)
