# Köy yapılarının fotoğraf yüzeylerini tek dosyada toplar (ornek/koy-cephe.js okur): alt alta dört kare katman.
# Kullanım: python araclar/koy-doku.py <indirilen dokuların klasörü>
#   klasörde Poly Haven (CC0) 1k jpg: broken_wall, old_stone_wall, grey_plaster_03, dirt_floor (<ad>_diff.jpg ve <ad>_disp.jpg)
# Çıktı: ornek/varlik/doku/koy_yuzey_{renk,yukseklik}.jpg (1024 × 4096) ve doku/512/ altında yarı boyu.
# Renk: her katmanın doğrusal ortalaması 0,25'e çekilir; gölgelendirici köşe rengini 4 × doku ile çarpar, ton köşe renginden gelir.
import os, sys
import numpy as np
from PIL import Image
KAYNAK = sys.argv[1]
CIKTI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ornek', 'varlik', 'doku')
KATMAN = [('broken_wall', 0.7, 0), ('old_stone_wall', 0.85, 0), ('grey_plaster_03', 0.5, 24), ('dirt_floor', 0.45, 40)]  # ad, doygunluk, büyük leke süzgeci (piksel)
lin = lambda s: np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)
srgb = lambda l: np.where(l <= 0.0031308, l * 12.92, 1.055 * np.power(np.clip(l, 1e-6, 1), 1 / 2.4) - 0.055)
def bulanik(a, r):  # döşenebilir bulanıklık (Fourier)
    f = np.fft.fftfreq(a.shape[0])[:, None] ** 2 + np.fft.fftfreq(a.shape[1])[None] ** 2
    return np.real(np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * np.pi ** 2 * r * r * f)))
renk, yuk = [], []
for ad, doy, suz in KATMAN:
    c = lin(np.asarray(Image.open(os.path.join(KAYNAK, ad + '_diff.jpg')).convert('RGB').resize((1024, 1024), Image.LANCZOS)) / 255.0)
    c = c / c.reshape(-1, 3).mean(0)                       # renk tonu köşe renginden gelsin
    g = c.mean(2, keepdims=True); c = g + (c - g) * doy
    if suz:                                                # tekrar eden büyük lekeleri bastır
        b = bulanik(g[..., 0], suz)[..., None]; c = c / (0.35 + 0.65 * b)
    renk.append((np.clip(srgb(np.clip(c / c.mean() * 0.25, 0, 1)), 0, 1) * 255 + 0.5).astype(np.uint8))
    h = np.asarray(Image.open(os.path.join(KAYNAK, ad + '_disp.jpg')).convert('L').resize((1024, 1024), Image.LANCZOS)) / 255.0
    if suz: h = h - bulanik(h, suz)
    a, z = np.percentile(h, [1, 99]); yuk.append((np.clip((h - a) / (z - a), 0, 1) * 255 + 0.5).astype(np.uint8))
R, Y = Image.fromarray(np.concatenate(renk)), Image.fromarray(np.concatenate(yuk))
for boy, alt in ((1024, ''), (512, '512')):
    for im, ad, q in ((R, 'renk', 86), (Y, 'yukseklik', 80)):
        p = os.path.join(CIKTI, alt, f'koy_yuzey_{ad}.jpg'); im.resize((boy, boy * 4), Image.LANCZOS).save(p, quality=q); print(p, os.path.getsize(p) // 1024, 'KB')
