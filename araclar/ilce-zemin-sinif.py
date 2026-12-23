# Kent içi zeminin türü: uydudan 4 m'lik hücrelerde beton/taş payı ve yeşil payı (görüntünün kendisi değil, iki sayı). python araclar/ilce-zemin-sinif.py <ilçe> [bak x0 z0 x1 z1]
#   Çıktı: ornek/veri/<ilçe>/zemin.bin (hücre başına 1 bayt: üst 4 bit beton, alt 4 bit yeşil) + zemin.json (yer ve boyut). Oyunda ilce.js ilceZeminBoya okur.
import sys, math, json, os, re, glob
import numpy as np
from PIL import Image
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ad = sys.argv[1]; V0 = os.path.join(KOK, 'ornek/veri', ad)
t = open(os.path.join(KOK, 'araclar/ilce', ad + '.mjs'), encoding='utf8').read(); V = {k: float(re.search(k + r':\s*([\d.]+)', t).group(1)) for k in ('lat0', 'lon0', 'mlat', 'mlon')}
H, Z = 4, 19; n = 256 * 2 ** Z; kose = []
for f in glob.glob(os.path.join(V0, 'mahalle', '*.json')):
    d = json.load(open(f, encoding='utf8'))
    for p in (d.get('parcalar') if isinstance(d, dict) else None) or []:
        a = p.get('alan') or p.get('halka') or [];  a = a if a and not isinstance(a[0], list) else [v for q in a for v in q]; kose += list(zip(a[::2], a[1::2]))
        for b in p.get('binalar', []): kose.append((b['p'][0], b['p'][1]))
K = np.array(kose, float); x0, z0 = np.floor(K.min(0) / H) * H - 8; x1, z1 = np.ceil(K.max(0) / H) * H + 8; nx, nz = int((x1 - x0) / H), int((z1 - z0) / H); print('kutu', x0, z0, x1, z1, nx, nz)
def mer(x, z): q = np.sin(np.radians(V['lat0'] - z / V['mlat'])); return (V['lon0'] + x / V['mlon'] + 180) / 360 * n, (.5 - np.log((1 + q) / (1 - q)) / (4 * math.pi)) * n
top = np.zeros((nz, nx, 4)); bz = np.arange(nz * H * 1) + z0 + .5; bx = np.arange(nx * H * 1) + x0 + .5 # 1 m örnek
mx = mer(bx, 0 * bx)[0].astype(int); my = mer(0 * bz, bz)[1].astype(int); vk = {}
for ty in np.unique(my // 256):
    jj = np.where(my // 256 == ty)[0]
    for tx in np.unique(mx // 256):
        f = os.path.join(KOK, f'ciktilar/mahalle/karo/bing/{Z}-{tx}-{ty}.jpg')
        if not os.path.exists(f): continue
        try: k = np.asarray(Image.open(f).convert('RGB').resize((256, 256)), np.float32)
        except Exception: continue
        ii = np.where(mx // 256 == tx)[0]; g = k[(my[jj] % 256)[:, None], (mx[ii] % 256)[None]]; par = g.mean(2); w = (par > 62) * 1.0 # gölge sayılmaz
        for c in range(3): np.add.at(top[..., c], ((jj // H)[:, None], (ii // H)[None]), g[..., c] * w)
        np.add.at(top[..., 3], ((jj // H)[:, None], (ii // H)[None]), w)
W = top[..., 3]; C = top[..., :3] / np.maximum(W, 1)[..., None]; var = W >= 4; 
S = json.load(open(os.path.join(V0, 'sehir.json'), encoding='utf8')); yol = np.zeros((nz, nx), bool) # renk dengesi: ana yolların asfaltı gridir
for y in S['yollar']:
    if y['s'] != 'ana': continue
    P = np.array(y['p'], float).reshape(-1, 2)
    for a, b in zip(P[:-1], P[1:]):
        for u in np.linspace(0, 1, max(2, int(np.hypot(*(b - a)) / 3))): q = a + (b - a) * u; i, j = int((q[0] - x0) / H), int((q[1] - z0) / H); 0 <= i < nx and 0 <= j < nz and yol.__setitem__((j, i), True)
as_ = np.median(C[yol & var], 0); print('asfalt rengi', as_.round(1)); C = C * (as_.mean() / as_)
R, G, B = C[..., 0], C[..., 1], C[..., 2]; enb = np.maximum(C.max(2), 1); doy = (C.max(2) - C.min(2)) / enb
yesil = np.clip(((2 * G - R - B) - 5) / 16, 0, 1); beton = np.clip((.27 - doy) / .12, 0, 1) * (1 - yesil)
def yum(a): # komşu ortalaması: tek hücrelik benek olmasın
    p = np.pad(a, 1, mode='edge'); return (4 * a + p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 8
def kut(a, k): # (2k+1)² komşu toplamı
    p = np.pad(np.cumsum(np.cumsum(np.pad(a, k + 1), 0), 1), 0); m = 2 * k + 1; return (p[m:, m:] - p[:-m, m:] - p[m:, :-m] + p[:-m, :-m])[:nz, :nx]
say = np.maximum(kut(var * 1.0, 2), 1e-6); dol = ~var & (say > 2) # gölgede kalan hücre komşularından dolar
beton = np.where(dol, kut(beton * var, 2) / say, beton * var); yesil = np.where(dol, kut(yesil * var, 2) / say, yesil * var); var |= dol
beton, yesil = yum(beton), yum(yesil); out = (np.round(beton * 15).astype(np.uint8) << 4) | np.round(yesil * 15).astype(np.uint8); out[~var] = 0
open(os.path.join(V0, 'zemin.bin'), 'wb').write(out.tobytes()); json.dump({'x0': x0, 'z0': z0, 'h': H, 'nx': nx, 'nz': nz}, open(os.path.join(V0, 'zemin.json'), 'w'))
import zlib; print('bayt', out.size, 'sıkışınca', len(zlib.compress(out.tobytes(), 6)), 'beton payı', round(float(beton[var].mean()), 2), 'yeşil', round(float(yesil[var].mean()), 2))
if 'bak' in sys.argv:
    a, b, c, d = map(float, sys.argv[sys.argv.index('bak') + 1:][:4]); i0, i1, j0, j1 = [int(q) for q in ((a - x0) / H, (c - x0) / H, (b - z0) / H, (d - z0) / H)]; S = np.stack([beton, yesil, 0 * beton], 2)[j0:j1, i0:i1]; r = Image.fromarray((np.concatenate([C[j0:j1, i0:i1] / 255, S], 1).clip(0, 1) * 255).astype(np.uint8)); s = max(1, 1500 // r.width); r.resize((r.width * s, r.height * s), 0).save(os.path.join(KOK, 'ciktilar/mahalle', ad, 'zemin-bak.jpg'), quality=88)
