"""Monta as imagens das lojas (Apple 6.9", 6.3" e Google Play) em PT e EN. Uso: python3 montar.py [saida]"""
import os, sys, math
from playwright.sync_api import sync_playwright
T="/tmp/telas"; OUT=sys.argv[1] if len(sys.argv)>1 else "/tmp/lojas-out"
FORMATOS=[("iphone-6.9pol",1320,2868),("iphone-6.3pol",1206,2622),("android",1080,1920)]
# ---------- textos ----------
L={"pt":{"tag":"Seu patrimônio em evolução","moeda":"R$"},"en":{"tag":"Your wealth, evolving","moeda":"$"}}
S=[ # (arquivo(s), icones, {lang:(linhas,subtítulo)})
 dict(id="01-patrimonio",tela=["patrimonio_dark"],ic=["barras","moeda","globo","alvo"],t={
  "pt":(["Todo o seu","patrimônio","*em um só lugar*"],"Bancos, corretoras e carteira juntos, com a família inteira."),
  "en":(["Your entire","net worth","*in one place*"],"Banks, brokers and portfolio together, for the whole family.")}),
 dict(id="02-ativos",tela=["ativos_dark"],ic=["pizza","carteira","tendencia","estrela"],t={
  "pt":(["Sua carteira,","*sempre organizada*"],"Ações, FIIs, ETFs, exterior, cripto e renda fixa num só lugar."),
  "en":(["Your portfolio,","*always organized*"],"Stocks, REITs, ETFs, crypto and fixed income in one view.")}),
 dict(id="03-lancar",tela=["lancar_dark"],ic=["calendario","moeda","carteira","globo"],t={
  "pt":(["Registre seus saldos","*mês a mês*"],"Em reais ou dólar, por banco e corretora, em poucos toques."),
  "en":(["Log your balances","*month by month*"],"In reais or dollars, by bank and broker, in a few taps.")}),
 dict(id="04-rendimentos",tela=["renda_dark"],ic=["moeda","barras","calendario","tendencia"],t={
  "pt":(["Acompanhe seus","*proventos*"],"Dividendos, JCP e rendimentos mês a mês, com total e média."),
  "en":(["Track your","*dividends and income*"],"Dividends, interest and rental income by month, with totals and averages.")}),
 dict(id="05-metas",tela=["metas_dark"],ic=["alvo","globo","estrela","tendencia"],t={
  "pt":(["Metas com","*vida própria*"],"A meta em dólar acompanha só o que você tem em dólar."),
  "en":(["Goals with a","*life of their own*"],"A dollar goal tracks only the dollars you actually hold.")}),
 dict(id="06-favoritos",tela=["favoritos_dark"],ic=["estrela","tendencia","pizza","moeda"],t={
  "pt":(["Favoritos em","*grupos seus*"],"Crie grupos com o nome que quiser e acompanhe as cotações."),
  "en":(["Favorites in","*your own groups*"],"Create groups with any name and follow their prices.")}),
 dict(id="07-comparar",tela=["comparar_dark"],ic=["balanca","tendencia","barras","alvo"],t={
  "pt":(["Compare ativos","*lado a lado*"],"Preço em 12 meses, desempenho e indicadores de 2 a 5 ativos."),
  "en":(["Compare assets","*side by side*"],"12-month price, performance and indicators for 2 to 5 assets.")}),
 dict(id="08-claro-escuro",tela=["patrimonio_light","patrimonio_dark"],ic=["sol","lua","estrela","barras"],t={
  "pt":(["Claro ou escuro,","*do seu jeito*"],"O app acompanha o seu iPhone, ou você escolhe."),
  "en":(["Light or dark,","*your way*"],"The app follows your phone, or you can choose.")}),
]
PAR=("01-patrimonio","02-ativos")  # as duas primeiras formam uma imagem só
# ---------- peças ----------
ICON={
 "moeda":'<circle cx="12" cy="12" r="9"/><path d="M12 6.5v11M9.2 9.3c0-1.2 1.2-1.9 2.8-1.9s2.8.7 2.8 1.9-1.2 1.6-2.8 1.9-2.8.8-2.8 2 1.2 1.9 2.8 1.9 2.8-.7 2.8-1.9"/>',
 "barras":'<rect x="4" y="12" width="3.6" height="8" rx="1"/><rect x="10.2" y="8" width="3.6" height="12" rx="1"/><rect x="16.4" y="4" width="3.6" height="16" rx="1"/>',
 "globo":'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M4.5 7.5h15M4.5 16.5h15"/>',
 "alvo":'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.2"/><circle cx="12" cy="12" r="1.5" fill="white"/>',
 "pizza":'<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 2.6A9 9 0 0 1 21.4 9H15z"/>',
 "carteira":'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M16 14.5h2.5"/><path d="M6 6l9-3 1.5 3"/>',
 "tendencia":'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
 "estrela":'<path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.2 6.1L12 17l-5.5 2.9 1.2-6.1L3.2 9.6l6.1-.8z"/>',
 "calendario":'<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="8.5" cy="14.5" r="1" fill="white"/><circle cx="12" cy="14.5" r="1" fill="white"/><circle cx="15.5" cy="14.5" r="1" fill="white"/>',
 "balanca":'<path d="M12 4v16M7 20h10M5 8h14"/><path d="M5 8l-3 7a3.2 3.2 0 0 0 6 0zM19 8l-3 7a3.2 3.2 0 0 0 6 0z"/>',
 "sol":'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
 "lua":'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
}
TINT=[("#3b82f6","#1d3fae"),("#22d3b0","#0b7f86"),("#8b5cf6","#4326a8"),("#34d399","#0f7a52")]
def tile(x,y,size,icon,k,rot):
    a,b=TINT[k%4]
    return (f'<div style="position:absolute;left:{x}px;top:{y}px;width:{size}px;height:{size}px;border-radius:{size*.27}px;'
      f'background:linear-gradient(150deg,{a},{b});transform:rotate({rot}deg);border:{max(2,size*.012)}px solid rgba(255,255,255,.28);'
      f'box-shadow:inset 0 {size*.03}px {size*.05}px rgba(255,255,255,.5),inset 0 -{size*.09}px {size*.16}px rgba(0,10,60,.45),0 {size*.2}px {size*.35}px rgba(0,0,20,.5),0 0 {size*.35}px {a}66;display:flex;align-items:center;justify-content:center">'
      f'<svg viewBox="0 0 24 24" width="{size*.56}" height="{size*.56}" fill="none" stroke="white" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 2px 3px rgba(0,0,40,.4))">{ICON[icon]}</svg></div>')
