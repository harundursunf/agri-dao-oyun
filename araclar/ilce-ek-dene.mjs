// Öbür ilçelerde ek işler (oyunu gerçekten oynar). node araclar/ilce-ek-dene.mjs <ilçe> <iş>   GitHub'da: ilce-uzak.mjs kos "node araclar/ilce-ek-dene.mjs taslicay yolcu"
//   yerler: iş tahtaları, köy işleri.  yolcu: köy minibüsü seferi.  kis: kış erzağı.  cekme: oto kurtarma çağrısı.  cay: çay servisi + kurye teklifleri.  ekmek | gtaksi: telefondaki görevler.
import path from 'node:path'; import fs from 'node:fs'; import { spawn } from 'node:child_process';
const [ilce, is] = process.argv.slice(2), KOK = path.join(import.meta.dirname, '..'), PORT = 8290, CIK = path.join(KOK, 'ciktilar/ilce-oyun', ilce); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms)), { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
const su = spawn(process.execPath, [path.join(KOK, 'araclar/ilce-sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'ignore', 'inherit'] });
let kotu = 0, t; const ol = (ad, ok, ek = '') => { console.log(ok ? 'TAMAM' : 'HATA ', ad, ek); if (!ok) kotu++; };
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  t = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: [...(process.env.UZAK ? ['--enable-unsafe-swiftshader'] : []), '--ignore-gpu-blocklist'] }); const s = await (await t.newContext({ viewport: { width: 640, height: 360 } })).newPage();
  s.on('pageerror', (e) => ol('sayfa hatası', false, (e.stack ?? e.message).split('\n').slice(0, 3).join(' | ').slice(0, 300))); s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404|Failed to load/.test(m.text())) ol('konsol', false, m.text().slice(0, 200)); else if (m.type() === 'warning' && /kurulam|bulunam|durak/.test(m.text())) console.log('uyarı', m.text().slice(0, 200)); });
  await s.addInitScript(() => { window.__b = []; addEventListener('DOMContentLoaded', () => new MutationObserver(() => { const q = document.getElementById('bildirim')?.textContent?.trim(); if (q && window.__b.at(-1) !== q) window.__b.push(q); }).observe(document.body, { subtree: true, childList: true, characterData: true })); });
  const mev = is === 'kis' || is === 'cekme' ? 'kis' : 'yaz';
  await s.goto(`http://localhost:${PORT}/?ilce=${ilce}&saat=${is === 'ekmek' ? 6.2 : 12}&mevsim=${mev}&kalite=dusuk&hayatsiz`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '') && window.__meslek, null, { timeout: 800000, polling: 300 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await s.evaluate(() => window.__oyun.koyYukle?.()); await s.waitForFunction(() => window.__koyler?.liste?.length > 0 && window.__kurtarma, null, { timeout: 500000, polling: 300 });
  const bit = async (f, sn, a) => { try { await s.waitForFunction(f, a, { timeout: sn * 1000, polling: 250 }); return true; } catch { return false; } }, para = () => s.evaluate(() => window.__meslek.ekonomi.para()), son = () => s.evaluate(() => window.__b.slice(-4).join(' | '));
  await s.evaluate(() => { const E = window.__meslek.ekonomi; E.kazan(150000, 'deneme'); E.satinAl('kesif'); E.satinAl('vinc'); E.satinAl('minibus'); });
  await bekle(6000);
  const yolUz = (x, z) => s.evaluate(([x, z]) => { const Z = window.__zemin; if (Z.yolUstunde(x, z)) return 0; for (let r = 1; r < 60; r++) for (let i = 0; i < 24; i++) if (Z.yolUstunde(x + Math.cos(i * 0.2618) * r, z + Math.sin(i * 0.2618) * r)) return r; return 99; }, [x, z]);
  const N = await s.evaluate(() => window.__isNoktalari.noktalar().map((n) => ({ id: n.id, tur: n.tur, ad: n.ad, x: +n.x.toFixed(1), z: +n.z.toFixed(1), isler: n.isler }))), bul = (id) => N.find((n) => n.id === id);
  const arazi = async (x, z, yon = 0) => { if ((await s.evaluate(() => window.__oyun.kip)) !== 'arazi') { const ad = await s.evaluate(() => window.__koyler.liste[0].ad); await s.evaluate((ad) => window.__oyun.koyGit(ad, 'arazi'), ad); } await s.evaluate(([x, z, yon]) => window.__arazi.konumla(x, z, yon), [x, z, yon]); await bekle(3000); return s.evaluate(() => window.__oyun.kip); };
  const yolNokta = (x, z) => s.evaluate(([x, z]) => { for (let r = 2; r < 40; r++) for (let i = 0; i < 24; i++) { const px = x + Math.cos(i * 0.2618) * r, pz = z + Math.sin(i * 0.2618) * r; if (window.__zemin.yolUstunde(px, pz)) return { x: px, z: pz, yon: i * 0.2618 + 1.57, r }; } return null; }, [x, z]);
  if (is === 'yerler') {
    for (const n of N.filter((n) => n.tur !== 'koy')) console.log(n.id, n.ad, `(${n.x}, ${n.z})`, 'yola', await yolUz(n.x, n.z), 'm', n.isler.join(','));
    ol('altı iş tahtası (minibüs garajı dahil)', !!bul('kasaba:minibus'), N.filter((n) => n.tur !== 'koy').length + ' tahta');
    const say = (i) => N.filter((n) => n.tur === 'koy' && n.isler.includes(i)).length; console.log('köy tahtası', N.filter((n) => n.tur === 'koy').length, 'yolcu', say('yolcu'), 'tasima', say('tasima'), 'kis', say('kis'), 'av', say('av'));
    const y = await s.evaluate(() => { const n = window.__isNoktalari.noktalar().find((q) => q.tur === 'koy'), sat = window.__isNoktalari.satirlar(n).find((q) => q.is === 'yolcu'); return { koy: n.ad, sofor: !!window.__sofor, acik: sat.acik, baslat: window.__isNoktalari.baslat(n, 'yolcu') }; }); await bekle(1500);
    ol('yolcu seferi yapılabilir', !(y.acik && !y.sofor), JSON.stringify(y) + ' · ' + (await son())); await s.waitForTimeout(8000);
    const G = await s.evaluate(() => { const o = []; window.__sahne.traverse((q) => { if (/galeri|taksi_duragi|benzin|akaryakit|kis_deposu/.test(q.name) && o.length < 14) { const e = q.matrixWorld.elements; o.push([q.name, +e[12].toFixed(1), +e[14].toFixed(1), q.visible]); } }); return o; }); console.log('nesneler', JSON.stringify(G));
    const k = await s.evaluate(() => { const L = window.__harita ? Object.keys(window.__harita) : []; return L.join(','); }); console.log('harita kancası', k);
  }
  if (is === 'kis') {
    const d = bul('kasaba:kis'), kk = N.filter((n) => n.tur === 'koy' && n.isler.includes('kis')); console.log('depo', JSON.stringify(d), 'yola', await yolUz(d.x, d.z), '· dağ köyü', kk.length, kk.slice(0, 5).map((n) => n.ad).join(', '));
    ol('depo tahtası kasabada', Math.hypot(d.x, d.z) < 1500); ol('Başla', await s.evaluate(() => window.__isNoktalari.baslat(window.__isNoktalari.bul('kasaba:kis'), 'kis')), await son());
    const y = await yolNokta(d.x, d.z); console.log('kip', await arazi(y.x, y.z, y.yon), 'yol noktası', y.r, 'm');
    const v = await bit(() => window.__erzak.durum().teklif?.length === 3, 200), T = await s.evaluate(() => window.__erzak.durum().teklif); ol('üç sipariş', v, (T ?? []).map((q) => `${q.koy} ${q.tur} ${q.km} km ${q.ucret} ₺`).join(' | '));
    if (v) { await s.evaluate(() => window.__erzak.teklifSec(0)); await bekle(1500); ol('depo yanında (15 m)', (await s.evaluate(() => window.__erzak.durum().is?.yakin)) === true); const p0 = await para();
      for (let i = 0; i < 4 && !(await s.evaluate(() => (window.__erzak.durum().is?.islem ?? -1) >= 0)); i++) { await s.keyboard.press('KeyF', { delay: 1500 }); await bekle(2500); }
      ol('yüklendi', await bit(() => window.__erzak.durum().is?.asama === 'teslim', 300), await s.evaluate(() => JSON.stringify({ kg: window.__erzak.durum().is?.yuk, tur: window.__erzak.durum().is?.tur })));
      const h = bul(T[0].id) ?? kk.find((n) => n.ad === T[0].koy); await s.evaluate((ad) => window.__oyun.koyGit(ad, 'arazi'), T[0].koy); await bekle(12000);
      const h2 = await s.evaluate((id) => { const n = window.__isNoktalari.bul(id); return { x: n.x, z: n.z, yon: n.yon, tahta: !!n.nesne }; }, h.id); await s.evaluate(([x, z]) => window.__arazi.konumla(x, z, 0), [h2.x + Math.sin(h2.yon) * 6, h2.z + Math.cos(h2.yon) * 6]); await bekle(5000);
      ol('köy tahtası yanında', (await s.evaluate(() => window.__erzak.durum().is?.yakin)) === true, JSON.stringify({ koy: T[0].koy, ...h2 }));
      for (let i = 0; i < 4 && !(await s.evaluate(() => (window.__erzak.durum().is?.islem ?? 0) >= 0)); i++) { await s.keyboard.press('KeyF', { delay: 1500 }); await bekle(2500); }
      ol('teslim edildi, ücret ödendi', await bit((p) => !window.__erzak.durum().is && window.__meslek.ekonomi.para() > p, 300, p0), `+${(await para()) - p0} ₺ · ${await son()}`); await s.screenshot({ path: path.join(CIK, 'ek-kis.jpg'), type: 'jpeg', quality: 80 }); }
  }
  if (is === 'cekme') {
    const n = bul('kasaba:kurtarma'); console.log('nokta', JSON.stringify(n), 'yola', await yolUz(n.x, n.z)); ol('Başla', await s.evaluate(() => window.__isNoktalari.baslat(window.__isNoktalari.bul('kasaba:kurtarma'), 'cekme')), await son());
    const y = await yolNokta(n.x, n.z); console.log('kip', await arazi(y.x, y.z, y.yon), 'yol noktası', y.r, 'm');
    for (let k = 0; k < 3; k++) { const v = await bit(() => window.__kurtarma.durum().teklif?.length >= 1, 200), T = await s.evaluate(() => window.__kurtarma.durum().teklif); ol('çağrılar', v && T.length === 3, JSON.stringify(T).slice(0, 420)); if (k < 2) { await s.evaluate(() => document.querySelector('#kurtarmaKart [data-is="yenile"]')?.click()); await bekle(4000); } }
    await s.evaluate(() => window.__kurtarma.teklifSec(0)); await bekle(2500); const a = await s.evaluate(() => { const q = window.__kurtarma.durum().is?.araba; return q ? { x: Math.round(q.x), z: Math.round(q.z), y: +(q.y - window.__zemin.yuzeyY(q.x, q.z)).toFixed(2), kot: Math.round(q.y) } : null; });
    ol('saplanan araba ilçenin içinde, zeminde', !!a && Math.abs(a.x) < 35500 && Math.abs(a.z) < 33500 && Math.abs(a.y) < 1.5, JSON.stringify(a) + (a ? ` · nokta uzaklığı ${(Math.hypot(a.x - n.x, a.z - n.z) / 1000).toFixed(1)} km` : ''));
    if (a) { // yanına git, zemin inceldikçe araba havada kalmasın: iki dakika boyunca yerden yüksekliği
      await arazi(a.x + 14, a.z + 14); const Y = [];
      for (let k = 0; k < 7; k++) { Y.push(await s.evaluate(() => { const q = window.__kurtarma.durum().is.araba, Z = window.__zemin; return +(q.y - Math.max(Z.yuzeyY(q.x, q.z), Z.gorunurY?.(q.x, q.z) ?? -1e9)).toFixed(2); })); await bekle(20000); }
      await s.screenshot({ path: path.join(CIK, 'ek-cekme.jpg'), type: 'jpeg', quality: 82 }); ol('araba yerde duruyor', Math.abs(Y.at(-1)) < 0.75, 'yerden (m): ' + Y.join(' ')); }
  }
  if (is === 'cay' || is === 'kurye') {
    if (is === 'cay') {
      const p0 = await para(); ol('Başla', await s.evaluate(() => window.__isNoktalari.baslat(window.__isNoktalari.bul('kasaba:cay'), 'cay')), JSON.stringify(bul('kasaba:cay'))); await bekle(4000);
      for (let i = 0; i < 3; i++) { const g = await s.evaluate(() => window.__oyun.gorev); if (!g) break; const h = g.hedef; console.log('hedef', i + 1, h.ad, Math.round(h.x), Math.round(h.z), 'yola', await yolUz(h.x, h.z), 'm · engel', await s.evaluate(([x, z]) => !!window.__zemin.engelMi?.(x, z), [h.x, h.z])); await s.evaluate(([x, z]) => window.__oyun.testGit(x + 1, z + 1, 'yaya', 0), [h.x, h.z]); await bit((i) => !window.__oyun.gorev || window.__oyun.gorev.idx > i, 90, i); }
      ol('üç çay teslim, ücret', !(await s.evaluate(() => window.__oyun.gorev)) && (await para()) > p0, `+${(await para()) - p0} ₺ · ${await son()}`);
    }
  }
  if (is === 'cay') { await s.keyboard.press('KeyT', { delay: 1200 }); await bekle(6000); const m = await s.evaluate(() => [...document.querySelectorAll('.telUstBar')].map((q) => q.parentElement.innerText.replace(/\s+/g, ' ').slice(0, 500)).join(' || ')); ol('kurye teklifleri', !!m && !/bulunamadı|undefined/.test(m), m); }
  if (is === 'ekmek' || is === 'gtaksi') {
    const p0 = await para(); await s.keyboard.press('KeyT', { delay: 1200 }); await bekle(4000); await s.locator('#telSekmeler button[data-sekme="gorev"]').dispatchEvent('click'); await bekle(1500);
    await s.locator('[data-gor="' + (is === 'ekmek' ? 'ekmek' : 'taksi') + '"]').first().dispatchEvent('click'); await bekle(3000); ol('görev başladı', !!(await s.evaluate(() => window.__oyun.gorev)), await son()); await s.keyboard.press('KeyT', { delay: 800 });
    for (let i = 0; i < 6; i++) { const g = await s.evaluate(() => window.__oyun.gorev); if (!g) break; const h = g.hedef; console.log('hedef', g.asama, h.ad, Math.round(h.x), Math.round(h.z), 'yola', await yolUz(h.x, h.z), 'm'); const p = (await yolUz(h.x, h.z)) ? await yolNokta(h.x, h.z) : { x: h.x, z: h.z, yon: 0 }; await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'arac', 0), [p.x, p.z]); const g2 = g.asama + g.idx; const v = await bit((q) => { const n = window.__oyun.gorev; return !n || n.asama + n.idx !== q; }, 90, g2); if (!v) { ol('yolda durunca hedefe varıldı sayılıyor', false, h.ad + ' yola ' + p.r + ' m'); await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'arac', 0), [h.x, h.z]); await bit((q) => { const n = window.__oyun.gorev; return !n || n.asama + n.idx !== q; }, 60, g2); } }
    ol('görev bitti, ücret', !(await s.evaluate(() => window.__oyun.gorev)) && (await para()) > p0, '+' + ((await para()) - p0) + ' ₺ · ' + (await son()));
  }
  if (is === 'yolcu') {
    const d = bul('kasaba:minibus'), D = () => s.evaluate(() => window.__sofor.durum()); ol('minibüs garajı tahtası', !!d, JSON.stringify(d)); ol('şoförlük kuruldu', await s.evaluate(() => !!window.__sofor), await s.evaluate(() => JSON.stringify([window.__sofor?.anaDurak.park, window.__sofor?.anaDurak.bek])));
    if (d) { console.log('tahta yola', await yolUz(d.x, d.z), 'm'); await s.evaluate(() => window.__sofor.minibuseBin()); ol('sefer teklifleri', await bit(() => !!window.__sofor.durum().teklifler, 200), JSON.stringify((await D()).teklifler).slice(0, 300)); await s.screenshot({ path: path.join(CIK, 'ek-minibus.jpg'), type: 'jpeg', quality: 82 }); const p0 = await para(); await s.evaluate(() => window.__sofor.teklifSec(0));
      if (!(await bit(() => window.__sofor.durum().asama === 'yolda', 240))) { console.log('yürüyerek biniş süreye sığmadı', JSON.stringify(await D()).slice(0, 200)); await s.evaluate(() => window.__sofor.binisAtla()); } await bit(() => window.__sofor.durum().asama === 'yolda', 60);
      for (let i = 0; i < 12; i++) { const q = await D(); if (!q.asama) break; await s.evaluate(() => window.__sofor.hedefeIsinla()); const v = await bit(([k, h]) => { const n = window.__sofor.durum(); return !n.asama || n.kalan < k || n.hedef !== h; }, 400, [q.kalan, q.hedef]); console.log('  ', q.hedef, v ? 'tamam' : 'BEKLİYOR'); if (!v) break; await bit(() => !window.__sofor.durum().yuruyen, 500); }
      const q = await D(); ol('sefer bitti, ücret', !q.asama && (await para()) > p0, '+' + ((await para()) - p0) + ' ₺ ' + JSON.stringify(q.ozet)); }
  }
  console.log('bildirimler:', await s.evaluate(() => window.__b.slice(-8).join(' | ')));
} catch (e) { ol('deneme', false, e.message.slice(0, 300)); } finally { await t?.close().catch(() => {}); su.kill(); }
console.log(kotu ? `${kotu} sorun` : 'hepsi tamam'); process.exit(kotu ? 1 : 0);
