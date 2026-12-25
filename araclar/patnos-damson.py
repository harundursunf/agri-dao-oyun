# patnos-damolc.py ölçümünden her binanın bugünkü (Esri) dam çizgisi, yüksekliği ve durumu.
#   python araclar/patnos-damson.py olc <i> <n>    kenar puanı ve zayıf eşleşenleri yeniden arama (paylar yan yana) → dam2-<i>.json
#   python araclar/patnos-damson.py yaz            hepsini birleştirir → ciktilar/onbellek/patnos/bina-esri.json: { id: {p, h, d} }  d: 1 güvenli, 2 kenardan bulundu, 0 yok (yıkılmış ya da baştan yapılmış)
# Oyun çerçevesi: Bing/OSM zemini. Esri'nin zemini G kadar kayık; dam ayrıca metre yükseklik başına UF kadar (Esri yatması − Bing yatması).
# G ve UF 2026-12-24'te ölçüldü: 7107 binada kayma ile kuzeydeki gölge boyu birlikte (gölge 1,5 m → 3,4; 9 m → 6,1), yol ve duvar ilintisi (2,8; 3,35) ile tutarlı.
import sys, json, math, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importlib import import_module
B = import_module('patnos-bak'); G = np.array([2.75, 3.2]); UF = np.array([.27, .12]); LB = np.array([-.41, .24]); ON = B.KOK + '/ciktilar/onbellek/patnos/'; S = 4
def kirp(P, Q): # dışbükeye yakın P'yi Q ile keser (Sutherland-Hodgman); ikisi de aynı yönde
    al = lambda p: sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))); y = 1 if al(Q) > 0 else -1; O = [tuple(v) for v in P]
    for i in range(len(Q)):
        a, b = Q[i], Q[(i + 1) % len(Q)]; ic = lambda p: y * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) >= -1e-9; N = []
        for k in range(len(O)):
            p, q = O[k], O[(k + 1) % len(O)]; ip, iq = ic(p), ic(q)
            if ip: N.append(p)
            if ip != iq:
                ux, uz, vx, vz = b[0] - a[0], b[1] - a[1], q[0] - p[0], q[1] - p[1]; d = ux * vz - uz * vx
                if abs(d) > 1e-9: t = (ux * (a[1] - p[1]) - uz * (a[0] - p[0])) / d; N.append((p[0] + vx * t, p[1] + vz * t))
        O = N
        if len(O) < 3: return []
    return O
class Yer:
    def __init__(s, x0, z0, x1, z1): im, _ = B.kare(18, x0, z0, x1, z1, S, (0, 0), 'esri'); s.o = np.array([x0, z0]); s.L = np.asarray(im.convert('L')).astype(np.float32)
    def orn(s, X): f = (X - s.o) * S - .5; H, W = s.L.shape; i = np.clip(np.floor(f[..., 0]).astype(int), 0, W - 2); j = np.clip(np.floor(f[..., 1]).astype(int), 0, H - 2); t = np.clip(f[..., 0] - i, 0, 1); u = np.clip(f[..., 1] - j, 0, 1); L = s.L; return (L[j, i] * (1 - t) + L[j, i + 1] * t) * (1 - u) + (L[j + 1, i] * (1 - t) + L[j + 1, i + 1] * t) * u
    def kenar(s, q, D): # q: dam çizgisi (n,2), D: aday kaymalar (m,2) → kenar boyunca içeri/dışarı parlaklık farkı (m)
        X, N = [], []
        for a, b in zip(q, np.roll(q, -1, 0)):
            l = np.hypot(*(b - a))
            if l < 1.5: continue
            t = np.arange(.6, l - .5, .7) / l
            if len(t): X.append(a + (b - a) * t[:, None]); N.append(np.repeat([[(b - a)[1] / l, -(b - a)[0] / l]], len(t), 0))
        if not X: return np.zeros(len(D))
        X, N = np.concatenate(X), np.concatenate(N); P = X[None] + D[:, None]; return np.abs(s.orn(P + N * .6) - s.orn(P - N * .6)).mean(1)
