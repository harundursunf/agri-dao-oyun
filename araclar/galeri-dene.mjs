// Oto Galerisi, Taksi Durağı, Garaj Satın Alma Kipi ve Kamyonet Yük Modelleri deneme + ekran görüntüsü betiği.
// 1) Node doğrulaması:
//    - GALERI ve TAKSI_DURAGI konumlarının gerçek sehir.json bina ve yollarıyla çakışmadığı
//    - galeriKur çizim bütçesi (≤ 6), 0 NaN, 600 m uzaklık gizleme, 'F · Galeriye gir' etkileşimi, dispose()
//    - yukModeliOlustur(tur) 5 yük türü (patates, bugday, sut, saman, sebze): tekil Mesh + kasa InstancedMesh (1 çizim), 0 NaN, KAMYONET_KASA sınırı
// 2) Edge + Playwright:
//    - Tarayıcıda tabelalar dahil toplam çizim sayısının ≤ 6 olduğu
//    - ciktilar/galeri/oto-galeri.png, taksi-duragi.png, yukler-kamyonet.png
//    - Garaj satın alma kipi (mock ctx.ekonomi): cüzdan, kilitli araç + eksik bakiye (garaj-kilitli.png),
//      satın alma + konfeti + bakiye düşümü (garaj-satinalindi.png), mobil düzen ve ekonomisiz geri dönüş.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from '../ornek/lib/three.module.js';
import {
  ARAC_TURLERI,
  KAMYONET_KASA,
  YUK_TURLERI,
  yukModeliOlustur,
} from '../ornek/araclar-modeller.js';
import { GALERI, TAKSI_DURAGI, galeriKur } from '../ornek/galeri.js';

const KOK = path.join(import.meta.dirname, '..');
const CIKTI = path.join(KOK, 'ciktilar', 'galeri');
fs.mkdirSync(CIKTI, { recursive: true });

const hatalar = [];
const kontrol = (kosul, mesaj) => {
  if (!kosul) hatalar.push(mesaj);
};

function sayim(obj) {
  let cizim = 0, ucgen = 0, nan = 0;
  obj.traverse((o) => {
    if (o.isMesh && o.visible) {
      cizim++;
      const g = o.geometry;
      const pos = g.attributes.position;
      const t = g.index ? g.index.count / 3 : pos.count / 3;
      ucgen += o.isInstancedMesh ? t * o.count : t;
      for (let i = 0; i < pos.array.length; i++) if (!Number.isFinite(pos.array[i])) nan++;
      if (g.attributes.normal) {
        for (let i = 0; i < g.attributes.normal.array.length; i++) if (!Number.isFinite(g.attributes.normal.array[i])) nan++;
      }
    }
  });
  return { cizim, ucgen: Math.round(ucgen), nan };
}

// ---------------- 1) NODE DOĞRULAMASI ----------------
console.log('=== 1) Gerçek harita konum (bina/yol) + galeriKur + yük modelleri denetimi ===');

// 1a) sehir.json ile bina ve yol çakışma kontrolü
const sehirYol = path.join(KOK, 'ornek', 'veri', 'sehir.json');
const sehir = JSON.parse(fs.readFileSync(sehirYol, 'utf8'));
const YOL_YARI = { otoyol: 8.5, ana: 6.5, tali: 5.0, sokak: 4.0, patika: 2.5 };

function noktaPoligondaMi(px, pz, pts) {
  let ic = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], zi = pts[i][1], xj = pts[j][0], zj = pts[j][1];
    if (((zi > pz) !== (zj > pz)) && (px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi)) ic = !ic;
  }
  return ic;
}

function binaIcindeMi(px, pz, pay = 0.8) {
  for (const b of sehir.binalar) {
    const pts = b.p;
    if (!pts || pts.length < 3) continue;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const q of pts) {
      if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0];
      if (q[1] < z0) z0 = q[1]; if (q[1] > z1) z1 = q[1];
    }
    if (px < x0 - pay || px > x1 + pay || pz < z0 - pay || pz > z1 + pay) continue;
    if (noktaPoligondaMi(px, pz, pts)) return true;
    for (const q of pts) if (Math.hypot(px - q[0], pz - q[1]) < pay) return true;
  }
  return false;
}

