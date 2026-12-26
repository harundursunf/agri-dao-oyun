// Şerife Bacı Anadolu Lisesi (Ağrı Merkez, doğu girişi, fen lisesinin güney komşusu): şeftali sıvalı, kollu dört katlı okul, önünde bordo makaslı sundurma ve boydan boya taş merdiven, geniş taş avlu (kodla çizim).
//   SERIFEBACI_YER | serifebaciVeri(sehir): dunyaKur'dan önce | serifebaciBos(x, z) | serifebaciKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun kapısında çekilmiş bir fotoğraf (tabelası okunuyor; Patnos Haber Gazetesi, 25.09.2026, "Ağrı'da öğrencilerden kuşaklar arası hafızaya dijital arşiv"). Sundurma, tabela, kapı, pencere ve merdiven ölçüleri bu fotoğrafın kamera yeri çözülerek çıkarıldı.
//   Gövdenin çizgisi, çatılar, çatıdaki üçgen alınlık, avlu, saha ve ağaç sıraları uydudan. Yapının hangisi olduğu: okulun stratejik planı yerleşkede "1 ana bina, 1 pansiyon binası" der; uyduda iki yapı var, sundurma büyüğünün önünde. Pansiyon oyunun kendi binasıdır (dış fotoğrafı yok).
// TAHMİN: giriş dışındaki cepheler (aynı pencere düzeni sürdürüldü), subasmanın kaplaması, arka kapı, kat yüksekliği (komşu okulla eşit gölge boyundan), araç kapısı ve kulübenin cephesi, tel duvarın biçimi, alınlığın yüzü.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, kirma, besik, izgara, camKapi, parca, cokgen, TIP, SOGUK, yerAc, duvarAyikla } from './tutak-ortak.js';
import { duvarKaydet } from './tutak-cephe.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, tel, kanat, kulube, rampa, merkezMi, yuvarla, yolEkle } from './okul-ortak.js';

