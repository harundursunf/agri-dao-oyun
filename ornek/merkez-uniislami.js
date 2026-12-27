// Ağrı İbrahim Çeçen Üniversitesi: İslami İlimler Fakültesi (ana caddenin batısı) ile ikizi Meslek Yüksekokulu (kampüsün batısı, 380 m ötede). İki yapı tek işlevle, iki yerde (kodla çizim).
//   UNIISLAMI_YER | uniislamiVeri(sehir): merkez_bati'den sonra, dunyaKur'dan önce | uniislamiBos(x, z) | uniislamiKur(zemin, { mobil }): ikisi birden (deneme)
//   UNIISLAMI: ilce.js listesine giren iki parça ({ yer, veri, bos, kur }): her yapı kendi yerine yaklaşınca ayrı kurulur, kamera dışındaki çizilmez
// Kaynak: ön cephe ve cephe düzeni vn-120 (havadan, tam karşıdan), giriş kemeri ve tabela ga-018.5 / ga-019.5, yan görünüş vn-080 ve gezi-05, kısa yüzdeki ikinci taçkapı sc-056 (kış, güneybatıdan);
//   Meslek Yüksekokulu'nun girişi, siyah tabelası, üst katın köşeli pencereleri ga-005.5–009.5; hepsi iletisim/kurumlar/foto-merkez/uni/video. Taban, bahçe yolları, otoparklar uydudan (Bing 19, dam kayması düşülerek, ±0,7 m).
//   Pencere aralığı (4,08 m) ve kat yükseklikleri vn-120'nin ölçeğinden; saçak 13,2 m (gölge ve dam kayması da 13 m veriyor).
// TAHMİN: arka cephe ve arka kapı, kuzey yüzündeki taçkapının ayrıntısı (uyduda yeri var, güneydekinin eşi çizildi), Meslek Yüksekokulu'nun yan ve arka yüzleri (eşinden), köşelerdeki desenin çizgisi. Üniversite amblemi çizilmedi: yerinde boş açık daire var.
import * as THREE from './lib/three.module.js';
import { bolumKur, cerceve, dunya, icinde, duvarlar, kirma, camKapi, parca, cokgen, duzlem, tekPencere, pano, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { kemer, kemerDolu, kemerDelik, kemerIc, kemerSerit, disKose, merdiven, korkuluk, yuruAlan, rampa, merkezMi, yuvarla, yolEkle, ladin } from './okul-ortak.js';

const UST = [0, 1, 0], ALT = [0, -1, 0];
const BEYAZ = '#ece8e3', PEMBE = '#cbb0aa', KAIDE = '#c9b2ab', DAM = '#d6dce0', SACAK = '#d9dcdd', CAM = '#22282c', PERDE = '#abb1aa', TAS = ['#a9a69e', '#a19e96'];
const H = 13, KT = 0.75, PW = 0.95, EN = 1.1, BOY = 2; // duvar boyu, giriş sahanlığı, ayak eni, pencere eni ve boyu
// ================= taban (u: ön yüz boyunca, dışarıdan bakınca sağa; v: dışarı, girişe) =================
// üçüncü değer o noktadan başlayan yüzün düzeni: göz sayısı, baştaki ve sondaki desenli köşe panosu, ayak eni
const PL = [
  [-41.2, 25, { n: 3 }], [-29.4, 25, { n: 3 }], [-29.4, 12.4, { n: 5, bas: 1.55 }], [-7.15, 12.4], [-7.15, 13.4, { orta: 1 }], [7.15, 13.4], [7.15, 12.4, { n: 5, son: 1.55 }], [29.4, 12.4, { n: 3 }], [29.4, 25, { n: 3 }],
  [41.2, 25, { n: 3 }], [41.2, 11.05, { n: 1 }], [46.1, 11.05, { kapi: 1 }], [46.1, -8.8, { n: 1 }], [41.2, -8.8, { n: 2 }], [41.2, -19.2, { n: 3 }], [27.5, -19.2, { n: 2 }], [27.5, -9.75, { n: 5, bas: 1.55 }], [4.9, -9.75], [4.9, -11.1, { arka: 1 }], [-4.9, -11.1],
  [-4.9, -9.75, { n: 5, son: 1.75 }], [-29.4, -9.75, { n: 1, bas: 1.3 }], [-29.4, -15.7, { n: 3 }], [-41.2, -15.7, { n: 2, ay: 0.6 }], [-41.2, -8.8, { n: 1 }], [-46.1, -8.8, { kapi: 1 }], [-46.1, 11.05, { n: 1 }], [-41.2, 11.05, { n: 3 }],
];
const DAMLAR = [[-46.1, -8.8, 46.1, 11.05], [-41.2, -9.75, 41.2, 12.4], [-41.2, -6, -29.4, 25], [29.4, -6, 41.2, 25], [27.5, -19.2, 41.2, 4], [-41.2, -15.7, -29.4, 4], [-7.15, -5, 7.15, 13.4], [-4.9, -11.1, 4.9, 3]];
const PK = { yar: 2.4, ay: 1.25, kal: 0.62, der: 1.8, yk: 5.2, r: 2.15, omuz: 1.95, ust: 10.1, acik: true }, PY = { yar: 1.6, ay: 0.75, kal: 0.75, der: 1.8, yk: 5.35, r: 1.55, omuz: 1.25, ust: 9.6 }; // ön taçkapı, kısa yüzlerdeki taçkapılar

// ================= iki yer =================
const A = { O: [-4767.52, -665.93], aci: -64.2 }, M = { O: [-5143.9, -618.97], aci: -53.3 }; for (const K of [A, M]) K.W = cerceve(K.O, K.aci);
Object.assign(A, { ad: 'islami', kemerli: true, TUR: '#b88d72', DOG: '#eceae4', PARKE: '#b3a796', kapi: '#eceae4' });
Object.assign(M, { ad: 'myo', kemerli: false, TUR: '#b69a83', DOG: '#6b4a3c', PARKE: '#a9a69d', kapi: '#6f4a38' });
const dik4 = ([a, b, c, d]) => [[a, d], [c, d], [c, b], [a, b]];
const TABAN_K = (K) => ({ [K.ad]: PL.map(([u, v]) => K.W(u, v)), ['teras-' + K.ad]: dunya(K.W, [-3.7, 13.4, 10, 16.4]), ['teras-' + K.ad + 'k']: dunya(K.W, [46.1, -1.2, 49.2, 3.4]), ['teras-' + K.ad + 'g']: dunya(K.W, [-49.2, -1.2, -46.1, 3.4]), ['teras-' + K.ad + 'a']: dunya(K.W, [-1.6, -14, 1.6, -11.1]) });
for (const K of [A, M]) K.TABAN = TABAN_K(K);
const TABAN = { ...A.TABAN, ...M.TABAN };
// yürüyüş yolları [u0, v0, u1, v1]; İslami İlimler: caddeye inen geniş yol, iki otoparkı bağlayan yol, kısa yüzlerin kapılarına giden yollar
A.YOL = [[-3.6, 13.4, 3.6, 26.2], [-3.6, 30.8, 3.6, 61], [-57, 26.2, 54.5, 30.8], [49, -1.2, 54.5, 3.2], [-57, -1.2, -49, 3.2]];
// Meslek Yüksekokulu: yapıyı saran bahçenin beton yolları (uydudan)
M.YOL = [[-3.9, 13.4, 3.9, 27.2], [-3.9, 30, 3.9, 38], [-10.3, 13.4, -7.6, 27.2], [6.7, 13.4, 9.8, 27.2], [-7.6, 13.4, -3.9, 18.6], [3.9, 13.4, 6.7, 18.6], [-63.5, 27.2, 60, 30], [-37.4, 30, -34, 38], [-10.4, 30, -7.6, 38], [7, 30, 10, 38], [33.4, 30, 36.4, 38], [-67, 30, -62, 38], [60, 27.2, 66.5, 38],
  [-62, 36.8, -3.9, 38], [3.9, 36.8, 60, 38], [-63.5, -29.4, 63, -26.6], [-27, -33.8, -23.6, -29.4], [23, -33.8, 26, -29.4], [-1.4, -26.6, 1.4, -21.4], [-28.6, -21.4, 23, -16.8], [-1.6, -16.8, 1.6, -14], [-63.5, -26.6, -61.6, 27.2], [60, -26.6, 63, 27.2], [-61.6, -2.3, -48.6, 3.3], [48.6, -2.3, 60, 3.3],
  [-58.4, -26.6, -56.1, -2.3], [-58.4, 3.3, -56.1, 27.2], [-52.9, -26.6, -50.7, -2.3], [-52.9, 3.3, -46.4, 27.2], [-47.9, -26.6, -45.6, -9], [44.6, -26.6, 46.9, -9], [50.1, -26.6, 52, -2.3], [55.1, -26.6, 57.4, -2.3], [49.7, 3.3, 52, 27.2], [54.7, 3.3, 57.4, 27.2], [44.6, 12, 46.9, 27.2]];
M.CALI = [[-61, 33.3, -38, 5], [-33.5, 33.3, -11, 5], [10.6, 33.3, 33, 5], [37, 33.3, 59.5, 5], [-61, -31.6, -28, 6], [-23, -31.6, 22.5, 8], [26.6, -31.6, 59.5, 6]]; // çalı sıraları: u0, v, u1, sayı
M.CALI2 = [[-60, -25, -3.5, 4], [-60, 4.5, 26, 4], [-54.5, -25, -3.5, 4], [-54.5, 4.5, 26, 4], [58.7, -25, -3.5, 4], [58.7, 4.5, 26, 4], [53.5, 4.5, 26, 4], [53.5, -25, -3.5, 4]]; // u, v0, v1, sayı
// asfalt ve taş döşeli alanlar: [u0, v0, u1, v1, renk]
const ASFALT = '#66696a'; A.DUZ = [[54.5, -18.5, 73.8, 31, A.PARKE]]; M.DUZ = [[-76, -20, -63.6, 38, ASFALT], [63.1, -23, 73, 26.5, ASFALT], [66.6, 26.5, 73, 38, ASFALT]];
const yer = (K, L) => L.map((q) => K.W(...q)), kare = (K, r) => dunya(K.W, r);
// otoparklar ve bahçeler (zemin boyası)
A.BETON = [yer(A, [[54.5, -18.5], [73.8, -18.5], [73.8, 21.5], [105, 21.5], [105, 31], [54.5, 31]]), [[-4825, -630.4], [-4767, -602.5], [-4771, -582], [-4790, -580], [-4836, -604], [-4834, -611]]];
A.YESIL = [kare(A, [-57, -21, 54.5, 58]), [[-4825.5, -608.5], [-4794, -594.5], [-4795.3, -591.6], [-4826.8, -605.6]]]; M.YESIL = [kare(M, [-63.5, -34, 63, 38])]; M.BETON = [];
A.ALAN = yer(A, [[-57, -21.5], [74, -21.5], [74, 31], [54.5, 31], [54.5, 58], [-57, 58]]); M.ALAN = kare(M, [-67, -34.5, 66.5, 38.5]);
A.AGAC = [[-22.5, 17.5, 1, 6.2], [-16, 21.5, 2, 5.6], [-10, 18.5, 2, 3.2], [9, 18, 2, 3], [14.5, 21.5, 2, 3.6], [21.5, 17.5, 2, 4.6], [-64, 33, 2, 3.4], [-54, 38, 2, 3.8], [-47, 37.5, 1, 4.2], [-39, 33.5, 2, 3], [-24, 37.5, 2, 4], [-14, 38.5, 1, 4.4], [-44, 48, 2, 3.4], [-24, 48, 2, 4.2], [6.5, 42, 1, 5.4], [10.5, 43, 2, 4.2], [20.5, 33.5, 2, 3], [31, 47, 2, 3.8], [40.5, 42.5, 1, 4.4], [35, 33.5, 2, 3.2], [51, 34, 2, 4], [49, 13.5, 2, 3.6], [51, 18, 1, 4.4]];
A.LADIN = [[-7, 35.5, 3.6], [7.5, 34.5, 3], [-33, 43, 3.4], [-54, 48, 3], [26, 41, 3.2], [47, 46, 3.6], [-6.8, 48, 2.8], [6.8, 50, 3]]; M.AGAC = [[13, 18.5, 2, 6], [18, 22, 2, 3.4], [-22.5, 18, 2, 3.4], [-15, 23, 2, 3], [5.4, 33.4, 2, 4.2], [58.7, 19.5, 2, 4.6], [58.7, -21, 1, 4.6], [58.8, -25.5, 2, 4], [24, 33.2, 2, 2.8]]; M.LADIN = [[-6, 33.4, 2.6], [-59.9, -8, 2.8], [-59.9, 14, 2.6], [58.7, 8, 2.8]];
A.ARAC = [[-67.6, -14, 1], [-67.4, -11, 0], [-67.6, 4, 1], [-67.5, 7.2, 1], [58.5, 5, 0], [70, 5, 0], [70, 8.4, 1], [70, 11.8, 0]].map(([u, v, t]) => [...A.W(u, v), Math.PI / 2 + (64.2 * Math.PI) / 180 + t * Math.PI]); M.ARAC = [];

export const UNIISLAMI_YER = [{ x: -4767, z: -664, r: 75 }, { x: -5144, z: -619, r: 75 }];
A.SERVIS = yer(A, [[108, 26.2], [92, 26.2], [66, 26.2]]); // kuzey otoparkının yolu: ilk noktası camiyi dolaşan yolun köşesinde
const icte = (K, x, z) => Math.abs(x - K.O[0]) < 95 && Math.abs(z - K.O[1]) < 95 && icinde(x, z, K.ALAN);
export const uniislamiBos = (x, z) => icte(A, x, z) || icte(M, x, z);
export function uniislamiVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezUniislami) return 0; const n = yerAc(sehir, 'uniislami', TABAN, { sil: [A.W(0, 0), A.W(35, 0), A.W(-35, 0), M.W(0, 0), M.W(35, 0), M.W(-35, 0)] }); duvarAyikla(sehir, uniislamiBos);
  for (const K of [A, M]) { (sehir.sehirZemin ??= []).push(...K.YESIL.slice(0, 1).map((p) => ({ p: yuvarla(p), t: 'bahce' })), ...K.BETON.map((p) => ({ p: yuvarla(p), t: 'otopark' })), ...K.YESIL.slice(1).map((p) => ({ p: yuvarla(p), t: 'bahce' }))); (sehir.agacOlculu ??= []).push(yuvarla(K.ALAN)); (sehir.mahalleAgac ??= []).push(...K.AGAC.map(([u, v, t, b]) => [...yuvarla([K.W(u, v)]), t, b])); if (K.ARAC.length) (sehir.otoparkArac ??= []).push(...K.ARAC); }
  for (const [K, q] of [[A, [-62.2, 15.3]], [M, [-70.3, -13.9]]]) { const [x, z] = K.W(...q); for (const y of sehir.yollar) if (y.p.length < 20 && y.p.some((v, i) => !(i & 1) && Math.hypot(v - x, y.p[i + 1] - z) < 1.5)) y.kampus = 1; } // otoparkların içindeki yollar: kaldırımı ve direği yok, kenarı eğimle iner
  yolEkle(sehir, A.SERVIS, 6, 'servis', { kose: 3 }); sehir.merkezUniislami = true; return n;
}

