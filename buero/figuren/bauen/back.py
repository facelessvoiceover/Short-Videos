# Farben der Sheets auf Körper und Kopf legen (Atlas), zwei Stufen je Person
from kopf import *
import struct, json, sys, time, os
def fuelle(b,m,rand=1.6,g=1):
    # Farben über den Umriss hinaus ziehen; Randpixel mit Hintergrundfarbe zählen nicht
    b8=np.clip(b,0,255).astype('u1'); La=cv2.cvtColor(b8,cv2.COLOR_BGR2LAB).astype('f4'); dt=nd.distance_transform_edt(m); do=nd.distance_transform_edt(~m); au=do>4*g; i=nd.distance_transform_edt(~au,return_distances=False,return_indices=True) if au.any() else None
    e=dt>rand
    if i is not None: hg=cv2.GaussianBlur(La[i[0],i[1]],(0,0),6); D=np.linalg.norm((La-hg)*[.7,1.3,1.3],axis=2); hgn=m&(D<13)&(dt<16*g); hgn=cv2.dilate(hgn.astype('u1'),np.ones((5*g if g<2 else 7,)*2,'u1'))>0; e&=~((dt<7*g)&(D<17)); e=(dt>7*g)|(e&(cv2.erode(e.astype('u1'),np.ones((2,2),'u1'))>0)); e&=~hgn
    i=nd.distance_transform_edt(~e,return_distances=False,return_indices=True); o=b[i[0],i[1]].astype('f4'); w=cv2.GaussianBlur(o,(0,0),2.2); k=nd.gaussian_filter((~e).astype('f4'),1.0)[...,None]; return o*(1-k)+w*k
    e=nd.distance_transform_edt(m)>rand; i=nd.distance_transform_edt(~e,return_distances=False,return_indices=True); o=b[i[0],i[1]]; w=cv2.GaussianBlur(o,(0,0),2.0); k=nd.gaussian_filter((~e).astype('f4'),1.0)[...,None]; return o*(1-k)+w*k
