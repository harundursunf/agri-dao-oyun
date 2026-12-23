# Elle düzeltmeyi bakılan karenin pikseliyle yazmak için. python araclar/mahalle-duzelt.py <ad> < komutlar
#   nokta yerine v924:u,v = 924 numaralı yolun o piksele en yakın köşesi
# Komutlar ciktilar/mahalle/<ad>/duzelt.json'da birikir; her koşuda araclar/mahalle-el/<ad>.mjs ve <ad>.py yeniden yazılır (o iki dosyayı elle değiştirme).
#   kare x0 z0 k            bundan sonraki u,v pikselleri bu karenindir (mahalle-yakin.py'nin karesi). 'kare 0 0 1' → dünya koordinatı
#   sil 12 1003 …           kat 12:3 45:2 …        ozel 12 {"zeminde":1}
#   e kat d|k|b u,v u,v … [| #renk] [| {"tur":"depo"}]     eklenen dam     (esil u,v: o noktayı içine alan eklenmiş dam çıkar)
#   dugum ad u,v            ortak köşe adı (iki yolda birebir aynı sayı)
#   tam no : * u,v ad … *   yol ekseni; * = ölçülen/bugünkü uç; bN / sN = N numaralı yolun ölçülen ilk / son köşesi
#   bagla no ad u,v        noktayı yolun eksenine indirir, orada ortak köşe açar
#   oynat no : u,v>u2,v2 …  yolun o piksele en yakın köşesini taşır (öbür köşeler ölçülen yerinde)
#   yoynat u,v>u2,v2 …     aynısı 'yeni' ile eklenmiş sokaklarda ('>-' köşeyi siler)
#   gen no:g …              yuzey no:toprak …      araya no : u,v …      uc no bas|son u,v
#   ek no bas|son sil g : u,v …    başka dosyada sabitlenmiş yol (g '-' ise değişmez; 6/sokak: yüzeyi de)
#   kaldir no …             gerçekte olmayan / iki kez kayıtlı yol
#   yeni sokak|toprak|servis g : u,v ad …          zemin yamac|bahce|otopark : u,v …       agac u,v …      sinir : u,v …
#   oto : u,v …             ölçülen ağaç ve bahçe yalnız bu halkalarda geçerli       duvarsiz 1  ölçülen duvar yok      duvar : u,v …  elle duvar
#   geri tam|yeni|zemin|ek|e …   (tam no / sıra no) kaydı çıkarır            goster: özet
import sys,json,os,math
KOK=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));ad=sys.argv[1];U=f'{KOK}/ciktilar/mahalle/{ad}/';D=U+'duzelt.json'
S=json.load(open(D,encoding='utf8')) if os.path.exists(D) else {}
for a,v in dict(baslik=ad,mahalle='',sinir=[],sil=[],kat={},ozel={},e=[],dugum={},tam={},gen={},yuzey={},araya={},uc={},ek=[],yeni=[],zemin=[],agac=[],kaldir=[],carsi=0,agac_esik=None,sari=None,mezarlik=None,oto=[],duvar=[],duvarsiz=0).items(): S.setdefault(a,v)
OL={}
def ol():
    if not OL and os.path.exists(U+'olculen.json'): OL.update({y['i']:y['p'] for y in json.load(open(U+'olculen.json',encoding='utf8'))})
    return OL
YL={}
def yl():
    if not YL: YL.update({y['i']:y['p'] for y in json.load(open(U+'yollar.json',encoding='utf8'))['yollar']})
    return YL
def ucu(n,son): # yolun şimdiki ucu: elle yazılmışsa o, yoksa ölçülen, yoksa bugünkü
    t=S['tam'].get(str(n)) or ol().get(n) or yl()[n]
    return t[-2:] if son else t[:2]
