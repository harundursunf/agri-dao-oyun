# İş makinelerinin iki dokusunu üretir (kendi üretimimiz, dış kaynak yok):
#   ornek/varlik/doku/makine_iz.jpg     döşenir veri dokusu (K: boya kırığı/çizik, Y: kir ve çamur, M: akıntı). Kanal değeri
#                                       eşit dağılımlıdır: gölgelendiricide eşik = kaplama oranı.
#   ornek/varlik/doku/makine_etiket.webp uyarı etiketleri, gösterge, ekran, numara levhası; yerleri ornek/makine-etiket.js'e yazılır
#   python araclar/makine-doku.py
import numpy as np, os, math, json
from PIL import Image, ImageDraw, ImageFont, ImageFilter
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); CIK = os.path.join(KOK, 'ornek', 'varlik', 'doku')
YAZI = lambda ad, b: ImageFont.truetype(os.path.join(KOK, 'ornek', 'yazi', ad + '.ttf'), b)
rng = np.random.default_rng(41); N = 1024

def suz(a, sx, sy=None): # döşenir Gauss (FFT)
    sy = sx if sy is None else sy; f = np.fft.fft2(a); u = np.fft.fftfreq(N)[None, :]; v = np.fft.fftfreq(N)[:, None]
    return np.real(np.fft.ifft2(f * np.exp(-2 * (np.pi ** 2) * ((u * sx) ** 2 + (v * sy) ** 2))))
norm = lambda a: (a - a.mean()) / (a.std() + 1e-9)
gur = lambda sx, sy=None: norm(suz(rng.standard_normal((N, N)), sx, sy))
def esit(a): # sıra eşitleme: değer = altında kalan alanın oranı
    s = np.empty(a.size); s[np.argsort(a, axis=None, kind='stable')] = np.linspace(0, 1, a.size); return s.reshape(a.shape)
def cizgiler(n, boy, kal, acilar): # döşenir ince çizikler
    b = Image.new('F', (N, N)); d = ImageDraw.Draw(b)
    for _ in range(n):
        x, y = rng.uniform(0, N, 2); a = rng.choice(acilar) + rng.normal(0, 0.12); L = rng.uniform(*boy); g = rng.uniform(0.35, 1); e = rng.normal(0, 0.10)
        P = [(x + math.cos(a + e * t) * L * t, y + math.sin(a + e * t) * L * t) for t in np.linspace(0, 1, 7)]
        for ox in (-N, 0, N):
            for oy in (-N, 0, N): d.line([(p + ox, q + oy) for p, q in P], fill=float(g), width=int(rng.integers(kal[0], kal[1] + 1)))
    return np.asarray(b)
def damlalar(n, r, dagil=1.0): # döşenir çamur sıçraması
    b = Image.new('F', (N, N)); d = ImageDraw.Draw(b)
    for _ in range(n):
        x, y = rng.uniform(0, N, 2); q = r[0] * (r[1] / r[0]) ** (rng.uniform() ** 2.2); g = rng.uniform(0.5, 1); k = rng.uniform(0.75, 1.3)
        for ox in (-N, 0, N):
            for oy in (-N, 0, N): d.ellipse([x + ox - q * k, y + oy - q / k, x + ox + q * k, y + oy + q / k], fill=float(g))
    return np.asarray(b)

# K: boya kırığı. Pul pul kopma (sırtlı gürültü) + çizik + nokta
sirt = -np.abs(gur(9)) * 0.9 - np.abs(gur(4)) * 0.5
kir = norm(sirt) * 0.55 + gur(26) * 0.75 + gur(3) * 0.42 + gur(1.3) * 0.22
kir += suz(cizgiler(210, (60, 420), (1, 2), [0.1, 0.35, 2.9, 1.5]), 0.6) * 2.3 + suz(damlalar(900, (1.0, 5.5)), 0.7) * 1.7
K = esit(kir)
# Y: kir / çamur: bulut + kabuk + sıçrama
Y = esit(gur(70) * 0.75 + gur(22) * 0.6 + gur(7) * 0.42 + gur(2.2) * 0.26 + suz(damlalar(1500, (1.2, 11)), 0.8) * 1.5 - np.abs(gur(5)) * 0.35)
# M: akıntı (düşey uzun, üstten başlayıp incelir)
ak = gur(3.2, 90) * 0.8 + gur(9, 160) * 0.55 + gur(1.6, 40) * 0.35 + gur(40) * 0.35
M = esit(ak)
iz = np.stack([K, Y, M], -1)
Image.fromarray((iz * 255 + 0.5).astype(np.uint8)).save(os.path.join(CIK, 'makine_iz.jpg'), quality=72, subsampling=0, optimize=True)

