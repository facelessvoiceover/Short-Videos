"""Baukasten in Blender: Kleidung aus den Umrissen der Sheets, jedes Stück mit eigener Fläche, Dicke und offenem Saum.
Masse der Figur: Meter, x rechts im Bild (Vorderansicht), y Höhe, z nach vorn. Blender dient als Formwerkzeug (gleiche Achsen)."""
import bpy,bmesh,math,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage import measure
import fast_simplification
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def smin(a,b,k): return np.minimum(a,b)-(np.maximum(k-np.abs(a-b),0)/k)**2*k*.25
def obj(V,F):
    m=bpy.data.meshes.new('o'); m.from_pydata(np.asarray(V,float).tolist(),[],[tuple(int(i) for i in f) for f in F]); o=bpy.data.objects.new('o',m); bpy.context.scene.collection.objects.link(o); return o
def aus(o):
    d=bpy.context.evaluated_depsgraph_get(); m=o.evaluated_get(d).to_mesh(); m.calc_loop_triangles(); V=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',V); T=np.empty(len(m.loop_triangles)*3,int); m.loop_triangles.foreach_get('vertices',T); bpy.data.objects.remove(o); return V.reshape(-1,3),T.reshape(-1,3)
def mod(V,F,*ms):
    o=obj(V,F)
    for t,k in ms:
        s=o.modifiers.new(t,t); [setattr(s,a,b) for a,b in k.items()]
    return aus(o)
def nrm(v,f):
    n=np.zeros_like(v,float); c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); [np.add.at(n,f[:,i],c) for i in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def eng(V,F):
    k=np.unique(F,return_inverse=True); return V[k[0]],k[1].reshape(-1,3)
def flaeche(d,X,Y,Z,sig=1.2,weg=0.):
    """Fläche, auf der das Feld d gleich weg ist, Normalen nach aussen"""
    v,f,_,_=measure.marching_cubes(np.pad(nd.gaussian_filter(d.astype('f4'),sig)-weg,1,constant_values=.05),0); v=(v-1)*[X[1]-X[0],Y[1]-Y[0],Z[1]-Z[0]]+[X[0],Y[0],Z[0]]; f=f.astype(np.int64)
    c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); return (v,f) if (v[f[:,0]]*c).sum()>0 else (v,f[:,::-1])
def schneide(V,F,g):
    """behält, wo g<=0; schneidet Dreiecke genau auf der Linie"""
    g=np.asarray(g,float); g=np.where(np.abs(g)<1e-7,-1e-7,g); i=g[F]>0; s=i.sum(1); R=[F[s==0]]; nV=[V]; n=len(V); K={}
    def mitte(a,b):
        nonlocal n
        k=(min(a,b),max(a,b))
        if k not in K: t=g[a]/(g[a]-g[b]); nV.append((V[a]+(V[b]-V[a])*t)[None]); K[k]=n; n+=1
        return K[k]
    N=[]
    for f,o in zip(F[(s>0)&(s<3)],i[(s>0)&(s<3)]):
        r=int(np.argmax(o)) if o.sum()==1 else int(np.argmin(o)); a,b,c=f[r],f[(r+1)%3],f[(r+2)%3]
        if o.sum()==1: p,q=mitte(a,b),mitte(a,c); N+=[(p,b,c),(p,c,q)]
        else: N.append((a,mitte(a,b),mitte(a,c)))
    F2=np.concatenate([R[0],np.array(N,int).reshape(-1,3)]); return eng(np.concatenate(nV),F2)
def inseln(V,F,anteil=.05):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
    _,l=cc(coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),shape=(len(V),)*2),directed=False); g=np.bincount(l[F[:,0]],minlength=l.max()+1); return eng(V,F[g[l[F[:,0]]]>anteil*g.max()])
def randkanten(F):
    E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); k=np.sort(E,1); u,i,c=np.unique(k,axis=0,return_index=True,return_counts=True); return E[i[c==1]]
