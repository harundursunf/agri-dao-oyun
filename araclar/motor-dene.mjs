// Süper sport motosiklet (ornek/arac-motor.js) görüntü ve ölçüm betiği (bu bilgisayardaki Edge).
// Kullanım: node araclar/motor-dene.mjs [kip] [etiket]
//   kip: onizleme (stüdyo: dış görünüşler, gece, sürücü gözü, yatış; üçgen/çizim sayımı) · oyun (kasabada sürüş) · hepsi
//        · el (ellerin elciğe oturuşu, bütün motosikletler: node araclar/motor-dene.mjs el <etiket> <duruşlar> [motor,enduro,hiper])
//          duruşlar: duz,dur,kirik,kirik2,sag,sol,hizli,goz → ciktilar/motor/<etiket>-el-<tür>-<duruş>.jpg; KISI=anayaz, EK=mobil
//   etiket: dosya adlarının önüne → ciktilar/motor/<etiket>-<ad>.png
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8163);
const KIP = process.argv[2] ?? 'hepsi', ETIKET = process.argv[3] ?? '';
const SADECE = process.argv[4] ?? ''; // virgüllü görüntü adları (boşsa hepsi)
const TUR = process.env.MOTOR_TUR ?? 'motor'; // motor | enduro
const CIK = path.join(KOK, 'ciktilar', 'motor'); fs.mkdirSync(CIK, { recursive: true });
const dosya = (ad) => path.join(CIK, `${ETIKET ? ETIKET + '-' : ''}${ad}.png`);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;

