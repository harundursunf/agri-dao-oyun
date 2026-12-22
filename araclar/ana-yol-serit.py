# Uzun ana yolu uydudan düzleştirip gösterir ve orta şeridi (refüj) ölçer. python araclar/ana-yol-serit.py <çıktı.jpg> <yol no,…> [<karşı yol no,…>] [bas son]
# Yatay eksen yol boyunca metre (1 px = 1 m), düşey eksen yoldan yana uzaklık (±28 m, 6 px/m; üst: gidiş yönünün solu). İki yol verilirse eksen ikisinin ortasıdır.
# Uydu yalnız bakmak ve ölçmek içindir. Yollar ornek/veri/sehir.json'daki sırayla (numara ya da a+b+c: uç uca).
import sys,json,math,os
import numpy as np
from PIL import Image,ImageDraw,ImageFont
KOK=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));m=json.load(open(KOK+'/ornek/veri/meta.json',encoding='utf8'));Y=json.load(open(KOK+'/ornek/veri/sehir.json',encoding='utf8'))['yollar'];N=256*2**19;T={}
def karo(x,y):
    if (x,y) not in T:
        f=f'{KOK}/ciktilar/mahalle/karo/bing/19-{x}-{y}.jpg';T[x,y]=np.asarray(Image.open(f).convert('RGB').resize((256,256)),np.float32) if os.path.exists(f) else np.zeros((256,256,3),np.float32)
    return T[x,y]
def renk(X,Z): # dünya noktaları → uydu rengi (en yakın piksel; 0,23 m)
    la=np.radians(m['lat0']-Z/m['mlat']);lo=m['lon0']+X/m['mlon'];q=np.sin(la);px=(lo+180)/360*N;py=(.5-np.log((1+q)/(1-q))/(4*math.pi))*N;o=np.zeros(X.shape+(3,),np.float32);kx=(px//256).astype(int);ky=(py//256).astype(int);ax=(px%256).astype(int);ay=(py%256).astype(int)
    for a,b in set(zip(kx.ravel().tolist(),ky.ravel().tolist())): s=(kx==a)&(ky==b);o[s]=karo(a,b)[ay[s],ax[s]]
    return o
def cizgi(a):
    P=[]
    for n in a.split('+'):
        p=np.array(Y[int(n)]['p'],float).reshape(-1,2)
        if len(P) and np.hypot(*(p[-1]-P[-1]))<np.hypot(*(p[0]-P[-1])): p=p[::-1]
        P=np.concatenate([P,p[1:]]) if len(P) else p
    return P
def ornekle(P,ad=1.): d=np.hypot(*np.diff(P,axis=0).T);s=np.concatenate([[0],np.cumsum(d)]);t=np.arange(0,s[-1],ad);return np.stack([np.interp(t,s,P[:,0]),np.interp(t,s,P[:,1])],1)
def yakin(P,q): # q noktalarının P çizgisindeki en yakın noktaları
    A,B=P[:-1],P[1:];D=B-A;o=[]
    for x in q: t=np.clip(((x-A)*D).sum(1)/np.maximum((D*D).sum(1),1e-9),0,1);C=A+D*t[:,None];o.append(C[np.hypot(*(C-x).T).argmin()])
    return np.array(o)
if __name__=='__main__':
    a=cizgi(sys.argv[2]);O=ornekle(a);iki=len(sys.argv)>3 and sys.argv[3]!='-'
    if iki: O=(O+yakin(cizgi(sys.argv[3]),O))/2
    s0,s1=(int(v) for v in sys.argv[4:6]) if len(sys.argv)>5 else (0,len(O))
    k=9;K=np.ones(2*k+1)/(2*k+1);pad=lambda v:np.convolve(np.pad(v,k,'edge'),K,'valid');O=np.stack([pad(O[:,0]),pad(O[:,1])],1);t=np.gradient(O,axis=0);t/=np.hypot(*t.T)[:,None];n=np.stack([-t[:,1],t[:,0]],1) # n: gidişin sağı
    of=np.arange(-28,28,1/6);C=renk(O[:,0][None]+n[:,0][None]*of[:,None],O[:,1][None]+n[:,1][None]*of[:,None]);np.save(sys.argv[1].replace('.jpg','.npy'),np.concatenate([O,n],1))
    f=ImageFont.truetype('arial.ttf',12) if os.name=='nt' else ImageFont.load_default();par=[]
    for u in range(s0,s1,1500):
        im=Image.fromarray(np.clip(255*(C[:,u:min(s1,u+1500)]/255)**.85,0,255).astype('uint8'));d=ImageDraw.Draw(im,'RGBA')
        for y in range(-25,30,5): d.line([(0,(y+28)*6),(im.width,(y+28)*6)],fill=(255,255,0,60 if y else 200))
        for y in range(-20,30,10): d.text((2,(y+28)*6),str(y),fill='yellow',font=f)
        for x in range(u//100*100,u+im.width,100):
            if x>=u: d.line([(x-u,0),(x-u,im.height)],fill=(255,255,0,70));d.text((x-u+2,0),f'{x} ({O[x][0]:.0f},{O[x][1]:.0f})',fill='white',font=f,stroke_width=1,stroke_fill='black')
        for ad in [sys.argv[2]]+([sys.argv[3]] if iki else []):
            q=yakin(cizgi(ad),O[u:u+im.width]);w=((q-O[u:u+im.width])*n[u:u+im.width]).sum(1);d.line([(i,(v+28)*6) for i,v in enumerate(w)],fill=(0,255,255,150))
        par.append(im)
    B=Image.new('RGB',(1500,sum(p.height+4 for p in par)),(255,0,255));y=0
    for p in par: B.paste(p,(0,y));y+=p.height+4
    B.save(sys.argv[1],quality=88);print(sys.argv[1],B.size,'uzunluk',len(O))