def saum(V,F,dicke=.003,tief=.02,wulst=0.):
    """offener Rand: Stoffkante mit Dicke, ein Stück Innenseite. wulst: Umschlag leicht aufgedickt"""
    E=randkanten(F); 
    if not len(E): return V,F
    N=nrm(V,F); r=np.unique(E); m=-np.ones(len(V),int); m[r]=np.arange(len(r)); Vr,Nr=V[r],N[r]; S=np.zeros((len(r),3)); 
    A={}; 
    inn=np.zeros((len(r),3)); c=np.zeros(len(r))  # Richtung in die Fläche hinein
    fr=F[(m[F]>=0).any(1)]; z=V[fr].mean(1)
    for j in range(3): k=m[fr[:,j]]; o=k>=0; np.add.at(inn,k[o],z[o]-V[fr[o,j]]); np.add.at(c,k[o],1)
    inn/=np.maximum(np.linalg.norm(inn,axis=1,keepdims=True),1e-9); inn-=Nr*(inn*Nr).sum(1,keepdims=True); inn/=np.maximum(np.linalg.norm(inn,axis=1,keepdims=True),1e-9)
    # glätten entlang der Kante
    from collections import defaultdict; nb=defaultdict(list); [ (nb[a].append(b),nb[b].append(a)) for a,b in m[E]]
    for _ in range(4): inn=np.array([inn[i]+sum(inn[j] for j in nb[i]) for i in range(len(r))]); inn/=np.maximum(np.linalg.norm(inn,axis=1,keepdims=True),1e-9)
    n=len(V); L=len(r); R=[Vr-inn*dicke*.35-Nr*dicke*.35, Vr-inn*dicke*.35-Nr*dicke*.9, Vr-Nr*dicke*1.3+inn*dicke*.3, Vr-Nr*dicke*1.6+inn*tief]; Q=[]
    a,b=m[E[:,0]],m[E[:,1]]; o=[r[a],n+a,n+L+a,n+2*L+a,n+3*L+a]; p=[r[b],n+b,n+L+b,n+2*L+b,n+3*L+b]
    for i in range(4): Q+=[np.stack([p[i],o[i],o[i+1]],1),np.stack([p[i],o[i+1],p[i+1]],1)]
    return np.concatenate([V]+R),np.concatenate([F]+Q)
def klein(V,F,n,agg=3):
    if len(F)<=n: return V,F
    a,b=fast_simplification.simplify(V.astype('f4'),F.astype('i4'),target_count=int(n),agg=agg); return a.astype(float),b.astype(np.int64)
def baum(*T): 
    V=[];F=[];k=0
    for v,f in T: V+=v.tolist(); F+=(f+k).tolist(); k+=len(v)
    return BVHTree.FromPolygons(V,F)
ROT={'vorn':(1,0,0,-1),'hinten':(-1,0,0,1),'li':(0,0,0,0)}
def strahl(b,sicht,u,y,tiefe=None):
    """Punkt auf der Fläche unter dem Bildpunkt. u in Metern: vorn x, hinten x (Weltrichtung), seite z; seite 'l' = Körperseite x<0, 'r' = x>0"""
    if sicht=='vorn': o,d=Vector((u,y,1)),Vector((0,0,-1))
    elif sicht=='hinten': o,d=Vector((u,y,-1)),Vector((0,0,1))
    elif sicht=='l': o,d=Vector((-1,y,u)),Vector((1,0,0))
    else: o,d=Vector((1,y,u)),Vector((-1,0,0))
    t=b.ray_cast(o,d)
    if t[0] is None: t=b.find_nearest(o+d*(1-.1)); 
    n=t[1] if t[1].dot(d)<0 else -t[1]; return np.array(t[0]),np.array(n)
