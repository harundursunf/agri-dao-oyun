// Diyadin'in büyük kamu yapıları (kodla çizim): kavisli hastane ve bahçesi, on iki eş apartman bloğu, okullar ve bahçeleri, beyaz örtülü salon.
//   KAMU_YER | kamuVeri(sehir): dunyaKur'dan önce, otomatik kutuları kaldırır | kamuBos(x, z): buraya ot, kaya konmaz | kamuKur(zemin, { mobil }) → { grup, geceAyarla, sayi }
// Yer, biçim, dam rengi ve kat uydudan (dam kayması düşülmüş taban; kat gölge boyundan, ±1). Bahçeler, saha çizgileri, otopark, kamelyalar da uydudan.
// TAHMİN (uyduda görünmez): bütün cepheler (renk, pencere, balkon, kapı yeri, giriş saçağı), yapıların işlevi (hastane, okul), tabelaların yeri, bayrak direkleri,
//   hastanenin "ACİL" girişi, meydanın ortasındaki öğenin ne olduğu (alçak havuzlu göbek çizildi), potalar ve voleybol direkleri, tel çitin boyu, bahçe duvarının boyu.
// Yazı yalnız "HASTANE", "ACİL", "OKUL" (atlastaki "DİYADİN" şehir kapısının: ornek/diyadin-giris.js); arma, kurum adı yok. Futbol sahası ve kapalı salon ayrı modülde: ornek/diyadin-stat.js (aynı yapı araçlarını kullanır).
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { tuval, bayrakCiz } from './stadyum.js';

// ================= düzlem geometrisi =================
export const icinde = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
export const sirala = (n, f) => Array.from({ length: n }, (_, i) => f(i)), orta = (P) => P.reduce((t, q) => [t[0] + q[0] / P.length, t[1] + q[1] / P.length], [0, 0]);
export const uz = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), ara = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], bir = (v) => Math.round(v * 10) / 10;
// duvar süzgeçlerinin ön elemesi: kutular(L, pay) çokgenlerin payla büyütülmüş kutuları; uzakta(p, K): p bunların hiçbirine değmiyor (noktaları tek tek sorulmaz)
export const kutular = (L, pay) => L.map((p) => { const x = p.map((q) => q[0]), z = p.map((q) => q[1]); return [Math.min(...x) - pay, Math.min(...z) - pay, Math.max(...x) + pay, Math.max(...z) + pay]; });
export const uzakta = (p, K) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, z] of p) { if (x < a) a = x; if (x > c) c = x; if (z < b) b = z; if (z > d) d = z; } return !K.some((k) => k[0] <= c && k[2] >= a && k[1] <= d && k[3] >= b); };
const alan = (P) => Math.abs(P.reduce((t, q, i) => { const w = P[(i + 1) % P.length]; return t + q[0] * w[1] - w[0] * q[1]; }, 0)) / 2, kis = (t) => Math.min(1, Math.max(0, t));
// p düz dizi [x, z, …] (oyun) ya da çift dizisi [[x, z], …] (stüdyo) olabilir
export const cift = (p) => (Array.isArray(p[0]) ? p : sirala(p.length / 2, (i) => [p[i * 2], p[i * 2 + 1]]));
// çerçeve: O başlangıç, U birim yön (u ekseni); v ekseni U'nun sağı (doğu → güney)
export const cerceve = (O, U) => { const l = Math.hypot(...U), [a, b] = [U[0] / l, U[1] / l], W = (u, v) => [O[0] + a * u - b * v, O[1] + b * u + a * v]; W.U = [a, b]; W.O = O; W.ters = (x, z) => [(x - O[0]) * a + (z - O[1]) * b, -(x - O[0]) * b + (z - O[1]) * a]; return W; };
export const dik = ([u0, v0, u1, v1]) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
// Dik kütlelerin birleşimi: R [[u0, v0, u1, v1], …] → çevre halkası (yuz() dışarı bakar) ve en büyük dikdörtgenler (kırma çatı bunların birleşimidir)
export function birlesim(R) {
  const tek = (L) => { const s = [...L].sort((a, b) => a - b), o = []; for (const v of s) if (!o.length || v - o.at(-1) > 0.35) o.push(v); return o; }, us = tek(R.flatMap((r) => [r[0], r[2]])), vs = tek(R.flatMap((r) => [r[1], r[3]])), nu = us.length - 1, nv = vs.length - 1;
  const ic = (i, j) => i >= 0 && j >= 0 && i < nu && j < nv && R.some((r) => { const u = (us[i] + us[i + 1]) / 2, v = (vs[j] + vs[j + 1]) / 2; return u > r[0] && u < r[2] && v > r[1] && v < r[3]; });
  const son = new Map(); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) if (ic(i, j)) { if (!ic(i, j + 1)) son.set(`${i},${j + 1}`, [i + 1, j + 1]); if (!ic(i, j - 1)) son.set(`${i + 1},${j}`, [i, j]); if (!ic(i + 1, j)) son.set(`${i + 1},${j + 1}`, [i + 1, j]); if (!ic(i - 1, j)) son.set(`${i},${j}`, [i, j + 1]); }
  const bas = [...son.keys()][0], H = []; let k = bas; do { const q = k.split(',').map(Number); H.push(q); k = son.get(k).join(','); } while (k !== bas && H.length < 400);
  const halka = H.filter((q, i) => { const a = H[(i + H.length - 1) % H.length], b = H[(i + 1) % H.length]; return !((a[0] === q[0] && b[0] === q[0]) || (a[1] === q[1] && b[1] === q[1])); }).map(([i, j]) => [us[i], vs[j]]);
  const D = []; for (let a = 0; a < nu; a++) for (let c = 0; c < nv; c++) for (let b = a + 1; b <= nu; b++) for (let d = c + 1; d <= nv; d++) { let t = true; for (let i = a; i < b && t; i++) for (let j = c; j < d && t; j++) t = ic(i, j); if (t) D.push([a, c, b, d]); }
  const enb = D.filter((p) => !D.some((q) => q !== p && q[0] <= p[0] && q[1] <= p[1] && q[2] >= p[2] && q[3] >= p[3])).map(([a, c, b, d]) => [us[a], vs[c], us[b], vs[d]]); return { halka, enb };
}

// ================= yerler (dünya x, z) =================
// ---- hastane: iki kanat bir halka dilimi (merkez batıda), ortada yuvarlak uçlu kütle, doğuda yuvarlak salon ----
const HM = [-857, -1543.7], HR = { ic: 81, mahya: 91.3, dis: 102 }, derece = Math.PI / 180, HA = [-25 * derece, 26.5 * derece], kutup = (r, t) => [HM[0] + r * Math.cos(t), HM[1] + r * Math.sin(t)];
const ORTA = { x0: -771, x1: -745, z: -1542.3, r: 8.25 }, SALON_H = { o: [-736.5, -1543.8], r: 13 }, MEYDAN = { o: [-791.5, -1543], r: 16.5 }, EK_BINA = { O: [-859.4, -1460.4], U: [0.758, -0.652], r: [[-10.8, -11.9, 10.8, 11.9]] };
const daire = (o, r, n, t0 = 0) => sirala(n, (i) => { const t = t0 + (i / n) * 2 * Math.PI; return [o[0] + r * Math.cos(t), o[1] + r * Math.sin(t)]; });
const KANAT = [...sirala(14, (i) => kutup(HR.ic - 0.4, HA[0] + ((HA[1] - HA[0]) * i) / 13)), ...sirala(14, (i) => kutup(HR.dis, HA[1] - ((HA[1] - HA[0]) * i) / 13))];
const ORTA_T = [...sirala(9, (i) => { const t = Math.PI / 2 + (i / 8) * Math.PI; return [ORTA.x0 + ORTA.r * Math.cos(t), ORTA.z + ORTA.r * Math.sin(t)]; }), [ORTA.x1, ORTA.z - ORTA.r], [ORTA.x1, ORTA.z + ORTA.r]];
const KAMELYA = [[-791.8, -1563.8, 0.05], [-826.6, -1455.8, 0.5], [-782.8, -1480.8, 0.45], [-799.8, -1453.8, 0.5]]; // [x, z, dönüklük]
const OTOPARK = [[-836.4, -1517], [-792, -1487.6], [-812.2, -1464.2], [-816.2, -1462.1], [-820.1, -1463.3], [-855.4, -1488.8], [-857, -1494.8]], ARKA_AVLU = [[-752, -1488.5], [-746, -1500], [-747.5, -1523], [-744, -1530], [-729, -1529], [-719, -1517], [-718, -1507.5], [-724, -1503]];
const ARAC = [[-820.5, -1500.6], [-817.7, -1502.6], [-813.8, -1500.4], [-811.2, -1498.6], [-839, -1488], [-836.6, -1486.4], [-834.2, -1484.8], [-830, -1482.2], [-827.4, -1480.4], [-821.8, -1482], [-818.6, -1479.8], [-801.4, -1491], [-803.6, -1485.4]].map(([x, z]) => [x, z, Math.atan2(-0.57, 0.82)]).concat([[-745.8, -1523.6, 0.35], [-733.4, -1522.4, 0.6], [-731, -1520.6, 0.6], [-728.6, -1518.8, 0.6], [-723.2, -1514.4, 1.2]]);

// ---- on iki eş blok: dört kat, kırmızı kırma dam; damında beton çıkma olanlar doğu sırası ----
const TOKI_U = [0.785, 0.62], TOKI = [[-178.8, -1995.5], [-184.5, -1959.5], [-168.8, -1924.3], [-148.3, -1965.8], [-117.5, -1937], [-120.5, -2000.5, 1], [-90, -1973.3, 1], [-66.3, -2007, 1], [-52.5, -1940, 1], [-146.8, -1885.5], [-110.8, -1866.3], [-38.8, -1874.5, 1]].map(([x, z, c]) => ({ W: cerceve([x - 3.2, z + 0.8], TOKI_U), cikma: !!c }));
const TOKI_R = [-12.4, -9.4, 12.4, 9.4], OYUN = [[-80.5, -1951.5, 0.66], [-81.5, -1902, 0.66], [-664.5, -1446.5, 0.98]]; // çocuk parkları [x, z, yön]

