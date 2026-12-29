// Sütlüpınar İlkokulu (Patnos, Zorlu Cd.): açık pembe iki katlı okul, kiremit kırmızısı düşey çubuklar, küçük sundurmalı beyaz çift kapı, mavi-beyaz tabela, somon sac dam (kodla çizim).
//   SUTLUPINAR_YER | sutlupinarVeri(sehir): dunyaKur'dan önce | sutlupinarBos(x, z) | sutlupinarKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan yüksekten çekilmiş fotoğraf (iletisim/kurumlar/foto-patnos/sutlupinar.jpg); yer ve taban uydudan (Esri 2025, Bing) ve oyundaki bina kutusundan (±3 m). Öğrenciler çizilmedi.
// TAHMİN: güney, doğu ve batı yüzler, baca ve çanağın yeri, bahçe teli, araba kapısı, ağaçlar; 2025 uydusunda yıkık görünen eski yapı (g-kuzey-8-189) kaldırıldı, yeri boş avlu.
import { bolumKur, cerceve, duvarlar, camKapi, parca, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [456, -919.5], ACI = 204.8, W = cerceve(O, ACI); // u batıya (fotoğrafta sağa), v kuzeye (avluya)
const G = cerceve([483.2, -930.5], -70.4); // doğu telindeki araba kapısı, +v caddeye
const YB = 17, EN = 10.3, SUB = 0.8, KH = 3.4, SA = SUB + 2 * KH + 0.3, KU = -1.2; // KU: giriş kapısının ortası
const PEMBE = '#d9bdb4', KIRMIZI = '#8f463c', DAM = '#a9654d', ALIN = '#8c453b', ETEK = '#c3aaa0', CERCEVE = '#e8eae9', TAS = '#b9ae9d';
const PL = [[-YB, EN], [YB, EN], [YB, -EN], [-YB, -EN]]; // yüz sırası: 0 kuzey (avlu), 1 batı ucu, 2 güney, 3 doğu ucu
const TABAN = { ana: PL.map(([u, v]) => W(u, v)) };
// kuzeydoğudaki yeni bina (g-kuzey-8-229) ve batıdaki küçük yapı kampüsün dışında
const KAMPUS = [[423, -962], [437, -961], [451, -991], [460, -993], [470, -972], [459.5, -949], [482, -940], [486, -938.5], [480.3, -922.5], [475.5, -920.5], [466, -903.5], [436, -918], [428, -922]];
const AGAC = [[428, -930, 0, 10], [429, -948, 0, 11.5], [433, -958, 1, 6], [455, -986, 2, 5.5]];
export const SUTLUPINAR_YER = [{ x: 455, z: -944, r: 52 }];
export const sutlupinarBos = (x, z) => icinde(x, z, KAMPUS);
export function sutlupinarVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosSutlupinar) return 0; const n = yerAc(sehir, 'sutlupinar', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, sutlupinarBos); duvarKes(sehir, sutlupinarBos, 2);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  sehir.mahalleAgac = [...(sehir.mahalleAgac ?? []).filter(([x, z]) => !sutlupinarBos(x, z)), ...AGAC]; // eski mahalle ağaçları avlunun ortasında kalıyordu
  yolEkle(sehir, [G(0, 4.6), G(0, -1)], 5.5, 'servis', { kose: 2 }); sehir.patnosSutlupinar = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(KU, 16)), y = (h) => zt + h;
  const L = duvarlar(B, TABAN.ana, y(-1.5), SA + 1.5, PEMBE, { borusuz: true });
  const pen = { stil: 1, cerceve: CERCEVE, sove: '#5d6266' };
  const cam = (F, s, k) => tekPencere(B, F, s, y(SUB + k * KH + 0.85), 1.7, 1.95, pen);
  const cubuk = (F, s) => parca(B, F, s - 0.14, s + 0.14, y(0.35), y(SA - 0.2), KIRMIZI, 0.09);
  L.forEach((F, i) => {
    parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(0.5), ETEK, 0.04); parca(B, F, -0.04, F.L + 0.04, y(SA - 0.2), y(SA), ALIN, 0.07);
    if (i === 0) {
      const s = (u) => u + YB;
      for (const u of [-11.8, -8.7, -5.5, -2.5, 0.5, 3.5, 6.5, 9.4, 12.3, 15.1]) cam(F, s(u), 1);
      for (const u of [-11.8, -8.7, -5.5, 3.5, 6.5, 9.4]) cam(F, s(u), 0);
      tekPencere(B, F, s(15.4), y(SUB + 1.6), 0.8, 0.8, pen);
      for (const u of [-13.4, -7.1, 5, 11]) cubuk(F, s(u));
      parca(B, F, s(KU) - 0.14, s(KU) + 0.14, y(SUB + 3.6), y(SA - 0.2), KIRMIZI, 0.09);
    } else {
      const n = i === 2 ? 10 : 5, a = F.L / n;
      for (let j = 0; j < n; j++) for (let k = 0; k < 2; k++) cam(F, a * (j + 0.5), k);
      for (let j = i === 2 ? 2 : 1; j < n; j += 2) cubuk(F, a * j);
    }
  });
  kirma(B, W, [-YB, -EN, YB, EN], y(SA + 0.05), 1, 2.8, DAM, ALIN, '#d9d4c9');
  B.kutu(...W(-9, -2), 0.5, 0.4, y(SA + 1.4), y(SA + 3.7), '#8d8780', { U: W.U });
  { const p = W(-11.5, 0), g = y(SA + 2.8); B.boru([p[0], g - 0.6, p[1]], [p[0], g + 1.1, p[1]], 0.05, '#c9ccce', { m: 4 }); B.kutu(...W(-11.5, 0.15), 0.55, 0.05, g + 0.6, g + 1.6, '#b9bdc0', { U: W.U, alt: true }); }

  // ---- giriş: beyaz çift kapı, küçük kırmızı sundurma, sahanlık, basamaklar ----
  const ON = L[0], ks = KU + YB;
  camKapi(B, ON, ks - 2.3, ks + 2.3, y(SUB), y(SUB + 2.35), { cerceve: '#eeeeea', kanat: 1.15 });
  B.kutu(...W(KU, EN + 0.65), 3.3, 0.65, y(SUB + 3.35), y(SUB + 3.48), ALIN, { U: W.U, alt: true }); B.kutu(...W(KU, EN + 0.45), 3.2, 0.45, y(SUB + 3.48), y(SUB + 3.7), '#96503f', { U: W.U });
  LEV = { F: { u0: KU - 2.45, v: EN + 0.13 }, y: [y(SUB + 2.4), y(SUB + 3.32)] };
  const D = 1.6, v0 = EN + D;
  B.kutu(...W(KU, EN + D / 2), 2.9, D / 2, y(-0.8), y(SUB - 0.01), '#8f8c86', { U: W.U }); yuruAlan(B, W, [KU - 2.9, EN - 0.05, KU + 2.9, v0 + 0.01], y(SUB));
  merdiven(B, W, { u0: KU - 3.3, u1: KU + 3.3, v0, ust: y(SUB), alt: B.Y(...W(KU, v0 + 1.6)), bas: 0.36, h: 0.165 });
  for (const u of [KU - 3.3, KU + 3.3]) { const p = W(u, EN + 0.55); B.kutu(...p, 0.38, 0.55, y(-0.5), y(SUB + 0.75), TAS, { U: W.U }); B.engel.push([...W(u, EN), ...W(u, EN + 1.05), 0.36]); }
  // ---- duvar dibi projektörleri ve bayrak direği ----
  for (const u of [KU - 3.9, KU + 3.9]) parca(B, ON, u + YB - 0.25, u + YB + 0.25, y(SUB + 3.2), y(SUB + 3.55), '#4d5054', 0.2);
  { const p = W(8, EN + 2.4), g = B.Y(...p); B.boru([p[0], g - 0.1, p[1]], [p[0], g + 5.8, p[1]], 0.045, '#d5d8da', { m: 4 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.08]); bayrak(B, p, 5.8, 1.3, Math.atan2(W.U[1], W.U[0])); }
}

