// Ölçülen refüj eksenlerini oyunun okuduğu dosyaya yazar: node araclar/ilce-cadde-yaz.mjs <ilçe>
//   Girdi: araclar/ilce/<ilçe>/cadde/*.json (el ile: açıklıklar, enler) + ciktilar/mahalle/<ilçe>/serit-*.json, serit-*-olcu.json → ornek/veri/<ilçe>/cadde.json
import fs from 'node:fs'; import path from 'node:path';
const ilce = process.argv[2], KOK = path.join(import.meta.dirname, '..'), D = path.join(import.meta.dirname, 'ilce', ilce, 'cadde'), C = path.join(KOK, 'ciktilar/mahalle', ilce), r1 = (v) => Math.round(v * 10) / 10, out = [];
for (const f of fs.readdirSync(D).filter((q) => q.endsWith('.json'))) {
  const c = JSON.parse(fs.readFileSync(path.join(D, f))), E = JSON.parse(fs.readFileSync(path.join(C, `serit-${c.serit}.json`))), O = JSON.parse(fs.readFileSync(path.join(C, `serit-${c.serit}-olcu.json`)));
  const L = [0]; for (let i = 1; i < E.length; i++) L.push(L[i - 1] + Math.hypot(E[i][0] - E[i - 1][0], E[i][1] - E[i - 1][1]));
  const ara = (A, s, k) => { let i = 1; while (i < A.length - 1 && A[i][0] < s) i++; const t = Math.max(0, Math.min(1, (s - A[i - 1][0]) / (A[i][0] - A[i - 1][0]))); return A[i - 1][k] + (A[i][k] - A[i - 1][k]) * t; };
  const nok = E.map((q, i) => [L[i], q[0], q[1]]), yer = (s) => { const x = ara(nok, s, 1), z = ara(nok, s, 2), a = [ara(nok, Math.max(0, s - 8), 1), ara(nok, Math.max(0, s - 8), 2)], b = [ara(nok, Math.min(L.at(-1), s + 8), 1), ara(nok, Math.min(L.at(-1), s + 8), 2)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz); let v = 0, n = 0; for (let q = -6; q <= 6; q += 2) { v += ara(O, s + q, 1); n++; } v /= n; return [r1(x - (tz / l) * v), r1(z + (tx / l) * v)]; };
  for (const p of c.parcalar) {
    const [s0, s1] = p.s, P = []; for (let s = s0; s < s1 - 4; s += 8) P.push([s, ...yer(s)]); P.push([s1, ...yer(s1)]);
    let l = 0; const eski = P.map((q, i) => (i && (l += Math.hypot(q[1] - P[i - 1][1], q[2] - P[i - 1][2])), [q[0], l])), cev = (s) => r1(ara(eski, Math.max(s0, Math.min(s1, s)), 1));
    out.push({ ad: c.ad, refuj: c.refuj, g: c.g, kaldirim: c.kaldirim, ...(c.bol ? { bol: 1 } : {}), ...(c.tek ? { tek: 1 } : {}), ...(c.orta ? { orta: c.orta } : {}), iriAgac: p.iriAgac ?? 0, eksen: P.flatMap((q) => [q[1], q[2]]), bosluk: (p.bosluk ?? []).map((q) => q.map(cev)), agacsiz: (p.agacsiz ?? []).map((q) => q.map(cev)), ustgecit: (c.ustgecit ?? []).filter((q) => q.s > s0 && q.s < s1).map((q) => ({ ...q, s: cev(q.s) })) });
  }
}
fs.writeFileSync(path.join(KOK, 'ornek/veri', ilce, 'cadde.json'), JSON.stringify(out)); console.log(out.map((c) => `${c.ad}: ${c.eksen.length / 2} nokta, ${c.bosluk.length} açıklık`).join('\n'));
