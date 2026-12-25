# Millet Bahçesi'nin ağaçlarını uydudan çıkarır: çimin içindeki koyu lekeler. python araclar/millet-agac.py <uydu.npy> <yer.json> <çıktı.json>
# Yer.json: node araclar/millet-yer.mjs. Çıktı: [[x, z, yarıçap, koyuluk], …]; yolun, meydanın, çardağın üstündekiler atılır.
import sys,json,numpy as np
from PIL import Image,ImageDraw,ImageFilter
X0,Z0,PS=-1420,-200,4;M=np.load(sys.argv[1]);J=json.load(open(sys.argv[2]));H,W=M.shape[:2]
gri=Image.fromarray(M[...,:3]).convert('L');g=np.asarray(gri.filter(ImageFilter.GaussianBlur(2.2)),float);b=np.asarray(gri.filter(ImageFilter.GaussianBlur(20)),float);d=b-g # koyuluk (yerel ortalamaya göre)
P=lambda p:[((x-X0)*PS,(z-Z0)*PS) for x,z in p]
m=Image.new('L',(W,H),0);D=ImageDraw.Draw(m);D.polygon(P(J['park']),fill=255)
for y in J['yol']:
    q=[(y['p'][i],y['p'][i+1]) for i in range(0,len(y['p']),2)];D.line(P(q),fill=0,width=int((y['g']+0.8)*PS))
for s in J['sert']: D.polygon(P(s),fill=0)
for x,z in J['kamelya']+[J['kulube'][:2],J['tak']]: D.rectangle([(x-3.4-X0)*PS,(z-3.4-Z0)*PS,(x+3.4-X0)*PS,(z+3.4-Z0)*PS],fill=0)
D.rectangle([(-1318-X0)*PS,(73.4-Z0)*PS,(-1137-X0)*PS,(82.6-Z0)*PS],fill=0)
m=np.asarray(m)>0;d=np.where(m,d,0);ESIK=float(sys.argv[4]) if len(sys.argv)>4 else 13;out=[];e=d.copy()
while True:
    i=int(e.argmax());v=e.flat[i]
    if v<ESIK: break
    y,x=divmod(i,W);k=4 # leke yarıçapı: koyuluk yarıya inene kadar
    r=np.mean([next((s for s in range(1,26) if not(0<=y+int(s*np.sin(a))<H and 0<=x+int(s*np.cos(a))<W) or d[y+int(s*np.sin(a)),x+int(s*np.cos(a))]<v*0.45),26) for a in np.arange(12)*np.pi/6])/PS
    out.append([round(x/PS+X0,1),round(y/PS+Z0,1),round(float(r),1),round(float(v))]);R=int(max(3.0,r*1.7)*PS);yy,xx=np.ogrid[max(0,y-R):y+R+1,max(0,x-R):x+R+1];w=e[max(0,y-R):y+R+1,max(0,x-R):x+R+1];w[(yy-y)**2+(xx-x)**2<=R*R]=0
json.dump(out,open(sys.argv[3],'w'));r=np.array([o[2] for o in out]);print(len(out),'leke; yarıçap',np.percentile(r,[10,50,90]).round(1),'koyuluk',np.percentile([o[3] for o in out],[10,50,90]))
