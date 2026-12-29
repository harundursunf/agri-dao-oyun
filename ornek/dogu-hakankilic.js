// Savcı Hakan Kılıç İlkokulu (Doğubayazıt, TOKİ): önde iki pahlı krem kanat (boydan kemerli camlı), geride kahverengi bantlı orta gövde, üç kemerli beyaz giriş, bordo damlar, kanatların arkasında kuleler (kodla çizim).
//   HAKANKILIC_YER | hakankilicVeri(sehir): dunyaKur'dan önce | hakankilicBos(x, z) | hakankilicKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: güneyden havadan çekilmiş fotoğraf (iletisim/kurumlar/foto-dogubayazit/hakankilic.jpg); yer, taban, avlu uydudan (Bing, Esri). Ad: Bakanlık kaydı.
// TAHMİN: kuzey, doğu ve batı dış yüzler (ön düzenle sade), kat ve saçak yükseklikleri (fotoğraftan orantıyla), kule pencereleri, avlunun kuzey ve batı duvarı, batıdaki sahanın çiti, bahçe kapısı ve araba yolu.
import { bolumKur, cerceve, dunya, icinde, yuz, duvarlar, izgara, camKapi, parca, cokgen, tekPencere, kirma, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, kemer, kemerDelik, doguMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-9377, -1971], W = cerceve(O, 0), UST = [0, 1, 0], ALT = [0, -1, 0]; // u doğuya, v güneye; ön yüz +v
const KREM = '#c4b18a', ACIK = '#d8ccae', BANT = '#9c8360', BEYAZ = '#d6d3c8', DAM = '#76282f', ALIN = '#54242a', TAS = '#8d877a', CAM = '#1e2a31';
// yükseklikler avludan: SA saçak, PY kanat alınlığı (yan, orta), KU kule saçağı, F0 giriş döşemesi
const SA = 12.8, PY = [15.3, 16.5], KU = 17.8, F0 = 1.8;
const PL = [[-30, 11.4], [-24.5, 13], [-16.5, 13], [-11, 11.4], [-11, 1], [11, 1], [11, 11.4], [16.5, 13], [24.5, 13], [30, 11.4], [30, -13], [-30, -13]];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, [-4.6, 1, 4.6, 8.2]) };
const GZ = -1943.5, G = cerceve([-9384.5, GZ], 0); // bahçe kapısı; +v güneye (dışarı)
const DUVAR = [[-9381.2, GZ], [-9362, GZ], [-9344, -1957], [-9339.5, -1968], [-9328, -1998], [-9440, -1998], [-9440, -1980], [-9420, -1962], [-9411, -1955], [-9401, -1944], [-9387.8, GZ]];
const KAMPUS = DUVAR;
const AVLU = [[-9411, -1984], [-9342, -1984], [-9341, -1968], [-9344.8, -1957], [-9362.3, -1943.8], [-9400.8, -1944.3], [-9411, -1955.2]];
const SAHA = [[-9436, -1995], [-9416, -1995], [-9416, -1978], [-9436, -1978]];
const YOL = [[-9397.2, -1918.6], [-9385.5, -1929], [-9384.5, -1937], [-9384.5, -1946]];
const AGAC = [[-9379.3, -1945.6, 1, 4], [-9414, -1964, 2, 4.2], [-9419, -1968, 2, 3.8], [-9345, -1984, 1, 4.5], [-9338, -1989, 0, 8]];
export const HAKANKILIC_YER = [{ x: -9379, z: -1968, r: 75 }];
export const hakankilicBos = (x, z) => x > -9442 && x < -9326 && z > -2000 && z < -1942 && icinde(x, z, KAMPUS);
export function hakankilicVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguHakankilic) return 0; const n = yerAc(sehir, 'hakankilic', TABAN); duvarAyikla(sehir, hakankilicBos); duvarKes(sehir, hakankilicBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }, { p: yuvarla(SAHA), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 4 }); sehir.doguHakankilic = true; return n;
}

