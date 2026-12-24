import onnxruntime as o,cv2,numpy as np,sys,os
so=o.SessionOptions(); so.intra_op_num_threads=4
dec=o.InferenceSession('sam/vit_b-decoder-quant.onnx',so)
def emb(n):
    p=f'sam/{n}.npy'
    if not os.path.exists(p):
        e=o.InferenceSession('sam/vit_b-encoder-quant.onnx',so)
        im=cv2.imread(f'a/i/{n}.png')[...,::-1]; x=cv2.resize(im,(1024,576),interpolation=cv2.INTER_AREA).astype('f')
        x=(x-np.float32([123.675,116.28,103.53]))/np.float32([58.395,57.12,57.375]); y=np.zeros((1024,1024,3),'f'); y[:576]=x
        np.save(p,e.run(None,{'x':y.transpose(2,0,1)[None]})[0])
    return np.load(p)
def seg(n,pos,neg=(),box=None):
    P=[*pos,*neg]; L=[1]*len(pos)+[0]*len(neg)
    if box: P+=[box[:2],box[2:]]; L+=[2,3]
    else: P+=[(0,0)]; L+=[-1]
    m,iou,_=dec.run(None,dict(image_embeddings=emb(n),point_coords=(np.float32(P)*.8)[None],point_labels=np.float32(L)[None],
      mask_input=np.zeros((1,1,256,256),'f'),has_mask_input=np.zeros(1,'f'),orig_im_size=np.float32([855,1280])))
    return m[0,0,:720]>0,float(iou.max())
def alle(n,liste):
    r=np.zeros((720,1280),bool); 
    for a in liste:
        m,i=seg(n,**a); print(n,a.get('pos'),round(i,2),round(100*m.mean(),1),'%'); r|=m
    return r
