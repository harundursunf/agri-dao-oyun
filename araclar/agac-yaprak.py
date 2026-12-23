# Yapraklı ve çıplak dal atlası: CC0 yaprak fotoğraflarından (ambientCG LeafSet004 kavak, 013 söğüt, 024 sokak ağacı, 001 meyve; kabuk Bark007, Bark012) dal kartları kurar.
# python araclar/agac-yaprak.py <kaynak klasörü (L004, L013, L024, L001, Bark007, Bark012)> → ornek/varlik/doku/agac_dal.webp (2048×1024) ve doku/512/agac_dal.webp (1024×512)
# Atlas: dört sütun 480 px (kavak, söğüt, sokak, meyve) + sağda 128 px kabuk (açık gri | kahverengi); üst satır yapraklı, alt satır yapraksız. Dalın sapı altta (söğütte sürgünler üstten sarkar).
import sys,math,random,numpy as np
from PIL import Image,ImageDraw,ImageFilter
K=(sys.argv[1] if len(sys.argv)>1 else '').rstrip('/')+'/';KOK='C:/agridaoyun/ornek/varlik/doku/';W,H,S=480,512,2  # S: üst örnekleme
KUTU={'004':[(43,497,112,349),(44,506,383,636),(61,480,660,929),(542,981,128,363),(553,980,424,643),(561,977,690,924)],
 '013':[(140,421,43,117),(83,409,192,269),(53,440,337,425),(60,442,512,602),(57,429,704,792),(47,460,884,977)],
 '024':[(6,336,47,298),(4,330,399,625),(7,332,736,973),(352,671,54,287),(360,677,398,630),(347,678,735,966)],
 '001':[(36,467,65,245),(141,379,394,533),(96,470,705,874),(573,945,74,241),(566,972,410,591),(580,959,747,903)]}
def yapraklar(n,hedef):  # hedef: ortalama renk (sRGB); yaprağın kendi damar ve ton farkı kalır
    c=np.asarray(Image.open(f'{K}L{n}/LeafSet{n}_1K-PNG_Color.png').convert('RGB'),float);a=np.asarray(Image.open(f'{K}L{n}/LeafSet{n}_1K-PNG_Opacity.png').convert('L'),float);cik=[]
    for y0,y1,x0,x1 in KUTU[n]:
        q,al=c[y0:y1,x0:x1],a[y0:y1,x0:x1];ort=q[al>128].mean(0);l=(q@[.3,.59,.11])/(ort@[.3,.59,.11]);r=np.clip(np.array(hedef)*(0.55*l[...,None]+0.45*q/ort),0,255)
        cik.append(Image.fromarray(np.dstack([r,al]).astype('uint8'),'RGBA'))
    return cik
