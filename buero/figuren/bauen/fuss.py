"""Schuhe als eigene Form: Länge und Höhenlinie aus der Seitenansicht, Breite und Drehung aus der Vorderansicht"""
from zub import *
from back import hol
import leib as LB, inspect
_s=inspect.getsource(LB.leib).replace('ys>.13','ys>-1').replace(',.002-Y)',',.062-Y)'); _s=_s.replace("tt=np.clip((SY-ys)/(SY-G[i]['W'][1]),0,1);","tt=np.clip((SY-ys)/(SY-G[i]['W'][1]),0,1); bx=bx*(1-.17*ss(tt,.72,.98)*(q.n in('studio','analyse','community','shop')));"); _s=_s.replace('-.008+.02*tt','-.008+0*tt'); assert '.17*ss(tt' in _s and '+0*tt' in _s; _s=_s.replace("    ok=~np.isnan(M[:,0]); ok[:jb+1]=False","    fuss_knoechel(q,ys,B,tz)\n    ok=~np.isnan(M[:,0]); ok[:jb+1]=False"); assert 'fuss_knoechel' in _s
ZU={'plan','credits','upload','skript','community'}
HEM=dict(plan=.100,credits=.100,skript=.128,studio=.148,schnitt=.122,pruefung=.138,upload=.104,shorts=.148,analyse=.148,community=.136,shop=.146,ich=.132)
def fuss_knoechel(q,ys,B,tz):
    """Hosenbein bis zum Saum, darunter ein schmaler Knöchel statt der Füsse aus dem Umriss"""
    j=int(np.searchsorted(ys,.175)); k=int(np.searchsorted(ys,.21)); hem=HEM[q.n]; f=q.lin['seite'][0]*q.k; b=q.lin['seite'][2]; m=q.V['seite'][1]; heel=min((q.zm-np.where(m[int(b-y/f)])[0][-1]-1)*f for y in(.014,.02,.03,.04)); w=(.030 if q.frau else .034)+(.005 if q.n in('skript','community') else 0)
    tz[:j]=tz[j:k].mean(0); za=heel+.062
    for i in(0,1):
        c=B[j,i].mean(); hw=(B[j:k,i,1]-B[j:k,i,0]).mean()/2; 
        for a in range(j):
            u=ss(ys[a],hem-.010,hem); W=hw*(1-u)*0+w*(1-u)+hw*u; B[a,i]=(c-W,c+W); 
            if i==0: z=tz[a].mean(); d=(tz[a,1]-tz[a,0])/2; z,d=z*u+za*(1-u),d*u+(w*1.25)*(1-u); tz[a]=(z-d,z+d)
LB.__dict__['fuss_knoechel']=fuss_knoechel; exec(_s,LB.__dict__); leib_ohne_fuss=LB.__dict__['leib']
FLACH={'pruefung'}; STIEFEL={'skript','community'}
def masse(q,L):
    f=q.lin['seite'][0]*q.k; b=q.lin['seite'][2]; m=q.V['seite'][1]; r=[np.where(m[int(b-y/f)])[0] for y in(.014,.02,.03,.04)]; toe=np.median([(q.zm-w[0])*f for w in r[1:]]); heel=min((q.zm-w[-1]-1)*f for w in r); F=[]
    j=int(.165/L['h']); 
    for i,s in((0,-1),(1,1)):
        xa=L['B'][j,i].mean(); xt=np.mean([a+b_ for a,b_ in q.laeufe(.022,'vorn') if (a+b_)*s>0 and b_-a>.05] or [2*xa+.08*s])/2; bw=np.mean([b_-a for a,b_ in q.laeufe(.022,'vorn') if (a+b_)*s>0 and b_-a>.05] or [.11]); w=np.clip(np.arctan2(abs(xt)-abs(xa),toe-.055-(heel+.06)),.05,.32); F.append((s,xa,w,bw))
    B=np.mean([a[3] for a in F]); q.fuss=(toe,heel,F,np.clip(B*.90,.088,.108)); return q.fuss
def dreh(q,i): 
    toe,heel,F,B=q.fuss; s,xa,w,_=F[i]; za=heel+.065; return s,xa,za,s*w
def innen(q,P,i):  # Welt -> Fuss
    s,xa,za,w=dreh(q,i); x,z=P[:,0]-xa,P[:,2]-za; return np.stack([x*np.cos(w)-z*np.sin(w),P[:,1],x*np.sin(w)+z*np.cos(w)+za],1)
def aussen(q,P,i):
    s,xa,za,w=dreh(q,i); x,z=P[:,0],P[:,2]-za; return np.stack([x*np.cos(w)+z*np.sin(w)+xa,P[:,1],-x*np.sin(w)+z*np.cos(w)+za],1)
