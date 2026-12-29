// Doğubayazıt Mesleki ve Teknik Anadolu Lisesi (bugünkü adı Şehit Polis Fethi Sekin MTAL; Barış Mah. 710 Sk.): sarı yan bloklar, pembe-kahve orta yüz, camlı çıkma, geniş merdiven (kodla çizim).
//   FETHISEKIN_YER | fethisekinVeri(sehir): dunyaKur'dan önce | fethisekinBos(x, z) | fethisekinKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: güney avludan çekilmiş cephe fotoğrafı (iletisim/kurumlar/foto-dogubayazit/fethisekin.jpg); yer ve taban Bing/Esri uydusu ile oyundaki bina tabanından (±2 m); tabeladaki ad fotoğraftan.
// TAHMİN: doğu, batı ve kuzey yüzler (ön cephenin düzeniyle çizildi), çatı bölünüşü, bahçe duvarı, araba kapısının yeri, kulübe, ağaçlar; ölçüler fotoğraf oranından.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, doguMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-6118, -2426], ACI = -2.3, W = cerceve(O, ACI), UST = [0, 1, 0]; // u doğuya (fotoğrafta sağa), v güneye (avluya)
const G = cerceve(W(54, 10), ACI - 90); // doğu duvarındaki araba kapısı, +v sokağa
const SARI = '#d8c9a2', PEMBE = '#a6918c', TAS = '#857564', DAM = '#8c3b33', ALIN = '#573129', AHSAP = '#9c8440', BEYAZ = '#dcded8';
const SUB = 1.65, KH = 3.3, SA = SUB + 4 * KH; // subasman, kat, saçak altı
const PL = [[-33, 0], [-11, 0], [-11, -1.6], [11, -1.6], [11, 0], [33, 0], [33, -32], [14, -32], [14, -24], [-13, -24], [-13, -32.5], [-33, -32.5]];
const TERAS = [-9, -1.6, 9, 1.5], MU = 9;
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, TERAS) };
const KAMPUS = [W(-40, -33.5), W(54, -31.5), W(54, 22), W(-40, 22)];
const AVLU = [W(-39.4, -1), W(53.4, -1), W(53.4, 21.4), W(-39.4, 21.4)];
const YOL = [[-6055.8, -2418.3], G(0, -3)];
const AGAC = [-27, -21, -15, -9].map((v, i) => [...W(50.5, v), 0, 6.5 + (i % 2)]);
export const FETHISEKIN_YER = [{ x: -6111, z: -2432, r: 58 }];
export const fethisekinBos = (x, z) => x > -6165 && x < -6058 && z > -2465 && z < -2398 && icinde(x, z, KAMPUS);
export function fethisekinVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguFethisekin) return 0; const n = yerAc(sehir, 'fethisekin', TABAN, { sil: [W(0, -10)], temiz: [KAMPUS] }); duvarAyikla(sehir, fethisekinBos); duvarKes(sehir, fethisekinBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => a.map((v) => Math.round(v * 100) / 100)));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.doguFethisekin = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 8)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(SUB), SA - SUB, SARI, { borusuz: true });
  const pen = { stil: 1, sove: '#e8eae9' }, iz = { ...pen, kat: 4, kh: KH, P: 2.3, w: 1.2, h: 1.8, alt: 0.85 };
  L.forEach((F, i) => {
    parca(B, F, 0, F.L, y(SUB), y(SUB + 0.56), SARI, 0.008); parca(B, F, -0.04, F.L + 0.04, y(-1), y(SUB), TAS, 0.04, TIP.TAS);
    if (i === 1 || i === 3) return; // girintinin yanakları
    // doğu ucunda alt iki kat pembe-kahve
    if (i === 4) pano(B, F, 13, F.L, y(SUB + 0.56), y(SUB + 2 * KH), PEMBE, 0.014);
    if (i === 2) pano(B, F, 0, F.L, y(SUB + 0.56), y(SUB + KH), PEMBE, 0.014);
    const n = Math.floor((F.L - 0.8) / 2.3), pay = (F.L - n * 2.3) / 2;
    izgara(B, F, { ...iz, n, pay, atla: (s, k) => i === 2 && (k > 0 || [-5, 0, 5].some((u) => Math.abs(s - 11 - u) < 1.8)) });
  });

  // ---- girinti üstündeki pembe orta yüz (zemin katta dört ayak) ----
  { const F = yuz(W(-11, 0), W(11, 0)); parca(B, F, 0, F.L, y(SUB + KH - 0.35), y(SA), PEMBE, 0);
    cokgen(B, [q(-11, -1.6, SUB + KH - 0.35), q(11, -1.6, SUB + KH - 0.35), q(11, 0, SUB + KH - 0.35), q(-11, 0, SUB + KH - 0.35)], '#c9c5bb', [0, -1, 0]);
    for (const k of [1, 2]) for (let j = 0; j < 7; j++) tekPencere(B, F, 1.7 + j * 3.1, y(SUB + k * KH + 0.9), 1.2, 1.8, pen);
    LEV = { F, y: [y(SUB + KH - 0.4), y(SUB + KH + 0.85)] }; }
  for (const u of [-7.5, -2.5, 2.5, 7.5]) { B.kutu(...W(u, -0.3), 0.36, 0.3, y(SUB), y(SUB + KH - 0.35), SARI, { U: W.U, ust: false }); B.kutu(...W(u, -0.3), 0.55, 0.38, y(SUB), y(SUB + 1.15), TAS, { U: W.U, tip: TIP.TAS }); B.engel.push([...W(u, -0.3), ...W(u + 0.01, -0.3), 0.45]); }
  // zemin katta üç kapı
  for (const u of [-5, 0, 5]) { const F = L[2], s = u + 11; camKapi(B, F, s - 0.85, s + 0.85, y(SUB), y(SUB + 2.5), { kanat: 0.85 }); }

  // ---- en üst katta camlı çıkma ve altındaki payandalar ----
  { const a = -11, b = 11, d = 1.3, h0 = SUB + 3 * KH - 0.1, F = yuz(W(a, d), W(b, d));
    parca(B, F, 0, F.L, y(h0), y(h0 + 1.1), PEMBE, 0); parca(B, F, 0, F.L, y(h0 + 1.1), y(SA), BEYAZ, 0);
    for (let j = 0; j < 16; j++) tekPencere(B, F, 0.69 + j * 1.375, y(h0 + 1.3), 1.2, 1.8, { ...pen, sadeCam: true });
    for (const K of [yuz(W(a, 0), W(a, d)), yuz(W(b, d), W(b, 0))]) parca(B, K, 0, K.L, y(h0), y(SA), PEMBE, 0);
    cokgen(B, [q(a, 0, h0), q(b, 0, h0), q(b, d, h0), q(a, d, h0)], '#b9b0a6', [0, -1, 0]);
    for (const u of [-10, -6, -2, 2, 6, 10]) { B.boru(q(u, 0.05, h0 - 1.15), q(u, d - 0.1, h0 - 0.05), 0.08, AHSAP, { m: ince ? 5 : 3 }); if (ince) B.boru(q(u, 0, h0 - 0.12), q(u, d - 0.1, h0 - 0.12), 0.08, AHSAP, { m: 4 }); } }

  // ---- sahanlık, geniş merdiven, yanlarda taş kaplı duvar ve sarı korkuluk ----
  const [a, c, b, d] = TERAS, ON = yuz(W(a, d), W(b, d)), dip = B.Y(...W(0, 5.5));
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#b3ada0', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  parca(B, ON, 0, ON.L, y(-1), y(SUB - 0.02), '#a49e90', -0.02);
  const m = merdiven(B, W, { u0: -MU, u1: MU, v0: d, ust: y(SUB), alt: dip, bas: 0.36, h: 0.165, renk: ['#b7b1a3', '#aca698'], alin: '#99937f' }), son = m.uc + 0.25;
  for (const t of [-1, 1]) {
    const u0 = t < 0 ? -MU - 0.5 : MU, u1 = u0 + 0.5, um = (u0 + u1) / 2;
    prizma(B, W, [[c, dip - 0.6], [son, dip - 0.6], [son, dip + 0.35], [d, y(SUB + 0.2)], [c, y(SUB + 0.2)]], u0, u1, TAS, { ust: '#b9b3a4' });
    B.engel.push([...W(um, 0), ...W(um, son), 0.25]);
    const R = [q(um, 0.1, SUB + 1.15), q(um, d, SUB + 1.15), [W(um, son)[0], dip + 1.3, W(um, son)[1]]];
    for (let i = 1; i < R.length; i++) B.boru(R[i - 1], R[i], 0.05, AHSAP, { m: 4 });
    for (let j = 0; j <= (ince ? 8 : 3); j++) { const f = j / (ince ? 8 : 3), v = 0.1 + (son - 0.1) * f, ust = v < d ? y(SUB + 1.15) : y(SUB + 1.15) + (dip + 1.3 - y(SUB + 1.15)) * (v - d) / (son - d); B.boru([W(um, v)[0], ust - 1, W(um, v)[1]], [W(um, v)[0], ust, W(um, v)[1]], 0.025, AHSAP, { m: 3 }); }
  }

  // ---- çatı ----
  [[-33, -32.5, -13, 0], [14, -32, 33, 0], [-13, -24, 14, 0]].forEach((r, i) => kirma(B, W, r, y(SA + 0.24 + i * 0.015), 0.75, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.75) * 0.28, DAM, ALIN));
  kirma(B, W, [-8, -6, 8, 1.3], y(SA + 0.3), 0.6, 2.4, DAM, ALIN);
}

