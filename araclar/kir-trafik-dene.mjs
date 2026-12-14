// Kasaba dışı trafik (ornek/kir-trafik.js) + yeni tır ve şehirlerarası otobüs modelleri deneme & görüntü betiği.
// 1) Node doğrulaması (gerçek koyler.json + koyler.bin D100 Gürbulak ve Karabulak yolları):
//    - tir (tenteli & konteyner, TR & IR plaka) ve otobus: sade (ic:false) ≤ 3 çizim, 0 NaN, minY ≈ 0
//    - Gürbulak (D100 anayol) & Karabulak (köy yolu): araç sayısı (≤ 16 masa / ≤ 6 mobil), sağ şerit, hız,
//      400–2000 m doğum / > 2500 m silme, guncelle ≤ 0,5 ms/kare, oyuncu önündeyken durma + çarpışma, gece far/stop.
// 2) Edge + Playwright:
//    - ciktilar/kir-trafik/{d100-tir-otobus-gunduz,d100-gece,koy-yolu-trafik}.png
//    - Canlı oyunda __oyun.koyGit('Gürbulak','arac') ve __oyun.koyGit('Karabulak','arac') doğrulaması.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from '../ornek/lib/three.module.js';
import { aracModeliOlustur, rastgeleTirPlaka } from '../ornek/araclar-modeller.js';
import { kirTrafikKur } from '../ornek/kir-trafik.js';

const KOK = path.join(import.meta.dirname, '..');
const CIKTI = path.join(KOK, 'ciktilar', 'kir-trafik');
fs.mkdirSync(CIKTI, { recursive: true });

const hatalar = [];
const kontrol = (kosul, mesaj) => {
  if (!kosul) hatalar.push(mesaj);
};

function sayim(obj) {
  let cizim = 0, ucgen = 0, nan = 0;
  obj.traverseVisible((o) => {
    if (o.isMesh) {
      cizim++;
      const g = o.geometry, p = g.attributes.position;
      ucgen += g.index ? g.index.count / 3 : p.count / 3;
      for (let i = 0; i < p.array.length; i++) if (!Number.isFinite(p.array[i])) nan++;
    }
  });
  return { cizim, ucgen: Math.round(ucgen), nan };
}

// ---------------- 1) NODE DOĞRULAMASI ----------------
console.log('=== 1) Tır / Otobüs modelleri + gerçek Gürbulak (D100) & Karabulak kır trafiği denetimi ===');

for (const [ad, tur, opt] of [
  ['tir (tente/TR)', 'tir', { ic: false, mobil: true, yukTipi: 'tente', ulke: 'TR' }],
  ['tir (kont/IR)',  'tir', { ic: false, mobil: true, yukTipi: 'konteyner', ulke: 'IR' }],
  ['otobus (sade)',  'otobus', { ic: false, mobil: true }],
  ['traktor+romork', 'traktor', { ic: false, mobil: true, romork: true }],
]) {
  const m = aracModeliOlustur(tur, opt);
  const s = sayim(m.grup);
  const box = new THREE.Box3().setFromObject(m.grup);
  kontrol(s.cizim <= 3 && s.nan === 0, `${ad}: çizim=${s.cizim} (>3), nan=${s.nan}`);
  kontrol(Math.abs(box.min.y) < 0.05, `${ad}: minY=${box.min.y.toFixed(3)}`);
  console.log(`  ${ad.padEnd(16)} → ${s.cizim} çizim (≤3), ${s.ucgen} üçgen, 0 NaN, minY=${box.min.y.toFixed(3)}`);
}
kontrol(/^\d{2} [A-Z]{2} \d{3}$/.test(rastgeleTirPlaka('TR')), 'TR tır plaka biçimi geçersiz');
kontrol(/^IR \d{2} \d{3} [A-Z]\d{2}$/.test(rastgeleTirPlaka('IR')), 'IR tır plaka biçimi geçersiz');

