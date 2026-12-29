// Halife Yusuf İmam Hatip Ortaokulu (Doğubayazıt, Çiftepınar kuzeydoğusu): somon duvarlı üç kat, turuncu üç açıklıklı giriş, üstünde turkuaz sundurma, geniş merdiven, beton avlu (kodla çizim).
//   HALIFEYUSUF_YER | halifeyusufVeri(sehir): dunyaKur'dan önce | halifeyusufBos(x, z) | halifeyusufKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun avludan çekilmiş cephe fotoğrafı (iletisim/kurumlar/foto-dogubayazit/ucuncu/halifeyusuf.jpg); yer, taban, avlu uydudan (Bing ve Esri, ±2 m).
// TAHMİN: yan ve arka yüzler (ön cephenin düzeniyle çizildi), damdaki yüksek bölümün derinliği, avlu duvarı, araba kapısının yeri, kat ve subasman boyu (fotoğraftan).
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, ladin, doguMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-3798.7, -3062.1], ACI = 116.3, W = cerceve(O, ACI), UST = [0, 1, 0]; // u güneybatıya (fotoğrafta sağa), v kuzeybatıya (avluya)
const G = cerceve(W(-2, 42.9), 128.5); // 254 sokak boyundaki araba kapısı, +v dışarıya
const SOMON = '#b98676', SARI = '#c0a263', TURUNCU = '#ae503c', TURKUAZ = '#3d8c9b', DAM = '#8e493c', ALIN = '#6a3f33', TAS = '#7d786f', KREM = '#d3c6a6', KAPI = '#46302a', DEMIR = '#25282b';
const SUB = 1.7, KH = 3.5, SA = 12.4; // giriş döşemesi, kat, saçak altı
const PL = [[-14.15, 10.3], [-4.7, 10.3], [-4.7, 9.3], [4.7, 9.3], [4.7, 10.3], [14.15, 10.3], [14.15, -10.3], [-14.15, -10.3]];
const TERAS = [-5.9, 9.3, 5.9, 12.8], AYAK = [-5.6, -1.95, 1.75, 5.6];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, TERAS) };
const KAMPUS = [W(-23.5, 38.2), W(12.5, 46), W(16, 8), W(16, -12.5), W(-23.5, -12.5)];
const YOL = [[-3843.3, -3088.5], G(0, -3)];
export const HALIFEYUSUF_YER = [{ x: -3812, z: -3070, r: 45 }];
export const halifeyusufBos = (x, z) => x > -3870 && x < -3760 && z > -3130 && z < -3020 && icinde(x, z, KAMPUS);
export function halifeyusufVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguHalifeyusuf) return 0; const n = yerAc(sehir, 'halifeyusuf', TABAN, { sil: [[-3834, -3081], [-3828, -3090], [-3821, -3098]], temiz: [KAMPUS] }); duvarAyikla(sehir, halifeyusufBos); duvarKes(sehir, halifeyusufBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.doguHalifeyusuf = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 17)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, TABAN.ana, y(SUB), SA - SUB, SOMON, { borusuz: true });
  const pen = { stil: 1, sove: '#e8eae9', cerceve: '#e8eae9' }, iz = { ...pen, kat: 3, kh: KH, P: 1.45, w: 1, h: 1.75, alt: 1 };
  L.forEach((F, i) => {
    parca(B, F, 0, F.L, y(-1), y(SUB), SOMON, 0.02); parca(B, F, -0.04, F.L + 0.04, y(-1), y(0.45), TAS, 0.05, TIP.TAS);
    if (i >= 1 && i <= 3) pano(B, F, 0, F.L, y(SUB), y(SA), SARI, 0.014); // içeri çekik orta bölüm sarı
    if (i === 0) izgara(B, F, { ...iz, n: 5, pay: 2.33, atla: (s, k) => !k && s > 8.2 });
    if (i === 2) izgara(B, F, { ...iz, n: 6, pay: 0.35, atla: (s, k) => !k });
    if (i === 4) izgara(B, F, { ...iz, n: 5, pay: 0.03, atla: (s, k) => !k && s < 1.3 });
    if (i === 5 || i === 7) izgara(B, F, { ...iz, n: 12, pay: 1.6, atla: (s) => Math.abs(s - F.L / 2) < 1.5 });
    if (i === 6) izgara(B, F, { ...iz, n: 18, pay: 1.1 });
  });
  tekPencere(B, L[0], 4.5, y(0.55), 1, 0.6, pen); // bodrum penceresi

  // ---- giriş: kaide, sahanlık, üç açıklıklı turuncu sundurma ----
  const [a, c, b, d] = TERAS, V = d, ON = yuz(W(a, V), W(b, V));
  parca(B, ON, 0, ON.L, y(-1), y(SUB), TURUNCU, 0);
  for (const F of [yuz(W(a, 10.3), W(a, V)), yuz(W(b, V), W(b, 10.3))]) { parca(B, F, 0, F.L, y(-1), y(SUB + 5.25), TURUNCU, 0); B.engel.push([...F.a, ...F.b, 0.15]); }
  for (const F of [yuz(W(a + 0.02, V), W(a + 0.02, 10.3)), yuz(W(b - 0.02, 10.3), W(b - 0.02, V))]) parca(B, F, 0, F.L, y(SUB), y(SUB + 3.75), TURUNCU, 0);
  for (const s of [[a, -5.1], [5.1, b]]) B.engel.push([...W(s[0], V - 0.1), ...W(s[1], V - 0.1), 0.12]);
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, V, SUB), q(a, V, SUB)], '#b7b0a2', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, V + 0.01], y(SUB));
  for (const u of AYAK) { B.kutu(...W(u, V - 0.28), 0.3, 0.26, y(SUB), y(SUB + 3.75), TURUNCU, { U: W.U, ust: false }); B.engel.push([...W(u, V - 0.3), ...W(u + 0.01, V - 0.3), 0.3]); }
  // basamaklı (kademeli) kemer köşeleri
  for (let i = 1; i < AYAK.length; i++) { const s0 = AYAK[i - 1] + 0.3 - a, s1 = AYAK[i] - 0.3 - a;
    for (const [en, h0, h1] of [[0.25, 2.55, 2.95], [0.55, 2.95, 3.35], [0.95, 3.35, 3.75]]) { parca(B, ON, s0, s0 + en, y(SUB + h0), y(SUB + h1), TURUNCU, -0.02); parca(B, ON, s1 - en, s1, y(SUB + h0), y(SUB + h1), TURUNCU, -0.02); } }
  parca(B, ON, 0, ON.L, y(SUB + 3.75), y(SUB + 5.25), TURUNCU, 0); LEV = { F: ON, y: [y(SUB + 3.82), y(SUB + 5.2)] };
  cokgen(B, [q(a, 10.3, SUB + 3.75), q(b, 10.3, SUB + 3.75), q(b, V, SUB + 3.75), q(a, V, SUB + 3.75)], '#a4503f', [0, -1, 0]); cokgen(B, [q(a, c, SUB + 5.25), q(b, c, SUB + 5.25), q(b, V, SUB + 5.25), q(a, V, SUB + 5.25)], '#8a837a', UST);
  // iki koyu kapı ve sağ açıklıkta pencere
  { const F = L[2]; for (const u of [-3.7, -0.1]) { const s = u + 4.7; camKapi(B, F, s - 0.85, s + 0.85, y(SUB), y(SUB + 2.8), { cerceve: KAPI, kanat: 0.85, o: 0.06 }); parca(B, F, s - 0.85, s + 0.85, y(SUB), y(SUB + 1.2), KAPI, 0.08, TIP.PVC); if (ince) parca(B, F, s - 0.04, s + 0.04, y(SUB), y(SUB + 2.8), KAPI, 0.09, TIP.PVC); }
    tekPencere(B, F, 8.1, y(SUB + 1), 1, 1.75, pen); }
  // turkuaz kırma sundurma ve ince direkleri
  { const e = SUB + 7.55, t = SUB + 8.65, on = V + 0.15, ar = 9.3, x0 = a - 0.1, x1 = b + 0.1;
    for (const [u0, h0, u1, h1] of [[x0, e, 0, t], [0, t, x1, e]]) { const P = [q(u0, ar, h0), q(u1, ar, h1), q(u1, on, h1), q(u0, on, h0)]; cokgen(B, P, '#5b8e96', UST, TIP.SAC); cokgen(B, P.map(([x, yy, z]) => [x, yy - 0.04, z]), TURKUAZ, [0, -1, 0], TIP.PVC); B.boru(q(u0, on, h0), q(u1, on, h1), 0.07, '#4a7f8a', { m: 4 }); }
    cokgen(B, [q(x0, on - 0.1, e), q(x1, on - 0.1, e), q(0, on - 0.1, t)], TURKUAZ, [W.V[0], 0, W.V[1]], TIP.PVC);
    B.boru(q(x0, on, e), q(x1, on, e), 0.06, '#d5d8d8', { m: 4 });
    for (const u of [a + 0.2, 0, b - 0.2]) B.boru(q(u, V - 0.15, SUB + 5.25), q(u, V - 0.15, u ? e : e), 0.05, '#d5d8d8', { m: ince ? 6 : 4 }); }
  // merdiven, iki yanında krem yan duvar ve turuncu babalar
  const dip = B.Y(...W(0, 17)), m = merdiven(B, W, { u0: -5.1, u1: 5.1, v0: V, ust: y(SUB), alt: dip, bas: 0.36, h: 0.17, renk: ['#8d8a86', '#85827e'], alin: '#6d6a66' }), son = m.uc + 0.35;
  for (const t of [-1, 1]) { const u0 = t < 0 ? -5.5 : 5.1, u1 = u0 + 0.4, um = (u0 + u1) / 2; prizma(B, W, [[V - 0.02, dip - 0.6], [son, dip - 0.6], [son, dip + 0.75], [V - 0.02, y(SUB + 0.85)]], u0, u1, KREM, { ust: '#e0d6bb' });
    if (ince) for (const [i, k] of [[0, '#8c4438'], [1, '#4f7a56']]) B.boru([...q(um + t * 0.22, V + 0.1, 0)].map((v, j) => j === 1 ? y(SUB + 0.45 - i * 0.22) : v), [...q(um + t * 0.22, son - 0.1, 0)].map((v, j) => j === 1 ? dip + 0.45 - i * 0.22 : v), 0.045, k, { m: 4 });
    B.kutu(...W(um, son + 0.18), 0.24, 0.2, dip - 0.3, dip + 1.05, TURUNCU, { U: W.U }); B.kutu(...W(um, son + 0.18), 0.29, 0.25, dip + 1.05, dip + 1.17, '#8c4438', { U: W.U, alt: true }); B.engel.push([...W(um, V), ...W(um, son + 0.3), 0.22]); }

  // ---- çatı: kırma sac dam ve sağdaki yüksek bölüm ----
  kirma(B, W, [-14.15, -10.3, 14.15, 10.3], y(SA + 0.24), 0.95, 2.4, DAM, ALIN, '#b59a68');
  B.kutu(...W(7.4, 3), 4, 3.6, y(SA), y(SA + 2.2), SOMON, { U: W.U, ust: false });
  kirma(B, W, [3.4, -0.6, 11.4, 6.6], y(SA + 2.44), 0.45, 0.9, DAM, ALIN, '#b59a68');
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: TAS, ust: '#9b958a', dh: 0.8, kal: 0.26, h: 1.8, demir: DEMIR, adim: 3.2, ince: false };
  tel(B, [G(3.35, 0), W(12.5, 46), W(16, 8), W(16, -12.5), W(-23.5, -12.5), W(-23.5, 38.2), G(-3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, TAS, { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.3, -0.45), { h: 1.7, demir: DEMIR }); kanat(B, G(-6.3, -0.45), G(-3.45, -0.32), { h: 1.7, demir: DEMIR }); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10]);
  // cephenin önündeki alçak siyah demir çitler ve küçük çamlar
  for (const t of [-1, 1]) { tel(B, [W(t * 6.6, 14.6), W(t * 14.6, 14.6)], { duvar: '#8d887e', ust: '#a39d92', dh: 0.15, kal: 0.14, h: 1, demir: DEMIR, adim: 1.6, ince: false }); const p = W(t * 10.6, 12.6); ladin(B, p, 2.1); B.engel.push([...p, p[0] + 0.01, p[1], 0.35]); }
  // bayrak direği (solda) ve boş direk (sağda)
  { const p = W(-11.3, 15.6); bayrak(B, p, 8.6, 0.85, Math.atan2(W.U[1], W.U[0]) + 1.3); B.engel.push([...p, p[0] + 0.01, p[1], 0.45]); }
  { const p = W(9.8, 15.4), g = B.Y(...p); B.boru([p[0], g - 0.3, p[1]], [p[0], g + 7.4, p[1]], 0.07, '#b9a25c', { m: ince ? 6 : 4 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.12]); }
}

const levhalar = () => [
  { F: LEV.F, s: [0.8, 11], y: LEV.y, o: 0.06, px: [768, 128], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#2483b4', 0, 0, w, h); g.fillStyle = '#e9edee'; g.beginPath(); g.arc(66, h / 2, 50, 0, 7); g.fill(); g.strokeStyle = '#2483b4'; g.lineWidth = 3; g.beginPath(); g.arc(66, h / 2, 37, 0, 7); g.stroke(); const r = '#f4f6f6'; yazi(g, 'AĞRI-DOĞUBAYAZIT', 300, 38, 30, r, { en: 320 }); yazi(g, 'HALİFE YUSUF İMAM HATİP ORTAOKULU', (w + 130) / 2, 90, 46, r, { en: w - 150 }); } },
];
export const halifeyusufKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_halifeyusuf', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_halifeyusuf', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const HALIFEYUSUF_OLCU = { TABAN, YURU: [[G(0, -8), W(0, 28), W(0, 17.5), W(0, 11), W(-3.7, 10.2)], [W(0, 28), W(-14, 24), W(-19, 0)], [W(0, 28), W(11, 30)]] };