// ---- okullar: r dik kütleler (çerçevede), kat, dam rengi; kapi: girişin yakınındaki nokta; ek: alçak kütle ----
const SAC = '#a5373a', OKUL = [
  { ad: 'hastaneyani', O: [-696.1, -1474.6], U: [0.5603, 0.8283], kat: 4, r: [[-19.2, -18.4, 30.1, 5.1]], ek: [{ r: [-19.2, 4.6, -10.8, 13.2], kat: 3 }], kapi: [-5.4, 5.1], duvar: '#ece4d2' },
  { ad: 'halka', O: [-896.2, -1732.6], U: [0.9209, 0.3897], kat: 2, r: [[-26.3, -18.4, 42.1, -4.6], [-15, -18.4, 42.1, 5.7], [-11.4, -18.4, 11.1, 9.8]], kapi: [0, 9.8], duvar: '#efe9dd', dam: [['halka', 10.6, -18.4, 42.1, 5.7, 4.4], ['halka', -26.3, -18.4, -4, -4.6, 3.4], ['duz', -15, -4.8, -4, 6.4], ['kirma', -11.4, 6, -3, 9.8], ['kirma', -4.6, -18.4, 11.1, 9.8]] },
  { ad: 'uzun', O: [-864, -1693], U: [0.9222, 0.3868], kat: 3, r: [[-36.1, -3.4, 36.5, 17.2]], ek: [{ r: [-5.2, -12.3, 4.8, -3], kat: 1, duz: true }], kapi: [2.9, 17.2], duvar: '#e6e4dc', renk: '#8fa3ae' },
  { ad: 'kuzey', O: [-1299.4, -2348.8], U: [0.6816, -0.7317], kat: 4, r: [[-19.5, 8.2, 13, 28.4], [-13, 15.8, 16.3, 28.4], [-13, -26.9, 13, 20], [-13, -26.9, 16.1, -13.8]], kapi: [-13, -2], duvar: '#eadfc8' },
  { ad: 'kuzey2', O: [-1384.4, -2269], U: [0.7331, -0.6801], kat: 3, r: [[-15, -7.6, 15.1, 14], [13.9, -16.2, 24.2, 11.3], [-14.7, -15, -4.6, 14], [-18.7, 2.8, -10, 10.6]], kapi: [1, 14], duvar: '#e9e0cd' },
  { ad: 'avlu', O: [608.4, -163.5], U: [0.9977, -0.068], kat: 2, r: [[-27.4, -14.9, 16.7, 1.4], [0.5, -14.9, 10.1, 12.1]], kapi: [-13, 1.4], duvar: '#efe3cb', renk: '#b84f48' },
  { ad: 'avlu2', O: [647, -121.7], U: [0.0526, 0.9986], kat: 2, r: [[-24.4, -9.8, 7.7, 9.6], [6.1, -15.3, 32.8, 2.4]], kapi: [-12, 9.6], duvar: '#efe3cb', renk: '#ae4643' },
  { ad: 'hac', O: [666.3, -203.6], U: [0.9981, -0.061], kat: 3, r: [[-42.9, -4.7, 10.8, 4.9], [-4.7, -10, 4.7, 34.2], [-9, 14.6, 10.2, 24.2], [-37, -9.4, -28.4, 10]], kapi: [-16, 4.9], duvar: '#ecd9c2', renk: '#c2503f' },
  { ad: 'hac2', O: [720.6, -175.6], U: [0.9982, -0.0592], kat: 3, r: [[-22.2, -4.9, 22.7, 4.2], [6.2, -11.4, 15.9, 14], [-16.3, -10.6, -6.4, 9.8]], kapi: [0, 4.2], duvar: '#d8cfc0', renk: '#6b4640', levha: false },
  { ad: 'dogu', O: [764.2, -205.4], U: [0.1458, -0.9893], kat: 3, r: [[-19.6, 1.9, 18.8, 15.6], [-16.2, -4.3, 18.8, 15.6]], kapi: [8.4, -4.3], duvar: '#e9e1cf' },
].map((s) => { const W = cerceve(s.O, s.U), { halka, enb } = birlesim(s.r); return { ...s, W, halka: halka.map((q) => W(...q)), enb }; });
const OKUL_YAZI = new Set(['hastaneyani', 'halka', 'uzun', 'kuzey', 'avlu', 'hac', 'dogu']); // tabela: yerleşkedeki ana yapılar
// beton bahçeler ve sahalar. tur: pota | voleybol | hali (tel çitli)
const BETON = [[[-739, -1478.5], [-680, -1526], [-652, -1449.5], [-691, -1418.5]], [[-1328, -2360], [-1376, -2305], [-1368, -2290], [-1396, -2262], [-1378, -2238], [-1350, -2268], [-1310, -2289], [-1284, -2322], [-1262, -2336], [-1300, -2378]], [[578, -150], [634, -152], [634, -122], [628, -120], [630, -88], [606, -88], [605, -118], [578, -118]], [[755, -255], [794, -238], [790, -215], [784, -180], [743, -186]], [[-906, -1690], [-896, -1718], [-888, -1714], [-899, -1686], [-868, -1674], [-876, -1655], [-912, -1672]]];
const SAHA = [
  { p: [[-1348.5, -2293], [-1331.5, -2311.8], [-1321.5, -2302.8], [-1338.5, -2284]], tur: 'pota', renk: '#dcd6c6' }, { p: [[-1334, -2281.5], [-1318, -2299.3], [-1308.5, -2290], [-1325, -2273]], tur: 'pota', renk: '#dcd6c6' },
  { p: [[-697, -1430.3], [-680.6, -1443.6], [-672.6, -1435.2], [-690.6, -1420.6]], tur: 'pota', renk: '#d8d0be' },
  { p: [[-941.6, -1708.6], [-934.6, -1725], [-907, -1712.8], [-913.8, -1696.2]], tur: 'voleybol', renk: '#c9bfac' }, { p: [[-948.4, -1691.6], [-942, -1707.6], [-914.4, -1695.2], [-922, -1679]], tur: 'voleybol', renk: '#c9bfac' },
  { p: [[585.4, -75.6], [630.2, -77.2], [631.2, -54.6], [587, -51.6]], tur: 'hali', renk: '#c8b071' },
];
const OKUL_DUVAR = [[[-740.6, -1477.6], [-691.3, -1417], [-650.6, -1449.4], [-679.6, -1528.2], [-719, -1496.4]]]; // kapı kuzeybatı kenarında
const BAYRAK = [[-706, -1462], [-1322, -2330], [604, -141], [760, -240], [-880, -1668]];
// beyaz örtülü salon: tonoz, üç koyu kaburga (uyduda)
const TONOZ = { W: cerceve([495.2, -131.4], [41.9, -17.5]), L: 45, en: 24.6, h: 9, kaburga: [0.06, 0.5, 0.94] };

const TOKI_T = TOKI.map((t) => dik(TOKI_R).map((q) => t.W(...q))), TONOZ_T = dik([-TONOZ.L / 2, -TONOZ.en / 2, TONOZ.L / 2, TONOZ.en / 2]).map((q) => TONOZ.W(...q)), EK_T = dik(EK_BINA.r[0]).map((q) => cerceve(EK_BINA.O, EK_BINA.U)(...q));
const TABAN = { kanat: KANAT, orta: ORTA_T, salon: daire(SALON_H.o, SALON_H.r, 20), ekbina: EK_T, tonoz: TONOZ_T }; TOKI_T.forEach((p, i) => { TABAN['blok' + (i + 1)] = p; });
for (const s of OKUL) { TABAN['okul-' + s.ad] = s.halka; for (const e of s.ek ?? []) TABAN[`okul-${s.ad}-ek`] = dik(e.r).map((q) => s.W(...q)); }
const KAMELYA_T = KAMELYA.map(([x, z, a]) => dik([-3.1, -3.1, 3.1, 3.1]).map((q) => cerceve([x, z], [Math.cos(a), Math.sin(a)])(...q))); // altı açık: otomatik kutu kalkar, taban konmaz
const buyut = (P, d) => { const o = orta(P); return P.map((q) => { const l = uz(o, q) || 1; return [q[0] + ((q[0] - o[0]) / l) * d, q[1] + ((q[1] - o[1]) / l) * d]; }); };
const SINIR = [daire(MEYDAN.o, MEYDAN.r + 0.8, 20), OTOPARK, ARKA_AVLU, ...BETON, ...SAHA.map((s) => buyut(s.p, 1.5))], KUTU = SINIR.map((p) => [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))]);
export const KAMU_YER = [{ x: -780, z: -1530, r: 130 }, { x: -110, z: -1940, r: 125 }, { x: -690, z: -1472, r: 65 }, { x: -885, z: -1705, r: 65 }, { x: -1335, z: -2310, r: 110 }, { x: 680, z: -160, r: 135 }, { x: 494, z: -131, r: 35 }];
const TABAN_K = Object.values(TABAN).map((p) => [p, Math.min(...p.map((q) => q[0])) - 1.6, Math.min(...p.map((q) => q[1])) - 1.6, Math.max(...p.map((q) => q[0])) + 1.6, Math.max(...p.map((q) => q[1])) + 1.6]);
const tabanda = (x, z, d) => TABAN_K.some(([p, a, b, c, e]) => x > a && x < c && z > b && z < e && (icinde(x, z, p) || p.some((q, i) => { const w = p[(i + 1) % p.length], dx = w[0] - q[0], dz = w[1] - q[1], t = kis(((x - q[0]) * dx + (z - q[1]) * dz) / (dx * dx + dz * dz || 1)); return Math.hypot(q[0] + dx * t - x, q[1] + dz * t - z) < d; })));
export const kamuBos = (x, z) => tabanda(x, z, 1.6) || KUTU.some((k, i) => x > k[0] && x < k[2] && z > k[1] && z < k[3] && icinde(x, z, SINIR[i]));

export function kamuVeri(sehir) { // başka ilçede, boş veride ve ikinci çağrıda iş yapmaz
  if (!Array.isArray(sehir?.binalar) || sehir.diyadinKamu) return 0; const uygun = (b) => !b.ozel && b.p && (Array.isArray(b.p[0]) ? b.p.length : b.p.length / 2) > 2, O = sehir.binalar.map((b) => { if (!uygun(b)) return null; const p = b.p; if (Array.isArray(p[0])) return orta(p); const n = p.length / 2; let x = 0, z = 0; for (let i = 0; i < n; i++) { x += p[i * 2] / n; z += p[i * 2 + 1] / n; } return [x, z]; });
  if (Object.values(TABAN).filter((t) => { const o = orta(t), a = alan(t); return O.some((q, i) => q && uz(q, o) < 5 && Math.abs(alan(cift(sehir.binalar[i].p)) / a - 1) < 0.35); }).length < 3) return 0; // yeri ve boyu tutan en az üç yapı yoksa burası Diyadin değil
  const once = sehir.binalar.length, yer = (x, z) => tabanda(x, z, 0) || KAMELYA_T.some((p) => icinde(x, z, p));
  const YK = [...TABAN_K.map((t) => t.slice(1)), ...KAMELYA_T.map((p) => [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))])]; // çizilen yapıların kutuları: hiçbirine değmeyen evin örnek noktaları tek tek sorulmaz
  sehir.binalar = sehir.binalar.filter((b, i) => { if (!O[i] || !KAMU_YER.some((k) => uz(O[i], [k.x, k.z]) < k.r + 30)) return true; const p = cift(b.p), x = p.map((q) => q[0]), z = p.map((q) => q[1]), a = Math.min(...x), c = Math.min(...z), w = Math.max(...x) - a, h = Math.max(...z) - c, deger = YK.some((q) => q[0] < a + w + 0.1 && q[2] > a - 0.1 && q[1] < c + h + 0.1 && q[3] > c - 0.1); let n = 0, k = 0; for (let u = 0.5; u < 12; u++) for (let v = 0.5; v < 12; v++) { const q = [a + (w * u) / 12, c + (h * v) / 12]; if (icinde(q[0], q[1], p)) { if (!deger) return true; n++; if (yer(q[0], q[1])) k++; } } return k < n * 0.4; }); // tabanının onda dördü burada çizilen yapının altında kalan kutu kalkar
  for (const [k, p] of Object.entries(TABAN)) sehir.binalar.push({ id: 'ozel-diyadin-' + k, p: p.flat().map(bir), kat: 0, tarihi: 0, osm: 0, ozel: true });
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !tabanda(x, z, 1.2) && !SAHA.some((s) => icinde(x, z, s.p)) && uz([x, z], MEYDAN.o) > MEYDAN.r);
  if (sehir.mahalleDuvar) { const T = Object.values(TABAN), DK = [...kutular(T, 0.1), ...kutular(OKUL_DUVAR, 2.6)], yakin = (q) => OKUL_DUVAR.some((D) => D.some((a, i) => { if (!i) return false; const b = D[i - 1], dx = b[0] - a[0], dz = b[1] - a[1], t = kis(((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz)); return Math.hypot(a[0] + dx * t - q[0], a[1] + dz * t - q[1]) < 2.5; })); sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => { const p = cift(w.p ?? w); if (p.length > 1 && uzakta(p, DK)) return true; const n = p.flatMap((a, i) => (i ? sirala(5, (k) => ara(p[i - 1], a, k / 4)) : [])); return !n.some((q) => T.some((t) => icinde(...q, t))) && n.filter(yakin).length * 2 < n.length; }); }
  (sehir.sehirZemin ??= []).push(...[OTOPARK, ARKA_AVLU, ...BETON].map((p) => ({ p: p.flat().map(bir), t: 'otopark' }))); (sehir.agacOlculu ??= []).push(...[OTOPARK, ARKA_AVLU, ...BETON, ...SAHA.map((s) => s.p)].map((p) => p.flat().map(bir)));
  (sehir.otoparkArac ??= []).push(...ARAC.map(([x, z, y]) => [bir(x), bir(z), y])); sehir.diyadinKamu = true; return once + Object.keys(TABAN).length - sehir.binalar.length;
}

// ================= yapı araçları (diyadin-stat.js de kullanır) =================
const _c = new THREE.Color(), UST = [0, 1, 0], ALT = [0, -1, 0], AW = 1024, AH = 2048;
// Atlas: şeritler yatayda döner (80 piksel = 1 m). birim: bir pencere aralığının genişliği (piksel); gor: penceredeki kabartma [orta, en, alt, boy] metre; balkon aynı biçimde
const SERIT = { kenet: [0, 64], okul: [64, 272], blok: [336, 236], konut: [572, 236], hast: [808, 284], siva: [1092, 128], perde: [1220, 176], zar: [1396, 64], bant: [1460, 80] };
const BIRIM = { okul: { px: 256, gor: [[0.5, 1.9, 0.95, 1.65]] }, blok: { px: 512, gor: [[0.16, 1.3, 0.95, 1.35]], balkon: [0.56, 2.7] }, konut: { px: 256, gor: [[0.5, 1.4, 0.95, 1.4]] }, hast: { px: 256, gor: [[0.5, 2.3, 0.95, 1.75]] }, perde: { px: 256, gor: [] } };
const HUCRE = { kapi: [0, 1544, 256, 176], kapiB: [256, 1544, 160, 176], tek: [416, 1544, 128, 160], panel: [544, 1544, 192, 128], bayrak: [736, 1544, 126, 84], duz: [880, 1550, 24, 24], lamba: [920, 1550, 24, 24], kepenk: [544, 1676, 192, 128], yaziH: [0, 1810, 512, 112], yaziA: [512, 1810, 256, 96], yaziO: [768, 1810, 256, 96], yaziD: [0, 1926, 640, 112] };
const hu = (ad, s, t) => { const [x, y, w, h] = HUCRE[ad]; return [(x + 2 + (w - 4) * s) / AW, 1 - (y + 2 + (h - 4) * (1 - t)) / AH]; }, sv = (ad, t) => { const [y, h] = SERIT[ad]; return 1 - (y + 3 + (h - 6) * (1 - t)) / AH; };
const DUZ_UV = hu('duz', 0.5, 0.5), LAMBA_UV = hu('lamba', 0.5, 0.5), KARE = [[0, 0], [1, 0], [1, 1], [0, 1]];

