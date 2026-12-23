# python araclar/mahalle-yol-kare.py <mahalle klasörü> <önek> <k> ad=x0,z0,x1,z1 … : sokak ekseni + uydu; yeşil: başka dosyada sabit, kırmızı: güveni düşük, mavi: ölçülen, beyaz: dokunulmayan
import sys,json,numpy as np
from PIL import Image,ImageDraw,ImageFont
def yazi(ad,b):
    for q in (ad+'.ttf','DejaVuSans-Bold.ttf' if ad.endswith('bd') else 'DejaVuSans.ttf'):
        try: return ImageFont.truetype(q,b)
        except OSError: pass
    return ImageFont.load_default(b)
K=sys.argv[1].rstrip('/')+'/';on=sys.argv[2];k=float(sys.argv[3]);X0,Z0,X1,Z1,PS=json.load(open(K+'kutu.json'));m=np.load(K+'moz.npy',mmap_mode='r');Y=json.load(open(K+'yol-son.json'))['yollar'];f=yazi('arialbd',15)
G={o['i']:o['guven'] for o in json.load(open(K+'olculen.json',encoding='utf8'))};sb={y['i'] for y in json.load(open(K+'yollar.json',encoding='utf8'))['yollar'] if y['sabit']}
for s in sys.argv[4:]:
    ad,b=s.split('=');x0,z0,x1,z1=map(float,b.split(','));a=np.asarray(m[int((z0-Z0)*PS):int((z1-Z0)*PS),int((x0-X0)*PS):int((x1-X0)*PS)]);im=Image.fromarray(a).resize((int((x1-x0)*k),int((z1-z0)*k)),Image.LANCZOS);d=ImageDraw.Draw(im)
    for x in range(int(x0//20+1)*20,int(x1),20):
        d.line([((x-x0)*k,0),((x-x0)*k,6)],fill='yellow',width=2)
        if x%60==0: d.text(((x-x0)*k-14,8),str(x),fill='yellow',font=f,stroke_width=2,stroke_fill='black')
    for z in range(int(z0//20+1)*20,int(z1),20): d.line([(0,(z-z0)*k),(6,(z-z0)*k)],fill='yellow',width=2);d.text((8,(z-z0)*k-8),str(z),fill='yellow',font=f,stroke_width=2,stroke_fill='black')
    for y in Y:
        p=np.array(y['p']).reshape(-1,2)
        if p[:,0].max()<x0 or p[:,0].min()>x1 or p[:,1].max()<z0 or p[:,1].min()>z1: continue
        q=[((u-x0)*k,(v-z0)*k) for u,v in p];g=G.get(y['i']);d.line(q,fill='lime' if y['i'] in sb else 'red' if g is not None and g<.35 else 'cyan' if g is not None else 'white',width=2)
        ic=[t for t in q if 20<t[0]<im.width-40 and 20<t[1]<im.height-20]
        if ic: d.text(ic[len(ic)//2],str(y['i']),fill='white',font=f,stroke_width=2,stroke_fill='black')
    im.save(on+ad+'.jpg',quality=86)
