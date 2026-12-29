// Ağrı Dağı İlkokulu ve Ortaokulu (Doğubayazıt, Hasankeyf Mah.): dört katlı, altı mavi-gri üstü krem, kuzey-güney uzun tek bina; batı avlusunda iki ayrı giriş (kodla çizim).
//   AGRIDAGI_YER | agridagiVeri(sehir): dunyaKur'dan önce | agridagiBos(x, z) | agridagiKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: batı avlusundan iki fotoğraf (iletisim/kurumlar/foto-dogubayazit/ucuncu/agridagi-1.jpg, -2.jpg); yer, taban ve güneydeki girinti oyun haritası ile uydudan (Bing ve Esri, ±2 m).
// TAHMİN: doğu, kuzey ve güney dış yüzler (ön cephenin düzeniyle çizildi), ortaokul sundurmasının ölçüsü, bahçe duvarı, araba kapısının yeri, pota ve bayrak direğinin yeri; kat ve subasman boyu fotoğraftan.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, doguMi, yuvarla, yolEkle, duvarKes, korkuluk } from './okul-ortak.js';

const O = [-3685.5, -4725], W = cerceve(O, 93), UST = [0, 1, 0]; // u güneye (fotoğrafta sağa), v batıya (avluya)
const G = cerceve([-3712, -4756.8], 180); // kuzey duvarındaki araba kapısı, +v dışarıya (toprak sokağa)
const MAVI = '#949fa9', KREM = '#ddd2ca', DAM = '#8c3f37', ALIN = '#6d6560', TAS = '#7d786f', AYAK = '#cfc8ba', CAM = '#e8eae9';
const SUB = 1.3, KH = 3.3, SA = SUB + 4 * KH + 0.1;
const PL = [[-20.1, 11], [17, 11], [17, 4.75], [20.45, 4.75], [20.45, -11.35], [-7.3, -11.35], [-7.3, -9.8], [-20.1, -9.8]];
const T1 = [-13.8, 11, -6.2, 13], T2 = [17, 4.75, 20.9, 7.5];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, T1), teras2: dunya(W, T2) };
const KAMPUS = [[-3721.5, -4756.6], [-3669, -4757.6], [-3669, -4745], [-3674.8, -4701], [-3721.5, -4701]];
const AVLU = [[-3721, -4756], [-3694, -4756.4], [-3694, -4701.5], [-3721, -4701.5]];
const YOL = [[-3712, -4760.4], G(0, -3)];
export const AGRIDAGI_YER = [{ x: -3694, z: -4729, r: 48 }];
export const agridagiBos = (x, z) => x > -3735 && x < -3660 && z > -4765 && z < -4695 && icinde(x, z, KAMPUS);
export function agridagiVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguAgridagi) return 0; const n = yerAc(sehir, 'agridagi', TABAN, { sil: [W(0, 0)], temiz: [KAMPUS] }); duvarAyikla(sehir, agridagiBos); duvarKes(sehir, agridagiBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); sehir.mahalleAgac = (sehir.mahalleAgac ?? []).filter((a) => !agridagiBos(a[0], a[1]));
  yolEkle(sehir, YOL, 5.5, 'toprak', { kose: 2 }); sehir.doguAgridagi = true; return n;
}

