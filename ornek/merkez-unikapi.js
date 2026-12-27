// Ağrı İbrahim Çeçen Üniversitesi'nin ana (güney) kapısı ve kapıdan Rektörlük'e giden cadde (Ağrı Merkez, Çevre Yolu üstünde; kodla çizim).
//   UNIKAPI_YER | unikapiVeri(sehir): dunyaKur'dan önce, merkez-bati.js'ten sonra | unikapiBos(x, z) | unikapiKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
//   Rektörlük (merkez-rektorluk.js) de buradaki kaldırım, bordür, çam ve çalı parçalarını kullanır.
// Kaynak: kapının önden iki fotoğrafı (iletisim/kurumlar/foto-merkez/kurum/aicu-kapi-1.jpg, aicu-kapi-2.jpg), kapıdan içeri giren araç videosu 2025-09-22 ve havadan video (foto-merkez/uni/video: kapi-*, ww-001).
//   Yer ve taban uydudan (Bing 19, yükseklik kayması düzeltilerek, ±0,5 m); yükseklikler fotoğrafta dört çerçevenin ölçeğinden: çerçeve 6,3 m, kirişin altı 4,0 m.
// TAHMİN: kapının iç yüzü ve kulübenin yanları, çıkış gözünün bariyeri, tel çitin boyu, çalı ve fidanların tek tek yeri, yüksek gerilim direğinin boyu. Okunmayan levhalar yazısız bırakıldı.
//   Üniversite amblemi çizilmedi: yerinde boş açık daire var.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, duvarlar, kirma, camKapi, parca, cokgen, duzlem, uz, ara, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { terslik, tel, merkezMi, yuvarla } from './okul-ortak.js';

const ACI = 26.2, UST = [0, 1, 0], ALT = [0, -1, 0];
export const K = cerceve([-5118.88, 220.35], ACI); // kapının ve caddenin ekseni: a doğuya (giriş kolu +), v güneye, yola
const ters = terslik(K), kis = (t) => Math.min(1, Math.max(0, t)), ger = (v, a, b) => kis((v - a) / (b - a)), rast = (i, k = 1) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const CAD = -141, REF = -9; // caddenin Rektörlük kavşağındaki ucu, refüjün kapıdaki ucu
// kapıya yaklaşırken iki kol açılır: kol ekseni, refüjün yarı eni, kaldırımın iç kenarı
const kol = (v) => 6.9 + 1.2 * ger(v, -42, -27), refuj = (v) => 3.05 + 1.2 * ger(v, -42, -27), kenar = (v) => 10.8 + 0.5 * ger(v, -42, -27);
const TABAN = { kulube: dunya(K, [-2.5, 1.3, 2.5, 8]), teras: dunya(K, [-13, -4.5, 13, 10.5]) };
const ALAN = [[-15, -139], [15, -139], [15, -2], [52, 0], [52, 6], [24, 12], [27, 43], [-26, 43], [-33, 24], [-52, 6], [-52, 0], [-15, -2]].map((p) => K(...p));
export const UNIKAPI_YER = [{ x: K(0, 14)[0], z: K(0, 14)[1], r: 62 }, { x: K(0, -84)[0], z: K(0, -84)[1], r: 62 }];
export const unikapiBos = (x, z) => x > -5185 && x < -5020 && z > 85 && z < 290 && icinde(x, z, ALAN);

// yolların uydudaki yeri: haritada cadde 6–7 m doğuda duruyordu ve kapının ayaklarından geçiyordu. Ortak düğümler bütün yollarda birlikte taşınır (yol tarifi kopmaz)
const DUGUM = [[-5056.6, 91.5, -6.9, -143.2], [-5043.5, 97.6, 6.9, -143.2], [-5052.8, 83.3, -6.9, -152.1], [-5039.8, 89.4, 6.9, -152.2], [-5035.9, 67.5, 0.3, -169.5], [-5130.3, 239.2, -7.7, 21], [-5115.1, 245.1, 7.7, 20]];
const CIKIS = [[-6.9, -143.2], [-6.9, -42], [-8.1, -27], [-8.1, 12], [-7.7, 21], [-7.8, 35]], GIRIS = [[10.3, 49.5], [8.6, 40], [7.7, 30], [7.7, 20], [8.1, 12], [8.1, -27], [6.9, -42], [6.9, -143.2]];
export function unikapiVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezUnikapi) return 0;
  const es = (a, b) => Math.abs(a - b) < 0.06, bul = (x0, z0, x1, z1) => sehir.yollar.find((y) => es(y.p[0], x0) && es(y.p[1], z0) && es(y.p.at(-2), x1) && es(y.p.at(-1), z1));
  const cik = bul(-5056.6, 91.5, -5161.8, 292.2), gir = bul(-5147.9, 303, -5043.5, 97.6), sag = bul(-5130.3, 239.2, -5169.7, 248), sol = bul(-5107.2, 296.7, -5115.1, 245.1), don = bul(-5043.5, 97.6, -5035.9, 67.5), cev = bul(-5035.9, 67.5, -5056.6, 91.5), q = (...P) => yuvarla(P.map((p) => K(...p)));
  if (cik && gir && sag && sol && don && cev) {
    const son = (y, x) => { let i = y.p.length - 2; while (i > 0 && !es(y.p[i], x)) i -= 2; return y.p.slice(i); }, bas = (y, x) => { let i = 0; while (i < y.p.length - 2 && !es(y.p[i], x)) i += 2; return y.p.slice(0, i + 2); }; // çevre yolunun düğümünden ötesi ya da öncesi aynen kalır
    cik.p = [...q(...CIKIS), ...son(cik, -5148.8)]; gir.p = [...bas(gir, -5129.4), ...q(...GIRIS)]; cik.g = gir.g = 5.8;
    sag.p = [...q([-7.7, 21], [-12.8, 30], [-20, 40.5]), ...sag.p.slice(-2)]; sol.p = [...sol.p.slice(0, 2), ...q([26, 51], [20.5, 45], [16.3, 40], [12.6, 35.5], [9.6, 30], [7.7, 20])];
    don.p = q([6.9, -143.2], [6.9, -152.2], [7.3, -158], [5.6, -165.5], [0.3, -169.5]); cev.p = q([0.3, -169.5], [-5.2, -165.5], [-6.9, -158], [-6.9, -152.1], [-6.9, -143.2]); // Rektörlük meydanındaki tabelanın çevresinden dönülür
    for (const y of sehir.yollar) for (let i = 0; i < y.p.length; i += 2) for (const [x, z, a, v] of DUGUM) if (es(y.p[i], x) && es(y.p[i + 1], z)) { const [n, m] = yuvarla([K(a, v)]); y.p[i] = n; y.p[i + 1] = m; }
    // asfaltın gerçek eni: cadde kolları 7,8 m, kapının önü boydan boya, kolların arası
    const D = (g, ...P) => (sehir.yolDolgu ??= []).push({ s: 'ara', g, p: q(...P), ty: 1, dolgu: 1 });
    D(7.8, [-6.9, -141.5], ...CIKIS.slice(1), [-7.4, 49.5]); D(7.8, ...GIRIS.slice(0, -1), [6.9, -141.5]); D(23.2, [0, 21], [0, -8.6]); D(9.6, [0.6, 20], [0.8, 49]); D(7, [-10, 24], [-14.2, 38]); D(5, [10.6, 28], [13.6, 43.5]); D(9, [-20, 44.6], [22, 53.1]);
    D(4.2, [9.3, 9.6], [9.5, 18], [10.7, 25.8], [13.6, 33], [17.4, 38.3], [21.4, 42.6]); D(4.2, [-9.3, 9.6], [-9.4, 17], [-10.4, 23], [-13.7, 30.3], [-18.6, 37.6], [-24.5, 42.4]); // iki kaldırımın dibi: asfalt bordüre kadar gelir (arada çukur kalıyordu)
  }
  const n = yerAc(sehir, 'unikapi', TABAN); duvarAyikla(sehir, unikapiBos);
  (sehir.sehirZemin ??= []).push(...[[[14.6, -139], [27, -139], [27, -3], [14.6, -3]], [[-27, -139], [-14.6, -139], [-14.6, -3], [-27, -3]]].map((P) => ({ p: yuvarla(P.map((p) => K(...p))), t: 'bahce' })));
  (sehir.mahalleAgac ??= []).push(...[[16.6, -43, 8.6], [17.8, -50, 7.4], [16.4, -85, 8], [17.4, -92, 6.6], [16.2, -112, 6], [16.4, -122, 5.6], [16.6, -131, 6.4], [-16, -25, 7], [-17.4, -32, 6.4], [-15.9, -8, 6.6], [-17, -70, 6], [-16.4, -118, 5.8], [-16.8, -129, 6.2], [0, CAD + 5.4, 3.7]].map(([a, v, h]) => [...yuvarla([K(a, v)]), 2, h]));
  sehir.merkezUnikapi = true; return n;
}

