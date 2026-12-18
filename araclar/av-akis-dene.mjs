// Av akışı denemesi (Edge): Oyna ile normal başlangıçta av modülleri yüklenmez; haritadan "Ava çık"; arabaya bin, sür, in;
// arabanın arkasında "Tüfeği al"; haritadan kasabaya dönünce av kipi kapanır. Kullanım: node araclar/av-akis-dene.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8268);
const CIK = path.join(KOK, 'ciktilar', 'av'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;
const yaz = (...a) => console.log(...a);
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await (await tarayici.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  s.on('pageerror', (e) => { hata++; yaz('pageerror', e.message); });
  s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon|404/.test(t)) { hata++; yaz('console', t.slice(0, 300)); } });
  const yuklenen = [];
  s.on('request', (r) => { if (/av-(?!torba|bayii)|kipler\/av/.test(r.url())) yuklenen.push(r.url().split('/').pop()); });
  await s.goto(`http://localhost:${PORT}/?hayatsiz&saat=10&mevsim=sonbahar&hava=acik`);
  await s.waitForFunction(() => !!document.getElementById('menuBasla'), null, { timeout: 180000 });
  await s.click('#menuBasla'); // deneme tarayıcısında (webdriver) doğrudan başlar
  await bekle(2500);
  yaz('1) Oyna sonrası av modülleri yüklendi mi:', yuklenen.length ? yuklenen.join(',') : 'hayır', '· __av:', await s.evaluate(() => typeof window.__av));
  // 2) harita → Ava çık
  await s.keyboard.press('KeyH'); await bekle(800);
  const liste = await s.evaluate(() => window.__harita.ara('av'));
  yaz('2) harita araması "av":', liste.slice(0, 4).join(' | '));
  await s.click('#haritaListe .durakBtn >> nth=0'); await bekle(300);
  const kart = await s.evaluate(() => [...document.querySelectorAll('#haritaSecim .hrEylem button')].map((b) => b.textContent));
  yaz('   kart düğmeleri:', kart.join(' | '));
  await s.click('#haritaSecim .hrEylem button:has-text("Ava çık")');
  await s.waitForFunction(() => document.documentElement.classList.contains('av-kip') && getComputedStyle(document.getElementById('durum')).display === 'none', null, { timeout: 120000 });
  await bekle(1500);
  yaz('   kip:', await s.evaluate(() => window.__oyun.kip), '· yüklenen:', [...new Set(yuklenen)].join(','));
  await s.screenshot({ path: path.join(CIK, 'akis-1-av.png') });
  // 3) arabaya bin
  await s.evaluate(() => { const a = window.__oyun; const k = window.__av.park; window.__avKip.konumla(k.x + Math.sin(k.yon) * 0.5 + Math.cos(k.yon) * 2.2, k.z + Math.cos(k.yon) * 0.5 - Math.sin(k.yon) * 2.2, 0, 0); });
  await bekle(400);
  yaz('3) arabanın yanında:', await s.evaluate(() => window.__oyun.etkilesim));
  await s.keyboard.press('KeyF'); await bekle(800);
  yaz('   kip:', await s.evaluate(() => window.__oyun.kip), '· av-kip sınıfı:', await s.evaluate(() => document.documentElement.classList.contains('av-kip')));
  // 4) sür: orman yolundan köye doğru 4 sn
  const a0 = await s.evaluate(() => window.__avKip.araba());
  await s.keyboard.down('KeyW'); await bekle(4000); await s.keyboard.up('KeyW'); await bekle(1500);
  await s.screenshot({ path: path.join(CIK, 'akis-2-surus.png') });
  const a1 = await s.evaluate(() => window.__avKip.araba());
  yaz('4) sürüş:', `${Math.hypot(a1.x - a0.x, a1.z - a0.z).toFixed(1)} m gitti, kip ${await s.evaluate(() => window.__oyun.kip)}`);
  // 5) in, arabanın arkasında tüfeği al
  await s.keyboard.press('KeyF'); await bekle(800);
  yaz('5) indi, kip:', await s.evaluate(() => window.__oyun.kip));
  const sur = await s.evaluate(() => window.__avKip.araba());
  await s.evaluate(([x, z, yon]) => window.__oyun.testGit(x - Math.sin(yon) * 2.6, z - Math.cos(yon) * 2.6, 'yaya', yon), [sur.x, sur.z, sur.yon]);
  await bekle(800);
  yaz('   arkada etkileşim:', await s.evaluate(() => window.__oyun.etkilesim));
  await s.keyboard.press('KeyF'); await bekle(800);
  yaz('   kip:', await s.evaluate(() => window.__oyun.kip));
  // ağaca çarpma: arabayı bir ağaca doğru konumla ve sür (içinden geçmemeli)
  // 6) haritadan kasabaya
  await s.keyboard.press('KeyH'); await bekle(600);
  await s.evaluate(() => window.__harita.ara('Çarşı'));
  await s.click('#haritaListe .durakBtn >> nth=0'); await bekle(300);
  await s.click('#haritaSecim .hrEylem button:has-text("Işınlan")'); await bekle(3000);
  yaz('6) kasabaya dönüş, kip:', await s.evaluate(() => window.__oyun.kip), '· av-kip sınıfı:', await s.evaluate(() => document.documentElement.classList.contains('av-kip')), '· av sahası görünür:', await s.evaluate(() => window.__sahne.getObjectByName('av_sahasi')?.visible));
  await s.screenshot({ path: path.join(CIK, 'akis-3-kasaba.png') });
  await tarayici.close();
} catch (e) { hata++; yaz('HATA', e.message); }
finally { sunucu.kill(); }
yaz(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
