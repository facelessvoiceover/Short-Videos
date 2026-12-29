"""Ganze Figur: Kopf aus koepfe.py, Körper aus den Umrissen mit Stofflagen, Farben, Atlas, zwei Stufen"""
from koepfe import *
import koepfe
from fuss import *
import back; from back import fuelle,hol,raster,farbe_leib,klein,OFFEN,normalen
from leib import netz
leib=leib_ohne_fuss
import xatlas,os,sys,time
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# Stofflagen von vorn: (Name, Farbprobe in der Übersicht, Höhe in mm)
LAGE={'plan':[('j',60,150,0),('h',126,90,-7),('h',124,190,-7),('t',143,140,-4),('g',138,240,-9),('u',140,300,-7),('s',140,30,-7)],
'credits':[('j',100,150,3),('h',30,150,0),('h',160,62,-4),('u',130,300,-6),('s',125,20,-4)],
'skript':[('j',140,150,0),('u',140,290,-4),('s',140,30,0)],
'studio':[('j',160,130,4),('j',150,240,4),('h',70,130,0),('h',85,90,0),('s',140,50,-5)],
'schnitt':[('j',100,150,0),('u',130,320,-6),('k',118,60,0),('s',145,35,-5)],
'pruefung':[('j',60,150,0),('b',135,140,-7),('u',130,300,-7),('s',130,50,-9),('hh',85,60,9),('hh',78,90,9)],
'upload':[('j',60,130,0),('h',128,75,-7),('t',143,100,-4),('k',110,60,0),('u',140,320,-6),('s',140,25,-5)],
'shorts':[('j',100,130,0),('u',140,290,-4),('s',140,70,-6)],
'analyse':[('j',160,150,3),('h',65,130,0),('u',130,320,-6),('s',130,50,-6),('hh',85,80,11),('hh',90,60,11)],
'community':[('j',140,150,0),('g',150,238,-6),('u',130,320,-6),('s',140,25,0)],
'shop':[('j',130,220,4),('j',130,130,4),('h',70,130,0),('h',95,90,0),('s',140,60,-5)],
'ich':[('j',130,150,0),('g',140,235,-6),('u',130,320,-6),('s',135,50,-6)]}
def lagen(q):
    F,m=q.V['vorn']; H=F.shape[0]; L=cv2.cvtColor(np.clip(cv2.bilateralFilter(F,7,30,4),0,255).astype('u1'),cv2.COLOR_BGR2LAB).astype('f4')*[.6,1.3,1.3]; e=.52*H/359; c=[];t=[]
    for k,u,v,mm in LAGE[q.n]: y,x=int(.1*H+v*e),int(u*e); c.append(np.median(L[y-3:y+4,x-3:x+4].reshape(-1,3),0)); t.append(mm)
    D=np.stack([np.linalg.norm(L-a,axis=2) for a in c],-1); K=np.argmin(D,-1); R=np.array(t,'f4')[K]; na=np.array([a[0] for a in LAGE[q.n]])[K]; y=(q.lin['vorn'][2]-np.arange(H))*q.lin['vorn'][0]*q.k; x=(np.arange(F.shape[1])-q.xm)*q.k; X,Y=np.meshgrid(x,y)
    R=np.where(na=='u',R*ss(Y,.74,.90),R); R=np.where(np.isin(na,['u','g'])&(Y>1.12),0,R); R=np.where((na=='j')&(Y<.60)&(q.n not in('studio','shop')),0,R); R=np.where((na=='s')&(Y<1.25),0,R); R=np.where(np.isin(na,['h','b','t','k'])&(Y<.9),0,R); R=np.where(np.isin(na,['hh'])&(Y<1.15),0,R); R=np.where((np.isin(na,['hh','k','s']))&(np.abs(X)>.17),0,R)
    R=np.where((na=='s')&(Y>1.25)&(np.abs(X)<.17),R-9*ss(Y,1.40,1.485),R)
    R=cv2.medianBlur(R.astype('f4'),5); R=nd.median_filter(R,7); q.R_=R; return cv2.GaussianBlur(R,(0,0),.7)
