// Eleşkirt'in büyük kubbeli camisi ve çevresindeki park (kodla çizim); ortak araçlar ornek/eleskirt-ortak.js.
//   CAMI_YER | camiVeri(sehir): dunyaKur'dan önce, kaba kutuları kaldırır | camiBos(x, z) | camiKur(zemin, { mobil }) → { grup, geceAyarla, sayi }
// Uydudan ölçülen: yer (−24,7; 79,7), 7,5° dönüklük, dış ölçü 28,2 m, kemer tepesi 21 m, iki minarenin yeri ve boyu (44 m + alem), girişteki küçük tonozun yeri.
// Videodan (2026 yazı ve kış gecesi): dört kemerli küre kabuk, kemer içinde ışınsal kaburgalar, pencere kuşağı, iç göbek, minarelerin dört ayaklı gövdesi ve sivri tacı, parkın yolları ve çimleri, gece turuncu/yeşil ışık.
// TAHMİN: batı yüzü (videoda görünmüyor, doğu yüzü gibi çizildi), tonozun altı, küçük ağaçların tek tek yeri, park duvarının boyu.
import { bolumKur, icinde, orta, cift, bir, uz, ara, sirala, TURUNCU, YESIL, SICAK } from './eleskirt-ortak.js';

const O = [-24.7, 79.7], ACI = (7.5 * Math.PI) / 180, C = Math.cos(ACI), S = Math.sin(ACI);
const KUZEY = [S, -C], DOGU = [C, S], ters = ([a, b]) => [-a, -b], W = (d, k) => [O[0] + DOGU[0] * d + KUZEY[0] * k, O[1] + DOGU[1] * d + KUZEY[1] * k]; // d doğuya, k kuzeye (caminin ekseninde)
const A = 13, KY = 7.3, DIS = 14.1; // kabuğun yarı eni, kemer merkezinin yüksekliği, kemer yüzünün merkeze uzaklığı
const MIN = [[-3.5, 64.5], [-37, 60.5]], TONOZ = [-3.8, 53.6];
// park: döşeme (dışbükey dörtgenler), çimler [x0, z0, x1, z1] ya da dörtgen
const TAS = [[[-44, 47.6], [-0.6, 42.2], [5.6, 78], [-44.6, 78]], [[-44.6, 78], [5.6, 78], [11, 103], [-46.6, 100]]];
const YOL = [[[-60.6, 51.4], [-58, 51.1], [-58, 111], [-60.6, 111]], [[-58, 71.8], [-44.6, 71.8], [-44.6, 76.8], [-58, 76.8]], [[-58, 98], [-46.4, 98], [-46.4, 101], [-58, 101]], [[-58, 48.9], [-44, 47.6], [-44, 51.6], [-58, 52.6]], [[-58, 109], [13, 111], [13.4, 113.6], [-58, 111.8]], ...[-46, -34, -22, -10, 2].map((x) => [[x - 1.1, 100], [x + 1.1, 100.4], [x + 1.1, 121], [x - 1.1, 121]])];
const CIM = [[[-57.8, 53], [-48.4, 52.2], [-47.8, 71.4], [-57.8, 71.4]], [[-57.8, 77.2], [-47.6, 77.2], [-48.4, 97.6], [-57.8, 97.6]], [[-62, 53], [-60.8, 53], [-60.8, 104], [-62.4, 100.4]], [[-74.5, 58], [-62, 53], [-62, 78], [-75.6, 76]], [[-75.6, 76], [-62, 78], [-62.4, 100.4], [-64.6, 98.4]], [[-57.8, 101.4], [-47.4, 101.4], [-47.4, 108.8], [-57.8, 108.6]], [[-57.8, 112.2], [-47.4, 112.4], [-47.4, 121], [-55.4, 121]],
  ...[-44.6, -32.6, -20.6, -8.6].flatMap((x, i) => [[[x, 101 + i * 0.6], [x + 9.4, 101.6 + i * 0.6], [x + 9.4, 109.6 + i * 0.2], [x, 109.4 + i * 0.2]], [[x, 112.6 + i * 0.2], [x + 9.4, 112.8 + i * 0.2], [x + 9.4, 121], [x, 121]]]), [[3.4, 103.6], [11, 104], [12.6, 110.4], [3.4, 110.4]], [[3.4, 114], [13.4, 114], [14.6, 119.6], [3.4, 119.6]]];
