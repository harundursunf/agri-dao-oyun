// Aile vanının (ornek/arac-ailevan.js) stüdyo görüntüleri: beyaz stüdyo ışığı, yumuşak gölge, fotoğraf kameralarıyla aynı açı.
//   node araclar/ailevan-goruntu.mjs [etiket] [--gor=on,yan,...] [--tip=tam,mobil,sade] [--ic]      (Colab'da: araclar/colab.py)
// Görünüşler: on (ön çapraz), yan, arka (arka çapraz), far, burun, jant, stop, tepe, solon. Çıktı: ciktilar/ailevan/<etiket>-<tip>-<gorunus>.jpg
// Kamera değerleri aracın yer ekseninde çözülmüş sayılardır: poz (m), R (sağ, aşağı, ileri), f / cx / cy (piksel).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = Number(process.env.PORT ?? 8193), CIK = path.join(KOK, 'ciktilar', 'ailevan'); fs.mkdirSync(CIK, { recursive: true });
const arg = process.argv.slice(2), bayrak = Object.fromEntries(arg.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; })), [etiket = 'dis'] = arg.filter((a) => !a.startsWith('--'));
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const FOTO = {
  on: { poz: [-5.244648, 0.882993, 13.221823], R: [[0.925402, -0.001522, 0.378984], [-0.000009, -0.999992, -0.003995], [0.378987, 0.003693, -0.925394]], f: 4698.788, cx: 800, cy: 354.837, G: 1600, Y: 713 },
  yan: { poz: [-24.85, 1.0, 0], R: [[0, 0, 1], [0, -1, 0], [1, 0, 0]], f: 8880.67, cx: 907.5, cy: 398.98, G: 1824, Y: 1026 },
  arka: { poz: [-3.229998, 1.538446, -5.246219], R: [[-0.818778, -0.012048, 0.573984], [-0.052393, -0.99404, -0.095603], [0.571715, -0.108351, 0.813266]], f: 1954.417, cx: 640, cy: 480, G: 1280, Y: 960 },
};
const SERBEST = { // [poz, hedef, dikey görüş açısı]
  far: [[2.2, 1.0, 3.6], [0.66, 0.78, 1.70], 14], burun: [[-1.6, 1.0, 5.2], [-0.25, 0.60, 1.9], 20], jant: [[3.4, 0.6, 2.2], [0.8, 0.40, 1.24], 16],
  stop: [[1.9, 1.15, -3.4], [0.70, 1.0, -1.80], 14], tepe: [[2.6, 3.6, 4.2], [0, 1.0, 0], 36], solon: [[4.6, 1.5, 5.6], [0, 0.78, 0.1], 29],
};
const gorunus = String(bayrak.gor ?? 'on,yan,arka,far,burun,jant,stop,tepe,solon').split(','), tipler = String(bayrak.tip ?? 'tam').split(',');

const SAYFA = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Aile vanı stüdyosu</title><style>html,body{margin:0;background:#fff;overflow:hidden}</style>
<script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script></head><body><script type="module">
import * as THREE from '/lib/three.module.js';
import { ailevanOlustur } from '/arac-ailevan.js';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setPixelRatio(1); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; document.body.appendChild(r.domElement);
const sahne = new THREE.Scene(); sahne.background = new THREE.Color('#f4f4f4');
// ortam: üstte büyük ışık kutusu, yanlarda uzun şeritler, ufukta yumuşak geçiş (araç stüdyosu)
const os = new THREE.Scene(); { const k = new THREE.SphereGeometry(40, 48, 32), c = new Float32Array(k.attributes.position.count * 3), p = k.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 40, v = y < -0.02 ? 0.62 : 0.42 + 0.5 * Math.max(0, y); c.fill(v, i * 3, i * 3 + 3); } k.setAttribute('color', new THREE.BufferAttribute(c, 3)); os.add(new THREE.Mesh(k, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const kutu = (w, h, x, y, z, g) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(g, g, g), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0.6, 0); os.add(m); };
  kutu(9, 14, 0, 12, 0, 3.4); kutu(16, 1.6, -14, 5, 0, 2.6); kutu(16, 1.6, 14, 5, 0, 2.6); kutu(7, 2.2, -5, 6, 14, 2.6); kutu(7, 2.2, 5, 6, -14, 2.0); kutu(20, 1.4, -15, 1.2, 0, 0.12); kutu(20, 1.4, 15, 1.2, 0, 0.12); kutu(12, 1.2, 0, 1.0, 16, 0.12); }