class Tuval:
    def __init__(s): s.im=Image.new('RGBA',(W*S,H*S),(0,0,0,0))
    def yaprak(s,l,x,y,aci,boy,dar,isik):  # (x,y): sapın değdiği yer; aci: 0 yukarı, + sağa (derece); dar: yandan görünüş
        b=max(4,int(boy*S));e=max(2,int(l.width*b/l.height*dar));m=l.resize((e,b),Image.LANCZOS);t=Image.new('RGBA',(2*b,2*b),(0,0,0,0));t.paste(m,(b-e//2,0));t=t.rotate(-aci,Image.BICUBIC,center=(b,b))
        r,g,bl,a=t.split();f=lambda k:(lambda v:int(min(255,v*isik*k)));t=Image.merge('RGBA',(r.point(f(1)),g.point(f(1)),bl.point(f(.96)),a));px,py=int(x*S-b),int(y*S-b)
        go=Image.new('RGBA',t.size,(0,0,0,0));go.putalpha(a.filter(ImageFilter.GaussianBlur(3*S)).point(lambda v:int(v*.42)))  # alttaki yaprağa düşen gölge
        def koy(m,px,py,golge):  # yalnız yaprağın düştüğü kare işlenir
            x0,y0=max(0,px),max(0,py);x1,y1=min(s.im.width,px+m.width),min(s.im.height,py+m.height)
            if x1<=x0 or y1<=y0: return
            alt=s.im.crop((x0,y0,x1,y1));u=Image.alpha_composite(alt,m.crop((x0-px,y0-py,x1-px,y1-py)))
            if golge: u.putalpha(alt.getchannel('A'))
            s.im.paste(u,(x0,y0))
        koy(go,px+2*S,py+4*S,True);koy(t,px,py,False)
    def dal(s,p,w0,w1,renk):
        d=ImageDraw.Draw(s.im);n=len(p)-1
        for i in range(n):
            w=(w0+(w1-w0)*i/max(1,n-1))*S;r=w/2;a,b=p[i],p[i+1];d.line([a[0]*S,a[1]*S,b[0]*S,b[1]*S],fill=renk,width=max(1,round(w)));d.ellipse([b[0]*S-r,b[1]*S-r,b[0]*S+r,b[1]*S+r],fill=renk)
def egri(R,x,y,aci,boy,bukum,n=9):  # aci: 0 yukarı (derece); bukum: uçta eklenen açı
    p=[(x,y)]
    for i in range(n): a=math.radians(aci+bukum*(i+1)/n+R.uniform(-4,4));x+=math.sin(a)*boy/n;y-=math.cos(a)*boy/n;p.append((x,y))
    return p
def yon(p,i): i=min(max(i,1),len(p)-1);return math.degrees(math.atan2(p[i][0]-p[i-1][0],-(p[i][1]-p[i-1][1])))
def iskelet(R,tur):  # [(noktalar, kalınlık, derece)]
    D=[]
    if tur=='sogut':  # sarkan sürgünler: sapları üstte
        for i in range(8): D.append((egri(R,W/2+(i-3.5)*46+R.uniform(-14,14),R.uniform(4,60),180+R.uniform(-9,9),R.uniform(330,470),R.uniform(-8,8),16),2.4,1))
        return D
    A={'kavak':(0,22,50,.42,15),'sokak':(0,46,58,.50,11),'meyve':(0,40,52,.48,12)}[tur];g=egri(R,W/2,H-2,R.uniform(-4,4),H*.86,R.uniform(-10,10),12);D.append((g,6,0))
    for i in range(A[4]):
        t=.12+.82*i/A[4];k=min(11,int(t*12)+1);yan=1 if i%2 else -1;boy=H*A[3]*(1-.62*t)*R.uniform(.8,1.15);q=egri(R,*g[k],yon(g,k)+yan*R.uniform(A[1],A[2]),boy,-yan*R.uniform(4,20),7);D.append((q,3,1))
        for j in (3,5): D.append((egri(R,*q[j],yon(q,j)+(1 if (i+j)%3 else -1)*R.uniform(30,50),boy*.42,0,4),1.8,2))
    return D
AYAR={'kavak':('004',(86,108,50),34,'#6a6350',6.0),'sogut':('013',(112,128,68),50,'#8a8148',9.0),'sokak':('024',(70,92,44),36,'#54483a',7.0),'meyve':('001',(84,108,54),40,'#5b4a3c',7.0)}
def kart(tur,kis):
    n,hedef,boy,renk,ara=AYAR[tur];R=random.Random(sum(map(ord,tur)));T=Tuval();D=iskelet(R,tur);L=yapraklar(n,hedef)
    if kis:
        r=tuple(int(renk[i:i+2],16) for i in (1,3,5))
        for p,w,d in sorted(D,key=lambda q:q[2],reverse=True):
            T.dal(p,w*1.15,max(1.5,w*.5),r+(255,))
            if tur!='sogut':  # ince uç sürgünleri: kış tacı boş kalmasın
                for j in range(1,len(p)):
                    if R.random()<.8: T.dal(egri(R,*p[j],yon(p,j)+R.choice((-1,1))*R.uniform(22,48),R.uniform(22,58),0,3),1.7,1.3,tuple(int(c*R.uniform(.9,1.25)) for c in r)+(255,))
        return T.im
    Y=[]
    for p,w,d in D:
        uz=sum(math.dist(p[i],p[i+1]) for i in range(len(p)-1));m=max(3,int(uz/ara))
        for i in range(m):
            t=(i+R.random())/m
            if d==0 and t<.25: continue
            k=t*(len(p)-1);j=min(int(k),len(p)-2);f=k-j;x=p[j][0]+(p[j+1][0]-p[j][0])*f;y=p[j][1]+(p[j+1][1]-p[j][1])*f;a=yon(p,j+1)+(1 if i%2 else -1)*(R.uniform(12,34) if tur=='sogut' else R.uniform(25,80));Y.append((x,y,a,R.random()))
    kat=sorted(Y,key=lambda q:q[3]);N=len(kat)
    for p,w,d in D: T.dal(p,w,max(1.2,w*.45),tuple(int(int(renk[i:i+2],16)*.8) for i in (1,3,5))+(255,))
    for i,(x,y,a,_) in enumerate(kat): T.yaprak(R.choice(L),x,y,a,boy*R.uniform(.72,1.12),R.uniform(.5,1),(.50+.62*i/N)*R.uniform(.9,1.1))
    return T.im
def tasir(im,n=14):  # saydam yerlere komşu rengi yay (küçültmede koyu/açık hale olmasın)
    a=np.asarray(im,float).copy();c,al=a[...,:3],a[...,3];dolu=al>60;c[~dolu]=0;g=dolu.astype(float)
    for _ in range(n):
        t=sum(np.roll(c*g[...,None],s,x) for x in (0,1) for s in (1,-1));w=sum(np.roll(g,s,x) for x in (0,1) for s in (1,-1));y=(g==0)&(w>0);c[y]=t[y]/w[y][...,None];g[y]=1
    c[g==0]=c[dolu].mean(0) if dolu.any() else 0;a[...,:3]=c;return Image.fromarray(np.clip(a,0,255).astype('uint8'),'RGBA')
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    T=['kavak','sogut','sokak','meyve']
    with ProcessPoolExecutor(4) as E: P=list(E.map(kart,T*2,[0]*4+[1]*4))
    A=Image.new('RGBA',(2048,1024),(0,0,0,0))
    for i,m in enumerate(P): A.paste(tasir(m.resize((W,H),Image.LANCZOS)),((i%4)*W,(i//4)*H))
    for i,(b,k,g) in enumerate((('Bark007',(150,146,134),.55),('Bark012',(104,90,76),.7))):
        m=np.asarray(Image.open(f'{K}{b}/{b}_1K-JPG_Color.jpg').convert('RGB').resize((256,1024),Image.LANCZOS).crop((0,0,64,1024)),float);m=np.array(k)*(1+(m/m.mean((0,1))-1)*g);A.paste(Image.fromarray(np.clip(m,0,255).astype('uint8')).convert('RGBA'),(1920+i*64,0))
    A.save(KOK+'agac_dal.webp',quality=86,alpha_quality=92,method=6,exact=True);A.resize((1024,512),Image.LANCZOS).save(KOK+'512/agac_dal.webp',quality=86,alpha_quality=92,method=6,exact=True)
    z=Image.new('RGBA',A.size,(196,206,214,255));z.alpha_composite(A);z.convert('RGB').save(K+'dal-bak.jpg',quality=88)
    import os;print(os.path.getsize(KOK+'agac_dal.webp')//1024,'KB',[round(float((np.asarray(m)[...,3]>90).mean()),2) for m in P])
