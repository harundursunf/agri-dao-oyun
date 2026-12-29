// 14 Nisan İlkokulu ve Ortaokulu ile 18 Mart İmam Hatip Ortaokulu (Doğubayazıt, Doğan Sk. 19; tek yapı): turuncu kiremitli, batıya üç kollu üç katlı bina; doğuda beton avlu, sac sundurmalı giriş (kodla çizim).
//   NISAN14_YER | nisan14Veri(sehir): dunyaKur'dan önce | nisan14Bos(x, z) | nisan14Kur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: girişi gösteren fotoğraf (iletisim/kurumlar/foto-dogubayazit/nisan14.jpg); taban, çatı, avlu uydudan (Bing ve Esri, ±2 m).
// TAHMİN: üst katlar ve bütün öbür yüzler (pencere düzeni, bordo köşe kuşakları), kat sayısı ve yükseklikler, girişin cephedeki yeri (±4 m), bordo duvarın eni,
//   avlu duvarı ile araba kapısının yeri ve biçimi. Levhadaki amblemler yerine boş daire.
import { bolumKur, cerceve, dunya, icinde, duvarlar, izgara, camKapi, parca, pano, cokgen, kirma, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, korkuluk, doguMi, yuvarla, duvarKes, yolEkle } from './okul-ortak.js';

const O = [-3120.5, -3599.8], ACI = 75.35, W = cerceve(O, ACI), N = cerceve(O, ACI + 180); // W: u güneye, v batıya; ön yüz −v (doğu). N: tersi
const G = cerceve([-3089.85, -3591.3], -114.2); // avlu duvarındaki araba kapısı, +v dışarıya (yola)
const BEYAZ = '#cac7bd', BORDO = '#5a242a', TURKUAZ = '#3f8a94', DAM = '#a85033', ALIN = '#6b3326', SAC = '#6c3a38', TAS = '#87847c', CERCEVE = '#e8eae9', CAM = '#3d4a55', DEMIR = '#3b4044', UST = [0, 1, 0], ALT = [0, -1, 0];
// yükseklikler avludan: F0 giriş döşemesi, SA saçak altı
const F0 = 0.66, KH = 3.3, SA = F0 + 3 * KH, P = 2.6, PW = 1.5, PH = 1.6, PALT = 1.3;
const GU = -8, S0 = 31.2 - GU; // giriş ekseni (u ve ön yüzdeki s; s bakanın sağına artar)
const PL = [[31.2, 0], [-31.2, 0], [-31.2, 17.4], [-26.2, 17.4], [-26.2, 25.5], [-27.9, 25.5], [-27.9, 39.1], [-12.7, 39.1], [-12.7, 15.2], [-6.2, 15.2], [-6.2, 38], [3.5, 38], [3.5, 35.1], [8.9, 35.1], [8.9, 13], [16.4, 13], [16.4, 35.8], [26.1, 35.8], [26.1, 32.8], [31.2, 32.8]];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, [-13.9, -3.6, -3.9, 0]) };
const KAPI_N = G(3.3, 0), KAPI_G = G(-3.3, 0);
const KUZEY = [KAPI_N, W(0, -24.8), W(-23, -20.8), W(-30, -19.5), W(-34, -14), W(-34, 34)], GUNEY = [KAPI_G, W(25, -29), W(34, -29), W(34, 34)];
const KAMPUS = [...[...KUZEY].reverse(), ...GUNEY, W(32, 39.5), W(-32, 41)];
const AVLU = [...[...KUZEY.slice(0, 4)].reverse(), ...GUNEY.slice(0, 3), W(34, 0), W(-34, 0)];
const YOL = [G(0, 3.85), G(0, 0), G(0, -2.6)];
export const NISAN14_YER = [{ x: -3125, z: -3596, r: 50 }];
export const nisan14Bos = (x, z) => x > -3185 && x < -3070 && z > -3650 && z < -3555 && icinde(x, z, KAMPUS);
export function nisan14Veri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguNisan14) return 0; const n = yerAc(sehir, 'nisan14', TABAN); duvarAyikla(sehir, nisan14Bos); duvarKes(sehir, nisan14Bos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' });
  yolEkle(sehir, YOL, 5, 'toprak', { kose: 2 }); sehir.doguNisan14 = true; return n;
}

