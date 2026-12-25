# Haritada olmayan sokakları aramak için uydudan geçilebilirlik ızgarası (1 m). python araclar/patnos-sokak-ham.py <parça> [parça …]
# Çıktı: ciktilar/onbellek/patnos/sokak/<parça>.bin (uint8: 0 bina, 1–250 metre başına güçlük × 20) + .json (kutu). Sokağı araclar/patnos-sokak.mjs arar.
# Güçlük: yeşil bahçe pahalı, ince koyu duvar çizgisini kesmek çok pahalı, düz toprak/asfalt ucuz.
import sys, json, os, importlib.util, numpy as np
from PIL import Image, ImageDraw
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); C = KOK + '/ciktilar/onbellek/patnos/sokak/'; os.makedirs(C, exist_ok=True)
s = importlib.util.spec_from_file_location('bak', KOK + '/araclar/patnos-bak.py'); bak = importlib.util.module_from_spec(s); s.loader.exec_module(bak)
PARCA = json.load(open(KOK + '/araclar/ilce/patnos/parca.json', encoding='utf8')); B = [([v + b['g'][i & 1] for i, v in enumerate(b['p'])], b['h'] or 3, b['d']) for b in json.load(open(KOK + '/ciktilar/onbellek/patnos/bina-esri.json')).values() if b['d']]
S = 3 # ölçüm piksel/m
def yum(a, n):
    for ax in (0, 1):
        a = np.moveaxis(a, ax, 0); c = np.cumsum(np.concatenate([np.zeros_like(a[:1]), a]), 0); N = a.shape[0]; i0 = np.clip(np.arange(N) - n, 0, N); i1 = np.clip(np.arange(N) + n + 1, 0, N); a = np.moveaxis((c[i1] - c[i0]) / (i1 - i0).reshape(-1, 1), 0, ax)
    return a
def duvar(L): # ince koyu çizgi: 8 yönde 5 m boyunca ortalama, iki yanı (±1,3 m) ondan ne kadar aydınlık. Kaydırılmış görünümler şerit şerit toplanır (dizi kopyalanmaz)
    H, W = L.shape; en = np.zeros_like(L); A, C = 8, 5; w = 1.35 * S
    for j0 in range(0, H, 192):
        j1 = min(H, j0 + 192); P = L[np.arange(j0 - A - C, j1 + A + C) % H]; P = np.concatenate([P[:, -(A + C):], P, P[:, :A + C]], 1); h, g = j1 - j0 + 2 * C, W + 2 * C; e = en[j0:j1]
        for k in range(8):
            a = np.pi * k / 8; ux, uz = np.cos(a), np.sin(a); t = np.zeros((h, g), np.float32)
            for q in range(-7, 8, 2): x, z = round(ux * q), round(uz * q); t += P[A - z:A - z + h, A - x:A - x + g]
            t /= 8; al = lambda dx, dz: t[C - dz:C - dz + j1 - j0, C - dx:C - dx + W]; d = np.minimum(al(round(-uz * w), round(ux * w)), al(round(uz * w), round(-ux * w))); d -= al(0, 0); np.maximum(e, d, out=e)
    return en
for ad in sys.argv[1:]:
    p = PARCA[ad]['p']; X = [v[0] for v in p]; Z = [v[1] for v in p]; k = [int(min(X)) - 60, int(min(Z)) - 60, int(max(X)) + 60, int(max(Z)) + 60]; im, _ = bak.kare(18, *k, S); F = np.asarray(im).astype(np.float32); L = F @ np.array([.3, .59, .11], np.float32); H, W = L.shape
    yes = yum(2 * F[..., 1] - F[..., 0] - F[..., 2], 3); D = duvar(yum(L, 0)); LY = yum(L, 3); doku = np.sqrt(np.maximum(0, yum(L * L, 4) - yum(L, 4) ** 2))
    g = 1 + np.clip((yes - 6) / 9, 0, 3.2) + np.clip((doku - 9) / 14, 0, 1.6) + np.clip((D - 9) / 5, 0, 9) + np.where(LY < 48, 1.5, 0); g = np.where((LY > 175) & (yes < 8), np.maximum(g, 1.2), g)
    h2, w2 = H // S, W // S; q = g[:h2 * S, :w2 * S].reshape(h2, S, w2, S); G = np.maximum(q.mean((1, 3)), .75 * q.max((1, 3)))
    m = Image.new('L', (w2 * 2, h2 * 2)); y = Image.new('L', (w2 * 2, h2 * 2)); d = ImageDraw.Draw(m); e = ImageDraw.Draw(y)
    for r, h, du in B:
        if not (k[0] - 20 < r[0] < k[2] + 20 and k[1] - 20 < r[1] < k[3] + 20): continue
        t = [((r[i] + .14 * h - k[0]) * 2, (r[i + 1] - .36 * h - k[1]) * 2) for i in range(0, len(r), 2)]; cx = sum(v[0] for v in t) / len(t); cz = sum(v[1] for v in t) / len(t); e.polygon([(v[0] + (4 if v[0] > cx else -4), v[1] + (4 if v[1] > cz else -4)) for v in t], fill=1); d.polygon(t, fill=1)
    bi = np.asarray(m).reshape(h2, 2, w2, 2).mean((1, 3)) >= .5; ya = np.asarray(y).reshape(h2, 2, w2, 2).max((1, 3)) > 0; G = np.where(ya, G + 1.2, G); K = np.clip(np.round(G * 20), 1, 250).astype(np.uint8); K[bi] = 0
    # yüzey rengi (toprak mı): kırmızı-mavi farkı, ayrı katman
    rb = np.clip(yum(F[..., 0] - F[..., 2], 2)[S // 2::S, S // 2::S][:h2, :w2] + 100, 0, 255).astype(np.uint8); open(C + ad + '.bin', 'wb').write(K.tobytes() + rb.tobytes()); json.dump({'x0': k[0], 'z0': k[1], 'nx': w2, 'nz': h2}, open(C + ad + '.json', 'w')); print(ad, w2, h2, 'bina', round(float(bi.mean()), 3), 'ortanca', float(np.median(G)))
