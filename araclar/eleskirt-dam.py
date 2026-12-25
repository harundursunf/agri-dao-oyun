# Eleşkirt'in uydusunda hazır (Microsoft) taban, damla birlikte görünen doğu duvarını da kapsıyor: yüksek binanın tabanı 4–6 m doğuya, sokağın üstüne taşıyordu.
# Kat, damın kuzeyindeki koyu şeritten okunur (kat başına 2,13 m); doğu kenarları kat × 1,38 m batıya çekilip gerçek dam bırakılır.
#   python araclar/eleskirt-dam.py      → ciktilar/onbellek/eleskirt/ms/tr-122111120-dam.csv.gz (ilçe ayarındaki msBina bunu okur) ve dam-kat.json
# Önce karolar: node araclar/ilce-uydu.mjs eleskirt 19 -1120 -2000 1900 1450. Karosu olmayan binada 1 kat sayılır.
import sys, json, math, os, gzip, functools
import numpy as np
from PIL import Image, ImageDraw
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O = os.path.join(KOK, 'ciktilar/onbellek'); K = os.path.join(KOK, 'ciktilar/mahalle/karo/bing')
LAT0, LON0, MLAT, MLON = 39.8, 42.675, 111031, 85642; KUTU = (-2800, -2500, 3300, 2100); GOLGE, KAT, EGIK = 0.71, 3.0, 0.46
N = 256 * 2 ** 19; PX = 360 / N * MLON # bir uydu pikseli kaç metre
def mer(x, z):
    q = math.sin(math.radians(LAT0 - z / MLAT)); return (LON0 + x / MLON + 180) / 360 * N, (.5 - math.log((1 + q) / (1 - q)) / (4 * math.pi)) * N
@functools.lru_cache(maxsize=90)
def karo(a, b):
    try: return np.asarray(Image.open(os.path.join(K, f'19-{a}-{b}.jpg')).convert('RGB').resize((256, 256)))
    except Exception: return None
def kes(i0, j0, i1, j1):
    R = np.zeros((j1 - j0, i1 - i0, 3), np.uint8); eksik = False
    for b in range(j0 >> 8, ((j1 - 1) >> 8) + 1):
        for a in range(i0 >> 8, ((i1 - 1) >> 8) + 1):
            T = karo(a, b)
            if T is None: eksik = True; continue
            x0, y0, x1, y1 = max(i0, a * 256), max(j0, b * 256), min(i1, a * 256 + 256), min(j1, b * 256 + 256)
            R[y0 - j0:y1 - j0, x0 - i0:x1 - i0] = T[y0 - b * 256:y1 - b * 256, x0 - a * 256:x1 - a * 256]
    return None if eksik else R
def alan(p): return abs(sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))) / 2
def serit(p): # damın kuzey kenarından kuzeye uzanan koyu boy (m)
    q = [mer(*v) for v in p]; pay = int(24 / PX); i0, j0 = int(min(v[0] for v in q)) - 6, int(min(v[1] for v in q)) - pay; i1, j1 = int(max(v[0] for v in q)) + 6, int(max(v[1] for v in q)) + 6
    F = kes(i0, j0, i1, j1)
    if F is None: return None
    F = F.astype(np.float32); L = .3 * F[..., 0] + .59 * F[..., 1] + .11 * F[..., 2]; im = Image.new('L', (i1 - i0, j1 - j0)); ImageDraw.Draw(im).polygon([(a - i0, b - j0) for a, b in q], fill=1); m = np.asarray(im).astype(bool)
    koyu = (L < 62) & ~((F[..., 1] > F[..., 0] * 1.35) & (F[..., 1] > 48)); v = []
    for i in range(m.shape[1]):
        ys = np.nonzero(m[:, i])[0]
        if not len(ys): continue
        y, t, son, bos, bas = ys[0] - 1, 0, 0, 0, None
        while y - t >= 0:
            if koyu[y - t, i]: son = t + 1; bos = 0; bas = t if bas is None else bas
            else:
                bos += 1
                if (bas is None and t * PX > 1.6) or (bas is not None and bos * PX > .8): break
            t += 1
        v.append(son * PX)
    return float(np.percentile(v, 60)) if len(v) > 8 else None
