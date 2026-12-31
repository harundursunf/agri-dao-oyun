// 14 Nisan Ortaokulu (Patnos, Turgut Özal Mah.): taş bodrum, altı kahverengi üstü krem dört katlı tip okul; batı avluya üçgen alınlıklı mavi tabelalı ayaklı kapı (kodla çizim).
//   ONDORTNISAN_YER | ondortnisanVeri(sehir): dunyaKur'dan önce | ondortnisanBos(x, z) | ondortnisanKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan batı yüz fotoğrafı (iletisim/kurumlar/foto-patnos/ondortnisan.jpg); yer ve taban uydudan (Esri 2025, Bing) ve oyundaki bina kutusundan (±3 m).
// TAHMİN: doğu, kuzey ve güney yüzler, bodrum pencere sayısı, rampa duvarı ve güney kapısının ölçüsü, bahçe teli, araba kapısının yeri, ağaçlar.
// Bakanlık tip projesi: öbür okullar (Yunus Emre, Selahaddin Eyyubi, Nadir Bayar) için aşağıdaki sabitler değiştirilerek çoğaltılır.
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, basamak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, prizma, disliKose, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

// ---- yer (okula özel) ----
const O = [-1147.5, 1118.5], ACI = 94, W = cerceve(O, ACI), UST = [0, 1, 0]; // u güneye (fotoğrafta sağa), v batıya (avluya)
const G = cerceve([-1201, 1107.5], ACI); // batı telindeki araba kapısı, +v sokağa (209)
const KAMPUS = [[-1201, 1087], [-1134, 1087], [-1134, 1147], [-1160, 1147], [-1160, 1131], [-1201, 1131]]; // güneybatıdaki ikinci bina dışarıda kalır
const AVLU = [[-1200.5, 1088], [-1158.5, 1088], [-1158.5, 1130], [-1200.5, 1130]];
const AGAC = [[-1137, 1094, 0, 11], [-1137, 1106, 0, 9.5], [-1137, 1131, 0, 10.5], [-1178, 1090, 1, 6]];
// ---- ölçü, renk, tabela (tip proje) ----
const AD = '14 NİSAN', TUR = 'ORTAOKULU';
const YB = 22, EN = 10.5, SUB = 1.5, KH = 3.4, SA = SUB + 4 * KH + 0.3, ORTA = SUB + 2 * KH + 0.15;
const KAHVE = '#97776f', KREM = '#e6e2d8', DAM = '#7b3b36', ALIN = '#e2ded5', TAS = '#77716a', BEYAZ = '#e8eae9', SOVE_UST = '#8c6259', MAVI = '#2a68ad', DOGRAMA = '#f1efe9';
const CIFT = [-9.36, -4.73, -0.15, 4.48, 9.01, 13.69, 18.3]; // ön yüzdeki pencere çiftlerinin ortası (u)
const PU0 = -14.4, PU1 = -7.8, PV = 14.4, KU = (PU0 + PU1) / 2; // giriş sundurması