// Gerçek koyler.json + koyler.bin yükle
const veri = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek', 'veri', 'koyler.json'), 'utf8'));
const binH = fs.readFileSync(path.join(KOK, 'ornek', 'veri', 'koyler.bin'));
const H16 = new Uint16Array(binH.buffer, binH.byteOffset, binH.byteLength / 2);
const K = veri.karo, KB = K.boy, KA = K.adim, KN = K.n, NN = KN * KN;
const karolar = new Map();
K.liste.forEach(([ti, tj], idx) => {
  const h = new Float32Array(NN);
  for (let i = 0; i < NN; i++) h[i] = 1000 + H16[idx * NN + i] / 10;
  karolar.set(`${ti},${tj}`, { x0: K.x0 + ti * KB, z0: K.z0 + tj * KB, h });
});

function yuzeyY(x, z) {
  const ti = Math.floor((x - K.x0) / KB), tj = Math.floor((z - K.z0) / KB);
  const t = karolar.get(`${ti},${tj}`);
  if (!t) return 1620;
  const fx = Math.max(0, Math.min(KN - 1.001, (x - t.x0) / KA));
  const fz = Math.max(0, Math.min(KN - 1.001, (z - t.z0) / KA));
  const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
  const a = t.h[j * KN + i], b = t.h[j * KN + i + 1], c = t.h[(j + 1) * KN + i], d = t.h[(j + 1) * KN + i + 1];
  return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
}

const yollar = veri.yollar.filter((y) => y.n?.length >= 2).map((y) => ({ n: y.n, tur: y.tur, yuzey: y.yuzey, ad: y.ad ?? null }));
const gurbulak = veri.koyler.find((k) => k.ad === 'Gürbulak');
const karabulak = veri.koyler.find((k) => k.ad === 'Karabulak');
kontrol(!!gurbulak && !!karabulak, 'Gürbulak veya Karabulak koyler.json içinde bulunamadı');

