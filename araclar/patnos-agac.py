# Patnos'un ağaçları: yaz mozaiğinden (moz-yaz.npy, Bing) koyu yeşil ve pürüzlü taçlar. mahalle-yesil-olc.py'den SONRA koşar, yalnız yesil.json'daki "agac" listesini yazar (araclar/tutak-agac.py örneğinden; eşikler bu görüntüye göre).
#   python araclar/patnos-agac.py <parça> … [--bak <parça> x0,z0,x1,z1 <çıktı.jpg>]
# Yaz görüntüsü eski (2011-2022): bugünkü binaların altında kalan taçlar maskeyle düşer; bugünkü karede (moz.npy) çıplak toprak ya da düz çim olan yerde taç sayılmaz.
import sys, json, os, numpy as np
from PIL import Image, ImageDraw
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/ciktilar/mahalle/patnos/'; arg = sys.argv[1:]; bak = None
if '--bak' in arg: i = arg.index('--bak'); bak = arg[i + 1:i + 4]; arg = arg[:i] + arg[i + 4:]
def yum(a, r):
    for ax in (0, 1):
        c = np.cumsum(np.concatenate([np.zeros_like(a.take([0], ax)), a], ax), ax, dtype=np.float64); N = a.shape[ax]; i0 = np.clip(np.arange(N) - r, 0, N); i1 = np.clip(np.arange(N) + r + 1, 0, N); s = [1, 1]; s[ax] = N; a = ((c.take(i1, ax) - c.take(i0, ax)) / (i1 - i0).reshape(s)).astype(np.float32)
    return a
def kucult(M, H, W, n): return np.asarray(M[:H * n, :W * n]).reshape(H, n, W, n, 3).astype(np.float32).mean((1, 3))
for ad in arg:
    K = KOK + ad + '/'; M = np.load(K + 'moz-yaz.npy', mmap_mode='r'); E = np.load(K + 'moz.npy', mmap_mode='r'); X0, Z0, _, _, PS = json.load(open(K + 'kutu.json')); J = json.load(open(K + 'bina-son.json')); Y = json.load(open(K + 'yol-son.json'))['yollar']
    n = int(PS // 2); H, W = M.shape[0] // n, M.shape[1] // n; Q = PS / n; f = kucult(M, H, W, n); R, G, B = (yum(f[..., i], 1) for i in range(3)); L = .3 * f[..., 0] + .59 * f[..., 1] + .11 * f[..., 2]; Lm = yum(L, 1); pur = np.sqrt(np.maximum(0, yum(L * L, 4) - yum(L, 4) ** 2))
    e = kucult(E, H, W, n); eL = .3 * e[..., 0] + .59 * e[..., 1] + .11 * e[..., 2]; ep = np.sqrt(np.maximum(0, yum(eL * eL, 4) - yum(eL, 4) ** 2)); del e
    im = Image.new('L', (W, H)); d = ImageDraw.Draw(im); pol = lambda q, v: d.polygon([((x - X0) * Q, (z - Z0) * Q) for x, z in q], fill=v); pol(np.array(J['sinir']).reshape(-1, 2), 1)
    for h in J['alan']: pol(np.array(h).reshape(-1, 2), 0)
    for b in J['binalar']:
        q = np.array(b['p']).reshape(-1, 2); c = q.mean(0); r = np.hypot(*(q - c).T).mean(); q = c + (q - c) * (1 + 1.1 / r)
        for t in np.linspace(0, 1, 7): pol(q + np.array([-.8, -1.7]) * max(1, b['kat']) * t, 0) # dam ve kuzeyindeki gölge
    for y in Y: d.line([((y['p'][i] - X0) * Q, (y['p'][i + 1] - Z0) * Q) for i in range(0, len(y['p']), 2)], fill=0, width=int((y['g'] + 2) * Q))
    bos = np.asarray(im) > 0; tac = ((G > R * 1.14) & (G > B * 1.06) & (Lm < 47)).astype(np.float32); puan = yum(tac, 3) * bos * (pur > 10) * (ep > 5) # 3,5 m pencere; çim taçtan açıktır (parlaklık çimde 49-74, taçta 8-50); bugün dümdüz görünen yerde ağaç kalmamıştır
    ag = []; dolu = np.zeros((H, W), bool); rs = np.random.RandomState(7); buyuk = yum(tac, 9)
    for k in np.argsort(-puan, axis=None):
        y, x = divmod(int(k), W); v = puan[y, x]
        if v < .52: break
        if dolu[y, x]: continue
        rr = int((5.2 + rs.rand() * 2.4 + (1.4 if buyuk[y, x] > .7 else 0)) * Q); dolu[max(0, y - rr):y + rr + 1, max(0, x - rr):x + rr + 1] = 1; ag.append([round(x / Q + X0, 1), round(y / Q + Z0, 1), round(max(.8, float(v)), 2), 0.0])
    j = json.load(open(K + 'yesil.json')); once = len(j['agac']); j['agac'] = ag; json.dump(j, open(K + 'yesil.json', 'w')); print(ad.ljust(13), 'ağaç', once, '→', len(ag))
    if bak and bak[0] == ad:
        x0, z0, x1, z1 = map(float, bak[1].split(',')); o = Image.fromarray(np.asarray(M[int((z0 - Z0) * PS):int((z1 - Z0) * PS), int((x0 - X0) * PS):int((x1 - X0) * PS)])); s = 1200 / o.width; o = o.resize((1200, int(o.height * s))); d = ImageDraw.Draw(o); s *= PS
        for a in ag: x, y = (a[0] - x0) * s, (a[1] - z0) * s; d.ellipse([x - 5, y - 5, x + 5, y + 5], outline='red', width=2)
        o.save(bak[2], quality=85)
