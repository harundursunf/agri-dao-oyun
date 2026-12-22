// node araclar/carsi-dene.mjs — yürüme çarşısı (ornek/carsi.js): tabelalar cepheye oturuyor mu, donatı duvara ya da araç yoluna
// giriyor mu, caddede araba var mı (park yeri, trafik ağı). Tarayıcısız, birkaç saniye. Döşeme ve görüntü denenmez.
import fs from 'node:fs';
import * as THREE from '../ornek/lib/three.module.js';
import { mahalleVeriHazirla } from '../ornek/mahalle.js';
import { varsayilanTanim } from '../ornek/bina.js';
import { binaDizini, yolDizini } from '../ornek/sahne.js';
import { sokakKur } from '../ornek/sokak.js';
import { carsiYerlesim, ESYA_SAYI } from '../ornek/carsi.js';
import { Surus, AraziSurus } from '../ornek/surus.js';

const oku = (f) => JSON.parse(fs.readFileSync(new URL('../ornek/veri/' + f, import.meta.url)));
const sehir = oku('sehir.json'), zemin = { y: () => 0 }, sorun = [];
mahalleVeriHazirla(sehir, {}, ['ciftepinar', 'agri-caddesi', 'yollar', 'sinirlar'].map((a) => oku(`mahalle/${a}.json`)));
const dizin = binaDizini(sehir.binalar), yd = yolDizini(sehir.yollar);
const tanim = new Map(sehir.binalar.map((b) => [b.id, Object.assign(varsayilanTanim(b), b.ek)]));
const malzeme = (_, o = {}) => new THREE.MeshLambertMaterial({ color: o.color ?? '#fff', vertexColors: !!o.vertexColors });
const grup = sokakKur(sehir, zemin, oku('bolgeler.json'), malzeme, {}, dizin, tanim, yd);
const say = (ad) => grup.getObjectByName(ad)?.count ?? 0;
console.log('direk', say('carsi_direk'), 'baba', say('babalar'), 'askı', say('carsi_aski'), 'manken', say('carsi_manken'), 'park eden araba', say('park_govde'));

// 1) park eden arabalar: dört köşe ve orta, yaya caddesinin dışında
const park = grup.getObjectByName('park_govde'), m = new THREE.Matrix4(), v = new THREE.Vector3(); let icerde = 0;
for (let i = 0; i < park.count; i++) {
  park.getMatrixAt(i, m);
  if ([[0, 0], [0.85, 2.1], [-0.85, 2.1], [0.85, -2.1], [-0.85, -2.1]].some(([x, z]) => { v.set(x, 0, z).applyMatrix4(m); return yd.yaya(v.x, v.z); })) icerde++;
}
if (icerde) sorun.push(`caddede ${icerde} park etmiş araba`);

// 2) trafik ağı: caddenin içinde yalnız kesişen sokakların karşıya geçen parçası olabilir
const Y = sehir.yollar.find((y) => y.s === 'yaya');
const paralel = sehir.yollar.filter((y) => y !== Y && y.s !== 'toprak').filter((y) => {
  let ic = 0; for (let i = 2; i < y.p.length; i += 2) { const L = Math.hypot(y.p[i] - y.p[i - 2], y.p[i + 1] - y.p[i - 1]); for (let s = 0; s < L; s += 1) if (yd.yaya(y.p[i - 2] + ((y.p[i] - y.p[i - 2]) * s) / L, y.p[i - 1] + ((y.p[i + 1] - y.p[i - 1]) * s) / L)) ic++; }
  return ic > Y.g + 6;
});
if (paralel.length) sorun.push('caddenin içinden giden araç yolu: ' + paralel.map((y) => y.ad || y.s).join(', '));
console.log('park eden arabadan caddede', icerde, '· cadde içinden giden araç yolu', paralel.length);

