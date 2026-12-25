// Yola dönme denemesi (ornek/yola-don.js). Tarayıcısız, saniyeler sürer, dosya değiştirmez.
//   node araclar/yola-don-dene.mjs [ilçe] [nokta sayısı]
// Gerçek yol, bina, dere, duvar, direk ve ağaç verisinde rastgele noktalar: araç yola, sağ şeride, yola dönük konuyor mu; binaya, engele, dereye, köprüye denk geliyor mu.
// Sonra öneri mantığı: takılınca, uzaklaşınca, devrilince çıkıyor mu; sürerken, el freninde, yayayken susuyor mu; 60 sn susuyor mu. Yükseklik gerçek arazi değil (düz), eğim ayrı denenir.
import './ilce-uc.mjs'; import fs from 'node:fs';
const ilce = process.argv[2] ?? 'dogubayazit', SAYI = +(process.argv[3] ?? 200), KOK = new URL('../ornek/', import.meta.url), oku = (f) => JSON.parse(fs.readFileSync(new URL(f, KOK)));
globalThis.location = new URL(`http://x/?ilce=${ilce}`);
globalThis.fetch = async (u) => { const f = String(u).startsWith('file:') ? new URL(String(u)) : new URL(String(u), KOK); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 }); };
const THREE = await import('../ornek/lib/three.module.js'), { MAHALLELER, mahalleVeriHazirla } = await import('../ornek/mahalle.js'), { varsayilanTanim } = await import('../ornek/bina.js'), { binaDizini, yolDizini } = await import('../ornek/sahne.js');
const { sokakKur } = await import('../ornek/sokak.js'), { elektrikKur } = await import('../ornek/elektrik.js'), { ILCE, ILCELER, VERI, DOGU, ilceYapiVeri } = await import('../ornek/ilce.js'); if (ILCE !== ilce) throw new Error('bilinmeyen ilçe: ' + ilce);
const { yolAgiKur } = await import('../ornek/yol-agi.js'), { yolaDonKur, yerBul, yerUygun } = await import('../ornek/yola-don.js'), { yolGen } = await import('../ornek/harita-tema.js');
const hata = [], bak = (k, y) => { if (!k) hata.push(y); };
const sehir = oku(VERI + 'sehir.json'), bolgeler = oku(VERI + 'bolgeler.json'), zemin = { y: () => 0, yakin: { icinde: () => true } }, liste = DOGU ? [...MAHALLELER, 'sinirlar'] : [...oku(VERI + 'mahalle/liste.json'), 'sinirlar'];
mahalleVeriHazirla(sehir, {}, liste.filter((a) => fs.existsSync(new URL(`${VERI}mahalle/${a}.json`, KOK))).map((a) => oku(`${VERI}mahalle/${a}.json`))); await ilceYapiVeri(sehir);
const dizin = binaDizini(sehir.binalar), yd = yolDizini(sehir.yollar), tanim = new Map(sehir.binalar.map((b) => [b.id, Object.assign(varsayilanTanim(b), b.ek)])), mal = (_, o = {}) => new THREE.MeshLambertMaterial({ color: o.color ?? '#fff', vertexColors: !!o.vertexColors });
elektrikKur(sehir.yollar, zemin, mal, { dizin, yd }); sokakKur(sehir, zemin, bolgeler, mal, {}, dizin, tanim, yd); zemin.yayaMi = yd.yaya;
const A = yolAgiKur({}, { sehir }); await A.ilceYukle();
globalThis.document = { documentElement: { classList: { contains: () => false } }, getElementById: () => null }; // sokak.js tuval aramasın diye şehirden sonra
// ---- 1) rastgele noktalar: yarısı kasabada, yarısı köylerin çevresinde ----
let t = 12345; const r01 = () => ((t = (t * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff), koy = oku(VERI + 'koyler.json').koyler.filter((k) => Number.isFinite(k.x)), M = ILCELER[ILCE].merkez;
const surus = { x: 0, z: 0, yon: 0, hiz: 0, yatis: 0, egim: 0, yakit: 42, bas: { x: M[0], z: M[1], yon: 0 }, oz: { burun: 2.15, yariEn: 0.78 }, sifirla() { Object.assign(this, this.bas, { hiz: 0, yatis: 0, egim: 0, yakit: 100 }); } };
const soz = [], girdi = { basili: {} }; let isin = 0;
const kipler = { arac: {}, yaya: {}, arazi: { konumla(x, z, yon) { Object.assign(arazi, { x, z, yon, hiz: 0, yatis: 0, yakit: 100 }); } } }, arazi = { x: 0, z: 0, yon: 0, hiz: 0, yatis: 0, egim: 0, yakit: 30, oz: { burun: 2.15, yariEn: 0.9 } };
const ctx = { zemin, d: { dizin, surus }, arazi: { surus: arazi }, yolAgi: A, girdi, kip: { aktifAd: 'arac', get aktif() { return kipler[this.aktifAd]; } } };
const yd2 = yolaDonKur(ctx, { sehir, bildir: (y) => soz.push(y), isinlan: (q, k) => { isin++; bak(k === 'arac' && q.arac, 'ışınlama biçimi'); Object.assign(surus, { x: q.x, z: q.z, yon: q.yon, hiz: 0 }); } });
const uzakCizgi = (p, x, z) => { let en = Infinity; for (let i = 2; i < p.length; i += 2) { const ex = p[i] - p[i - 2], ez = p[i + 1] - p[i - 1], u = Math.max(0, Math.min(1, ((x - p[i - 2]) * ex + (z - p[i - 1]) * ez) / (ex * ex + ez * ez || 1))); en = Math.min(en, Math.hypot(p[i - 2] + ex * u - x, p[i - 1] + ez * u - z)); } return en; };
const sure = [], yer = [], kayma = []; let kondu = 0, bos = 0, bina = 0, engel = 0, dere = 0, kopru = 0, yoldaDegil = 0, yamuk = 0, solda = 0, uzakta = 0, menfez = 0; const koyDere = (oku(VERI + 'koyler.json').dereler ?? []).map((d) => d.n.flat());
for (let i = 0; i < SAYI; i++) {
  const m = i % 2 ? koy[Math.floor(r01() * koy.length)] : { x: M[0], z: M[1] }, R = i % 2 ? 500 : 1500; Object.assign(surus, { x: m.x + (r01() - 0.5) * 2 * R, z: m.z + (r01() - 0.5) * 2 * R, yon: r01() * 6.28, hiz: 0, yakit: 42 });
  const x0 = surus.x, z0 = surus.z, yon0 = surus.yon, yk = A.enYakinYol(x0, z0, 600); soz.length = 0; const t0 = performance.now(), ok = yd2.don(); sure.push(performance.now() - t0);
  if (!ok || !/Yola döndün/.test(soz[0])) { bos++; if (yk) hata.push(`yol ${yk.d.toFixed(0)} m ötedeyken konmadı: ${x0.toFixed(0)},${z0.toFixed(0)}`); continue; } kondu++; bak(surus.yakit === 42, 'yakıt değişti');
  const { x, z, yon } = surus, fx = Math.sin(yon), fz = Math.cos(yon); yer.push([x, z]); if (yk) kayma.push(Math.hypot(x - x0, z - z0) - yk.d); if (Math.hypot(x - x0, z - z0) > (yk?.d ?? 600) + 60) uzakta++;
  let b1 = 0, e1 = 0; for (let a = -2.6; a <= 2.61; a += 0.2) for (let b = -0.9; b <= 0.91; b += 0.2) { const px = x + fx * a + fz * b, pz = z + fz * a - fx * b; if (dizin.icinde(px, pz)) b1 = 1; else if (zemin.engelMi?.(px, pz)) e1 = 1; } bina += b1; engel += e1;
  // en yakın yol parçası: üstünde mi, yönü yolla aynı mı, sağında mı
  let en = null; for (const y of A.yollar) for (let j = 1; j < y.n.length; j++) { const [ax, az] = y.n[j - 1], ex = y.n[j][0] - ax, ez = y.n[j][1] - az, l = Math.hypot(ex, ez) || 1, u = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (l * l))), d = Math.hypot(ax + ex * u - x, az + ez * u - z), c = (ex * fx + ez * fz) / l; if (d < yolGen(y) / 2 && Math.abs(c) > 0.97 && (!en || d < en.d)) en = { d, c, y, yan: ((x - ax) * -fz + (z - az) * fx) }; }
  if (!en) { if (A.enYakinYol(x, z, 60)?.d > 3) yoldaDegil++; else yamuk++; continue; } if (en.y.ty && en.c < 0) hata.push('tek yönlü yolda ters'); if (en.yan < -0.05) solda++;
  if (sehir.dereler?.some((d) => uzakCizgi(d.p, x, z) < d.g / 2 + 2)) dere++; if (sehir.yollar.some((y) => (y.k || y.tunel) && uzakCizgi(y.p, x, z) < y.g / 2 + 1)) kopru++; if (koyDere.some((p) => uzakCizgi(p, x, z) < 2)) menfez++;
}
sure.sort((a, b) => a - b); kayma.sort((a, b) => a - b);
console.log(`${ilce}: ${SAYI} nokta, ${kondu} yola kondu, ${bos} yakında yol yok (başlangıç yerine) · binada ${bina}, engelde ${engel}, derede ${dere}, köprü/tünelde ${kopru}, yol dışında ${yoldaDegil}, yola yamuk ${yamuk}, sol şeritte ${solda} · köy deresinin üstünden geçen yolda (menfez) ${menfez}`);
console.log(`en yakın yoldan fazla kayma: ortanca ${kayma[kayma.length >> 1].toFixed(1)} m, en çok ${kayma.at(-1).toFixed(0)} m (60 m'den fazla ${uzakta}) · süre ortanca ${sure[sure.length >> 1].toFixed(1)} ms, en uzun ${sure.at(-1).toFixed(0)} ms`);
bak(!bina && !engel && !dere && !kopru && !yoldaDegil && !yamuk, 'kötü yere kondu'); bak(kondu > SAYI * 0.8, 'çok az nokta yola kondu');
// ---- 2) yer süzgeci ----
{ const Z = { yuzeyY: (x) => x * 0.5 }, D = { icinde: () => false }, p = [1e7, 1e7]; bak(yerUygun(...p, Math.PI / 2, { zemin: Z, dizin: D }) === 'eğim' && yerUygun(...p, 0, { zemin: { yuzeyY: () => 5 }, dizin: D }) === null, 'eğim süzgeci');
  bak(yerUygun(...p, 0, { zemin: { kopruY: () => 3 }, dizin: D }) === 'köprü' && yerUygun(...p, 0, { zemin: { camur: () => 0.6 }, dizin: D }) === 'çamur' && yerUygun(...p, 0, { zemin: { zeminTuru: () => 'buz' }, dizin: D }) === 'çamur', 'köprü/çamur/buz süzgeci');
  const g = ILCELER[ILCE].kapilar[0]; bak(yerUygun(g.x - g.yon * 10, g.z, 0, { zemin: {}, dizin: D }) === 'kapı', 'ilçe kapısı süzgeci'); }
