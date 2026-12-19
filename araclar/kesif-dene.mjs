// Keşif 4x4 aracı (ornek/arac-kesif.js) doğrulama ve ekran görüntüsü betiği.
// Boş sahnede yönlü ışıkla çizer ve ciktilar/kesif/ altına kaydeder:
//   on-34.png, arka-34.png, yan.png, ust.png, kabin.png, camur-0.png, camur-05.png, camur-1.png
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = 8169;
const CIK = path.join(KOK, 'ciktilar', 'kesif');
fs.mkdirSync(CIK, { recursive: true });
const dosya = (ad) => path.join(CIK, `${ad}.png`);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;

const STUDYO = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Keşif 4x4 Stüdyo</title>
<style>html,body{margin:0;background:#1a1c20;overflow:hidden}</style>
<script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script></head><body>
<script type="module">
import * as THREE from 'three';
import { Sky } from '/lib/jsm/objects/Sky.js';
import { kesifAraciOlustur } from '/arac-kesif.js';

const q = new URLSearchParams(location.search);
const mobil = q.has('mobil');
const r = new THREE.WebGLRenderer({ antialias: true });
r.setPixelRatio(1); r.setSize(1280, 720);
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
document.body.appendChild(r.domElement);

const sahne = new THREE.Scene();
const kam = new THREE.PerspectiveCamera(42, 1280 / 720, 0.05, 50000);

const gok = new Sky(); gok.scale.setScalar(20000);
const u = gok.material.uniforms;
u.turbidity.value = 2.2; u.rayleigh.value = 1.2; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
const yon = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 40), THREE.MathUtils.degToRad(180 - 225));
u.sunPosition.value.copy(yon);
const pm = new THREE.PMREMGenerator(r);
const os = new THREE.Scene(); os.add(gok);
sahne.environment = pm.fromScene(os).texture;
sahne.environmentIntensity = 0.11;
sahne.add(gok);

const gunes = new THREE.DirectionalLight('#fff2dc', 3.6);
gunes.position.copy(yon).multiplyScalar(28);
gunes.castShadow = true;
gunes.shadow.mapSize.set(2048, 2048);
Object.assign(gunes.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 70 });
gunes.shadow.bias = -0.0004;
sahne.add(gunes, gunes.target);

const dolgu = new THREE.HemisphereLight('#bfd4ec', '#5a5248', 0.45);
sahne.add(dolgu);

const zem = new THREE.Mesh(
  new THREE.PlaneGeometry(160, 160),
  new THREE.MeshStandardMaterial({ color: '#5c5a55', roughness: 0.92 })
);
zem.rotation.x = -Math.PI / 2;
zem.receiveShadow = true;
sahne.add(zem);

const m = kesifAraciOlustur({ mobil, renk: q.get('renk') || '#b5541c' });
m.tekerlerAyarla([m.R, m.R, m.R, m.R], [0, 0, 0, 0], 0.18, -0.45);
sahne.add(m.grup);
window.__m = m;

window.__say = () => {
  let ucgen = 0, cizim = 0;
  const parca = {};
  m.grup.updateMatrixWorld(true);
  const kutu = new THREE.Box3().setFromObject(m.grup);
  const olcu = new THREE.Vector3(); kutu.getSize(olcu);
  m.grup.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    let v = o.visible;
    for (let p = o.parent; p; p = p.parent) v = v && p.visible;
    if (!v) return;
    const g = o.geometry;
    const n = g.index ? g.index.count : (g.attributes.position?.count ?? 0);
    if (!n) return;
    cizim++;
    const uS = (n / 3) * (o.isInstancedMesh ? o.count : 1);
    ucgen += uS;
    parca[o.name || o.type] = (parca[o.name || o.type] ?? 0) + Math.round(uS);
  });
  return {
    cizim,
    ucgen: Math.round(ucgen),
    boyut: [Number(olcu.x.toFixed(2)), Number(olcu.y.toFixed(2)), Number(olcu.z.toFixed(2))],
    parca,
  };
};

window.__ciz = (x, y, z, bx, by, bz, fov = 42) => {
  kam.fov = fov; kam.updateProjectionMatrix();
  kam.position.set(x, y, z); kam.lookAt(bx, by, bz);
  r.render(sahne, kam); r.render(sahne, kam);
  return r.info.render;
};

