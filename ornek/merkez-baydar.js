// Önder Baydar İlkokulu (Ağrı Merkez, Kurtuluş Mahallesi, 661. sokak): krem duvarlı üç katlı yapı; her pencere sırası zeminden kemere kadar tek gri şerit içinde, geniş koyu saçak, önünde dört ayaklı yüksek revak ve camlı dış asansör (kodla çizim).
//   BAYDAR_YER | baydarVeri(sehir): dunyaKur'dan önce | baydarBos(x, z) | baydarKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun sitesindeki 2022-12 tarihli cephe fotoğrafı (iletisim/kurumlar/foto-merkez/okul2/onder-baydar-ilk-1.jpg; onderbaydarilkokulu.meb.k12.tr). Yer, taban, çatı, avlu ve kapı uydudan (Bing 19, ±1 m).
//   Yerin kanıtı: fotoğraf çözülünce (ortalama sapma 4 piksel) sağ yandaki 6,7 m'lik geri çekilme ve 2,7 m'lik çıkıntı uydudaki çatıyla tutuyor, çekildiği nokta avlunun sokak kapısına düşüyor. Kat boyu 3,55 m, saçak 13,2 m aynı çözümden.
// TAHMİN: arka ve yan cephelerdeki şeritler (uyduda kuzey yüzde koyu düşey izler seçiliyor, sayısı okunmuyor), çatının eğimi, çatıdaki alçak havalandırmalar, bahçe duvarının ve kapının biçimi (kapının yeri uydudaki açıklık; oyundaki sokağa göre 1,3 m içeri alındı).
//   Büst çizilmedi, kaidesi boş duruyor; tabeladaki amblem yerine boş daire var.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, kirma, camKapi, parca, cokgen, tekPencere, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, tel, kanat, rampa, kemer, kemerDolu, kemerDelik, kemerIc, kemerSerit, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-293.1, 1035.8], W = cerceve(O, 28), G = cerceve([-286.75, 1056.45], 20), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: orta bölümün ön yüzünün ortası, u doğuya, v güneye (avluya, sokağa); G: araba kapısı, +v sokağa
const KREM = '#e0c8b2', GRI = '#8c8986', BEYAZ = '#ece6dc', SACAK = '#443e3d', ALIN = '#6f423d', DAM = '#7c3a38', TAS = '#93877a', KOLON = '#dcc6b2', KOYU = '#54524f', DEMIR = '#5b6063', KAPI = '#2e2b2a', DERZ = '#37322e';
// yükseklikler avlunun kotundan. Şerit: yarı eni A, altı HB; pencereler S0–K0, S1–K1; en üstteki S2'den kemere (üzengi YK)
const H = 13.2, A = 0.82, HB = 1.8, S0 = 3.06, K0 = 4.92, S1 = 6.62, K1 = 8.5, S2 = 10.4, YK = 11.61, TASH = 1.7, ZE = 2.3, DER = 0.2;
const C = 6.62, B1 = 13.65, B2 = 16.4, D1 = -0.54, D2 = -7.3, AR = -19, AR2 = -20.5;
const PL = [[-B2, D2], [-B1, D2], [-B1, D1], [-C, D1], [-C, 0], [C, 0], [C, D1], [B1, D1], [B1, D2], [B2, D2], [B2, AR], [C, AR], [C, AR2], [-C, AR2], [-C, AR], [-B2, AR]];
// kenar → şeritlerin yeri (kenar boyunca); 4. kenar revaklı orta bölüm: şeridin altı revağın damında biter
const SERIT = { 2: [2.02, 5.45], 4: [2.12, C, 11.12], 6: [1.58, 5.01], 9: [2.2, 5.85, 9.5], 10: [4.2, 8.2], 12: [2.12, C, 11.12], 14: [1.58, 5.58], 15: [2.2, 5.85, 9.5] };
const KOSE = [[0, 0], [2, 0], [4, 0], [4, 1], [6, 1], [8, 1], [10, 0], [12, 0], [12, 1], [14, 1]]; // beyaz köşe taşları: [kenar, ucu]
const REV = { v: 4.5, u: [-6.3, -2.57, 2.57, 6.3], alt: 5.4, ust: 6.9 }, KU = 6.62, ASN = [7.25, 0.6, 8.55, 2.05];
const TABAN = { ana: PL.map((q) => W(...q)), teras: dunya(W, [-7, 0, 8.6, 6.4]) };
const GUNEY = [[-309.4, 1052.3], [-298, 1054.9], [-290.5, 1056.3]], DOGU = [[-275.1, 1054.4], [-271.3, 1051.9], [-263.6, 1045.6], [-258.4, 1031.2], W(20, -21.7)], KUZEY = [W(20, -21.7), W(0, -21.7), W(-17.5, -21.7), [-302.8, 1008]], BATI = [[-302.8, 1008], [-306.9, 1016.8], [-310.6, 1023.3], [-310.4, 1030], [-308.4, 1037], [-308.8, 1046], [-309.4, 1052.3]];
const KAMPUS = [...GUNEY, G(-3.2, 0), G(3.2, 0), [-284.2, 1058.6], [-279.9, 1059.9], [-279.9, 1054.3], ...DOGU, ...KUZEY.slice(1, -1), ...BATI.slice(0, -1)];
const YOL = [G(0, 5.25), G(0, 0), G(0, -2.6)];
export const BAYDAR_YER = [{ x: -287, z: 1033, r: 40 }];
export const baydarBos = (x, z) => x > -312 && x < -257 && z > 1006 && z < 1061 && icinde(x, z, KAMPUS);
const kapiOnu = [G(-4, -1), G(4, -1), G(4, 2.6), G(-4, 2.6)]; // içeri alınan kapının önü: eski duvarın ucu burada da kesilir
export function baydarVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezBaydar) return 0; const n = yerAc(sehir, 'baydar', TABAN); duvarAyikla(sehir, baydarBos); duvarKes(sehir, (x, z) => baydarBos(x, z) || icinde(x, z, kapiOnu), 0.8);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 4.6, 'servis', { kose: 1.4 }); sehir.merkezBaydar = true; return n;
}

