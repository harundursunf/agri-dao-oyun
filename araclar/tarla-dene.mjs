// Köyde traktörle tarım (ornek/tarla.js + ornek/tarim-aletleri.js) deneme + ekran görüntüsü betiği.
// 1) Node doğrulaması (gerçek koyler.json + koyler.bin + koyler-ortu.bin Karabulak verisi):
//    - 4 tarım aleti (pulluk, tirmik, mibzer, romork): 1 çizim/alet, 0 NaN, hidrolik indir/kaldır
//    - Gerçek ESA WorldCover parselleri (Karabulak): kurulum ≤ 40 ms, telefonda her durumda ≤ 4 çizim
//    - Pullukla sürme → % ilerleme + ctx.ekonomi.kazan(tl, 'tarla'), mibzerle ekim → %, zamanla olgunlaşma, isler() + dispose()
// 2) Edge + Playwright:
//    - Gerçek oyunda Karabulak'a ışınlan (__oyun.koyGit('Karabulak','arac')) + traktöre geç (__garaj.aracUygula('traktor'))
//    - Gerçek Karabulak arazisi & uydu parsellerinde 4 görüntü (ciktilar/tarla/*.png) + canlı % ilerleme ve 0 GLSL/sayfa hatası.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from '../ornek/lib/three.module.js';
import { ALET_TURLERI, tarimAletiOlustur } from '../ornek/tarim-aletleri.js';
import { aracModeliOlustur } from '../ornek/araclar-modeller.js';
import { TARLA_KAYIT_ANAHTAR, tarlaKur } from '../ornek/tarla.js';

const KOK = path.join(import.meta.dirname, '..');
const CIKTI = path.join(KOK, 'ciktilar', 'tarla');
fs.mkdirSync(CIKTI, { recursive: true });

const hatalar = [];
const kontrol = (kosul, mesaj) => {
  if (!kosul) hatalar.push(mesaj);
};

function sayim(obj) {
  let cizim = 0, ucgen = 0, nan = 0;
  obj.traverseVisible((o) => {
    if (o.isMesh || o.isPoints) {
      cizim++;
      const g = o.geometry;
      const pos = g?.attributes?.position;
      if (pos) {
        if (o.isMesh) ucgen += g.index ? g.index.count / 3 : pos.count / 3;
        for (let i = 0; i < pos.array.length; i++) if (!Number.isFinite(pos.array[i])) nan++;
      }
      if (g?.attributes?.normal) {
        for (let i = 0; i < g.attributes.normal.array.length; i++) if (!Number.isFinite(g.attributes.normal.array[i])) nan++;
      }
    }
  });
  return { cizim, ucgen: Math.round(ucgen), nan };
}

// ---------------- 1) NODE DOĞRULAMASI (GERÇEK KARABULAK VERİSİ) ----------------
console.log('=== 1) Node tarım aletleri + gerçek Karabulak uydu parselleri & performans denetimi ===');

// 1a) 4 tarım aleti
for (const tur of ALET_TURLERI) {
  for (const mobil of [false, true]) {
    const a = tarimAletiOlustur(tur, { mobil });
    a.indir(true);
    a.guncelle(0.5);
    const s = sayim(a.grup);
    kontrol(s.cizim === 1 && s.nan === 0, `${tur} (${mobil ? 'mobil' : 'masa'}): çizim=${s.cizim}, nan=${s.nan}`);
    a.dispose();
  }
}
console.log('  4 tarım aleti (pulluk, tirmik, mibzer, romork): 1 çizim/alet, 0 NaN tamam');

// 1b) Gerçek koyler.json + koyler.bin + koyler-ortu.bin yükle
const veri = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek', 'veri', 'koyler.json'), 'utf8'));
const binH = fs.readFileSync(path.join(KOK, 'ornek', 'veri', 'koyler.bin'));
const binO = fs.readFileSync(path.join(KOK, 'ornek', 'veri', 'koyler-ortu.bin'));
const H16 = new Uint16Array(binH.buffer, binH.byteOffset, binH.byteLength / 2);
const O8 = new Uint8Array(binO.buffer, binO.byteOffset, binO.byteLength);
const K = veri.karo, KB = K.boy, KA = K.adim, KN = K.n, NN = KN * KN;
const karolar = new Map();
K.liste.forEach(([ti, tj], idx) => {
  const h = new Float32Array(NN);
  for (let i = 0; i < NN; i++) h[i] = 1000 + H16[idx * NN + i] / 10;
  karolar.set(`${ti},${tj}`, {
    x0: K.x0 + ti * KB,
    z0: K.z0 + tj * KB,
    h,
    ortu: O8.subarray(idx * NN, (idx + 1) * NN),
  });
});

