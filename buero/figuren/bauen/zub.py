"""Zubehör als echte Form: Brillen und Kopfhörer"""
from koepfe import *
def rohr(P,r,m=7,zu=False,flach=None):
    """Rohr entlang P (n,3). flach=(Breite, Richtung): Band statt Rohr"""
    P=np.asarray(P,float); n=len(P); T=np.gradient(P,axis=0) if not zu else np.roll(P,-1,0)-np.roll(P,1,0); T/=np.linalg.norm(T,axis=1,keepdims=True); U=np.asarray(flach[1] if flach else (0,1,0.02),float); U=np.broadcast_to(U,P.shape); A=np.cross(T,U); A/=np.maximum(np.linalg.norm(A,axis=1,keepdims=True),1e-9); B=np.cross(A,T); w=np.linspace(0,2*np.pi,m,endpoint=False); c,s=np.cos(w),np.sin(w)
    if flach: c,s=np.sign(c)*np.abs(c)**.6,np.sign(s)*np.abs(s)**.6
    V=(P[:,None]+A[:,None]*(c*r)[None,:,None]+B[:,None]*(s*(flach[0] if flach else r))[None,:,None]).reshape(-1,3); F=[]
    for i in range(n if zu else n-1):
        for j in range(m): a,b=i*m+j,i*m+(j+1)%m; e,d=((i+1)%n)*m+j,((i+1)%n)*m+(j+1)%m; F+=[(a,b,d),(a,d,e)]
    if not zu:
        for e_,q_ in((0,1),(n-1,0)):
            k=len(V); V=np.vstack([V,P[e_]]); F+=[((e_*m+(j+1)%m,e_*m+j,k) if q_ else (e_*m+j,e_*m+(j+1)%m,k)) for j in range(m)]
    return richtig(V,np.array(F))
def richtig(V,F):
    n=norm(V,F); 
    c=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); vol=(V[F[:,0]]*c).sum(); return V,(F if vol>0 else F[:,::-1])
def zusammen(T):
    V=[];F=[];o=0
    for v,f in T: V.append(v);F.append(f+o);o+=len(v)
    return np.concatenate(V),np.concatenate(F).astype(np.int64)
GLAS={'credits':dict(c=(.0400,-.0065),a=(.0278,.0278),p=2.0,z=.094,r=.00085,h=(.069,.004)),'pruefung':dict(c=(.0335,-.0060),a=(.0268,.0158),p=4.2,z=.102,r=.00085,h=(.0665,.0035))}
def rand(g,s,n=44):
    w=np.linspace(0,2*np.pi,n,endpoint=False); c,d=np.cos(w),np.sin(w); r=(np.abs(c)**g['p']+np.abs(d)**g['p'])**(-1/g['p']); return s*g['c'][0]+g['a'][0]*c*r,g['c'][1]+g['a'][1]*d*r
def brille(q):
    g=GLAS[q.n]; T=[]; zf=lambda x:g['z']-4.6*np.maximum(np.abs(x)-.015,0)**2*2
    for s in(-1,1):
        x,y=rand(g,s); T.append(rohr(np.stack([x,y,zf(x)],1),g['r'],6,True)); hx,hy=g['h']; ex=g['c'][0]+g['a'][0]
        yo=q.ohr_[0]-.012; pts=np.array([[ex-.001,hy,zf(ex)],[hx,hy,zf(hx)-.003],[hx+.0035,hy,.055],[q.jaw[0]+.006,hy*.6+yo*.4,.030],[q.jaw[0]+.0075,yo,q.ohr_[2]-.004],[q.jaw[0]+.006,yo-.012,q.ohr_[2]-.026]])
        u=np.linspace(0,5,26); P=np.stack([np.interp(u,range(6),g1(pts[:,i],.0001)) for i in range(3)],1); P=np.stack([g1(P[:,i],1.2) for i in range(3)],1); P[0]=pts[0]; P[:,0]*=s; T.append(rohr(P,g['r']*1.1,6))
    xi=g['c'][0]-g['a'][0]; u=np.linspace(-1,1,9); T.append(rohr(np.stack([u*xi,.004+.004*(1-u*u),zf(u*xi)+.002*(1-u*u)],1),g['r']*1.1,6)); return zusammen(T)
