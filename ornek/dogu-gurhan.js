// Şehit Gürhan Yardım İlkokulu ve Ortaokulu (Doğubayazıt, Barış Mah.): açık mavi, üç katlı, kuzeye üç parmaklı okul (kodla çizim).
//   GURHAN_YER | gurhanVeri(sehir): dunyaKur'dan önce | gurhanBos(x, z) | gurhanKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: iletisim/kurumlar/foto-dogubayazit/gurhan-ilk.jpg (doğu yüzü), gurhan-orta.jpg (kuzeyden parmaklar), gurhan-avlu.jpg (doğudaki sundurmalı giriş); yer ve taban uydudan (±2–3 m).
// TAHMİN: batı, güney ve parmak arası yüzler (ön yüzün düzeniyle), yüzlerin fotoğraf–uydu eşleşmesi, bahçe duvarı, araba kapısının yeri, kırmızı ek yapının yeri ve boyu, kat ve subasman boyu.
import { bolumKur, cerceve, dunya, yuz, duvarlar, parca, cokgen, tekPencere, camKapi, kirma, basamak, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { prizma, tel, kanat, rampa, ladin, kulube, doguMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-6120, -2495], W = cerceve([0, 0], 0), UST = [0, 1, 0]; // yerel = dünya (x doğu, z güney)
const G = cerceve([-6153.5, -2471], 90); // batı duvarındaki araba kapısı, +v dışarıya
const MAVI = '#95a8b6', GOLGE = '#869cac', SACAK = '#d3d6d5', DAM = '#848d92', TAS = '#7f93a3', BEYAZ = '#d9dcda', DEMIR = '#34406a', DIREK = '#2f7690', KIRMIZI = '#8a4a3d';
const SUB = 0.75, KH = 3.4, SA = SUB + 3 * KH + 0.25; // zemin döşemesi, kat, saçak altı
// güney yüzünden başlayıp haritada saat yönünün tersine (yüzlerin dışı bakan yanı doğru çıksın)
const PL = [[-6148, -2479], [-6118, -2479], [-6118, -2471], [-6094.5, -2471], [-6094.5, -2495.5], [-6101.5, -2495.5], [-6101.5, -2509], [-6096, -2509], [-6096, -2518.5], [-6107, -2518.5], [-6107, -2515.5], [-6114.5, -2515.5],
  [-6114.5, -2495], [-6119, -2495], [-6119, -2518], [-6128, -2518], [-6128, -2514.5], [-6131, -2514.5], [-6131, -2495], [-6134, -2495], [-6134, -2517], [-6143.5, -2517], [-6143.5, -2514], [-6149, -2514]];
const TABAN = { ana: PL };
const KAMPUS = [[-6153.5, -2545], [-6089, -2545], [-6089, -2462.5], [-6153.5, -2462.5]];
const dikd = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
const YOL = [[-6157.5, -2523], [-6159.2, -2505], [-6159.2, -2471], G(0, -4.5)];
const AGAC = [[-6103, -2525], [-6111, -2524.5], [-6123.5, -2524], [-6138, -2524.5]].map((p, i) => [...p, 1, 2.6 + (i % 2) * 0.5]);
const BAHCE = [[-6142, -2537, 2, 4.6], [-6136, -2541, 1, 6], [-6148, -2534, 3, 3.6], [-6134, -2532, 2, 4]];
export const GURHAN_YER = [{ x: -6121, z: -2502, r: 60 }];
export const gurhanBos = (x, z) => x > -6154 && x < -6089 && z > -2545.5 && z < -2462.3;
export function gurhanVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguGurhan) return 0; const n = yerAc(sehir, 'gurhan', TABAN, { sil: [[-6128, -2487]], temiz: [KAMPUS] }); duvarAyikla(sehir, gurhanBos); duvarKes(sehir, gurhanBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, ...[dikd(-6129, -2544.8, -6089.2, -2518), dikd(-6101.7, -2518.2, -6089.2, -2462.7), dikd(-6153.3, -2479.2, -6101.5, -2462.7)].map((p) => ({ p: yuvarla(p), t: 'otopark' })));
  (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter((a) => !gurhanBos(a[0], a[1])); (sehir.mahalleAgac ??= []).push(...BAHCE);
  yolEkle(sehir, YOL, 5, 'servis', { kose: 3 }); sehir.doguGurhan = true; return n;
}

