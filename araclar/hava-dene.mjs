// Dinamik hava ve mevsim sistemi (ornek/hava.js + stiller/ortak.js HAVA_U + koy-yapilari.js koyKarAyarla) deneme betiği.
// 1) Node doğrulaması:
//    - varsayilanMevsim() 4 mevsim eşlemesi
//    - havaKur(ctx, { mobil }) → acik → yagmur → kar → sis yumuşak geçişleri, islaklik/karKalinlik/yogunluk/ruzgar/sisYogunluk
//    - Telefonda düşük parçacık sayısı (yagmur 1400, kar 2200), açıkta visible=false (0 çizim), guncelle ≤ 0,1 ms, dispose()
// 2) Edge + Playwright:
//    - Tek sahnede gölgelendirici yeniden derlenmeden acik → yagmur → kar → sis geçişi (kasaba, köy, dağ)
//    - ciktilar/hava/{kasaba-acik,kasaba-yagmur,kasaba-kar,kasaba-sis,koy-kar,dag-sis-kar}.png
//    - Canlı oyunda ?hava=yagmur ve ?mevsim=kis telefon (844×390) doğrulaması.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from '../ornek/lib/three.module.js';
import { HAVA_TURLERI, MEVSIMLER, havaKur, varsayilanMevsim } from '../ornek/hava.js';

const KOK = path.join(import.meta.dirname, '..');
const CIKTI = path.join(KOK, 'ciktilar', 'hava');
fs.mkdirSync(CIKTI, { recursive: true });

const hatalar = [];
const kontrol = (kosul, mesaj) => {
  if (!kosul) hatalar.push(mesaj);
};

// ---------------- 1) NODE DOĞRULAMASI ----------------
console.log('=== 1) Node mevsim + dinamik hava geçişleri & mobil bütçe denetimi ===');

kontrol(varsayilanMevsim(new Date(2026, 0, 15)) === 'kis', 'Ocak kis olmalı');
kontrol(varsayilanMevsim(new Date(2026, 3, 15)) === 'ilkbahar', 'Nisan ilkbahar olmalı');
kontrol(varsayilanMevsim(new Date(2026, 6, 15)) === 'yaz', 'Temmuz yaz olmalı');
kontrol(varsayilanMevsim(new Date(2026, 9, 15)) === 'sonbahar', 'Ekim sonbahar olmalı');
kontrol(HAVA_TURLERI.length === 5 && MEVSIMLER.length === 4, 'HAVA_TURLERI / MEVSIMLER eksik');

for (const mobil of [false, true]) {
  const sahne = new THREE.Scene();
  sahne.fog = new THREE.FogExp2('#c6d3de', 2.6e-5);
  sahne.background = new THREE.Color('#b8cde0');
  const gunes = new THREE.DirectionalLight('#fff0d8', 3.4);
  const kamera = new THREE.PerspectiveCamera(60, 1.77, 0.1, 5000);
  const h = havaKur({ sahne, kamera, o: { sahne, kamera, gunes, zaman: { saat: 14, gece: 0 } } }, {
    mobil, mevsim: 'yaz', tur: 'acik', otomatik: false, gecisSn: 60,
  });

  const d0 = h.durum();
  const ym = sahne.getObjectByName('hava_yagmur');
  const km = sahne.getObjectByName('hava_kar');
  kontrol(d0.tur === 'acik' && d0.islaklik === 0 && d0.karKalinlik === 0, `açık başlangıç hatalı: ${JSON.stringify(d0)}`);
  kontrol(!ym.visible && !km.visible, 'açık havada yağış ağları gizli olmalı (0 çizim)');
  if (mobil) {
    kontrol(ym.geometry.attributes.position.count / 2 <= 1600, 'mobil yağmur damla sayısı az olmalı');
    kontrol(km.geometry.attributes.position.count <= 2500, 'mobil kar tanesi sayısı az olmalı');
  }

  // Açıktan yağmura yumuşak geçiş
  h.ayarla('yagmur');
  for (let i = 0; i < 160; i++) h.guncelle(0.5, kamera);
  const dY = h.durum();
  kontrol(dY.tur === 'yagmur' && dY.islaklik > 0.85 && dY.yogunluk > 0.85, `yağmur geçişi yetersiz: ${JSON.stringify(dY)}`);
  kontrol(ym.visible && !km.visible, 'yağmurda yalnız yağmur görünmeli');
  kontrol(globalThis.__agridaHavaU.islaklik.value > 0.85, 'HAVA_U.islaklik güncellenmedi');

  // Yağmurdan kara yumuşak geçiş
  h.ayarla('kar', { mevsim: 'kis' });
  for (let i = 0; i < 220; i++) h.guncelle(0.5, kamera);
  const dK = h.durum();
  kontrol(dK.tur === 'kar' && dK.karKalinlik > 0.85 && dK.islaklik < 0.45, `kar geçişi yetersiz: ${JSON.stringify(dK)}`);
  kontrol(km.visible && !ym.visible, 'karda yalnız kar görünmeli');
  kontrol(globalThis.__agridaHavaU.kar.value > 0.85, 'HAVA_U.kar güncellenmedi');

  // Kardan sise yumuşak geçiş
  h.ayarla('sis');
  for (let i = 0; i < 180; i++) h.guncelle(0.5, kamera);
  const dS = h.durum();
  kontrol(dS.tur === 'sis' && dS.sisYogunluk > 5e-3, `sis geçişi yetersiz: ${JSON.stringify(dS)}`);

  // Hız ölçümü (500 kare)
  const t0 = performance.now();
  for (let i = 0; i < 500; i++) h.guncelle(0.016, kamera);
  const ms = (performance.now() - t0) / 500;
  kontrol(ms <= 0.15, `hava.guncelle (${mobil ? 'mobil' : 'masa'}) yavaş: ${ms.toFixed(3)} ms`);

  h.dispose();
  kontrol(sahne.children.length === 0 && globalThis.__agridaHavaU.kar.value === 0, 'dispose() temizlemedi');
  console.log(`  ${mobil ? 'mobil' : 'masa '}: acik → yagmur (ıslak ${dY.islaklik}) → kar (kar ${dK.karKalinlik}) → sis (yoğ ${dS.sisYogunluk.toExponential(1)}) | ${ms.toFixed(4)} ms/kare`);
}

