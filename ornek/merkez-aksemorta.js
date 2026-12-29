// Akşemsettin Ortaokulu (Ağrı Merkez, Cimikan Yolu Caddesi): taş bodrum üstünde üç katlı, krem sıvalı, gri düşey şeritli uzun yapı; önde dört gri kolonlu geniş sundurma, altında boydan boya merdiven, kuzeyde taş duvarlı rampa (kodla çizim).
//   AKSEMORTA_YER | aksemortaVeri(sehir): dunyaKur'dan önce | aksemortaBos(x, z) | aksemortaKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun sitesindeki cephe fotoğrafı (agriaksemsettinortaokulu.meb.k12.tr, iletisim/kurumlar/foto-merkez/okul2/aksemsettin-1.jpg), 2026-10 haber fotoğrafları (avlu, duvar) ve Esri 18 uydusu (çatı, sundurma, avlu duvarı; Esri = Bing + (4,4; −1,4) m).
//   Cephe ölçüleri fotoğrafın kamera çözümünden (sapma 1 piksel), ölçek çatının uydudaki boyundan (59 m).
// TAHMİN: yer ±2 m (çatının yükseklik kayması ölçülmedi), arka ve yan yüzlerin pencereleri, rampanın boyu, araba kapısının yeri (güney duvarı, Cimikan Yolu), güneybatıdaki küçük yapının ne olduğu, lamba ve voleybol direklerinin yeri, renkler.
//   Tabeladaki amblem yerine boş halka var; beyaz bayraktaki amblem ve direk dibindeki kaide çizilmez.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, kirma, camKapi, parca, cokgen, tekPencere, bayrak, serit, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, tel, kanat, rampa, merkezMi, yuvarla, yolEkle, duvarKes, boyda } from './okul-ortak.js';

const KREM = '#dcd3c0', GRI = '#85888a', ALINGRI = '#8f9192', TAS = '#938a7e', DAM = '#74332e', ALIN = '#45221f', SACAK = '#5e2a26', CAM = '#e8eae9', KOYU = '#35373a';
const O = [1750.7, 1519.9], W = cerceve(O, 91); // u güneye, +v batıya (ön yüz)
const KOT = 1627.75, ZE = 2.0, H = 12.9, HO = 13.9; // giriş döşemesi, kanat ve orta blok saçağı
const PW = 1.75, PH = 2.15, KATLAR = [3.0, 6.95, 10.85];
const PL = [[-28.4, -1], [-26.4, -1], [-26.4, 0], [-9.6, 0], [-9.6, 1.2], [9.6, 1.2], [9.6, 0], [26.4, 0], [26.4, -1], [28.4, -1], [28.4, -18.6], [4.5, -18.6], [4.5, -19.8], [-3.5, -19.8], [-3.5, -18.6], [-28.4, -18.6]];
const KANAT = [10.6, 15.05, 19.45, 23.9], ORTA = [-5.65, 0, 5.65], KOLON = [-8.7, -3.1, 2.7, 8.4];
const TABAN = { ana: PL.map((q) => W(...q)), teras: dunya(W, [-24.2, -0.2, 10, 9.9]) };
const KD = [1774.3, 1484.4], GD = [1771.9, 1568.4], GB = [1734.8, 1573.6];
const G = cerceve([1741, 1572.7], -8); // araba kapısı; +v sokağa (güneye)
const DUVAR = [[G(-6.3, 0), G(-3.4, 0)], [G(3.4, 0), GD, KD, [1737.3, 1467.2], [1728.6, 1458.1], [1725.3, 1563.9], [1725, 1568.2]]];
const AVLU = [[1728.6, 1458.1], [1737.3, 1467.2], KD, GD, GB, [1725, 1573.2], [1725.3, 1563.9]];
const YOL = [G(0, 6.8), G(0, 0), G(0, -1)];
export const AKSEMORTA_YER = [{ x: 1751, z: 1516, r: 66 }];
export const aksemortaBos = (x, z) => x > 1722 && x < 1778 && z > 1455 && z < 1576 && icinde(x, z, AVLU);
const kapiOnu = [G(-4, -1), G(4, -1), G(4, 5), G(-4, 5)];
export function aksemortaVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezAksemorta) return 0; const n = yerAc(sehir, 'aksemorta', TABAN, { sil: [[1751.3, 1555.3], [1759.6, 1478]] }); duvarAyikla(sehir, aksemortaBos); duvarKes(sehir, (x, z) => aksemortaBos(x, z) || icinde(x, z, kapiOnu), 1);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(AVLU), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(AVLU));
  yolEkle(sehir, YOL, 5.4, 'servis', { kose: 1.8 }); sehir.merkezAksemorta = true; return n;
}