let LEV = null; // tabelanın yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const zt = B.Y(...W(0, 8)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, ince = !B.mobil;
  const L = duvarlar(B, TABAN.ana, y(0), SA, KREM, { borusuz: true }), pen = { kat: 3, kh: 3.5, P: 1.5, w: 1.1, h: 1.8, alt: 2.4, stil: 1, sove: ACIK };
  const sira = (i, n, atla) => izgara(B, L[i], { ...pen, n, pay: (L[i].L - n * 1.5) / 2, atla });
  for (const i of [0, 2, 6, 8]) sira(i, 1); // pahlı yüzlerde tek sütun
  sira(3, 6, (s) => Math.round((s - L[3].L / 2) / 1.5 + 2.5) % 3 === 2); sira(5, 6, (s) => Math.round((s - L[5].L / 2) / 1.5 + 2.5) % 3 === 2);
  for (const i of [9, 11]) sira(i, 15, (s) => Math.round((s - 0.95) / 1.5) % 3 === 2); sira(10, 39, (s) => Math.round((s - 1.5) / 1.5) % 3 === 2);
  // orta gövde: girişin iki yanında üçer pencere, kat aralarında kahverengi bant
  const O4 = L[4]; sira(4, 14, (s) => Math.abs(s - 11) < 5); camKapi(B, O4, 9.6, 12.4, y(F0), y(4.4), { kanat: 0.7 });
  for (const [a, b] of [[0, 6.5], [15.5, 22]]) { for (const [h0, h1] of [[0.55, 2.3], [4.35, 5.8], [7.85, 9.3]]) parca(B, O4, a, b, y(h0), y(h1), BANT, 0.014); parca(B, O4, a, b, y(SA - 0.35), y(SA), ACIK, 0.06); }
  for (const i of [3, 5, 9, 10, 11]) { parca(B, L[i], 0, L[i].L, y(SA - 0.3), y(SA), ACIK, 0.07); if (ince) parca(B, L[i], 0, L[i].L, y(5.2), y(5.45), ACIK, 0.04); }

  // kanatlar: düz alınlık (parapet), açık renk dikmeler, ortada sivri kemerli boydan cam, üstünde kırmızı daire
  const alin = (F, a, b, h) => { parca(B, F, a, b, y(SA), y(h), KREM, 0.02); cokgen(B, [F.P(b, y(SA), -0.45), F.P(a, y(SA), -0.45), F.P(a, y(h), -0.45), F.P(b, y(h), -0.45)], KREM, [-F.n[0], 0, -F.n[2]]); parca(B, yuz([F.P(a, 0, -0.45)[0], F.P(a, 0, -0.45)[2]], [F.P(a, 0, 0.02)[0], F.P(a, 0, 0.02)[2]]), 0, 0.47, y(SA), y(h), KREM, 0); parca(B, yuz([F.P(b, 0, 0.02)[0], F.P(b, 0, 0.02)[2]], [F.P(b, 0, -0.45)[0], F.P(b, 0, -0.45)[2]]), 0, 0.47, y(SA), y(h), KREM, 0); cokgen(B, [F.P(a, y(h), -0.5), F.P(b, y(h), -0.5), F.P(b, y(h), 0.12), F.P(a, y(h), 0.12)], BEYAZ, UST); parca(B, F, a, b, y(h - 0.22), y(h), BEYAZ, 0.12); };
  for (const [a, m, c] of [[0, 1, 2], [6, 7, 8]]) {
    for (const i of [a, c]) { const F = L[i]; alin(F, 0, F.L, PY[0]); parca(B, F, 0, 0.55, y(0.55), y(PY[0] - 0.22), ACIK, 0.09); parca(B, F, F.L - 0.55, F.L, y(0.55), y(PY[0] - 0.22), ACIK, 0.09); }
    const F = L[m], s = F.L / 2; alin(F, 0, F.L, PY[1]);
    for (const [d0, d1] of [[0, 0.6], [F.L - 0.6, F.L], [1.5, 1.9], [F.L - 1.9, F.L - 1.5]]) parca(B, F, d0, d1, y(0.55), y(PY[1] - 0.22), ACIK, 0.1);
    // kemerli niş ve cam
    cokgen(B, [[-1.85, 1.5], [1.85, 1.5], [1.85, 11.4], [1, 12.8], [0, 13.6], [-1, 12.8], [-1.85, 11.4]].map(([d, h]) => F.P(s + d, y(h), 0.04)), ACIK, F.n);
    for (let k = 0; k < 4; k++) camKapi(B, F, s - 1.2, s + 1.2, y(2 + k * 2.2), y(4.2 + k * 2.2), { cerceve: '#d8dcda', kanat: 0.8, o: 0.07 });
    cokgen(B, kemer(s - 1.2, s + 1.2, y(10.8), y(10.8), 2, { sivri: true, n: ince ? 6 : 3 }).slice(2).map(([t, h]) => F.P(t, h, 0.07)), CAM, F.n, TIP.PVC);
    if (ince) parca(B, F, s - 0.05, s + 0.05, y(10.8), y(12.6), '#d8dcda', 0.09, TIP.PVC);
    cokgen(B, Array.from({ length: ince ? 16 : 8 }, (_, i) => { const t = (i * Math.PI * 2) / (ince ? 16 : 8); return F.P(s + 0.95 * Math.cos(t), y(14.9) + 0.95 * Math.sin(t), 0.13); }), '#a81f28', F.n, TIP.PVC);
    if (ince) { // dairedeki ay-yıldız (bayraktaki oranla)
      const D = (cx, r, o, renk) => cokgen(B, Array.from({ length: 20 }, (_, i) => { const t = (i * Math.PI) / 10; return F.P(s + cx + r * Math.cos(t), y(14.9) + r * Math.sin(t), o); }), renk, F.n, TIP.PVC), Q = (r, k) => { const t = Math.PI + (k * Math.PI) / 5; return F.P(s + 0.49 + r * Math.cos(t), y(14.9) + r * Math.sin(t), 0.15); };
      D(-0.15, 0.5, 0.15, '#eceae4'); D(-0.025, 0.4, 0.17, '#a81f28'); for (let k = 0; k < 10; k += 2) cokgen(B, [Q(0, 0), Q(0.0955, k - 1), Q(0.25, k), Q(0.0955, k + 1)], '#eceae4', F.n, TIP.PVC);
    }
  }

  // damlar: kanatlar ve orta gövde kırma; alınlığın arkasındaki düz pay
  for (const t of [-1, 1]) { kirma(B, W, t < 0 ? [-30, -13, -11, 11.2] : [11, -13, 30, 11.2], y(SA + 0.24), 0.35, 3.1, DAM, ALIN); const a = t < 0 ? -30 : 11; cokgen(B, [q(a, 11.2, SA + 0.05), q(a + 19, 11.2, SA + 0.05), q(a + 13.5, 13, SA + 0.05), q(a + 5.5, 13, SA + 0.05)], '#8a8780', UST); }
  kirma(B, W, [-10.6, -13.5, 10.6, 1], y(SA + 0.24), 0.6, 3, DAM, ALIN);
  // kanatların arkasında yükselen kuleler
  for (const r of [[-20, -12, -9, -1], [9, -12, 20, -1]]) { const P = dunya(W, r); P.forEach((a, i) => { const F = yuz(a, P[(i + 1) % 4]); parca(B, F, 0, F.L, y(SA), y(KU), KREM, 0); parca(B, F, 0, F.L, y(KU - 0.3), y(KU), ACIK, 0.06); for (const s of i % 2 ? [F.L / 2] : [2.2, 4, F.L - 2.2]) tekPencere(B, F, s, y(15.9), 1, 1.2, { stil: 1, sove: ACIK }); }); kirma(B, W, r, y(KU + 0.24), 0.8, 2.8, DAM, ALIN); }
  giris(B, y, q);
}

