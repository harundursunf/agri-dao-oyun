# Bina sanılmış sürülmüş tarla, toprak ve çim: uydudan renk öbeğiyle bulunan (no 1000-1999) ve gölgesi olmayanlar renge göre ayrılır → araclar/ilce/patnos/bina-degil.json'a nokta yazılır (patnos-kirp.mjs siler)
#   python araclar/patnos-toprak.py <kırpılmamış mahalle klasörü>     Kural 240 örneğe uydu üstünde bakılarak çıkarıldı (2026-12-25): gerçek kırmızı çatıda R 148-228, toprakta 106-139; yeşil sac çatıda G-R 74+, çimde 5-39
import json, math, os, sys
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V = sys.argv[1]; F = KOK + '/araclar/ilce/patnos/bina-degil.json'; E = [q for q in json.load(open(F, encoding='utf8')) if not str(q[2]).startswith('renk ')]; el = len(E); say = {}
KX, KZ = .386 * math.sin(math.radians(21.3)) * 3, -.386 * math.cos(math.radians(21.3)) * 3; m2 = 0
for ad in json.load(open(KOK + '/araclar/ilce/patnos/parca.json', encoding='utf8')):
    K = f'{KOK}/ciktilar/mahalle/patnos/{ad}/'; T = json.load(open(K + 'taban.json')); S = json.load(open(K + 'bina-son.json')); S = {b['no']: b for b in (S['binalar'] if isinstance(S, dict) else S)}; J = json.load(open(f'{V}/{ad}.json', encoding='utf8')); B = [b for q in J['parcalar'] for b in q['binalar']]
    for i, b in enumerate(B):
        no = T[i].get('no') if i < len(T) else None
        if not isinstance(no, int) or not 1000 <= no < 2000: continue
        s = S[no]; r, g, m = s['r']; golge = s.get('golge') or 0; tur = None
        if s.get('bul') == 'kirmizi' and golge < 1 and (r < 145 or (r < 1.45 * g and r < 185)): tur = 'toprak'
        elif s.get('bul') in ('yesil', 'mavi') and g > r * 1.06 and g > m * 1.1 and g - r < 60: tur = 'çim'
        if not tur: continue
        p = [v + (KZ if j % 2 else KX) * (b.get('kat') or 0) for j, v in enumerate(b['p'])]; A = x = z = 0
        for j in range(0, len(p), 2):
            a, c, d, e = p[j], p[j + 1], p[(j + 2) % len(p)], p[(j + 3) % len(p)]; w = a * e - d * c; A += w; x += (a + d) * w; z += (c + e) * w
        if abs(A) < 1: continue
        E.append([round(x / 3 / A, 1), round(z / 3 / A, 1), f'renk {tur} {ad} {no}']); say[tur] = say.get(tur, 0) + 1; m2 += abs(A) / 2
open(F, 'w', encoding='utf8', newline='').write('[\n' + ',\n'.join(' ' + json.dumps(q, ensure_ascii=False) for q in E) + '\n]\n'); print('elle', el, 'renkten', say, f'{m2:.0f} m²')
