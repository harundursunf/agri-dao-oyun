// Bölünmüş ana yolda kır trafiği (ornek/kir-trafik.js), tarayıcısız: ters yönde araç var mı, sollama yapılıyor mu, araçlar iç içe giriyor mu.
//   node araclar/anayol-trafik-dene.mjs [ilçe] [dakika]      oyuncu sağ şeritte 60 km/sa gider, sonra durur
import './ilce-uc.mjs';
import * as THREE from '../ornek/lib/three.module.js';
const { ilceKur } = await import('./anayol-dene.mjs'), { kirTrafikKur } = await import('../ornek/kir-trafik.js');
const il = process.argv[2] ?? 'patnos', dk = +(process.argv[3] ?? 6), { yollar, A, kovaAl, kasabada } = ilceKur(il);
const Z = A.zincir.filter((z) => z.bolunmus).sort((a, b) => b.n - a.n)[0], yer = (s) => { const k = Math.min(Z.n - 2, Math.max(0, Math.floor(s / 8))), P = Z.P, x = P[k * 3], z = P[k * 3 + 1], dx = P[k * 3 + 3] - x, dz = P[k * 3 + 4] - z, l = Math.hypot(dx, dz) || 1; return { x: x - (dz / l) * 1.05, z: z + (dx / l) * 1.05, yon: Math.atan2(dx / l, dz / l), fx: dx / l, fz: dz / l }; };
const surus = { x: 0, z: 0, yon: 0, hiz: 16.7, oz: { yariEn: 0.9, burun: 2.2 } }, ctx = { yolAgi: { yollar, surum: 1, ilceVar: true }, kip: { aktifAd: 'arac' }, d: { surus } }, kamera = { position: new THREE.Vector3(), getWorldDirection: (v) => v.set(surus.fx, 0, surus.fz) };
const T = kirTrafikKur(ctx, { sahne: new THREE.Group(), geceAl: () => 0, zemin: { yuzeyY: () => 0, y: () => 0, zeminTuru: () => 'asfalt' } }), DT = 1 / 30;
let s = 2500, ters = new Set(), sollayan = new Set(), ic = 0, kare = 0, gecen = 0, durT = 0, kacis = 0, sure = 0; const onde = new Map(), sira = new Map(); let no = 0;
for (let t = 0; t < dk * 60; t += DT) {
  const dur = t > dk * 60 * 0.6; surus.hiz = dur ? 0 : 16.7; s += surus.hiz * DT; Object.assign(surus, yer(s)); kamera.position.set(surus.x, 2, surus.z);
  const t0 = performance.now(); T.guncelle(DT, kamera); sure += performance.now() - t0; kare++;
  for (const a of T.araclar) {
    if (!sira.has(a)) sira.set(a, no++); const k = a.kenar; if (!k) continue;
    if (k.sinif === 'ana') for (const q of kovaAl(Math.floor(a.x / 40), Math.floor(a.z / 40)) ?? []) { const ex = q.bx - q.ax, ez = q.bz - q.az, L = Math.hypot(ex, ez) || 1, u = ((a.x - q.ax) * ex + (a.z - q.az) * ez) / L / L; if (u < 0 || u > 1 || !q.yol.ty || q.yol.tur !== 'ana') continue; if (Math.abs(((a.x - q.ax) * -ez + (a.z - q.az) * ex) / L) < 3 && (ex * k.fx + ez * k.fz) / L < -0.9) { if (process.env.AYRINTI && !ters.has(sira.get(a))) console.log('ters', a.tur, Math.round(a.x), Math.round(a.z), 'o', a.o.toFixed(1), 'kenar', JSON.stringify([k.ax, k.az, k.bx, k.bz].map(Math.round)), 'sollar', !!k.sollar, 'yol', q.yol.ad, [q.ax, q.az, q.bx, q.bz].map(Math.round).join()); ters.add(sira.get(a)); } }
    if (a.sol) sollayan.add(sira.get(a));
    const il2 = (a.x - surus.x) * surus.fx + (a.z - surus.z) * surus.fz, yn = (a.x - surus.x) * -surus.fz + (a.z - surus.z) * surus.fx; if (Math.abs(yn) < 6 && Math.abs(il2) < 120) { const e = onde.get(a); if (e < -5 && il2 > 5) { gecen++; onde.set(a, 9); } else if (e === undefined) onde.set(a, il2); } else onde.delete(a);
    for (const b of T.araclar) if (b !== a && b.kenar && a.kenar.fx * b.kenar.fx + a.kenar.fz * b.kenar.fz > 0.9) { const i2 = Math.abs((b.x - a.x) * k.fx + (b.z - a.z) * k.fz), y2 = Math.abs((b.x - a.x) * -k.fz + (b.z - a.z) * k.fx); if (i2 < a.olcu.yariBoy + b.olcu.yariBoy - 0.3 && y2 < a.olcu.yariEn + b.olcu.yariEn - 0.1) { ic++; if (process.env.AYRINTI && ic % 300 === 1) console.log(t.toFixed(0), dur ? 'oyuncu duruyor' : '', [a, b].map((q) => `${q.tur} o ${q.o.toFixed(1)} sol ${q.sol} hız ${q.hiz.toFixed(1)} t ${q.t.toFixed(2)} L ${q.kenar.L.toFixed(0)} ${q.kenar.sinif} ${Math.hypot(q.x - surus.x, q.z - surus.z).toFixed(0)} m`).join(' | '), 'boyuna', i2.toFixed(1)); } }
  }
}
console.log(`${il}: ${dk} dk, ${no} araç · ters yönde ${ters.size} · sollayan ${sollayan.size} · oyuncuyu geçen ${gecen} · iç içe kare ${ic / 2} / ${kare} · ${(sure / kare).toFixed(3)} ms/kare`);
if (ters.size) process.exitCode = 1;
