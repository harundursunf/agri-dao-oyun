# Tek karelik çizim kaybı: her 12x12 parça için komşu iki karede (±R kayma) en iyi eş aranır. İkisinde de eşi yoksa o parça yalnız bu karede var demektir.
import subprocess,sys
import numpy as np
from concurrent.futures import ProcessPoolExecutor
W,H,B,R=180,324,12,9
def blk(x): return x.reshape(H//B,B,W//B,B).mean((1,3))
def es(a,b): # a'nın her parçasının b'deki en küçük farkı
    p=np.pad(b,R,mode='edge'); en=np.full((H//B,W//B),1e9,np.float32)
    for dy in range(2*R+1):
        for dx in range(2*R+1): np.minimum(en,blk(np.abs(a-p[dy:dy+H,dx:dx+W])),out=en)
    return en
def bak(v):
    d=subprocess.run(['ffmpeg','-nostdin','-v','error','-i',v,'-vf',f'scale={W}:{H}:flags=area','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True).stdout
    a=np.frombuffer(d,np.uint8).reshape(-1,H,W).astype(np.float32); s=[]
    ileri=[es(a[i],a[i+1]) for i in range(len(a)-1)]; geri=[es(a[i],a[i-1]) for i in range(1,len(a))]
    for i in range(1,len(a)-1):
        p=np.minimum(ileri[i],geri[i-1])[1:-1,1:-1]; y,x=np.unravel_index(p.argmax(),p.shape); s.append((round(float(p.max()),1),int((p>12).sum()),i,int((x+1)*B*6),int((y+1)*B*5.93)))
    s.sort(reverse=True); return '/'.join(v.split('/')[-2:]),s[:3]
if __name__=='__main__':
    with ProcessPoolExecutor(5) as h:
        for ad,s in h.map(bak,sys.argv[1:]): print(f'{ad:34}',' '.join(f'[{q[0]} {q[1]}parça k{q[2]} ({q[3]},{q[4]})]' for q in s),flush=True)
