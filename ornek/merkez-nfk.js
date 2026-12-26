// Necip Fazıl Kısakürek Anadolu İmam Hatip Lisesi (Ağrı Merkez, kuzeydoğu ucu): iki yanda beyaz çizgili kırmızı bloklar, ortada şeftali rengi dört kat, önünde geniş merdiven, kırmızı parapet, sarı tabela ve siyah metal sundurma, asfalt avlu (kodla çizim).
//   NFK_YER | nfkVeri(sehir): dunyaKur'dan önce | nfkBos(x, z) | nfkKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: ön cephenin tamamı okulun sitesindeki karşıdan çekilmiş fotoğraftan (agrinfkimamhatiplisesi.meb.k12.tr, 2020-05; ölçüler fotoğrafın kamera açısı çözülerek); yer, taban, çatı kulesi, avlu, yollar, kapılar uydudan (±1 m).
//   Yer kesin: fotoğrafta asfalta beyazla yazılmış "NFK" uyduda da aynı yerde okunuyor. Batıdaki öbür kırmızı çatılı yapı Murat Yatılı Bölge Okulu'dur, oyunun kendi binası kalır.
// TAHMİN: yan ve arka cepheler (fotoğraf yok; ön cephenin pencere düzeni sürdürüldü), çitin biçimi, fidanların yeri. Tabeladaki iki amblemin yeri boş daire bırakıldı; girişin solundaki kaidenin üstündeki büst çizilmedi.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, duvarlar, kirma, izgara, camKapi, parca, pano, cokgen, tekPencere, serit, bayrak, TIP, SOGUK, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, tel, kanat, kulube, rampa, merkezMi, yuvarla, yolEkle } from './okul-ortak.js';

