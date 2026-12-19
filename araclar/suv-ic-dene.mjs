// Lüks SUV fotoğraf dokulu iç mekân, gerçekçi direksiyon, kabinde ellerin/kolların gizlenmesi ve kokpit ekran Z sınırı
// doğrulama betiği (#116 ve #117).
// Kullanım:
//   node araclar/suv-ic-dene.mjs --once   -> ciktilar/suv-ic/once-*.png (temel görüntüler)
//   node araclar/suv-ic-dene.mjs          -> ciktilar/suv-ic/*.png + tüm çizim, el gizleme ve ekran Z sınırı denetimleri
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ONCE = process.argv.includes('--once');
const ON_EK = ONCE ? 'once-' : '';
const KOK = 'C:/agridaoyun', PORT = 8171;
const CIK = path.join(KOK, 'ciktilar', 'suv-ic');
fs.mkdirSync(CIK, { recursive: true });
const dosya = (ad) => path.join(CIK, `${ON_EK}${ad}.png`);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;

const STUDYO = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Kabin & Lüks SUV İç Stüdyo</title>
<style>html,body{margin:0;background:#15171b;overflow:hidden}</style>
<script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script></head><body>
<script type="module">
import * as THREE from 'three';
import { Sky } from '/lib/jsm/objects/Sky.js';
import { suvOlustur } from '/arac-suv.js';
import { kesifAraciOlustur } from '/arac-kesif.js';
import { sedanOlustur } from '/arac-sedan.js';
import { sportifOlustur } from '/arac-sportif.js';
import { varlikAyarla } from '/varlik.js';

const q = new URLSearchParams(location.search);
const mobil = q.has('mobil');
const tur = q.get('tur') || 'suv';
varlikAyarla({ mobil });

const r = new THREE.WebGLRenderer({ antialias: true });
r.setPixelRatio(1); r.setSize(1280, 720);
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.08;
document.body.appendChild(r.domElement);

const sahne = new THREE.Scene();
const kam = new THREE.PerspectiveCamera(68, 1280 / 720, 0.03, 50000);

const gok = new Sky(); gok.scale.setScalar(20000);
const u = gok.material.uniforms;
u.turbidity.value = 2.2; u.rayleigh.value = 1.2; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
const yon = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 42), THREE.MathUtils.degToRad(180 - 210));
u.sunPosition.value.copy(yon);
const pm = new THREE.PMREMGenerator(r);
const os = new THREE.Scene(); os.add(gok);
const gunduzEnv = pm.fromScene(os).texture;
sahne.environment = gunduzEnv;
sahne.environmentIntensity = 0.16;
sahne.add(gok);

const gunes = new THREE.DirectionalLight('#fff3e0', 3.4);
gunes.position.copy(yon).multiplyScalar(26);
gunes.castShadow = true;
gunes.shadow.mapSize.set(2048, 2048);
Object.assign(gunes.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 60 });
gunes.shadow.bias = -0.0003;
sahne.add(gunes, gunes.target);

const dolgu = new THREE.HemisphereLight('#d6e4f5', '#6e655c', 0.65);
sahne.add(dolgu);
// Kabin içi yumuşak dolgu (pencereden giren doğal gün ışığını taklit eder, gece kipinde kısılır)
const kabinIsik = new THREE.PointLight('#fff6ea', 0.65, 4.5, 1.4);
kabinIsik.position.set(0.0, 1.38, -0.15);
sahne.add(kabinIsik);

const zem = new THREE.Mesh(
  new THREE.PlaneGeometry(160, 160),
  new THREE.MeshStandardMaterial({ color: '#4c4b47', roughness: 0.92 })
);
zem.rotation.x = -Math.PI / 2;
zem.receiveShadow = true;
sahne.add(zem);

let m;
if (tur === 'suv') m = suvOlustur({ mobil, renk: '#5b463a' });
else if (tur === 'kesif') m = kesifAraciOlustur({ mobil, renk: '#b5541c' });
else if (tur === 'sedan') m = sedanOlustur({ mobil, renk: '#2f4b6e' });
else m = sportifOlustur({ mobil, renk: '#c81d25' });
sahne.add(m.grup);
window.__m = m;

