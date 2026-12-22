// Mahalle çizimi denetimi: birbirini ezen binalar, yola/kaldırıma taşan binalar, üst üste binen parça alanları.
// Kullanım: node araclar/mahalle-denetle.mjs <mahalle> [--taslak] [--duzelt]   (--taslak: bitmemiş parçaları da denetle)
//   --duzelt: dikdörtgen (k) binaları dosyada düzeltir. Aynı parçada üst üste binen iki binadan v'de güneydeki (eğiklikle
//   daha çok kayan uzun bina) kısa olanın bittiği yerden başlar, u'da sağdaki soldakinin bittiği yerden. Yola/kaldırıma
//   taşan kenar yolun gerisine çekilir. Sonra yeniden denetler.
//   Yollar oyundaki gibi düzeltilmiş hâliyle (mahalle dosyası + yollar.json); kaldırım her yana 1,8 m (sahne.js).
//   Binalar zemin tabanıyla (eğik çekim düzeltmesi uygulanmış, oyundaki gibi). Çıkış kodu: sorun varsa 1.
import fs from 'node:fs';
import path from 'node:path';
import { KOK } from './uydu-ortak.mjs';
import { binaTabani, binaZemini, parcaDonusum, yollariDuzelt, alanHalka, MAHALLELER } from '../ornek/mahalle.js';

