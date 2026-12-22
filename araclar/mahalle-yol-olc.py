# Sokakların gerçek eksenini ve genişliğini uydudan ölçer. python araclar/mahalle-yol-olc.py <moz.npy> <x0> <z0> <s> <yollar.json> <çıktı.json> <ayar.json>
import sys,json,math
import numpy as np
moz=np.load(sys.argv[1]).astype(np.float32);X0,Z0,PS=map(float,sys.argv[2:5]);J=json.load(open(sys.argv[5],encoding='utf8'));cik=sys.argv[6];AY=json.load(open(sys.argv[7])) if len(sys.argv)>7 else {}
ASF=set(AY.get('asfalt',[]));SIN={int(k):v for k,v in AY.get('sinir',{}).items()}
H,W,_=moz.shape
def orn(x,z):
    fx=(x-X0)*PS-.5;fz=(z-Z0)*PS-.5;i=np.clip(np.floor(fx).astype(int),0,W-2);j=np.clip(np.floor(fz).astype(int),0,H-2);tx=np.clip(fx-i,0,1)[...,None];tz=np.clip(fz-j,0,1)[...,None]
    return (moz[j,i]*(1-tx)+moz[j,i+1]*tx)*(1-tz)+(moz[j+1,i]*(1-tx)+moz[j+1,i+1]*tx)*tz
def icerde(x,z,m=14): return X0+m<x<X0+W/PS-m and Z0+m<z<Z0+H/PS-m
sec=[r for r in J['yollar'] if not r['ek'] and not r['ty'] and (not r['sabit'] or r['i'] in AY.get('serbest',[])) and r['ad']!='Ağrı Cd.' and r['s']!='ana' and (r['ic']>0.02)]
# ortak köşeler: başka bir yolla paylaşılan nokta düğümdür
dug={}
def anah(x,z): return (round(x*2),round(z*2))
for r in J['yollar']:
    for k in range(0,len(r['p']),2): dug.setdefault(anah(r['p'][k],r['p'][k+1]),set()).add(r['i'])
secI={r['i'] for r in sec}
def yakinDugum(x,z):
    a,b=anah(x,z);s=set()
    for i in (-1,0,1):
        for j in (-1,0,1): s|=dug.get((a+i,b+j),set())
    return s
def yumus(a,n,ax=0): # kutu süzgeç (kenarda kısalır)
    a=np.moveaxis(a,ax,0);c=np.cumsum(np.concatenate([np.zeros_like(a[:1]),a]),0);N=a.shape[0];i0=np.clip(np.arange(N)-n,0,N);i1=np.clip(np.arange(N)+n+1,0,N)
    return np.moveaxis((c[i1]-c[i0])/(i1-i0).reshape(-1,*([1]*(a.ndim-1))),0,ax)
