// Mimar Sinan Anadolu Lisesi (Patnos, Sarısu Mah. 703 Sk.): krem, ortası kahverengi bantlı dört katlı okul, sarı tabelalı ayaklı saçak, kuzeyde ikinci kol (kodla çizim).
//   MIMARSINAN_YER | mimarsinanVeri(sehir): dunyaKur'dan önce | mimarsinanBos(x, z) | mimarsinanKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun batıdaki avludan çekilmiş cephe fotoğrafı (iletisim/kurumlar/foto-patnos/mimarsinan.jpg); yer, taban, kanatlar uydudan (Bing, ±3 m).
// TAHMİN: kuzey kolun yüzleri ve katı, arka (doğu) ve uç yüzler, batıdaki araba kapısı (Bitlis yolundan), bahçe çiti, ağaçlar, rampanın ölçüsü.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, tekPencere, camKapi, parca, pano, cokgen, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, patnosMi, yuvarla, yolEkle, duvarKes, korkuluk } from './okul-ortak.js';

const O = [-1181, 2326], W = cerceve(O, 84), UST = [0, 1, 0]; // u güneye (fotoğrafta sağa), v batıya (avluya)
const G = cerceve([-1256, 2371], 90); // batıdaki araba kapısı, +v Bitlis yoluna
const KREM = '#cdbf9f', ALTKAT = '#d3ccba', KAHVE = '#8a706c', BEYAZ = '#e2e1dc', SARI = '#c8962f', DAM = '#84423a', ALIN = '#55302c', TAS = '#716c66';
const SUB = 1.2, KH = 3.3, SA = SUB + 4 * KH + 0.3, KULE = SA + 2.3;
// kütleler [u0, v0, u1, v1]: kuzey uç, orta, merdiven kulesi, güney uç, kuzey kol ve ucu
const KOL = [-62, 5, -42, 44], KOLUC = [-62, 36, -40, 47];
const PL = [[-33, -9], [-33, 12], [-19, 12], [-19, 8], [9, 8], [9, 7], [14, 7], [14, 15], [31, 15], [31, -9]];
const TERAS = [-8.6, 8, 9.2, 11.8];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), kol: dunya(W, KOL), koluc: dunya(W, [-62, 44, -40, 47]), teras: dunya(W, TERAS) };
const KAMPUS = [[-1256, 2367.8], [-1238, 2367.6], [-1238, 2350], [-1256, 2350], [-1256, 2259], [-1222, 2257], [-1186, 2253.5], [-1172, 2263], [-1167, 2285], [-1160, 2320], [-1155, 2345], [-1158, 2361], [-1212, 2361.5], [-1223, 2374.2], [-1256, 2374.2]];
const AVLU = [[-1234, 2292], [-1191, 2292], [-1196, 2360], [-1215, 2361], [-1224, 2373.6], [-1255.6, 2373.6], [-1255.6, 2368.2], [-1234, 2367]];
const YOL = [[-1265.1, 2371], G(0, -3)];
const AGAC = [...Array.from({ length: 9 }, (_, i) => [-1251, 2266 + i * 10, 2, 3.2 + (i % 3) * 0.4]), [-1243, 2304, 1, 4.6], [-1242, 2334, 1, 5]];
export const MIMARSINAN_YER = [{ x: -1204, z: 2314, r: 80 }];
export const mimarsinanBos = (x, z) => x > -1260 && x < -1150 && z > 2250 && z < 2378 && icinde(x, z, KAMPUS);
export function mimarsinanVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosMimarsinan) return 0; const n = yerAc(sehir, 'mimarsinan', TABAN, { sil: [[-1175, 2326], [-1212, 2276]], temiz: [KAMPUS] }); duvarAyikla(sehir, mimarsinanBos); duvarKes(sehir, mimarsinanBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.patnosMimarsinan = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 17)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const pen = { stil: 1, sove: BEYAZ };
  const GENIS = { ...pen, P: 2.7, w: 1.5, h: 1.8, kh: KH, alt: 0.9 }, DAR = { ...pen, P: 2.2, w: 0.9, h: 1.6, kh: KH, alt: 1 };
  // yüz: krem gövde, zemin kat açık, iki kat kahverengi; altta koyu subasman
  const bant = (F, kat = 4) => { pano(B, F, 0, F.L, y(SUB), y(SUB + KH + 0.35), ALTKAT, 0.012); pano(B, F, 0, F.L, y(SUB + KH + 0.35), y(SUB + (kat - 1) * KH + 0.35), KAHVE, 0.016); parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(SUB), TAS, 0.04, TIP.TAS); };
  const pencereler = (F, P, kat = 4, ek = {}) => { const n = Math.max(1, Math.floor((F.L - 0.4) / P.P)); izgara(B, F, { ...P, n, pay: (F.L - n * P.P) / 2, kat, ...ek }); };
  const kose = (F) => { for (const [a, b] of [[0, 0.22], [F.L - 0.22, F.L]]) parca(B, F, a, b, y(SUB), y(SA), BEYAZ, 0.045); };
  // ana gövde
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(SUB), SA - SUB, KREM, { borusuz: true });
  L.forEach((F, i) => {
    if (i === 5 || i === 6) return; // kule yüzü ve güney ucun kuzey yanı aşağıda
    bant(F);
    if (i === 3) { const s = (u) => u + 19; izgara(B, F, { ...GENIS, n: 10, pay: (F.L - 27) / 2, kat: 4, atla: (x, k) => !k && (Math.abs(x - s(-3.4)) < 1.5 || Math.abs(x - s(2.3)) < 1.5) }); }
    else if (i === 1) pencereler(F, { ...DAR, P: 4 });
    else if (F.L > 3.5) pencereler(F, GENIS);
  });
  bant(L[5]); pencereler(L[5], DAR); bant(L[6]); pencereler(L[6], DAR);
  for (const i of [1, 3, 7]) kose(L[i]);
  // merdiven kulesi: saçaktan yukarı çıkan parça
  { const K = duvarlar(B, dunya(W, [9.3, -6, 14, 6.7]), y(SA), KULE - SA, KREM, { borusuz: true }); B.engel.length -= 4; for (const F of K) if (F.L < 6) for (const s of [1.3, F.L - 1.3]) tekPencere(B, F, s, y(SA + 0.9), 0.9, 1.05, { stil: 1, sove: BEYAZ }); kirma(B, W, [9, -6, 14, 7], y(KULE + 0.05), 0.7, 1.3, DAM, ALIN); }
  [[-33, -9, -19, 12], [-19.2, -9, 14, 8], [14, -9, 31, 15]].forEach((r, i) => kirma(B, W, r, y(SA + 0.05 + i * 0.02), 0.7, 2.1 + (i !== 1) * 0.3, DAM, ALIN));
  B.kutu(...W(-5, 2), 3.5, 1.6, y(SA + 0.8), y(SA + 2.7), '#4a302b', { U: W.U, ustRenk: '#3a2724' });
  B.kutu(...W(23, 10), 0.6, 0.6, y(SA), y(SA + 3.4), '#c9bda0', { U: W.U, ustRenk: '#3d3a38' }); B.kutu(...W(23, 10), 0.75, 0.75, y(SA + 3.4), y(SA + 3.65), '#3d3a38', { U: W.U });
  if (ince) { const p = W(-9, 0); B.boru([p[0], y(SA + 1), p[1]], [p[0], y(SA + 6), p[1]], 0.04, '#55585a', { m: 4 }); }
  // kuzey kol (ayrı kütle) ve batı ucundaki çıkma
  for (const [r, ust] of [[KOL, SA], [KOLUC, SA + 0.03]]) { const K = duvarlar(B, dunya(W, r), y(SUB), ust - SUB, KREM, { borusuz: true }); for (const F of K) { bant(F); pencereler(F, F.L < 25 ? DAR : GENIS); } }
  kirma(B, W, KOL, y(SA + 0.05), 0.7, 2.2, DAM, ALIN); kirma(B, W, KOLUC, y(SA + 0.1), 0.6, 2.6, DAM, ALIN);

  // ---- saçak: ayaklar, sarı alın, sahanlık ----
  const [a, c, b, d] = TERAS, V = d - 0.1, h0 = SUB + 3, h1 = SUB + 4;
  for (let i = 0; i < 8; i++) { const u = a + 0.3 + (i * (b - a - 0.6)) / 7; B.kutu(...W(u, V - 0.25), 0.2, 0.2, y(SUB), y(h0), BEYAZ, { U: W.U, ust: false }); B.engel.push([...W(u, V - 0.25), ...W(u + 0.01, V - 0.25), 0.22]); }
  const ON = yuz(W(a, V), W(b, V));
  parca(B, ON, 0, ON.L, y(h0), y(h1), SARI, 0, TIP.PVC);
  cokgen(B, [q(-4, V, h1), q(4, V, h1), q(2.4, V, h1 + 0.4), q(-2.4, V, h1 + 0.4)], SARI, ON.n, TIP.PVC);
  for (const F of [yuz(W(a, c), W(a, V)), yuz(W(b, V), W(b, c))]) parca(B, F, 0, F.L, y(h0), y(h1), SARI, 0, TIP.PVC);
  cokgen(B, [q(a, c, h1), q(b, c, h1), q(b, V, h1), q(a, V, h1)], '#8a837a', UST); cokgen(B, [q(a, c, h0), q(b, c, h0), q(b, V, h0), q(a, V, h0)], '#c9c5bb', [0, -1, 0]);
  LEV = { F: ON, s: (u) => u - a, y: [y(h0), y(h1 + 0.36)] };
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#b4aea2', UST, TIP.MERMER); yuruAlan(B, W, [a - 0.05, c, b, d + 0.01], y(SUB));
  // iki koyu kapı
  { const F = L[3]; for (const u of [-3.4, 2.3]) { const s = u + 19; camKapi(B, F, s - 1, s + 1, y(SUB), y(SUB + 2.6), { cerceve: '#24282c', kanat: 1, o: 0.07 }); parca(B, F, s - 1, s + 1, y(SUB), y(SUB + 0.9), '#24282c', 0.09, TIP.PVC); } }
  // merdiven ve beyaz yanakları
  const dip = B.Y(...W(1, 14.5)), m = merdiven(B, W, { u0: -3.2, u1: 5.2, v0: d, ust: y(SUB), alt: dip, bas: 0.34, h: 0.165, renk: ['#a9a69e', '#9f9c94'], alin: '#85827a' }), son = m.uc + 0.34;
  for (const u0 of [-3.65, 5.2]) { prizma(B, W, [[d - 0.02, dip - 0.5], [son + 0.1, dip - 0.5], [son + 0.1, dip + 0.45], [d - 0.02, y(SUB + 0.55)]], u0, u0 + 0.45, BEYAZ); B.engel.push([...W(u0 + 0.22, d), ...W(u0 + 0.22, son + 0.1), 0.22]); }
  // sahanlığın ön kenarı: taş yüz ve parmaklık
  for (const [u0, u1] of [[a, -3.65], [5.65, b]]) { const F = yuz(W(u0, d), W(u1, d)); parca(B, F, 0, F.L, y(-1.2), y(SUB), TAS, 0, TIP.TAS); korkuluk(B, [q(u0 + 0.05, d - 0.05, SUB), q(u1 - 0.05, d - 0.05, SUB)], { h: 0.95, renk: '#24272a', adim: ince ? 0.6 : 6, bar: ince ? [0.2, 0.95] : [0.95] }); }
  { const F = yuz(W(b, d), W(b, c)); parca(B, F, 0, F.L, y(-1.2), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...W(b, c), ...W(b, d), 0.12]); }
  // soldaki rampa: kuzeyden sahanlığa çıkar, önü taş duvar
  { const u0 = -17, rv = [9.8, 11.8], dipR = B.Y(...W(u0, 10.8)), kot = (u) => dipR + (y(SUB) - dipR) * Math.max(0, Math.min(1, (u - u0) / (a - u0)));
    const p = (u, v, e) => { const w = W(u, v); return [w[0], kot(u) + e, w[1]]; };
    cokgen(B, [p(u0, rv[0], 0.02), p(a, rv[0], 0), p(a, rv[1], 0), p(u0, rv[1], 0.02)], '#9f9b92', UST);
    for (const v of rv) { const F = yuz(W(u0, v), W(a, v)); cokgen(B, [F.P(0, dipR - 0.6), F.P(F.L, dipR - 0.6), F.P(F.L, y(SUB) + 0.35), F.P(0, dipR + 0.25)], TAS, F.n.map((n) => (v === rv[1] ? n : -n)), TIP.TAS); B.engel.push([...W(u0, v), ...W(a, v), 0.12]); }
    yuruAlan(B, W, [u0 - 0.1, rv[0], a + 0.1, rv[1]], (u) => kot(u)); }
}

