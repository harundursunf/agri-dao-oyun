// Rıza Ertuğrul Eryılmaz Anadolu Lisesi (Doğubayazıt, Barış Mah.): kuzey-güney uzanan, iki ucunda avluya çıkan pahlı kanatlı dört katlı uzun okul; sarı cephe, kiremit kırmızısı düşey bantlar, pembe sundurmalı merdivenli giriş (kodla çizim).
//   ERYILMAZ_YER | eryilmazVeri(sehir): dunyaKur'dan önce | eryilmazBos(x, z) | eryilmazKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan (batıdan) çekilmiş cephe fotoğrafı (iletisim/kurumlar/foto-dogubayazit/eryilmaz.jpg). Yer, taban, çatı, avlu ve kapı uydudan (Bing, Esri, ±1,5 m).
// TAHMİN: doğu (arka), kuzey ve güney yüzler (ön cephenin pencere düzeni), kat boyu 3,4 m, merdiven yanakları ile kırmızı set duvarlarının ölçüsü, çatı kulesi ve bacanın boyu, çevre duvarı, kapı ve kulübenin biçimi.
//   Tabela fotoğrafta okunmuyor: Bakanlıktaki ad. Fotoğraftaki büst, elektrik direği ve ipler çizilmedi.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, kirma, camKapi, parca, cokgen, izgara, tekPencere, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { duvarKaydet } from './tutak-cephe.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, kulube, ladin, doguMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-6090, -2682], W = cerceve(O, 90), G = cerceve([-6035.5, -2636.5], -90), UST = [0, 1, 0]; // W: ön (batı) yüz, u güneye, v batıya (avluya); G: doğudaki araba kapısı, +v sokağa
const SARI = '#eec07a', KIRMIZI = '#d46c55', SOMON = '#e8856a', PEMBE = '#e29c94', DAM = '#9e3f40', ALIN = '#6e3632', CERCEVE = '#e8eae9', KOYU = '#6a7074';
const SUB = 1.6, KH = 3.4, H = SUB + 4 * KH, HG = H + 0.45, HK = H + 0.1; // subasman, kat boyu, saçak altları: gövde, güney kanat, kuzey kanat
// taban (u, v) ve her kenarın türü (bir sonraki köşeye kadar olan yüz)
const PL = [[-30, 2, 'duz'], [-23.3, 2, 'pah'], [-23.3, 2.7, 'cikma'], [-19.6, 2.7, 'pah'], [-19, 2.1, 'kyan'], [-19, -0.5, 'serit'], [-14.1, -0.5, 'ara'], [-14.1, 0, 'ana'], [13.6, 0, 'ara'], [13.6, -0.5, 'serit'], [20, -0.5, 'gyan'], [20, 9, 'pah'], [20.6, 9.6, 'cikma'], [24.2, 9.6, 'ara'], [24.2, 9, 'duz'], [31, 9, 'uc'], [31, -21, 'arka'], [-30, -21, 'uc']];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, [-0.6, 0, 8.5, 4]), terasBasamak: dunya(W, [-0.6, 4, 8.5, 6.8]) };
const YOL = [[-6027.1, -2636.5], [-6040, -2636.5], [-6046, -2636.5]];
export const ERYILMAZ_YER = [{ x: -6080, z: -2682, r: 37 }, { x: -6042, z: -2640, r: 14 }];
export const eryilmazBos = (x, z) => {
  const u = z + 2682, v = -(x + 6090);
  return (u > -31.5 && u < 32.5 && v > -22.5 && v < (u > 19 ? 11 : u > -7 && u < 19 ? 8 : 3.5)) || (x > -6053 && x < -6025 && z > -2649 && z < -2632);
};
export function eryilmazVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguEryilmaz) return 0; const n = yerAc(sehir, 'eryilmaz', TABAN); duvarAyikla(sehir, eryilmazBos); duvarKes(sehir, eryilmazBos, 0.8);
  const Z = (t, ...P) => ({ p: yuvarla(P), t });
  (sehir.sehirZemin ??= []).push(Z('bahce', [-6142, -2712], [-6096, -2712], [-6070, -2714], [-6036, -2724], [-6036, -2625], [-6142, -2625]),
    Z('otopark', [-6141, -2706], [-6096, -2706], [-6096, -2655], [-6141, -2655]),
    Z('otopark', [-6112, -2656], [-6096, -2656], [-6096, -2650], [-6064, -2649.8], [-6052, -2641], [-6050, -2632.5], [-6060, -2632.5], [-6070, -2640], [-6112, -2640]),
    Z('otopark', [-6097, -2682], [-6091, -2682], [-6091, -2672.5], [-6097, -2672.5]),
    Z('bahce', [-6106, -2703], [-6103, -2703], [-6103, -2690], [-6106, -2690]), Z('bahce', [-6106, -2672], [-6103, -2672], [-6103, -2659], [-6106, -2659]));
  sehir.mahalleAgac = (sehir.mahalleAgac ?? []).filter(([x, z]) => Math.hypot(x + 6098.5, z + 2645.5) > 2); // servis yolunun kıyısına taşan eski ağaç
  sehir.mahalleAgac.push([...yuvarla([W(-23.5, 7)]), 2, 4.6]);
  yolEkle(sehir, YOL, 5, 'servis', { kose: 3 }); sehir.doguEryilmaz = true; return n;
}

