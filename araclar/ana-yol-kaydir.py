# Çevre yolu ile Iğdır yolunun iki kolunu uydudan okunan yerine taşır; bağlanan sokakların ortak köşeleri birlikte gider (kavşak kopmaz).
# python -B araclar/ana-yol-kaydir.py [--yaz]   (harita-uzat.mjs --yaz'dan SONRA bir kez; ikinci koşuda değişiklik bulmaz)
# Ölçü: araclar/ana-yol-serit.py görüntüsünden. Sayı çiftleri [yol boyunca m, eksenden yana m]; yana uzaklık ham eksene göredir (orta: iki kolun ham ortası).
import sys,json,os,importlib.util
import numpy as np
D=os.path.dirname(os.path.abspath(__file__));sp=importlib.util.spec_from_file_location('serit',D+'/ana-yol-serit.py');S=importlib.util.module_from_spec(sp);sp.loader.exec_module(S)
Y=S.Y;V=S.KOK+'/ornek/veri/sehir.json';ISARET='anaYolKaydi'
J=json.load(open(V,encoding='utf8'))
if J.get(ISARET): print('zaten kaydırılmış');sys.exit()
YARI=5.8 # orta şeridin kenarından kol eksenine: 11 m kolun yarısı + 0,3
# orta şeridin iki kenarı: [s, sol kenar, sağ kenar]
DOGU=[[100,-10.2,4.5],[150,-7,2],[200,-4.2,1.3],[250,-2.2,2],[400,-1.2,3],[600,-2.2,1.5],[800,-2.2,1.5],[1000,-3,1.2],[1200,-3,.5],[1340,-3.7,.3],[1400,-3,1.2],[1440,-3.6,3.3],[1500,-6,6.7],[1560,-9.3,11.2],[1620,-10.6,12.8],[1680,-10.8,12],[1750,-7.7,9.5],[1800,-4.7,6.2],[1850,-2.5,3.2],[1900,-1.2,2.2],[2000,-1,2.3],[2200,-1.8,2.2],[2400,-1.5,2.5],[2550,-1.4,2.7],[2700,-1.5,2.5],[2800,-1.7,2.5],[2870,-1,1.7],[2950,-.8,.9],[3018,-.8,1.4],[3080,-2,1.7],[3200,-2.5,.8],[3400,-3.2,.7],[3480,-1.7,2.3],[3600,-2.2,1.7],[3700,-2.3,.8],[3850,-3.3,.8],[4000,-2.3,1.7],[4100,-2.7,1.2],[4200,-4.2,0],[4300,-3,1.8],[4330,-3.3,2.3],[4400,-4.9,5.3]]
BATI=[[60,-5.8,8.2],[120,-7.7,8.3],[175,-8,7.3],[250,-7.2,5.7],[330,-6,3.2],[380,-6.6,-.8],[430,-7.7,-3.5],[530,-5.8,-2.2],[620,-7.2,-3],[700,-5.7,-1.8],[900,-5,-1],[1000,-4.2,-.2],[1100,-3.5,.7],[1160,-5,1.5],[1220,-8.8,5],[1270,-12.2,10.3]]
# Iğdır yolu: kol eksenleri doğrudan [s, batı kolu, doğu kolu]; ham çizgi s 1500'de 6 m zıplıyor, 1465–1535 arası düz birleştirilir
IGDIR=[[120,-5.6,4.8],[1100,-5.6,4.8],[1150,-5.7,6.5],[1200,-5.7,7.3],[1464,-5.8,7.3],[1540,.6,13.5],[1600,.9,13.7],[1700,1.2,14.2],[1800,1.5,14.8],[1900,.5,14],[2000,-.7,13.8],[2200,-.7,13.3],[2400,-.5,13.2],[2600,-.3,14],[2700,0,15],[2760,-3,17],[2800,-6.7,18.8],[2850,-9,20],[2900,-9.3,19.5],[2950,-8,18.3],[3000,-4.3,12.8],[3080,-2.9,11.2]] # sonrası haritanın kenarına (köy yolunun bağlandığı eski uca) düz iner
def dp(P,e):
    if len(P)<3: return P
    d=P[-1]-P[0];L=np.hypot(*d) or 1;u=np.abs((P[1:-1,0]-P[0,0])*d[1]-(P[1:-1,1]-P[0,1])*d[0])/L;j=int(u.argmax())
    return np.concatenate([dp(P[:j+2],e)[:-1],dp(P[j+1:],e)]) if u[j]>e else np.array([P[0],P[-1]])
