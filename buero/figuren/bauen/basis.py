import cv2, numpy as np
from scipy import ndimage as nd
# Augen links, rechts, Höhe | Mund x,y | Nase y | Kinn | Haaransatz | Seite schaut nach
P={'plan':(132,220,281,176,376,338,445,180,'l'),'credits':(132,224,283,178,391,340,472,165,'l'),'skript':(144,232,296,189,390,336,448,195,'r'),'studio':(185,271,273,229,360,318,412,190,'l'),
'schnitt':(148,239,289,196,386,343,462,195,'l'),'pruefung':(143,235,244,189,347,299,414,135,'l'),'upload':(140,228,241,183,340,296,410,138,'l'),'shorts':(156,237,283,198,362,329,416,190,'l'),
'analyse':(156,236,272,195,358,314,411,180,'r'),'community':(164,263,278,214,383,334,462,190,'l'),'shop':(144,224,280,184,368,325,419,185,'r'),'ich':(127,216,314,171,412,368,485,215,'l')}
FRAU={'skript','studio','pruefung','shorts','analyse','shop'}
HUEFTE,OBERARM,UNTERARM,OBERBEIN,UNTERBEIN,ARMW,BEINW,BEINX,SCHY=0.93,0.275,0.25,0.415,0.41,0.66,0.05,0.092,1.425
KOPFM=np.array([0,1.65,0.012]); AUGX,AUGZ,MUNDY=0.0315,0.0668,-0.0672
def lade(n,v):
    q=cv2.imread(f'ans/{n}_{v}.png',-1); return q[...,:3].astype(np.float32),q[...,3]>127
class Person:
    def __init__(s,n):
        s.n=n; p=P[n]; s.p=p; s.frau=n in FRAU
        s.V={v:lade(n,v) for v in['vorn','seite','hinten','portrait']}
        if p[8]=='r':  # Seite immer nach links blickend
            b,m=s.V['seite']; s.V['seite']=(b[:,::-1].copy(),m[:,::-1].copy())
        # Porträt in der Vorderansicht suchen: Mass und Augenhöhe
        F,mf=s.V['vorn']; R,_=s.V['portrait']; ed=p[1]-p[0]; x0,x1,y0,y1=int(p[0]-ed*.75),int(p[1]+ed*.75),int(p[2]-ed*.6),int(p[6]-ed*.05); T=R[y0:y1,x0:x1]; H=F[:int(F.shape[0]*.2)]; best=(-9,)
        for r in np.linspace(.2,.42,45):
            t=cv2.resize(T,None,fx=r,fy=r,interpolation=cv2.INTER_AREA); m=cv2.matchTemplate(H,t,cv2.TM_CCOEFF_NORMED); _,v,_,l=cv2.minMaxLoc(m)
            if v>best[0]: best=(v,r,l[0]+((p[0]+p[1])/2-x0)*r,l[1]+(p[2]-y0)*r)
        s.guete,s.r,s.xe,s.ye=best; ys=np.where(mf.sum(1)>2)[0]; s.top,s.bot=ys[0],ys[-1]+1
        s.k=1.65/(s.bot-s.ye); s.kopfmass=ed*s.r*s.k/0.063
        s.lin={}
        for v in['vorn','seite','hinten']:
            m=s.V[v][1]; y=np.where(m.sum(1)>2)[0]; s.lin[v]=((s.bot-s.top)/(y[-1]+1-y[0]),y[0],y[-1]+1)
        s.xm=np.median([np.where(mf[int(s.pz(y,'vorn'))])[0][[0,-1]].mean() for y in np.linspace(1.2,1.4,12)])  # Körpermitte
        s.xm=(s.xm+s.xe)/2; ms=s.V['seite'][1]; s.zm=np.mean([np.where(ms[int(s.pz(y,'seite'))])[0][[0,-1]].mean() for y in np.linspace(1.0,1.38,20)])
        mh=s.V['hinten'][1]; s.xh=np.median([np.where(mh[int(s.pz(y,'hinten'))])[0][[0,-1]].mean() for y in np.linspace(1.2,1.4,12)])
    def pz(s,y,v): # Welt-Höhe -> Bildzeile
        f,a,b=s.lin[v]; return b-(y/s.k)/f
    def laeufe(s,y,v):
        z=s.V[v][1]; j=int(np.clip(round(float(s.pz(y,v))-.5),0,z.shape[0]-1)); r=np.r_[0,z[j].astype(int),0]; d=np.diff(r); a,b=np.where(d==1)[0],np.where(d==-1)[0]; f=s.lin[v][0]*s.k
        if v=='vorn': return [((i-s.xm)*s.k,(e-s.xm)*s.k) for i,e in zip(a,b) if e-i>2]
        if v=='hinten': return [((s.xh-e)*f,(s.xh-i)*f) for i,e in zip(a,b) if e-i>2][::-1]
        return [((s.zm-e)*f,(s.zm-i)*f) for i,e in zip(a,b) if e-i>1][::-1]
if __name__=='__main__':
    for n in P:
        q=Person(n); L=lambda y:[(round(a,3),round(b,3)) for a,b in q.laeufe(y,'vorn')]
        S=lambda y:[(round(a,3),round(b,3)) for a,b in q.laeufe(y,'seite')]
        print(n,round(q.guete,2),'r',round(q.r,3),'k',round(q.k*1000,2),'kopf',round(q.kopfmass,2),'1.3',L(1.3),'0.9',L(.9),'0.4',L(.4),'.03',L(.03),'S1.3',S(1.3),'S.05',S(.05))