let LEV = null; // tabelanın yeri: çizimden sonra levhaKur okur
const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);
const arac = (B) => { const zt = B.Y(...W(0, 8)), y = (h) => zt + h; return { zt, y, q: (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, ince: !B.mobil }; };

// düzensiz taş kaplama: koyu derz üstünde köşeleri kaymış altıgenler; ust(s) o yerdeki üst kot (telefonda düz taş dokusu)
function tasOrgu(B, F, s0, s1, y0, ust, o) {
  const a = 0.5, b = 0.4, ras = (i, j, k) => { const t = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return t - Math.floor(t) - 0.5; }, V = (i, j) => [s0 + i * a * 0.5 + ras(i, j, 1) * 0.17, y0 + j * b + (((i + j) & 1) ? 0 : 0.13) + ras(i, j, 2) * 0.11], kis = ([s, h]) => { const t = Math.max(s0, Math.min(s1, s)); return [t, Math.min(ust(t), h)]; };
  for (let j = 0; y0 + j * b < ust(s0) + 0.5 || y0 + j * b < ust(s1) + 0.5; j++) for (let i = (j & 1) - 2; s0 + i * a * 0.5 < s1; i += 2) { const N = [V(i, j), V(i + 1, j), V(i + 2, j), V(i + 2, j + 1), V(i + 1, j + 1), V(i, j + 1)].map(kis), m = N.reduce((t, p) => [t[0] + p[0] / 6, t[1] + p[1] / 6], [0, 0]); const en = Math.max(...N.map((p) => p[0])) - Math.min(...N.map((p) => p[0])), boy = Math.max(...N.map((p) => p[1])) - Math.min(...N.map((p) => p[1])); if (en < 0.09 || boy < 0.09) continue;
    cokgen(B, N.map(([s, h]) => F.P(m[0] + (s - m[0]) * 0.91, m[1] + (h - m[1]) * 0.9, o)), ['#8a7e71', '#978b7d', '#7c7166', '#8f867b'][Math.floor((ras(i, j, 3) + 0.5) * 3.99)], F.n); }
}

// düşey gri şerit: duvarda kemerli oyuk, içinde üç kat pencere; çevresinde beyaz söve
function serit(B, F, s, y, alt) {
  const ince = !B.mobil, n = ince ? 7 : 4, a = s - A, b = s + A, N = kemer(a, b, y(alt), y(YK), A, { n }), cam = -DER + 0.03, cita = (s0, s1, h0, h1) => ince && parca(B, F, s0, s1, y(h0), y(h1), '#efede7', cam + 0.02, TIP.PVC);
  kemerDelik(B, F, [a, b], [y(alt), y(H)], N, KREM); kemerDolu(B, F, N, GRI, -DER); kemerIc(B, F, N, -DER, 0, '#8d8984'); kemerSerit(B, F, N, 0.16, BEYAZ, 0.05); if (ince) parca(B, F, s - 0.05, s + 0.05, y(YK + A - 0.02), y(YK + A + 0.26), '#5f5952', 0.08);
  const kat = [[S0, K0], [S1, K1]].filter(([h]) => h > alt); for (const [h0, h1] of kat) { tekPencere(B, F, s, y(h0), 2 * A - 0.06, h1 - h0, { stil: 1, o: cam, sadeCam: true }); cita(s - 0.035, s + 0.035, h0, h1); for (const h of [h0 + 0.36, h0 + 1.42]) cita(a + 0.03, b - 0.03, h - 0.03, h + 0.03); }
  tekPencere(B, F, s, y(S2), 2 * A - 0.06, YK + A - S2 - 0.03, { stil: 1, o: cam, N: kemer(a + 0.03, b - 0.03, y(S2), y(YK), A - 0.03, { n }) }); cita(s - 0.035, s + 0.035, S2, YK); for (const h of [S2 + 0.3, YK]) cita(a + 0.03, b - 0.03, h - 0.03, h + 0.03);
  for (const h of [...kat.map((k) => k[0]), S2]) { parca(B, F, a, b, y(h - 0.07), y(h), BEYAZ, -0.02); cokgen(B, [F.P(a, y(h), -0.02), F.P(b, y(h), -0.02), F.P(b, y(h), -DER), F.P(a, y(h), -DER)], BEYAZ, UST); }
  if (alt < 3) { parca(B, F, a - 0.16, b + 0.16, y(alt - 0.12), y(alt), BEYAZ, 0.09); cokgen(B, [F.P(a - 0.16, y(alt), 0.09), F.P(b + 0.16, y(alt), 0.09), F.P(b + 0.16, y(alt), -DER), F.P(a - 0.16, y(alt), -DER)], BEYAZ, UST); tekPencere(B, F, s + 0.05, y(1.2), 0.65, 0.36, { stil: 1, o: 0.09, sove: '#8f877c' }); } // altta bodrum penceresi
}

function yapi(B) {
  const { zt, y, q, ince } = arac(B), L = yuzler(TABAN.ana), sade = { ...B, mobil: true }; // sade: saçağa parlak oluk eklenmesin
  L.forEach((F, i) => {
    B.engel.push([...F.a, ...F.b, 0.15]); const S = SERIT[i] ?? [], alt = i === 4 ? 6.3 : HB; let s0 = 0; for (const s of S) { parca(B, F, s0, s - A, y(-0.8), y(H), KREM, 0); parca(B, F, s - A, s + A, y(-0.8), y(alt), KREM, 0); serit(B, F, s, y, alt); s0 = s + A; } parca(B, F, s0, F.L, y(-0.8), y(H), KREM, 0);
    if (ince && i !== 4) { parca(B, F, -0.06, F.L + 0.06, y(-0.9), y(TASH), DERZ, 0.06); tasOrgu(B, F, -0.06, F.L + 0.06, y(-0.1), () => y(TASH), 0.072); } else parca(B, F, -0.06, F.L + 0.06, y(-0.9), y(TASH), TAS, 0.06, TIP.TAS); if (ince) cokgen(B, [F.P(-0.06, y(TASH), 0.06), F.P(F.L + 0.06, y(TASH), 0.06), F.P(F.L, y(TASH), 0), F.P(0, y(TASH), 0)], '#a29a8e', UST); // taş subasman; köşelerde açıklık kalmasın diye 6 cm taşar
  });
  for (const [i, uc] of KOSE) { const F = L[i], a = uc ? F.L - 0.3 : 0, b = a + 0.3; parca(B, F, a, b, y(TASH), y(H - 0.05), BEYAZ, 0.05); if (ince) for (let h = TASH + 0.36; h < H - 0.2; h += 0.36) parca(B, F, a, b, y(h - 0.011), y(h + 0.011), '#b4aca0', 0.056); }
  // geniş koyu saçaklı kırma çatılar: aynı eğimde, iç içe (uyduda mahya ve dereler böyle birleşiyor)
  const sc = 1.25, eg = 0.3; [[-B1, AR, B1, D1], [-B2, AR, B2, D2], [-C, AR2, C, 0]].forEach((r, i) => kirma(sade, W, r, y(H + 0.2 + i * 0.012), sc, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + sc) * eg, DAM, ALIN, SACAK));
  { const t = H + 0.2 + ((D1 - AR) / 2 + sc) * eg, v = (AR + D1) / 2; for (const [a, b] of [[-3.8, -0.7], [0.7, 4]]) B.kutu(...W((a + b) / 2, v), (b - a) / 2, 0.32, y(t - 0.3), y(t + 0.4), '#5b2b2c', { U: W.U }); for (const [u, w] of [[-4.4, -12.2], [6.6, -12.4]]) B.kutu(...W(u, w), 0.42, 0.42, y(t - 1.6), y(t + 0.75), '#8d8178', { U: W.U, ustRenk: '#4d4743' }); }
  revak(B, L[4]); asansor(B);
  // duvardaki projektör kolu ve hoparlör; iki boş bayrak direği; büstsüz mermer kaide
  if (ince) { const F = L[6], e = F.L, k = (s, o, a, b, h0, h1, r) => { const p = F.P(s, 0, o); B.kutu(p[0], p[2], a, b, y(h0), y(h1), r, { U: F.d, alt: true }); }; k(e - 0.62, 0.3, 0.7, 0.025, 6.02, 6.07, '#4b4b4b'); k(e - 0.75, 0.32, 0.16, 0.06, 5.8, 6, '#c9c9c4'); k(e - 0.35, 0.32, 0.06, 0.12, 5.76, 5.9, '#e2e2de'); k(e - 1.55, 0.18, 0.2, 0.14, 5.62, 5.86, '#d5cfba'); }
  for (const [u, v] of [[11.5, 1.9], [14.6, 1.6]]) { const w = W(u, v), g = B.Y(...w); B.boru([w[0], g - 0.3, w[1]], [w[0], g + 6, w[1]], 0.045, '#c9cccd', { G: B.M, r2: 0.035 }); B.kutu(...w, 0.07, 0.07, g + 5.98, g + 6.08, '#d5d8d9', { U: W.U, G: B.M }); B.kutu(...w, 0.2, 0.2, g - 0.3, g + 0.06, '#bcb7ad', { U: W.U }); nokta(B, w, 0.12); }
  { const w = W(12.9, 2.3), g = B.Y(...w); B.kutu(...w, 0.5, 0.4, g - 0.3, g + 0.2, '#cfcac0', { U: W.U }); B.kutu(...w, 0.34, 0.26, g + 0.2, g + 1.5, '#e2ded5', { U: W.U }); B.kutu(...w, 0.42, 0.33, g + 1.5, g + 1.62, '#d8d3c9', { U: W.U, alt: true }); nokta(B, w, 0.5); }
}

