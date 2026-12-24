// eleskirt-studyo.mjs için veri: kameraların çevresindeki (700 m) yollar ve evler, kaba biçimde (kasabada mahalle dosyaları, dışarıda köy verisi)
import fs from 'node:fs'; import path from 'node:path';
const V = path.join(import.meta.dirname, '../ornek/veri/eleskirt'), oku = (f) => JSON.parse(fs.readFileSync(path.join(V, f), 'utf8')), cift = (p) => (Array.isArray(p[0]) ? p : Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]));
export function araziKaynak(kam) {
  const m = oku('meta.json'), K = oku('koyler.json'), S = oku('sehir.json'), yakin = ([x, z]) => kam.some((k) => Math.hypot(k[0] - x, k[1] - z) < 700 || Math.hypot(k[3] - x, k[4] - z) < 500), binalar = [], yollar = [], parcalar = [];
  for (const ad of oku('mahalle/liste.json')) { let M; try { M = oku(`mahalle/${ad}.json`); } catch { continue; } for (const p of M.parcalar ?? []) { if (p.sinir) parcalar.push(cift(p.sinir)); for (const b of p.binalar ?? []) { const q = cift(b.p ?? b.k ?? []); if (q.length > 2 && yakin(q[0])) binalar.push({ id: `g-${p.id}-${b.no ?? b.id}`, p: q, kat: b.kat ?? b.h ?? 1, ek: b }); } } for (const s of M.sokaklar ?? []) { const n = cift(s.p ?? []); if (n.some(yakin)) yollar.push({ n, gen: s.g ?? s.gen ?? 6, asfalt: 1, ad: s.ad }); } }
  const ic = ([x, z], p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  for (const b of S.binalar) { const q = cift(b.p); if (yakin(q[0]) && !parcalar.some((p) => ic(q[0], p))) binalar.push({ id: b.id, p: q, kat: b.kat || 1 }); }
  for (const y of S.yollar) { const n = cift(y.p); if (n.some(yakin)) yollar.push({ n, gen: y.g ?? 6, asfalt: y.s !== 'toprak', ad: y.ad }); }
  for (const k of K.koyler) for (const b of k.binalar) if (yakin(b.p[0])) binalar.push({ id: k.id, p: b.p, kat: b.kat ?? 1 });
  for (const y of K.yollar) if (y.n.some(yakin)) yollar.push({ n: y.n, gen: y.gen ?? (y.tur === 'ana' ? 9 : y.tur === 'ara' ? 6.6 : 4), asfalt: y.yuzey === 'asfalt' });
  return { yakin: m.yakin, uzak: m.uzak, karo: K.karo, sehir: { yollar, binalar, dereler: [], alanlar: [] } };
}
