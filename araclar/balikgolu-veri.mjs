// Balık Gölü'nün kıyı çizgisi: OSM ilişkisi 2861302 → ornek/veri/taslicay/balikgolu.json. node araclar/balikgolu-veri.mjs
// Girdi: ciktilar/onbellek/taslicay/gol.json (© OpenStreetMap katkıcıları, ODbL). Ekran çıktısı: köşe sayısı, sapma, yola uzaklık, varış noktaları.
// DÜZELT: OSM çizgisinin uyduya uymadığı dört yer uydudan gözle okundu (±5 m): Adakent koyu, kuzeydoğudaki ada (OSM yarımada diyor, uyduda
//   ~25 m'lik suyla ayrık), küçük ada, güneydoğudaki çıkış kolu (regülatöre kadar). Başka yerde çizgi OSM'deki gibidir.
// Sonra: node araclar/balikgolu-arazi.mjs (kıyı karoları ve göl tabanı).
import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), oku = (f) => JSON.parse(fs.readFileSync(path.join(KOK, f), 'utf8'));
const SU = 2249.5; // Copernicus GLO-30'da gölün düz yüzü (araclar/balikgolu-arazi.mjs ölçer); resmî rakım 2.241 m, oyunda arazi verisiyle aynı düzlem kullanılır
const xz = (n) => [(n.lon - 43.377) * 85850, -(n.lat - 39.633) * 111028], uz = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const rel = oku('ciktilar/onbellek/taslicay/gol.json').elements.find((e) => e.type === 'relation' && e.id === 2861302);

// dış parçalar uç uca
const parca = rel.members.filter((m) => m.role === 'outer').map((m) => m.geometry.map(xz)); let dis = parca.shift();
while (parca.length) { const son = dis.at(-1), i = parca.findIndex((p) => uz(p[0], son) < 1 || uz(p.at(-1), son) < 1); if (i < 0) throw new Error('dış çizgi kopuk'); const [p] = parca.splice(i, 1); dis.push(...(uz(p[0], son) < 1 ? p : p.reverse()).slice(1)); }
if (uz(dis[0], dis.at(-1)) < 1) dis.pop();

const DUZELT = [
  { ad: 'Adakent koyu', p: [[14127, -21592], [14091, -21615], [14059, -21646], [14036, -21678], [14021, -21695], [13982, -21669], [13945, -21653], [13909, -21633], [13873, -21601], [13845, -21565], [13823, -21519], [13791, -21487], [13745, -21465], [13700, -21446], [13664, -21428], [13647, -21405], [13655, -21374], [13668, -21324], [13673, -21287], [13659, -21255], [13627, -21228], [13595, -21224], [13568, -21205], [13561, -21178], [13564, -21124], [13562, -21078], [13545, -21024], [13541, -21001], [13555, -20960], [13564, -20915], [13573, -20874], [13600, -20842], [13636, -20810], [13668, -20796], [13691, -20769], [13698, -20700]] },
  { ad: 'kuzeydoğu burnu ve koyu', p: [[16475, -19000], [16483, -18883], [16503, -18825], [16533, -18775], [16558, -18742], [16567, -18708], [16587, -18725], [16625, -18750], [16667, -18767], [16700, -18795], [16733, -18803], [16817, -18800], [16883, -18780], [16950, -18747], [16992, -18717], [17020, -18667], [17047, -18583], [17057, -18500], [17053, -18433], [17042, -18367], [17008, -18308]] },
  { ad: 'çıkış kolu', p: [[17987, -11525], [17992, -11500], [17986, -11467], [17942, -11433], [17931, -11412], [17935, -11392], [17954, -11371], [18000, -11362], [18042, -11360], [18073, -11356], [18083, -11373], [18050, -11392], [18017, -11402], [18000, -11408], [18021, -11421], [18050, -11433], [18075, -11458], [18096, -11500], [18112, -11542], [18121, -11592], [18123, -11633], [18112, -11662], [18083, -11683], [18033, -11702]] },
];
for (const D of DUZELT) { // iki uç arasındaki kısa yol yeni çizgiyle değişir
  const yakin = (q) => dis.reduce((e, p, i) => (uz(p, q) < uz(dis[e], q) ? i : e), 0), n = dis.length, a = yakin(D.p[0]), b = yakin(D.p.at(-1)), ileri = (b - a + n) % n < (a - b + n) % n, [i, j, p] = ileri ? [a, b, D.p] : [b, a, [...D.p].reverse()];
  const kalan = []; for (let k = (j + 1) % n; k !== i; k = (k + 1) % n) kalan.push(dis[k]); console.log(`${D.ad}: ${n - kalan.length} OSM köşesi yerine ${p.length}; uçların OSM'e uzaklığı ${uz(dis[a], D.p[0]).toFixed(0)}, ${uz(dis[b], D.p.at(-1)).toFixed(0)} m`); dis = [...p, ...kalan];
}
let adalar = [
  [[15817, -18825], [15837, -18837], [15855, -18833], [15855, -18792], [15850, -18758], [15853, -18717], [15837, -18702], [15817, -18713], [15817, -18742], [15827, -18767], [15820, -18792]],
  [[16500, -18663], [16550, -18687], [16587, -18670], [16597, -18617], [16633, -18558], [16680, -18497], [16667, -18453], [16625, -18425], [16567, -18428], [16525, -18458], [16492, -18517], [16483, -18583], [16487, -18633]],
];

