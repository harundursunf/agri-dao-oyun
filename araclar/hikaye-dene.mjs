// Hikâyenin ilk üç görevini GERÇEK oyunda (tarayıcıda) oynar: yaya başlangıç → konuşma → araba → yolcu → durak → ödül → telefon → yolda kalan → ilaç → defter.
//   node araclar/hikaye-dene.mjs [ilçe]        ILCE=hamur da olur (boşsa dogubayazit)
//   Ortam: MOBIL=1 (telefon görünüşü) · FOTO=1 (görüntüler: ciktilar/hikaye/<ilçe>[-mobil]/) · SUR=1 (araba ışınlanmaz: hikaye-surucu.mjs yol ağını izleyip tuşlarla sürer, 5 sn'de bir yerini yazar; ~15 dk) · SECIM=2 (konuşmalarda ikinci seçenek)
//          GOREV=1 (önsöz bitmiş sayılır: ilçenin KENDİ görevleri oynanır, oyuncunun gerçek mevsimiyle) · GOREV=son (final: ana-son-sayfa, ana-sekiz-sandalye, ana-arka-kapak; ilçe merkez yazılır) · GOREV=emanet (ana-emanet; ilçe hamur)
//          KISALT=1 (GOREV ile: 2,5 km'den uzun ayakta önce "Yolu kısalt" denenir; SUR=1 ile kalanı tuşlarla sürülür)
//          GARAJ=hatchback (eski oyuncu: önce kendi arabası, sonunda geri gelmeli) · UZAK=1 (ekran kartsız sunucu: beklemeler uzar) · PORT, TARAYICI, PLAYWRIGHT, SURE (dakika, 14)
// Bulutta koşulur (GitHub ya da Colab); bu bilgisayarda koşma. Tarayıcısız denemeler: hikaye-denetle.mjs (motor, metin, yer), hikaye-oyna.mjs (bağlantı kodu, sahte sayfayla), hikaye-sur-dene.mjs (aynı sürücü, gerçek araba fiziği ve trafikle).
// Yazdıkları: her adım ve süresi, takılan adım, konsol hataları, FPS, hikâyenin eklediği çizim ve üçgen, taşan yazı, para ve araç. Çıkış kodu: sorun varsa 1.
import path from 'node:path'; import fs from 'node:fs'; import { spawn } from 'node:child_process'; import { siraAl } from './ilce-sira.mjs'; import { surucuKur } from './hikaye-surucu.mjs';
const ilce = process.argv[2] ?? process.env.ILCE ?? 'dogubayazit', KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8266), MOBIL = !!process.env.MOBIL, SUR = !!process.env.SUR, GARAJ = process.env.GARAJ ?? 'sedan', GOREV = process.env.GOREV ?? '', KISALT = !!process.env.KISALT, DK = +(process.env.SURE ?? (GOREV ? 25 : SUR ? 30 : 14)), SECIM = +(process.env.SECIM ?? 1);
const CIK = path.join(KOK, 'ciktilar/hikaye', ilce + (GOREV ? `-gorev${GOREV === '1' ? '' : '-' + GOREV}` : '') + (MOBIL ? '-mobil' : '')), YAVAS = process.env.UZAK ? 9 : 1; fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms)), { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
await siraAl(2); const su = spawn(process.execPath, [path.join(KOK, 'araclar/ilce-sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'ignore', 'inherit'] });
// GOREV: önsözü (ve finalde bütün ilçeleri) bitmiş gösteren kayıt; ISTER: bitmesi beklenen görevler, ARAC: görevin aracı
const ILCELER = ['dogubayazit', 'merkez', 'diyadin', 'taslicay', 'eleskirt', 'hamur', 'tutak', 'patnos']; let HAZIR = null, ISTER = null; const ARAC = {};
if (GOREV) {
  const al = async (i) => (await import(`../ornek/hikaye-${i}.js`)).HIKAYE, bitti = {}, b = (id, i) => { bitti[id] = { t: 1, ilce: i, odul: 0 }; }; for (const id of ['onsoz-1', 'onsoz-2', 'onsoz-3']) b(id, ilce);
  const K = await al(ilce), A = await al('ana'); for (const g of [...K.gorevler, ...A.gorevler]) ARAC[g.id] = [g.arac].flat()[0] ?? null; HAZIR = { v: 1, bayrak: {}, bitti, imza: {}, etkin: null, bekleyen: {}, ertele: false, secili: null, odenecek: null, onsozYer: null };
  if (GOREV === '1') ISTER = K.gorevler.map((g) => g.id);
  else if (GOREV === 'son') { ISTER = ['ana-son-sayfa', 'ana-sekiz-sandalye', 'ana-arka-kapak']; for (const i of ILCELER) { HAZIR.imza[i] = true; for (const g of (await al(i)).gorevler) b(g.id, i); } b('ana-ilk-imza', ilce); b('ana-emanet', ilce); }
  else if (GOREV === 'emanet') { ISTER = ['ana-emanet']; for (const i of ['hamur', 'tutak', 'dogubayazit']) { HAZIR.imza[i] = true; for (const g of (await al(i)).gorevler) b(g.id, i); } b('ana-ilk-imza', ilce); }
  else { console.error('GOREV: 1, son ya da emanet'); process.exit(2); }
}
let kotu = 0, t = null, fotoNo = 0; const ol = (ad, ok, ek = '') => { console.log(ok ? 'TAMAM' : 'HATA ', ad, ek); if (!ok) kotu++; };

// Sayfada çalışan oyuncu: her karede ekrandaki yazıya göre davranır. Tuşlar gerçek klavye olayıdır.
function oyuncu({ SUR, SECIM, DK, MOBIL, ISTER, ARAC, KISALT, ILCE }) {
  const H = window.__hikaye, C = window.__ctx, S = window.__surus, tus = (code, tip = 'keydown') => window.dispatchEvent(new KeyboardEvent(tip, { code, bubbles: true })), bas = (code) => { tus(code); setTimeout(() => tus(code, 'keyup'), 60); };
  const basili = {}, tut = (k, v) => { if (!!basili[k] !== v) { basili[k] = v; tus(k, v ? 'keydown' : 'keyup'); } }, birak = () => Object.keys(basili).forEach((k) => tut(k, false)), fark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), foto = (ad) => window.__hikayeFoto?.(ad);
  const G = [], sorun = [], gor = new Set(); let isinT = -99, isinN = 0; const kisalan = new Set(), kisaDene = {}; let son = '', sonT = performance.now(), bekleme = 0, isinA = '', onceki = performance.now(), kare = 0, oyunSn = 0, takili = 0; const t0 = performance.now(), fps = [];
  const kez = (ad) => { if (gor.has(ad)) return false; gor.add(ad); return true; };
  const tasan = () => { for (const id of ['hkKart', 'hkTel', 'hkAlt', 'hkBitti', 'hkDefter', 'seKart']) { const e = document.getElementById(id); if (!e || getComputedStyle(e).visibility === 'hidden' || +getComputedStyle(e).opacity < 0.5 || !e.offsetWidth) continue; const r = e.getBoundingClientRect(); if ((r.left < -2 || r.right > innerWidth + 2 || r.top < -2 || r.bottom > innerHeight + 2) && kez('tasan' + id)) sorun.push(`${id} ekrandan taşıyor: ${[r.left, r.top, r.right, r.bottom].map(Math.round)} / ${innerWidth}×${innerHeight}`); if (/undefined|NaN|null/.test(e.textContent) && kez('bozuk' + id)) sorun.push(`${id} bozuk yazı: ${e.textContent.slice(0, 80)}`); if (MOBIL && /\(F\)|F ·/.test(e.textContent) && kez('tus' + id)) sorun.push(`${id} telefonda tuş adı: ${e.textContent.slice(0, 80)}`); } };
  let surucu = null; const surus = (h, dt) => (surucu ??= window.__surucuKur({ S, yolAgi: C.yolAgi, tut, bas, engel: (x, z) => !!S.dizin.icinde(x, z) || !!C.zemin.engelMi?.(x, z), yuk: (x, z) => (C.zemin.yuzeyY ? C.zemin.yuzeyY(x, z) : C.zemin.y(x, z)), yaz: (y) => console.log('[sür] ' + y) })).sur(h, dt); // yol ağını izleyerek tuşlarla sürer; vardıysa true
  let son_ = null; const dur = async (neden, h) => { // takıldı: önce görüntü, sonra bitir (sayfa yenilenmeden)
    birak(); const k = C.kip.konum(), cevre = []; C.zemin.inceYakin?.(k.x, k.z, 7, (e) => cevre.push(`${e.boy > 1 ? 'park etmiş araç' : e.boy ? 'konteyner' : 'direk ya da ağaç'} ${e.x.toFixed(1)}, ${e.z.toFixed(1)}`)); C.sahne.getObjectByName('trafik_araclari')?.children.forEach((g) => { if (g.visible && !g.isInstancedMesh && (g.position.x || g.position.z) && Math.hypot(g.position.x - k.x, g.position.z - k.z) < 16) cevre.push(`trafik aracı ${g.position.x.toFixed(1)}, ${g.position.z.toFixed(1)} yön ${g.rotation.y.toFixed(2)}`); });
    console.log(`[sür] ${neden} · oyuncu ${k.x.toFixed(1)}, ${k.z.toFixed(1)} · ${surucu && h ? surucu.satir(h) : 'sürülmüyordu'} · çevrede: ${[...new Set(cevre)].slice(0, 12).join('; ') || 'engel yok'}`); await foto('takildi'); son_(neden);
  };
  return new Promise((bitti) => {
    son_ = (neden) => { birak(); bitti({ G, sorun, neden, fps: fps.sort((a, b) => a - b), kare, sn: (performance.now() - t0) / 1000, para: C.ekonomi.para(), tur: C.d.araba.tur, kayit: H.motor.kayit(), bozuldu: H.bozuldu }); };
    const adim = () => {
      const n = performance.now(), dt = (n - onceki) / 1000; onceki = n; kare++; fps.push(1 / Math.max(0.001, dt)); oyunSn += Math.min(0.05, dt); bekleme -= Math.min(0.1, dt); const M = H.motor, D = H.durum(), K = C.konusma;
      if (H.bozuldu) return son_('hikâye durdu'); if (ISTER ? ISTER.every((id) => M.kayit().bitti[id]) : M.kayit().bitti['onsoz-3']) { if (kez('son')) { birak(); foto('son-odul'); bekleme = 6; } if (H.defter.acikMi() || bekleme < 0) { foto('defter'); tasan(); return setTimeout(() => son_('bitti'), 900); } return requestAnimationFrame(adim); }
      if (ISTER) { const ad = M.adim()?.ilce; if (ad && ad !== ILCE && !K?.aktif && !H.defter.gorusuyor()) { birak(); return son_('ilçe:' + ad); } if (H.defter.acikMi()) { if (bekleme < 0) { bekleme = 1.5; bas('KeyZ'); } return requestAnimationFrame(adim); } }
      if (n - t0 > DK * 60000) return son_('süre bitti'); if (kare % 15 === 0) tasan();
      if (D && D.ham !== son) { G.push({ yazi: D.ham, ad: D.ad, adim: `${D.adim}/${D.adimSayisi}`, kip: C.kip.aktifAd, sn: +((n - sonT) / 1000).toFixed(1), kare }); son = D.ham; sonT = n; takili = 0; if (/undefined|NaN|null/.test(D.yazi)) sorun.push('bozuk yazı: ' + D.yazi); if (MOBIL && /\(F\)/.test(D.yazi)) sorun.push('telefonda tuş adı: ' + D.yazi); }
      takili += Math.min(0.05, dt); if (surucu?.durum().umutsuz) return dur(`araba çıkamadı: "${son}"`, D?.hedef); if (takili > (SUR && C.kip.aktifAd === 'arac' && D?.hedef ? 900 : ISTER ? 100 : 45)) return dur(`takıldı: "${son}"`, D?.hedef);
      if (K?.aktif) { birak(); if (kez('konusma' + (K.ekran?.ad ?? ''))) { bekleme = 1.2; setTimeout(() => foto('konusma-' + (K.ekran?.ad ?? '')), 700); } if (bekleme < 0) { bekleme = 0.35; if (K.ekran?.secenek.length) { if (kez('secim')) { foto('secim'); bekleme = 1; } else bas(`Digit${SECIM}`); } else bas('KeyF'); } return requestAnimationFrame(adim); }
      if (H.defter.gorusuyor()) { if (kez('telefon' + D?.ad)) { foto('telefon'); bekleme = 1; } if (!SUR && bekleme < 0) { bekleme = 0.35; const e = H.defter.ekran(); bas(e?.secenekler ? `Digit${SECIM}` : 'KeyF'); } }
      if (D) {
        const k = C.kip.konum(), h = D.hedef, arazide = C.kip.aktifAd === 'arazi', arac = C.kip.aktifAd === 'arac' || arazide, dort = ISTER && ((ad) => (ad !== undefined ? [ad].flat()[0] : ARAC[M.kayit().etkin?.id]))(M.adim()?.arac) === 'kesif', S = (arazide || dort) && C.arazi ? C.arazi.surus : window.__surus, e = C.etkilesim.enYakin(C, k.x, k.z), uz = h ? Math.hypot(h.x - k.x, h.z - k.z) : 0, a = h ? `${D.adim}${D.ad}${Math.round(h.x)},${Math.round(h.z)},${arac}` : '';
        if (e?.id === 'hikaye') { birak(); if (bekleme < 0) { bekleme = 0.6; if (kez('f' + D.ham)) foto('f-' + D.ham.slice(0, 24)); bas('KeyF'); } }
        else if (arac && (/Arabadan in/.test(D.ham) || (ISTER && h?.kisi && uz < 9 && !/^hikaye/.test(e?.id ?? '') && takili > 3))) { birak(); if (bekleme < 0 && Math.abs(S.hiz) < 4) { bekleme = 0.8; bas('KeyF'); } }
        else if (!arac && (/Arabaya (bin|dön)|Arabayı|arabayla|arabasına|4x4/.test(D.ham) || uz > 60)) { if (e?.id === (dort ? 'hikaye-4x4' : 'arabaya-bin') || (dort && e?.id === 'arazi-bin')) { if (bekleme < 0) { bekleme = 0.8; bas('KeyF'); } } else if (Math.hypot(S.x - k.x, S.z - k.z) > 4 && bekleme < 0) { bekleme = 0.8; C.kip.gec('yaya', { x: S.x + Math.cos(S.yon) * 2.4, z: S.z - Math.sin(S.yon) * 2.4, yon: S.yon }); } }
        else if (ISTER && KISALT && arac && h && D.adimSayisi && uz > 2500 && !M.adim()?.sure && !kisalan.has(a)) { birak(); kisalan.add(a); bekleme = 7; const y0 = uz; Promise.resolve(H.kisalt()).then((r) => { const S = C.kip.aktifAd === 'arazi' ? C.arazi.surus : window.__surus, h2 = H.durum()?.hedef; console.log(`[sür] yolu kısalt: ${r === false ? 'OLMADI' : 'oldu'} · ${(y0 / 1000).toFixed(1)} km → ${h2 ? Math.hypot(h2.x - S.x, h2.z - S.z).toFixed(0) : '?'} m · ${D.ham}`); if (r === false) { const t = (kisaDene[a] = (kisaDene[a] ?? 0) + 1); if (t < 3) kisalan.delete(a); else sorun.push('yol kısalmadı: ' + D.ham); } foto('kisaldi'); }); }
        else if (ISTER && KISALT && arac && kisalan.has(a) && bekleme > 0) birak();
        else if (arac && SUR && !arazide) { if (h) surus(h, dt); else birak(); }
        else if (h && (a !== isinA || (ISTER && oyunSn - isinT > 14 && isinN < 4)) && uz > (h.kisi ? 3 : 6) && bekleme < 0) { isinN = a === isinA ? isinN + 1 : 0; isinT = oyunSn; isinA = a; bekleme = 0.6; if (arazide) { const p = C.yolAgi.enYakinYol(h.x, h.z, 60) ?? h; C.koyler?.hazirla?.(h.x, h.z); C.arazi.konumla(p.x, p.z, S.yon); } else H.isinlan(h.kisi && !arac ? 2.2 : 0); setTimeout(() => { if (kez('var' + D.ham)) foto('vardi-' + D.ham.slice(0, 24)); }, 900); }
        if (kez('acilis')) foto('acilis');
      }
      requestAnimationFrame(adim);
    };
    adim();
  });
}
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  t = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: [...(process.env.UZAK ? ['--enable-unsafe-swiftshader'] : []), '--ignore-gpu-blocklist'] });
  const s = await (await t.newContext(MOBIL ? { viewport: { width: 860, height: 400 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 720 } })).newPage(), hatalar = new Map(), istege = new Map(); // istege: hikâyeden önce de olmayan isteğe bağlı dosyalar (veri/…/duzen/*.json): uyarı
  const hata = (tur, y) => { const a = `${tur}: ${y}`.slice(0, 400); hatalar.set(a, (hatalar.get(a) ?? 0) + 1); }; s.on('pageerror', (e) => hata('sayfa hatası', (e.stack ?? e.message).split('\n').slice(0, 3).join(' | '))); s.on('console', (m) => { if (/^\[sür\]/.test(m.text())) console.log('   ', m.text()); if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) hata('konsol', m.text()); if (m.type() === 'warning' && /hikâye|konuşma/.test(m.text())) hata('uyarı', m.text()); }); s.on('response', (r) => { if (r.status() < 400) return; const u = new URL(r.url()), y = u.pathname + (r.status() === 404 ? '' : ` (${r.status()})`); if (/favicon|\/duzen\/[^/]+\.json$/.test(u.pathname)) istege.set(y, (istege.get(y) ?? 0) + 1); else hata('dosya yok', y); }); s.on('requestfailed', (r) => { if (!/ERR_ABORTED/.test(r.failure()?.errorText ?? '')) hata('istek düştü', `${new URL(r.url()).pathname} ${r.failure()?.errorText}`); });
  await s.addInitScript(([g, H]) => { if (sessionStorage.getItem('hikayeDene')) return; sessionStorage.setItem('hikayeDene', '1'); localStorage.clear(); if (g !== 'sedan') { localStorage.setItem('agrida_garaj_v2', JSON.stringify({ tur: g, renk: '#a83232', plaka: '04 AGR 04' })); } if (H) localStorage.setItem('agrida_hikaye_v1', JSON.stringify(H)); }, [GARAJ, HAZIR]);
  await s.exposeFunction('__hikayeFoto', async (ad) => { if (!process.env.FOTO) return; try { await s.screenshot({ path: path.join(CIK, `${String(++fotoNo).padStart(2, '0')}-${ad.replace(/[^\p{L}\p{N}-]+/gu, '_')}.jpg`), type: 'jpeg', quality: 82 }); } catch {} });
  const git = async (i) => { await s.goto(`http://localhost:${PORT}/?${i === 'dogubayazit' ? '' : `ilce=${i}&`}hikaye&saat=12${GOREV ? '' : '&hava=acik&mevsim=yaz'}${MOBIL ? '&mobil' : '&kalite=dusuk'}`); await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '') && window.__ctx && window.__surus, null, { timeout: 90000 * YAVAS, polling: 250 }); };
  const basla = async () => { const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {}); return s.waitForFunction(() => window.__hikaye?.motor && window.__hikaye.durum(), null, { timeout: 30000 * YAVAS, polling: 200 }).then(() => true, () => false); };
  await git(ilce);
  if (process.env.FOTO && !GOREV) { // giriş kartı deneme tarayıcısında atlanır: ayrıca açılıp çekilir
    await s.evaluate(async (i) => { const m = await import(new URL('./giris.js', location.href).href); m.girisGoster(i, () => {}); }, ilce).catch((e) => ol('giriş kartı', false, e.message)); await bekle(900); for (let i = 0; i < 4; i++) { await s.screenshot({ path: path.join(CIK, `00-giris-${i}.jpg`), type: 'jpeg', quality: 82 }).catch(() => {}); await s.keyboard.press('Enter'); await bekle(700); } await s.evaluate(() => document.getElementById('girisPerde')?.remove());
  }
  if (GARAJ !== 'sedan') await s.evaluate((g) => { window.__ctx.ekonomi.kazan(200000, 'deneme'); window.__ctx.ekonomi.satinAl(g); window.__garaj.aracUygula(g); }, GARAJ); const para0 = await s.evaluate(() => window.__ctx.ekonomi.para());
  const kuruldu = await basla(); ol('hikâye başladı', kuruldu);
  if (kuruldu) {
    if (!GOREV) { const b = await s.evaluate(() => { const C = window.__ctx, k = C.kip.konum(), S = window.__surus; return { kip: C.kip.aktifAd, uz: +Math.hypot(k.x - S.x, k.z - S.z).toFixed(1), yazi: window.__hikaye.durum().yazi, tur: C.d.araba.tur, bina: C.d.dizin.icinde(k.x, k.z), engel: !!C.zemin.engelMi?.(k.x, k.z), ekran: !!C.ekranHikaye }; });
    ol('oyuncu yaya, arabanın yanında', b.kip === 'yaya' && b.uz > 2.2 && b.uz < 14 && !b.bina && !b.engel, JSON.stringify(b)); ol('dayının arabası', b.tur === 'sedan', b.tur); }
    await bekle(2500 * Math.min(4, YAVAS)); const yuk = await s.evaluate(() => { let cizim = 0, ucgen = 0; window.__ctx.sahne.traverse((o) => { if (!o.isMesh || !o.visible) return; let q = o, benim = false, gor = true; while (q) { if (/^hikaye/.test(q.name)) benim = true; if (!q.visible) gor = false; q = q.parent; } if (!benim || !gor) return; const n = o.isInstancedMesh ? o.count : 1; if (!n) return; cizim++; ucgen += ((o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3) * n; }); return { cizim, ucgen: Math.round(ucgen), kisi: window.__hikaye.kisiler.gorunen() }; });
    if (!GOREV) ol('kişi göründü', yuk.kisi.some((k) => k.gor > 0), JSON.stringify(yuk.kisi).slice(0, 240)); ol('ek yük: en çok 6 çizim, kişi başına 5 bin üçgen', yuk.cizim <= 6 && yuk.ucgen <= 5000 * Math.max(1, yuk.kisi.length) + 600, `${yuk.cizim} çizim, ${yuk.ucgen} üçgen`);
    let r, simdi = ilce; const topla = [];
    for (let i = 0; i < 4; i++) { // görev başka ilçede sürüyorsa sayfa o ilçeyle açılır (oyunda ilçe kapısından geçilir)
      await s.evaluate(`window.__surucuKur = ${surucuKur}`); r = await s.evaluate(oyuncu, { SUR, SECIM, DK: DK * Math.min(3, YAVAS), MOBIL, ISTER, ARAC, KISALT, ILCE: simdi }); topla.push(...r.G);
      if (!/^ilçe:/.test(r.neden)) break; simdi = r.neden.slice(5); topla.push({ sn: 0, ad: '---', adim: '', kip: simdi, yazi: 'ilçe değişti, sayfa yeniden açıldı' }); await git(simdi); if (!(await basla())) { ol('ilçe değişince hikâye sürdü', false, simdi); break; }
    }
    r.G = topla;
    for (const g of r.G) console.log(`  ${String(g.sn).padStart(6)} sn · ${g.ad} ${g.adim} [${g.kip}] ${g.yazi}`);
    const beklenen = GOREV ? Object.entries(r.kayit.bitti).filter(([id]) => !HAZIR.bitti[id]).reduce((n, [, q]) => n + q.odul, 0) : 770; if (GOREV) console.log('  biten: ' + Object.keys(r.kayit.bitti).filter((id) => !HAZIR.bitti[id]).join(', '));
    ol(GOREV ? `görevler bitti (${ISTER.length})` : 'üç görev bitti', r.neden === 'bitti', r.neden); for (const y of r.sorun) ol('ekran', false, y); ol(`ödül ${beklenen} ₺`, r.para - para0 === beklenen, `${r.para - para0} ₺`); ol('kendi arabası geri geldi', r.tur === GARAJ, r.tur);
    const f = r.fps; console.log(`  FPS: ortanca ${f[f.length >> 1]?.toFixed(0)}, en düşük %5 ${f[Math.floor(f.length * 0.05)]?.toFixed(0)} · ${r.kare} kare, ${r.sn.toFixed(0)} sn · bayrak ${JSON.stringify(r.kayit.bayrak)}`);
    // sayfa yeniden açılınca ödül yinelenmez, önsöz yeniden başlamaz
    await s.reload(); await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '') && window.__hikaye, null, { timeout: 90000 * YAVAS, polling: 250 }); const b2 = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await b2.count()) await b2.click({ force: true }).catch(() => {});
    await s.waitForFunction(() => window.__hikaye?.motor, null, { timeout: 30000 * YAVAS, polling: 200 }).catch(() => {}); await bekle(2000); const y = await s.evaluate(() => ({ bitti: Object.keys(window.__hikaye.motor?.kayit().bitti ?? {}), etkin: window.__hikaye.motor?.kayit().etkin?.id ?? null, para: window.__ctx.ekonomi.para() })); ol('yeniden açılınca kayıt duruyor', y.bitti.length >= 3 && !/^onsoz/.test(y.etkin ?? '') && y.para === r.para, JSON.stringify(y));
  }
  if (istege.size) console.log(`uyarı  isteğe bağlı ${istege.size} dosya yok (hikâyeden önce de yoktu): ${[...istege.keys()].join(' ')}`);
  for (const [y, n] of hatalar) ol('konsol', false, `${n}× ${y}`);
} catch (e) { ol('deneme', false, e.message.slice(0, 400)); } finally { await t?.close().catch(() => {}); su.kill(); }
console.log(kotu ? `${ilce}: ${kotu} sorun` : `${ilce}: hepsi tamam`); process.exit(kotu ? 1 : 0);
