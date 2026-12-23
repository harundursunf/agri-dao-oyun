// Şehir yayalarının (ornek/yaya-kalabalik.js) stüdyosu: 8 kişi, üç sıra (yürüyen, konuşan ve telefonlu, uzak ağ).
//   node araclar/yaya-kalabalik-dene.mjs [etiket] [--mobil]
// Çıktı: ciktilar/yaya/<etiket>.jpg, -yakin.jpg, -uzak.jpg, -adim.jpg (yandan 4 an) ve çizim, üçgen, kurulum süresi.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), PORT = 8194, arg = process.argv.slice(2), mobil = arg.includes('--mobil'), etiket = arg.find((a) => !a.startsWith('--')) ?? 'bak';
const CIK = path.join(KOK, 'ciktilar', 'yaya'); fs.mkdirSync(CIK, { recursive: true });
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const SAYFA = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden}</style><script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script></head><body><script type="module">
import * as THREE from 'three'; import { yayaKalabalikKur } from '/yaya-kalabalik.js';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(1600, 900); r.shadowMap.enabled = ${!mobil}; r.toneMapping = THREE.NeutralToneMapping; document.body.appendChild(r.domElement);
const sahne = new THREE.Scene(), kam = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 500); sahne.background = new THREE.Color('#a9bfd4'); sahne.add(new THREE.HemisphereLight('#c4d8f0', '#6b6256', 1.5));
const gunes = new THREE.DirectionalLight('#fff0d8', 3.2); gunes.position.set(-25, 45, 30); gunes.castShadow = true; gunes.shadow.mapSize.set(2048, 2048); Object.assign(gunes.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 140 }); gunes.shadow.normalBias = 0.05; sahne.add(gunes);
const zem = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#77746e', roughness: 0.92 })); zem.rotation.x = -Math.PI / 2; zem.receiveShadow = true; sahne.add(zem);
const R = ['#2b3140', '#6b2f2a', '#4a5a3c', '#8a7a62', '#1d1f24', '#3b5478', '#5a4636', '#7a4a5a'], A = ['#23272f', '#3d3a36', '#2f3b52', '#514a3f'], O = ['#d8cfc0', '#7c3a44', '#31455e'];
const T = ['yuru', 'gez', 'bekle', 'konus', 'dinle', 'telefon'], L = [];
for (let s = 0; s < 3; s++) for (let i = 0; i < 8; i++) L.push({ kisi: i, x: (i - 3.5) * 1.35, y: 0, z: -s * 2.6, yon: s === 1 ? (i % 2 ? -0.7 : 0.7) : 0, k0: 0, k1: 0, ka: 0, boya: s === 0 ? [null, null, null] : [new THREE.Color(R[(i + s * 3) % 8]), new THREE.Color(A[(i + s) % 4]), new THREE.Color(O[(i + s) % 3])], klip: s === 0 ? 'yuru' : s === 1 ? T[2 + (i % 4)] : 'gez', f: (i * 0.37) % 1 });
const t0 = performance.now(), Y = yayaKalabalikKur(L, { mobil: ${mobil} }); sahne.add(Y.grup); let V = null, sure = 0; Y.veri.then((v) => { V = v; sure = performance.now() - t0; }, (e) => console.error(e.stack ?? e));
const bak = (x, y, z, hx, hy, hz, f) => { kam.fov = f; kam.updateProjectionMatrix(); kam.position.set(x, y, z); kam.lookAt(hx, hy, hz); }; bak(0, 2.2, 11, 0, 0.85, -2, 36);
let n = 0, z = 0, dur = null; const dongu = () => { if (V) { z = dur ?? z + 1 / 60; for (const a of L) { const c = V.yer[a.kisi][a.klip], f = ((z * c.ks + a.f * c.n) % c.n + c.n) % c.n, i = Math.floor(f); a.k0 = c.bas + i; a.k1 = c.bas + ((i + 1) % c.n); a.ka = f - i; a.telefon = a.klip === 'telefon'; } Y.guncelle(kam.position.x, kam.position.z); n++; } r.info.autoReset = false; r.info.reset(); r.render(sahne, kam); requestAnimationFrame(dongu); }; dongu();
window.__hazir = () => n > 10; window.__bak = bak; window.__dur = (q) => { dur = q; }; window.__bilgi = () => ({ cizim: r.info.render.calls, ucgen: r.info.render.triangles, sure: Math.round(sure), klip: V.yer[0], boy: V.kisi.map((k) => k.boy) });
</script></body></html>`;
const t = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] });
try {
  await new Promise((c) => setTimeout(c, 700)); const s = await t.newPage({ viewport: { width: 1600, height: 900 } }); const hata = []; s.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') hata.push(m.text().slice(0, 1200)); }); s.on('pageerror', (e) => hata.push(e.message));
  await s.route('**/bos.html*', (y) => y.fulfill({ contentType: 'text/html', body: SAYFA })); await s.goto(`http://localhost:${PORT}/bos.html${mobil ? '?mobil' : ''}`);
  await s.waitForFunction(() => window.__hazir?.(), null, { timeout: 30000 }).catch(() => hata.push('hazır olmadı')); await s.waitForTimeout(600);
  const cek = (ad) => s.screenshot({ path: path.join(CIK, `${etiket}${ad}.jpg`), quality: 90, type: 'jpeg' });
  await cek(''); console.log(JSON.stringify(await s.evaluate(() => window.__bilgi?.())));
  await s.evaluate(() => window.__bak(-2.6, 1.6, 3.2, -2.7, 0.95, 0, 40)); await s.waitForTimeout(300); await cek('-yakin');
  await s.evaluate(() => window.__bak(2.6, 1.6, 3.2, 2.7, 0.95, 0, 40)); await s.waitForTimeout(300); await cek('-yakin2');
  await s.evaluate(() => window.__bak(0, 3, 38, 0, 0.9, -2, 11)); await s.waitForTimeout(300); await cek('-uzak');
  console.log(hata.length ? 'HATA\n' + [...new Set(hata)].slice(0, 6).join('\n') : 'hata yok'); process.exitCode = hata.length ? 1 : 0;
} finally { await t.close(); sunucu.kill(); }
