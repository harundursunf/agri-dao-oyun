# Mahalleyi gözden geçirme kareleri: python araclar/mahalle-kare.py <ad> [gen boy k]
# Sınırı kaplayan kareleri dörderli t<no>.jpg yapar (içinde bina olmayan boş kareler atlanır); yazılan 'kare x0 z0 k' satırı mahalle-duzelt.py'ye olduğu gibi verilir.
import sys,json,subprocess,os,math
ad=sys.argv[1];W,H,k=(list(map(float,sys.argv[2:5])) if len(sys.argv)>4 else (290,240,4.6))
K=os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace('\\','/')+'/';U=K+'ciktilar/mahalle/'+ad
D=json.load(open(U+'/duzelt.json',encoding='utf8'));s=D['sinir'];P=list(zip(s[::2],s[1::2]))
def ic(x,z):
    c=False;j=len(P)-1
    for i in range(len(P)):
        a,b=P[i],P[j]
        if (a[1]>z)!=(b[1]>z) and x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]: c=not c
        j=i
    return c
B=json.load(open(U+'/bina-son.json',encoding='utf8'))['binalar'] if os.path.exists(U+'/bina-son.json') else []
bn=[]
for b in B:
    p=b.get('p') or b.get('k'); 
    if p: p=[v for q in p for v in q] if isinstance(p[0],list) else p; bn.append((sum(p[::2])/(len(p)//2),sum(p[1::2])/(len(p)//2)))
xs=[q[0] for q in P];zs=[q[1] for q in P];x0,x1,z0,z1=min(xs),max(xs),min(zs),max(zs)
nx=max(1,math.ceil((x1-x0)/(W-15)));nz=max(1,math.ceil((z1-z0)/(H-15)));dx=(x1-x0)/nx;dz=(z1-z0)/nz;n=0;R=[]
for j in range(nz):
    for i in range(nx):
        a,b=x0+i*dx,z0+j*dz;ics=sum(ic(a+(u+.5)*dx/8,b+(v+.5)*dz/8) for u in range(8) for v in range(8));bs=sum(a<=x<a+dx and b<=z<b+dz for x,z in bn)
        if ics<2 or (bn and bs==0 and ics<40): continue
        n+=1;X=[round(a-5),round(b-5),round(a+dx+5),round(b+dz+5)];R.append((n,X,bs))
from PIL import Image
k=float(k);G=[]
def goster(L,no):
    ims=[]
    for n,X,bs in L:
        f=f'{U}/k{n}.jpg';subprocess.run([sys.executable,'-B',K+'araclar/mahalle-yakin.py',U,f,str(k),'-n','-y','a='+','.join(map(str,X))],stdout=subprocess.DEVNULL,check=True);ims.append(Image.open(f))
    w=max(i.width for i in ims);h=max(i.height for i in ims);B=Image.new('RGB',(w*min(2,len(ims))+6*(len(ims)>1),h*((len(ims)+1)//2)+6*(len(ims)>2)),(255,0,255))
    for q,i in enumerate(ims): B.paste(i,(q%2*(w+6),q//2*(h+6)))
    B.save(f'{U}/t{no}.jpg',quality=88)
    print(f't{no}.jpg',B.size,' | '.join(f'{n}: kare {X[0]-(q%2*(w+6))/k:.2f} {X[1]-(q//2*(h+6))/k:.2f} {k} ({bs})' for q,(n,X,bs) in enumerate(L)))
for a in range(0,len(R),4): goster(R[a:a+4],a//4+1)
