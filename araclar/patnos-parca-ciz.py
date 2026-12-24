# Parça sınırlarını uydunun üstüne çizer: python araclar/patnos-parca-ciz.py <çıktı.jpg> [parca.json yolu]
import json, sys, os
from importlib import import_module
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); B = import_module('patnos-bak'); from PIL import ImageDraw
c = sys.argv[1]; f = sys.argv[2] if len(sys.argv) > 2 else B.KOK + '/araclar/ilce/patnos/parca.json'; X, Z, K = -3850, -2950, .22; im, _ = B.kare(17 if False else 18, X, Z, 3850, 4330, K); d = ImageDraw.Draw(im); R = [(255, 80, 80), (80, 255, 80), (90, 170, 255), (255, 230, 60), (255, 120, 255), (60, 255, 255), (255, 160, 50)]
for i, (ad, q) in enumerate(json.load(open(f, encoding='utf8')).items()):
    p = [((x - X) * K, (z - Z) * K) for x, z in q['p']]; d.line(p + [p[0]], fill=R[i % 7], width=2); xs = [a for a, _ in p]; zs = [b for _, b in p]; d.text(((min(xs) + max(xs)) / 2 - 20, (min(zs) + max(zs)) / 2 - 5), ad.replace('kuzey', 'k').replace('guney', 'g').replace('dogu', 'd').replace('bati', 'b').replace('merkez', 'm'), fill=(255, 255, 255), stroke_width=2, stroke_fill=(0, 0, 0))
im.save(c, quality=86)