class Orgu { // köşeler dünya koordinatında toplanır, geo(K) başlangıca göre yazar
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.k = 0; }
  cok(N, renk, dis, uv, nk = null) { // dışbükey çokgen; dis: dışarı yönü (yaklaşık); uv: köşe başına; nk: köşe normalleri (yumuşak yüzey)
    let nx = 0, ny = 0, nz = 0; for (let i = 0; i < N.length; i++) { const a = N[i], b = N[(i + 1) % N.length]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
    const l = Math.hypot(nx, ny, nz); if (l < 1e-6) return; nx /= l; ny /= l; nz /= l; if (nx * dis[0] + ny * dis[1] + nz * dis[2] < 0) { N = [...N].reverse(); uv = [...uv].reverse(); if (nk) nk = [...nk].reverse(); nx = -nx; ny = -ny; nz = -nz; }
    _c.set(renk); N.forEach((q, i) => { this.p.push(...q); this.n.push(...(nk ? nk[i] : [nx, ny, nz])); this.c.push(_c.r, _c.g, _c.b); this.u.push(...uv[i]); });
    for (let i = 1; i + 1 < N.length; i++) this.i.push(this.k, this.k + i, this.k + i + 1); this.k += N.length;
  }
  geo(K) {
    const g = new THREE.BufferGeometry(), p = new Float32Array(this.p.length); for (let i = 0; i < p.length; i++) p[i] = this.p[i] - K[i % 3];
    for (const [ad, L, b] of [['position', p, 3], ['normal', new Float32Array(this.n), 3], ['color', new Float32Array(this.c), 3], ['uv', new Float32Array(this.u), 2]]) g.setAttribute(ad, new THREE.BufferAttribute(L, b));
    g.setIndex(new THREE.BufferAttribute(this.k > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
}

export function kurucu(mobil, Y) { // Y(x, z): arazi kotu
  const A = new Orgu(), T = new Orgu(), B = { A, T, mobil, Y, engel: [], yuru: [], lamba: [] }; let tohum = 7; const ras = (n) => { tohum = (Math.imul(tohum, 1103515245) + 12345) >>> 0; return (tohum >>> 8) % n; };
  // cephe çerçevesi: dışarıdan bakınca a sol, b sağ köşe; F(s sağa, y yukarı, o dışarı)
  B.yuz = (a, b, y0 = 0) => { const L = uz(a, b) || 1e-6, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, F = (s, y, o = 0) => [a[0] + dx * s - dz * o, y0 + y, a[1] + dz * s + dx * o]; F.L = L; F.y0 = y0; F.n = [-dz, 0, dx]; F.d = [dx, 0, dz]; F.eksi = [-dx, 0, -dz]; F.arka = [dz, 0, -dx]; F.yer = (s, o = 0) => Y(a[0] + dx * s - dz * o, a[1] + dz * s + dx * o) - y0; F.xz = (s, o = 0) => [a[0] + dx * s - dz * o, a[1] + dz * s + dx * o]; return F; };
  B.dort = (F, s0, s1, y0, y1, o = 0) => [F(s0, y0, o), F(s1, y0, o), F(s1, y1, o), F(s0, y1, o)];
  B.duz = (N, renk, dis, nk) => A.cok(N, renk, dis, N.map(() => DUZ_UV), nk);
  // pürüzlü sıva ya da beton: şerit yatayda sürer, düşeyde çokgenin boyuna yayılır (şeridin kenarı kullanılmaz: uzakta komşu şeridin gece ışığı sızar)
  B.siva = (N, renk, dis) => { const yat = Math.abs(dis[1]) > 0.7, U = N.map((q) => (yat ? q[0] : Math.abs(dis[0]) > Math.abs(dis[2]) ? q[2] : q[0]) / 12.8), V = N.map((q) => (yat ? q[2] : q[1])), a = Math.min(...V), b = Math.max(...V, a + 0.01); A.cok(N, renk, dis, N.map((_, i) => [U[i], sv('siva', 0.16 + (0.68 * (V[i] - a)) / (b - a))])); };
  B.resim = (F, s0, s1, y0, y1, o, ad, renk = '#ffffff') => A.cok(B.dort(F, s0, s1, y0, y1, o), renk, F.n, KARE.map(([s, t]) => hu(ad, s, t)));
  B.serit = (F, s0, s1, y0, y1, o, ad, m = 12.8, renk = '#ffffff') => { const k = ras(8) / 8; A.cok(B.dort(F, s0, s1, y0, y1, o), renk, F.n, [[k + s0 / m, sv(ad, 0)], [k + s1 / m, sv(ad, 0)], [k + s1 / m, sv(ad, 1)], [k + s0 / m, sv(ad, 1)]]); };
  B.kutu = (F, s0, s1, y0, y1, o0, o1, renk, { alt = false, arka = false, ust = true, uc = true, on = true, ustRenk = renk } = {}) => {
    const q = (L, d, r = renk) => B.duz(L.map((v) => F(...v)), r, d);
    if (on) q([[s0, y0, o1], [s1, y0, o1], [s1, y1, o1], [s0, y1, o1]], F.n); if (arka) q([[s0, y0, o0], [s1, y0, o0], [s1, y1, o0], [s0, y1, o0]], F.arka);
    if (uc) { q([[s0, y0, o0], [s0, y0, o1], [s0, y1, o1], [s0, y1, o0]], F.eksi); q([[s1, y0, o0], [s1, y0, o1], [s1, y1, o1], [s1, y1, o0]], F.d); }
    if (ust) q([[s0, y1, o0], [s1, y1, o0], [s1, y1, o1], [s0, y1, o1]], UST, ustRenk); if (alt) q([[s0, y0, o0], [s1, y0, o0], [s1, y0, o1], [s0, y0, o1]], ALT);
  };
  B.boru = (p, q, r, renk, m = mobil ? 3 : 6, r2 = r) => { // iki nokta arası prizma
    const d = [0, 1, 2].map((e) => q[e] - p[e]), l = Math.hypot(...d) || 1, t = d.map((v) => v / l), a = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let u = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]]; const lu = Math.hypot(...u); u = u.map((v) => v / lu); const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
    const n = (k) => { const s = (k / m) * 2 * Math.PI; return [0, 1, 2].map((e) => u[e] * Math.cos(s) + w[e] * Math.sin(s)); }; for (let k = 0; k < m; k++) { const a1 = n(k), b1 = n(k + 1); B.duz([p.map((v, e) => v + a1[e] * r), p.map((v, e) => v + b1[e] * r), q.map((v, e) => v + b1[e] * r2), q.map((v, e) => v + a1[e] * r2)], renk, n(k + 0.5), [a1, b1, b1, a1]); }
  };
  B.direk = (x, z, y1, r, renk) => { B.boru([x, Y(x, z) - 0.4, z], [x, y1, z], r, renk); B.engel.push([x, z, x, z + 0.01, r + 0.08]); };
  B.kot = (P) => Math.max(...P.map((q, i) => Math.max(Y(...q), Y(...ara(q, P[(i + 1) % P.length], 0.5)))));
  // katlı cephe: her kat bir şerit, pencere aralığı tam sayıya yuvarlanır; bilgisayarda denizlik, kat silmesi, balkon
  B.cephe = (F, { kat, kh, bant, renk, s0 = 0, s1 = F.L, y = 0, kabart = !mobil, silme = '#d8d4ca', sagir = false }) => {
    const b = BIRIM[bant], en = b.px / 80, pn = AW / b.px, L = s1 - s0, n = sagir || L < en * 0.6 ? 0 : Math.max(1, Math.round(L / en)), g = L / (n || 1);
    for (let k = 0; k < kat; k++) {
      const y0 = y + k * kh, N = B.dort(F, s0, s1, y0, y0 + kh); if (!n) { B.siva(N, renk, F.n); continue; }
      const i0 = ras(pn), u0 = i0 / pn, u1 = (i0 + n) / pn; A.cok(N, renk, F.n, [[u0, sv(bant, 0)], [u1, sv(bant, 0)], [u1, sv(bant, 1)], [u0, sv(bant, 1)]]); if (!kabart) continue;
      for (let i = 0; i < n; i++) { for (const [c, w, a] of b.gor) { const m = s0 + (i + c) * g, h = (w * g) / en / 2 + 0.08; B.kutu(F, m - h, m + h, y0 + a - 0.1, y0 + a, 0, 0.14, silme, { alt: true, uc: false }); } if (b.balkon && (k || y0 > 0.5)) { const [c, w] = b.balkon, m = s0 + (i + c) * g, h = (w * g) / en / 2 + 0.1; B.kutu(F, m - h, m + h, y0 - 0.14, y0 + 0.95, 0, 1.25, silme, { alt: true, ustRenk: '#b9b4a8' }); } }
      if (k && !b.balkon) B.kutu(F, s0, s1, y0 - 0.06, y0 + 0.06, 0, 0.05, silme, { ust: false, uc: false });
    }
  };
  // subasman: duvar dibi araziye iner
  B.dip = (F, renk = '#a9a59b', ust = 0.12) => { const d = Math.min(F.yer(0), F.yer(F.L / 2), F.yer(F.L)) - 0.6; B.siva(B.dort(F, -0.04, F.L + 0.04, d, ust, 0.06), renk, F.n); if (!mobil) B.duz([F(0, ust, 0), F(F.L, ust, 0), F(F.L + 0.04, ust, 0.06), F(-0.04, ust, 0.06)], renk, UST); };
  // tek dikdörtgenin kırma çatısı; dokunun yatay yeri çerçeveden gelir: üst üste binen düzlemler aynı görünür
  B.kirma = (W, [u0, v0, u1, v1], y, renk, { egim = 0.36, besik = false, uc = '#e6e2d8' } = {}) => {
    const uzun = u1 - u0 >= v1 - v0, w = (uzun ? v1 - v0 : u1 - u0) / 2, h = w * egim, G = (a, b, yy) => { const q = uzun ? W(a, b) : W(b, a); return [q[0], yy, q[1]]; }, [a0, a1, b0, b1] = uzun ? [u0, u1, v0, v1] : [v0, v1, u0, u1], m = (b0 + b1) / 2, k = besik ? 0 : w, r0 = a0 + k, r1 = a1 - k, U = W.U, yu = (a, b) => { const [p, q] = uzun ? [a, b] : [b, a]; return [U[0] * p - U[1] * q, 1.5, U[1] * p + U[0] * q]; }, t0 = sv('kenet', 0.1), t1 = sv('kenet', 0.9);
    A.cok([G(a0, b1, y), G(a1, b1, y), G(r1, m, y + h), G(r0, m, y + h)], renk, yu(0, 1), [[a0 / 8, t0], [a1 / 8, t0], [r1 / 8, t1], [r0 / 8, t1]]); A.cok([G(a0, b0, y), G(a1, b0, y), G(r1, m, y + h), G(r0, m, y + h)], renk, yu(0, -1), [[a0 / 8, t0], [a1 / 8, t0], [r1 / 8, t1], [r0 / 8, t1]]);
    for (const [a, r, s] of [[a0, r0, -1], [a1, r1, 1]]) { const N = [G(a, b0, y), G(a, b1, y), G(r, m, y + h)]; if (besik) B.siva(N, uc, [yu(s, 0)[0], 0, yu(s, 0)[2]]); else A.cok(N, renk, yu(s, 0), [[b0 / 8, t0], [b1 / 8, t0], [m / 8, t1]]); } return y + h;
  };
  // kütlelerin birleşik kırma çatısı: saçak alnı, altı ve damlar. R: en büyük dikdörtgenler
  B.damlar = (W, R, y, sacak, renk, { alin = '#e4e0d6', kal = 0.24, ...o } = {}) => {
    const G = R.map(([a, b, c, d]) => [a - sacak, b - sacak, c + sacak, d + sacak]), { halka, enb } = birlesim(G), H = halka.map((q) => W(...q)); H.forEach((a, i) => { const F = B.yuz(a, H[(i + 1) % H.length], y); B.duz(B.dort(F, 0, F.L, 0, kal), alin, F.n); });
    for (const r of enb) { B.duz(dik(r).map((q) => W(...q)).map((q) => [q[0], y, q[1]]), '#cfcac0', ALT); B.kirma(W, r, y + kal, renk, o); }
  };
  B.duzDam = (W, r, y, { renk = '#c9c5bb', kor = '#e4e0d6', h = 0.5 } = {}) => { const P = dik(r).map((q) => W(...q)); B.siva(P.map((q) => [q[0], y + 0.02, q[1]]), renk, UST); P.forEach((_, i) => { const a = P[(i + 1) % 4], b = P[i], F0 = B.yuz(a, b, y), F = F0.n[0] * (a[0] - orta(P)[0]) + F0.n[2] * (a[1] - orta(P)[1]) > 0 ? F0 : B.yuz(b, a, y); B.kutu(F, -0.12, F.L + 0.12, 0, h, -0.18, 0.12, kor, { arka: true, uc: false }); }); };
  // araziye uyan yama (dörtgen); yürünür
  B.yama = (P, e, renk, { adim = mobil ? 5 : 4, kenar = null } = {}) => { const n = Math.max(1, Math.round(uz(P[0], P[1]) / adim)), m = Math.max(1, Math.round(uz(P[1], P[2]) / adim)), q = (i, j) => { const w = ara(ara(P[0], P[1], i / n), ara(P[3], P[2], i / n), j / m); return [w[0], Y(...w) + e, w[1]]; }, v = (j) => sv('siva', j & 1 ? 0.84 : 0.16); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) A.cok([q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], renk, UST, [[(i * adim) / 12.8, v(j)], [((i + 1) * adim) / 12.8, v(j)], [((i + 1) * adim) / 12.8, v(j + 1)], [(i * adim) / 12.8, v(j + 1)]]);
    if (kenar) P.forEach((a, i) => B.cizgi(a, P[(i + 1) % 4], 0.3, kenar, e + 0.03)); };
  B.cizgi = (a, b, en, renk = '#eceae2', e = 0.09) => { const l = uz(a, b), n = Math.max(1, Math.ceil(l / (mobil ? 9 : 5))), nx = (-(b[1] - a[1]) / l) * (en / 2), nz = ((b[0] - a[0]) / l) * (en / 2), q = (t, s) => { const [x, z] = ara(a, b, t); return [x + nx * s, Y(x, z) + e, z + nz * s]; }; for (let i = 0; i < n; i++) B.duz([q(i / n, 1), q((i + 1) / n, 1), q((i + 1) / n, -1), q(i / n, -1)], renk, UST); };
  B.basamak = (F, s0, s1, der, renk) => { // giriş sahanlığı ve dışarı inen basamaklar; yürüme yüzeyi rampa gibi
    const dip = F.yer((s0 + s1) / 2, der + 1.2), H = Math.max(0.12, -dip), n = Math.max(1, Math.round(H / 0.17)), a = 0.32; B.kutu(F, s0, s1, dip - 0.6, 0, 0, der, renk); for (let i = 1; i < n; i++) B.kutu(F, s0, s1, dip - 0.6, -(H * i) / n, der + a * (i - 1), der + a * i, renk);
    const f = (x, z) => { const p = F(0, 0, 0), s = (x - p[0]) * F.d[0] + (z - p[2]) * F.d[2], o = (x - p[0]) * F.n[0] + (z - p[2]) * F.n[2], son = der + a * (n - 1) + 0.3; if (s < s0 || s > s1 || o < 0 || o > son) return null; return F.y0 - (o > der ? (H * (o - der)) / (son - der) : 0); }; f.yer = sirala(4, (i) => F.xz(s0 + ((s1 - s0) * i) / 3, der / 2 + 0.5)); B.yuru.push(f);
    // sahanlığın yüksek yanları: içinden geçilmez, yandan zıplanıp çıkılmaz (basamakların alçak ucu açık kalır)
    for (const s of [s0 + 0.06, s1 - 0.06]) { let o = 0; for (let q = 0.2; q < der + a * n; q += 0.2) { const [x, z] = F.xz(s, q), y = f(x, z); if (y === null || y - Y(x, z) < 0.5) break; o = q; } if (o > 0.6) B.engel.push([...F.xz(s, 0), ...F.xz(s, o - 0.1), 0.03]); } };
  B.isik = (F, s, y, o, a = 0.45, b = 0.3) => { A.cok([F(s - a, y, o - b), F(s + a, y, o - b), F(s + a, y, o + b), F(s - a, y, o + b)], '#ffffff', ALT, KARE.map(() => LAMBA_UV)); B.lamba.push(F(s, y - 0.1, o)); };
  B.duvar = (P, Q, h, renk, ust, kal = 0.22) => { // araziye uyan bahçe duvarı
    const F = B.yuz(P, Q), n = Math.max(1, Math.round(F.L / (mobil ? 14 : 7))), k = kal / 2; for (let i = 0; i < n; i++) { const a = (F.L * i) / n, b = (F.L * (i + 1)) / n, ya = F.yer(a), yb = F.yer(b); for (const [o, d] of [[k, F.n], [-k, F.arka]]) B.siva([F(a, ya - 0.5, o), F(b, yb - 0.5, o), F(b, yb + h, o), F(a, ya + h, o)], renk, d); B.duz([F(a, ya + h, -k - 0.04), F(b, yb + h, -k - 0.04), F(b, yb + h, k + 0.04), F(a, ya + h, k + 0.04)], ust, UST); }
    for (const [s, d] of [[0, F.eksi], [F.L, F.d]]) B.siva([F(s, F.yer(s) - 0.5, -k), F(s, F.yer(s) - 0.5, k), F(s, F.yer(s) + h, k), F(s, F.yer(s) + h, -k)], renk, d); B.engel.push([...P, ...Q, k + 0.05]); };
  B.bayrak = (x, z, h = 8) => { const y = Y(x, z); B.boru([x, y - 0.3, z], [x, y + h, z], 0.06, '#e6e8e8', mobil ? 3 : 6, 0.04); B.engel.push([x, z, x, z + 0.01, 0.3]); const m = mobil ? 1 : 4, G = 2.1, f = (t) => [x + 0.06 + t * G * 0.93, z + Math.sin(t * 5.2) * 0.16 * t]; for (let i = 0; i < m; i++) { const a = i / m, b = (i + 1) / m, [xa, za] = f(a), [xb, zb] = f(b), t = y + h - 0.15, N = [[xa, t - 1.4 - 0.2 * a, za], [xb, t - 1.4 - 0.2 * b, zb], [xb, t - 0.2 * b, zb], [xa, t - 0.2 * a, za]]; for (const d of [1, -1]) A.cok(N, '#ffffff', [0, 0, d], [hu('bayrak', a, 0), hu('bayrak', b, 0), hu('bayrak', b, 1), hu('bayrak', a, 1)]); } };
  B.tel = (a, b, h, adim = 5) => { // tel çit: direkler, üst ve alt boru, bilgisayarda örgü
    const F = B.yuz(a, b), n = Math.max(1, Math.round(F.L / adim)), C = '#7d8a86'; for (let i = 0; i < n; i++) { const p = (F.L * i) / n, q = (F.L * (i + 1)) / n, yp = F.yer(p), yq = F.yer(q); B.boru(F(p, yp - 0.3), F(p, yp + h), 0.045, C, 3); for (const k of mobil ? [h - 0.04] : [0.15, h / 2, h - 0.04]) B.boru(F(p, yp + k), F(q, yq + k), 0.03, C, 3); if (!mobil) T.cok([F(p, yp + 0.05), F(q, yq + 0.05), F(q, yq + h), F(p, yp + h)], '#dfe6e2', F.n, [[p / 0.6, 0], [q / 0.6, 0], [q / 0.6, h / 0.6], [p / 0.6, h / 0.6]]); } B.boru(F(F.L, F.yer(F.L) - 0.3), F(F.L, F.yer(F.L) + h), 0.045, C, 3); B.engel.push([...a, ...b, 0.12]); };
  // giriş: öne çıkan söve, çift kanat kapı, iki direkli saçak, basamak; isteğe bağlı tabela
  B.giris = (F, s, { en = 3.6, y = 3.1, der = 3.4, hucre = 'kapi', yazi = null, renk = '#d9cfba', sac = '#8b2d2f', yaziEn = 3.4 } = {}) => {
    const g = en / 2 + 0.7; B.kutu(F, s - g, s + g, 0, y + 0.25, 0, 0.3, renk); B.resim(F, s - en / 2, s + en / 2, 0, y - 0.45, 0.32, hucre); B.basamak(F, s - g - 0.5, s + g + 0.5, der, '#bdb8ac'); B.kutu(F, s - g - 0.3, s + g + 0.3, y, y + 0.28, 0, der, sac, { alt: true });
    for (const e of [-1, 1]) { const p = F(s + e * (g - 0.05), 0, der - 0.35); B.boru([p[0], F.y0 - 0.1, p[2]], [p[0], F.y0 + y + 0.02, p[2]], 0.11, '#d5d2ca'); B.engel.push([p[0], p[2], p[0], p[2] + 0.01, 0.2]); }
    B.isik(F, s, y - 0.02, der * 0.55); if (yazi) { const w = yaziEn / 2, h = yaziEn * (yazi === 'yaziH' ? 0.219 : 0.375); B.kutu(F, s - w - 0.08, s + w + 0.08, y + 0.3, y + 0.46 + h, der - 0.5, der - 0.36, renk, { arka: true }); B.resim(F, s - w, s + w, y + 0.38, y + 0.38 + h, der - 0.345, yazi); }
  };
  // iki pota ya da voleybol direği; P sahanın köşeleri, uzun kenar 0–1 yönü değilse çevrilir
  B.saha = (P, tur, renk) => {
    if (uz(P[0], P[1]) < uz(P[1], P[2])) P = [P[1], P[2], P[3], P[0]]; const L = uz(P[0], P[1]), Wm = uz(P[1], P[2]), q = (a, b) => ara(ara(P[0], P[1], a), ara(P[3], P[2], a), b), pa = 0.8 / L, pb = 0.8 / Wm; B.yama(P, 0.06, renk, { kenar: '#a39d8f' }); const c = [q(pa, pb), q(1 - pa, pb), q(1 - pa, 1 - pb), q(pa, 1 - pb)], BY = '#f1efe6'; c.forEach((a, i) => B.cizgi(a, c[(i + 1) % 4], 0.1, BY)); B.cizgi(q(0.5, pb), q(0.5, 1 - pb), 0.1, BY);
    const d = [(P[1][0] - P[0][0]) / L, (P[1][1] - P[0][1]) / L]; if (tur === 'voleybol') { const a = q(0.5, 0.06), b = q(0.5, 0.94); for (const p of [a, b]) B.direk(...p, Y(...p) + 2.5, 0.06, '#5f6f86'); const F = B.yuz(a, b, Math.min(Y(...a), Y(...b))); for (const n of [F.n, F.arka]) B.duz(B.dort(F, 0, F.L, 2.28, 2.42), '#f2f2ee', n); return; }
    const r = Math.min(1.8, Wm * 0.18); if (!mobil) for (let i = 0; i < 16; i++) { const o = q(0.5, 0.5), k = (t) => [o[0] + r * Math.cos(t), o[1] + r * Math.sin(t)]; B.cizgi(k((i / 16) * 2 * Math.PI), k(((i + 1) / 16) * 2 * Math.PI), 0.1, BY); }
    for (const e of [0, 1]) { const s = e ? -1 : 1; if (tur === 'pota') { const p = q(e ? 1 - 0.3 / L : 0.3 / L, 0.5), y = Y(...p), t = [p[0] + d[0] * s * 1.3, p[1] + d[1] * s * 1.3]; B.direk(...p, y + 3.1, 0.08, '#4f6f9a'); B.boru([p[0], y + 3, p[1]], [t[0], y + 3.2, t[1]], 0.06, '#4f6f9a', 3); const w = [-d[1] * 0.9, d[0] * 0.9], F = B.yuz([t[0] - w[0], t[1] - w[1]], [t[0] + w[0], t[1] + w[1]], y); for (const o of [F.n, F.arka]) B.duz(B.dort(F, 0, 1.8, 2.75, 3.8), '#eef0ee', o); const h = [t[0] + d[0] * s * 0.35, t[1] + d[1] * s * 0.35]; B.boru([h[0], y + 3, h[1]], [h[0], y + 3.05, h[1]], 0.23, '#c8553a', mobil ? 4 : 8); }
      else { const a = q(e ? 1 - pa : pa, 0.5 - 1.6 / Wm), b = q(e ? 1 - pa : pa, 0.5 + 1.6 / Wm), y = Math.max(Y(...a), Y(...b)); for (const p of [a, b]) B.direk(...p, y + 2, 0.06, '#f4f4f0'); B.boru([a[0], y + 2, a[1]], [b[0], y + 2, b[1]], 0.06, '#f4f4f0'); } }
  };
  B.parkCiz = (a, b, d, h, en = 2.6) => { const n = Math.max(1, Math.floor(uz(a, b) / en)); for (let i = 0; i <= n; i++) { const q = ara(a, b, i / n); B.cizgi(q, [q[0] + d[0] * h, q[1] + d[1] * h], 0.12, '#dfddd4', 0.07); } };
  B.oyun = (x, z, a) => { // küçük çocuk parkı: kuleli kaydırak ve salıncak
    const W = cerceve([x, z], [Math.cos(a), Math.sin(a)]), y = Y(x, z), n = (u, v, h) => { const q = W(u, v); return [q[0], Y(...q) + h, q[1]]; }, K = '#c8382f', S = '#e2b32f', M = '#2f6db0', r = 0.05; B.yama(dik([-4.5, -3, 4.5, 3]).map((q) => W(...q)), 0.05, '#8f7f6a', { adim: 9 });
    for (const [u, v] of dik([-3.4, -0.7, -2, 0.7])) B.boru(n(u, v, -0.2), n(u, v, 2.7), 0.06, M, 3); const F = B.yuz(W(-3.4, 0.7), W(-2, 0.7), y); B.kutu(F, 0, 1.4, 1.2, 1.3, -1.4, 0, S, { alt: true, arka: true }); { const t = [n(-2.7, 0, 3.4)[0], y + 3.4, n(-2.7, 0, 0)[2]], c = dik([-3.6, -0.9, -1.8, 0.9]).map((q) => W(...q)).map((q) => [q[0], y + 2.65, q[1]]); c.forEach((p, i) => { const q = c[(i + 1) % 4], d = [(p[0] + q[0]) / 2 - t[0], 1, (p[2] + q[2]) / 2 - t[2]]; B.duz([p, q, t], K, d); B.duz([p, q, t], K, d.map((e) => -e)); }); }
    const kay = [n(-2, -0.35, 1.25), n(-2, 0.35, 1.25), n(0.4, 0.35, 0.08), n(0.4, -0.35, 0.08)]; for (const d of [UST, ALT]) B.duz(kay, S, d); B.engel.push([...W(-3.2, 0), ...W(0.2, 0), 0.8]);
    for (const u of [1.6, 4.1]) for (const v of [-0.9, 0.9]) B.boru(n(u, v, -0.2), n(u, 0, 2.3), r, K, 3); B.boru(n(1.6, 0, 2.3), n(4.1, 0, 2.3), r, K, 3); for (const u of [2.3, 3.4]) { for (const e of [-0.2, 0.2]) B.boru(n(u + e, 0, 0.5), n(u + e, 0, 2.3), 0.015, '#8a8f92', 3); const G = B.yuz(W(u - 0.25, 0.12), W(u + 0.25, 0.12), Y(...W(u, 0))); B.kutu(G, 0, 0.5, 0.45, 0.5, -0.24, 0, M, { alt: true, arka: true }); } B.engel.push([...W(1.6, 0), ...W(4.1, 0), 0.5]); };
  return B;
}

