// Gazi İlkokulu (Doğubayazıt, Büyük Ağrı Mah. orta): üç katlı, kırık beyaz duvarlı, kırmızı zemin katlı ve düşey kırmızı bantlı, beyaz sac damlı okul (kodla çizim).
//   GAZI_YER | gaziVeri(sehir): dunyaKur'dan önce | gaziBos(x, z) | gaziKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan yan yüz fotoğrafı (iletisim/kurumlar/foto-dogubayazit/ucuncu/gazi.jpg); yer ve taban oyun haritası ile uydudan (Esri, ±2 m).
// TAHMİN: güneybatı (ön), güneydoğu ve kuzeydoğu yüzler (görünen yüzün düzeniyle çizildi), girişin biçimi (fotoğrafta uzakta, sade saçak), araba kapısının yeri, avlu duvarı ve resimleri, bayrak ve bank yeri.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, doguMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-6066.7, -4128.2], W = cerceve(O, 124.6), UST = [0, 1, 0]; // u güneybatıya, v kuzeybatıya (avluya)
const G = cerceve([-6094.5, -4121.4], 31); // güneybatı duvarındaki araba kapısı, +v dışarıya (sokağa)
const BEYAZ = '#d3d4c8', KIRMIZI = '#93312c', DAM = '#c3c7c4', ALIN = '#555a55', MAVI = '#2f6c9a', CAM = '#e8eae9';
const SUB = 0.6, KH = 3.2, SA = SUB + 3 * KH + 0.1;
const PL = [[-18, 9.5], [18, 9.5], [18, -9.5], [-18, -9.5]];
const T1 = [-17.4, 9.5, -14, 11.2];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, T1) };
const KAMPUS = [W(-21, 30.5), W(22.1, 30.5), W(19.4, -11), W(-21, -11)];
const AVLU = [W(-20.6, 30), W(21.6, 30), W(19.1, -10.5), W(-20.6, -10.5)];
const YOL = [[-6096.8, -4117.4], G(0, -3)];
export const GAZI_YER = [{ x: -6072, z: -4132, r: 42 }];
export const gaziBos = (x, z) => x > -6125 && x < -6020 && z > -4190 && z < -4080 && icinde(x, z, KAMPUS);
export function gaziVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguGazi) return 0; const n = yerAc(sehir, 'gazi', TABAN, { sil: [W(0, 0)], temiz: [KAMPUS] }); duvarAyikla(sehir, gaziBos); duvarKes(sehir, gaziBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); sehir.mahalleAgac = (sehir.mahalleAgac ?? []).filter((a) => !gaziBos(a[0], a[1]));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 2 }); sehir.doguGazi = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 13)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(SUB), SA - SUB, BEYAZ, { borusuz: true });
  const pen = { stil: 1, sove: CAM, cerceve: CAM }, iz = { ...pen, kat: 3, kh: KH, w: 1.35, h: 1.75, alt: 0.85 };
  L.forEach((F, i) => {
    const n = i % 2 ? 9 : 18, P = 1.92, pay = (F.L - n * P) / 2;
    // kırmızı zemin kat ve subasman; üst katlarda her üç gözden biri düşey kırmızı bant
    pano(B, F, 0, F.L, y(SUB), y(SUB + KH), KIRMIZI, 0.012);
    parca(B, F, -0.03, F.L + 0.03, y(-1), y(SUB + 0.04), KIRMIZI, 0.04);
    for (let j = 2; j < n; j += 3) { const s = pay + P * (j + 0.5); pano(B, F, s - 0.68, s + 0.68, y(SUB + KH), y(SA), KIRMIZI, 0.014); }
    izgara(B, F, { ...iz, n, P, pay, atla: (s, k) => (i === 0 && !k && s < 4) || (k > 0 && Math.round((s - pay) / P - 0.5) % 3 === 2) });
    // zemin pencerelerinin beyaz demir parmaklığı
    if (ince) for (let j = i ? 0 : 2; j < n; j++) { const s = pay + P * (j + 0.5), y0 = y(SUB + 0.85), y1 = y(SUB + 2.6); for (const d of [-0.34, 0.34]) parca(B, F, s + d - 0.018, s + d + 0.018, y0, y1, CAM, 0.1, TIP.METAL); for (const h of [0.45, 1.2]) parca(B, F, s - 0.68, s + 0.68, y0 + h, y0 + h + 0.035, CAM, 0.11, TIP.METAL); }
  });

  // ---- kuzeydoğu uçtaki giriş: sahanlık, basamaklar, mavi kapı, kırmızı eğik saçak ----
  const [a, c, b, d] = T1;
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#aaa59a', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  for (const F of [yuz(W(a, c), W(a, d)), yuz(W(b, d), W(b, c))]) { parca(B, F, 0, F.L, y(-0.6), y(SUB), KIRMIZI, 0); B.engel.push([...F.a, ...F.b, 0.1]); }
  merdiven(B, W, { u0: a, u1: b, v0: d, ust: y(SUB), alt: B.Y(...W(-15.7, 12.4)), bas: 0.34, h: 0.17, renk: ['#aaa59a', '#9f9a90'], alin: '#85817a' });
  { const F = L[0], s = -15.7 + 18; camKapi(B, F, s - 0.9, s + 0.9, y(SUB), y(SUB + 2.5), { cerceve: MAVI, kanat: 0.9, o: 0.07 }); parca(B, F, s - 0.9, s + 0.9, y(SUB), y(SUB + 1.1), MAVI, 0.09, TIP.PVC); }
  cokgen(B, [q(a - 0.2, c, SUB + 3.15), q(b + 0.2, c, SUB + 3.15), q(b + 0.2, d + 0.3, SUB + 2.75), q(a - 0.2, d + 0.3, SUB + 2.75)], KIRMIZI, [W.V[0] * 0.2, 0.98, W.V[1] * 0.2], TIP.SAC);
  cokgen(B, [q(a - 0.2, c, SUB + 3.1), q(b + 0.2, c, SUB + 3.1), q(b + 0.2, d + 0.3, SUB + 2.7), q(a - 0.2, d + 0.3, SUB + 2.7)], '#7a2a26', [0, -1, 0]);
  for (const u of [a, b]) B.boru(q(u, c, SUB + 2.1), q(u, d, SUB + 2.75), 0.045, MAVI, { m: 4 });
  LEV = { F: L[0], y: [y(SUB + 3.3), y(SUB + 3.95)] };

  // ---- beyaz sac dam ----
  kirma(B, W, [-18, -9.5, 18, 9.5], y(SA + 0.24), 0.7, 2.9, DAM, ALIN);
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#c9d3da', ust: '#8fa6b8', dh: 1.5, kal: 0.26, h: 1.5, adim: 3.2, ince: false };
  tel(B, [G(3.6, 0), W(19.4, -11), W(-21, -11), W(-21, 30.5), W(22.1, 30.5), G(-3.6, 0)], T);
  for (const s of [-3.6, 3.6]) { const p = G(s, 0), h = B.Y(...p); B.kutu(...p, 0.25, 0.25, h - 0.5, h + 1.9, '#8fa6b8', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.7, -0.32), G(6.3, -0.45), { h: 1.6, demir: MAVI }); kanat(B, G(-6.3, -0.45), G(-3.7, -0.32), { h: 1.6, demir: MAVI }); rampa(B, G, [-3, 3, -2.8, -5.75, -10]);
  // kuzeydoğu duvarındaki renkli yuvarlaklar
  if (ince) { const F = yuz(W(-20.84, 26), W(-20.84, 14)), R = ['#c94a3c', '#e0a63a', '#4c9a58', '#3b78b5', '#d9c33f']; for (let i = 0; i < 9; i++) { const s = 2 + i * 0.55, h = B.Y(...W(-20.8, 20)) + 0.55 + Math.sin(i * 0.8) * 0.25; cokgen(B, Array.from({ length: 7 }, (_, k) => F.P(s + Math.cos(k * 0.898) * 0.3, h + Math.sin(k * 0.898) * 0.3, 0.02)), R[i % 5], F.n); } }
  // banklar (kuzeydoğu duvarı önünde)
  for (const v of [13, 19, 25]) { const p = W(-20.1, v), h = B.Y(...p); B.kutu(...p, 0.25, 0.9, h + 0.4, h + 0.47, '#4a3c32', { U: W.U }); if (ince) for (const t of [-0.7, 0.7]) B.kutu(...W(-20.1, v + t), 0.2, 0.05, h - 0.1, h + 0.4, '#2c2f31', { U: W.U, ust: false }); B.engel.push([...W(-20.1, v - 0.8), ...W(-20.1, v + 0.8), 0.3]); }
  // bayrak direği
  { const p = W(-17, 24), h = B.Y(...p); B.kutu(...p, 0.3, 0.3, h - 0.2, h + 0.25, '#bdb6a8', { U: W.U }); bayrak(B, p, 8, 0.8, 1.8); B.engel.push([...p, p[0] + 0.01, p[1], 0.4]); }
}

const levhalar = () => [
  { F: LEV.F, s: [0.7, 3.9], y: LEV.y, o: 0.07, px: [640, 128], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#2b6391', 0, 0, w, h); yazi(g, 'GAZİ İLKOKULU', w / 2, h / 2 + 2, 76, '#f0f2f0', { en: w - 40 }); } },
];
export const gaziKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_gazi', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_gazi', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const GAZI_OLCU = { TABAN, YURU: [[G(0, -8), W(-8, 18), W(-15.7, 16), W(-15.7, 10.4)]] };
