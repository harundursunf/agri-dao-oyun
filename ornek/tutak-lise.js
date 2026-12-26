// Tutak Anadolu Lisesi ile Mesleki ve Teknik Anadolu Lisesi: aynı yapıyı kullanan iki okul; kampüs, avlu duvarı, giriş kulübesi, ikinci yapı (kodla çizim).
//   LISE_YER | liseVeri(sehir): dunyaKur'dan önce | liseBos(x, z) | liseKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: ön cephe, renk, merdiven, saçak, iki tabela okulların sitelerindeki fotoğraflardan (tutakanadolulisesi.meb.k12.tr 2025-10, tutakmtal.meb.k12.tr 2026-11); taban, çatı, avlu, kampüs duvarı, erişim yolu uydudan (2023-04-19, ±1 m).
// TAHMİN: yan ve arka cephelerin pencereleri, ikinci yapının görevi (adsız) ve kat sayısı, avlu duvarının boyu. Beyaz bilgi levhasının yazısı okunmuyor: boş çizgili.
import { bolumKur, cerceve, dunya, icinde, bir, uz, yuz, yuzler, pano, duvarlar, kirma, izgara, camKapi, parca, cokgen, tekPencere, serit, bayrak, TIP, SOGUK, yerAc, tutakMi, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';

const O = [815, 820], W = cerceve(O, 125), UST = [0, 1, 0], yer = (P) => P.map((q) => W(...q)); // u güneybatıya, v kuzeybatıya (avluya); ön yüz +v
const PEMBE = '#c99e9b', KREM = '#e4d7bf', TASK = '#5d6163', SACAK = '#573a39', DAM = '#9c4d48', KH = 3.17, H = 16;
// yapının dış çizgisi (yerel u, v), önden başlayıp güneybatıdan arkaya dolanır; üçüncü değer o noktadan başlayan kenarın pencere düzeni
const CIZGI = [
  [-30.7, 4], [-24, 4], [-24, 5.2, 'cikma'], [-18.4, 5.2, 'donus'], [-18.4, 1.9, 'dar'], [-12.6, 1.9], [-12.6, 3.2, 'orta'], [12, 3.2], [12, 1.4, 'kule'], [18.9, 1.4, 'ic'], [18.9, 11.7, 'cikma'], [24.4, 11.7], [24.4, 10.2],
  [29.7, 10.2, 'uzun'], [29.7, -20.2], [22.5, -20.2], [22.5, -23.2, 'arka'], [15.8, -23.2, 'iki'], [15.8, -15.2], [12.4, -15.2], [12.4, -16.7, 'orta'], [-12.6, -16.7], [-12.6, -14.5], [-16.3, -14.5, 'iki'], [-16.3, -21.7, 'arka'], [-23.2, -21.7], [-23.2, -18.2], [-30.7, -18.2, 'uzun'],
];
const YAPI2 = [66.8, 13, 88.2, 33.4], KULUBE = [10.2, 32.4, 14, 37.2], PO = 3.6; // PO: girişin orta çizgisi
const TERAS = [PO - 9.1, 3.2, PO + 7.9, 6.5], SAC = [PO - 7, 3.2, PO + 7, 6.9], MER = 4.7, YAN = 1.3, KAT0 = 3, BAS = 0.28;
const TABAN = { ana: yer(CIZGI.map((q) => q.slice(0, 2))), teras: dunya(W, TERAS), yapi2: dunya(W, YAPI2), kulube: dunya(W, KULUBE) };
const KAMPUS = [[-35, -26.4], [-33, 36.2], [95, 36.2], [95, -28.6], [10, -28.2]], AVLU = [[-31.6, -19], [-31.6, 28], [-8, 30], [9, 35.4], [25, 35.4], [34, 30], [57, 30], [57, 6], [46, 2], [33, -3], [33, -19]], KUM = [[61, -5.5], [92.5, -5.5], [92.5, -23.5], [61, -23.5]], YOLB = [[57, 6], [57, 11], [95, 11], [95, -3], [58, -4]];
const DUVAR = [[[9.6, 36.2], [-33, 36.2], [-35, -26.4], [10, -28.2], [95, -28.6]], [[25, 36.2], [66, 36.2]]], KAPI = [15.6, 25]; // kampüsün güneybatı ucu (u > 95) boş tarla: duvarı çizilmez
// kuzeydoğu ve kuzeybatıdan dolanıp kapıya gelen yol; ilk noktası köprü yönünden gelen yolun üstünde
const donus = (u, v, r, a0, a1) => Array.from({ length: 7 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / 6) * Math.PI) / 180; return W(u + r * Math.cos(a), v + r * Math.sin(a)); }); // iki dönemeç: 9 ve 7 m yarıçaplı yay
const YOL = [[862.74, 804.73], W(-38.9, -14), W(-38.6, 15), ...donus(-29.1, 32.6, 9, 180, 90), W(-10, 41.6), ...donus(13.3, 34.6, 7, 90, 0), W(20.3, 27)];
// kavşağın yuvarlatılmış iki köşesi (kuzeydeki geniş; güneydekini kampüs duvarının köşesi daraltır): [orta u, orta v, yarıçap, yön]
const KOSE = [[-48.4, -21.3, 6, 1], [-35.2, -25.1, 2.2, -1]].map(([u, v, r, s]) => Array.from({ length: 9 }, (_, i) => { const a = (i * Math.PI) / 16; return W(u + s * (r + 1.5) * Math.cos(a), v - (r + 1.5) * Math.sin(a)); }));
// kuzey dönemecinin iç tarafı kampüs duvarına kadar genişler: virajı içten alan araba yoldan düşmesin
const VIRAJ = [W(-38, 15), W(-35.8, 26), ...Array.from({ length: 6 }, (_, i) => { const a = (i * Math.PI) / 10; return W(-33 - 2.8 * Math.cos(a), 36.2 + 2.8 * Math.sin(a)); }), W(-23, 39), W(-11, 41.2)];
const RAMPA = [17.8, 22.8, 27.2, 24.5, 20], YOL_YUK = 0.4; // kapıdan avluya inen beton rampa (u0, u1, yolun son noktası, yuvarlak ucunun bittiği v, avludaki v); servis yolu araziden 0,4 m yüksek çizilir (sahne.js YOL_PAY)
const AGAC = [[39, -20], [45, -18], [53, -19], [47, -11], [54, -10.5], [53, -3.5], [44, -3], [46, 4.5]];
export const LISE_YER = [{ x: 812, z: 815, r: 45 }, { x: 770, z: 862, r: 30 }];
const kK = yer(KAMPUS); export const liseBos = (x, z) => x > 700 && x < 880 && z > 740 && z < 930 && icinde(x, z, kK);
export function liseVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!tutakMi(sehir) || sehir.tutakLise) return 0; const n = yerAc(sehir, 'lise', TABAN, { temiz: [kK] }), duz = (P) => yer(P).flat().map(bir); duvarAyikla(sehir, liseBos);
  (sehir.sehirZemin ??= []).push({ p: duz(KAMPUS), t: 'bahce' }, { p: duz(AVLU), t: 'otopark' }, { p: duz(YOLB), t: 'otopark' }, { p: duz(KUM), t: 'toprak' }); (sehir.agacOlculu ??= []).push(duz(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((q, i) => [...W(...q).map(bir), 1, 2.8 + (i % 3) * 0.4]));
  sehir.yollar.push({ s: 'servis', g: 5, k: 0, p: YOL.flat().map((v) => Math.round(v * 100) / 100), ad: '' }); (sehir.yolDolgu ??= []).push(...[...KOSE, VIRAJ].map((P) => ({ s: 'servis', g: 3, p: P.flat().map((v) => Math.round(v * 100) / 100), dolgu: 1 }))); sehir.tutakLise = true; return n;
}

