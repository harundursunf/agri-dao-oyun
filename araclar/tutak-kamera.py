# Drone videosundaki karenin kamerasını bilinen yer noktalarından çözer, sonra karede görünen yer noktalarının dünya koordinatını verir (yükselti: yakin.bin).
#   python araclar/tutak-kamera.py <nokta.json>     { "boy":[576,1024], "bilinen":[[px,py,x,z,yukseklik,agirlik?]…], "yol":[[px,py]…], "sor":{"ad":[px,py]} , "ilk":[x,y_yerden,z,yon°,egim°,f] }
import sys, json, math, os
import numpy as np
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V = KOK + '/ornek/veri/tutak/'
Y = json.load(open(V + 'meta.json', encoding='utf8'))['yakin']; H = np.fromfile(V + 'yakin.bin', '<f4').reshape(Y['nz'], Y['nx'])
def yer(x, z):
    a, b = (x - Y['x0']) / Y['dx'], (z - Y['z0']) / Y['dz']; i, j = int(min(max(a, 0), Y['nx'] - 2)), int(min(max(b, 0), Y['nz'] - 2)); s, t = a - i, b - j
    return H[j, i] * (1 - s) * (1 - t) + H[j, i + 1] * s * (1 - t) + H[j + 1, i] * (1 - s) * t + H[j + 1, i + 1] * s * t
def eksen(q): # yön: kuzeyden saat yönüne; eğim: aşağı artı
    yo, eg, ro = map(math.radians, q[3:6]); ile = np.array([math.sin(yo) * math.cos(eg), -math.sin(eg), -math.cos(yo) * math.cos(eg)]); sag = np.array([math.cos(yo), 0, math.sin(yo)]); as_ = np.cross(ile, sag); as_ = as_ if as_[1] < 0 else -as_
    return ile, sag * math.cos(ro) + as_ * math.sin(ro), as_ * math.cos(ro) - sag * math.sin(ro)
def izd(q, P, B):
    i, s, a = eksen(q); d = np.array(P) - q[:3]; w = d @ i; return np.array([B[0] / 2 + q[6] * (d @ s) / w, B[1] / 2 + q[6] * (d @ a) / w])
def indir(q, px, B, h=0): # ışını araziye (h m üstüne) indir
    i, s, a = eksen(q); d = i * q[6] + s * (px[0] - B[0] / 2) + a * (px[1] - B[1] / 2); d /= np.linalg.norm(d); t = 5
    while t < 6000:
        p = q[:3] + d * t; f = p[1] - yer(p[0], p[2]) - h
        if f < 0: break
        t += max(0.3, f * 0.5)
    lo, hi = t - 40, t
    for _ in range(40):
        m = (lo + hi) / 2; p = q[:3] + d * m; lo, hi = (m, hi) if p[1] - yer(p[0], p[2]) - h > 0 else (lo, m)
    return q[:3] + d * hi
def coz(J):
    B = J['boy']; K = J['bilinen']; P = [np.array([k[2], yer(k[2], k[3]) + k[4], k[3]]) for k in K]; W = [k[5] if len(k) > 5 else 1 for k in K]
    g = J['ilk']; q = np.array([g[0], yer(g[0], g[2]) + g[1], g[2], g[3], g[4], 0, g[5]], float); ol = np.array([1, 1, 1, .1, .1, .1, 5]); lam = 1e-2
    f = lambda q: np.concatenate([(izd(q, p, B) - k[:2]) * w for p, k, w in zip(P, K, W)] + [[q[5] * 0.5]]) # yatıklık küçük tutulur
    r = f(q)
    for _ in range(400):
        J_ = np.stack([(f(q + ol * (np.arange(7) == n) * .01) - r) / .01 for n in range(7)], 1); A = J_.T @ J_; d = np.linalg.solve(A + lam * np.diag(np.diag(A) + 1e-9), -J_.T @ r); y = f(q + d * ol)
        if y @ y < r @ r: q, r, lam = q + d * ol, y, max(lam / 3, 1e-9)
        else: lam *= 4
        if lam > 1e12: break
    return q, r
if __name__ == '__main__':
    J = json.load(open(sys.argv[1], encoding='utf8')); q, r = coz(J); B = J['boy']
    print('kamera', q.round(1).tolist(), 'yerden', round(q[1] - yer(q[0], q[2]), 1), 'artık px', np.abs(r[:-1]).reshape(-1, 2).max(1).round(1).tolist())
    for ad, p in J.get('sor', {}).items():
        P = indir(q, p[:2], B, p[2] if len(p) > 2 else 0); print(ad, P[0].round(1), P[2].round(1), 'uzak', round(float(np.linalg.norm(P - q[:3]))))
