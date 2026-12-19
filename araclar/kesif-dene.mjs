// Keşif 4x4 aracı (ornek/arac-kesif.js) doğrulama ve ekran görüntüsü betiği.
// Boş sahnede yönlü ışıkla çizer ve ciktilar/kesif/ altına kaydeder:
//   on-34, arka-34, yan, ust, kabin, kabin-camur1,
//   camur-0, camur-05, camur-1,
//   kar-0, kar-05, kar-1, kar-arka-1, kar-camur-1,
//   silecek-0, silecek-05, silecek-1
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = 8169;
const CIK = path.join(KOK, 'ciktilar', 'kesif');
fs.mkdirSync(CIK, { recursive: true });
const SURUM = process.env.SURUM ?? ''; // SURUM=2: yeni gövde (arac-kesif2.js), görüntüler v2- önekiyle
const dosya = (ad) => path.join(CIK, `${SURUM ? 'v' + SURUM + '-' : ''}${ad}.png`);
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;

const STUDYO = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Keşif 4x4 Stüdyo</title>
<style>html,body{margin:0;background:#1a1c20;overflow:hidden}</style>
<script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script></head><body>
<script type="module">
import * as THREE from 'three';
import { Sky } from '/lib/jsm/objects/Sky.js';
import { kesifAraciOlustur } from '/arac-kesif.js';
import { kesif2AraciOlustur } from '/arac-kesif2.js';

const q = new URLSearchParams(location.search);
const mobil = q.has('mobil');
const r = new THREE.WebGLRenderer({ antialias: true });
r.setPixelRatio(1); r.setSize(1280, 720);
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
document.body.appendChild(r.domElement);

const sahne = new THREE.Scene();
const kam = new THREE.PerspectiveCamera(42, 1280 / 720, 0.05, 50000);

const gok = new Sky(); gok.scale.setScalar(20000);
const u = gok.material.uniforms;
u.turbidity.value = 2.2; u.rayleigh.value = 1.2; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
const yon = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 40), THREE.MathUtils.degToRad(180 - 225));
u.sunPosition.value.copy(yon);
const pm = new THREE.PMREMGenerator(r);
const os = new THREE.Scene(); os.add(gok);
sahne.environment = pm.fromScene(os).texture;
sahne.environmentIntensity = 0.11;
sahne.add(gok);

const gunes = new THREE.DirectionalLight('#fff2dc', 3.6);
gunes.position.copy(yon).multiplyScalar(28);
gunes.castShadow = true;
gunes.shadow.mapSize.set(2048, 2048);
Object.assign(gunes.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 70 });
gunes.shadow.bias = -0.0004;
sahne.add(gunes, gunes.target);

const dolgu = new THREE.HemisphereLight('#bfd4ec', '#5a5248', 0.45);
sahne.add(dolgu);

const zem = new THREE.Mesh(
  new THREE.PlaneGeometry(160, 160),
  new THREE.MeshStandardMaterial({ color: '#5c5a55', roughness: 0.92 })
);
zem.rotation.x = -Math.PI / 2;
zem.receiveShadow = true;
sahne.add(zem);

const m = (q.get('surum') === '2' ? kesif2AraciOlustur : kesifAraciOlustur)({ mobil, renk: q.get('renk') || '#b5541c' });
m.tekerlerAyarla([m.R, m.R, m.R, m.R], [0, 0, 0, 0], 0.18, -0.45);
sahne.add(m.grup);
window.__m = m;

window.__sozlesme = () => ({
  farOk: Array.isArray(m.farNoktalari) && m.farNoktalari.length === 2
    && m.farNoktalari.every((p) => Array.isArray(p) && p.length === 3 && Number.isFinite(p.x) && Number.isFinite(p[0])),
  stopOk: Array.isArray(m.stopNoktalari) && m.stopNoktalari.length === 2
    && m.stopNoktalari.every((p) => Array.isArray(p) && p.length === 3 && Number.isFinite(p.x) && Number.isFinite(p[0])),
  karOk: typeof m.karAyarla === 'function',
  silecekOk: typeof m.silecekAyarla === 'function',
  farNoktalari: m.farNoktalari,
  stopNoktalari: m.stopNoktalari,
});

