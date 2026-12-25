// Taşlıçay nehir yatağının verisini uydudan üretir: ornek/veri/taslicay/nehir.json (çizen: ornek/taslicay-nehir.js).
//   Önce karolar: node araclar/ilce-uydu.mjs taslicay 18 -420 650 2420 1510 ; node araclar/ilce-uydu.mjs taslicay 18 -1300 -1200 -300 900
//   Sonra:        node araclar/taslicay-nehir-veri.mjs [çıktı.json]   (python + numpy + pillow; ~1 dk)
// Elle okunanlar (uydu kırpıntılarından): yatak sınırı, yan kolların kaba çizgisi, kıyı yarlarının yeri, ağaç aranan alanlar. Ölçülenler: ana kolun ekseni ve eni,
//   yan kolların ince yeri, çakıl/ot/gölcük sınıfları (renk eşiği), ağaç taçları. Yarların yüksekliği ve ağaç boyları tahmin.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import './ilce-uc.mjs';
const KOK = path.join(import.meta.dirname, '..'), V = path.join(KOK, 'ornek/veri/taslicay'), oku = (f) => JSON.parse(fs.readFileSync(path.join(V, f), 'utf8')), CIKTI = path.resolve(process.argv[2] ?? path.join(V, 'nehir.json')), G = fs.mkdtempSync(path.join(os.tmpdir(), 'nehir-'));
const PY = String.raw`import sys, json, math, base64
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
# ---- küçük yardımcılar (scipy yok) ----
def med3(a): return np.asarray(Image.fromarray(a).filter(ImageFilter.MedianFilter(3)))
def kutu(a,n): # kenarı yineleyen kutu ortalaması, n tek
    r=n//2; b=np.pad(a.astype(np.float64),((r+1,r),(r+1,r)),mode='edge').cumsum(0).cumsum(1); return ((b[n:,n:]-b[:-n,n:]-b[n:,:-n]+b[:-n,:-n])/(n*n)).astype(np.float32)
def gauss1(a,s):
    r=int(4*s+.5); k=np.exp(-np.arange(-r,r+1)**2/(2*s*s)); k/=k.sum(); a=np.asarray(a,float)
    f=lambda v: np.convolve(np.pad(v,r,mode='edge'),k,'valid'); return f(a) if a.ndim==1 else np.stack([f(a[:,i]) for i in range(a.shape[1])],1)
def med1(a,n): r=n//2; b=np.pad(a,r,mode='edge'); return np.median(np.lib.stride_tricks.sliding_window_view(b,n),-1)
def genis(m,r): # 2B kare genişletme
    b=np.pad(m.astype(np.int32),((r+1,r),(r+1,r))).cumsum(0).cumsum(1); n=2*r+1; return (b[n:,n:]-b[:-n,n:]-b[n:,:-n]+b[:-n,:-n])>0
def asin(m,r): return ~genis(~m,r)
def etiket(m): # 4 komşu birleşik parçalar (çalışma uzunluğu + birleştir-bul)
    H,W=m.shape; par=[0]; 
    def bul(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    L=np.zeros((H,W),np.int32); onceki=[]
    for y in range(H):
        v=np.r_[0,m[y].astype(np.int8),0]; d=np.diff(v); A=np.where(d==1)[0]; B=np.where(d==-1)[0]; yeni=[]; k=0
        for a,b in zip(A,B):
            t=0
            for (pa,pb,pt) in onceki[max(0,k-1):]:
                if pa>=b: break
                if pb>a:
                    r=bul(pt)
                    if not t: t=r
                    elif r!=t: r2=bul(t); par[max(r,r2)]=min(r,r2); t=min(r,r2)
            while k<len(onceki) and onceki[k][1]<=a: k+=1
            if not t: par.append(len(par)); t=len(par)-1
            yeni.append((a,b,t)); L[y,a:b]=t
        onceki=yeni
    K=np.array([bul(i) for i in range(len(par))]); return K[L]
# ---- ana kolu uydudan izle: haritadaki eksene dik kesitlerde koyu su bandı ----
S=sys.argv[1]+'/'; D=json.load(open(S+'sehir.json')); r1=lambda v: round(float(v),1)
R={'dogu':(np.load(S+'dogu.npy'),-420,650),'bati':(np.load(S+'bati.npy'),-1300,-1200)}
def su_mask(A):
    B=np.stack([med3(A[...,c]) for c in range(3)],-1).astype(np.float32); L=B@np.array([.3,.59,.11],np.float32)
    m=kutu(L,5); sd=np.sqrt(np.maximum(kutu(L*L,5)-m*m,0))
    return (B[...,0]<56)&(B[...,1]<74)&(B[...,1]-B[...,0]>7)&(sd<6), L, sd, B
M={k:(su_mask(v[0]),)+v[1:] for k,v in R.items()}
def dizi(p,adim):
    P=np.array(p,float).reshape(-1,2); L=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; n=max(1,round(L[-1]/adim)); s=np.linspace(0,L[-1],n+1)
    return np.stack([np.interp(s,L,P[:,0]),np.interp(s,L,P[:,1])],1)
def izle(p,bolge,ara=28,adim=8,enaz=6,yum=2):
    (m,L,sd,B),x0,z0=M[bolge]; Q=dizi(p,adim); out=[]; onc=0
    T=np.gradient(gauss1(Q,2),axis=0); T/=np.hypot(T[:,0],T[:,1])[:,None]; N=np.stack([-T[:,1],T[:,0]],1)
    for q,n in zip(Q,N):
        o=np.arange(-ara,ara+.5,.5); X=np.clip(np.round(q[0]+n[0]*o-x0-.5).astype(int),0,m.shape[1]-1); Z=np.clip(np.round(q[1]+n[1]*o-z0-.5).astype(int),0,m.shape[0]-1)
        v=np.r_[False,m[Z,X],False]; dd=np.diff(v.astype(int)); BA=np.where(dd==1)[0]; SO=np.where(dd==-1)[0]-1; pr=[]
        for ba,so in zip(BA,SO):
            if pr and ba-pr[-1][1]<=6: pr[-1][1]=so
            else: pr.append([ba,so])
        en=None
        for ba,so in pr:
            a,b=o[ba],o[so]
            if b-a<enaz: continue
            c=(a+b)/2; u=abs(c-onc)-0.35*min(b-a,30)
            if en is None or u<en[0]: en=(u,c,b-a+1)
        if en: onc=en[1]*.7; out.append((en[1],en[2]))
        else: out.append((np.nan,np.nan))
    O=np.array(out); i=np.arange(len(O)); ok=~np.isnan(O[:,0]); bos=(~ok).sum()
    for c in (0,1): O[:,c]=np.interp(i,i[ok],O[ok,c]); O[:,c]=med1(O[:,c],5); O[:,c]=gauss1(O[:,c],yum)
    P=Q+N*O[:,:1]; return P,O[:,1],bos
# akış sırası doğudan batıya; tekrarlı noktalar atılır
# akış sırası: doğudan batıya; tekrarlı noktaları at
E=[]; 
for d in D['dere']:
    if not d.get('nehir') or len(d['p'])==46: continue
    for i in range(0,len(d['p']),2):
        q=d['p'][i:i+2]
        if not E or math.hypot(q[0]-E[-1][0],q[1]-E[-1][1])>.5: E.append(q)
E=np.array(E)
a=np.argmin(np.hypot(E[:,0]-2345,E[:,1]-1048)); b=np.argmin(np.hypot(E[:,0]-30,E[:,1]-1195)); dogu=E[a:b+1]
a2=np.argmin(np.hypot(E[:,0]+505,E[:,1]-705)); b2=np.argmin(np.hypot(E[:,0]+905,E[:,1]+1185)); bati=E[a2:b2+1]
A0={}
for ad,p in (('dogu',dogu),('bati',bati)):
    P,W,bos=izle(p,ad); A0[ad]=np.c_[P,W].round(1).tolist(); print(ad,'ana kol',len(P),'nokta, bulunamayan',bos)
# ---- elle okunan çizgiler (dünya x, z) ----
YATAK={'dogu':[(-100,903),(0,905),(60,930),(130,965),(230,985),(330,990),(400,1045),(455,1095),(500,1118),(560,1103),(640,1112),(700,1113),(760,1128),(800,1145),(850,1155),(900,1164),(950,1177),(1000,1191),(1050,1206),(1090,1219),(1140,1234),(1200,1252),(1260,1266),(1320,1280),(1400,1291),(1480,1303),(1560,1299),(1620,1282),(1700,1257),(1760,1238),(1800,1222),(1850,1189),(1900,1150),(1950,1120),(2000,1089),(2040,1066),(2100,1050),(2150,1026),(2200,996),(2240,975),(2280,960),(2330,985),(2355,1010),
  (2355,1085),(2330,1088),(2280,1080),(2230,1085),(2180,1092),(2130,1095),(2100,1112),(2085,1135),(2130,1200),(2170,1250),(2230,1310),(2262,1345),(2190,1345),(2130,1290),(2080,1222),(2040,1192),(1990,1178),(1950,1197),(1918,1237),(1890,1266),(1855,1290),(1795,1306),(1755,1330),(1725,1375),(1695,1425),(1655,1468),(1600,1484),(1530,1492),(1450,1483),(1408,1464),(1385,1442),(1340,1457),(1290,1455),(1242,1445),(1196,1415),(1136,1390),(1076,1362),(1000,1342),(940,1339),(880,1324),(830,1316),(790,1297),(755,1296),(700,1304),(650,1302),(600,1292),(540,1282),(470,1268),(400,1266),(330,1259),(260,1249),(200,1240),(120,1226),(75,1221),(40,1213),(10,1203),(-40,1150),(-100,1090)],
 'bati':[(-512,742),(-533,715),(-552,690),(-562,650),(-568,610),(-576,570),(-587,540),(-584,500),(-590,470),(-601,440),(-607,400),(-611,350),(-621,310),(-641,275),(-663,235),(-683,195),(-698,150),(-706,110),(-713,75),(-723,40),(-738,5),(-747,-30),(-743,-70),(-752,-110),(-766,-150),(-778,-192),(-800,-222),(-830,-250),(-880,-272),(-905,-283),(-950,-290),(-985,-302),(-1010,-325),(-1020,-370),(-1024,-420),(-1027,-470),(-1034,-520),(-1050,-570),(-1080,-605),(-1112,-630),(-1155,-668),(-1184,-710),(-1194,-750),(-1194,-800),(-1177,-850),(-1147,-890),(-1117,-922),(-1092,-957),(-1064,-1002),(-1037,-1042),(-1007,-1077),(-977,-1117),(-942,-1152),(-915,-1188),
  (-870,-1172),(-902,-1130),(-932,-1093),(-957,-1053),(-988,-1012),(-1020,-972),(-1048,-932),(-1072,-898),(-1102,-862),(-1127,-828),(-1145,-790),(-1145,-750),(-1132,-713),(-1107,-683),(-1072,-648),(-1027,-612),(-997,-588),(-979,-560),(-968,-520),(-974,-470),(-971,-420),(-962,-372),(-945,-348),(-925,-331),(-900,-321),(-850,-314),(-800,-310),(-775,-292),(-748,-257),(-734,-212),(-721,-162),(-711,-112),(-695,-80),(-688,-55),(-662,-46),(-648,-20),(-637,10),(-617,50),(-597,90),(-587,130),(-573,180),(-571,220),(-573,290),(-577,305),(-573,340),(-569,380),(-562,420),(-550,460),(-545,490),(-540,530),(-536,570),(-526,610),(-515,650),(-495,680),(-463,716)]}
KOL=[('guney-a',[1906,1196,1887,1223,1860,1257,1833,1273,1800,1277,1787,1277],14),
 ('guney-b',[1787,1277,1767,1290,1727,1310,1700,1337,1673,1370,1653,1417,1627,1443,1600,1460,1533,1471,1493,1467,1453,1457,1420,1433,1400,1417],15),
 ('guney-c',[1400,1417,1360,1431,1327,1440,1293,1437,1260,1430,1233,1413,1213,1393,1167,1377,1127,1357,1097,1340,1067,1323,1027,1313,1000,1307,953,1313,913,1303,887,1302,853,1303,827,1287,800,1267,767,1253],7),
 ('bag',[1307,1313,1327,1333,1343,1350,1373,1357,1407,1363,1419,1383,1412,1410],5),
 ('capraz',[987,1230,960,1250,940,1277,920,1300],4),
 ('kuzey-ince',[465,1197,440,1175,400,1163,365,1157,330,1160,310,1170,287,1197],4),
 ('kuzey-ince2',[760,1143,725,1146,700,1157,667,1183,640,1207,613,1200,593,1205,565,1232],4),
 ('dere',[2233,1343,2200,1317,2167,1283,2140,1257,2120,1223,2100,1183,2073,1177,2047,1153,2013,1117,2003,1106],6)]
YAR=[('ana guney',[(588,1277),(600,1283),(640,1291),(680,1293),(715,1289),(745,1276)],1.3),
 ('guney-b dis',[(1412,1444),(1440,1464),(1480,1478),(1530,1483),(1575,1478),(1605,1470)],1.5),
 ('guney-c',[(1235,1428),(1262,1444),(1295,1449),(1330,1450)],0.9),
 ('kuzey',[(840,1160),(880,1165),(930,1177),(980,1191)],1.2)]
SEDDE=[(40,1208),(100,1217),(150,1224),(200,1233),(250,1242),(300,1249),(350,1254),(400,1257),(425,1258),(425,1266),(390,1266),(350,1264),(300,1259),(250,1252),(200,1243),(150,1235),(100,1227),(40,1218)]
KORU={'sedde':[SEDDE],'agac':[[(-672,300),(-640,280),(-615,310),(-607,350),(-603,400),(-598,440),(-590,470),(-590,520),(-590,560),(-640,600),(-690,570),(-690,520),(-705,480),(-700,420),(-690,370)],
  [(-600,590),(-572,590),(-560,640),(-552,690),(-545,715),(-560,720),(-590,690),(-612,640)],
  [(-580,378),(-560,378),(-546,440),(-538,480),(-533,548),(-556,560),(-562,480),(-572,430)],
  [(-545,575),(-522,575),(-517,610),(-503,650),(-478,690),(-490,705),(-528,665),(-540,620)],
  [(-1000,-345),(-970,-325),(-930,-308),(-878,-300),(-878,-282),(-935,-284),(-990,-303)]],
 'cali':[[(-775,-295),(-745,-290),(-708,-240),(-694,-110),(-722,-125),(-745,-220)],[(-752,15),(-730,5),(-712,70),(-700,120),(-688,170),(-704,168),(-732,100)],[(-628,160),(-602,165),(-580,245),(-573,300),(-602,302),(-624,230)]]}
K2={'dogu':(-104,896,2360,1496),'bati':(-1200,-1192,-456,748)}
def poli(P,x0,z0,W,H,s=1.): I=Image.new('1',(W,H)); ImageDraw.Draw(I).polygon([((x-x0)*s,(z-z0)*s) for x,z in P],fill=1); return np.asarray(I).copy()
def ince(P): # kenar noktalarını seyrelt
    return [r1(v) for p in P for v in p]
J={'ana':{},'kol':[],'yatak':{k:ince(v) for k,v in YATAK.items()},'sinif':{},'yar':[{'p':[r1(v) for q in p for v in q],'h':h} for _,p,h in YAR]}
for ad in ('dogu','bati'):
    a=np.array(A0[ad]); a[:,2]=np.clip(a[:,2]+3.6,11,25); a[:,2]=gauss1(a[:,2],2.5); J['ana'][ad]=[r1(v) for q in a[::2] for v in q]
    print(ad,'ana en',a[:,2].min().round(1),a[:,2].mean().round(1),a[:,2].max().round(1))
for ad,p,w in KOL:
    try: P,W,bos=izle(p,'dogu',ara=9,adim=6,enaz=1.5,yum=1.5)
    except Exception as h: P,W,bos=dizi(p,6),None,999
    n=len(P)
    if bos>n*.6: P=dizi(p,6); W=np.full(n,w*1.) # iz sürülemedi: elle okunan çizgi
    else: W=np.clip(W+2.2,max(3,w*.6),w*1.6)
    J['kol'].append({'ad':ad,'p':[r1(v) for q in np.c_[P,W][::2 if n>8 else 1] for v in q]+([] if (n-1)%2==0 or n<=8 else [r1(v) for v in (*P[-1],W[-1])])}); print(ad,n,'bulunamayan',bos,'en',W.min().round(1),W.mean().round(1),W.max().round(1))
def ciz_su(ad,x0,z0,W,H,s): # çizgilerden su maskesi
    I=Image.new('1',(int(W*s),int(H*s))); d=ImageDraw.Draw(I)
    for L in [J['ana'][ad]]+([k['p'] for k in J['kol']] if ad=='dogu' else []):
        for i in range(0,len(L)-3,3):
            a,b=np.array(L[i:i+3]),np.array(L[i+3:i+6]); m=max(1,int(np.hypot(*(b-a)[:2])))
            for t in np.linspace(0,1,m+1): q=a+(b-a)*t; d.ellipse([(q[0]-q[2]/2-x0)*s,(q[1]-q[2]/2-z0)*s,(q[0]+q[2]/2-x0)*s,(q[1]+q[2]/2-z0)*s],fill=1)
    return np.asarray(I).copy()
agac=[]
for ad in ('dogu','bati'):
    A,X0,Z0=R[ad]; H,W=A.shape[:2]; (m,L,sd,B)=M[ad][0]; r,g,b=B[...,0],B[...,1],B[...,2]; mx=B.max(-1); mn=B.min(-1); sat=(mx-mn)/np.maximum(mx,1)
    su=ciz_su(ad,X0,Z0,W,H,1); yat=poli(YATAK[ad],X0,Z0,W,H)
    c=np.zeros((H,W),np.uint8) # 0 toprak/kuru ot, 1 açık çakıl ve kum, 2 gri çakıl ve ıslak kıyı, 3 ot, 4 su (gölcük)
    ot=(g-r>=1)&(sat>.268); gri=~ot&(sat<=.268)&(r-g<9.5)&(L>62)&(L<147); acik=~ot&~gri&(L>=122)
    c[gri]=2; c[acik]=1; c[ot]=3; c[(L<78)&~ot&~gri]=2
    kar=(r<34)&(g<56)&(sd<9)&yat; lab=etiket(kar); say=np.bincount(lab.ravel()); buyuk=say>=60; buyuk[0]=False
    gol=buyuk[lab]
    if ad=='bati': gol[:]=False # batıda koyu leke ağaç gölgesi
    else: gol[:, :int(560-X0)]=False; gol&=~poli(SEDDE,X0,Z0,W,H) # yol kıyısındaki ağaçlar su değil
    c[gol]=4
    # en sık sınıf (5 m) ve 2 m'ye indirme
    x0,z0,x1,z1=K2[ad]; say=np.stack([kutu((c==k).astype(np.float32),5)*(1.25 if k==4 else 1) for k in range(5)],-1); c2=say.argmax(-1).astype(np.uint8); c2=c2[z0-Z0:z1-Z0:2,x0-X0:x1-X0:2]; y2=genis(yat,3)[z0-Z0:z1-Z0:2,x0-X0:x1-X0:2]
    # küçük adacıkları komşuya kat
    for k in range(5):
        lb=etiket((c2==k)&y2); n=np.bincount(lb.ravel()); kc=(n<7); kc[0]=False; yer=kc[lb]
        if yer.any(): s2=np.stack([kutu(((c2==j)&~yer).astype(np.float32),7) for j in range(5)],-1); c2[yer]=s2.argmax(-1)[yer]
    c2[~y2]=0; nz,nx=c2.shape; o=bytearray(); v=c2.ravel(); d=np.where(np.diff(v)!=0)[0]+1; bas=np.r_[0,d]; son=np.r_[d,len(v)]
    for a,q in zip(bas,son): # bayt: sınıf × 32 + (uzunluk − 1); 31: ardından 2 bayt uzunluk
        n=q-a
        if n<=31: o.append(int(v[a])*32+n-1)
        else:
            while n>0: k=min(n,65535); o+=bytes([int(v[a])*32+31,k&255,k>>8]); n-=k
    J['sinif'][ad]={'x0':x0,'z0':z0,'h':2,'nx':nx,'nz':nz,'d':base64.b64encode(bytes(o)).decode()}
    t=np.bincount(c2[y2],minlength=5); print(ad,nx,nz,'RLE',len(o),'pay %',(t/t.sum()*100).round(1),'yatak ha',round(yat.sum()/1e4,1))
    # ağaçlar
    su2=genis(su,1); ev=np.zeros((H,W),bool); I=Image.new('1',(W,H)); dr=ImageDraw.Draw(I)
    for q in D['bina']: dr.polygon([(q[i]-X0,q[i+1]-Z0) for i in range(0,len(q),2)],fill=1)
    for y in D['yol']:
        dr.line([(y['p'][i]-X0,y['p'][i+1]-Z0) for i in range(0,len(y['p']),2)],fill=1,width=int(y['g']+2))
    ev=genis(np.asarray(I),2); eski=[(a[0],a[1]) for a in D['agac']]
    for tur in ('agac','cali','sedde'):
        for P in KORU[tur]:
            if not (X0<P[0][0]<X0+W and Z0<P[0][1]<Z0+H): continue
            al=poli(P,X0,Z0,W,H)&~ev&(~su2 if tur!='sedde' else True); yes=((L<62)&(g>r-2)&(sd>3)) if tur=='agac' else ((L<88)&(sd>4)) if tur=='cali' else ((g-r>14)&(L>42)&(L<120)); sk=kutu((yes&al).astype(np.float32),5 if tur=='agac' else 3); sk=sk+ (0.25-kutu(L,3)/400 if tur=='agac' else 0); sk[~al]=-1
            ara=6.2 if tur=='agac' else 5.; esik={'agac':.62,'cali':.72,'sedde':.4}[tur]; zz,xx=np.where(sk>esik); sira=np.argsort(-sk[zz,xx],kind='stable'); al_=[]; iz=np.zeros((H,W),bool); rr=int(ara)
            for k in sira:
                z,x=int(zz[k]),int(xx[k])
                if iz[z,x]: continue
                al_.append((x+X0,z+Z0)); yy,xq=np.ogrid[-rr:rr+1,-rr:rr+1]; a0,a1,b0,b1=max(0,z-rr),min(H,z+rr+1),max(0,x-rr),min(W,x+rr+1); iz[a0:a1,b0:b1]|=((yy**2+xq**2)<=ara*ara)[a0-z+rr:a1-z+rr,b0-x+rr:b1-x+rr]
            al_=[q for q in al_ if all((q[0]-e[0])**2+(q[1]-e[1])**2>16 for e in eski)]
            for x,z in al_:
                h=math.sin(x*12.9898+z*78.233)*43758.5453; h-=math.floor(h)
                if tur=='cali': agac.append((x,z,1,round(2.2+1.4*h,1)))
                elif tur=='sedde': agac.append((x,z,1,round(3+1.8*h,1)))
                else: agac.append((x,z,0 if h<.22 else 1,round((9.5+4*h) if h<.22 else 5.2+3.4*h,1)))
            print('  ',tur,P[0],len(al_))
T='0123456789abcdefghijklmnopqrstuvwxyz'; y36=lambda n,k: ''.join(T[(n//36**i)%36] for i in range(k-1,-1,-1))
J['agac']=''.join(y36(x+1300,3)+y36(z+1300,3)+str(t)+y36(min(35,round(b*2)),1) for x,z,t,b in agac); print('ağaç',len(agac))
J={'not':'Taşlıçay, Murat Nehri yatağı (taslicay-nehir.js). Uydudan ölçüldü: araclar/taslicay-nehir-veri.mjs. ana/kol: x, z, en; sinif: 2 m ızgara, bayt = sınıf*32 + uzunluk-1 (31: ardından 2 bayt uzunluk), 0 toprak 1 açık çakıl 2 gri çakıl 3 ot 4 gölcük; agac: 8 hane = x+1300, z+1300 (36 lık), tür, boy*2',**J}
json.dump(J,open(sys.argv[2],'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
`;
try {
  // oyunun verisi, nehir kancasından önceki hâliyle: ağaç, bina ve yolla çakışma buna göre ayıklanır
  const { mahalleVeriHazirla } = await import('../ornek/mahalle.js'), { caddeVeri } = await import('../ornek/ilce-cadde.js'), { kiyiVeri } = await import('../ornek/taslicay-kiyi.js'), S = oku('sehir.json');
  mahalleVeriHazirla(S, {}, fs.readdirSync(path.join(V, 'mahalle')).filter((f) => f.endsWith('.json')).map((f) => oku('mahalle/' + f))); caddeVeri(S, oku('cadde.json')); kiyiVeri(S);
  const k = ([x, z]) => x > -1300 && x < 2400 && z > -1200 && z < 1600; fs.writeFileSync(path.join(G, 'sehir.json'), JSON.stringify({ agac: S.mahalleAgac.filter(k), bina: S.binalar.filter((b) => b.p && k(b.p)).map((b) => b.p), yol: S.yollar.map((y) => ({ g: y.g, p: y.p })), dere: S.dereler }));
  for (const [ad, ...a] of [['dogu', -420, 650, 2420, 1510], ['bati', -1300, -1200, -300, 900]]) console.log(execFileSync('python', [path.join(KOK, 'araclar/ilce-mozaik.py'), 'taslicay', '18', ...a.map(String), '1', path.join(G, ad + '.npy')], { encoding: 'utf8' }).trim());
  console.log(execFileSync('python', ['-X', 'utf8', '-', G, CIKTI], { input: PY, encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit'] }).trim()); console.log('yazıldı', CIKTI, fs.statSync(CIKTI).size);
} finally { fs.rmSync(G, { recursive: true, force: true }); }
