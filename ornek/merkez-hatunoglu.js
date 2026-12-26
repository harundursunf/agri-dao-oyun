// Yılmaz Hatunoğlu Anadolu Lisesi (Ağrı Merkez, Fırat Mahallesi, sanayi sitesinin arkası): dört katlı krem ve soluk pembe okul, sütunlu beyaz saçak, turuncu çerçeveli tabela, metal asansör, avlu, iki saha (kodla çizim).
//   HATUNOGLU_YER | hatunogluVeri(sehir): dunyaKur'dan önce | hatunogluBos(x, z) | hatunogluKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: ön cephe, yan kol, renkler, tabela, asansör, baca okulun sitesindeki cephe fotoğrafından (yilmazhatunogluanadolulisesi.meb.k12.tr, 2023-11; ölçüler fotoğrafın kamera açısı çözülerek); merdiven, sütunlar, kapılar, avlu, kulübe, kapı, çit,
//   sahalar aynı sitenin 2026-10 haber fotoğraflarından; yer, taban, avlu, saha uydudan (±1 m). Bakanlığın noktası 200 m kuzeyde, evlerin yanında; bina kapının yanındaki kırmızı damlı kulübeden, yan yana iki sahadan ve planından tanındı (açık harita kaydı da burada).
//   Gövde Ağrı Dağı ve Tutak Anadolu Lisesi ile aynı tip projedir (okul-ortak.js mebGovde).
// TAHMİN: yan ve arka cepheler, subasman, terasın iki yanı, çitin kuzey ve doğu kolları, saha çizgileri. Kapı gerçeğinden geniştir (araba geçsin). Tabeladaki amblemin yeri boş daire bırakıldı.
import { bolumKur, cerceve, icinde, yuz, camKapi, parca, cokgen, tekPencere, serit, bayrak, pano, kirma, TIP, SOGUK, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { mebGovde, MEB_CIZGI, merdiven, prizma, yuruAlan, korkuluk, tel, kanat, kulube, rampa, merkezMi, yuvarla, yolEkle } from './okul-ortak.js';

const O = [-2222.2, 1440.5], W = cerceve(O, 8), G = cerceve([-2223.1, 1469.7], 6), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u doğuya, v güneye (avluya); G: araç kapısı, +v yola
const KREM = '#f0e3cb', PEMBE = '#d3aca9', KULE = '#dbb4ab', SUTUN = '#d8a69c', BEYAZ = '#f0ede6', SACAK = '#7d2f38', DAM = '#8f3441', TAS = '#a39a92', KAPAK = '#c3bfb6', KARA = '#2b2a2b', METAL = '#8b8e8d';
const YERK = 1.3, KAT0 = 3, TERAS = [-3.6, 3.2, 11.4, 7.2], MER = [-0.7, 7.3], ON = -12.6; // YERK: avlunun gövde kotuna göre yüksekliği; ON: orta bölümün başı
const TABAN = { ana: MEB_CIZGI.map((q) => W(q[0], q[1])), teras: [[TERAS[0], 3.2], [TERAS[2], 3.2], [TERAS[2], TERAS[3]], [TERAS[0], TERAS[3]]].map((q) => W(...q)) };
const CIT = [[-2269.6, 1464.5], [-2253.9, 1404.5], [-2185, 1412.9], [-2125, 1419.6], [-2122.6, 1424], [-2152.5, 1476.8]], KAMPUS = [...CIT, [-2226.9, 1469.3]]; // tel çizgisi: batı ve güney kolu oyundaki yolun kenarına göre 3–4 m içeride
const AVLU = [[-2257, 1449], [-2255.5, 1462.5], [-2227, 1466], [-2225.9, 1469.6], [-2220.3, 1470.1], [-2219.6, 1466.8], [-2196.5, 1470], [-2190, 1462], [-2181.5, 1456], [-2179.8, 1414.4], [-2190, 1413.6], [-2241, 1409.4], [-2251, 1421]];
const SAHA = [[[-2176, 1420.9], [-2157.1, 1422.3], [-2160.7, 1455.7], [-2179.7, 1453.9]], [[-2154.3, 1423.1], [-2141.4, 1424], [-2144, 1446.4], [-2156.1, 1445]]];
const YOL = [G(0, 3.6), G(0, 0), G(0, -6)], RAMPA = [-2.4, 2.4, -5.8, -8.4, -13];
const AGAC = [[-2262, 1462.6, 2, 4], [-2257.6, 1463.4, 2, 4.6], [-2251.5, 1464.2, 2, 4.4], [-2246, 1464.8, 2, 4.8], [-2239.5, 1465.6, 2, 4.2], [-2234, 1466.2, 2, 4.7], [-2228.7, 1466.6, 2, 5], [-2213.2, 1468.8, 2, 4.6], [-2206.6, 1469.4, 2, 4.3], [-2199, 1470.2, 2, 4.5], [-2191.6, 1470.9, 2, 4.1], [-2256.6, 1452, 2, 3.2], [-2262.4, 1446, 2, 3.4], [-2260, 1434, 2, 3], [-2257.6, 1422, 2, 3.2]];
const ARAC = [[-2246.5, 1460.4], [-2240.3, 1461], [-2234.2, 1461.7]].map(([x, z]) => [x, z, 1.44]);
export const HATUNOGLU_YER = [{ x: -2205, z: 1440, r: 85 }];
export const hatunogluBos = (x, z) => x > -2271 && x < -2121 && z > 1403 && z < 1478 && icinde(x, z, KAMPUS);
export function hatunogluVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezHatunoglu) return 0; const n = yerAc(sehir, 'hatunoglu', TABAN, { temiz: [...SAHA, [[-2219.5, 1465.5], [-2212, 1465.5], [-2212, 1473], [-2219.5, 1473]], [[-2150, 1434], [-2139, 1434], [-2139, 1443], [-2150, 1443]]] }); duvarAyikla(sehir, hatunogluBos); // sahanın üstündeki kutu ve kulübe kalkar, kulübe yeniden çizilir
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }, ...SAHA.map((p) => ({ p: yuvarla(p), t: 'otopark' }))); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC); (sehir.otoparkArac ??= []).push(...ARAC);
  yolEkle(sehir, YOL, 4.8, 'servis', { kose: 1.4 }); sehir.merkezHatunoglu = true; return n;
}