def falten(q,v):
    B,m=q.f_[v],q.V[v][1]; l=cv2.cvtColor(np.clip(B,0,255).astype('u1'),cv2.COLOR_BGR2LAB)[...,0].astype('f4')*.39; k=cv2.GaussianBlur(l,(0,0),2.0)-cv2.GaussianBlur(l,(0,0),9); s=max(float(np.std(k[m])),2); d=nd.distance_transform_edt(m); return np.clip(k/s,-1.6,1.6)*1.0*ss(d,2,8)
def relief(q,P,N):
    x,y,z=P.T; h=lambda b,X_,Y_:cv2.remap(b.astype('f4'),(X_-.5).astype('f4').reshape(-1,1)[:32000*0+len(X_)][None,:].reshape(1,-1)[:, :] if 0 else None,None,1) if 0 else nd.map_coordinates(b,[Y_-.5,X_-.5],order=1,mode='nearest')
    vo=ss(N[:,2],.05,.35); hi=ss(-N[:,2],.05,.35); r=h(q.lage,q.xm+x/q.k,q.pz(y,'vorn'))*vo+h(q.fa['vorn'],q.xm+x/q.k,q.pz(y,'vorn'))*vo
    f=q.lin['hinten'][0]*q.k; r+=h(q.fa['hinten'],q.xh-x/f,q.pz(y,'hinten'))*hi; f=q.lin['seite'][0]*q.k; se=ss(np.abs(N[:,0]),.6,.9)*(y<.9); r+=h(q.fa['seite'],q.zm-z/f,q.pz(y,'seite'))*se*.8
    return r*.001*ss(y,.10,.16)
def passe(q):
    """Porträt auf die Vorderansicht schieben (Brust und Kragen), Farbe angleichen"""
    F,mf=q.f_['vorn'],0; R,mr=q.V['portrait']; s=q.kopfmass; f=s*q.kp/q.k; y0=1.65+(q.yk-.03)*s; T=cv2.resize(R,None,fx=f,fy=f,interpolation=cv2.INTER_AREA); a=int((q.p[2]-(q.yk-.035)/q.kp)*f); x0,x1=int((q.xmid-.17/q.kp)*f),int((q.xmid+.17/q.kp)*f); x0=max(x0,6);x1=min(x1,T.shape[1]-6); bg=np.median(np.concatenate([R[2:40,2:30].reshape(-1,3),R[2:40,-30:-2].reshape(-1,3)]),0); u_=[(np.abs(R[j]-bg).max(1)>16).mean()>.5 for j in range(R.shape[0])]; q.phh=min(int(np.where(u_)[0][-1])-3,R.shape[0]); t=T[a:min(T.shape[0]-3,int(q.phh*f)),x0:x1].astype('f4'); fy,A0,B0=q.lin['vorn']; oy=q.pz(1.65,'vorn'); ex=q.xm+(x0/f-q.xmid)*q.kp*s/q.k; ey=oy+(a/f-q.p[2])*q.kp*s/(q.k*fy); D=14; ix,iy=int(round(ex)),int(round(ey)); H=F[iy-D:iy+t.shape[0]+D,ix-D:ix+t.shape[1]+D].astype('f4'); m=cv2.matchTemplate(H,t,cv2.TM_CCOEFF_NORMED); _,v,_,l=cv2.minMaxLoc(m); q.vx=-(ix-D+l[0]-ex)*q.k/(q.kp*s); q.vy=-(iy-D+l[1]-ey)*q.k/(q.kp*s); g=H[l[1]:l[1]+t.shape[0],l[0]:l[0]+t.shape[1]]; w=lambda b:cv2.GaussianBlur(b,(0,0),9)+4; q.pt=np.ones(F.shape,'f4'); yy,xx=iy-D+l[1],ix-D+l[0]; q.pt[yy:yy+t.shape[0],xx:xx+t.shape[1]]=np.clip(w(g)/w(t),.7,1.45); z_=np.zeros(F.shape[:2],bool); z_[yy+4:yy+t.shape[0]-4,xx+4:xx+t.shape[1]-4]=1; i_=nd.distance_transform_edt(~z_,return_distances=False,return_indices=True); q.pt=q.pt[i_[0],i_[1]]; print('Porträt',q.phh,round(v,2),(l[0]-D,l[1]-D),end=' ')