const O = [2943.1, 783.6], W = cerceve(O, 0.6), G = cerceve([2903.6, 805.7], 90), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u doğuya, v güneye (avluya); G: araç kapısı, +v dışarıya (batıdaki sokağa)
const SIVA = '#edccb4', SOVE = '#dfc1aa', TAS = '#b7afa3', DAM = '#96514f', SACAK = '#54312f', BORDO = '#985651', MAKAS = '#7f4743', DEMIR = '#232527', GRI = '#aeb0ab', DOGRAMA = '#f3f2ee';
const H = 13.3, KH = 3.2, KAT = 1.6, EGIM = 0.31, TV = 6.5, SV = 4.9; // H: zemin kat döşemesinden saçağa; KAT: döşemenin avludan yüksekliği; TV: terasın, SV: sundurmanın ön kenarı
// sağ yarının dış çizgisi (u, v) ve o noktadan başlayan kenarın adı; sol yarı bunun aynasıdır
const SAG = [[12.6, 0.9, 'yanak'], [12.6, 0, 'cephe'], [26.2, 0, 'cephe'], [26.2, -7.8, 'omuz'], [29, -7.8, 'cephe'], [29, -11.1, 'omuz'], [30.9, -11.1, 'cephe'], [30.9, -30.8, 'cephe'], [20.9, -30.8, 'cephe'], [20.9, -27.3, 'cephe'], [13.4, -27.3, 'cephe'], [13.4, -13.5, 'cephe'], [6.6, -13.5, 'cephe'], [6.6, -18.8, 'arka']];
const CIZGI = [[-12.6, 0.9, 'on'], ...SAG, ...SAG.slice(1).reverse().map(([u, v], i) => [-u, v, SAG[SAG.length - 2 - i][2]])];
const TERAS = [-4.95, 0.9, 4.95, TV], KULUBE = [2904.9, 811.3, 2909.3, 815.7];
const TABAN = { ana: CIZGI.map((q) => W(q[0], q[1])), teras: dunya(W, TERAS), kulube: [[KULUBE[0], KULUBE[3]], [KULUBE[2], KULUBE[3]], [KULUBE[2], KULUBE[1]], [KULUBE[0], KULUBE[1]]] };
const KAMPUS = [[2903, 744.2], [2977, 747.4], [3022.8, 749.4], [3033, 749.9], [3033, 831], [2945, 834.5], [2920.4, 835], [2920.4, 829], [2903.5, 829]]; // güneybatı köşedeki küçük yapı dışarıda kalır
const AVLU = [[[2903.5, 800.8], [2909.5, 800.8], [2909.5, 784], [3011, 784], [3011, 809.5], [3009.5, 824.5], [2977, 825.8], [2928, 826.3], [2927.5, 811.2], [2903.5, 810.8]], [[2975.5, 752], [2981.8, 752], [2981.8, 786], [2975.5, 786]]], ADA = [2965, 802.5, 5], SAHA = [2981, 810.5, 3003, 823.5];
const halka = ([x, z, r], n) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), z + r * Math.sin((i / n) * 2 * Math.PI)]);
const CIM = [halka(ADA, 12), [[2906, 811.4], [2927, 811.4], [2927, 826], [2906, 826]], [[2920.6, 826.6], [3010, 825], [3032, 824], [3032, 830.6], [2945, 834], [2920.6, 834.5]], [[3011.5, 786], [3032, 786], [3032, 824], [3010.5, 824]]];
const YOL = [[2898.06, 805.6], [2903.4, 805.7], [2912, 805.9]], RAMPA = [-2.5, 2.5, -8.2, -10.9, -15.4];
const AGAC = [...[2923, 2927.4, 2932, 2937, 2942, 2946.6, 2951.4, 2956.4, 2961.2, 2966.4, 2971.4, 2976, 2982, 2987.6, 2993, 2998.4, 3003.6, 3009].flatMap((x, i) => [[x, 827 - (x - 2923) * 0.012, 2, 2.6 + (i % 3) * 0.4], ...(i % 5 === 3 ? [] : [[x + 1.4, 831.8 - (x - 2923) * 0.022, 2, 2.4 + ((i + 1) % 3) * 0.4]])]),
  ...[750, 756.4, 762, 768.6, 775, 781.4, 788, 794.6].map((z, i) => [2905.3, z, 2, 2.6 + (i % 3) * 0.35]), [2912, 814.6, 2, 2.8], [2915.8, 813.6, 2, 3], [2920, 813.8, 2, 3.2], [2924.8, 815, 2, 3.4], [2926, 821.6, 2, 2.8], [2908.4, 824, 2, 2.6],
  [3013.4, 801.4, 2, 5.4], [3006.6, 814.6, 2, 7], [2987.4, 825.2, 2, 4.6], [3017, 806.4, 3, 3.2], [3020.6, 812, 3, 3], [3026, 808.6, 3, 3.4], [3015.4, 818.6, 3, 3], [3022.4, 820.4, 3, 3.2], [3028.6, 816, 3, 3], [3029.4, 802, 2, 4.2], [3029.8, 786.8, 2, 4], [3018.6, 796.4, 3, 3]];
const ARAC = [[2915, 797, 90], [2920, 797, 90]];
export const SERIFEBACI_YER = [{ x: 2962, z: 795, r: 90 }];
export const serifebaciBos = (x, z) => x > 2902 && x < 3034 && z > 744 && z < 836 && icinde(x, z, KAMPUS);
export function serifebaciVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezSerifebaci) return 0; const n = yerAc(sehir, 'serifebaci', TABAN); duvarAyikla(sehir, serifebaciBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, ...AVLU.map((p) => ({ p: yuvarla(p), t: 'otopark' })), ...CIM.map((p) => ({ p: yuvarla(p), t: 'bahce' }))); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC); (sehir.otoparkArac ??= []).push(...ARAC);
  yolEkle(sehir, YOL, 5, 'servis', { kose: 3 }); sehir.merkezSerifebaci = true; return n;
}

