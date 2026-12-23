# Uzak ağaç atlası: ciktilar/agac/uzak-<tür>-<sıra>-<kış>.png (araclar/agac-uzak.mjs) → ornek/varlik/doku/agac_uzak.webp (2048×1024) ve doku/512/ kopyası (1024×512). Hücreler agac-bicim.js UZAK ile aynı.
import os,sys,numpy as np
from PIL import Image
sys.path.insert(0,'C:/agridaoyun/araclar');import importlib;tasir=importlib.import_module('agac-yaprak').tasir
C='C:/agridaoyun/ciktilar/agac/';K='C:/agridaoyun/ornek/varlik/doku/'
H=[[(i*128,512,128,512) for i in range(4)],[(512+i*256,512,256,256) for i in range(2)],[(i*256,0,256,256) for i in range(4)],[(i*256,256,256,256) for i in range(4)]]
A=Image.new('RGBA',(2048,1024),(0,0,0,0))
for t,L in enumerate(H):
    for i,(x,y,w,h) in enumerate(L):
        for k in (0,1):
            m=np.asarray(Image.open(f'{C}uzak-{t}-{i}-{k}.png'),float);al=m[...,3:]/255;p=np.dstack([m[...,:3]*al,m[...,3:]]).reshape(h,4,w,4,4).mean((1,3));a=p[...,3:]  # örtme oranıyla küçült
            c=np.where(a>1,p[...,:3]*255/np.maximum(a,1),0);A.paste(tasir(Image.fromarray(np.clip(np.dstack([c,np.clip(a*(1.3 if k else 1.15),0,255)]),0,255).astype('uint8'),'RGBA'),24),(x+k*1024,y))
A.save(K+'agac_uzak.webp',quality=88,alpha_quality=95,method=6,exact=True);A.resize((1024,512),Image.LANCZOS).save(K+'512/agac_uzak.webp',quality=88,alpha_quality=95,method=6,exact=True)
print([os.path.getsize(K+d+'agac_uzak.webp')//1024 for d in ('','512/')],'KB')