def innen_arm(q,L,x,y,Xv,Xh,jv,jh,k,fv):
    ''' Der Rand der Ärmel trägt Hintergrundfarbe: dort Richtung Armachse abtasten '''
    for i,s_ in((0,-1),(1,1)):
        S_,W_=np.asarray(L['G'][i]['S']),np.asarray(L['G'][i]['W']); al=S_[0]+(W_[0]-S_[0])*(S_[1]-y)/(S_[1]-W_[1]); m=(x*s_>np.interp(y,[.6,.95,1.36],[.235,.215,.17]))&(np.abs(x-al)<.075)&(y<1.36)&(y>W_[1]-.03)
        if not m.any(): continue
        ac=al[m]
        for v,X_,j,z0,f_ in(('vorn',Xv,jv,q.xm,k),('hinten',Xh,jh,q.xh,-fv)):
            d=q.dt[v]; c=z0+ac/f_; X=X_[m]
            for _ in range(8): a=nd.map_coordinates(d,[j[m]-.5,X-.5],order=1,mode='nearest'); X=X+np.where((a<6)&(np.abs(c-X)>1),np.sign(c-X),0)
            X_[m]=X
    return Xv,Xh
def farbe_leib(q,L,P,N):
    P=P.copy()
    for i,s_ in((0,-1),(1,1)):  # Ärmelende: nicht die Hand darunter abtasten
        g=L['G'][i]; S_,W_=np.asarray(g['S']),np.asarray(g['W']); lw=np.linalg.norm(W_-S_); u_=(W_-S_)/lw; t_=(P[:,:2]-S_)@u_; m_=(P[:,0]*s_>.2)&(t_>lw-.016)&(P[:,1]>.6); P[m_,:2]-=u_*(t_[m_]-(lw-.016))[:,None]
    k=q.k; x,y,z=P.T; hm=HEM[q.n]; pz=lambda v,y=y:q.pz(y,v); nx,ny,nz=N.T; ax=np.abs(x); oben_=ss(y,1.36,1.40)
    fv=q.lin['hinten'][0]*q.k; fs=q.lin['seite'][0]*q.k
    # Schulter oben: Zeile knapp unter dem Umriss nehmen, damit kein Rand verschmiert
    def tiefer(v,X_,kk):
        d=q.dt[v]; j=pz(v)-.5; px=X_-.5
        for _ in range(8): a=nd.map_coordinates(d,[j,px],order=1,mode='nearest'); j=j+np.where((a<5)&(y>1.3),1.0,0)
        return j+.5
    Xv=q.xm+x/k; ein=(ax<.05)&(y>.35)&(y<1.0); dv=nd.map_coordinates(q.dt['vorn'],[pz('vorn')-.5,Xv-.5],order=1,mode='nearest'); Xv=np.where(ein&(dv<7),Xv+np.where(x<0,-1,1)*(7-np.minimum(dv,7)),Xv); Xh=q.xh-x/fv; sa=lambda a,w=.03:hm+a+np.maximum(y-hm,0)*(1-a/w*0) if 0 else np.where(y<hm+w,hm+a+(np.maximum(y,hm)-hm)*(w-a)/w,y); jv=np.where(y<.3,pz('vorn',sa(.022,.07)),tiefer('vorn',Xv,k)); jh=np.where(y<.3,pz('hinten',sa(.012,.05)),tiefer('hinten',Xh,fv)); yc=L['ys'][L['jb']]; sk=(1-ss(ax,.03,.065))*(y>yc-.06)*(y<1.0)*(q.n not in('studio','shop')); sk=(1-ss(ax,.05,.075))*ss(y,yc-.06,yc-.05)*(1-ss(y,yc+.03,yc+.075))*(q.n not in('studio','shop')); sx_=np.where(x<0,-1,1)*(np.maximum(ax,.062)-ax)*sk; Xv=Xv*(1-sk)+(q.xm+x/k)*sk+sx_/k; Xh=Xh-sx_/fv; Xv,Xh=innen_arm(q,L,x,y,Xv,Xh,jv,jh,k,fv); vo=hol(q.f_['vorn'],Xv,jv); hi=hol(q.f_['hinten'],Xh,jh); se=hol(q.f_['seite'],q.zm-z/fs,np.where(y<.3,pz('seite',sa(.010,.05)),pz('seite')))
    # Brust und Kragen: das Porträt ist dreimal so scharf wie die Vorderansicht
    s=q.kopfmass; mr=q.V['portrait'][1]; R=q.pk; py=q.p[2]-(y-1.65)/s/q.kp; px=q.xmid+x/s/q.kp+q.vx; py=py+q.vy; hh=q.phh; dp=nd.map_coordinates(q.dtp,[py-.5,px-.5],order=1,mode='constant'); ww=mr.shape[1]; wp=ss(hh-py,8,70)*ss(dp,7,22)*(ss(y,1.28,1.34))*ss(px,10,100)*ss(ww-px,10,100); rt=hol(q.pt,Xv,pz('vorn')); rt=rt+(1-rt)*ss(y,1.43,1.475)[:,None]
    vo=vo*(1-wp[:,None])+hol(R.astype('f4'),px,py)*rt*wp[:,None]
    arm=ax>np.interp(y,[.6,.95,1.40,1.5],[.225,.21,.15,.30]); arm&=y>.62; zr=np.interp(y,L['ys'],L['tz'].mean(1)); zr=np.where(ax>.1,-.008,zr)
    f=nz+.9*np.maximum(ny,0)*np.clip((z-zr)/.03,-1,1); b=np.where(arm,.5,np.where(y>1.3,.14 if q.n in('credits','analyse','studio','shop','pruefung') else .42,.22)); wv=ss(f,-b,b); wh=1-wv
    ws=np.abs(nx)**4*np.where(arm,0,(1-ss(y,.40,.52)))*(1-ss(np.abs(nz),.6,.75))*3; ws=np.where(y>1.3,ss(y,1.445,1.465)*(1-ss(ax,.085,.11))*(1-ss(z,zr-.015,zr+.015))*ss(np.abs(nx),.62,.80)*8,ws)
    if q.n in LANG: k_=ss(y,1.35,1.39); ws=ws*(1-k_)+k_*np.abs(nx)**3*1.5*(1-ss(ax,.17,.19))
    if q.n in('upload','schnitt'): ws=ws*(1-ss(y,1.40,1.44)*(z>.0))
    t=(wv+wh+ws)[:,None]; c=(vo*wv[:,None]+hi*wh[:,None]+se*ws[:,None])/t
    return c
    kn=(1-ss(y,HEM[q.n]-.004,HEM[q.n]+.001))[:,None]  # Knöchel: Hautton
    if q.n in ZU: S=q.V['seite'][0]; j=int(q.pz(.075,'seite')); i_=int(q.zm-(q.fuss[1]+.035)/fs); hc=np.median(S[j-4:j+4,i_-8:i_+8].reshape(-1,3),0); return c*(1-kn)+hc*.62*kn
    R,_=q.V['portrait']; p=q.p; j=int(p[2]+.036/q.kp); hc=np.median(np.concatenate([R[j-6:j+6,int(q.xmid+a*.034/q.kp)-6:int(q.xmid+a*.034/q.kp)+6].reshape(-1,3) for a in(-1,1)]),0); return c*(1-kn)+hc*.86*kn
