// Ağaçların uzak görünüm resimleri: agac-bicim.js geometrisi yüksek ayrıntıyla yandan çekilir → ciktilar/agac/uzak-*.png; sonra araclar/agac-uzak.py atlası kurar.
// node araclar/agac-uzak.mjs   (STUDYO=1: yakın geometriyi de çeker → ciktilar/agac/yakin.png)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const KOK = 'C:/agridaoyun', PORT = 8271, CIK = KOK + '/ciktilar/agac/', bekle = (ms) => new Promise((r) => setTimeout(r, ms)); fs.mkdirSync(CIK, { recursive: true });
const { chromium } = await import('file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const sv = spawn(process.execPath, [KOK + '/ornek/sunucu.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' }); let t;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  t = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] }); const s = await t.newPage(); s.on('pageerror', (e) => console.log('hata', e.message)); s.on('console', (m) => m.type() === 'error' && console.log('console', m.text().slice(0, 200)));
  await s.route('**/bos.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><script type="importmap">{"imports":{"three":"/lib/three.module.js"}}</script>' })); await s.goto(`http://localhost:${PORT}/bos.html`);
  const R = await s.evaluate(async (studyo) => {
    const THREE = await import('/lib/three.module.js'), B = await import('/agac-bicim.js'), cik = {}, bilgi = [];
    const dal = await new THREE.TextureLoader().loadAsync('/varlik/doku/agac_dal.webp'); dal.colorSpace = THREE.SRGBColorSpace; dal.anisotropy = 8;
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true }); r.setClearColor(0, 0); r.toneMapping = THREE.NoToneMapping;
    const mal = (kis) => { const m = new THREE.MeshBasicMaterial({ map: dal, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide }); m.onBeforeCompile = (q) => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute float aYap; varying float vK;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv.y -= aYap * ${kis ? '0.5' : '0.0'}; vK = aYap * ${kis ? '1.0' : '0.0'};`); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK;').replace('#include <color_fragment>', 'diffuseColor.rgb *= mix(vColor.rgb, sqrt(vColor.rgb), vK);'); }; m.customProgramCacheKey = () => 'ab' + kis; return m; };
    const M = [mal(false), mal(true)], sahne = new THREE.Scene(), kam = new THREE.OrthographicCamera(-0.5, 0.5, 1, 0, -20, 20);
    const cek = (g, m, w, h, yaw, pay) => { const o = new THREE.Mesh(g, m); o.rotation.y = yaw; sahne.add(o); kam.left = -pay / 2; kam.right = pay / 2; kam.top = 1.02; kam.bottom = -0.005; kam.updateProjectionMatrix(); r.setSize(w, h); r.render(sahne, kam); sahne.remove(o); return r.domElement.toDataURL('image/png'); };
    for (let tur = 0; tur < 4; tur++) { const G = [1, 2].map((tohum) => B.agacGeometrisi(tur, { tohum, ayrinti: 2.4 })); bilgi.push(B.TURLER[tur].ad + ' uzak kaynağı ' + G[0].index.count / 3 + ' üçgen'); B.UZAK[tur].forEach((c, i) => { for (const k of [0, 1]) cik[`uzak-${tur}-${i}-${k}`] = cek(G[i % 2], M[k], c[2] * 4, c[3] * 4, i * 1.3, B.UZAK_PAY); }); }
    if (studyo) { const cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1400; const g = cv.getContext('2d'); g.fillStyle = '#c3ccd4'; g.fillRect(0, 0, 1920, 1400); for (let tur = 0; tur < 4; tur++) for (const [k, ay] of [[0, 1], [1, 0.45]]) for (const kis of [0, 1]) { const T = B.TURLER[tur], ge = B.agacGeometrisi(tur, { tohum: 1, ayrinti: ay, ince: !k }), H = 680, W = H * 1.12 * T.en / T.boy, sc = Math.min(1, 238 / W), im = new Image(); if (!kis) bilgi.push(`${T.ad} ${k ? 'telefon' : 'masaüstü'} yakın ${ge.index.count / 3} üçgen`); im.src = cek(ge, M[kis], Math.round(W * 2), H * 2, 0.4, 1.12); await im.decode(); g.drawImage(im, tur * 480 + kis * 240 + (240 - W * sc) / 2, k * 700 + 690 - H * sc, W * sc, H * sc); } cik.yakin = cv.toDataURL('image/png'); }
    return { cik, bilgi };
  }, !!process.env.STUDYO);
  for (const [ad, u] of Object.entries(R.cik)) fs.writeFileSync(CIK + ad + '.png', Buffer.from(u.split(',')[1], 'base64')); console.log(R.bilgi.join('\n'), '\n', Object.keys(R.cik).length, 'resim');
} catch (e) { console.log('HATA', e.message.slice(0, 400)); } finally { await t?.close(); sv.kill(); } process.exit(0);