const [MAH] = process.argv.slice(2), TASLAK = process.argv.includes('--taslak'), DUZELT = process.argv.includes('--duzelt');
const dosya = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/mahalle', MAH + '.json'), 'utf8'));
const sehir = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/sehir.json'), 'utf8'));
yollariDuzelt(sehir, MAHALLELER.map((a) => (a === MAH ? dosya : JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/mahalle', a + '.json'), 'utf8'))))); sehir.yollar = sehir.yollar.filter((y) => !y.kaldir); // sokak düzeltmeleri dosyalar arasında birbirine dayanır
const parcalar = dosya.parcalar.filter((p) => TASLAK || p.durum !== 'taslak');
const icindeMi = (x, z, p) => { let ic = false; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic; } return ic; };
// çokgen içinden ~0,5 m aralıklı örnek noktalar (kenardan 0,3 m içeride: bitişik nizam binalar sorun sayılmaz)
function ornekler(p) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
  const o = [], kenar = (x, z) => { let en = Infinity; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, ax = p[i], az = p[i + 1], ex = p[j] - ax, ez = p[j + 1] - az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)); en = Math.min(en, Math.hypot(ax + ex * t - x, az + ez * t - z)); } return en; };
  for (let x = x0; x <= x1; x += 0.5) for (let z = z0; z <= z1; z += 0.5) if (icindeMi(x, z, p) && kenar(x, z) > 0.3) o.push([x, z]);
  return o;
}
const S = []; for (const y of sehir.yollar) for (let i = 2; i < y.p.length; i += 2) S.push({ ax: y.p[i - 2], az: y.p[i - 1], bx: y.p[i], bz: y.p[i + 1], g: y.g / 2 + (y.s === 'yaya' || y.s === 'toprak' || y.g < 5 ? 0 : 1.8), ad: y.ad || y.s }); // 5 m'den dar aralıkta kaldırım yok (oyunun çizdiği bina içinde kalır)
// noktanın yol bandına girme payı (asfalt + kaldırım) ve o yol parçasının yönü
function yolPayi(x, z) {
  let en = 0, yon = null;
  for (const s of S) { if (Math.max(s.ax, s.bx) < x - 40 || Math.min(s.ax, s.bx) > x + 40 || Math.max(s.az, s.bz) < z - 40 || Math.min(s.az, s.bz) > z + 40) continue;
    const ex = s.bx - s.ax, ez = s.bz - s.az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - s.ax) * ex + (z - s.az) * ez) / L2)), d = s.g - Math.hypot(s.ax + ex * t - x, s.az + ez * t - z);
    if (d > en) { en = d; yon = [ex, ez]; } }
  return { en, yon };
}
if (DUZELT) {
  const E = dosya.egiklik; let n = 0;
  for (const q of parcalar) {
    const D = parcaDonusum(q), ayni = E && Math.abs(((q.aci - E.aci) % 180 + 180) % 180) < 1;
    const kay = (b) => (ayni && !b.zeminde ? E.k * ((b.kat || 2) * 3 + (b.dukkan ? 0.8 : 0)) : 0);
    const R = (b) => { const s = kay(b); return [b.k[0], b.k[1] - s, b.k[2], b.k[3] - s]; }; // zemindeki yerel dikdörtgen
    const kler = (q.binalar ?? []).filter((b) => b.k);
    for (let tur = 0; tur < 3; tur++) for (let i = 0; i < kler.length; i++) for (let j = i + 1; j < kler.length; j++) {
      const A = kler[i], B = kler[j], a = R(A), b = R(B);
      const ou = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), ov = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
      if (ou <= 0.3 || ov <= 0.3) continue;
      if (ou < ov) { const [sol, sag] = a[0] <= b[0] ? [A, B] : [B, A]; sag.k[0] = +(sol.k[2]).toFixed(2); }
      else { const [kuz, gun] = a[1] <= b[1] ? [A, B] : [B, A], rk = R(kuz); gun.k[1] = +(rk[3] + kay(gun)).toFixed(2); }
      n++;
    }
    for (const b of kler) for (let tur = 0; tur < 4; tur++) {
      const r = R(b); let en = { en: 0.3 }, uv = null;
      for (let u = r[0] + 0.3; u <= r[2] - 0.3; u += 0.5) for (let v = r[1] + 0.3; v <= r[3] - 0.3; v += 0.5) { const y = yolPayi(...D.dunya(u, v)); if (y.en > en.en) { en = y; uv = [u, v]; } }
      if (!uv) break;
      const [yu, yv] = D.yerel(q.merkez[0] + en.yon[0], q.merkez[1] + en.yon[1]); // yol yönü yerel çerçevede
      const mu = (r[0] + r[2]) / 2, mv = (r[1] + r[3]) / 2, pay = +(en.en + 0.05).toFixed(2);
      if (Math.abs(yu) >= Math.abs(yv)) { if (uv[1] < mv) b.k[1] = +(b.k[1] + pay).toFixed(2); else b.k[3] = +(b.k[3] - pay).toFixed(2); }
      else { if (uv[0] < mu) b.k[0] = +(b.k[0] + pay).toFixed(2); else b.k[2] = +(b.k[2] - pay).toFixed(2); }
      n++;
    }
  }
  fs.writeFileSync(path.join(KOK, 'ornek/veri/mahalle', MAH + '.json'), JSON.stringify(dosya, null, 1));
  console.log(`düzeltme: ${n} kenar değişti`);
}
const binalar = [];
for (const q of parcalar) (q.binalar ?? []).forEach((b, i) => binalar.push({ ad: `${q.id}#${i}`, p: binaZemini(dosya, q, b) }));
const sorun = [];
// 1) bina–bina
for (let a = 0; a < binalar.length; a++) {
  const A = binalar[a], oa = ornekler(A.p);
  for (let b = a + 1; b < binalar.length; b++) {
    const B = binalar[b]; let n = 0; for (const [x, z] of oa) if (icindeMi(x, z, B.p)) n++;
    if (n * 0.25 >= 1) sorun.push(`EZİYOR  ${A.ad} ↔ ${B.ad}: ~${(n * 0.25).toFixed(1)} m² üst üste`);
  }
}
// 2) bina–yol (asfalt + 1,8 m kaldırım); yaya yolunda yalnız asfalt
for (const B of binalar) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < B.p.length; i += 2) { x0 = Math.min(x0, B.p[i]); x1 = Math.max(x1, B.p[i]); z0 = Math.min(z0, B.p[i + 1]); z1 = Math.max(z1, B.p[i + 1]); }
  const yakin = S.filter((s) => Math.max(s.ax, s.bx) > x0 - 15 && Math.min(s.ax, s.bx) < x1 + 15 && Math.max(s.az, s.bz) > z0 - 15 && Math.min(s.az, s.bz) < z1 + 15);
  let en = 0, adi = '';
  for (const [x, z] of ornekler(B.p)) for (const s of yakin) { const ex = s.bx - s.ax, ez = s.bz - s.az, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - s.ax) * ex + (z - s.az) * ez) / L2)); const d = s.g - Math.hypot(s.ax + ex * t - x, s.az + ez * t - z); if (d > en) { en = d; adi = s.ad; } }
  if (en > 0.5) sorun.push(`YOLDA   ${B.ad}: ${adi} yolunun/kaldırımının ${en.toFixed(1)} m içinde`);
}
// 3) parça alanları
const alanlar = parcalar.map((q) => ({ ad: q.id, p: alanHalka(q) }));
for (let a = 0; a < alanlar.length; a++) for (let b = a + 1; b < alanlar.length; b++) { let n = 0; for (const [x, z] of ornekler(alanlar[a].p)) if (icindeMi(x, z, alanlar[b].p)) n++; if (n * 0.25 >= 4) sorun.push(`ALAN    ${alanlar[a].ad} ↔ ${alanlar[b].ad}: ~${(n * 0.25).toFixed(0)} m² üst üste`); }
console.log(`${parcalar.length} parça, ${binalar.length} bina denetlendi`);
for (const s of sorun) console.log(s);
console.log(sorun.length ? `${sorun.length} sorun` : 'sorun yok');
process.exit(sorun.length ? 1 : 0);
