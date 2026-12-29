// Aşağı Küpkıran İlkokulu (Ağrı Merkez, güneydoğu): bej pürtüklü sıvalı, kırmızı beşik çatılı iki kanatlı yapı; sağ kanat zemin + 3 kat, öne çıkık sol kanat yüksek bodrum + 3 kat; önünde pembe duvarlı iki kotlu teras, iki sundurmalı kapı (kodla çizim).
//   KUPKIRAN_YER | kupkiranVeri(sehir): dunyaKur'dan önce | kupkiranBos(x, z) | kupkiranKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun sitesindeki 2015-10 tarihli fotoğraf (iletisim/kurumlar/foto-merkez/okul2/asagi-kupkiran-ilk-1.jpg; askupkiranilkokulu.meb.k12.tr). Yer, taban, çatı ve avlu uydudan (Bing 19, ±1 m).
//   Yerin kanıtı: fotoğraf 458 ölçüyle çözüldü (ortalama sapma 0,76 piksel); kanatlar arası öne çıkma fotoğrafta 3,94 m, uyduda 3,93 m. Tabela yazısı okunmuyor: Bakanlıktaki ad yazıldı, amblem yeri boş daire.
// TAHMİN: u −16,5'in solundaki pencereler, güneybatı çıkıntısı, arka ve yan yüzlerin pencereleri, bodrumun arkası, çatı eğimi ve arka kenardaki kutu, çatıdaki is lekesi (is olduğu yorum), avlu duvarının biçimi, araba kapısı ve kanatları. Büst çizilmez (kaidesi boş).
import { bolumKur, cerceve, icinde, yuz, yuzler, camKapi, parca, cokgen, tekPencere, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { duzlem } from './tutak-cephe.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, korkuluk, kanat, rampa, terslik, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [300.2, 2007.4], W = cerceve(O, -33.7), G = cerceve([352.7, 2032.2], -114), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u cephe boyunca kuzeydoğuya, v avluya; G: doğudaki araba kapısı, +v dışarıya
const SAG = '#b4a78d', SOL = '#a89b83', SOVE = '#cbc4ae', DERZ = '#6f685b', PEMBE = '#bca2b6', PEMBE2 = '#bfb0b3', PSOL = '#b29dac', DAM = '#87403c', ALIN = '#c9c0ac', SACALT = '#4b4742', BEYAZ = '#e8eae9', KOYU = '#2b2927', BAS = '#656a65', TAS = '#8b8280';
const HS = 14.73, HL = 13.1, DIP = -2.8; // saçak altı: sağ, sol; duvarların dibi
const PL = [[-23.93, 3.935], [-1.07, 3.935], [-1.07, -2.515], [1.71, -2.515], [1.71, 0], [27.66, 0], [27.66, -13], [22.9, -13], [22.9, -14.5], [-2.7, -14.5], [-2.7, -11.9], [-23.93, -11.9], [-23.93, -8.6], [-26.4, -8.6], [-26.4, -2.2], [-23.93, -2.2]];
const dort = (u0, v0, u1, v1) => [W(u0, v1), W(u1, v1), W(u1, v0), W(u0, v0)];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dort(-11.9, 0, 6.3, 10.2) };
const DUVAR = [[283.4, 2025], [284.6, 2031], [287.6, 2036], [300.3, 2030.5], [305.8, 2042], [296.8, 2045.5], [307, 2065], G(-3.2, 0)], DUVAR2 = [G(3.2, 0), [341.5, 2005], [334, 1991], [327.5, 1976], W(28, -20.9), W(-28.4, -20.9), W(-28.4, -1), [283.4, 2025]];
const KAMPUS = [...DUVAR, ...DUVAR2.slice(0, -1)];
const YOL = [[356.89, 2030.31], G(0, 0), G(0, -2.6)];
export const KUPKIRAN_YER = [{ x: 318, z: 2018, r: 52 }];
export const kupkiranBos = (x, z) => x > 270 && x < 360 && z > 1970 && z < 2070 && icinde(x, z, KAMPUS);
export function kupkiranVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezKupkiran) return 0; const n = yerAc(sehir, 'kupkiran', TABAN, { sil: [[320, 1985.5]] }); duvarAyikla(sehir, kupkiranBos); duvarKes(sehir, kupkiranBos, 0.8);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 5, 'servis', { kose: 1.4 }); sehir.merkezKupkiran = true; return n;
}

