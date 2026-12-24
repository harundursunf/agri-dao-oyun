# Diyadin'in uydusunda kat okuma: python araclar/diyadin-kat.py <parça> [--yaz]
# Dam doğu-kuzeydoğuya kaymış, gölge kuzeybatıya düşüyor: dam kenarından batı-kuzeybatıya uzanan koyu şerit (batı duvarı + gölge) yüksekliğin 0,517 katıdır (kat başına 1,55 m).
# Ölçü: üç minare (araclar/ilce/diyadin.mjs, egiklik). --yaz: araclar/ilce/diyadin/komut/<parça>-kat.txt ('kat no:k …', yalnız kurulumdakinden farklı olanlar)
import sys, json, math, os
import numpy as np
from PIL import Image, ImageDraw
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ad = sys.argv[1]; K = os.path.join(KOK, 'ciktilar/mahalle/diyadin', ad)
M = np.load(os.path.join(K, 'moz.npy'), mmap_mode='r'); X0, Z0, X1, Z1, PS = json.load(open(os.path.join(K, 'kutu.json')))
B = json.load(open(os.path.join(K, 'bina-son.json')))['binalar']; H, W, _ = M.shape
UX, UZ, ORAN, KAT = -0.884, -0.468, 0.517, 3.0
def kes(p, pay):
    q = np.array(p, float).reshape(-1, 2); a = q.min(0) - pay; b = q.max(0) + pay
    i0, j0, i1, j1 = max(0, int((a[0] - X0) * PS)), max(0, int((a[1] - Z0) * PS)), min(W, int((b[0] - X0) * PS)), min(H, int((b[1] - Z0) * PS))
    if i1 - i0 < 6 or j1 - j0 < 6: return None
    F = np.asarray(M[j0:j1, i0:i1]).astype(np.float32); L = .3 * F[..., 0] + .59 * F[..., 1] + .11 * F[..., 2]
    im = Image.new('L', (i1 - i0, j1 - j0)); ImageDraw.Draw(im).polygon([((x - X0) * PS - i0, (z - Z0) * PS - j0) for x, z in q], fill=1)
    return F, L, np.asarray(im).astype(bool)
def serit(p): # koyu şeridin boyu (m) ve ne kadar düzenli olduğu
    r = kes(p, 14)
    if r is None: return None
    F, L, m = r; h, w = m.shape; v = []
    # kenar pikselleri: şerit yönünde bir adım dışarısı dam olmayanlar
    ys, xs = np.nonzero(m); dis = lambda y, x: not (0 <= y < h and 0 <= x < w and m[y, x])
    kenar = [(y, x) for y, x in zip(ys, xs) if dis(int(round(y + UZ * 1.6)), int(round(x + UX * 1.6)))]
    for y, x in kenar[::max(1, len(kenar) // 40)]:
        t, son, bos, bas = 0.0, 0.0, 0, None
        while t < 11:
            j, i = int(round(y + UZ * t * PS)), int(round(x + UX * t * PS))
            if not (0 <= j < h and 0 <= i < w): break
            f = F[j, i]; koyu = L[j, i] < 62 and not (f[1] > f[0] * 1.35 and f[1] > 48) # koyu yeşil: ağaç ya da çayır gölgesi sayılmaz
            if koyu: son = t; bos = 0; bas = t if bas is None else bas
            else:
                bos += 1
                if (bas is None and t > 1.6) or (bas is not None and bos > 3): break
            t += 1 / PS
        v.append(son)
    if len(v) < 5: return None
    v = np.array(v); return float(np.percentile(v, 60)), float(np.percentile(v, 80) - np.percentile(v, 35))
def alan(p): return abs(sum(p[i] * p[(i + 3) % len(p)] - p[(i + 2) % len(p)] * p[i + 1] for i in range(0, len(p), 2))) / 2
cik, say, degisen = [], {}, 0
for b in B:
    s = serit(b['p']); A = alan(b['p'])
    if s is None: k = 1
    else:
        g, yay = s; k = max(1, round(g / (ORAN * KAT) + 0.05))
        # küçük evde uzun koyu boy çoğunlukla bitişik ağaç ya da duvar gölgesidir
        if A < 55: k = 1
        elif A < 120: k = min(k, 2)
        elif A < 200: k = min(k, 3)
        if yay > 2.4 and k > 2: k = 2
        k = min(k, 6)
    say[k] = say.get(k, 0) + 1; b['_k'] = k; b['_g'] = None if s is None else round(s[0], 1)
    if b['no'] < 2000 and k != b['kat']: cik.append(f"{b['no']}:{k}"); degisen += 1
print(ad, 'kat dağılımı', dict(sorted(say.items())), '· kurulumdakinden farklı', degisen)
print('3 kat ve üstü:', '  '.join(f"no {b['no']} ({b['p'][0]:.0f},{b['p'][1]:.0f}) {b['_k']} kat, şerit {b['_g']} m, {alan(b['p']):.0f} m²" for b in B if b['_k'] >= 3)[:3000])
if '--yaz' in sys.argv:
    d = os.path.join(KOK, 'araclar/ilce/diyadin/komut'); os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, ad + '-kat.txt'), 'w', encoding='utf8', newline='\n') as f: f.write(f"// {ad}: katlar batı-kuzeybatıdaki koyu şeritten (araclar/diyadin-kat.py)\n" + ''.join('kat ' + ' '.join(cik[i:i + 14]) + '\n' for i in range(0, len(cik), 14)))