let LEV = null; // tabelanın yeri: çizimden sonra levhaKur okur
const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);

function yapi(B) {
  const zt = B.Y(...W(3.85, 9)), y = (h) => zt + h, ince = !B.mobil, Y = yuzler(TABAN.ana);
  const q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, kutu = (u0, v0, u1, v1, h0, h1, renk, ek = {}) => B.kutu(...W((u0 + u1) / 2, (v0 + v1) / 2), (u1 - u0) / 2, (v1 - v0) / 2, y(h0), y(h1), renk, { U: W.U, ...ek });
  const duzen = (F, n, P, w, h, alt, atla) => izgara(B, F, { kat: 4, kh: KH, n, P, pay: (F.L - n * P) / 2, w, h, alt, atla, stil: 1, cerceve: CERCEVE, sove: CERCEVE });
  Y.forEach((F, i) => {
    const t = PL[i][2], [u, v] = PL[i], u1 = PL[(i + 1) % PL.length][0];
    const tepe = u >= 20 && u1 >= 20 && t !== 'arka' ? HG : u <= -19 && u1 <= -19 && t !== 'uc' ? HK : H;
    const renk = { duz: SOMON, pah: KIRMIZI, cikma: SARI, kyan: SOMON, gyan: SOMON, serit: KIRMIZI, ara: KIRMIZI, ana: SARI, arka: SARI, uc: SOMON }[t];
    B.engel.push([...F.a, ...F.b, 0.15]);
    duvarKaydet(B, F, y(SUB), y(tepe), renk);
    if (t === 'ana') duzen(F, 10, 2.7, 1.7, 1.8, 1, (s, k) => k === 0 && s > 9);
    else if (t === 'arka') duzen(F, 22, 2.7, 1.7, 1.8, 1);
    else if (t === 'uc') duzen(F, Math.floor(F.L / 2.7), 2.7, 1.7, 1.8, 1);
    else if (t === 'gyan') duzen(F, 3, 2.7, 1.7, 1.8, 1);
    else if (t === 'cikma') duzen(F, 1, F.L, 3.2, 1.8, 1);
    else if (t === 'serit' || t === 'kyan') duzen(F, t === 'kyan' ? 1 : 3, 1.55, 0.65, 1.5, 0.2);
    // subasman (araziye iner) ve duvarın alttaki gri taşını örten sıva
    parca(B, F, -0.04, F.L + 0.04, y(-0.9), y(SUB), t === 'ana' || t === 'arka' ? '#cf6e58' : '#dd7c63', 0.045);
    parca(B, F, 0, F.L, y(SUB), y(SUB + 0.55), renk, 0.012);
    parca(B, F, -0.06, F.L + 0.06, y(SUB - 0.06), y(SUB + 0.08), '#d99a86', 0.075);
    parca(B, F, -0.05, F.L + 0.05, y(tepe - 0.25), y(tepe), t === 'serit' ? SARI : '#f0cb90', 0.07);
    if (t === 'cikma') for (let k = 0; k < 4; k++) { parca(B, F, 0, F.L, y(SUB + k * KH), y(SUB + k * KH + 0.22), KIRMIZI, 0.03); }
    if (t === 'cikma' && ince) for (const s of [0.08, F.L - 0.08]) parca(B, F, s - 0.08, s + 0.08, y(SUB), y(tepe), KIRMIZI, 0.05);
    // merdiven bantlarının üstü sarı pano ve düşey kırmızı çubuklar
    if (t === 'serit') { parca(B, F, 0, F.L, y(SUB + 3 * KH + 2.05), y(tepe - 0.25), SARI, 0.02); if (ince) for (let e = 0; e <= 3; e++) { const s = (F.L - 4.65) / 2 + e * 1.55; parca(B, F, s - 0.09, s + 0.09, y(SUB), y(tepe - 0.25), KIRMIZI, 0.04); } }
    if (t === 'ana') for (let e = 0; e <= 10; e++) { const s = (F.L - 27) / 2 + e * 2.7; parca(B, F, s - 0.17, s + 0.17, y(e > 3 && e < 8 ? SUB + KH : SUB), y(H - 0.25), KIRMIZI, 0.075); }
    // bodrum pencereleri (ön yüzler)
    if (ince && (t === 'cikma' || t === 'gyan')) tekPencere(B, F, F.L / 2, y(0.45), 1.6, 0.65, { stil: 1, cerceve: CERCEVE, o: 0.075, sadeCam: true });
  });
  // doğramaların orta kaydı ve üst vasistas çizgisi (yalnız bilgisayarda)
  if (ince) Y.forEach((F, i) => { const t = PL[i][2], [n, P, w] = t === 'ana' ? [10, 2.7, 1.7] : t === 'arka' ? [22, 2.7, 1.7] : t === 'uc' ? [Math.floor(F.L / 2.7), 2.7, 1.7] : t === 'cikma' ? [1, F.L, 3.2] : [0]; for (let k = 0; k < 4; k++) for (let e = 0; e < n; e++) { if (t === 'ana' && !k && e > 2) continue; const c = (F.L - n * P) / 2 + (e + 0.5) * P, h = SUB + k * KH + 1; for (const d of t === 'cikma' ? [-0.8, 0, 0.8] : [0]) parca(B, F, c + d - 0.03, c + d + 0.03, y(h), y(h + 1.8), CERCEVE, 0.02, TIP.PVC); if (t !== 'arka') parca(B, F, c - w / 2, c + w / 2, y(h + 1.25), y(h + 1.31), CERCEVE, 0.022, TIP.PVC); } });
  const F = Y[PL.findIndex((p) => p[2] === 'ana')], s = (u) => u + 14.1;
  if (ince) { for (const u of [-12.4, -9.7, -7]) tekPencere(B, F, s(u), y(0.45), 1.6, 0.65, { stil: 1, cerceve: CERCEVE, o: 0.09, sadeCam: true }); }
  // zemin katın koyu doğramalı büyük pencereleri
  for (const u of [-4.3, 9.2, 11.9]) { tekPencere(B, F, s(u), y(SUB + 0.45), 2.2, 2.4, { stil: 3, cerceve: '#c9cdce', sove: '#c9cdce', o: 0.03, sadeCam: true }); if (ince) { for (const d of [-0.55, 0, 0.55]) parca(B, F, s(u) + d - 0.025, s(u) + d + 0.025, y(SUB + 0.45), y(SUB + 2.85), KOYU, 0.055, TIP.PVC); parca(B, F, s(u) - 1.1, s(u) + 1.1, y(SUB + 2.05), y(SUB + 2.11), KOYU, 0.055, TIP.PVC); } }
  camKapi(B, F, s(-0.3), s(8), y(SUB), y(SUB + 2.65), { cerceve: '#44484b', kanat: 1.03, o: 0.05 });

  // çatılar: gövde, iki kanat (kırma, kiremit kırmızısı sac)
  kirma(B, W, [-23, -21, 24, 0], y(H), 0.8, 2.7, DAM, ALIN, '#d8b08c');
  kirma(B, W, [-30, -21, -19, 2], y(HK), 0.8, 2.55, DAM, ALIN, '#d8b08c');
  kirma(B, W, [20, -21, 31, 9], y(HG), 0.8, 2.6, DAM, ALIN, '#d8b08c');
  kirma(B, W, [-23.3, -4, -19.6, 2.7], y(HK - 0.02), 0.5, 1.1, DAM, ALIN, '#d8b08c'); kirma(B, W, [20.6, 3, 24.2, 9.6], y(HG - 0.02), 0.5, 1.1, DAM, ALIN, '#d8b08c');
  // çatı kulesi ve baca
  kutu(13.6, -13.5, 20.6, -7, H + 0.4, 20.1, SARI, { ust: false }); kirma(B, W, [13.6, -13.5, 20.6, -7], y(20.1), 0.45, 1.35, DAM, ALIN, '#d8b08c');
  kutu(24.4, -2.4, 25.2, -1.6, HG + 1, 20.2, '#c9b9a4'); B.boru(q(24.8, -2, 20.2), q(24.8, -2, 21.2), 0.14, '#b9bfc2', { m: 6 });
  if (ince) B.boru(q(5, -10.5, H + 2.5), q(5, -10.5, H + 5), 0.035, '#8f9598', { m: 4 });

  // giriş: sahanlık, basamaklar, yanaklar, pembe sundurma
  cokgen(B, [q(-0.6, 0, SUB), q(8.5, 0, SUB), q(8.5, 4, SUB), q(-0.6, 4, SUB)], '#96918c', UST, TIP.PVC); yuruAlan(B, W, [-0.6, -0.02, 8.5, 4.02], y(SUB));
  const m = merdiven(B, W, { u0: -0.6, u1: 8.5, v0: 4, ust: y(SUB), alt: y(0.03), renk: ['#a19c97', '#98938e'], alin: '#6f6a66' });
  for (const [a, b] of [[-0.82, -0.6], [8.5, 8.72]]) prizma(B, W, [[4, y(-0.6)], [m.uc + 0.3, y(-0.6)], [m.uc + 0.3, y(0.25)], [4.2, y(SUB + 0.15)], [4, y(SUB + 0.15)]], a, b, KIRMIZI);
  for (const u of [-0.75, 2.2, 5.5, 8.65]) { kutu(u - 0.24, 3.2, u + 0.24, 3.68, -0.5, 4.3, PEMBE, { ust: false }); nokta(B, W(u, 3.44), 0.28); }
  kutu(-1.3, 0, 9.2, 3.9, 4.3, 5.65, PEMBE, { alt: true }); kutu(-1.36, 0, 9.26, 3.96, 5.62, 5.76, '#b46c66');
  kutu(1.5, 3.9, 6.6, 3.98, 4.45, 5.5, '#e6b93a', { alt: true }); LEV = { F: yuz(W(1.6, 3.99), W(6.5, 3.99)), s: [0, 4.9], y: [y(4.53), y(5.42)] };
  B.lamba.push(q(0.8, 2, 4.2), q(7, 2, 4.2));
  // girişin iki yanındaki kırmızı set duvarları
  for (const [a, b] of [[-5.8, -0.82], [8.72, 18]]) { kutu(a, 0, b, 4.2, -0.6, 1.72, '#b64a38'); kutu(a - 0.06, 3.96, b + 0.06, 4.26, 1.72, 1.86, '#c97060'); const P = dunya(W, [a, 0, b, 4.2]); P.forEach((p, i) => B.engel.push([...p, ...P[(i + 1) % 4], 0.08])); }
  // bayrak, çalılar
  const bw = W(-3.7, 5.4), g = B.Y(...bw); bayrak({ ...B, boru() {}, kutu() {} }, bw, 5.2, 1.2, 1.57); B.boru([bw[0], g - 0.3, bw[1]], [bw[0], g + 5.25, bw[1]], 0.06, '#c9cccd', { G: B.M, r2: 0.04, uc: true }); nokta(B, bw, 0.2);
  for (const [u, v, h] of [[-13, 4.2, 2.3], [-8.5, 4.4, 1.7], [12.5, 5.8, 1.9], [16.5, 5.8, 1.5]]) { ladin(B, W(u, v), h); nokta(B, W(u, v), 0.3); }
  for (const [a, b] of [[-17, -2], [10, 18.5]]) kutu(a, 6.9, b, 7.4, -0.3, 0.3, '#4d6b35');
}

