# Hamur'un ağaçlarını uydudan yeniden ölçer (mahalle-yesil-olc.py'den SONRA; yalnız yesil.json'daki "agac" listesini yazar). python araclar/hamur-agac.py <parça> … [--bak <parça> x0,z0,x1,z1 <çıktı.jpg>]
# Neden ayrı: bu karoda ekin biçilmiş (sarı tarla ağaç sanılıyordu), taçlar koyu ve mavimsi (eşik altında kalıyordu). Renkler çarşıdaki koru, çam sırası, çim, tarla ve bina gölgesinden ölçüldü (2026-12-24).
import sys,json,numpy as np
from PIL import Image,ImageDraw
KOK='ciktilar/mahalle/hamur/';arg=sys.argv[1:];bak=None
if '--bak' in arg: i=arg.index('--bak');bak=arg[i+1:i+4];arg=arg[:i]+arg[i+4:]
EK={'kale':[[-147,-168],[110,-205],[-140,-385]]} # parçaların arasında kalan üçgen: içinde koru ve çam sırası var
def yum(a,r):
    for ax in (0,1):
        c=np.cumsum(np.concatenate([np.zeros_like(a.take([0],ax)),a],ax),ax);N=a.shape[ax];i0=np.clip(np.arange(N)-r,0,N);i1=np.clip(np.arange(N)+r+1,0,N);s=[1,1];s[ax]=N;a=(c.take(i1,ax)-c.take(i0,ax))/(i1-i0).reshape(s)
    return a
for ad in arg:
    K=KOK+ad+'/';M=np.load(K+'moz.npy',mmap_mode='r');X0,Z0,_,_,PS=json.load(open(K+'kutu.json'));J=json.load(open(K+'bina-son.json'));Y=json.load(open(K+'yol-son.json'))['yollar']
    n=int(PS//2);H,W=M.shape[0]//n,M.shape[1]//n;f=np.asarray(M[:H*n,:W*n]).reshape(H,n,W,n,3).astype(np.float32).mean((1,3));Q=PS/n;R,G,B=f[...,0],f[...,1],f[...,2];L=.3*R+.59*G+.11*B
    im=Image.new('L',(W,H));d=ImageDraw.Draw(im);pol=lambda q,v:d.polygon([((x-X0)*Q,(z-Z0)*Q) for x,z in q],fill=v)
    pol(np.array(J['sinir']).reshape(-1,2),1)
    if ad in EK: pol(EK[ad],1)
    for h in J['alan']: pol(np.array(h).reshape(-1,2),0)
    for b in J['binalar']:
        q=np.array(b['p']).reshape(-1,2);c=q.mean(0);r=np.hypot(*(q-c).T).mean();q=c+(q-c)*(1+1.2/r)
        for t in np.linspace(0,1,9): pol(q+np.array([-.25,-2.7])*max(1,b['kat'])*t,0) # dam ve gölgesi: görünen dam güneybatıya, gölge kuzeybatıya kaydığı için damdan bakınca gölge kuzeye uzar (kat başına ~2,6 m)
    for y in Y: d.line([((y['p'][i]-X0)*Q,(y['p'][i+1]-Z0)*Q) for i in range(0,len(y['p']),2)],fill=0,width=int((y['g']+2)*Q))
    bos=np.asarray(im)>0;tac=((G>R*1.22)&(G>B*1.2)&(L<70)&(L>14)).astype(np.float32);pur=np.sqrt(np.maximum(0,yum(L*L,5)-yum(L,5)**2));puan=yum(tac,3)*bos*(pur>5.2) # 3,5 m pencere; pürüzsüz koyu yeşil çimdir (yerel sapma çimde ~4, taçta 8-12)
    ag=[];t=puan.copy();dolu=np.zeros((H,W),bool);rs=np.random.RandomState(7)
    for k in np.argsort(-t,axis=None):
        y,x=divmod(int(k),W);v=t[y,x]
        if v<.62: break
        if dolu[y,x]: continue
        genis=float(yum(tac[max(0,y-9):y+10,max(0,x-9):x+10],9)[min(9,y),min(9,x)]);rr=int((4.3+rs.rand()*2.2+(1.2 if genis>.7 else 0))*Q);dolu[max(0,y-rr):y+rr+1,max(0,x-rr):x+rr+1]=1;ag.append([round(x/Q+X0,1),round(y/Q+Z0,1),round(max(.8,float(v)),2),0.0])
    import re; DUR=[tuple(map(float,m)) for m in re.findall(r"ad: '[^']*Durağı', x: (-?[\d.]+), z: (-?[\d.]+)",open('araclar/ilce/hamur/ilce-kaydi.mjs',encoding='utf-8').read())];ag=[q for q in ag if all(np.hypot(q[0]-a,q[1]-b)>6 for a,b in DUR)] # otobüs durağını ağaç örtmesin
    j=json.load(open(K+'yesil.json'));e=len(j['agac']);j['agac']=ag;json.dump(j,open(K+'yesil.json','w'));print(ad.ljust(11),'ağaç',e,'→',len(ag))
    if bak and bak[0]==ad:
        x0,z0,x1,z1=map(float,bak[1].split(','));o=Image.fromarray(np.asarray(M[int((z0-Z0)*PS):int((z1-Z0)*PS),int((x0-X0)*PS):int((x1-X0)*PS)]));s=1600/o.width;o=o.resize((1600,int(o.height*s)));d=ImageDraw.Draw(o);s*=PS
        for a in ag: x,y=(a[0]-x0)*s,(a[1]-z0)*s;d.ellipse([x-6,y-6,x+6,y+6],outline='red',width=2)
        o.save(bak[2],quality=85)