// ================= cephe =================
let SUS = null, YOL = () => null; // SUS: desenli panoların ve tabelanın yeri (çizimden sonra atlas okur); YOL(x, z): çizilen yolun kotu, yol yoksa null
const egik = (F, t) => [F.d[0] * t, 0, F.d[1] * t];
// yüzden o kadar öne çıkan dikme: ön yüz ve iki yanı (telefonda yalnız ön)
function cikma(B, F, a, b, y0, y1, renk, o, { sol = true, sag = true, ust, alt } = {}) {
  parca(B, F, a, b, y0, y1, renk, o); if (B.mobil && o < 0.4) return; const q = (s, y, e) => F.P(s, y, e);
  for (const [s, t, var_] of [[a, -1, sol], [b, 1, sag]]) if (var_) cokgen(B, [q(s, y0, 0), q(s, y0, o), q(s, y1, o), q(s, y1, 0)], renk, egik(F, t));
  if (ust) cokgen(B, [q(a, y1, 0), q(b, y1, 0), q(b, y1, o), q(a, y1, o)], ust, UST); if (alt) cokgen(B, [q(a, y0, 0), q(b, y0, 0), q(b, y0, o), q(a, y0, o)], alt, ALT);
}
// yivli ayak: pembe kaide, beyaz gövdede üç pembe yiv, başlıkta kare pano, üst katta düz pembe
function ayak(B, F, s, y, { pw = PW, bas = 0, son = 0 } = {}) {
  const a = bas ? -0.14 : s - pw / 2, b = son ? F.L + 0.14 : s + pw / 2, m = (a + b) / 2, k = { sol: !bas, sag: !son };
  if (B.mobil) { SUS.L.push({ F, s: [a, b], y: [y(1), y(8.5)], o: 0.1, k: 'yiv' }); parca(B, F, a - 0.05, b + 0.05, y(8.5), y(9.95), BEYAZ, 0.12); parca(B, F, a, b, y(9.95), y(12.2), PEMBE, 0.08); return; }
  cikma(B, F, a, b, y(1.05), y(8.5), BEYAZ, 0.14, k); parca(B, F, a - 0.03, b + 0.03, y(-1), y(1.05), KAIDE, 0.17); const g = (b - a - 0.24) / 3; for (let i = 0; i < 3; i++) parca(B, F, a + 0.17 + i * g, a + 0.17 + i * g + g * 0.5, y(1.25), y(8.35), PEMBE, 0.15);
  cikma(B, F, a - (bas ? 0.07 : 0.06), b + (son ? 0.07 : 0.06), y(8.5), y(9.95), BEYAZ, 0.2, { ...k, ust: BEYAZ }); parca(B, F, m - 0.28, m + 0.28, y(8.8), y(9.6), PEMBE, 0.21); cikma(B, F, a + 0.04, b - 0.04, y(9.95), y(12.2), PEMBE, 0.11, k); parca(B, F, a, b, y(12.2), y(12.96), BEYAZ, 0.13); parca(B, F, m - 0.26, m + 0.26, y(12.32), y(12.8), PEMBE, 0.14);
}
// alt katların penceresi: üst yarısı açık renk perdeli
function pencere(B, K, F, s, y0, perde) { tekPencere(B, F, s, y0, EN, BOY, { stil: 1, cerceve: K.DOG, sove: BEYAZ, sadeCam: true, o: 0.03 }); if (perde && !B.mobil) parca(B, F, s - EN / 2 + 0.08, s + EN / 2 - 0.08, y0 + BOY * (1 - perde), y0 + BOY - 0.08, PERDE, 0.04, TIP.PVC); }
// üst katın penceresi: fakültede sivri kemerli, krem söveli; yüksekokulda köşeli, beyaz çerçeveli
function ustPencere(B, K, F, s, y) {
  if (!K.kemerli) { parca(B, F, s - 0.56, s + 0.56, y(10.24), y(11.86), '#e9e5df', 0.03); tekPencere(B, F, s, y(10.36), 0.85, 1.36, { stil: 1, cerceve: K.DOG, sove: BEYAZ, sadeCam: true, o: 0.045 }); return; }
  const w = 0.44, N = B.mobil ? [[s - w, y(10.32)], [s + w, y(10.32)], [s + w, y(11.25)], [s, y(11.88)], [s - w, y(11.25)]] : kemer(s - w, s + w, y(10.32), y(11.2), 0.68, { sivri: true, n: 2 }); tekPencere(B, F, s, y(10.32), 2 * w, 1.6, { stil: 1, cerceve: '#a9b0b2', sove: BEYAZ, N, o: 0.035 });
  if (!B.mobil) { kemerSerit(B, F, N, 0.1, '#e6d9c3', 0.05); parca(B, F, s - w - 0.12, s + w + 0.12, y(10.2), y(10.32), '#e6d9c3', 0.05); }
}
const ic2 = (P, pw) => (Math.min(0.62, P - pw - 2 * EN - 0.06) + EN) / 2; // çift pencerenin yarı aralığı
// bir gözün pencereleri ve aralarındaki desenli panolar; tek: gözde bir pencere
function goz(B, K, F, c, P, y, { pw = PW, tek = false, alt = true } = {}) {
  const e = tek ? [0] : [-ic2(P, pw), ic2(P, pw)]; for (const d of e) { if (alt) pencere(B, K, F, c + d, y(1.35), [0.92, 0, 0.92, 0.5, 0.92, 0][Math.abs(Math.floor((c * 7 + d * 3 + F.a[0]) * 1.7)) % 6]); pencere(B, K, F, c + d, y(5.68), 0.5); ustPencere(B, K, F, c + d * (tek ? 1 : 0.84), y); if (!B.mobil && alt) SUS.L.push({ F, s: [c + d - EN / 2, c + d + EN / 2], y: [y(3.5), y(5.55)], o: 0.025, k: 'desen' }); }
  if (B.mobil && alt) SUS.L.push({ F, s: [c + e[0] - EN / 2, c + e.at(-1) + EN / 2], y: [y(3.5), y(5.55)], o: 0.025, k: tek ? 'desen' : 'cift' });
}
// dişli saçak altı: küçük eğik konsollar
function konsol(B, F, y) { if (B.mobil) return; const n = Math.max(1, Math.round((F.L - 0.6) / 1.04)); for (let i = 0; i <= n; i++) { const s = 0.3 + ((F.L - 0.6) * i) / n, w = 0.07, q = (a, h, o) => F.P(s + a, y(h), o); for (const t of [-1, 1]) cokgen(B, [q(t * w, 12.5, 0.02), q(t * w, 12.95, 0.02), q(t * w, 12.95, 0.62)], '#8c8783', egik(F, t)); cokgen(B, [q(-w, 12.5, 0.02), q(w, 12.5, 0.02), q(w, 12.95, 0.62), q(-w, 12.95, 0.62)], '#8c8783', [F.n[0] * 0.5, -0.8, F.n[2] * 0.5]); } }

