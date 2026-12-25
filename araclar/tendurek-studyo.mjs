// Tendürek parçalarının görüntüsü, oyunu açmadan: gerçek arazi (veri/tendurek.bin) + istenen parçalar. Sunucu başlatmaz.
//   node araclar/tendurek-studyo.mjs <sahne dosyası> [--parca=krater,arazi,kaya] [--mobil]     sahne dosyası: araclar/tendurek-sahne/<ad>.mjs → ciktilar/tendurek/<ad>[-mobil].jpg
// Sahne dosyası: export const PARCA = ['krater', 'arazi']; export const KARELER = [[ad, x, yerdenY, z, bakX, bakYerdenY, bakZ, fov, ek], …]   ek: '' | 'kar' | 'gece' | 'ıslak'
// Bilgisayarı yormadan GitHub'da: ajan-studyo.sh (ya da node araclar/uzak.mjs "… node araclar/tendurek-studyo.mjs krater" --dal deneme-arac)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const KOK = path.join(import.meta.dirname, '..'), ORNEK = path.join(KOK, 'ornek'), CIK = path.join(KOK, 'ciktilar', 'tendurek'), mobil = process.argv.includes('--mobil'), adlar = process.argv.slice(2).filter((a) => !a.startsWith('--')); fs.mkdirSync(CIK, { recursive: true });
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs'), parcaSec = process.argv.find((a) => a.startsWith('--parca='))?.slice(8).split(',');
const TUR = { js: 'text/javascript', ttf: 'font/ttf', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', css: 'text/css' };
const SAYFA = `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:'Barlow C';font-weight:700 800;src:url(/yazi/BarlowCondensed-Bold.ttf) format('truetype')}body{margin:0;overflow:hidden}</style>
<script type="importmap">{"imports":{"three":"/lib/three.module.js","three/addons/":"/lib/jsm/"}}</script><script type="module">
import * as THREE from '/lib/three.module.js';
import { Sky } from '/lib/jsm/objects/Sky.js';
import { HAVA_U } from '/stiller/ortak.js';
import { AYAR, Izgara, Zemin, araziOlustur } from '/sahne.js';
import { gercekMalzeme } from '/stiller/gercek.js';
import { TENDUREK_KUTU, TENDUREK } from '/tendurek-yer.js';
import { PARCALAR, ortakKur, tendurekVeri } from '/tendurek.js';
const G = 1280, Y = 720, mobil = ${mobil}; AYAR.malzeme = gercekMalzeme; AYAR.mobil = mobil; await document.fonts.load('700 40px "Barlow C"').catch(() => 0);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, logarithmicDepthBuffer: false }); r.setPixelRatio(1); r.setSize(G, Y); r.shadowMap.enabled = !mobil; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping; document.body.append(r.domElement);
const s = new THREE.Scene(), kam = new THREE.PerspectiveCamera(50, G / Y, 0.3, 40000), gok = new Sky(); gok.scale.setScalar(30000); const u = gok.material.uniforms; u.turbidity.value = 2.2; u.rayleigh.value = 1.2; u.mieCoefficient.value = 0.004;
const yon = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(52), THREE.MathUtils.degToRad(35)); u.sunPosition.value.copy(yon); const os = new THREE.Scene(); os.add(gok); s.environment = new THREE.PMREMGenerator(r).fromScene(os).texture; s.environmentIntensity = 0.11; s.add(gok);
const g = new THREE.DirectionalLight('#fff2dc', 3.6); g.castShadow = true; g.shadow.mapSize.set(2048, 2048); Object.assign(g.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 400 }); g.shadow.bias = -0.0006; g.shadow.normalBias = 0.1; s.add(g, g.target); const hl = new THREE.HemisphereLight('#bfd4ec', '#5a5248', 0.45); s.add(hl);
s.fog = new THREE.Fog('#c3d3e2', 3000, 26000);
const b = TENDUREK_KUTU, h = new Float32Array(await (await fetch('/veri/tendurek.bin')).arrayBuffer()), iz = Object.assign(new Izgara(b, h), { ad: 'tendurek' }), uz = new Izgara({ x0: -60000, z0: -20000, dx: 200, dz: 200, nx: 400, nz: 400 }, new Float32Array(160000).fill(2300)), zemin = new Zemin(new Izgara({ x0: 1e6, z0: 1e6, dx: 1, dz: 1, nx: 2, nz: 2 }, new Float32Array(4)), uz, [iz]); zemin.hava = HAVA_U;
const k5 = 5, n5 = 62, h5 = new Float32Array(n5 * n5); for (let j = 0; j < n5; j++) for (let i = 0; i < n5; i++) h5[j * n5 + i] = h[j * k5 * b.nx + i * k5]; const uzakAg = new THREE.Mesh(araziOlustur(new Izgara({ x0: b.x0, z0: b.z0, dx: 200, dz: 200, nx: n5, nz: n5 }, h5), { duvar: 40 }), gercekMalzeme('arazi', { vertexColors: true, flatShading: true }, THREE)); uzakAg.name = 'arazi_tendurek'; s.add(uzakAg);
const olaylar = [], ctx = { kip: { aktifAd: 'yaya', konum: () => ({ x: kam.position.x, z: kam.position.z, y: kam.position.y }) }, etkilesim: { ekle: (o) => (olaylar.push(o), o), sil() {} }, ekonomi: { kazan() {}, para: 0 }, nav: { hedef() {} }, bildir() {} };
const V = await tendurekVeri((d) => '/veri/' + d), T = ortakKur({ ctx, sahne: s, zemin, mobil, maxAniso: 4, h, uzakAg }, V), say = (o) => { let c = 0, t = 0; o.traverseVisible((q) => { if (!(q.isMesh || q.isPoints)) return; const k = q.geometry; c++; t += (k.index?.count ?? k.attributes.position?.count ?? 0) / 3 * (q.isInstancedMesh ? q.count : k.instanceCount && Number.isFinite(k.instanceCount) ? k.instanceCount : 1); }); return c + ' çizim, ' + Math.round(t) + ' üçgen'; };
window.__kur = async (L) => { const o = []; for (const ad of PARCALAR.filter((p) => L.includes(p))) { const t0 = performance.now(), m = await import('/tendurek-' + ad + '.js'), p = await m.kur(T); T.parca[ad] = p ?? {}; if (p?.grup) s.add(p.grup); o.push(ad + ' ' + Math.round(performance.now() - t0) + ' ms'); } return o.join(' · '); };
window.__cek = async (K) => { const w = 960, bo = 540, c = document.createElement('canvas'); c.width = w * 2; c.height = bo * Math.ceil(K.length / 2); const q = c.getContext('2d'), bilgi = [];
  for (const [i, [ad, x, yy, z, bx, by, bz, fov = 50, ek = '']] of K.entries()) {
    const gece = ek === 'gece'; HAVA_U.kar.value = ek === 'kar' ? 1 : 0; HAVA_U.islaklik.value = ek === 'ıslak' ? 1 : 0; g.intensity = gece ? 0.14 : 3.6; g.color.set(gece ? '#9fb4ff' : '#fff2dc'); hl.intensity = gece ? 0.06 : 0.45; s.environmentIntensity = gece ? 0.012 : 0.11; gok.visible = !gece; s.background = new THREE.Color(gece ? '#0a1020' : '#c3d3e2'); s.fog.color.set(gece ? '#0a1020' : '#c3d3e2');
    kam.fov = fov; kam.updateProjectionMatrix(); kam.position.set(x, zemin.y(x, z) + yy, z); kam.lookAt(bx, zemin.y(bx, bz) + by, bz); kam.updateMatrixWorld(); const m = kam.getWorldDirection(new THREE.Vector3()).multiplyScalar(45).add(kam.position); m.y = zemin.y(m.x, m.z); g.target.position.copy(m); g.position.copy(m).addScaledVector(yon, 200); g.target.updateMatrixWorld();
    const D = { kx: x, ky: kam.position.y, kz: z, px: x, pz: z, py: zemin.y(x, z), kip: 'yaya', gece: +gece, saat: gece ? 23 : 11, kar: HAVA_U.kar.value, uzak: Math.hypot(x - TENDUREK.x, z - TENDUREK.z), t: 0 }; for (let n = 0; n < 150; n++) { D.t += 0.1; for (const p of Object.values(T.parca)) p.guncelle?.(0.1, D); }
    r.render(s, kam); await new Promise((c) => setTimeout(c, 60)); r.render(s, kam); const X = (i % 2) * w, Z = Math.floor(i / 2) * bo; q.drawImage(r.domElement, X, Z, w, bo); q.fillStyle = '#000a'; q.font = '20px sans-serif'; const yz = ad + (ek ? ' · ' + ek : ''); q.fillRect(X, Z, q.measureText(yz).width + 16, 28); q.fillStyle = '#fff'; q.fillText(yz, X + 8, Z + 20); bilgi.push(yz + ': ' + r.info.render.calls + ' çizim, ' + Math.round(r.info.render.triangles / 1000) + ' bin üçgen');
  }
  return { bilgi: Object.entries(T.parca).filter(([, p]) => p.grup).map(([a, p]) => a + ' ' + say(p.grup)).join(' | ') + '\\n' + bilgi.join('\\n') + '\\netkileşim: ' + olaylar.length, resim: c.toDataURL('image/jpeg', 0.9) }; };
window.__hazir = true;
</script>`;
let hata = 0; const br = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
for (const ad of adlar) {
  const S = await import(pathToFileURL(path.join(KOK, 'araclar/tendurek-sahne', ad + '.mjs')).href), p = await br.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', (e) => { hata++; console.log('HATA', e.message, (e.stack ?? '').split('\n')[1] ?? ''); }); p.on('console', (m) => { if ((m.type() === 'error' && !/favicon|404/.test(m.text())) || (m.type() === 'warning' && /shader|program/i.test(m.text()) && !/KHR_parallel/.test(m.text()))) { hata++; console.log('konsol', m.text().slice(0, 700)); } });
  await p.route('http://dag.test/**', (y) => { const u = decodeURIComponent(new URL(y.request().url()).pathname); if (u === '/') return y.fulfill({ contentType: 'text/html; charset=utf-8', body: SAYFA }); const f = path.join(ORNEK, u); return fs.existsSync(f) ? y.fulfill({ contentType: TUR[u.split('.').pop()] ?? 'application/octet-stream', body: fs.readFileSync(f) }) : y.fulfill({ status: 404, body: '' }); });
  try { await p.goto('http://dag.test/'); await p.waitForFunction(() => window.__hazir, null, { timeout: 120000 }); console.log('kuruluş:', await p.evaluate((L) => window.__kur(L), parcaSec ?? S.PARCA)); const c = await p.evaluate((K) => window.__cek(K), S.KARELER); console.log(c.bilgi); const f = path.join(CIK, ad + (mobil ? '-mobil' : '') + '.jpg'); fs.writeFileSync(f, Buffer.from(c.resim.split(',')[1], 'base64')); console.log(path.relative(KOK, f)); } catch (e) { hata++; console.log('HATA', e.message.slice(0, 500)); }
  await p.close();
}
await br.close(); console.log(hata ? `TOPLAM ${hata} sorun` : 'TOPLAM: sorun yok'); process.exit(hata ? 1 : 0);
