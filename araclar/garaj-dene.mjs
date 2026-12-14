// Araç modelleri ve garaj arayüzü deneme + ekran görüntüsü betiği.
// 1) Node'da tüm 7 modelin sözleşme, çizim sayısı (≤ 8), üçgen bütçesi (≤ 10 bin), NaN ve zemin teması (minY ≈ 0) denetimi.
// 2) Edge + Playwright ile canlı garaj arayüzü (masaüstü + 844×390 telefon), renk/plaka/kayıt (agrida_garaj_v2) testi
//    ve ciktilar/garaj/ altına ekran görüntüleri.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from '../ornek/lib/three.module.js';
import { ARAC_TURLERI, aracModeliOlustur, rastgelePlaka } from '../ornek/araclar-modeller.js';

const KOK = path.join(import.meta.dirname, '..');
const CIKTI = path.join(KOK, 'ciktilar', 'garaj');
fs.mkdirSync(CIKTI, { recursive: true });

const hatalar = [];
const kontrol = (kosul, mesaj) => {
  if (!kosul) hatalar.push(mesaj);
};

// ---------------- 1) NODE DOĞRULAMASI ----------------
console.log('=== 1) Node model denetimi (7 araç × masaüstü/mobil) ===');
const SURUS_ALANLAR = ['maxHiz', 'ivme', 'fren', 'donus', 'agirlik', 'yerdenYukseklik', 'tekerYaricap', 'aks'];

for (const bilgi of ARAC_TURLERI) {
  for (const mobil of [false, true]) {
    const m = aracModeliOlustur(bilgi.tur, { mobil, romork: bilgi.tur === 'traktor' });
    kontrol(m.grup?.isGroup, `${bilgi.tur}: grup THREE.Group olmalı`);
    kontrol(Array.isArray(m.tekerler) && m.tekerler.length >= 3, `${bilgi.tur}: tekerler eksik`);
    kontrol(m.tekerler.every((t) => t?.isMesh), `${bilgi.tur}: tekerler elemanları Mesh olmalı`);
    kontrol(Array.isArray(m.onlar) && m.onlar.length === 2, `${bilgi.tur}: onlar 2 ön direksiyon mili olmalı`);
    kontrol(typeof m.renkAyarla === 'function', `${bilgi.tur}: renkAyarla işlevi yok`);
    kontrol(typeof m.plakaAyarla === 'function', `${bilgi.tur}: plakaAyarla işlevi yok`);
    for (const a of SURUS_ALANLAR) {
      kontrol(Number.isFinite(m.surusAyar?.[a]), `${bilgi.tur}: surusAyar.${a} geçersiz`);
    }

    // Renk ve plaka değişim çağrısı hatasız çalışsın
    m.renkAyarla('#336699');
    m.plakaAyarla('04 TST 99');

    if (bilgi.tur === 'minibus') {
      kontrol(Array.isArray(m.koltuklar) && m.koltuklar.length >= 14 && m.koltuklar.length <= 16, `minibus: koltuk sayısı 14-16 olmalı (${m.koltuklar?.length})`);
      kontrol(m.koltuklar.every((k) => Number.isFinite(k.x) && Number.isFinite(k.y) && Number.isFinite(k.z)), 'minibus: koltuk koordinatları geçersiz');
      kontrol(Number.isFinite(m.kapi?.x) && Number.isFinite(m.kapi?.z), 'minibus: kapi {x,z} eksik');
      m.kapiAc?.(1);
      m.yolcuAyarla?.(0);
    }

    let cizim = 0, ucgen = 0, nan = 0;
    m.grup.traverse((o) => {
      if (o.isMesh && o.visible) {
        cizim++;
        const g = o.geometry;
        const pos = g.attributes.position;
        ucgen += g.index ? g.index.count / 3 : pos.count / 3;
        for (let i = 0; i < pos.array.length; i++) if (!Number.isFinite(pos.array[i])) nan++;
        if (g.attributes.normal) {
          for (let i = 0; i < g.attributes.normal.array.length; i++) if (!Number.isFinite(g.attributes.normal.array[i])) nan++;
        }
      }
    });
    const box = new THREE.Box3().setFromObject(m.grup);
    kontrol(cizim <= 8, `${bilgi.tur} (${mobil ? 'mobil' : 'masa'}): çizim ${cizim} > 8`);
    kontrol(ucgen <= 10000, `${bilgi.tur} (${mobil ? 'mobil' : 'masa'}): üçgen ${ucgen} > 10000`);
    kontrol(nan === 0, `${bilgi.tur}: ${nan} NaN köşe/normal`);
    kontrol(Math.abs(box.min.y) < 0.03, `${bilgi.tur}: minY=${box.min.y.toFixed(3)} yere oturmuyor`);

    console.log(
      `  ${bilgi.tur.padEnd(10)} ${mobil ? 'mobil' : 'masa '} · çizim ${cizim}/8 · üçgen ${String(Math.round(ucgen)).padStart(4)} · minY ${box.min.y.toFixed(3)} · boy ${(box.max.z - box.min.z).toFixed(2)} m`,
    );
  }
}

