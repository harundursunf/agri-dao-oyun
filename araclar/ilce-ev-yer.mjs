// node araclar/ilce-ev-yer.mjs <ilçe> — önce/sonra karesi için yer seçer: kasabada evleri sık iki ara sokak, bir dükkânlı sokak, evleri sık iki köy yolu. Tarayıcısız.
// Çıktı satırı araclar/yer-goruntu.mjs biçimindedir: ad:x,z,yon (yon = atan2(dx, dz)).
import { readFileSync } from 'node:fs';
const ilce = process.argv[2] ?? 'tutak', KOK = new URL('../ornek/', import.meta.url), ham = (f) => { try { return readFileSync(new URL(f, KOK)); } catch { return null; } }, al = (f) => { const b = ham(f); return b && JSON.parse(b); };
globalThis.location = new URL(`http://x/?ilce=${ilce}`); globalThis.fetch = async (u) => { const b = ham(String(u)); return new Response(b ?? '', { status: b ? 200 : 404 }); };
const I = (f) => import(new URL(f, KOK)), { VERI, ILCE_MERKEZ } = await I('ilce.js'), M = await I('mahalle.js');
const S = al(VERI + 'sehir.json'); M.mahalleVeriHazirla(S, {}, await M.mahalleleriYukle(async (y) => al(y)));
const orta = (p) => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [x * 2 / p.length, z * 2 / p.length]; };
const alan = (p) => { let a = 0; for (let i = 0, n = p.length / 2; i < n; i++) { const j = (i + 1) % n; a += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } return Math.abs(a / 2); };
const f1 = (v) => +v.toFixed(1), f3 = (v) => +v.toFixed(3);
function sec(evler, yollar, puan, n, uzak) { // yol boyunca 12 m'de bir nokta; önündeki 45 m'lik koninin içindeki evler sayılır
  const a = []; for (const y of yollar) for (let i = 0; i + 3 < y.p.length; i += 2) { const [x0, z0, x1, z1] = y.p.slice(i, i + 4), L = Math.hypot(x1 - x0, z1 - z0); if (L < 10) continue;
    for (let s = 3; s < L; s += 12) for (const t of [1, -1]) { const x = x0 + (x1 - x0) * s / L, z = z0 + (z1 - z0) * s / L, ux = (x1 - x0) / L * t, uz = (z1 - z0) / L * t; let q = 0, sol = 0, sag = 0;
      for (const e of evler) { const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz); if (d > 48 || d < 5) continue; const on = (dx * ux + dz * uz) / d; if (on < 0.55) continue; const yan = dx * uz - dz * ux; q += e.w; if (yan > 0) sag++; else sol++; }
      if (sol && sag) a.push({ x, z, yon: Math.atan2(ux, uz), q: q + Math.min(sol, sag) + puan(x, z) }); } }
  a.sort((p, q) => q.q - p.q); const r = []; for (const c of a) if (r.every((k) => Math.hypot(k.x - c.x, k.z - c.z) > uzak)) { r.push(c); if (r.length === n) break; } return r; }
const B = S.binalar.filter((b) => b.p.length >= 6 && !b.ozel && !b.tarihi).map((b) => { const [x, z] = orta(b.p), m = alan(b.p); return { x, z, m, b, w: m > 55 && m < 260 && (b.kat || 1) <= 3 ? 1 : 0 }; });
const mer = (x, z) => Math.hypot(x - ILCE_MERKEZ[0], z - ILCE_MERKEZ[1]), tasit = S.yollar.filter((y) => !['yaya', 'ana'].includes(y.s));
const ev = sec(B.filter((b) => b.w), tasit, (x, z) => (mer(x, z) < 260 ? -9 : mer(x, z) > 1500 ? -4 : 0), 2, 350);
const duk = B.filter((b) => b.b.dukkan || b.b.zeminKat === 'dukkan' || b.b.zemin === 'dukkan' || b.b.ek?.zemin === 'dukkan').map((b) => ({ ...b, w: 1 }));
const car = duk.length > 5 ? sec(duk, tasit, (x, z) => -mer(x, z) / 200, 1, 100) : [];
console.log(`${ilce}: bina ${S.binalar.length}, konut ${B.filter((b) => b.w).length}, dükkân alanlı ${duk.length}`);
const K = al(VERI + 'koyler.json'), koyler = K.koyler.map((k) => ({ k, e: (k.binalar ?? []).filter((b) => b.tur === 'ev' || !b.tur).map((b) => { const p = b.p.flat(); const [x, z] = orta(p); return { x, z, w: 1 }; }) })).filter((q) => q.e.length > 25);
const yol = K.yollar.map((y) => ({ ...y, p: (y.n ?? y.p ?? []).flat() })), aday = [];
for (const q of koyler) { const yk = yol.filter((y) => y.p.some((v, i) => i % 2 === 0 && Math.hypot(v - q.k.x, y.p[i + 1] - q.k.z) < 400)); const [r] = sec(q.e, yk, (x, z) => -Math.hypot(x - q.k.x, z - q.k.z) / 200, 1, 100); if (r) aday.push({ ...r, ad: q.k.ad, n: q.e.length }); }
aday.sort((a, b) => b.q - a.q);
const yaz = (ad, c) => `"${ad}:${f1(c.x)},${f1(c.z)},${f3(c.yon)}"`;
console.log([ilce, ...ev.map((c, i) => yaz('ev' + (i + 1), c)), ...car.map((c) => yaz('carsi', c)), ...aday.slice(0, 2).map((c, i) => yaz('koy' + (i + 1), c))].join(' '));
console.log('köyler: ' + aday.slice(0, 2).map((c) => `${c.ad} (${c.n} ev)`).join(', '));