let ON = null; // tabelanın yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const y0 = B.Y(...W(0, 9.4)) + KAT, y = (h) => y0 + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y0 + h, w[1]]; }, L = yuzler(TABAN.ana), pen = { kat: 4, kh: KH, w: 1.05, h: 1.3, alt: 1, stil: 1, cerceve: DOGRAMA, sove: SOVE };
  // gövde: sıvalı duvar, beton subasman, her yüzde aynı aralıkla pencere
  L.forEach((F, i) => { const ad = CIZGI[i][2], n = Math.floor((F.L - 0.3) / 2.5), pay = (F.L - n * 2.5) / 2, on = ad === 'on', arka = ad === 'arka', m = F.L / 2; duvarKaydet(B, F, y0, y(H), SIVA); B.engel.push([...F.a, ...F.b, 0.15]);
    const g = Math.min(...[0, 0.5, 1].map((s) => { const p = F.P(F.L * s, 0); return B.Y(p[0], p[2]); })); parca(B, F, 0, F.L, g - 1, y(-0.12), TAS, 0.045, TIP.BETON); parca(B, F, 0, F.L, y(-0.12), y(0.62), SIVA, 0.012);
    if (ad === 'yanak' || ad === 'omuz' || n < 1) return; izgara(B, F, { ...pen, n, P: 2.5, pay, atla: (s, k) => (on ? (k === 0 && Math.abs(s - m) < 4.6) || (k === 1 && Math.abs(s - m) < 2) : arka && k === 0 && Math.abs(s - m) < 1.6) });
    if (!B.mobil && F.L > 6) for (let k = 0; k < 4; k++) for (let e = 0; e < n; e++) { const s = pay + (e + 0.5) * 2.5; if (!(on && Math.abs(s - m) < (k ? (k > 1 ? 0 : 2) : 4.6)) && !(arka && !k && Math.abs(s - m) < 1.6)) parca(B, F, s - 0.03, s + 0.03, y(k * KH + 1.02), y(k * KH + 2.28), DOGRAMA, 0.014, TIP.PVC); }
    // giriş: dört siyah demir kapı, altı dolu, üstü parmaklıklı cam
    if (on) for (const e of [-3.75, -1.25, 1.25, 3.75]) { const a = m + e - 1.02, b = m + e + 1.02; camKapi(B, F, a, b, y(0), y(2.5), { cerceve: DEMIR, kanat: 1.02 }); parca(B, F, a, b, y(0.02), y(0.95), '#2a2d31', 0.09, TIP.METAL); parca(B, F, a, b, y(1.98), y(2.04), DEMIR, 0.085, TIP.METAL); parca(B, F, m + e - 0.05, m + e + 0.05, y(0), y(2.5), DEMIR, 0.095, TIP.METAL);
      if (!B.mobil) for (let k = 1; k < 12; k++) if (k !== 6) parca(B, F, a + k * 0.17 - 0.011, a + k * 0.17 + 0.011, y(0.95), y(2.48), DEMIR, 0.085, TIP.METAL); }
    if (arka) { camKapi(B, F, m - 0.95, m + 0.95, y(0), y(2.3), { cerceve: '#d9d8d2' }); const A = cerceve(W(0, -18.8), 180.6), t = B.Y(...A(0, 4.6)), z = y(-0.02), k = (u, v) => { const w = A(u, v); return [w[0], z, w[1]]; }; cokgen(B, [k(-1.5, 0), k(1.5, 0), k(1.5, 1.6), k(-1.5, 1.6)], GRI, UST, TIP.BETON); yuruAlan(B, A, [-1.5, 0, 1.5, 1.62], z); const { uc } = merdiven(B, A, { u0: -1.5, u1: 1.5, v0: 1.6, ust: z, alt: t, renk: ['#a9aca8', '#a1a4a1'], alin: '#c4c5c0' });
      for (const s of [-1, 1]) { prizma(B, A, [[0, t - 0.6], [uc + 0.1, t - 0.6], [uc + 0.1, t + 0.2], [1.6, z + 0.06], [0, z + 0.06]], s < 0 ? -1.66 : 1.5, s < 0 ? -1.5 : 1.66, GRI, { tip: TIP.BETON }); korkuluk(B, [k(s * 1.44, 0.05), k(s * 1.44, 1.56)], { adim: 0.5, renk: DEMIR, h: 1 }); B.engel.push([...A(s * 1.58, 1.6), ...A(s * 1.58, uc + 0.1), 0.09]); } // arka kapının merdiveni
      const p = F.P(m, 0, 0.8); B.kutu(p[0], p[2], 1.6, 0.8, y(2.75), y(2.9), SACAK, { U: F.d, alt: true }); } });
  // çatılar: hepsi aynı eğimde; kollar ortaya girer. Ön saçağın ortasında üçgen alınlık, doğuda çatıdan taşan merdiven kulesi
  [[-26.2, -13.5, 26.2, 0], [-12.6, -13.5, 12.6, 0.9], ...[1, -1].flatMap((s) => [[13.4, -27.3, 26.2, 0], [20.9, -30.8, 30.9, -11.1], [20, -20, 29, -7.8]].map(([a, b, c, d]) => (s > 0 ? [a, b, c, d] : [-c, b, -a, d]))), [-6.6, -18.8, 6.6, -5]].forEach((r, i) => kirma(B, W, r, y(H + i * 0.012), 0.9, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.9) * EGIM, DAM, SACAK));
  besik(B, [[-4.9, 1.84], [4.9, 1.84], [4.9, -3.6], [-4.9, -3.6]].map((p) => W(...p)), y(H + 0.05), 1.62, DAM, SACAK, { sacak: 0, duvar: SIVA });
  { const r = [7.9, -13.5, 13.4, -4.9], P = dunya(W, r); yuzler(P).forEach((F) => parca(B, F, 0, F.L, y(H - 0.2), y(H + 2), SIVA, 0)); kirma(B, W, r, y(H + 2), 0.6, 3.35 * EGIM, DAM, SACAK); }
  // teras ve boydan boya taş merdiven; iki yanda siyah demir korkuluk
  const yer = B.Y(...W(0, 9.4)), [t0, tb, t1, tv] = TERAS; cokgen(B, [q(t0, tb, 0), q(t1, tb, 0), q(t1, tv, 0), q(t0, tv, 0)], GRI, UST, TIP.BETON); yuruAlan(B, W, [t0, tb, t1, tv + 0.02], y0);
  const { uc } = merdiven(B, W, { u0: t0, u1: t1, v0: tv, ust: y0, alt: yer, bas: 0.3, renk: ['#a9aca8', '#a1a4a1'], alin: '#c4c5c0' });
  for (const s of [-1, 1]) { const F = s < 0 ? yuz(W(t0, tb), W(t0, tv)) : yuz(W(t1, tv), W(t1, tb)); parca(B, F, 0, F.L, yer - 0.9, y(-0.1), TAS, 0, TIP.BETON); parca(B, F, 0, F.L, y(-0.1), y(0.02), GRI, 0.03, TIP.BETON);
    prizma(B, W, [[tv - 0.02, yer - 0.6], [uc + 0.1, yer - 0.6], [uc + 0.1, yer + 0.2], [tv, y(0.04)], [tv - 0.02, y(0.04)]], s < 0 ? t0 - 0.16 : t1, s < 0 ? t0 : t1 + 0.16, GRI, { tip: TIP.BETON }); B.engel.push([...W(s * 5.03, tv), ...W(s * 5.03, uc + 0.1), 0.09]);
    korkuluk(B, [q(s * 4.87, tb + 0.1, 0), q(s * 4.87, tv - 0.06, 0)], { adim: B.mobil ? 1.1 : 0.3, renk: DEMIR, h: 1, bar: [0.1, 1] }); }
  // sundurma: bordo oluklu sac alın, altı galvaniz sac, bordo boru makaslar, koyu direkler
  { const e = 5.6, alt = 3.33, sac = 3.69, tepe = 5.2, v0 = 0.95, M = B.mobil ? B.A : B.M, bo = (a, b, r = 0.045) => B.boru(q(...a), q(...b), r, MAKAS, { m: B.mobil ? 3 : 4, G: M }), dam = (u) => tepe - ((tepe - sac) * Math.abs(u)) / e;
    for (const s of [-1, 1]) { cokgen(B, [q(s * e, v0, sac), q(0, v0, tepe), q(0, SV, tepe), q(s * e, SV, sac)], '#8d4a50', UST, TIP.SAC); cokgen(B, [q(s * e, v0, sac - 0.05), q(0, v0, tepe - 0.05), q(0, SV - 0.02, tepe - 0.05), q(s * e, SV - 0.02, sac - 0.05)], '#c9ccc9', ALT, TIP.SAC);
      const F = s < 0 ? yuz(W(-e, v0), W(-e, SV)) : yuz(W(e, SV), W(e, v0)); parca(B, F, 0, F.L, y(alt), y(sac), BORDO, 0, TIP.SAC); }
    const F = yuz(W(-e, SV), W(e, SV)); cokgen(B, [F.P(0, y(alt)), F.P(F.L, y(alt)), F.P(F.L, y(sac)), F.P(e, y(tepe)), F.P(0, y(sac))], BORDO, F.n, TIP.SAC, { kod: (i) => [0, [0, F.L, F.L, e, 0][i], TIP.SAC, 0, 5] });
    cokgen(B, [q(-e, SV - 0.03, alt), q(e, SV - 0.03, alt), q(e, SV - 0.03, sac), q(0, SV - 0.03, tepe), q(-e, SV - 0.03, sac)], '#6b2630', [-W.V[0], 0, -W.V[1]], TIP.METAL); // alnın arka yüzü
    for (const s of [-1, 1]) B.boru(q(s * (e + 0.05), SV, sac + 0.02), q(0, SV, tepe + 0.04), 0.05, '#4c4b49', { m: 4, G: M }); // kenar başlığı
    // makaslar: duvar dibinde, ortada ve önde; alt başlık, eğik üst başlık, dikme ve çapraz
    for (const v of B.mobil ? [2.9] : [1.08, 2.9, 4.6]) { bo([-5.3, v, 3.05], [5.3, v, 3.05], 0.05); for (const s of [-1, 1]) { bo([s * 5.3, v, dam(5.3) - 0.14], [0, v, tepe - 0.14], 0.05); if (B.mobil) continue; for (let k = 0; k <= 5; k++) { const u = k * 0.98; if (k || s > 0) bo([s * u, v, 3.05], [s * u, v, dam(u) - 0.14], 0.035); if (k < 5) bo([s * (u + 0.98), v, 3.05], [s * u, v, dam(u) - 0.14], 0.03); } } }
    for (const s of [-1, 1]) { bo([s * 5.3, v0 + 0.1, 3.05], [s * 5.3, SV - 0.1, 3.05]); if (B.mobil) continue; bo([s * 5.3, v0 + 0.1, 3.48], [s * 5.3, SV - 0.1, 3.48]); for (let k = 0; k < 6; k++) { const a = v0 + 0.1 + k * 0.62; bo([s * 5.3, a, k & 1 ? 3.05 : 3.48], [s * 5.3, a + 0.62, k & 1 ? 3.48 : 3.05], 0.028); } }
    if (!B.mobil) for (const u of [-3.6, -1.8, 1.8, 3.6]) bo([u, v0, dam(u) - 0.09], [u, SV - 0.05, dam(u) - 0.09], 0.03); // aşıklar
    for (const u of [-4.95, 0, 4.95]) for (const v of [1.08, 4.6]) { const p = W(u, v); B.boru([p[0], y0 - 0.02, p[1]], [p[0], y(3.08), p[1]], 0.065, '#3c4146', { m: B.mobil ? 4 : 8, G: M }); B.engel.push([...p, p[0] + 0.01, p[1], 0.1]); }
    B.kutu(...W(0, SV + 0.05), 2.73, 0.045, y(3.45), y(4.43), '#dfe2dc', { U: W.U, alt: true }); ON = { F: yuz(W(-2.73, SV + 0.1), W(2.73, SV + 0.1)), y };
    const m = W(0, 2.9); B.lamba.push([m[0], y(2.9), m[1]]); B.kutu(...m, 0.7, 0.08, y(2.92), y(2.98), '#f4f2ea', { U: W.U, alt: true, gece: [SOGUK, 0.7] }); }
}