def auflage(poly,b,sicht='vorn',hoehe=.001,dicke=.0025,raster=.005,rund=.3,woelb=0.,feld=None):
    """Umriss (cm) aus einer Ansicht als eigenes Stoffstück auf die Fläche legen"""
    from matplotlib.path import Path
    P0=np.array(poly,float)/100; q=[]
    for i in range(len(P0)):
        a,c=P0[i],P0[(i+1)%len(P0)]; k=max(1,int(np.linalg.norm(c-a)/raster)); q+=[a+(c-a)*t/k for t in range(k)]
    q=np.array(q); g=np.stack(np.meshgrid(np.arange(q[:,0].min(),q[:,0].max(),raster),np.arange(q[:,1].min(),q[:,1].max(),raster)),-1).reshape(-1,2); g=g[Path(q).contains_points(g)]
    if len(g): g=g[cKDTree(q).query(g)[0]>raster*.6]
    r=delaunay_2d_cdt([Vector(a) for a in np.concatenate([q,g])],[],[list(range(len(q)))],1,1e-6); V=[];N=[]; ra=cKDTree(q).query(np.array([tuple(v) for v in r[0]]))[0]
    for v,e in zip(r[0],ra): p,n=strahl(b,sicht,v[0],v[1]); h=hoehe+dicke+woelb*(1-math.exp(-e/.008)); h=feld(v[0],v[1],h) if feld else h; V.append(p+n*h); N.append(n)
    V=np.array(V); N=np.array(N); F=np.array([t for f in r[2] for t in ([f] if len(f)==3 else [(f[0],f[i],f[i+1]) for i in range(1,len(f)-1)])]); 
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); 
    if (fn*N[F[:,0]]).sum()<0: F=F[:,::-1]
    return mod(V,F,('SOLIDIFY',dict(thickness=dicke+hoehe*.5,offset=-1)),('BEVEL',dict(width=dicke*rund,segments=1,limit_method='ANGLE',angle_limit=.9))) if dicke>0 else (V,F)
def rohr(P,r,m=8,zu=False,flach=1.,auf=None):
    """Rohr oder flaches Band entlang P. flach: Verhältnis quer; auf: Richtung der Dicke je Punkt"""
    P=np.asarray(P,float); n=len(P); T=np.gradient(P,axis=0) if not zu else np.roll(P,-1,0)-np.roll(P,1,0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-12; r=np.broadcast_to(r,n); w=np.arange(m)*2*np.pi/m
    if auf is None:
        u=np.cross(T[0],[0,1.,0]); u=u if np.linalg.norm(u)>.1 else np.cross(T[0],[1.,0,0]); U=[]
        for t in T: u=u-t*(u@t); u=u/np.linalg.norm(u); U.append(u)
        U=np.array(U)
    else: U=np.asarray(auf,float); U=U-T*(U*T).sum(1,keepdims=True); U/=np.linalg.norm(U,axis=1,keepdims=True)
    B=np.cross(T,U); V=(P[:,None]+U[:,None]*(np.cos(w)[None]*r[:,None])[...,None]+B[:,None]*(np.sin(w)[None]*r[:,None]*flach)[...,None]).reshape(-1,3); F=[]
    for i in range(n if zu else n-1):
        for j in range(m): a,b=i*m+j,i*m+(j+1)%m; e,d=((i+1)%n)*m+j,((i+1)%n)*m+(j+1)%m; F+=[(a,b,d),(a,d,e)]
    if not zu:
        for e,f in((0,1),(n-1,0)):
            k=len(V); V=np.vstack([V,P[e]]); F+=[((e*m+(j+1)%m,e*m+j,k) if f else (e*m+j,e*m+(j+1)%m,k)) for j in range(m)]
    F=np.array(F); c=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); return (V,F) if ((V[F[:,0]]-V.mean(0))*c).sum()>0 else (V,F[:,::-1])
