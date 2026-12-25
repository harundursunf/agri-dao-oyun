// Bütün araçların stüdyosu: dış görünüş, kabin (düz, sol, sağ, aşağı, yukarı, arka) ve kabin sızıntı denetimi.
//   node araclar/arac-studyo.mjs [etiket] [tur,tur,...] [--sahne=dis,kabin,sizinti,kir] [--mobil] [--isin=tur:x,y,z;x,y,z] [--piksel=tur:yüz,a,b;...] (yüz 'ekran': kabin karesindeki piksel)
// Çıktı: ciktilar/arac/<etiket>-<tur>-<sahne>.jpg (her sahne tek sayfada birleşik kareler) ve metin raporu.
// Sızıntı: zemin, gök ve aracın dışa bakan boyalı gövdesi macenta, camlar opak siyah çizilir; gözden altı yöne bakılır.
// Macenta piksel = camdan başka bir yerden dışarısı görünüyor (gövde tek yüzlüdür: kapatılmamış her açıklık belli olur).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = Number(process.env.PORT_STUDYO ?? 8187);
const CIK = path.join(KOK, 'ciktilar', 'arac'); fs.mkdirSync(CIK, { recursive: true });
const arg = process.argv.slice(2), bayrak = Object.fromEntries(arg.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const [etiket = 'bak', turler = 'sedan,taksi,station,hatchback,sportif,makam,suv,luks,spor,pikap,kamyonet,minibus,panelvan,kesif'] = arg.filter((a) => !a.startsWith('--'));
const SAHNE = String(bayrak.sahne ?? 'dis,kabin,sizinti').split(','), mobil = !!bayrak.mobil;
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs'); // GitHub'da: PLAYWRIGHT=playwright-core TARAYICI=chrome
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });

