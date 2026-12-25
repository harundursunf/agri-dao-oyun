# Kat denetimi: parçanın ham ölçümünden (bina.json) seçilen damları büyütüp gölge boyu, dam kaymasından yükseklik ve kurulan katla yan yana dizer.
#   python araclar/patnos-kat-bak.py <parça> <çıktı.jpg> [en az alan=110] [en çok kare=48] [en az kat=1]
import sys, json, os, numpy as np
from PIL import Image, ImageDraw
K = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + f'/ciktilar/mahalle/patnos/{sys.argv[1]}/'; en, cok, mk = (int(v) for v in (sys.argv[3:] + ['110', '48', '1'][len(sys.argv) - 3:])); M = np.load(K + 'moz.npy', mmap_mode='r'); X0, Z0, *_ = json.load(open(K + 'kutu.json')); L = [b for b in json.load(open(K + 'bina-son.json'))['binalar'] if b['a'] >= en and b['kat'] >= mk]
L = sorted(L, key=lambda b: -b['a'])[:cok]; o = Image.new('RGB', (8 * 200, ((len(L) + 7) // 8) * 200)); d = ImageDraw.Draw(o)
for i, b in enumerate(L):
    q = np.array(b['p']).reshape(-1, 2); c = q.mean(0) - [0, 5]; y = max(22, float(np.ptp(q, 0).max()) * .7 + 9); a = ((c - y - [X0, Z0]) * 4).astype(int); s = int(8 * y); H, W, _ = M.shape; k = np.zeros((s, s, 3), np.uint8); x0, z0 = max(0, a[0]), max(0, a[1]); t = np.asarray(M[z0:min(H, a[1] + s), x0:min(W, a[0] + s)]); k[z0 - a[1]:z0 - a[1] + t.shape[0], x0 - a[0]:x0 - a[0] + t.shape[1]] = t
    u, v = i % 8 * 200, i // 8 * 200; o.paste(Image.fromarray(k).resize((198, 198), Image.BICUBIC), (u, v)); e = 198 / (2 * y); r = [(u + (x - c[0] + y) * e, v + (z - c[1] + y) * e) for x, z in q]; d.line(r + [r[0]], fill=(255, 220, 0)); d.text((u + 3, v + 2), f"{b['no']} kat {b['kat']}  g{b['golge']} h{b.get('h') or '-'}", fill=(255, 255, 255), stroke_width=1, stroke_fill=(0, 0, 0))
o.save(sys.argv[2], quality=86); print(len(L), 'dam')