// ================= hastane =================
function hastaneCiz(B) {
  const { mobil, Y, A } = B, BEYAZ = '#f2f1ec', DUV = '#e9ebe9', KH = 3.55, KAT = 3, H = KAT * KH, DAM = '#a23438', DAM2 = '#ad3f41', N = mobil ? 9 : 13, FY = B.kot([...KANAT, ...ORTA_T]) + 0.3, th = (i, n = N) => HA[0] + ((HA[1] - HA[0]) * i) / n, n3 = (r, t, y) => { const q = kutup(r, t); return [q[0], y, q[1]]; };
  const t0 = (r) => r / 8, dam = (r0, y0, r1, y1, i, n, renk) => { const a = th(i, n), b = th(i + 1, n); A.cok([n3(r0, a, y0), n3(r0, b, y0), n3(r1, b, y1), n3(r1, a, y1)], renk, UST, [[t0(a * 92), sv('kenet', 0.1)], [t0(b * 92), sv('kenet', 0.1)], [t0(b * 92), sv('kenet', 0.9)], [t0(a * 92), sv('kenet', 0.9)]]); };
  const YI = FY + H + 0.25, YM = YI + 2.2, YB = YM + 0.8, SAC_ = 0.6;
  for (let i = 0; i < N; i++) {
    const a = th(i), b = th(i + 1), cik = i & 1 ? 0.8 : 0, rI = HR.ic - cik, ortada = Math.max(Math.abs(a), Math.abs(b)) * HR.dis < ORTA.r; // batı yüzü uyduda girintili çıkıntılı; orta kütlenin içinde kalan dilime cephe yok
    if (!ortada) { const F = B.yuz(kutup(rI, a), kutup(rI, b), FY); B.cephe(F, { kat: KAT, kh: KH, bant: 'hast', renk: cik ? DUV : BEYAZ }); B.dip(F); B.engel.push([...F.xz(0, -0.3), ...F.xz(F.L, -0.3), 0.3]); /* çıkıntı bina tabanından 0,8 m taşar */ if (cik) for (const [t, e] of [[a, 0], [b, 1]]) { const G = e ? B.yuz(kutup(rI, t), kutup(HR.ic, t), FY) : B.yuz(kutup(HR.ic, t), kutup(rI, t), FY); B.siva(B.dort(G, 0, G.L, G.yer(0) - 0.6, H), DUV, G.n); } }
    if (!ortada) { const F = B.yuz(kutup(HR.dis, b), kutup(HR.dis, a), FY); B.cephe(F, { kat: KAT, kh: KH, bant: 'hast', renk: BEYAZ }); B.dip(F); }
    dam(HR.ic - 0.8 - SAC_, YI, HR.mahya, YM, i, N, DAM); dam(HR.dis + SAC_, YI, HR.mahya, YB, i, N, DAM2);
    { const F = B.yuz(kutup(HR.mahya, a), kutup(HR.mahya, b), YM); B.serit(F, 0, F.L, -0.05, 0.8, 0, 'kenet', 8, '#8d2d31'); } // iki yamaç arasındaki basamak
    for (const [r, y, d] of [[HR.ic - 0.8 - SAC_, YI, -1], [HR.dis + SAC_, YI, 1]]) { const F = d < 0 ? B.yuz(kutup(r, a), kutup(r, b), y) : B.yuz(kutup(r, b), kutup(r, a), y); B.duz(B.dort(F, 0, F.L, -0.25, 0), '#e2dfd6', F.n); const ri = r - d * (SAC_ + 0.9); B.duz([n3(r, a, y - 0.25), n3(r, b, y - 0.25), n3(ri, b, y - 0.25), n3(ri, a, y - 0.25)], '#cfcac0', ALT); }
    if (!mobil && Math.abs(a + b) / 2 > 7 * derece) for (const [r, t] of [[94.4, 0.3], [98.6, 0.75]]) { const c = a + (b - a) * t, y = YI + ((YB - YI) * (HR.dis + SAC_ - r)) / (HR.dis + SAC_ - HR.mahya), q = kutup(r, c), F = B.yuz([q[0] - 0.55, q[1] + 0.55], [q[0] + 0.55, q[1] + 0.55], y); B.kutu(F, 0, 1.1, -0.4, 0.75, -1.1, 0, '#e6e3dc', { arka: true, ustRenk: '#d9d6cf' }); } // çatı bacaları
  }
  for (const e of [0, 1]) { // uçlarda damı aşan beyaz alın duvarı
    const t = HA[e], [r0, r1] = [HR.ic - 1.4, HR.dis + 0.7], F = e ? B.yuz(kutup(r0, t), kutup(r1, t), FY) : B.yuz(kutup(r1, t), kutup(r0, t), FY), s = (r) => (e ? r - r0 : r1 - r), dip = Math.min(F.yer(0), F.yer(F.L)) - 0.6, h0 = H + 0.9, m = s(HR.mahya), hI = YM - FY + 0.55, hD = YB - FY + 0.55, [hl, hr] = e ? [hI, hD] : [hD, hI];
    for (const [o, d] of [[0.3, F.n], [-0.02, F.arka]]) { B.siva([F(0, o > 0 ? dip : H, o), F(m, o > 0 ? dip : H, o), F(m, hl, o), F(0, h0, o)], BEYAZ, d); B.siva([F(m, o > 0 ? dip : H, o), F(F.L, o > 0 ? dip : H, o), F(F.L, h0, o), F(m, hr, o)], BEYAZ, d); }
    B.duz([F(0, h0, -0.02), F(m, hl, -0.02), F(m, hl, 0.3), F(0, h0, 0.3)], '#d9d6cd', UST); B.duz([F(m, hr, -0.02), F(F.L, h0, -0.02), F(F.L, h0, 0.3), F(m, hr, 0.3)], '#d9d6cd', UST); { const [a, b] = [Math.min(hl, hr), Math.max(hl, hr)]; B.duz([F(m, a, -0.02), F(m, a, 0.3), F(m, b, 0.3), F(m, b, -0.02)], BEYAZ, hr > hl ? F.eksi : F.d); }
    for (const [q, d] of [[0, F.eksi], [F.L, F.d]]) B.siva([F(q, dip, -0.02), F(q, dip, 0.3), F(q, h0, 0.3), F(q, h0, -0.02)], BEYAZ, d); for (let k = 0; k < KAT; k++) B.resim(F, m - 0.7, m + 0.7, k * KH + 1, k * KH + 2.6, 0.32, 'tek');
  }
  // ---- orta kütle: batı ucu yarım daire, beşik kavisli kırmızı dam ----
  { const { x0, x1, z, r } = ORTA, H2 = 12.4, KAV = 2.5, n = mobil ? 6 : 10, KM = 3, Pn = (i) => { const t = Math.PI / 2 + (i / n) * Math.PI; return [x0 + r * Math.cos(t), z + r * Math.sin(t)]; };
    for (let i = 0; i < n; i++) { const G = B.yuz(Pn(i + 1), Pn(i), FY); for (let k = 0; k < KM; k++) B.serit(G, 0, G.L, k * KH + 0.12, (k + 1) * KH - 0.12, 0, 'perde', 9.6); B.siva(B.dort(G, 0, G.L, KM * KH, H2), BEYAZ, G.n); if (!mobil) for (let k = 0; k <= KM; k++) B.kutu(G, 0, G.L, k * KH - 0.16, k * KH + 0.16, 0, 0.18, BEYAZ, { alt: true, uc: false }); B.kutu(G, -0.07, G.L + 0.07, H2 - 0.3, H2 + 0.02, 0, 0.45, '#e2dfd6', { alt: true, ust: false }); B.dip(G); }
    for (const s of [1, -1]) { const F = s > 0 ? B.yuz([x0, z + r], [x1, z + r], FY) : B.yuz([x1, z - r], [x0, z - r], FY); B.siva(B.dort(F, 0, F.L, F.yer(F.L / 2) - 0.8, H - 0.5), BEYAZ, F.n); B.serit(F, 0, F.L, H - 0.5, H2, 0, 'bant', 12.8); B.kutu(F, 0, F.L, H2 - 0.3, H2 + 0.02, 0, 0.45, '#e2dfd6', { alt: true, ust: false }); }
    const m = mobil ? 6 : 12, kes = (k, e = 0.45) => { const t = (k / m) * Math.PI; return [Math.cos(t) * (r + e), FY + H2 + Math.sin(t) * KAV + (k && k < m ? 0.12 : 0)]; }, nor = (k) => { const t = (k / m) * Math.PI, a = Math.cos(t) / r, b = Math.sin(t) / KAV, l = Math.hypot(a, b); return [a / l, b / l]; };
    for (let k = 0; k < m; k++) { const [a, ya] = kes(k), [b, yb] = kes(k + 1), [na, ma] = nor(k), [nb, mb] = nor(k + 1), v = [sv('kenet', 0.15), sv('kenet', 0.85)]; A.cok([[x0, ya, z + a], [x1, ya, z + a], [x1, yb, z + b], [x0, yb, z + b]], DAM2, [0, 1, a + b > 0 ? 0.3 : -0.3], [[0, v[0]], [(x1 - x0) / 8, v[0]], [(x1 - x0) / 8, v[1]], [0, v[1]]], [[0, ma, na], [0, ma, na], [0, mb, nb], [0, mb, nb]]); }
    // yarım kubbe uç: orta eksenden yarım daireye inen dilimler
    const j2 = mobil ? 2 : 4, kub = (i, j) => { const t = Math.PI / 2 + (i / n) * Math.PI, f = j / j2, rr = (r + 0.45) * f; return [x0 + rr * Math.cos(t), FY + H2 + KAV * Math.sqrt(Math.max(0, 1 - f * f)) + (j < j2 ? 0.12 : 0), z + rr * Math.sin(t)]; }, kn = (i, j) => { const t = Math.PI / 2 + (i / n) * Math.PI, f = j / j2, a = f / r, b = Math.max(0.02, Math.sqrt(Math.max(0, 1 - f * f))) / KAV, l = Math.hypot(a, b); return [(a / l) * Math.cos(t), b / l, (a / l) * Math.sin(t)]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < j2; j++) { const N4 = j ? [kub(i, j), kub(i + 1, j), kub(i + 1, j + 1), kub(i, j + 1)] : [kub(i, 0), kub(i + 1, 1), kub(i, 1)], K4 = j ? [kn(i, j), kn(i + 1, j), kn(i + 1, j + 1), kn(i, j + 1)] : [kn(i, 0), kn(i + 1, 1), kn(i, 1)]; B.duz(N4, '#a9262c', [Math.cos(Math.PI / 2 + ((i + 0.5) / n) * Math.PI) * 0.3, 1, 0], K4); }
    { const F = B.yuz([x1, z + r + 0.45], [x1, z - r - 0.45], FY), T = sirala(m + 1, (k) => { const [a, y] = kes(k); return [x1, y, z + a]; }); B.duz(T, BEYAZ, F.n[0] > 0 ? F.n : F.arka); B.siva([[x1, FY + H - 2, z + r], [x1, FY + H - 2, z - r], [x1, FY + H2 + 0.1, z - r], [x1, FY + H2 + 0.1, z + r]], BEYAZ, [1, 0, 0]); }
    // giriş: yarım daire saçak, dört direk, tabela
    const RS = r + 3.4, ys = FY + 3.75, ns = mobil ? 6 : 10, a0 = Math.PI * 0.68, a1 = Math.PI * 1.32, sp = (rr, i) => { const t = a0 + ((a1 - a0) * i) / ns; return [x0 + rr * Math.cos(t), z + rr * Math.sin(t)]; };
    for (let i = 0; i < ns; i++) { const [p, q, u, w] = [sp(RS, i), sp(RS, i + 1), sp(r - 0.4, i + 1), sp(r - 0.4, i)], d = [p[0] + q[0] - 2 * x0, 0, p[1] + q[1] - 2 * z], y3 = (L, y) => L.map((e) => [e[0], y, e[1]]); B.duz(y3([p, q, u, w], ys), '#dedbd2', ALT); B.duz(y3([p, q, u, w], ys + 0.5), '#c9c5bb', UST); B.duz([...y3([p, q], ys), ...y3([q, p], ys + 0.5)], '#a92b30', d); }
    for (const i of [0, ns]) { const p = sp(RS, i), q = sp(r - 0.4, i), t = i ? a1 : a0, d = (i ? 1 : -1); B.duz([[p[0], ys, p[1]], [q[0], ys, q[1]], [q[0], ys + 0.5, q[1]], [p[0], ys + 0.5, p[1]]], '#a92b30', [-Math.sin(t) * d, 0, Math.cos(t) * d]); } for (const i of [0.06, 0.34, 0.66, 0.94]) { const p = sp(RS - 0.5, i * ns); B.direk(...p, ys + 0.02, 0.16, '#dedcd4'); }
    const F = B.yuz([x0 - r - 0.02, z - 3], [x0 - r - 0.02, z + 3], FY); B.resim(F, 1, 5, 0, 2.75, 0.06, 'kapi'); B.basamak(B.yuz([x0 - r + 0.6, z - 4.6], [x0 - r + 0.6, z + 4.6], FY), 0, 9.2, 4.4, '#c1bcb0'); for (const s of [1.4, 4.6]) B.isik(F, s, ys - FY - 0.02, 1.7);
    const G = B.yuz([x0 - RS + 0.55, z - 3.9], [x0 - RS + 0.55, z + 3.9], ys + 0.5); B.kutu(G, 0, 7.8, 0, 1.78, -0.14, 0, '#f2f2ef', { arka: true }); B.resim(G, 0.12, 7.68, 0.06, 1.72, 0.012, 'yaziH');
  }
  // ---- doğudaki yuvarlak salon: iki kademeli kırmızı dam ----
  { const { o, r } = SALON_H, n = mobil ? 12 : 20, H1 = 2 * KH, r2 = 9.6, o2 = [o[0] + 1.2, o[1]], H3 = H1 + 3.1, c = (m, rr, i, y) => { const t = (i / n) * 2 * Math.PI; return [m[0] + rr * Math.cos(t), y, m[1] + rr * Math.sin(t)]; };
    for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * 2 * Math.PI, d = [Math.cos(t), 0, Math.sin(t)], p = c(o, r, i + 1, 0), q = c(o, r, i, 0), F = B.yuz([p[0], p[2]], [q[0], q[2]], FY); B.cephe(F, { kat: 2, kh: KH, bant: 'hast', renk: BEYAZ }); B.dip(F); const k = (v, e) => [sirala(2, (j) => (((i + j) / n) * 2 * Math.PI * v) / 8), e], du = [d[0] * 0.3, 1, d[2] * 0.3];
      const ku = (m, ra, ya, m2, rb, yb, renk) => { const [ua] = k(ra); A.cok([c(m, ra, i, ya), c(m, ra, i + 1, ya), c(m2, rb, i + 1, yb), c(m2, rb, i, yb)], renk, du, [[ua[0], sv('kenet', 0.1)], [ua[1], sv('kenet', 0.1)], [ua[1], sv('kenet', 0.9)], [ua[0], sv('kenet', 0.9)]]); };
      ku(o, r + 0.6, FY + H1 + 0.2, o2, r2 - 0.1, FY + H1 + 1.4, DAM); B.duz([c(o, r + 0.6, i, FY + H1 - 0.05), c(o, r + 0.6, i + 1, FY + H1 - 0.05), c(o, r + 0.6, i + 1, FY + H1 + 0.2), c(o, r + 0.6, i, FY + H1 + 0.2)], '#e2dfd6', d); B.duz([c(o, r - 0.1, i, FY + H1 - 0.05), c(o, r - 0.1, i + 1, FY + H1 - 0.05), c(o, r + 0.6, i + 1, FY + H1 - 0.05), c(o, r + 0.6, i, FY + H1 - 0.05)], '#cfcac0', ALT);
      const p2 = c(o2, r2, i + 1, 0), q2 = c(o2, r2, i, 0), G = B.yuz([p2[0], p2[2]], [q2[0], q2[2]], FY); B.serit(G, 0, G.L, H1 + 0.4, H3, 0, 'bant', 12.8); B.duz([c(o2, r2 + 0.5, i, FY + H3), c(o2, r2 + 0.5, i + 1, FY + H3), c(o2, r2 + 0.5, i + 1, FY + H3 + 0.25), c(o2, r2 + 0.5, i, FY + H3 + 0.25)], '#e2dfd6', d); const [u2] = k(r2); A.cok([c(o2, r2 + 0.5, i, FY + H3 + 0.25), c(o2, r2 + 0.5, i + 1, FY + H3 + 0.25), [o2[0], FY + H3 + 2, o2[1]]], DAM2, du, [[u2[0], sv('kenet', 0.1)], [u2[1], sv('kenet', 0.1)], [(u2[0] + u2[1]) / 2, sv('kenet', 0.9)]]); }
    const t = 78 * derece, m = [o[0] + (r - 0.3) * Math.cos(t), o[1] + (r - 0.3) * Math.sin(t)], w = [Math.sin(t) * 4, -Math.cos(t) * 4], F0 = B.yuz([m[0] - w[0], m[1] - w[1]], [m[0] + w[0], m[1] + w[1]], FY), F = F0.n[0] * Math.cos(t) + F0.n[2] * Math.sin(t) > 0 ? F0 : B.yuz([m[0] + w[0], m[1] + w[1]], [m[0] - w[0], m[1] - w[1]], FY); B.giris(F, 4, { en: 3.4, der: 3.6, yazi: 'yaziA', renk: BEYAZ, sac: '#b3262b' }); }
  // ---- ışıklıklı ek bina ----
  { const W = cerceve(EK_BINA.O, EK_BINA.U), y = B.kot(EK_T) + 0.3, P = birlesim(EK_BINA.r).halka.map((q) => W(...q)); P.forEach((a, i) => { const F = B.yuz(a, P[(i + 1) % 4], y); B.cephe(F, { kat: 3, kh: 3.3, bant: 'okul', renk: '#ece6da' }); B.dip(F); if (F.n[0] > 0.3 && F.n[2] < -0.3) B.giris(F, F.L / 2, { en: 3 }); });
    B.damlar(W, EK_BINA.r, y + 9.9, 0.6, DAM2, { egim: 0.3 }); const yi = y + 11.6, I = [-4.2, -4.2, 4.2, 4.2], Q = birlesim([I]).halka.map((q) => W(...q)); Q.forEach((a, i) => { const F = B.yuz(a, Q[(i + 1) % 4], yi); B.serit(F, 0, F.L, -0.4, 1.9, 0, 'bant', 12.8); }); const T = dik(I).map((q) => W(...q)); A.cok(T.map((q) => [q[0], yi + 1.9, q[1]]), '#ffffff', UST, KARE.map(([s, t]) => hu('panel', s, t))); }
  // ---- kamelyalar ----
  for (const [x, z, a] of KAMELYA) { const W = cerceve([x, z], [Math.cos(a), Math.sin(a)]), y = B.kot(dik([-2.7, -2.7, 2.7, 2.7]).map((q) => W(...q))) + 0.12; B.siva(dik([-2.9, -2.9, 2.9, 2.9]).map((q) => W(...q)).map((q) => [q[0], y, q[1]]), '#b9b2a4', UST); const P = birlesim([[-2.9, -2.9, 2.9, 2.9]]).halka.map((q) => W(...q)); P.forEach((p, i) => { const F = B.yuz(p, P[(i + 1) % 4], y); B.duz(B.dort(F, 0, F.L, -0.9, 0), '#a59e90', F.n); }); { const f = (px, pz) => { const dx = px - x, dz = pz - z, u = dx * W.U[0] + dz * W.U[1], v = dz * W.U[0] - dx * W.U[1]; return Math.abs(u) < 2.9 && Math.abs(v) < 2.9 ? y : null; }; f.yer = [[x, z]]; B.yuru.push(f); } /* döşemenin üstünde yürünür */ for (const q of dik([-2.4, -2.4, 2.4, 2.4])) { const p = W(...q); B.boru([p[0], y, p[1]], [p[0], y + 2.4, p[1]], 0.09, '#7a5236', 4); B.engel.push([...p, p[0], p[1] + 0.01, 0.18]); }
    B.damlar(W, [[-2.6, -2.6, 2.6, 2.6]], y + 2.35, 0.5, '#b83a34', { egim: 0.5, kal: 0.16, alin: '#8a5a3c' }); if (!mobil) { const F = B.yuz(W(-0.9, 0.5), W(0.9, 0.5), y); B.kutu(F, 0, 1.8, 0.68, 0.76, -1, 0, '#8d6440', { alt: true, arka: true }); B.kutu(F, 0.8, 1, -0.3, 0.68, -0.6, -0.4, '#7a5236', { ust: false, arka: true }); for (const e of [[0.35, 0.75], [-1.75, -1.35]]) { B.kutu(F, 0, 1.8, 0.4, 0.46, e[0], e[1], '#8d6440', { alt: true, arka: true }); for (const s of [0.2, 1.52]) B.kutu(F, s, s + 0.08, -0.05, 0.4, e[0] + 0.04, e[1] - 0.04, '#7a5236', { ust: false, arka: true }); } const m0 = F(0.4, 0, -0.5), m1 = F(1.4, 0, -0.5); B.engel.push([m0[0], m0[2], m1[0], m1[2], 1.1]); } }
  // ---- önündeki yuvarlak meydan: halkalı döşeme, ortada alçak göbek ----
  { const { o, r } = MEYDAN, n = mobil ? 14 : 26, R = [[2.3, 6.2, '#cbbfaa'], [6.2, 7, '#a78f78'], [7, 11.8, '#d1c6b2'], [11.8, 12.6, '#a78f78'], [12.6, r, '#c8bda9']], c = (rr, i, e) => { const t = (i / n) * 2 * Math.PI, x = o[0] + rr * Math.cos(t), z = o[1] + rr * Math.sin(t); return [x, Y(x, z) + e, z]; };
    for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * 2 * Math.PI, d = [Math.cos(t), 0, Math.sin(t)]; for (const [a, b, renk] of R) A.cok([c(a, i, 0.08), c(a, i + 1, 0.08), c(b, i + 1, 0.08), c(b, i, 0.08)], renk, UST, [[i / 4, sv('siva', 0.16)], [(i + 1) / 4, sv('siva', 0.16)], [(i + 1) / 4, sv('siva', 0.84)], [i / 4, sv('siva', 0.84)]]); const u = (rr, e) => [c(rr, i, e), c(rr, i + 1, e)]; { const [a, b] = u(2.3, -0.2), [e, f] = u(2.3, 0.55); B.duz([a, b, f, e], '#c9c1b2', d); const [g, h] = u(1.9, 0.55), [k, l] = u(1.9, 0.2); B.duz([e, f, h, g], '#ddd6c8', UST); B.duz([g, h, l, k], '#b5ad9e', d.map((v) => -v)); B.duz([k, l, [o[0], Y(...o) + 0.3, o[1]]], '#4f6b3c', UST); } } B.boru([o[0], Y(...o), o[1]], [o[0], Y(...o) + 1.5, o[1]], 0.35, '#cfc7b8', mobil ? 5 : 8, 0.18); B.engel.push([o[0], o[1], o[0], o[1] + 0.01, 2.3]); }
  // ---- otopark çizgileri ----
  for (const [a, b] of [[[-841.5, -1486.8], [-826, -1476]], [[-818.9, -1501], [-810, -1494.8]]]) B.parkCiz(a, b, [0.57, -0.82], 4.8, 2.7);
}