function zeminY(x, z) {
  const ti = Math.floor((x - K.x0) / KB), tj = Math.floor((z - K.z0) / KB);
  const t = karolar.get(`${ti},${tj}`);
  if (!t) return 1620;
  const fx = Math.max(0, Math.min(KN - 1.001, (x - t.x0) / KA));
  const fz = Math.max(0, Math.min(KN - 1.001, (z - t.z0) / KA));
  const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
  const a = t.h[j * KN + i], b = t.h[j * KN + i + 1], c = t.h[(j + 1) * KN + i], d = t.h[(j + 1) * KN + i + 1];
  return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
}

function tarlaHucreleri(x, z, r = 1500) {
  const out = [];
  for (let ti = Math.floor((x - r - K.x0) / KB); ti <= Math.floor((x + r - K.x0) / KB); ti++) {
    for (let tj = Math.floor((z - r - K.z0) / KB); tj <= Math.floor((z + r - K.z0) / KB); tj++) {
      const t = karolar.get(`${ti},${tj}`);
      if (!t) continue;
      for (let j = 0; j < KN - 1; j++) for (let i = 0; i < KN - 1; i++) {
        if (t.ortu[j * KN + i] !== 40) continue;
        const cx = t.x0 + i * KA, cz = t.z0 + j * KA;
        if (Math.hypot(cx - x, cz - z) <= r) out.push([cx, cz]);
      }
    }
  }
  return out;
}

const karabulak = veri.koyler.find((k) => k.ad === 'Karabulak');
kontrol(!!karabulak, 'Karabulak köyü koyler.json içinde bulunamadı');

