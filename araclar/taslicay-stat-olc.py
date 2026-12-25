# Taşlıçay ilçe stadı: uydudan yerel çerçevede (a uzun eksen güneydoğuya, b kuzeydoğuya) renk kesitleri.
# Önce: python araclar/ilce-mozaik.py taslicay 19 -400 -640 -195 -440 10 ciktilar/ilce-video/taslicay/stat-olc.npy  sonra: python araclar/taslicay-stat-olc.py
import numpy as np
from PIL import Image
O='C:/agridaoyun/ciktilar/ilce-video/taslicay/'
I=np.load(O+'stat-olc.npy').astype(float); S=10; X0,Z0=-400,-640
M=np.array([-304.6,-539.7]); U=np.array([.6635,.7482]); N=np.array([.7482,-.6635])
def al(a,b):
    p=M+U*a+N*b; x=(p[0]-X0)*S; y=(p[1]-Z0)*S; i,j=int(round(y)),int(round(x)); return I[max(0,i-1):i+2,max(0,j-1):j+2].mean((0,1))
def sinif(c):
    r,g,b=c; t=c.sum()/3
    if g>r*1.25 and g>b*1.1: return 'c'
    if r>g*1.22 and r<150: return 't'
    if t<45: return 'k'
    if t>150: return 'B' if r>b*1.08 else 'W'
    return '.'
print('b: -46 … +56, adım 0,5')
for a in range(-66,68,4): print(f'{a:4d}',''.join(sinif(al(a,b)) for b in np.arange(-46,56,.5)))
# yassı şerit: yerel çerçevede dik görüntü (10 piksel/m)
H=np.zeros((1120,1500,3),np.uint8)
for i in range(H.shape[0]):
    b=62-i/10; a=np.arange(1500)/10-75; X=((M[0]+U[0]*a+N[0]*b)-X0)*S; Z=((M[1]+U[1]*a+N[1]*b)-Z0)*S; X=np.clip(X.round().astype(int),0,I.shape[1]-1); Z=np.clip(Z.round().astype(int),0,I.shape[0]-1); H[i]=I[Z,X]
Image.fromarray(H).save(O+'stat-duz.png')
