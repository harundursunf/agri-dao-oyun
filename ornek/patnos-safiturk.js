// Şehit Kaymakam Muhammed Fatih Safitürk Ortaokulu (Patnos, Menderes Bulvarı): taş bodrum üstünde dört katlı; alt iki kat kiremit-tuğla, üst iki kat krem, vişne-kahve dam (kodla çizim).
//   SAFITURK_YER | safiturkVeri(sehir): dunyaKur'dan önce | safiturkBos(x, z) | safiturkKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: karlı günde çekilmiş cephe fotoğrafı (iletisim/kurumlar/foto-patnos/safiturk.jpg, 15.03.2022); yer, eksen ve taban uydudan ve oyundaki bina kutusundan (±3 m).
// TAHMİN: fotoğraftaki uzun yüzün kuzeydeki avluya baktığı, arka ve doğu yüzler, kat ve merdiven ölçüleri, bahçe duvarı, araba kapısının yeri, tabeladaki satır düzeni.
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, disliKose, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-591.5, -300.7], ACI = 206, W = cerceve(O, ACI), UST = [0, 1, 0]; // u batıya (fotoğrafta sağa), v kuzeye (avluya)
const G = cerceve(W(2, 30.6), ACI); // kuzey duvarındaki araba kapısı, +v bulvara
const TUGLA = '#94573c', KREM = '#d9cfa8', DAM = '#6a3a32', ALIN = '#54332b', TAS = '#7d7466', KOSE = '#d6cfbd', BEYAZ = '#e8eae9', KAHVE = '#6b3f30';
const SUB = 1.6, KH = 3.2, ARA = SUB + 2 * KH, SA = SUB + 4 * KH + 0.1; // zemin döşemesi, kat, tuğla sınırı, saçak altı
const PL = [[-19.5, 10.5], [19.5, 10.5], [19.5, -10.5], [-19.5, -10.5]]; // yüz sırası: 0 kuzey (avlu), 1 batı ucu, 2 güney, 3 doğu ucu
const ON = [-19.3, 10.5, -13.3, 13.8], YAN = [19.5, 2.4, 22.6, 9]; // iki giriş sahanlığı
const TABAN = { ana: PL.map(([u, v]) => W(u, v)) };
const KAMPUS = [W(-23, -11.6), W(25, -11.6), W(25, 29.4), W(-23, 31.8)];
const AVLU = [W(-22.6, 10.3), W(24.6, 10.3), W(24.6, 28.8), W(-22.6, 31.2)];
const YOL = [G(0, 11.5), G(0, -3)];
const AGAC = [[-19, 28.8, 0, 8], [-12, 28.5, 1, 5], [18, 27.3, 0, 9], [22, 24, 1, 5.5]].map(([u, v, t, h]) => [...W(u, v), t, h]);
export const SAFITURK_YER = [{ x: -588, z: -310, r: 36 }];
export const safiturkBos = (x, z) => icinde(x, z, KAMPUS);
export function safiturkVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosSafiturk) return 0; const n = yerAc(sehir, 'safiturk', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, safiturkBos); duvarKes(sehir, safiturkBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => a.map((v) => Math.round(v * 100) / 100)));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 4 }); sehir.patnosSafiturk = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 16)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(-1.5), SA + 1.5, KREM, { borusuz: true });
  const cam = (F, s, k) => tekPencere(B, F, s, y(SUB + k * KH + 0.95), 1.25, 1.65, { stil: 1, cerceve: BEYAZ, sove: k < 2 ? BEYAZ : KAHVE });
  L.forEach((F, i) => {
    parca(B, F, 0, F.L, y(SUB - 0.1), y(ARA + 0.15), TUGLA, 0.02); parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(SUB - 0.1), TAS, 0.055, TIP.TAS); parca(B, F, -0.05, F.L + 0.05, y(SA - 0.18), y(SA), ALIN, 0.06);
    const [n, P] = i % 2 === 0 ? [14, 2.62] : [6, 3.2], pay = (F.L - n * P) / 2;
    for (let j = 0; j < n; j++) { const s = pay + P * (j + 0.5);
      for (let k = 0; k < 4; k++) if (!(k === 0 && ((i === 0 && s < 6.4) || (i === 1 && s < 8.6)))) cam(F, s, k);
      if (j % 2 === 0 && !(i === 0 && s < 6.6) && !(i === 1 && s < 9)) { parca(B, F, s - 0.55, s + 0.55, y(0.45), y(1.15), BEYAZ, 0.08); parca(B, F, s - 0.47, s + 0.47, y(0.52), y(1.08), '#20272e', 0.095); } }
    // köşe taşları
    disliKose(B, F, 0.02, 1, y(SUB - 0.1), y(SA - 0.18), KOSE); disliKose(B, F, F.L - 0.02, -1, y(SUB - 0.1), y(SA - 0.18), KOSE);
  });
  kirma(B, W, [-19.5, -10.5, 19.5, 10.5], y(SA + 0.05), 0.95, 3.1, DAM, ALIN, '#6a463a');

  // ---- iki giriş: sahanlık, tuğla ayaklar, düz sundurma, kuzeye inen merdiven ----
  const giris = ([a, c, b, d], MU, ayak) => {
    const dip = B.Y(...W((MU[0] + MU[1]) / 2, d + 3.5));
    cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#a9a59c', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
    for (const [p, r] of [[[a, c], [a, d]], [[b, d], [b, c]], [[a, d], [MU[0], d]], [[MU[1], d], [b, d]]]) { const F = yuz(W(...p), W(...r)); if (F.L < 0.15 || (p[0] === r[0] && p[0] === 19.5)) continue; parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.12]); }
    const m = merdiven(B, W, { u0: MU[0], u1: MU[1], v0: d, ust: y(SUB), alt: dip, bas: 0.33, h: 0.165, renk: ['#8e8b84', '#84817a'], alin: '#6d6a64' }), son = m.uc + 0.2;
    for (const [u0, u1] of [[MU[0] - 0.35, MU[0]], [MU[1], MU[1] + 0.35]]) { prizma(B, W, [[d - 0.02, dip - 0.6], [son, dip - 0.6], [son, dip + 0.45], [d - 0.02, y(SUB + 0.45)]], u0, u1, TAS, { tip: TIP.TAS, ust: '#c4c1b8' }); B.engel.push([...W((u0 + u1) / 2, d), ...W((u0 + u1) / 2, son), 0.18]); }
    for (const [u, v] of ayak) { B.kutu(...W(u, v), 0.3, 0.3, y(SUB), y(SUB + 2.85), TUGLA, { U: W.U, ust: false }); B.engel.push([...W(u, v), ...W(u + 0.01, v), 0.32]); }
    const x0 = a === 19.5 ? a : a - 0.35, x1 = b + 0.35, v0 = c, v1 = d + 0.3;
    for (const [p, r] of [[[x0, v1], [x1, v1]], [[x1, v1], [x1, v0]], [[x0, v0], [x0, v1]]]) { const F = yuz(W(...p), W(...r)); parca(B, F, 0, F.L, y(SUB + 2.85), y(SUB + 3.45), ALIN, 0); }
    cokgen(B, [q(x0, v0, SUB + 3.45), q(x1, v0, SUB + 3.45), q(x1, v1, SUB + 3.45), q(x0, v1, SUB + 3.45)], DAM, UST); cokgen(B, [q(x0, v0, SUB + 2.85), q(x1, v0, SUB + 2.85), q(x1, v1, SUB + 2.85), q(x0, v1, SUB + 2.85)], '#cfc6ae', [0, -1, 0]);
    return yuz(W(x0, v1), W(x1, v1));
  };
  // doğu ucunda (fotoğrafta solda) tabelalı ana giriş
  const F0 = giris(ON, [-17.6, -14.6], [[-19, 13.5], [-13.6, 13.5]]);
  LEV = { F: F0, y: [y(SUB + 2.88), y(SUB + 4.45)] };
  camKapi(B, L[0], 2.2, 4.2, y(SUB), y(SUB + 2.55), { cerceve: '#33383d', kanat: 1 }); parca(B, L[0], 2.15, 4.25, y(SUB + 2.55), y(SUB + 2.7), BEYAZ, 0.07);
  // batı ucundaki ikinci giriş
  giris(YAN, [19.8, 22.3], [[22.25, 2.8], [22.25, 8.65]]);
  camKapi(B, L[1], 3.4, 5.4, y(SUB), y(SUB + 2.55), { cerceve: '#33383d', kanat: 1 });
  if (ince) for (const [u, v] of [[-19.62, -6], [19.62, -6]]) B.boru(q(u, v, 0.2), q(u, v, SA - 0.1), 0.06, '#c4c7c5', { m: 5 });
}