const O = [85, 2340], ACI = 110, W = cerceve(O, ACI), G = cerceve([-9.9, 2255.8], 181), G2 = cerceve([133, 2384], -90), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u güneye, v batıya (avluya); G kuzey kapısı, G2 doğu kapısı: +v dışarıya
const KIRMIZI = '#a8473f', KOYU = '#5c2523', SEFTALI = '#fac39d', BEYAZ = '#f0ebe4', SACAK = '#3b2229', DAM = '#a24650', KULE = '#e6c79a', BORDO = '#4d1c1c', SIYAH = '#1d1e20', TAS = '#8f8f87', ASFALT = '#6b6d6e';
const H = 15, KH = 3.23, DIP = 1.63; // DIP: duvarın pencere düzeni avlu kotunun altından başlar (bodrumla birlikte beş sıra)
// dış çizgi (yerel u, v), önden başlayıp dolanır; üçüncü değer o noktadan başlayan kenarın düzeni
const CIZGI = [[-45.7, 11.8, 'blok'], [-27.3, 11.8, 'yan'], [-27.3, 5, 'girinti'], [-24.7, 5, 'dar'], [-24.7, 8.7, 'orta'], [13, 8.7, 'dar'], [13, 5, 'girinti'], [16, 5, 'yan'], [16, 11.8, 'blok'], [34.5, 11.8, 'uzun'], [34.5, -21.7, 'blok'], [16, -21.7, 'kisa'], [16, -10, 'arka'], [-27.3, -10, 'kisa'], [-27.3, -20.7, 'blok'], [-45.7, -20.7, 'uzun']];
const TERAS = [-16.6, 8.7, 4.9, 15.3], TKOT = 2, RAMPA_YAYA = 9.6; // TKOT: giriş terasının avludan yüksekliği
const TABAN = { ana: CIZGI.map((q) => W(q[0], q[1])), teras: dunya(W, TERAS) };
const KAMPUS = [[-56, 2245.8], [-13.3, 2255], [-6.4, 2256.4], [41, 2267.5], [48, 2250], [90, 2246], [130, 2250], [170, 2250], [132.5, 2384], [118, 2434], [50, 2403.6], [-50, 2343], [-80, 2321], [-53.5, 2266]];
const AVLU = [[-53, 2267.5], [-34, 2270.5], [-14.5, 2274.5], [-13.5, 2256], [-6.5, 2257], [-7.6, 2277.5], [10, 2281], [30, 2288.5], [50, 2294.5], [66, 2292.5], [75.5, 2288.5], [82, 2270], [87, 2251], [92, 2248], [120, 2257], [137, 2268], [142, 2285], [141, 2310], [135, 2340], [125, 2360], [121, 2379], [132, 2381], [132, 2388], [100, 2393], [58, 2385], [30, 2375], [6, 2363], [33, 2360], [39, 2348], [25, 2331.5], [10, 2321], [-8, 2309.5], [-27, 2301], [-43, 2319], [-66, 2311.5]];
const BAHCE = [W(-46.4, 12.4), [95, 2262], [100, 2260.5], [112, 2275], [124, 2295], [126, 2307], [121, 2330], [112, 2350], [103, 2379], [101, 2386], W(35.2, 12.4)]; // yapının çevresindeki çim ada
const YOL = [G(0, 14.6), G(0, 0), G(0, -10)], RAMPA = [-2.4, 2.4, -9.8, -12.4, -17], YOL2 = [[186.27, 2387.2], [172, 2385], [150, 2384], G2(0, 0), G2(0, -4.6)], RAMPA2 = [-2.5, 2.5, -4.4, -7.1, -11.6];
const AGAC = [[93, 2268, 2, 2.6], [98.5, 2266, 2, 2.4], [103.5, 2273, 2, 2.8], [97, 2276, 2, 2.3], [109, 2281, 2, 2.6], [90, 2281, 2, 2.7], [102, 2284, 2, 2.5], [114, 2288, 2, 2.4], [2, 2264.5, 2, 2.8], [10, 2267, 2, 2.6], [18, 2269.5, 2, 2.9], [26, 2272, 2, 2.6], [33, 2275, 2, 2.8], [27, 2282.5, 2, 3.4], [6, 2273, 2, 2.4], [-4, 2270.5, 2, 2.6]];
const ARAC = [[63.5, 2341.5], [62.4, 2344.6]].map(([x, z]) => [x, z, -1.2]);
export const NFK_YER = [{ x: 60, z: 2325, r: 110 }];
export const nfkBos = (x, z) => x > -81 && x < 171 && z > 2245 && z < 2435 && icinde(x, z, KAMPUS);
export function nfkVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezNfk) return 0; const n = yerAc(sehir, 'nfk', TABAN, { temiz: [[[-18.5, 2272], [-12.5, 2272], [-12.5, 2279.5], [-18.5, 2279.5]]] }); duvarAyikla(sehir, nfkBos); // kapı kulübesi yeniden çizilir
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }, { p: yuvarla(BAHCE), t: 'bahce' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC); (sehir.otoparkArac ??= []).push(...ARAC);
  yolEkle(sehir, YOL, 4.8, 'servis', { kose: 5 }); yolEkle(sehir, YOL2, 5, 'servis', { kose: 5 }); sehir.merkezNfk = true; return n;
}

