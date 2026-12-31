// Cumhuriyet İlkokulu ve Ortaokulu (Patnos, Mihrali Kılıç 1210. Sk.): gri sıvalı, kırmızı sac damlı iki katlı okul; avluya kırmızı saçaklı, ayaklı küçük giriş ve üstünde çift tabela (kodla çizim).
//   CUMHURIYET_YER | cumhuriyetVeri(sehir): dunyaKur'dan önce | cumhuriyetBos(x, z) | cumhuriyetKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan çekilmiş fotoğraflar (iletisim/kurumlar/foto-patnos/cumhuriyet.jpg, -2, -3); yer ve taban uydudan (Esri 2025, Bing) ve oyundaki bina kutusundan (±3 m).
// TAHMİN: güneydoğu ve yan yüzler, pencere sayısı ve aralıkları, merdiven ölçüleri, bahçe duvarının çizgisi, araba kapısının yeri.
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, korkuluk, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [404.4, -167], W = cerceve(O, 126), UST = [0, 1, 0]; // u güneybatıya (avludan bakınca sağa), v kuzeybatıya (avluya)
const G = cerceve([362.1, -187], 109); // sokaktaki araba kapısı, +v batıya (sokağa)
const GRI = '#babdbf', TABANRENK = '#8f8a80', DAM = '#a8504e', KIRMIZI = '#8e2f34', BEYAZ = '#e8eae9', DIREK = '#8d979c';
const SUB = 0.9, KH = 3.2, SA = SUB + 2 * KH + 0.3; // zemin döşemesi, kat, saçak altı
const PL = [[-17.7, 9], [17.7, 9], [17.7, -9], [-17.7, -9]]; // yüz sırası: 0 kuzeybatı (avlu), 1 güneybatı, 2 güneydoğu, 3 kuzeydoğu
const PU = -7, TERAS = [PU - 3.5, 9, PU + 3.5, 12];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)) };
const KAMPUS = [[370.5, -214], [380, -221], [398, -205], [428, -180], [430, -170], [408, -143], [396, -144], [384, -152], [357, -167], [362.1, -187], [365.5, -200]];
const AVLU = [[370.5, -213], [380, -219], [397, -203], [411, -190], [386, -157], [384, -153], [358, -167.5], [362.5, -186.5], [366, -200]];
const YOL = [G(0, 4.6), G(0, -4)];
export const CUMHURIYET_YER = [{ x: 394, z: -181, r: 44 }];
export const cumhuriyetBos = (x, z) => icinde(x, z, KAMPUS);
export function cumhuriyetVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosCumhuriyet) return 0; const n = yerAc(sehir, 'cumhuriyet', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, cumhuriyetBos); duvarKes(sehir, cumhuriyetBos, 3);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter((a) => Math.hypot(a[0] - 364, a[1] + 188) > 7);
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.patnosCumhuriyet = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(PU, 16)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(-1.5), SA + 1.5, GRI, { borusuz: true });
  const pen = { stil: 1, cerceve: BEYAZ, sove: BEYAZ };
  const cam = (F, s, k) => tekPencere(B, F, s, y(SUB + k * KH + 0.95), 1.35, 1.7, pen);
  L.forEach((F, i) => {
    parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(SUB), TABANRENK, 0.05);
    // ön yüzde girişin solu sağır (levha), sağında ikişerli pencereler; girişin üstünde üç pencere
    const S = i === 0 ? [17.4, 19.2, 23.4, 25.2, 29.4, 31.2] : i === 2 ? [3, 4.8, 9.6, 11.4, 17, 18.8, 24.4, 26.2, 31, 32.8] : [4.5, 6.3, 11.7, 13.5];
    for (const s of S) for (let k = 0; k < 2; k++) cam(F, s, k);
  });
  const ON = L[0], PS = PU + 17.7;
  for (const s of [PS - 1.7, PS, PS + 1.7]) cam(ON, s, 1);
  camKapi(B, ON, PS - 1.6, PS + 1.6, y(SUB), y(SUB + 2.7), { cerceve: '#7fa6b8', kanat: 0.8 });
  parca(B, ON, 1.6, 5.4, y(3.1), y(4.3), '#d9d6cc', 0.04); // yazısı okunmayan duvar levhası
  kirma(B, W, [-17.7, -9, 17.7, 9], y(SA), 0.6, 2.7, DAM, '#7c3a38', '#c9c6c0');

  // ---- sahanlık, merdiven, korkuluk ----
  const [a, c, b, d] = TERAS;
  for (const F of [yuz(W(a, c), W(a, d)), yuz(W(b, d), W(b, c))]) { parca(B, F, 0, F.L, y(-1), y(SUB), TABANRENK, 0); B.engel.push([...F.a, ...F.b, 0.15]); }
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  const dip = B.Y(...W(PU, 14)); merdiven(B, W, { u0: a, u1: b, v0: d, ust: y(SUB), alt: dip, bas: 0.34, h: 0.17, renk: ['#9a9791', '#92908a'], alin: '#7b7973' });
  for (const u of [a + 0.1, b - 0.1]) { korkuluk(B, [q(u, c + 0.1, SUB), q(u, d, SUB)], { h: 0.95, renk: BEYAZ, adim: 0.6, engel: false }); korkuluk(B, [q(u, d, SUB), [W(u, d + 1.7)[0], dip, W(u, d + 1.7)[1]]], { h: 0.95, renk: BEYAZ, adim: 0.6, engel: false }); B.engel.push([...W(u, c), ...W(u, d + 1.7), 0.07]); }
  // ince ayaklar ve kırmızı sac saçak
  for (const u of [a + 0.3, PU - 1.4, PU + 1.4, b - 0.3]) { const p = W(u, d - 0.15); B.kutu(...p, 0.07, 0.07, y(SUB), y(SUB + 2.95), DIREK, { U: W.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.09]); }
  { const [x0, x1, v0, v1, h0, h1] = [a - 0.4, b + 0.4, 9, 12.5, SUB + 3.25, SUB + 2.95];
    cokgen(B, [q(x0, v0, h0 + 0.12), q(x1, v0, h0 + 0.12), q(x1, v1, h1 + 0.12), q(x0, v1, h1 + 0.12)], DAM, UST); cokgen(B, [q(x0, v0, h0), q(x1, v0, h0), q(x1, v1, h1), q(x0, v1, h1)], '#6d5a4c', [0, -1, 0]);
    const F = yuz(W(x0, v1), W(x1, v1)); parca(B, F, 0, F.L, y(h1 - 0.2), y(h1 + 0.14), KIRMIZI, 0.02);
    for (const [p, r] of [[[x1, v1], [x1, v0]], [[x0, v0], [x0, v1]]]) { const K = yuz(W(...p), W(...r)); parca(B, K, 0, K.L, y(h1 - 0.1), y(h1 + 0.14), KIRMIZI, 0.02); } }
  // çift tabela saçağın üstünde
  { const F = yuz(W(a - 0.1, 12.45), W(b + 0.1, 12.45)); parca(B, F, 0, F.L, y(SUB + 3.05), y(SUB + 4.35), '#2f8fae', 0.02); LEV = { F, y: [y(SUB + 3.1), y(SUB + 4.3)] }; }
  bayrak(B, W(-13.6, 11), 7, 0.9, Math.atan2(W.U[1], W.U[0]));
}

