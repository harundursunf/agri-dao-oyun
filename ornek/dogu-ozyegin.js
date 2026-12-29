// Hüsnü M. Özyeğin İlkokulu ve Ortaokulu (Doğubayazıt, Sanayi batısı): yüksek çerçeve girişli (içi kırmızı), krem, iki katlı uzun okul (kodla çizim).
//   OZYEGIN_YER | ozyeginVeri(sehir): dunyaKur'dan önce | ozyeginBos(x, z) | ozyeginKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun güney avlusundan çekilmiş fotoğrafı (iletisim/kurumlar/foto-dogubayazit/ucuncu/ozyegin.jpg); yer ve taban uydudan (Bing ve Esri, ±2 m). Fotoğraftaki büst çizilmez.
// TAHMİN: kuzey, doğu ve batı yüzleri, batı uçtaki sundurma, bahçe duvarının güney ve batı kenarı, araba kapısının yeri, pencere aralıkları.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, doguMi, yuvarla, yolEkle, duvarKes, korkuluk } from './okul-ortak.js';

const O = [-7530, -2531.95], ACI = 333.6, W = cerceve(O, ACI), UST = [0, 1, 0]; // u doğuya (fotoğrafta sağa), v güneye (avluya)
const G = cerceve([-7479.3, -2518.7], 240.8); // doğudaki araba kapısı, +v 1444 yoluna
const KREM = '#c2b196', GRI = '#b4b5b4', PORTAL = '#bfc0bf', KIRMIZI = '#8d3b31', DAM = '#8c3f37', ALIN = '#6d332d', TAS = '#7f786d';
const SUB = 0.5, KH = 3.5, SA = SUB + 2 * KH + 0.3, TEPE = SA + 2.1;
const P0 = -4.1, P1 = 6.9, PD = 13.6; // giriş çerçevesi: u aralığı ve öne çıktığı yer
const TABAN = { ana: dunya(W, [-32, -10.5, 32, 10.5]), teras: dunya(W, [P0, 10.5, P1, PD]) };
const KAMPUS = [G(0, 0), [-7472, -2506], [-7478, -2505], [-7540, -2492], [-7583, -2488], [-7598, -2515], [-7590, -2529], [-7568, -2537], [-7508, -2566], [-7501, -2561], [-7495.7, -2547.1], [-7483.7, -2526.6]];
const YOL = [G(0, 4.8), G(0, -3)];
const AGAC = [[...W(-12.9, 15.5), 2, 4.6]];
export const OZYEGIN_YER = [{ x: -7532, z: -2527, r: 70 }];
export const ozyeginBos = (x, z) => x > -7605 && x < -7468 && z > -2572 && z < -2484 && icinde(x, z, KAMPUS);
export function ozyeginVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguOzyegin) return 0; const n = yerAc(sehir, 'ozyegin', TABAN, { sil: [W(0, 0)], temiz: [KAMPUS] }); duvarAyikla(sehir, ozyeginBos); duvarKes(sehir, ozyeginBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => a.map((v) => Math.round(v * 100) / 100)));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.doguOzyegin = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(1, 15)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, [[-32, 10.5], [32, 10.5], [32, -10.5], [-32, -10.5]].map(([u, v]) => W(u, v)), y(SUB), SA - SUB, KREM, { borusuz: true });
  const pen = { stil: 1, sove: '#e8eae9' };
  L.forEach((F, i) => {
    parca(B, F, 0, F.L, y(SUB), y(SUB + 0.56), KREM, 0.008); parca(B, F, -0.04, F.L + 0.04, y(-1), y(SUB + 0.1), TAS, 0.04, TIP.TAS);
    if (i) izgara(B, F, { ...pen, kat: 2, kh: KH, n: i === 2 ? 16 : 5, P: 3.8, pay: (F.L - (i === 2 ? 16 : 5) * 3.8) / 2, w: 2.4, h: 1.7, alt: 1 });
  });
  // ön yüz: geniş pencereli bölmeler, gri dikmeler ve kırmızı şeritler (fotoğraf)
  const F = L[0], s = (u) => u + 32;
  const bolme = (u) => { for (const k of [0, 1]) tekPencere(B, F, s(u), y(SUB + 1 + k * KH), 2.6, 1.7, pen); };
  for (const u of [9.6, 13.2, 22.8, 26.4, -6.8, -10.4, -20, -23.6]) bolme(u);
  const dikme = (u, en, o = 0.45) => { const a = W(u, 10.5 + o / 2); B.kutu(...a, en / 2, o / 2, y(SUB), y(SA), GRI, { U: W.U, ust: false }); B.engel.push([...W(u - en / 2, 10.5 + o), ...W(u + en / 2, 10.5 + o), 0.1]); };
  const serit = (u) => { pano(B, F, s(u) - 1.2, s(u) + 1.2, y(SUB + 0.3), y(SA), KIRMIZI, 0.014); for (const k of [0, 1]) tekPencere(B, F, s(u), y(SUB + 1 + k * KH), 0.9, 1.7, pen); };
  for (const [a, m, b] of [[15.8, 17.6, 19.4], [-13.2, -15, -16.8]]) { dikme(a, 1.1); serit(m); dikme(b, 1.1); }
  dikme(29.9, 1.3); dikme(-27.2, 1.3);

  // ---- yüksek giriş çerçevesi ----
  const orta = (P0 + P1) / 2, ic0 = P0 + 1.1, ic1 = P1 - 1.1;
  for (const u of [P0 + 0.55, P1 - 0.55]) { B.kutu(...W(u, (10.5 + PD) / 2), 0.55, (PD - 10.5) / 2, y(-0.6), y(TEPE - 0.9), PORTAL, { U: W.U, ust: false }); B.engel.push([...W(u, 10.5), ...W(u, PD), 0.56]); }
  B.kutu(...W(orta, (10.45 + PD + 0.25) / 2), (P1 - P0) / 2 + 0.02, (PD + 0.25 - 10.45) / 2, y(TEPE - 0.9), y(TEPE), PORTAL, { U: W.U, alt: true });
  // çerçevenin içi: kırmızı alan ve altında pencere sırası
  pano(B, F, s(ic0), s(ic1), y(SUB + 4.9), y(TEPE - 0.9), KIRMIZI, 0.03);
  if (TEPE - 0.9 > SA) { const K = yuz(W(ic0, 10.52), W(ic1, 10.52)); parca(B, K, 0, K.L, y(SA), y(TEPE - 0.9), KIRMIZI, 0); }
  for (const u of [orta - 2.9, orta, orta + 2.9]) tekPencere(B, F, s(u), y(SUB + 3.95), 2.7, 0.9, pen);
  // tabela taşıyan alın ve altındaki tavan
  { const bv = PD - 0.02, T = yuz(W(ic0, bv), W(ic1, bv)); parca(B, T, 0, T.L, y(SUB + 2.75), y(SUB + 3.9), PORTAL, 0); LEV = { T, y: [y(SUB + 2.78), y(SUB + 3.92)] };
    cokgen(B, [q(ic0, 10.5, SUB + 2.75), q(ic1, 10.5, SUB + 2.75), q(ic1, bv, SUB + 2.75), q(ic0, bv, SUB + 2.75)], '#c8b89c', [0, -1, 0]); cokgen(B, [q(ic0, 10.5, SUB + 3.9), q(ic1, 10.5, SUB + 3.9), q(ic1, bv, SUB + 3.9), q(ic0, bv, SUB + 3.9)], '#8d8a83', UST); }
  // mavi kapı, camları ve sağdaki resimli pano
  camKapi(B, F, s(orta - 3.6), s(orta - 0.4), y(SUB), y(SUB + 2.45), { cerceve: '#2b5c9e', kanat: 0.8, o: 0.06 }); parca(B, F, s(orta - 3.6), s(orta - 2), y(SUB), y(SUB + 2.1), '#2b62a8', 0.085, TIP.PVC);
  parca(B, F, s(orta + 0.8), s(orta + 3.7), y(SUB + 0.5), y(SUB + 2.4), '#dcdad2', 0.04, TIP.PVC);
  if (ince) { parca(B, F, s(orta + 2.1), s(orta + 2.3), y(SUB + 0.65), y(SUB + 1.6), '#6a4a35', 0.055); for (const [a, b, c] of [[1.3, 1.5, '#b0433a'], [1.8, 1.9, '#4a8a4c'], [2.5, 1.75, '#c28f2c'], [3, 1.35, '#3a6ea0'], [1.6, 1.15, '#4a8a4c'], [2.7, 1.2, '#b0433a']]) parca(B, F, s(orta + a - 0.1), s(orta + a + 0.45), y(SUB + b), y(SUB + b + 0.35), c, 0.065); }
  cokgen(B, [q(P0, 10.5, SUB), q(P1, 10.5, SUB), q(P1, PD, SUB), q(P0, PD, SUB)], '#aca79c', UST, TIP.MERMER); yuruAlan(B, W, [P0, 10.45, P1, PD + 0.01], y(SUB));
  merdiven(B, W, { u0: ic0, u1: P1, v0: PD, ust: y(SUB), alt: B.Y(...W(orta, PD + 2)), bas: 0.4, h: 0.13, renk: ['#b3aea3', '#a9a499'], alin: '#8e897f' });

  // batı uçtaki alçak sundurma
  { const a = -34.6, b = -32; B.kutu(...W((a + b) / 2, 0), (b - a) / 2, 8.5, y(2.9), y(3.15), '#d4d2ca', { U: W.U, alt: true }); for (const v of [-8.2, -2.7, 2.7, 8.2]) { B.kutu(...W(a + 0.15, v), 0.1, 0.1, y(-0.6), y(2.9), '#77797c', { U: W.U, ust: false }); B.engel.push([...W(a + 0.15, v), ...W(a + 0.16, v), 0.14]); }
    camKapi(B, L[3], L[3].L / 2 - 1, L[3].L / 2 + 1, y(SUB), y(SUB + 2.4), { cerceve: '#2b5c9e', o: 0.06 }); }
  // ---- kiremit renkli kırma dam ----
  kirma(B, W, [-32, -10.5, 32, 10.5], y(SA + 0.24), 0.7, 3, DAM, ALIN);
}

