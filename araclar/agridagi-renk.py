# Ağrı Dağı yüzey rengi ve buzul örtüsü, 2. adım: ornek/veri/agridagi-renk.jpg (996×742, AGRIDAGI_KUTU'yu bütünüyle kaplar) ve ornek/veri/agridagi-buz.bin (Uint8 498×371, dag.bin düğümleri)
#   node araclar/agridagi-renk.mjs             (bantları indirir, bir kez)
#   python -I araclar/agridagi-renk.py [--yaz] ~20 sn, tek çekirdek; yalnız numpy ve PIL. Bakmak için ciktilar/agridagi/uydu.jpg, buz.jpg; renkler renk.txt. Aynı girdiden hep aynı çıktı.
# Altı bulutsuz yaz sonu geçişinin (2024, 2025, 2026) ortancası. Renk = yüzey yansıması: sRGB çözülünce gerçek yansıma çıkar, three.js malzeme rengi olarak doğrudan kullanılır.
# Güneş gölgesi: L2A ürünü eğim düzeltmesini kendi yapmış, üstelik biraz aşırı (güneşe bakan yamaç bir parça koyu kalıyor); aşan pay her sahnede ve bantta ölçülüp geri alınır.
# Kar ve buz = NDSI (B03, B11). Taş altındaki buz (kuzeydeki dil uçları) uydudan taş görünür, haritaya girmez.
import json, math, os, sys
import numpy as np
from PIL import Image
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); CIK = os.path.join(KOK, 'ciktilar/agridagi')
GECIS = {'S2B_20240828': (57.0, 150.0), 'S2A_20240902': (55.4, 151.9), 'S2C_20250818': (59.9, 146.2), 'S2A_20250830': (56.5, 150.8), 'S2C_20260823': (58.5, 147.9), 'S2B_20260917': (50.7, 156.9)}  # güneş yüksekliği, yönü (derece, STAC kaydından)
BANT = ('B04', 'B03', 'B02', 'B08', 'B11'); W, H, NX, NZ = 996, 742, 498, 371
with open(os.path.join(KOK, 'ornek/veri/meta.json'), encoding='utf8') as f: META = json.load(f)
D = META['ekler']['dag']; X0, Z0, GEN, BOY = D['x0'], D['z0'], (NX - 1) * D['dx'], (NZ - 1) * D['dz']

def oku(g, b):  # kuzey şeridi (38TMK) + asıl karo (38SMJ); ikisi aynı 20 m ızgarada
    p = []
    for k in ('TMK', 'SMJ'):
        with open(os.path.join(CIK, 's2', f'{g}_{k}_{b}.json')) as f: j = json.load(f)
        p.append((np.fromfile(os.path.join(CIK, 's2', f'{g}_{k}_{b}.bin'), np.uint16).reshape(j['h'], j['w']).astype(np.float32) / 1e4, j))
    assert p[0][1]['ox'] == p[1][1]['ox']; return np.vstack([p[0][0][:round((p[0][1]['oy'] - p[1][1]['oy']) / 20)], p[1][0]]), p[0][1]

def utm(x, z):  # oyun metresi → UTM 38K
    la = np.radians(META['lat0'] - z / META['mlat']); lo = np.radians(META['lon0'] + x / META['mlon'] - 45)
    a = 6378137; e2 = 0.00669437999014; ep = e2 / (1 - e2); s = np.sin(la); c = np.cos(la); n = a / np.sqrt(1 - e2 * s * s); T = (s / c) ** 2; C = ep * c * c; A = lo * c
    M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * la - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * np.sin(2 * la) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * np.sin(4 * la) - (35 * e2 ** 3 / 3072) * np.sin(6 * la))
    return 500000 + .9996 * n * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep) * A ** 5 / 120), .9996 * (M + n * (s / c) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep) * A ** 6 / 720))

def orn(v, ox, oy, rx, ry, e, n):  # çift doğrusal; ox, oy sol üst piksel köşesi
    h, w = v.shape; fx = np.clip((e - ox) / rx - .5, 0, w - 1.001); fy = np.clip((n - oy) / ry - .5, 0, h - 1.001); i = fx.astype(int); k = fy.astype(int); t = fx - i; u = fy - k
    return ((v[k, i] * (1 - t) + v[k, i + 1] * t) * (1 - u) + (v[k + 1, i] * (1 - t) + v[k + 1, i + 1] * t) * u).astype(np.float32)

ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
srgb = lambda r: np.where(np.clip(r, 0, 1) <= .0031308, 12.92 * r, 1.055 * np.clip(r, 1e-6, 1) ** (1 / 2.4) - .055)
def ort(a, r): c = np.cumsum(np.cumsum(np.pad(a.astype(np.float64), ((r + 1, r), (r + 1, r)), mode='edge'), 0), 1); n = 2 * r + 1; return (c[n:, n:] - c[:-n, n:] - c[n:, :-n] + c[:-n, :-n]) / n / n

