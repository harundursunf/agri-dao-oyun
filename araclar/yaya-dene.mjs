// node araclar/yaya-dene.mjs — şehrin yayaları (ornek/yaya-npc.js): duvara giren, takılan, araç yolunda yürüyen, iç içe geçen var mı;
// çarşı, cadde ve mahallede kaç kişi var; kare başına kaç ms. Tarayıcısız, yarım dakika. Çizim denenmez (yaya-kalabalik-dene.mjs).
import fs from 'node:fs';
import * as THREE from '../ornek/lib/three.module.js';
import { MAHALLELER, mahalleVeriHazirla } from '../ornek/mahalle.js';
import { varsayilanTanim } from '../ornek/bina.js';
import { binaDizini, yolDizini } from '../ornek/sahne.js';
import { sokakKur } from '../ornek/sokak.js';
import { yayaNpcKur } from '../ornek/yaya-npc.js';

const oku = (f) => JSON.parse(fs.readFileSync(new URL('../ornek/' + f, import.meta.url))), sorun = [];
const sehir = oku('veri/sehir.json'), bolgeler = oku('veri/bolgeler.json'), zemin = { y: () => 0 }; mahalleVeriHazirla(sehir, {}, [...MAHALLELER, 'sinirlar'].map((a) => oku(`veri/mahalle/${a}.json`)));
const dizin = binaDizini(sehir.binalar), yd = yolDizini(sehir.yollar), tanim = new Map(sehir.binalar.map((b) => [b.id, Object.assign(varsayilanTanim(b), b.ek)]));
sokakKur(sehir, zemin, bolgeler, (_, o = {}) => new THREE.MeshLambertMaterial({ color: o.color ?? '#fff', vertexColors: !!o.vertexColors }), {}, dizin, tanim, yd); zemin.yolUstunde = yd.uzerinde;
const J = oku('modeller/yaya/yaya.json'); let bas = 0; const yer = J.kisi.map((k) => Object.fromEntries(Object.entries(J.klip[k.c]).map(([ad, c]) => { const s = { bas, n: c.n, ks: c.ks, hiz: c.hiz * k.bacak }; bas += c.n; return [ad, s]; })));
let tohum = 7; const rasgele = () => { tohum = (tohum * 1664525 + 1013904223) >>> 0; return tohum / 4294967296; };
const YER = [['çarşı', -3972, -2863, 60], ['Ağrı Caddesi', -4709, -3032, 30], ['merkez sokağı', -4100, -2900, 15], ['Çiftepınar', -4900, -2900, 4], ['Abdigör', -4350, -2100, 4], ['şehir dışı', -9000, -9000, 0]];
for (const [ad, X, Z, az] of YER) for (const mobil of ad === 'çarşı' ? [false, true] : [false]) {
  const N = yayaNpcKur(null, sehir, zemin, bolgeler, mobil ? 30 : 96, { mobil, dizin, veri: { yer }, rasgele }), say = {}, iz = new Map(); const govde = [0, 0]; let icerde = 0, yolda = 0, kaldirimli = 0, ic = 0, sicrama = 0, ornek = 0, t = 0, enUzun = 0; const D = 1 / 30, SURE = 90;
  for (let k = 0; k < SURE / D; k++) {
    const once = N.yayalar.map((w) => [w.x, w.z, w.gizli, w.gor]), s = performance.now(); N.guncelle(D, { x: X, z: Z }, null, false); const g = performance.now() - s; t += g; if (k > 30) enUzun = Math.max(enUzun, g);
    N.yayalar.forEach((w, i) => { if (!w.gizli && !once[i][2] && w.gor > once[i][3] && Math.hypot(w.x - once[i][0], w.z - once[i][1]) > 0.12) sicrama++; });
    if (k % 15 === 0) for (const w of N.yayalar) { if (w.gizli) { iz.delete(w); continue; } ornek++; const x = w.x + w.kx, z = w.z + w.kz; zemin.inceAtla = true; if (dizin.icinde(x, z) || zemin.engelMi?.(x, z)) icerde++; zemin.inceAtla = false; { let v = 0; zemin.inceYakin?.(x, z, 0.1, (e) => { const dx = x - e.x, dz = z - e.z; if (e.boy ? Math.abs(dx * e.c - dz * e.s) < e.en - 0.1 && Math.abs(dx * e.s + dz * e.c) < e.boy - 0.1 : dx * dx + dz * dz < 0.0625) v = e.boy ? 2 : 1; }); if (v) govde[v - 1]++; }
      if (w.h.kaldirim[w.i] && !w.h.yaya) { kaldirimli++; if (yd.uzerinde(x, z)) yolda++; } for (const q of N.yayalar) if (q !== w && !q.gizli && Math.hypot(q.x + q.kx - x, q.z + q.kz - z) < 0.3) ic++;
      if (w.tur === 'yuru') { const e = iz.get(w); if (!e) iz.set(w, [x, z, k, 0]); else e[3] = Math.max(e[3], Math.hypot(x - e[0], z - e[1])); } }
  }
  for (const w of N.yayalar) if (!w.gizli) say[w.tur] = (say[w.tur] ?? 0) + 1; const top = Object.values(say).reduce((a, b) => a + b, 0), takili = [...iz].filter(([w, e]) => SURE / D - e[2] > 20 / D && e[3] < 3).length;
  console.log(`${ad}${mobil ? ' (telefon)' : ''}: ${top} kişi ${JSON.stringify(say)} · duvarda ${icerde}/${ornek} · gövdede ${govde[0]}, park eden arabada ${govde[1]} · araç yolunda ${yolda}/${kaldirimli} · iç içe ${ic} · sıçrama ${sicrama} · takılı ${takili} · ${(t / (SURE / D)).toFixed(3)} ms/kare, en uzun ${enUzun.toFixed(1)}`);
  if (top < (mobil ? az * 0.4 : az) || (!az && top)) sorun.push(`${ad}: kişi sayısı ${top}`); if (icerde > ornek * 0.003) sorun.push(`${ad}: duvarda yaya`); if (yolda > kaldirimli * 0.12) sorun.push(`${ad}: araç yolunda yürüyen çok`); if (sicrama) sorun.push(`${ad}: sıçrama`); if (takili > 1) sorun.push(`${ad}: takılı yaya`);
}
// araba kalabalığın içine gelince: önündeki yaya yana çekilir, araba gidince yerine döner
{ const N = yayaNpcKur(null, sehir, zemin, bolgeler, 96, { dizin, veri: { yer }, rasgele }), A = { x: -3972, z: -2863, hiz: 0 }; for (let k = 0; k < 60; k++) N.guncelle(1 / 30, A, A, true); let ic = 0, or = 0; const w = N.yayalar.filter((q) => !q.gizli && q.tur === 'yuru').sort((a, b) => Math.hypot(a.x - A.x, a.z - A.z) - Math.hypot(b.x - A.x, b.z - A.z))[0]; A.x = w.x + Math.sin(w.yon) * 5; A.z = w.z + Math.cos(w.yon) * 5;
  for (let k = 0; k < 600; k++) { N.guncelle(1 / 30, A, A, true); if (k % 5 === 0) for (const q of N.yayalar) if (!q.gizli && q.tur === 'yuru') { or++; if (Math.hypot(q.x + q.kx - A.x, q.z + q.kz - A.z) < 0.9) ic++; } } console.log(`duran arabanın içinden geçen ${ic}/${or}`); if (ic > 6) sorun.push('yaya duran arabanın içinden geçiyor'); }
console.log(sorun.length ? 'SORUN\n' + sorun.join('\n') : 'sorun yok'); process.exitCode = sorun.length ? 1 : 0;
