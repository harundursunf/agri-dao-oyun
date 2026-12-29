// Kemalpaşa İlkokulu ve Ortaokulu (Doğubayazıt, Koçkıran): kemer pencereli turuncu uzun kanat ile geniş merdivenli, mavi tabelalı giriş yapısı; geniş iç açıda birleşir (kodla çizim).
//   KEMALPASA_YER | kemalpasaVeri(sehir): dunyaKur'dan önce | kemalpasaBos(x, z) | kemalpasaKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun avludan çekilmiş fotoğrafı (iletisim/kurumlar/foto-dogubayazit/kemalpasa.jpg); yer ve taban uydudan (Bing ve Esri, ±2 m): kanat doğudaki beyaz çatılı yapı, giriş yapısı batıdaki gri çatılı yapı.
// TAHMİN: görünmeyen yüzler, giriş yapısının kuzeybatı yarısındaki pencereler, kat boyu, bahçe duvarı ve araba kapısının yeri, çatı ayrıntıları.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, doguMi, yuvarla, yolEkle, duvarKes, kemer, kemerDolu } from './okul-ortak.js';

const O = [-4397, -2179.2], ACI = 234, W = cerceve(O, ACI), UST = [0, 1, 0]; // giriş yapısı: u kuzeybatıya (fotoğrafta sağa), v kuzeydoğuya (avluya)
const B0 = [-4390.1, -2197.8], V = cerceve(B0, 106.8); // kemerli kanat: u güneye (fotoğrafta sağa), v batıya (avluya)
const C = [-4414.5, -2219], G = cerceve(C, 142.4); // kuzeydeki araba kapısı, +v sokağa
const TURUNCU = '#a94c37', MAVI = '#42597a', BEYAZ = '#d9d8d2', TAS = '#8d8a83', CAT = '#8f9a9b', CAT2 = '#b9bcb8', ALIN = '#d4d3cc';
const SUB = 1.2, SA = 7.4; // giriş döşemesi, saçak altı
const ANA = [-1.5, -15.5, 39, 0], KANAT = [0, -16.6, 32.6, 0];
const MU = [2.8, 12.6], SV = 1.7; // merdivenin u aralığı, sahanlık derinliği
const TABAN = { ana: dunya(W, ANA), kanat: dunya(V, KANAT) };
const KUZEY = [[-4421, -2214], [-4408, -2224], [-4404.8, -2223.2], [-4396, -2213.8], [-4390.6, -2199.2]];
const KAMPUS = [W(39.6, -15.5), W(39.6, 0.3), ...KUZEY, B0, V(0, -16.6), V(32.6, -16.6), V(32.6, 0), W(-1.5, -15.5)];
const AVLU = [W(-1.4, -0.1), W(39.4, -0.1), ...KUZEY, V(21, -0.1)];
const YOL = [G(0, 7.4), G(0, -3)], KAPI = dunya(G, [-3.6, -0.5, 3.6, 4.6]); // araba kapısının önündeki sokak duvarı açılır
export const KEMALPASA_YER = [{ x: -4403, z: -2192, r: 36 }];
export const kemalpasaBos = (x, z) => x > -4440 && x < -4368 && z > -2230 && z < -2155 && (icinde(x, z, KAMPUS) || icinde(x, z, KAPI));
export function kemalpasaVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguKemalpasa) return 0; const n = yerAc(sehir, 'kemalpasa', TABAN, { sil: [W(18, -8), V(16, -8)], temiz: [KAMPUS] }); duvarAyikla(sehir, kemalpasaBos); duvarKes(sehir, kemalpasaBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter((a) => !icinde(a[0], a[1], KAMPUS));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.doguKemalpasa = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(8, 6)), y = (h) => zt + h, ince = !B.mobil;
  const pen = { stil: 1, sove: '#e8eae9', cerceve: '#e8eae9' }, iz = { ...pen, kat: 2, kh: 3.3, P: 2.6, w: 1.1, h: 1.6, alt: 1 };
  const etek = (F, ust) => { parca(B, F, 0, F.L, y(-1.2), y(ust), MAVI, 0.02); parca(B, F, -0.04, F.L + 0.04, y(-1.2), y(0.12), TAS, 0.05, TIP.TAS); };

  // ---- kemer pencereli kanat ----
  const K = duvarlar(B, dunya(V, KANAT), y(0.55), SA - 0.55, TURUNCU, { borusuz: true });
  K.forEach((F, i) => {
    etek(F, 0.95);
    if (i) { const n = Math.floor((F.L - 1) / 2.6); izgara(B, F, { ...iz, n, pay: (F.L - n * 2.6) / 2 }); return; }
    for (let j = 0; j < 10; j++) { const s = 1.5 + j * 2.02; for (const [a, h] of [[1.45, 1.65], [4.6, 1.85]]) {
      kemerDolu(B, F, kemer(s - 0.56, s + 0.56, y(a - 0.08), y(a + h - 0.5), 0.58), BEYAZ, 0.03);
      tekPencere(B, F, s, y(a), 0.96, h, { ...pen, N: kemer(s - 0.48, s + 0.48, y(a), y(a + h - 0.5), 0.5) });
    } }
    if (ince) parca(B, F, 0, F.L, y(3.75), y(3.79), '#3a3634', 0.04, TIP.PVC); // cephedeki kablo
  });
  kirma(B, V, KANAT, y(SA + 0.24), 0.8, 2.2, CAT2, ALIN);

  // ---- giriş yapısı ----
  const L = duvarlar(B, dunya(W, ANA), y(0.55), SA - 0.5, TURUNCU, { borusuz: true }), ON = L[0], S = (u) => u - ANA[0];
  L.forEach((F, i) => {
    etek(F, SUB);
    if (i) { const n = Math.floor((F.L - 1) / 2.6); izgara(B, F, { ...iz, n, pay: (F.L - n * 2.6) / 2 }); }
  });
  // köşedeki ikişer dar pencere (kanadın yanında)
  for (const u of [-0.1, 1.7]) for (const [a, h] of [[2.2, 1.5], [4.95, 1.6]]) tekPencere(B, ON, S(u), y(a), 0.8, h, pen);
  // kuzeybatı yarısı
  for (let u = 20; u < 38; u += 2.6) for (const a of [2.2, 4.95]) tekPencere(B, ON, S(u), y(a), 1.1, 1.6, pen);
  // girişin sağındaki büyük mavi söveli pencere
  parca(B, ON, S(14), S(17), y(2), y(4.1), BEYAZ, 0.02); tekPencere(B, ON, S(15.5), y(2.15), 2.6, 1.8, { ...pen, sove: MAVI, cerceve: MAVI, o: 0.05 });
  // iki küçük havalandırma
  for (const u of [3.3, 4.3]) parca(B, ON, S(u), S(u) + 0.35, y(3.5), y(3.95), '#33302e', 0.03, TIP.PVC);
  // kapı girişi: gri duvar, açık kanat, iki parmaklıklı pencere
  parca(B, ON, S(5), S(10.8), y(SUB), y(SUB + 2.65), '#6f7173', 0.02);
  camKapi(B, ON, S(7), S(8.8), y(SUB), y(SUB + 2.55), { cerceve: '#2a2e31', kanat: 0.9, o: 0.04 });
  parca(B, ON, S(7.05), S(7.9), y(SUB), y(SUB + 2.45), '#17191b', 0.06, TIP.PVC);
  for (const [a, b] of [[5.1, 6.8], [9.1, 10.7]]) { parca(B, ON, S(a), S(b), y(2), y(3.75), '#2b2f33', 0.035, TIP.PVC); if (ince) for (let s = a + 0.18; s < b - 0.05; s += 0.2) parca(B, ON, S(s), S(s) + 0.04, y(2), y(3.75), '#83878a', 0.05, TIP.METAL); }
  if (ince) parca(B, ON, S(9.2), S(9.9), y(2.75), y(3.2), BEYAZ, 0.07, TIP.PVC);
  // tabelaların üstündeki eğik sundurma
  prizma(B, W, [[0, y(5.2)], [1.1, y(4.9)], [1.1, y(4.68)], [0, y(4.76)]], 3, 18.6, '#6d6c69', { ust: CAT, alt: true });
  LEV = { F: ON, S, y: [y(3.92), y(4.66)] };

  // ---- sahanlık ve geniş merdiven ----
  const [a, b] = MU, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  cokgen(B, [q(a, 0, SUB), q(b, 0, SUB), q(b, SV, SUB), q(a, SV, SUB)], '#b7b2a6', UST); yuruAlan(B, W, [a, -0.05, b, SV + 0.01], y(SUB));
  for (const [u, t] of [[a, -1], [b, 1]]) { const F = t < 0 ? yuz(W(u, 0), W(u, SV)) : yuz(W(u, SV), W(u, 0)); parca(B, F, 0, F.L, y(-1.2), y(SUB), '#99958a', 0); B.engel.push([...W(u, 0), ...W(u, SV), 0.1]); }
  merdiven(B, W, { u0: a, u1: b, v0: SV, ust: y(SUB), alt: y(0), bas: 0.36, h: 0.17, renk: ['#b7b2a6', '#aba699'], alin: '#8f8b81' });

  // ---- çatı ve girişin üstündeki üçgen alın ----
  kirma(B, W, ANA, y(SA + 0.29), 0.6, 2, CAT, ALIN);
  cokgen(B, [q(3, 0.04, SA), q(18.6, 0.04, SA), q(10.8, 0.04, SA + 1.45)], TURUNCU, [W.V[0], 0, W.V[1]]);
  for (const [u, t] of [[2.6, -1], [19, 1]]) {
    const yuzey = [q(u, 0.45, SA + 0.1), q(10.8, 0.45, SA + 1.65), q(10.8, -7.7, SA + 1.65), q(u, -7.7, SA + 0.1)];
    cokgen(B, yuzey, CAT, [t * W.U[0] * 0.2, 1, t * W.U[1] * 0.2], TIP.SAC); cokgen(B, yuzey, ALIN, [-t * W.U[0] * 0.2, -1, -t * W.U[1] * 0.2], TIP.PVC);
    cokgen(B, [q(u, 0.45, SA - 0.08), q(10.8, 0.45, SA + 1.47), q(10.8, 0.45, SA + 1.65), q(u, 0.45, SA + 0.1)], '#5d5a57', [W.V[0], 0, W.V[1]]);
  }
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#8f897f', ust: '#aaa396', dh: 1, kal: 0.26, h: 1.8, demir: '#2f3336', adim: 3.2, ince: false };
  tel(B, [W(39.4, 0.4), KUZEY[0], G(3.35, 0)], T); tel(B, [G(-3.35, 0), ...KUZEY.slice(1), B0], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2, MAVI, { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.2, -0.5), { h: 1.7, demir: '#2f3336' }); kanat(B, G(-6.2, -0.5), G(-3.45, -0.32), { h: 1.7, demir: '#2f3336' }); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10], 0.36);
  // bayrak direği (merdivenin önünde)
  { const p = W(12.6, 5.6); bayrak(B, p, 8.6, 1.1, 2.4); B.engel.push([...p, p[0] + 0.01, p[1], 0.45]); }
  // basket potası: direk, beyaz levha, çember
  { const u = 5, v = 3.4, p = V(u, v), g = B.Y(...p); B.boru([p[0], g - 0.2, p[1]], [p[0], g + 3.3, p[1]], 0.08, '#d8dbdd', { m: ince ? 8 : 4 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.15]);
    const F = yuz(V(u - 0.75, v + 0.12), V(u + 0.75, v + 0.12)), R = yuz(V(u + 0.75, v + 0.08), V(u - 0.75, v + 0.08)); parca(B, F, 0, F.L, g + 2.85, g + 3.85, '#e4e5e1', 0, TIP.PVC); parca(B, R, 0, R.L, g + 2.85, g + 3.85, '#b9bbb8', 0, TIP.PVC);
    for (const [s0, s1, h0, h1] of [[0.45, 1.05, 3.45, 3.5], [0.45, 1.05, 3.05, 3.1], [0.45, 0.5, 3.1, 3.45], [1, 1.05, 3.1, 3.45]]) parca(B, F, s0, s1, g + h0, g + h1, '#2a2d30', 0.01, TIP.PVC);
    const r = []; for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI * 2, w = V(u + 0.23 * Math.cos(t), v + 0.38 + 0.23 * Math.sin(t)); r.push([w[0], g + 3.02, w[1]]); } for (let i = 1; i < r.length; i++) B.boru(r[i - 1], r[i], 0.02, '#b5482f', { m: 3 }); }
  // kanadın dibindeki iki bank
  for (const u of [2.2, 7.4]) { const p = V(u, 0.75), g = B.Y(...p); for (const [h0, h1] of [[0.42, 0.5], [0.75, 0.95]]) B.kutu(...(h0 < 0.6 ? p : V(u, 0.5)), 0.85, h0 < 0.6 ? 0.22 : 0.04, g + h0, g + h1, '#6b4a32', { U: V.U, alt: true }); for (const s of [-0.7, 0.7]) B.kutu(...V(u + s, 0.62), 0.04, 0.18, g - 0.1, g + 0.75, '#2a2d30', { U: V.U }); B.engel.push([...V(u - 0.8, 0.65), ...V(u + 0.8, 0.65), 0.25]); }
}