window.__say = () => {
  let ucgen = 0, cizim = 0;
  const parca = {};
  m.grup.updateMatrixWorld(true);
  const kutu = new THREE.Box3().setFromObject(m.grup);
  const olcu = new THREE.Vector3(); kutu.getSize(olcu);
  m.grup.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    let v = o.visible;
    for (let p = o.parent; p; p = p.parent) v = v && p.visible;
    if (!v) return;
    const g = o.geometry;
    const n = g.index ? g.index.count : (g.attributes.position?.count ?? 0);
    if (!n) return;
    cizim++;
    const uS = (n / 3) * (o.isInstancedMesh ? o.count : 1);
    ucgen += uS;
    parca[o.name || o.type] = (parca[o.name || o.type] ?? 0) + Math.round(uS);
  });
  return {
    cizim,
    ucgen: Math.round(ucgen),
    boyut: [Number(olcu.x.toFixed(2)), Number(olcu.y.toFixed(2)), Number(olcu.z.toFixed(2))],
    parca,
  };
};

window.__ciz = (x, y, z, bx, by, bz, fov = 42) => {
  kam.fov = fov; kam.updateProjectionMatrix();
  kam.position.set(x, y, z); kam.lookAt(bx, by, bz);
  r.render(sahne, kam); r.render(sahne, kam);
  return r.info.render;
};

