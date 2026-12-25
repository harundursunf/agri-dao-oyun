# araclar/ilce-kanca.py'nin Patnos kopyası (araclar/patnos-kipi.mjs kullanır). Farkları:
#   kat: gölge boyu + iki uydu arasındaki dam kaymasından çıkan yükseklik (ms.json h); kerpiç kuralı elle verilen özelliği silmez (kanal #258);
#   yeniden yapılmış binada (ms.json d=2) renkten bulunan yeni dam eskisinin yerine geçer; ağaç ve bahçe yaz mozaiğinden (moz-yaz.npy) ölçülür
import sys,os,builtins,runpy,subprocess
ILCE=os.environ['ILCE'];KOK=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));BU=os.path.abspath(__file__)
Y=lambda *a:os.path.normcase(os.path.join(KOK,*a))+os.sep
D=[(Y('ornek','veri'),Y('ornek','veri',ILCE),()),(Y('araclar','mahalle-el'),Y('araclar','ilce',ILCE),()),(Y('ciktilar','mahalle'),Y('ciktilar','mahalle',ILCE),('karo',))]
def cevir(f):
    if not isinstance(f,(str,os.PathLike)): return f
    s=os.path.abspath(os.fspath(f));n=os.path.normcase(s)+os.sep
    for a,b,haric in D:
        if n.startswith(a): return f if n.startswith(b) or n[len(a):].split(os.sep)[0] in haric else b+s[len(a):]
    return f
_open=builtins.open
def sar(modul,ad):
    eski=getattr(modul,ad);setattr(modul,ad,lambda f,*a,**k:eski(cevir(f),*a,**k))
sar(builtins,'open');sar(os,'makedirs');sar(os,'listdir');[sar(os.path,q) for q in ('exists','isfile','getmtime')]
_run=subprocess.run
def run(a,*b,**k): # alt betik de aynı ilçede
    a=list(a);i=next((i for i,q in enumerate(a) if str(q).endswith('.py')),None)
    if i is not None and a[0]==sys.executable: a.insert(i,BU)
    return _run(a,*b,**k)