# ---------------- etiket levhası ----------------
W = 1024; lev = Image.new('RGBA', (W * 2, W * 2), (0, 0, 0, 0)); D = ImageDraw.Draw(lev); YER = {}; imlec = [8, 8, 0]
KALIN, ORTA = 'BarlowCondensed-Bold', 'BarlowSemiCondensed-SemiBold'
def yer(ad, w, h): # raf yerleşimi, çift çözünürlükte çizilir
    w *= 2; h *= 2
    if imlec[0] + w + 8 > W * 2: imlec[0] = 8; imlec[1] += imlec[2] + 12; imlec[2] = 0
    x, y = imlec[0], imlec[1]; imlec[0] += w + 12; imlec[2] = max(imlec[2], h); assert y + h < W * 2, ad
    YER[ad] = [round(v / (W * 2), 5) for v in (x + 1.5, y + 1.5, x + w - 1.5, y + h - 1.5)] + [round(w / h, 4)]; return x, y, w, h
def yazi(m, s, b, renk, xy, an='mm', f=KALIN): D.text(xy, m, font=YAZI(f, int(b * 2)), fill=renk, anchor=an)
SI, KR, BY, KZ, GR = (238, 178, 16, 255), (22, 22, 24, 255), (240, 239, 232, 255), (196, 34, 26, 255), (120, 124, 130, 255)
def ucgen(cx, cy, r, icon): # üçgen uyarı simgesi
    P = [(cx + math.sin(a) * r, cy - math.cos(a) * r + r * 0.18) for a in (0, 2 * math.pi / 3, 4 * math.pi / 3)]
    D.polygon(P, fill=KR); q = 0.74; m = (cx, cy + r * 0.18); D.polygon([(m[0] + (x - m[0]) * q, m[1] + (y - m[1]) * q) for x, y in P], fill=SI)
    u = r * 0.01; e = lambda x, y, k: D.ellipse([cx + (x - k) * u, cy + (y - k) * u, cx + (x + k) * u, cy + (y + k) * u], fill=KR); c = lambda *q, w=7: D.line([(cx + x * u, cy + y * u) for x, y in q], fill=KR, width=max(2, int(w * u)), joint='curve')
    if icon == 'unlem': D.polygon([(cx - 6 * u, cy - 20 * u), (cx + 6 * u, cy - 20 * u), (cx + 3.4 * u, cy + 24 * u), (cx - 3.4 * u, cy + 24 * u)], fill=KR); e(0, 36, 5.5)
    if icon == 'ezilme': e(-8, 2, 7); c((-8, 8), (-8, 26), (-14, 44)); c((-8, 26), (0, 42)); c((-8, 12), (6, 20)); D.rectangle([cx + 10 * u, cy - 14 * u, cx + 34 * u, cy + 44 * u], fill=KR); c((-34, 44), (34, 44), w=5)
    if icon == 'sicak': [c((x, 16), (x + 6, 6), (x - 6, -6), (x, -16), w=5) for x in (-14, 0, 14)]; c((-26, 32), (26, 32), w=9)
    if icon == 'basinc': D.polygon([(cx - 26 * u, cy + 38 * u), (cx - 4 * u, cy + 38 * u), (cx - 2 * u, cy + 10 * u), (cx - 24 * u, cy + 16 * u)], fill=KR); [c((x, y), (x + 20, y - 8), w=4) for x, y in ((2, 14), (3, 24), (4, 34))]
    if icon == 'el': D.rounded_rectangle([cx - 22 * u, cy + 6 * u, cx + 6 * u, cy + 24 * u], 6 * u, fill=KR); [c((x, 8), (x + 2, -10), w=5) for x in (-18, -10, -2)]; D.ellipse([cx + 4 * u, cy + 14 * u, cx + 34 * u, cy + 44 * u], outline=KR, width=max(2, int(7 * u)))
def uyari(ad, icon, ust, satir, w=112, h=62):
    x, y, a, b = yer(ad, w, h); D.rounded_rectangle([x, y, x + a, y + b], 8, fill=BY); D.rectangle([x + 4, y + 4, x + a - 4, y + b * 0.27], fill=SI if ust != 'TEHLİKE' else KZ)
    yazi(ust, 0, h * 0.2, KR if ust != 'TEHLİKE' else BY, (x + a / 2, y + b * 0.145)); ucgen(x + b * 0.36, y + b * 0.66, b * 0.30, icon)
    for i, s in enumerate(satir): yazi(s, 0, h * 0.135, KR, (x + b * 0.72, y + b * (0.42 + i * 0.165)), 'lm', ORTA)
