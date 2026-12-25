# Evlerin duvar rengini drone videosunun karesinden okur (kare oyuna ve GitHub'a gitmez; yalnız renk alınır).
#   python araclar/tutak-cephe-oku.py bak <nokta.json> <kare.png> <çıktı.jpg> [x0 y0 x1 y1 büyütme]   izdüşümü karenin üstüne çizer
#   python araclar/tutak-cephe-oku.py oku <nokta.json> <kare.png> <çıktı.json>                          bina → [r,g,b, görünen piksel, uzaklık]
# nokta.json: araclar/tutak-kamera.py girdisi. Binalar: ciktilar/ilce-video/tutak/cephe/binalar.json (taban.mjs yazar).
import sys, json, os, math, importlib.util
import numpy as np
from PIL import Image, ImageDraw
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); s = importlib.util.spec_from_file_location('k', KOK + '/araclar/tutak-kamera.py'); T = importlib.util.module_from_spec(s); s.loader.exec_module(T)
is_, nj, kare = sys.argv[1:4]; J = json.load(open(nj, encoding='utf8')); q, r = T.coz(J); B = J['boy']; im = Image.open(kare).convert('RGB'); BB = json.load(open(KOK + '/ciktilar/ilce-video/tutak/cephe/binalar.json', encoding='utf8'))
ile, sag, as_ = T.eksen(q); O = q[:3]
def iz(P):
    d = P - O; w = d @ ile; return np.stack([B[0] / 2 + q[6] * (d @ sag) / w, B[1] / 2 + q[6] * (d @ as_) / w], -1), w
def boy(b): return b['kat'] * 3.05 + 0.45
YUZ = [] # (uzaklık, bina no, tür, çokgen px) tür: 0 duvar, 1 dam
for n, b in enumerate(BB):
    p = np.array(b['p']).reshape(-1, 2); o = p.mean(0); d = np.array([o[0] - O[0], o[1] - O[2]]); w = d @ np.array([ile[0], ile[2]])
    if w < 15 or np.hypot(*d) > 750: continue
    y0 = min(T.yer(*v) for v in p); y1 = max(T.yer(*v) for v in p) * 0.5 + y0 * 0.5 + boy(b); A = sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p)))
    U, wu = iz(np.array([[v[0], y1, v[1]] for v in p])); D, wd = iz(np.array([[v[0], y0, v[1]] for v in p]))
    if min(wu.min(), wd.min()) < 5 or U[:, 0].max() < 0 or U[:, 0].min() > B[0] or D[:, 1].max() < 0 or U[:, 1].min() > B[1]: continue
    b['uz'] = float(np.hypot(*d)); tepe = 1.7 if b.get('cati') in ('kirma', 'besik') else 0.0; c, _ = iz(np.array([[o[0], y1 + tepe, o[1]]]))
    for i in range(len(p)):
        j = (i + 1) % len(p); a, e = p[i], p[j]; nx, nz = (e[1] - a[1], a[0] - e[0]) if A > 0 else (a[1] - e[1], e[0] - a[0]); m = (a + e) / 2
        if (O[0] - m[0]) * nx + (O[2] - m[1]) * nz <= 0: continue
        YUZ.append((float(np.hypot(O[0] - m[0], O[2] - m[1])), n, 0, [tuple(D[i]), tuple(D[j]), tuple(U[j]), tuple(U[i])]))
    YUZ.append((b['uz'] - 0.01, n, 1, [tuple(v) for v in U])); 
    if tepe: YUZ += [(b['uz'] - 0.02, n, 1, [tuple(U[i]), tuple(U[(i + 1) % len(p)]), tuple(c[0])]) for i in range(len(p))]
if is_ == 'bak':
    x0, y0, x1, y1, k = [float(v) for v in sys.argv[5:10]] if len(sys.argv) > 9 else (0, 0, B[0], B[1], 2); g = im.crop((int(x0), int(y0), int(x1), int(y1))).resize((int((x1 - x0) * k), int((y1 - y0) * k)), 3); d = ImageDraw.Draw(g)
    for uz, n, t, P in sorted(YUZ, key=lambda v: -v[0]):
        if t == 0: d.polygon([((a - x0) * k, (c - y0) * k) for a, c in P], outline=(0, 255, 90))
    for uz, n, t, P in YUZ:
        if t == 1 and len(P) != 3: a = np.mean(P, 0); d.text(((a[0] - x0) * k - 8, (a[1] - y0) * k - 5), BB[n]['id'].replace('ozel-tutak-', 'o:').replace('g-', ''), fill=(255, 255, 0))
    g.save(sys.argv[4], quality=88); print('kamera', q.round(1).tolist(), g.size)
else:
    K = 2; I = Image.new('I', (B[0] * K, B[1] * K), 0); d = ImageDraw.Draw(I); say = {} # her yüz ayrı numara; uzaktan yakına basılır
    S = sorted(YUZ, key=lambda v: -v[0])
    for m, (uz, n, t, P) in enumerate(S): d.polygon([(a * K, c * K) for a, c in P], fill=m + 1)
    I = np.array(I)[K // 2::K, K // 2::K]; R = np.asarray(im, float); C = {}
    for m, (uz, n, t, P) in enumerate(S):
        if t: continue
        a = np.array(P); x0, y0 = np.floor(a.min(0)).astype(int).clip(0); x1, y1 = np.ceil(a.max(0)).astype(int) + 1; al = I[y0:y1, x0:x1] == m + 1
        if al.sum() < 12: continue
        # yüzün ortası: alt üçte biri (ağaç, duvar, araba) ve üst kenarı (saçak gölgesi) dışarıda
        yy = np.arange(y0, y0 + al.shape[0])[:, None]; h = a[:, 1].max() - a[:, 1].min(); al = al & (yy > a[:, 1].min() + h * 0.18) & (yy < a[:, 1].max() - h * 0.3)
        px = R[y0:y1, x0:x1][al]
        if len(px) < 10: continue
        yes = (px[:, 1] > px[:, 0] * 1.06) & (px[:, 1] > px[:, 2] * 1.06); px2 = px[~yes] # ağaç yeşili
        if len(px2) < max(10, len(px) * 0.45): continue
        L = px2 @ [.3, .59, .11]; iyi = px2[(L >= np.percentile(L, 45)) & (L <= np.percentile(L, 92))]; C.setdefault(n, []).append((len(px2), np.median(iyi, 0), uz, float(np.percentile(L, 70)), float(iyi.std(0).mean())))
    out = {}
    for n, L in C.items(): # güneş alan (en parlak) yüz, yeterince büyükse
        top = max(v[0] for v in L); L = [v for v in L if v[0] > top * 0.3]; v = max(L, key=lambda v: v[3]); out[BB[n]['id']] = [*v[1].round().astype(int).tolist(), int(sum(w[0] for w in L)), round(v[2]), round(v[4], 1)]
    json.dump(out, open(sys.argv[4], 'w')); print(len(out), 'bina okundu')
