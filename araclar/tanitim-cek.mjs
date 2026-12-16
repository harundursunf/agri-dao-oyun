// Tanıtım videosu çekimi: oyun sahte saatle kare kare ilerletilir (Playwright clock), sahneler betikle çekilir.
// Kamera, ornek.js'deki window.__sinemaKam kancasıyla yönetilir (yalnız tanitim dalında); araç sürerken de çalışır.
// Sahte saat iki işe yarar: (1) sunucuda yavaş yazılım WebGL'de bile her kare sabit 1/60 sn ilerler, video akıcı olur;
// (2) oyun kendini hızlı sanır, dinamik çözünürlüğü düşürmez. Tarih haziran: hava ve mevsim yaz.
//
// Kullanım (sunucuda):  node araclar/uzak.mjs "npm i --no-save playwright@1 && npx playwright install --with-deps chromium && node araclar/tanitim-cek.mjs --kareler" --dal tanitim
//   --kareler            her sahneden bir kare (senaryo onayı)  → ciktilar/tanitim/kareler/<sahne>.png
//   --sahne a,b          yalnız bu sahneler
//   --boyut 540x960      görüntü boyutu (dikey 9:16)
// Bu bilgisayarda denemek için: YEREL=1 node araclar/tanitim-cek.mjs --kareler --sahne plaka
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = 8097;
const YEREL = process.env.YEREL === '1';
const arg = (ad, v) => { const i = process.argv.indexOf(ad); return i < 0 ? v : process.argv[i + 1]; };
const KARELER = process.argv.includes('--kareler');
const [W, H] = arg('--boyut', '540x960').split('x').map(Number);
const SECILEN = arg('--sahne', '')?.split(',').filter(Boolean);
const CIK = path.join(KOK, 'ciktilar', 'tanitim'); fs.mkdirSync(path.join(CIK, 'kareler'), { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sure = (t0) => ((Date.now() - t0) / 1000).toFixed(1) + ' sn';

// ---- Yerler (ornek/veri'den hesaplandı) ----
const CADDE = { a: [-3139, -2254], b: [-3820, -2751] };            // Belediye önünden geçen 843 m düz ana cadde, iki yanı bina
const CADDE_YON = Math.atan2(CADDE.b[0] - CADDE.a[0], CADDE.b[1] - CADDE.a[1]);
const cadde = (t) => [CADDE.a[0] + (CADDE.b[0] - CADDE.a[0]) * t, CADDE.a[1] + (CADDE.b[1] - CADDE.a[1]) * t];
const D100 = { a: [12144, 6719], b: [20941, 11626] };              // Doğubayazıt–Gürbulak yolu, 10 km düz
const D100_YON = Math.atan2(D100.b[0] - D100.a[0], D100.b[1] - D100.a[1]);
const d100 = (t) => [D100.a[0] + (D100.b[0] - D100.a[0]) * t, D100.a[1] + (D100.b[1] - D100.a[1]) * t];
const RENK = '#a3121a', PLAKA = '04 AGR 04'; // afişteki gibi: koyu kırmızı, 04 AGR 04
const ZIRVE = [14603, -20135], SARAY = [0, 0], BELEDIYE = [-3806, -2716], DOSTALI = [6060, 2594];

// ---- Sahneler ----
// kur: hava, saat, araç, ışınlanma. kam: 'arac' (araca göre: [ileri, yukarı, sağ] metre) ya da 'sabit' (dünya; y = zemin + değer).
const SAHNELER = [
  { id: 'plaka', ad: 'Açılış: 04 plaka, yakın', saat: 17.8, hava: 'acik', arac: 'luks', git: [...cadde(0.05), CADDE_YON],
    kam: { tip: 'arac', poz: [7.2, 1.0, 2.2], bak: [0.6, 0.85, 0], fov: 40 } },
  { id: 'saray', ad: 'İshak Paşa Sarayı ve Ağrı Dağı, gün doğumu', saat: 7.2, hava: 'acik', arac: 'luks', git: [199, 84, 0],
    // yüksekten: alçakta sarayın arkasındaki tepe dağı kapatıyor. Bakış 11° aşağı: önde saray, tepelerin üstünde dağ
    kam: { tip: 'sabit', poz: [SARAY[0] - 0.587 * 350, 200, SARAY[1] + 0.81 * 350], bak: [SARAY[0] + 0.587 * 650, -194, SARAY[1] - 0.81 * 650], bakKam: true, fov: 55 } },
  { id: 'cadde', ad: 'Merkez: lüks araba gaza basıyor', saat: 18.4, hava: 'acik', arac: 'luks', git: [...cadde(0.3), CADDE_YON],
    kam: { tip: 'arac', poz: [-6.5, 1.1, -2.6], bak: [8, 0.8, 0], fov: 50 } },
  { id: 'sehir', ad: 'Doğubayazıt üstünden, akşam', saat: 19.0, hava: 'acik', arac: 'luks', git: [...cadde(0.5), CADDE_YON],
    kam: { tip: 'sabit', poz: [BELEDIYE[0] - 0.587 * 600, 170, BELEDIYE[1] + 0.81 * 600], bak: [BELEDIYE[0] + 0.587 * 2000, 200, BELEDIYE[1] - 0.81 * 2000], fov: 55 } },
  { id: 'd100', ad: 'Gürbulak yolu (D100), arkada Ağrı Dağı', saat: 17.4, hava: 'acik', arac: 'luks', git: [...d100(0.3), D100_YON], isinma: 300,
    kam: { tip: 'sabit', poz: [d100(0.3)[0] - 0.487 * 28, 2.2, d100(0.3)[1] + 0.873 * 28], bak: [ZIRVE[0], 3800, ZIRVE[1]], bakMutlak: true, fov: 50 } },
  { id: 'koy', ad: 'Dostali: 4x4 yağmurda köy yolunda', saat: 15.5, hava: 'yagmur', koy: 'Dostali',
    kam: { tip: 'arac', poz: [6, 0.8, 3], bak: [0, 0.8, 0], fov: 45 } },
  { id: 'koyUst', ad: 'Dostali yukarıdan, yağmur', saat: 15.5, hava: 'yagmur', koy: 'Dostali',
    kam: { tip: 'sabit', poz: [DOSTALI[0] - 160, 45, DOSTALI[1] - 240], bak: [DOSTALI[0] + 20, 0, DOSTALI[1] - 30], fov: 55 } },
  { id: 'gece', ad: 'Merkez, gece farlar', saat: 21.2, hava: 'acik', arac: 'luks', git: [...cadde(0.35), CADDE_YON],
    kam: { tip: 'arac', poz: [9, 0.9, -1.5], bak: [0, 0.7, 0], fov: 45 } },
];

// ---- tarayıcı ve oyun ----
const { chromium } = YEREL
  ? await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href)
  : await import('playwright');
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let tarayici;
try {
  for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tarayici = await chromium.launch(YEREL ? { channel: 'msedge', args: ['--ignore-gpu-blocklist'] }
    // sunucuda tam Chromium, yeni başsız kip: eski "headless shell" saat durdurulunca yeni kare üretmiyor, ekran görüntüsü takılıyor
    : { channel: 'chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const sayfa = await tarayici.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  sayfa.on('pageerror', (e) => console.log('  ! pageerror', e.message.slice(0, 200)));
  sayfa.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || /çözünürlük ölçeği/.test(t)) console.log('  ·', t.slice(0, 160)); });

  // haziran sabahı: hava.js mevsimi tarihten alır (aralıkta her yer kar olurdu)
  await sayfa.clock.install({ time: new Date('2026-06-20T07:00:00') });
  const t0 = Date.now();
  await sayfa.goto(`http://localhost:${PORT}/?kalite=yuksek&ertelesiz&mevsim=yaz&hava=acik`);
  await sayfa.waitForSelector('#menuBasla', { timeout: 600000 });
  await sayfa.evaluate(() => document.getElementById('menuBasla').click()); // tıklama sonrası gezinme beklenmez (yavaş sunucuda zaman aşımı)
  await sayfa.waitForFunction(() => window.__oyun?.menu === 'kapali', null, { timeout: 120000 });
  await sayfa.evaluate(() => window.__oyun.koyYukle());
  console.log(`oyun açıldı (${sure(t0)})`);

  // arayüzü gizle: yalnız oyun tuvali görünür
  await sayfa.addStyleTag({ content: 'body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important} canvas.gizli{visibility:hidden!important}' });
  await sayfa.evaluate(() => { // en büyük tuval oyunun kendisi; mini harita gibi küçük tuvaller gizlenir
    const t = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height);
    for (const c of t.slice(1)) c.classList.add('gizli');
  });

  // kamera kancası: __sinemaAyar'a göre her karede kamerayı yerleştirir
  await sayfa.evaluate(() => {
    const ileriSag = (yon) => ({ fx: Math.sin(yon), fz: Math.cos(yon), rx: -Math.cos(yon), rz: Math.sin(yon) });
    // oyunun rota göstergeleri (yol okları, hedef halkası ve sarı ışık sütunu: oyun-ui.js rotaGrup) çekimde görünmesin
    let rotaGrup = null;
    window.__sahne.traverse((o) => { const p = o.geometry?.parameters; if (!rotaGrup && o.isMesh && o.geometry.type === 'CylinderGeometry' && p.height === 28 && p.radiusTop === 1.4) rotaGrup = o.parent?.parent ?? null; });
    window.__sinemaKam = (kam, dt, k) => {
      if (rotaGrup) rotaGrup.visible = false;
      const a = window.__sinemaAyar; if (!a) return;
      let poz, bak;
      if (a.tip === 'arac') {
        const { fx, fz, rx, rz } = ileriSag(k.yon ?? 0);
        const yer = (o) => [k.x + fx * o[0] + rx * o[2], k.y + o[1], k.z + fz * o[0] + rz * o[2]];
        poz = yer(a.poz); bak = yer(a.bak);
      } else { poz = a.pozM; bak = a.bakM; }
      if (kam.fov !== a.fov) { kam.fov = a.fov; kam.updateProjectionMatrix(); }
      kam.position.set(poz[0], poz[1], poz[2]);
      kam.lookAt(bak[0], bak[1], bak[2]);
    };
  });

  // saati durdur: bundan sonra oyun yalnız bizim ilerlettiğimiz kadar ilerler (her adım 1/60 sn)
  await sayfa.clock.pauseAt(new Date((await sayfa.evaluate(() => Date.now())) + 5000)); // yavaş sunucuda istek varana dek saat ilerler: pay bırak
  const ilerle = async (n) => { for (let i = 0; i < n; i++) await sayfa.clock.runFor(1000 / 60); };
  const ISINMA = Number(arg('--isinma', YEREL ? 240 : 120)); // sahne başına ısınma karesi (yükleme, ayrıntı düzeyi)

  const sahneler = SAHNELER.map((s) => ({ renk: RENK, plaka: PLAKA, ...s })).filter((s) => !SECILEN?.length || SECILEN.includes(s.id));
  for (const s of sahneler) {
    const t1 = Date.now();
    await sayfa.evaluate(async (s) => {
      const o = window.__oyun;
      window.__hava?.ayarla?.(s.hava, { aninda: true });
      const el = document.getElementById('fotoSaat');
      if (el) { el.disabled = false; el.value = String(s.saat); el.dispatchEvent(new Event('input')); }
      if (s.koy) o.koyGit(s.koy, 'arazi');
      else { if (s.arac) window.__garaj?.aracUygula(s.arac, s.renk, s.plaka); o.testGit(s.git[0], s.git[1], 'arac', s.git[2]); }
      const kam = { ...s.kam };
      if (kam.tip === 'sabit') {
        const y = (x, z) => window.__zemin.y(x, z);
        kam.pozM = [kam.poz[0], y(kam.poz[0], kam.poz[2]) + kam.poz[1], kam.poz[2]];
        kam.bakM = kam.bakMutlak ? kam.bak : kam.bakKam ? [kam.bak[0], kam.pozM[1] + kam.bak[1], kam.bak[2]] : [kam.bak[0], y(kam.bak[0], kam.bak[2]) + kam.bak[1], kam.bak[2]];
      }
      window.__sinemaAyar = kam;
    }, s);
    const tk = Date.now(), n = s.isinma ?? ISINMA;
    await ilerle(n); // yükleme ve ayrıntı düzeyi otursun
    const kareMs = Math.round((Date.now() - tk) / n);
    if (KARELER) await sayfa.screenshot({ path: path.join(CIK, 'kareler', `${s.id}.png`), timeout: 180000 });
    const d = await sayfa.evaluate(() => ({ kip: window.__oyun.kip, x: window.__oyun.x, z: window.__oyun.z, fps: window.__oyun.fps }));
    console.log(`✓ ${s.id.padEnd(7)} ${s.ad} (${sure(t1)}; kare başına ${kareMs} ms; kip=${d.kip} x=${d.x} z=${d.z})`);
  }
} finally {
  await tarayici?.close();
  sunucu.kill();
}
