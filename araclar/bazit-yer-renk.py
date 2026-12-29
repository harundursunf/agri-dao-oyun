# Doğubayazıt'ın gerçek yer rengi, 2. adım: ornek/veri/yer-renk.bin (arazi köşelerinin rengi; ornek/yer-renk.js okur)
#   node araclar/bazit-yer-renk.mjs                      (bantları indirir, bir kez)
#   python -I araclar/bazit-yer-renk.py [--yaz]          ~25 sn; yalnız numpy ve PIL. Bakmak için ciktilar/bazit/yer-yakin.jpg, yer-uzak.jpg
# Yedi bulutsuz yaz sonu geçişinin (2024, 2025, 2026) ortancası: gerçek yüzey yansıması (doğrusal). Oyunda parlaklığı yer-renk.js ayarlar.
# Eğim ışığı: L2A ürünü güneşe bakan yamacı biraz fazla koyultur; kalan pay her sahnede ve bantta ölçülüp geri alınır (agridagi-renk.py ile aynı yöntem).
# Dosya: 'YRK1' · uint16 ızgara sayısı, uint16 renk sayısı (256) · 256×3 uint8 sRGB palet · ızgara başına float32 x0, z0, dx, dz ve uint16 nx, nz · sonra ızgaraların uint8 renk numaraları
import json, math, os, sys
import numpy as np
from PIL import Image
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); S2 = os.path.join(KOK, 'ciktilar/bazit/s2'); CIK = os.path.join(KOK, 'ciktilar/bazit')
GECIS = {'S2B_20240828': (57.0, 150.0), 'S2A_20240902': (55.4, 151.9), 'S2C_20250818': (59.9, 146.2), 'S2C_20250828': (57.2, 149.8), 'S2A_20250830': (56.5, 150.8), 'S2C_20260823': (58.5, 147.9), 'S2B_20260917': (50.7, 156.9)}  # güneş yüksekliği, yönü (derece)
BANT = ('B04', 'B03', 'B02')
with open(os.path.join(KOK, 'ornek/veri/meta.json'), encoding='utf8') as f: META = json.load(f)

def utm(x, z):  # oyun metresi → UTM 38K
    la = np.radians(META['lat0'] - z / META['mlat']); lo = np.radians(META['lon0'] + x / META['mlon'] - 45)
    a = 6378137; e2 = 0.00669437999014; ep = e2 / (1 - e2); s = np.sin(la); c = np.cos(la); n = a / np.sqrt(1 - e2 * s * s); T = (s / c) ** 2; C = ep * c * c; A = lo * c
    M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * la - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * np.sin(2 * la) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * np.sin(4 * la) - (35 * e2 ** 3 / 3072) * np.sin(6 * la))
    return 500000 + .9996 * n * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep) * A ** 5 / 120), .9996 * (M + n * (s / c) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep) * A ** 6 / 720))

def orn(v, fx, fy):  # çift doğrusal; piksel kesri
    h, w = v.shape; fx = np.clip(fx, 0, w - 1.001); fy = np.clip(fy, 0, h - 1.001); i = fx.astype(np.int32); k = fy.astype(np.int32); t = (fx - i).astype(np.float32); u = (fy - k).astype(np.float32)
    return (v[k, i] * (1 - t) + v[k, i + 1] * t) * (1 - u) + (v[k + 1, i] * (1 - t) + v[k + 1, i + 1] * t) * u
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
srgb = lambda r: np.where(np.clip(r, 0, 1) <= .0031308, 12.92 * np.clip(r, 0, 1), 1.055 * np.clip(r, 1e-6, 1) ** (1 / 2.4) - .055)
def ort(a, r): c = np.cumsum(np.cumsum(np.pad(a.astype(np.float64), ((r + 1, r), (r + 1, r)), mode='edge'), 0), 1); n = 2 * r + 1; return (c[n:, n:] - c[:-n, n:] - c[n:, :-n] + c[:-n, :-n]) / n / n

def kur(ad, karolar, x0, z0, dx, dz, nx, nz, alt, H, hd):
    X, Z = np.meshgrid(x0 + np.arange(nx) * dx, z0 + np.arange(nz) * dz); gz, gx = np.gradient(H, hd[1], hd[0]); egim = np.hypot(gx, gz); O = []
    for g, (el, az) in GECIS.items():
        T = np.zeros((3, nz, nx), np.float32); W = np.zeros((nz, nx), np.float32)
        for karo in karolar:
            with open(os.path.join(S2, f'{ad}_{g}_{karo}_B04.json')) as f: j = json.load(f)
            B = [np.fromfile(os.path.join(S2, f'{ad}_{g}_{karo}_{b}.bin'), np.uint16).reshape(j['h'], j['w']).astype(np.float32) / 1e4 for b in BANT]; var = (B[0] > 0).astype(np.float32)
            for ox, oz in alt:
                E, N = utm(X + ox, Z + oz); fx = (E - j['ox']) / j['r'] - .5; fy = (j['oy'] - N) / j['r'] - .5
                ic = np.clip(np.minimum(np.minimum(fx, j['w'] - 1 - fx), np.minimum(fy, j['h'] - 1 - fy)) / 12, 0, 1).astype(np.float32); ic = np.where((fx >= 0) & (fx <= j['w'] - 1) & (fy >= 0) & (fy <= j['h'] - 1), ic + 1e-3, 0) * (orn(var, fx, fy) > .999)  # karo kenarında yumuşak geçiş
                for q in range(3): T[q] += orn(B[q], fx, fy) * ic
                W += ic
        assert W.min() > 0, (ad, g, 'boş yer', int((W == 0).sum())); a = T / W; e, y = math.radians(el), math.radians(az); lx, lz, ly = math.sin(y) * math.cos(e), -math.cos(y) * math.cos(e), math.sin(e)
        ci = np.clip((-gx * lx - gz * lz + ly) / np.sqrt(1 + egim ** 2) / ly, 0, 1.5); m = (egim > .08) & (a[0] < .5) & (a[0] > .02); c = ci - ort(ci, 8); k = []
        for q in range(3): L = np.log(np.clip(a[q], .005, None)); L = L - ort(L, 8); k.append(float((L[m] * c[m]).sum() / (c[m] ** 2).sum())); a[q] *= np.exp(-k[-1] * (ci - 1))
        O.append(a); print(ad, g, 'eğim payı', ' '.join('%+.2f' % v for v in k), ' ortalama', ' '.join('%.3f' % v for v in a.reshape(3, -1).mean(1)))
    return np.median(np.array(O), 0)