const SINIR = [[-76.4, 57], [-61.5, 50.4], [-44, 47.2], [-0.4, 41.8], [5.8, 78], [11.4, 103], [15.4, 120.4], [2, 121.6], [-55.8, 121.6], [-64.8, 100], [-77, 76]], KUTU = [-78, 41, 16, 122.5];
export const CAMI_YER = [{ x: O[0], z: O[1], r: 62 }];
const KUZEY_PARK = [[-33, 21.5], [-5.4, 21.5], [-3.4, 34.4], [-32.4, 38]]; // eski evin yerine yapılan küçük park (2026 videosu); aradaki sokak duruyor
export const camiBos = (x, z) => x > KUTU[0] && x < KUTU[2] && z > 21 && z < KUTU[3] && (icinde(x, z, SINIR) || icinde(x, z, KUZEY_PARK));

export function camiVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!Array.isArray(sehir?.binalar) || sehir.eleskirtCami) return 0; const M = sehir.binalar.map((b) => (b.p ? orta(cift(b.p)) : null)); if (M.filter((q) => q && Math.abs(q[0] - 60) < 260 && Math.abs(q[1] - 130) < 190).length < 40) return 0;
  const once = sehir.binalar.length; sehir.binalar = sehir.binalar.filter((b, i) => b.ozel || !M[i] || !camiBos(...M[i]));
  const T = (d, k, h) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => { const w = W(d + a * h, k + b * h); return w.map(bir); }); sehir.binalar.push({ id: 'ozel-eleskirt-cami', p: T(0, 0, DIS), kat: 0, tarihi: 0, osm: 0, ozel: true });
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !camiBos(x, z)); if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => !cift(w.p ?? w).some((q, i, L) => camiBos(...q) || (i && camiBos(...ara(L[i - 1], q, 0.5)))));
  (sehir.agacOlculu ??= []).push(SINIR.flat().map(bir), KUZEY_PARK.flat().map(bir)); sehir.eleskirtCami = true; return once + 1 - sehir.binalar.length;
}

const BEYAZ = '#eceae4', GOLGE = '#d9d8d2', CAM = '#27393b', AHSAP = '#8a5a34', KABUK = '#aeb9c2';
const parla = (b) => [TURUNCU, b], yk = (y) => 0.95 - 0.5 * Math.min(1, y / 21); // aşağıdan aydınlatma: tepeye doğru söner

// kemerli yüzün at nalı yolu: yarıçap r, merkez yüksekliği c; [s, y, normal s, normal y]
const nal = (r, c, n, y0 = 0) => [[r, y0, 1, 0], ...sirala(n + 1, (i) => { const t = (i / n) * Math.PI; return [r * Math.cos(t), c + r * Math.sin(t), Math.cos(t), Math.sin(t)]; }), [-r, y0, -1, 0]];
// n yönüne bakan yüz: F(s sağa, y yukarı, o merkezden dışarı)
function yuzKur(B, G, [mx, mz], n, y0, oran = 1, guc = 1) {
  const sag = [n[1], -n[0]], F = (s, y, o) => [mx + sag[0] * s + n[0] * o, y0 + y, mz + sag[1] * s + n[1] * o], N = [n[0], 0, n[1]], yon = (ns, ny) => [sag[0] * ns, ny, sag[1] * ns], isik = (y, k = 1) => parla(yk(y / oran) * k * guc);
  const bant = (r0, r1, o0, o1, c, m, renk, { k = 1, yalt = 0, gece } = {}) => { const P = nal(r0, c, m, yalt), Q = nal(r1, c, m, yalt); for (let i = 1; i < P.length; i++) { const L = [P[i - 1], P[i], Q[i], Q[i - 1]]; G.cok(L.map(([s, y], j) => F(s, y, j < 2 ? o0 : o1)), renk, N, { gece: gece ?? L.map(([, y]) => isik(y, k)) }); } };
  const kasa = (r, o0, o1, c, m, renk, ic, { k = 1, yalt = 0 } = {}) => { const P = nal(r, c, m, yalt), e = ic ? -1 : 1; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], na = yon(a[2] * e, a[3] * e), nb = yon(b[2] * e, b[3] * e), dik = i === 1 || i === P.length - 1; G.cok([F(a[0], a[1], o0), F(b[0], b[1], o0), F(b[0], b[1], o1), F(a[0], a[1], o1)], renk, na.map((v, j) => v + nb[j]), { nk: dik ? null : [na, nb, nb, na], gece: [isik(a[1], k), isik(b[1], k), isik(b[1], k), isik(a[1], k)] }); } };
  const dolu = (r, o, c, m, renk, { gece, yalt = 0, k = 1 } = {}) => { const P = nal(r, c, m, yalt); G.cok(P.map(([s, y]) => F(s, y, o)), renk, N, { gece: gece ?? P.map(([, y]) => isik(y, k)) }); };
  return { F, N, sag, bant, kasa, dolu, isik };
}