const y = (h) => KOT + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
let LEV = null;

// pencere: beyaz PVC, iki kanat, üstte ve altta dar bölme
function pencere(B, F, s, h) {
  tekPencere(B, F, s, y(h), PW, PH, { stil: 1, o: 0.045, sadeCam: true, cerceve: CAM, sove: CAM }); if (B.mobil) return;
  for (const k of [0.45, 1.6]) parca(B, F, s - PW / 2, s + PW / 2, y(h + k), y(h + k + 0.07), CAM, 0.066, TIP.PVC); parca(B, F, s - 0.04, s + 0.04, y(h), y(h + PH), CAM, 0.064, TIP.PVC); parca(B, F, s - PW / 2 - 0.08, s + PW / 2 + 0.08, y(h - 0.09), y(h), '#b9bab2', 0.08, TIP.PVC);
}

function yapi(B) {
  const L = yuzler(TABAN.ana);
  L.forEach((F, i) => {
    B.engel.push([...F.a, ...F.b, 0.15]); const orta = i >= 3 && i <= 5; parca(B, F, 0, F.L, y(1.3), y(orta ? HO : H), KREM, 0);
    parca(B, F, 0, F.L, y(-0.8), y(1.3), TAS, 0.04, TIP.TAS); parca(B, F, 0, F.L, y(1.28), y(1.4), '#b4ada0', 0.06, TIP.PVC);
  });
  // ortanın çatı altındaki yan yüzleri (kanat damının üstünde kalan bölüm)
  for (const s of [-1, 1]) parca(B, yuz(W(s * 9.6, s < 0 ? -8 : 0), W(s * 9.6, s < 0 ? 0 : -8)), 0, 8, y(H - 0.2), y(HO), KREM, 0);
  // düşey dizi: (yüz, u, v) noktasında katlar boyunca gri şerit, pencereler ve bodrum penceresi
  const dizi = (F, u, v, { serit: sr = true, katlar = KATLAR, bodrum = true } = {}) => {
    const s = boyda(F, W(u, v)); if (sr) parca(B, F, s - PW / 2 - 0.04, s + PW / 2 + 0.04, y(katlar[0]), y(katlar.at(-1) + PH), GRI, 0.014);
    for (const h of katlar) pencere(B, F, s, h);
    if (bodrum) { parca(B, F, s - 0.55, s + 0.55, y(0.45), y(1.02), '#2b2f35', 0.06, TIP.PVC); if (!B.mobil) { parca(B, F, s - 0.03, s + 0.03, y(0.45), y(1.02), CAM, 0.07, TIP.PVC); parca(B, F, s - 0.6, s + 0.6, y(1.02), y(1.09), '#c8c6bd', 0.075, TIP.PVC); } }
  };
  for (const u of KANAT) { dizi(L[2], -u, 0); dizi(L[6], u, 0); }
  dizi(L[0], -27.4, -1, { serit: true }); dizi(L[8], 27.4, -1, { serit: true });
  for (const u of ORTA) dizi(L[4], u, 1.2, { serit: false, katlar: KATLAR.slice(1), bodrum: false });
  // TAHMİN: arka ve yan yüzler ön yüzün düzeninde
  for (const u of KANAT) { dizi(L[10], u, -18.6); dizi(L[14], -u, -18.6); }
  for (const u of [-1.6, 2.6]) dizi(L[12], u, -19.8, { serit: false });
  for (const v of [-4.4, -9.6, -14.8]) { dizi(L[9], 28.4, v, { bodrum: false }); dizi(L[15], -28.4, v, { bodrum: false }); }
  // kapılar: ortada geniş koyu camlı kapı, iki yanda dar gri kapı
  const D = L[4], s = (u) => boyda(D, W(u, 1.2));
  camKapi(B, D, s(-2.7), s(2.8), y(ZE), y(5.3), { cerceve: KOYU, kanat: 0.9, o: 0.04 });
  for (const u of [-5.5, 5.5]) { parca(B, D, s(u - 0.95), s(u + 0.95), y(ZE), y(5.35), GRI, 0.03, TIP.PVC); camKapi(B, D, s(u - 0.6), s(u + 0.6), y(ZE), y(5.0), { cerceve: KOYU, kanat: 0.6, o: 0.05 }); }
  if (!B.mobil) { for (let u = -2.5; u <= 2.6; u += 0.34) parca(B, D, s(u), s(u) + 0.03, y(ZE + 0.1), y(4.1), '#202124', 0.1, TIP.METAL); for (const [F, u, v] of [[L[2], -12.8, 0], [L[2], -21.6, 0], [L[6], 12.8, 0], [L[6], 21.6, 0]]) { const p = boyda(F, W(u, v)); parca(B, F, p - 0.16, p + 0.16, y(4.5), y(4.8), '#3a3c3e', 0.12, TIP.METAL); } }
  // çatı
  const sade = { ...B, mobil: true }, sc = 1.15;
  [[[-26.4, -18.6, 26.4, 0], H], [[-9.6, -8, 9.6, 1.2], HO], [[-28.4, -18.6, -25.4, -1], H - 0.35], [[25.4, -18.6, 28.4, -1], H - 0.35], [[-3.5, -19.8, 4.5, -15], H - 0.25]].forEach(([r, h], i) => kirma(sade, W, r, y(h + i * 0.012), sc, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + sc) * 0.27, DAM, ALIN, SACAK));
  for (const [u, v] of [[-19.5, -9.3], [-16.2, -12], [13.5, -8.6]]) B.kutu(...W(u, v), 0.45, 0.45, y(H + 1), y(H + 3.6), '#8d877d', { U: W.U, ustRenk: '#3d3a38' }); // bacalar (uydudaki yerleri)
}

