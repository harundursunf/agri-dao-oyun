// Oyulmuş dere yatağında ve yarda sürüş (tarayıcısız): gerçek köy zemini, 4x4 ve kasaba arabası. Yatağı dik geçer, içinde boyuna gider, yardan iner.
// Bakılan: araba takılıp kalıyor mu, zemine gömülüyor mu, savruluyor mu. Kullanım: node araclar/koy-ince-surus.mjs   (saniyeler sürer)
import fs from 'node:fs';
import { AraziSurus, Surus } from '../ornek/surus.js';
import { inceZeminKur } from '../ornek/koy-ince-zemin.js';
const oku = (f) => JSON.parse(fs.readFileSync('ornek/veri/' + f, 'utf8')), V = oku('koyler.json'), K = V.karo, T = oku('koy/zemin.json'), ham = fs.readFileSync('ornek/veri/koyler.bin'), H16 = new Uint16Array(ham.buffer, ham.byteOffset, ham.length / 2), NN = K.n * K.n, DT = 1 / 60;
class Izgara { constructor(b, h) { Object.assign(this, b); this.h = h; this.x1 = b.x0 + 1000; this.z1 = b.z0 + 1000; }
  yukseklik(x, z) { const fx = Math.min(Math.max((x - this.x0) / 20, 0), this.nx - 1.000001), fz = Math.min(Math.max((z - this.z0) / 20, 0), this.nz - 1.000001), i = Math.floor(fx), j = Math.floor(fz), s = fx - i, t = fz - j, n = this.nx, h = this.h, a = h[j * n + i], b = h[j * n + i + 1], c = h[(j + 1) * n + i], d = h[(j + 1) * n + i + 1]; return s + t <= 1 ? a + (b - a) * s + (c - a) * t : d + (c - d) * (1 - s) + (b - d) * (1 - t); } }
let hata = 0; const kontrol = (ad, ok, ek) => { console.log((ok ? 'tamam ' : 'HATA  ') + ad.padEnd(54) + ek); if (!ok) hata++; };
const karo = new Map(K.liste.map(([a, b], i) => { const h = new Float32Array(NN); for (let k = 0; k < NN; k++) h[k] = 1000 + H16[i * NN + k] / 10; return [a + ',' + b, new Izgara({ x0: K.x0 + a * 1000, z0: K.z0 + b * 1000, dx: 20, dz: 20, nx: K.n, nz: K.n }, h)]; }));
const tanim = Object.values(T); await inceZeminKur({ karolar: karo.values(), tanim, evler: [], yolUzak: (x, z, e) => e, mobil: false });
const y = (x, z) => karo.get(Math.floor((x - K.x0) / 1000) + ',' + Math.floor((z - K.z0) / 1000)).yukseklik(x, z), D = tanim[0].dereler[0], suda = (x, z) => { let e = 1e9; for (const [a, b] of D.n) e = Math.min(e, Math.hypot(a - x, b - z)); return e < 2; };
const zemin = { yuzeyY: y, yolY: y, y, zeminTuru: (x, z) => (suda(x, z) ? 'camur' : 'cayir'), camur: (x, z) => (suda(x, z) ? 0.9 : 0), icinde: () => true, hava: { kar: 0, islaklik: 0 } }, dizin = { icinde: () => false };
const dene = (ad, Sinif, bas, hiz, sn, enAz, gaz = true) => { const s = new Sinif(zemin, dizin, bas); if (Sinif === AraziSurus) { s.oz.R = 0.47; s.l4 = false; } s.sifirla?.(); s.hiz = hiz; let yol = 0, dip = 0, yat = 0, eg = 0, bozuk = false;
  for (let t = 0; t < sn; t += DT) { const a = s.x, b = s.z; s.guncelle(DT, { gaz }); yol += Math.hypot(s.x - a, s.z - b); if (!Number.isFinite(s.x + s.z + (s.y ?? 0))) { bozuk = true; break; } dip = Math.min(dip, (s.y ?? y(s.x, s.z)) - y(s.x, s.z)); yat = Math.max(yat, Math.abs(s.yatis ?? 0)); eg = Math.max(eg, Math.abs(s.egim ?? 0)); }
  const ote = Math.hypot(s.x - bas.x, s.z - bas.z); kontrol(ad, !bozuk && ote > enAz && dip > -0.6 && yat < 1.2, `ilerleme ${ote.toFixed(0)} m · en çok gömülme ${(-dip * 100).toFixed(0)} cm · yatış ${(yat * 57.3).toFixed(0)}° · eğim ${(eg * 57.3).toFixed(0)}° · son hız ${(s.hiz * 3.6).toFixed(0)} km/sa`); };
for (const [i, yer] of [[70, 'batı'], [125, 'köy içi'], [185, 'köy'], [240, 'kuzey']]) { const [ax, az] = D.n[i - 1], [bx, bz] = D.n[i + 1], l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l, [px, pz] = D.n[i];
  for (const [ad, S, hiz] of [['4x4', AraziSurus, 6], ['araba', Surus, 6]]) dene(`${ad}: yatağı dik geçer (${yer})`, S, { x: px - nx * 20, z: pz - nz * 20, yon: Math.atan2(nx, nz) }, hiz, 14, ad === '4x4' ? 24 : 8);
  dene(`4x4: yatağın içinde gider (${yer})`, AraziSurus, { x: px, z: pz, yon: Math.atan2(bx - ax, bz - az) }, 4, 5, 8); }
{ const q = tanim[0].yarlar[0], i = q.n.length >> 1, [ax, az] = q.n[i - 1], [bx, bz] = q.n[i + 1], l = Math.hypot(bx - ax, bz - az), nx = (-(bz - az) / l) * q.y, nz = ((bx - ax) / l) * q.y, [px, pz] = q.n[i];
  dene('4x4: yardan aşağı düşer, yoluna devam eder', AraziSurus, { x: px - nx * 15, z: pz - nz * 15, yon: Math.atan2(nx, nz) }, 8, 8, 20); }
console.log(hata ? `${hata} hata` : 'hepsi tamam'); process.exitCode = hata ? 1 : 0;