// avludaki yeşil adaların bordürü, çalı öbekleri ve güneydeki yuvarlak göbek (uydudan)
function avluSus(B) {
  const ince = !B.mobil, tas = (a, b) => B.duvar(a, b, 0.14, 0.24, '#bdb8ae', { ust: '#d0ccc3' });
  for (const [z0, z1] of [[-2703, -2690], [-2672, -2659]]) { const P = [[-6106, z0], [-6103, z0], [-6103, z1], [-6106, z1]]; P.forEach((p, i) => tas(p, P[(i + 1) % 4])); P.forEach((p, i) => B.engel.push([...p, ...P[(i + 1) % 4], 0.12])); for (let z = z0 + 2; z < z1 - 1; z += ince ? 3.4 : 6) ladin(B, [-6104.5, z], 1.1); }
  const C = [-6121, -2641], n = ince ? 20 : 8, D = Array.from({ length: n }, (_, i) => [C[0] + 4.2 * Math.cos((i * 2 * Math.PI) / n), C[1] + 4.2 * Math.sin((i * 2 * Math.PI) / n)]);
  D.forEach((p, i) => { const r = D[(i + 1) % D.length]; tas(p, r); B.engel.push([...p, ...r, 0.12]); });
  cokgen(B, D.map(([x, z]) => [x, B.Y(x, z) + 0.12, z]), '#557238', UST, TIP.PVC);
  ladin(B, [-6121, -2641], 2.6); if (ince) for (const [dx, dz] of [[2, 1.2], [-2.1, 0.9], [0.3, -2.3]]) ladin(B, [C[0] + dx, C[1] + dz], 1.1);
}