// kıyıya yapışık toprak yol: su, yolun ekseninden en az YOLDAN metre uzakta kalır (yol 6,6 m + banket)
const YOLDAN = 8, K = oku('ornek/veri/taslicay/koyler.json'), yolP = K.yollar.map((y) => ({ y, n: y.n })).filter(({ n }) => n.some(([x, z]) => x > 12800 && x < 19900 && z > -22000 && z < -11000));
const enYol = (q) => { let e = [1e9]; for (const { n } of yolP) for (let i = 1; i < n.length; i++) { const [ax, az] = n[i - 1], ex = n[i][0] - ax, ez = n[i][1] - az, t = Math.min(1, Math.max(0, ((q[0] - ax) * ex + (q[1] - az) * ez) / (ex * ex + ez * ez || 1))), d = Math.hypot(ax + ex * t - q[0], az + ez * t - q[1]); if (d < e[0]) e = [d, ax + ex * t, az + ez * t, ex, ez]; } return e; };
const ic = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const sikla = (p, a) => p.flatMap((q, i) => { const r = p[(i + 1) % p.length], m = Math.max(1, Math.ceil(uz(q, r) / a)); return Array.from({ length: m }, (_, k) => [q[0] + ((r[0] - q[0]) * k) / m, q[1] + ((r[1] - q[1]) * k) / m]); });
dis = sikla(dis, 12); let itilen = 0, enItme = 0; const eski = dis;
dis = eski.map((q, i) => { const [d, x, z, ex, ez] = enYol(q); if (d > 40) return q; // yolun göl yanı: kıyı çizgisinin geneline göre (±60 m'nin içe bakan yönü)
  const a = eski[(i - 5 + eski.length) % eski.length], b = eski[(i + 5) % eski.length], L = uz(a, b) || 1; let nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; if (!ic(q[0] + nx * 25, q[1] + nz * 25, eski)) { nx = -nx; nz = -nz; }
  const l = Math.hypot(ex, ez) || 1; let ux = -ez / l, uz_ = ex / l; if (ux * nx + uz_ * nz < 0) { ux = -ux; uz_ = -uz_; } const yan = (q[0] - x) * ux + (q[1] - z) * uz_; if (yan >= YOLDAN) return q; itilen++; enItme = Math.max(enItme, YOLDAN - yan); return [x + ux * YOLDAN, z + uz_ * YOLDAN]; });

// sadeleştirme (Douglas–Peucker, kapalı çizgi iki yarıya bölünür)
const dp = (p, t) => { const kal = new Uint8Array(p.length); kal[0] = kal[p.length - 1] = 1; const Y = [[0, p.length - 1]]; while (Y.length) { const [a, b] = Y.pop(), ex = p[b][0] - p[a][0], ez = p[b][1] - p[a][1], L = ex * ex + ez * ez || 1; let en = 0, k = -1; for (let i = a + 1; i < b; i++) { const u = Math.min(1, Math.max(0, ((p[i][0] - p[a][0]) * ex + (p[i][1] - p[a][1]) * ez) / L)), d = Math.hypot(p[a][0] + ex * u - p[i][0], p[a][1] + ez * u - p[i][1]); if (d > en) { en = d; k = i; } } if (en > t) { kal[k] = 1; Y.push([a, k], [k, b]); } } return p.filter((_, i) => kal[i]); };
const sade = (p, t) => { const m = p.length >> 1; return [...dp(p.slice(0, m + 1), t).slice(0, -1), ...dp([...p.slice(m), p[0]], t).slice(0, -1)].map((q) => q.map(Math.round)); };
const T = 1.2, kiyi = sade(dis, T), ada = adalar; let sap = 0; for (const q of dis) { let e = 1e9; for (let i = 0, j = kiyi.length - 1; i < kiyi.length; j = i++) { const [ax, az] = kiyi[j], ex = kiyi[i][0] - ax, ez = kiyi[i][1] - az, t = Math.min(1, Math.max(0, ((q[0] - ax) * ex + (q[1] - az) * ez) / (ex * ex + ez * ez || 1))); e = Math.min(e, Math.hypot(ax + ex * t - q[0], az + ez * t - q[1])); } sap = Math.max(sap, e); }
const alan = (p) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return Math.abs(a / 2); }, cevre = (p) => p.reduce((s, q, i) => s + uz(q, p[(i + 1) % p.length]), 0);

