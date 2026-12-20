// Araç kurtarma denemesi (omurga işi 5b, kurtarma.js): vinç satın alma (önce 4x4), kilit cümlesi, Oto kurtarma panosu,
// çağrılar, kanca takma (burun arabaya dönük, ≤ 25 m), el freni olmadan 4x4'ün kayması, el freniyle sarıp çıkarma,
// a) çalışıp giden araba, b) çeki halatıyla çekme (izleme, 65 km/sa'te kopma, yeniden bağlama, teslim) ve ödeme.
// Kullanım: node araclar/kurtarma-dene.mjs [ad ...]   ad: kilit pano cikar cek (boşsa hepsi)
//   MOBIL=1 telefon profili (F: dokunmatik eylem düğmesi, vinç: "Vinç" düğmesi). FOTO=1 vinç ve çekme görüntüleri.
//   MEVSIM=kis (varsayılan; kar) | yaz (şarampol) | ilkbahar (çamur). Çıktı: ciktilar/kurtarma/<ON>-<ad>.png
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8276);
const ISTENEN = process.argv.slice(2), ister = (a) => !ISTENEN.length || ISTENEN.includes(a);
const MOBIL = !!process.env.MOBIL, FOTO = !!process.env.FOTO, MEVSIM = process.env.MEVSIM ?? 'kis';
const ON = process.env.ON ?? ((MOBIL ? 'm' : 'a') + (MEVSIM === 'kis' ? '' : '-' + MEVSIM));
const CIK = path.join(KOK, 'ciktilar/kurtarma'); fs.mkdirSync(CIK, { recursive: true });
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
  await s.goto(`http://localhost:${PORT}/?saat=11&mevsim=${MEVSIM}&hayatsiz${MOBIL ? '&mobil' : ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 180000 });
  const bt = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first(); if (await bt.count()) await bt.click({ force: true }).catch(() => {});
  await bekle(1500);
  await s.evaluate(() => window.__oyun.koyYukle?.());
  await s.waitForFunction(() => window.__koyler?.liste?.length > 0 && window.__kurtarma, null, { timeout: 120000 });
  await bekle(1500);
  const D = () => s.evaluate(() => JSON.parse(JSON.stringify(window.__kurtarma.durum())));
  const E = (f, ...a) => s.evaluate(([f, a]) => window.__meslek.ekonomi[f](...a), [f, a]);
  const etk = () => s.evaluate(() => window.__oyun.etkilesim);
  const F = async () => { if (MOBIL) { await s.locator('#dokEylem').dispatchEvent('pointerdown').catch(() => {}); await bekle(60); await s.locator('#dokEylem').dispatchEvent('pointerup').catch(() => {}); } else await s.keyboard.press('KeyF'); await bekle(300); };
  const sonBildirim = async (re) => (await s.evaluate(() => window.__bildirimler)).filter((b) => re.test(b)).at(-1) ?? '';
  const vinc = async (bas) => { if (MOBIL) await s.locator('#dokVinc').dispatchEvent(bas ? 'pointerdown' : 'pointerup').catch(() => {}); else if (bas) await s.keyboard.down('KeyG'); else await s.keyboard.up('KeyG'); };
  const yolNoktasi = (x, z, r = 30) => s.evaluate(([x, z, r]) => { const p = window.__koyler.yolBul(x, z, r); if (!p) return null; const sg = p.s, ex = sg.bx - sg.ax, ez = sg.bz - sg.az; return { x: sg.ax + ex * p.t, z: sg.az + ez * p.t, yon: Math.atan2(ex, ez) }; }, [x, z, r]);
  const kasabaYolu = (x, z) => s.evaluate(([x, z]) => { for (let r = 11; r < 40; r += 1.5) for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (window.__zemin.yolUstunde?.(px, pz)) return { x: px, z: pz, yon: a + Math.PI / 2, r }; } return null; }, [x, z]);
  const araziyaBin = async (x, z, yon) => {
    await s.evaluate(([x, z, yon]) => { window.__arazi.konumla(x, z, yon); const a = window.__arazi.surus, f = Math.sin(a.yon), g = Math.cos(a.yon); window.__oyun.testGit(a.x + g * 3.0, a.z - f * 3.0, 'yaya', a.yon); }, [x, z, yon]);
    await bekle(900);
    if ((await s.evaluate(() => window.__oyun.kip)) !== 'arazi') await F();
    await bekle(500);
    return s.evaluate(() => window.__oyun.kip);
  };
  const foto = async (ad, kam) => {
    if (!FOTO) return;
    await s.evaluate(([cx, cy, cz, hx, hy, hz]) => window.__oyun.fotoKamera(cx, cy, cz, Math.atan2(hx - cx, hz - cz), Math.atan2(hy - cy, Math.hypot(hx - cx, hz - cz))), kam);
    await bekle(2200); await s.screenshot({ path: path.join(CIK, `${ON}-${ad}.png`) }); console.log('  →', `${ON}-${ad}.png`);
    await s.evaluate(() => document.getElementById('fotoCik')?.click()); await bekle(300);
  };
  // iki aracın arasına yandan bakan kamera
  const yanKamera = async (uz = 9, yuk = 2.6) => s.evaluate(([uz, yuk]) => {
    const a = window.__arazi.surus, k = window.__kurtarma.durum().is.araba, mx = (a.x + k.x) / 2, mz = (a.z + k.z) / 2, dx = k.x - a.x, dz = k.z - a.z, L = Math.hypot(dx, dz) || 1;
    const nx = dz / L, nz = -dx / L, cx = mx + nx * (uz + L * 0.35), cz = mz + nz * (uz + L * 0.35), my = (a.y + k.y) / 2;
    return [cx, window.__zemin.y(cx, cz) + yuk, cz, mx, my + 0.8, mz];
  }, [uz, yuk]);

  if (ister('kilit')) {
    console.log('--- vinç ve kilit ---');
    const m0 = await E('isMesaji', 'cekme');
    adim(/keşif 4x4 ve 4x4 vinci lazım\. Toplam fiyatı 56\.000 ₺/.test(m0 ?? ''), 'yeni oyun: "4x4 ve vinç lazım, toplam 56.000 ₺"', m0);
    const al0 = await E('satinAl', 'vinc');
    adim(al0 === false && /önce Keşif 4x4 lazım/.test(await sonBildirim(/vinci/)), '4x4 yokken vinç alınamaz', await sonBildirim(/vinci/));
    const mg = await s.evaluate(() => window.__meslek.ekonomi.magaza().find((m) => m.id === 'vinc'));
    adim(mg?.fiyat === 6000 && /4x4/.test(mg.gerek ?? ''), 'mağazada "4x4 vinci" 6.000 ₺, önce 4x4', JSON.stringify(mg));
    await E('kazan', 60000, 'deneme'); await E('satinAl', 'kesif');
    const m1 = await E('isMesaji', 'cekme');
    adim(/^Bu iş için 4x4 vinci lazım\. Fiyatı 6\.000 ₺/.test(m1 ?? ''), '4x4 varken: "4x4 vinci lazım, 6.000 ₺"', m1);
    const al1 = await E('satinAl', 'vinc'), ac = await E('isAcikMi', 'cekme');
    adim(al1 && ac && (await E('isMesaji', 'cekme')) === null, 'vinç alındı, kurtarma işi açık', `bakiye ${await E('para')} ₺`);
  } else { await E('kazan', 70000, 'deneme'); await E('satinAl', 'kesif'); await E('satinAl', 'vinc'); }
  const nok = await s.evaluate(() => { const n = window.__isNoktalari.bul('kasaba:kurtarma'); return n ? { x: n.x, z: n.z, yon: n.yon, nesne: !!n.nesne } : null; });
  if (ister('pano') || ister('cikar') || ister('cek')) {
    console.log('--- Oto kurtarma panosu ---');
    adim(!!nok?.nesne, 'Oto kurtarma tahtası kurulu', JSON.stringify(nok));
    await s.evaluate(([x, z, yon]) => window.__oyun.testGit(x + Math.sin(yon) * 3, z + Math.cos(yon) * 3, 'yaya', yon + Math.PI), [nok.x, nok.z, nok.yon]);
    await bekle(1200);
    adim(/İş tahtası · Oto kurtarma/.test(await etk()), 'F · İş tahtası · Oto kurtarma', await etk());
    await F(); await bekle(300);
    const pano = await s.evaluate(() => document.getElementById('isPano')?.innerText ?? '');
    adim(/Araç kurtarma/.test(pano) && /Başla/.test(pano), 'pano: Araç kurtarma + Başla', pano.replace(/\s+/g, ' ').slice(0, 140));
    await s.locator('#isPano [data-bas="cekme"]').click({ force: true }).catch(() => {});
    await bekle(300);
    adim((await D()).isAcik, 'Başla → çağrılar açık');
  }
  let kasYol = null;
  const isAl = async (cekme) => {
    kasYol ??= await kasabaYolu(nok.x, nok.z);
    const kip = await araziyaBin(kasYol.x, kasYol.z, kasYol.yon);
    adim(kip === 'arazi', '4x4 Oto kurtarma yanında', `yol ${kasYol.r.toFixed(0)} m ötede`);
    await s.evaluate(() => window.__kurtarma.durum().isAcik || window.__kurtarma.isAc());
    for (let i = 0; i < 40 && !(await D()).teklif; i++) await bekle(400);
    let t = (await D()).teklif;
    for (let i = 0; i < 8 && !t?.some((q) => q.cekme === cekme); i++) { await s.evaluate(() => document.querySelector('#kurtarmaKart [data-is="yenile"]')?.click()); await bekle(400); t = (await D()).teklif; }
    const beklenenDurum = { kis: 'kar', yaz: 'sarampol' }[MEVSIM];
    adim(t?.length === 3 && (!beklenenDurum || t.every((q) => q.durum === beklenenDurum)), `üç çağrı (${MEVSIM}: ${beklenenDurum ?? 'çamur/şarampol'})`, t?.map((q) => `${q.koy} ${q.tur} ${q.durum}${q.cekme ? ' çekme' : ''} ${q.km} km ${q.ucret} ₺`).join(' | '));
    const i = t.findIndex((q) => q.cekme === cekme), sec = t[i];
    const taban = { kar: 700, camur: 900, sarampol: 1100 }[sec.durum], bek = Math.round((taban + 12 * sec.km + (cekme ? 40 * sec.km : 0)) / 5) * 5;
    adim(Math.abs(sec.ucret - bek) <= 30, 'ücret = taban + 12 ₺/km (+ çekme 40 ₺/km)', `${sec.ucret} ≈ ${bek}`);
    await s.keyboard.press('Digit' + (i + 1)); await bekle(400);
    let d = await D(); if (!d.is) { await s.evaluate((i) => window.__kurtarma.teklifSec(i), i); d = await D(); }
    adim(d.is?.asama === 'git' && !!d.is.araba, 'çağrı alındı, araba yolda', JSON.stringify({ x: Math.round(d.is?.araba?.x), z: Math.round(d.is?.araba?.z), y: d.is?.araba?.y?.toFixed?.(2) }));
    return sec;
  };
  // 4x4'ü arabanın önüne (kancalı uçtan 11 m, yol üstüne, burnu arabaya dönük) koy
  const onuneKoy = async (ters = false, yolda = false) => {
    const k = (await D()).is.araba;
    await s.evaluate(([x, z]) => window.__oyun.testGit(x + 25, z + 25, 'yaya', 0), [k.x, k.z]); await bekle(3500); // köy/yol verisi yüklensin
    const fx = Math.sin(k.yon), fz = Math.cos(k.yon), ex = { x: k.x + fx * (k.on + 14), z: k.z + fz * (k.on + 14) }; // arabanın ekseni üstünde
    const y = yolda ? ((await yolNoktasi(ex.x, ex.z, 12)) ?? ex) : ex; // ya da oradan en yakın yol noktası (oyuncunun duracağı yer)
    const yon = Math.atan2(k.x - y.x, k.z - y.z) + (ters ? Math.PI : 0);
    return { ...y, yon };
  };
  const kancaTak = async () => {
    const k = (await D()).is.araba, fx = Math.sin(k.yon), fz = Math.cos(k.yon);
    await s.evaluate(([x, z, yon]) => window.__oyun.testGit(x, z, 'yaya', yon), [k.x + fx * (k.on + 0.8) + fz * 1.6, k.z + fz * (k.on + 0.8) - fx * 1.6, k.yon + Math.PI]);
    await bekle(800);
    const e = await etk(); await F(); await bekle(300);
    return e;
  };
  const surucuyeGec = async () => { await s.evaluate(() => { const a = window.__arazi.surus, f = Math.sin(a.yon), g = Math.cos(a.yon); window.__oyun.testGit(a.x + g * 3.0, a.z - f * 3.0, 'yaya', a.yon); }); await bekle(600); await F(); await bekle(400); return s.evaluate(() => window.__oyun.kip); };
  const cikar = async (cekme, yolda = !cekme) => {
    // yanlış yön: 4x4 arabaya arkasını dönmüş
    let p = await onuneKoy(true);
    await s.evaluate(([x, z, yon]) => window.__arazi.konumla(x, z, yon), [p.x, p.z, p.yon]); await bekle(600);
    const e0 = await kancaTak();
    adim(/Vinç kancasını tak/.test(e0) && (await D()).is.asama === 'git' && /burnunu arabaya çevir/.test(await sonBildirim(/burn/)), 'burnu dönük değilse kanca takılmaz', await sonBildirim(/burn/));
    p = await onuneKoy(false, yolda);
    await s.evaluate(([x, z, yon]) => window.__arazi.konumla(x, z, yon), [p.x, p.z, p.yon]); await bekle(600);
    const e1 = await kancaTak();
    let d = await D();
    adim(d.is.asama === 'kanca' && d.halat, 'arabanın yanında F: kanca takıldı, halat görünür', `${e1} · halat ${d.is.L} m`);
    const kip = await surucuyeGec();
    d = await D();
    adim(kip === 'arazi' && (!MOBIL || d.dugme), MOBIL ? '4x4’te "Vinç" düğmesi göründü' : '4x4’e binildi', `kip ${kip} · düğme ${d.dugme}`);
    if (FOTO && MOBIL) { await bekle(800); await s.screenshot({ path: path.join(CIK, `${ON}-arayuz.png`) }); console.log('  →', `${ON}-arayuz.png`); }
    // el freni yok: 4x4 kayar
    const a0 = await s.evaluate(() => ({ x: window.__arazi.surus.x, z: window.__arazi.surus.z }));
    await vinc(true); await bekle(3000); await vinc(false); await bekle(200);
    const a1 = await s.evaluate(() => ({ x: window.__arazi.surus.x, z: window.__arazi.surus.z })); d = await D();
    const kay = Math.hypot(a1.x - a0.x, a1.z - a0.z);
    adim(kay > 0.3 && d.is.ilerleme === 0, 'el freni yokken 4x4 arabaya doğru kayar, araba yerinde', `kayma ${kay.toFixed(2)} m · ${await sonBildirim(/kayıyor|frenini/)}`);
    // el freniyle sar
    const y0 = d.is.araba.y;
    await s.keyboard.down('Space'); await vinc(true);
    let yarim = false;
    for (let i = 0; i < 70; i++) {
      await bekle(400); d = await D();
      if (!yarim && d.is?.ilerleme > 1.4 && FOTO) { yarim = true; await vinc(false); await foto('vinc', await yanKamera()); await vinc(true); }
      if (d.is?.asama !== 'kanca') break;
    }
    await vinc(false); await s.keyboard.up('Space');
    return { d, y0 };
  };

  if (ister('cikar')) {
    console.log('--- a) vinçle çıkar, araba çalışır ---');
    const sec = await isAl(false);
    const p0 = await E('para');
    const { d, y0 } = await cikar(false);
    adim(d.is?.asama === 'gidiyor' || !d.is, 'araba yola çıktı', JSON.stringify({ asama: d.is?.asama, ilerleme: d.is?.ilerleme, son: d.is?.son, zemin: d.is?.zemin, L: d.is?.L, y0: y0?.toFixed(2), y: d.is?.araba?.y?.toFixed(2) }));
    const kaz = (await E('para')) - p0;
    adim(kaz === sec.ucret, 'ödeme', `+${kaz} ₺ (çağrı ${sec.ucret} ₺) · ${await sonBildirim(/teşekkür|Kurtarma tamam/)}`);
    await bekle(9500);
    adim(!(await D()).is, 'kurtarılan araba yoluna devam etti, kayboldu');
  }
  if (ister('cek')) {
    console.log('--- b) çıkar, çeki halatıyla Oto kurtarmaya çek ---');
    const sec = await isAl(true);
    const { d: d0 } = await cikar(true);
    adim(d0.is?.asama === 'cekiBagla', 'araba yolda, motoru arızalı: çeki halatı bekleniyor', `${d0.is?.asama} · son vinç durumu ${d0.is?.son} · 4x4 zemini ${d0.is?.zemin}`);
    // 4x4'ün arkası arabanın önüne: arabanın önünden 2,48 + 4 m ileride, araba yönüne bakar
    const k = d0.is.araba, fx = Math.sin(k.yon), fz = Math.cos(k.yon);
    await s.evaluate(([x, z, yon]) => window.__arazi.konumla(x, z, yon), [k.x + fx * (k.on + 6.3), k.z + fz * (k.on + 6.3), k.yon]); await bekle(500);
    const e = await kancaTak();
    let d = await D();
    adim(/Çeki halatını tak/.test(e) && d.is.asama === 'cekme' && Math.abs(d.yuk - 0) > 500, 'F: çeki halatı takıldı, 4x4 ağırlaştı', `${e} · yük ${d.yuk} kg · halat ${d.is.L} m`);
    await surucuyeGec();
    const k0 = (await D()).is.araba;
    await s.keyboard.down('KeyW'); await bekle(4500); await s.keyboard.up('KeyW'); await bekle(1500);
    d = await D();
    if (Math.hypot(d.is.araba.x - k0.x, d.is.araba.z - k0.z) < 6) { // önü kapalıysa (duvar, ev) başka yöne 6 m/sn ile sür
      const ilk = await s.evaluate(() => ({ x: window.__arazi.surus.x, z: window.__arazi.surus.z }));
      console.log('   (4x4 ilerleyemedi:', ilk, '→ başka yön denenir)');
      await s.evaluate(async () => {
        const A = window.__arazi, a = A.surus, K = window.__kurtarma, x0 = a.x, z0 = a.z, y0 = a.yon, b = K.durum().is.araba;
        for (const ek of [0.6, -0.6, 1.2, -1.2]) {
          A.konumla(x0, z0, y0 + ek);
          await new Promise((c) => { const t0 = performance.now(); const f = () => { a.hiz = 6; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else { a.hiz = 0; c(); } }; f(); });
          const n = K.durum().is.araba; if (Math.hypot(n.x - b.x, n.z - b.z) > 6) break;
        }
      });
      await bekle(800); d = await D();
    }
    const P = await s.evaluate(() => { const a = window.__arazi; const v = a.model.grup.localToWorld(new (a.model.grup.position.constructor)(0, 0.47, -2.48)); return { x: v.x, z: v.z, hiz: a.surus.hiz }; });
    const yol = Math.hypot(d.is.araba.x - k0.x, d.is.araba.z - k0.z), fark = Math.abs(((d.is.araba.yon - (await s.evaluate(() => window.__arazi.surus.yon)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    adim(yol > 6 && d.halat, 'çekilen araba 4x4’ün ardından geliyor', `araba ${yol.toFixed(1)} m gitti · yön farkı ${(fark * 57.3).toFixed(0)}°`);
    if (FOTO) await foto('cekme', await s.evaluate(() => { const a = window.__arazi.surus, f = Math.sin(a.yon), g = Math.cos(a.yon), cx = a.x - f * 6 + g * 9, cz = a.z - g * 6 - f * 9; return [cx, window.__zemin.y(cx, cz) + 3.0, cz, a.x - f * 4.5, a.y + 0.8, a.z - g * 4.5]; }));
    // hız sınırı: 65 km/sa üstü gergin halat kopar
    // (önü duvar ya da ev olabilir: 4x4 ilerleyemezse halat gerilmez; birkaç yön denenir)
    await s.evaluate(async () => {
      const A = window.__arazi, a = A.surus, K = window.__kurtarma, x0 = a.x, z0 = a.z, y0 = a.yon;
      for (const ek of [0, 0.6, -0.6, 1.2, -1.2, Math.PI]) {
        if (K.durum().is?.asama !== 'cekme') break;
        A.konumla(x0, z0, y0 + ek);
        await new Promise((c) => { const t0 = performance.now(); const f = () => { a.hiz = 21; if (performance.now() - t0 < 2600 && K.durum().is?.asama === 'cekme') requestAnimationFrame(f); else { a.hiz = 0; c(); } }; f(); });
      }
    });
    await bekle(500);
    d = await D();
    adim(d.is.asama === 'kopuk' && d.yuk === 0, '65 km/sa üstünde halat koptu, 4x4 hafifledi', await sonBildirim(/koptu/));
    // yeniden bağla: 4x4'ü arabanın önüne getir
    const k2 = d.is.araba, f2 = Math.sin(k2.yon), g2 = Math.cos(k2.yon);
    await s.evaluate(([x, z, yon]) => window.__arazi.konumla(x, z, yon), [k2.x + f2 * (k2.on + 6.3), k2.z + g2 * (k2.on + 6.3), k2.yon]); await bekle(500);
    await kancaTak(); d = await D();
    adim(d.is.asama === 'cekme', 'yeniden bağlandı');
    await surucuyeGec();
    // Oto kurtarmaya: 4x4 ışınlanır, halat arabayı yanına çeker
    await s.evaluate(([x, z, yon]) => window.__arazi.konumla(x, z, yon), [kasYol.x, kasYol.z, kasYol.yon]); await bekle(1500);
    const e3 = await etk();
    adim(/Teslim et: Oto kurtarma/.test(e3), 'Oto kurtarmada F: "Teslim et"', e3);
    const p0 = await E('para');
    await F(); await bekle(500);
    d = await D();
    const kaz = (await E('para')) - p0;
    adim(!d.is && kaz === sec.ucret && d.yuk === 0 && !d.halat, 'teslim, ödeme, 4x4 hafif', `+${kaz} ₺ (çağrı ${sec.ucret} ₺)`);
  }
  if (MOBIL) console.log('  telefon benzetimi FPS:', await s.evaluate(() => window.__oyun.fps));
} catch (h) { hata++; console.log('HATA', h.stack ?? h); }
finally { await tarayici?.close().catch(() => {}); sunucu.kill(); }
console.log(hata ? `TOPLAM: ${hata} hata` : 'TOPLAM: hata yok');
process.exit(hata ? 1 : 0);