def schuhe(q,L):
    toe,heel,F,B=masse(q,L); Le=toe-heel; k=Le/.285; T=[]; fs=q.lin['seite'][0]*q.k; m=q.V['seite'][1]; bo=q.lin['seite'][2]
    t=np.array([0,.004,.010,.018,.03,.045,.06,.075,.09,.105,.12,.135,.15,.165,.18,.195,.21,.225,.24,.253,.264,.274,.281,.285])*k
    br=np.interp(t/k,[0,.004,.012,.03,.055,.085,.12,.16,.20,.235,.262,.278,.285],[.30,.46,.66,.87,.985,1.0,.93,.80,.72,.71,.66,.50,.30])*B/2
    ho=np.interp(t/k,[0,.004,.012,.03,.055,.08,.105,.13,.15,.17,.24,.285],[.026,.034,.042,.049,.054,.063,.080,.100,.112,.114,.106,.100] if q.n not in FLACH else [.018,.026,.033,.039,.043,.049,.062,.082,.094,.098,.092,.085])
    if q.n in STIEFEL: ho=ho+.012*ss(t/k,.11,.15)
    # Sohle: Unterkante aus dem Umriss (Absatz)
    un=[]
    for a in t: c=np.where(m[:, int(np.clip(q.zm-(toe-a)/fs,0,m.shape[1]-1))])[0]; un.append(max((bo-c[-1]-1)*fs,0) if len(c) else 0)
    un=np.clip(np.array(un),0,.045); un[:5]=np.minimum(un[:5],.012); un=np.where(un>.007,un,0) if q.n not in('schnitt','shorts','ich','pruefung') else un*0; un=nd.median_filter(un,3); un[(t/k>(.225 if q.n=='skript' else .200))|(t/k<.09)]=0; un[-3:]=0
    n=22; w=np.linspace(0,2*np.pi,n,endpoint=False); c,s_=np.cos(w),np.sin(w)
    def huelle(b,lo,hi,mi,eo,eu,z):
        V=[]
        for j in range(len(t)):
            e=np.where(s_>0,eo,eu); r=(np.abs(c)**e+np.abs(s_)**e)**(-1/e); V.append(np.stack([b[j]*c*r,np.where(s_>0,mi[j]+(hi[j]-mi[j])*s_*r,mi[j]+(mi[j]-lo[j])*s_*r),np.full(n,z[j])],1))
        V=np.concatenate(V); F_=[]
        for j in range(len(t)-1):
            for i in range(n): a,b_,d,e=j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i; F_+=[(a,b_,d),(a,d,e)]
        for j,q_ in((0,1),(len(t)-1,0)): K=len(V); V=np.vstack([V,V[j*n:j*n+n].mean(0)]); F_+=[((j*n+(i+1)%n,j*n+i,K) if q_ else (j*n+i,j*n+(i+1)%n,K)) for i in range(n)]
        return richtig(V,np.array(F_))
    z=toe-t; so=np.full(len(t),.017)+np.maximum(un-.0,0); 
    so=np.maximum(.017,un+.010); ob=huelle(br,so-.004,ho,so+.012,2.35,4.0,z); sl=huelle(br*1.045+.001,un,so+.002,(un+so)/2,5.0,5.0,np.interp(z,[heel,toe],[heel-.002,toe+.002]))
    for i in(0,1):
        for v,f in(ob,sl): u=v.copy(); T.append(richtig(aussen(q,u,i),f))
    return zusammen(T)
def farbe_schuh(q,P,N):
    toe,heel,F,B=q.fuss; i=(P[:,0]>0).astype(int); Q=np.where(i[:,None]==0,innen(q,P,0),innen(q,P,1)); M=np.where(i[:,None]==0,*[innen(q,P+N*.01,j)-innen(q,P,j) for j in(0,1)]); M/=np.maximum(np.linalg.norm(M,axis=1,keepdims=True),1e-9); fs=q.lin['seite'][0]*q.k
    if not hasattr(q,'sb'):  # Seite: fern vom Rand nehmen
        I,m=q.V['seite']; d=nd.distance_transform_edt(m); i_=nd.distance_transform_edt(~(d>2.6),return_distances=False,return_indices=True); q.sb=I[i_[0],i_[1]].astype('f4'); I,m=q.V['vorn']; d=nd.distance_transform_edt(m); i_=nd.distance_transform_edt(~(d>1.8),return_distances=False,return_indices=True); q.vb=I[i_[0],i_[1]].astype('f4')
    y,z=Q[:,1],Q[:,2]; ys_=np.minimum(np.maximum(y,.010),np.interp(toe-z,[0,.03,.08,.12,.16,.3],[.022,.040,.055,.08,.095,.095])); se=hol(q.sb,q.zm-np.clip(z,heel+.014,toe-.006)/fs,q.pz(ys_,'seite'))
    yv=y+np.clip(toe-z,0,.3)*.19; vo=hol(q.vb,q.xm+P[:,0]/q.k,q.pz(np.clip(yv,.010,.125),'vorn'))
    zz=np.linspace(heel+.03,toe-.05,40); sf=np.median(hol(q.sb,q.zm-zz/fs,q.pz(np.full(40,.011),'seite')),0); w=((1-ss(y,.017,.021))*.85)[:,None]; se=se*(1-w)+sf*w; vo=vo*(1-w)+sf*w
    a=ss(M[:,2]*.75+np.maximum(M[:,1],0)*.95-np.abs(M[:,0])*.45,.12,.50)*(y>.02)*ss(z,heel+.10,heel+.14); c=vo*a[:,None]+se*(1-a[:,None]); return np.where((M[:,1]<-.85)[:,None]&(y<.05)[:,None],np.array([[38,42,48.]]),c)