const SAYFA = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Araç stüdyosu</title><style>html,body{margin:0;background:#1a1c20;overflow:hidden}</style>
<script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script></head><body><script type="module">
import * as THREE from 'three';
import { Sky } from '/lib/jsm/objects/Sky.js';
import { aracModeliOlustur } from '/araclar-modeller.js';
import { kirKur } from '/arac-kir.js';
const mobil = ${mobil};
const G = 1280, Y = 720;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setPixelRatio(1); r.setSize(G, Y); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05; document.body.appendChild(r.domElement);
const sahne = new THREE.Scene(), kam = new THREE.PerspectiveCamera(42, G / Y, 0.05, 50000);
const gok = new Sky(); gok.scale.setScalar(20000);
const u = gok.material.uniforms; u.turbidity.value = 2.2; u.rayleigh.value = 1.2; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
const yon = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(50), THREE.MathUtils.degToRad(-45)); u.sunPosition.value.copy(yon);
const pm = new THREE.PMREMGenerator(r), os = new THREE.Scene(); os.add(gok);
sahne.environment = pm.fromScene(os).texture; sahne.environmentIntensity = 0.11; sahne.add(gok);
const gunes = new THREE.DirectionalLight('#fff2dc', 3.6); gunes.position.copy(yon).multiplyScalar(28); gunes.castShadow = true; gunes.shadow.mapSize.set(2048, 2048);
Object.assign(gunes.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 70 }); gunes.shadow.bias = -0.0004; sahne.add(gunes, gunes.target);
sahne.add(new THREE.HemisphereLight('#bfd4ec', '#5a5248', 0.45));
const zem = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ color: '#5c5a55', roughness: 0.92 })); zem.rotation.x = -Math.PI / 2; zem.receiveShadow = true; sahne.add(zem);
let m = null;
window.__kur = (tur) => { window.__tur = tur;
  if (m) sahne.remove(m.grup);
  m = aracModeliOlustur(tur, ${bayrak.sade ? '{ mobil, ic: false }' : '{ mobil }'}); window.__m = m; ${SAHNE.includes('kir') ? 'window.__kirMalz = kirKur(m, { mobil })?.malzemeSayisi;' : ''} sahne.add(m.grup); m.grup.updateMatrixWorld(true);
  if (m.tekerlerAyarla) m.tekerlerAyarla([m.R, m.R, m.R, m.R], [0, 0, 0, 0], 0, 0);
  const k = new THREE.Box3().setFromObject(m.grup); return { min: k.min.toArray(), max: k.max.toArray() };
};
window.__rapor = () => {
  const l = []; let c = 0, t = 0, sc = 0, st = 0;
  m.grup.traverse((o) => { if (!o.isMesh && !o.isInstancedMesh) return; let v = true; for (let p = o; p; p = p.parent) v = v && p.visible; const g = o.geometry, n = Math.round((g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3 * (o.isInstancedMesh ? o.count : 1));
    if (v && n) { const k = Array.isArray(o.material) ? o.material.length : 1; if (o.isSkinnedMesh) { sc += k; st += n; } else { c += k; t += n; } } const mt = Array.isArray(o.material) ? o.material[0] : o.material; l.push((o.name || '-') + ':' + n + (v ? '' : '(gizli)') + ' ' + (mt?.name || mt?.type) + (mt?.transparent ? ' saydam' : '') + ' yüz' + mt?.side); });
  return { cizim: c, ucgen: t, sc, st, liste: l, goz: m.kabinGoz ? m.kabinGoz(new THREE.Vector3()).toArray() : null };
};
const cek = () => { r.render(sahne, kam); r.render(sahne, kam); };
window.__ciz = (x, y, z, bx, by, bz, fov = 42) => { kam.fov = fov; kam.near = 0.05; kam.updateProjectionMatrix(); kam.position.set(x, y, z); kam.up.set(0, 1, 0); kam.lookAt(bx, by, bz); cek(); };
// oyundaki kabin kamerasıyla aynı (kabin.js): 66° görüş, 0,155 rad aşağı
window.__kabin = (yaw = 0, egim = 0.155, dir = 0) => {
  m.icGorunum?.(true); if (m.direksiyon) m.direksiyon.rotation.z = dir; for (const o of m.onlar ?? []) o.rotation.y = Math.max(-0.62, Math.min(0.62, dir / 19));
  m.ibreler?.hiz?.(48); m.ibreler?.devir?.(2300); m.ibreler?.vites?.(3); m.grup.updateMatrixWorld(true);
  const g = m.kabinGoz(new THREE.Vector3()); kam.fov = 66; kam.near = 0.05; kam.updateProjectionMatrix(); kam.position.copy(g);
  kam.quaternion.setFromEuler(new THREE.Euler(egim, yaw, 0, 'YXZ')); kam.rotateY(Math.PI); kam.updateMatrixWorld(true); if (!sizintiAcik) m.aynalar?.ciz(r, sahne, kam, { hepsi: true }); cek();
};
// ayna denemesi: tazelemeden hemen sonraki tek çizimde aynanın ortası (siyah kalmamalı)
window.__aynaTek = (hazirla = null) => { window.__kabin(0, 0.155, 0); const a = m.aynalar; if (!a) return null; const gl = r.getContext(), yer = () => a.aynalar[0].c.clone().applyMatrix4(a.mesh.matrixWorld).project(kam), son = {}; let P = yer(); if (P.z < 1 && Math.abs(P.x) > 0.75) { window.__kabin(-0.45 * Math.sign(P.x), 0.155, 0); P = yer(); } if (Math.abs(P.x) > 0.95 || P.z > 1) { window.__kabin(1.1, 0.2, 0); P = yer(); } // iç aynası olmayan araçta sol aynaya bak
  const oku = () => { const p = new Uint8Array(4); gl.readPixels(Math.round((P.x * 0.5 + 0.5) * G) - 12, Math.round((P.y * 0.5 + 0.5) * Y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); return [...p].slice(0, 3); };
  son.durgun = (r.render(sahne, kam), oku()); a.ciz(r, sahne, kam); r.render(sahne, kam); son.tek = oku(); r.render(sahne, kam); son.ikinci = oku();
  a.ciz(r, sahne, kam); r.resetState(); r.render(sahne, kam); son.sifirla = oku(); a.ciz(r, sahne, kam); gl.finish(); r.render(sahne, kam); son.finish = oku(); son.hata = gl.getError(); return son; };
// ayna atlasını düz kareye yaz (deneme)
window.__atlas = () => { const t = m.aynalar?.doku; if (!t) return false; const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: t } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D t; varying vec2 v; void main(){ gl_FragColor = vec4(texture2D(t, v).rgb, 1.0); }', depthTest: false })); q.frustumCulled = false; const sc = new THREE.Scene(); sc.add(q); r.render(sc, kam); return true; };
window.__dis = () => { m.icGorunum?.(false); if (m.direksiyon) m.direksiyon.rotation.z = 0; for (const o of m.onlar ?? []) o.rotation.y = 0.35; };
// birleşik sayfa
let pano = null, pc = null, pn = 0, psut = 3; const PG = 800, PY = 450;
window.__pano = (n, sut = 3) => { psut = sut; pano = document.createElement('canvas'); pano.width = PG * sut; pano.height = PY * Math.ceil(n / sut); pc = pano.getContext('2d'); pn = 0; };
window.__ekle = (yazi) => { const x = (pn % psut) * PG, y = Math.floor(pn / psut) * PY; pc.drawImage(r.domElement, x, y, PG, PY); pc.font = '600 20px system-ui'; pc.fillStyle = '#000a'; pc.fillRect(x, y, pc.measureText(yazi).width + 16, 28); pc.fillStyle = '#fff'; pc.fillText(yazi, x + 8, y + 20); pn++; };
window.__panoAl = () => pano.toDataURL('image/jpeg', 0.88);
// ---- sızıntı ----
const macM = new THREE.MeshBasicMaterial({ color: '#ff00ff', toneMapped: false }), karaM = new THREE.MeshBasicMaterial({ color: '#000', side: THREE.DoubleSide }), griM = new THREE.MeshBasicMaterial({ color: '#777777', toneMapped: false });
const saklanan = [], gizlenen = []; let sizintiAcik = false;
const macOn = new THREE.MeshBasicMaterial({ color: '#ff00ff', toneMapped: false });
// üstü açık roadster ve 4x4 (gövde ağında içeriden görünen yüzler var): yalnız gövdenin ARKA yüzü ve aracın altındaki yol sayılır
const arkaMac = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'void main() { gl_FragColor = gl_FrontFacing ? vec4(0.1, 0.1, 0.1, 1.0) : vec4(1.0, 0.0, 1.0, 1.0); }' });
const altYol = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 3.8).rotateX(-Math.PI / 2).translate(0, 0.004, 0), macM); altYol.visible = false; sahne.add(altYol);
window.__sizinti = (acik) => {
  sizintiAcik = acik;
  altYol.visible = false; if (!acik) { for (const o of gizlenen) o.visible = true; gizlenen.length = 0; for (const [o, mt] of saklanan) o.material = mt; saklanan.length = 0; zem.visible = true; gok.visible = true; sahne.background = null; return; }
  zem.visible = true; saklanan.push([zem, zem.material]); zem.material = macM; gok.visible = false; sahne.background = new THREE.Color('#ff00ff');
  const acikMod = /^(spor|kesif)$/.test(window.__tur ?? ''); if (acikMod) { zem.visible = false; altYol.visible = true; sahne.background = new THREE.Color('#101010'); }
  m.grup.traverse((o) => { if (!o.isMesh) return; if (o.isSkinnedMesh) { if (o.visible) { o.visible = false; gizlenen.push(o); } return; } if (/_ic$|aynalar$/.test(o.name || '')) return; const mt = Array.isArray(o.material) ? o.material[0] : o.material; const ad = (o.name || '').toLowerCase();
    if (mt.transparent || /cam$|_cam|cam_|glass/.test(ad)) { saklanan.push([o, o.material]); o.material = karaM; }
    else if (/govde|boya|teker|plaka/.test(ad) && !/surucu/.test(ad)) { saklanan.push([o, o.material]); o.material = acikMod ? arkaMac : macOn; } });
};
const KUP = 512, RT = new THREE.WebGLRenderTarget(KUP, KUP), kk = new THREE.PerspectiveCamera(90, 1, 0.03, 500);
const YUZ = { on: [0, 0, 1], arka: [0, 0, -1], sol: [1, 0, 0], sag: [-1, 0, 0], alt: [0, -1, 0.001], ust: [0, 1, 0.001] };
window.__tara = (kay = [0, 0, 0], aynali = false) => {
  m.grup.updateMatrixWorld(true); const g = m.kabinGoz(new THREE.Vector3()).toArray(); if (aynali) g[0] = -g[0]; g[0] += kay[0]; g[1] += kay[1]; g[2] += kay[2];
  const son = {}, p = new Uint8Array(KUP * KUP * 4);
  for (const [ad, y] of Object.entries(YUZ)) {
    kk.position.set(...g); kk.up.set(0, 1, 0); kk.lookAt(g[0] + y[0], g[1] + y[1], g[2] + y[2]); r.setRenderTarget(RT); r.render(sahne, kk); r.render(sahne, kk); r.readRenderTargetPixels(RT, 0, 0, KUP, KUP, p); r.setRenderTarget(null);
    const mk = (i) => p[i * 4] > 200 && p[i * 4 + 1] < 70 && p[i * 4 + 2] > 200; let kalin = 0; const izli = new Uint8Array(KUP * KUP), ic = (i) => mk(i) && mk(i - 1) && mk(i + 1) && mk(i - KUP) && mk(i + KUP), obek = [];
    for (let b = 1; b < KUP - 1; b++) for (let a = 1; a < KUP - 1; a++) { const i = b * KUP + a; if (izli[i] || !ic(i)) continue;
      const y = [i], l = []; izli[i] = 1; while (y.length) { const q = y.pop(); l.push(q); const qx = q % KUP, qy = (q / KUP) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = qx + dx, z = qy + dy; if (x < 1 || z < 1 || x >= KUP - 1 || z >= KUP - 1) continue; const j = z * KUP + x; if (!izli[j] && ic(j)) { izli[j] = 1; y.push(j); } } }
      kalin += l.length; if (l.length > 6) obek.push(l); }
    // her öbeğin ortasına en yakın pembe piksel: ışın atmak için
    obek.sort((p, q) => q.length - p.length); const bas = obek.slice(0, 5).map((l) => { const mx = l.reduce((t, i) => t + i % KUP, 0) / l.length, my = l.reduce((t, i) => t + ((i / KUP) | 0), 0) / l.length; let en = l[0], ed = 1e9; for (const i of l) { const d2 = (i % KUP - mx) ** 2 + (((i / KUP) | 0) - my) ** 2; if (d2 < ed) { ed = d2; en = i; } } return [l.length, en % KUP, (en / KUP) | 0]; });
    if (kalin > 20) son[ad] = [kalin, bas];
  }
  return { son, g };
};
window.__yuz = (g, ad) => { const y = YUZ[ad]; window.__ciz(g[0], g[1], g[2], g[0] + y[0], g[1] + y[1], g[2] + y[2], 90); };
window.__isin = (h, adet = 8) => { const g = m.kabinGoz(new THREE.Vector3()), d = new THREE.Vector3(...h).sub(g).normalize(), rc = new THREE.Raycaster(g, d, 0.01, 30);
  return rc.intersectObject(m.grup, true).slice(0, adet).map((k) => (k.object.name || k.object.type) + ' u=' + k.distance.toFixed(3) + ' p=[' + k.point.toArray().map((v) => v.toFixed(3)) + '] n=[' + (k.face ? k.face.normal.toArray().map((v) => v.toFixed(2)) : '') + ']'); };