// yüksek revak: dört ayak, üstünde tabelalı parapet; önü boydan boya merdiven, yanları eğik duvarlı
function revak(B, F) {
  const { zt, y, q, ince } = arac(B), { v: V, u: KO, alt, ust } = REV, v1 = V - 0.53, on = yuz(W(-6.51, V), W(6.51, V)), S = (u) => u + 6.51, kutu = (u0, u1, v0, w1, h0, h1, r, o) => B.kutu(...W((u0 + u1) / 2, (v0 + w1) / 2), (u1 - u0) / 2, (w1 - v0) / 2, y(h0), y(h1), r, { U: W.U, ...o });
  for (const u of KO) { const a = u - 0.21, b = u + 0.21; parca(B, yuz(W(a, V), W(b, V)), 0, 0.42, y(-0.4), y(alt), KOLON, 0); for (const f of [yuz(W(b, V), W(b, v1)), yuz(W(a, v1), W(a, V)), yuz(W(b, v1), W(a, v1))]) parca(B, f, 0, f.L, y(-0.4), y(alt), KOYU, 0); B.engel.push([...W(u, v1 + 0.2), ...W(u, V - 0.2), 0.22]); } // önü krem, yanları koyu gri
  // kiriş ve parapet: iki ucu ayaklardan 0,6 m taşar
  parca(B, on, 0, on.L, y(alt), y(ust), KREM, 0); for (const s of [-1, 1]) { const f = yuz(W(s > 0 ? 6.51 : -7.12, V), W(s > 0 ? 7.12 : -6.51, V)), u = 7.12 * s, k = s > 0 ? yuz(W(u, V), W(u, V - 0.3)) : yuz(W(u, V - 0.3), W(u, V)); parca(B, f, 0, f.L, y(5.86), y(ust), KREM, 0); parca(B, k, 0, k.L, y(5.86), y(ust), KOLON, 0); }
  parca(B, yuz(W(7.12, V - 0.3), W(-7.12, V - 0.3)), 0, 14.24, y(5.9), y(ust), KREM, 0); kutu(-7.16, 7.16, V - 0.34, V + 0.04, ust, ust + 0.05, '#5c5450'); parca(B, yuz(W(6.51, v1), W(-6.51, v1)), 0, 13.02, y(alt), y(5.86), KOYU, 0); cokgen(B, [q(-6.51, v1, alt), q(6.51, v1, alt), q(6.51, V, alt), q(-6.51, V, alt)], KOYU, ALT);
  for (const u of KO) { for (const f of [yuz(W(u + 0.17, v1), W(u + 0.17, 0)), yuz(W(u - 0.17, 0), W(u - 0.17, v1))]) parca(B, f, 0, f.L, y(alt), y(5.86), KOYU, 0); cokgen(B, [q(u - 0.17, 0, alt), q(u + 0.17, 0, alt), q(u + 0.17, v1, alt), q(u - 0.17, v1, alt)], KOYU, ALT); } // duvara giden kirişler
  cokgen(B, [q(-6.51, 0, 5.85), q(6.51, 0, 5.85), q(6.51, v1, 5.85), q(-6.51, v1, 5.85)], '#d3cec6', ALT, TIP.PVC);
  for (const s of [-1, 1]) { const e = 7.42 * s; cokgen(B, [q(e, 0, 5.98), q(e, V - 0.3, 5.98), q(0, V - 0.3, 6.58), q(0, 0, 6.58)], DAM, UST, TIP.SAC); cokgen(B, [q(e, 0, 5.84), q(e, V - 0.3, 5.84), q(6.51 * s, V - 0.3, 5.84), q(6.51 * s, 0, 5.84)], SACAK, ALT); const f = s > 0 ? yuz(W(e, V - 0.3), W(e, 0)) : yuz(W(e, 0), W(e, V - 0.3)); parca(B, f, 0, f.L, y(5.83), y(6), ALIN, 0, TIP.METAL); }
  B.lamba.push(q(0, 2.2, 5.7)); LEV = { F: on, s: [S(-2.7), S(2.43)], y: [y(5.43), y(6.85)] };
  // giriş: koyu çelik kapı, iki yanında demir parmaklıklı pencere, duvar fenerleri
  parca(B, F, C - 2.2, C + 2.2, y(ZE), y(4.98), KAPI, 0.02, TIP.PVC); camKapi(B, F, C - 2.12, C + 2.12, y(ZE + 0.95), y(4.9), { cerceve: KAPI, kanat: 1.06, o: 0.04 }); if (ince) { for (let i = 0; i <= 16; i++) { const s = C - 2.12 + (i * 4.24) / 16; parca(B, F, s - 0.014, s + 0.014, y(ZE + 0.05), y(4.9), '#1f1d1d', 0.07); } for (const h of [ZE + 0.93, ZE + 1.75, ZE + 2.05]) parca(B, F, C - 2.12, C + 2.12, y(h), y(h + 0.05), '#1f1d1d', 0.072); }
  for (const s of [C - 4.55, C + 4.55]) { tekPencere(B, F, s, y(S0), 1.6, 1.88, { stil: 1, sove: BEYAZ, o: 0.03 }); if (ince) { for (let i = 0; i < 10; i++) { const a = s - 0.76 + (i * 1.52) / 9; parca(B, F, a - 0.01, a + 0.01, y(S0), y(K0), '#2f2f30', 0.1); } for (const h of [0.35, 1.45]) parca(B, F, s - 0.8, s + 0.8, y(S0 + h), y(S0 + h + 0.025), '#2f2f30', 0.105); } }
  if (ince) for (const s of [C - 5.72, C - 2.62, C + 2.8, C + 5.72]) { const p = F.P(s, 0, 0.14); B.kutu(p[0], p[2], 0.08, 0.08, y(4.28), y(4.5), '#2c2a29', { U: F.d, alt: true }); B.kutu(p[0], p[2], 0.11, 0.11, y(4.5), y(4.55), '#2c2a29', { U: F.d, alt: true }); }
  // sahanlık ve merdiven
  cokgen(B, [q(-KU, 0, ZE), q(KU, 0, ZE), q(KU, 1.7, ZE), q(-KU, 1.7, ZE)], '#a8a49b', UST, TIP.PVC); yuruAlan(B, W, [-KU, -0.05, KU, 1.72], y(ZE)); const m = merdiven(B, W, { u0: -KU, u1: KU, v0: 1.7, ust: y(ZE), alt: zt, renk: ['#b5b1a8', '#aaa69d'], alin: '#87837b' }), e = m.uc + 0.35;
  for (const s of [-1, 1]) { const a = s > 0 ? KU : -KU - 0.34, tas = s > 0; prizma(B, W, [[0, y(-0.6)], [e, y(-0.6)], [e, y(0.78)], [1.7, y(3.06)], [0, y(3.06)]], a, a + 0.34, tas ? '#a39789' : '#d2b49c', { ust: '#d3cabd' }); if (tas) { const f = yuz(W(a + 0.34, e), W(a + 0.34, 0)), k = (v) => e - v; kemerDolu(B, f, [[k(0), y(-0.6)], [k(e), y(-0.6)], [k(e), y(0.7)], [k(1.7), y(2.98)], [k(0), y(2.98)]], ince ? DERZ : TAS, 0.015, ince ? TIP.SIVA : TIP.TAS); if (ince) tasOrgu(B, f, 0, e, y(-0.1), (s) => y(e - s < 1.7 ? 2.96 : 2.96 - ((e - s - 1.7) * 2.28) / (e - 1.7)), 0.028); }  const c = a + 0.17; B.engel.push([...W(c, 0), ...W(c, e - 0.1), 0.17]); const R = [q(c, 0.1, 3.3), q(c, 1.7, 3.3), q(c, e - 0.05, 1.02)]; for (let i = 1; i < 3; i++) B.boru(R[i - 1], R[i], 0.028, DEMIR, { m: ince ? 6 : 3, G: B.M }); if (ince) for (const t of [0.02, 0.34, 0.67, 0.98]) { const v = 1.7 + (e - 1.75) * t, h = 3.06 - ((v - 1.7) * 2.28) / (e - 1.7); B.boru(q(c, v, h), q(c, v, h + 0.24), 0.016, DEMIR, { m: 4, G: B.M }); } } // sağdaki taş kaplı, soldaki sıvalı
  for (const u of [-2.02, 2.02]) korkuluk(B, [q(u, 1.74, ZE), q(u, m.uc, 0.16)], { renk: DEMIR, h: 0.92, adim: 1.1, bar: [0.35, 0.62, 0.96] });
}

