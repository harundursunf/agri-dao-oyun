// Diyadin kasabasının mahalle parçaları: sınırlar yol ağının üstünden geçer, komşular aynı çizgiyi kullanır.
//   node araclar/diyadin-parca.mjs              parça başına bina sayısı, örtüşme ve dışarıda kalan binalar; ciktilar/ilce-video/diyadin/parca.json
//   node araclar/diyadin-parca.mjs komut <ad>   o parçanın 'ilce-kipi baslat' komutu
import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), S = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/diyadin/sehir.json'), 'utf8'));
// düğümler: yol üstündeki yaklaşık yerler (en yakın yol köşesine oturur); 'd' ile başlayanlar açık arazide, olduğu gibi kalır
const N = {
  m: [-76, 31], a1: [-80, -215], a2: [-390, -680], a3: [-640, -1120], a4: [-905, -1430], a5: [-1240, -1850], a6: [-1750, -2400], a7: [-2660, -3030],
  k1: [-40, -195], b1: [-30, -340], b2: [50, -480], b3: [235, -1010], b4: [440, -1390], g1: [-275, -1200],
  c1: [350, -25], c2: [690, -50], c3: [1000, -72], c5: [1700, -120], e0: [285, 205], e1: [262, 560], e2: [400, 1030], e3: [540, 1440], e4: [440, 1760], e5: [280, 2480],
  w1: [-190, 55], w2: [-560, -50], h0: [255, -190], d0: [550, -290], d1: [830, -440], d2: [1390, -750], f1: [630, 480], f2: [850, 565], f3: [1200, 870], f4: [1420, 1200], f5: [1580, 1370],
  g2: [790, 1620], g3: [1040, 2400], o1: [640, 740], o2: [1560, 170], o3: [1535, 330],
  dk1: [-2690, -3090], dk2: [-1150, -3090], dk3: [-700, -1750], dk4: [-640, -1330], dk5: [-470, -2200], dk6: [140, -2200], dk7: [560, -1400], dk8: [560, -1030], dk9: [830, -1080], dk10: [2150, -1650], dk11: [2350, -700], dk12: [2350, -130],
  db1: [-2690, -1720], db2: [-1360, -1690], db3: [-1290, -1430], db4: [-1010, -1330], db5: [-930, -900], db6: [-790, -600], db7: [-500, -500], db8: [-515, -130], db9: [-545, 90], db10: [-250, 180], db11: [-240, 560], db12: [20, 640], db13: [110, 1400], db14: [330, 1560], db15: [-110, 1840], db16: [-60, 2560], db17: [40, 3040], db18: [300, 3040], db19: [1300, 3040], db20: [1330, 2050],
  dd1: [2150, 170], dd3: [2150, 1480], dd6: [1060, 2780], dd7: [230, 2780], dd8: [1560, 870], dd10: [1560, 1250], dd12: [1700, 1650], dd13: [1560, 2200],
  dk20: [-2400, -2360], dk22: [-2400, -1720], dk23: [-1400, -3090], dk24: [-1400, -2450], dk25: [-2690, -2360], dk26: [-1150, -2420], dk13: [1290, -560], dk14: [1330, -1290], dk15: [2050, -130],
  c4: [1180, -95], d15: [1290, -690], e6: [90, 3040], h3: [1030, 1370], h4: [650, 1360], g25: [985, 2190],
};
// parça: düğüm dizisi; iki yol düğümünün arası yol ağından, 'd' düğümüne giden kenar düz. ad: oyunda görünen mahalle adı (haritadaki nokta içindeyse), yoksa ilçenin adı
const P = {
  kuzeybati: { mah: 'Diyadin', d: 'dk1 dk23 dk24 a6 dk20 dk25' }, 'ondort-nisan': { mah: '14 Nisan', d: 'a6 a5 db2 dk22 dk20' }, hastane: { mah: 'Diyadin', d: 'a6 dk24 dk26 dk3 dk4 a3 a4 a5' }, stat: { mah: 'Diyadin', d: 'a5 a4 a3 a2 db7 db6 db5 db4 db3 db2' },
  'carsi-bati': { mah: 'Murat', d: 'a2 a1 m w1 w2 db8 db7' }, gol: { mah: 'Göl', d: 'a3 dk4 g1 b3 b2 b1 k1 a1 a2' }, kuzey: { mah: 'Diyadin', d: 'g1 dk4 dk3 dk5 dk6 b4 b3' }, 'kuzey-dogu': { mah: 'Diyadin', d: 'b4 dk7 dk8 dk9 d1 d0 h0 k1 b1 b2 b3' },
  carsi: { mah: 'Atatürk', d: 'k1 h0 c1 e0 w1 m a1' }, 'kale-alti': { mah: 'Diyadin', d: 'w2 w1 e0 e1 db12 db11 db10 db9' }, okullar: { mah: 'Diyadin', d: 'h0 d0 d1 c3 c2 c1' }, 'dogu-ust': { mah: 'Diyadin', d: 'd1 dk9 dk14 d15 dk13 c4 c3' }, 'dogu-uc': { mah: 'Diyadin', d: 'd15 dk14 dk10 dk11 dk12 c5 c4 dk13' },
  ketenpinar: { mah: 'Ketenpınar', d: 'c1 c2 c3 c4 c5 o2 o3 f1 e0' }, 'guney-yol': { mah: 'Diyadin', d: 'e0 f1 o1 h4 e3 e2 e1' }, 'yar-ustu': { mah: 'Diyadin', d: 'e1 e2 e3 db14 db13 db12' }, fatih: { mah: 'Fatih', d: 'f1 o3 dd8 dd10 f5 f4 f3 f2' },
  'dogu-kenar': { mah: 'Diyadin', d: 'c5 dk15 dd1 dd3 f5 dd10 dd8 o3 o2' }, 'guney-dogu': { mah: 'Diyadin', d: 'o1 f1 f2 f3 f4 f5 h3 h4' }, 'guney-uc': { mah: 'Diyadin', d: 'e3 h4 h3 f5 dd12 dd13 g25 g2' },
  'guney-bati': { mah: 'Diyadin', d: 'db14 e3 e4 e5 e6 db17 db16 db15' }, 'guney-orta': { mah: 'Diyadin', d: 'e4 e3 g2 g25 g3 dd6 dd7 e5' },
};
const kenar = new Map(), dug = (x, z) => x + ',' + z, bagla = (a, b, w) => { (kenar.get(a) ?? kenar.set(a, []).get(a)).push([b, w]); };
for (const y of S.yollar) for (let i = 2; i < y.p.length; i += 2) { const [a, b, c, d] = y.p.slice(i - 2, i + 2), w = Math.hypot(c - a, d - b) * ({ ana: 0.7, ara: 0.75, toprak: 1.5, servis: 1.6 }[y.s] ?? 1); bagla(dug(a, b), dug(c, d), w); bagla(dug(c, d), dug(a, b), w); }
const noktalar = [...kenar.keys()].map((k) => k.split(',').map(Number)), Y = {};
for (const [k, [x, z]] of Object.entries(N)) if (/^d[kbd]\d/.test(k)) Y[k] = [x, z]; else { let en = 1e9; for (const q of noktalar) { const m = Math.hypot(q[0] - x, q[1] - z); if (m < en) { en = m; Y[k] = q; } } if (en > 45) console.log(`uyarı: ${k} en yakın yol köşesine ${en.toFixed(0)} m (${Y[k]})`); }
const arazi = (k) => /^d[kbd]\d/.test(k);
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
fs.writeFileSync(path.join(KOK, 'ciktilar/ilce-video/diyadin/parca.json'), JSON.stringify(SON));