let YUZ = null; // levhaların yerleri: çizimden sonra levhaKur okur
function yapi(B) {
  const y0 = B.Y(...W(PO, 5)) + 0.1, y = (h) => y0 + h, L = duvarlar(B, TABAN.ana, y0, H, KREM, { borusuz: true }), pen = { kat: 5, kh: KH, w: 1.35, h: 1.5, alt: 0.75, stil: 1, sove: '#efe9df' }, bant = (F, a, b, k, koyu) => camKapi(B, F, a, b, y(k * KH + 0.62), y(k * KH + 2.3), { kanat: 0.92, cerceve: koyu ? '#5a4a44' : '#eeede8', o: 0.05 });
  L.forEach((F) => { const g = Math.max(...[0, 0.5, 1].map((s) => { const p = F.P(F.L * s, 0); return B.Y(p[0], p[2]); }));
    pano(B, F, 0, F.L, y(8.78), y(H), PEMBE, 0.012); parca(B, F, 0, F.L, Math.min(y0, g) - 1, Math.max(y(0.6), g + 0.4), TASK, 0.045);
    if (!B.mobil && F.L > 3) parca(B, F, 0, F.L, y(8.74), y(8.82), '#ab8481', 0.03); });
  // pencere düzenleri; 0. sıra bodrumdur: yalnız ön orta bölümde küçük pencere
  const tur = (ad) => L.filter((F, i) => CIZGI[i][2] === ad); // i. kenar i. noktadan başlar
  tur('orta').forEach((F, on) => { izgara(B, F, { ...pen, n: 10, P: 2.4, pay: (F.L - 24) / 2, atla: (s, k) => !k || (k === 1 && (on ? Math.abs(s - F.L / 2) < 1.5 : s > PO + 12.6 - 6 && s < PO + 12.6 + 6)) }); });
  { const F = tur('orta')[0], c = PO + 12.6; for (const s of [1.5, 3.9, 6.3]) tekPencere(B, F, s, y(1.7), 1.4, 0.5, { stil: 1, sove: '#cfc4b0' }); for (const d of [-3.3, 0.9]) camKapi(B, F, c + d, c + d + 2.4, y(KAT0), y(KAT0 + 2.45), { cerceve: '#f1f0ec', kanat: 0.6 }); for (const s of [-5.1, -0.05, 4.9]) tekPencere(B, F, c + s, y(KH + 0.85), 1.3, 1.4, { stil: 1, sove: KREM });
    if (!B.mobil) for (let e = 0; e < 10; e++) { const s = (F.L - 24) / 2 + (e + 0.5) * 2.4; if (Math.abs(s - c) < 6) continue; for (let k = -2; k <= 2; k++) parca(B, F, s + k * 0.3 - 0.015, s + k * 0.3 + 0.015, y(KH + 0.72), y(KH + 2.28), '#2b2d30', 0.1, TIP.METAL); for (const h of [0.9, 1.5, 2.1]) parca(B, F, s - 0.7, s + 0.7, y(KH + h), y(KH + h + 0.03), '#2b2d30', 0.105, TIP.METAL); } }
  { const F = tur('orta')[1], s = F.L / 2; camKapi(B, F, s - 0.9, s + 0.9, y(1.35), y(3.6), { cerceve: '#d9d8d2' }); const p = F.P(s, 0, 0.8); B.kutu(p[0], p[2], 1.6, 0.8, y(3.8), y(3.98), SACAK, { U: F.d, alt: true }); }
  for (const F of tur('ic')) { izgara(B, F, { ...pen, n: 4, P: 2.1, pay: 0.55, atla: (s, k) => !k }); for (let k = 1; k < 5; k++) bant(F, F.L - 0.98, F.L - 0.04, k, k === 1); }
  for (const F of tur('donus')) for (let k = 1; k < 5; k++) bant(F, 0.04, 0.98, k, k === 1);
  for (const F of tur('cikma')) for (let k = 1; k < 5; k++) bant(F, 0.06, F.L - 0.06, k, k === 1); { const F = tur('cikma')[0]; for (const s of [2, 3.6]) tekPencere(B, F, s, y(1.7), 0.5, 0.45, { stil: 1 }); }
  for (const F of tur('arka')) for (let k = 1; k < 5; k++) bant(F, 0.9, F.L - 0.9, k);
  for (const F of tur('uzun')) { const n = Math.round(F.L / 3.35); izgara(B, F, { ...pen, n, P: F.L / n, pay: 0, w: 1.7, atla: (s, k) => !k }); } for (const F of tur('iki')) izgara(B, F, { ...pen, n: 2, P: F.L / 2, pay: 0, atla: (s, k) => !k });
  // merdiven sahanlıklarının dar pencereleri: katların yarı kotunda
  for (const [ad, S, K] of [['dar', [1.2, 2.75, 4.3], [2.1, 5.2, 8.25, 11.2]], ['kule', [0.75, 2.2, 3.65], [2.8, 5.9, 8.95, 11.75, 14.4]]]) for (const F of tur(ad)) for (const h of K) for (const s of S) tekPencere(B, F, s, y(h), 0.55, 1.15, { stil: 1, sove: h > 8.7 ? PEMBE : KREM });
  { const p = L[13], s = 21; camKapi(B, p, s - 1, s + 1, y(1.1), y(3.4), { cerceve: '#d9d8d2' }); const q = p.P(s, 0, 1.6); B.kutu(q[0], q[2], 3.6, 1.6, B.Y(q[0], q[2]) - 0.6, y(1.1), '#a9a59b', { U: p.d }); B.engel.push([...[p.P(s - 3.6, 0, 1.6), p.P(s + 3.6, 0, 1.6)].flatMap((v) => [v[0], v[2]]), 1.6]); parca(B, yuz(...[p.P(s - 3.6, 0, 3.2), p.P(s + 3.6, 0, 3.2)].map((v) => [v[0], v[2]])), 0, 7.2, y(1.05), y(2), '#ece7dc', 0.02); } // güneybatı yan giriş
  // kule: çatıdan taşan merdiven bölümü
  { const r = [12, -9, 18.9, 1.4], P = dunya(W, r); yuzler(P).forEach((F) => parca(B, F, 0, F.L, y(H - 0.3), y(H + 2.1), PEMBE, 0)); kirma(B, W, r, y(H + 2.1), 0.8, 1.5, DAM, SACAK); }
  // çatılar: hepsi aynı eğimde, geniş koyu saçaklı; kol çatıları orta çatıya girer
  [[-24, -14.5, 20, 1.9], [-12.6, -16.7, 12, 3.2], [-30.7, -18.2, -18.4, 4], [-24, -21.7, -16.3, 5.2], [18.9, -20.2, 29.7, 10.2], [18.9, -2, 24.4, 11.7], [15.8, -23.2, 22.5, -8]].forEach((r, i) => kirma(B, W, r, y(H + i * 0.012), 0.9, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.9) * 0.34, DAM, SACAK));
  // teras, taş merdiven, iki yanda eğimli korkuluk duvarı
  const [tu0, , tu1, tv] = TERAS, kot = B.Y(...W(PO, tv + 5.4)), DUS = y(KAT0) - kot, N = 19, RUN = (19 * BAS) / N, uc = tv + N * RUN, q = (u, v, h) => { const w = W(u, v); return [w[0], h, w[1]]; }, Vp = [W.V[0], 0, W.V[1]], Up = [W.U[0], 0, W.U[1]], Un = Up.map((v) => -v), SL = PO - MER, SR = PO + MER;
  cokgen(B, [q(tu0, 3.2, y(KAT0)), q(tu1, 3.2, y(KAT0)), q(tu1, tv, y(KAT0)), q(tu0, tv, y(KAT0))], '#8d8c87', UST, TIP.MERMER);
  for (const [a, b, d] of [[[tu0, tv], [SL - YAN, tv], Vp], [[SR + YAN, tv], [tu1, tv], Vp], [[tu0, 3.2], [tu0, tv], Un], [[tu1, 3.2], [tu1, tv], Up]]) { const F = yuz(...(d === Vp || d === Un ? [W(...a), W(...b)] : [W(...b), W(...a)])); parca(B, F, 0, F.L, kot - 0.8, y(KAT0 + 1.05), '#e9e2d4', 0); cokgen(B, [q(...a, y(KAT0)), q(...b, y(KAT0)), q(...b, y(KAT0 + 1.05)), q(...a, y(KAT0 + 1.05))], '#ddd5c6', d.map((v) => -v)); B.engel.push([...W(...a), ...W(...b), 0.15]); if (d === Vp && a[0] > PO) { parca(B, F, 0.35, 1.25, kot, y(2.05), '#3b3633', 0.04, TIP.METAL); } }
  for (let i = 0; i < N; i++) { const a = tv + i * RUN, h1 = y(KAT0) - (DUS * i) / N, h0 = y(KAT0) - (DUS * (i + 1)) / N; if (i) B.A.cok([q(SL, a - RUN, h1), q(SR, a - RUN, h1), q(SR, a, h1), q(SL, a, h1)], i & 1 ? '#8f9494' : '#878c8d', UST); B.A.cok([q(SL, a, h0), q(SR, a, h0), q(SR, a, h1), q(SL, a, h1)], '#6c7274', Vp); }
  for (const s of [-1, 1]) { const a = PO + s * MER, b = PO + s * (MER + YAN), t0 = y(KAT0 + 1.05), t1 = kot + 0.95, v1 = uc + 0.5; B.A.cok([q(a, tv, t0), q(b, tv, t0), q(b, v1, t1), q(a, v1, t1)], '#7f8b91', UST); B.A.cok([q(a, v1, kot - 0.6), q(b, v1, kot - 0.6), q(b, v1, t1), q(a, v1, t1)], '#e9e2d4', Vp); B.A.cok([q(b, tv, kot - 0.6), q(b, v1, kot - 0.6), q(b, v1, t1), q(b, tv, t0)], '#e9e2d4', s > 0 ? Up : Un); B.A.cok([q(a, tv, kot - 0.6), q(a, v1, kot - 0.6), q(a, v1, t1), q(a, tv, t0)], '#d8d0c1', s > 0 ? Un : Up); B.engel.push([...W((a + b) / 2, tv), ...W((a + b) / 2, v1), YAN / 2]); }
  const f = (x, z) => { const dx = x - O[0], dz = z - O[1], u = dx * W.U[0] + dz * W.U[1], v = dx * W.V[0] + dz * W.V[1]; if (v > 3.2 && v <= tv && u > tu0 && u < tu1) return y(KAT0); return v > tv && v < uc && Math.abs(u - PO) < MER ? y(KAT0) - (DUS * Math.ceil((v - tv) / RUN)) / N : null; }; f.yer = [W(PO - 7, 5), W(PO, 5), W(PO + 6, 5), W(PO, 10), W(PO - 4, 10), W(PO + 4, 10)]; B.yuru.push(f);
  // saçak: altı yuvarlak pembe ayak, düz pembe tabla, kahverengi kenar
  { const [a, , b, v] = SAC, m = W((a + b) / 2, (3.2 + v) / 2); B.kutu(...m, (b - a) / 2, (v - 3.2) / 2, y(5.85), y(6.75), '#b98f89', { U: W.U, alt: true }); B.kutu(...m, (b - a) / 2 + 0.22, (v - 3.2) / 2 + 0.22, y(6.75), y(6.98), '#5f3a32', { U: W.U, alt: true, ustRenk: '#7a7774' }); for (let i = 0; i < 6; i++) { const p = W(a + 0.7 + (i * (b - a - 1.4)) / 5, v - 0.75); B.boru([p[0], y(KAT0), p[1]], [p[0], y(5.85), p[1]], 0.36, '#a9706c', { m: B.mobil ? 6 : 14 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.36]); } B.lamba.push([m[0], y(5.7), m[1]]); }
  // bayrak direği ve beyaz kaideli büst (biçimi sade)
  { const p = W(PO - 9.6, 10.6), k = W(PO - 11.4, 11), yb = B.Y(...k); bayrak(B, p, 9, 1.4, 2.4); B.engel.push([...p, p[0] + 0.01, p[1], 0.75]); B.kutu(...k, 0.75, 0.75, yb - 0.4, yb + 0.2, '#d9d7d0', { U: W.U }); B.kutu(...k, 0.4, 0.4, yb + 0.2, yb + 1.75, '#f1f0ec', { U: W.U }); B.kutu(...k, 0.29, 0.17, yb + 1.75, yb + 2.02, '#8a6d3c', { U: W.U, G: B.M }); B.boru([k[0], yb + 2.02, k[1]], [k[0], yb + 2.14, k[1]], 0.09, '#8a6d3c', { m: 8, G: B.M }); B.boru([k[0], yb + 2.12, k[1]], [k[0], yb + 2.28, k[1]], 0.1, '#8a6d3c', { m: 8, r2: 0.135, G: B.M }); B.boru([k[0], yb + 2.28, k[1]], [k[0], yb + 2.42, k[1]], 0.135, '#8a6d3c', { m: 8, r2: 0.07, uc: true, G: B.M }); B.engel.push([...k, k[0] + 0.01, k[1], 0.75]); }
  YUZ = { sacak: yuz(W(SAC[0], SAC[3]), W(SAC[2], SAC[3])), cikma: tur('cikma')[1], y };
}