tasinan={} # eski köşe → yeni köşe
yeniP={}
def isle(sol,sag,olcu,kenar,atla=None,g=None):
    A,B=S.cizgi(sol),S.cizgi(sag);O=S.ornekle(A);O=(O+S.yakin(B,O))/2;k=9;K=np.ones(2*k+1)/(2*k+1);pad=lambda v:np.convolve(np.pad(v,k,'edge'),K,'valid');O=np.stack([pad(O[:,0]),pad(O[:,1])],1);t=np.gradient(O,axis=0);t/=np.hypot(*t.T)[:,None];n=np.stack([-t[:,1],t[:,0]],1)
    M=np.array(olcu,float);s=np.arange(len(O));s0,s1=int(M[0,0]),int(M[-1,0])
    for yon,zincir in ((-1,'sol'),(1,'sag')):
        # hangi kol hangi yanda: ham çizginin işareti
        for ad in (sol,sag):
            q=S.yakin(S.cizgi(ad),O[len(O)//3:len(O)//3+1]);w=float(((q-O[len(O)//3])*n[len(O)//3]).sum())
            if np.sign(w)!=yon: continue
            of=np.interp(s,M[:,0],M[:,1 if yon<0 else 2])+(YARI*yon if kenar else 0);C=O+n*of[:,None]
            for no in (int(v) for v in ad.split('+')):
                p=np.array(Y[no]['p'],float).reshape(-1,2);ix=[int(np.hypot(*(O-v).T).argmin()) for v in p];ic=[s0<=i<=s1 and not(atla and atla[0]<i<atla[1]) for i in ix]
                ortak=[k for k,v in enumerate(p) if any(r is not Y[no] and any(abs(r['p'][a]-v[0])<.03 and abs(r['p'][a+1]-v[1])<.03 for a in range(0,len(r['p']),2)) for r in Y)]
                # yeni köşeler: bağlantı köşeleri + aralarda 12 m'de bir ölçülen eksen (sonra sadeleştirilir)
                sira=[];uc={0,len(p)-1}
                for k,(v,i,c) in enumerate(zip(p,ix,ic)):
                    if k in uc or k in ortak or not c: y=C[i] if c else v;sira.append((i,y,k in uc or k in ortak));tasinan[tuple(np.round(v,2))]=np.round(y,2)
                yon2=1 if ix[-1]>=ix[0] else -1;P=[]
                for (i,y,_),(j,z,_) in zip(sira[:-1],sira[1:]):
                    ara=[C[q] for q in range(i+yon2*12,j-yon2*6,yon2*12) if s0<=q<=s1 and not(atla and atla[0]<q<atla[1])];Q=dp(np.array([y,*ara,z]),.2);P+=[*Q[:-1]]
                P.append(sira[-1][1]);yeniP[no]=[round(float(v),2) for q in P for v in q];
                if g: Y[no]['g']=g
isle('749','750',DOGU,True)
isle('647+688+671','670+687+648',BATI,True)
isle('793+877+754','792+876+753',IGDIR,False,(1465,1535),8.5)
n=0;enc=0;liste=[]
for i,y in enumerate(Y):
    if i in yeniP: enc=max(enc,0);y['p']=yeniP[i];continue
    for a in range(0,len(y['p']),2):
        t=tasinan.get((round(y['p'][a],2),round(y['p'][a+1],2)))
        if t is not None and (abs(t[0]-y['p'][a])>.005 or abs(t[1]-y['p'][a+1])>.005): enc=max(enc,float(np.hypot(t[0]-y['p'][a],t[1]-y['p'][a+1])));liste.append((round(float(np.hypot(t[0]-y['p'][a],t[1]-y['p'][a+1])),1),i,round(y['p'][a]),round(y['p'][a+1])));y['p'][a],y['p'][a+1]=float(t[0]),float(t[1]);n+=1
print('kol',{k:len(v)//2 for k,v in yeniP.items()},'birlikte taşınan sokak köşesi',n,'en çok',round(enc,1),'m');print('en çok taşınan',sorted(liste)[::-1][:12],'| eski mahalledeki',[q for q in liste if q[1]<609])
if '--yaz' in sys.argv:
    J['yollar']=Y;J[ISARET]=1;json.dump(J,open(V,'w',encoding='utf8',newline='\n'),ensure_ascii=False,separators=(',',':'));print('yazıldı',os.path.getsize(V))
