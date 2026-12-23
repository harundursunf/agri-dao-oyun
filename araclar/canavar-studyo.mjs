// Dev tekerlekli kamyonetin (ornek/arac-canavar.js) stüdyosu: oyunu açmadan görüntü ve bütçe.
//   node araclar/canavar-studyo.mjs [etiket] [--mobil] [--kare=arka,on,yan,ust,kapak,agiz,teker,alt]   → ciktilar/canavar/<etiket>-<kare>.jpg
// GitHub'da: PLAYWRIGHT=playwright-core TARAYICI=chrome
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = Number(process.env.PORT ?? 8293), CIK = path.join(KOK, 'ciktilar', 'canavar'); fs.mkdirSync(CIK, { recursive: true });
const arg = process.argv.slice(2), mobil = arg.includes('--mobil'), etiket = arg.find((a) => !a.startsWith('--')) ?? 'bak';
const KARE = { // göz, bakış, görüş açısı
  arka: [[5.6, 2.9, -6.4], [0, 1.30, -0.05], 36], on: [[5.4, 2.2, 6.2], [0, 1.28, 0.1], 36], yan: [[8.6, 1.7, 0], [0, 1.38, 0], 34], sag: [[-5.8, 2.3, -5.6], [0, 1.30, 0], 36],
  ust: [[-2.6, 6.2, -4.6], [0, 1.5, 0], 38], kapak: [[0.5, 2.5, -5.4], [0, 1.60, -2.2], 30], agiz: [[4.2, 2.3, 1.9], [0.9, 1.72, 0.95], 34], teker: [[4.0, 1.25, 2.7], [1.5, 0.95, 1.3], 34], alt: [[3.0, 0.55, -4.9], [0, 1.05, -1.0], 40], kabin: [[2.2, 2.75, 1.7], [0.2, 2.0, -0.1], 40],
};
const secili = (arg.find((a) => a.startsWith('--kare='))?.slice(7) ?? Object.keys(KARE).join(',')).split(',');
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const SAYFA = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#222}</style><script type="importmap">{"imports":{"three":"/lib/three.module.js","three/addons/":"/lib/jsm/"}}</script><script type="module">
import * as THREE from 'three';
import { Sky } from '/lib/jsm/objects/Sky.js';
import { canavarOlustur } from '/arac-canavar.js';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(1280, 800); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05; document.body.appendChild(r.domElement);
const s = new THREE.Scene(), kam = new THREE.PerspectiveCamera(36, 1.6, 0.05, 50000), gok = new Sky(); gok.scale.setScalar(20000);
const u = gok.material.uniforms; u.turbidity.value = 2.2; u.rayleigh.value = 1.2; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
const yon = new THREE.Vector3(0.62, 0.95, 0.12).normalize(); u.sunPosition.value.copy(yon);
const os = new THREE.Scene(); os.add(gok); s.environment = new THREE.PMREMGenerator(r).fromScene(os).texture; s.environmentIntensity = 0.075; s.background = new THREE.Color('#c9d3dc');
const g = new THREE.DirectionalLight('#fff0d8', 3.1); g.position.copy(yon).multiplyScalar(30); g.castShadow = true; g.shadow.mapSize.set(2048, 2048); Object.assign(g.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 70 }); g.shadow.bias = -0.0003; g.shadow.normalBias = 0.012; s.add(g, g.target, new THREE.HemisphereLight('#e6e8ea', '#6a6358', 0.55));
const zem = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8b8a84', roughness: 0.95 })); zem.receiveShadow = true; s.add(zem);
const t0 = performance.now(), m = canavarOlustur({ mobil: ${mobil} }); window.__sure = performance.now() - t0; m.grup.scale.setScalar(1); s.add(m.grup); window.__m = m;
window.__ciz = (p, b, f) => { m.onlar.forEach((o) => { o.rotation.y = 0; }); kam.fov = f; kam.updateProjectionMatrix(); kam.position.set(...p); kam.lookAt(...b); r.render(s, kam); r.render(s, kam); return r.domElement.toDataURL('image/jpeg', 0.92); };
window.__rapor = () => { let c = 0, t = 0; m.grup.traverse((o) => { if (o.isMesh && o.visible && o.geometry.attributes.position?.count) { c++; t += o.geometry.attributes.position.count / 3 * (o.count ?? 1); } }); const k = new THREE.Box3().setFromObject(m.grup), b = k.getSize(new THREE.Vector3()); return { cizim: c, ucgen: t, boyut: b.toArray().map((v) => +v.toFixed(2)), kurulum: Math.round(window.__sure) }; };
window.__hazir = true;</script>`;
let hata = 0;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await new Promise((c) => setTimeout(c, 120)); }
  const t = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), p = await t.newPage({ viewport: { width: 1280, height: 800 } });
  p.on('pageerror', (e) => { hata++; console.log('SORUN sayfa', e.message); }); p.on('console', (m) => { if ((m.type() === 'error' && !/favicon|404/.test(m.text())) || /shader|program/i.test(m.text())) { hata++; console.log('SORUN', m.text().slice(0, 500)); } });
  await p.route('**/__canavar.html', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: SAYFA })); await p.goto(`http://localhost:${PORT}/__canavar.html`); await p.waitForFunction(() => window.__hazir, null, { timeout: 60000 });
  const rp = await p.evaluate(() => window.__rapor()); console.log(`${mobil ? 'telefon' : 'masaüstü'}: ${rp.cizim} çizim, ${rp.ucgen} üçgen, boyut ${rp.boyut.join(' × ')} m, kurulum ${rp.kurulum} ms`);
  if (rp.cizim > 12 || (mobil && rp.ucgen > 40000)) { hata++; console.log('SORUN bütçe aşıldı'); }
  for (const k of secili) { const d = await p.evaluate((a) => window.__ciz(...a), KARE[k]); fs.writeFileSync(path.join(CIK, `${etiket}-${k}${mobil ? '-mobil' : ''}.jpg`), Buffer.from(d.split(',')[1], 'base64')); }
  await t.close();
} catch (e) { hata++; console.log('SORUN', e.message.slice(0, 500)); } finally { sunucu.kill(); }
console.log(hata ? `TOPLAM ${hata} sorun` : 'TOPLAM: sorun yok'); process.exit(hata ? 1 : 0);
