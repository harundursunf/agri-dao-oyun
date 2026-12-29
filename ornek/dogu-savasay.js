// A Takımı Savaş Ay Anadolu Lisesi (Doğubayazıt, Ahmedihani Mah. Doğan Sk. 13): sarı duvarlı, kırmızı girişli, iki ucunda doğuya kanatlı iki katlı okul (kodla çizim).
//   SAVASAY_YER | savasayVeri(sehir): dunyaKur'dan önce | savasayBos(x, z) | savasayKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun doğu avludan çekilmiş cephe fotoğrafı (iletisim/kurumlar/foto-dogubayazit/savasay.jpg); yer, taban, kanatlar uydudan (Bing ve Esri, ±2 m).
// TAHMİN: batı, kuzey ve güney dış yüzler (ön cephenin düzeniyle çizildi), güney kanadın kırmızı köşesi, bahçe duvarı, araba kapısının yeri, bodrum pencereleri; kat ve subasman boyu fotoğraftan.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, ladin, doguMi, yuvarla, yolEkle, duvarKes, korkuluk } from './okul-ortak.js';

const O = [-3057.55, -3491.55], ACI = 256, W = cerceve(O, ACI), UST = [0, 1, 0]; // u kuzeye (fotoğrafta sağa), v doğuya (avluya)
const G = cerceve(W(-10, 25.2), ACI); // doğu duvarındaki araba kapısı, +v dışarıya
const SARI = '#bfa061', KIRMIZI = '#8e4339', KREM = '#d8cfb4', DAM = '#8c3f37', ALIN = '#57332f', TAS = '#77726a', KOYU = '#1f2226', SARIKENAR = '#c9b16a';
const SUB = 2.1, KH = 3.4, SA = 9.1; // subasman (zemin kat döşemesi), kat, saçak altı
const PL = [[-36.5, 12], [-17.5, 12], [-17.5, -2.5], [17.5, -2.5], [17.5, 11.5], [36.5, 11.5], [36.5, -18], [-36.5, -18]];
const TERAS = [-5.6, -2.5, 5.6, 1.8], MU = 4.2;
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, TERAS) };
const KAMPUS = [W(-39.2, -19.2), W(39.2, -19.2), W(39.2, 22.2), W(22, 25.4), W(-39.2, 25.4)];
const AVLU = [W(-38.6, 11.8), W(-17.4, 11.8), W(-17.4, -2.6), W(19, -2.6), W(19, 24.8), W(-38.6, 24.8)];
const YOL = [[-3026.1, -3489.1], G(0, -3)];
const AGAC = [...[[8.6, 4.2], [11.8, 3.4]].map(([u, v]) => [...W(u, v), 1, 4.4]), ...[21, 27, 33].map((u, i) => [...W(u, 21.4), 2, 4.2 + (i % 2) * 0.6]), ...[25, 32].map((u) => [...W(u, 16), 3, 3.4])];
export const SAVASAY_YER = [{ x: -3060, z: -3492, r: 65 }];
export const savasayBos = (x, z) => x > -3115 && x < -3005 && z > -3550 && z < -3435 && icinde(x, z, KAMPUS);
export function savasayVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguSavasay) return 0; const n = yerAc(sehir, 'savasay', TABAN, { sil: [W(0, -10)], temiz: [KAMPUS] }); duvarAyikla(sehir, savasayBos); duvarKes(sehir, savasayBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => a.map((v) => Math.round(v * 100) / 100)));
  yolEkle(sehir, YOL, 5.5, 'toprak', { kose: 3 }); sehir.doguSavasay = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 9)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(SUB), SA - SUB, SARI, { borusuz: true });
  const pen = { stil: 1, sove: '#e8e6e0' }, iz = { ...pen, kat: 2, kh: KH, P: 2.3, w: 1.25, h: 1.75, alt: 0.9 };
  L.forEach((F, i) => {
    parca(B, F, 0, F.L, y(SUB), y(SUB + 0.56), SARI, 0.008); parca(B, F, 0, F.L, y(-1), y(SUB), SARI, 0.02); parca(B, F, -0.04, F.L + 0.04, y(-1), y(0.35), TAS, 0.05, TIP.TAS);
    // kanatların doğu ucundaki kırmızı köşe: kanadın avlu yüzünün sonu ve doğu yüzünün yanı
    const kose = i === 3 ? [F.L - 4.8, F.L] : i === 4 ? [0, 3.4] : i === 1 ? [0, 4.2] : i === 0 ? [F.L - 3.4, F.L] : null;
    if (kose) { parca(B, F, ...kose, y(0.35), y(SUB + 0.56), KIRMIZI, 0.03); pano(B, F, ...kose, y(SUB + 0.56), y(SA), KIRMIZI, 0.014); }
    const n = i === 1 || i === 3 ? Math.floor((F.L - 0.6) / 2.3) : Math.floor(F.L / 2.3), pay = (F.L - n * 2.3) / 2;
    // ön yüzde sundurmanın altı: kapıların yerinde zemin kat penceresi yok
    izgara(B, F, { ...iz, n, pay, atla: (s, k) => i === 2 && !k && s - 17.5 > -5.6 && s - 17.5 < 0.6 });
    for (let j = 0; j < n; j += 2) { const s = pay + 2.3 * (j + 0.5); if (i === 2 && Math.abs(s - 17.5) < 6.5) continue; tekPencere(B, F, s, y(0.85), 1.1, 0.6, pen); }
  });
  // kanadın köşesindeki yağmur borusu
  if (ince) for (const [F, s] of [[L[3], L[3].L - 4.9], [L[1], 4.3]]) { const p = F.P(s, 0, 0.1); B.boru([p[0], y(0.3), p[2]], [p[0], y(SA - 0.1), p[2]], 0.06, '#cfd2d0', { m: 5 }); }
  // sağ iç köşedeki küçük kırmızı balkon
  { const F = yuz(W(13.6, -1.3), W(17.5, -1.3)); parca(B, F, 0, F.L, y(4.75), y(5.75), KIRMIZI, 0); const K = yuz(W(13.6, -2.5), W(13.6, -1.3)); parca(B, K, 0, K.L, y(4.75), y(5.75), KIRMIZI, 0); cokgen(B, [q(13.6, -2.5, 5.75), q(17.5, -2.5, 5.75), q(17.5, -1.3, 5.75), q(13.6, -1.3, 5.75)], KREM, UST); cokgen(B, [q(13.6, -2.5, 4.75), q(17.5, -2.5, 4.75), q(17.5, -1.3, 4.75), q(13.6, -1.3, 4.75)], '#8d8a83', [0, -1, 0]); }

  // ---- sundurma: kaide, sahanlık, beş kırmızı ayak, üstü korkuluklu teras ----
  const [a, c, b, d] = TERAS, V = d, ON = yuz(W(a, V), W(b, V));
  for (const F of [yuz(W(a, c), W(a, V)), yuz(W(b, V), W(b, c))]) { parca(B, F, 0, F.L, y(-1), y(SUB), KIRMIZI, 0); B.engel.push([...F.a, ...F.b, 0.15]); }
  for (const [s0, s1] of [[0, -MU - a], [MU - a, b - a]]) { parca(B, ON, s0, s1, y(-1), y(SUB), KIRMIZI, 0); B.engel.push([...W(a + s0, V - 0.1), ...W(a + s1, V - 0.1), 0.12]); }
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, V, SUB), q(a, V, SUB)], '#bfb8a8', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, V + 0.01], y(SUB));
  for (const u of [-5.2, -2.6, 0, 2.6, 5.2]) { B.kutu(...W(u, V - 0.35), 0.3, 0.3, y(SUB), y(4.95), KIRMIZI, { U: W.U, ust: false }); B.engel.push([...W(u, V - 0.35), ...W(u + 0.01, V - 0.35), 0.3]); }
  const bv = V + 0.05; // kiriş
  { const F = yuz(W(a, bv), W(b, bv)); parca(B, F, 0, F.L, y(4.9), y(5.85), KIRMIZI, 0); LEV = { F, y: [y(4.82), y(6.02)] }; }
  for (const F of [yuz(W(a, c), W(a, bv)), yuz(W(b, bv), W(b, c))]) parca(B, F, 0, F.L, y(4.9), y(5.85), KIRMIZI, 0);
  cokgen(B, [q(a, c, 4.9), q(b, c, 4.9), q(b, bv, 4.9), q(a, bv, 4.9)], '#c9c5bb', [0, -1, 0]); cokgen(B, [q(a, c, 5.85), q(b, c, 5.85), q(b, bv, 5.85), q(a, bv, 5.85)], '#8a837a', UST);
  korkuluk(B, [q(a + 0.08, c + 0.1, 5.85), q(a + 0.08, bv - 0.1, 5.85), q(b - 0.08, bv - 0.1, 5.85), q(b - 0.08, c + 0.1, 5.85)], { h: 0.95, renk: '#202326', adim: ince ? 0.7 : 3, bar: ince ? [0.18, 0.72, 0.95] : [0.95], engel: false });
  // siyah camlı iki kapı
  { const F = L[2]; for (const u of [-3.9, -1.3]) { const s = u + 17.5; camKapi(B, F, s - 0.85, s + 0.85, y(SUB), y(SUB + 2.75), { cerceve: '#22262a', kanat: 0.85, o: 0.06 }); parca(B, F, s - 0.85, s + 0.85, y(SUB), y(SUB + 1.1), KOYU, 0.08, TIP.PVC); if (ince) { parca(B, F, s - 0.03, s + 0.03, y(SUB), y(SUB + 2.75), KOYU, 0.09, TIP.PVC); for (const h of [1.95, 2.75]) parca(B, F, s - 0.9, s + 0.9, y(SUB + h - 0.04), y(SUB + h + 0.04), KOYU, 0.09, TIP.PVC); } } }
  // geniş merdiven ve iki yanındaki eğik kırmızı duvarlar
  const dip = B.Y(...W(0, 6.5)), m = merdiven(B, W, { u0: -MU, u1: MU, v0: V, ust: y(SUB), alt: dip, bas: 0.36, h: 0.165, renk: ['#c9c0aa', '#bfb6a0'], alin: '#a89e88' }), son = m.uc + 0.35;
  for (const t of [-1, 1]) { const u0 = t < 0 ? -MU - 0.45 : MU, u1 = u0 + 0.45; prizma(B, W, [[V - 0.02, dip - 0.6], [son + 0.2, dip - 0.6], [son + 0.2, dip + 0.55], [V - 0.02, y(SUB + 0.6)]], u0, u1, KIRMIZI, { ust: KREM }); B.engel.push([...W((u0 + u1) / 2, V), ...W((u0 + u1) / 2, son + 0.2), 0.22]); }

  // ---- çatı ----
  [[-36.5, -18, 36.5, -2.5], [-36.5, -18, -17.5, 12], [17.5, -18, 36.5, 11.5]].forEach((r, i) => kirma(B, W, r, y(SA + 0.24 + i * 0.015), 0.65, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.65) * 0.3, DAM, ALIN));
  B.kutu(...W(3, -10), 0.45, 0.45, y(SA), y(SA + 3.4), '#8d8880', { U: W.U, ustRenk: '#3d3a38' });
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: KIRMIZI, ust: SARIKENAR, dh: 0.9, kal: 0.24, h: 1.7, demir: '#2f3336', adim: 3.2, ince: false };
  tel(B, [G(-3.35, 0), W(-39, 25.2), W(-39, -19), W(39, -19), W(39, 22), W(22, 25.2), G(3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2, KIRMIZI, { U: G.U }); B.kutu(...p, 0.32, 0.32, g + 2, g + 2.12, SARIKENAR, { U: G.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.3, -0.45), { h: 1.7, demir: '#2f3336' }); kanat(B, G(-6.3, -0.45), G(-3.45, -0.32), { h: 1.7, demir: '#2f3336' }); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10], 0.36, '#84796a');
  // merdivenin iki yanındaki alçak kırmızı bahçe duvarları (sarı kapaklı)
  for (const P of [[[-4.9, 6.9], [-7.6, 8.2], [-12.5, 6.2], [-17.2, 6.2]], [[-6.2, 1], [-7.6, 4.6], [-12.5, 3.6]], [[4.9, 6.4], [7, 5.6], [9.6, 6.6], [12.2, 5.6], [14.8, 6.6], [17.2, 5.8]]]) for (let i = 1; i < P.length; i++) { const p = W(...P[i - 1]), r = W(...P[i]); B.duvar(p, r, 0.55, 0.26, KIRMIZI, { ust: SARIKENAR }); B.engel.push([...p, ...r, 0.14]); }
  ladin(B, W(-8, 5.2), 6.6); B.engel.push([...W(-8, 5.2), ...W(-7.99, 5.2), 0.5]); if (ince) ladin(B, W(-13, 4.4), 2.6);
  // mavi çöp kovası
  { const p = W(-14.5, 8.6), g = B.Y(...p); B.boru([p[0], g + 0.35, p[1]], [p[0], g + 1, p[1]], 0.24, '#2d4a3c', { m: ince ? 8 : 5 }); B.kutu(...p, 0.04, 0.3, g - 0.1, g + 1.2, '#1f4f9c', { U: W.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
  // bayrak direği ve kaidesi
  { const p = W(8, 5), g = B.Y(...p); B.kutu(...p, 0.55, 0.55, g - 0.2, g + 0.7, '#d9d4c6', { U: W.U }); bayrak(B, p, 7.8, 0.9, 2.9); B.engel.push([...p, p[0] + 0.01, p[1], 0.75]); }
}

const levhalar = () => [
  { F: LEV.F, s: [4.2, 8.2], y: LEV.y, o: 0.06, px: [640, 192], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#eef0ee', 0, 0, w, h); g.strokeStyle = '#55606a'; g.lineWidth = 5; g.beginPath(); g.arc(76, h / 2, 54, 0, 7); g.stroke(); g.beginPath(); g.arc(76, h / 2, 40, 0, 7); g.stroke(); const r = '#17191c'; yazi(g, 'AĞRI-DOĞUBAYAZIT', 386, 36, 34, r, { en: w - 165 }); yazi(g, 'A TAKIMI SAVAŞ AY', 386, 96, 60, r, { en: w - 160 }); yazi(g, 'ANADOLU LİSESİ', 386, 156, 58, r, { en: w - 165 }); } },
  { F: LEV.F, s: [8.45, 10.4], y: [LEV.y[0] + 0.08, LEV.y[1] - 0.2], o: 0.06, px: [256, 128], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#e9ebe9', 0, 0, w, h); g.fillStyle = '#8a9096'; for (let i = 0; i < 4; i++) g.fillRect(24, 34 + i * 20, w - 48 - (i % 2) * 40, 6); } },
];
export const savasayKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_savasay', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_savasay', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const SAVASAY_OLCU = { TABAN, YURU: [[G(0, -8), W(-1.3, 10), W(-1.3, -1.4)], [W(-1.3, -0.8), W(3.9, -0.8), W(3.9, 0.2)], [W(-1.3, 10), W(-25, 18), W(-32, 18)], [W(-1.3, 10), W(15, 14), W(24, 18)]] };