for (const mobil of [false, true]) {
  let kazanc = 0, hasatKazanc = 0;
  const bildiriler = [];
  const etk = [];
  const bicerModel = aracModeliOlustur('bicerdover', { mobil });
  kontrol(bicerModel.makara?.isObject3D, 'bicerdover: makara Object3D olmalı');
  kontrol(typeof bicerModel.boruAc === 'function', 'bicerdover: boruAc(t) olmalı');
  kontrol(bicerModel.surusAyar.maxHiz <= 5.01, `bicerdover: maxHiz ≤ 18 km/sa olmalı (${bicerModel.surusAyar.maxHiz * 3.6})`);
  const arabaGrup = new THREE.Group();
  const surus = { x: karabulak.x, z: karabulak.z, yon: 0, hiz: 4.5 };
  const araba = { tur: 'traktor', grup: arabaGrup, model: null };
  const sahteCtx = {
    mobil,
    zemin: { y: zeminY },
    koyler: { liste: [karabulak], tarlaHucreleri },
    d: { araba, surus },
    kip: { aktifAd: 'arac' },
    ekonomi: { kazan: (tl, neden) => { if (neden === 'tarla') kazanc += tl; if (neden === 'hasat') hasatKazanc += tl; } },
    bildir: (y) => bildiriler.push(y),
    etkilesim: {
      ekle: (o) => { etk.push(o); return o.id; },
      sil: (id) => { const i = etk.findIndex((e) => e.id === id); if (i >= 0) etk.splice(i, 1); },
    },
  };
  const sahne = new THREE.Scene();
  const trl = tarlaKur(sahteCtx, { sahne, mobil });

  const t0 = performance.now();
  trl.koyYukle(karabulak);
  const kurMs = performance.now() - t0;
  kontrol(kurMs <= 40, `tarlaKur (${mobil ? 'mobil' : 'masa'}) kurulum süresi ${kurMs.toFixed(1)} ms > 40 ms`);

  const d0 = trl.durum();
  const sBosta = sayim(trl.grup);
  kontrol(d0.parselSayisi >= 1, 'Karabulak için en az 1 gerçek parsel kurulmalı');
  kontrol(sBosta.nan === 0, `tarlaKur (${mobil ? 'mobil' : 'masa'}): NaN bulundu (${sBosta.nan})`);
  if (mobil) kontrol(sBosta.cizim <= 4, `mobil boşta çizim ${sBosta.cizim} > 4`);

  // 1) Pulluğu tak + indir ve 0. parsel üstünde şerit şerit sür
  trl.aletTak('pulluk');
  trl.aletIndir(true);
  const sTakili = sayim(trl.grup);
  if (mobil) kontrol(sTakili.cizim <= 4, `mobil pulluk takılı çizim ${sTakili.cizim} > 4`);

  const pk = d0.parselKonum;
  let maksMobilCizim = Math.max(sBosta.cizim, sTakili.cizim);
  for (let x = pk.x0 + 2; x <= pk.x1 - 2; x += 2.2) {
    for (let z = pk.z0 + 2; z <= pk.z1 - 2; z += 2.0) {
      surus.x = x; surus.z = z; surus.yon = 0; surus.hiz = 4.5;
      arabaGrup.position.set(x, zeminY(x, z), z);
      arabaGrup.rotation.set(0, 0, 0);
      trl.guncelle(0.05, new THREE.Vector3(x, zeminY(x, z) + 8, z + 15));
      if (mobil) {
        const sc = sayim(trl.grup).cizim;
        if (sc > maksMobilCizim) maksMobilCizim = sc;
      }
    }
  }
  const dSur = trl.durum();
  kontrol(dSur.surulmusYuzde >= 80, `${mobil ? 'mobil' : 'masa'}: sürüm %80'e ulaşmalı (%${dSur.surulmusYuzde})`);
  kontrol(kazanc > 0, `${mobil ? 'mobil' : 'masa'}: sürüm sonrası ctx.ekonomi.kazan('tarla') çağrılmalı (${kazanc} ₺)`);
  if (mobil) kontrol(maksMobilCizim <= 4, `mobil aktif sürümde maks çizim ${maksMobilCizim} > 4`);

  // 2) Mibzerle ekim
  trl.aletTak('mibzer');
  trl.aletIndir(true);
  for (let x = pk.x0 + 2; x <= pk.x1 - 2; x += 2.6) {
    for (let z = pk.z0 + 2; z <= pk.z1 - 2; z += 2.2) {
      surus.x = x; surus.z = z; surus.yon = 0; surus.hiz = 4.5;
      arabaGrup.position.set(x, zeminY(x, z), z);
      trl.guncelle(0.05, new THREE.Vector3(x, zeminY(x, z) + 8, z + 15));
    }
  }
  const dEk = trl.durum();
  kontrol(dEk.ekiliYuzde >= 80, `${mobil ? 'mobil' : 'masa'}: ekim %80'e ulaşmalı (%${dEk.ekiliYuzde})`);

  // 3) Zaman geçince olgunlaşma (~42 sn benzetimi)
  for (let i = 0; i < 450; i++) trl.guncelle(0.1, new THREE.Vector3(pk.x, zeminY(pk.x, pk.z) + 12, pk.z + 20));
  const dOlg = trl.durum();
  kontrol(dOlg.olgunYuzde >= 75, `${mobil ? 'mobil' : 'masa'}: zamanla olgunlaşma çalışmalı (%${dOlg.olgunYuzde})`);
  const isOlg = trl.isler()[0];
  kontrol(isOlg.teklif === 'Hasadı kaldır', `olgun parsel teklifi 'Hasadı kaldır' olmalı (${isOlg.teklif})`);

  // 4) Biçerdövere geç → olgun tarlada hasat + tank dolumu + saman balyaları + borudan boşaltma!
  araba.tur = 'bicerdover';
  araba.model = bicerModel;
  let onceMakara = bicerModel.makara.rotation.x;
  let bosaltilanSay = 0;
  for (let x = pk.x0 + 2; x <= pk.x1 - 2; x += 3.6) {
    for (let z = pk.z0 + 2; z <= pk.z1 - 2; z += 2.4) {
      surus.x = x; surus.z = z; surus.yon = 0; surus.hiz = 4.2;
      arabaGrup.position.set(x, zeminY(x, z), z);
      trl.guncelle(0.06, new THREE.Vector3(x, zeminY(x, z) + 8, z + 15));
      if (mobil) {
        const sc = sayim(trl.grup).cizim;
        if (sc > maksMobilCizim) maksMobilCizim = sc;
      }
      if (trl.durum().tank >= 95) {
        trl.tahilBosalt();
        bosaltilanSay++;
      }
    }
  }
  if (trl.durum().tank >= 5) { trl.tahilBosalt(); bosaltilanSay++; }
  // Boşaltma borusunun açıldığını doğrula
  trl.guncelle(0.1, new THREE.Vector3(pk.x, zeminY(pk.x, pk.z) + 8, pk.z + 15));
  const dHas = trl.durum();
  kontrol(bicerModel.makara.rotation.x > onceMakara, 'bicerdover makara dönmeli');
  kontrol(dHas.bicilmisYuzde >= 75, `${mobil ? 'mobil' : 'masa'}: hasat %75'e ulaşmalı (%${dHas.bicilmisYuzde})`);
  kontrol(bosaltilanSay >= 1 && hasatKazanc > 0, `${mobil ? 'mobil' : 'masa'}: hasat kazancı 'hasat' nedeni ile gelmeli (${hasatKazanc} ₺)`);
  kontrol(dHas.balyaSayisi >= 1, `${mobil ? 'mobil' : 'masa'}: hasat sonrası saman balyası bırakılmalı (${dHas.balyaSayisi})`);
  if (mobil) kontrol(maksMobilCizim <= 4, `mobil hasatta maks çizim ${maksMobilCizim} > 4`);

  const isListe = trl.isler();
  kontrol(isListe.length === d0.parselSayisi && isListe[0].koyAd === 'Karabulak', 'isler() Karabulak parsellerini döndürmeli');

  // Uzaklaşınca boşalt (0.4 sn kontrol eşiği aşılır) + dispose
  const uzakKam = new THREE.Vector3(karabulak.x + 2500, 1700, karabulak.z + 2500);
  for (let i = 0; i < 6; i++) trl.guncelle(0.1, uzakKam);
  kontrol(trl.isler().length === 0, '1120 m dışında tarlalar boşaltılmalı');
  trl.dispose();
  kontrol(sahne.children.length === 0 && etk.length === 0, 'dispose() temizlemeli');

  console.log(`  Karabulak (${mobil ? 'mobil' : 'masa '}): kurulum ${kurMs.toFixed(1)} ms | ${d0.parselSayisi} parsel | maks çizim ${mobil ? maksMobilCizim : sTakili.cizim} | sür %${dSur.surulmusYuzde} → ek %${dEk.ekiliYuzde} → olgun %${dOlg.olgunYuzde} → hasat %${dHas.bicilmisYuzde} | ${dHas.balyaSayisi} balya | kazanç ${kazanc}+${hasatKazanc} ₺`);
}

