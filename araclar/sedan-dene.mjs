// Eski tip sedan ve taksi (ornek/arac-sedan.js) görüntü ve ölçüm betiği (bu bilgisayardaki Edge).
// Kullanım: node araclar/sedan-dene.mjs [kip] [etiket]
//   kip: onizleme (stüdyo: üç çeyrek, yan, arka, gece, kabin, direksiyon kolları; sayılar) · oyun (kasabada takip, yan, üç
//        çeyrek, gece, kabin; garaj; trafikte sade sürüm) · mobil (telefon benzetimi: eski ve yeni sedan sürüş FPS, dönüşümlü)
//        · hepsi (varsayılan)
//   etiket: dosya adlarının önüne → ciktilar/sedan/<etiket>-<ad>.png
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT_SEDAN ?? 8140);
const KIP = process.argv[2] ?? 'hepsi', ETIKET = process.argv[3] ?? '';
const CIK = path.join(KOK, 'ciktilar', 'sedan'); fs.mkdirSync(CIK, { recursive: true });
const dosya = (ad) => path.join(CIK, `${ETIKET ? ETIKET + '-' : ''}${ad}.png`);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;

const STUDYO = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Sedan stüdyo</title>
<style>html,body{margin:0;background:#111;overflow:hidden}</style>
<script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script></head><body>
<script type="module">
import * as THREE from 'three';
import { Sky } from '/lib/jsm/objects/Sky.js';
import { aracModeliOlustur } from '/araclar-modeller.js';
const q = new URLSearchParams(location.search);
const r = new THREE.WebGLRenderer({ antialias: true });
r.setPixelRatio(1); r.setSize(1280, 720); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
document.body.appendChild(r.domElement);
const sahne = new THREE.Scene();
const kam = new THREE.PerspectiveCamera(46, 1280 / 720, 0.05, 900000);
const gok = new Sky(); gok.scale.setScalar(450000);
const u = gok.material.uniforms; u.turbidity.value = 2.4; u.rayleigh.value = 1.3; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
const yon = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 38), THREE.MathUtils.degToRad(180 - 228));
u.sunPosition.value.copy(yon);
const pm = new THREE.PMREMGenerator(r); const os = new THREE.Scene(); os.add(gok);
sahne.environment = pm.fromScene(os).texture; sahne.environmentIntensity = 0.1; sahne.add(gok);
const gunes = new THREE.DirectionalLight('#fff0d8', 3.4); gunes.position.copy(yon).multiplyScalar(30); gunes.castShadow = true;
gunes.shadow.mapSize.set(2048, 2048); Object.assign(gunes.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 80 }); gunes.shadow.bias = -0.0004;
sahne.add(gunes, gunes.target);
const zem = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#55575b', roughness: 0.92 }));
zem.rotation.x = -Math.PI / 2; zem.receiveShadow = true; sahne.add(zem);
for (let i = -6; i < 6; i++) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 2.4), new THREE.MeshStandardMaterial({ color: '#e8e8e0', roughness: 0.8 })); c.rotation.x = -Math.PI / 2; c.position.set(-2.6, 0.003, i * 6); sahne.add(c); }
const kald = new THREE.Mesh(new THREE.BoxGeometry(4, 0.16, 60), new THREE.MeshStandardMaterial({ color: '#b9b4a8', roughness: 0.85 })); kald.position.set(6.5, 0.08, 0); kald.receiveShadow = true; sahne.add(kald);
const duvar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4, 60), new THREE.MeshStandardMaterial({ color: '#efede6', roughness: 0.8 })); duvar.position.set(8.6, 2, 0); duvar.castShadow = duvar.receiveShadow = true; sahne.add(duvar);
const tur = q.get('tur') ?? 'sedan';
const m = aracModeliOlustur(tur, { mobil: q.has('mobil'), ...(q.has('sade') ? { ic: false } : {}) });
sahne.add(m.grup); window.__m = m;
m.lambalar({ far: 0 });
window.__say = () => {
  let ucgen = 0, cizim = 0;
  m.grup.updateMatrixWorld(true);
  m.grup.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    let p = o; let gor = true; while (p) { if (!p.visible) gor = false; p = p.parent; }
    if (!gor) return;
    const g = o.geometry; const n = g.index ? g.index.count : g.attributes.position?.count ?? 0;
    if (!n) return;
    ucgen += (n / 3) * (o.isInstancedMesh ? o.count : 1); cizim++;
  });
  return { ucgen: Math.round(ucgen), cizim };
};
window.__ciz = (x, y, z, bx, by, bz, fov = 46) => { kam.fov = fov; kam.updateProjectionMatrix(); kam.position.set(x, y, z); kam.lookAt(bx, by, bz); r.render(sahne, kam); r.render(sahne, kam); return r.info.render; };
window.__gece = (acik) => {
  sahne.environmentIntensity = acik ? 0.02 : 0.1; gunes.intensity = acik ? 0.06 : 3.4; gunes.color.set(acik ? '#9fb6e8' : '#fff0d8');
  r.toneMappingExposure = acik ? 1.6 : 1.0; gok.visible = !acik; sahne.background = acik ? new THREE.Color('#05070c') : null;
  m.lambalar(acik ? { far: 1, stop: true, ic: true, taksi: true } : { far: 0 });
};
window.__kabin = (dir = 0) => { m.icGorunum(true); if (m.direksiyon) m.direksiyon.rotation.z = dir; m.ibreler.hiz(64); m.ibreler.devir(3200); m.grup.updateMatrixWorld(true); const g = m.kabinGoz(new THREE.Vector3()); return [g.x, g.y, g.z]; };
window.__disari = () => { m.icGorunum(false); if (m.direksiyon) m.direksiyon.rotation.z = 0; m.ibreler.hiz(0); };
window.__hazir = true;
</script></body></html>`;

try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });

  // ---------------- 1) STÜDYO ----------------
  if (KIP === 'onizleme' || KIP === 'hepsi') {
    for (const [tur, mobil, sade] of [['sedan', false, false], ['taksi', false, false], ['sedan', true, false], ['taksi', true, false], ['sedan', false, true], ['sedan', true, true], ['taksi', true, true]]) {
      const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
      s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
      s.on('console', (m) => { if (m.type() === 'error') { hata++; console.log('console', m.text().slice(0, 200)); } });
      await s.route(`http://localhost:${PORT}/__sedan.html*`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: STUDYO }));
      await s.goto(`http://localhost:${PORT}/__sedan.html?tur=${tur}${mobil ? '&mobil' : ''}${sade ? '&sade' : ''}`);
      await s.waitForFunction(() => window.__hazir, null, { timeout: 60000 });
      const say = await s.evaluate(() => window.__say());
      console.log(`${tur.padEnd(5)} ${mobil ? 'telefon ' : 'masaüstü'} ${sade ? 'sade' : 'tam '}: ${say.cizim} çizim (dışarıdan), ${say.ucgen} üçgen`, JSON.stringify(await s.evaluate(() => window.__m.grup.userData.olcum ?? null)));
      if (process.env.SADECE_SAY) { await s.close(); continue; }
      await s.evaluate(() => window.__ciz(0, 2, -8, 0, 0.5, 0)); await bekle(400);
      const k = `${tur}-${mobil ? 'mobil-' : ''}${sade ? 'sade-' : ''}`;
      const goruntuler = (mobil || sade) ? [['on-34', [4.3, 1.45, 5.6, 0, 0.55, 0.25]], ['arka-34', [-4.6, 1.5, -5.4, 0, 0.6, -0.3]]] : [
        ['on-34', [4.3, 1.45, 5.6, 0, 0.55, 0.25]],
        ['arka-34', [-4.6, 1.5, -5.4, 0, 0.6, -0.3]],
        ['yan', [7.4, 0.95, 0.0, 0, 0.62, 0.0, 40]],
        ['on', [0.0, 0.85, 7.2, 0, 0.62, 0, 36]],
        ['arka', [0.0, 0.95, -7.2, 0, 0.65, 0, 36]],
        ['ust', [0.01, 8.5, 0.3, 0, 0, 0.3, 42]],
        ['teker', [2.1, 0.5, 2.3, 0.75, 0.32, 1.3, 40]],
        ['on-yakin', [1.6, 0.95, 3.3, 0.35, 0.62, 2.1, 40]],
        ['arka-yakin', [-1.5, 1.05, -3.4, -0.3, 0.72, -2.1, 40]],
      ];
      for (const [ad, a] of goruntuler) {
        await s.evaluate((q) => window.__ciz(...q), a);
        await s.screenshot({ path: dosya(`studyo-${k}${ad}`) });
      }
      if (!mobil && !sade) {
        await s.evaluate(() => window.__gece(true));
        await s.evaluate(() => window.__ciz(-3.9, 1.3, -5.6, 0, 0.6, -0.5)); await s.screenshot({ path: dosya(`studyo-${k}gece-arka`) });
        await s.evaluate(() => window.__ciz(3.9, 1.2, 5.8, 0, 0.55, 0.5)); await s.screenshot({ path: dosya(`studyo-${k}gece-on`) });
        await s.evaluate(() => window.__gece(false));
        for (const [ad, dir] of [['kabin', 0], ['kabin-sol', 2.2], ['kabin-sag', -2.2]]) {
          const g = await s.evaluate((d) => window.__kabin(d), dir);
          await s.evaluate((g) => window.__ciz(g[0], g[1], g[2], g[0] - 0.02, g[1] - 0.16, g[2] + 1, 70), g); await s.screenshot({ path: dosya(`studyo-${k}${ad}`) });
        }
        const say2 = await s.evaluate(() => window.__say());
        console.log(`      kabinde: ${say2.cizim} çizim, ${say2.ucgen} üçgen`);
        await s.evaluate(() => window.__disari());
        // içeriyi yan camdan
        await s.evaluate(() => window.__ciz(2.3, 1.25, -0.2, 0, 0.9, -0.3, 50)); await s.screenshot({ path: dosya(`studyo-${k}ic-yandan`) });
      }
      await s.close();
    }
    console.log(`  kaydedildi: ciktilar/sedan/${ETIKET ? ETIKET + '-' : ''}studyo-*.png`);
  }

  // ---------------- 2) OYUNDA ----------------
  if (KIP === 'oyun' || KIP === 'hepsi') {
    for (const tur of ['sedan', 'taksi']) {
      const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
      const hatalar = [];
      s.on('pageerror', (e) => hatalar.push(`pageerror: ${e.message}`));
      s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) hatalar.push(`console: ${m.text().slice(0, 200)}`); });
      await s.goto(`http://localhost:${PORT}/?masaustu&koysuz&hava=acik&mevsim=yaz&hepsiacik&saat=13`);
      await s.waitForSelector('#menuBasla', { timeout: 180000 });
      await s.click('#menuBasla');
      await bekle(1500);
      const ok = await s.evaluate((t) => window.__garaj.aracUygula(t), tur);
      if (!ok) hatalar.push(`aracUygula(${tur}) başarısız`);
      await bekle(800);
      await s.keyboard.down('KeyW'); await bekle(1600); await s.keyboard.up('KeyW');
      await s.keyboard.down('KeyS'); await bekle(1400); await s.keyboard.up('KeyS');
      await bekle(1800);
      await s.screenshot({ path: dosya(`oyun-${tur}-takip`) });
      for (let i = 0; i < 3; i++) { await s.keyboard.press('KeyC'); await bekle(200); }
      await bekle(1500);
      await s.screenshot({ path: dosya(`oyun-${tur}-kabin`) });
      await s.keyboard.press('KeyC'); await bekle(800);
      const a = await s.evaluate(() => ({ x: window.__surus.x, y: window.__surus.y, z: window.__surus.z, yon: window.__surus.yon, fps: window.__oyun?.fps }));
      const fk = async (ileri, sol, yuk, ad) => {
        await s.evaluate(([a, ileri, sol, yuk]) => {
          const f = [Math.sin(a.yon), Math.cos(a.yon)], l = [Math.cos(a.yon), -Math.sin(a.yon)];
          const x = a.x + f[0] * ileri + l[0] * sol, z = a.z + f[1] * ileri + l[1] * sol;
          const dx = a.x - x, dz = a.z - z, dy = a.y + 0.6 - (a.y + yuk), L = Math.hypot(dx, dz);
          window.__oyun.fotoKamera(x, a.y + yuk, z, Math.atan2(dx, dz), Math.atan2(dy, L));
        }, [a, ileri, sol, yuk]);
        await bekle(900);
        await s.screenshot({ path: dosya(ad) });
      };
      await fk(0.1, 6.6, 1.0, `oyun-${tur}-yan`);
      await fk(5.2, 4.2, 1.45, `oyun-${tur}-on-34`);
      await fk(-5.4, -4.4, 1.55, `oyun-${tur}-arka-34`);
      await s.evaluate(() => { const el = document.getElementById('fotoSaat'); if (el) { el.value = '22'; el.dispatchEvent(new Event('input', { bubbles: true })); } });
      await bekle(1200);
      await s.evaluate(() => { const m = window.__araba.model; m.lambalar({ far: 1, stop: true, ic: true, taksi: true }); m.lambalar = () => {}; });
      await fk(-5.6, -3.8, 1.35, `oyun-${tur}-gece-arka`);
      await fk(5.6, 3.6, 1.3, `oyun-${tur}-gece-on`);
      await s.keyboard.press('KeyP'); await bekle(800);
      console.log(`oyun ${tur}: konum ${a.x.toFixed(1)}, ${a.z.toFixed(1)} · FPS ${a.fps}`);
      if (tur === 'sedan') {
        await s.evaluate(() => { const el = document.getElementById('fotoSaat'); if (el) { el.value = '14'; el.dispatchEvent(new Event('input', { bubbles: true })); } });
        await s.evaluate(() => window.__garaj.garaj.ac({ tur: 'sedan' }));
        await bekle(2500);
        await s.screenshot({ path: dosya('garaj') });
        await s.keyboard.press('Escape').catch(() => {});
      }
      for (const h of hatalar) console.log('   ', h);
      hata += hatalar.length;
      await s.close();
    }
    // trafik (sade sürüm): kasabada yandan bakış
    {
      const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
      const hatalar = [];
      s.on('pageerror', (e) => hatalar.push(`pageerror: ${e.message}`));
      await s.goto(`http://localhost:${PORT}/?masaustu&koysuz&hava=acik&mevsim=yaz&saat=13`);
      await s.waitForSelector('#menuBasla', { timeout: 180000 });
      await s.click('#menuBasla');
      await bekle(9000);
      await s.screenshot({ path: dosya('trafik') });
      const sade = await s.evaluate(() => { let n = 0, tk = 0; window.__sahne.traverse((o) => { if (o.name === 'sedan_boya' && o !== window.__araba?.model?.grup?.getObjectByName?.('sedan_boya')) n++; if (o.name === 'taksi') tk++; }); return { n, tk }; });
      console.log(`trafik: yeni sedan/taksi sade ağı ${sade.n} (taksi grup ${sade.tk})`);
      for (const h of hatalar) console.log('   ', h);
      hata += hatalar.length;
      await s.close();
    }
    console.log(`  kaydedildi: ciktilar/sedan/${ETIKET ? ETIKET + '-' : ''}oyun-*.png, garaj.png, trafik.png`);
  }

  // ---------------- 3) TELEFON BENZETİMİ: eski ve yeni sedan (dönüşümlü A/B) ----------------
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
    await s.goto(`http://localhost:${PORT}/?koysuz&hava=acik&mevsim=yaz&hepsiacik`);
    await s.waitForSelector('#menuBasla', { timeout: 180000 });
    await s.click('#menuBasla');
    await bekle(5000);
    const bas = await s.evaluate(() => ({ x: window.__surus.x, z: window.__surus.z, yon: window.__surus.yon }));
    const sonuc = { eski: [], yeni: [] };
    const olc = async (ad) => {
      await s.evaluate(([eski, b]) => { globalThis.__sedanEski = eski; window.__garaj.aracUygula('sedan'); globalThis.__sedanEski = false; window.__oyun.testGit(b.x, b.z, 'arac', b.yon); }, [ad === 'eski', bas]);
      await bekle(3500);
      await s.evaluate(() => { window.__kare.n = 0; window.__kare.enUzun = 0; window.__kare.t = performance.now(); });
      await s.keyboard.down('KeyW');
      await bekle(5000);
      const r = await s.evaluate(() => ({ fps: (window.__kare.n * 1000) / (performance.now() - window.__kare.t), enUzun: window.__kare.enUzun, hiz: window.__oyun?.hiz, olcum: document.getElementById('olcum')?.textContent ?? '' }));
      await s.keyboard.up('KeyW');
      console.log(`telefon ${ad.padEnd(4)} sürüş ${r.fps.toFixed(1).padStart(5)} FPS · en uzun kare ${Math.round(r.enUzun)} ms · ${r.olcum}`);
      sonuc[ad].push(r.fps);
      await s.screenshot({ path: dosya(`telefon-${ad}`) });
    };
    for (const ad of ['eski', 'yeni', 'eski', 'yeni', 'eski', 'yeni']) await olc(ad);
    const ort = (a) => a.reduce((p, q) => p + q, 0) / a.length;
    console.log(`telefon ortalama: eski ${ort(sonuc.eski).toFixed(1)} FPS · yeni ${ort(sonuc.yeni).toFixed(1)} FPS`);
    await baglam.close();
  }
  await tarayici.close();
} finally { sunucu.kill(); }
console.log(hata ? `TOPLAM ${hata} hata` : 'TOPLAM: hata yok');
process.exit(hata ? 1 : 0);
