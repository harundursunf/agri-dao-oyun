// Baran provası: oturma (ayrı sayfa), oyunda araba ve motosiklet sürücüsü. Oyun dosyaları değişmez:
// makehuman-erkek.glb/.json istekleri ciktilar/baran-prova altındaki çeviriyle yanıtlanır.
// Önce: node araclar/baran-donustur.mjs <kaynak.glb>   (ciktilar/baran-prova/baran-prova-erkek.glb ve .json üretir)
// Kullanım: node araclar/baran-prova-dene.mjs [poz,otur,araba,motor]   (varsayılan: otur,araba,motor)
//   poz: dinlenme ve bekleme duruşunda kol/omuz yakın planları, dirsek açısı · otur: sandalyede (oturan-oyuncu.js)
//   araba, motor: oyunda sürücü; kamera araç yereline göre konur (oyunun kamerası her karede ezilir)
//   BAZ=1: yönlendirme yapılmaz, oyunun şimdiki adamı çekilir (dosya öneki baz-); kıyas içindir.
// Görüntüler: ciktilar/baran-prova/prova-<ad>.png. Yürüme/koşu ölçümü için karakter-glb-dene.mjs'in stüdyo kipi aynı
// yönlendirmeyle çalıştırılır (o betik değiştirilmez; geçici kopyasına yönlendirme eklenir).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = 8249;
const ISTE = (process.argv[2] ?? 'otur,araba,motor').split(',');
const CIK = path.join(KOK, 'ciktilar', 'baran-prova');
const BAZ = process.env.BAZ === '1';
const dosya = (ad) => path.join(CIK, `${BAZ ? 'baz' : 'prova'}-${ad}.png`);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///C:/agrioyun/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const sorunlar = [];

