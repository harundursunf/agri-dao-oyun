// Spor roadster (ornek/arac-gercekci.js) görüntü ve ölçüm betiği (bu bilgisayardaki Edge).
// Kullanım: node araclar/spor-dene.mjs [kip] [etiket]
//   kip: onizleme (stüdyo: arkadan üstten, yan, ön ve arka üç çeyrek, gece stoplar, kabin) · oyun (kasabada takip kamerası,
//        yan ve üç çeyrek, gece; garaj önizlemesi) · mobil (telefon benzetimi: sedan ile spor kasaba sürüşü FPS) · hepsi (varsayılan)
//   etiket: dosya adlarının önüne (ör. "once", "tur2")  → ciktilar/spor/<etiket>-<ad>.png
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = 8099;
const KIP = process.argv[2] ?? 'hepsi', ETIKET = process.argv[3] ?? '';
const CIK = path.join(KOK, 'ciktilar', 'spor'); fs.mkdirSync(CIK, { recursive: true });
const dosya = (ad) => path.join(CIK, `${ETIKET ? ETIKET + '-' : ''}${ad}.png`);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;

const STUDYO = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Spor stüdyo</title>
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
const kam = new THREE.PerspectiveCamera(46, 1280 / 720, 0.05, 900000);
// canlı üslubun gündüz göğü (stiller/canli.js: yükseklik 38°, azimut 228°, ortam 0,1)
const gok = new Sky(); gok.scale.setScalar(450000);
const u = gok.material.uniforms; u.turbidity.value = 2.4; u.rayleigh.value = 1.3; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
const yon = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 38), THREE.MathUtils.degToRad(180 - 228));
u.sunPosition.value.copy(yon);
const pm = new THREE.PMREMGenerator(r); const os = new THREE.Scene(); os.add(gok);
const gunduzOrtam = pm.fromScene(os).texture; sahne.environment = gunduzOrtam; sahne.environmentIntensity = 0.1; sahne.add(gok);
const gunes = new THREE.DirectionalLight('#fff0d8', 3.4); gunes.position.copy(yon).multiplyScalar(30); gunes.castShadow = true;
gunes.shadow.mapSize.set(2048, 2048); Object.assign(gunes.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 80 }); gunes.shadow.bias = -0.0004;
sahne.add(gunes, gunes.target);
const hemi = new THREE.HemisphereLight('#cfe0ff', '#5a5040', 0.0); sahne.add(hemi);
// asfalt + şerit + kaldırım ve beyaz duvar (kullanıcı görüntüsündeki sokak düzenine benzer)
const zem = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#55575b', roughness: 0.92 }));
zem.rotation.x = -Math.PI / 2; zem.receiveShadow = true; sahne.add(zem);
for (let i = -6; i < 6; i++) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 2.4), new THREE.MeshStandardMaterial({ color: '#e8e8e0', roughness: 0.8 })); c.rotation.x = -Math.PI / 2; c.position.set(-2.6, 0.003, i * 6); sahne.add(c); }
const kald = new THREE.Mesh(new THREE.BoxGeometry(4, 0.16, 60), new THREE.MeshStandardMaterial({ color: '#b9b4a8', roughness: 0.85 })); kald.position.set(6.5, 0.08, 0); kald.receiveShadow = true; sahne.add(kald);
const duvar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4, 60), new THREE.MeshStandardMaterial({ color: '#efede6', roughness: 0.8 })); duvar.position.set(8.6, 2, 0); duvar.castShadow = duvar.receiveShadow = true; sahne.add(duvar);
const m = aracModeliOlustur('spor', { mobil: new URLSearchParams(location.search).has('mobil') });
sahne.add(m.grup);
m.lambalar({ far: 0 });
window.__ciz = (x, y, z, bx, by, bz, fov = 46) => { kam.fov = fov; kam.updateProjectionMatrix(); kam.position.set(x, y, z); kam.lookAt(bx, by, bz); r.render(sahne, kam); r.render(sahne, kam); return r.info.render; };
window.__gece = (acik) => {
  sahne.environmentIntensity = acik ? 0.02 : 0.1; gunes.intensity = acik ? 0.06 : 3.4; gunes.color.set(acik ? '#9fb6e8' : '#fff0d8');
  r.toneMappingExposure = acik ? 1.6 : 1.0; gok.visible = !acik; sahne.background = acik ? new THREE.Color('#05070c') : null;
  m.lambalar(acik ? { far: 1, stop: true, ic: true } : { far: 0 });
};
window.__kabin = () => { m.icGorunum(true); m.grup.updateMatrixWorld(true); const g = m.kabinGoz(new THREE.Vector3()); m.ibreler.hiz(96); m.ibreler.devir(4200); return [g.x, g.y, g.z]; };
window.__hazir = true;
</script></body></html>`;

try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });

  // ---------------- 1) STÜDYO ÖNİZLEMESİ ----------------
  if (KIP === 'onizleme' || KIP === 'hepsi') {
    for (const mobil of [false, true]) {
      const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
      s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
      s.on('console', (m) => { if (m.type() === 'error') { hata++; console.log('console', m.text().slice(0, 200)); } });
      await s.route(`http://localhost:${PORT}/__spor.html*`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: STUDYO }));
      await s.goto(`http://localhost:${PORT}/__spor.html${mobil ? '?mobil' : ''}`);
      await s.waitForFunction(() => window.__hazir, null, { timeout: 60000 });
      await s.evaluate(() => window.__ciz(0, 2, -8, 0, 0.5, 0)); await bekle(400); // yedek ortam üretimi (garaj yolu değil: sahnede ortam var)
      const k = mobil ? 'mobil-' : '';
      const goruntuler = mobil ? [['arka-ust', [-1.7, 3.1, -6.6, 0.1, 0.62, 0.6]]] : [
        ['arka-ust', [-1.7, 3.1, -6.6, 0.1, 0.62, 0.6]],
        ['yan', [7.2, 0.95, 0.05, 0, 0.55, 0.05, 40]],
        ['on-34', [4.3, 1.45, 5.6, 0, 0.5, 0.25]],
        ['arka-34', [-4.6, 1.5, -5.4, 0, 0.55, -0.3]],
        ['ust', [0.01, 8.5, 0.3, 0, 0, 0.3, 42]],
        ['teker', [2.3, 0.55, 2.4, 0.85, 0.35, 1.3, 40]],
      ];
      for (const [ad, a] of goruntuler) {
        const info = await s.evaluate((q) => window.__ciz(...q), a);
        await s.screenshot({ path: dosya(`studyo-${k}${ad}`) });
        if (ad === 'arka-ust') console.log(`stüdyo ${mobil ? 'mobil' : 'masa'}: çizim ${info.calls}, üçgen ${info.triangles} (sahne dahil)`);
      }
      if (!mobil) {
        await s.evaluate(() => window.__gece(true));
        await s.evaluate(() => window.__ciz(-3.9, 1.3, -5.6, 0, 0.55, -0.5)); await s.screenshot({ path: dosya('studyo-gece-arka') });
        await s.evaluate(() => window.__ciz(3.9, 1.2, 5.8, 0, 0.5, 0.5)); await s.screenshot({ path: dosya('studyo-gece-on') });
        await s.evaluate(() => window.__gece(false));
        const g = await s.evaluate(() => window.__kabin());
        await s.evaluate((g) => window.__ciz(g[0], g[1], g[2], g[0], g[1] - 0.12, g[2] + 1, 70), g); await s.screenshot({ path: dosya('studyo-kabin') });
      }
      console.log(`  kaydedildi: ciktilar/spor/${ETIKET ? ETIKET + '-' : ''}studyo-${k}*.png`);
      await s.close();
    }
  }

  // ---------------- 2) OYUNDA (kasaba sokağı, takip kamerası, garaj) ----------------
  if (KIP === 'oyun' || KIP === 'hepsi') {
    const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
    const hatalar = [];
    s.on('pageerror', (e) => hatalar.push(`pageerror: ${e.message}`));
    s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) hatalar.push(`console: ${m.text().slice(0, 200)}`); });
    await s.goto(`http://localhost:${PORT}/?masaustu&koysuz&hava=acik&mevsim=yaz`);
    await s.waitForSelector('#menuBasla', { timeout: 180000 });
    await s.click('#menuBasla');
    await bekle(1500);
    const ok = await s.evaluate(() => window.__garaj.aracUygula('spor', '#b3141b', '04 SPR 04'));
    if (!ok) hatalar.push('aracUygula(spor) başarısız');
    await bekle(800);
    // biraz sür → takip kamerası arkaya otursun → dur
    await s.keyboard.down('KeyW'); await bekle(1600); await s.keyboard.up('KeyW');
    await s.keyboard.down('KeyS'); await bekle(1400); await s.keyboard.up('KeyS');
    await bekle(1800);
    await s.screenshot({ path: dosya('oyun-takip') });
    const a = await s.evaluate(() => ({ x: window.__surus.x, y: window.__surus.y, z: window.__surus.z, yon: window.__surus.yon, fps: window.__oyun?.fps }));
    console.log(`oyun: konum ${a.x.toFixed(1)}, ${a.z.toFixed(1)} · FPS ${a.fps}`);
    // serbest kamera: yan ve üç çeyrek (aracın yerel eksenleri: ileri f, sol l)
    const fk = async (ileri, sol, yuk, ad, fov = 46) => {
      await s.evaluate(([a, ileri, sol, yuk, fov]) => {
        const f = [Math.sin(a.yon), Math.cos(a.yon)], l = [Math.cos(a.yon), -Math.sin(a.yon)];
        const x = a.x + f[0] * ileri + l[0] * sol, z = a.z + f[1] * ileri + l[1] * sol;
        window.__fotoKam ? window.__fotoKam(x, a.y + yuk, z, a.x, a.y + 0.55, a.z, fov) : null;
        const dx = a.x - x, dz = a.z - z, dy = a.y + 0.55 - (a.y + yuk), L = Math.hypot(dx, dz);
        window.__oyun.fotoKamera(x, a.y + yuk, z, Math.atan2(dx, dz), Math.atan2(dy, L));
      }, [a, ileri, sol, yuk, fov]);
      await bekle(900);
      await s.screenshot({ path: dosya(ad) });
    };
    await fk(0.1, 6.8, 1.0, 'oyun-yan');
    await fk(5.2, 4.2, 1.45, 'oyun-on-34');
    await fk(-5.4, -4.4, 1.55, 'oyun-arka-34');
    // gece: saat 22, farlar ve stoplar yanık
    await s.evaluate(() => { const el = document.getElementById('fotoSaat'); if (el) { el.value = '22'; el.dispatchEvent(new Event('input', { bubbles: true })); } });
    await bekle(1200);
    await s.evaluate(() => { const m = window.__araba.model; m.lambalar({ far: 1, stop: true, ic: true }); m.lambalar = () => {}; });
    await fk(-5.6, -3.8, 1.35, 'oyun-gece-arka');
    await fk(5.6, 3.6, 1.3, 'oyun-gece-on');
    // garaj önizlemesi (spor seçili)
    await s.evaluate(() => { const el = document.getElementById('fotoSaat'); if (el) { el.value = '15'; el.dispatchEvent(new Event('input', { bubbles: true })); } });
    await s.keyboard.press('Escape').catch(() => {});
    await s.evaluate(() => window.__garaj.garaj.ac({ tur: 'spor' }));
    await bekle(2500);
    await s.screenshot({ path: dosya('garaj') });
    for (const h of hatalar) console.log('   ', h);
    hata += hatalar.length;
    console.log(`  kaydedildi: ciktilar/spor/${ETIKET ? ETIKET + '-' : ''}oyun-*.png, garaj.png · ${hatalar.length ? hatalar.length + ' hata' : 'hata yok'}`);
    await s.close();
  }

  // ---------------- 3) TELEFON BENZETİMİ: sedan ile spor kasaba sürüşü ----------------
  if (KIP === 'mobil' || KIP === 'hepsi') {
    const baglam = await tarayici.newContext({
      viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    });
    const s = await baglam.newPage();
    s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
    const cdp = await baglam.newCDPSession(s);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await s.addInitScript(() => {
      const k = (window.__kare = { n: 0, enUzun: 0, son: 0 });
      const dongu = (t) => { if (k.son) k.enUzun = Math.max(k.enUzun, t - k.son); k.son = t; k.n++; requestAnimationFrame(dongu); };
      requestAnimationFrame(dongu);
    });
    await s.goto(`http://localhost:${PORT}/?koysuz&hava=acik&mevsim=yaz`);
    await s.waitForSelector('#menuBasla', { timeout: 180000 });
    await s.click('#menuBasla');
    await bekle(5000);
    const bas = await s.evaluate(() => ({ x: window.__surus.x, z: window.__surus.z, yon: window.__surus.yon }));
    const olc = async (tur) => {
      await s.evaluate(([tur, b]) => { window.__garaj.aracUygula(tur); window.__oyun.testGit(b.x, b.z, 'arac', b.yon); }, [tur, bas]);
      await bekle(3500);
      await s.evaluate(() => { window.__kare.n = 0; window.__kare.enUzun = 0; window.__kare.t = performance.now(); });
      const gaz = s.locator('[data-dok="gaz"]');
      if (await gaz.count()) { await gaz.dispatchEvent('pointerdown'); await bekle(5000); await gaz.dispatchEvent('pointerup'); } else { await s.keyboard.down('KeyW'); await bekle(5000); await s.keyboard.up('KeyW'); }
      const r = await s.evaluate(() => ({ fps: (window.__kare.n * 1000) / (performance.now() - window.__kare.t), enUzun: window.__kare.enUzun, hiz: window.__oyun?.hiz, olcum: document.getElementById('olcum')?.textContent ?? '' }));
      console.log(`telefon ${tur.padEnd(6)} sürüş ${r.fps.toFixed(1).padStart(5)} FPS · en uzun kare ${Math.round(r.enUzun)} ms · hız ${Math.round(r.hiz ?? 0)} km/sa · ${r.olcum}`);
      await s.screenshot({ path: dosya(`telefon-${tur}`) });
      return r;
    };
    await olc('sedan');
    await olc('spor');
    await olc('sedan');
    await olc('spor');
    await baglam.close();
  }
  await tarayici.close();
} finally { sunucu.kill(); }
console.log(hata ? `TOPLAM ${hata} hata` : 'TOPLAM: hata yok');
process.exit(hata ? 1 : 0);