// ================= Rektörlük ile ortak parçalar =================
let YOL = () => null; export const yolBagla = (zemin) => { YOL = (x, z) => zemin.yolYuzey?.y(x, z) ?? null; }; // çizilen yolun yüksekliği, yol yoksa null
export const CIM = '#7d8455', BORDUR = '#d6d0c3', PARKE = '#b9b2a4', YANIK = '#6d4038';
export const kot = (B, p, pay = 0.46) => YOL(...p) ?? B.Y(...p) + pay; // kaplamanın kotu
// çizgiyi en çok adim metrelik parçalara böler; her noktada dışa bakan yön (yan 1: gidişin soluna, −1: sağına)
export function bol(P, adim, yan = 1, kapali = false) {
  const S = kapali ? [...P, P[0]] : P, N = []; for (let i = 1; i < S.length; i++) { const n = Math.max(1, Math.ceil(uz(S[i - 1], S[i]) / adim)); for (let k = 0; k < n; k++) N.push(ara(S[i - 1], S[i], k / n)); } if (!kapali) N.push(S.at(-1)); const m = N.length;
  return N.map((q, i) => { const a = N[kapali ? (i - 1 + m) % m : Math.max(0, i - 1)], b = N[kapali ? (i + 1) % m : Math.min(m - 1, i + 1)], bir = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; }, d1 = bir(q[0] - a[0], q[1] - a[1]), d2 = bir(b[0] - q[0], b[1] - q[1]), d = bir(d1[0] + d2[0], d1[1] + d2[1]), c = Math.max(0.6, Math.hypot(d1[0] + d2[0], d1[1] + d2[1]) / (d1[0] || d1[1] ? (d2[0] || d2[1] ? 2 : 1) : 1)); return { q, n: [(d[1] * yan) / c, (-d[0] * yan) / c] }; });
}
// yol kenarı kaldırımı: P kaplamanın kenarı; bordür, parke, dışında çimenli şev. Üstünde yürünür, araba bordüre çıkabilir
export function kaldirim(B, P, { en = 2.7, yan = 1, pay = 0.46, yuk = 0.13, renk = PARKE, adim = B.mobil ? 14 : 7, sev = true, kapali = false } = {}) {
  const L = bol(P, adim, yan, kapali).map(({ q, n }) => { const t = kot(B, q, pay) + yuk, o = (d) => [q[0] + n[0] * d, q[1] + n[1] * d], w = sev ? Math.min(3.2, Math.max(0.5, (t - B.Y(...o(en + 1))) * 2.4)) : 0; return { t, o, n, w, d: (e, h) => { const p = o(e); return [p[0], h, p[1]]; } }; }), m = L.length;
  for (let i = 0; i < (kapali ? m : m - 1); i++) { const a = L[i], b = L[(i + 1) % m], N = [a.n[0] + b.n[0], 0, a.n[1] + b.n[1]], G = N.map((v) => -v), dort = (e0, e1, h0, h1, r, y) => B.A.cok([a.d(e0, a.t + h0), b.d(e0, b.t + h0), b.d(e1, b.t + h1), a.d(e1, a.t + h1)], r, y);
    dort(0, 0.02, -yuk - 0.3, 0, '#bdb6a8', G); dort(0.02, 0.17, 0, 0.004, BORDUR, UST); duzlem(B, [a.d(0.17, a.t), b.d(0.17, b.t), b.d(en, b.t), a.d(en, a.t)], renk, UST, TIP.BRIKET);
    if (sev) B.A.cok([a.d(en, a.t - 0.01), b.d(en, b.t - 0.01), b.d(en + b.w, B.Y(...b.o(en + b.w)) - 0.04), a.d(en + a.w, B.Y(...a.o(en + a.w)) - 0.04)], CIM, UST); else dort(en, en + 0.01, -0.7, 0, '#aaa397', N); }
  yuruSerit(B, L.map((k) => ({ q: k.o(0), n: k.n, t: k.t, w: k.w })), en, kapali);
}
// yürünen şerit: kenardan en kadar düz, sonra şevle araziye iner
export function yuruSerit(B, L, en, kapali = false) {
  const m = L.length, S = []; for (let i = 0; i < (kapali ? m : m - 1); i++) { const a = L[i], b = L[(i + 1) % m], l = uz(a.q, b.q) || 1, ex = (b.q[0] - a.q[0]) / l, ez = (b.q[1] - a.q[1]) / l, k = (a.n[0] + b.n[0]) * -ez + (a.n[1] + b.n[1]) * ex < 0 ? -1 : 1; S.push([a, b, l, ex, ez, -ez * k, ex * k]); }
  const f = (x, z) => { let y = null; for (const [a, b, l, ex, ez, px, pz] of S) { const rx = x - a.q[0], rz = z - a.q[1], al = rx * ex + rz * ez, dk = rx * px + rz * pz; if (dk < -0.03 || dk > (en + 3.4) * 1.7) continue; let s = kis(al / l), d = dk; for (let k = 0; k < 4; k++) { const nx = a.n[0] + (b.n[0] - a.n[0]) * s, nz = a.n[1] + (b.n[1] - a.n[1]) * s; d = dk / Math.max(0.3, nx * px + nz * pz); s = (al - d * (nx * ex + nz * ez)) / l; if (s < -0.6 || s > 1.6) break; } if (s < -0.02 || s > 1.02) continue; const t = a.t + (b.t - a.t) * s, w = a.w + (b.w - a.w) * s; if (d <= en) y = Math.max(y ?? -1e9, t); else if (d < en + w) { const g = B.Y(x, z), k = t + ((g - t) * (d - en)) / w; if (k > g) y = Math.max(y ?? -1e9, k); } } return y; };
  f.yer = S.flatMap(([a, b]) => [0, 0.33, 0.67, 1].flatMap((s) => [0.5, en].map((d) => ara(a.q, b.q, s).map((v, e) => v + (a.n[e] + (b.n[e] - a.n[e]) * s) * d)))); B.yuru.push(f);
}
// bordürlü ada: P dünya noktaları (dolanan halka), ortası kambur çim
export function ada(B, P, { pay = 0.46, yuk = 0.14, renk = CIM, tepe = 0.12, adim = 5 } = {}) {
  const yan = P.reduce((t, a, i) => { const b = P[(i + 1) % P.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? 1 : -1, L = bol(P, adim, yan, true).map(({ q, n }) => ({ q, n, t: kot(B, q, pay) + yuk, w: 0 })), m = L.length, o = L.reduce((t, k) => [t[0] + k.q[0] / m, t[1] + k.q[1] / m, t[2] + k.t / m], [0, 0, tepe]), d = (k, e, h) => [k.q[0] - k.n[0] * e, k.t + h, k.q[1] - k.n[1] * e];
  L.forEach((a, i) => { const b = L[(i + 1) % m]; B.A.cok([d(a, 0, -yuk - 0.3), d(b, 0, -yuk - 0.3), d(b, 0, 0), d(a, 0, 0)], '#bdb6a8', [a.n[0] + b.n[0], 0, a.n[1] + b.n[1]]); B.A.cok([d(a, 0, 0), d(b, 0, 0), d(b, 0.17, 0), d(a, 0.17, 0)], BORDUR, UST); B.A.cok([d(a, 0.17, 0), d(b, 0.17, 0), [o[0], o[2], o[1]]], renk, UST); });
  const N = L.map((k) => k.q), f = (x, z) => { if (!icinde(x, z, N)) return null; let e = null, u = 1e9; for (const k of L) { const l = Math.hypot(k.q[0] - x, k.q[1] - z); if (l < u) { u = l; e = k.t; } } return e; }; f.yer = [o.slice(0, 2), ...L.map((k) => ara(k.q, o, 0.3))]; B.yuru.push(f); return (x, z) => (f(x, z) ?? o[2]) + 0.03;
}
// boya: P dünya noktaları; kesik [dolu, boş] metre
export function boya(B, P, g, renk, { kesik = null, pay = 0.46, e = 0.022 } = {}) {
  const S = []; if (kesik) { const L = []; let top = 0; for (let i = 1; i < P.length; i++) { const l = uz(P[i - 1], P[i]); L.push([top, l, P[i - 1], P[i]]); top += l; } const at = (s) => { const k = L.find((t) => s <= t[0] + t[1] + 1e-6) ?? L.at(-1); return ara(k[2], k[3], (s - k[0]) / k[1]); }; for (let s = 0; s + kesik[0] < top; s += kesik[0] + kesik[1]) S.push([at(s), at(s + kesik[0])]); } else { const N = bol(P, B.mobil ? 16 : 8).map((k) => k.q); for (let i = 1; i < N.length; i++) S.push([N[i - 1], N[i]]); }
  for (const [a, b] of S) { const l = uz(a, b), x = (-(b[1] - a[1]) / l) * (g / 2), z = ((b[0] - a[0]) / l) * (g / 2), ya = kot(B, a, pay) + e, yb = kot(B, b, pay) + e; B.A.cok([[a[0] + x, ya, a[1] + z], [b[0] + x, yb, b[1] + z], [b[0] - x, yb, b[1] - z], [a[0] - x, ya, a[1] - z]], renk, UST); }
}
const TON = new Map(), ton = (r, k) => { const a = r + Math.round(k * 20); let c = TON.get(a); if (!c) TON.set(a, (c = '#' + [1, 3, 5].map((i) => Math.min(255, Math.round((parseInt(r.slice(i, i + 2), 16) * Math.round(k * 20)) / 20)).toString(16).padStart(2, '0')).join(''))); return c; };
// halka halka yükselen yumuşak kütle: çalı, mazı, saksı bitkisi. H: [yükseklik oranı, yarıçap oranı]; yüzlerin tonu yaprak kümesi gibi oynar
export function kutle(B, [x, z], y, r, h, renk, H, m = B.mobil ? 5 : 7, tohum = x * 3.7 + z) {
  const q = (i, k) => { const [a, s] = H[i], t = ((k % m) / m) * 2 * Math.PI + tohum, e = r * s * (0.86 + 0.28 * rast((k % m) + i * 11, tohum)); return [x + e * Math.cos(t), y + h * a, z + e * Math.sin(t)]; }, nk = (p, i) => { const n = [p[0] - x, (H[i][0] - 0.35) * h * 0.9 + 0.2 * r, p[2] - z], l = Math.hypot(...n) || 1; return n.map((v) => v / l); };
  for (let i = 1; i < H.length; i++) for (let k = 0; k < m; k++) { const a = q(i - 1, k), b = q(i - 1, k + 1), dis = [(a[0] + b[0]) / 2 - x, 0.3 * r, (a[2] + b[2]) / 2 - z], c = ton(renk, 0.78 + 0.26 * H[i][0] + 0.22 * (rast(k + i * 17, tohum) - 0.4)); if (H[i][1] < 0.02) B.A.cok([a, b, [x, y + h * H[i][0], z]], c, dis, { nk: [nk(a, i - 1), nk(b, i - 1), UST] }); else { const e = q(i, k + 1), d = q(i, k); B.A.cok([a, b, e], c, dis, { nk: [nk(a, i - 1), nk(b, i - 1), nk(e, i)] }); B.A.cok([a, e, d], ton(renk, 0.8 + 0.26 * H[i][0] + 0.22 * (rast(k + i * 29, tohum) - 0.4)), dis, { nk: [nk(a, i - 1), nk(e, i), nk(d, i)] }); } }
}
export const cali = (B, p, r, h, renk, y = B.Y(...p)) => kutle(B, p, y - 0.05, r, h, renk, B.mobil ? [[0, 0.8], [0.5, 1], [1, 0]] : [[0, 0.72], [0.4, 1], [0.82, 0.62], [1, 0]], B.mobil ? 4 : 6);
export const mazi = (B, p, r, h, renk = '#3e4a24', y = B.Y(...p)) => kutle(B, p, y - 0.05, r, h, renk, B.mobil ? [[0, 0.75], [0.35, 1], [0.8, 0.5], [1, 0]] : [[0, 0.72], [0.14, 0.95], [0.38, 1], [0.62, 0.84], [0.82, 0.54], [0.95, 0.22], [1, 0]], B.mobil ? 5 : 10);
// çam ve ladin: aşağı sarkan dal katları, kenarı girintili
export function cam(B, p, h, { mavi = false, dolgun = 1, y = B.Y(...p), kat = B.mobil ? 3 : 6 } = {}) {
  const [x, z] = p, n = B.mobil ? 5 : 8, T = x + z * 1.7, C = mavi ? '#6d8987' : ['#506b48', '#4b6750', '#597250'][Math.floor(3 * rast(T))]; B.boru([x, y - 0.1, z], [x, y + h * 0.3, z], 0.03 * h ** 0.7, '#5d4a38', { m: 4 });
  for (let i = 0; i < kat; i++) { const t0 = i / kat, a = 0.09 + 0.8 * t0, b = i === kat - 1 ? 1 : Math.min(0.98, a + 1.55 / kat), r = (h * 0.24 * (1 - t0) ** 0.85 + h * 0.018) * dolgun, t = [x, y + h * b, z], q = (j, e, d) => { const s = ((j / n) * 2 + i * 0.37) * Math.PI + T; return [x + r * e * Math.cos(s), y + h * (a + d), z + r * e * Math.sin(s)]; }, uc = (j) => q(j, 1 + 0.3 * (rast((j % n) + i * 9, T) - 0.5), 0.02 * (rast((j % n) + i * 5, T) - 0.5)), nk = (o) => { const e = [o[0] - x, r * 0.6, o[2] - z], l = Math.hypot(...e) || 1; return e.map((c) => c / l); };
    for (let k = 0; k < n; k++) { const u = uc(k), v = q(k + 0.5, 0.66, 0.2 / kat), w = uc(k + 1), c = 0.74 + 0.3 * t0 + 0.2 * rast(k + i * 13, T); B.A.cok([u, v, t], ton(C, c), nk(v), { nk: [nk(u), nk(v), UST] }); B.A.cok([v, w, t], ton(C, c - 0.07), nk(v), { nk: [nk(v), nk(w), UST] }); } }
}
// malzeme kodlu kutu (granit, metal, sıva): r yerel dikdörtgen
export function kutuC(B, W, r, y0, y1, renk, { tip = TIP.PVC, alt = false, ust = true, ustRenk = renk, yan = [0, 1, 2, 3], altRenk = renk } = {}) { const P = dunya(W, r), L = yuzler(P); for (const i of yan) parca(B, L[i], 0, L[i].L, y0, y1, renk, 0, tip); if (ust) cokgen(B, P.map((p) => [p[0], y1, p[1]]), ustRenk, UST, tip); if (alt) cokgen(B, P.map((p) => [p[0], y0, p[1]]), altRenk, ALT, tip); return L; }
export const direkEngel = (B, p, r) => B.engel.push([...p, p[0] + 0.01, p[1], r]);

// ================= kapı =================
let LEV = null;
const SIYAH = '#191b1f', DERZ = '#3b3f45', GUMUS = '#c6cacc', GDERZ = '#8d9397', AH = 6.3, KA = 4, KU = 5; // çerçeve üstü, gümüş kirişin altı ve üstü
function kapi(B) {
  const z0 = kot(B, K(0, 14)), y = (h) => z0 + h, ince = !B.mobil, yer = (a, v) => Math.min(...[-0.6, 0.6].flatMap((s) => [-0.7, 0.7].map((t) => B.Y(...K(a + s, v + t))))) - 0.3;
  const bant = (F, a, b, h0, h1, renk, o = 0.012) => parca(B, F, a, b, h0, h1, renk, o, TIP.PVC);
  // dört siyah granit çerçeve: önde ve arkada ayak, üstte derinlik boyunca kiriş
  for (const a of [-12.1, -4.1, 4.1, 12.1]) {
    for (const [v0, v1] of [[9, 10.2], [-4.2, -3]]) { const m = (v0 + v1) / 2, L = kutuC(B, K, [a - 0.5, v0, a + 0.5, v1], yer(a, m), y(AH - 1.25), SIYAH, { ust: false }), p = K(a, m); B.engel.push([...K(a, v0 + 0.5), ...K(a, v1 - 0.5), 0.45]);
      if (ince) for (const F of L) { for (let h = 0.55; h < AH - 1.3; h += 0.64) bant(F, 0, F.L, y(h), y(h + 0.018), DERZ); } }
    const L = kutuC(B, K, [a - 0.5, -4.2, a + 0.5, 10.2], y(AH - 1.25), y(AH), SIYAH, { alt: true, ustRenk: '#4a4e53' });
    if (ince) { for (const i of [1, 3]) for (let s = 1.2; s < 14; s += 1.2) bant(L[i], s, s + 0.018, y(AH - 1.25), y(AH), DERZ); for (const F of L) { bant(F, 0, F.L, y(AH - 0.64), y(AH - 0.622), DERZ); bant(F, 0, F.L, y(AH - 0.05), y(AH + 0.03), '#a9adb0', 0.03); } }
  }
  // gümüş kirişler: önde ve arkada enine, her gözde derinliğine iki
  const kiris = (r, h0, h1, dik) => { const L = kutuC(B, K, r, y(h0), y(h1), GUMUS, { tip: TIP.METAL, alt: true, altRenk: '#8b8985' }); if (ince) for (const i of dik ? [1, 3] : [0, 2]) for (let s = 1.6; s < L[i].L - 0.3; s += 1.6) parca(B, L[i], s, s + 0.03, y(h0), y(h1), GDERZ, 0.01, TIP.METAL); return L; };
  for (const s of [-1, 1]) { const r = (a, b, v0, v1) => (s > 0 ? [a, v0, b, v1] : [-b, v0, -a, v1]); const F = kiris(r(4.6, 13.5, 8.35, 9.45), KA, KU)[0]; if (s > 0) LEV = { ...LEV, on: F }; kiris(r(4.6, 13.5, -3.7, -2.6), KA, KU); for (const a of [6.9, 9.6]) kiris(r(a - 0.22, a + 0.22, -2.6, 8.35), KA + 0.08, KU - 0.16, true); B.lamba.push([K(s * 8.2, 3)[0], y(KA - 0.1), K(s * 8.2, 3)[1]]); }
  kiris([-3.6, -3.7, 3.6, -2.6], KA, KU);
  // tabela: iki iç ayağın arasında siyah pano
  { const L = kutuC(B, K, [-3.6, 9.05, 3.6, 9.75], y(2.6), y(5.5), SIYAH, { alt: true, ustRenk: '#4a4e53' }); LEV.ad = L[0]; if (ince) { for (let s = 1.2; s < 7; s += 1.2) bant(L[2], s, s + 0.018, y(2.6), y(5.5), DERZ); bant(L[2], 0, 7.2, y(4.04), y(4.06), DERZ); } LEV.y = y; }
  // orta ada: bordürlü parke, üstünde bekçi kulübesi
  const kare = [[-4.62, 11], [4.62, 11], [4.62, -5.2], [-4.62, -5.2]].map((p) => K(...p)), H = kare.map((p) => kot(B, p) + 0.13), at = (a, v) => { const s = (a + 4.62) / 9.24, t = (11 - v) / 16.2; return (H[0] * (1 - s) + H[1] * s) * (1 - t) + (H[3] * (1 - s) + H[2] * s) * t; };
  duzlem(B, kare.map((p, i) => [p[0], H[i], p[1]]), PARKE, UST, TIP.BRIKET); kare.forEach((a, i) => { const j = (i + 1) % 4, b = kare[j], F = yuz(a, b); B.A.cok([[a[0], H[i] - 0.45, a[1]], [b[0], H[j] - 0.45, b[1]], [b[0], H[j], b[1]], [a[0], H[i], a[1]]], BORDUR, F.n); if (ince) B.A.cok([[a[0], H[i] + 0.004, a[1]], [b[0], H[j] + 0.004, b[1]], F.P(F.L, H[j] + 0.004, -0.17), F.P(0, H[i] + 0.004, -0.17)], BORDUR, UST); });
  { const f = (x, z) => { const [a, v] = ters(x, z); return Math.abs(a) < 4.62 && v > -5.2 && v < 11 ? at(a, v) : null; }; f.yer = [-3, 3].flatMap((a) => [-3, 3, 9].map((v) => K(a, v))); B.yuru.push(f); }
  { const f0 = Math.max(at(-2.5, 1.3), at(2.5, 1.3), at(2.5, 8), at(-2.5, 8)) + 0.02, P = TABAN.kulube, L = duvarlar(B, P, f0, 2.8, '#e2d6c5', { borusuz: true }), KOYU = '#24282c'; for (const F of L) parca(B, F, 0, F.L, f0 - 0.4, f0 + 0.56, '#e2d6c5', 0.012);
    for (const F of L) parca(B, F, 0, F.L, f0 + 2.55, f0 + 3.02, '#c4a898', 0.02); camKapi(B, L[0], 0.7, 4.3, f0 + 0.32, f0 + 2.42, { cerceve: KOYU, kanat: 1.2 }); for (const i of [1, 3]) { camKapi(B, L[i], i === 1 ? 0.6 : 3.4, i === 1 ? 3.3 : 6.1, f0 + 0.85, f0 + 2.35, { cerceve: KOYU, kanat: 1.35 }); camKapi(B, L[i], i === 1 ? 4.6 : 1.15, i === 1 ? 5.55 : 2.1, f0, f0 + 2.35, { cerceve: KOYU, kanat: 0.95 }); } camKapi(B, L[2], 1.1, 3.9, f0 + 0.85, f0 + 2.35, { cerceve: KOYU, kanat: 1.4 });
    kirma(B, K, [-2.5, 1.3, 2.5, 8], f0 + 3.06, 0.3, 0.85, '#d3d6d6', '#b9a08f', '#d8d0c2'); B.lamba.push([K(0, 8.6)[0], f0 + 2.4, K(0, 8.6)[1]]); }
  // turnike direkleri
  for (const s of [-1, 1]) for (const a of [2.86, 3.42]) { const p = K(s * a, 7), h = at(s * a, 7); B.kutu(...p, 0.07, 0.42, h, h + 1.02, '#8d9499', { U: K.U, G: ince ? B.M : B.A }); if (ince) B.kutu(...K(s * a, 7.35), 0.045, 0.05, h + 1.02, h + 1.05, '#2fae5a', { U: K.U }); direkEngel(B, p, 0.3); }
  // çıkış gözünün bariyeri (fotoğraftaki gibi turuncu ve gri kutu, kolu kalkık)
  bariyer(B, -4.8, 11.35, { govde: '#d9512a', kol: ['#efece4', '#c8332b'], egim: 0.05 }); { const p = K(-4.82, 12.05), h = kot(B, p); B.kutu(...p, 0.17, 0.13, h - 0.2, h + 1.1, '#565e64', { U: K.U }); B.kutu(...p, 0.19, 0.15, h + 1.1, h + 1.16, '#3b4146', { U: K.U }); direkEngel(B, p, 0.16); }
  // iki yanda alçak duvar ve tel çit; kaldırım ayağın dışından geçer
  for (const s of [-1, 1]) { const P = (s < 0 ? [-14.6, -24, -36, -50] : [14.6, 26, 38, 50]).map((a) => K(a, 3)); tel(B, P, { duvar: '#cfc2a8', ust: '#d9cfb9', dh: 0.62, kal: 0.24, h: 1.95, demir: '#3c4a40', adim: 2.6, ince: false }); }
  durak(B);
}
// kolu kalkık bariyer: a, v kutunun yeri; egim kolun yatıklığı
function bariyer(B, a, v, { govde, kol: R, egim = 0.08, h = 1.12, boy = 4.2, bant = null }) {
  const p = K(a, v), y = kot(B, p); B.kutu(...p, 0.18, 0.18, y - 0.2, y + h, govde, { U: K.U }); if (bant && !B.mobil) for (let i = 0; i < 3; i++) B.kutu(...p, 0.186, 0.186, y + 0.14 + i * 0.34, y + 0.3 + i * 0.34, bant, { U: K.U, ust: false }); direkEngel(B, p, 0.2);
  const n = B.mobil ? 3 : 7, s = a > 0 ? -1 : 1, q = (t) => { const w = K(a + s * egim * t, v + 0.24); return [w[0], y + h - 0.15 + t, w[1]]; }; for (let i = 0; i < n; i++) B.boru(q((boy * i) / n), q((boy * (i + 1)) / n), 0.045, R[i & 1], { m: 4, uc: i === n - 1 });
}
// mavi tonoz damlı durak: batı kaldırımında, yola açık
function durak(B) {
  const W = cerceve(K(-14.7, 14.7), ACI), z = Math.max(...[[-1, -2.7], [1, -2.7], [1, 2.7], [-1, 2.7]].map((p) => B.yuru.reduce((t, f) => Math.max(t, f(...W(...p)) ?? -1e9), kot(B, W(...p))))), y = (h) => z + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, KOYU = '#2c3b42', M = B.mobil ? B.A : B.M, n = B.mobil ? 4 : 8;
  for (const v of [-2.4, 0, 2.4]) if (v || !B.mobil) for (const u of v ? [-0.95, 0.75] : [-0.95]) { B.boru(q(u, v, -0.4), q(u, v, 2.05), 0.055, KOYU, { m: 5, G: M }); B.boru(q(u, v, 1.75), q(u + (u < 0 ? 0.45 : -0.45), v, 2.42), 0.035, KOYU, { m: 4, G: M }); direkEngel(B, W(u, v), 0.08); }
  const yayi = (i) => { const t = Math.PI * (i / n); return [-1.25 * Math.cos(t), 2.12 + 0.5 * Math.sin(t)]; }; for (let i = 0; i < n; i++) { const a = yayi(i), b = yayi(i + 1), N = [q(a[0], -2.75, a[1]), q(b[0], -2.75, b[1]), q(b[0], 2.75, b[1]), q(a[0], 2.75, a[1])], d = [K.U[0] * (a[0] + b[0]), 1.2, K.U[1] * (a[0] + b[0])]; M.cok(N, i % 2 ? '#2f63b5' : '#2a59a6', d); M.cok(N.map((p) => [p[0], p[1] - 0.03, p[2]]), '#5f8ed0', d.map((v) => -v)); }
  for (const s of [-1, 1]) B.boru(q(1.25 * s, -2.75, 2.12), q(1.25 * s, 2.75, 2.12), 0.04, KOYU, { m: 4, G: M });
  { const F = yuz(W(-0.95, 2.4), W(-0.95, -2.4)); for (const X of [F, yuz(F.b, F.a)]) camKapi(B, X, 0.06, X.L - 0.06, y(0.25), y(1.95), { cerceve: '#9fb0b4', kanat: 1.17, o: 0.01 }); B.engel.push([...F.a, ...F.b, 0.06]); for (const v of [-2.4, 2.4]) { const G = yuz(W(-0.95, v), W(0.3, v)); for (const X of [G, yuz(G.b, G.a)]) camKapi(B, X, 0.03, X.L - 0.03, y(0.25), y(1.95), { cerceve: '#9fb0b4', kanat: 1.17, o: 0.01 }); B.engel.push([...G.a, ...G.b, 0.06]); } }
  B.kutu(...W(-0.55, 0), 0.2, 1.5, y(0.42), y(0.5), '#d7d3c8', { U: K.U, alt: true }); for (const v of [-1.1, 1.1]) B.kutu(...W(-0.55, v), 0.16, 0.05, y(-0.05), y(0.42), '#7d8488', { U: K.U, ust: false }); B.engel.push([...W(-0.55, -1.4), ...W(-0.55, 1.4), 0.2]);
}

// ================= kapının önü: kaldırım, çim adalar, güller, yön levhaları =================
function on(B) {
  const ince = !B.mobil, W = (P) => P.map((p) => K(...p));
  if (ince) for (const P of [[[-12, -8.6], [12, -8.6], [12.4, 22], [-12.4, 22]], [[-12.4, 21.9], [12.4, 21.9], [18, 37], [20, 50]], [[-12.4, 21.9], [20, 50], [-18, 41.5], [-13, 27]]]) B.yama(W(P), 0.36, '#4a4a49', { adim: 4 }); // asfalt parçalarının birleşme aralıklarından toprak görünmesin
  kaldirim(B, W([[-kenar(0), 9.6], [-11.4, 17], [-12.3, 22.5], [-15.4, 29.2], [-20, 36], [-25.6, 40.6]]), { yan: -1, en: 2.2 }); kaldirim(B, W([[kenar(0), 9.6], [11.5, 18], [12.7, 25.5], [15.4, 32], [19, 37], [22.6, 41]]), { yan: 1, en: 2.7 });
  { const P = W([[-13.4, 9.3], [-13.4, 18.6], [-16.6, 18.6], [-16.6, 9.3]]), t = Math.max(...[P[0], P[1]].map((p) => kot(B, [p[0] + K.U[0] * 2, p[1] + K.U[1] * 2]))) + 0.14; duzlem(B, P.map((p) => [p[0], t, p[1]]), PARKE, UST, TIP.BRIKET); yuzler(P).forEach((F) => B.A.cok([F.P(0, t - 1.2), F.P(F.L, t - 1.2), F.P(F.L, t), F.P(0, t)], '#aaa397', F.n)); const f = (x, z) => { const [a, v] = ters(x, z); return a > -16.6 && a < -13.3 && v > 9.3 && v < 18.6 ? t : null; }; f.yer = [K(-15, 13), K(-15, 17)]; B.yuru.push(f); }
  const ORTA = W([[-3.5, 20.6], [-2.2, 19.6], [1.8, 19.6], [3.1, 20.6], [3.8, 30], [4.5, 40], [5.1, 48.6], [-3.6, 46.8], [-3.7, 34]]), SAG = W([[12.9, 43.6], [13.7, 48.2], [18.4, 50.8]]), SOL = W([[-11.5, 37.4], [-17, 43.2], [-12, 45.9]]), g = ada(B, ORTA, { tepe: 0.35 }), s1 = ada(B, SAG), s2 = ada(B, SOL);
  // orta ada: konik mazılar, güller, kadife çiçekleri
  const y = (p) => B.yuru.reduce((t, f) => Math.max(t, f(...p) ?? -1e9), B.Y(...p)); for (const [a, v, r, h] of [[0.3, 22.6, 0.68, 1.85], [-2.5, 27.6, 0.76, 1.5], [2.8, 27.8, 0.76, 1.5], [-2.5, 38.8, 0.85, 1.45], [3.5, 36.6, 0.74, 1.45]]) { const p = K(a, v); mazi(B, p, r, h, '#46502a', y(p)); direkEngel(B, p, 0.35); }
  if (ince) { for (let i = 0; i < 9; i++) { const p = K(0.2 + 3 * rast(i, 3), 37.6 + 6.4 * rast(i, 5)), r = 0.34 + 0.18 * rast(i, 7), b = 0.6 + 0.4 * rast(i, 8); cali(B, p, r, b, ['#5f7a3a', '#4f6d34', '#6d8442'][i % 3], y(p)); const R = ['#c22f45', '#e48aa0', '#efe7e0'][i % 3]; for (let k = 0; k < 9; k++) { const t = k * 2.4 + i, o = 0.2 + 0.75 * rast(k, i), e = [p[0] + r * o * Math.cos(t), p[1] + r * o * Math.sin(t)], h = y(p) - 0.05 + b * (1 - 0.52 * o * o); kutle(B, e, h, 0.06, 0.09, R, [[0, 0.5], [0.55, 1], [1, 0]], 5); } }
    for (let i = 0; i < 26; i++) { const p = K(-2.6 + 6.6 * rast(i, 13), 44 + 2.4 * rast(i, 17)), h = y(p); B.boru([p[0], h - 0.03, p[1]], [p[0], h + 0.26, p[1]], 0.16, i % 3 ? '#55702f' : '#62803a', { m: 4, r2: 0.12 }); B.boru([p[0], h + 0.26, p[1]], [p[0], h + 0.34, p[1]], 0.11, ['#e0a526', '#c9372c', '#d9682a'][i % 3], { m: 4, r2: 0.04, uc: true }); } }
  // yan adalar: mavi ladin çalıları, mavi yön levhası, turuncu ok levhası
  for (const [a, v] of [[13.6, 45.6], [15.2, 48], ...(ince ? [[14.3, 47.2], [16.6, 49.3]] : [])]) { const p = K(a, v); cali(B, p, 0.7 + 0.3 * rast(a), 0.7 + 0.35 * rast(v), rast(a, 2) > 0.4 ? '#7d959b' : '#6c868a', y(p)); } for (const [a, v] of [[-12.6, 40.6], [-14.4, 42.6]]) { const p = K(a, v); cali(B, p, 0.75, 0.8, '#7d959b', y(p)); }
  LEV.ok = []; for (const [a, v, u] of [[17.4, 49.9, 1], [-15.9, 43, -1]]) { const p = K(a, v), h = y(p); B.boru([p[0], h - 0.4, p[1]], [p[0], h + 2.5, p[1]], 0.035, '#9ba1a4', { m: 5, G: ince ? B.M : B.A }); direkEngel(B, p, 0.08); LEV.ok.push([yuz(K(a - 0.32, v + 0.06), K(a + 0.32, v + 0.06)), h, u]); }
  // kapının batısındaki yüksek gerilim direği (videoda yaklaşırken hep solda)
  pilon(B, K(-26.3, 16.8), 27);
}
function pilon(B, p, h) {
  const y = B.Y(...p), M = B.mobil ? B.A : B.M, R = '#8e969a', S = B.mobil ? [0, 9, 17, 27] : [0, 5.4, 10, 13.8, 17, 19.6, 22, 24.4, 27], en = (t) => (t < 19 ? 2.5 - (1.8 * t) / 19 : 0.7 - (0.35 * (t - 19)) / 8), q = (i, t) => { const e = en(t), s = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4]; const u = K.U[0] * s[0] * e - K.U[1] * s[1] * e, v = K.U[1] * s[0] * e + K.U[0] * s[1] * e; return [p[0] + u, y + (t / 27) * h - (t ? 0 : 0.4), p[1] + v]; };
  for (let k = 1; k < S.length; k++) for (let i = 0; i < 4; i++) { B.boru(q(i, S[k - 1]), q(i, S[k]), 0.07, R, { m: 3, G: M }); B.boru(q(i, S[k - 1]), q(i + 1, S[k]), 0.035, R, { m: 3, G: M }); if (!B.mobil) B.boru(q(i + 1, S[k - 1]), q(i, S[k]), 0.035, R, { m: 3, G: M }); }
  for (const [t, l] of [[19.6, 3.3], [22.4, 4], [25.2, 3]]) for (const s of [-1, 1]) { const uc = [p[0] + K.U[0] * s * l, y + t + 0.15, p[1] + K.U[1] * s * l]; for (const i of s < 0 ? [0, 3] : [1, 2]) { B.boru(q(i, t), uc, 0.04, R, { m: 3, G: M }); if (!B.mobil) B.boru(q(i, t + 0.9), uc, 0.035, R, { m: 3, G: M }); } B.boru(uc, [uc[0], uc[1] - 1.1, uc[2]], 0.07, '#5b5148', { m: 4 }); }
  for (let i = 0; i < 4; i++) { const e = q(i, 0); direkEngel(B, [e[0], e[2]], 0.25); }
}

// ================= cadde: iki kol, refüj, kaldırım, direkler, çamlar =================
function cadde(B) {
  const ince = !B.mobil, V = ince ? [REF, -14, -20, -27, -34.5, -42, -58, -75, -92, -109, -125, CAD + 3] : [REF, -27, -42, -75, -109, CAD + 3], W = (f, L = V) => L.map((v) => K(...f(v)));
  for (const s of [-1, 1]) { kaldirim(B, W((v) => [s * kenar(v), v], [10.2, ...V.slice(2), CAD + 0.5]), { yan: -s, en: 2.7 });
    if (ince) boya(B, W((v) => [s * (kenar(v) - 0.22), v], [-6, ...V]), 0.4, '#85807a', { e: 0.012 }); } // bordür dibinde biriken kum
  // refüj: kenarı bordür, ortası toprak; iki sıra kızıl çalı
  { const P = [...W((v) => [refuj(v) - (v === REF ? 1.4 : 0), v]), ...W((v) => [-refuj(v) + (v === REF ? 1.4 : 0), v], [...V].reverse())], L = [...V], h = (a, v) => kot(B, K(a, v)) + 0.14, q = (a, v, e = 0) => { const w = K(a, v); return [w[0], h(a < -0.1 ? -refuj(v) : a > 0.1 ? refuj(v) : 0, v) + e, w[1]]; }, uc = (v) => (v === REF ? 1.4 : 0);
    for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]]; for (const s of [-1, 1]) { const ra = s * (refuj(a) - uc(a)), rb = s * refuj(b), N = [K.U[0] * s, 0, K.U[1] * s]; B.A.cok([q(ra, a, -0.45), q(rb, b, -0.45), q(rb, b), q(ra, a)], '#bdb6a8', N); B.A.cok([q(ra, a), q(rb, b), q(rb - s * 0.17, b), q(ra - s * 0.17, a)], BORDUR, UST); B.A.cok([q(ra - s * 0.17, a), q(rb - s * 0.17, b), q(0, b, 0.1), q(0, a, 0.1)], '#80795a', UST); } }
    for (const [v, s] of [[REF, 1], [CAD + 3, -1]]) B.A.cok([q(-refuj(v) + uc(v), v, -0.45), q(refuj(v) - uc(v), v, -0.45), q(refuj(v) - uc(v), v), q(-refuj(v) + uc(v), v)], '#bdb6a8', [K.V[0] * s, 0, K.V[1] * s]);
    const f = (x, z) => { const [a, v] = ters(x, z); return v < REF && v > CAD + 3 && Math.abs(a) < refuj(v) ? h(a < 0 ? -refuj(v) : refuj(v), v) : null; }; f.yer = []; for (let v = REF - 2; v > CAD + 3; v -= 7) f.yer.push(K(-2, v), K(2, v)); B.yuru.push(f);
    for (let v = REF - 3, i = 0; v > CAD + 5; v -= ince ? 1.3 : 6.5, i++) for (const s of [-1, 1]) { const a = s * (refuj(v) - 0.95 - 0.35 * rast(i, s + 9)), p = K(a, v + (s > 0 ? 0.6 : 0)), y = h(a, v), R = [YANIK, '#7b4a3c', '#6a5a3a', '#74433a', '#5d6638'][Math.floor(5 * rast(i, s + 4))]; if (ince) cali(B, p, 0.52 + 0.24 * rast(i, s), 0.48 + 0.34 * rast(i, s + 2), R, y); else B.kutu(...p, 0.45, 2.9, y - 0.05, y + 0.62, R, { U: K.U }); }
  }
  // kemerli direkler: sırayla iki kola uzanır; ana yay ve onu tutan ince ikinci yay
  for (let i = 0; i < 6; i++) { const v = -20 - i * 22, s = i & 1 ? -1 : 1, y = kot(B, K(0, v)) + 0.1, q = (a, h) => { const w = K(s * a, v); return [w[0], y + h, w[1]]; }, M = ince ? B.M : B.A, C = '#59636a', Y1 = ince ? [[0, -0.2], [0, 3.6], [0.08, 5], [0.28, 6.2], [0.65, 7.1], [1.2, 7.75], [1.95, 8.15], [2.9, 8.35]] : [[0, -0.2], [0, 4.8], [0.75, 7.2], [2.9, 8.35]]; for (let k = 1; k < Y1.length; k++) B.boru(q(...Y1[k - 1]), q(...Y1[k]), 0.1 - 0.008 * k, C, { m: ince ? 6 : 4, r2: 0.092 - 0.008 * k, G: M }); if (ince) { const Y2 = [[-0.12, 1.2], [-0.42, 4.6], [-0.3, 6.6], [0.35, 7.7], [1.5, 8.02]]; for (let k = 1; k < Y2.length; k++) B.boru(q(...Y2[k - 1]), q(...Y2[k]), 0.04, C, { m: 4, G: M }); } B.boru(q(2.35, 8.26), q(3.35, 8.36), 0.17, '#c9dbe4', { m: ince ? 8 : 4, r2: 0.1, uc: true, gece: [4, 0.8] }); B.lamba.push(q(2.9, 8.1)); direkEngel(B, K(0, v), 0.16); }
  // boya: kolların ortasında sarı kesik çizgi, refüj yanında sarı, kaldırım yanında soluk çizgi
  for (const s of [-1, 1]) { const L = [-30, -42, -75, -109, CAD + 4]; boya(B, W((v) => [s * kol(v), v], L), 0.13, '#cf9a3a', { kesik: [4.5, ince ? 5.5 : 12] }); boya(B, W((v) => [s * (refuj(v) + 0.42), v], [-28, ...L.slice(1)]), 0.12, '#cf9a3a'); boya(B, W((v) => [s * (kenar(v) - 0.62), v], [8, REF, -27, ...L.slice(1)]), 0.1, '#cfc7b0'); }
  // giriş kolu: çiçekli sarı saksılar, uyarı levhası, koniler; iki yanda açık bariyer
  const gy = (p) => kot(B, p); for (const [v, w] of [[-14.2, 0], [-18, 1], [-21.8, 2]]) { const p = K(4.66, v), y = gy(p); B.kutu(...p, 0.27, 0.62, y, y + 0.5, '#dba722', { U: K.U, ustRenk: '#4d4030' }); B.kutu(...p, 0.31, 0.66, y + 0.42, y + 0.52, '#e6b431', { U: K.U, ust: false }); for (const t of ince ? [-0.38, 0, 0.38] : [0]) { const e = K(4.66, v + t); cali(B, e, ince ? 0.27 : 0.5, 0.42, t ? '#55733a' : '#6b7f36', y + 0.5); if (ince) B.boru([e[0], y + 0.85, e[1]], [e[0], y + 0.98, e[1]], 0.13, ['#e2b32c', '#c43a35', '#dd8a2a'][(w + (t > 0 ? 1 : t < 0 ? 2 : 0)) % 3], { m: 5, r2: 0.04, uc: true }); } B.engel.push([...K(4.66, v - 0.45), ...K(4.66, v + 0.45), 0.28]); }
  for (const [a, v] of [[4.6, -11.6], [4.6, -12.7], ...(ince ? [[4.62, -16.1]] : [])]) { const p = K(a, v), y = gy(p); B.kutu(...p, 0.18, 0.18, y, y + 0.04, '#d8622a', { U: K.U }); B.boru([p[0], y + 0.03, p[1]], [p[0], y + 0.72, p[1]], 0.13, '#de6a2c', { m: ince ? 8 : 5, r2: 0.025, uc: true }); if (ince) B.boru([p[0], y + 0.3, p[1]], [p[0], y + 0.48, p[1]], 0.1, '#efece6', { m: 8, r2: 0.074 }); }
  { const p = K(4.66, -13.3), y = gy(p); for (const s of [-0.38, 0.38]) { const e = K(4.66 + s, -13.38); B.boru([e[0], y, e[1]], [e[0], y + 1.85, e[1]], 0.02, '#8a9094', { m: 4 }); } LEV.dikkat = [yuz(K(4.16, -13.33), K(5.14, -13.33)), y]; }
  bariyer(B, 11.62, -25, { govde: '#e0ad25', bant: '#23262a', kol: ['#efece4', '#c8332b'], boy: 5 }); bariyer(B, 3.8, -25, { govde: '#d9512a', kol: ['#efece4', '#c8332b'], boy: 4.4 }); { const p = K(4.66, -24.2), y = gy(p); B.kutu(...p, 0.06, 0.06, y, y + 1.15, '#e0ad25', { U: K.U }); direkEngel(B, p, 0.08); }
  // kaldırımdaki levhalar: HGS, bordo yön panosu, küçük uyarılar
  const levha = (a, v, h) => { const p = K(a, v), y = kot(B, p) + 0.1; B.boru([p[0], y - 0.5, p[1]], [p[0], y + h, p[1]], 0.03, '#8d9497', { m: 4 }); direkEngel(B, p, 0.07); return y; }, F = (a, v, w) => yuz(K(a - w / 2, v + 0.05), K(a + w / 2, v + 0.05));
  LEV.hgs = [F(13.3, -15.5, 0.75), levha(13.3, -15.5, 2.55)]; LEV.kucuk = [[F(13.4, -30, 0.6), levha(13.4, -30, 1.5)], [F(13.4, -37, 0.5), levha(13.4, -37, 1.25)]];
  { const y = levha(15.3, -10.6, 2.9); levha(16.7, -10.6, 2.9); LEV.pano = [F(16, -10.6, 1.6), y]; }
  // yeni dikilmiş çamlar: iki yanda sıra sıra
  for (let i = 0; i < (ince ? 44 : 18); i++) { const s = i & 1 ? 1 : -1, v = -6 - ((i * 131) % 1320) / 10, a = s * (17.2 + 9.5 * rast(i, 21)), p = K(a, v); cam(B, p, 3.2 + 3.6 * rast(i, 23), { mavi: rast(i, 29) > 0.86 }); direkEngel(B, p, 0.25); }
}

