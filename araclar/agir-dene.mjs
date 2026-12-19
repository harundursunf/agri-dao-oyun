// Ağır araçlar (ornek/arac-tir.js, ornek/arac-otobus.js, ornek/arac-bicerdover.js) deneme, stüdyo görüntü ve A/B FPS betiği.
// Kullanım: node araclar/agir-dene.mjs [studyo|oyun|mobil|hepsi]
// Port aralığı: 8200–8209 (varsayılan 8202). Görüntüler: ciktilar/agir/*.png
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from '../ornek/lib/three.module.js';
import { aracModeliOlustur } from '../ornek/araclar-modeller.js';
import { tekerTemasKur } from '../ornek/teker-temas.js';

const KOK = path.join(import.meta.dirname, '..');
const PORT = Number(process.env.PORT || 8202);
const KIP = process.argv[2] ?? 'hepsi';
const CIK = path.join(KOK, 'ciktilar', 'agir');
fs.mkdirSync(CIK, { recursive: true });

const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
let hata = 0;
const kontrol = (kosul, mesaj) => {
  if (!kosul) { hata++; console.log('  HATA:', mesaj); }
};

// ---------------- 1) NODE BÜTÇE VE SÖZLEŞME DENETİMİ ----------------
console.log('=== 1) Node bütçe, sözleşme ve teker-temas denetimi ===');
function sayim(obj) {
  let cizim = 0, ucgen = 0, gpu = 0, nan = 0;
  obj.traverseVisible((o) => {
    if (o.isMesh) {
      cizim++;
      const g = o.geometry, p = g.attributes.position;
      const t = g.index ? g.index.count / 3 : p.count / 3;
      ucgen += t;
      gpu += t * (o.isInstancedMesh ? o.count : 1);
      for (let i = 0; i < p.array.length; i++) if (!Number.isFinite(p.array[i])) nan++;
    }
  });
  const box = new THREE.Box3().setFromObject(obj);
  return { cizim, ucgen: Math.round(ucgen), gpu: Math.round(gpu), nan, minY: box.min.y };
}

for (const tur of ['tir', 'otobus', 'bicerdover']) {
  for (const [ad, opt] of [
    ['sade-mobil', { ic: false, mobil: true }],
    ['sade-masa',  { ic: false, mobil: false }],
    ['tam-mobil',  { ic: true,  mobil: true }],
    ['tam-masa',   { ic: true,  mobil: false }],
  ]) {
    const m = aracModeliOlustur(tur, opt);
    const s = sayim(m.grup);
    m.icGorunum(true);
    const sIc = sayim(m.grup);
    m.icGorunum(false);
    const tt = tekerTemasKur(m);

    kontrol(s.nan === 0 && sIc.nan === 0, `${tur} ${ad}: NaN bulundu`);
    kontrol(Math.abs(s.minY) < 0.03, `${tur} ${ad}: minY=${s.minY.toFixed(4)}`);
    kontrol(tt.gecerli && tt.temasSayisi === 4, `${tur} ${ad}: tekerTemasKur geçersiz`);
    kontrol(Array.isArray(m.onlar) && m.onlar.length === 2, `${tur} ${ad}: onlar 2 olmalı`);
    kontrol(Array.isArray(m.tekerler) && m.tekerler.length >= 3, `${tur} ${ad}: tekerler eksik`);
    if (!opt.ic) {
      kontrol(s.cizim <= 3, `${tur} ${ad}: çizim ${s.cizim} > 3`);
      kontrol(opt.mobil ? s.ucgen <= 4300 : s.ucgen <= 8200, `${tur} ${ad}: üçgen ${s.ucgen} bütçe aşımı`);
    } else {
      kontrol(s.cizim <= 10 && sIc.cizim <= 10, `${tur} ${ad}: çizim ${s.cizim}/${sIc.cizim} > 10`);
      if (opt.mobil) kontrol(s.ucgen <= 10000 && s.gpu <= 11000, `${tur} ${ad}: mobil üçgen ${s.ucgen}/${s.gpu}`);
      else kontrol(s.gpu <= 45000, `${tur} ${ad}: masa GPU üçgen ${s.gpu} > 45000`);
    }
    if (tur === 'bicerdover') {
      kontrol(m.makara?.isObject3D && m.boru?.isObject3D, 'bicerdover: makara/boru eksik');
      m.boruAc(1); kontrol(m.boruAcikMi() === 1, 'bicerdover: boruAc(1) çalışmıyor');
      m.tankDoluluk(0.8);
    }
    console.log(
      `  ${tur.padEnd(11)} ${ad.padEnd(11)} çizim=${String(s.cizim).padStart(2)}/${String(sIc.cizim).padEnd(2)} ` +
      `üçgen=${String(s.ucgen).padStart(5)} (GPU ${String(s.gpu).padStart(5)}) minY=${s.minY.toFixed(3)}`,
    );
  }
}

