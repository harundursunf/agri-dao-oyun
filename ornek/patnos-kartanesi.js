// Kartanesi Anaokulu (Patnos): tek katlı krem duvarlı, moloz taş subasmanlı, mor-kırmızı damlı yapı ve avluya bakan alçak kolu (kodla çizim).
//   KARTANESI_YER | kartanesiVeri(sehir): dunyaKur'dan önce | kartanesiBos(x, z) | kartanesiKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: taşlı avludan kuzeydoğuya çekilmiş fotoğraf (iletisim/kurumlar/foto-patnos/kartanesi.jpg); taban uydudan (Esri 2025) ve oyundaki bina kutularından.
// TAHMİN: arka, batı ve doğu yüzleri, pencere ve basamak ölçüleri, bahçe duvarı, araba kapısının yeri. Kuzey ve doğu sınır Selahaddin Eyyubi kampüsünün çitidir.
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, TIP, yerAc, duvarAyikla, dunya, bayrak } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, disliKose, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [1090.75, -1973], ACI = -28.5, W = cerceve(O, ACI), UST = [0, 1, 0]; // u doğu-kuzeydoğuya, v güneye (avluya)
const G = cerceve(W(-4, 23.3), -40.8); // güneydeki araba kapısı, +v toprak sokağa
const KREM = '#ecd9bc', TAS = '#8b887d', DAM = '#8a3148', SACAK = '#6e2339', GRI = '#9aa3a6', CERCEVE = '#4a3a34';
const PL = [[-9.85, 8.1], [-2, 8.1], [-2, 7.3], [9.85, 7.3], [9.85, -8.1], [-9.85, -8.1]], KOL = [9.85, 4.7, 18.8, 16.1];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), kol: dunya(W, KOL) };
const KAMPUS = [W(-11.6, -11), W(6, -11.4), W(17, -4), W(19.6, 4), W(19.6, 18.8), G(3.65, 0), G(-3.65, 0), W(-11.6, 24.6)];
const AVLU = [W(-11.3, 7.5), W(10, 7.5), W(10, 16), W(19.4, 16), W(19.4, 18.4), W(-4, 22.9), W(-11.3, 24)];
const YOL = [G(0, 4.7), G(0, -3)];
export const KARTANESI_YER = [{ x: 1096, z: -1968, r: 30 }];
export const kartanesiBos = (x, z) => icinde(x, z, KAMPUS);
export function kartanesiVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosKartanesi) return 0; const n = yerAc(sehir, 'kartanesi', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, kartanesiBos); duvarKes(sehir, kartanesiBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 5.5, 'toprak', { kose: 3 }); sehir.patnosKartanesi = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(1.8, 12)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(-1.2), 5.1, KREM, { borusuz: true }), K = duvarlar(B, dunya(W, KOL), y(-1.2), 4.6, KREM, { borusuz: true });
  const tas = (F, h) => { parca(B, F, -0.03, F.L + 0.03, y(-1.2), y(h), TAS, 0.06, TIP.TAS); parca(B, F, -0.04, F.L + 0.04, y(h), y(h + 0.07), '#aaa79c', 0.08); };
  L.forEach((F) => { tas(F, 0.95); parca(B, F, -0.05, F.L + 0.05, y(3.72), y(3.9), SACAK, 0.07); }); K.forEach((F) => { tas(F, 0.55); parca(B, F, -0.05, F.L + 0.05, y(3.22), y(3.4), SACAK, 0.07); });
  const kose = (F, s, yon, h) => { if (ince) disliKose(B, F, s, yon, y(0.95), y(h), GRI, { en: 0.34, dis: 0.18, adim: 0.62 }); else parca(B, F, Math.min(s, s + yon * 0.4), Math.max(s, s + yon * 0.4), y(0.95), y(h), GRI, 0.035); };
  kose(L[2], 0, 1, 3.7); kose(L[2], 8, 1, 3.7); kose(K[3], K[3].L, -1, 3.2); kose(L[0], 0, 1, 3.7);
  const pen = { stil: 1, cerceve: CERCEVE, sove: '#d9d3c5' };
  // ön yüz: solda iki küçük yüksek pencere, sağda çift kanatlı demir kapı
  for (const s of [2.2, 5.6]) tekPencere(B, L[0], s, y(2.25), 0.95, 0.65, pen);
  camKapi(B, L[2], 2.9, 4.7, y(0.8), y(3.2), { cerceve: '#2c2a2a', kanat: 0.9 });
  if (ince) for (const s of [3.1, 3.45, 4.15, 4.5]) parca(B, L[2], s, s + 0.05, y(0.85), y(3.15), '#1d1c1c', 0.11, TIP.METAL);
  // kolun avlu yüzü: üç küçük pencere, siyah kapı
  for (const s of [1.6, 3.8, 7]) tekPencere(B, K[3], s, y(2.1), 0.7, 0.55, pen);
  camKapi(B, K[3], 8.5, 10.3, y(0.5), y(2.75), { cerceve: '#1f2023', kanat: 0.9 }); parca(B, K[3], 8.55, 10.25, y(0.5), y(2.25), '#24262a', 0.09, TIP.METAL);
  // görünmeyen yüzler (tahmin)
  for (const s of [3, 7.7, 12.4]) tekPencere(B, L[3], s, y(1.5), 1.4, 1.4, pen);
  for (const s of [3, 7.6, 12.1, 16.7]) tekPencere(B, L[4], s, y(1.5), 1.4, 1.4, pen);
  for (const s of [4, 8.1, 12.2]) tekPencere(B, L[5], s, y(1.5), 1.4, 1.4, pen);
  for (const s of [3, 6]) tekPencere(B, K[0], s, y(1.5), 1.4, 1.2, pen);
  for (const s of [3, 8.4]) tekPencere(B, K[1], s, y(1.5), 1.4, 1.2, pen);
  kirma(B, W, [-9.85, -8.1, 9.85, 8.1], y(3.95), 0.75, 2.5, DAM, SACAK, '#cfc6b4');
  kirma(B, W, [10.1, 4.7, 18.8, 16.1], y(3.45), 0.55, 1.5, '#9a3a52', SACAK, '#cfc6b4');
  B.kutu(...W(16.6, 13.6), 0.42, 0.42, y(3.5), y(5.7), '#9d8d88', { U: W.U }); B.kutu(...W(16.6, 13.6), 0.52, 0.52, y(5.7), y(5.85), '#3a3636', { U: W.U, alt: true });

  // ---- kapı önü sahanlığı, basamaklar, demir korkuluk ----
  const [a, c, b, d] = [-0.1, 7.3, 3.9, 8.8];
  for (const F of [yuz(W(a, c), W(a, d)), yuz(W(b, d), W(b, c))]) { parca(B, F, 0, F.L, y(-1), y(0.8), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.1]); }
  cokgen(B, [q(a, c, 0.8), q(b, c, 0.8), q(b, d, 0.8), q(a, d, 0.8)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(0.8));
  const dip = B.Y(...W(1.9, 10.2)); merdiven(B, W, { u0: a, u1: b, v0: d, ust: y(0.8), alt: dip, bas: 0.34, h: 0.19, renk: ['#8f949a', '#878c92'], alin: '#6c7076' });
  const demir = (u, v0, v1, h0, h1) => { const p = q(u, v0, h0 + 0.95), r = q(u, v1, h1 + 0.95); B.boru(p, r, 0.03, '#2c2c2e', { m: 4 }); const n = ince ? 7 : 2; for (let i = 0; i <= n; i++) { const v = v0 + ((v1 - v0) * i) / n, h = h0 + ((h1 - h0) * i) / n; B.boru(q(u, v, h), q(u, v, h + 0.95), i % n ? 0.012 : 0.03, '#2c2c2e', { m: 3 }); } B.engel.push([...W(u, v0), ...W(u, v1), 0.05]); };
  for (const u of [a + 0.08, b - 0.08]) { demir(u, c + 0.1, d, 0.8, 0.8); demir(u, d, d + 1.2, 0.8, 0.05); }
  demir(6, 7.45, 9.6, 0.2, 0.05);
  // siyah kapının iki basamağı
  { const R = cerceve(W(9.85, 14.1), ACI + 90); parca(B, yuz(W(9.85, 13), W(9.85, 15.2)), 0, 2.2, y(-0.5), y(0.5), TAS, 0.02, TIP.TAS); const g = B.Y(...R(0, 1.8)); cokgen(B, [[-1.1, 0], [1.1, 0], [1.1, 0.8], [-1.1, 0.8]].map(([u, v]) => { const w = R(u, v); return [w[0], y(0.5), w[1]]; }), '#8f949a', UST, TIP.MERMER); yuruAlan(B, R, [-1.1, -0.05, 1.1, 0.81], y(0.5)); merdiven(B, R, { u0: -1.1, u1: 1.1, v0: 0.8, ust: y(0.5), alt: g, bas: 0.34, h: 0.17 }); }
  LEV = { F: L[2], y: [y(2.3), y(3.15)] };
  bayrak(B, W(-1.5, 10.4), 6.2, 1, Math.atan2(W.U[1], W.U[0]));
}

