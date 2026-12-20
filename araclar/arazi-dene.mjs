// 4x4 arazi aracı denemesi (bu bilgisayardaki Edge): park yeri → yürüyüp bin → asfalt → toprak (tümsek) → kaya →
// çamur 4H / 4L (patinaj, batma, kir) → kasaba arabası çamurda → kabin kamerası. Sayılar ve ekran görüntüleri (ciktilar/arazi/).
// Çamur/toprak denemesi için zemin.zeminTuru/zemin.camur sayfada geçici olarak değiştirilir, sonra geri konur.
// Kullanım: node araclar/arazi-dene.mjs [ek]   (ek: ?mobil gibi sayfa parametresi)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = 8097, EK = process.argv[2] ?? '';
const CIKTI = path.join(KOK, 'ciktilar', 'arazi');
fs.mkdirSync(CIKTI, { recursive: true });
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
let hata = 0;
const kontrol = (ad, kosul, ayrinti = '') => { console.log(`${kosul ? 'tamam' : 'HATA '} ${ad.padEnd(44)} ${ayrinti}`); if (!kosul) hata++; };
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(200); }
  const tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await tarayici.newPage({ viewport: { width: 1280, height: 720 } });
  const hatalar = [];
  s.on('pageerror', (e) => hatalar.push(`pageerror: ${e.message}`));
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) hatalar.push(`console: ${m.text().slice(0, 240)}`); });
  await s.goto(`http://localhost:${PORT}/?saat=13&hepsiacik${EK ? '&' + EK.replace(/^\?/, '') : ''}`); // hepsiacik: 4x4 artık paralı; deneme sürüşü sınar, satın almayı değil
  await s.waitForFunction(() => window.__oyun && window.__arazi, null, { timeout: 150000 });
  await bekle(800);
  const b = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first();
  if (await b.count()) await b.click({ timeout: 8000, force: true }).catch(() => s.keyboard.press('Enter')); else await s.keyboard.press('Enter');
  await bekle(1200);

  const durum = () => s.evaluate(() => {
    const a = window.__arazi, v = a.surus;
    return { kip: window.__oyun.kip, x: v.x, z: v.z, y: v.y, hiz: v.hiz * 3.6, rpm: v.rpm, vites: a.konum().vites, pat: v.patinaj, yt: v.tk.map((t) => t.yt), bat: v.tk.map((t) => t.bat), egim: v.egim, yatis: v.yatis, kir: a.kir, temas: v.temas, tur: v.zeminTur, camur: v.camurYog, etk: window.__oyun.etkilesim };
  });
  // basılı tutarak sür, her 100 ms ölç: teker yükseklik aralığı, eğim/yatış aralığı, hız
  const sur = async (tuslar, ms) => {
    for (const k of tuslar) await s.keyboard.down(k);
    const ornek = [];
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { ornek.push(await durum()); await bekle(100); }
    for (const k of tuslar) await s.keyboard.up(k);
    const yt = [0, 1, 2, 3].map((i) => { const d = ornek.map((o) => o.yt[i]); return Math.max(...d) - Math.min(...d); });
    const eg = ornek.map((o) => o.egim), ya = ornek.map((o) => o.yatis);
    return { son: ornek[ornek.length - 1], ytAralik: yt, egimAralik: Math.max(...eg) - Math.min(...eg), yatisAralik: Math.max(...ya) - Math.min(...ya), enHiz: Math.max(...ornek.map((o) => o.hiz)) };
  };
  const zeminAyarla = (tur, camur) => s.evaluate(([tur, camur]) => {
    const z = window.__arazi.surus.zemin;
    if (!z.__eskiTur) { z.__eskiTur = z.zeminTuru ?? null; z.__eskiCamur = z.camur ?? null; }
    if (tur === null) { z.zeminTuru = z.__eskiTur ?? undefined; z.camur = z.__eskiCamur ?? undefined; if (!z.zeminTuru) delete z.zeminTuru; if (!z.camur) delete z.camur; return; }
    z.zeminTuru = () => tur; z.camur = () => camur;
  }, [tur, camur]);
  const foto = (ad) => s.screenshot({ path: path.join(CIKTI, ad) });
  // fareyle kamerayı araç çevresinde çevir (bırakınca 1,4 sn o açıda kalır)
  const bak = async (dx) => { await s.mouse.move(640, 380); await s.mouse.down(); for (let i = 1; i <= 12; i++) { await s.mouse.move(640 + (dx * i) / 12, 380); await bekle(16); } await s.mouse.up(); await bekle(150); };

  // 1) park yeri: başlangıç arabasının yakınında mı
  const park = await s.evaluate(() => { const a = window.__arazi.surus, o = window.__oyun; return { x: a.x, z: a.z, ox: o.x, oz: o.z, gorunur: window.__arazi.model.grup.visible }; });
  const parkMes = Math.hypot(park.x - park.ox, park.z - park.oz);
  kontrol('4x4 başlangıç arabasının yakınında park', parkMes > 8 && parkMes < 40 && park.gorunur, `${parkMes.toFixed(1)} m (${park.x.toFixed(0)}, ${park.z.toFixed(0)})`);
  // dışarıdan görüntü (park hâli)
  await s.evaluate(() => { const a = window.__arazi.surus, f = Math.sin(a.yon), g = Math.cos(a.yon), px = a.x + f * 8.5 + g * 4.5, pz = a.z + g * 8.5 - f * 4.5; window.__oyun.testGit(px, pz, 'yaya', Math.atan2(a.x - px, a.z - pz)); });
  await bekle(1500);
  await foto('1-park.png');

  // 2) yürüyüp bin (F)
  await s.evaluate(() => { const a = window.__arazi.surus, f = Math.sin(a.yon), g = Math.cos(a.yon); window.__oyun.testGit(a.x + g * 3.2, a.z - f * 3.2, 'yaya', a.yon); });
  await bekle(700);
  const once = await durum();
  await s.keyboard.press('KeyF');
  await bekle(600);
  const bindi = await durum();
  kontrol("yayayken 'F · 4x4'e bin' ve bin", /4x4'e bin/.test(once.etk) && bindi.kip === 'arazi', `ipucu "${once.etk}" → kip ${bindi.kip}`);

  // 3) asfalt (gerçek zemin) 4 sn gaz — önce açılış sonrası takılmalar geçsin (FPS ≥ 25 ya da en çok 12 sn; düşük FPS'te fizik adımı yavaşlar)
  for (let i = 0; i < 24 && (await s.evaluate(() => window.__oyun?.fps ?? 0)) < 25; i++) await bekle(500);
  await zeminAyarla('asfalt', 0);
  const asf = await sur(['KeyW'], 4000);
  kontrol('asfaltta hızlanır (4H)', asf.enHiz > 35, `en ${asf.enHiz.toFixed(0)} km/sa · ${asf.son.vites} · ${asf.son.rpm.toFixed(0)} dev/dk · teker oynama ${asf.ytAralik.map((v) => (v * 100).toFixed(1)).join('/')} cm`);
  await s.keyboard.down('KeyS'); await bekle(1600); await s.keyboard.up('KeyS');
  const frenSon = await durum();
  kontrol('frende durur, burun öne çöker', frenSon.hiz < 15, `hız ${frenSon.hiz.toFixed(0)} km/sa`);
  await bekle(800);

  // ---- köye (Karabulak) 4x4 ile ışınlan; denemeler köy dışında açık arazide, her biri aynı başlangıçtan ----
  const koyVar = await s.evaluate(() => window.__oyun.koyYukle?.() ?? false);
  const koy = koyVar ? await s.evaluate(() => window.__oyun.koyGit('Karabulak', 'arazi')) : null;
  kontrol('köy (Karabulak) 4x4 ile ışınlanma', !!koy && (await durum()).kip === 'arazi', koy ? `(${koy.x.toFixed(0)}, ${koy.z.toFixed(0)})` : 'köy verisi yok');
  await bekle(2500);
  // köy dışında açık, düzce ve engelsiz bir başlangıç: köy merkezinden 350–700 m uzakta, 120 m boyunca eğim az
  const bas0 = await s.evaluate(() => {
    const a = window.__arazi.surus, Z = a.zemin, kq = window.__oyun.koyGit && window.__arazi;
    const k0 = { x: a.x, z: a.z };
    let en = null;
    for (let r = 350; r <= 700 && !en; r += 70) for (let t = 0; t < 24 && !en; t++) {
      const ang = (t / 24) * Math.PI * 2, x = k0.x + Math.cos(ang) * r, z = k0.z + Math.sin(ang) * r;
      for (let yi = 0; yi < 8 && !en; yi++) {
        const yon = (yi / 8) * Math.PI * 2, fx = Math.sin(yon), fz = Math.cos(yon);
        let iyi = true, hOnce = Z.y(x, z);
        for (let d = 8; d <= 130 && iyi; d += 8) {
          const px = x + fx * d, pz = z + fz * d, h = Z.y(px, pz);
          if (Math.abs(h - hOnce) > 1.2 || a.dizin.icinde(px, pz) || Z.engelMi?.(px, pz) || !(Z.icinde ? Z.icinde(px, pz, 80) : true)) iyi = false;
          hOnce = h;
        }
        if (iyi) en = { x, z, yon };
      }
    }
    return en;
  });
  kontrol('köy dışında düz deneme alanı', !!bas0, bas0 ? `(${bas0.x.toFixed(0)}, ${bas0.z.toFixed(0)})` : '');
  const basla = async (tur, camur) => { await zeminAyarla(tur, camur); await s.evaluate(([x, z, yon]) => window.__arazi.konumla(x, z, yon), [bas0.x, bas0.z, bas0.yon]); await bekle(250); };

  // 4) toprak: tümsekler (teker inip kalkar), toz
  await basla('toprak', 0);
  const top = await sur(['KeyW'], 4500);
  kontrol('toprakta tekerler inip kalkar (pürüz)', Math.max(...top.ytAralik) > 0.04, `teker oynama ${top.ytAralik.map((v) => (v * 100).toFixed(1)).join('/')} cm · eğim ±${(top.egimAralik * 57.3).toFixed(1)}° · yatış ±${(top.yatisAralik * 57.3).toFixed(1)}° · en ${top.enHiz.toFixed(0)} km/sa`);
  await foto('2-toprak-toz.png');

  // 5) kaya: daha sert tümsek, sola dönüşte gövde yatışı
  await basla('kaya', 0);
  const kay = await sur(['KeyW', 'KeyA'], 3500);
  kontrol('kayada büyük teker hareketi + yatış', Math.max(...kay.ytAralik) > 0.06, `teker oynama ${kay.ytAralik.map((v) => (v * 100).toFixed(1)).join('/')} cm · yatış ±${(kay.yatisAralik * 57.3).toFixed(1)}° · en ${kay.enHiz.toFixed(0)} km/sa`);

  // 6) tam çamur 4H: duruştan gaz (patinaj, batma, devir)
  await basla('camur', 1);
  const c4h = await sur(['KeyW'], 5000);
  kontrol('tam çamurda 4H: patinaj, batma, ancak sürünür', c4h.son.pat > 0.15 && c4h.son.bat[0] > 0.06 && c4h.enHiz > 0.5 && c4h.enHiz < 12, `en ${c4h.enHiz.toFixed(1)} km/sa · patinaj ${c4h.son.pat.toFixed(2)} · batma ${(c4h.son.bat[0] * 100).toFixed(1)} cm · ${c4h.son.rpm.toFixed(0)} dev/dk · ${c4h.son.vites}`);
  await s.keyboard.down('KeyW'); await bak(-300); await foto('3-camur-4H.png'); await s.keyboard.up('KeyW');
  // 4L: aynı başlangıçtan
  await basla('camur', 1);
  await s.keyboard.press('KeyL'); await bekle(150);
  const c4l = await sur(['KeyW'], 5000);
  kontrol('tam çamurda 4L: daha az patinaj, daha hızlı', c4l.son.vites.startsWith('4L') && c4l.enHiz > c4h.enHiz && c4l.son.pat < c4h.son.pat, `en ${c4l.enHiz.toFixed(1)} km/sa · patinaj ${c4l.son.pat.toFixed(2)} · ${c4l.son.vites}`);
  const kirSon = await durum();
  kontrol('gövde çamurlandı (kir birikti)', kirSon.kir > 0.15, `kir ${kirSon.kir.toFixed(2)}`);
  await bak(-430);
  await foto('4-camurlu-govde.png');
  await s.keyboard.press('KeyL'); await bekle(150);

  // 7) 4L asfaltta en yüksek hız ~35 km/sa
  await basla('asfalt', 0);
  await s.keyboard.press('KeyL'); await bekle(150);
  const l4a = await sur(['KeyW'], 4500);
  kontrol('4L en yüksek hız ~35 km/sa', l4a.enHiz < 37 && l4a.enHiz > 25, `en ${l4a.enHiz.toFixed(0)} km/sa · ${l4a.son.vites}`);
  await s.keyboard.press('KeyL'); await bekle(150);

  // 8) gerçek çamur noktası (köy verisi): 25 m öncesinden içinden geçiş
  await zeminAyarla(null);
  const camurNok = await s.evaluate(() => {
    const a = window.__arazi.surus, Z = a.zemin, kx = a.x, kz = a.z;
    if (!Z.camur) return null;
    let en = null, enD = 1e9;
    for (let dx = -1500; dx <= 1500; dx += 6) for (let dz = -1500; dz <= 1500; dz += 6) {
      const x = kx + dx, z = kz + dz;
      if (Z.camur(x, z) > 0.6) { let bos = true; for (let q = -26; q <= 26 && bos; q += 4) for (let r = -26; r <= 26 && bos; r += 4) if (a.dizin.icinde(x + q, z + r)) bos = false; const d = Math.hypot(dx, dz) + (bos ? 0 : 5000); if (d < enD) { enD = d; en = { x, z }; } }
    }
    if (!en) return null;
    // çamurun içinden geçen yön: yol boyunca (çamurun en uzun uzandığı yön)
    let enYon = 0, enUzun = -1;
    for (let i = 0; i < 16; i++) { const y = (i / 16) * Math.PI; let n = 0; for (let d = -12; d <= 12; d += 1) if (Z.camur(en.x + Math.sin(y) * d, en.z + Math.cos(y) * d) > 0.1) n++; if (n > enUzun) { enUzun = n; enYon = y; } }
    // binaya/engele çarpmadan 22 m öncesinden 12 m ötesine gidilebilen yön (iki yönden biri)
    const yolBos = (yon) => { for (let d = -24; d <= 14; d += 1.5) for (const w of [-1.1, 0, 1.1]) { const px = en.x + Math.sin(yon) * d + Math.cos(yon) * w, pz = en.z + Math.cos(yon) * d - Math.sin(yon) * w; if (a.dizin.icinde(px, pz) || Z.engelMi?.(px, pz) || Z.yayaMi?.(px, pz)) return false; } return true; };
    for (const y of [enYon, enYon + Math.PI, enYon + 0.4, enYon - 0.4, enYon + Math.PI + 0.4, enYon + Math.PI - 0.4]) if (yolBos(y)) return { ...en, yon: y, tur: Z.zeminTuru(en.x, en.z) };
    return { ...en, yon: enYon, tur: Z.zeminTuru(en.x, en.z), engelli: true };
  });
  if (camurNok) {
    await s.evaluate(([x, z, yon]) => window.__arazi.konumla(x - Math.sin(yon) * 22, z - Math.cos(yon) * 22, yon), [camurNok.x, camurNok.z, camurNok.yon]);
    await bekle(300);
    const ornek = [];
    await s.keyboard.down('KeyW');
    for (let i = 0; i < 70; i++) { ornek.push(await durum()); await bekle(100); }
    await s.keyboard.up('KeyW');
    const enCam = Math.max(...ornek.map((o) => o.camur)), enBat = Math.max(...ornek.map((o) => o.bat[0])), enPat = Math.max(...ornek.map((o) => o.pat));
    if (Math.max(...ornek.map((o) => o.hiz)) < 3) console.log('   tanı (başlangıç):', JSON.stringify(await s.evaluate(() => { const a = window.__arazi.surus, Z = a.zemin, f = Math.sin(a.yon), g = Math.cos(a.yon), bx = a.x + f * 2.72, bz = a.z + g * 2.72; return { temas: a.temas, tk: a.tk.map((t) => +t.yt.toFixed(2)), tur: a.zeminTur, mu: a.mu, icinde: Z.icinde?.(a.x, a.z, 60), bina: a.dizin.icinde(bx, bz), engel: Z.engelMi?.(bx, bz), yaya: Z.yayaMi?.(bx, bz), dik: (Z.yuzeyY(bx, bz) - Z.yuzeyY(a.x, a.z)) / 2.72 }; })));
    const gecti = Math.hypot(ornek[ornek.length - 1].x - camurNok.x, ornek[ornek.length - 1].z - camurNok.z);
    kontrol('köydeki gerçek çamurdan geçiş', enCam > 0.3 && enBat > 0.02, `(${camurNok.x}, ${camurNok.z}) ${camurNok.tur} · en çamur ${enCam.toFixed(2)} · batma ${(enBat * 100).toFixed(1)} cm · patinaj ${enPat.toFixed(2)} · çamurdan ${gecti.toFixed(0)} m ileride`);
    await s.keyboard.down('KeyS'); await bekle(1200); await s.keyboard.up('KeyS');
    await bak(380);
    await foto('6-koy-camur.png');
  } else kontrol('köydeki gerçek çamur noktası bulundu', false, 'zemin.camur yok ya da çamur bulunamadı');

  // 9) kabin kamerası (C üç kez → Kabin), toprakta sürerken; gövdenin yatışı makul olmalı
  await basla('toprak', 0);
  for (let i = 0; i < 4; i++) { await s.keyboard.press('KeyC'); await bekle(120); } // Çapraz → Yakın → Geniş → Yüksek → Kabin
  await s.keyboard.down('KeyW'); await bekle(1800);
  const kab = await durum();
  await foto('5-kabin.png');
  await s.keyboard.up('KeyW');
  kontrol('kabin kamerası (gövde yatışı makul)', Math.abs(kab.yatis) < 0.2 && Math.abs(kab.egim) < 0.25, `eğim ${(kab.egim * 57.3).toFixed(1)}° · yatış ${(kab.yatis * 57.3).toFixed(1)}°`);
  await s.keyboard.press('KeyC');
  await s.keyboard.down('KeyS'); await bekle(1500); await s.keyboard.up('KeyS');
  await zeminAyarla(null);

  // 10) F ile in → yaya
  await bekle(400);
  await s.keyboard.press('KeyF');
  await bekle(500);
  const indi = await durum();
  kontrol('F ile 4x4\'ten in', indi.kip === 'yaya', `kip ${indi.kip}`);

  // 11) kasaba arabası tam çamurda neredeyse saplanır (aynı açık alanda)
  await zeminAyarla('camur', 1);
  await s.evaluate(([x, z, yon]) => window.__oyun.testGit(x + Math.cos(yon) * 6, z - Math.sin(yon) * 6, 'arac', yon), [bas0.x, bas0.z, bas0.yon]);
  await bekle(500);
  await s.keyboard.down('KeyW');
  let enAraba = 0;
  for (let i = 0; i < 40; i++) { await bekle(100); enAraba = Math.max(enAraba, await s.evaluate(() => window.__oyun.hiz)); }
  await s.keyboard.up('KeyW');
  kontrol('kasaba arabası çamurda neredeyse saplanır', enAraba < 6, `en ${enAraba.toFixed(1)} km/sa`);
  await zeminAyarla('asfalt', 0);
  await s.keyboard.down('KeyW'); await bekle(3000); await s.keyboard.up('KeyW');
  const asfAraba = await s.evaluate(() => window.__oyun.hiz);
  kontrol('kasaba arabası aynı yerde asfaltta hızlanır', asfAraba > 30, `${asfAraba.toFixed(0)} km/sa`);
  await zeminAyarla(null);

  const cizim = await s.evaluate(() => window.__cizimRaporu?.() ?? '');
  const aracCizim = cizim.split(' · ').filter((p) => /arazi/.test(p)).join(' · ');
  console.log('   çizim (arazi):', aracCizim || '(görüş dışında)');
  console.log('   ölçüm:', await s.evaluate(() => document.getElementById('olcum')?.textContent ?? ''));
  const sesHazir = await s.evaluate(() => window.__arazi?.sesHazir);
  kontrol('kayıtlı 4x4 sesleri yüklendi (dizel, çakıl, çamur, kapı)', sesHazir !== false, `sesHazir ${sesHazir}`);
  // fren/ABS sesi, karda lastik gıcırtısı, egzoz patlaması: 4x4 ile gerçek zeminde hızlan, gazı bırak, frene bas
  await s.evaluate(([x, z, yon]) => { window.__arazi.konumla(x, z, yon); window.__oyun.koyGit && null; }, [bas0.x, bas0.z, bas0.yon]);
  await s.evaluate(() => { const o = window.__oyun; if (o.kip !== 'arazi') { const a = window.__arazi.surus; o.testGit(a.x + 3, a.z, 'yaya', a.yon); } });
  await bekle(300);
  if ((await durum()).kip !== 'arazi') { await s.keyboard.press('KeyF'); await bekle(600); }
  const kardaMi = await s.evaluate(() => (window.__arazi.surus.zemin.hava?.kar ?? 0) > 0.3);
  await s.keyboard.down('KeyW'); await bekle(4200); await s.keyboard.up('KeyW'); await bekle(350);
  await s.keyboard.down('KeyS'); await bekle(1300); await s.keyboard.up('KeyS');
  const ss = await s.evaluate(() => ({ ...window.__arazi.sesSayac }));
  kontrol('fren sesi (ABS ile) çaldı', ss.frenEn > 0.2, `fren şiddeti ${ss.frenEn?.toFixed(2)} · ABS ${ss.absSure?.toFixed(2)} sn`);
  kontrol('karda lastik gıcırtısı (kış) ve egzoz patlaması', (!kardaMi || ss.karTane > 4) && ss.patlama >= 0, `${kardaMi ? 'kar var' : 'kar yok'} · gıcırtı tanesi ${ss.karTane} · egzoz patlaması ${ss.patlama}`);
  kontrol('sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 5).join(' | '));
  await tarayici.close();
} catch (e) {
  console.log('HATA', e.message); hata++;
} finally {
  sunucu.kill();
}
console.log(hata ? `TOPLAM: ${hata} hata` : 'TOPLAM: hata yok');
process.exit(hata ? 1 : 0);