uyari('ezilme', 'ezilme', 'TEHLİKE', ['Çalışma alanına', 'girmeyin.', 'Ezilme tehlikesi']); uyari('sicak', 'sicak', 'DİKKAT', ['Sıcak yüzey.', 'Motor soğumadan', 'dokunmayın']); uyari('basinc', 'basinc', 'DİKKAT', ['Yüksek basınçlı', 'hidrolik yağ.', 'Önce basıncı alın']); uyari('el', 'el', 'DİKKAT', ['Dönen parça.', 'Motor çalışırken', 'açmayın']); uyari('genel', 'unlem', 'DİKKAT', ['Bakımdan önce', 'kitabı okuyun,', 'kontağı kapatın'])
for ad, ik in (('u_ezilme', 'ezilme'), ('u_unlem', 'unlem'), ('u_sicak', 'sicak')):
    x, y, a, b = yer(ad, 56, 50); D.rounded_rectangle([x, y, x + a, y + b], 8, fill=SI); ucgen(x + a / 2, y + b * 0.52, b * 0.46, ik)
def serit(ad, r1, r2, w, h, adim):
    x, y, a, b = yer(ad, w, h); t = Image.new('RGBA', (a, b), r1); d = ImageDraw.Draw(t)
    for i in range(-2, int(a / adim) + 3): d.polygon([(i * adim, b), (i * adim + adim / 2, b), (i * adim + adim / 2 + b, 0), (i * adim + b, 0)], fill=r2)
    for i in range(0, a, 6): d.line([(i, 0), (i, b)], fill=(0, 0, 0, 0) if False else tuple(int(v * 0.96) for v in t.getpixel((i, 2))[:3]) + (255,), width=0)
    lev.paste(t, (x, y))
serit('kb_serit', BY, KZ, 480, 34, 72); serit('sk_serit', SI, KR, 480, 34, 76)
def buyuk(ad, m, w, h, b, renk=KR, f=KALIN, serit_=None): # boyaya basılmış yazı: zemini saydam
    x, y, a, c = yer(ad, w, h); yazi(m, 0, b, renk, (x + a / 2, y + c * 0.5), f=f)
buyuk('no_kepce', 'KP 210', 220, 74, 80); buyuk('no_dozer', 'DZ 180', 220, 74, 80); buyuk('no_yukle', 'YK 320', 220, 74, 80); buyuk('no_silin', 'SL 120', 220, 74, 80); buyuk('no_kamyon', 'DK 32', 180, 74, 80, BY)
buyuk('santiye', 'AĞRI DAĞI ŞANTİYESİ', 330, 44, 44); buyuk('santiye_b', 'AĞRI DAĞI ŞANTİYESİ', 330, 44, 44, BY)
for i, m in enumerate(('K-01', 'D-02', 'Y-03', 'S-04', '32')): buyuk(f'filo{i}', m, 92, 50, 52, KR if i < 4 else BY)
buyuk('kapasite', 'KASA 16 m³ · AZAMİ 32 t', 250, 30, 26, KR, ORTA); buyuk('acil', 'ACİL ÇIKIŞ', 90, 22, 20, KZ, ORTA); buyuk('hava', '8,5 bar', 60, 20, 18, BY, ORTA)
def levha(ad, ust, satir, w, h, zem=(188, 190, 194, 255)): # künye levhası
    x, y, a, b = yer(ad, w, h); D.rounded_rectangle([x, y, x + a, y + b], 6, fill=zem, outline=KR, width=3); yazi(ust, 0, h * 0.17, KR, (x + a / 2, y + b * 0.14))
    for i, (s, t) in enumerate(satir): yy = y + b * (0.33 + i * 0.155); D.line([(x + 10, yy + b * 0.075), (x + a - 10, yy + b * 0.075)], fill=GR, width=2); yazi(s, 0, h * 0.115, KR, (x + 14, yy), 'lm', ORTA); yazi(t, 0, h * 0.115, KR, (x + a - 14, yy), 'rm', ORTA)