function avlu(B) {
  const T = { duvar: '#a89f8e', ust: '#c6bfae', dh: 0.9, kal: 0.28, h: 1.7, demir: '#3a3f44', adim: 3, ince: false };
  tel(B, [W(-11.6, -11), W(-11.6, 24.6), G(-3.65, 0)], T); tel(B, [G(3.65, 0), W(19.6, 18.8), W(19.6, 16.4)], T);
  for (const s of [-3.65, 3.65]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#a89f8e', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.75, -0.32), G(5.4, -2.6)); kanat(B, G(-5.4, -2.6), G(-3.75, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10], 0.36, '#84796a');
}

const tabela = () => ({ F: LEV.F, s: [5.4, 7.2], y: LEV.y, o: 0.08, px: [360, 170], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#b42f7c', 0, 0, w, h); dolgu(g, '#f6eef2', 12, 12, w - 24, h - 24); g.strokeStyle = '#b42f7c'; g.lineWidth = 6; g.beginPath(); g.arc(56, h / 2, 30, 0, 7); g.stroke(); const r = '#8a1f5c'; yazi(g, 'AĞRI - PATNOS', 222, 38, 24, r, { en: 240 }); yazi(g, 'KARTANESİ', 222, 84, 46, r, { en: 240 }); yazi(g, 'ANAOKULU', 222, 130, 40, r, { en: 240 }); } });
export const kartanesiKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_kartanesi', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_kartanesi', O, zemin, [tabela()], { mobil, boy: 256 }); };
export const KARTANESI_OLCU = { TABAN, YURU: [[W(2, 18), W(1.9, 12), W(1.9, 9), W(1.9, 8)], [W(2, 18), W(6, 14), W(8, 14.1), W(9.3, 14.1)], [W(2, 18), W(-8, 12)]] };
