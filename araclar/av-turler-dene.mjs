// Av türleri denemesi (Edge): yaban domuzu, tilki, boz ayı, kurt, dağ keçisi; günün saatine göre etkinlik, kan izi,
// korunan tür cezası, yaralı domuz saldırısı, fişek (arabadan ve Av Bayii'nden).
// Kullanım: node araclar/av-turler-dene.mjs [mevsim=sonbahar] [saat=7]  (MOBIL=1: telefon) → ciktilar/av/tur-*.png
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8277), MEVSIM = process.argv[2] ?? 'sonbahar', SAAT = process.argv[3] ?? '7', MOBIL = process.env.MOBIL === '1';
const CIK = path.join(KOK, 'ciktilar', 'av'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;
const yaz = (...a) => console.log(...a), ek = MOBIL ? '-mobil' : '';
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const baglam = await tarayici.newContext(MOBIL ? { viewport: { width: 860, height: 400 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36' } : { viewport: { width: 1280, height: 720 } });
  const s = await baglam.newPage();
  s.on('pageerror', (e) => { hata++; yaz('pageerror', e.message); });
  s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon|404/.test(t)) { hata++; yaz('console', t.slice(0, 300)); } });
  await s.goto(`http://localhost:${PORT}/?hayatsiz&hepsiacik`);
  await s.waitForFunction(() => !!document.getElementById('avBtn') && !!document.getElementById('menuBasla'), null, { timeout: 180000 });
  await s.evaluate(() => { localStorage.removeItem('agrida_av_torba_v1'); localStorage.removeItem('agrida_av_fisek_v1'); localStorage.removeItem('agrida_av_ceza_v1'); });
  await s.evaluate(() => document.getElementById('menuBasla').click()); await s.waitForFunction(() => !document.documentElement.classList.contains('menu-acik'), null, { timeout: 120000 }); await s.evaluate(() => document.getElementById('avBtn').click());
  await s.evaluate(([m, h]) => { for (const b of document.querySelectorAll('#menuAltPanel .basSecim button')) if (b.dataset.k === m || b.dataset.k === h) b.click(); }, [MEVSIM, SAAT]);
  await s.click('#avBasla');
  await s.waitForFunction(() => document.documentElement.classList.contains('av-kip') && getComputedStyle(document.getElementById('durum')).display === 'none', null, { timeout: 180000 });
  await bekle(2000);
  await s.evaluate(() => { document.getElementById('avYardim').style.display = 'none'; });
  // 1) türler ve durumları
  const say = await s.evaluate(() => { const r = {}; for (const h of window.__av.hayvanlar.liste) { if (h.olu) continue; r[h.tur] ??= { n: 0, yat: 0 }; r[h.tur].n++; if (h.durum === 'yat') r[h.tur].yat++; } return { saat: window.__av.hayvanlar.saat, r }; });
  yaz(`1) saat ${say.saat} (${MEVSIM}) hayvanlar:`, JSON.stringify(say.r));
  yaz('   çizim:', await s.evaluate(() => window.__cizimRaporu?.().split(' · ').filter((x) => /^av_/.test(x)).join(' · ')));
  // 2) yakın çekimler
  const BOY = { geyik: [6.5, 1.5], domuz: [4, 0.9], tilki: [2.4, 0.5], ayi: [5.5, 1.3], kurt: [3.8, 0.9], keci: [4.2, 1.1], tavsan: [2, 0.45] };
  for (const tur of Object.keys(BOY)) {
    const ok = await s.evaluate(([tur, r, yk]) => {
      const l = window.__av.hayvanlar.liste.filter((h) => !h.olu && h.tur === tur), h = l.find((q) => q.erkek) ?? l[0]; if (!h) return null;
      const a = h.yon + 1.1; window.__oyun.fotoKamera(h.x + Math.sin(a) * r, h.y + yk, h.z + Math.cos(a) * r, a + Math.PI, -0.08);
      return `${h.durum}${h.erkek ? ' erkek' : ''}`;
    }, [tur, ...BOY[tur]]);
    if (!ok) { yaz(`2) ${tur}: yok`); continue; }
    await bekle(700); await s.screenshot({ path: path.join(CIK, `tur-${tur}${ek}.png`) }); yaz(`2) ${tur}: ${ok} → tur-${tur}${ek}.png`);
  }
  await s.keyboard.press('Escape'); await bekle(400);
  // yardımcı: hayvana görüş hattı olan d m'lik nokta bul, konumla ve hayvanın yerel (z, y) noktasına nişan alıp hemen ateş et
  const hazir = () => s.waitForFunction(() => window.__avKip.durum().hazir, null, { timeout: 20000 });
  const atisa = async (tur, d, lz, ly, sec = null) => { await hazir(); return s.evaluate(([tur, d, lz, ly, sec]) => {
    const S = window.__av.saha, K = window.__avKip;
    const l = window.__av.hayvanlar.liste.filter((h) => !h.olu && h.tur === tur && (!sec || sec(h)));
    for (const h of l) for (let i = 0; i < 16; i++) {
      const a = h.yon + Math.PI / 2 + (i % 2 ? Math.PI : 0) + Math.floor(i / 2) * 0.15, px = h.x + Math.sin(a) * d, pz = h.z + Math.cos(a) * d;
      if (!S.icinde(px, pz) || S.engelVar(px, pz, 0.6)) continue;
      const cx = h.x + Math.sin(h.yon) * lz * h.olcek, cz = h.z + Math.cos(h.yon) * lz * h.olcek, cy = h.y + ly * h.olcek - h.yat * h.T.yatAlcak * h.olcek, oy = S.zeminY(px, pz) + 1.62;
      const dx = cx - px, dy = cy - oy, dz = cz - pz, L = Math.hypot(dx, dy, dz);
      if (S.engelKesisim(px, oy, pz, dx / L, dy / L, dz / L, L) || S.zeminKesisim(px, oy, pz, dx / L, dy / L, dz / L, L) < L - 0.8) continue;
      K.konumla(px, pz, Math.atan2(dx, dz), Math.asin(dy / L));
      const is = K.isin(), dx2 = cx - is.o.x, dy2 = cy - is.o.y, dz2 = cz - is.o.z, L2 = Math.hypot(dx2, dy2, dz2);
      K.bak(Math.atan2(dx2, dz2), Math.asin(dy2 / L2)); K.atesHemen();
      window.__sonHedef = h;
      return { L: L2.toFixed(1), durum: h.durum, sonAtis: K.durum().sonAtis };
    }
    return null;
  }, [tur, d, lz, ly, sec]); };
  // 3) dürbünde tanıma ve korunan tür cezası (kurt, keçi ya da ayı)
  await s.evaluate(() => window.__avKip.silah('tufek')); await bekle(900);
  const korunan = await s.evaluate(() => ['keci', 'kurt', 'ayi'].find((t) => window.__av.hayvanlar.liste.some((h) => !h.olu && h.tur === t)));
  if (korunan) {
    const g = await s.evaluate((tur) => { const h = window.__av.hayvanlar.liste.find((q) => !q.olu && q.tur === tur); return { x: h.x, z: h.z }; }, korunan);
    await s.evaluate(() => window.__avKip.nisan(true)); await bekle(1100);
    const r = await atisa(korunan, 60, 0.1, korunan === 'ayi' ? 0.9 : 0.75);
    await bekle(400);
    yaz(`3) korunan (${korunan}) atış:`, JSON.stringify(r), '· ceza kartı:', await s.evaluate(() => document.getElementById('avCeza').style.display), '·', await s.evaluate(() => document.getElementById('avCeza').innerText.replace(/\n/g, ' ').slice(0, 120)));
    await s.screenshot({ path: path.join(CIK, `tur-ceza${ek}.png`) });
    await s.evaluate(() => window.__avKip.nisan(false)); await bekle(500);
    void g;
  } else yaz('3) korunan tür yok (bu çıkışta)');
  // 4) kan izi: geyiği karnından vur, kaçsın, damlaları say
  await s.evaluate(() => { document.getElementById('avCeza').style.display = 'none'; window.__avKip.doldurHemen(); });
  const kan0 = await s.evaluate(() => window.__sahne.getObjectByName('av_iz_kan')?.count ?? -1);
  const r4 = await atisa('geyik', 55, -0.05, 1.0);
  await bekle(3500);
  const kan1 = await s.evaluate(() => ({ kan: window.__sahne.getObjectByName('av_iz_kan')?.count ?? -1, durum: window.__sonHedef?.durum, iz: document.getElementById('avIz').textContent }));
  yaz('4) geyik karın atışı:', JSON.stringify(r4), '· 3,5 sn sonra:', JSON.stringify(kan1), '· önce kan', kan0);
  if (r4) { // kan izinin başına bak (yerden)
    await s.evaluate(() => { const h = window.__sonHedef, d = window.__avKip.durum(); window.__avKip.bak(Math.atan2(h.x - d.x, h.z - d.z), -0.25); });
    await bekle(8000);
    const son = await s.evaluate(() => ({ durum: window.__sonHedef?.durum, iz: document.getElementById('avIz').textContent, kan: window.__sahne.getObjectByName('av_iz_kan')?.count }));
    yaz('   11 sn sonra:', JSON.stringify(son));
    // kan damlasının yanına git, yere bak
    const kd = await s.evaluate(() => { const m = window.__sahne.getObjectByName('av_iz_kan'), e = m.instanceMatrix.array, i = Math.max(0, m.count - 3); return { x: e[i * 16 + 12], z: e[i * 16 + 14] }; });
    await s.evaluate((k) => window.__avKip.konumla(k.x - 1.2, k.z - 1.2, Math.atan2(1.2, 1.2), -0.9), kd); await bekle(900);
    await s.screenshot({ path: path.join(CIK, `tur-kan${ek}.png`) });
  }
  // 5) yaralı domuz saldırısı (zorlanmış)
  const r5 = await s.evaluate(() => {
    const d = window.__avKip.durum(), h = window.__av.hayvanlar.liste.filter((q) => !q.olu && q.tur === 'domuz').sort((a, b) => Math.hypot(a.x - d.x, a.z - d.z) - Math.hypot(b.x - d.x, b.z - d.z))[0];
    if (!h) return null;
    window.__avKip.konumla(h.x + 12, h.z, -Math.PI / 2, 0);
    h.durum = 'saldir'; h.sure = 6; h.yarali = 1; h.vurus = { bolge: 'karin', noktalar: [], mesafe: 12, silah: 'tufek' }; window.__sonDomuz = h;
    return { x0: window.__avKip.durum().x };
  });
  if (r5) {
    await bekle(2500);
    const d5 = await s.evaluate(() => ({ bildirim: document.getElementById('bildirim').innerText, darbe: document.getElementById('avDarbe').style.opacity, domuz: window.__sonDomuz.durum, saldirdi: !!window.__sonDomuz.saldirdi }));
    yaz('5) domuz saldırısı:', JSON.stringify(d5));
  } else yaz('5) domuz yok');
  // 6) fişek: arabadan fişekliğe (stoktan düşer)
  const f0 = await s.evaluate(() => ({ stok: window.__avKip.stok(), d: window.__avKip.durum() }));
  await s.evaluate(() => { const a = window.__avKip.araba(); window.__avKip.konumla(a.x - Math.sin(a.yon) * 2.4, a.z - Math.cos(a.yon) * 2.4, a.yon, 0); });
  await s.evaluate(() => window.__avKip.fisekAyarla(3, 12)); await bekle(500);
  yaz('6) etkileşim:', await s.evaluate(() => window.__oyun.etkilesim));
  await s.keyboard.press('KeyF'); await bekle(500);
  const f1 = await s.evaluate(() => ({ stok: window.__avKip.stok(), d: window.__avKip.durum(), kayit: localStorage.getItem('agrida_av_fisek_v1') }));
  yaz('   stok önce', JSON.stringify(f0.stok), `(${f0.d.sarjor}/${f0.d.yedek})`, '→ sonra', JSON.stringify(f1.stok), `(${f1.d.sarjor}/${f1.d.yedek})`, '·', await s.evaluate(() => document.getElementById('bildirim').innerText));
  // 7) Av Bayii'nden fişek al
  await s.evaluate(() => { const B = window.__avBayiTest; window.__oyun.testGit(B.kapi.x, B.kapi.z, 'yaya', B.yon + Math.PI); }); await bekle(3500);
  await s.keyboard.press('KeyF'); await bekle(600);
  const p0 = await s.evaluate(() => document.querySelector('#avBayi .fisek')?.innerText.replace(/\n/g, ' | '));
  await s.click('#avBayi button[data-e="fisek"][data-t="cifte"]'); await bekle(500);
  yaz('7) bayi fişek:', p0, '→', await s.evaluate(() => document.querySelector('#avBayi .fisek small')?.innerText), '·', await s.evaluate(() => document.getElementById('bildirim').innerText));
  await s.screenshot({ path: path.join(CIK, `tur-bayi${ek}.png`) });
  yaz(hata ? `HATA SAYISI ${hata}` : 'hata yok');
  await tarayici.close();
} catch (e) { hata++; yaz('HATA', e.message); }
finally { sunucu.kill(); }
