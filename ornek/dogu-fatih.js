// Fatih İlkokulu / Ortaokulu / İmam Hatip Ortaokulu (Doğubayazıt, Uluyol Mah.): altı koyu gri, üstü açık dört katlı okul; taş subasman, köşede ayaklı giriş sundurması (kodla çizim).
//   FATIH_YER | fatihVeri(sehir): dunyaKur'dan önce | fatihBos(x, z) | fatihKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun avludan çekilmiş köşe fotoğrafı (iletisim/kurumlar/foto-dogubayazit/fatih.jpg); yer, taban ve doğu uçtaki çıkıntı uydudan (Bing ve Esri, ±2 m).
// TAHMİN: fotoğrafın uzun yüzü güney, kısa yüzü doğu sayıldı; kuzey ve batı yüzler (aynı düzenle), kat boyu 3,2 m, merdivenin ve uçtaki giriş köşkünün ölçüsü, bahçe duvarı, araba kapısının ve tabelanın yeri, direk ve kavaklar.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, doguMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-5040, -2232.5], ACI = 354, W = cerceve(O, ACI), UST = [0, 1, 0]; // u doğuya, v güneye
const G = cerceve([-5002.8, -2240], 270); // doğu duvarındaki araba kapısı, +v dışarıya
const P2 = cerceve(W(-17.4, 14.5), ACI - 90); // batı uçtaki giriş köşkü, +v doğuya
const ACIK = '#b8b0a9', KOYU = '#37383d', TAS = '#8a8274', DAM = '#7c3d38', ALIN = '#453536', CERCEVE = '#e6e3dc', KARA = '#26282c', BORU = '#44464b';
const SUB = 2.1, KH = 3.2, SA = SUB + 4 * KH + 0.1; // subasman, kat, saçak altı
const DU = 18, CU = 21.6, TU = 22.2; // girintili doğu yüzü, çıkıntının yüzü, sundurmanın önü
const PL = [[-20, 11], [DU, 11], [DU, 0], [CU, 0], [CU, -11], [-20, -11]];
const TERAS = [DU, 0, TU, 11];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, TERAS), terasKosk: dunya(P2, [-2.6, -4.6, 2.6, 0]) };
const KAMPUS = [G(3.35, 0), [-5002.8, -2256], [-5005, -2261.6], [-5030, -2260], [-5058, -2256], [-5069, -2251], [-5069, -2212], [-5019, -2212], [-5019, -2197], [-5002.8, -2197], G(-3.35, 0)];
const YOL = [[-4997.5, -2240], G(0, -3)];
const AGAC = [[-5065.5, -2246, 0, 11], [-5066, -2238, 0, 12.5], [-5066, -2222, 0, 10]];
export const FATIH_YER = [{ x: -5040, z: -2232, r: 45 }];
export const fatihBos = (x, z) => x > -5075 && x < -4999 && z > -2268 && z < -2190 && icinde(x, z, KAMPUS);
export function fatihVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguFatih) return 0; const n = yerAc(sehir, 'fatih', TABAN, { sil: [W(0, 0)], temiz: [KAMPUS] }); duvarAyikla(sehir, fatihBos); duvarKes(sehir, fatihBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => a.map((v) => Math.round(v * 100) / 100)));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.doguFatih = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(22, 14)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(SUB), SA - SUB, ACIK, { borusuz: true });
  const P = 1.8, iz = { stil: 1, sove: CERCEVE, kat: 4, kh: KH, P, w: 1.15, h: 1.75, alt: 0.9 };
  L.forEach((F, i) => {
    pano(B, F, 0, F.L, y(SUB), y(SUB + 2 * KH), KOYU, 0.014);
    parca(B, F, -0.06, F.L + 0.06, y(SUB + 2 * KH - 0.08), y(SUB + 2 * KH + 0.07), '#d9d5cd', 0.05);
    parca(B, F, -0.04, F.L + 0.04, y(-1.5), y(SUB), TAS, 0.05, TIP.TAS); parca(B, F, -0.07, F.L + 0.07, y(SUB - 0.1), y(SUB + 0.04), '#a9a398', 0.08);
    if (i === 1) return; // girintili yüz sağır: altında sundurma ve kapılar
    const n = i === 3 ? 2 : Math.floor((F.L - 0.2) / P), pay = i === 3 ? 0.8 : (F.L - n * P) / 2, atla = i === 2 ? (s, k) => !k : undefined;
    izgara(B, F, { ...iz, n, pay, atla });
    // üst iki katta (açık sıva) koyu pencere çevresi
    if (ince) for (let k = 2; k < 4; k++) for (let j = 0; j < n; j++) { const s = pay + P * (j + 0.5), a = y(SUB + k * KH + iz.alt), b = a + iz.h, r = iz.w / 2; for (const [s0, s1, h0, h1] of [[-r - 0.24, -r - 0.02, -0.22, b - a + 0.24], [r + 0.02, r + 0.24, -0.22, b - a + 0.24], [-r - 0.02, r + 0.02, -0.22, -0.02], [-r - 0.02, r + 0.02, b - a + 0.02, b - a + 0.24]]) parca(B, F, s + s0, s + s1, a + h0, a + h1, KARA, 0.04); }
    // taş subasmandaki bodrum pencereleri
    if (i === 0 || i === 4) for (let j = 1; j < n; j += 2) tekPencere(B, F, pay + P * (j + 0.5), y(0.9), 0.9, 0.55, { sove: KARA, cerceve: '#e8eae9' });
    if (i === 3) { parca(B, F, 1.2, 4.4, y(1.05), y(1.75), KARA, 0.09, TIP.PVC); if (ince) for (let s = 1.6; s < 4.3; s += 0.4) parca(B, F, s, s + 0.05, y(1.05), y(1.75), '#7d8084', 0.1, TIP.METAL); }
  });
  // köşelerdeki koyu yağmur boruları
  for (const [u, v] of [[DU + 0.12, 11.12], [CU + 0.12, 0.12], [CU + 0.12, -11.12], [-20.12, 11.12]]) B.boru(q(u, v, 0.2), q(u, v, SA - 0.05), 0.09, BORU, { m: ince ? 6 : 4 });

  // ---- giriş sundurması: taş kaide, koyu dolu korkuluk, ayaklar, kırmızı küçük dam ----
  const [a, c, b, d] = TERAS;
  { const F = yuz(W(b, d), W(b, c)); parca(B, F, 0, F.L, y(-1.5), y(SUB), TAS, 0, TIP.TAS); }
  { const F = yuz(W(CU, c), W(b, c)); parca(B, F, 0, F.L, y(-1.5), y(SUB), TAS, 0, TIP.TAS); }
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#a9a398', UST, TIP.MERMER); yuruAlan(B, W, [a, c + 0.05, b, d + 0.01], y(SUB));
  prizma(B, W, [[c, y(SUB - 0.05)], [d, y(SUB - 0.05)], [d, y(SUB + 0.15)], [d - 3.4, y(SUB + 1.2)], [c, y(SUB + 1.2)]], b - 0.24, b + 0.02, KOYU);
  prizma(B, W, [[c, y(SUB - 0.05)], [c + 0.22, y(SUB - 0.05)], [c + 0.22, y(SUB + 1.2)], [c, y(SUB + 1.2)]], CU, b - 0.2, KOYU);
  { const r = '#e4e4e0', k = [q(b + 0.06, d - 0.1, SUB + 0.3), q(b + 0.06, d - 3.4, SUB + 1.34), q(b + 0.06, c + 0.1, SUB + 1.34)]; for (let i = 0; i < 2; i++) B.boru(k[i], k[i + 1], 0.05, r, { m: 4 }); }
  B.engel.push([...W(b, c), ...W(b, d), 0.12], [...W(CU, c), ...W(b, c), 0.12]);
  for (const v of [0.35, 5.2, 10.65]) { B.kutu(...W(b - 0.32, v), 0.42, 0.42, y(SUB), y(4.75), KOYU, { U: W.U, ust: false }); B.engel.push([...W(b - 0.32, v), ...W(b - 0.31, v), 0.26]); }
  { const R = [a, c - 0.1, b + 0.15, d + 0.15]; for (const F of [yuz(W(R[0], R[3]), W(R[2], R[3])), yuz(W(R[2], R[3]), W(R[2], R[1])), yuz(W(R[2], R[1]), W(R[0], R[1]))]) parca(B, F, 0, F.L, y(4.65), y(5.05), KOYU, 0); kirma(B, W, R, y(5.3), 0.3, 0.55, DAM, DAM, '#8d8a84'); }
  // girintili yüzdeki iki koyu kapı
  { const F = L[1]; for (const s of [2.6, 6.8]) camKapi(B, F, s - 0.9, s + 0.9, y(SUB), y(SUB + 2.4), { cerceve: '#22262a', kanat: 0.9, o: 0.06 }); }
  // güney köşedeki merdiven
  const dip = B.Y(...W(20, 16)), m = merdiven(B, W, { u0: a + 0.3, u1: b - 0.3, v0: d, ust: y(SUB), alt: dip, bas: 0.34, h: 0.165, renk: ['#a7a298', '#9d988e'], alin: '#86817a' });
  for (const u of [a + 0.3, b - 0.3]) { B.boru(q(u, d, SUB + 0.95), [W(u, m.uc + 0.2)[0], dip + 1, W(u, m.uc + 0.2)[1]], 0.04, KARA, { m: 4 }); for (const [v, h] of [[d, y(SUB)], [m.uc + 0.2, dip]]) B.boru([W(u, v)[0], h - 0.2, W(u, v)[1]], [W(u, v)[0], h + 1, W(u, v)[1]], 0.04, KARA, { m: 4 }); B.engel.push([...W(u, d), ...W(u, m.uc), 0.08]); }

  // ---- çatı: ana kırma dam, doğu ucunda öne çıkan kanadın damı ----
  [[-20, -11, DU, 11], [6, -11, CU, 0]].forEach((r, i) => kirma(B, W, r, y(SA + 0.24 + i * 0.02), 0.75, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.75) * (i ? 0.36 : 0.28), DAM, ALIN));
  for (const u of [-9, 7]) B.kutu(...W(u, -2), 0.5, 0.5, y(SA + 1), y(SA + 4), '#8d8880', { U: W.U, ustRenk: '#3d3a38' });
}

