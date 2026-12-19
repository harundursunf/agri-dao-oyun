"""Rota Ağrı tanıtım müziği: C:\\KürtçeReels\\araclar\\muzik-derzi.py kopyası, yalnız çıktı yeri değişti.
Derzî müziği (numpy sentezi, telif yok). Çıktı: public/muzik/<video>.wav (44,1 kHz, 16 bit, mono).
Kullanım: python -I araclar/muzik-derzi.py <video> --sure 74.8 --gece 53.25 --donus 60.82 --vurus 68.99 --kapanis 70.19
Dil: D'de alçak drone + Dm pad; Hicaz dizisinde (D Eb F# G A Bb C) tembûr benzeri tel motifleri (Karplus-Strong) ve yankı.
gece: kalp atışı ve yükselen tremolo başlar. donus: soğuk çan pırıltıları. vurus: her şey birden kesilir (efekt çalar).
kapanis: drone ve tek motif, sonda söner. Seslendirme altında Remotion'da kısılır.
"""
import argparse
import wave
from pathlib import Path

import numpy as np

SR = 44100
KOK = Path(__file__).resolve().parent.parent
rng = np.random.default_rng(7)
NOTA = {'D3': 146.83, 'D4': 293.66, 'Eb4': 311.13, 'F#4': 369.99, 'G4': 392.0, 'A4': 440.0, 'Bb4': 466.16, 'C5': 523.25, 'D5': 587.33, 'F4': 349.23, 'A3': 220.0, 'Bb3': 233.08}

p = argparse.ArgumentParser()
p.add_argument('video')
for ad in ('sure', 'gece', 'donus', 'vurus', 'kapanis'):
    p.add_argument(f'--{ad}', type=float, required=True)
p.add_argument('--ara', type=float, default=None, help='vurus ile kapanis arasında bu andan sonra alçak drone (sessizlik yerine)')
p.add_argument('--motifler', default='', help='ek tel motifi anları, virgülle (örn. 143,157,168)')
p.add_argument('--dizi', default='hicaz', help='hicaz (Derzî) | kurdi (Dengê Dayikê) | saba (Ez ji te natirsim): tel motiflerinin dizisi')
a = p.parse_args()
EK_MOTIF = [float(x) for x in a.motifler.split(',') if x.strip()]

n = int((a.sure + 0.3) * SR)
t = np.arange(n) / SR


def rampa(x0, x1, sn0, sn1):
    return np.clip((t - sn0) / max(1e-3, sn1 - sn0), 0, 1) * (x1 - x0) + x0


def ton(frek, harmonik=6, us=1.5, detune=0.0):
    return sum(np.sin(2 * np.pi * frek * h * (1 + detune) * t) / h ** us for h in range(1, harmonik + 1))


# 1) Drone: D2 + A2 + D3, iki hafif kayık kopya (dalgalanma)
drone = sum(ton(f, 6, 1.6) + ton(f, 6, 1.6, 0.003) for f in (73.42, 110.0, 146.83)) / 6
drone_zarf = rampa(0, 1, 0, 3.0) * (1 + 0.25 * (t > a.gece)) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.07 * t))

# 2) Pad: Dm (D4 F4 A4), dönüşten sonra Bb3 D4 F4 (daha karanlık)
pad1 = sum(np.sin(2 * np.pi * NOTA[k] * t) + np.sin(2 * np.pi * NOTA[k] * 1.004 * t) for k in ('D4', 'F4', 'A4')) / 6
pad2 = sum(np.sin(2 * np.pi * NOTA[k] * t) + np.sin(2 * np.pi * NOTA[k] * 1.004 * t) for k in ('Bb3', 'D4', 'F4')) / 6
gecis = np.clip((t - a.donus) / 2.0, 0, 1)
pad = (pad1 * (1 - gecis) + pad2 * gecis) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.05 * t - 1.5)) * rampa(0, 1, 1, 6)


# 3) Tembûr benzeri teller (Karplus-Strong), nota başına bir kez hesaplanır
_onbellek = {}


def tel(ad, sure=2.6):
    if ad in _onbellek:
        return _onbellek[ad]
    N = int(round(SR / NOTA[ad]))
    tampon = rng.uniform(-1, 1, N)
    L = int(sure * SR)
    out = np.empty(L)
    for i in range(L):
        j = i % N
        out[i] = tampon[j]
        tampon[j] = 0.996 * 0.5 * (tampon[j] + tampon[(j + 1) % N])
    out *= np.exp(-np.arange(L) / SR * 1.2)
    _onbellek[ad] = out
    return out