let LEV = null;
const arac = (B) => { const zt = B.Y(...W(GU, -6)), y = (h) => zt + h; return { zt, y, q: (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, ince: !B.mobil }; };

// yuvarlak pencere: söve halkası, cam; bol: çıtalı büyük pencere
function yuvarlak(B, F, s, h, r, bol) {
  const n = B.mobil ? 10 : 18, daire = (rr, o, renk) => cokgen(B, Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return F.P(s + Math.cos(a) * rr, h + Math.sin(a) * rr, o); }), renk, F.n, TIP.PVC);
  daire(r + 0.11, 0.04, bol ? CERCEVE : '#a9a59b'); daire(r, 0.055, bol ? '#7d93a6' : CAM);
  if (bol) { for (const t of [-0.3, 0.3]) { const b = Math.sqrt(r * r - (t * r) ** 2 * 1) - 0.01; parca(B, F, s + t * r - 0.03, s + t * r + 0.03, h - b, h + b, CERCEVE, 0.07, TIP.PVC); parca(B, F, s - b, s + b, h + t * r - 0.03, h + t * r + 0.03, CERCEVE, 0.07, TIP.PVC); } }
}

function okul(B) {
  const { y, ince } = arac(B), L = duvarlar(B, TABAN.ana, y(F0), SA - F0, BEYAZ, { borusuz: true });
  L.forEach((F, i) => {
    parca(B, F, -0.04, F.L + 0.04, y(-1.4), y(F0), TAS, 0.04);
    parca(B, F, 0, F.L, y(F0), y(F0 + 0.56), BEYAZ, 0.015); // duvarın gri taş eteğini örter
    const n = Math.floor((F.L - 0.6) / P), pay = (F.L - n * P) / 2;
    if (n > 0) izgara(B, F, { kat: 3, kh: KH, n, P, pay, w: PW, h: PH, alt: PALT, stil: 1, sove: CERCEVE, atla: i ? undefined : (s, k) => (k < 2 && s > S0 - 9.4 && s < S0 - 3.4) || (k === 0 && s > S0 - 4.5 && s < S0 + 6.6) });
    // bordo köşe kuşakları (TAHMİN)
    if (F.L > 4) for (const [a, b] of [[0, 0.45], [F.L - 0.45, F.L]]) parca(B, F, a, b, y(F0), y(SA), BORDO, 0.025);
  });
  // ön yüz: bordo bölüm ve büyük yuvarlak pencere, turkuaz giriş yanı
  const F = L[0];
  parca(B, F, S0 - 9, S0 - 3.9, y(F0), y(3 * KH - 2.6), BORDO, 0.02);
  yuvarlak(B, F, S0 - 5.65, y(4.4), 0.88, true);
  parca(B, F, S0 + 2.6, S0 + 5.8, y(F0), y(3.35), TURKUAZ, 0.02);
  for (const t of [-2.2, 1.95]) yuvarlak(B, F, S0 + t, y(F0 + 1.35), 0.36);
  // kapı: ahşap rengi doğrama, üstünde koyu camlık
  parca(B, F, S0 - 0.88, S0 + 0.88, y(F0), y(F0 + 2.78), '#a86a32', 0.025, TIP.PVC);
  camKapi(B, F, S0 - 0.78, S0 + 0.78, y(F0 + 0.02), y(F0 + 2.05), { cerceve: '#a86a32', kanat: 0.78, o: 0.05 });
  parca(B, F, S0 - 0.78, S0 + 0.78, y(F0 + 2.14), y(F0 + 2.7), '#2b3036', 0.04, TIP.PVC);
  if (ince) for (const t of [-4.2, 4.4]) { const p = F.P(S0 + t, 0, 0.12); B.kutu(p[0], p[2], 0.08, 0.12, y(4.45), y(4.62), '#26282a', { U: F.d, alt: true }); }
  LEV = { F, s: [S0 - 3.15, S0 + 3.25], y: [y(4.02), y(5.26)] };
  // çatılar
  for (const r of [[-31.2, 0, 9, 15.2], [8, 0, 31.2, 13]]) kirma(B, W, r, y(SA + 0.22), 0.7, 2.7, DAM, ALIN);
  for (const r of [[-27.9, 6, -12.7, 39.1], [-6.2, 6, 8.9, 38], [16.4, 6, 31.2, 35.8]]) kirma(B, W, r, y(SA + 0.2), 0.7, 2.6, DAM, ALIN);
  kirma(B, W, [-31.2, 8, -24, 17.4], y(SA + 0.18), 0.55, 1.7, DAM, ALIN);
}