let YUZ = null; // levhanın yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const y0 = B.Y(...W(3, 11)) + 0.05 - YERK, y = (h) => y0 + h, sut = (e) => (e + 0.5) * 2.4 + 0.3, q = (u, v, h) => { const w = W(u, v); return [w[0], h, w[1]]; }; // sut: ön orta cephenin e. pencere sütunu
  const giris = (F) => { for (const e of [5, 7]) camKapi(B, F, sut(e) - 1, sut(e) + 1, y(KAT0), y(KAT0 + 2.5), { cerceve: '#4a4643', kanat: 0.66 }); for (const e of [4, 6, 8, 9]) tekPencere(B, F, sut(e), y(KAT0 + 0.85), 1.35, 1.6, { stil: 1, sove: KREM }); };
  const { L, tur } = mebGovde(B, { W, P: TABAN.ana, y0, giris, on: [9.4, 24.6], tasUst: 0.5, tasTip: TIP.BETON, bodY: 1.75, renk: { duvar: KREM, tas: TAS, sacak: SACAK, dam: DAM, kat: KULE, silme: '#efe2d8', cikma: '#eeede8', sove: '#e6d2c2' }, kanat: 1.35, bant: [[5.95, 9.4, PEMBE]], silme: [[5.88, 6], [9.36, 9.48]], sove: () => KULE });
  for (const F of [...tur('dar'), ...tur('kule')]) pano(B, F, 0, F.L, y(1.2), y(16), KULE, 0.02); for (const F of tur('ic')) if (F.duvar.iz) Object.assign(F.duvar.iz, { n: 3, P: 2.55, pay: 1.33, w: 1.25 }); // yan kolun avluya bakan yüzünde üç pencere
  // teras: önünde geniş merdiven, iki yanında pembe sıvalı alçak duvar ve açık renk kapak taşı
  const kot = B.Y(...W(3, TERAS[3] + 3.4)), ust = y(KAT0), [t0, , t1, tv] = TERAS, on = yuz(W(t0, tv), W(t1, tv));
  cokgen(B, [q(t0, 3.2, ust), q(t1, 3.2, ust), q(t1, tv, ust), q(t0, tv, ust)], '#a7a39a', UST, TIP.MERMER); yuruAlan(B, W, [t0, 3.2, t1, tv + 0.02], ust);
  for (const [a, b] of [[t0, MER[0]], [MER[1], t1]]) { parca(B, on, a - t0, b - t0, kot - 0.8, ust + 0.02, PEMBE, 0); prizma(B, W, [[tv - 0.28, ust], [tv, ust], [tv, ust + 0.55], [tv - 0.28, ust + 0.55]], a, b, PEMBE, { ust: KAPAK }); B.engel.push([...W(a, tv - 0.14), ...W(b, tv - 0.14), 0.16]); }
  for (const u of [t0, t1]) { const K = u === t0 ? yuz(W(u, 3.2), W(u, tv)) : yuz(W(u, tv), W(u, 3.2)); parca(B, K, 0, K.L, kot - 0.8, ust + 0.02, PEMBE, 0); const [a, b] = u === t0 ? [u, u + 0.25] : [u - 0.25, u], v1 = u === t0 ? tv : 5.75; prizma(B, W, [[3.2, ust], [v1, ust], [v1, ust + 0.55], [3.2, ust + 0.55]], a, b, PEMBE, { ust: KAPAK }); B.engel.push([...W((a + b) / 2, 3.3), ...W((a + b) / 2, v1), 0.14]); }
  const { uc } = merdiven(B, W, { u0: MER[0], u1: MER[1], v0: tv, ust, alt: kot, bas: 0.32, renk: ['#aca79c', '#a49f94'], alin: '#857f75' });
  for (const [a, b] of [[MER[0] - 0.4, MER[0]], [MER[1], MER[1] + 0.4]]) { prizma(B, W, [[tv - 0.02, kot - 0.5], [uc + 0.5, kot - 0.5], [uc + 0.5, kot + 0.35], [tv - 0.02, ust + 0.5]], a, b, PEMBE, { ust: KAPAK }); B.engel.push([...W((a + b) / 2, tv), ...W((a + b) / 2, uc + 0.5), 0.2]); }
  // saçak: dört kalın yuvarlak sütun, beyaz kiriş, basık üçgen alınlık; tavanda çapraz kirişler
  { const s0 = -3.4, s1 = 9.9, v = 7.35, a = y(5.32), F = yuz(W(s0, v), W(s1, v)), o = F.L / 2, m = W((s0 + s1) / 2, (3.2 + v) / 2); B.kutu(...m, (s1 - s0) / 2, (v - 3.2) / 2 + 0.05, a, a + 0.5, BEYAZ, { U: W.U, alt: true, ustRenk: '#9a958c' });
    const uc0 = 0.86, uc1 = 1.62, K = [[0, 0.5], [F.L, 0.5], [F.L, uc0], [o, uc1], [0, uc0]]; cokgen(B, K.map(([s, h]) => F.P(s, a + h, 0)), '#e8e4da', F.n); for (const [p, r] of [[K[4], K[3]], [K[3], K[2]]]) cokgen(B, [F.P(p[0], a + p[1], 0.04), F.P(r[0], a + r[1], 0.04), F.P(r[0], a + r[1] - 0.35, -4.1), F.P(p[0], a + p[1] - 0.35, -4.1)], '#a39d95', UST, TIP.BETON);
    for (const u of [s0, s1]) { const Y = u === s0 ? yuz(W(u, 3.2), W(u, v)) : yuz(W(u, v), W(u, 3.2)), h = u === s0 ? [[0, 0.5], [Y.L, 0.5], [Y.L, uc0], [0, uc0 - 0.35]] : [[0, 0.5], [Y.L, 0.5], [Y.L, uc0 - 0.35], [0, uc0]]; cokgen(B, h.map(([s, k]) => Y.P(s, a + k, 0)), '#e8e4da', Y.n); }
    for (const u of [-0.15, 2.15, 4.42, 6.7]) { const p = W(u, 6.75); B.boru([p[0], ust, p[1]], [p[0], a, p[1]], 0.31, SUTUN, { m: B.mobil ? 7 : 16 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.32]); if (!B.mobil) { const k = W(u, 5); B.kutu(...k, 0.14, 1.85, a - 0.26, a + 0.02, '#e2ded4', { U: W.U, alt: true }); } }
    B.lamba.push([m[0], a - 0.35, m[1]]); B.kutu(...m, 1.2, 0.12, a - 0.05, a - 0.005, '#f4f2ea', { U: W.U, alt: true, gece: [SOGUK, 0.7] }); YUZ = { F, a, s: [2.9, 9.9] }; }
  // asansör: gri sac kaplı metal kule, önü camlı, küçük beşik damlı
  { const r = [11.55, 5.85, 13.2, 7.4], [a, b, c, d] = r, h = y(6.72), alt = B.Y(...W(12.4, 6.6)) - 0.3, K = [yuz(W(a, d), W(c, d)), yuz(W(c, d), W(c, b)), yuz(W(c, b), W(a, b)), yuz(W(a, b), W(a, d))]; K.forEach((Y, i) => parca(B, Y, 0, Y.L, alt, h, i ? METAL : '#6a7072', 0, TIP.PVC)); B.engel.push([...W(a + 0.8, b), ...W(a + 0.8, d), 0.85]);
    const f = K[0]; for (const [s0, s1, h0, h1] of [[0, 0.1, alt, h], [f.L - 0.1, f.L, alt, h], [0.1, f.L - 0.1, h - 0.1, h], [0.1, f.L - 0.1, y(4.35), y(4.5)], [0.1, f.L - 0.1, y(1.9), y(2)]]) parca(B, f, s0, s1, h0, h1, KARA, 0.04, TIP.METAL); if (!B.mobil) { for (const t of [2.6, 4.9]) cokgen(B, [f.P(0.1, y(t), 0.03), f.P(0.22, y(t), 0.03), f.P(f.L - 0.1, y(t + 1.35), 0.03), f.P(f.L - 0.22, y(t + 1.35), 0.03)], KARA, f.n, TIP.METAL); for (const Y of [K[1], K[3]]) for (const t of [2.9, 5]) parca(B, Y, 0, Y.L, y(t), y(t) + 0.03, '#5d6467', 0.01, TIP.METAL); }
    const m = (a + c) / 2, t = (u, v, e) => q(u, v, h + e); for (const [x, z] of [[a - 0.15, m], [m, c + 0.15]]) { const N = x < m ? [t(x, b - 0.15, 0), t(m, b - 0.15, 0.42), t(m, d + 0.15, 0.42), t(x, d + 0.15, 0)] : [t(m, b - 0.15, 0.42), t(z, b - 0.15, 0), t(z, d + 0.15, 0), t(m, d + 0.15, 0.42)]; cokgen(B, x < m ? N : [t(m, b - 0.15, 0.42), t(c + 0.15, b - 0.15, 0), t(c + 0.15, d + 0.15, 0), t(m, d + 0.15, 0.42)], '#565c5f', UST, TIP.SAC); } cokgen(B, [f.P(-0.15, h, 0.1), f.P(f.L + 0.15, h, 0.1), f.P(f.L / 2, h + 0.42, 0.1)], '#3c4144', f.n, TIP.METAL); }
  // yan kolun damındaki kalorifer bacası: üst yarısı pembe, altı sıvasız; siyah sac şapkalı
  { const m = [20.7, 5.1]; for (const [h0, h1, r, e] of [[15.6, 17.7, '#a99b90', 0], [17.7, 18.95, KULE, 0]]) B.kutu(...W(...m), 0.72, 0.95, y(h0), y(h1), r, { U: W.U, ustRenk: '#8f8078' }); for (const s of [-1, 1]) for (const t of [-1, 1]) B.kutu(...W(m[0] + s * 0.68, m[1] + t * 0.86), 0.03, 0.03, y(18.95), y(19.35), KARA, { U: W.U, ust: false }); kirma(B, W, [m[0] - 0.8, m[1] - 1, m[0] + 0.8, m[1] + 1], y(19.5), 0.05, 0.22, '#37383a', KARA, KARA); }
  { const p = W(-2.2, 11.2); bayrak(B, p, 6.4, 0.9, 2.2); B.engel.push([...p, p[0] + 0.01, p[1], 0.75]); }
}

