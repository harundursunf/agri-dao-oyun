# Kurulan sokakları uydunun üstünde gösterir (yalnız bakmak için). python araclar/mahalle-yol-bak.py <klasör> <çıktı.jpg> x0 z0 x1 z1 k [1: binalar da; yeşil taban, turuncu dam, beyaz komşu ada]
import sys,json,numpy as np
from PIL import Image,ImageDraw,ImageFont
def yazi(ad,b):
    for q in (ad+'.ttf','DejaVuSans-Bold.ttf' if ad.endswith('bd') else 'DejaVuSans.ttf'):
        try: return ImageFont.truetype(q,b)
        except OSError: pass
    return ImageFont.load_default(b)
K=sys.argv[1].rstrip('/')+'/';x0,z0,x1,z1,k=map(float,sys.argv[3:8]);X0,Z0,_,_,PS=json.load(open(K+'kutu.json'));f=yazi('arialbd',13)
a=np.load(K+'moz.npy',mmap_mode='r')[int((z0-Z0)*PS):int((z1-Z0)*PS),int((x0-X0)*PS):int((x1-X0)*PS)];im=Image.fromarray(np.asarray(a)).resize((int((x1-x0)*k),int((z1-z0)*k)),Image.LANCZOS);d=ImageDraw.Draw(im)
for x in range(int(x0//20+1)*20,int(x1),20): d.text(((x-x0)*k,0),str(x),fill='yellow',font=f)
for z in range(int(z0//20+1)*20,int(z1),20): d.text((0,(z-z0)*k-7),str(z),fill='yellow',font=f)
for y in json.load(open(K+'yol-son.json'))['yollar']:
    p=np.array(y['p']).reshape(-1,2)
    if p[:,0].max()<x0 or p[:,0].min()>x1 or p[:,1].max()<z0 or p[:,1].min()>z1: continue
    q=[((u-x0)*k,(v-z0)*k) for u,v in p]
    for s in (-1,1):
        o=[]
        for i in range(len(p)): t=p[min(len(p)-1,i+1)]-p[max(0,i-1)];t=t/(np.hypot(*t) or 1);o.append((q[i][0]-t[1]*s*y['g']/2*k,q[i][1]+t[0]*s*y['g']/2*k))
        d.line(o,fill='#30e0ff',width=1)
    d.line(q,fill='#ff40a0',width=1)
    for u,v in q: d.ellipse([u-2,v-2,u+2,v+2],fill='#ffff00')
    m=[c for c in q if 0<c[0]<im.width and 0<c[1]<im.height]
    if m: d.text(m[len(m)//2],str(y['i']),fill='white',font=f,stroke_width=2,stroke_fill='black')
import os
if os.path.exists(K+'taban.json') and len(sys.argv)>8:
    for b in json.load(open(K+'taban.json')):
        q=[((b['p'][i]-x0)*k,(b['p'][i+1]-z0)*k) for i in range(0,len(b['p']),2)];u=sum(c[0] for c in q)/len(q);v=sum(c[1] for c in q)/len(q)
        if not(-30<u<im.width+30 and -30<v<im.height+30): continue
        d.line(q+[q[0]],fill='#40ff40' if b['kat'] else '#ffffff',width=2)
        if b['kat']: r=[((b['dam'][i]-x0)*k,(b['dam'][i+1]-z0)*k) for i in range(0,len(b['dam']),2)];d.line(r+[r[0]],fill='#ffb000',width=1);d.text((u-16,v-7),f"{b['no']}.{b['kat']}",fill='white',font=f,stroke_width=2,stroke_fill='black')
im.save(sys.argv[2],quality=85)
