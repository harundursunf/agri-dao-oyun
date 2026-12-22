// Sürücünün elleri: yakın plan (dinlenme, kavrama, açık avuç) ve araçta direksiyon dönerken kabin görüntüsü.
//   node araclar/el-studyo.mjs el [karakter]                 → ciktilar/el/el-<karakter>.jpg
//   node araclar/el-studyo.mjs tur <araç,araç> [açı,açı,...] [--mobil] [--bakis=kabin,asagi,sol,solasagi,sag,arka,on,yan,elr,ell,elryan,ellyan]  → ciktilar/el/tur-<araç>-<bakış>.jpg (açı derece, + sola; sırayla çevrilir)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8291), CIK = path.join(KOK, 'ciktilar', 'el'); fs.mkdirSync(CIK, { recursive: true });
const arg = process.argv.slice(2), mobil = arg.includes('--mobil'), bakis = (arg.find((a) => a.startsWith('--bakis='))?.slice(8) ?? 'kabin').split(','), [kip = 'el', kim = kip === 'el' ? 'ana' : 'sedan', acilar = '0,40,90,150,210,300,400,500,540'] = arg.filter((a) => !a.startsWith('--'));
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const SAYFA = `<!doctype html><html><head><meta charset="utf-8"><script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script></head><body style="margin:0"><script type="module">
import * as T from 'three';
import { glbKopya, gevsekEl, karakterMevsimi } from '/glb-karakter.js';
import { Sky } from '/lib/jsm/objects/Sky.js';
const G = 640, Y = 480, r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(G, Y); r.toneMapping = T.NeutralToneMapping; document.body.appendChild(r.domElement);
const s = new T.Scene(); s.background = new T.Color('#8fa3b5'); s.add(new T.HemisphereLight('#dfe9f5', '#7a6a58', 2.2)); const g = new T.DirectionalLight('#fff2df', 2.6); g.position.set(3, 6, 4); s.add(g);
const kam = new T.PerspectiveCamera(30, G / Y, 0.02, 500), pano = document.createElement('canvas'), c = pano.getContext('2d');
window.__pano = (n, k) => { pano.width = G * k; pano.height = Y * Math.ceil(n / k); window.__i = 0; window.__k = k; };
const ekle = window.__ekle = (ad) => { const i = window.__i++; c.drawImage(r.domElement, (i % window.__k) * G, Math.floor(i / window.__k) * Y); c.fillStyle = '#000a'; c.fillRect((i % window.__k) * G, Math.floor(i / window.__k) * Y, 250, 26); c.fillStyle = '#fff'; c.font = '18px sans-serif'; c.fillText(ad, (i % window.__k) * G + 8, Math.floor(i / window.__k) * Y + 19); };
window.__al = () => pano.toDataURL('image/jpeg', 0.9);
window.__el = async (kim) => {
  const k = await glbKopya(kim, { mobil: ${mobil} }); s.add(k.model); k.model.updateMatrixWorld(true); const w = (a) => new T.Vector3().setFromMatrixPosition(k.kemik[a].matrixWorld), olc = {};
  for (const a of ['upperarm_l', 'lowerarm_l', 'hand_l', 'middle_01_l', 'middle_02_l', 'middle_03_l', 'index_01_l', 'pinky_01_l', 'thumb_01_l', 'thumb_02_l', 'thumb_03_l']) olc[a] = w(a).toArray().map((v) => +v.toFixed(3));
  const ilk = new Map(Object.values(k.kemik).map((b) => [b, b.quaternion.clone()])); window.__pano(9, 3);
  for (const [ad, oran] of [['dinlenme', 0], ['yarım', 0.5], ['kavrama', 1]]) {
    for (const [b, q] of ilk) b.quaternion.copy(q); if (oran) for (const [b, q] of gevsekEl(k.kemik, k.klipler, oran)) b.quaternion.copy(q); k.model.updateMatrixWorld(true);
    const m = w('middle_01_l'), yon = w('middle_01_l').sub(w('hand_l')).normalize(), yan = w('index_01_l').sub(w('pinky_01_l')).normalize(), nor = yon.clone().cross(yan).normalize();
    for (const [an, v] of [['üst', nor], ['alt', nor.clone().negate()], ['yan', yan]]) { kam.position.copy(m).addScaledVector(v, 0.55); kam.up.copy(yon); kam.lookAt(m); r.render(s, kam); ekle(ad + ' ' + an); }
  }
  return olc;
};
// araçta tur: saat sahtelenir (60 kare/sn), simit oyundaki en yüksek hızla istenen açıya döner; her durakta görüntü ve el ölçüsü
window.__tur = async (tur, acilar, bakis, kod) => {
  const dis = bakis === 'on' || bakis === 'yan';
  const { aracModeliOlustur } = await import('/araclar-modeller.js'); if (kod === 'anayaz') karakterMevsimi('yaz');
  s.clear(); const gok = new Sky(); gok.scale.setScalar(20000); const u = gok.material.uniforms; u.turbidity.value = 2.2; u.rayleigh.value = 1.2; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
  const yon = new T.Vector3().setFromSphericalCoords(1, 0.87, -0.78); u.sunPosition.value.copy(yon); const os = new T.Scene(); os.add(gok); s.environment = new T.PMREMGenerator(r).fromScene(os).texture; s.environmentIntensity = 0.11; s.add(gok);
  const gu = new T.DirectionalLight('#fff2dc', 3.6); gu.position.copy(yon).multiplyScalar(28); s.add(gu, new T.HemisphereLight('#bfd4ec', '#5a5248', 0.45));
  const zem = new T.Mesh(new T.PlaneGeometry(160, 160), new T.MeshStandardMaterial({ color: '#5c5a55' })); zem.rotation.x = -Math.PI / 2; s.add(zem); kam.far = 50000;
  const m = aracModeliOlustur(tur, { mobil: ${mobil} }), kg = () => (m.kollariGuncelle ?? (() => m.ibreler?.hiz?.(48)))(); s.add(m.grup); m.icGorunum?.(!dis); window.__elOlc = {}; kg();
  const t0 = Date.now(); while (!window.__elOlc.l && Date.now() - t0 < 25000) { await new Promise((c) => setTimeout(c, 100)); kg(); } if (!window.__elOlc.l) throw new Error('sürücü yüklenmedi');
  m.icGorunum?.(!dis); let saat = performance.now() + 100; performance.now = () => saat;
  const g = m.kabinGoz(new T.Vector3()), son = [], bak = { asagi: [0, 0.7], sol: [1.1, 0.45], solasagi: [0.95, 0.6], sag: [-1, 0.6], arka: [2.35, 0.3] }[bakis] ?? ${JSON.stringify(process.env.BAK ? process.env.BAK.split(',').map(Number) : [0, 0.155])}; window.__pano(acilar.length, 3); let once = 0;
  for (const a of acilar) {
    const h = a * Math.PI / 180; let en = 0; for (let i = 0; i < 260 && (Math.abs(m.direksiyon.rotation.z - h) > 1e-4 || i < ${+(process.env.BEKLE ?? 1)}); i++) { const f = m.direksiyon.rotation.z; m.direksiyon.rotation.z = f + Math.max(-0.2, Math.min(0.2, h - f)); saat += 1000 / 60; kg(); en = Math.max(en, window.__elOlc.l.uzak, window.__elOlc.r.uzak); }
    for (const o of m.onlar ?? []) o.rotation.y = Math.max(-0.62, Math.min(0.62, h / 19)); m.ibreler?.hiz?.(48); m.grup.updateMatrixWorld(true);
    kam.up.set(0, 1, 0); kam.near = 0.05;
    if (dis) { kam.fov = 34; const D = bakis === 'yan' ? [g.x + 1.5, g.y + 0.25, g.z + 0.75] : [g.x - 0.15, g.y + 0.25, g.z + 1.9]; kam.position.set(...D); kam.updateProjectionMatrix(); kam.lookAt(g.x, g.y - 0.32, g.z + 0.3); }
    else { kam.fov = ${+(process.env.FOV ?? 66)}; kam.updateProjectionMatrix(); kam.position.copy(g); kam.quaternion.setFromEuler(new T.Euler(bak[1], bak[0], 0, 'YXZ')); kam.rotateY(Math.PI); }
    if (bakis.startsWith('el')) { const h = window.__elOlc[bakis[2] === 'l' ? 'l' : 'r'].yer, d = bakis.endsWith('yan') ? new T.Vector3(h.x + (bakis[2] === 'l' ? 0.16 : -0.16), h.y + 0.16, h.z - 0.30) : g; kam.fov = bakis.endsWith('yan') ? 34 : 19; kam.near = 0.02; kam.updateProjectionMatrix(); kam.position.copy(d); kam.lookAt(h.x, h.y, h.z + 0.05); } // yakın plan
    kam.updateMatrixWorld(true); r.render(s, kam); r.render(s, kam); ekle((a < once ? '↓ ' : '') + a + '°'); once = a;
    const yz = (o) => [o.aci * 180 / Math.PI, o.avuc, o.birak, o.acik * 100, o.uzak * 100, o.bur * 180 / Math.PI].map((v, i) => +v.toFixed(i === 1 || i === 2 ? 2 : 1)).join(' '); son.push(a + '°  sol[' + yz(window.__elOlc.l) + ']  sağ[' + yz(window.__elOlc.r) + ']  en uzak ' + (en * 100).toFixed(1) + ' cm');
  }
  { const t = Date.now(); for (let i = 0; i < 400; i++) { saat += 16.7; m.direksiyon.rotation.z = Math.sin(i / 20) * 8; kg(); } son.push('kare başına sürücü hesabı: ' + ((Date.now() - t) / 400).toFixed(3) + ' ms'); }
  if (!dis) son.push('omuzlar (kurulu yer, göze göre): ' + window.__elOlc.omuz); m.icGorunum?.(false); kg(); return son;
};
window.__hazir = true;
</script></body></html>`;
let hata = 0, tarayici;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await new Promise((c) => setTimeout(c, 120)); }
  tarayici = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await tarayici.newPage({ viewport: { width: 640, height: 480 } });
  s.on('pageerror', (e) => { hata++; console.log('sayfa hatası', e.message); }); s.on('console', (m) => { if (/error|warning/.test(m.type()) && !/favicon/.test(m.text())) { console.log(m.type(), m.text().slice(0, 300)); } });
  await s.route('**/__el.html', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: SAYFA })); await s.goto(`http://localhost:${PORT}/__el.html`); await s.waitForFunction(() => window.__hazir, null, { timeout: 30000 });
  if (kip === 'el') { console.log(JSON.stringify(await s.evaluate((k) => window.__el(k), kim))); fs.writeFileSync(path.join(CIK, `el-${kim}${mobil ? '-mobil' : ''}.jpg`), Buffer.from((await s.evaluate(() => window.__al())).split(',')[1], 'base64')); }
  if (kip === 'tur') {
    console.log('açı  el[yer° avuç bırak eksik(cm) sapma(cm) burulma°]');
    for (const ar of kim.split(',')) for (const bak of bakis) { console.log(ar, bak); const satir = (await s.evaluate((p) => window.__tur(...p), [ar, acilar.split(',').map(Number), bak, process.env.KISI ?? null])).join('\n'); if (bak === bakis[0]) console.log(satir);
    fs.writeFileSync(path.join(CIK, `tur-${ar}-${bak}${mobil ? '-mobil' : ''}${process.env.EK ?? ''}.jpg`), Buffer.from((await s.evaluate(() => window.__al())).split(',')[1], 'base64')); }
  }
} catch (e) { hata++; console.log('HATA', e.message); } finally { await tarayici?.close(); sunucu.kill(); }
console.log(hata ? `${hata} hata` : 'tamam');