def hol(b,x,y):
    n=len(x); m=-(-n//4096)*4096; g=lambda v:np.pad(np.asarray(v,'f4')-.5,(0,m-n),mode='edge').reshape(-1,4096) if n else np.zeros((1,1),'f4')
    return cv2.remap(b,g(x),g(y),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).reshape(-1,3)[:n]
def lanczos2(b): return cv2.resize(b,None,fx=2,fy=2,interpolation=cv2.INTER_LANCZOS4)
def raster(uv,f,W,H):
    # Dreiecksnummer und Baryzentrik je Texel
    T=np.full((H,W),-1,np.int32);Bk=np.zeros((H,W,2),'f4'); p=uv*[W,H]-.5
    for i,(a,b,c) in enumerate(f):
        A,Bb,C=p[a],p[b],p[c]; x0,y0=np.floor(np.minimum(np.minimum(A,Bb),C)).astype(int)-1; x1,y1=np.ceil(np.maximum(np.maximum(A,Bb),C)).astype(int)+1; x0=max(x0,0);y0=max(y0,0);x1=min(x1,W-1);y1=min(y1,H-1)
        d=(Bb[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(Bb[1]-A[1])
        if abs(d)<1e-9: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); u=((X-A[0])*(C[1]-A[1])-(C[0]-A[0])*(Y-A[1]))/d; v=((Bb[0]-A[0])*(Y-A[1])-(X-A[0])*(Bb[1]-A[1]))/d
        e=1.2/max(np.sqrt(abs(d)),1); k=(u>=-e)&(v>=-e)&(u+v<=1+e); t=T[y0:y1+1,x0:x1+1]; k&=(t<0)|((u>=0)&(v>=0)&(u+v<=1)); t[k]=i; q=Bk[y0:y1+1,x0:x1+1]; q[k]=np.stack([np.clip(u,0,1),np.clip(v,0,1)],-1)[k]
    return T,Bk
def farbe_leib(q,L,P,N):
    k=q.k; x,y,z=P.T; F=q.f_['vorn'];Ba=q.f_['hinten'];S=q.f_['seite']; pz=lambda v:q.pz(y,v)
    vo=hol(F,q.xm+x/k,pz('vorn')); f=q.lin['hinten'][0]*k; hi=hol(Ba,q.xh-x/f,pz('hinten')); f=q.lin['seite'][0]*k
    zq=z.copy(); se=hol(S,q.zm-zq/f,pz('seite'))
    nx,nz=N[:,0],N[:,2]; arm=np.abs(x)>np.interp(y,[.6,.95,1.40,1.5],[.225,.21,.15,.30]); arm&=y>.62
    ws=np.abs(nx)**4*np.where(arm,0.0,1-ss(y,.46,.64)*(1-ss(y,1.46,1.48)))*(1-ss(np.abs(nz),.55,.75)); ws=np.where(arm&(np.sign(nx)!=np.sign(x)),0,ws)*np.where(y>1.44,1-(ss(np.abs(x),.13,.15) if q.n in LANG else ss(np.abs(x),.06,.08)),1)
    wv=np.maximum(nz+.05,0)**2+1e-4; wh=np.maximum(-nz+.05,0)**2+1e-4; wv=np.where(arm,ss(nz,-.75,.75)+1e-4,wv); wh=np.where(arm,1.0002-wv,wh); 
    if q.n in LANG: k_=ss(y,1.35,1.39); ws=ws*(1-k_)+k_*np.abs(nx)**3*1.5*(1-ss(np.abs(x),.17,.19))
    t=(wv+wh+ws)[:,None]; return (vo*wv[:,None]+hi*wh[:,None]+se*ws[:,None])/t
def farbe_kopf(q,P,N,nur=None):
    p=q.p; x,y,z=P.T; X_=lambda x:q.xmid+x/q.kp; yk=(p[2]-p[6])*q.kp; xh=x*(1-.5*(1-ss(y,yk-.012,yk+.002))) if q.n in OFFEN else x; yp=np.where((y<yk-.010)&(q.n in OFFEN),yk-.010+(y-yk+.010)*.25,y); ax_=np.abs(x); xe=np.where(ax_>.0535,np.sign(x)*(.0535+(ax_-.0535)*.18),x); kz=(ss(y,-.122,-.108)*(1-ss(y,.040,.066))) if q.n not in LANG|BOB else 0; xh=xh*(1-kz)+xe*kz; po=hol(q.f_['portrait'],X_(xh),p[2]-yp/q.kp)
    if q.n not in LANG|BOB|{'credits'}:  # Brauen nicht bis zum Ohr ziehen: Haut von darunter und darüber
        wb=(ss(ax_,.0515,.056)*ss(y,-.004,.004)*(1-ss(y,.034,.042)))[:,None]; x0=np.sign(x)*.053; u_=np.clip((y+.004)/.044,0,1)[:,None]; h0=hol(q.f_['portrait'],X_(x0),np.full(len(x),p[2]+.007/q.kp)); h1=hol(q.f_['portrait'],X_(x0*.93),np.full(len(x),p[2]-.036/q.kp)); po=po*(1-wb)+(h0*(1-u_)+h1*u_)*wb
    zs=np.where((np.abs(x)>.066)&(z>-.03)&(y<.06),-.06-z,z) if q.n in LANG|BOB else z; se=hol(q.f_['seite'],q.nas+(.1045-zs)/q.ks,q.yS(y)); f=q.lin['hinten'][0]*q.k/q.kopfmass; b0=q.lin['hinten'][1]; hi=hol(q.f_['hinten'],q.xhk-x/f,b0+(q.ytop-y)/f)
    nx,nz=N[:,0],N[:,2]; w=np.degrees(np.arctan2(np.abs(nx),nz))
    if not hasattr(q,'ton'):
        haut=lambda c:(c[:,2]>c[:,0]*1.35)&(c[:,2]>120); k=(w>35)&(w<65)&(y<.0)&(y>-.09); a=k&haut(po)&haut(se); q.ton=np.clip(np.median(po[a],0)/np.median(se[a],0),.8,1.25) if a.sum()>50 else np.ones(3); h=lambda c:c.sum(1)<330; a=(w<60)&(y>.05)&h(po); b=(w>75)&(w<105)&(y>.03)&h(se); q.ton2=np.clip(np.median(po[a],0)/np.median(se[b],0),.8,1.25) if min(a.sum(),b.sum())>50 else q.ton; q.ton,q.ton2=(np.ones(3),np.ones(3)) if q.n in LANG else (q.ton,q.ton2); print('Ton',q.ton.round(2),q.ton2.round(2),end=' ')
    hell=ss(se.sum(1),300,420)[:,None]; se=se*(q.ton2*(1-hell)+q.ton*hell); hell=ss(hi.sum(1),300,420)[:,None]; hi=hi*(q.ton2*(1-hell)+q.ton*hell)
    if nur: return np.clip({'po':po,'se':se,'hi':hi}[nur],0,255)
    di=nd.map_coordinates(q.dtp,[p[2]-y/q.kp-.5,X_(xh)-.5],order=1,mode='nearest'); vorn=(ss(z,.03,.052) if q.n in LANG|BOB else ss(z+.024*ss(y,.034,.05),.018,.036))*(1-ss(w,78,98)); vorn=np.maximum(vorn,(ss(np.abs(x),.058,.068) if q.n in LANG|BOB else 0)*(1-ss(w,62,86))); vorn*=ss(di,3,11); pass; vorn=np.maximum(vorn,(1-ss(y,yk-.012,yk-.004))*(1-ss(w,85,105)) if q.n in OFFEN else 0); 
    if q.n not in LANG|BOB: vorn=np.maximum(vorn,(ss(y,.030,.040)*(z>-.03)*(w<100)*(po.sum(1)<.62*se.sum(1))*(di>4)).astype('f4'))
    hin=ss(w,112,140)*(1-vorn); vorn=np.maximum(vorn,ss(z,-.01,.03)*ss(N[:,1],.5,.8)); seit=np.clip(1-vorn-hin,0,1); t=(vorn+hin+seit)[:,None]
    return np.clip((po*vorn[:,None]+hi*hin[:,None]+se*seit[:,None])/t,0,255)
def klein(v,f,n): 
    a,b=fast_simplification.simplify(v.astype('f4'),f.astype('i4'),target_count=n,agg=4); return a,b.astype(np.int64)
OFFEN={'ich','schnitt','analyse','pruefung','studio','shorts','shop'}
NUR=os.environ.get('NUR')
def baue(n,ziel='fig'):
    q=Person(n); br=[(y,(lambda l:max((b-a for a,b in l if a<0<b),default=9))(q.laeufe(y,'vorn'))) for y in np.arange(1.45,1.58,.005)]
    q.halsschnitt=1.505 if n in LANG else min(br,key=lambda t:t[1])[0]
    q.f_={v:fuelle(*q.V[v],*((4,2) if v=='portrait' else (3.4,1))) for v in q.V}
    q.dtp=nd.distance_transform_edt(q.V['portrait'][1]).astype('f4'); mh=q.V['hinten'][1]; a=q.lin['hinten'][1]; hz=slice(a+12,a+50); q.xhk=np.mean([np.where(r)[0][[0,-1]].mean()+.5 for r in mh[hz]])
    L=leib(q); kin=1.65+(q.p[2]-q.p[6])*.063/(q.p[1]-q.p[0])*q.kopfmass; oben=np.interp(L['Z'],[-.05,.045],[max(q.halsschnitt+.02,kin+.02),min(kin-(.045 if q.n in OFFEN else .02),q.halsschnitt+(0 if q.n in OFFEN else .012))]); d=np.maximum(L['d'],L['ys'][None,:,None]-oben[None,None,:]); print('Kinn',round(kin,3),end=' '); bv,bf=netz(d,L['X'],L['ys'],L['Z'],L['h'])
    s=q.kopfmass; kv,kf,_=kopf(q,(L,oben)); zc=q.zc; print(n,'Hals',round(q.halsschnitt,3),'zc',round(zc,3),'Kopf',round(s,2),end=' ')
    out={}
    for st,(nb,nk,TW,skal) in {'nah':(11000,11000,1024,2.6),'fern':(2600,1700,512,2.0)}.items():
        v1,f1=klein(bv,bf,nb); v2,f2=klein(kv,kf,nk); n1=normalen(v1,f1); n2=q.normal(v2)
        fn=np.cross(v2[f2[:,1]]-v2[f2[:,0]],v2[f2[:,2]]-v2[f2[:,0]]); fn/=np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-12); mz=v2[f2].mean(1); vor=(fn[:,2]>.28)&(mz[:,2]>.0)&(mz[:,1]>-.16)
        at=xatlas.Atlas(); at.add_mesh(v1.astype('f4'),f1.astype('u4'),n1.astype('f4')); r=f2[~vor]; at.add_mesh((v2*skal).astype('f4'),r.astype('u4'),n2.astype('f4')); co=xatlas.ChartOptions(); co.max_iterations=2; po=xatlas.PackOptions(); po.resolution=TW; po.padding=3; po.bilinear=True; at.generate(co,po)
        m1,i1,u1=at[0]; m2,i2,u2=at[1]; H1=at.height; W1=at.width; hoch=TW; fac=min(1.0,1.0); 
        # unteres Drittel: Gesicht flach von vorn
        GX,GY=(.30,.42); gs=TW*.40/GX; gh=int(GY*gs); TH=TW+int(TW*.5625)//4*4+4
        u1=u1*[1,TW/TH];u2=u2*[1,TW/TH]
        ug,inv=np.unique(f2[vor],return_inverse=True); u3=np.stack([(v2[ug,0]+GX/2)*gs/TW,(TW+4+(.23-v2[ug,1])*gs)/TH],-1); i3=inv.reshape(-1,3)
        V=np.concatenate([v1[m1],v2[m2],v2[ug]]); NN=np.concatenate([n1[m1],n2[m2],n2[ug]]); U=np.concatenate([u1,u2,u3]); a=len(m1);b=a+len(m2); I=np.concatenate([i1,i2+a,i3+b]).astype(np.int64); teil=np.r_[np.zeros(a),np.ones(len(V)-a)]
        T,Bk=raster(U,I,TW,TH); k=T>=0; t=I[T[k]]; w=Bk[k]; w=np.stack([1-w.sum(1),w[:,0],w[:,1]],-1); PP=(V[t]*w[...,None]).sum(1); NP=(NN[t]*w[...,None]).sum(1); NP/=np.maximum(np.linalg.norm(NP,axis=1,keepdims=True),1e-9); ko=T[k]>=len(i1)
        c=np.zeros((len(PP),3),'f4'); c[~ko]=farbe_leib(q,L,PP[~ko],NP[~ko]); c[ko]=farbe_kopf(q,PP[ko],NP[ko],NUR)
        B=np.zeros((TH,TW,3),'f4'); B[k]=c; ix=nd.distance_transform_edt(~k,return_distances=False,return_indices=True); B=B[ix[0],ix[1]]; os.makedirs(ziel,exist_ok=True); cv2.imwrite(f'{ziel}/{n}_{st}.webp',np.clip(B,0,255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,88])
        W=V.copy(); W[a:]=W[a:]*s+[0,1.65,zc]; out[st]=(W,NN,U,I,teil,V)
        print(st,len(V),len(I),(W1,H1),end=' ')
    print(); return q,L,out,zc
