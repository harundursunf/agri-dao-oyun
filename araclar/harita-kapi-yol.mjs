// node araclar/harita-kapi-yol.mjs [--yaz] — Doğubayazıt: harita büyütülürken (5fd800d) kasaba kutusunun içinde yolsuz kalan köy kapıları (koy-yol-basamak.mjs bulur). harita-kayip-yol.mjs'in kardeşi.
// Kaynak: büyütmeden önceki koyler.json (git b769728, OSM). Kutunun içindeki parça kasaba yolu olur, köy yolu kutu kenarının 30 m içinde başlar. Yeniden koşulursa var olanı eklemez.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const KOK = path.join(import.meta.dirname, '..'), V = path.join(KOK, 'ornek/veri'), oku = (f) => JSON.parse(fs.readFileSync(path.join(V, f), 'utf8')), r1 = (v) => Math.round(v * 10) / 10;
const S = oku('sehir.json'), K = oku('koyler.json'), M = oku('meta.json').yakin, X0 = r1(M.x0 + 30), Z0 = r1(M.z0 + 30);
const E = JSON.parse(execFileSync('git', ['show', 'b769728:ornek/veri/koyler.json'], { cwd: KOK, maxBuffer: 1 << 28, encoding: 'utf8' })).yollar, ayni = (a, x, z) => Math.hypot(a[0] - x, a[1] - z) < 0.5;
const bul = (L, ax, az, bx, bz) => { const y = L.find((q) => ayni(q.n[0], ax, az) && ayni(q.n.at(-1), bx, bz)); if (!y) throw new Error(`yol yok: ${ax},${az}`); return y; };
const eski = (...a) => bul(E, ...a).n, dilim = (n, a, b) => { const i = n.findIndex((q) => ayni(q, ...a)), j = n.findIndex((q) => ayni(q, ...b)); if (i < 0 || j < i) throw new Error(`köşe yok: ${a} ${b}`); return n.slice(i, j + 1); };
const kes = (n, e, s) => { for (let i = 1; i < n.length; i++) { const a = n[i - 1], b = n[i]; if ((a[e] - s) * (b[e] - s) > 0) continue; const t = (s - a[e]) / (b[e] - a[e]), q = [r1(a[0] + (b[0] - a[0]) * t), r1(a[1] + (b[1] - a[1]) * t)]; return [[...n.slice(0, i), q], [q, ...n.slice(i)]]; } throw new Error('çizgiyi kesmiyor'); }; // n'yi e ekseninde s çizgisinde ikiye böler
const bati = kes(eski(-10682.4, -7121.8, -7491.5, -5987.7), 0, X0), kuzey = kes(eski(-7244.5, -7342.6, -7308.4, -5928.3), 1, Z0), gb = kes(eski(-10176.7, -1014.6, -11452.2, -835.1), 0, X0);
const YENI = [
  { s: 'toprak', g: 7, n: dilim(bati[1], bati[1][0], [-8125.5, -6216.9]) }, // batıdan Büyük Ağrı'nın kuzeyine gelen ara yol: 2,3 km
  { s: 'toprak', g: 4.6, n: dilim(kuzey[1], kuzey[1][0], [-7242.8, -6859]) }, // kuzeyden 838'in ucuna
  { s: 'toprak', g: 4.6, n: eski(-10002.2, -856.4, -10082.7, -1121.7) }, { s: 'toprak', g: 4.6, n: gb[0] }, // güneybatı köşesi: 1262 ile 1263'ün ucundan batıya ve çiftliğe
  { s: 'toprak', g: 4.6, n: dilim(eski(2418.8, -5571.6, 4023.2, -5904.4), [2418.8, -5571.6], [2574.6, -5547]) }, // doğu kenarı: 1290'dan ayrılan üç yol
  { s: 'toprak', g: 4.6, n: [...dilim(eski(2842.8, -5665.3, 2438.7, -6163.8), [2576.9, -6085.5], [2438.7, -6163.8]), [2428.2, -6183.5]] }, // OSM'de boşta biten ucu, uydudaki açık toprak izle yanındaki yola bağlandı (22 m)
  { s: 'toprak', g: 4.6, n: dilim(eski(2305.5, -6097.4, 3543, -6698.7), [2305.5, -6097.4], [2573.7, -6202.4]) },
];
const boy = (n) => Math.round(n.reduce((t, q, i) => t + (i ? Math.hypot(q[0] - n[i - 1][0], q[1] - n[i - 1][1]) : 0), 0));
let ek = 0; for (const y of YENI) { const p = y.n.flat(), var_ = S.yollar.some((q) => q.p.length === p.length && Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < 0.2 && Math.hypot(q.p.at(-2) - p.at(-2), q.p.at(-1) - p.at(-1)) < 0.2); console.log(var_ ? 'var' : 'ekleniyor', y.s, boy(y.n), 'm', y.n[0].join(), '→', y.n.at(-1).join()); if (var_) continue; S.yollar.push({ s: y.s, g: y.g, k: 0, p }); ek++; }
// köy yolları: kutunun içindeki parça kesilir ya da kasaba yolunun ucuna uzatılır
let cek = 0; const degis = (a, b, n) => { const y = K.yollar.find((q) => ayni(q.n[0], ...a) && ayni(q.n.at(-1), ...b)); if (!y) return; y.n = n; cek++; console.log('köy yolu', a.join(), '→', b.join(), 'yeni uçlar', n[0].join(), n.at(-1).join()); };
degis([-10682.4, -7121.8], [-7806.1, -6092.6], bati[0]); degis([-7244.5, -7342.6], [-7268.6, -6517.1], kuzey[0]); degis([-10207, -1013.5], [-11452.2, -835.1], gb[1]);
for (const [a, b, uc] of [[[-3347.5, 2179.9], [-3225.5, 2157.3], [-3339.6, 2164.5]], [[-3111.9, 2178.7], [-2720.1, 4112.4], [-3114, 2166.6]]]) { const y = K.yollar.find((q) => ayni(q.n[0], ...a) && ayni(q.n.at(-1), ...b)); if (y) degis(a, b, [uc, ...y.n]); }
console.log(ek, 'yol eklendi,', cek, 'köy yolu değişti'); if (process.argv.includes('--yaz')) { fs.writeFileSync(path.join(V, 'sehir.json'), JSON.stringify(S)); fs.writeFileSync(path.join(V, 'koyler.json'), JSON.stringify(K)); console.log('yazıldı'); }