def korn(q):
    # Bildkorn der kleinen Ansichten glätten (wird sonst zu Wurmmuster), Kanten bleiben
    for v in('vorn','hinten','seite'): b=np.clip(q.f_[v],0,255).astype('f4'); q.f_[v]=cv2.bilateralFilter(b,5,13,1.3)
    if q.n in('credits','analyse','studio','shop'): return
    # einfarbiges Oberteil: grosse Schatten der Sheets abschwächen, sonst Farbkante an Schulter und Ärmel
    H=q.V['vorn'][0].shape[0]; e=.52*H/359; _,u_,v_,_z=LAGE[q.n][0]; zy,zx=int(.1*H+v_*e),int(u_*e); lab=lambda b:cv2.cvtColor(np.clip(b,0,255).astype('u1'),cv2.COLOR_BGR2LAB).astype('f4'); c0=np.median(lab(q.f_['vorn'])[zy-4:zy+5,zx-4:zx+5].reshape(-1,3),0)
    for v in('vorn','hinten'):
        b=q.f_[v]; A=lab(b); h=b.shape[0]; yy=((q.lin[v][2]-np.arange(h))*q.lin[v][0]*q.k)[:,None]; m=((np.hypot(A[...,1]-c0[1],A[...,2]-c0[2])<13)&(np.abs(A[...,0]-c0[0])<55)&(yy>.85)).astype('f4'); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5))); l=b.mean(2)+2; bl=cv2.GaussianBlur(l*m,(0,0),9)/np.maximum(cv2.GaussianBlur(m,(0,0),9),1e-3); z=q.f_['vorn'][zy-4:zy+5,zx-4:zx+5].mean()+2 if v=='vorn' else z; g=np.clip(z/np.maximum(bl,3),.72,1.5)**.6; w=cv2.GaussianBlur(m,(0,0),1.5)*m; q.f_[v]=(b*(1+(g-1)*w)[...,None]).astype('f4')