function avlu(B) { const M = B.mobil ? B.A : B.M; // telefonda bir çizim az
  for (const P of DUVAR) for (let i = 1; i < P.length; i++) { const a = W(...P[i - 1]), b = W(...P[i]), l = uz(a, b), n = Math.max(1, Math.round(l / (B.mobil ? 9 : 3))), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; B.duvar(a, b, 0.55, 0.28, '#cdc3b2', { ust: '#ddd5c7' });
    for (let k = 0; k < n; k++) { const p = [a[0] + (b[0] - a[0]) * (k / n), a[1] + (b[1] - a[1]) * (k / n)], q = [a[0] + (b[0] - a[0]) * ((k + 1) / n), a[1] + (b[1] - a[1]) * ((k + 1) / n)], yp = B.Y(...p), yq = B.Y(...q); B.kutu(...p, 0.05, 0.05, yp + 0.3, yp + 1.75, '#3f4a47', { U: d, ust: false }); for (const h of B.mobil ? [1.6] : [0.75, 1.2, 1.65]) for (const s of [-1, 1]) B.A.cok([[p[0], yp + h, p[1]], [q[0], yq + h, q[1]], [q[0], yq + h + 0.06, q[1]], [p[0], yp + h + 0.06, p[1]]], '#3f4a47', [-d[1] * s, 0, d[0] * s]); } }
  // kapı: iki taş ayak, açık sürgülü kanat
  for (const u of KAPI) { const p = W(u, 36.2), yb = B.Y(...p); B.kutu(...p, 0.32, 0.32, yb - 0.4, yb + 2.1, '#cdc3b2', { U: W.U, ustRenk: '#ddd5c7' }); B.engel.push([...p, p[0] + 0.01, p[1], 0.35]); }
  { const a = W(KAPI[1] + 0.4, 35.7), b = W(KAPI[1] + 7.4, 35.7), F = yuz(b, a), yb = B.Y(...a), n = B.mobil ? 8 : 24; for (let i = 0; i <= n; i++) { const p = F.P((F.L * i) / n, 0); B.kutu(p[0], p[2], 0.02, 0.02, yb + 0.12, yb + 1.7, '#3f4a47', { U: F.d, ust: false, G: M }); } for (const h of [0.12, 1.65]) { const m = F.P(F.L / 2, 0); B.kutu(m[0], m[2], F.L / 2, 0.03, yb + h, yb + h + 0.08, '#3f4a47', { U: F.d, G: M }); } B.engel.push([...a, ...b, 0.1]); }
  { const P = TABAN.kulube, y0 = Math.max(...P.map((q) => B.Y(...q))) + 0.12, L = duvarlar(B, P, y0, 2.7, KREM, { borusuz: true }); kirma(B, W, KULUBE, y0 + 2.7, 0.55, 1.1, DAM, SACAK); camKapi(B, L[1], 0.6, 1.5, y0, y0 + 2.1); camKapi(B, L[1], 2.1, 4.2, y0 + 0.95, y0 + 2.15, { cerceve: '#eeede8' }); camKapi(B, L[0], 0.8, 3, y0 + 0.95, y0 + 2.15, { cerceve: '#eeede8' }); }
  // yolun bittiği yerden avluya inen rampa: araba 0,4 m'lik kenara çarpmaz
  { const [u0, u1, va, vo, vb] = RAMPA, n = B.mobil ? 2 : 5, S = [va, ...Array.from({ length: n + 1 }, (_, i) => vo + ((vb - vo) * i) / n)], yuk = (v) => 0.012 + (YOL_YUK - 0.022) * Math.min(1, (v - vb) / (vo - vb)), q = (u, v, e) => { const w = W(u, v); return [w[0], B.Y(...w) + e, w[1]]; };
    for (let i = 0; i <= n; i++) { const a = S[i], b = S[i + 1]; B.A.cok([q(u0, a, yuk(a)), q(u1, a, yuk(a)), q(u1, b, yuk(b)), q(u0, b, yuk(b))], '#74767a', UST); for (const [u, s] of [[u0, -1], [u1, 1]]) B.A.cok([q(u, a, -0.1), q(u, b, -0.1), q(u, b, yuk(b)), q(u, a, yuk(a))], '#66686b', [W.U[0] * s, 0, W.U[1] * s]); }
    const f = (x, z) => { const dx = x - O[0], dz = z - O[1], u = dx * W.U[0] + dz * W.U[1], v = dx * W.V[0] + dz * W.V[1]; return u > u0 && u < u1 && v > vb && v < va ? B.Y(x, z) + yuk(v) : null; }; f.yer = [W(18.6, 25), W(22, 25), W(20.3, 26.8), W(20.3, 21)]; B.yuru.push(f); }
  // ikinci yapı: kırma çatılı, adsız
  { const P = TABAN.yapi2, y0 = B.Y(...W(66, 20)) + 0.25, L = duvarlar(B, P, y0, 7.6, KREM); kirma(B, W, YAPI2, y0 + 7.6, 0.8, 3.6, DAM, SACAK); L.forEach((F, i) => { pano(B, F, 0, F.L, y0 + 3.7, y0 + 7.6, PEMBE, 0.012); izgara(B, F, { kat: 2, kh: 3.7, n: 6, P: F.L / 6, pay: 0, w: 1.6, h: 1.4, alt: 1.05, stil: 1, atla: (s, k) => i === 3 && !k && Math.abs(s - F.L / 2) < 1.9 }); }); const F = L[3], s = F.L / 2, m = F.P(s, 0, 0.9); camKapi(B, F, s - 1, s + 1, y0, y0 + 2.4); B.kutu(m[0], m[2], 1.7, 0.9, y0 + 2.7, y0 + 2.9, SACAK, { U: F.d, alt: true }); B.lamba.push([m[0], y0 + 2.6, m[2]]); }
}