function yapi(B, K) {
  const { W } = K, z0 = B.Y(...W(0, 20)) + 0.03, y = (h) => z0 + h, L = duvarlar(B, PL.map(([u, v]) => W(u, v)), z0, H, BEYAZ, { borusuz: true }); if (!B.mobil) SUS.L.length = 0;
  L.forEach((F, i) => {
    const D = PL[i][2] ?? {}, onc = L[(i + 27) % 28], son = L[(i + 1) % 28], cb = disKose(onc, F), cs = disKose(F, son), a0 = cb ? -0.05 : 0, a1 = F.L + (cs ? 0.05 : 0);
    parca(B, F, a0, a1, y(-1), y(1.05), KAIDE, 0.05); pano(B, F, 0, F.L, y(7.88), y(8.45), K.TUR, 0.012); pano(B, F, 0, F.L, y(10.1), y(12.18), K.TUR, 0.012); if (!B.mobil) { parca(B, F, a0, a1, y(1.05), y(1.17), BEYAZ, 0.07); parca(B, F, a0, a1, y(9.98), y(10.12), BEYAZ, 0.07); }
    konsol(B, F, y); if (F.L < 2) return;
    if (D.n) { // sıradan yüz: uçlarda ve gözlerin arasında ayak
      const pw = D.ay ?? PW, s0 = (D.bas ?? 0) + pw / 2, s1 = F.L - (D.son ?? 0) - pw / 2, P = (s1 - s0) / D.n; for (let k = 0; k <= D.n; k++) if (!(k === D.n && i === 2) && !(k === 0 && i === 6)) ayak(B, F, s0 + k * P, y, { pw, bas: !k && cb && !D.bas, son: k === D.n && cs && !D.son });
      for (let k = 0; k < D.n; k++) goz(B, K, F, s0 + (k + 0.5) * P + (i === 2 && k === 4 ? 0.12 : i === 6 && !k ? -0.12 : 0), P, y, { pw });
      for (const s of [D.bas && [0.1, D.bas - 0.05], D.son && [F.L - D.son + 0.05, F.L - 0.1]]) if (s) SUS.L.push({ F, s, y: [y(1.5), y(7.85)], o: 0.03, k: 'kose' });
    }
    if (D.arka) { const P = (F.L - 0.75) / 3, X = cerceve(W(0, -11.1), K.aci + 180); for (let k = 0; k < 4; k++) ayak(B, F, 0.375 + k * P, y, { pw: 0.75, bas: !k, son: k === 3 }); for (let k = 0; k < 3; k++) goz(B, K, F, 0.375 + (k + 0.5) * P, P, y, { pw: 0.75, tek: true, alt: k !== 1 }); sahanlik(B, X, { yar: 1.1, d: 1.25, y }); camKapi(B, F, F.L / 2 - 0.76, F.L / 2 + 0.76, y(KT), y(KT + 2.72), { cerceve: K.kapi, kanat: 0.76 }); { const T = (o, h) => [-1.5, 1.5].map((u) => { const w = X(u, o); return [w[0], y(h), w[1]]; }), [p, q] = T(0, 3.95), [r, s] = T(1.4, 3.8); cokgen(B, [p, q, s, r], SACAK, UST, TIP.METAL); cokgen(B, [p, q, s, r].map((v) => [v[0], v[1] - 0.12, v[2]]), BEYAZ, ALT); parca(B, F, F.L / 2 - 1.5, F.L / 2 + 1.5, y(3.64), y(3.82), SACAK, 1.4, TIP.METAL); } }
    if (D.kapi) { // kısa yüz: ortada taçkapı, iki yanında ikişer göz
      const c = F.L / 2, X = cerceve(W(F.a[0] === W(46.1, 11.05)[0] ? 46.1 : -46.1, 1.125), K.aci + (i === 11 ? -90 : 90)), ic = c - PY.yar - PY.ay, P = (ic - PW / 2 - 0.12) / 2; for (const t of [0, 1]) for (let k = 0; k < 2; k++) { const s = (v) => (t ? F.L - v : v); ayak(B, F, s(PW / 2 + k * P), y, { bas: !t && !k, son: t && !k }); goz(B, K, F, s(PW / 2 + (k + 0.5) * P), P, y); }
      tacKapi(B, K, F, c, X, PY, y); for (const e of [-0.72, 0.72]) ustPencere(B, K, F, c + e, y);
    }
    if (D.orta) { const c = F.L / 2, X = cerceve(W(0, 13.4), K.aci); ayak(B, F, PW / 2, y, { bas: 1 }); ayak(B, F, F.L - PW / 2, y, { son: 1 }); for (const e of [-1.45, 0, 1.45, -5, 5]) ustPencere(B, K, F, c + e, y);
      for (const t of [-1, 1]) { const a = c + t * 3.7, b = c + t * 6.17, s0 = Math.min(a, b), s1 = Math.max(a, b), m = B.mobil ? 3 : 9; parca(B, F, s0, s1, y(0.3), y(8.1), CAM, 0.03, TIP.PVC); for (let k = 0; k < m; k++) camKapi(B, F, s0 + 0.03, s1 - 0.03, y(0.36 + (k * 7.72) / m), y(0.36 + ((k + 1) * 7.72) / m - 0.07), { cerceve: CAM, kanat: 0.82, o: 0.045 }); }
      tacKapi(B, K, F, c, X, PK, y); onRampa(B, X, y); SUS.on = { F, c, y }; }
  });
  DAMLAR.forEach((r, i) => kirma(B, W, r, y(H + 0.22 + i * 0.012), 0.85, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.85) * 0.26, DAM, SACAK, BEYAZ));
  for (const u of [-29.2, 33]) for (const e of [0, 0.7]) { const p = W(u + e, 3.6); B.boru([p[0], y(14.6), p[1]], [p[0], y(16.9), p[1]], 0.24, '#9aa1a5', { m: B.mobil ? 4 : 8, uc: true }); } // çatı köşelerindeki ikiz sac baca
}
// kapı önü sahanlığı ve öne inen basamaklar. X: +v dışarı
function sahanlik(B, X, { yar, d, y, sol = -yar, sag = yar }) {
  const T = y(KT), c = X((sol + sag) / 2, d / 2), g = Math.min(B.Y(...X(sol, d)), B.Y(...X(sag, d))); B.kutu(...c, (sag - sol) / 2, d / 2, g - 0.5, T, TAS[0], { U: X.U }); yuruAlan(B, X, [sol, -0.05, sag, d + 0.01], T); merdiven(B, X, { u0: -yar, u1: yar, v0: d, ust: T, alt: B.Y(...X(0, d + 1.5)) + 0.02, bas: 0.3, h: 0.15, renk: TAS, alin: '#8d8a83' });
}
// ön kapının sağındaki engelli rampası: cam şeridin önünden inip ayağın arkasından sahanlığa çıkar
function onRampa(B, X, y) {
  const u0 = 3.7, u1 = 10.4, v0 = 0.06, v1 = 1.12, T = y(KT), al = (u, v) => B.Y(...X(u, v)) + 0.06, q = (u, v, h) => { const w = X(u, v); return [w[0], h, w[1]]; }, a = al(u1, 0.7), g = B.Y(...X(u0, v1)) - 0.4; yuruAlan(B, X, [u0 - 0.05, v0, u1, v1], (u) => T + ((a - T) * Math.max(0, u - u0)) / (u1 - u0));
  cokgen(B, [q(u0, v0, T), q(u1, v0, a), q(u1, v1, a), q(u0, v1, T)], '#9b988f', UST, TIP.BETON); for (const [v, t] of [[v1, 1], [v0, -1]]) cokgen(B, [q(u0, v, g), q(u1, v, g), q(u1, v, a), q(u0, v, T)], '#8d8a83', [X.V[0] * t, 0, X.V[1] * t]); korkuluk(B, [q(u0, v1 - 0.04, T), q(u1, v1 - 0.04, a)], { renk: '#c9cdcf', bar: [0.5, 0.95] }); korkuluk(B, [q(-3.6, 1.05, T), q(-3.6, 0.1, T)], { renk: '#c9cdcf', bar: [0.5, 0.95] });
}
// taçkapı: iki yivli ayak, sivri kemerli açıklık, üstte tabela yeri ya da renkli pano; arkasında kemerli camlı kapı
function tacKapi(B, K, F, c, X, { yar, ay, kal, der, yk, r, omuz, ust, acik }, y) {
  const a = c - yar, b = c + yar, n = B.mobil ? 3 : 6, ya = acik ? 3.35 : KT, q = (s, h, o) => F.P(s, y(h), o), N = kemer(a, b, y(ya), y(yk), r, { omuz, n }), ic = der - kal;
  sahanlik(B, X, acik ? { yar, d: 1.1, y, sol: -yar - ay, sag: yar + ay + 0.05 } : { yar, d: ic, y });
  for (const t of [-1, 1]) { const s0 = t < 0 ? a - ay : b, s1 = s0 + ay, dis = t < 0 ? s0 : s1, icy = t < 0 ? s1 : s0; // ayaklar
    parca(B, F, s0, s1, y(-0.6), y(8.35), BEYAZ, der); for (const [s, e] of [[dis, t], [icy, -t]]) cokgen(B, [q(s, -0.6, acik ? ic : 0), q(s, -0.6, der), q(s, ya, der), q(s, ya, acik ? ic : 0)], BEYAZ, egik(F, e)); if (acik) cokgen(B, [q(s0, -0.6, ic), q(s1, -0.6, ic), q(s1, ya, ic), q(s0, ya, ic)], BEYAZ, F.n.map((v) => -v)); cokgen(B, [q(dis, ya, 0), q(dis, ya, der), q(dis, ust, der), q(dis, ust, 0)], BEYAZ, egik(F, t)); if (acik) cokgen(B, [q(s0, ya, 0), q(s1, ya, 0), q(s1, ya, der), q(s0, ya, der)], BEYAZ, ALT);
    const g = (ay - 0.3) / 3; for (let i = 0; i < 3; i++) parca(B, F, s0 + 0.2 + i * g, s0 + 0.2 + i * g + g * 0.5, y(0.55), y(8.2), PEMBE, der + 0.012); if (!B.mobil) cokgen(B, [[ic + 0.16, 0.55], [der - 0.16, 0.55], [der - 0.16, 8.2], [ic + 0.16, 8.2]].map(([e, h]) => F.P(dis + t * 0.012, y(h), e)), PEMBE, egik(F, t));
    { const e = 0.09, p0 = s0 - e, p1 = s1 + e, o = der + e, h0 = 8.3, h1 = ust + (acik ? 0.5 : 0.3); parca(B, F, p0, p1, y(h0), y(h1), BEYAZ, o); for (const [s, t2] of [[p0, -1], [p1, 1]]) cokgen(B, [q(s, h0, t2 === t ? 0 : ic), q(s, h0, o), q(s, h1, o), q(s, h1, t2 === t ? 0 : ic)], BEYAZ, egik(F, t2)); cokgen(B, [q(p0, h1, 0), q(p1, h1, 0), q(p1, h1, o), q(p0, h1, o)], BEYAZ, UST); cokgen(B, [q(p0, h0, der), q(p1, h0, der), q(p1, h0, o), q(p0, h0, o)], BEYAZ, ALT); parca(B, F, p0 + 0.18, p1 - 0.18, y(h0 + 0.22), y(h1 - 0.24), PEMBE, o + 0.012); if (!B.mobil) parca(B, F, p0 - 0.05, p1 + 0.05, y(h1 - 0.12), y(h1), BEYAZ, o + 0.05);
      if (acik && K.kemerli) kemerDolu(B, F, Array.from({ length: B.mobil ? 8 : 18 }, (_, i, L = B.mobil ? 8 : 18) => [(s0 + s1) / 2 + 0.42 * Math.cos((i / L) * 6.28319), y(h0 + 1.2) + 0.42 * Math.sin((i / L) * 6.28319)]), '#e8e8da', o + 0.025, TIP.PVC); } // amblem çizilmez: boş daire
    B.engel.push([...X(t * (yar + ay / 2), acik ? der - kal / 2 : 0.1), ...X(t * (yar + ay / 2), der - kal / 2), kal / 2], [...X(t * (yar + 0.3), der - kal / 2), ...X(t * (yar + ay - 0.3), der - kal / 2), kal / 2]);
  }
  // kemerli yüz, kemerin içi, üstteki pano, damı
  const h1 = acik ? 8.35 : 8.05; N.y0 = undefined; kemerDelik(B, F, [a, b], [y(ya), y(h1)], N, K.TUR, { o: der }); kemerSerit(B, F, N, 0.16, BEYAZ, der + 0.03); kemerIc(B, F, N, 0.05, der, BEYAZ); parca(B, F, a, b, y(h1), y(ust), BEYAZ, der); if (!acik) parca(B, F, a + 0.3, b - 0.3, y(8.45), y(9.65), K.TUR, der + 0.02); cokgen(B, [q(a, ust, 0), q(b, ust, 0), q(b, ust, der), q(a, ust, der)], BEYAZ, UST); if (!B.mobil) parca(B, F, a, b, y(h1 - 0.06), y(h1 + 0.12), BEYAZ, der + 0.05);
  // arkadaki camlı yüz: kapılar, pembe panolu kiriş, üstünde yarım daire pencere
  const e = acik ? yar + 0.3 : yar - 0.12, kr = K.kapi, tepe = yk + r; pano(B, F, c - e, c + e, y(KT), y(tepe), '#33373a', 0.02); camKapi(B, F, c - e, c + e, y(KT), y(3.62), { cerceve: kr, kanat: 0.77 }); if (!B.mobil) parca(B, F, c - e, c + e, y(3.02), y(3.1), kr, 0.075);
  parca(B, F, c - e - 0.05, c + e + 0.05, y(3.62), y(4.3), BEYAZ, 0.1); parca(B, F, c - e + 0.1, c + e - 0.1, y(3.76), y(4.16), PEMBE, 0.11);
  { const R = Math.min(2, yar - 0.15), G = kemer(c - R, c + R, y(4.3), y(4.32), R * 1.02, { n: B.mobil ? 3 : 6 }), cz = (s) => 4.32 + R * 1.02 * Math.sqrt(Math.max(0, 1 - ((s - c) / R) ** 2)); kemerDolu(B, F, G, '#77848b', 0.05, TIP.PVC); if (!B.mobil) { for (const s of [-0.66, -0.33, 0, 0.33, 0.66]) parca(B, F, c + s * R - 0.03, c + s * R + 0.03, y(4.3), y(cz(c + s * R)), kr, 0.07); const w = R * Math.sqrt(1 - 0.5 ** 2); parca(B, F, c - w, c + w, y(4.32 + R * 0.5), y(4.38 + R * 0.5), kr, 0.075); kemerSerit(B, F, G, 0.07, kr, 0.075, { alt: false }); } }
  B.lamba.push(X(0, ic).reduce((t, v, i) => (i ? [t[0], y(3.4), v] : [v]), []));
}

