import re, subprocess
import assets as A
from PIL import Image
clara=open('logomarca-clara.svg').read()
vb=re.search(r'viewBox="([^"]+)"',clara).group(1)
inner=re.search(r'<svg[^>]*>(.*)</svg>',clara,re.S).group(1)
inner=re.sub(r'<title>.*?</title>','',inner)
# ids do wordmark não colidem com os do símbolo (fita/cauda x b0..sw..)
vx,vy,vw,vh=[float(v) for v in vb.split()]
ww=470; hh=ww*vh/vw
sc=0.74; tx=528-116*sc; ty=34-131*sc
bg=('<defs><linearGradient id="gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c4878"/><stop offset="0.4" stop-color="#061a48"/><stop offset="1" stop-color="#020b34"/></linearGradient>'
    '<radialGradient id="gb" cx="1024" cy="0" r="720" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#47a09a" stop-opacity="0.8"/><stop offset="0.55" stop-color="#2f7c8a" stop-opacity="0.3"/><stop offset="1" stop-color="#1f5c80" stop-opacity="0"/></radialGradient></defs>')
svg=(f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500"><defs>{A.sym_defs()}<defs>'.replace('<defs>{','<defs>')[:0]+
     f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">{bg}<defs>{A.sym_defs()}</defs>'
     '<rect width="1024" height="500" fill="url(#gf)"/><rect width="1024" height="500" fill="url(#gb)"/>'
     f'<g transform="translate({tx:.1f} {ty:.1f}) scale({sc})">{A.sym_body()}</g>'
     f'<svg x="64" y="150" width="{ww}" height="{hh:.0f}" viewBox="{vb}">{inner}</svg>'
     '<text x="68" y="298" font-family="DM Sans, Fira Sans, sans-serif" font-weight="500" font-size="31" fill="#d6ecff">Seu patrimônio em evolução</text>'
     '</svg>')
svg=svg[svg.index('<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">'):]
open('destaque.svg','w').write(svg)
subprocess.run(['rsvg-convert','-w','1024','-h','500','destaque.svg','-o','destaque.png'],check=True)
Image.open('destaque.png').convert('RGB').save('destaque.png')
print(Image.open('destaque.png').size)