def moedas(x,y,u,rotulo):
    def pilha(cx,cy,n,sc):
        s=""
        for i in range(n):
            yy=cy-i*30*sc
            s+=(f'<g transform="translate({cx} {yy}) scale({sc})"><ellipse cx="0" cy="26" rx="100" ry="36" fill="url(#ouro2)"/><rect x="-100" y="0" width="200" height="26" fill="url(#ouro2)"/>'
                f'<ellipse cx="0" cy="0" rx="100" ry="36" fill="url(#ouro1)" stroke="#fff3b0" stroke-width="3"/><ellipse cx="0" cy="0" rx="76" ry="26" fill="none" stroke="#b8860b" stroke-width="4" opacity=".6"/></g>')
        top=cy-(n-1)*30*sc
        s+=f'<text x="{cx}" y="{top+10*sc}" text-anchor="middle" font-family="Inter" font-weight="800" font-size="{40*sc}" fill="#9a6a00" opacity=".85">{rotulo}</text>'
        return s
    return (f'<svg style="position:absolute;left:{x}px;top:{y}px" width="{560*u}" height="{420*u}" viewBox="0 0 560 420"><defs>'
      '<linearGradient id="ouro1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset=".55" stop-color="#f5b81c"/><stop offset="1" stop-color="#d98e04"/></linearGradient>'
      '<linearGradient id="ouro2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b87504"/><stop offset=".5" stop-color="#e9a812"/><stop offset="1" stop-color="#9a6103"/></linearGradient></defs>'
      f'<g filter="drop-shadow(0 18px 20px rgba(0,0,30,.55))">{pilha(130,360,3,.85)}{pilha(300,380,6,.95)}{pilha(455,350,4,.8)}</g></svg>')
