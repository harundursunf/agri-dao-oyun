// Şehir arabalarının (ornek/arac-kalabalik.js) stüdyosu: üst sıra yakın model, alt sıra aynı araçların uzak kabuğu.
//   node araclar/arac-kalabalik-dene.mjs [etiket] [--mobil] [--kar] [--gece]
// Çıktı: ciktilar/arac/kalabalik-<etiket>.jpg ve üçgen, çizim, kurulum süresi.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), PORT = 8193, arg = process.argv.slice(2), mobil = arg.includes('--mobil'), kar = arg.includes('--kar'), gece = arg.includes('--gece'), etiket = arg.find((a) => !a.startsWith('--')) ?? 'bak';
const CIK = path.join(KOK, 'ciktilar', 'arac'); fs.mkdirSync(CIK, { recursive: true });
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const SAYFA = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden}</style><script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script></head><body><script type="module">
import * as THREE from 'three'; import { Sky } from '/lib/jsm/objects/Sky.js'; import { aracKalabalikKur, KALABALIK_TURLER, parkAraci } from '/arac-kalabalik.js';
globalThis.__agridaHavaU = { kar: { value: ${kar ? 1 : 0} }, zaman: { value: 0 }, islaklik: { value: 0 } };
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(1600, 900); r.shadowMap.enabled = ${!mobil}; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; document.body.appendChild(r.domElement);
const sahne = new THREE.Scene(), kam = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 50000), gok = new Sky(); gok.scale.setScalar(20000); const u = gok.material.uniforms; u.turbidity.value = 2.4; u.rayleigh.value = 1.3; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
const yon = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(52), THREE.MathUtils.degToRad(-35)); u.sunPosition.value.copy(yon); const pm = new THREE.PMREMGenerator(r), os = new THREE.Scene(); os.add(gok); sahne.environment = pm.fromScene(os).texture; sahne.environmentIntensity = ${gece ? 0.01 : 0.1}; sahne.add(gok); gok.visible = ${!gece};
const gunes = new THREE.DirectionalLight('#fff0d8', ${gece ? 0.12 : 3.4}); gunes.position.copy(yon).multiplyScalar(60); gunes.castShadow = true; gunes.shadow.mapSize.set(2048, 2048); Object.assign(gunes.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 140 }); gunes.shadow.normalBias = 0.6; sahne.add(gunes);
const zem = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: ${kar ? "'#c9d0d8'" : "'#5c5a55'"}, roughness: 0.92 })); zem.rotation.x = -Math.PI / 2; zem.receiveShadow = true; sahne.add(zem);
const R = ['#f2f1ed', '#a3271f', '#8b9096', '#1f3352', '#f4f4f2', '#eceae4', '#f2f0e8', '#f0b81a'], liste = (z) => KALABALIK_TURLER.map((tur, i) => ({ tur, renk: new THREE.Color(R[i]), m: new THREE.Matrix4().makeRotationY(-0.75).setPosition((i - 3.5) * 4.3, 0, z), durum: [i, i === 1 ? 0.5 : 0, ${gece ? 'i % 2 ? 1 : 3' : 0}, (i * 0.37 + 0.1) % 1] }));
const A = aracKalabalikKur(liste(0), { mobil: ${mobil}, ad: 'a', yaricap: 90 }), B = aracKalabalikKur(liste(-9), { mobil: ${mobil}, ad: 'b', yaricap: 0.01 }); sahne.add(A.grup, B.grup);
const bak = (x, y, z, hx, hy, hz, f) => { kam.fov = f; kam.updateProjectionMatrix(); kam.position.set(x, y, z); kam.lookAt(hx, hy, hz); }; bak(0, 7.5, 24, 0, 0.3, -4, 42);
let n = 0; const dongu = () => { r.info.autoReset = false; r.info.reset(); r.render(sahne, kam); n++; requestAnimationFrame(dongu); }; dongu();
window.__hazir = () => n > 10 && A.havuz.every((h) => !h || h.hazir); window.__bak = bak; window.__bilgi = () => ({ cizim: r.info.render.calls, ucgen: r.info.render.triangles, yakin: A.havuz.map((h) => h && [h.tur, h.a.geometry.index.count / 3, h.a.geometry.attributes.position.count]) });
window.__kabuk = (v) => { A.grup.visible = !v; for (const c of B.grup.children) c.position.z = v ? 9 : 0; };
</script></body></html>`;
const t = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] });
try {
  await new Promise((c) => setTimeout(c, 700)); const s = await t.newPage({ viewport: { width: 1600, height: 900 } }); const hata = []; s.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') hata.push(m.text().slice(0, 700)); }); s.on('pageerror', (e) => hata.push(e.message));
  await s.route('**/bos.html*', (y) => y.fulfill({ contentType: 'text/html', body: SAYFA })); await s.goto(`http://localhost:${PORT}/bos.html${mobil ? '?mobil' : ''}`);
  await s.waitForFunction(() => window.__hazir?.(), null, { timeout: 45000 }).catch(() => hata.push('hazır olmadı')); await s.waitForTimeout(1200);
  await s.screenshot({ path: path.join(CIK, `kalabalik-${etiket}.jpg`), quality: 90, type: 'jpeg' }); console.log(JSON.stringify(await s.evaluate(() => window.__bilgi?.())));
  // aynı yerden önce yakın model, sonra kabuk (köşe penceresinde büyütülmüş)
  for (const [ad, v] of [['yakin', false], ['uzak', true]]) { await s.evaluate((q) => { window.__kabuk(q); window.__bak(-7, 1.7, 9, -8.5, 0.7, 0, 40); }, v); await s.waitForTimeout(400); await s.screenshot({ path: path.join(CIK, `kalabalik-${etiket}-${ad}.jpg`), quality: 90, type: 'jpeg' }); }
  console.log(hata.length ? 'HATA\n' + [...new Set(hata)].slice(0, 6).join('\n') : 'hata yok'); process.exitCode = hata.length ? 1 : 0;
} finally { await t.close(); sunucu.kill(); }