def flecken(q):
    if q.n in('community','schnitt'):  # heller Grund im Ärmelrand
        for v in('vorn','hinten'):
            F=q.f_[v]; h,w=F.shape[:2]; y=(q.lin[v][2]-np.arange(h))*q.lin[v][0]*q.k; f=q.k if v=='vorn' else q.lin[v][0]*q.k; x=(np.arange(w)-(q.xm if v=='vorn' else q.xh))*f; A=np.clip(F,0,255).astype('u1'); s_=F.max(2)-F.min(2); M=(F.mean(2)>(70 if q.n=='schnitt' else 105))&(s_<(48 if q.n=='schnitt' else 72))&(np.abs(x)[None]>.17)&(y>.72)[:,None]&(y<1.35)[:,None]; print('Grund',v,M.sum(),end=' '); q.f_[v]=cv2.inpaint(A,cv2.dilate(M.astype('u1'),np.ones((5,5),'u1')),4,cv2.INPAINT_TELEA).astype('f4') if M.any() else F
    # heller Grund, der im Schritt durchscheint
    F=q.f_['vorn']; h,w=F.shape[:2]; y=(q.lin['vorn'][2]-np.arange(h))*q.lin['vorn'][0]*q.k; x=(np.arange(w)-q.xm)*q.k; l=F.mean(2); g=cv2.medianBlur(np.clip(l,0,255).astype('u1'),21).astype('f4'); M=((l>g+16)&(np.abs(x)[None]<.035)&(y>.62)[:,None]&(y<.95)[:,None]); 
    if q.n not in('studio','shop'): q.f_['vorn']=cv2.inpaint(np.clip(F,0,255).astype('u1'),cv2.dilate(M.astype('u1'),np.ones((5,5),'u1')),4,cv2.INPAINT_TELEA).astype('f4')
