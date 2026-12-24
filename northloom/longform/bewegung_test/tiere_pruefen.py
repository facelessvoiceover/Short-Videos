# Pro Tier: Sprünge messen (30 B/s, 10 s) und Grossaufnahmen Bild für Bild. python3 lupe2.py NN name:t0:schritt ...
import sys,json,cv2,numpy as np
sys.path.insert(0,'/home/user/Short-Videos/northloom/longform'); import bewegung as B
n=sys.argv[1]; b=B.Bewegung(json.load(open('a/i/szenen.json'))[n],'a/i',10); Z={z.q['name']:z for z in b.tiere}
for k,z in Z.items():
    p=None; d=[]
    for i in range(300):
        e=z.ebene(i/30); e=e[...,:3]+(1-e[...,3:])*128
        if p is not None: d.append(np.abs(e-p).mean(2)[z.L[...,3]>.02].mean())
        p=e
    d=np.array(d); m=np.median(d); s=[(round((i+1)/30,2),round(float(d[i]),1)) for i in np.argsort(-d)[:5]]
    print(n,k,'median %.2f'%m,'Spitzen',s)
R=[]
for a in sys.argv[2:]:
    k,t0,dt=a.split(':'); z=Z[k]; ys,xs=np.where(z.L[...,3]>.05); m=22 if 'flug' in z.q or 'flattern' in z.q else 8
    if 'flattern' in z.q: m=45
    y0,y1,x0,x1=max(0,ys.min()-m),ys.max()+m,max(0,xs.min()-m),xs.max()+m
    if k in('reh','lamm','loewe','s1','s2','s4','s6') : y1=y0+int((y1-y0)*(.55 if k in('reh','lamm','s1','s2') else 1)); x0=x0+int((x1-x0)*.5) if k=='reh' else x0
    r=[]
    for i in range(8):
        t=float(t0)+i*float(dt); f=b.szene(t)[z.r][y0:y1,x0:x1].astype('u1'); h=300; f=cv2.resize(f,(int(f.shape[1]*h/f.shape[0]),h),interpolation=cv2.INTER_CUBIC)[:,:420]; cv2.putText(f,f'{k} {t:.2f}',(4,16),0,.5,(0,255,255),1); r.append(f)
    R.append(np.hstack(r))
W=max(r.shape[1] for r in R); cv2.imwrite(f'a/q{n}.jpg',np.vstack([np.pad(r,((0,4),(0,W-r.shape[1]),(0,0))) for r in R]))