function avlu(B) {
  const T = { duvar: TAS, ust: '#b9b3a8', dh: 0.6, kal: 0.26, h: 1.7, demir: '#2f3336', adim: 3.6, ince: false };
  tel(B, KAMPUS, T);
  for (const s of [-3.2, 3.2]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.18, 0.18, g - 0.5, g + 2.1, BEYAZ, { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.2]); }
  kanat(B, G(3.1, -0.3), G(3.1, -2.9), { h: 1.7, demir: '#2f3336' }); kanat(B, G(-3.1, -2.9), G(-3.1, -0.3), { h: 1.7, demir: '#2f3336' }); rampa(B, G, [-2.75, 2.75, -2.8, -5.75, -10]);
  // saçağın sağındaki iki bayrak direği
  for (const u of [10.4, 11.8]) { const p = W(u, 12.6), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.2, g + 0.25, '#cfcac0', { U: W.U }); bayrak(B, p, 7.5, 0.9, 2.9); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
}

const levhalar = () => [
  { F: LEV.F, s: [LEV.s(-7.2), LEV.s(7.2)], y: LEV.y, o: 0.06, px: [1024, 100], isiksiz: true, ciz: (g, w, h) => { dolgu(g, SARI, 0, 0, w, h); g.strokeStyle = '#f2efe4'; g.lineWidth = 4; for (const x of [w / 2 - 150, w / 2 + 150]) { g.beginPath(); g.arc(x, 20, 15, 0, 7); g.stroke(); } const r = '#1b1a18'; yazi(g, 'AĞRI - PATNOS', w / 2, 21, 24, r, { en: 220 }); yazi(g, 'MİMAR SİNAN ANADOLU LİSESİ', w / 2, 70, 54, r, { en: w - 40 }); } },
];
export const mimarsinanKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_mimarsinan', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_mimarsinan', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const MIMARSINAN_OLCU = { TABAN, YURU: [[[-1252, 2371], [-1232, 2371], [-1228, 2360], [-1214, 2342], W(1, 19), W(1, 9.5)], [W(-16.6, 10.8), W(-12, 10.8), W(-4.6, 10.8), W(-4.6, 9)]] };
