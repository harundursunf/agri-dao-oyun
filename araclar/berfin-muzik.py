# Berfin hikâyesinin kaseti: ezgiyi, sazı, kavalı ve erbaneyi baştan sona kodla üretir.
# Beste özgündür; hazır örnek ses, var olan bir türkü ya da söz kullanılmaz.
#
#   python araclar/berfin-muzik.py a          A yüzü   -> ornek/ses/berfin/a.mp3   (döngülü)
#   python araclar/berfin-muzik.py b          B yüzü   -> ornek/ses/berfin/b.mp3   (döngülü)
#   python araclar/berfin-muzik.py son        varış    -> ornek/ses/berfin/son.mp3 (döngüsüz)
#   python araclar/berfin-muzik.py olc a      üretilmiş mp3'ü ölçer (perde, yükseklik, delik, döngü eki, tayf)
#   python araclar/berfin-muzik.py katman a   katmanların (saz, nefesli, erbane, dem) enerji dengesi
#
# Yalnız numpy ve ffmpeg gerekir. Tohum sabit: aynı betik aynı dosyayı üretir.

import os
import re
import subprocess
import sys
import time
import zlib

import numpy as np

FS = 44100
KH = 32                       # denetim hızı: 32 örnekte bir perde/sönüm değeri
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CIKTI = os.path.join(KOK, 'ornek', 'ses', 'berfin')
f32 = np.float32

# ------------------------------------------------------------------ makam
# Hüseyni: karar 1 (dügâh), güçlü 5 (hüseyni). 2. derece bir buçuk yarım sese yakın,
# 6. derece çıkarken eviçe yakın, inerken acem (6b). Değerler karardan sent.
KARAR = 220.0
PERDE = {'-3': -702, '-2': -498, '-1': -330, '0': -204, '1': 0, '2': 153, '3': 296, '4': 498, '5': 702,
         '6b': 794, '6': 878, '7': 996, '8': 1200, '9': 1352, '10': 1496, '11': 1698}
