# Einzelne Vögel sehr gross, dem Vogel folgend: gross.py NN name t0 schritt anzahl
import sys,json,cv2,numpy as np
sys.path.insert(0,'/home/user/Short-Videos/northloom/longform'); import bewegung as B
n=sys.argv[1]; c=json.load(open('a/i/szenen.json'))[n]; b=B.Bewegung(c,'a/i',10); Z={z.q['name']:z for z in b.tiere}; R=[]
for a in sys.argv[2:]:
    k,t0,dt,N=a.split(':'); z=Z[k]; r=[]
    for i in range(int(N)):
        t=float(t0)+i*float(dt); E=z.ebene(t); ys,xs=np.where(E[...,3]>.3); f=b.szene(t)[z.r]
        if len(ys)<20: continue
        cy,cx=int((ys.min()+ys.max())/2),int((xs.min()+xs.max())/2); w=int(sys.argv[0]!='' and max(60,(z.kasten[3]-z.kasten[1])*.62)); y0=max(0,min(cy-w,f.shape[0]-2*w)); x0=max(0,min(cx-w,f.shape[1]-2*w))
        g=f[y0:y0+2*w,x0:x0+2*w].astype('u1'); g=cv2.resize(g,(330,int(330*g.shape[0]/g.shape[1])),interpolation=cv2.INTER_CUBIC); g=np.pad(g,((0,max(0,330-len(g))),(0,0),(0,0)))[:330]; cv2.putText(g,f'{k} {t:.2f}',(4,16),0,.5,(0,255,255),1); r.append(g)
    if r: R.append(np.hstack(r))
W=max(r.shape[1] for r in R); cv2.imwrite(f'a/g{n}.jpg',np.vstack([np.pad(r,((0,4),(0,W-r.shape[1]),(0,0))) for r in R]))
