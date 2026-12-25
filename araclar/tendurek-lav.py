# Tendürek lav haritası, 2. adım: ornek/veri/tendurek-lav.bin (Uint8 306×306, TENDUREK_KUTU düzeni; 0 ot/toprak, 255 çıplak genç lav)
#   node araclar/tendurek-lav.mjs            (bantları indirir, bir kez)
#   python -I araclar/tendurek-lav.py [--yaz] Birkaç saniye; yalnız numpy ve PIL. Bakmak için ciktilar/tendurek/lav.jpg, uydu.jpg
# Lav = koyu (yakın kızılötesi × SWIR düşük) + bitkisiz (NDVI düşük) + görünürde de koyu. Parlaklık ince20.bin eğiminden güneş açısına göre düzeltilir;
# düzeltilmiş ve ham değerin BÜYÜĞÜ alınır: gölgeli yamaç yalnız gölgeli diye lav sayılmaz. Üç yılın ortancası, 10 m örnek, 40 m ortalama.
import json, math, os, sys
import numpy as np
from PIL import Image
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); CIK = os.path.join(KOK, 'ciktilar/tendurek')
X0, Z0, N = -27600, 12400, 306
SAHNE = [('S2B_38SLJ_20230824_0_L2A', 57.9, 146.3), ('S2A_38SLJ_20240902_0_L2A', 55.0, 150.0), ('S2C_38SLJ_20250828_0_L2A', 56.6, 148.1)]  # güneş yüksekliği, yönü (derece, STAC kaydından)
BANT = ('B02', 'B03', 'B04', 'B08', 'B11', 'B12')
with open(os.path.join(KOK, 'ornek/veri/meta.json'), encoding='utf8') as f: META = json.load(f)

def oku(s, b):
    with open(os.path.join(CIK, 's2', f'{s}_{b}.json')) as f: j = json.load(f)
    return np.fromfile(os.path.join(CIK, 's2', f'{s}_{b}.bin'), np.uint16).reshape(j['h'], j['w']).astype(np.float32) / 1e4, j

def utm(x, z):  # oyun metresi → UTM 38K
    la = np.radians(META['lat0'] - z / META['mlat']); lo = np.radians(META['lon0'] + x / META['mlon'] - 45)
    a = 6378137; e2 = 0.00669437999014; ep = e2 / (1 - e2); s = np.sin(la); c = np.cos(la); n = a / np.sqrt(1 - e2 * s * s); T = (s / c) ** 2; C = ep * c * c; A = lo * c
    M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * la - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * np.sin(2 * la) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * np.sin(4 * la) - (35 * e2 ** 3 / 3072) * np.sin(6 * la))
    return 500000 + .9996 * n * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep) * A ** 5 / 120), .9996 * (M + n * (s / c) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep) * A ** 6 / 720))

def orn(v, j, e, n):  # çift doğrusal; ox, oy sol üst piksel köşesi
    h, w = v.shape; fx = np.clip((e - j['ox']) / j['rx'] - .5, 0, w - 1.001); fy = np.clip((n - j['oy']) / j['ry'] - .5, 0, h - 1.001); i = fx.astype(int); k = fy.astype(int); t = fx - i; u = fy - k
    return (v[k, i] * (1 - t) + v[k, i + 1] * t) * (1 - u) + (v[k + 1, i] * (1 - t) + v[k + 1, i + 1] * t) * u

ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
srgb = lambda r: np.where(np.clip(r, 0, 1) <= .0031308, 12.92 * r, 1.055 * np.clip(r, 1e-6, 1) ** (1 / 2.4) - .055)
genis = lambda m, r: np.logical_or.reduce([np.roll(m, (a, b), (0, 1)) for a in range(-r, r + 1) for b in range(-r, r + 1) if a * a + b * b <= r * r])

ax = (np.arange(N * 4) - 1.5) * 10; X, Z = np.meshgrid(X0 + ax, Z0 + ax); E, NN = utm(X, Z)  # her 40 m düğümün çevresinde 4×4 örnek
h = np.fromfile(os.path.join(CIK, 'ince20.bin'), np.float32).reshape(611, 611); gz, gx = np.gradient(h, 20.); jj = dict(ox=X0 - 10, oy=Z0 - 10, rx=20, ry=20); Gx = orn(gx, jj, X, Z); Gz = orn(gz, jj, X, Z)
O = {b: [] for b in BANT}; K = []
for s, el, az in SAHNE:
    for b in BANT: v, j = oku(s, b); O[b].append(orn(v, j, E, NN))
    e, a = math.radians(el), math.radians(az); lx, lz, ly = math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)  # +x doğu, −z kuzey
    cosi = (-Gx * lx - Gz * lz + ly) / np.sqrt(1 + Gx ** 2 + Gz ** 2) / ly; K.append(1.5 / (np.clip(cosi, .25, None) + .5))  # C düzeltmesi, c = 0,5
