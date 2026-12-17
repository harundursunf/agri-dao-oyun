// Sportif hatch (ornek/arac-sportif.js + arac-kokpit.js) görüntü ve ölçüm betiği (bu bilgisayardaki Edge).
// Kullanım: node araclar/sportif-dene.mjs [kip] [etiket]
//   kip: onizleme (stüdyo: dış görünüşler, gece, kabin (sürücü gözü), direksiyon sağ/sol, iç; üçgen/çizim sayımı) ·
//        oyun (kasabada takip ve kabin kamerası, gece kabin, garaj) · hepsi (varsayılan)
//   etiket: dosya adlarının önüne → ciktilar/sportif/<etiket>-<ad>.png
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = 8152;
const KIP = process.argv[2] ?? 'hepsi', ETIKET = process.argv[3] ?? '';
const CIK = path.join(KOK, 'ciktilar', 'sportif'); fs.mkdirSync(CIK, { recursive: true });
const dosya = (ad) => path.join(CIK, `${ETIKET ? ETIKET + '-' : ''}${ad}.png`);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;

const STUDYO = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Sportif stüdyo</title>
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
const m = aracModeliOlustur(q.get('tur') || 'sportif', { mobil: q.has('mobil'), ...(sade ? { ic: false } : {}), ...(q.get('renk') ? { renk: q.get('renk') } : {}) });
sahne.add(m.grup); window.__m = m;
m.lambalar({ far: 0 });
window.__say = () => say(m);
window.__ciz = (x, y, z, bx, by, bz, fov = 46) => { kam.fov = fov; kam.updateProjectionMatrix(); kam.position.set(x, y, z); kam.lookAt(bx, by, bz); r.render(sahne, kam); r.render(sahne, kam); return r.info.render; };
window.__gece = (acik) => {
  sahne.environmentIntensity = acik ? 0.02 : 0.1; gunes.intensity = acik ? 0.06 : 3.4; gunes.color.set(acik ? '#9fb6e8' : '#fff0d8');
  r.toneMappingExposure = acik ? 1.6 : 1.0; gok.visible = !acik; sahne.background = acik ? new THREE.Color('#05070c') : null;
  m.lambalar(acik ? { far: 1, stop: true, ic: true, sinyal: 1, sinyalYanik: true } : { far: 0 });
};
window.__kabin = (dir = 0) => { m.icGorunum?.(true); m.grup.updateMatrixWorld(true); if (m.direksiyon) m.direksiyon.rotation.z = dir; m.ibreler?.vites?.(3); m.ibreler?.devir?.(3100); m.ibreler?.hiz?.(64); m.kollariGuncelle?.(); const g = m.kabinGoz(new THREE.Vector3()); return [g.x, g.y, g.z]; };
window.__hazir = true;
</script></body></html>`;

try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });

  if (KIP === 'onizleme' || KIP === 'hepsi') {
    for (const [tag, ek] of [['masa', ''], ['mobil', 'mobil'], ['sade', 'sade']]) {
      const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
      s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
      s.on('console', (m) => { if (m.type() === 'error') { hata++; console.log('console', m.text().slice(0, 300)); } });
      await s.route(`http://localhost:${PORT}/__sportif.html*`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: STUDYO }));
      await s.goto(`http://localhost:${PORT}/__sportif.html?${ek}`);
      await s.waitForFunction(() => window.__hazir, null, { timeout: 60000 });
      await s.evaluate(() => window.__ciz(0, 2, -8, 0, 0.5, 0)); await bekle(300);
      const sy = await s.evaluate(() => window.__say());
      console.log(`${tag.padEnd(10)} araç: ${sy.cizim} çizim, ${sy.ucgen} üçgen · ${JSON.stringify(sy.parca)}`);
      const k = tag === 'masa' ? '' : tag + '-';
      const goruntuler = tag !== 'masa' ? [['on-34', [4.2, 1.4, 5.5, 0, 0.55, 0.25]], ['arka-34', [-4.4, 1.45, -5.3, 0, 0.6, -0.3]]] : [
        ['on-34', [4.2, 1.4, 5.5, 0, 0.55, 0.25]],
        ['arka-34', [-4.4, 1.45, -5.3, 0, 0.6, -0.3]],
        ['yan', [7.2, 0.9, 0.05, 0, 0.62, 0.05, 40]],
        ['on', [0.0, 0.85, 6.6, 0, 0.6, 0, 36]],
        ['arka', [0.0, 0.95, -6.6, 0, 0.64, 0, 36]],
        ['ust', [0.01, 8.4, 0.2, 0, 0, 0.2, 40]],
        ['on-yakin', [1.6, 0.85, 3.6, 0.45, 0.6, 1.75, 40]],
        ['arka-yakin', [-1.7, 1.05, -3.8, -0.5, 0.8, -1.75, 40]],
        ['teker', [2.3, 0.5, 2.0, 0.8, 0.33, 1.33, 38]],
      ];
      for (const [ad, a] of goruntuler) { await s.evaluate((q) => window.__ciz(...q), a); await s.screenshot({ path: dosya(`studyo-${k}${ad}`) }); }
      if (tag !== 'sade') {
        await s.evaluate(() => window.__gece(true));
        if (tag === 'masa') {
          await s.evaluate(() => window.__ciz(-4.1, 1.3, -5.5, 0, 0.6, -0.5)); await s.screenshot({ path: dosya('studyo-gece-arka') });
          await s.evaluate(() => window.__ciz(3.9, 1.2, 5.7, 0, 0.55, 0.5)); await s.screenshot({ path: dosya('studyo-gece-on') });
        }
        const g = await s.evaluate(() => window.__kabin(0));
        await s.evaluate((g) => window.__ciz(g[0], g[1], g[2], g[0], g[1] - 0.16, g[2] + 1, 74), g); await s.screenshot({ path: dosya(`studyo-${k}gece-kabin`) });
        await s.evaluate(() => window.__gece(false));
        for (const [ad, dir] of tag === 'masa' ? [['kabin', 0], ['kabin-sol', 0.9]] : [['kabin', 0]]) {
          const g = await s.evaluate((d) => window.__kabin(d), dir);
          await s.evaluate((g) => window.__ciz(g[0], g[1], g[2], g[0], g[1] - 0.16, g[2] + 1, 74), g); await s.screenshot({ path: dosya(`studyo-${k}${ad}`) });
        }
        if (tag === 'masa') {
          const g = await s.evaluate(() => window.__kabin(0));
          await s.evaluate((g) => window.__ciz(g[0], g[1], g[2], g[0] - 0.75, g[1] - 0.35, g[2] + 0.75, 74), g); await s.screenshot({ path: dosya('studyo-kabin-orta') });
          await s.evaluate((g) => window.__ciz(g[0], g[1], g[2], g[0] + 0.9, g[1] - 0.25, g[2] + 0.35, 74), g); await s.screenshot({ path: dosya('studyo-kabin-kapi') });
          await s.evaluate(() => window.__ciz(-0.2, 1.2, 0.0, 0.2, 0.75, -1.7, 70)); await s.screenshot({ path: dosya('studyo-ic-arka') });
          await s.evaluate(() => window.__ciz(2.6, 1.4, -0.4, 0, 0.9, -0.5, 45)); await s.screenshot({ path: dosya('studyo-yan-cam') });
          await s.evaluate(() => window.__ciz(-0.9, 1.25, -0.5, 0.2, 0.85, 0.6, 60)); await s.screenshot({ path: dosya('studyo-ic-torpido') });
        }
      }
      await s.close();
    }
  }

  if (KIP === 'oyun' || KIP === 'hepsi') {
    const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
    const hatalar = [];
    s.on('pageerror', (e) => hatalar.push(`pageerror: ${e.message}`));
    s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) hatalar.push(`console: ${m.text().slice(0, 200)}`); });
    await s.goto(`http://localhost:${PORT}/?masaustu&koysuz&hava=acik&mevsim=yaz&hepsiacik`);
    await s.waitForSelector('#menuBasla', { timeout: 180000 });
    await s.click('#menuBasla');
    await bekle(1500);
    const ok = await s.evaluate(() => window.__garaj.aracUygula('sportif'));
    if (!ok) hatalar.push('aracUygula(sportif) başarısız');
    await bekle(1000);
    await s.keyboard.down('KeyW'); await bekle(1800); await s.keyboard.up('KeyW');
    await bekle(1200);
    await s.screenshot({ path: dosya('oyun-takip') });
    for (let i = 0; i < 3; i++) { await s.keyboard.press('KeyC'); await bekle(150); }
    console.log('kamera:', await s.evaluate(() => window.__kameraAd?.()));
    await s.keyboard.down('KeyW'); await bekle(1500); await s.keyboard.up('KeyW');
    await bekle(700);
    await s.screenshot({ path: dosya('oyun-kabin') });
    await s.keyboard.down('KeyW'); await s.keyboard.down('KeyA'); await bekle(900);
    await s.screenshot({ path: dosya('oyun-kabin-donus') });
    await s.keyboard.up('KeyA'); await s.keyboard.up('KeyW');
    const a = await s.evaluate(() => ({ fps: window.__oyun?.fps, olcum: document.getElementById('olcum')?.textContent ?? '' }));
    console.log(`oyun: FPS ${a.fps} · ${a.olcum}`);
    for (const h of hatalar) console.log('   ', h);
    hata += hatalar.length;
    await s.close();
  }
  await tarayici.close();
} finally { sunucu.kill(); }
console.log(hata ? `TOPLAM ${hata} hata` : 'TOPLAM: hata yok');
process.exit(hata ? 1 : 0);