// küp yüzündeki piksele ışın (512'lik yüz, sol alt köşeden): yüzü bize dönük olmayan üçgenler de sayılır (arka)
window.__piksel = (yuz, a, b, adet = 6, goz = null) => { const g = goz ? new THREE.Vector3(...goz) : m.kabinGoz(new THREE.Vector3()), y = YUZ[yuz] ?? YUZ.on; kk.position.copy(g); kk.up.set(0, 1, 0); kk.lookAt(g.x + y[0], g.y + y[1], g.z + y[2]); kk.updateMatrixWorld(true);
  const rc = new THREE.Raycaster(); if (yuz === 'ekran') { window.__kabin(0, 0.155, 0); rc.setFromCamera(new THREE.Vector2(a / G * 2 - 1, 1 - b / Y * 2), kam); } else rc.setFromCamera(new THREE.Vector2((a + 0.5) / KUP * 2 - 1, (b + 0.5) / KUP * 2 - 1), kk); rc.near = 0.01; rc.far = 30; const l = [];
  m.grup.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || !o.visible || !o.geometry.attributes.position?.count) return; const e = o.material; o.material = karaM; rc.intersectObject(o, false, l); o.material = e; });
  return l.sort((p, q) => p.distance - q.distance).slice(0, adet).map((k) => { const n = k.face.normal.clone().transformDirection(k.object.matrixWorld); return (k.object.name || '-') + (n.dot(rc.ray.direction) < 0 ? ' ÖN' : ' arka') + ' u=' + k.distance.toFixed(3) + ' [' + k.point.toArray().map((v) => v.toFixed(3)) + '] n=[' + n.toArray().map((v) => v.toFixed(2)) + ']'; }); };