function kabukCiz(B, [mx, mz], y0, a, c, n, renk) { // kare üstünde küre: köşe noktaları c yüksekliğinde, kenarlar yarım daire
  const R2 = 2 * a * a, q = (i, j) => { const u = a * Math.sin((i / n - 0.5) * Math.PI), v = a * Math.sin((j / n - 0.5) * Math.PI), y = Math.sqrt(Math.max(0, R2 - u * u - v * v)), k = [u, y, v]; return { p: [mx + DOGU[0] * u + KUZEY[0] * v, y0 + c + y, mz + DOGU[1] * u + KUZEY[1] * v], n: [(DOGU[0] * k[0] + KUZEY[0] * k[2]) / (a * Math.SQRT2), k[1] / (a * Math.SQRT2), (DOGU[1] * k[0] + KUZEY[1] * k[2]) / (a * Math.SQRT2)] }; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const L = [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)]; B.M.cok(L.map((v) => v.p), renk, [0, 1, 2].map((e) => L[0].n[e] + L[2].n[e]), { nk: L.map((v) => v.n) }); }
}

function camiCiz(B) {
  const { mobil } = B, y0 = Math.max(...sirala(8, (i) => B.Y(...W(DIS * Math.cos((i * Math.PI) / 4), DIS * Math.sin((i * Math.PI) / 4))))) + 0.32, m = mobil ? 10 : 20, G = B.A;
  kabukCiz(B, O, y0, A, KY, mobil ? 14 : 28, KABUK); { const t = [O[0], y0 + KY + A * Math.SQRT2, O[1]], y = (h) => [t[0], t[1] + h, t[2]]; B.boru(y(-0.2), y(0.35), 1.1, '#c9d0d5', { r2: 0.5, G: B.M }); B.boru(y(0.3), y(2.6), 0.13, '#d9c27a', { G: B.M, m: 4 }); }
  for (const [n, tur] of [[KUZEY, 'kapi'], [ters(KUZEY), 'cam'], [DOGU, 'sagir'], [ters(DOGU), 'sagir']]) {
    const { F, N, sag, bant, kasa, dolu, isik } = yuzKur(B, G, O, n, y0), Z = -1.2; // Z: ayaklar araziye iner
    // dış kemer: kabuktan taşan kalın beyaz çerçeve
    kasa(A + 0.7, A - 0.7, DIS, KY, m, BEYAZ, false, { yalt: Z, k: 0.6 }); bant(A + 0.7, 12.4, DIS, DIS, KY, m, BEYAZ, { yalt: Z }); kasa(12.4, DIS, 13.2, KY, m, GOLGE, true, { yalt: Z, k: 0.8 });
    // içe doğru daralan beyaz yüzey, üstünde ışınsal kaburgalar
    bant(12.4, 8.7, 13.2, 11.9, KY, m, '#e2e1db', { yalt: Z, k: 0.72 }); const KB = 12, cizik = (t, ek = 0) => { const s = Math.cos(t), k = Math.sin(t), y = KY + ek, d = 0.13, P = (r, e, o) => F(r * s - e * k, y + r * k + e * s, o), g = [isik(y + 8.7 * k), isik(y + 12.4 * k), isik(y + 12.4 * k), isik(y + 8.7 * k)]; G.cok([P(8.7, -d, 12.7), P(12.4, -d, 13.8), P(12.4, d, 13.8), P(8.7, d, 12.7)], BEYAZ, N, { gece: g }); for (const e of [-1, 1]) G.cok([P(8.7, e * d, 11.8), P(12.4, e * d, 13.1), P(12.4, e * d, 13.8), P(8.7, e * d, 12.7)], GOLGE, [-sag[0] * k * e, s * e, -sag[1] * k * e], { gece: g.map(([a, b]) => [a, b * 0.45]) }); };
    for (let i = 0; i <= KB; i++) cizik((i / KB) * Math.PI); for (const t of [0, Math.PI]) cizik(t, -3.4);
    if (!mobil) for (let i = 1; i < 5; i++) { const r = 8.7 + i * 0.74, o = 11.9 + i * 0.26; bant(r + 0.07, r - 0.07, o + 0.12, o + 0.12, KY, m, '#c4c4bf', { k: 0.4, yalt: KY - 0.01 }); } // yatay panjur çizgileri
    // pencere kuşağı: 12 bölmeli koyu cam, iki yanda yere inen uzun pencere
    bant(8.7, 6.6, 11.9, 11.9, KY, m, CAM, { yalt: 1.3, gece: [SICAK, 0.12] }); bant(8.7, 6.6, 11.95, 11.95, 0.2, 1, BEYAZ, { yalt: Z });
    for (let i = 0; i <= KB; i++) { const t = (i / KB) * Math.PI, s = Math.cos(t), k = Math.sin(t), d = 0.24, P = (r, e, o) => F(r * s - e * k, KY + r * k + e * s, o); G.cok([P(6.6, -d, 12.05), P(8.7, -d, 12.05), P(8.7, d, 12.05), P(6.6, d, 12.05)], BEYAZ, N, { gece: isik(KY + 7.6 * k) }); }
    for (const s of [-1, 1]) for (const [x, y, w, h] of [[7.65, 0.6, 1.05, 0.72], [7.65, 3.6, 1.05, 0.09]]) G.cok([[-w, -h], [w, -h], [w, h], [-w, h]].map(([p, q]) => F(s * x + p, y + q, 12.06)), BEYAZ, N, { gece: isik(y) });
    // iç göbek: düz beyaz kuşak ve ortadaki kapı/mihrap yüzü
    kasa(6.6, 11.9, 12.45, KY, m, BEYAZ, false, { yalt: Z }); bant(6.6, 4.3, 12.45, 12.45, KY, m, BEYAZ, { yalt: Z }); kasa(4.3, 12.45, 12.1, KY, m, GOLGE, true, { yalt: Z, k: 0.7 });
    if (tur === 'sagir') { // doğu yüzü: iç içe düz kademeler, ortada dar ahşap kapı
      bant(4.3, 3.2, 12.1, 12.1, KY, m, BEYAZ, { yalt: Z }); kasa(3.2, 12.1, 11.85, KY, m, GOLGE, true, { yalt: Z, k: 0.7 }); dolu(3.2, 11.85, KY, m, BEYAZ, { yalt: Z, k: 1.1 });
      bant(1.25, 0.9, 12, 12, 4.4, mobil ? 5 : 8, BEYAZ, { yalt: 0 }); dolu(0.9, 11.93, 4.4, mobil ? 5 : 8, '#b0803c', { yalt: 0, gece: [SICAK, 0.3] }); G.cok(sirala(12, (i) => F(0.42 * Math.cos((i * Math.PI) / 6), 4.5 + 0.42 * Math.sin((i * Math.PI) / 6), 11.96)), '#e9e4d6', N, {});
      for (const e of [-1, 1]) G.cok([[-0.42, 1.2], [0.42, 1.2], [0.42, 4.6], [-0.42, 4.6]].map(([p, q]) => F(e * 2.1 + p, q, 11.9)), CAM, N, { gece: [SICAK, 0.1] });
    } else {
      dolu(4.3, 12.1, KY, m, BEYAZ, { yalt: Z }); const IY = KY - 0.6; bant(3.9, 2.95, 12.14, 12.14, IY, m, CAM, { yalt: 1.2, gece: [SICAK, 0.16] }); bant(2.5, 1.65, 12.14, 12.14, IY - 0.5, m, CAM, { yalt: 1.2, gece: [SICAK, 0.16] });
      for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI, s = Math.cos(t), k = Math.sin(t), P = (r, e) => F(r * s - e * k, IY + r * k + e * s, 12.17); G.cok([P(2.6, -0.1), P(3.95, -0.1), P(3.95, 0.1), P(2.6, 0.1)], BEYAZ, N, { gece: isik(IY + 3 * k) }); }
      kasa(1.35, 12.1, 12.4, 5, mobil ? 6 : 10, BEYAZ, false, { yalt: Z }); bant(1.35, 1.05, 12.4, 12.4, 5, mobil ? 6 : 10, BEYAZ, { yalt: Z });
      if (tur === 'kapi') { dolu(1.05, 12.3, 5, mobil ? 6 : 10, AHSAP, { yalt: 0.9, gece: [SICAK, 0.35] }); if (!mobil) for (const [x, w] of [[0, 0.03], [-0.52, 0.02], [0.52, 0.02]]) G.cok([[-w, 0.95], [w, 0.95], [w, 4.9], [-w, 4.9]].map(([p, q]) => F(x + p, q, 12.32)), '#4c2f1a', N); }
      else { dolu(1.05, 12.3, 5, mobil ? 6 : 10, '#c9b79c', { yalt: 0, k: 0.8 }); G.cok(sirala(10, (i) => F(0.45 * Math.cos((i * Math.PI) / 5), 5.2 + 0.45 * Math.sin((i * Math.PI) / 5), 12.33)), CAM, N, {}); }
    }
    if (tur === 'kapi') { // yarım daire basamaklar ve iki yanda beyaz çiçeklik
      const kot = 0.9, ad = 5, r = (i) => 6.4 - i * 0.42, k = mobil ? 8 : 16, yay = (R, y) => sirala(k + 1, (j) => { const t = (j / k) * Math.PI; return F(R * Math.cos(t), y, 12.3 + R * Math.sin(t) * 0.8); });
      for (let i = 0; i < ad; i++) { const y = (kot * (i + 1)) / ad, L = yay(r(i), y); G.cok(L, i & 1 ? '#8f918f' : '#a2a4a1', [0, 1, 0], { gece: [TURUNCU, 0.4] }); const Q = yay(r(i), i ? (kot * i) / ad : -1); for (let j = 0; j < k; j++) { const t = ((j + 0.5) / k) * Math.PI; G.cok([Q[j], Q[j + 1], L[j + 1], L[j]], '#7f8180', [sag[0] * Math.cos(t) + n[0] * Math.sin(t), 0, sag[1] * Math.cos(t) + n[1] * Math.sin(t)], { gece: [TURUNCU, 0.3] }); } }
      const f = (x, z) => { const s = (x - O[0]) * sag[0] + (z - O[1]) * sag[1], o = (x - O[0]) * n[0] + (z - O[1]) * n[1] - 12.3; if (o < -0.4) return null; const R = Math.hypot(s, o / 0.8); return R > 6.4 ? null : y0 + kot * Math.min(1, (6.8 - R) / 2.1); }; f.yer = [F(0, 0, 13), F(-5, 0, 13), F(5, 0, 13), F(0, 0, 16.5)].map((q) => [q[0], q[2]]); B.yuru.push(f);
      for (const e of [-1, 1]) { const q = F(e * 9.2, 0, 15.6), U = [sag[0] * 0.95 - n[0] * 0.3 * e, sag[1] * 0.95 - n[1] * 0.3 * e]; B.kutu(q[0], q[2], 2.6, 0.7, y0 - 0.8, y0 + 0.85, BEYAZ, { U, ustRenk: '#4d5a3a', gece: [TURUNCU, 0.3] }); const w = (t) => [q[0] + U[0] * t, q[2] + U[1] * t]; B.engel.push([...w(-2.2), ...w(2.2), 0.75]); }
    } else for (const e of [-1, 1]) { const q = F(e * 3.4, 0, 14.6); if (!mobil) B.kutu(q[0], q[2], 1.1, 0.35, y0 - 0.6, y0 + 0.45, '#4a4c4c', { U: sag }); } // koyu sıra taşlar
    { const a = F(-DIS, 0, DIS - 0.7), b = F(DIS, 0, DIS - 0.7); B.engel.push([a[0], a[2], b[0], b[2], 0.8]); }
  }
  B.A.cok([[-DIS, -DIS], [DIS, -DIS], [DIS, DIS], [-DIS, DIS]].map(([d, k]) => { const w = W(d, k); return [w[0], y0 + 0.02, w[1]]; }), '#b9b7b0', [0, 1, 0]);
}