// ================= on iki eş blok =================
function blokCiz(B) {
  const { mobil } = B, KH = 2.95, KAT = 4, H = KH * KAT, DUV = '#efe6d4', KOYU = '#dcc9ab';
  TOKI.forEach(({ W, cikma }, no) => {
    const P = birlesim([TOKI_R]).halka.map((q) => W(...q)), y = Math.max(B.kot(P) - 0.6, B.Y(...W(0, 11)) + 0.35); // eğimli arsada yukarı yüz toprağa 0,6 m gömülür: giriş merdiveni kısalır
    P.forEach((a, i) => { const F = B.yuz(a, P[(i + 1) % 4], y), uzun = F.L > 22, on = uzun && F.n[2] > 0; B.dip(F, '#b3ab9d', 0.2);
      if (on) { const m = F.L / 2, g = 1.7; for (const [s0, s1] of [[0, m - g], [m + g, F.L]]) B.cephe(F, { kat: KAT, kh: KH, bant: 'blok', renk: DUV, s0, s1, silme: KOYU }); // giriş ekseni: merdiven kovası
        B.cephe(F, { kat: KAT, kh: KH, bant: 'konut', renk: KOYU, s0: m - g, s1: m + g, silme: DUV }); B.giris(F, m, { en: 1.9, y: 2.55, der: 1.7, hucre: 'kapiB', renk: KOYU, sac: '#8e3331' }); }
      else B.cephe(F, { kat: KAT, kh: KH, bant: uzun ? 'blok' : 'konut', renk: uzun ? DUV : no % 2 ? DUV : '#eee0c8', silme: KOYU }); });
    B.damlar(W, [TOKI_R], y + H, 0.7, '#a63539', { egim: 0.38 });
    if (cikma) { const R = [[-3.6, -2.4, 0.4, 1], [-0.8, 0.2, 3.4, 3.2]]; for (const r of R) { const Q = birlesim([r]).halka.map((q) => W(...q)); Q.forEach((a, i) => { const F = B.yuz(a, Q[(i + 1) % 4], y + H); B.siva(B.dort(F, 0, F.L, 1.6, 4.5), '#cfcac0', F.n); }); B.duz(dik(r).map((q) => W(...q)).map((q) => [q[0], y + H + 4.5, q[1]]), '#dedad0', UST); } } // damdaki beton çıkma
    else if (!mobil) for (const [u, v] of [[-3, -3], [3, 0], [5.5, 3.5]]) { const q = W(u, v), F = B.yuz([q[0] - 0.4, q[1] + 0.4], [q[0] + 0.4, q[1] + 0.4], y + H); B.kutu(F, 0, 0.8, 1.6, 4.3 - Math.abs(v) * 0.38, -0.8, 0, '#d6d1c6', { arka: true }); } // bacalar
    B.yama(dik([-14.4, 10, 14.4, 11.6]).map((q) => W(...q)), 0.1, '#c4bdae'); // güneybatı yüzü boyunca beton yol
  });
  for (const [x, z, a] of OYUN.slice(0, 2)) B.oyun(x, z, a);
}