// ================= bahçe =================
function bahce(B, K) {
  const { W } = K, e = B.mobil ? 0.09 : 0.055, adim = B.mobil ? 12 : 6, q = (u, v) => { const w = W(u, v); return [w[0], B.Y(...w) + e, w[1]]; };
  for (const [u0, v0, u1, v1, renk = K.PARKE] of [...K.DUZ, ...K.YOL]) { let son = v1; if (v1 === 61) { son = 57; for (let v = 54; v < 66; v += 0.1) if (YOL(...W(0, v)) !== null) { son = v; break; } if (son > 54.5 && YOL(...W(0, son)) !== null) rampa(B, cerceve(W(0, son), K.aci), [-3.4, 3.4, 0.08, -0.02, -3.2], YOL(...W(0, son)) - B.Y(...W(0, son)), K.PARKE); }
    const n = Math.max(1, Math.round((u1 - u0) / adim)), m = Math.max(1, Math.round((son - v0) / adim)), s = (i) => u0 + ((u1 - u0) * i) / n, t = (j) => v0 + ((son - v0) * j) / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) duzlem(B, [q(s(i), t(j)), q(s(i + 1), t(j)), q(s(i + 1), t(j + 1)), q(s(i), t(j + 1))], renk, UST, TIP.BETON); }
  if (K === A) rampa(B, cerceve(A.SERVIS.at(-1), A.aci - 90), [-3, 3, 0.1, -3.05, -5.4], 0.4, K.PARKE); else { yolKenari(B, K, e, -70, 70, 38); yolKenari(B, K, e, -21, 27, 73, true); }
  if (B.mobil) return; for (const [u, v, h] of K.LADIN) ladin(B, W(u, v), h);
  const cali = (u, v, i) => { const p = W(u, v), g = B.Y(...p), r = 0.34 + ((i * 7) % 5) * 0.05; B.boru([p[0], g - 0.05, p[1]], [p[0], g + 0.42 + ((i * 3) % 4) * 0.08, p[1]], r, i % 3 ? '#466238' : '#5a7341', { m: 6, r2: r * 0.55, uc: true }); }; let i = 0;
  for (const [u0, v, u1, n] of K.CALI ?? []) for (let k = 0; k < n; k++) cali(u0 + ((u1 - u0) * (k + 0.5)) / n, v, i++); for (const [u, v0, v1, n] of K.CALI2 ?? []) for (let k = 0; k < n; k++) cali(u, v0 + ((v1 - v0) * (k + 0.5)) / n, i++);
  for (const t of [-1, 1]) { const p = W(t * 4.3, 17.6), g = B.Y(...p); B.kutu(...p, 0.17, 0.13, g + 0.45, g + 1.05, '#2f9a4a', { U: W.U, alt: true }); B.kutu(...p, 0.03, 0.03, g - 0.1, g + 0.95, '#2f9a4a', { U: W.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.18]); } // girişin iki yanındaki yeşil çöp kutuları
}