function minareCiz(B, [x, z], y0) {
  const { mobil } = B, G = B.A, U = DOGU, m = 8, nk = (y) => [x, y0 + y, z], par = (h) => parla(0.95 - 0.6 * Math.min(1, h / 36));
  B.boru(nk(-1), nk(7.6), 2.75, BEYAZ, { m, r2: 2.05, duz: true, gece: [par(0), par(8)] }); B.boru(nk(7.6), nk(8.2), 2.3, BEYAZ, { m, r2: 2.3, duz: true, uc: true, gece: par(8) });
  const yer = (a, b, h) => [x + U[0] * a - U[1] * b, y0 + h, z + U[1] * a + U[0] * b], ALT = 8, UST = 32.5; // dört köşe ayağı, aralarında koyu ızgara
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const K = [[0.62, 0.62], [1.7, 0.62], [1.7, 1.2], [1.2, 1.7], [0.62, 1.7]].map(([p, q]) => [p * a, q * b]), k = 0.8; K.forEach((p, i) => { const q = K[(i + 1) % 5], o = [p[0] + q[0] - 2.2 * a, p[1] + q[1] - 2.2 * b]; G.cok([yer(...p, ALT), yer(...q, ALT), yer(q[0] * k, q[1] * k, UST), yer(p[0] * k, p[1] * k, UST)], BEYAZ, [U[0] * o[0] - U[1] * o[1], 0, U[1] * o[0] + U[0] * o[1]], { gece: [par(ALT), par(ALT), par(UST), par(UST)] }); }); }
  { const h = 1.25, k = 0.8, K = [[-h, -h], [h, -h], [h, h], [-h, h]]; K.forEach((p, i) => { const q = K[(i + 1) % 4], o = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; G.cok([yer(...p, ALT), yer(...q, ALT), yer(q[0] * k, q[1] * k, UST), yer(p[0] * k, p[1] * k, UST)], '#33443d', [U[0] * o[0] - U[1] * o[1], 0, U[1] * o[0] + U[0] * o[1]], { gece: [YESIL, 0.05] }); }); }
  if (!mobil) for (let i = 1; i < 16; i++) { const y = ALT + (i * (UST - ALT)) / 16, h = 1.29 * (1 - 0.2 * (i / 16)); for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const p = [-0.6, 0.6].map((t) => (a ? [a * h, t] : [t, b * h])); G.cok([yer(...p[0], y - 0.09), yer(...p[1], y - 0.09), yer(...p[1], y + 0.09), yer(...p[0], y + 0.09)], '#5d6f66', [U[0] * a - U[1] * b, 0, U[1] * a + U[0] * b]); } }
  B.boru(nk(UST - 0.3), nk(35.4), 1.95, BEYAZ, { m, r2: 2.65, duz: true, gece: [par(UST), par(36)] }); B.boru(nk(35.4), nk(36.4), 2.65, BEYAZ, { m, r2: 2.65, duz: true, uc: true, gece: [YESIL, 0.8] });
  for (const [t, h0, h1] of [[0.4, 43.8, 41.6], [1.97, 41, 43], [3.54, 42.6, 40.6], [5.11, 40.2, 42.2]]) { const n = mobil ? 1 : 2, g = 1.15, q = (i, y, r) => { const a = t + (g * i) / n; return [x + r * Math.cos(a), y0 + y, z + r * Math.sin(a)]; }; for (let i = 0; i < n; i++) { const a = t + (g * (i + 0.5)) / n, d = [Math.cos(a), 0, Math.sin(a)], y = (k) => h0 + ((h1 - h0) * k) / n, L = [q(i, 36.3, 1.55), q(i + 1, 36.3, 1.55), q(i + 1, y(i + 1), 1.1), q(i, y(i), 1.1)], o = { gece: [YESIL, 1] }; G.cok(L, '#eef1ee', d, o); G.cok(L, '#dfe4e0', d.map((v) => -v), o); } }
  B.boru(nk(36), nk(51.5), 0.16, '#d8dad6', { m: 4, r2: 0.05, G: B.M }); B.engel.push([x, z, x + 0.01, z, 2.7]);
}
function tonozCiz(B) { // parkın girişindeki küçük dört kemerli tonoz
  const { mobil } = B, y0 = B.Y(...TONOZ) + 0.3, a = 2.75, c = 2.2, m = mobil ? 6 : 10, G = B.A; kabukCiz(B, TONOZ, y0, a, c, mobil ? 5 : 10, '#dfe2e3');
  for (const n of [KUZEY, ters(KUZEY), DOGU, ters(DOGU)]) { const { bant, kasa, F } = yuzKur(B, G, TONOZ, n, y0, 0.3, 0.3); kasa(a + 0.25, a - 0.3, a + 0.35, c, m, BEYAZ, false, { yalt: -0.6, k: 0.6 }); bant(a + 0.25, a - 0.45, a + 0.35, a + 0.35, c, m, BEYAZ, { yalt: -0.6 }); kasa(a - 0.45, a + 0.35, a - 0.5, c, m, GOLGE, true, { yalt: -0.6 }); const p = F(a, 0, a); B.engel.push([p[0], p[2], p[0] + 0.01, p[2], 0.45]); }
  B.kutu(...TONOZ, 1.5, 0.35, y0 - 0.3, y0 + 2.1, '#2a2826', { U: DOGU }); B.kutu(...TONOZ, 1.7, 0.75, y0 - 0.3, y0 + 0.45, '#4a4744', { U: DOGU }); B.engel.push([TONOZ[0] - 1.1, TONOZ[1], TONOZ[0] + 1.1, TONOZ[1], 0.6]);
  for (let i = 0, n = mobil ? 4 : 8; i < n; i++) for (let j = 0; j < n; j++) { const q = (p, r) => { const u = a * Math.sin((p / n - 0.5) * Math.PI), v = a * Math.sin((r / n - 0.5) * Math.PI); return [TONOZ[0] + DOGU[0] * u + KUZEY[0] * v, y0 + c - 0.12 + Math.sqrt(Math.max(0, 2 * a * a - u * u - v * v)), TONOZ[1] + DOGU[1] * u + KUZEY[1] * v]; }; G.cok([q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], '#d4d2ca', [0, -1, 0], { gece: [SICAK, 0.5] }); }
}

