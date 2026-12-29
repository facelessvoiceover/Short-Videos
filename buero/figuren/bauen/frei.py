import cv2, numpy as np
B={'analyse':[0,260,496,670,905],'community':[0,270,490,640,875],'credits':[0,279,511,667,915],'ich':[0,270,510,670,918],'plan':[0,270,505,665,900],'pruefung':[0,260,484,643,884],'schnitt':[0,273,504,648,883],'shop':[0,274,506,655,890],'shorts':[0,271,500,630,872],'skript':[0,269,519,650,912],'studio':[0,265,484,614,836],'upload':[0,275,511,664,915]}
for n,b in B.items():
    im=cv2.imread(f'bogen/{n}.png'); b=b+[1280]
    for i,v in enumerate(['vorn','schraeg','seite','hinten','portrait']):
        c=im[:,b[i]:b[i+1]]; h,w=c.shape[:2]; lab=cv2.cvtColor(c.astype(np.float32)/255,cv2.COLOR_BGR2LAB)
        yy,xx=np.mgrid[0:h,0:w]; u,t=xx/w-.5,yy/h-.5; A=np.stack([np.ones_like(u),u,t,u*u,t*t,u*t,t**3],-1); m=np.zeros((h,w),bool); m[:45]=1; m[:,:8]=1
        if v!='portrait': m[-30:]=1; m[:,-8:]=1
        for _ in range(6):
            bg=A@np.linalg.lstsq(A[m],lab[m],rcond=None)[0]; D=lab-bg; m=(np.abs(D[...,0])<4)&(np.hypot(D[...,1],D[...,2])<2.5)
        chr_=np.hypot(D[...,1],D[...,2]); L=D[...,0]; ys=np.where((chr_>12).sum(1)>3)[0]; unten=ys.max() if len(ys) else h
        T=np.where(yy>unten-70,30.,12.) if v!='portrait' else np.full((h,w),12. if n=='credits' else 30.)
        fg=(chr_>6)|(L>4.5)|(L<-T); fg=fg.astype(np.uint8); fg=cv2.morphologyEx(fg,cv2.MORPH_OPEN,np.ones((2,2),np.uint8)); fg=cv2.morphologyEx(fg,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
        k,l,s,_=cv2.connectedComponentsWithStats(fg); j=1+int(np.argmax(s[1:,4])); fg=(l==j).astype(np.uint8)
        cs,_=cv2.findContours(fg,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); fg=cv2.drawContours(np.zeros_like(fg),cs,-1,1,-1)
        a=cv2.GaussianBlur(fg*255,(3,3),0); x0,y0,w0,h0=cv2.boundingRect(fg); r=8; X0,Y0,X1,Y1=max(0,x0-r),max(0,y0-r),min(w,x0+w0+r),min(h,y0+h0+r)
        cv2.imwrite(f'ans/{n}_{v}.png',np.dstack([c,a])[Y0:Y1,X0:X1])
