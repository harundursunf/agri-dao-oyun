// Oyunu açmadan küçük eşyaların görüntüsü: iş tahtası (is-noktasi.js) ve taşınan yük (yuk.js). Sunucu başlatmaz, dosyaları doğrudan verir.
//   node araclar/esya-studyo.mjs tahta|yuk|ev|erzak|esya|hayvan|balon [--mobil]      → ciktilar/esya/<sahne>[-mobil].jpg
//   Bilgisayarı yormadan: node araclar/uzak.mjs "npm i --no-save playwright-core >/dev/null && PLAYWRIGHT=playwright-core TARAYICI=chrome node araclar/esya-studyo.mjs tahta" --dal deneme-arac
import fs from 'node:fs';
import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), ORNEK = path.join(KOK, 'ornek'), CIK = path.join(KOK, 'ciktilar', 'esya'), mobil = process.argv.includes('--mobil'), sahneler = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const TUR = { js: 'text/javascript', ttf: 'font/ttf', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', css: 'text/css' };
const SAYFA = `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:'Barlow C';font-weight:700 800;src:url(/yazi/BarlowCondensed-Bold.ttf) format('truetype')}body{margin:0;overflow:hidden}</style>
<script type="importmap">{"imports":{"three":"/lib/three.module.js","three/addons/":"/lib/jsm/"}}</script><script type="module">
import * as THREE from 'three';
import { Sky } from '/lib/jsm/objects/Sky.js';
import { HAVA_U, dokuEkle } from '/stiller/ortak.js';
await document.fonts.load('700 40px "Barlow C"').catch(() => 0);
const G = 1280, Y = 720, mobil = ${mobil}, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(G, Y); r.shadowMap.enabled = !mobil; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping; document.body.append(r.domElement);
const s = new THREE.Scene(), kam = new THREE.PerspectiveCamera(40, G / Y, 0.05, 50000), gok = new Sky(); gok.scale.setScalar(20000);
const u = gok.material.uniforms; u.turbidity.value = 2.2; u.rayleigh.value = 1.2; u.mieCoefficient.value = 0.004;
const yon = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(50), THREE.MathUtils.degToRad(35)); u.sunPosition.value.copy(yon);
const os = new THREE.Scene(); os.add(gok); s.environment = new THREE.PMREMGenerator(r).fromScene(os).texture; s.environmentIntensity = 0.11; s.add(gok);
const g = new THREE.DirectionalLight('#fff2dc', 3.6); g.position.copy(yon).multiplyScalar(28); g.castShadow = true; g.shadow.mapSize.set(2048, 2048); Object.assign(g.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 70 }); g.shadow.bias = -0.0004; s.add(g, g.target);
const h = new THREE.HemisphereLight('#bfd4ec', '#5a5248', 0.45); s.add(h);
const zem = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), dokuEkle(new THREE.MeshStandardMaterial({ color: '#7d6f56', roughness: 0.95 }), [[0.9, 0.05]], { havaTur: 'genel' })); zem.rotation.x = -Math.PI / 2; zem.receiveShadow = true; s.add(zem);
const isik = (ek) => { const gece = ek === 'gece'; HAVA_U.kar.value = ek === 'kar' ? 1 : 0; g.intensity = gece ? 0.12 : 3.6; g.color.set(gece ? '#9fb4ff' : '#fff2dc'); h.intensity = gece ? 0.05 : 0.45; s.environmentIntensity = gece ? 0.012 : 0.11; gok.visible = !gece; s.background = new THREE.Color('#0a1020'); r.toneMappingExposure = gece ? 1.6 : 1.05; };
const say = (o) => { let c = 0, t = 0; o.traverse((q) => { if (!q.isMesh || !q.visible) return; const k = q.geometry; c++; t += (k.index?.count ?? k.attributes.position.count) / 3 * (q.isInstancedMesh ? q.count : 1); }); return c + ' çizim, ' + Math.round(t) + ' üçgen'; };
// kareler yan yana tek resme: [ad, x, y, z, bakx, baky, bakz, fov, ek, hazirla]
function kareler(L, sutun = 2) { const w = 960, b = 540, c = document.createElement('canvas'); c.width = w * sutun; c.height = b * Math.ceil(L.length / sutun); const q = c.getContext('2d');
  L.forEach(([ad, x, y, z, bx, by, bz, fov, ek, hazirla], i) => { hazirla?.(); isik(ek); kam.fov = fov; kam.updateProjectionMatrix(); kam.position.set(x, y, z); kam.lookAt(bx, by, bz); r.render(s, kam); r.render(s, kam); const X = (i % sutun) * w, Z = Math.floor(i / sutun) * b; q.drawImage(r.domElement, X, Z, w, b); q.fillStyle = 'rgba(0,0,0,0.6)'; q.font = '700 24px "Barlow C", sans-serif'; q.fillRect(X, Z, q.measureText(ad).width + 20, 34); q.fillStyle = '#fff'; q.fillText(ad, X + 10, Z + 25); });
  return c.toDataURL('image/jpeg', 0.9); }
const adam = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.3, 4, 12), new THREE.MeshStandardMaterial({ color: '#3a4a5c' })); adam.castShadow = true; // boy ölçüsü: 1,74 m
window.__sahne = {
  async tahta() {
    const { isNoktalariKur } = await import('/is-noktasi.js'), t0 = performance.now(), N = isNoktalariKur({ etkilesim: { ekle: () => ({}), sil() {} } }, { sahne: s, zemin: { y: () => 0 }, mobil });
    N.ekle({ id: 'a', tur: 'koy', ad: 'Yiğityatağı', x: 0, z: 0, yon: 0, isler: ['tasima', 'tarla'] }); N.yapiKur('a'); const ms = Math.round(performance.now() - t0); adam.position.set(2.1, 0.87, 0.5); s.add(adam);
    return { bilgi: 'tahta: ' + say(s.getObjectByName('is_tahtasi_a')) + ', kuruluş ' + ms + ' ms', resim: kareler([['yakın', 0.5, 1.7, 3.6, 0, 1.75, 0, 42], ['ilanlar', -0.35, 1.6, 1.75, -0.35, 1.52, 0, 42], ['uzak', 5.5, 2, 11, 0, 1.6, 0, 40], ['arka', -2.6, 1.7, -3.8, 0, 1.7, 0, 42], ['saçak altı', 1.5, 0.9, 1.9, 0.9, 2.7, 0, 50], ['çatı', 2.2, 4.2, 3.2, 0, 2.7, 0, 42], ['kar', 1.8, 1.9, 4.2, 0, 1.7, 0, 42, 'kar'], ['gece', 0.5, 1.7, 3.6, 0, 1.75, 0, 42, 'gece']]) };
  },
  async yuk() {
    const { URUNLER, yukKur } = await import('/yuk.js'), { aracModeliOlustur } = await import('/araclar-modeller.js'), K = yukKur({ mobil }), A = {}; let m = null;
    for (const t of ['pikap', 'kamyonet']) { A[t] = aracModeliOlustur(t, { mobil }); A[t].tekerlerAyarla?.([A[t].R, A[t].R, A[t].R, A[t].R], [0, 0, 0, 0], 0, 0); }
    const koy = (t, i, n) => () => { for (const a in A) A[a].grup.removeFromParent(); s.add(A[t].grup); m?.removeFromParent(); m = K.yigin(URUNLER[i], n); K.kasayaDiz(m, URUNLER[i], n, t); A[t].grup.add(m); s.updateMatrixWorld(true); }, P = [-3.4, 2.7, -5.2, 0, 1.2, -1.7, 40], B = [], L = [];
    for (const t of ['pikap', 'kamyonet']) for (const [i, n] of [[0, 18], [1, 12], [2, 15], [3, 18]]) L.push([t + ': ' + n + ' ' + URUNLER[i].ad, ...P, '', koy(t, i, n)]);
    const resim = kareler(L); for (const i of [0, 2, 3]) { const y = K.yigin(URUNLER[i], 18); B.push(URUNLER[i].kisa + ' ' + say(y)); } return { bilgi: 'yük: ' + B.join(' · '), resim };
  },
  async ev() { // evin önündeki yığın + tek tek yakın
    const { URUNLER, yukKur } = await import('/yuk.js'), K = yukKur({ mobil });
    [0, 1, 2, 3].forEach((i) => { const q = URUNLER[i], m = K.yigin(q, 14); K.yiginDiz(m, q, 14, (k) => { const kat = Math.floor(k / 8), j = k % 8; return [(i - 1.5) * 3 + (j % 4 - 1.5) * 0.62, kat * K.katBoyu(q), Math.floor(j / 4) * -0.8, ((k * 7) % 5) * 0.06]; }); s.add(m); });
    return { bilgi: 'ev önü', resim: kareler([['hepsi', 0, 2.2, 8, 0, 0.4, 0, 44], ['patates, buğday', -3, 1.3, 2.6, -3, 0.4, -0.3, 60], ['süt', 1.5, 1.2, 2.0, 1.5, 0.5, -0.3, 50], ['saman', 4.5, 1.2, 2.2, 4.5, 0.4, -0.3, 50]]) };
  },
  async erzak() { // kış yükü: 4x4'ün tavanında ve depodaki yığın
    const { karisikYuk } = await import('/yuk.js'), { erzakParcalari, depoParcalari } = await import('/erzak.js'), { kesif2AraciOlustur } = await import('/arac-kesif2.js'), a = kesif2AraciOlustur({ mobil }), B = []; s.add(a.grup); a.tekerlerAyarla?.([a.R, a.R, a.R, a.R], [0, 0, 0, 0], 0, 0); let y = null;
    const tak = (tur, n = 99) => () => { y?.removeFromParent(); y = karisikYuk(erzakParcalari(tur).L, { mobil, ad: 'erzak_yuk' }); y.count = n; a.grup.add(y); s.updateMatrixWorld(true); }; for (const t of ['erzak', 'odun', 'ilac']) { tak(t)(); B.push(t + ' ' + say(y)); }
    const depo = karisikYuk(depoParcalari(), { mobil, ad: 'depo' }); depo.position.set(8, 0, 0); s.add(depo); B.push('depo ' + say(depo));
    return { bilgi: 'kış yükü: ' + B.join(' · '), resim: kareler([['erzak', 3.0, 3.2, 3.0, 0, 2.0, -0.3, 34, '', tak('erzak')], ['erzak yakın', 1.7, 2.9, 1.0, 0, 2.25, -0.35, 40, '', tak('erzak')], ['odun', 2.6, 3.0, 1.8, 0, 2.15, -0.3, 34, '', tak('odun')], ['odun, 6 kütük kaldı', -2.6, 2.9, -2.8, 0, 2.1, -0.4, 34, '', tak('odun', 6)], ['ilaç', 2.0, 2.9, 1.3, 0, 2.2, -0.45, 36, '', tak('ilac')], ['uzaktan', 7, 2.4, 7, 0, 1.2, 0, 30, 'kar', tak('erzak')], ['depo', 8.6, 1.7, 3.4, 8, 0.35, 0, 46], ['depo, kar', 6.0, 1.4, 2.6, 7.6, 0.35, 0, 46, 'kar']]) };
  },
  async esya() { // çay tepsisi ve minibüs durağı tabelası
    const { cayTepsisi, durakTabelasi } = await import('/is-esya.js'), t = cayTepsisi({ mobil }), d = durakTabelasi({ mobil }); t.position.set(0, 1.02, 0); d.position.set(5, 0, 0); s.add(t, d); adam.position.set(6.1, 0.87, 0.3); s.add(adam);
    return { bilgi: 'tepsi: ' + say(t) + ' · durak: ' + say(d), resim: kareler([['tepsi', 0.42, 1.42, 0.46, 0, 1.08, 0, 38], ['tepsi, oyundaki uzaklık', 1.6, 1.7, 2.2, 0, 1.1, 0, 40], ['bardaklar', 0.30, 1.20, 0.22, 0.05, 1.06, 0.05, 40], ['durak', 5.7, 1.7, 3.6, 5.1, 1.75, 0, 46], ['levha', 5.2, 2.2, 1.7, 5, 2.4, 0, 40], ['sefer panosu', 5.1, 1.6, 1.0, 5, 1.52, 0, 42], ['arka', 3.6, 1.7, -3.4, 5, 1.6, 0, 44], ['gece', 5.7, 1.7, 3.6, 5.1, 1.75, 0, 46, 'gece']]) };
  },
  async hayvan() { const { AYAR } = await import('/sahne.js'), { gercekMalzeme } = await import('/stiller/gercek.js'); AYAR.malzeme = gercekMalzeme; AYAR.mobil = mobil; // at, katır, eşek (binek.js): duruş, yakın, donlar, yürüyüş kareleri
    const { binekOlustur } = await import('/binek.js'), H = [['at', '#6b351d', { desen: 'sakar-seki' }], ['katir', '#5b3f2e', { yuklu: true }], ['esek', '#837f78', {}], ['at', '#bcbab4', { desen: 'seki' }], ['at', '#232022', { desen: 'sakar' }], ['at', '#8b4322', { desen: 'sakar' }]].map(([t, r, o], i) => { const h = binekOlustur(t, r, o); h.grup.position.set((i % 6) * 6, 0, 0); s.add(h.grup); return h; });
    await Promise.all(H.map((h) => h.hazir)); adam.position.set(-0.9, 0.87, 0.5); s.add(adam); const B = H.slice(0, 3).map((h) => h.ad + ' ' + say(h.grup));
    const yer = (i, hiz, ev, sn = 1) => () => { adam.visible = false; const h = H[i]; for (let k = 0; k < 60 * sn; k++) h.animasyon(1 / 60, { hiz, otlan: hiz === 0 && ev === 'otla' }); for (let k = 0; typeof ev === 'number' && k < ev; k++) h.animasyon(1 / 60, { hiz, otlan: false }); s.updateMatrixWorld(true); };
    const g0 = g.position.clone(), isikla = (x, f) => () => { g.position.copy(g0).x += x; g.target.position.set(x, 0, 0); s.add(g.target); f?.(); }, L = [];
    H.slice(0, 3).forEach((h, i) => { const X = i * 6; L.push([h.ad + ' yan', X + 4.6, 1.5, 0.3, X, 1.0, 0.25, 36, '', isikla(X)], [h.ad + ' önden çapraz', X + 2.3, 1.7, 3.0, X, 1.05, 0.2, 40, '', isikla(X)], [h.ad + ' baş', X + 1.15, 1.75, 1.95, X, 1.45, 0.95, 34, '', isikla(X)]); });
    L.push(['katır yük', 6 + 1.9, 2.2, -1.6, 6, 1.3, -0.1, 42, '', isikla(6)], ['at takım yakın', 1.9, 1.75, -0.4, 0, 1.3, -0.05, 40, '', isikla(0)], ['kır at', 18 + 3.0, 1.6, 2.4, 18, 1.0, 0.2, 40, '', isikla(18)], ['at sağdan', -3.4, 1.7, 1.4, 0, 1.2, 0.3, 40, '', isikla(0)], ['yağız at, alın', 24 + 0.35, 1.75, 2.6, 24, 1.55, 0.9, 36, '', isikla(24)], ['al at arkadan', 30 + 2.4, 1.7, -3.0, 30, 1.0, 0, 40, '', isikla(30)], ['otlayan eşek', 12 + 3.6, 1.2, 1.2, 12, 0.6, 0.3, 40, '', isikla(12, yer(2, 0, 'otla', 45))]);
    for (const [ad, i, h] of [['adım', 0, 1.6], ['tırıs', 0, 5.5], ['dörtnala', 0, 11]]) for (const k of [0, 7, 14]) L.push([ad + ' ' + k, 4.8, 1.3, 0.3, 0, 0.95, 0.25, 40, '', isikla(0, yer(i, h, k ? 7 : 0, k ? 0 : 1))]);
    return { bilgi: 'hayvan: ' + B.join(' · '), resim: kareler(L, 3) };
  },
  async balon() { // sıcak hava balonu, kalkış alanı, süs balonları (balon.js)
    const { AYAR } = await import('/sahne.js'), { gercekMalzeme } = await import('/stiller/gercek.js'); AYAR.malzeme = gercekMalzeme; AYAR.mobil = mobil; const B = await import('/balon.js'), t0 = performance.now(), { x: X, z: Z } = B.BALON_ALANI;
    const kay = new THREE.Group(); kay.position.set(-X, 0, -Z); s.add(kay); const alan = B.balonAlaniKur({ y: () => 0 }, (t, o) => gercekMalzeme(t, o, THREE)), ms = Math.round(performance.now() - t0); kay.add(alan.grup); const b = B.balonOlustur({ paletIdx: 0 }); b.grup.position.set(X, 0, Z); kay.add(b.grup);
    const sus = [1, 2, 3, 4].map((i) => { const q = B.balonOlustur({ paletIdx: i, sade: true, olcek: 0.92 }); q.grup.position.set(X - 60 + i * 24, 18 + (i % 2) * 9, Z - 62); kay.add(q.grup); return q; }); Object.assign(g.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, far: 200 }); g.shadow.camera.updateProjectionMatrix(); g.position.setLength(90); adam.position.set(3.2, 0.87, 2.2); s.add(adam); s.updateMatrixWorld(true);
    const yak = (v) => () => { for (let i = 0; i < 30; i++) b.alevGuncelle(v, 1 / 60); s.updateMatrixWorld(true); };
    return { bilgi: 'balon: ' + say(b.grup) + ' · alan ' + say(alan.grup) + ' · süs ' + say(sus[0].grup) + ' · alan kuruluş ' + ms + ' ms', resim: kareler([['balon', -19, 3.2, 29, 0, 11, 0, 50, '', yak(0)], ['sepet', 3.0, 2.2, 3.6, 0, 1.55, 0, 44], ['brülör', 1.7, 2.3, 2.0, 0, 3.4, 0, 60, '', yak(1)], ['sepetten yukarı', 0.35, 1.5, 0.5, 0, 12, 0, 75, '', yak(1)], ['gece alev', -12, 2.2, 22, 0, 11, 0, 56, 'gece', yak(1)], ['alan', -32, 12, 26, 3, 2, -9, 52, '', yak(0)], ['karşılama çadırı', -11.5, 2.2, -1.5, -15, 1.5, -9, 50], ['yatan balon', 12, 5, 6, 27, 3, -12, 56], ['pervane', 17, 2.0, -20, 21.5, 1.2, -24.5, 52], ['süs balonları', 0, 12, 40, 0, 24, -62, 40], ['bayraklar', -10, 1.7, 14, -18, 2.4, 5, 56], ['römork, tüp', 6, 2.4, -14, 14, 0.9, -21, 50]], 3) };
  },
}; window.__hazir = true;
</script>`;
fs.mkdirSync(CIK, { recursive: true }); let hata = 0;
const b = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
for (const ad of sahneler) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', (e) => { hata++; console.log('HATA', e.message); }); p.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) { hata++; console.log('konsol', m.text().slice(0, 300)); } });
  await p.route('http://esya.test/**', (y) => { const u = decodeURIComponent(new URL(y.request().url()).pathname); if (u === '/') return y.fulfill({ contentType: 'text/html; charset=utf-8', body: SAYFA }); if (u === '/favicon.ico') return y.fulfill({ status: 204 }); const f = path.join(ORNEK, u); return fs.existsSync(f) ? y.fulfill({ contentType: TUR[u.split('.').pop()] ?? 'application/octet-stream', body: fs.readFileSync(f) }) : y.fulfill({ status: 404, body: '' }); });
  try { await p.goto('http://esya.test/'); await p.waitForFunction(() => window.__hazir, null, { timeout: 90000 }); const c = await p.evaluate((a) => window.__sahne[a](), ad); console.log(c.bilgi); const f = path.join(CIK, ad + (mobil ? '-mobil' : '') + '.jpg'); fs.writeFileSync(f, Buffer.from(c.resim.split(',')[1], 'base64')); console.log(path.relative(KOK, f)); } catch (e) { hata++; console.log('HATA', e.message.slice(0, 400)); }
  await p.close();
}
await b.close(); console.log(hata ? `TOPLAM ${hata} sorun` : 'TOPLAM: sorun yok'); process.exit(hata ? 1 : 0);
