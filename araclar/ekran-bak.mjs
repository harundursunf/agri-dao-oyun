// Telefon sürüş ekranına oyunu açmadan bakma: gerçek index.html, üsluplar, dokunmatik.js, surus-ekran.js, küçük harita ve yol tarifi; arkada oyundan bir resim.
//   node araclar/ekran-bak.mjs araba,sade,buyuk 873x393 [seçenek …]      → ciktilar/telefon-ekran/bak-<ekran>-<ölçü><ek>.png (~8 sn)
//   seçenekler: kip=arac|arazi|minibus|santiye|yaya|binek|balon|kayak  tur=sedan  hiz=47 (km/sa)  yakit=76  don=140 (direksiyon açısı)  bas=gaz|fren|KeyB
//               is="Yolcu → Hastane" (iş kartı)  bildir="yazı"  eylem="Yükle"  yola  vinc  menu  alt="alt yazı"  sinyal=1|-1  hedefsiz  arka=<resim>  cent=47,47,21  ek=<dosya adı eki>  js="…" (en son çalışır)
//   node araclar/ekran-bak.mjs araba,sade,buyuk 740x334 kart               Ayarlar'daki seçim kartlarının resimleri → ornek/varlik/ekran/<ekran>.webp (ekran değişince)
//   node araclar/ekran-bak.mjs dene                                       gerçek dokunuşlarla davranış (direksiyon turu, korna, sinyal, ekran değişimi)
// Kendi sunucusunu ve tarayıcısını açar, bitince kapatır.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = fileURLToPath(new URL('..', import.meta.url)), CIK = path.join(KOK, 'ciktilar/telefon-ekran'), PORT = 8320 + (process.pid % 400);
const ARG = process.argv.slice(2), sec = Object.fromEntries(ARG.filter((a) => !/^\d+x\d+$/.test(a)).slice(ARG[0] === 'dene' ? 1 : 1).map((a) => { const i = a.indexOf('='); return i < 0 ? [a, true] : [a.slice(0, i), a.slice(i + 1)]; }));
const DENE = ARG[0] === 'dene', EKRAN = DENE ? ['araba'] : (ARG[0] ?? 'araba,sade,buyuk').split(','), OLCU = ARG.filter((a) => /^\d+x\d+$/.test(a)); if (!OLCU.length) OLCU.push('873x393');
const ARKA = sec.arka ?? path.join(KOK, 'ciktilar/adim3/h10/cikti/yaz1-dogu-carsi.png');
const { chromium } = await import('file:///C:/agrioyun/node_modules/playwright-core/index.mjs');