levha('kunye', 'İŞ MAKİNESİ', [('Seri no', '000421'), ('Yıl', '2014'), ('Güç', '110 kW'), ('Ağırlık', '20 500 kg')], 96, 62); levha('yaglama', 'YAĞLAMA ÇİZELGESİ', [('Pimler', '10 saat'), ('Motor yağı', '250 saat'), ('Hidrolik', '2000 saat'), ('Filtre', '500 saat')], 110, 70, BY)
def kucuk(ad, m, zem, renk, w, h, b): x, y, a, c = yer(ad, w, h); D.rounded_rectangle([x, y, x + a, y + c], 6, fill=zem); yazi(m, 0, b, renk, (x + a / 2, y + c / 2))
kucuk('motorin', 'MOTORİN', KZ, BY, 90, 26, 24); kucuk('hidrolik', 'HİDROLİK YAĞI', (26, 62, 128, 255), BY, 130, 26, 21); kucuk('aku', 'AKÜ 24 V', KR, SI, 88, 26, 21); kucuk('emniyet', 'EMNİYET KEMERİ TAK', (26, 62, 128, 255), BY, 160, 26, 19); kucuk('uzun', 'UZUN ARAÇ', SI, KZ, 150, 34, 32)
x, y, a, b = yer('plaka', 156, 34); D.rounded_rectangle([x, y, x + a, y + b], 6, fill=(246, 246, 242, 255), outline=KR, width=4); D.rectangle([x + 4, y + 4, x + 30, y + b - 4], fill=(24, 62, 150, 255)); yazi('TR', 0, 9, BY, (x + 17, y + b * 0.74)); yazi('04 SN 410', 0, 32, KR, (x + a / 2 + 13, y + b * 0.52))

# gösterge ve ekranlar
def kadran(cx, cy, r, enc, adim, deg, birim, kirmizi=None):
    D.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(12, 13, 15, 255), outline=(70, 74, 80, 255), width=max(2, int(r * 0.05)))
    A = lambda t: math.radians(135 + 270 * t)
    if kirmizi: D.arc([cx - r * 0.88, cy - r * 0.88, cx + r * 0.88, cy + r * 0.88], 135 + 270 * kirmizi, 405, fill=(214, 46, 30, 255), width=max(2, int(r * 0.08)))
    n = round(enc / adim)
    for i in range(n * 2 + 1):
        q = A(i / (n * 2)); k = 0.72 if i % 2 == 0 else 0.8; D.line([(cx + math.cos(q) * r * k, cy + math.sin(q) * r * k), (cx + math.cos(q) * r * 0.9, cy + math.sin(q) * r * 0.9)], fill=BY, width=max(1, int(r * 0.035)))
        if i % 2 == 0 and r > 40: yazi(str(round(i / 2 * adim)), 0, r * 0.13, BY, (cx + math.cos(q) * r * 0.55, cy + math.sin(q) * r * 0.55), f=ORTA)
    q = A(deg / enc); D.line([(cx - math.cos(q) * r * 0.16, cy - math.sin(q) * r * 0.16), (cx + math.cos(q) * r * 0.76, cy + math.sin(q) * r * 0.76)], fill=(240, 84, 30, 255), width=max(2, int(r * 0.05))); D.ellipse([cx - r * 0.12, cy - r * 0.12, cx + r * 0.12, cy + r * 0.12], fill=(40, 42, 46, 255)); yazi(birim, 0, max(5, r * 0.10), (170, 176, 184, 255), (cx, cy + r * 0.70), f=ORTA)
