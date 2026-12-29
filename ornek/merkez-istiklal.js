// İstiklal İlkokulu (Ağrı Merkez, Alpaslan Mahallesi, 905 ve 938. sokakların köşesi): iki katlı uzun gül kurusu cephe, üçgen çatılı küçük sundurma, kızıl sac kırma çatı, geniş siyah baca, önünde büyük kilit taşlı avlu (kodla çizim).
//   ISTIKLAL_YER | istiklalVeri(sehir): dunyaKur'dan önce | istiklalBos(x, z) | istiklalKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun sitesindeki 2021-10 tarihli cephe fotoğrafı (iletisim/kurumlar/foto-merkez/okul2/istiklal-ilk-1.jpg; agriistiklalilkokulu.meb.k12.tr). Yer, taban, çatı, avlu ve köşedeki kapı uydudan (Bing 19, ±1 m).
//   Yerin kanıtı: fotoğraftaki bacanın yeri (güney uçtan 29 m) ve sundurmanın yeri (güney uçtan 10 m) uydudakiyle 1 m içinde tutuyor; fotoğraf avlunun ortasından batıya bakıyor.
// TAHMİN: kuzey, güney ve sokağa bakan batı yüzlerin pencereleri (ön yüzün düzeniyle), bahçe duvarlarının ve kapının biçimi (kapının yeri uyduda avlunun pahlı kuzeydoğu köşesi), ağaçların türü. Tabelanın okunmayan küçük üst satırı ve amblemi çizilmedi.
//   Avlu ortak: güneydoğudaki iki katlı okul ile güneybatıdaki üç katlı yapı oyundaki hâlleriyle duruyor.
import { bolumKur, cerceve, dunya, icinde, yuz, duvarlar, kirma, camKapi, parca, cokgen, tekPencere, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { tel, kanat, rampa, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [233.9, 1183.6], W = cerceve(O, -93.2), G = cerceve([278.3, 1149.6], 223.1), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: avluya bakan yüzün güney ucu, u kuzeye, v doğuya (avluya); G: pahlı köşedeki araba kapısı, +v kavşağa
const GUL = '#a18680', KOYUGUL = '#8b595d', DAM = '#8f4145', ALIN = '#43302f', DOGRAMA = '#90938f', AHSAP = '#86535b', PEMBE = '#b98f87';
const L = 35.6, DE = -19.6, H = 6.4, YUK = 2.55, SAC = 0.5, PW = 1.12, PH = 1.25, Y0 = 1.22, Y1 = 4.48; // yükseklikler avlunun kotundan
const UST_P = [8.73, 10.64, 12.87, 14.45, 16.69, 18.22, 20.44, 22.09, 24.45, 25.98, 28.44, 30.04], ALT_P = UST_P.slice(2); // ön yüzün pencereleri (güney uçtan, fotoğraftan)
const SUN = [9.9, 2.7, 2], KAPI = [8.2, 11.16]; // sundurma: orta, damın yarı eni, derinlik
const TABAN = { ana: dunya(W, [0, DE, L, 0]), teras: dunya(W, [7.2, 0, 12.6, 2.2]) };
const KUZEY = [[232.3, 1147.9], [237, 1148.1], [246.7, 1148.5], [256.4, 1147.6], [266, 1146.7], [273.6, 1146]], DOGU = [[281.9, 1153.4], [282.6, 1157.1], [282.4, 1168.7], [284.4, 1188], [286.7, 1211.6]], GUNEY = [[286.7, 1211.6], [265.6, 1215], [251.9, 1218.6], [246.4, 1219.4]], GECIT = [[228.6, 1198.4], [228.3, 1190.2], [212.4, 1191.2]], BATI = [[212.4, 1191.2], [210.8, 1186], [208.9, 1149.8]];
const KAMPUS = [...KUZEY, G(3.3, 0), G(-3.3, 0), ...DOGU, ...GUNEY.slice(1), [246.1, 1210], [245.6, 1196.8], ...GECIT, ...BATI.slice(1), [212.2, 1148.8]];
const AVLU = [W(L, 0.2), [237, 1150.6], [246.7, 1151.2], [256.4, 1150.4], [266, 1149.4], [272.2, 1149], G(3, -0.2), G(-3, -0.2), [280, 1156.4], [279.8, 1169], [281.8, 1183.4], [285.4, 1209.6], [262, 1212], [246.6, 1212.8], [245.8, 1196.9], [228.7, 1198.2], [228.4, 1190.4], [212.6, 1191], [211, 1186], [209.2, 1150], W(L, DE - 0.2), W(0, DE), W(0, 0.2)];
const YOL = [[286.53, 1140.81], G(0, 0), G(0, -2.8)], kapiOnu = [G(-5, -1), G(5, -1), G(5, 4.5), G(-5, 4.5)];
// uydudaki ağaç sırası: kuzey ve doğu duvarının dibinde, güneyde iki yapının arasında
const AGAC = [[235.2, 1149.4, 2, 6], [239.6, 1149.8, 0, 10.4], [244, 1150, 0, 14], [248.4, 1150, 0, 13], [253.6, 1149.4, 2, 7.5], [258.4, 1149, 2, 6], [262.6, 1148.6, 2, 6.8], [266.8, 1148.2, 2, 6.4], [281.2, 1159, 0, 13], [281, 1163, 0, 14.2], [280.9, 1167.2, 0, 13.4], [281.3, 1171.4, 0, 12], [281.7, 1175.6, 2, 7], [282, 1179.4, 2, 6.4], [248.6, 1216.6, 2, 5], [252.4, 1216, 2, 5.6], [256.2, 1215, 2, 6.2], [260, 1214, 2, 5.4]];
export const ISTIKLAL_YER = [{ x: 247, z: 1181, r: 62 }];
export const istiklalBos = (x, z) => x > 208 && x < 288 && z > 1145 && z < 1220 && icinde(x, z, KAMPUS);
export function istiklalVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezIstiklal) return 0; const n = yerAc(sehir, 'istiklal', TABAN); duvarAyikla(sehir, istiklalBos); duvarKes(sehir, istiklalBos); duvarKes(sehir, (x, z) => icinde(x, z, kapiOnu), 0.4);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 4.8, 'servis', { kose: 0 }); sehir.merkezIstiklal = true; return n;
}