// ---- sayfanın içinde çalışan kısım: oyunun yerine geçen küçük bağlam ----
const SAYFA = `
import * as THREE from './lib/three.module.js';
import { dokunmatikKur } from './dokunmatik.js';
import { surusEkranKur } from './surus-ekran.js';
import { miniHaritaKur, miniDokunKur, yerAdiKur } from './harita-tema.js';
import { yolAgiKur } from './yol-agi.js';
import { navigasyonKur } from './navigasyon.js';
import * as ekranlar from './telefon-ekran.js';
const S = __SEC__, $ = (id) => document.getElementById(id);
document.getElementById('durum')?.remove();
const sehir = await (await fetch('veri/sehir.json')).json();
const K = { x: -1510, y: 0, z: -2170, yon: 2.36, hiz: 0, vites: 'D' }, girdi = window.__girdi = { basili: {}, basildi: new Set(), tusuAldi(k) { return this.basildi.delete(k); } };
const kip = S.kip ?? 'arac', tur = S.tur ?? 'sedan', tuval = document.createElement('div'); document.body.prepend(tuval); tuval.style.cssText = 'position:fixed;inset:0;background:url(/arka.png) center/cover';
const ctx = window.__ctx = { d: { araba: { tur }, surus: { yakit: +(S.yakit ?? 76) } }, kip: { aktifAd: kip, konum: () => K }, isiklar: { sinyal: +(S.sinyal ?? 0), farKip: 'oto' }, harita: { acikMi: () => false }, garaj: { acikMi: () => false }, renderer: { domElement: tuval },
  sahne: new THREE.Scene(), zemin: { y: () => 0, yayaMi: null }, girdi, oyunUi: { duraklat() { window.__durdu = (window.__durdu ?? 0) + 1; } } };
if (S.yola) ctx.yolaDon = { onerilir: () => true, don() {} };
ctx.yolAgi = yolAgiKur(ctx, { sehir }); ctx.nav = navigasyonKur(ctx, {});
// adı olan geniş bir caddede, gidiş yönüne bakarak dur
const cadde = ctx.yolAgi.yollar.filter((y) => y.ad && /Ağrı/.test(y.ad) && y.n.length > 1).sort((a, b) => b.n.length - a.n.length)[0] ?? ctx.yolAgi.yollar.find((y) => y.ad);
{ const i = Math.min(cadde.n.length - 2, Math.floor(cadde.n.length * 0.4)), [ax, az] = cadde.n[i], [bx, bz] = cadde.n[i + 1]; K.x = ax; K.z = az; K.yon = Math.atan2(bx - ax, bz - az); }
if (S.yer) { const [x, z, y] = S.yer.split(',').map(Number); Object.assign(K, { x, z, yon: y ?? K.yon }); }
K.hiz = +(S.hiz ?? 47) / 3.6; if (kip === 'arazi') K.vites = '4H D'; if (kip === 'santiye') K.vites = { yukleyici: 'Yükleyici', kepce: 'Kepçe', dozer: 'Dozer' }[S.makine] ?? 'Yükleyici';
if (!S.hedefsiz) { const u = +(S.uzak ?? 900), hx = K.x + Math.sin(K.yon + 0.5) * u, hz = K.z + Math.cos(K.yon + 0.5) * u; ctx.nav.hedefAyarla({ x: hx, z: hz, ad: S.hedef ?? 'Bese Nine ile konuş' }); }
const yaz = (id, v) => { const e = $(id); if (e && e.textContent !== String(v)) e.textContent = v; };
if (S.is) { const k = document.createElement('div'); k.id = 'taksiKart'; k.style.cssText = 'position:fixed;padding:8px 14px;font-size:13px'; k.innerHTML = '<b style="color:#ffe7a8">Taksi</b><br>' + S.is; document.body.append(k); }
if (S.vinc) { const v = document.createElement('button'); v.type = 'button'; v.id = 'dokVinc'; v.innerHTML = '<span>Vinci sar</span>'; $('dokSag').prepend(v); }
const havaBtn = document.createElement('button'); havaBtn.id = 'havaBtn'; havaBtn.type = 'button'; havaBtn.textContent = 'Hava: Bulutlu'; $('sagDugmeler').append(havaBtn);
for (const [id, y] of [['garajBtn', 'Garaj'], ['avBtn', 'Ava çık']]) { const b = document.createElement('button'); b.id = id; b.type = 'button'; b.textContent = y; $('sagDugmeler').append(b); }
const ekran = surusEkranKur(ctx, {}); dokunmatikKur({ girdi, ctx, ses: { baslat() {}, sessiz: false }, $ });
const mini = miniHaritaKur(ctx, { canvas: $('harita'), sehir, mobil: true, yerler: [] }); ctx.yerAdi = yerAdiKur(ctx, { sehir }); miniDokunKur($('harita'), { dokun: () => { window.__harita = (window.__harita ?? 0) + 1; }, tut() {} });
$('haritaBtn').addEventListener('click', () => { window.__harita = (window.__harita ?? 0) + 1; });
if (S.eylem) { $('etkilesim').style.display = 'block'; $('etkilesim').textContent = 'F · ' + S.eylem; }
if (S.bildir) { $('bildirim').style.display = 'block'; $('bildirim').textContent = S.bildir; }
if (S.menu) setTimeout(() => $('ayarBtn').click(), 500);
if (S.alt) { const a = document.createElement('div'); a.id = 'hkAlt'; a.className = 'gor'; a.innerHTML = S.alt; document.body.append(a); }
if (S.tarla) { const t = document.createElement('div'); t.id = 'tarlaHud'; t.className = 'acik'; t.innerHTML = '<span class="th-bas">Karabulak · 12 dönüm</span><span class="th-alet">Pulluk (İnik)</span><div class="th-cubuk"><div class="th-dolgu" style="width:35%"></div></div><span class="th-yuzde">Sürüm %35</span>'; document.body.append(t); }
const ornekMetin = await (await fetch('tarla.js')).text(), ust = ornekMetin.match(/s\\.textContent = \`([^\`]*)\`/)?.[1]; if (ust && (S.tarla || /traktor|bicerdover/.test(tur))) { const st = document.createElement('style'); st.textContent = ust; document.head.append(st); const b = document.createElement('button'); b.id = 'dokTarlaBtn'; b.className = 'gorunur'; b.textContent = 'Aleti indir'; document.body.append(b); }
let t0 = performance.now(), mt = 0;
const kare = (t) => { const dt = Math.min(0.1, (t - t0) / 1000); t0 = t; ctx.nav.guncelle(dt); ekran.guncelle(dt, K); girdi.basildi.clear();
  if (t - mt > 100) { mt = t; const h = ekran.hedefBilgi().hedef, l = h ? [{ x: h.x, z: h.z, renk: '#ff5a3c', kenarda: true }] : []; const a0 = performance.now(); mini.ciz(K, { isaretler: l }); (window.__sure ??= []).push(performance.now() - a0); ctx.yerAdi.guncelle(K); yaz('hiz', Math.round(K.hiz * 3.6)); yaz('vites', K.vites); yaz('saatGosterge', '14:20'); yaz('yakit', ctx.d.surus.yakit); $('yakitSpan').style.display = kip === 'arac' ? '' : 'none'; yaz('rakim', '1.612'); }
  requestAnimationFrame(kare); }; requestAnimationFrame(kare);
window.__ekranlar = ekranlar; window.__K = K; window.__hazir = true;`;

