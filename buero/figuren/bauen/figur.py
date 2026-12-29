"""Eine Figur ganz bauen: Kopf, Haar, Kleiderstücke aus bk.py nach Rezept (rezept.py), Farben je Stoff aus dem Sheet, Atlas, Relief, Dateien fürs Büro"""
import sys,os,time,json,struct; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bk; from bk import *
import farben as FA; from farben import *; from aus import gewichte,hand,KN
import fuss as FU
from bk import *
def knoechel(q,ys,B,tz):
    """Hosenbein gerade nach unten weiterführen; Knöchel kommt als eigenes Stück"""
    hem=HEM[q.n]; j=int(np.searchsorted(ys,hem+.012)); k=int(np.searchsorted(ys,hem+.035)); f=q.lin['seite'][0]*q.k; b=q.lin['seite'][2]; m=q.V['seite'][1]; heel=min((q.zm-np.where(m[int(b-y/f)])[0][-1]-1)*f for y in(.014,.02,.03,.04)); q.kn=[]
    w=(.030 if q.frau else .034)+(.010 if q.n in('skript','community') else 0); sa=int(np.searchsorted(ys,.175)); sb=int(np.searchsorted(ys,.21))
    for i in(0,1): q.kn.append((np.nanmean(B[j:k,i]),w,heel+.062,w*1.2)); B[:j,i]=np.nanmean(B[j:k,i],0)
    tz[:sa]=tz[sa:sb].mean(0)
FU.LB.__dict__['fuss_knoechel']=knoechel; leib=FU.LB.__dict__['leib']
def sd(poly,x,y):
    """Abstand zum Rand des Umrisses (cm), innen positiv, in Metern"""
    from matplotlib.path import Path
    P=np.array(poly,float)/100; X=np.stack([x,y],1); d=np.full(len(X),9.)
    for a,b in zip(P,np.roll(P,-1,0)): u=b-a; t=np.clip(((X-a)@u)/max(u@u,1e-12),0,1); d=np.minimum(d,np.linalg.norm(X-a-t[:,None]*u,axis=1))
    return np.where(Path(P).contains_points(X),d,-d)
def anfang(n):
    q=mach(n); q.ton={}
    if n in GLAS: ohne_brille(q)
    if n in BOB|LANG:
        al=q.laeufe
        def lf(y,v):
            A=al(y,v)
            if v!='vorn' or y<1.465 or not A: return A
            B_=al(1.465,v); t=np.clip((1.545-y)/.08,0,1)**2; w_=lambda e:.060+(abs(e)-.060)*t; return [(max(A[0][0],-w_(B_[0][0])),min(A[-1][1],w_(B_[-1][1])))]
        q.laeufe=lf
    if n in HOERER:
        w=Person('plan' if n=='upload' else 'ich'); alt=q.laeufe
        def laeufe(y,v):
            A=alt(y,v)
            if v=='hinten' or y<1.395: return A
            C=w.laeufe(y,v)
            if not A or not C: return C or A
            lo,hi=C[0][0],C[-1][1]; g=.004; return [(max(A[0][0],lo-g),min(A[-1][1],hi+g))]
        q.laeufe=laeufe
    br=[(y,(lambda l:max((b-a for a,b in l if a<0<b),default=9))(q.laeufe(y,'vorn'))) for y in np.arange(1.45,1.58,.005)]
    q.halsschnitt=1.505 if n in LANG else min(br,key=lambda t:t[1])[0]; q.f_={v:fuelle(*q.V[v],*((4,2) if v=='portrait' else (3.4,1))) for v in q.V}; flecken(q); korn(q); bilder(q); q.dtp=nd.distance_transform_edt(np.pad(q.V['portrait'][1],((0,60),(0,0)),mode='edge')).astype('f4'); passe(q); q.dt={v:nd.distance_transform_edt(q.V[v][1]).astype('f4') for v in('vorn','hinten')}
    s=q.kopfmass; q.zc=(q.zm-q.nas)*q.lin['seite'][0]*q.k-.1225*s; L=leib(q); q.rueck=lambda y:(np.interp(np.asarray(y)*s+1.65,L['ys'],L['tz'][:,0])-q.zc)/s; q.L=L; return q,L
class Felder:
    def __init__(s,q,L):
        s.q=q; s.L=L; z=lambda d:nd.zoom(d.astype('f4'),[((k-1)*2+1)/k for k in d.shape],order=1); T=L['teile']; ein=lambda d:z(np.broadcast_to(d,T[0].shape))
        s.rumpf=ein(L['ganz']); s.beine=ein(smin(T[1],T[2],.010)); s.arme=[ein(a) for a in L['arme']]; s.X,s.Y,s.Z=[np.linspace(a[0],a[-1],m) for a,m in zip((L['X'],L['ys'],L['Z']),s.rumpf.shape)]
        s.oben=smin(smin(s.rumpf,s.arme[0],.022),s.arme[1],.022); s.y=s.Y[None,:,None]
    def fl(s,d,weg=0.,sig=1.4): return flaeche(d,s.X,s.Y,s.Z,sig,weg)
    def arm(s,V):
        """Lage am Arm: Anteil 0 Schulter .. 1 Handgelenk, Seite, Abstand quer"""
        t=np.full(len(V),-1.); 
        for i,sg in((0,-1),(1,1)): g=s.L['G'][i]; S,W=np.asarray(g['S']),np.asarray(g['W']); u=W-S; l=np.linalg.norm(u); r=V[:,:2]-S; k=(V[:,0]*sg>.0); t=np.where(k,(r@u)/l/l,t)
        return t
