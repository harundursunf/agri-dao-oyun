# Uydu mozaiğinden bahçe yeşili ve ağaç tacı. python araclar/mahalle-yesil-olc.py <klasör>  → yesil.json { agac: [[x, z, tur, taç m]], bahce: [[x, z, …]] }
# Ağaç: yeşil/koyu ya da sonbahar sarısı lekelerin tepe noktaları (gölge ve dam elenir). Bahçe: 8 m'lik kareler, bitişikleri tek dikdörtgene birleşir.
import sys,json,math,numpy as np
from PIL import Image,ImageDraw
K=sys.argv[1].rstrip('/')+'/';M=np.load(K+'moz.npy',mmap_mode='r');X0,Z0,_,_,PS=json.load(open(K+'kutu.json'));J=json.load(open(K+'bina-son.json'));Y=json.load(open(K+'yol-son.json'))['yollar']
n=int(PS//2);H,W=M.shape[0]//n,M.shape[1]//n;f=np.asarray(M[:H*n,:W*n]).reshape(H,n,W,n,3).astype(np.float32).mean((1,3));Q=PS/n;R,G,B=f[...,0],f[...,1],f[...,2];L=.3*R+.59*G+.11*B # 2 px/m
im=Image.new('L',(W,H));d=ImageDraw.Draw(im);d.polygon([((J['sinir'][i]-X0)*Q,(J['sinir'][i+1]-Z0)*Q) for i in range(0,len(J['sinir']),2)],fill=1)
for h in J['alan']: d.polygon([((h[i]-X0)*Q,(h[i+1]-Z0)*Q) for i in range(0,len(h),2)],fill=0)
acik=np.asarray(im).copy()
for b in J['binalar']:
    q=np.array(b['p']).reshape(-1,2);c=q.mean(0);r=np.hypot(*(q-c).T).mean();q=c+(q-c)*(1+1.6/r);q2=q-[0,.26*3*b['kat']];d.polygon([((x-X0)*Q,(z-Z0)*Q) for x,z in q],fill=0);d.polygon([((x-X0)*Q,(z-Z0)*Q) for x,z in q2],fill=0)
for y in Y: d.line([((y['p'][i]-X0)*Q,(y['p'][i+1]-Z0)*Q) for i in range(0,len(y['p']),2)],fill=0,width=int((y['g']+2.6)*Q))
bos=np.asarray(im)>0
def yum(a,r):
    for ax in (0,1):
        c=np.cumsum(np.concatenate([np.zeros_like(a.take([0],ax)),a],ax),ax);N=a.shape[ax];i0=np.clip(np.arange(N)-r,0,N);i1=np.clip(np.arange(N)+r+1,0,N);s=[1,1];s[ax]=N;a=(c.take(i1,ax)-c.take(i0,ax))/(i1-i0).reshape(s)
    return a
sari=(R-B>62)&(L>88)&(R>G)&(R<G*1.45)&(G-B>34);yes=((G>=R*1.0)&(G>B*1.2)&(L>30)&(L<112))
doku=np.sqrt(np.maximum(0,yum(L*L,2)-yum(L,2)**2)) # ağaç tacı çimden pürüzlü
aday=((yes&(doku>7))|sari).astype(np.float32);puan=yum(aday,4)*bos # 4,5 m'lik pencere: duvar gölgesi gibi ince şeritler elenir
ag=[];t=puan.copy();ks=np.argsort(-t,axis=None);dolu=np.zeros((H,W),bool)
rs=np.random.RandomState(7)
for k in ks:
    y,x=divmod(int(k),W);v=t[y,x]
    if v<.7: break
    if dolu[y,x]: continue
    s=float(sari[max(0,y-3):y+4,max(0,x-3):x+4].mean());rr=int((4.6+rs.rand()*2.2)*Q);dolu[max(0,y-rr):y+rr+1,max(0,x-rr):x+rr+1]=1;ag.append([round(x/Q+X0,1),round(y/Q+Z0,1),round(float(v),2),round(s,2)])
# servi/kavak sırası: kuzeye uzayan ince koyu gölge kümeleri zaten koyu yeşil leke verir; boy kurucuda
cim=yum((((G>R*1.0)&(G>B*1.16)&(L>34))).astype(np.float32),8);S=int(6*Q);ny,nx=H//S,W//S;g=(cim[:ny*S,:nx*S].reshape(ny,S,nx,S).mean((1,3))>.42)&(acik[:ny*S,:nx*S].reshape(ny,S,nx,S).mean((1,3))>.8)
kom=sum(np.roll(np.roll(g,a,0),b,1).astype(int) for a in (-1,0,1) for b in (-1,0,1));g=(g&(kom>=4))|(kom>=6);g&=(acik[:ny*S,:nx*S].reshape(ny,S,nx,S).mean((1,3))>.8);bahce=[];kul=np.zeros_like(g)
for y in range(ny):
    for x in range(nx):
        if not g[y,x] or kul[y,x]: continue
        x1=x
        while x1+1<nx and g[y,x1+1] and not kul[y,x1+1]: x1+=1
        y1=y
        while y1+1<ny and g[y1+1,x:x1+1].all() and not kul[y1+1,x:x1+1].any(): y1+=1
        kul[y:y1+1,x:x1+1]=1
        if (y1-y+1)*(x1-x+1)>=3: bahce.append([round(x*6+X0,1),round(y*6+Z0,1),round((x1+1)*6+X0,1),round((y1+1)*6+Z0,1)])
json.dump(dict(agac=ag,bahce=bahce),open(K+'yesil.json','w'));print('ağaç',len(ag),'sarı',sum(a[3]>.4 for a in ag),'bahçe dikdörtgeni',len(bahce),'alan',round(sum((b[2]-b[0])*(b[3]-b[1]) for b in bahce)/1e4,1),'ha')
if len(sys.argv)>2:
    o=Image.fromarray(np.clip(f,0,255).astype(np.uint8));d=ImageDraw.Draw(o)
    for b in bahce: d.rectangle([(b[0]-X0)*Q,(b[1]-Z0)*Q,(b[2]-X0)*Q,(b[3]-Z0)*Q],outline='#40ff40')
    for a in ag: x,y=(a[0]-X0)*Q,(a[1]-Z0)*Q;d.ellipse([x-4,y-4,x+4,y+4],outline='#ffff00' if a[3]>.4 else '#ff40ff')
    x0,z0,x1,z1=map(float,sys.argv[3:7]);o.crop([int((x0-X0)*Q),int((z0-Z0)*Q),int((x1-X0)*Q),int((z1-Z0)*Q)]).resize((int((x1-x0)*4),int((z1-z0)*4))).save(sys.argv[2],quality=84)