function yolUstundeMi(px, pz, pay = 0.5) {
  for (const r of sehir.yollar) {
    const w = (YOL_YARI[r.s] ?? 4.5) + pay;
    const pts = r.p;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
      const d = Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
      if (d < w) return true;
    }
  }
  return false;
}

function alanTemizMi(konum, hw, hd) {
  const fx = Math.sin(konum.yon), fz = Math.cos(konum.yon), rx = fz, rz = -fx;
  for (let u = -hw; u <= hw + 0.01; u += hw / 2) {
    for (let v = -hd; v <= hd + 0.01; v += hd / 2) {
      const px = konum.x + rx * u + fx * v, pz = konum.z + rz * u + fz * v;
      if (binaIcindeMi(px, pz, 0.5)) return { temiz: false, sebep: `bina (${px.toFixed(1)}, ${pz.toFixed(1)})` };
      if (yolUstundeMi(px, pz, 0.3)) return { temiz: false, sebep: `yol (${px.toFixed(1)}, ${pz.toFixed(1)})` };
    }
  }
  return { temiz: true };
}

const gTemiz = alanTemizMi(GALERI, 8.2, 5.8);
const tTemiz = alanTemizMi(TAKSI_DURAGI, 5.4, 2.2);
kontrol(gTemiz.temiz, `GALERI konumu çakışıyor: ${gTemiz.sebep}`);
kontrol(tTemiz.temiz, `TAKSI_DURAGI konumu çakışıyor: ${tTemiz.sebep}`);
console.log(`  GALERI       (${GALERI.x}, ${GALERI.z}, yon ${GALERI.yon}) → ${gTemiz.temiz ? 'temiz (bina & yol dışı)' : 'ÇAKIŞMA: ' + gTemiz.sebep}`);
console.log(`  TAKSI_DURAGI (${TAKSI_DURAGI.x}, ${TAKSI_DURAGI.z}, yon ${TAKSI_DURAGI.yon}) → ${tTemiz.temiz ? 'temiz (bina & yol dışı)' : 'ÇAKIŞMA: ' + tTemiz.sebep}`);

// 1b) galeriKur Node denetimi (masaüstü + mobil)
for (const mobil of [false, true]) {
  const eklenenler = [];
  let acilanKip = null;
  const sahteCtx = {
    mobil,
    zemin: { y: () => 1620, yolUstunde: (x, z) => yolUstundeMi(x, z, 0.3) },
    d: { dizin: { icinde: (x, z) => binaIcindeMi(x, z, 0.5) } },
    etkilesim: {
      ekle: (o) => { eklenenler.push(o); return o.id; },
      sil: (id) => { const i = eklenenler.findIndex((e) => e.id === id); if (i >= 0) eklenenler.splice(i, 1); },
    },
    garaj: { acikMi: () => false, ac: (opt) => { acilanKip = opt; } },
    kip: { aktifAd: 'yaya' },
  };
  const sahne = new THREE.Scene();
  const g = galeriKur(sahteCtx, { sahne });
  const s = sayim(g.grup);
  kontrol(s.cizim <= 6, `galeriKur (${mobil ? 'mobil' : 'masa'}) çizim ${s.cizim} > 6`);
  kontrol(s.nan === 0, `galeriKur (${mobil ? 'mobil' : 'masa'}): NaN bulundu (${s.nan})`);
  kontrol(eklenenler.length === 1 && eklenenler[0].yazi === 'F · Galeriye gir', 'F · Galeriye gir etkileşimi eklenmedi');
  kontrol(eklenenler[0].kosul(sahteCtx) === true, 'etkileşim koşulu yaya kipinde true olmalı');
  eklenenler[0].eylem(sahteCtx);
  kontrol(acilanKip?.kip === 'galeri', 'etkileşim garajı galeri kipinde açmalı');

  // 600 m görünürlük gizleme testi
  g.guncelle(0.016, new THREE.Vector3(GALERI.x + 1500, 1625, GALERI.z + 1500));
  kontrol(!g.galeriGrup.visible && !g.taksiGrup.visible && !g.grup.visible, '600 m dışında gizlenmedi');
  g.guncelle(0.016, new THREE.Vector3(GALERI.x + 25, 1625, GALERI.z));
  kontrol(g.galeriGrup.visible && !g.taksiGrup.visible && g.grup.visible, 'GALERI yanında sadece galeri görünmeli');
  g.guncelle(0.016, new THREE.Vector3(TAKSI_DURAGI.x + 20, 1625, TAKSI_DURAGI.z));
  kontrol(!g.galeriGrup.visible && g.taksiGrup.visible && g.grup.visible, 'TAKSI_DURAGI yanında sadece taksi durağı görünmeli');

  g.dispose();
  kontrol(sahne.children.length === 0 && eklenenler.length === 0, 'dispose() sahne veya etkileşimi temizlemedi');
  console.log(`  galeriKur (${mobil ? 'mobil' : 'masa '}): ${s.cizim} çizim (DOM dışı), ${s.ucgen} üçgen, 0 NaN, 600m gizleme tamam`);
}