function avlu(B) {
  const T = { duvar: '#968d7e', ust: '#bab3a3', dh: 1.5, kal: 0.35, h: 1.5, adim: 3.2, ince: false };
  tel(B, [G(3.6, 0), KAMPUS[8]], T);
  tel(B, [KAMPUS[8], KAMPUS[7], KAMPUS[6], KAMPUS[5], KAMPUS[4], KAMPUS[3], KAMPUS[2], KAMPUS[1], KAMPUS[0], KAMPUS[10], G(-3.6, 0)], T);
  for (const s of [-3.6, 3.6]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.28, 0.28, g - 0.5, g + 2, '#a39a8a', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
  kanat(B, G(3.7, -0.32), G(6.3, -0.8)); kanat(B, G(-6.3, -0.8), G(-3.7, -0.32)); rampa(B, G, [-2.7, 2.7, -3.8, -6.75, -11]);
}

const tabela = (ad) => (g, w, h) => { dolgu(g, '#e9f1f3', 0, 0, w, h); g.strokeStyle = '#2f8fae'; g.lineWidth = 14; g.strokeRect(0, 0, w, h); g.lineWidth = 5; g.beginPath(); g.arc(66, h / 2, 44, 0, 7); g.stroke(); const r = '#15262e'; yazi(g, 'AĞRI / PATNOS', 130, 40, 24, r, { hiza: 'left' }); yazi(g, 'CUMHURİYET', 310, 88, 50, r, { en: w - 135 }); yazi(g, ad, 310, 140, 50, r, { en: w - 135 }); };
const levhalar = () => [
  { F: LEV.F, s: [0.12, 3.55], y: LEV.y, o: 0.05, px: [500, 175], isiksiz: true, ciz: tabela('İLKOKULU') },
  { F: LEV.F, s: [3.65, 7.08], y: LEV.y, o: 0.05, px: [500, 175], isiksiz: true, ciz: tabela('ORTAOKULU') },
];
export const cumhuriyetKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_cumhuriyet', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_cumhuriyet', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const CUMHURIYET_OLCU = { TABAN, YURU: [[G(0, -8), W(PU, 17), W(PU, 10)], [G(0, -8), W(-15, 17)], [G(0, -8), W(12, 16)]] };