const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });

const STUDYO_HTML = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Ağır Araçlar Stüdyo</title>
<style>html,body{margin:0;background:#111;overflow:hidden}</style>
<script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script></head><body>
<script type="module">
import * as THREE from 'three';
import { Sky } from '/lib/jsm/objects/Sky.js';
import { aracModeliOlustur } from '/araclar-modeller.js';
const r = new THREE.WebGLRenderer({ antialias: true });
r.setPixelRatio(1); r.setSize(1280, 720); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
document.body.appendChild(r.domElement);
const sahne = new THREE.Scene();
const kam = new THREE.PerspectiveCamera(44, 1280 / 720, 0.05, 900000);
const gok = new Sky(); gok.scale.setScalar(450000);
const u = gok.material.uniforms; u.turbidity.value = 2.4; u.rayleigh.value = 1.3; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
const yon = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 38), THREE.MathUtils.degToRad(180 - 228));
u.sunPosition.value.copy(yon);
const pm = new THREE.PMREMGenerator(r); const os = new THREE.Scene(); os.add(gok);
sahne.environment = pm.fromScene(os).texture; sahne.environmentIntensity = 0.1; sahne.add(gok);
const gunes = new THREE.DirectionalLight('#fff0d8', 3.4); gunes.position.copy(yon).multiplyScalar(45); gunes.castShadow = true;
gunes.shadow.mapSize.set(2048, 2048); Object.assign(gunes.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 120 }); gunes.shadow.bias = -0.0004;
sahne.add(gunes, gunes.target);
const zem = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ color: '#55575b', roughness: 0.92 }));
zem.rotation.x = -Math.PI / 2; zem.receiveShadow = true; sahne.add(zem);
for (let i = -8; i < 8; i++) {
  const c = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 2.8), new THREE.MeshStandardMaterial({ color: '#e8e8e0', roughness: 0.8 }));
  c.rotation.x = -Math.PI / 2; c.position.set(-3.4, 0.004, i * 7); sahne.add(c);
}
const kald = new THREE.Mesh(new THREE.BoxGeometry(5, 0.18, 90), new THREE.MeshStandardMaterial({ color: '#b9b4a8', roughness: 0.85 }));
kald.position.set(8.5, 0.09, 0); kald.receiveShadow = true; sahne.add(kald);