// 1c) Kamyonet yük modelleri (5 tür)
kontrol(YUK_TURLERI.length === 5, `YUK_TURLERI 5 tür olmalı (${YUK_TURLERI.length})`);
for (const tur of YUK_TURLERI) {
  const tek = yukModeliOlustur(tur);
  const st = sayim(tek.grup);
  kontrol(tek.mesh?.isMesh && !tek.mesh.isInstancedMesh, `${tur}: tekil çağrı normal Mesh olmalı`);
  kontrol(st.cizim === 1 && st.nan === 0, `${tur} tekil: çizim=${st.cizim}, nan=${st.nan}`);

  const kasa = yukModeliOlustur(tur, { duzen: 'kasa', adet: 8 });
  const sk = sayim(kasa.grup);
  kontrol(kasa.mesh?.isInstancedMesh, `${tur}: kasa düzeni InstancedMesh olmalı`);
  kontrol(sk.cizim === 1 && sk.nan === 0, `${tur} kasa: çizim=${sk.cizim}, nan=${sk.nan}`);
  kontrol(kasa.mesh.count === 8, `${tur} kasa: adet=8 olmalı (${kasa.mesh.count})`);

  // Örneklerin KAMYONET_KASA sınırlarında olduğunu kontrol et
  const m4 = new THREE.Matrix4();
  const p = new THREE.Vector3();
  for (let i = 0; i < kasa.mesh.count; i++) {
    kasa.mesh.getMatrixAt(i, m4);
    p.setFromMatrixPosition(m4);
    kontrol(
      p.x >= KAMYONET_KASA.x0 && p.x <= KAMYONET_KASA.x1 &&
      p.z >= KAMYONET_KASA.z0 && p.z <= KAMYONET_KASA.z1 &&
      p.y >= KAMYONET_KASA.yTaban - 0.02,
      `${tur} kasa örnek #${i} kasa dışı: (${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)})`,
    );
  }
  kasa.adetAyarla(0);
  kontrol(kasa.mesh.count === 0 && !kasa.mesh.visible, `${tur}: adetAyarla(0) gizlemeli`);
  kasa.adetAyarla(5);
  kontrol(kasa.mesh.count === 5 && kasa.mesh.visible, `${tur}: adetAyarla(5) göstermeli`);
  tek.dispose();
  kasa.dispose();
  console.log(`  yük ${tur.padEnd(8)}: tekil ${st.ucgen} üçg (1 çizim) | kasa InstancedMesh 8x (1 çizim) | kapasite ${kasa.kapasite}`);
}

// ---------------- 2) TARAYICI (EDGE) GÖRSEL + GARAJ SATIN ALMA TESTİ ----------------
console.log('\n=== 2) Edge + Playwright galeri, taksi durağı, yükler ve garaj satın alma testi ===');
const PORT = 8098;
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