function avlu(B) {
  const T = { duvar: '#8b8378', ust: '#b9b3a4', dh: 0.8, kal: 0.24, h: 1.7, demir: '#33373a', adim: 3.4, ince: false };
  tel(B, [G(-3.35, 0), W(54, 22), W(-40, 22), W(-40, -33.5), W(54, -31.5), G(3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2, TAS, { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.3, -0.45), { h: 1.7, demir: '#33373a' }); kanat(B, G(-6.3, -0.45), G(-3.45, -0.32), { h: 1.7, demir: '#33373a' }); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10]);
  // güneydoğu köşedeki kulübe
  { const p = W(50, 17.5), g = B.Y(...p); B.kutu(...p, 1.3, 1.3, g - 0.3, g + 2.5, '#b9b3a4', { U: W.U }); B.kutu(...p, 1.55, 1.55, g + 2.5, g + 2.7, DAM, { U: W.U, alt: true }); tekPencere(B, yuz(W(51.3, 16.2), W(48.7, 16.2)), 1.3, g + 1, 1.2, 1, { stil: 1, sove: '#e8eae9' }); B.engel.push([...p, p[0] + 0.01, p[1], 1.6]); }
  // bayrak direği ve yanındaki boş direk
  { const p = W(-10.6, 6.2), g = B.Y(...p); bayrak(B, p, 8.2, 0.9, 1.9); B.engel.push([...p, p[0] + 0.01, p[1], 0.2]); const r = W(-13.2, 6.4); B.boru([r[0], g - 0.2, r[1]], [r[0], g + 9.6, r[1]], 0.07, '#b9bec0', { m: 5 }); B.engel.push([...r, r[0] + 0.01, r[1], 0.2]); }
}

const levhalar = () => [
  { F: LEV.F, s: [7.4, 16.4], y: [LEV.y[0] - 0.25, LEV.y[1]], o: 0.08, px: [896, 150], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#d8b13a', 0, 0, w, h); g.strokeStyle = '#9c2b25'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); dolgu(g, '#eef0ee', 14, 14, 118, h - 28); g.strokeStyle = '#9c2b25'; g.lineWidth = 4; g.beginPath(); g.arc(73, h / 2, 44, 0, 7); g.stroke(); const r = '#17191c'; yazi(g, 'AĞRI', 516, 30, 34, r, { en: w - 170 }); yazi(g, 'DOĞUBAYAZIT MESLEKİ VE', 516, 72, 46, r, { en: w - 170 }); yazi(g, 'TEKNİK ANADOLU LİSESİ', 516, 116, 46, r, { en: w - 170 }); } },
];
export const fethisekinKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_fethisekin', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_fethisekin', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const FETHISEKIN_OLCU = { TABAN, YURU: [[G(0, -8), W(12, 12), W(0, 9), W(0, 0.6)], [W(0, 0.6), W(0, -1), W(-5, -1)], [W(0, -1), W(5, -1)], [W(0, 9), W(-25, 12), W(-36, 8)]] };