window.__kir = (c, t, k) => { m.kirAyarla?.(c, t); m.karAyarla?.(k); return !!m.kirAyarla; };
window.__hazir = true;
</script></body></html>`;

let hata = 0;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(120); }
  const tarayici = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
  s.on('pageerror', (e) => { hata++; console.log('sayfa hatası:', e.message); });
  s.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /shader|program/i.test(m.text()))) { hata++; console.log(m.type() + ':', m.text().slice(0, 600)); } });
  await s.route(`http://localhost:${PORT}/__arac.html*`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: SAYFA }));
  await s.goto(`http://localhost:${PORT}/__arac.html`); await s.waitForFunction(() => window.__hazir, null, { timeout: 60000 });
  const kaydet = async (tur, ad) => { const d = await s.evaluate(() => window.__panoAl()); fs.writeFileSync(path.join(CIK, `${etiket}-${tur}-${ad}${mobil ? '-mobil' : ''}${bayrak.sade ? '-sade' : ''}.jpg`), Buffer.from(d.split(',')[1], 'base64')); };
  for (const tur of turler.split(',')) {
    const k = await s.evaluate((t) => window.__kur(t), tur); await s.evaluate(() => window.__ciz(5, 2, 6, 0, 0.8, 0)); await bekle(900);
    await s.evaluate(() => { if (window.__m.kabinGoz) window.__kabin(0, 0.155, 0); });
    if (bayrak.yap) await s.evaluate((k) => new Function('m', k)(window.__m), String(bayrak.yap)); // --yap="m.kapiAc(1)"
    const isikMs = Date.now(); try { await s.waitForFunction(() => { if (!window.__m.aynalar || window.__m.grup.userData.kabinIsikHazir) return true; window.__kabin(0, 0.155, 0); return false; }, null, { timeout: process.env.TARAYICI ? 90000 : 20000, polling: 100 }); } catch { hata++; console.log('  kabin ışığı bitmedi'); }
    const isikSure = Date.now() - isikMs;
    const rp = await s.evaluate(() => window.__rapor());
    console.log(`\n== ${tur}: ${rp.cizim} çizim, ${rp.ucgen} üçgen (+ sürücü ${rp.sc} / ${rp.st}) · göz ${rp.goz?.map((v) => v.toFixed(2))} · kutu ${k.min.map((v) => v.toFixed(2))} .. ${k.max.map((v) => v.toFixed(2))}`);
    if (isikSure > 150) console.log(`  kabin ışığı ${isikSure} ms`);
    if (bayrak.liste) console.log('  ' + rp.liste.join('\n  '));
    const L = k.max[2] - k.min[2], H = k.max[1], o = Math.max(1, L / 4.4);
    if (SAHNE.includes('dis')) {
      await s.evaluate(() => { window.__dis(); window.__pano(6, 3); });
      for (const [ad, p] of [['ön', [4.2 * o, 1.7 * o, 5.2 * o, 0, H * 0.45, 0.1, 40]], ['arka', [-4.2 * o, 1.8 * o, -5.3 * o, 0, H * 0.45, -0.1, 40]], ['yan', [7.4 * o, 1.1, 0, 0, H * 0.48, 0, 38]], ['teker', [2.6, 0.75, 2.7, 0.7, 0.4, 1.3, 34]], ['ön yakın', [1.1, 1.0, 4.6 * o, 0, 0.7, 1.8, 36]], ['camdan içi', [2.3, 1.5 * Math.max(1, H / 1.5), 1.3, 0.1, H * 0.62, -0.1, 40]]]) { await s.evaluate(([p, a]) => { window.__ciz(...p); window.__ekle(a); }, [p, `${tur} ${ad}`]); }
      await kaydet(tur, 'dis');
      if (bayrak.yakin) { let q = 0; for (const g of String(bayrak.yakin).split(';')) { await s.evaluate((p) => window.__ciz(...p), g.split(',').map(Number)); fs.writeFileSync(path.join(CIK, `${etiket}-${tur}-yakin${q++ || ''}.jpg`), Buffer.from((await s.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', 0.9))).split(',')[1], 'base64')); } } // --yakin="x,y,z,hx,hy,hz,açı;..."
    }
    if (rp.goz) { const t = await s.evaluate(() => window.__aynaTek()); if (t) { const siyah = t.tek.reduce((a, b) => a + b, 0) < 12; if (siyah || bayrak.liste) console.log('  ayna tek çizim', JSON.stringify(t)); if (siyah) { hata++; console.log('  AYNA SİYAH'); } } }
    if (SAHNE.includes('kabin') && rp.goz) {
      if (bayrak.atlas) for (const [ad, p] of [['kabin', [0, 0.155, 0]], ['sol', [1.1, 0.2, 0]]]) { await s.evaluate((p) => { window.__kabin(...p); window.__atlas(); }, p); fs.writeFileSync(path.join(CIK, `${etiket}-${tur}-atlas-${ad}.jpg`), Buffer.from((await s.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', 0.9))).split(',')[1], 'base64')); }
      if (bayrak.buyuk) { const B = { kabin: [0, 0.155, 0], hafifsol: [0.35, 0.2, 0], sol: [1.1, 0.2, 0], sag: [-0.9, 0.2, 0], sagasagi: [-0.8, 0.65, 0], arka: [2.6, 0.12, 0], asagi: [0, 0.75, 0] }; for (const ad of String(bayrak.buyuk).split(',')) { await s.evaluate((p) => window.__kabin(...p), B[ad] ?? B.kabin); fs.writeFileSync(path.join(CIK, `${etiket}-${tur}-buyuk-${ad}.jpg`), Buffer.from((await s.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', 0.9))).split(',')[1], 'base64')); } }
      await s.evaluate(() => window.__pano(9, 3));
      for (const [ad, p] of [['kabin', [0, 0.155, 0]], ['direksiyon 90°', [0, 0.155, 1.57]], ['direksiyon 200°', [0, 0.155, -3.5]], ['sol', [1.1, 0.2, 0]], ['sağ', [-0.9, 0.2, 0]], ['aşağı', [0, 0.75, 0]], ['sağ aşağı', [-0.8, 0.65, 0]], ['yukarı', [-0.3, -0.45, 0]], ['arka', [2.6, 0.12, 0]]]) await s.evaluate(([p, a]) => { window.__kabin(...p); window.__ekle(a); }, [p, `${tur} ${ad}`]);
      await kaydet(tur, 'kabin');
    }
    if (SAHNE.includes('sizinti') && rp.goz) {
      await s.evaluate(() => { window.__kabin(0, 0.155, 0); window.__sizinti(true); }); const bulunan = [];
      if (typeof bayrak.isin === 'string' && bayrak.isin.startsWith(tur + ':')) for (const h of bayrak.isin.slice(tur.length + 1).split(';')) console.log(`  ışın ${h}\n    ` + (await s.evaluate((h) => window.__isin(h), h.split(',').map(Number))).join('\n    '));
      if (typeof bayrak.piksel === 'string' && bayrak.piksel.startsWith(tur + ':')) for (const h of bayrak.piksel.slice(tur.length + 1).split(';')) { const [y, a, b] = h.split(','); console.log(`  piksel ${h}\n    ` + (await s.evaluate(([y, a, b]) => window.__piksel(y, a, b), [y, Number(a), Number(b)])).join('\n    ')); }
      for (const [ad, kay, ay, sol] of [['düz', [0, 0, 0], false, 0], ['kırık', [0, 0, 0], false, 7], ['alçak', [0, -0.07, 0.06], false, -7], ['yolcu', [0, -0.05, 0], true, 0]]) {
        await s.evaluate((d) => window.__kabin(0, 0.155, d), sol);
        const { son, g } = await s.evaluate(([k, a]) => window.__tara(k, a), [kay, ay]);
        for (const [y, v] of Object.entries(son)) { bulunan.push([ad, y, v, g]); }
      }
      if (!bulunan.length) console.log('  sızıntı yok'); else { hata++; console.log('  SIZINTI ' + bulunan.map(([a, y, v]) => `${a}/${y}:${v[0]}`).join(' ')); }
      if (bulunan.length) for (const [a, y, v, g] of bulunan.filter((b, i) => bulunan.findIndex((c) => c[1] === b[1]) === i)) for (const [n, px, py] of v[1]) console.log(`   ${a}/${y} ${n}px @${px},${py}: ` + (await s.evaluate(([y, a, b, g]) => window.__piksel(y, a, b, 3, g), [y, px, py, g])).join(' | '));
      const goster = bulunan.filter((b, i) => bulunan.findIndex((c) => c[1] === b[1]) === i).slice(0, 6);
      if (goster.length) { await s.evaluate((n) => window.__pano(n, 3), goster.length); for (const [a, y, , g] of goster) await s.evaluate(([g, y, a]) => { window.__yuz(g, y); window.__ekle(a); }, [g, y, `${tur} ${a} ${y}`]); await kaydet(tur, 'sizinti'); }
      await s.evaluate(() => { window.__sizinti(false); });
    }
    if (SAHNE.includes('kir')) {
      const v = await s.evaluate(() => { window.__dis(); window.__pano(6, 3); return window.__kir(0, 0, 0); });
      if (!v) console.log('  kir yok');
      for (const [ad, c, t, kr, p] of [['çamur 0,5', 0.5, 0.1, 0, 0], ['çamur 1', 1, 0, 0, 0], ['toz', 0, 0.8, 0, 0], ['kar 1', 0, 0, 1, 0], ['çamur arka', 0.9, 0, 0, 1], ['çamur teker', 1, 0, 0, 2]]) await s.evaluate(([c, t, kr, p, a, o, H]) => { window.__kir(c, t, kr); const P = [[4.2 * o, 1.6 * o, 5.2 * o, 0, H * 0.45, 0.1, 40], [-4.2 * o, 1.8 * o, -5.3 * o, 0, H * 0.45, 0, 40], [2.6, 0.75, 2.7, 0.7, 0.4, 1.3, 34]][p]; window.__ciz(...P); window.__ekle(a); }, [c, t, kr, p, `${tur} ${ad}`, o, H]);
      await s.evaluate(() => window.__kir(0, 0, 0)); await kaydet(tur, 'kir');
    }
  }
  await tarayici.close();
} finally { sunucu.kill(); }
console.log(hata ? `\nTOPLAM ${hata} sorun` : '\nTOPLAM: sorun yok');