const TEST_HTML = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Galeri, Taksi Durağı, Yükler & Satın Alma Testi</title>
<style>html,body{margin:0;height:100%;background:#111;overflow:hidden}</style>
</head><body>
<script type="module">
  import * as THREE from '/lib/three.module.js';
  import { ARAC_TURLERI, YUK_TURLERI, aracModeliOlustur, yukModeliOlustur } from '/araclar-modeller.js';
  import { GALERI, TAKSI_DURAGI, galeriKur } from '/galeri.js';
  import { garajKur } from '/garaj.js';

  function temizle() {
    window.__garaj?.kapat?.();
    document.getElementById('testCanvas')?.remove();
  }

  function rendererKur() {
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.domElement.id = 'testCanvas';
    r.setSize(window.innerWidth, window.innerHeight);
    r.setPixelRatio(1);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.1;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    document.body.appendChild(r.domElement);
    return r;
  }

  function gunduzSahnesi() {
    const sc = new THREE.Scene();
    sc.background = new THREE.Color('#9ec4e8');
    sc.fog = new THREE.Fog('#c8daf0', 45, 240);
    sc.add(new THREE.HemisphereLight('#d6e8ff', '#7d6e5a', 0.95));
    const gun = new THREE.DirectionalLight('#fff2d8', 1.65);
    gun.position.set(22, 34, 24);
    gun.castShadow = true;
    gun.shadow.mapSize.set(2048, 2048);
    gun.shadow.camera.left = -24; gun.shadow.camera.right = 24;
    gun.shadow.camera.top = 24; gun.shadow.camera.bottom = -24;
    gun.shadow.bias = -0.0005;
    sc.add(gun);

    // Zemin: toprak + ana asfalt yol + sarı şerit + kaldırım
    const toprak = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#9c8c74', roughness: 0.96 }),
    );
    toprak.position.y = -0.02;
    toprak.receiveShadow = true;
    sc.add(toprak);

    const yol = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 10.5).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#3f434a', roughness: 0.88 }),
    );
    yol.position.set(0, 0.01, 11.4);
    yol.receiveShadow = true;
    sc.add(yol);
    for (let x = -70; x <= 70; x += 7) {
      const s = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 0.16).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: '#f0ca48' }),
      );
      s.position.set(x, 0.025, 11.4);
      sc.add(s);
    }
    return sc;
  }

  // 1) OTO GALERİ görüntüsü + gerçek DOM çizim sayısı ölçümü
  window.__galeriCek = () => {
    temizle();
    const r = rendererKur();
    const sc = gunduzSahnesi();
    const g = galeriKur({}, {
      sahne: sc,
      galeri: { x: 0, z: 0, yon: 0 },
      taksiDuragi: { x: 80, z: 0, yon: 0 },
      mobil: false,
    });
    const cam = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.2, 300);
    cam.position.set(8.6, 5.2, 16.2);
    cam.lookAt(-0.6, 1.85, -0.4);
    r.render(sc, cam);
    let cizimG = 0, cizimT = 0;
    g.galeriGrup.traverse((o) => { if (o.isMesh && o.visible) cizimG++; });
    g.taksiGrup.traverse((o) => { if (o.isMesh && o.visible) cizimT++; });
    return { cizimG, cizimT, toplam: cizimG + cizimT, bilgi: g.bilgi };
  };

  // 2) TAKSİ DURAĞI görüntüsü
  window.__taksiCek = () => {
    temizle();
    const r = rendererKur();
    const sc = gunduzSahnesi();
    // Çarşı yolu biraz daha yakın
    const yol = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 8.5).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#3d4148', roughness: 0.88 }),
    );
    yol.position.set(0, 0.015, 6.6);
    yol.receiveShadow = true;
    sc.add(yol);
    // Arka fonda sade çarşı bina silueti (kompozisyon derinliği)
    const arka = new THREE.Mesh(
      new THREE.BoxGeometry(22, 9.5, 8),
      new THREE.MeshStandardMaterial({ color: '#cfc4b2', roughness: 0.92 }),
    );
    arka.position.set(0, 4.75, -8.5);
    sc.add(arka);

    galeriKur({}, {
      sahne: sc,
      galeri: { x: 120, z: 0, yon: 0 },
      taksiDuragi: { x: 0, z: 0, yon: 0 },
      mobil: false,
    });
    const cam = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.2, 300);
    cam.position.set(-4.6, 3.6, 10.8);
    cam.lookAt(0.0, 1.35, -0.2);
    r.render(sc, cam);
  };

  // 3) KAMYONET + 5 YÜK MODELİ görüntüsü (kasada yüklü kamyonet + önde 5 tür yan yana)
  window.__yukCek = () => {
    temizle();
    const r = rendererKur();
    const sc = gunduzSahnesi();

    // Sol-arkada patates çuvalları yüklü kamyonet (kasa görünür 3/4 arka-yan açı)
    const km1 = aracModeliOlustur('kamyonet', { mobil: false, renk: '#ebe7dc' });
    km1.grup.position.set(-2.75, 0, -1.0);
    km1.grup.rotation.y = 2.45;
    const yuk1 = yukModeliOlustur('patates', { duzen: 'kasa', adet: 16 });
    km1.grup.add(yuk1.grup);
    sc.add(km1.grup);

    // Sağ-arkada sebze kasaları yüklü ikinci kamyonet
    const km2 = aracModeliOlustur('kamyonet', { mobil: false, renk: '#2f5e8c' });
    km2.grup.position.set(2.75, 0, -1.1);
    km2.grup.rotation.y = -2.42;
    const yuk2 = yukModeliOlustur('sebze', { duzen: 'kasa', adet: 15 });
    km2.grup.add(yuk2.grup);
    sc.add(km2.grup);

    // Ön sırada 5 yük türünün tekil modelleri (patates, bugday, sut, saman, sebze)
    const xs = [-2.5, -1.25, 0, 1.25, 2.5];
    YUK_TURLERI.forEach((tur, idx) => {
      const m = yukModeliOlustur(tur);
      m.grup.position.set(xs[idx], 0, 2.25);
      m.grup.rotation.y = 0.35;
      sc.add(m.grup);
    });

    const cam = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 200);
    cam.position.set(0.0, 3.05, 6.95);
    cam.lookAt(0.0, 0.82, 0.1);
    r.render(sc, cam);
  };

  // 4) GARAJ SATIN ALMA KİPİ (mock ctx.ekonomi ile)
  window.__ekonomiKur = (bakiye = 15000) => {
    temizle();
    localStorage.removeItem('agrida_garaj_v2');
    const FIYAT = {
      sedan: 0,
      hatchback: 12000,
      kamyonet: 22000,
      taksi: 28000,
      panelvan: 34000,
      traktor: 40000,
      minibus: 55000,
    };
    let para = bakiye;
    const sahip = new Set(['sedan']);
    const ekonomi = {
      para: () => para,
      harca: (tl) => { if (para < tl) return false; para -= tl; return true; },
      kazan: (tl) => { para += tl; },
      sahipMi: (tur) => sahip.has(tur),
      fiyat: (tur) => FIYAT[tur] ?? 0,
      satinAl: (tur) => {
        if (sahip.has(tur)) return true;
        const f = FIYAT[tur] ?? 0;
        if (para < f) return false;
        para -= f;
        sahip.add(tur);
        return true;
      },
      aracListesi: () => ARAC_TURLERI.map((a) => ({ tur: a.tur, fiyat: FIYAT[a.tur] ?? 0, sahip: sahip.has(a.tur) })),
    };
    window.__secimler = [];
    window.__ekonomi = ekonomi;
    window.__garaj?.kapat?.();
    document.getElementById('agridaGaraj')?.remove();
    window.__garaj = garajKur({ ekonomi }, {
      araclar: ARAC_TURLERI,
      sec(tur, renk, plaka, ek) { window.__secimler.push({ tur, renk, plaka, ek }); },
    });
  };

  // 5) Ekonomisiz geri dönüş kontrolü
  window.__ekonomisizKur = () => {
    temizle();
    document.getElementById('agridaGaraj')?.remove();
    window.__secimler = [];
    window.__garaj = garajKur({}, {
      araclar: ARAC_TURLERI,
      sec(tur, renk, plaka, ek) { window.__secimler.push({ tur, renk, plaka, ek }); },
    });
  };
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
  sayfa.on('console', (m) => { if (m.type() === 'error') sayfaHata.push(`console: ${m.text()}`); });

  await sayfa.route(`http://localhost:${PORT}/__galeri_test__`, (route) => {
    route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: TEST_HTML });
  });
  await sayfa.goto(`http://localhost:${PORT}/__galeri_test__`, { waitUntil: 'networkidle' });
  await sayfa.waitForFunction(() => typeof window.__galeriCek === 'function', null, { timeout: 15000 });

  // 1) Oto Galeri + DOM çizim bütçesi
  const galeriOlcum = await sayfa.evaluate(() => window.__galeriCek());
  await bekle(120);
  await sayfa.screenshot({ path: path.join(CIKTI, 'oto-galeri.png') });
  kontrol(galeriOlcum.toplam <= 6, `Tarayıcı çizim bütçesi aşıldı: ${galeriOlcum.toplam} > 6`);
  console.log(`  oto-galeri.png tamam (tarayıcı çizim: galeri ${galeriOlcum.cizimG} + taksi ${galeriOlcum.cizimT} = ${galeriOlcum.toplam} ≤ 6)`);

  // 2) Taksi Durağı
  await sayfa.evaluate(() => window.__taksiCek());
  await bekle(120);
  await sayfa.screenshot({ path: path.join(CIKTI, 'taksi-duragi.png') });
  console.log('  taksi-duragi.png tamam');

  // 3) Kamyonet + 5 yük
  await sayfa.evaluate(() => window.__yukCek());
  await bekle(120);
  await sayfa.screenshot({ path: path.join(CIKTI, 'yukler-kamyonet.png') });
  console.log('  yukler-kamyonet.png tamam');

  // 4) Garaj satın alma kipi (başlangıç 15.000 ₺: sedan sahip, hatchback 12.000 ₺, kamyonet 22.000 ₺)
  await sayfa.evaluate(() => {
    window.__ekonomiKur(15000);
    window.__garaj.ac({ kip: 'galeri' });
  });
  await bekle(500);

  const acilisDurum = await sayfa.evaluate(() => ({
    baslik: document.querySelector('#agridaGaraj .ag-g-p-ust h2')?.textContent?.trim(),
    cuzdan: document.querySelector('#agridaGaraj .ag-g-cuzdan')?.textContent?.trim(),
    kilitliSayi: document.querySelectorAll('#agridaGaraj .ag-g-kart.kilitli').length,
  }));
  kontrol(/Oto Galeri/.test(acilisDurum.baslik ?? ''), `galeri kip başlığı 'Oto Galeri' içermeli (${acilisDurum.baslik})`);
  kontrol(/15\.000\s*₺/.test(acilisDurum.cuzdan ?? ''), `cüzdan 15.000 ₺ göstermeli (${acilisDurum.cuzdan})`);
  kontrol(acilisDurum.kilitliSayi === 6, `6 araç kilitli olmalı (${acilisDurum.kilitliSayi})`);

  // Yetersiz bakiyeli araca tıkla: kamyonet (22.000 ₺ → Eksik 7.000 ₺)
  await sayfa.click('#agridaGaraj .ag-g-kart[data-tur="kamyonet"]');
  await bekle(350);
  const kilitliDugme = await sayfa.evaluate(() => {
    const b = document.querySelector('#agridaGaraj .ag-g-sec');
    return { yazi: b?.textContent?.trim(), pasif: b?.disabled, sinif: b?.className };
  });
  kontrol(/Eksik 7\.000 ₺/.test(kilitliDugme.yazi ?? '') && kilitliDugme.pasif, `yetersiz bakiye düğmesi hatalı: ${JSON.stringify(kilitliDugme)}`);
  await sayfa.screenshot({ path: path.join(CIKTI, 'garaj-kilitli.png') });
  console.log(`  garaj-kilitli.png tamam (${kilitliDugme.yazi})`);

  // Satın alınabilir araca tıkla: hatchback (12.000 ₺)
  await sayfa.click('#agridaGaraj .ag-g-kart[data-tur="hatchback"]');
  await bekle(300);
  const alDugme = await sayfa.evaluate(() => {
    const b = document.querySelector('#agridaGaraj .ag-g-sec');
    return { yazi: b?.textContent?.trim(), pasif: b?.disabled };
  });
  kontrol(/Satın al · 12\.000 ₺/.test(alDugme.yazi ?? '') && !alDugme.pasif, `satın al düğmesi hatalı: ${JSON.stringify(alDugme)}`);

  // Satın al!
  await sayfa.click('#agridaGaraj .ag-g-sec');
  await bekle(320);
  await sayfa.screenshot({ path: path.join(CIKTI, 'garaj-satinalindi.png') });

  const sonDurum = await sayfa.evaluate(() => ({
    para: window.__ekonomi.para(),
    sahipMi: window.__ekonomi.sahipMi('hatchback'),
    cuzdan: document.querySelector('#agridaGaraj .ag-g-cuzdan')?.textContent?.trim(),
    dugme: document.querySelector('#agridaGaraj .ag-g-sec')?.textContent?.trim(),
    toast: document.querySelector('#agridaGaraj .ag-g-mesaj')?.textContent?.trim(),
    kilitliSayi: document.querySelectorAll('#agridaGaraj .ag-g-kart.kilitli').length,
  }));
  kontrol(sonDurum.para === 3000 && sonDurum.sahipMi, `satın alma sonrası ekonomi hatalı: ${JSON.stringify(sonDurum)}`);
  kontrol(/3\.000\s*₺/.test(sonDurum.cuzdan ?? ''), `cüzdan 3.000 ₺ olmalı (${sonDurum.cuzdan})`);
  kontrol(sonDurum.dugme === 'Aracı Seç', `satın alma sonrası düğme 'Aracı Seç' olmalı (${sonDurum.dugme})`);
  kontrol(sonDurum.kilitliSayi === 5, `satın alma sonrası 5 araç kilitli kalmalı (${sonDurum.kilitliSayi})`);
  console.log(`  garaj-satinalindi.png tamam (bakiye ${sonDurum.cuzdan}, düğme "${sonDurum.dugme}", kutlama "${sonDurum.toast}")`);

  // Satın alınan aracı seç
  await sayfa.click('#agridaGaraj .ag-g-sec');
  await bekle(200);
  const secilen = await sayfa.evaluate(() => window.__secimler);
  kontrol(secilen.length === 1 && secilen[0].tur === 'hatchback', `satın alınan araç seçilemedi: ${JSON.stringify(secilen)}`);

  // Ekonomisiz geri dönüş (tüm araçlar açık)
  await sayfa.evaluate(() => {
    window.__ekonomisizKur();
    window.__garaj.ac();
  });
  await bekle(250);
  const geriDonus = await sayfa.evaluate(() => ({
    kilitli: document.querySelectorAll('#agridaGaraj .ag-g-kart.kilitli').length,
    cuzdanGorunur: getComputedStyle(document.querySelector('#agridaGaraj .ag-g-cuzdan')).display !== 'none',
    dugme: document.querySelector('#agridaGaraj .ag-g-sec')?.textContent?.trim(),
  }));
  kontrol(geriDonus.kilitli === 0 && !geriDonus.cuzdanGorunur && /Aracı Seç/.test(geriDonus.dugme ?? ''), `ekonomisiz geri dönüş hatalı: ${JSON.stringify(geriDonus)}`);
  console.log('  ekonomisiz geri dönüş (tüm araçlar açık) tamam');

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
console.log('TOPLAM: hata yok (galeri + taksi durağı + 5 yük modeli + garaj satın alma kipi tamam)');
