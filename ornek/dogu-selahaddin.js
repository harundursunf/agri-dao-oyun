// Selahaddin Eyyubi Ortaokulu (Doğubayazıt, Büyük Ağrı Mah. Kalus Cd.): dört katlı pembemsi bej okul, kemerli üst pencereler, koyu ayaklı geniş sundurma (kodla çizim).
//   SELAHADDIN_YER | selahaddinVeri(sehir): dunyaKur'dan önce | selahaddinBos(x, z) | selahaddinKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: giriş yakınından çekilmiş fotoğraf (iletisim/kurumlar/foto-dogubayazit/selahaddin.jpg); taban, duvar, avlu uydudan (Bing, Esri, ±3 m).
// TAHMİN: girişin avlu (kuzeybatı) yüzünde oluşu; arka ve yan yüzler; bina boyu (56 × 20 m); merdiven genişlikleri; araba kapısının güneybatı duvarındaki yeri; ağaçlar.
//   Levhadaki amblem yerine boş daire; fotoğraftaki heykel çizilmedi.
import { bolumKur, cerceve, dunya, icinde, duvarlar, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, yuz, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, doguMi, yuvarla, duvarKes } from './okul-ortak.js';

const O = [-6322, -4684], W = cerceve(O, 117.5); // u güneybatıya (bakanın sağı), +v avluya (ön yüz)
const G = cerceve([-6357.2, -4666.1], 33); // güneybatı duvarındaki araba kapısı, +v sokağa
const DUVARR = '#c2aa9d', ALINR = '#c8b09c', PANEL = '#6a5752', SOVE = '#e8eae9', SERIT = '#d6cfc2', DAM = '#8a3b39', ALIN = '#4a292a', AYAK = '#625e61', KIRIS = '#716a6b', TAS = '#8d877e', BETON = '#aaa69c', DEMIR = '#3b4044', KOYU = '#23272d', UST = [0, 1, 0], ALT = [0, -1, 0];
// yükseklikler avludan: F0 zemin döşemesi, SA saçak; sundurma: C0 ayak başı, C1 bej alının altı, C2 üstü
const F0 = 1.2, KH = 3.3, SA = 15, PW = 1.4, PH = 1.7, PALT = 0.9, C0 = 4.6, C1 = 5.4, C2 = 8;
const U0 = -28, U1 = 28, V = 10, RV = 10.8, R0 = -10.5, R1 = 4.5; // gövde ±V; ortadaki çıkıntı R0..R1
const SU0 = -21, SU1 = 6, SV = 15, AYAKLAR = [-19, -12.5, -3, 4], MER = [[-18.4, -13.1], [-11.9, -3.6]];

const G0 = G(3.3, 0), G1 = G(-3.3, 0), KAMPUS = [G0, [-6325.8, -4645.7], [-6278, -4736.5], [-6315.5, -4765.5], [-6369.7, -4674.2], G1];
const TABAN = {
  ana: [[U0, V], [R0, V], [R0, RV], [R1, RV], [R1, V], [U1, V], [U1, -V], [U0, -V]].map(([u, v]) => W(u, v)),
  teras: dunya(W, [SU0, V, SU1, SV - 0.1]),
};
export const SELAHADDIN_YER = [{ x: -6322, z: -4704, r: 75 }];
export const selahaddinBos = (x, z) => x > -6371 && x < -6276 && z > -4767 && z < -4644 && icinde(x, z, KAMPUS);
export function selahaddinVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguSelahaddin) return 0; const n = yerAc(sehir, 'selahaddin', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, selahaddinBos); duvarKes(sehir, selahaddinBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(KAMPUS), t: 'otopark' }, { p: yuvarla(dunya(W, [-62, -12, -34, 4])), t: 'bahce' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  (sehir.mahalleAgac ??= []).push(...[[-64, -9, 0, 9], [-57, -9, 0, 8], [-50, -9, 2, 5], [-43, -9, 0, 8.5], [-60, 0, 1, 5]].map(([u, v, t, h]) => [...W(u, v).map((q) => +q.toFixed(1)), t, h]));
  sehir.doguSelahaddin = true; return n;
}