STATUS=('<svg viewBox="0 0 70 14" width="{w}" height="{h}" fill="{c}"><rect x="0" y="9" width="3" height="5" rx="1"/><rect x="5" y="6.5" width="3" height="7.5" rx="1"/><rect x="10" y="4" width="3" height="10" rx="1"/><rect x="15" y="1" width="3" height="13" rx="1"/>'
  '<path d="M27 4.6a8 8 0 0 1 11 0M29 7.2a5 5 0 0 1 7 0" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round"/><circle cx="32.5" cy="10.6" r="1.5"/>'
  '<rect x="44" y="1.5" width="22" height="11" rx="3.2" fill="none" stroke="{c}" stroke-opacity=".5"/><rect x="45.6" y="3.1" width="17" height="7.8" rx="1.9"/><rect x="67" y="5" width="1.8" height="4" rx=".9" opacity=".5"/></svg>')
def celular(img,sw,claro,x,y,rot3d,z=3):
    b=sw*.034; R=sw*.19; ow=sw+2*b; oh=sw*852/393+2*b; cor="#0b1020" if not claro else "#101828"; txt="#fff" if not claro else "#0b1020"
    sb=STATUS.format(w=sw*.2,h=sw*.2*14/70,c=txt)
    return (f'<div style="position:absolute;left:{x}px;top:{y}px;width:{ow}px;height:{oh}px;z-index:{z};transform:{rot3d};transform-style:preserve-3d;filter:drop-shadow(0 {sw*.09}px {sw*.12}px rgba(0,0,25,.6))">'
      f'<div style="position:absolute;inset:0;border-radius:{R}px;background:linear-gradient(135deg,#d7dce8,#6b7384 22%,#1a1f2d 50%,#8d95a8 78%,#e3e7f1);padding:{sw*.007}px">'
      f'<div style="width:100%;height:100%;border-radius:{R-sw*.007}px;background:{cor};padding:{b-sw*.007}px;box-sizing:border-box">'
      f'<div style="position:relative;width:100%;height:100%;border-radius:{R-b}px;overflow:hidden;background:#000">'
      f'<img src="file://{T}/{img}.png" style="width:100%;height:100%;display:block"/>'
      f'<div style="position:absolute;top:{sw*.034}px;left:{sw*.09}px;font:700 {sw*.043}px Inter;color:{txt}">9:41</div>'
      f'<div style="position:absolute;top:{sw*.04}px;right:{sw*.085}px">{sb}</div>'
      f'<div style="position:absolute;top:{sw*.027}px;left:50%;transform:translateX(-50%);width:{sw*.27}px;height:{sw*.078}px;border-radius:{sw*.04}px;background:#000"></div>'
      f'<div style="position:absolute;bottom:{sw*.018}px;left:50%;transform:translateX(-50%);width:{sw*.34}px;height:{sw*.012}px;border-radius:{sw*.01}px;background:{txt};opacity:.75"></div>'
      '</div></div></div></div>')
