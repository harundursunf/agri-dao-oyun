# Tutak'ın yeni uydu görüntüsü (Esri, 2023-04-19) üstünde kurulu binalar ve yollar.
#   python araclar/tutak-yeni-bak.py bak <çıktı.jpg> <piksel/m> x0 z0 x1 z1 [bos]     'bos': çizgisiz
#   python araclar/tutak-yeni-bak.py kayma                                            Bing ile Esri arasındaki yer kaymasını ölçer
# Dünya eksenli, kuzey yukarı. KAY: Esri'nin Bing'e göre kayması (m); çizimde geri alınır, okunan koordinat doğrudan oyun koordinatıdır.
import sys, math, json, glob, os
import numpy as np
from PIL import Image, ImageDraw
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LAT0, LON0, MLAT, MLON = 39.539, 42.773, 111026, 85965
KAY = (-1.5, 1.0)
DAM = (-0.17, -0.13) # bu görüntüde damın tabana göre kayması (m / m yükseklik)
def kare(kay, Z, x0, z0, x1, z1, s, k=(0, 0)):
    n = 256 * 2 ** Z
    def mer(x, z):
        q = math.sin(math.radians(LAT0 - (z + k[1]) / MLAT)); return (LON0 + (x + k[0]) / MLON + 180) / 360 * n, (.5 - math.log((1 + q) / (1 - q)) / (4 * math.pi)) * n
    ax, ay = mer(x0, z0); bx, by = mer(x1, z1); a, b, c, d = int(ax // 256), int(ay // 256), int(bx // 256), int(by // 256)
    T = Image.new('RGB', ((c - a + 1) * 256, (d - b + 1) * 256)); yok = 0
    for y in range(b, d + 1):
        for x in range(a, c + 1):
            try: T.paste(Image.open(f'{KOK}/ciktilar/mahalle/karo/{kay}/{Z}-{x}-{y}.jpg').convert('RGB').resize((256, 256)), ((x - a) * 256, (y - b) * 256))
            except OSError: yok += 1
    return T.resize((round((x1 - x0) * s), round((z1 - z0) * s)), Image.BICUBIC, box=(ax - a * 256, ay - b * 256, bx - a * 256, by - b * 256)), yok
def kenar(im):
    g = np.asarray(im.convert('L'), float); gy, gx = np.gradient(g); m = np.hypot(gx, gy); m = np.minimum(m, np.percentile(m, 97)); m -= m.mean(); w = np.hanning(m.shape[0])[:, None] * np.hanning(m.shape[1]); return m * w
if sys.argv[1] == 'kayma':
    S = []
    for cx, cz in [(-250, -100), (-500, 50), (250, 60), (450, 40), (-600, 50), (-1250, -120), (100, -650), (-150, -650), (-200, -300), (-700, 400), (-100, 600), (400, 360), (300, -200), (-400, -480), (-850, -900), (-1550, 420)]:
        A, y1 = kare('bing', 19, cx - 110, cz - 110, cx + 110, cz + 110, 2); B, y2 = kare('esri', 18, cx - 110, cz - 110, cx + 110, cz + 110, 2)
        if y1 + y2: print(cx, cz, 'eksik', y1, y2); continue
        F = np.fft.ifft2(np.conj(np.fft.fft2(kenar(A))) * np.fft.fft2(kenar(B))).real; F = np.fft.fftshift(F); h, w = F.shape; Q = F[h // 2 - 30:h // 2 + 31, w // 2 - 30:w // 2 + 31]
        j, i = np.unravel_index(Q.argmax(), Q.shape); z = (Q.max() - Q.mean()) / Q.std(); S.append(((i - 30) / 2, (j - 30) / 2, z)); print(cx, cz, 'kayma m', S[-1][0], S[-1][1], 'tepe', round(z, 1))
    G = [q for q in S if q[2] > 5]; print('ortanca', np.median([q[0] for q in G]), np.median([q[1] for q in G]), len(G))
else:
    cik, s = sys.argv[2], float(sys.argv[3]); x0, z0, x1, z1 = map(float, sys.argv[4:8]); im, yok = kare('esri', 18, x0, z0, x1, z1, s, KAY); d = ImageDraw.Draw(im); p = lambda q: [((q[i] - x0) * s, (q[i + 1] - z0) * s) for i in range(0, len(q), 2)]
    if 'bos' not in sys.argv:
        for f in sorted(glob.glob(f'{KOK}/ornek/veri/tutak/mahalle/*.json')):
            if f.endswith('index.json'): continue
            J = json.load(open(f, encoding='utf8'))
            if not isinstance(J, dict): continue
            for q in J.get('sokaklar', []):
                if q.get('p'): d.line(p(q['p']), fill='#ff50ff', width=1)
            for P in J.get('parcalar', []):
                for b in P['binalar']:
                    # dosyadaki köşe Bing'deki damdır; taban = dam − eğiklik (yalnız kuzeye). Yeşil taban; 'dam' yazılırsa turuncu: bu görüntüde damın beklenen yeri
                    h = b['kat'] * 3; bp = [v - (0.46 * h if i % 2 and not b.get('zeminde') else 0) for i, v in enumerate(b['p'])]
                    q = p(bp); d.line(q + q[:1], fill='#30ff60', width=2)
                    if 'dam' in sys.argv: r = p([v + DAM[i % 2] * h for i, v in enumerate(bp)]); d.line(r + r[:1], fill='#ff9020', width=1)
                    cx, cz = sum(u for u, _ in q) / len(q), sum(v for _, v in q) / len(q)
                    if 0 < cx < im.width and 0 < cz < im.height: d.text((cx - 3, cz - 5), str(b['kat']) + ('' if s < 3 else ' ' + str(b.get('id', b.get('no', '')))), fill='#ffff00', stroke_width=1, stroke_fill='#000')
    adim = 20 if (x1 - x0) <= 260 else 100
    for g in range(math.ceil(x0 / adim) * adim, int(x1) + 1, adim): u = (g - x0) * s; d.line([(u, 0), (u, 7)], fill='#fff'); d.text((u + 2, 6), str(g), fill='#0ff', stroke_width=1, stroke_fill='#000')
    for g in range(math.ceil(z0 / adim) * adim, int(z1) + 1, adim): v = (g - z0) * s; d.line([(0, v), (7, v)], fill='#fff'); d.text((9, v - 6), str(g), fill='#0ff', stroke_width=1, stroke_fill='#000')
    im.save(cik, quality=90); print(cik, im.size, 'eksik karo', yok)
