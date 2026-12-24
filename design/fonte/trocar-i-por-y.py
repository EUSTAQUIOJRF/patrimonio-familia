from PIL import Image
import numpy as np, cairocffi as cairo, math
src=Image.open('/mnt/user-data/uploads/2ea8ed55-image.png').convert('RGBA')
a=np.array(src); W0,H0=src.size
dark=(a[...,:3].astype(int).sum(axis=2)<300)&(a[...,3]>128)
sub=dark[:,1472:1590]; ys=np.where(sub.any(axis=1))[0]; ys=ys[(ys>100)&(ys<600)]
T,B=int(ys.min()),int(ys.max())+1
xs=np.where(dark[300,1440:1600])[0]+1440; print('I at row300',xs.min(),xs.max(),'T,B',T,B)
w=int(xs.max()-xs.min()+1)
t=105; k=0.535; Wy=335; XL=1470; cx=XL+Wy/2; XR=XL+Wy
yi=T+(cx-(XL+t))/k; yo=T+(cx-w/2-XL)/k
pts=[(XL,T,10),(XL+t,T,10),(cx,yi,0),(XR-t,T,10),(XR,T,10),(cx+w/2,yo,0),(cx+w/2,B,10),(cx-w/2,B,10),(cx-w/2,yo,0)]
dx=1840-1617; Wn=W0+dx
def rounded(ctx,pts):
    n=len(pts); segs=[]
    for i,(x,y,r) in enumerate(pts):
        px,py,_=pts[i-1]; nx,ny,_=pts[(i+1)%n]
        d1=math.hypot(px-x,py-y); d2=math.hypot(nx-x,ny-y); r=min(r,d1/2,d2/2)
        A=(x+(px-x)/d1*r,y+(py-y)/d1*r); Bp=(x+(nx-x)/d2*r,y+(ny-y)/d2*r)
        segs.append((A,(x,y),Bp))
    ctx.move_to(*segs[0][2])
    for i in range(1,n+1):
        A,C,Bp=segs[i%n]
        ctx.line_to(*A)
        ctx.curve_to(A[0]+(C[0]-A[0])*2/3,A[1]+(C[1]-A[1])*2/3,Bp[0]+(C[0]-Bp[0])*2/3,Bp[1]+(C[1]-Bp[1])*2/3,*Bp)
    ctx.close_path()
surf=cairo.ImageSurface(cairo.FORMAT_ARGB32,Wn,H0); ctx=cairo.Context(surf)
ctx.set_source_rgb(0,21/255,69/255); rounded(ctx,pts); ctx.fill(); surf.flush()
buf=np.frombuffer(surf.get_data(),dtype=np.uint8).reshape(H0,surf.get_stride()//4,4)[:,:Wn].astype(float)
al=buf[...,3:4]/255.0
rgb=np.where(al>0,buf[...,[2,1,0]]/np.maximum(al,1e-6),0)
ypng=Image.fromarray(np.dstack([rgb,buf[...,3:4]]).clip(0,255).astype(np.uint8),'RGBA')
canvas=Image.new('RGBA',(Wn,H0),(0,0,0,0))
canvas.paste(src.crop((0,0,1460,H0)),(0,0))
canvas.paste(src.crop((1600,0,W0,H0)),(1600+dx,0))
canvas=Image.alpha_composite(canvas,ypng)
c=np.array(canvas); c[:130]=0; c[540:]=0; canvas=Image.fromarray(c)
print(canvas.size,canvas.getbbox())
canvas.save('nuvyo-logomarca.png')
bg=Image.new('RGBA',canvas.size,(255,255,255,255)); bg.alpha_composite(canvas); bg.convert('RGB').save('previa.png')
