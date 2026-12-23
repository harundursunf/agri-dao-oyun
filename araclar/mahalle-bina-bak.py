# Ölçülen binaları uydunun üstünde numarayla gösterir (yalnız bakmak için). python araclar/mahalle-bina-bak.py <klasör> <çıktı.jpg> x0 z0 x1 z1 k [bina.json]
# Yazı: numara.kat; mavi hazır taban, turuncu yeni bulunan, kırmızı şüpheli (yeşil ya da karanlık), camgöbeği bitmiş ada, pembe mahalle sınırı
import sys,json,os,numpy as np
from PIL import Image,ImageDraw,ImageFont
def yazi(ad,b):
    for q in (ad+'.ttf','DejaVuSans-Bold.ttf' if ad.endswith('bd') else 'DejaVuSans.ttf'):
        try: return ImageFont.truetype(q,b)
        except OSError: pass
    return ImageFont.load_default(b)
K=sys.argv[1].rstrip('/')+'/';c=sys.argv[2];x0,z0,x1,z1,k=map(float,sys.argv[3:8]);J=json.load(open(sys.argv[8] if len(sys.argv)>8 else K+'bina.json',encoding='utf8'));X0,Z0,_,_,PS=json.load(open(K+'kutu.json'))
a=np.load(K+'moz.npy',mmap_mode='r')[int((z0-Z0)*PS):int((z1-Z0)*PS),int((x0-X0)*PS):int((x1-X0)*PS)]
im=Image.fromarray(np.asarray(a)).resize((int((x1-x0)*k),int((z1-z0)*k)),Image.LANCZOS);d=ImageDraw.Draw(im);f=yazi('arialbd',12);g=yazi('arial',11)
pt=lambda p:[((p[i]-x0)*k,(p[i+1]-z0)*k) for i in range(0,len(p),2)]
for x in range(int(x0//20+1)*20,int(x1),20): d.line([((x-x0)*k,0),((x-x0)*k,8)],fill='yellow');d.text(((x-x0)*k+2,0),str(x),fill='yellow',font=g)
for z in range(int(z0//20+1)*20,int(z1),20): d.line([(0,(z-z0)*k),(8,(z-z0)*k)],fill='yellow');d.text((2,(z-z0)*k),str(z),fill='yellow',font=g)
for h in J.get('alan',[]): q=pt(h);d.line(q+[q[0]],fill='#00ffff',width=2)
q=pt(J['sinir']);d.line(q+[q[0]],fill='#ff00ff',width=2)
for b in J['binalar']:
    q=pt(b['p']);u=sum(w[0] for w in q)/len(q);v=sum(w[1] for w in q)/len(q)
    if not(-20<u<im.width+20 and -20<v<im.height+20): continue
    sup=b.get('yes',0)>.4 or b.get('kar',0)>.5;kat=b.get('kat') or max(1,round(b.get('golge',0)/4.26))
    d.line(q+[q[0]],fill=b.get('renk') or ('#ff2020' if sup else '#ffa020' if b['no']>=1000 else '#40d0ff'),width=1);t=f"{b['no']}"+(f".{kat}" if kat>1 else '');d.text((u-3.4*len(t),v-7),t,fill='white',font=f,stroke_width=2,stroke_fill='black')
im.save(c,quality=82)