// giriş: sahanlık, boydan boya merdiven, dört kolonlu sundurma
function giris(B) {
  const ince = !B.mobil, a = -10.3, b = 10.5, v1 = 9.8, A = 6.35, U = 7.9;
  cokgen(B, [q(-9.8, 0, ZE), q(9.8, 0, ZE), q(9.8, 5.2, ZE), q(-9.8, 5.2, ZE)], '#aaa69e', [0, 1, 0], TIP.PVC); yuruAlan(B, W, [-9.85, 0, 9.8, 5.25], y(ZE));
  merdiven(B, W, { u0: -9.8, u1: 9.8, v0: 5.2, ust: y(ZE), alt: y(-0.12), renk: ['#a9a59d', '#9b978f'], alin: '#7d7a74' });
  // yanlar: taş yanaklar
  for (const [u0, u1] of [[-10, -9.8], [9.8, 10]]) prizma(B, W, [[u0 < 0 ? 0 : 0, y(-0.6)], [8.9, y(-0.6)], [8.9, y(0.25)], [5.2, y(ZE + 0.02)], [0, y(ZE + 0.02)]], u0, u1, TAS, { tip: TIP.TAS, ust: '#b4ada0' });
  B.engel.push([...W(9.9, 0), ...W(9.9, 8.8), 0.12], [...W(-9.9, 0), ...W(-9.9, 3.3), 0.12], [...W(-9.9, 5.25), ...W(-9.9, 8.8), 0.12]);
  korkuluk(B, [q(9.9, 0.1, ZE), q(9.9, 5.2, ZE), q(9.9, 8.8, 0.2)], { adim: 0.9, engel: false }); korkuluk(B, [q(-9.9, 5.2, ZE), q(-9.9, 8.8, 0.2)], { adim: 0.9, engel: false });
  for (const u of [-3.1, 2.7, 6.9]) korkuluk(B, [q(u, 5.2, ZE), q(u, 8.8, 0.2)], { adim: 0.9, engel: u !== 6.9 });
  // kolonlar, duvara giden kirişler, tabla
  for (const u of KOLON) { B.kutu(...W(u, 9.1), 0.3, 0.3, y(-0.6), y(A + 0.1), GRI, { U: W.U }); B.engel.push([...W(u, 9.1), ...W(u, 9.15), 0.36]); B.kutu(...W(u, 5.2), 0.2, 4.0, y(A - 0.4), y(A + 0.02), GRI, { U: W.U, alt: true }); }
  cokgen(B, [q(a, 0, U), q(b, 0, U), q(b, v1, U), q(a, v1, U)], '#77797a', [0, 1, 0], TIP.PVC); cokgen(B, [q(a, 1.2, A + 0.45), q(b, 1.2, A + 0.45), q(b, v1 - 0.4, A), q(a, v1 - 0.4, A)], '#cfc9ae', [0, -1, 0]); cokgen(B, [q(a, v1 - 0.4, A), q(b, v1 - 0.4, A), q(b, v1, A), q(a, v1, A)], ALINGRI, [0, -1, 0]);
  const on = yuz(W(a, v1), W(b, v1)); parca(B, on, 0, on.L, y(A), y(U), ALINGRI, 0);
  for (const F of [yuz(W(a, 0), W(a, v1)), yuz(W(b, v1), W(b, 0))]) parca(B, F, 0, F.L, y(A), y(U), ALINGRI, 0);
  LEV = { F: on, s: [-2.9 - a, 4.2 - a], y: [y(6.5), y(7.7)] };
  B.lamba.push(q(0, 4, A));
  if (ince) for (const u of [-5.9, 5.6]) B.kutu(...W(u, 4), 0.25, 0.25, y(A + 0.1), y(A + 0.25), '#e9e8e0', { U: W.U, alt: true });
}