def fundo(w,h,u,seed,par=False):
    W=w/u; H=h/u; o=seed*140
    return (f'<svg style="position:absolute;left:0;top:0" width="{w}" height="{h}" viewBox="0 0 {W} {H}" preserveAspectRatio="none"><defs>'
      '<linearGradient id="bgA" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#0a1f55"/><stop offset=".45" stop-color="#0a2a6a"/><stop offset="1" stop-color="#050f31"/></linearGradient>'
      '<linearGradient id="verde" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2be3b6"/><stop offset="1" stop-color="#0b9aa6"/></linearGradient>'
      '<linearGradient id="azul" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1f5fe0"/><stop offset="1" stop-color="#0a2a77"/></linearGradient>'
      '<radialGradient id="luz" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#2fe0c0" stop-opacity=".55"/><stop offset="1" stop-color="#2fe0c0" stop-opacity="0"/></radialGradient>'
      f'</defs><rect width="{W}" height="{H}" fill="url(#bgA)"/>'
      f'<circle cx="{W*.18+o}" cy="{H*.32}" r="{W*.48}" fill="url(#luz)" opacity=".5"/>'
      f'<path d="M{W} {H*.0} L{W} {H*.075} A {W*.15} {W*.15} 0 0 1 {W-W*.15} {H*.02} Z" fill="url(#verde)" opacity=".92"/>'
      f'<path d="M0 {H*.74+o*.2} C {W*.2} {H*.68}, {W*.42} {H*.8}, {W*.62} {H*.75} S {W*.9} {H*.66}, {W} {H*.7} L{W} {H} L0 {H} Z" fill="url(#azul)" opacity=".85"/>'
      f'<path d="M0 {H*.83} C {W*.22} {H*.77+o*.1}, {W*.45} {H*.9}, {W*.7} {H*.84} S {W*.95} {H*.8}, {W} {H*.82} L{W} {H} L0 {H} Z" fill="url(#verde)"/>'
      f'<path d="M0 {H*.92} C {W*.3} {H*.87}, {W*.6} {H*.97}, {W} {H*.9} L{W} {H} L0 {H} Z" fill="#0a2a66" opacity=".55"/></svg>')
def html_texto(x,y,largura,u,linhas,sub,lang):
    def fmt(s):
        if s.startswith("*"): return f'<span style="background:linear-gradient(90deg,#3df0c4,#38bdf8);-webkit-background-clip:text;color:transparent">{s.strip("*")}</span>'
        return s
    h="".join(f'<div>{fmt(l)}</div>' for l in linhas)
    return (f'<div style="position:absolute;left:{x}px;top:{y}px;width:{largura}px;color:#fff;font-family:Inter">'
      f'<div style="font-weight:800;font-size:{112*u}px;line-height:1.05;letter-spacing:-{2*u}px;text-shadow:0 {4*u}px {16*u}px rgba(0,0,30,.35)">{h}</div>'
      f'<div style="margin-top:{34*u}px;font-weight:500;font-size:{44*u}px;line-height:1.28;color:#cfe0ff;max-width:{1000*u}px">{sub}</div></div>')
def cabecalho(x,y,u,lang):
    return (f'<div style="position:absolute;left:{x}px;top:{y}px;display:flex;align-items:center;gap:{26*u}px;font-family:Inter">'
      f'<img src="file://{T}/icone.png" style="width:{150*u}px;height:{150*u}px;border-radius:{34*u}px;box-shadow:0 {8*u}px {24*u}px rgba(0,0,30,.5),0 0 0 {2*u}px rgba(255,255,255,.25)"/>'
      f'<div><img src="file://{T}/logo-clara.svg" style="height:{62*u}px;display:block"/>'
      f'<div style="margin-top:{12*u}px;font-weight:500;font-size:{36*u}px;color:#bcd6ff">{L[lang]["tag"]}</div></div></div>')