function avlu(B) {
  const T = { duvar: '#b6ad9b', ust: '#cfc8b8', dh: 0.8, kal: 0.28, h: 1.8, demir: '#3a3f44', adim: 3.2, ince: false };
  tel(B, [G(-3.35, 0), W(-23, 31.8), W(-23, -11.6), W(25, -11.6), W(25, 29.4), G(3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.15, '#b6ad9b', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.3, -0.45)); kanat(B, G(-6.3, -0.45), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10]);
  // bayrak direği (fotoğrafta ana girişin yanında)
  { const p = W(-10.8, 15.5); bayrak(B, p, 5.6, 0.7, 0.3); B.engel.push([...p, p[0] + 0.01, p[1], 0.75]); }
}

const levhalar = () => [
  { F: LEV.F, s: [0.7, LEV.F.L - 0.7], y: LEV.y, o: 0.05, px: [640, 192], isiksiz: true, ciz: (g, w, h) => { g.fillStyle = '#1f63ad'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.38); g.lineTo(w / 2, 0); g.lineTo(w, h * 0.38); g.lineTo(w, h); g.fill(); g.strokeStyle = '#eef0f2'; g.lineWidth = 5; g.beginPath(); g.arc(w / 2, 36, 22, 0, 7); g.stroke(); const r = '#f4f5f6'; yazi(g, 'ŞEHİT KAYMAKAM', w / 2, 84, 38, r, { en: w - 40 }); yazi(g, 'MUHAMMED FATİH SAFİTÜRK', w / 2, 126, 44, r, { en: w - 30 }); yazi(g, 'ORTAOKULU', w / 2, 168, 40, r, { en: w - 40 }); } },
];
export const safiturkKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_safiturk', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_safiturk', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const SAFITURK_OLCU = { TABAN, YURU: [[W(-16, 25), W(-16, 18), W(-16.2, 12), W(-16.2, 11)], [W(-16, 22), W(21, 20), W(21, 13), W(21, 7), W(20.3, 5.5)], [G(0, -8), W(-16, 22)]] };
