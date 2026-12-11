// Duman testi: tarayıcı açmadan dünyayı Node'da kurar, bozuk sayı (NaN) arar, arabayı 40 sn sürer.
import fs from 'node:fs';
import path from 'node:path';
import { dunyaKur, yenidenOrnekle } from './sahne.js';

const V = path.join(import.meta.dirname, 'veri');
const oku = (f) => fs.readFileSync(path.join(V, f));
const okuIstegeBagli = (f) => { const p = path.join(V, f); return fs.existsSync(p) ? new Uint8Array(fs.readFileSync(p)) : null; };
const f32 = (b) => new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const meta = JSON.parse(oku('meta.json')), sehir = JSON.parse(oku('sehir.json'));
const ortu = { yakin: okuIstegeBagli('yakin-ortu.bin'), uzak: okuIstegeBagli('uzak-ortu.bin') };

let t = performance.now();
const ekler = Object.fromEntries(Object.entries(meta.ekler ?? {}).map(([k, b]) => [k, f32(oku(b.dosya))]));
const yerler = JSON.parse(oku('yerler.json'));
const d = dunyaKur(meta, f32(oku('yakin.bin')), f32(oku('uzak.bin')), sehir, { ortu, ekler, yerler });
const kurulum = performance.now() - t;
// tembel bina ayrıntılarını da üret (sınama için; oyunda yaklaşınca üretilir)
t = performance.now();
for (const n of d.nesneler) n.traverse((o) => o.ayrintiUret?.());
const ayrintiSure = performance.now() - t;

let ucgen = 0, kose = 0, bozuk = 0, cagri = 0;
let lodSade = 0;
for (const n of d.nesneler) n.traverse((o) => {
  if (o.parent?.isLOD && o.parent.levels[1]?.object === o) { lodSade += o.geometry.index.count / 3; return; }
  if (!o.isMesh) return;
  cagri++;
  if (!o.geometry.attributes.position) return;
  const g = o.geometry, p = g.attributes.position.array, col = g.attributes.color?.array;
  kose += g.attributes.position.count * (o.isInstancedMesh ? o.count : 1);
  ucgen += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1);
  for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) { bozuk++; break; }
  if (col) for (let i = 0; i < col.length; i++) if (!Number.isFinite(col[i])) { bozuk++; break; }
  if (g.boundingSphere && !Number.isFinite(g.boundingSphere.radius)) bozuk++;
});
console.log(`kurulum ${kurulum.toFixed(0)} ms (+ tüm bina ayrıntısı ${ayrintiSure.toFixed(0)} ms) · nesne ${cagri} · köşe ${(kose / 1e6).toFixed(2)} M · üçgen ${(ucgen / 1e6).toFixed(2)} M · bozuk ${bozuk}`);
console.log(`uzak (sade) bina üçgeni ${(lodSade / 1e6).toFixed(2)} M (yakında çizilmez)`);
console.log(`parça: yol ${d.sayi.yol}, bina ${d.sayi.binaParca}, ağaç ${d.sayi.agac}, köprü ${d.zemin.kopruler.length}`);

