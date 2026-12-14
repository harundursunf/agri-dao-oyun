// Araç modelleri, araç içi (AF), gece lambaları ve garaj arayüzü deneme + ekran görüntüsü betiği.
// 1) Node'da tüm 7 modelin sözleşme, çizim sayısı (≤ 10, sade iç ≤ 8), mobil üçgen bütçesi (≤ 10 bin),
//    direksiyon/ibreler/kabinGoz/icGorunum/lambalar/farNoktalari/stopNoktalari, NaN ve zemin teması (minY ≈ 0) denetimi.
// 2) Edge + Playwright ile:
//    - ciktilar/garaj/ic-<tur>.png (kabin.js kamerasından direksiyon, 9-3 eller, göstergeler, konsol, ayna)
//    - ciktilar/garaj/gece-<tur>.png (gece ön + arka 3/4: far, stop, geri, sinyal, plaka ve iç gösterge ışıkları)
//    - Garaj masaüstü + 844×390 telefon arayüzü ve localStorage ('agrida_garaj_v2') doğrulaması.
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
console.log('=== 1) Node model + iç mekân + lamba denetimi (7 araç) ===');
const SURUS_ALANLAR = ['maxHiz', 'ivme', 'fren', 'donus', 'agirlik', 'yerdenYukseklik', 'tekerYaricap', 'aks'];