teller = np.zeros(n)
MOTIF = [(0.0, 'A4'), (0.42, 'Bb4'), (0.84, 'A4'), (1.5, 'F#4'), (2.25, 'Eb4'), (3.05, 'D4')]
MOTIF2 = [(0.0, 'D4'), (0.5, 'Eb4'), (1.0, 'F#4'), (1.7, 'G4'), (2.5, 'F#4'), (3.3, 'Eb4')]
if a.dizi == 'saba':  # Ez ji te natirsim: Saba (D, Eb~, F, Gb, A, Bb): inen, hüzünlü ve ürkütücü
    MOTIF = [(0.0, 'A4'), (0.4, 'F#4'), (0.8, 'F4'), (1.4, 'Eb4'), (2.1, 'D4'), (2.9, 'F#4')]
    MOTIF2 = [(0.0, 'D4'), (0.45, 'Eb4'), (0.9, 'F4'), (1.5, 'F#4'), (2.2, 'F4'), (3.0, 'Eb4')]
if a.dizi == 'kurdi':
    MOTIF = [(0.0, 'A4'), (0.45, 'G4'), (0.9, 'F4'), (1.55, 'Eb4'), (2.3, 'D4'), (3.1, 'F4')]
    MOTIF2 = [(0.0, 'D4'), (0.5, 'F4'), (1.0, 'G4'), (1.65, 'A4'), (2.4, 'G4'), (3.2, 'Eb4')]
for bas, motif in [(1.6, MOTIF), (12.5, MOTIF2), (22.8, MOTIF), (36.6, MOTIF2), (47.2, MOTIF), (a.kapanis + 0.4, MOTIF)] + [(x, MOTIF2 if i % 2 else MOTIF) for i, x in enumerate(EK_MOTIF)]:
    if bas >= a.vurus and bas < a.kapanis:
        continue
    for dt, nota in motif:
        s = tel(nota)
        i = int((bas + dt) * SR)
        m = min(len(s), n - i)
        if m > 0:
            teller[i:i + m] += s[:m] * rng.uniform(0.75, 1.0)
yanki = teller.copy()
for gecikme, kazanc in ((0.23, 0.35), (0.47, 0.2), (0.71, 0.12), (0.97, 0.07)):
    d = int(gecikme * SR)
    yanki[d:] += teller[:-d] * kazanc

# 4) Gece: kalp atışı (lub-dub) ve yükselen tremolo
kalp = np.zeros(n)
lub = np.sin(2 * np.pi * 55 * np.arange(int(0.3 * SR)) / SR) * np.exp(-np.arange(int(0.3 * SR)) / SR * 14)
x = a.gece + 0.3
while x < a.vurus - 0.3:
    for ofs, k in ((0, 1.0), (0.24, 0.7)):
        i = int((x + ofs) * SR)
        m = min(len(lub), n - i)
        kalp[i:i + m] += lub[:m] * k
    x += 1.05 - 0.25 * (x - a.gece) / max(1, a.vurus - a.gece)
tremolo = np.sin(2 * np.pi * 880 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t)) * rampa(0, 1, a.gece, a.vurus)

# 5) Dönüş: soğuk çan pırıltıları
can = np.zeros(n)
for bas in (a.donus + 0.4, a.donus + 2.9, a.donus + 5.1):
    tt = np.arange(int(2.5 * SR)) / SR
    s = sum(k * np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, k, d in ((1174.7, 1, 2.2), (1760, 0.5, 3), (2637, 0.3, 4)))
    i = int(bas * SR)
    m = min(len(s), n - i)
    if m > 0:
        can[i:i + m] += s[:m]

karisim = 0.55 * drone * drone_zarf + 0.22 * pad + 0.5 * yanki + 0.9 * kalp + 0.05 * tremolo + 0.12 * can

# 6) Vuruş: birden kesilir; kapanışta drone geri gelir, sonda söner
sessiz = (t >= a.vurus - 0.03) & (t < a.kapanis)
karisim[sessiz] = 0
if a.ara is not None:
    ara = (t >= a.ara) & (t < a.kapanis)
    karisim[ara] = 0.45 * drone[ara] * rampa(0, 1, a.ara, a.ara + 2.5)[ara] * rampa(1, 0.6, a.kapanis - 3, a.kapanis)[ara]
kapanis = t >= a.kapanis
karisim[kapanis] = (0.55 * drone[kapanis] * rampa(0, 1, a.kapanis, a.kapanis + 0.8)[kapanis] + 0.5 * yanki[kapanis])
karisim *= np.clip((a.sure + 0.3 - t) / 1.2, 0, 1)
kenar = int(0.02 * SR)
i = int((a.vurus - 0.03) * SR)
karisim[max(0, i - kenar):i] *= np.linspace(1, 0, min(kenar, i))

karisim /= (np.max(np.abs(karisim)) or 1)
karisim *= 0.89
cikti = Path(__file__).resolve().parent / 'ses' / f'{a.video}.wav'  # Rota Ağrı: tanitim/video/ses/
cikti.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(cikti), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((karisim * 32767).astype('<i2').tobytes())
print(f'{cikti.name} {len(karisim) / SR:.1f} sn')
