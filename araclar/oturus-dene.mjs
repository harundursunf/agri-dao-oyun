// Sandalyede oturan karakterlerin (ornek/oturan-oyuncu.js) oturuş denetimi: seçilebilen bütün GLB karakterler ve Apo, saniyeler sürer.
// Sayılar: kalça eklemi ve kalça altının oturağa göre yüksekliği, sırt–arkalık arası, ayak tabanı, elin bacağa girmesi.
// Kullanım: node araclar/oturus-dene.mjs [etiket] [mobil]   → ciktilar/konusma/oturus-<etiket>.png (üst: yandan, alt: önden çapraz)
//           ESKI=<commit> aynı denemeyi oturan-oyuncu.js'in o commit'teki hâliyle koşar (önce/sonra)
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8267), ETIKET = process.argv[2] ?? 'ilk', MOBIL = process.argv[3] === 'mobil';
const KIM = ['ana', 'anayaz', 'doruk', 'dorukyaz', 'makehuman', 'rocketbox2', 'apo'];
const CIK = path.join(KOK, 'ciktilar', 'konusma'); fs.mkdirSync(CIK, { recursive: true });
const { chromium } = await import('file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0; const sorun = (m) => { hata++; console.log('SORUN', m); };
const SAYFA = `<!doctype html><meta charset="utf-8"><style>body{margin:0}</style><script type="importmap">{"imports":{"three":"/lib/three.module.js","three/addons/":"/lib/jsm/"}}</script><canvas id="c"></canvas><script type="module">
import * as THREE from 'three';
import { oturanOyuncuKur } from '/oturan-oyuncu.js';
const KIM = ${JSON.stringify(KIM)}, W = 1540, H = 640, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, canvas: document.getElementById('c') });
r.setSize(W, H); r.setScissorTest(true); r.toneMapping = THREE.NeutralToneMapping;
const UST = 0.45, EN = 0.42, rapor = [], kam = new THREE.PerspectiveCamera(26, 1, 0.01, 50), V = () => new THREE.Vector3();
for (const [no, ad] of KIM.entries()) {
  const sahne = new THREE.Scene(); sahne.background = new THREE.Color('#d9e2e8');
  sahne.add(new THREE.HemisphereLight('#ffffff', '#9a8a7a', 2.2)); const g = new THREE.DirectionalLight('#fff2df', 2.2); g.position.set(1.5, 3, 3); sahne.add(g);
  const m = new THREE.MeshStandardMaterial({ color: '#b98a5c' }), kutu = (a, b, c, x, y, z) => { const k = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); k.position.set(x, y, z); sahne.add(k); };
  kutu(EN, 0.035, EN, 0, UST - 0.0175, 0); kutu(EN - 0.03, 0.2, 0.02, 0, UST + 0.28, -0.194); for (const x of [-1, 1]) for (const z of [-1, 1]) kutu(0.032, UST, 0.032, x * 0.194, UST / 2, z * 0.194);
  const o = oturanOyuncuKur({ oturakUst: UST, oturakEn: EN, mobil: ${MOBIL}, karakter: ad, cizimYok: true }); sahne.add(o.grup);
  const t0 = performance.now(); if (!(await o.hazirla())) { rapor.push({ ad, yok: true }); continue; } const sure = performance.now() - t0;
  o.goster(true); o.guncelle(0.016, V().set(0.3, 1.2, 5), 0); o.grup.updateMatrixWorld(true);
  const K = {}, govde = [], el = [], taban = [], P = V(); o.grup.traverse((b) => { if (b.isBone) K[b.name] ??= b; });
  const uc = [], sira = new Map();
  o.grup.traverse((s) => { if (!s.isSkinnedMesh) return; const a = s.geometry.attributes, adlar = s.skeleton.bones.map((b) => b.name), no0 = [];
    for (let i = 0; i < a.position.count; i++) { let en = 0, b = 0; for (let k = 0; k < 4; k++) { const w = a.skinWeight.getComponent(i, k); if (w > en) { en = w; b = a.skinIndex.getComponent(i, k); } }
      s.getVertexPosition(i, P).applyMatrix4(s.matrixWorld); const n = adlar[b], v = [P.x, P.y, P.z, n]; no0.push(-1);
      if (/^(pelvis|spine_|thigh|calf)/.test(n)) { no0[i] = govde.length; govde.push(v); } else if (/^(hand|thumb|index|middle|ring|pinky)_/.test(n)) el.push(v); else if (/^(foot|ball)_/.test(n)) taban.push([P.y, P.z]); }
    const x = s.geometry.index; for (let i = 0; i < x.count; i += 3) { const u = [0, 1, 2].map((k) => no0[x.getX(i + k)]); if (u.every((k) => k >= 0)) uc.push(u); } });
  const kal = ['l', 'r'].map((y) => K['thigh_' + y].getWorldPosition(V())), dizY = K.calf_l.getWorldPosition(V()).y;
  // oturma kemiğinin çevresi: kalça ekleminin altındaki sütunda en alt köşe
  const alt = Math.min(...govde.filter((v) => /^(pelvis|thigh)/.test(v[3]) && kal.some((k) => Math.abs(v[0] - k.x) < 0.05 && v[2] > k.z - 0.07 && v[2] < k.z + 0.05)).map((v) => v[1]));
  const sirt = Math.min(...govde.filter((v) => /^(pelvis|spine_)/.test(v[3]) && v[1] > UST + 0.18 && v[1] < UST + 0.38).map((v) => v[2]));
  const sark = govde.filter((v) => Math.abs(v[0]) < EN / 2 && Math.abs(v[2]) < EN / 2 && v[1] < UST - 0.035 && /^(pelvis|thigh)/.test(v[3])).length; // tahtanın altından sarkan köşe
  let bat = 0; const adim = Math.ceil(el.length / 60);
  for (let e = 0; e < el.length; e += adim) { const [x, y, z] = el[e]; let w = 0, d2 = 9; for (const v of govde) { const d = (v[0] - x) ** 2 + (v[1] - y) ** 2 + (v[2] - z) ** 2; if (d < d2) d2 = d; } if (d2 > 0.0225 || d2 < Math.max(bat, 0.005) ** 2) continue;
    for (const [i, j, k] of uc) { const a = [govde[i][0] - x, govde[i][1] - y, govde[i][2] - z], b = [govde[j][0] - x, govde[j][1] - y, govde[j][2] - z], c = [govde[k][0] - x, govde[k][1] - y, govde[k][2] - z], A = Math.hypot(...a), B = Math.hypot(...b), C = Math.hypot(...c), n = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
      w += Math.atan2(a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]), A * B * C + n(a, b) * C + n(b, c) * A + n(c, a) * B); }
    if (w / (2 * Math.PI) > 0.5) bat = Math.sqrt(d2); }
  rapor.push({ ad, sure, eklem: (kal[0].y + kal[1].y) / 2 - UST, alt: alt - UST, sirt: sirt + 0.184, taban: Math.min(...taban.map((v) => v[0])), uc: (() => { const zs = taban.map((v) => v[1]), z0 = Math.min(...zs), z1 = Math.max(...zs), en = (f) => Math.min(...taban.filter((v) => f((v[1] - z0) / (z1 - z0))).map((v) => v[0])); return en((t) => t > 0.65 && t < 0.85) - en((t) => t < 0.25); })(), diz: dizY - UST, egim: Math.atan2(kal[0].y - dizY, K.calf_l.getWorldPosition(V()).z - kal[0].z) * 57.3, bas: o.basKonum().y, sark, bat });
  const w = W / KIM.length;
  [[[3.4, 0.75, 0.2], [0, 0.62, 0.2]], [[1.5, 1.35, 2.9], [0, 0.6, 0.15]]].forEach(([p, b], i) => { kam.aspect = w / (H / 2); kam.position.set(...p); kam.lookAt(...b); kam.updateProjectionMatrix(); const y = i ? 0 : H / 2; r.setViewport(no * w, y, w, H / 2); r.setScissor(no * w, y, w, H / 2); r.render(sahne, kam); });
}
window.__rapor = rapor;
</script>`;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* bekle */ } await new Promise((c) => setTimeout(c, 100)); }
  const t = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await t.newPage({ viewport: { width: 1540, height: 640 } });
  s.on('pageerror', (e) => sorun(e.message)); s.on('console', (m) => { if (/error|warning/.test(m.type()) && !/favicon|404/.test(m.text())) sorun(m.text().slice(0, 300)); });
  if (process.env.ESKI) { const k = execFileSync('git', ['-C', KOK, 'show', `${process.env.ESKI}:ornek/oturan-oyuncu.js`]); await s.route('**/oturan-oyuncu.js*', (r) => r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: k })); }
  await s.route('**/__oturus.html', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: SAYFA }));
  await s.goto(`http://localhost:${PORT}/__oturus.html`); await s.waitForFunction(() => window.__rapor, null, { timeout: 30000 });
  const cm = (x) => (x * 100).toFixed(1).padStart(5);
  for (const k of await s.evaluate(() => window.__rapor)) {
    if (k.yok) { sorun(`${k.ad} yüklenmedi`); continue; }
    console.log(`${k.ad.padEnd(11)} oturağa göre (cm): kalça eklemi ${cm(k.eklem)} · kalça altı ${cm(k.alt)} · diz ${cm(k.diz)} (uyluk ${k.egim.toFixed(0)}° aşağı) · sırt–arkalık ${cm(k.sirt)} · taban ${cm(k.taban)}, ayak ucu topuktan ${cm(k.uc)} · altından sarkan ${k.sark} köşe · el batması ${cm(k.bat)} · baş ${k.bas.toFixed(2)} m · ${k.sure.toFixed(0)} ms`);
    if (!process.env.ESKI) { if (Math.abs(k.alt) > 0.02) sorun(`${k.ad}: kalça oturakta değil`); if (Math.abs(k.taban) > 0.01 || Math.abs(k.uc) > 0.025) sorun(`${k.ad}: ayak yere düz basmıyor`); if (k.sirt < 0) sorun(`${k.ad}: sırt arkalıkta`); if (k.sark) sorun(`${k.ad}: oturağın altından sarkıyor`); }
  }
  await s.screenshot({ path: path.join(CIK, `oturus-${ETIKET}.png`) });
  await t.close();
} catch (e) { sorun(e.stack ?? e); } finally { sunucu.kill(); }
console.log(hata ? `TOPLAM ${hata} sorun` : 'TOPLAM: sorun yok');
process.exit(hata ? 1 : 0);