X, Z = np.meshgrid(X0 + (np.arange(W) + .5) * GEN / W, Z0 + (np.arange(H) + .5) * BOY / H); E, N = utm(X, Z)
with open(os.path.join(CIK, 'ince20.json')) as f: j2 = json.load(f)
h20 = np.fromfile(os.path.join(CIK, 'ince20.bin'), np.float32).reshape(j2['nz'], j2['nx']); gz, gx = np.gradient(h20, 20.); K = (X0 - 10, Z0 - 10, 20, 20, X, Z)
h, Gx, Gz = orn(h20, *K), orn(gx, *K), orn(gz, *K); egim = np.hypot(Gx, Gz)
O, KAR, GOLGE = [], [], []
for g, (el, az) in GECIS.items():
    a = []
    for b in BANT: v, j = oku(g, b); a.append(orn(v, j['ox'], j['oy'], 20, -20, E, N))
    a = np.stack(a); e, y = math.radians(el), math.radians(az); lx, lz, ly = math.sin(y) * math.cos(e), -math.cos(y) * math.cos(e), math.sin(e)  # +x doğu, −z kuzey
    ci = np.clip((-Gx * lx - Gz * lz + ly) / np.sqrt(1 + egim ** 2) / ly, 0, 1.5); nds = (a[1] - a[4]) / (a[1] + a[4] + 1e-4); kar = ss(.15, .45, nds) * ss(.10, .22, a[1])
    ufuk = np.zeros_like(h)  # düşen gölge: güneşe doğru 40 m adımla yürü
    for u in range(40, 1600, 40): ufuk = np.maximum(ufuk, (orn(h20, X0 - 10, Z0 - 10, 20, 20, X + math.sin(y) * u, Z - math.cos(y) * u) - h) / u)
    GOLGE.append(np.maximum(ss(.16, .02, ci), ss(math.tan(e) * .93, math.tan(e) * 1.07, ufuk)))
    m = (nds < 0) & (a[0] > .01) & (egim > .1) & (GOLGE[-1] < .1); c = ci - ort(ci, 8); k = []
    for q in range(5): L = np.log(np.clip(a[q], .005, None)); L = np.where(nds < 0, L, np.median(L[m])); L = L - ort(L, 8); k.append(float((L[m] * c[m]).sum() / (c[m] ** 2).sum())); a[q] = np.where(kar > .5, a[q], a[q] * np.exp(-k[-1] * (ci - 1)))
    O.append(a); KAR.append(kar); print(g, 'eğim düzeltmesi', ' '.join('%.2f' % v for v in k), ' kar %.2f km²' % (kar.mean() * GEN * BOY / 1e6))
O, KAR, GOLGE = np.array(O), np.array(KAR), np.array(GOLGE); buz = np.median(KAR, 0)
# Renk: kalıcı buzda bütün sahnelerin, geri kalanda yalnız o gün karsız olan sahnelerin ortancası (geçici kar şeritleri renge karışmaz)
sirala = np.where((KAR > .25)[:, None] & (buz < .5)[None, None], np.nan, O)
with np.errstate(all='ignore'):
    import warnings; warnings.simplefilter('ignore'); R = np.nanmedian(sirala, 0)
