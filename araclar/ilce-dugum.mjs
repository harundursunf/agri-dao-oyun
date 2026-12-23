// Bir yol düğümünü (ortak köşe) ondan geçen BÜTÜN yollarda birlikte taşır; yalnız bir yolda taşınırsa ötekilerin ucu kopar.
//   node araclar/ilce-dugum.mjs <ilçe> <ad> x,z>x2,z2 …      (dünya metre; ad: ölçülmemiş ana yolların yazılacağı parça)
// Her yolun düzeltmesi onu ölçen parçaya 'oynat' olarak yazılır. Sonunda adı basılan parçalarda 'hepsi' yeniden koşulur.
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const [ilce, ad, ...T] = process.argv.slice(2), KOK = path.join(import.meta.dirname, '..'), oku = (f) => JSON.parse(fs.readFileSync(path.join(KOK, f), 'utf8')), M = `ciktilar/mahalle/${ilce}`;
if (!T.length) { console.error('kullanım: node araclar/ilce-dugum.mjs <ilçe> <ad> x,z>x2,z2 …'); process.exit(1); }
const L = oku(`ornek/veri/${ilce}/mahalle/liste.json`).filter((a) => a !== 'yollar' && fs.existsSync(path.join(KOK, M, a, 'yol-son.json'))), sahip = new Map(), yol = new Map();
const yeni = L.map((a) => [fs.statSync(path.join(KOK, M, a, 'yol-son.json')).mtimeMs, a]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); if (!yeni.includes(ad)) throw new Error('parça kurulmamış: ' + ad);
for (const a of yeni) for (const y of oku(`${M}/${a}/yol-son.json`).yollar) yol.set(y.i, y.p); // en son kurulan geçerli
for (const a of L) { for (const q of oku(`${M}/${a}/duzelt.json`).ek ?? []) if (!sahip.has(q.eski)) sahip.set(q.eski, a); }
for (const a of L) for (const y of oku(`${M}/${a}/olculen.json`)) { sahip.set(y.i, a); const p = oku(`${M}/${a}/yol-son.json`).yollar.find((q) => q.i === y.i)?.p; if (p) yol.set(y.i, p); }
const is = new Map();
for (const t of T) {
  const [a, b] = t.split('>').map((q) => q.split(',').map(Number)); if (![...a, ...(b ?? [])].every(Number.isFinite) || !b) throw new Error('x,z>x2,z2 olmalı: ' + t); let n = 0;
  for (const [i, p] of yol) { let en = 1.2, k = -1; for (let j = 0; j < p.length; j += 2) { const d = Math.hypot(p[j] - a[0], p[j + 1] - a[1]); if (d < en) { en = d; k = j; } } if (k < 0) continue;
    const s = sahip.get(i) ?? ad, m = is.get(s) ?? is.set(s, new Map()).get(s); (m.get(i) ?? m.set(i, []).get(i)).push(`${p[k].toFixed(2)},${p[k + 1].toFixed(2)}>${b}`); n++; }
  if (!n) console.log('UYARI: köşe yok', t);
}
for (const [s, m] of is) { const g = 'kare 0 0 1\n' + [...m].map(([i, q]) => `oynat ${i} : ${q.join(' ')}`).join('\n') + '\n'; console.log(`== ${s}\n${g.trim()}`);
  const r = spawnSync(process.execPath, ['araclar/ilce-kipi.mjs', ilce, 'mahalle-duzelt', s], { cwd: KOK, input: g, encoding: 'utf8' }); console.log((r.stdout + r.stderr).trim()); if (r.status) process.exit(1); }
console.log('hepsi gerekli:', [...is.keys()].join(' '));
