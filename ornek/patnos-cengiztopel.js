// Cengiz Topel İlkokulu (Patnos, merkez): taş bodrum üstünde üç katlı iki kanat, ortada üçgen alınlıklı dört katlı çıkma, gri duvarda yeşil-turkuaz düşey şeritler (kodla çizim).
//   CENGIZTOPEL_YER | cengiztopelVeri(sehir): dunyaKur'dan önce | cengiztopelBos(x, z) | cengiztopelKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun kuzeyden yüksekten çekilmiş fotoğrafı (iletisim/kurumlar/foto-patnos/cengiztopel.jpg); yer ve taban uydudan (Bing ve Esri, ±2 m). Araba kapısı ve avlu yolu oyundaki "1390" servis yolu.
// TAHMİN: güney ve iki uç yüz (ön cephenin düzeniyle), kat boyu, merdiven ve sundurma ölçüleri, avlu duvarının yeri, ikinci pota.
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, korkuluk, patnosMi, yuvarla, duvarKes } from './okul-ortak.js';

const O = [-250.5, -31.25], ACI = 197, W = cerceve(O, ACI), UST = [0, 1, 0]; // u batıya (fotoğrafta sağa), v kuzeye (avluya)
const GRI = '#b7bbbd', KOYUGRI = '#777b81', DAM = '#8c3f3c', ALIN = '#77332f', TAS = '#8e8a80', TURKUAZ = '#1f7a72', LACI = '#2b4670', YESIL = '#6f9c6a', ACIK = '#8fbcc4', CERCEVE = '#e8eae9';
const SUB = 1.9, KH = 3.3, SA = SUB + 3 * KH + 0.15, CH = SUB + 4 * KH + 0.15; // bodrum üstü döşeme, kat, kanat ve çıkma saçağı
const PL = [[-27, 9], [-9, 9], [-9, 10.5], [9, 10.5], [9, 9], [27, 9], [27, -9], [-27, -9]];
const TERAS = [-7, 10.5, 0, 12.5];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: [W(-7, 10.5), W(0, 10.5), W(0, 12.5), W(-7, 12.5)] };
const KAMPUS = [W(-27, -9.3), W(28.6, -9.3), W(28.6, 9), W(26.8, 23.5), W(26.8, 33.3), W(-26.4, 33.3), W(-26.4, 9), W(-27, 9)];
const AVLU = [W(-26.2, 8.8), W(28.2, 8.8), W(26.6, 25), W(-26.2, 25)];
const AGAC = [[-23, 31, 1, 5], [20, 31.5, 1, 4.6]].map(([u, v, t, h]) => [...W(u, v), t, h]);
export const CENGIZTOPEL_YER = [{ x: -248, z: -44, r: 42 }];
export const cengiztopelBos = (x, z) => icinde(x, z, KAMPUS);
export function cengiztopelVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosCengiztopel) return 0; const n = yerAc(sehir, 'cengiztopel', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, cengiztopelBos); duvarKes(sehir, cengiztopelBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC.map((a) => a.map((v) => Math.round(v * 100) / 100)));
  sehir.patnosCengiztopel = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 14)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const dort = (r, h) => duvarlar(B, r.map(([u, v]) => W(u, v)), y(-1.5), h + 1.5, GRI, { borusuz: true });
  const D = dort([[-27, 9], [-9, 9], [-9, -9], [-27, -9]], SA), Bt = dort([[9, 9], [27, 9], [27, -9], [9, -9]], SA), C = dort([[-9, 10.5], [9, 10.5], [9, -9], [-9, -9]], CH);
  const pen = { stil: 1, cerceve: CERCEVE, sove: CERCEVE };
  const cam = (F, s, k) => tekPencere(B, F, s, y(SUB + k * KH + 0.95), 0.9, 1.75, pen);
  // bir yüzün bodrumu (taş, küçük pencereli), alt kat koyu kuşağı ve saçak silmesi
  const kusak = (F, a, b, ust) => { parca(B, F, a, b, y(SUB + KH + 0.85) - 0, y(SUB + KH + 0.95), CERCEVE, 0.05); parca(B, F, a, b, y(SUB - 0.1), y(SUB + KH + 0.85), KOYUGRI, 0.022); parca(B, F, a, b, y(-1.5), y(SUB - 0.1), TAS, 0.06, TIP.TAS); parca(B, F, a, b, y(ust - 0.22), y(ust), ALIN, 0.09); };
  const bodrum = (F, list) => { for (const s of list) { parca(B, F, s - 0.55, s + 0.55, y(0.65), y(1.45), CERCEVE, 0.085); parca(B, F, s - 0.45, s + 0.45, y(0.73), y(1.37), '#1e252c', 0.1); } };
  const serit = (F, s, en, renk, ust) => parca(B, F, s - en / 2, s + en / 2, y(SUB - 0.1), y(ust - 0.22), renk, 0.075);
  // kanatlar: ön yüzde üç şerit arasında üçerli pencere. F.s soldan (fotoğrafta) sağa
  const onKanat = (F, ser) => { const L = F.L; kusak(F, 0, L, SA); const sinir = [0, ...ser.map(([s]) => s * L), L]; for (let g = 0; g < sinir.length - 1; g++) { const a = sinir[g] + (g ? 0.5 : 0.2), b = sinir[g + 1] - (g < sinir.length - 2 ? 0.5 : 0.2), n = 3, p = (b - a) / n; for (let i = 0; i < n; i++) { const s = a + p * (i + 0.5); for (let k = 0; k < 3; k++) cam(F, s, k); if (i !== 1) bodrum(F, [s]); } } for (const [s, renk] of ser) serit(F, s * L, 0.85, renk, SA); };
  onKanat(D[0], [[0.24, ACIK], [0.52, YESIL], [0.78, YESIL]]);
  onKanat(Bt[0], [[0.22, YESIL], [0.46, YESIL], [0.72, ACIK]]);
  // dış yüzler: uçlar ve arka (TAHMİN)
  for (const [F, n] of [[D[2], 8], [D[3], 7], [Bt[1], 7], [Bt[2], 8]]) { kusak(F, 0, F.L, SA); const p = F.L / n; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) cam(F, p * (i + 0.5), k); }
  for (const F of [D[1], Bt[3]]) kusak(F, 0, 0.1, SA);
  // ---- orta çıkma ----
  { const F = C[0], L = F.L; kusak(F, 0, L, CH);
    for (const s of [3.2, 8.3, 13.6]) for (const t of [-0.72, 0.72]) for (let k = 0; k < 4; k++) { if (k === 0 && s < 10) continue; cam(F, s + t, k); }
    bodrum(F, [10, 12.5, 15]);
    serit(F, 0.95, 1.3, TURKUAZ, CH - 2.9); serit(F, 16.3, 1.6, TURKUAZ, CH - 2.9); serit(F, 5.7, 0.5, LACI, CH - 2.9); serit(F, 10.9, 0.7, LACI, CH - 2.9);
    // giriş kapısı: merdiven sahanlığında
    camKapi(B, F, 5.5 - 1.1, 5.5 + 1.1, y(SUB), y(SUB + 2.7), { cerceve: '#53575c', kanat: 1.1 });
    LEV = { bayrak: { F, s: [6.9, 9.7], y: [y(SUB + KH + 1.2), y(SUB + 2.75 * KH + 0.6)] } };
    // alınlık: üçgen duvar ve dört yuvarlak pencere
    const tepe = CH + 3.5;
    cokgen(B, [F.P(0, y(CH), 0.02), F.P(L, y(CH), 0.02), F.P(L / 2, y(tepe), 0.02)], GRI, F.n);
    const daire = (s, h, r, o, renk) => cokgen(B, Array.from({ length: ince ? 14 : 8 }, (_, i) => { const a = (i / (ince ? 14 : 8)) * Math.PI * 2; return F.P(s + Math.cos(a) * r, y(h) + Math.sin(a) * r, o); }), renk, F.n);
    for (const s of [3.8, 7.1, 10.3, 13.9]) { const h = CH + (s < 5 || s > 12 ? 0.55 : 1.05); daire(s, h, 0.66, 0.04, CERCEVE); daire(s, h, 0.52, 0.06, '#27313c'); if (ince) { parca(B, F, s - 0.025, s + 0.025, y(h - 0.52), y(h + 0.52), CERCEVE, 0.075); parca(B, F, s - 0.52, s + 0.52, y(h - 0.025), y(h + 0.025), CERCEVE, 0.08); } }
    const A = C[2]; cokgen(B, [A.P(0, y(CH), 0.02), A.P(A.L, y(CH), 0.02), A.P(A.L / 2, y(tepe), 0.02)], GRI, A.n);
    for (const [G, n] of [[C[1], 8], [C[3], 8]]) { parca(B, G, 0, G.L, y(CH - 0.22), y(CH), ALIN, 0.05); tekPencere(B, G, 1.5, y(SUB + 3 * KH + 0.95), 0.9, 1.75, pen); }
    parca(B, A, 0, A.L, y(-1.5), y(SUB - 0.1), TAS, 0.06, TIP.TAS); for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) cam(A, (A.L / 8) * (i + 0.5), k);
    // beşik dam: iki yüzey, alın tahtaları
    for (const t of [-1, 1]) { cokgen(B, [q(t * 9.6, 11.1, CH - 0.05), q(t * 9.6, -9.6, CH - 0.05), q(0, -9.6, tepe + 0.25), q(0, 11.1, tepe + 0.25)], DAM, [W.U[0] * t * 0.36, 0.93, W.U[1] * t * 0.36]);
      for (const v of [11.1, -9.6]) cokgen(B, [q(t * 9.6, v, CH - 0.45), q(0, v, tepe - 0.15), q(0, v, tepe + 0.25), q(t * 9.6, v, CH - 0.05)], ALIN, [W.V[0] * Math.sign(v), 0, W.V[1] * Math.sign(v)]); } }
  // kanat damları ve üçgen çatı pencereleri
  for (const [r, us] of [[[-27, -9, -9.3, 9], [-20, -14]], [[9.3, -9, 27, 9], [14, 20]]]) { kirma(B, W, r, y(SA + 0.05), 0.6, 2.4, DAM, ALIN);
    for (const u of us) { const F = yuz(W(u - 1, 8.4), W(u + 1, 8.4)); cokgen(B, [F.P(0, y(SA + 0.5)), F.P(2, y(SA + 0.5)), F.P(1, y(SA + 1.7))], '#d8d9d6', F.n); for (const t of [-1, 1]) cokgen(B, [q(u + t * 1.2, 8.6, SA + 0.45), q(u, 8.6, SA + 1.85), q(u, 5, SA + 1.85), q(u + t * 1.2, 5, SA + 0.45)], DAM, [W.U[0] * t * 0.7, 0.7, W.U[1] * t * 0.7]); } }

  // ---- sahanlık, merdiven, sundurma ----
  const [a, c, b, d] = TERAS;
  for (const F of [yuz(W(a, c), W(a, d)), yuz(W(b, d), W(b, c))]) { parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...F.a, ...F.b, 0.15]); }
  const MU = [-6.4, -0.6];
  for (const [u0, u1] of [[a, MU[0]], [MU[1], b]]) { const F = yuz(W(u0, d), W(u1, d)); parca(B, F, 0, F.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...W(u0, d - 0.1), ...W(u1, d - 0.1), 0.12]); }
  cokgen(B, [q(a, c, SUB), q(b, c, SUB), q(b, d, SUB), q(a, d, SUB)], '#a9a8a4', UST, TIP.MERMER); yuruAlan(B, W, [a, c - 0.05, b, d + 0.01], y(SUB));
  const dip = B.Y(...W(-3.5, 17)), m = merdiven(B, W, { u0: MU[0], u1: MU[1], v0: d, ust: y(SUB), alt: dip, bas: 0.34, h: 0.165, renk: ['#a7a9a8', '#9b9d9c'], alin: '#85878a' }), son = m.uc + 0.2;
  for (const t of [-1, 1]) { const u0 = t < 0 ? MU[0] - 0.4 : MU[1], u1 = u0 + 0.4; prizma(B, W, [[d - 0.02, dip - 0.6], [son, dip - 0.6], [son, dip + 0.5], [d - 0.02, y(SUB + 0.45)]], u0, u1, TAS, { tip: TIP.TAS, ust: '#c4c1b8' }); B.engel.push([...W((u0 + u1) / 2, d), ...W((u0 + u1) / 2, son), 0.2]);
    const k = t < 0 ? MU[0] - 0.2 : MU[1] + 0.2, p0 = q(k, d, SUB + 1.35), p1 = W(k, son - 0.2), p1y = [p1[0], dip + 1.35, p1[1]]; B.boru(p0, p1y, 0.04, '#d5d8da', { m: 4 }); B.boru(q(k, d, SUB + 0.4), p0, 0.04, '#d5d8da', { m: 4 }); B.boru([p1[0], dip + 0.45, p1[1]], p1y, 0.04, '#d5d8da', { m: 4 }); }
  korkuluk(B, [q(a + 0.15, c + 0.2, SUB), q(a + 0.15, d - 0.15, SUB)], { h: 1, renk: '#5b6166', engel: false }); korkuluk(B, [q(b - 0.15, d - 0.15, SUB), q(b - 0.15, c + 0.2, SUB)], { h: 1, renk: '#5b6166', engel: false });
  // kırmızı direkli sundurma
  const DH = SUB + 3.1, vs = son - 0.45;
  for (const [u, v] of [[-7.1, d - 0.25], [0.1, d - 0.25], [-7.1, vs], [0.1, vs]]) { const p = W(u, v); B.boru([p[0], B.Y(...p) - 0.3, p[1]], [p[0], y(DH), p[1]], 0.09, '#8b332e', { m: 6 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.12]); }
  for (const [u0, u1, v1, h] of [[-7.5, 0.5, vs + 0.35, DH], [-6.2, -0.8, 13.6, DH + 1.15]]) { const r = [q(u0, 10.5, h + 0.55), q(u1, 10.5, h + 0.55), q(u1, v1, h + 0.1), q(u0, v1, h + 0.1)]; cokgen(B, r, DAM, [0, 1, 0]); cokgen(B, r.map((p) => [p[0], p[1] - 0.06, p[2]]), '#6d2f2b', [0, -1, 0]); const F = yuz(W(u0, v1), W(u1, v1)); parca(B, F, 0, F.L, y(h - 0.05), y(h + 0.1), '#8b332e', 0.01); }
  { const F = yuz(W(-7.2, vs + 0.4), W(-1.2, vs + 0.4)); LEV.ad = { F, s: [0, 6], y: [y(DH - 0.75), y(DH - 0.02)] }; }
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#c2b9a4', ust: '#d6cfbe', dh: 0.9, kal: 0.3, h: 1.75, demir: '#3a4146', adim: 3, ince: false };
  tel(B, [W(28.3, 9.3), W(26.9, 22.6)], T);
  tel(B, [W(26.8, 33), W(-26.2, 33), W(-26.2, 9.3), W(-27, 9.2)], T);
  for (const v of [22.8, 32.7]) { const p = W(26.8, v), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.2, '#c2b9a4', { U: W.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  // basket potaları
  for (const [u, v] of ince ? [[15, 12], [-21, 12]] : [[15, 12]]) { const p = W(u, v), g = B.Y(...p), F = yuz(W(u - 0.9, v + 0.45), W(u + 0.9, v + 0.45)); B.boru([p[0], g - 0.2, p[1]], [p[0], g + 3.1, p[1]], 0.08, '#8b332e', { m: 6 }); const a = W(u, v + 0.45); B.kutu(...a, 0.9, 0.03, g + 2.75, g + 3.85, '#e9ebe9', { U: W.U, alt: true }); parca(B, F, 0.62, 1.18, g + 3.0, g + 3.4, '#b5452f', 0.05); B.engel.push([...p, p[0] + 0.01, p[1], 0.15]); }
  // bayrak direği
  { const p = W(1.2, vsDirek), g = B.Y(...p); bayrak(B, p, 6.2, 0.7, 2.8); B.engel.push([...p, p[0] + 0.01, p[1], 0.75]); }
}
const vsDirek = 15.5;

const levhalar = () => [
  { ...LEV.ad, o: 0.04, px: [768, 96], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#f1f2ef', 0, 0, w, h); dolgu(g, '#2f86c4', 0, 0, 56, h); dolgu(g, '#2f86c4', w - 56, 0, 56, h); g.strokeStyle = '#2f86c4'; g.lineWidth = 8; g.strokeRect(0, 0, w, h); yazi(g, 'CENGİZ TOPEL İLKOKULU', w / 2, h / 2 + 3, 62, '#16213c', { en: w - 140 }); } },
  { ...LEV.bayrak, o: 0.13, px: [192, 320], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#c4202c', 0, 0, w, h); g.fillStyle = '#f7f4f2'; g.beginPath(); g.arc(w / 2, h * 0.42, 48, 0, 7); g.fill(); g.fillStyle = '#c4202c'; g.beginPath(); g.arc(w / 2, h * 0.455, 39, 0, 7); g.fill(); g.fillStyle = '#f7f4f2'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5 + Math.PI, r = i % 2 ? 9 : 23; g[i ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * r, h * 0.66 + Math.sin(a) * r); } g.fill(); } },
];
export const cengiztopelKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_cengiztopel', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_cengiztopel', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const CENGIZTOPEL_OLCU = { TABAN, YURU: [[W(-3.5, 23), W(-3.5, 17.5), W(-3.5, 11.5), W(-3.5, 10.9)], [W(-3.5, 21), W(18, 16)], [W(-3.5, 21), W(-20, 16)]] };
