# Patnos parçasının mozaiği: moz.npy (Esri 18, 2025; bina, sokak, duvar) ve moz-yaz.npy (Bing 19, yaz; ağaç ve bahçe). python araclar/patnos-mozaik.py <parça> x0 z0 x1 z1
# Oyunun çerçevesi Esri karesidir. Bing karesi ondan kaymış (parça başına ortalama g, bina-esri.json'dan): yaz mozaiği Esri'ye oturtulur; kay.json Bing'in kayması. İki dosya da 4 piksel/m; kutu.json aynı biçimde.
import sys, json, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importlib import import_module
B = import_module('patnos-bak'); ad = sys.argv[1]; x0, z0, x1, z1 = map(float, sys.argv[2:6]); K = f'{B.KOK}/ciktilar/mahalle/patnos/{ad}/'
G = [b['g'] for b in json.load(open(B.KOK + '/ciktilar/onbellek/patnos/bina-esri.json')).values() if b['d'] == 1 and x0 < b['p'][0] < x1 and z0 < b['p'][1] < z1]; g = [round(float(v), 2) for v in np.mean(G, 0)] if len(G) > 10 else [2.76, 3.21]
im, yok = B.kare(18, x0, z0, x1, z1, 4, (0, 0), 'esri'); np.save(K + 'moz.npy', np.asarray(im)); del im
im, y2 = B.kare(19, x0, z0, x1, z1, 4, (-g[0], -g[1]), 'bing'); np.save(K + 'moz-yaz.npy', np.asarray(im))
json.dump([x0, z0, x1, z1, 4.0], open(K + 'kutu.json', 'w')); json.dump(g, open(K + 'kay.json', 'w')); print('mozaik', im.size, 'eksik karo', yok, '(yaz', str(y2) + ')', 'kayma', g)
