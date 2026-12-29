"""Haare aus einzelnen Strähnen über dem Haarvolumen: Verlauf und Farbe aus Porträt, Seite und Rücken des Sheets gelesen"""
from figur import *
from PIL import Image
# Wirbel: Punkt, von dem die Haare wegfallen; knoten: Punkt, zu dem sie laufen; welle: Locken (Radius, Länge einer Drehung); L: Länge in Kopfmass; feld: Zusatz
STIL=dict(plan=dict(w=(.05,.10,-.02)),credits=dict(w=(.0,.11,-.05),hell=.82),ich=dict(w=(.0,.11,-.05),welle=(.0022,.045),duenn=.18),upload=dict(w=(0,.11,-.05),kurz=.42,hell=.60,kern=.0002,dicht=2.2),
 schnitt=dict(w=(0,.11,-.04),welle=(.0050,.030),kurz=.75,duenn=.30),community=dict(w=(0,.11,-.04),welle=(.0052,.032),kurz=.8,duenn=.32),
 skript=dict(k=(0,.112,-.052),kr=.060,hell=.62,wellek=(.0050,.026)),shop=dict(k=(0,-.040,-.090),kr=.044,hell=1.3,frei=[[(.060,.030,.030),(.067,-.005,.030),(.070,-.040,.022),(.077,-.075,.020),(.071,-.105,.016),(.078,-.135,.014)],[(-.060,.030,.030),(-.067,-.005,.030),(-.072,-.040,.022),(-.080,-.075,.020),(-.073,-.105,.016),(-.079,-.130,.014)]]),
 studio=dict(w=(.0,.115,-.02),lang=1.35),shorts=dict(w=(.0,.115,-.02),lang=1.35,hell=.66),analyse=dict(w=(.0,.115,-.02),lang=1.8,welle=(.0030,.075),freiN=70,freiB=.0060,frei=[[(-.072,.030,.045),(-.083,-.03,.045),(-.090,-.08,.045),(-.094,-.125,.052),(-.098,-.165,.062),(-.088,-.200,.072)]]),pruefung=dict(w=(.0,.115,-.02),lang=2.0,hell=.70,freiN=60,freiB=.0052,frei=[[(-.072,.030,.045),(-.083,-.03,.045),(-.090,-.08,.045),(-.094,-.125,.052),(-.098,-.145,.062),(-.088,-.172,.072)]]))
lin_=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
BRUST=[None]
def vorBrust(q,P,ab=.006):
    if BRUST[0] is None: return P
    s=q.kopfmass; o=np.array([0,1.65,q.zc]); P=P.copy()
    for p in P:
        w=p*s+o; b=BRUST[0].find_nearest(Vector(w)); n=np.array(b[1]); a=(w-np.array(b[0]))@n
        if a<ab and b[3]<.05: p+=n*(ab-a)/s
    return nd.gaussian_filter1d(P,1.,axis=0,mode='nearest')