function avlu(B) {
  // çit: sıvalı alçak duvar, taş ayaklar, üstünde siyah demir
  const D = { h: 1.45, dh: 0.95, duvar: '#8f897f', ust: '#a39d92', demir: KARA, adim: 3.6, ince: false, ayak: { yari: 0.2, h: 1.5, renk: '#978f83' } }; tel(B, [G(-3, 0), [-2226.9, 1469.3], ...CIT, G(3, 0)], D);
  for (const s of [-3, 3]) { const p = G(s, 0), y = B.Y(...p); B.kutu(...p, 0.27, 0.27, y - 0.4, y + 1.85, '#978f83', { U: G.U, ustRenk: '#aaa396' }); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); } kanat(B, G(-2.75, -0.25), G(-2.95, -2.8), { demir: KARA, h: 1.6 }); kanat(B, G(2.75, -0.25), G(2.9, -2.8), { demir: KARA, h: 1.6 });
  kulube(B, cerceve([-2217.6, 1467.6], 6), [-1.7, -1.5, 1.7, 1.5], { duvar: '#e9e6df', dam: DAM, sacak: SACAK, kapi: 1, pencere: [2, 3], yuk: 0.95 }); rampa(B, G, RAMPA);
  // iki beton saha: siyah tel örgü direkleri, potalar, sarı çizgiler
  for (const P of SAHA) { B.yama(P, 0.05, '#bdb3a4', { adim: B.mobil ? 12 : 6 }); const m = [0, 1].map((k) => P.reduce((t, q) => t + q[k] / 4, 0)), buyuk = P === SAHA[0], a = (i, j, k) => [P[i][0] + (P[j][0] - P[i][0]) * k, P[i][1] + (P[j][1] - P[i][1]) * k], ag = { h: 3.2, dh: 0.12, kal: 0.2, duvar: '#9d978c', ust: '#a8a297', demir: '#2f3132', adim: 3, ince: false }, k0 = buyuk ? a(3, 0, 0.36) : a(1, 2, 0.4), k1 = buyuk ? a(3, 0, 0.28) : a(1, 2, 0.5);
    tel(B, buyuk ? [k0, P[0], P[1], P[2], P[3], k1] : [k1, P[2], P[3], P[0], P[1], k0], ag); const N = [a(0, 1, 0.5), a(3, 2, 0.5)], d = [(N[1][0] - N[0][0]), (N[1][1] - N[0][1])], L = Math.hypot(...d), U = [d[0] / L, d[1] / L];
    N.forEach((n, i) => { const s = i ? -1 : 1, p = [n[0] + U[0] * s * 0.8, n[1] + U[1] * s * 0.8], b = [n[0] + U[0] * s * 1.9, n[1] + U[1] * s * 1.9], y = B.Y(...p); B.boru([p[0], y - 0.3, p[1]], [p[0], y + 2.9, p[1]], 0.08, '#8d9396', { m: 5 }); B.boru([p[0], y + 2.8, p[1]], [b[0], y + 3.2, b[1]], 0.06, '#8d9396', { m: 4 }); B.kutu(...b, 0.03, 0.9, y + 2.8, y + 3.85, '#eceae4', { U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.2]); });
    if (B.mobil) continue; const c = '#d8b63c'; serit(B, [a(0, 3, 0.5), a(1, 2, 0.5)], 0.1, c, 0.085); const r = Array.from({ length: 16 }, (_, i) => [m[0] + 1.8 * Math.cos((i * Math.PI) / 8), m[1] + 1.8 * Math.sin((i * Math.PI) / 8)]); serit(B, r, 0.1, c, 0.085, { kapali: true }); }
  if (B.mobil) return; const c = '#d9b93f', k = (u0, v0, u1, v1) => serit(B, [W(u0, v0), W(u1, v1)], 0.12, c, 0.05); k(-14, 13.2, -4.6, 13.2); for (let i = 0; i <= 6; i++) k(-14 + i * 1.565, 13.2, -14 + i * 1.565, 19); // öğrenci sıralarının sarı çizgileri
}
const levhalar = ({ F, a, s: [s0, s1] }) => [{ F, s: [s0, s1], y: [a + 0.72, a + 1.62], o: 0.07, px: [1024, 132], ciz: (g, w, h) => {
  dolgu(g, '#e8e4da', 0, 0, w, h); g.fillStyle = '#7a2f22'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, 30); g.lineTo(w * 0.52, 0); g.lineTo(w, 30); g.lineTo(w, h); g.fill(); g.fillStyle = '#e5673a'; g.beginPath(); g.moveTo(4, h - 4); g.lineTo(4, 33); g.lineTo(w * 0.52, 4); g.lineTo(w - 4, 33); g.lineTo(w - 4, h - 4); g.fill();
  g.fillStyle = '#efedec'; g.beginPath(); g.arc(68, 84, 40, Math.PI / 2, Math.PI * 1.5); g.arc(w - 66, 84, 40, -Math.PI / 2, Math.PI / 2); g.fill(); g.strokeStyle = '#b9b2b2'; g.lineWidth = 3; g.beginPath(); g.arc(68, 84, 33, 0, 7); g.stroke();
  yazi(g, 'AĞRI - MERKEZ', 122, 62, 19, '#5c6166', { hiza: 'left', kalin: 600 }); yazi(g, 'YILMAZ HATUNOĞLU ANADOLU LİSESİ', 120, 96, 57, '#4c5359', { hiza: 'left', en: w - 176 }); } }];
export const hatunogluKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_hatunoglu', [['yapi', O, yapi], ['avlu', [-2200, 1450], avlu]], zemin, mobil); return levhaKur(R, 'merkez_hatunoglu', O, zemin, levhalar(YUZ), { mobil, boy: 256 }); };
export const HATUNOGLU_OLCU = { TABAN, YURU: [[G(0, 3), G(0, -14)], [G(0, -14), W(3.3, 14), W(3.3, 7.6), W(3.3, 5), W(5.7, 4)]] };