let LEV = null; // tabelanın yeri: çizimden sonra levhaKur okur
const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);

function yapi(B) {
  const zt = B.Y(...W(10, 3)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, ince = !B.mobil, D = duvarlar(B, TABAN.ana, y(0), H, GUL, { borusuz: true }), [on, kuzey, bati, guney] = D;
  D.forEach((F) => parca(B, F, 0, F.L, y(-0.8), y(0.62), GUL, 0.012)); // gölgelendiricinin gri taşı görünmesin: duvar yere kadar sıva
  // pencere: çevresi koyu gül rengi, üstü tek parça altı iki kanat; alt katta ince denizlikli
  const pen = (F, s, h, alt) => { const a = s - PW / 2, b = s + PW / 2, k = 0.13; tekPencere(B, F, s, y(h), PW, PH, { stil: 1, cerceve: DOGRAMA, sadeCam: true, o: 0.02 }); for (const [c, d, e, f] of [[a - k, a, h - k, h + PH + k], [b, b + k, h - k, h + PH + k], [a, b, h + PH, h + PH + k], [a, b, h - k, h]]) parca(B, F, c, d, y(e), y(f), KOYUGUL, 0.05); if (!ince) return; cokgen(B, [F.P(a, y(h), 0.05), F.P(b, y(h), 0.05), F.P(b, y(h), 0), F.P(a, y(h), 0)], KOYUGUL, UST); parca(B, F, a, b, y(h + 0.84), y(h + 0.9), DOGRAMA, 0.03, TIP.PVC); if (alt) parca(B, F, a - k - 0.03, b + k + 0.03, y(h - k - 0.05), y(h - k), '#cfc6bf', 0.09); };
  for (const s of UST_P) pen(on, s, Y1); for (const s of ALT_P) pen(on, s, Y0, 1);
  for (const h of [Y0, Y1]) { for (let i = 0; i < 8; i++) for (const e of [-0.77, 0.77]) pen(bati, 4.4 + i * 3.83 + e, h, h < 2); for (const F of [kuzey, guney]) for (const c of [4.2, 9.8, 15.4]) for (const e of [-0.77, 0.77]) pen(F, c + e, h, h < 2); } // TAHMİN
  // kızıl sac kırma çatı: dar saçak, koyu alın
  const sade = { ...B, mobil: true }, eg = YUK / (-DE / 2 + SAC), dam = (u, v) => H + 0.22 + Math.min(u + SAC, L + SAC - u, SAC - v, v - DE + SAC) * eg; kirma(sade, W, [0, DE, L, 0], y(H + 0.22), SAC, YUK, DAM, ALIN, '#5b4643');
  if (ince) for (let i = 1; i < 36; i++) { const u = -SAC + ((L + 2 * SAC) * i) / 36, d = Math.min(u + SAC, L + SAC - u, -DE / 2 + SAC); for (const [v0, s] of [[SAC, -1], [DE - SAC, 1]]) { const P = (x, t) => q(u + x, v0 + s * t, H + 0.25 + t * eg); cokgen(B, [P(-0.025, 0), P(0.025, 0), P(0.025, d), P(-0.025, d)], '#8a3138', UST, TIP.PVC); } } // sac levhaların ek yerleri
  B.kutu(...W(28.9, -12.3), 0.93, 0.48, y(dam(28.9, -12.3) - 0.5), y(11), '#201e1f', { U: W.U, ustRenk: '#0f0e0f' }); if (ince) B.kutu(...W(28.9, -12.3), 0.98, 0.53, y(10.86), y(11.02), '#2a2728', { U: W.U, alt: true, ustRenk: '#0f0e0f' }); // geniş siyah baca
  { const [u, v] = [6.6, -5.6], z = dam(u, v); B.boru(q(u, v, z - 0.2), q(u, v, 10.8), 0.045, '#2b2d30', { m: 4, G: B.M }); B.kutu(...W(u, v), 0.12, 0.07, y(10.5), y(10.75), '#2b2d30', { U: W.U, G: B.M }); if (ince) B.boru(q(u, v, 10.5), q(u + 1.9, v + 0.6, dam(u + 1.9, v + 0.6)), 0.01, '#3b3d40', { m: 3, G: B.M }); // direk
    const c = q(8.6, -3.6, dam(8.6, -3.6) + 0.55), n = 10, N = Array.from({ length: n }, (_, i) => { const a = (i * 2 * Math.PI) / n; return [c[0] + W.U[0] * 0.42 * Math.cos(a), c[1] + 0.4 * Math.sin(a), c[2] + W.U[1] * 0.42 * Math.cos(a)]; }); for (const s of [-1, 1]) cokgen(B, N, '#b9b6b4', [W.V[0] * s, 0, W.V[1] * s], TIP.PVC); B.boru([c[0], c[1] - 0.75, c[2]], c, 0.03, '#8b8d8e', { m: 4, G: B.M }); } // çanak anten
  // duvardaki projektörler ve hoparlör
  if (ince) for (const [s, h, a, b, r] of [[4.1, 4.05, 0.16, 0.13, '#d9d8d2'], [7.78, 3.95, 0.13, 0.15, '#d5d2cb'], [19.1, 4.05, 0.17, 0.09, '#c9c8c3'], [27.2, 4.15, 0.17, 0.09, '#8f8f8c']]) { const p = on.P(s, 0, 0.18); B.kutu(p[0], p[2], a, 0.12, y(h), y(h + 2 * b), r, { U: on.d, alt: true }); }
  // sundurma: iki kalın ayak, üçgen çatı, altı açık; kapı takımı pembe doğramalı
  { const [m, e, V] = SUN, ho = 2.54, ha = 3.73, k = 0.2, on2 = (o) => yuz(W(m - e, o), W(m + e, o)), F = on2(V + 0.16), P = (s, h, o = 0) => F.P(s, y(h), o), alt = (s) => ho + ((ha - ho) * (e - Math.abs(s - e))) / e;
    for (const s of [-1, 1]) { const u = m + s * 1.98, w = W(u, V - 0.2); B.kutu(...w, 0.215, 0.2, y(-0.4), y(ho + 0.1), GUL, { U: W.U, ust: false }); B.engel.push([...W(u, V - 0.3), ...W(u, V - 0.1), 0.2]); B.kutu(...W(u, (V - 0.4) / 2), 0.14, (V - 0.4) / 2, y(ho - 0.24), y(ho + 0.12), GUL, { U: W.U, alt: true, ust: false }); // ayak ve duvara giden kiriş
      const uc = m + s * e; cokgen(B, [q(uc, 0, ho), q(uc, V + 0.16, ho), q(m, V + 0.16, ha), q(m, 0, ha)], DAM, UST, TIP.SAC); cokgen(B, [q(uc, 0, ho - k), q(uc, V + 0.16, ho - k), q(m, V + 0.16, ha - k), q(m, 0, ha - k)], '#d4cfca', ALT, TIP.PVC);
      cokgen(B, [q(uc, 0, ho - k), q(uc, V + 0.16, ho - k), q(uc, V + 0.16, ho), q(uc, 0, ho)], ALIN, [W.U[0] * s, 0, W.U[1] * s], TIP.METAL); const t = s < 0 ? 0 : 2 * e; cokgen(B, [P(t, ho - k), P(e, ha - k), P(e, ha), P(t, ho)], '#57393a', F.n, TIP.METAL); if (ince) cokgen(B, [P(t, ho - k, -0.06), P(e, ha - k, -0.06), P(e, ha, -0.06), P(t, ho, -0.06)], '#57393a', F.n.map((v) => -v), TIP.METAL); }
    B.lamba.push(q(m, 1, 2.9)); B.yama([W(m - 2.3, 0), W(m + 2.3, 0), W(m + 2.3, V + 0.3), W(m - 2.3, V + 0.3)], 0.06, '#b3aba2', { adim: 6 });
    const c = (a, b, h0, h1, r = AHSAP, kn = b - a) => camKapi(B, on, a, b, y(h0), y(h1), { cerceve: r, kanat: kn, o: 0.05 }); parca(B, on, ...KAPI, y(-0.1), y(2.42), AHSAP, 0.03, TIP.PVC); c(8.28, 9.2, 1.08, 1.92); c(9.32, 9.64, 1.08, 1.92); c(10.56, 11.08, 1.08, 1.92); for (const [a, b] of [[8.28, 9.2], [9.32, 10.42], [10.56, 11.08]]) c(a, b, 2, 2.35); c(9.72, 10.42, 0.04, 1.9, '#35292b');
    if (ince) { for (const a of [8.27, 9.3, 10.54]) parca(B, on, a, a + (a < 9 ? 0.94 : a < 10 ? 0.36 : 0.55), y(0.14), y(0.98), '#94606a', 0.045, TIP.PVC); for (const [a, b] of [[8.28, 9.2], [9.32, 10.42], [10.56, 11.08]]) for (let s = a + 0.13; s < b - 0.05; s += 0.15) parca(B, on, s, s + 0.016, y(b > 10.2 && a < 10 ? 2 : 1.08), y(2.35), '#4a3a3c', 0.07); } } // demir parmaklık
  LEV = { F: on, s: [2.71, 5.78], y: [y(2.76), y(3.86)] };
  { const T = Object.create(B); T.kutu = () => {}; T.boru = (p, r, _, renk, o) => B.boru(p, r, 0.05, renk, { ...o, r2: 0.04 }); const w = W(5.1, 0.95), g = B.Y(...w); bayrak(T, w, 6.7, 0.8, 0.9); B.kutu(...w, 0.16, 0.16, g - 0.2, g + 0.07, '#b9b4ab', { U: W.U }); nokta(B, w, 0.12); } // cephenin önündeki bayrak direği
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: PEMBE, ust: '#cdb0a8', dh: 0.8, h: 1.75, demir: '#4b5154', adim: 2.8, kal: 0.24 }; tel(B, [...KUZEY, G(3.4, 0)], T); tel(B, [G(-3.4, 0), ...DOGU], T); tel(B, GUNEY, T);
  for (const P of [GECIT, BATI, [[208.9, 1149.8], W(L, DE)]]) for (let i = 1; i < P.length; i++) B.duvar(P[i - 1], P[i], 1.9, 0.22, PEMBE, { ust: '#cdb0a8' });
  for (const s of [-3.45, 3.45]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.27, 0.27, g - 0.5, g + 2.3, PEMBE, { U: G.U }); B.kutu(...p, 0.34, 0.34, g + 2.3, g + 2.42, '#cdb0a8', { U: G.U, alt: true }); nokta(B, p, 0.29); }
  kanat(B, G(-3.12, -0.25), G(-3.22, -3.2), { h: 1.85, demir: '#3f464a' }); kanat(B, G(3.12, -0.25), G(3.22, -3.2), { h: 1.85, demir: '#3f464a' }); rampa(B, G, [-2.4, 2.4, -2.6, -5.2, -9.9]);
  // geniş kilit taşlı avlu
  // cephe boyunca uzanan taş sıraları: tonları birbirine yakın dar şeritler (v 37'ye kadar), çevresi düz
  const yama = (...P) => B.yama(P, 0.03, '#a19d97', { adim: ince ? 7 : 12 }), b = W(0, 0.05), c = W(32.5, 37), d = W(0, 37);
  if (ince) { const TON = ['#a3a099', '#9f9b95', '#a19d97', '#9d9992', '#a4a09a'], n = 92, v = (k) => 0.05 + (36.95 * k) / n; let t = 7; for (let i = 0; i < n; i++) { t = (t * 48271) % 2147483647; B.yama([W(0, v(i)), W(32.5, v(i)), W(32.5, v(i + 1)), W(0, v(i + 1))], 0.03, TON[t % 5], { adim: 8.2 }); } } else yama(b, d, c, W(32.5, 0.05));
  yama(W(L, 0.05), [269, 1148.9], c, W(32.5, 0.05)); yama([272.2, 1149], G(3, -0.1), G(-3, -0.1), [279.8, 1157]); yama(c, [272.2, 1149], [279.8, 1157], [279.8, 1169]); yama(c, [279.8, 1169], [281.8, 1183], d); yama(b, d, [281.8, 1183], [260, 1190]); yama(b, [260, 1190], [260.2, 1197], [228.8, 1197.8]);
  yama([246, 1196.8], [260.2, 1196.8], [262, 1212], [246.6, 1212.8]); yama(W(0, DE), b, [228.2, 1190.1], [213.9, 1191]); yama([209.1, 1149.9], W(L, DE), W(0, DE), [211, 1186]);
}
const levhalar = () => [{ F: LEV.F, s: LEV.s, y: LEV.y, o: 0.09, px: [716, 256], isiksiz: true, ciz: (g, w, h) => {
  dolgu(g, '#cfd8d7', 0, 0, w, h); dolgu(g, '#34888d', 5, 5, w - 10, h - 10); g.fillStyle = '#ccd4d2'; g.beginPath(); g.arc(116, h / 2 - 6, 88, 0, 7); g.fill(); g.strokeStyle = '#8fb1b2'; g.lineWidth = 4; g.beginPath(); g.arc(116, h / 2 - 6, 64, 0, 7); g.stroke(); for (const [t, k] of [['İSTİKLAL', 112], ['İLKOKULU', 196]]) yazi(g, t, 230, k, 88, '#1c2528', { hiza: 'left', en: 450, ara: 4 }); } }];
export const istiklalKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_istiklal', [['yapi', W(17, -9), yapi], ['avlu', [255, 1172], avlu]], zemin, mobil); return levhaKur(R, 'merkez_istiklal', W(17, -9), zemin, levhalar(), { mobil, boy: 512 }); };
export const ISTIKLAL_OLCU = { TABAN, YURU: [[G(0, -3), G(0, -12), W(10.07, 8), W(10.07, 0.6)], [W(10.07, 8), W(-5, 6), W(-3.4, -10)], [W(-5, 6), [253, 1190], [253.5, 1208]]] };
