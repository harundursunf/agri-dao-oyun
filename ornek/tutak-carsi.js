// Tutak çarşısının üç büyük yapısı: avlulu üç katlı okul binası, güneyindeki vişne çatılı büyük salon (kuzeyi geniş, güneye daralan) ve arkasındaki alçak ek,
// köşede iki bölümlü vişne çatılı yapı. Kodla çizim. Dükkân sıraları mahalle verisindedir (veri/tutak/mahalle/carsi.json); tabelaları ve kaldırımdaki malları tutak-dukkan.js.
//   CARSI_YER | carsiVeri(sehir): dunyaKur'dan önce | carsiBos(x, z) | carsiKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Yer ve taban: uydudan (2023-04-19). Renk, kat, pencere düzeni: Harun'un videosundan (v5, 13–20 sn).
// Tahmin: yükseklikler (gölge boyu ve kat sayısıyla), salonun sokağa bakan kırmızı yüzünün ayrıntısı, avlu kapısının yeri, görünmeyen güney yüzler.
import { bolumKur, sirala, uz, ara, cerceve, dunya, kotlu, pano, tohumla, pencere, tekPencere, camKapi, basamak, dukkan, cokgen, duvarlar, kirma, besik, sira, yerAc, tutakMi, duvarAyikla, icinde, bir } from './tutak-ortak.js';
import { dukkanVeri, dukkanKur } from './tutak-dukkan.js';