SIRA = ['-3', '-2', '-1', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11']


def ust(d):
    """Süslemede kullanılan üst komşu perde."""
    return '7' if d == '6b' else SIRA[SIRA.index(d) + 1]


def hz(sent):
    return KARAR * 2.0 ** (np.asarray(sent, dtype=np.float64) / 1200.0)


# ------------------------------------------------------------------ beste
# Yazım: [süs]derece:vuruş. Süsler: h çekme/çarpma (mızrapsız bağlı), s kaydırma, c üstten çarpma,
# m mordan, t titretme, v uzun seste sap titretmesi. r: sus. Her satır bir ölçü (4 vuruş).

# Ana ezgi: 5'ten 7'ye sıçrayıp dönerek inen bir soru, aynı kalıp bir perde aşağıdan cevap.
# Durak sesleri 5 - 4 - 3 - 1 diye iner; ölçü 7'de 2. derecede gerilir, 8'de 2-1-0-1 ile çözülür.
EZGI = [
    '5:1.5 h4:.5 5:1 s7:1',
    'c6:.5 h5:.5 4:.5 5:.5 v5:2',
    '5:1 4:.5 h3:.5 4:1 m5:.5 h4:.5',
    '3:.5 h2:.5 3:.5 5:.5 v4:2',
    '4:1.5 h3:.5 4:1 s6b:1',
    'c5:.5 h4:.5 3:.5 4:.5 v3:2',
    '3:1 c4:.5 h3:.5 2:.5 h1:.5 2:.5 3:.5',
    't2:.75 h1:.25 0:.5 v1:2 1:.5',
]
EZGI_SUSLU = [
    'c5:1 m5:.5 h4:.5 5:.5 6:.25 h7:.25 s8:.5 h7:.5',
    'c6:.25 h5:.25 6:.25 h5:.25 4:.5 5:.5 v5:1.5 5:.25 6:.25',
    'c5:.5 5:.25 h4:.25 c4:.5 h3:.5 4:.5 5:.25 h6:.25 m5:.5 h4:.5',
    '3:.25 h4:.25 h3:.25 h2:.25 3:.5 5:.5 v4:1.5 3:.25 4:.25',
    'c4:1 m4:.5 h3:.5 4:.5 5:.25 h6b:.25 s7:.5 h6b:.5',
    'c5:.25 h4:.25 5:.25 h4:.25 3:.5 4:.5 v3:1.5 2:.25 3:.25',
    'c3:.5 3:.25 h4:.25 c4:.5 h3:.5 2:.25 h3:.25 h2:.25 h1:.25 2:.5 3:.5',
    't2:.75 h1:.25 0:.5 v1:2.5',
]
# Nefeslinin ezgiyi yalın izleyişi (aynı ezgi, az perde: birlikte çalan iki kişinin farkı)
EZGI_NEFES = [
    '5:1.5 4:.5 5:1 7:1',
    '6:.5 5:.5 4:.5 5:.5 5:1.5 r:.5',
    '5:1 4:.5 3:.5 4:1 5:.5 4:.5',
    '3:1 3:.5 5:.5 4:1.5 r:.5',
    '4:1.5 3:.5 4:1 6b:1',
    '5:.5 4:.5 3:.5 4:.5 3:1.5 r:.5',
    '3:1 4:.5 3:.5 2:1.5 3:.5',
    '2:.75 1:.25 0:.5 1:2 r:.5',
]
# Karşı ezgi: tiz durakta (8) başlar, uzun sesler; 5'te bekler, 4'te asılır, aynı kararla biter.
KARSI = [
    '8:2.5 7:.5 8:.5 9:.5',
    '9:1 8:.5 7:.5 8:2',
    '7:1 c8:.5 7:.5 6:1.5 7:.5',
    'm5:3 r:1',
    '7:1.5 6b:.5 5:.5 6b:.5 5:1',
    '4:.5 3:.5 4:.5 5:.5 4:1.5 r:.5',
    '3:1 c4:.5 3:.5 2:1.5 3:.5',
    '2:.5 1:.25 0:.25 1:2.5 r:.5',
]
# Karşı ezginin altında saz: karar sesini vuran eşlik, 4. ölçüde ana ezginin başıyla cevap verir.
KARSI_SAZ = [
    '1:.5 1:.25 1:.25 5:1 4:.5 h5:.5 5:1',
    '1:.5 1:.25 1:.25 5:.5 h4:.5 5:1 1:1',
    '4:.5 4:.25 4:.25 6:.5 h5:.5 4:1 4:1',
    '1:.5 1:.25 1:.25 5:.5 7:.5 c6:.5 h5:.5 v5:1',
    '0:.5 0:.25 0:.25 4:.5 h3:.5 4:1 3:1',
    '1:.5 1:.25 1:.25 3:.5 5:.5 v4:2',
    '1:.5 1:.25 1:.25 3:.5 h1:.5 0:.5 0:.25 0:.25 0:1',
    '2:.5 h1:.25 0:.25 v1:2.5 1:.5',
]
# Meyan: parçanın doruğu (10. perde), sonra ana ezginin son yarısıyla eve dönüş.
MEYAN = [
    'c8:1 9:.5 h10:.5 c9:.5 h8:.5 8:1',
    '9:.5 h8:.5 7:.5 8:.5 v8:2',
    '7:1 c8:.5 h7:.5 c6:1 7:.5 h6:.5',
    '5:.5 6:.25 h7:.25 c6:.5 h5:.5 v5:2',
] + EZGI[4:]
MEYAN_NEFES = [
    '8:1 9:.5 10:.5 9:1 8:1',
    '9:.5 8:.5 7:.5 8:.5 8:1.5 r:.5',
    '7:1 8:.5 7:.5 6:1 7:.5 6:.5',
    '5:.5 6:.5 5:2.5 r:.5',
] + EZGI_NEFES[4:]
# Süslü dönüşte nefesli üstte uzun seslerle durur, son kararda 7'den 8'e çözülür.
USTTEN = [
    '8:3 7:1',
    '5:3.5 r:.5',
    '7:2 6:1 5:1',
    '4:3.5 r:.5',
    '8:2 7:1 6b:1',
    '5:3.5 r:.5',
    '8:2 7:2',
    '7:1.5 8:2 r:.5',
]
ARA = ['1:.5 1:.25 1:.25 3:.5 h2:.5 1:.5 0:.5 1:1', '1:.5 1:.25 1:.25 c4:.5 h3:.5 2:.5 3:.25 h2:.25 1:1']
ARA_BAG = '1:.5 1:.25 1:.25 c4:.5 h3:.5 2:.5 h1:.5 r:.5 1:.5'     # sonunda 1'den 5'e sıçrayan önses
SUS = 'r:4'


def yuz_a():
    s, n, e, d, g = [], [], [], [], []
    # saz, nefesli, erbane kalıbı, dem telleri kalıbı, (saz, nefesli, erbane) gürlüğü

    def bol(saz, nefes, erb, dem, gs, gn=0.0, ge=0.0):
        for i, o in enumerate(saz):
            s.append(o)
            n.append(nefes[i] if nefes else SUS)
            e.append(erb[i % len(erb)] if erb else '')
            d.append(dem[i % len(dem)])
            g.append((gs, gn, ge))

    yur = ['D..t..D...t...z.', 'D..t..D...t.z.z.', 'D..t..D...t...z.', 'D..t..D.z.t.t.tz']
    hafif = ['D.....z...t.....', 'D.....z...t...z.']
    A, G, S = 'A', 'D', 'E'
    bol(ARA + [ARA[0], ARA_BAG], None, None, [A, A, A, A], .72)
    bol(EZGI, None, [''] * 4 + hafif * 2, [A, S, G, G, G, S, A, A], .86, 0, .55)
    bol(EZGI, EZGI_NEFES, yur, [A, S, G, G, G, S, A, A], .86, .62, .8)
    bol(KARSI_SAZ, KARSI, yur, [A, A, G, A, G, G, A, A], .62, .95, .75)
    bol(ARA + [ARA[0], ARA_BAG], None, yur, [A, A, A, A], .88, 0, .95)
    bol(MEYAN, MEYAN_NEFES, yur, [A, A, G, S, G, S, A, A], .98, .8, .95)
    bol(KARSI_SAZ, KARSI, hafif, [A, A, G, A, G, G, A, A], .58, .9, .6)
    bol(EZGI_SUSLU, USTTEN, yur, [A, S, G, G, G, S, A, A], 1.0, .56, .95)
    bol([ARA[0], ARA[1], ARA[0], '2:.5 h1:.25 0:.25 v1:2 r:1'], None, hafif[:1] * 2 + ['D.......t.......', ''],
        [A, A, A, A], .7, 0, .5)
    return dict(saz=s, nefes=n, erbane=e, dem=d, gur=g, tempo=96.0, dongu=True, dem_ses=.55, parlak=1.0, yalin=False)


def yuz_b():
    e1 = [
        '5:1.5 h4:.5 5:1 s7:1', '6:.5 h5:.5 4:.5 5:.5 v5:2', SUS,
        '5:1 4:.5 h3:.5 v4:2', '3:.5 h2:.5 3:.5 5:.5 v4:2', SUS,
        '4:1.5 h3:.5 4:1 s6b:1', '5:.5 h4:.5 3:.5 4:.5 v3:2', SUS,
        '3:1 4:.5 h3:.5 v2:2', '2:.5 h1:.5 0:1 v1:2', SUS]
    k = [
        'v8:3 7:.5 h8:.5', '9:.5 h8:.5 7:1 v8:2', SUS,
        '7:1 8:.5 h7:.5 v6:2', 'v5:4', SUS,
        '7:1.5 h6b:.5 v5:2', '4:.5 h3:.5 4:.5 5:.5 v4:2', SUS,
        '3:1 4:.5 h3:.5 v2:2', '2:.5 h1:.5 0:1 v1:2', SUS]
    e2 = [
        '5:1.5 h4:.5 5:1 s7:1', '6:.5 h5:.5 v5:3', SUS,
        '5:1 4:.5 h3:.5 v4:2', SUS, SUS,
        '4:1.5 h3:.5 4:1 s6b:1', '5:.5 h4:.5 v3:3', SUS,
        '3:1 2:1 v1:2', 'r:2 0:1 v1:1', SUS]
    s = [SUS] + e1 + k + e2 + [SUS]
    dk = ['a', 's', 'b', 'g', 'g', 'c', 'g', 's', 'b', 'a', 'a', 'b']
    d = ['b'] + dk * 2 + dk[:4] + ['c', 'b'] + dk[6:] + ['b']
    g = [(.6, 0, 0)] + [(.66, 0, 0)] * 12 + [(.62, 0, 0)] * 12 + [(.58, 0, 0)] * 12 + [(.55, 0, 0)]
    return dict(saz=s, nefes=[SUS] * 38, erbane=[''] * 38, dem=d, gur=g, tempo=69.0, dongu=True, dem_ses=0.0,
                parlak=.62, yalin=True)


def yuz_son():
    arp = lambda a, b, c: f'{a}:.5 {b}:.5 {c}:.5 {b}:.5 {a}:.5 {b}:.5 {c}:1'
    ez = [
        '5:1.5 4:.5 5:1 7:1', 'c6:.5 5:.5 4:.5 5:.5 5:1.5 r:.5',
        '5:1 4:.5 3:.5 4:1 m5:.5 4:.5', '3:.5 2:.5 3:.5 5:.5 4:1.5 r:.5',
        '4:1.5 3:.5 4:1 6b:1', 'c5:.5 4:.5 3:.5 4:.5 3:1.5 r:.5',
        '3:1 c4:.5 3:.5 2:1.5 3:.5', '2:.75 1:.25 0:.5 1:2 r:.5']
    n = [SUS, SUS] + ez + [
        '8:1 9:.5 10:.5 c9:1 8:1', '9:.5 8:.5 7:.5 8:.5 8:1.5 r:.5',
        '7:1 c8:.5 7:.5 6:1 7:.5 6:.5', '5:.5 6:.5 m5:2.5 r:.5'] + ez[4:] + [
        '5:1.5 4:.5 5:1 7:1', '8:3.5 r:.5']
    s = [arp('1', '5', '8'), '1:.5 5:.5 8:.5 h7:.5 v5:2'] + [
        arp('1', '5', '8'), arp('1', '5', '3'), arp('4', '6', '8'), '1:.5 3:.5 5:.5 3:.5 v4:2',
        arp('0', '4', '7'), '3:.5 5:.5 8:.5 h7:.5 v5:2', arp('1', '3', '5'), '0:.5 1:.5 r:.5 1:1.5 1:.5 5:.5'] + MEYAN[:4] + [
        '4:1.5 h3:.5 4:1 s6b:1', 'c5:.5 h4:.5 3:.5 4:.5 v3:2',
        '3:1 c4:.5 h3:.5 2:.5 h1:.5 2:.5 3:.5', 't2:.75 h1:.25 0:.5 v1:2 r:.5',
        arp('1', '5', '8'), '1:.5 5:.5 v8:2 r:1', 'r:4']
    n.append(SUS)
    e = [''] * 6 + ['D.......t.......', 'D.......t...z...'] * 2 + ['D..t..D...t...z.', 'D..t..D...t.z.z.'] * 2 + [
        'D.....z...t.....', 'D.....z...t...z.', 'D.....z...t.....', 'D...........z...', '', 'D...............', '']
    d = ['A', 'A', 'A', 'S', 'G', 'G', 'G', 'S', 'A', 'A', 'A', 'A', 'G', 'S', 'G', 'S', 'A', 'A', 'A', 'a', 'K']
    d = [x.replace('S', 'E').replace('G', 'D') for x in d]
    g = [(.55, 0, 0)] * 2 + [(.5, .85, .5)] * 4 + [(.56, .92, .55)] * 4 + [(.85, 1.0, .85)] * 4 + [(.7, .92, .6)] * 4 + [
        (.5, .8, .45), (.5, .74, .4), (.45, 0, 0)]
    # son iki ölçüde ağırlaşma
    return dict(saz=s, nefes=n, erbane=e, dem=d, gur=g, tempo=80.0, dongu=False, dem_ses=1.0, parlak=.85, yalin=False,
                agir={17: 1.03, 18: 1.04, 19: 1.14, 20: 1.3}, kuyruk=7.0)


PARCALAR = {'a': yuz_a, 'b': yuz_b, 'son': yuz_son}


# ------------------------------------------------------------------ zaman ve nota çözümü
def olcu_coz(satir):
    cik, b = [], 0.0
    for t in satir.split():
        m = re.fullmatch(r'([a-z]?)(-?\d+b?)?:([\d.]+)', t)
        assert m, t
        cik.append((b, float(m[3]), m[2], m[1]))
        b += float(m[3])
    assert abs(b - 4) < 1e-9, f'ölçü 4 vuruş değil ({b}): {satir}'
    return cik


class Zaman:
    """Vuruş -> saniye. Cümle başında az akar, cümle sonunda az yayılır; döngülü parçada toplam süre sabit."""

    def __init__(self, p):
        n = len(p['saz'])
        oran = np.array([(.994, .997, 1.0, 1.009)[i % 4] for i in range(n)])
        oran /= oran.mean()
        for i, k in p.get('agir', {}).items():
            oran[i] *= k
        self.b = np.arange(n + 1) * 4.0
        self.t = np.concatenate([[0], np.cumsum(oran * 240.0 / p['tempo'])])
        self.sure = float(self.t[-1])

    def __call__(self, b):
        return float(np.interp(b, self.b, self.t))


def notalar(satirlar, zam, rng, oynama, dongu, gurluk):
    """Satırları insan eliyle çalınmış nota listesine çevirir."""
    L = []
    for i, s in enumerate(satirlar):
        for b, sure, d, sus in olcu_coz(s):
            if d is None:
                L.append(dict(sus='r', t=zam(i * 4 + b), son=zam(i * 4 + b + sure), d=None, g=0, vurus=sure, olcu=i))
                continue
            vurgu = {0.0: 1.0, 2.0: .93, 1.0: .88, 3.0: .88}.get(b, .82 if b % .5 == 0 else .72)
            cumle = (.93, 1.0, .97, .9)[i % 4]
            t = zam(i * 4 + b) + float(np.clip(rng.normal(0, oynama), -2.2 * oynama, 2.2 * oynama))
            L.append(dict(sus=sus, t=t, son=zam(i * 4 + b + sure), d=d, vurus=sure, olcu=i,
                          g=gurluk[i] * vurgu * cumle * float(1 + rng.normal(0, .05)), tohum=int(rng.integers(1 << 31)),
                          kay=float(np.clip(rng.normal(0, 1.2), -2.5, 2.5))))
    for a, c in zip(L, L[1:]):
        a['son'] = c['t']
    if dongu:                       # baştan önceki iki ölçü: tellerin kuyruğu döngü başına doğal girsin
        T = zam.sure
        on = [dict(x, t=x['t'] - T, son=min(x['son'], T) - T) for x in L if x['olcu'] >= len(satirlar) - 2]
        L[-1]['son'] = T + L[0]['t'] if L else T
        on[-1]['son'] = L[0]['t']
        art = [dict(L[0], t=L[0]['t'] + T, son=L[0]['son'] + T)]
        L = on + L + art
    return L


# ------------------------------------------------------------------ süzgeç yardımcıları
def evris(x, h):
    """Bellek dostu parça parça FFT evrişimi; çıktı x boyunda."""
    n = 1 << 16
    while n < 4 * len(h):
        n <<= 1
    adim = n - len(h) + 1
    H = np.fft.rfft(h.astype(f32), n)
    y = np.zeros(len(x) + len(h) - 1, f32)
    for i in range(0, len(x), adim):
        p = np.fft.irfft(np.fft.rfft(x[i:i + adim], n) * H, n)
        k = min(n, len(y) - i)
        y[i:i + k] += p[:k]
    return y[:len(x)]


def suzgec(noktalar, boy=1025):
    """[(Hz, dB)] eğrisinden doğrusal fazlı FIR (gecikme boy//2)."""
    f = np.fft.rfftfreq(8192, 1 / FS)
    fx, dx = zip(*noktalar)
    m = 10 ** (np.interp(np.log(np.maximum(f, 1)), np.log(fx), dx) / 20)
    h = np.roll(np.fft.irfft(m), boy // 2)[:boy] * np.hanning(boy)
    return h.astype(f32)


def suz(x, noktalar, boy=1025):
    h = suzgec(noktalar, boy)
    return evris(np.concatenate([x, np.zeros(boy // 2, f32)]), h)[boy // 2:]


def govde():
    """Saz teknesi: kapak ve tekne titreşimleri + doğrudan ses."""
    n = int(.09 * FS)
    t = np.arange(n) / FS
    h = np.zeros(n)
    for f, g, q in [(196, .5, 11), (288, .95, 14), (402, .8, 16), (560, .75, 18), (735, .7, 20), (980, .8, 20), (1290, .75, 22),
                    (1720, .7, 24), (2240, .85, 26), (2870, .85, 26), (3600, .75, 28), (4500, .6, 30), (5600, .42, 30)]:
        h += g * f * np.sin(2 * np.pi * f * t + f) * np.exp(-np.pi * f / q * t)
    h *= 2.2 / FS
    h[0] += 1.1
    h[1] -= .85
    return h.astype(f32)


def oda(rng, sn=.95, islak=.16):
    """Küçük, halılı bir oda: ilk yansımalar + kararan kuyruk."""
    n = int(sn * 1.25 * FS)
    t = np.arange(n) / FS
    w = rng.normal(0, 1, n)
    F = np.fft.rfft(w)
    f = np.fft.rfftfreq(n, 1 / FS)
    genel = np.zeros(n)
    for lo, hi, rt in [(90, 400, 1.0), (400, 1500, .95), (1500, 4000, .7), (4000, 9000, .4)]:
        genel += np.fft.irfft(F * ((f >= lo) & (f < hi)), n) * 10 ** (-3 * t / (sn * rt))
    genel *= np.clip((t - .011) / .02, 0, 1)
    genel /= np.sqrt((genel ** 2).sum())
    h = genel * islak
    for ms, g in [(7.3, .16), (11.9, -.12), (17.1, .1), (23.7, .08), (31.3, -.06)]:
        h[int(ms * FS / 1000)] += g * islak * 3
    h[0] = 1
    return h.astype(f32)


# ------------------------------------------------------------------ tel (dalga kılavuzu)
def tel(x, frek, sonum, t60, a):
    """Tek tel: gecikme hattı + kayıp süzgeci. frek ve sonum denetim hızında; perde akarken ara değerle okunur."""
    n = len(x)
    OFF = 1200
    y = np.zeros(n + OFF, f32)
    y[OFF:] = x
    dur = np.concatenate([[0], np.cumsum(np.abs(np.diff(frek)) > 1e-4)])
    P0 = FS / frek
    a = a * float(np.median(P0)) / 200             # kayıp süreye göre eşit kalsın: kısa telde vuruş başına az
    kayip = np.array([a, 1 - 2 * a, a], f32)
    son_h, son_k = None, None
    i, nk = 0, len(frek) - 1
    while i < n:
        c = min(i // KH, nk)
        P = P0[c]
        D = int(P - 2)
        B = min(D, n - i)
        g = 10 ** (-3 * P / (FS * t60)) * sonum[c]
        c2 = min((i + B) // KH + 1, nk)
        j = i + OFF
        if dur[c2] == dur[c]:
            k = (P, g)
            if k != son_k:
                d = P - 1 - D
                lag = np.array([-(d - 1) * (d - 2) * (d - 3) / 6, d * (d - 2) * (d - 3) / 2,
                                -d * (d - 1) * (d - 3) / 2, d * (d - 1) * (d - 2) / 6])
                son_h = (np.convolve(lag, kayip) * g).astype(f32)
                son_k = k
            y[j:j + B] += np.convolve(y[j - D - 5:j - D + B], son_h, 'valid')
        else:
            Pn = np.interp(np.arange(i, i + B) / KH, np.arange(c, c2 + 2), P0[np.minimum(np.arange(c, c2 + 2), nk)])
            B = min(B, max(16, int(Pn.min()) - 4))
            Pn = Pn[:B]
            q = j + np.arange(B) - Pn
            k0 = np.floor(q).astype(np.int64)
            u = (q - k0).astype(f32)
            lo = int(k0.min()) - 2
            w = np.convolve(y[lo - 1:int(k0.max()) + 5], kayip, 'valid')
            k0 -= lo
            m1, z0, p1, p2 = w[k0 - 1], w[k0], w[k0 + 1], w[k0 + 2]
            y[j:j + B] += g * (z0 + u * (p1 - m1) * .5 + u * u * (m1 - 2.5 * z0 + 2 * p1 - .5 * p2)
                               + u * u * u * (1.5 * (z0 - p1) + .5 * (p2 - m1)))
        i += B
    return y[OFF:]


def mizrap(x, i, P, g, yer, sertlik, rng, gurultu=.05):
    """Mızrabın tele vuruşu: vuruş yerine göre tarak, sertliğe göre köşe yumuşaması, az tırnak gürültüsü."""
    N = int(round(P))
    if i < 0 or i + N + 90 > len(x):
        return
    e = np.where(np.arange(N) < yer * P, 1.0, 0.0)
    e -= e.mean()
    gen = max(5, int(FS * (.0002 / sertlik)))
    h = np.hanning(gen + 2)
    e = np.convolve(e, h / h.sum())
    m = 60
    g0 = rng.normal(0, 1, m) * np.hanning(m)
    e[:m] += gurultu * (g0 - g0.mean())
    x[i:i + len(e)] += (g * e).astype(f32)


def merdiven(n, on, olay, varsayilan):
    """Olaylardan denetim hızında basamaklı eğri."""
    y = np.full(n // KH + 2, varsayilan, np.float64)
    for t, v in olay:
        y[max(0, int((t + on) * FS / KH)):] = v
    return y


def saz_ezgi(p, L, n, on, rng):
    """Ezgi telleri: iki ince tel (biri hızlı biri yavaş söner) + bir sekizli pes bam teli."""
    nk = n // KH + 2
    sent = np.zeros(nk)
    sonum = np.ones(nk)
    K = lambda t: int(np.clip((t + on) * FS / KH, 0, nk - 1))
    vur = []                                      # (t, sent, gürlük, sertlik, gürültü, tohum)
    yumusak = lambda m: .5 - .5 * np.cos(np.pi * (np.arange(m) + 1) / m)
    onceki = None
    for a in L:
        if a['d'] is None:
            continue
        s = PERDE[a['d']] + a['kay']
        t, e, sus, g = a['t'], a['son'], a['sus'], a['g']
        k, ke = K(t), K(e + .4)
        r = np.random.default_rng(a['tohum'])
        def gec(t0, s0, s1, ms):
            """t0'da başlayan, ms süren perde geçişi"""
            k0 = K(t0)
            m = max(2, int(ms * FS / 1000 / KH))
            sent[k0:ke] = s1
            m = min(m, nk - k0)
            sent[k0:k0 + m] = s0 + (s1 - s0) * yumusak(m)
        def son(t0, kat=.32, ms=9):
            k0 = K(t0)
            sonum[k0:k0 + max(1, int(ms * FS / 1000 / KH))] = kat
        if sus == 's' and onceki is not None:      # kaydırma: parmak telden kalkmadan yürür
            gec(t - .075, onceki, s, 95)
            vur.append((t + .012, s, g * .5, .8, .02, a['tohum']))
        elif sus == 'h' and onceki is not None:    # çekme / çarpma: mızrapsız bağlı ses
            gec(t, onceki, s, 9)
            vur.append((t, s, g * (.34 if s > onceki else .42), .62, .015, a['tohum']))
        elif sus == 'c':
            u = PERDE[ust(a['d'])] + a['kay']
            son(t - .006)
            sent[K(t - .003):ke] = u
            vur.append((t, u, g * .92, 1.0, .05, a['tohum']))
            dt = .052 + .008 * r.random()
            gec(t + dt, u, s, 8)
            vur.append((t + dt, s, g * .42, .7, .015, a['tohum'] ^ 5))
        else:
            ayni = onceki is not None and abs(onceki - s) < 6
            son(t - .006, .55 if ayni else .32, 7 if ayni else 10)
            sent[K(t - .003):ke] = s
            vur.append((t, s, g, 1.0, .05, a['tohum']))
        if sus == 'm':
            u = PERDE[ust(a['d'])] + a['kay']
            t1 = t + min(.11, .4 * (e - t))
            gec(t1, s, u, 8)
            vur.append((t1, u, g * .3, .6, .01, a['tohum'] ^ 6))
            gec(t1 + .058, u, s, 8)
            vur.append((t1 + .058, s, g * .36, .62, .01, a['tohum'] ^ 7))
        if sus == 't':
            u = PERDE[ust(a['d'])] + a['kay']
            t1, yon, i = t + .13, 1, 0
            while t1 < e - .06:
                gec(t1, s if yon else u, u if yon else s, 9)
                vur.append((t1, u if yon else s, g * (.34 - .02 * i), .6, .01, a['tohum'] ^ (8 + i)))
                t1 += .078 + .006 * r.random()
                yon ^= 1
                i += 1
            if not yon:
                gec(t1, u, s, 9)
        if sus == 'v' and e - t > .9:              # sapı hafifçe oynatma
            k0, k1 = K(t + .32), K(e - .05)
            tt = np.arange(k1 - k0) * KH / FS
            sent[k0:k1] += 4.5 * np.clip(tt / .4, 0, 1) * np.clip((tt[-1] - tt) / .2, 0, 1) * np.sin(2 * np.pi * 4.7 * tt)
        # vuruşta tel gerilir: bir an tiz, sonra yerine oturur
        kt = np.arange(min(nk - k, int(.09 * FS / KH)))
        sent[k:k + len(kt)] += 5 * g * np.exp(-kt * KH / FS / .022)
        onceki = s
    # uzun seslerde iç vuruşlar: tezene boş durmaz (yalın çalışta yok)
    if not p['yalin']:
        for a in L:
            if a['d'] is None or a['vurus'] < 1.5:
                continue
            r = np.random.default_rng(a['tohum'] ^ 99)
            v = (a['son'] - a['t']) / a['vurus']
            s = PERDE[a['d']] + a['kay']
            for b, gg in [(1.0, .5), (1.5, .36), (1.75, .3), (2.0, .42), (2.5, .28)]:
                if b < a['vurus'] - .2:
                    vur.append((a['t'] + b * v + r.normal(0, .006), s, a['g'] * gg, .85, .035, a['tohum'] ^ int(b * 16)))
    vur.sort(key=lambda q: q[0])
    top = np.zeros(n, f32)
    f0 = hz(sent)
    uz = 1.7 if p['yalin'] else 1.0                # yalın çalışta tel daha uzun çınlar
    # (kat, akort sent, gürlük, t60, kayıp, mızrabın telden tele geçişi sn)
    for kat, akort, kaz, t60, a, gecik in [(1.0, -1.1, 1.0, 1.7 * uz, .11, 0.0), (1.0, 1.1, .8, 4.2 * uz, .08, .0042), (.5, .3, .5, 4.0 * uz, .13, .0075)]:
        x = np.zeros(n, f32)
        for i, (t, s, g, sert, gur, toh) in enumerate(vur):
            r = np.random.default_rng((toh, int(kat * 10), int(akort * 10) + 99))
            asagi = i % 2 == 0
            sira = gecik if asagi else .0075 - gecik
            P = FS / (hz(s) * kat)
            yer = (.15 if not p['yalin'] else .23) * (1 + .12 * r.normal())
            mizrap(x, int((t + on + sira) * FS), P, g * kaz * (1 if asagi else .9), float(np.clip(yer, .08, .32)),
                   sert * p['parlak'] * (1 if asagi else 1.12) * (.75 + .3 * g), r, gur * p['parlak'])
        top += tel(x, f0 * kat * 2 ** (akort / 1200), sonum, t60, a)
        del x
    return top


# Dem tellerinin vuruş kalıpları: (16'lık adım, gürlük). Büyük harf yürüyen, küçük harf seyrek.
DEM_KALIP = {
    'A': [(0, .8, 'A'), (6, .3, 'A'), (8, .5, 'AE'), (10, .26, 'A'), (12, .4, 'AE'), (14, .28, 'A'), (15, .2, 'A')],
    'E': [(0, .8, 'AE'), (6, .28, 'E'), (8, .55, 'AE'), (10, .3, 'E'), (11, .22, 'E'), (12, .42, 'AE'), (14, .28, 'A')],
    'D': [(0, .75, 'AD'), (6, .28, 'D'), (8, .52, 'AD'), (10, .28, 'D'), (11, .2, 'D'), (12, .4, 'AD'), (14, .28, 'A')],
    'a': [(0, .8, 'A')], 's': [(0, .7, 'A'), (8, .4, 'E')], 'g': [(0, .62, 'D')], 'K': [(0, .7, 'A'), (2, .5, 'E')],
    'b': [(0, .7, 'A'), (4, .42, 'E'), (8, .5, 'A'), (12, .3, 'E')],
    'c': [(0, .7, 'D'), (4, .42, 'A'), (8, .5, 'D'), (12, .3, 'A')],
}


def saz_dem(p, zam, n, on, rng, ezgi):
    """Açık teller: La (pes), Re, Mi. Ezgi telinden de az beslenir, kendiliğinden çınlar."""
    uz = 2.0 if p['yalin'] else 1.0
    tl = {'A': (-1200, 5.5 * uz, .13), 'D': (-702, 4.5 * uz, .12), 'E': (-498, 4.5 * uz, .12)}
    olay = {k: [] for k in tl}
    N = len(p['saz'])
    for i, kal in enumerate(p['dem']):
        for ad, g, teller in DEM_KALIP[kal]:
            t = zam(i * 4 + ad / 4) + rng.normal(0, .006)
            for j, w in enumerate(teller):
                q = (t - .011 + .007 * j, g * p['gur'][i][0] * (1 + rng.normal(0, .07)), int(rng.integers(1 << 31)))
                olay[w].append(q)
                if p['dongu'] and i >= N - 2:
                    olay[w].append((q[0] - zam.sure,) + q[1:])
    top = np.zeros(n, f32)
    for w, (s, t60, a) in tl.items():
        x = ezgi * f32(.0035)
        son = np.ones(n // KH + 2)
        karsi = {'D': 'E', 'E': 'D'}.get(w)
        for t, g, toh in olay[w]:
            r = np.random.default_rng(toh)
            P = FS / hz(s)
            k = int((t + on - .006) * FS / KH)
            if k > 0:
                son[k:k + 8] = .6
            mizrap(x, int((t + on) * FS), P, g * .85, float(np.clip(.2 + .03 * r.normal(), .12, .3)), .5 * (.6 + .4 * p['parlak']), r, .03)
        for t, g, toh in olay.get(karsi, []):      # Re vurulunca Mi susar, Mi vurulunca Re
            k = int((t + on) * FS / KH)
            if k > 0:
                son[k:k + 14] = .7
        top += tel(x, np.full(n // KH + 2, float(hz(s + rng.normal(0, .8)))), son, t60, a)
    return top


# ------------------------------------------------------------------ nefesli
def yukselt(a, c, m, kat=KH):
    """a[c:] eğrisini kat kat sıklaştırır (doğrusal), m örnek verir."""
    k = -(-m // kat)
    p = np.asarray(a[c:c + k + 1], dtype=np.float64)
    if len(p) < k + 1:
        p = np.concatenate([p, np.full(k + 1 - len(p), p[-1])])
    return (p[:-1, None] + (p[1:] - p[:-1])[:, None] * (np.arange(kat) / kat)).ravel()[:m]


def nefesli(L, n, on, rng, kat=1.0):
    """Mey ile kaval arası bir ses: harmonikler + nefes; perdeler arası kayar, titreme geç gelir."""
    nk = n // KH + 2
    K = lambda t: int(np.clip((t + on) * FS / KH, 0, nk - 1))
    sent = np.zeros(nk)
    zarf = np.zeros(nk)
    tit = np.zeros(nk)
    hava = np.zeros(nk)
    yum = lambda m: .5 - .5 * np.cos(np.pi * (np.arange(m) + 1) / m)
    kare = FS / KH
    onceki, bagli = None, False
    for a in L:
        if a['d'] is None or a['g'] <= 0:
            bagli = False
            continue
        s = PERDE[a['d']] + a['kay'] * .7
        t, e = a['t'] + .012, a['son'] + .012
        k, ke = K(t), K(e)
        if ke - k < 8:
            continue
        sent[k:min(nk, ke + int(.4 * kare))] = s
        m = int(.03 * kare)
        if bagli and onceki is not None and abs(onceki - s) > 5:
            m = int((.05 + .00004 * abs(onceki - s)) * kare)
            b = max(0, k - m // 2)
            sent[b:b + m] = onceki + (s - onceki) * yum(m)
        elif not bagli:                            # nefes başı: alttan gelir
            m = int(.12 * kare)
            sent[k:k + m] = s - 42 * (1 - yum(m)) ** 1.5
        sus = a['sus']
        if sus in 'cm' and sus and e - t > .28:
            u = PERDE[ust(a['d'])]
            t1 = t if sus == 'c' else t + min(.3, .3 * (e - t))
            k0, w = K(t1), int(.062 * kare)
            z = np.interp(np.arange(w), [0, w * .2, w * .75, w - 1], [0, 1, 1, 0])
            sent[k0:k0 + w] += (u - s) * z
        # nefes zarfı: uzun seste kabarır, sonuna doğru azalır
        u = np.linspace(0, 1, ke - k)
        g = a['g'] * (.84 + .2 * np.sin(np.pi * np.minimum(1, u * 1.15)) ** 1.3 - .1 * u)
        zarf[k:ke] = g
        if bagli:
            w = int(.045 * kare)
            b = max(0, k - w // 2)
            ayni = abs(onceki - s) <= 5
            zarf[b:b + w] *= 1 - (.62 if ayni else .1) * np.hanning(w)
        else:
            w = min(int(.085 * kare), ke - k)
            zarf[k:k + w] *= yum(w)
            hava[k:k + w] += .9 * a['g'] * np.hanning(w)
        if e - t > .55:                            # geç gelen titreme
            k1 = K(t + .3)
            q = np.arange(ke - k1) / kare
            tit[k1:ke] = np.clip(q / .5, 0, 1) * np.clip((q[-1] - q) / .12, 0, 1)
        a['kuyruk'] = ke
        onceki, bagli = s, True
    # cümle sonlarında kısa sönüş
    bos = zarf <= 0
    w = int(.13 * kare)
    ek = np.exp(-np.arange(3 * w) / (w * .5))
    for k in np.nonzero(bos[1:] & ~bos[:-1])[0]:
        q = min(3 * w, nk - k - 1)
        dolu = zarf[k + 1:k + 1 + q]
        dolu[:] = np.maximum(dolu, zarf[k] * ek[:q])
    y = np.zeros(n, f32)
    tk = np.arange(nk) / kare
    titreme = 14.0 * tit * np.sin(2 * np.pi * (5.05 * tk + .25 * np.sin(2 * np.pi * .23 * tk)))
    yavas = lambda sig, ms: np.interp(np.arange(nk), np.arange(0, nk + 64, 64), rng.normal(0, sig, nk // 64 + 2))
    f = hz(sent + titreme + yavas(1.6, 0))
    genlik = zarf * (1 + .1 * tit * np.sin(2 * np.pi * 5.05 * tk + .8)) * (1 + yavas(.035, 0))
    kaynak = [1, .62, .72, .4, .42, .27, .23, .16, .13, .1, .075, .055, .04, .03]
    ff = [100, 300, 520, 800, 1050, 1400, 1900, 2600, 3500, 5000, 8000, 20000]
    fg = [.7, .95, 1.12, .92, .8, .92, .55, .36, .22, .09, .02, .0]
    A = [np.maximum(genlik, 1e-6) ** (1 + .13 * h) * c * np.interp(f * (h + 1), ff, fg) for h, c in enumerate(kaynak)]
    faz = 0.0
    P = 1 << 16
    ix = np.arange(nk)
    for i in range(0, n, P):
        m = min(P, n - i)
        c = i // KH
        if zarf[c:c + P // KH + 2].max() < 1e-5:       # susan yerde hesap yok
            continue
        ph = faz + 2 * np.pi / FS * np.cumsum(yukselt(f, c, m))
        faz = ph[-1] % (2 * np.pi)
        z = np.exp(1j * (ph % (2 * np.pi))).astype(np.complex64)
        zk = np.ones(m, np.complex64)
        for h, Ah in enumerate(A):
            zk = zk * z
            # her harmoniğin çevresinde dar nefes gürültüsü
            jit = yukselt(rng.normal(1, .05 + .012 * h, m // 512 + 2), 0, m, 512)
            y[i:i + m] += zk.imag * yukselt(Ah, c, m) * jit
    # geniş bantlı üfleme
    gur = rng.normal(0, 1, n).astype(f32)
    gur = suz(gur, [(20, -60), (350, -24), (700, -6), (1400, 0), (2600, -2), (4500, -9), (8000, -20), (20000, -50)])
    z = np.interp(np.arange(n) / KH, ix, .075 * zarf + .2 * hava).astype(f32)
    y += gur * z
    return y * f32(kat)


def dem_sesi(n, on, rng, zarf_nokta):
    """Arkada tek perde tutan ikinci nefesli (dem)."""
    nk = n // KH + 2
    tk = np.arange(nk) * KH / FS - on
    f = 220.0 * 2 ** ((1.6 * np.sin(2 * np.pi * .11 * tk) + 1.0 * np.sin(2 * np.pi * .37 * tk + 1)) / 1200)
    z = np.interp(tk, *zip(*zarf_nokta)) * (1 + .1 * np.sin(2 * np.pi * .17 * tk + 2) + .05 * np.sin(2 * np.pi * .41 * tk))
    y = np.zeros(n, f32)
    P, faz, ix = 1 << 16, 0.0, np.arange(nk)
    for i in range(0, n, P):
        m = min(P, n - i)
        q = np.arange(i, i + m) / KH
        ph = faz + 2 * np.pi / FS * np.cumsum(np.interp(q, ix, f))
        faz = ph[-1] % (4 * np.pi)
        s = .55 * np.sin(ph / 2) + np.sin(ph) + .42 * np.sin(2 * ph) + .3 * np.sin(3 * ph) + .12 * np.sin(4 * ph) + .08 * np.sin(5 * ph)
        y[i:i + m] = s * np.interp(q, ix, z)
    return y


# ------------------------------------------------------------------ erbane
def vurus_sesi(tur, r):
    """Erbane vuruşu: D derin (deri ortası), t kuru (kenar), z yalnız halka hışırtısı."""
    n = int(.75 * FS)
    t = np.arange(n) / FS
    y = np.zeros(n)
    oran = [1, 1.593, 2.135, 2.295, 2.653, 2.917, 3.156, 3.6, 4.06, 4.9, 5.7]
    if tur == 'D':
        gen = [1, .62, .5, .3, .22, .16, .14, .1, .07, .04, .03]
        sn = [.42, .3, .24, .2, .16, .13, .12, .1, .08, .06, .05]
        kayma = .075
    else:
        gen = [.1, .22, .4, .5, .6, .62, .6, .55, .5, .4, .32]
        sn = [.09, .09, .08, .075, .07, .065, .06, .05, .05, .04, .035]
        kayma = .02
    if tur != 'z':
        temel = 82.4 * (1 + .01 * r.normal()) * (1 if tur == 'D' else 1.18)
        for o, g, s in zip(oran, gen, sn):
            f = temel * o * (1 + .004 * r.normal())
            faz = 2 * np.pi * f * (t + kayma * .03 * (1 - np.exp(-t / .03)))
            y += g * (1 + .15 * r.normal()) * np.sin(faz + r.random() * .5) * 10 ** (-3 * t / (s * 1.9))
        k = int((.006 if tur == 'D' else .0035) * FS)
        v = np.convolve(r.normal(0, 1, k + 20), np.ones(12 if tur == 'D' else 3) / (12 if tur == 'D' else 3), 'same')[:k] * np.hanning(k)
        y[:k] += v * (.9 if tur == 'D' else .8)
        y *= .8 if tur == 'D' else .5
    # halkalar: vuruştan az sonra dağınık küçük şıkırtılar
    adet = {'D': 26, 't': 40, 'z': 46}[tur]
    kuv = {'D': .035, 't': .055, 'z': .04}[tur]
    for _ in range(adet):
        b = int((.004 + r.exponential(.032 if tur != 'z' else .05)) * FS)
        if b > n - 4000:
            continue
        m = 3600
        tt = np.arange(m) / FS
        f = r.uniform(3300, 8200)
        s = r.uniform(.03, .085)
        y[b:b + m] += kuv * r.uniform(.3, 1) * np.exp(-b / FS / .07) * np.sin(2 * np.pi * f * tt) * 10 ** (-3 * tt / s)
    y[:20] *= np.linspace(0, 1, 20)
    y[-2000:] *= np.linspace(1, 0, 2000)
    return y.astype(f32)


def erbane(p, zam, n, on, rng):
    y = np.zeros(n, f32)
    ses = {k: [vurus_sesi(k, np.random.default_rng((77, i, ord(k)))) for i in range(6)] for k in 'Dtz'}
    N = len(p['erbane'])
    for i, kal in enumerate(p['erbane']):
        for ad, c in enumerate(kal):
            if c == '.':
                continue
            v = p['gur'][i][2] * {0: 1.0, 6: .72, 10: .8}.get(ad, .6) * (1 + rng.normal(0, .08))
            t = zam(i * 4 + ad / 4) + rng.normal(0, .006) + .004
            d = ses[c][int(rng.integers(6))]
            for tt in ([t, t - zam.sure] if p['dongu'] and i >= N - 2 else [t]):
                k = int((tt + on) * FS)
                if 0 <= k < n:
                    m = min(len(d), n - k)
                    y[k:k + m] += d[:m] * f32(v)
    return y


# ------------------------------------------------------------------ kaset ve bitiş
def kaset(x, on, T, rng, dongu):
    """Eski kaset: çok az dalgalanma (en çok ±3 sent), yumuşak alt ve üst uç, düşük hışırtı."""
    N = int(round(T * FS))
    x = suz(x, [(5, -50), (30, -18), (48, -7), (62, -2.5), (90, 0), (5000, 0), (7500, -1.5), (10000, -6), (13000, -18), (16000, -40), (22050, -70)], 4097)
    t = np.arange(N) / FS
    d = np.zeros(N)
    for hedef, sent in [(.47, 1.5), (.83, .8), (6.1, .55)]:
        f = max(1, round(hedef * T)) / T             # döngüde tam sayı salınım
        d += sent * np.log(2) / 1200 / (2 * np.pi * f) * np.sin(2 * np.pi * f * t + rng.random() * 6.28)
    q = (t + d + on) * FS
    k = np.floor(q).astype(np.int64)
    u = (q - k).astype(f32)
    del t, d, q
    k = np.clip(k, 1, len(x) - 3)
    m1, z0, p1, p2 = x[k - 1], x[k], x[k + 1], x[k + 2]
    y = z0 + u * (p1 - m1) * f32(.5) + u * u * (m1 - f32(2.5) * z0 + 2 * p1 - f32(.5) * p2) + u * u * u * (f32(1.5) * (z0 - p1) + f32(.5) * (p2 - m1))
    if dongu:                                        # son 40 ms, başlangıçtan hemen önceki sese bağlanır
        c = int(.04 * FS)
        b = int(on * FS)
        w = (.5 - .5 * np.cos(np.pi * (np.arange(c) + .5) / c)).astype(f32)
        y[-c:] = y[-c:] * (1 - w) + x[b - c:b] * w
    return y


def ebur(y):
    k = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(FS), '-ac', '1', '-i', 'pipe:0', '-af', 'ebur128=peak=true',
                        '-f', 'null', '-'], input=y.astype(f32).tobytes(), capture_output=True).stderr.decode('utf8', 'ignore')
    oz = k[k.rindex('Summary:'):]
    al = lambda s: float(re.search(s + r'\s+(-?[\d.]+|-inf)', oz)[1])
    return al('I:'), al('Peak:'), al('LRA:')


def tepe_tut(y, esik):
    """İleri bakışlı yumuşak tepe tutucu."""
    b = 64
    N = -(-len(y) // b)
    p = np.abs(np.pad(y, (0, N * b - len(y)))).reshape(N, b).max(1)
    g = np.minimum(1, esik / np.maximum(p, 1e-9))
    ge = np.pad(g, 6, mode='edge')
    g = np.min(np.lib.stride_tricks.sliding_window_view(ge, 13), axis=1)
    h = np.hanning(15)[1:-1]
    g = np.convolve(np.pad(g, 6, mode='edge'), h / h.sum(), 'valid')
    return y * np.interp(np.arange(len(y)), np.arange(N) * b + b / 2, g).astype(f32), float(20 * np.log10(g.min()))


def sikistir(y, oran):
    """Yavaş ses dengesi: gür yer biraz iner, sönen tel biraz yükselir (kaset kaydedicinin kendi ayarı gibi)."""
    b = 441
    N = -(-len(y) // b)
    e = (np.pad(y, (0, N * b - len(y))) ** 2).reshape(N, b).mean(1)
    h = np.hanning(61)
    e = np.sqrt(np.convolve(e, h / h.sum(), 'same')) + 1e-6
    orta = np.median(e)
    g = np.clip((e / orta) ** -oran, .4, 3.2)
    return y * np.interp(np.arange(len(y)), np.arange(N) * b + b / 2, g).astype(f32)


def kur(ad, katman=False):
    p = PARCALAR[ad]()
    tohum = zlib.crc32(('berfin-' + ad).encode())
    R = lambda i: np.random.default_rng((tohum, i))
    zam = Zaman(p)
    nk = len(p['saz'])
    assert all(len(p[k]) == nk for k in ('nefes', 'erbane', 'dem', 'gur')), [len(p[k]) for k in ('saz', 'nefes', 'erbane', 'dem', 'gur')]
    KES = .35                                         # dosya, ilk vuruştan bu kadar önce başlar: ek yeri sessizde kalır
    on = (nk and zam.sure - zam((nk - 2) * 4)) + .5 if p['dongu'] else .6
    T = zam.sure if p['dongu'] else zam.sure + p['kuyruk']
    n = int((on + T + .2) * FS)
    Ls = notalar(p['saz'], zam, R(1), .006, p['dongu'], [g[0] for g in p['gur']])
    Ln = notalar(p['nefes'], zam, R(2), .009, p['dongu'], [g[1] for g in p['gur']])
    return p, R, zam, on, T, n, Ls, Ln, KES


def uret(ad, katman=False):
    t0 = time.time()
    p, R, zam, on, T, n, Ls, Ln, KES = kur(ad)
    ezgi = saz_ezgi(p, Ls, n, on, R(3))
    dem = saz_dem(p, zam, n, on, R(4), ezgi)
    saz = evris(ezgi + f32(.62 if not p['yalin'] else .8) * dem, govde())
    del ezgi, dem
    seviye = {}

    def ekle(isim, y, g):
        nonlocal kar
        y *= f32(g)
        if katman:
            seviye[isim] = y.copy()
        kar = y if kar is None else kar + y

    kar = None
    ekle('saz', saz, 1.0)
    del saz
    if any(x != SUS for x in p['nefes']):
        ekle('nefesli', nefesli(Ln, n, on, R(5)), .5)
    if p['dem_ses']:
        if p['dongu']:                                # dem: karşı ezgide ve meyanda belirir, kenarda susar
            o = lambda i: zam(i * 4)
            Z = [(-99, 0), (o(8), 0), (o(12), .7), (o(20), .8), (o(27), .8), (o(28), .35), (o(32), .5), (o(33), 1), (o(40), .9), (o(47), .8), (o(50), .9),
                 (o(55), .8), (o(56), .3), (o(58), 0), (999, 0)]
        else:
            Z = [(-99, 0), (0, 0), (2.5, .8), (zam(40), 1), (zam(56), 1), (zam(76), .8), (zam.sure - 1.5, .55), (zam.sure + 2.8, 0), (999, 0)]
        ekle('dem', dem_sesi(n, on, R(6), Z), .058 * p['dem_ses'])
    if any(p['erbane']):
        ekle('erbane', erbane(p, zam, n, on, R(7)), .62)
    if katman:
        return p, seviye, zam, on, T
    kar = evris(kar, oda(np.random.default_rng(4242), islak=.17 if not p['yalin'] else .24))
    kar = sikistir(kar, .55 if p['yalin'] else .3)
    kar /= f32(np.sqrt((kar ** 2).mean()) * 7.5)
    kar = np.tanh(kar * f32(1.15))                     # bandın hafif doyması
    y = kaset(kar, on - KES if p['dongu'] else on - .25, T if p['dongu'] else T, R(8), p['dongu'])
    del kar
    if not p['dongu']:                                # doğal sönüşün ucunu sıfıra indir
        t = np.arange(len(y)) / FS
        y *= np.clip((len(y) / FS - t) / 2.5, 0, 1).astype(f32) ** f32(1.5) * np.clip(t / .05, 0, 1).astype(f32)
    # yükseklik -18 LUFS, tepe -1,5 dB'nin altında
    h = suz(np.random.default_rng(99).normal(0, 1, len(y)).astype(f32), [(20, -30), (200, -12), (1500, -3), (4000, 0), (7000, -2), (10000, -9), (14000, -30), (22050, -70)])
    if p['dongu']:
        c = 2000                                       # hışırtı da ekte sürekli
        w = np.sqrt(np.linspace(0, 1, c)).astype(f32)
        son = suz(np.random.default_rng(98).normal(0, 1, 3 * c).astype(f32), [(20, -30), (200, -12), (1500, -3), (4000, 0), (7000, -2), (10000, -9), (14000, -30), (22050, -70)])
        h[-c:] = h[-c:] * w[::-1] + son[c:2 * c] * w
        h[:c] = h[:c] * w + son[2 * c:3 * c] * w[::-1]
    else:
        h *= np.clip((len(y) - np.arange(len(y))) / (1.5 * FS), 0, 1).astype(f32)
    h *= f32(10 ** (-58 / 20) / h.std())
    kis = 0.0
    for _ in range(3):
        i0 = ebur(y)[0]
        y *= f32(10 ** ((-17.6 - i0) / 20))            # LAME sesi 0,4 dB kısar
        y, k1 = tepe_tut(y, 10 ** (-1.9 / 20))
        kis = min(kis, k1)
    y += h
    os.makedirs(CIKTI, exist_ok=True)
    yol = os.path.join(CIKTI, ad + '.mp3')
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(FS), '-ac', '1', '-i', 'pipe:0', '-c:a', 'libmp3lame',
                    '-b:a', '96k', '-compression_level', '0', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', yol],
                   input=y.astype(f32).tobytes(), check=True)
    print(f'{yol}: {len(y) / FS:.3f} sn, {os.path.getsize(yol) / 1e6:.2f} MB, tepe tutucu en çok {kis:.1f} dB, {time.time() - t0:.1f} sn sürdü')


# ------------------------------------------------------------------ ölçüm
def coz(yol):
    b = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', yol, '-f', 'f32le', '-ac', '1', '-ar', str(FS), 'pipe:1'], capture_output=True, check=True).stdout
    return np.frombuffer(b, f32)


def perde_olc(y, f0, ref=70):
    """Harmoniklerin ağırlıklı tepe yerinden sapma (sent)."""
    N = 1 << 17
    F = np.abs(np.fft.rfft(y * np.hanning(len(y)), N))
    df = FS / N
    s, w = 0.0, 0.0
    for h in range(1, 7):
        lo, hi = int(f0 * h * 2 ** (-ref / 1200) / df), int(f0 * h * 2 ** (ref / 1200) / df) + 1
        k = lo + int(F[lo:hi + 1].argmax())
        if k in (lo, hi) or F[k] < .03 * F.max():
            continue
        a, b, c = np.log(F[k - 1:k + 2] + 1e-12)
        kk = k + .5 * (a - c) / (a - 2 * b + c)
        s += F[k] * 1200 * np.log2(kk * df / (f0 * h))
        w += F[k]
    return s / w if w else None


def olc(ad):
    p, R, zam, on, T, n, Ls, Ln, KES = kur(ad)
    y = coz(os.path.join(CIKTI, ad + '.mp3'))
    bas = KES if p['dongu'] else .25
    I, tepe, lra = ebur(y)
    print(f'{ad}: çözülen süre {len(y) / FS:.3f} sn, {I:.1f} LUFS, gerçek tepe {tepe:.1f} dBTP, oynaklık {lra:.1f} LU, örnek tepesi {20 * np.log10(np.abs(y).max()):.1f} dB, DC {y.mean():.5f}')
    w = int(.4 * FS)
    r = 20 * np.log10(np.sqrt([(y[i:i + w] ** 2).mean() for i in range(0, len(y) - w, w // 4)]) + 1e-9)
    sinir = len(r) if p['dongu'] else int((zam.sure + bas) / .1)
    print(f'  400 ms pencerede en sessiz {r[:sinir].min():.1f} dB (sn {r[:sinir].argmin() * .1:.1f}), ortanca {np.median(r):.1f}, en gür {r.max():.1f}')
    F = np.zeros(4097)
    for i in range(0, len(y) - 8192, 8192):
        F += np.abs(np.fft.rfft(y[i:i + 8192] * np.hanning(8192))) ** 2
    f = np.fft.rfftfreq(8192, 1 / FS)
    top = F.sum()
    print('  tayf ağırlık merkezi %.0f Hz; bantlar (dB): ' % ((f * F).sum() / top) + ', '.join(
        f'{a}-{b}: {10 * np.log10(F[(f >= a) & (f < b)].sum() / top + 1e-12):.1f}' for a, b in [(20, 60), (60, 150), (150, 300), (300, 600), (600, 1200), (1200, 2500), (2500, 5000), (5000, 10000), (10000, 16000)]))
    if p['dongu']:
        N = int(round(T * FS))
        z = np.concatenate([y[N - 4410:N], y[:4410]])
        d = np.abs(np.diff(z))
        print(f'  döngü eki: ek yerindeki örnek farkı {abs(y[0] - y[N - 1]):.5f}, çevrede olağan en büyük fark {np.delete(d, 4409).max():.5f}; '
              f'ekten önce/sonra 100 ms: {20 * np.log10(np.sqrt((z[:4410] ** 2).mean())):.1f} / {20 * np.log10(np.sqrt((z[4410:] ** 2).mean())):.1f} dB; döngü boyu {N / FS:.4f} sn')
    perdeler(y, bas, zam, Ls, Ln, True)


def perdeler(y, bas, zam, Ls, Ln, karisik):
    """Uzunca notaların temel perdesi hedefe kaç sent uzak? y: karışım ya da {katman: ses}."""
    for isim, L in [('saz', Ls), ('nefesli', Ln)]:
        ses = y if karisik else y.get(isim)
        sap = []
        for a in L if ses is not None else []:
            if a['d'] is None or a['t'] < 0 or a['g'] <= 0 or a['sus'] in ('t', 'm', 's') or a['son'] - a['t'] < .28 or a['t'] > zam.sure:
                continue
            if karisik and isim == 'saz' and any(b['d'] and b['g'] > 0 and b['t'] < a['son'] and b['son'] > a['t'] for b in Ln):
                continue                              # nefesliyle üst üste gelen notada kimi ölçtüğümüz belirsiz
            b = a['t'] + bas + (.09 if isim == 'saz' else .12)
            e = min(a['son'] + bas - .03, b + .8)
            s = perde_olc(ses[int(b * FS):int(e * FS)], hz(PERDE[a['d']]))
            if s is not None:
                sap.append((s, a['d'], a['t'], a['sus']))
        if sap:
            d = np.array([q[0] for q in sap])
            print(f'  {isim}: {len(d)} nota, ortalama sapma {d.mean():+.1f} sent, en çok {np.abs(d).max():.1f}, ±8 içinde %{100 * (np.abs(d) <= 8).mean():.0f}; '
                  + 'en sapanlar ' + ', '.join(f'{q[3]}{q[1]} {q[0]:+.1f} ({q[2]:.1f}. sn)' for q in sorted(sap, key=lambda q: -abs(q[0]))[:3]))


def katmanlar(ad):
    p, S, zam, on, T = uret(ad, True)
    db = lambda y: 20 * np.log10(np.sqrt((y ** 2).mean()) + 1e-9)
    print('ölçü   ' + ''.join(f'{k:>9}' for k in S))
    for i in range(0, len(p['saz']), 4):
        a, b = int((zam(i * 4) + on) * FS), int((zam(min(len(p['saz']), i + 4) * 4) + on) * FS)
        print(f'{i + 1:>3}-{i + 4:<3}' + ''.join(f'{db(y[a:b]):9.1f}' for y in S.values()))
    Ls, Ln = kur(ad)[6:8]
    perdeler(S, on, zam, Ls, Ln, False)
    print('tepe   ' + ''.join(f'{20 * np.log10(np.abs(y).max()):9.1f}' for y in S.values()))


if __name__ == '__main__':
    k = sys.argv[1:]
    if len(k) == 1 and k[0] in PARCALAR:
        uret(k[0])
    elif len(k) == 2 and k[0] == 'olc' and k[1] in PARCALAR:
        olc(k[1])
    elif len(k) == 2 and k[0] == 'katman' and k[1] in PARCALAR:
        katmanlar(k[1])
    else:
        sys.exit('kullanım: python araclar/berfin-muzik.py a|b|son   ya da   olc|katman a|b|son')
