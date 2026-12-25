# Video karesi ile modülün önizlemesini aynı kameradan yan yana koyar: python araclar/taslicay-carsi-kars.py <a72|a78|a80|b30> [x,y,en,boy,kat]
import sys, math, subprocess, os, numpy as np; from PIL import Image
K='C:/agridaoyun/ciktilar/ilce-video/taslicay/carsi-'; a=sys.argv[1]; t=np.load(K+f'kam-{a}.npy'); d=300; y,p=t[1],t[2]
k='%.1f,%.1f,%.1f,%.1f,%.1f,%.1f,%.1f'%(t[4],t[6],t[5],t[4]+d*math.cos(y)*math.cos(p),t[6]-d*math.sin(y)*math.cos(p),t[5]+d*math.sin(p),2*math.degrees(math.atan(360/t[0])))
subprocess.run(['node','araclar/taslicay-carsi-ciz.mjs','v'+a,k],env={**os.environ,'BOY':'1280x720'},check=True,cwd='C:/agridaoyun')
A=Image.open(K+a+'.jpg').convert('RGB'); B=Image.open(K+f'ciz-v{a}.png').rotate(-math.degrees(t[3]) if len(sys.argv)<9 else 0)
if len(sys.argv)>2: x,yy,w,h,s=map(int,sys.argv[2].split(',')); A,B=[q.crop((x,yy,x+w,yy+h)).resize((w*s,h*s),Image.BICUBIC) for q in (A,B)]
o=Image.new('RGB',(A.width,A.height*2+4)); o.paste(A,(0,0)); o.paste(B,(0,A.height+4)); o.save(K+'kars.jpg',quality=90); print(o.size)
