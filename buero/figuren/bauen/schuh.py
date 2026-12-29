# Weisse Schuhe auf hellem Grund: Umriss neu bestimmen
import cv2,numpy as np
o=[]
for n in('ich','schnitt','shorts'):
  for v in('vorn','hinten'):
    f=f'ans/{n}_{v}.png'; a=cv2.imread(f,-1); h,w=a.shape[:2]; L=cv2.cvtColor(a[...,:3].astype('f4')/255,cv2.COLOR_BGR2LAB)[...,0]; m=(a[...,3]>127); y0=h-8-48
    fu=np.zeros((h,w),'u1')
    mitte=np.where(m[y0-20:y0].any(0))[0][[0,-1]].mean()
    for s in(0,1):
        k=np.zeros((h,w),bool)
        for y in range(y0,h):
            r=np.r_[L[y,:12],L[y,-12:]] if v=='vorn' or n!='shorts' else L[y,:12]; k[y]=L[y]>np.median(r)+4.2
        x=np.arange(w); k&=(x<mitte)[None] if s==0 else (x>mitte)[None]; k[:, :3]=0; k[:,-(12 if v=='hinten' and n=='shorts' else 3):]=0
        k=cv2.morphologyEx(k.astype('u1'),cv2.MORPH_OPEN,np.ones((3,3),'u1')); c,l,st,_=cv2.connectedComponentsWithStats(cv2.morphologyEx(k,cv2.MORPH_CLOSE,np.ones((5,5),'u1'))); j=1+np.argmax(st[1:,4]); p=np.argwhere(l==j)[:,::-1].astype(np.int32); cv2.fillConvexPoly(fu,cv2.convexHull(p),1)
    g=m.copy(); hem=int(np.argwhere(fu.any(1))[0][0]); g[hem+6:]=0; g|=fu>0; a[...,3]=cv2.GaussianBlur((g*255).astype('u1'),(3,3),0); cv2.imwrite(f,a); b=a[-95:]; b=np.vstack([b[...,:3],np.repeat(b[...,3:],3,2)]); o.append(cv2.copyMakeBorder(b,0,0,0,260-b.shape[1],cv2.BORDER_CONSTANT))
cv2.imwrite('sch.jpg',np.hstack(o))
