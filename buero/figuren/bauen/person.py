"""Masse, Haar- und Hautmasken je Person. Kopfmass: Augen = 0, Augenabstand .063"""
import sys
from basis import *
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# jaw: halbe Breite bei Wange -.02, Mund -.068, Kinn -.10 | nase: halbe Breite, Unterkante | mund halbe Breite | seitkinn: Kinnhöhe in der Seitenansicht (ungestreckt) | ohr: oben, unten, vorn, hinten | hals: halbe Breite, Vorderkante
M_={'plan':((.070,.061,.050),(.0165,-.049),.031,-.1075,(.018,-.050,.014,-.028),(.0555,.053)),
'credits':((.070,.064,.052),(.020,-.050),.030,-.1205,(.016,-.051,.0255,-.010),(.055,.050)),
'skript':((.0665,.053,.042),(.020,-.045),.0295,-.1084,(.010,-.041,.013,-.019),(.048,.048)),
'studio':((.063,.055,.036),(.016,-.044),.026,-.0918,(.023,-.032,.0285,-.008),(.042,.037)),
'schnitt':((.070,.062,.050),(.020,-.047),.0285,-.1026,(.027,-.035,.030,-.0125),(.057,.050)),
'pruefung':((.0665,.060,.045),(.018,-.049),.029,-.107,(.007,-.051,.026,-.001),(.0485,.048)),
'upload':((.066,.062,.056),(.022,-.050),.0305,-.1115,(.015,-.050,.013,-.025),(.057,.050)),
'shorts':((.063,.057,.040),(.0155,-.0455),.026,-.086,(.028,-.029,.026,-.007),(.0437,.044)),
'analyse':((.064,.058,.042),(.0175,-.048),.027,-.0905,(.004,-.034,.005,-.017),(.046,.0435)),
'community':((.066,.065,.053),(.020,-.047),.029,-.0968,(.020,-.035,.0287,-.0125),(.055,.050)),
'shop':((.068,.054,.041),(.0165,-.047),.0285,-.1004,(.007,-.041,.005,-.028),(.0485,.037)),
'ich':((.067,.0635,.054),(.0185,-.048),.029,-.104,(.022,-.041,.0165,-.023),(.058,.048))}
# Haarlinie in der Seitenansicht (Höhe, Tiefe), von der Stirn bis zum Ende der Kotelette
LINIE={'plan':[(.079,.0465),(.0448,.043),(.033,.029),(-.009,.026)],'credits':[(.0885,.05),(.064,.048),(.039,.036),(.010,.027),(-.013,.029)],'skript':[(.060,.078),(.053,.072),(.0275,.043),(-.001,.026),(-.0185,.018)],
'studio':[(.07,.084),(.041,.056),(.0126,.027),(-.005,.018),(-.033,.012),(-.10,.012),(-.14,.012)],'schnitt':[(.0666,.075),(.041,.060),(.0125,.047),(-.016,.045)],'pruefung':[(.062,.0936),(.033,.067),(.0137,.038),(-.0035,.021),(-.032,.0155),(-.067,.010),(-.13,.0),(-.21,-.059),(-.314,-.094),(-.36,-.10)],
'upload':[(.077,.044),(.048,.0465),(.039,.0315),(.0137,.0143),(-.005,.0143)],'shorts':[(.064,.098),(.045,.079),(.022,.05),(.0045,.0235),(-.013,.019),(-.047,.0097),(-.099,.004),(-.14,.004)],
'analyse':[(.062,.089),(.045,.075),(.01,.052),(-.0185,.026),(-.036,.011),(-.07,-.0007),(-.1335,-.005),(-.156,-.049),(-.18,-.089),(-.237,-.10),(-.306,-.106),(-.352,-.118),(-.36,-.12)],
'community':[(.064,.0787),(.041,.058),(.0126,.044),(-.022,.036)],'shop':[(.056,.091),(.045,.083),(.03,.049),(.001,.026),(-.015,.022)],'ich':[(.068,.058),(.0425,.053),(.031,.036),(-.015,.030)]}
LANG={'pruefung','analyse'}; BOB={'studio','shorts'}; BRILLE={'credits','pruefung'}
def mach(n):
    q=Person(n);p=q.p;q.kp=.063/(p[1]-p[0]);q.xmid=(p[0]+p[1])/2; R,m=q.V['portrait'];S,ms=q.V['seite'];f,a,b=q.lin['seite'];q.ks=q.k*f/q.kopfmass
    q.ytop=(p[2]-np.where(m.sum(1)>3)[0][0])*q.kp; q.yn,q.ym,q.yk=[(p[2]-v)*q.kp for v in(p[5],p[4],p[6])]; q.jaw,q.nase,q.mund,q.sk,q.ohr,q.hals=M_[n]
    g=(q.ytop-q.yk)/(q.ytop-q.sk); q.sy=lambda y:np.where(y>q.yk,q.ytop-(q.ytop-y)/g,q.sk+(y-q.yk)); q.yS=lambda y:a+(q.ytop-q.sy(np.asarray(y,float)))/q.ks  # Zeile der Seitenansicht
    fh=lambda v:(lambda f,a,b:lambda y:a+(q.ytop-q.sy(np.asarray(y,float)))/(q.k*f/q.kopfmass))(*q.lin[v]); q.yH=fh('hinten')
    q.nas=min(np.where(ms[int(np.clip(q.yS(y),0,ms.shape[0]-1))])[0][0] for y in np.linspace(q.yn-.012,q.yn+.012,9)); q.zS=lambda z:q.nas+(.1225-z)/q.ks
    mh=q.V['hinten'][1];a_=q.lin['hinten'][1]; q.xhk=np.median([np.where(r)[0][[0,-1]].mean()+.5 for r in mh[int(q.yH(.06)):int(q.yH(-.03))]]); q.kh=q.k*q.lin['hinten'][0]/q.kopfmass; q.xH=lambda x:q.xhk-x/q.kh
    q.ohrz=lambda y:np.interp(y,[q.ohr[1],q.ohr[0]],[q.ohr[1],q.ohr[0]])
    iy=lambda ys:q.ytop-(q.ytop-ys)*g; q.ohr_=(iy(q.ohr[0]),iy(q.ohr[1]),q.ohr[2],q.ohr[3])
    # Vorderseite nah: Bild im Kopfmass abtasten
    q.X=np.arange(-.20,.2001,.0005); q.Y=np.arange(-.36,.2001,.0005)[::-1]; q.Z=np.arange(-.20,.1501,.0005)
    w=lambda I,x,y:cv2.remap(I.astype('f4'),*np.meshgrid((x-.5).astype('f4'),(y-.5).astype('f4')),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    q.A={'portrait':(w(R,q.xmid+q.X/q.kp,p[2]-q.Y/q.kp),w(m,q.xmid+q.X/q.kp,p[2]-q.Y/q.kp)),'seite':(w(S,q.zS(q.Z),q.yS(q.Y)),w(ms,q.zS(q.Z),q.yS(q.Y))),'hinten':(w(q.V['hinten'][0],q.xH(q.X),q.yH(q.Y)),w(mh,q.xH(q.X),q.yH(q.Y)))}
    q.haar={}
    for v,(I,ma) in q.A.items():
        L=cv2.cvtColor(np.clip(cv2.GaussianBlur(I,(0,0),2.5 if v=='portrait' else 2),0,255).astype('u1'),cv2.COLOR_BGR2LAB).astype('f4'); U=q.Z if v=='seite' else q.X; x,y=np.meshgrid(U,q.Y); in_=ma>.6; tief=cv2.erode(in_.astype('u1'),np.ones((9,9)))>0; au=np.abs(x)
        if v=='portrait': hs=(y>q.ytop-.035)&(y<q.ytop-.006)&(au<.04); sk=(au<.045)&(y<-.02)&(y>-.045)|(au<.03)&(y>.04)&(y<.055)
        elif v=='seite': hs=(x<-.03)&(y>.03)&(y<.09); sk=(x>.035)&(x<.07)&(y>-.045)&(y<-.02)
        else: hs=(au<.05)&(y>.0)&(y<.09); sk=None
        def mah(k):
            c=L[k&tief]; mu=np.median(c,0); C=np.cov((c-mu).T)+np.eye(3)*30; D=L-mu; return np.einsum('ijk,kl,ijl->ij',D,np.linalg.inv(C),D)+np.log(np.linalg.det(C))
        dh=mah(hs); an=[]
        if sk is not None: an.append(mah(sk))
        else:
            c=np.float32(q.hautton); an.append(((L-c)**2/np.float32([400,80,80])).sum(2)+np.log(400*80*80.))
        if sk is not None and v=='portrait': q.hautton=np.median(L[sk&tief],0)
        kl=(y<-.17)&(au<.12) if v!='seite' else (y<-.20)&(x<.02)
        if n in LANG: kl=(y<-.20)&(au<.05) if v=='portrait' else kl&False
        if (kl&tief).sum()>200: an.append(mah(kl))
        H=in_&(dh<np.min(an,0)+(2 if v!='portrait' else 0))
        if v=='portrait': kon=np.interp(y,[-.12,-.10,-.068,-.02,.03],[.0,q.jaw[2],q.jaw[1],q.jaw[0]-.004,q.jaw[0]-.012]); H&=~((au<kon)&(y<.030)&(y>-.13)); H&=~((au<.05)&(y<.042)&(y>-.2)) if n not in BOB|LANG else H; H&=~((au<.05)&(y<q.yk))
        if v=='seite':
            l=np.array(LINIE[n]); li=np.interp(y,l[::-1,0],l[::-1,1]); H|=in_&(y<l[0,0])&(y>l[-1,0])&(x<li)&(x>q.ohr_[2]-.004); H|=in_&(y>q.ohr_[1])&(y<l[0,0])&(x<q.ohr_[3]-.004)&(y>-.02); H&=(y>l[0,0])|((x<li)&((y>l[-1,0])|(x<q.ohr_[3])))
            if n in BOB|LANG: H|=in_&(y<l[0,0])&(x<li)&(y>-.13)
            em=((x-(q.ohr_[2]+q.ohr_[3])/2)/((q.ohr_[2]-q.ohr_[3])/2+.001))**2+((y-(q.ohr_[0]+q.ohr_[1])/2)/((q.ohr_[0]-q.ohr_[1])/2+.001))**2<1; H&=~em
            if n in LANG: H=np.where((y<-.13),in_&(x<li),H)
        if v=='hinten':
            h_=q.haar.get('seite'); nu=-.03
            if h_ is not None and n not in LANG|BOB|{'shop','skript'}: c=np.where(h_[:,(q.Z<-.045)&(q.Z>-.09)].sum(1)>12)[0]; nu=q.Y[c[-1]]+.006 if len(c) else nu
            H|=in_&(y>max(nu,-.10))&(au<q.jaw[0]+.002)&(y<.2)
        if n=='pruefung' and v=='hinten': H=np.where(y<-.14,in_&(np.abs(x-.003)<np.interp(y,[-.325,-.315,-.29,-.25,-.14],[.0,.075,.108,.118,.112])),H)
        if n=='analyse' and v=='hinten': H=np.where(y<-.14,in_&(np.abs(x-.003)<np.interp(y,[-.40,-.36,-.30,-.14],[.09,.12,.125,.115])),H)
        if n=='pruefung' and v=='portrait': H=np.where(y<-.10,in_&(((x>np.interp(y,[-.27,-.24,-.18,-.11],[-.092,-.128,-.128,-.103]))&(x<np.interp(y,[-.27,-.22,-.13,-.06],[-.089,-.078,-.074,-.064])))|((x<np.interp(y,[-.16,-.11],[.112,.104]))&(x>np.interp(y,[-.165,-.12,-.06],[.112,.07,.062])))),H)
        unten={'pruefung':-.36,'analyse':-.36,'studio':-.115,'shorts':-.125}.get(n,-.085); H&=y>unten
        H=cv2.morphologyEx(cv2.morphologyEx(H.astype('u1'),cv2.MORPH_OPEN,np.ones((7,7))),cv2.MORPH_CLOSE,np.ones((15,15))); k,l,st,_=cv2.connectedComponentsWithStats(H); H=np.isin(l,[j for j in range(1,k) if st[j,4]>.02*st[1:,4].max()]); 
        l_=cv2.connectedComponentsWithStats((~H).astype('u1')); H|=np.isin(l_[1],[j for j in range(1,l_[0]) if l_[2][j,4]<6000]); H=H&~em if v=='seite' else H; q.haar[v]=H
    return q
if __name__=='__main__':
    B=[]
    for n in sys.argv[2:]:
        q=mach(n); r=[]
        for v in('portrait','seite','hinten'):
            I=np.clip(q.A[v][0],0,255).astype('u1')
            if v=='seite': I=I[:,::-1].copy()
            H=q.haar[v]; H=H[:,::-1] if v=='seite' else H; c,_=cv2.findContours(H.astype('u1'),0 if 0 else cv2.RETR_LIST,1); cv2.drawContours(I,c,-1,(0,255,0),2); cv2.putText(I,n,(5,30),0,1,(0,0,255),2); r.append(I)
        B.append(np.hstack(r))
    cv2.imwrite(sys.argv[1],cv2.resize(np.vstack([np.hstack(B[i:i+2]) for i in range(0,len(B),2)]),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
