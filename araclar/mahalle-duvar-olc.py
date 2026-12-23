# Sokak boyundaki bahçe duvarları: uyduda duvarın dibindeki ince koyu çizgiden yeri ölçülür. python araclar/mahalle-duvar-olc.py <klasör> [çıktı.jpg x0 z0 x1 z1]
# Çıktı duvar.json: [[x, z, x, z, …], …] (dünya). Arkasında (30 m içinde) ev olmayan yere duvar yazılmaz; bina önüne de yazılmaz.
import sys,json,math,numpy as np
from PIL import Image,ImageDraw
K=sys.argv[1].rstrip('/')+'/';M=np.load(K+'moz.npy',mmap_mode='r');X0,Z0,_,_,PS=json.load(open(K+'kutu.json'));J=json.load(open(K+'bina-son.json'));Y=json.load(open(K+'yol-son.json'))['yollar'];F=np.asarray(M).astype(np.float32);LU=F@np.array([.3,.59,.11],np.float32);H,W=LU.shape
def orn(x,z):
    fx=(x-X0)*PS-.5;fz=(z-Z0)*PS-.5;i=np.clip(np.floor(fx).astype(int),0,W-2);j=np.clip(np.floor(fz).astype(int),0,H-2);tx=np.clip(fx-i,0,1);tz=np.clip(fz-j,0,1)
    return (LU[j,i]*(1-tx)+LU[j,i+1]*tx)*(1-tz)+(LU[j+1,i]*(1-tx)+LU[j+1,i+1]*tx)*tz
def rast(cizer,Q=2):
    im=Image.new('L',(int(W/PS*Q),int(H/PS*Q)));cizer(ImageDraw.Draw(im),lambda x,z:((x-X0)*Q,(z-Z0)*Q));return np.asarray(im)>0
def binaCiz(pay):
    def f(d,t):
        for b in J['binalar']:
            q=np.array(b['p']).reshape(-1,2);c=q.mean(0);r=np.hypot(*(q-c).T).mean();q=c+(q-c)*(1+pay/r)
            for dz in (0,-.26*3*b['kat']): d.polygon([t(x,z+dz) for x,z in q],fill=1)
    return f
BI=rast(binaCiz(.7));EV=rast(binaCiz(26));SN=rast(lambda d,t:d.polygon([t(J['sinir'][i],J['sinir'][i+1]) for i in range(0,len(J['sinir']),2)],fill=1))
AL=rast(lambda d,t:[d.polygon([t(h[i],h[i+1]) for i in range(0,len(h),2)],fill=1) for h in J['alan']]);SN&=~AL
# her noktayı kaç yol örtüyor (kavşak ağzına duvar girmesin)
YS=np.zeros((int(H/PS*2),int(W/PS*2)),np.uint8)
for y in Y:
    q=np.array(y['p']).reshape(-1,2);w=y['g']/2+.6;a,b=q.min(0)-w-1,q.max(0)+w+1;i0,j0=max(0,int((a[0]-X0)*2)),max(0,int((a[1]-Z0)*2));i1,j1=min(YS.shape[1],int((b[0]-X0)*2)),min(YS.shape[0],int((b[1]-Z0)*2))
    if i1<=i0 or j1<=j0: continue
    im=Image.new('L',(i1-i0,j1-j0));ImageDraw.Draw(im).line([((u-X0)*2-i0,(v-Z0)*2-j0) for u,v in q],fill=1,width=int(w*4));YS[j0:j1,i0:i1]+=np.asarray(im)
def bak(m,x,z): i=np.clip(((x-X0)*2).astype(int),0,m.shape[1]-1);j=np.clip(((z-Z0)*2).astype(int),0,m.shape[0]-1);return m[j,i]
def yum(a,n,ax=0):
    a=np.moveaxis(a,ax,0);c=np.cumsum(np.concatenate([np.zeros_like(a[:1]),a]),0);N=a.shape[0];i0=np.clip(np.arange(N)-n,0,N);i1=np.clip(np.arange(N)+n+1,0,N);return np.moveaxis((c[i1]-c[i0])/(i1-i0).reshape(-1,*([1]*(a.ndim-1))),0,ax)