// uyduda kıyıda koyu görünen ıslak bitki örtüsü (tür bilinmiyor): [x, z, yarıçap]
const saz = [[13178, -12856, 60], [13225, -12915, 60], [13261, -12953, 60], [13344, -13036, 55], [13441, -13056, 45], [13140, -11960, 45], [13185, -11870, 45], [13235, -11770, 45], [13290, -11690, 45], [17540, -11670, 45], [18085, -11640, 65], [18075, -11560, 60], [18055, -11490, 50], [17955, -11420, 45], [18010, -11385, 40]];
// çıkıştaki regülatör (OSM: waterway=dam, iki uç; uyduda beton kenarlar): yalnız yeri bilinir, yüksekliği tahmin
const regulator = [[18078, -11360], [18092, -11337]];
// kıyıya 60 m'den yakın yol (koyler.json'dan): çakıl bandı ve taşlar yolun üstüne gelmesin
const kiyiUz = (x, z) => { let e = 1e9; for (let a = 0, b = kiyi.length - 1; a < kiyi.length; b = a++) { const [ax, az] = kiyi[b], ex = kiyi[a][0] - ax, ez = kiyi[a][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); e = Math.min(e, Math.hypot(ax + ex * t - x, az + ez * t - z)); } return e; };
const yol = []; for (const { n } of yolP) { let p = []; const bit = () => { if (p.length > 1) yol.push(p.flat().map((v) => Math.round(v * 10) / 10)); p = []; }; for (let i = 1; i < n.length; i++) { if (kiyiUz((n[i - 1][0] + n[i][0]) / 2, (n[i - 1][1] + n[i][1]) / 2) > 60 + uz(n[i - 1], n[i]) / 2) { bit(); continue; } if (!p.length) p.push(n[i - 1]); p.push(n[i]); } bit(); }
const cikti = { kaynak: 'Kıyı: © OpenStreetMap katkıcıları (ODbL), ilişki 2861302; dört yerde uydudan gözle düzeltildi. Su düzeyi: Copernicus GLO-30.', su: SU, kiyi: kiyi.flat(), adalar: ada.map((p) => p.flat()), saz, regulator, yol, durak: [[16476.2, -11326.2], [14330, -13593.1]] }; // durak: balikgolu.js BALIK_DURAK'lar; araba dursun diye çevresi düzleştirilir (balikgolu-arazi.mjs)
const f = path.join(KOK, 'ornek/veri/taslicay/balikgolu.json'); fs.writeFileSync(f, JSON.stringify(cikti));
console.log(`kıyı ${eski.length} → ${kiyi.length} köşe, en çok sapma ${sap.toFixed(2)} m · çevre ${(cevre(kiyi) / 1000).toFixed(1)} km, alan ${(alan(kiyi) / 1e6).toFixed(2)} km² (OSM 34,80) · yoldan itilen ${itilen} köşe, en çok ${enItme.toFixed(1)} m · ${(fs.statSync(f).size / 1024).toFixed(1)} KB`);

// yolun suya en yakın ve sudan geçen yerleri
let suda = 0; const yakin = []; for (const { y, n } of yolP) for (let i = 1; i < n.length; i++) { const m = Math.max(1, Math.ceil(uz(n[i - 1], n[i]) / 10)); for (let k = 0; k < m; k++) { const x = n[i - 1][0] + ((n[i][0] - n[i - 1][0]) * k) / m, z = n[i - 1][1] + ((n[i][1] - n[i - 1][1]) * k) / m, e = kiyiUz(x, z); if (ic(x, z, kiyi)) { suda++; console.log('  yol suda:', y.tur, Math.round(x), Math.round(z)); } if (e < 60) yakin.push([e, x, z, y.yuzey]); } }
console.log(`yol: suda ${suda} nokta; suya 60 m'den yakın ${(yakin.length / 100).toFixed(1)} km, 15 m'den yakın ${(yakin.filter((q) => q[0] < 15).length / 100).toFixed(1)} km · kıyı yolu ${yol.length} parça`);