// ---- 3) öneri mantığı ----
const yol = yer.find(([x, z]) => A.enYakinYol(x, z, 60).d < 3), dt = 1 / 30, kos = (sn, f) => { let ac = 0; for (let q = 0; q < sn; q += dt) { f?.(q); yd2.guncelle(dt, surus); if (yd2.onerilir()) ac += dt; } return ac; };
const basla = (o = {}) => { ctx.kip.aktifAd = 'yaya'; yd2.guncelle(dt); ctx.kip.aktifAd = o.kip ?? 'arac'; Object.assign(surus, { x: yol[0], z: yol[1], hiz: 0, yatis: 0, egim: 0, yakit: 50 }); girdi.basili = o.basili ?? {}; soz.length = 0; for (let q = 0; q < 70; q += 1) { const b = girdi.basili; girdi.basili = {}; yd2.guncelle(1, surus); girdi.basili = b; } };
basla({ basili: { gaz: true } }); bak(kos(3.5) === 0, '4 saniyeden önce önerdi'); bak(kos(1) > 0, 'takılınca önermedi'); bak(kos(5) > 4.8 && soz.length === 1, 'öneri 5 sn durmadı ya da söz bir kez denmedi: ' + soz.length);
girdi.basili = {}; kos(16); bak(!yd2.onerilir(), 'gaz bırakılınca öneri kalkmadı'); girdi.basili = { gaz: true }; bak(kos(40) === 0, '60 sn susmadı'); bak(kos(30) > 0, 'susma bitince yeniden önermedi');
bak(yd2.don() && !yd2.onerilir(), 'don() sonrası öneri kalkmalı');
basla({ basili: { gaz: true, elFreni: true } }); bak(kos(12) === 0, 'el frenindeyken önerdi');
basla(); bak(kos(30) === 0, 'yolda park hâlinde önerdi'); basla({ basili: { gaz: true } }); surus.yakit = 0; bak(kos(12) === 0, 'depo boşken önerdi');
basla({ basili: { gaz: true } }); bak(kos(30, () => { surus.x += 0.6 * dt; surus.hiz = 0.6; }) === 0, 'yavaş ilerlerken önerdi');
basla(); surus.yatis = 0.65; bak(kos(4) > 0, 'devrikken önermedi');
{ let u = null; for (let a = 0; a < 4000 && !u; a++) { const q = koy[a % koy.length], x = q.x + (r01() - 0.5) * 1600, z = q.z + (r01() - 0.5) * 1600, d = A.enYakinYol(x, z)?.d ?? 0; if (d > 120 && d < 400) u = [x, z]; }
  basla(); surus.x = u[0]; surus.z = u[1]; bak(kos(10) === 0, 'tarlada park hâlinde önerdi'); girdi.basili = { gaz: true }; bak(kos(10, () => { surus.x += 2 * dt; surus.hiz = 2; }) > 0, 'yoldan uzakta önermedi');
  ctx.kip.aktifAd = 'arazi'; Object.assign(arazi, { x: u[0], z: u[1], hiz: 2 }); bak(kos(80, () => { arazi.x += 2 * dt; }) === 0, '4x4 arazide gezerken önerdi'); arazi.hiz = 0; bak(kos(6) > 0, '4x4 takılınca önermedi'); bak(yd2.don() && arazi.yakit === 30 && A.enYakinYol(arazi.x, arazi.z, 60).d < 3, '4x4 yola dönmedi ya da depo doldu'); }