// kuzeydeki rampa: ön yüz boyunca güneye doğru sahanlığa çıkar; iki yanı taş duvar, paslanmaz korkuluk
function yanRampa(B) {
  const u0 = -24, u1 = -9.8, va = 3.4, vb = 5.1, h = (u) => ZE * Math.max(0, Math.min(1, (u - u0) / (u1 - u0))), n = B.mobil ? 2 : 6;
  for (let i = 0; i < n; i++) { const a = u0 + ((u1 - u0) * i) / n, b = u0 + ((u1 - u0) * (i + 1)) / n; cokgen(B, [q(a, va, h(a)), q(b, va, h(b)), q(b, vb, h(b)), q(a, vb, h(a))], '#96918a', [0, 1, 0], TIP.PVC); }
  yuruAlan(B, W, [u0, va - 0.05, u1 + 0.05, vb + 0.05], (u) => y(h(u)));
  for (const [v0, v1] of [[va - 0.2, va], [vb, vb + 0.2]]) {
    const Y = cerceve(W(u0, 0), 91 + 270); // +v = +u
    prizma(B, Y, [[0, y(-0.6)], [u1 - u0, y(-0.6)], [u1 - u0, y(ZE + 0.05)], [0, y(0.05)]], v0, v1, TAS, { tip: TIP.TAS, ust: '#b4ada0' });
  }
  for (const v of [va - 0.1, vb + 0.1]) { B.engel.push([...W(u0, v), ...W(u1 - 0.05, v), 0.1]); korkuluk(B, [q(u0, v, 0.05), q(u1, v, ZE + 0.05)], { renk: '#9aa0a3', adim: 1.2, engel: false }); }
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#b4b5b0', ust: '#c6c6c0', dh: 0.9, h: 1.9, demir: '#2f5443', adim: 2.8, kal: 0.24 };
  for (const D of DUVAR) tel(B, D, T);
  for (const s of [-3.4, 3.4]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.24, 0.24, g - 0.6, g + 2.1, '#b4b5b0', { U: G.U }); B.kutu(...p, 0.3, 0.3, g + 2.1, g + 2.22, '#c6c6c0', { U: G.U, alt: true }); B.engel.push([...p, ...G(s + 0.01, 0), 0.26]); }
  kanat(B, G(3.6, -0.45), G(6.5, -0.45), { h: 1.8 }); kanat(B, G(-6.1, -0.45), G(-3.6, -0.45), { h: 1.8 }); rampa(B, G, [-2.7, 2.7, -0.8, -3.7, -7.3]);
  // güneybatı köşedeki küçük beyaz damlı yapı
  { const p = [1728.2, 1570.7], g = B.Y(...p); B.kutu(...p, 2.9, 2.0, g - 0.5, g + 2.5, '#c9c4b4', { U: G.U }); B.kutu(...p, 3.2, 2.3, g + 2.5, g + 2.68, '#e6e6e2', { U: G.U, alt: true }); const [a, b, c, d] = dunya(cerceve(p, -8), [-2.9, -2, 2.9, 2]); for (const [m, k] of [[a, b], [b, c], [c, d], [d, a]]) B.engel.push([...m, ...k, 0.12]); }
  // bayrak direkleri: Türk bayrağı ve beyaz bayrak
  { const p = W(-13.6, 8.6); bayrak(B, p, 6.6, 1.1, Math.PI / 2); B.engel.push([...p, ...p, 0.4]); }
  { const [x, z] = W(-17, 8.6), g = B.Y(x, z); B.boru([x, g - 0.4, z], [x, g + 6.6, z], 0.07, '#b9bdc0', { r2: 0.05, uc: true, m: 6 }); B.engel.push([x, z, x, z + 0.01, 0.12]); const f = (du, h) => [x + W.U[0] * du, g + h, z + W.U[1] * du]; for (const s of [1, -1]) B.A.cok([f(0.1, 5.2), f(1.75, 5.2), f(1.75, 6.3), f(0.1, 6.3)], '#e8e8e4', [W.V[0] * s, 0, W.V[1] * s]); }
  // TAHMİN: lamba direkleri, voleybol direkleri ve çizgileri
  for (const [x, z] of [[1728.5, 1480], [1728, 1520], [1727, 1555], [1771, 1500], [1770, 1555]]) { const g = B.Y(x, z); B.boru([x, g - 0.3, z], [x, g + 5, z], 0.06, '#8f979a', { r2: 0.045, m: ince ? 6 : 4 }); B.kutu(x, z, 0.28, 0.12, g + 5, g + 5.14, '#c5c3b8', { alt: true }); B.engel.push([x, z, x, z + 0.01, 0.1]); }
  if (!ince) return;
  const c = (...P) => serit(B, P, 0.1, '#e8e8e4', 0.045), x0 = 1729.5, x1 = 1738.5, z0 = 1478, z1 = 1496; c([x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]); c([x0, 1487], [x1, 1487]); for (const z of [1484, 1490]) c([x0, z], [x1, z]);
  for (const x of [x0 - 0.6, x1 + 0.6]) { const g = B.Y(x, 1487); B.boru([x, g - 0.2, 1487], [x, g + 2.5, 1487], 0.05, '#e8e8e4', { m: 4 }); B.engel.push([x, 1487, x, 1487.01, 0.08]); }
}

