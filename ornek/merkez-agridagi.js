// Ağrı Dağı Anadolu Lisesi (Ağrı Merkez, Erzurum Bulvarı): dört katlı okul, girişteki sütunlu saçak, taş merdiven, engelli rampası, avlu ve giriş yolu (kodla çizim).
//   AGRIDAGI_YER | agridagiVeri(sehir): dunyaKur'dan önce | agridagiBos(x, z) | agridagiKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: ön cephe, renkler, tabela okulun sitesindeki cephe fotoğrafından (agridagianadolu.meb.k12.tr, 2020-12); yer, taban, avlu, tel, giriş yolu uydudan (±1 m). Bakanlığın verdiği nokta 190 m doğuda, lojmanların üstünde;
//   bina çatı renginden, planından ve önündeki çimden tanındı (açık harita kaydı da burada). Gövde Tutak Anadolu Lisesi ile aynı tip proje (okul-ortak.js mebGovde).
// TAHMİN: yan ve arka cepheler, telin boyu ve biçimi, kulübenin görünüşü, sahanın çizgileri. Avlunun batısındaki ikinci yapının ne olduğu bilinmiyor: oyunun kendi binası olarak kalır.
import { bolumKur, cerceve, icinde, yuz, camKapi, parca, cokgen, tekPencere, serit, bayrak, TIP, SOGUK, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { mebGovde, MEB_CIZGI, MEB_H, merdiven, prizma, yuruAlan, korkuluk, tel, kanat, kulube, rampa, merkezMi, yuvarla, yolEkle, yay, ladin, disliKose, disKose } from './okul-ortak.js';

const O = [-4020.4, -452], W = cerceve(O, 112.5), G = cerceve([-4045, -531.5], 202.4), UST = [0, 1, 0]; // W: u güneybatıya, v kuzeybatıya (avluya); G: kapı çerçevesi, +v dışarıya
const BOZ = '#a99e99', KREM = '#ded7c8', TAS = '#8f8c84', SACAK = '#5e3440', DAM = '#83404a', SUTUN = '#aa9890', BEYAZ = '#f0eee8';
const YERK = 1.1, KAT0 = 3, TERAS = [-6.4, 3.2, 11.6, 7.2], MER = [-2.8, 4.2], ON = -12.6; // YERK: avlunun gövde kotuna göre yüksekliği; ON: orta bölümün başı
const TABAN = { ana: MEB_CIZGI.map((q) => W(q[0], q[1])), teras: [[TERAS[0], 3.2], [TERAS[2], 3.2], [TERAS[2], TERAS[3]], [TERAS[0], TERAS[3]]].map((q) => W(...q)) };
const KAMPUS = [[-4051, -534], [-4040, -529], [-3973, -495], [-4010.5, -396], [-4070, -421.5], [-4142, -452], [-4157, -489], [-4152, -545], [-4075, -503.5]]; // tel çizgisi
const AVLU = [[-4050.5, -533.5], [-4040.5, -529.2], [-4049, -498.5], [-4021, -486.5], [-4050, -428], [-4059, -432.5], [-4084, -444.5], [-4104.5, -450.5], [-4085.5, -497.5], [-4090, -505], [-4086, -510], [-4073, -502.5]];
const CIM = [[[-4068, -489], [-4056.5, -484], [-4063, -467], [-4075, -472]], [[-4078, -466.5], [-4064, -460], [-4072, -443.5], [-4085.5, -449.5]]];
const ALAN = [[-4041, -529], [-4000, -508.5], [-3989, -503], [-3989, -497], [-4021, -486.5], [-4048, -499]]; // kapı ile yapı arasındaki çimenlik (buradaki iki küçük kutu kalkar, kulübe yeniden çizilir)
const YOL = [[-3873.9, -462], [-3891, -461], [-3950, -490], [-4000, -514.5], ...yay([-4000, -514.5], [-4043.4, -535.6], [-4048.5, -523], 5.5), [-4049, -521.6]], RAMPA = [-2.5, 2.5, -10.4, -13.3, -17.8];
const AGAC = [[-4067, -486, 2, 3.4], [-4061, -481, 2, 3], [-4067, -474.5, 2, 3.6], [-4077, -463, 2, 3.2], [-4070, -459, 2, 3.4], [-4075, -449, 2, 3], [-4080.5, -458, 2, 3.3], [-4040, -513, 2, 3], [-4036, -505, 2, 3.4], [-4030, -500, 2, 3]], LADIN = [[-4062.6, -472, 1.9], [-4071.5, -480, 1.6], [-4081, -451.5, 2.1], [-4070.5, -452, 1.5], [-4043, -502, 1.8]];
const ARAC = [[-4035.5, -462.5, 0], [-4038.3, -459.4, 0]].map(([x, z]) => [x, z, Math.PI / 2 - (112.5 * Math.PI) / 180]);
export const AGRIDAGI_YER = [{ x: -4035, z: -470, r: 75 }];
export const agridagiBos = (x, z) => x > -4110 && x < -3970 && z > -537 && z < -394 && (icinde(x, z, AVLU) || (icinde(x, z, KAMPUS) && x > -4062));
export function agridagiVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezAgridagi) return 0; const n = yerAc(sehir, 'agridagi', TABAN, { temiz: [CIM[0], CIM[1], ALAN] }); duvarAyikla(sehir, agridagiBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(AVLU), t: 'otopark' }, ...CIM.map((p) => ({ p: yuvarla(p), t: 'bahce' }))); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC); (sehir.otoparkArac ??= []).push(...ARAC);
  yolEkle(sehir, YOL, 5); sehir.merkezAgridagi = true; return n;
}

