from basis import *
from skimage import measure
import fast_simplification, xatlas
g1=lambda a,s:nd.gaussian_filter1d(np.asarray(a,float),s,axis=0,mode='nearest')
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
smin=lambda a,b,k:np.minimum(a,b)-(np.maximum(k-np.abs(a-b),0)/k)**2*k*.25
def leib(q,h=0.007):
    ys=np.arange(-0.006,1.60,h); N=len(ys); mitte=[];arme=[[None]*N,[None]*N]; beine=[None]*N; tz=[]
    for j,y in enumerate(ys):
        L=q.laeufe(max(y,.004),'vorn'); S=q.laeufe(max(y,.004),'seite'); tz.append((S[0][0],S[-1][1]) if S else tz[-1])
        aussen=lambda r:abs((r[0]+r[1])/2)>.215 and y>.62 and len(L)>1
        A=[r for r in L if aussen(r)]; M=[r for r in L if not aussen(r)]
        for r in A: arme[int(r[0]+r[1]>0)][j]=r
        l=[r for r in M if r[0]+r[1]<0 and r[1]<.09]; rr=[r for r in M if r[0]+r[1]>0 and r[0]>-.09]
        if len(M)>1 and l and rr and y<1.0: beine[j]=((min(a for a,_ in l),max(b for _,b in l)),(min(a for a,_ in rr),max(b for _,b in rr))); mitte.append(None)
        else: mitte.append((min(a for a,_ in M),max(b for _,b in M)) if M else None)
    tz=np.array(tz)
    # Schritt: oberste Zeile mit zwei Beinen
    jb=max(j for j in range(N) if beine[j] and ys[j]<.93); 
    ja=[min(j for j in range(N) if ys[j]>.95 and arme[i][j] is None) for i in(0,1)]   # Achsel
    M=np.array([m if m else (np.nan,np.nan) for m in mitte]); 
    B=np.full((N,2,2),np.nan)
    for j in range(jb+1):
        if beine[j]: B[j]=beine[j]
    for i in(0,1):
        for c in(0,1):
            v=B[:jb+1,i,c]; ok=~np.isnan(v); B[:jb+1,i,c]=np.interp(np.arange(jb+1),np.where(ok)[0],v[ok]); B[jb+1:,i,c]=B[jb-2:jb+1,i,c].mean()
    ok=~np.isnan(M[:,0]); ok[:jb+1]=False
    for c in(0,1): M[:,c]=np.interp(np.arange(N),np.where(ok)[0],M[ok,c])
    F=M.copy(); sx=[None,None]; SY=SCHY
    G={}; A=np.full((N,2,2),np.nan)
    for i,s in((0,-1),(1,1)):
        a=np.array([r if r else(np.nan,np.nan) for r in arme[i]]); j0=ja[i]; u=[j for j in range(N) if arme[i][j] and j<j0]; tip=min(u); ytip=ys[tip]
        br=np.nanmean(a[j0-9:j0-1,1]-a[j0-9:j0-1,0]); aus=F[:,1 if s>0 else 0]*s; ja_=ss(ys,ys[j0]-.02,1.40)
        t0=np.nanmean(np.abs(M[j0-6:j0-1, 1 if s>0 else 0])); 
        for j in range(tip,N):
            if j<j0 and not np.isnan(a[j,0]): A[j,i]=a[j]
            else: o=aus[min(j,int(np.searchsorted(ys,1.40)))]; A[j,i]=sorted((s*o,s*(o-br)))
        sx[i]=abs(A[np.searchsorted(ys,1.40),i].mean())
        top=np.where(ys>=1.42,aus,np.minimum(aus,t0+(sx[i]-t0)*ss(ys,ys[j0]-.03,1.42))); col=1 if s>0 else 0; k=ys>ys[j0]-.03; M[k,col]=s*top[k]
        m=A[:,i].mean(1); S0=np.array([s*sx[i],SY]); T=np.array([m[tip:tip+4].mean(),ytip]); W=S0+(T-S0)*.755; E_=S0+(T-S0)*.755*OBERARM/(OBERARM+UNTERARM)
        for P_ in(W,E_): P_[0]=np.interp(P_[1],ys[tip:],m[tip:])
        G[i]=dict(S=S0,E=E_,W=W,tip=tip)
    M=g1(M,1.1); tz=g1(tz,1.0); A=np.where(np.isnan(A),A,A)
    X=np.arange(-.40,.4001,h); Z=np.arange(-.24,.2401,h); xx,zz=X[:,None,None],Z[None,None,:]; Y=ys[None,:,None]
    def se(c,hx,cz,hz,p): 
        hx,hz=np.maximum(hx,.004)[None,:,None],np.maximum(hz,.004)[None,:,None]; r=(np.abs((xx-c[None,:,None])/hx)**p+np.abs((zz-cz[None,:,None])/hz)**p)**(1/p); return (r-1)*np.minimum(hx,hz)
    cz,hz=tz.mean(1),(tz[:,1]-tz[:,0])/2
    rumpf=se(M.mean(1),(M[:,1]-M[:,0])/2,cz,hz,2.35); rumpf_=rumpf+.004; rumpf=np.maximum(rumpf,ys[jb]+.004-Y); teile=[rumpf]
    lz=[];
    for i in(0,1):
        b=g1(B[:,i],.8); bx=(b[:,1]-b[:,0])/2; hb=hz.copy(); d=np.maximum(rumpf*0+0,0)
        f=se(b.mean(1),bx,cz,np.minimum(hb,np.where(ys>.13,bx*1.45+.012,9)),2.3); f=np.maximum(np.maximum(f,Y-(ys[jb]+.05)),.002-Y); teile.append(f)
    for i,s in((0,-1),(1,1)):
        a=A[:,i].copy(); t=G[i]['tip']; a[:t]=a[t]; a=g1(a,1.0); bx=(a[:,1]-a[:,0])/2; tt=np.clip((SY-ys)/(SY-G[i]['W'][1]),0,1); f=se(a.mean(1),bx,-.008+.02*tt,bx*np.where(ys>1.15,1.2,1.12),2.0)
        kap=np.sqrt((xx-s*sx[i])**2+(Y-(SY-.035))**2+(zz+.008)**2)-bx[np.searchsorted(ys,1.38)]*1.0; f=np.where(Y>SY-.035,kap,f); f=np.maximum(f,G[i]['W'][1]-.0-Y); teile.append(f)
    schritt=np.maximum(np.maximum(rumpf_,np.abs(xx)-.055),np.maximum(ys[jb]-.03+np.abs(xx)*.0-Y,Y-ys[jb]-.03)); d=np.minimum(teile[0],smin(np.minimum(teile[1],teile[2]),schritt,.01))
    for f in teile[3:]: d=smin(d,f,.022)
    return dict(d=d,teile=teile,X=X,ys=ys,Z=Z,h=h,G=G,B=B,jb=jb,tz=tz,M=M,sx=sx,F=F)