function parkCiz(B) {
  const { mobil, Y } = B, KT = 0.3, cimler = CIM.filter((p) => p.every((q) => icinde(...ara(q, orta(p), 0.12), SINIR))); for (const p of TAS) B.yama(p, KT, '#b7b6b0'); for (const p of YOL) B.yama(p, KT + 0.01, '#c6c3ba'); for (const p of cimler) B.yama(p, KT + 0.04, '#4e7a35');
  for (const [x, z] of [[-60.6, 64.5], [-60.6, 74.3], [-60.6, 86]]) { const n = mobil ? 5 : 9, L = sirala(n + 1, (i) => { const t = Math.PI / 2 + (i / n) * Math.PI, w = [x + 3.1 * Math.cos(t), z + 3.1 * Math.sin(t)]; return [w[0], Y(...w) + KT + 0.06, w[1]]; }); B.A.cok(L, '#cbc8bf', [0, 1, 0]); }
  // kuzeydeki küçük park: çim, ortada iki yuvarlak uçlu yol
  { const [a, b, c, d] = KUZEY_PARK; B.yama([a, b, c, d], KT - 0.02, '#4e7a35'); cimler.push([[-32, 22.4], [-23.6, 22.4], [-23.6, 36.4], [-31.6, 37]], [[-14.4, 22.4], [-6.4, 22.4], [-4.6, 33.8], [-14.4, 35]]); for (const x of [-22, -15.6]) { B.yama([[x - 1.2, 28], [x + 1.2, 28], [x + 1.2, 36 - (x + 22) * 0.12], [x - 1.2, 36.4 - (x + 22) * 0.12]], KT + 0.02, '#cbc8bf'); const n = mobil ? 6 : 10; B.A.cok(sirala(n, (i) => { const t = (i / n) * 2 * Math.PI, w = [x + (x < -20 ? -1 : 1) + 2.4 * Math.cos(t), 27.4 + 2.4 * Math.sin(t)]; return [w[0], Y(...w) + KT + 0.04, w[1]]; }), '#cbc8bf', [0, 1, 0]); } }
  { const f = (x, z) => (icinde(x, z, SINIR) ? Y(x, z) + KT : null); f.yer = []; for (let x = KUTU[0]; x <= KUTU[2]; x += 8) for (let z = 41; z <= KUTU[3] + 6; z += 8) f.yer.push([x, z]); B.yuru.push(f); }
  // sokak yanındaki alçak duvar (girişte ve köşede açık), dere ve arka kenar
  for (const [a, b] of [[[0.6, 47.6], [5.4, 77.6]], [[5.4, 77.6], [11, 102.6]], [[11, 102.6], [14.6, 118.6]]]) { B.duvar(a, b, 0.95, 0.3, '#5c5e5f', { ust: '#8b8d8c' }); if (!mobil) for (let i = 0, n = Math.round(uz(a, b) / 0.45); i <= n; i++) { const w = ara(a, b, i / n), y = Y(...w) + 0.95; B.boru([w[0], y, w[1]], [w[0], y + (i % 7 ? 0.75 : 0.95), w[1]], i % 7 ? 0.025 : 0.06, '#8f9496', { m: 3 }); } } B.duvar([-55.4, 121.3], [2, 121.3], 1.1, 0.25, '#cfc8b8', { ust: '#b5ae9f' }); for (const [a, b] of [[[-76.2, 76], [-64.4, 99.8]], [[-64.4, 99.8], [-55.6, 121.2]], [[-75.4, 58], [-76.2, 76]]]) B.duvar(a, b, 0.7, 0.3, '#a5a197', { ust: '#bab6ab' });
  if (!mobil) for (const [a, b] of [[[0.6, 47.6], [5.4, 77.6]], [[5.4, 77.6], [11, 102.6]]]) for (let i = 0, n = Math.round(uz(a, b) / 1.6); i < n; i++) { const w = ara(a, b, (i + 0.5) / n), y = Y(...w) + 0.96; B.kutu(...w, 0.06, 0.06, y, y + 0.1, '#e8e4d8', { gece: [SICAK, 1] }); } // duvar üstündeki küçük ışıklar
  // mazılar: çimlerin içinde sıra sıra küçük sivri ağaçlar
  for (const p of cimler) { const u = uz(p[0], p[1]), v = uz(p[1], p[2]); if (Math.min(u, v) < 5) continue; const a = Math.max(1, Math.round(u / 5)), b = Math.max(1, Math.round(v / 5)); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const s = Math.sin(i * 12.9 + j * 78.2 + p[0][0]) * 43758.5, r = s - Math.floor(s); if (mobil && (i + j) & 1) continue; const w = ara(ara(p[0], p[1], (i + 0.5) / a), ara(p[3], p[2], (i + 0.5) / a), (j + 0.35 + 0.3 * r) / b), y = Y(...w), h = 1.3 + r * 0.9; B.boru([w[0], y + KT, w[1]], [w[0], y + KT + h, w[1]], 0.34 + 0.12 * r, r > 0.5 ? '#2f4f2b' : '#38582f', { m: mobil ? 4 : 6, r2: 0 }); } }
  for (const [x, z] of [[-45.8, 74.3], [-3, 101], [-46, 104.6], [-10, 111.2], [-57.3, 92], [-34, 48.2]]) { const y = Y(x, z); B.boru([x, y - 0.3, z], [x, y + 5.6, z], 0.09, '#4a4e50', { r2: 0.06 }); B.kutu(x, z, 0.24, 0.24, y + 5.5, y + 5.85, '#f1ead8', { gece: [SICAK, 1], alt: true }); B.engel.push([x, z, x + 0.01, z, 0.14]); B.lamba.push([x, y + 5.6, z]); }
  for (const [x, z, a] of [[-49, 74.3, 0], [-54, 74.3, 0], [-2, 94, 1.36], [-4.4, 82, 1.36]]) { const U = [Math.cos(a), Math.sin(a)], y = Y(x, z); B.kutu(x, z, 0.9, 0.22, y + 0.38, y + 0.46, '#8a6844', { U, alt: true }); for (const s of [-0.65, 0.65]) B.kutu(x + U[0] * s, z + U[1] * s, 0.06, 0.2, y, y + 0.38, '#5b5d5d', { U, ust: false }); B.engel.push([x - U[0] * 0.8, z - U[1] * 0.8, x + U[0] * 0.8, z + U[1] * 0.8, 0.25]); }
}

export function camiKur(zemin, { mobil = false } = {}) {
  return bolumKur('eleskirt_cami', [['yapi', O, (B) => { camiCiz(B); for (const m of MIN) minareCiz(B, m, B.Y(...m) + 0.3); tonozCiz(B); }], ['park', [-30, 85], parkCiz]], zemin, mobil);
}
export const CAMI_OLCU = { O, W, DIS, MIN, TONOZ, SINIR, YURU: [[[-3, 47], [-21, 60]], [[2, 98], [-45, 98.6]], [[-59.3, 55], [-59.3, 108]]] }; // deneme betiği için
