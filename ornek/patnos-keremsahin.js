// Kerem Şahin İlkokulu ve Ortaokulu (Patnos, Sanayi Mah.): beyaz duvarlı, lacivert doğramalı tarak biçimli okul; batıda ayaklar üstünde çıkık blok, yuvarlak pencereli koyu girintiler, geniş beton merdiven (kodla çizim).
//   KEREMSAHIN_YER | keremsahinVeri(sehir): dunyaKur'dan önce | keremsahinBos(x, z) | keremsahinKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: batıdan çekilmiş giriş fotoğrafı (iletisim/kurumlar/foto-patnos/keremsahin.jpg); yer ve taban uydudan (Esri 2025, Bing) (±3 m).
// TAHMİN: doğu, kuzey ve güney yüzler, dişlerin ölçüleri, merdiven ve rampa ölçüleri, bahçe çiti ve araba kapısının yeri (doğudaki asfalt sokak).
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, TIP, yerAc, duvarAyikla, bayrak } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, korkuluk, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-2701.8, -236], W = cerceve(O, 78.1), UST = [0, 1, 0]; // u güneye (fotoğrafta sağa), v batıya (avluya)
const G = cerceve([-2672.3, -276], 255.6); // doğu çitinin kuzey ucundaki araba kapısı, +v doğuya (asfalt sokağa)
const BEYAZ = '#d3d4cf', GIRINTI = '#90938f', ETEK = '#77786f', LACI = '#27408c', DAM = '#8d9599', ALIN = '#b9bcb8', BETON = '#aaa9a3';
const SUB = 1.8, KH = 3.4, SA = SUB + 3 * KH + 0.25; // giriş döşemesi, kat, saçak altı
const dort = (u0, v0, u1, v1) => [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]; // yüz sırası: 0 batı (avlu), 1 güney, 2 doğu, 3 kuzey
const OMURGA = [-14.2, -11, 11.7, -1.5], KUZEY = [-27, -11, -14, 1.5], GUNEY = [11.5, -11, 22, 1.5], GIRIS = [-10, -11, 8, 0], CIKMA = [-10, -2, 8, 3], GB = [22, -11, 32, 12];
const DIS = [[-25, -33, -14, -10.8], [-5, -33, 7, -10.8], [22, -30, 32, -10.8]];
const TABAN = { ana: [[-27, 1.5], [-10, 1.5], [-10, 0], [8, 0], [8, 1.5], [22, 1.5], [22, 12], [32, 12], [32, -30], [22, -30], [22, -11], [7, -11], [7, -33], [-5, -33], [-5, -11], [-14, -11], [-14, -33], [-25, -33], [-25, -11], [-27, -11]].map(([u, v]) => W(u, v)), teras: [[-10, 0.1], [8, 0.1], [8, 3.6], [-10, 3.6]].map(([u, v]) => W(u, v)) };
const KAMPUS = [[-38, -30], [-40, 5], [-30, 33], [-5, 42], [36, 45], [40, 25], [36, -36], [-4, -37], [-28, -36]].map(([u, v]) => W(u, v));
const AVLU = [[-36, -28], [-37.5, 4], [-28.5, 31], [-5, 40], [34, 43], [36, 14], [32, 2], [-28, 2], [-28, -28]].map(([u, v]) => W(u, v));
const YOL = [G(0, 4.9), G(0, -3)];
const AGAC = [[-6, 36, 0, 9], [28, 36, 1, 6], [-31, 24, 1, 5.5]].map(([u, v, t, h]) => [...W(u, v), t, h]);
export const KEREMSAHIN_YER = [{ x: -2698, z: -240, r: 52 }];
export const keremsahinBos = (x, z) => icinde(x, z, KAMPUS);
export function keremsahinVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosKeremsahin) return 0; const n = yerAc(sehir, 'keremsahin', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, keremsahinBos); duvarKes(sehir, keremsahinBos, 3);
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter((a) => !icinde(a[0], a[1], KAMPUS));
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => a.map((v) => Math.round(v * 100) / 100)));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.patnosKeremsahin = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 14)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const pen = { stil: 1, cerceve: LACI, sove: LACI };
  const blok = (r, renk = BEYAZ, alt = -1.5) => {
    const L = duvarlar(B, dort(...r).map(([u, v]) => W(u, v)), y(alt), SA - alt, renk, { borusuz: true });
    if (alt < 0) for (const F of L) parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(0.6), ETEK, 0.05);
    return L;
  };
  const sutun = (F, S, K = [0, 1, 2], w = 1.05, h = 2.1, d = 0.75) => { for (const s of S) for (const k of K) tekPencere(B, F, s, y(SUB + k * KH + d), w, h, pen); };
  const yuvarlak = (F, s, yc, r) => { const n = B.mobil ? 8 : 16, N = (R, o) => Array.from({ length: n }, (_, i) => F.P(s + R * Math.cos((i * 2 * Math.PI) / n), yc + R * Math.sin((i * 2 * Math.PI) / n), o));
    cokgen(B, N(r, 0.04), LACI, F.n, TIP.PVC); cokgen(B, N(r - 0.14, 0.055), '#223047', F.n, TIP.PVC); parca(B, F, s - 0.04, s + 0.04, yc - r + 0.1, yc + r - 0.1, LACI, 0.07); for (const d of [-0.35, 0.35]) parca(B, F, s - r + 0.18, s + r - 0.18, yc + d * r - 0.03, yc + d * r + 0.03, LACI, 0.07); };

  const Om = blok(OMURGA, GIRINTI), Ku = blok(KUZEY), Gu = blok(GUNEY), Gi = blok(GIRIS), Gb = blok(GB);
  const ne = B.engel.length, Ci = blok(CIKMA, BEYAZ, SUB + KH); B.engel.length = ne; for (const F of Ci) F.duvar.alt = F.duvar.y0; // üst blok ayakların üstünde: duvarı yere inmez, altı geçilir
  // çıkık blok: iki katta 2 + 4 + 2 dar pencere (fotoğraf)
  sutun(Ci[0], [-8.2, -6.8, -2.5, -1.1, 0.35, 1.75, 5.2, 6.6].map((u) => u - CIKMA[0]), [1, 2]);
  sutun(Ci[1], [2.5], [1, 2]); sutun(Ci[3], [2.5], [1, 2]);
  // yuvarlak pencereli girintiler
  for (const u of [-12, 9.8]) for (const k of [1, 2]) yuvarlak(Om[0], u - OMURGA[0], y(SUB + k * KH + 1.6), 1.15);
  // kanatlar: dörtlü pencere, güneyde iki küçük kare
  sutun(Gu[0], [13, 14.4, 15.9, 17.3].map((u) => u - GUNEY[0])); sutun(Gu[0], [19.2, 20.6].map((u) => u - GUNEY[0]), [0, 1], 0.7, 0.9, 1.3);
  sutun(Ku[0], [-23.5, -22.1, -20.6, -19.2].map((u) => u - KUZEY[0])); sutun(Ku[0], [-17, -15.6].map((u) => u - KUZEY[0]), [0, 1], 0.7, 0.9, 1.3);
  sutun(Gb[3], [3, 6.5], [0, 1, 2], 1.1); sutun(Gb[0], [2.5, 4, 6, 7.5]); sutun(Gb[1], [4, 8, 14, 18]);
  sutun(Ku[3], [3, 7.5], [0, 1, 2]);
  // doğu dişleri ve omurganın doğu yüzü
  for (const r of DIS) { const L = blok(r), g = r[3] - r[1], uz = r[2] - r[0]; const yan = [4, 9, 14, 18.5].filter((s) => s < g - 1.5); sutun(L[1], yan.map((s) => g - s), [0, 1, 2], 1.6); sutun(L[3], yan, [0, 1, 2], 1.6); sutun(L[2], [uz * 0.25, uz * 0.5, uz * 0.75], [0, 1, 2], 1.4); }
  sutun(blok([-14, -12, -5, -10], BEYAZ)[2], [2, 4.5, 7], [0, 1, 2], 1.4); sutun(blok([7, -12, 22, -10], BEYAZ)[2], [2.5, 6, 9.5, 12.5], [0, 1, 2], 1.4);

  // damlar: omurga, çıkık blok ve dişlerin her biri ayrı kırma dam
  const dam = (r, yuk, sacak = 0.8, dy = 0) => kirma(B, W, r, y(SA + dy), sacak, yuk, DAM, ALIN, '#c9c9c2');
  dam([-27, -11, 22, 1.5], 2.1, 0.8, 0.02); dam([-10, -7, 8, 3], 1.5, 0.8, 0.04); dam(GB, 2.2); for (const r of DIS) dam([r[0], r[1], r[2], r[3] + 3], 2.0, 0.65, -0.02);

  // ---- giriş: ayaklar, arka duvarda kapı, yuvarlak kafesler ----
  cokgen(B, [q(-10, -0.1, SUB + KH), q(8, -0.1, SUB + KH), q(8, 3, SUB + KH), q(-10, 3, SUB + KH)], '#c9c9c2', [0, -1, 0]);
  for (const u of [-9.6, -5.6, -1.6, 3.8, 7.6]) { B.kutu(...W(u, 2.7), 0.27, 0.27, y(SUB), y(SUB + KH), '#bfc0ba', { U: W.U, ust: false }); const p = W(u, 2.7); B.engel.push([...p, p[0] + 0.01, p[1], 0.29]); }
  const ON = Gi[0];
  camKapi(B, ON, -0.4 - GIRIS[0], 2.8 - GIRIS[0], y(SUB), y(SUB + 2.75), { cerceve: '#2b3550', kanat: 0.8 });
  for (const u of [-3.6, 5.4]) yuvarlak(ON, u - GIRIS[0], y(SUB + 1.4), 0.75);
  tekPencere(B, ON, -7.6 - GIRIS[0], y(SUB + 1), 2.2, 1.3, { stil: 1, cerceve: '#33383d', sove: '#e8eae9' });

  // ---- sahanlık, geniş merdiven, beton duvarlı rampa ----
  const v1 = 3.6;
  for (const F of [yuz(W(-10, v1), W(8, v1)), yuz(W(8, v1), W(8, 1.5))]) { parca(B, F, 0, F.L, y(-1), y(SUB), BETON, 0, TIP.TAS); }
  cokgen(B, [q(-10, 0, SUB), q(8, 0, SUB), q(8, v1, SUB), q(-10, v1, SUB)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [-10, -0.1, 8, v1 + 0.01], y(SUB));
  const dip = B.Y(...W(3, 9)); merdiven(B, W, { u0: -1, u1: 7, v0: v1, ust: y(SUB), alt: dip, bas: 0.34, h: 0.165, renk: ['#b4b3ad', '#a8a7a1'], alin: '#85847f' });
  const demir = { h: 0.95, renk: '#3a3f44', adim: ince ? 1.3 : 5 };
  korkuluk(B, [q(-10, 0.2, SUB), q(-10, v1, SUB), q(-5.1, v1, SUB)], demir); korkuluk(B, [q(7.1, v1, SUB), q(7.9, v1, SUB), q(7.9, 1.6, SUB)], demir);
  { // rampa avluya doğru iner; iki yanında üstü eğik beton duvar (fotoğrafta solda)
    const u0 = -4.6, u1 = -1.4, v2 = 15.5, alt = B.Y(...W(-3, v2)), ky = (v) => alt + 0.03 + (y(SUB) - alt - 0.03) * Math.max(0, Math.min(1, (v2 - v) / (v2 - v1))), p = (u, v, h) => { const w = W(u, v); return [w[0], h, w[1]]; };
    cokgen(B, [p(u0, v1, ky(v1)), p(u1, v1, ky(v1)), p(u1, v2, ky(v2)), p(u0, v2, ky(v2))], '#a19e97', UST, TIP.MERMER); yuruAlan(B, W, [u0, v1 - 0.1, u1, v2], (u, v) => ky(v));
    for (const [a, b] of [[u0 - 0.4, u0], [u1, u1 + 0.4]]) { const h = 1.05;
      for (const [u, s] of [[a, -1], [b, 1]]) cokgen(B, [p(u, v1, alt - 0.3), p(u, v2, alt - 0.3), p(u, v2, ky(v2) + h * 0.6), p(u, v1, ky(v1) + h)], BETON, [W.U[0] * s, 0, W.U[1] * s], TIP.SIVA);
      cokgen(B, [p(a, v1, ky(v1) + h), p(b, v1, ky(v1) + h), p(b, v2, ky(v2) + h * 0.6), p(a, v2, ky(v2) + h * 0.6)], '#c2c1bb', UST);
      cokgen(B, [p(a, v2, alt - 0.3), p(b, v2, alt - 0.3), p(b, v2, ky(v2) + h * 0.6), p(a, v2, ky(v2) + h * 0.6)], BETON, [W.V[0], 0, W.V[1]]);
      B.engel.push([...W((a + b) / 2, v1), ...W((a + b) / 2, v2), 0.2]); }
  }
  LEV = [[-8.9, -6.6], [-6.3, -3.1], [2.6, 5.8]].map(([a, b]) => ({ F: yuz(W(a, 3), W(b, 3)), L: b - a, y: [y(SUB + KH + 0.08), y(SUB + KH + 1.02)] }));
  bayrak(B, W(9.2, 8), 9, 1.3, Math.atan2(W.U[1], W.U[0]));
}