const s = d.surus, mesafe = () => Math.hypot(s.x - d.hedef.x, s.z - d.hedef.z);
console.log(`başlangıç: y ${s.y.toFixed(1)} m, saraya ${mesafe().toFixed(0)} m, saray zemini ${d.hedef.y.toFixed(1)} m`);
// otopilot: "İshak Paşa Sarayı yolu" noktalarından önümüzde 12–30 m'de olup saraya daha yakın olana dümen kır
const rota = sehir.yollar.filter((y) => y.ad === 'İshak Paşa Sarayı yolu').flatMap((y) => yenidenOrnekle(y.p, 3));
let enYakin = Infinity, sure = 0;
for (let i = 0; i < 300 * 60 && mesafe() > 30; i++) {
  const m = mesafe();
  const aday = rota.filter(([x, z]) => { const r = Math.hypot(x - s.x, z - s.z); return r > 12 && r < 30 && Math.hypot(x - d.hedef.x, z - d.hedef.z) < m; });
  let sol = false, sag = false;
  if (aday.length) {
    const [x, z] = aday.sort((a, b) => Math.hypot(a[0] - d.hedef.x, a[1] - d.hedef.z) - Math.hypot(b[0] - d.hedef.x, b[1] - d.hedef.z))[0];
    let fark = Math.atan2(x - s.x, z - s.z) - s.yon; fark = Math.atan2(Math.sin(fark), Math.cos(fark));
    sol = fark > 0.04; sag = fark < -0.04;
  }
  s.guncelle(1 / 60, { gaz: s.hiz < 14, fren: s.hiz > 17, sol, sag });
  enYakin = Math.min(enYakin, mesafe()); sure = i / 60;
  if (process.env.IZ && i % 300 === 0) console.log(`  ${sure.toFixed(0)}s (${s.x.toFixed(0)},${s.z.toFixed(0)}) y${s.y.toFixed(0)} hız${(s.hiz*3.6).toFixed(0)} aday${aday.length}`);
}
console.log(`otopilot ${sure.toFixed(0)} sn: konum (${s.x.toFixed(0)}, ${s.z.toFixed(0)}), y ${s.y.toFixed(1)}, saraya en yakın ${enYakin.toFixed(0)} m`);
for (let i = 0; i < 40 * 60; i++) s.guncelle(1 / 60, { gaz: true });
console.log(`40 sn gaz: konum (${s.x.toFixed(0)}, ${s.z.toFixed(0)}), y ${s.y.toFixed(1)}, hız ${(s.hiz * 3.6).toFixed(0)} km/sa, saraya ${mesafe().toFixed(0)} m`);
for (let i = 0; i < 5 * 60; i++) s.guncelle(1 / 60, { fren: true });
console.log(`5 sn fren: hız ${(s.hiz * 3.6).toFixed(0)} km/sa`);
if (bozuk || ![s.x, s.y, s.z, s.hiz].every(Number.isFinite)) { console.error('HATA: bozuk sayı var'); process.exit(1); }
// Ağrı Dağı ek arazisi: zirve yüksekliği ve zemin sorgusunun ek ızgarayı kullandığı
const zirve = d.zemin.y(14603, -20135);
console.log(`Ağrı Dağı zirvesi (ek ızgara): ${zirve.toFixed(0)} m · ızgara: ${d.zemin.izgara(14603, -20135).ad ?? 'uzak'}`);
if (!(zirve > 4900)) { console.error('HATA: Ağrı Dağı ek arazisi yüklenmedi'); process.exit(1); }
// Şantiye: kazılabilir zemin
if (d.kazi) {
  const k = d.kazi, [cx, cz] = [(k.x0 + k.x1) / 2, (k.z0 + k.z1) / 2], y0 = d.zemin.y(cx, cz);
  const alinan = k.kaz(cx, cz, 2.5, 3), y1 = d.zemin.y(cx, cz);
  k.dok(cx + 20, cz, 3, alinan); const y2 = d.zemin.y(cx + 20, cz) - k.taban[Math.round((cz - k.z0) / k.adim) * k.nx + Math.round((cx + 20 - k.x0) / k.adim)];
  const kenarFark = Math.abs(d.zemin.y(k.x0, cz) - d.zemin.izgara(k.x0 - 1, cz).yukseklik(k.x0, cz));
  console.log(`şantiye ${k.nx}×${k.nz} · kazı ${alinan.toFixed(2)} m³, zemin ${y0.toFixed(2)} → ${y1.toFixed(2)} m · döküm yığını +${y2.toFixed(2)} m · kenar dikişi farkı ${kenarFark.toFixed(3)} m`);
  if (!(y1 < y0) || !(y2 > 0) || kenarFark > 0.05) { console.error('HATA: kazı alanı'); process.exit(1); }
}
console.log(`cami ${[...d.binaTanim.values()].filter((T) => T.tur === "cami").length} · resmî ${[...d.binaTanim.values()].filter((T) => T.tur === "resmi").length}`);
