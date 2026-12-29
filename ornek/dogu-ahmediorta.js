// Ahmedi Hani İlkokulu ve Ortaokulu (Doğubayazıt, Hasankeyf): soluk yeşil-mavi, zemin katı koyu mavi, ortada beşik çatılı yüksek blok, iki yanda üç katlı kanat (kodla çizim).
//   AHMEDIORTA_YER | ahmediortaVeri(sehir): dunyaKur'dan önce | ahmediortaBos(x, z) | ahmediortaKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun avludan cephe ve giriş fotoğrafları (iletisim/kurumlar/foto-dogubayazit/ahmediorta*.jpg); yer ve eksen uydudan (Bing, Esri) ve oyunun taban çokgeninden (±2 m).
//   Ön yüz batı: batıda 35 m'lik beton avlu var; doğuda duvara ~13 m kalıyor, 55 m'lik cephe oradan böyle çekilemez.
// TAHMİN: arka (doğu) ve yan yüzler, doğudaki alçak çıkma, boylar (kat 3,4 m), merdivenin basamak sayısı, bahçe duvarı ve demiri, kapı genişliği (yer: eski duvardaki boşluk), ağaçlar, çatı rengi.
import { bolumKur, cerceve, dunya, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, ladin, doguMi, yuvarla, yolEkle, duvarKes, boyda } from './okul-ortak.js';