const sayim = (grup) => {
  let cizim = 0, ucgen = 0, nan = 0;
  grup.traverse((o) => {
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
  return { cizim, ucgen: Math.round(ucgen), nan };
};

for (const bilgi of ARAC_TURLERI) {
  for (const mobil of [false, true]) {
    const m = aracModeliOlustur(bilgi.tur, { mobil, romork: bilgi.tur === 'traktor' });
    kontrol(m.grup?.isGroup, `${bilgi.tur}: grup THREE.Group olmalı`);
    kontrol(Array.isArray(m.tekerler) && m.tekerler.length >= 3, `${bilgi.tur}: tekerler eksik`);
    kontrol(m.tekerler.every((t) => t?.isMesh), `${bilgi.tur}: tekerler elemanları Mesh olmalı`);
    kontrol(Array.isArray(m.onlar) && m.onlar.length === 2, `${bilgi.tur}: onlar 2 ön direksiyon mili olmalı`);
    kontrol(typeof m.renkAyarla === 'function', `${bilgi.tur}: renkAyarla yok`);
    kontrol(typeof m.plakaAyarla === 'function', `${bilgi.tur}: plakaAyarla yok`);
    kontrol(m.direksiyon?.isObject3D, `${bilgi.tur}: direksiyon Object3D yok`);
    kontrol(typeof m.ibreler?.hiz === 'function' && typeof m.ibreler?.devir === 'function', `${bilgi.tur}: ibreler.hiz/devir yok`);
    kontrol(typeof m.kabinGoz === 'function', `${bilgi.tur}: kabinGoz yok`);
    kontrol(typeof m.icGorunum === 'function', `${bilgi.tur}: icGorunum yok`);
    kontrol(typeof m.lambalar === 'function', `${bilgi.tur}: lambalar yok`);
    kontrol(typeof m.farlar === 'function', `${bilgi.tur}: farlar yok`);
    kontrol(Array.isArray(m.farNoktalari) && m.farNoktalari.length === 2, `${bilgi.tur}: farNoktalari 2 nokta olmalı`);
    kontrol(Array.isArray(m.stopNoktalari) && m.stopNoktalari.length === 2, `${bilgi.tur}: stopNoktalari 2 nokta olmalı`);
    for (const a of SURUS_ALANLAR) kontrol(Number.isFinite(m.surusAyar?.[a]), `${bilgi.tur}: surusAyar.${a} geçersiz`);

    // Arayüz çağrı testi
    m.renkAyarla('#336699');
    m.plakaAyarla('04 TST 99');
    m.direksiyon.rotation.z = 0.45;
    m.ibreler.hiz(75);
    m.ibreler.devir(3200);
    m.lambalar({ far: 2, stop: true, geri: true, sinyal: 1, sinyalYanik: true, ic: true });
    m.farlar(true);
    const goz = m.kabinGoz(new THREE.Vector3());
    kontrol(Number.isFinite(goz.x) && Number.isFinite(goz.y) && Number.isFinite(goz.z), `${bilgi.tur}: kabinGoz geçersiz`);

    if (bilgi.tur === 'minibus') {
      kontrol(Array.isArray(m.koltuklar) && m.koltuklar.length >= 14 && m.koltuklar.length <= 16, `minibus: koltuk sayısı 14-16 olmalı (${m.koltuklar?.length})`);
      kontrol(Number.isFinite(m.kapi?.x) && Number.isFinite(m.kapi?.z), 'minibus: kapi {x,z} eksik');
      m.kapiAc?.(1);
      m.yolcuAyarla?.(0);
    }

    const dis = sayim(m.grup);
    m.icGorunum(true);
    const ic = sayim(m.grup);
    m.icGorunum(false);

    const box = new THREE.Box3().setFromObject(m.grup);
    kontrol(dis.cizim <= 10, `${bilgi.tur} (${mobil ? 'mobil' : 'masa'}) dış çizim ${dis.cizim} > 10`);
    kontrol(ic.cizim <= 10, `${bilgi.tur} (${mobil ? 'mobil' : 'masa'}) iç çizim ${ic.cizim} > 10`);
    if (mobil) kontrol(dis.ucgen <= 10000 && ic.ucgen <= 10000, `${bilgi.tur} mobil üçgen > 10000 (${dis.ucgen}/${ic.ucgen})`);
    kontrol(dis.nan === 0 && ic.nan === 0, `${bilgi.tur}: NaN köşe/normal`);
    kontrol(Math.abs(box.min.y) < 0.03, `${bilgi.tur}: minY=${box.min.y.toFixed(3)} yere oturmuyor`);

    console.log(
      `  ${bilgi.tur.padEnd(10)} ${mobil ? 'mobil' : 'masa '} · çizim dış ${dis.cizim}/10 iç ${ic.cizim}/10 · üçgen ${String(dis.ucgen).padStart(5)} · göz (${goz.x.toFixed(2)},${goz.y.toFixed(2)},${goz.z.toFixed(2)})`,
    );
  }

  // Trafik/park için hafif iç mekân (sec.ic === false)
  const sade = aracModeliOlustur(bilgi.tur, { mobil: true, ic: false });
  const ss = sayim(sade.grup);
  kontrol(ss.cizim <= 8 && ss.ucgen < 6000, `${bilgi.tur} sade (ic:false) bütçe aşımı: çizim ${ss.cizim}, üçgen ${ss.ucgen}`);
}

for (let i = 0; i < 10; i++) {
  const p = rastgelePlaka();
  kontrol(/^04 [A-Z]{1,3} \d{2,4}$/.test(p), `rastgelePlaka biçimi geçersiz: ${p}`);
}

// ---------------- 2) TARAYICI (EDGE) KABİN, GECE & GARAJ TESTİ ----------------
console.log('\n=== 2) Edge + Playwright kabin içi, gece lambaları ve garaj denetimi ===');
const PORT = 8097;
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

const TEST_HTML = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Garaj & Araç İçi Testi</title>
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

  function sahneTemizle() {
    window.__garaj.kapat();
    document.getElementById('testCanvas')?.remove();
  }

  function rendererKur() {
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.domElement.id = 'testCanvas';
    r.setSize(window.innerWidth, window.innerHeight);
    r.setPixelRatio(1);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.15;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    document.body.appendChild(r.domElement);
    return r;
  }

  // A) KABİN İÇİ GÖRÜNTÜSÜ (kabin.js ile birebir aynı kamera: fov 72, near 0.05, +0.08 rad aşağı eğim)
  window.__icCek = (tur) => {
    sahneTemizle();
    const r = rendererKur();
    const sc = new THREE.Scene();
    sc.background = new THREE.Color('#273347'); // akşamüstü alacakaranlık ki gösterge ışıkları da parlasın!
    sc.fog = new THREE.Fog('#273347', 16, 95);

    // Dış ortam: asfalt yol + sarı şerit + uzakta Doğubayazıt tepeleri silueti
    const yol = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 120).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#3b3f47', roughness: 0.88 }),
    );
    yol.position.set(0, 0, 45);
    sc.add(yol);
    for (let z = 6; z < 90; z += 7) {
      const serit = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 3.0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e8c456' }));
      serit.position.set(0, 0.015, z);
      sc.add(serit);
    }
    const arazi = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 140).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#5b5246', roughness: 0.96 }),
    );
    arazi.position.set(0, -0.05, 55);
    sc.add(arazi);
    // Ufukta dağ silueti
    const dag = new THREE.Mesh(
      new THREE.ConeGeometry(34, 18, 7),
      new THREE.MeshStandardMaterial({ color: '#4c576c', roughness: 0.95 }),
    );
    dag.position.set(-8, 8.5, 82);
    sc.add(dag);

    // Kabin içini doğal aydınlatan ışıklar (güneş + yumuşak iç dolgu)
    sc.add(new THREE.HemisphereLight('#bfd3f2', '#4a433d', 1.15));
    const gunes = new THREE.DirectionalLight('#ffe4ba', 1.65);
    gunes.position.set(5, 8, 9);
    sc.add(gunes);
    const icDolgu = new THREE.PointLight('#ffe8c4', 1.4, 4.5);

    const m = aracModeliOlustur(tur, { mobil: false, romork: tur === 'traktor' });
    sc.add(m.grup);
    m.icGorunum(true);
    m.direksiyon.rotation.z = 0.28; // hafif sola dönük — ellerin direksiyonla uyumu görünsün
    m.ibreler.hiz(tur === 'traktor' ? 28 : 74);
    m.ibreler.devir(tur === 'traktor' ? 1850 : 3200);
    m.lambalar({ far: 1, stop: false, geri: false, sinyal: 1, sinyalYanik: true, ic: true });
    m.grup.updateMatrixWorld(true);

    const cam = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.05, 160);
    const goz = m.kabinGoz(new THREE.Vector3());
    cam.position.copy(goz);
    icDolgu.position.set(goz.x - 0.15, goz.y + 0.12, goz.z + 0.25);
    sc.add(icDolgu);

    // kabin.js satır 124-128 ile birebir aynı bakış (+0.08 rad aşağı)
    const e = new THREE.Euler(0.08, 0, 0, 'YXZ');
    cam.quaternion.setFromEuler(e);
    cam.rotateY(Math.PI);

    r.render(sc, cam);
  };

  // B) GECE LAMBALARI GÖRÜNTÜSÜ (aynı karede solda ön-3/4, sağda arka-3/4; far SpotLight + stop/geri/sinyal/plaka/iç!)
  window.__geceCek = (tur) => {
    sahneTemizle();
    const r = rendererKur();
    r.toneMappingExposure = 1.2;
    const sc = new THREE.Scene();
    sc.background = new THREE.Color('#070b14');
    sc.fog = new THREE.Fog('#070b14', 16, 48);

    sc.add(new THREE.HemisphereLight('#2a3b62', '#101218', 0.48));
    const ay = new THREE.DirectionalLight('#7ea2e8', 0.55);
    ay.position.set(-8, 14, 10);
    sc.add(ay);

    const zemin = new THREE.Mesh(
      new THREE.PlaneGeometry(70, 70).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#1b1f27', roughness: 0.42, metalness: 0.12 }),
    );
    zemin.receiveShadow = true;
    sc.add(zemin);

    const durum = { far: 2, stop: true, geri: true, sinyal: 1, sinyalYanik: true, ic: true };
    const buyuk = tur === 'minibus' || tur === 'traktor' || tur === 'panelvan' || tur === 'kamyonet';
    const ara = buyuk ? 2.15 : 1.75;

    // Sol araç: ön-sol 3/4 (farlar, sol sinyal, tavan/taksi ışığı, iç gösterge ışığı + yola düşen SpotLight hüzmesi!)
    const mOn = aracModeliOlustur(tur, { mobil: false, romork: tur === 'traktor' });
    mOn.grup.position.set(-ara, 0, 0.2);
    mOn.grup.rotation.y = 0.52;
    mOn.lambalar(durum);
    sc.add(mOn.grup);

    // Gerçek far SpotLight'ları farNoktalari'na bağlanır (oyundaki arac-isiklari.js gibi!)
    for (const fn of mOn.farNoktalari) {
      const sp = new THREE.SpotLight('#fff0c8', 22, 26, 0.46, 0.55, 1.3);
      sp.position.set(fn.x, fn.y, fn.z + 0.05);
      const hedef = new THREE.Object3D();
      hedef.position.set(fn.x, fn.y - 0.55, fn.z + 11);
      mOn.grup.add(sp, hedef);
      sp.target = hedef;
    }

    // Sağ araç: arka-sol 3/4 (stop/fren, geri vites, sol sinyal, plaka lambası!)
    const mArka = aracModeliOlustur(tur, { mobil: false, romork: false });
    mArka.grup.position.set(ara, 0, -0.2);
    mArka.grup.rotation.y = Math.PI - 0.48;
    mArka.lambalar(durum);
    sc.add(mArka.grup);

    // Arka stopların yere hafif kırmızı yansıması
    const stopIsik = new THREE.PointLight('#ff2a1a', 3.2, 6.5);
    stopIsik.position.set(ara - 0.5, 0.85, 2.5);
    sc.add(stopIsik);

    const cam = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 100);
    const d = buyuk ? 9.8 : 7.6;
    cam.position.set(0, buyuk ? 2.75 : 2.15, d);
    cam.lookAt(0, buyuk ? 1.1 : 0.82, 0);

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
    route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: TEST_HTML });
  });

  await sayfa.goto(`http://localhost:${PORT}/__garaj_test.html`);
  await sayfa.waitForFunction(() => window.__hazir === true, null, { timeout: 15000 });

  // 1) Her araç için kabin gözünden görüntü (ic-<tur>.png) + gece lambaları görüntüsü (gece-<tur>.png)
  for (const a of ARAC_TURLERI) {
    await sayfa.evaluate((t) => window.__icCek(t), a.tur);
    await bekle(160);
    await sayfa.screenshot({ path: path.join(CIKTI, `ic-${a.tur}.png`) });
    console.log(`  kaydedildi: ciktilar/garaj/ic-${a.tur}.png`);

    await sayfa.evaluate((t) => window.__geceCek(t), a.tur);
    await bekle(160);
    await sayfa.screenshot({ path: path.join(CIKTI, `gece-${a.tur}.png`) });
    console.log(`  kaydedildi: ciktilar/garaj/gece-${a.tur}.png`);
  }

  // 2) Garaj arayüzü (renk + plaka + agrida_garaj_v2 kayıt + mobil 844×390 doğrulama)
  await sayfa.evaluate(() => {
    document.getElementById('testCanvas')?.remove();
    window.__garaj.ac();
  });
  await bekle(350);
  kontrol(await sayfa.evaluate(() => window.__garaj.acikMi() === true), 'garaj ac() sonrası acikMi false');

  await sayfa.locator('.ag-g-kart[data-tur="hatchback"]').click();
  await bekle(180);
  await sayfa.locator('.ag-g-renk[data-hex="#b82924"]').click();
  await sayfa.locator('.ag-g-zar').click();
  await bekle(150);
  const plakaDeger = await sayfa.locator('.ag-g-plaka-in').inputValue();
  kontrol(plakaDeger.startsWith('04 '), `Plaka 04 ile başlamalı: ${plakaDeger}`);
  await sayfa.locator('.ag-g-sec').click();
  await bekle(200);

  const sonuc = await sayfa.evaluate(() => ({
    acikMi: window.__garaj.acikMi(),
    kayit: JSON.parse(localStorage.getItem('agrida_garaj_v2') || 'null'),
    secimler: window.__secimler,
  }));
  kontrol(sonuc.acikMi === false, 'Seçim sonrası garaj kapanmadı');
  kontrol(sonuc.kayit?.tur === 'hatchback' && sonuc.kayit?.renk === '#b82924' && sonuc.kayit?.plaka === plakaDeger, `localStorage agrida_garaj_v2 uyuşmadı: ${JSON.stringify(sonuc.kayit)}`);
  kontrol(sonuc.secimler.length === 1 && sonuc.secimler[0].tur === 'hatchback', 'sec(tur, renk) geri çağrısı çalışmadı');
  console.log('  localStorage agrida_garaj_v2 doğrulandı:', JSON.stringify(sonuc.kayit));

  await sayfa.setViewportSize({ width: 844, height: 390 });
  await sayfa.evaluate(() => window.__garaj.ac({ tur: 'minibus' }));
  await bekle(350);
  const mobilOlcu = await sayfa.evaluate(() => {
    const kart = document.querySelector('.ag-g-kart')?.getBoundingClientRect();
    const sec = document.querySelector('.ag-g-sec')?.getBoundingClientRect();
    const kapat = document.querySelector('.ag-g-kapat')?.getBoundingClientRect();
    const liste = document.querySelector('.ag-g-liste');
    return { kartH: Math.round(kart?.height ?? 0), secH: Math.round(sec?.height ?? 0), kapatH: Math.round(kapat?.height ?? 0), kaydirilabilir: liste ? liste.scrollHeight > liste.clientHeight : false };
  });
  kontrol(mobilOlcu.kartH >= 44 && mobilOlcu.secH >= 44 && mobilOlcu.kapatH >= 44 && mobilOlcu.kaydirilabilir, `Mobil ölçüler yetersiz: ${JSON.stringify(mobilOlcu)}`);
  console.log('  mobil garaj doğrulandı:', JSON.stringify(mobilOlcu));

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
console.log('TOPLAM: hata yok (7 araç içi + 7 gece lamba + garaj masaüstü & mobil doğrulandı)');
