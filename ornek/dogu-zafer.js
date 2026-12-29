// Zafer Koyuncu Yatılı Bölge Ortaokulu (Doğubayazıt, kasabanın kuzeyi): U planlı, alt yarısı hardal üst yarısı krem yatılı okul; ortada düz damlı yüksek blok ve iki sarı kule (kodla çizim).
//   ZAFER_YER | zaferVeri(sehir): dunyaKur'dan önce | zaferBos(x, z) | zaferKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: yeşil sahadan güneye bakan fotoğraf (iletisim/kurumlar/foto-dogubayazit/zafer.jpg); taban, duvar, saha, kapı uydudan (Bing, ±2 m).
// TAHMİN: güney yüz ve dış yan yüzler; kanat uçlarındaki girintinin derinliği; orta bloğun uydudaki yatıklığı yüzünden doğu–batı yeri (±2 m); rampanın boyu; kale direkleri;
//   kuzeydeki ikinci bina (fotoğrafı yok: aynı renklerle sade eş, pansiyon ya da ilkokul olabilir). Levhadaki amblem yerine boş daire.
import { bolumKur, cerceve, dunya, icinde, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, doguMi, yuvarla, duvarKes } from './okul-ortak.js';

const O = [-874.5, -5984.6], ACI = 13.7, W = cerceve(O, ACI), N = cerceve(O, ACI + 180); // W: u doğuya, v güneye; ön yüz −v (kuzey). N: tersi
const G = cerceve([-801, -6005], -75.2); // doğu duvarındaki araba kapısı, +v dışarıya
const HARDAL = '#c2974a', KREM = '#d5ccb4', DAM = '#7a3438', ALIN = '#5b2c31', TAS = '#6f6b63', BETON = '#aaa69c', DEMIR = '#3b4044', KOYU = '#23272d', CERCEVE = '#e8eae9', UST = [0, 1, 0], ALT = [0, -1, 0];
// yükseklikler avludan: F0 zemin kat döşemesi, SA kanat saçağı, SO orta bloğun düz damı, SK kuleler
const F0 = 1.45, KH = 3.3, SA = 15, SO = 19.5, SK = 20.3, P = 1.5, PW = 0.9, PH = 1.7, PALT = 0.9;
const DIS = 38.8, IC = 17, VN = -16, VS = 16, VB = 1.5, OR = [-8.8, -2.6, 5.8], KL = [-11, -3, 8]; // VB: bağlantıların kuzey yüzü; OR: orta blok u0, ön v, u1; KL: kulelerin dış u'su ve ön v
const M = 27.9, GE = 1.8, GD = 0.8; // kanat ucundaki girintinin ekseni, yarı eni, derinliği
const girinti = (m) => [[m + GE, VN], [m + GE, VN + GD], [m - GE, VN + GD], [m - GE, VN]];
const PL = [[-DIS, VS], [DIS, VS], [DIS, VN], ...girinti(M), [IC, VN], [IC, VB], [-IC, VB], [-IC, VN], ...girinti(-M), [-DIS, VN]];
const MU = [-8.6, 6], RU = [6.3, 8.5], VR = -4.8, RS = -12.8;
// kuzeydeki sade bina: batı kanadı, orta gövde, doğu kanadı
const KUZ = [[-19, -92, -7, -69], [-7, -92, 23, -75], [23, -92, 41, -69]];
const TABAN = {
  ana: [[-DIS, VS], [DIS, VS], [DIS, VN], [IC, VN], [IC, VB], [KL[2], VB], [KL[2], KL[1]], [KL[0], KL[1]], [KL[0], VB], [-IC, VB], [-IC, VN], [-DIS, VN]].map(([u, v]) => W(u, v)),
  kuzey: [[-19, -92], [41, -92], [41, -69], [23, -69], [23, -75], [-7, -75], [-7, -69], [-19, -69]].map(([u, v]) => W(u, v)),
  teras: dunya(W, [-9, RS, RU[1], KL[1]]),
};
const KAPI_N = G(3.3, 0), KAPI_G = G(-3.3, 0), KAMPUS = [KAPI_G, [-820, -5933], [-934, -5962], [-899.8, -6099], [-783, -6073], KAPI_N];
export const ZAFER_YER = [{ x: -858, z: -6016, r: 115 }];
export const zaferBos = (x, z) => x > -936 && x < -781 && z > -6101 && z < -5931 && icinde(x, z, KAMPUS);
export function zaferVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguZafer) return 0; const n = yerAc(sehir, 'zafer', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, zaferBos); duvarKes(sehir, zaferBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  sehir.doguZafer = true; return n;
}

