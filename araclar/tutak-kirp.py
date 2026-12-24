# Tutak uydusundan küçük kareleri yan yana dizer: python araclar/tutak-kirp.py <çıktı.jpg> <sütun> <piksel/m> <yarı kenar m> ad=x,z …
import sys,subprocess
from PIL import Image,ImageDraw
# kullanım: çıktı sütun ppm yarı ad=x,z ...
cik,sut,ppm,y=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4]);K=[]
for a in sys.argv[5:]:
    ad,p=a.split('=');x,z=map(float,p.split(','));t='ciktilar/ilce-video/tutak/_k.jpg'
    subprocess.run([sys.executable,'araclar/ilce-mozaik.py','tutak','19',str(x-y),str(z-y),str(x+y),str(z+y),str(ppm),t],check=True,stdout=subprocess.DEVNULL)
    im=Image.open(t).convert('RGB');ImageDraw.Draw(im).text((6,6),f'{ad} {x:.0f},{z:.0f}',fill=(255,255,0),stroke_width=2,stroke_fill=(0,0,0));K.append(im)
w,h=K[0].size;n=-(-len(K)//sut);o=Image.new('RGB',(w*sut,h*n))
for i,im in enumerate(K):o.paste(im,((i%sut)*w,(i//sut)*h))
o.save(cik,quality=88);print(o.size)