function avlu(B) {
  const ince = !B.mobil;
  // batı uçtaki giriş köşkü: taş kaide, merdiven, dört açık renk ayak, kırma dam
  { const zt = B.Y(...P2(0, 1.5)), y = (h) => zt + h, q = (u, v, h) => { const w = P2(u, v); return [w[0], y(h), w[1]]; };
    const R = [-2.6, -4.6, 2.6, 0];
    for (const F of [yuz(P2(R[0], 0), P2(R[2], 0)), yuz(P2(R[2], 0), P2(R[2], R[1])), yuz(P2(R[2], R[1]), P2(R[0], R[1])), yuz(P2(R[0], R[1]), P2(R[0], 0))]) parca(B, F, 0, F.L, y(-1.5), y(1.15), TAS, 0, TIP.TAS);
    cokgen(B, [q(R[0], R[1], 1.15), q(R[2], R[1], 1.15), q(R[2], 0, 1.15), q(R[0], 0, 1.15)], '#a9a398', UST, TIP.MERMER); yuruAlan(B, P2, [R[0], R[1], R[2], 0.01], y(1.15));
    for (const u of [-2.25, 2.25]) for (const v of [-4.25, -0.35]) { B.kutu(...P2(u, v), 0.42, 0.42, y(1.15), y(4.25), ACIK, { U: P2.U, ust: false }); B.engel.push([...P2(u, v), ...P2(u + 0.01, v), 0.26]); }
    for (const F of [yuz(P2(R[0], 0), P2(R[2], 0)), yuz(P2(R[2], 0), P2(R[2], R[1])), yuz(P2(R[2], R[1]), P2(R[0], R[1])), yuz(P2(R[0], R[1]), P2(R[0], 0))]) parca(B, F, 0, F.L, y(3.85), y(4.4), ACIK, 0);
    kirma(B, P2, R, y(4.62), 0.4, 0.9, '#6f5357', ALIN, '#cfc9be');
    const m = merdiven(B, P2, { u0: -1.9, u1: 1.9, v0: 0, ust: y(1.15), alt: B.Y(...P2(0, 2.4)), bas: 0.34, h: 0.165, renk: ['#a7a298', '#9d988e'], alin: '#86817a' });
    for (const u of [-1.9, 1.9]) { B.boru(q(u, 0, 2.1), q(u, m.uc + 0.2, 1), 0.04, KARA, { m: 4 }); B.boru(q(u, 0, 1), q(u, 0, 2.1), 0.04, KARA, { m: 4 }); B.boru(q(u, m.uc + 0.2, -0.2), q(u, m.uc + 0.2, 1), 0.04, KARA, { m: 4 }); B.engel.push([...P2(u, 0), ...P2(u, m.uc), 0.08]); }
    bayrak(B, P2(3.4, -1), 6.4, 0.9, 0.3); B.engel.push([...P2(3.4, -1), ...P2(3.41, -1), 0.4]); }
  // bahçe duvarı, araba kapısı
  tel(B, KAMPUS, { duvar: '#8f8d88', ust: '#a5a29b', dh: 1.5, kal: 0.26, h: 2.05, demir: '#3a3e42', adim: 3.2, ince: false });
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.28, 0.28, g - 0.5, g + 2.3, '#8f8d88', { U: G.U }); B.kutu(...p, 0.36, 0.36, g + 2.3, g + 2.42, '#a5a29b', { U: G.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
  kanat(B, G(3.45, -0.32), G(6.3, -0.45), { h: 1.7, demir: '#2f3336' }); kanat(B, G(-6.3, -0.45), G(-3.45, -0.32), { h: 1.7, demir: '#2f3336' }); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10]);
  // yapı dibindeki alçak kaldırım
  for (const r of [[-20, 11.05, 17.8, 12], [CU + 0.05, -11, CU + 1, -0.3]]) cokgen(B, [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].map(([u, v]) => { const w = W(u, v); return [w[0], B.Y(...w) + 0.09, w[1]]; }), '#b5b0a6', UST);
  // batıdaki sokak lambası
  { const p = P2(6.5, -3), g = B.Y(...p); B.boru([p[0], g - 0.3, p[1]], [p[0], g + 8, p[1]], 0.1, '#6b7075', { m: ince ? 6 : 4 }); B.boru([p[0], g + 8, p[1]], [p[0] + 1.4, g + 8.25, p[1]], 0.07, '#6b7075', { m: 4 }); B.kutu(p[0] + 1.6, p[1], 0.35, 0.14, g + 8.18, g + 8.34, '#3b4045', { alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.2]); }
}

const levhalar = () => [
  { F: yuz(G(3.9, 0.2), G(8.3, 0.2)), s: [0, 4.4], y: [LEV + 0.45, LEV + 1.55], o: 0.03, px: [640, 160], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#eef0ee', 0, 0, w, h); g.strokeStyle = '#55606a'; g.lineWidth = 5; g.beginPath(); g.arc(72, h / 2, 52, 0, 7); g.stroke(); const r = '#17191c'; yazi(g, 'FATİH İMAM HATİP', 386, 52, 56, r, { en: w - 165 }); yazi(g, 'ORTAOKULU', 386, 114, 56, r, { en: w - 165 }); } },
];
export const fatihKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_fatih', [['okul', O, (B) => { LEV = B.Y(...G(6, 0.2)); yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_fatih', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const FATIH_OLCU = { TABAN, YURU: [[G(0, -8), W(26, 17.5), W(20, 17.5), W(20, 9)], [W(20, 17.5), W(-12, 17), P2(0, 4), P2(0, -2)]] };