let LEV = [];
function yapi(B) {
  const zt = B.Y(-6092, -2483), y = (h) => zt + h, ince = !B.mobil;
  const L = duvarlar(B, PL, y(SUB), SA - SUB, MAVI, { borusuz: true }), pen = { stil: 1, sove: BEYAZ, cerceve: '#e8eae9' };
  const boy = (F, s, k, w = 1, h = 1.8) => { tekPencere(B, F, s, y(SUB + 0.9 + k * KH + (1.8 - h) / 2), w, h, pen);
    if (ince && !k && h > 1) { for (let i = -1; i <= 1; i++) parca(B, F, s + i * 0.3 - 0.02, s + i * 0.3 + 0.02, y(SUB + 0.9), y(SUB + 2.7), DEMIR, 0.09, TIP.PVC); for (const t of [1.3, 2.3]) parca(B, F, s - 0.5, s + 0.5, y(SUB + t), y(SUB + t + 0.04), DEMIR, 0.095, TIP.PVC); } };
  const sira = (F, ss) => { for (const s of ss) for (let k = 0; k < 3; k++) boy(F, s, k); };
  const esit = (F, P = 3.2) => { const n = Math.floor((F.L - 0.8) / P); sira(F, Array.from({ length: n }, (_, j) => (F.L - n * P) / 2 + P * (j + 0.5))); };
  L.forEach((F, i) => {
    parca(B, F, 0, F.L, y(-1), y(SUB), MAVI, 0.02); parca(B, F, 0, F.L, y(SUB), y(SUB + 0.56), MAVI, 0.008); parca(B, F, -0.04, F.L + 0.04, y(-1), y(0.4), TAS, 0.05);
    if (i === 3) { // doğu yüzü (ilk fotoğraf): s güneyden; d kuzey köşeden uzaklık
      const s = (d) => F.L - d;
      sira(F, [4, 15.2, 17, 18.8, 20.6, 22.4].map(s));
      for (const d of [9.6, 11.1, 12.6]) for (let k = 0; k < 3; k++) boy(F, s(d), k, 0.7, 0.9);
    } else if (i === 4) sira(F, [1.4, 3.5, 5.6]); // ek bloğun kuzey yüzü
    else if (i === 5) sira(F, [1.6, 12]); // sundurmalı yüz
    else if (i === 8) sira(F, [2.4, 5.5, 8.6]); // 1. parmağın ucu
    else if (i === 14) sira(F, [1.6, 4.5, 7.4]); // 2. parmak
    else if (i === 20) sira(F, [1.7, 4.75, 7.8]); // 3. parmak
    else if (i === 6 || i === 10 || i === 16 || i === 22) return; // uçtaki geri çekik sağır duvarlar
    else if (F.L > 4) esit(F);
  });
  // parmak uçlarındaki koyu mavi geri duvarlar
  for (const i of [10, 16, 22]) parca(B, L[i], 0, L[i].L, y(0.4), y(SA), GOLGE, 0.012);
  // parmakların arasındaki demir parmaklıklar
  for (const [a, b] of [[-6119, -6114.5], [-6134, -6131]]) { const F = yuz([a, -2513], [b, -2513]); for (let s = 0.2; s < F.L; s += ince ? 0.35 : 1.4) parca(B, F, s, s + 0.05, y(0), y(2.3), '#3c4146', 0, TIP.METAL); for (const h of [0.3, 2.1]) parca(B, F, 0, F.L, y(h), y(h + 0.07), '#3c4146', 0.02, TIP.METAL); B.engel.push([a, -2513, b, -2513, 0.12]); }

  // ---- doğu girişi: yuvarlak camlı merdiven kovası, küçük kapı, basamaklar, tabela ----
  { const F = L[3], s = F.L - 6.9, o = 0.05;
    for (const h of [SUB + KH + 2.1, SUB + 2 * KH + 1.9]) { const N = ince ? 20 : 10, daire = (r, oo) => Array.from({ length: N }, (_, i) => F.P(s + r * Math.cos((i * 2 * Math.PI) / N), y(h) + r * Math.sin((i * 2 * Math.PI) / N), oo));
      cokgen(B, daire(1.12, o), BEYAZ, F.n); cokgen(B, daire(0.96, o + 0.015), '#26395c', F.n, TIP.PVC);
      for (const x of [-0.3, 0.3]) parca(B, F, s + x - 0.035, s + x + 0.035, y(h - 0.9), y(h + 0.9), BEYAZ, o + 0.03, TIP.PVC);
      for (const t of [-0.35, 0.35]) parca(B, F, s - 0.3, s + 0.3, y(h + t - 0.03), y(h + t + 0.03), BEYAZ, o + 0.035, TIP.PVC); }
    parca(B, F, s - 1.7, s + 1.7, y(SUB), y(SUB + 2.65), GOLGE, 0.03);
    camKapi(B, F, s - 1.35, s + 0.15, y(SUB), y(SUB + 2.3), { cerceve: '#2d5f96', kanat: 0.75, o: 0.06 }); parca(B, F, s - 1.35, s + 0.15, y(SUB), y(SUB + 0.8), '#2d5f96', 0.08, TIP.PVC);
    for (const t of [-1, 1]) { const p = F.P(s + t * 1.82, 0, 0.3); B.kutu(p[0], p[2], 0.14, 0.3, y(SUB), y(SUB + 2.65), MAVI, { U: F.d }); }
    basamak(B, F, s, 1.6, 1.5, y(SUB));
    for (const t of [-1, 1]) { const p = F.P(s + t * 1.85, 0, 0), q = F.P(s + t * 1.85, 0, 2.5); B.duvar([p[0], p[2]], [q[0], q[2]], 0.95, 0.3, '#cfd4d6', { ust: BEYAZ }); B.engel.push([p[0], p[2], q[0], q[2], 0.16]); }
    LEV[0] = { F, s: [s - 2, s + 2], y: [y(SUB + 2.75), y(SUB + 4.05)] }; }

  // ---- sundurma (avlu fotoğrafı): kırmızı kenarlı sac dam, mavi direkler, kapı ----
  { const F = L[5], s0 = 2.8, s1 = 10.8, q = (s, h, o) => F.P(s, y(h), o), U = [s0, s1];
    camKapi(B, F, 5.6, 8, y(SUB), y(SUB + 2.5), { cerceve: '#23595f', kanat: 0.8, o: 0.06 }); basamak(B, F, 6.8, 1.7, 1.4, y(SUB));
    for (const s of [3.9, 9.6]) for (let k = 1; k < 3; k++) boy(F, s, k); for (let k = 1; k < 3; k++) boy(F, 6.8, k);
    cokgen(B, [q(s0, 3.95, 0), q(s1, 3.95, 0), q(s1, 3.55, 3.6), q(s0, 3.55, 3.6)], '#6e7478', UST, TIP.SAC); cokgen(B, [q(s0, 3.9, 0), q(s1, 3.9, 0), q(s1, 3.5, 3.6), q(s0, 3.5, 3.6)], '#5d6164', [0, -1, 0], TIP.METAL);
    parca(B, F, s0, s1, y(3.4), y(3.62), KIRMIZI, 3.6, TIP.METAL);
    for (const s of [U[0] + 0.15, 5, 8.6, U[1] - 0.15]) { const p = F.P(s, 0, 3.45); B.boru([p[0], y(-0.2), p[2]], [p[0], y(3.5), p[2]], 0.08, DIREK, { m: ince ? 8 : 4 }); B.engel.push([p[0], p[2], p[0] + 0.01, p[2], 0.14]); }
    LEV[2] = { F, s: [0.5, 4.9], y: [y(4.15), y(4.85)] }; }

  // 1. parmağın ucundaki mavi tabela
  LEV[1] = { F: L[8], s: [3.6, 8.4], y: [y(SUB + 2.82), y(SUB + 3.88)] };
  // doğu yüzündeki hoparlör ve güvenlik kamerası
  if (ince) { const F = L[4]; const p = F.P(0.5, 0, 0.3); B.boru([p[0], y(4.3), p[2]], [p[0] + 0.1, y(4.35), p[2] - 0.45], 0.2, '#c9ccc8', { m: 6 }); }

  // ---- çatı: geniş beyaz saçaklı gri sac ----
  [[-6118, -2495.5, -6094.5, -2471], [-6149, -2495, -6101.5, -2479], [-6114.5, -2515.5, -6101.5, -2495], [-6107, -2518.5, -6096, -2509], [-6131, -2514.5, -6119, -2495], [-6128, -2518, -6119, -2509], [-6149, -2514, -6134, -2495], [-6143.5, -2517, -6134, -2509]]
    .forEach((r, i) => kirma(B, W, r, y(SA + 0.24 + i * 0.012), 0.75, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.75) * 0.26, DAM, SACAK, SACAK));
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#a5a9a8', ust: '#b9bcba', dh: 1.35, kal: 0.24, h: 1.35, adim: 4, ince: false };
  tel(B, [G(-3.4, 0), [-6153.5, -2545], [-6089, -2545], [-6089, -2462.5], [-6153.5, -2462.5], G(3.4, 0)], T);
  for (const s of [-3.4, 3.4]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2, '#b9bdbd', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.55, -0.32), G(6.6, -0.45), { h: 1.7, demir: '#2f3f66' }); kanat(B, G(-6.6, -0.45), G(-3.55, -0.32), { h: 1.7, demir: '#2f3f66' }); rampa(B, G, [-2.7, 2.7, -4.3, -7, -11.5]);
  // bayrak direği ve kaidesi, kırmızı ek yapı
  { const p = [-6091.2, -2499], g = B.Y(...p); B.kutu(...p, 0.6, 0.6, g - 0.2, g + 0.35, KIRMIZI); B.kutu(...p, 0.3, 0.3, g + 0.35, g + 1.3, '#d9d7cf'); bayrak(B, p, 8.5, 0.9, 1.5); B.engel.push([...p, p[0] + 0.01, p[1], 0.7]); }
  kulube(B, W, [-6092.4, -2525, -6089.4, -2520], { duvar: KIRMIZI, dam: '#8d9498', sacak: '#c9cccb', h: 2.6, tasma: 0.25, yuk: 0.5, pencere: [], kapi: 3 });
  // kuzey bahçesi: mavi-beyaz bordür, küçük çamlar, bank, kale direkleri
  for (let i = 0, x = -6128; x < -6098; x += 2, i++) B.duvar([x, -2527.5], [x + 2, -2527.5], 0.18, 0.22, i % 2 ? '#e4e6e4' : '#2f66a8', { ust: i % 2 ? '#e4e6e4' : '#2f66a8' });
  for (const [x, z, , h] of AGAC) { ladin(B, [x, z], h); B.engel.push([x, z, x + 0.01, z, 0.4]); }
  for (const x of [-6107, -6131.5 + 14]) { const g = B.Y(x, -2521.5); B.kutu(x, -2521.5, 0.9, 0.22, g + 0.4, g + 0.5, '#2f66a8', { alt: true }); B.kutu(x, -2521.75, 0.9, 0.04, g + 0.6, g + 0.95, '#2f66a8', { alt: true }); for (const t of [-0.75, 0.75]) B.kutu(x + t, -2521.5, 0.04, 0.2, g - 0.1, g + 0.4, '#2b2e31'); B.engel.push([x - 0.9, -2521.5, x + 0.9, -2521.5, 0.25]); }
  { const x = -6120, z = [-2541, -2538], g = B.Y(x, z[0]); for (const v of z) { B.boru([x, g - 0.1, v], [x, g + 2, v], 0.06, '#e6e7e4', { m: ince ? 6 : 4 }); B.engel.push([x, v, x + 0.01, v, 0.1]); } B.boru([x, g + 2, z[0]], [x, g + 2, z[1]], 0.06, '#e6e7e4', { m: ince ? 6 : 4 }); }
}

