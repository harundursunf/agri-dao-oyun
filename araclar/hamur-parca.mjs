// Hamur kasabasının mahalle parçaları: sınırlar yol ağının üstünden geçer, komşular aynı çizgiyi kullanır.
//   node araclar/hamur-parca.mjs              parça başına bina sayısı, örtüşme ve dışarıda kalan binalar; ciktilar/ilce-video/hamur/parca.json
//   node araclar/hamur-parca.mjs komut <ad>   o parçanın 'ilce-kipi baslat' komutu
import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), S = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/hamur/sehir.json'), 'utf8'));
// düğümler: yol üstündeki yaklaşık yerler (en yakın yol köşesine oturur); 'd' ile başlayanlar açık arazide, olduğu gibi kalır
const N = {
  c2: [105, -110], g0: [15, -55], w0: [-92, 12], dw1: [-424.5, -114.4], w1: [-494.9, -93.5], w2: [-560, -125], w3: [-930, 25], n1: [-150, -165], n2: [-150, -110], n3: [-350, -375],
  dc3: [110, -205], dkb1: [-500, -300], dkb2: [-590, -170], dk0: [560, -495], dk1: [430, -440], dk2: [200, -465], dk3: [60, -395], dk4: [-140, -385], m1: [600, -470],
  e1: [540, -180], e2: [560, -95], de1: [558, -140], db: [-340, 668], e3: [365, -80], e4: [697, -88], e5: [611.1, 153.3], e6: [519.2, 362.3], x5: [614.7, 182.1], x6: [516.9, 390.9], g1: [30, 85], s2: [170, 205], s3: [335, 335], ds3: [347.4, 338.5], dkm: [-79.7, 169.1], g2: [-36, 245], k2: [-240, 215],
  b1: [82.4, 686.7], b2: [-256.6, 702.5], s6: [-215, 600], ds6: [-211.5, 600.2], b3: [-425, 640], dba1: [-960, 110], dba2: [-760, 500], dba3: [-480, 560],
  do0: [-450, 715], do1: [-370, 740], do2: [-370, 1250], do3: [-590, 1330], do4: [-640, 1080], do5: [-790, 1000], do6: [-660, 770],
  dd1: [1030, 700], dd2: [1330, 700], dd3: [1660, 830], dd4: [1810, 960], dd5: [1810, 1230], dd6: [1560, 1230], dd7: [1330, 1060], dd8: [1030, 960],
  dq1: [740, 90], dq2: [760, 330], dq3: [610, 760], dq4: [450, 760],
};
// parça: düğüm dizisi; iki yol düğümünün arası yol ağından, 'd' düğümüne giden kenar düz. mah: haritadaki (OSM) üç mahalle noktasının en yakını
// Güneybatıdaki çitli yerleşkeye ve yanındaki tek tip sıralara (x −1300…−620, z 1080…1480) bilerek parça açılmadı: otomatik hâliyle kalır.
const P = {
  carsi: { mah: 'Yeni', d: 'n1 dc3 c2 g0 g1 g2 dkm k2 w0 w1 dw1 n2' }, 'kuzey-bati': { mah: 'Yeni', d: 'w1 dw1 n2 n1 n3 dkb1 dkb2 w2' }, kale: { mah: 'Kale', d: 'c2 m1 dk0 dk1 dk2 dk3 dk4 dc3' }, kumbet: { mah: 'Kümbet', d: 'c2 m1 e1 de1 e2 e3 g0' },
  dogu: { mah: 'Kümbet', d: 'g0 e3 e2 e4 e5 e6 ds3 s3 s2 g1' }, guney: { mah: 'Yeni', d: 'g1 s2 s3 ds3 e6 b1 b2 ds6 s6 g2' }, yeni: { mah: 'Yeni', d: 'k2 dkm g2 s6 ds6 b2 db b3' }, bati: { mah: 'Yeni', d: 'w0 w1 w2 w3 dba1 dba2 dba3 b3 k2' },
  okul: { mah: 'Yeni', d: 'do0 do1 do2 do3 do4 do5 do6' }, 'dogu-kenar': { mah: 'Kümbet', d: 'x5 dq1 dq2 dq3 dq4 x6' }, 'dogu-koy': { mah: 'Hamur', d: 'dd1 dd2 dd3 dd4 dd5 dd6 dd7 dd8' },
};
const kenar = new Map(), dug = (x, z) => x + ',' + z, bagla = (a, b, w) => { (kenar.get(a) ?? kenar.set(a, []).get(a)).push([b, w]); };
for (const y of S.yollar) for (let i = 2; i < y.p.length; i += 2) { const [a, b, c, d] = y.p.slice(i - 2, i + 2), w = Math.hypot(c - a, d - b) * ({ ana: 0.7, ara: 0.75, toprak: 1.5, servis: 1.6 }[y.s] ?? 1); bagla(dug(a, b), dug(c, d), w); bagla(dug(c, d), dug(a, b), w); }
const noktalar = [...kenar.keys()].map((k) => k.split(',').map(Number)), Y = {};
for (const [k, [x, z]] of Object.entries(N)) if (/^d/.test(k)) Y[k] = [x, z]; else { let en = 1e9; for (const q of noktalar) { const m = Math.hypot(q[0] - x, q[1] - z); if (m < en) { en = m; Y[k] = q; } } if (en > 45) console.log(`uyarı: ${k} en yakın yol köşesine ${en.toFixed(0)} m (${Y[k]})`); }
const arazi = (k) => /^d/.test(k);
function rota(a, b) { // Dijkstra (ikili yığın)
  const bas = dug(...a), son = dug(...b), D = new Map([[bas, 0]]), G = new Map(), Q = [[0, bas]], it = (e) => { Q.push(e); let i = Q.length - 1; while (i) { const p = (i - 1) >> 1; if (Q[p][0] <= Q[i][0]) break; [Q[p], Q[i]] = [Q[i], Q[p]]; i = p; } }, al = () => { const t = Q[0], s = Q.pop(); if (Q.length) { Q[0] = s; for (let i = 0; ;) { let c = 2 * i + 1; if (c >= Q.length) break; if (c + 1 < Q.length && Q[c + 1][0] < Q[c][0]) c++; if (Q[i][0] <= Q[c][0]) break; [Q[c], Q[i]] = [Q[i], Q[c]]; i = c; } } return t; };
  while (Q.length) { const [d, k] = al(); if (k === son) break; if (d > D.get(k)) continue; for (const [n, w] of kenar.get(k) ?? []) if (d + w < (D.get(n) ?? 1e18)) { D.set(n, d + w); G.set(n, k); it([d + w, n]); } }
  if (!D.has(son)) throw new Error(`yol yok: ${bas} → ${son}`); const o = []; for (let k = son; k; k = G.get(k)) o.push(k.split(',').map(Number)); return o.reverse();
}
const onbellek = new Map(), hat = (a, b) => { const k = a < b ? a + '|' + b : b + '|' + a; if (!onbellek.has(k)) { const [p, q] = k.split('|'); onbellek.set(k, arazi(p) || arazi(q) ? [Y[p], Y[q]] : sade(rota(Y[p], Y[q]))); } const o = onbellek.get(k); return a < b ? o : [...o].reverse(); };
function sade(p, tol = 2.5) { if (p.length < 3) return p; const [a, b] = [p[0], p.at(-1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let en = 0, k = 0; for (let i = 1; i < p.length - 1; i++) { const m = Math.abs((p[i][0] - a[0]) * (b[1] - a[1]) - (p[i][1] - a[1]) * (b[0] - a[0])) / L; if (m > en) { en = m; k = i; } } return en < tol ? [a, b] : [...sade(p.slice(0, k + 1), tol).slice(0, -1), ...sade(p.slice(k), tol)]; }
const SON = {}; for (const [ad, q] of Object.entries(P)) { const d = q.d.split(' '), o = []; d.forEach((a, i) => o.push(...hat(a, d[(i + 1) % d.length]).slice(0, -1))); SON[ad] = { mah: q.mah, p: o }; }
const icinde = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
if (process.argv[2] === 'komut') { const q = SON[process.argv[3]]; if (!q) throw new Error('parça yok: ' + Object.keys(SON).join(' ')); console.log(`baslat ${process.argv[3]} "${q.mah}" ${q.p.map((v) => v.join(',')).join(' ')}`); process.exit(); }
const say = {}, dis = []; let cift = 0; for (const b of S.binalar) { let x = 0, z = 0; for (let i = 0; i < b.p.length; i += 2) { x += (b.p[i] * 2) / b.p.length; z += (b.p[i + 1] * 2) / b.p.length; } const v = Object.keys(SON).filter((k) => icinde(x, z, SON[k].p)); for (const k of v) say[k] = (say[k] ?? 0) + 1; if (v.length > 1) cift++; if (!v.length) dis.push([Math.round(x), Math.round(z)]); }
for (const k in SON) { const p = SON[k].p, xs = p.map((q) => q[0]), zs = p.map((q) => q[1]); console.log(`${k.padEnd(14)} ${String(say[k] ?? 0).padStart(4)} bina · ${p.length} köşe · ${Math.round(Math.max(...xs) - Math.min(...xs))}×${Math.round(Math.max(...zs) - Math.min(...zs))} m`); }
console.log(`iki parçada birden ${cift}, dışarıda ${dis.length}`); const kv = {}; for (const [x, z] of dis) { const k = Math.floor(x / 500) * 500 + ',' + Math.floor(z / 500) * 500; kv[k] = (kv[k] ?? 0) + 1; } console.log('dışarıda kalanlar (500 m kare):', Object.entries(kv).sort((a, b) => b[1] - a[1]).slice(0, 16).map((q) => q.join(':')).join('  '));
fs.writeFileSync(path.join(KOK, 'ciktilar/ilce-video/hamur/parca.json'), JSON.stringify(SON));
