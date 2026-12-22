# Uyduyu yakından, 10 m'lik ızgarayla gösterir (elle köşe okumak için). python araclar/mahalle-yakin.py <klasör> <çıktı.jpg> k [-n] ad=x0,z0,x1,z1 …
# Birden çok parça alt alta/yan yana dizilir; -n ölçülmüş binaları numarasıyla çizer. Gölgede kalan yerler açılır.
import sys,json,numpy as np
from PIL import Image,ImageDraw,ImageFont
K=sys.argv[1].rstrip('/')+'/';k=float(sys.argv[3]);A=sys.argv[4:];no='-n' in A;A=[a for a in A if a!='-n']
X0,Z0,_,_,PS=json.load(open(K+'kutu.json'));M=np.load(K+'moz.npy',mmap_mode='r');J=json.load(open(K+'bina-son.json',encoding='utf8'))['binalar'] if no else []
f=ImageFont.truetype('arial.ttf',12);P=[]
for a in A:
    ad,r=a.split('=');x0,z0,x1,z1=map(float,r.split(','))
    m=np.asarray(M[int((z0-Z0)*PS):int((z1-Z0)*PS),int((x0-X0)*PS):int((x1-X0)*PS)],float);m=np.clip(255*(m/255)**.78,0,255).astype('uint8')
    o=Image.fromarray(m).resize((int((x1-x0)*k),int((z1-z0)*k)),Image.BICUBIC);d=ImageDraw.Draw(o,'RGBA')
    for x in range(int(np.ceil(x0/10))*10,int(x1)+1,10): d.line([((x-x0)*k,0),((x-x0)*k,o.height)],fill=(255,255,0,75 if x%50 else 170));d.text(((x-x0)*k+2,1),str(x),fill=(255,255,0),font=f,stroke_width=2,stroke_fill=(0,0,0))
    for z in range(int(np.ceil(z0/10))*10,int(z1)+1,10): d.line([(0,(z-z0)*k),(o.width,(z-z0)*k)],fill=(255,255,0,75 if z%50 else 170));d.text((2,(z-z0)*k+1),str(z),fill=(255,255,0),font=f,stroke_width=2,stroke_fill=(0,0,0))
    for b in J:
        q=[((x-x0)*k,(z-z0)*k) for x,z in zip(b['p'][::2],b['p'][1::2])]
        if any(0<u<o.width and 0<v<o.height for u,v in q): d.line(q+q[:1],fill=(0,255,255),width=2);d.text((sum(u for u,_ in q)/len(q),sum(v for _,v in q)/len(q)),f"{b['no']}.{b['kat']}",fill=(255,255,255),font=f,stroke_width=2,stroke_fill=(0,0,0),anchor='mm')
    d.text((4,o.height-16),ad,fill=(255,120,255),font=f,stroke_width=2,stroke_fill=(0,0,0));P.append(o)
# raf dizimi
G=1580;x=y=h=0;yer=[]
for o in P:
    if x and x+o.width>G: x=0;y+=h+4;h=0
    yer.append((x,y));x+=o.width+4;h=max(h,o.height)
T=Image.new('RGB',(max(u+o.width for (u,_),o in zip(yer,P)),y+h),(255,0,255))
for u,o in zip(yer,P): T.paste(o,u)
T.save(sys.argv[2],quality=90);print(sys.argv[2],T.size)