oku = lambda ad, m: np.fromfile(os.path.join(KOK, 'ornek/veri', ad), np.float32).reshape(m['nz'], m['nx'])
Y, U = META['yakin'], META['uzak']; hy, hu = oku('yakin.bin', Y), oku('uzak.bin', U)
A = 4.0; yakin = kur('yakin', ['SMJ'], Y['x0'], Y['z0'], Y['dx'], Y['dz'], Y['nx'], Y['nz'], [(-A, -A), (A, -A), (-A, A), (A, A)], hy, (Y['dx'], Y['dz']))
D = 100.0; nx, nz = (U['nx'] - 1) * 2 + 1, (U['nz'] - 1) * 2 + 1; fx, fy = np.meshgrid(np.arange(nx) / 2, np.arange(nz) / 2); hu2 = orn(hu, fx, fy)
uzak = kur('uzak', ['SMJ', 'SLJ', 'TMK', 'TLK'], U['x0'], U['z0'], D, D, nx, nz, [(0, 0)], hu2, (D, D))
# İri arazi ağı yamaçtaki yarıkları ve taşları düzler, gölgeleri kaybolur: dik yerde renk %34'e kadar koyulur. Eğim iki ızgarada da aynı 200 m'lik yükseltiden (dikiş olmasın)
gz, gx = np.gradient(hu2, D); GOLGE = 1 - .34 * ss(.03, .26, ort(np.hypot(gx, gz), 1)); uzak = uzak * GOLGE
fx, fy = np.meshgrid((Y['x0'] + np.arange(Y['nx']) * Y['dx'] - U['x0']) / D, (Y['z0'] + np.arange(Y['nz']) * Y['dz'] - U['z0']) / D); yakin = yakin * orn(GOLGE, fx, fy)
for ad, R in (('yakin', yakin), ('uzak', uzak)):
    np.save(os.path.join(CIK, f'yer-{ad}.npy'), R); Image.fromarray((srgb(np.moveaxis(R, 0, 2) * 1.35) * 255 + .5).astype(np.uint8)).save(os.path.join(CIK, f'yer-{ad}.jpg'), quality=92)
    L = .3 * R[0] + .59 * R[1] + .11 * R[2]; print(ad, R.shape, 'yansıma ortancası', np.round(np.median(R.reshape(3, -1), 1), 3), 'aydınlık %5/50/95', np.round(np.percentile(L, (5, 50, 95)), 3))
if '--yaz' in sys.argv:  # 256 renklik ortak palet (k-ortalama, sRGB'de) + ızgara başına renk numaraları
    S = [np.moveaxis(srgb(np.clip(R, 0, .62)), 0, 2).reshape(-1, 3).astype(np.float32) * 255 for R in (yakin, uzak)]; r = np.random.default_rng(4); T = np.concatenate([s[r.choice(len(s), 45000, replace=False)] for s in S])
    P = T[r.choice(len(T), 256, replace=False)].copy(); yakin_no = lambda X: np.concatenate([(((X[i:i + 20000, None] - P[None]) ** 2).sum(2)).argmin(1) for i in range(0, len(X), 20000)])
    for tur in range(14):
        no = yakin_no(T); n = np.bincount(no, minlength=256); P = np.where(n[:, None] > 0, np.stack([np.bincount(no, T[:, e], 256) for e in range(3)], 1) / np.maximum(n, 1)[:, None], T[r.choice(len(T), 256)]).astype(np.float32)
    P = P[np.argsort(P @ np.array([.3, .59, .11], np.float32))]; B = [yakin_no(s).astype(np.uint8) for s in S]; print('palet hatası (0–255):', ' '.join('%.2f' % np.abs(s - P[b]).mean() for s, b in zip(S, B)))
    ad = os.path.join(KOK, 'ornek/veri/yer-renk.bin')
    with open(ad, 'wb') as f:
        f.write(b'YRK1' + np.array([2, 256], np.uint16).tobytes() + (P + .5).clip(0, 255).astype(np.uint8).tobytes())
        for m, w, h in (((Y['x0'], Y['z0'], Y['dx'], Y['dz']), Y['nx'], Y['nz']), ((U['x0'], U['z0'], D, D), nx, nz)): f.write(np.array(m, np.float32).tobytes() + np.array([w, h], np.uint16).tobytes())
        for b in B: f.write(b.tobytes())
    print(ad, os.path.getsize(ad), 'bayt')