// Meslek Yüksekokulu'nun önü ve kuzey otoparkı: asfalt, yolun kotuna eğimle çıkar (yol araziden 0,4 m yüksek çizilir). a boyunca a0..a1, b dışarı doğru b0'dan yola kadar; cev: a = v, b = u
function yolKenari(B, K, e, a0, a1, b0, cev) {
  const W = cev ? (a, b) => K.W(b, a) : K.W, C = cerceve(K.O, K.aci), n = Math.round((a1 - a0) / (B.mobil ? 16 : 6)), q = (a, b, h) => { const w = W(a, b); return [w[0], h, w[1]]; }, al = (a) => B.Y(...W(a, b0)) + e;
  const N = Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; for (let b = b0; b < b0 + 10; b += 0.1) { const h = YOL(...W(a, b)); if (h !== null) return [a, b + 0.05, h - 0.012]; } return null; });
  for (let i = 0; i < n; i++) { const a = N[i], b = N[i + 1]; if (!a || !b || Math.min(a[1], b[1]) < b0 + 0.5) continue; duzlem(B, [q(a[0], b0, al(a[0])), q(b[0], b0, al(b[0])), q(b[0], b[1], b[2]), q(a[0], a[1], a[2])], ASFALT, UST, TIP.BETON); const uc = Math.max(a[1], b[1]), kot = (s, d) => { const t = (s - a[0]) / (b[0] - a[0]), k = a[1] + (b[1] - a[1]) * t, h = a[2] + (b[2] - a[2]) * t; return d > k ? null : al(s) + ((h - al(s)) * Math.max(0, d - b0)) / (k - b0); }; yuruAlan(B, C, cev ? [b0 - 0.05, a[0], uc, b[0]] : [a[0], b0 - 0.05, b[0], uc], cev ? (u, v) => kot(v, u) : kot); }
}