def haare3d(q,kv,kf,hv,hf,dichte=.72):
    st=STIL[q.n]; dichte*=st.get('dicht',1); rng=np.random.default_rng(11); V,F=mod(hv,hf,('SMOOTH',dict(factor=.5,iterations=5))); N=nrm(V,F); bvh=BVHTree.FromPolygons(V.tolist(),F.tolist()); hb=BVHTree.FromPolygons(kv.tolist(),kf.tolist())
    hd=[hb.find_nearest(Vector(v)) for v in V]; ab=np.array([(Vector(v)-h[0]).dot(h[1]) if h[3]<.05 else .05 for v,h in zip(V,hd)]); lg=q.n in LANG|BOB
    if 'duenn' in st: V=V-np.array([np.array(h[1]) for h in hd])*(np.clip(ab,0,.03)*st['duenn'])[:,None]; ab=ab*(1-st['duenn']); N=nrm(V,F); bvh=BVHTree.FromPolygons(V.tolist(),F.tolist())
    if BRUST[0] is not None:  # langes Haar liegt auf den Kleidern, nicht darin
        s_=q.kopfmass; o_=np.array([0,1.65,q.zc])
        for i_ in np.where(V[:,1]<-.10)[0]:
            w=V[i_]*s_+o_; b=BRUST[0].find_nearest(Vector(w)); n_=np.array(b[1]); a_=(w-np.array(b[0]))@n_
            if a_<.010 and b[3]<.05: V[i_]=V[i_]+n_*(.010-a_)/s_
            w=V[i_]*s_+o_; d_=np.array([w[0],0,w[2]-q.zc+.01]); d_/=np.linalg.norm(d_)+1e-9
            if d_[2]<-.6:
                for _ in range(3):
                    h_=BRUST[0].ray_cast(Vector(w),Vector(d_),.07)
                    if h_[0] is None: break
                    w=np.array(h_[0])+d_*.009
                V[i_]=(w-o_)/s_
        N=nrm(V,F); bvh=BVHTree.FromPolygons(V.tolist(),F.tolist())
    if 'k' in st:
        f_=np.maximum(ss(V[:,2],.02,.05)*(1-ss(V[:,1],.085,.115)),.8*ss(np.abs(V[:,0]),.045,.07)*(1-ss(V[:,1],.045,.095)))*(np.linalg.norm(V-np.array(st['k']),axis=1)>st['kr']+.012)*.55*np.clip(ab,0,.03); V=V-np.array([np.array(h[1]) for h in hd])*f_[:,None]; N=nrm(V,F); bvh=BVHTree.FromPolygons(V.tolist(),F.tolist()); ab=ab-f_
    # Verlauf
    D={}; X0={'portrait':q.X[0],'seite':q.Z[0],'hinten':q.X[0]}
    for v,(I,ma) in q.A.items():
        m=q.haar[v]&(ma>.5); m=nd.binary_erosion(m,iterations=4 if v=='portrait' else 9); s1,s2=(1.6,7.) if v=='portrait' else (3.,11.); i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True); f=np.clip(I[i[0],i[1]],0,255); Lb=cv2.cvtColor(f.astype('u1'),cv2.COLOR_BGR2LAB).astype('f4'); me=np.median(Lb[m][:,1:],0) if m.any() else np.array([128,128.]); ab_=Lb[...,1:]-me; r_=np.linalg.norm(ab_,axis=2,keepdims=True); hl=np.percentile(Lb[m][:,0],90) if m.any() else 200; Lb[...,0]=np.where(Lb[...,0]>hl,hl+(Lb[...,0]-hl)*.15,Lb[...,0]); Lb[...,1:]=me+ab_*np.minimum(1,(9 if q.n not in('shorts','pruefung','studio') else 14)/np.maximum(r_,1e-3)); f=cv2.cvtColor(np.clip(Lb,0,255).astype('u1'),cv2.COLOR_LAB2BGR).astype('f4'); l=nd.gaussian_filter(np.log(f.mean(2)+8),s1); gy,gx=np.gradient(l); A,B,C=[nd.gaussian_filter(a*m,s2) for a in(gx*gx,gy*gy,gx*gy)]; w=.5*np.arctan2(2*C,A-B)+np.pi/2; kk=np.sqrt((A-B)**2+4*C*C)/(A+B+1e-9)
        D[v]=(np.cos(w),-np.sin(w),kk,m,cv2.GaussianBlur(f.astype('f4'),(0,0),2.2 if v=='portrait' else 3.))
    ij=lambda v,u,y:(np.clip(np.round((q.Y[0]-y)/.0005).astype(int),0,len(q.Y)-1),np.clip(np.round((u-X0[v])/.0005).astype(int),0,D[v][0].shape[1]-1))
    def grund(p,no):
        if 'k' in st:
            k=np.array(st['k']); r=p-k; a=np.linalg.norm(r)
            if a<st['kr']+.012: ax=np.array([0,1.,.0]) if q.n=='skript' else np.array([0,.35,-1.]); d=np.cross(ax,r)+(0 if q.n=='skript' else .0)*r; d=d+no*0
            else: d=k-p+np.array([0,0,0]); d=d/np.linalg.norm(d)
            if q.n=='shop' and p[1]>.05: d=d+np.array([np.sign(p[0])*.6,0,-.2])
        else:
            w=np.array(st['w']); d=p-w; d=d/(np.linalg.norm(d)+1e-9); u=float(ss(-(p[1]-.095),0,.05)); d=d*(1-u)+np.array([0,-1.,-.12 if not lg else 0])*u
            if q.n=='plan': d=grund_plan(p,no)
        d=d-no*(d@no); return d/(np.linalg.norm(d)+1e-9)
    def grund_plan(p,no):
        x,y,z=p; LY=float(np.interp(z,[-.085,-.05,-.01,.036],[.090,.0985,.0975,.0885])); li=x>.028 and y<LY; ob=float(ss(y,.060,.088))
        if li: d=np.array([.10*ob,-.62-.25*(1-ob),-.75])
        else: t=float(ss(z,-.02,.05)); do=np.array([-1.,-.15 if x>0 else -.45,.12*t-.55*(1-t)]); d=do*ob+np.array([0,-.62,-.75])*(1-ob)
        if z<-.05: h=float(ss(-z,.05,.085)); d=d*(1-h)+np.array([(-.75*ob if not li else -.1),-1,-.1])*h
        return d
    def feld(p,no):
        d=grund(p,no); x,y,z=p
        for v,w,bau,u in(('portrait',float(ss(no[2],.25,.6)),lambda a,b:np.array([a,b,0]),x),('seite',float(ss(abs(no[0]),.45,.8))*.8,lambda a,b:np.array([0,b,a]),z),('hinten',float(ss(-no[2],.3,.7))*.8,lambda a,b:np.array([a,b,0]),x)):
            if w<.05: continue
            i,j=ij(v,np.array(u),np.array(y)); R=D[v]
            if not R[3][i,j]: continue
            e=bau(R[0][i,j],R[1][i,j]); e=e-no*(e@no); e/=np.linalg.norm(e)+1e-9; e=e*np.sign(e@d+1e-9); wk=w*min(1,R[2][i,j]*2)*float(ss(e@d,.05,.4) if v!='portrait' else 1.); d=d*(1-wk)+e*wk; d/=np.linalg.norm(d)+1e-9
        return d
    FE=np.array([feld(v,n) for v,n in zip(V[::1],N[::1])]); tv=cKDTree(V)
    def feldg(p,no):
        _,k=tv.query(p,4); d=FE[k]; d=(d*np.sign(d@d[0]+1e-9)[:,None]).sum(0); d-=no*(d@no); return d/(np.linalg.norm(d)+1e-9)
    ub=.0065 if not lg else .010
    def zug(p,sg,s_,mx,haut):
        out=[]; d0=None; frei=0
        for _ in range(mx):
            r=(hb if haut else bvh).find_nearest(Vector(p)); no=np.array(r[1]); c=np.array(r[0])
            if haut: c=c+no*.0007; d=np.array([0,-1,-.05]); d-=no*(d@no); d/=np.linalg.norm(d); d*=sg
            else:
                h=hb.find_nearest(r[0]); tief=(r[0]-h[0]).dot(h[1]) if h[3]<.03 else .03
                if (tief<.0004 and h[3]<.012) or np.linalg.norm(c-p)>.004:
                    frei+=1
                    if frei>int((ub if sg<0 else ub*.6)/s_)+1: break
                    h=hb.find_nearest(Vector(p)); no=np.array(h[1]) if h[3]<.02 else no; c=np.array(h[0])+no*.0006 if h[3]<.006 else p; d=d0 if d0 is not None else feldg(c,no)*sg
                else: d=feldg(c,no)*sg; d=d if d0 is None else d0*.5+d*.5*np.sign(d@d0+.3)
                d=d-no*(d@no); d/=np.linalg.norm(d)+1e-9
            d0=d; out.append((c.copy(),no)); p=c+d*s_
        return out
    aus_=np.where(ab>.0010)[0]; VV,FF,UV,NN,CC=[],[],[],[],[]; nv=0; zahl=[]; kz=st.get('kurz',1)*st.get('lang',1); wl=st.get('welle')
    def lage(r,Lm,br,hoch,ton,M,Q,wahl=None,pt=None,haut=False,locke=1.):
        nonlocal nv
        pt=V[aus_] if pt is None else pt
        if not len(pt): return
        r=r/dichte**.5; t=cKDTree(pt); frei=np.ones(len(pt),bool); s_=.0025 if not lg else .004; c0=0
        for a in rng.permutation(len(pt)):
            if not frei[a]: continue
            p=pt[a]
            if wahl is not None and not wahl(p): continue
            frei[t.query_ball_point(p,r*(.8 if p[1]<.03 and not lg else 1))]=False; L_=rng.uniform(*Lm)*(1 if haut else kz)*(1 if p[1]>.055 or haut or lg or 'k' in st else .72 if p[1]>-.01 else .5); vo=rng.uniform(.3,.6)
            A=zug(p,-1,s_,max(2,int(L_*vo/s_)),haut)[1:][::-1]+zug(p,1,s_,max(3,int(L_*(1-vo)/s_)),haut)
            if len(A)<5: continue
            P_=np.array([e[0] for e in A]); N_=np.array([e[1] for e in A]); P_=nd.gaussian_filter1d(P_,1.2,axis=0,mode='nearest'); N_=nd.gaussian_filter1d(N_,2.5,axis=0,mode='nearest'); x_=np.arange(len(P_)); y_=np.linspace(0,len(P_)-1,M); P_=np.stack([np.interp(y_,x_,P_[:,j]) for j in range(3)],1); N_=np.stack([np.interp(y_,x_,N_[:,j]) for j in range(3)],1); N_/=np.linalg.norm(N_,axis=1,keepdims=True)+1e-9
            T_=np.gradient(P_,axis=0); T_/=np.linalg.norm(T_,axis=1,keepdims=True)+1e-9; W=np.cross(N_,T_); W/=np.linalg.norm(W,axis=1,keepdims=True)+1e-9; u=np.linspace(0,1,M); ll=(len(A)-1)*s_
            wl=st.get('welle') or (st.get('wellek') if 'k' in st and np.linalg.norm(p-np.array(st['k']))<st['kr']+.012 else None)
            if wl and not haut and locke: ph=rng.uniform(0,6.28)+2*np.pi*u*ll/wl[1]*rng.uniform(.8,1.3); ra=wl[0]*locke*rng.uniform(.6,1.3)*np.interp(u,[0,.15,1],[.2,1,1.15]); P_=P_+(W*np.cos(ph)[:,None]*1.1+N_*(np.sin(ph)[:,None]*.8+.5))*ra[:,None]; T_=np.gradient(P_,axis=0); T_/=np.linalg.norm(T_,axis=1,keepdims=True)+1e-9; W=np.cross(N_,T_); W/=np.linalg.norm(W,axis=1,keepdims=True)+1e-9
            gr=1. if p[1]>.055 or lg else .75; b=rng.uniform(*br)*gr*np.interp(u,[0,.2,.7,1],[.75,1,1,.55]); h0=rng.uniform(*hoch)*gr; h=h0*np.interp(u,[0,.18,.7,1],[.15,1,1,.45]); kr=rng.uniform(-.0015,.0015)*np.sin(u*np.pi); kip=rng.uniform(-.25,.25); e=np.linspace(-1,1,Q)
            G=P_[:,None]+W[:,None]*(e[None,:,None]*b[:,None,None]+kr[:,None,None])+N_[:,None]*(h[:,None]+(1-e[None]**2)*b[:,None]*.30+kip*e[None]*b[:,None])[...,None]; n2=N_[:,None]+W[:,None]*e[None,:,None]*.55; n2/=np.linalg.norm(n2,axis=-1,keepdims=True); va=rng.integers(0,4); fl=rng.choice([-1,1]); U=np.stack(np.broadcast_arrays((va+.5+e[None]*fl*.47)/4,u[:,None]),-1)
            VV.append(G.reshape(-1,3)); NN.append(n2.reshape(-1,3)); UV.append(U.reshape(-1,2)); CC.append(np.full(M*Q,ton*rng.normal(1,.10)*(.86+.28*(h0-hoch[0])/(hoch[1]-hoch[0]+1e-9)))); FF.extend(t_ for i_ in range(M-1) for j in range(Q-1) for t_ in((nv+(i_+1)*Q+j,nv+(i_+1)*Q+j+1,nv+i_*Q+j+1),(nv+(i_+1)*Q+j,nv+i_*Q+j+1,nv+i_*Q+j))); nv+=M*Q; c0+=1
        zahl.append(c0)
    # Schläfe: Haar auf der Haut, wo die Seitenansicht Haar zeigt
    if not lg and 'k' not in st:
        kn=nrm(kv,kf); i,j=ij('seite',kv[:,2],kv[:,1]); ok=(D['seite'][3][i,j])&(np.abs(kn[:,0])>.5)&(kv[:,2]>q.ohr_[2]-.004)&(kv[:,2]<.048)&(kv[:,1]<.050)&(kv[:,1]>q.ohr_[1]); lage(.0034,(.018,.028),(.0030,.0044),(.0002,.0010),.86,5,2,None,kv[ok],True)
    g=1.25 if lg else 1.; mM=1.4 if lg else 1
    lage(.0092*g,(.050,.080),(.0058,.0078),(.0002,.0010),.72,int(7*mM),2,locke=.5)
    lage(.0106*g,(.055,.095),(.0038*g,.0062*g),(.0010,.0028),1.0,int(8*mM),3 if not wl else 2)
    lage(.0150*g,(.045,.085),(.0018,.0034),(.0024,.0042),1.12,int(8*mM) if not wl else int(14*mM),3 if not wl else 2,(lambda p:p[1]>.03) if not wl and not lg else None,locke=1.25)
    for K in st.get('frei',[]):  # einzelne lose Strähnen
        from scipy.interpolate import CubicSpline as CS
        for _ in range(st.get('freiN',4)):
            K_=np.array(K)+rng.normal(0,st.get('freiB',.0012),(len(K),3)); M=16; P_=CS(np.linspace(0,1,len(K)),K_)(np.linspace(0,1,M)); N_=P_*[1,0,.6]+[0,0,.02]; N_/=np.linalg.norm(N_,axis=1,keepdims=True); T_=np.gradient(P_,axis=0); T_/=np.linalg.norm(T_,axis=1,keepdims=True); W=np.cross(N_,T_); e=np.array([-1.,1.]); P_=vorBrust(q,P_); b=rng.uniform(.0018,.0036)*(1 if 'freiN' not in st else 1.7)*np.interp(np.linspace(0,1,M),[0,.2,.7,1],[.6,1,.9,.4]); G=P_[:,None]+W[:,None]*(e[None]*b[:,None])[...,None]; va=rng.integers(0,4); U=np.stack(np.broadcast_arrays((va+.5+e[None]*.47)/4,np.linspace(0,1,M)[:,None]),-1); VV.append(G.reshape(-1,3)); NN.append(np.repeat(N_,2,0)); UV.append(U.reshape(-1,2)); CC.append(np.full(M*2,rng.uniform(.85,1.1))); FF.extend(t_ for i_ in range(M-1) for t_ in((nv+i_*2+2,nv+i_*2+3,nv+i_*2+1),(nv+i_*2+2,nv+i_*2+1,nv+i_*2))); nv+=M*2
    P=np.concatenate(VV); NO=np.concatenate(NN); U=np.concatenate(UV); to=np.concatenate(CC); nk=len(P)
    # dunkler Kern darunter
    ke=st.get('kern',.0026 if not lg else -1); k=ab>ke; kk=F[k[F].all(1)]; v_,f_=eng(V-N*(.0012 if ke>.001 or lg else -.0004),kk); v_,f_=klein(v_,f_,1500); n_=nrm(v_,f_); FF=np.concatenate([np.array(FF),f_+nk]); P=np.concatenate([P,v_]); NO=np.concatenate([NO,n_]); U=np.concatenate([U,np.full((len(v_),2),[.125,.5])]); to=np.concatenate([to,np.full(len(v_),.42 if ke>.001 or lg else .9)])
    bn=N[tv.query(P)[1]]; W_=np.stack([ss(bn[:,2],.1,.5)+.35*ss(bn[:,1],.6,.95),ss(np.abs(bn[:,0]),.3,.8)*(1-ss(bn[:,2],.1,.5)),ss(-bn[:,2],.2,.7)],1)+1e-3; C=0
    for a,(v,u) in enumerate((('portrait',P[:,0]),('seite',P[:,2]),('hinten',P[:,0]))): i,j=ij(v,u,P[:,1]); C=C+D[v][4][i,j]*W_[:,a:a+1]
    C=lin_(np.clip(C/W_.sum(1,keepdims=True),0,255)/255)[:,::-1]
    if q.n=='plan': LY=np.interp(P[:,2],[-.085,-.05,-.01,.036],[.090,.0985,.0975,.0885]); sch=ss(P[:,0],.028,.036)*np.exp(-(np.clip(LY-P[:,1],-.0005,None)/.0055)**2)*(P[:,1]<LY+.0005)*ss(P[:,2],-.090,-.075); C=C*(1-.62*sch)[:,None]
    C=C*to[:,None]*(1+.8*np.clip(-bn[:,1]+.2,0,1)*ss(bn[:,2],.2,.7)*(not lg))[:,None]*2.15*st.get('hell',1.); print('Strähnen',zahl,'Dreiecke',len(FF),end=' ')
    return P,NO,U,np.sqrt(np.clip(C,0,1)),FF
