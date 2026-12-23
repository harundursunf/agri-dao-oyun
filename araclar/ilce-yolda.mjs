// Asfaltın içine giren bina tabanlarını yol numarası, yeri ve derinliğiyle yazar (kaldırım payı sayılmaz). mahalle-denetle yalnız binayı söyler; bu, düzeltilecek yolu da gösterir.
//   node araclar/ilce-yolda.mjs <ilçe> [ad …] [--az 0.4]
import fs from 'node:fs'; import path from 'node:path';
const D = process.argv.slice(2), ai = D.indexOf('--az'), AZ = ai > 0 ? +D.splice(ai, 2)[1] : 0.4, [ilce, ...adlar] = D, KOK = path.join(import.meta.dirname, '..'), oku = (f) => JSON.parse(fs.readFileSync(path.join(KOK, f), 'utf8'));
const L = adlar.length ? adlar : oku(`ornek/veri/${ilce}/mahalle/liste.json`).filter((a) => a !== 'yollar');
const Y = oku(`ornek/veri/${ilce}/sehir.json`).yollar;
const ic = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
let top = 0; const say = new Map();
for (const ad of L) {
  const K = `ciktilar/mahalle/${ilce}/${ad}/`, T = oku(K + 'taban.json').filter((b) => typeof b.no === 'number'), YS = oku(K + 'yol-son.json').yollar.map((y) => ({ ...y, i: y.i, ad: Y[y.i]?.ad })), sat = [];
  for (const b of T) {
    const xs = b.p.filter((_, i) => i % 2 === 0), zs = b.p.filter((_, i) => i % 2), k = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], N = []; for (let x = k[0] + 0.25; x < k[2]; x += 0.5) for (let z = k[1] + 0.25; z < k[3]; z += 0.5) if (ic(b.p, x, z)) N.push(x, z);
    for (const y of YS) { let en = AZ, yer = null, m2 = 0; const g = y.g / 2;
      const S = []; for (let i = 2; i < y.p.length; i += 2) { const [ax, az, bx, bz] = y.p.slice(i - 2, i + 2); if (Math.min(ax, bx) - g < k[2] && Math.max(ax, bx) + g > k[0] && Math.min(az, bz) - g < k[3] && Math.max(az, bz) + g > k[1]) S.push([ax, az, bx - ax, bz - az]); }
      if (!S.length) continue;
      for (let i = 0; i < N.length; i += 2) { let d = 99; for (const [ax, az, ex, ez] of S) { const t = Math.max(0, Math.min(1, ((N[i] - ax) * ex + (N[i + 1] - az) * ez) / (ex * ex + ez * ez || 1))); d = Math.min(d, Math.hypot(ax + ex * t - N[i], az + ez * t - N[i + 1])); } if (d < g) m2 += 0.25; if (g - d > en) { en = g - d; yer = [N[i], N[i + 1]]; } }
      if (yer) sat.push({ m2, s: `  no ${b.no} (${b.kat} kat) × yol ${y.i}${y.ad ? ' ' + y.ad : ''} g${y.g}: ${en.toFixed(1)} m, ${m2.toFixed(0)} m² @ ${yer.map((v) => v.toFixed(0))}` }); }
  }
  sat.sort((a, b) => b.m2 - a.m2); top += sat.length; console.log(`${ad}: asfalta giren ${sat.length}/${T.length}`); for (const q of sat) console.log(q.s);
}
