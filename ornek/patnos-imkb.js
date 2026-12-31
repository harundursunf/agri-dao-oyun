// İMKB İlkokulu ve Ortaokulu (Patnos, Serhat Mah.): açık lila-gri beş sütunlu orta blok, yay alınlıkta ay-yıldız, gri kanatlar, iki merdivenli camekân giriş (kodla çizim).
//   IMKB_YER | imkbVeri(sehir): dunyaKur'dan önce | imkbBos(x, z) | imkbKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: avludan karşıdan çekilmiş fotoğraf (iletisim/kurumlar/foto-patnos/imkb.jpg); yer, taban ve avlu duvarı uydudan (Esri 2025, Bing) ve oyundaki bina kutusundan (±4 m).
// TAHMİN: kuzeydoğu (arka) yüz ile iki uç yüz, kanatların fotoğrafta görünmeyen uçları, güneydoğu çıkıntısı, ölçüler, avlu duvarının biçimi, araba kapısının yeri ve kulübe, toprak yol.
import { bolumKur, cerceve, yuz, yuzler, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, TIP, yerAc, duvarAyikla, bayrak } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, kulube, rampa, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-404.7, -1624], ACI = 40, W = cerceve(O, ACI), UST = [0, 1, 0]; // u güneydoğuya (fotoğrafta sağa), v güneybatıya (avluya)
const G = cerceve([-448.86, -1607.4], 100.6); // batı köşedeki araba kapısı, +v dışarı (toprak yola)
const LILA = '#d0cdd2', GRI = '#b2b4b9', DERZ = '#d2d3d6', BORDO = '#73303b', AK = '#d6d4d2', DAM = '#8a3f38', AHSAP = '#59403a', BETON = '#8f8d87', CERCEVE = '#e8eae9';
const SUB = 1.8, SA = 15.4;
// yüz sırası: 0 kuzeybatı kanadı, 1 basamak, 2 orta blok, 3 basamak, 4 güneydoğu kanadı, 5 çıkıntı yanı, 6 uç blok, 7 güneydoğu ucu, 8 arka, 9 kuzeybatı ucu
const PL = [[-27, 8], [-10, 8], [-10, 10], [10, 10], [10, 8], [19, 8], [19, 12], [27, 12], [27, -9], [-27, -9]];
const GIRIS = [-13.5, 14.5];
const TABAN = { ana: PL.map(([u, v]) => W(u, v)) };
const DUVAR = [[-428.3, -1673.9], [-376.4, -1632], [-351, -1610.7], [-368.6, -1583.9], [-402.9, -1585], [-417.9, -1565.7], [-434.3, -1577.9], [-435.7, -1594.6], [-450, -1601.4]];
const KAMPUS = [DUVAR[0], DUVAR[1], DUVAR[2], DUVAR[3], DUVAR[4], DUVAR[5], DUVAR[6], DUVAR[7], DUVAR[8], [-447.6, -1614.3], [-439, -1655.7]];
const AVLU = [W(-27, 7.8), [-447, -1613], [-449.4, -1602], [-435.6, -1595], [-434.1, -1578.4], [-418, -1566.4], [-403, -1585.3], [-384, -1585.5], W(27, 11.8), W(19, 11.8), W(19, 7.8)];
const YOL = [[-457, -1593], [-456.5, -1602.5], [-452.8, -1608.1], G(0, -3)];
export const IMKB_YER = [{ x: -404, z: -1620, r: 58 }];
export const imkbBos = (x, z) => icinde(x, z, KAMPUS);
export function imkbVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!patnosMi(sehir) || sehir.patnosImkb) return 0; const n = yerAc(sehir, 'imkb', TABAN, { sil: ['g-kuzey-3-311'], temiz: [KAMPUS] }); duvarAyikla(sehir, imkbBos); duvarKes(sehir, imkbBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter((a) => !imkbBos(a[0], a[1]));
  yolEkle(sehir, YOL, 5, 'toprak', { kose: 3 }); sehir.patnosImkb = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 18)), y = (h) => zt + h, ince = !B.mobil, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; };
  const L = duvarlar(B, PL.map(([u, v]) => W(u, v)), y(-1.5), SA + 1.5, LILA, { borusuz: true });
  const pen = { stil: 1, cerceve: CERCEVE, sove: CERCEVE };
  const gen = (F, s, c) => tekPencere(B, F, s, y(c - 0.9), 3, 1.8, pen), dar = (F, s, c) => tekPencere(B, F, s, y(c - 0.9), 1.15, 1.8, pen), KAT = [3.6, 7, 10.3, 13.6];
  L.forEach((F, i) => {
    if (i !== 2 && i !== 1 && i !== 3) parca(B, F, 0, F.L, y(SUB), y(SA - 0.02), GRI, 0.018);
    parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(2.4), BORDO, 0.028);
    parca(B, F, -0.04, F.L + 0.04, y(SA - 0.3), y(SA), i >= 1 && i <= 3 ? LILA : AHSAP, 0.06);
    if (ince && i !== 1 && i !== 2 && i !== 3) for (const h of [5.3, 8.65, 12]) parca(B, F, 0, F.L, y(h), y(h + 0.07), DERZ, 0.032);
  });
  // orta blok: dar–geniş–dar–geniş–dar, altında ak panolar ve bodrum pencereleri
  { const F = L[2];
    for (const u of [-7.8, -0.2, 7.9]) { parca(B, F, u + 9.4, u + 10.6, y(1.25), y(2.4), AK, 0.04); for (const c of KAT) dar(F, u + 10, c); }
    for (const u of [-4.1, 3.9]) { parca(B, F, u + 9.3, u + 10.7, y(1.25), y(2.4), AK, 0.04); for (const c of KAT) gen(F, u + 10, c); tekPencere(B, F, u + 10, y(0.3), 2.4, 0.65, pen); } }
  // kanatlar (u değerleri); giriş saçağının arkasında zemin penceresi yok
  const kanatPen = (F, s, u) => { for (const c of KAT) if (c > 4 || GIRIS.every((g) => Math.abs(u - g) > 3.2)) dar(F, s, c); };
  for (const u of [-24.4, -20.6, -16.6, -11.8]) kanatPen(L[0], u + 27, u);
  for (const u of [12.2, 16.8]) kanatPen(L[4], u - 10, u);
  for (const u of [21.3, 24.7]) kanatPen(L[6], u - 19, u);
  for (let u = -23; u <= 23; u += 5.75) for (const c of KAT) dar(L[8], 27 - u, c);
  for (const [i, S] of [[7, [5, 10.5, 16]], [9, [4.5, 12.5]]]) for (const s of S) for (const c of KAT) dar(L[i], s, c);

  kirma(B, W, [-27, -9, -10.6, 8], y(SA), 0.6, 2.3, DAM, AHSAP);
  kirma(B, W, [10.6, -9, 19, 8], y(SA), 0.6, 2.3, DAM, AHSAP);
  kirma(B, W, [19, -9, 27, 12], y(SA + 0.06), 0.6, 2.2, DAM, AHSAP);
  kirma(B, W, [-10, -8.8, 10, 9.2], y(SA + 0.12), 0.2, 2, DAM, AHSAP);

  // ---- yay alınlık ve ay-yıldız ----
  const YAY = [[-10, 17.7], [-7, 17.95], [-3.5, 18.6], [0, 18.9], [3.5, 18.6], [7, 17.95], [10, 17.7]];
  for (let i = 1; i < YAY.length; i++) { const [a, ha] = YAY[i - 1], [b, hb] = YAY[i];
    for (const [v, yon] of [[10, 1], [9.5, -1]]) cokgen(B, [q(a, v, SA), q(b, v, SA), q(b, v, hb), q(a, v, ha)], LILA, [W.V[0] * yon, 0, W.V[1] * yon]);
    cokgen(B, [q(a, 10.06, ha), q(b, 10.06, hb), q(b, 9.45, hb), q(a, 9.45, ha)], AK, UST); parca(B, yuz(W(a, 10), W(b, 10)), 0, Math.hypot(b - a, 0), y(Math.min(ha, hb) - 0.14), y(Math.min(ha, hb)), AK, 0.05); }
  for (const s of [-1, 1]) cokgen(B, [q(10 * s, 10, SA), q(10 * s, 9.5, SA), q(10 * s, 9.5, 17.7), q(10 * s, 10, 17.7)], LILA, [W.U[0] * s, 0, W.U[1] * s]);
  { const c = 17.25, V = [W.V[0], 0, W.V[1]], n = ince ? 20 : 12, p = (u, h, o) => q(u, 10 + o, h), cember = (u0, r, o, renk) => cokgen(B, Array.from({ length: n }, (_, i) => p(u0 + r * Math.cos((i / n) * 6.2832), c + r * Math.sin((i / n) * 6.2832), o)), renk, V);
    cember(0, 1.25, 0.07, '#8f2a30'); cember(-0.2, 0.68, 0.09, '#e4e0da'); cember(0.0, 0.55, 0.11, '#8f2a30');
    const yk = (k, r) => [0.52 + r * Math.cos(Math.PI + (k * Math.PI) / 5), c + r * Math.sin(Math.PI + (k * Math.PI) / 5)];
    for (let k = 0; k < 10; k += 2) cokgen(B, [[0.52, c], yk(k - 1, 0.15), yk(k, 0.38), yk(k + 1, 0.15)].map(([u, h]) => p(u, h, 0.12)), '#e4e0da', V); }

  // ---- iki giriş: sahanlık, renkli camekân, saçak, merdiven ----
  const RENK = ['#3f7d5a', '#2f5f93', '#a4433c', '#b99a3e', '#c9cdd0', '#c9cdd0'];
  for (const g of GIRIS) {
    const F = yuz(W(g - 2.4, 8), W(g + 2.4, 8));
    parca(B, F, 0, F.L, y(SUB), y(4.7), CERCEVE, 0.04);
    for (let i = 0; i < (ince ? 8 : 4); i++) for (let j = 0; j < 4; j++) { const d = ince ? 0.42 : 0.84, s = 0.1 + i * d; parca(B, F, s, s + d - 0.08, y(SUB + 0.12 + j * 0.69), y(SUB + 0.73 + j * 0.69), RENK[(i * 5 + j * 3 + (g > 0 ? 1 : 0)) % RENK.length], 0.055); }
    camKapi(B, F, 3.5, 4.7, y(SUB), y(SUB + 2.4), { cerceve: '#2c3236', kanat: 0.6, o: 0.08 });
    const [a, b] = [g - 2.6, g + 2.6], v1 = 10.8;
    for (const [p, r] of [[[a, v1], [b, v1]], [[b, v1], [b, 8]], [[a, 8], [a, v1]]]) { const S = yuz(W(...p), W(...r)); parca(B, S, -0.04, S.L + 0.04, y(4.7), y(5.05), AK, 0); parca(B, S, 0, S.L, y(-1), y(SUB), BETON, 0); }
    kirma(B, W, [a + 0.3, 8.1, b - 0.3, v1 - 0.3], y(5.1), 0.35, 0.75, DAM, AHSAP, AK);
    for (const u of [a + 0.14, b - 0.14]) { const p = W(u, v1 - 0.14); B.kutu(...p, 0.08, 0.08, y(SUB), y(4.75), AK, { U: W.U, ust: false }); }
    cokgen(B, [q(a, 8, SUB), q(b, 8, SUB), q(b, v1, SUB), q(a, v1, SUB)], '#9b9892', UST, TIP.MERMER); yuruAlan(B, W, [a, 7.95, b, v1 + 0.01], y(SUB));
    const dip = B.Y(...W(g, 14)), M = merdiven(B, W, { u0: a, u1: b, v0: v1, ust: y(SUB), alt: dip, bas: 0.32, h: 0.165, renk: ['#8c8a85', '#85837e'], alin: '#6f6d69' });
    // yan bordo duvarlar, üstünde ak kapak
    for (const [u0, u1] of [[a - 0.28, a], [b, b + 0.28]]) { const N = [[v1 - 0.4, y(-1)], [M.uc + 0.3, y(-1)], [M.uc + 0.3, y(0.75)], [v1 - 0.4, y(SUB + 0.85)]]; prizma(B, W, N, u0, u1, BORDO, { ust: AK }); B.engel.push([...W((u0 + u1) / 2, 8), ...W((u0 + u1) / 2, M.uc + 0.3), 0.14]); parca(B, yuz(W(u0, v1 - 0.4), W(u1, v1 - 0.4)), 0, 0.28, y(SUB), y(SUB + 0.85), BORDO, 0); prizma(B, W, [[8, y(-1)], [v1 - 0.4, y(-1)], [v1 - 0.4, y(SUB + 0.85)], [8, y(SUB + 0.85)]], u0, u1, BORDO, { ust: AK }); }
  }
  bayrak(B, W(-2.8, 15), 8.5, 1.1, 0.7);
  LEV = { F: yuz(W(-10, 10), W(10, 10)), y: [y(4.68), y(5.9)] };
}

