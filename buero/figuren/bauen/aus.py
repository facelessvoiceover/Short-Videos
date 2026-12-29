# Figur in Dateien fürs Büro schreiben: <id>_nah.bin, <id>_fern.bin und Bilder
from farben import *
KN='wurzel rumpf bauch brust atem hals kopf schl0 oarm0 ellb0 uarm0 dreh0 hueft0 obein0 knie0 ubein0 fuss0 zeh0 schl1 oarm1 ellb1 uarm1 dreh1 hueft1 obein1 knie1 ubein1 fuss1 zeh1'.split(); NR={k:i for i,k in enumerate(KN)}
Gl=lambda x,m,s:np.exp(-((x-m)/s)**2)
def abbild(A,B,C,D):
    A,B,C,D=map(np.asarray,(A,B,C,D)); u=B-A; l=np.linalg.norm(u); u=u/l; e=D-C; m=np.linalg.norm(e); e=e/m; U=np.array([u,[-u[1],u[0]]]); E=np.array([e,[-e[1],e[0]]]).T; L=E@np.diag([m/l,1])@U; M=np.eye(4); M[:2,:2]=L; M[:2,3]=C-L@A; return M
def gewichte(q,L,W,teil):
    x,y,z=W.T; n=len(W); w=np.zeros((n,len(KN))); frau=q.n in FRAU; sxr=.155 if frau else .176; Mb={}; kopf=teil>.5; rest=np.ones(n)
    yk=.90-OBERBEIN*np.cos(BEINW); yf=yk-UNTERBEIN*np.cos(BEINW)
    for i,s in((0,-1),(1,1)):
        g=L['G'][i]; S,E,Wr=g['S'],g['E'],g['W']; Sr=np.array([s*sxr,SCHY]); Dr=np.array([s*np.sin(ARMW),-np.cos(ARMW)]); Er=Sr+Dr*OBERARM; Hr=Er+Dr*UNTERARM
        u=(Wr-S)/np.linalg.norm(Wr-S); r=W[:,:2]-S; t=r@u; o=(r@np.array([-u[1],u[0]]))*s; lE=np.linalg.norm(E-S); lW=np.linalg.norm(Wr-S)
        a=(~kopf)*(x*s>0)*ss(t,-.07,.14)*(1-ss(-o,.05,.085))*(y>.62)*(1-ss(y,1.44,1.49)*(np.abs(x)<.13))
        # Unterarm gehört ganz zum Arm, auch wo der Ärmel den Rumpf fast berührt
        for k,v in((f'oarm{i}',1-ss(t,lE-.045,lE+.002)),(f'ellb{i}',ss(t,lE-.045,lE+.002)*(1-ss(t,lE,lE+.05))),(f'uarm{i}',ss(t,lE,lE+.05)*(1-ss(t,lE+(lW-lE)*.3,lE+(lW-lE)*.85))),(f'dreh{i}',ss(t,lE,lE+.05)*ss(t,lE+(lW-lE)*.3,lE+(lW-lE)*.85))): w[:,NR[k]]+=a*v
        rest-=a; Mo,Mu=abbild(S,E,Sr,Er),abbild(E,Wr,Er,Hr); Mb[f'oarm{i}']=Mo; Mb[f'ellb{i}']=Mu; Mb[f'uarm{i}']=Mb[f'dreh{i}']=Mu
        bj=lambda h:L['B'][int(round((h+.006)/L['h'])),i].mean(); H0=np.array([s*BEINX,.90]); K=np.array([bj(yk),yk]); Fu=np.array([bj(max(yf+.05,.10)),yf]); Kr=H0+OBERBEIN*np.array([s*np.sin(BEINW),-np.cos(BEINW)]); Fr=Kr+UNTERBEIN*np.array([s*np.sin(BEINW),-np.cos(BEINW)])
        A,B=abbild([s*.10,.90],K,H0,Kr),abbild(K,Fu,Kr,Fr); T_=np.eye(4); T_[:2,3]=Fr-Fu
        for k in('obein','knie'): Mb[k+str(i)]=A
        Mb[f'ubein{i}']=B; Mb[f'fuss{i}']=Mb[f'zeh{i}']=T_
    rest=np.clip(rest,0,1); f=rest*(~kopf); yr=y-.93; s1=ss(np.abs(x),.04,.14)*ss(yr,.36,.48)*.75; b1=ss(yr,.03,.16); b2=ss(yr,.17,.33); at=ss(z,0,.08)*Gl(yr,.33,.1)*.8; br=f*b2
    sr=(x>0).astype(int)
    for i in(0,1): w[:,NR[f'schl{i}']]+=br*s1*(sr==i)
    w[:,NR['atem']]+=br*(1-s1)*at; w[:,NR['brust']]+=br*(1-s1)*(1-at); w[:,NR['bauch']]+=f*b1*(1-b2); f=f*(1-b1)
    ys=L['ys'][L['jb']]; oben_=max(.055,.022+ss(.80-ys,0,.1)*.10); breit=np.interp(y,[ys-.075,ys-.035,ys+.03],[.014,.050,oben_])
    for i,s in((0,-1),(1,1)):
        r=f*ss(x*s,-breit,breit); h=ss(-(y-.90),-.075,.01); o=ss(-(y-.90),.01,.095); fe=ss(-(y-yk),-.06,0); fu=ss(-(y-yk),0,.06); kn=ss(-(y-yf),-.03,.012); zeh=ss(z-L['tz'][8].mean(),.075,.115)*(y<.11)
        w[:,NR['rumpf']]+=r*(1-h); w[:,NR[f'hueft{i}']]+=r*h*(1-o); r=r*h*o+0; w[:,NR[f'obein{i}']]+=r*(1-fe); w[:,NR[f'knie{i}']]+=r*fe*(1-fu); r=r*fe*fu; w[:,NR[f'ubein{i}']]+=r*(1-kn); w[:,NR[f'fuss{i}']]+=r*kn*(1-zeh); w[:,NR[f'zeh{i}']]+=r*kn*zeh
    # Kopf, Hals, und der obere Kragenrand geht leicht mit
    u=ss(y,1.475,1.545)*np.where(np.abs(x)>.09,.6,1); k=kopf*1.0; w[:,NR['kopf']]+=k*u; w[:,NR['hals']]+=k*(1-u)
    kr=(~kopf)*ss(y,1.46,1.55)*.7*(np.abs(x)<.11); w*=(1-kr)[:,None]; w[:,NR['hals']]+=kr
    w/=w.sum(1,keepdims=True); ix=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,ix,1); ww/=ww.sum(1,keepdims=True); b=np.floor(ww*255).astype(int); b[:,0]+=255-b.sum(1); return ix.astype('u1'),b.astype('u1'),Mb
