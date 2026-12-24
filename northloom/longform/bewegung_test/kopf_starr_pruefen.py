# Misst: Kopf starr? (Abweichung von einer reinen Drehung+Verschiebung) – aus Verschiebungsfeld per optischem Fluss
import sys,json,cv2,numpy as np
sys.path.insert(0,'/home/user/Short-Videos/northloom/longform'); import bewegung as B
n=sys.argv[1]; c=json.load(open('a/i/szenen.json'))[n]
for z in c['tiere']:
    z['ohren']=[]; z['augen']=None; z.pop('kiefer',0)
    if not z.get('augen'): z.pop('augen',0)
b=B.Bewegung(c,'a/i',10); D=cv2.DISOpticalFlow_create(2)
for q,z in zip(c['tiere'],b.tiere):
    if not q.get('schaedel'): continue
    P=np.float32(q['schaedel'][0]['poly'])*1.5; r=z.r; off=np.float32([r[1].start,r[0].start])
    F=[z.ebene(t) for t in np.arange(0,9.9,.45)]; g=[cv2.cvtColor(f[...,:3].clip(0,255).astype('u1'),6) for f in F]
    m=np.zeros(g[0].shape,'u1'); cv2.fillPoly(m,[np.int32(P-off)],1); m=cv2.erode(m,np.ones((7,7))); y,x=np.nonzero(m&(F[0][...,3]>.99)); e=[];w=[]
    for h in g[1:]:
        f=D.calc(g[0],h,None)[y,x]; a=np.float32(np.c_[x,y]); M,_=cv2.estimateAffinePartial2D(a,a+f,ransacReprojThreshold=1); res=np.hypot(*((a@M[:,:2].T+M[:,2])-a-f).T); e.append(np.percentile(res,90)); w.append(np.hypot(*f.T).max())
    print(n,q['name'],'Kopfweg max %.1f px, Verbiegung (90%%) max %.2f px'%(max(w),max(e)),flush=True)
