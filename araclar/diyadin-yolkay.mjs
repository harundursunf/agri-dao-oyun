// Haritadaki yollar uyduya göre kayık mı? Her köyde (ve kasabanın 1 km'lik karelerinde) yolu dx, dz kadar kaydırıp yolun içine düşen bina sayısına bakar.
// node araclar/diyadin-yolkay.mjs   → araclar/ilce/diyadin.mjs içindeki yolKay listesine girecek satırlar (yolKay boşken koşulmalı)
import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), oku = (f) => JSON.parse(fs.readFileSync(path.join(KOK, f), 'utf8')), { koyler, yollar } = oku('ciktilar/ilce-koy/diyadin/ham.json'), S = oku('ornek/veri/diyadin/sehir.json');
const cift = (p) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
const icinde = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
function olc(ad, cx, cz, r, binalar, L) {
  const G = 20, m = new Map(); for (const p of binalar) { const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]); for (let a = Math.floor(Math.min(...xs) / G); a <= Math.floor(Math.max(...xs) / G); a++) for (let c = Math.floor(Math.min(...zs) / G); c <= Math.floor(Math.max(...zs) / G); c++) { const k = a + ',' + c; (m.get(k) ?? m.set(k, []).get(k)).push(p); } }
  const N = []; for (const n of L) for (let i = 1; i < n.length; i++) { const [a, b] = n[i - 1], [c, d] = n[i], l = Math.hypot(c - a, d - b) || 1, ux = (c - a) / l, uz = (d - b) / l; for (let s = 0; s < l; s += 3) for (const o of [-1.5, 1.5]) { const x = a + ux * s - uz * o, z = b + uz * s + ux * o; if (Math.hypot(x - cx, z - cz) < r) N.push([x, z]); } }
  if (N.length < 60) return null; const say = (dx, dz) => { let t = 0; for (const [x, z] of N) { const X = x + dx, Z = z + dz; if ((m.get(Math.floor(X / G) + ',' + Math.floor(Z / G)) ?? []).some((p) => icinde(X, Z, p))) t++; } return t; };
  const s0 = say(0, 0); let en = null; for (let dx = -8; dx <= 8; dx += 2) for (let dz = -8; dz <= 8; dz += 2) { const s = say(dx, dz), c = s + Math.hypot(dx, dz) * 0.4; if (!en || c < en.c) en = { c, s, dx, dz }; }
  return { ad, cx, cz, r, n: N.length, s0, ...en };
}
const sonuc = []; let ev0 = 0; const az = [];
for (const k of koyler) { if (k.binalar.length < 12 && k.tur === 'village') az.push(`${k.ad ?? k.id} ${k.binalar.length}`); if (k.sehirde || k.binalar.length < 12) continue; const L = yollar.filter((y) => y.tur !== 'ana' && y.n.some(([x, z]) => Math.hypot(x - k.x, z - k.z) < 900)).map((y) => y.n), r = olc(k.ad ?? k.id, k.x, k.z, 700, k.binalar.map((b) => b.p), L); if (r) sonuc.push(r); ev0 += k.binalar.length; }
const sb = S.binalar.map((b) => cift(b.p)), sy = S.yollar.map((y) => cift(y.p)); for (let x = -2200; x <= 2000; x += 1050) for (let z = -2600; z <= 2700; z += 1050) { const r = olc(`kasaba ${x},${z}`, x, z, 700, sb.filter((p) => Math.hypot(p[0][0] - x, p[0][1] - z) < 760), sy); if (r) sonuc.push(r); }
console.log('evi 12’den az köy:', az.join(', ') || 'yok'); let t0 = 0, t1 = 0; const yaz = [];
for (const r of sonuc.sort((a, b) => b.s0 - b.s - (a.s0 - a.s))) { t0 += r.s0; const iyi = r.s0 - r.s >= 6 && r.s < r.s0 * 0.65; t1 += iyi ? r.s : r.s0; if (iyi) { yaz.push(`{ x: ${r.cx}, z: ${r.cz}, r: ${r.ad.startsWith('kasaba') ? 700 : 600}, d: [${r.dx}, ${r.dz}] }`); console.log(`${r.ad.padEnd(20)} binaya giren ${r.s0} → ${r.s} / ${r.n}   kayma ${r.dx},${r.dz}`); } }
console.log(`ölçülen yer ${sonuc.length}, binaya giren örnek ${t0} → ${t1}; kaydırılacak ${yaz.length}\n` + yaz.join(', '));
