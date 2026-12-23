# Yeni mahalle parçası açar: python araclar/mahalle-baslat.py <ad> "<Mahalle>" x0 z0 x1 z1 [x,z x,z …]
# Mahalle sınırını (veri/mahalle/sinirlar.json) kutuya kırpar (köşe listesi verilirse sınır odur), duzelt.json + taslak json + MAHALLELER satırı + mozaik.
import sys,json,os,subprocess
KOK=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));ad,mah=sys.argv[1:3];x0,z0,x1,z1=map(float,sys.argv[3:7])
P=[tuple(map(float,q.split(','))) for q in sys.argv[7:]]
if not P:
    S=json.load(open(KOK+'/ornek/veri/mahalle/sinirlar.json',encoding='utf8'))['sinirlar'];p=next(q['p'] for q in S if q['ad']==mah);P=list(zip(p[::2],p[1::2]))
def kes(P,ic,ara):
    R=[]
    for i,b in enumerate(P):
        a=P[i-1]
        if ic(b):
            if not ic(a): R.append(ara(a,b))
            R.append(b)
        elif ic(a): R.append(ara(a,b))
    return R
X=lambda c:lambda a,b:(c,a[1]+(b[1]-a[1])*(c-a[0])/(b[0]-a[0]));Z=lambda c:lambda a,b:(a[0]+(b[0]-a[0])*(c-a[1])/(b[1]-a[1]),c)
for ic,ara in ((lambda q:q[0]>=x0,X(x0)),(lambda q:q[0]<=x1,X(x1)),(lambda q:q[1]>=z0,Z(z0)),(lambda q:q[1]<=z1,Z(z1))): P=kes(P,ic,ara)
xs=[q[0] for q in P];zs=[q[1] for q in P];K=[int(min(xs)-30)//10*10,int(min(zs)-30)//10*10,int(max(xs)+40)//10*10,int(max(zs)+40)//10*10]
alan=abs(sum(P[i-1][0]*q[1]-q[0]*P[i-1][1] for i,q in enumerate(P)))/2
print('sınır',len(P),'köşe, alan',round(alan/1e4),'ha, kutu',K)
U=f'{KOK}/ciktilar/mahalle/{ad}';os.makedirs(U,exist_ok=True)
subprocess.run([sys.executable,'-B',KOK+'/araclar/mahalle-duzelt.py',ad],input=f"baslik {mah} ({ad})\nmahalle {mah}\nkare 0 0 1\nsinir : "+' '.join(f'{x:.1f},{z:.1f}' for x,z in P)+'\n',encoding='utf8',check=True)
t=f'{KOK}/ornek/veri/mahalle/{ad}.json'
if not os.path.exists(t): json.dump({'ad':mah,'parcalar':[]},open(t,'w',encoding='utf8'),ensure_ascii=False)
m=KOK+'/ornek/mahalle.js';s=open(m,encoding='utf8',newline='').read()
if f"'{ad}'" not in s: i=s.index("'yollar']");open(m,'w',encoding='utf8',newline='').write(s[:i]+f"'{ad}', "+s[i:])
subprocess.run(['node',KOK+'/araclar/mahalle-karo.mjs',*map(str,K)],check=True)
subprocess.run([sys.executable,'-B',KOK+'/araclar/mahalle-mozaik.py',U+'/moz.npy',*map(str,K),'4'],check=True)
