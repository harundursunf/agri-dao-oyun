// Aynı haritadaki yolu iki mahalle parçası birden düzeltmiş mi (komşu iki parça aynı anda kurulunca olur: ikisi de ötekini boş görür). Saniyeler sürer, dosya değiştirmez.
//   node araclar/ilce-cift-yol.mjs <ilçe>     çift düzeltilen yollar + çifti bitirmek için TEK TEK yeniden kurulacak en az parça ("yeniden:" satırı)
import fs from 'node:fs'; import path from 'node:path';
const ilce = process.argv[2]; if (!/^[a-z-]+$/.test(ilce ?? '')) { console.error('kullanım: node araclar/ilce-cift-yol.mjs <ilçe>'); process.exit(2); }
const D = path.join(import.meta.dirname, '../ornek/veri', ilce, 'mahalle'), Y = new Map(), cift = [], kom = new Map();
const L = JSON.parse(fs.readFileSync(path.join(D, 'liste.json'))).filter((a) => a !== 'yollar');
for (const a of L) for (const s of JSON.parse(fs.readFileSync(path.join(D, a + '.json'))).sokaklar ?? []) { if (!s.eski) continue; const k = s.eski.join(); if (!Y.has(k)) Y.set(k, []); if (!Y.get(k).some((q) => q.a === a)) Y.get(k).push({ a, not: s.not, p: s.p, sil: s.sil }); }
for (const v of Y.values()) if (v.length > 1) { const ayni = v.every((q) => JSON.stringify([q.p, q.sil]) === JSON.stringify([v[0].p, v[0].sil])); cift.push({ v, ayni }); for (const q of v) for (const r of v) if (q !== r) { if (!kom.has(q.a)) kom.set(q.a, new Set()); kom.get(q.a).add(r.a); } }
const yeniden = []; while ([...kom.values()].some((s) => s.size)) { const [a] = [...kom].sort((p, q) => q[1].size - p[1].size)[0]; yeniden.push(a); for (const s of kom.values()) s.delete(a); kom.delete(a); }
console.log(`${ilce}: düzeltilen yol ${Y.size}, iki parçada birden ${cift.length} (çizgisi farklı ${cift.filter((c) => !c.ayni).length})`); for (const { v } of cift.slice(0, 12)) console.log('  ' + v.map((q) => `${q.a} "${q.not}"`).join(' · ')); if (cift.length > 12) console.log(`  … ${cift.length - 12} tane daha`);
console.log('yeniden:', yeniden.join(' ') || 'yok'); process.exit(cift.length ? 1 : 0);
