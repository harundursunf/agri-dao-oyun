// Cengiz Çıkrık İlkokulu - Ortaokulu (Patnos, Fatih Sultan Mehmet Cd.): taş subasmanlı krem üç katlı okul, turkuaz tabelalı kapı; kuzeyinde lacivert-sarı spor salonu (kodla çizim).
//   CENGIZCIKRIK_YER | cengizcikrikVeri(sehir): dunyaKur'dan önce | cengizcikrikBos(x, z) | cengizcikrikKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan çekilmiş fotoğraf (iletisim/kurumlar/foto-patnos/cengizcikrik.jpg); yer ve taban uydudan (Esri 2025, Bing) ve oyundaki bina kutularından (±3 m). Perde ve insanlar çizilmedi; salon yazısız.
// TAHMİN: doğu, güney ve kuzey yüzler, salonun yan ve arka yüzleri, baca ve damın yeri, bahçe teli, araba kapısı, ağaçlar.
import { bolumKur, cerceve, duvarlar, camKapi, parca, tekPencere, kirma, yuz, dunya, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { tel, kanat, rampa, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-1566.5, 117], ACI = 82, W = cerceve(O, ACI); // u güneye (fotoğrafta sağa), v batıya (avluya)
const G = cerceve([-1583, 142.8], -14); // güney telindeki araba kapısı, +v caddeye
const U0 = -16, U1 = 18, EN = 10, SUB = 0.9, KH = 3.4, SA = SUB + 3 * KH + 0.3;
const SR = [-34.5, -13, -18.8, 10]; // spor salonu (yerel dikdörtgen)
const KREM = '#ded1bc', TAS = '#a39781', CERCEVE = '#eef0ec', DAM = '#8c9294', ALIN = '#e4e0d4', LACI = '#263a7c', SARI = '#c99a2c', TURKUAZ = '#2f9fc4';
const PL = [[U0, EN], [U1, EN], [U1, -EN], [U0, -EN]]; // yüz sırası: 0 batı (avlu), 1 güney ucu, 2 doğu, 3 kuzey ucu
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), salon: dunya(W, SR) };
const KAMPUS = [[-1601, 86], [-1581, 82.5], [-1555, 78.5], [-1551.5, 135], [-1574, 140], [-1589.2, 144.2], [-1589.2, 101], [-1601, 101]];
const AVLU = [[-1600.5, 87], [-1581.5, 85], [-1575, 103], [-1573.5, 136], [-1588.7, 143.5], [-1588.7, 100.5], [-1600.5, 100.5]];
const AGAC = [[-1551, 90, 0, 11], [-1550, 101, 0, 12], [-1549.5, 113, 0, 10.5], [-1549, 124, 0, 11.5]];
export const CENGIZCIKRIK_YER = [{ x: -1575, z: 112, r: 46 }];
export const cengizcikrikBos = (x, z) => icinde(x, z, KAMPUS);
export function cengizcikrikVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosCengizcikrik) return 0; const n = yerAc(sehir, 'cengizcikrik', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, cengizcikrikBos); duvarKes(sehir, cengizcikrikBos, 2.8);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, [G(0, 5.2), G(0, -1)], 5.5, 'servis', { kose: 2 }); sehir.patnosCengizcikrik = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 13)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, TABAN.ana, y(-1.5), SA + 1.5, KREM, { borusuz: true });
  const pen = { stil: 1, cerceve: CERCEVE, sove: CERCEVE };
  const cam = (F, s, k) => { tekPencere(B, F, s, y(SUB + k * KH + 0.95), 1.65, 1.9, pen);
    if (!k && !B.mobil) { for (let i = -2; i <= 2; i++) { const a = F.P(s + i * 0.34, 0, 0.11); B.boru([a[0], y(SUB + 0.95), a[2]], [a[0], y(SUB + 2.85), a[2]], 0.012, '#8f8f8c', { m: 3 }); } for (const h of [1.5, 2.3]) { const a = F.P(s - 0.82, 0, 0.11), b = F.P(s + 0.82, 0, 0.11); B.boru([a[0], y(SUB + h), a[2]], [b[0], y(SUB + h), b[2]], 0.012, '#8f8f8c', { m: 3 }); } } };
  L.forEach((F, i) => {
    parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(SUB), TAS, 0.06, TIP.TAS); parca(B, F, -0.04, F.L + 0.04, y(SA - 0.2), y(SA), ALIN, 0.08);
    for (const h of [SUB + KH + 0.2, SUB + 2 * KH + 0.2]) parca(B, F, 0, F.L, y(h), y(h + 0.1), '#c6b99c', 0.03);
    const S = i === 0 ? Array.from({ length: 12 }, (_, k) => 7 + k * 2.25) : i === 2 ? Array.from({ length: 12 }, (_, k) => 3 + k * 2.55) : [3.2, 5.5, 14.5, 16.8];
    S.forEach((s, j) => { for (let k = 0; k < 3; k++) if (!(i === 0 && k === 0 && j < 2)) cam(F, s, k); });
  });
  kirma(B, W, [U0, -EN, U1, EN], y(SA + 0.05), 0.8, 1.9, DAM, ALIN, '#d9d4c9');
  for (const [u, v] of [[-8, 4], [9, 3]]) B.kutu(...W(u, v), 0.45, 0.45, y(SA + 0.4), y(SA + 2.5), '#c9b48f', { U: W.U });
  for (let u = -12; u <= -5; u += 1) B.boru(q(u, EN - 0.4, SA + 0.1), q(u, EN - 0.4, SA + 0.85), 0.025, '#9a4a40', { m: 3 });
  B.boru(q(-12, EN - 0.4, SA + 0.85), q(-5, EN - 0.4, SA + 0.85), 0.03, '#9a4a40', { m: 3 });
  // ---- giriş kapısı ve basamak ----
  const ON = L[0], ks = 8.1 - 0.0;
  camKapi(B, ON, ks - 1.5, ks + 1.5, y(0.15), y(SUB + 2.75), { cerceve: '#d9dcda', kanat: 0.75, o: 0.1 });
  B.kutu(...W(U0 + ks, EN + 0.6), 2, 0.6, y(-0.4), y(0.14), '#b4b0a6', { U: W.U });
  LEV = { F: yuz(W(U0 + ks - 2.15, EN + 0.16), W(U0 + ks + 2.15, EN + 0.16)), y: [y(SUB + 2.95), y(SUB + 4.3)] };
  // bayrak direkleri
  for (const u of [-13.6, -12.2]) { const p = W(u, EN + 2.2), g = B.Y(...p); B.boru([p[0], g - 0.1, p[1]], [p[0], g + 9, p[1]], 0.045, '#d5d8da', { m: 4 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.08]); }

  // ---- spor salonu: lacivert duvar, ortada sarı bölüm ve kapı (yazısız) ----
  { const S = duvarlar(B, TABAN.salon, y(-1), 7.6, LACI, { borusuz: true }), F = S[1].n[0] < -0.9 ? S[1] : S.reduce((a, b) => (b.n[0] < a.n[0] ? b : a)); // F: avluya (batıya) bakan yüz
    parca(B, F, F.L * 0.27, F.L * 0.73, y(0), y(6.55), SARI, 0.03);
    for (const G1 of S) parca(B, G1, -0.04, G1.L + 0.04, y(6.45), y(6.6), '#b9bec4', 0.08);
    camKapi(B, F, F.L / 2 - 0.9, F.L / 2 + 0.9, y(0.05), y(2.35), { cerceve: '#3c4c86', kanat: 0.9, o: 0.09 });
    for (const s of [2.2, F.L - 3.6, F.L - 1.8]) tekPencere(B, F, s, y(0.95), 1, 0.8, pen);
    tekPencere(B, F, F.L - 2.2, y(4.3), 2, 0.9, pen); tekPencere(B, F, 2, y(4.3), 1, 0.9, pen);
    kirma(B, W, SR, y(6.6), 0.35, 1.4, '#aeb4b8', '#c3c8cb'); }
}

