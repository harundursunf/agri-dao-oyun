// Hayrettin Atmaca Kız Anadolu İmam Hatip Lisesi (Ağrı Merkez, Erzurum yolu): karşılıklı iki uzun kanat, arada alçak giriş yapısı, taş merdivenli teras, arkada beyaz çatılı salon, avlu ve çevre yolu (kodla çizim).
//   ATMACA_YER | atmacaVeri(sehir): dunyaKur'dan önce | atmacaBos(x, z) | atmacaKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: ön yüz, renkler ve cephedeki yazı okulun sitesindeki fotoğraftan (hayrettinatmacakizaihl.meb.k12.tr, 2019-07); yer, taban, çatı, avlu, çevre yolu, tel uydudan (±1 m). Bakanlığın verdiği nokta 100 m batıda, boş tarlada;
//   bina fotoğraftaki iki kanat, alçak orta yapı ve açık yeşil çatıdan tanındı. TAHMİN: kanatların dış ve arka cepheleri, salonun duvarları ve görevi, telin biçimi.
import { bolumKur, cerceve, dunya, icinde, yuz, duvarlar, kirma, besik, izgara, camKapi, parca, cokgen, tekPencere, serit, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, kemer, kemerDolu, kemerSerit, disliKose, boyda, tel, kanat, rampa, merkezMi, yuvarla, yolEkle, seritCokgen } from './okul-ortak.js';

const O = [-4093.5, -609.9], W = cerceve(O, 208), G = cerceve([-4157, -688], 115.9), UST = [0, 1, 0]; // W: u batı-kuzeybatıya, v kuzey-kuzeydoğuya (avluya, yola); G: araç kapısı, +v dışarıya
const PEMBE = '#e2cbbf', KIREMIT = '#a4573c', KOYU = '#96482d', TAS = '#97796c', DAM = '#b3c39a', SACAK = '#a5ad98', BEYAZ = '#f3efe9', KAPAK = '#8f8b86';
const KOT = 1.6, KH = 3.4, H = 4 * KH, ORTA = [-15.5, -6.5, 15.5, 11.4], TV = 23.5, MU = 5.4; // KOT: zemin katın avludan yüksekliği; TV: terasın önü; MU: merdivenin yarı eni
const ANA = { bati: [15.5, -33.5, 32.7, 27.5], dogu: [-32.7, -33.5, -15.5, 27.5] }, UC = { bati: [17, 27.2, 31.2, 31], dogu: [-31.2, 27.2, -17, 31] }, SALON = [-15.5, -33, 15.5, -6.5];
const TABAN = { ...Object.fromEntries(['bati', 'dogu'].flatMap((k) => [[k, dunya(W, ANA[k])], [k + 'uc', dunya(W, UC[k])]])), orta: dunya(W, ORTA), salon: dunya(W, SALON), teras1: dunya(W, [-15.5, 11.4, -MU, TV]), teras2: dunya(W, [MU, 11.4, 15.5, TV]), teras3: dunya(W, [-MU, 11.4, MU, TV - 3]) };
const KAMPUS = [[-4157, -698], [-4011, -623], [-4050, -536.5], [-4075, -504], [-4110, -522], [-4184, -558]]; // güneydoğu teli Ağrı Dağı Anadolu Lisesi ile ortaktır, merkez-agridagi.js çizer
const AVLU = [[-4157.5, -691], [-4140, -684], [-4120, -672.5], [-4105, -671.5], [-4073, -656], [-4012, -623.5], [-4021.5, -608], [-4040, -617], [-4056, -624.5], [-4076, -633], [-4100, -645], [-4117, -662], [-4124, -663], [-4129, -665.5], [-4145, -677], [-4159.5, -685]];
const CEVRE = [[-4124, -665], [-4135, -646], [-4154.5, -600], [-4152, -594], [-4115, -575], [-4078, -556], [-4070, -558.5], [-4060, -575], [-4042, -615]];
const YOL = [[-4167.4, -691], [-4157, -688], G(0, -16)], RAMPA = [-2.5, 2.5, -15.8, -18.5, -23];
export const ATMACA_YER = [{ x: -4090, z: -625, r: 85 }];
export const atmacaBos = (x, z) => x > -4190 && x < -4005 && z > -700 && z < -500 && icinde(x, z, KAMPUS);
export function atmacaVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezAtmaca) return 0; const n = yerAc(sehir, 'atmaca', TABAN); duvarAyikla(sehir, atmacaBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }, { p: yuvarla(seritCokgen(CEVRE, 4.6)), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 5); sehir.merkezAtmaca = true; return n;
}

