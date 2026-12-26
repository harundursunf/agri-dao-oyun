// Şinasi Ünsal Kız Anadolu İmam Hatip Lisesi (Ağrı Merkez, 1057. Sokak): beyaz ve ahşap rengi kaplamalı dört katlı okul, koyu gri dikey ayaklar, siyah tabela kuşaklı giriş, merdiven kulesi, taş avlu, çam fidanları ve yeşil damlı kamelya (kodla çizim).
//   SINASI_YER | sinasiVeri(sehir): dunyaKur'dan önce | sinasiBos(x, z) | sinasiKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avluya bakan cephe, giriş, merdiven, engelli rampası, kule, kolun iç yüzü, renkler, kamelya okulun sitesindeki kamelya fotoğrafından (agrisinasiunsalkizaihl.meb.k12.tr, 2020-05; ölçüler fotoğrafın kamera açısı çözülerek); yer, taban, çatı, avlu, bahçe, tel uydudan (±1 m).
//   Bakanlığın noktası 110 m güneyde, boş arsada; bina planından, taş avludan, kamelyadan ve fotoğrafın arkasındaki kulelerden tanındı. Gövde 24 derslikli tip projenin değişik ölçülüsüdür (okul-ortak.js mebGovde'den ayrı).
// TAHMİN: kolun ön yüzü, yan ve arka cepheler (fotoğraf yok; renk kuşakları ve pencere düzeni sürdürüldü), sokak kapısının ve telin görünüşü, fidanların tek tek yeri.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, duvarlar, kirma, izgara, camKapi, parca, pano, cokgen, tekPencere, serit, daire, bayrak, TIP, SOGUK, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, tel, kanat, rampa, merkezMi, yuvarla, yolEkle, ladin } from './okul-ortak.js';