const VISNE = '#9d2438', VISNEK = '#771a2a', KREM = '#ece3d2', BEYAZ = '#f1efea';
const OKUL = { W: cerceve([21.8, -19.1], -12), r: [-8.1, -17.1, 8.1, 17.1] };
const SALON = [[7.9, 23.5], [28.7, 22.4], [39.8, 5.8], [3.7, 5.8]], ARKA = [[10.2, 33.4], [27.7, 33.4], [28.5, 22.4], [8.1, 23.7]], EK = [[17, 59.4], [24.2, 59.4], [28.4, 38.4], [13, 38.4]], EK2 = [[19.3, 69], [24.8, 69], [24.2, 60], [17.4, 60]]; // köşe sırası GB, GD, KD, KB
const KOSE = { W: cerceve([-32.8, 88], -9.4), r: [-12.4, -10.7, 12.4, 10.7] }, KOSED = { W: cerceve([-16.2, 85.4], -9.4), r: [-4.9, -11.1, 5, 11.1] };
const AVLU = [[2.8, 1.2], [-3.1, -41.4], [-0.6, -45.4], [30, -45.3], [37, -12], [38.6, 4.6]]; // duvarın köşeleri (güneybatıdan saat yönünde); son kenar salonun duvarı
const TABAN = { okul: dunya(OKUL.W, OKUL.r), salon: SALON, arka: ARKA, ek: EK, ek2: EK2, kose: dunya(KOSE.W, KOSE.r), kosed: dunya(KOSED.W, KOSED.r) };
const T = Object.values(TABAN), BOS = [...T, AVLU];
export const CARSI_YER = [{ x: 18, z: 0, r: 55 }, { x: -28, z: 86, r: 25 }];
export const carsiBos = (x, z) => x > -52 && x < 45 && z > -52 && z < 105 && BOS.some((p) => icinde(x, z, p));
const duz = (p) => p.flat().map(bir);
export function carsiVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!tutakMi(sehir) || sehir.tutakCarsi) return 0; const n = yerAc(sehir, 'carsi', TABAN, { temiz: [AVLU] }); duvarAyikla(sehir, carsiBos);
  (sehir.sehirZemin ??= []).push({ p: duz(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(duz(AVLU)); (sehir.mahalleAgac ??= []).push([33, 1.4, 1, 6.8], [32.8, -27, 1, 3.2], [34, -20.5, 1, 3]); sehir.tutakCarsi = true; dukkanVeri(sehir); return n;
}

function okulCiz(B) {
  const { W, r } = OKUL, P = dunya(W, r), { y0 } = kotlu(B, P), kh = 3.25, H = 3 * kh + 0.5, D = '#7d4a37', L = duvarlar(B, P, y0, H, BEYAZ, '#a9a59c');
  // köşe şeritleri, saçak altı bandı, pencereler; kuzey yüzünde (2) kapı ve merdiven penceresi
  L.forEach((F, i) => { for (const [a, b] of [[0, 0.85], [F.L - 0.85, F.L]]) pano(B, F, a, b, y0 + 0.1, y0 + H - 0.05, D, 0.03); if (i !== 2) { sira(B, F, y0, 3, kh, i % 2 ? 2.75 : 4.2, i % 2 ? 1.7 : 1.5, 1.45, { stil: 1, atla: (s, k) => i === 1 && k === 0 && Math.abs(s - F.L * 0.62) < 1.6 }); return; }
    for (let k = 0; k < 3; k++) for (const s of [3.2, 4.9]) pencere(B, F, F.L - 1.2 - s, y0 + k * kh + 1.05, 1.15, 1.4, { stil: 1 }); for (const [y, h] of [[2.9, 2.1], [6, 2.4]]) pencere(B, F, 5.25, y0 + y, 1.3, h, { stil: 1 }); camKapi(B, F, 4.35, 6.15, y0, y0 + 2.45, { cerceve: '#6b4a3a' }); const m = F.P(5.25, 0, 0.9); B.kutu(m[0], m[2], 1.5, 0.9, y0 + 2.6, y0 + 2.75, '#d9d5cc', { U: F.d, alt: true }); B.kutu(m[0], m[2], 1.7, 1, Math.min(y0, B.Y(m[0], m[2])) - 0.4, y0 - 0.02, '#b8b3a8', { U: F.d }); B.lamba.push(F.P(5.25, y0 + 2.5, 1.6)); });
  { const F = L[1], s = F.L * 0.62, m = F.P(s, 0, 0.8); camKapi(B, F, s - 1.2, s + 1.2, y0, y0 + 2.5, { cerceve: '#6b4a3a' }); B.kutu(m[0], m[2], 1.6, 0.8, y0 + 2.65, y0 + 2.8, '#d9d5cc', { U: F.d, alt: true }); basamak(B, F, s, 1.7, 1.2, y0); }
  // kırma dam: açık gri sac etek, içi paslı kahverengi sac (uydu ve video aynı); iki baca
  const [a, b, c, d] = r, sc = 0.75, g = c + sc, yuk = 2.7, ic = 1.75; kirma(B, W, r, y0 + H + 0.24, sc, yuk, '#c3c9cb', '#a5abad'); kirma(B, W, [a + ic, b + ic, c - ic, d - ic], y0 + H + 0.24 + (yuk * (ic - 0)) / g + 0.05, sc, yuk * (1 - ic / g), '#7e3f2c', '#64301f');
  for (const [u, v, h] of [[-2.4, 6.5, 3.4], [2.8, 11, 2.9]]) B.kutu(...W(u, v), 0.5, 0.38, y0 + H + 1.2, y0 + H + h, '#d6cfc2', { U: W.U, ustRenk: '#6d675d' });
  // avlu duvarı: beyaz, 1,3 m; kuzeydoğu köşesinde kapı
  const kap = 3.2; AVLU.forEach((p, i) => { if (i === AVLU.length - 1) return; let q = AVLU[i + 1]; if (i === 2) { const l = uz(p, q), k = ara(p, q, 1 - (kap * 2) / l); B.duvar(p, k, 1.3, 0.24, '#e9e6de', { ust: '#cfcbc1' }); for (const e of [k, q]) { const y = B.Y(...e); B.kutu(...e, 0.28, 0.28, y - 0.4, y + 2.1, '#e9e6de', { ustRenk: '#cfcbc1' }); B.engel.push([...e, ...e, 0.3]); } return; } B.duvar(p, q, 1.3, 0.24, '#e9e6de', { ust: '#cfcbc1' }); });
}

function salonCiz(B) {
  const { y0 } = kotlu(B, SALON), H = 7.4, L = duvarlar(B, SALON, y0, H, KREM, '#a9a59c'), TK = '#b0604f';
  besik(B, SALON, y0 + H + 0.2, 2.7, VISNE, VISNEK, { duvar: KREM });
  { const F = L[3], n = 4; pano(B, F, 0.15, F.L - 0.15, y0 + 0.1, y0 + H - 0.1, TK, 0.03); for (let e = 0; e < n; e++) { const s = (F.L * (e + 0.5)) / n; for (const y of [3.55, 5.85]) { const m = B.mobil ? 8 : 18, hal = (r) => sirala(m, (k) => [s + r * Math.cos((k / m) * 2 * Math.PI), y0 + y + r * Math.sin((k / m) * 2 * Math.PI)]); cokgen(B, hal(0.86).map(([a, b]) => F.P(a, b, 0.05)), '#efe6d8', F.n); tekPencere(B, F, s, y0 + y - 0.9, 1.8, 1.8, { N: hal(0.64), o: 0.07, stil: 1 }); } if (e === 1) camKapi(B, F, s - 1.5, s + 1.5, y0, y0 + 2.4); else pencere(B, F, s, y0 + 0.6, 2.8, 1.65, { stil: 1 }); } const m = F.P(F.L * 0.375, 0, 1); B.lamba.push([m[0], y0 + 3, m[2]]); }
  sira(B, L[1], y0, 2, 3.4, 3.6, 1.4, 1.2);
  // arka bölüm daha yüksek; ekler alçak
  const A = kotlu(B, ARKA), ya = Math.min(A.y0, y0 + 0.4), HA = y0 + 9.6 - ya, LA = duvarlar(B, ARKA, ya, HA, BEYAZ, '#a9a59c'); besik(B, ARKA, ya + HA + 0.2, 1.7, VISNE, VISNEK, { duvar: BEYAZ, sacak: 0.35 }); sira(B, LA[0], ya, 3, 3, 3.4, 1.4, 1.3); sira(B, LA[1], ya, 3, 3, 3.6, 1.3, 1.3); sira(B, LA[3], ya, 3, 3, 3.3, 1.5, 1.4, { atla: (s, k) => k === 0 }); { const F = LA[3], n = 3; for (let e = 0; e < n; e++) { const s = (F.L * (e + 0.5)) / n; dukkan(B, F, s - 1.75, s + 1.75, ya, ya + 2.5, { kapali: e % 2 === 1, bant: ['#7c2d2f', '#3f5b52', '#38506b'][e % 3] }); } }
  for (const [P, h, yuk] of [[EK, 5.6, 1.5], [EK2, 3.4, 1.1]]) { const e = kotlu(B, P), LE = duvarlar(B, P, e.y0, h, '#e7ddcb', '#a9a59c'); besik(B, P, e.y0 + h + 0.18, yuk, '#a8293a', '#7d1c2a', { duvar: '#e7ddcb', sacak: 0.35 }); const F = LE[3], n = Math.max(2, Math.floor(F.L / 4)); for (let k = 0; k < n; k++) { const s = (F.L * (k + 0.5)) / n; dukkan(B, F, s - 1.7, s + 1.7, e.y0, e.y0 + 2.45, { kapali: k % 3 === 1, bant: ['#8a5a2f', '#7c2d2f', '#3f5b52', '#46526b'][k % 4], tente: k % 4 === 2 ? '#833d35' : null }); if (h > 5) pencere(B, F, s, e.y0 + 3.75, 1.3, 1.1); } }
}

function koseCiz(B) { // iki bölüm: batıda iki katlı, sıra pencereli; doğuda alçak
  const { W, r } = KOSE, P = dunya(W, r), { y0 } = kotlu(B, P), H = 6.7, L = duvarlar(B, P, y0, H, BEYAZ, '#b3aea3'); L.forEach((F, i) => sira(B, F, y0, 2, 3.2, 2, 1.05, 1.35, { atla: (s, k) => i === 1 || (i === 0 && k === 0 && Math.abs(s - F.L / 2) < 1.8) })); kirma(B, W, r, y0 + H + 0.22, 0.6, 3.1, VISNE, VISNEK);
  { const F = L[0], s = F.L / 2, m = F.P(s, 0, 1); camKapi(B, F, s - 1.5, s + 1.5, y0, y0 + 2.5); B.kutu(m[0], m[2], 2.1, 1, y0 + 2.7, y0 + 2.86, VISNEK, { U: F.d, alt: true }); basamak(B, F, s, 2.1, 1.5, y0); B.lamba.push(F.P(s, y0 + 2.6, 1.5)); }
  const { W: V, r: q } = KOSED, Q = dunya(V, q), e = kotlu(B, Q), M = duvarlar(B, Q, e.y0, 3.7, BEYAZ, '#b3aea3'); kirma(B, V, q, e.y0 + 3.92, 0.6, 2, VISNE, VISNEK); sira(B, M[1], e.y0, 1, 3, 2.9, 1.5, 1.4, { atla: (s) => Math.abs(s - M[1].L / 2) < 1.6 }); sira(B, M[2], e.y0, 1, 3, 2.9, 1.5, 1.4); sira(B, M[0], e.y0, 1, 3, 2.9, 1.5, 1.4);
  { const F = M[1], s = F.L / 2, m = F.P(s, 0, 0.9); camKapi(B, F, s - 1.2, s + 1.2, e.y0, e.y0 + 2.4); B.kutu(m[0], m[2], 1.7, 0.9, e.y0 + 2.6, e.y0 + 2.75, VISNEK, { U: F.d, alt: true }); basamak(B, F, s, 1.7, 1.4, e.y0); B.lamba.push(F.P(s, e.y0 + 2.5, 1.4)); }
}

export const CARSI_OLCU = { TABAN, YURU: [[[27.5, -51], [27.6, -43], [6, -38], [9, -6]], [[-52, 74], [-52, 104], [-20, 104]], [[33, 40], [30, 62]]] }; // deneme betiği için
export function carsiKur(zemin, { mobil = false } = {}) { tohumla(23); const S = bolumKur('tutak_carsi', [['okul', [20, -20], okulCiz], ['salon', [20, 25], salonCiz], ['kose', [-28, 87], koseCiz]], zemin, mobil), D = dukkanKur(zemin, { mobil }); if (!D) return S;
  S.grup.add(D.grup); const eski = zemin.engelMi; zemin.engelMi = (x, z, ...k) => D.engelMi(x, z) || (eski ? eski(x, z, ...k) : false);
  return { ...S, geceAyarla: (g = 0) => { S.geceAyarla(g); D.geceAyarla(g); }, sayi: { ...S.sayi, cizim: S.sayi.cizim + D.sayi.cizim, ucgen: S.sayi.ucgen + D.sayi.ucgen, tabela: D.sayi.tabela, dukkanOnu: D.sayi.dukkanOnu } };
}