let LEV = null;
const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);
const arac = (B) => { const zt = B.Y(...W(0, -10)), y = (h) => zt + h; return { zt, y, q: (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, ince: !B.mobil }; };
const duvarRect = (B, r, h0, h1, renk) => duvarlar(B, dunya(W, r), h0, h1 - h0, renk, { borusuz: true }); // yüzler: 0 güney, 1 doğu, 2 kuzey, 3 batı
const tas = (B, F) => { const { y } = arac(B); parca(B, F, -0.05, F.L + 0.05, y(-1.4), y(F0), TAS, 0.05, TIP.TAS); };
// bir yüzün pencereleri: eşit aralıklı, ortalanmış
const pencereler = (B, F, kat = 4, atla) => { const n = Math.floor((F.L - 1.2) / P); izgara(B, F, { kat, kh: KH, n, P, pay: (F.L - n * P) / 2, w: PW, h: PH, alt: PALT, stil: 1, sove: CERCEVE, atla }); };

function okul(B) {
  const { y, q, ince } = arac(B), kat = (k) => y(F0 + PALT + k * KH), L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(F0), SA - F0, HARDAL, { borusuz: true });
  L.forEach((F) => tas(B, F));
  const krem = (F, a, b, h = 8.1) => pano(B, F, a, b, y(h), y(SA), KREM, 0.012), tek = (F, s, k) => tekPencere(B, F, s, kat(k), PW, PH, { stil: 1, sove: CERCEVE, sadeCam: !ince });
  const kucuk = (F, s, k) => tekPencere(B, F, s, kat(k) + 0.5, 0.6, 0.8, { stil: 1, sove: CERCEVE, sadeCam: true });
  // güney (0) ve dış yan yüzler (1, sonuncu)
  for (const i of [0, 1, PL.length - 1]) { const F = L[i]; krem(F, 0, F.L); pencereler(B, F); }
  // kanat uçları: penceresiz iki düz yüzey (üstü krem), ortada girintide dört kat balkon
  const uc = [2, 6, 10, 14]; for (const i of uc) krem(L[i], 0, L[i].L);
  for (const i of [4, 12]) { const F = L[i], s = F.L / 2; for (let k = 0; k < 4; k++) { const h = F0 + k * KH;
      camKapi(B, F, s - 0.85, s + 0.85, y(h + 0.1), y(h + 2.45), { cerceve: CERCEVE, kanat: 0.85, o: 0.05 });
      parca(B, F, s - 2.1, s + 2.1, y(h - 0.14), y(h + 0.08), HARDAL, GD + 0.55); cokgen(B, [F.P(s - 2.1, y(h + 0.08), 0), F.P(s + 2.1, y(h + 0.08), 0), F.P(s + 2.1, y(h + 0.08), GD + 0.55), F.P(s - 2.1, y(h + 0.08), GD + 0.55)], BETON, UST); cokgen(B, [F.P(s - 2.1, y(h - 0.14), 0), F.P(s + 2.1, y(h - 0.14), 0), F.P(s + 2.1, y(h - 0.14), GD + 0.55), F.P(s - 2.1, y(h - 0.14), GD + 0.55)], '#8d8370', ALT);
      for (const t of ince ? [0.55, 1.0] : [1.0]) parca(B, F, s - 2.1, s + 2.1, y(h + t), y(h + t + 0.06), DEMIR, GD + 0.52, TIP.METAL);
      if (ince) for (let c = 0; c <= 8; c++) parca(B, F, s - 2.1 + c * 0.52, s - 2.06 + c * 0.52, y(h + 0.08), y(h + 1), DEMIR, GD + 0.52, TIP.METAL); } }
  // kanatların avluya bakan yüzleri: krem, kuzey köşede hardal şerit
  for (const [i, sag] of [[7, false], [9, true]]) { const F = L[i], s = (d) => (sag ? F.L - d : d); pano(B, F, Math.min(s(2.6), s(F.L)), Math.max(s(2.6), s(F.L)), y(F0), y(SA), KREM, 0.012); pencereler(B, F, 4, (x) => (sag ? F.L - x : x) < 3); for (let k = 0; k < 4; k++) kucuk(F, s(1.3), k); }
  // bağlantılar (yüz boyunca s = IC − u): dışta hardal küçük pencereler, orta bloğun yanında krem iki sıra
  { const F = L[8], s = (u) => IC - u; for (const [a, b] of [[8, 12.2], [-14.2, -11]]) pano(B, F, s(b), s(a), y(F0), y(SA), KREM, 0.012);
    for (let k = 0; k < 4; k++) { for (const u of [9.3, 11, -12, -13.3]) tek(F, s(u), k); for (const u of [13.3, 14.7, 16.1, -14.9, -16.2]) kucuk(F, s(u), k); } }

  // orta blok
  { const R = duvarRect(B, [OR[0], OR[1], OR[2], VS - 0.1], y(F0), y(SO), HARDAL), F = R[2], s = (u) => OR[2] - u; tas(B, F);
    for (const i of [0, 1, 2, 3]) pano(B, R[i], 0, R[i].L, y(11.2), y(SO), KREM, 0.012);
    const n = 9, pay = (F.L - n * P) / 2; izgara(B, F, { kat: 5, kh: KH, n, P, pay, w: PW, h: PH, alt: PALT, stil: 1, sove: CERCEVE, atla: (x, k) => k === 0 || (k === 2 && Math.abs(x - F.L / 2) < 2.4) });
    pano(B, F, F.L / 2 - 2.3, F.L / 2 + 2.3, kat(2), kat(2) + PH + 0.1, KOYU, 0.02);
    pencereler(B, R[0], 5);
    for (let i = 0; i < 6; i++) { const c = 1.6 + i * ((F.L - 3.2) / 5); parca(B, F, c - 0.38, c + 0.38, y(18.1), y(18.85), HARDAL, 0.03); parca(B, F, c - 0.2, c + 0.2, y(18.28), y(18.67), KREM, 0.045); }
    for (const Y of R) { parca(B, Y, -0.06, Y.L + 0.06, y(SO - 0.05), y(SO + 0.25), '#b9b3a2', 0.1); }
    cokgen(B, [q(OR[0], OR[1], SO), q(OR[2], OR[1], SO), q(OR[2], VS - 0.1, SO), q(OR[0], VS - 0.1, SO)], '#8a8780', UST);
    // giriş: koyu camekân ve tabela
    camKapi(B, F, 0.25, F.L - 0.25, y(F0), y(3.95), { cerceve: KOYU, kanat: 1.05, o: 0.07 }); parca(B, F, 0.1, F.L - 0.1, y(3.95), y(4.1), '#3a3d42', 0.55, TIP.METAL);
    cokgen(B, [F.P(0.1, y(4.1), 0), F.P(F.L - 0.1, y(4.1), 0), F.P(F.L - 0.1, y(4.1), 0.55), F.P(0.1, y(4.1), 0.55)], '#55585c', UST);
    LEV = { F, s: [F.L / 2 - 4.9, F.L / 2 + 4.9], y: [y(4.2), y(5.55)] }; B.lamba.push(q((OR[0] + OR[2]) / 2, OR[1] - 0.8, 3.7)); }
  // iki sarı kule ve dışlarındaki alçak çıkıntı
  for (const [a, b, t] of [[KL[0], OR[0], -1], [OR[2], KL[2], 1]]) { const R = duvarRect(B, [a, KL[1], b, 3], y(F0), y(SK), HARDAL); tas(B, R[2]); tas(B, R[t > 0 ? 1 : 3]);
    for (const h of [18.3, 14]) { parca(B, R[2], R[2].L / 2 - 0.45, R[2].L / 2 + 0.45, y(h), y(h + 0.9), KREM, 0.03); parca(B, R[2], R[2].L / 2 - 0.25, R[2].L / 2 + 0.25, y(h + 0.2), y(h + 0.7), HARDAL, 0.045); }
    kirma(B, W, [a, KL[1], b, 3], y(SK + 0.2), 0.25, 0.7, DAM, ALIN);
    const c = t > 0 ? [b, -1, b + 1.6, 4] : [a - 1.6, -1, a, 4]; duvarRect(B, c, y(SA - 0.3), y(17.3), HARDAL); kirma(B, W, c, y(17.5), 0.3, 0.7, DAM, ALIN); }
  // çatılar
  for (const t of [-1, 1]) { kirma(B, W, t < 0 ? [-DIS, VN, -IC, VS] : [IC, VN, DIS, VS], y(SA + 0.24), 0.8, 4.2, DAM, ALIN);
    kirma(B, W, t < 0 ? [-IC - 1, VB, OR[0], VS] : [OR[2], VB, IC + 1, VS], y(SA + 0.2), 0.55, 3, DAM, ALIN); }
  kirma(B, W, [OR[0] + 0.4, 3, OR[2] - 0.4, VS - 0.4], y(SO + 0.25), 0.2, 1.3, DAM, ALIN);
}