let LEV = [];
function yapi(B) {
  const zt = B.Y(...W(-2, 17)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(SUB), SA - SUB, KREM, { borusuz: true });
  const pen = { stil: 1, sove: CAM, cerceve: CAM }, iz = { ...pen, kat: 4, kh: KH, w: 1.2, h: 1.75, alt: 0.9 };
  L.forEach((F, i) => {
    pano(B, F, 0, F.L, y(SUB), y(SUB + 2 * KH), MAVI, 0.012);
    parca(B, F, -0.03, F.L + 0.03, y(-1), y(SUB + 0.06), TAS, 0.05, TIP.TAS);
    if (F.L < 2) return;
    let n, pay, P;
    if (i === 0) { n = 14; P = 2.04; pay = 8; } // ön yüz: kuzey ucu sağır
    else if (i === 1) return; // güney basamağının dar yüzü sağır
    else if (i === 2) { n = 2; P = 1.6; pay = (F.L - n * P) / 2; }
    else { P = 2.5; n = Math.floor((F.L - 0.8) / P); pay = (F.L - n * P) / 2; }
    // ortaokul sundurmasının altı ve ilkokul kapısı: zemin penceresi yok
    izgara(B, F, { ...iz, n, P, pay, atla: (s, k) => (i === 0 && !k && s > 6.4 && s < 13.9) || (i === 2 && !k) });
    for (let j = 0; j < n; j += 1) { const s = pay + P * (j + 0.5); if ((i === 0 && s > 6 && s < 14.2) || i === 2 || (!ince && j % 2)) continue; tekPencere(B, F, s, y(0.45), 0.8, 0.45, pen); }
  });

  // ---- ortaokul sundurması: sahanlık, merdiven, dört ayak, üçgen alınlıklı dam ----
  const [a, c, b, d] = T1, V = 15.7, M = (a + b) / 2;
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#b5aea0', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  for (const F of [yuz(W(a, c), W(a, d)), yuz(W(b, d), W(b, c))]) { parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.12]); }
  for (const [s0, s1] of [[a, M - 2.6], [M + 2.6, b]]) { parca(B, yuz(W(a, d), W(b, d)), s0 - a, s1 - a, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...W(s0, d - 0.1), ...W(s1, d - 0.1), 0.1]); }
  const m = merdiven(B, W, { u0: M - 2.6, u1: M + 2.6, v0: d, ust: y(SUB), alt: B.Y(...W(M, 16)), bas: 0.34, h: 0.165, renk: ['#b9b3a7', '#aea89c'], alin: '#938d82' });
  for (const u of [M - 2.75, M + 2.75]) { B.duvar(W(u, d), W(u, m.uc + 0.3), 0.7, 0.22, TAS, { ust: AYAK }); B.engel.push([...W(u, d), ...W(u, m.uc + 0.3), 0.14]); }
  for (const u of [a + 0.3, b - 0.3]) for (const v of [d - 0.2, V - 0.3]) { B.kutu(...W(u, v), 0.24, 0.24, y(-0.4), y(SUB + 2.8), AYAK, { U: W.U, ust: false }); B.engel.push([...W(u, v), ...W(u + 0.01, v), 0.28]); }
  const k0 = SUB + 2.7, k1 = SUB + 3.6, tepe = SUB + 4.75;
  { const F = yuz(W(a, V), W(b, V)); parca(B, F, 0, F.L, y(k0), y(k1), AYAK, 0); LEV[0] = { F, y: [y(k0 + 0.04), y(k1 - 0.02)] }; }
  for (const F of [yuz(W(a, c), W(a, V)), yuz(W(b, V), W(b, c))]) parca(B, F, 0, F.L, y(k0), y(k1), AYAK, 0);
  cokgen(B, [q(a, c, k0), q(b, c, k0), q(b, V, k0), q(a, V, k0)], '#bdb7aa', [0, -1, 0]);
  cokgen(B, [q(a, V, k1), q(b, V, k1), q(M, V, tepe)], AYAK, [W.V[0], 0, W.V[1]]);
  for (const [u, t] of [[a - 0.35, -1], [b + 0.35, 1]]) {
    cokgen(B, [q(u, c, k1 - 0.06), q(u, V + 0.35, k1 - 0.06), q(M, V + 0.35, tepe + 0.14), q(M, c, tepe + 0.14)], DAM, [W.U[0] * t * 0.3, 0.95, W.U[1] * t * 0.3], TIP.SAC);
    B.boru(q(u, V + 0.36, k1 - 0.06), q(M, V + 0.36, tepe + 0.14), 0.09, '#a8483a', { m: 4 });
  }
  // sundurma altındaki camlı giriş kapısı
  { const F = L[0], s = M + 20.1; camKapi(B, F, s - 1.3, s + 1.3, y(SUB), y(SUB + 2.5), { cerceve: '#2a2e33', kanat: 0.65, o: 0.06 }); }

  // ---- ilkokul girişi (güneybatı köşe): sahanlık, merdiven, taş yanaklar, kırmızı saçak ----
  const [e, f, g, h] = T2;
  cokgen(B, [q(e, f, SUB), q(g, f, SUB), q(g, h, SUB), q(e, h, SUB)], '#b5aea0', UST, TIP.MERMER); yuruAlan(B, W, [e, f - 0.05, g, h + 0.01], y(SUB));
  { const F = yuz(W(g, h), W(g, f)); parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.1]); }
  const m2 = merdiven(B, W, { u0: e + 0.35, u1: g - 0.35, v0: h, ust: y(SUB), alt: B.Y(...W(18.9, 11)), bas: 0.34, h: 0.165, renk: ['#b9b3a7', '#aea89c'], alin: '#938d82' });
  for (const u of [e + 0.18, g - 0.18]) { B.duvar(W(u, h), W(u, m2.uc + 0.3), 1.1, 0.32, TAS, { ust: AYAK }); B.engel.push([...W(u, h), ...W(u, m2.uc + 0.3), 0.18]); }
  camKapi(B, L[2], 0.8, 2.7, y(SUB), y(SUB + 2.5), { cerceve: '#2a2e33', kanat: 0.9, o: 0.06 });
  { const S = 8.4, F = yuz(W(e - 0.1, S), W(g + 0.2, S)); parca(B, F, 0, F.L, y(SUB + 2.65), y(SUB + 3.5), AYAK, 0); LEV[1] = { F, y: [y(SUB + 2.68), y(SUB + 3.47)] };
    for (const K of [yuz(W(e - 0.1, f), W(e - 0.1, S)), yuz(W(g + 0.2, S), W(g + 0.2, f))]) parca(B, K, 0, K.L, y(SUB + 2.65), y(SUB + 3.5), AYAK, 0);
    cokgen(B, [q(e - 0.1, f, SUB + 2.65), q(g + 0.2, f, SUB + 2.65), q(g + 0.2, S, SUB + 2.65), q(e - 0.1, S, SUB + 2.65)], '#bdb7aa', [0, -1, 0]);
    cokgen(B, [q(e - 0.35, f, SUB + 3.95), q(g + 0.45, f, SUB + 3.95), q(g + 0.45, S + 0.3, SUB + 3.48), q(e - 0.35, S + 0.3, SUB + 3.48)], DAM, [W.V[0] * 0.15, 0.99, W.V[1] * 0.15], TIP.SAC);
    B.boru(q(e - 0.35, S + 0.3, SUB + 3.48), q(g + 0.45, S + 0.3, SUB + 3.48), 0.08, '#a8483a', { m: 4 }); }

  // ---- çatı ----
  [[-20.1, -9.8, -7.3, 11], [-7.3, -11.35, 20.45, 4.75], [-7.3, -2, 17, 11]].forEach((r, i) => kirma(B, W, r, y(SA + 0.24 + i * 0.015), 0.7, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.7) * 0.28, DAM, ALIN));
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#968f83', ust: '#bdb6a8', dh: 0.95, kal: 0.26, h: 1.8, demir: '#3a4046', adim: 3.2, ince: false };
  tel(B, [G(3.9, 0), ...[0, 4, 3, 2, 1].map((i) => KAMPUS[i]), G(-3.9, 0)], T);
  for (const s of [-3.9, 3.9]) { const p = G(s, 0), h = B.Y(...p); B.kutu(...p, 0.25, 0.25, h - 0.5, h + 2.1, '#bdb6a8', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(4, -0.32), G(6.8, -0.45), { h: 1.7, demir: '#3a4046' }); kanat(B, G(-6.8, -0.45), G(-4, -0.32), { h: 1.7, demir: '#3a4046' }); rampa(B, G, [-3, 3, -2.8, -5.75, -10], 0.36, '#84796a');
  // kuzey köşede sundurmaya giden taş duvar ve demir korkuluk
  { const a = W(-20, 14.2), b = W(-14.2, 14.2); B.duvar(a, b, 0.8, 0.3, TAS, { ust: AYAK }); B.engel.push([...a, ...b, 0.16]); if (ince) korkuluk(B, [[a[0], B.Y(...a) + 0.8, a[1]], [b[0], B.Y(...b) + 0.8, b[1]]], { h: 0.55, renk: '#6a7076', adim: 1.4, bar: [0.55], engel: false }); }
  // bayrak direği
  { const p = W(-4.6, 15.5), h = B.Y(...p); B.kutu(...p, 0.3, 0.3, h - 0.2, h + 0.25, '#bdb6a8', { U: W.U }); bayrak(B, p, 7.4, 0.8, 1.8); B.engel.push([...p, p[0] + 0.01, p[1], 0.4]); }
  // ilkokul girişinin önündeki beyaz pota
  { const p = W(20.6, 13), h = B.Y(...p); B.boru([p[0], h - 0.1, p[1]], [p[0], h + 3.1, p[1]], 0.07, '#d8dadb', { m: 6 }); B.kutu(...p, 0.9, 0.04, h + 2.6, h + 3.65, '#e6e8e8', { U: W.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.2]); }
  // yeşil kale direkleri
  { const P = [W(-24, 17.5), W(-24, 20.5)]; for (const p of P) { const h = B.Y(...p); B.boru([p[0], h - 0.1, p[1]], [p[0], h + 2.1, p[1]], 0.06, '#2f7a62', { m: 5 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.12]); } B.boru([P[0][0], B.Y(...P[0]) + 2.1, P[0][1]], [P[1][0], B.Y(...P[1]) + 2.1, P[1][1]], 0.05, '#2f7a62', { m: 5 }); }
}

