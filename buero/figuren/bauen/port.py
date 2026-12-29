import cv2,numpy as np
exec(open(__import__('os').path.join(__import__('os').path.dirname(__file__),'frei.py')).read().split('\nfor n,b')[0])
for n,b in B.items():
    im=cv2.imread(f'bogen/{n}.png'); x0=b[4]+4; c=im[:,x0:]; h,w=c.shape[:2]; lab=cv2.cvtColor(c.astype(np.float32)/255,cv2.COLOR_BGR2LAB)
    l=cv2.GaussianBlur(lab[:,2:10].mean(1,keepdims=True),(1,9),0).reshape(h,3); r=cv2.GaussianBlur(lab[:,-12:-3].mean(1,keepdims=True),(1,9),0).reshape(h,3)
    ref=(l[:40].mean(0)+r[:40].mean(0))/2; ok=lambda q:(np.hypot(*(q-ref)[:,1:].T)<4)&(np.abs(q[:,0]-ref[0])<14)&(np.r_[0,np.abs(np.diff(q[:,0]))]<1.2)
    bad=~(ok(l)&ok(r)); bad[:150]=0; ys=int(np.argmax(bad)) if bad.any() else h
    t=np.linspace(0,1,w)[None,:,None]; bg=l[:,None]*(1-t)+r[:,None]*t; D=lab-bg; ch=np.hypot(D[...,1],D[...,2]); L=D[...,0]
    fg=((ch>5)|(L>6)|(L<-9)).astype(np.uint8); fg[ys:]=0; fg=cv2.morphologyEx(fg,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); fg=cv2.morphologyEx(fg,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); fg[ys:]=1
    k,la,s,_=cv2.connectedComponentsWithStats(fg); j=1+int(np.argmax(s[1:,4])); fg=(la==j).astype(np.uint8); cs,_=cv2.findContours(fg,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); fg=cv2.drawContours(np.zeros_like(fg),cs,-1,1,-1)
    cv2.imwrite(f'ans/{n}_portrait.png',np.dstack([c,cv2.GaussianBlur(fg*255,(3,3),0)])); print(n,x0,ys,w)