for (let i = 0; i < 10; i++) {
  const p = rastgelePlaka();
  kontrol(/^04 [A-Z]{1,3} \d{2,4}$/.test(p), `rastgelePlaka biçimi geçersiz: ${p}`);
}

// ---------------- 2) TARAYICI (EDGE) GARAJ & GÖRSEL TESTİ ----------------
console.log('\n=== 2) Edge + Playwright garaj ve görsel denetimi ===');
const PORT = 8097;
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

const GARAJ_HTML = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Garaj Testi</title>
<style>html,body{margin:0;height:100%;background:#111;overflow:hidden}</style>
</head><body>
<script type="module">
  import * as THREE from '/lib/three.module.js';
  import { ARAC_TURLERI, aracModeliOlustur } from '/araclar-modeller.js';
  import { garajKur, garajKayitOku } from '/garaj.js';

  window.__secimler = [];
  window.__garaj = garajKur({}, {
    araclar: ARAC_TURLERI,
    sec(tur, renk, plaka, ek) {
      window.__secimler.push({ tur, renk, plaka, ek });
    },
  });
  window.__garajKayitOku = garajKayitOku;

  // Tüm 7 aracı yan yana seren sergi sahnesi (ön & arka açı çekimi için)
  window.__sergiKur = (arka = false) => {
    window.__garaj.kapat();
    let cv = document.getElementById('sergiCanvas');
    if (cv) cv.remove();
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.domElement.id = 'sergiCanvas';
    r.setSize(window.innerWidth, window.innerHeight);
    r.setPixelRatio(1);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.1;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    document.body.appendChild(r.domElement);

    const sc = new THREE.Scene();
    sc.background = new THREE.Color('#202630');
    sc.fog = new THREE.Fog('#202630', 24, 58);

    const cam = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 120);
    if (!arka) {
      cam.position.set(11.5, 6.2, 16.5);
      cam.lookAt(0, 0.9, -0.4);
    } else {
      cam.position.set(-11.5, 6.0, -16.8);
      cam.lookAt(0, 0.9, -0.4);
    }

    sc.add(new THREE.HemisphereLight('#e5eeff', '#4b4036', 1.25));
    const sun = new THREE.DirectionalLight('#fff2da', 2.2);
    sun.position.set(12, 18, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -16; sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -14;
    sc.add(sun);

    const rim = new THREE.DirectionalLight('#9bc2ff', 0.8);
    rim.position.set(-12, 8, -14);
    sc.add(rim);

    const zemin = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 60).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#333842', roughness: 0.88 }),
    );
    zemin.receiveShadow = true;
    sc.add(zemin);

    // 7 araç yan yana (X ekseni boyunca düzenli aralıkla)
    const aralik = 3.15;
    ARAC_TURLERI.forEach((a, i) => {
      const m = aracModeliOlustur(a.tur, { romork: a.tur === 'traktor' });
      if (a.tur === 'minibus') m.kapiAc(0.85);
      const x = (i - 3) * aralik;
      m.grup.position.set(x, 0, a.tur === 'traktor' ? 1.0 : 0);
      sc.add(m.grup);
    });

    r.render(sc, cam);
  };
  window.__hazir = true;