// ---------------- 2) EDGE + PLAYWRIGHT CANLI OYUN & GERÇEK KARABULAK GÖRÜNTÜLERİ ----------------
console.log('\n=== 2) Edge + Playwright canlı Karabulak traktör testi + tarla görüntüleri ===');
const PORT = 8099;
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

const TEST_HTML = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tarla & Tarım Aletleri Görsel Testi</title>
<style>html,body{margin:0;height:100%;background:#111;overflow:hidden}</style>
</head><body>
<script type="module">
  import * as THREE from '/lib/three.module.js';
  import { aracModeliOlustur } from '/araclar-modeller.js';
  import { ALET_TURLERI, tarimAletiOlustur } from '/tarim-aletleri.js';
  import { tarlaKur } from '/tarla.js';

  // Gerçek Karabulak uydu ve yükselti verisini yükle
  const [veri, binH, binO] = await Promise.all([
    fetch('/veri/koyler.json').then((r) => r.json()),
    fetch('/veri/koyler.bin').then((r) => r.arrayBuffer()),
    fetch('/veri/koyler-ortu.bin').then((r) => r.arrayBuffer()),
  ]);
  const K = veri.karo, KB = K.boy, KA = K.adim, KN = K.n, NN = KN * KN;
  const H16 = new Uint16Array(binH), O8 = new Uint8Array(binO);
  const karolar = new Map();
  K.liste.forEach(([ti, tj], idx) => {
    const h = new Float32Array(NN);
    for (let i = 0; i < NN; i++) h[i] = 1000 + H16[idx * NN + i] / 10;
    karolar.set(ti + ',' + tj, { x0: K.x0 + ti * KB, z0: K.z0 + tj * KB, h, ortu: O8.subarray(idx * NN, (idx + 1) * NN) });
  });
  const karabulak = veri.koyler.find((k) => k.ad === 'Karabulak');

  function zeminY(x, z) {
    const ti = Math.floor((x - K.x0) / KB), tj = Math.floor((z - K.z0) / KB);
    const t = karolar.get(ti + ',' + tj);
    if (!t) return 1620;
    const fx = Math.max(0, Math.min(KN - 1.001, (x - t.x0) / KA));
    const fz = Math.max(0, Math.min(KN - 1.001, (z - t.z0) / KA));
    const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
    const a = t.h[j * KN + i], b = t.h[j * KN + i + 1], c = t.h[(j + 1) * KN + i], d = t.h[(j + 1) * KN + i + 1];
    return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
  }

  function tarlaHucreleri(x, z, r = 900) {
    const out = [];
    for (let ti = Math.floor((x - r - K.x0) / KB); ti <= Math.floor((x + r - K.x0) / KB); ti++) {
      for (let tj = Math.floor((z - r - K.z0) / KB); tj <= Math.floor((z + r - K.z0) / KB); tj++) {
        const t = karolar.get(ti + ',' + tj);
        if (!t) continue;
        for (let j = 0; j < KN - 1; j++) for (let i = 0; i < KN - 1; i++) {
          if (t.ortu[j * KN + i] !== 40) continue;
          const cx = t.x0 + i * KA, cz = t.z0 + j * KA;
          if (Math.hypot(cx - x, cz - z) <= r) out.push([cx, cz]);
        }
      }
    }
    return out;
  }

  let aktifR = null, aktifTrl = null;
  function temizle() {
    aktifTrl?.dispose?.(); aktifTrl = null;
    aktifR?.dispose?.(); aktifR = null;
    document.getElementById('testCanvas')?.remove();
  }

  function sahneKur(cx, cz) {
    temizle();
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.domElement.id = 'testCanvas';
    r.setSize(window.innerWidth, window.innerHeight);
    r.setPixelRatio(1);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.08;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    document.body.appendChild(r.domElement);
    aktifR = r;

    const sc = new THREE.Scene();
    sc.background = new THREE.Color('#97bfe6');
    sc.fog = new THREE.Fog('#c4d8ee', 120, 480);
    sc.add(new THREE.HemisphereLight('#d8eaff', '#7c6b53', 0.95));
    const gun = new THREE.DirectionalLight('#fff0d2', 1.75);
    gun.position.set(cx + 45, zeminY(cx, cz) + 70, cz + 38);
    gun.target.position.set(cx, zeminY(cx, cz), cz);
    gun.castShadow = true;
    gun.shadow.mapSize.set(2048, 2048);
    gun.shadow.camera.left = -85; gun.shadow.camera.right = 85;
    gun.shadow.camera.top = 85; gun.shadow.camera.bottom = -85;
    gun.shadow.camera.far = 220;
    gun.shadow.bias = -0.0005;
    sc.add(gun, gun.target);

    // Gerçek Karabulak zemin ağı (320×320 m, 4 m adımlı Anadolu bozkır örtüsü)
    const g = new THREE.PlaneGeometry(340, 340, 84, 84).rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const wx = cx + pos.getX(i), wz = cz + pos.getZ(i);
      pos.setXYZ(i, wx, zeminY(wx, wz) - 0.04, wz);
    }
    g.computeVertexNormals();
    const zMesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#9f8f71', roughness: 0.96 }));
    zMesh.receiveShadow = true;
    sc.add(zMesh);
    return { r, sc };
  }

  // Gerçek Karabulak tarlasını kurup traktörle sür + ek
  window.__karabulakCek = () => {
    const tr = aracModeliOlustur('traktor', { mobil: false, romork: false });
    const surus = { x: karabulak.x, z: karabulak.z, yon: 0, hiz: 4.5 };
    let para = 0;
    const ctx = {
      mobil: false,
      zemin: { y: zeminY },
      koyler: { liste: [karabulak], tarlaHucreleri },
      d: { araba: { tur: 'traktor', grup: tr.grup }, surus },
      kip: { aktifAd: 'arac' },
      ekonomi: { kazan: (tl) => { para += tl; } },
      bildir: () => {},
      etkilesim: { ekle: () => 'x', sil: () => {} },
    };

    const { r, sc } = sahneKur(karabulak.x - 40, karabulak.z - 60);
    sc.add(tr.grup);
    const trl = tarlaKur(ctx, { sahne: sc, mobil: false });
    aktifTrl = trl;
    trl.koyYukle(karabulak);
    const d0 = trl.durum();
    const pk = d0.parselKonum;

    // 1) Pullukla yarım tarlayı şerit şerit sür (sürülmüş koyu kahve karıklar anızın yanında net görünsün!)
    trl.aletTak('pulluk');
    trl.aletIndir(true);
    const ortaX = (pk.x0 + pk.x1) * 0.5;
    for (let x = pk.x0 + 4; x <= ortaX + 6; x += 2.2) {
      for (let z = pk.z0 + 4; z <= pk.z1 - 4; z += 1.8) {
        surus.x = x; surus.z = z; surus.yon = 0; surus.hiz = 4.6;
        tr.grup.position.set(x, zeminY(x, z), z);
        tr.grup.rotation.set(0, 0, 0);
        trl.guncelle(0.05, new THREE.Vector3(x, zeminY(x, z) + 8, z + 15));
      }
    }
    // Traktörü tam sürüm ucunda bırak (arkada toz + koyu iz!)
    const tx = ortaX + 6, tz = pk.z + 6;
    surus.x = tx; surus.z = tz; surus.yon = 0; surus.hiz = 4.5;
    tr.grup.position.set(tx, zeminY(tx, tz), tz);
    tr.grup.rotation.set(0, 0, 0);
    for (let k = 0; k < 6; k++) trl.guncelle(0.06, new THREE.Vector3(tx, zeminY(tx, tz) + 12, tz + 20));
    const durumSur = trl.durum();

    // Foto 1: Traktör + inik 3 gövdeli kırmızı pulluk + taze koyu karıklar + HUD!
    const cam1 = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.2, 500);
    cam1.position.set(tx + 5.8, zeminY(tx + 5.8, tz - 6.8) + 3.4, tz - 6.8);
    cam1.lookAt(tx - 0.5, zeminY(tx, tz) + 1.0, tz - 0.5);
    r.render(sc, cam1);

    window.__genelCek = () => {
      // Foto 2: Karabulak ana tarlası + çiftçi + park edilmiş 4 alet + sürülü karıklar + anız genel 3/4 görünümü
      const cam2 = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.5, 650);
      const cf = d0.ciftciKonum ?? { x: pk.x, z: pk.z };
      const kx = (pk.x + cf.x) * 0.5, kz = (pk.z + cf.z) * 0.5;
      cam2.position.set(kx + 28, zeminY(kx + 28, kz + 30) + 19, kz + 30);
      cam2.lookAt(pk.x, zeminY(pk.x, pk.z) + 0.5, pk.z);
      trl.guncelle(0.1, cam2);
      r.render(sc, cam2);
    };

    window.__mibzerCek = () => {
      // Foto 3: Mibzeri tak + indir + sürülmüş toprağın üstüne yeşil filiz sıraları ek!
      trl.aletTak('mibzer');
      trl.aletIndir(true);
      for (let x = pk.x0 + 5; x <= ortaX - 2; x += 2.6) {
        for (let z = pk.z0 + 4; z <= pk.z1 - 4; z += 1.8) {
          surus.x = x; surus.z = z; surus.yon = 0; surus.hiz = 4.6;
          tr.grup.position.set(x, zeminY(x, z), z);
          trl.guncelle(0.05, new THREE.Vector3(x, zeminY(x, z) + 8, z + 15));
        }
      }
      const mx = ortaX - 2, mz = pk.z + 4;
      surus.x = mx; surus.z = mz; surus.yon = 0; surus.hiz = 4.5;
      tr.grup.position.set(mx, zeminY(mx, mz), mz);
      for (let k = 0; k < 5; k++) trl.guncelle(0.06, new THREE.Vector3(mx, zeminY(mx, mz) + 8, mz + 15));
      const cam3 = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.2, 500);
      cam3.position.set(mx + 6.0, zeminY(mx + 6.0, mz - 7.0) + 3.4, mz - 7.0);
      cam3.lookAt(mx - 0.5, zeminY(mx, mz) + 1.0, mz - 0.5);
      r.render(sc, cam3);
      return trl.durum();
    };

    window.__hasatCek = () => {
      // Foto 4: Olgun altın buğdayda Biçerdöver ile hasat + dönen sarı makara + saman balyaları + tank dolumu!
      localStorage.removeItem('agrida_tarla_v1');
      sc.remove(tr.grup);
      trl.aletTak(null);
      trl.parselOlgunlastir(0);
      const bc = aracModeliOlustur('bicerdover', { mobil: false });
      sc.add(bc.grup);
      ctx.d.araba.tur = 'bicerdover';
      ctx.d.araba.grup = bc.grup;
      ctx.d.araba.model = bc;
      for (let x = pk.x0 + 5; x <= ortaX + 4; x += 3.6) {
        for (let z = pk.z0 + 4; z <= pk.z1 - 4; z += 2.2) {
          surus.x = x; surus.z = z; surus.yon = 0; surus.hiz = 4.2;
          bc.grup.position.set(x, zeminY(x, z), z);
          bc.grup.rotation.set(0, 0, 0);
          trl.guncelle(0.06, new THREE.Vector3(x, zeminY(x, z) + 10, z + 18));
        }
      }
      const bx = ortaX + 4, bz = pk.z + 2;
      surus.x = bx; surus.z = bz; surus.yon = 0; surus.hiz = 4.2;
      bc.grup.position.set(bx, zeminY(bx, bz), bz);
      bc.grup.rotation.set(0, 0, 0);
      for (let k = 0; k < 5; k++) trl.guncelle(0.06, new THREE.Vector3(bx, zeminY(bx, bz) + 10, bz + 18));
      const cam4 = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.2, 500);
      cam4.position.set(bx + 9.2, zeminY(bx + 9.2, bz + 10.5) + 4.8, bz + 10.5);
      cam4.lookAt(bx - 0.8, zeminY(bx, bz) + 1.6, bz + 0.5);
      r.render(sc, cam4);
      const hasatDurum = trl.durum();

      window.__bosaltCek = () => {
        // Foto 5: Biçerdöver tarla kenarındaki park edilmiş römorka borusunu açıp altın tahıl boşaltıyor!
        const rs = hasatDurum.romorkKonum;
        const c = Math.cos(rs.yon), s = Math.sin(rs.yon);
        const rx = rs.x - 2.25 * s, rz = rs.z - 2.25 * c; // römork kasası merkezi
        // Biçerdöveri römorkun sağına (solundaki açık boru ucu tam kasa üstüne gelsin) park et
        const bx2 = rx - 4.3 * c, bz2 = rz + 4.3 * s;
        surus.x = bx2; surus.z = bz2; surus.yon = rs.yon; surus.hiz = 0;
        bc.grup.position.set(bx2, zeminY(bx2, bz2), bz2);
        bc.grup.rotation.set(0, rs.yon, 0);
        const odeme = trl.tahilBosalt();
        for (let k = 0; k < 14; k++) trl.guncelle(0.06, new THREE.Vector3(rx, zeminY(rx, rz) + 8, rz + 12));
        const cam5 = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.2, 500);
        cam5.position.set(rx + 10.5 * s + 3.2 * c, zeminY(rx, rz) + 4.6, rz + 10.5 * c - 3.2 * s);
        cam5.lookAt((rx + bx2) * 0.5, zeminY(rx, rz) + 1.8, (rz + bz2) * 0.5);
        r.render(sc, cam5);
        return { odeme, durum: trl.durum(), kayit: localStorage.getItem('agrida_tarla_v1') };
      };
      return hasatDurum;
    };

    return { durumSur, para, parselSayisi: d0.parselSayisi };
  };

  // Foto 4: 4 tarım aleti (pulluk, tirmik, mibzer, romork) + traktör temiz stüdyo dizilimi
  window.__aletlerCek = () => {
    temizle();
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.domElement.id = 'testCanvas';
    r.setSize(window.innerWidth, window.innerHeight);
    r.setPixelRatio(1);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.1;
    r.shadowMap.enabled = true;
    document.body.appendChild(r.domElement);
    aktifR = r;

    const sc = new THREE.Scene();
    sc.background = new THREE.Color('#9fc4e6');
    sc.add(new THREE.HemisphereLight('#dcecff', '#7c6a54', 1.0));
    const gun = new THREE.DirectionalLight('#fff2d6', 1.65);
    gun.position.set(10, 18, 12);
    gun.castShadow = true;
    sc.add(gun);

    const zemin = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#9c8c72', roughness: 0.96 }),
    );
    zemin.receiveShadow = true;
    sc.add(zemin);

    // Sol tarafta traktör + arkasına takılı kırmızı pulluk
    const tr = aracModeliOlustur('traktor', { mobil: false, romork: false });
    tr.grup.position.set(-4.6, 0, 0.2);
    tr.grup.rotation.y = 0.55;
    sc.add(tr.grup);
    const pTak = tarimAletiOlustur('pulluk', { mobil: false });
    pTak.grup.position.set(0, 0.58, -1.76);
    pTak.indir(true);
    pTak.guncelle(1);
    tr.grup.add(pTak.grup);

    // Yanında 4 tarım aleti tek tek (pulluk, tırmık, mibzer, römork)
    const xs = [-1.2, 1.8, 5.0, 8.2];
    ALET_TURLERI.forEach((tur, i) => {
      const a = tarimAletiOlustur(tur, { mobil: false });
      a.grup.position.set(xs[i], tur === 'romork' ? 0.58 : 0.62, 0.8);
      a.grup.rotation.y = 0.42;
      a.indir(true);
      a.guncelle(1);
      sc.add(a.grup);
    });

    const cam = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.2, 160);
    cam.position.set(1.8, 4.4, 11.4);
    cam.lookAt(1.6, 0.9, -0.4);
    r.render(sc, cam);
  };
  window.__hazir = true;