// ================= tabela ve desenler: hepsi tek tuvalde =================
// sekiz köşeli yıldız örgüsü: krem çizgiler, kiremit rengi zemin
const yildizlar = (g, w, h, d, zemin, koyu, cizgi, kal) => { dolgu(g, zemin, 0, 0, w, h); g.lineJoin = 'round'; for (let j = -1; j <= Math.ceil(h / d); j++) for (let i = 0; i <= Math.ceil(w / d); i++) { const x = (i + 0.5) * d, y = (j + 0.5) * d + ((h / d) % 1) * d * 0.5, R = d * 0.54, N = Array.from({ length: 8 }, (_, k) => [x + R * Math.cos((k * Math.PI) / 4 + 0.3927), y + R * Math.sin((k * Math.PI) / 4 + 0.3927)]);
  g.fillStyle = koyu; g.beginPath(); for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8, r = k & 1 ? R * 0.42 : R * 0.7; g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } g.closePath(); g.fill(); g.strokeStyle = cizgi; g.lineWidth = kal; g.beginPath(); for (let k = 0; k < 8; k++) { g.moveTo(...N[k]); g.lineTo(...N[(k + 3) % 8]); } g.stroke(); g.beginPath(); g.arc(x, y, R * 0.17, 0, 7); g.stroke(); } };
