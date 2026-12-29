# Doğubayazıt'ta evlerin arasındaki zeminin türü: uydudan 4 m'lik hücrelerde beton/çakıl, kuru ot ve yeşil payı (görüntünün kendisi değil, üç sayı).
#   python araclar/bazit-zemin.py <alan.json> <bina.json> [bak çıktı.jpg x0 z0 x1 z1 …]
#   alan.json: sehir.sehirZemin (mahalle.js'ten sonra), bina.json: bina tabanları → çatı rengi zemine karışmasın. Karolar: ciktilar/mahalle/karo/bing (depoya girmez).
#   Çıktı: ornek/veri/zemin.bin (hücre başına 1 bayt: 2 bit beton, 3 bit kuru ot, 3 bit yeşil) + zemin.json. Oyunda ilce.js ilceZeminBoya okur. Öbür ilçelerinki: ilce-zemin-sinif.py
#   512 m'lik karelerle çalışır (bellek küçük kalsın), kareler yan yana koşar.
import sys, math, json, os, time
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw
T0 = time.time(); KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V0 = os.path.join(KOK, 'ornek/veri'); m = json.load(open(os.path.join(V0, 'meta.json'), encoding='utf8'))
A = [np.array(a['p'], float).reshape(-1, 2) for a in json.load(open(sys.argv[1]))]; B = [np.array(p, float).reshape(-1, 2) for p in json.load(open(sys.argv[2]))]; H, Z, KB = 4, 19, 512; n = 256 * 2 ** Z
S = json.load(open(os.path.join(V0, 'sehir.json'), encoding='utf8')); Y = [(np.array(y['p'], float).reshape(-1, 2), y['g'], y['s']) for y in S['yollar']]
K = np.concatenate(A); x0, z0 = np.floor(K.min(0) / H) * H - 8; x1, z1 = np.ceil(K.max(0) / H) * H + 8; nx, nz = int((x1 - x0) / H), int((z1 - z0) / H); print('kutu', x0, z0, x1, z1, nx, nz)
kutu = lambda L: np.array([[*p.min(0), *p.max(0)] for p in L]); kA, kB, kY = kutu(A), kutu(B), kutu([y[0] for y in Y])
def mer(x, z): q = np.sin(np.radians(m['lat0'] - z / m['mlat'])); return (m['lon0'] + x / m['mlon'] + 180) / 360 * n, (.5 - np.log((1 + q) / (1 - q)) / (4 * math.pi)) * n
def renkli(ax, az, W, D): # karenin 1 m'lik görüntüsü (yalnız bellekte), maskeler
    im = [Image.new('L', (W, D)) for _ in range(3)]; d = [ImageDraw.Draw(i) for i in im]; bul = lambda k, pay=6: np.where((k[:, 0] < ax + W + pay) & (k[:, 2] > ax - pay) & (k[:, 1] < az + D + pay) & (k[:, 3] > az - pay))[0]; o = np.array([ax, az])
    for i in bul(kA): d[0].polygon([tuple(q) for q in A[i] - o], fill=1)
    ic = np.asarray(im[0]) > 0
    if not ic.any(): return None
    for i in bul(kB): q = [tuple(v) for v in B[i] - o]; d[1].polygon(q, fill=1); d[1].line(q + [q[0]], fill=1, width=4) # saçak ve dibindeki gölge zemin sayılmaz
    for i in bul(kY, 20): q = [tuple(v) for v in Y[i][0] - o]; d[1].line(q, fill=1, width=max(1, round(Y[i][1]))); Y[i][2] == 'ana' and d[2].line(q, fill=1, width=4)
    bx, bz = np.arange(W) + ax + .5, np.arange(D) + az + .5; mx, my = mer(bx, 0 * bx)[0].astype(int), mer(0 * bz, bz)[1].astype(int); g = np.zeros((D, W, 3), np.float32)
    for ty in np.unique(my // 256):
        jj = np.where(my // 256 == ty)[0]
        for tx in np.unique(mx // 256):
            try: k = np.asarray(Image.open(os.path.join(KOK, f'ciktilar/mahalle/karo/bing/{Z}-{tx}-{ty}.jpg')).convert('RGB').resize((256, 256)), np.float32)
            except Exception: continue
            ii = np.where(mx // 256 == tx)[0]; k = (np.roll(k, 1, 0) + np.roll(k, -1, 0) + np.roll(k, 1, 1) + np.roll(k, -1, 1) + k) / 5; g[jj[0]:jj[-1] + 1, ii[0]:ii[-1] + 1] = k[(my[jj] % 256)[:, None], (mx[ii] % 256)[None]]
    return g, ic, np.asarray(im[1]) > 0, np.asarray(im[2]) > 0
def paylar(g, ic, dolu_, ana):
    par = g.mean(2); enb = np.maximum(g.max(2), 1); doy = (enb - g.min(2)) / enb; var = (par > 1) & ic & ~dolu_; R, G, Bl = g[..., 0], g[..., 1], g[..., 2]
    yesil = np.clip((G - R + 1) / 9, 0, 1) * np.clip((G - Bl - 9) / 9, 0, 1); isik = (par > 58) & var # ağaç, çalı, çim: yeşili hem kızılından hem mavisinden çok (ev gölgesi değil); öbürlerinde gölge sayılmaz
    kuru = np.clip((doy - .19) / .1, 0, 1) * np.clip((168 - par) / 45, 0, 1) * np.clip((40 - (R - G)) / 12, 0, 1) * (1 - yesil) # kuru ot, çalı çırpı: sarı kahve ve koyuca; çıplak tozlu toprak açık ve soluk; kiremit rengi çatı payı ayıklanır
    beton = np.clip((.2 - doy) / .07, 0, 1) * np.clip((par - 100) / 40, 0, 1) * (1 - yesil); return beton, kuru, yesil, isik, var & (isik | (yesil > .5)), par
top = np.zeros((5, nz, nx), np.float32); icH = np.zeros((nz, nx), bool); renk = []
def kare(q):
    i, j = q; W, D = min(KB, nx * H - i), min(KB, nz * H - j); r = renkli(x0 + i, z0 + j, W, D)
    if r is None: return
    g, ic, dolu_, ana = r; be, ku, ye, isik, wy, par = paylar(g, ic, dolu_, ana); huc = lambda a: a.astype(np.float32).reshape(D // H, H, W // H, H).sum((1, 3)); s = np.s_[j // H:(j + D) // H, i // H:(i + W) // H]
    for k, a in enumerate((be * isik, ku * isik, ye * wy, isik, wy)): top[k][s] = huc(a)
    icH[s] = huc(ic) > 0; seyrek = np.s_[::7, ::7]; f = isik[seyrek]; renk.append(np.concatenate([g[seyrek][f], be[seyrek][f][:, None], ku[seyrek][f][:, None], ye[seyrek][f][:, None]], 1)); ana_ = ana & (par > 90) & ic; ana_.any() and yolR.append(g[ana_][::9])
yolR = []; kareler = [(i, j) for j in range(0, nz * H, KB) for i in range(0, nx * H, KB)]
if 'dene' in sys.argv: # eşik denemesi: yalnız bakılacak pencereler ölçülür, dosya yazılmaz
    ks = list(map(float, sys.argv[sys.argv.index('bak') + 2:sys.argv.index('dene')])); kareler = [(i, j) for i, j in kareler if any(i + KB > ks[q] - x0 - 40 and i < ks[q + 2] - x0 + 40 and j + KB > ks[q + 1] - z0 - 40 and j < ks[q + 3] - z0 + 40 for q in range(0, len(ks), 4))]
with ThreadPoolExecutor(4) as h: list(h.map(kare, kareler))
bet, kur, yes = top[0] / np.maximum(top[3], 1), top[1] / np.maximum(top[3], 1), top[2] / np.maximum(top[4], 1); var = top[4] >= 3
def kut(a, k): p = np.pad(np.cumsum(np.cumsum(np.pad(a.astype(np.float64), k + 1), 0), 1), 0); q = 2 * k + 1; return (p[q:, q:] - p[:-q, q:] - p[q:, :-q] + p[:-q, :-q])[:nz, :nx]
for k in (1, 3): # çatı ve gölge altında kalan hücre komşularından dolar
    s = kut(var, k); dol = ~var & (s > .5)
    for a in (bet, kur, yes): a[:] = np.where(dol, kut(a * var, k) / np.maximum(s, 1e-6), a)
    var = var | dol
def yum(a): p = np.pad(a, 1, mode='edge'); return (4 * a + p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 8
bet, kur, yes = yum(bet), yum(kur), yum(yes); out = (np.round(bet * 3).astype(np.uint8) << 6) | (np.round(kur * 7).astype(np.uint8) << 3) | np.round(yes * 7).astype(np.uint8); out[~var | ~icH] = 0
if 'dene' not in sys.argv: open(os.path.join(V0, 'zemin.bin'), 'wb').write(out.tobytes()); json.dump({'x0': x0, 'z0': z0, 'h': H, 'nx': nx, 'nz': nz, 'uc': 1}, open(os.path.join(V0, 'zemin.json'), 'w'))
import zlib; D = var & icH; print('bayt', out.size, 'sıkışınca', len(zlib.compress(out.tobytes(), 6)), 'beton', round(float(bet[D].mean()), 3), 'kuru ot', round(float(kur[D].mean()), 3), 'yeşil', round(float(yes[D].mean()), 3))
Q = np.concatenate(renk); c = Q[:, :3]; be, ku, ye = Q[:, 3], Q[:, 4], Q[:, 5]; o = lambda s: (c[s].mean(0).round(1).tolist(), round(float(s.mean()), 3)); print('ana yol', np.median(np.concatenate(yolR), 0).round(1).tolist() if yolR else '-', 'zemin', o(ye > -1), 'çıplak', o((ye < .1) & (ku < .1) & (be < .1)), 'kuru', o(ku > .7), 'yeşil', o(ye > .8), 'beton', o(be > .7))
if 'bak' in sys.argv:
    i = sys.argv.index('bak'); ks = list(map(float, [q for q in sys.argv[i + 2:] if q != 'dene'])); sat = []
    for q in range(0, len(ks), 4):
        a, b, W, D = ks[q], ks[q + 1], int(ks[q + 2] - ks[q]), int(ks[q + 3] - ks[q + 1]); g = renkli(a, b, W, D)[0]; i0, j0 = int((a - x0) / H), int((b - z0) / H); hu = lambda M: np.repeat(np.repeat(M[j0:j0 + D // H, i0:i0 + W // H], H, 0), H, 1)[:D, :W]
        s = np.stack([hu(kur), hu(yes), hu(bet)], 2) * 255; sat.append(np.concatenate([g[:s.shape[0], :s.shape[1]], s], 1))
    en = max(s.shape[1] for s in sat); Image.fromarray(np.concatenate([np.pad(s, ((0, 6), (0, en - s.shape[1]), (0, 0))) for s in sat], 0).clip(0, 255).astype(np.uint8)).save(sys.argv[i + 1], quality=88)
print(round(time.time() - T0, 1), 'sn')
