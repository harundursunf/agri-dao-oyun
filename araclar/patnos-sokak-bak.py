# Bulunan sokakları uydu üstünde gösterir: python araclar/patnos-sokak-bak.py <çıktı.jpg> <piksel/m> x0 z0 x1 z1   pembe: haritadaki yol, sarı: kendiliğinden bulunan, yeşil: elle eklenen, beyaz: parça sınırı
import sys, json, os, importlib.util
from PIL import ImageDraw
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); s = importlib.util.spec_from_file_location('bak', KOK + '/araclar/patnos-bak.py'); bak = importlib.util.module_from_spec(s); s.loader.exec_module(bak)
cik, k = sys.argv[1], float(sys.argv[2]); x0, z0, x1, z1 = map(float, sys.argv[3:7]); im, _ = bak.kare(18, x0, z0, x1, z1, k); d = ImageDraw.Draw(im); P = lambda q: [((v[0] - x0) * k, (v[1] - z0) * k) for v in q]
for r in json.load(open(KOK + '/ornek/veri/patnos/sehir.json', encoding='utf8'))['yollar']: d.line(P(list(zip(r['p'][::2], r['p'][1::2]))), fill=(255, 90, 255), width=2)
PR = json.load(open(KOK + '/araclar/ilce/patnos/parca.json', encoding='utf8'))
for ad, r in PR.items(): # parça sınırı beyaz, adı ortasında
    q = r['p'] + r['p'][:1]
    if any(x0 < v[0] < x1 and z0 < v[1] < z1 for v in q): d.line(P(q), fill=(255, 255, 255), width=1)
    mx, mz = sum(v[0] for v in r['p']) / len(r['p']), sum(v[1] for v in r['p']) / len(r['p'])
    if x0 < mx < x1 and z0 < mz < z1: d.text(P([(mx, mz)])[0], ad, fill=(120, 220, 255), stroke_width=2, stroke_fill=(0, 0, 0))
    f = f'{KOK}/ciktilar/onbellek/patnos/sokak/{ad}-bulunan.json'
    if not os.path.exists(f): continue
    for i, q in enumerate(json.load(open(f))):
        if any(x0 < v[0] < x1 and z0 < v[1] < z1 for v in q['p']): d.line(P(q['p']), fill=(60, 255, 60) if q.get('el') else (255, 235, 0), width=2)
for g in range(int(x0 // 50 + 1) * 50, int(x1), 50): d.line([((g - x0) * k, 0), ((g - x0) * k, 6)], fill='#fff'); d.text(((g - x0) * k + 2, 1), str(g), fill='#ff0', stroke_width=1, stroke_fill='#000')
for g in range(int(z0 // 50 + 1) * 50, int(z1), 50): d.line([(0, (g - z0) * k), (6, (g - z0) * k)], fill='#fff'); d.text((2, (g - z0) * k + 1), str(g), fill='#ff0', stroke_width=1, stroke_fill='#000')
im.save(cik, quality=85); print(cik, im.size)
