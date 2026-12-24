# Prüfung ohne Kamera/Licht: ausserhalb der erlaubten Masken darf sich KEIN Pixel ändern (ausser Feuerschein = nur Helligkeit)
import sys,json,cv2,numpy as np
sys.path.insert(0,'/home/user/Short-Videos/northloom/longform'); import bewegung as B
n=sys.argv[1]; c=json.load(open('a/i/szenen.json'))[n]; b=B.Bewegung(c,'a/i',10)
if b.feuer: b.fschein*=0
ref=b.szene(0.0); mx=np.zeros((1080,1920),'f')
for t in np.arange(.37,10,.61): mx=np.maximum(mx,abs(b.szene(t)-ref).max(2))
ok=np.zeros_like(mx,bool)
for k in ('wasser','fall','laub','blumen','himmel','person'): 
    if k in b.M: ok|=b.M[k]
ok|=b.M['luft'] if 'luft' in b.M else ok
if b.sterne is not None: ok|=b.sterne>0
if b.feuer: ok|=cv2.dilate(b.M['flamme'].astype('u1'),np.ones((75,75)))>0
for z in b.tiere:
    a=np.zeros_like(mx,'u1'); Z=[z.ebene(t)[...,3]>.02 for t in np.arange(0,10,.1)]; a[z.r]=np.any(Z,0); ok|=cv2.dilate(a,np.ones((25,25)))>0
aus=(mx>1)&~ok; print(n,'bewegt %.1f%%'%(100*(mx>4).mean()),'ausserhalb der Masken:',int(aus.sum()),'Pixel')
# grösste Verzerrung durch die Kamera
gy,gx=np.gradient(b.D); print('   Kamera-Verzerrung max %.1f%%'%(100*16*.5*np.hypot(gx,gy).max()))
o=(b.im*.55); o[...,2]+=np.clip(mx*4,0,150); cv2.imwrite(f'a/ist{n}.jpg',cv2.resize(o.clip(0,255).astype('u1'),(960,540),interpolation=3))
