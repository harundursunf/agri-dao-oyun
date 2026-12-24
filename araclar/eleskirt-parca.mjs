// Eleşkirt kasabasının mahalle parçaları: sınırlar yol ağının üstünden geçer, komşular aynı çizgiyi kullanır.
//   node araclar/eleskirt-parca.mjs              parça başına bina sayısı, örtüşme ve dışarıda kalan binalar; ciktilar/ilce-video/eleskirt/parca.json
//   node araclar/eleskirt-parca.mjs komut <ad>   o parçanın 'ilce-kipi baslat' komutu
import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), S = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/eleskirt/sehir.json'), 'utf8'));
// düğümler: yol üstündeki yaklaşık yerler (en yakın yol köşesine oturur); 'd' ile başlayanlar açık arazide, olduğu gibi kalır
const N = {
  a1: [-1010, 305], a2: [-590, 80], a3: [-370, 145], a4: [-190, 150], a5: [-50, 148], a6: [190, 180], a7: [530, 225], a8: [840, 268], a9: [1080, 300], a10: [1760, 440],
  b0: [-700, 430], b1: [-150, 555], b2: [235, 560], b3: [535, 535], b4: [1075, 505], b5: [1780, 450],
  w2: [-600, -265], w3: [-640, -460], k1: [-185, -310], k2: [-60, -290], m1: [215, -215], m2: [215, -450], m3: [130, -530], c1: [-110, 60], c2: [-5, 45], c4: [190, 90], e1: [300, 50], e2: [570, -150], e3: [890, -350], e5: [870, 130],
  s1: [40, 225], s2: [225, 385], l1: [-130, 380], n1: [-130, -650], n2: [-225, -880], n3: [-280, -935], y1: [-255, -1080], y2: [390, -1100], y3: [560, -770], y4: [690, -565], t0: [215, 610], t1: [100, 730], t2: [290, 1080], t3: [495, 1010],
  dw1: [-1100, -960], dw2: [-1080, -780], dw3: [-700, -560], dw4: [-520, -1000], dn1: [-900, -1960], dn2: [-560, -1960], dn3: [-380, -1420], dn4: [-880, -1300], dn5: [-600, -900],
  dy1: [-420, -1500], dy2: [100, -1500], dy3: [620, -1330], dy4: [620, -950], de1: [780, -760], de2: [760, -480], dg1: [2250, -480], dg2: [2250, -120], dg3: [850, -150],
  du1: [1180, 40], du2: [1520, 10], du3: [1860, 330], ds1: [-420, 600], ds2: [-420, 860], ds3: [-60, 920], ds4: [90, 1130], ds5: [660, 560], ds6: [680, 760], ds7: [1040, 960], ds8: [1040, 1030], ds9: [700, 1060], ds10: [960, 1330], ds11: [620, 1420], ds12: [260, 1420],
  dw5: [-655, -470], dka: [1020, 40], dz1: [-2430, -260], dz2: [-1980, -290], dz3: [-1560, 60], dz4: [-1560, 330], dz5: [-2430, 330],
  dk1: [2030, -2130], dk2: [2560, -2130], dk3: [2760, -1950], dk4: [2620, -1420], dk5: [2480, -980], dk6: [1960, -1100],
};
// parça: düğüm dizisi; iki yol düğümünün arası yol ağından, 'd' düğümüne giden kenar düz. mah: haritadaki mahalle noktasının adı
// Batıdaki çitli alana (x < −620, z −300…300) bilerek parça açılmadı: otomatik hâliyle kalır.
const P = {
  carsi: { mah: 'İstiklal', d: 'c1 c2 c4 e1 a7 a6 s2 s1 a5' }, lozan: { mah: 'Lozan', d: 'a4 a5 s1 s2 b2 b1 l1' }, 'guney-bati': { mah: 'Lozan', d: 'a1 a2 a3 a4 l1 b1 b0' }, muftuselim: { mah: 'Müftüselim', d: 'a6 a7 b3 b2 s2' }, stat: { mah: 'Müftüselim', d: 'a7 a8 a9 b4 b3' },
  kamu: { mah: 'İstiklal', d: 'e1 e2 dg3 dka a9 a8 a7' }, 'dogu-uc': { mah: 'İstiklal', d: 'a9 du1 du2 du3 a10 b5 b4' }, fatih: { mah: 'Fatih', d: 'a2 w2 k1 c1 a5 a4 a3' }, istiklal: { mah: 'İstiklal', d: 'k1 k2 m1 e1 c4 c2 c1' }, hurriyet: { mah: 'Hürriyet', d: 'n1 m3 m2 m1 k2 k1' },
  karsiyaka: { mah: 'Karşıyaka', d: 'w2 dw5 dw3 dw2 dw1 dw4 n1 k1' }, 'kuzey-dogu': { mah: 'Hürriyet', d: 'm2 m3 n1 n2 y3 de1 de2 e3 e2 e1 m1' }, dere: { mah: 'Karşıyaka', d: 'dn1 dn2 dn3 y1 n3 n2 n1 dw4 dn5 dn4' }, yamac: { mah: 'Hürriyet', d: 'dy1 dy2 dy3 dy4 y3 n2 n3 y1 dn3' },
  'dogu-yol': { mah: 'İstiklal', d: 'e3 dg1 dg2 dg3 e2' }, esentepe: { mah: 'Esentepe', d: 'ds1 t0 t1 t2 ds4 ds3 ds2' }, 'esentepe-dogu': { mah: 'Esentepe', d: 't0 ds5 ds6 ds7 ds8 t3 t2 t1' }, toki: { mah: 'Esentepe', d: 't2 t3 ds9 ds10 ds11 ds12' }, 'kazim-karabekir': { mah: 'Kazım Karabekir', d: 'dz1 dz2 dz3 dz4 dz5' }, yigintas: { mah: 'Yığıntaş', d: 'dk1 dk2 dk3 dk4 dk5 dk6' },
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
fs.writeFileSync(path.join(KOK, 'ciktilar/ilce-video/eleskirt/parca.json'), JSON.stringify(SON));
