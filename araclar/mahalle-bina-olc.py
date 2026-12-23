# Uydu mozaiğinden bina ölçümü: hazır tabanların dam rengi, dam biçimi, kat sayısı (kuzeye düşen gölgeden) ve hazır listede olmayan renkli damlar.
# python araclar/mahalle-bina-olc.py <klasör> [araclar/mahalle-el/<ad>.py]   (klasör: ciktilar/mahalle/<ad>; moz.npy, kutu.json, ms.json okunur; bina.json ham ölçüm, bina-son.json düzeltilmiş)
# Görüntü yalnız ölçmek içindir; oyuna konmaz, commit edilmez.
import sys,json,math,os
import numpy as np
from PIL import Image,ImageDraw
K=sys.argv[1].rstrip('/')+'/';M=np.load(K+'moz.npy',mmap_mode='r');X0,Z0,X1,Z1,PS=json.load(open(K+'kutu.json'));J=json.load(open(K+'ms.json',encoding='utf8'))
H,W,_=M.shape;GN=(-math.sin(math.radians(8)),-math.cos(math.radians(8)));GK=1.42*3
F=np.asarray(M).astype(np.int16);R,G,B=F[...,0],F[...,1],F[...,2];LU=(.3*R+.59*G+.11*B).astype(np.float32)
def maske(p,pay=0,kes=40):
    q=np.array(p,float).reshape(-1,2);a=q.min(0)-kes;b=q.max(0)+kes;i0=max(0,int((a[0]-X0)*PS));j0=max(0,int((a[1]-Z0)*PS));i1=min(W,int((b[0]-X0)*PS));j1=min(H,int((b[1]-Z0)*PS))
    if i1-i0<4 or j1-j0<4: return None
    c=q.mean(0);im=Image.new('L',(i1-i0,j1-j0));ImageDraw.Draw(im).polygon([((x-X0)*PS-i0,(z-Z0)*PS-j0) for x,z in (c+(q-c)*(1-pay))],fill=1)
    return np.asarray(im).astype(bool),i0,j0,i1,j1
def alan(p): return abs(sum(p[i]*p[(i+3)%len(p)]-p[(i+2)%len(p)]*p[i+1] for i in range(0,len(p),2)))/2
def sinif(r,g,b):
    l=.3*r+.59*g+.11*b
    if r-g>28 and r>g*1.22 and r-b>20: return 'kirmizi' if r-g>34 or r>g*1.32 else 'kiremit'
    if b-r>12: return 'mavi'
    if g-r>5 and b-r>-6: return 'yesil'
    if r-g<9 and abs(r-b)<16: return 'beyaz' if l>168 else 'gri' if l>85 else 'koyu'
    return 'acik' if l>150 else 'toprak'
def olc(p):
    m=maske(p,.18)
    if m is None or not m[0].any(): return None
    k,i0,j0,i1,j1=m;C=F[j0:j1,i0:i1][k].astype(float);L=LU[j0:j1,i0:i1];l=L[k];es=np.percentile(l,45);us=np.percentile(l,92);se=(l>=es)&(l<=us);r,g,b=np.median(C[se],0)
    yes=float(((C[:,1]>C[:,0]*1.03)&(C[:,2]<C[:,1]*.92)).mean());kar=float((l<58).mean())
    # dam yüzleri: merkezden dört yana bakan üçgenler; kuzey-güney ve doğu-batı parlaklık farkı
    q=np.array(p,float).reshape(-1,2);
    if len(q)==4:
        c=q.mean(0);yz=[]
        for t in range(4):
            a,d=q[t],q[(t+1)%4];mm=maske([*(c+(a-c)*.85),*(c+(d-c)*.85),*(c+((a+d)/2-c)*.18)],0,6)
            if mm is None or mm[0].sum()<6: yz.append(None);continue
            kk,a0,b0,a1,b1=mm;yz.append(float(np.median(LU[b0:b1,a0:a1][kk])))
        fark=(max((v for v in yz if v),default=0)-min((v for v in yz if v),default=0)) if sum(v is not None for v in yz)>1 else 0
    else: yz=[];fark=float(np.percentile(l,85)-np.percentile(l,20))
    # gölge koşusu: taban kenarının kuzey yüzünden kuzeye doğru karanlık kaldığı uzunluk
    tam=maske(p,0)[0];ks=[]
    sut=np.where(tam.any(0))[0]
    if len(sut)>6:
        for s in np.linspace(sut[0]+.18*(sut[-1]-sut[0]),sut[-1]-.18*(sut[-1]-sut[0]),9).astype(int):
            j=int(np.argmax(tam[:,s]));kos=0;bos=0;t=0.;bas=None
            while t<34:
                y=int(round(j-1+GN[1]*t*PS));x=int(round(s+GN[0]*t*PS))
                if y<0 or x<0: break
                if L[y,x]<66: kos=t;bas=t if bas is None else bas;bos=0
                else:
                    bos+=1
                    if (bas is None and t>2.2) or (bas is not None and bos>4): break
                t+=1/PS
            ks.append(kos)
    g_=float(np.percentile(ks,60)) if ks else 0
    return dict(r=[int(r),int(g),int(b)],s=sinif(r,g,b),yes=round(yes,2),kar=round(kar,2),fark=round(fark),golge=round(g_,1),yz=[None if v is None else round(v) for v in yz],sap=round(float(l.std())))