KA=[0,0,1]
def nk(t):
    if t[0]=='v' and ':' in t: # v924:u,v → 924 numaralı yolun o piksele en yakın köşesi (ortak köşe birebir aynı sayı olsun)
        n,q=t[1:].split(':');x,z=nk(q);P=S['tam'].get(n) or ol().get(int(n)) or yl()[int(n)];d,i=min(((P[i]-x)**2+(P[i+1]-z)**2,i) for i in range(0,len(P),2))
        if d>100: raise SystemExit(f'{t}: en yakın köşe {d**.5:.1f} m uzakta')
        return [round(P[i],2),round(P[i+1],2)]
    if ',' in t: u,v=map(float,t.split(','));return [round(KA[0]+u/KA[2],2),round(KA[1]+v/KA[2],2)]
    if t in S['dugum']: return S['dugum'][t]
    if t[0] in 'bs' and t[1:].isdigit(): return [round(q,2) for q in ucu(int(t[1:]),t[0]=='s')]
    raise SystemExit('bilinmeyen nokta '+t)
def dizi(L): return [v for t in L for v in nk(t)]
for no,satir in enumerate(sys.stdin.read().splitlines(),1):
    satir=satir.split('//')[0].strip()
    if not satir: continue
    try:
        k,_,g=satir.partition(' ')
        if k=='kare': KA=[float(q) for q in g.split()]
        elif k in ('baslik','mahalle'): S[k]=g
        elif k in ('carsi','agac_esik','sari','duvarsiz'): S[k]=float(g)
        elif k=='sil': S['sil']=sorted(set(S['sil'])|{int(q) for q in g.split()})
        elif k=='kat': S['kat'].update({q.split(':')[0]:int(q.split(':')[1]) for q in g.split()})
        elif k=='ozel': n,_,j=g.partition(' ');S['ozel'].setdefault(n,{}).update(json.loads(j))
        elif k=='e':
            P=[q.strip() for q in g.split('|')];t=P[0].split();x={};renk=None
            for q in P[1:]:
                if q.startswith('#'): renk=q
                elif q: x=json.loads(q)
            S['e'].append([int(t[0]),t[1],[round(v,1) for v in dizi(t[2:])],renk,x])
        elif k=='esil':
            x,z=nk(g)
            def ic(h):
                c=False;j=len(h)-2
                for i in range(0,len(h),2):
                    if (h[i+1]>z)!=(h[j+1]>z) and x<(h[j]-h[i])*(z-h[i+1])/(h[j+1]-h[i+1])+h[i]: c=not c
                    j=i
                return c
            n=len(S['e']);S['e']=[q for q in S['e'] if not ic(q[2])];print('esil',n-len(S['e']))
        elif k=='dugum': a,p=g.split();S['dugum'][a]=nk(p)
        elif k=='tam':
            n,_,r=g.partition(':');n=int(n);t=r.split();q=ol().get(n) or yl()[n];p=[]
            for i,c in enumerate(t): p+= [round(v,2) for v in (q[:2] if i==0 else q[-2:])] if c=='*' else nk(c)
            S['tam'][str(n)]=p
            if n not in ol(): print('UYARI: yol',n,'bu dosyada ölçülmüyor; ek kullan')
        elif k=='yoynat': # yoynat u,v>u2,v2 …  eklenmiş (yeni) sokakların o piksele en yakın köşesini taşır; 'u,v>-' köşeyi siler
            for q in g.split():
                e,y=q.split('>');x,z=nk(e);d,m,i=min(((w['p'][i]-x)**2+(w['p'][i+1]-z)**2,m,i) for m,w in enumerate(S['yeni']) for i in range(0,len(w['p']),2))
                if d>100: raise SystemExit(f'yoynat {q}: en yakın köşe {d**.5:.1f} m uzakta')
                S['yeni'][m]['p'][i:i+2]=[] if y=='-' else nk(y)
        elif k=='oynat': # oynat no : u,v>u2,v2 …  yolun o piksele en yakın köşesini taşır
            n,_,r=g.partition(':');n=int(n);e0=next((w for w in S['ek'] if w['eski']==n and w['sil']>=len(yl()[n])//2),None);P=list(S['tam'].get(str(n)) or ol().get(n) or (e0 and e0['p']) or yl()[n])
            for q in r.split():
                e,y=q.split('>');x,z=nk(e);d,i=min(((P[i]-x)**2+(P[i+1]-z)**2,i) for i in range(0,len(P),2))
                if d>100: raise SystemExit(f'oynat {n} {q}: en yakın köşe {d**.5:.1f} m uzakta')
                P[i:i+2]=nk(y)
            if n in ol() or str(n) in S['tam']: S['tam'][str(n)]=P
            else: S['ek']=[w for w in S['ek'] if w is not e0]+[{'eski':n,'uc':'bas','sil':len(yl()[n])//2,'p':P,'sabit':1}]
        elif k=='bagla': # bagla no ad u,v: noktayı yolun eksenine indirir, orada köşe açar, adını verir (yeni sokak bu ada bağlanır)
            n,a,q=g.split();n=int(n);x,z=nk(q);e=next((w for w in S['ek'] if w['eski']==n and w['sil']>=len(yl()[n])//2),None)
            P=S['tam'].get(str(n)) or ol().get(n) or (e and e['p']) or yl()[n];en=(9e9,)
            for i in range(2,len(P),2):
                ax,az,bx,bz=P[i-2:i+2];t=max(0,min(1,((x-ax)*(bx-ax)+(z-az)*(bz-az))/((bx-ax)**2+(bz-az)**2 or 1)));X,Z=ax+(bx-ax)*t,az+(bz-az)*t;en=min(en,(math.hypot(X-x,Z-z),i,X,Z))
            d,i,X,Z=en;kose=min(((P[j]-X)**2+(P[j+1]-Z)**2,j) for j in range(0,len(P),2))
            if d>8: raise SystemExit(f'bagla {n}: nokta eksene {d:.1f} m uzakta')
            if kose[0]<4: S['dugum'][a]=[round(P[kose[1]],2),round(P[kose[1]+1],2)]
            else:
                S['dugum'][a]=v=[round(X,2),round(Z,2)]
                if str(n) in S['tam']: S['tam'][str(n)]=P[:i]+v+P[i:]
                elif n in ol(): S['araya'].setdefault(str(n),[]).extend(v)
                else:
                    S['ek']=[w for w in S['ek'] if w is not e]+[{'eski':n,'uc':'bas','sil':len(yl()[n])//2,'p':[*P[:i],*v,*P[i:]],'sabit':1}]
        elif k=='gen': S['gen'].update({q.split(':')[0]:float(q.split(':')[1]) for q in g.split()})
        elif k=='yuzey': S['yuzey'].update({q.split(':')[0]:q.split(':')[1] for q in g.split()})
        elif k=='araya': n,_,r=g.partition(':');S['araya'].setdefault(n.strip(),[]).extend(dizi(r.split()))
        elif k=='uc': n,e,p=g.split();S['uc'][n]=[e,*nk(p)]
        elif k=='ek':
            b,_,r=g.partition(':');n,e,sil,gn=b.split();q={'eski':int(n),'uc':e,'sil':int(sil),'p':dizi(r.split())}
            gn,_,yz=gn.partition('/')
            if gn!='-': q['g']=float(gn)
            if yz: q['s']=yz
            q['sabit']=1;S['ek']=[z for z in S['ek'] if not (z['eski']==q['eski'] and z['uc']==q['uc'])]+[q]
        elif k=='yeni': b,_,r=g.partition(':');s,gn=b.split();S['yeni'].append({'s':s,'g':float(gn),'p':dizi(r.split())})
        elif k=='zemin': t,_,r=g.partition(':');S['zemin'].append([t.strip(),[round(v,1) for v in dizi(r.split())]])
        elif k=='agac': S['agac']+=[nk(q) for q in g.split()]
        elif k in ('oto','duvar'): S[k].append([round(v,1) for v in dizi(g.replace(':',' ').split())])
        elif k=='kaldir': S['kaldir']=sorted(set(S['kaldir'])|{int(q) for q in g.split()})
        elif k=='sinir': S['sinir']=[round(v,1) for v in dizi(g.replace(':',' ').split())]
        elif k=='geri':
            t,*r=g.split()
            for q in sorted(r,key=lambda v:-int(v)):
                if t in ('tam','gen','kat','ozel','yuzey','araya','uc'): S[t].pop(q,None)
                elif t in ('sil','kaldir'): S[t]=[v for v in S[t] if v!=int(q)]
                elif t=='ek': S['ek']=[z for z in S['ek'] if z['eski']!=int(q)]
                else: S[t].pop(int(q))
        elif k=='goster': print({a:len(v) for a,v in S.items() if isinstance(v,(list,dict)) and v},'yeni',[(i,y['p'][:2]) for i,y in enumerate(S['yeni'])])
        else: raise ValueError('komut yok')
    except SystemExit: raise
    except Exception as h: raise SystemExit(f'satır {no}: {satir} → {h!r}')
json.dump(S,open(D,'w',encoding='utf8'))
j=lambda v:json.dumps(v,ensure_ascii=False);sy=lambda v:int(v) if float(v).is_integer() else v
with open(f'{KOK}/araclar/mahalle-el/{ad}.mjs','w',encoding='utf8',newline='\n') as f:
    f.write(f"// {S['baslik']}: sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).\n")
    f.write(f"export const MAHALLE = {j(S['mahalle'])}, DOSYA = {j(ad)}, CARSI = {sy(S['carsi'])};\nexport const SINIR = {j(S['sinir'])};\nexport const ASFALT = {{}}, SON = {{}}, SIRA = {{}};\n")
    f.write(f"export const YUZEY = {j(S['yuzey'])}, UC = {j(S['uc'])}, ARAYA = {j(S['araya'])};\nexport const GENIS = {j({a:sy(v) for a,v in S['gen'].items()})};\n")
    f.write('export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı\n'+''.join(f'  {n}: {j(p)},\n' for n,p in sorted(S['tam'].items(),key=lambda q:int(q[0])))+'};\n')
    f.write('export const EK = [ // başka dosyada sabitlenmiş yollar\n'+''.join(f'  {j(q)},\n' for q in S['ek'])+'];\n')
    f.write('export const YENI = [ // haritada olmayan sokaklar\n'+''.join(f'  {j(q)},\n' for q in S['yeni'])+'];\n')
    if S['kaldir']: f.write(f"export const KALDIR = {j(S['kaldir'])}; // gerçekte olmayan ya da iki kez kayıtlı yollar\n")
    f.write('export const ZEMIN = [\n'+''.join(f'  {j(q)},\n' for q in S['zemin'])+'];\n')
    if S['sari'] is not None: f.write(f"export const SARI = {S['sari']:g}; // 0: sarımsı toprak ağaç sayılmaz\n")
    if S['agac_esik'] is not None: f.write(f"export const AGAC_ESIK = {S['agac_esik']};\n")
    if S['oto']: f.write(f"export const OTO = {j(S['oto'])}; // ölçülen ağaç ve bahçe yalnız bu halkalarda geçerli\n")
    if S['duvarsiz']: f.write('export const DUVARSIZ = true; // ölçülen duvar kullanılmaz (kaldırım kenarı duvar sanılıyor)\n')
    if S['duvar']: f.write(f"export const DUVAR = {j(S['duvar'])};\n")
    if S['mezarlik']: f.write(f"export const MEZARLIK = {j(S['mezarlik'])};\n")
    if S['agac']: f.write('export const AGAC = '+j([[*q,1,round(4+(abs(q[0]*7+q[1]*3)%30)/10,1)] for q in S['agac']])+';\n')
with open(f'{KOK}/araclar/mahalle-el/{ad}.py','w',encoding='utf8',newline='\n') as f:
    f.write(f"# {S['baslik']}: otomatik bina ölçümünün elle düzeltmeleri (uydu karelerine tek tek bakıldı). araclar/mahalle-bina-olc.py okur, araclar/mahalle-duzelt.py yazar.\n# Numaralar ciktilar/mahalle/{ad}/ms.json sırasıdır (1000+: renkten bulunan). Koordinatlar dünya (x, z); dam köşesi.\nSIL='''")
    f.write('\n'.join(' '.join(map(str,S['sil'][i:i+30])) for i in range(0,len(S['sil']),30))+"'''\n")
    f.write('KAT={'+', '.join(f'{a}: {v}' for a,v in sorted(S['kat'].items(),key=lambda q:int(q[0])))+'}\nEKLE={'+', '.join(f'{a}: {v!r}' for a,v in S['ozel'].items())+"}\nE=[]\ndef e(kat,cati,p,renk=None,**x):\n    if renk: x['catiRenk']=renk\n    E.append((kat,cati,p,x))\n")
    f.write(''.join(f"e({k},{c!r},{p}{','+repr(r) if r else ''}{',**'+repr(x) if x else ''})\n" for k,c,p,r,x in S['e']))
print('sil',len(S['sil']),'kat',len(S['kat']),'e',len(S['e']),'tam',len(S['tam']),'yeni',len(S['yeni']))
