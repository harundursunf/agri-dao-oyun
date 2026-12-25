# Patnos'ta kent içi zeminin türü: 4 m'lik hücrelerde beton/taş payı ve yeşil payı (görüntünün kendisi değil, iki sayı). python araclar/patnos-zemin.py [bak x0 z0 x1 z1]
#   araclar/tutak-zemin.py'nin Patnos hâli: Esri 2025-04-26 karesi (oyunun çerçevesi), renk ana yolların asfaltına göre dengelenir; bellek için şerit şerit okunur.
#   Çıktı: ornek/veri/patnos/zemin.bin + zemin.json (oyunda ornek/ilce.js okur). Bütün parçalar kurulunca koşulur.
import sys, os, json, glob, importlib.util
import numpy as np
from PIL import Image
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V0 = os.path.join(KOK, 'ornek/veri/patnos'); H = 4; kose = []
for f in glob.glob(os.path.join(V0, 'mahalle', '*.json')):
    d = json.load(open(f, encoding='utf8'))
    for p in (d.get('parcalar') if isinstance(d, dict) else None) or []:
        a = p.get('alan') or []; kose += list(zip(a[::2], a[1::2])); kose += [(b['p'][0], b['p'][1]) for b in p.get('binalar', [])]
K = np.array(kose, float); x0, z0 = np.floor(K.min(0) / H) * H - 8; x1, z1 = np.ceil(K.max(0) / H) * H + 8; nx, nz = int((x1 - x0) / H), int((z1 - z0) / H)
q = importlib.util.spec_from_file_location('bak', KOK + '/araclar/patnos-bak.py'); bak = importlib.util.module_from_spec(q); q.loader.exec_module(bak); W = np.zeros((nz, nx), np.float32); C = np.zeros((nz, nx, 3), np.float32); eksik = 0
for j in range(0, nz, 120): # 480 m'lik şeritler
    n = min(120, nz - j); im, y = bak.kare(18, x0, z0 + j * H, x1, z0 + (j + n) * H, 1); eksik += y; A = np.asarray(im)[:n * H, :nx * H].astype(np.float32); w = (A.mean(2) > 62).astype(np.float32); blok = lambda a: a.reshape(n, H, nx, H).sum((1, 3)); W[j:j + n] = blok(w); C[j:j + n] = np.stack([blok(A[..., c] * w) for c in range(3)], 2) # gölge sayılmaz
print('kutu', x0, z0, x1, z1, nx, nz, 'eksik karo', eksik); C /= np.maximum(W, 1)[..., None]; var = W >= 4
S = json.load(open(os.path.join(V0, 'sehir.json'), encoding='utf8')); yol = np.zeros((nz, nx), bool)
for y in S['yollar']:
    if y['s'] != 'ana': continue
    P = np.array(y['p'], float).reshape(-1, 2)
    for a, b in zip(P[:-1], P[1:]):
        for u in np.linspace(0, 1, max(2, int(np.hypot(*(b - a)) / 3))): q = a + (b - a) * u; i, j = int((q[0] - x0) / H), int((q[1] - z0) / H); 0 <= i < nx and 0 <= j < nz and yol.__setitem__((j, i), True)
Q = C[yol & var]; doy0 = (Q.max(1) - Q.min(1)) / np.maximum(Q.max(1), 1); as_ = np.median(Q[doy0 < 0.2], 0); print('asfalt rengi', as_.round(1), 'örnek', int((doy0 < 0.2).sum()), '/', len(Q)); C = C * (as_.mean() / as_)
R, G, B = C[..., 0], C[..., 1], C[..., 2]; doy = (C.max(2) - C.min(2)) / np.maximum(C.max(2), 1); yesil = np.clip(((2 * G - R - B) - 5) / 16, 0, 1); beton = np.clip((.24 - doy) / .12, 0, 1) * (1 - yesil)
def yum(a): p = np.pad(a, 1, mode='edge'); return (4 * a + p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 8
def kut(a, k): p = np.pad(np.cumsum(np.cumsum(np.pad(a, k + 1), 0), 1), 0); m = 2 * k + 1; return (p[m:, m:] - p[:-m, m:] - p[m:, :-m] + p[:-m, :-m])[:nz, :nx]
say = np.maximum(kut(var * 1.0, 2), 1e-6); dol = ~var & (say > 2); beton = np.where(dol, kut(beton * var, 2) / say, beton * var); yesil = np.where(dol, kut(yesil * var, 2) / say, yesil * var); var |= dol # gölgede kalan hücre komşularından dolar
beton, yesil = yum(beton), yum(yesil); out = (np.round(beton * 15).astype(np.uint8) << 4) | np.round(yesil * 15).astype(np.uint8); out[~var] = 0
open(os.path.join(V0, 'zemin.bin'), 'wb').write(out.tobytes()); json.dump({'x0': x0, 'z0': z0, 'h': H, 'nx': nx, 'nz': nz}, open(os.path.join(V0, 'zemin.json'), 'w')); print('beton payı', round(float(beton[var].mean()), 2), 'yeşil', round(float(yesil[var].mean()), 2))
if 'bak' in sys.argv:
    a, b, c, d = map(float, sys.argv[sys.argv.index('bak') + 1:][:4]); i0, i1, j0, j1 = [int(q) for q in ((a - x0) / H, (c - x0) / H, (b - z0) / H, (d - z0) / H)]; r = Image.fromarray((np.concatenate([C[j0:j1, i0:i1] / 255, np.stack([beton, yesil, 0 * beton], 2)[j0:j1, i0:i1]], 1).clip(0, 1) * 255).astype(np.uint8)); s = max(1, 1500 // r.width); r.resize((r.width * s, r.height * s), 0).save(os.path.join(KOK, 'ciktilar/mahalle/patnos/zemin-bak.jpg'))