def bilder(q):
    """Je Ansicht ein Bild nur mit Haut und eines nur mit Haar"""
    q.B_={}
    for v,(I,ma) in q.A.items():
        ma=ma>.5; H=q.haar[v]&ma
        if q.n not in('pruefung','shorts','studio'):  # Hautpixel in der Haarmaske aussortieren
            Lb=cv2.cvtColor(np.clip(cv2.GaussianBlur(I,(0,0),2),0,255).astype('u1'),cv2.COLOR_BGR2LAB).astype('f4')*[.5,1,1]; Pm=q.A['portrait'][0]; hx=np.median(Lb[H],0); hy=cv2.cvtColor(np.clip(Pm[(q.Y<-.02)&(q.Y>-.045)][:,np.abs(q.X)<.045],0,255).astype('u1'),cv2.COLOR_BGR2LAB).astype('f4').reshape(-1,3)*[.5,1,1]; hy=np.median(hy,0); H=H&(np.linalg.norm(Lb-hx,axis=2)<np.linalg.norm(Lb-hy,axis=2)*1.05)
        o=nd.distance_transform_edt(ma); Ih=I
        if v=='portrait' and q.n in('studio','shop'):  # gemalte lose Strähnen aus der Haut nehmen, sie liegen als echte Strähnen davor
            A8=np.clip(I,0,255).astype('u1'); La=cv2.cvtColor(cv2.GaussianBlur(A8,(0,0),1.2),cv2.COLOR_BGR2LAB).astype('f4')*[.5,1,1]; YY,XX=np.broadcast_to(q.Y[:,None],ma.shape),np.broadcast_to(q.X[None],ma.shape); sk=np.median(La[(YY>.05)&(YY<.062)&(np.abs(XX-.012)<.014)],0); hr=np.median(La[H],0)
            d=np.linalg.norm(La-sk,axis=2)>np.linalg.norm(La-hr,axis=2)*.42; M=d&(YY>.036)&(np.abs(XX)<.085)&(XX<.0); g_=cv2.medianBlur(cv2.cvtColor(A8,cv2.COLOR_BGR2GRAY),61).astype('f4'); M|=(cv2.GaussianBlur(A8,(0,0),1).mean(2)<g_-9)&(np.abs(XX)>.047)&(YY<.0)&(YY>-.115)
            if q.n=='studio': M=(YY>.013)&(YY<.12)&(XX<-.012)&(XX>-.09)|(cv2.dilate((d&(YY>.036)&(YY<.12)&(XX<.001)&(XX>-.03)).astype('u1'),np.ones((9,9),'u1'))>0)
            M=cv2.dilate((M&ma).astype('u1'),np.ones((11,11) if q.n!='studio' else (3,3),'u1')); print('Strähne',M.sum(),end=' '); mi=np.interp(-q.X,q.X if q.X[0]<q.X[-1] else q.X[::-1],np.arange(len(q.X)) if q.X[0]<q.X[-1] else np.arange(len(q.X))[::-1]).astype('f4'); f_=cv2.remap(I.astype('f4'),np.broadcast_to(mi[None],ma.shape).copy(),np.broadcast_to(np.arange(ma.shape[0],dtype='f4')[:,None],ma.shape).copy(),cv2.INTER_LINEAR); w_=cv2.GaussianBlur(M.astype('f4'),(0,0),2)[...,None]; Ih=(I*(1-w_)+f_*w_).astype('f4'); H=H&~((M>0)&(YY<.075)&(YY>.03)&(np.abs(XX)<.06))
        for art,m in(('haar',H),('haut',ma&~H)):
            if v=='seite' and art=='haut' and q.n in('upload','plan','ich','schnitt','community','credits'): m=m|(H&(nd.distance_transform_edt(H)<60))
            if v=='portrait': m=m if art=='haar' else (m|(H&(nd.distance_transform_edt(H)<(28 if q.n in('upload','plan','ich','schnitt','community','credits') else 10))))
            e=m&(o>(9 if v=='portrait' else 8)); e=e&(nd.distance_transform_edt(m)>(3 if art=='haar' else 1)) if v=='portrait' or 1 else e; dt=nd.distance_transform_edt(~e,return_indices=True); i=dt[1]; J=(Ih if art=='haut' else I)[i[0],i[1]]; w=cv2.GaussianBlur(J,(0,0),4); k=ss(dt[0],1,9)[...,None].astype('f4'); q.B_[v,art]=(J*(1-k)+w*k,nd.distance_transform_edt(m).astype('f4'),-dt[0].astype('f4'))