// ================= okullar =================
function okulCiz(B, adlar, { sahalar = [], bayrak = [], duvar = [], oyun = [], tonoz = false }) {
  for (const s of OKUL.filter((o) => adlar.includes(o.ad))) {
    const { W, halka, kat } = s, KH = 3.4, y = B.kot(halka) + 0.35, H = kat * KH, dam = s.renk ?? SAC, kp = W(...s.kapi); let en = 1e9, kapi = null; const Fs = halka.map((a, i) => B.yuz(a, halka[(i + 1) % halka.length], y));
    for (const F of Fs) { const p = F.xz(0), t = Math.min(F.L, Math.max(0, (kp[0] - p[0]) * F.d[0] + (kp[1] - p[1]) * F.d[2])), d = uz(F.xz(t), kp); if (d < en) { en = d; kapi = [F, t]; } }
    for (const F of Fs) { B.cephe(F, { kat, kh: KH, bant: 'okul', renk: s.duvar }); B.dip(F); } B.giris(kapi[0], kapi[1], { en: 3.8, der: 3.8, yazi: OKUL_YAZI.has(s.ad) ? 'yaziO' : null, renk: s.duvar, sac: dam === '#8fa3ae' ? '#7d919c' : '#9c2f31' });
    if (s.dam) for (const [tur, a, b, c, d, i] of s.dam) { const R = [a, b, c, d]; if (tur === 'kirma') B.damlar(W, [R], y + H + 0.4, 0.5, dam, { egim: 0.24 }); else if (tur === 'duz') B.duzDam(W, R, y + H, { renk: '#e9e7e0' }); else { // halka: dışa eğik kırmızı kuşak, ortada açık renk düz örtü
          const D = dik([a - 0.5, b - 0.5, c + 0.5, d + 0.5]).map((q) => W(...q)), I = dik([a + i, b + i, c - i, d - i]).map((q) => W(...q)), y1 = y + H + 0.2, y2 = y1 + 1.6, o = orta(D), y3 = (q, yy) => [q[0], yy, q[1]]; D.forEach((p, k) => { const q = D[(k + 1) % 4], m = ara(p, q, 0.5), ds = [m[0] - o[0], 0, m[1] - o[1]], l = uz(p, q) / 8; B.A.cok([y3(p, y1), y3(q, y1), y3(I[(k + 1) % 4], y2), y3(I[k], y2)], dam, [ds[0] * 0.05, 3, ds[2] * 0.05], [[0, sv('kenet', 0.1)], [l, sv('kenet', 0.1)], [l - i / 8, sv('kenet', 0.9)], [i / 8, sv('kenet', 0.9)]]); B.duz([y3(p, y1 - 0.25), y3(q, y1 - 0.25), y3(q, y1), y3(p, y1)], '#e4e0d6', ds); B.duz([y3(I[k], y2 - 0.7), y3(I[(k + 1) % 4], y2 - 0.7), y3(I[(k + 1) % 4], y2), y3(I[k], y2)], '#e9e6de', ds.map((v) => -v)); }); B.duz(D.map((q) => y3(q, y1 - 0.25)), '#cfcac0', ALT); B.siva(I.map((q) => y3(q, y2 - 0.7)), '#efeee8', UST); } }
    else B.damlar(W, s.enb, y + H, 0.65, dam);
    for (const e of s.ek ?? []) { const P = birlesim([e.r]).halka.map((q) => W(...q)); P.forEach((a, i) => { const F = B.yuz(a, P[(i + 1) % 4], y); B.cephe(F, { kat: e.kat, kh: KH, bant: 'okul', renk: s.duvar }); B.dip(F); }); if (e.duz) B.duzDam(W, e.r, y + e.kat * KH); else B.damlar(W, [e.r], y + e.kat * KH, 0.5, dam, { egim: 0.3 }); }
  }
  for (const { p, tur, renk } of sahalar) { B.saha(p, tur, renk); if (tur === 'hali') p.forEach((a, i) => { const b = p[(i + 1) % 4], o = orta(p), k = (q) => { const l = uz(o, q); return [q[0] + ((q[0] - o[0]) / l) * 0.8, q[1] + ((q[1] - o[1]) / l) * 0.8]; }, [A1, B1] = [k(a), k(b)]; if (i === 0) { B.tel(A1, ara(A1, B1, 0.46), 3.6); B.tel(ara(A1, B1, 0.52), B1, 3.6); } else B.tel(A1, B1, 3.6); }); } // kapı boşluğu kuzey kenarda
  for (const [x, z] of bayrak) B.bayrak(x, z); for (const D of duvar) for (let i = 1; i < D.length; i++) B.duvar(D[i - 1], D[i], 1.5, '#d5ccb9', '#c2b8a4'); for (const [x, z, a] of oyun) B.oyun(x, z, a);
  if (tonoz) tonozCiz(B, TONOZ, TONOZ_T);
}
// beyaz zar örtülü tonoz salon: uç yüzleri düz, koyu kaburgalar
export function tonozCiz(B, { W, L, en, h, kaburga }, taban) {
  const n = B.mobil ? 8 : 16, y0 = Math.min(...taban.map((q) => B.Y(...q))) - 0.3, h1 = Math.max(...taban.map((q) => B.Y(...q))) + h - y0, us = 0.75, kes = (k, e = 0) => { const t = Math.PI * (k / n), c = Math.cos(t), s = Math.sin(t); return [Math.sign(c) * Math.abs(c) ** us * (en / 2 + e), Math.abs(s) ** us * (h1 + e)]; }, nk = (a, [v, y]) => { const q = W(a, v); return [q[0], y0 + y, q[1]]; }, [ux, uz_] = W.U;
  const kabuk = (a0, a1, e, renk, zar) => { for (let k = 0; k < n; k++) { const p = kes(k, e), q = kes(k + 1, e), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], N = (i) => { const a = kes(Math.max(0, i - 0.5), e), b = kes(Math.min(n, i + 0.5), e), dv = b[1] - a[1], dy = a[0] - b[0], l = Math.hypot(dv, dy) || 1; return [(-uz_ * dv) / l, dy / l, (ux * dv) / l]; }, u = (a) => (zar ? a / 12.8 : 0); B.A.cok([nk(a0, p), nk(a1, p), nk(a1, q), nk(a0, q)], renk, [-uz_ * m[0], m[1] * 0.6 + 1, ux * m[0]], zar ? [[u(a0), sv('zar', 0.2)], [u(a1), sv('zar', 0.2)], [u(a1), sv('zar', 0.8)], [u(a0), sv('zar', 0.8)]] : KARE.map(() => DUZ_UV), [N(k), N(k), N(k + 1), N(k + 1)]); } };
  kabuk(-L / 2, L / 2, 0, '#ffffff', true); for (const t of kaburga) { const a = -L / 2 + L * t; kabuk(a - 0.4, a + 0.4, 0.07, '#4a5268', false); }
  for (const e of [-1, 1]) { const N = sirala(n + 1, (k) => nk((e * L) / 2, kes(k))), d = [ux * e, 0, uz_ * e]; B.A.cok(N, '#eceeed', d, N.map((_, k) => [kes(k)[0] / 12.8, sv('zar', 0.5)])); const a = W((e * L) / 2, e * 5), b = W((e * L) / 2, -e * 5), F = B.yuz(a, b, Math.max(B.Y(...a), B.Y(...b)) + 0.05); B.resim(F, F.L / 2 - 1.5, F.L / 2 + 1.5, 0, 2.5, 0.05, 'kapi', '#d5dadd'); }
}