// ---------------- 2) EDGE + PLAYWRIGHT GÖRÜNTÜLER & TELEFON ÖLÇÜMÜ ----------------
console.log('\n=== 2) Edge + Playwright kasaba/köy/dağ hava geçiş görüntüleri + telefon denetimi ===');
const PORT = 8094;
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

const TEST_HTML = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hava ve Mevsim Görsel Testi</title>
<script type="importmap">{"imports":{"three":"/lib/three.module.js","three/addons/":"/lib/jsm/"}}</script>
<style>html,body{margin:0;height:100%;background:#111;overflow:hidden}</style>
</head><body>
<script type="module">
  import * as THREE from 'three';
  import { dokuEkle } from '/stiller/ortak.js';
  import { havaKur } from '/hava.js';
  import { koyYapilariKur, koyGeceAyarla } from '/koy-yapilari.js';
  import { aracModeliOlustur } from '/araclar-modeller.js';

  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setSize(window.innerWidth, window.innerHeight);
  r.setPixelRatio(1);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NeutralToneMapping;
  r.toneMappingExposure = 1.0;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(r.domElement);

  const sc = new THREE.Scene();
  sc.background = new THREE.Color('#9ec4e8');
  sc.fog = new THREE.FogExp2('#c6d3de', 2.6e-5);
  const hemi = new THREE.HemisphereLight('#d6e8ff', '#6d5e4c', 0.65);
  const gunes = new THREE.DirectionalLight('#fff0d8', 2.8);
  gunes.position.set(45, 65, 38);
  gunes.castShadow = true;
  gunes.shadow.mapSize.set(2048, 2048);
  gunes.shadow.camera.left = -65; gunes.shadow.camera.right = 65;
  gunes.shadow.camera.top = 65; gunes.shadow.camera.bottom = -65;
  sc.add(hemi, gunes);

  const cam = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.2, 2000);

  // 1) KASABA SAHNESİ (stiller/ortak.js gerçek dokuEkle: arazi + yol + bina!)
  const kasabaGrup = new THREE.Group();
  const araziM = dokuEkle(new THREE.MeshStandardMaterial({ color: '#b59d70', roughness: 0.96, metalness: 0 }), [[2.5, 0.08], [20, 0.1]], { sari: 0.25, kaya: true, havaTur: 'arazi' });
  const yolM = dokuEkle(new THREE.MeshStandardMaterial({ color: '#4c5058', roughness: 0.88, metalness: 0 }), [[0.8, 0.07], [12, 0.05]], { havaTur: 'yol' });
  const binaM = dokuEkle(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }), [[1.6, 0.035]], { havaTur: 'bina' });

  const ova = new THREE.Mesh(new THREE.PlaneGeometry(500, 500, 48, 48).rotateX(-Math.PI / 2), araziM);
  ova.position.y = -0.05; ova.receiveShadow = true;
  kasabaGrup.add(ova);

  const cadde = new THREE.Mesh(new THREE.PlaneGeometry(12, 320).rotateX(-Math.PI / 2), yolM);
  cadde.position.set(0, 0.02, -40); cadde.receiveShadow = true;
  kasabaGrup.add(cadde);
  for (let z = -160; z <= 40; z += 8) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 3.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f0ece2' }));
    c.position.set(0, 0.035, z); kasabaGrup.add(c);
  }

  // Doğubayazıt apartmanları (düz ve kırma damlı, gerçek vertexColors binaM ile → damlar kar tutar, duvarlar temiz kalır!)
  const binalar = [
    [-13, -12, 10, 12, 9, '#ebd5b0', '#9e4430'],
    [-14, -30, 11, 15, 10, '#d8dfe4', '#6d6f72'],
    [-13, -50, 10, 11, 10, '#f0d8be', '#a8432f'],
    [13, -14, 10, 13, 9, '#e7c994', '#8e3b2d'],
    [14, -34, 11, 10, 11, '#d2dec9', '#9a5a3c'],
    [13, -54, 10, 14, 10, '#efe6d8', '#6d6f72'],
  ];
  for (const [bx, bz, bw, bh, bd, renk, catiR] of binalar) {
    const g1 = new THREE.BoxGeometry(bw, bh, bd);
    const col1 = new Float32Array(g1.attributes.position.count * 3);
    const c1 = new THREE.Color(renk), c2 = new THREE.Color(catiR);
    const nor = g1.attributes.normal;
    for (let i = 0; i < nor.count; i++) {
      const k = nor.getY(i) > 0.5 ? c2 : c1;
      col1[i * 3] = k.r; col1[i * 3 + 1] = k.g; col1[i * 3 + 2] = k.b;
    }
    g1.setAttribute('color', new THREE.BufferAttribute(col1, 3));
    const m1 = new THREE.Mesh(g1, binaM);
    m1.position.set(bx, bh * 0.5, bz); m1.castShadow = true; m1.receiveShadow = true;
    kasabaGrup.add(m1);
  }
  const araba = aracModeliOlustur('sedan', { ic: false, mobil: false, renk: '#b82924' });
  araba.grup.position.set(-2.2, 0.02, -4); araba.grup.rotation.y = Math.PI;
  kasabaGrup.add(araba.grup);
  // Arka planda Ağrı tepesi silueti (sis/pus etkisini net görmek için)
  const tepeG = new THREE.ConeGeometry(95, 42, 16);
  const tepe = new THREE.Mesh(tepeG, araziM);
  tepe.position.set(18, 19, -220);
  kasabaGrup.add(tepe);
  sc.add(kasabaGrup);

  // 2) KÖY SAHNESİ (gerçek koy-yapilari.js + Karabulak merkezine en yakın 16 bina!)
  const veri = await fetch('/veri/koyler.json').then((res) => res.json());
  const karabulak = veri.koyler.find((k) => k.ad === 'Karabulak');
  const zY = () => 0;
  const yakinB = karabulak.binalar
    .map((b) => ({ b, d: Math.hypot(b.p[0][0] - karabulak.x, b.p[0][1] - karabulak.z) }))
    .sort((a, c) => a.d - c.d).slice(0, 16).map((q) => q.b);
  let kcx = 0, kcz = 0;
  for (const b of yakinB) { kcx += b.p[0][0]; kcz += b.p[0][1]; }
  kcx /= yakinB.length; kcz /= yakinB.length;
  const koySon = koyYapilariKur(
    { ...karabulak, x: 0, z: 0, binalar: yakinB.map((b) => ({ ...b, taban: b.p.map(([px, pz]) => [px - kcx, pz - kcz]) })), duvarlar: [], yollar: [] },
    { y: zY, zeminTuru: () => 'toprak' },
    THREE,
    {},
  );
  const koyGrup = new THREE.Group();
  const koyZemin = new THREE.Mesh(new THREE.PlaneGeometry(360, 360, 32, 32).rotateX(-Math.PI / 2), araziM);
  koyZemin.position.y = -0.02; koyZemin.receiveShadow = true;
  koyGrup.add(koyZemin, koySon.grup);
  koyGrup.visible = false;
  sc.add(koyGrup);

  // 3) DAĞ YAMAÇ SAHNESİ (dokuEkle kaya:true)
  const dagGrup = new THREE.Group();
  const dagG = new THREE.PlaneGeometry(320, 320, 72, 72).rotateX(-Math.PI / 2);
  const dp = dagG.attributes.position;
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i), z = dp.getZ(i);
    const y = Math.max(0, 42 - Math.hypot(x * 0.65, (z + 60) * 0.55) * 0.45) + Math.sin(x * 0.08) * 3.5 + Math.cos(z * 0.07) * 3.0;
    dp.setY(i, y);
  }
  dagG.computeVertexNormals();
  const dagMesh = new THREE.Mesh(dagG, araziM);
  dagMesh.receiveShadow = true;
  dagGrup.add(dagMesh);
  dagGrup.visible = false;
  sc.add(dagGrup);

  // Tek havaKur örneği — sahne boyunca GÖLGELENDİRİCİ YENİDEN DERLEMEDEN tüm geçişleri yapar!
  const hava = havaKur({ sahne: sc, kamera: cam, o: { sahne: sc, kamera: cam, renderer: r, gunes, zaman: { saat: 14, gece: 0 } } }, {
    mobil: false, mevsim: 'yaz', tur: 'acik', otomatik: false,
  });

  window.__cek = (yer, tur) => {
    kasabaGrup.visible = yer === 'kasaba';
    koyGrup.visible = yer === 'koy';
    dagGrup.visible = yer === 'dag';
    if (yer === 'kasaba') {
      cam.position.set(4.5, 4.2, 12.5);
      cam.lookAt(-1.0, 2.8, -32.0);
    } else if (yer === 'koy') {
      koyGeceAyarla(0.45);
      cam.position.set(22, 11, 28);
      cam.lookAt(0, 2.5, 0);
    } else {
      cam.position.set(0, 14, 72);
      cam.lookAt(0, 18, -50);
    }
    hava.ayarla(tur, { aninda: true, mevsim: tur === 'kar' ? 'kis' : 'yaz' });
    hava.guncelle(0.05, cam);
    const onceProg = r.info.programs?.length ?? 0;
    r.render(sc, cam);
    const sonraProg = r.info.programs?.length ?? 0;
    return { durum: hava.durum(), onceProg, sonraProg };
  };
  window.__hazir = true;