O = {b: np.array(v) for b, v in O.items()}; K = np.array(K)
H = {b: np.median(v, 0) for b, v in O.items()}; B = {b: np.median(v * K, 0) for b, v in O.items()}; Q = {b: np.maximum(H[b], B[b]) for b in BANT}
nd = np.median((O['B08'] - O['B04']) / (O['B08'] + O['B04']), 0); kiz = np.sqrt(Q['B08'] * Q['B11'])
su = genis((H['B11'] < .05) & (H['B08'] < .05), 3)  # göl + 30 m kıyı (karışık piksel)
lav = ss(.225, .125, kiz) * ss(.30, .18, nd) * ss(.150, .110, Q['B04'])
lav *= .35 + .65 * ss(1.03, 1.13, np.median(O['B11'] / np.maximum(O['B08'], .01), 0))  # koni ve kenar külü de koyu ve çıplak ama SWIR'i düşük (oran ≤1,05; akıntılarda 1,14–1,34): taşlı lav sayılmaz, 0,35'e iner
cukur = genis((np.hypot(X + 22604, Z - 18410) < 560) & (orn(h, jj, X, Z) < 3388.4), 4); lav[cukur | su] = 0  # büyük kraterin içi açık renkli kül ve tortu, göl su
for _ in range(2): p = np.pad(lav, 1, mode='edge'); lav = sum(p[a:a + N * 4, b:b + N * 4] for a in range(3) for b in range(3)) / 9  # yumuşak kenar (~±20 m)
L = lav.reshape(N, 4, N, 4).mean((1, 3)); U = np.round(L * 255).astype(np.uint8)
print('pay ort %.3f, >0,5: %.3f, >0,2: %.3f, su %d ha' % (L.mean(), (L > .5).mean(), (L > .2).mean(), su.sum() * .01))
for ad, x, z in (('batı lavı', -27255, 20585), ('güney lavı', -24365, 20645), ('güney lavı 2', -23445, 22135), ('doğu lavı', -15805, 18245), ('krater dibi', -22620, 18500), ('göl', -18169, 17301), ('göl yamacı ot', -16625, 16555), ('kuzey ot', -21455, 13615)): print(f'  {ad}: {L[round((z - Z0) / 40), round((x - X0) / 40)]:.2f}')
if '--yaz' in sys.argv: U.tofile(os.path.join(KOK, 'ornek/veri/tendurek-lav.bin')); print('yazıldı', U.size, 'bayt')

# renkler: yansımanın ortancası (doğrusal) → sRGB hex
hexr = lambda D, m: '#' + ''.join(f'{int(round(float(srgb(np.median(D[b][m]))) * 255)):02x}' for b in ('B04', 'B03', 'B02'))
kr = np.hypot(X + 22604, Z - 18410) < 620; ot = (lav < .05) & (nd > .2) & (nd < .33) & ~kr
for ad, D, m in (('genç lav', B, (lav > .9) & ~kr), ('yaşlı lav', B, (lav > .4) & (lav < .7) & ~kr), ('ot, yaz sonu', B, ot), ('açık kül', B, (nd < .17) & (kiz > .2) & ~kr), ('krater dibi', H, np.hypot(X + 22620, Z - 18450) < 110), ('krater içi', H, np.hypot(X + 22604, Z - 18410) < 420), ('göl suyu', H, (H['B11'] < .03) & (H['B08'] < .02))): print(f'  {ad}: {hexr(D, m)} ({m.sum()} örnek)')
HZ = {b: (lambda q: orn(q[0], q[1], E, NN))(oku('S2B_38SLJ_20230625_0_L2A', b)) for b in ('B02', 'B03', 'B04', 'B08')}; ndh = (HZ['B08'] - HZ['B04']) / (HZ['B08'] + HZ['B04'])
for ad, m in (('haziran ot', ot & (HZ['B02'] < .2)), ('haziran gür ot (göl yamacı)', (ndh > .6) & ~kr), ('haziran lav', (lav > .9) & ~kr & (HZ['B02'] < .2))): print(f'  {ad}: {hexr(HZ, m)} ({m.sum()} örnek, NDVI {np.median(ndh[m]):.2f})')

# bakmak için: kabartma + lav, gerçek renk (kuzey yukarı, 1 piksel = 10 m)
P = N * 4; golge = np.clip((Gx * .5 + Gz * .5 + .75) / np.sqrt(1 + Gx ** 2 + Gz ** 2) / 1.1, 0, 1) * 235; A = np.asarray(Image.fromarray(U).resize((P, P), Image.BILINEAR))[..., None] / 255.
Image.fromarray(np.clip(golge[..., None] * (1 - .75 * A) + np.array([200, 30, 20]) * .75 * A * (.4 + .6 * golge[..., None] / 200), 0, 255).astype(np.uint8)).save(os.path.join(CIK, 'lav.jpg'), quality=90)
Image.fromarray((srgb(np.stack([O[b][1] for b in ('B04', 'B03', 'B02')], -1) * 2.2).clip(0, 1) * 255).astype(np.uint8)).save(os.path.join(CIK, 'uydu.jpg'), quality=90)
Image.fromarray((srgb(np.stack([HZ[b] for b in ('B04', 'B03', 'B02')], -1) * 2.2).clip(0, 1) * 255).astype(np.uint8)).save(os.path.join(CIK, 'uydu-haziran.jpg'), quality=88)