const STUDYO = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Motor stüdyo</title>
<style>html,body{margin:0;background:#111;overflow:hidden}</style>
<script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script></head><body>
<script type="module">
import * as THREE from 'three';
import { Sky } from '/lib/jsm/objects/Sky.js';
import { motorOlustur } from '/arac-motor.js';
import { enduroOlustur } from '/arac-enduro.js';
import { hiperOlustur } from '/arac-hiper.js';
import { nakedOlustur } from '/arac-naked.js';
import { karakterMevsimi } from '/glb-karakter.js';
const q = new URLSearchParams(location.search);
const r = new THREE.WebGLRenderer({ antialias: true });
r.setPixelRatio(1); r.setSize(1280, 720); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
document.body.appendChild(r.domElement);
const sahne = new THREE.Scene();
const kam = new THREE.PerspectiveCamera(40, 1280 / 720, 0.03, 900000);
const gok = new Sky(); gok.scale.setScalar(450000);
const u = gok.material.uniforms; u.turbidity.value = 2.4; u.rayleigh.value = 1.3; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
const yon = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 40), THREE.MathUtils.degToRad(180 - 228));
u.sunPosition.value.copy(yon);
const pm = new THREE.PMREMGenerator(r); const os = new THREE.Scene(); os.add(gok);
sahne.environment = pm.fromScene(os).texture; sahne.environmentIntensity = 0.1; sahne.add(gok);
const gunes = new THREE.DirectionalLight('#fff0d8', 3.4); gunes.position.copy(yon).multiplyScalar(20); gunes.castShadow = true;
gunes.shadow.mapSize.set(2048, 2048); Object.assign(gunes.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 60 }); gunes.shadow.bias = -0.0003;
sahne.add(gunes, gunes.target);
const zem = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#55575b', roughness: 0.92 }));
zem.rotation.x = -Math.PI / 2; zem.receiveShadow = true; sahne.add(zem);
for (let i = -6; i < 6; i++) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 2.4), new THREE.MeshStandardMaterial({ color: '#e8e8e0', roughness: 0.8 })); c.rotation.x = -Math.PI / 2; c.position.set(-2.2, 0.003, i * 6); sahne.add(c); }
const duvar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4, 60), new THREE.MeshStandardMaterial({ color: '#efede6', roughness: 0.8 })); duvar.position.set(4.6, 2, 0); duvar.castShadow = duvar.receiveShadow = true; sahne.add(duvar);
const say = (m) => { let ucgen = 0, cizim = 0; const parca = {}; m.grup.updateMatrixWorld(true); m.grup.traverse((o) => { if (!o.isMesh || !o.visible) return; let v = o.visible; for (let p = o.parent; p; p = p.parent) v = v && p.visible; if (!v) return; const g = o.geometry; const n = g.index ? g.index.count : g.attributes.position?.count ?? 0; if (!n) return; cizim++; const u = (n / 3) * (o.isInstancedMesh ? o.count : 1); ucgen += u; parca[o.name || o.type] = (parca[o.name || o.type] ?? 0) + Math.round(u); }); return { ucgen: Math.round(ucgen), cizim, parca }; };
const t0 = performance.now();
const m = ({ enduro: enduroOlustur, hiper: hiperOlustur, naked: nakedOlustur }[q.get('tur')] ?? motorOlustur)({ mobil: q.has('mobil'), ...(q.has('sade') ? { ic: false } : {}), ...(q.get('renk') ? { renk: q.get('renk') } : {}) });
window.__kurMs = performance.now() - t0;
sahne.add(m.grup); window.__m = m;
m.lambalar({ far: 0 });
window.__say = () => say(m);
// sür: hız (m/s), dönüş hızı (rad/s), direksiyon; birkaç adım güncelle
window.__sur = (hiz, yaw, dir = 0, n = 60) => { for (let i = 0; i < n; i++) m.guncelle?.(1 / 60, { hiz, yawHiz: yaw, dir, yatis: 0, ivmeSon: 0, rpm: 3000 + hiz * 120, vites: 3 }); m.ibreler?.hiz?.(Math.abs(hiz) * 3.6); m.ibreler?.devir?.(3000 + hiz * 120); m.ibreler?.vites?.(hiz > 1 ? 3 : 0); m.guncelle?.(0.2, { hiz, yawHiz: yaw, dir, yatis: 0, ivmeSon: 0 }); };
window.__park = () => { for (let i = 0; i < 8; i++) r.render(sahne, kam); };
window.__ciz = (x, y, z, bx, by, bz, fov = 40) => { kam.fov = fov; kam.updateProjectionMatrix(); kam.position.set(x, y, z); kam.lookAt(bx, by, bz); r.render(sahne, kam); r.render(sahne, kam); return r.info.render; };
window.__gece = (acik) => {
  sahne.environmentIntensity = acik ? 0.02 : 0.1; gunes.intensity = acik ? 0.06 : 3.4; gunes.color.set(acik ? '#9fb6e8' : '#fff0d8');
  r.toneMappingExposure = acik ? 1.6 : 1.0; gok.visible = !acik; sahne.background = acik ? new THREE.Color('#05070c') : null;
  m.lambalar(acik ? { far: 1, stop: true, ic: true, sinyal: 1, sinyalYanik: true } : { far: 0 });
};
window.__goz = () => { m.icGorunum?.(true); m.grup.updateMatrixWorld(true); const g = m.kabinGoz(new THREE.Vector3()); return [g.x, g.y, g.z]; };
if (q.get('kisi') === 'anayaz') karakterMevsimi('yaz');
// ellerin yakın çekimi: iki elcik için dört yönden (dış, üst, ön, arka) ve genel görünüş, tek karede
window.__el = (durus) => {
  const D = { duz: [8, 0, 0], dur: [0, 0, 0], kirik: [0, 0, 0.44], kirik2: [0, 0, -0.44], sag: [16, -0.55, 0], sol: [16, 0.55, 0], hizli: [45, 0, 0], goz: [14, 0, 0] }[durus];
  m.icGorunum?.(false); window.__elOlc = {}; window.__sur(D[0], D[1], D[2], 120); if (durus === 'goz') m.icGorunum?.(true);
  m.grup.updateMatrixWorld(true);
  const W = 1920, H = 1080; if (r.domElement.width !== W) { r.setSize(W, H); r.setScissorTest(true); }
  const kare = (i, x, y, z, bx, by, bz, fov) => { m.guncelle(1e-6, { hiz: D[0], yawHiz: D[1], dir: D[2], yatis: 0, ivmeSon: 0 }); /* park duruşuna geçmesin */ const w = W / 4, h = H / 3, sx = (i % 4) * w, sy = H - h * (Math.floor(i / 4) + 1); r.setViewport(sx, sy, w, h); r.setScissor(sx, sy, w, h); kam.aspect = w / h; kam.fov = fov; kam.updateProjectionMatrix(); kam.position.set(x, y, z); kam.lookAt(bx, by, bz); r.render(sahne, kam); };
  const p = new THREE.Vector3();
  if (durus === 'goz') {
    const g = m.kabinGoz(new THREE.Vector3()); let i = 0;
    /* oyundaki bakış sınırları: 66°, 0,155 rad aşağı; fareyle en çok ~0,7 rad aşağı */
    for (const [yan, dus] of [[0, 0.155], [0, 0.45], [0, 0.7], [0, 1.0], [0.5, 0.7], [-0.5, 0.7], [1, 0.7], [-1, 0.7], [1, 0.2], [-1, 0.2], [2, 0.3], [-2, 0.3]]) { const c = Math.cos(dus); kare(i++, g.x, g.y, g.z, g.x + Math.sin(yan) * c, g.y - Math.sin(dus), g.z + Math.cos(yan) * c, 66); }
  } else m.elcikler.forEach((o, i) => {
    o.getWorldPosition(p); const s = i ? -1 : 1, k = i * 4;
    [[0.42, 0.06, 0.02], [0.05, 0.42, -0.06], [0.12, 0.1, 0.42], [0.06, 0.16, -0.42]].forEach((v, j) => kare(k + j, p.x + s * v[0], p.y + v[1], p.z + v[2], p.x, p.y, p.z, 34));
  });
  if (durus !== 'goz') { kare(8, 2.2, 1.1, 1.6, 0, 0.8, 0, 34); kare(9, 0, 1.0, 2.8, 0, 0.85, 0, 30); kare(10, 2.7, 0.9, 0, 0, 0.8, 0, 34); kare(11, -1.6, 1.3, -1.6, 0, 0.85, 0.1, 34); }
  return JSON.stringify(window.__elOlc);
};
window.__hazir = true;
</script></body></html>`;

try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const iste = (ad) => !SADECE || SADECE.split(',').includes(ad);

  if (KIP === 'el') {
    const s = await tarayici.newPage({ viewport: { width: 1920, height: 1080 } });
    s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
    s.on('console', (m) => { if (m.type() === 'error') { hata++; console.log('console', m.text().slice(0, 300)); } });
    await s.route(`http://localhost:${PORT}/__motor.html*`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: STUDYO }));
    for (const tur of (process.argv[5] ?? 'motor,enduro,hiper,naked').split(',')) {
      await s.goto(`http://localhost:${PORT}/__motor.html?tur=${tur}&kisi=${process.env.KISI ?? ''}&${process.env.EK ?? ''}`);
      await s.waitForFunction(() => window.__hazir, null, { timeout: 60000 });
      for (let i = 0; i < 80; i++) { if (await s.evaluate(() => { window.__sur(8, 0, 0, 1); return !!window.__m.grup.getObjectByName('motor_kask'); })) break; await bekle(250); }
      for (const d of (SADECE || 'duz').split(',')) {
        const o = await s.evaluate((d) => window.__el(d), d);
        await s.screenshot({ path: dosya(`el-${tur}-${d}`).replace('.png', '.jpg'), type: 'jpeg', quality: 88 });
        console.log(tur, d, o);
      }
    }
    await s.close();
  }

  if (KIP === 'onizleme' || KIP === 'hepsi') {
    for (const [tag, ek] of [['masa', ''], ['mobil', 'mobil'], ['sade', 'sade']]) {
      if (SADECE && tag !== 'masa') continue;
      const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
      s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
      s.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { if (m.type() === 'error') hata++; console.log('console', m.type(), m.text().slice(0, 300)); } });
      await s.route(`http://localhost:${PORT}/__motor.html*`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: STUDYO }));
      await s.goto(`http://localhost:${PORT}/__motor.html?tur=${TUR}&${ek}`);
      await s.waitForFunction(() => window.__hazir, null, { timeout: 60000 });
      await s.evaluate(() => window.__ciz(3, 1.2, 3, 0, 0.5, 0)); await bekle(200);
      const sy = await s.evaluate(() => window.__say());
      const ms = await s.evaluate(() => window.__kurMs);
      console.log(`${tag.padEnd(6)} kurulum ${ms.toFixed(0)} ms · ${sy.cizim} çizim, ${sy.ucgen} üçgen · ${JSON.stringify(sy.parca)}`);
      const k = tag === 'masa' ? '' : tag + '-';
      // sürüş duruşu (dik) — park duruşu ayrıca
      await s.evaluate(() => window.__sur(0.0, 0, 0, 5));
      await s.evaluate(() => window.__sur(8, 0, 0, 30));
      if (tag !== 'sade') { for (let i = 0; i < 40; i++) { await bekle(250); if (await s.evaluate(() => { window.__sur(8, 0, 0, 1); return !!window.__m.grup.getObjectByName('motor_kask'); })) break; } }
      const goruntuler = tag !== 'masa' ? [['on-34', [2.3, 1.0, 2.6, 0, 0.6, 0.1]], ['arka-34', [-2.2, 1.1, -2.6, 0, 0.6, -0.1]]] : [
        ['on-34', [2.3, 1.0, 2.6, 0, 0.6, 0.1]],
        ['arka-34', [-2.2, 1.1, -2.6, 0, 0.6, -0.1]],
        ['yan', [3.6, 0.7, 0.0, 0, 0.6, 0.0, 36]],
        ['yan-sag', [-3.6, 0.7, 0.0, 0, 0.6, 0.0, 36]],
        ['on', [0.0, 0.85, 3.4, 0, 0.62, 0, 30]],
        ['arka', [0.0, 0.95, -3.4, 0, 0.62, 0, 30]],
        ['ust', [0.01, 4.0, 0.0, 0, 0, 0.0, 40]],
        ['on-yakin', [0.9, 1.0, 1.9, 0.05, 0.75, 0.75, 38]],
        ['teker', [1.2, 0.45, 1.3, 0.0, 0.32, 0.7, 36]],
        ['arka-yakin', [-1.0, 0.8, -1.6, -0.05, 0.6, -0.65, 40]],
        ['alt-on', [0.8, 0.25, 1.9, 0, 0.35, 0.3, 40]],
      ];
      for (const [ad, a] of goruntuler) { if (!iste(ad)) continue; await s.evaluate(() => window.__sur(8, 0, 0, 2)); await s.evaluate((q) => window.__ciz(...q), a); await s.screenshot({ path: dosya(`studyo-${k}${ad}`) }); }
      if (tag === 'masa') {
        if (iste('yatis')) { await s.evaluate(() => window.__sur(16, 0.9, 0.1, 90)); await s.evaluate(() => window.__ciz(0.0, 0.9, 3.6, 0, 0.55, 0, 34)); await s.screenshot({ path: dosya('studyo-yatis-on') });
          await s.evaluate(() => window.__ciz(2.6, 0.9, 2.4, 0, 0.55, 0, 36)); await s.screenshot({ path: dosya('studyo-yatis-34') }); }
        if (iste('dur')) { await s.evaluate(() => window.__sur(0, 0, 0.6, 90)); await s.evaluate(() => window.__ciz(1.8, 1.4, 2.4, 0, 0.6, 0.2, 38)); await s.screenshot({ path: dosya('studyo-dur-direksiyon') }); }
        if (iste('park')) { await s.evaluate(() => window.__park()); await s.evaluate(() => window.__ciz(2.4, 1.1, 2.2, 0, 0.55, 0, 38)); await s.screenshot({ path: dosya('studyo-park') });
          await s.evaluate(() => window.__ciz(0.0, 0.9, -3.4, 0, 0.5, 0, 34)); await s.screenshot({ path: dosya('studyo-park-arka') }); }
        if (iste('goz')) { await s.evaluate(() => window.__sur(14, 0, 0, 40)); const g = await s.evaluate(() => window.__goz());
          await s.evaluate((g) => window.__ciz(g[0], g[1], g[2], g[0], g[1] - 0.16, g[2] + 1, 74), g); await s.screenshot({ path: dosya('studyo-goz') }); }
        if (iste('gece')) { await s.evaluate(() => window.__sur(8, 0, 0, 30)); await s.evaluate(() => window.__gece(true));
          await s.evaluate(() => window.__ciz(2.1, 0.95, 2.8, 0, 0.7, 0.3)); await s.screenshot({ path: dosya('studyo-gece-on') });
          await s.evaluate(() => window.__ciz(-2.0, 1.0, -2.8, 0, 0.7, -0.3)); await s.screenshot({ path: dosya('studyo-gece-arka') }); }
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
    const ok = await s.evaluate((t) => window.__garaj.aracUygula(t), TUR);
    if (!ok) hatalar.push(`aracUygula(${TUR}) başarısız`);
    await bekle(1200);
    await s.screenshot({ path: dosya('oyun-dur') });
    await s.keyboard.down('KeyW'); await bekle(2200);
    await s.screenshot({ path: dosya('oyun-takip') });
    await s.keyboard.down('KeyA'); await bekle(700);
    await s.screenshot({ path: dosya('oyun-viraj') });
    await s.keyboard.up('KeyA'); await s.keyboard.up('KeyW');
    await bekle(900);
    for (let i = 0; i < 3; i++) { await s.keyboard.press('KeyC'); await bekle(150); }
    await s.keyboard.down('KeyW'); await bekle(1500);
    await s.screenshot({ path: dosya('oyun-kask') });
    await s.keyboard.down('KeyD'); await bekle(700);
    await s.screenshot({ path: dosya('oyun-kask-viraj') });
    await s.keyboard.up('KeyD'); await s.keyboard.up('KeyW');
    await s.keyboard.press('KeyC'); await bekle(1500);
    await s.screenshot({ path: dosya('oyun-durus') });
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
