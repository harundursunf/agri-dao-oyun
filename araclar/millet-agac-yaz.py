# Uydudan çıkan lekeleri (millet-agac.py) eler ve ornek/millet-bahcesi.js'in AGAC bölümüne yazar: python araclar/millet-agac-yaz.py <yer.json> <agac.json>
# Boy lekenin büyüklüğünden; çam mı yaprak döken mi olduğu uydudan ayrılmıyor: videoda çamların göründüğü güney şeridinde (z > 82) koyu lekelerin bir kısmı çam (tahmin).
import sys,json,math
Y=json.load(open(sys.argv[1]));A=json.load(open(sys.argv[2]));dosya='ornek/millet-bahcesi.js'
def uz(x,z,a,b):
    dx,dz=b[0]-a[0],b[1]-a[1];t=max(0,min(1,((x-a[0])*dx+(z-a[1])*dz)/((dx*dx+dz*dz) or 1)));return math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)
K=lambda P:list(zip(P,P[1:]+P[:1]))
def ic(x,z,P):
    c=False
    for a,b in K(P):
        if (a[1]>z)!=(b[1]>z) and x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]: c=not c
    return c
yol=[(a,b,y['g']/2) for y in Y['yol'] for a,b in zip([y['p'][i:i+2] for i in range(0,len(y['p']),2)],[y['p'][i:i+2] for i in range(2,len(y['p']),2)])]
yap,cam=[],[]
for x,z,r,k in A:
    if k<21: continue
    if min(uz(x,z,a,b) for a,b in K(Y['park']))<1.6 or min(uz(x,z,a,b)-g for a,b,g in yol)<0.75: continue
    if any(ic(x,z,P) or min(uz(x,z,a,b) for a,b in K(P))<2.2 for P in Y['sert']): continue
    if any(abs(x-a)<3.6 and abs(z-b)<3.6 for a,b in Y['kamelya']) or (abs(x-Y['kulube'][0])<6.5 and abs(z-Y['kulube'][1])<5.5): continue
    if abs(x+1255.3)<6.5 and z>82.5: continue # takın yolu: iki yanına huş sırası elle (videodan)
    if math.hypot(x+1169.3,z-50)<9.5: continue
    h=(int(abs(x)*10)*31+int(abs(z)*10)*17)%100/100
    if (z>84 and k>30 and h<0.42) or (z<=84 and k>44 and h<0.05): cam.append([x,z,round(4.2+min(k,60)/60*2.2+h,1)]);continue
    boy=round((2.7+h*0.8) if k<29 else (3.9+(k-29)/16*1.0+h*0.6) if k<45 else min(7.4,5.2+(k-45)/25*1.4+h*0.8),1)
    yap.append([x,z,0 if h>0.93 else 1,boy])
for i in range(4):
    for y in (-1,1): yap.append([round(-1255.3+y*3.1,1),round(85.5+i*4.1+(y>0)*1.3,1),0,round(5.2+(i*7+y*3)%5*0.3,1)])
cam+=[[-1262.6,99.5,3.9],[-1248.6,99.2,3.6]] # videoda takın iki yanındaki mavi ladinler
# karda havadan çekilen videodan (yerleri yaklaşık): diyagonal yolun güney yanında 3,8 m'de bir dar ağaç sırası (kuzeybatı ucundan köprünün doğusuna),
# çardakla bulvar arasında genç ladinler, oyun parkının çevresinde yuvarlak koyu mazılar (4. sayı en katsayısı), tümseğin üstünde ve otoparkın köşesinde birer öbek
def bos(x,z,p=0.75,kenar=1.6): return ic(x,z,Y['park']) and min(uz(x,z,a,b) for a,b in K(Y['park']))>kenar and min(uz(x,z,a,b)-g for a,b,g in yol)>p and not any(ic(x,z,P) or min(uz(x,z,a,b) for a,b in K(P))<1.6 for P in Y['sert']) and not any(abs(x-a)<3.2 and abs(z-b)<3.2 for a,b in Y['kamelya']) and not (abs(x-Y['kulube'][0])<6 and abs(z-Y['kulube'][1])<5)
D=[Y['yol'][0]['p'][i:i+2] for i in range(0,len(Y['yol'][0]['p']),2)];s0,sira=0,[];hedef=98
for a,b in zip(D,D[1:]):
    L=math.hypot(b[0]-a[0],b[1]-a[1])
    while hedef<=s0+L and hedef<290:
        t=(hedef-s0)/L;o=Y['yol'][0]['g']/2+1.35;x=a[0]+(b[0]-a[0])*t-(b[1]-a[1])/L*o;z=a[1]+(b[1]-a[1])*t+(b[0]-a[0])/L*o;hedef+=3.8
        if bos(x,z): h=(int(abs(x)*10)*13)%100/100;sira.append([round(x,1),round(z,1),0,round(6.2+h*1.2,1)])
    s0+=L
yap=[q for q in yap if not any(math.hypot(q[0]-p[0],q[1]-p[1])<2.6 for p in sira)]+sira
ek=[[-1330,92,3.4],[-1308,96,3.9],[-1298,98.5,3.2],[-1285,95,4.3],[-1272,100,3.5],[-1228,97,3.8],[-1219,101.5,3.1],[-1207,96,4.2],[-1191,98.5,3.5],[-1176,95,4],[-1168,101,3.3],[-1153,97,3.9]]
ek+=[[-1293.5,33,3.1,1.7],[-1291.5,38,2.8,1.8],[-1283.5,42,3,1.7],[-1270,42,2.7,1.8],[-1261.5,38,3,1.7],[-1268.5,12,2.8,1.8],[-1262,10,3.1,1.6],[-1291,16,2.9,1.7]]
ek=[q for q in ek if bos(q[0],q[1],1.0) and not any(math.hypot(q[0]-c[0],q[1]-c[1])<3 for c in cam)]
yap=[q for q in yap if not any(math.hypot(q[0]-c[0],q[1]-c[1])<2.4 for c in ek)]
cam+=ek+[[-1303,1,3.1,1.7],[-1390,97,4.6],[-1388.3,100.2,4.1],[-1392,101.3,4.9]];yap.append([-1384,101,1,7.8])
print('sık sıra',len(sira),'eklenen çam/mazı',len(ek)+4)
s=open(dosya,encoding='utf8',newline='').read();a,b=s.index('/*AGAC*/'),s.index('/*AGAC-SON*/')
j=lambda L:json.dumps(L,separators=(',',':')).replace('.0,',',').replace('.0]',']')
s=s[:a]+'/*AGAC*/ // araclar/millet-agac-yaz.py yazar: [x, z, tür (0 dar, 1 yayvan), boy] ve çamlar [x, z, boy]\nconst AGACLAR = '+j(yap)+',\n  CAMLAR = '+j(cam)+';\n'+s[b:]
open(dosya,'w',encoding='utf8',newline='').write(s);print('yaprak döken',len(yap),'(fidan',sum(1 for q in yap if q[3]<3.8),') çam',len(cam))