// ================= levhalar =================
export const bayrakDaire = (g, x, y, r) => { g.fillStyle = '#f4f2ee'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#c8202c'; g.beginPath(); g.arc(x, y, r * 0.93, 0, 7); g.fill(); const R = r * 0.5, c = x - r * 0.14; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(c, y, R, 0, 7); g.fill(); g.fillStyle = '#c8202c'; g.beginPath(); g.arc(c + R * 0.25, y, R * 0.8, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); for (let i = 0; i < 10; i++) { const t = Math.PI + (i * Math.PI) / 5, e = r * (i & 1 ? 0.095 : 0.25); g.lineTo(x + r * 0.42 + e * Math.cos(t), y + e * Math.sin(t)); } g.fill(); }; // ay ve yıldızın oranı 2893 sayılı kanun
export const bosDaire = (g, x, y, r) => { g.fillStyle = '#f1f1ee'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#c9d2d6'; g.lineWidth = Math.max(1, r * 0.06); g.beginPath(); g.arc(x, y, r * 0.88, 0, 7); g.stroke(); }; // amblemin yeri: bilerek boş
const adPano = (g, w, h) => { dolgu(g, SIYAH, 0, 0, w, h); g.fillStyle = '#33373c'; for (let i = 1; i < 12; i++) g.fillRect((i * w) / 12, 0, 2, h); g.fillRect(0, h / 2, w, 2); g.strokeStyle = '#9a9ea2'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); bayrakDaire(g, w * 0.2, h * 0.225, h * 0.155); bosDaire(g, w * 0.81, h * 0.225, h * 0.155); const Y = (t, k, px, en) => { yazi(g, t, w / 2 + 3, h * k + 4, px, '#07080a', { en, kalin: 700 }); yazi(g, t, w / 2, h * k, px, '#e9ebec', { en, kalin: 700 }); }; Y('T.C.', 0.27, 80); Y('AĞRI İBRAHİM ÇEÇEN', 0.53, 98, w * 0.88); Y('ÜNİVERSİTESİ', 0.775, 98, w * 0.6); };
const mavi = (t, px) => (g, w, h) => { dolgu(g, '#1f93cf', 0, 0, w, h); yazi(g, t, w / 2, h * 0.5, px, '#f5f7f8', { en: w * 0.9, kalin: 800 }); };
const dikkat = (g, w, h) => { dolgu(g, '#c4212e', 0, 0, w, h); yazi(g, 'DİKKAT!', w / 2, h * 0.2, 44, '#ffffff', { en: w * 0.9 }); [['BARİYERLER', 0.43], ['1 ARAÇ İÇİN', 0.63], ['AÇILIR KAPANIR', 0.83]].forEach(([t, k]) => yazi(g, t, w / 2, h * k, 28, '#ffffff', { en: w * 0.9 })); };
const okLevha = (yon) => (g, w, h) => { g.fillStyle = '#f4f4f2'; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 1, 0, 7); g.fill(); g.fillStyle = '#1e5fb0'; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 6, 0, 7); g.fill(); g.save(); g.translate(w / 2, w / 2); g.scale(yon, 1); g.fillStyle = '#ffffff'; g.fillRect(-w * 0.28, -w * 0.06, w * 0.34, w * 0.12); g.beginPath(); g.moveTo(w * 0.02, -w * 0.2); g.lineTo(w * 0.32, 0); g.lineTo(w * 0.02, w * 0.2); g.fill(); g.restore(); };
const okTuruncu = (yon) => (g, w, h) => { dolgu(g, '#e08a2b', 0, 0, w, h); g.save(); g.translate(w / 2, h / 2); g.scale(yon, 1); g.fillStyle = '#1d1f22'; for (const k of [-0.34, 0.02]) { g.beginPath(); g.moveTo(w * k, -h * 0.42); g.lineTo(w * (k + 0.16), -h * 0.42); g.lineTo(w * (k + 0.38), 0); g.lineTo(w * (k + 0.16), h * 0.42); g.lineTo(w * k, h * 0.42); g.lineTo(w * (k + 0.22), 0); g.fill(); } g.restore(); };
const bosPano = (zemin, cizgi, n) => (g, w, h) => { dolgu(g, zemin, 0, 0, w, h); for (let i = 0; i < n; i++) dolgu(g, cizgi, w * 0.12, (h * (i + 0.72)) / (n + 0.6), w * (0.5 + 0.22 * rast(i, 3)), (h / n) * 0.26); }; // videoda okunmayan yazılar: yalnız satır izi
const levhalar = (L) => { const y = L.y; return [
  { F: L.ad, s: [0.02, 7.18], y: [y(2.62), y(5.48)], o: 0.02, px: [1024, 409], ciz: adPano },
  { F: L.on, s: [0.95, 2.75], y: [y(KA + 0.03), y(KU - 0.12)], o: 0.03, px: [224, 108], ciz: mavi('ZİYARETÇİ', 58) }, { F: L.on, s: [5.05, 6.6], y: [y(KA + 0.03), y(KU - 0.12)], o: 0.03, px: [192, 108], ciz: mavi('HGS', 72) },
  { F: L.dikkat[0], s: [0, 0.98], y: [L.dikkat[1] + 1.05, L.dikkat[1] + 1.87], o: 0.02, px: [192, 160], ciz: dikkat }, { F: L.hgs[0], s: [0, 0.75], y: [L.hgs[1] + 1.65, L.hgs[1] + 2.55], o: 0, px: [96, 116], ciz: mavi('HGS', 44) },
  { F: L.pano[0], s: [0, 1.6], y: [L.pano[1] + 0.9, L.pano[1] + 2.9], o: 0.02, px: [160, 200], ciz: bosPano('#6d1f2c', '#d9cfc6', 7) }, ...L.kucuk.map(([F, h], i) => ({ F, s: [0, F.L], y: [h + 0.85 - i * 0.1, h + 1.5 - i * 0.25], o: 0, px: [64, 72], ciz: i ? bosPano('#eceae4', '#8d9094', 3) : bosPano('#c4212e', '#f2efe9', 3) })),
  ...L.ok.flatMap(([F, h, u]) => [{ F, s: [0, 0.64], y: [h + 1.75, h + 2.39], o: 0, px: [96, 96], ciz: okLevha(u) }, { F, s: [0, 0.64], y: [h + 1, h + 1.64], o: 0, px: [96, 96], ciz: okTuruncu(u) }]),
]; };
export const unikapiKur = (zemin, { mobil = false } = {}) => { LEV = {}; yolBagla(zemin); const O = K(0, 5), C = K(0, -75), R = bolumKur('merkez_unikapi', mobil ? [['kapi', O, (B) => { on(B); cadde(B); kapi(B); }]] : [['kapi', O, (B) => { on(B); kapi(B); }], ['cadde', C, cadde]], zemin, mobil); return levhaKur(R, 'merkez_unikapi', O, zemin, levhalar(LEV), { mobil, boy: 768 }); };
export const UNIKAPI_OLCU = { TABAN, YURU: [[K(12.4, -30), K(13.3, -8), K(13.4, 14), K(13.2, 22)], [K(-12.4, -100), K(-12.6, -20), K(-13.4, -6), K(-13.4, 9)]], CADDE: [CIKIS, GIRIS] };
