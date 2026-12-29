// İsmet Ömeroğlu İlkokulu (Ağrı Merkez, Yüzüncü Yıl): parmaklıklı bodrum üstünde üç katlı, beyaz duvarlı, orta katı bordo bantlı uzun yapı; güney kanadı öne çıkık, taş kaplı merdivenle çıkılan bordo sac saçaklı giriş (kodla çizim).
//   ISMET_YER | ismetVeri(sehir): dunyaKur'dan önce | ismetBos(x, z) | ismetKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun sitesindeki cephe fotoğrafı (iletisim/kurumlar/foto-merkez/okul2/ismet-omeroglu-ilk-1.jpg; ismetomerogluilkokulu.meb.k12.tr). Yer, taban ve çatı uydudan (Bing).
// TAHMİN: bütün ölçüler (fotoğraf oranları ve uydu; kamera çözülmedi), güney, batı ve kuzey yüzler, çatı eğimi, sahanlığın altı, avlu duvarı, araba kapısının yeri ve biçimi.
//   İkinci fotoğraftaki kemerli kapının yeri bilinmediği için çizilmedi.
import { bolumKur, cerceve, dunya, icinde, yuz, besik, parca, cokgen, tekPencere, camKapi, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, korkuluk, prizma, kanat, rampa, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';
import { delikliYuz } from './merkez-ertugrul.js';

const O = [-1384.5, 1948], W = cerceve(O, -82), S = cerceve(W(19.5, 0), -172), G = cerceve([-1386, 1866], 180), UST = [0, 1, 0]; // W: güney köşe, u kuzeye, v doğuya (avluya); S: merdiven (v kuzeye iner); G: araba kapısı, +v dışarıya
const BEYAZ = '#dbd4cd', BORDO = '#74433f', TAS = '#8f887a', DAM = '#d2d4d3', ALIN = '#c9c6c0', SAC = '#5e3335', KOYU = '#322e30', DEMIR = '#35373c', PARMAK = '#b49a8a', BETON = '#aaa398';
const H = 12.8, ZE = 3.2, BANT = [5.8, 9.45], KAT = [4.15, 7.45, 10.75], PH = 1.4, PW = 1.2, BOD = 0.85, BH = 0.75;
const L = 24.5, K = 51.5, D = -15.5, I = -6.5, B2 = -20.5; // güney kanat u 0..L, v D..0; kuzey kanat u L..K, v B2..I
const PL = [[0, 0], [L, 0], [L, I], [K, I], [K, B2], [L, B2], [L, D], [0, D]];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), terasGiris: dunya(W, [14.5, 0, 24.9, 3.2]) };
const KAMPUS = [[-1404, 1866], [-1368.2, 1866], [-1368.2, 1912], [-1369, 1954.5], [-1400, 1954.5], [-1404, 1928], [-1406, 1898]];
const AGAC = [[-1373, 1923, 1, 3.9], [-1373, 1929.5, 1, 4.4], [-1371, 1943, 1, 5.6], [-1371.5, 1905, 0, 9.4]]; // avludaki var olan ağaçlar (ayıklanınca geri konur)
const YOL = [[-1386, 1861.7], G(0, 0), G(0, -2.6)];
export const ISMET_YER = [{ x: -1386, z: 1910, r: 50 }];
export const ismetBos = (x, z) => x > -1408 && x < -1364 && z > 1864 && z < 1956 && icinde(x, z, KAMPUS);
export function ismetVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezIsmet) return 0; const n = yerAc(sehir, 'ismet', TABAN); duvarAyikla(sehir, ismetBos); duvarKes(sehir, ismetBos, 0.8);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  (sehir.mahalleAgac ??= []).push(...AGAC); yolEkle(sehir, YOL, 5, 'servis', { kose: 1.4 }); sehir.merkezIsmet = true; return n;
}