def netz(d,X,Y,Z,h,sig=.7):
    v,f,_,_=measure.marching_cubes(np.pad(nd.gaussian_filter(d,sig),1,constant_values=.05),0); v=(v-1)*h+[X[0],Y[0],Z[0]]; return v.astype('f4'),f.astype(np.int64)
def normalen(v,f):
    n=np.zeros_like(v); c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); [np.add.at(n,f[:,i],c) for i in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
if __name__=='__main__':
    import sys,time; t=time.time()
    for n in sys.argv[1:]:
        q=Person(n); L=leib(q); v,f=netz(L['d'],L['X'],L['ys'],L['Z'],L['h']); nn=normalen(v,f); print(n,len(v),len(f),'Schritt',round(L['ys'][L['jb']],2),'sx',np.round(L['sx'],3),'W',L['G'][1]['W'].round(3),round(time.time()-t,1), 'aussen' if (nn*(v-v.mean(0))).sum()>0 else 'innen')
        im=[]
        for r in(0,60,90,180,240):
            a=np.radians(r); x=v[:,0]*np.cos(a)-v[:,2]*np.sin(a); z=v[:,0]*np.sin(a)+v[:,2]*np.cos(a); nz=nn[:,0]*np.sin(a)+nn[:,2]*np.cos(a); o=np.argsort(z); I=np.full((560,300),30,'u1'); o=o[nz[o]>0]; px=(150+x[o]*330).astype(int); py=(550-v[o,1]*330).astype(int); c=(60+190*np.clip(nz[o]*.8+nn[o,1]*.3,0,1)).astype('u1')
            for dx in(0,1):
                for dy in(0,1): I[py+dy,px+dx]=c
            im.append(I)
        cv2.imwrite(f'leib_{n}.png',np.hstack(im))
