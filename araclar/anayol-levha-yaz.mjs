// Şehirlerarası yolun mavi mesafe levhaları: ornek/veri/[<ilçe>/]anayol-levha.json. Mesafe uydurma değil, sekiz ilçenin yol verisi (OSM) enlem-boylamda tek ağda birleştirilip
// ilçe merkezine kadar yol boyu ölçülür (tek yönler gözetilir; yol seçilirken ara yol pahalı sayılır: levha köy yolundan kestirmeyi değil ana yolu gösterir). Levhanın yeri tahmin: kasabadan çıkışta, sonra ~9 km'de bir, gidiş yönünün sağında.
//   node araclar/anayol-levha-yaz.mjs          yalnız yazdırır (merkezler arası tablo + levha sayısı)
//   node araclar/anayol-levha-yaz.mjs yaz      dosyaları yazar
import fs from 'node:fs';
import path from 'node:path';
import { ILCELER } from '../ornek/ilce.js';
const KOK = path.join(import.meta.dirname, '..', 'ornek'), yaz = process.argv[2] === 'yaz', oku = (f) => JSON.parse(fs.readFileSync(path.join(KOK, f), 'utf8'));
const AD = { merkez: 'Ağrı' }, X = [], Z = [], K = [], kova = new Map(), H = 60, S = 3; // S: aynı sayılan düğüm (m)
const O = { lat: 39.5, lon: 43.3 }, ML = 111020, MB = 111320 * Math.cos((O.lat * Math.PI) / 180); // ortak düzlem
const dugum = (x, z) => { const a = Math.floor(x / H), c = Math.floor(z / H); for (let i = a - 1; i <= a + 1; i++) for (let j = c - 1; j <= c + 1; j++) for (const n of kova.get(i + ',' + j) ?? []) if (Math.hypot(X[n] - x, Z[n] - z) < S) return n; const n = X.length; X.push(x); Z.push(z); K.push([]); const k = a + ',' + c; (kova.get(k) ?? kova.set(k, []).get(k)).push(n); return n; };
const D = {};
for (const [id, q] of Object.entries(ILCELER)) {
  const m = oku(q.veri + 'meta.json'), koy = oku(q.veri + 'koyler.json'), sehir = oku(q.veri + 'sehir.json'), ort = (x, z) => { const lat = m.lat0 - z / m.mlat, lon = m.lon0 + x / m.mlon; return [(lon - O.lon) * MB, (O.lat - lat) * ML]; };
  const Y = m.yakin, kasabada = (x, z) => x > Y.x0 + 2 && z > Y.z0 + 2 && x < Y.x0 + (Y.nx - 1) * Y.dx - 2 && z < Y.z0 + (Y.nz - 1) * Y.dz - 2;
  const ana = koy.yollar.filter((y) => y.tur === 'ana' || y.tur === 'ara').map((y) => ({ ty: y.ty, n: y.n, c: y.tur === 'ana' ? 1 : 2.5 })), sk = sehir.yollar.filter((y) => y.p && y.s !== 'yaya').map((y) => ({ ty: y.ty, c: 1, n: Array.from({ length: y.p.length / 2 }, (_, i) => [y.p[i * 2], y.p[i * 2 + 1]]) }));
  for (const y of [...ana, ...sk]) { let u = dugum(...ort(...y.n[0])); for (let i = 1; i < y.n.length; i++) { const v = dugum(...ort(...y.n[i])); if (v === u) continue; const d = Math.hypot(X[v] - X[u], Z[v] - Z[u]); K[u].push([v, d, d * y.c]); if (!y.ty) K[v].push([u, d, d * y.c]); u = v; } }
  D[id] = { id, ad: AD[id] ?? q.ad, ort, kasabada, koy, merkez: ort(...q.merkez), veri: q.veri };
}
{ // kopuk uçlar (kasaba kutusunun kenarı): 40 m içindeki düğüme bağlanır
  const son = K.length; for (let u = 0; u < son; u++) { if (K[u].length > 1) continue; const a = Math.floor(X[u] / H), c = Math.floor(Z[u] / H); let en = -1, ed = 40; for (let i = a - 1; i <= a + 1; i++) for (let j = c - 1; j <= c + 1; j++) for (const n of kova.get(i + ',' + j) ?? []) { const d = Math.hypot(X[n] - X[u], Z[n] - Z[u]); if (n !== u && d < ed && !K[u].some(([v]) => v === n)) { ed = d; en = n; } } if (en >= 0) { K[u].push([en, ed, ed]); K[en].push([u, ed, ed]); } }
}
const enYakin = ([x, z]) => { let en = 0, d = Infinity; for (let i = 0; i < X.length; i++) if (K[i].length) { const e = Math.hypot(X[i] - x, Z[i] - z); if (e < d) { d = e; en = i; } } return en; };
const TK = K.map(() => []); K.forEach((L, u) => { for (const [v, d, c] of L) TK[v].push([u, d, c]); });
const dijkstra = (h, A) => { // A: komşuluk; h'den uzaklık (TK ile: her düğümden h'ye, tek yönlere uyarak)
  const c = new Float64Array(X.length).fill(Infinity), g = new Float64Array(X.length).fill(Infinity), Q = [[0, h]]; c[h] = g[h] = 0; // c: seçme bedeli, g: gerçek boy
  const it = (e) => { let i = Q.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (Q[p][0] <= Q[i][0]) break; [Q[p], Q[i]] = [Q[i], Q[p]]; i = p; } }, al = () => { const r = Q[0], s = Q.pop(); if (Q.length) { Q[0] = s; let i = 0; for (;;) { let m = i; for (const k of [2 * i + 1, 2 * i + 2]) if (k < Q.length && Q[k][0] < Q[m][0]) m = k; if (m === i) break; [Q[m], Q[i]] = [Q[i], Q[m]]; i = m; } } return r; };
  while (Q.length) { const [d, u] = al(); if (d > c[u]) continue; for (const [v, e, b] of A[u]) if (d + b < c[v]) { c[v] = d + b; g[v] = g[u] + e; it([d + b, v]); } } return { g, c };
};
const M = Object.values(D); const IK = K.map((L, u) => [...L, ...TK[u]]); // yön gözetmeden: geri dönüp gidilen merkez levhaya yazılmasın diye karşılaştırma
for (const m of M) { m.n = enYakin(m.merkez); m.iki = dijkstra(m.n, IK).c; Object.assign(m, dijkstra(m.n, TK)); }
console.log('düğüm', X.length, '· merkezler arası (km):'); for (const a of M) console.log('  ' + a.ad.padEnd(12), M.map((b) => (a === b ? '–' : Math.round(b.g[a.n] / 1000)) + ' ' + b.ad).join(' · '));
let top = 0;
for (const m of M) {
  const L = [], ana = m.koy.yollar.filter((y) => y.tur === 'ana' && y.ty); // gidiş yönünde parça parça
  for (const y of ana) for (let i = 1; i < y.n.length; i++) {
    const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], l = Math.hypot(bx - ax, bz - az); if (l < 25) continue; const u = dugum(...m.ort(ax, az)), v = dugum(...m.ort(bx, bz)); if (u === v) continue;
    // ileri: bu parçadan geçen en kısa yolla gidilen merkezler (arkada kalan için önce dönmek gerekirdi: yol uzar)
    const hedef = M.filter((h) => Number.isFinite(h.g[u]) && Math.abs(h.c[u] - h.c[v] - Math.hypot(X[v] - X[u], Z[v] - Z[u])) < 1 && h.c[u] - h.iki[u] < 700 && h.g[u] > 1500).sort((a, b) => a.g[u] - b.g[u]); if (!hedef.length) continue;
    for (let s = 12; s < l - 12; s += 60) { const x = ax + ((bx - ax) * s) / l, z = az + ((bz - az) * s) / l; if (m.kasabada(x, z)) continue; L.push({ x, z, tx: (bx - ax) / l, tz: (bz - az) / l, hedef: hedef.map((h) => [h.ad, (h.g[u] - s) / 1000]) }); }
  }
  // seç: aynı yöne giden iki levha arasında en az 9 km; kasabadan yeni çıkılan yer (önceki merkeze 1,5–4 km) önce
  const sec = [], puan = (q) => { let e = Infinity; for (const h of M) e = Math.min(e, Math.hypot(h.merkez[0] - m.ort(q.x, q.z)[0], h.merkez[1] - m.ort(q.x, q.z)[1])); return Math.abs(e - 3200); };
  // düz ve kavşaksız yer: 60 m çevresinde başka yol yok
  const yollar = m.koy.yollar, H2 = 100, k2 = new Map(); for (const y of yollar) if (!(y.tur === 'ana' && y.ty)) for (let i = 1; i < y.n.length; i++) { const [a, b] = y.n[i - 1], [c, d] = y.n[i], n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / 20)); for (let q = 0; q <= n; q++) { const x = a + ((c - a) * q) / n, z = b + ((d - b) * q) / n, k = Math.floor(x / H2) + ',' + Math.floor(z / H2); (k2.get(k) ?? k2.set(k, []).get(k)).push([x, z]); } }
  const bos = (q) => { const a = Math.floor(q.x / H2), c = Math.floor(q.z / H2); for (let i = a - 1; i <= a + 1; i++) for (let j = c - 1; j <= c + 1; j++) for (const [x, z] of k2.get(i + ',' + j) ?? []) if (Math.hypot(x - q.x, z - q.z) < 60) return false; return true; };
  for (const q of L.filter(bos).map((q) => [puan(q), q]).sort((a, b) => a[0] - b[0]).map((q) => q[1])) if (!sec.some((e) => e.tx * q.tx + e.tz * q.tz > -0.3 && Math.hypot(e.x - q.x, e.z - q.z) < 9000 && e.hedef[0][0] === q.hedef[0][0])) sec.push(q);
  const T = sec.map((q) => { let h = q.hedef; if (h.length > 3) h = [h[0], h[1], h.find((e, i) => i > 1 && e[0] === 'Ağrı') ?? h[2]]; const o = 4.5 + 2.9; return { x: +(q.x - q.tz * o).toFixed(1), z: +(q.z + q.tx * o).toFixed(1), yon: +Math.atan2(-q.tx, -q.tz).toFixed(3), satir: h.map(([a, d]) => [a, Math.max(1, Math.round(d))]) }; });
  top += T.length; console.log(m.ad.padEnd(12), T.length, 'levha:', T.slice(0, 4).map((t) => t.satir.map((s) => s.join(' ')).join(' / ')).join('  |  '));
  if (yaz) fs.writeFileSync(path.join(KOK, m.veri, 'anayol-levha.json'), JSON.stringify({ kaynak: 'Mesafe: OpenStreetMap yollarından ilçe merkezine yol boyu (araclar/anayol-levha-yaz.mjs). Levhanın yeri tahmin.', levhalar: T }) + '\n');
}
console.log('toplam', top);
