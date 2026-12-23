# Camilerin uydu kareleri tek sayfada (kırmızı: OSM tabanı, yeşil: çizilen dam). python araclar/ilce-cami.py <ilçe> <çıktı.jpg>
import json,sys,numpy as np
from PIL import Image,ImageDraw,ImageFont
f=ImageFont.truetype('arialbd.ttf',14);I=sys.argv[1];d=f'ciktilar/mahalle/{I}/'
Y=json.load(open(f'ornek/veri/{I}/yerler.json',encoding='utf8'));L=[a for a in json.load(open(f'ornek/veri/{I}/mahalle/liste.json')) if a!='yollar']
def ic(p,x,z):
    c=False;j=len(p)-2
    for i in range(0,len(p),2):
        if (p[i+1]>z)!=(p[j+1]>z) and x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i]: c=not c
        j=i
    return c
def al(p): return abs(sum(p[i]*p[(i+3)%len(p)]-p[(i+2)%len(p)]*p[i+1] for i in range(0,len(p),2)))/2
KT={a:json.load(open(d+a+'/kutu.json')) for a in L};TB={a:json.load(open(d+a+'/taban.json')) for a in L}
K=[];R=32;n=0
for y in Y:
    if y['tur']!='hizmet:place_of_worship': continue
    x,z=y['x'],y['z'];r=[]
    for a in L:
        for b in TB[a]:
            if ic(b['p'],x,z) and isinstance(b['no'],int): r.append((a,b))
    ev=[a for a in L if KT[a][0]+R<x<KT[a][2]-R and KT[a][1]+R<z<KT[a][3]-R]
    if not ev: continue
    a=r[0][0] if r and r[0][0] in ev else ev[0];X0,Z0,_,_,PS=KT[a];m=np.load(d+a+'/moz.npy',mmap_mode='r');u,v=int((x-R-X0)*PS),int((z-R-Z0)*PS);s=int(2*R*PS);k=330/(2*R)
    W=Image.fromarray(np.asarray(m[v:v+s,u:u+s])).resize((330,330),Image.LANCZOS);D=ImageDraw.Draw(W)
    pt=lambda p:[((p[i]-x+R)*k,(p[i+1]-z+R)*k) for i in range(0,len(p),2)]
    for b in TB[a]:
        q=pt(b.get('dam') or b['p']);
        if any(0<=e<=330 and 0<=g<=330 for e,g in q): D.line(q+[q[0]],fill='#00ff66' if ic(b['p'],x,z) else '#4090ff',width=1);D.text((sum(e for e,_ in q)/len(q),sum(g for _,g in q)/len(q)),str(b['no'])[-4:],fill='white',font=f,stroke_width=1,stroke_fill='black',anchor='mm')
    if y.get('halka'): q=pt(y['halka']);D.line(q+[q[0]],fill='red',width=2)
    D.text((3,3),f"{n} {y['ad'] or '-'}",fill='yellow',font=f,stroke_width=2,stroke_fill='black');D.text((3,312),f"{a} {x:.0f},{z:.0f}",fill='yellow',font=f,stroke_width=2,stroke_fill='black')
    print(n,y['ad'] or '-',x,z,a,[(q,b['no'],b['kat'],round(al(b['p']))) for q,b in r],'halka',round(al(y.get('halka',[0,0,0,0]))));K.append(W);n+=1
S=Image.new('RGB',(6*333,-(-len(K)//6)*333))
for i,w in enumerate(K): S.paste(w,(i%6*333,i//6*333))
S.save(sys.argv[2],quality=88);print(S.size)
