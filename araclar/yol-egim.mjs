// Kasaba yollarının eğimi, tarayıcısız: oyundaki yol yüzeyi arazi ızgarasını izler; burada aynı yükseltiyle her yolun boyuna eğimi ölçülür.
// Uyduda düz görünen bir sokakta dik ya da dişli kesit, yükselti verisinin çatıları toprak sanmasından gelir (ızgara 16 m, kaynak 30 m).
// Kullanım: node araclar/yol-egim.mjs [en az eğim %, varsayılan 14] [x0,z0,x1,z1]
import fs from 'node:fs';
import { registerHooks } from 'node:module';
const lib = new URL('../ornek/lib/', import.meta.url).href; registerHooks({ resolve: (ad, b, devam) => devam(ad === 'three' ? lib + 'three.module.js' : ad.startsWith('three/addons/') ? lib + 'jsm/' + ad.slice(13) : ad, b) });
const { mahalleVeriHazirla, MAHALLELER } = await import('../ornek/mahalle.js'), { Izgara } = await import('../ornek/sahne.js'), V = new URL('../ornek/veri/', import.meta.url), oku = (f) => JSON.parse(fs.readFileSync(new URL(f, V), 'utf8'));
const sehir = oku('sehir.json'), meta = oku('meta.json').yakin, bin = fs.readFileSync(new URL('yakin.bin', V)), h = new Float32Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length)), G = new Izgara(meta, h), ESIK = +(process.argv[2] ?? 14);
const sinir = oku('mahalle/sinirlar.json').sinirlar, { icindeMi } = await import('../ornek/mahalle.js');
const KUTU = process.argv[3]?.split(",").map(Number);
mahalleVeriHazirla(sehir, {}, [...MAHALLELER, 'sinirlar'].map((a) => oku(`mahalle/${a}.json`)));
const ADIM = 4, PENCERE = 4, dilim = [0, 0, 0, 0, 0, 0], dik = [], dis = []; let top = 0; // pencere: 16 m
sehir.yollar.forEach((y, no) => {
  const P = []; let kal = 0; // yol boyunca 4 m'de bir nokta
  for (let i = 2; i < y.p.length; i += 2) { const [a, b, c, d] = [y.p[i - 2], y.p[i - 1], y.p[i], y.p[i + 1]], L = Math.hypot(c - a, d - b); let t = kal; for (; t < L; t += ADIM) P.push([a + ((c - a) * t) / L, b + ((d - b) * t) / L]); kal = t - L; }
  if (!P.length || !G.icinde(...P[0])) return; if (KUTU && !(P[0][0] > KUTU[0] && P[0][0] < KUTU[2] && P[0][1] > KUTU[1] && P[0][1] < KUTU[3])) return; const H = P.map((q) => G.yukseklik(...q)), E = [];
  for (let i = 0; i + PENCERE < P.length; i++) E.push(((H[i + PENCERE] - H[i]) / (ADIM * PENCERE)) * 100);
  E.forEach((e, i) => { top++; dilim[Math.min(5, Math.floor(Math.abs(e) / 4))]++; if (Math.abs(e) >= ESIK) dik.push([Math.abs(e), no, ...P[i + 2], y]); });
  for (let i = 0; i + 8 < E.length; i++) { const f = Math.abs(E[i + 8] - E[i]); if (f >= ESIK && E[i] * E[i + 8] < 0) dis.push([f, no, ...P[i + 6], y]); } // 32 m içinde çıkış inişe dönüyor
});
const yaz = (ad, L) => { const tut = []; for (const q of L.sort((a, b) => b[0] - a[0])) if (!tut.some((t) => Math.hypot(t[2] - q[2], t[3] - q[3]) < 60)) tut.push(q);
  console.log(`${ad}: ${tut.length} yer`); for (const q of tut.slice(0, 25)) console.log(`  %${q[0].toFixed(0)} yol ${q[1]} (${q[2].toFixed(0)}, ${q[3].toFixed(0)}) ${sinir.find((s) => icindeMi(q[2], q[3], s.p))?.ad ?? 'dışarıda'} · ${q[4].ad ?? q[4].s} g${q[4].g}`); };
console.log(`${sehir.yollar.length} yol, ${top} ölçüm · eğim dağılımı ` + ['0-4', '4-8', '8-12', '12-16', '16-20', '20+'].map((a, i) => `%${a}: ${((dilim[i] * 100) / top).toFixed(1)}`).join(' · '));
yaz(`eğimi %${ESIK} üstü`, dik); yaz('kısa mesafede çıkıp inen (diş)', dis);
