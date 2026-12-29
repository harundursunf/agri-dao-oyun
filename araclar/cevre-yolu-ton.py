# Doğubayazıt'ın refüjlerinde zeminin ne kadar ot, ne kadar toprak olduğunu uydudan ölçer (görüntü saklanmaz, yalnız sayı) → ornek/veri/cevre-yolu.json "ton"
# Önce node araclar/cevre-yolu-yaz.mjs, sonra: python araclar/cevre-yolu-ton.py [--dok]
# Karolar: ciktilar/mahalle/karo/bing (mahalle-karo.mjs indirir, git'e girmez). Çıktı: refüj başına bir dizi; 12 m'de bir iki harf: ot payı a–k, parlaklık a–z ('.' ölçü yok).
import json, math, os, sys
import numpy as np
from PIL import Image
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); ADIM = 12; DOK = '--dok' in sys.argv
m = json.load(open(os.path.join(KOK, 'ornek/veri/meta.json'), encoding='utf8')); KARO = os.path.join(KOK, 'ciktilar/mahalle/karo/bing'); n = 256 * 2 ** 19; B = {}
YOL = os.path.join(KOK, 'ornek/veri/cevre-yolu.json'); J = json.load(open(YOL, encoding='utf8'))
def karo(k):
    if k not in B:
        f = f'{KARO}/19-{k[0]}-{k[1]}.jpg'; T = None
        if os.path.exists(f):
            try: T = Image.open(f).convert('RGB'); T = np.asarray(T if T.size == (256, 256) else T.resize((256, 256))).astype(float)
            except Exception: T = None
        if len(B) > 900: B.clear()
        B[k] = T
    return B[k]
def renk(x, z):
    la = m['lat0'] - z / m['mlat']; lo = m['lon0'] + x / m['mlon']; q = math.sin(math.radians(la)); px = (lo + 180) / 360 * n; py = (.5 - math.log((1 + q) / (1 - q)) / (4 * math.pi)) * n; T = karo((int(px // 256), int(py // 256)))
    return None if T is None else T[int(py % 256), int(px % 256)]
def olc(p):
    K = [p[i:i + 4] for i in range(0, len(p), 4)]; S = [0]
    for i in range(1, len(K)): S.append(S[-1] + math.hypot((K[i][0] + K[i][2] - K[i - 1][0] - K[i - 1][2]) / 2, (K[i][1] + K[i][3] - K[i - 1][1] - K[i - 1][3]) / 2))
    G = max(1, math.ceil(S[-1] / ADIM)); T = [[] for _ in range(G)]; i = 1; s = 0.4
    while s < S[-1]:
        while S[i] < s: i += 1
        t = (s - S[i - 1]) / (S[i] - S[i - 1] or 1); q = [K[i - 1][j] + (K[i][j] - K[i - 1][j]) * t for j in range(4)]; W = math.hypot(q[2] - q[0], q[3] - q[1]); d = min(1.3, W * .38)
        while d <= W - min(1.3, W * .38) + .01:
            c = renk(q[0] + (q[2] - q[0]) * d / W, q[1] + (q[3] - q[1]) * d / W)
            if c is not None: T[min(G - 1, int(s / ADIM))].append(c)
            d += .7
        s += .8
    return [np.median(np.array(t), axis=0) if len(t) > 5 else None for t in T]
R = [olc(p) for p in J['refuj']]
def harf(c):  # yeşil fazlası 4 → a (çıplak toprak, çakıl), 30 ve üstü → k (sık çim)
    if c is None: return '..'
    g = (2 * c[1] - c[0] - c[2]) / max(1, c.sum()) * 100; v = .3 * c[0] + .59 * c[1] + .11 * c[2]; return chr(97 + max(0, min(10, round((g - 4) / 2.6)))) + chr(97 + max(0, min(25, round(v / 10))))
J['ton'] = [''.join(harf(c) for c in t) for t in R]; J['tonAdim'] = ADIM; open(YOL, 'w', encoding='utf8', newline='\n').write(json.dumps(J, separators=(',', ':'), ensure_ascii=False))
print('refüj', len(R), 'ölçü', sum(c is not None for t in R for c in t), 'boş', sum(c is None for t in R for c in t))
if DOK:
    for p, t in zip(J['refuj'], R):
        a = [c for c in t if c is not None]
        if not a: print(int(p[0]), int(p[1]), 'ölçü yok'); continue
        a = np.array(a); g = (2 * a[:, 1] - a[:, 0] - a[:, 2]) / a.sum(1) * 100; rb = (a[:, 0] - a[:, 2]) / a.sum(1) * 100; print(int(p[0]), int(p[1]), len(t), 'rgb', a.mean(0).round().astype(int), 'yeşil', ' '.join(f'{v:.0f}' for v in g[:40]), '| kızıl', f'{rb.min():.0f}..{rb.max():.0f}')
