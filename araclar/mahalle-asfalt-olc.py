# Koyu asfaltlı caddelerin ekseni ve genişliği: toprak sokağa göre ayarlı mahalle-yol-olc.py bunlarda 3-6 m yanılıyor.
# python araclar/mahalle-asfalt-olc.py <klasör> <yol no>[:x0,z0,x1,z1] … → her yol için düzgün eksen (mahalle-el/<ad>.mjs TAM'a yazılır), genişlik ve güven
# --yaz: sonucu olculen.json'a işler (mahalle-yol-olc.py'den sonra): ortak köşeler yeni eksene taşınır, bağlanan sokakların ucu da aynı noktaya gelir;
# başka dosyada sabitlenmiş yolla ortak köşe yerinde kalır.
# Asfalt uyduda maviye çalan koyu gridir (ortalama 40-90, R-B ≤ 1); gölgedeki asfalt yarım sayılır. Kutu verilirse yalnız o kesim ölçülür.
import sys,json,math
import numpy as np
K=sys.argv[1].rstrip('/')+'/';M=np.load(K+'moz.npy',mmap_mode='r');X0,Z0,X1,Z1,PS=json.load(open(K+'kutu.json'));Y={y['i']:y for y in json.load(open(K+'yol-son.json',encoding='utf8'))['yollar']}
def kesit(x,z,nx,nz,tx,tz,yari=13,boy=5):
    o=np.arange(-yari,yari+.01,.25);b=np.arange(-boy,boy+.01,.5);px=x+nx*o[:,None]+tx*b[None];pz=z+nz*o[:,None]+tz*b[None]
    i=np.clip(((px-X0)*PS).astype(int),0,M.shape[1]-1);j=np.clip(((pz-Z0)*PS).astype(int),0,M.shape[0]-1);c=np.asarray(M[j,i]).astype(float);m=c.mean(2);f=c[...,0]-c[...,2]
    a=np.where((m>38)&(m<92)&(f<=1.5),1.,np.where((m<=38)&(f<=3),.45,0.));return o,a.mean(1)
