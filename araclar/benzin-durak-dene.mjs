// Benzin uyarısı, yol yardımı, istasyon ve dolmuş durakları oyunda doğru mu (Doğubayazıt); sonra telefon yürüyüşü ve gece çarşı görüntüsü.
//   node araclar/diyadin-uzak.mjs "node araclar/benzin-durak-dene.mjs <etiket> [benzin,dolmus,telefon,gece]"
// Çıktı: ciktilar/ilce-oyun/dogubayazit/<etiket>-<ad>.jpg ve <etiket>.json
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { siraAl } from './ilce-sira.mjs';
const etiket = process.argv[2] ?? 'benzin', BOLUM = (process.argv[3] ?? 'benzin,dolmus,telefon,gece').split(','), KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8265), CIK = path.join(KOK, 'ciktilar/ilce-oyun/dogubayazit'), bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'file:///C:/agrioyun/node_modules/playwright-core/index.mjs'); await siraAl(2); fs.mkdirSync(CIK, { recursive: true });
const sunucu = spawn(process.execPath, [path.join(KOK, 'araclar/ilce-sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'ignore', 'inherit'] }); const satir = []; let t, kotu = 0;
const yaz = (iyi, s) => { if (!iyi) kotu++; satir.push((iyi ? 'tamam  ' : 'KUSUR  ') + s); console.log(satir.at(-1)); };
function sayfa() {
  const tus = (k, ac) => window.dispatchEvent(new KeyboardEvent(ac ? 'keydown' : 'keyup', { code: k, bubbles: true })), kare = () => new Promise((r) => requestAnimationFrame(r)), O = () => window.__oyun, S = () => window.__surus;
  const adimla = async (sn, her) => { let t = 0, o = performance.now(); while (t < sn) { await kare(); const n = performance.now(); t += Math.min(0.05, (n - o) / 1000); o = n; if ((await her?.(t)) === false) break; } return t; };
  const bild = document.getElementById('bildirim'), L = []; new MutationObserver(() => { if (bild.textContent) L.push(bild.textContent); }).observe(bild, { childList: true, characterData: true, subtree: true });
  const git = async (x, z, kip, yon) => { O().testGit(x, z, kip, yon); for (let i = 0; i < 12; i++) await kare(); };
  const F = async () => { tus('KeyF', true); await kare(); await kare(); tus('KeyF', false); await adimla(1); };
  window.__dene = {
    para(n) { const e = window.__ctx.ekonomi; e.harca(e.para()); if (n) e.kazan(n, 'deneme'); return e.para(); },
    async araba([x, z, yon]) { await git(x, z, 'arac', yon); await adimla(0.5); },
    async yakit([n, sn]) { L.length = 0; S().yakit = n; await adimla(sn); return { bildirim: [...L], F: O().etkilesim, yakit: +S().yakit.toFixed(1), para: O().para }; }, // depoyu n yap, sn saniye bekle: çıkan bildirimler ve F yazısı
    async f() { L.length = 0; const F0 = O().etkilesim, p0 = O().para, y0 = S().yakit; await F(); return { F0, bildirim: [...L], para: [p0, O().para], yakit: [+y0.toFixed(1), +S().yakit.toFixed(1)], F: O().etkilesim, kip: O().kip }; },
    async gaz([sn, ayar]) { if (ayar != null) S().yakit = ayar; L.length = 0; const x = S().x, z = S().z, q = []; let en = 0; tus('KeyW', true); await adimla(sn, () => { en = Math.max(en, Math.abs(S().hiz)); const f = O().etkilesim; if (q.at(-1) !== f) q.push(f); }); tus('KeyW', false); return { yol: +Math.hypot(S().x - x, S().z - z).toFixed(1), enHiz: +(en * 3.6).toFixed(0), hiz: +(S().hiz * 3.6).toFixed(0), yakit: +S().yakit.toFixed(2), bildirim: [...L], yazilar: q }; },
    async yaya([x, z, yon]) { await git(x, z, 'yaya', yon ?? 0); await adimla(0.6); return O().etkilesim; },
    duraklar() { return Object.values(window.__etk).filter((e) => /^dolmus-durak-/.test(e.id)).map((e) => [e.id, e.x, e.z, e.yazi]); },
    durum() { const k = window.__ctx.kip.konum(), Z = window.__zemin; return { x: +k.x.toFixed(1), z: +k.z.toFixed(1), y: +k.y.toFixed(2), ayak: +(k.y - Z.yuzeyY(k.x, k.z)).toFixed(2), bina: !!S().dizin.icinde(k.x, k.z), engel: !!Z.engelMi(k.x, k.z), yolda: !!Z.yolUstunde?.(k.x, k.z), F: O().etkilesim }; },
    async yuru([kod, sn]) { const a = window.__ctx.kip.konum(); let x = a.x, z = a.z, yol = 0; tus(kod, true); await adimla(sn, () => { const k = window.__ctx.kip.konum(); yol += Math.hypot(k.x - x, k.z - z); x = k.x; z = k.z; }); tus(kod, false); return +yol.toFixed(1); },
  };
}
async function ac(ek, mobil, saat) {
  const s = await (await t.newContext({ viewport: mobil ? { width: 860, height: 400 } : { width: 1024, height: 576 } })).newPage(); s.on('pageerror', (e) => yaz(false, 'SAYFA HATASI ' + (e.stack ?? e.message).split('\n').slice(0, 3).join(' | ').slice(0, 400)));
  await s.addInitScript(() => { const P = WebGL2RenderingContext.prototype; for (const ad of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = P[ad]; P[ad] = function (...a) { if (!window.__cizme) return o.apply(this, a); }; } });
  await s.addInitScript(() => { const o = Map.prototype.set; window.__etk = {}; Map.prototype.set = function (k, v) { if (v && typeof v === 'object' && typeof v.eylem === 'function' && 'yazi' in v) { const q = v.kosul; v.kosul = (c) => { window.__ctx ??= c; return q ? q(c) : true; }; window.__etk[k] = v; } return o.call(this, k, v); }; });
  await s.goto(`http://localhost:${PORT}/?ilce=dogubayazit&saat=${saat}&hava=acik&mevsim=yaz&${ek}`);
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? ''), null, { timeout: 600000 }); await s.evaluate(() => { window.__cizme = true; });
  await s.waitForFunction(() => { const b = document.getElementById('menuBasla'); b?.click(); return b && !document.documentElement.classList.contains('menu-acik'); }, null, { timeout: 120000, polling: 300 }); await s.evaluate(sayfa); await bekle(6000);
  return { s, D: (ad, ...a) => s.evaluate(([ad, a]) => window.__dene[ad](a), [ad, a]), cek: async (ad) => { await s.evaluate(async () => { window.__cizme = false; for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r)); }); await s.screenshot({ path: path.join(CIK, `${etiket}-${ad}.jpg`), type: 'jpeg', quality: 82, timeout: 180000 }); await s.evaluate(() => { window.__cizme = true; }); } };
}
const j = JSON.stringify, say = (L, r) => L.filter((q) => r.test(q)).length;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  t = await chromium.launch({ channel: process.env.TARAYICI ?? 'msedge', args: [...(process.env.UZAK ? ['--enable-unsafe-swiftshader'] : []), '--ignore-gpu-blocklist', '--mute-audio'] });
  if (BOLUM.includes('benzin') || BOLUM.includes('dolmus')) {
    const { s, D, cek } = await ac('', false, 11); await D('yaya', -4043, -3043); // kayıtlar ctx'i alsın
    if (BOLUM.includes('benzin')) {
      await D('araba', -2879.1, -2022.4, -2.353); let q; await D('para', 500); await D('yakit', 100, 1);
      q = await D('yakit', 14, 4); yaz(say(q.bildirim, /azalıyor/) === 1, `depo 14: ${j(q)}`); await cek('azaliyor');
      q = await D('yakit', 0, 4); yaz(say(q.bildirim, /Benzin bitti/) === 1 && /yol yardımı/.test(q.F), `depo 0, 500 ₺: ${j(q)}`); await cek('bitti');
      q = await D('gaz', 4); yaz(q.yol < 1, `benzinsiz gaz: ${j(q)}`);
      q = await D('f'); yaz(q.yakit[1] === 50 && q.para[0] - q.para[1] === 100 && /Araçtan in/.test(q.F), `F (parası var): ${j(q)}`);
      q = await D('gaz', 4); yaz(q.yol > 5, `yardımdan sonra gaz: ${j(q)}`);
      await D('araba', -2879.1, -2022.4, -2.353); await D('para', 40); q = await D('yakit', 0, 2); yaz(/isten?|iste/.test(q.F), `depo 0, 40 ₺: ${j(q)}`); q = await D('f'); yaz(q.yakit[1] === 20 && q.para[0] === q.para[1] && /Araçtan in/.test(q.F), `F (parası yetmiyor): ${j(q)}`);
      q = await D('yakit', 14, 2); yaz(say(q.bildirim, /azalıyor/) === 1, `%20 aldıktan sonra yeniden 14: ${j(q)}`); q = await D('yakit', 0, 2); yaz(say(q.bildirim, /Benzin bitti/) === 1, `yeniden 0: ${j(q)}`);
      q = await D('gaz', 14, 1.2); yaz(q.yakit <= 0.05 && say(q.bildirim, /Benzin bitti/) <= 1, `sürerken bitiyor: ${j(q)}`); q = await D('yakit', 0, 8); yaz(/Benzin bitti/.test(q.F), `durunca: ${j(q)}`);
      for (const [ad, p, y, f, y2, p2] of [['param çok', 500, 40, /Yakıt doldur \(90 ₺\)/, 100, 410], ['param az', 30, 40, /Yakıt doldur \(30 ₺\)/, 60, 0], ['param yok', 0, 0, /iste/, 20, 0], ['param yok, depo 40', 0, 40, /Araçtan in/, null, 0]]) {
        await D('araba', -4085, -3091, 0.25); await D('para', p); q = await D('yakit', y, 1.5); const F = q.F; if (y2 !== null) q = await D('f'); yaz(f.test(F) && (y2 === null || (Math.abs(q.yakit[1] - y2) < 0.6 && q.para[1] === p2)), `istasyonda ${ad}: "${F}" ${j(q)}`); if (ad === 'param çok') { await cek('istasyon'); yaz(/Araçtan in/.test(q.F), `depo dolunca F: "${q.F}"`); } }
      await D('araba', -4085, -3091, 0.25); await D('para', 500); await D('yakit', 40, 0.5); await D('yaya', -4087, -3103); q = await D('f'); yaz(/Yakıt doldur/.test(q.F0) && q.yakit[1] === 100, `yaya, araba pompada: ${j(q)}`);
    }
    if (BOLUM.includes('dolmus')) { const L = await D('duraklar'); await D('para', 100); let k = 0; await D('yaya', L[0][1], L[0][2]); const bas = await D('durum'); yaz(!bas.yolda, `ilk durak ${L[0].slice(1, 3)}: ${j(bas)}`);
      for (const _ of L) { k++; const q = await D('f'), d = await D('durum'); yaz(/Dolmuşla geldin/.test(q.bildirim.join()) && !d.yolda && !d.bina && !d.engel && Math.abs(d.ayak) < 0.1, `${q.F0} → ${j(d)} · para ${q.para.join('→')}`); await cek(`durak${k}`); const y = await D('yuru', 'KeyW', 2), a = await D('yuru', 'KeyA', 2); yaz(y > 1 && a > 1, `  inince yürüdü: ileri ${y} m, sola ${a} m`); await D('yaya', ...L[k % L.length].slice(1, 3)); } }
    await s.context().close();
  }
  if (BOLUM.includes('telefon')) { const { s, D, cek } = await ac('mobil', true, 11); let n = 0; for (const [x, z, yon, sn] of [[-3975, -2866, -2.2, 12], [-4043, -3043, 0.9, 8]]) { await D('yaya', x, z, yon); await cek(`telefon${++n}`); const y = await D('yuru', 'KeyW', sn), d = await D('durum'); yaz(y > sn * 0.7 && !d.bina && Math.abs(d.ayak) < 0.15, `telefon ${x},${z}: ${sn} sn'de ${y} m · ${j(d)}`); await cek(`telefon${++n}`); } await s.context().close(); }
  if (BOLUM.includes('gece')) { const { s, D, cek } = await ac('', false, 21); let n = 0; for (const [x, z, yon] of [[-3975, -2866, -2.2], [-3930, -2836, 0.9], [-4043, -3043, 0.9], [-3812, -2742, 2.46]]) { await D('yaya', x, z, yon); await D('yuru', 'KeyW', 1.5); await cek(`gece${++n}`); } yaz(true, `gece ${n} görüntü`); await s.context().close(); }
} catch (e) { yaz(false, 'HATA ' + e.message.slice(0, 400)); } finally { await t?.close().catch(() => {}); sunucu.kill(); }
fs.writeFileSync(path.join(CIK, `${etiket}.json`), JSON.stringify(satir, null, 1)); console.log('— ÖZET —'); for (const q of satir) console.log(q.slice(0, 250)); console.log(kotu ? `${kotu} kusur` : 'hepsi tamam'); process.exit(kotu ? 1 : 0);