const O = [-3932.66, -410.47], ACI = 111, W = cerceve(O, ACI), R = cerceve(W(9.7, 0), ACI - 90), G = cerceve([-3891.6, -439.5], -68.5), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u güneye, v batıya (avluya); R: +v, W'nin +u'su (rampa); G: sokak kapısı, +v dışarıya
const BEYAZ = '#f3eee6', KAHVE = '#87604a', OLUKR = '#70503e', GRI = '#57534f', TAS = '#a0968a', DAM = '#ad615a', SACAK = '#8a5752', KARA = '#232527', CELIK = '#a7abac', BETON = '#a99f8c';
const H = 16, KH = 3.17, KAT0 = 3.1, YERK = 0.3; // YERK: avlunun gövde kotuna göre yüksekliği; KAT0: giriş terası
// dış çizgi (yerel u, v), önden başlayıp dolanır; üçüncü değer o noktadan başlayan kenarın pencere düzeni
const CIZGI = [[-30.2, 3, 'sol'], [-23, 3], [-23, 5.2, 'cikma'], [-18.4, 5.2, 'donus'], [-18.4, 1.9, 'dar'], [-13.2, 1.9], [-13.2, 3.2, 'orta'], [13.4, 3.2], [13.4, 1.4, 'kule'], [18.9, 1.4, 'ic'], [18.9, 12.6, 'kol'], [29.7, 12.6, 'uzun'], [29.7, -18.7, 'arkakol'], [16, -18.7], [16, -16.5, 'arka'], [-15, -16.5], [-15, -20.7, 'arkacikma'], [-23, -20.7], [-23, -19, 'arkasol'], [-30.2, -19, 'uzun']];
const TERAS = [-1.85, 3.2, 11, 7.2], MER = [1.2, 7.95], RA = [9.7, 11.3, 14.8]; // RA: rampanın başı, ilk kolun öbür kenarı, dönüş sahanlığının ucu
const TABAN = { ana: CIZGI.map((q) => W(q[0], q[1])), teras: dunya(W, TERAS), teras_rampa: dunya(W, [RA[0], 1.4, RA[2], 8.6]) };
const KAMPUS = [[-3972.6, -494.5], [-3885.5, -455], [-3924, -357.5], [-4009.8, -395.8]]; // batı teli Ağrı Dağı Anadolu Lisesi'nindir (merkez-agridagi.js çizer)
const AVLU = [[-3960, -470], [-3932.9, -464.3], [-3930, -457.9], [-3910, -450], [-3891.2, -443.2], [-3889.6, -442.2], [-3891.4, -436.6], [-3893.4, -436.8], [-3924.3, -358.6], [-3992, -389.4], [-3968.6, -451.4]];
const YOL = [G(0, 9.4), G(0, 0), G(0, -7)], RAMPA = [-2.5, 2.5, -6.8, -9.5, -14], KAM = [-3987, -429.6];
const FIDAN = [...[51.5, 57, 62.5].flatMap((v, j) => Array.from({ length: 12 }, (_, i) => W(-40 + i * 6.9 + (j % 2) * 3, v + ((i * 7 + j * 3) % 5) * 0.25))), ...Array.from({ length: 11 }, (_, i) => [-3966 + i * 6.6, -480 + i * 2.95]), ...Array.from({ length: 9 }, (_, i) => [-3963 + i * 6.8, -474.5 + i * 3.1 - (i > 4 ? 1.5 : 0)])].filter((p) => icinde(...p, KAMPUS) && !icinde(...p, AVLU) && Math.hypot(p[0] - KAM[0], p[1] - KAM[1]) > 3.4); // uyduda sıra sıra duran fidanlar
const ARAC = [[14.4, 11.4], [17, 10.2]].map(([u, v]) => [...W(u, v), -1.94]);
export const SINASI_YER = [{ x: -3945, z: -425, r: 80 }];
export const sinasiBos = (x, z) => x > -4010 && x < -3885 && z > -495 && z < -357 && icinde(x, z, KAMPUS);
export function sinasiVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezSinasi) return 0; const n = yerAc(sehir, 'sinasi', TABAN); duvarAyikla(sehir, sinasiBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.otoparkArac ??= []).push(...ARAC);
  yolEkle(sehir, YOL, 5, 'servis', { kose: 3 }); sehir.merkezSinasi = true; return n;
}

