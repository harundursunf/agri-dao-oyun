# Uydudan ağaç sanılmış gölge, çimen, enkaz ve dere otlarını bulur → ornek/veri/bazit-agac.bin (ornek/bazit-agac.js oyunda bunları çıkarır)
#   node araclar/bazit-agac.mjs && python araclar/bazit-agac.py [--yaz] [--bak x0 z0 …]     ~35 sn, tek çekirdek; uydu karoları ciktilar/mahalle/karo/bing (yalnız ölçmek için, oyuna girmez)
# Mahalle betikleri ağacı yeşil lekeden saymıştı; kasaba videolardakinin 2–3 katı ağaçlık görünüyordu. Gerçek ağaç: yeşil, koyu, çevresinden koyu ya da dokulu.
# Dosya: 'AGC1' · uint32 sayı · artan anahtarların farkları (7'şer bitlik). Anahtar = yuvarla((x + 10200) · 2) · 40000 + yuvarla((z + 7200) · 2)
import json, math, os, sys, time
import numpy as np
from PIL import Image
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); KARO = os.path.join(KOK, 'ciktilar/mahalle/karo/bing'); CIK = os.path.join(KOK, 'ciktilar/bazit'); Z = 19; n = 256 * 2 ** Z; t0 = time.time()
with open(os.path.join(KOK, 'ornek/veri/meta.json'), encoding='utf8') as f: m = json.load(f)
with open(os.path.join(CIK, 'agac.json')) as f: A = np.array(json.load(f), np.float64)
def piksel(x, z): q = np.sin(np.radians(m['lat0'] - z / m['mlat'])); return (m['lon0'] + x / m['mlon'] + 180) / 360 * n, (.5 - np.log((1 + q) / (1 - q)) / (4 * math.pi)) * n
PX, PY = piksel(A[:, 0], A[:, 1]); OLC = math.cos(math.radians(m['lat0'])) * 40075016.7 / n; C = {}
def karo(x, y):
    k = (x, y)
    if k not in C:
        if len(C) > 900: C.clear()
        ad = os.path.join(KARO, f'19-{x}-{y}.jpg')
        try: C[k] = np.asarray(Image.open(ad).convert('RGB').resize((256, 256)), np.float32) if os.path.exists(ad) else None
        except OSError: C[k] = None
    return C[k]
def pencere(cx, cy, r):
    x0, y0 = int(cx) - r, int(cy) - r; W = np.full((2 * r + 1, 2 * r + 1, 3), np.nan, np.float32)
    for ty in range(y0 // 256, (y0 + 2 * r) // 256 + 1):
        for tx in range(x0 // 256, (x0 + 2 * r) // 256 + 1):
            v = karo(tx, ty)
            if v is not None: a0, b0, a1, b1 = max(x0, tx * 256), max(y0, ty * 256), min(x0 + 2 * r + 1, tx * 256 + 256), min(y0 + 2 * r + 1, ty * 256 + 256); W[b0 - y0:b1 - y0, a0 - x0:a1 - x0] = v[b0 - ty * 256:b1 - ty * 256, a0 - tx * 256:a1 - tx * 256]
    return W
R = 30; yy, xx = np.mgrid[-R:R + 1, -R:R + 1]; D = np.hypot(xx, yy) * OLC; w = np.array([.3, .59, .11], np.float32); O = np.full((len(A), 5), np.nan, np.float32)
for i in np.lexsort((PX // 1024, PY // 1024)):
    W = pencere(PX[i], PY[i], R)
    if np.isnan(W[R, R, 0]): continue
    r = max(1.1, A[i, 3] * (.29 if A[i, 2] == 0 else 1) * .4); L = W @ w; E = (2 * W[..., 1] - W[..., 0] - W[..., 2]) / (W.sum(2) + 1e-3); ic = D <= r; ha = (D > r * 1.5) & (D <= r * 2.6)
    O[i] = L[ic].mean(), E[ic].mean(), np.nanmean(L[ha]), np.nanmean(E[ha]), L[ic].std()
L, E, LH, EH, sd = O.T; kars = L / np.maximum(LH, 1); bos = np.isnan(L)
agac = (E >= .185) & (L <= 86) & ((kars <= .93) | ((EH >= .2) & (sd >= 13) & (L <= 76)))  # çevresinden koyu yeşil leke
agac |= (E >= .30) & (L <= 72) & (sd >= 11)                                                # doygun, dokulu taç
agac |= (E >= .15) & (EH >= .17) & (L < 58) & (LH < 66) & (sd >= 7)                         # sık koruluğun içi
agac = (agac & ~((kars > .97) & (sd < 12) & (L >= 58))) | bos                               # düz çimen değil; görüntüsü olmayan yere dokunulmaz
print(f'{len(A)} ağaç, kalan {agac.sum()} (%{100 * agac.mean():.0f}), görüntüsüz {bos.sum()}, {time.time() - t0:.0f} sn')
np.savez_compressed(os.path.join(CIK, 'agac-olcum.npz'), A=A, O=O, agac=agac)
if '--yaz' in sys.argv:
    k = np.unique((np.floor((A[~agac, 0] + 10200) * 2 + .5) * 40000 + np.floor((A[~agac, 1] + 7200) * 2 + .5)).astype(np.int64)); b = bytearray(b'AGC1' + np.array([len(k)], np.uint32).tobytes())
    for d in np.diff(k, prepend=0).tolist():
        while d > 127: b.append(d & 127 | 128); d >>= 7
        b.append(d)
    with open(os.path.join(KOK, 'ornek/veri/bazit-agac.bin'), 'wb') as f: f.write(b)
    print('bazit-agac.bin', len(b), 'bayt,', len(k), 'anahtar')
