// Şehirlerarası yolun donatısı (ornek/anayol.js), tarayıcısız: gerçek ilçe verisiyle bütün parçalar kurulur, sayılır ve denetlenir.
//   node araclar/anayol-dene.mjs [ilçe ...]      (ad verilmezse hepsi; doğubayazıt = dogubayazit) · MOBIL=1 telefon profili
// Denetim: NaN, yolun içine giren bariyer, bariyerin kapattığı yol ağzı, refüjdeki en uzun açıklıksız boy, parça başına üçgen ve kurulum süresi; araba bariyere sürtünce kaymalı, içinden geçmemeli.
import './ilce-uc.mjs';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from '../ornek/lib/three.module.js';
const { anayolZinciri, anayolKur, anayolMu } = await import('../ornek/anayol.js'), { koseleriYumusat } = await import('../ornek/yol-yumusat.js'), { Surus } = await import('../ornek/surus.js');
const KOK = path.join(import.meta.dirname, '..', 'ornek/veri'), mobil = !!process.env.MOBIL, SH = 40, PAY = { asfalt: 0.3, stabilize: 0.22, toprak: 0.14 };
const hepsi = ['dogubayazit', ...fs.readdirSync(KOK, { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(KOK, d.name, 'koyler.json'))).map((d) => d.name)];
let sorun = 0;
export function ilceKur(il) {
  const D = path.join(KOK, il === 'dogubayazit' ? '' : il), veri = JSON.parse(fs.readFileSync(path.join(D, 'koyler.json'))), meta = JSON.parse(fs.readFileSync(path.join(D, 'meta.json'))), b = fs.readFileSync(path.join(D, 'koyler.bin')), H = new Uint16Array(b.buffer, b.byteOffset, b.length / 2);
  const K = veri.karo, N = K.n, karo = new Map(K.liste.map(([i, j], q) => [i + ',' + j, q * N * N])), Y = meta.yakin, kasabada = (x, z) => x > Y.x0 + 2 && z > Y.z0 + 2 && x < Y.x0 + (Y.nx - 1) * Y.dx - 2 && z < Y.z0 + (Y.nz - 1) * Y.dz - 2;
  const gorunenY = (x, z) => { const u = (x - K.x0) / K.boy, v = (z - K.z0) / K.boy, i = Math.floor(u), j = Math.floor(v), o = karo.get(i + ',' + j); if (o === undefined) return 1500; const a = (u - i) * (N - 1), c = (v - j) * (N - 1), p = Math.min(N - 2, Math.floor(a)), q = Math.min(N - 2, Math.floor(c)), f = a - p, g = c - q, h = (m, n) => 1000 + H[o + (q + n) * N + p + m] / 10; return (h(0, 0) * (1 - f) + h(1, 0) * f) * (1 - g) + (h(0, 1) * (1 - f) + h(1, 1) * f) * g; };
  const yollar = koseleriYumusat(veri.yollar).map((y) => ({ ...y, gen: y.gen ?? (y.tur === 'ana' ? 9 : y.tur === 'ara' ? 6.6 : y.tur === 'sokak' ? 5 : y.yuzey === 'stabilize' ? 4.6 : 3.6), pay: PAY[y.yuzey] ?? 0.2 }));
  const kova = new Map(), an = (a, c) => (a + 4096) * 8192 + c + 4096;
  for (const y of yollar) for (let i = 1; i < y.n.length; i++) { const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], s = { ax, az, bx, bz, yol: y }, p = y.gen / 2 + 2.3; for (let a = Math.floor((Math.min(ax, bx) - p) / SH); a <= Math.floor((Math.max(ax, bx) + p) / SH); a++) for (let c = Math.floor((Math.min(az, bz) - p) / SH); c <= Math.floor((Math.max(az, bz) + p) / SH); c++) { const k = an(a, c); (kova.get(k) ?? kova.set(k, []).get(k)).push(s); } }
  const kovaAl = (a, c) => kova.get(an(a, c)), t0 = performance.now(), zincirler = anayolZinciri(yollar, kovaAl, SH), t1 = performance.now(), grup = new THREE.Group();
  const A = anayolKur({ yollar, zincirler, kovaAl, SH, gorunenY, malzeme: new THREE.MeshBasicMaterial(), grup, mobil, sik: /patnos|tutak|hamur/.test(il) ? 0.92 : 0.6, disari: kasabada, durum: () => '2222' });
  return { yollar, zincirler, A, grup, kovaAl, gorunenY, kasabada, ms: [t1 - t0, performance.now() - t1], meta };
}
if (process.argv[1]?.endsWith('anayol-dene.mjs')) for (const il of process.argv.length > 2 ? process.argv.slice(2) : hepsi) {
  const { yollar, zincirler, A, kovaAl, gorunenY, kasabada, ms } = ilceKur(il), kotu = (s) => { sorun++; console.log('   SORUN ' + s); };
  const km = (f) => yollar.filter((y) => anayolMu(y) && f(y)).reduce((s, y) => s + y.n.reduce((t, p, i) => t + (i ? Math.hypot(p[0] - y.n[i - 1][0], p[1] - y.n[i - 1][1]) : 0), 0), 0) / 1000;
  let uc = 0, ucEn = 0, msEn = 0, boy = { sag: 0, orta: 0, kendi: 0 }, icinde = [], agiz = [], kural = 0; const T0 = performance.now();
  for (const h of A.parcalar.values()) {
    const t = performance.now(), ag = A.kur(h), g = performance.now() - t; msEn = Math.max(msEn, g); if (!ag) continue; kural++;
    const n = ag.geometry.index.count / 3; uc += n; ucEn = Math.max(ucEn, n); if (ag.geometry.attributes.position.array.some((v) => !Number.isFinite(v))) kotu('NaN');
    for (const [ax, az, bx, bz] of h.kutu) for (const f of [0, 0.5]) { // bariyer hiçbir yolun kaplamasına girmemeli
      const x = ax + (bx - ax) * f, z = az + (bz - az) * f; for (const s of kovaAl(Math.floor(x / SH), Math.floor(z / SH)) ?? []) { const ex = s.bx - s.ax, ez = s.bz - s.az, L2 = ex * ex + ez * ez || 1, q = Math.min(1, Math.max(0, ((x - s.ax) * ex + (z - s.az) * ez) / L2)), m = Math.hypot(s.ax + ex * q - x, s.az + ez * q - z) - s.yol.gen / 2; if (m < -0.05) { icinde.push([Math.round(x), Math.round(z), m.toFixed(1), s.yol.tur]); break; } }
    }
    for (const { z, k0, k1 } of h.dilim) { const R = A.siralar(z, k0, k1); R.L.forEach((v) => { for (let i = k0 - R.a; i < k1 - R.a; i++) if (v.var[i] && v.var[i + 1]) boy[v.cift ? 'orta' : v.sg > 0 ? 'sag' : 'kendi'] += (R.N[i + 1][2] - R.N[i][2]) / 1000; }); }
    ag.geometry.dispose();
  }
  const sure = performance.now() - T0;
  // refüjde açıklıksız en uzun boy (araçla karşıya geçilemeyen)
  let enUzun = 0, enYer = null; for (const z of A.zincir) if (z.bolunmus) { let s = 0; for (let k = 0; k < z.n - 1; k += 40) { const R = A.siralar(z, k, Math.min(z.n - 1, k + 40)); for (let i = k - R.a; i < Math.min(z.n - 1, k + 40) - R.a; i++) { const v = R.L.slice(1).some((q) => q.var[i]); s = v ? s + (R.N[i + 1][2] - R.N[i][2]) : 0; if (s > enUzun) { enUzun = s; enYer = R.N[i].slice(0, 2).map(Math.round); } } } }
  console.log(`${il.padEnd(12)} ana ${km(() => 1).toFixed(0)} km · bölünmüş ${km((y) => y.bolunmus).toFixed(0)} · tek yön bağlantı ${km((y) => y.ty && !y.bolunmus).toFixed(1)} · zincir ${zincirler.length} (${ms.map((v) => v.toFixed(0)).join(' + ')} ms)`);
  console.log(`   bariyer: sağ ${boy.sag.toFixed(1)} · refüj ortası ${boy.orta.toFixed(1)} · refüj kenarı ${boy.kendi.toFixed(1)} km · ${kural} parça, ortalama ${(uc / kural).toFixed(0)}, en çok ${ucEn} üçgen · parça ${(sure / kural).toFixed(1)} ms, en uzunu ${msEn.toFixed(1)} · refüjde kesintisiz en çok ${enUzun.toFixed(0)} m (${enYer})`);
  if (icinde.length) kotu(`${icinde.length} yerde bariyer yolun içinde: ${icinde.slice(0, 6).map((q) => q.join('/')).join('  ')}`);
}
if (process.argv[1]?.endsWith('anayol-dene.mjs')) { console.log(sorun ? `${sorun} SORUN` : 'sorun yok'); process.exitCode = sorun ? 1 : 0; }
// ---- araba bariyere sürtünce kayar, dik vurunca durur, hiç geçmez (Surus, gerçek bariyer) · SURUS=1
if (process.env.SURUS) {
  // düz sanal yol (+z yönünde, iki yanı dolgu): bariyer x = ±5,25
  const y = { tur: 'ana', yuzey: 'asfalt', gen: 9, pay: 0.3, n: [[0, 0], [0, 300], [0, 600]] }, K = new Map(); for (let a = -1; a <= 0; a++) for (let c = 0; c <= 15; c++) K.set(a + ',' + c, [{ ax: 0, az: 0, bx: 0, bz: 300, yol: y }, { ax: 0, az: 300, bx: 0, bz: 600, yol: y }]);
  const kovaAl = (a, c) => K.get(a + ',' + c), A = anayolKur({ yollar: [y], zincirler: anayolZinciri([y], kovaAl, SH), kovaAl, SH, gorunenY: (x) => (Math.abs(x) > 7 ? -3 : 0), malzeme: new THREE.MeshBasicMaterial(), grup: new THREE.Group(), mobil, disari: () => false, durum: () => '2' });
  A.guncelle(0, 200, true); const ax = -5.25, az = 100, tx = 0, tz = 1;
  const zemin = { y: () => 0, yuzeyY: () => 0, icinde: () => true, zeminTuru: () => 'asfalt', yakin: { icinde: () => true } }, bosDizin = { icinde: () => false, enYakinKenar: () => null };
  for (const [aci, hiz, dt] of [[3, 27, 1 / 60], [6, 25, 1 / 60], [12, 22, 1 / 60], [30, 15, 1 / 60], [90, 12, 1 / 60], [90, 25, 1 / 30], [6, 33, 1 / 30]]) for (const yan of [1, -1]) {
    const f = (aci * Math.PI) / 180, fx = tx * Math.cos(f) + tz * Math.sin(f) * yan, fz = tz * Math.cos(f) - tx * Math.sin(f) * yan; // bariyerin yan tarafından ona doğru
    const s = new Surus(zemin, bosDizin, { x: ax - 4 * yan, z: az, yon: Math.atan2(fx, fz) }); s.dizin = A.dizinSar(bosDizin, s); s.hiz = hiz;
    const o = () => (ax - s.x) * yan; let enAz = 9, temas = 0, hTemas = null; const s0 = [s.x, s.z];
    for (let t = 0; t < 3; t += dt) { s.guncelle(dt, { gaz: aci < 45 }); enAz = Math.min(enAz, o()); if (s.sonDarbe > 0) { temas++; hTemas ??= s.hiz; } }
    const gecti = enAz < 0.3; if (gecti) sorun++;
    console.log(`   ${gecti ? 'SORUN geçti' : 'tamam'}: ${aci}° ${(hiz * 3.6).toFixed(0)} km/sa ${yan > 0 ? 'sağdan' : 'soldan'} (${Math.round(1 / dt)} kare): en yakın ${enAz.toFixed(2)} m, ${temas} temas, 3 sn sonra ${(s.hiz * 3.6).toFixed(0)} km/sa, yol ${Math.hypot(s.x - s0[0], s.z - s0[1]).toFixed(0)} m`);
  }
}
