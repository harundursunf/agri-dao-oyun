// Oyunu açmadan kalıplı binaların görüntüsü (bina-kalip.js): düz ya da eğimli deneme zemininde, oyunun cephe malzemesiyle.
//   node araclar/kalip-studyo.mjs [toki3 toki4 toki6 lojman okul hastane belediye karsi] [--mobil] [--sade]   → ciktilar/kalip/<ad>[-mobil][-sade].jpg
import fs from 'node:fs';
import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), ORNEK = path.join(KOK, 'ornek'), CIK = path.join(KOK, 'ciktilar', 'kalip'), mobil = process.argv.includes('--mobil'), sade = process.argv.includes('--sade');
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const TUR = { js: 'text/javascript', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', ttf: 'font/ttf' };
const dik = (x0, z0, x1, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];
// ad: { b: binalar, k: kareler [ad, göz x, y, z, bakılan x, y, z, görüş açısı] }
const S = {
  toki3: { b: [{ kalip: 'toki3', kat: 3, taban: dik(-9.1, -6.2, 9.1, 6.2) }], k: [['kuzeybatı', -17, 3, -19, 0, 4, 0, 48], ['kuzey (giriş)', 0, 2, -22, 0, 4.5, 0, 45], ['güneydoğu', 17, 6, 19, 0, 4, 0, 48], ['yakın', -9, 1.7, -14, -4, 3.5, -5, 55]] },
  toki4: { b: [{ kalip: 'toki', kat: 4, taban: dik(-13.2, -10, 13.2, 10) }], k: [['çapraz', -24, 4, 26, 0, 6, 0, 48], ['uç', -34, 3, 0, 0, 6, 0, 45], ['uzun yüz', 0, 3, 32, 0, 6, 0, 50], ['yakın', -4, 1.7, 21, 1, 5, 9, 58]] },
  toki6: { b: [{ kalip: 'toki', kat: 6, taban: dik(-13.2, -10, 13.2, 10) }], k: [['çapraz', -28, 5, 30, 0, 9, 0, 48], ['yukarıdan', 26, 32, -30, 0, 10, 0, 45]] },
  lojman: { b: [{ kalip: 'lojman', kat: 5, taban: dik(-10.6, -12, 10.6, 12) }], k: [['çapraz', -24, 3, 26, 0, 7, 0, 48], ['yan', -34, 4, 0, 0, 7.5, 0, 42], ['yakın köşe', -14, 1.7, 18, -8, 6, 10, 62], ['yukarıdan', 24, 28, 26, 0, 9, 0, 45]] },
  okul: { o: [-9377, -1974], b: [{ kalip: 'okul', kat: 3, taban: dik(-9407, -1989.4, -9347, -1961.2) }], k: [['güneybatı', -9430, 4, -1930, -9385, 6, -1972, 48], ['kuzeybatı', -9436, 5, -2020, -9385, 6, -1978, 45], ['giriş', -9377, 2, -1938, -9377, 6, -1975, 60], ['yukarıdan', -9330, 45, -1920, -9377, 6, -1974, 42]] },
  hastane: { o: [-9395, -2150], b: [{ kalip: 'hastaneBati', kat: 2, taban: dik(-9448.3, -2202.5, -9393.8, -2097) }, { kalip: 'hastaneDogu', kat: 4, taban: dik(-9398, -2147.7, -9337, -2100.7) }, { kalip: 'hastaneKuzey', kat: 1, taban: dik(-9390.5, -2189.4, -9341, -2160) }],
    k: [['batıdan', -9505, 6, -2135, -9430, 6, -2145, 62], ['kuzeybatı', -9490, 14, -2235, -9420, 5, -2160, 52], ['acil', -9470, 2, -2122, -9445, 3.5, -2134, 55], ['güneybatı', -9480, 10, -2050, -9400, 8, -2120, 55], ['güneydoğu', -9310, 12, -2050, -9375, 7, -2125, 52], ['kuzeydoğu', -9310, 16, -2225, -9375, 5, -2160, 52], ['yukarıdan', -9470, 85, -2050, -9400, 0, -2145, 55], ['tam üstten', -9395, 150, -2149, -9395, 0, -2150, 48]] },
  belediye: { b: [{ kalip: 'belediye', kat: 4, yon: [-0.77, -0.64], taban: [17.6, -17, 33.4, -3.8, 15.9, 17.1, 0, 4].map((v, i) => (i % 2 ? v : v - 16.7)) }], k: [['ön (KB)', -26, 2.5, -18, 0, 7.5, 0, 50], ['ön köşe', -14, 2.5, -30, 0, 7, 0, 50], ['arka', 26, 6, 20, 0, 7, 0, 48], ['giriş yakın', -17, 1.7, -13, -6, 5, -4, 62]] },
  karsi: { b: [{ kalip: 'karkas', kat: 3, taban: dik(-8, -13, 8, 13) }, { kalip: 'hal', kat: 1, taban: dik(-32, -12, -14, 8), yon: [0, 1], kDam: '#8f3f3c' }, { kalip: 'terasli', kat: 3, katYuk: 3, dYuk: 3.8, dukkan: true, taban: dik(16, -14, 40, 16), cephe: '#cfdde6', zemin: '#c3ced6', onYuz: [2] }], k: [['karkas', -16, 3, 30, 0, 6, 0, 50], ['hal', -30, 2.5, 26, -22, 3, 0, 50], ['teraslı', 10, 3, 44, 27, 8, 0, 48], ['hepsi', 0, 22, 62, 2, 4, 0, 48]] },
};
const SAYFA = `<!doctype html><meta charset="utf-8"><style>body{margin:0;overflow:hidden}</style>
<script type="importmap">{"imports":{"three":"/lib/three.module.js","three/addons/":"/lib/jsm/"}}</script><script type="module">
import * as THREE from 'three';
import { Sky } from '/lib/jsm/objects/Sky.js';
import { AYAR, PALET } from '/sahne.js';
import { gercekMalzeme } from '/stiller/gercek.js';
import { binaYap, Toplayici, varsayilanTanim } from '/bina.js';
import { cepheMalzemesi } from '/bina-cephe.js';
import { tabelaGrupKur } from '/tabela.js';
AYAR.malzeme = gercekMalzeme; AYAR.mobil = ${mobil};
const G = 960, Y = 600, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(G, Y); r.shadowMap.enabled = ${!mobil}; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; document.body.append(r.domElement);
const s = new THREE.Scene(), kam = new THREE.PerspectiveCamera(45, G / Y, 0.3, 50000), gok = new Sky(); gok.scale.setScalar(20000); const u = gok.material.uniforms; u.turbidity.value = 2.2; u.rayleigh.value = 1.2; u.mieCoefficient.value = 0.004;
const yon = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(48), THREE.MathUtils.degToRad(-35)); u.sunPosition.value.copy(yon); // güneş güneybatıdan
const os = new THREE.Scene(); os.add(gok); s.environment = new THREE.PMREMGenerator(r).fromScene(os).texture; s.environmentIntensity = 0.12; s.add(gok);
const g = new THREE.DirectionalLight('#fff2dc', 2.6); g.castShadow = true; g.shadow.mapSize.set(4096, 4096); Object.assign(g.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 400 }); g.shadow.bias = -0.0005; g.shadow.normalBias = 0.04; g.position.copy(yon).multiplyScalar(180); s.add(g, g.target, new THREE.HemisphereLight('#bfd4ec', '#6a6258', 0.45));
const zem = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: '#8b8271', roughness: 0.95 })); zem.rotation.x = -Math.PI / 2; zem.receiveShadow = true; s.add(zem);
const beyaz = new THREE.DataTexture(new Uint8Array(16).fill(255), 2, 2); beyaz.needsUpdate = true;
const m = cepheMalzemesi(gercekMalzeme('bina', { vertexColors: true, map: beyaz }, THREE), { mobil: AYAR.mobil }), zemin = { y: () => 0 }, baglam = { PALET, yolMesafe: () => 99 };
window.__yap = (T, sade) => { const t = new Toplayici(), t0 = performance.now(), L = []; for (const b of T.b) { const v = Object.assign(varsayilanTanim({ id: 'a' + Math.random(), p: b.taban, kat: b.kat }, baglam), b), n0 = t.ni; const q = binaYap(v, zemin, t, baglam, { sade }); L.push(b.kalip + ' ' + (t.ni - n0) / 3 + (q.tabelalar.length ? ' (tabela ' + q.tabelalar.length + ')' : '')); if (q.tabelalar.length) { const tg = tabelaGrupKur(q.tabelalar, 8); s.add(tg); } }
  const ms = performance.now() - t0, a = new THREE.Mesh(t.geometri(), m); a.castShadow = a.receiveShadow = true; s.add(a); let nan = 0; for (const v of a.geometry.attributes.position.array) if (!Number.isFinite(v)) nan++;
  const [ox, oz] = T.o ?? [0, 0]; g.target.position.set(ox, 0, oz); g.position.copy(yon).multiplyScalar(180).add(g.target.position); zem.position.set(ox, 0, oz); const adam = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.3, 4, 12), new THREE.MeshStandardMaterial({ color: '#3a4a5c' })); adam.position.set(T.k[0][1] * 0.45 + T.k[0][4] * 0.55, 0.87, T.k[0][3] * 0.45 + T.k[0][6] * 0.55); s.add(adam); s.updateMatrixWorld(true);
  const c = document.createElement('canvas'), st = 2; c.width = G * st; c.height = Y * Math.ceil(T.k.length / st); const q = c.getContext('2d'); T.k.forEach(([ad, x, y, z, bx, by, bz, f], i) => { kam.fov = f; kam.updateProjectionMatrix(); kam.position.set(x, y, z); if (ad === 'tam üstten') kam.up.set(0, 0, -1); else kam.up.set(0, 1, 0); kam.lookAt(bx, by, bz); r.render(s, kam); r.render(s, kam); q.drawImage(r.domElement, (i % st) * G, Math.floor(i / st) * Y); q.font = '22px sans-serif'; q.fillStyle = '#fff'; q.strokeStyle = '#000'; q.lineWidth = 4; q.strokeText(ad, (i % st) * G + 12, Math.floor(i / st) * Y + 28); q.fillText(ad, (i % st) * G + 12, Math.floor(i / st) * Y + 28); });
  return { bilgi: L.join(' · ') + ' üçgen, ' + ms.toFixed(1) + ' ms' + (nan ? ' BOZUK SAYI ' + nan : ''), resim: c.toDataURL('image/jpeg', 0.9) }; };
window.__hazir = true;
</script>`;
fs.mkdirSync(CIK, { recursive: true }); let hata = 0; const ist = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const b = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
for (const ad of ist.length ? ist : Object.keys(S)) {
  const p = await b.newPage({ viewport: { width: 960, height: 600 } }); p.on('pageerror', (e) => { hata++; console.log('HATA', e.message); }); p.on('console', (m) => { if (m.type() === 'error') { hata++; console.log('konsol', m.text().slice(0, 600)); } });
  await p.route('http://kalip.test/**', (y) => { const u = decodeURIComponent(new URL(y.request().url()).pathname); if (u === '/') return y.fulfill({ contentType: 'text/html; charset=utf-8', body: SAYFA }); if (u === '/favicon.ico') return y.fulfill({ status: 204 }); const f = path.join(ORNEK, u); return fs.existsSync(f) ? y.fulfill({ contentType: TUR[u.split('.').pop()] ?? 'application/octet-stream', body: fs.readFileSync(f) }) : y.fulfill({ status: 404, body: '' }); });
  try { await p.goto('http://kalip.test/'); await p.waitForFunction(() => window.__hazir, null, { timeout: 60000 }); const c = await p.evaluate(([T, s]) => window.__yap(T, s), [S[ad], sade]); console.log(ad + ':', c.bilgi); fs.writeFileSync(path.join(CIK, ad + (mobil ? '-mobil' : '') + (sade ? '-sade' : '') + '.jpg'), Buffer.from(c.resim.split(',')[1], 'base64')); } catch (e) { hata++; console.log('HATA', ad, e.message.slice(0, 600)); }
  await p.close();
}
await b.close(); console.log(hata ? `TOPLAM ${hata} sorun` : 'TOPLAM: sorun yok'); process.exit(hata ? 1 : 0);
