// Patnos Atatürk İlkokulu ve Ortaokulu (Van Bulvarı): L biçimli, iki katlı, beyaz duvarlı, kırmızı kuşaklı, vişne damlı okul; iç köşede pahlı camlı giriş (kodla çizim).
//   PATNOSATATURK_YER | patnosataturkVeri(sehir): dunyaKur'dan önce | patnosataturkBos(x, z) | patnosataturkKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: güneydoğu avludan iki cephe fotoğrafı (iletisim/kurumlar/foto-patnos/patnosataturk-1.jpg, -2.jpg); yer ve taban uydudan (Bing ve Esri, ±2 m).
// TAHMİN: batı (sokak), kuzey, doğu ve güney dış yüzler (ön cephenin düzeniyle), duvar boyları, bahçe duvarı, araba kapısının yeri, çöp ve direk yerleri.
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, bayrak, icinde, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { tel, kanat, rampa, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-362, -790.5], ACI = 7.5, W = cerceve(O, ACI), UST = [0, 1, 0]; // u doğuya, v güneye (avluya)
const G = cerceve(W(35, 58), ACI); // güney duvarındaki araba kapısı, +v bulvara
const DUVAR = '#d6d0bf', KIRMIZI = '#98493f', DAM = '#94393e', ALIN = '#d9d4c4', CERCEVE = '#e8eae9', MAVI = '#4b6584';
const SA = 7.4; // saçak altı
// yüz sırası: 0 batı kanadın güney ucu, 1 batı kanadın avlu yüzü, 2 pahlı giriş, 3 kuzey kanadın avlu yüzü, 4 doğu ucu, 5 kuzey, 6 batı
const PL = [[0, 48], [18, 48], [18, 21.5], [21.5, 18], [50, 18], [50, 0], [0, 0]];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)) };
const KAMPUS = [W(-0.8, -1.5), W(52, -1.5), W(52, 58), W(-0.8, 58)];
const AVLU = [W(17.8, 17.8), W(50.5, 17.8), W(50.5, 57), W(17.8, 57)];
const YOL = [G(0, 15), G(0, -3)];
const AGAC = [[39.6, 53.8, 1, 5.7], [30.1, 53, 0, 8], [22, 53, 1, 4.8], [47.5, 55, 1, 5.5], [6, 54, 1, 6], [-0, 52, 1, 5]].map(([u, v, t, h]) => [...W(u, v), t, h]);
export const PATNOSATATURK_YER = [{ x: -337, z: -760, r: 48 }];
export const patnosataturkBos = (x, z) => icinde(x, z, KAMPUS);
export function patnosataturkVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosPatnosataturk) return 0; const n = yerAc(sehir, 'patnosataturk', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, patnosataturkBos); duvarKes(sehir, patnosataturkBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => a.map((v) => Math.round(v * 100) / 100)));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.patnosPatnosataturk = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(30, 30)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(-1), SA + 1, DUVAR, { borusuz: true });
  const pen = { stil: 1, cerceve: CERCEVE, sove: CERCEVE }, P = [1.25, 4.6], PW = 1.5, PH = 1.75; // kat döşemesinden pencere altı
  // bir pencere; zemin katta demir parmaklık
  const cam = (F, s, k) => { tekPencere(B, F, s, y(P[k]), PW, PH, pen); if (!k && ince) { for (let i = 1; i < 5; i++) parca(B, F, s - PW / 2 + (PW * i) / 5 - 0.015, s - PW / 2 + (PW * i) / 5 + 0.015, y(P[0]), y(P[0] + PH), '#4a4f55', 0.08); parca(B, F, s - PW / 2, s + PW / 2, y(P[0] + 0.85), y(P[0] + 0.89), '#4a4f55', 0.085); } };
  const cift = (F, s) => { for (const t of [-0.87, 0.87]) for (const k of [0, 1]) cam(F, s + t, k); };
  L.forEach((F, i) => { if (i !== 2) parca(B, F, -0.04, F.L + 0.04, y(-1), y(1.12), KIRMIZI, 0.035); });
  // batı kanadın avlu yüzü: solda girintili kırmızı kapı ve üstünde tek pencere, sonra dört çift
  { const F = L[1]; parca(B, F, 0.7, 4.3, y(0), y(3.35), KIRMIZI, 0.045); camKapi(B, F, 1.9, 3.1, y(0.1), y(2.5), { cerceve: CERCEVE, kanat: 1.2 }); cam(F, 2.5, 1); for (const s of [7.6, 12.7, 17.8, 22.9]) cift(F, s); }
  // kuzey kanadın avlu yüzü: dört çift, sağ uçta tek pencere ve beyaz kapı
  { const F = L[3]; for (const s of [3.4, 8.9, 14.4, 19.9]) cift(F, s); cam(F, 26, 1); parca(B, F, 25.35, 26.65, y(0.05), y(2.55), '#e3e4e0', 0.06); if (ince) parca(B, F, 25.75, 26.25, y(1.5), y(2.2), '#57616b', 0.075); }
  // dış yüzler (TAHMİN)
  for (const [i, ss] of [[0, [4.5, 13.5]], [4, [4.5, 13.5]], [5, [4.5, 11, 17.5, 24, 30.5, 37, 45]], [6, [5, 12, 19, 26, 33, 40, 45]]]) for (const s of ss) for (const k of [0, 1]) tekPencere(B, L[i], s, y(P[k]), PW, PH, pen);
  // pahlı giriş: altta mavi çerçeveli kapı, üstte geniş camlı bölüm
  { const F = L[2], l = F.L; parca(B, F, 0, l, y(-1), y(0.12), '#8d8a83', 0.06); parca(B, F, 0.1, l - 0.1, y(0.12), y(3.2), MAVI, 0.03);
    camKapi(B, F, 0.25, 1.4, y(1.5), y(3.05), { cerceve: MAVI, kanat: 0.55 }); camKapi(B, F, l - 1.4, l - 0.25, y(1.5), y(3.05), { cerceve: MAVI, kanat: 0.55 });
    parca(B, F, 1.55, l - 1.55, y(0.12), y(2.75), '#15181b', 0.06); camKapi(B, F, 1.55, l - 1.55, y(2.75), y(3.15), { cerceve: MAVI, kanat: 0.6 });
    camKapi(B, F, 0.25, l - 0.25, y(4.15), y(6.9), { cerceve: CERCEVE, kanat: 0.75 }); if (ince) parca(B, F, 0.25, l - 0.25, y(6.05), y(6.13), CERCEVE, 0.085);
    LEV = { F, y: [y(3.25), y(4.08)] };
    const s = F.P(l / 2, 0, 0.5); B.kutu(s[0], s[2], l / 2 - 0.3, 0.5, y(-0.5), y(0.1), '#aaa69c', { U: F.d }); }
  // saçak altı silmesi ve dam
  for (const F of L) parca(B, F, -0.03, F.L + 0.03, y(SA - 0.16), y(SA), ALIN, 0.05);
  [[0, 0, 50, 18], [0, 0, 18, 48]].forEach((r, i) => kirma(B, W, r, y(SA + 0.05 + i * 0.02), 0.6, 2.6, DAM, ALIN));
  cokgen(B, [q(18, 22, SA + 0.1), q(22, 18, SA + 0.1), q(15, 15, SA + 2.4)], DAM, UST); // pahın üstü
  if (ince) { const d = q(30, 9, SA); B.boru([d[0], d[1], d[2]], [d[0], y(SA + 5.6), d[2]], 0.035, '#8f9396', { m: 4 }); }
}