const srv = spawn(process.execPath, [path.join(KOK, 'ornek/sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms)); let tar = null;
try {
  for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${PORT}/index.html`); break; } catch { await bekle(100); } }
  tar = await chromium.launch({ channel: 'msedge', headless: true });
  fs.mkdirSync(CIK, { recursive: true });
  const [cl, cr, cb] = String(sec.cent ?? '0,0,0').split(',').map(Number);
  const ac = async (ekran, olcu, ek = {}) => {
    const [w, h] = olcu.split('x').map(Number), s = { ...sec, ...ek };
    const bag = await tar.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +(sec.dpr ?? 2), hasTouch: true, isMobile: true }), p = await bag.newPage();
    p.on('pageerror', (e) => { console.log('SAYFA HATASI:', e.message); process.exitCode = 1; }); p.on('console', (m) => { if (/error|warn/.test(m.type())) console.log(m.type() + ':', m.text().slice(0, 300)); });
    await p.route('**/arka.png', (r) => r.fulfill(fs.existsSync(ARKA) ? { body: fs.readFileSync(ARKA), contentType: 'image/png' } : { status: 204 })); // resim yoksa düz zemin
    await p.route(/\/bak\.html/, async (r) => { let html = fs.readFileSync(path.join(KOK, 'ornek/index.html'), 'utf8').replace(/<script type="module" src="acilis\.js"><\/script>/, '').replace(/<link rel="modulepreload"[^>]*>/g, ''); if (cl || cr || cb) html = html.replace(/env\(safe-area-inset-(\w+)[^)]*\)/g, (_, y) => ({ left: cl, right: cr, bottom: cb }[y] ?? 0) + 'px'); r.fulfill({ body: html.replace('</body>', () => `<script type="module">${SAYFA.replace('__SEC__', () => JSON.stringify(s))}</script></body>`), contentType: 'text/html; charset=utf-8' }); });
    if (cl || cr || cb) await p.route(/\.css$/, async (r) => { const y = new URL(r.request().url()).pathname; r.fulfill({ body: fs.readFileSync(path.join(KOK, 'ornek', y), 'utf8').replace(/env\(safe-area-inset-(\w+)[^)]*\)/g, (_, q) => ({ left: cl, right: cr, bottom: cb }[q] ?? 0) + 'px'), contentType: 'text/css; charset=utf-8' }); });
    await p.goto(`http://127.0.0.1:${PORT}/bak.html?intro=0&ekran=${ekran}`); await p.waitForFunction('window.__hazir', null, { timeout: 30000 }); await p.waitForTimeout(+(sec.bekle ?? 1800));
    return p;
  };
  if (DENE) { const { dene } = await import('./ekran-bak-dene.mjs'); await dene({ ac, bekle }); }
  else for (const o of OLCU) await Promise.all(EKRAN.map(async (e) => { // ekranlar yan yana çekilir
    const p = await ac(e, o);
    if (sec.don) await p.evaluate((d) => { const s = document.querySelector('#dokDireksiyon .simit'); s.style.transform = `rotate(${d}deg)`; }, sec.don);
    if (sec.bas) await p.evaluate((b) => document.querySelector(`#dokunmatik [data-dok="${b}"]`)?.classList.add('etkin'), sec.bas);
    if (sec.js) { const r = await p.evaluate(sec.js); if (r !== undefined) console.log(typeof r === 'string' ? r : JSON.stringify(r)); await p.waitForTimeout(400); }
    if (sec.bas) await p.waitForTimeout(300);
    if (sec.kart) { // küçültülüp webp olur
      const u = await p.evaluate(async ([b, G]) => { const r = new Image(); r.src = 'data:image/png;base64,' + b; await r.decode(); const c = document.createElement('canvas'); c.width = G; c.height = Math.round((G * r.height) / r.width); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(r, 0, 0, c.width, c.height); return [c.toDataURL('image/webp', 0.82).split(',')[1], c.width, c.height]; }, [(await p.screenshot()).toString('base64'), 492]);
      const yol = path.join(KOK, 'ornek/varlik/ekran', `${e}.webp`); fs.mkdirSync(path.dirname(yol), { recursive: true }); fs.writeFileSync(yol, Buffer.from(u[0], 'base64')); console.log(path.relative(KOK, yol), `${u[1]}×${u[2]}`, (fs.statSync(yol).size / 1024).toFixed(0) + ' KB'); await p.context().close(); return;
    }
    const yol = path.join(CIK, `bak-${e}-${o}${sec.ek ?? ''}.png`); await p.screenshot({ path: yol }); const su = await p.evaluate(() => { const s = [...window.__sure].sort((a, b) => a - b); return `harita ${window.__miniHarita.bicim}: orta ${s[s.length >> 1]?.toFixed(1)} ms, en çok ${s.at(-1)?.toFixed(1)} ms`; });
    console.log(path.relative(KOK, yol), su); await p.context().close();
  }));
} finally { await tar?.close(); srv.kill(); }
