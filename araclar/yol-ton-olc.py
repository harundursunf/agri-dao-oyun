# Doğubayazıt'ın her yolunun gerçekte ne kadar koyu ya da tozlu olduğunu uydudan ölçer (görüntü saklanmaz, yalnız sayı): ornek/veri/yol-ton.json
# Önce son yol ağı: node araclar/yol-ton-dok.mjs <yollar.json>; sonra: python araclar/yol-ton-olc.py <yollar.json> [ölçüm-önbelleği.json]
# Karolar: ciktilar/mahalle/karo/bing (mahalle-karo.mjs indirir, git'e girmez). Eksik karoda o parça boş kalır, oyun sınıfın olağan rengini kullanır.
# Çıktı: { adim: 25, yollar: { "x0,z0,x1,z1": "…" } }; harf başına 25 m, a–z: parlaklık (0–25 → 0–250), '.' ölçü yok.
import json, math, os, sys
import numpy as np
from PIL import Image
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); ADIM = 25
m = json.load(open(os.path.join(KOK, 'ornek/veri/meta.json'), encoding='utf8')); KARO = os.path.join(KOK, 'ciktilar/mahalle/karo/bing'); n = 256 * 2 ** 19
Y = json.load(open(sys.argv[1], encoding='utf8'))['yollar']; onb = sys.argv[2] if len(sys.argv) > 2 else None; B = {}
def karo(k):
    if k not in B:
        f = f'{KARO}/19-{k[0]}-{k[1]}.jpg'; T = None
        if os.path.exists(f):
            try: T = Image.open(f).convert('RGB'); T = np.asarray(T if T.size == (256, 256) else T.resize((256, 256)))
            except Exception: T = None
        if len(B) > 1200: B.clear()
        B[k] = T
    return B[k]
def isik(x, z):
    la = m['lat0'] - z / m['mlat']; lo = m['lon0'] + x / m['mlon']; q = math.sin(math.radians(la)); px = (lo + 180) / 360 * n; py = (.5 - math.log((1 + q) / (1 - q)) / (4 * math.pi)) * n; T = karo((int(px // 256), int(py // 256)))
    if T is None: return None
    r, g, b = T[int(py % 256), int(px % 256)]; return .3 * r + .59 * g + .11 * b
def olc(y):
    p = y['p']; S = 0; d = {}
    for j in range(2, len(p), 2):
        ax, az = p[j - 2], p[j - 1]; l = math.hypot(p[j] - ax, p[j + 1] - az)
        if l < .01: continue
        tx, tz = (p[j] - ax) / l, (p[j + 1] - az) / l; s = 0
        while s < l:
            for o in (-.3, -.1, .1, .3):
                v = isik(ax + tx * s - tz * o * y['g'], az + tz * s + tx * o * y['g'])
                if v is not None: d.setdefault(int((S + s) // ADIM), []).append(v)
            s += 2.5
        S += l
    N = max(1, math.ceil(S / ADIM)); T = []
    for k in range(N): # 75 m'lik pencerenin parlak dörtte biri: bina gölgesi ve araç gölgesi ölçüye girmez
        v = [q for a in (k - 1, k, k + 1) for q in d.get(a, [])]; T.append(float(np.percentile(v, 75)) if len(v) >= 16 else None)
    # iki yanı parlak kalan kısa koyu parça gölgedir; komşusunun değerini alır
    for k in range(N):
        if T[k] is None or T[k] > 110: continue
        a = k; b = k
        while a > 0 and T[a - 1] is not None and T[a - 1] <= 110: a -= 1
        while b < N - 1 and T[b + 1] is not None and T[b + 1] <= 110: b += 1
        yan = [T[q] for q in (a - 1, b + 1) if 0 <= q < N and T[q] is not None]
        if b - a < 2 and yan: T[k] = max(yan)
    return T
if onb and os.path.exists(onb): L = json.load(open(onb))
else:
    L = [olc(y) if y['s'] in ('ana', 'ara', 'sokak', 'servis') and not y.get('k') else None for y in Y]
    if onb: json.dump(L, open(onb, 'w'))
out = {}; r = lambda v: math.floor(v + .5)
for y, T in zip(Y, L):
    if not T or all(t is None for t in T): continue
    p = y['p']; out[f'{r(p[0])},{r(p[1])},{r(p[-2])},{r(p[-1])}'] = ''.join('.' if t is None else chr(97 + max(0, min(25, r(t / 10)))) for t in T)
f = os.path.join(KOK, 'ornek/veri/yol-ton.json'); json.dump({'adim': ADIM, 'yollar': out}, open(f, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'yol', os.path.getsize(f), 'bayt')
