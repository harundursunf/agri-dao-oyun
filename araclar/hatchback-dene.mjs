// Hatchback (ornek/arac-hatchback.js) görüntü ve ölçüm betiği (bu bilgisayardaki Edge).
// Kullanım: node araclar/hatchback-dene.mjs [kip] [etiket]
//   kip: onizleme (stüdyo: üç çeyrekler, yan, üst, teker, gece, kabin, direksiyon sağ/sol; üçgen/çizim sayımı: bilgisayar,
//        telefon, sade) · oyun (kasabada takip, yan, üç çeyrek, gece, garaj, trafikte sade sürüm) · mobil (telefon benzetimi:
//        eski ve yeni hatchback dönüşümlü sürüş FPS'i) · hepsi (varsayılan)
//   etiket: dosya adlarının önüne → ciktilar/hatchback/<etiket>-<ad>.png
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = 8150;
const KIP = process.argv[2] ?? 'hepsi', ETIKET = process.argv[3] ?? '';
const CIK = path.join(KOK, 'ciktilar', 'hatchback'); fs.mkdirSync(CIK, { recursive: true });
const dosya = (ad) => path.join(CIK, `${ETIKET ? ETIKET + '-' : ''}${ad}.png`);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;

const STUDYO = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Hatchback stüdyo</title>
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
const say = (m) => { let ucgen = 0, cizim = 0; const parca = {}; m.grup.updateMatrixWorld(true); m.grup.traverse((o) => { if (!o.isMesh || !o.visible) return; let v = o.visible; for (let p = o.parent; p; p = p.parent) v = v && p.visible; if (!v) return; const g = o.geometry; const n = g.index ? g.index.count : g.attributes.position?.count ?? 0; if (!n) return; cizim++; const u = (n / 3) * (o.isInstancedMesh ? o.count : 1); ucgen += u; parca[o.name || o.type] = (parca[o.name || o.type] ?? 0) + Math.round(u); }); return { ucgen: Math.round(ucgen), cizim, parca }; };
const sade = q.has('sade');
const m = aracModeliOlustur('hatchback', { mobil: q.has('mobil'), ...(sade ? { ic: false } : {}), ...(q.get('renk') ? { renk: q.get('renk') } : {}) });
sahne.add(m.grup); window.__m = m;
m.lambalar({ far: 0 });
window.__say = () => say(m);
window.__ciz = (x, y, z, bx, by, bz, fov = 46) => { kam.fov = fov; kam.updateProjectionMatrix(); kam.position.set(x, y, z); kam.lookAt(bx, by, bz); r.render(sahne, kam); r.render(sahne, kam); return r.info.render; };
window.__gece = (acik) => {
  sahne.environmentIntensity = acik ? 0.02 : 0.1; gunes.intensity = acik ? 0.06 : 3.4; gunes.color.set(acik ? '#9fb6e8' : '#fff0d8');
  r.toneMappingExposure = acik ? 1.6 : 1.0; gok.visible = !acik; sahne.background = acik ? new THREE.Color('#05070c') : null;
  m.lambalar(acik ? { far: 1, stop: true, ic: true, sinyal: 1, sinyalYanik: true } : { far: 0 });
};
window.__kabin = (dir = 0) => { m.icGorunum?.(true); m.grup.updateMatrixWorld(true); if (m.direksiyon) m.direksiyon.rotation.z = dir; m.ibreler?.hiz?.(64); m.ibreler?.devir?.(3100); const g = m.kabinGoz(new THREE.Vector3()); return [g.x, g.y, g.z]; };
window.__hazir = true;
</script></body></html>`;

try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });

  // ---------------- 1) STÜDYO ----------------
  if (KIP === 'onizleme' || KIP === 'hepsi') {
    for (const [tag, ek] of [['masa', ''], ['mobil', 'mobil'], ['sade', 'sade'], ['sade-mobil', 'sade&mobil']]) {
      const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
      s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
      s.on('console', (m) => { if (m.type() === 'error') { hata++; console.log('console', m.text().slice(0, 300)); } });
      await s.route(`http://localhost:${PORT}/__hatch.html*`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: STUDYO }));
      await s.goto(`http://localhost:${PORT}/__hatch.html?${ek}`);
      await s.waitForFunction(() => window.__hazir, null, { timeout: 60000 });
      await s.evaluate(() => window.__ciz(0, 2, -8, 0, 0.5, 0)); await bekle(300);
      const sy = await s.evaluate(() => window.__say());
      console.log(`${tag.padEnd(10)} araç: ${sy.cizim} çizim, ${sy.ucgen} üçgen · ${JSON.stringify(sy.parca)}`);
      const k = tag === 'masa' ? '' : tag + '-';
      const goruntuler = tag !== 'masa' ? [['on-34', [4.0, 1.4, 5.2, 0, 0.55, 0.25]], ['arka-34', [-4.2, 1.45, -5.0, 0, 0.6, -0.3]]] : [
        ['on-34', [4.0, 1.4, 5.2, 0, 0.55, 0.25]],
        ['arka-34', [-4.2, 1.45, -5.0, 0, 0.6, -0.3]],
        ['yan', [6.8, 0.9, 0.05, 0, 0.62, 0.05, 40]],
        ['on', [0.0, 0.85, 6.2, 0, 0.62, 0, 36]],
        ['arka', [0.0, 0.95, -6.2, 0, 0.66, 0, 36]],
        ['ust', [0.01, 8.0, 0.2, 0, 0, 0.2, 40]],
        ['on-yakin', [1.5, 0.85, 3.4, 0.45, 0.62, 1.6, 40]],
        ['arka-yakin', [-1.6, 1.05, -3.6, -0.5, 0.82, -1.6, 40]],
        ['teker', [2.2, 0.5, 1.9, 0.8, 0.33, 1.24, 38]],
        ['arka-ust', [-1.7, 3.1, -6.2, 0.1, 0.62, 0.6]],
      ];
      for (const [ad, a] of goruntuler) { await s.evaluate((q) => window.__ciz(...q), a); await s.screenshot({ path: dosya(`studyo-${k}${ad}`) }); }
      if (tag === 'masa') {
        await s.evaluate(() => window.__gece(true));
        await s.evaluate(() => window.__ciz(-3.9, 1.3, -5.2, 0, 0.6, -0.5)); await s.screenshot({ path: dosya('studyo-gece-arka') });
        await s.evaluate(() => window.__ciz(3.7, 1.2, 5.4, 0, 0.55, 0.5)); await s.screenshot({ path: dosya('studyo-gece-on') });
        await s.evaluate(() => window.__gece(false));
        for (const [ad, dir] of [['kabin', 0], ['kabin-sol', 0.9], ['kabin-sag', -0.9]]) {
          const g = await s.evaluate((d) => window.__kabin(d), dir);
          await s.evaluate((g) => window.__ciz(g[0], g[1], g[2], g[0], g[1] - 0.14, g[2] + 1, 70), g); await s.screenshot({ path: dosya(`studyo-${ad}`) });
        }
        // içeriden arka (arka koltuk ve bagaj rafı) ve yan camdan iç
        await s.evaluate(() => window.__ciz(0.2, 1.25, 0.1, -0.1, 0.9, -1.6, 70)); await s.screenshot({ path: dosya('studyo-ic-arka') });
        await s.evaluate(() => window.__ciz(2.6, 1.45, -0.5, 0, 0.9, -0.6, 45)); await s.screenshot({ path: dosya('studyo-yan-cam') });
      }
      await s.close();
    }
  }

  // ---------------- 2) OYUNDA ----------------
  if (KIP === 'oyun' || KIP === 'hepsi') {
    const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
    const hatalar = [];
    s.on('pageerror', (e) => hatalar.push(`pageerror: ${e.message}`));
    s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) hatalar.push(`console: ${m.text().slice(0, 200)}`); });
    await s.goto(`http://localhost:${PORT}/?masaustu&koysuz&hava=acik&mevsim=yaz&hepsiacik`);
    await s.waitForSelector('#menuBasla', { timeout: 180000 });
    await s.click('#menuBasla');
    await bekle(1500);
    const ok = await s.evaluate(() => window.__garaj.aracUygula('hatchback'));
    if (!ok) hatalar.push('aracUygula(hatchback) başarısız');
    await bekle(800);
    await s.keyboard.down('KeyW'); await bekle(1600); await s.keyboard.up('KeyW');
    await s.keyboard.down('KeyS'); await bekle(1400); await s.keyboard.up('KeyS');
    await bekle(1800);
    await s.screenshot({ path: dosya('oyun-takip') });
    const a = await s.evaluate(() => ({ x: window.__surus.x, y: window.__surus.y, z: window.__surus.z, yon: window.__surus.yon, fps: window.__oyun?.fps }));
    console.log(`oyun: konum ${a.x.toFixed(1)}, ${a.z.toFixed(1)} · FPS ${a.fps}`);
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
    await fk(0.1, 6.2, 1.0, 'oyun-yan');
    await fk(4.8, 3.9, 1.4, 'oyun-on-34');
    await fk(-5.0, -4.0, 1.5, 'oyun-arka-34');
    await s.evaluate(() => { const el = document.getElementById('fotoSaat'); if (el) { el.value = '22'; el.dispatchEvent(new Event('input', { bubbles: true })); } });
    await bekle(1200);
    await s.evaluate(() => { const m = window.__araba.model; m.lambalar({ far: 1, stop: true, ic: true }); m.lambalar = () => {}; });
    await fk(-5.2, -3.6, 1.35, 'oyun-gece-arka');
    await fk(5.2, 3.4, 1.3, 'oyun-gece-on');
    await s.evaluate(() => { const el = document.getElementById('fotoSaat'); if (el) { el.value = '15'; el.dispatchEvent(new Event('input', { bubbles: true })); } });
    await s.evaluate(() => document.getElementById('fotoCik')?.click());
    await s.evaluate(() => window.__garaj.garaj.ac({ tur: 'hatchback' }));
    await bekle(2500);
    await s.screenshot({ path: dosya('garaj') });
    await s.keyboard.press('Escape').catch(() => {});
    await s.evaluate(() => window.__garaj.garaj.kapat?.());
    await bekle(500);
    // trafikte sade sürüm: kasaba trafiğindeki en yakın hatchback'e kamera
    const t = await s.evaluate(() => {
      const sah = window.__sahne; let en = null;
      const k = window.__surus; const v = { x: k.x, z: k.z };
      sah.traverse((o) => { if (o.name === 'hatchback' && o !== window.__araba?.model?.grup && o.parent?.visible !== false && o.visible) { const p = o.getWorldPosition(new o.position.constructor()); const d = Math.hypot(p.x - v.x, p.z - v.z); if (!en || d < en.d) en = { d, x: p.x, y: p.y, z: p.z, r: o.rotation.y }; } });
      return en;
    });
    if (t) {
      await s.evaluate((t) => { const f = [Math.sin(t.r), Math.cos(t.r)], l = [Math.cos(t.r), -Math.sin(t.r)]; const x = t.x + f[0] * 4 + l[0] * 3.5, z = t.z + f[1] * 4 + l[1] * 3.5; window.__oyun.fotoKamera(x, t.y + 1.5, z, Math.atan2(t.x - x, t.z - z), -0.15); }, t);
      await bekle(600);
      await s.screenshot({ path: dosya('trafik-sade') });
      console.log(`trafik: en yakın hatchback ${t.d.toFixed(0)} m`);
      await s.evaluate(() => document.getElementById('fotoCik')?.click());
    } else console.log('trafik: hatchback bulunamadı');
    for (const h of hatalar) console.log('   ', h);
    hata += hatalar.length;
    await s.close();
  }

  // ---------------- 3) TELEFON BENZETİMİ: eski / yeni hatchback dönüşümlü ----------------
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
    const olc = async (hangi) => {
      await s.evaluate(([eski, b]) => { window.__hatchEski = eski; window.__garaj.aracUygula('hatchback'); window.__hatchEski = false; window.__oyun.testGit(b.x, b.z, 'arac', b.yon); }, [hangi === 'eski', bas]);
      await bekle(3500);
      await s.evaluate(() => { window.__kare.n = 0; window.__kare.enUzun = 0; window.__kare.t = performance.now(); });
      const gaz = s.locator('[data-dok="gaz"]');
      if (await gaz.count()) { await gaz.dispatchEvent('pointerdown'); await bekle(5000); await gaz.dispatchEvent('pointerup'); } else { await s.keyboard.down('KeyW'); await bekle(5000); await s.keyboard.up('KeyW'); }
      const r = await s.evaluate(() => ({ fps: (window.__kare.n * 1000) / (performance.now() - window.__kare.t), enUzun: window.__kare.enUzun, olcum: document.getElementById('olcum')?.textContent ?? '' }));
      console.log(`telefon ${hangi.padEnd(5)} sürüş ${r.fps.toFixed(1).padStart(5)} FPS · en uzun kare ${Math.round(r.enUzun)} ms · ${r.olcum}`);
      sonuc[hangi].push(r.fps);
      if (hangi === 'yeni') await s.screenshot({ path: dosya('telefon-yeni') });
    };
    for (let i = 0; i < 3; i++) { await olc('eski'); await olc('yeni'); }
    const ort = (a) => a.reduce((p, q) => p + q, 0) / a.length;
    console.log(`telefon ortalama: eski ${ort(sonuc.eski).toFixed(1)} · yeni ${ort(sonuc.yeni).toFixed(1)} FPS`);
    await baglam.close();
  }
  await tarayici.close();
} finally { sunucu.kill(); }
console.log(hata ? `TOPLAM ${hata} hata` : 'TOPLAM: hata yok');
process.exit(hata ? 1 : 0);