function avlu(B) {
  const T = { duvar: '#9d9280', ust: '#b9ae9a', dh: 0.8, kal: 0.3, h: 1.75, demir: '#3a3f44', adim: 3.2, ince: false };
  tel(B, [G(3.35, 0), KAMPUS[4], KAMPUS[3], KAMPUS[2], KAMPUS[1], KAMPUS[0], KAMPUS[7], KAMPUS[6], G(-3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#9d9280', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.2, -0.45)); kanat(B, G(-6.2, -0.45), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -0.8, -3.75, -8]);
}

const levhalar = () => [
  { F: LEV.F, s: [0, 4.3], y: LEV.y, o: 0.02, px: [640, 200], isiksiz: true, ciz: (g, w, h) => { dolgu(g, TURKUAZ, 0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); g.beginPath(); g.arc(70, h / 2, 46, 0, 7); g.stroke(); yazi(g, 'CENGİZ ÇIKRIK', 376, 96, 66, '#ffffff', { en: w - 160 }); yazi(g, 'İLKOKULU - ORTAOKULU', 376, 160, 38, '#ffffff', { en: w - 160 }); } },
];
export const cengizcikrikKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_cengizcikrik', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_cengizcikrik', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const CENGIZCIKRIK_OLCU = { TABAN, YURU: [[G(0, -3), [-1582, 125], W(U0 + 8.1, 16), W(U0 + 8.1, 11.6)], [[-1582, 125], [-1582.5, 96]]] };