function avlu(B) {
  const T = { duvar: '#b3a795', ust: '#cbc0ae', dh: 0.9, kal: 0.3, h: 1.75, demir: '#4a4f54', adim: 3.2, ince: false };
  tel(B, [G(3.35, 0), KAMPUS[7], KAMPUS[6], KAMPUS[5], KAMPUS[4], KAMPUS[3], KAMPUS[2], KAMPUS[1], KAMPUS[0], KAMPUS[12], KAMPUS[11], KAMPUS[10], KAMPUS[9], KAMPUS[8], G(-3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#b3a795', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.2, -0.45)); kanat(B, G(-6.2, -0.45), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -0.8, -3.75, -8]);
}

const levhalar = () => {
  const { u0, v } = LEV.F, a = W(u0, v), F = { a, b: W(u0 + 4.9, v), L: 4.9, n: [W.V[0], 0, W.V[1]], d: [W.U[0], W.U[1]], P: (s, y, o = 0) => [a[0] + W.U[0] * s + W.V[0] * o, y, a[1] + W.U[1] * s + W.V[1] * o] };
  return [{ F, s: [0, 4.9], y: LEV.y, o: 0.04, px: [800, 150], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#f2f3f1', 0, 0, w, h); g.strokeStyle = '#1f7ab8'; g.lineWidth = 16; g.strokeRect(0, 0, w, h); g.strokeStyle = '#b3373c'; g.lineWidth = 6; g.beginPath(); g.arc(76, h / 2, 46, 0, 7); g.stroke(); const r = '#15233f'; yazi(g, 'AĞRI/PATNOS', 140, 32, 24, r, { hiza: 'left' }); yazi(g, 'SÜTLÜPINAR', 450, 84, 58, r, { en: w - 190 }); yazi(g, 'İLKOKULU', 450, 134, 52, r, { en: w - 190 }); } }];
};
export const sutlupinarKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_sutlupinar', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_sutlupinar', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const SUTLUPINAR_OLCU = { TABAN, YURU: [[G(0, -3), [468, -936], W(KU, 17), W(KU, 11)], [[468, -936], [446, -955], [452, -980]]] };