</script>
</body></html>`;

let tarayici;
try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {}
    await bekle(200);
  }

  tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const sayfa = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
  const sayfaHata = [];
  sayfa.on('pageerror', (e) => sayfaHata.push(`pageerror: ${e.message}`));
  sayfa.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) sayfaHata.push(`console: ${m.text()}`); });

  // 2a) Gerçek Karabulak tarlası + 4 durumlu gölgelendirici + 4 alet görsel testi
  await sayfa.route(`http://localhost:${PORT}/__tarla_test__`, (route) => {
    route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: TEST_HTML });
  });
  await sayfa.goto(`http://localhost:${PORT}/__tarla_test__`, { waitUntil: 'networkidle' });
  await sayfa.waitForFunction(() => window.__hazir === true, null, { timeout: 25000 });

  const sonSur = await sayfa.evaluate(() => window.__karabulakCek());
  kontrol(sonSur.durumSur.surulmusYuzde > 25, `tarayıcı sürüm % ilerlemedi: %${sonSur.durumSur.surulmusYuzde}`);
  kontrol(sonSur.para > 0, `tarayıcı kazanç gelmedi: ${sonSur.para} ₺`);
  await bekle(150);
  await sayfa.screenshot({ path: path.join(CIKTI, 'traktor-pulluk-surum.png') });
  console.log(`  traktor-pulluk-surum.png tamam (sürüm %${sonSur.durumSur.surulmusYuzde}, kazanç ${sonSur.para} ₺)`);

  await sayfa.evaluate(() => window.__genelCek());
  await bekle(120);
  await sayfa.screenshot({ path: path.join(CIKTI, 'karabulak-tarlalar.png') });
  console.log('  karabulak-tarlalar.png tamam');

  const sonEk = await sayfa.evaluate(() => window.__mibzerCek());
  kontrol(sonEk.ekiliYuzde > 15, `tarayıcı ekim % ilerlemedi: %${sonEk.ekiliYuzde}`);
  await bekle(120);
  await sayfa.screenshot({ path: path.join(CIKTI, 'traktor-mibzer-ekim.png') });
  console.log(`  traktor-mibzer-ekim.png tamam (ekim %${sonEk.ekiliYuzde})`);

  const sonHas = await sayfa.evaluate(() => window.__hasatCek());
  kontrol(sonHas.bicilmisYuzde > 25 && sonHas.tank > 15, `tarayıcı hasat/tank ilerlemedi: ${JSON.stringify(sonHas)}`);
  await bekle(120);
  await sayfa.screenshot({ path: path.join(CIKTI, 'bicerdover-hasat.png') });
  console.log(`  bicerdover-hasat.png tamam (hasat %${sonHas.bicilmisYuzde}, tank %${sonHas.tank}, ${sonHas.balyaSayisi} balya)`);

  const sonBos = await sayfa.evaluate(() => window.__bosaltCek());
  kontrol(sonBos.odeme > 0 && sonBos.durum.boruAcik > 0.7 && !!sonBos.kayit, `boşaltma/kayıt hatalı: ${JSON.stringify(sonBos)}`);
  await bekle(120);
  await sayfa.screenshot({ path: path.join(CIKTI, 'bicerdover-bosaltma.png') });
  console.log(`  bicerdover-bosaltma.png tamam (+${sonBos.odeme} ₺, boru ${sonBos.durum.boruAcik}, localStorage agrida_tarla_v1 yazıldı)`);

  await sayfa.evaluate(() => window.__aletlerCek());
  await bekle(120);
  await sayfa.screenshot({ path: path.join(CIKTI, 'tarim-aletleri.png') });
  console.log('  tarim-aletleri.png tamam');

  // 2b) Canlı oyunda Karabulak'a ışınlan + traktör & biçerdöver geçişi kontrolü
  await sayfa.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });
  await sayfa.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '') || document.querySelector('#acilisMenu'), null, { timeout: 120000 });
  const baslaBtn = sayfa.locator('button', { hasText: /Başla|Oyna|Devam/ }).first();
  if (await baslaBtn.count()) await baslaBtn.click({ force: true }).catch(() => sayfa.keyboard.press('Enter'));
  await bekle(800);
  const canliSon = await sayfa.evaluate(async () => {
    await window.__oyun.koyYukle();
    const p = window.__oyun.koyGit('Karabulak', 'arac');
    const okTr = window.__garaj.aracUygula('traktor');
    const okBc = window.__garaj.aracUygula('bicerdover');
    return { p: !!p, okTr, okBc, tur: window.__araba?.tur, x: window.__oyun.x, z: window.__oyun.z };
  });
  kontrol(canliSon.p && canliSon.okTr && canliSon.okBc && canliSon.tur === 'bicerdover', `canlı oyun Karabulak+biçerdöver başarısız: ${JSON.stringify(canliSon)}`);
  console.log(`  canlı oyun Karabulak + traktör & biçerdöver doğrulandı (${canliSon.tur} @ ${canliSon.x}, ${canliSon.z})`);

  for (const h of sayfaHata) hatalar.push(h);
} finally {
  if (tarayici) await tarayici.close();
  sunucu.kill();
}

console.log('\n=== SONUÇ ===');
if (hatalar.length) {
  console.error(`HATA (${hatalar.length}):`);
  for (const h of hatalar) console.error(' -', h);
  process.exit(1);
}
console.log('TOPLAM: hata yok (Karabulak gerçek parseller + 4 alet + sürüm/ekim/olgunlaşma + canlı traktör tamam)');
