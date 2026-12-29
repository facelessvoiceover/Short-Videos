"""Grundkopf runden: aus der kantigen Vorlage wird eine weiche Gesichtsform (Stirn, Braue, Wangen, Nase, Lippen, Kinn, Kiefer, Ohren)"""
import numpy as np
from scipy.sparse import coo_matrix, diags
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
glocke=lambda x,y,cx,cy,sx,sy:np.exp(-((x-cx)/sx)**2-((y-cy)/sy)**2)
def nachbar(v,f):
    i=np.r_[f[:,0],f[:,1],f[:,2],f[:,1],f[:,2],f[:,0]]; j=np.r_[f[:,1],f[:,2],f[:,0],f[:,0],f[:,1],f[:,2]]; A=coo_matrix((np.ones(len(i)),(i,j)),shape=(len(v),)*2).tocsr(); A.data[:]=1; return diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
def weich(v,A,w,n):
    """n Runden Glättung, w je Ecke zwischen 0 und 1"""
    v=v.copy()
    for _ in range(n): v+=(A@v-v)*w[:,None]*.6
    return v
def runden(v,f):
    A=nachbar(v,f); x,y,z=v.T; ax=np.abs(x); vor=ss(z,-.02,.02); ohr=ss(ax,.056,.061)*ss(y,-.070,-.060)*(1-ss(y,.024,.034))*ss(z,-.052,-.042)*(1-ss(z,.010,.020))
    auge=np.maximum(glocke(ax,y,.0315,-.001,.019,.0095),0); auge=ss(auge,.25,.7); nase=ss(glocke(ax,y,0,-.030,.020,.030),.25,.6)*(z>.06); lippe=ss(glocke(ax,y,0,-.0688,.034,.013),.25,.6)*(z>.05)
    # 1 Braue, Stirn, Wangen, Kiefer stark; Nase und Lippen sanft; Augen und Ohren fast nicht
    stark=(1-auge)*(1-nase)*(1-lippe)*(1-ohr)**3; u=weich(v,A,stark*(1-.75*ss(-y,.080,.100)),110); u=weich(u,A,np.clip(nase+lippe*.7,0,1)*(1-auge),20); u=weich(u,A,auge,9); u=weich(u,A,ohr,2); u=weich(u,A,(1-auge)*(1-ohr),6)
    x,y,z=u.T.copy(); ax=np.abs(x)
    # 2 Querschnitt runder: seitlich zurück statt flach wie eine Maske
    w=.072; t=np.clip(ax/w,0,1); rund=(1-(1-np.minimum(t,.97)**2)**.5)-(1-(1-np.minimum(t,.97)**2.55)**(1/2.55)); st=np.interp(y,[-.125,-.10,-.06,-.02,.02,.06,.10],[.2,.55,.75,.75,.9,.9,.5]); z=z-rund*.095*st*ss(z,-.005,.045)
    x=np.where(ohr>.05,np.sign(x)*(ax-np.maximum(ax-.069,0)*.35*ss(-y,.018,.050)*ohr),x)   # Ohrläppchen anliegend, von vorn keine Spitze
    # 3 Kinn und Kiefer: von vorn ein Bogen statt eines Kastens
    k=ss(-y,.070,.108)*ss(z,-.005,.045)*(1-ss(-y,.125,.15)); y=y+.007*np.minimum(ax/.045,1.1)**2*k
    v_=weich(np.stack([x,y,z],1),A,ss(-y,.078,.095)*(1-ss(-y,.14,.17))*ss(z,-.03,.0)*(1-ohr),30); x,y,z=v_.T.copy(); ax=np.abs(x)
    # 4 Jochbein und Wange füllen, Schläfe etwas einziehen
    z=z+.0035*glocke(ax,y,.043,-.026,.016,.016)*ss(z,.02,.05)+.0025*glocke(ax,y,.030,-.052,.016,.018)*ss(z,.03,.06)
    # 5 Lippen, Mundspalte, Nasenflügel, Kinngrübchen als weiche Formen
    m=ss(z,.04,.06); bg=.0025*(ax/.028)**2
    z=z+m*(.0022*glocke(ax,y-bg,0,-.0635,.020,.0042)+.0026*glocke(ax,y-bg,0,-.0755,.019,.0048)-.0026*glocke(ax,y-bg*.6,0,-.0692,.027,.0018)-.0022*glocke(ax,y,0,-.0865,.020,.0055)+.0020*glocke(ax,y,0,-.101,.014,.010)-.0012*glocke(ax,y,0,-.056,.0035,.005))
    z=z+m*(.0030*glocke(ax,y,.0135,-.0445,.0048,.0060)-.0022*glocke(ax,y,.0205,-.0440,.0030,.0070))
    # 6 Ohr: Umriss als Oval mit rundem Läppchen statt spitzem Blatt
    ax=np.abs(x); o_=(ax>.0715)&(y<.022)&(y>-.062)&(z>-.045)&(z<.012); yb=np.arange(-.060,.0205,.002); lo=np.array([z[o_&(np.abs(y-b)<.002)].min() if (o_&(np.abs(y-b)<.002)).sum()>2 else np.nan for b in yb]); hi=np.array([z[o_&(np.abs(y-b)<.002)].max() if (o_&(np.abs(y-b)<.002)).sum()>2 else np.nan for b in yb]); g=~np.isnan(lo); y0,y1=yb[g][0]-.001,yb[g][-1]+.001; print('Ohr',round(y0,3),round(y1,3),(lo[g]*1000).round(0)[::4],(hi[g]*1000).round(0)[::4])
    t=np.clip((yb-y0)/(y1-y0),0,1); w=np.sqrt(np.clip(1-(2*t-1)**2,0,1))**.75; br=w*(.021+.012*t**.8); mz=-.0085-.0075*t; slo,shi=mz-br/2,mz+br/2
    f1=lambda v:np.interp(y,yb[g],v[g]); a_,b_,c_,d_=f1(lo),f1(hi),f1(slo),f1(shi); zn=c_+(z-a_)*np.clip((d_-c_)/np.maximum(b_-a_,.002),.5,4); k=ss(ax,.0665,.0725)*ss(y,y0-.001,y0+.003)*(1-ss(y,y1-.002,y1+.003))*ss(z,-.055,-.045)*(1-ss(z,.012,.018)); z=z*(1-k)+zn*k
    v_=weich(np.stack([x,y,z],1),A,k,3); return v_