OF=np.arange(-11,11.01,.25);sonuc={};bilgi=[]
for r in sec:
    p=np.array(r['p'],float).reshape(-1,2);ks=[0.];P=[p[0]];D=[yakinDugum(*p[0])-{r['i']}]
    for a,b,k in zip(p[:-1],p[1:],range(1,len(p))):
        L=np.hypot(*(b-a))
        if L<.05: continue
        n=max(1,int(round(L/3)))
        for t in range(1,n+1): P.append(a+(b-a)*t/n);D.append((yakinDugum(*b)-{r['i']}) if t==n else set())
    P=np.array(P);n=len(P);s=np.concatenate([[0],np.cumsum(np.hypot(*(P[1:]-P[:-1]).T))])
    T=np.zeros_like(P);w=3
    for i in range(n): d=P[min(n-1,i+w)]-P[max(0,i-w)];T[i]=d/(np.hypot(*d) or 1)
    N=np.stack([-T[:,1],T[:,0]],1)
    ic=np.array([icerde(*q) for q in P])
    # 1 m aralıklı şerit
    sm=np.arange(0,s[-1]+.01,1.);px=np.interp(sm,s,P[:,0]);pz=np.interp(sm,s,P[:,1]);nx=np.interp(sm,s,N[:,0]);nz=np.interp(sm,s,N[:,1])
    C=orn(px[:,None]+nx[:,None]*OF,pz[:,None]+nz[:,None]*OF);Lu=C@np.array([.3,.59,.11],np.float32)
    m=yumus(Lu,8);sd=np.sqrt(np.maximum(0,yumus(Lu*Lu,8)-m*m));R,G,B=C[...,0],C[...,1],C[...,2]
    yes=yumus((G>R*1.02).astype(np.float32),8);kir=yumus((R>G*1.35).astype(np.float32),8);kar=yumus((Lu<62).astype(np.float32),8)
    q=np.exp(-sd/15)*(1-yes)*(1-kir)*(1-.8*kar)
    if r['i'] in ASF: # koyu gri asfalt: renksiz ve toprak yoldan koyu
        asf=np.exp(-np.maximum(0,(R-B)-14)/8)*np.exp(-np.maximum(0,Lu-132)/14)*(Lu>60);q=.25*q+yumus(asf.astype(np.float32),6)*np.exp(-sd/40)
    gen=8*.85 if r['i'] in ASF else max(3.,min(7,r['g']))*.85;h=int(round(gen/2/.25));I=yumus(q,h,1)-.35*np.maximum(np.roll(q,h+5,1),0)*0
    kenar=yumus(q,h,1);dis=(np.roll(q,h+4,1)+np.roll(q,-h-4,1))/2;I=kenar-.45*dis
    I[:,:h]=-1;I[:,-h:]=-1;I-=.0035*OF**2/4
    # yol boyunca en iyi kayma (dinamik programlama), 3 m adım
    A=np.array([I[max(0,int(v)-1):int(v)+2].mean(0) for v in s]);A[~ic]=-OF**2*.2
    K=len(OF);M=A[0].copy();yol=np.zeros((n,K),int);ce=(np.arange(K)[:,None]-np.arange(K)[None])**2*.012
    for i in range(1,n): t=M[None]-ce;yol[i]=t.argmax(1);M=t.max(1)+A[i]
    k=[int(M.argmax())]
    for i in range(n-1,0,-1): k.append(yol[i][k[-1]])
    o=OF[np.array(k[::-1])]
    if r['i'] in SIN: o=np.clip(o,*SIN[r['i']]);
    o=yumus(yumus(o,2),2);guven=np.array([kenar[min(len(sm)-1,int(v)),int(np.clip(round((c+11)/.25),0,K-1))] for v,c in zip(s,o)])
    # genişlik: eksenden dışarı, kalite yarıya düşene kadar
    # Ortalama: seçilen eksen yolun bir kenarına yaslanabiliyor (duvar dibi gölgesi, düz toprak). İki kenar kısa pencerede (±4 m) bulunur, eksen ortaya çekilir.
    ql=np.exp(-np.sqrt(np.maximum(0,yumus(Lu*Lu,4)-yumus(Lu,4)**2))/15)*(1-yumus((G>R*1.02).astype(np.float32),4))*(1-yumus((R>G*1.35).astype(np.float32),4))*(1-.9*yumus((Lu<62).astype(np.float32),4));ql=yumus(ql,1,1)
    def kenarlar(o):
        ge=[];mk=[]
        for v,c in zip(s,o):
            qq=ql[min(len(sm)-1,int(v))];j=int(np.clip(round((c+11)/.25),0,K-1));es=.6*np.sort(qq[max(0,j-6):j+7])[-5:].mean();a=j
            while a>0 and (qq[a]>es or abs(a-j)<3):a-=1
            b=j
            while b<K-1 and (qq[b]>es or abs(b-j)<3):b+=1
            ge.append((b-a)*.25);mk.append((a+b)/2*.25-11-c)
        return np.array(ge),np.array(mk)
    if AY.get('ortalama',1) and n>4:
        for _ in range(2):
            ge,mk=kenarlar(o);iyi=(ge>3)&(ge<10.5)
            if iyi.sum()<.4*n: break
            e=np.where(iyi)[0];mk=np.interp(np.arange(n),e,np.clip(mk[e],-2.5,2.5));w=5
            mk=np.array([np.median(mk[max(0,i-w):i+w+1]) for i in range(n)]);yeni=o+yumus(mk,2)
            if r['i'] in SIN: yeni=np.clip(yeni,*SIN[r['i']])
            o=yeni
    ge,_=kenarlar(o)
    sonuc[r['i']]=dict(P=P,N=N,o=o,D=D,ic=ic,g=float(np.median(ge)),guven=float(np.median(guven)),r=r)
    bilgi.append((r['i'],r['s'],round(s[-1]),round(float(np.median(o)),1),round(float(o.min()),1),round(float(o.max()),1),round(float(np.median(ge)),1),round(float(np.median(guven)),2)))