// 3) tabelalar
const pts = []; let top = 0; for (let i = 0; i < Y.p.length; i += 2) { if (i) top += Math.hypot(Y.p[i] - Y.p[i - 2], Y.p[i + 1] - Y.p[i - 1]); pts.push([Y.p[i], Y.p[i + 1], top]); }
const K = pts.map(([x, z, s], k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l; return { x, z, s, tx, tz, nx: -tz, nz: tx }; });
const Q = carsiYerlesim(K, { genislik: Y.g, kot: () => 0, binaIcinde: (x, z) => dizin.icinde(x, z), uygun: (x, z) => yd.mesafe(x, z, (q) => q.sinif !== 'yaya') > 1.15, binaKot: () => 0 });
console.log('eşya', Q.esya.length, '/', ESYA_SAYI, '· dik/köşe levha', Q.tabela.filter((q) => q.serbest).length);
if (Q.esya.length !== ESYA_SAYI) sorun.push('yerine konamayan eşya var');
console.log('tabela', Q.tabela.length, '· cephesi bulunamayan:', Q.eksik.join(', ') || 'yok');
if (Q.eksik.length) sorun.push('cephesi olmayan tabela: ' + Q.eksik.join(', '));
for (const { T, A, B, nx, nz, serbest } of Q.tabela) { // ortasının 40 cm önü boş, 40 cm arkası bina
  const x = (A[0] + B[0]) / 2, z = (A[1] + B[1]) / 2;
  if (serbest) { // dik levha, köşe binasının yan yüzü, kulübe: önü boş; dik levha baş hizasının üstünde, yan duvar levhasının arkası bina
    if (dizin.icinde(x + nx * 0.3, z + nz * 0.3)) sorun.push('önü kapalı levha: ' + T.yaz[0][0]);
    if (T.dik && T.y < 2.5) sorun.push('alçak dik levha: ' + T.yaz[0][0]);
    if (T.yasla && !dizin.icinde(x - nx * 0.4, z - nz * 0.4)) sorun.push('arkasında duvar yok: ' + T.yaz[0][0]);
    continue;
  }
  if (dizin.icinde(x + nx * 0.4, z + nz * 0.4) || !dizin.icinde(x - nx * 0.4, z - nz * 0.4)) sorun.push('cepheye oturmuyor: ' + T.yaz[0][0]);
}
// 4) oyuncunun aracı: her kavşaktan ve iki uçtan caddeye doğru tam gaz (düz zemin, bina yok; yalnız yaya engeli durdurabilir).
// Karşılaştırma için aynı sürüş engelsiz de yapılır: orada içeri girmeli, yoksa deneme bir şey ölçmüyordur.
const L = K[K.length - 1].s, yer = (s) => { let i = 0; while (i < K.length - 2 && K[i + 1].s < s) i++; const A = K[i]; return { x: A.x + A.tx * (s - A.s), z: A.z + A.tz * (s - A.s), tx: A.tx, tz: A.tz }; };
for (const [ad, Sinif] of [['araba', Surus], ['4x4', AraziSurus]]) for (const engel of [true, false]) {
  let giren = 0, enHiz = 0, n = 0;
  for (const [s0, yon] of [[-14, 1], [L + 14, -1], [142, 1], [142, -1], [235, 1], [235, -1], [102, 1], [102, -1]]) {
    const P = yer(s0), Z = { y: () => 0, yolY: () => 0, yuzeyY: () => 0, zeminTuru: () => 'asfalt', camur: () => 0, icinde: () => true, hava: { kar: 0, islaklik: 0 } };
    // kavşağın ortası da yaya alanında sayılır (cadde kesintisiz çizilir): araç oradan başlarsa ilk 9 m serbest
    const ic = (x, z) => yd.yaya(x, z) && Math.hypot(x - P.x, z - P.z) > 9; if (engel) Z.yayaMi = ic;
    const a = new Sinif(Z, { icinde: () => false }, { x: P.x, z: P.z, yon: Math.atan2(P.tx * yon, P.tz * yon) });
    if (a.oz && Sinif === AraziSurus) a.oz.R = 0.47; a.sifirla?.();
    for (let t = 0; t < 7; t += 1 / 60) { a.guncelle(1 / 60, { gaz: true }); enHiz = Math.max(enHiz, Math.abs(a.hiz)); }
    n++; if (ic(a.x, a.z)) giren++;
  }
  console.log(ad, engel ? 'caddeye doğru tam gaz' : 'engel kapalıyken (karşılaştırma)', `· ${n} sürüşten ${giren} tanesi içeri girdi · en yüksek hız ${(enHiz * 3.6).toFixed(0)} km/sa`);
  if (engel ? giren : giren < n) sorun.push(ad + (engel ? ' yürüme çarşısına girebiliyor' : ': karşılaştırma sürüşü içeri girmedi, deneme geçersiz'));
}
console.log(sorun.length ? 'SORUN\n  ' + sorun.join('\n  ') : 'sorun yok'); process.exit(sorun.length ? 1 : 0);
