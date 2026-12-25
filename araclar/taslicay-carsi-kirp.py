# Karelerden parça büyütür: python araclar/taslicay-carsi-kirp.py <çıktı> <kat> <kare:x,y,en,boy> …  (yan yana / alt alta; x,y: 1280×720 karede sol üst)
import sys; from PIL import Image, ImageDraw, ImageFilter
K='C:/agridaoyun/ciktilar/ilce-video/taslicay/carsi-'; b=float(sys.argv[2]); P=[]
for a in sys.argv[3:]:
    ad,q=a.split(':'); x,y,w,h=map(int,q.split(',')); im=Image.open(K+ad+'.jpg').convert('RGB').crop((x,y,x+w,y+h)).resize((int(w*b),int(h*b)),Image.BICUBIC).filter(ImageFilter.UnsharpMask(3,90,2)); ImageDraw.Draw(im).text((4,4),ad,fill=(255,0,0)); P.append(im)
s=[]; W=1700; x=y=h=0; mx=0
for p in P:
    if x and x+p.width>W: x=0; y+=h+6; h=0
    s.append((x,y)); x+=p.width+6; h=max(h,p.height); mx=max(mx,x)
o=Image.new('RGB',(mx,y+h),(20,20,20)); [o.paste(p,q) for p,q in zip(P,s)]; o.save(K+sys.argv[1]+'.jpg',quality=88); print(o.size)