def probe(q,v,art,x,y):
    u0=q.Z[0] if v=='seite' else q.X[0]; B,di,_=q.B_[v,art]; px,py=(x-u0)/.0005,(q.Y[0]-y)/.0005; return hol(B,px+.5,py+.5),nd.map_coordinates(di,[py,px],order=1,mode='nearest'),nd.map_coordinates(_,[py,px],order=1,mode='nearest')
def farbe_kopf(q,P,N,art):
    x,y,z=P.T; yk=q.yk; yy=np.minimum(y,q.ytop-.008); hals=ss(-y,-yk-.0,-yk+.03) if art=='haut' else 0
    xp=x; 
    if art=='haut': yp=np.maximum(yy,yk-.055) if q.n not in OFFEN else yy; g=np.interp(yp,[-.2,yk-.01,-.02,.05],[.040,.040,q.jaw[0]-.012,.060]); ax=np.abs(x); xp=np.sign(x)*np.where(ax>g,g+(ax-g)*.35,ax)
    else: yp=yy
    lg=q.n in LANG|BOB and art=='haar'
    yv=yp
    if q.n in LANG and art=='haar':  # unter dem Kinn gleiche Zeilen wie der Körper, damit die Haare durchlaufen
        fh,ah,bh=q.lin['hinten']; row=bh-((1.65+y*q.kopfmass)/q.k)/fh; yb=(q.ytop-(row-ah)*q.kh)+q.yk-q.sk; u=ss(-y,.08,.15); yp=y*(1-u)+yb*u
    po,d1,a1=probe(q,'portrait',art,xp,yv); se,d2,a2=probe(q,'seite',art,z if not lg else np.minimum(z,np.interp(y,[.02,.055],[.0,.12])),yp); hi,d3,a3=probe(q,'hinten',art,x,yp)
    if lg:  # Strähnen neben dem Gesicht: Porträt um die Kante herum abwickeln
        if not hasattr(q,'xa'):
            H=q.haar['portrait']; q.xa=[]
            for s_ in(-1,1): e=np.array([np.abs(q.X[np.where(h&(q.X*s_>.03))[0]]).max() if (h&(q.X*s_>.03)).any() else np.nan for h in H]); k=~np.isnan(e); e=np.interp(np.arange(len(e)),np.where(k)[0],e[k]); q.xa.append(g1(e,14))
        xo=np.where(x<0,np.interp(y,q.Y[::-1],q.xa[0][::-1]),np.interp(y,q.Y[::-1],q.xa[1][::-1])); xs=np.sign(x)*np.maximum(xo-.004-np.maximum(.036-z,0)*.62,.058); p2,d_,a_=probe(q,'portrait',art,xs,yv); g=ss(np.abs(x),.046,.064)*(1-ss(y,.075,.10))*(1-ss(N[:,2],.45,.8)); kk=(g>.5)&(y<.03)&(d2>4)
        if kk.sum()>200: p2=p2*np.clip(np.median(se[kk],0)/np.maximum(np.median(p2[kk],0),4),.8,1.5)**.8
        po=po*(1-g[:,None])+p2*g[:,None]; a1=a1*(1-g)+a_*g
    nx,ny,nz=N.T; f=lambda a:np.exp(np.clip(a,-60,0)/14)+1e-4
    if art=='haut':
        w=np.degrees(np.arctan2(np.abs(nx),nz)); ohr=(np.abs(x)>q.jaw[0]+.002)&(y<.045)&(y>-.07); u_=ss(y,.012,.022)*(q.n not in LANG|BOB); vo=(1-ss(w,46,70))*ss(z,-.02,.01); vo=np.maximum(vo,hals*(z>-.02)*(1-ss(w,85,105))); vo=np.where(ohr,vo*.25,vo); hw=ss(w,105,135)*(1-vo); sw=np.clip(1-vo-hw,0,1)
    else:
        vo=np.maximum(nz,0)**1.5*ss(z,-.05,.0); sw=np.abs(nx)**1.5; hw=np.maximum(-nz,0)**1.5; to=np.maximum(ny,0)**2; vo=vo+to*ss(z,-.05,.02); hw=hw+to*(1-ss(z,-.05,.02)); vo,sw,hw=vo**2,sw**2,hw**2
    if lg: g=ss(z,-.035,-.008)*(np.abs(x)>.045); g=g*(1-ss(y,.02,.055)); vo=vo*(1-g)+(vo+sw)*g; sw=sw*(1-g)
    vo,sw,hw=vo*f(a1),sw*f(a2),hw*f(a3)
    if art not in q.ton:
        k=(d1>8)&(d2>6)&(np.abs(nx)>.55)&(nz>.15)&(y>-.1); k2=(d2>6)&(d3>6)&(np.abs(nx)>.5)&(nz<-.2); r=lambda a,b,k:np.clip(np.median(a[k],0)/np.maximum(np.median(b[k],0),4),.75,1.0 if q.n in BOB and art=='haar' else 1.35) if k.sum()>80 else np.ones(3); t=r(po,se,k); q.ton[art]=(t,t*r(se,hi,k2)) if not(art=='haar' and q.n in LANG) else (np.ones(3),np.ones(3)); print(art,t.round(2),q.ton[art][1].round(2),end=' ')
    t2,t3=q.ton[art]; t=(vo+sw+hw)[:,None]+1e-9; c=np.clip((po*vo[:,None]+se*t2*sw[:,None]+hi*t3*hw[:,None])/t,0,255)
    if art=='haut' and q.n!='credits':  # Hintergrund, der unter dem Kinn hineinragt
        sa=(c.max(1)-c.min(1))/np.maximum(c.max(1),1); m=(y<q.yk+.02)&(z>-.045); g=ss(.27-sa,-.02,.05)*m; gut=m&(sa>.35)
        if gut.sum()>50: c=c*(1-g[:,None])+np.median(c[gut],0)*.72*g[:,None]
    return c