const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);
let LEV = null; // tabelanın yeri: çizimden sonra levhaKur okur

function yapi(B) {
  const ince = !B.mobil, zt = B.Y(...W(0, 10)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const F = yuzler(TABAN.ana), yon = (u, v) => [W.U[0] * u + W.V[0] * v, 0, W.U[1] * u + W.V[1] * v];
  F.forEach((f, i) => { B.engel.push([...f.a, ...f.b, 0.15]); const sol = i <= 1 || i >= 10; parca(B, f, 0, f.L, y(DIP), y(sol ? HL : HS), sol ? SOL : SAG, 0); });
  // pencere: çıkıntılı krem söve, altta iki kanat, üstte vasistas; par: beyaz demir parmaklık
  const pen = (f, s, h, w, b, par) => {
    const wi = w - 0.22, hi = b - 0.2, y0 = y(h + 0.1);
    if (!ince) { tekPencere(B, f, s, y0, wi, hi, { stil: 1, cerceve: BEYAZ, sove: SOVE, o: 0.03, sadeCam: true }); return; }
    parca(B, f, s - w / 2, s + w / 2, y(h), y(h + b), SOVE, 0.04, TIP.PVC); cokgen(B, [f.P(s - w / 2, y(h), 0), f.P(s + w / 2, y(h), 0), f.P(s + w / 2, y(h), 0.1), f.P(s - w / 2, y(h), 0.1)], SOVE, ALT, TIP.PVC);
    parca(B, f, s - w / 2, s + w / 2, y(h), y(h + 0.09), SOVE, 0.1, TIP.PVC);
    tekPencere(B, f, s, y0, wi, hi * 0.66, { stil: 1, cerceve: BEYAZ, o: 0.055, sadeCam: true }); tekPencere(B, f, s, y0 + hi * 0.66, wi, hi * 0.34, { stil: 3, cerceve: BEYAZ, o: 0.055, sadeCam: true });
    if (par) { for (let i = 0; i <= 6; i++) { const x = s - wi / 2 + (wi * i) / 6; parca(B, f, x - 0.014, x + 0.014, y0, y0 + hi, BEYAZ, 0.11, TIP.PVC); } for (const t of [0.08, 0.5, 0.92]) parca(B, f, s - wi / 2, s + wi / 2, y0 + hi * t, y0 + hi * t + 0.025, BEYAZ, 0.112, TIP.PVC); }
  };
  const kucuk = (f, s, h) => { if (ince) parca(B, f, s - 0.578, s + 0.578, y(h), y(h + 0.626), SOVE, 0.035, TIP.PVC); tekPencere(B, f, s, y(h + 0.09), 0.96, 0.45, { stil: 3, cerceve: BEYAZ, sove: SOVE, o: ince ? 0.05 : 0.03, sadeCam: true }); };
  const bodrum = (f, s, h, w, b) => { parca(B, f, s - w / 2 - 0.05, s + w / 2 + 0.05, y(h - 0.05), y(h + b + 0.05), BEYAZ, 0.075, TIP.PVC); parca(B, f, s - w / 2, s + w / 2, y(h), y(h + b), KOYU, 0.085, TIP.PVC); };
  // boydan boya derzler: pencere sövelerinin iki yanında düşey, altında ve üstünde yatay
  const derz = (f, S, w, H, b, alt, ust) => { if (!ince) return; for (const s of S) for (const x of [s - w / 2 - 0.09, s + w / 2 + 0.09]) if (x > 0.03 && x < f.L - 0.03) parca(B, f, x - 0.012, x + 0.012, y(alt), y(ust), DERZ, 0.006); for (const h of H) for (const k of [h, h + b]) parca(B, f, 0, f.L, y(k) - 0.011, y(k) + 0.011, DERZ, 0.008); };
  const taban = (f, h, renk, a = 0, b = f.L) => parca(B, f, a - 0.03, b + 0.03, y(DIP), y(h), renk, 0.02);
  const boru = (u, v, ust) => B.boru(q(u, v, 0.1), q(u, v, ust), 0.055, BEYAZ, { m: ince ? 6 : 3, G: B.M });

  // ---- sağ kanat
  { const f = F[4], s = (u) => u - 1.71, H = [2.61, 5.96, 9.3, 12.65], SL = [2, 4.6, 6.26, 8.8, 10.47, 13.05, 14.71, 17.25, 18.92, 21.51, 23.17, 25.92], S = SL.map((l) => s(l + 0.71));
    derz(f, S, 1.42, H, 1.58, 0.9, HS - 0.05); taban(f, 0.89, PEMBE2);
    H.forEach((h, k) => S.forEach((x, i) => { if (!k && i < 2) return; pen(f, x, h, 1.42, 1.58, !k); }));
    for (const u of [10.35, 11.55, 14.6, 15.8, 18.17, 19.32, 22.47, 23.84, 26.9]) bodrum(f, s(u), 0.4, 0.76, 0.33); }
  // ---- girinti: kat başına bir geniş pencere
  { const f = F[2]; for (let k = 0; k < 4; k++) { const h = 2.565 + k * 3.344, m = 1.395; if (ince) parca(B, f, m - 1.085, m + 1.085, y(h), y(h + 1.58), SOVE, 0.04, TIP.PVC); for (const t of [-0.5, 0.5]) pen(f, m + t * 1.03, h, 1.14, 1.58, !k); } taban(f, 0.89, PEMBE2); }
  taban(F[1], 0.68, PSOL); taban(F[3], 0.89, PEMBE2);
  // ---- sol kanat
  { const f = F[0], s = (u) => u + 23.93, H = [4.36, 7.7, 11.04], S = [-23.64, -21.15, -19.47, -16.99, -15.31, -12.82, -11.14, -8.86].map((l) => s(l + 0.715)), KS = [-5.72, -4.16, -2.46].map((l) => s(l + 0.578));
    derz(f, S, 1.43, H, 1.6, 0.7, HL - 0.05); taban(f, 0.68, PSOL);
    H.forEach((h, k) => S.forEach((x, i) => { if (!k && i > 5) return; pen(f, x, h, 1.43, 1.6, !k && i === 5); }));
    [5.27, 8.61, 11.96].forEach((h, k) => { kucuk(f, KS[0], h); if (k) kucuk(f, KS[1], h); else kucuk(f, KS[2], h); });
    for (const l of [-16.88, -15.08]) bodrum(f, s(l + 0.477), 1.96, 0.954, 0.626);
    parca(B, f, s(-4), s(-1.17), y(1.7), y(3.69), '#b0b6b0', 0.012); }
  // ---- görünmeyen yüzler (TAHMİN): ön cephenin düzeni
  for (const [i, S, H, taban_] of [[5, [2, 4.2, 8.6, 10.8], [2.61, 5.96, 9.3, 12.65], 0.89], [8, [1.8, 3.6, 6.9, 8.7, 12, 13.8, 17.1, 18.9, 22.2, 24], [2.61, 5.96, 9.3, 12.65], 0.89], [10, [2, 3.8, 7.2, 9, 12.4, 14.2, 17.6, 19.4], [4.36, 7.7, 11.04], 0.68], [13, [3.2], [4.36, 7.7, 11.04], 0.68], [15, [3], [4.36, 7.7, 11.04], 0.68]]) { taban(F[i], taban_, PSOL); for (const h of H) for (const x of S) pen(F[i], x, h, 1.42, 1.58, false); }
  for (const i of [6, 7, 9, 11, 12, 14]) taban(F[i], 0.7, PSOL);
  boru(1.62, -0.1 + 0.2, HS); boru(-0.98, 4.03, HL); boru(27.56, 0.1, HS);
  for (const [u, v] of [[-1.3, 3.935], [1.95, 0]]) B.kutu(...W(u, v + 0.12), 0.22, 0.12, y(u < 0 ? 12.55 : 14.2), y(u < 0 ? HL : HS), u < 0 ? SOL : SAG, { U: W.U, alt: true }); // saçak ucundaki küçük çıkıntılar

  // ---- sağ gövdenin sol üst duvarı: sol çatının üstünde kalan basamak
  parca(B, yuz(W(-2.7, -14.5), W(-2.7, -2.515)), 0, 11.985, y(HL - 0.1), y(HS), SAG, 0); parca(B, yuz(W(-2.7, -2.515), W(-1.07, -2.515)), 0, 1.63, y(HL - 0.1), y(HS), SAG, 0);
  // ---- beşik çatılar: mahya u boyunca; alın, saçak altı, kalkan duvarları
  const cati = (u0, u1, va, vm, vb, h, yuk, renk) => {
    const e = 0.4, a = va - e, b = vb + e, t = h + 0.21;
    for (const [v, s] of [[b, 1], [a, -1]]) { duzlem(B, [q(u0, v, t), q(u1, v, t), q(u1, vm, t + yuk), q(u0, vm, t + yuk)], DAM, yon(0, s * 0.3).map((n, i) => (i === 1 ? 1 : n)));
      cokgen(B, [q(u0, v, h), q(u1, v, h), q(u1, v, t), q(u0, v, t)], ALIN, yon(0, s), TIP.PVC); cokgen(B, [q(u0, v, h), q(u1, v, h), q(u1, v - s * e, h), q(u0, v - s * e, h)], SACALT, ALT); }
    for (const [u, s] of [[u0, -1], [u1, 1]]) { cokgen(B, [q(u - s * 0.05, va, h - 0.12), q(u - s * 0.05, vb, h - 0.12), q(u - s * 0.05, vm, t + yuk - 0.1)], renk, yon(s, 0));
      for (const v of [a, b]) cokgen(B, [q(u, v, h), q(u, v, t), q(u, vm, t + yuk), q(u, vm, t + yuk - 0.21)], ALIN, yon(s, 0), TIP.PVC); }
  };
  cati(-2.95, 27.96, -14.5, -7.25, 0, HS, 2.7, SAG);
  cokgen(B, [q(-2.7, -2.515, HS), q(1.71, -2.515, HS), q(1.71, 0.02, HS), q(-2.7, 0.02, HS)], SACALT, ALT); // girintinin üstünden düz geçen saçağın altı
  cokgen(B, [q(22.88, -14.5, HS), q(27.66, -14.5, HS), q(27.66, -13, HS), q(22.88, -13, HS)], SACALT, ALT); // kuzeydoğu köşesindeki girintinin saçak altı
  cati(-23.93, -1.07, -11.9, -4, 3.935, HL, 2.7, SOL);
  { const T = q(-26.8, -4, HL + 1.4), A = q(-23.93, 4.335, HL + 0.21), C = q(-23.93, -12.3, HL + 0.21), M = q(-23.93, -4, HL + 2.91); // güneybatı çıkıntısının sivrilen ucu
    for (const [a, v] of [[A, 0.3], [C, -0.3]]) duzlem(B, [a, M, T], DAM, yon(-0.5, v).map((n, i) => (i === 1 ? 1 : n)));
    B.kutu(...W(-25.1, -5.4), 1.35, 3.25, y(HL - 0.05), y(HL + 0.2), ALIN, { U: W.U, alt: true }); }
  B.kutu(...W(0.2, -13.6), 1.5, 1.3, y(HS), y(16.5), SAG, { U: W.U }); B.kutu(...W(0.2, -13.6), 1.65, 1.45, y(16.5), y(16.68), DAM, { U: W.U, alt: true });
  if (ince) { const h = (v) => HS + 0.21 + (2.7 * (v + 14.9)) / 7.65 + 0.03; cokgen(B, [[-1.6, -13], [3, -14], [8, -11], [6.5, -8], [1, -7.8], [-2.6, -10]].map(([u, v]) => q(u, v, h(v))), '#4a302d', UST); }

  teras(B, { y, q, ince, yon, F, zt });
}

// pembe duvarlı teras, iç ve ana merdiven, iki kapı, sundurmalar, beyaz X'li korkuluk
function teras(B, { y, q, ince, yon, F, zt }) {
  const V = 7.52, on = yuz(W(-11.8, V), W(1.8, V)), s = (u) => u + 11.8, T = [[-11.8, 3.38], [-7.8, 3.36], [-7.2, 3.24], [-4.07, 1.64], [1.8, 1.63]];
  for (let i = 1; i < T.length; i++) { const [a, ha] = T[i - 1], [b, hb] = T[i]; cokgen(B, [q(a, V, DIP), q(b, V, DIP), q(b, V, hb), q(a, V, ha)], PEMBE, yon(0, 1)); cokgen(B, [q(a, V, ha), q(b, V, hb), q(b, V - 0.22, hb), q(a, V - 0.22, ha)], '#c6b4c1', UST); }
  const yan = (u, v0, v1, h, sg) => cokgen(B, [q(u, v0, DIP), q(u, v1, DIP), q(u, v1, h), q(u, v0, h)], PEMBE, yon(sg, 0));
  yan(-11.8, 3.9, V, 3.34, -1); yan(6.15, 0, V, 1.65, 1);
  // sahanlıklar
  const doseme = (u0, v0, u1, v1, h) => { cokgen(B, [q(u0, v0, h), q(u1, v0, h), q(u1, v1, h), q(u0, v1, h)], '#8e8986', UST, TIP.PVC); yuruAlan(B, W, [u0, v0, u1, v1 + 0.03], y(h)); };
  doseme(-11.8, 3.9, -6.98, V, 3.32); doseme(-4.43, 3.9, 6.15, V, 1.65); doseme(-1.07, -2.5, 1.71, 3.95, 1.65); doseme(1.71, 0, 6.15, 3.95, 1.65);
  const IC = cerceve(W(-7, V), -123.7); merdiven(B, IC, { u0: 0, u1: 3.585, v0: 0, ust: y(3.32), alt: y(1.65), bas: 0.287, renk: [BAS, '#5f645f'], alin: '#4d514d' });
  const m = merdiven(B, W, { u0: 1.8, u1: 6.15, v0: V, ust: y(1.65), alt: y(0), bas: 0.29, renk: [BAS, '#5f645f'], alin: '#4d514d' }), uc = m.uc + 0.29;
  for (const [u, sg] of [[1.8, -1], [6.15, 1]]) cokgen(B, [q(u, V, DIP), q(u, uc, DIP), q(u, uc, 0.05), q(u, V, 1.65)], PEMBE, yon(sg, 0));
  // soldaki parmaklıklı açıklık ve kör kapı girintisi
  parca(B, on, s(-11.2), s(-7.87), y(1.89), y(2.64), KOYU, 0.012, TIP.PVC); parca(B, on, s(-11.2), s(-10.1), y(1.89), y(2.64), '#a793a2', 0.02);
  if (ince) for (let u = -10.1; u < -7.9; u += 0.2) parca(B, on, s(u), s(u) + 0.035, y(1.89), y(2.64), BEYAZ, 0.04, TIP.PVC);
  parca(B, on, s(-8.9), s(-7.92), y(DIP), y(1.62), '#a890a3', 0.012);
  // beyaz korkuluk: 0,78 m'de bir dikme, aralarında X
  const kor = (a, b) => {
    B.engel.push([...W(a[0], a[1]), ...W(b[0], b[1]), 0.07]); const P = [q(...a), q(...b)]; if (!ince) { korkuluk(B, P, { h: 0.93, renk: BEYAZ, engel: false }); return; }
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.78)), at = (t, h) => P[0].map((c, i) => c + (P[1][i] - c) * t + (i === 1 ? h : 0)), cubuk = (p, r) => B.boru(p, r, 0.018, BEYAZ, { m: 3, G: B.M });
    for (let k = 0; k <= n; k++) cubuk(at(k / n, -0.03), at(k / n, 0.93)); for (let k = 0; k < n; k++) { cubuk(at(k / n, 0.12), at((k + 1) / n, 0.84)); cubuk(at(k / n, 0.84), at((k + 1) / n, 0.12)); } for (const h of [0.12, 0.93]) cubuk(at(0, h), at(1, h));
  };
  kor([-11.72, 7.42, 3.34], [-7.0, 7.42, 3.34]); kor([-11.72, 4.0, 3.34], [-11.72, 7.42, 3.34]); kor([-7.0, 7.42, 3.32], [-4.14, 7.42, 1.65]); kor([-4.14, 7.42, 1.65], [1.8, 7.42, 1.65]);
  kor([1.82, 7.5, 1.65], [1.82, uc - 0.05, 0.1]); kor([6.13, 7.5, 1.65], [6.13, uc - 0.05, 0.1]); kor([6.08, 0.1, 1.65], [6.08, 7.42, 1.65]);
  // sağ kapı: camlı bölme, gri alt pano, açık koyu kapı
  { const f = F[4], a = (u) => u - 1.71;
    parca(B, f, a(1.95), a(6.02), y(1.65), y(4.35), BEYAZ, 0.03, TIP.PVC); for (const [c, d] of [[2.02, 3.04], [4.95, 5.95]]) { parca(B, f, a(c), a(d), y(1.68), y(2.59), '#566871', 0.045, TIP.PVC); camKapi(B, f, a(c), a(d), y(2.62), y(3.58), { cerceve: BEYAZ, kanat: 0.52, o: 0.05 }); }
    parca(B, f, a(3.1), a(4.89), y(1.66), y(3.58), KOYU, 0.05, TIP.PVC); camKapi(B, f, a(2.02), a(5.95), y(3.66), y(4.3), { cerceve: BEYAZ, kanat: 0.65, o: 0.055 });
    if (ince) parca(B, f, a(4.3), a(4.85), y(1.68), y(3.54), '#c9cfd2', 0.065, TIP.PVC);
    LEV = { F: f, s: [a(2.99), a(5.06)], y: [y(3.86), y(4.4)] }; }
  // sol kapı
  { const f = F[0], a = (u) => u + 23.93;
    parca(B, f, a(-11.08), a(-7.41), y(3.32), y(5.85), BEYAZ, 0.03, TIP.PVC); parca(B, f, a(-11.02), a(-9.37), y(3.34), y(4.31), '#566871', 0.045, TIP.PVC); camKapi(B, f, a(-11.02), a(-9.37), y(4.34), y(5.27), { cerceve: BEYAZ, kanat: 0.55, o: 0.05 });
    parca(B, f, a(-9.33), a(-8.4), y(3.33), y(5.27), KOYU, 0.05, TIP.PVC); parca(B, f, a(-8.36), a(-7.47), y(3.34), y(4.31), '#566871', 0.045, TIP.PVC); camKapi(B, f, a(-8.36), a(-7.47), y(4.34), y(5.27), { cerceve: BEYAZ, kanat: 0.45, o: 0.05 }); camKapi(B, f, a(-11.02), a(-7.47), y(5.34), y(5.81), { cerceve: BEYAZ, kanat: 0.6, o: 0.055 }); }
  // dört yana eğimli sundurmalar, önde ince beyaz direk
  const sundurma = (u0, u1, v0, v1, h, tepe, renk, taban) => {
    const um = (u0 + u1) / 2, K = [q(u0, v0, h), q(u0, v1, h), q(u1, v1, h), q(u1, v0, h)], T1 = q(um - 0.75, v0 + 0.03, tepe), T2 = q(um + 0.75, v0 + 0.03, tepe);
    duzlem(B, [K[1], K[2], T2, T1], renk, yon(0, 1).map((n, i) => (i === 1 ? 1 : n))); duzlem(B, [K[0], K[1], T1], renk, yon(-1, 0).map((n, i) => (i === 1 ? 1 : n))); duzlem(B, [K[2], K[3], T2], renk, yon(1, 0).map((n, i) => (i === 1 ? 1 : n)));
    cokgen(B, K, '#575851', ALT); for (const [a, b, d] of [[[u0, v0], [u0, v1], yon(-1, 0)], [[u0, v1], [u1, v1], yon(0, 1)], [[u1, v1], [u1, v0], yon(1, 0)]]) cokgen(B, [q(...a, h - 0.1), q(...b, h - 0.1), q(...b, h + 0.04), q(...a, h + 0.04)], BEYAZ, d, TIP.PVC);
    for (const u of [u0 + 0.14, u1 - 0.14]) { B.boru(q(u, v1 - 0.14, taban), q(u, v1 - 0.14, h), 0.035, BEYAZ, { m: ince ? 6 : 3, G: B.M }); nokta(B, W(u, v1 - 0.14), 0.06); }
  };
  sundurma(-11.59, -7.39, 3.935, V, 6.13, 6.9, '#83463c', 3.32); sundurma(1.63, 5.67, 0, 3, 4.34, 5.34, '#c9a9a8', 1.65);
  // projektörler
  for (const [f, sx, h] of [[F[4], 3.27, 5.71], [F[0], 14.64, 7.7]]) { const p = f.P(sx, 0, 0.18); B.kutu(p[0], p[2], 0.14, 0.08, y(h), y(h + 0.2), '#3d3d3d', { U: f.d, alt: true }); B.lamba.push(f.P(sx, y(h), 0.3)); }
}

