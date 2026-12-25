// Trafik aracı oyuncuyu kilitliyor mu (trafik-kilit.js, trafik.js, kir-trafik.js; tarayıcısız, saniyeler). Gerçek araba fiziğiyle düz bir yolda.
//   node araclar/trafik-kilit-dene.mjs      ESKI=<commit>: o commit'in trafik dosyalarıyla (önce/sonra)
import './ilce-uc.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
const KOK = path.join(import.meta.dirname, '../ornek'), U = (f) => pathToFileURL(path.join(KOK, f)).href, ESKI = process.env.ESKI; let kotu = 0;
globalThis.location ??= new URL('http://x/?ilce=dogubayazit');
const al = async (f) => { if (!ESKI) return import(U(f)); const c = execFileSync('git', ['show', `${ESKI}:ornek/${f}`], { cwd: KOK, encoding: 'utf8' }).replace(/from '\.\/([^']+)'/g, (_, y) => `from '${U(y)}'`), d = path.join(import.meta.dirname, '../ciktilar', `_eski-${f.replace('.js', '')}.mjs`); fs.writeFileSync(d, c); try { return await import(pathToFileURL(d).href); } finally { fs.unlinkSync(d); } };
const THREE = await import(U('lib/three.module.js')), { trafikKur } = await al('trafik.js'), { kirTrafikKur } = await al('kir-trafik.js'), { Surus, AraziSurus } = await import(U('surus.js')), { YolAgi } = await import(U('yolbul.js'));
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
  bak(`${tur} trafiğindeki aracın içinden geçmiyor`, !bozuk && en > yarim(tur, a), `en yakın ${en.toFixed(1)} m, araç yarı boyu ${yarim(tur, a)} m, hız ${S.hiz.toFixed(1)}`); }
function T4() { return !ESKI; }
console.log(kotu ? `${kotu} KUSUR` : 'hepsi tamam'); process.exit(kotu ? 1 : 0);