function avlu(B) {
  const T = { duvar: '#8f8a7e', ust: '#aaa598', dh: 1.0, kal: 0.3, h: 1.75, demir: '#3a3f44', adim: 3.2, ince: false };
  tel(B, [G(3.3, 0), ...[...DUVAR].reverse(), [-439, -1655.7], [-447.6, -1614.3], G(-3.3, 0)], T);
  for (const s of [-3.3, 3.3]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#8f8a7e', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(5.9, -0.45)); kanat(B, G(-5.9, -0.45), G(-3.45, -0.32)); rampa(B, G, [-2.5, 2.5, -2.8, -5.5, -10], 0.36, '#84796a');
  kulube(B, cerceve([-444.6, -1615.8], 100.6), [-1.4, -1.4, 1.4, 1.4], { duvar: '#d5d3cd', dam: '#8e9093', sacak: '#6a6c6e', h: 2.4, yuk: 0.5 });
}

const levhalar = () => [0, 1].map((k) => ({ F: LEV.F, s: k ? [10.05, 13.25] : [6.8, 10], y: LEV.y, o: 0.09, px: [512, 196], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#4a9ba6', 0, 0, w, h); g.strokeStyle = '#eef0ee'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.beginPath(); g.arc(70, h / 2, 48, 0, 7); g.stroke(); g.beginPath(); g.arc(70, h / 2, 32, 0, 7); g.stroke(); yazi(g, 'İMKB', 315, 90, 82, '#ffffff', { en: w - 150 }); yazi(g, k ? 'ORTAOKULU' : 'İLKOKULU', 315, 168, 66, '#ffffff', { en: w - 150 }); } }));
export const imkbKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('patnos_imkb', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'patnos_imkb', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const IMKB_OLCU = { TABAN, YURU: [[W(0, 30), W(-13.5, 20), W(-13.5, 9.6)], [W(0, 30), W(14.5, 20), W(14.5, 9.6)], [[-452.8, -1608.1], [-440, -1606], W(0, 30)]] };