BITTI=set();YAZ='--yaz' in sys.argv;O=json.load(open(K+'olculen.json',encoding='utf8'));OI={o['i']:o for o in O};SBT=[(y['p'][i],y['p'][i+1]) for y in Y.values() if y['i'] not in OI for i in range(0,len(y['p']),2)]
for s in [a for a in sys.argv[2:] if a[0]!='-']:
    no,_,kt=s.partition(':');y=Y[int(no)];kt=[float(v) for v in kt.split(',')] if kt else None;P=[(y['p'][i],y['p'][i+1]) for i in range(0,len(y['p']),2)]
    D=[];adim=6.
    for (ax,az),(bx,bz) in zip(P,P[1:]):
        L=math.hypot(bx-ax,bz-az)
        for k in range(max(1,int(L//adim))):
            t=(k+.5)/max(1,int(L//adim));x=ax+(bx-ax)*t;z=az+(bz-az)*t
            if kt and not(min(kt[0],kt[2])<=x<=max(kt[0],kt[2]) and min(kt[1],kt[3])<=z<=max(kt[1],kt[3])): continue
            D.append((x,z,(bx-ax)/L,(bz-az)/L))
    # yönü yumuşat, kesitlerde en iyi şeridi bul: içi asfalt, iki yanı değil
    S=[]
    for i,(x,z,_,_) in enumerate(D):
        a=D[max(0,i-3)];b=D[min(len(D)-1,i+3)];L=math.hypot(b[0]-a[0],b[1]-a[1]) or 1;tx,tz=(b[0]-a[0])/L,(b[1]-a[1])/L;o,p=kesit(x,z,-tz,tx,tx,tz);c=np.concatenate([[0],np.cumsum(p)]);en=(-9,0,0)
        for w in np.arange(5,9.6,.5):
            n=int(w*4);q=6
            for k in range(q,len(p)-n-q):
                ic=(c[k+n]-c[k])/n;dis=(c[k]-c[k-q]+c[k+n+q]-c[k+n])/(2*q);v=ic-.9*dis+w*.008-abs(o[k]+w/2)*.006
                if v>en[0]: en=(v,o[k]+w/2,w)
        S.append((x,z,-tz,tx,*en))
    v=np.array([q[4] for q in S]);of=np.array([q[5] for q in S]);w=np.array([q[6] for q in S]);n=len(S);iyi=v>.42
    for tur in range(2): # komşularından sapanı at
        med=np.array([np.median(of[max(0,i-5):i+6][iyi[max(0,i-5):i+6]]) if iyi[max(0,i-5):i+6].any() else np.nan for i in range(n)]);iyi&=np.abs(of-med)<1.6
    ix=np.arange(n)
    if iyi.sum()<3: print(no,'ölçülemedi',round(float(iyi.mean()),2));continue
    of=np.interp(ix,ix[iyi],of[iyi]);k=np.exp(-.5*(np.arange(-4,5)/2.)**2);k/=k.sum();of=np.convolve(np.pad(of,4,'edge'),k,'valid');Q=[(q[0]+q[2]*f,q[1]+q[3]*f) for q,f in zip(S,of)]
    # sadeleştir (Douglas-Peucker 0,35 m)
    def dp(a,b):
        if b<=a+1: return []
        (ax,az),(bx,bz)=Q[a],Q[b];L=math.hypot(bx-ax,bz-az) or 1;d=[abs((Q[i][0]-ax)*(bz-az)-(Q[i][1]-az)*(bx-ax))/L for i in range(a+1,b)];m=int(np.argmax(d))
        return [] if d[m]<.35 else dp(a,a+1+m)+[a+1+m]+dp(a+1+m,b)
    R=[0]+dp(0,n-1)+[n-1];print(no,'güven %.2f'%iyi.mean(),'genişlik %.1f'%np.median(w[iyi]),'kayma %.1f…%.1f'%(of.min(),of.max()),[round(float(q),1) for i in R for q in Q[i]])
    o=OI.get(int(no))
    if YAZ and o and not kt:
        N=[[float(q) for q in Q[i]] for i in R];E=[(o['p'][i],o['p'][i+1]) for i in range(0,len(o['p']),2)];yakin=lambda a,b,e=.12: math.hypot(a[0]-b[0],a[1]-b[1])<e
        kor=[] # kavşak köşeleri: silinmez
        for k,e in enumerate(E):
            uc=k in(0,len(E)-1);diger=[(r,i) for r in O if r is not o for i in range(0,len(r['p']),2) if yakin(e,(r['p'][i],r['p'][i+1]))];sbt=[q for q in SBT if yakin(e,q)] or [list(e) for r,_ in diger if r['i'] in BITTI][:1]
            if not diger and not sbt and not uc: continue
            en=(1e9,)
            for j in range(1,len(N)):
                (ax,az),(bx,bz)=N[j-1],N[j];dx,dz=bx-ax,bz-az;t=max(0,min(1,((e[0]-ax)*dx+(e[1]-az)*dz)/(dx*dx+dz*dz or 1)));q=(ax+dx*t,az+dz*t);u=math.hypot(q[0]-e[0],q[1]-e[1])
                if u<en[0]: en=(u,j,q)
            yeni=[float(v) for v in sbt[0]] if sbt else [round(v,2) for v in en[2]]
            if uc: # uçtaki kavşağa düz bağlan: köşeye 5 m'den yakın ara noktalar kalkar
                N=[q for q in N if q in kor or math.hypot(q[0]-yeni[0],q[1]-yeni[1])>5];N=[yeni]+N if k==0 else N+[yeni]
            else: N.insert(en[1],yeni);N=[q for q in N if q is yeni or q in kor or math.hypot(q[0]-yeni[0],q[1]-yeni[1])>3]
            kor.append(yeni)
            for r,i in diger: r['p'][i],r['p'][i+1]=yeni
        BITTI.add(int(no))
        o['p']=[round(v,2) for q in N for v in q];o['gOlc']=float(np.median(w[iyi]));o['guven']=.9
if YAZ: json.dump(O,open(K+'olculen.json','w',encoding='utf8'))