// geniş merdiven, sahanlık, doğusunda rampa
function giris(B) {
  const { y, q } = arac(B), zf = y(F0 - 0.03), dip = B.Y(...W(-1, -9)), ra = B.Y(...W(7.4, RS));
  cokgen(B, [q(-9, VR, F0 - 0.03), q(RU[1], VR, F0 - 0.03), q(RU[1], KL[1], F0 - 0.03), q(-9, KL[1], F0 - 0.03)], '#b7b0a2', UST, TIP.MERMER); yuruAlan(B, W, [-9, VR - 0.01, RU[1], OR[1]], zf);
  const m = merdiven(B, N, { u0: -MU[1], u1: -MU[0], v0: -VR, ust: zf, alt: dip, bas: 0.33, h: 0.165, renk: ['#a9a59b', '#9d998f'], alin: '#85817a' });
  cokgen(B, [N(-RU[1], -VR), N(-RU[0], -VR), N(-RU[0], -RS), N(-RU[1], -RS)].map((p, i) => [p[0], i < 2 ? zf : ra + 0.01, p[1]]), '#a5a19a', UST); yuruAlan(B, N, [-RU[1], -VR - 0.01, -RU[0], -RS], (_, v) => zf + ((ra + 0.01 - zf) * Math.max(0, v + VR)) / (VR - RS));
  const duvar = (a, b, uc, alt) => { prizma(B, N, [[-VR - 0.05, dip - 0.7], [uc, dip - 0.7], [uc, alt + 0.45], [-VR - 0.05, zf + 0.6]], a, b, '#d9d6cc', { ust: '#e4e2da' }); B.engel.push([...N((a + b) / 2, -VR), ...N((a + b) / 2, uc), 0.12]); };
  duvar(-MU[0], -MU[0] + 0.22, m.uc + 0.3, dip); duvar(-RU[0], -MU[1], m.uc + 0.3, dip); duvar(-RU[1] - 0.2, -RU[1], -RS, ra);
}

