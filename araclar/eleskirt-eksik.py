# Eleşkirt kasaba parçası için ilk düzeltme dosyası: python araclar/eleskirt-eksik.py <parça>  → araclar/ilce/eleskirt/komut/<parça>-eksik.txt
#  1) kat: damın kuzeyindeki koyu şeritten (araclar/eleskirt-dam.py, 8 kata kadar); otomatik ölçüm 4 katta kesiyor
#  2) e: haritadaki kayık yola taştığı için baştan atılmış hazır tabanlar, yol uydudan ölçüldükten sonra yola girmiyorsa geri eklenir
import sys, json, math, os, gzip
import numpy as np
from PIL import Image, ImageDraw
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ad = sys.argv[1]; K = os.path.join(KOK, 'ciktilar/mahalle/eleskirt', ad); O = os.path.join(KOK, 'ciktilar/onbellek/eleskirt')
B = json.load(open(os.path.join(K, 'bina-son.json'))); S = np.array(B['sinir'], float).reshape(-1, 2); kayit = json.load(open(os.path.join(O, 'dam-kat.json')))
M = np.load(os.path.join(K, 'moz.npy'), mmap_mode='r'); X0, Z0, X1, Z1, PS = json.load(open(os.path.join(K, 'kutu.json')))
def ic(x, z, p):
    c = False; n = len(p)
    for i in range(n):
        a, b = p[i], p[i - 1]
        if (a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c
alan = lambda p: abs(sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))) / 2
def ornek(p, n=11):
    q = np.array(p); a, b = q.min(0), q.max(0); return [(x, z) for x in np.linspace(a[0], b[0], n) for z in np.linspace(a[1], b[1], n) if ic(x, z, p)]
with gzip.open(os.path.join(O, 'ms/tr-122111120-dam.csv.gz'), 'rt', encoding='utf8') as f: son = f.readlines()[-len(kayit):]
D = []
for l, (cx, cz, k) in zip(son, kayit):
    if not (X0 < cx < X1 and Z0 < cz < Z1): continue
    p = [((a - 42.675) * 85642, -(b - 39.8) * 111031) for a, b in json.loads(l)['geometry']['coordinates'][0][:-1]]; mx, mz = sum(v[0] for v in p) / len(p), sum(v[1] for v in p) / len(p); D.append((p, k, mx, mz))
V = [(b, np.array(b['p'], float).reshape(-1, 2).tolist()) for b in B['binalar']]; kat, ekle, yolda = [], [], []
Y = [(np.array(y['p'], float).reshape(-1, 2), y['g'] / 2) for y in json.load(open(os.path.join(K, 'yol-son.json')))['yollar']]
def yolGir(p, k): # tabanın yol içinde kalan payı
    q = ornek([(x + 1.38 * k, z + .07 * k) for x, z in p]); n = 0
    for x, z in q:
        for P, g in Y:
            if (abs(P[:, 0] - x).min() > 90 and abs(P[:, 1] - z).min() > 90): continue
            a, d = P[:-1], P[1:] - P[:-1]; t = np.clip(((x - a[:, 0]) * d[:, 0] + (z - a[:, 1]) * d[:, 1]) / np.maximum((d ** 2).sum(1), 1e-9), 0, 1)
            if np.hypot(a[:, 0] + d[:, 0] * t - x, a[:, 1] + d[:, 1] * t - z).min() < g - .2: n += 1; break
    return n / max(1, len(q))
def renk(p):
    q = [((x - X0) * PS, (z - Z0) * PS) for x, z in p]; a = [max(0, int(min(v[i] for v in q))) for i in (0, 1)]; b = [int(max(v[i] for v in q)) + 1 for i in (0, 1)]; F = np.asarray(M[a[1]:b[1], a[0]:b[0]])
    im = Image.new('L', (F.shape[1], F.shape[0])); ImageDraw.Draw(im).polygon([(x - a[0], z - a[1]) for x, z in q], fill=1); m = np.asarray(im) > 0; return np.median(F[m], 0) if m.sum() > 9 else np.array([128, 128, 128])
for b, p in V: # ölçülmüş binanın katı
    if b['no'] >= 1000 or not str(b.get('id', '')).startswith('m'): continue
    mx, mz = sum(v[0] for v in p) / len(p), sum(v[1] for v in p) / len(p); e = min(D, key=lambda q: math.hypot(q[2] - mx, q[3] - mz), default=None)
    if e and math.hypot(e[2] - mx, e[3] - mz) < 2.5 and e[1] != b['kat']: kat.append(f"{b['no']}:{e[1]}")
for p, k, mx, mz in D:
    A = alan(p)
    if A < 18 or not ic(mx, mz, S.tolist()): continue
    q = ornek(p); dolu = sum(any(ic(x, z, v) for _, v in V if abs(v[0][0] - x) < 90 and abs(v[0][1] - z) < 90) for x, z in q) / max(1, len(q))
    if dolu > .25: continue
    g = yolGir(p, k); s = ' '.join(f'{x:.1f},{z:.1f}' for x, z in p)
    if g > .15: yolda.append(f'// yola giriyor (%{g * 100:.0f}), eklenmedi: {k} kat {A:.0f} m² {mx:.0f},{mz:.0f}'); continue
    r = renk(p); en = [math.dist(p[i], p[i - 1]) for i in range(len(p))]; uz = max(en) ** 2 / A
    ekle.append(f"e {k} {'k' if r[0] > r[1] * 1.22 else 'd' if A < 34 or (r[0] > r[2] * 1.12 and r.mean() < 170) else 'b' if uz > 2.6 else 'k'} {s}")
with open(os.path.join(KOK, 'araclar/ilce/eleskirt/komut', ad + '-eksik.txt'), 'w', encoding='utf8', newline='\n') as f: f.write('\n'.join([f'// {ad}: araclar/eleskirt-eksik.py üretti', 'kare 0 0 1'] + ['kat ' + ' '.join(kat[i:i + 14]) for i in range(0, len(kat), 14)] + ekle + yolda) + '\n')
print(ad, 'kat düzeltilen', len(kat), '· geri eklenen', len(ekle), '· yola girdiği için eklenmeyen', len(yolda))