def bahn(pts,b,sicht,breite,dicke=.002,hoehe=.0005,n=None,naht=False):
    """Stoffband entlang einer Linie (cm) in einer Ansicht, auf der Fläche liegend"""
    P0=np.array(pts,float)/100; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P0,axis=0),axis=1))]; n=n or max(4,int(s[-1]/.008)); t=np.linspace(0,s[-1],n); u=[np.interp(t,s,P0[:,i]) for i in(0,1)]; Q=[strahl(b,sicht,a,c) for a,c in zip(*u)]; P=np.array([a[0] for a in Q]); N=np.array([a[1] for a in Q]); P=nd.gaussian_filter1d(P,1,axis=0,mode='nearest'); N=nd.gaussian_filter1d(N,2,axis=0,mode='nearest'); return streifen(P+N*(hoehe+dicke/2),N,breite,dicke)
def streifen(P,N,breite,dicke):
    """flaches Band: Querschnitt Rechteck mit gebrochenen Kanten"""
    P=np.asarray(P,float); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-12; N=N-T*(N*T).sum(1,keepdims=True); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12; B=np.cross(T,N); w=np.broadcast_to(breite,len(P))[:,None]/2; d=dicke/2; K=[(-1,-1),(-1,.5),(-.86,1),(.86,1),(1,.5),(1,-1)]; m=len(K); V=np.concatenate([(P+B*w*a+N*d*b)[:,None] for a,b in K],1).reshape(-1,3); F=[]; n=len(P)
    for i in range(n-1):
        for j in range(m): a,b=i*m+j,i*m+(j+1)%m; F+=[(a,b,b+m),(a,b+m,a+m)]
    for e,f in((0,1),(n-1,0)): F+=[((e*m,e*m+j,e*m+j+1) if f else (e*m,e*m+j+1,e*m+j)) for j in range(1,m-1)]
    F=np.array(F); c=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); z=V[F].mean(1); q=P[np.minimum(np.arange(len(F))*0+cKDTree(P).query(z)[1],n-1)]; return (V,F) if ((z-q)*c).sum()>0 else (V,F[:,::-1])
def knopf(x,y,b,sicht='vorn',r=.0055,h=.0025,hoehe=.0005,m=14):
    p,n=strahl(b,sicht,x/100,y/100); return scheibe(p+n*hoehe,n,r,h,m)
def scheibe(p,n,r,h,m=14):
    n=n/np.linalg.norm(n); u=np.cross(n,[0,1,0]); u=u/np.linalg.norm(u) if np.linalg.norm(u)>.1 else np.array([1.,0,0]); v=np.cross(n,u); w=np.arange(m)*2*np.pi/m; R=[(1,0),(1,.7),(.88,1),(.7,1),(.62,.8)]; V=np.concatenate([p+n*h*b+r*a*(np.cos(w)[:,None]*u+np.sin(w)[:,None]*v) for a,b in R]+[(p+n*h*.8)[None]]); F=[]
    for i in range(len(R)-1):
        for j in range(m): a,b=i*m+j,i*m+(j+1)%m; F+=[(a,b,b+m),(a,b+m,a+m)]
    k=len(R)-1; F+=[(k*m+j,k*m+(j+1)%m,len(V)-1) for j in range(m)]; return V,np.array(F)
def plus(*T):
    V=[];F=[];k=0
    for v,f in T: V.append(v);F.append(np.asarray(f)+k);k+=len(v)
    return np.concatenate(V),np.concatenate(F).astype(np.int64)
def sp(t): v,f=t; return v*[-1,1,1],f[:,::-1]
def lofte(A,dicke=0.,sub=0):
    """offene Fläche aus Linien (Reihen, Punkte, 3)"""
    A=np.asarray(A); n,m=A.shape[:2]; i=np.arange(n*m).reshape(n,m); a,b,c,d=i[:-1,:-1].ravel(),i[:-1,1:].ravel(),i[1:,1:].ravel(),i[1:,:-1].ravel(); F=np.concatenate([np.stack([a,b,c],1),np.stack([a,c,d],1)]); V=A.reshape(-1,3)
    ms=[('SOLIDIFY',dict(thickness=dicke,offset=0))] if dicke else []; ms+=[('SUBSURF',dict(levels=sub))] if sub else []; return mod(V,F,*ms) if ms else (V,F)