let LEV = null;
const arac = (B) => { const zt = B.Y(...W(0, 18)), y = (h) => zt + h; return { zt, y, q: (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; } }; };
const rect = (B, r, h0, h1, renk) => duvarlar(B, dunya(W, r), h0, h1 - h0, renk, { borusuz: true }); // yüzler: 0 +v, 1 +u, 2 −v, 3 −u
const sus = (B, [a, b, c, d], h0, h1, renk) => B.kutu(...W((a + c) / 2, (b + d) / 2), (c - a) / 2, (d - b) / 2, h0, h1, renk, { U: W.U, alt: true }); // havadaki kutu (duvarlar yere kadar uzatır)
const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);

// bir düşey pencere şeridi: dört kat pencere, aralarında kahve pano, en üstte kemer
function serit(B, F, s, ilk = 0) {
  const { y } = arac(B), alt = (k) => F0 + PALT + k * KH, tepe = alt(3) + PH, r = PW / 2, m = B.mobil ? 5 : 10, yay = (R) => Array.from({ length: m + 1 }, (_, i) => [s + R * Math.cos((Math.PI * i) / m), y(tepe + R * Math.sin((Math.PI * i) / m))]);
  for (let k = ilk; k < 4; k++) { tekPencere(B, F, s, y(alt(k)), PW, PH, { stil: 1, sove: SOVE, sadeCam: B.mobil }); if (k < 3) pano(B, F, s - 0.75, s + 0.75, y(alt(k) + PH), y(alt(k + 1)), PANEL, 0.02); }
  cokgen(B, yay(r + 0.17).map(([a, h]) => F.P(a, h, 0.03)), SERIT, F.n);
  tekPencere(B, F, s, y(alt(3)), PW, PH, { stil: 1, sove: SOVE, N: yay(r) });
  for (const t of [-1, 1]) pano(B, F, s + t * 0.82 - 0.07, s + t * 0.82 + 0.07, y(ilk ? alt(ilk) - 0.2 : F0 + 0.4), y(tepe), SERIT, 0.028);
}
const kose = (B, F) => { const { y } = arac(B); for (const s of [0.25, F.L - 0.25]) pano(B, F, s - 0.22, s + 0.22, y(F0), y(SA - 0.25), SERIT, 0.02); };
const parmak = (B, F, s0, s1, h0, h1) => { for (let s = s0 + 0.12; s < s1; s += B.mobil ? 0.6 : 0.24) parca(B, F, s, s + 0.035, h0, h1, KOYU, 0.11, TIP.METAL); };

