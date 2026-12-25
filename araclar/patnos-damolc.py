# Patnos: hazır (Microsoft) tabanlar eski Bing karesine çizilmiş; asıl kaynak 2025 tarihli Esri. Her binanın damını Bing'den alıp Esri'de arar (normalize çapraz ilinti).
# İki kare ayrı yönden çekildiği için dam kayması = zemin kayması + yükseklik × (Esri yatması − Bing yatması): yer farkından yükseklik çıkar.
#   python araclar/patnos-damolc.py dene                örnek alanlarda kaymaların dağılımı
#   python araclar/patnos-damolc.py hepsi <i> <n>       kasabanın n'de i'nci payı → ciktilar/onbellek/patnos/dam-<i>.json (paylar yan yana koşar, pay başına ~100 MB)
#     satır: [bina-ham sırası, dx, dz, ilinti, ikinci tepe, alan]
import sys, json, math, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importlib import import_module
B = import_module('patnos-bak'); S = 3.0; ARA = 11.0; ORT = (4.5, 4.5) # piksel/m, arama yarıçapı ve ortası (m)
def lum(im): return np.asarray(im.convert('L'), np.float32)
def egim(a): gy, gx = np.gradient(a); return np.hypot(gx, gy)
def ncc(T, A): # T: kalıp h×w, A: arama alanı H×W → (H−h+1)×(W−w+1) normalize ilinti
    h, w = T.shape; H, W = A.shape; t = T - T.mean(); nt = math.sqrt(float((t * t).sum())) + 1e-6; sh = (H + h, W + w)
    c = np.fft.irfft2(np.fft.rfft2(A, sh) * np.conj(np.fft.rfft2(t, sh)), sh)[:H - h + 1, :W - w + 1]
    def kut(Q): s = np.zeros((H + 1, W + 1)); s[1:, 1:] = Q.cumsum(0).cumsum(1); return s[h:, w:] - s[:-h, w:] - s[h:, :-w] + s[:-h, :-w]
    m = kut(A.astype(float)); v = kut(A.astype(float) ** 2) - m * m / (h * w); return c / (nt * np.sqrt(np.maximum(v, 1e-3)))
def altp(q, i): # tepe çevresinde parabol
    if i <= 0 or i >= len(q) - 1: return 0.
    a, b, c = q[i - 1], q[i], q[i + 1]; d = a - 2 * b + c; return 0. if d >= -1e-9 else float(np.clip(.5 * (a - c) / d, -.5, .5))
class Kare:
    def __init__(s, x0, z0, x1, z1): # iki kare de aynı dünya kutusunda
        s.k = (x0, z0, x1, z1); b, y1 = B.kare(19, x0, z0, x1, z1, S, (0, 0), 'bing'); e, y2 = B.kare(18, x0, z0, x1, z1, S, (0, 0), 'esri'); s.yok = (y1, y2); s.b, s.e = lum(b), lum(e); s.gb, s.ge = egim(s.b), egim(s.e)
    def ol(s, p, pay=1.5): # → (dx, dz, puan, ikinci tepe) m
        q = np.array(p, float).reshape(-1, 2); m = [int(v * S) for v in ORT]; a = np.floor((q.min(0) - pay - s.k[:2]) * S).astype(int); b = np.ceil((q.max(0) + pay - s.k[:2]) * S).astype(int); r = int(ARA * S); H, W = s.b.shape
        if a[0] - r + m[0] < 0 or a[1] - r + m[1] < 0 or b[0] + r + m[0] > W or b[1] + r + m[1] > H or min(b - a) < 8: return None
        N = sum(k * ncc(X[a[1]:b[1], a[0]:b[0]], Y[a[1] - r + m[1]:b[1] + r + m[1], a[0] - r + m[0]:b[0] + r + m[0]]) for X, Y, k in ((s.b, s.e, .5), (s.gb, s.ge, .5)))
        j, i = np.unravel_index(N.argmax(), N.shape); t = N[j, i]; M = N.copy(); M[max(0, j - 9):j + 10, max(0, i - 9):i + 10] = -1
        return (i + altp(N[j], i) - r + m[0]) / S, (j + altp(N[:, i], j) - r + m[1]) / S, float(t), float(M.max())
def alan(p): return abs(sum(p[i] * p[(i + 3) % len(p)] - p[(i + 2) % len(p)] * p[i + 1] for i in range(0, len(p), 2))) / 2
if __name__ == '__main__' and sys.argv[1] == 'dene':
    A = [(-200, -200, 200, 200), (1300, -1200, 1700, -800), (-1600, 800, -1200, 1200), (-2600, -800, -2200, -400), (0, -1600, 400, -1200), (600, 2500, 1000, 2900)]; H = json.load(open(B.KOK + '/ciktilar/onbellek/patnos/bina-ham.json'))
    for k in A:
        K = Kare(*k); L = [];
        for b in H:
            if b['osm'] or not (k[0] < b['p'][0] < k[2] and k[1] < b['p'][1] < k[3]): continue
            o = K.ol(b['p'])
            if o: L.append((*o, alan(b['p']), round(b['p'][0]), round(b['p'][1])))
        G = [q for q in L if q[2] > .55 and q[2] - q[3] > .08]; D = np.array([[q[0], q[1]] for q in G]); print(k, 'eksik', K.yok, 'bina', len(L), 'güvenli', len(G), end=' ')
        if len(G) < 8: print(); continue
        m = np.median(D, 0); C = np.cov((D[np.abs(D - m).max(1) < 9]).T); w, v = np.linalg.eigh(C); print('ortanca', m.round(2), 'ana eksen', v[:, 1].round(2), 'sapma', np.sqrt(w).round(2))
        u = v[:, 1]; t = D @ u; print('   eksen boyunca yüzdelikler', np.percentile(t, [2, 10, 25, 50, 75, 90, 98]).round(1), ' dik', np.percentile(D @ np.array([-u[1], u[0]]), [10, 50, 90]).round(1))
        for q in sorted(G, key=lambda q: -abs(q[0] - m[0]))[:4]: print('   ', [round(float(a), 2) for a in q])

if __name__ == '__main__' and sys.argv[1] == 'hepsi':
    i, n = int(sys.argv[2]), int(sys.argv[3]); H = json.load(open(B.KOK + '/ciktilar/onbellek/patnos/bina-ham.json')); D = 400; G = {}
    for no, b in enumerate(H):
        q = np.array(b['p']).reshape(-1, 2).mean(0); G.setdefault((int(q[0] // D), int(q[1] // D)), []).append(no)
    kutular = sorted(G, key=lambda k: -len(G[k]))[i::n]; O = []; yok = 0
    for a, c in kutular:
        K = Kare(a * D - 60, c * D - 60, (a + 1) * D + 60, (c + 1) * D + 60)
        for no in G[(a, c)]:
            o = K.ol(H[no]['p'])
            if o is None: yok += 1; continue
            O.append([no, *[round(v, 3) for v in o], round(alan(H[no]['p']), 1)])
    json.dump(O, open(f'{B.KOK}/ciktilar/onbellek/patnos/dam-{i}.json', 'w')); print(i, len(O), 'ölçülemeyen', yok)