// düzensiz taş örgü: derz rengi zemin üstünde köşeleri kaydırılmış dörtgen taşlar (yalnız bilgisayarda)
function mozaik(B, F, s0, s1, h0, h1, o) {
  parca(B, F, s0, s1, h0, h1, '#6c675e', o, TIP.PVC); if (B.mobil) return;
  const n = Math.max(1, Math.round((s1 - s0) / 0.5)), k = Math.max(1, Math.round((h1 - h0) / 0.36)), kay = (i, j, c) => Math.sin(i * 12.9 + j * 78.2 + c) * 0.5;
  const P = (i, j) => [s0 + ((s1 - s0) * (i + (i && i < n ? kay(i, j, 1) * 0.6 : 0))) / n, h0 + ((h1 - h0) * (j + (j && j < k ? kay(i, j, 2) * 0.55 : 0))) / k];
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const K = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], m = [0, 1].map((c) => (K[0][c] + K[1][c] + K[2][c] + K[3][c]) / 4); cokgen(B, K.map(([s, h]) => F.P(s + Math.sign(m[0] - s) * 0.03, h + Math.sign(m[1] - h) * 0.03, o + 0.008)), ['#9b9384', '#8c8578', '#a59c8a', '#837f76'][(i * 3 + j * 5) % 4], F.n, TIP.PVC); }
}
let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(25.3, 2)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, ince = !B.mobil;
  const Y = PL.map((a, i) => yuz(W(...a), W(...PL[(i + 1) % PL.length])));
  // bir yüz: bodrum ve iki beyaz kat, bordo bantta orta kat, üstte beyaz; S: [bodrum, giriş katı, orta, üst] pencere ortaları
  const govde = (F, [b, k1, k2, k3]) => {
    delikliYuz(B, F, { alt: y(-0.8), ust: y(BANT[0]), renk: BEYAZ, der: 0.14, vas: 0.3, SIRA: [{ y: y(BOD), h: BH, w: PW, S: b, bos: true }, { y: y(KAT[0]), h: PH, w: PW, S: k1 }] });
    delikliYuz(B, F, { alt: y(BANT[0]), ust: y(BANT[1]), renk: BORDO, der: 0.14, vas: 0.3, SIRA: [{ y: y(KAT[1]), h: PH, w: PW, S: k2 }] });
    delikliYuz(B, F, { alt: y(BANT[1]), ust: y(H), renk: BEYAZ, der: 0.14, vas: 0.3, SIRA: [{ y: y(KAT[2]), h: PH, w: PW, S: k3 }] });
    parca(B, F, -0.04, F.L + 0.04, y(-0.9), y(0.05), TAS, 0.05, TIP.TAS); mozaik(B, F, -0.04, F.L + 0.04, y(0.02), y(0.75), 0.05);
    if (ince) for (const s of b) { parca(B, F, s - PW / 2, s + PW / 2, y(BOD), y(BOD + BH), '#4a4340', -0.13, TIP.PVC); for (let i = 0; i <= 6; i++) { const a = s - PW / 2 + (i * (PW - 0.05)) / 6; parca(B, F, a, a + 0.05, y(BOD), y(BOD + BH), PARMAK, -0.02, TIP.PVC); } parca(B, F, s - PW / 2, s + PW / 2, y(BOD + BH * 0.5), y(BOD + BH * 0.5 + 0.05), PARMAK, -0.01, TIP.PVC); }
  };
  const ayni = (S) => [S, S, S, S], cift = (n, a) => Array.from({ length: n }, (_, i) => a + Math.floor(i / 2) * 4.5 + (i % 2) * 1.9);
  const on = [1.2, 3.8, 5.65, 8.2, 10.1, 12.8], ust = [...on, 14.8, 17.3], guney = [2, 6, 9.5, 13.5], N12 = cift(12, 1.6), G9 = [...ust, 19.9, 22.4];
  govde(Y[0], [[...on], on, ust, [...ust, 21.6]]); govde(Y[1], ayni([2, 4.6])); govde(Y[2], ayni(N12)); govde(Y[3], ayni([2, 5.3, 8.7, 12])); govde(Y[4], ayni(N12.map((s) => Y[4].L - s).reverse()));
  govde(Y[5], ayni([2.5])); govde(Y[6], ayni(G9)); govde(Y[7], ayni(guney));
  Y.forEach((F) => B.engel.push([...F.a, ...F.b, 0.15]));
  // merdiven tarafındaki küçük pencereler
  for (const [s, h0] of [[20.3, 4.55], [22, 8.3]]) { parca(B, Y[0], s - 0.5, s + 0.5, y(h0 - 0.07), y(h0 + 0.67), '#f1efe9', 0.02, TIP.PVC); parca(B, Y[0], s - 0.43, s + 0.43, y(h0), y(h0 + 0.6), '#3f4e5c', 0.03, TIP.PVC); }
  // beyaz sac beşik çatılar
  besik(B, [W(0, D), W(0, 0), W(L, 0), W(L, D)], y(H), 2.5, DAM, ALIN, { sacak: 0.45, duvar: BEYAZ });
  besik(B, [W(L + 0.02, B2), W(L + 0.02, I), W(K, I), W(K, B2)], y(H + 0.02), 2.3, DAM, ALIN, { sacak: 0.45, duvar: BEYAZ });
  giris(B, { y, q, ince, zt, F: Y[0] });
}

