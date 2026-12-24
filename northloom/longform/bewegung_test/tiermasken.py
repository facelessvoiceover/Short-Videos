# Tiere einzeln ausschneiden (SAM + Farbabstand zum Himmel) -> a/i/NN_t.npz (alpha 0..255 je Tier, 1280x720)
import cv2,numpy as np
from sam import seg
def pg(*ps):
    m=np.zeros((720,1280),'u1')
    for p in ps: cv2.fillPoly(m,[np.int32(p)],1)
    return m>0
T={'02':dict(reh=dict(pos=[(130,410),(175,385),(170,400)],box=(88,364,192,476)),kitz=dict(pos=[(215,420),(246,450)],box=(192,406,256,468)),
     blau=dict(pos=[(362,125),(376,112)],box=(338,104,388,158)),grau=dict(pos=[(845,140),(832,124)],box=(817,116,870,170)),adler=dict(pos=[(1076,130)],box=(1058,120,1095,142),himmel=1)),
 '14':dict(taube1=dict(pos=[(512,312),(520,292)],box=(478,280,528,352)),taube2=dict(pos=[(541,315),(541,292)],box=(530,280,557,347))),
 '05':dict(blau=dict(pos=[(180,90),(205,75),(150,60)],box=(124,12,228,126),himmel=1),rot=dict(pos=[(420,55),(405,40)],box=(382,14,458,82),himmel=1),
     gelb=dict(pos=[(250,142),(235,128)],box=(212,107,278,162)),rot2=dict(pos=[(55,165),(40,155)],box=(10,136,82,194)),
     reh=dict(pos=[(150,320),(350,240),(305,190),(330,185)],neg=[(300,240),(355,290)],box=(45,163,424,592)),lamm=dict(pos=[(530,370),(620,460),(570,378)],neg=[(585,420)],box=(478,338,730,632)),
     loewe=dict(pos=[(1080,320),(1130,340),(1200,370)],box=(1000,258,1265,412))),
 '06':dict(s1=dict(pos=[(600,380),(690,430),(630,382)],box=(556,356,790,565)),s2=dict(pos=[(862,425),(890,470)],box=(836,408,955,550)),
     s3=dict(pos=[(812,440),(815,475)],box=(788,428,850,520)),s4=dict(pos=[(972,550),(1020,510)],box=(950,472,1075,585)),
     s5=dict(pos=[(1095,500)],box=(1078,480,1130,560)),s6=dict(pos=[(1085,575),(1150,540)],box=(1056,500,1232,640)),s7=dict(pos=[(948,455)],box=(925,440,985,520)))}
if __name__=='__main__':
    kach=[]
    for n,ts in T.items():
        im=cv2.imread(f'a/i/{n}.png'); M={}
        for k,q in ts.items():
            q=dict(q); him=q.pop('himmel',0); m,i=seg(n,**q); x0,y0,x1,y1=q['box']; b=np.zeros_like(m); b[max(0,y0-3):y1+3,max(0,x0-3):x1+3]=1; m&=b
            nn,l,s,_=cv2.connectedComponentsWithStats(m.astype('u1')); m=np.isin(l,[j for j in range(1,nn) if s[j,4]>25])
            a=cv2.GaussianBlur(m.astype('f'),(0,0),.8)
            if him:
                g=cv2.dilate(m.astype('u1'),np.ones((13,13)))&b.astype('u1'); bg=cv2.inpaint(im,g,5,cv2.INPAINT_TELEA)
                d=np.linalg.norm(im.astype('f')-cv2.GaussianBlur(bg,(0,0),3),axis=2); a=np.maximum(np.clip((d-20)/80,0,1)*g, cv2.erode(m.astype('u1'),np.ones((5,5)))*1.)
            for l_ in {'02blau':[(380,113),(386,113)],'02grau':[(826,126),(820,126)],'05gelb':[(266,133),(273,135)],'05blau':[],'05rot2':[(74,157),(78,159)]}.get(n+k,[]) and [1]:
                q2={'02blau':[(380,113),(386,113)],'02grau':[(826,126),(820,126)],'05gelb':[(266,133),(273,135)],'05rot2':[(74,157),(78,159)]}[n+k]; z=np.zeros((720,1280),'u1'); cv2.line(z,*q2,255,1 if n+k=='05gelb' else 2,cv2.LINE_AA); a=np.maximum(a,z/255.)
            if n+k=='06s2': a=np.maximum(a,cv2.GaussianBlur(pg([(836,418),(843,416),(853,416),(853,426),(843,424)]).astype('f'),(0,0),.8))
            if him:
                nn,l,s,_=cv2.connectedComponentsWithStats((a>.25).astype('u1')); a=a*cv2.dilate((l==1+s[1:,4].argmax()).astype('u1'),np.ones((3,3)))
            if n+k=='05reh':                                         # Nasenspitze und Unterlippe von Hand: SAM hörte davor auf, die Spitze blieb im Hintergrund stehen
                q=np.float32([(388,250),(396,245),(400,247.5),(405,252.3),(410,256.8),(417,263.6),(419.5,266.8),(421.8,268.3),(422,271),(421.6,273.5),(420.2,277),(420,280),(417.5,281.2),(414.5,283.2),(411,286.6),(408,287.6),(403,287.8),(398,286.6),(394,284.6),(390,282.6),(386,279)])
                z=np.zeros((720,1280),'u1'); cv2.fillPoly(z,[np.int32(np.round(q*16))],255,cv2.LINE_AA,4); a=np.maximum(a,z/255.)
            M[k]=(a*255).astype('u1'); print(n,k,round(i,2),int(m.sum()))
            w=max(x1-x0,(y1-y0)*1.4)+16; w=int(w); h=int(w/1.4); c=im[max(0,y0-8):y0-8+h,max(0,x0-8):x0-8+w].astype('f'); aa=a[max(0,y0-8):y0-8+h,max(0,x0-8):x0-8+w,None]
            t=cv2.resize((c*aa+(1-aa)*np.float32([200,0,200])).astype('u1'),(420,300),interpolation=3); cv2.putText(t,n+k,(5,290),0,.7,(255,255,255),2); kach.append(t)
        np.savez_compressed(f'a/i/{n}_t.npz',**M)
    while len(kach)%5: kach.append(kach[0]*0)
    cv2.imwrite('a/tm.jpg',np.vstack([np.hstack(kach[i:i+5]) for i in range(0,len(kach),5)]))
