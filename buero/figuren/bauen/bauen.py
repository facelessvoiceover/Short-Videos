# Ganze Figur bauen: Körperform, Kleider aus rezept.py, Kopf, Haare aus Strähnen (straehne.py). Aufruf: bauen.py <Zielordner> <ids>
import sys; from rezept import *; import rezept,koepfe,straehne
def kopfnetz(q):
    kv=gesicht(q); kv,hv,hf=haare(q,kv); return kv,anlegen(q,kv,hv),hf
def anlegen(q,kv,hv):
    ''' Haar an der Stirn anlegen statt wie ein Schirm vorstehen lassen; Bob schmaler '''
    from scipy.spatial import cKDTree
    hv=hv.copy(); 
    if q.n in BOB: hv[:,0]*=1-.11*ss(np.abs(hv[:,0]),.045,.09)
    elif q.n not in LANG: b=np.interp(hv[:,1],[-.03,.03,.09],[q.jaw[0]+.004,q.jaw[0]+.004,.060]); ax=np.abs(hv[:,0]); hv[:,0]=np.sign(hv[:,0])*np.where(ax>b,b+(ax-b)*.55,ax)
    d,i=cKDTree(kv).query(hv); s=(hv[:,2]>.045)&(np.abs(hv[:,0])<.035); yl=np.percentile(hv[s,1],2) if s.any() else .06
    w=ss(hv[:,2],.0,.035)*(1-ss(hv[:,1],yl+.012,yl+.050)); soll=np.where(d>.003,.003+(d-.003)*.4,d); f=(soll/np.maximum(d,1e-6)); f=1-(1-f)*w; k=d>.003; hv[k]=kv[i[k]]+(hv[k]-kv[i[k]])*f[k,None]; return hv
if __name__=='__main__':
    ziel=sys.argv[1]
    for n in sys.argv[2:]:
        t=time.time(); q,L=anfang(n); F=Felder(q,L); kv,hv,hf=kopfnetz(q); oh=q.jaw[0]; flach=lambda v:np.stack([np.sign(v[:,0])*np.where((np.abs(v[:,0])>oh)&(v[:,1]<.05),oh+(np.abs(v[:,0])-oh)*.68,np.abs(v[:,0])),v[:,1],v[:,2]],1); kv=flach(kv); tie=lambda v:v*np.stack([tiefe(v[:,2]),0*v[:,2]+1,0*v[:,2]+1],1); HALS[0]=BVHTree.FromPolygons((tie(kv)*q.kopfmass+[0,1.65,q.zc]).tolist(),TF.tolist()); T=getattr(rezept,n)(F,q,L); T.append(('knoechel',knoechel_teil(F),'schaft' if n in('skript','community') else 'knoechel',.6,0)); masse(q,L); T.append(('schuhe',schuhe(q,L),'schuh',1.25,.02)); print(round(time.time()-t,1),end=' ')
        kf=TF; s=q.kopfmass; ob=lambda z:np.interp(z,[-.05,.045],[max(q.halsschnitt+.02,1.67+q.yk*s),min(1.65+q.yk*s-(.045 if n in OFFEN else .02),q.halsschnitt+(0 if n in OFFEN else .012))]); ko=kv[:,1]*s+1.65>ob(kv[:,2]*s+q.zc)-np.interp(kv[:,2],[-.03,.01],[.03,.10]); ko&=~((kv[:,2]>-.03)&(kv[:,1]*s+1.65<dict(upload=1.468,plan=1.482).get(n,0))); kf=kf[ko[kf].all(1)] if n in('upload','plan') else kf[ko[kf].any(1)]; kv,kf=eng(kv,kf); q.oben=ob
        rv,rf=F.fl(F.rumpf,-.020 if n=='credits' else -.0035); br=.085 if n=='credits' else .035; rb=baum((rv,rf)); W=kv*np.stack([tiefe(kv[:,2]),0*kv[:,2]+1,0*kv[:,2]+1],1)*s+[0,1.65,q.zc]; un=float(W[W[:,2]>.0][:,1].min()) if n not in('skript','community','upload','plan') else 0
        if un:
            for i_ in np.where((W[:,1]<un+br)&(W[:,2]>-.02))[0]: w_=float(1-ss(W[i_,1],un+.004,un+br)); p_=np.array(rb.find_nearest(Vector(W[i_]))[0]); d_=(p_-W[i_])*w_; kv[i_]+=d_/s/[tiefe(kv[i_,2]),1,1]
        if ((hv-hv.mean(0))*nrm(hv,hf)).sum()<0: hf=hf[:,::-1]
        kv=kv*np.stack([tiefe(kv[:,2]),0*kv[:,2]+1,0*kv[:,2]+1],1); hv=hv*np.stack([tiefe(hv[:,2]),0*hv[:,2]+1,0*hv[:,2]+1],1); T=[(t_[0],plus(t_[1],brustkorb(F)))+tuple(t_[2:]) if t_[0]=='hals' else t_ for t_ in T]; schluss(q,L,F,T,(kv,kf),ziel); v_,f_=plus(*[t_[1] for t_ in T if t_[0] in('hemd','weste','blazer','bluse','kragen','sakko')][:4]) if n in LANG else (None,None); straehne.BRUST[0]=BVHTree.FromPolygons(v_.tolist(),f_.tolist()) if n in LANG else None; HP,HN,HU,HC,HF=straehne.haare3d(q,kv,kf,hv,hf); schreibe(q,L,HP*s+[0,1.65,q.zc],HN,HU,HF,np.ones(len(HP)),1536,f'{ziel}/{n}_haar.bin',HC)
        print(n,round(time.time()-t,1),'s')