# ---- hazır listede olmayan renkli damlar: renk maskesi, bitişik öbek, en küçük dikdörtgen ----
def obek(m): # koşu tabanlı bağlı bileşen (8 komşu)
    ata=[]
    def kok(a):
        while ata[a]!=a: ata[a]=ata[ata[a]];a=ata[a]
        return a
    onc=[];hepsi=[]
    for y in range(m.shape[0]):
        d=np.diff(np.concatenate([[0],m[y].view(np.int8),[0]]));A=np.where(d==1)[0];Z=np.where(d==-1)[0];sim=[];o=0
        for a,z in zip(A.tolist(),Z.tolist()):
            n=len(ata);ata.append(n)
            for (a2,z2,n2) in onc:
                if a2<=z and z2>=a:
                    u,v=kok(n),kok(n2)
                    if u!=v: ata[max(u,v)]=min(u,v)
            sim.append((a,z,n));hepsi.append((y,a,z,n))
        onc=sim
    g={}
    for y,a,z,n in hepsi: g.setdefault(kok(n),[]).append((y,a,z))
    return g.values()
def dikdortgen(P):
    en=None
    for d in range(0,90,2):
        c,s=math.cos(math.radians(d)),math.sin(math.radians(d));u=P[:,0]*c+P[:,1]*s;v=-P[:,0]*s+P[:,1]*c;a0,a1=np.percentile(u,[1,99]);b0,b1=np.percentile(v,[1,99]);A=(a1-a0)*(b1-b0)
        if en is None or A<en[0]: en=(A,[(a*c-b*s,a*s+b*c) for a,b in ((a0,b0),(a1,b0),(a1,b1),(a0,b1))],a1-a0,b1-b0)
    return en
def icMi(x,z,h):
    c=False;j=len(h)-2
    for i in range(0,len(h),2):
        if (h[i+1]>z)!=(h[j+1]>z) and x<(h[j]-h[i])*(z-h[i+1])/(h[j+1]-h[i+1])+h[i]: c=not c
        j=i
    return c
