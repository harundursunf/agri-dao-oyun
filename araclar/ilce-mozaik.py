# İlçe uydu mozaiği: python araclar/ilce-mozaik.py <ilçe> <Z> x0 z0 x1 z1 <piksel/m> <çıktı> [yollar]
# Dünya eksenli (kuzey yukarı); son bağımsız değişken 'yollar' ise ornek/veri/<ilçe>/sehir.json üstüne çizilir. Izgara 500 m.
import sys, math, json, os, re
import numpy as np
from PIL import Image, ImageDraw
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ad, Z = sys.argv[1], int(sys.argv[2]); x0, z0, x1, z1, s = map(float, sys.argv[3:8]); cikti = sys.argv[8]; ust = sys.argv[9:]
t = open(os.path.join(KOK, 'araclar/ilce', ad + '.mjs'), encoding='utf8').read()
V = {k: float(re.search(k + r':\s*([\d.]+)', t).group(1)) for k in ('lat0', 'lon0', 'mlat', 'mlon')}
n = 256 * 2 ** Z
def mer(x, z):
    q = math.sin(math.radians(V['lat0'] - z / V['mlat'])); return (V['lon0'] + x / V['mlon'] + 180) / 360 * n, (.5 - math.log((1 + q) / (1 - q)) / (4 * math.pi)) * n
ax, ay = mer(x0, z0); bx, by = mer(x1, z1); tx0, ty0, tx1, ty1 = int(ax // 256), int(ay // 256), int(bx // 256), int(by // 256)
T = Image.new('RGB', ((tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256)); yok = 0
for y in range(ty0, ty1 + 1):
    for x in range(tx0, tx1 + 1):
        f = os.path.join(KOK, f'ciktilar/mahalle/karo/bing/{Z}-{x}-{y}.jpg')
        try: T.paste(Image.open(f).convert('RGB').resize((256, 256)), ((x - tx0) * 256, (y - ty0) * 256))
        except Exception: yok += 1
W, H = round((x1 - x0) * s), round((z1 - z0) * s)
R = T.resize((W, H), Image.LANCZOS, box=(ax - tx0 * 256, ay - ty0 * 256, bx - tx0 * 256, by - ty0 * 256))
if cikti.endswith('.npy'): np.save(cikti, np.asarray(R))
else:
    d = ImageDraw.Draw(R); p = lambda x, z: ((x - x0) * s, (z - z0) * s)
    if 'yollar' in ust:
        S = json.load(open(os.path.join(KOK, 'ornek/veri', ad, 'sehir.json'), encoding='utf8'))
        for q in S['dereler']: d.line([p(*q['p'][i:i + 2]) for i in range(0, len(q['p']), 2)], fill='#30c0ff', width=2)
        for q in S['yollar']: d.line([p(*q['p'][i:i + 2]) for i in range(0, len(q['p']), 2)], fill={'ana': '#ff3030', 'ara': '#ffb000', 'yaya': '#ff40ff', 'toprak': '#a0e060'}.get(q['s'], '#ffff40'), width=3 if q['s'] == 'ana' else 2 if q['s'] == 'ara' else 1)
    adim = 500 if x1 - x0 > 2500 else 100
    for g in range(math.ceil(x0 / adim) * adim, int(x1) + 1, adim): d.line([p(g, z0), p(g, z1)], fill='#ffffff60'); d.text((p(g, z0)[0] + 2, 2), str(g), fill='#ffff00')
    for g in range(math.ceil(z0 / adim) * adim, int(z1) + 1, adim): d.line([p(x0, g), p(x1, g)], fill='#ffffff60'); d.text((2, p(x0, g)[1] + 2), str(g), fill='#ffff00')
    R.save(cikti, quality=88)
print('mozaik', W, H, 'eksik karo', yok)