// ================= dokular ve malzeme =================
const rast = (t) => () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
function atlasYap(mobil) { // renk ve gece ışığı aynı düzende; ışık haritası yarı boy
  const k = mobil ? 0.5 : 1, [c, g] = tuval(AW * k, AH * k), [ci, e] = tuval((AW * k) / 2, (AH * k) / 2); g.scale(k, k); e.scale(k / 2, k / 2); const r = rast(91), dol = (q, renk, x, y, w, h) => { q.fillStyle = renk; q.fillRect(x, y, w, h); }, SICAK = 'rgba(255,214,150,0.9)', AK = 'rgba(232,240,255,0.85)'; dol(g, '#a8a69f', 0, 0, AW, AH); dol(e, '#000', 0, 0, AW, AH);
  const puruz = (x, y, w, h, koyu = 0.05, n = (w * h) / 90) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${(r() * koyu * 1.4).toFixed(3)})` : `rgba(90,80,66,${(r() * koyu).toFixed(3)})`; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 5, 1 + r() * 3); } };
  const cam = (x, y, w, h, a = '#4a5d6c', b = '#1c2832') => { const q = g.createLinearGradient(x, y, x + w * 0.3, y + h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = `rgba(214,228,238,${(0.06 + r() * 0.12).toFixed(3)})`; g.beginPath(); g.ellipse(x + r() * w, y + r() * h, w * 0.4, h * 0.12, -0.3, 0, 7); g.fill(); g.restore(); };
  // doğramalı pencere: n kanat, perde, üstte gölge; ışık (varsa) gece haritasına
  const pencere = (x, y, w, h, n, isik, { cer = '#f3f2ec', kal = 6, ust = 0.28, tul = 0.45 } = {}) => { dol(g, 'rgba(70,62,50,0.35)', x - 5, y - 5, w + 10, h + 9); cam(x, y, w, h); for (let i = 0; i < n; i++) if (r() < tul) dol(g, 'rgba(234,230,220,0.5)', x + (i * w) / n, y, w / n, h * (0.45 + r() * 0.5)); dol(g, 'rgba(0,0,0,0.32)', x, y, w, 8); if (isik) dol(e, isik, x, y, w, h); for (const [q, rr] of [[g, cer], [e, '#000']]) { q.strokeStyle = rr; q.lineWidth = kal; q.strokeRect(x + kal / 2, y + kal / 2, w - kal, h - kal); for (let i = 1; i < n; i++) dol(q, rr, x + (i * w) / n - kal / 2, y, kal, h); if (ust) dol(q, rr, x, y + h * ust - 2.5, w, 5); } };
  const duvar = (ad, renk) => { const [y, h] = SERIT[ad]; dol(g, renk, 0, y, AW, h); puruz(0, y, AW, h, 0.05); return [y, h]; }, akinti = (x, y, w, h) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, 'rgba(110,98,80,0.16)'); q.addColorStop(1, 'rgba(110,98,80,0)'); g.fillStyle = q; g.fillRect(x, y, w, h); };
  { const [y, h] = SERIT.kenet; for (let i = 0; i < 16; i++) { const v = 222 + ((r() * 16) | 0); dol(g, `rgb(${v},${v},${v})`, i * 64, y, 64, h); dol(g, '#ffffff', i * 64 + 4, y, 4, h); dol(g, '#9d9d9d', i * 64, y, 4, h); } }
  { const [y, h] = duvar('okul', '#fbfaf6'); for (let i = 0; i < 4; i++) { const x = i * 256; dol(g, 'rgba(150,132,104,0.16)', x, y, 26, h); dol(g, 'rgba(150,132,104,0.16)', x + 230, y, 26, h); pencere(x + 52, y + h - 76 - 132, 152, 132, 3, i === 2 ? SICAK : null); akinti(x + 52, y + h - 70, 152, 50); } dol(g, 'rgba(120,108,90,0.4)', 0, y + h - 3, AW, 3); }
  { const [y, h] = duvar('blok', '#fbfaf6'); for (let i = 0; i < 2; i++) { const x = i * 512; pencere(x + 30, y + h - 76 - 108, 104, 108, 2, r() < 0.6 ? SICAK : null); akinti(x + 30, y + h - 70, 104, 46); dol(g, 'rgba(60,52,44,0.55)', x + 176, y + 14, 222, h - 14); dol(g, '#8f8878', x + 180, y + 18, 214, h - 18); { const q = g.createLinearGradient(0, y + 18, 0, y + 90); q.addColorStop(0, 'rgba(0,0,0,0.55)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x + 180, y + 18, 214, 80); } pencere(x + 196, y + 46, 84, h - 50, 1, r() < 0.6 ? SICAK : null, { ust: 0, tul: 0.6 }); pencere(x + 296, y + 58, 84, 96, 2, r() < 0.4 ? SICAK : null); dol(g, 'rgba(238,232,218,0.96)', x + 176, y + h - 78, 222, 78); for (let j = 0; j < 14; j++) dol(g, 'rgba(120,108,90,0.32)', x + 182 + j * 15.6, y + h - 72, 3, 66); dol(e, '#000', x + 176, y + h - 78, 222, 78); pencere(x + 432, y + h - 116 - 62, 52, 62, 1, null, { ust: 0, tul: 0.8 }); } dol(g, 'rgba(120,108,90,0.35)', 0, y + h - 3, AW, 3); }
  { const [y, h] = duvar('konut', '#fbfaf6'); for (let i = 0; i < 4; i++) { const x = i * 256 + 72; pencere(x, y + h - 76 - 112, 112, 112, 2, r() < 0.5 ? SICAK : null); akinti(x, y + h - 70, 112, 48); } dol(g, 'rgba(120,108,90,0.35)', 0, y + h - 3, AW, 3); }
  { const [y, h] = duvar('hast', '#fbfbf8'); dol(g, 'rgba(116,146,164,0.34)', 0, y + h - 76 - 140, AW, 140); for (let i = 0; i < 4; i++) pencere(i * 256 + 36, y + h - 76 - 140, 184, 140, 3, i === 1 ? null : i === 3 ? SICAK : AK, { cer: '#eef1f1' }); dol(g, 'rgba(100,110,116,0.4)', 0, y + h - 3, AW, 3); }
  { const [y, h] = duvar('siva', '#f7f5ef'); puruz(0, y, AW, h, 0.1, 1500); }
  { const [y, h] = SERIT.perde; for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { cam(i * 128, y + (j * h) / 2, 128, h / 2, r() < 0.5 ? '#6d93aa' : '#5d829a', '#2a4252'); if (r() < 0.65) dol(e, AK, i * 128 + 5, y + (j * h) / 2 + 5, 118, h / 2 - 10); } for (const [q, rr] of [[g, '#e3e8ea'], [e, '#000']]) { for (let i = 0; i <= 8; i++) dol(q, rr, i * 128 - 3, y, 6, h); for (const j of [0, 0.5, 1]) dol(q, rr, 0, y + j * h - 4, AW, 8); } }
  { const [y, h] = SERIT.zar; dol(g, '#f6f8f8', 0, y, AW, h); for (let i = 0; i < 8; i++) { dol(g, 'rgba(150,164,172,0.4)', i * 128, y, 3, h); dol(g, 'rgba(188,198,204,0.22)', i * 128 + 3, y, 34, h); } }
  { const [y, h] = SERIT.bant; dol(g, '#eceae4', 0, y, AW, h); for (let i = 0; i < 8; i++) pencere(i * 128 + 10, y + 14, 108, h - 28, 2, r() < 0.45 ? AK : null, { ust: 0, tul: 0.25, kal: 5 }); }
  { const [x, y, w, h] = HUCRE.kapi; cam(x, y, w, h, '#4b5c69', '#20272d'); dol(e, 'rgba(255,232,196,0.8)', x, y, w, h); for (const [q, rr] of [[g, '#d9dcdc'], [e, '#000']]) { for (const t of [0, 0.25, 0.5, 0.75, 1]) dol(q, rr, x + t * w - 5, y, 10, h); dol(q, rr, x, y, w, 9); dol(q, rr, x, y + h * 0.26, w, 7); dol(q, rr, x, y + h - 9, w, 9); } for (const t of [0.455, 0.52]) dol(g, '#30363a', x + t * w, y + h * 0.5, 6, h * 0.2); }
  { const [x, y, w, h] = HUCRE.kapiB; dol(g, '#5b3a2c', x, y, w, h); dol(e, '#000', x, y, w, h); for (const a of [0.08, 0.56]) { cam(x + w * a, y + h * 0.12, w * 0.36, h * 0.52, '#5f6d74', '#2a3237'); dol(e, 'rgba(255,220,164,0.8)', x + w * a, y + h * 0.12, w * 0.36, h * 0.52); dol(g, '#4a2e23', x + w * a, y + h * 0.7, w * 0.36, h * 0.22); } dol(g, '#3a241b', x + w / 2 - 3, y, 6, h); dol(g, '#d4c9a4', x + w * 0.53, y + h * 0.55, 5, 22); }
  { const [x, y, w, h] = HUCRE.tek; pencere(x, y, w, h, 2, AK); } { const [x, y, w, h] = HUCRE.panel; dol(g, '#d5d9da', x, y, w, h); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { cam(x + 4 + i * 31, y + 4 + j * 31, 28, 28, '#6f8794', '#33454f'); dol(e, 'rgba(226,236,250,0.4)', x + 4 + i * 31, y + 4 + j * 31, 28, 28); } }
  { const [x, y, w, h] = HUCRE.kepenk; for (let i = 0; i < 16; i++) { dol(g, i & 1 ? '#b9bfc1' : '#a9b0b3', x, y + i * 8, w, 8); dol(g, '#8b9396', x, y + i * 8, w, 1.5); } }
  { const [x, y, w, h] = HUCRE.bayrak; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); bayrakCiz(g, x, y, h); g.restore(); }
  const yaz = (ad, metin, zemin, renk, px, isik) => { const [x, y, w, h] = HUCRE[ad]; dol(g, zemin, x, y, w, h); for (const [q, rr] of [[g, renk], [e, isik]]) { q.font = `800 ${px}px "Barlow SC", Arial, sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; if ('letterSpacing' in q) q.letterSpacing = '6px'; q.fillStyle = rr; q.fillText(metin, x + w / 2 + 3, y + h / 2 + 4, w - 24); } };
  yaz('yaziH', 'HASTANE', '#f2f2ef', '#c4242b', 92, 'rgba(255,70,64,0.95)'); yaz('yaziA', 'ACİL', '#b3262b', '#ffffff', 78, 'rgba(255,255,255,0.9)'); yaz('yaziO', 'OKUL', '#2d5f93', '#f7f4ec', 74, 'rgba(255,240,214,0.45)'); yaz('yaziD', 'DİYADİN', '#ebe5d6', '#2b292d', 104, 'rgba(255,222,160,0.9)'); // şehir giriş kapısı (diyadin-giris.js)
  { const [x, y, w, h] = HUCRE.duz; dol(g, '#ffffff', x - 6, y - 6, w + 12, h + 12); } { const [x, y, w, h] = HUCRE.lamba; for (const q of [g, e]) dol(q, '#fff4dc', x - 6, y - 6, w + 12, h + 12); }
  return [c, ci].map((q) => { const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = mobil ? 2 : 8; return t; });
}
function telDoku() { const [c, g] = tuval(64); g.clearRect(0, 0, 64, 64); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); for (const [a, b, d, f] of [[0, 32, 32, 0], [32, 0, 64, 32], [64, 32, 32, 64], [32, 64, 0, 32]]) { g.moveTo(a, b); g.lineTo(d, f); } g.stroke(); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
let ortak = null; // iki modül aynı malzemeleri kullanır
export function malzemeler(mobil) {
  if (ortak?.mobil === mobil) return ortak; const var_ = typeof document !== 'undefined', [renk, isik] = var_ ? atlasYap(mobil) : [null, null], o = { vertexColors: true, map: renk, emissive: '#ffffff', emissiveMap: isik, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 };
  const atlas = AYAR.malzeme?.('bina', o, THREE) ?? new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o }); atlas.roughness = 0.78; const tel = mobil ? null : new THREE.MeshLambertMaterial({ vertexColors: true, map: var_ ? telDoku() : null, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.6 });
  for (const m of [atlas, tel]) if (m) m.userData.outlineParameters = { visible: false }; return (ortak = { mobil, atlas, tel });
}

