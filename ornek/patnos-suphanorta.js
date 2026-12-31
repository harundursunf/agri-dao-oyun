// Süphan Ortaokulu (Patnos, Malazgirt yolu): alt iki katı kahverengi, üstü krem dört katlı uzun okul; güney uçta öne çıkan yan blok, doğu avluya vişne sundurma, merdiven ve taş rampa (kodla çizim).
//   SUPHANORTA_YER | suphanortaVeri(sehir): dunyaKur'dan önce | suphanortaBos(x, z) | suphanortaKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan çekilmiş fotoğraf (iletisim/kurumlar/foto-patnos/suphanorta.jpg); yer ve taban uydudan (Esri 2025, Bing) ve oyundaki bina kutusundan (±3 m).
// TAHMİN: batı, güney ve kuzey yüzler, kuzey bloğun avluya bakan yüzü, rampa ve merdiven ölçüleri, araba kapısının tam yeri, bahçe çiti ve kulübe.
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, TIP, yerAc, duvarAyikla, bayrak } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, korkuluk, kulube, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-2192, 2811], W = cerceve(O, 256.4), UST = [0, 1, 0]; // u kuzeye (fotoğrafta sağa), v doğuya (avluya)
const G = cerceve([-2151.5, 2829.6], 341); // güney çitindeki araba kapısı, +v güneye (toprak yola)
const ALT_RENK = '#86665a', UST_RENK = '#d3bf9b', DAM = '#853a36', ALIN = '#56292b', TAS = '#7d766a', CERCEVE = '#e8eae9', KOLON = '#8a6450';
const SUB = 1.5, KH = 3.3, SA = SUB + 4 * KH + 0.2; // zemin döşemesi, kat, saçak altı
const dort = (u0, v0, u1, v1) => [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]; // yüz sırası: 0 doğu (avlu), 1 kuzey, 2 batı, 3 güney
const ANA = [-20.2, -12, 19.2, 9.5], GUNEY = [-31, -13, -20, 14], CIKINTI = [-26, 9, -20.05, 15], KUZEY = [19, -15, 31, 12];
const TABAN = { ana: [[-31, -13], [-31, 14], [-26, 15], [-20, 15], [-20, 9.5], [19, 9.5], [19, 12], [31, 12], [31, -15], [19, -15], [19, -12], [-20, -13]].map(([u, v]) => W(u, v)), teras: [[-13, 9.5], [17, 9.5], [17, 13.5], [-13, 13.5]].map(([u, v]) => W(u, v)) };
const KAMPUS = [W(-31, -18), W(36, -18), W(36, 40), W(-26.6, 41), W(-30, 14)];
const AVLU = [W(-28.5, 13), W(35.6, 11), W(35.6, 39.6), W(-26.4, 40.6)];
const YOL = [G(0, 5.6), G(0, -3)];
const AGAC = [[33, -14, 0, 9], [33, 35, 1, 5], [20, 37, 1, 5.5]].map(([u, v, t, h]) => [...W(u, v), t, h]);
export const SUPHANORTA_YER = [{ x: -2180, z: 2810, r: 48 }];
export const suphanortaBos = (x, z) => icinde(x, z, KAMPUS);
export function suphanortaVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosSuphanorta) return 0; const n = yerAc(sehir, 'suphanorta', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, suphanortaBos); duvarKes(sehir, suphanortaBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => a.map((v) => Math.round(v * 100) / 100)));
  yolEkle(sehir, YOL, 5.5, 'toprak', { kose: 3 }); sehir.patnosSuphanorta = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 20)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const pen = { stil: 1, cerceve: CERCEVE, sove: CERCEVE };
  const blok = (r) => {
    const L = duvarlar(B, dort(...r).map(([u, v]) => W(u, v)), y(-1.5), SA + 1.5, UST_RENK, { borusuz: true });
    for (const F of L) { parca(B, F, -0.02, F.L + 0.02, y(-1.5), y(SUB + 2 * KH + 0.1), ALT_RENK, 0.022); parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(0.75), TAS, 0.05, TIP.TAS); }
    return L;
  };
  // S: yüz boyunca pencere sütunları; atla: zemin katta boş kalacaklar
  const sutun = (F, S, w = 1.8, atla) => { for (const s of S) for (let k = 0; k < 4; k++) if (!(k === 0 && atla?.(s))) tekPencere(B, F, s, y(SUB + k * KH + 0.8), w, 1.8, pen); };

  const A = blok(ANA), Gn = blok(GUNEY), C = blok(CIKINTI), K = blok(KUZEY);
  const ana = Array.from({ length: 10 }, (_, i) => -17.6 + 3.9 * i);
  sutun(A[0], ana.map((u) => u - ANA[0]), 1.8, (s) => { const u = s + ANA[0]; return u > 1.5 && u < 13.5; });
  sutun(A[2], ana.map((u) => ANA[2] - u));
  sutun(C[0], [3]);               // güney bloğun çıkıntısı: tek geniş sütun
  sutun(Gn[1], [1.5, 3.2], 0.75); // avluya dönen yan yüz: iki dar sütun
  sutun(Gn[3], [4, 9.5, 17.5, 23]); sutun(Gn[2], [3, 8]);
  sutun(K[0], [2.6, 6, 9.4]); sutun(K[1], [4, 9.5, 17.5, 23]); sutun(K[2], [3, 9]);

  for (const [r, yuk] of [[ANA, 2.4], [GUNEY, 2.6], [KUZEY, 2.5]]) kirma(B, W, r, y(SA + 0.02), 0.75, yuk, DAM, ALIN, '#d6cdb9');
  kirma(B, W, [CIKINTI[0], 9, CIKINTI[2], 15], y(SA - 0.02), 0.6, 1.7, DAM, ALIN, '#d6cdb9');

  // ---- kapılar ----
  const ON = A[0];
  for (const [a, b] of [[3.2, 6.2], [9.6, 12.4]]) camKapi(B, ON, a - ANA[0], b - ANA[0], y(SUB), y(SUB + 2.75), { cerceve: '#33383d', kanat: 0.95 });

  // ---- sahanlık, merdiven, taş rampa ----
  const [t0, t1, v1] = [-2, 17, 13.5];
  for (const F of [yuz(W(t0, v1), W(t1, v1)), yuz(W(t1, v1), W(t1, 9.5)), yuz(W(t0, 11.6), W(t0, v1))]) parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS);
  cokgen(B, [q(t0, 9.5, SUB), q(t1, 9.5, SUB), q(t1, v1, SUB), q(t0, v1, SUB)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [t0 - 0.05, 9.4, t1, v1 + 0.01], y(SUB));
  const dip = B.Y(...W(8, 17)); merdiven(B, W, { u0: 3, u1: 12.6, v0: v1, ust: y(SUB), alt: dip, bas: 0.34, h: 0.165, renk: ['#8f8c85', '#87847d'], alin: '#6f6d68' });
  const demir = { h: 0.95, renk: '#c4c8ca', adim: ince ? 1.3 : 5 };
  for (const P of [[[t0, v1], [2.9, v1]], [[12.7, v1], [t1, v1], [t1, 9.6]], [[t0, 11.6], [t0, v1]]]) korkuluk(B, P.map(([u, v]) => q(u, v, SUB)), demir);
  for (const u of [3, 12.6]) { const a = q(u, v1, SUB + 0.9), w = W(u, v1 + 3), b = [w[0], dip + 0.9, w[1]]; B.boru(a, b, 0.035, '#d5d8da', { m: 4 }); B.boru(q(u, v1, SUB), a, 0.03, '#d5d8da', { m: 4 }); B.boru([w[0], dip, w[1]], b, 0.03, '#d5d8da', { m: 4 }); B.engel.push([...W(u, v1), ...w, 0.06]); }
  { // rampa: sahanlığın güney ucundan avluya iner
    const u0 = -13, alt = B.Y(...W(u0, 10.6)), ky = (u) => alt + 0.03 + (y(SUB) - alt - 0.03) * Math.max(0, Math.min(1, (u - u0) / (t0 - u0))), p = (u, v, h) => { const w = W(u, v); return [w[0], h, w[1]]; };
    cokgen(B, [p(u0, 9.5, ky(u0)), p(t0, 9.5, ky(t0)), p(t0, 11.6, ky(t0)), p(u0, 11.6, ky(u0))], '#a19e97', UST, TIP.MERMER);
    cokgen(B, [p(u0, 11.6, alt - 0.3), p(t0, 11.6, alt - 0.3), p(t0, 11.6, ky(t0)), p(u0, 11.6, ky(u0))], TAS, [W.V[0], 0, W.V[1]], TIP.TAS);
    yuruAlan(B, W, [u0, 9.4, t0, 11.6], (u) => ky(u));
    korkuluk(B, [p(u0, 11.55, ky(u0)), p(t0, 11.55, ky(t0))], demir);
  }

  // ---- sundurma: kahverengi ayaklar, vişne alınlı saçak ----
  for (const u of [-1.5, 2.3, 6, 9.6, 13.2, 16.5]) { B.kutu(...W(u, 13), 0.27, 0.27, y(SUB), y(SUB + 3.15), KOLON, { U: W.U, ust: false }); const p = W(u, 13); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
  { const R = [t0 - 0.2, 9.5, t1 + 0.2, 13.9], P = dort(...R).map(([u, v]) => W(u, v));
    for (let i = 0; i < 4; i++) { if (i === 2) continue; const F = yuz(P[i], P[(i + 1) % 4]); parca(B, F, 0, F.L, y(SUB + 3.1), y(SUB + 3.35), '#e2ded4', 0); parca(B, F, -0.05, F.L + 0.05, y(SUB + 3.35), y(SUB + 3.8), '#6c2f30', 0.06); }
    cokgen(B, P.map((p) => [p[0], y(SUB + 3.12), p[1]]), '#d9d4c9', [0, -1, 0]); cokgen(B, [q(R[0], 9.5, SUB + 4.35), q(R[2], 9.5, SUB + 4.35), q(R[2], 13.9, SUB + 3.8), q(R[0], 13.9, SUB + 3.8)], DAM, UST, TIP.SAC);
    LEV = { F: yuz(W(t0, 13.9), W(t1, 13.9)), y: [y(SUB + 3.0), y(SUB + 4.4)] }; }

  // bayrak direği ve yanında boş direk
  bayrak(B, W(14.5, 17), 8.5, 1.3, Math.atan2(W.U[1], W.U[0])); { const p = W(16.3, 17), g = B.Y(...p); B.boru([p[0], g - 0.3, p[1]], [p[0], g + 8.7, p[1]], 0.07, '#d8dbdd', { m: 5 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.12]); }
}

function avlu(B) {
  const T = { duvar: '#a89f8e', ust: '#c6bfae', dh: 0.9, kal: 0.3, h: 1.7, demir: '#3a3f44', adim: 3.2, ince: false };
  tel(B, [G(3.35, 0), W(-26.6, 41), W(36, 40), W(36, -18), W(-31, -18), W(-31, -13.2)], T); tel(B, [G(-3.35, 0), W(-29.8, 14.2)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#a89f8e', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.2, -0.45)); kanat(B, G(-6.2, -0.45), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10], 0.36, '#84796a');
  kulube(B, G, [-10.4, -3.4, -7.2, -0.6], { duvar: '#d8d6cf', dam: '#8e9092', sacak: '#5d6062', h: 2.4, tasma: 0.4, yuk: 0.6, pencere: [0, 1], kapi: 2 });
}

const levhalar = () => [
  { F: LEV.F, s: [7, 12.2], y: LEV.y, o: 0.14, px: [520, 140], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#2f7fb8', 0, 0, w, h); g.strokeStyle = '#f2f4f4'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.beginPath(); g.arc(68, h / 2, 46, 0, 7); g.fillStyle = '#f2f4f4'; g.fill(); g.strokeStyle = '#b0353a'; g.lineWidth = 7; g.beginPath(); g.arc(68, h / 2, 32, 0, 7); g.stroke(); yazi(g, 'SÜPHAN', 315, 48, 64, '#ffffff', { en: w - 160 }); yazi(g, 'ORTAOKULU', 315, 106, 54, '#ffffff', { en: w - 160 }); } },
];
export const suphanortaKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_suphanorta', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_suphanorta', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const SUPHANORTA_OLCU = { TABAN, YURU: [[W(7.8, 25), W(7.8, 18), W(7.8, 12), W(5, 10.4)], [W(-18, 20), W(-15, 10.6), W(-12, 10.6), W(-1, 10.6), W(1, 11.5)], [W(7.8, 25), W(30, 20)]] };
