// Oyuncu karakteri (ornek/oyuncu-karakter.js) deneme betiği: referansla yan yana stüdyo görüntüleri ve hareket kare dizileri.
// Kullanım: node araclar/oyuncu-dene.mjs [kip] [etiket]
//   kip: studyo (önden/yandan/arkadan/yüz, kollar kavuşmuş) · hareket (durma, yürüme, koşma, dönüş, zıplama kare dizileri)
//        oyun (kasabada yürürken takip kamerası, gece, kabinde sürücü) · mobil (telefon benzetiminde FPS A/B) · hepsi
//   etiket: dosya adı öneki → ciktilar/karakter/oyuncu-<etiket>-<ad>.png
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = 8240;
const KIP = process.argv[2] ?? 'hepsi', ETIKET = process.argv[3] ?? 'son';
const CIK = path.join(KOK, 'ciktilar', 'karakter'); fs.mkdirSync(CIK, { recursive: true });
const dosya = (ad) => path.join(CIK, `oyuncu-${ETIKET}-${ad}.png`);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///C:/agrioyun/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;

const STUDYO = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Oyuncu stüdyo</title>
<style>html,body{margin:0;background:#f4ede6;overflow:hidden;font:12px sans-serif}#ref{position:absolute;left:0;top:0;width:400px;height:720px;object-fit:contain;background:#fff}
#c{position:absolute;left:400px;top:0}#yazi{position:absolute;left:408px;top:6px;color:#333}</style>
<script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script></head><body>
<img id="ref" src="/__ref.png"><canvas id="c"></canvas><div id="yazi"></div>
<script type="module">
import * as THREE from 'three';
import { Sky } from '/lib/jsm/objects/Sky.js';
import { oyuncuKarakteriOlustur } from '/oyuncu-karakter.js';
const P = new URLSearchParams(location.search), mobil = P.has('mobil'), tek = P.has('tek');
const W = tek ? 1280 : 880, H = 720;
if (tek) { document.getElementById('ref').style.display = 'none'; document.getElementById('c').style.left = '0'; }
const r = new THREE.WebGLRenderer({ antialias: true, canvas: document.getElementById('c') });
r.setPixelRatio(1); r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; r.setScissorTest(true);
const sahne = new THREE.Scene();
const kam = new THREE.PerspectiveCamera(32, W / H, 0.02, 500000);
const sky = new Sky(); sky.scale.setScalar(450000);
const u = sky.material.uniforms; u.turbidity.value = 3.2; u.rayleigh.value = 1.4; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
const yon = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 24), THREE.MathUtils.degToRad(180 - 215));
u.sunPosition.value.copy(yon);
const pm = new THREE.PMREMGenerator(r); const os = new THREE.Scene(); os.add(sky);
sahne.environment = pm.fromScene(os).texture; sahne.environmentIntensity = 0.1; // oyunun canlı üslubu gibi kısık
sahne.background = new THREE.Color('#efe7df');
const gunes = new THREE.DirectionalLight('#ffe2c4', 3.2); gunes.position.copy(yon).multiplyScalar(10); gunes.castShadow = true;
gunes.shadow.mapSize.set(2048, 2048); Object.assign(gunes.shadow.camera, { left: -2, right: 2, top: 2.5, bottom: -0.5, near: 0.5, far: 30 }); gunes.shadow.bias = -0.0003; gunes.shadow.normalBias = 0.02;
sahne.add(gunes, gunes.target);
const dolgu = new THREE.DirectionalLight('#c8d6ff', 0.9); dolgu.position.set(-3, 2, 4); sahne.add(dolgu);
const kenar = new THREE.DirectionalLight('#ffb98a', 1.6); kenar.position.set(3, 2.5, -3); sahne.add(kenar);
sahne.add(new THREE.HemisphereLight('#f4efe8', '#8a7a6a', 0.55));
const zem = new THREE.Mesh(new THREE.CircleGeometry(6, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d9cfc3', roughness: 0.95 }));
zem.receiveShadow = true; sahne.add(zem);
// adım izi çizgileri (ayak kayması görülsün)
for (let i = -10; i < 40; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.01).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#b8aa98' })); m.position.set(0.5, 0.002, i * 0.25); sahne.add(m); }
const k = oyuncuKarakteriOlustur({ mobil });
sahne.add(k.grup); window.__k = k;
let t = 0;
window.__adim = (n, opts, ilerle = 0, donus = 0) => { for (let i = 0; i < n; i++) { const dt = 1 / 60; k.grup.rotation.y += donus * dt; k.grup.position.x += Math.sin(k.grup.rotation.y) * ilerle * dt; k.grup.position.z += Math.cos(k.grup.rotation.y) * ilerle * dt; k.animasyon(dt, opts); t += dt; } };
window.__sifirla = () => { k.grup.position.set(0, 0, 0); k.grup.rotation.set(0, 0, 0); };
// görüntü: kamera konumu (karaktere göre), bakış noktası; çok kareli şerit
window.__ciz = (kx, ky, kz, bx, by, bz, fov = 32, alan = [0, 0, W, H], gece = false) => {
  const g = k.grup.position;
  kam.fov = fov; kam.aspect = alan[2] / alan[3]; kam.updateProjectionMatrix();
  kam.position.set(g.x + kx, ky, g.z + kz); kam.lookAt(g.x + bx, by, g.z + bz);
  gunes.position.copy(yon).multiplyScalar(10).add(g); gunes.target.position.copy(g);
  r.setViewport(...alan); r.setScissor(...alan); r.render(sahne, kam);
  return r.info.render;
};
window.__bilgi = () => ({ ucgen: k.ozellikler.ucgen, cizim: k.ozellikler.cizim });
window.__yazi = (s) => { document.getElementById('yazi').textContent = s; };
window.__hazir = true;
</script></body></html>`;

async function sayfa(tar, sorgu = '') {
  const s = await tar.newPage({ viewport: { width: 1280, height: 720 } });
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) { hata++; console.log('console', m.text().slice(0, 300)); } });
  await s.route(`http://localhost:${PORT}/__oyuncu.html*`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: STUDYO }));
  await s.route(`http://localhost:${PORT}/__ref.png`, (r) => r.fulfill({ status: 200, contentType: 'image/png', body: fs.readFileSync(path.join(CIK, 'referans-oyuncu.png')) }));
  await s.goto(`http://localhost:${PORT}/__oyuncu.html${sorgu}`);
  await s.waitForFunction(() => window.__hazir, null, { timeout: 60000 });
  return s;
}

try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tar = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });

  if (KIP === 'studyo' || KIP === 'hepsi') {
    for (const mobil of [false, true]) {
      const s = await sayfa(tar, mobil ? '?mobil' : '');
      console.log(mobil ? 'telefon' : 'bilgisayar', JSON.stringify(await s.evaluate(() => window.__bilgi())));
      const ad = mobil ? 'mobil-' : '';
      // dururken 4 sn: kollar kavuşur
      await s.evaluate(() => { window.__sifirla(); window.__adim(60, { hiz: 0, bak: [0, 0] }); });
      await s.evaluate(() => window.__ciz(0.55, 1.05, 3.6, 0, 0.93, 0, 34)); await s.screenshot({ path: dosya(ad + 'on-tam') });
      if (mobil) { await s.close(); continue; }
      await s.evaluate(() => window.__adim(240, { hiz: 0, bak: [0, 0] }));
      await s.evaluate(() => window.__ciz(0.55, 1.05, 3.6, 0, 0.93, 0, 34)); await s.screenshot({ path: dosya('on-kavusmus') });
      await s.evaluate(() => window.__ciz(0.16, 1.68, 0.62, 0, 1.665, 0, 30)); await s.screenshot({ path: dosya('yuz') });
      await s.evaluate(() => window.__ciz(0.42, 1.70, 0.40, 0, 1.67, 0, 30)); await s.screenshot({ path: dosya('yuz-34') });
      await s.evaluate(() => window.__ciz(3.4, 1.0, 0.3, 0, 0.92, 0, 34)); await s.screenshot({ path: dosya('yan') });
      await s.evaluate(() => window.__ciz(-1.2, 1.2, -3.3, 0, 0.95, 0, 34)); await s.screenshot({ path: dosya('arka') });
      await s.evaluate(() => window.__ciz(0.5, 0.35, 1.2, 0, 0.12, 0.05, 30)); await s.screenshot({ path: dosya('ayakkabi') });
      await s.evaluate(() => window.__ciz(0.75, 0.06, 0.25, 0, 0.05, 0.06, 30)); await s.screenshot({ path: dosya('ayakkabi-yan') });
      await s.close();
    }
  }

  if (KIP === 'hareket' || KIP === 'hepsi') {
    const s = await sayfa(tar, '?tek');
    // kare dizisi: n kare, aralarında adım; yandan (ayak kayması izlerden görülür)
    const serit = async (ad, n, araKare, opts, ilerle, donus, kamFn) => {
      await s.evaluate(([n, araKare, opts, ilerle, donus, kamFn]) => {
        const w = Math.floor(1280 / n);
        const f = new Function('i', 'return ' + kamFn);
        for (let i = 0; i < n; i++) { window.__adim(araKare, opts, ilerle, donus); const c = f(i); window.__ciz(...c, 24, [i * w, 0, w, 720]); }
      }, [n, araKare, opts, ilerle, donus, kamFn]);
      await s.screenshot({ path: dosya(ad) });
    };
    await s.evaluate(() => { window.__sifirla(); window.__adim(30, { hiz: 0 }); });
    await serit('durma', 6, 50, { hiz: 0 }, 0, 0, '[3.2, 1.2, 4.6, 0, 0.92, 0]'); // ~5 sn: nefes, ağırlık, bakış, kollar kavuşur
    await s.evaluate(() => { window.__sifirla(); window.__adim(60, { hiz: 2.7 }, 2.7); });
    await serit('yurume-yan', 8, 4, { hiz: 2.7 }, 2.7, 0, '[6.0, 0.95, 0, 0, 0.92, 0]');
    await serit('yurume-34', 6, 7, { hiz: 2.7 }, 2.7, 0, '[3.4, 1.4, 4.8, 0, 0.92, 0]');
    await s.evaluate(() => { window.__adim(40, { hiz: 5.6, kosuyor: true }, 5.6); });
    await serit('kosma-yan', 8, 3, { hiz: 5.6, kosuyor: true }, 5.6, 0, '[6.2, 0.95, 0, 0, 0.92, 0]');
    await serit('donus', 6, 10, { hiz: 2.7 }, 2.7, 1.6, '[0, 1.6, 6.4, 0, 0.92, 0]');
    // dur ve kalk
    await serit('durus', 6, 9, { hiz: 0 }, 0, 0, '[4.2, 1.2, 3.6, 0, 0.92, 0]');
    // zıplama: kalkış, tepe, iniş, sönüm (yaya.js fiziği: vy 5,4, g 15,5)
    await s.evaluate(() => {
      const k = window.__k; window.__sifirla(); window.__adim(30, { hiz: 0 });
      let vy = 5.4, y = 0, havada = true, n = 0;
      const w = Math.floor(1280 / 7);
      const zaman = [4, 10, 18, 26, 36, 44, 60];
      for (let f = 0; f <= 60; f++) {
        if (havada) { vy -= 15.5 / 60; y += vy / 60; if (y <= 0) { y = 0; havada = false; } }
        k.grup.position.y = y; k.animasyon(1 / 60, { hiz: 0, havada });
        if (zaman.includes(f)) { window.__ciz(4.2, 1.2, 2.6, 0, 1.0, 0, 24, [n * w, 0, w, 720]); n++; }
      }
    });
    await s.screenshot({ path: dosya('zipla') });
    await s.close();
  }

  if (KIP === 'oyun' || KIP === 'hepsi') {
    const s = await tar.newPage({ viewport: { width: 1280, height: 720 } });
    s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
    s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) { hata++; console.log('console', m.text().slice(0, 300)); } });
    await s.goto(`http://localhost:${PORT}/?karakter=cizim&saat=12&hava=acik&mevsim=yaz`);
    await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 120000 });
    const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
    await bekle(1200);
    await s.evaluate(() => { const b = window.__surus.bas, fx = Math.sin(b.yon), fz = Math.cos(b.yon); window.__oyun.testGit(b.x + fz * 6, b.z - fx * 6, 'yaya', b.yon); });
    await bekle(1500);
    await s.keyboard.down('KeyW'); await bekle(1500); await s.screenshot({ path: dosya('oyun-yurume') }); await s.keyboard.up('KeyW');
    await bekle(4500); await s.screenshot({ path: dosya('oyun-durma') });
    await s.keyboard.down('ShiftLeft'); await s.keyboard.down('KeyW'); await bekle(1200); await s.screenshot({ path: dosya('oyun-kosma') }); await s.keyboard.up('KeyW'); await s.keyboard.up('ShiftLeft');
    // kabinde sürücü (kollar ve eller): arabaya bin, kabin kamerası; dışarıdan sürücü
    await s.evaluate(() => { const b = window.__surus.bas; window.__oyun.testGit(b.x, b.z, 'arac', b.yon); });
    await bekle(1200);
    for (let i = 0; i < 3; i++) { await s.keyboard.press('KeyC'); await bekle(150); }
    await bekle(800); await s.screenshot({ path: dosya('oyun-kabin') });
    await s.keyboard.press('KeyC'); await bekle(500);
    await s.evaluate(() => { const su = window.__surus, fx = Math.sin(su.yon), fz = Math.cos(su.yon), lx = fz, lz = -fx; window.__oyun.fotoKamera(su.x + lx * 1.7 + fx * 0.35, su.y + 1.2, su.z + lz * 1.7 + fz * 0.35, Math.atan2(-lx, -lz), -0.1); });
    await bekle(400); await s.screenshot({ path: dosya('oyun-surucu-dis') });
    // gece
    await s.evaluate(() => window.__oyun.testGit(window.__surus.x + 4, window.__surus.z + 2, 'yaya', 0));
    await s.goto(`http://localhost:${PORT}/?karakter=cizim&saat=21.5&hava=acik&mevsim=yaz`).catch(() => {});
    await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 120000 });
    const bt2 = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt2.count()) await bt2.click({ force: true }).catch(() => {});
    await bekle(1200);
    await s.evaluate(() => { const b = window.__surus.bas, fx = Math.sin(b.yon), fz = Math.cos(b.yon); window.__oyun.testGit(b.x + fz * 6, b.z - fx * 6, 'yaya', b.yon); });
    await bekle(1500);
    await s.keyboard.down('KeyW'); await bekle(1300); await s.screenshot({ path: dosya('oyun-gece') }); await s.keyboard.up('KeyW');
    await s.close();
  }

  if (KIP === 'mobil' || KIP === 'hepsi') {
    // telefon benzetimi: yürürken FPS, eski (karakter.js) / yeni dönüşümlü
    const olc = async (eski) => {
      const c = await tar.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      const s = await c.newPage();
      const cdp = await c.newCDPSession(s); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      if (eski) await s.route(`http://localhost:${PORT}/kipler/yaya.js*`, async (r) => { const g = await (await fetch(`http://localhost:${PORT}/kipler/yaya.js`)).text(); r.fulfill({ status: 200, contentType: 'text/javascript', body: g.replace("import { oyuncuKarakteriOlustur } from '../oyuncu-karakter.js';", "import { karakterOlustur } from '../karakter.js';").replace('oyuncuKarakteriOlustur(); void tohum;', 'karakterOlustur(tohum);') }); });
      await s.goto(`http://localhost:${PORT}/?karakter=cizim&mobil&saat=12&hava=acik&mevsim=yaz&fps=0`);
      await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 });
      const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
      await bekle(6000);
      await s.evaluate(() => { const b = window.__surus.bas, fx = Math.sin(b.yon), fz = Math.cos(b.yon); window.__oyun.testGit(b.x + fz * 6, b.z - fx * 6, 'yaya', b.yon); });
      await bekle(2500);
      await s.keyboard.down('KeyW');
      const fps = await s.evaluate(() => new Promise((c) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 5000) requestAnimationFrame(f); else c(n / ((performance.now() - t0) / 1000)); }; requestAnimationFrame(f); }));
      await s.keyboard.up('KeyW');
      await c.close();
      return fps;
    };
    const sonuc = { eski: [], yeni: [] };
    for (let i = 0; i < 3; i++) { sonuc.eski.push(await olc(true)); sonuc.yeni.push(await olc(false)); }
    console.log('telefon yürürken FPS (4× yavaş işlemci):', JSON.stringify({ eski: sonuc.eski.map((v) => v.toFixed(1)), yeni: sonuc.yeni.map((v) => v.toFixed(1)) }));
  }

  await tar.close();
  console.log(hata ? `TOPLAM: ${hata} hata` : 'TOPLAM: hata yok');
} finally { sunucu.kill(); }