function cevreDuvari(B) {
  avluSus(B);
  const ince = !B.mobil, T = { duvar: '#c9b9a0', ust: '#d8ccb6', dh: 0.7, h: 1.7, demir: '#4a4f52', adim: ince ? 3.2 : 6, ince: false };
  tel(B, [[-6035.5, -2722], G(4, 0)], T); tel(B, [G(-4, 0), [-6035.5, -2631.2]], T);
  for (const e of [-4, 4]) { const p = G(e, 0), g = B.Y(...p), t = Math.sign(e); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#b9543f', { U: G.U }); B.kutu(...p, 0.32, 0.32, g + 2.1, g + 2.22, '#d8ccb6', { U: G.U, alt: true }); nokta(B, p, 0.28); kanat(B, G(e - t * 0.05, -0.4), G(e + t * 2.3, -0.5), { h: 1.7, demir: '#3d4346' }); }
  rampa(B, G, [-2.5, 2.5, -10.3, -13, -17.5]);
  kulube(B, G, [6.6, -5.2, 10.2, -1.6], { duvar: '#e0c08a', dam: DAM, sacak: ALIN });
}

const levhalar = () => [{ F: LEV.F, s: LEV.s, y: LEV.y, o: 0.02, px: [900, 164], isiksiz: true, ciz: (g, w, h) => {
  dolgu(g, '#e6b93a', 0, 0, w, h); dolgu(g, '#f4f1e8', 14, 10, w - 28, h - 20);
  yazi(g, 'RIZA ERTUĞRUL ERYILMAZ', w / 2, 55, 62, '#8e2a24', { en: w - 60 }); yazi(g, 'ANADOLU LİSESİ', w / 2, 117, 54, '#8e2a24', { en: w - 60 }); } }];
export const eryilmazKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_eryilmaz', [['okul', O, yapi], ['avlu', [-6040, -2660], cevreDuvari]], zemin, mobil); return levhaKur(R, 'dogu_eryilmaz', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const ERYILMAZ_OLCU = { TABAN, YURU: [
  [[-6029, -2636.5], [-6052, -2636.5], [-6062, -2640.5], [-6096, -2640.5], [-6104, -2647], [-6110, -2660], [-6110, -2678], W(3.85, 14), W(3.85, 7.4), W(3.85, 1.2)],
  [W(3.85, 14), [-6112, -2700]],
] };