def sade(P,e=.45):
    kal=[0,len(P)-1];st=[(0,len(P)-1)]
    while st:
        a,b=st.pop()
        if b-a<2: continue
        d=P[b]-P[a];L=np.hypot(*d) or 1;u=np.abs((P[a+1:b,0]-P[a,0])*d[1]-(P[a+1:b,1]-P[a,1])*d[0])/L;j=int(u.argmax())
        if u[j]>e: kal.append(a+1+j);st+=[(a,a+1+j),(a+1+j,b)]
    return P[sorted(kal)]
OUT=[];top=0;say=0
for y in Y:
    if y['s'] in ('ana','yaya'): continue
    p=np.array(y['p']).reshape(-1,2);s=np.concatenate([[0],np.cumsum(np.hypot(*(p[1:]-p[:-1]).T))])
    if s[-1]<12: continue
    sm=np.arange(0,s[-1],1.);x=np.interp(sm,s,p[:,0]);z=np.interp(sm,s,p[:,1])
    if not bak(SN,x,z).any(): continue
    x,z=yum(x,2),yum(z,2);tx=np.gradient(x);tz=np.gradient(z);t=np.hypot(tx,tz)+1e-9;tx/=t;tz/=t;top+=2*s[-1]
    for yan in (-1,1):
        nx,nz=-tz*yan,tx*yan;OF=np.arange(y['g']/2+.3,y['g']/2+5.6,.25);G=np.arange(OF[0]-2.5,OF[-1]+2.6,.25);C=orn(x[:,None]+nx[:,None]*G,z[:,None]+nz[:,None]*G);C=yum(C,3);k0=10
        ko=C[:,k0:k0+len(OF)];ic=yum(C,2,1);yol=ic[:,k0-7:k0-7+len(OF)];dis=ic[:,k0+7:k0+7+len(OF)]
        puan=(yol-ko)+.45*np.clip(dis-ko,-25,40)-1.2*(OF-OF[0]);n,m=puan.shape;A=puan[0].copy();iz=np.zeros((n,m),int);ce=(np.arange(m)[:,None]-np.arange(m)[None])**2*5
        for i in range(1,n): q=A[None]-ce;iz[i]=q.argmax(1);A=q.max(1)+puan[i]
        k=[int(A.argmax())]
        for i in range(n-1,0,-1): k.append(iz[i][k[-1]])
        k=np.array(k[::-1]);o=yum(yum(OF[k],4),4);kon=yum((yol-ko)[np.arange(n),k],2)
        X=x+nx*o;Z=z+nz*o;var=(kon>17)&bak(SN,X,Z)&~bak(BI,X,Z)&(bak(YS,X,Z)<=(o<y['g']/2+.6))&bak(EV,X+nx*4,Z+nz*4)
        # kısa boşlukları kapat, kısa parçaları at
        i=0
        while i<n:
            j=i
            while j<n and var[j]==var[i]: j+=1
            if not var[i] and 0<i and j<n and j-i<=3 and not bak(BI,X[i:j],Z[i:j]).any() and (bak(YS,X[i:j],Z[i:j])<=1).all(): var[i:j]=True
            i=j
        i=0
        while i<n:
            j=i
            while j<n and var[j]==var[i]: j+=1
            if var[i] and j-i>=6: q=sade(np.stack([X[i:j],Z[i:j]],1));OUT.append([round(float(v),1) for r in q for v in r]);say+=j-i
            i=j
json.dump(OUT,open(K+'duvar.json','w'));print('duvar parçası',len(OUT),'uzunluk',say,'m; sokak kenarı',round(top),'m; kesim',sum(len(q)//2-1 for q in OUT))
if len(sys.argv)>2:
    x0,z0,x1,z1=map(float,sys.argv[3:7]);k=5;im=Image.fromarray(np.asarray(M[int((z0-Z0)*PS):int((z1-Z0)*PS),int((x0-X0)*PS):int((x1-X0)*PS)])).resize((int((x1-x0)*k),int((z1-z0)*k)),Image.LANCZOS);d=ImageDraw.Draw(im)
    for q in OUT: d.line([((q[i]-x0)*k,(q[i+1]-z0)*k) for i in range(0,len(q),2)],fill='#30ff60',width=2)
    im.save(sys.argv[2],quality=84)
