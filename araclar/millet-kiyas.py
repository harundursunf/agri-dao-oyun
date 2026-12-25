# Stüdyo görüntüsünü video karesiyle yan yana koyar (yalnız denetim; ciktilar/ git'e girmez): python araclar/millet-kiyas.py <etiket> <kare klasörü> <çıktı.jpg> <açı> …
import sys,os
from PIL import Image,ImageDraw
e,k,c,*A=sys.argv[1:];W,H=760,428;im=Image.new('RGB',(W*2,H*len(A)));D=ImageDraw.Draw(im)
for i,a in enumerate(A):
    im.paste(Image.open(f'ciktilar/millet/{e}-{a}.jpg').resize((W,H),Image.LANCZOS),(0,i*H));v=f'{k}/{a}.jpg'
    if os.path.exists(v): im.paste(Image.open(v).convert('RGB').resize((W,H),Image.LANCZOS),(W,i*H))
    D.text((6,i*H+4),a,fill='yellow')
im.save(c,quality=86)
