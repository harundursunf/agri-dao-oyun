// GLB oyuncu karakterleri (ornek/glb-karakter.js) deneme betiği.
// Kullanım: node araclar/karakter-glb-dene.mjs [kip] [karakterler]
//   kip: olc (kliplerin basış fazı, adım hızı, zemin; json ile karşılaştırma) · studyo (durma / yürüme / koşma / zıplama
//        görüntüleri, ayak kayması, zemine oturma) · oyun (oyunda bilgisayar ve telefon FPS / çizim / üçgen, görüntüler)
//        · menu (ayarlar menüsünden seçim, oyun içinde değiştirme) · hepsi
//        · mevsim (yalnız Baran için yaz/kış kıyafet geçişi, hepsi dışında)
//        · hareket (tek resimde yürüme, hafif koşu, koşu ve durma şeritleri; ayak kayması, dururken ne kadar kıpırdadığı)
//   karakterler: virgüllü, varsayılan cizim,makehuman
// Ortam: EK (adres eki, örn. EK=hareket=eski önceki yürüyüş), ON (dosya adı öneki), PORT (iki deneme yan yana koşacaksa),
//   ESKI=<commit> (glb-karakter.js ve yaya.js'in o commit'teki hâli; önce/sonra),
//   EKRAN=bilgisayar|telefon (oyun kipinde yalnız biri)
// Görüntüler: ciktilar/karakter/glb-<ad>-<görünüm>.png
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = Number(process.env.PORT ?? 8241), EK = process.env.EK ? `&${process.env.EK}` : '', ON = process.env.ON ? `${process.env.ON}-` : '';
const KIP = process.argv[2] ?? 'hepsi';
const ADLAR = (process.argv[3] ?? 'cizim,makehuman').split(',');
const CIK = path.join(KOK, 'ciktilar', 'karakter'); fs.mkdirSync(CIK, { recursive: true });
const dosya = (ad, gorunum) => path.join(CIK, `${ON}glb-${ad}-${gorunum}.png`);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const varMi = (ad) => ad === 'cizim' || fs.existsSync(path.join(KOK, 'ornek', 'modeller', 'karakter', `${ad}-erkek.json`));
const { chromium } = await import(new URL('file:///C:/agrioyun/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;
const sorun = (s) => { hata++; console.log('SORUN', s); };

const STUDYO = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>GLB karakter stüdyo</title>
<style>html,body{margin:0;background:#f4ede6;overflow:hidden;font:12px sans-serif}#c{position:absolute;left:0;top:0}</style>
<script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script></head><body>
<canvas id="c"></canvas>
<script type="module">
import * as THREE from 'three';
import { Sky } from '/lib/jsm/objects/Sky.js';
import { oyuncuKarakteriOlustur } from '/oyuncu-karakter.js';
import { secimliKarakterKur, karakterSecimi } from '/glb-karakter.js';
const P = new URLSearchParams(location.search), mobil = P.has('mobil');
const W = +(P.get('w') ?? 1280), H = +(P.get('h') ?? 720);
const r = new THREE.WebGLRenderer({ antialias: true, canvas: document.getElementById('c') });
r.setPixelRatio(1); r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; r.setScissorTest(true);
const sahne = new THREE.Scene();
const kam = new THREE.PerspectiveCamera(32, W / H, 0.02, 500000);
const sky = new Sky(); sky.scale.setScalar(450000);
const u = sky.material.uniforms; u.turbidity.value = 3.2; u.rayleigh.value = 1.4; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
const yon = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 24), THREE.MathUtils.degToRad(180 - 215));
u.sunPosition.value.copy(yon);
const pm = new THREE.PMREMGenerator(r); const os = new THREE.Scene(); os.add(sky);
sahne.environment = pm.fromScene(os).texture; sahne.environmentIntensity = 0.1; // oyunun canlı üslubu gibi kısık
sahne.background = new THREE.Color('#efe7df');
const gunes = new THREE.DirectionalLight('#ffe2c4', 3.2); gunes.position.copy(yon).multiplyScalar(10); gunes.castShadow = true;
gunes.shadow.mapSize.set(2048, 2048); Object.assign(gunes.shadow.camera, { left: -2, right: 2, top: 2.5, bottom: -0.5, near: 0.5, far: 30 }); gunes.shadow.bias = -0.0003; gunes.shadow.normalBias = 0.02;
sahne.add(gunes, gunes.target);
const dolgu = new THREE.DirectionalLight('#c8d6ff', 0.9); dolgu.position.set(-3, 2, 4); sahne.add(dolgu);
const kenar = new THREE.DirectionalLight('#ffb98a', 1.6); kenar.position.set(3, 2.5, -3); sahne.add(kenar);
sahne.add(new THREE.HemisphereLight('#f4efe8', '#8a7a6a', 0.55));
const zem = new THREE.Mesh(new THREE.PlaneGeometry(8, 400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d9cfc3', roughness: 0.95 }));
zem.position.z = 150; zem.receiveShadow = true; sahne.add(zem);
for (let i = -10; i < 1200; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.01).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#b8aa98' })); m.position.set(0.5, 0.002, i * 0.25); sahne.add(m); }
const k = secimliKarakterKur(oyuncuKarakteriOlustur({ mobil }), { mobil });
sahne.add(k.grup); window.__k = k;
const secim = karakterSecimi();
await k.sec(secim).catch(() => null);
const v3 = new THREE.Vector3();
// ayak kemikleri ve iskeletli ağlar (görünen karakterde)
const bul = () => {
  const kemik = [], ag = [];
  k.grup.traverse((o) => { if (!o.visible) return; if (o.isBone) kemik.push(o); if (o.isSkinnedMesh) ag.push(o); });
  const ayak = (re) => kemik.find((b) => /foot/i.test(b.name) && !/toe|ball/i.test(b.name) && re.test(b.name));
  return { sol: ayak(/(^|[^a-z])l([^a-z]|$)|left/i), sag: ayak(/(^|[^a-z])r([^a-z]|$)|right/i), ag };
};
const agMinY = (ag) => { let m = Infinity; for (const a of ag) { const n = a.geometry.attributes.position.count; for (let i = 0; i < n; i += 2) { a.getVertexPosition(i, v3); v3.applyMatrix4(a.matrixWorld); if (v3.y < m) m = v3.y; } } return m; };
let t = 0;
window.__adim = (n, opts, ilerle = 0, donus = 0) => { for (let i = 0; i < n; i++) { const dt = 1 / 60; k.grup.rotation.y += donus * dt; k.grup.position.x += Math.sin(k.grup.rotation.y) * ilerle * dt; k.grup.position.z += Math.cos(k.grup.rotation.y) * ilerle * dt; k.animasyon(dt, opts); t += dt; } };
window.__sifirla = () => { k.grup.position.set(0, 0, 0); k.grup.rotation.set(0, 0, 0); };
// yürürken basan ayağın yatay kayması ve ağın zemine göre en alt noktası
window.__kayma = (hiz, kosuyor, sure = 4, agAra = 6) => {
  window.__sifirla(); window.__adim(90, { hiz, kosuyor }, hiz);
  const { sol, sag, ag } = bul(); if (!sol || !sag) return { kemik: false };
  const kayit = { sol: [], sag: [] }, minY = [];
  const n = Math.round(sure * 60);
  for (let i = 0; i < n; i++) {
    window.__adim(1, { hiz, kosuyor }, hiz); k.grup.updateMatrixWorld(true);
    for (const [ad, b] of [['sol', sol], ['sag', sag]]) { b.getWorldPosition(v3); kayit[ad].push([v3.x, v3.y, v3.z]); }
    if (i % agAra === 0) minY.push(agMinY(ag));
  }
  const kay = [];
  for (const ad of ['sol', 'sag']) {
    const d = kayit[ad], ymin = Math.min(...d.map((p) => p[1]));
    for (let i = 1; i < d.length; i++) if (d[i][1] < ymin + 0.015 && d[i - 1][1] < ymin + 0.015) kay.push(Math.hypot(d[i][0] - d[i - 1][0], d[i][2] - d[i - 1][2]) * 60);
  }
  kay.sort((a, b) => a - b);
  return { kemik: true, kaymaOrtanca: kay[Math.floor(kay.length / 2)] ?? null, kaymaP90: kay[Math.floor(kay.length * 0.9)] ?? null, ornek: kay.length, agMin: Math.min(...minY), agMinEnYuksek: Math.max(...minY) };
};
window.__durmaZemin = () => { window.__sifirla(); window.__adim(120, { hiz: 0 }); const { ag } = bul(); k.grup.updateMatrixWorld(true); return ag.length ? agMinY(ag) : null; };
window.__ciz = (kx, ky, kz, bx, by, bz, fov = 32, alan = [0, 0, W, H]) => {
  const g = k.grup.position;
  kam.fov = fov; kam.aspect = alan[2] / alan[3]; kam.updateProjectionMatrix();
  kam.position.set(g.x + kx, g.y + ky, g.z + kz); kam.lookAt(g.x + bx, g.y + by, g.z + bz);
  gunes.position.copy(yon).multiplyScalar(10).add(g); gunes.target.position.copy(g);
  r.setViewport(...alan); r.setScissor(...alan); r.render(sahne, kam);
  return r.info.render;
};
window.__bilgi = () => ({ secim, gorunen: k.gorunen, ucgen: k.ozellikler.ucgen, cizim: k.ozellikler.cizim, boy: k.ozellikler.boy });
// klip ölçümü: GLB'yi ayrıca yükleyip her klibi tek başına örnekler
window.__klipOlc = async (url) => {
  const { GLTFLoader } = await import('/lib/jsm/loaders/GLTFLoader.js');
  const { MeshoptDecoder } = await import('/lib/jsm/libs/meshopt_decoder.module.js');
  const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder);
  const g = await l.loadAsync(url);
  const kok = g.scene; const kemik = [], ag = [];
  kok.traverse((o) => { if (o.isBone) kemik.push(o); if (o.isSkinnedMesh) ag.push(o); });
  const ayak = (re) => kemik.find((b) => /foot/i.test(b.name) && !/toe|ball/i.test(b.name) && re.test(b.name));
  const sol = ayak(/(^|[^a-z])l([^a-z]|$)|left/i), sag = ayak(/(^|[^a-z])r([^a-z]|$)|right/i);
  const mixer = new THREE.AnimationMixer(kok);
  kok.updateMatrixWorld(true);
  const sonuc = { kemik: [sol?.name, sag?.name], dinlenmeMinY: agMinY(ag), klipler: {} };
  for (const c of g.animations) {
    mixer.stopAllAction();
    const a = mixer.clipAction(c); a.reset(); a.play(); a.setEffectiveWeight(1); a.timeScale = 0;
    const N = 120, s = [], minY = [];
    for (let i = 0; i < N; i++) {
      a.time = (c.duration * i) / N; mixer.update(0); kok.updateMatrixWorld(true);
      const ps = sol.getWorldPosition(new THREE.Vector3()), pr = sag.getWorldPosition(new THREE.Vector3());
      s.push([ps.y, ps.z, pr.y, pr.z]);
      if (i % 8 === 0) minY.push(agMinY(ag));
    }
    const argmax = (j) => { let b = 0; for (let i = 1; i < N; i++) if (s[i][j] > s[b][j]) b = i; return b / N; };
    const hiz = (jy, jz) => { const ymin = Math.min(...s.map((x) => x[jy])), v = []; for (let i = 0; i < N; i++) { const p = s[i], q = s[(i + 1) % N]; if (p[jy] < ymin + 0.02 && q[jy] < ymin + 0.02) v.push(-(q[jz] - p[jz]) / (c.duration / N)); } v.sort((a, b) => a - b); return v[Math.floor(v.length / 2)] ?? null; };
    sonuc.klipler[c.name] = { sure: c.duration, sol: argmax(1), sag: argmax(3), adimHiziSol: hiz(0, 1), adimHiziSag: hiz(2, 3), agMin: Math.min(...minY), agMinEnYuksek: Math.max(...minY) };
  }
  return sonuc;
};
window.__hazir = true;
</script></body></html>`;

async function eskiKod(s) {
  if (process.env.ESKI) for (const d of ['glb-karakter.js', 'kipler/yaya.js']) { const e = execFileSync('git', ['-C', KOK, 'show', `${process.env.ESKI}:ornek/${d}`]); await s.route(`**/${d}*`, (r) => r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: e })); }
}

async function studyoSayfa(tar, ad, mobil = false, [w, h] = [1280, 720]) {
  const s = await tar.newPage({ viewport: { width: w, height: h } });
  s.on('pageerror', (e) => sorun(`pageerror ${e.message}`));
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) sorun(`console ${m.text().slice(0, 300)}`); });
  await eskiKod(s);
  await s.route(`http://localhost:${PORT}/__glb.html*`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: STUDYO }));
  await s.goto(`http://localhost:${PORT}/__glb.html?karakter=${ad}&w=${w}&h=${h}${mobil ? '&mobil' : ''}${EK}`);
  await s.waitForFunction(() => window.__hazir, null, { timeout: 90000 });
  return s;
}

const olcumOku = (s) => s.evaluate(() => {
  const m = (document.getElementById('olcum')?.textContent ?? '').match(/(\d+) FPS · (\d+) çizim · ([\d.]+) M üçgen/);
  return m ? { fps: +m[1], cizim: +m[2], ucgenM: +m[3] } : null;
});

try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* bekle */ } await bekle(150); }
  const tar = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });

  if (KIP === 'olc' || KIP === 'hepsi') {
    for (const ad of ADLAR.filter((a) => a !== 'cizim')) {
      if (!varMi(ad)) { console.log(`olc ${ad}: dosya yok, atlandı`); continue; }
      const temel = `${ad}-erkek`;
      const bilgi = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek', 'modeller', 'karakter', `${temel}.json`), 'utf8'));
      const s = await studyoSayfa(tar, 'cizim');
      const o = await s.evaluate((u) => window.__klipOlc(u), `/modeller/karakter/${temel}.glb`);
      console.log(`olc ${ad}: kemik ${o.kemik.join(' / ')} · dinlenmede ağın en altı ${o.dinlenmeMinY.toFixed(3)} m`);
      for (const [k, v] of Object.entries(o.klipler)) {
        const j = bilgi.basan_kare_oran?.[k], hz = bilgi.adim_hizi_m_sn?.[k];
        console.log(`  ${k.padEnd(10)} ${v.sure.toFixed(3)} sn · basış sol ${v.sol.toFixed(3)} sağ ${v.sag.toFixed(3)}${j ? ` (json ${j.join(', ')})` : ''} · adım hızı ${v.adimHiziSol?.toFixed(3)} / ${v.adimHiziSag?.toFixed(3)}${hz ? ` (json ${hz})` : ''} · ağ altı ${v.agMin.toFixed(3)}…${v.agMinEnYuksek.toFixed(3)}`);
      }
      await s.close();
    }
  }

  if (KIP === 'studyo' || KIP === 'hepsi') {
    for (const ad of ADLAR) {
      const s = await studyoSayfa(tar, ad);
      const b = await s.evaluate(() => window.__bilgi());
      console.log(`studyo ${ad}:`, JSON.stringify(b));
      if (ad !== 'cizim' && varMi(ad) && b.gorunen !== ad) sorun(`${ad} yüklenmedi (görünen ${b.gorunen})`);
      if (!varMi(ad) && b.gorunen !== 'cizim') sorun(`${ad} dosyası yokken çizime düşmedi`);
      const zemin = await s.evaluate(() => window.__durmaZemin());
      // hızlar oyundakiyle aynı (kipler/yaya.js HIZ): yürüme 1,55, hafif koşu 3,0, koşu 5,6 m/s
      const yur = await s.evaluate(() => window.__kayma(1.55, false));
      const jog = await s.evaluate(() => window.__kayma(3.0, true));
      const kos = await s.evaluate(() => window.__kayma(5.6, true));
      console.log(`  dururken ağ altı ${zemin?.toFixed(3)} m\n  yürüme ${JSON.stringify(yur)}\n  hafif koşu ${JSON.stringify(jog)}\n  koşma ${JSON.stringify(kos)}`);
      if (b.gorunen !== 'cizim') {
        if (zemin !== null && Math.abs(zemin) > 0.03) sorun(`${ad} dururken zeminden ${zemin.toFixed(3)} m`);
        for (const [n, r] of [['yürüme', yur], ['hafif koşu', jog], ['koşma', kos]]) if (r.kemik && r.kaymaOrtanca > 0.35) sorun(`${ad} ${n}: basan ayak ${r.kaymaOrtanca.toFixed(2)} m/s kayıyor`);
      }
      // görüntüler
      const serit = async (gor, n, araKare, opts, ilerle, kamFn, donus = 0) => {
        await s.evaluate(([n, araKare, opts, ilerle, kamFn, donus]) => {
          const w = Math.floor(1280 / n), f = new Function('i', 'return ' + kamFn);
          for (let i = 0; i < n; i++) { window.__adim(araKare, opts, ilerle, donus); window.__ciz(...f(i), 24, [i * w, 0, w, 720]); }
        }, [n, araKare, opts, ilerle, kamFn, donus]);
        await s.screenshot({ path: dosya(ad, gor) });
      };
      await s.evaluate(() => { window.__sifirla(); window.__adim(60, { hiz: 0 }); window.__ciz(0.9, 1.05, 3.8, 0, 0.93, 0, 34); });
      await s.screenshot({ path: dosya(ad, 'on') });
      await s.evaluate(() => window.__ciz(0.25, 1.66, 0.75, 0, 1.6, 0, 28)); await s.screenshot({ path: dosya(ad, 'yuz') });
      await s.evaluate(() => window.__ciz(-1.3, 1.2, -3.4, 0, 0.95, 0, 34)); await s.screenshot({ path: dosya(ad, 'arka') });
      await serit('durma', 6, 50, { hiz: 0 }, 0, '[3.2, 1.2, 4.6, 0, 0.92, 0]');
      await s.evaluate(() => { window.__sifirla(); window.__adim(90, { hiz: 1.55 }, 1.55); });
      await serit('yurume', 8, 7, { hiz: 1.55 }, 1.55, '[6.0, 0.95, 0, 0, 0.92, 0]');
      await s.evaluate(() => window.__adim(60, { hiz: 3.0, kosuyor: true }, 3.0));
      await serit('jog', 8, 6, { hiz: 3.0, kosuyor: true }, 3.0, '[6.2, 0.95, 0, 0, 0.92, 0]');
      await s.evaluate(() => window.__adim(60, { hiz: 5.6, kosuyor: true }, 5.6));
      await serit('kosma', 8, 5, { hiz: 5.6, kosuyor: true }, 5.6, '[6.2, 0.95, 0, 0, 0.92, 0]');
      // dönüş: koşarken ve yürürken çember (arkadan; gövde dönüşün içine yatmalı), dururken yerinde dönme
      await s.evaluate(() => { window.__sifirla(); window.__adim(90, { hiz: 5.6, kosuyor: true }, 5.6, 2.2); });
      await serit('donus-kos', 6, 6, { hiz: 5.6, kosuyor: true }, 5.6, '[-Math.sin(window.__k.grup.rotation.y) * 4.5, 1.3, -Math.cos(window.__k.grup.rotation.y) * 4.5, 0, 0.95, 0]', 2.2);
      await s.evaluate(() => { window.__sifirla(); window.__adim(90, { hiz: 1.55 }, 1.55, 3.5); });
      await serit('donus-yuru', 6, 8, { hiz: 1.55 }, 1.55, '[-Math.sin(window.__k.grup.rotation.y) * 4.5, 1.3, -Math.cos(window.__k.grup.rotation.y) * 4.5, 0, 0.95, 0]', 3.5);
      await s.evaluate(() => { window.__sifirla(); window.__adim(60, { hiz: 0 }); });
      await serit('donus-yerinde', 6, 6, { hiz: 0 }, 0, '[3.2, 1.2, 4.6, 0, 0.92, 0]', 5.0);
      await s.evaluate(() => {
        const k = window.__k; window.__sifirla(); window.__adim(60, { hiz: 0 });
        let vy = 5.4, y = 0, havada = true, n = 0; const w = Math.floor(1280 / 7), zaman = [4, 10, 18, 26, 36, 44, 60];
        for (let f = 0; f <= 60; f++) {
          if (havada) { vy -= 15.5 / 60; y += vy / 60; if (y <= 0) { y = 0; havada = false; } }
          k.grup.position.y = y; k.animasyon(1 / 60, { hiz: 0, havada });
          if (zaman.includes(f)) { window.__ciz(4.2, 1.2, 2.6, 0, 1.0, 0, 24, [n * w, 0, w, 720]); n++; }
        }
      });
      await s.screenshot({ path: dosya(ad, 'zipla') });
      await s.close();
    }
  }

  if (KIP === 'hareket') {
    for (const ad of ADLAR) {
      const s = await studyoSayfa(tar, ad, false, [1500, 1320]);
      const b = await s.evaluate(() => window.__bilgi());
      if (b.gorunen !== ad) sorun(`${ad} yüklenmedi (görünen ${b.gorunen})`);
      for (const [n, v] of [['yavaş yürüme', 0.9], ['yürüme', 1.55], ['hafif koşu', 3.0], ['koşu', 5.6]]) {
        const r = await s.evaluate(([v]) => window.__kayma(v, v > 2.2, 3, 17), [v]); // ağın altı 17 karede bir (yavaş; fazlar dönüşümlü gelir)
        console.log(`${ad} ${n.padEnd(12)} basan ayak kayması ortanca ${r.kaymaOrtanca?.toFixed(3)} p90 ${r.kaymaP90?.toFixed(3)} m/s · ağ altı ${r.agMin?.toFixed(3)}…${r.agMinEnYuksek?.toFixed(3)} m`);
        if (r.kaymaOrtanca > 0.35) sorun(`${n}: ayak kayıyor`);
      }
      // dururken: 40 saniyede baş, el ve kalçanın gezdiği yol (cm)
      const dur = await s.evaluate(() => {
        window.__sifirla(); window.__adim(90, { hiz: 0 });
        const k = {}; window.__k.grup.traverse((o) => { if (o.isBone && o.parent) k[o.name] ??= o; });
        const V = window.__k.grup.position.constructor, iz = { head: [], hand_l: [], pelvis: [], foot_l: [] };
        for (let i = 0; i < 400; i++) { window.__adim(6, { hiz: 0 }); window.__k.grup.updateMatrixWorld(true); for (const ad in iz) iz[ad].push(k[ad].getWorldPosition(new V())); }
        return Object.fromEntries(Object.entries(iz).map(([ad, p]) => [ad, +(100 * p.reduce((t, q, i) => t + (i ? q.distanceTo(p[i - 1]) : 0), 0)).toFixed(1)]));
      });
      console.log(`${ad} dururken 40 sn'de gezilen yol (cm): ${JSON.stringify(dur)}`);
      // 6 sütun × 4 satır (satır 330 piksel; WebGL'de y alttan). Hepsi tek çağrıda: tuval ayrı çağrılar arasında silinir
      await s.evaluate(() => {
        const yan = [5.2, 0.95, 0, 0, 0.92, 0], capraz = [2.6, 1.2, 4.3, 0, 0.92, 0];
        const satir = (no, araKare, opts, hiz, hazirlik, kam) => {
          if (!hiz) window.__sifirla();
          window.__adim(hazirlik, opts, hiz);
          for (let i = 0; i < 6; i++) { window.__adim(araKare, opts, hiz); window.__ciz(...kam, 24, [i * 250, (3 - no) * 330, 250, 330]); }
        };
        satir(0, 11, { hiz: 1.55 }, 1.55, 90, yan);
        satir(1, 8, { hiz: 3.0, kosuyor: true }, 3.0, 60, yan);
        satir(2, 6, { hiz: 5.6, kosuyor: true }, 5.6, 60, yan);
        satir(3, 420, { hiz: 0 }, 0, 120, capraz);
      });
      await s.screenshot({ path: dosya(ad, 'hareket') });
      // yakın: el (durma, yürüme, koşu), önden ve arkadan yürüme/koşu, yürürken ve koşarken dönüş, yerinde dönüş
      await s.evaluate(() => {
        const A = (d, u, y, b = 0.92, fov = 24) => { const a = window.__k.grup.rotation.y + d; return [Math.sin(a) * u, y, Math.cos(a) * u, 0, b, 0, fov]; };
        const P = (no, i, kam) => window.__ciz(...kam, [i * 250, (3 - no) * 330, 250, 330]);
        const Y = { hiz: 1.55 }, K = { hiz: 5.6, kosuyor: true };
        window.__sifirla(); window.__adim(120, { hiz: 0 });
        P(0, 0, A(0.9, 1.5, 1.0, 0.86, 22)); P(0, 1, A(-0.9, 1.5, 1.0, 0.86, 22)); P(0, 2, A(Math.PI, 5.2, 1.1));
        window.__adim(100, Y, 1.55); P(0, 3, A(0.9, 1.6, 1.0, 0.86, 24)); window.__adim(16, Y, 1.55); P(0, 4, A(0.9, 1.6, 1.0, 0.86, 24)); window.__adim(16, Y, 1.55); P(0, 5, A(-0.9, 1.6, 1.0, 0.86, 24));
        for (let i = 0; i < 3; i++) { window.__adim(12, Y, 1.55); P(1, i, A(0, 5.2, 1.1)); }
        for (let i = 3; i < 6; i++) { window.__adim(12, Y, 1.55); P(1, i, A(Math.PI, 5.2, 1.3)); }
        window.__adim(60, K, 5.6); for (let i = 0; i < 3; i++) { window.__adim(7, K, 5.6); P(2, i, A(0, 5.2, 1.1)); }
        window.__adim(40, K, 5.6, 2.2); for (let i = 3; i < 6; i++) { window.__adim(7, K, 5.6, 2.2); P(2, i, A(Math.PI, 5.2, 1.3)); }
        window.__sifirla(); window.__adim(60, { hiz: 0 }); for (let i = 0; i < 6; i++) { window.__adim(6, { hiz: 0 }, 0, 5); P(3, i, [2.6, 1.2, 4.3, 0, 0.92, 0, 24]); }
      });
      await s.screenshot({ path: dosya(ad, 'hareket-yakin') });
      // yokuş (%20): çıkış, iniş, yan durma; basan ayağın altıyla zemin arası. Sonra koşudan duruş ve zıplama
      const yokus = await s.evaluate(() => {
        const g = window.__k.grup, sahne = g.parent, zem = sahne.children.find((o) => o.geometry?.type === 'PlaneGeometry' && o.position.z === 150), E = 0.2, zy = (x, z) => z * E;
        const egik = zem.clone(); egik.position.set(0, 0, 0); egik.rotation.x = -Math.atan(E); sahne.add(egik); zem.visible = false;
        const k = {}; g.traverse((o) => { if (o.isBone && o.parent) k[o.name] ??= o; }); const V = g.position.constructor;
        const P = (no, i, kam) => window.__ciz(...kam, [i * 250, (3 - no) * 330, 250, 330]), yan = [5.2, 0.95, 0, 0, 0.9, 0, 24];
        const git = (n, v, yon) => { const o = { hiz: v, kosuyor: v > 2.2, zeminY: zy }; for (let i = 0; i < n; i++) { g.rotation.y = yon; g.position.z += Math.cos(yon) * v / 60; g.position.x += Math.sin(yon) * v / 60; g.position.y = zy(0, g.position.z); window.__k.animasyon(1 / 60, o); } };
        const ust = (yon, v, no) => {
          window.__sifirla(); git(100, v, yon); const a = [];
          for (let i = 0; i < 128; i++) { git(1, v, yon); g.updateMatrixWorld(true); a.push(Math.min(...['l', 'r'].map((y) => { const b = k['ball_' + y].getWorldPosition(new V()); return b.y - zy(0, b.z); }))); }
          for (let i = 0; i < 6; i++) { git(11, v, yon); P(no, i, yan); }
          a.sort((x, y) => x - y); return [a[6], a[64], a[121]].map((x) => +(x * 100).toFixed(1));
        };
        const sonuc = { cikis: ust(0, 1.4, 0), inis: ust(Math.PI, 1.4, 1), duz: null };
        zem.visible = true; egik.visible = false;
        window.__sifirla(); window.__adim(90, { hiz: 5.6, kosuyor: true }, 5.6); let v = 5.6;
        for (let i = 0; i < 6; i++) { for (let j = 0; j < 12; j++) { v = Math.max(0, v - 7 / 60); window.__adim(1, { hiz: v, kosuyor: v > 2.2 }, v); } P(2, i, yan); }
        window.__sifirla(); window.__adim(60, { hiz: 0 }); let vy = 5.4, h = 0, hv = true;
        for (let i = 0; i < 6; i++) { for (let j = 0; j < 9; j++) { if (hv) { vy -= 15.5 / 60; h += vy / 60; if (h <= 0) { h = 0; hv = false; } } g.position.y = h; window.__k.animasyon(1 / 60, { hiz: 0, havada: hv, zeminY: () => 0 }); } P(3, i, [4.2, 1.2 - h, 2.6, 0, 1.0 - h, 0, 26]); }
        egik.removeFromParent();
        return sonuc;
      });
      await s.screenshot({ path: dosya(ad, 'hareket-yokus') });
      console.log(`${ad} yokuşta alttaki ayağın ucu zeminden (cm; %5, ortanca, %95): çıkış ${yokus.cikis} · iniş ${yokus.inis}`);
      // geçişler: dur → yürü → koş → yürü → dur (yaya.js ivmeleri). Kemiklerin kareden kareye dönüş hızı aniden sıçramamalı
      const gecis = await s.evaluate(() => {
        const k = {}; window.__k.grup.traverse((o) => { if (o.isBone && o.parent) k[o.name] ??= o; });
        const adlar = ['pelvis', 'spine_03', 'head', 'upperarm_l', 'lowerarm_l', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r'];
        window.__sifirla(); window.__adim(90, { hiz: 0 });
        const enc = Object.fromEntries(adlar.map((a) => [a, [0, '']])), once = {}, hizO = {}; let v = 0;
        for (const [ad, hedef, n] of [['dur', 0, 40], ['kalkış', 1.55, 90], ['koşuya', 5.6, 120], ['yürümeye', 1.55, 90], ['duruş', 0, 90]]) {
          for (let i = 0; i < n; i++) {
            const a = hedef < v ? 7 : hedef > 3 ? 5.5 : 4; v += Math.max(-a / 60, Math.min(a / 60, hedef - v));
            window.__adim(1, { hiz: v, kosuyor: v > 2.2 }, v);
            for (const b of adlar) {
              const q = k[b].quaternion.clone(), w = once[b] ? once[b].angleTo(q) * 57.3 : 0;
              if (hizO[b] !== undefined && Math.abs(w - hizO[b]) > enc[b][0]) enc[b] = [+Math.abs(w - hizO[b]).toFixed(1), `${ad} ${i}`];
              once[b] = q; hizO[b] = w;
            }
          }
        }
        return enc;
      });
      console.log(`${ad} geçişlerde bir karedeki en büyük hız sıçraması (derece/kare): ${Object.entries(gecis).map(([b, [d, n]]) => `${b} ${d} (${n})`).join(' · ')}`);
      await s.close();
    }
  }

  if (KIP === 'oyun' || KIP === 'hepsi') {
    for (const mobil of process.env.EKRAN ? [process.env.EKRAN === 'telefon'] : [false, true]) {
      for (const ad of ADLAR) {
        const c = await tar.newContext(mobil ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
        const s = await c.newPage();
        s.on('pageerror', (e) => sorun(`pageerror ${e.message}`));
        s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) sorun(`console ${m.text().slice(0, 300)}`); });
        if (mobil) { const cdp = await c.newCDPSession(s); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
        await eskiKod(s);
        await s.goto(`http://localhost:${PORT}/?karakter=${ad}&saat=12&hava=acik&mevsim=yaz${mobil ? '&mobil&fps=0' : ''}${EK}`);
        await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 });
        const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
        await bekle(mobil ? 6000 : 2500);
        await s.evaluate(() => { const b = window.__surus.bas, fx = Math.sin(b.yon), fz = Math.cos(b.yon); window.__oyun.testGit(b.x + fz * 6, b.z - fx * 6, 'yaya', b.yon); });
        await s.waitForFunction(() => window.__oyuncuKarakter, null, { timeout: 30000 });
        // ışınlanma bölgeyi hazırlarken oyun birkaç saniye donabiliyor; GLB ilk yaya karesinde yüklenmeye başlar: görünmesi beklenir
        if (ad !== 'cizim') await s.waitForFunction((a) => window.__oyuncuKarakter.gorunen === a, ad, { timeout: 30000 }).catch(() => {});
        const gor = await s.evaluate(() => window.__oyuncuKarakter.gorunen);
        await bekle(3000);
        const dur = await olcumOku(s);
        if (!mobil) await s.screenshot({ path: dosya(ad, 'oyun-durma') });
        await s.keyboard.down('KeyW'); await bekle(1500);
        if (!mobil) await s.screenshot({ path: dosya(ad, 'oyun-yurume') });
        const fps = await s.evaluate(() => new Promise((c) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 5000) requestAnimationFrame(f); else c(n / ((performance.now() - t0) / 1000)); }; requestAnimationFrame(f); }));
        const yur = await olcumOku(s);
        await s.keyboard.down('ShiftLeft'); await bekle(1200);
        if (!mobil) await s.screenshot({ path: dosya(ad, 'oyun-kosma') });
        await s.keyboard.up('ShiftLeft'); await s.keyboard.up('KeyW');
        console.log(`oyun ${mobil ? 'telefon' : 'bilgisayar'} ${ad.padEnd(10)} görünen ${gor.padEnd(10)} dururken ${JSON.stringify(dur)} · yürürken ${fps.toFixed(1)} FPS ${JSON.stringify(yur)}`);
        if (ad !== 'cizim' && varMi(ad) && gor !== ad) sorun(`oyunda ${ad} görünmedi (${gor})`);
        await c.close();
      }
    }
  }

  if (KIP === 'mevsim') {
    const s = await tar.newPage({ viewport: { width: 1280, height: 720 } });
    s.on('pageerror', e => sorun(e.message));
    await s.goto(`http://localhost:${PORT}/?karakter=doruk&mevsim=yaz&saat=12&hava=acik`);
    await s.locator('#menuBasla').click({ timeout: 120000 });
    await s.waitForFunction(() => window.__surus?.bas && window.__oyun?.testGit && window.__hava);
    await s.evaluate(() => {
      const b = window.__surus.bas;
      window.__oyun.testGit(b.x + Math.cos(b.yon) * 6, b.z - Math.sin(b.yon) * 6, 'yaya', b.yon);
    });
    for (const [i, m] of ['yaz', 'kis', 'yaz'].entries()) {
      if (i) await s.evaluate(m => window.__hava.mevsimAyarla(m, { aninda: true }), m);
      const kod = m === 'yaz' ? 'dorukyaz' : 'doruk';
      await s.waitForFunction(kod => {
        const k = window.__oyuncuKarakter;
        return k?.secili === 'doruk' && k.ozellikler.glb === kod &&
          k.grup.visible && k.grup.getObjectByName('oyuncu_glb_' + kod)?.visible;
      }, kod, { timeout: 60000 });
      const surucu = await s.evaluate(async () => (await import('/glb-karakter.js')).secimDurumu.kod);
      if (surucu !== kod) sorun(`Sürücü ${surucu}, beklenen ${kod}`);
      console.log(m, 'yaya', kod, 'sürücü seçimi', surucu);
      if (i < 2) {
        await bekle(1500);
        await s.screenshot({ path: dosya('doruk', 'mevsim-' + m) });
      }
    }
    await s.close();
  }

  if (KIP === 'menu' || KIP === 'hepsi') {
    const c = await tar.newContext({ viewport: { width: 1280, height: 720 } });
    await c.addInitScript((await import('./ilce-acik.mjs')).hepsiAcik); await c.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false })); // yoksa menü kendiliğinden geçilir
    const s = await c.newPage();
    s.on('pageerror', (e) => sorun(`pageerror ${e.message}`));
    await s.goto(`http://localhost:${PORT}/?saat=12&hava=acik&mevsim=yaz`);
    await s.waitForSelector('#menuAyarlar', { state: 'visible', timeout: 180000 }); // yeni bağlam: kayıt boş, sayfa bir kez açılır
    await bekle(600);
    await s.locator('#menuAyarlar').click({ timeout: 60000 });
    const secenek = await s.locator('#mKarakter option').allTextContents();
    console.log('menü seçenekleri:', secenek.join(' / '), '· seçili', await s.locator('#mKarakter').inputValue());
    await s.locator('#mKarakter').selectOption('cizim');
    if (await s.evaluate(() => localStorage.getItem('oyuncuKarakter')) !== 'cizim') sorun('menü çizimi kaydetmedi');
    await s.locator('#mKarakter').selectOption('makehuman');
    const kayit = await s.evaluate(() => localStorage.getItem('oyuncuKarakter'));
    if (kayit !== 'makehuman') sorun(`menü kaydetmedi (${kayit})`);
    await s.locator('#menuBasla').click(); await s.locator('#ilceDevam').click(); await s.locator('#basBasla').click(); if (await s.locator('#girisGec').count()) await s.locator('#girisGec').click();
    await bekle(2000);
    await s.evaluate(() => { const b = window.__surus.bas, fx = Math.sin(b.yon), fz = Math.cos(b.yon); window.__oyun.testGit(b.x + fz * 6, b.z - fx * 6, 'yaya', b.yon); });
    await s.waitForFunction(() => window.__oyuncuKarakter, null, { timeout: 30000 });
    const g1 = await s.evaluate(async () => { await window.__oyuncuKarakter.hazir.catch(() => null); await new Promise((r) => setTimeout(r, 300)); return window.__oyuncuKarakter.gorunen; });
    console.log('menüden makehuman → görünen', g1); if (g1 !== 'makehuman') sorun('menü seçimi uygulanmadı');
    await s.evaluate(() => dispatchEvent(new CustomEvent('oyuncukarakter', { detail: 'cizim' })));
    await bekle(400);
    const g2 = await s.evaluate(() => window.__oyuncuKarakter.gorunen);
    console.log('oyun içinde çizime → görünen', g2); if (g2 !== 'cizim') sorun('oyun içinde çizime geçmedi');
    await s.evaluate(() => dispatchEvent(new CustomEvent('oyuncukarakter', { detail: 'makehuman' })));
    const g3 = await s.evaluate(async () => { await window.__oyuncuKarakter.hazir.catch(() => null); await new Promise((r) => setTimeout(r, 300)); return window.__oyuncuKarakter.gorunen; });
    console.log('oyun içinde yeniden makehuman → görünen', g3); if (g3 !== 'makehuman') sorun('oyun içinde makehumana dönmedi');
    await s.evaluate(() => localStorage.removeItem('oyuncuKarakter'));
    await c.close();
  }

  await tar.close();
} catch (e) { sorun(e.stack ?? e); }
finally { sunucu.kill(); }
console.log(hata ? `TOPLAM ${hata} sorun` : 'TOPLAM: sorun yok');
process.exit(hata ? 1 : 0);
