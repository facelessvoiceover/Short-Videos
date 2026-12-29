"""Köpfe: Vorlage des Planers an jedes Gesicht anpassen, Haare als eigene Form darüber"""
from person import *
from skimage import measure
VT=np.load(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'vorlage.npz')); TV=VT['v'].astype('f8')/50000; TF=VT['f'].astype(np.int64)
from grundkopf import runden; TV=runden(TV,TF)
T_J=((-.02,.0695),(-.068,.0585),(-.10,.0466)); T_OHR=(.014,-.050,.0,-.031)
smax=lambda a,b,k:np.maximum(a,b)+np.maximum(k-np.abs(a-b),0)**2/(4*k)
g1=lambda a,s:nd.gaussian_filter1d(np.asarray(a,float),s,axis=0,mode='nearest')
def norm(v,f):
    n=np.zeros_like(v); c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); [np.add.at(n,f[:,i],c) for i in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def gesicht(q):
    x,y,z=TV.T.copy(); yn=(q.nase[1]); A=[-.36,-.1174,-.0688,-.049,0,.035,.12]; B=[-.36-(-.1174-q.yk),q.yk,q.ym,yn,0,.035,.12]; Y=np.interp(y,A,B); ax=np.abs(x)
    kt=np.interp(y,[-.16,-.1174,-.10,-.068,-.02,.03,.06],[.0545,.050,.0466+.004,.0605,.0695,.0715,.065]); j=q.jaw; kp_=np.interp(y,[-.16,-.1174,-.10,-.068,-.02,.03,.06],[q.hals[0],j[2]*.97,j[2]+.003,j[1]+.0005,j[0],min(j[0]+.002,.0715),.065])
    it=np.interp(y,[-.10,-.0688,-.056,-.049,-.035,-.01,.0],[.031,.031,.022,.0165,.0165,.012,.046]); ip=np.interp(y,[-.10,-.0688,-.056,-.049,-.035,-.01,.0],[q.mund,q.mund,q.mund*.4+q.nase[0]*.6,q.nase[0],q.nase[0],.012,.046])
    ip=np.minimum(ip,kp_-.004); X=np.where(ax<it,ax*ip/it,np.where(ax<kt,ip+(ax-it)*(kp_-ip)/(kt-it),kp_+(ax-kt)))
    # Ohren an ihren Platz
    w=ss(ax,.066,.077)*(y<.05)*(y>-.09)*(z<.03); o=T_OHR; p=q.ohr_; hoch=(p[0]-p[1])/(o[0]-o[1]); Yo=p[1]+(y-o[1])*hoch; Zo=(p[2]+p[3])/2+(z-(o[2]+o[3])/2)*np.clip((p[2]-p[3])/(o[2]-o[3]),.6,1.25); Y=Y*(1-w)+Yo*w; Z=z*(1-w)+Zo*w
    if q.n in LANG|BOB: we=ss(ax,.066,.077)*(Y<.05)*(Y>-.09); X=np.where(x<0,X*(1-we)+np.minimum(X,.062)*we,X*(1-we)+(.066+(X-.066)*.7 if q.n!='pruefung' else np.minimum(X,.060))*we)
    # Hals: Tiefe
    h=1-ss(Y,q.yk-.055,q.yk-.012); Z=Z+h*(q.hals[1]-.054)*ss(Z,-.09,.03)
    if q.n not in LANG|BOB|{'shop'}:  # Nacken: Tiefe nach der Seitenansicht
        _,mb=q.A['seite']; yb=np.arange(-.10,.012,.002); hin=np.array([q.Z[np.where(mb[int(round((q.Y[0]-y_)/.0005))]>.5)[0][0]] for y_ in yb]); c_=np.where(q.haar['seite'][:,(q.Z<-.045)&(q.Z>-.09)].sum(1)>12)[0]; nu=q.Y[c_[-1]] if len(c_) else -.06; hin=hin+.0085*ss(yb,nu-.004,nu+.012); te=np.array([Z[(np.abs(Y-y_)<.004)&(np.abs(X)<.02)].min() for y_ in yb]); f_=np.clip(g1(hin/te,2),.72,1.12); f_=np.interp(Y,yb,f_); f_=f_*(1-ss(Y,-.02,.012))+ss(Y,-.02,.012); Z=np.where(Z<0,Z*f_,Z)
    # Profil auf den Umriss der Seite ziehen
    I,ma=q.A['seite']; Yp=q.Y; ma=cv2.GaussianBlur(np.clip(ma,0,1),(0,0),2); vor=np.array([q.Z[np.where(r>.5)[0][-1]] if (r>.5).any() else 0 for r in ma]); ym=np.arange(q.yk-.004,.075,.001); zs=np.interp(ym,Yp[::-1],vor[::-1]); 
    P_=np.stack([X,Y,Z],1); C_=np.concatenate([P_]+[P_[TF]@np.array(c_) for c_ in((1/3,1/3,1/3),(.6,.2,.2),(.2,.6,.2),(.2,.2,.6),(.5,.5,0),(0,.5,.5),(.5,0,.5))]) if 0 else np.concatenate([P_]+[(P_[TF[:,0]]*a_+P_[TF[:,1]]*b_+P_[TF[:,2]]*c_) for a_,b_,c_ in((1/3,1/3,1/3),(.6,.2,.2),(.2,.6,.2),(.2,.2,.6),(.5,.5,0),(0,.5,.5),(.5,0,.5))]); mi=(np.abs(C_[:,0])<np.where(C_[:,1]>.015,.05,.018)); b=np.round((C_[mi,1]-ym[0])/.001).astype(int); ok=(b>=0)&(b<len(ym)); zm=np.full(len(ym),np.nan); 
    for i,v in zip(b[ok],C_[mi,2][ok]): zm[i]=v if np.isnan(zm[i]) else max(zm[i],v)
    k=~np.isnan(zm); zm=np.interp(ym,ym[k],zm[k]); zv=nd.gaussian_filter1d(zm,1.5); dz=zs-zv-.0005; st=.050 if q.n in {'plan','credits','upload'} else .030; dz*=(1-ss(ym,st-.008,st+.012))*ss(ym,q.yk,q.yk+.010)
    if q.n in BRILLE: k=(ym<-.022)|(ym>.024); dz=np.interp(ym,ym[k],dz[k])
    dz=np.clip(nd.gaussian_filter1d(dz,2.2),-.016,.012); br=np.interp(ym,[q.yk,q.ym-.01,q.ym+.004,-.04,0,.015,.04,.07],[.034,.032,.026,.017,.016,.024,.048,.055]); g=ss(Z,.025,.06)*(Y>q.yk-.002); Z=Z+np.interp(Y,ym,dz,left=dz[0]*0)*np.exp(-(np.abs(X)/np.interp(Y,ym,br))**2.4)*g
    # Hals und Kiefer nicht breiter als im Porträt: Umriss von vorn je Höhe messen, unter dem Ohr einziehen
    if q.n not in('skript',):
        W3=X*(1+np.clip(.075-Z,-.03,.12)/1.45); yb=np.arange(-.20,-.055,.004); br=g1([W3[(np.abs(Y-y_)<.004)].max() for y_ in yb],1.2); so=np.interp(yb,[-.20,q.yk,-.075],[q.hals[0]*.97,q.hals[0]*.97,q.jaw[1]*1.03]); fa_=np.minimum(1,so/br); fa_=1-(1-fa_)*ss(-yb,.066,.090)*(1-ss(-yb,.112,.140)); print('Hals',br[[10,20,30]].round(4),so[[10,20,30]].round(4),end=' '); X=X*np.interp(Y,yb,g1(fa_,1.2))
    q.dz=dz; return np.stack([np.sign(x)*X,Y,Z],1)
KN=dict(skript=[((0,.112,-.052),(.069,.064,.062))],shop=[((0,-.040,-.090),(.050,.046,.036))])
LOCK={'schnitt':(.0045,95),'community':(.0055,80),'skript':(.0018,150),'ich':(.0022,85)}
def feld2(M,dx): M=M>.5; return (nd.distance_transform_edt(~M)-nd.distance_transform_edt(M))*dx
def haare(q,V,h=.0022):
    n=q.n; X=np.arange(-.165,.166,h);Y=np.arange(-.40 if n in LANG else -.16,.205,h);Z=np.arange(-.215,.145,h);N=len(Y); Hp,Hs,Hh=[q.haar[v] for v in('portrait','seite','hinten')]; Hu=Hh; iY=lambda y:np.clip(np.round((q.Y[0]-y)/.0005).astype(int),0,len(q.Y)-1)
    mp=q.A['portrait'][1]>.5; ms=q.A['seite'][1]>.5; W=np.full((N,2),np.nan);D=np.full((N,2),np.nan)
    for j,y in enumerate(Y):
        i=iY(y); r=np.where((mp[i]&(np.abs(q.X)<.155)) if y>-.09 else Hp[i])[0]; s=np.where(ms[i] if y>-.09 else Hs[i])[0]
        if len(r) and y<q.ytop-.002: W[j]=q.X[r[0]],q.X[r[-1]]
        if len(s) and y<q.ytop-.002: D[j]=q.Z[s[0]],q.Z[s[-1]]
    if n not in LANG|BOB:  # Ohren zählen nicht zum Haar
        lim=q.jaw[0]+.006; m=ss(Y,q.ohr_[0]-.004,q.ohr_[0]+.022); W[:,0]=np.maximum(W[:,0],-(lim+.08*m)); W[:,1]=np.minimum(W[:,1],lim+.08*m)
    if n=='skript':
        j0=np.searchsorted(Y,.035); 
        for j in range(j0,N): u=(Y[j]-.035)/.075; f=np.sqrt(max(1-u*u,0)); W[j]=W[j0]*f if f>.05 else np.nan; c=(-.004,-.004); D[j]=(-.004+(D[j0,0]+.004)*f,-.004+(D[j0,1]+.004)*f) if f>.05 else np.nan
    if n=='shop': k=Y<.03; D[k,0]=np.maximum(D[k,0],np.interp(Y[k],[-.11,-.05,.03],[-.055,-.066,-.088]))
    if n in BOB|LANG: u=Y<-.085; D[u,1]=np.fmax(D[u,1],.042)
    if n in LANG and hasattr(q,'rueck'): u=ss(-Y,.05,.12); D[:,0]=np.where(np.isnan(D[:,0]),q.rueck(Y),D[:,0]*(1-u)+np.maximum(D[:,0],q.rueck(Y)-.013)*u); u=np.where(Y<-.13)[0]; e_=[(lambda r:(q.X[r[0]],q.X[r[-1]]) if len(r) else (np.nan,np.nan))(np.where(Hh[iY(Y[j])])[0]) for j in u]; W[u]=np.stack([np.fmin(W[u,0],[a for a,_ in e_]),np.fmax(W[u,1],[b for _,b in e_])],1)
    ok=~np.isnan(W[:,0])&~np.isnan(D[:,0]); jo=np.where(ok)[0][-1]; ju=np.where(ok)[0][0]
    for A in(W,D):
        for c in(0,1): A[:,c]=np.interp(np.arange(N),np.where(ok)[0],A[ok,c])
    for j in range(jo+1,N): W[j]=W[jo].mean()+(W[j-1]-W[jo].mean())*.55; D[j]=D[jo].mean()+(D[j-1]-D[jo].mean())*.55
    sg=1.6 if n in LOCK else 3.0; g=g1(W,sg),g1(D,sg); W,D=g; D[:,0]=np.minimum(D[:,0],D[:,1]-.02); cx,hx=W.mean(1),np.maximum((W[:,1]-W[:,0])/2,.003); z0=np.clip(np.full(N,-.015),D[:,0]+.01,D[:,1]-.01); zz=Z[None,None]-z0[None,:,None]; tf=np.where(zz>0,(D[:,1]-z0)[None,:,None],(z0-D[:,0])[None,:,None]); ex=np.full(N,2.3) if n not in LANG else 2.6+3*ss(-Y,.10,.2); ex=ex[None,:,None]
    r=(np.abs((X[:,None]-cx[None])/hx[None])[...,None]**ex+np.abs(zz/tf)**ex)**(1/ex); r=np.minimum(r,9); H=((r-1)*np.minimum(hx[None,:,None],tf)).astype('f4'); H=np.maximum(H,(Y-(q.ytop-.001 if n!='skript' else .109))[None,:,None])
    if n in BOB: H=np.maximum(H,(-.098-Y)[None,:,None])
    x3,y3,z3=X[:,None,None],Y[None,:,None],Z[None,None]
    for c,a in KN.get(n,[]): e=(np.sqrt(((x3-c[0])/a[0])**2+((y3-c[1])/a[1])**2+((z3-c[2])/a[2])**2)-1)*min(a); k=.008; H=np.minimum(H,e)-np.maximum(k-np.abs(H-e),0)**2/(4*k)
    # Haare nur, wo die Ansichten Haare zeigen
    frei=lambda v,H:(H|(nd.binary_dilation(q.A[v][1]<.5,iterations=9)&((q.Y[:,None]>.02)|(n in BOB|LANG)))|(q.A[v][1]<.5)); Hp,Hs,Hh=frei('portrait',Hp),frei('seite',Hs),frei('hinten',Hh)
    sp=cv2.GaussianBlur(feld2(Hp,.0005).astype('f4'),(0,0),2.5); se=cv2.GaussianBlur(feld2(Hs,.0005).astype('f4'),(0,0),3); hh=cv2.GaussianBlur(feld2(Hh,.0005).astype('f4'),(0,0),3)
    hol=lambda F,u,u0:nd.map_coordinates(F,[np.repeat(((q.Y[0]-Y)/.0005)[None],len(u),0),np.repeat(((u-u0)/.0005)[:,None],N,1)],order=1,mode='nearest')
    CP=hol(sp,X,q.X[0]); CS=hol(se,Z,q.Z[0]); CH=hol(hh,X,q.X[0]); cs=np.repeat(CS.T[None],len(X),0)
    if n in BOB|LANG: li=x3<-.05 if n!='pruefung' and n!='analyse' else np.abs(x3)>.05; cs=np.where(li,np.minimum(cs,np.maximum(CP[...,None],np.maximum(z3-.038-.25*np.maximum(y3,0),(-.115 if n in BOB else -.21)-y3+0*z3))),cs); cs=nd.gaussian_filter(cs,1.2)

    unt=np.where(Hu.any(1))[0][-1]; vorn=np.interp(Z,[-.02,.012],[-.3,0])[None,None]; hin=np.interp(-Z,[.02,.05],[-.3,0])[None,None]; c0=np.maximum(cs,CP[...,None]+vorn); c0=np.maximum(c0,CH[...,None]+hin) if n not in LANG else c0; K=.014 if n in BOB|LANG else .005; d=smax(H,cs,K); d=smax(d,(q.Y[unt]-Y)[None,:,None],.006);  d=smax(d,CP[...,None]+vorn,.007 if n in BOB|LANG else .004);  d=smax(d,CH[...,None]+hin,.004)
    if n in LANG: d=np.maximum(d,.012*(ss(-Y,.15,.21)[None,:,None]*ss(Z,-.05,-.02)[None,None])-.0+np.where((y3<-.21)&(z3>-.035),9,-9)*0+np.where(True,H,0)*0+d*0 if False else d+.016*ss(-Y,.14,.21)[None,:,None]*ss(Z,-.05,-.02)[None,None])
    # Locken und Strähnen
    a,fr=LOCK.get(n,(.0,1))
    if a: rn=np.random.default_rng(3); G=nd.gaussian_filter(rn.standard_normal(H.shape).astype('f4'),fr and 1/fr/h*.45); G/=G.std(); d=d-a*np.clip(G*.6,-.3,1.2)
    f=d.astype('f4'); q.Hf=(H,X,Y,Z,h); v,fa,_,_=measure.marching_cubes(np.pad(nd.gaussian_filter(f,.6),1,constant_values=.05),0); v=(v-1)*h+[X[0],Y[0],Z[0]]; k,l=nd.label(np.zeros(1)),0
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
    _,lb=cc(coo_matrix((np.ones(len(fa)*2),(np.r_[fa[:,0],fa[:,1]],np.r_[fa[:,1],fa[:,2]])),shape=(len(v),)*2),directed=False); gr=np.bincount(lb); ok=gr[lb]>.03*gr.max(); fa=fa[ok[fa].all(1)]; un,iv=np.unique(fa,return_inverse=True); v,fa=v[un],iv.reshape(-1,3)
    # Kopfhaut unter das Haar drücken
    ho=lambda F,p:nd.map_coordinates(F,((p-[X[0],Y[0],Z[0]])/h).T,order=1,mode='constant',cval=.05)
    V=V.copy(); mi=np.array([0,.0,-.005])
    C0=nd.gaussian_filter(c0.astype('f4'),1)
    for _ in range(45):
        k=(ho(C0,V)<-.0015)&(ho(H,V)>-.0035)&(V[:,1]>-.125)&((np.abs(V[:,0])<q.jaw[0]+.003)|(V[:,1]>q.ohr_[0]+.004))
        if not k.any(): break
        zi=np.stack([0*V[k,0],np.where(V[k,1]<.02,V[k,1],.02),np.full(k.sum(),-.01)],1); V[k]+=(zi-V[k])*.025
    return V,v,fa.astype(np.int64)
def bild(teile,w,B=420,sk=1150,cy=0.0,cz=-.02):
    """Grauschau: Punkte dicht genug gezeichnet"""
    I=np.full((B,B,3),(200,196,190),'u1').astype('f4'); zb=np.full((B,B),-9.)
    for v,n,f,c in teile:
        a=w; R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); p=(v-[0,cy,cz])@R.T; m=n@R.T; fp=p[f]; 
        for u,t in((1/3,1/3),(.6,.2),(.2,.6),(.2,.2),(.8,.1),(.1,.8),(.1,.1),(.45,.45),(.45,.1),(.1,.45)):
            P=fp[:,0]*(1-u-t)+fp[:,1]*u+fp[:,2]*t; M=m[f[:,0]]*(1-u-t)+m[f[:,1]]*u+m[f[:,2]]*t; k=M[:,2]>0; P,M=P[k],M[k]; i=(B/2-P[:,1]*sk).astype(int);j=(B/2+P[:,0]*sk).astype(int); k=(i>=0)&(i<B)&(j>=0)&(j<B); i,j,P,M=i[k],j[k],P[k],M[k]; o=np.argsort(P[:,2]); i,j,P,M=i[o],j[o],P[o],M[o]; g=P[:,2]>=zb[i,j]-1e-4; L=np.clip(M@np.array([-.35,.5,.79]),0,1)*.85+.15; i,j=i[g],j[g]; I[i,j]=np.array(c)*L[g][:,None]; zb[i,j]=P[g,2]
    return I.astype('u1')
if __name__=='__main__':
    n=sys.argv[1]; q=mach(n); V=gesicht(q); V,hv,hf=haare(q,V); t=[(V,norm(V,TF),TF,(170,190,225)),(hv,norm(hv,hf),hf,(80,105,140))]
    if (((hv-hv.mean(0))*t[1][1]).sum())<0: t[1]=(hv,-t[1][1],hf[:,::-1],t[1][3])
    r=np.hstack([bild(t,w) for w in(0,.7,1.5708,3.1416)]); cv2.putText(r,n,(5,25),0,.9,(0,0,200),2); cv2.imwrite(f'k_{n}.png',r); print(n,len(hv),q.dz[::12].round(4))