// mavi okul tabelası: solda amblem yerine boş daire
const tabela = (ad) => (g, w, h) => {
  dolgu(g, '#2f79b5', 0, 0, w, h); g.strokeStyle = '#e9d9a8'; g.lineWidth = 6; g.beginPath(); g.arc(64, h / 2, 44, 0, 7); g.stroke();
  const r = '#f4f6f4'; yazi(g, 'AĞRI-DOĞUBAYAZIT', 312, 34, 30, r, { en: w - 140 }); yazi(g, 'KEMALPAŞA', 312, 80, 46, r, { en: w - 140 }); yazi(g, ad, 312, 126, 48, r, { en: w - 140 });
};
const levhalar = () => [['İLKOKULU', 4.3], ['ORTAOKULU', 7.95]].map(([ad, u]) => ({ F: LEV.F, s: [LEV.S(u), LEV.S(u) + 3.55], y: LEV.y, o: 0.08, px: [512, 160], isiksiz: true, ciz: tabela(ad) }));
export const kemalpasaKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_kemalpasa', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_kemalpasa', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const KEMALPASA_OLCU = { TABAN, YURU: [[G(0, -8), W(7.8, 9), W(7.8, 0.6)], [W(7.8, 9), V(8, 6)], [W(7.8, 9), W(24, 3)]] };
