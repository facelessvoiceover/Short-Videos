# endgültige Masken: SAM + Tiefe + Farbe -> a/i/NN_m.npz
from sam import *
from masken import Q,F
import sys
def pg(*ps):
    m=np.zeros((720,1280),'u1')
    for p in ps: cv2.fillPoly(m,[np.int32(p)],1)
    return m>0
def putz(m,mn=150):
    m=cv2.morphologyEx(m.astype('u1'),cv2.MORPH_OPEN,np.ones((3,3),'u1')); n,l,s,_=cv2.connectedComponentsWithStats(m)
    return np.isin(l,[i for i in range(1,n) if s[i,4]>=mn])
def bau(n):
    im=cv2.imread(f'a/i/{n}.png').astype('f'); lum=im.mean(2); D=cv2.resize(np.load(f'a/i/{n}_d.npy'),(1280,720)); z=np.load(f'sam/{n}.npz'); M={k:z[k] for k in z.files}
    nix=np.zeros((720,1280),bool); stamm=M.get('stamm',nix)
    if n=='02':
        stamm=pg([(400,480),(440,300),(425,215),(330,150),(345,130),(450,185),(480,90),(505,90),(500,190),(560,130),(580,150),(530,250),(545,350),(610,480)],
                 [(680,460),(705,330),(690,240),(640,190),(655,175),(720,215),(735,120),(755,120),(755,210),(860,150),(870,170),(790,260),(760,330),(760,460)],
                 [(0,190),(50,110),(80,125),(45,300),(35,430),(0,430)])
        canopy=pg([(190,0),(1045,0),(1040,240),(900,300),(760,290),(640,270),(430,235),(300,240),(170,130)],[(0,0),(190,0),(185,130),(130,200),(140,310),(110,430),(0,430)])
        luft=(D<.03)&pg([(0,0),(1040,0),(1040,170),(0,185)])
    elif n=='07': canopy=pg([(330,0),(1090,0),(1080,100),(880,200),(500,230),(330,215)]); luft=M['himmel']
    elif n=='11':
        canopy=pg([(110,0),(490,0),(490,150),(180,150),(130,110)]); luft=M['himmel']
        p=pg([(700,290),(1130,300),(1130,360),(1060,400),(900,440),(690,440),(690,385),(780,350)])
        M['wasser']=p&(cv2.GaussianBlur(lum,(0,0),1.2)>112)
    elif n=='13':
        canopy=pg([(590,0),(860,0),(860,90),(600,90)],[(970,0),(1160,0),(1120,110),(980,100)]); luft=M['himmel']
        p=pg([(575,625),(600,540),(632,450),(705,450),(735,545),(745,590),(700,590),(670,612),(620,635)])
        M['flamme']=p&(im[...,2]>205)&(im[...,1]>100)
    elif n=='14':
        canopy=pg([(200,0),(690,0),(690,110),(600,150),(420,140),(330,150),(215,170)]); luft=M['himmel']
        M['wasser']|=seg(n,[(600,505),(640,530)],[(708,561),(520,560),(640,450)])[0]&pg([(540,480),(700,480),(700,600),(560,560)])
        M['blumen']&=~(pg([(0,600),(290,600),(300,720),(0,720)])&(D>.9)&(lum<0))
    M['laub']=canopy&(D>.07)&~stamm
    if n=='02': M['laub']&=~(pg([(0,0),(150,0),(150,430),(0,430)])&(D<.45))
    if n in ('11','14'): M['himmel']|=(D<.03)&pg([(0,0),(1280,0),(1280,125 if n=='14' else 175),(0,125 if n=='14' else 175)])
    M['luft']=luft
    fest=stamm|M.get('fels',nix)|M.get('person',nix)
    for k in ('wasser','fall','blumen','himmel'):
        if k in M: M[k]=putz(M[k]&~fest)
    if 'himmel' in M: M['himmel']=putz(cv2.morphologyEx((M['himmel']&~M['laub']).astype('u1'),cv2.MORPH_CLOSE,np.ones((9,9),'u1'))>0)&~M['laub']&(D<.05)
    for k in ('stamm','fels'): M.pop(k,None)
    np.savez_compressed(f'a/i/{n}_m.npz',**M)
    F2=dict(F,laub=(0,220,255)); o_=im*.6
    for k,m in M.items():
        if k!='luft': o_[m]=o_[m]*.45+np.float32(F2[k])*.55
    return o_.astype('u1')
if __name__=='__main__':
    t=[bau(n) for n in ('02','07','11','13','14')]; t.append(t[0]*0)
    cv2.imwrite('a/m2.jpg',np.vstack([np.hstack(t[i:i+2]) for i in (0,2,4)]))