function okul(B) {
  const { y, q } = arac(B), L = duvarlar(B, TABAN.ana, y(F0), SA - F0, DUVARR, { borusuz: true }); // yüz 0..4 ön, 5 güneybatı, 6 arka, 7 kuzeydoğu
  L.forEach((F) => parca(B, F, -0.04, F.L + 0.04, y(-1.4), y(F0), TAS, 0.04, TIP.TAS));
  // arka (TAHMİN) ve yanlar
  for (const [i, n] of [[6, 14], [5, 5], [7, 5]]) { const F = L[i]; kose(B, F); for (let k = 0; k < n; k++) serit(B, F, 2.2 + (k * (F.L - 4.4)) / (n - 1)); }
  // ön yüz: sağ kanat (u R1..U1), orta çıkıntı, sol kanat
  
  const F1 = rect(B, [R0, V - 0.2, R1, RV], y(F0), y(SA + 0.5), DUVARR)[0]; parca(B, F1, -0.04, F1.L + 0.04, y(-1.4), y(F0), TAS, 0.04, TIP.TAS);
  const sol = L[0], orta = F1;
  const yer = (F, u) => { const w = W(u, F === orta ? RV : V); return (w[0] - F.a[0]) * F.d[0] + (w[1] - F.a[1]) * F.d[1]; };
  for (const u of [-23.5, -19.5, -16.2, -12.6]) serit(B, sol, yer(sol, u));
  for (const u of [-8.2, -3.8]) serit(B, orta, yer(orta, u), 2);
  { const s = yer(orta, 1.4), alt = (k) => F0 + PALT + k * KH; for (const k of [2, 3]) tekPencere(B, orta, s, y(alt(k) + 0.1), 1.4, PH, { stil: 1, sove: SOVE }); }
  for (const u of [7, 10.6, 14.2, 17.8, 21.4, 25]) serit(B, L[4], yer(L[4], u));
  kose(B, sol); kose(B, orta); kose(B, L[4]);
  // giriş: parmaklıklı koyu kapı ve iki pencere
  { const F = orta, a = yer(F, -7.4), b = yer(F, -1.4), s0 = Math.min(a, b), s1 = Math.max(a, b); camKapi(B, F, s0, s1, y(F0), y(F0 + 2.9), { cerceve: KOYU, kanat: 1, o: 0.05 }); parmak(B, F, s0, s1, y(F0 + 0.1), y(F0 + 2.85));
    for (const u of [-9.6, 1.6]) { const s = yer(F, u); tekPencere(B, F, s, y(F0 + PALT), PW, PH, { stil: 1, sove: SOVE, sadeCam: B.mobil }); parmak(B, F, s - 0.75, s + 0.75, y(F0 + PALT), y(F0 + PALT + PH)); } }
  // çatı
  kirma(B, W, [U0, -V, U1, V], y(SA + 0.24), 0.9, 3.4, DAM, ALIN, '#5c3c38');
  kirma(B, W, [R0, 1, R1, RV], y(SA + 0.74), 0.9, 3.1, DAM, ALIN, '#5c3c38');
}

// sundurma: koyu ayaklar, gri kiriş, bej alın, altında sahanlık ve merdivenler
function giris(B) {
  const { y, q } = arac(B), zf = y(F0 - 0.03), ince = !B.mobil;
  const on = yuz(W(SU0, SV), W(SU1, SV)); sus(B, [SU0, SV - 0.35, SU1, SV], y(C1), y(C2), ALINR);
  sus(B, [SU0, V, SU0 + 0.35, SV - 0.35], y(C1), y(C2), ALINR); sus(B, [SU1 - 0.35, V, SU1, SV - 0.35], y(C1), y(C2), ALINR);
  cokgen(B, [q(SU0, V, C2 - 0.15), q(SU1, V, C2 - 0.15), q(SU1, SV - 0.2, C2 - 0.15), q(SU0, SV - 0.2, C2 - 0.15)], BETON, UST);
  cokgen(B, [q(SU0, V, C1 + 0.02), q(SU1, V, C1 + 0.02), q(SU1, SV, C1 + 0.02), q(SU0, SV, C1 + 0.02)], '#cdbdab', ALT);
  sus(B, [SU0 + 0.3, SV - 0.9, SU1 - 0.3, SV - 0.2], y(C0), y(C1), KIRIS);
  for (const u of [SU0 + 0.3, SU1 - 0.8]) sus(B, [u, V, u + 0.5, SV - 0.9], y(C0), y(C1), KIRIS);
  for (const u of AYAKLAR) { const p = W(u, SV - 0.55); B.kutu(...p, 0.33, 0.33, y(-0.5), y(C0), AYAK, { U: W.U }); nokta(B, p, 0.4); sus(B, [u - 0.22, V, u + 0.22, SV - 0.9], y(C0 + 0.3), y(C1), '#c4b2a0'); }
  // sahanlık
  sus(B, [SU0, V, SU1, SV - 0.1], y(-1.4), zf, TAS);
  cokgen(B, [q(SU0, V, F0 - 0.03), q(SU1, V, F0 - 0.03), q(SU1, SV - 0.1, F0 - 0.03), q(SU0, SV - 0.1, F0 - 0.03)], '#aba59a', UST, TIP.MERMER); yuruAlan(B, W, [SU0, V, SU1, SV - 0.1], zf);
  const ray = (a, b, ha, hb) => { const p = (w, h) => [w[0], h, w[1]], M = ince ? 5 : 1; B.boru(p(a, ha + 0.95), p(b, hb + 0.95), 0.035, '#c9ced2', { m: 4 }); for (let i = 0; i <= M; i++) { const t = i / M, w = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], h = ha + (hb - ha) * t; B.boru(p(w, h), p(w, h + 0.95), 0.028, '#c9ced2', { m: 4 }); } };
  const kenar = (a, b) => { ray(W(...a), W(...b), zf, zf); B.engel.push([...W(...a), ...W(...b), 0.08]); };
  kenar([SU0 + 0.05, V], [SU0 + 0.05, SV - 0.15]); kenar([SU1 - 0.05, V], [SU1 - 0.05, SV - 0.15]);
  for (const [a, b] of [[SU0, MER[0][0]], [MER[0][1], MER[1][0]], [MER[1][1], SU1]]) kenar([a, SV - 0.15], [b, SV - 0.15]);
  for (const [a, b] of MER) { const dip = B.Y(...W((a + b) / 2, SV + 2.2)), m = merdiven(B, W, { u0: a, u1: b, v0: SV - 0.1, ust: zf, alt: dip, bas: 0.33, h: 0.165, renk: ['#a9a59b', '#9d998f'], alin: '#85817a' });
    for (const u of [a + 0.08, (a + b) / 2, b - 0.08]) { ray(W(u, SV - 0.1), W(u, m.uc), zf, dip + 0.17); B.engel.push([...W(u, SV - 0.1), ...W(u, m.uc), 0.05]); } }
  LEV = { F: on, s: [-12.8 - SU0, -4.6 - SU0], y: [y(5.7), y(7.7)] }; B.lamba.push(q(-4.5, 12.5, 4.5));
}