let YUZ = null; // levhanın yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const y0 = B.Y(...W(0, 7)) + 0.05 - YERK, y = (h) => y0 + h, sut = (e) => (e + 0.5) * 2.4 + 0.3; // sut: ön orta cephenin e. pencere sütunu
  const giris = (F) => { for (const s of [1.5, 3.9]) tekPencere(B, F, s, y(1.45), 1.5, 0.55, { stil: 1, sove: '#cfc4b0' }); for (const e of [4.75, 6.7]) camKapi(B, F, sut(e) - 1, sut(e) + 1, y(KAT0), y(KAT0 + 2.4), { cerceve: '#4b4744', kanat: 0.95 }); for (const e of [2.8, 3.75, 5.75, 7.75, 8.8]) tekPencere(B, F, sut(e), y(KAT0 + 0.75), 1.3, 1.45, { stil: 1, sove: KREM }); };
  const { L } = mebGovde(B, { W, P: TABAN.ana, y0, giris, on: [TERAS[0] - ON, TERAS[2] - ON + 0.5], tasUst: 1.35, tasTip: TIP.TAS, bodY: 1.5, kanat: 1.75, renk: { duvar: KREM, tas: TAS, sacak: SACAK, dam: DAM, kat: KREM, silme: BEYAZ, cikma: '#eeede8' }, bant: [[6.36, 12.72, BOZ]], silme: [], sove: (h) => (h > 6 && h < 12.2 ? BOZ : KREM) });
  // köşelerdeki dişli beyaz taş şeritler: yalnız dışa dönük köşeler
  L.forEach((F, i) => { if (F.L < 1) return; const alt = Math.max(y(1.2), B.Y(F.a[0], F.a[1]) + 1.35); if (disKose(L[(i + L.length - 1) % L.length], F)) disliKose(B, F, 0, 1, alt, y(MEB_H - 0.1), BEYAZ); if (disKose(F, L[(i + 1) % L.length])) disliKose(B, F, F.L, -1, alt, y(MEB_H - 0.1), BEYAZ); });
  // teras: moloz taş yüzlü, taş döşemeli; ortada geniş taş merdiven, solda iki kollu engelli rampası
  const kot = B.Y(...W(1, TERAS[3] + 3)), ust = y(KAT0), [t0, , t1, tv] = TERAS, q = (u, v, h) => { const w = W(u, v); return [w[0], h, w[1]]; }, on = yuz(W(t0, tv), W(t1, tv)), duz = (u0, v0, u1, v1, h, r) => cokgen(B, [q(u0, v0, h), q(u1, v0, h), q(u1, v1, h), q(u0, v1, h)], r, UST, TIP.MERMER);
  duz(t0, 3.2, t1, tv, ust, '#9a968c'); yuruAlan(B, W, [t0, 3.2, t1, tv + 0.02], ust); for (const [a, b] of [[t0, MER[0] - 0.35], [MER[1] + 0.35, t1]]) { parca(B, on, a - t0, b - t0, kot - 0.8, ust - 0.14, TAS, 0, TIP.TAS); parca(B, on, a - t0, b - t0, ust - 0.14, ust + 0.02, '#c9c4b8', 0.04); }
  { const F = yuz(W(t0, 3.2), W(t0, tv)); parca(B, F, 0, F.L, kot - 0.8, ust - 0.14, TAS, 0, TIP.TAS); parca(B, F, 0, F.L, ust - 0.14, ust + 0.02, '#c9c4b8', 0.04); }
  const { uc } = merdiven(B, W, { u0: MER[0], u1: MER[1], v0: tv, ust, alt: kot, bas: 0.32, renk: ['#a7a094', '#9f988c'], alin: '#7d776d' });
  for (const [a, b] of [[MER[0] - 0.35, MER[0]], [MER[1], MER[1] + 0.35]]) { prizma(B, W, [[tv, kot - 0.5], [uc + 0.5, kot - 0.5], [uc + 0.5, kot + 0.35], [tv, ust + 0.25]], a, b, TAS, { tip: TIP.TAS, ust: '#c9c4b8' }); korkuluk(B, [q((a + b) / 2, tv, ust + 0.25), q((a + b) / 2, uc + 0.4, kot + 0.35)], { h: 0.8 }); B.engel.push([...W((a + b) / 2, tv), ...W((a + b) / 2, uc + 0.5), 0.17]); }
  // rampa: üst kol terastan sola iner, sahanlıkta döner, alt kol merdivene doğru avluya iner
  { const X = cerceve(W(0, tv), 112.5 + 90), ara = (ust + kot) / 2, uA = MER[0] - 0.4, uB = -9, uC = -10.4, uE = uA - 1.8, v1 = 1.35, v2 = 2.7; // X: +v, −u yönü; u' = v − tv
    prizma(B, X, [[-uA, kot - 0.5], [-uB, kot - 0.5], [-uB, ara], [-uA, ust]], 0.01, v1, TAS, { tip: TIP.TAS, ust: '#a9a499' }); prizma(B, X, [[-uB, kot - 0.5], [-uC, kot - 0.5], [-uC, ara], [-uB, ara]], 0.01, v2, TAS, { tip: TIP.TAS, ust: '#a9a499' }); prizma(B, X, [[-uE, kot - 0.5], [-uB, kot - 0.5], [-uB, ara], [-uE, kot + 0.02]], v1, v2, TAS, { tip: TIP.TAS, ust: '#a9a499' });
    yuruAlan(B, W, [uC, tv, uA, tv + v2], (u, v) => (u < uB ? ara : v > tv + v1 && u > uE ? null : v < tv + v1 ? ara + ((ust - ara) * (u - uB)) / (uA - uB) : ara + ((kot - ara) * (u - uB)) / (uE - uB)));
    const Q = (u, v, h) => q(u, tv + v, h); korkuluk(B, [Q(uA, v1, ust), Q(uB, v1, ara)]); korkuluk(B, [Q(uB, 0.06, ara), Q(uC, 0.06, ara), Q(uC, v2 - 0.06, ara), Q(uB, v2 - 0.06, ara), Q(uE, v2 - 0.06, kot)]); korkuluk(B, [Q(t0, -0.06, ust), Q(uA - 1.9, -0.06, ust)]); }
  korkuluk(B, [q(MER[1] + 0.4, tv - 0.08, ust), q(t1, tv - 0.08, ust)], { adim: 1.1 }); korkuluk(B, [q(t0 + 0.08, 3.3, ust), q(t0 + 0.08, tv, ust)]);
  // saçak: sekiz yuvarlak sütun, düz tabla, önünde basık üçgen alınlık
  { const s0 = -6.4, s1 = 11.4, v = 7.35, a = y(5.72), F = yuz(W(s0, v), W(s1, v)), m = W((s0 + s1) / 2, (3.2 + v) / 2); B.kutu(...m, (s1 - s0) / 2, (v - 3.2) / 2, a, a + 0.22, '#d8d0c2', { U: W.U, alt: true, ustRenk: '#8a7f78' });
    const o = F.L / 2, H = 1.42; cokgen(B, [F.P(0, a + 0.02, 0.03), F.P(F.L, a + 0.02, 0.03), F.P(F.L, a + 0.3, 0.03), F.P(o, a + H, 0.03), F.P(0, a + 0.3, 0.03)], KREM, F.n); for (const [p, r] of [[[0, 0.3], [o, H]], [[o, H], [F.L, 0.3]]]) { cokgen(B, [F.P(p[0], a + p[1], 0.1), F.P(r[0], a + r[1], 0.1), F.P(r[0], a + r[1] + 0.14, 0.1), F.P(p[0], a + p[1] + 0.14, 0.1)], SACAK, F.n, TIP.METAL); cokgen(B, [F.P(p[0], a + p[1] + 0.14, 0.1), F.P(r[0], a + r[1] + 0.14, 0.1), F.P(r[0], a + r[1] + 0.14, -4), F.P(p[0], a + p[1] + 0.14, -4)], DAM, UST, TIP.SAC); }
    for (let i = 0; i < 8; i++) { const p = W(-5.75 + i * 2.27, 6.75); B.boru([p[0], ust, p[1]], [p[0], a, p[1]], 0.29, SUTUN, { m: B.mobil ? 6 : 14 }); if (!B.mobil) for (const [h0, h1, r] of [[ust, ust + 0.12, 0.35], [a - 0.12, a, 0.35]]) B.boru([p[0], h0, p[1]], [p[0], h1, p[1]], r, '#c7bcb2', { m: 14, uc: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
    B.lamba.push([m[0], a - 0.1, m[1]]); B.kutu(...m, 1.2, 0.12, a - 0.06, a - 0.01, '#f4f2ea', { U: W.U, alt: true, gece: [SOGUK, 0.7] }); YUZ = { F, a }; }
  { const p = W(-9.5, 12.8); bayrak(B, p, 7.5, 0.9, 2.2); B.engel.push([...p, p[0] + 0.01, p[1], 0.75]); }
}

function avlu(B) {
  const D = { h: 1.6, dh: 0.35, duvar: '#a9a49a', ust: '#b8b3a8', demir: '#5d6662', adim: 3.2, ince: false }; tel(B, [[-4041.4, -529.6], [-3973, -495], [-4010.5, -396], [-4070, -421.5], [-4110, -438.4]], D); tel(B, [[-4051, -534], [-4075, -503.5], [-4099, -516.5]], D);
  for (const p of [[-4040.8, -529.4], [-4051.2, -534.2]]) { const y = B.Y(...p); B.kutu(...p, 0.3, 0.3, y - 0.4, y + 2, KREM, { U: G.U, ustRenk: '#c9c4b8' }); B.engel.push([...p, p[0] + 0.01, p[1], 0.33]); } kanat(B, G(4.9, -0.4), G(2.9, -4.4)); kanat(B, G(-4.2, -0.4), G(-3.3, -4.6));
  kulube(B, cerceve([-4035.6, -523.6], 22.4), [-1.7, -1.5, 1.7, 1.5], { duvar: KREM, dam: DAM, sacak: SACAK, kapi: 3, pencere: [0, 2] }); rampa(B, G, RAMPA);
  for (const P of CIM) for (let i = 0; i < 4; i++) B.duvar(P[i], P[(i + 1) % 4], 0.16, 0.16, '#b9b5ab', { engel: false }); // çim adalarının bordürü
  for (const [x, z, h] of LADIN) ladin(B, [x, z], h);
  if (B.mobil) return; const c = '#d9d8d2', k = (u0, v0, u1, v1) => serit(B, [W(u0, v0), W(u1, v1)], 0.09, c, 0.05); k(-14, 15, 12, 15); k(-14, 29, 12, 29); k(-14, 15, -14, 29); k(12, 15, 12, 29); k(-1, 15, -1, 29); for (const [u, s] of [[-14, 1], [12, -1]]) { k(u, 19.5, u + 5.8 * s, 19.5); k(u, 24.5, u + 5.8 * s, 24.5); k(u + 5.8 * s, 19.5, u + 5.8 * s, 24.5); } // avludaki saha çizgileri
}
const levhalar = ({ F, a }) => [{ F, s: [4.6, 11.9], y: [a + 0.18, a + 1.02], o: 0.09, px: [1024, 118], ciz: (g, w, h) => { dolgu(g, '#f2d21f', 0, 0, w, h); dolgu(g, '#d9b90f', 0, 0, w, 4); dolgu(g, '#d9b90f', 0, h - 4, w, 4); yazi(g, 'AĞRI', w / 2, 24, 30, '#1d2f7a', { en: 300 }); yazi(g, 'AĞRI DAĞI ANADOLU LİSESİ', w / 2, 76, 72, '#1d2f7a', { en: w - 60 }); } }];
export const agridagiKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_agridagi', [['yapi', O, yapi], ['avlu', [-4040, -490], avlu]], zemin, mobil); return levhaKur(R, 'merkez_agridagi', O, zemin, levhalar(YUZ), { mobil, boy: 128 }); };
export const AGRIDAGI_OLCU = { TABAN, YURU: [[G(0, 6), G(0, -20)], [G(0, -20), W(2.2, 14), W(2.2, 7.6), W(2.2, 5)], [W(-4.1, 13), W(-4.1, 9.2), W(-9.7, 9.2), W(-9.7, 7.9), W(-4.5, 7.9), W(-4.5, 6.4)]] };