window.__gece = (acik) => {
  if (acik) {
    gok.visible = false;
    sahne.background = new THREE.Color('#05070c');
    sahne.environmentIntensity = 0.015;
    gunes.intensity = 0.04;
    dolgu.intensity = 0.05;
    kabinIsik.color.set('#ffd7a3');
    kabinIsik.intensity = 0.22;
    r.toneMappingExposure = 1.25;
    m.lambalar?.({ far: 1, stop: false, ic: true });
    m.farlar?.(true);
  } else {
    gok.visible = true;
    sahne.background = null;
    sahne.environmentIntensity = 0.16;
    gunes.intensity = 3.4;
    dolgu.intensity = 0.65;
    kabinIsik.color.set('#fff6ea');
    kabinIsik.intensity = 0.65;
    r.toneMappingExposure = 1.08;
    m.lambalar?.({ far: 0, stop: false, ic: false });
    m.farlar?.(false);
  }
};

window.__kabin = (acik) => {
  m.icGorunum?.(acik);
  if (m.direksiyon) m.direksiyon.rotation.z = acik ? 0.18 : 0.22;
  m.ibreler?.vites?.(3);
  m.ibreler?.devir?.(2600);
  m.ibreler?.hiz?.(68);
  m.kollariGuncelle?.();
  m.grup.updateMatrixWorld(true);
  const g = m.kabinGoz(new THREE.Vector3());
  return [g.x, g.y, g.z];
};

window.__denetim = (zCamAlt) => {
  m.grup.updateMatrixWorld(true);
  const ters = new THREE.Matrix4().copy(m.grup.matrixWorld).invert();
  let cizim = 0, ucgen = 0;
  const gorunenler = [];
  let ekranKutu = null;
  const v = new THREE.Vector3();
  m.grup.traverse((o) => {
    if (!o.isMesh) return;
    let vis = o.visible;
    for (let p = o.parent; p; p = p.parent) vis = vis && p.visible;
    if (o.name === 'kokpit_ekranlar') {
      const pos = o.geometry.attributes.position;
      const b = new THREE.Box3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).applyMatrix4(ters);
        b.expandByPoint(v);
      }
      ekranKutu = { minZ: +b.min.z.toFixed(3), maxZ: +b.max.z.toFixed(3), minY: +b.min.y.toFixed(3), maxY: +b.max.y.toFixed(3) };
    }
    if (!vis) return;
    const g = o.geometry;
    const n = g.index ? g.index.count : (g.attributes.position?.count ?? 0);
    if (!n) return;
    cizim += Array.isArray(o.material) ? o.material.length : 1;
    ucgen += (n / 3) * (o.isInstancedMesh ? o.count : 1);
    gorunenler.push(o.name || o.type);
  });
  // GLB sürücü kolları kontrolü (varsa upperarm kemiklerinin ölçeği / konumu)
  let glbKolGorunur = false;
  m.grup.traverse((o) => {
    if (o.isSkinnedMesh && o.visible) {
      let vis = o.visible;
      for (let p = o.parent; p; p = p.parent) vis = vis && p.visible;
      if (!vis) return;
      const ua = o.skeleton?.bones?.find((b) => b.name === 'upperarm_l');
      if (ua && ua.scale.x > 0.01) glbKolGorunur = true;
    }
  });
  return {
    cizim,
    ucgen: Math.round(ucgen),
    gorunenler,
    ellerGorunur: gorunenler.includes('surucu_eller') || gorunenler.includes('surucu_onkol') || gorunenler.includes('surucu_govde') || glbKolGorunur,
    ekranKutu,
    ekranTamam: !ekranKutu || ekranKutu.maxZ <= zCamAlt - 0.05,
  };
};

window.__ciz = (x, y, z, bx, by, bz, fov = 68) => {
  kam.fov = fov; kam.updateProjectionMatrix();
  kam.position.set(x, y, z); kam.lookAt(bx, by, bz);
  m.kollariGuncelle?.();
  r.render(sahne, kam); r.render(sahne, kam);
};

