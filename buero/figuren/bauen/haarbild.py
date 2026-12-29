# Bild der feinen Haare für alle Strähnen: python haarbild.py <Ziel>/haar.webp
import sys,cv2,numpy as np
from PIL import Image
from scipy import ndimage as nd
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); rng=np.random.default_rng(5)
S1=192; H1=512; bild=np.zeros((H1,S1*4,4),'f4')
for va in range(4):
    T=np.zeros((H1*2,S1*2,2),'f4'); yy=np.arange(H1*2)/(H1*2)
    for lage_,za in enumerate((60,11,16,10)):
        for j in range(za):
            x0=[rng.uniform(-.9,.9),(j+rng.uniform(.2,.8))/za*1.7-.85,rng.uniform(-.8,.8),rng.uniform(-.8,.8)][lage_]; v0=abs(rng.normal(0,.085))+.10*abs(x0)**2*rng.uniform(.3,1.4); v1=1-abs(rng.normal(0,.08))-.30*abs(x0)**1.5*rng.uniform(.2,1.2); w=rng.uniform(*[(3,6),(14,26),(3,7),(3,8)][lage_]); l=[rng.uniform(.45,.8),rng.uniform(.6,1.25),rng.uniform(1.25,1.9),rng.uniform(.16,.35)][lage_]; ph=rng.uniform(0,6.3); am=rng.uniform(0,.035); zi=x0*rng.uniform(.55,.9)
            pts=[]
            for v in np.linspace(v0,v1,40): X=(x0*(1-ss(np.array(v),.5,1))+zi*ss(np.array(v),.5,1)+am*np.sin(ph+v*5)); pts.append((S1*(1+X),v*(H1*2-1)))
            pts=np.array(pts)
            for q in range(39):
                ww=w*min(1,(q+1)/5,(39-q)/9); cv2.line(T,tuple(int(z_*8) for z_ in pts[q]),tuple(int(z_*8) for z_ in pts[q+1]),(float(l*(.92+.16*np.sin(ph+q*.3))),1.),max(1,int(round(ww))),cv2.LINE_AA,3)
    A=cv2.resize(T,(S1,H1),interpolation=cv2.INTER_AREA); al=np.clip(A[...,1],0,1); i=nd.distance_transform_edt(al<.6,return_distances=False,return_indices=True); li=(A[...,0]/np.maximum(al,1e-3))[i[0],i[1]]; bild[:,va*S1:(va+1)*S1,:3]=np.clip(li,0,1.9)[...,None]/1.9; bild[:,va*S1:(va+1)*S1,3]=al
Image.fromarray((np.clip(np.concatenate([np.where(bild[...,:3]<=.0031308,bild[...,:3]*12.92,1.055*np.maximum(bild[...,:3],1e-6)**(1/2.4)-.055),bild[...,3:]],-1),0,1)*255).astype('u1')).save(sys.argv[1],lossless=False,quality=92)