x, y, a, b = yer('panel_kamyon', 250, 92); D.rounded_rectangle([x, y, x + a, y + b], 26, fill=(20, 21, 24, 255), outline=(48, 50, 55, 255), width=4)
kadran(x + b * 0.52, y + b * 0.5, b * 0.42, 30, 5, 8, 'x100 d/dk', 0.75); kadran(x + a - b * 0.52, y + b * 0.5, b * 0.42, 120, 20, 0, 'km/sa'); D.rounded_rectangle([x + a * 0.40, y + b * 0.40, x + a * 0.60, y + b * 0.88], 6, fill=(150, 176, 160, 255)); yazi('184 220 km', 0, 10, KR, (x + a / 2, y + b * 0.54), f=ORTA); yazi('YAKIT 62%', 0, 10, KR, (x + a / 2, y + b * 0.74), f=ORTA)
for i, r in enumerate(((60, 190, 90), (230, 60, 40), (240, 170, 30), (60, 120, 230))): D.ellipse([x + a * 0.41 + i * 26, y + b * 0.14, x + a * 0.41 + i * 26 + 16, y + b * 0.14 + 16], fill=r + (255,))
x, y, a, b = yer('panel_makine', 220, 80); D.rounded_rectangle([x, y, x + a, y + b], 14, fill=(26, 27, 30, 255), outline=(60, 62, 68, 255), width=4)
kadran(x + b * 0.48, y + b * 0.5, b * 0.40, 25, 5, 9, 'x100 d/dk', 0.8)
for i, (m, t) in enumerate((('YAĞ', 5.4), ('SU', 5), ('YAKIT', 6.2))): kadran(x + b * 1.18 + i * b * 0.56, y + b * 0.34, b * 0.23, 10, 5, t, m, 0.8)
for i in range(8): D.rounded_rectangle([x + b * 0.98 + i * 29, y + b * 0.70, x + b * 0.98 + i * 29 + 22, y + b * 0.88], 3, fill=[(52, 54, 60, 255), (52, 54, 60, 255), (190, 40, 28, 255), (52, 54, 60, 255), (226, 150, 24, 255), (52, 54, 60, 255), (44, 140, 72, 255), (52, 54, 60, 255)][i])
x, y, a, b = yer('ekran', 150, 104); D.rounded_rectangle([x, y, x + a, y + b], 8, fill=(18, 34, 44, 255)); D.rectangle([x, y, x + a, y + b * 0.15], fill=(12, 84, 112, 255)); yazi('ÇALIŞMA', 0, 11, BY, (x + 10, y + b * 0.075), 'lm', ORTA); yazi('10:24', 0, 11, BY, (x + a - 10, y + b * 0.075), 'rm', ORTA)
for i, (m, t, r) in enumerate((('SU', 0.55, (70, 200, 120)), ('YAĞ', 0.48, (70, 200, 120)), ('YAKIT', 0.62, (240, 180, 40)))):
    cx = x + a * (0.19 + i * 0.31); cy = y + b * 0.42; D.arc([cx - 36, cy - 36, cx + 36, cy + 36], 150, 390, fill=(54, 70, 80, 255), width=9); D.arc([cx - 36, cy - 36, cx + 36, cy + 36], 150, 150 + 240 * t, fill=r + (255,), width=9); yazi(m, 0, 10, BY, (cx, cy + 6), f=ORTA)
for i, m in enumerate(('GÜÇ 8', 'ECO', '1 840 d/dk', '3 217 sa')): D.rounded_rectangle([x + 8 + i * (a - 12) / 4, y + b * 0.74, x + 2 + (i + 1) * (a - 12) / 4, y + b * 0.93], 4, fill=(30, 56, 70, 255)); yazi(m, 0, 8.2, BY, (x + 5 + (i + 0.5) * (a - 12) / 4, y + b * 0.835), f=ORTA)
x, y, a, b = yer('dugmeler', 120, 60); D.rounded_rectangle([x, y, x + a, y + b], 8, fill=(34, 35, 39, 255))
for i in range(5):
    for j in range(2): D.rounded_rectangle([x + 14 + i * 44, y + 12 + j * 52, x + 48 + i * 44, y + 52 + j * 52], 6, fill=(58, 60, 66, 255), outline=(20, 21, 23, 255), width=3); D.rectangle([x + 24 + i * 44, y + 18 + j * 52, x + 38 + i * 44, y + 23 + j * 52], fill=((80, 210, 120, 255) if (i + j) % 3 == 0 else (120, 40, 34, 255) if (i * j) % 3 == 1 else (92, 94, 100, 255)))