// üç kemerli beyaz giriş: ayaklar, merdivenli sahanlık, mavi tabela, üstte kemerli kat, parapet ve küçük kırmızı sundurma
function giris(B, y, q) {
  const F = yuz(W(-4.5, 4.5), W(4.5, 4.5)), kutu = (u, v, a, b, h0, h1, r, o) => B.kutu(...W(u, v), a, b, y(h0), y(h1), r, { U: W.U, ...o }), ince = !B.mobil;
  for (const u of [-4.25, -1.55, 1.55, 4.25]) { kutu(u, 4.25, 0.25, 0.25, -0.4, 8.9, BEYAZ); B.engel.push([...W(u, 4.25), W(u, 4.25)[0] + 0.01, W(u, 4.25)[1], 0.25]); }
  cokgen(B, [q(-4.5, 1, F0), q(4.5, 1, F0), q(4.5, 4.55, F0), q(-4.5, 4.55, F0)], '#b4ada0', UST, TIP.MERMER); yuruAlan(B, W, [-4.5, 1, 4.5, 4.55], y(F0));
  for (const [a, b] of [[[-4.5, 4.5], [-1.55, 4.5]], [[1.55, 4.5], [4.5, 4.5]], [[4.5, 4.5], [4.5, 1]], [[-4.5, 1], [-4.5, 4.5]]]) { const K = yuz(W(...a), W(...b)); parca(B, K, 0, K.L, y(-0.5), y(F0), TAS, 0, TIP.TAS); parca(B, K, 0, K.L, y(F0 + 0.85), y(F0 + 0.95), '#4a4f52', -0.1, TIP.METAL); if (ince) for (let s = 0.4; s < K.L; s += 0.45) parca(B, K, s, s + 0.05, y(F0), y(F0 + 0.85), '#4a4f52', -0.1, TIP.METAL); B.engel.push([...W(...a), ...W(...b), 0.15]); }
  const m = merdiven(B, W, { u0: -1.25, u1: 1.25, v0: 4.5, ust: y(F0), alt: y(0), renk: ['#c3bcae', '#b8b1a3'], alin: '#948e82' });
  for (const t of [-1, 1]) { B.engel.push([...W(t * 1.55, 4.6), ...W(t * 1.55, m.uc), 0.15]); const a = q(t * 1.4, 4.5, F0 + 0.95), b = q(t * 1.4, m.uc + 0.3, 1); B.boru(a, b, 0.045, '#8d9498', { G: B.M, m: 5 }); B.boru(q(t * 1.4, m.uc + 0.3, -0.1), b, 0.045, '#8d9498', { G: B.M, m: 5 }); B.boru(q(t * 1.4, 4.5, F0), a, 0.045, '#8d9498', { G: B.M, m: 5 }); }
  // üst kat: döşeme altı, tabela kuşağı, üç sivri kemer
  cokgen(B, [q(-4.5, 1, 4.6), q(4.5, 1, 4.6), q(4.5, 4.5, 4.6), q(-4.5, 4.5, 4.6)], '#aaa79e', ALT); parca(B, F, 0, 9, y(4.6), y(5.8), BEYAZ, 0.02);
  for (const [a, b] of [[0, 3.1], [3.1, 5.9], [5.9, 9]]) { kemerDelik(B, F, [a, b], [y(5.8), y(8.9)], kemer(a + 0.45, b - 0.45, y(5.8), y(7.2), 1.25, { sivri: true, n: ince ? 6 : 3 }), BEYAZ); parca(B, F, a + 0.45, b - 0.45, y(6.5), y(6.6), '#8f8c84', -0.1, TIP.METAL); }
  for (const [a, b] of [[[4.5, 4.5], [4.5, 1]], [[-4.5, 1], [-4.5, 4.5]]]) { const K = yuz(W(...a), W(...b)); parca(B, K, 0, K.L, y(4.6), y(10.2), BEYAZ, 0); }
  { const K = yuz(W(-4.4, 1.08), W(4.4, 1.08)); parca(B, K, 0, K.L, y(5.8), y(8.9), '#7a6852', 0); }
  parca(B, F, -0.1, 9.1, y(8.9), y(10.2), BEYAZ, 0.12); parca(B, F, -0.2, 9.2, y(10.2), y(10.4), ACIK, 0.2); cokgen(B, [q(-4.5, 1, 10.2), q(4.5, 1, 10.2), q(4.5, 4.5, 10.2), q(-4.5, 4.5, 10.2)], '#a7a49b', UST);
  cokgen(B, [q(-4.8, 3.3, 11.5), q(4.8, 3.3, 11.5), q(4.8, 1, 12.3), q(-4.8, 1, 12.3)], DAM, UST, TIP.SAC); cokgen(B, [q(-4.8, 3.3, 11.45), q(4.8, 3.3, 11.45), q(4.8, 1, 12.25), q(-4.8, 1, 12.25)], ALIN, ALT);
  parca(B, yuz(W(-4.8, 3.3), W(4.8, 3.3)), 0, 9.6, y(11.3), y(11.52), ALIN, 0, TIP.METAL);
  LEV = { F, s: [0.3, 8.7], y: [y(4.72), y(5.72)] };
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#bdb6a6', ust: '#d5cfc0', dh: 0.8, kal: 0.25, h: 1.7, demir: '#3f4543', adim: 3, ince: false };
  tel(B, DUVAR, T); tel(B, [...SAHA, SAHA[0]], { ...T, dh: 0.3, h: 3, adim: 4 });
  for (const s of [-3.45, 3.45]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.22, 0.22, g - 0.5, g + 2, '#bdb6a6', { U: G.U }); B.kutu(...p, 0.3, 0.3, g + 2, g + 2.12, '#d5cfc0', { U: G.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.24]); }
  kanat(B, G(-3.3, -0.35), G(-6, -0.6)); kanat(B, G(3.3, -0.35), G(6, -0.45)); rampa(B, G, [-2.7, 2.7, -2.3, -5.25, -9.5]);
  // avlunun ortasındaki uzun korkuluk (merdivenden kapıya doğru)
  tel(B, [[-9375, -1961.5], [-9379.6, -1948]], { ...T, dh: 0.25, h: 1.05, adim: 2 });
  // sekizgen kamelya
  { const c = [-9368.5, -1949.5], g = B.Y(...c), n = 8, k = (i, r, h) => { const t = ((i + 0.5) * Math.PI * 2) / n; return [c[0] + r * Math.cos(t), g + h, c[1] + r * Math.sin(t)]; };
    for (let i = 0; i < n; i++) { const a = k(i, 2.7, 0), p = k(i, 3.2, 2.5), r = k(i + 1, 3.2, 2.5), t = ((i + 1) * Math.PI * 2) / n, d = [Math.cos(t), 0.9, Math.sin(t)]; B.boru([a[0], g - 0.3, a[2]], [a[0], g + 2.55, a[2]], 0.08, '#2c2b29', { G: B.M, m: 5 });
      cokgen(B, [p, r, k(i + 1, 1, 3.5), k(i, 1, 3.5)], '#2b2e30', d, TIP.SAC); cokgen(B, [p, r, [c[0], g + 2.45, c[1]]], '#1f1f1e', ALT); cokgen(B, [k(i, 1, 3.5), k(i + 1, 1, 3.5), [c[0], g + 3.85, c[1]]], '#232628', UST, TIP.SAC);
      if (ince && i !== 5) B.duvar([a[0], a[2]], [k(i + 1, 2.7, 0)[0], k(i + 1, 2.7, 0)[2]], 0.5, 0.12, '#4a443c', { ust: '#5a5248' }); }
    B.engel.push([...c, c[0] + 0.01, c[1], 2.9]); }
  // bayrak ve yanındaki koyu çiçeklik
  bayrak(B, W(-7.6, 6), 7.5, 0.95, 0.4); B.engel.push([...W(-7.6, 6), W(-7.6, 6)[0] + 0.01, W(-7.6, 6)[1], 0.7]);
  { const p = W(-6.8, 9.2), g = B.Y(...p); B.kutu(...p, 1.3, 1, g - 0.2, g + 0.25, '#2c2c2b', { U: W.U }); B.engel.push([p[0] - 0.6, p[1], p[0] + 0.6, p[1], 0.9]); }
}

const levhalar = () => [{ F: LEV.F, s: LEV.s, y: LEV.y, o: 0.08, px: [1024, 122], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#1f4f9e', 0, 0, w, h); for (const x of [62, w - 62]) { g.fillStyle = '#eef1f1'; g.beginPath(); g.arc(x, h / 2, 44, 0, 7); g.fill(); g.strokeStyle = '#9fb3c0'; g.lineWidth = 5; g.beginPath(); g.arc(x, h / 2, 31, 0, 7); g.stroke(); } yazi(g, 'SAVCI HAKAN KILIÇ İLKOKULU', w / 2, h / 2, 56, '#ffffff', { en: w - 260 }); } }];
export const hakankilicKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_hakankilic', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_hakankilic', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const HAKANKILIC_OLCU = { TABAN, YURU: [[G(0, -3), [-9386, -1955], W(0, 9), W(0, 2.4)], [[-9386, -1955], [-9400, -1954], [-9411, -1959], [-9411, -1981]], [[-9373, -1955], [-9364, -1956], [-9356, -1956]]] };
