// Av kipi baştan sona: menüde tüfek kilidi, "Ava çık", geyik ve tavşan atışı, torba, pusu kulesi, arabaya binme, Av Bayii'nde satış.
// Her adım denetlenir (✓ / ✗), sonunda hata sayısı yazılır. Kullanım: node araclar/av-dene.mjs [etiket] [mevsim=kis|yaz|sonbahar|ilkbahar] [saat=7|13|16|19|22]
//   → ciktilar/av/<etiket>-*.png · MOBIL=1: ?mobil (telefon profili) · KISA=1: orman görüntüleri çekilmez (yavaş makine)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8261), ETIKET = process.argv[2] ?? 'ilk', MEVSIM = process.argv[3] ?? 'kis', SAAT = process.argv[4] ?? '7';
const CIK = path.join(KOK, 'ciktilar', 'av'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(process.env.PLAYWRIGHT ?? new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;
const adim = (ok, ad, ek = '') => { if (!ok) hata++; console.log(ok ? '  ✓' : '  ✗', ad, ek); return !!ok; };

try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: ['--ignore-gpu-blocklist'] });
  const baglam = await tarayici.newContext({ viewport: { width: 1280, height: 720 } });
  const s = await baglam.newPage();
  await s.addInitScript(() => { window.__bildirimler = []; new MutationObserver(() => { const t = document.getElementById('bildirim')?.textContent?.trim(); if (t && window.__bildirimler.at(-1) !== t) window.__bildirimler.push(t); }).observe(document, { subtree: true, childList: true, characterData: true }); });
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon|404/.test(t)) { hata++; console.log('console', t.slice(0, 300)); } if (/av sahası|av-/.test(t)) console.log('  [konsol]', t.slice(0, 200)); });
  const oldu = (f, arg = null, sn = 30) => s.waitForFunction(f, arg, { timeout: sn * 1000, polling: 100 }).then(() => true, () => false);
  const bildirim = async (re, sn = 12) => { await oldu((k) => window.__bildirimler.some((b) => new RegExp(k, 'i').test(b)), re.source, sn); return (await s.evaluate(() => window.__bildirimler)).filter((b) => re.test(b)).at(-1) ?? ''; }; // bildirimler sıraya girer: beklenir
  // Gerçek fare tıklaması: düğmenin ortası başka bir şeyle örtülüyse hata. s.click'in "kıpırdamıyor mu" beklemesi yavaş makinede bitmiyor
  const bas = async (sec) => { await s.waitForSelector(sec, { state: 'visible', timeout: 60000 }); const y = await s.evaluate((q) => { const e = document.querySelector(q); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, u = document.elementFromPoint(x, y); return { x, y, ustte: !!u && (u === e || e.contains(u)), ne: u ? u.id || u.className || u.tagName : 'hiçbir şey' }; }, sec); if (!y.ustte) throw new Error(`${sec} üstünü ${y.ne} örtüyor`); await s.mouse.click(y.x, y.y); };
  const etk = () => s.evaluate(() => window.__oyun.etkilesim);
  const foto = async (ad, ms = 900) => { await bekle(ms); await s.screenshot({ timeout: 120000, path: path.join(CIK, `${ETIKET}-${ad}.png`) }); };
  const rapor = async () => s.evaluate(() => window.__cizimRaporu?.().split(' · ').filter((x) => /^av_|koy|arazi/.test(x)).join(' · '));

  console.log('--- 1. menü: tüfek kilidi ---');
  await s.goto(`http://localhost:${PORT}/?hayatsiz${process.env.MOBIL ? '&mobil' : ''}`, { timeout: 180000 });
  await s.waitForSelector('#menuBasla', { state: 'visible', timeout: 180000 });
  await s.waitForFunction(() => !!window.__ctx?.ekonomi, null, { timeout: 120000 });
  await bas('#menuBasla'); await oldu(() => !document.documentElement.classList.contains('menu-acik'), null, 120); // "Ava çık" oyunun içinde, Garaj'ın yanında
  const avAc = async () => { if (await s.locator('#ayarBtn').count()) await bas('#ayarBtn'); await bas('#avBtn'); };
  await avAc();
  const k0 = await s.evaluate(() => ({ yazi: document.getElementById('avBasla')?.textContent ?? '', kapali: !!document.getElementById('avBasla')?.disabled }));
  adim(k0.kapali && /8\.000 ₺/.test(k0.yazi), 'tüfek yokken "Ava çık" kapalı, fiyat yazıyor', k0.yazi);
  const al = await s.evaluate(() => { const E = window.__ctx.ekonomi; E.kazan(Math.max(0, 9000 - E.para()), 'deneme'); const once = E.para(), ok = E.satinAl('tufek'); return { ok, fark: once - E.para() }; });
  adim(al.ok && al.fark === 8000, 'tüfek 8.000 ₺ karşılığı alındı', JSON.stringify(al));
  await s.keyboard.press('Escape'); await avAc();
  await s.evaluate(([m, h]) => { for (const [g, k] of [['mevsim', m], ['saat', h]]) document.querySelector(`#menuAltPanel .basSecim[data-grup="${g}"] button[data-k="${k}"]`)?.click(); }, [MEVSIM, SAAT]);
  const sec = await s.evaluate(() => ({ etkin: [...document.querySelectorAll('#menuAltPanel .basSecim button.etkin')].map((b) => b.dataset.k), kapali: document.getElementById('avBasla')?.disabled }));
  adim(sec.etkin.join() === `${MEVSIM},${SAAT}` && sec.kapali === false, 'mevsim ve saat seçildi, "Ava çık" açıldı', sec.etkin.join(', '));

  console.log('--- 2. ava çıkış ---');
  const t0 = Date.now();
  await bas('#avBasla');
  const cikti = await oldu(() => document.documentElement.classList.contains('av-kip') && getComputedStyle(document.getElementById('durum')).display === 'none', null, 240);
  if (!adim(cikti, 'av kipi açıldı', `${((Date.now() - t0) / 1000).toFixed(1)} sn`)) throw new Error('av kipi açılmadı: ' + JSON.stringify(await s.evaluate(() => ({ kip: window.__oyun?.kip, durum: document.getElementById('durum')?.textContent?.slice(0, 120), bildirim: window.__bildirimler.slice(-3) }))));
  await bekle(2500);
  const d0 = await s.evaluate(() => { const d = window.__avKip.durum(), a = window.__avKip.araba(); return { x: d.x, z: d.z, sarjor: d.sarjor, yedek: d.yedek, torba: d.torbaListe.length, araba: +Math.hypot(d.x - a.x, d.z - a.z).toFixed(1), icerde: window.__av.icerdeMi(d.x, d.z), mevsim: window.__av.mevsim, saat: window.__av.hayvanlar.saat, menu: document.documentElement.classList.contains('menu-acik'), agac: window.__av.agacSayisi, cali: window.__av.caliSayisi }; });
  adim(d0.icerde && d0.araba < 60 && !d0.menu, 'avcı sahada, arabası yakında', JSON.stringify(d0));
  adim(d0.mevsim === MEVSIM && Math.abs(d0.saat - SAAT) < 1, 'seçilen mevsim ve saat uygulandı', `${d0.mevsim} · ${(+d0.saat).toFixed(2)}`);
  adim(d0.sarjor === 5 && d0.yedek > 0, 'tüfek dolu', `${d0.sarjor}/${d0.yedek}`);
  await foto('baslangic');
  console.log('  çizim:', await rapor());
  console.log('  sahne:', await s.evaluate(() => `${window.__oyun?.kareMs?.toFixed?.(1) ?? '?'} ms/kare`));

  console.log('--- 3. hayvanlar ---');
  const hay = await s.evaluate(() => window.__av.hayvanlar.liste.filter((h) => !h.olu).map((h) => ({ tur: h.tur, x: h.x, z: h.z, y: h.y, erkek: !!h.erkek })));
  const sayim = hay.reduce((a, h) => { a[h.tur] = (a[h.tur] ?? 0) + 1; return a; }, {});
  adim(sayim.geyik > 0 && sayim.tavsan > 0 && (await s.evaluate(() => window.__avKip.keklikler().length)) > 0, 'geyik, tavşan ve keklik var', JSON.stringify(sayim));
  for (const tur of process.env.KISA ? [] : ['geyik', 'tavsan']) { // yakın çekim (fotoğraf kamerası)
    const h = hay.find((q) => q.tur === tur && (tur !== 'geyik' || q.erkek)) ?? hay.find((q) => q.tur === tur); if (!h) continue;
    const r = tur === 'geyik' ? 7 : 2.2, yk = tur === 'geyik' ? 1.4 : 0.45;
    await s.evaluate(([x, y, z, r, yk]) => window.__oyun.fotoKamera(x + r * 0.8, y + yk, z + r * 0.6, Math.atan2(-0.8, -0.6), -0.06), [h.x, h.y, h.z, r, yk]);
    await foto('yakin-' + tur);
  }
  if (!process.env.KISA) { await s.keyboard.press('Escape'); await bekle(400); }

  // Atış: hayvanı gören, d m uzakta bir yer bulunur, gövdenin (lz, ly) yerel noktasına nişan alınır, oyunun kendi tetiği (sonraki kare) çekilir.
  // Hayvan o arada kıpırdayabilir: en çok `hak` atış. Döner: { atis, olu: {x, z} | null, iz: atışların kısa dökümü }
  const avla = async (tur, d, lz, ly, hak) => {
    const iz = []; let atis = 0;
    for (; atis < hak;) {
      if (!(await oldu(() => window.__avKip.durum().hazir, null, 30))) { iz.push('tüfek hazır olmadı'); break; }
      const once = await s.evaluate(() => { const q = window.__avKip.durum(); if (q.sarjor < 1) window.__avKip.doldurHemen(); window.__sonHedef = null; return window.__avKip.durum().sarjor; });
      const n = await s.evaluate(([tur, d, lz, ly]) => {
        const S = window.__av.saha, K = window.__avKip, l = window.__av.hayvanlar.liste.filter((h) => !h.olu && h.durum !== 'yarali' && h.tur === tur);
        for (const h of l) for (let i = 0; i < 16; i++) {
          const a = h.yon + Math.PI / 2 + (i % 2 ? Math.PI : 0) + Math.floor(i / 2) * 0.15, px = h.x + Math.sin(a) * d, pz = h.z + Math.cos(a) * d;
          if (!S.icinde(px, pz) || S.engelVar(px, pz, 0.6)) continue;
          const cx = h.x + Math.sin(h.yon) * lz * h.olcek, cz = h.z + Math.cos(h.yon) * lz * h.olcek, cy = h.y + ly * h.olcek - h.yat * h.T.yatAlcak * h.olcek, oy = S.zeminY(px, pz) + 1.62;
          const dx = cx - px, dy = cy - oy, dz = cz - pz, L = Math.hypot(dx, dy, dz);
          if (S.engelKesisim(px, oy, pz, dx / L, dy / L, dz / L, L) || S.zeminKesisim(px, oy, pz, dx / L, dy / L, dz / L, L) < L - 0.8) continue;
          K.konumla(px, pz, Math.atan2(dx, dz), Math.asin(dy / L));
          const is = K.isin(), dx2 = cx - is.o.x, dy2 = cy - is.o.y, dz2 = cz - is.o.z, L2 = Math.hypot(dx2, dy2, dz2);
          K.bak(Math.atan2(dx2, dz2), Math.asin(dy2 / L2)); K.ates(); window.__sonHedef = h; return { L: +L2.toFixed(1), durum: h.durum };
        }
        return null;
      }, [tur, d, lz, ly]);
      if (!n) { iz.push('görüş hattı yok, bekleniyor'); if (iz.length > 12) break; await bekle(2000); continue; }
      atis++;
      const tetik = await oldu((o) => window.__avKip.durum().sarjor === o - 1, once, 15);
      const r = await s.evaluate(() => ({ son: window.__avKip.durum().sonAtis, h: window.__sonHedef && { olu: !!window.__sonHedef.olu, durum: window.__sonHedef.durum } }));
      iz.push(`${n.L} m ${n.durum} → ${tetik ? r.son?.hayvan ?? `ıska (${r.son?.engel ?? 'boş'})` : 'tetik çekilmedi'}`);
      if (!r.h?.olu && r.h?.durum !== 'yarali') continue;
      if (await oldu(() => window.__sonHedef.olu && window.__sonHedef.dusme > 0.6, null, 40)) return { atis, iz, olu: await s.evaluate(() => ({ x: window.__sonHedef.x, z: window.__sonHedef.z })) };
    }
    return { atis, iz, olu: null };
  };
  const topla = async (olu, tur, ad) => {
    const once = await s.evaluate((t) => ({ n: window.__avKip.durum().torba[t] ?? 0, l: window.__avKip.durum().torbaListe.length }), tur);
    await s.evaluate(([x, z]) => window.__avKip.konumla(x + 1.2, z + 0.8, Math.atan2(-1.2, -0.8), -0.5), [olu.x, olu.z]);
    const ipucu = await oldu(() => /Avı torbaya koy/.test(window.__oyun.etkilesim), null, 15); adim(ipucu, `${ad}: yanında "Avı torbaya koy" yazıyor`, await etk());
    await foto('vurulan-' + tur); await s.keyboard.press('KeyF');
    await oldu((n) => window.__avKip.durum().torbaListe.length > n, once.l, 10);
    const r = await s.evaluate((t) => { const d = window.__avKip.durum(); return { n: d.torba[t] ?? 0, l: d.torbaListe.length, rapor: d.rapor, son: d.torbaListe.at(-1) && { tur: d.torbaListe.at(-1).tur, kg: d.torbaListe.at(-1).kg, fiyat: d.torbaListe.at(-1).fiyat } }; }, tur);
    adim(r.n === once.n + 1 && r.l === once.l + 1 && r.son?.tur === tur && r.son.fiyat > 0, `${ad} torbaya girdi`, JSON.stringify(r)); adim(r.rapor, `${ad}: vuruş raporu açıldı`);
    const b = await bildirim(/torbada · değeri/); adim(!!b, `${ad}: bildirim değeri söylüyor`, b);
    await foto('rapor-' + tur, 300); await s.evaluate(() => document.getElementById('avRapor')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  };

  console.log('--- 4. geyik (dürbünle, 55 m) ---');
  await s.evaluate(() => { window.__avKip.comel(false); window.__avKip.nisan(true); }); await bekle(1200);
  adim(await s.evaluate(() => window.__avKip.durum().nisan) > 0.9, 'dürbün açıldı'); await foto('durbun', 100);
  const g = await avla('geyik', 55, 0.3, 1.02, 6);
  adim(!!g.olu, `geyik vuruldu (en çok 6 atış)`, `${g.atis} atış · ${g.iz.join(' ; ')}`);
  await s.evaluate(() => window.__avKip.nisan(false)); await bekle(700);
  if (g.olu) await topla(g.olu, 'geyik', 'geyik');

  console.log('--- 5. tavşan (14 m) ---');
  await s.evaluate(() => window.__avKip.nisan(true)); await bekle(1200);
  const tv = await avla('tavsan', 14, 0.0, 0.19, 8);
  adim(!!tv.olu, 'tavşan vuruldu (en çok 8 atış)', `${tv.atis} atış · ${tv.iz.join(' ; ')}`);
  await s.evaluate(() => window.__avKip.nisan(false)); await bekle(700);
  if (tv.olu) await topla(tv.olu, 'tavsan', 'tavşan');

  console.log('--- 6. pusu kulesi ---');
  await s.evaluate(() => { const k = window.__av.kuleler[0]; window.__avKip.konumla(k.merdiven.x, k.merdiven.z, k.yon + Math.PI, 0); });
  adim(await oldu(() => /Kuleye çık/.test(window.__oyun.etkilesim), null, 15), 'merdivende "Kuleye çık" yazıyor', await etk());
  const y0 = await s.evaluate(() => window.__avKip.durum().y); await s.keyboard.press('KeyF');
  await oldu(() => window.__avKip.durum().kule, null, 10); await foto('kule');
  const k1 = await s.evaluate(() => ({ kule: window.__avKip.durum().kule, y: window.__avKip.durum().y })); adim(k1.kule && k1.y - y0 > 2.5, 'kuleye çıkıldı', `${(k1.y - y0).toFixed(1)} m yukarıda`);
  await oldu(() => /Kuleden in/.test(window.__oyun.etkilesim), null, 10); await s.keyboard.press('KeyF');
  adim(await oldu(() => !window.__avKip.durum().kule, null, 10), 'kuleden inildi');

  if (!process.env.KISA) {
  // ormanın içinden ve yolundan genel görünüş
  const kam = async (ad, x, z, yuk, yon, egim) => { await s.evaluate(([x, z, yuk, yon, egim]) => window.__oyun.fotoKamera(x, window.__zemin.y(x, z) + yuk, z, yon, egim), [x, z, yuk, yon, egim]); await foto(ad); };
  await kam('orman-ici', 10520, 11420, 1.7, -1.75, 0.05);           // yukarı ormanda, yamaca doğru
  await kam('orman-alt', 11990, 11330, 1.7, -2.3, 0.02);            // aşağı ormanda
  await kam('dag-yolu', 11300, 11720, 1.8, -2.05, 0.02);            // sırta çıkan toprak yol
  await kam('yayla', 10330, 11150, 1.8, 1.45, -0.06);               // yüksek çayırdan vadiye
  await kam('kus-bakisi', 13050, 11250, 160, -1.62, -0.2);          // vadinin üstünden dağ yamacına
  await kam('vadi', 12950, 11000, 1.8, -1.95, 0.1);                 // vadideki köyün (Kargakonmaz) yanından dağa
  console.log('vadiden çizim:', await rapor());
  await s.keyboard.press('Escape'); await bekle(300);
  }

  console.log('--- 7. arabaya dönüş ---');
  await s.evaluate(() => { const a = window.__avKip.araba(); window.__avKip.konumla(a.x + Math.cos(a.yon) * 2, a.z - Math.sin(a.yon) * 2, a.yon, 0); });
  adim(await oldu(() => /Arabaya bin/.test(window.__oyun.etkilesim), null, 15), 'arabanın yanında "Arabaya bin" yazıyor', await etk());
  await s.keyboard.press('KeyF');
  adim(await oldu(() => window.__oyun.kip === 'arac' && !document.documentElement.classList.contains('av-kip'), null, 20), 'arabaya binildi, av ekranı kapandı', await s.evaluate(() => window.__oyun.kip));
  const a0 = await s.evaluate(() => ({ x: window.__surus.x, z: window.__surus.z })); await s.keyboard.down('KeyW');
  const yurudu = await oldu((a) => Math.hypot(window.__surus.x - a.x, window.__surus.z - a.z) > 4, a0, 40); await s.keyboard.up('KeyW');
  adim(yurudu, 'araba sahada sürülüyor'); await foto('araba', 300);

  console.log('--- 8. Av Bayii ---');
  await s.waitForFunction(() => !!window.__avBayiTest, null, { timeout: 60000 });
  await s.evaluate(() => { const B = window.__avBayiTest; window.__oyun.testGit(B.kapi.x, B.kapi.z, 'yaya', B.yon + Math.PI); });
  adim(await oldu(() => /avını sat/.test(window.__oyun.etkilesim), null, 40), 'bayide "avını sat" yazıyor', await etk());
  const p0 = await s.evaluate(() => ({ para: window.__ctx.ekonomi.para(), torba: window.__avKip.durum().torbaListe.map((k) => k.fiyat) })), deger = p0.torba.reduce((a, f) => a + f, 0);
  await s.keyboard.press('KeyF'); await oldu(() => document.getElementById('avBayi')?.style.display === 'block', null, 10); await foto('bayi', 400);
  await bas('#avBayi button[data-e="sat"]'); await bekle(500);
  const p1 = await s.evaluate(() => ({ para: window.__ctx.ekonomi.para(), torba: window.__avKip.durum().torbaListe.length }));
  adim(p0.torba.length > 0 && deger > 0 && p1.torba === 0 && Math.abs(p1.para - p0.para - deger) <= p0.torba.length, 'av satıldı: para torbanın değeri kadar arttı, torba boş', `${p0.torba.length} av · ${p0.para} → ${p1.para} ₺ (değer ${Math.round(deger)})`);
  const sb = await bildirim(/satıldı/, 6); adim(!!sb, 'satış bildirimi', sb);

  await baglam.close(); await tarayici.close();
} catch (e) { hata++; console.log('HATA', e.message, e.stack?.split('\n').slice(0, 3).join(' | ')); }
finally { sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
process.exit(hata ? 1 : 0);