def ohne_brille(q):
    """gemalte Fassung aus dem Porträt nehmen, damit sie nicht doppelt steht"""
    g=GLAS[q.n]; I,m=q.A['portrait']; M=np.zeros(m.shape,'u1'); X=lambda x:np.round((x-q.X[0])/.0005).astype(int); Y=lambda y:np.round((q.Y[0]-y)/.0005).astype(int)
    L=I.sum(2); d=cv2.morphologyEx(np.clip(L/3,0,255).astype('u1'),cv2.MORPH_BLACKHAT,np.ones((13,13),'u1'))
    for s in(-1,1): x,y=rand(g,s,90); cv2.polylines(M,[np.stack([X(x),Y(y)],1).reshape(-1,1,2)],True,1,21); hx,hy=g['h']; cv2.line(M,(int(X(s*(g['c'][0]+g['a'][0]-.002))),int(Y(hy))),(int(X(s*(hx+.004))),int(Y(hy))),1,17)
    xi=g['c'][0]-g['a'][0]; cv2.line(M,(int(X(-xi)),int(Y(.006))),(int(X(xi)),int(Y(.006))),1,19)
    y=q.Y[:,None]; x=np.abs(q.X)[None]; cv2.circle(M,(int(X(0)),int(Y(.000))),24,1,-1); K=(M>0)&(d>6); K&=~((y>.0125)&(x<.062)); K=cv2.dilate(K.astype('u1'),np.ones((5,5),'u1')); J=cv2.inpaint(np.clip(I,0,255).astype('u1'),K,6,cv2.INPAINT_TELEA).astype('f4'); q.A['portrait']=(J,m)
HOERER={'upload':dict(u=((103,57),(178,57)),s=(120,260),r=.044),'schnitt':dict(u=((120,55),(168,55)),s=(113,262),r=.040)}
def hoerer(q):
    """in Metern: zwei Muscheln und ein Band um den Nacken"""
    g=HOERER[q.n]; H=q.V['vorn'][0].shape[0]; e=.52*H/359; wx=[(u*e-q.xm)*q.k for u,_ in g['u']]; v=.1*H+g['u'][0][1]*e; y=(q.lin['vorn'][2]-v)*q.lin['vorn'][0]*q.k; S=q.V['seite'][0]; hs=S.shape[0]; zs=(q.zm-g['s'][0]/420*.3*hs)*q.lin['seite'][0]*q.k; ys=(q.lin['seite'][2]-g['s'][1]/420*.3*hs)*q.lin['seite'][0]*q.k; y=(y+ys)/2; T=[]; R=g['r']; E=[]
    for s,x in zip((-1,1),wx):
        x=s*max(abs(x),.055); w=np.linspace(0,2*np.pi,28,endpoint=False); prof=[(-.020,.55),(-.020,.86),(-.012,.97),(-.004,.90),(.0,1.0),(.011,1.0),(.017,.90),(.019,.72),(.0165,.66),(.0165,.05)]; V=np.concatenate([np.stack([np.full(28,s*a),np.cos(w)*R*b,np.sin(w)*R*b*.96],1) for a,b in prof]); n=len(prof); F=[]
        for i in range(n-1):
            for j in range(28): a,b,c,d=i*28+j,i*28+(j+1)%28,(i+1)*28+(j+1)%28,(i+1)*28+j; F+=[(a,b,c),(a,c,d)]
        F+=[(0,j+1,j) for j in range(1,27)]; F+=[((n-1)*28,(n-1)*28+j,(n-1)*28+j+1) for j in range(1,27)]
        t=-s*.42; Rm=np.array([[np.cos(t),0,np.sin(t)],[0,1,0],[-np.sin(t),0,np.cos(t)]]); V=V@Rm.T; mitte=np.array([x,y,zs]); T.append(richtig(V+mitte,np.array(F))); E.append(mitte+np.array([s*.008,R*.80,-R*.45]))
    u=np.linspace(0,np.pi,30); a,b=E; m=(a+b)/2; br=np.linspace(0,1,30); w_=abs(b[0]-a[0])/2; tief=.150; hoch=.052; P=np.stack([m[0]-np.cos(u)*np.maximum(w_,.0)*(1+.22*np.sin(u)),m[1]+hoch*np.sin(u)**1.1,m[2]-tief*np.abs(np.sin(u))**.9],1); T.append(rohr(P,.0055,10,False,(.0165,(0,1,.25)))); q.hoer=(y,zs); return zusammen(T)