// avlu: taş döşeme ve yapının önündeki dolgu, bayrak, direk, boş büst kaidesi, duvarlar, araba kapısı
function avlu(B) {
  const ince = !B.mobil, zt = B.Y(...W(0, 10)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, t = terslik(W);
  const U0 = -31, U1 = 33, V0 = -3, V1 = 18;
  const duz = (u, v) => y(0.0098 * (Math.min(u, 27.7) - 4) - (u > 27.7 ? (v < 0 ? 0.14 : 0.16) * (u - 27.7) : 0) - (u < -23.9 && v < 3.9 ? 0.15 * (-23.9 - u) : 0));
  const kot = (u, v, e = 0.03) => { const w = W(u, v), g = B.Y(...w) + e; return u >= U0 && u <= U1 && v >= V0 && v <= V1 ? Math.max(g, duz(u, v)) : g; };
  // döşeme: avlunun içindeki karolar (yerel ızgara)
  const L = KAMPUS.map((p) => t(...p)), a0 = Math.min(...L.map((p) => p[0])), a1 = Math.max(...L.map((p) => p[0])), b0 = Math.min(...L.map((p) => p[1])), b1 = Math.max(...L.map((p) => p[1])), c = ince ? 2 : 5, e = ince ? 0.08 : 0.14;
  const dizi = (a, b, ek) => [...new Set([a, b, ...ek.filter((k) => k > a && k < b), ...Array.from({ length: Math.ceil((b - a) / c) }, (_, i) => a + i * c)])].sort((i, j) => i - j);
  const US = dizi(a0, a1, [U0, U1, 27.7, -23.9]), VS = dizi(b0, b1, [V0, V1]);
  for (let i = 1; i < US.length; i++) for (let j = 1; j < VS.length; j++) { const u0 = US[i - 1], u1 = US[i], v0 = VS[j - 1], v1 = VS[j], um = (u0 + u1) / 2, vm = (v0 + v1) / 2; if (!icinde(...W(um, vm), KAMPUS) || icinde(...W(um, vm), TABAN.ana)) continue;
    const ic = um > U0 && um < U1 && vm > V0 && vm < V1, K = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => { const w = W(u, v), g = B.Y(...w) + e; return [w[0], ic ? Math.max(g, duz(u, v)) : g, w[1]]; }); B.A.cok(K, TAS, UST); }
  yuruAlan(B, W, [U0, V0, U1, V1], (u, v) => kot(u, v, 0.02));
  // dolgunun kenarındaki etek
  for (const [a, b, d] of [[[U0, V0], [U0, V1], [-1, 0]], [[U1, V0], [U1, V1], [1, 0]], [[U0, V0], [-26.4, V0], [0, -1]], [[27.66, V0], [U1, V0], [0, -1]]]) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / c); for (let k = 0; k < n; k++) { const A = [0, 1].map((i) => a[i] + ((b[i] - a[i]) * k) / n), C = [0, 1].map((i) => a[i] + ((b[i] - a[i]) * (k + 1)) / n), p = W(...A), r = W(...C);
    B.A.cok([[p[0], B.Y(...p) - 0.2, p[1]], [r[0], B.Y(...r) - 0.2, r[1]], [r[0], kot(...C, e), r[1]], [p[0], kot(...A, e), p[1]]], '#9a8d94', [W.U[0] * d[0] + W.V[0] * d[1], 0, W.U[1] * d[0] + W.V[1] * d[1]]); } }
  // bayrak direği ve ikinci beyaz direk
  { const p = W(7, 7.75); bayrak(B, p, y(8.3) - B.Y(...p), 1.2, Math.atan2(W.U[1], W.U[0])); nokta(B, p, 0.2); }
  B.boru(q(13, 12.2, -0.4), q(13, 12.2, 2.6), 0.045, BEYAZ, { m: ince ? 6 : 3, G: B.M }); nokta(B, W(13, 12.2), 0.08);
  // büstün beyaz alçak çiti ve kaidesi (büst çizilmez)
  { const C = [[8, 5], [12.7, 5], [12.7, 9.5], [8, 9.5], [8, 5]]; for (let i = 1; i < C.length; i++) { const a = C[i - 1], b = C[i]; korkuluk(B, [q(...a, 0.04), q(...b, 0.04)], { h: 0.6, renk: BEYAZ, adim: 0.3, bar: [0.3, 0.95] }); }
    B.kutu(...W(10.9, 6.8), 0.85, 0.55, y(-0.4), y(0.3), '#b9bdbc', { U: W.U }); B.kutu(...W(10.9, 6.8), 0.6, 0.3, y(0.3), y(1.6), '#728285', { U: W.U }); }
  const D = (P, h) => { for (let i = 1; i < P.length; i++) B.duvar(P[i - 1], P[i], h, 0.24, '#a39886', { ust: '#b7ad9b' }); };
  D(DUVAR.slice(0, 5), 1.6); D(DUVAR.slice(4), 2.2); D(DUVAR2, 1.6);
  for (const s of [-3.2, 3.2]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.24, 0.24, g - 0.5, g + 2, '#b4a894', { U: G.U }); B.kutu(...p, 0.31, 0.31, g + 2, g + 2.12, '#8f8574', { U: G.U, alt: true }); nokta(B, p, 0.26); }
  kanat(B, G(-3.25, -0.3), G(-3.6, -2.85), { h: 1.7 }); kanat(B, G(3.35, -0.35), G(5.9, -0.5), { h: 1.7 }); rampa(B, G, [-2.5, 2.5, -2.4, -5.1, -9.6]);
}
const levhalar = () => [{ F: LEV.F, s: LEV.s, y: LEV.y, o: 0.12, px: [1000, 260], isiksiz: true, ciz: (g, w, h) => {
  dolgu(g, '#2f7fb8', 0, 0, w, h); g.fillStyle = '#e6eaec'; g.beginPath(); g.arc(128, h / 2, 100, 0, 7); g.fill();
  yazi(g, 'AŞAĞI KÜPKIRAN', 610, 80, 96, '#f2f5f7', { en: w - 270 }); yazi(g, 'İLKOKULU', 610, 186, 96, '#f2f5f7', { en: w - 270 }); } }];
export const kupkiranKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_kupkiran', [['okul', O, yapi], ['avlu', [318, 2028], avlu]], zemin, mobil); return levhaKur(R, 'merkez_kupkiran', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const KUPKIRAN_OLCU = { TABAN, YURU: [[G(0, -3), G(0, -14), W(4, 15), W(4, 10.6), W(4, 7.2), W(4, 1)], [W(4, 6), W(0, 5.7), W(-4, 5.7), W(-7.4, 5.7), W(-9, 4.6)], [W(4, 15), W(-14, 14), W(-22, 9)], [W(4, 15), W(18, 10), W(21, 3)]] };
