// Trafik aracı oyuncuyu kilitliyor mu (trafik-kilit.js, trafik.js, kir-trafik.js, hayat.js dolmuşu ve koyun sürüsü; tarayıcısız, saniyeler). Gerçek araba fiziğiyle düz bir yolda.
//   node araclar/trafik-kilit-dene.mjs      ESKI=<commit>: o commit'in trafik dosyalarıyla (önce/sonra)
import './ilce-uc.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
const KOK = path.join(import.meta.dirname, '../ornek'), U = (f) => pathToFileURL(path.join(KOK, f)).href, ESKI = process.env.ESKI; let kotu = 0;
globalThis.location ??= new URL('http://x/?ilce=dogubayazit');
const al = async (f) => { if (!ESKI) return import(U(f)); const c = execFileSync('git', ['show', `${ESKI}:ornek/${f}`], { cwd: KOK, encoding: 'utf8' }).replace(/\nfunction (dolmusSistemiKur|hayvanlarKur)/g, '\nexport function $1').replace(/from '\.\/([^']+)'/g, (_, y) => `from '${U(y)}'`), d = path.join(import.meta.dirname, '../ciktilar', `_eski-${f.replace('.js', '')}.mjs`); fs.writeFileSync(d, c); try { return await import(pathToFileURL(d).href); } finally { fs.unlinkSync(d); } };
const THREE = await import(U('lib/three.module.js')), { trafikKur } = await al('trafik.js'), { kirTrafikKur } = await al('kir-trafik.js'), { dolmusSistemiKur, hayvanlarKur } = await al('hayat.js'), { Surus, AraziSurus } = await import(U('surus.js')), { YolAgi } = await import(U('yolbul.js'));
const bak = (ad, iyi, ek = '') => { if (!iyi) kotu++; console.log(`  ${iyi ? 'tamam' : 'KUSUR'}  ${ad}${ek ? ' · ' + ek : ''}`); };
const zemin = { y: () => 0, yuzeyY: () => 0, yolY: () => 0, zeminTuru: () => 'asfalt', yakin: { icinde: () => true }, engelMi: () => false }, dizin = { icinde: () => false }, dt = 1 / 60;
let tohum = 7; Math.random = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
// düz yol: kuzeye 3 km
const duz = []; for (let z = -1500; z <= 1500; z += 50) duz.push([0, z]);
function sahne(tur, dortceker = false) { // tur: 'kasaba' (trafik.js) | 'kir' (kir-trafik.js); döner: { S, adim, T: araçlar, koy(a, z) }
  const S = new (dortceker ? AraziSurus : Surus)(zemin, dizin, { x: 1.5, z: 0, yon: 0 }); S.yakit = 100; const grup = new THREE.Group(); let T, guncelle;
  if (tur === 'kasaba') { T = trafikKur(grup, new YolAgi([{ s: 'sokak', p: duz.flat() }]), zemin, { adet: 1, mobil: false }); guncelle = () => T.guncelle(dt, { x: S.x, y: 0, z: S.z }, S, true); }
  else { const kam = { position: { x: 0, y: 3, z: 0 } }; T = kirTrafikKur({ mobil: false, d: { surus: dortceker ? new Surus(zemin, dizin, { x: 900, z: 900, yon: 0 }) : S }, arazi: dortceker ? { ad: 'arazi', surus: S } : null, zemin, kip: { aktifAd: dortceker ? 'arazi' : 'arac' }, yolAgi: { yollar: [{ n: duz, tur: 'ana', yuzey: 'asfalt' }], surum: 1, ilceVar: true } }, { sahne: grup, mobil: false }); guncelle = () => { kam.position.x = S.x; kam.position.z = S.z; T.guncelle(dt, kam); }; }
  for (let i = 0; i < 90; i++) guncelle(); return { S, T, guncelle };
}
const fa = (tur, a, T) => (tur === 'kasaba' ? (() => { const s = Math.sin(a.yon), c = Math.cos(a.yon); return { fx: s, fz: c }; })() : a.kenar);
const yarim = (tur, a) => (tur === 'kasaba' ? 2.3 : a.olcu.yariBoy);
for (const tur of ['kasaba', 'kir']) {
  console.log(tur === 'kasaba' ? 'Kasaba trafiği (trafik.js)' : 'Kır trafiği (kir-trafik.js)');
  // 1) kilit: oyuncu, trafik aracının önünde burun buruna; arkası ve iki yanı duvar. İleri 2 sn, geri 1,5 sn dener
  { const { S, T, guncelle } = sahne(tur), a = T.araclar[0], f = fa(tur, a), y = yarim(tur, a) + S.oz.burun + 0.25, yer = { x: a.x + f.fx * y, z: a.z + f.fz * y, yon: Math.atan2(-f.fx, -f.fz) };
    S.bas = yer; S.sifirla(); S.yakit = 100; zemin.engelMi = (x, z) => { const dx = x - yer.x, dz = z - yer.z, il = -(dx * f.fx + dz * f.fz), yan = Math.abs(dx * f.fz - dz * f.fx); return il < -S.oz.burun - 0.35 || (il < 3 && yan > S.oz.yariEn + 0.35); };
    const ilk = { x: S.x, z: S.z }; let t = 0, cikti = 0; for (; t < 60 && !cikti; t += dt) { const e = t % 3.5; S.yakit = 100; S.guncelle(dt, e < 2 ? { gaz: true } : { fren: true }); guncelle(); if (Math.hypot(S.x - ilk.x, S.z - ilk.z) > 12) cikti = t; }
    bak('önü araç, arkası duvar: kurtuluyor', !!cikti && cikti < 25, cikti ? `${cikti.toFixed(1)} sn'de` : '60 sn\'de çıkamadı'); zemin.engelMi = () => false; }
  // 2) olağan çarpma: 12 m/s ile araca vurur; araç yerinde kalır, oyuncu durur
  { const { S, T, guncelle } = sahne(tur), a = T.araclar[0], f = fa(tur, a); S.bas = { x: a.x + f.fx * 26, z: a.z + f.fz * 26, yon: Math.atan2(-f.fx, -f.fz) }; S.sifirla(); S.yakit = 100; S.hiz = 12; let en = 99, git = false, deg = 0;
    for (let t = 0; t < 6; t += dt) { S.guncelle(dt, deg ? {} : { gaz: true }); guncelle(); const u = Math.hypot(S.x - a.x, S.z - a.z); if (!T.araclar.includes(a) || !(a.aktif ?? true) || u > 60) git = true; else en = Math.min(en, u); if (u < yarim(tur, a) + S.oz.burun + 0.3) deg ||= t; }
    bak('çarpınca duruyor, araç kaybolmuyor', !git && Math.abs(S.hiz) < 1 && deg > 0, `en yakın ${en.toFixed(1)} m, hız ${S.hiz.toFixed(1)}`); }
  // 3) önünde duran oyuncuyu bekler: 40 sn, değmeden; araç kaybolmaz
  { const { S, T, guncelle } = sahne(tur), a = T.araclar[0], f = fa(tur, a); S.bas = { x: a.x + f.fx * 14, z: a.z + f.fz * 14, yon: Math.atan2(f.fx, f.fz) }; S.sifirla(); let git = false; for (let t = 0; t < 40; t += dt) { S.guncelle(dt, {}); guncelle(); if (!T.araclar.includes(a) || !a.aktif || Math.hypot(S.x - a.x, S.z - a.z) > 60) git = true; }
    bak('önünde duran oyuncuyu değmeden bekliyor', !git && a.hiz < 0.1, `${Math.hypot(S.x - a.x, S.z - a.z).toFixed(1)} m geride, hız ${a.hiz.toFixed(2)}`); }
  // 4) R: yola dönülen yerin yanındaki araç gider, uzaktaki kalır
  if (T4(tur)) { const { T, guncelle } = sahne(tur), a = T.araclar[0], ax = a.x, az = a.z; T.uzaklas(ax + 30, az); const kaldi = T.araclar.includes(a) && a.aktif; T.uzaklas(ax + 5, az); const gitti = !T.araclar.includes(a) || !a.aktif; for (let i = 0; i < 30; i++) guncelle(); bak('R: 5 m yanındaki gidiyor, 30 m ötedeki kalıyor', kaldi && gitti); }
}
console.log('4x4 (AraziSurus)');
for (const tur of ['kasaba', 'kir']) { // 5) 4x4 çarpınca aracın içinden geçmiyor
  const { S, T, guncelle } = sahne(tur, true), a = T.araclar[0], f = fa(tur, a); S.bas = { x: a.x + f.fx * 26, z: a.z + f.fz * 26, yon: Math.atan2(-f.fx, -f.fz) }; S.sifirla(); S.yakit = 100; S.hiz = 12; let en = 99, bozuk = false;
  for (let t = 0; t < 4; t += dt) { S.guncelle(dt, {}); guncelle(); en = Math.min(en, Math.hypot(S.x - a.x, S.z - a.z)); if (!Number.isFinite(S.x + S.z + S.hiz)) bozuk = true; }
  const kaldi = () => T.araclar.includes(a) && a.aktif; let durdu = true; for (let t = 0; t < 12; t += dt) { S.guncelle(dt, {}); guncelle(); durdu &&= kaldi(); }
  bak(`${tur}: çarpıp 12 sn duran 4x4'ün önündeki araç kaybolmuyor`, durdu);
  bak(`${tur} trafiğindeki aracın içinden geçmiyor`, !bozuk && en > yarim(tur, a), `en yakın ${en.toFixed(1)} m, araç yarı boyu ${yarim(tur, a)} m, hız ${S.hiz.toFixed(1)}`); }
{ console.log('Dolmuş (hayat.js)'); const hat = []; for (let z = 0; z <= 1800; z += 50) hat.push(-2591, -1754 + z); // düz hat, duraksız
  const kur = () => { const S = new Surus(zemin, dizin, { x: -2500, z: -1000, yon: 0 }), T = dolmusSistemiKur({ yollar: [{ s: 'ana', ad: 'Saray Yolu', p: hat }] }, zemin, 1), dm = T.dolmuslar?.[0] ?? null; return { S, T, dm, guncelle: () => { T.guncelle(dt, { x: S.x, y: 0, z: S.z }); T.carpisma(S, dt); } }; };
  // eski sürüm dolmuşları dışa vermez: yeri, hatta duran oyuncunun önünde durmasından bulunur (oyuncu şeritte, dolmuş 7,4 m gerisinde durur)
  const yanas = ({ S, guncelle }) => { S.bas = { x: -2592.6, z: -1754 + 1800 * 0.15 + 60, yon: 0 }; S.sifirla(); for (let i = 0; i < 1800; i++) guncelle(); return { x: -2592.6, z: S.z - 7.4, fx: 0, fz: 1 }; };
  for (const egim of [0, 0.16]) { const O = kur(), { S, guncelle } = O, d = yanas(O); // Diyadin'deki gibi: oyuncu dolmuşun ön yanına burnuyla dayalı, arkasında direk, iki yanı dar; yol kenarında önü yokuş
    zemin.yuzeyY = zemin.yolY = zemin.y = (x) => (x - d.x) * egim; const yon = 1.9, sx = Math.sin(yon), sz = Math.cos(yon), yer = { x: d.x - 2.3, z: d.z + 3, yon }; S.bas = yer; S.sifirla();
    zemin.engelMi = (x, z) => { const dx = x - yer.x, dz = z - yer.z, il = dx * sx + dz * sz, yan = Math.abs(dx * sz - dz * sx); return il < -S.oz.burun - 0.1 || (il < 2 && yan > S.oz.yariEn + 0.1); };
    let cikti = 0; for (let t = 0; t < 60 && !cikti; t += dt) { const e = t % 3.5; S.yakit = 100; S.guncelle(dt, e < 2 ? { gaz: true } : { fren: true }); guncelle(); if (Math.hypot(S.x - yer.x, S.z - yer.z) > 4) cikti = t; }
    bak(`önü dolmuş, arkası direk${egim ? ', yokuş' : ''}: kurtuluyor`, !!cikti && cikti < 25, cikti ? `${cikti.toFixed(1)} sn'de` : '60 sn\'de çıkamadı'); zemin.engelMi = () => false; zemin.yuzeyY = zemin.yolY = zemin.y = () => 0; }
  if (!ESKI) { const O = kur(), { S, dm, T, guncelle } = O, d = yanas(O); const s0 = dm.s; for (let i = 0; i < 2400; i++) guncelle(); bak('önünde duran oyuncuyu bekliyor', Math.abs(dm.s - s0) < 0.5 && dm.v < 0.1, `${(S.z - dm.model.position.z).toFixed(1)} m geride`);
    S.bas = { x: d.x, z: S.z + 18, yon: Math.PI }; S.sifirla(); S.hiz = 12; for (let i = 0; i < 360; i++) { S.yakit = 100; S.guncelle(dt, i < 60 ? { gaz: true } : {}); guncelle(); } const u = Math.hypot(S.x - dm.model.position.x, S.z - dm.model.position.z); bak('çarpınca duruyor, dolmuş kaybolmuyor', u > 5 && u < 12 && Math.abs(S.hiz) < 1, `${u.toFixed(1)} m, hız ${S.hiz.toFixed(1)}`);
    const p = dm.model.position.clone(); T.uzaklas(p.x + 30, p.z); const kaldi = Math.abs(dm.s - s0) < 25; T.uzaklas(p.x + 5, p.z); guncelle(); bak('R: 5 m yanındaki gidiyor, 30 m ötedeki kalıyor', kaldi && dm.model.position.distanceTo(p) > 200, `${dm.model.position.distanceTo(p) | 0} m öteye`); } }
{ console.log('Koyun sürüsü (hayat.js)'); const H = hayvanlarKur(zemin, dizin), M = H.suruMerkez, S = new Surus(zemin, dizin, { x: M.x + 0.78 * 8.6, z: M.z + 0.62 * 8.6, yon: Math.atan2(-0.78, -0.62) }); const ilk = { x: S.x, z: S.z }; // burnu sürüye dönük
  let don = false; for (let t = 0; t < 4; t += dt) { S.yakit = 100; S.guncelle(dt, { gaz: true }); H.guncelle(dt, S, S, true); if (Math.abs(S.hiz) < 0.05 && t > 1) don = true; } const iler = Math.hypot(S.x - ilk.x, S.z - ilk.z), a = { x: S.x, z: S.z };
  for (let t = 0; t < 3; t += dt) { S.yakit = 100; S.guncelle(dt, { fren: true }); H.guncelle(dt, S, S, true); } const geri = Math.hypot(S.x - a.x, S.z - a.z); bak('önünde koyun varken duruyor, geri çıkabiliyor', don && geri > 3, `ileri ${iler.toFixed(1)} m, sonra geri ${geri.toFixed(1)} m`); }
function T4() { return !ESKI; }
console.log(kotu ? `${kotu} KUSUR` : 'hepsi tamam'); process.exit(kotu ? 1 : 0);
