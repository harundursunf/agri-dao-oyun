# 2. adım. python araclar/mahalle-mozaik.py ciktilar/mahalle/<ad>/moz.npy x0 z0 x1 z1 s  (aynı kutu ciktilar/mahalle/<ad>/kutu.json'a [x0,z0,x1,z1,s] diye yazılır): karo önbelleğinden dünya eksenli mozaik (kuzey yukarı), s piksel/m
import sys,math,json,os
import numpy as np
from PIL import Image
KOK=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));c=sys.argv[1];x0,z0,x1,z1,s=map(float,sys.argv[2:7]);m=json.load(open(os.path.join(KOK,'ornek/veri/meta.json'),encoding='utf8'));K=os.path.join(KOK,'ciktilar/mahalle/karo/bing','')
n=256*2**19
def mer(x,z):
    la=m['lat0']-z/m['mlat'];lo=m['lon0']+x/m['mlon'];q=math.sin(math.radians(la));return (lo+180)/360*n,(.5-math.log((1+q)/(1-q))/(4*math.pi))*n
ax,ay=mer(x0,z0);bx,by=mer(x1,z1);tx0,ty0=int(ax//256),int(ay//256);tx1,ty1=int(bx//256),int(by//256)
T=Image.new('RGB',((tx1-tx0+1)*256,(ty1-ty0+1)*256));yok=0
for y in range(ty0,ty1+1):
    for x in range(tx0,tx1+1):
        f=f'{K}19-{x}-{y}.jpg'
        if os.path.exists(f): T.paste(Image.open(f).convert('RGB').resize((256,256)),((x-tx0)*256,(y-ty0)*256))
        else: yok+=1
W,H=round((x1-x0)*s),round((z1-z0)*s);R=T.resize((W,H),Image.BICUBIC,box=(ax-tx0*256,ay-ty0*256,bx-tx0*256,by-ty0*256))
np.save(c,np.asarray(R));json.dump([x0,z0,x1,z1,s],open(os.path.join(os.path.dirname(c) or '.','kutu.json'),'w'));print('mozaik',W,H,'eksik',yok)
