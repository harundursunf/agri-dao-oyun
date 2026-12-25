// İş noktaları denemesi (omurga işi 4): kayıt defteri, kilit cümlesi, tahta görüntüsü, telefon İşler ve harita.
// Kullanım: node araclar/is-noktasi-dene.mjs [ad ...]   ad: sayim kilit koy kasaba telefon harita (boşsa hepsi)
//   MOBIL=1: ?mobil ile (telefon profili). Çıktı: ciktilar/is-noktasi/<ON>-<ad>.png ON varsayılan 'a'
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8263);
const ISTENEN = process.argv.slice(2), ister = (a) => !ISTENEN.length || ISTENEN.includes(a);
const MOBIL = !!process.env.MOBIL, ON = process.env.ON ?? (MOBIL ? 'm' : 'a');
const CIK = path.join(KOK, 'ciktilar/is-noktasi'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(process.env.PLAYWRIGHT ?? new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0;
const adim = (ok, ad, ek = '') => { if (!ok) hata++; console.log(ok ? '  ✓' : '  ✗', ad, ek); };
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  const tarayici = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: ['--ignore-gpu-blocklist'] });
  const baglam = await tarayici.newContext(MOBIL ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } });
  const s = await baglam.newPage();
  await s.addInitScript(() => { try { localStorage.clear(); } catch {} });
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon|404/.test(t)) { hata++; console.log('console', t.slice(0, 240)); } if (/iş tahtası|işler/i.test(t) && m.type() === 'warning') console.log('uyarı', t.slice(0, 200)); });
  await s.goto(`http://localhost:${PORT}/?saat=11&hava=acik&mevsim=yaz&hayatsiz${MOBIL ? '&mobil' : ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(2000);
  const IN = (f, ...a) => s.evaluate(([f, a]) => { const r = window.__isNoktalari[f](...a); return JSON.parse(JSON.stringify(r ?? null)); }, [f, a]);
  const git = async (x, z) => { await s.evaluate(([x, z]) => window.__oyun.testGit(x, z, 'yaya', 0), [x, z]); await bekle(1500); };
  const foto = async (ad) => { await s.screenshot({ path: path.join(CIK, `${ON}-${ad}.png`) }); console.log('→', `${ON}-${ad}.png`); };
  // köyler yüklenince kayıt defteri dolar
  await s.evaluate(() => window.__oyun.koyYukle?.());
  await s.waitForFunction(() => window.__koyler?.liste?.length > 0, null, { timeout: 120000 });
  await bekle(7000); // tarla ölçütü köy köy gelir (30 ms arayla)
  if (ister('sayim')) {
    console.log('--- sayım ---');
    const L = await IN('liste', -3950, -2880);
    const kasaba = L.filter((n) => n.tur === 'kasaba'), koy = L.filter((n) => n.tur === 'koy');
    adim(kasaba.length === 6, 'kasabada altı iş noktası (kış deposu, oto kurtarma dahil)', kasaba.map((n) => n.ad).join(', '));
    adim(koy.length >= 80, 'her köyde tahta kaydı', `${koy.length} köy`);
    const say = {}; for (const n of koy) for (const r of n.satirlar) say[r.is] = (say[r.is] ?? 0) + 1;
    console.log('  iş dağılımı', JSON.stringify(say));
    adim((say.yolcu ?? 0) === koy.length && (say.tasima ?? 0) > 20 && (say.tarla ?? 0) > 5 && say.av === 1, 'yolcu hepsinde, taşıma çok, tarla bazılarında, av bir köyde');
    console.log('  av köyü:', koy.find((n) => n.satirlar.some((r) => r.is === 'av'))?.ad, '| kış:', koy.filter((n) => n.satirlar.some((r) => r.is === 'kis')).map((n) => n.ad).join(', '));
  }
  if (ister('kilit')) {
    console.log('--- kilit cümlesi ---');
    const m = await s.evaluate(() => { const E = window.__meslek.ekonomi; return { once: E.isMesaji('tasima'), taksi: E.isMesaji('taksi'), cay: E.isMesaji('cay') }; });
    adim(/^Bu iş için kamyonet lazım\. Fiyatı 9\.000 ₺, 9\.000 ₺ daha biriktirmen gerek\.$/.test(m.once), 'kamyonet cümlesi', m.once);
    adim(m.taksi === null && m.cay === null, 'taksi ve çay kilitsiz');
    const m2 = await s.evaluate(() => { const E = window.__meslek.ekonomi; E.kazan(5600, 'deneme'); return E.isMesaji('tasima'); });
    adim(/Fiyatı 9\.000 ₺, 3\.400 ₺ daha biriktirmen gerek\./.test(m2), 'eksik para yazılır', m2);
  }
  // ---- köy tahtası: yer, görüntü, pano ----
  const KOY = process.env.KOY ?? 'Dostali';
  if (ister('koy')) {
    console.log('--- köy tahtası ---');
    const n = await s.evaluate((ad) => { const L = window.__isNoktalari.noktalar().find((q) => q.tur === 'koy' && q.ad === ad); return L ? { id: L.id, x: L.x, z: L.z, yon: L.yon } : null; }, KOY);
    adim(!!n, KOY + ' kaydı var', JSON.stringify(n));
    await git(n.x + Math.sin(n.yon) * 14, n.z + Math.cos(n.yon) * 14);
    await s.waitForFunction((id) => !!window.__isNoktalari.bul(id)?.nesne, n.id, { timeout: 60000 }).catch(() => {});
    await bekle(3000);
    const son = await s.evaluate((id) => { const q = window.__isNoktalari.bul(id); return { nesne: !!q.nesne, x: q.x, z: q.z, yon: q.yon }; }, n.id);
    adim(son.nesne, 'köy yüklenince tahta kuruldu', JSON.stringify(son));
    // kamera: tahtaya 14 m, göz hizasında, tahtaya bakar
    const kam = async (m, y, yanal = 0) => {
      const fx = Math.sin(son.yon), fz = Math.cos(son.yon);
      const cx = son.x + fx * m + fz * yanal, cz = son.z + fz * m - fx * yanal, zy = await s.evaluate(([x, z]) => window.__zemin.y(x, z), [cx, cz]);
      const hy = await s.evaluate(([x, z]) => window.__zemin.y(x, z), [son.x, son.z]);
      await s.evaluate(([x, y, z, hx, hy, hz]) => { const dx = hx - x, dy = hy - y, dz = hz - z, L = Math.hypot(dx, dy, dz) || 1; window.__oyun.fotoKamera(x, y, z, Math.atan2(dx, dz), Math.asin(dy / L)); }, [cx, zy + y, cz, son.x, hy + 2.4, son.z]);
      await bekle(2200);
    };
    const maliyet = await s.evaluate(() => { let tahta = 0, ucgen = 0, mesh = 0; window.__sahne.traverse((o) => { if (o.name?.startsWith('is_tahtasi_')) { tahta++; o.traverse((c) => { if (c.isMesh) { mesh++; ucgen += c.geometry.attributes.position.count / 3; } }); } }); return { tahta, mesh, ucgen }; });
    adim(maliyet.tahta > 0 && maliyet.mesh <= maliyet.tahta * 2 && maliyet.ucgen <= maliyet.tahta * 420, 'tahta başına ≤ 2 çizim, ≤ 420 üçgen', JSON.stringify(maliyet));
    await kam(16, 1.7); await foto('koy-uzak');
    await kam(5, 1.7); await foto('koy-yakin');
    await s.evaluate(() => window.__oyun.fotoKamera && 0);
  }
  // ---- kasaba noktaları (taksi, çay, minibüs, hal, kış deposu, oto kurtarma) ----
  const kamDon = async (n, m, y, yanal = 0) => {
    const fx = Math.sin(n.yon), fz = Math.cos(n.yon);
    const cx = n.x + fx * m + fz * yanal, cz = n.z + fz * m - fx * yanal;
    const [zy, hy] = await s.evaluate(([a, b, c, d]) => [window.__zemin.y(a, b), window.__zemin.y(c, d)], [cx, cz, n.x, n.z]);
    await s.evaluate(([x, y, z, hx, hy, hz]) => { const dx = hx - x, dy = hy - y, dz = hz - z, L = Math.hypot(dx, dy, dz) || 1; window.__oyun.fotoKamera(x, y, z, Math.atan2(dx, dz), Math.asin(dy / L)); }, [cx, zy + y, cz, n.x, hy + 2.6, n.z]);
    await bekle(2200);
  };
  if (ister('kasaba')) {
    console.log('--- kasaba noktaları ---');
    for (const id of ['taksi', 'cay', 'minibus', 'hal', 'kis', 'kurtarma']) {
      const n = await s.evaluate((id) => { const q = window.__isNoktalari.bul('kasaba:' + id); return q ? { x: q.x, z: q.z, yon: q.yon, nesne: !!q.nesne } : null; }, id);
      adim(n?.nesne, id + ' tahtası kurulu', JSON.stringify(n));
      if (!n) continue;
      await git(n.x + Math.sin(n.yon) * 10, n.z + Math.cos(n.yon) * 10); await bekle(2500);
      await kamDon(n, 9, 1.7); await s.screenshot({ path: path.join(CIK, ON + '-kasaba-' + id + '.png'), clip: { x: 160, y: 90, width: 960, height: 540 } }); console.log('→', ON + '-kasaba-' + id + '.png');
    }
  }
  // ---- pano: F ile açılır, kilit cümlesi, satın alınca Başla, işi başlatır ----
  if (ister('pano')) {
    console.log('--- pano ---');
    const panoMetin = () => s.evaluate(() => { const p = document.getElementById('isPano'); return p && p.style.display !== 'none' ? p.innerText : null; });
    const tahtaya = async (id, m = 3) => {
      const oku = () => s.evaluate((id) => { const q = window.__isNoktalari.bul(id); return { x: q.x, z: q.z, yon: q.yon, nesne: !!q.nesne }; }, id);
      let n = await oku(); await git(n.x + 25, n.z + 25);
      await s.waitForFunction((id) => !!window.__isNoktalari.bul(id)?.nesne, id, { timeout: 60000 }).catch(() => {});
      n = await oku(); await git(n.x + Math.sin(n.yon) * m, n.z + Math.cos(n.yon) * m); await bekle(2500);
    };
    const fAc = async () => { await s.keyboard.press('KeyF'); await bekle(500); };
    // köy: yolcu + taşıma (+ bazen tarla), hepsi kilitli
    const kid = await s.evaluate(() => window.__isNoktalari.noktalar().find((q) => q.tur === 'koy' && q.isler.includes('tarla') && q.isler.includes('tasima'))?.id);
    console.log('  köy:', kid);
    await tahtaya(kid); await fAc();
    let t = await panoMetin();
    adim(!!t, 'F ile pano açıldı'); console.log(t?.split('\n').slice(0, 14).join(' | '));
    adim(/Bu iş için kamyonet lazım\. Fiyatı 9\.000 ₺, [\d.]+ ₺ daha biriktirmen gerek\./.test(t ?? ''), 'taşıma kilit cümlesi panoda (eksik para bakiyeye göre)');
    adim(/Bu iş için traktör lazım/.test(t ?? '') && /Bu iş için köy minibüsü lazım/i.test(t ?? ''), 'tarla ve yolcu kilitli, araç adı yazılı');
    await s.screenshot({ path: path.join(CIK, ON + '-pano-kilit.png') }); console.log('→', ON + '-pano-kilit.png');
    await s.evaluate(() => { const E = window.__meslek.ekonomi; E.kazan(60000, 'deneme'); E.satinAl('kamyonet'); E.satinAl('traktor'); });
    await bekle(400); t = await panoMetin();
    adim(/Başla/.test(t ?? '') && !/Bu iş için kamyonet/.test(t ?? ''), 'kamyonet alınınca pano yenilendi (Başla görünür)');
    await s.screenshot({ path: path.join(CIK, ON + '-pano-acik.png') }); console.log('→', ON + '-pano-acik.png');
    await s.evaluate(() => document.querySelector('#isPano [data-bas="tasima"]').click()); await bekle(500);
    const tm = await s.evaluate(() => window.__meslek.tasima.durum());
    adim(tm.isAcik === true, 'Başla (taşıma) taşıma işlerini açtı', JSON.stringify({ isAcik: tm.isAcik }));
    adim((await panoMetin()) === null, 'başlatınca pano kapandı');
    await s.evaluate(() => document.querySelector('#isPano') && 0);
    // tarla
    await fAc(); await s.evaluate(() => document.querySelector('#isPano [data-bas="tarla"]')?.click()); await bekle(1200);
    const tr = await s.evaluate(() => ({ durum: window.__tarla?.durum?.(), bild: window.__bildirimler?.slice(-3) }));
    console.log('  tarla:', JSON.stringify(tr).slice(0, 300));
    // kasaba: taksi vardiyası
    await tahtaya('kasaba:taksi'); await fAc();
    t = await panoMetin(); adim(/Taksi/.test(t ?? '') && /Başla/.test(t ?? ''), 'taksi durağında pano, taksi işi açık'); console.log(t?.split('\n').slice(0, 8).join(' | '));
    const v0 = await s.evaluate(() => window.__meslek.taksi.durum().vardiya);
    await s.evaluate(() => document.querySelector('#isPano [data-bas="taksi"]').click()); await bekle(400);
    const v1 = await s.evaluate(() => window.__meslek.taksi.durum().vardiya);
    adim(v0 === false && v1 === true, 'taksi vardiyası başlangıçta kapalı, tahtadan açıldı', v0 + ' → ' + v1);
    // kasaba: hal → taşıma, minibüs → yolcu (minibüs yok: kilit)
    await tahtaya('kasaba:minibus'); await fAc(); t = await panoMetin();
    adim(/Bu iş için köy minibüsü lazım/i.test(t ?? ''), 'minibüs garajında kilit cümlesi', t?.split('\n').filter((x) => /Bu iş/.test(x)).join(''));
    await s.keyboard.press('KeyF'); await bekle(300);
  }
  // ---- telefon İşler ve harita ----
  if (ister('telefon') || ister('harita')) {
    console.log('--- telefon ve harita ---');
    await git(-3950, -2880); await bekle(1500);
    const telAc = async () => { await s.evaluate(() => (document.getElementById('telBtn') ?? [...document.querySelectorAll('button')].find((b) => /Telefon/.test(b.textContent)))?.click()); await bekle(800); };
    // iş yerleri bölümü (Kasaba kuryesi başlığına kadar): başlık, düğme, kartlar. textContent: büyük harf biçimi yazıyı değiştirmesin
    const isler = () => s.evaluate(() => { const e = document.getElementById('telIcerik'), yazi = (e?.textContent ?? '').split('Kasaba kuryesi')[0]; return {
      baslik: e?.querySelector('.telUstBar span')?.textContent ?? '', dugme: document.getElementById('isTumBtn')?.textContent ?? '', yazi, al: /İşi al(?!\.)/.test(yazi),
      kart: [...(e?.querySelectorAll('.isKart') ?? [])].map((k) => ({ ad: k.querySelector('b')?.textContent ?? '', yol: k.querySelector('[data-yol]')?.dataset.yol ?? null, harita: k.querySelector('[data-harita]')?.dataset.harita ?? null, yazi: k.textContent })) }; });
    await telAc();
    // 1) ilk açılış: yalnız yapabileceğin en yakın üç iş yeri
    const beklenen = await s.evaluate(() => { const O = window.__oyun, L = window.__isNoktalari.liste(O.x, O.z); return { n: L.length, yakin: L.filter((n) => n.satirlar.some((q) => q.acik && !q.yakinda)).sort((a, b) => a.uzaklik - b.uzaklik).slice(0, 3).map((n) => n.id), uzak: L.filter((n) => n.uzaklik > 60).map((n) => n.id) }; });
    const T1 = await isler();
    adim(/^Yakındaki işler$/.test(T1.baslik) && T1.dugme === `Hepsi (${beklenen.n})`, 'telefon İşler "Yakındaki işler" ile açılır, düğme bütün sayıyı yazar', `${T1.baslik} · ${T1.dugme}`);
    adim(beklenen.yakin.length > 0 && T1.kart.map((k) => k.yol).join() === beklenen.yakin.join(), 'yapılabilir en yakın üç iş yeri, yakından uzağa', `${T1.kart.map((k) => k.ad).join(', ')} · beklenen ${beklenen.yakin.join(', ')}`);
    adim(T1.kart.every((k) => k.yol && k.harita && !/Kilitli/.test(k.yazi)), 'yakındakilerde kilitli iş yok, her kartta yol tarifi ve harita düğmesi');
    adim(!T1.al, 'iş yerleri bölümünde "İşi al" düğmesi yok (iş iş yerinde alınır)');
    await s.screenshot({ path: path.join(CIK, ON + '-telefon.png') }); console.log('→', ON + '-telefon.png');
    // 2) "Yol tarifi": telefon kapanır, yol o iş yerine çizilir. Yanı başındaki iş yerine tarif hemen "vardın" der ve biter: 60 m'den uzaktaki denenir
    const yolId = beklenen.yakin.find((id) => beklenen.uzak.includes(id)) ?? beklenen.yakin.at(-1);
    await s.evaluate((id) => document.querySelector(`#telIcerik .isKart [data-yol="${id}"]`)?.click(), yolId); await bekle(1500);
    const yt = await s.evaluate((id) => { const n = window.__isNoktalari.noktalar().find((q) => q.id === id), h = window.__nav?.aktif?.() ? window.__nav.durum?.()?.hedef : null; return { kapali: getComputedStyle(document.getElementById('telefon')).display === 'none', fark: n && h ? Math.hypot(n.x - h.x, n.z - h.z) : null, ad: h?.ad ?? null }; }, yolId);
    adim(yt.kapali && yt.fark !== null && yt.fark < 1, '"Yol tarifi": telefon kapandı, yol o iş yerine açıldı', JSON.stringify(yt));
    await s.evaluate(() => window.__nav?.iptal?.()); await bekle(300);
    // 3) "Hepsi": altı kasaba noktası, köyler, kilit cümlesi ve gereken araç
    await telAc(); await s.evaluate(() => document.getElementById('isTumBtn')?.click()); await bekle(500);
    const T2 = await isler(), KASABA = ['Taksi durağı', 'Hal', 'Çay ocağı', 'Minibüs garajı', 'Kış deposu', 'Oto kurtarma'], yok = KASABA.filter((a) => !T2.kart.some((k) => /^kasaba:/.test(k.yol ?? '') && k.ad.startsWith(a)));
    adim(T2.baslik === 'Bütün iş yerleri' && T2.dugme === 'Yakındakiler', '"Hepsi" bütün iş yerlerine geçer', `${T2.baslik} · ${T2.dugme}`);
    adim(!yok.length, 'Hepsi: altı kasaba noktası listeli', yok.length ? 'eksik: ' + yok.join(', ') : '');
    adim(T2.kart.length === beklenen.n && T2.kart.length >= 90, 'Hepsi: köyler de listelendi', `${T2.kart.length} kart · beklenen ${beklenen.n}`);
    const mb = T2.kart.find((k) => k.yol === 'kasaba:minibus')?.yazi ?? '', ts = T2.kart.find((k) => k.ad.startsWith('Taksi durağı'))?.yazi ?? '';
    adim(/Kilitli: Bu iş için köy minibüsü lazım/i.test(mb) && /₺/.test(mb), 'kilitli iş: ücret, gereken araç ve kilit cümlesi', mb.slice(0, 160));
    adim(/Gereken: .*taksi/i.test(ts) && !/Kilitli/.test(ts), 'açık iş: gereken araç yazar, kilit yazmaz', ts.slice(0, 160));
    adim(!T2.al, 'Hepsi: "İşi al" düğmesi yok');
    await s.evaluate(() => document.getElementById('isTumBtn')?.click()); await bekle(400);
    const T3 = await isler(); adim(T3.baslik === 'Yakındaki işler' && T3.kart.length === T1.kart.length, '"Yakındakiler" kısa listeye döner', `${T3.kart.length} kart`);
    await s.evaluate(() => document.getElementById('isTumBtn')?.click()); await bekle(400);
    // haritada göster (hal)
    await s.evaluate(() => document.querySelector('#telIcerik [data-harita="kasaba:hal"]').click()); await bekle(1500);
    const hr = await s.evaluate(() => { const e = document.querySelector('#haritaSecim, .hrSecim'); return { acik: window.__harita?.gorunum?.(), kart: [...document.querySelectorAll('div')].map((d) => d.innerText).find((t) => /^Hal/.test(t ?? '')) ?? null }; });
    adim(!!hr.kart, 'Haritada göster: harita açıldı, Hal seçildi', (hr.kart ?? '').replace(/\n/g, ' | ').slice(0, 120));
    await s.screenshot({ path: path.join(CIK, ON + '-harita.png') }); console.log('→', ON + '-harita.png');
  }
  await tarayici.close();
} catch (e) { hata++; console.log('HATA', e.stack?.split('\n').slice(0, 4).join(' | ')); }
finally { sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
process.exit(hata ? 1 : 0);