def lado(ox,w,h,u,s,lang,k,pos):
    """Uma capa individual com origem horizontal ox. pos = 'esq'|'dir' (lado dos ícones)."""
    linhas,sub=s["t"][lang]; n=len(linhas)
    x0=100*u; yt=330*u; th=n*118*u+34*u+2*58*u
    topo=yt+th+60*u
    base=h-95*u
    sw=min(800*u,((base-topo)*(1.0 if h/w<2.3 else .97))/ (852/393+.18)*1.0)
    sw=max(sw,430*u); ow=sw*1.068; oh=sw*852/393+sw*.068
    cx=ox+w*(0.60 if pos=="esq" else 0.42)
    px=cx-ow/2; py=min(topo, base-oh*1.0)
    if len(s["tela"])==1:
        rot=f"perspective({sw*4}px) rotateZ({-8 if pos=='esq' else 8}deg) rotateY({-10 if pos=='esq' else 10}deg) rotateX(3deg)"
        ph=celular(s["tela"][0],sw,False,px,py,rot)
    else:
        sw2=sw*.82; ow2=sw2*1.068
        ph=(celular(s["tela"][0],sw2,True,ox+w*.04+0,py+oh*.1,f"perspective({sw*4}px) rotateZ(-9deg) rotateY(-9deg)",2)+
            celular(s["tela"][1],sw2,False,ox+w-ow2-w*.04,py+oh*.02,f"perspective({sw*4}px) rotateZ(7deg) rotateY(9deg)",3))
    # ícones numa coluna curva
    ts=150*u; col=[]; dash=[]
    ix=ox+(60*u if pos=="esq" else w-60*u-ts); y0=py+oh*.12; dy=(oh*.62)/3
    pts=[]
    for i,ic in enumerate(s["ic"]):
        off=[0,-26,10,-30][i]*u*(1 if pos=="esq" else -1)
        x=ix+off; y=y0+i*dy; pts.append((x+ts/2,y+ts/2)); col.append(tile(x,y,ts,ic,i+k,[-8,6,-4,9][i]))
    d="M"+" ".join(f"{px_:.1f},{py_:.1f}" for px_,py_ in pts[:1])
    for a,b in zip(pts,pts[1:]): d+=f" C {a[0]-90*u:.1f},{a[1]+(b[1]-a[1])*.3:.1f} {b[0]-90*u:.1f},{a[1]+(b[1]-a[1])*.7:.1f} {b[0]:.1f},{b[1]:.1f}"
    trilha=f'<svg style="position:absolute;left:0;top:0;z-index:1" width="{ox+w}" height="{h}"><path d="{d}" fill="none" stroke="#5ff0d0" stroke-opacity=".75" stroke-width="{4*u}" stroke-dasharray="{14*u} {16*u}" stroke-linecap="round"/></svg>'
    moeda=moedas(ox+(w-520*u if pos=="esq" else -60*u),h-380*u,u,L[lang]["moeda"]) if True else ""
    return (cabecalho(ox+x0,115*u,u,lang)+html_texto(ox+x0,yt,w-2*x0,u,linhas,sub,lang)+trilha+"".join(col)+ph+
            f'<div style="position:absolute;left:0;top:0;z-index:5;pointer-events:none">{moeda}</div>')
def pagina(w,h,corpo,largura):
    return f'<!doctype html><meta charset="utf-8"><body style="margin:0;background:#050f31"><div style="position:relative;width:{largura}px;height:{h}px;overflow:hidden">{corpo}</div>'
def montar():
    os.makedirs(OUT,exist_ok=True); total=0
    with sync_playwright() as p:
        b=p.chromium.launch()
        for fmt,w,h in FORMATOS:
            u=w/1320
            for lang in ("pt","en"):
                d=f"{OUT}/{lang}/{fmt}"; os.makedirs(d,exist_ok=True)
                # par casado (01+02)
                s1,s2=S[0],S[1]
                corpo=fundo(2*w,h,u,1,True)+lado(0,w,h,u,s1,lang,0,"esq")+lado(w,w,h,u,s2,lang,2,"dir")
                pg=b.new_page(viewport={"width":2*w,"height":h}); open("/tmp/par.html","w").write(pagina(w,h,corpo,2*w)); pg.goto("file:///tmp/par.html"); pg.wait_for_timeout(500)
                pg.screenshot(path=f"{d}/01-patrimonio.png",clip={"x":0,"y":0,"width":w,"height":h})
                pg.screenshot(path=f"{d}/02-ativos.png",clip={"x":w,"y":0,"width":w,"height":h}); pg.close(); total+=2
                for k,s in enumerate(S[2:],start=2):
                    corpo=fundo(w,h,u,k)+lado(0,w,h,u,s,lang,k,"esq" if k%2==0 else "dir")
                    pg=b.new_page(viewport={"width":w,"height":h}); open("/tmp/um.html","w").write(pagina(w,h,corpo,w)); pg.goto("file:///tmp/um.html"); pg.wait_for_timeout(400)
                    pg.screenshot(path=f"{d}/{s['id']}.png"); pg.close(); total+=1
        b.close()
    print("imagens:",total)
if __name__=="__main__": montar()