let YUZ = null; // tabelanın yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const y0 = B.Y(...W(4, 14)) + 0.03 - YERK, y = (h) => y0 + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, SADE = B.mobil ? B : Object.assign(Object.create(B), { mobil: true }); // SADE: saçakta açık renk oluk yok
  const kut = (u0, v0, u1, v1, h0, h1, renk, ek) => B.kutu(...W((u0 + u1) / 2, (v0 + v1) / 2), (u1 - u0) / 2, (v1 - v0) / 2, y(h0), y(h1), renk, { U: W.U, ...ek });
  const L = duvarlar(B, TABAN.ana, y0, H, BEYAZ, { borusuz: true }), tur = (ad) => L.filter((F, i) => CIZGI[i][2] === ad), pen = { kat: 5, kh: KH, w: 1.4, h: 1.5, alt: 0.75, stil: 1, sove: BEYAZ };
  const cer = (F, s, h, w, b, e = 0.2) => pano(B, F, s - w / 2 - e, s + w / 2 + e, y(h - e), y(h + b + e), GRI, 0.017); // koyu gri pencere çerçevesi
  const ayak = (F, s, en = 0.55) => { const p = F.P(s, 0, 0.04); B.kutu(p[0], p[2], en / 2, 0.08, y(0.95), y(15.76), GRI, { U: F.d, ust: false }); };
  const dizi = (F, n, P, ilk, atla) => { izgara(B, F, { ...pen, n, P, pay: ilk - P / 2, atla: (s, k) => !k || !!atla?.(s, k) }); for (const k of [2, 3]) for (let e = 0; e < n; e++) cer(F, ilk + e * P, k * KH + 0.75, 1.4, 1.5); };
  const bant = (F, a, b) => { for (let k = 1; k < 5; k++) { if (k === 2 || k === 3) cer(F, (a + b) / 2, k * KH + 0.62, b - a, 1.68, 0.16); camKapi(B, F, a, b, y(k * KH + 0.62), y(k * KH + 2.3), { kanat: b - a > 2 ? 1.8 : 1, cerceve: '#efeeea', o: 0.05 }); } };
  // beyaz duvar, ortadaki iki katta ahşap görünümlü kahverengi kaplama, altında ve üstünde koyu gri şerit, dipte gri taş
  L.forEach((F, i) => { pano(B, F, 0, F.L, y(6.34), y(12.54), KAHVE, 0.01); if (!B.mobil && F.L > 3 && i < 11) for (let h = 6.96; h < 12.4; h += 0.62) pano(B, F, 0, F.L, y(h), y(h + 0.025), OLUKR, 0.013); pano(B, F, 0, F.L, y(6.08), y(6.36), GRI, 0.021); pano(B, F, 0, F.L, y(12.52), y(12.9), GRI, 0.021); parca(B, F, 0, F.L, y(-0.7), y(1), TAS, 0.045, TIP.BETON); });
  for (const F of tur('sol')) dizi(F, 2, 2.55, 3); for (const F of tur('cikma')) bant(F, 0.95, F.L - 0.06); for (const F of tur('donus')) bant(F, 0.04, 1);
  for (const F of tur('ic')) { dizi(F, 3, 2.55, 2.6); bant(F, 9.5, F.L - 0.04); for (const s of [0.28, 6.4, 8.95]) ayak(F, s); }
  for (const F of tur('kol')) { bant(F, 0.04, 3.4); dizi(F, 2, 2.9, 5.7); for (const s of [3.9, 10.5]) ayak(F, s); }
  for (const F of tur('uzun')) { const n = Math.floor((F.L - 1.2) / 3.1); dizi(F, n, 3.1, (F.L - (n - 1) * 3.1) / 2); } for (const ad of ['arkakol', 'arkasol']) for (const F of tur(ad)) { const n = Math.floor((F.L - 1) / 3); dizi(F, n, 3, (F.L - (n - 1) * 3) / 2); }
  for (const F of tur('arka')) { dizi(F, 11, 2.55, (F.L - 25.5) / 2, (s, k) => k === 1 && Math.abs(s - F.L / 2) < 1.5); const s = F.L / 2, p = F.P(s, 0, 0.8); camKapi(B, F, s - 0.9, s + 0.9, y(0.6), y(2.9), { cerceve: '#d9d8d2' }); B.kutu(p[0], p[2], 1.6, 0.8, y(3.1), y(3.26), GRI, { U: F.d, alt: true }); B.kutu(p[0], p[2], 1.2, 0.8, y(-0.5), y(0.6), BETON, { U: F.d }); B.engel.push([...[F.P(s - 1.2, 0, 0.8), F.P(s + 1.2, 0, 0.8)].flatMap((v) => [v[0], v[2]]), 0.8]); }
  for (const F of tur('arkacikma')) bant(F, 0.9, F.L - 0.9);
  // orta bölüm: on pencere sütunu, altı koyu ayak
  const F = L[6], s = (u) => u + 13.2; dizi(F, 10, 2.55, 2.02, (e, k) => k === 1 && e > s(-2.4) && e < s(10.7)); for (const [u, en] of [[-12.88, 0.62], [-7.4, 0.55], [-2.3, 0.55], [2.9, 0.55], [8, 0.55], [13.02, 0.72]]) ayak(F, s(u), en);
  for (const u of [-11.18, -8.63, -6.08, -3.53]) tekPencere(B, F, s(u), y(1.7), 1.15, 0.42, { stil: 1, sove: BEYAZ });
  // merdiven bölümleri: katların arasında koyu çerçeveli üçlü dar pencereler, altta küçük kareler
  const dar = (K, S, N, alt) => { for (const h of N) for (const m of S) { parca(B, K, m - 0.55, m + 0.55, y(h - 1.03), y(h + 1.03), GRI, 0.03); tekPencere(B, K, m, y(h - 0.81), 0.65, 1.62, { stil: 1, sadeCam: true, cerceve: '#efeeea' }); } for (const [m, w] of alt) { parca(B, K, m - w / 2 - 0.2, m + w / 2 + 0.2, y(1.5), y(2.4), GRI, 0.03); tekPencere(B, K, m, y(1.7), w, 0.5, { stil: 1, sadeCam: true, cerceve: '#efeeea' }); } };
  dar(L[4], [0.9, 2.42, 3.98], [6.3, 9.5, 12.7], [[0.9, 0.5], [2.42, 0.5], [3.98, 0.5]]);
  { const r = [13.4, -9, 18.9, 1.4]; for (const K of yuzler(dunya(W, r))) parca(B, K, 0, K.L, y(H - 0.6), y(18.9), BEYAZ, 0.006); kirma(SADE, W, r, y(18.95), 1, 1.6, DAM, SACAK, '#9a5a55'); dar(L[8], [0.95, 2.5, 4.02], [6.3, 9.45, 12.7, 15.87], [[2.95, 0.55], [4.3, 0.55]]); }
  // çatılar
  [[-24, -14.5, -8, 1.9], [-13.2, -16.5, 12.7, 3.2], [6, -16.5, 24, -4], [-30.2, -19, -18.4, 3], [-23, -20.7, -18.4, 5.2], [-23, -20.7, -15, -8], [18.9, -18.7, 29.7, 12.6], [16, -18.7, 24, -6]].forEach((r, i) => kirma(SADE, W, r, y(H + i * 0.012), 0.85, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.85) * 0.3, DAM, SACAK, '#e6e2da'));
  { const p = W(-17, -4.5); B.kutu(...p, 0.4, 0.4, y(17), y(19.6), '#ece8df', { U: W.U }); B.kutu(...p, 0.3, 0.3, y(19.6), y(20), KARA, { U: W.U }); if (!B.mobil) for (const [a, b] of [[-1.7, 0.1], [0.9, 2.9], [3.8, 5.8], [7.3, 9], [10, 11.5]]) for (const h of [16.75, 16.98]) kut(a, 2.38, b, 2.42, h, h + 0.05, SACAK, { alt: true }); } // baca; saçak üstündeki kar tutucular

  // ---- giriş: teras, geniş merdiven, beyaz korkuluk duvarları, yuvarlak sütunlar, siyah tabela kuşağı
  const kot = B.Y(...W(4.5, 12)), ust = y(KAT0), dip = kot - 0.6, [t0, tv, t1, tn] = TERAS; cokgen(B, [q(t0, tv, KAT0), q(t1, tv, KAT0), q(t1, tn, KAT0), q(t0, tn, KAT0)], '#b3a894', UST, TIP.BETON); yuruAlan(B, W, [t0, tv, t1, tn + 0.02], ust);
  for (const [a, b, c, d] of [[t0, tn - 0.2, MER[0], tn], [MER[1], tn - 0.2, t1, tn], [t0, tv, t0 + 0.2, tn - 0.2], [t1 - 0.2, 4.9, t1, tn - 0.2]]) { for (const [i, K] of yuzler(dunya(W, [a, b, c, d])).entries()) if (K.L > 0.3 || i % 2 === 0) parca(B, K, 0, K.L, dip, y(4.05), BEYAZ, 0); kut(a - 0.02, b - 0.02, c + 0.02, d + 0.02, 4.05, 4.1, '#dcd6ca'); const uzun = c - a > d - b, m = [(a + c) / 2, (b + d) / 2]; B.engel.push(uzun ? [...W(a, m[1]), ...W(c, m[1]), 0.14] : [...W(m[0], b), ...W(m[0], d), 0.14]); }
  { const K = yuz(W(t1, 4.9), W(t1, tv)); parca(B, K, 0, K.L, dip, ust, BEYAZ, 0); }
  const { uc } = merdiven(B, W, { u0: MER[0], u1: MER[1], v0: tn, ust, alt: kot, bas: 0.28, renk: ['#b8ac97', '#aea28d'], alin: '#9a8f7c' });
  for (const [a, b] of [[MER[0] - 0.25, MER[0]], [MER[1], MER[1] + 0.25]]) { prizma(B, W, [[tn - 0.02, dip], [uc + 0.35, dip], [uc + 0.35, kot + 0.35], [tn - 0.02, ust + 0.4]], a, b, BEYAZ, { ust: '#dcd6ca' }); const m = (a + b) / 2, e = W(m, uc + 0.3); korkuluk(B, [[W(m, tn)[0], ust + 0.38, W(m, tn)[1]], [e[0], kot + 0.35, e[1]]], { renk: CELIK, h: 0.55, bar: [0.55] }); }
  for (const u of [-1.6, 0.92, 8.22, 10.75]) { const p = W(u, tn - 0.12); B.boru([p[0], y(4.05), p[1]], [p[0], y(5.3), p[1]], 0.26, BEYAZ, { m: B.mobil ? 8 : 16 }); }
  kut(-2.2, tv, 11.6, 7.34, 5.25, 5.82, BEYAZ, { alt: true }); kut(-2.2, tv, 11.6, 7.36, 5.8, 6.82, KARA, { ustRenk: '#6b6864' }); YUZ = yuz(W(-2.2, 7.36), W(11.6, 7.36)); kut(1, 5, 8.4, 5.25, 5.2, 5.245, '#f4f2ea', { alt: true, gece: [SOGUK, 0.7] }); B.lamba.push(q(4.6, 5.2, 4.9));
  for (const [a, b] of [[0.44, 2.62], [5.5, 7.7]]) { parca(B, F, s(a), s(b), y(KAT0), y(5.4), '#17181a', 0.03, TIP.METAL); for (let i = 0; i < 2; i++) { const c = a + 0.12 + i * ((b - a) / 2), d = c + (b - a) / 2 - 0.22; parca(B, F, s(c), s(d), y(KAT0 + 0.12), y(4.7), '#2b2f33', 0.045, TIP.PVC); parca(B, F, s(c), s(d), y(4.8), y(5.32), '#2b2f33', 0.045, TIP.PVC); } }
  for (const [a, b] of [[-2, -0.1], [3.2, 5.2], [8.25, 10.2]]) tekPencere(B, F, s((a + b) / 2), y(3.92), b - a, 1.5, { stil: 1, sove: BEYAZ });

  // ---- engelli rampası: avludan terasın yanına çıkar, sağa döner, kulenin köşesinden geri dönüp terasa bağlanır
  const [ra, rb, rc] = RA, ka = 1.7, kb = 2.2, us = '#a79c87', h1 = (u) => ka + (kb - ka) * Math.min(1, (u - ra) / (13.4 - ra)), v2 = (u) => u - ra;
  prizma(B, W, [[8.6, dip], [12.5, dip], [12.5, kot + 0.02], [8.6, y(ka)]], ra, rb, BEYAZ, { ust: us }); yuruAlan(B, W, [ra, 8.6, rb, 12.5], (u, v) => y(ka) + ((kot + 0.02 - y(ka)) * (v - 8.6)) / 3.9);
  prizma(B, R, [[0, dip], [v2(rc), dip], [v2(rc), y(kb)], [v2(13.4), y(kb)], [0, y(ka)]], -8.6, -7.2, BEYAZ, { ust: us }); yuruAlan(B, W, [ra, 7.2, rc, 8.62], (u) => y(h1(u)));
  prizma(B, R, [[v2(t1), dip], [v2(rc), dip], [v2(rc), y(kb)], [v2(13.4), y(kb)], [v2(t1), y(h1(t1))]], -7.2, -4.9, BEYAZ, { ust: us }); yuruAlan(B, W, [t1, 4.88, rc, 7.22], (u) => y(h1(u)));
  kut(13.4, 1.4, rc, 4.9, -0.6, kb, BEYAZ, { ustRenk: us }); yuruAlan(B, W, [13.38, 1.4, rc, 4.9], y(kb));
  prizma(B, R, [[v2(t1), dip], [v2(13.4), dip], [v2(13.4), y(kb)], [v2(t1), ust]], -4.9, -3.2, BEYAZ, { ust: us }); yuruAlan(B, W, [t1 - 0.02, 3.2, 13.4, 4.9], (u) => y(KAT0 - ((KAT0 - kb) * (u - t1)) / (13.4 - t1)));
  { const D = { renk: CELIK, h: 0.95, bar: [0.5, 0.95] }, yerde = (u) => { const w = W(u, 12.5); return [w[0], kot + 0.02, w[1]]; }; korkuluk(B, [yerde(ra + 0.05), q(ra + 0.05, 8.6, ka), q(ra + 0.05, 7.25, ka)], D); korkuluk(B, [yerde(rb - 0.05), q(rb - 0.05, 8.55, h1(rb)), q(13.4, 8.55, kb), q(rc - 0.05, 8.55, kb), q(rc - 0.05, 1.5, kb)], D); korkuluk(B, [q(t1 + 0.05, 4.86, KAT0), q(13.4, 4.86, kb)], D); }
  { const p = W(-1, 12); bayrak(B, p, 6, 0.9, -1.2); B.engel.push([...p, p[0] + 0.01, p[1], 0.75]); }
}