def hand(q,L,wa):
    ''' Handfarbe aus der Vorderansicht, mittlere bis helle Haut der Hände '''
    F,m=q.V['vorn']; d=nd.distance_transform_edt(m); H=F.shape[0]; y=(q.lin['vorn'][2]-np.arange(H))*q.lin['vorn'][0]*q.k; x=(np.arange(F.shape[1])-q.xm)*q.k; X,Y=np.meshgrid(x,y); w=[np.asarray(L['G'][i]['W']) for i in(0,1)]; k=np.zeros(m.shape,bool)
    for a in w: k|=(np.abs(X-a[0]*1.05)<.07)&(Y<a[1]-.05)&(Y>a[1]-.14)&(d>3)&(X*a[0]>0)&(np.abs(X)>.2)
    c=F[k].astype('f4'); l=c.sum(1); c=np.median(c[l>=np.quantile(l,.45)],0) if len(c)>60 else np.median(wa,0); print('Hand',k.sum(),c.round(),np.median(wa,0).round()); c=c*.6+np.median(wa,0)*.4*c.sum()/np.median(wa,0).sum(); return np.clip(c*1.08,0,255)[::-1]
def ordne(I): return I
if __name__=="__main__":
    import struct,json; from neu import baue; from basis import *; ziel=sys.argv[1]; os.makedirs(ziel,exist_ok=True)
    for n in sys.argv[2:]:
        q,L,out,zc=baue(n,'fig')
        print('sx',np.round(L['sx'],3),'Winkel',[round(float(np.arctan2(abs(g['W'][0]-g['S'][0]),g['S'][1]-g['W'][1])),2) for g in L['G']] if isinstance(L['G'],list) else [round(float(np.arctan2(abs(L['G'][i]['W'][0]-L['G'][i]['S'][0]),L['G'][i]['S'][1]-L['G'][i]['W'][1])),2) for i in(0,1)])
        for st,(W,NN,U,I,teil,V) in out.items():
            key=np.round(W*2e4).astype(np.int64); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); c=np.cross(W[I[:,1]]-W[I[:,0]],W[I[:,2]]-W[I[:,0]]); a=np.zeros((inv.max()+1,3)); [np.add.at(a,inv[I[:,j]],c) for j in range(3)]; nr=a[inv]; nr/=np.maximum(np.linalg.norm(nr,axis=1,keepdims=True),1e-12)
            g=ss(W[:,1],1.5,1.54)*(teil>.5); nr=nr*(1-g[:,None])+NN*g[:,None]; nr/=np.maximum(np.linalg.norm(nr,axis=1,keepdims=True),1e-12)
            ix,ge,Mb=gewichte(q,L,W,teil); TW=1536 if st=='nah' else 512; TH=TW+int(TW*.5625)//4*4+4; p=q.p; ed=p[1]-p[0]
            R_,mr_=q.V['portrait']; yy=int(p[4]+(p[6]-p[4])*.0+0); wa=np.concatenate([R_[int(p[2]+.030/q.kp):int(p[2]+.045/q.kp),int((p[0]+p[1])/2+s_*.034/q.kp)-6:int((p[0]+p[1])/2+s_*.034/q.kp)+6].reshape(-1,3) for s_ in(-1,1)]); hc=hand(q,L,wa); kopf=dict(haut=int(hc[0])<<16|int(hc[1])<<8|int(hc[2]),knochen=KN,v=len(W),i=int(I.size),lage={k:np.round(m.T.ravel(),6).tolist() for k,m in Mb.items()},bild=dict(TW=TW,TH=TH,gs=TW*.4/.3),mund=[round(float((p[3]-(p[0]+p[1])/2)*q.kp),4),round(float((p[2]-p[4])*q.kp),4)])
            j=json.dumps(kopf,separators=(',',':')).encode(); j+=b' '*(-(len(j)+8)%4)
            with open(f'{ziel}/{n}_{st}.bin','wb') as fo:
                fo.write(b'NLF1'+struct.pack('<I',len(j))+j); fo.write(np.round((W-[0,1,0])*25000).astype('<i2').tobytes()); fo.write(np.round(nr*127).astype('i1').tobytes()); fo.write(np.round(np.clip(U,0,1)*65535).astype('<u2').tobytes()); fo.write(ix.tobytes()); fo.write(ge.tobytes())
                pad=(-fo.tell())%2; fo.write(b'\0'*pad); fo.write(I.astype('<u2').tobytes())
            import shutil; shutil.copy(f'fig/{n}_{st}.webp',f'{ziel}/{n}_{st}.webp')
