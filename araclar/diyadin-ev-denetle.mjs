// Kasaba evleri yamaca nasıl oturuyor: tarayıcısız, ~20 sn. Oyunun kendi bina kurucusu (ornek/bina.js) her evi kurar, tabanı ve pencere altı arazinin kotuyla karşılaştırılır.
//   node araclar/diyadin-ev-denetle.mjs [ilçe=diyadin]     N=20 satır sayısı
//   havada : duvarın altı çizilen araziden yukarıda (altından boşluk görünür)
//   gömülü : pencereli duvarın önünde toprak pencere altından yukarıda (en az 60 cm boyunca)
//   kot farkı : tabanın en alçak ve en yüksek köşesi
const { dunyaKurNode, evKaydi } = await import('./diyadin-dunya.mjs');
const N = +(process.env.N ?? 15), ilce = process.argv[2] ?? 'diyadin', D = await dunyaKurNode({ ilce, koyler: false, yapilar: ilce === 'diyadin' }), { zemin, temiz, V, d } = D, f = (v) => v.toFixed(1);
const ALC = V.sehir.araziAlcalt ?? [], IZ = zemin.yakin, dusK = new Map(), dus = (i, j) => { const k = j * IZ.nx + i; let v = dusK.get(k); if (v === undefined) { const x = IZ.x0 + i * IZ.dx, z = IZ.z0 + j * IZ.dz; v = 0; for (const b of ALC) if (typeof b.dus === 'number' && x >= b.x0 + IZ.dx && x <= b.x1 - IZ.dx && z >= b.z0 + IZ.dx && z <= b.z1 - IZ.dx) v = Math.max(v, b.dus); dusK.set(k, v); } return v; };
const inen = (x, z) => { const a = (x - IZ.x0) / IZ.dx, b = (z - IZ.z0) / IZ.dz, i = Math.floor(a), j = Math.floor(b), p = a - i, q = b - j, A = dus(i, j), B = dus(i + 1, j), C = dus(i, j + 1), E = dus(i + 1, j + 1); return p + q <= 1 ? A + (B - A) * p + (C - A) * q : E + (C - E) * (1 - p) + (B - E) * (1 - q); };
const yer = (x, z) => (inen(x, z) > 0.05 ? zemin.y(x, z) : temiz.y.call(zemin, x, z)); // çizilen arazi: kanyonun indirdiği düğümde kanyonun kendi yüzeyi
const say = { ev: 0, fark: [0, 0, 0, 0] }, hava = [], gom = [], fark = [];
for (const [id, T] of d.binaTanim ?? d.tanimlar) {
  if (T.ozel || !T.taban?.length) continue; const K = evKaydi(() => d.bina.geometri(T)); if (!K) continue; say.ev++;
  const p = K.p, m = [p.filter((_, i) => !(i % 2)).reduce((a, b) => a + b, 0) / (p.length / 2), p.filter((_, i) => i % 2).reduce((a, b) => a + b, 0) / (p.length / 2)], F = K.yMax - K.yMin; say.fark[Math.min(3, Math.floor(F))]++; if (F > 2) fark.push([F, id, m, T.kat]);
  let h = -1e9, g = 0, gy = null, gK = 0; for (const e of K.E) { const n = Math.max(2, Math.ceil(e.L / 0.5)); let ust = 0; for (let i = 0; i <= n; i++) { const x = e.ax + (e.ex * e.L * i) / n, z = e.az + (e.ez * e.L * i) / n; h = Math.max(h, K.taban - yer(x, z)); const Y = K.yuz.get(e.k); if (Y?.pen) { const y = yer(x + e.nx * 0.4, z + e.nz * 0.4) - Y.alt; if (y > 0.05) { ust += e.L / n; if (y > gy) { gy = y; gK = Y.on ? 1 : 0; } } } } g = Math.max(g, ust); }
  if (h > 0.02) hava.push([h, id, m, T.kat]); if (g > 0.6) gom.push([gy, id, m, T.kat, g, gK]);
}
const yaz = (ad, L, ek = () => '') => { L.sort((a, b) => b[0] - a[0]); console.log(`${ad} ${L.length}: ` + L.slice(0, N).map((q) => `${q[0].toFixed(2)} m ${q[1]} (${f(q[2][0])},${f(q[2][1])}) ${q[3]} kat${ek(q)}`).join(' · ')); };
console.log(`${ilce}: ${say.ev} ev · tabanında kot farkı <1 m ${say.fark[0]}, 1–2 m ${say.fark[1]}, 2–3 m ${say.fark[2]}, >3 m ${say.fark[3]}`);
yaz('havada', hava); yaz('gömülü pencere', gom, (q) => ` ${f(q[4])} m boyunca${q[5] ? ' ÖN YÜZ' : ''}`); yaz('kot farkı 2 m üstü', fark); process.exit(0);