// taş kaplı sahanlık, kuzeye inen merdiven, camlı parmaklıklı kapı, bordo sac saçak ve tabela
function giris(B, { y, q, ince, zt, F }) {
  const V = 3.1;
  parca(B, F, 14.75, 18.45, y(ZE), y(5.75), KOYU, 0.03, TIP.PVC); camKapi(B, F, 14.9, 18.3, y(ZE + 0.02), y(5.65), { cerceve: '#3a3d45', kanat: 0.85, o: 0.05 });
  if (ince) for (let s = 15.1; s < 18.3; s += 0.28) parca(B, F, s, s + 0.04, y(ZE), y(5.65), '#23252b', 0.09, TIP.PVC);
  // sahanlık döşemesi, taş ayaklar ve kiriş
  cokgen(B, [q(14.5, 0, ZE), q(19.5, 0, ZE), q(19.5, V, ZE), q(14.5, V, ZE)], BETON, UST, TIP.PVC); yuruAlan(B, W, [14.48, -0.05, 19.52, V + 0.02], y(ZE));
  const tas = (u0, u1, v0, v1, h0, h1) => B.kutu(...W((u0 + u1) / 2, (v0 + v1) / 2), (u1 - u0) / 2, (v1 - v0) / 2, y(h0), y(h1), TAS, { U: W.U, alt: true, tip: TIP.TAS });
  for (const u of [14.5, 18.85]) { tas(u, u + 0.65, V - 0.55, V, -0.6, ZE - 0.04); B.engel.push([...W(u + 0.1, V - 0.28), ...W(u + 0.55, V - 0.28), 0.3]); }
  const on = (u0, u1, h0, h1) => { const f = yuz(W(u0, V), W(u1, V)); mozaik(B, f, 0, f.L, y(h0), y(h1), 0.015); };
  { const f = yuz(W(14.5, 0), W(14.5, V)); mozaik(B, f, 0, f.L, y(0), y(ZE - 0.04), 0.015); }
  on(14.5, 15.15, 0, ZE - 0.04); on(18.85, 19.5, 0, ZE - 0.04); on(15.15, 18.85, 2.35, ZE - 0.04);
  tas(15.15, 18.85, V - 0.4, V, 2.35, ZE - 0.04); tas(14.5, 14.9, 0.02, V - 0.55, -0.6, ZE - 0.04); B.engel.push([...W(14.7, 0), ...W(14.7, V - 0.4), 0.2]);
  // merdiven (S çerçevesinde u -3..-1, sahanlığın dış yarısı), dış yanında taş duvar, altında koyu boşluk
  const m = merdiven(B, S, { u0: -V + 0.05, u1: -1, v0: 0, ust: y(ZE), alt: zt, bas: 0.3, renk: [BETON, '#9f988d'], alin: '#85807a' }), e = m.uc + 0.2;
  for (const [a, b] of [[-V - 0.05, -V + 0.05], [-1, -0.9]]) prizma(B, S, [[0, y(-0.6)], [e, y(-0.6)], [e, y(0.1)], [0, y(ZE - 0.05)]], a, b, TAS, { tip: TIP.TAS, ust: '#bdb6a8' });
  cokgen(B, [[0.35, -0.1], [3, -0.1], [0.35, 2.1]].map(([v, h]) => { const w = S(-V - 0.065, v); return [w[0], y(h), w[1]]; }), '#2c2826', [W.V[0], 0, W.V[1]], TIP.PVC);
  B.engel.push([...S(-V, 0), ...S(-V, e - 0.1), 0.08], [...S(-0.5, 0), ...S(-0.5, e - 0.1), 0.45]);
  const k = (P) => korkuluk(B, P, { h: 1.05, renk: DEMIR, adim: ince ? 0.45 : 0.8 }), s = (u, v, h) => { const w = S(u, v); return [w[0], y(h), w[1]]; };
  k([q(14.55, 0.1, ZE), q(14.55, V, ZE), q(19.5, V, ZE)]); k([q(19.5, 0.1, ZE), q(19.5, 0.95, ZE)]); k([s(-V, 0, ZE), s(-V, m.uc, 0.17)]); k([s(-0.95, 0, ZE), s(-0.95, m.uc, 0.17)]);
  // saçak: duvarda 6,45, önde 6,05; iki ince direk
  const SV = 3.3, K4 = [[14.3, 0], [19.7, 0], [19.7, SV], [14.3, SV]], h = (v) => 6.45 - (v * 0.4) / SV;
  cokgen(B, K4.map(([u, v]) => q(u, v, h(v) + 0.07)), SAC, UST, TIP.SAC); cokgen(B, K4.map(([u, v]) => q(u, v, h(v))), '#43262a', [0, -1, 0]);
  { const f = yuz(W(14.3, SV), W(19.7, SV)); parca(B, f, 0, f.L, y(5.93), y(6.13), SAC, 0.01, TIP.PVC); LEV = { F: f, y: [y(5.5), y(6.05)] }; }
  for (const u of [14.3, 19.7]) B.boru(q(u, 0, 6.45), q(u, SV, 6.05), 0.05, SAC, { m: 4, G: B.M });
  for (const u of [14.65, 19.35]) B.boru(q(u, V - 0.1, ZE), q(u, V - 0.1, h(V - 0.1)), 0.06, SAC, { m: ince ? 6 : 4, G: B.M });
  B.lamba.push(q(16.6, 1.6, 6));
}

