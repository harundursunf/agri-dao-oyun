# Patnos'un Esri karesi, üstünde binalar ve yollar. Dünya eksenli, kuzey yukarı.
#   python araclar/patnos-bak.py <çıktı.jpg> <piksel/m> x0 z0 x1 z1 [Z=18] [ms] [bina] [yol] [no] [bos]
#   ms: hazır (Microsoft+OSM) ham taban, yeşil · bina: kurulu mahalle binaları, camgöbeği, kat ve no · yol: pembe eksen · no: yol numarası
# KAY: haritanın/oyunun Esri karesine göre kayması (m): okunan koordinat doğrudan oyun koordinatıdır.
import sys, math, json, os, re, glob
from PIL import Image, ImageDraw
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); t = open(KOK + '/araclar/ilce/patnos.mjs', encoding='utf8').read()
V = {k: float(re.search(k + r':\s*([\d.]+)', t).group(1)) for k in ('lat0', 'lon0', 'mlat', 'mlon')}
KAY = (0, 0)
def kare(Z, x0, z0, x1, z1, s, kay=KAY, kaynak='esri'):
    n = 256 * 2 ** Z
    def mer(x, z):
        q = math.sin(math.radians(V['lat0'] - (z + kay[1]) / V['mlat'])); return (V['lon0'] + (x + kay[0]) / V['mlon'] + 180) / 360 * n, (.5 - math.log((1 + q) / (1 - q)) / (4 * math.pi)) * n
    ax, ay = mer(x0, z0); bx, by = mer(x1, z1); a, b, c, d = int(ax // 256), int(ay // 256), int(bx // 256), int(by // 256); T = Image.new('RGB', ((c - a + 1) * 256, (d - b + 1) * 256)); yok = 0
    for y in range(b, d + 1):
        for x in range(a, c + 1):
            try: T.paste(Image.open(f'{KOK}/ciktilar/mahalle/karo/{kaynak}/{Z}-{x}-{y}.jpg').convert('RGB').resize((256, 256)), ((x - a) * 256, (y - b) * 256))
            except OSError: yok += 1
    return T.resize((round((x1 - x0) * s), round((z1 - z0) * s)), Image.BICUBIC, box=(ax - a * 256, ay - b * 256, bx - a * 256, by - b * 256)), yok
if __name__ == '__main__':
    cik, s = sys.argv[1], float(sys.argv[2]); x0, z0, x1, z1 = map(float, sys.argv[3:7]); ne = sys.argv[7:]; Z = next((int(a[2:]) for a in ne if a.startswith('Z=')), 18); im, yok = kare(Z, x0, z0, x1, z1, s, kaynak=next((a[7:] for a in ne if a.startswith('kaynak=')), 'esri')); d = ImageDraw.Draw(im)
    P = lambda q: [((q[i] - x0) * s, (q[i + 1] - z0) * s) for i in range(0, len(q), 2)]; ic = lambda q: any(x0 - 20 < q[i] < x1 + 20 and z0 - 20 < q[i + 1] < z1 + 20 for i in range(0, len(q), 2))
    if 'ms' in ne:
        for b in json.load(open(KOK + '/ciktilar/onbellek/patnos/bina-ham.json')):
            if ic(b['p']): d.line(P(b['p'] + b['p'][:2]), fill=(255, 200, 0) if b['osm'] else (60, 255, 60), width=1)
    if 'bina' in ne:
        for f in glob.glob(KOK + '/ornek/veri/patnos/mahalle/*.json'):
            J = json.load(open(f, encoding='utf8'))
            for q in (J.get('parcalar', []) if isinstance(J, dict) else []):
                for b in q.get('binalar', []):
                    if b.get('p') and ic(b['p']): d.line(P(b['p'] + b['p'][:2]), fill=(0, 255, 255), width=1); d.text(P(b['p'][:2])[0], f"{b.get('kat', '')}", fill=(255, 255, 0))
    if 'yol' in ne:
        for i, r in enumerate(json.load(open(KOK + '/ornek/veri/patnos/sehir.json', encoding='utf8'))['yollar']):
            if ic(r['p']) or len(r['p']) < 9: d.line(P(r['p']), fill={'ana': (255, 40, 40), 'ara': (255, 170, 0), 'toprak': (160, 224, 96)}.get(r['s'], (255, 90, 255)), width=1)
            if 'no' in ne and ic(r['p']): m = len(r['p']) // 4 * 2; d.text(P(r['p'][m:m + 2])[0], str(i), fill=(255, 255, 255), stroke_width=1, stroke_fill=(0, 0, 0))
    adim = 500 if x1 - x0 > 2500 else 100 if x1 - x0 > 250 else 50
    for g in range(math.ceil(x0 / adim) * adim, int(x1) + 1, adim): d.line([((g - x0) * s, 0), ((g - x0) * s, 8)], fill='#fff'); d.text(((g - x0) * s + 2, 1), str(g), fill='#ff0', stroke_width=1, stroke_fill='#000')
    for g in range(math.ceil(z0 / adim) * adim, int(z1) + 1, adim): d.line([(0, (g - z0) * s), (8, (g - z0) * s)], fill='#fff'); d.text((2, (g - z0) * s + 1), str(g), fill='#ff0', stroke_width=1, stroke_fill='#000')
    im.save(cik, quality=88); print(cik, im.size, 'eksik karo', yok)