const levhalar = ({ sacak, cikma, y }) => [
  { F: sacak, s: [2.5, 5.7], y: [y(6), y(6.62)], o: 0.05, px: [512, 100], ciz: (g, w, h) => { dolgu(g, '#f3f3f0', 0, 0, w, h); dolgu(g, '#c9322f', 0, 0, 10, h); yazi(g, 'TUTAK ANADOLU LİSESİ', w / 2 + 6, h / 2 + 3, 56, '#24324a', { en: w - 40 }); } },
  { F: sacak, s: [7.6, 10.8], y: [y(5.95), y(6.72)], o: 0.05, px: [512, 124], ciz: (g, w, h) => { dolgu(g, '#f5f4f1', 0, 0, w, h); dolgu(g, '#e07a2c', 0, h - 12, w, 12); dolgu(g, '#e07a2c', 0, 0, 12, h); yazi(g, 'TUTAK MESLEKİ VE TEKNİK', w / 2 + 6, 36, 42, '#2b2f38', { en: w - 40 }); yazi(g, 'ANADOLU LİSESİ', w / 2 + 6, 83, 48, '#2b2f38', { en: w - 40 }); } },
  { F: cikma, s: [1.6, 3.6], y: [y(2), y(3)], o: 0.05, px: [256, 128], ciz: (g, w, h) => { dolgu(g, '#f4f5f4', 0, 0, w, h); for (let i = 0; i < 3; i++) dolgu(g, '#9aa4ae', 34 + i * 10, 62 + i * 18, w - 68 - i * 20, 5); dolgu(g, '#6f86a5', 24, 16, 34, 26); dolgu(g, '#b8574f', w - 58, 16, 34, 26); } },
];
export const liseKur = (zemin, { mobil = false } = {}) => { const A = bolumKur('tutak_lise', [['yapi', O, yapi], ['avlu', W(30, 10), avlu]], zemin, mobil); return levhaKur(A, 'tutak_lise', O, zemin, levhalar(YUZ), { mobil, boy: 256 }); };
export const LISE_OLCU = { TABAN, YURU: [[W(20.3, 42), W(20.3, 27.4)], [W(20.3, 27), W(20.3, 19), W(PO, 15), W(PO, 5.2)], [W(20.3, 19), W(60, 18)]] };
