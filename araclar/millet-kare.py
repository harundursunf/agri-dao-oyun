# Millet Bahçesi ölçü karesi: python araclar/millet-kare.py <uydu.npy> <çıktı.jpg> x0 z0 x1 z1 <px/m> [yer.json]   (uydu.npy: ilce-mozaik.py merkez 19 -1420 -200 -900 140 4)
# yer.json (node araclar/millet-yer.mjs) verilirse yollar, halkalar ve ağaçlar üstüne çizilir.
import sys,json,numpy as np
from PIL import Image,ImageDraw,ImageFont
X0,Z0,PS=-1420,-200,4;M=np.load(sys.argv[1],mmap_mode='r');x0,z0,x1,z1,k=map(float,sys.argv[3:8]);f=ImageFont.truetype('arialbd.ttf',13)
W=Image.fromarray(np.asarray(M[int((z0-Z0)*PS):int((z1-Z0)*PS),int((x0-X0)*PS):int((x1-X0)*PS)])).resize((int((x1-x0)*k),int((z1-z0)*k)),Image.LANCZOS);D=ImageDraw.Draw(W,'RGBA')
for g in range(int(np.ceil(x0/10))*10,int(x1)+1,10): D.line([((g-x0)*k,0),((g-x0)*k,W.height)],fill=(255,255,0,150 if g%50==0 else 55));D.text(((g-x0)*k+2,1),str(g),fill='yellow',font=f)
for g in range(int(np.ceil(z0/10))*10,int(z1)+1,10): D.line([(0,(g-z0)*k),(W.width,(g-z0)*k)],fill=(255,255,0,150 if g%50==0 else 55));D.text((1,(g-z0)*k+1),str(g),fill='yellow',font=f)
if len(sys.argv)>8:
    J=json.load(open(sys.argv[8],encoding='utf8'));P=lambda p:[((p[i]-x0)*k,(p[i+1]-z0)*k) for i in range(0,len(p),2)]
    for y in J['yol']: D.line(P(y['p']),fill=(255,0,255,130),width=max(1,int(y['g']*k)))
    for a in J.get('alan',[]): q=P(a['p']);D.line(q+[q[0]],fill=(0,255,255,255),width=2)
    for t,xs in J.get('agac',{}).items():
        for i in range(0,len(xs),2): u,v=(xs[i]-x0)*k,(xs[i+1]-z0)*k;r={'fidan':3,'cam':5,'yaprak':6}.get(t,4);D.ellipse([u-r,v-r,u+r,v+r],outline={'fidan':'#ffffff','cam':'#ff8000','yaprak':'#ff2020'}.get(t,'#00f'),width=2)
W.save(sys.argv[2],quality=88);print(W.size)