const O = [-3227.3, -4608.1], ACI = 105.5, W = cerceve(O, ACI), UST = [0, 1, 0], ALT = [0, -1, 0]; // u güneye (fotoğrafta sağa), v batıya (avluya)
const G = cerceve([-3273.2, -4601], 83.4); // batı duvarındaki araba kapısı, +v sokağa
const SOLUK = '#bac8c8', MAVI = '#5c7888', BEYAZ = '#d6dad6', DAM = '#687064', ALIN = '#4c565c', BODRUM = '#aea794', TAS = '#77746c';
const SUB = 1.35, KH = 3.4, SA = SUB + 3 * KH + 0.1, ORTA = 14; // subasman, kat, kanat ve orta blok saçağı
const KANAT = [[-27.5, -9, -9, 9], [9, -9, 27.5, 9]], BLOK = [-9, -11, 9, 10.5], ARKA = [-2.4, -14.6, 2.4, -11];
const PL = [[-27.5, 9], [-9, 9], [-9, 10.5], [9, 10.5], [9, 9], [27.5, 9], [27.5, -9], [9, -9], [9, -11], [2.4, -11], [2.4, -14.6], [-2.4, -14.6], [-2.4, -11], [-9, -11], [-9, -9], [-27.5, -9]];
const TERAS = [-3.4, 10.45, 3.4, 14], SV = 12.7; // giriş sahanlığı, merdiven ekseni
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, TERAS) };
const KAMPUS = [[-3276.6, -4644.8], [-3275.4, -4619.6], [-3273, -4601], [-3269.6, -4570], [-3225.5, -4554.6], [-3214.2, -4581.8], [-3210.2, -4590], [-3199.6, -4615.4], [-3196, -4629], [-3191.5, -4640], [-3193, -4648.2], [-3218.8, -4648.8], [-3240, -4646.8]];
const AVLU = [[-3272.5, -4641], [-3271, -4618], [-3269.5, -4601], [-3266.5, -4573], [-3226.5, -4559], [-3213, -4589], [-3193.5, -4643], [-3240, -4643.5]];
const YOL = [[-3276.75, -4601], G(0, 0)];
const AGAC = [[-3271, -4639, 2, 4.6], [-3265, -4641, 1, 5], [-3268, -4634, 2, 3.8], [-3194, -4642, 0, 7], [-3201, -4643.5, 0, 6.4]];
export const AHMEDIORTA_YER = [{ x: -3232, z: -4601, r: 62 }];
export const ahmediortaBos = (x, z) => x > -3285 && x < -3180 && z > -4660 && z < -4545 && icinde(x, z, KAMPUS);
export function ahmediortaVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguAhmediorta) return 0; const n = yerAc(sehir, 'ahmediorta', TABAN, { sil: [W(0, 0)], temiz: [KAMPUS] }); duvarAyikla(sehir, ahmediortaBos); duvarKes(sehir, ahmediortaBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.doguAhmediorta = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = Math.max(...PL.map(([u, v]) => B.Y(...W(u, v)))) + 0.05, y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const cam = { stil: 1, sove: '#e8e6e0' };
  const pc = (F, u, v, h, w = 1, hh = 1.6) => tekPencere(B, F, boyda(F, W(u, v)), y(h), w, hh, cam);
  const kusak = (F, ust) => { parca(B, F, 0, F.L, y(-1.2), y(0.55), BODRUM, 0.02); parca(B, F, -0.04, F.L + 0.04, y(-1.2), y(0.18), TAS, 0.05, TIP.TAS); parca(B, F, 0, F.L, y(0.55), y(SUB + KH), MAVI, 0.012); parca(B, F, -0.03, F.L + 0.03, y(SUB + KH), y(SUB + KH + 0.16), BEYAZ, 0.04); parca(B, F, -0.03, F.L + 0.03, y(ust - 0.3), y(ust), BEYAZ, 0.035); };
  const duvar = (P, h) => { const L = duvarlar(B, P, y(SUB), h - SUB, SOLUK, { borusuz: true }); L.forEach((F) => kusak(F, h)); return L; };
  // kanatlar: ön ve arkada dört pencere öbeği (zeminde üçlü, üstte ikili)
  KANAT.forEach((r, t) => {
    const L = duvar(dunya(W, r), SA), [a, , c] = r;
    for (const [F, v] of [[L[0], 9], [L[2], -9]]) for (let i = 0; i < 4; i++) {
      const u = a + ((c - a) * (i + 0.5)) / 4;
      for (const d of [-1.2, 0, 1.2]) pc(F, u + d, v, SUB + 0.95);
      for (const k of [1, 2]) for (const d of [-0.65, 0.65]) pc(F, u + d, v, SUB + k * KH + 0.95);
      for (const d of ince ? [-0.7, 0.7] : [0]) pc(F, u + d, v, 0.55, 0.9, 0.5);
    }
    const E = L[t ? 1 : 3]; for (const v of [-5, 0, 5]) for (const k of [0, 1, 2]) pc(E, t ? 27.5 : -27.5, v, SUB + k * KH + 0.95);
    kirma(B, W, r, y(SA + 0.2), 0.5, 1.7, DAM, ALIN);
    // çatı eteğindeki iki küçük kalkan
    for (const u0 of [a + 5.5, c - 5.5]) for (const s of [1, -1]) { const v = s * 9.45, T = q(u0, v, SA + 1.15), A = q(u0 - 1.6, v, SA + 0.2), C = q(u0 + 1.6, v, SA + 0.2), D = q(u0, s * 6.4, SA + 1.15); cokgen(B, [A, C, T], SOLUK, [W.V[0] * s, 0, W.V[1] * s]); cokgen(B, [A, T, D], DAM, UST, TIP.SAC); cokgen(B, [T, C, D], DAM, UST, TIP.SAC); }
  });
  // ---- orta blok ----
  const L = duvar(dunya(W, BLOK), ORTA), ON = L[0], AR = L[2];
  { const s = boyda(ON, W(0, 10.5)); parca(B, ON, s - 3.1, s + 3.1, y(SUB + KH + 0.16), y(SUB + 3 * KH - 0.1), MAVI, 0.03); }
  for (const u of [-1.95, -0.75, 0.75, 1.95]) for (const k of [1, 2]) pc(ON, u, 10.5, SUB + k * KH + 1.1);
  for (const u of [-1.3, 1.3]) pc(ON, u, 10.5, SUB + 3 * KH + 0.5, 1.6, 1.2);
  for (const t of [-6, 6]) { for (const k of [1, 2]) pc(ON, t, 10.5, SUB + k * KH + 1.3, 2, 0.8); for (const d of [-0.55, 0.55]) pc(ON, t + d, 10.5, SUB + 3 * KH + 0.2); }
  for (const u of [-6, -2.2, 2.2, 6]) for (const k of [0, 1, 2, 3]) if (k || Math.abs(u) > 3) for (const d of [-0.6, 0.6]) pc(AR, u + d, -11, SUB + k * KH + (k === 3 ? 0.4 : 0.95));
  for (const [F, u] of [[L[1], 9], [L[3], -9]]) for (const v of [-4, 3]) pc(F, u, v, SUB + 3 * KH + 0.5, 1, 1.2);
  // kalkanlar, iki yuvarlak pencere, beşik dam
  const TEPE = ORTA + 2.3;
  for (const [v, s] of [[10.5, 1], [-11, -1]]) {
    const n = [W.V[0] * s, 0, W.V[1] * s]; cokgen(B, [q(-9, v, ORTA), q(9, v, ORTA), q(0, v, TEPE)], SOLUK, n);
    for (const u of [-5.2, 5.2]) for (const [r, c, o] of [[0.62, BEYAZ, 0.04], [0.45, '#2b3640', 0.07]]) cokgen(B, Array.from({ length: ince ? 12 : 6 }, (_, i) => { const a = (i / (ince ? 12 : 6)) * 2 * Math.PI; return q(u + r * Math.cos(a), v + s * o, ORTA + 0.25 + r * Math.sin(a) * 1); }), c, n);
  }
  const eg = (TEPE - ORTA) / 9;
  for (const t of [-1, 1]) {
    const e = t * 9.55, he = ORTA - 0.55 * eg + 0.08;
    cokgen(B, [q(e, -11.5, he), q(e, 11, he), q(0, 11, TEPE + 0.08), q(0, -11.5, TEPE + 0.08)], DAM, UST, TIP.SAC);
    for (const v of [11, -11.5]) cokgen(B, [q(e, v, he - 0.25), q(0, v, TEPE - 0.17), q(0, v, TEPE + 0.08), q(e, v, he)], ALIN, [W.V[0] * Math.sign(v), 0, W.V[1] * Math.sign(v)], TIP.METAL);
    cokgen(B, [q(e, -11.5, he - 0.25), q(e, 11, he - 0.25), q(e, 11, he), q(e, -11.5, he)], ALIN, [W.U[0] * t, 0, W.U[1] * t], TIP.METAL);
  }
  for (const u of [-4, 4]) B.kutu(...W(u, 2), 0.35, 0.35, y(ORTA + 0.5), y(TEPE + 0.5), BEYAZ, { U: W.U, ustRenk: ALIN });
  // arkadaki tek katlı çıkma (TAHMİN)
  { const M = duvar(dunya(W, ARKA), SUB + KH); camKapi(B, M[2], 1.4, 3.4, y(0.18), y(2.6), { cerceve: '#2a2f33' }); kirma(B, W, ARKA, y(SUB + KH + 0.2), 0.3, 0.8, DAM, ALIN); }

  // ---- giriş sundurması: sahanlık, iki yandan merdiven, dört ayak, düz saçak ve alçak kalkan ----
  const [a, c, b, d] = TERAS;
  { const F = yuz(W(a, d), W(b, d)); parca(B, F, 0, F.L, y(-1.2), y(SUB + 0.95), MAVI, 0); parca(B, F, -0.05, F.L + 0.05, y(SUB + 0.95), y(SUB + 1.05), BEYAZ, 0.03); B.engel.push([...W(a, d - 0.08), ...W(b, d - 0.08), 0.12]); }
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#b4ada0', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d], y(SUB));
  for (const t of [-1, 1]) {
    for (const [v0, v1] of [[c, SV - 1.15], [SV + 1.15, d]]) { const F = t < 0 ? yuz(W(a, v0), W(a, v1)) : yuz(W(b, v1), W(b, v0)); parca(B, F, 0, F.L, y(-1.2), y(SUB), MAVI, 0); B.engel.push([...F.a, ...F.b, 0.12]); }
    const R = cerceve(W(t * b, SV), ACI + t * -90), dip = B.Y(...W(t * 6.4, SV)), m = merdiven(B, R, { u0: -1.15, u1: 1.15, v0: 0, ust: y(SUB), alt: dip, bas: 0.34, h: 0.17, renk: ['#aaa598', '#a19c90'], alin: '#8c877c' }), son = m.uc + 0.3;
    // yan duvarlar ve korkuluk
    for (const s of [-1, 1]) {
      const u0 = s < 0 ? -1.35 : 1.15; prizma(B, R, [[0, dip - 0.5], [son, dip - 0.5], [son, dip + 0.25], [0, y(SUB + 0.15)]], u0, u0 + 0.2, MAVI, { ust: BEYAZ }); B.engel.push([...R(u0 + 0.1, 0), ...R(u0 + 0.1, son), 0.1]);
      const p = (v, h) => { const w = R(u0 + 0.1, v); return [w[0], h, w[1]]; }, A = p(0, y(SUB + 1.05)), C = p(son, dip + 1.05); B.boru(A, C, 0.04, '#c4c8ca', { m: 4 }); for (const [v, h] of ince ? [[0, y(SUB)], [son / 2, (y(SUB) + dip) / 2], [son, dip]] : [[son, dip]]) B.boru(p(v, h), p(v, h + 1.05), 0.03, '#c4c8ca', { m: 4 });
    }
  }
  for (const u of [-8.8, -3.55, 3.55, 8.8]) { B.kutu(...W(u, 14.05), 0.32, 0.32, y(-1), y(4.45), MAVI, { U: W.U, ust: false }); B.engel.push([...W(u, 14.05), ...W(u + 0.01, 14.05), 0.32]); }
  const V = 14.4; { const F = yuz(W(-9.3, V), W(9.3, V)); parca(B, F, 0, F.L, y(4.4), y(5.6), MAVI, 0); LEV = { F, y: [y(4.45), y(5.7)] }; }
  for (const F of [yuz(W(-9.3, 10.5), W(-9.3, V)), yuz(W(9.3, V), W(9.3, 10.5))]) parca(B, F, 0, F.L, y(4.4), y(5.6), MAVI, 0);
  cokgen(B, [q(-9.3, 10.5, 4.4), q(9.3, 10.5, 4.4), q(9.3, V, 4.4), q(-9.3, V, 4.4)], '#bfc2bd', ALT);
  { const n = [W.V[0], 0, W.V[1]]; cokgen(B, [q(-9.3, V, 5.6), q(9.3, V, 5.6), q(0, V, 6.4)], MAVI, n); for (const t of [-1, 1]) cokgen(B, [q(t * 9.5, 10.5, 5.62), q(t * 9.5, V + 0.15, 5.62), q(0, V + 0.15, 6.48), q(0, 10.5, 6.48)], ALIN, UST, TIP.SAC); }
  // sundurma altı: iki koyu demirli kapı, yanlarda küçük demirli pencereler
  for (const u of [-1.6, 1.6]) { const s = boyda(ON, W(u, 10.5)); camKapi(B, ON, s - 1.05, s + 1.05, y(SUB), y(SUB + 2.5), { cerceve: '#22262a', kanat: 0.6 }); }
  for (const u of [-7.4, -5, 5, 7.4]) pc(ON, u, 10.5, SUB + 1.3, 1.2, 0.7);
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#aaa294', ust: '#bdb6a8', dh: 1, kal: 0.24, h: 1.9, demir: '#3a4246', adim: 3.4, ince: false };
  const K = KAMPUS; tel(B, [G(3.4, 0), ...K.slice(3), K[0], K[1], G(-3.4, 0)], T);
  for (const s of [-3.4, 3.4]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.28, 0.28, g - 0.5, g + 2.2, '#aaa294', { U: G.U }); B.kutu(...p, 0.34, 0.34, g + 2.2, g + 2.32, '#bdb6a8', { U: G.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
  kanat(B, G(3.5, -0.35), G(6.5, -0.5), { h: 1.8, demir: '#3a4246' }); kanat(B, G(-6.5, -0.5), G(-3.5, -0.35), { h: 1.8, demir: '#3a4246' }); rampa(B, G, [-2.75, 2.75, 0.2, -2.75, -7]);
  // iki bayrak direği (bayrak birinde)
  { const p = W(-0.7, 16), r = W(0.9, 16), g = B.Y(...r); bayrak(B, p, 8.2, 0.9, (ACI * Math.PI) / 180); B.boru([r[0], g - 0.3, r[1]], [r[0], g + 8, r[1]], 0.07, '#d8dbdd', { m: ince ? 8 : 5 }); for (const s of [p, r]) B.engel.push([...s, s[0] + 0.01, s[1], 0.4]); }
  if (ince) for (const [u, v] of [[-31, 6], [31, 6], [-31, -6]]) ladin(B, W(u, v), 2.8);
}

const levha = (s0, s1, kenar, ad) => ({ F: LEV.F, s: [s0, s1], y: LEV.y, o: 0.06, px: [512, 192], isiksiz: true, ciz: (g, w, h) => { dolgu(g, kenar, 0, 0, w, h); dolgu(g, '#eceeec', 12, 12, w - 24, h - 24); g.strokeStyle = '#8c3a36'; g.lineWidth = 6; g.beginPath(); g.arc(78, h / 2, 48, 0, 7); g.stroke(); const r = '#17191c'; yazi(g, 'AĞRI - DOĞUBAYAZIT', 318, 42, 28, r, { en: w - 165 }); yazi(g, 'AHMEDİ HANİ', 318, 96, 54, r, { en: w - 160 }); yazi(g, ad, 318, 150, 54, r, { en: w - 160 }); } });
const levhalar = () => [levha(5.6, 9.3, '#3d3470', 'ORTAOKULU'), levha(9.3, 13, '#1f6ea8', 'İLKOKULU')];
export const ahmediortaKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_ahmediorta', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_ahmediorta', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const AHMEDIORTA_OLCU = { TABAN, YURU: [[G(0, -6), W(-7.9, 18), W(-7.9, SV), W(-2.6, SV), W(0, 11.2)], [W(0, 11.2), W(2.6, SV), W(7.9, SV), W(7.9, 18), W(34, 12), W(34, -12)]] };