ctx.kurtarma = { durum: () => ({ is: { asama: 'cekme' } }) }; arazi.hiz = 0; bak(kos(70) === 0 && !yd2.don(), 'vinç çekerken karıştı'); ctx.kurtarma = null;
ctx.kip.aktifAd = 'yaya'; bak(kos(10) === 0 && !yd2.don(), 'yayayken karıştı');
ctx.kip.aktifAd = 'arac'; Object.assign(surus, { x: yol[0], z: yol[1], hiz: 20 }); { const n = isin; bak(!yd2.don() && isin === n, 'yolda giderken R durdurdu'); }
Object.assign(surus, { x: 9e5, z: 9e5, hiz: 0, yakit: 42 }); bak(yd2.don() && surus.x === M[0] && surus.yakit === 42, 'yol yokken başlangıç yerine dönmedi');
{ ctx.kip.aktifAd = 'arac'; Object.assign(surus, { x: yol[0], z: yol[1], hiz: 14 }); const t0 = performance.now(); for (let i = 0; i < 30000; i++) { surus.x += 0.4; yd2.guncelle(dt, surus); yd2.onerilir(); } console.log(`guncelle kare başına ${((performance.now() - t0) / 30000).toFixed(4)} ms (saniyede bir yol bakışı dahil)`); }
for (const h of [...new Set(hata)].slice(0, 20)) console.log('HATA', h);
console.log(hata.length ? `${hata.length} hata` : 'tamam'); process.exit(hata.length ? 1 : 0);