// revağın sağında zeminden sahanlığa çıkan camlı asansör
function asansor(B) {
  const { zt, y, q, ince } = arac(B), [a, b, c, d] = ASN, Y = yuzler(dunya(W, ASN)), T = 4.6, R = '#858a87', cam = (F, h0) => { camKapi(B, F, 0.07, F.L - 0.07, y(h0), y(T - 0.08), { cerceve: R, kanat: F.L, o: 0 }); for (const h of [h0 - 0.05, 2.42, 3.42, T - 0.12]) parca(B, F, 0, F.L, y(h), y(h + 0.1), R, 0.03, TIP.PVC); for (const s of [0, F.L - 0.1]) parca(B, F, s, s + 0.1, y(-0.3), y(T), R, 0.028, TIP.PVC); };
  cam(Y[0], 1.45); cam(Y[3], 1.45); cam(Y[1], 2.2); for (const i of [0, 3]) parca(B, Y[i], 0, Y[i].L, y(-0.3), y(1.45), '#b1b0aa', 0, TIP.PVC); parca(B, Y[1], 0, Y[1].L, y(-0.3), y(2.2), '#5d6262', 0, TIP.PVC); parca(B, Y[1], 0.42, 1.0, y(0.95), y(1.95), '#858b8b', 0.02, TIP.PVC); parca(B, Y[2], 0, Y[2].L, y(-0.3), y(T), R, 0, TIP.PVC);
  B.kutu(...W((a + c) / 2, (b + d) / 2), (c - a) / 2 + 0.07, (d - b) / 2 + 0.07, y(T), y(T + 0.11), R, { U: W.U, alt: true }); B.kutu(...W(c + 0.17, 1.3), 0.17, 0.6, y(2.14), y(2.2), R, { U: W.U, alt: true }); Y.forEach((F) => B.engel.push([...F.a, ...F.b, 0.06]));
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#a79d90', ust: '#c2b9ac', dh: 0.65, h: 1.6, demir: '#4d5356', adim: 2.6, kal: 0.24 }; tel(B, [...GUNEY, G(-3.3, 0)], T); tel(B, [G(3.3, 0), [-284.2, 1058.6], [-279.9, 1059.9]], T);
  for (const P of [DOGU, KUZEY, BATI]) for (let i = 1; i < P.length; i++) B.duvar(P[i - 1], P[i], 1.6, 0.22, '#aaa094', { ust: '#c2b9ac' });
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.26, 0.26, g - 0.5, g + 2.1, '#cbbcab', { U: G.U }); B.kutu(...p, 0.33, 0.33, g + 2.1, g + 2.22, '#8f867b', { U: G.U, alt: true }); nokta(B, p, 0.28); }
  kanat(B, G(-3.02, -0.25), G(-3.12, -3.1), { h: 1.75, demir: '#3d4346' }); kanat(B, G(3.02, -0.25), G(3.12, -3.1), { h: 1.75, demir: '#3d4346' }); rampa(B, G, [-2.3, 2.3, -2.4, -4.9, -9.6]);
  // kilit taşlı avlu
  const f = [W(-B1, D1), W(0, D1), W(B1, D1), W(B1, D2), W(B2, D2)], yama = (...P) => B.yama(P, 0.03, '#a89e91', { adim: ince ? 6 : 10 });
  yama(f[0], f[1], [-297.9, 1054.7], [-309.1, 1052.1]); yama(f[1], f[2], [-289.8, 1055.3], [-297.9, 1054.7]); yama(f[2], [-280, 1059.7], [-284.2, 1058.3], [-289.8, 1055.3]); yama(f[2], f[4], [-263.9, 1045.4], [-271.5, 1051.7]); yama(f[3], f[4], [-272, 1050], f[2]); yama(f[2], [-271.5, 1051.7], [-275.1, 1054.2], [-280.2, 1055.5]);
  yama(f[4], W(B2, -21.6), [-258.7, 1031], [-263.9, 1045.4]); yama(W(-B2, AR), W(B2, AR), W(B2, -21.6), W(-B2, -21.6)); yama(W(-B2, AR), W(-B2, D2), [-310.4, 1023.3], [-303, 1008.2]); yama(W(-B2, D2), W(-B1, D2), f[0], [-310.3, 1029.5]); yama(W(-B2, D2), [-310.3, 1029.5], [-310.4, 1023.3], W(-B2, -8)); yama(f[0], [-309.1, 1052.1], [-308.3, 1037], [-310.3, 1029.5]);
}
const levhalar = () => [{ F: LEV.F, s: LEV.s, y: LEV.y, o: 0.05, px: [1024, 284], isiksiz: true, ciz: (g, w, h) => {
  dolgu(g, '#e8eaea', 0, 0, w, h); dolgu(g, '#3f8fc6', 6, 6, w - 12, h - 12); g.fillStyle = '#e4e4e1'; g.beginPath(); g.moveTo(140, 34); g.arcTo(w - 38, 34, w - 38, h / 2, 100); g.arcTo(w - 38, h - 34, 140, h - 34, 100); g.arcTo(38, h - 34, 38, h / 2, 100); g.arcTo(38, 34, 140, 34, 100); g.closePath(); g.fill();
  g.strokeStyle = '#8b8d8e'; g.lineWidth = 5; for (const r of [82, 56]) { g.beginPath(); g.arc(156, h / 2, r, 0, 7); g.stroke(); } yazi(g, 'AĞRI - MERKEZ', 268, 92, 36, '#55585b', { hiza: 'left', kalin: 600 }); yazi(g, 'ÖNDER BAYDAR İLKOKULU', 262, 158, 82, '#25282b', { hiza: 'left', en: w - 330 }); } }];
export const baydarKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_baydar', [['yapi', O, yapi], ['avlu', [-285, 1040], avlu]], zemin, mobil); return levhaKur(R, 'merkez_baydar', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const BAYDAR_OLCU = { TABAN, YURU: [[G(0, -3), G(0, -8), W(0, 9), W(0, 1)], [W(0, 9), W(-10, 7), W(-11, 2)], [G(0, -8), W(15, 5), W(19, -2), W(19, -16)]] };