for (const mobil of [false, true]) {
  const maksBeklenen = mobil ? 6 : 16;
  let darbeSay = 0;
  let geceDeger = 0;
  const surus = { x: gurbulak.x, z: gurbulak.z, yon: 0, hiz: 12, yanalHiz: 0 };
  const sahteCtx = {
    mobil,
    yolAgi: { yollar, surum: 1, ilceVar: true },
    zemin: { yuzeyY, y: yuzeyY, zeminTuru: () => 'asfalt' },
    d: { surus },
    kip: { aktifAd: 'arac' },
    isler: { darbe: () => { darbeSay++; } },
  };
  const sahne = new THREE.Scene();
  const kt = kirTrafikKur(sahteCtx, { sahne, mobil, geceAl: () => geceDeger });
  const kam = new THREE.PerspectiveCamera(60, 1.77, 0.1, 3000);
  kam.position.set(gurbulak.x, yuzeyY(gurbulak.x, gurbulak.z) + 3, gurbulak.z);

  // Gürbulak (D100 anayol): 160 kare simüle et
  for (let i = 0; i < 160; i++) kt.guncelle(0.05, kam);
  const dG = kt.durum();
  kontrol(dG.aktif >= (mobil ? 4 : 10) && dG.aktif <= maksBeklenen, `Gürbulak (${mobil ? 'mobil' : 'masa'}) araç sayısı=${dG.aktif} (beklenen ≤ ${maksBeklenen})`);
  kontrol((dG.turler.tir ?? 0) >= 1, `Gürbulak D100'de en az 1 tır olmalı: ${JSON.stringify(dG.turler)}`);
  for (const a of kt.araclar) {
    const s = sayim(a.grup);
    if (a.grup.visible) kontrol(s.cizim <= 3, `kir-trafik ${a.tur}: çizim ${s.cizim} > 3`);
    kontrol(a.kenar.serit > 0.5, `${a.tur}: sağ şerit kayması > 0 olmalı (${a.kenar.serit})`);
  }

  // guncelle() ≤ 0,5 ms/kare performans ölçümü (200 kare ortalama)
  const t0 = performance.now();
  for (let i = 0; i < 200; i++) kt.guncelle(0.016, kam);
  const msKare = (performance.now() - t0) / 200;
  kontrol(msKare <= 0.5, `guncelle (${mobil ? 'mobil' : 'masa'}) ${msKare.toFixed(3)} ms/kare > 0.5 ms`);

  // Oyuncu önünde durma + çarpışma + gece far/stop testi
  const ornek = kt.araclar[0];
  if (ornek) {
    const onceHiz = ornek.hiz;
    // Oyuncuyu aracın 12 m önüne koy (kamera da yakında)
    kam.position.set(ornek.x, ornek.y + 4, ornek.z);
    surus.x = ornek.x + ornek.kenar.fx * 11;
    surus.z = ornek.z + ornek.kenar.fz * 11;
    surus.hiz = 0;
    geceDeger = 1;
    for (let i = 0; i < 25; i++) kt.guncelle(0.05, kam);
    kontrol(ornek.hiz < onceHiz * 0.65, `oyuncu öndeyken araç yavaşlamadı (${onceHiz.toFixed(1)} → ${ornek.hiz.toFixed(1)})`);
    kontrol(ornek._sonFar === 1, 'gece far lambası yanmadı');

    // Çarpışma testi (ağır tır itilmez, darbe tetiklenir)
    surus.x = ornek.x + ornek.kenar.fx * 1.0;
    surus.z = ornek.z + ornek.kenar.fz * 1.0;
    surus.hiz = 16;
    kt.guncelle(0.016, kam);
    kontrol(darbeSay >= 1, 'çarpışmada darbeCb tetiklenmedi');
  }

  // Karabulak (köy yolları): uzaklaşınca eski araçlar silinir ve köy çevresinde yenileri doğar
  geceDeger = 0;
  kam.position.set(karabulak.x, yuzeyY(karabulak.x, karabulak.z) + 3, karabulak.z);
  surus.x = karabulak.x; surus.z = karabulak.z; surus.hiz = 0;
  for (let i = 0; i < 160; i++) kt.guncelle(0.05, kam);
  const dK = kt.durum();
  kontrol(dK.aktif >= 1 && dK.aktif <= maksBeklenen, `Karabulak (${mobil ? 'mobil' : 'masa'}) araç sayısı=${dK.aktif}`);
  for (const a of kt.araclar) {
    kontrol(Math.hypot(a.x - karabulak.x, a.z - karabulak.z) <= 2550, '2,5 km dışı araç silinmedi');
  }

  kt.dispose();
  kontrol(sahne.children.length === 0, 'dispose() sahneyi temizlemedi');
  console.log(`  ${mobil ? 'mobil' : 'masa '}: Gürbulak ${dG.aktif}/${maksBeklenen} (${JSON.stringify(dG.turler)}) | Karabulak ${dK.aktif} | ${msKare.toFixed(3)} ms/kare | gece+çarpışma tamam`);
}

// ---------------- 2) EDGE + PLAYWRIGHT GÖRÜNTÜLER + CANLI OYUN ----------------
console.log('\n=== 2) Edge + Playwright D100 gündüz/gece + köy yolu görüntüleri + canlı oyun testi ===');
const PORT = 8096;
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

