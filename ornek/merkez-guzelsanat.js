// Erol Parlak Güzel Sanatlar Lisesi (Ağrı Merkez, eğitim kampüsü): U planlı dört katlı okul, iki cam kuleli giriş, önde asma blok ve kırmızı saçak, geniş taş merdiven, iki kollu rampa, ortak avlu, basket sahası, 1014. Sokak (kodla çizim).
//   GUZELSANAT_YER | guzelsanatVeri(sehir): dunyaKur'dan önce | guzelsanatBos(x, z) | guzelsanatKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: ön cephe ve tabela okulun sitesindeki fotoğraftan (agriguzelsanatlarlisesi.meb.k12.tr, 2019-05), kanatların ön yüzü ve kampüs düzeni açılış haberinin fotoğrafından (haber7.com, 2015-10); ölçüler ilk fotoğrafın kamerası çözülerek, taban, çatı, avlu, saha ve sokak uydudan (±1 m).
//   Bakanlığın noktası yanlış; yapı U planından, iki kulesinden ve avlunun doğusundaki rampalı Spor Lisesi'nden tanındı. Avlu ortaktır: x > -3297 şeridini ve güney duvarını Spor Lisesi'nin dosyası çizer.
// TAHMİN: kanatların dış yan ve arka cepheleri, kanat ucundaki beyaz kapının basamağı, arka duvar ile tel, sokak kapısının biçimi, sahanın çizgi ve potaları. Tabeladaki amblem çizilmedi.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, duvarlar, pano, kirma, izgara, camKapi, parca, cokgen, tekPencere, basamak, serit, daire, bayrak, TIP, SOGUK, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, tel, kanat, rampa, merkezMi, yuvarla, yolEkle } from './okul-ortak.js';

const O = [-3317.3, 77.2], ACI = -11.5, W = cerceve(O, ACI), E = cerceve([-3302, 163], -29.4), S = cerceve([-3340.2, 141.6], 76.1), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u doğuya, v güneye (avluya); E: sokağın avludaki ucu, +v dışarıya; S: basket sahası, u güneye
const MOR = '#b89c92', KREM = '#efc3a9', DAM = '#8e3a40', SACAK = '#4a3238', TAVAN = '#8a7571', TAS = '#7d675c', PEMBE = '#a5706c', BEYAZ = '#eceae4';
const KOT = 1.95, KH = 3.3, HS = 15.2, HT = 18.4, BANT = 5.25; // yerden yükseklikler: zemin kat, kat boyu, saçak, kule, kanatların koyu kuşağı
const CIZGI = [[-33.6, 14.5, 'uc'], [-17.5, 14.5, 'ic'], [-17.5, 0, 'kisa'], [-14.9, 0, 'kule'], [-14.9, 1, 'kuleon'], [-9.1, 1, 'kule'], [-9.1, 0, 'on'], [9.1, 0, 'kule'], [9.1, 1, 'kuleon'], [14.9, 1, 'kule'], [14.9, 0, 'kisa'], [17.5, 0, 'ic'], [17.5, 14.5, 'uc'], [33.6, 14.5, 'yan'], [33.6, -18.7, 'arkauc'], [17.5, -18.7], [17.5, -17.2, 'arka'], [-17.5, -17.2], [-17.5, -18.7, 'arkauc'], [-33.6, -18.7, 'yan']];
const MER = [-7.2, 10.2, 1.9], RAM = { ust: [1.1, 2.6], alt: [2.75, 4.25], u: [-7.2, -15.8, -17.3, -9], ara: 1 }; // MER: u0, u1, ilk basamağın yeri; RAM.u: tepe, dönüş başı, dönüş sonu, alt uç
const TABAN = { ana: CIZGI.map((q) => W(q[0], q[1])), ayak1: dunya(W, [-27.4, 14.5, -23.7, 15]), ayak2: dunya(W, [23.7, 14.5, 27.4, 15]), teras: dunya(W, [-9.1, 0, 9.1, MER[2]]) };
const KAMPUS = [[-3366, 62.7], [-3277.5, 43.5], [-3264.5, 95], [-3297, 100], [-3297, 179], [-3338, 171.5], [-3347, 165], [-3359, 127], [-3366, 118]];
const AVLU = [[-3372, 97], [-3352, 97], W(-33, 12), W(-18, 12), W(-18, -1), W(18, -1), W(18, 12), W(33, 12), W(34, 9), W(37, 9), [-3279, 90], [-3278.5, 97.5], [-3297, 100.6], [-3297, 180.4], [-3303, 181.5], [-3318, 178], [-3331, 172], [-3341, 166], [-3352, 134], [-3357, 131], [-3360, 119], [-3363, 117], [-3372, 118]];
const SOKAK = [[-3226, 489], [-3235, 450], [-3242.5, 410], [-3247, 380], [-3253, 350], [-3259, 320], [-3265, 290], [-3272, 260], [-3279, 222], [-3283.7, 185], [-3291, 178.8], [-3297.5, 171], [-3302, 163]]; // 1014. Sokak; (-3283.7, 185) düğümünden Harun Aslan yönüne giden yol başka dosyadadır
const KAPI = [[-3286.1, 178.1], [-3297.6, 180.8]];
export const GUZELSANAT_YER = [{ x: -3317, z: 82, r: 60 }];
export const guzelsanatBos = (x, z) => x > -3367 && x < -3264 && z > 43 && z < 180 && icinde(x, z, KAMPUS);
export function guzelsanatVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezGuzelsanat) return 0; const n = yerAc(sehir, 'guzelsanat', TABAN); duvarAyikla(sehir, guzelsanatBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, SOKAK, 6, 'sokak'); sehir.merkezGuzelsanat = true; return n;
}

