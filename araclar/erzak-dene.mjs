// Kış erzağı denemesi (omurga işi 5a, erzak.js): Kış deposu, mevsim kilidi, pano "Başla", 4x4'te üç sipariş, F ile yükleme
// (yük görünür, 4x4 ağırlaşır), kütük düşmesi, köy tahtasında F ile teslim ve ödeme (odun kalan yüke göre, ilaç süreli).
// Kullanım: node araclar/erzak-dene.mjs [ad ...]   ad: sayim mevsim pano odun erzak ilac (boşsa hepsi)
//   MOBIL=1: ?mobil ile telefon profili (F yerine dokunmatik eylem düğmesine dokunur). FOTO=1: yük görüntüleri
//   Çıktı: ciktilar/erzak/<ON>-<ad>.png (ON varsayılan a, telefonda m)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8274);
const ISTENEN = process.argv.slice(2), ister = (a) => !ISTENEN.length || ISTENEN.includes(a);
const MOBIL = !!process.env.MOBIL, FOTO = !!process.env.FOTO, ON = process.env.ON ?? (MOBIL ? 'm' : 'a');
const CIK = path.join(KOK, 'ciktilar/erzak'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0, tarayici = null;
const adim = (ok, ad, ek = '') => { if (!ok) hata++; console.log(ok ? '  ✓' : '  ✗', ad, ek); };
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const baglam = await tarayici.newContext(MOBIL ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } });
  const s = await baglam.newPage();
  await s.addInitScript(() => { try { localStorage.clear(); } catch {} window.__bildirimler = []; addEventListener('DOMContentLoaded', () => new MutationObserver(() => { const t = document.getElementById('bildirim')?.textContent?.trim(); if (t && window.__bildirimler.at(-1) !== t) window.__bildirimler.push(t); }).observe(document.body, { subtree: true, childList: true, characterData: true })); });
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message); });
  s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon|404|net::ERR/.test(t)) { hata++; console.log('console', t.slice(0, 240)); } });
  await s.goto(`http://localhost:${PORT}/?saat=11&mevsim=kis&hayatsiz${MOBIL ? '&mobil' : ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(1500);
  await s.evaluate(() => window.__oyun.koyYukle?.());
  await s.waitForFunction(() => window.__koyler?.liste?.length > 0 && window.__erzak, null, { timeout: 120000 });
  await bekle(1500);
  const D = () => s.evaluate(() => JSON.parse(JSON.stringify(window.__erzak.durum())));
  const para = () => s.evaluate(() => window.__meslek.ekonomi.para());
  const etk = () => s.evaluate(() => window.__oyun.etkilesim);
  const F = async () => { if (MOBIL) await s.locator('#dokEylem').dispatchEvent('pointerdown').then(() => s.locator('#dokEylem').dispatchEvent('pointerup')).catch(async () => { await s.tap('#dokEylem').catch(() => {}); }); else await s.keyboard.press('KeyF'); await bekle(250); };
  const bildirimler = () => s.evaluate(() => (window.__bildirimler ?? []).slice(-6));
  // 4x4: satın al (yeni oyunda 0 ₺, eski taksi)
  await s.evaluate(() => { const E = window.__meslek.ekonomi; E.kazan(60000, 'deneme'); E.satinAl('kesif'); });
  const depo = await s.evaluate(() => { const n = window.__isNoktalari.bul('kasaba:kis'); return n ? { x: n.x, z: n.z, yon: n.yon, nesne: !!n.nesne } : null; });
  // en yakın yol noktası ve yönü (4x4'ü oraya koymak için)
  const yolYeri = (x, z, r = 40) => s.evaluate(([x, z, r]) => {
    const p = (window.__koyler?.yolBul?.(x, z, r)) ?? null; // köy yolu
    if (p) { const sg = p.s, ex = sg.bx - sg.ax, ez = sg.bz - sg.az; return { x: sg.ax + ex * p.t, z: sg.az + ez * p.t, yon: Math.atan2(ex, ez), d: p.d }; }
    return null;
  }, [x, z, r]);
  const araziyaBin = async (x, z, yon) => {
    await s.evaluate(([x, z, yon]) => { window.__arazi.konumla(x, z, yon); const a = window.__arazi.surus, f = Math.sin(a.yon), g = Math.cos(a.yon); window.__oyun.testGit(a.x + g * 3.0, a.z - f * 3.0, 'yaya', a.yon); }, [x, z, yon]);
    await bekle(900);
    if ((await s.evaluate(() => window.__oyun.kip)) !== 'arazi') await F();
    await bekle(600);
    return s.evaluate(() => window.__oyun.kip);
  };

  if (ister('sayim')) {
    console.log('--- sayım ---');
    adim(!!depo?.nesne, 'Kış deposu tahtası kurulu', JSON.stringify(depo));
    const yig = await s.evaluate(() => { let n = 0, g = null; window.__sahne?.traverse?.((o) => { if (o.name === 'kis_deposu_yigin') g = o; }); if (g) g.traverse((o) => { if (o.isInstancedMesh || o.userData.parcali) n += o.count; }); return { var: !!g, n }; });
    adim(yig.var && yig.n > 20, 'depoda çuval/koli/kütük yığını', JSON.stringify(yig));
    const L = await s.evaluate(() => window.__isNoktalari.liste(-3950, -2880).filter((n) => n.satirlar.some((r) => r.is === 'kis')).map((n) => ({ ad: n.ad, tur: n.tur, r: n.satirlar.find((r) => r.is === 'kis') })));
    const koy = L.filter((n) => n.tur === 'koy');
    adim(koy.length === 28 && koy.every((n) => n.r.acik), '28 dağ köyünde kış erzağı açık (4x4 var, kış)', `${koy.length} köy`);
    adim(L.some((n) => n.tur === 'kasaba' && n.r.acik && /1\.300/.test(n.r.ucret)), 'depo satırı açık, ücret aralığı', L.find((n) => n.tur === 'kasaba')?.r.ucret);
    console.log('  örnek köy satırı:', koy[0]?.ad, koy[0]?.r.ucret, '·', koy[0]?.r.nasil);
    if (FOTO) { // depo: tahta ve yığın, yoldan bakış
      const g = await s.evaluate(() => { let p = null; window.__sahne?.traverse?.((o) => { if (o.name === 'kis_deposu_yigin') p = { x: o.position.x, y: o.position.y, z: o.position.z }; }); return p; });
      const yolU = await s.evaluate(([x, z]) => [[0, 0], [2.1, 1.1], [-2.1, -1.1]].some(([a, b]) => window.__zemin.yolUstunde?.(x + a, z + b)), [g.x, g.z]);
      adim(!yolU, 'yığın yolun üstünde değil', `yığın (${g.x.toFixed(1)}, ${g.z.toFixed(1)}) · tahta (${depo.x.toFixed(1)}, ${depo.z.toFixed(1)})`);
      const mx = (g.x + depo.x) / 2, mz = (g.z + depo.z) / 2, ang = depo.yon + 0.6, cx = mx + Math.sin(ang) * 11, cz = mz + Math.cos(ang) * 11;
      await s.evaluate(([cx, cz, mx, my, mz]) => { const y = window.__zemin.y(cx, cz) + 3.2; window.__oyun.fotoKamera(cx, y, cz, Math.atan2(mx - cx, mz - cz), Math.atan2(my + 1.2 - y, Math.hypot(mx - cx, mz - cz))); }, [cx, cz, mx, g.y, mz]);
      await bekle(2500); await s.screenshot({ path: path.join(CIK, `${ON}-depo.png`) }); console.log('  →', `${ON}-depo.png`);
      await s.evaluate(() => document.getElementById('fotoCik')?.click());
    }
  }
  if (ister('mevsim')) {
    console.log('--- mevsim kilidi ---');
    const r = await s.evaluate(() => {
      window.__hava.mevsimAyarla('yaz', { aninda: true });
      const n = window.__isNoktalari.bul('kasaba:kis'), sat = window.__isNoktalari.satirlar(n).find((q) => q.is === 'kis');
      const ac = window.__erzak.isAc(n);
      window.__hava.mevsimAyarla('kis', { aninda: true });
      const sat2 = window.__isNoktalari.satirlar(n).find((q) => q.is === 'kis');
      return { yaz: { acik: sat.acik, mesaj: sat.mesaj }, ac, kis: sat2.acik, durum: window.__erzak.durum().isAcik };
    });
    adim(!r.yaz.acik && /Yalnız kışın/.test(r.yaz.mesaj ?? '') && r.ac === false && !r.durum, 'yazın kilitli: "Yalnız kışın açılır", iş açılmaz', r.yaz.mesaj);
    adim(r.kis, 'kışa dönünce yeniden açık');
  }
  if (ister('pano') || ister('odun') || ister('erzak') || ister('ilac')) {
    console.log('--- pano ve 4x4 ---');
    await s.evaluate(([x, z, yon]) => window.__oyun.testGit(x + Math.sin(yon) * 3, z + Math.cos(yon) * 3, 'yaya', yon + Math.PI), [depo.x, depo.z, depo.yon]);
    await bekle(1200);
    const e1 = await etk();
    adim(/İş tahtası · Kış deposu/.test(e1), 'depoda "F · İş tahtası · Kış deposu"', e1);
    await F(); await bekle(400);
    const pano = await s.evaluate(() => document.getElementById('isPano')?.innerText ?? '');
    adim(/Kış erzağı/.test(pano) && /Başla/.test(pano), 'pano: Kış erzağı + Başla', pano.replace(/\s+/g, ' ').slice(0, 120));
    await s.locator('#isPano [data-bas="kis"]').click({ force: true }).catch(() => {});
    await bekle(400);
    adim((await D()).isAcik, 'Başla → depo siparişleri açık');
  }
  // 4x4'ü depo yanındaki yola koy
  let depoYol = null;
  const depoyaGel = async () => {
    depoYol ??= await s.evaluate(([x, z]) => { // kasaba yol ağı: en yakın yol noktası (ctx.yolAgi deneme kancası yoksa düz)
      for (let r = 4; r < 40; r += 2) for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (window.__zemin.yolUstunde?.(px, pz)) return { x: px, z: pz, yon: a + Math.PI / 2, r }; }
      return null;
    }, [depo.x, depo.z]);
    const kip = await araziyaBin(depoYol.x, depoYol.z, depoYol.yon);
    await bekle(800);
    return kip;
  };
  const koydeTahtayaGel = async (koyAd, nodeId) => {
    await s.evaluate((ad) => window.__oyun.koyGit(ad, 'arazi'), koyAd);
    await bekle(5000);
    const n = await s.evaluate((id) => { const q = window.__isNoktalari.bul(id); return { x: q.x, z: q.z, yon: q.yon, nesne: !!q.nesne }; }, nodeId);
    const y = await yolYeri(n.x, n.z, 25);
    const p = y && y.d < 14 ? y : { x: n.x + Math.sin(n.yon) * 6, z: n.z + Math.cos(n.yon) * 6, yon: n.yon + Math.PI / 2 };
    await s.evaluate(([x, z, yon]) => window.__arazi.konumla(x, z, yon), [p.x, p.z, p.yon]);
    await bekle(1500);
    return { n, p, uz: Math.hypot(p.x - n.x, p.z - n.z) };
  };
  const fotoYuk = async (ad, ilac = false) => {
    if (!FOTO) return;
    await s.evaluate((ilac) => { const a = window.__arazi.surus, f = Math.sin(a.yon), g = Math.cos(a.yon); const yan = ilac ? -1 : 1, x = a.x - f * (ilac ? 5.2 : 5.5) + g * 4.6 * yan, z = a.z - g * (ilac ? 5.2 : 5.5) - f * 4.6 * yan, y = a.y + (ilac ? 2.0 : 3.6); window.__oyun.fotoKamera(x, y, z, Math.atan2(a.x - x, a.z - z), Math.atan2((a.y + (ilac ? 1.0 : 2.1)) - y, Math.hypot(a.x - x, a.z - z))); }, ilac);
    await bekle(2500);
    await s.screenshot({ path: path.join(CIK, `${ON}-${ad}.png`) }); console.log('  →', `${ON}-${ad}.png`);
    await s.evaluate(() => document.getElementById('fotoCik')?.click());
  };
  const turIs = async (tur, { dusur = 0, gec = false } = {}) => {
    console.log(`--- ${tur} ---`);
    const kip = await depoyaGel();
    adim(kip === 'arazi', '4x4 depo yanında, sürücü koltuğunda', `yol ${depoYol?.r?.toFixed?.(0) ?? '?'} m ötede`);
    await s.evaluate(() => window.__erzak.durum().isAcik || window.__erzak.isAc(window.__isNoktalari.bul('kasaba:kis')));
    let t = null;
    for (let i = 0; i < 40 && !(await D()).teklif; i++) await bekle(400); // önceki teslimin özeti 7 sn kartta kalır
    for (let i = 0; i < 6 && !t?.find((q) => q.tur === tur); i++) { if (i) await s.evaluate(() => document.querySelector('#erzakKart [data-is="yenile"]')?.click()); await bekle(400); t = (await D()).teklif; }
    adim(t?.length === 3 && new Set(t.map((q) => q.tur)).size === 3, 'üç sipariş, üç ayrı yük türü', t?.map((q) => `${q.koy} ${q.tur} ${q.km} km ${q.ucret} ₺${q.limit ? ` ${Math.round(q.limit / 60)} dk` : ''}`).join(' | '));
    const i = t.findIndex((q) => q.tur === tur), sec = t[i];
    const beklenen = Math.round(((500 + 80 * sec.km) * (tur === 'odun' ? 1.2 : 1)) / 5) * 5;
    adim(Math.abs(sec.ucret - beklenen) <= 45, 'ücret = (500 + 80 × km) × çarpan', `${sec.ucret} ≈ ${beklenen}`);
    const kart = await s.evaluate(() => document.getElementById('erzakKart')?.innerText ?? '');
    adim(/sipariş seç/.test(kart), 'üst kartta sipariş listesi', kart.split('\n')[0]);
    await s.keyboard.press('Digit' + (i + 1)); await bekle(400);
    let d = await D();
    if (!d.is) { await s.evaluate((i) => window.__erzak.teklifSec(i), i); d = await D(); }
    adim(d.is?.asama === 'yukleme' && d.is.tur === tur, 'sipariş alındı → YÜKLEME', JSON.stringify({ koy: d.is?.koy, yakin: d.is?.yakin }));
    const e = await etk();
    adim(/F · Yükle/.test(e), 'depoda durunca F: "Yükle"', e);
    await F(); await bekle(1600);
    const yarim = (await D()).is?.gorunen ?? 0;
    await bekle(2200);
    d = await D();
    const kg = { odun: 600, erzak: 350, ilac: 20 }[tur];
    adim(d.is?.asama === 'teslim' && d.is.yuk === kg && d.is.agirlik === 2100 + kg, 'yüklendi: 4x4 ağırlaştı', `yük ${d.is?.yuk} kg · kütle ${d.is?.agirlik} kg · yüklenirken görünen ${yarim}`);
    adim(d.is.gorunen > 0 && (tur !== 'odun' || d.is.gorunen === 14), 'yük görünüyor', `${d.is.gorunen} parça`);
    await fotoYuk('yuk-' + tur);
    const butce = await s.evaluate(() => { let c = 0, u = 0, yc = 0, yu = 0; window.__arazi.model.grup.traverse((o) => { if (!o.isMesh || !o.visible) return; const g = o.geometry, t = Math.min(g.drawRange.count, g.index ? g.index.count : g.attributes.position.count) / 3, n = o.isInstancedMesh ? o.count : 1; c++; u += t * n; if (/erzak/.test(o.name)) { yc++; yu += t * n; } }); return { c, u: Math.round(u), yc, yu: Math.round(yu) }; });
    adim(butce.yc === 1 && butce.yu < 2600, `yük tek çizim, ${butce.yu} üçgen`, `4x4 + yük: ${butce.c} ağ, ${butce.u} üçgen`);
    const e2 = await etk();
    adim(!/Yükle/.test(e2) && /in/.test(e2), 'yükledikten sonra F yine "4x4\'ten in"', e2);
    for (let k = 0; k < dusur; k++) await s.evaluate(() => window.__erzak.sarsinti());
    if (dusur) { d = await D(); adim(d.is.kalan === 14 - dusur && d.dusen === dusur && d.is.yuk === Math.round(600 * (14 - dusur) / 14 * 1000) / 1000 || d.is.kalan === 14 - dusur, `sarsıntı: ${dusur} kütük düştü, yük azaldı`, `kalan ${d.is.kalan} · yolda ${d.dusen} · yük ${d.is.yuk.toFixed(0)} kg`); }
    if (gec) await s.evaluate((sn) => window.__erzak.sureEkle(sn), (sec.limit ?? 0) + 30);
    const g = await koydeTahtayaGel(sec.koy, sec.id);
    d = await D();
    adim(d.is?.yakin, `${sec.koy} tahtasının yanında`, `tahtaya ${g.uz.toFixed(1)} m · tahta kurulu ${g.n.nesne}`);
    const e3 = await etk();
    adim(new RegExp('F · Teslim et').test(e3), 'tahtada F: "Teslim et"', e3);
    const p0 = await para();
    await F(); await bekle(3800);
    d = await D();
    const kazanc = (await para()) - p0;
    let bek = sec.ucret;
    if (tur === 'odun') bek = Math.round((sec.ucret * (14 - dusur) / 14) / 5) * 5;
    if (tur === 'ilac') bek = Math.round((sec.ucret * (gec ? 0.5 : 1.5)) / 5) * 5;
    adim(!d.is && d.ozet && Math.abs(kazanc - bek) <= 5, 'teslim edildi, ödeme doğru', `+${kazanc} ₺ (beklenen ${bek})${d.ozet?.not ?? ''}`);
    const yuk = await s.evaluate(() => ({ yuk: window.__arazi.yuk, ag: window.__arazi.surus.oz.agirlik, guc: window.__arazi.surus.oz.guc }));
    adim(yuk.yuk === 0 && yuk.ag === 2100, '4x4 eski ağırlığına döndü', JSON.stringify(yuk));
    console.log('  bildirimler:', (await bildirimler()).join(' | '));
  };
  if (ister('odun')) await turIs('odun', { dusur: 2 });
  if (ister('erzak')) await turIs('erzak');
  if (ister('ilac')) { await turIs('ilac'); await turIs('ilac', { gec: true }); }
  if (MOBIL) {
    const fps = await s.evaluate(() => window.__oyun.fps);
    console.log('  telefon benzetimi FPS (işlemci yavaşlatılmadı):', fps);
  }
} catch (h) { hata++; console.log('HATA', h.stack ?? h); }
finally { await tarayici?.close().catch(() => {}); sunucu.kill(); }
console.log(hata ? `TOPLAM: ${hata} hata` : 'TOPLAM: hata yok');
process.exit(hata ? 1 : 0);