const tabela = (alt, x0) => (g, w, h) => { dolgu(g, '#eef0ee', 0, 0, w, h); g.strokeStyle = '#2f6fb0'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8); g.strokeStyle = '#8a9096'; g.lineWidth = 5; g.beginPath(); g.arc(h / 2, h / 2, h * 0.28, 0, 7); g.stroke(); const r = '#1c2a44'; yazi(g, 'AĞRI - DOĞUBAYAZIT', x0 + (w - x0) / 2, h * 0.28, h * 0.19, r, { en: w - x0 - 30 }); yazi(g, alt, x0 + (w - x0) / 2, h * 0.66, h * 0.33, r, { en: w - x0 - 30 }); };
const levhalar = () => [
  { F: LEV[0].F, s: [0.7, 6.1], y: LEV[0].y, o: 0.06, px: [768, 128], isiksiz: true, ciz: tabela('AĞRI DAĞI ORTAOKULU', 110) },
  { F: LEV[1].F, s: [0.4, 3.9], y: LEV[1].y, o: 0.06, px: [576, 128], isiksiz: true, ciz: tabela('AĞRI DAĞI İLKOKULU', 100) },
];
export const agridagiKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_agridagi', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_agridagi', O, zemin, levhalar(), { mobil, boy: 1024 }); };
export const AGRIDAGI_OLCU = { TABAN, YURU: [[G(0, -8), W(-10, 24), W(-10, 12)], [W(-10, 20), W(-2, 24), W(10, 18), W(18.9, 13), W(18.9, 6)]] };
