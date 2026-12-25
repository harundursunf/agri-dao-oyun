# Parça sınırlarını uydunun üstüne çizer: python araclar/tutak-parca-ciz.py [çıktı.jpg]   (önce node araclar/tutak-parca.mjs)
import json,subprocess,sys
from PIL import Image,ImageDraw
c=sys.argv[1] if len(sys.argv)>1 else 'ciktilar/ilce-video/tutak/parca.jpg';X,Z,K=-1760,-1430,0.75
subprocess.run([sys.executable,'araclar/ilce-mozaik.py','tutak','19',str(X),str(Z),'830','850',str(K),c],check=True)
im=Image.open(c).convert('RGB');d=ImageDraw.Draw(im);P=json.load(open('ciktilar/ilce-video/tutak/parca.json',encoding='utf8'));R=[(255,80,80),(80,255,80),(90,170,255),(255,230,60),(255,120,255),(60,255,255),(255,160,50)]
for i,(ad,q) in enumerate(P.items()):
    p=[((x-X)*K,(z-Z)*K) for x,z in q['p']];d.line(p+[p[0]],fill=R[i%7],width=3);x=sum(a for a,_ in p)/len(p);z=sum(b for _,b in p)/len(p);d.text((x,z),ad,fill=(255,255,255),stroke_width=2,stroke_fill=(0,0,0))
im.save(c,quality=86)