const desen = (K) => (g, w, h) => { yildizlar(g, w, h, w, '#d9b8a2', K.TUR, '#efe6de', w * 0.045); g.strokeStyle = '#ece4dc'; g.lineWidth = 7; g.strokeRect(0, 0, w, h); };
const tabela = { islami: (g, w, h) => { dolgu(g, '#8f8d90', 0, 0, w, h); dolgu(g, '#d5d1d0', 7, 7, w - 14, h - 14); for (const [t, k] of [['İSLAMİ İLİMLER', 0.3], ['FAKÜLTESİ', 0.7]]) { yazi(g, t, w / 2 + 2, h * k + 5, 68, '#8a86a6', { en: w - 56, ara: 5, kalin: 700 }); yazi(g, t, w / 2, h * k + 3, 68, '#454a84', { en: w - 56, ara: 5, kalin: 700 }); } },
  myo: (g, w, h) => { dolgu(g, '#14171a', 0, 0, w, h); for (const x of [52, w - 52]) { g.fillStyle = '#e6e6de'; g.beginPath(); g.arc(x, h / 2, 38, 0, 7); g.fill(); } yazi(g, 'MESLEK YÜKSEKOKULU', w / 2, h / 2 + 4, 66, '#e8cf93', { en: w - 196, ara: 2, kalin: 700 }); } };