// sahanlık, basamaklar, dört beyaz ayaklı bordo sac sundurma
function giris(B) {
  const { y, q } = arac(B), zf = y(F0);
  B.kutu(...W(-8.9, -1.05), 4.9, 1.05, y(-0.6), zf, '#aaa69c', { U: W.U }); yuruAlan(B, W, [-13.8, -2.11, -4, 0.05], zf);
  merdiven(B, N, { u0: 4.6, u1: 11.8, v0: 2.1, ust: zf, alt: B.Y(...W(GU, -3.4)), bas: 0.32, h: 0.165, renk: ['#a9a59b', '#9d998f'], alin: '#85817a' });
  for (const u of [-4.55, -6.9, -9.45, -11.75]) { B.kutu(...W(u, -1.85), 0.22, 0.22, zf - 0.05, y(3.45), '#dedbd2', { U: W.U, ust: false }); B.engel.push([...W(u, -1.85), ...W(u + 0.02, -1.85), 0.26]); }
  const a = -14, b = -3.9, v0 = -2.5, h0 = 3.5, h1 = 4.0;
  cokgen(B, [q(a, v0, h0), q(b, v0, h0), q(b, 0.02, h1), q(a, 0.02, h1)], SAC, UST, TIP.SAC);
  cokgen(B, [q(a, v0, h0 - 0.09), q(b, v0, h0 - 0.09), q(b, 0.02, h1 - 0.09), q(a, 0.02, h1 - 0.09)], '#c9c6bd', ALT, TIP.PVC);
  cokgen(B, [q(a, v0, h0 - 0.15), q(b, v0, h0 - 0.15), q(b, v0, h0), q(a, v0, h0)], '#d5d2c9', [-W.V[0], 0, -W.V[1]], TIP.PVC);
  for (const [u, t] of [[a, -1], [b, 1]]) cokgen(B, [q(u, v0, h0 - 0.12), q(u, 0.02, h1 - 0.12), q(u, 0.02, h1), q(u, v0, h0)], SAC, [W.U[0] * t, 0, W.U[1] * t], TIP.METAL);
  if (!B.mobil) for (let u = a + 0.25; u < b; u += 0.4) cokgen(B, [q(u, v0, h0 + 0.025), q(u + 0.09, v0, h0 + 0.025), q(u + 0.09, 0.02, h1 + 0.025), q(u, 0.02, h1 + 0.025)], '#7d4844', UST, TIP.METAL);
  // sağda alçak beyaz duvar, solda siyah korkuluk
  B.kutu(...W(-13.75, -1.05), 0.12, 1.07, y(-0.4), y(F0 + 1.35), BEYAZ, { U: W.U }); B.engel.push([...W(-13.75, -2.1), ...W(-13.75, 0), 0.14]);
  korkuluk(B, [q(-4.08, -2.02, F0), q(-4.08, -0.1, F0)], { h: 0.95, adim: 0.9 });
  B.lamba.push(q(GU, -1.2, 3.1));
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#c9c5ba', ust: '#d9d6cc', dh: 1.0, kal: 0.24, h: 1.75, demir: DEMIR, adim: ince ? 3.4 : 5.4, ince: false };
  tel(B, KUZEY, T); tel(B, GUNEY, T);
  for (const s of [-3.3, 3.3]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.24, 0.24, g - 0.5, g + 2.05, '#c9c5ba', { U: G.U }); B.kutu(...p, 0.31, 0.31, g + 2.05, g + 2.18, '#d9d6cc', { U: G.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.34]); }
  kanat(B, G(3.45, -0.3), G(6.3, -0.42), { h: 1.7, demir: DEMIR }); kanat(B, G(-3.45, -0.3), G(-6.3, -0.42), { h: 1.7, demir: DEMIR });
  rampa(B, G, [-2.8, 2.8, -2.4, -5.1, -9.6], 0.36, '#84796a');
}

const levhalar = () => [{ F: LEV.F, s: LEV.s, y: LEV.y, o: 0.08, px: [1024, 200], isiksiz: true, ciz: (g, w, h) => {
  dolgu(g, '#e8ecee', 0, 0, w, h); dolgu(g, '#1f8fd0', 5, 5, w - 10, h - 10);
  const renk = '#10202e', yaz = (m, x, yy, px, en) => yazi(g, m, x, yy, px, renk, { hiza: 'left', kalin: 800, en });
  for (const x of [72, 552]) { g.fillStyle = '#eef2f3'; g.beginPath(); g.arc(x, h / 2, 56, 0, 7); g.fill(); }
  yaz('AĞRI-DOĞUBAYAZIT', 142, 40, 27, 320); yaz('14 NİSAN', 142, 100, 62, 320); yaz('ORTAOKULU', 142, 160, 46, 320);
  yaz('AĞRI-DOĞUBAYAZIT', 622, 40, 27, 390); yaz('18 MART', 622, 100, 62, 390); yaz('İMAM HATİP ORTAOKULU', 622, 160, 40, 390);
} }];
export const nisan14Kur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_nisan14', [['okul', O, (B) => { okul(B); giris(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_nisan14', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const NISAN14_OLCU = { TABAN, YURU: [[G(0, -3), W(12, -16), W(GU, -9), W(GU, -3), W(GU, -0.7)]] };