def ab(F,d,y0):
    ''' unter y0 (cm) den Querschnitt von dort weiterführen '''
    d=d.copy(); i=int(np.searchsorted(F.Y,y0/100)); d[:,:i]=d[:,i:i+1]; return d
def istarm(V): ax=np.abs(V[:,0]); return (ax>np.interp(V[:,1],[.6,.95,1.36],[.235,.215,.175]))
def stoffe(q,kl):
    """je Stoff ein Bild pro Ansicht: nur seine Farbe, der Rest vom nächsten Punkt gefüllt. kl: {Name: [(Ansicht,x,y),...]} in cm"""
    lab=lambda b:cv2.cvtColor(np.clip(cv2.bilateralFilter(b.astype('f4'),5,25,2),0,255).astype('u1'),cv2.COLOR_BGR2LAB).astype('f4')*[.55,1.35,1.35]
    A={v:lab(q.f_[v]) for v in('vorn','hinten','seite')}; pk=q.V['portrait'][0].astype('f4'); A['portrait']=lab(cv2.GaussianBlur(pk,(0,0),1.5)); C=[];K=[]
    def pos(v,u,y):
        f=q.lin[v][0]*q.k if v!='portrait' else 1
        if v=='portrait': return q.xmid+(u/100/q.kopfmass)/q.kp+q.vx,q.p[2]-(y/100-1.65)/q.kopfmass/q.kp+q.vy
        return {'vorn':q.xm+u/100/q.k,'hinten':q.xh-u/100/f,'seite':q.zm-u/100/f}[v],q.pz(y/100,v)
    for k,P in kl.items():
        for v,u,y in P: a,b=pos(v,u,y); a,b=int(a),int(b); c=A[v][max(b-2,0):b+3,max(a-2,0):a+3].reshape(-1,3); C.append(np.median(c,0)); K.append(k)
    C=np.array(C); q.fk={}; q.kk={}; K=np.array(K)
    for v,a in A.items():
        D=np.stack([np.linalg.norm(a-c,axis=2) for c in C],-1); w=K[np.argmin(D,-1)]; q.kk[v]=w; B=q.f_[v] if v!='portrait' else pk; ma=q.V[v][1]
        for k in kl:
            m=(w==k)&ma; m=cv2.morphologyEx(m.astype('u1'),cv2.MORPH_OPEN,np.ones((2,2) if v!='portrait' else (5,5),'u1')); m=m>0; it=2 if v!='portrait' else 5; m2=nd.binary_erosion(m,iterations=it); m=m2 if m2.sum()>.3*m.sum() else nd.binary_erosion(m,iterations=1); 
            if m.sum()<(60 if v!='portrait' else 200): q.fk[k,v]=None; continue
            i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True); o=B[i[0],i[1]]; e=nd.gaussian_filter((~m).astype('f4'),1.)[...,None]; o=(o*(1-e)+cv2.GaussianBlur(o,(0,0),2)*e).astype('f4'); q.fk[k,v]=o if k in getattr(q,'rauh',()) else cv2.bilateralFilter(o,9,16,3 if v!='portrait' else 4)
    return q