let YUZ = null; // tabelanın yeri: çizimden sonra levhaKur okur
const CIZGI_KOT = Array.from({ length: 15 }, (_, i) => 13.96 - i * 0.855); // kırmızı duvarların beyaz çizgileri
function yapi(B) {
  const y0 = B.Y(...W(-5.8, 19)) + 0.02, y = (h) => y0 + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, SADE = B.mobil ? B : Object.assign(Object.create(B), { mobil: true }); // SADE: fotoğrafta saçakta açık renk oluk yok
  const kut = (u0, v0, u1, v1, h0, h1, renk, ek) => B.kutu(...W((u0 + u1) / 2, (v0 + v1) / 2), (u1 - u0) / 2, (v1 - v0) / 2, y(h0), y(h1), renk, { U: W.U, ...ek }), pen = { kat: 5, kh: KH, w: 1.42, h: 1.6, alt: 1.2, stil: 1, sove: BEYAZ };
  const L = duvarlar(B, TABAN.ana, y(-DIP), H + DIP, KIRMIZI, { borusuz: true }), gomulu = (F, s, k) => { const p = F.P(s, 0); return !k || B.Y(p[0], p[2]) + 0.25 > y(-DIP + k * KH + pen.alt); }; // toprağın altında kalan pencere çizilmez (arka kuzey köşesinde yer 3 m yüksek)
  L.forEach((F, i) => { const t = CIZGI[i][2], blok = t === 'blok' || t === 'yan' || t === 'uzun' || t === 'kisa'; if (t === 'orta' || t === 'arka') F.duvar.renk = SEFTALI; else if (!blok) F.duvar.renk = t === 'dar' ? SEFTALI : KOYU;
    if (t === 'uzun') { const n = Math.floor((F.L - 1.4) / 2.9); izgara(B, F, { ...pen, n, P: 2.9, pay: (F.L - n * 2.9) / 2, atla: (s, k) => gomulu(F, s, k) }); }
    if (t === 'arka') izgara(B, F, { ...pen, n: 16, P: 2.64, pay: (F.L - 16 * 2.64) / 2, atla: (s, k) => gomulu(F, s, k) });
    if (t === 'orta') izgara(B, F, { ...pen, n: 14, P: 2.64, pay: 0.58, atla: (s, k) => k < 2 });
    if (blok) for (const h of CIZGI_KOT) if (!B.mobil || t !== 'kisa') pano(B, F, 0, F.L, y(h - 0.035), y(h + 0.035), '#e9d9d2', 0.02);
    // blokların ön yüzünde her katta beyaz çerçeve içinde üç dar pencere; güney blokta altta üç bodrum penceresi
    if (t === 'blok') { const on = i < 9, m = i === 0 ? 8.3 : i === 8 ? 9.45 : F.L / 2; for (const h of [2.75, 5.98, 9.4, 12.72]) { const g = F.P(m, 0); if (B.Y(g[0], g[2]) + 0.2 > y(h)) continue; const a = m - 1.6, b = m + 1.6, c = [[a, b, h + 1.76, h + 1.92], [a, a + 0.15, h, h + 1.92], [b - 0.15, b, h, h + 1.92]]; for (const [s0, s1, h0, h1] of c) parca(B, F, s0, s1, y(h0), y(h1), BEYAZ, 0.06); parca(B, F, a - 0.03, b + 0.03, y(h - 0.03), y(h + 0.13), BEYAZ, 0.1); parca(B, F, a + 0.15, b - 0.15, y(h + 0.13), y(h + 1.76), KIRMIZI, 0.035);
        for (const d of [-1.09, 0, 1.09]) tekPencere(B, F, m + d, y(h + 0.13), 0.68, 1.6, { stil: 1, sadeCam: true, o: 0.05 }); } if (on && i) for (const d of [-1.12, 0, 1.12]) parca(B, F, m + d - 0.34, m + d + 0.34, y(0.94), y(1.36), '#1c1615', 0.03); }
    if (t === 'yan') for (const h of [4.2, 7.5, 10.8, 13.7]) for (const v of [7.8, 9, 10.2]) parca(B, F, i === 1 ? 11.8 - v - 0.24 : v - 5 - 0.24, i === 1 ? 11.8 - v + 0.24 : v - 5 + 0.24, y(h), y(h + 0.5), '#1f1514', 0.03);
    if (t === 'girinti') for (const h of [2.8, 6, 9.25, 12.5]) tekPencere(B, F, F.L / 2, y(h), 0.56, 1.22, { stil: 1, sove: BEYAZ }); });
  const F = L[4], s = (u) => u + 24.7;
  // zemin katın koyu kırmızı girintili açıklıkları, üstlerinde ince beyaz silme
  for (const [a, b] of [[-24.1, -21.8], [-21.4, -19.1], [-18.7, -16.75], [5.1, 7.2], [7.67, 9.8], [10.27, 12.5]]) { parca(B, F, s(a), s(b), y(2.6), y(4.4), BORDO, 0.02); { const m = s(a) + (b - a) * 0.42; parca(B, F, m - 0.62, m + 0.62, y(2.72), y(4.3), '#5a4a46', 0.028); for (const c of [-0.3, 0.3]) parca(B, F, m + c - 0.26, m + c + 0.26, y(2.78), y(4.24), '#23272a', 0.036, TIP.PVC); } if (!B.mobil) for (const [c, d, e, f] of [[a - 0.08, a, 2.6, 4.4], [b, b + 0.08, 2.6, 4.4]]) parca(B, F, s(c), s(d), y(e), y(f), '#f3cda6', 0.05); }
  for (const [a, b] of [[-24.7, -17], [5.2, 13]]) { parca(B, F, s(a), s(b), y(4.4), y(4.5), BEYAZ, 0.07); parca(B, F, s(a), s(b), y(2.5), y(2.6), '#f3cda6', 0.06); }
  // girişin arkasındaki bordo duvar: zemin kat ve balkon katı
  pano(B, F, s(-16.9), s(5.1), y(1.8), y(4.5), BORDO, 0.02); pano(B, F, s(-16.6), s(3.3), y(4.9), y(8.05), BORDO, 0.02); cokgen(B, [[-16.8, 8], [5.2, 8], [-5.7, 9.45]].map(([u, h]) => F.P(s(u), y(h), 0.12)), '#2b1213', F.n);
  for (const [a, b] of [[-13.3, -11.2], [-10.65, -8.1], [-0.2, 1.87]]) camKapi(B, F, s(a), s(b), y(TKOT), y(4.1), { cerceve: '#8b8f89', kanat: 0.72 }); camKapi(B, F, s(-1.75), s(-0.77), y(TKOT), y(4.1), { cerceve: '#8b8f89', kanat: 0.98 });
  for (const [a, b] of [[-15.9, -14.5], [-7.5, -6.4], [-5.05, -3.5], [2.6, 3.9]]) tekPencere(B, F, s((a + b) / 2), y(2.75), b - a, 1.4, { stil: 1, sadeCam: true, cerceve: '#a9a39b' });

  // teras, önünde boydan boya merdiven, yanlarda siyah korkuluk
  const [t0, tv, t1, tn] = TERAS, kot = B.Y(...W(-5.8, 19)) - 0.05, ust = y(TKOT); cokgen(B, [q(t0, tv, TKOT), q(t1, tv, TKOT), q(t1, tn, TKOT), q(t0, tn, TKOT)], '#85847c', UST, TIP.BETON); yuruAlan(B, W, [t0, tv, t1, tn + 0.02], ust);
  for (const K of [yuz(W(t0, tv), W(t0, tn)), yuz(W(t1, tn), W(t1, tv))]) parca(B, K, 0, K.L, kot - 0.8, ust, TAS, 0, TIP.BETON);
  const { uc } = merdiven(B, W, { u0: t0 + 0.2, u1: t1 - 0.2, v0: tn, ust, alt: kot, bas: 0.3, renk: ['#a3a298', '#96958c'], alin: '#8b8a82' });
  for (const [a, b] of [[t0, t0 + 0.2], [t1 - 0.2, t1]]) { prizma(B, W, [[tn - 0.02, kot - 0.6], [uc + 0.3, kot - 0.6], [uc + 0.3, kot + 0.12], [tn - 0.02, ust + 0.1]], a, b, TAS, { tip: TIP.BETON }); const m = (a + b) / 2; korkuluk(B, [q(m, tn, TKOT + 0.05), [W(m, uc + 0.3)[0], kot + 0.12, W(m, uc + 0.3)[1]]], { renk: SIYAH, h: 0.9 }); }
  korkuluk(B, [q(t0 + 0.1, tv + 0.1, TKOT), q(t0 + 0.1, tn, TKOT)], { renk: SIYAH }); korkuluk(B, [q(t1 - 0.1, 10.8, TKOT), q(t1 - 0.1, tn, TKOT)], { renk: SIYAH });
  // kare kırmızı ayaklar, balkon döşemesi, kırmızı parapet
  for (const u of [-16.4, -13.64, -8.35, -3.14, 2.03, 4.65]) { const p = W(u, 14.95); B.kutu(...p, 0.25, 0.25, ust, y(4.5), KIRMIZI, { U: W.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
  { const a = -17, b = 5.2, v = 15.3, D = [yuz(W(a, v), W(b, v)), yuz(W(b, v), W(b, 8.7)), yuz(W(a, 8.7), W(a, v))]; for (const K of D) { parca(B, K, 0, K.L, y(4.45), y(6.05), KIRMIZI, 0); parca(B, yuz(K.b, K.a), 0, K.L, y(4.9), y(6.05), '#8c2f29', -0.18); }
    cokgen(B, [q(a, 8.7, 4.45), q(b, 8.7, 4.45), q(b, v, 4.45), q(a, v, 4.45)], '#7a6660', ALT); cokgen(B, [q(a, 8.7, 4.9), q(b, 8.7, 4.9), q(b, v, 4.9), q(a, v, 4.9)], '#8d8c84', UST, TIP.BETON); for (const [c, d, e, f] of [[a - 0.04, v - 0.2, b + 0.04, v + 0.05], [a - 0.04, 8.7, a + 0.2, v], [b - 0.2, 8.7, b + 0.04, v]]) kut(c, d, e, f, 6.02, 6.1, '#b04a40', { alt: true });
    kut(-9, 11.4, -2, 11.7, 4.38, 4.44, '#f4f2ea', { alt: true, gece: [SOGUK, 0.7] }); B.lamba.push(q(-5.8, 12.6, 4)); YUZ = { F: D[0], s: [2.2, 19.8], y: [y(4.62), y(5.72)] }; }
  // siyah metal sundurma: basık beşik dam, makaslar, ince dikmeler
  { const a = -17.1, b = 5.5, m = -5.7, v0 = 8.75, v1 = 16.1, e = 7.95, t = 9.6, YAMAC = [[a, e, m, t], [m, t, b, e]]; for (const [u0, h0, u1, h1] of YAMAC) { cokgen(B, [q(u0, v0, h0), q(u1, v0, h1), q(u1, v1, h1), q(u0, v1, h0)], '#4a4b4f', UST, TIP.SAC); cokgen(B, [q(u0, v0, h0 - 0.1), q(u1, v0, h1 - 0.1), q(u1, v1, h1 - 0.1), q(u0, v1, h0 - 0.1)], '#141517', ALT);
      cokgen(B, [q(u0, v1, h0 - 0.28), q(u1, v1, h1 - 0.28), q(u1, v1, h1), q(u0, v1, h0)], SIYAH, [W.V[0], 0, W.V[1]], TIP.METAL); }
    for (const [u, d] of [[a, -1], [b, 1]]) cokgen(B, [q(u, v0, e - 0.28), q(u, v1, e - 0.28), q(u, v1, e), q(u, v0, e)], SIYAH, [W.U[0] * d, 0, W.U[1] * d], TIP.METAL);
    const cub = (p, r, c = 0.04) => B.boru(q(...p), q(...r), c, SIYAH, { m: 4 }), dam = (u) => t - (Math.abs(u - m) / (u < m ? m - a : b - m)) * (t - e) - 0.12;
    for (const v of B.mobil ? [15.2] : [15.2, 13.1, 11, 9]) { cub([a + 0.1, v, e - 0.12], [b - 0.1, v, e - 0.12], 0.05); for (let i = 1; i < 8; i++) { const u = a + ((b - a) * i) / 8, w = a + ((b - a) * (i + (i < 4 ? 1 : -1))) / 8; cub([u, v, e - 0.12], [u, v, dam(u)], 0.03); if (i !== 4 && !B.mobil) cub([u, v, dam(u)], [w, v, e - 0.12], 0.025); } }
    if (!B.mobil) for (let i = 1; i < 14; i++) { const u = a + ((b - a) * i) / 14; cub([u, v0, dam(u) + 0.02], [u, v1, dam(u) + 0.02], 0.03); }
    for (const u of [-16.8, -11.2, -5.7, -0.3, 5]) cub([u, 15.2, 6.05], [u, 15.2, e - 0.1], 0.05); if (!B.mobil) for (const u of [-16.8, 5]) cub([u, 11.6, 6.05], [u, 11.6, e - 0.1], 0.045); }
  // terasın güney ucundan duvar boyunca inen engelli rampası
  { const R = cerceve(W(t1, 9.75), ACI - 90), l = RAMPA_YAYA, son = B.Y(...W(t1 + l, 9.75)) + 0.03, dip = kot - 0.7; prizma(B, R, [[0, dip], [l, dip], [l, son], [0, ust]], -0.85, 0.85, '#d9b08c', { ust: '#8d8c84' }); yuruAlan(B, R, [-0.85, -0.02, 0.85, l], (u, v) => ust + ((son - ust) * Math.max(0, v)) / l); const k = (v) => { const w = R(-0.79, v); return [w[0], ust + ((son - ust) * v) / l, w[1]]; }; korkuluk(B, [k(0), k(l)], { renk: SIYAH, h: 0.95, adim: 1.1 }); }
  // çatılar; kuzey bloğun arkasında damdan yükselen merdiven kulesi
  [[-44, -10, 32.8, 8.7], [-45.7, -20.7, -27.3, 11.8], [16, -21.7, 34.5, 11.8]].forEach((r, i) => kirma(SADE, W, r, y(H + 0.02 + i * 0.012), 0.8, 2, DAM, SACAK, '#5b3a3a'));
  { const r = [-38, -9.5, -27, 3]; for (const K of yuzler(dunya(W, r))) parca(B, K, 0, K.L, y(H - 0.3), y(17.3), KULE, 0); kirma(SADE, W, r, y(17.4), 0.8, 1.6, DAM, SACAK, '#5b3a3a'); }
  // bayrak direği, beyaz kaide, kırmızı-beyaz bordür
  { const p = W(-23.3, 12.6); bayrak(B, p, 9, 1, W.V[0] < 0 ? 1.4 : 0); B.engel.push([...p, p[0] + 0.01, p[1], 0.75]); const k = W(-21, 12.2), yk = B.Y(...k); B.kutu(...k, 0.55, 0.35, yk - 0.4, yk + 1.45, '#eceae4', { U: W.U }); B.engel.push([...W(-21.4, 12.2), ...W(-20.6, 12.2), 0.35]); }
  for (const [a, b] of [[-46.2, -17], [5.4, 35]]) { const n = Math.round((b - a) / (B.mobil ? 2.2 : 1.1)), d = (b - a) / n; for (let i = 0; i < n; i++) { const p = W(a + (i + 0.5) * d, 13), yb = B.Y(...p); B.kutu(...p, d / 2, 0.09, yb - 0.3, yb + 0.16, i & 1 ? '#e9e6e0' : '#b23a30', { U: W.U }); } }
}

const DORTGEN = [ // asfaltın dört köşeli parçaları (uydudan)
  [[-53, 2267.5], [-34, 2270.5], [-43, 2319], [-66, 2311.5]], [[-34, 2270.5], [-14.5, 2274.5], [-27, 2301], [-43, 2319]], [[-14.5, 2274.5], [10, 2281], [-8, 2309.5], [-27, 2301]], [[10, 2281], [30, 2288.5], [10, 2321], [-8, 2309.5]], [[30, 2288.5], [50, 2294.5], [25, 2331.5], [10, 2321]],
  [[50, 2294.5], [75.5, 2288.5], W(-46, 13), W(-30, 13)], [[50, 2294.5], W(-30, 13), W(0, 13), [25, 2331.5]], [[25, 2331.5], W(0, 13), W(36, 13), [39, 2348]], [[39, 2348], W(36, 13), [58, 2385], [33, 2360]], [[33, 2360], [58, 2385], [30, 2375], [6, 2363]], [W(36, 13), [101, 2386], [100, 2393], [58, 2385]],
  [[75.5, 2288.5], [82, 2270], [94, 2264], W(-46, 13)], [[82, 2270], [87, 2251], [100, 2260.5], [94, 2264]], [[87, 2251], [92, 2248], [120, 2257], [100, 2260.5]], [[100, 2260.5], [120, 2257], [137, 2268], [112, 2275]], [[112, 2275], [137, 2268], [142, 2285], [124, 2295]], [[124, 2295], [142, 2285], [141, 2310], [126, 2307]],
  [[126, 2307], [141, 2310], [135, 2340], [121, 2330]], [[121, 2330], [135, 2340], [125, 2360], [112, 2350]], [[112, 2350], [125, 2360], [121, 2380], [103, 2379]], [[103, 2379], [121, 2380], [130, 2388], [101, 2387]], [[101, 2386.5], [130, 2388], [112, 2391.8], [100, 2393]], [[-14.4, 2264], [-6.9, 2264], [-7.6, 2277], [-14.4, 2275]]];
function avlu(B) {
  DORTGEN.forEach((P, i) => B.yama(P, i < 9 ? 0.06 : 0.12, ASFALT)); // arkadaki yolda yer daha eğri, örtü biraz yüksek
  { const c = '#dcdcd6', k = (u, L) => { for (const p of L) serit(B, p.map(([a, b]) => W(u + a * 1.25, 48.7 + b * 2.3)), 0.34, c, 0.085); }; k(-10.5, [[[-1, 1], [-1, -1]], [[-1, -1], [1, 1]], [[1, 1], [1, -1]]]); k(-6.2, [[[-1, 1], [-1, -1]], [[-1, -0.9], [1, -0.9]], [[-1, 0.05], [0.6, 0.05]]]); k(-1.8, [[[-1, 1], [-1, -1]], [[-0.9, 0.1], [1, -1]], [[-0.5, -0.15], [1, 1]]]); } // asfalta beyazla yazılmış NFK
  // çit: alçak beton duvar üstünde demir; iki araba kapısı
  const D = { h: 1.7, dh: 0.6, duvar: '#a9a398', ust: '#b8b2a6', demir: '#3f4446', adim: 4, ince: false }; tel(B, [G(3.3, 0), [-13.3, 2255], [-56, 2245.8], [-53.5, 2266], [-80, 2321], [-50, 2343], [50, 2403.6], [118, 2434], [131.6, 2390.4], G2(-3.3, 0)], D); tel(B, [G2(3.3, 0), [170, 2250]], D); tel(B, [G(-3.3, 0), [-6.4, 2256.4], [41, 2267.5]], D);
  for (const [K, h] of [[G, 2], [G2, 2]]) for (const s of [-3.3, 3.3]) { const p = K(s, 0), y = B.Y(...p); B.kutu(...p, 0.25, 0.25, y - 0.5, y + h, '#b8b2a6', { U: K.U, ustRenk: '#c6c0b4' }); B.engel.push([...p, p[0] + 0.01, p[1], 0.28]); kanat(B, K(s * 0.92, -0.3), K(s * 0.96, -3), { demir: '#3f4446', h: 1.7 }); }
  kulube(B, cerceve([-16.1, 2275], 10), [-1.9, -2.1, 1.9, 2.1], { duvar: '#e7dccb', dam: DAM, sacak: SACAK, kapi: 0, pencere: [1, 2], yuk: 0.9 }); rampa(B, G, RAMPA); rampa(B, G2, RAMPA2);
}
const levhalar = ({ F, s, y }) => [{ F, s, y, o: 0.07, px: [1024, 64], ciz: (g, w, h) => {
  dolgu(g, '#fbe33a', 0, 0, w, h); for (const [x, r] of [[46, '#dfe3e0'], [w - 42, '#efe6dc']]) { g.fillStyle = r; g.beginPath(); g.arc(x, h / 2, 24, 0, 7); g.fill(); }
  yazi(g, 'NECİP FAZIL KISAKÜREK ANADOLU İMAM HATİP LİSESİ', 80, h / 2 + 2, 48, '#1d1c18', { hiza: 'left', en: w - 156 }); } }];
export const nfkKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_nfk', [['yapi', O, yapi], ['avlu', [40, 2320], avlu]], zemin, mobil); return levhaKur(R, 'merkez_nfk', O, zemin, levhalar(YUZ), { mobil, boy: 64 }); };
export const NFK_OLCU = { TABAN, YURU: [[W(-5.8, 24), W(-5.8, 9.6)], [W(15.2, 14), W(15.2, 9.75), W(3, 9.75), W(1, 9.6)], [G(0, 3), G(0, -18)]] };