let aktif = null;
window.__yukle = (tur, sec = {}) => {
  if (aktif) sahne.remove(aktif.grup);
  aktif = aracModeliOlustur(tur, sec);
  sahne.add(aktif.grup);
  aktif.lambalar({ far: 0 });
  return true;
};
window.__ciz = (x, y, z, bx, by, bz, fov = 44) => {
  kam.fov = fov; kam.updateProjectionMatrix();
  kam.position.set(x, y, z); kam.lookAt(bx, by, bz);
  r.render(sahne, kam); r.render(sahne, kam);
  return r.info.render;
};
window.__gece = (acik) => {
  sahne.environmentIntensity = acik ? 0.02 : 0.1;
  gunes.intensity = acik ? 0.08 : 3.4;
  gunes.color.set(acik ? '#9fb6e8' : '#fff0d8');
  r.toneMappingExposure = acik ? 1.55 : 1.0;
  gok.visible = !acik;
  sahne.background = acik ? new THREE.Color('#05070c') : null;
  aktif?.lambalar(acik ? { far: 2, stop: true, geri: true, sinyal: 1, sinyalYanik: true, ic: true } : { far: 0 });
};
window.__kabin = () => {
  aktif.icGorunum(true);
  aktif.grup.updateMatrixWorld(true);
  const g = aktif.kabinGoz(new THREE.Vector3());
  aktif.ibreler.hiz(65); aktif.ibreler.devir(1900);
  aktif.direksiyon.rotation.z = 0.25;
  return [g.x, g.y, g.z];
};
window.__bicerHazirla = (boruT, tahilT) => {
  aktif?.boruAc?.(boruT);
  aktif?.tankDoluluk?.(tahilT);
  if (aktif?.makara) aktif.makara.rotation.x = 0.55;
};
window.__hazir = true;
</script></body></html>`;

try {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {}
    await bekle(150);
  }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });

  // ---------------- 2) STÜDYO GÖRÜNTÜLERİ ----------------
  if (KIP === 'studyo' || KIP === 'hepsi') {
    console.log('\n=== 2) Stüdyo görüntüleri (ciktilar/agir/) ===');
    const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
    s.on('pageerror', (e) => { hata++; console.log('  pageerror:', e.message); });
    s.on('console', (m) => { if (m.type() === 'error') { hata++; console.log('  console:', m.text().slice(0, 200)); } });
    await s.route(`http://localhost:${PORT}/__agir.html*`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: STUDYO_HTML }));
    await s.goto(`http://localhost:${PORT}/__agir.html`);
    await s.waitForFunction(() => window.__hazir, null, { timeout: 60000 });

    // A) TIR (tenteli + konteyner)
    await s.evaluate(() => window.__yukle('tir', { renk: '#e6e4dc', dorseRenk: '#264d78', yukTipi: 'tente', plaka: '04 TR 404' }));
    await s.evaluate(() => window.__ciz(9.8, 3.3, 12.2, 0, 1.9, 0.2, 42));
    await s.screenshot({ path: path.join(CIK, 'tir-on-34.png') });
    await s.evaluate(() => window.__ciz(-9.6, 3.2, -13.2, 0, 1.9, -1.2, 42));
    await s.screenshot({ path: path.join(CIK, 'tir-arka-34.png') });
    await s.evaluate(() => window.__ciz(16.8, 2.4, -0.8, 0, 1.85, -0.8, 40));
    await s.screenshot({ path: path.join(CIK, 'tir-yan.png') });
    await s.evaluate(() => { window.__gece(true); window.__ciz(8.8, 2.8, 11.4, 0, 1.8, 0.6, 44); });
    await s.screenshot({ path: path.join(CIK, 'tir-gece-on.png') });
    await s.evaluate(() => window.__ciz(-8.6, 2.6, -12.6, 0, 1.8, -1.4, 44));
    await s.screenshot({ path: path.join(CIK, 'tir-gece-arka.png') });
    await s.evaluate(() => window.__gece(false));
    const gTir = await s.evaluate(() => window.__kabin());
    await s.evaluate((g) => window.__ciz(g[0], g[1], g[2], g[0], g[1] - 0.14, g[2] + 1, 70), gTir);
    await s.screenshot({ path: path.join(CIK, 'tir-kabin.png') });
    // Konteyner + IR plaka (trafik ic:false sürümü de görsel doğrulanır!)
    await s.evaluate(() => window.__yukle('tir', { ic: false, mobil: false, renk: '#b83226', dorseRenk: '#2a5a7a', yukTipi: 'konteyner', ulke: 'IR' }));
    await s.evaluate(() => window.__ciz(9.8, 3.3, 12.2, 0, 1.9, 0.2, 42));
    await s.screenshot({ path: path.join(CIK, 'tir-konteyner-trafik.png') });
    console.log('  tir stüdyo görüntüleri kaydedildi (7 PNG)');

    // B) OTOBÜS
    await s.evaluate(() => window.__yukle('otobus', { renk: '#f2f0e8', seritRenk: '#1e4b82', plaka: '04 AB 404' }));
    await s.evaluate(() => window.__ciz(9.2, 3.0, 11.2, 0, 1.8, 0.3, 42));
    await s.screenshot({ path: path.join(CIK, 'otobus-on-34.png') });
    await s.evaluate(() => window.__ciz(-9.0, 2.9, -11.4, 0, 1.8, -0.4, 42));
    await s.screenshot({ path: path.join(CIK, 'otobus-arka-34.png') });
    await s.evaluate(() => window.__ciz(15.2, 2.3, 0.0, 0, 1.85, 0.0, 40));
    await s.screenshot({ path: path.join(CIK, 'otobus-yan.png') });
    await s.evaluate(() => { window.__gece(true); window.__ciz(8.4, 2.5, 10.6, 0, 1.8, 0.5, 44); });
    await s.screenshot({ path: path.join(CIK, 'otobus-gece-on.png') });
    await s.evaluate(() => window.__ciz(-8.4, 2.5, -10.8, 0, 1.8, -0.6, 44));
    await s.screenshot({ path: path.join(CIK, 'otobus-gece-arka.png') });
    await s.evaluate(() => window.__gece(false));
    const gBus = await s.evaluate(() => window.__kabin());
    await s.evaluate((g) => window.__ciz(g[0], g[1], g[2], g[0], g[1] - 0.14, g[2] + 1, 70), gBus);
    await s.screenshot({ path: path.join(CIK, 'otobus-kabin.png') });
    console.log('  otobus stüdyo görüntüleri kaydedildi (6 PNG)');

    // C) BİÇERDÖVER
    await s.evaluate(() => window.__yukle('bicerdover', { renk: '#2d7a36', plaka: '04 B 204' }));
    await s.evaluate(() => { window.__bicerHazirla(0, 0.85); window.__ciz(6.8, 2.8, 7.6, 0, 1.65, 0.8, 44); });
    await s.screenshot({ path: path.join(CIK, 'bicer-on-34.png') });
    await s.evaluate(() => { window.__bicerHazirla(1, 0.90); window.__ciz(7.2, 3.2, -6.8, 0.6, 1.9, 0.0, 44); });
    await s.screenshot({ path: path.join(CIK, 'bicer-arka-34.png') });
    await s.evaluate(() => { window.__bicerHazirla(0, 0.70); window.__ciz(10.6, 2.2, 0.6, 0, 1.75, 0.6, 40); });
    await s.screenshot({ path: path.join(CIK, 'bicer-yan.png') });
    await s.evaluate(() => { window.__gece(true); window.__ciz(6.6, 2.6, 7.2, 0, 1.65, 0.8, 44); });
    await s.screenshot({ path: path.join(CIK, 'bicer-gece-on.png') });
    await s.evaluate(() => window.__ciz(-6.2, 2.5, -6.6, 0, 1.65, -0.2, 44));
    await s.screenshot({ path: path.join(CIK, 'bicer-gece-arka.png') });
    await s.evaluate(() => window.__gece(false));
    const gBic = await s.evaluate(() => window.__kabin());
    await s.evaluate((g) => window.__ciz(g[0], g[1], g[2], g[0], g[1] - 0.24, g[2] + 1, 72), gBic);
    await s.screenshot({ path: path.join(CIK, 'bicer-kabin.png') });
    console.log('  bicerdover stüdyo görüntüleri kaydedildi (6 PNG)');
    await s.close();
  }

  // ---------------- 3) OYUN İÇİ (GÜRBULAK D100 + KARABULAK BİÇERDÖVER HASAT) ----------------
  if (KIP === 'oyun' || KIP === 'hepsi') {
    console.log('\n=== 3) Oyun içi doğrulama (Gürbulak D100 & Karabulak biçerdöver) ===');
    const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
    const hatalar = [];
    s.on('pageerror', (e) => hatalar.push(`pageerror: ${e.message}`));
    s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) hatalar.push(`console: ${m.text().slice(0, 200)}`); });
    await s.goto(`http://localhost:${PORT}/?masaustu&hepsiacik&hava=acik&mevsim=yaz`);
    await s.waitForSelector('#menuBasla', { timeout: 180000 });
    await s.click('#menuBasla');
    await bekle(2000);

    // Gürbulak D100: kır trafiği tır ve otobüs
    await s.evaluate(() => window.__oyun.koyGit('Gürbulak', 'arac'));
    await bekle(3500);
    await s.keyboard.down('KeyW'); await bekle(2500); await s.keyboard.up('KeyW');
    await bekle(1200);
    const gBilgi = await s.evaluate(() => ({
      fps: window.__oyun?.fps,
      kirSay: window.__kirTrafik?.sayi?.() ?? null,
      kirTurler: window.__kirTrafik?.durum?.()?.turler ?? null,
    }));
    await s.screenshot({ path: path.join(CIK, 'oyun-gurbulak-d100.png') });
    console.log(`  Gürbulak D100: FPS ${gBilgi.fps} · kirTrafik=${gBilgi.kirSay} ${JSON.stringify(gBilgi.kirTurler)}`);

    // Karabulak: biçerdöverle tarlada sürüş ve hasat
    await s.evaluate(() => {
      window.__oyun.koyGit('Karabulak', 'arac');
      window.__garaj.aracUygula('bicerdover');
    });
    await bekle(3200);
    await s.evaluate(() => {
      const m = window.__araba?.model;
      m?.tankDoluluk?.(0.75);
      m?.boruAc?.(0);
    });
    await s.keyboard.down('KeyW'); await bekle(2200); await s.keyboard.up('KeyW');
    await bekle(800);
    await s.screenshot({ path: path.join(CIK, 'oyun-karabulak-bicer.png') });
    const bBilgi = await s.evaluate(() => ({
      fps: window.__oyun?.fps,
      tur: window.__araba?.tur,
      hiz: window.__oyun?.hiz,
    }));
    console.log(`  Karabulak biçerdöver: tur=${bBilgi.tur} · hız=${Math.round(bBilgi.hiz ?? 0)} km/sa · FPS ${bBilgi.fps}`);
    for (const h of hatalar) console.log('  HATA:', h);
    hata += hatalar.length;
    await s.close();
  }

  // ---------------- 4) TELEFON BENZETİMİ A/B FPS (DÖNÜŞÜMLÜ: SEDAN ↔ BİÇERDÖVER) ----------------
  if (KIP === 'mobil' || KIP === 'hepsi') {
    console.log('\n=== 4) Telefon benzetimi A/B FPS (4× yavaş işlemci, 844×390 @3×) ===');
    const baglam = await tarayici.newContext({
      viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    });
    const s = await baglam.newPage();
    s.on('pageerror', (e) => { hata++; console.log('  pageerror:', e.message); });
    const cdp = await baglam.newCDPSession(s);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await s.addInitScript(() => {
      const k = (window.__kare = { n: 0, enUzun: 0, son: 0 });
      const d = (t) => { if (k.son) k.enUzun = Math.max(k.enUzun, t - k.son); k.son = t; k.n++; requestAnimationFrame(d); };
      requestAnimationFrame(d);
    });
    await s.goto(`http://localhost:${PORT}/?koysuz&hepsiacik&hava=acik&mevsim=yaz`);
    await s.waitForSelector('#menuBasla', { timeout: 180000 });
    await s.click('#menuBasla');
    await bekle(4500);
    const bas = await s.evaluate(() => ({ x: window.__surus.x, z: window.__surus.z, yon: window.__surus.yon }));
    const olc = async (tur) => {
      await s.evaluate(([tur, b]) => { window.__garaj.aracUygula(tur); window.__oyun.testGit(b.x, b.z, 'arac', b.yon); }, [tur, bas]);
      await bekle(3000);
      await s.evaluate(() => { window.__kare.n = 0; window.__kare.enUzun = 0; window.__kare.t = performance.now(); });
      const gaz = s.locator('[data-dok="gaz"]');
      if (await gaz.count()) { await gaz.dispatchEvent('pointerdown'); await bekle(4500); await gaz.dispatchEvent('pointerup'); }
      else { await s.keyboard.down('KeyW'); await bekle(4500); await s.keyboard.up('KeyW'); }
      const r = await s.evaluate(() => ({
        fps: (window.__kare.n * 1000) / (performance.now() - window.__kare.t),
        enUzun: window.__kare.enUzun,
        hiz: window.__oyun?.hiz,
        olcum: document.getElementById('olcum')?.textContent ?? '',
      }));
      console.log(`  telefon ${tur.padEnd(11)} ${r.fps.toFixed(1).padStart(5)} FPS · enUzun ${Math.round(r.enUzun)} ms · hız ${Math.round(r.hiz ?? 0)} km/sa · ${r.olcum}`);
      return r;
    };
    const r1 = await olc('sedan');
    const r2 = await olc('bicerdover');
    const r3 = await olc('sedan');
    const r4 = await olc('bicerdover');
    await s.screenshot({ path: path.join(CIK, 'telefon-bicerdover.png') });
    console.log(`  A/B ortalama: sedan ${((r1.fps + r3.fps) / 2).toFixed(1)} FPS vs bicerdover ${((r2.fps + r4.fps) / 2).toFixed(1)} FPS`);
    await baglam.close();
  }
  await tarayici.close();
} finally {
  sunucu.kill();
}

console.log(hata ? `TOPLAM ${hata} hata` : 'TOPLAM: hata yok');
process.exit(hata ? 1 : 0);