def farbe_zub(q,P,N):
    if q.n in GLAS: c=np.array([62,66,74.] if q.n=='pruefung' else [120,150,172.]); return np.clip(c*(.75+.45*np.clip(N[:,1:2]*.6+N[:,2:]*.5,-.6,1)),0,255)
    x,y,z=P.T; f=q.lin['seite'][0]*q.k; dk=lambda a,cut:np.where(a.max(1,keepdims=True)<cut,a,np.array([[34,33,33.]])); se=dk(hol(q.V['seite'][0].astype('f4'),q.zm-z/f,q.pz(y,'seite')),95); fh=q.lin['hinten'][0]*q.k; hi=dk(hol(q.V['hinten'][0].astype('f4'),q.xh-x/fh,q.pz(y,'hinten')),95); vo=dk(hol(q.V['vorn'][0].astype('f4'),q.xm+x/q.k,q.pz(y,'vorn')),95)
    a=[np.maximum(N[:,2],0)**3+1e-4,np.abs(N[:,0])**3,np.maximum(-N[:,2],0)**3]; t=sum(a); c=(vo*a[0][:,None]+se*a[1][:,None]+hi*a[2][:,None])/t[:,None]; c=(c.mean(1,keepdims=True)*.5+17)*[1,.98,.97]; return np.clip(c*.8+8+22*np.clip(N[:,1:2],0,1)**2,0,255)