def kati(p):
    g, A = serit(p), alan(p)
    if g is None: return 1
    k = max(1, round(g / (GOLGE * KAT) + .05)); return 1 if A < 55 else min(k, 2) if A < 120 else min(k, 4) if A < 200 else min(k, 8)
def dam(p, t): # doğuya bakan kenarlar t metre batıya; köşeler yeni kenarların kesişimi
    p = [v for i, v in enumerate(p) if math.dist(v, p[i - 1]) > .05]; n = len(p); yon = sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(n)); S = 1 if yon > 0 else -1; E = []
    for i in range(n):
        a, b = p[i], p[(i + 1) % n]; dx, dz = b[0] - a[0], b[1] - a[1]; s = -t if S * dz > 0.02 * math.hypot(dx, dz) else 0; E.append((a[0] + s, a[1], dx, dz, s))
    r = []
    for i in range(n):
        A, B = E[i - 1], E[i]; D = A[2] * B[3] - A[3] * B[2]
        if abs(D) <= .2 * math.hypot(A[2], A[3]) * math.hypot(B[2], B[3]): r.append((p[i][0] + (A[4] + B[4]) / 2, p[i][1])); continue
        u = ((B[0] - A[0]) * B[3] - (B[1] - A[1]) * B[2]) / D; r.append((A[0] + A[2] * u, A[1] + A[3] * u))
    return r
say, kesilmedi, kayit = {}, 0, []; cik = os.path.join(O, 'eleskirt/ms/tr-122111120-dam.csv.gz')
with gzip.open(os.path.join(O, 'merkez/ms/tr-122111120.csv.gz'), 'rt', encoding='utf8') as g, gzip.open(cik + '.gecici', 'wt', encoding='utf8', compresslevel=4) as c:
    L = []
    for l in g:
        i = l.find('[[['); lo, la = l[i + 3:l.index(']', i)].split(',') if i > 0 else (0, 0); x, z = (float(lo) - LON0) * MLON, -(float(la) - LAT0) * MLAT
        if i > 0 and KUTU[0] < x < KUTU[2] and KUTU[1] < z < KUTU[3]: L.append((int(z // 60), x, l))
        else: c.write(l)
    for _, _, l in sorted(L, key=lambda q: q[:2]): # karo önbelleği işlesin diye sıra sıra
        J = json.loads(l); G = J['geometry']['coordinates'][0]; p = [((a - LON0) * MLON, -(b - LAT0) * MLAT) for a, b in G[:-1]]; k = kati(p); say[k] = say.get(k, 0) + 1
        en = max(v[0] for v in p) - min(v[0] for v in p); t = min(k * KAT * EGIK, en * .45); r = dam(p, t); A, B = alan(p), alan(r); H = max(v[1] for v in p) - min(v[1] for v in p)
        if not (A - 1.5 * t * H - 2 <= B <= A) or min(v[0] for v in r) < min(v[0] for v in p) - 1: r = p; kesilmedi += 1
        kayit.append([round(sum(v[0] for v in r) / len(r), 1), round(sum(v[1] for v in r) / len(r), 1), k]); H = [[round(LON0 + a / MLON, 7), round(LAT0 - b / MLAT, 7)] for a, b in r]; J['geometry']['coordinates'] = [H + [H[0]]]; c.write(json.dumps(J) + '\n')
os.replace(cik + '.gecici', cik); json.dump(kayit, open(os.path.join(O, 'eleskirt/dam-kat.json'), 'w')); print('kasabada', len(kayit), 'taban · kat', dict(sorted(say.items())), '· biçimi bozulacağı için kesilmeyen', kesilmedi)