function avlu(B) {
  const T = { duvar: '#b0ada4', ust: '#c6c3ba', dh: 1.0, kal: 0.3, h: 1.75, demir: '#3a3f44', adim: 3.2, ince: false };
  tel(B, [G(3.35, 0), W(-38, -30), W(-40, 5), W(-30, 33), W(-5, 42), W(36, 45), W(40, 25), W(36, -36), [-2662.5, -230], [-2666.5, -245], [-2670.3, -262], G(-3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#b0ada4', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.2, -0.45)); kanat(B, G(-6.2, -0.45), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10]);
}

// tabelalar: fotoğraftaki üç levha; amblem yerine boş daire
const levhalar = () => [['İMAM HATİP', 'ORTAOKULU'], ['KEREM ŞAHİN', 'ORTAOKULU'], ['KEREM ŞAHİN', 'İLKOKULU']].map((m, i) => ({ F: LEV[i].F, s: [0, LEV[i].L], y: LEV[i].y, o: 0.05, px: [i ? 420 : 300, 124], isiksiz: true, ciz: (g, w, h) => {
  dolgu(g, '#62a8d2', 0, 0, w, h); g.strokeStyle = '#eef2f4'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.beginPath(); g.arc(52, h / 2, 34, 0, 7); g.fillStyle = '#f2f4f4'; g.fill();
  const x = (w + 90) / 2; if (!i) { yazi(g, 'KEREM ŞAHİN', x, 24, 30, '#14244f', { en: w - 110 }); yazi(g, m[0], x, 62, 36, '#14244f', { en: w - 110 }); yazi(g, m[1], x, 100, 36, '#14244f', { en: w - 110 }); } else { yazi(g, m[0], x, 40, 48, '#14244f', { en: w - 110 }); yazi(g, m[1], x, 90, 48, '#14244f', { en: w - 110 }); } } }));
export const keremsahinKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_keremsahin', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_keremsahin', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const KEREMSAHIN_OLCU = { TABAN, YURU: [[W(3, 22), W(3, 12), W(3, 8), W(1.2, 1.2)], [W(-3, 24), W(-3, 18), W(-3, 6), W(-3, 1.8), W(0, 1.8)], [W(3, 22), W(-33, 10), W(-33, -28)]] };