let ON = null; // tabelanın yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const z0 = B.Y(...W(0, 5)) + 0.03, y = (h) => z0 + h, y0 = y(KOT), kat = (k) => y0 + k * KH, q = (u, v, h) => { const w = W(u, v); return [w[0], h, w[1]]; }, pen = { stil: 1, cerceve: BEYAZ, sove: '#d9cfc2' };
  const L = duvarlar(B, TABAN.ana, y0, HS - KOT, KREM, { borusuz: true }), cam = (F, a, b, h0, h1, o) => { const n = B.mobil ? 8 : 16, d = (h1 - h0) / n; camKapi(B, F, a, b, y(h0), y(h1), { cerceve: BEYAZ, kanat: (b - a) / 3, o }); for (let i = 0; i <= n; i++) parca(B, F, a, b, y(h0 + i * d) - 0.035, y(h0 + i * d) + 0.035, BEYAZ, o + 0.012); };
  L.forEach((F, i) => { const t = CIZGI[i][2], kule = t === 'kule' || t === 'kuleon';
    if (kule) pano(B, F, 0, F.L, y0, y(HS), MOR, 0.012); else if (t !== 'on') pano(B, F, 0, F.L, y0, y(BANT), MOR, 0.012);
    parca(B, F, 0, F.L, z0 - 1.3, y0 + 0.56, t === 'on' ? KREM : MOR, 0.016); if (kule) parca(B, F, 0, F.L, z0 - 1.3, y(1.06), TAS, 0.05, TIP.TAS);
    if (t === 'on') izgara(B, F, { ...pen, kat: 4, kh: KH, n: 7, P: 2.6, pay: 0, w: 1.04, h: 1.64, alt: 1.23, atla: (s, k) => k < 2 });
    if (t === 'kisa') izgara(B, F, { ...pen, kat: 4, kh: KH, n: 1, P: F.L, pay: 0, w: 1.9, h: 1.64, alt: 1.23 });
    if (t === 'ic' || t === 'yan' || t === 'arka') { const n = Math.floor((F.L - 0.6) / 2.6); izgara(B, F, { ...pen, kat: 4, kh: KH, n, P: 2.6, pay: (F.L - n * 2.6) / 2, w: 1.04, h: 1.64, alt: 1.23 }); }
    if (t === 'kuleon') { const s = i < 7 ? [F.L - 3.88, F.L - 1.79] : [1.79, 3.88]; cam(F, ...s, 1.76, 13.8, 0.055); if (!B.mobil) for (const [a, b] of [[s[0] - 0.12, s[0]], [s[1], s[1] + 0.12]]) parca(B, F, a, b, y(1.7), y(13.9), BEYAZ, 0.07); }
    if (t === 'uc') { // kanat ucu: ortada saçağa kadar çıkan koyu ayak ve boydan boya cam, dış yanda beyaz kapı
      const o = F.L / 2, dis = i ? 1 : -1, [a, b] = i ? [23.7, 27.4] : [-27.4, -23.7]; yuzler(dunya(W, [a, 14.5, b, 15])).forEach((K, j) => { if (j !== 2) parca(B, K, 0, K.L, z0 - 1.3, y(HS), MOR, 0); if (!j) cam(K, 1.05, 2.65, 0.35, 14.6, 0.03); });
      const s = o + dis * 3.75; camKapi(B, F, s - 0.6, s + 0.6, y0, y0 + 2.1, { cerceve: BEYAZ, kanat: 1.2 }); parca(B, F, s - 0.52, s + 0.52, y0 + 0.05, y0 + 1.95, BEYAZ, 0.075); basamak(B, F, s, 0.9, 1, y0); if (!B.mobil) parca(B, F, o - dis * 3.6 - 0.2, o - dis * 3.6 + 0.2, y(3.7), y(4), '#4b4543', 0.04); } });
  // giriş katı: iki beyaz çift kanatlı kapı, beş geniş pencere
  { const F = L[6]; for (const u of [-7.6, -5, 0, 5, 7.6]) { const s = u + 9.1, w = Math.abs(u) === 7.6 ? 1.05 : 1.1; camKapi(B, F, s - w, s + w, y(2.85), y(4.63), { cerceve: BEYAZ, kanat: 0.72 }); if (!B.mobil) parca(B, F, s - w - 0.05, s + w + 0.05, y(2.77), y(2.85), BEYAZ, 0.09); }
    for (const [a, b] of [[-3.6, -1.43], [1.4, 3.6]]) { camKapi(B, F, a + 9.1, b + 9.1, y0, y(4.63), { cerceve: '#f4f2ee', kanat: 0.55 }); const m = (a + b) / 2 + 9.1; for (const s of [-1, 1]) parca(B, F, m + s * 0.55 - 0.47, m + s * 0.55 + 0.47, y0 + 0.04, y0 + 1.05, '#f4f2ee', 0.08); parca(B, F, a + 9.1, b + 9.1, y(4.0), y(4.08), '#f4f2ee', 0.08); } }
  // asma ön blok: dar pencereler, ortada geriye çekilmiş açık renk niş
  const F = yuz(W(-9.1, 1), W(9.1, 1)), s = (u) => u + 9.1, [n0, n1] = [-3.66, 3.7], [a0, a1] = [4.76, 8.62], [h0, h1] = [6.45, 8.15];
  parca(B, F, 0, s(n0), y(a0), y(a1), MOR, 0); parca(B, F, s(n1), F.L, y(a0), y(a1), MOR, 0); parca(B, F, s(n0), s(n1), y(a0), y(h0), MOR, 0); parca(B, F, s(n0), s(n1), y(h1), y(a1), MOR, 0);
  cokgen(B, [q(-9.1, 0, y(a0)), q(9.1, 0, y(a0)), q(9.1, 1, y(a0)), q(-9.1, 1, y(a0))], TAVAN, ALT); cokgen(B, [q(n0, 0, y(h0)), q(n1, 0, y(h0)), q(n1, 1, y(h0)), q(n0, 1, y(h0))], '#cbb39c', UST);
  parca(B, yuz(W(n0, 1), W(n0, 0)), 0, 1, y(h0), y(h1), KREM, 0); parca(B, yuz(W(n1, 0), W(n1, 1)), 0, 1, y(h0), y(h1), KREM, 0);
  for (const u of [-8.71, -7.95, -7.18, -6.12, -5.35, -4.6, 4.52, 5.28, 6.03, 7.08, 7.86, 8.6]) tekPencere(B, F, s(u), y(6.41), 0.5, 1.65, { stil: 1, cerceve: BEYAZ, sove: MOR });
  for (const u of [-3.17, -2.46, -1.73, 1.78, 2.51, 3.25]) tekPencere(B, L[6], s(u), y(6.5), 0.42, 1.55, { stil: 1, cerceve: BEYAZ, sove: KREM }); camKapi(B, L[6], s(-0.85), s(0.85), y(6.5), y(8.05), { cerceve: BEYAZ, kanat: 0.57 }); for (const u of [-1.2, 1.2]) B.kutu(...W(u, 0.8), 0.15, 0.15, y(h0), y(h1), KREM, { U: W.U, ust: false });
  // bloğun üstündeki eğik kırmızı sac saçak
  { const k = 9.45, N = [q(-k, 2.1, y(8.68)), q(k, 2.1, y(8.68)), q(k, 0, y(9.68)), q(-k, 0, y(9.68))]; cokgen(B, N, DAM, UST, TIP.SAC); parca(B, yuz(W(-k, 2.1), W(k, 2.1)), 0, 2 * k, y(8.54), y(8.68), SACAK, 0, TIP.METAL); cokgen(B, [q(-k, 0.9, y(8.54)), q(k, 0.9, y(8.54)), q(k, 2.1, y(8.54)), q(-k, 2.1, y(8.54))], TAVAN, ALT, TIP.PVC);
    for (const [u, yon] of [[-k, -1], [k, 1]]) cokgen(B, [q(u, 1, y(8.54)), q(u, 2.1, y(8.54)), q(u, 2.1, y(8.68)), q(u, 1, y(9.2))], SACAK, [W.U[0] * yon, 0, W.U[1] * yon], TIP.METAL); }
  if (!B.mobil) parca(B, L[6], 0, 18.2, y(11.98), y(12.04), '#cdb299', 0.012); // iki kat arasındaki ince derz
  // çatılar: kanatlar ve orta bölüm iç içe kırma, kuleler ayrı ve daha yüksek
  for (const [a, b] of [[-33.6, -17.5], [17.5, 33.6]]) kirma(B, W, [a, -18.7, b, 14.5], y(HS), 0.95, 3.05, DAM, SACAK, TAVAN); kirma(B, W, [-32, -17.2, 32, 0], y(HS + 0.015), 0.85, 3.22, DAM, SACAK, TAVAN);
  for (const [a, b] of [[-14.9, -9.1], [9.1, 14.9]]) { yuzler(dunya(W, [a, -10.2, b, 1])).forEach((K) => parca(B, K, 0, K.L, y(HS - 0.4), y(HT), MOR, 0)); kirma(B, W, [a, -10.2, b, 1], y(HT), 0.95, 1.3, DAM, SACAK, TAVAN); } B.kutu(...W(0, -8.6), 1.6, 0.8, y(HS + 2.9), y(HS + 3.95), DAM, { U: W.U });
  // sahanlık, geniş taş merdiven
  const yer = Math.min(B.Y(...W(MER[0], 5)), B.Y(...W(MER[1], 5))), ust = y0 - 0.05, duz = (a, b, c, d, r) => { cokgen(B, [q(a, b, ust), q(c, b, ust), q(c, d, ust), q(a, d, ust)], r, UST, TIP.MERMER); yuruAlan(B, W, [a, b - 0.02, c, d + 0.02], ust); };
  duz(-9.1, 0, 9.1, 1.1, '#8f8c87'); duz(MER[0], 1.1, MER[1], MER[2], '#8f8c87'); const m = merdiven(B, W, { u0: MER[0], u1: MER[1], v0: MER[2], ust, alt: yer, bas: 0.3, renk: ['#a39e96', '#9a958d'], alin: '#98928a' });
  for (const u of [MER[0], MER[1]]) prizma(B, W, [[1, yer - 0.6], [m.uc + 0.02, yer - 0.6], [m.uc + 0.02, yer + 0.1], [MER[2], ust], [1, ust]], u - (u < 0 ? 0.02 : 0), u + (u < 0 ? 0 : 0.02), '#98908a', { tip: TIP.TAS });
  korkuluk(B, [q(MER[1] - 0.1, 1.05, ust), q(MER[1] - 0.1, MER[2], ust), q(MER[1] - 0.1, m.uc, yer + 0.05)], { h: 0.95 });
  // rampa: üst kol sahanlıktan sola iner, dönüşten sonra alt kol merdivene doğru avluya iner; pembe zemin, taş yan yüz
  { const [uA, uB, uC, uE] = RAM.u, [v0, v1] = RAM.ust, [v2, v3] = RAM.alt, X = cerceve(W(0, 0), ACI + 90), dip = yer - 0.9, son = B.Y(...W(uE, 3.5)), ara = son + RAM.ara, K = { ust: PEMBE }, r = '#b0857e', Q = q; // X: +v ekseni boyunca u, −u yönünde v
    prizma(B, X, [[-uA, dip], [-uB, dip], [-uB, ara], [-uA, ust]], v0, v1, r, K); prizma(B, X, [[-uB, dip], [-uC, dip], [-uC, ara], [-uB, ara]], v0, v3, r, K); prizma(B, X, [[-uE, dip], [-uB, dip], [-uB, ara], [-uE, son + 0.03]], v2, v3, r, K); prizma(B, W, [[v1, dip], [v2, dip], [v2, son + 0.25], [v1, son + 0.25]], uB, uA, r);
    yuruAlan(B, W, [uC, v0, uA, v3], (u, v) => (u < uB ? ara : v <= v1 + 0.08 ? ara + ((ust - ara) * (u - uB)) / (uA - uB) : v >= v2 - 0.05 && u < uE ? ara + ((son + 0.03 - ara) * (u - uB)) / (uE - uB) : null));
    const R = { renk: '#6d6f72', bar: [0.35, 0.65, 0.95] }; korkuluk(B, [Q(uA, v1 - 0.05, ust), Q(uB, v1 - 0.05, ara)], R); korkuluk(B, [Q(uB, v0 + 0.05, ara), Q(uC + 0.05, v0 + 0.05, ara), Q(uC + 0.05, v3 - 0.05, ara), Q(uB, v3 - 0.05, ara), Q(uE, v3 - 0.05, son)], R); korkuluk(B, [Q(uB, v2 + 0.05, ara), Q(uE, v2 + 0.05, son)], R); korkuluk(B, [Q(-9.05, 1.05, ust), Q(uA - 0.05, 1.05, ust)], R); }
  { const p = W(-9.9, 5.9); bayrak(B, p, 6.5, 0.9, 2.6); B.engel.push([...p, p[0] + 0.01, p[1], 0.72]); }
  B.lamba.push(q(0, 1.4, y(4.5))); if (!B.mobil) { B.kutu(...W(0, 0.5), 1.1, 0.12, y(4.7), y(4.75), '#f4f2ea', { U: W.U, alt: true, gece: [SOGUK, 0.7] }); for (const u of [-3.9, 8.1]) B.kutu(...W(u, 1.18), 0.16, 0.14, y(5.05), y(5.3), '#33312f', { U: W.U, alt: true }); }
  ON = { F, y };
}
function avlu(B) {
  const D = { h: 1.7, dh: 0.5, duvar: '#b9b1a4', ust: '#c7c0b3', demir: '#5a605e', adim: 3.2, ince: false }; tel(B, [[-3366, 62.7], [-3277.5, 43.5], [-3264.5, 95]], D); tel(B, [KAPI[1], [-3301.6, 181.8]], D);
  for (const p of KAPI) { const g = B.Y(...p); B.kutu(...p, 0.28, 0.28, g - 0.4, g + 2.1, MOR, { U: W.U, ustRenk: '#c7c0b3' }); B.engel.push([...p, p[0] + 0.01, p[1], 0.32]); } kanat(B, [-3286.3, 177.6], [-3287.6, 173.2]); kanat(B, [-3297.7, 180.3], [-3299.3, 176.2]); rampa(B, E, [-2.8, 2.8, 0.2, -3, -9]);
  // basket sahası: kırmızı zemin, ortası mavi, pota altları ve orta yuvarlak kırmızı
  const e = 0.05, k = '#b9574c', m = '#4e78b8', c = '#ece9e2', C = ([a, b], g, [renk, h]) => B.yama([S(a, g / 2), S(b, g / 2), S(b, -g / 2), S(a, -g / 2)], h + (B.mobil ? 0.03 : 0), renk, { adim: 3 }); C([-15.4, 15.4], 17, [k, e]); C([-13, 13], 14, [m, e + 0.02]);
  for (const t of [-1, 1]) { C(t < 0 ? [-13, -7.8] : [7.8, 13], 4.8, [k, e + 0.04]); const p = S(t * 13.6, 0), g = B.Y(...p), b = S(t * 12.5, 0), a = [p[0], g + 3.1, p[1]]; B.boru([p[0], g - 0.3, p[1]], a, 0.07, '#4d5558', { m: B.mobil ? 4 : 8 }); B.boru(a, [b[0], g + 3.3, b[1]], 0.05, '#4d5558', { m: B.mobil ? 4 : 6 }); B.kutu(...b, 0.03, 0.9, g + 2.9, g + 3.95, '#eceae4', { U: S.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.12]); if (!B.mobil) { const h = S(t * 12.2, 0), H = Array.from({ length: 9 }, (_, i) => [h[0] + 0.23 * Math.cos((i * Math.PI) / 4), g + 3.05, h[1] + 0.23 * Math.sin((i * Math.PI) / 4)]); for (let i = 1; i < 9; i++) B.boru(H[i - 1], H[i], 0.015, '#c8552d', { m: 4 }); } }
  daire(B, S(0, 0), 1.8, k, { e: e + 0.04, n: 20 }); if (!B.mobil) { for (const [a, b] of [[[-13, -7], [13, -7]], [[-13, 7], [13, 7]], [[-13, -7], [-13, 7]], [[13, -7], [13, 7]], [[0, -7], [0, 7]]]) serit(B, [S(...a), S(...b)], 0.07, c, e + 0.06); daire(B, S(0, 0), 1.86, c, { ic: 1.78, e: e + 0.06, n: 28 }); }
}
const levhalar = ({ F, y }) => [{ F, s: [6.05, 12.23], y: [y(4.8), y(6.05)], o: 0.12, px: [1024, 207], ciz: (g, w, h) => { dolgu(g, '#f0dc3c', 0, 0, w, h); for (const r of [0, h - 5]) dolgu(g, '#cdb82a', 0, r, w, 5); g.strokeStyle = '#fbf6dc'; g.lineWidth = 7; g.beginPath(); g.arc(86, h / 2, 62, 0, 7); g.stroke(); const s = '#20201e'; yazi(g, 'AĞRI / MERKEZ', 176, 34, 32, s, { en: 260, hiza: 'left' }); yazi(g, 'EROL PARLAK', 176, 90, 62, s, { en: 420, hiza: 'left' }); yazi(g, 'GÜZEL SANATLAR LİSESİ', 176, 158, 66, s, { en: 820, hiza: 'left' }); } }];
export const guzelsanatKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_guzelsanat', [['yapi', O, yapi], ['avlu', [-3325, 135], avlu]], zemin, mobil); return levhaKur(R, 'merkez_guzelsanat', O, zemin, levhalar(ON), { mobil, boy: 256 }); };
export const GUZELSANAT_OLCU = { TABAN, YURU: [[[-3303.5, 160.3], W(8, 40), W(2.5, 8), W(2.5, 4), W(2.5, 0.6)], [W(-7.6, 3.5), W(-10, 3.5), W(-16.5, 3.5), W(-16.5, 1.85), W(-9, 1.85), W(-5, 1.5), W(-5, 0.6)]] };