x, y, a, b = yer('radyo', 100, 32); D.rounded_rectangle([x, y, x + a, y + b], 5, fill=(16, 17, 19, 255), outline=(66, 68, 74, 255), width=3); D.rectangle([x + 46, y + 10, x + a - 46, y + b * 0.52], fill=(28, 70, 60, 255)); yazi('FM 96.4', 0, 11, (120, 240, 190, 255), (x + a / 2, y + b * 0.33), f=ORTA)
for q in (22, a - 22): D.ellipse([x + q - 14, y + b / 2 - 14, x + q + 14, y + b / 2 + 14], fill=(52, 54, 60, 255), outline=(110, 114, 120, 255), width=3)
for i in range(6): D.rectangle([x + 48 + i * 18, y + b * 0.64, x + 62 + i * 18, y + b * 0.84], fill=(62, 64, 70, 255))
# far camı (yatay ve düşey dişli cam, ortada ampul), arka lamba, petek (radyatör), hoparlör
def far(ad, w, h, yuv):
    x, y, a, b = yer(ad, w, h); t = np.zeros((b, a, 3)); X, Z = np.meshgrid(np.linspace(-1, 1, a), np.linspace(-1, 1, b)); R = np.sqrt(X ** 2 + Z ** 2)
    v = 0.60 + 0.20 * np.cos(R * 9) - 0.18 * R + 0.10 * (np.abs(((X * w / 9) % 1) - 0.5) * 2 - 0.5) + 0.05 * np.sign(np.sin(Z * h / 5)); v += 0.55 * np.exp(-(R / 0.20) ** 2) - 0.42 * np.exp(-(((R - 0.24) / 0.05) ** 2)); t[:] = np.clip(v, 0.05, 1)[..., None] * np.array([1.0, 0.985, 0.94])
    m = Image.new('L', (a, b), 0); (ImageDraw.Draw(m).ellipse if yuv else ImageDraw.Draw(m).rectangle)([0, 0, a - 1, b - 1], fill=255); g = Image.fromarray((t * 255).astype(np.uint8)).convert('RGBA'); g.putalpha(255); lev.paste(g, (x, y))
far('far_yuv', 72, 72, True); far('far_dik', 96, 60, False)
def stop(ad, r, w=48, h=36):
    x, y, a, b = yer(ad, w, h); X, Z = np.meshgrid(np.arange(a), np.arange(b)); q = 0.72 + 0.28 * np.abs(np.sin(X / 3.2)) * np.abs(np.sin(Z / 3.2)); t = (np.array(r)[None, None] * q[..., None]).clip(0, 255).astype(np.uint8); g = Image.fromarray(t).convert('RGBA'); lev.paste(g, (x, y))
stop('l_kirmizi', (206, 26, 18)); stop('l_turuncu', (240, 128, 18)); stop('l_beyaz', (232, 232, 226)); stop('l_sari', (244, 176, 20))
x, y, a, b = yer('petek', 120, 90); D.rectangle([x, y, x + a, y + b], fill=(30, 31, 33, 255)); [D.line([(x, y + q), (x + a, y + q)], fill=(64, 66, 70, 255), width=2) for q in range(3, b, 6)]; [D.line([(x + q, y), (x + q, y + b)], fill=(78, 80, 84, 255), width=3) for q in range(6, a, 18)]
K2 = lev.resize((W, W), Image.LANCZOS); alt = imlec[1] + imlec[2]; print('dolu yükseklik', alt / (W * 2))
# saydam zeminde kenar rengi kararmasın: renk en yakın dolu yerden yayılır
rgb = np.asarray(K2.convert('RGBA')).astype(float); al = rgb[..., 3:] / 255; yay = np.asarray(Image.fromarray((rgb[..., :3] * al).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(float); ya = np.asarray(Image.fromarray((al[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(float)[..., None] / 255
c = np.where(al > 0.02, rgb[..., :3], np.where(ya > 0.004, yay / np.maximum(ya, 0.004), 40)).clip(0, 255); Image.fromarray(np.concatenate([c, rgb[..., 3:]], -1).astype(np.uint8), 'RGBA').save(os.path.join(CIK, 'makine_etiket.webp'), quality=88, method=6, exact=True)
with open(os.path.join(KOK, 'ornek', 'makine-etiket.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('// araclar/makine-doku.py üretir: makine_etiket.webp içindeki yerler [u0, v0, u1, v1 (üstten), en/boy]\nexport const ETIKET = ' + json.dumps(YER, separators=(',', ':')).replace('],', '],\n  ').replace('{', '{\n  ', 1).replace(']}', '],\n}') + ';\n')
os.makedirs(os.path.join(CIK, '512'), exist_ok=True) # telefon kopyaları
Image.open(os.path.join(CIK, 'makine_iz.jpg')).resize((512, 512), Image.BOX).save(os.path.join(CIK, '512', 'makine_iz.jpg'), quality=72, subsampling=0, optimize=True)
Image.open(os.path.join(CIK, 'makine_etiket.webp')).resize((512, 512), Image.LANCZOS).save(os.path.join(CIK, '512', 'makine_etiket.webp'), quality=86, method=6, exact=True)
for d in ('makine_iz.jpg', 'makine_etiket.webp', '512/makine_iz.jpg', '512/makine_etiket.webp'): print(d, os.path.getsize(os.path.join(CIK, d)) // 1024, 'KB')
