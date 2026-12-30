import os,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
FD=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../fonts')
F=lambda n,s:ImageFont.truetype(f'{FD}/{n}.ttf',s)
def bg(W,H):
    y,x=np.mgrid[0:H,0:W]; d=np.sqrt(((x-W/2)/(W*.6))**2+((y-H*.42)/(H*.9))**2)
    base=np.array([30,33,37]); edge=np.array([18,20,23])
    a=np.clip(d,0,1)[...,None]; return Image.fromarray((base*(1-a)+edge*a).astype('uint8'))
def cross(img,cx,top,h):
    W,H=img.size; w=h*0.62; t=h*0.15; arm=top+h*0.28
    glow=Image.new('L',img.size,0); g=ImageDraw.Draw(glow)
    for box in [(cx-t/2,top,cx+t/2,top+h),(cx-w/2,arm-t/2,cx+w/2,arm+t/2)]: g.rectangle(box,fill=255)
    halo=glow.filter(ImageFilter.GaussianBlur(h*0.12)).point(lambda v:int(v*0.55))
    img.paste(Image.new('RGB',img.size,(245,190,70)),(0,0),halo)
    img.paste(Image.new('RGB',img.size,(242,205,92)),(0,0),glow)
def text(d,cx,y,s,f,fill):
    w=d.textlength(s,font=f); d.text((cx-w/2,y),s,font=f,fill=fill)
LINE='Neue YouTube-Folge jeden Mittwoch und Samstag   |   northloom-ch.com'
def make(W,H,s,cy,out):
    im=bg(W,H); cx=W/2
    cross(im,cx,cy-int(200*s),int(190*s))
    d=ImageDraw.Draw(im)
    text(d,cx,cy-int(15*s),'Northloom',F('CG600',int(118*s)),(242,230,208))
    text(d,cx,cy+int(115*s),'Die Bibel einfach erklärt  ·  Geschenke, die auf Jesus zeigen',F('CG500i',int(40*s)),(214,178,98))
    text(d,cx,cy+int(190*s),LINE,F('MR500',int(23*s)),(200,196,188))
    im.save(out,quality=93)
make(1640,624,1.0,300,'facebook_titelbild.jpg')
make(2560,1440,0.9,708,'youtube_banner.jpg')
