# Numarası verilen binaların yakın kareleri tek panoda. python araclar/mahalle-pano.py <klasör> <çıktı.jpg> no no …  (yeşil taban, turuncu dam, camgöbeği yol)
import sys,json,numpy as np
from PIL import Image,ImageDraw,ImageFont
def yazi(ad,b):
    for q in (ad+'.ttf','DejaVuSans-Bold.ttf' if ad.endswith('bd') else 'DejaVuSans.ttf'):
        try: return ImageFont.truetype(q,b)
        except OSError: pass
    return ImageFont.load_default(b)
K=sys.argv[1].rstrip('/')+'/';X0,Z0,_,_,PS=json.load(open(K+'kutu.json'));M=np.load(K+'moz.npy',mmap_mode='r');T=json.load(open(K+'taban.json'));Y=json.load(open(K+'yol-son.json'))['yollar'];f=yazi('arialbd',12);R=26;k=7.5;S=int(2*R*k);N=sys.argv[3:];C=4;P=Image.new('RGB',(C*(S+4),((len(N)+C-1)//C)*(S+4)))
for m,no in enumerate(N):
    if ',' in no: cx,cz=map(float,no.split(','))
    else:
        b=[b for b in T if str(b['no'])==no]
        if not b: continue
        q=np.array(b[0]['dam']).reshape(-1,2);cx,cz=q.mean(0)
    x0,z0=cx-R,cz-R;im=Image.fromarray(np.asarray(M[int((z0-Z0)*PS):int((z0-Z0+2*R)*PS),int((x0-X0)*PS):int((x0-X0+2*R)*PS)])).resize((S,S),Image.LANCZOS);d=ImageDraw.Draw(im);t=lambda p:[((p[i]-x0)*k,(p[i+1]-z0)*k) for i in range(0,len(p),2)]
    for y in Y:
        p=np.array(y['p']).reshape(-1,2)
        if p[:,0].max()<x0 or p[:,0].min()>x0+2*R or p[:,1].max()<z0 or p[:,1].min()>z0+2*R: continue
        for s in (-1,1):
            o=[]
            for i in range(len(p)): v=p[min(len(p)-1,i+1)]-p[max(0,i-1)];v=v/(np.hypot(*v) or 1);o+=[p[i][0]-v[1]*s*y['g']/2,p[i][1]+v[0]*s*y['g']/2]
            d.line(t(o),fill='#30e0ff',width=1)
    for b in T:
        q=t(b['p'])
        if not any(-60<u<S+60 and -60<v<S+60 for u,v in q): continue
        d.line(q+[q[0]],fill='#40ff40' if b['kat'] else 'white',width=1)
        if b['kat']: r=t(b['dam']);d.line(r+[r[0]],fill='#ffb000',width=1);u=sum(c[0] for c in q)/len(q);v=sum(c[1] for c in q)/len(q);d.text((u-14,v-6),f"{b['no']}.{b['kat']}",fill='white',font=f,stroke_width=2,stroke_fill='black')
    d.text((3,S-15),f"{cx:.0f},{cz:.0f}",fill='yellow',font=f,stroke_width=1,stroke_fill='black');P.paste(im,((m%C)*(S+4),(m//C)*(S+4)))
P.save(sys.argv[2],quality=85);print(P.size)