if sys.argv[1] == 'olc':
    pay, n = int(sys.argv[2]), int(sys.argv[3]); H = json.load(open(ON + 'bina-ham.json')); R = {r[0]: r for i in range(3) for r in json.load(open(f'{ON}dam-{i}.json'))}; D = 400; K = {}; O = []
    for no, b in enumerate(H): q = np.array(b['p']).reshape(-1, 2).mean(0); K.setdefault((int(q[0] // D), int(q[1] // D)), []).append(no)
    ince = np.array([(a, c) for a in np.arange(-1, 1.01, .5) for c in np.arange(-1, 1.01, .5)]); genis = np.array([G + UF * h + (a, c) for h in (2.5, 5, 8, 12, 16) for a in (-1.2, -.6, 0, .6, 1.2) for c in (-1.2, -.6, 0, .6, 1.2)])
    for a, c in sorted(K, key=lambda k: -len(K[k]))[pay::n]:
        Y = Yer(a * D - 60, c * D - 60, (a + 1) * D + 60, (c + 1) * D + 60)
        for no in K[(a, c)]:
            q = np.array(H[no]['p']).reshape(-1, 2); r = R.get(no); d = np.array(r[1:3]) if r else G + UF * 3.5; E1 = Y.kenar(q, d + ince); E2 = Y.kenar(q, genis); u = np.array([(x, z) for x in (-9, -5, 5, 9) for z in (-9, -5, 5, 9)]); taban = float(np.median(Y.kenar(q, G + UF * 3 + u))) # çevredeki rastgele yerde kenar puanı: ölçek
            O.append([no, round(float(E1.max()), 1), *[round(float(v), 2) for v in d + ince[E1.argmax()]], round(float(E2.max()), 1), *[round(float(v), 2) for v in genis[E2.argmax()]], round(taban, 1)])
    json.dump(O, open(f'{ON}dam2-{pay}.json', 'w')); print(pay, len(O))
else:
    H = json.load(open(ON + 'bina-ham.json')); R = {r[0]: r for i in range(3) for r in json.load(open(f'{ON}dam-{i}.json'))}; E = {r[0]: r for f in os.listdir(ON) if f.startswith('dam2-') for r in json.load(open(ON + f))}
    C = np.array([np.array(b['p']).reshape(-1, 2).mean(0) for b in H]); dd = np.array([(R[i][1], R[i][2]) if i in R else (0, 0) for i in range(len(H))]); iyi = np.array([i in R and R[i][3] > .5 and R[i][3] - R[i][4] > .07 and np.hypot(R[i][1] - 3.7, R[i][2] - 3.6) < 5 for i in range(len(H))]); gen = np.median(dd[iyi], 0)
    say = {0: 0, 1: 0, 2: 0}; cik = {}; hs = []; kx = np.floor(C / 200).astype(int); yer = {}
    for k in {tuple(v) for v in kx}: # yerel zemin kayması: çevredeki (450 m) güvenli evlerin ortancası, bütün kasabanınkine göre farkı (en çok 0,8 m)
        m = iyi & (np.hypot(*(C - (np.array(k) + .5) * 200).T) < 450); yer[k] = G + (np.clip(np.median(dd[m], 0) - gen, -.8, .8) if m.sum() > 25 else 0)
    for i, b in enumerate(H):
        g = yer[tuple(kx[i])]; r, e = R.get(i), E[i]; orn1 = e[1] / max(e[7], 4); orn2 = e[4] / max(e[7], 4)
        if iyi[i] or (r and r[3] > .45 and orn1 > 1.5 and np.hypot(r[1] - gen[0], r[2] - gen[1]) < 3): d, t = np.array(r[1:3]), 1
        elif orn2 > 1.75 and e[4] > 14: d, t = np.array(e[5:7]), 2
        else: d, t = g + UF * 3.5, 0
        h = float(np.clip((d - g) @ UF / (UF @ UF), 2.5, 24)); say[t] += 1; hs.append(h); q = np.array(b['p']).reshape(-1, 2)
        if h >= 8 and t == 1: k = kirp(q, q + LB * h); al = lambda p: abs(sum(p[j][0] * p[(j + 1) % len(p)][1] - p[(j + 1) % len(p)][0] * p[j][1] for j in range(len(p)))) / 2; k = [v for j, v in enumerate(k) if math.dist(v, k[j - 1]) > .8]; q = np.array(k) if len(k) > 3 and al(k) > 45 else q # MS çizgisi yüksek binada Bing'de görünen doğu ve kuzey cephesini de içerir
        cik[b['id']] = dict(p=[round(float(v), 1) for v in (q + d - g).ravel()], h=round(h, 1), d=t, pu=round(r[3], 2) if r else 0, k=round(orn1, 2), k2=round(orn2, 2), g=[round(float(v), 2) for v in g])
    json.dump(cik, open(ON + 'bina-esri.json', 'w')); print('durum', say, 'kimlik', len(cik), '/', len(H), 'yükseklik yüzdelik', np.percentile(hs, [5, 25, 50, 75, 90, 95, 99]).round(1)); print('yerel zemin', np.percentile(np.array(list(yer.values())), [5, 50, 95], axis=0).round(2).tolist())