function sus(R, ad, K, zemin, mobil) {
  const { L, on } = SUS, ilk = (k) => L.find((q) => q.k === k), T = K.kemerli ? { s: [on.c - 2.3, on.c + 2.3], y: [on.y(8.42), on.y(9.98)], px: [600, 203] } : { s: [on.c - 2.3, on.c + 2.3], y: [on.y(8.7), on.y(9.8)], px: [600, 143] };
  const B = { desen: { px: [110, 205], ciz: desen(K) }, cift: { px: [160, 120], ciz: (g, w, h) => { const e = w * 0.39; for (const x of [0, w - e]) { g.save(); g.translate(x, 0); g.beginPath(); g.rect(0, 0, e, h); g.clip(); desen(K)(g, e, h); g.restore(); } dolgu(g, BEYAZ, e, 0, w - 2 * e, h); } }, kose: { px: [96, 424], ciz: (g, w, h) => { yildizlar(g, w, h, w / 2, K.TUR, '#a9714f', '#e3cfae', 3); g.strokeStyle = '#e9e0d6'; g.lineWidth = 8; g.strokeRect(0, 0, w, h); } }, yiv: { px: [48, 256], ciz: (g, w, h) => { dolgu(g, BEYAZ, 0, 0, w, h); for (let i = 0; i < 3; i++) dolgu(g, PEMBE, 8 + i * 12, 10, 7, h - 16); } } };
  const adlar = Object.keys(B).filter((k) => ilk(k)), S = [{ F: on.F, o: PK.der + 0.03, ...T, ciz: tabela[K.ad] }, ...adlar.map((k) => ({ ...ilk(k), ...B[k], isiksiz: true }))], R2 = levhaKur(R, ad, K.O, zemin, S, { mobil, boy: 512 });
  // aynı desenin öbür yerleri: tuvaldeki yeri paylaşır, tek ağda kalır
  const a = R.grup.children.at(-1), g = a.geometry, al = (n) => Array.from(g.attributes[n].array), P = al('position'), N = al('normal'), C = al('color'), U = al('uv'), I = Array.from(g.index.array), k0 = a.position;
  for (const q of L) { const j = adlar.indexOf(q.k) + 1; if (q === ilk(q.k)) continue; const n = P.length / 3; for (const p of [q.F.P(q.s[0], q.y[0], q.o), q.F.P(q.s[1], q.y[0], q.o), q.F.P(q.s[1], q.y[1], q.o), q.F.P(q.s[0], q.y[1], q.o)]) { P.push(p[0] - k0.x, p[1] - k0.y, p[2] - k0.z); N.push(...q.F.n); C.push(1, 1, 1); } U.push(...U.slice(j * 8, j * 8 + 8)); I.push(n, n + 1, n + 2, n, n + 2, n + 3); R.sayi.ucgen += 2; }
  const y = new THREE.BufferGeometry(); for (const [n, d, b] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) y.setAttribute(n, new THREE.Float32BufferAttribute(d, b)); y.setIndex(I); y.computeBoundingSphere(); g.dispose(); a.geometry = y; return R2;
}

// telefonda her şey tek cephe ağına yazılır (yapı başına iki çizim: cephe, desen)
function sadele(B) { const G = { i: [], cok: (N, renk, dis) => cokgen(B, N, renk, dis, TIP.PVC) }, { kutu, boru } = B; B.A = G; B.kutu = (a, b, c, d, e, f, g, o = {}) => kutu(a, b, c, d, e, f, g, { ...o, G }); B.boru = (p, q, r, renk, o = {}) => boru(p, q, r, renk, { ...o, G }); }
function parcaKur(K, zemin, mobil) {
  SUS = { L: [], on: null }; YOL = (x, z) => zemin.yolYuzey?.y(x, z) ?? null; const ad = 'merkez_uniislami'; // iki parçanın grup adı aynı: ilce.js'teki uzaklık listesine tek ad yeter
  const R = bolumKur(ad, [[K.ad, K.O, (B) => { if (mobil) sadele(B); yapi(B, K); bahce(B, K); }]], zemin, mobil); return sus(R, `${ad}_${K.ad}`, K, zemin, mobil);
}
export const UNIISLAMI = [A, M].map((K, i) => ({ yer: [UNIISLAMI_YER[i]], veri: i ? undefined : uniislamiVeri, bos: (x, z) => icte(K, x, z), kur: (zemin, { mobil = false } = {}) => parcaKur(K, zemin, mobil) }));
export function uniislamiKur(zemin, { mobil = false } = {}) {
  const L = [A, M].map((K) => parcaKur(K, zemin, mobil)), grup = new THREE.Group(); grup.name = 'merkez_uniislami'; for (const r of L) grup.add(r.grup); grup.updateMatrixWorld(true);
  return { grup, engel: L.flatMap((r) => r.engel), yuruY: (x, z) => L.reduce((t, r) => { const y = r.yuruY(x, z); return y === null ? t : t === null ? y : Math.max(t, y); }, null), geceAyarla: (g) => L.forEach((r) => r.geceAyarla(g)), sayi: { cizim: L.reduce((t, r) => t + r.sayi.cizim, 0), ucgen: L.reduce((t, r) => t + r.sayi.ucgen, 0), lamba: L.reduce((t, r) => t + r.sayi.lamba, 0) } };
}
const hat = (K) => [[K.W(0, 50), K.W(0, 22), K.W(0, 14.2)], [K.W(11.5, 14.1), K.W(5, 14.1), K.W(0.5, 14.1)], [K.W(54, 1.1), K.W(47, 1.1)], [K.W(-54, 1.1), K.W(-47, 1.1)], [K.W(0, -17), K.W(0, -11.9)]];
export const UNIISLAMI_OLCU = { TABAN, YURU: [...hat(A), ...hat(M)], A, M };