// ================= kurulum =================
// BOLUM: [ad, başlangıç, çiz(B)] — her bölüm bir ağ (ayrı ayrı elenir); tel örgü varsa bir ağ daha
export function bolumKur(ad, BOLUM, zemin, mobil) {
  const grup = new THREE.Group(), M = malzemeler(mobil), engel = [], yuru = [], lambalar = []; grup.name = ad; let ucgen = 0;
  for (const [ek, [ox, oz], ciz] of BOLUM) {
    const B = kurucu(mobil, (x, z) => zemin.y(x, z)), K = [ox, zemin.y(ox, oz), oz]; ciz(B); engel.push(...B.engel); yuru.push(...B.yuru); lambalar.push(...B.lamba);
    for (const [A, m, k] of [[B.A, M.atlas, ''], [B.T, M.tel, '_tel']]) { if (!A.i.length || !m) continue; const o = new THREE.Mesh(A.geo(K), m); o.name = `${ad}_${ek}${k}`; o.position.set(...K); o.castShadow = !mobil && !k; o.receiveShadow = !k; if (k) o.renderOrder = 2; grup.add(o); ucgen += A.i.length / 3; }
  }
  grup.userData.lambalar = lambalar.map((p) => p.map((v) => Math.round(v * 10) / 10)); grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });
  // ---- çarpışma ve yürünen yüzey: 8 m'lik gözler, uzakta iş yapmaz ----
  const H = 8, kova = new Map(), goz = (x, z) => Math.floor(x / H) * 65536 + Math.floor(z / H); engel.forEach(([a, b, c, d, r], i) => { for (let p = Math.floor((Math.min(a, c) - r - 0.2) / H); p <= Math.floor((Math.max(a, c) + r + 0.2) / H); p++) for (let q = Math.floor((Math.min(b, d) - r - 0.2) / H); q <= Math.floor((Math.max(b, d) + r + 0.2) / H); q++) { const k = p * 65536 + q; if (!kova.has(k)) kova.set(k, []); kova.get(k).push(i); } });
  const yurK = new Map(); yuru.forEach((f, i) => { for (const e of f.yer ?? []) for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) { const k = (Math.floor(e[0] / H) + p) * 65536 + Math.floor(e[1] / H) + q; if (!yurK.has(k)) yurK.set(k, new Set()); yurK.get(k).add(i); } });
  const yuruY = (x, z) => { let en = null; for (const i of yurK.get(goz(x, z)) ?? []) { const y = yuru[i](x, z); if (y !== null && (en === null || y > en)) en = y; } return en; }, eskiY = zemin.yuzeyY, eskiE = zemin.engelMi;
  if (eskiY) zemin.yuzeyY = (x, z, ...k) => { const e = eskiY.call(zemin, x, z, ...k), y = yuruY(x, z); return y === null ? e : Math.max(e, y); };
  zemin.engelMi = (x, z, ...k) => { for (const i of kova.get(goz(x, z)) ?? []) { const [a, b, c, d, r] = engel[i], dx = c - a, dz = d - b, t = kis(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)); if (Math.hypot(a + dx * t - x, b + dz * t - z) < r + 0.1) return true; } return eskiE ? eskiE.call(zemin, x, z, ...k) : false; };
  const geceAyarla = (g = 0) => { M.atlas.emissiveIntensity = Math.round(g * 20) / 22; }; geceAyarla(0); return { grup, geceAyarla, engel, yuruY, sayi: { cizim: grup.children.length, ucgen, lamba: lambalar.length } };
}
export function kamuKur(zemin, { mobil = false } = {}) {
  return bolumKur('diyadin_kamu', [
    ['hastane', [-790, -1535], (B) => { hastaneCiz(B); okulCiz(B, ['hastaneyani', 'halka', 'uzun'], { sahalar: SAHA.slice(2, 5), bayrak: [BAYRAK[0], BAYRAK[4]], duvar: OKUL_DUVAR, oyun: [OYUN[2]] }); }],
    ['blok', [-110, -1940], blokCiz], ['kuzey', [-1335, -2310], (B) => okulCiz(B, ['kuzey', 'kuzey2'], { sahalar: SAHA.slice(0, 2), bayrak: [BAYRAK[1]] })],
    ['merkez', [650, -160], (B) => okulCiz(B, ['avlu', 'avlu2', 'hac', 'hac2', 'dogu'], { sahalar: SAHA.slice(5), bayrak: BAYRAK.slice(2, 4), tonoz: true })],
  ], zemin, mobil);
}
export const KAMU_OLCU = { TABAN, KAMELYA_T, SINIR, ARAC, SAHA, OKUL, OKUL_DUVAR, MEYDAN, OTOPARK, ARKA_AVLU, BETON, TOKI_T }; // deneme betiği için
