// Aynı binayı iki parça da çizmiş mi: üst üste binen bina çiftlerini bulur, hangisinin silineceğini söyler.
//   node araclar/ilce-cift.mjs <ilçe> [--uygula] [--atla ad,ad]      (--atla: şu an başkasının çalıştığı parçalara yazmaz)
// Kural: elle çizilen (no ≥ 2000) kalır; ikisi de aynı türdense büyük olan kalır. Küçüğün dörtte birinden azı biniyorsa çift sayılmaz (kırpma işi: ilce-kipi ayikla --kirp).
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const [ilce, ...A] = process.argv.slice(2), KOK = path.join(import.meta.dirname, '..'), M = path.join(KOK, 'ciktilar/mahalle', ilce), uygula = A.includes('--uygula'), atla = new Set((A[A.indexOf('--atla') + 1] && A.includes('--atla') ? A[A.indexOf('--atla') + 1] : '').split(','));
const L = JSON.parse(fs.readFileSync(path.join(KOK, `ornek/veri/${ilce}/mahalle/liste.json`))).filter((a) => fs.existsSync(path.join(M, a, 'taban.json')));
const alan = (p) => { let s = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; s += p[i] * p[j + 1] - p[j] * p[i + 1]; } return Math.abs(s / 2); };
const icinde = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const B = [];
for (const a of L) for (const b of JSON.parse(fs.readFileSync(path.join(M, a, 'taban.json')))) if (b.kat && typeof b.no === 'number') { const X = b.p.filter((_, i) => !(i % 2)), Z = b.p.filter((_, i) => i % 2); B.push({ a, no: b.no, kat: b.kat, p: b.p, s: alan(b.p), x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) }); }
const izgara = new Map(), H = 40; B.forEach((b, i) => { for (let x = Math.floor(b.x0 / H); x <= b.x1 / H; x++) for (let z = Math.floor(b.z0 / H); z <= b.z1 / H; z++) { const k = x + ',' + z; (izgara.get(k) ?? izgara.set(k, []).get(k)).push(i); } });
const bakilan = new Set(), sil = new Map(); let cift = 0;
for (const g of izgara.values()) for (const i of g) for (const j of g) { if (i >= j || bakilan.has(i * 1e5 + j)) continue; bakilan.add(i * 1e5 + j); const p = B[i], q = B[j];
  const x0 = Math.max(p.x0, q.x0), x1 = Math.min(p.x1, q.x1), z0 = Math.max(p.z0, q.z0), z1 = Math.min(p.z1, q.z1); if (x1 - x0 < 0.5 || z1 - z0 < 0.5) continue;
  let n = 0; for (let x = x0 + 0.25; x < x1; x += 0.5) for (let z = z0 + 0.25; z < z1; z += 0.5) if (icinde(p.p, x, z) && icinde(q.p, x, z)) n++;
  const o = n / 4; if (o < 8 || (o < 0.25 * Math.min(p.s, q.s) && o < 30)) continue;
  const el = (b) => (b.no >= 2000 ? 1 : 0), [kal, git] = el(p) !== el(q) ? (el(p) ? [p, q] : [q, p]) : p.s >= q.s ? [p, q] : [q, p], kucuk = o < 0.25 * git.s; cift++;
  console.log(`${o.toFixed(0)} m² ${kal.a}-${kal.no} (${kal.kat} kat ${kal.s.toFixed(0)}) kalır, ${git.a}-${git.no} (${git.kat} kat ${git.s.toFixed(0)}) ${kucuk ? 'ELLE BAK' : 'silinir'} @ ${((git.x0 + git.x1) / 2).toFixed(0)},${((git.z0 + git.z1) / 2).toFixed(0)}`);
  if (!kucuk) (sil.get(git.a) ?? sil.set(git.a, new Set()).get(git.a)).add(git.no >= 2000 ? `esil ${((git.x0 + git.x1) / 2).toFixed(1)},${((git.z0 + git.z1) / 2).toFixed(1)}` : git.no); }
console.log(`${cift} çift`);
for (const [a, s] of sil) { if (atla.has(a)) { console.log(a, 'atlandı'); continue; } const n = [...s].filter((q) => typeof q === 'number'), e = [...s].filter((q) => typeof q === 'string'), g = 'kare 0 0 1\n' + (n.length ? `sil ${n.join(' ')}\n` : '') + e.map((q) => q + '\n').join(''); console.log(a, '|', g.trim().split('\n').slice(1).join(' | '));
  if (uygula) { const r = spawnSync(process.execPath, ['araclar/ilce-kipi.mjs', ilce, 'mahalle-duzelt', a], { cwd: KOK, input: g, encoding: 'utf8' }); console.log((r.stdout + r.stderr).trim()); if (r.status) process.exit(1); } }
if (uygula && sil.size) console.log('hepsi gerekli:', [...sil.keys()].filter((a) => !atla.has(a)).join(' '));
