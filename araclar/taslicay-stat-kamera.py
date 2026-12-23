# Taşlıçay ilçe stadı: video karesine (b, 26. sn) kamera oturtur; yer noktasından yükseklik ölçer. python araclar/taslicay-stat-kamera.py
import numpy as np
class least_squares: # küçük Levenberg-Marquardt (scipy yok)
    def __init__(o,F,t,x_scale=1,max_nfev=80):
        t=np.array(t,float); k=np.ones(len(t))*np.array(x_scale,float); r=np.asarray(F(t),float); m=1e-2
        for _ in range(max_nfev):
            J=np.array([(np.asarray(F(t+k*1e-5*(np.arange(len(t))==i)))-r)/1e-5 for i in range(len(t))]).T; A=J.T@J; g=J.T@r
            d=np.linalg.solve(A+m*np.diag(np.diag(A)+1e-9),-g); y=t+k*d; q=np.asarray(F(y),float)
            if np.isfinite(q).all() and q@q<r@r: s=r@r-q@q; t,r=y,q; m=max(m/4,1e-9); 
            else: m*=5
            if m>1e9: break
        o.x=t; o.cost=r@r/2
# kare pikseli ↔ yerel (a, b) yer noktası (uydudan)
P=[((993.1,461.9),(-50.2,-37.3)),((1051.9,437.6),(-50.2,37.2)),((1196.3,486.3),(50.4,37.2)),((1140.6,519.4),(49.6,-37.2)),((1068.8,486.6),(0,-30)),((1025.9,453.6),(-44.8,-3.66)),((1036,452),(-44.8,3.66)),((1164.5,498),(45,3.66)),((1157.4,501),(45,-3.66)),((1147.8,521),(52.6,-35.7))]
uv=np.array([p[0] for p in P]); ab=np.array([p[1] for p in P])
def iz(t,X):
    f,yaw,pit,rol,cx,cy,cz=t; cyw,syw=np.cos(yaw),np.sin(yaw); fw=np.array([np.cos(pit)*cyw,np.cos(pit)*syw,np.sin(pit)]); r=np.array([syw,-cyw,0]); up=np.cross(r,fw)
    r2=r*np.cos(rol)+up*np.sin(rol); u2=-r*np.sin(rol)+up*np.cos(rol); d=X-np.array([cx,cy,cz]); z=d@fw; return np.c_[640+f*(d@r2)/z,360-f*(d@u2)/z]
X=np.c_[ab,np.zeros(len(ab))]; en=None
for f in (700,900,1200):
    for yaw in np.radians([40,70,100,130]):
        for R in (300,600): 
            t0=[f,yaw,-.35,0,-R*np.cos(yaw),-R*np.sin(yaw),R*.4]
            s=least_squares(lambda t:(iz(t,X)-uv).ravel(),t0,x_scale=[100,.1,.1,.1,100,100,50],max_nfev=150)
            if en is None or s.cost<en.cost: en=s
t=en.x; print('f %.0f yön %.1f eğim %.1f yatık %.1f konum %.0f %.0f %.0f'%(t[0],*np.degrees(t[1:4]),*t[4:]),'artık',np.round((iz(t,X)-uv),1).tolist())
np.save('C:/agridaoyun/ciktilar/ilce-video/taslicay/stat-kamera.npy',t)
def yer(u,v,h=0): # pikselin h kotundaki düzlemdeki yeri
    s=least_squares(lambda q:(iz(t,np.array([[q[0],q[1],h]]))[0]-[u,v]),[0,0]); return s.x
def boy(ub,vt,a,b): # (a,b) yerindeki düşeyde pikselin yüksekliği
    s=least_squares(lambda q:(iz(t,np.array([[a,b,q[0]]]))[0]-[ub,vt])[1:],[3]); return s.x[0]
if __name__=='__main__':
    print('direk boyu (52.6,-35.7):',boy(1151.3,495,52.6,-35.7),'tepe izi',iz(t,np.array([[52.6,-35.7,15.]])))
    for ad,u,v in (('KB duvar dip G',978,456.5),('KB duvar dip K',1043,426),('koyu dikdörtgen sol',1168,462),('koyu dik sağ',1186,467),('koyu dik alt sol',1171,464.5),('koyu dik alt sağ',1183,468.5),('siyah cisim güney',1165,532),('siyah cisim güney sol',1158,527),('küçük şey doğu',1199,484.5),('tribün ön alt sol',1101,449),('tribün ön alt sağ',1143,463),('tribün ön duvar dip çizgi',1121,456.5)): print(ad,np.round(yer(u,v),1))
