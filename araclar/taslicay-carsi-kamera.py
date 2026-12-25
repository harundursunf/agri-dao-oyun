# Taşlıçay çarşısı: video karesine kamera oturtur, binaların tabanını kareye çizer (hangi kutu hangi bina?). python araclar/taslicay-carsi-kamera.py <kare> [enAzKat]
import sys, json, numpy as np
from PIL import Image, ImageDraw
K='C:/agridaoyun/ciktilar/ilce-video/taslicay/'
def lm(F,t,x_scale,n=200):
    t=np.array(t,float); k=np.array(x_scale,float); r=np.asarray(F(t),float); m=1e-2
    for _ in range(n):
        J=np.array([(np.asarray(F(t+k*1e-5*(np.arange(len(t))==i)))-r)/1e-5 for i in range(len(t))]).T; A=J.T@J; g=J.T@r
        d=np.linalg.solve(A+m*np.diag(np.diag(A)+1e-9),-g); y=t+k*d; q=np.asarray(F(y),float)
        if np.isfinite(q).all() and q@q<r@r: t,r=y,q; m=max(m/4,1e-9)
        else: m*=5
        if m>1e9: break
    return t,r@r/2
B={b['id']:b for b in json.load(open(K+'carsi-bina.json'))}
# iz: dünya (x, y, z) → piksel. t: f, yön (doğudan kuzeye), eğim, yatık, konum
def iz(t,X):
    f,yaw,pit,rol,cx,cy,cz=t; X=np.atleast_2d(X); P=np.c_[X[:,0],-X[:,2],X[:,1]]; C=np.array([cx,-cz,cy])
    cyw,syw=np.cos(yaw),np.sin(yaw); fw=np.array([np.cos(pit)*cyw,np.cos(pit)*syw,np.sin(pit)]); r=np.array([syw,-cyw,0]); up=np.cross(r,fw)
    r2=r*np.cos(rol)+up*np.sin(rol); u2=-r*np.sin(rol)+up*np.cos(rol); d=P-C; z=d@fw; z=np.where(z<1,1e-3,z); return np.c_[640+f*(d@r2)/z,360-f*(d@u2)/z]
def ust(i,h): b=B[i]; return [b['x'],np.mean(b['y'])+h,b['z']]
G='g-guneybati-'; D='g-carsi-dogu-'; H='g-hastane-'
KARE={'a80':[((592,480),ust(G+'256',10)),((632,385),ust(G+'105',14)),((773,332),ust(G+'325',13)),((310,352),ust(G+'299',19)),((205,315),ust(G+'297',20)),((183,206),ust(D+'211',19)),((135,252),ust(H+'27',19)),((305,288),ust(D+'248',13)),((615,216),ust(D+'41',19)),((770,234),ust(D+'190',19))],
 'b30':[((605,544),ust(G+'215',17)),((630,500),ust(G+'287',14)),((697.5,484),ust(G+'175',20)),((738.7,487.5),ust(G+'341',20)),((965,496),ust(G+'297',20)),((1055,544),ust(G+'299',20)),((827,409.5),ust(H+'27',20)),((897.5,456),ust(D+'86',20)),((971,465),ust(D+'248',14)),((800,352),ust(D+'211',20)),((1098.7,392),ust(D+'41',20)),((1218,424),ust(D+'190',20))]}
def coz(ad):
    P=KARE[ad]; uv=np.array([p[0] for p in P],float); X=np.array([p[1] for p in P],float); y0=X[:,1].mean(); en=None
    for f in (700,900,1100):
        for yaw in np.radians([30,45,60,75,90]):
            for R in (200,350,600):
                t0=[f,yaw,-.2,0,X[:,0].mean()-R*np.cos(yaw),y0+70,X[:,2].mean()+R*np.sin(yaw)]
                try: t,c=lm(lambda t:(iz(t,X)-uv).ravel(),t0,[100,.1,.1,.1,100,50,100])
                except Exception as e: continue
                if en is None or c<en[1]: en=(t,c)
    t=en[0]; print(ad,'f %.0f yön %.1f eğim %.1f yatık %.1f konum %.0f %.0f %.0f'%(t[0],*np.degrees(t[1:4]),*t[4:]),'artık',np.round(iz(t,X)-uv,1).tolist()); return t
def ciz(ad,t,kat=3,buyut=2):
    im=Image.open(K+f'carsi-{ad}.jpg').convert('RGB'); im=im.resize((im.width*buyut,im.height*buyut),Image.LANCZOS); d=ImageDraw.Draw(im); C=np.array(t[4:])
    for b in B.values():
        if (b['kat'] or 0)<kat: continue
        n=len(b['p'])//2; y0=max(b['y']); a=np.array([[b['p'][2*i],b['y'][i],b['p'][2*i+1]] for i in range(n)]); u=a.copy(); u[:,1]=y0+b['kat']*3+(.8 if b['duk'] else 0)
        if ((a[0]-C)@np.array([np.cos(t[1]),0,-np.sin(t[1])]))<20: continue
        q0,q1=iz(t,a)*buyut,iz(t,u)*buyut
        for i in range(n):
            j=(i+1)%n; d.line([*q1[i],*q1[j]],fill=(255,255,0),width=1); d.line([*q0[i],*q1[i]],fill=(0,255,255),width=1)
        d.text((q1[:,0].mean(),q1[:,1].min()-14),b['id'].replace('g-','').replace('guneybati','GB').replace('carsi-dogu','CD').replace('hastane','H').replace('guneydogu','GD')+' k%d'%b['kat'],fill=(255,0,0))
    im.save(K+f'carsi-iz-{ad}.jpg',quality=88)
if __name__=='__main__':
    ad=sys.argv[1]; t=coz(ad); np.save(K+f'carsi-kam-{ad}.npy',t); ciz(ad,t,int(sys.argv[2]) if len(sys.argv)>2 else 3)
