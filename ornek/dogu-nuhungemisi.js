// Nuhun Gemisi Ortaokulu (Doğubayazıt, Vatan Mah. İrfan Sk. 10): pembe duvarlı, ortası sarı çıkmalı, üç kemerli girişli üç katlı okul (kodla çizim).
//   NUHUNGEMISI_YER | nuhungemisiVeri(sehir): dunyaKur'dan önce | nuhungemisiBos(x, z) | nuhungemisiKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun avludan doğuya bakan cephe fotoğrafı (iletisim/kurumlar/foto-dogubayazit/nuhungemisi.jpg); yer, taban, avlu uydudan (Bing ve Esri, ±2 m).
// TAHMİN: doğu, kuzey ve güney dış yüzler (ön cephenin düzeniyle çizildi), kat ve subasman boyu, sundurmanın derinliği ve yan duvarları, bahçe duvarı, araba kapısının yeri, ağaçlar, bayrak direği.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, ladin, doguMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-6012.5, -2984], ACI = 82, W = cerceve(O, ACI), UST = [0, 1, 0]; // u güneye (fotoğrafta sağa), v batıya (avluya)
const G = cerceve([-6055, -2984], 75.4); // batı duvarındaki araba kapısı, +v sokağa
const PEMBE = '#c4918a', SARI = '#d2bb80', KEMER = '#bd827d', KREM = '#d6c48e', AK = '#d6d2c6', DAM = '#86403a', ALIN = '#553230', TAS = '#77726a', KOYU = '#22252a';
const SUB = 1, KH = 3.3, SA = 11.1; // subasman, kat, saçak altı
const PL = [[-12.5, 9], [-5.4, 9], [-5.4, 9.4], [5.4, 9.4], [5.4, 9], [12.5, 9], [12.5, -9], [-12.5, -9]];
const TERAS = [-5.35, 9.4, 5.35, 12], MU = 4.7;
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, TERAS) };
const KAMPUS = [[-6061.5, -3009], [-5999.5, -3010.5], [-5995, -2960.5], [-6049, -2960.5]];
const AVLU = [[-6060, -3007.8], [-6003, -3009], [-5999.5, -2962], [-6049, -2962]];
const YOL = [[-6060.1, -2982.6], G(0, -3)];
const AGAC = [...[-6046, -6038, -6030, -6022].map((x, i) => [x, -3006.2, i % 2 ? 2 : 1, 4.4 + (i % 3) * 0.5]), ...[-6040, -6031, -6014, -6006].map((x, i) => [x, -2963.4, i % 2 ? 3 : 2, 3.6 + (i % 2) * 0.6])];
export const NUHUNGEMISI_YER = [{ x: -6028, z: -2985, r: 45 }];
export const nuhungemisiBos = (x, z) => x > -6065 && x < -5993 && z > -3013 && z < -2958 && icinde(x, z, KAMPUS);
export function nuhungemisiVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguNuhungemisi) return 0; const n = yerAc(sehir, 'nuhungemisi', TABAN, { sil: [W(0, 0)], temiz: [KAMPUS] }); duvarAyikla(sehir, nuhungemisiBos); duvarKes(sehir, nuhungemisiBos);
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter((a) => !nuhungemisiBos(a[0], a[1]));
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.doguNuhungemisi = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 12)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(SUB), SA - SUB, PEMBE, { borusuz: true });
  const iz = { stil: 1, sove: '#e8eae9', kat: 3, kh: KH, P: 1.7, w: 1.05, h: 1.75, alt: 0.9 };
  L.forEach((F, i) => {
    parca(B, F, 0, F.L, y(SUB), y(SUB + 0.56), PEMBE, 0.008); parca(B, F, 0, F.L, y(-1), y(SUB), PEMBE, 0.02); parca(B, F, -0.04, F.L + 0.04, y(-1), y(0.35), TAS, 0.05, TIP.TAS);
    if (i >= 1 && i <= 3) pano(B, F, 0, F.L, y(i === 2 ? 4.3 : SUB + 0.56), y(SA), SARI, 0.012);
    if (F.L < 2) return;
    const n = i === 2 ? 6 : Math.floor((F.L - 0.2) / 1.7), pay = (F.L - n * 1.7) / 2;
    // girişin ortasında kapı; yan ve arka yüzlerde her üçüncü göz sağır
    izgara(B, F, { ...iz, n, pay, atla: (s, k) => (i === 2 ? !k && Math.abs(s - 5.4) < 1.8 : i > 4 && Math.floor((s - pay) / 1.7) % 3 === 1) });
  });
  // ---- sundurma: sahanlık, dört krem ayak, üç basamaklı kemer, üstünde tabela kirişi ----
  const [a, c, b, d] = TERAS;
  for (const F of [yuz(W(a, c), W(a, d)), yuz(W(b, d), W(b, c))]) { parca(B, F, 0, F.L, y(-1), y(SUB), KEMER, 0); parca(B, F, 0, F.L, y(SUB), y(4.1), KEMER, 0); B.engel.push([...F.a, ...F.b, 0.15]); }
  for (const F of [yuz(W(a + 0.02, d), W(a + 0.02, c)), yuz(W(b - 0.02, c), W(b - 0.02, d))]) parca(B, F, 0, F.L, y(SUB), y(4.1), KEMER, 0);
  { const F = yuz(W(a, d), W(b, d)); for (const [s0, s1] of [[0, -MU - a], [MU - a, b - a]]) { parca(B, F, s0, s1, y(-1), y(SUB), KEMER, 0); B.engel.push([...W(a + s0, d - 0.1), ...W(a + s1, d - 0.1), 0.12]); } }
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#b8b2a4', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  const AYAK = [-5.12, -1.72, 1.72, 5.12];
  for (const u of AYAK) { B.kutu(...W(u, d - 0.23), 0.23, 0.23, y(SUB), y(4.1), KREM, { U: W.U, ust: false }); B.engel.push([...W(u, d - 0.23), ...W(u + 0.01, d - 0.23), 0.22]); }
  for (let i = 0; i < 3; i++) { const u0 = AYAK[i] + 0.23, u1 = AYAK[i + 1] - 0.23, en = u1 - u0, m = en / 2;
    const yuzler = [[yuz(W(u0, d - 0.15), W(u1, d - 0.15)), false], [yuz(W(u1, d - 0.38), W(u0, d - 0.38)), true]];
    for (const [F, ters] of yuzler) { if (ters && !ince) continue;
      const p = (s0, s1, h0, h1) => parca(B, F, s0, s1, y(h0), y(h1), KEMER, 0), iki = (s0, s1, h0, h1) => { p(s0, s1, h0, h1); p(en - s1, en - s0, h0, h1); };
      iki(0, 0.28, SUB, 4.1); iki(0.28, m - 0.22, 3.82, 4.1); iki(0.28, 0.85, 3.5, 3.82); iki(0.28, 0.55, 3.22, 3.5); iki(0.28, 0.46, 2.45, 2.72); p(m - 0.22, m + 0.22, 3.98, 4.1);
    } }
  { const bv = d + 0.04, F = yuz(W(a, bv), W(b, bv)); parca(B, F, 0, F.L, y(4.1), y(5.75), KREM, 0); LEV = { F, y: [y(4.22), y(5.62)] };
    for (const K of [yuz(W(a, c), W(a, bv)), yuz(W(b, bv), W(b, c))]) parca(B, K, 0, K.L, y(4.1), y(5.75), KREM, 0);
    cokgen(B, [q(a, c, 4.1), q(b, c, 4.1), q(b, bv, 4.1), q(a, bv, 4.1)], '#c4beb0', [0, -1, 0]); cokgen(B, [q(a, c, 5.75), q(b, c, 5.75), q(b, bv, 5.75), q(a, bv, 5.75)], '#8d877c', UST);
    parca(B, F, -0.06, F.L + 0.06, y(5.67), y(5.83), KREM, 0.06); }
  // ortadaki kapı
  { const F = L[2], s = 5.4; camKapi(B, F, s - 1.2, s + 1.2, y(SUB), y(SUB + 2.6), { cerceve: '#2a2624', kanat: 1.2, o: 0.06 }); parca(B, F, s - 1.2, s + 1.2, y(SUB), y(SUB + 0.9), '#3a2f2c', 0.08, TIP.PVC); if (ince) parca(B, F, s - 0.04, s + 0.04, y(SUB), y(SUB + 2.6), KOYU, 0.09, TIP.PVC); }
  // projektörler ve sol kanattaki iki hoparlör
  for (const u of [-5.55, 5.55]) B.kutu(...W(u, d + 0.12), 0.25, 0.14, y(4.25), y(4.8), KOYU, { U: W.U, alt: true });
  if (ince) for (const u of [-7, -6.4]) B.kutu(...W(u, 9.2), 0.14, 0.18, y(3.95), y(4.25), '#dcdcd6', { U: W.U, alt: true });
  // ön merdiven ve iki yanındaki eğik duvarlar
  const dip = B.Y(...W(0, 13.4)), m = merdiven(B, W, { u0: -MU, u1: MU, v0: d, ust: y(SUB), alt: dip, bas: 0.4, h: 0.16, renk: ['#a7a298', '#99948a'], alin: '#85807a' }), son = m.uc + 0.3;
  for (const t of [-1, 1]) { const u0 = t < 0 ? -MU - 0.45 : MU, u1 = u0 + 0.45, pr = (v0, v1, h0, h1, renk, ust) => prizma(B, W, [[v0, dip - 0.6], [v1, dip - 0.6], [v1, h1], [v0, h0]], u0, u1, renk, { ust });
    pr(d - 0.02, son, y(SUB + 0.6), dip + 0.55, KREM, AK); B.engel.push([...W((u0 + u1) / 2, d), ...W((u0 + u1) / 2, son), 0.22]);
    B.kutu(...W((u0 + u1) / 2 + t * 0.3, son - 0.5), 0.1, 0.6, dip - 0.3, dip + 0.5, TAS, { U: W.U }); }
  // ---- çatı, ortadaki saçak konsolları, baca ----
  kirma(B, W, [-12.5, -9, 12.5, 9.4], y(SA + 0.24), 0.7, 3, DAM, ALIN);
  for (const u of [-2.3, 2.3]) B.kutu(...W(u, 9.65), 0.18, 0.28, y(SA - 0.55), y(SA + 0.05), SARI, { U: W.U, alt: true });
  B.kutu(...W(4, -3), 0.4, 0.4, y(SA + 0.5), y(SA + 3.4), '#8d8880', { U: W.U, ustRenk: '#3d3a38' });
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: PEMBE, ust: KREM, dh: 0.9, kal: 0.24, h: 1.7, demir: '#2f3336', adim: 3.2, ince: false };
  tel(B, [G(-3.35, 0), KAMPUS[0], KAMPUS[1], KAMPUS[2], KAMPUS[3], G(3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2, PEMBE, { U: G.U }); B.kutu(...p, 0.32, 0.32, g + 2, g + 2.12, KREM, { U: G.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.3, -0.45), { h: 1.7, demir: '#2f3336' }); kanat(B, G(-6.3, -0.45), G(-3.45, -0.32), { h: 1.7, demir: '#2f3336' }); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10], 0.36, '#84796a');
  // bayrak direği ve kaidesi
  { const p = W(9, 16), g = B.Y(...p); B.kutu(...p, 0.55, 0.55, g - 0.2, g + 0.6, '#d0cbbd', { U: W.U }); bayrak(B, p, 7.8, 0.9, 2.9); B.engel.push([...p, p[0] + 0.01, p[1], 0.75]); }
  if (ince) for (const u of [-11, 11.5]) { const p = W(u, 11); ladin(B, p, 2.8); B.engel.push([...p, p[0] + 0.01, p[1], 0.4]); }
}

const levhalar = () => [
  { F: LEV.F, s: [0.45, 10.25], y: LEV.y, o: 0.07, px: [896, 128], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#1f4286', 0, 0, w, h); const r = '#eceee9';
    g.fillStyle = r; g.beginPath(); g.arc(74, h / 2, 52, 0, 7); g.fill(); g.strokeStyle = '#a8322c'; g.lineWidth = 6; g.beginPath(); g.arc(74, h / 2, 42, 0, 7); g.stroke();
    yazi(g, 'AĞRI-DOĞUBAYAZIT', 320, 34, 36, r, { en: 340 }); yazi(g, 'NUHUN GEMİSİ ORTAOKULU', 515, 89, 62, r, { en: w - 165 }); } },
];
export const nuhungemisiKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_nuhungemisi', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_nuhungemisi', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const NUHUNGEMISI_OLCU = { TABAN, YURU: [[G(0, -8), W(0, 20), W(0, 13), W(0, 10.5)], [W(0, 10.5), W(3.4, 10.5), W(3.4, 11.2)], [W(0, 20), W(-16, 13), W(-16, 0), W(-15, -12)], [W(0, 20), W(12, 16), W(16, 0), W(14, -12)]] };