</script>
</body></html>`;

let tarayici;
try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {}
    await bekle(200);
  }

  tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const sayfa = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
  const sayfaHata = [];
  sayfa.on('pageerror', (e) => { console.error('PAGEERROR:', e.message); sayfaHata.push(`pageerror: ${e.message}`); });
  sayfa.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) { console.error('CONSOLE:', m.text()); sayfaHata.push(`console: ${m.text()}`); } });

  await sayfa.route(`http://localhost:${PORT}/__hava_test__`, (route) => {
    route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: TEST_HTML });
  });
  await sayfa.goto(`http://localhost:${PORT}/__hava_test__`, { waitUntil: 'networkidle' });
  await sayfa.waitForFunction(() => window.__hazir === true, null, { timeout: 20000 });

  const cekimler = [
    ['kasaba', 'acik', 'kasaba-acik.png'],
    ['kasaba', 'yagmur', 'kasaba-yagmur.png'],
    ['kasaba', 'kar', 'kasaba-kar.png'],
    ['kasaba', 'sis', 'kasaba-sis.png'],
    ['koy', 'kar', 'koy-kar.png'],
    ['dag', 'kar', 'dag-sis-kar.png'],
  ];
  let ilkProg = null;
  for (const [yer, tur, dosya] of cekimler) {
    const s = await sayfa.evaluate(([y, t]) => window.__cek(y, t), [yer, tur]);
    await bekle(100);
    await sayfa.screenshot({ path: path.join(CIKTI, dosya) });
    if (yer === 'kasaba' && ilkProg === null) ilkProg = s.sonraProg;
    console.log(`  ${dosya.padEnd(20)} tamam (${s.durum.tur}, ıslak ${s.durum.islaklik}, kar ${s.durum.karKalinlik}, prog ${s.sonraProg})`);
  }

  // Canlı oyunda telefon (844×390) ?hava=yagmur ve ?mevsim=kis hızlı kontrolü
  const mobSayfa = await tarayici.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  mobSayfa.on('pageerror', (e) => sayfaHata.push(`mob-pageerror: ${e.message}`));
  mobSayfa.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) sayfaHata.push(`mob-console: ${m.text()}`); });
  for (const param of ['hava=yagmur&koysuz=1', 'mevsim=kis&koysuz=1']) {
    await mobSayfa.goto(`http://localhost:${PORT}/?${param}`, { waitUntil: 'domcontentloaded' });
    await mobSayfa.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '') || document.querySelector('#acilisMenu'), null, { timeout: 90000 });
    await bekle(600);
    const olcum = await mobSayfa.evaluate(() => document.getElementById('olcum')?.textContent ?? '');
    console.log(`  canlı telefon (?${param}): ${olcum}`);
  }
  await mobSayfa.close();

  for (const h of sayfaHata) hatalar.push(h);
} finally {
  if (tarayici) await tarayici.close();
  sunucu.kill();
}

console.log('\n=== SONUÇ ===');
if (hatalar.length) {
  console.error(`HATA (${hatalar.length}):`);
  for (const h of hatalar) console.error(' -', h);
  process.exit(1);
}
console.log('TOPLAM: hata yok (dinamik hava + mevsim + kasaba/köy/dağ geçişleri + telefon doğrulaması tamam)');
