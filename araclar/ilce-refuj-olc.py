# Düzleştirilmiş şeritte (ilce-serit) refüjün ortasını, enini ve iki dış bordürü ölçer: gözle okunan kaba yer çevresinde en iyi yolu arar.
#   python araclar/ilce-refuj-olc.py <ilçe> <etiket> [piksel/m=6] < kaba.txt   (satır: s v = eksenden sağa m)  → serit-<etiket>-olcu.json + denetim görüntüsü
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ad, et = sys.argv[1:3]; ps = float(sys.argv[3]) if len(sys.argv) > 3 else 6; D = os.path.join(KOK, 'ciktilar/mahalle', ad)
G = np.load(os.path.join(D, f'serit-{et}.npy')).astype(np.float32); H, W, _ = G.shape; YAN = 20
K = np.array([list(map(float, l.split()[:2])) for l in sys.stdin if l.strip() and l[0] != '#']); sari = G[..., 0] - G[..., 2]; par = G.mean(2)
adim = int(2 * ps); N = W // adim; S = np.stack([np.median(sari[:, i * adim:(i + 1) * adim], 1) for i in range(N)], 1); P = np.stack([np.median(par[:, i * adim:(i + 1) * adim], 1) for i in range(N)], 1)
S = np.stack([np.convolve(np.pad(S[r], 2, mode='edge'), np.ones(5) / 5, 'valid') for r in range(H)]); ss = (np.arange(N) + .5) * 2; kaba = np.interp(ss, K[:, 0], K[:, 1])
c = np.vstack([np.zeros((1, N)), np.cumsum(S, 0)]); ort = lambda a, b: (c[np.clip(b, 0, H)] - c[np.clip(a, 0, H)]) / np.maximum(1, np.clip(b, 0, H) - np.clip(a, 0, H))[:, None]
h, d = int(1.2 * ps), int(3.6 * ps); r = np.arange(H); puan = ort(r - h, r + h) - .5 * ort(r - d, r - h - 2) - .5 * ort(r + h + 2, r + d)
v = r / ps - YAN; puan = puan - 6 * np.maximum(0, np.abs(v[:, None] - kaba[None]) - .4) ** 2; puan[np.abs(v[:, None] - kaba[None]) > 2.2] = -1e6
T = np.full((H, N), -1e9); T[:, 0] = puan[:, 0]; iz = np.zeros((H, N), int)
for i in range(1, N):
    en = np.full(H, -1e9)
    for k in range(-3, 4):
        q = np.full(H, -1e9); a, b = max(0, k), min(H, H + k); q[a:b] = T[a - k:b - k, i - 1] - 1.5 * k * k; m = q > en; en[m] = q[m]; iz[m, i] = -k
    T[:, i] = en + puan[:, i]
yol = np.zeros(N, int); yol[-1] = T[:, -1].argmax()
for i in range(N - 1, 0, -1): yol[i - 1] = yol[i] + iz[yol[i], i]
mer = v[yol]; kon = puan[yol, np.arange(N)]; dis = []
for i in range(N): # dış bordür: asfalttan kaldırıma (sarımsı) ilk kalıcı geçiş
    o = []
    for y in (-1, 1):
        en = (0, None)
        for q in np.arange(4.5, 12.5, 1 / ps):
            a = int((mer[i] + y * q + YAN) * ps); w = int(1.5 * ps)
            if a - w < 0 or a + w >= H: break
            ic, ds = (S[a - w:a, i].mean(), S[a:a + w, i].mean()) if y > 0 else (S[a:a + w, i].mean(), S[a - w:a, i].mean()); f = ds - ic
            if f > en[0]: en = (f, q)
        o.append(round(float(en[1]), 2) if en[0] > 9 else None)
    dis.append(o)
json.dump([[float(s), round(float(m), 2), round(float(k), 1), *o] for s, m, k, o in zip(ss, mer, kon, dis)], open(os.path.join(D, f'serit-{et}-olcu.json'), 'w'))
im = Image.fromarray(G.astype(np.uint8)); dr = ImageDraw.Draw(im); dr.line([((s) * ps, (m + YAN) * ps) for s, m in zip(ss, mer)], fill='#ff00ff')
for s, m, o in zip(ss, mer, dis):
    for y, q in zip((-1, 1), o): q and dr.ellipse([s * ps - 2, (m + y * q + YAN) * ps - 2, s * ps + 2, (m + y * q + YAN) * ps + 2], fill='#00ffff')
B = [np.asarray(im)[:, i:i + int(340 * ps)] for i in range(0, W, int(340 * ps))]; R = Image.new('RGB', (int(340 * ps), (H - 60) * len(B)))
for j, b in enumerate(B): R.paste(Image.fromarray(b[30:-30]), (0, j * (H - 60)))
R.resize((R.width * 3 // 4, R.height * 3 // 4), Image.LANCZOS).save(os.path.join(D, f'serit-{et}-olcu.jpg'), quality=85)
for a in range(0, int(ss[-1]), 200):
    m = (ss >= a) & (ss < a + 200); k = [np.median([q[j] for q, t in zip(dis, m) if t and q[j]] or [0]) for j in (0, 1)]; print(a, 'güven', round(float(np.median(kon[m])), 1), 'kuzey kenar', round(k[0], 1), 'güney kenar', round(k[1], 1))
