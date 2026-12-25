# Eleşkirt'te kent içi zeminin türü: araclar/ilce-zemin-sinif.py'nin aynısı, yalnız renk dengesi çevre yolundan değil şehir içi caddelerden alınır
# (uydu karesinde çevre yolunun asfaltı mavimsi koyu: ona göre dengelenince her yer kızarıyor, beton ve yeşil payı %2 çıkıyordu).   python araclar/eleskirt-zemin.py [bak x0 z0 x1 z1]
import os, sys
D = os.path.dirname(os.path.abspath(__file__)); f = os.path.join(D, 'ilce-zemin-sinif.py'); t = open(f, encoding='utf8').read()
def d(a, b):
    global t
    assert t.count(a) == 1, 'ilce-zemin-sinif.py değişmiş: ' + a
    t = t.replace(a, b)
d("    if y['s'] != 'ana': continue\n", "    if y['s'] != 'ara' or y['g'] < 6 or not all(-420 < v < 620 for v in y['p']): continue\n")
sys.argv = [f, 'eleskirt'] + sys.argv[1:]; exec(compile(t, f, 'exec'), {'__file__': f, '__name__': '__main__'})
