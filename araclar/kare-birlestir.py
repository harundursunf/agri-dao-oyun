# python araclar/kare-birlestir.py <çıktı.jpg> <kare1> <kare2> … — görüntüleri iki sütunlu tek resimde birleştirir (yan yana bakmak için)
import sys
from PIL import Image
c, *f = sys.argv[1:]
g = [Image.open(x).convert('RGB') for x in f]
w, h = 960, round(960 * g[0].height / g[0].width)
W = Image.new('RGB', (w * min(2, len(g)), h * ((len(g) + 1) // 2)))
for i, x in enumerate(g): W.paste(x.resize((w, h)), ((i % 2) * w, (i // 2) * h))
W.save(c, quality=88)