function avlu(B) {
  tel(B, KAMPUS, { duvar: '#c9bcaa', ust: '#d9d0c0', dh: 1.2, kal: 0.26, h: 1.9, demir: DEMIR, adim: 5.4, ince: false });
  for (const s of [-3.3, 3.3]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.24, 0.24, g - 0.5, g + 2.1, '#c9bcaa', { U: G.U }); B.kutu(...p, 0.31, 0.31, g + 2.1, g + 2.24, '#d9d0c0', { U: G.U, alt: true }); nokta(B, p, 0.26); }
  kanat(B, G(3.45, -0.3), G(6.3, -0.42), { h: 1.75, demir: DEMIR }); kanat(B, G(-3.45, -0.3), G(-6.3, -0.42), { h: 1.75, demir: DEMIR }); rampa(B, G, [-2.8, 2.8, 3, 0.2, -3.7]);
  bayrak(B, W(0.7, 19.9), 7.2, 0.95, 2.4); nokta(B, W(0.7, 19.9), 0.72);
  { const p = W(5.2, 20.6), g = B.Y(...p); B.boru([p[0], g - 0.3, p[1]], [p[0], g + 7.2, p[1]], 0.08, '#d8dbdd', { r2: 0.05, uc: true }); nokta(B, p, 0.15); }
}
const levhalar = () => [{ F: LEV.F, s: LEV.s, y: LEV.y, o: 0.08, px: [1024, 248], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#3f9fc4', 0, 0, w, h); dolgu(g, '#eef1f1', 14, 14, w - 28, h - 28); g.strokeStyle = '#7a8a94'; g.lineWidth = 7; g.beginPath(); g.arc(122, h / 2, 76, 0, 7); g.stroke(); const r = '#1b2530', c = 612, en = w - 270; yazi(g, 'AĞRI - DOĞUBAYAZIT', c, 52, 42, r, { en }); yazi(g, 'SELAHADDİN EYYUBİ', c, 120, 78, r, { en }); yazi(g, 'ORTAOKULU', c, 196, 74, r, { en }); } }];
export const selahaddinKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_selahaddin', [['okul', O, (B) => { okul(B); giris(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_selahaddin', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const SELAHADDIN_OLCU = { TABAN, YURU: [[W(-6, 24), W(-6, 17), W(-6, 12.5)], [W(-15, 19), W(-14.5, 12.5), W(-6, 12.5)]] };