// kuzeydeki ikinci bina (TAHMİN): aynı renklerle sade
function kuzey(B) {
  const { y } = arac(B), H = 13.4;
  KUZ.forEach((r, i) => { const R = duvarRect(B, r, y(0.6), y(H), HARDAL);
    R.forEach((F, j) => { if (i === 1 && (j === 1 || j === 3)) return; parca(B, F, -0.05, F.L + 0.05, y(-1.4), y(0.65), TAS, 0.05, TIP.TAS); pano(B, F, 0, F.L, y(7), y(H), KREM, 0.012);
      const n = Math.floor((F.L - 1.2) / 2.2), bas = (F.L - n * 2.2) / 2 + 0.55; for (let k = 0; k < 4; k++) for (let e = 0; e < n; e++) pano(B, F, bas + e * 2.2, bas + e * 2.2 + 1.1, y(1.9 + k * 3.1), y(3.5 + k * 3.1), '#3d4a57', 0.03); });
    kirma(B, W, r, y(H + 0.24), 0.6, i === 1 ? 2 : 2.5, DAM, ALIN); });
  const F = duvarRect(B, [6, -75.05, 10, -74.6], y(0), y(0.2), BETON)[0]; camKapi(B, F, 0.8, 3.2, y(0.2), y(2.8), { cerceve: KOYU, kanat: 0.8, o: -0.3 });
}