const mavi = (satir) => (g, w, h) => { dolgu(g, '#eef1f0', 0, 0, w, h); dolgu(g, '#2467a8', 6, 6, w - 12, h - 12); g.strokeStyle = '#f2f4f3'; g.lineWidth = 6; g.beginPath(); g.arc(h * 0.45, h / 2, h * 0.3, 0, 7); g.stroke();
  const x = (w + h * 0.75) / 2, en = w - h * 0.95; satir.forEach(([t, b], i) => yazi(g, t, x, (h * (i + 0.5)) / satir.length, b, '#fff', { en })); };
const levhalar = () => [
  { ...LEV[0], o: 0.1, px: [640, 208], isiksiz: true, ciz: mavi([['AĞRI - DOĞUBAYAZIT', 34], ['ŞEHİT GÜRHAN YARDIM', 56], ['İLKOKULU', 56]]) },
  { ...LEV[1], o: 0.08, px: [640, 144], isiksiz: true, ciz: mavi([['ŞEHİT GÜRHAN YARDIM', 58], ['ORTAOKULU', 58]]) },
  { ...LEV[2], o: 0.08, px: [640, 104], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#e9ebe9', 0, 0, w, h); yazi(g, 'DOĞUBAYAZIT', w / 2, h * 0.28, 38, '#1d2b45', { en: w - 30 }); yazi(g, 'ŞEHİT GÜRHAN YARDIM', w / 2, h * 0.72, 48, '#1d2b45', { en: w - 30 }); } },
];
export const gurhanKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_gurhan', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_gurhan', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const GURHAN_OLCU = { TABAN, YURU: [[G(0, 4), G(0, -8), [-6125, -2468], [-6095, -2467], [-6091, -2480], [-6090.6, -2496], [-6093.3, -2499], [-6093.8, -2502], [-6093.8, -2521], [-6096, -2533], [-6115, -2533]]] };