const OTUR = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>prova otur</title>
<style>html,body{margin:0;background:#f4ede6;overflow:hidden}#c{position:absolute;left:0;top:0}</style>
<script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script></head><body><canvas id="c"></canvas>
<script type="module">
import * as THREE from '/lib/three.module.js';
import { oturanOyuncuKur } from '/oturan-oyuncu.js';
const W = 1280, H = 720;
const r = new THREE.WebGLRenderer({ antialias: true, canvas: document.getElementById('c') });
r.setPixelRatio(1); r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.setScissorTest(true);
const sahne = new THREE.Scene(); sahne.background = new THREE.Color('#efe7df');
const kam = new THREE.PerspectiveCamera(30, W / H, 0.02, 100);
const gunes = new THREE.DirectionalLight('#ffe2c4', 3.0); gunes.position.set(3, 6, 5); gunes.castShadow = true; gunes.shadow.mapSize.set(2048, 2048);
Object.assign(gunes.shadow.camera, { left: -2, right: 2, top: 2.5, bottom: -0.5, near: 0.5, far: 30 }); gunes.shadow.bias = -0.0003; gunes.shadow.normalBias = 0.02;
const dolgu = new THREE.DirectionalLight('#c8d6ff', 0.9); dolgu.position.set(-3, 2, 4);
sahne.add(gunes, dolgu, new THREE.HemisphereLight('#f4efe8', '#8a7a6a', 0.9));
const zem = new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d9cfc3', roughness: 0.95 })); zem.receiveShadow = true; sahne.add(zem);
const mal = new THREE.MeshStandardMaterial({ color: '#8a6a4a', roughness: 0.8 });
const sandalye = new THREE.Group(); sahne.add(sandalye);
const kutu = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mal); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; sandalye.add(m); };
kutu(0.42, 0.04, 0.42, 0, 0.43, 0); kutu(0.42, 0.5, 0.03, 0, 0.72, -0.225);
for (const [x, z] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) kutu(0.035, 0.41, 0.035, x, 0.205, z);
const o = oturanOyuncuKur({ oturakUst: 0.45, mobil: false }); sandalye.add(o.grup);
await o.hazirla(); o.goster(true);
const bak = new THREE.Vector3(0.4, 1.25, 3);
for (let i = 0; i < 90; i++) o.guncelle(1 / 60, bak, 0);
let ag = 0; o.grup.traverse((x) => { if (x.isSkinnedMesh) ag++; }); window.__ag = ag;
window.__ciz = (kx, ky, kz, bx, by, bz, fov, alan = [0, 0, W, H]) => { kam.fov = fov; kam.aspect = alan[2] / alan[3]; kam.updateProjectionMatrix(); kam.position.set(kx, ky, kz); kam.lookAt(bx, by, bz); r.setViewport(...alan); r.setScissor(...alan); r.render(sahne, kam); };
window.__hazir = true;
</script></body></html>`;

const POZ = OTUR.replace(/import \{ oturanOyuncuKur \}[^\n]*\n/, "import { glbKopya } from '/glb-karakter.js';\n").replace(/const mal = [\s\S]*?window\.__ag = ag;\n/, `const k = await glbKopya('makehuman', { mobil: false }); sahne.add(k.model);
const mixer = new THREE.AnimationMixer(k.model);
window.__poz = (ad, t = 0) => { mixer.stopAllAction(); if (ad !== 'dinlenme') { const a = mixer.clipAction(k.klipler.find((c) => c.name === ad)); a.play(); mixer.setTime(t); } k.model.updateMatrixWorld(true); };
window.__aci = () => { const P = (n) => k.kemik[n].getWorldPosition(new THREE.Vector3()); const a = P('lowerarm_l').sub(P('upperarm_l')).normalize(), b = P('hand_l').sub(P('lowerarm_l')).normalize(); return +(a.angleTo(b) * 180 / Math.PI).toFixed(1); };
`);
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* bekle */ } await bekle(150); }
  const tar = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const c = await tar.newContext({ viewport: { width: 1280, height: 720 } });
  if (!BAZ) await c.route(/modeller\/karakter\/makehuman-erkek\.(glb|json)/, (r) => r.fulfill({ path: path.join(CIK, `baran-prova-erkek.${r.request().url().includes('.json') ? 'json' : 'glb'}`) }));
  const dinle = (s, ad) => {
    s.on('pageerror', (e) => sorunlar.push(`${ad} pageerror ${e.message}`));
    s.on('console', (m) => { if ((m.type() === 'error' || /GLB yok|yüklenemedi/.test(m.text())) && !/favicon|404/.test(m.text())) sorunlar.push(`${ad} console ${m.text().slice(0, 200)}`); });
  };

  if (ISTE.includes('otur')) {
    const s = await c.newPage(); dinle(s, 'otur');
    await s.route(`http://localhost:${PORT}/__otur.html*`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: OTUR }));
    await s.goto(`http://localhost:${PORT}/__otur.html`);
    await s.waitForFunction(() => window.__hazir, null, { timeout: 120000 });
    console.log('otur: iskeletli ağ sayısı', await s.evaluate(() => window.__ag));
    await s.evaluate(() => {
      window.__ciz(0, 0.95, 3.4, 0, 0.78, 0, 26, [0, 0, 426, 720]);
      window.__ciz(3.4, 0.95, 0.15, 0, 0.78, 0.15, 26, [426, 0, 427, 720]);
      window.__ciz(1.0, 1.75, 1.5, 0, 0.7, 0.2, 30, [853, 0, 427, 720]);
    });
    await s.screenshot({ path: dosya('otur') });
    await s.evaluate(() => { window.__ciz(0.55, 1.15, 0.95, 0.0, 0.62, 0.28, 34, [0, 0, 640, 720]); window.__ciz(-1.6, 1.0, 0.7, 0, 0.75, 0.1, 30, [640, 0, 640, 720]); });
    await s.screenshot({ path: dosya('otur-el') });
    await s.close();
  }

  if (ISTE.includes('poz')) {
    const s = await c.newPage(); dinle(s, 'poz');
    await s.route(`http://localhost:${PORT}/__poz.html*`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: POZ }));
    await s.goto(`http://localhost:${PORT}/__poz.html`);
    await s.waitForFunction(() => window.__hazir, null, { timeout: 120000 });
    for (const [ad, t] of [['dinlenme', 0], ['bekle', 0]]) {
      const aci = await s.evaluate(([ad, t]) => { window.__poz(ad, t); return window.__aci(); }, [ad, t]);
      console.log(`poz ${ad}: sol dirsek bükümü ${aci}°`);
      await s.evaluate(() => {
        window.__ciz(0, 1.0, 4.2, 0, 0.92, 0, 26, [0, 0, 320, 720]);
        window.__ciz(1.15, 1.35, 1.15, 0.3, 1.2, 0.05, 30, [320, 0, 320, 720]);
        window.__ciz(1.5, 1.3, -0.9, 0.3, 1.2, 0.05, 30, [640, 0, 320, 720]);
        window.__ciz(0.25, 2.3, 0.75, 0.25, 1.35, 0.05, 30, [960, 0, 320, 720]);
      });
      await s.screenshot({ path: dosya(`poz-${ad}`) });
    }
    await s.close();
  }

  const oyunAc = async () => {
    const s = await c.newPage(); dinle(s, 'oyun');
    await s.goto(`http://localhost:${PORT}/?masaustu&koysuz&hava=acik&mevsim=yaz&saat=12&hepsiacik`);
    await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 240000 });
    const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
    await bekle(3000);
    // kamera: araç yereline göre konum ve bakış (oyunun kamerası her karede ezilir)
    await s.evaluate(async () => {
      const T = await import('/lib/three.module.js');
      const eski = T.Camera.prototype.updateMatrixWorld, a = new T.Vector3(), b = new T.Vector3();
      T.Camera.prototype.updateMatrixWorld = function (zorla) {
        const p = window.__provaYerel, g = window.__araba?.grup;
        if (p && g && this.isPerspectiveCamera && this.far > 500) {
          g.updateWorldMatrix(true, false);
          g.localToWorld(a.set(p[0], p[1], p[2])); g.localToWorld(b.set(p[3], p[4], p[5]));
          this.position.copy(a); this.up.set(0, 1, 0); this.lookAt(b);
          if (this.fov !== p[6]) { this.fov = p[6]; this.updateProjectionMatrix(); }
        }
        return eski.call(this, zorla);
      };
    });
    const cek = async (ad, yerel) => { await s.evaluate((y) => { window.__provaYerel = y; }, yerel); await bekle(700); await s.screenshot({ path: dosya(ad) }); };
    const sur = async (ms) => { await s.keyboard.down('KeyW'); await bekle(ms); await s.keyboard.up('KeyW'); };
    return { s, cek, sur };
  };

  if (ISTE.includes('araba')) {
      const { s, cek, sur } = await oyunAc();
      await sur(1200);
      console.log('araba:', JSON.stringify(await s.evaluate(async () => ({ tur: window.__araba?.tur, surucu: (await import('/glb-karakter.js')).secimDurumu.kod, diz: window.__surucuDiz ?? null }))));
      await cek('araba-takip', null);
      await cek('araba-on-cam', [0.95, 1.3, 2.7, 0.35, 1.0, 0.1, 30]);
      await cek('araba-ic-yan', [-0.42, 1.12, 0.28, 0.38, 0.95, 0.5, 62]);
      await cek('araba-ic-on', [0.36, 1.02, 1.05, 0.36, 0.98, 0.2, 70]);
      await s.keyboard.down('KeyA');
      await cek('araba-ic-yan-donus', [-0.42, 1.12, 0.28, 0.38, 0.95, 0.5, 62]);
      await s.keyboard.up('KeyA');
      await s.evaluate(() => { window.__provaYerel = null; });
      for (let i = 1; i <= 3; i++) { await s.keyboard.press('KeyC'); await bekle(1200); await s.screenshot({ path: dosya(`araba-kamera-${i}`) }); }
      await s.close();
  }
  if (ISTE.includes('motor')) {
      const { s, cek, sur } = await oyunAc();
      const ok = await s.evaluate(() => window.__garaj.aracUygula('motor'));
      console.log('motor: aracUygula', ok);
      await bekle(1500);
      await sur(900);
      await cek('motor-yan', [2.9, 1.05, 0.1, 0, 0.9, 0.05, 34]);
      await cek('motor-on', [1.3, 1.25, 2.6, 0, 0.95, 0.1, 32]);
      await cek('motor-arka', [-1.4, 1.35, -2.4, 0, 0.95, 0.1, 32]);
      await s.close();
  }
  await tar.close();
} finally { sunucu.kill(); }
console.log(sorunlar.length ? `SORUNLAR:\n${[...new Set(sorunlar)].join('\n')}` : 'sayfa hatası yok');