function avlu(B) {
  const T = { duvar: '#b9b2a4', ust: '#cdc6b8', dh: 0.75, kal: 0.26, h: 1.75, demir: '#3a4146', adim: 3.2, ince: false };
  tel(B, [G(-3.35, 0), W(-0.8, 58), W(-0.8, -1.5), W(52, -1.5), W(52, 58), G(3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#b9b2a4', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.3, -0.45)); kanat(B, G(-6.3, -0.45), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10]);
  // bayrak direği
  { const p = W(27, 21.5); bayrak(B, p, 7.6, 0.8, 0.3); B.engel.push([...p, p[0] + 0.01, p[1], 0.75]); }
}

const levhalar = () => [
  { F: LEV.F, s: [0.05, 4.9], y: LEV.y, o: 0.11, px: [896, 152], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#1f3f7a', 0, 0, w, h); for (const [x, ad] of [[0, 'İLKOKULU'], [w / 2, 'ORTAOKULU']]) { g.strokeStyle = '#eef0f2'; g.lineWidth = 6; g.beginPath(); g.arc(x + 62, h / 2, 44, 0, 7); g.stroke(); yazi(g, 'ATATÜRK', x + 280, 48, 56, '#f4f5f6', { en: 310 }); yazi(g, ad, x + 280, 108, 56, '#f4f5f6', { en: 310 }); } } },
];
export const patnosataturkKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_patnosataturk', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_patnosataturk', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const PATNOSATATURK_OLCU = { TABAN, YURU: [[G(0, -8), W(22, 24), W(20.8, 20.8)], [W(22, 24), W(20.5, 45)], [W(22, 24), W(44, 21)]] };