function avlu(B) {
  const T = { duvar: '#a39a8a', ust: '#c2bbab', dh: 0.8, kal: 0.26, h: 1.7, demir: '#33383a', adim: 3.6, ince: false };
  tel(B, [G(-3.35, 0), ...KAMPUS.slice(1), G(3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2, '#8f8678', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.3, -0.45), { h: 1.7 }); kanat(B, G(-6.3, -0.45), G(-3.45, -0.32), { h: 1.7 }); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10]);
  // bayrak direği: girişin solunda, beyaz parmaklıklı küçük çiçeklik (büst çizilmez)
  { const R = [[-6.6, 14.4], [-4.2, 14.4], [-4.2, 16.8], [-6.6, 16.8]], p = W(-5, 15.4), g = B.Y(...p); B.kutu(...p, 0.4, 0.4, g - 0.2, g + 0.6, '#4a4b4e', { U: W.U }); bayrak(B, p, 9.6, 1.2, 2.9);
    korkuluk(B, [...R, R[0]].map(([u, v]) => { const w = W(u, v); return [w[0], B.Y(...w), w[1]]; }), { h: 0.9, renk: '#d9dbd8', adim: B.mobil ? 3 : 0.6, bar: [0.2, 0.9] }); }
  { const p = W(8.2, 12), g = B.Y(...p); B.boru([p[0], g, p[1]], [p[0], g + 0.85, p[1]], 0.2, '#2b2f31', { m: B.mobil ? 5 : 8 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.25]); }
}

const levhalar = () => [
  { F: LEV.T, s: [0.05, LEV.T.L - 0.05], y: LEV.y, o: 0.05, px: [1024, 134], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#3f7fbe', 0, 0, w, h); dolgu(g, '#eef0ee', 9, 9, w - 18, h - 18); g.strokeStyle = '#8a7f66'; g.lineWidth = 4; g.beginPath(); g.arc(72, h / 2, 46, 0, 7); g.stroke(); g.beginPath(); g.arc(72, h / 2, 34, 0, 7); g.stroke(); const r = '#1b1e22'; yazi(g, 'AĞRI - DOĞUBAYAZIT', 140, 36, 36, r, { en: 420, hiza: 'left' }); yazi(g, 'HÜSNÜ M. ÖZYEĞİN ORTAOKULU', 140, 90, 66, r, { en: w - 165, hiza: 'left' }); } },
];
export const ozyeginKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_ozyegin', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_ozyegin', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const OZYEGIN_OLCU = { TABAN, YURU: [[G(0, 4), G(0, -8), W(14, 22), W(1.4, 18), W(1.4, 12)], [W(1.4, 18), W(-20, 18)]] };