const PL = [[-YB, EN], [YB, EN], [YB, -EN], [-YB, -EN]]; // yüz sırası: 0 batı (avlu), 1 güney ucu, 2 doğu, 3 kuzey ucu
const TABAN = { ana: PL.map(([u, v]) => W(u, v)) };
export const ONDORTNISAN_YER = [{ x: -1166, z: 1116, r: 50 }];
export const ondortnisanBos = (x, z) => icinde(x, z, KAMPUS);
export function ondortnisanVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosOndortnisan) return 0; const n = yerAc(sehir, 'ondortnisan', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, ondortnisanBos); duvarKes(sehir, ondortnisanBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, [G(0, 10.7), G(0, -3)], 5.5, 'servis', { kose: 3 }); sehir.patnosOndortnisan = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(KU, 20)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, on = [W.V[0], 0, W.V[1]];
  const L = duvarlar(B, TABAN.ana, y(-1.5), SA + 1.5, KREM, { borusuz: true });
  const ust = { stil: 1, cerceve: DOGRAMA, sove: SOVE_UST }, alt = { stil: 1, cerceve: DOGRAMA, sove: BEYAZ };
  const pen = (F, s, k) => tekPencere(B, F, s, y(SUB + k * KH + 0.9), 1.3, 1.75, k > 1 ? ust : alt);
  L.forEach((F, i) => {
    parca(B, F, 0, F.L, y(SUB), y(ORTA), KAHVE, 0.02); parca(B, F, -0.02, F.L + 0.02, y(ORTA), y(ORTA + 0.12), '#c2b68f', 0.04);
    parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(SUB), TAS, 0.06, TIP.TAS); parca(B, F, -0.05, F.L + 0.05, y(SA - 0.15), y(SA), ALIN, 0.07);
    for (const [s, yon] of [[0, 1], [F.L, -1]]) { disliKose(B, F, s, yon, y(SUB), y(ORTA), '#d5d0c6', { o: 0.05 }); disliKose(B, F, s, yon, y(ORTA + 0.12), y(SA - 0.15), '#76504a', { o: 0.05 }); }
    // yüz boyunca pencere yerleri
    const S = i % 2 ? [4.6, 6.7, 14.3, 16.4] : CIFT.flatMap((c) => { const s = (i ? -c : c) + YB; return [s - 1.03, s + 1.03]; });
    for (const s of S) for (let k = 0; k < 4; k++) { const u = s - YB; if (i === 0 && k === 0 && u > PU0 - 0.7 && u < PU1 + 0.7) continue; pen(F, s, k); }
    for (const s of S) { const u = s - YB; if (i === 0 && u > PU0 - 0.8 && u < PU1 + 1) continue; tekPencere(B, F, s, y(0.45), 1.2, 0.6, { stil: 1, cerceve: '#4a4f55', sove: '#8f8a82', o: 0.09 }); }
  });
  kirma(B, W, [-YB, -EN, YB, EN], y(SA + 0.05), 0.95, 2.7, DAM, ALIN, '#d9d4c9');
  // damın kuzey yarısındaki yükselti (fotoğrafta saçağın üstünden görünür)
  { const r = [-17, -4, -3, 4], P = [W(r[0], r[3]), W(r[2], r[3]), W(r[2], r[1]), W(r[0], r[1])]; P.forEach((a, i) => { const F = yuz(a, P[(i + 1) % 4]); parca(B, F, 0, F.L, y(SA + 0.9), y(SA + 3.4), KAHVE, 0); }); kirma(B, W, r, y(SA + 3.4), 0.5, 0.9, DAM, SOVE_UST); }

  // ---- giriş: kapı, sahanlık, merdiven, dört ayak, mavi alınlık ----
  camKapi(B, L[0], KU - 1.6 + YB, KU + 1.6 + YB, y(SUB), y(SUB + 2.8), { cerceve: '#2b3035', kanat: 0.8 });
  for (const [u0, u1] of [[PU0, PU1]]) { const F = [yuz(W(u0, EN), W(u0, PV)), yuz(W(u1, PV), W(u1, EN)), yuz(W(u0, PV), W(u1, PV))]; F.forEach((f) => parca(B, f, 0, f.L, y(-1), y(SUB), TAS, 0, TIP.TAS)); }
  cokgen(B, [q(PU0, EN, SUB), q(PU1, EN, SUB), q(PU1, PV, SUB), q(PU0, PV, SUB)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [PU0, EN - 0.05, PU1, PV + 0.01], y(SUB));
  const dip = B.Y(...W(KU, PV + 3)), mr = merdiven(B, W, { u0: PU0 + 0.4, u1: PU1 - 0.4, v0: PV, ust: y(SUB), alt: dip, bas: 0.34, h: 0.165, renk: ['#9a9791', '#92908a'], alin: '#7b7973' });
  const v2 = mr.uc + 0.3;
  for (const [u0, u1, uc] of [[PU0 - 0.05, PU0 + 0.4, PU0 + 0.17], [PU1 - 0.4, PU1 + 0.05, PU1 - 0.17]]) { prizma(B, W, [[EN, y(-1)], [v2, y(-1)], [v2, y(0.45)], [PV, y(SUB + 0.45)], [EN, y(SUB + 0.45)]], u0, u1, TAS, { tip: TIP.TAS, ust: '#b9b4aa' }); B.engel.push([...W(uc, EN), ...W(uc, v2), 0.2]); }
  for (const u of [PU0 + 0.25, PU1 - 0.25]) for (const v of [EN + 0.25, PV - 0.2]) { const p = W(u, v); B.kutu(...p, 0.2, 0.2, y(SUB), y(4.75), BEYAZ, { U: W.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.22]); }
  { const [a, b, v, h0, h1, h2] = [PU0 - 0.35, PU1 + 0.35, PV + 0.15, 4.7, 5.05, 6.95];
    for (const [p, r] of [[[a, EN], [a, v]], [[a, v], [b, v]], [[b, v], [b, EN]]]) { const F = yuz(W(...p), W(...r)); parca(B, F, 0, F.L, y(h0), y(h1), BEYAZ, 0); }
    cokgen(B, [q(a, EN, h0), q(b, EN, h0), q(b, v, h0), q(a, v, h0)], '#cfcbc2', [0, -1, 0]);
    cokgen(B, [q(a, v, h1), q(b, v, h1), q(KU, v, h2)], MAVI, on, TIP.PVC);
    for (const [u, s] of [[a, -1], [b, 1]]) { const n = [W.U[0] * s * 0.45, 0.89, W.U[1] * s * 0.45]; cokgen(B, [q(u + s * 0.25, v + 0.2, h1 - 0.02), q(KU, v + 0.2, h2 + 0.14), q(KU, EN, h2 + 0.14), q(u + s * 0.25, EN, h1 - 0.02)], DAM, n, TIP.SAC); B.boru(q(u, v + 0.04, h1), q(KU, v + 0.04, h2), 0.07, BEYAZ, { m: 4 }); }
    LEV = { F: yuz(W(KU - 2.3, v), W(KU + 2.3, v)), y: [y(h1 + 0.02), y(h1 + 0.95)] }; }
  // kapının solunda (kuzeyde) taş rampa duvarları
  for (const v of [EN + 1.3, PV - 0.3]) { prizma(B, W, [[v - 0.2, 0], [v + 0.2, 0], [v + 0.2, 1], [v - 0.2, 1]].map(([a, h]) => [a, y(h ? 0.55 : -1)]), -21, PU0 - 0.05, TAS, { tip: TIP.TAS, ust: '#b9b4aa' }); B.engel.push([...W(-21, v), ...W(PU0, v), 0.22]); }
  // bayrak direği
  { const p = W(KU + 4.6, PV + 1.2), g = B.Y(...p); B.boru([p[0], g - 0.1, p[1]], [p[0], g + 6.2, p[1]], 0.04, '#c9ccce', { m: 4 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.08]); }
  // ---- güney ucundaki küçük sundurmalı kapı ----
  { const F = L[1]; camKapi(B, F, 4.9, 6.5, y(SUB), y(SUB + 2.4), { cerceve: '#2b3035', kanat: 0.8, o: 0.1 }); basamak(B, F, 5.7, 1.7, 1.6, y(SUB), ['#9a9791', '#92908a']);
    for (const v of [7.2, 2.4]) { const p = W(YB + 1.75, v), g = B.Y(...p); B.kutu(...p, 0.16, 0.16, g - 0.3, y(4.5), BEYAZ, { U: W.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.18]); }
    B.kutu(...W(YB + 1.1, 4.8), 1.1, 2.8, y(4.5), y(4.8), ALIN, { U: W.U, alt: true }); B.kutu(...W(YB + 1.1, 4.8), 1.2, 2.9, y(4.8), y(5), DAM, { U: W.U }); }
}