const TEST_HTML = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kır Trafiği Görsel Testi</title>
<style>html,body{margin:0;height:100%;background:#111;overflow:hidden}</style>
</head><body>
<script type="module">
  import * as THREE from '/lib/three.module.js';
  import { aracModeliOlustur, rastgeleTirPlaka } from '/araclar-modeller.js';

  let aktifR = null;
  function kurRenderer(gece = false) {
    aktifR?.dispose?.();
    document.getElementById('testCanvas')?.remove();
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.domElement.id = 'testCanvas';
    r.setSize(window.innerWidth, window.innerHeight);
    r.setPixelRatio(1);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = gece ? 1.25 : 1.08;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    document.body.appendChild(r.domElement);
    aktifR = r;
    return r;
  }

  function d100Sahnesi(gece = false) {
    const sc = new THREE.Scene();
    sc.background = new THREE.Color(gece ? '#0a1020' : '#96bee6');
    sc.fog = new THREE.Fog(gece ? '#0a1020' : '#c6dbf0', gece ? 24 : 55, gece ? 115 : 260);
    sc.add(new THREE.HemisphereLight(gece ? '#344c7a' : '#dcecff', gece ? '#12151e' : '#806d54', gece ? 0.55 : 0.95));
    const gun = new THREE.DirectionalLight(gece ? '#8eb0ec' : '#fff1d4', gece ? 0.65 : 1.75);
    gun.position.set(28, 42, 24);
    gun.castShadow = !gece;
    gun.shadow.mapSize.set(2048, 2048);
    gun.shadow.camera.left = -36; gun.shadow.camera.right = 36;
    gun.shadow.camera.top = 36; gun.shadow.camera.bottom = -36;
    sc.add(gun);

    // Doğu Anadolu bozkırı + D100 çift şeritli asfalt otoyol
    const ova = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 360).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: gece ? '#1d1c1a' : '#a18e70', roughness: 0.96 }),
    );
    ova.position.y = -0.05; ova.receiveShadow = true; sc.add(ova);

    const yol = new THREE.Mesh(
      new THREE.PlaneGeometry(11.6, 300).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: gece ? '#1f232b' : '#3d4149', roughness: gece ? 0.45 : 0.86 }),
    );
    yol.position.y = 0.01; yol.receiveShadow = true; sc.add(yol);

    for (const sx of [-5.2, 5.2]) {
      const k = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 280).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e6e4dc' }));
      k.position.set(sx, 0.025, 0); sc.add(k);
    }
    for (let z = -120; z <= 120; z += 9) {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 4.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f2ca44' }));
      o.position.set(0, 0.025, z); sc.add(o);
    }

    // D100 trafiği (sağ şerit: +Z gidenler x = -2.4, -Z gelenler x = +2.4)
    const araclar = [
      // +Z yönü (sağ şerit x = -2.4): Türk tenteli tır + arkasında şehirlerarası otobüs + sedan
      { tur: 'tir', opt: { ic: false, mobil: false, renk: '#eceae2', yukTipi: 'tente', dorseRenk: '#2a5582', ulke: 'TR', plaka: '04 TR 482' }, x: -2.5, z: -2.0, ry: 0, stop: false },
      { tur: 'otobus', opt: { ic: false, mobil: false, renk: '#f2f0e8', seritRenk: '#9e2a28' }, x: -2.5, z: -24.0, ry: 0, stop: false },
      { tur: 'sedan', opt: { ic: false, mobil: false, renk: '#b5382a' }, x: -2.4, z: 14.5, ry: 0, stop: true },
      // -Z yönü (karşı sağ şerit x = +2.4): İran konteyner tırı + panelvan
      { tur: 'tir', opt: { ic: false, mobil: false, renk: '#b83226', yukTipi: 'konteyner', dorseRenk: '#9c3628', ulke: 'IR', plaka: 'IR 24 583 B17' }, x: 2.5, z: 6.5, ry: Math.PI, stop: false },
      { tur: 'panelvan', opt: { ic: false, mobil: false, renk: '#e8e6de' }, x: 2.4, z: -15.5, ry: Math.PI, stop: false },
    ];
    for (const q of araclar) {
      const m = aracModeliOlustur(q.tur, q.opt);
      m.grup.position.set(q.x, 0, q.z);
      m.grup.rotation.y = q.ry;
      if (gece) {
        m.lambalar({ far: 1, stop: q.stop || true, geri: false, sinyal: 0, sinyalYanik: false, ic: false });
        // Gerçekçi yol aydınlatması için öndeki tırlara SpotLight hüzmesi
        if (q.tur === 'tir' || q.tur === 'otobus') {
          const sp = new THREE.SpotLight('#fff0c4', 42, 46, Math.PI / 4.2, 0.5, 1.35);
          sp.position.set(0, 0.9, 5.5);
          const hd = new THREE.Object3D(); hd.position.set(0, 0.1, 22);
          m.grup.add(sp, hd); sp.target = hd;
        }
      }
      sc.add(m.grup);
    }
    return sc;
  }

  window.__d100Gunduz = () => {
    const r = kurRenderer(false);
    const sc = d100Sahnesi(false);
    const cam = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.2, 400);
    cam.position.set(-10.5, 6.2, 24.5);
    cam.lookAt(0.0, 1.9, -4.0);
    r.render(sc, cam);
  };

  window.__d100Gece = () => {
    const r = kurRenderer(true);
    const sc = d100Sahnesi(true);
    const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.2, 300);
    cam.position.set(-9.4, 5.2, 23.0);
    cam.lookAt(0.2, 1.7, -3.5);
    r.render(sc, cam);
  };

  window.__koyYolu = () => {
    const r = kurRenderer(false);
    const sc = new THREE.Scene();
    sc.background = new THREE.Color('#9ec4e8');
    sc.fog = new THREE.Fog('#c8dcf0', 45, 220);
    sc.add(new THREE.HemisphereLight('#dcecff', '#7e6c54', 0.98));
    const gun = new THREE.DirectionalLight('#fff2d6', 1.7);
    gun.position.set(18, 28, 20); gun.castShadow = true; sc.add(gun);

    const zemin = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#9c8d6f', roughness: 0.96 }),
    );
    zemin.receiveShadow = true; sc.add(zemin);
    // Stabilize/toprak köy yolu
    const yol = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 200).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#7c6a52', roughness: 0.95 }),
    );
    yol.position.y = 0.02; yol.receiveShadow = true; sc.add(yol);

    const tr = aracModeliOlustur('traktor', { ic: false, mobil: false, renk: '#b82924', romork: true });
    tr.grup.position.set(-0.95, 0, 1.5); tr.grup.rotation.y = 0; sc.add(tr.grup);

    const km = aracModeliOlustur('kamyonet', { ic: false, mobil: false, renk: '#ebe7dc' });
    km.grup.position.set(-0.95, 0, -14.5); km.grup.rotation.y = 0; sc.add(km.grup);

    const mb = aracModeliOlustur('minibus', { ic: false, mobil: false, renk: '#f0eee6' });
    mb.grup.position.set(1.15, 0, 11.0); mb.grup.rotation.y = Math.PI; sc.add(mb.grup);

    const cam = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.2, 260);
    cam.position.set(-7.2, 4.4, 15.8);
    cam.lookAt(0.0, 1.2, -2.5);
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

  await sayfa.route(`http://localhost:${PORT}/__kir_test__`, (route) => {
    route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: TEST_HTML });
  });
  await sayfa.goto(`http://localhost:${PORT}/__kir_test__`, { waitUntil: 'networkidle' });
  await sayfa.waitForFunction(() => window.__hazir === true, null, { timeout: 15000 });

  await sayfa.evaluate(() => window.__d100Gunduz());
  await bekle(120);
  await sayfa.screenshot({ path: path.join(CIKTI, 'd100-tir-otobus-gunduz.png') });
  console.log('  d100-tir-otobus-gunduz.png tamam');

  await sayfa.evaluate(() => window.__d100Gece());
  await bekle(120);
  await sayfa.screenshot({ path: path.join(CIKTI, 'd100-gece.png') });
  console.log('  d100-gece.png tamam');

  await sayfa.evaluate(() => window.__koyYolu());
  await bekle(120);
  await sayfa.screenshot({ path: path.join(CIKTI, 'koy-yolu-trafik.png') });
  console.log('  koy-yolu-trafik.png tamam');

  // Canlı oyunda Gürbulak ve Karabulak ışınlanma doğrulaması
  await sayfa.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });
  await sayfa.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '') || document.querySelector('#acilisMenu'), null, { timeout: 120000 });
  const baslaBtn = sayfa.locator('button', { hasText: /Başla|Oyna|Devam/ }).first();
  if (await baslaBtn.count()) await baslaBtn.click({ force: true }).catch(() => sayfa.keyboard.press('Enter'));
  await bekle(800);
  const canli = await sayfa.evaluate(async () => {
    await window.__oyun.koyYukle();
    const g = window.__oyun.koyGit('Gürbulak', 'arac');
    const k = window.__oyun.koyGit('Karabulak', 'arac');
    return { g: !!g, k: !!k };
  });
  kontrol(canli.g && canli.k, `canlı oyun Gürbulak/Karabulak ışınlanma başarısız: ${JSON.stringify(canli)}`);
  console.log('  canlı oyun Gürbulak & Karabulak doğrulandı');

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
console.log('TOPLAM: hata yok (D100 Gürbulak tır/otobüs + Karabulak köy yolu + gece lambaları + performans tamam)');
