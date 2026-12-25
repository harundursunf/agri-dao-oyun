# Tutak uydu mozaiğinin üstüne harita çizgilerini çizer: python araclar/tutak-ciz.py x0 z0 x1 z1 <piksel/m> <çıktı.jpg> [yol bina no]
# sarı yol ekseni, camgöbeği dere/nehir, yeşil bina tabanı (o… OSM), no: yol numarası. Çıktı ciktilar/ altında kalır (GitHub'a gitmez).
import sys,json,subprocess
from PIL import Image,ImageDraw,ImageFont
x0,z0,x1,z1,k=map(float,sys.argv[1:6]);cik=sys.argv[6];ne=set(sys.argv[7:]) or {'yol','bina'}
subprocess.run([sys.executable,'araclar/ilce-mozaik.py','tutak','19' if k>=0.7 else '17',*sys.argv[1:6],cik],check=True)
S=json.load(open('ornek/veri/tutak/sehir.json',encoding='utf8'));im=Image.open(cik).convert('RGB');d=ImageDraw.Draw(im);P=lambda p:[((p[i]-x0)*k,(p[i+1]-z0)*k) for i in range(0,len(p),2)]
if 'bina' in ne:
    for b in S['binalar']:
        if b.get('p'):q=P(b['p']);d.line(q+[q[0]],fill=(60,255,60),width=1)
if 'yol' in ne:
    for r in S['dereler']:d.line(P(r['p']),fill=(0,230,255),width=1)
    for i,r in enumerate(S['yollar']):
        q=P(r['p']);d.line(q,fill={'ana':(255,60,60),'ara':(255,150,0),'toprak':(200,140,255)}.get(r['s'],(255,240,0)),width=2 if r['s'] in('ana','ara') else 1)
        if 'no' in ne:m=q[len(q)//2];d.text(m,str(i),fill=(255,255,255),stroke_width=2,stroke_fill=(0,0,0))
im.save(cik,quality=88)
