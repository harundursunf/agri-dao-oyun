// Mehmet Akif Ersoy Ortaokulu (Doğubayazıt, Yeni Mahalle): mavi üst kat, lila alt kat, öne çıkan üst giriş kütlesi olan iki katlı okul (kodla çizim).
//   MEHMETAKIF_YER | mehmetakifVeri(sehir): dunyaKur'dan önce | mehmetakifBos(x, z) | mehmetakifKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: ön cephe fotoğrafı (iletisim/kurumlar/foto-dogubayazit/mehmetakif.jpg); yer ve taban uydudan (Bing, Esri) ve oyundaki g-yeni-mahalle-29 tabanından (±2 m). Yerleşkedeki öbür iki yapı olduğu gibi kalır.
// TAHMİN: güneydeki uzun yapının bu cephe olduğu (yüzü kuzeye, avluya); doğu, batı, güney yüzler; fotoğraf dışında kalan pencereler; çatının biçimi; boyutlar fotoğraf oranından.
import { bolumKur, cerceve, dunya, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, bayrak, basamak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { doguMi, yuvarla, yolEkle, rampa } from './okul-ortak.js';

const O = [-4592.95, -4505.45], ACI = 173.3, W = cerceve(O, ACI), UST = [0, 1, 0]; // u batıya (fotoğrafta sağa), v kuzeye (avluya)
const MAVI = '#8ba3c4', LILA = '#b9a8ba', AK = '#d6d7d5', DAM = '#8e5c48', ALIN = '#d2d3d0', KOYU = '#3b3432';
const U = 17.6, V = 7.65, KH = 3.5, SA = 6.8, E = 2.6, EV = V + 1; // yarı boy, yarı en, kat, saçak; girişin yarı eni ve ön yüzü
const TABAN = { ana: dunya(W, [-U, -V, U, V]) };
const KOSE = dunya(W, [-U - 0.8, -V - 0.8, U + 0.8, EV + 0.3]);
const AVLU = [[-4619, -4526.5], [-4553, -4530], [-4553, -4492.5], [-4617, -4486]];
const G = cerceve([-4552, -4532.8], -90), YOL = [G(0, 6.5), G(0, 0), G(0, -3)]; // doğu duvarındaki açıklık: +v sokağa
export const MEHMETAKIF_YER = [{ x: -4593, z: -4505, r: 25 }];
export const mehmetakifBos = (x, z) => x > -4625 && x < -4560 && z > -4525 && z < -4485 && icinde(x, z, KOSE);
export function mehmetakifVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguMehmetakif) return 0; const n = yerAc(sehir, 'mehmetakif', TABAN, { sil: [O], temiz: [KOSE] }); duvarAyikla(sehir, mehmetakifBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(AVLU), t: 'otopark' }); yolEkle(sehir, YOL, 5, 'servis', { kose: 2 }); sehir.doguMehmetakif = true; return n;
}

