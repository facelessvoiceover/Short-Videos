# Nahaufnahme eines Ausschnitts: nahe.py NN x0,y0,x1,y1:t0:schritt[:anzahl] ...
import sys,json,cv2,numpy as np
sys.path.insert(0,'/home/user/Short-Videos/northloom/longform'); import bewegung as B
n=sys.argv[1]; b=B.Bewegung(json.load(open('a/i/szenen.json'))[n],'a/i',10); S=1.5; R=[]
for a in sys.argv[2:]:
    p=a.split(':'); x0,y0,x1,y1=[int(float(v)*S) for v in p[0].split(',')]; r=[]
    for i in range(int(p[3]) if len(p)>3 else 7):
        t=float(p[1])+i*float(p[2]); f=b.szene(t)[y0:y1,x0:x1].astype('u1'); f=cv2.resize(f,(330,int(330*(y1-y0)/(x1-x0))),interpolation=2); cv2.putText(f,f'{t:.2f}',(4,14),0,.5,(0,255,255),1); r.append(f)
    R.append(np.hstack(r))
W=max(r.shape[1] for r in R); cv2.imwrite(f'a/n{n}.jpg',np.vstack([np.pad(r,((0,4),(0,W-r.shape[1]),(0,0))) for r in R]))