window.__kir = (c, t = 0) => { m.kirAyarla(c, t); };
window.__kar = (k = 0) => { m.karAyarla(k); };
window.__karSurus = (t = 0, s = 0) => { m.karSurusAyarla?.(t, s); };
window.__silecek = (a = 0) => { m.silecekAyarla(a); };
window.__kabin = (acik) => {
  m.icGorunum(acik);
  m.grup.updateMatrixWorld(true);
  if (acik) {
    m.ibreler?.vites?.(2); m.ibreler?.devir?.(2400); m.ibreler?.hiz?.(42);
    m.tekerlerAyarla([m.R, m.R, m.R, m.R], [0, 0, 0, 0], 0.14, -0.35);
  } else {
    m.tekerlerAyarla([m.R, m.R, m.R, m.R], [0, 0, 0, 0], 0.18, -0.45);
  }
  const g = m.kabinGoz(new THREE.Vector3());
  const b = m.kabinBak(new THREE.Vector3(), 0, -0.04);
  return { g: [g.x, g.y, g.z], b: [b.x, b.y, b.z] };
};
// Kabin sızıntı denetimi: gözden altı yöne (küp yüzleri, 90°) bakılır. Zemin, gök ve aracın dış parçaları (gövde boyası, dış
// ayrıntılar, tekerler, silecekler, plaka) macenta, camlar opak siyah çizilir: macenta piksel = camdan başka bir yerden dışarısı
// görünüyor (gövde tek yüzlü çizilir: kapatılmamış her açıklıktan yer, karlı basamak ya da karlı lastik görünür).
// Dış parçalar gerçek malzemeleriyle çizilir (atılan yüzler, kabin kırpması aynen), yalnız son renk macentaya çevrilir.
const zemM = zem.material, macM = new THREE.MeshBasicMaterial({ color: '#ff00ff', toneMapped: false });
const agBul = (ad) => m.grup.getObjectByName(ad);
const camAg = agBul('kesif_cam'), camM0 = camAg?.material, karaM = new THREE.MeshBasicMaterial({ color: '#000000', side: THREE.DoubleSide });
const uSiz = { value: 0 };
// (bel üstündeki dış parçalar sayılmaz: cam fitilleri ve kapı üstündeki boyalı omuz kabinden görünür, sızıntı değildir)
for (const [ad, kosul] of [['kesif_govde', 'vSizY < 1.25'], ['kesif_ayrinti', 'vDis > 0.5 && vDis < 1.5 && vSizY < 1.25'], ['kesif_tekerler', 'true'], ['kesif_silecekler', 'true'], ['kesif_plaka', 'true']]) {
  const mt = agBul(ad)?.material; if (!mt) continue;
  const eski = mt.onBeforeCompile, anahtar = mt.customProgramCacheKey;
  mt.onBeforeCompile = function (sh, rr) {
    eski?.call(this, sh, rr); sh.uniforms.uSizinti = uSiz;
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying float vSizY; void main() { vSizY = position.y;');
    const f = sh.fragmentShader.replace('void main() {', 'uniform float uSizinti; varying float vSizY; void main() {'), i = f.lastIndexOf('}');
    sh.fragmentShader = f.slice(0, i) + 'if (uSizinti > 0.5 && (' + kosul + ')) gl_FragColor = vec4(1.0, 0.0, 1.0, 1.0); }';
  };
  mt.customProgramCacheKey = function () { return (anahtar ? anahtar.call(this) : '') + '|sizinti'; };
  mt.needsUpdate = true;
}
window.__sizinti = (acik) => {
  zem.material = acik ? macM : zemM; gok.visible = !acik; sahne.background = acik ? new THREE.Color('#ff00ff') : null;
  if (camAg) camAg.material = acik ? karaM : camM0;
  uSiz.value = acik ? 1 : 0;
};
const KUP = 512, kupRT = new THREE.WebGLRenderTarget(KUP, KUP), kupKam = new THREE.PerspectiveCamera(90, 1, 0.02, 500);
const YUZ = { on: [0, 0, 1], arka: [0, 0, -1], sol: [1, 0, 0], sag: [-1, 0, 0], alt: [0, -1, 0.001], ust: [0, 1, 0.001] };
// g: göz [x, y, z]; dir: direksiyon açısı; sikis: süspansiyon sıkışması (m). Dönen: { yüz: [kalın, ince] } (yalnız sızan yüzler).
// kalın: dört komşusu da macenta olan pikseller (gerçek açıklık); ince: 1-2 piksellik çizgiler (cam, yuvasının 4 mm dışında
// durduğundan yandan bakınca cam kenarında kalan kıl payı aralık: camın parçası gibi görünür, hata sayılmaz)
window.__kabinTara = (g, dir = 0, sikis = 0) => {
  const yt = m.R + sikis; m.tekerlerAyarla([yt, yt, yt, yt], [0, 0, 0, 0], dir, 0); m.grup.updateMatrixWorld(true);
  const son = {}, p = new Uint8Array(KUP * KUP * 4);
  for (const [ad, y] of Object.entries(YUZ)) {
    kupKam.position.set(g[0], g[1], g[2]); kupKam.lookAt(g[0] + y[0], g[1] + y[1], g[2] + y[2]);
    r.setRenderTarget(kupRT); r.render(sahne, kupKam); r.render(sahne, kupKam); // iki kez: __ciz gibi (kameraya bağlı değerler bir kare geriden gelir)
    r.readRenderTargetPixels(kupRT, 0, 0, KUP, KUP, p); r.setRenderTarget(null);
    const mk = (i) => p[i * 4] > 200 && p[i * 4 + 1] < 70 && p[i * 4 + 2] > 200;
    let mac = 0, kalin = 0;
    for (let yy = 1; yy < KUP - 1; yy++) for (let xx = 1; xx < KUP - 1; xx++) {
      const i = yy * KUP + xx; if (!mk(i)) continue;
      mac++; if (mk(i - 1) && mk(i + 1) && mk(i - KUP) && mk(i + KUP)) kalin++;
    }
    if (mac) son[ad] = [kalin, mac - kalin];
  }
  return son;
};
// tanı: g noktasından h noktasına doğru ışın; yol üstündeki ilk yüzeyler (ağ adı, uzaklık, nokta, normal, disMi)
window.__isin = (g, h, adet = 9) => {
  const o = new THREE.Vector3(...g), d = new THREE.Vector3(...h).sub(o).normalize();
  const rc = new THREE.Raycaster(o, d, 0.01, 30);
  return rc.intersectObject(m.grup, true).slice(0, adet).map((k) => {
    const dm = k.object.geometry.attributes.disMi, i = k.face?.a ?? 0;
    return (k.object.name || k.object.type) + ' u=' + k.distance.toFixed(3) + ' p=[' + k.point.toArray().map((v) => v.toFixed(3)) + '] n=[' + (k.face ? k.face.normal.toArray().map((v) => v.toFixed(2)) : '') + '] dis=' + (dm ? dm.getX(i) : '-');
  });
};
window.__yuzCiz = (g, ad) => { const y = YUZ[ad]; return window.__ciz(g[0], g[1], g[2], g[0] + y[0], g[1] + y[1], g[2] + y[2], 90); };
window.__hazir = true;
</script></body></html>`;

try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {}
    await bekle(120);
  }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });

  for (const [etiket, sorgu] of [['masaustu', ''], ['mobil', 'mobil']]) {
    const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
    s.on('pageerror', (e) => { hata++; console.log('pageerror:', e.message); });
    s.on('console', (m) => { if (m.type() === 'error') { hata++; console.log('console error:', m.text().slice(0, 300)); } });
    await s.route(`http://localhost:${PORT}/__kesif.html*`, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: STUDYO }));
    await s.goto(`http://localhost:${PORT}/__kesif.html?${sorgu}${SURUM ? '&surum=' + SURUM : ''}`);
    await s.waitForFunction(() => window.__hazir, null, { timeout: 60000 });
    await bekle(750); // varlik.js CC0 dokularının yüklenmesini bekle
    await s.evaluate(() => window.__ciz(4.8, 1.85, 6.2, 0, 0.95, 0.1));
    const sy = await s.evaluate(() => window.__say());
    const soz = await s.evaluate(() => window.__sozlesme());
    console.log(`${etiket.padEnd(10)} -> ${sy.cizim} çizim, ${sy.ucgen} üçgen, boyut(en,yük,boy)=${JSON.stringify(sy.boyut)} · ${JSON.stringify(sy.parca)}`);
    if (!soz.farOk || !soz.stopOk || !soz.karOk || !soz.silecekOk) {
      hata++;
      console.log('HATA: sözleşme alanı eksik:', JSON.stringify(soz));
    }
    if (sy.cizim > 12) {
      hata++;
      console.log(`HATA: ${etiket} çizim sayısı 12 sınırını aştı (${sy.cizim})!`);
    }
    if (etiket === 'mobil' && sy.ucgen > 40000) {
      hata++;
      console.log(`HATA: telefon üçgen sayısı 40 bin sınırını aştı (${sy.ucgen})!`);
    }

    if (etiket === 'mobil') { // telefon ayrıntı düzeyi (LOD) görüntüsü
      await s.evaluate(() => window.__ciz(4.7, 1.85, 6.1, 0, 0.98, 0.10, 40));
      await s.screenshot({ path: dosya('mobil-on-34') });
      await s.evaluate(() => window.__ciz(-4.8, 1.95, -6.1, 0, 1.02, -0.15, 40));
      await s.screenshot({ path: dosya('mobil-arka-34') });
    }
    if (etiket === 'masaustu') {
      console.log(`ışık çapa  -> far=${JSON.stringify(soz.farNoktalari)} stop=${JSON.stringify(soz.stopNoktalari)}`);

      const bakislar = [
        ['on-34', [4.7, 1.85, 6.1, 0, 0.98, 0.10, 40]],
        ['arka-34', [-4.8, 1.95, -6.1, 0, 1.02, -0.15, 40]],
        ['yan', [8.2, 1.18, 0.0, 0, 1.02, 0.0, 38]],
        ['ust', [0.02, 9.2, 0.0, 0, 0.4, 0.0, 40]],
        ['kaput', [2.3, 2.15, 4.3, 0.1, 1.15, 1.45, 36]],
        ['kaput-yan', [3.4, 1.55, 2.2, 0, 1.2, 1.6, 34]],
        ['stepne', [-1.9, 1.45, -4.6, 0, 1.1, -2.3, 36]],
        ['ayrinti-yan', [3.6, 1.35, 0.9, 0.9, 1.1, 0.2, 34]],
        ['ayrinti-on', [1.6, 1.0, 4.4, 0.15, 0.85, 2.2, 34]],
        ['ayrinti-kemer', [2.6, 0.55, 2.9, 0.75, 0.6, 1.5, 30]],
        ['ayrinti-arka', [-2.3, 1.5, -4.3, -0.2, 1.1, -2.2, 34]],
        ['ayrinti-tavan', [2.6, 3.3, -3.6, 0, 2.0, -0.8, 36]],
        ['stepne-yan', [-3.3, 1.3, -2.9, 0, 1.15, -2.3, 30]],
      ];
      for (const [ad, prm] of bakislar) {
        await s.evaluate((q) => window.__ciz(...q), prm);
        await s.screenshot({ path: dosya(ad) });
      }

      // Kabin içi görünümü (temiz + c=1 çamurlu iken iç temizliği ve kaput yansıma kontrolü)
      const kb = await s.evaluate(() => window.__kabin(true));
      const syKabin = await s.evaluate(() => window.__say());
      console.log(`kabin içi  -> ${syKabin.cizim} çizim, ${syKabin.ucgen} üçgen`);
      await s.evaluate(({ g, b }) => window.__ciz(g[0], g[1], g[2], b[0], b[1], b[2], 74), kb);
      await s.screenshot({ path: dosya('kabin') });
      for (const [ad, aci, egim] of [['kabin-sol', 1.15, -0.05], ['kabin-sag', -1.0, -0.06], ['kabin-arka', 2.5, -0.02], ['kabin-asagi', 0.0, -0.45], ['kabin-yukari', -0.3, 0.35]]) {
        const p = await s.evaluate(([aci, egim]) => { const g = window.__m.kabinGoz(new (window.__m.grup.position.constructor)()); const b = window.__m.kabinBak(new (window.__m.grup.position.constructor)(), aci, egim); return { g: [g.x, g.y, g.z], b: [b.x, b.y, b.z] }; }, [aci, egim]);
        await s.evaluate(({ g, b }) => window.__ciz(g[0], g[1], g[2], b[0], b[1], b[2], 74), p);
        await s.screenshot({ path: dosya(ad) });
      }

      // Kabinden camlar dışında hiçbir yerden dışarısı (yer, gövdenin dışı, teker) görünmemeli: düz + direksiyon kırık ve
      // süspansiyon sıkışmış; göz yerinde ve baş hareketi payıyla biraz aşağıda / önde, bir de yolcu koltuğundan
      await s.evaluate(() => window.__sizinti(true));
      const [gx, gy, gz] = kb.g;
      if (process.env.ISIN) for (const h of process.env.ISIN.split(';')) { // tanı: ISIN="x,y,z;x,y,z" gözden bu noktalara ışın
        console.log(`ışın -> ${h}:\n  ` + (await s.evaluate(([g, h]) => window.__isin(g, h), [kb.g, h.split(',').map(Number)])).join('\n  '));
      }
      for (const [ad, goz, dir, sikis] of [
        ['duz', [gx, gy, gz], 0, 0], ['sol', [gx, gy, gz], 0.6, 0.12], ['sag', [gx, gy, gz], -0.6, 0.12],
        ['alcak', [gx, gy - 0.07, gz + 0.06], 0.6, 0.12], ['yolcu', [-gx, gy - 0.05, gz], -0.6, 0.12],
      ]) {
        const son = await s.evaluate(([g, d, k]) => window.__kabinTara(g, d, k), [goz, dir, sikis]);
        let ince = 0, kalinT = 0;
        for (const [yuz, [kalin, inc]] of Object.entries(son)) {
          if (kalin <= 20) { ince += inc + kalin; continue; } // birkaç piksel: cam kenarı aralığının kalınlaştığı nokta (gerçek açıklık yüzlerce piksel)
          ince += inc; kalinT += kalin;
          hata++;
          console.log(`HATA: kabin sızıntısı (${ad}, ${yuz} yüzü): dışarısı ${kalin} piksel`);
          await s.evaluate(([g, y]) => window.__yuzCiz(g, y), [goz, yuz]);
          await s.screenshot({ path: dosya(`sizinti-${ad}-${yuz}`) });
        }
        if (!kalinT) console.log(`kabin sızıntı (${ad.padEnd(5)}) -> yok${ince ? ` (cam kenarı kıl payı: ${ince} piksel)` : ''}`);
      }
      await s.evaluate(() => { window.__sizinti(false); window.__kabin(true); });

      await s.evaluate(() => { window.__kir(1.0, 0.35); window.__kar(0.0); });
      await s.evaluate(({ g, b }) => window.__ciz(g[0], g[1], g[2], b[0], b[1], b[2], 74), kb);
      await s.screenshot({ path: dosya('kabin-camur1') });
      await s.evaluate(() => { window.__kir(0, 0); window.__kabin(false); });

      // Çamur 0 / 0,5 / 1 (koyu ıslak kahverengi, camların altında biter, lastik diş araları ve yanaklar çamur dolar)
      for (const [ad, cVal, tVal] of [['camur-0', 0.0, 0.0], ['camur-05', 0.5, 0.05], ['camur-1', 1.0, 0.10]]) {
        await s.evaluate(([c, t]) => window.__kir(c, t), [cVal, tVal]);
        await s.evaluate(() => window.__ciz(4.5, 1.55, 5.4, 0, 0.88, -0.05, 40));
        await s.screenshot({ path: dosya(ad) });
      }
      await s.evaluate(() => window.__kir(0, 0));

      // Kar 0 / 0,5 / 1 (#112) + arka stepne kılıfı kontrolü + çamur üstü kar birikmesi
      for (const [ad, kVal] of [['kar-0', 0.0], ['kar-05', 0.5], ['kar-1', 1.0]]) {
        await s.evaluate((k) => window.__kar(k), kVal);
        await s.evaluate(() => window.__ciz(4.5, 2.05, 5.4, 0, 1.02, -0.05, 40));
        await s.screenshot({ path: dosya(ad) });
      }
      await s.evaluate(() => window.__ciz(-4.6, 2.05, -5.8, 0, 1.05, -0.15, 40));
      await s.screenshot({ path: dosya('kar-arka-1') });
      await s.evaluate(() => { window.__kir(0.85, 0.0); window.__kar(0.85); });
      await s.evaluate(() => window.__ciz(4.5, 1.95, 5.4, 0, 0.98, -0.05, 40));
      await s.screenshot({ path: dosya('kar-camur-1') });
      await s.evaluate(() => { window.__kir(0, 0); window.__kar(0); });

      // Karda sürüş: dişe dolan ve alt gövdeye yapışan kar (0,35 / 0,7 / 1), yakından ve uzaktan
      for (const [ad, t, sc] of [['kar-teker-03', 0.35, 0.3], ['kar-teker-07', 0.7, 0.6], ['kar-teker-1', 1.0, 1.0]]) {
        await s.evaluate(([t, sc]) => window.__karSurus(t, sc), [t, sc]);
        await s.evaluate(() => window.__ciz(1.85, 0.66, 2.95, 0.86, 0.46, 1.55, 36));
        await s.screenshot({ path: dosya(ad) });
      }
      await s.evaluate(() => window.__ciz(7.5, 2.0, 9.5, 0, 0.8, 0, 40));
      await s.screenshot({ path: dosya('kar-teker-uzak') });
      await s.evaluate(() => window.__ciz(-2.4, 1.1, -4.4, -0.3, 0.8, -1.6, 40));
      await s.screenshot({ path: dosya('kar-teker-arka') });
      await s.evaluate(() => { window.__kar(0.8); window.__ciz(-1.9, 1.75, -4.6, 0, 1.15, -2.3, 36); });
      await s.screenshot({ path: dosya('kar-stepne') });
      await s.evaluate(() => window.__ciz(-0.9, 1.75, -3.5, 0.25, 1.55, -2.2, 30));
      await s.screenshot({ path: dosya('kar-arka-yakin') });
      await s.evaluate(() => { window.__kar(0); window.__karSurus(0, 0); window.__kir(0.9, 0); window.__ciz(-1.9, 1.45, -4.6, 0, 1.1, -2.3, 36); });
      await s.screenshot({ path: dosya('camur-stepne') });
      await s.evaluate(() => window.__kir(0, 0));
      await s.evaluate(() => window.__karSurus(0, 0));

      // Hareketli ön silecekler 0 / 0,5 / 1 (#113.7)
      for (const [ad, aVal] of [['silecek-0', 0.0], ['silecek-05', 0.5], ['silecek-1', 1.0]]) {
        await s.evaluate((a) => window.__silecek(a), aVal);
        await s.evaluate(() => window.__ciz(0.55, 1.68, 2.35, 0.10, 1.46, 0.72, 38));
        await s.screenshot({ path: dosya(ad) });
      }
      await s.evaluate(() => window.__silecek(0));
    }
    await s.close();
  }
  await tarayici.close();
} finally {
  sunucu.kill();
}
console.log(hata ? `TOPLAM ${hata} hata` : 'TOPLAM: hata yok');
process.exit(hata ? 1 : 0);
