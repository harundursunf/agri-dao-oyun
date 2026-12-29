// Doğubayazıt Mesleki Eğitim Merkezi (Sanayi Sitesi girişi): beyaz ve koyu gri, yüksek subasman üstünde iki katlı, kırmızı damlı sundurmalı bina ve ağaçlı bahçesi (kodla çizim).
//   MESEM_YER | mesemVeri(sehir): dunyaKur'dan önce | mesemBos(x, z) | mesemKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: binanın güneydoğu bahçesinden çekilmiş fotoğrafı (iletisim/kurumlar/foto-dogubayazit/ucuncu/mesem.jpg); taban uydudan (Bing ve Esri, ±2 m).
// TAHMİN: YERİN KENDİSİ (kanıt orta: adres "Sanayi Sitesi Sosyal Tesis Binası", Bakanlık noktası tutmuyor); arka ve yan yüzler, doğu köşedeki tek katlı ek, bahçe duvarı ve araba kapısı. Büst çizilmez.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, ladin, doguMi, yuvarla, duvarKes, korkuluk } from './okul-ortak.js';

const O = [-6361, -3351], ACI = 325.5, W = cerceve(O, ACI), UST = [0, 1, 0]; // u kuzeydoğuya (fotoğrafta sağa), v güneydoğuya (bahçeye)
const PU = -4.5, FV = 10.8; // sundurmanın ortası ve ön yüz
const G = cerceve(W(PU, 30.3), 322.6); // bahçenin araba kapısı, +v dışarıya
const BEYAZ = '#c3c5c0', GRI = '#4c5056', DAM = '#8b4a44', ALIN = '#3f4247', CIZGI = '#62666b';
const SUB = 1.55, ARA = 4.85, SA = 8.4;
const PL = [[-12.5, FV], [15.7, FV], [15.7, -14.2], [-19.7, -14.2], [-19.7, -3], [-12.5, -3]];
const TERAS = [PU - 2.5, FV, PU + 2.5, 12.7];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, TERAS) };
const KAMPUS = [[-6374.5, -3328.6], [-6363, -3311.5], G(0, 0), [-6331, -3336], [-6339, -3349.3], W(15.7, 8), W(-12.5, 8)];
const EK = [7, 15, 15.6, 26]; // doğu köşedeki tek katlı ek (u0, v0, u1, v1)
const AGAC = [[...W(-0.2, 18), 2, 5.2], [...W(3.8, 14.5), 2, 4.4], [...W(-13.5, 21), 3, 3.6]];
export const MESEM_YER = [{ x: -6357, z: -3345, r: 40 }];
export const mesemBos = (x, z) => x > -6390 && x < -6325 && z > -3372 && z < -3305 && (icinde(x, z, KAMPUS) || icinde(x, z, TABAN.ana));
export function mesemVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguMesem) return 0; const n = yerAc(sehir, 'mesem', TABAN, { sil: [W(0, -8), [-6339, -3342]] }); duvarAyikla(sehir, mesemBos); duvarKes(sehir, mesemBos);
  const cim = (r) => ({ p: yuvarla(dunya(W, r)), t: 'bahce' });
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'otopark' }, cim([-15, 14, PU - 3.6, 24]), cim([PU + 3.6, 12, 6.6, 27])); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => a.map((v) => Math.round(v * 100) / 100)));
  sehir.doguMesem = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(PU, 16)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(SUB), SA - SUB, BEYAZ, { borusuz: true });
  L.forEach((F, i) => {
    const on = i === 0, sp = PU + 12.5, n = Math.floor((F.L - 0.2) / 1.75), pay = (F.L - n * 1.75) / 2;
    // yüksek koyu subasman, parmaklıklı bodrum pencereleri
    parca(B, F, 0, F.L, y(-1), y(SUB), GRI, 0.02); parca(B, F, 0, F.L, y(SUB), y(SUB + 0.56), GRI, 0.008);
    for (let s = 2; s < F.L - 1; s += 3.9) if (!on || Math.abs(s - sp) > 3.2) tekPencere(B, F, s, y(0.45), 1.3, 0.6, { sove: '#8f9296' });
    // üst kat: koyu gri şerit, içinde sık yüksek pencereler; alt kat: beyaz sıvada pencereler
    pano(B, F, 0, F.L, y(ARA), y(SA), CIZGI, 0.014);
    izgara(B, F, { kat: 1, kh: ARA - SUB, n, P: 1.75, pay, w: 1.1, h: 1.8, alt: 1, stil: 1, sove: '#e4e5e2', atla: (s) => on && Math.abs(s - sp) < 2.7 });
    for (let j = 0; j < n; j++) tekPencere(B, F, pay + 1.75 * (j + 0.5), y(ARA + 0.45), 1.3, 2.6, { stil: 1, sove: '#e4e5e2' });
    parca(B, F, -0.05, F.L + 0.05, y(SA - 0.28), y(SA), ALIN, 0.08);
  });

  // ---- sundurma: sahanlık, merdiven, iki ayak, sarı tabela, kırmızı sac dam ----
  const [a, c, b, d] = TERAS, F = L[0], sp = PU + 12.5, dip = B.Y(...W(PU, 15.5));
  camKapi(B, F, sp - 1.5, sp + 1.5, y(SUB), y(SUB + 2.55), { cerceve: '#2c3644', kanat: 0.75, o: 0.06 });
  for (const [p, r] of [[W(a, d), W(a, c)], [W(b, c), W(b, d)]]) { const S = yuz(p, r); parca(B, S, 0, S.L, y(-1), y(SUB), GRI, 0); B.engel.push([...p, ...r, 0.15]); }
  { const S = yuz(W(a, d), W(b, d)); for (const [s0, s1] of [[0, 0.9], [4.1, 5]]) parca(B, S, s0, s1, y(-1), y(SUB), GRI, 0); for (const [u0, u1] of [[a, PU - 1.7], [PU + 1.7, b]]) B.engel.push([...W(u0, d), ...W(u1, d), 0.12]); }
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#a8a398', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  const m = merdiven(B, W, { u0: PU - 1.6, u1: PU + 1.6, v0: d, ust: y(SUB), alt: dip, bas: 0.3, h: 0.165, renk: ['#b9ab98', '#ad9f8d'], alin: '#8d8274' });
  for (const t of [-1, 1]) { const u0 = PU + (t < 0 ? -1.95 : 1.6), u1 = u0 + 0.35; prizma(B, W, [[d - 0.02, dip - 0.6], [m.uc + 0.25, dip - 0.6], [m.uc + 0.25, dip + 0.45], [d - 0.02, y(SUB + 0.6)]], u0, u1, '#6a6e74', { ust: '#9a9da0' }); B.engel.push([...W((u0 + u1) / 2, d), ...W((u0 + u1) / 2, m.uc + 0.25), 0.18]); }
  for (const u of [a + 0.22, b - 0.22]) { B.kutu(...W(u, d - 0.3), 0.22, 0.22, y(SUB), y(SUB + 1.1), '#62666b', { U: W.U, ust: false }); B.kutu(...W(u, d - 0.3), 0.21, 0.21, y(SUB + 1.1), y(5.3), '#d2d4cf', { U: W.U, ust: false }); B.engel.push([...W(u, d - 0.3), ...W(u + 0.01, d - 0.3), 0.24]); }
  const v1 = d + 0.02;
  for (const S of [yuz(W(a, v1), W(b, v1)), yuz(W(a, c), W(a, v1)), yuz(W(b, v1), W(b, c))]) parca(B, S, 0, S.L, y(4.3), y(5.4), '#cdcfca', 0);
  cokgen(B, [q(a, c, 4.3), q(b, c, 4.3), q(b, v1, 4.3), q(a, v1, 4.3)], '#b6b4ad', [0, -1, 0]);
  LEV = { F: yuz(W(a, v1), W(b, v1)), y: [y(4.28), y(5.34)] };
  kirma(B, W, [a, c + 0.35, b, v1 - 0.05], y(5.6), 0.4, 0.75, '#98423a', ALIN);

  // ---- damlar: önde açık kiremit rengi, arkada koyu ----
  kirma(B, W, [-12.5, -3, 15.7, FV], y(SA + 0.24), 0.55, 2.3, DAM, ALIN);
  kirma(B, W, [-19.7, -14.2, 15.7, -3], y(SA + 0.26), 0.55, 2.2, '#823a33', ALIN);
  // doğu köşedeki tek katlı ek
  { const [u0, v0, u1, v1e] = EK, K = [[u0, v1e], [u1, v1e], [u1, v0], [u0, v0]].map(([u, v]) => W(u, v)), g = B.Y(...W(u0, v1e)), E = duvarlar(B, K, g, 3, '#c9c4b6', { borusuz: true });
    E.forEach((S, i) => { parca(B, S, 0, S.L, g - 0.8, g + 0.55, '#77736b', 0.01); for (let j = 0; j < 3; j++) if (i !== 2) tekPencere(B, S, (S.L * (j + 0.5)) / 3, g + 1.1, 1.2, 1.2, {}); });
    cokgen(B, K.map((p) => [p[0], g + 3, p[1]]), '#b9b3a4', UST); }
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#9b968c', ust: '#bdb8ad', dh: 0.6, kal: 0.24, h: 1.6, demir: '#3d4a44', adim: 3, ince: false };
  tel(B, [G(-3.35, 0), KAMPUS[1], KAMPUS[0]], T); tel(B, [G(3.35, 0), KAMPUS[3], KAMPUS[4], W(15.7, 9)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.22, 0.22, g - 0.5, g + 1.9, '#8a857b', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.24]); }
  kanat(B, G(3.45, -0.32), G(6.3, -0.45), { h: 1.6 }); kanat(B, G(-6.3, -0.45), G(-3.45, -0.32), { h: 1.6 });
  // soldaki yeşil parmaklıklı köşe, bayrak direği
  { const R = [[-13.8, 14.6], [-8.8, 14.6], [-8.8, 18.6], [-13.8, 18.6], [-13.8, 14.6]].map(([u, v]) => { const w = W(u, v); return [w[0], B.Y(...w), w[1]]; }); korkuluk(B, R, { h: 0.95, renk: '#2f6048', adim: ince ? 0.7 : 3, bar: [0.2, 0.9] });
    const p = W(-12.4, 16), g = B.Y(...p); bayrak(B, p, 8.6, 1, 2.9); B.kutu(...p, 0.3, 0.3, g - 0.2, g + 0.3, '#d8d8d2', { U: W.U }); }
  { const p = W(-9.8, 14); ladin(B, p, 5.4); B.engel.push([...p, p[0] + 0.01, p[1], 0.4]); }
  // yolun iki yanında banklar ve sağda yeşil çöp kovası
  for (const t of [-1, 1]) { const u = PU + t * 3.2, v = 17.4, G0 = B.Y(...W(u, v)); B.kutu(...W(u, v), 0.25, 0.95, G0 + 0.38, G0 + 0.47, '#5a3a2c', { U: W.U, alt: true }); B.kutu(...W(u + t * 0.28, v), 0.05, 0.95, G0 + 0.55, G0 + 0.92, '#5a3a2c', { U: W.U, alt: true }); for (const k of [-0.85, 0.85]) B.kutu(...W(u, v + k), 0.28, 0.05, G0 - 0.1, G0 + 0.55, '#27503c', { U: W.U }); B.engel.push([...W(u, v - 0.9), ...W(u, v + 0.9), 0.3]); }
  { const p = W(PU + 3.3, 19.4), g = B.Y(...p); B.boru([p[0], g + 0.2, p[1]], [p[0], g + 0.95, p[1]], 0.2, '#2f7a4a', { m: ince ? 8 : 5 }); B.boru([p[0], g - 0.1, p[1]], [p[0], g + 1.25, p[1]], 0.035, '#1f4f9c', { m: 4 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.25]); }
}

const levhalar = () => [
  { F: LEV.F, s: [0.1, LEV.F.L - 0.1], y: LEV.y, o: 0.06, px: [1024, 224], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#e3bd2c', 0, 0, w, h); g.strokeStyle = '#6a3a30'; g.lineWidth = 6; g.beginPath(); g.arc(106, h / 2, 78, 0, 7); g.stroke(); g.beginPath(); g.arc(106, h / 2, 58, 0, 7); g.stroke(); const r = '#17140c'; yazi(g, 'AĞRI - DOĞUBAYAZIT', 214, 62, 60, r, { en: w - 240, hiza: 'left' }); yazi(g, 'MESLEKİ EĞİTİM MERKEZİ', 214, 154, 82, r, { en: w - 234, hiza: 'left' }); } },
];
export const mesemKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_mesem', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_mesem', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const MESEM_OLCU = { TABAN, YURU: [[G(0, 8), G(0, -8), W(PU, 17), W(PU, 11.5)], [W(PU, 17), W(PU, 25), W(-12, 27)]] };