window.__kir = (c, t = 0) => { m.kirAyarla(c, t); };
window.__kabin = (acik) => {
  m.icGorunum(acik);
  m.grup.updateMatrixWorld(true);
  if (acik) {
    m.ibreler?.vites?.(2); m.ibreler?.devir?.(2400); m.ibreler?.hiz?.(42);
    m.tekerlerAyarla([m.R, m.R, m.R, m.R], [0, 0, 0, 0], 0.14, -0.35);
  }
  const g = m.kabinGoz(new THREE.Vector3());
  const b = m.kabinBak(new THREE.Vector3(), 0, -0.04);
  return { g: [g.x, g.y, g.z], b: [b.x, b.y, b.z] };
};
window.__hazir = true;
</script></body></html>`;

try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {}
    await bekle(120);
  }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });

  for (const [etiket, sorgu] of [['masaustu', ''], ['mobil', 'mobil']]) {
    const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
    s.on('pageerror', (e) => { hata++; console.log('pageerror:', e.message); });
    s.on('console', (m) => { if (m.type() === 'error') { hata++; console.log('console error:', m.text().slice(0, 300)); } });
    await s.route(`http://localhost:${PORT}/__kesif.html*`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: STUDYO }));
    await s.goto(`http://localhost:${PORT}/__kesif.html?${sorgu}`);
    await s.waitForFunction(() => window.__hazir, null, { timeout: 60000 });
    await bekle(700); // varlik.js CC0 dokularının (lastik_dis, camur_renk, camur_sicrama, boya_pul_normal) yüklenmesini bekle
    await s.evaluate(() => window.__ciz(4.8, 1.85, 6.2, 0, 0.95, 0.1));
    const sy = await s.evaluate(() => window.__say());
    console.log(`${etiket.padEnd(10)} -> ${sy.cizim} çizim, ${sy.ucgen} üçgen, boyut(en,yük,boy)=${JSON.stringify(sy.boyut)} · ${JSON.stringify(sy.parca)}`);
    if (etiket === 'masaustu' && sy.cizim > 12) {
      hata++;
      console.log(`HATA: masaüstü çizim sayısı 12 sınırını aştı (${sy.cizim})!`);
    }

    if (etiket === 'masaustu') {
      const bakislar = [
        ['on-34', [4.7, 1.85, 6.1, 0, 0.98, 0.10, 40]],
        ['arka-34', [-4.8, 1.95, -6.1, 0, 1.02, -0.15, 40]],
        ['yan', [8.2, 1.18, 0.0, 0, 1.02, 0.0, 38]],
        ['ust', [0.02, 9.2, 0.0, 0, 0.4, 0.0, 40]],
      ];
      for (const [ad, prm] of bakislar) {
        await s.evaluate((q) => window.__ciz(...q), prm);
        await s.screenshot({ path: dosya(ad) });
      }

      // Kabin içi görünümü
      const kb = await s.evaluate(() => window.__kabin(true));
      const syKabin = await s.evaluate(() => window.__say());
      console.log(`kabin içi  -> ${syKabin.cizim} çizim, ${syKabin.ucgen} üçgen`);
      await s.evaluate(({ g, b }) => window.__ciz(g[0], g[1], g[2], b[0], b[1], b[2], 74), kb);
      await s.screenshot({ path: dosya('kabin') });
      await s.evaluate(() => window.__kabin(false));

      // Çamur 0 / 0,5 / 1 (ön-yan ¾ açısından kapı altları, çamurluk lekeleri ve lastikler net görünsün)
      for (const [ad, cVal, tVal] of [['camur-0', 0.0, 0.0], ['camur-05', 0.5, 0.18], ['camur-1', 1.0, 0.32]]) {
        await s.evaluate(([c, t]) => window.__kir(c, t), [cVal, tVal]);
        await s.evaluate(() => window.__ciz(4.5, 1.55, 5.4, 0, 0.88, -0.05, 40));
        await s.screenshot({ path: dosya(ad) });
      }
    }
    await s.close();
  }
  await tarayici.close();
} finally {
  sunucu.kill();
}
console.log(hata ? `TOPLAM ${hata} hata` : 'TOPLAM: hata yok');
process.exit(hata ? 1 : 0);