function avlu(B) {
  const P = [G(3.4, 0), [-1404, 1866], [-1406, 1898], [-1404, 1928], [-1400, 1954.5], [-1369, 1954.5], [-1368.2, 1912], [-1368.2, 1866], G(-3.4, 0)];
  for (let i = 1; i < P.length; i++) B.duvar(P[i - 1], P[i], 1.55, 0.22, '#aaa092', { ust: '#beb5a5' });
  for (const s of [-3.4, 3.4]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.24, 0.24, g - 0.5, g + 2, '#b4a894', { U: G.U }); B.kutu(...p, 0.31, 0.31, g + 2, g + 2.12, '#8f8574', { U: G.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.26]); }
  for (const s of [-1, 1]) kanat(B, G(s * 3.35, -0.35), G(s * 5.9, -0.6), { h: 1.7, demir: '#3d4443' }); rampa(B, G, [-2.5, 2.5, -2.4, -5.1, -9.6]);
}
const levhalar = () => [{ F: LEV.F, s: [1.5, 4.9], y: LEV.y, o: 0.04, px: [1000, 162], isiksiz: true, ciz: (g, w, h) => {
  dolgu(g, '#8d9294', 0, 0, w, h); dolgu(g, '#e9ebe8', 6, 6, w - 12, h - 12); g.strokeStyle = '#5c6a72'; g.lineWidth = 5; g.beginPath(); g.arc(82, h / 2, 52, 0, 7); g.stroke(); yazi(g, 'İSMET ÖMEROĞLU İLKOKULU', 564, h / 2 + 4, 76, '#25303a', { en: 820 }); } }];
export const ismetKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_ismet', [['okul', W(26, -8), yapi], ['avlu', [-1386, 1910], avlu]], zemin, mobil); return levhaKur(R, 'merkez_ismet', W(26, -8), zemin, levhalar(), { mobil, boy: 512 }); };
export const ISMET_OLCU = { TABAN, YURU: [[G(0, -3), G(0, -20), W(32, 4), W(27, 2), W(24, 2), W(17, 2), W(16.6, 0.4)], [W(32, 4), W(12, 8), W(3, 8)]] };