if __name__=='__main__':
    from collections import Counter
    HB=K+'bina.json';taze=os.path.exists(HB) and os.path.getmtime(HB)>max(os.path.getmtime(K+q) for q in ('moz.npy','ms.json')) and '--yeniden' not in sys.argv
    if taze: _h=json.load(open(HB))['binalar'];son=[b for b in _h if b['no']<1000];ek=[b for b in _h if b['no']>=1000] # ham ölçüm bir kez yapılır
    else:
        son=[]
        for n,b in enumerate(J['binalar']):
            o=olc(b['p'])
            if o is None: continue
            son.append(dict(no=n,id=b['id'],p=b['p'],a=round(alan(b['p'])),**o))
        ort=Image.new('L',(W//2,H//2));d=ImageDraw.Draw(ort)
        for b in J['binalar']:
            q=np.array(b['p']).reshape(-1,2);c=q.mean(0);d.polygon([((x-X0)*PS/2,(z-Z0)*PS/2) for x,z in c+(q-c)*1.12],fill=1)
        for h in J['alan']: d.polygon([((h[i]-X0)*PS/2,(h[i+1]-Z0)*PS/2) for i in range(0,len(h),2)],fill=1)
        sn=Image.new('L',(W//2,H//2));ImageDraw.Draw(sn).polygon([((J['sinir'][i]-X0)*PS/2,(J['sinir'][i+1]-Z0)*PS/2) for i in range(0,len(J['sinir']),2)],fill=1)
        f=(F[0:H//2*2:2,0:W//2*2:2]+F[1:H//2*2:2,0:W//2*2:2]+F[0:H//2*2:2,1:W//2*2:2]+F[1:H//2*2:2,1:W//2*2:2])/4;r,g,b=f[...,0],f[...,1],f[...,2];l=.3*r+.59*g+.11*b
        bos=(np.asarray(sn)>0)&(np.asarray(ort)==0)
        RM={'kirmizi':(r-g>32)&(r>g*1.3)&(r-b>26)&(r>95),'mavi':(b-r>14)&(l>70),'yesil':(g-r>8)&(b-r>-4)&(l>78),'beyaz':(l>196)&(abs(r-b)<34)}
        ek=[]
        for ad,m in RM.items():
            m=m&bos
            for o in obek(m):
                n=sum(z-a for _,a,z in o)
                if n<56: continue   # 14 m²
                P=np.concatenate([np.stack([np.arange(a,z)+.5,np.full(z-a,y+.5)],1) for y,a,z in o])/(PS/2)+[X0,Z0];A,q,e1,e2=dikdortgen(P)
                if min(e1,e2)<2.6 or n/4/A<.55 or max(e1,e2)/min(e1,e2)>7: continue
                p=[round(float(v),1) for t in q for v in t];o2=olc(p)
                if o2: ek.append(dict(no=1000+len(ek),id='ek',p=p,a=round(alan(p)),bul=ad,**o2))
        json.dump(dict(sinir=J['sinir'],alan=J['alan'],binalar=son+ek),open(K+'bina.json','w'));print(len(son),'taban',len(ek),'renkten bulunan')
    if len(sys.argv)<3: sys.exit()
    # ---- elle düzeltme: silinen, kat, eklenen; sonra kural tabanlı kat / dam biçimi / tür ----
    E={};exec(open(sys.argv[2],encoding='utf8').read(),E);sil={int(q) for q in E['SIL'].split()};hepsi=[b for b in son+ek if b['no'] not in sil]
    def kesis(p,q):
        a=np.array(p).reshape(-1,2);c=np.array(q).reshape(-1,2)
        if (a.min(0)>c.max(0)).any() or (c.min(0)>a.max(0)).any(): return 0
        lo=a.min(0);gx,gz=np.meshgrid(np.linspace(lo[0],a.max(0)[0],14),np.linspace(lo[1],a.max(0)[1],14));P=[(x,z) for x,z in zip(gx.ravel(),gz.ravel()) if icMi(x,z,p)];return sum(icMi(x,z,q) for x,z in P)/max(1,len(P))
    for k,(kat,cati,p,x) in enumerate(E['E']): hepsi.append(dict(no=2000+k,id='el',p=p,a=round(alan(p)),kat=kat,cati=cati,ek=x,**olc(p)))
    at=set()
    for b in hepsi:
        if 1000<=b['no']<2000 and b['no'] not in at:
            for c in hepsi:
                if c is not b and c['no'] not in at and kesis(b['p'],c['p'])>.3: at.add(b['no']);break
        if b['no']<1000 and any(c['no']>=2000 and kesis(b['p'],c['p'])>.3 for c in hepsi): at.add(b['no']);print('eklenenin altında kalan taban atıldı',b['no'])
        if b['no']<2000 and b['a']<13: at.add(b['no'])
    hepsi=[b for b in hepsi if b['no'] not in at]
    for b in hepsi:
        q=np.array(b['p'],float).reshape(-1,2);L=np.hypot(*(np.roll(q,-1,0)-q).T);A=b['a'];uz=(max(L)/max(1e-6,min(L))) if len(q)==4 else 1;dar=min(L) if len(q)==4 else 9;dz=b['s'] in ('acik','toprak')
        if 'cati' not in b: b['cati']='duz' if dz or A<34 or (b['fark']<(14 if b['s'] in ('kirmizi','kiremit') else 22) and not (b['s']=='kirmizi' and A>95)) else 'besik' if uz>2.6 else 'kirma'
        else: b['cati']={'d':'duz','k':'kirma','b':'besik'}[b['cati']]
        if 'kat' not in b:
            v=max(1,round(b['golge']/4.26+.12)); b['kat']=E['KAT'].get(b['no']) or (1 if A<48 else min(v,(2 if b['golge']>=7 else 1) if dz and A<105 else 2 if A<115 else 3 if A<230 else 4))
        b.setdefault('ek',{});b['ek'].update(E.get('EKLE',{}).get(b['no'],{})) # EKLE: hazır tabana elle özellik (ör. zeminde: taban dam değil duvar dibi)
        if b['kat']==1 and (A<30 or dar<4.2) and not b['ek']: b['ek']={'tur':'depo'}
        elif b['kat']==1 and dz and .3*b['r'][0]+.59*b['r'][1]+.11*b['r'][2]<158: b['ek']={'kerpic':1}
    json.dump(dict(sinir=J['sinir'],alan=J['alan'],binalar=hepsi),open(K+'bina-son.json','w'));print(len(hepsi),'bina; kat',sorted(Counter(b['kat'] for b in hepsi).items()),Counter(b['cati'] for b in hepsi),'depo',sum(b['ek'].get('tur')=='depo' for b in hepsi),'kerpiç',sum('kerpic' in b['ek'] for b in hepsi),'çakışıp atılan',len(at))
