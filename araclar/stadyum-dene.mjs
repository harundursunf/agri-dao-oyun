// node araclar/stadyum-dene.mjs — ilçe stadı (ornek/stadyum.js) tarayıcısız denetimi: çizim ve üçgen bütçesi, ağda bozuk sayı, sahanın düzlüğü,
// tel çit ya da tribün yola/binaya giriyor mu. Birkaç saniye.
import fs from 'node:fs';
const sahteG = new Proxy({}, { get: (_, k) => (k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => sahteG, style: {} }) };
const { stadyumKur, stadyumZeminDuzle, stadyumVeriHazirla, STADYUM } = await import('../ornek/stadyum.js');
const { mahalleVeriHazirla, icindeMi, MAHALLELER } = await import('../ornek/mahalle.js');
const V = new URL('../ornek/veri/', import.meta.url), oku = (f) => JSON.parse(fs.readFileSync(new URL(f, V)));
const m = oku('meta.json').yakin, b = fs.readFileSync(new URL('yakin.bin', V)), H = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), sehir = oku('sehir.json');
mahalleVeriHazirla(sehir, {}, [...MAHALLELER, 'sinirlar'].map((a) => oku(`mahalle/${a}.json`)));
const sorun = [], silinen = stadyumVeriHazirla(sehir), dugum = stadyumZeminDuzle(m, H);
const y = (x, z) => { const fx = (x - m.x0) / m.dx, fz = (z - m.z0) / m.dz, i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, n = m.nx, a = H[j * n + i], q = H[j * n + i + 1], c = H[(j + 1) * n + i], d = H[(j + 1) * n + i + 1]; return tx + tz <= 1 ? a + (q - a) * tx + (c - a) * tz : d + (c - d) * (1 - tx) + (q - d) * (1 - tz); };
console.log(`düzleştirilen ızgara noktası ${dugum}, silinen dolgu bina ${silinen}`);
for (const mobil of [false, true]) {
  const zemin = { y }, s = stadyumKur(zemin, { mobil }); console.log(mobil ? 'telefon' : 'masaüstü', s.sayi, s.grup.children.map((c) => `${c.name.slice(8)} ${c.geometry.index.count / 3}`).join(', '));
  for (const c of s.grup.children) for (const k of ['position', 'normal', 'uv', 'color']) if (c.geometry.attributes[k].array.some((v) => !Number.isFinite(v))) sorun.push(`${c.name}: ${k} içinde sayı olmayan değer`);
  if (s.sayi.ucgen > (mobil ? 40000 : 70000) || s.sayi.cizim > 12) sorun.push('bütçe aşıldı');
  if (mobil) continue;
  const mes = (p, x, z) => { let en = 1e9; for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], t = Math.max(0, Math.min(1, ((x - p[i - 2]) * dx + (z - p[i - 1]) * dz) / (dx * dx + dz * dz || 1))); en = Math.min(en, Math.hypot(x - p[i - 2] - t * dx, z - p[i - 1] - t * dz)); } return en; };
  const yakinYol = sehir.yollar.filter((q) => q.s !== 'yaya' && mes(q.p, STADYUM.x, STADYUM.z) < 200), yakinBina = sehir.binalar.filter((q) => q.p?.length >= 6 && q.ozel !== 'stadyum' && Math.hypot(q.p[0] - STADYUM.x, q.p[1] - STADYUM.z) < 200), bul = new Map();
  const bak = (x, z, ad) => { for (const q of yakinYol) { const d = mes(q.p, x, z) - q.g / 2; if (d < 0.3) { const k = `${ad} yolda: ${q.ad || q.not || q.s} g ${q.g}`; if (!(bul.get(k)?.d <= d)) bul.set(k, { d, x, z }); } } for (const q of yakinBina) if (icindeMi(x, z, q.p)) bul.set(`${ad} binada: ${q.id}`, { d: 0, x, z }); };
  for (const [ax, az, bx, bz] of s.tel) { const n = Math.ceil(Math.hypot(bx - ax, bz - az)); for (let i = 0; i <= n; i++) bak(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, 'çit'); }
  const T = STADYUM.taban; for (let k = 0; k < 4; k++) for (let i = 0; i <= 20; i++) bak(T[k][0] + ((T[(k + 1) % 4][0] - T[k][0]) * i) / 20, T[k][1] + ((T[(k + 1) % 4][1] - T[k][1]) * i) / 20, 'tribün');
  for (const [k, v] of bul) sorun.push(`${k} (${v.x.toFixed(1)}, ${v.z.toFixed(1)}; pay ${v.d.toFixed(1)} m)`);
  if (!zemin.engelMi(s.tel[0][0], s.tel[0][1])) sorun.push('çit aracı durdurmuyor');
}
console.log(sorun.length ? 'SORUN:\n  ' + sorun.join('\n  ') : 'sorun yok'); process.exit(sorun.length ? 1 : 0);