const pm = new THREE.PMREMGenerator(r); sahne.environment = pm.fromScene(os, 0.02, 0.1, 100).texture; sahne.environmentIntensity = 0.62;
const isik = new THREE.DirectionalLight('#ffffff', 1.5); isik.castShadow = true; isik.shadow.mapSize.set(2048, 2048); Object.assign(isik.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 }); isik.shadow.bias = -0.0004; isik.shadow.normalBias = 0.01; isik.shadow.radius = 2; sahne.add(isik, isik.target);
const zem = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#f2f2f2', roughness: 0.9, metalness: 0 })); zem.rotation.x = -Math.PI / 2; zem.receiveShadow = true; sahne.add(zem);
const plakaCiz = (yazi) => { const c = document.createElement('canvas'); c.width = 1040; c.height = 220; const x = c.getContext('2d'); x.fillStyle = '#f6f6f4'; x.fillRect(0, 0, 1040, 220); x.fillStyle = '#1b4fa0'; x.fillRect(0, 0, 92, 220); x.fillStyle = '#fff'; x.font = '700 52px sans-serif'; x.textAlign = 'center'; x.fillText('TR', 46, 196); x.fillStyle = '#111'; x.font = '700 168px sans-serif'; x.fillText(yazi, 560, 170); x.strokeStyle = '#111'; x.lineWidth = 8; x.strokeRect(4, 4, 1032, 212); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 }); };
let m = null; const kam = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
window.__kur = (tip, ic) => { if (m) sahne.remove(m.grup); const t = performance.now(); m = ailevanOlustur({ ...(tip === 'sade' ? { ic: false } : { mobil: tip === 'mobil', dis: !ic }), plakaMalzemesi: plakaCiz }); const ms = performance.now() - t; sahne.add(m.grup); m.grup.updateMatrixWorld(true);
  let c = 0, u = 0; m.grup.traverse((o) => { if (!o.isMesh || !o.visible || !o.geometry.attributes.position?.count) return; c++; u += o.geometry.attributes.position.count / 3 * (o.isInstancedMesh ? o.count : 1); }); return { c, u: Math.round(u), ms: Math.round(ms) }; };
window.__ciz = (k, G, Y, N) => {
  r.setSize(G, Y);
  const kur = (dx, dy) => { // dx, dy: piksel altı kayma (kenar yumuşatma)
    if (k.R) { const [sag, asagi, ileri] = k.R, n = 0.1; kam.matrixAutoUpdate = false; kam.matrix.set(sag[0], -asagi[0], -ileri[0], k.poz[0], sag[1], -asagi[1], -ileri[1], k.poz[1], sag[2], -asagi[2], -ileri[2], k.poz[2], 0, 0, 0, 1); kam.matrixWorldNeedsUpdate = true; kam.updateMatrixWorld(true);
      const cx = k.cx + dx, cy = k.cy + dy; kam.projectionMatrix.makePerspective(-cx / k.f * n, (G - cx) / k.f * n, cy / k.f * n, -(Y - cy) / k.f * n, n, 200, r.coordinateSystem ?? THREE.WebGLCoordinateSystem); }
    else { kam.matrixAutoUpdate = true; kam.position.set(...k[0]); kam.up.set(0, 1, 0); kam.lookAt(...k[1]); kam.fov = k[2]; kam.aspect = G / Y; kam.near = 0.1; kam.far = 200; kam.setViewOffset(G, Y, dx, dy, G, Y); kam.updateProjectionMatrix(); kam.updateMatrixWorld(true); }
    kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert(); };
  const top = new Float32Array(G * Y * 3), c = document.createElement('canvas'); c.width = G; c.height = Y; const x = c.getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < N; i++) { // ışık her karede başka yerden: gölge yumuşar
    const a = i * 2.399963, q = Math.sqrt((i + 0.5) / N); isik.position.set(-2.5 + Math.cos(a) * q * 9, 13, 2 + Math.sin(a) * q * 9); kur((i * 0.754877) % 1 - 0.5, (i * 0.56984) % 1 - 0.5); r.render(sahne, kam); if (!i) r.render(sahne, kam);
    x.drawImage(r.domElement, 0, 0); const d = x.getImageData(0, 0, G, Y).data; for (let p = 0, h = 0; p < d.length; p += 4) { top[h++] += d[p]; top[h++] += d[p + 1]; top[h++] += d[p + 2]; }
  }
  const s = x.createImageData(G, Y); for (let p = 0, h = 0; p < s.data.length; p += 4) { s.data[p] = top[h++] / N; s.data[p + 1] = top[h++] / N; s.data[p + 2] = top[h++] / N; s.data[p + 3] = 255; } x.putImageData(s, 0, 0); return c.toDataURL('image/jpeg', 0.93);
};
window.__hazir = true;
</script></body></html>`;

const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs'); let hata = 0, tarayici = null;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(120); }
  tarayici = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
  s.on('pageerror', (e) => { hata++; console.log('sayfa hatası:', e.message); });
  s.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /shader|program/i.test(m.text()))) { hata++; console.log(m.type() + ':', m.text().slice(0, 900)); } });
  await s.route(`http://localhost:${PORT}/__ailevan.html`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: SAYFA }));
  await s.goto(`http://localhost:${PORT}/__ailevan.html`); await s.waitForFunction(() => window.__hazir, null, { timeout: 60000 });
  for (const tip of tipler) {
    const k = await s.evaluate(([t, ic]) => window.__kur(t, ic), [tip, !!bayrak.ic]); console.log(`${tip}: ${k.c} çizim, ${k.u} üçgen, kurulum ${k.ms} ms`);
    for (const g of gorunus) {
      const t = Date.now(), f = FOTO[g], G = f?.G ?? 1280, Y = f?.Y ?? 720, d = await s.evaluate(([k, G, Y, N]) => window.__ciz(k, G, Y, N), [f ?? SERBEST[g], G, Y, Number(bayrak.kare ?? 24)]);
      fs.writeFileSync(path.join(CIK, `${etiket}-${tip}-${g}.jpg`), Buffer.from(d.split(',')[1], 'base64')); console.log(`  ${g} ${((Date.now() - t) / 1000).toFixed(1)} sn`);
    }
  }
} catch (e) { hata++; console.log('HATA', e.message); } finally { await tarayici?.close(); sunucu.kill(); }
console.log(hata ? `${hata} sorun` : 'sorun yok'); process.exit(hata ? 1 : 0);