let ON = null; // yazının yeri: çizimden sonra levhaKur okur
function kanatYap(B, ad, z0) {
  const y0 = z0 + KOT, y = (k, h = 0) => y0 + k * KH + h, L = duvarlar(B, dunya(W, ANA[ad]), y0, H, PEMBE, { borusuz: true }), U = duvarlar(B, dunya(W, UC[ad]), y0, H, KIREMIT, { borusuz: true }), bati = ad === 'bati', ic = bati ? 3 : 1, dis = bati ? 1 : 3, icU = bati ? 15.5 : -15.5, pen = { stil: 0, sove: BEYAZ };
  for (const [K, r] of [[L, KOYU], [U, KOYU]]) for (const F of K) parca(B, F, 0, F.L, z0 - 0.9, y0 + 0.52, r, 0.04); parca(B, L[0], 0, L[0].L, y0 + 0.5, y0 + H, KIREMIT, 0.02);
  izgara(B, L[dis], { kat: 4, kh: KH, n: 20, P: 3.05, pay: 0, w: 1.3, h: 1.75, alt: 0.8, ...pen }); izgara(B, L[2], { kat: 4, kh: KH, n: 4, P: L[2].L / 4, pay: 0, w: 1.3, h: 1.75, alt: 0.8, ...pen });
  // avluya bakan iç yüz: önde dörtlü pencere; batıda ikinci dörtlü her katta, doğuda yalnız zemin katta, üstünde küçük pencereler. Orta yapının ve salonun arkasında kalan yer penceresizdir
  const F = L[ic], s = (v) => boyda(F, W(icU, v)); for (let k = 0; k < 4; k++) { for (const v of [25.4, 23.5, 21.6, 19.7]) tekPencere(B, F, s(v), y(k, 0.8), 1.15, 1.75, pen); if (bati || !k) for (const v of [17, 15.4, 13.8, 12.6].slice(0, k || bati ? 4 : 3)) tekPencere(B, F, s(v), y(k, 0.8), 1, 1.75, pen); else tekPencere(B, F, s(13.4), y(k, 1.2), 0.75, 0.95, pen); if (k > 1) for (const v of [6, -12, -18, -24]) tekPencere(B, F, s(v), y(k, 1.1), v > 0 ? 0.75 : 1.15, v > 0 ? 0.95 : 1.4, pen); }
  disliKose(B, F, s(27.5), bati ? -1 : 1, y0, y0 + H - 0.1, KOYU, { en: 0.3, adim: 0.6 });
  // uç bölüm: içe bakan yüzde katta iki pencere; ön yüzde iki sivri kemerli taş pano, ortada iki pencere sütunu
  { const I = U[ic]; for (let k = 0; k < 4; k++) for (const v of [28.6, 30]) tekPencere(B, I, boyda(I, W(bati ? 17 : -17, v)), y(k, 0.8), 0.9, 1.75, { stil: 0, sove: KOYU, cerceve: '#6a4a3c' }); for (const [K, q, d] of [[I, bati ? I.L : 0, bati ? -1 : 1], [U[dis], bati ? 0 : U[dis].L, bati ? 1 : -1]]) disliKose(B, K, q, d, y0, y0 + H - 0.1, KOYU, { en: 0.26, adim: 0.6 }); }
  { const N = U[0], w = N.L, C = PEMBE, t = y0 + H; parca(B, N, 0, w, y0, t - 2.9, C, 0.02); for (const a of [0.75, w - 4.75]) { const K = kemer(a, a + 4, y0 + 0.52, t - 4.6, 3.7, { sivri: true, n: B.mobil ? 3 : 7 }), D = kemer(a - 0.75, a + 4.75, y0 + 0.52, t - 4.6, 4.45, { sivri: true, n: B.mobil ? 3 : 7 }); kemerDolu(B, N, D, C, 0.03); kemerDolu(B, N, K, TAS, 0.05, TIP.TAS); if (!B.mobil) kemerSerit(B, N, K, 0.16, KIREMIT, 0.075); }
    parca(B, N, w / 2 - 2.05, w / 2 + 2.05, t - 2.9, t, C, 0.035); for (let k = 0; k < 4; k++) for (const d of [-1, 1]) tekPencere(B, N, w / 2 + d, y(k, 0.8), 1.25, 1.75, { stil: 0, sove: KIREMIT, cerceve: '#d9d2c8', o: 0.06 }); for (const d of [-4.6, 4.6]) tekPencere(B, N, w / 2 + d, z0 + 0.35, 0.8, 0.6, { stil: 1, sove: KOYU, o: 0.055 }); }
  const [a, b, c, d] = ANA[ad]; kirma(B, W, [a, b, c, d], y0 + H, 1.05, 3.5, DAM, SACAK); kirma(B, W, [a + 1.5, 8, c - 1.5, UC[ad][3]], y0 + H + 0.015, 1.05, 2.95, DAM, SACAK);
  { const r = bati ? [15.5, 2.5, 23, 10] : [-23, 2.5, -15.5, 10], P = dunya(W, r), yy = [y0 + H - 0.3, y0 + H + 2.7]; P.forEach((p, i) => parca(B, yuz(p, P[(i + 1) % 4]), 0, 7.5, ...yy, PEMBE, 0)); kirma(B, W, r, yy[1], 0.7, 1.3, DAM, SACAK); tekPencere(B, yuz(P[0], P[1]), 3.75, y0 + H + 0.9, 0.8, 1, pen); } // çatıdaki merdiven kulesi
}
function yapi(B) {
  const z0 = B.Y(...W(0, 27)) + 0.04, y0 = z0 + KOT; for (const ad of ['bati', 'dogu']) kanatYap(B, ad, z0);
  // orta yapı: iki kat, ortasında desenli taş yüzey ve kemerli kapı, iki yanda kemerli pencereler ile kiremit rengi kuşaklar
  const h = 7.1, L = duvarlar(B, dunya(W, ORTA), y0, h, PEMBE, { borusuz: true }), F = L[0], o = F.L / 2; kirma(B, W, ORTA, y0 + h, 0.95, 2.5, DAM, SACAK); parca(B, F, 0, F.L, y0 - 0.1, y0 + 0.55, PEMBE, 0.03); parca(B, F, o - 7.1, o + 7.1, y0 - 0.1, y0 + h, TAS, 0.06, TIP.TAS);
  for (const s of [-1, 1]) { parca(B, F, o + s * 10.05 - 1.2, o + s * 10.05 + 1.2, y0 - 0.1, y0 + h, KIREMIT, 0.05); for (const d of [7.95, 12.1]) for (const a of [0.75, 4.35]) { const K = kemer(o + s * d - 0.72, o + s * d + 0.72, y0 + a, y0 + a + 1.35, 0.72, { n: B.mobil ? 3 : 6 }); if (!B.mobil) kemerSerit(B, F, K, 0.14, '#efe0d3', 0.08); tekPencere(B, F, o + s * d, y0 + a, 1.44, 2.07, { N: K, stil: 0, cerceve: '#4a4644', o: 0.07 }); } }
  { const K = kemer(o - 1.25, o + 1.25, y0, y0 + 3.55, 1.25, { n: B.mobil ? 4 : 8 }); kemerSerit(B, F, K, 0.3, '#ecd9cb', 0.13); kemerDolu(B, F, K, '#5b3524', 0.09); camKapi(B, F, o - 1.15, o + 1.15, y0, y0 + 2.6, { cerceve: '#7a4326', kanat: 0.58, o: 0.11 }); const T = kemer(o - 1.1, o + 1.1, y0 + 3.4, y0 + 3.55, 1.1, { n: B.mobil ? 4 : 8 }); tekPencere(B, F, o, y0 + 3.4, 2.2, 1.25, { N: T, stil: 1, cerceve: '#7a4326', o: 0.11 }); }
  // teras ve koyu taş merdiven: basamaklar teras duvarının içinde kalır
  const q = (u, v, y) => { const w = W(u, v); return [w[0], y, w[1]]; }, yer = B.Y(...W(0, TV + 1.5)), ust = y0 - 0.05, m = merdiven(B, W, { u0: -MU, u1: MU, v0: TV - 2.75, ust, alt: yer, bas: 0.3, renk: ['#43484a', '#3c4143'], alin: '#2f3436' }), v0 = TV - 2.75;
  for (const [a, b, c, d] of [[-15.5, 11.4, 15.5, v0], [-15.5, v0, -MU, TV], [MU, v0, 15.5, TV]]) { cokgen(B, [q(a, b, ust), q(c, b, ust), q(c, d, ust), q(a, d, ust)], '#9d9993', UST, TIP.MERMER); yuruAlan(B, W, [a, b - 0.02, c, d + 0.02], ust); }
  for (const s of [-1, 1]) { const [a, b] = s < 0 ? [-15.5, -MU] : [MU, 15.5], N = yuz(W(a, TV), W(b, TV)); parca(B, N, 0, N.L, yer - 0.8, ust + 0.32, KIREMIT, 0); parca(B, N, 0, N.L, ust + 0.32, ust + 0.4, KAPAK, 0.06, TIP.BETON); prizma(B, W, [[TV - 0.3, ust - 0.1], [TV, ust - 0.1], [TV, ust + 0.4], [TV - 0.3, ust + 0.4]], a, b, KIREMIT, { ust: KAPAK }); prizma(B, W, [[v0, yer - 0.5], [TV, yer - 0.5], [TV, ust + 0.4], [v0, ust + 0.4]], s < 0 ? -MU - 0.3 : MU, s < 0 ? -MU : MU + 0.3, KIREMIT, { ust: KAPAK }); B.engel.push([...W(a, TV - 0.15), ...W(b, TV - 0.15), 0.18], [...W(s * (MU + 0.15), v0), ...W(s * (MU + 0.15), TV), 0.17]); if (!B.mobil) korkuluk(B, [q(s * (MU + 0.15), v0, ust + 0.4), q(s * (MU + 0.15), TV - 0.2, ust + 0.4)], { h: 0.55, engel: false }); }
  if (m.uc > TV + 0.3) throw new Error('merdiven terastan taşıyor'); B.lamba.push(q(0, 12.6, y0 + 3.4));
  // arkadaki salon: beyaz sac beşik çatı, kanatların arasında; güney yüzünde pencere şeridi
  { const P = dunya(W, SALON), K = duvarlar(B, P, z0 + 0.4, 7.4, '#e3e2de', { borusuz: true }); besik(B, P, z0 + 7.8, 1.5, '#eef0f0', '#dfe2e2', { sacak: 0.05, duvar: '#e3e2de' }); izgara(B, K[2], { kat: 1, kh: 7, n: 9, P: K[2].L / 9, pay: 0, w: 2.6, h: 1.3, alt: 4.6, stil: 1, cerceve: '#cfd3d3', sove: '#d7d8d5' }); camKapi(B, K[2], K[2].L / 2 - 1.2, K[2].L / 2 + 1.2, z0 + 0.4, z0 + 2.9, { cerceve: '#8f9698' }); }
  ON = { F, o, y0 };
}
function avlu(B) {
  const D = { h: 1.7, dh: 0.4, duvar: '#b7ae9d', ust: '#c5bdad', demir: '#4c5451', adim: 3.4, ince: false }; tel(B, [[-4157, -698], [-4073.4, -657]], D); tel(B, [[-4067.4, -654.2], [-4011, -623], [-4050, -536.5]], D); tel(B, [[-4157, -698], G(-3.6, 0)], { ...D, h: 0, dh: 1.6, duvar: '#cdbb94', ust: '#d8c8a4' }); tel(B, [G(3.6, 0), [-4184, -558], [-4099, -516.5]], { ...D, h: 0, dh: 1.6, duvar: '#cdbb94', ust: '#d8c8a4' });
  for (const p of [G(-3.4, 0), G(3.4, 0), [-4073, -656.8], [-4067.8, -654.4]]) { const y = B.Y(...p); B.kutu(...p, 0.3, 0.3, y - 0.4, y + 2.1, KIREMIT, { U: G.U, ustRenk: KAPAK }); B.engel.push([...p, p[0] + 0.01, p[1], 0.33]); } kanat(B, G(-3.1, -0.3), G(-2.9, -3.3)); kanat(B, G(3.1, -0.3), G(2.9, -3.3)); rampa(B, G, RAMPA);
  serit(B, [W(0, TV + 0.4), W(0, 40)], 5.2, '#a5645a', 0.05); if (!B.mobil) for (const s of [-1, 1]) serit(B, [W(s * 4.6, TV + 0.4), W(s * 13, 38)], 1.5, '#a5645a', 0.045); // giriş önündeki kırmızı kilit taşı
}
const levhalar = ({ F, o, y0 }) => [{ F, s: [o - 5.4, o + 5.4], y: [y0 + 5, y0 + 6.75], o: 0.1, px: [1024, 166], ciz: (g, w, h) => { g.fillStyle = '#7d655b'; g.fillRect(0, 0, w, h); for (const [t, y, p, e] of [['HAYRETTİN ATMACA', 44, 72, 640], ['KIZ ANADOLU İMAM HATİP LİSESİ', 122, 72, 990]]) { yazi(g, t, w / 2 + 2, y + 3, p, '#3a2c27', { en: e }); yazi(g, t, w / 2, y, p, '#f4f2ee', { en: e }); } } }];
export const atmacaKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_atmaca', [['yapi', O, yapi], ['avlu', W(0, 34), avlu]], zemin, mobil); return levhaKur(R, 'merkez_atmaca', O, zemin, levhalar(ON), { mobil, boy: 256 }); };
export const ATMACA_OLCU = { TABAN, YURU: [[G(0, 8), G(0, -22), W(6, 38), W(0, 30), W(0, 12)], [W(3, 22), W(3, 19), W(12, 19), W(12, 13)]] };
