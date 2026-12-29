from leib import *
LANG={'pruefung','analyse'}; BOB={'studio','shorts'}
def kopf(q,leib_=None):
    n=q.n;p=q.p; ed=p[1]-p[0]; kp=.063/ed; xm=(p[0]+p[1])/2; h=.003
    G=np.fromfile(f'kopf/{n}.f32','f4').reshape(70,130,94).copy(); gm=nd.grey_opening(G,size=(1,5,1)); mx=np.abs(np.arange(70)*.003-.1035)<.026; my=np.abs(np.arange(130)*.003-.23-MUNDY)<.011; G[np.ix_(mx,my)]=gm[np.ix_(mx,my)]
    R,mr=q.V['portrait']; S,ms=q.V['seite']; f,a,b=q.lin['seite']; ks=q.k*f/q.kopfmass
    ytop=(p[2]-np.where(mr.sum(1)>3)[0][0])*kp            # Scheitel über den Augen
    yS=lambda y:(a+(ytop-y)/ks)                            # Seitenzeile für Höhe y
    yn,ym,yk,yh=[(p[2]-v)*kp for v in(p[5],p[4],p[6],p[7])]
    def zl(y,v='s'):
        j=int(np.clip(yS(y),0,ms.shape[0]-1)); i=np.where(ms[j])[0]; return i[0],i[-1]+1
    nas=min(zl(y)[0] for y in np.linspace(yn-.012,yn+.012,9)); zp=lambda px:.1045-(px-nas)*ks
    X=np.arange(-.156,.1561,h);Y=np.arange(-.30,.27,h);Z=np.arange(-.24,.135,h); N=len(Y)
    # Gesicht auf die Masse der Person bringen
    yc=np.interp(Y,[-.40,yk-.02,yk,ym,yn,0,.3],[-.40-(yk+.02+.121)*0-.02,-.139,-.119,MUNDY,-.036,0,.3])
    row=lambda y:np.where(mr[int(np.clip(p[2]-y/kp,0,mr.shape[0]-1))])[0]
    fx=1.0
    if n not in LANG|BOB|{'shop','skript'}:
        jw=(row(ym-.012)[-1]-row(ym-.012)[0])/2*kp; j=int(round((MUNDY-.012+.23)/h)); c=np.where(G[:,j].min(1)<0)[0]; fx=np.clip(jw/((c[-1]-c[0]+1)*h/2),.92,1.12)
    sx=np.interp(Y,[-.14,-.05,.02],[fx,fx,min(1.04,1+(fx-1)*.5)])
    I=(X[:,None]/sx[None]+.1035)/h; J=np.broadcast_to((yc+.23)/h,I.shape); K=(Z+.14)/h
    g=nd.map_coordinates(G,[np.repeat(I[...,None],len(Z),2),np.repeat(J[...,None],len(Z),2),np.broadcast_to(K,(len(X),N,len(Z)))],order=1,mode='nearest')
    if n in FRAU: pass
    # Haar als Hülle aus Porträt und Seite
    W=np.zeros((N,2));D=np.zeros((N,2)); unten=-.155 if n in LANG else yk+.0 if n in BOB else -.075
    for j,y in enumerate(Y):
        if y>ytop-.001: W[j]=W[j-1]*.6;D[j]=D[j-1].mean()+(D[j-1]-D[j-1].mean())*.6;continue
        r=row(y); W[j]=((r[0]-xm)*kp,(r[-1]+1-xm)*kp); s=zl(y); D[j]=(zp(s[1]),zp(s[0]))
    if n not in LANG|BOB:
        m=ss(Y,.0,.045); lim=.0735+.0015; W[:,0]=np.maximum(W[:,0],-(lim+.05*m)); W[:,1]=np.minimum(W[:,1],lim+.05*m)
    else: W=np.clip(W,-.15,.15)
    kin=Y<yk+.01; D[:,1]=np.minimum(D[:,1],np.interp(Y,[yh-.03,yh+.008],[.028 if n not in LANG|BOB else .045,.2])); vg=np.array([Z[np.where(g[52,j]<0)[0]].max() if (g[52,j]<0).any() else -.02 for j in range(N)]); D[:,1]=np.where(Y<.1,np.minimum(D[:,1],vg+.013),D[:,1]); 
    if n in LANG|BOB: D[:,1]=np.minimum(D[:,1],np.interp(Y,[-.125,-.06],[.0,.2]))
    W=g1(W,1.8);D=g1(D,1.8); D[:,0]=np.minimum(D[:,0],D[:,1]-.02)
    cx,hx,cz,hz=W.mean(1),np.maximum((W[:,1]-W[:,0])/2,.003),D.mean(1),np.maximum((D[:,1]-D[:,0])/2,.003)
    # Tiefe vorn und hinten getrennt um z=-0.02, sonst kippt der Schädel nach vorn
    z0=np.clip(np.full(N,-.018),D[:,0]+.01,D[:,1]-.01); zz=Z[None,None]-z0[None,:,None]; tief=np.where(zz>0,(D[:,1]-z0)[None,:,None],(z0-D[:,0])[None,:,None])
    r=(np.abs((X[:,None]-cx[None])/hx[None])[...,None]**2.25+np.abs(zz/tief)**2.25)**(1/2.25); H=(r-1)*np.minimum(hx[None,:,None],tief)
    H=np.maximum(H,(unten-Y)[None,:,None]); H=np.maximum(H,(Y-ytop+.002)[None,:,None]); 
    if n in LANG|BOB: H=np.maximum(H,np.minimum(np.minimum(.060-np.abs(X)[:,None,None],(yk+.008-Y)[None,:,None]),(Z+.035)[None,None,:]))
    d=smin(g,H,.007); hals=(q.halsschnitt-.05-1.65)/q.kopfmass; d=np.maximum(d,(hals-Y)[None,:,None])
    haar=(H<g); s_=q.kopfmass; q.zc=(q.zm-nas)*q.lin['seite'][0]*q.k-.1045*s_
    if leib_:
        L,ob=leib_; wx,wy,wz=np.meshgrid(X*s_,Y*s_+1.65,Z*s_+q.zc,indexing='ij'); ld=nd.map_coordinates(L['d'],[(wx-L['X'][0])/L['h'],(wy-L['ys'][0])/L['h'],(wz-L['Z'][0])/L['h']],order=1,mode='nearest'); u=np.interp(wz,L['Z'],ob); d=np.where(wy<u-.004,np.maximum(d,np.where((wz<.03)|(wy<u-.02),ld+.008,-9)),d)
    dg=np.stack(np.gradient(nd.gaussian_filter(d,2.6)),-1); o_=np.array([X[0],Y[0],Z[0]])
    def normal(v): n=np.stack([nd.map_coordinates(dg[...,i],((v-o_)/h).T,order=1,mode='nearest') for i in range(3)],-1); return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    q.normal=normal
    v,fa=netz(d,X,Y,Z,h,.55); hh=nd.map_coordinates(haar.astype('f4'),((v-[X[0],Y[0],Z[0]])/h).T,order=1)
    q.kp=kp;q.xmid=xm;q.ks=ks;q.nas=nas;q.ytop=ytop;q.dz=0.0;q.yS=yS
    return v,fa,hh
if __name__=='__main__':
    import sys
    A=[]
    for n in sys.argv[1:]:
        q=Person(n); q.halsschnitt=1.50; v,f,hh=kopf(q); nn=normalen(v,f); print(n,len(v),len(f),'oben',round(q.ytop,3)); im=[]
        for r in(0,45,90,180):
            a=np.radians(r); x=v[:,0]*np.cos(a)-v[:,2]*np.sin(a); z=v[:,0]*np.sin(a)+v[:,2]*np.cos(a); nz=nn[:,0]*np.sin(a)+nn[:,2]*np.cos(a); o=np.argsort(z); o=o[nz[o]>0]; I=np.full((330,220),30,'u1'); px=(110+x[o]*560).astype(int).clip(1,217);py=(170-v[o,1]*560).astype(int).clip(1,327); c=(50+190*np.clip(nz[o]*.75+nn[o,1]*.35,0,1)).astype('u1')
            for dx in(0,1):
                for dy in(0,1): I[py+dy,px+dx]=c
            im.append(I)
        A.append(np.hstack(im))
    z=[np.hstack(A[i:i+2]) for i in range(0,len(A),2)]; cv2.imwrite('k.jpg',np.vstack(z))