bos = np.isnan(R[0]); R = np.where(bos, np.min(O, 0), R)
# Gölge: güneşin hiç vurmadığı yer (hesapla) ya da dik yerde koyu ve mavimsi piksel (yalnız gök ışığı) → rengi çevresindeki aydınlık kayadan doldurulur
golge = np.maximum(np.median(GOLGE, 0), ss(.62, .80, ort(np.where(egim > .45, 1., 0.), 3)) * ss(.055, .035, R[0]) * ss(.80, .95, R[2] / R[0])) * (buz < .5); golge = np.clip(ort(golge, 1) * 2, 0, 1); dolu = np.where((golge > .05) | (buz > .3), 0., 1.) + 1e-9
Y, w = np.zeros_like(R), np.zeros_like(h)
for r, pay in ((3, 1.), (8, .05), (24, .001)): t = ort(ort(dolu, r), r) * pay; w += t; Y += np.stack([ort(ort(dolu * v, r), r) * pay for v in R])
R = R * (1 - golge) + Y / w * golge
print('gölgeden doldurulan %.2f km²' % ((golge > .5).mean() * GEN * BOY / 1e6))
RGB = np.moveaxis(R[:3], 0, -1); resim = Image.fromarray(np.round(srgb(RGB).clip(0, 1) * 255).astype(np.uint8))
nx, nz = np.meshgrid(np.arange(NX) * W / (NX - 1), np.arange(NZ) * H / (NZ - 1)); B = np.mean([orn(buz.astype(np.float32), 0, 0, 1, 1, nx + a, nz + b) for a in (-.7, 0, .7) for b in (-.7, 0, .7)], 0); BUZ = np.round(B * 255).astype(np.uint8)  # düğümün çevresindeki 45 m'nin ortalaması
if '--yaz' in sys.argv:
    f = os.path.join(KOK, 'ornek/veri/agridagi-renk.jpg')
    for q in range(93, 60, -2):
        resim.save(f, quality=q, subsampling=0, optimize=True)
        if os.path.getsize(f) <= 300_000: break
    BUZ.tofile(os.path.join(KOK, 'ornek/veri/agridagi-buz.bin')); print('yazıldı: agridagi-renk.jpg', resim.size, os.path.getsize(f) // 1024, 'KB, kalite', q, '· agridagi-buz.bin', BUZ.size, 'bayt')

# renk.txt: ortanca renkler
with open(os.path.join(KOK, 'ornek/veri/agridagi-ortu.bin'), 'rb') as f: ORTU = np.frombuffer(f.read(), np.uint8).reshape(NZ, NX)[np.clip(np.round((Z - Z0) / D['dz']).astype(int), 0, NZ - 1), np.clip(np.round((X - X0) / D['dx']).astype(int), 0, NX - 1)]
nd = (R[3] - R[0]) / (R[3] + R[0]); by, kc = np.hypot(X - 14603, Z + 20135), np.hypot(X - 24501, Z + 14195); par = (R[0] + R[1] + R[2]) / 3; cz = buz < .1; tk = O[1]  # 2 Eylül 2024: yeni kar yağmış gün
hexr = lambda v: '#' + ''.join('%02x' % int(round(float(srgb(np.clip(q, 0, 1))) * 255)) for q in v)
S = [('otlu etek, kuru (güney, 1700–2400 m)', cz & (ORTU == 30) & (h < 2400) & (h > 1700) & (Z > -14000) & (kc > 5000)), ('otlu yamaç, orta (2400–3000 m)', cz & (ORTU == 30) & (h > 2400) & (h < 3000) & (kc > 4500)),
     ('yeşil kalan ot (NDVI > 0,35)', cz & (nd > .35) & (ORTU != 10)), ('huş ormanı (Küçük Ağrı kuzeyi)', (ORTU == 10) & (nd > .5)), ('lav (koyu, bitkisiz, 2000–3400 m)', cz & (h > 2000) & (h < 3400) & (par < .085) & (nd < .2) & (egim < .7)),
     ('üst yamaç taşı (3400–4300 m)', cz & (h > 3400) & (h < 4300) & (nd < .16) & (golge < .05) & (egim < .75)), ('kuzey uçurumu, güneş gören kaya', cz & (X > 13800) & (X < 19000) & (Z < -20000) & (egim > .9) & (golge < .05)),
     ('kuzey uçurumu, sarı bozuşmuş kaya', cz & (X > 14300) & (X < 16300) & (Z < -21000) & (Z > -23600) & (R[0] / R[2] > 1.9) & (egim > .3)), ('kızıl cüruf (koniler, kuzeybatı yamaç)', cz & (R[0] / R[1] > 1.42) & (h < 4300)),
     ('Küçük Ağrı, koninin üstü (r < 1200 m)', (kc < 1200) & cz), ('Küçük Ağrı, koyu güney oluğu', (kc < 2300) & (kc > 700) & (Z > -14195) & (par < np.quantile(par[kc < 2300], .15)))]
L = ['AĞRI DAĞI YÜZEY RENKLERİ (Sentinel-2 L2A yüzey yansıması; 28.08.2024, 02.09.2024, 18.08.2025, 30.08.2025, 23.08.2026, 17.09.2026 ortancası)', 'hex = sRGB; doğrusal karşılığı gerçek yansıma, three.js malzeme rengi olarak doğrudan kullanılabilir. 22 m piksel ortalaması olduğu için taş arası gölgeler içindedir:', 'yakın plan doku rengi biraz daha açık olmalı (Tendürek\'te 1,32 kat kullanıldı). uydu.jpg 1,8 kat aydınlatılmıştır. Karşıtlık düşük: en koyu lav ile kuru ot arası ~2 kat.', '']
for ad, m in S: L.append(f'{ad:46s}{hexr(np.median(R[:3][:, m], 1))}   yansıma {" ".join("%.3f" % v for v in np.median(R[:3][:, m], 1))}   ({m.sum() * GEN * BOY / W / H / 1e6:.2f} km²)')
bz = np.median(O[2:4], 0); m = (buz > .9) & (bz[3] / bz[1] < .85); L.append(f'{"buzul buzu, çıplak (2025, kar en azken)":46s}{hexr(np.median(bz[:3][:, m], 1))}   yansıma {" ".join("%.3f" % v for v in np.median(bz[:3][:, m], 1))}   ({m.sum() * GEN * BOY / W / H / 1e6:.2f} km²)')
m = (buz > .9) & (bz[3] / bz[1] >= .85); L.append(f'{"yaşlı, kirli kar (firn, ağustos 2025)":46s}{hexr(np.median(bz[:3][:, m], 1))}   yansıma {" ".join("%.3f" % v for v in np.median(bz[:3][:, m], 1))}   ({m.sum() * GEN * BOY / W / H / 1e6:.2f} km²)')
m = (buz > .9) & (h > 4600); L.append(f'{"taze kar (02.09.2024, 4600 m üstü)":46s}{hexr(np.median(tk[:3][:, m], 1))}   yansıma {" ".join("%.3f" % v for v in np.median(tk[:3][:, m], 1))}')
alan = GEN * BOY / W / H / 1e6; bag = buz > .5
L += ['', f'Yaz sonunda kalan kar ve buz: {bag.sum() * alan:.2f} km² (yarıdan çok geçişte karlı); her geçişte karlı olan {(KAR.min(0) > .5).sum() * alan:.2f} km². Geçişlere göre: ' + ', '.join(f'{g[4:]} {(k > .5).sum() * alan:.1f}' for g, k in zip(GECIS, KAR)),
      'Buzun alt sınırı (yöne göre, zirveden dışarı; kesintisiz örtünün bittiği yükseklik):']
for ad, a in (('kuzey', 0), ('kuzeydoğu', 45), ('doğu', 90), ('güneydoğu', 135), ('güney', 180), ('güneybatı', 225), ('batı', 270), ('kuzeybatı', 315)):
    r = np.arange(200, 3500, 20.); q = orn(buz.astype(np.float32), X0, Z0, GEN / W, BOY / H, 14603 + math.sin(math.radians(a)) * r, -20135 - math.cos(math.radians(a)) * r); k = np.argmax(np.convolve(q < .3, np.ones(6), 'valid') > 5.5); L.append(f'  {ad:10s} {orn(h20, X0 - 10, Z0 - 10, 20, 20, np.array([14603 + math.sin(math.radians(a)) * r[k]]), np.array([-20135 - math.cos(math.radians(a)) * r[k]]))[0]:.0f} m  (zirveden {r[k]:.0f} m)')
print('\n'.join(L)); open(os.path.join(CIK, 'renk.txt'), 'w', encoding='utf8').write('\n'.join(L) + '\n')

# bakmak için (kuzey yukarı, 1 piksel ~22,5 m): gerçek renk 1,8 kat aydınlık; buz mavi, kabartma üstünde
Image.fromarray((srgb(RGB * 1.8).clip(0, 1) * 255).astype(np.uint8)).save(os.path.join(CIK, 'uydu.jpg'), quality=93)
g = np.clip((Gx * .5 + Gz * .5 + .75) / np.sqrt(1 + egim ** 2) / 1.1, 0, 1)[..., None] * 235; A = np.asarray(Image.fromarray(BUZ).resize((W, H), Image.BILINEAR))[..., None] / 255.
Image.fromarray(np.clip(g * (1 - .8 * A) + np.array([40, 120, 230]) * .8 * A * (.45 + .55 * g / 200), 0, 255).astype(np.uint8)).save(os.path.join(CIK, 'buz.jpg'), quality=90)
