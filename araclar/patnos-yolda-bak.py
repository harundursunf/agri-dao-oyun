# Yola giren binalar uydu üstünde, sayfa sayfa: python araclar/patnos-yolda-bak.py [ilk] [adet] (önce patnos-yolda.mjs) → ciktilar/onbellek/patnos/yolda-<ilk>.jpg
#   sarı: yola giren bina · camgöbeği: öbür binalar · pembe: yolun iki kenarı · köşede sıra no, parça-no, yol no
import sys, json, os, math, importlib.util
from PIL import Image, ImageDraw
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sp = importlib.util.spec_from_file_location('bak', KOK + '/araclar/patnos-bak.py'); B = importlib.util.module_from_spec(sp); sp.loader.exec_module(B)
J = json.load(open(KOK + '/ciktilar/onbellek/patnos/yolda.json')); ilk = int(sys.argv[1]) if len(sys.argv) > 1 else 0; n = int(sys.argv[2]) if len(sys.argv) > 2 else 24; W, S, K = 64, 4.2, 6; C = round(W * S)
Q = J['cik'][ilk:ilk + n]; T = Image.new('RGB', (K * (C + 4), math.ceil(len(Q) / K) * (C + 4)))
for k, c in enumerate(Q):
    x0, z0 = c['yer'][0] - W / 2, c['yer'][1] - W / 2; im, _ = B.kare(18, x0, z0, x0 + W, z0 + W, S); d = ImageDraw.Draw(im); P = lambda q: [((q[i] - x0) * S, (q[i + 1] - z0) * S) for i in range(0, len(q), 2)]
    yakin = lambda q: any(abs(q[i] - c['yer'][0]) < 60 and abs(q[i + 1] - c['yer'][1]) < 60 for i in range(0, len(q), 2))
    for b in J['binalar']:
        if yakin(b): d.line(P(b + b[:2]), fill=(0, 230, 230), width=1)
    for y in J['yollar']:
        p, g = y['p'], y['g'] / 2
        for i in range(2, len(p), 2):
            ax, az, bx, bz = p[i - 2:i + 2]
            if min(ax, bx) > x0 + W + 9 or max(ax, bx) < x0 - 9 or min(az, bz) > z0 + W + 9 or max(az, bz) < z0 - 9: continue
            L = math.hypot(bx - ax, bz - az) or 1; ex, ez = -(bz - az) / L * g, (bx - ax) / L * g
            for s in (-1, 1): d.line(P([ax + ex * s, az + ez * s, bx + ex * s, bz + ez * s]), fill=(255, 60, 255), width=1)
    d.line(P(c['p'] + c['p'][:2]), fill=(255, 235, 0), width=2); d.text((3, 2), f"{ilk + k} {c['parca']}-{c.get('no')} y{c['yol']}", fill=(255, 255, 255), stroke_width=2, stroke_fill=(0, 0, 0)); T.paste(im, ((k % K) * (C + 4), k // K * (C + 4)))
f = f'{KOK}/ciktilar/onbellek/patnos/yolda-{ilk}.jpg'; T.save(f, quality=86); print(f, T.size)