subprocess.run=run
sys.argv=sys.argv[1:];sys.path[0]=os.path.dirname(os.path.abspath(sys.argv[0]))
if os.path.basename(sys.argv[0])=='mahalle-bina-olc.py': # kat = kuzeydeki koyu boy / (3 m × golge); golge ilçenin uydu görüntüsünden (araclar/ilce/<ilçe>.mjs)
    s=_open(sys.argv[0],encoding='utf8').read();g=f"{3*float(os.environ['ILCE_GOLGE']):.2f}"
    # kırmızı saçla yenilenmiş ev: maskesiz kırmızı leke tek bir hazır tabana denk geliyor ama şekli tutmuyorsa çizgi lekeden alınır. Beyaz leke gölge düşürmüyorsa beton avludur, atılır
    YENILE='''def _kes(p,q):
            a=np.array(p).reshape(-1,2);c=np.array(q).reshape(-1,2);lo=np.maximum(a.min(0),c.min(0));hi=np.minimum(a.max(0),c.max(0))
            if (hi<=lo).any(): return 0.
            gx,gz=np.meshgrid(np.linspace(lo[0],hi[0],22)[:-1]+(hi[0]-lo[0])/42,np.linspace(lo[1],hi[1],22)[:-1]+(hi[1]-lo[1])/42);return float(np.mean([icMi(x,z,p) and icMi(x,z,q) for x,z in zip(gx.ravel(),gz.ravel())])*np.prod(hi-lo))
        _n=0
        for o in obek(RM['kirmizi']&(np.asarray(sn)>0)):
            n=sum(z-a for _,a,z in o)
            if n<180 or n>4000: continue
            P=np.concatenate([np.stack([np.arange(a,z)+.5,np.full(z-a,y+.5)],1) for y,a,z in o])/(PS/2)+[X0,Z0];A,q,e1,e2=dikdortgen(P)
            if min(e1,e2)<5 or n/4/A<.72: continue
            p=[round(float(v),1) for t in q for v in t];ort2=[(b,_kes(p,b['p'])) for b in son];ort2=[(b,v) for b,v in ort2 if v>.12*min(A,b['a'])]
            if len(ort2)!=1: continue
            b,v=ort2[0];u=v/(A+b['a']-v)
            if u>.82 or v<.3*b['a']: continue
            o2=olc(p)
            if o2 and o2['s'] in ('kirmizi','kiremit'): b.update(p=p,a=round(alan(p)),d=3,h=None,**o2);_n+=1
        ek=[b for b in ek if not (b['bul']=='beyaz' and b['golge']<1.2) and not any(c.get('d')==3 and _kes(b['p'],c['p'])>.3*b['a'] for c in son)]
        for i,b in enumerate(ek): b['no']=1000+i
        print('yenilenmiş kırmızı çatı',_n)
        '''
    for a,b in (("v=max(1,round(b['golge']/4.26+.12))",f"ks=b['golge']/{g};kp=(b['h']-.8)/3 if b.get('h') else ks;v=max(1,round((min(ks,kp+.6) if ks>=kp else .5*(ks+kp))+.12))"),
        ("(1 if A<48 else min(v,(2 if b['golge']>=7 else 1) if dz and A<105 else 2 if A<115 else 3 if A<230 else 4))","(1 if A<60 else (1 if dz or v>2 else v) if A<130 else (v if v<3 else 3 if v==3 and A>170 else 2) if A<230 else min(v,4) if A<330 else min(v,6))"),
        ("b['no']<2000 and b['a']<13","b['a']<(40 if 1000<=b['no']<2000 else 13 if b['no']<1000 else 0)"), # küçük renk öbeği çoğunlukla araba
        # kuzey cephe ve gölge kenarı 66'dan açık olabiliyor (75-100): loş ve renksiz (ne yeşil çim ne kahve toprak) pikseller de koyu sayılır
        ("if L[y,x]<66:","if KO[y+j0,x+i0]:"),("def maske(p,","KO=(LU<66)|((LU<104)&(B>=.8*R)&(G<=1.07*np.maximum(R,B)))\ndef maske(p,"),
        ("A=(a1-a0)*(b1-b0)","a0+=.45*UC;a1-=.45*UC;b0+=.45*UC;b1-=.45*UC;A=(a1-a0)*(b1-b0)"),("def dikdortgen(P):","UC=1\ndef dikdortgen(P):"), # damın bulanık kenarı lekeyi yarım metre büyütüyor
        ("json.dump(dict(sinir=J['sinir'],alan=J['alan'],binalar=son+ek),open(K+'bina.json','w'))",YENILE+"json.dump(dict(sinir=J['sinir'],alan=J['alan'],binalar=son+ek),open(K+'bina.json','w'))"),
        ("b['ek']={'kerpic':1}","b['ek']['kerpic']=1"),("son.append(dict(no=n,id=b['id'],","son.append(dict(no=n,id=b['id'],h=b.get('h'),d=b.get('d'),"),
        ("for b in J['binalar']:\n            q=np.array(b['p']).reshape(-1,2);c=q.mean(0);d.polygon","for b in J['binalar']:\n            if b.get('d')==2: continue\n            q=np.array(b['p']).reshape(-1,2);c=q.mean(0);d.polygon"),
        ("kesis(b['p'],c['p'])>.3: at.add(b['no']);break","(kesis(b['p'],c['p'])>.3 or kesis(c['p'],b['p'])>.45):\n                    if c.get('d')==2 and b['a']>=40: at.add(c['no']);continue\n                    at.add(b['no']);break")):
        if a not in s: raise SystemExit('mahalle-bina-olc.py değişmiş, bulunamadı: '+a)
        s=s.replace(a,b)
    exec(compile(s,sys.argv[0],'exec'),{'__name__':'__main__','__file__':os.path.abspath(sys.argv[0])})
elif os.path.basename(sys.argv[0])=='mahalle-yesil-olc.py':
    s=_open(sys.argv[0],encoding='utf8').read();a="K+'moz.npy'";assert a in s
    exec(compile(s.replace(a,"K+'moz-yaz.npy'"),sys.argv[0],'exec'),{'__name__':'__main__','__file__':os.path.abspath(sys.argv[0])})
else: runpy.run_path(sys.argv[0],run_name='__main__')
