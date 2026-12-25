# Tutak: eski Bing karesinden ölçülen ağaçları 2023-04-19 tarihli Esri karesiyle eler (tutak-agac.py'den SONRA, mahalle-kur'dan ÖNCE; yalnız yesil.json'daki "agac" listesini yazar).
#   python araclar/tutak-agac-yeni.py <parça> … [--bak <çıktı.jpg> <px/m> x0 z0 x1 z1]   (--bak: yazmaz, tek parçayı çizer; camgöbeği kalan, kırmızı elenen)
# Neden: Bing karesi yıllarca eski; bugün düz çim, boş toprak, saha ya da yapı olan yerde ağaç kalıyordu. Nisan karesinde ağaç yapraksız: çevresi pürüzlü ve koyu. Düz ve parlak yer (çim, toprak, beton) ağaç sayılmaz.
import sys,json,math,numpy as np
from PIL import Image,ImageDraw
KOK='ciktilar/mahalle/';LAT0,LON0,MLAT,MLON=39.539,42.773,111026,85965;KAY=(-1.5,1.0);Z=18
arg=sys.argv[1:];bak=None
if '--bak' in arg: i=arg.index('--bak');bak=arg[i+1:i+7];arg=arg[:i]
def kare(x0,z0,x1,z1,s):
    n=256*2**Z
    def mer(x,z):
        q=math.sin(math.radians(LAT0-(z+KAY[1])/MLAT));return (LON0+(x+KAY[0])/MLON+180)/360*n,(.5-math.log((1+q)/(1-q))/(4*math.pi))*n
    ax,ay=mer(x0,z0);bx,by=mer(x1,z1);a,b,c,d=int(ax//256),int(ay//256),int(bx//256),int(by//256);T=Image.new('RGB',((c-a+1)*256,(d-b+1)*256));yok=0
    for y in range(b,d+1):
        for x in range(a,c+1):
            try: T.paste(Image.open(f'{KOK}karo/esri/{Z}-{x}-{y}.jpg').convert('RGB').resize((256,256)),((x-a)*256,(y-b)*256))
            except OSError: yok+=1
    return T.resize((round((x1-x0)*s),round((z1-z0)*s)),Image.BICUBIC,box=(ax-a*256,ay-b*256,bx-a*256,by-b*256)),yok
R=2
for ad in arg:
    K=f'{KOK}tutak/{ad}/';J=json.load(open(K+'yesil.json'));A=J['agac']
    if not A: print(ad.ljust(11),'ağaç 0');continue
    X0,Z0,X1,Z1=min(a[0] for a in A)-12,min(a[1] for a in A)-12,max(a[0] for a in A)+12,max(a[1] for a in A)+12;I,yok=kare(X0,Z0,X1,Z1,R)
    if yok: print(ad,'UYARI: eksik Esri karosu',yok,'- ağaçlara dokunulmadı');continue
    M=np.asarray(I,float);kal,at,oz=[],[],[]
    for a in A:
        x,z=int((a[0]-X0)*R),int((a[1]-Z0)*R);w=M[max(0,z-7):z+8,max(0,x-7):x+8].reshape(-1,3);L=w@[.3,.59,.11];r,g,b=np.median(w,0);p25,p75=np.percentile(L,[25,75]);s=p75-p25;m=np.median(L);yesil=(w[:,1]>w[:,0]+6).mean() # 7 m pencere
        duz=s<17 and (yesil>.8 or m>112);cim=yesil>.93 and s<26 and m>62;acik=m>150
        (at if duz or cim or acik else kal).append(a);oz.append((round(s),round(m),round(yesil,2)))
    print(ad.ljust(11),'ağaç',len(A),'→',len(kal))
    if bak:
        s,x0,z0,x1,z1=map(float,bak[1:]);o,_=kare(x0,z0,x1,z1,s);d=ImageDraw.Draw(o)
        for Q,c in((kal,'cyan'),(at,'red')):
            for a in Q: x,y=(a[0]-x0)*s,(a[1]-z0)*s;d.ellipse([x-5,y-5,x+5,y+5],outline=c,width=2)
        o.save(bak[0],quality=85)
    else: J['agac']=kal;json.dump(J,open(K+'yesil.json','w'))
