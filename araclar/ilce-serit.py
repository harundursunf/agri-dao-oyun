# ilce-serit.mjs çağırır: eksen boyunca düzleştirilmiş uydu şeridi. python araclar/ilce-serit.py <ilçe> <etiket> <piksel/m> <satır m>
import sys, math, json, os, re
import numpy as np
from PIL import Image, ImageDraw
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ad, et, ps, sat = sys.argv[1], sys.argv[2], float(sys.argv[3]), int(sys.argv[4]); D = os.path.join(KOK, 'ciktilar/mahalle', ad)
t = open(os.path.join(KOK, 'araclar/ilce', ad + '.mjs'), encoding='utf8').read(); V = {k: float(re.search(k + r':\s*([\d.]+)', t).group(1)) for k in ('lat0', 'lon0', 'mlat', 'mlon')}
E = np.array([[q[0], q[1]] for q in json.load(open(os.path.join(D, f'serit-{et}.json')))]); L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(E, axis=0).T))]); Z = 19; n = 256 * 2 ** Z; YAN = 20
top = L[-1]; ss = np.arange(0, top, 1 / ps); X = np.interp(ss, L, E[:, 0]); Zz = np.interp(ss, L, E[:, 1]); k = int(ps * 6); T = np.stack([np.gradient(np.convolve(np.pad(a, k, mode='edge'), np.ones(2 * k + 1) / (2 * k + 1), 'valid')) for a in (X, Zz)]); T /= np.hypot(*T)
d = np.arange(-YAN, YAN, 1 / ps)[:, None]; px = X[None] - T[1][None] * d; pz = Zz[None] + T[0][None] * d
q = np.sin(np.radians(V['lat0'] - pz / V['mlat'])); mx = (V['lon0'] + px / V['mlon'] + 180) / 360 * n; my = (.5 - np.log((1 + q) / (1 - q)) / (4 * math.pi)) * n; karo = {}; yok = set(); out = np.zeros(px.shape + (3,), np.uint8); ix, iy = mx.astype(int), my.astype(int)
for a in np.unique((ix // 256) * 10**7 + iy // 256):
    tx, ty = int(a // 10**7), int(a % 10**7); m = (ix // 256 == tx) & (iy // 256 == ty)
    try: K = np.asarray(Image.open(os.path.join(KOK, f'ciktilar/mahalle/karo/bing/{Z}-{tx}-{ty}.jpg')).convert('RGB').resize((256, 256)))
    except Exception: yok.add((tx, ty)); continue
    out[m] = K[iy[m] % 256, ix[m] % 256]
np.save(os.path.join(D, f'serit-{et}.npy'), out)
W = int(sat * ps); H = out.shape[0]; S = [out[:, i:i + W] for i in range(0, out.shape[1], W)]; ust = 14
for s0 in range(0, len(S), 5):
    B = S[s0:s0 + 5]; R = Image.new('RGB', (W + 26, (H + ust) * len(B)), '#101010'); c = ImageDraw.Draw(R)
    for j, b in enumerate(B):
        y0 = j * (H + ust); R.paste(Image.fromarray(b), (26, y0 + ust)); b0 = (s0 + j) * sat
        for m in range(0, sat, 10): x = 26 + m * ps; c.line([(x, y0 + ust - (5 if m % 50 else 10)), (x, y0 + ust)], fill='#ffff00'); (m % 50 == 0) and c.text((x + 2, y0), str(b0 + m), fill='#ffff00')
        for v in range(-15, 20, 5): y = y0 + ust + (v + YAN) * ps; c.text((1, y - 6), str(v), fill='#ffff00'); c.line([(20, y), (26, y)], fill='#ffff00')
    R.save(os.path.join(D, f'serit-{et}-{s0 // 5 + 1}.jpg'), quality=86)
print('boy', round(top), 'satır', len(S), 'eksik karo', len(yok))