# düğümler: içinden geçen çizgilerin ortak noktası
yer={}
for i,v in sonuc.items():
    for a,(P,D) in enumerate(zip(v['P'],v['D'])):
        if D: yer.setdefault(anah(*P),[]).append((i,a))
kume=[];
for k,L in yer.items():
    for q in kume:
        if abs(q[0][0]-k[0])<=1 and abs(q[0][1]-k[1])<=1: q[1].extend(L);break
    else: kume.append([k,list(L)])
yeniYer={}
for k,L in kume:
    P0=sonuc[L[0][0]]['P'][L[0][1]];dis=set().union(*[sonuc[i]['D'][a] for i,a in L])-set(sonuc)
    if dis: X=P0 # değişmeyen bir yola bağlı: yerinde kalır
    else:
        A=np.eye(2)*.08;c=np.zeros(2);ort=np.mean([sonuc[i]['P'][a]+sonuc[i]['N'][a]*sonuc[i]['o'][a] for i,a in L],0);c+=.08*ort
        for i,a in L: v=sonuc[i];nn=v['N'][a];A+=np.outer(nn,nn);c+=nn*(nn@(v['P'][a]+nn*v['o'][a]))
        X=np.linalg.solve(A,c)
        if np.hypot(*(X-P0))>9: X=P0+(X-P0)*9/np.hypot(*(X-P0))
    for i,a in L: yeniYer[(i,a)]=X
def dp(P,e,tut):
    n=len(P);kal=np.zeros(n,bool);kal[[0,-1]]=1
    for t in tut:kal[t]=1
    ix=[i for i in range(n) if kal[i]];st=list(zip(ix[:-1],ix[1:]))
    while st:
        a,b=st.pop()
        if b-a<2: continue
        d=P[b]-P[a];L=np.hypot(*d) or 1;u=np.abs((P[a+1:b,0]-P[a,0])*d[1]-(P[a+1:b,1]-P[a,1])*d[0])/L;j=int(u.argmax())
        if u[j]>e: kal[a+1+j]=1;st+=[(a,a+1+j),(a+1+j,b)]
    return [i for i in range(n) if kal[i]]
out=[]
for i,v in sonuc.items():
    n=len(v['P']);Q=v['P']+v['N']*v['o'][:,None];Q[~v['ic']]=v['P'][~v['ic']];tut=[]
    # mozaik dışına çıkarken kayma 30 m'de söner (DP zaten 0'a iter); düğüme yaklaşırken 4 örnekte kavşak noktasına uy
    for a in range(n):
        if (i,a) in yeniYer:
            X=yeniYer[(i,a)];fark=X-Q[a];tut.append(a)
            for d in range(-4,5):
                if 0<=a+d<n and (i,a+d) not in yeniYer: Q[a+d]=Q[a+d]+fark*(1-abs(d)/5)
    for a in tut: Q[a]=yeniYer[(i,a)]
    I=dp(Q,.3,tut);out.append(dict(i=i,s=v['r']['s'],g=v['r']['g'],gOlc=v['g'],guven=v['guven'],eski=v['r']['eski'],n0=len(v['r']['p'])//2,p=[round(float(t),2) for q in Q[I] for t in q]))
json.dump(out,open(cik,'w'))
print('yol türü  uzunluk  kayma(ortanca,en az,en çok)  genişlik  güven')
for b in bilgi: print(*b)
