// İshakpaşa Ortaokulu (Doğubayazıt, Sevgi Sk. 1–3): altı mor-kahve üstü beyaz, taş subasmanlı, dört katlı uzun okul; güneydoğusunda mavi duvarlı avlu (kodla çizim).
//   ISHAKORTA_YER | ishakortaVeri(sehir): dunyaKur'dan önce | ishakortaBos(x, z) | ishakortaKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: iletisim/kurumlar/foto-dogubayazit/ishakorta.jpg (uç köşe ve giriş), ishakorta-avlu.jpg (avlu); yer, eksen, taban uydudan (Bing ve Esri; çatı yana kaymış, ±4 m).
// TAHMİN: kuzeybatı (sokak) ve kuzeydoğu yüzleri (ön cephenin düzeniyle), pencere sayısı, uçtaki yükselti, küçük yan girişin yeri, araba kapısı (498. sokak), avlu sınırı, pota ve file yeri.
import { bolumKur, cerceve, dunya, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, kanat, rampa, doguMi, yuvarla, yolEkle, duvarKes, korkuluk } from './okul-ortak.js';

const O = [-4866, -3147], ACI = 308.3, W = cerceve(O, ACI), UST = [0, 1, 0]; // u kuzeydoğuya, v güneydoğuya (avluya)
const G = cerceve([-4840, -3167.5], 191.3); // kuzeydeki araba kapısı, +v sokağa
const Y = cerceve(W(-34, -0.5), ACI + 90); // güneybatı uçtaki küçük giriş, +v dışarıya
const MOR = '#573a3d', BEYAZ = '#cbc8c3', DAM = '#4a2d30', ALIN = '#3d2628', TAS = '#77736c', SIYAH = '#202326', MAVI = '#47678a', DIREK = '#8d9296';
const SUB = 1.5, KH = 3.3, ORTA = SUB + 2 * KH, SA = SUB + 4 * KH; // subasman, kat, renk sınırı, saçak altı
const PL = [[-34, 7], [26, 7], [26, -8], [-34, -8]];
const TERAS = [-29, 7, -12, 9.5], YTERAS = [-2.2, 0, 2.2, 1.5];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, TERAS), terasYan: dunya(Y, YTERAS) };
const KAMPUS = [W(-39, -10), W(-39, 6), [-4862, -3118], [-4840, -3118], [-4839.5, -3125], [-4832.5, -3126], [-4832.5, -3145], [-4835, -3166.5], [-4843.1, -3168.1], [-4856, -3172.5], W(-34, -10)];
const AVLU = [W(-34, 6.8), W(25.5, 6.8), [-4842.5, -3167], [-4836, -3166], [-4833.2, -3145], [-4833.2, -3126.6], [-4840.5, -3124], [-4841, -3119], [-4861, -3119]];
const YOL = [G(0, 6.6), G(0, -4)];
export const ISHAKORTA_YER = [{ x: -4864, z: -3144, r: 48 }];
export const ishakortaBos = (x, z) => x > -4905 && x < -4828 && z > -3176 && z < -3108 && icinde(x, z, KAMPUS);
export function ishakortaVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguIshakorta) return 0; const n = yerAc(sehir, 'ishakorta', TABAN, { sil: [W(0, -1)], temiz: [KAMPUS] }); duvarAyikla(sehir, ishakortaBos); duvarKes(sehir, ishakortaBos);
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter((a) => !ishakortaBos(a[0], a[1]));
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.doguIshakorta = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(-10, 14)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const P = PL.map(([u, v]) => W(u, v));
  // duvar örgüsü zemine kadar iner: alt blok 3 cm dışarıda durur ki üstteki beyazla çakışmasın
  const PA = [[-34.03, 7.03], [26.03, 7.03], [26.03, -8.03], [-34.03, -8.03]].map(([u, v]) => W(u, v));
  const A = duvarlar(B, PA, y(SUB), ORTA - SUB, MOR, { borusuz: true }), C = duvarlar(B, P, y(ORTA), SA - ORTA, BEYAZ, { borusuz: true });
  const iz = { stil: 1, kat: 2, kh: KH, w: 1.2, h: 1.85, alt: 0.9 };
  // yüzler: 0 avlu (GD), 1 KD uç, 2 sokak (KB), 3 GB uç; avlu yüzünde köşenin yanı penceresiz (levha)
  [[0, 3.2, 7], [1, 2.5, 0], [2, 3.2, 0], [3, 2.4, 0]].forEach(([i, ad, bos]) => {
    const F = A[i], H = C[i], n = Math.floor((F.L - bos - 0.6) / ad), pay = bos + (F.L - bos - n * ad) / 2;
    parca(B, F, 0, F.L, y(SUB), y(SUB + 0.56), MOR, 0.008); parca(B, H, 0, H.L, y(ORTA), y(ORTA + 0.56), BEYAZ, 0.008);
    parca(B, F, -0.04, F.L + 0.04, y(-1.2), y(SUB), TAS, 0.05, TIP.TAS);
    // giriş kapılarının yerinde zemin kat penceresi yok
    izgara(B, F, { ...iz, sove: '#e8eae9', P: ad, n, pay, atla: (s, k) => !k && ((i === 0 && s > 9 && s < 16) || (i === 3 && s > 5 && s < 10)) });
    izgara(B, H, { ...iz, sove: '#47302f', P: ad, n, pay });
    for (let j = 0; j < n; j += ince ? 1 : 3) { const s = pay + ad * (j + 0.5); if ((i === 0 && s < 23) || (i === 3 && s > 4 && s < 11)) continue; tekPencere(B, F, s, y(0.55), 0.95, 0.5, { stil: 1, sove: '#8a857c' }); }
  });
  // güneybatı köşenin şeridi: altta beyaz, üstte kahve
  for (const [i, s0, s1] of [[0, 0, 0.45], [3, 14.55, 15]]) { pano(B, A[i], s0, s1, y(SUB), y(ORTA), '#d6d3cd', 0.035); pano(B, C[i], s0, s1, y(ORTA), y(SA), MOR, 0.03); }

  // ---- avlu girişi: sahanlık, dört ayaklı sundurma, merdiven ----
  const [a, c, b, d] = TERAS;
  for (const [p, r] of [[[a, c], [a, d]], [[b, d], [b, c]], [[a, d], [-24.5, d]], [[-17.5, d], [b, d]]]) { const s = W(...p), t = W(...r); B.duvar(s, t, SUB + 1, 0.22, MOR, { ust: TAS }); B.engel.push([...s, ...t, 0.14]); }
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#aaa598', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  korkuluk(B, [q(-24.6, d - 0.08, SUB), q(a + 0.08, d - 0.08, SUB), q(a + 0.08, c + 0.1, SUB)], { h: 0.95, renk: SIYAH, adim: ince ? 0.9 : 3, bar: ince ? [0.5, 0.95] : [0.95], engel: false });
  korkuluk(B, [q(b - 0.08, c + 0.1, SUB), q(b - 0.08, d - 0.08, SUB), q(-17.4, d - 0.08, SUB)], { h: 0.95, renk: SIYAH, adim: ince ? 0.9 : 3, bar: ince ? [0.5, 0.95] : [0.95], engel: false });
  merdiven(B, W, { u0: -24.5, u1: -17.5, v0: d, ust: y(SUB), alt: B.Y(...W(-21, 12.5)), bas: 0.36, h: 0.165, renk: ['#a7a29a', '#9b968e'], alin: '#86817a' });
  if (ince) for (const u of [-24.4, -21, -17.6]) { const s = q(u, d, SUB + 0.9), t = q(u, d + 3.1, 0.95); B.boru(s, t, 0.035, SIYAH, { m: 4 }); B.boru(q(u, d + 3.1, 0), t, 0.035, SIYAH, { m: 4 }); }
  for (const [u, v] of [[-26, 9.1], [-22.9, 11], [-19.1, 11], [-16, 9.1]]) { B.kutu(...W(u, v), 0.24, 0.24, y(v > 9.5 ? 0 : SUB), y(SUB + 3.2), MOR, { U: W.U, ust: false }); B.engel.push([...W(u, v), ...W(u + 0.01, v), 0.25]); }
  { const u0 = -27.2, u1 = -14.8, v1 = 11.8, h = SUB + 3.2;
    cokgen(B, [q(u0, c, h), q(u1, c, h), q(u1, v1, h), q(u0, v1, h)], BEYAZ, [0, -1, 0]); cokgen(B, [q(u0, c, h + 0.75), q(u1, c, h + 0.75), q(u1, v1, h + 0.35), q(u0, v1, h + 0.35)], DAM, UST);
    for (const [s, t, hs, ht] of [[[u0, c], [u0, v1], 0.75, 0.35], [[u0, v1], [u1, v1], 0.35, 0.35], [[u1, v1], [u1, c], 0.35, 0.75]]) { const n = [(s[0] + t[0]) / 2 - (u0 + u1) / 2, (s[1] + t[1]) / 2 - (c + v1) / 2], e = W(...n), z = W(0, 0); cokgen(B, [q(...s, h), q(...t, h), q(...t, h + ht), q(...s, h + hs)], MOR, [e[0] - z[0], 0, e[1] - z[1]]); } }
  // parmaklıklı koyu giriş kapısı
  { const F = A[0], s = 12.8; camKapi(B, F, s - 1.4, s + 1.4, y(SUB), y(SUB + 2.75), { cerceve: '#22262a', kanat: 0.9, o: 0.06 }); parca(B, F, s - 1.4, s + 1.4, y(SUB), y(SUB + 0.9), SIYAH, 0.08, TIP.PVC); if (ince) for (let k = -1.2; k <= 1.21; k += 0.4) parca(B, F, s + k - 0.025, s + k + 0.025, y(SUB), y(SUB + 2.7), '#8c7a3a', 0.095, TIP.PVC); }

  // ---- güneybatı uçtaki küçük giriş: sahanlık, iki direkli sundurma ----
  { const [e0, f0, e1, f1] = YTERAS, r = (u, v, h) => { const w = Y(u, v); return [w[0], y(h), w[1]]; };
    for (const [s, t] of [[[e0, f0], [e0, f1]], [[e1, f1], [e1, f0]]]) { const p = Y(...s), k = Y(...t); B.duvar(p, k, SUB + 1, 0.2, TAS, { ust: MOR }); B.engel.push([...p, ...k, 0.12]); }
    cokgen(B, [r(e0, f0, SUB), r(e1, f0, SUB), r(e1, f1, SUB), r(e0, f1, SUB)], '#aaa598', UST, TIP.MERMER); yuruAlan(B, Y, [e0, -0.05, e1, f1 + 0.01], y(SUB));
    merdiven(B, Y, { u0: e0, u1: e1, v0: f1, ust: y(SUB), alt: B.Y(...Y(0, 3.3)), bas: 0.32, h: 0.17, renk: ['#a7a29a', '#9b968e'], alin: '#86817a' });
    for (const u of [-1.95, 1.95]) { B.kutu(...Y(u, 1.3), 0.17, 0.17, y(SUB), y(SUB + 2.95), MOR, { U: Y.U, ust: false }); B.engel.push([...Y(u, 1.3), ...Y(u + 0.01, 1.3), 0.18]); }
    B.kutu(...Y(0, 1), 2.6, 1.2, y(SUB + 2.95), y(SUB + 3.35), MOR, { U: Y.U, alt: true, ustRenk: DAM });
    camKapi(B, A[3], 6.6, 8.4, y(SUB), y(SUB + 2.5), { cerceve: '#22262a', kanat: 0.9, o: 0.06 }); }

  // ---- çatı: uzun kırma çatı, güneybatı uçta yükselen parça ----
  kirma(B, W, [-34, -8, 26, 7], y(SA + 0.2), 0.8, 2.4, DAM, ALIN, '#4d383b');
  B.kutu(...W(-29.5, -0.5), 4.5, 7.5, y(SA), y(SA + 1.5), BEYAZ, { U: W.U, ust: false });
  kirma(B, W, [-34, -8, -25, 7], y(SA + 1.55), 0.8, 2, DAM, ALIN, '#4d383b');
  for (const [u, v] of [[-6, -3], [8, 1]]) B.kutu(...W(u, v), 0.4, 0.4, y(SA + 0.6), y(SA + 3.1), '#8d8880', { U: W.U, ustRenk: '#3d3a38' });
  LEV = { F: A[0], y: [y(SUB + 2.5), y(SUB + 4.35)] };
}

