// Yayanın ortak kuralları oyunda tutuyor mu (Doğubayazıt): sokak eşyasının içinden geçilmiyor ama F yazısı çıkıyor · parası yetmeyen alamıyor ·
// nefesi biten toparlanıp yeniden koşuyor · pasajda ve zindanda harita girilen kapıyı gösteriyor.
//   node araclar/diyadin-uzak.mjs "node araclar/yaya-ortak-dene.mjs <etiket>"        SAAT, MEVSIM, EK=mobil (ilce-oyna.mjs gibi)
// Çıktı: ciktilar/ilce-oyun/dogubayazit/<etiket>-<ad>.jpg ve <etiket>.json
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { siraAl } from './ilce-sira.mjs';
const etiket = process.argv[2] ?? 'yaya-ortak', KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8264), CIK = path.join(KOK, 'ciktilar/ilce-oyun/dogubayazit'), bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs'); await siraAl(2); fs.mkdirSync(CIK, { recursive: true });
const sunucu = spawn(process.execPath, [path.join(KOK, 'araclar/ilce-sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'ignore', 'inherit'] }); const satir = []; let t, kotu = 0;
const yaz = (iyi, s) => { if (!iyi) kotu++; satir.push((iyi ? 'tamam  ' : 'KUSUR  ') + s); console.log(satir.at(-1)); };
function sayfa() {
  const tus = (k, ac) => window.dispatchEvent(new KeyboardEvent(ac ? 'keydown' : 'keyup', { code: k, bubbles: true })), kare = () => new Promise((r) => requestAnimationFrame(r)), O = () => window.__oyun, el = (i) => document.getElementById(i)?.textContent ?? '';
  const adimla = async (sn, her) => { let t = 0, o = performance.now(); while (t < sn) { await kare(); const n = performance.now(); t += Math.min(0.05, (n - o) / 1000); o = n; if ((await her?.(t)) === false) break; } return t; };
  const git = async (x, z, kip, yon) => { O().testGit(x, z, kip, yon); for (let i = 0; i < 12; i++) await kare(); };
  const tikla = async (k) => { tus(k, true); await kare(); await kare(); tus(k, false); await kare(); }, bild = () => document.getElementById('bildirim');
  const F = async () => { const b = bild(); if (b) b.textContent = ''; const once = O().para, yazi = O().etkilesim; await tikla('KeyF'); await adimla(1.2); return { yazi, bildirim: bild()?.textContent ?? '', once, sonra: O().para, x: O().x, z: O().z }; };
  window.__dene = {
    // merkeze dört yandan dümdüz yürür; hiçbirinde merkeze girmemeli. yakin: merkeze en çok yaklaştığı uzaklık
    async kati([x, z, yon, r]) { const L = []; for (let k = 0; k < 4; k++) { const a = yon + k * Math.PI / 2, bx = x + Math.sin(a) * (r + 2.2), bz = z + Math.cos(a) * (r + 2.2); if (window.__surus.dizin.icinde(bx, bz) || window.__zemin.engelMi(bx, bz)) { L.push({ kapali: true }); continue; }
      await git(bx, bz, 'yaya', a + Math.PI); let en = 99, F = ''; tus('KeyW', true); await adimla(4.5, () => { en = Math.min(en, Math.hypot(O().x - x, O().z - z)); if (O().etkilesim) F = O().etkilesim; }); tus('KeyW', false); L.push({ en: +en.toFixed(2), F }); } return L; },
    async al([x, z]) { await git(x, z, 'yaya', 0); await adimla(0.6); return F(); },
    para(n) { const e = window.__ctx.ekonomi; e.harca(e.para()); if (n) e.kazan(n, 'deneme'); return e.para(); },
    async nefes([x, z, yon]) { await git(x, z, 'yaya', yon); const L = []; let son = null, t0 = 0; tus('ShiftLeft', true); tus('KeyW', true); await adimla(26, (t) => { const k = window.__ctx.kip.konum(), d = k.hiz > 3.2 ? 'koşu' : 'yürüyüş'; if (d !== son) { L.push([+t.toFixed(1), d, Math.round(k.nefes)]); son = d; } t0 = t; }); tus('KeyW', false); tus('ShiftLeft', false); return { gecis: L, sure: +t0.toFixed(0) }; },
    async gir([x, z]) { await git(x, z, 'yaya', 0); await adimla(1); const once = { mesafe: el('mesafe'), rakim: el('rakim') }, f = O().etkilesim; await tikla('KeyF'); await adimla(2); return { once, f, ic: O().pasaj || O().zindan, mesafe: el('mesafe'), rakim: el('rakim'), kar: ['hava_kar', 'hava_yagmur'].map((a) => { const o = window.__sahne.getObjectByName(a); return !!o && o.visible && o.layers.isEnabled(0); }) }; },
    async gez() { const L = []; let q = O(), ox = q.x, oz = q.z, yol = 0; for (const [k, sn] of [['KeyW', 3], ['KeyA', 1.5], ['KeyW', 3], ['KeyD', 2], ['KeyW', 3]]) { tus(k, true); await adimla(sn, () => { q = O(); yol += Math.hypot(q.x - ox, q.z - oz); ox = q.x; oz = q.z; }); tus(k, false); } L.push(+yol.toFixed(1), +(O().y - O().zeminY).toFixed(2), O().etkilesim); return L; },
    async cik() { const c = window.__ctx, e = Object.values(window.__etk).find((q) => /cik$/.test(q.id) && (() => { try { return q.__kosul?.(c); } catch { return false; } })()); if (!e) return { yok: true }; const al = (v) => (typeof v === 'function' ? v(c) : v); c.kip.gec('yaya', { x: al(e.x), z: al(e.z) - 1, y: O().y, yon: 0 }); await adimla(0.8); const f = O().etkilesim; await tikla('KeyF'); await adimla(1.5); return { f, ic: O().pasaj || O().zindan, x: +O().x.toFixed(1), z: +O().z.toFixed(1) }; },
    arabaKoy: async (x, z, yakit) => { await git(x, z, 'arac', 0); window.__surus.yakit = yakit; await adimla(0.5); },
  };
}
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  t = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: [...(process.env.UZAK ? ['--enable-unsafe-swiftshader'] : []), '--ignore-gpu-blocklist', '--mute-audio'] }); const mobil = /mobil/.test(process.env.EK ?? '');
  const s = await (await t.newContext({ viewport: mobil ? { width: 860, height: 400 } : { width: 1024, height: 576 } })).newPage(); s.on('pageerror', (e) => yaz(false, 'SAYFA HATASI ' + (e.stack ?? e.message).split('\n').slice(0, 3).join(' | ').slice(0, 400)));
  await s.addInitScript(() => { const P = WebGL2RenderingContext.prototype; for (const ad of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = P[ad]; P[ad] = function (...a) { if (!window.__cizme) return o.apply(this, a); }; } });
  await s.addInitScript(() => { const o = Map.prototype.set; window.__etk = {}; Map.prototype.set = function (k, v) { if (v && typeof v === 'object' && typeof v.eylem === 'function' && 'yazi' in v) { const q = v.kosul; v.kosul = (c) => { window.__ctx ??= c; return q ? q(c) : true; }; v.__kosul = q; window.__etk[k] = v; } return o.call(this, k, v); }; });
  const cek = async (ad) => { await s.evaluate(async () => { window.__cizme = false; for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r)); }); await s.screenshot({ path: path.join(CIK, `${etiket}-${ad}.jpg`), type: 'jpeg', quality: 80, timeout: 180000 }); await s.evaluate(() => { window.__cizme = true; }); };
  const M = process.env.MEVSIM ?? 'yaz'; await s.goto(`http://localhost:${PORT}/?ilce=dogubayazit&saat=${process.env.SAAT ?? 11}&hava=${M === 'kis' ? 'kar' : 'acik'}&mevsim=${M}&${process.env.EK ?? ''}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 600000 }); await s.evaluate(() => { window.__cizme = true; });
  await s.waitForFunction(() => { const b = document.getElementById('menuBasla'); b?.click(); return b && !document.documentElement.classList.contains('menu-acik'); }, null, { timeout: 120000, polling: 300 }); await s.evaluate(sayfa); await bekle(4000);
  const D = (ad, ...a) => s.evaluate(([ad, a]) => window.__dene[ad](...a), [ad, a]);
  // 1) katılık ve F yazısı: [ad, x, z, yön, yarı boy (m), beklenen F]
  const yer = (x, z, yon, a, b) => [x + a * Math.cos(yon) + b * Math.sin(yon), z - a * Math.sin(yon) + b * Math.cos(yon)];
  for (const [ad, x, z, yon, r, f] of [['durak', ...yer(-4269.2, -3096.5, -0.645, 0, -0.45), -0.645, 0.4, /Dolmuş/], ['simit arabası', -3995, -2888, 0.65, 0.5, /simit/i], ['çay ocağı', -3930, -2840, 0, 0.5, /Çay/], ['manav', -4045, -2925, -0.6, 0.5, /Bakkal/], ['pompa', ...yer(-4089.2, -3099.8, 0.25, 2.4, 0), 0.25, 0.7, null], ['taksi kulübesi', -3897.1, -2806.5, 0.64, 1, null]]) {
    const L = await D('kati', [x, z, yon, r]), a = L.filter((q) => !q.kapali), gecti = a.filter((q) => q.en < 0.25), F = [...new Set(a.map((q) => q.F).filter(Boolean))].join(' / ');
    yaz(a.length && !gecti.length && (!f || f.test(F)), `${ad}: ${a.length} yandan yüründü, merkeze en yakın ${a.map((q) => q.en).join(' ')} m${gecti.length ? ', İÇİNDEN GEÇTİ' : ''}${f ? ` · F: ${F || 'YOK'}` : ''}`); if (/durak|pompa|simit/.test(ad)) await cek(ad.split(' ')[0]);
  }
  // 2) pompa: araba uzaktayken yakıt yazısı yok, yanındayken var
  await D('para', 500); await D('arabaKoy', -3830, -2760, 40); let q = await D('al', [-4087, -3103]); yaz(!/Yakıt/.test(q.yazi), `araba uzaktayken pompada: "${q.yazi}"`); await D('arabaKoy', -4085, -3091, 40); q = await D('al', [-4087, -3103]); yaz(/Yakıt/.test(q.yazi), `araba pompadayken: "${q.yazi}" · ${q.bildirim}`);
  // 3) para: 0 ₺ ile alınamaz, dolmuş götürmez; 100 ₺ ile alınır
  const SAT = [['çay', -3930, -2838.6, 15], ['simit', -3994, -2886.6, 20], ['bakkal', -4044, -2923.6, 25], ['dolmuş', -4267.1, -3094.4, 10]];
  for (const n of [0, 100]) for (const [ad, x, z, f] of SAT) { await D('para', n); q = await D('al', [x, z]); const gitti = Math.hypot(q.x - x, q.z - z) > 30, iyi = n ? q.once - q.sonra === f && !/yetmiyor/.test(q.bildirim) && (ad !== 'dolmuş' || gitti) : q.sonra === 0 && /yetmiyor/.test(q.bildirim) && !gitti; yaz(iyi, `${n} ₺ ile ${ad}: "${q.yazi}" · para ${q.once} → ${q.sonra} · "${q.bildirim}"${gitti ? ' · yer değişti' : ''}`); if (!n && ad === 'çay') await cek('parasiz'); }
  // 4) nefes
  const nf = await D('nefes', [-3975, -2866, Math.atan2(-76, -56)]), kosu = nf.gecis.filter((g) => g[1] === 'koşu').length; yaz(kosu >= 2 && nf.gecis.length < 12, `Shift ${nf.sure} sn basılı: ${nf.gecis.map((g) => `${g[0]} sn ${g[1]} (nefes ${g[2]})`).join(' → ')}`); await cek('nefes');
  // 5) iç mekânlar: harita, uzaklık ve rakım girilen kapıya göre
  for (const [ad, x, z] of [['pasaj1', -3964, -2863], ['pasaj2', -3885, -2792], ['pasaj3', -4085, -2945], ['zindan', 40.03, 2.37]]) { const e = await s.evaluate((i) => { const c = window.__ctx, L = Object.values(window.__etk).filter((q) => /^pasaj-gir|^zindan-gir/.test(q.id)).map((q) => [q.x, q.z]); L.sort((a, b) => Math.hypot(a[0] - i[0], a[1] - i[1]) - Math.hypot(b[0] - i[0], b[1] - i[1])); void c; return L[0]; }, [x, z]);
    const g = await D('gir', e), say = (v) => parseFloat(v.replace(/\./g, '').replace(',', '.')) * (/km/.test(v) ? 1000 : 1); yaz(!!g.ic && !(Math.abs(say(g.mesafe) - say(g.once.mesafe)) >= 120) && Math.abs(say(g.rakim) - say(g.once.rakim)) < 15 && !g.kar.some(Boolean), `${ad} "${g.f}": içeride ${g.ic} · uzaklık ${g.once.mesafe} → ${g.mesafe} · rakım ${g.once.rakim} → ${g.rakim} · içeride kar/yağmur ${g.kar}`); await cek(ad);
    const gz = await D('gez'); yaz(gz[0] > 4 && Math.abs(gz[1]) < 0.6, `${ad} içinde ${gz[0]} m yürüdü, ayak-zemin farkı ${gz[1]} m, orada F: "${gz[2]}"`); await cek(ad + '-ic'); const c = await D('cik'); yaz(!c.ic && Math.hypot(c.x - e[0], c.z - e[1]) < 6, `${ad} çıkış "${c.f}": ${c.x},${c.z}`); }
} catch (e) { yaz(false, 'HATA ' + e.message.slice(0, 400)); } finally { await t?.close().catch(() => {}); sunucu.kill(); }
fs.writeFileSync(path.join(CIK, `${etiket}.json`), JSON.stringify(satir, null, 1)); console.log('— ÖZET —'); for (const q of satir) console.log(q); console.log(kotu ? `${kotu} kusur` : 'hepsi tamam'); process.exit(kotu ? 1 : 0);