let LEV = null;
function yapi(B) {
  rampa(B, G, [-2.5, 2.5, -2.8, -5.5, -10]);
  const zt = B.Y(...W(0, 9)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, [[-U, V], [U, V], [U, -V], [-U, -V]].map(([u, v]) => W(u, v)), y(0), SA, MAVI, { borusuz: true });
  const pen = { stil: 1, sove: '#e8eae9', cerceve: '#e8eae9' }, w = 1.2, h = 1.45;
  L.forEach((F, i) => {
    parca(B, F, 0, F.L, y(-1.2), y(2.5), LILA, 0.012);
    if (i) { const n = Math.floor((F.L - 0.8) / 2.4), pay = (F.L - n * 2.4) / 2; for (let j = 0; j < n; j++) for (const a of [0.9, 4.4]) tekPencere(B, F, pay + 2.4 * (j + 0.5), y(a), w, h, pen); }
  });
  // ön yüz: fotoğraftaki ikili pencereler; girişin sağında duvar boş
  const F = L[0], SOL = [-3.35, -4.75, -6.5, -7.9, -9.65, -11.05, -12.8, -14.2, -15.9], SAG = [10.2, 11.6, 13.7, 15.1];
  for (const u of [...SOL, ...SAG]) {
    const s = u + U; tekPencere(B, F, s, y(0.9), w, h, pen); tekPencere(B, F, s, y(4.4), w, h, pen);
    if (ince) { for (let k = -2; k <= 2; k++) parca(B, F, s + k * 0.27 - 0.018, s + k * 0.27 + 0.018, y(0.85), y(2.4), AK, 0.11); for (const a of [0.95, 1.45, 2.25]) parca(B, F, s - 0.62, s + 0.62, y(a), y(a + 0.035), AK, 0.12); }
  }
  // giriş: parmaklıklı kapı ve üst ışığı
  camKapi(B, F, U - 0.95, U + 0.95, y(0.2), y(2.95), { cerceve: '#e8eae9', kanat: 0.63, o: 0.05 });
  if (ince) { for (let s = -0.8; s <= 0.81; s += 0.2) parca(B, F, U + s - 0.012, U + s + 0.012, y(0.2), y(2.95), AK, 0.1); for (const a of [1.2, 2.2, 2.3]) parca(B, F, U - 0.95, U + 0.95, y(a), y(a + 0.06), AK, 0.11); }
  basamak(B, F, U, 1.6, 1.5, y(0.2));
  // öne çıkan üst kütle (tabela ve iki pencere) ve kendi düz saçağı
  const ON = yuz(W(-E, EV), W(E, EV));
  for (const K of [ON, yuz(W(-E, V), W(-E, EV)), yuz(W(E, EV), W(E, V))]) parca(B, K, 0, K.L, y(3.15), y(7.55), MAVI, 0);
  cokgen(B, [q(-E, V, 3.15), q(E, V, 3.15), q(E, EV, 3.15), q(-E, EV, 3.15)], '#66799a', [0, -1, 0]);
  for (const u of [-0.85, 0.95]) tekPencere(B, ON, u + E, y(4.95), w, h, pen);
  B.kutu(...W(0, V + 0.35), E + 0.25, 0.95, y(7.55), y(7.82), AK, { U: W.U, alt: true, ustRenk: KOYU });
  B.kutu(...W(0, V + 0.35), E + 0.32, 1.02, y(7.82), y(7.9), KOYU, { U: W.U, alt: true });
  LEV = { F: ON, y: [y(3.5), y(4.82)] };
  // ön yüzü boydan geçen kablo
  if (ince) for (const [s0, s1] of [[0, U - E], [U + E, 2 * U]]) parca(B, F, s0, s1, y(4.18), y(4.21), KOYU, 0.05);
  kirma(B, W, [-U, -V, U, V], y(SA + 0.24), 0.55, 2.1, DAM, ALIN);
}

function avlu(B) {
  // boş büst kaidesi ve bayrak direği
  const p = W(-6.9, V + 1.5), g = B.Y(...p); B.kutu(...p, 0.6, 0.45, g - 0.3, g + 1.05, '#b8ac94', { U: W.U }); B.kutu(...p, 0.68, 0.53, g + 1.05, g + 1.16, '#c9c0aa', { U: W.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.7]);
  const d = W(-4.1, V + 1.8); bayrak(B, d, 7.3, 0.8, 1.9); B.engel.push([...d, d[0] + 0.01, d[1], 0.4]);
}

const levhalar = () => [
  { F: LEV.F, s: [0.22, 4.98], y: LEV.y, o: 0.06, px: [768, 214], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#4fa7c4', 0, 0, w, h); dolgu(g, '#eef0ee', 12, 12, w - 24, h - 24); g.strokeStyle = '#8a96a0'; g.lineWidth = 4; for (const r of [66, 46]) { g.beginPath(); g.arc(100, h / 2, r, 0, 7); g.stroke(); } const r = '#17191c'; yazi(g, 'AĞRI - DOĞUBAYAZIT', 440, 44, 38, r, { en: w - 230 }); yazi(g, 'MEHMET AKİF ERSOY', 468, 108, 60, r, { en: w - 210 }); yazi(g, 'ORTAOKULU', 340, 168, 58, r, { en: w - 230 }); } },
];
export const mehmetakifKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_mehmetakif', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_mehmetakif', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const MEHMETAKIF_OLCU = { TABAN, YURU: [[[-4556, -4532], W(-14, 17), W(0, 13), W(0, 8.6)]] };