function avlu(B) {
  const ince = !B.mobil, H = 2.4;
  const duvar = (p, r) => { const L = Math.hypot(r[0] - p[0], r[1] - p[1]), n = Math.max(1, Math.round(L / 4)); B.duvar(p, r, H, 0.24, MAVI, { ust: DIREK }); B.engel.push([...p, ...r, 0.14]); for (let i = 0; i <= n; i += ince ? 1 : n) { const x = p[0] + (r[0] - p[0]) * i / n, z = p[1] + (r[1] - p[1]) * i / n, g = B.Y(x, z); B.kutu(x, z, 0.17, 0.17, g - 0.3, g + H + 0.12, DIREK, { U: [(r[0] - p[0]) / L, (r[1] - p[1]) / L] }); } };
  const yol = [W(-39, 6), [-4862, -3118], [-4840, -3118], [-4839.5, -3125], [-4832.5, -3126], [-4832.5, -3145], [-4835, -3166.5], G(-3.3, 0)];
  for (let i = 1; i < yol.length; i++) duvar(yol[i - 1], yol[i]);
  duvar(G(3.3, 0), W(26, 7.15));
  kanat(B, G(3.35, -0.3), G(3.9, -3.1), { h: 1.8, demir: '#2f3336' }); kanat(B, G(-3.9, -3.1), G(-3.35, -0.3), { h: 1.8, demir: '#2f3336' }); rampa(B, G, [-2.7, 2.7, -3.8, -6.75, -11]);
  const dik = (u, v, h, r, renk) => { const p = W(u, v), g = B.Y(...p); B.boru([p[0], g - 0.2, p[1]], [p[0], g + h, p[1]], r, renk, { m: ince ? 6 : 4 }); B.engel.push([...p, p[0] + 0.01, p[1], r + 0.08]); return g; };
  // voleybol filesi direkleri ve ipleri
  for (const v of [13, 22]) dik(-4, v, 2.6, 0.06, '#dcdfdc');
  if (ince) for (const h of [2.55, 1.9]) { const p = W(-4, 13), r = W(-4, 22); B.boru([p[0], B.Y(...p) + h, p[1]], [r[0], B.Y(...r) + h, r[1]], 0.015, '#e4e4e0', { m: 3 }); }
  // basketbol potası (avlunun kuzeydoğu ucu)
  { const g = dik(11.5, 29, 3.2, 0.09, '#5a5f66'); B.kutu(...W(11.3, 29), 0.05, 0.9, g + 2.85, g + 3.9, '#d9dbd8', { U: W.U, alt: true }); B.kutu(...W(11, 29), 0.22, 0.22, g + 3.02, g + 3.07, '#b0532f', { U: W.U, alt: true }); }
  // bayrak ve aydınlatma direği (ışıksız)
  { const p = W(-9, 13); bayrak(B, p, 8.5, 0.9, 2.9); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
  { const g = dik(-8, 27, 7, 0.08, '#7c828a'); B.kutu(...W(-8, 26.6), 0.14, 0.45, g + 6.9, g + 7.1, '#565c63', { U: W.U, alt: true }); }
}

const levhalar = () => [
  { F: LEV.F, s: [1.1, 4.9], y: LEV.y, o: 0.07, px: [512, 256], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#4aaed2', 0, 0, w, h); g.strokeStyle = '#eef2f2'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); g.beginPath(); g.arc(82, h / 2 + 12, 60, 0, 7); g.stroke(); const r = '#14181c'; yazi(g, 'AĞRI-DOĞUBAYAZIT', 322, 42, 32, r, { en: w - 180 }); yazi(g, 'İSHAKPAŞA', 326, 120, 68, r, { en: w - 180 }); yazi(g, 'ORTAOKULU', 326, 198, 62, r, { en: w - 180 }); } },
];
export const ishakortaKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_ishakorta', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_ishakorta', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const ISHAKORTA_OLCU = { TABAN, YURU: [[G(0, -8), W(12, 14), W(-21, 16), W(-21, 8.2)], [W(-21, 8.2), W(-13, 8.2)], [Y(0, 7), Y(0, 0.7)]] };