window.__hazir = true;
</script></body></html>`;

try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {}
    await bekle(120);
  }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });

  async function sayfaAc(sorgu) {
    const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
    s.on('pageerror', (e) => { hata++; console.log('pageerror:', e.message); });
    s.on('console', (m) => { if (m.type() === 'error') { hata++; console.log('console error:', m.text().slice(0, 300)); } });
    await s.route(`http://localhost:${PORT}/__suvic.html*`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: STUDYO }));
    await s.goto(`http://localhost:${PORT}/__suvic.html?${sorgu}`);
    await s.waitForFunction(() => window.__hazir, null, { timeout: 60000 });
    await bekle(950); // CC0 dokuların ve GLB sürücünün yüklenmesini bekle
    return s;
  }

  // 1) LÜKS SUV (masaüstü + mobil çizim denetimi + 5 açı görüntüsü)
  {
    const s = await sayfaAc('tur=suv&karakter=cizim');
    await s.evaluate(() => window.__ciz(3.8, 1.55, 4.6, 0, 0.85, 0));
    const dis = await s.evaluate(() => window.__denetim(0.80));
    console.log(`SUV dış    -> ${dis.cizim} çizim, ${dis.ucgen} üçgen, eller=${dis.ellerGorunur}, ekran=${JSON.stringify(dis.ekranKutu)}`);
    if (!ONCE) {
      // 12: iç mekân fotoğraf dokulu ayrı çizim (suv_ic)
      if (dis.cizim > 12) { hata++; console.log(`HATA: SUV dış çizim sayısı > 12 (${dis.cizim})`); }
      if (!dis.ellerGorunur) { hata++; console.log('HATA: Dış kamerada sürücü elleri görünmeliydi!'); }
      if (!dis.ekranTamam) { hata++; console.log('HATA: SUV kokpit ekranı ön cam tabanına çok yakın:', dis.ekranKutu); }
      await s.evaluate(() => window.__ciz(1.65, 1.42, 1.45, 0.25, 1.05, -0.05, 42));
      await s.screenshot({ path: dosya('suv-dis-surucu') });
    }

    const goz = await s.evaluate(() => window.__kabin(true));
    await s.evaluate(([gx, gy, gz]) => window.__ciz(gx, gy, gz, gx - 0.12, gy - 0.16, gz + 0.90, 72), goz);
    const icD = await s.evaluate(() => window.__denetim(0.80));
    console.log(`SUV kabin  -> ${icD.cizim} çizim, ${icD.ucgen} üçgen, eller=${icD.ellerGorunur}, görünen=${JSON.stringify(icD.gorunenler)}`);
    if (!ONCE && icD.ellerGorunur) { hata++; console.log('HATA: SUV kabin kamerasında eller/kollar görünüyor!'); }
    await s.screenshot({ path: dosya('kabin') });

    // Yakın direksiyon + torpido çekimi
    await s.evaluate(([gx, gy, gz]) => window.__ciz(gx - 0.03, gy - 0.08, gz + 0.12, gx - 0.04, gy - 0.28, gz + 0.72, 54), goz);
    await s.screenshot({ path: dosya('direksiyon') });

    // Sağ ön yolcu koltuğundan çapraz (direksiyon, ceviz ahşap şerit, orta konsol, krem deri sürücü koltuğu)
    await s.evaluate(() => window.__ciz(-0.44, 1.33, -0.22, 0.26, 0.96, 0.36, 68));
    await s.screenshot({ path: dosya('capraz') });

    // Arka sıradan öne ve arka koltuklara bakış (ön sıra + arka 60/40 delikli krem deri koltuklar)
    await s.evaluate(() => window.__ciz(-0.08, 1.34, -1.32, 0.05, 0.96, 0.25, 74));
    await s.screenshot({ path: dosya('arka-sira') });

    // Gece (ortam ışığı, ışıklı direksiyon düğmeleri, ekranlar, sıcak aydınlatma)
    await s.evaluate(() => window.__gece(true));
    await s.evaluate(([gx, gy, gz]) => window.__ciz(gx, gy, gz, gx - 0.14, gy - 0.17, gz + 0.90, 72), goz);
    await s.screenshot({ path: dosya('gece') });
    await s.close();
  }

  // 1b) LÜKS SUV GLB sürücü (makehuman) ile kabinde kolların gizlendiğini ve dışta göründüğünü doğrula
  if (!ONCE) {
    const s = await sayfaAc('tur=suv&karakter=makehuman');
    const goz = await s.evaluate(() => window.__kabin(true));
    await s.evaluate(([gx, gy, gz]) => window.__ciz(gx, gy, gz, gx - 0.10, gy - 0.16, gz + 0.90, 72), goz);
    const glbIc = await s.evaluate(() => window.__denetim(0.80));
    console.log(`SUV GLB iç -> eller/kollar=${glbIc.ellerGorunur}`);
    if (glbIc.ellerGorunur) { hata++; console.log('HATA: GLB sürücünün kolları kabinde görünüyor!'); }
    await s.screenshot({ path: dosya('kabin-glb') });

    // Mobil 512 doku kontrolü
    const sm = await sayfaAc('tur=suv&mobil=1&karakter=cizim');
    await sm.evaluate(() => window.__kabin(true));
    await sm.evaluate(() => window.__ciz(0.38, 1.40, -0.30, 0.26, 1.24, 0.60, 72));
    const mobD = await sm.evaluate(() => window.__denetim(0.80));
    console.log(`SUV mobil  -> ${mobD.cizim} çizim, ${mobD.ucgen} üçgen`);
    await sm.close();
    await s.close();
  }

  // 2) 4x4 KEŞİF ARACI: kabinde ellerin görünmemesi (#116.1) + orta ekranın camın dışına taşmaması (#117: Z_CAM_ON = 0.92)
  {
    const s = await sayfaAc('tur=kesif&karakter=cizim');
    const goz = await s.evaluate(() => window.__kabin(true));
    await s.evaluate(([gx, gy, gz]) => window.__ciz(gx, gy, gz, gx - 0.10, gy - 0.15, gz + 0.95, 74), goz);
    const dK = await s.evaluate(() => window.__denetim(0.92));
    console.log(`4x4 kabin  -> ${dK.cizim} çizim, eller=${dK.ellerGorunur}, ekran=${JSON.stringify(dK.ekranKutu)}, ekranTamam=${dK.ekranTamam}`);
    if (!ONCE) {
      if (dK.ellerGorunur) { hata++; console.log('HATA: 4x4 kabininde eller görünüyor!'); }
      if (!dK.ekranTamam) { hata++; console.log('HATA: 4x4 ekranı ön cam tabanı 0.92\'nin en az 5 cm gerisinde değil:', dK.ekranKutu); }
    }
    await s.screenshot({ path: dosya('kesif-kabin') });
    // Ön cam dışından silecek dibine bakış (#117: silecek-05 açısı, kaputta koyu ekran kutusu olmamalı!)
    await s.evaluate(() => window.__kabin(false));
    await s.evaluate(() => window.__ciz(0.55, 1.68, 2.35, 0.10, 1.46, 0.72, 38));
    await s.screenshot({ path: dosya('kesif-ekran-dis') });
    await s.close();
  }

  // 3) SEDAN (geleneksel arac-ic.js kokpiti): kabinde ellerin görünmemesi + yeni gerçekçi direksiyon (#116.1, #116.2)
  {
    const s = await sayfaAc('tur=sedan&karakter=cizim');
    const goz = await s.evaluate(() => window.__kabin(true));
    await s.evaluate(([gx, gy, gz]) => window.__ciz(gx, gy, gz, gx - 0.08, gy - 0.15, gz + 0.90, 72), goz);
    const dS = await s.evaluate(() => window.__denetim(0.85));
    console.log(`Sedan kabin-> ${dS.cizim} çizim, eller=${dS.ellerGorunur}`);
    if (!ONCE && dS.ellerGorunur) { hata++; console.log('HATA: Sedan kabininde eller görünüyor!'); }
    await s.screenshot({ path: dosya('sedan-kabin') });
    await s.close();
  }

  // 4) SPORTİF ARAÇ: ekran Z sınırı kontrolü (#117: Z_CAM_ON = 0.70)
  if (!ONCE) {
    const s = await sayfaAc('tur=sportif&karakter=cizim');
    await s.evaluate(() => window.__kabin(true));
    const dSp = await s.evaluate(() => window.__denetim(0.70));
    console.log(`Sportif iç -> ekran=${JSON.stringify(dSp.ekranKutu)}, ekranTamam=${dSp.ekranTamam}, eller=${dSp.ellerGorunur}`);
    if (!dSp.ekranTamam || dSp.ellerGorunur) { hata++; console.log('HATA: Sportif araç ekran/el denetimi başarısız!'); }
    await s.close();
  }

  await tarayici.close();
} finally {
  sunucu.kill();
}
console.log(hata ? `TOPLAM ${hata} hata` : `TOPLAM: hata yok (${ONCE ? 'ÖNCE görüntüleri alındı' : 'SONRA doğrulandı'})`);
process.exit(hata ? 1 : 0);
