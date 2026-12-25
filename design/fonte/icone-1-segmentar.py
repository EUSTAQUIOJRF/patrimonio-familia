from PIL import Image
import numpy as np, cv2, potrace, json
K=4
base=Image.open('/mnt/user-data/uploads/0baa904a-image.jpg').convert('RGB').crop((73,139,494,540))
big=np.array(base.resize((842*K,802*K),Image.LANCZOS)).astype(np.float32)
big=cv2.GaussianBlur(big,(0,0),K*0.6)
R,G,B=big[...,0],big[...,1],big[...,2]
H,W=G.shape
white=((R>225)&(G>225)&(B>225)).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(white,connectivity=4)
outside=np.zeros_like(white)
for i in range(1,n):
    x,y,w,h,a=st[i]
    if x==0 or y==0 or x+w==W or y+h==H: outside[lab==i]=1
outside=cv2.dilate(outside,np.ones((9*K//2,9*K//2),np.uint8))
S=G+0.5*R
yy=(np.arange(H)[:,None]*np.ones((1,W)))/K; xx=(np.ones((H,1))*np.arange(W)[None,:])/K
glow=(yy<430)&(xx>560)
ms=(((S>60)&(yy>=200))|((S>120)&(yy<200)))&(outside==0)
mg=np.where(glow,(R>95),ms)&(outside==0)
barras=ms&(xx<645)&(xx>100)&(yy>160)&(yy<620)
m=mg|barras
m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
n,lab,st,cen=cv2.connectedComponentsWithStats(m,connectivity=8)
comps=[(i,st[i]) for i in range(1,n) if st[i,4]>800*K*K/4]
comps.sort(key=lambda c:c[1][0])
for i,s in comps: print(i,[v/K for v in s[:4]],s[4]/K/K)
big_=max(comps,key=lambda c:c[1][4])[0]
bars=sorted([i for i,s_ in comps if i!=big_ and 85<=s_[2]/K<=120 and s_[3]/K>140],key=lambda i:st[i][0])
print('swoosh',big_,'bars',bars)
json.dump({'sw':int(big_),'bars':[int(b) for b in bars]},open('comps.json','w'))
np.save('lab4.npy',lab.astype(np.int32)); np.save('big.npy',big.astype(np.uint8))
