// Tutak kasabasının mahalle parçaları: sınırlar yol ağının üstünden geçer, komşular aynı çizgiyi kullanır.
//   node araclar/tutak-parca.mjs              parça başına bina sayısı, örtüşme ve dışarıda kalan binalar; ciktilar/ilce-video/tutak/parca.json
//   node araclar/tutak-parca.mjs komut <ad>   o parçanın 'ilce-kipi baslat' komutu
import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), S = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/tutak/sehir.json'), 'utf8'));
// düğümler: yol üstündeki yaklaşık yerler (en yakın yol köşesine oturur); 'd' ile başlayanlar açık arazide, olduğu gibi kalır
const N = {
  a0: [-550, -475], a1: [-438, -305], a2: [-335, -268], a2b: [-350, -293], a25: [-262, -213], a3: [-213, -167], a4: [-12, -58], a5: [22, 108], a6: [70, 303],
  g1: [-225, -305], g2: [-165, -325], g3: [-100, -285], g4: [8, -192], h1: [3, -390], h2: [232, -598], o1: [112, -117], o2: [187, -114], o3: [330, -60], o35: [600, 68], o4: [775, 125],
  k1: [-358, -430], k2: [-298, -537], k3: [-225, -797], k5: [-180, -1313], l2: [-407, -812], r1: [-503, -787], m5: [-560, -650], m6: [-620, -655], m0: [-607, -553], m1: [-690, -645], m3b: [-948, -640], n1: [-930, -730],
  b1: [-482, -205], b2: [-533, -205], b3: [-578, -203], b4: [-697, -200], b5: [-765, -190], b6: [-835, -180], b7: [-1042, -148], b8: [-1145, -82], q1: [-316, -186], q2: [-400, -153], dqa: [-350, -160], dqb: [-364, -139],
  c1: [-536, 25], c2: [-533, 92], c3: [-545, 220], c4: [-448, 28], c5: [-434, -42], c6: [-385, -45], c7: [-232, -133], e1: [-705, 10], e2: [-712, 95], f1: [-235, -12], f2: [-240, 73], f3: [-257, 197], f4: [7, 60], f5: [-440, 222],
  t113: [-990, -427], t110: [-1105, -297], s1: [-1245, 0], s2: [-1372, 22], p1: [-500, 470], p2: [-285, 335], p4: [97, 308], t2: [98, 598],
  dn1: [-60, -930], dn2: [60, -1020], dn3: [70, -1190], dn4: [205, -1130], dn5: [205, -880], dn6: [140, -820], dn7: [135, -690], dm0: [-640, -900], dm1: [-930, -900], dm2: [-1110, -1180], dm3: [-1110, -1330], dm4: [-920, -1400], dm5: [-770, -1240], dm6: [-730, -1030], dm7: [-1070, -900],
  dw1: [-1130, -830], dw2: [-1090, -690], dw3: [-1065, -560], dw4: [-1000, -500], ds1: [-1490, 70], ds2: [-1490, -20], ds3: [-1290, -280], ds4: [-1210, -280], dr1: [-712, 222], dok1: [-820, 222], dok2: [-1010, 222], dok3: [-1050, 215], dok4: [-1215, 70],
  du1: [310, -420], du2: [345, -420], du3: [420, -230], du4: [500, -420], du5: [640, -400], du6: [620, -290], du7: [545, -230],
  dz1: [450, -900], dz2: [650, -960], dz3: [770, -960], dz4: [770, -870], dz5: [580, -760], dz6: [450, -760],
  dk1: [-745, 308], dk2: [-300, 305], dk3: [-620, 590], dk4: [-745, 450], dy1: [205, 790], dy2: [-50, 770], dy3: [-300, 740], dy4: [-470, 620],
  dh1: [-30, 240], dh2: [770, 222], dh3: [770, 300], dh4: [480, 335], dh5: [445, 520], dh6: [100, 520], dh7: [-30, 312],
  dv1: [-1360, 210], dv2: [-1190, 330], dv3: [-1190, 480], dv4: [-1480, 520], dv5: [-1590, 780], dv6: [-1690, 800], dv7: [-1730, 740], dv8: [-1700, 600], dv9: [-1560, 580], dv10: [-1640, 420], dv11: [-1590, 330], dv12: [-1420, 330],
};
// parça: düğüm dizisi; iki yol düğümünün arası yol ağından, 'd' düğümüne giden kenar düz. mah: haritada mahalle noktası yok. Merkezin beş mahallesi (posta kodu listesi): Murat, Karşıyaka, Cami, Yeni, Pınar. Yalnız Karşıyaka'nın yeri adından belli (nehrin güneyi, TAHMİN); öbürlerinin sınırı Harun'a sorulacak
// Batıdaki çitli yerleşkeye (x −1210…−990, z −510…−300) bilerek parça açılmadı: otomatik hâliyle kalır.
const P = {
  carsi: { mah: 'Tutak', d: 'g1 g2 g3 g4 o1 a4 f4 f2 f1 c7 a3 a25' }, 'carsi-bati': { mah: 'Tutak', d: 'a1 a2 a2b g1 a25 a3 c7 q1 dqa dqb q2 b1' }, 'kuzey-carsi': { mah: 'Tutak', d: 'a0 k1 a2b a2 a1' },
  'dere-dogu': { mah: 'Tutak', d: 'a2b k1 k2 k3 dn1 dn2 dn3 dn4 dn5 dn6 dn7 h2 h1 g2 g1' }, 'kuzey-orta': { mah: 'Tutak', d: 'a0 m0 m6 m5 r1 l2 k5 k3 k2 k1' },
  'dere-bati': { mah: 'Tutak', d: 'm0 m1 m3b n1 dm1 dm2 dm3 dm4 dm5 dm6 dm0 r1 m5 m6' }, 'kuzey-bati': { mah: 'Tutak', d: 'm0 m1 m3b n1 dm1 dm7 dw1 dw2 dw3 dw4 t113 t110 b7 b6 b5 b4 b3 b2 b1 a1 a0' },
  siteler: { mah: 'Tutak', d: 'b7 b8 s1 s2 ds1 ds2 ds3 ds4' }, okul: { mah: 'Tutak', d: 'b4 e1 e2 dr1 dok1 dok2 dok3 dok4 s1 b8 b7 b6 b5' }, bati: { mah: 'Tutak', d: 'b2 b3 b4 e1 e2 dr1 c3 c2 c1' }, bahce: { mah: 'Tutak', d: 'b1 b2 c1 c4 c5 c6 c7 q1 dqa dqb q2' },
  'nehir-bati': { mah: 'Tutak', d: 'c1 c4 c5 c6 c7 f1 f2 f3 f5 c3 c2' }, 'nehir-orta': { mah: 'Tutak', d: 'f2 f4 a5 f3' }, 'dogu-nehir': { mah: 'Tutak', d: 'a4 o1 o2 o3 o35 o4 a5 f4' }, 'dogu-kuzey': { mah: 'Tutak', d: 'g4 h1 du1 du2 du3 du4 du5 du6 du7 o35 o3 o2 o1' },
  'kuzey-ucgen': { mah: 'Tutak', d: 'g2 h1 g4 g3' }, 'dogu-mezra': { mah: 'Tutak', d: 'dz1 dz2 dz3 dz4 dz5 dz6' }, 'karsi-bati': { mah: 'Karşıyaka', d: 'dk1 dk2 p2 p1 dk3 dk4' }, karsi: { mah: 'Karşıyaka', d: 'p1 p2 p4 t2 dy1 dy2 dy3 dy4' }, 'karsi-dogu': { mah: 'Karşıyaka', d: 'dh1 dh2 dh3 dh4 dh5 dh6 p4 a6 dh7' },
  'bati-yol': { mah: 'Tutak', d: 'dv1 dv2 dv3 dv4 dv5 dv6 dv7 dv8 dv9 dv10 dv11 dv12' },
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
fs.writeFileSync(path.join(KOK, 'ciktilar/ilce-video/tutak/parca.json'), JSON.stringify(SON));