def farbe(q,L,k,P,N):
    alt=q.f_; q.f_={v:(q.fk[k,v] if q.fk.get((k,v)) is not None else next(q.fk[k,a] for a in('vorn','hinten','seite') if q.fk.get((k,a)) is not None)*0+np.median(next(q.fk[k,a] for a in('vorn','hinten','seite') if q.fk.get((k,a)) is not None).reshape(-1,3),0)) for v in('vorn','hinten','seite')}
    pk=q.fk.get((k,'portrait')); vk=q.fk.get((k,'vorn'))
    if pk is not None and vk is not None and not getattr(q,'eins',0):
        c_=getattr(q,'gl',{}); q.gl=c_
        if k not in c_:
            s_=q.kopfmass; a=q.kp*s_/q.k; fy=q.lin['vorn'][0]; h,w=pk.shape[:2]; y0=float(q.pz(1.65-(0-q.vy-q.p[2])*s_*q.kp,'vorn')); y1=float(q.pz(1.65-(h-q.vy-q.p[2])*s_*q.kp,'vorn')); M_=np.float32([[a,0,q.xm-(q.xmid+q.vx)*a],[0,(y1-y0)/h,y0]]); si=.035/q.k; vb=cv2.GaussianBlur(vk.astype('f4'),(0,0),si); v2=cv2.warpAffine(vb,M_,(w,h),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE); f_=4; pb=cv2.resize(cv2.GaussianBlur(cv2.resize(pk.astype('f4'),(w//f_,h//f_),interpolation=cv2.INTER_AREA),(0,0),si/a/f_),(w,h)); c_[k]=np.clip(pk*np.clip((v2+3)/(pb+3),.5,1.8),0,255).astype('f4')
        pk=c_[k]
    q.pk=pk if pk is not None else q.V['portrait'][0].astype('f4')*0+np.median(q.f_['vorn'].reshape(-1,3),0)
    q.f_={v:b.astype('f4') for v,b in q.f_.items()}; q.pk=q.pk.astype('f4'); pt=q.pt; 
    q.pt=np.ones_like(pt) if pk is not None else pt
    c=farbe_leib(q,L,P.copy(),N); q.f_=alt; q.pt=pt; return c
# ---- Rezept-Helfer
def linie(V,p,q_,kz=0.,zc=0.):
    """Abstand unter der Linie p-q (cm, Vorderansicht), nach unten positiv; kz: Gefälle nach vorn"""
    p,q_=np.array(p,float)/100,np.array(q_,float)/100
    if p[0]>q_[0]: p,q_=q_,p
    u=(q_-p)/np.linalg.norm(q_-p); n=np.array([u[1],-u[0]]); return (V[:,:2]-p)@n+kz*(V[:,2]-zc)
def band(F,d,y0,y1,weg=.004,dicke=.003,neig=0.,wo=None,sig=1.4):
    """Ring um den Körper zwischen zwei Höhen (cm), Gürtel oder Bund. neig: Gefälle nach hinten"""
    v,f=F.fl(d,weg-dicke/2,sig); h=lambda V:V[:,1]-neig*(V[:,2]); 
    if wo is not None: v,f=schneide(v,f,-wo(v))
    v,f=schneide(v,f,y0/100-h(v)); v,f=schneide(v,f,h(v)-y1/100); v,f=klein(v,f,1700); return mod(v,f,('SOLIDIFY',dict(thickness=dicke,offset=1)))
def hose(F,bund,saum_v,saum_h,weg=0.,um=0.,um_d=.0045,tri=7000,wo=None,eng=None,rein=None):
    """Hosenbeine und Becken. saum_v/h: Saumhöhe vorn und hinten (cm); um: Höhe des Umschlags (cm)"""
    ru=F.rumpf if rein is None else F.rumpf+.007*ss(F.y,rein/100-.03,rein/100)
    if eng is not None:  # Becken unter Jacke oder langem Hemd: Breite der Beine, nicht des Oberteils. eng=(Höhe, halbe Breite, vorn, hinten) in cm
        E=np.array(eng,float)/100; hw,zv,zh=[np.interp(F.Y,E[:,0],E[:,i]) for i in(1,2,3)]; x=F.X[:,None,None]; z=F.Z[None,None]; cz=((zv+zh)/2)[None,:,None]; dz=((zv-zh)/2)[None,:,None]; hw=hw[None,:,None]; ru=((np.abs(x/hw)**2.35+np.abs((z-cz)/dz)**2.35)**(1/2.35)-1)*np.minimum(hw,dz)
    yo=F.L['yo']; d=smin(F.beine,np.maximum(ru+.010*(1-ss(F.y,yo,yo+.055)),yo+.002-F.y),.018); F.hf=d; za=F.q.kn[0][2]
    if um:
        g0=lambda V,h=0:(saum_v+h+(saum_h-saum_v)*np.clip((za+.045-V[:,2])/.10,-.3,1.3))/100-V[:,1]
        ring=plus(*[stueck(F,np.maximum(d,sg*F.X[:,None,None]),[lambda V:g0(V),lambda V:-g0(V,um)],um_d,900,True,1.0,.004) for sg in(-1,1)])
    v,f=F.fl(d,weg,1.4); g=lambda V:(saum_v+um*.5+(saum_h-saum_v)*np.clip((za+.045-V[:,2])/.10,-.3,1.3))/100-V[:,1]
    v,f=schneide(v,f,g(v)); v,f=schneide(v,f,v[:,1]-bund/100)
    if wo is not None: v,f=schneide(v,f,wo(v))
    v,f=inseln(v,f); v,f=klein(v,f,tri,2); r=saum(v,f,.003,.02); return plus(r,ring) if um else r
def ober(F,unten,aermel,oeff=None,weg=0.,tri=11000,hals=None,extra=None,tief=.02,dicke=.003,rumpf=0.,rand=True):
    """Oberteil mit Ärmeln. unten(V): >0 abgeschnitten; aermel: je Seite (p,q,kz) Linie in der Vorderansicht; oeff: Umriss des Ausschnitts vorn"""
    d=F.oben if not np.any(rumpf) else smin(smin(F.rumpf+rumpf,F.arme[0],.022),F.arme[1],.022); v,f=F.fl(d,weg); ar=istarm(v); g=np.where(ar,-1.,unten(v)); v,f=schneide(v,f,g); 
    for i,(p,q_,kz) in enumerate(aermel): s=(-1,1)[i]; v,f=schneide(v,f,np.where((v[:,0]*s>0)&istarm(v),linie(v,p,q_,kz),-1.))
    if oeff is not None: zm=np.interp(v[:,1],F.L['ys'],F.L['tz'].mean(1)); v,f=schneide(v,f,np.where(v[:,2]>zm,sd(oeff,v[:,0],v[:,1]),-1.))
    if hals is not None: v,f=schneide(v,f,hals(v))
    if extra is not None: v,f=schneide(v,f,extra(v))
    v,f=inseln(v,f); v,f=klein(v,f,tri,2); return saum(v,f,dicke,tief) if rand else (v,f)
def stueck(F,d,g,weg=0.,tri=1500,rand=True,sig=1.4,dicke=.003):
    v,f=F.fl(d,weg,sig)
    for a in (g if isinstance(g,(list,tuple)) else [g]): v,f=schneide(v,f,a(v))
    v,f=inseln(v,f); v,f=klein(v,f,tri,2); return saum(v,f,dicke,.012) if rand else (v,f)
def haut_hals(F,tief=130,breit=11,weg=-.004): return stueck(F,F.rumpf,[lambda V:tief/100-V[:,1],lambda V:np.abs(V[:,0])-min(breit,7.2)/100,lambda V:-.02-V[:,2],lambda V:V[:,1]-1.468-.010*np.clip((np.abs(V[:,0])-.042)/.016,0,1)],weg,1400,False)
def brustkorb(F,weg=-.013):
    if F.q.n=='credits': weg=-.024
    ''' Haut unter dem Kragen: schliesst die Lücke zwischen Hals und Kleid '''
    from scipy.interpolate import RegularGridInterpolator as RG
    hb=HALS[0]; w=np.linspace(0,2*math.pi,49); g=RG((F.X,F.Y,F.Z),F.rumpf,bounds_error=False,fill_value=1.); ho=[hb.ray_cast(Vector((0,1.49,-.02)),Vector((0,0,s_)),.2) for s_ in(1,-1)]
    z0=float((ho[0][0].z+ho[1][0].z)/2) if ho[0][0] is not None and ho[1][0] is not None else -.02; r=np.linspace(0,.2,201); A=[]
    def hr(a): h=hb.ray_cast(Vector((0,1.488,z0)),Vector((math.sin(a),0,math.cos(a))),.12); return h[3]-.003 if h[0] is not None else .045
    N=np.array([hr(a) for a in w])
    for y in(1.428,1.436,1.45,1.462):
        R=[]
        for a,n in zip(w,N): d=g(np.stack([r*math.sin(a),0*r+y,z0+r*math.cos(a)],1)); k=np.where(d>weg)[0]; R.append(min(max(r[k[0]] if len(k) else .2,n*.9),.125))
        R=np.minimum(R,np.maximum(N+(1.474-y)*2.2,.0)); A.append([(math.sin(a)*q_,y,z0+math.cos(a)*q_) for a,q_ in zip(w,R)])
    A.append([(math.sin(a)*n,1.476,z0+math.cos(a)*n) for a,n in zip(w,N)]); v,f=lofte(np.array(A)); return plus((v,f),(v+[0,-.0004,0],f[:,::-1]))
def unterarm(F,oben,weg=-.0015):
    """nackter Unterarm von der Ärmelkante bis ins Handgelenk"""
    T=[]
    for i,(p,q_,kz) in enumerate(oben):
        W=np.asarray(F.L['G'][i]['W']); S=np.asarray(F.L['G'][i]['S']); u=(W-S)/np.linalg.norm(W-S); al=(F.X[:,None,None]-W[0])*u[0]+(F.Y[None,:,None]-W[1])*u[1]; T.append(stueck(F,F.arme[i]-.0045*ss(al,-.045,-.008),[lambda V:-(linie(V,p,q_,kz)+.02),lambda V:(V[:,:2]-W)@u-.010],weg,900,False,1.6))
    return plus(*T)
def aermelrolle(F,oben,unten,weg=.0065,dicke=.003):
    """umgeschlagener Ärmel: Ring zwischen zwei Linien"""
    T=[]
    for i in(0,1): T.append(stueck(F,F.arme[i],[lambda V:-linie(V,*oben[i]),lambda V:linie(V,*unten[i])],weg,900,True,1.2,.006))
    return plus(*T)
def knoechel_teil(F,bis=20):
    T=[]
    for x,w,z,t in F.q.kn: h=np.linspace(.055,bis/100,8); T.append(lofte([[(x+w*math.cos(a)*(1+.10*(y>.09)*(y-.09)*10),y,z+t*math.sin(a)*(1+.10*(y>.09)*(y-.09)*10)) for a in np.linspace(0,2*math.pi,17)] for y in h]))
    return plus(*T)
def kragen(b,innen,aussen,dicke=.0025,bauch=.004,n=21,reihen=6,hoehe=.0015,frei=2,beide=True,glatt=True):
    """umgelegter Kragen: Falzlinie und Aussenkante als Punkte (x,y,z cm) von vorn nach hinten Mitte, rechte Bildseite; wird gespiegelt"""
    from scipy.interpolate import PchipInterpolator as PI
    def kurve(P): P=np.array(P,float)/100; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; s/=s[-1]; t=np.linspace(0,1,n); return np.stack([PI(s,P[:,j])(t) for j in range(3)],1)
    a,c=kurve(innen),kurve(aussen); t=np.linspace(0,1,n)[:,None]; R=[]; m=np.array([0,0,-.02])
    for v in np.linspace(0,1,reihen):
        p=a*(1-v)+c*v; o=p*[1,0,1]-m*[1,0,1]; o/=np.linalg.norm(o,axis=1,keepdims=True)+1e-9; p=p+o*bauch*math.sin(v*math.pi)+[0,bauch*.5*math.sin(v*math.pi),0]; R.append(p)
    R=np.array(R)
    if b is not None:
        for r in R[frei:]:
            for p in r:
                q=b.find_nearest(Vector(p)); nn=np.array(q[1]); nn=nn if nn@(p-np.array([0,p[1]-.05,-.02]))>0 else -nn; h=(p-np.array(q[0]))@nn
                if h<hoehe+dicke/2: p+=nn*(hoehe+dicke/2-h)
    R=halsfrei(R)
    if beide: R=np.concatenate([R,(R*[-1,1,1])[:,::-1][:,1:]],1)
    if beide and innen[0][0]==0: R=np.concatenate([R,R[:,1:3]*[1,1,.985]-[0,.0008,.0006]],1)  # vorn geschlossen
    return lofte(R,dicke,1)
HALS=[None]
def halsfrei(R,ab=.005):
    ''' Punkte des Kragens aus dem Hals heben '''
    if HALS[0] is None: return R
    for r in R:
        for p in r:
            q=HALS[0].find_nearest(Vector(p)); a=(p-np.array(q[0]))@np.array(q[1])
            if a<ab and q[3]<.03: p+=np.array(q[1])*[1,.2,1]*(ab-a)
    return R
def steg(P,h=.03,dicke=.0025):
    """Halsbündchen: Ring durch Punkte (x,y,z cm) rechte Seite vorn..hinten, gespiegelt; h Höhe nach unten"""
    from scipy.interpolate import PchipInterpolator as PI
    P=np.array(P,float)/100; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; t=np.linspace(0,s[-1],18); a=np.stack([PI(s,P[:,j])(t) for j in range(3)],1); a=np.concatenate([a,(a*[-1,1,1])[::-1][1:]]); return lofte(halsfrei(np.array([a,a-[0,h*.5,0],a*[1.04,1,1.02]-[0,h,0]]),.0015),dicke,0)
# ---- Schluss: Netz, Atlas, Farbe, Relief, Dateien
RAUH_=dict(haut=.60,leder=.42,metall=.30,schuh=.45)
def schluss(q,L,F,T,kopf,ziel,name=None):
    """T: [(Name,(V,F),Stoff,Atlasmass,Gewebe mm)]; kopf: Netze in Kopfmass"""
    n=q.n; s=q.kopfmass; zc=q.zc; kv,kf=kopf; TW=1536; t0=time.time()
    v2,f2=klein(kv,kf,9000,4); N2=nrm(v2,f2); fn=np.cross(v2[f2[:,1]]-v2[f2[:,0]],v2[f2[:,2]]-v2[f2[:,0]]); fn/=np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-12); mz=v2[f2].mean(1); vor=(fn[:,2]>.28)&(mz[:,2]>.0)&(mz[:,1]>-.16)&(np.abs(mz[:,0])<.080)
    M=[(v,f,nrm(v,f)) for _,(v,f),*_r in T]+[(v2*s+[0,1.65,zc],f2[~vor],N2)]; mf=[t[3] for t in T]+[1.7]; at=xatlas.Atlas()
    for (v,f,nn),m in zip(M,mf): at.add_mesh((v*m).astype('f4'),f.astype('u4'),nn.astype('f4'))
    co=xatlas.ChartOptions(); co.max_iterations=2; po=xatlas.PackOptions(); po.resolution=TW; po.padding=3; po.bilinear=True; at.generate(co,po); K=len(M); A=[at[i] for i in range(K)]
    gs=TW*.4/.3; TH=TW+int(TW*.5625)//4*4+4; ug,inv=np.unique(f2[vor],return_inverse=True); u3=np.stack([(v2[ug,0]+.15)*gs/TW,(TW+4+(.23-v2[ug,1])*gs)/TH],-1)
    V=np.concatenate([M[i][0][A[i][0]] for i in range(K)]+[v2[ug]*s+[0,1.65,zc]]); NN=np.concatenate([M[i][2][A[i][0]] for i in range(K)]+[N2[ug]]); U=np.concatenate([A[i][2]*[1,TW/TH] for i in range(K)]+[u3]); o=np.cumsum([0]+[len(a[0]) for a in A]+[len(ug)]); I=np.concatenate([A[i][1].astype(np.int64)+o[i] for i in range(K)]+[inv.reshape(-1,3)+o[K]]); nt=np.cumsum([len(a[1]) for a in A]+[int(vor.sum())])
    if at.height>TW*1.02: print('ATLAS zu hoch',at.width,at.height)
    B=np.zeros((TH,TW,3),'f4'); R=np.zeros((TH,TW,3),'f4'); R[...]=[.5,.5,.82]; Tn,Bk=raster(U,I,TW,TH); k=Tn>=0; tk=Tn[k]; t=I[tk]; w=Bk[k]; w=np.stack([1-w.sum(1),w[:,0],w[:,1]],-1); P=(V[t]*w[...,None]).sum(1); N=(NN[t]*w[...,None]).sum(1); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    # Achsen des Atlas je Dreieck, für das Relief
    e1,e2=V[I[:,1]]-V[I[:,0]],V[I[:,2]]-V[I[:,0]]; d1,d2=(U[I[:,1]]-U[I[:,0]])*[TW,TH],(U[I[:,2]]-U[I[:,0]])*[TW,TH]; de=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1]; de=np.where(np.abs(de)<1e-12,1e-12,de); Tu=(e1*d2[:,1:]-e2*d1[:,1:])/de[:,None]; Tv=(e2*d1[:,:1]-e1*d2[:,:1])/de[:,None]; nn_=lambda a:a/np.maximum(np.linalg.norm(a,axis=1,keepdims=True),1e-12); Tu,Tv=nn_(Tu)[tk],nn_(Tv)[tk]; Tu=nn_(Tu-N*(Tu*N).sum(1,keepdims=True)); Tv=nn_(Tv-N*(Tv*N).sum(1,keepdims=True))
    c=np.zeros((len(P),3),'f4'); r=np.zeros((len(P),3),'f4'); r[:]=[0,0,.82]; rn=np.random.default_rng(1); g_=lambda si:(lambda a:a/a.std())(nd.gaussian_filter(rn.standard_normal((TH,TW)).astype('f4'),si)); r1,r2,r3=g_(.7),g_(.7),g_(.6); iy=np.argwhere(k)
    hb={}
    for i,(nm,_,kl,_m,gw) in enumerate(T):
        z=(tk>=(nt[i-1] if i else 0))&(tk<nt[i])
        if not z.any(): continue
        p,nn=P[z],N[z]; yx=iy[z]
        if isinstance(kl,tuple): c[z]=np.array(kl[:3][::-1]); r[z,2]=kl[3] if len(kl)>3 else .5; c[z]*=(1+.03*r3[yx[:,0],yx[:,1]])[:,None]
        elif kl=='schuh': c[z]=farbe_schuh(q,p,nn); r[z,2]=.48
        elif kl=='knoechel': R_=q.V['portrait'][0]; j=int(q.p[2]+.036/q.kp); hc=np.median(np.concatenate([R_[j-6:j+6,int(q.xmid+a*.034/q.kp)-6:int(q.xmid+a*.034/q.kp)+6].reshape(-1,3) for a in(-1,1)]),0); c[z]=hc*.86 if n not in ZU else np.array(q.socke); r[z,2]=.7
        elif kl=='schaft': b_=q.f_['vorn']; c[z]=np.median(np.concatenate([b_[int(q.pz(.150,'vorn'))-2:int(q.pz(.150,'vorn'))+3,int(q.xm+x_/q.k)-6:int(q.xm+x_/q.k)+7].reshape(-1,3) for x_,*_u in q.kn]),0)*(1+.05*r3[yx[:,0],yx[:,1]])[:,None]; r[z,2]=.48
        else:
            if nm=='hals': ph=(p-[0,1.65,zc])/s; ph[:,0]/=tiefe(ph[:,2]); c[z]=farbe_kopf(q,ph,nn,'haut')*1.06; r[z,2]=.62; continue
            c[z]=farbe(q,L,kl,p,nn); r[z,2]=.62 if kl=='haut' else .85
            if kl=='haut': continue
            if kl not in hb:
                hb[kl]={}
                for v in('vorn','hinten','seite','portrait'):
                    b=q.fk.get((kl,v)); fz=5. if v=='portrait' else 1.
                    if b is None: continue
                    l=np.log(b.mean(2)+12); hh=np.clip((cv2.GaussianBlur(l,(0,0),.7*fz)-cv2.GaussianBlur(l,(0,0),5*fz))*6,-1.6,1.6); hb[kl][kl,v]=np.repeat(hh[...,None]*100+500,3,2).astype('f4')
            alt=q.fk; q.fk=hb[kl]; pt=q.pt; q.pt=np.ones_like(pt); q.eins=1; e=.0016; rel=.0007; h=lambda D:farbe(q,L,kl,p+D*e,nn)[:,0]/100; ga=(h(Tu[z])-h(-Tu[z]))/(2*e)*rel; gb=(h(Tv[z])-h(-Tv[z]))/(2*e)*rel; q.fk=alt; q.pt=pt; q.eins=0
            f_=np.clip(np.stack([-ga,-gb],1),-.55,.55); r[z,:2]=f_+np.stack([r1[yx[:,0],yx[:,1]],r2[yx[:,0],yx[:,1]]],1)*gw; c[z]*=(1+.022*r3[yx[:,0],yx[:,1]])[:,None]
        if nm=='rolli' or (nm=='bund' and kl in('pulli',)):
            if nm=='rolli': wi=np.arctan2(p[:,0],p[:,2]+.02); nr=64
            else: sg=np.where(p[:,0]>0,1,-1); mm=np.stack([np.where(sg>0,p[sg>0].mean(0)[i_],p[sg<0].mean(0)[i_]) for i_ in(0,2)],1); wi=np.arctan2(p[:,0]-mm[:,0],p[:,2]-mm[:,1]); nr=34
            c[z]*=(1+.13*np.cos(wi*nr))[:,None]
    z=tk>=nt[K-2]; ph=(P[z]-[0,1.65,zc])/s; ph[:,0]/=tiefe(ph[:,2]); c[z]=farbe_kopf(q,ph,N[z],'haut')*1.06; r[z,2]=.62; q.kopffarbe=(z,c)
    B[k]=c; r[:,:2]/=np.sqrt(1+(r[:,:2]**2).sum(1,keepdims=True)); R[k]=np.stack([r[:,0]*.5+.5,r[:,1]*.5+.5,r[:,2]],1); ix=nd.distance_transform_edt(~k,return_distances=False,return_indices=True); B=B[ix[0],ix[1]]; R=R[ix[0],ix[1]]; os.makedirs(ziel,exist_ok=True); nm=name or f'{n}_nah'
    cv2.imwrite(f'{ziel}/{nm}.webp',np.clip(B,0,255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,90]); cv2.imwrite(f'{ziel}/{nm}_r.webp',np.clip(cv2.resize(R[...,::-1],(1024,int(TH*1024/TW)),interpolation=cv2.INTER_AREA)*255,0,255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,88])
    teil=np.zeros(len(V)); teil[o[K-1]:]=1
    for i,t_ in enumerate(T): teil[o[i]:o[i+1]]=1 if t_[0].startswith('kopf_') else 0
    schreibe(q,L,V,NN,U,I,teil,TW,f'{ziel}/{nm}.bin'); print(n,'Ecken',len(V),'Dreiecke',len(I),'Atlas',at.width,at.height,round(time.time()-t0,1),'s'); return V,NN,U,I
def lot(q,W):
    ''' Beine unter die Hüfte stellen: das Sheet lehnt sie nach hinten '''
    z=q.L['czb']; y=q.L['ys']; d=np.interp(.12,y,z)-np.interp(.85,y,z); W=W.copy(); W[:,2]-=np.interp(W[:,1],[.12,.85],[d+.012,0]); return W
def tiefe(z): return 1+np.clip(.075-z,-.03,.12)/1.45   # Porträt aus rund 1,4 m: hintere Teile des Kopfes sind grösser, als sie dort aussehen
def schreibe(q,L,W,NN,U,I,teil,TW,datei,farbe=None):
    p=q.p; ix,ge,Mb=gewichte(q,L,W,teil); W=lot(q,W); TH=TW+int(TW*.5625)//4*4+4; R_=q.V['portrait'][0]; wa=np.concatenate([R_[int(p[2]+.030/q.kp):int(p[2]+.045/q.kp),int((p[0]+p[1])/2+s_*.034/q.kp)-6:int((p[0]+p[1])/2+s_*.034/q.kp)+6].reshape(-1,3) for s_ in(-1,1)]); hc=q.hc if hasattr(q,'hc') else hand(q,L,wa); q.hc=hc
    kopf=dict(haut=int(hc[0])<<16|int(hc[1])<<8|int(hc[2]),knochen=KN,v=len(W),i=int(I.size),lage={k:np.round(m.T.ravel(),6).tolist() for k,m in Mb.items()},bild=dict(TW=TW,TH=TH,gs=TW*.4/.3),mund=[round(float((p[3]-(p[0]+p[1])/2)*q.kp),4),round(float((p[2]-p[4])*q.kp),4)]); 
    if farbe is not None: kopf['farbe']=1
    assert len(W)<65536,len(W); j=json.dumps(kopf,separators=(',',':')).encode(); j+=b' '*(-(len(j)+8)%4)
    with open(datei,'wb') as fo:
        fo.write(b'NLF1'+struct.pack('<I',len(j))+j); fo.write(np.round((W-[0,1,0])*25000).astype('<i2').tobytes()); fo.write(np.round(np.clip(NN,-1,1)*127).astype('i1').tobytes()); fo.write(np.round(np.clip(U,0,1)*65535).astype('<u2').tobytes()); fo.write(ix.tobytes()); fo.write(ge.tobytes())
        if len(W)%2 and 0: pass
        pad=(-fo.tell())%2; fo.write(b'\0'*pad); fo.write(I.astype('<u2').tobytes())
        if farbe is not None: fo.write(np.clip(farbe*255,0,255).astype('u1').tobytes())

def gurt(F,b,vorn,hinten,breite,dicke=.0025,hoehe=.001,n=60):
    """Träger: vorn hinauf, über die Schulter, hinten hinunter (cm)"""
    A=[strahl(b,'vorn',x/100,y/100) for x,y in vorn]; C=[strahl(b,'hinten',x/100,y/100) for x,y in hinten]; P=np.array([a[0] for a in A]+[c[0] for c in C]); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; t=np.linspace(0,s[-1],n); Q=np.stack([np.interp(t,s,P[:,j]) for j in range(3)],1); Q=nd.gaussian_filter1d(Q,1.2,axis=0,mode='nearest'); R=[];N=[]
    for p in Q:
        q=b.find_nearest(Vector(p)); nn=np.array(q[1]); nn=nn if nn@(p-np.array([0,p[1]-.03,-.03]))>0 else -nn; h=max((p-np.array(q[0]))@nn,0); R.append(np.array(q[0])+nn*(h*.6+hoehe+dicke/2)); N.append(nn)
    R=nd.gaussian_filter1d(np.array(R),1.5,axis=0,mode='nearest'); N=nd.gaussian_filter1d(np.array(N),3,axis=0,mode='nearest'); return streifen(R,N,breite,dicke)
def rahmen(b,x,y,w,h,sicht='vorn',r=.0016,hoch=.0035):
    """Schnalle: rechteckiger Metallrahmen"""
    e=[strahl(b,sicht,(x+a*w/2)/100,(y+c*h/2)/100) for a,c in((-1,-1),(-1,1),(1,1),(1,-1))]; P=[]
    for i in range(4): a,c=e[i],e[(i+1)%4]; P+=[a[0]+(c[0]-a[0])*t+(a[1]+(c[1]-a[1])*t)*hoch for t in(.08,.5,.92)]
    return rohr(P,r,6,True)
def hals(y0,hinten=.28,breit=12.5): return lambda V:np.where(np.abs(V[:,0])<breit/100,V[:,1]-y0/100-hinten*np.maximum(-V[:,2],0),-1)
def kurve(P,n=30):
    from scipy.interpolate import CubicSpline as CS
    P=np.array(P,float)/100; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; return CS(s,P)(np.linspace(0,s[-1],n))
def spiegelpoly(P): return [(-x,y) for x,y in P]

def rolli(b,innen,aussen):
    """Rollkragen: Umschlag und Innenseite"""
    return plus(kragen(b,innen,aussen,.004,.006,24,8,.002,3),steg([(x*.95,y-.5,z*.93) for x,y,z in innen],.03,.003))
def guertel(F,y0,y1,neig,sx0,sx1,sy0,sy1,schl=()):
    """Gürtel mit Schnalle, Dorn und Schlaufen (cm)"""
    G=band(F,F.rumpf,y0,y1,.0015,.004,neig); gb=baum(G); me=(178,172,162,.30); e=[strahl(gb,'vorn',x/100,y/100) for x,y in((sx0,sy0),(sx0,sy1),(sx1,sy1),(sx1,sy0))]; P=[]
    for i in range(4): a,c=e[i],e[(i+1)%4]; P+=[a[0]+(c[0]-a[0])*t+(a[1]+(c[1]-a[1])*t)*.003 for t in(.1,.5,.9)]
    m=(sy0+sy1)/2; T=[('guertel',G,'guertel',1.2,.03),('schnalle',rohr(np.array(P),.0021,6,True),me,1.4,0),('dorn',rohr(np.array([strahl(gb,'vorn',x/100,m/100)[0]+[0,0,.0045] for x in(sx0+.2,(sx0+sx1)/2,sx1)]),.0014,5),me,1.4,0)]
    for si,x,a,c in schl: T.append(('schlaufe',bahn([(x,a),(x,c)],gb,si,.013,.002,.001),'hose',1.2,.05))
    return T

def hemdkragen(b,innen,aussen,dicke=.0025,bauch=.004): return plus(kragen(b,innen,aussen,dicke,bauch),steg([(x*.95,y-.55,z*.95) for x,y,z in innen],.03))