function avlu(B) {
  const ince = !B.mobil; tel(B, KAMPUS, { duvar: '#cfc9b8', ust: '#ded9ca', dh: 1.1, kal: 0.24, h: 1.8, demir: DEMIR, adim: 5.4, ince: false });
  for (const s of [-3.3, 3.3]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.24, 0.24, g - 0.5, g + 2.1, '#cfc9b8', { U: G.U }); B.kutu(...p, 0.31, 0.31, g + 2.1, g + 2.24, '#ded9ca', { U: G.U, alt: true }); nokta(B, p, 0.26); }
  kanat(B, G(3.45, -0.3), G(6.3, -0.42), { h: 1.75, demir: DEMIR }); kanat(B, G(-3.45, -0.3), G(-6.3, -0.42), { h: 1.75, demir: DEMIR }); rampa(B, G, [-2.8, 2.8, 3.5, 0.3, -3.7]);
  // iki yeşil saha, aralarında yol
  for (const [a, b] of [[-26, 4], [7, 38]]) { B.yama([[a, -30], [b, -30], [b, -53], [a, -53]].map((p) => W(...p)), 0.04, '#4e7a4a', { adim: ince ? 7 : 16 });
    for (const [u, t] of [[a + 1, 1], [b - 1, -1]]) { const yer = B.Y(...W(u, -41.5)), k = (v, h, d = 0) => { const w = W(u - t * d, v); return [w[0], yer + h, w[1]]; }, boru = (p, r) => B.boru(p, r, 0.05, '#e6e8e8', { m: 4 });
      for (const v of [-43, -40]) { boru(k(v, -0.1), k(v, 2)); nokta(B, W(u, v), 0.08); if (ince) boru(k(v, 2), k(v, 0, 0.9)); } boru(k(-43, 2), k(-40, 2)); } }
  bayrak(B, W(12, -10), 8.5, 0.95, 2.4); nokta(B, W(12, -10), 0.72);
}
const levhalar = () => [{ F: LEV.F, s: LEV.s, y: LEV.y, o: 0.12, px: [1024, 144], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#2a6fb0', 0, 0, w, h); dolgu(g, '#eef1f1', 8, 8, w - 16, h - 16); g.strokeStyle = '#b4232c'; g.lineWidth = 7; g.beginPath(); g.arc(82, h / 2, 46, 0, 7); g.stroke(); const r = '#14304f'; yazi(g, 'ZAFER KOYUNCU', 570, 47, 56, r, { en: w - 190 }); yazi(g, 'YATILI BÖLGE ORTAOKULU', 570, 103, 52, r, { en: w - 190 }); } }];
export const zaferKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_zafer', [['okul', O, (B) => { okul(B); giris(B); kuzey(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_zafer', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const ZAFER_OLCU = { TABAN, YURU: [[G(0, -6), W(38, -24), W(1, -20), W(0, -6)], [W(1, -20), W(7.4, -15), W(7.4, -5.4), W(7.4, -3.9), W(1, -3.8)]] };
