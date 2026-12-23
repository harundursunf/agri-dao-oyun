# Taşlıçay ilçe stadının tarayıcısız kaba görüntüsü (yazılımla çizim): stat-model.json (taslicay-stat-dene.mjs resim) → ciktilar/ilce-video/taslicay/stat-ciz-<ad>.png
#   python araclar/taslicay-stat-ciz.py video | <ad> a,b,h ha,hb,hh fov     (yerel çerçeve; h araziden değil düzlemden metre)
import sys,json,io,contextlib,importlib,numpy as np
from PIL import Image
sys.path.insert(0,'C:/agridaoyun/araclar'); O='C:/agridaoyun/ciktilar/ilce-video/taslicay/'
U=np.array([.6635,.7482]); N=np.array([.7482,-.6635]); model=json.load(open(O+'stat-model.json'))
P=[];C=[];No=[];I=[];k=0
for m in model:
    if m['ad'].endswith('tel'): continue
    p=np.array(m['p']).reshape(-1,3); n=np.array(m['n']).reshape(-1,3); q=np.c_[p[:,0]*U[0]+p[:,2]*U[1],p[:,0]*N[0]+p[:,2]*N[1],p[:,1]]; nn=np.c_[n[:,0]*U[0]+n[:,2]*U[1],n[:,0]*N[0]+n[:,2]*N[1],n[:,1]]
    P.append(q); No.append(nn); C.append(np.array(m['c']).reshape(-1,3)); I.append(np.array(m['i']).reshape(-1,3)+k); k+=len(q)
P=np.concatenate(P);No=np.concatenate(No);C=np.concatenate(C);I=np.concatenate(I)
# büyük üçgenleri böl (yakın düzlemi kesen üçgen atlanıyor)
def bol(P,No,C,I,en=6.):
    for _ in range(7):
        T=P[I]; L=np.stack([np.linalg.norm(T[:,(e+1)%3]-T[:,e],axis=1) for e in range(3)],1); b=L.max(1)>en
        if not b.any(): break
        e=L[b].argmax(1); r=np.arange(b.sum()); J=I[b]; a,c,d=J[r,e],J[r,(e+1)%3],J[r,(e+2)%3]; y=len(P)+r; P=np.r_[P,(P[a]+P[c])/2]; No=np.r_[No,No[a]]; C=np.r_[C,C[a]]; I=np.r_[I[~b],np.c_[a,y,d],np.c_[y,c,d]]
    return P,No,C,I
if sys.argv[1]!='video': P,No,C,I=bol(P,No,C,I)
def ciz(iz,goz,W,H,gunes,cikti):
    uv,d=iz(P); T=np.full((H,W),np.inf); R=np.full((H,W,3),[.62,.75,.92]); g=np.array(gunes,float); g/=np.linalg.norm(g)
    for t in I:
        z=d[t]
        if (z<.3).any(): continue
        a,b,c=uv[t]; x0,x1=int(max(0,np.floor(min(a[0],b[0],c[0])))),int(min(W-1,np.ceil(max(a[0],b[0],c[0])))); y0,y1=int(max(0,np.floor(min(a[1],b[1],c[1])))),int(min(H-1,np.ceil(max(a[1],b[1],c[1]))))
        if x1<x0 or y1<y0: continue
        D=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(D)<1e-9: continue
        n=No[t[0]]; v=goz-P[t].mean(0)
        if n@v<0: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); w1=((X-a[0])*(c[1]-a[1])-(Y-a[1])*(c[0]-a[0]))/D; w2=((b[0]-a[0])*(Y-a[1])-(b[1]-a[1])*(X-a[0]))/D; w0=1-w1-w2; m=(w0>=0)&(w1>=0)&(w2>=0)
        if not m.any(): continue
        zz=1/(w0/z[0]+w1/z[1]+w2/z[2]); s=T[y0:y1+1,x0:x1+1]; m&=zz<s*(1-1e-5); s[m]=zz[m]; R[y0:y1+1,x0:x1+1][m]=C[t[0]]*(.42+.62*max(0,n@g)+.08*n[2])
    im=(np.clip(R,0,1)**(1/2.2)*255).astype(np.uint8); Image.fromarray(im).save(cikti); print(cikti)
if sys.argv[1]=='video':
    with contextlib.redirect_stdout(io.StringIO()): K=importlib.import_module('taslicay-stat-kamera')
    s=4; ox,oy=960,400; t=K.t
    def iz(X):
        f,yaw,pit,rol,cx,cy,cz=t; fw=np.array([np.cos(pit)*np.cos(yaw),np.cos(pit)*np.sin(yaw),np.sin(pit)]); Q=X.copy(); Q[:,2]-=.0011*Q[:,0]+.0164*Q[:,1]; return (K.iz(t,Q)-[ox,oy])*s,(Q-t[4:7])@fw
    ciz(iz,t[4:7],1120,640,[-.75,-.45,1.1],O+'stat-ciz-video.png'); a=Image.open(O+'stat-ciz-video.png'); b=Image.open(O+'stat-b26.jpg').crop((ox,oy,ox+280,oy+160)).resize((1120,640),3); S=Image.new('RGB',(1120,1280)); S.paste(b,(0,0)); S.paste(a,(0,640)); S.save(O+'stat-ciz-video.png')
else:
    g=np.array([float(v) for v in sys.argv[2].split(',')]); h=np.array([float(v) for v in sys.argv[3].split(',')]); fov=np.radians(float(sys.argv[4])); W,H=1280,720; fw=(h-g)/np.linalg.norm(h-g); r=np.cross(fw,[0,0,1.]); r/=np.linalg.norm(r); up=np.cross(r,fw); f=H/2/np.tan(fov/2)
    def iz(X):
        d=X-g; z=d@fw; zz=np.where(np.abs(z)<1e-6,1e-6,z); return np.c_[W/2+f*(d@r)/zz,H/2-f*(d@up)/zz],z
    ciz(iz,g,W,H,[-.5,-.6,1.],O+f'stat-ciz-{sys.argv[1]}.png')
