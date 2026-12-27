// Ayrıntılı köy denemesi: köyde belirli kameralardan oyun görüntüleri (bu bilgisayardaki Edge).
// Kullanım: node araclar/koy-dene.mjs <etiket> <x> <z> <çekim> [<çekim> ...] [--saat 11] [--once]
//   çekim: ad:x,y,z>hx,hy,hz   (y ve hy zemine göre metre)   ya da   ad:kus:x,z,yükseklik  (tam tepeden, kuzey yukarı)
//   ad@x,z:... : önce oyuncu o yere gider (tek açılışta birkaç köy; komşu köylerin kurulması da beklenir)
//   Gölge oyuncunun çevresinde çizilir: gölgeli kare için <x> <z> çekim yerine yakın verilir.
//   --once: ?ayrinti=0 ile (ayrıntı dosyası kapalı, eski Microsoft tabanları)
//   --sor <dosya.js>: her çekimden sonra sayfada çalışacak gövde (return ile sonuç yazılır)
//   --koysuz: başlangıç noktası köyden uzakta, köyün kurulması beklenmez (yaklaşma ölçümü)
//   --ek "gercek=0": adrese eklenecek parametreler (mevsim=kis, hava=yagmur gibi olanlar öntanımlıyı ezer)   --mobil: telefon görünümü (844×390, ?mobil)
// Sabit süre beklemez: köyün çizim ve üçgen sayısı durulunca çeker (en çok 12 sn / çekim başına 4 sn).
// Çıktı: ciktilar/koy-dene/<etiket>-<ad>.png
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8263);
const arg = process.argv.slice(2), deger = (b) => (arg.includes(b) ? arg[arg.indexOf(b) + 1] : null);
const duz = arg.filter((a, i) => !a.startsWith('--') && !(i > 0 && arg[i - 1].startsWith('--') && !['--once', '--mobil', '--koysuz'].includes(arg[i - 1])));
const [ETIKET, XS, ZS, ...CEKIM] = duz;
const SAAT = deger('--saat') ?? '11', ONCE = arg.includes('--once'), EK = deger('--ek'), MOBIL = arg.includes('--mobil'), SOR = deger('--sor') && fs.readFileSync(deger('--sor'), 'utf8');
const T0 = Date.now(), sure = (ad) => console.log(`  ${((Date.now() - T0) / 1000).toFixed(1)} sn · ${ad}`);
const CIK = path.join(KOK, 'ciktilar/koy-dene'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  // kalıcı profil: derlenmiş gölgelendiriciler diskte kalır, sonraki çekim çabuk açılır. Oyun kaydı her açılışta silinir (sonuç aynı).
  const tarayici = await chromium.launchPersistentContext(path.join(os.tmpdir(), 'agri-koy-dene-profil'), { channel: 'msedge', args: ['--ignore-gpu-blocklist'], viewport: MOBIL ? { width: 844, height: 390 } : { width: 1280, height: 720 } });
  await tarayici.addInitScript(() => {
    try { localStorage.clear(); } catch {}
    // yükleme sürerken kareler seyrek çizilir (işlemci yüklemeye kalsın); çekimden önce __yavas = false ile normale döner
    const raf = window.requestAnimationFrame.bind(window); window.__yavas = false;
    window.requestAnimationFrame = (f) => (window.__yavas ? setTimeout(() => raf(f), 350) : raf(f));
  });
  const s = tarayici.pages()[0] ?? await tarayici.newPage();
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon|404/.test(t)) { hata++; console.log('console', t.slice(0, 240)); } if (m.type() === 'warning' && /köy/.test(t)) console.log('uyarı', t.slice(0, 240)); });
  const adres = new URLSearchParams(`saat=${SAAT}&hava=acik&mevsim=yaz&hayatsiz${ONCE ? '&ayrinti=0' : ''}${MOBIL ? '&mobil' : ''}`);
  for (const [a, b] of new URLSearchParams(EK ?? '')) adres.set(a, b);
  await s.goto(`http://localhost:${PORT}/?${adres}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 }); sure('sayfa açıldı'); await s.evaluate(() => { window.__yavas = true; });
  // açılış menüsü: düğmeye sayfanın içinden basılır (fareyle tıklama, ana iş parçacığı doluyken 20-30 sn bekletiyordu); kapandığı doğrulanır
  await s.waitForFunction(() => { window.__oyun?.koyYukle?.(); if (window.__oyun?.menu === 'kapali') return true; document.getElementById('menuBasla')?.click(); return false; }, null, { timeout: 60000, polling: 250 });
  sure('menü geçildi');
  await bekle(800);
  await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'yaya', 0), [+XS, +ZS]);
  sure('köye gidildi'); await s.evaluate(() => window.__oyun.koyYukle?.()); sure('köy yüklendi'); await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'yaya', 0), [+XS, +ZS]);
  if (!arg.includes('--koysuz')) await s.waitForFunction(() => window.__oyun?.koySayac?.()?.koy > 0, null, { timeout: 120000 }).catch(() => console.log('köy kurulmadı mı?'));
  // durulma: üçgen ve geometri sayısı art arda bakışlarda (sayaç yarım saniyede bir yenilenir) aynı kalsın
  const durul = (enCok, kez = 3) => s.evaluate(async ([enCok, kez]) => {
    const kare = () => new Promise((c) => requestAnimationFrame(c)), b = performance.now(); let eski = '', n = 0;
    while (performance.now() - b < enCok && n < kez) {
      const t = performance.now(); while (performance.now() - t < 550) await kare();
      const y = document.getElementById('olcum')?.textContent?.replace(/.*?FPS/, '') ?? ''; n = y === eski ? n + 1 : 0; eski = y;
    }
    return eski;
  }, [enCok, kez]);
  sure('köy kuruldu'); await s.evaluate(() => { window.__yavas = false; });
  await s.waitForFunction(() => getComputedStyle(document.getElementById('durum')).display === 'none', null, { timeout: 120000, polling: 250 }).catch(() => { hata++; console.log('yükleme perdesi kapanmadı'); }); sure('perde kapandı'); // telefonda gölgelendirici hazırlığı
  await bekle(1200); console.log('  ' + (await durul(arg.includes('--koysuz') ? 1200 : 12000))); sure('duruldu');
  const zh = (x, z) => s.evaluate(([x, z]) => window.__zemin.y(x, z), [x, z]);
  for (const c of CEKIM) {
    const [bas, ...geri] = c.split(':'), [ad, git] = bas.split('@');
    if (git) {
      const [x, z] = git.split(',').map(Number), t = Date.now(); await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'yaya', 0), [x, z]);
      const koy = await s.evaluate(async () => { const b = performance.now(); let n = 0, enUzun = 0, t = b; while (performance.now() - b < 15000 && n < 40) { await new Promise((c) => requestAnimationFrame(c)); const u = performance.now(); enUzun = Math.max(enUzun, u - t); t = u; n = window.__oyun.koySayac().kuruluyor ? 0 : n + 1; } return `en uzun kare ${Math.round(enUzun)} ms · ` + JSON.stringify(window.__oyun.koySayac()); });
      sure(`${git} yerine gidildi (${((Date.now() - t) / 1000).toFixed(1)} sn) · ${koy}`);
    }
    let K, H;
    if (geri[0] === 'kus') { const [x, z, h] = geri[1].split(',').map(Number); const y = (await zh(x, z)) + h; K = [x, y, z + 0.01]; H = [x, y - 100, z]; }
    else {
      const [k, h] = geri.join(':').split('>'), [x, y, z] = k.split(',').map(Number), [hx, hy, hz] = h.split(',').map(Number);
      K = [x, (await zh(x, z)) + y, z]; H = [hx, (await zh(hx, hz)) + hy, hz];
    }
    await s.evaluate(([x, y, z, hx, hy, hz]) => {
      window.__cekimYeri = [x, z];
      const dx = hx - x, dy = hy - y, dz = hz - z, L = Math.hypot(dx, dy, dz) || 1;
      window.__oyun.fotoKamera(x, y, z, Math.atan2(dx, dz), Math.asin(Math.max(-0.9999, Math.min(0.9999, dy / L))));
    }, [...K, ...H]);
    // gün saati fotoğraf modunun sürgüsünden verilir (adresteki saat= yalnız açılış seçimini durdurur)
    if (deger('--saat')) await s.evaluate((v) => { const e = document.getElementById('fotoSaat'); if (e) { e.value = v; e.dispatchEvent(new Event('input')); } }, SAAT);
    await bekle(500); const olcum = await durul(4000, 2);
    await s.screenshot({ path: path.join(CIK, `${ETIKET}-${ad}.png`) });
    sure(`→ ${ETIKET}-${ad}.png · ${olcum}`);
    if (SOR) console.log(await s.evaluate((g) => new (Object.getPrototypeOf(async () => {}).constructor)(g)(), SOR));
  }
  await tarayici.close();
} catch (e) { hata++; console.log('HATA', e.message); }
finally { sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