function avlu(B) {
  const T = { duvar: '#8a857b', ust: '#aca699', dh: 0.9, kal: 0.3, h: 1.75, demir: '#3a3f44', adim: 3.2, ince: false };
  tel(B, [G(3.35, 0), ...[5, 4, 3, 2, 1, 0].map((i) => KAMPUS[i]), G(-3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#8a857b', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.2, -0.45)); kanat(B, G(-6.2, -0.45), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10]);
}

const levhalar = () => [
  { F: LEV.F, s: [0.2, 4.4], y: LEV.y, o: 0.04, px: [640, 140], isiksiz: true, ciz: (g, w, h) => { dolgu(g, MAVI, 0, 0, w, h); yazi(g, AD, w / 2, 52, 50, '#ffffff', { en: w - 220 }); yazi(g, TUR, w / 2, 124, 72, '#ffffff', { en: w - 30 }); } },
  { F: LEV.F, s: [1.9, 2.7], y: [LEV.y[1] + 0.02, LEV.y[1] + 0.5], o: 0.04, px: [128, 80], isiksiz: true, ciz: (g, w, h) => { dolgu(g, MAVI, 0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.beginPath(); g.arc(w / 2, h / 2, 30, 0, 7); g.stroke(); } },
];
export const ondortnisanKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_ondortnisan', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_ondortnisan', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const ONDORTNISAN_OLCU = { TABAN, YURU: [[G(0, -3), W(KU, 22), W(KU, 17), W(KU, 12)], [W(KU, 22), W(8, 18)]] };