function avlu(B) {
  const D = { h: 1.7, dh: 0.5, duvar: '#b3ab9d', ust: '#c2bbae', demir: '#4a4f50', adim: 3.2, ince: false };
  tel(B, [[2903.1, 744], [2903.4, 802.2]], D); tel(B, [[2903.6, 809.2], [2903.8, 828.8], [2906.6, 828.9]], D); tel(B, [[2921, 834.9], [2945, 834.4], [3028.6, 831.2]], D); tel(B, [[3032.8, 830.8], [3032.8, 749.8], [3022.8, 749.2]], D);
  // araç kapısı: iki kare ayak, içeri açık iki kanat, güneyinde kulübe
  for (const z of [802.5, 808.9]) { const v = B.Y(2903.5, z); B.kutu(2903.5, z, 0.25, 0.25, v - 0.4, v + 2.3, '#d8cbb8', {}); B.kutu(2903.5, z, 0.32, 0.32, v + 2.3, v + 2.42, GRI, { alt: true }); B.engel.push([2903.5, z, 2903.51, z, 0.27]); }
  kanat(B, [2903.9, 802.55], [2906.8, 802.3], { demir: DEMIR }); kanat(B, [2903.9, 808.85], [2906.8, 809.1], { demir: DEMIR });
  kulube(B, cerceve([(KULUBE[0] + KULUBE[2]) / 2, (KULUBE[1] + KULUBE[3]) / 2], 0), [-2.2, -2.2, 2.2, 2.2], { duvar: SIVA, dam: '#a8453f', sacak: SACAK, kapi: 2, pencere: [1, 3], tasma: 0.4, yuk: 0.85, h: 2.6 });
  rampa(B, G, RAMPA, 0.4, '#8d8880');
  // yuvarlak çim adanın bordürü, saha betonu
  { const P = halka([ADA[0], ADA[1], ADA[2] + 0.1], B.mobil ? 10 : 24); P.forEach((a, i) => { const b = P[(i + 1) % P.length], ya = B.Y(...a), yb = B.Y(...b), k = (p, r) => [ADA[0] + (p[0] - ADA[0]) * r, ADA[1] + (p[1] - ADA[1]) * r], n = [a[0] + b[0] - 2 * ADA[0], 0, a[1] + b[1] - 2 * ADA[1]], l = Math.hypot(n[0], n[2]), i0 = k(a, 0.965), i1 = k(b, 0.965); B.A.cok([[i0[0], ya + 0.17, i0[1]], [i1[0], yb + 0.17, i1[1]], [b[0], yb + 0.17, b[1]], [a[0], ya + 0.17, a[1]]], '#c9c4b9', UST); B.A.cok([[a[0], ya - 0.05, a[1]], [b[0], yb - 0.05, b[1]], [b[0], yb + 0.17, b[1]], [a[0], ya + 0.17, a[1]]], '#bdb8ad', [n[0] / l, 0, n[2] / l]); }); }
  B.yama([[SAHA[0], SAHA[3]], [SAHA[2], SAHA[3]], [SAHA[2], SAHA[1]], [SAHA[0], SAHA[1]]], 0.06, '#c3b8a6');
}
const levhalar = ({ F, y }) => [{ F, s: [0, F.L], y: [y(3.45), y(4.43)], o: 0.01, px: [1024, 184], ciz: (g, w, h) => {
  dolgu(g, '#c9d873', 0, 0, w, h); g.fillStyle = '#f4f4f2'; const a = 14, r = h / 2 - 8, x1 = w - 12; g.beginPath(); g.moveTo(a, 10); g.lineTo(x1 - r, 10); g.arc(x1 - r, h / 2, h / 2 - 10, -Math.PI / 2, Math.PI / 2); g.lineTo(a, h - 10); g.closePath(); g.fill();
  g.strokeStyle = '#c9d873'; g.lineWidth = 4; g.beginPath(); g.arc(106, h / 2, 68, 0, Math.PI * 2); g.stroke(); yazi(g, 'AĞRI - MERKEZ', 212, 56, 25, '#5a5a5c', { hiza: 'left' }); yazi(g, 'ŞERİFE BACI ANADOLU LİSESİ', 208, 106, 54, '#5a5a5c', { hiza: 'left', en: 742 }); } }];
export const serifebaciKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_serifebaci', [['yapi', O, yapi], ['avlu', [2965, 800], avlu]], zemin, mobil); return levhaKur(R, 'merkez_serifebaci', O, zemin, levhalar(ON), { mobil, boy: 256 }); };
export const SERIFEBACI_OLCU = { TABAN, YURU: [[G(0, 3), G(0, -18)], [G(0, -18), [2936, 803], W(1.25, 14), W(1.25, 1.6)], [W(0, -26), W(0, -19.4)]] };