</script>
</body></html>`;

try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {}
    await bekle(200);
  }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const sayfa = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
  const tarayiciHata = [];
  sayfa.on('pageerror', (e) => tarayiciHata.push(`pageerror: ${e.message}`));
  sayfa.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) tarayiciHata.push(`console: ${m.text()}`); });

  await sayfa.route(`http://localhost:${PORT}/__garaj_test.html`, (route) => {
    route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: GARAJ_HTML });
  });

  await sayfa.goto(`http://localhost:${PORT}/__garaj_test.html`);
  await sayfa.waitForFunction(() => window.__hazir === true, null, { timeout: 15000 });

  // A) Tüm 7 araç ön ve arka 3/4 sergi görüntüleri
  await sayfa.evaluate(() => window.__sergiKur(false));
  await bekle(250);
  await sayfa.screenshot({ path: path.join(CIKTI, 'tum-araclar-on.png') });
  console.log('  kaydedildi: ciktilar/garaj/tum-araclar-on.png');

  await sayfa.evaluate(() => window.__sergiKur(true));
  await bekle(250);
  await sayfa.screenshot({ path: path.join(CIKTI, 'tum-araclar-arka.png') });
  console.log('  kaydedildi: ciktilar/garaj/tum-araclar-arka.png');

  // B) Garaj arayüzünü aç ve 7 aracı tek tek seçip görüntü al
  await sayfa.evaluate(() => {
    document.getElementById('sergiCanvas')?.remove();
    window.__garaj.ac();
  });
  await bekle(400);
  kontrol(await sayfa.evaluate(() => window.__garaj.acikMi() === true), 'garaj ac() sonrası acikMi false');

  for (const a of ARAC_TURLERI) {
    await sayfa.locator(`.ag-g-kart[data-tur="${a.tur}"]`).click();
    await bekle(320);

    // Minibüste sürgülü kapıyı aç, traktörde römorku tak ki ekran görüntüsünde ikisi de görünsün!
    if (a.tur === 'minibus') {
      await sayfa.locator('.ag-g-ek-btn').click();
      // Sağ sürgülü kapıyı (-X tarafı) ve iç koltukları göstermek için kamerayı sağ-ön açıya sürükle
      await sayfa.mouse.move(460, 360);
      await sayfa.mouse.down();
      await sayfa.mouse.move(260, 355, { steps: 10 });
      await sayfa.mouse.up();
      await bekle(750);
    } else if (a.tur === 'traktor') {
      await sayfa.locator('.ag-g-ek-btn').click();
      await bekle(550);
    }

    await sayfa.screenshot({ path: path.join(CIKTI, `garaj-${a.tur}.png`) });
    console.log(`  kaydedildi: ciktilar/garaj/garaj-${a.tur}.png`);
  }

  // C) Renk seçimi + rastgele plaka + kaydetme ve localStorage ('agrida_garaj_v2') testi
  await sayfa.locator('.ag-g-kart[data-tur="hatchback"]').click();
  await bekle(200);
  await sayfa.locator('.ag-g-renk[data-hex="#b82924"]').click();
  await sayfa.locator('.ag-g-zar').click();
  await bekle(200);
  const plakaDeger = await sayfa.locator('.ag-g-plaka-in').inputValue();
  kontrol(plakaDeger.startsWith('04 '), `Plaka 04 ile başlamalı: ${plakaDeger}`);

  await sayfa.locator('.ag-g-sec').click();
  await bekle(250);

  const sonuc = await sayfa.evaluate(() => ({
    acikMi: window.__garaj.acikMi(),
    kayit: JSON.parse(localStorage.getItem('agrida_garaj_v2') || 'null'),
    secimler: window.__secimler,
  }));
  kontrol(sonuc.acikMi === false, 'Seçim sonrası garaj kapanmadı');
  kontrol(sonuc.kayit?.tur === 'hatchback' && sonuc.kayit?.renk === '#b82924' && sonuc.kayit?.plaka === plakaDeger, `localStorage agrida_garaj_v2 uyuşmadı: ${JSON.stringify(sonuc.kayit)}`);
  kontrol(sonuc.secimler.length === 1 && sonuc.secimler[0].tur === 'hatchback' && sonuc.secimler[0].renk === '#b82924', 'sec(tur, renk) geri çağrısı çalışmadı');
  console.log('  localStorage agrida_garaj_v2 doğrulandı:', JSON.stringify(sonuc.kayit));

  // D) Mobil yatay (844×390) görünüm ve dokunma hedefi testi
  await sayfa.setViewportSize({ width: 844, height: 390 });
  await sayfa.evaluate(() => window.__garaj.ac({ tur: 'kamyonet' }));
  await bekle(450);
  const mobilOlcu = await sayfa.evaluate(() => {
    const kart = document.querySelector('.ag-g-kart')?.getBoundingClientRect();
    const sec = document.querySelector('.ag-g-sec')?.getBoundingClientRect();
    const kapat = document.querySelector('.ag-g-kapat')?.getBoundingClientRect();
    const liste = document.querySelector('.ag-g-liste');
    return {
      kartH: Math.round(kart?.height ?? 0),
      secH: Math.round(sec?.height ?? 0),
      kapatH: Math.round(kapat?.height ?? 0),
      kaydirilabilir: liste ? liste.scrollHeight > liste.clientHeight : false,
    };
  });
  kontrol(mobilOlcu.kartH >= 44 && mobilOlcu.secH >= 44 && mobilOlcu.kapatH >= 44, `Mobil dokunma hedefleri < 44px: ${JSON.stringify(mobilOlcu)}`);
  kontrol(mobilOlcu.kaydirilabilir, 'Mobil araç listesi kaydırılabilir olmalı');
  await sayfa.screenshot({ path: path.join(CIKTI, 'garaj-mobil.png') });
  console.log('  kaydedildi: ciktilar/garaj/garaj-mobil.png', JSON.stringify(mobilOlcu));

  for (const h of tarayiciHata) hatalar.push(h);
  await tarayici.close();
} finally {
  sunucu.kill();
}

console.log('\n=== ÖZET ===');
if (hatalar.length) {
  for (const h of hatalar) console.error('HATA:', h);
  process.exit(1);
}
console.log('TOPLAM: hata yok (7 model + garaj masaüstü & mobil doğrulandı)');