function avlu(B) {
  // tel: alçak beton duvar üstünde demir parmaklık; sokakta demir kapı
  const D = { h: 1.6, dh: 0.85, duvar: '#aaa297', ust: '#b9b1a5', demir: '#34373a', adim: 3.5, ince: false }; tel(B, [[-3973, -495], [-3885.5, -455], G(3.3, 0)], D); tel(B, [G(-3.3, 0), [-3924, -357.5], [-4010.5, -396]], D);
  for (const s of [-3.3, 3.3]) { const p = G(s, 0), y = B.Y(...p); B.kutu(...p, 0.25, 0.25, y - 0.5, y + 1.95, '#b9b1a5', { U: G.U, ustRenk: '#c6c0b4' }); B.engel.push([...p, p[0] + 0.01, p[1], 0.28]); kanat(B, G(s * 0.92, -0.3), G(s * 0.96, -3), { demir: '#34373a', h: 1.7 }); } rampa(B, G, RAMPA);
  // kamelya: kavisli ahşap ayaklar, uçları yukarı kıvrık yeşil dam, masa ve arkalıklı iki sıra; altında yuvarlak taş zemin, avluya taş yol
  { const K = cerceve(KAM, ACI), y = B.Y(...KAM) + 0.1, q = (u, v, h) => { const w = K(u, v); return [w[0], y + h, w[1]]; }, AH = '#7c3a28', KO = '#4b281c', YES = '#47775a', kut = (u, v, a, b, h0, h1, r) => B.kutu(...K(u, v), a, b, y + h0, y + h1, r, { U: K.U, alt: true }); daire(B, KAM, 3.1, '#a59d90', { e: 0.07 }); serit(B, [K(1.2, -2.6), K(1.6, -9.5)], 1.9, '#a59d90', 0.065);
    const N = [[0, 2.95], [0.85, 2.42], [1.75, 2.12]]; for (const s of [-1, 1]) for (let i = 1; i < 3; i++) { const [a, h] = N[i - 1], [b, k] = N[i], n = K.U.map((c) => c * s), e = Math.hypot(b - a, h - k), ust = [(n[0] * (h - k)) / e, (b - a) / e, (n[1] * (h - k)) / e]; cokgen(B, [q(a * s, -1.5, h), q(b * s, -1.5, k), q(b * s, 1.5, k), q(a * s, 1.5, h)], YES, ust, TIP.DAM); cokgen(B, [q(a * s, -1.5, h - 0.05), q(b * s, -1.5, k - 0.05), q(b * s, 1.5, k - 0.05), q(a * s, 1.5, h - 0.05)], KO, ust.map((c) => -c)); for (const v of [-1.5, 1.5]) for (const t of [-1, 1]) cokgen(B, [q(a * s, v, h - 0.2), q(b * s, v, k - 0.2), q(b * s, v, k + 0.03), q(a * s, v, h + 0.03)], AH, [K.V[0] * t, 0, K.V[1] * t]); }
    B.boru(q(0, -1.55, 2.98), q(0, 1.55, 2.98), 0.06, AH, { m: 4 }); for (const s of [-1, 1]) { kut(1.15 * s, 0, 0.05, 1.45, 2.05, 2.2, KO); for (const v of [-1.05, 1.05]) { const P = [[0.95, 0], [1.22, 0.75], [1.25, 1.4], [1.08, 2.15]]; for (let i = 1; i < 4; i++) B.boru(q(P[i - 1][0] * s, v, P[i - 1][1]), q(P[i][0] * s, v, P[i][1]), 0.075, AH, { m: B.mobil ? 4 : 6 }); B.engel.push([...K(1.1 * s, v), ...K(1.12 * s, v), 0.15]); } if (!B.mobil) for (const [u, h0, h1, g] of [[0.95, 0.42, 0.48, 0.2], [1.2, 0.68, 0.8, 0.03], [1.22, 0.9, 1.02, 0.03]]) kut(u * s, 0, g, 1.1, h0, h1, AH); }
    kut(0, 0, 0.38, 1, 0.7, 0.77, AH); for (const v of [-0.75, 0.75]) kut(0, v, 0.28, 0.04, 0, 0.7, KO); B.engel.push([...K(0, -0.7), ...K(0, 0.7), 0.4]); }
  FIDAN.forEach((p, i) => { if (!B.mobil || i % 2 === 0) ladin(B, p, 1.7 + ((i * 7) % 10) * 0.11); });
}
const levhalar = (F) => [{ F, s: [0.05, F.L - 0.05], y: [F.y + 5.84, F.y + 6.8], o: 0.03, px: [1024, 72], ciz: (g, w, h) => { dolgu(g, '#232527', 0, 0, w, h); yazi(g, 'T.C.', w / 2, 18, 27, '#e9e7e2', { ara: 3 }); yazi(g, 'ŞİNASİ ÜNSAL KIZ ANADOLU İMAM HATİP LİSESİ', w / 2, 51, 37, '#e9e7e2', { en: w - 44, ara: 3 }); } }];
export const sinasiKur = (zemin, { mobil = false } = {}) => { const S = bolumKur('merkez_sinasi', [['yapi', O, yapi], ['avlu', [-3960, -430], avlu]], zemin, mobil); YUZ.y = zemin.y(...W(4, 14)) + 0.03 - YERK; return levhaKur(S, 'merkez_sinasi', O, zemin, levhalar(YUZ), { mobil, boy: 72 }); };
export const SINASI_OLCU = { TABAN, YURU: [[W(4.5, 16), W(4.5, 6), W(1.6, 4.4)], [W(10.5, 14), W(10.5, 7.9), W(12.6, 7.9), W(14.1, 7), W(14.1, 4), W(10, 4), W(6.6, 4.3)], [G(0, 3), G(0, -16)]] };