const levhalar = () => [{ F: LEV.F, s: LEV.s, y: LEV.y, o: 0.05, px: [1024, 176], isiksiz: true, ciz: (g, w, h) => {
  dolgu(g, '#20509a', 0, 0, w, h); g.fillStyle = '#f4f4f1'; g.beginPath(); g.moveTo(14, 14); g.lineTo(w - 90, 14); g.arc(w - 90, h / 2, h / 2 - 14, -Math.PI / 2, Math.PI / 2); g.lineTo(14, h - 14); g.closePath(); g.fill();
  g.strokeStyle = '#7b8087'; g.lineWidth = 4; for (const r of [56, 40]) { g.beginPath(); g.arc(92, h / 2, r, 0, 7); g.stroke(); }
  yazi(g, 'AĞRI-MERKEZ', 178, 62, 40, '#1d2530', { hiza: 'left' }); yazi(g, 'AKŞEMSETTİN ORTAOKULU', 178, 126, 66, '#141a24', { hiza: 'left', en: w - 250 }); } }];
export const aksemortaKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_aksemorta', [['yapi', O, (B) => { yapi(B); giris(B); yanRampa(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'merkez_aksemorta', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const AKSEMORTA_OLCU = { TABAN, YURU: [[G(0, -3), [1735, 1550], W(0, 14), W(0, 9.6), W(0, 2.4)], [W(0, 14), W(-27, 12), W(-26, 4.25), W(-12, 4.25), W(-8, 3), W(0, 2.4)]] };
