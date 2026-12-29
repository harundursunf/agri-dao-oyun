// Ekran işinin oyun içi denemesi: menü, sürüş ekranı, harita, ipuçları, yola dönme, ilçeler arası yol, telefon yerleşimi.
// GitHub sunucusunda ya da Colab'da koşar (UZAK=1); bu bilgisayarda koşmaz, tarayıcı açar.
//   DAL=deneme-ekran node araclar/ilce-uzak.mjs kos "node araclar/ekran-dene.mjs acilis surus" "MOBIL=1 node araclar/ekran-dene.mjs yerlesim harita"
//   node araclar/ekran-dene.mjs <adım ...>     adımlar: acilis surus harita ipucu yoladon ilce devam is yerlesim (birkaçı bir arada olur)
//   MOBIL=1: 915×412 dokunmatik · KUCUK=1: 667×375 dokunmatik · ikisi de yoksa bilgisayar 1280×720 · DAKIKA=18: bütün koşunun sınırı
// Her denetim bir satır basar: "tamam  ad  ayrıntı" ya da "HATA   ad  ayrıntı". Son satır toplamı ve kalan HATA adlarını verir. Görüntü: ciktilar/ilce-oyun/ekran/
// Ekran kartı yok, oyun yavaş: sabit bekleme kullanılmaz, durum beklenir. Görüntü dışında çizim çağrıları boşa gider (oyun hızlanır).
// Bulunmayan öğe denemeyi durdurmaz; HATA yazılır, sıradaki denetime geçilir. Kuru deneme: KURU=1 PLAYWRIGHT=<sahte modül>
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { pathToFileURL } from 'node:url';

const KOK = path.join(import.meta.dirname, '..'), KURU = !!process.env.KURU, UZAK = !!process.env.UZAK;
const KUCUK = !!process.env.KUCUK, TEL = KUCUK || !!process.env.MOBIL, ETIKET = KUCUK ? 'kucuk' : TEL ? 'telefon' : 'pc';
const EKRAN = KUCUK ? { width: 667, height: 375 } : TEL ? { width: 915, height: 412 } : { width: 1280, height: 720 };
const PORT = +(process.env.PORT ?? 8265), CIK = path.join(KOK, 'ciktilar/ilce-oyun/ekran'), T0 = Date.now(), SINIR = +(process.env.DAKIKA ?? 18) * 60e3;
const EK = TEL ? '&dokunmatik&mobil' : '&kalite=dusuk', HAZIR_MS = KURU ? 200 : 600e3;
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- sonuç satırları ----
const sonuc = [], fotoSay = {}; let adimAd = '';
export function ol(ad, iyi, ayrinti = '') {
  const q = { ad: `${adimAd}.${ad}`, iyi: !!iyi }; sonuc.push(q);
  console.log(`${q.iyi ? 'tamam ' : 'HATA  '} ${q.ad}  ${String(ayrinti ?? '').replace(/\s+/g, ' ').slice(0, 260)}`); return q.iyi;
}
const not = (yazi) => console.log(`       ${adimAd}: ${String(yazi).replace(/\s+/g, ' ').slice(0, 300)}`);

// ---- saf hesaplar (node'da denenir) ----
// Üst üste binen kutular. K: [{ ad, l, t, r, b, soy: [kapsayan sıra numaraları] }]; iç içe olanlar ve aynı düğmenin parçaları sayılmaz.
export function binenler(K, enAz = 24, oran = 0.08) {
  const c = [];
  for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) {
    const a = K[i], b = K[j]; if (a.soy?.includes(b.no) || b.soy?.includes(a.no) || (a.kume != null && a.kume === b.kume)) continue;
    const w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t); if (w <= 1 || h <= 1) continue;
    const alan = w * h, kucuk = Math.min((a.r - a.l) * (a.b - a.t), (b.r - b.l) * (b.b - b.t));
    if (alan >= enAz && alan / kucuk >= oran) c.push({ a: a.ad, b: b.ad, alan: Math.round(alan), oran: +(alan / kucuk).toFixed(2) });
  }
  return c.sort((p, q) => q.alan - p.alan);
}
// Birbirine enAz pikselden yakın duran düğmeler (üst üste binenler ayrı sayılır)
export function yakinlar(K, enAz = 8) {
  const c = [];
  for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) {
    const a = K[i], b = K[j]; if (a.soy?.includes(b.no) || b.soy?.includes(a.no)) continue;
    const dx = Math.max(a.l - b.r, b.l - a.r), dy = Math.max(a.t - b.b, b.t - a.b); if (dx < 0 && dy < 0) continue;
    const d = Math.hypot(Math.max(0, dx), Math.max(0, dy)); if (d < enAz - 0.5) c.push({ a: a.ad, b: b.ad, ara: +d.toFixed(1) });
  }
  return c.sort((p, q) => p.ara - q.ara);
}
// Haritadaki yazılar: aynı yere iki kez yazılan aynı söz (gölge) tek sayılır
export function yaziBinme(Y) {
  const T = [], binen = []; let kume = 0; // y: { tuval, ad, K: [[l, t, r, b], …] } (eğik yazıda birden çok kutu)
  for (const y of Y) if (!T.some((q) => q.ad === y.ad && q.tuval === y.tuval && Math.abs(q.K[0][0] - y.K[0][0]) < 4 && Math.abs(q.K[0][1] - y.K[0][1]) < 4)) T.push({ ...y, kume: kume++ });
  for (const tuval of new Set(T.map((q) => q.tuval))) {
    const gor = new Set(), kutu = T.filter((q) => q.tuval === tuval).flatMap((q) => q.K.map(([l, t, r, b]) => ({ ad: q.ad, kume: q.kume, l: l + 1, t: t + 1, r: r - 1, b: b - 1 })));
    for (const c of binenler(kutu, 12, 0.05)) { const a = c.a + '×' + c.b; if (!gor.has(a)) { gor.add(a); binen.push(c); } } }
  return { say: T.length, binen };
}
const liste = (L, n = 6) => L.slice(0, n).map((q) => (q.b ? `${q.a} × ${q.b}${q.ara != null ? ` ${q.ara}px` : ` ${Math.round(q.oran * 100)}%`}` : q)).join(' ; ') + (L.length > n ? ` … (+${L.length - n})` : '');

// ---- sayfanın içine konanlar (oyunun dosyasına dokunmadan) ----
function sayfaKur({ gercekMenu }) {
  if (gercekMenu) { Object.defineProperty(navigator, 'webdriver', { get: () => false }); try { localStorage.setItem('agrida_ilceler_v1', JSON.stringify({ surum: 1, bas: 'dogubayazit', acik: ['dogubayazit', 'merkez', 'diyadin', 'taslicay', 'eleskirt', 'hamur', 'tutak', 'patnos'] })); } catch {} } // yoksa menü deneme tarayıcısında kendiliğinden geçiliyor; ilçeler açık: ilk soru çıkmasın
  const P = globalThis.WebGL2RenderingContext?.prototype;
  if (P) for (const ad of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = P[ad]; P[ad] = function (...a) { if (!window.__cizme) return o.apply(this, a); }; }
  // oyunun ctx nesnesi: etkileşim kayıtlarının koşul işlevine verilir, oradan alınır (ornek.js window.__ctx koyarsa gerek kalmaz)
  const koy = Map.prototype.set;
  Map.prototype.set = function (k, v) {
    if (!window.__ctx && v && typeof v === 'object' && typeof v.eylem === 'function' && 'yazi' in v) { const q = v.kosul; v.kosul = (c) => { if (!window.__ctx) window.__ctx = c; return q ? q(c) : true; }; }
    return koy.call(this, k, v);
  };
  // tuvale yazılanlar: window.__yazi bir dizi iken yeri ve boyuyla kaydedilir
  const C = globalThis.CanvasRenderingContext2D?.prototype, yaz = C?.fillText;
  if (C) C.fillText = function (s, x, y, ...ek) {
    if (window.__yazi && this.canvas && String(s).trim()) try { // harita önce ekranda olmayan bir tuvale çizilip kopyalanıyor: her tuval ayrı numara
      const no = (window.__tuvalNo ??= new Map()), c = this.canvas; if (!no.has(c)) no.set(c, no.size); const m = this.measureText(s), T = this.getTransform();
      const x0 = x - m.actualBoundingBoxLeft, x1 = x + m.actualBoundingBoxRight, y0 = y - m.actualBoundingBoxAscent, y1 = y + m.actualBoundingBoxDescent, n = Math.abs(T.b) > 0.02 ? Math.max(1, Math.ceil((x1 - x0) / Math.max(4, y1 - y0))) : 1, K = [];
      for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, P = [[a, y0], [b, y0], [a, y1], [b, y1]].map(([u, v]) => [T.a * u + T.c * v + T.e, T.b * u + T.d * v + T.f]), X = P.map((q) => q[0]), Y = P.map((q) => q[1]); K.push([Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]); }
      if (K.some((q) => q[2] > 0 && q[3] > 0 && q[0] < c.width && q[1] < c.height)) window.__yazi.push({ tuval: no.get(c), ad: String(s), K });
    } catch { /* ölçülemeyen yazı atlanır */ }
    return yaz.call(this, s, x, y, ...ek);
  };
  const D = (window.__dene = {});
  D.kare = async (n = 3) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r)); };
  D.gorunur = (e) => {
    if (!e || !e.isConnected) return false; if (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    for (let q = e; q && q !== document.documentElement; q = q.parentElement) if (+getComputedStyle(q).opacity < 0.05) return false;
    const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1;
  };
  D.ad = (e) => { const q = e.closest('[id]'), y = (e.innerText || e.textContent || e.getAttribute?.('aria-label') || e.title || '').trim().replace(/\s+/g, ' ').slice(0, 18); return (e.id ? '#' + e.id : (q ? '#' + q.id + '>' : '') + e.tagName.toLowerCase()) + (y ? `"${y}"` : ''); };
  // seçici ya da yazı ile görünen öğe; kap: arama yeri. Yazı: /ifade/i biçiminde metin
  D.bul = (sec, kap = 'body') => {
    const K = [...document.querySelectorAll(kap)].filter(D.gorunur); if (!K.length) return null;
    if (!sec.startsWith('yazi:')) { for (const s of sec.split('||')) for (const k of K) for (const e of k.matches(s) ? [k] : k.querySelectorAll(s)) if (D.gorunur(e)) return e; return null; }
    const R = new RegExp(sec.slice(5), 'i'), aday = [];
    for (const k of K) for (const e of k.querySelectorAll('button,a,label,option,[role=button],[role=tab],[data-ilce],[data-il],g,text,span,b')) if (D.gorunur(e) && R.test((e.textContent ?? '').trim())) aday.push(e);
    return aday.sort((a, b) => (b.matches('button,a,[role=button],[role=tab]') - a.matches('button,a,[role=button],[role=tab]')) || (a.textContent.length - b.textContent.length))[0] ?? null;
  };
  // dokunulacak yer: ortası ekranda mı, üstünü başka bir şey örtüyor mu
  D.yer = (sec, kap) => {
    const e = D.bul(sec, kap); if (!e) return null; e.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, u = document.elementFromPoint(x, y);
    return { ad: D.ad(e), x, y, w: r.width, h: r.height, kapali: !!e.disabled, ortulu: u && (u === e || e.contains(u) || u.contains(e)) ? '' : u ? D.ad(u) : 'ekran dışı' };
  };
  D.metin = (sec) => { const e = document.querySelector(sec); return D.gorunur(e) ? (e.innerText ?? e.textContent ?? '').trim().replace(/\s+/g, ' ') : ''; };
  D.menu = () => document.documentElement.classList.contains('menu-acik') || D.gorunur(document.getElementById('acilisMenu')) || D.gorunur(document.getElementById('girisPerde'));
  D.durum = () => {
    const c = window.__ctx, S = window.__surus, n = c?.nav ?? window.__nav; let nav = null; try { nav = n?.durum?.() ?? null; } catch {}
    return { ctx: !!c, kip: window.__oyun?.kip ?? null, x: window.__oyun?.x ?? 0, z: window.__oyun?.z ?? 0, hiz: S?.hiz ?? 0, yakit: S?.yakit ?? null, para: window.__oyun?.para ?? null, menu: D.menu(),
      navVar: !!n, aktif: !!n?.aktif?.(), nav: nav ? { ad: nav.hedef?.ad ?? '', x: nav.hedef?.x ?? null, z: nav.hedef?.z ?? null, kalan: nav.kalan ?? null, sapti: nav.sapti ?? null, yon: nav.yon ?? null, donus: !!nav.donus } : null, rota: n?.rotaNoktalari?.()?.length ?? 0 };
  };
  // ekrandaki parçalar: düğmeler, yazılar (satır kutusu), direksiyon, pedal, küçük harita
  D.topla = () => {
    const W = innerWidth, H = innerHeight, L = [], no = new Map(), BOLGE = '#dokDireksiyon,#dokJoy,#dokGaz,#dokFren,#harita', DUGME = 'button,a[href],input,select,textarea,[role=button],[role=tab]';
    for (const e of document.body.querySelectorAll('*')) {
      if (/^(SCRIPT|STYLE|OPTION|BR)$/.test(e.tagName)) continue;
      const dugme = e.matches(DUGME), bolge = e.matches(BOLGE); let r = null;
      if (dugme || bolge) r = e.getBoundingClientRect();
      else { // yalnız kendi yazısı olan öğe; kutu yazının kendisi kadar
        const T = [...e.childNodes].filter((q) => q.nodeType === 3 && q.data.trim()); if (!T.length || e.closest(DUGME) !== null) continue;
        for (const t of T) { const g = document.createRange(); g.selectNodeContents(t); const q = g.getBoundingClientRect(); if (q.width > 0) r = r ? { left: Math.min(r.left, q.left), top: Math.min(r.top, q.top), right: Math.max(r.right, q.right), bottom: Math.max(r.bottom, q.bottom) } : q; }
      }
      if (!r || !D.gorunur(e)) continue;
      if (!dugme && !bolge && parseFloat(getComputedStyle(e).fontSize) >= 28) { const p = r.bottom - r.top; r = { left: r.left, right: r.right, top: r.top + p * 0.14, bottom: r.bottom - p * 0.2 }; } // büyük rakam: satır kutusunun üstü ve altı boştur
      let l = r.left, t = r.top, sg = r.right, a = r.bottom, kayar = false; if (sg - l < 2 || a - t < 2 || (sg - l) * (a - t) > W * H * 0.6) continue;
      const disari = l < -1.5 || t < -1.5 || sg > W + 1.5 || a > H + 1.5;
      for (let q = e.parentElement; q && q !== document.body; q = q.parentElement) { const s = getComputedStyle(q); if (s.overflowX !== 'visible' || s.overflowY !== 'visible') { const k = q.getBoundingClientRect(); if (/auto|scroll/.test(s.overflowX + s.overflowY)) kayar = true; l = Math.max(l, k.left); t = Math.max(t, k.top); sg = Math.min(sg, k.right); a = Math.min(a, k.bottom); } }
      if (sg - l < 2 || a - t < 2) continue; // kırpılıp hiç görünmeyen
      const k = { no: L.length, ad: D.ad(e), l, t, r: sg, b: a, dugme, bolge, disari: disari && !kayar, soy: [] };
      if (dugme) { // gerçek dokunma alanı: ortadan ±21 px'te de aynı düğme mi (::before ile büyütülmüş olabilir)
        const mx = (l + sg) / 2, my = (t + a) / 2, vur = (x, y) => { const u = document.elementFromPoint(Math.min(W - 1, Math.max(0, x)), Math.min(H - 1, Math.max(0, y))); return !!u && (u === e || e.contains(u)); };
        k.w = Math.round(sg - l); k.h = Math.round(a - t); k.dar = (sg - l < 43.5 && !(vur(mx - 21, my) && vur(mx + 21, my))) || (a - t < 43.5 && !(vur(mx, my - 21) && vur(mx, my + 21)));
        k.tutmaz = getComputedStyle(e).pointerEvents === 'none';
      }
      no.set(e, k.no); for (let q = e.parentElement; q; q = q.parentElement) if (no.has(q)) k.soy.push(no.get(q)); L.push(k);
    }
    return L;
  };
}

// ---- tarayıcı, sunucu ----
let tarayici = null, sunucu = null, acikSayfa = null; const hatalar = [];
async function sayfaAc({ gercekMenu = false, adres = '' } = {}) {
  await acikSayfa?.c.close().catch(() => {}); acikSayfa = null;
  const c = await tarayici.newContext({ viewport: EKRAN, deviceScaleFactor: 1, hasTouch: TEL, isMobile: TEL }), s = await c.newPage(); s.setDefaultTimeout(60e3);
  s.on('pageerror', (e) => hatalar.push('SAYFA ' + (e.stack ?? e.message).split('\n').slice(0, 3).join(' | ')));
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404|Failed to load resource/.test(m.text())) hatalar.push('KONSOL ' + m.text()); });
  s.on('crash', () => { hatalar.push('SEKME ÇÖKTÜ (bellek?)'); s.close().catch(() => {}); });
  await s.addInitScript(sayfaKur, { gercekMenu });
  const cdp = TEL ? await c.newCDPSession(s).catch(() => null) : null;
  acikSayfa = { c, s, cdp }; const b = Date.now();
  await s.goto(`http://localhost:${PORT}/?ilce=dogubayazit&hava=acik&denemeparasiz${gercekMenu ? '' : '&saat=11&mevsim=yaz&intro=0'}${EK}${adres}`, { timeout: 180e3 });
  await hazirBekle(s); not(`oyun ${((Date.now() - b) / 1000).toFixed(0)} sn'de hazır`); return acikSayfa;
}
async function hazirBekle(s) {
  await s.waitForFunction(() => /FPS/.test(document.getElementById('olcum')?.textContent ?? '') || /Hata:/.test(document.body?.innerText ?? ''), null, { timeout: HAZIR_MS, polling: 500 });
  const h = await s.evaluate(() => document.body.innerText.match(/Hata:.*/)?.[0] ?? ''); if (h) throw new Error('oyun açılmadı: ' + h);
  await s.evaluate(() => { window.__cizme = true; });
}
// menüsü geçilmiş ortak sayfa: surus, harita, yoladon, ilce, yerlesim aynı sayfayı kullanır
async function ortak() {
  if (acikSayfa?.ortak && !acikSayfa.s.isClosed?.()) { await temizle(acikSayfa); return acikSayfa; }
  const q = await sayfaAc(); q.ortak = true;
  await q.s.waitForFunction(() => { if (document.documentElement.classList.contains('menu-acik')) document.getElementById('menuBasla')?.click(); return !window.__dene.menu(); }, null, { timeout: 120e3, polling: 400 });
  if (!(await oldu(q.s, () => !!window.__ctx, null, 60))) not('ctx alınamadı: ornek.js\'e "window.__ctx = ctx; // deneme" gerekir');
  return q;
}
async function temizle({ s }) { // önceki adımdan kalan açık ekranlar
  await s.evaluate(() => { const c = window.__ctx; for (const f of [() => c?.harita?.kapat?.(), () => c?.garaj?.kapat?.(), () => { const t = document.getElementById('telefon'); if (window.__dene.gorunur(t)) document.getElementById('telBtn')?.click(); }, () => (c?.nav ?? window.__nav)?.iptal?.()]) try { f(); } catch {} });
  await s.evaluate(() => { if (window.__dene.gorunur(document.getElementById('haritaModal'))) document.getElementById('haritaKapat')?.click(); });
}
// durum bekleme: olursa true, süre dolarsa false (hata atmaz)
const oldu = (s, f, arg = null, sn = 30) => s.waitForFunction(f, arg, { timeout: KURU ? 50 : sn * 1000, polling: 250 }).then(() => true, () => { if (s.isClosed()) throw new Error('sayfa kapandı'); return false; });
const durum = async (s) => (await s.evaluate(() => window.__dene.durum())) ?? {};
const metin = async (s, sec) => (await s.evaluate((q) => window.__dene.metin(q), sec)) ?? '';
const kareler = (s, n = 3) => s.evaluate((k) => window.__dene.kare(k), n);
async function foto(ad) {
  const { s } = acikSayfa ?? {}; if (!s || (fotoSay[adimAd] = (fotoSay[adimAd] ?? 0) + 1) > 3) return;
  try {
    await s.evaluate(async () => { window.__cizme = false; await window.__dene.kare(3); }); const d = `${ETIKET}-${adimAd}-${ad}.jpg`;
    await s.screenshot({ path: path.join(CIK, d), type: 'jpeg', quality: 70, timeout: 180e3 }); not('görüntü ' + d);
  } catch (e) { not('görüntü alınamadı: ' + e.message.slice(0, 120)); } finally { await s.evaluate(() => { window.__cizme = true; }).catch(() => {}); }
}
const vur = ({ s }, x, y) => (TEL ? s.touchscreen.tap(x, y) : s.mouse.click(x, y));
// Öğeye oyuncu gibi dokunur. Yoksa null; örtülüyse yine dokunur ve kim örttüğünü döndürür
async function dokun(q, sec, kap) {
  const y = await q.s.evaluate(([a, b]) => window.__dene.yer(a, b), [sec, kap]); if (!y) return null;
  await vur(q, y.x, y.y); return y;
}
const tus = async ({ s }, kod) => { await s.keyboard.press(kod); await kareler(s, 2); };
// gaz: telefonda gerçek parmak (pedal), bilgisayarda W. Dönen işlev bırakır
async function gaz(q) {
  if (TEL && q.cdp) {
    const y = await q.s.evaluate(() => window.__dene.yer('#dokGaz'));
    if (y) { await q.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: y.x, y: y.y }] }); return () => q.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }).catch(() => {}); }
    not('gaz pedalı (#dokGaz) yok, klavyeyle sürülüyor');
  }
  await q.s.keyboard.down('KeyW'); return () => q.s.keyboard.up('KeyW').catch(() => {});
}
// arabayı kımıldat: en az m metre gitti mi
async function sur(q, m = 6, sn = 60) {
  const a = await durum(q.s), birak = await gaz(q);
  const g = await oldu(q.s, ([x, z, m]) => Math.hypot(window.__oyun.x - x, window.__oyun.z - z) > m, [a.x, a.z, m], sn); await birak(); return g;
}
// yolun üstünde, yol yönünde bir yer: verilen noktaya en yakın
const yolYeri = (s, x, z) => s.evaluate(([x, z]) => {
  const A = window.__yolAgi, p = A?.enYakinYol?.(x, z, 2500); if (!p) return null; let yon = 0, en = 1e9;
  for (let k = 0; k < 72; k++) { const a = (k * Math.PI) / 36, q = A.enYakinYol(p.x + Math.sin(a) * 14, p.z + Math.cos(a) * 14); if (q && q.d < en) { en = q.d; yon = a; } } return { x: p.x, z: p.z, yon };
}, [x, z]);
const git = (s, x, z, kip = 'arac', yon = 0) => s.evaluate(([x, z, k, y]) => { window.__oyun.testGit(x, z, k, y); return window.__dene.kare(4); }, [x, z, kip, yon]);
const IL_DUGME = 'yazi:^tüm ilçeler$'; // büyük haritadaki "İlçe / Tüm ilçeler" anahtarı
const uzak = (a, b) => Math.hypot((a?.x ?? 1e9) - (b?.x ?? 0), (a?.z ?? 1e9) - (b?.z ?? 0));

// ---- harita açma: oyuncu gibi ----
const haritaAcik = (s) => s.evaluate(() => !!window.__dene.gorunur(document.getElementById('haritaModal')));
async function haritaAc(q) {
  if (await haritaAcik(q.s)) return true;
  if (TEL) { const y = await dokun(q, '#haritaBtn||#harita'); if (!y) { ol('harita düğmesi', false, '#haritaBtn görünmüyor'); await tus(q, 'KeyH'); } else if (y.ortulu) ol('harita düğmesi', false, `üstünü ${y.ortulu} örtüyor`); } else await tus(q, 'KeyH');
  return oldu(q.s, () => window.__dene.gorunur(document.getElementById('haritaModal')), null, 60);
}
async function haritaKapat(q) { if (!(await haritaAcik(q.s))) return true; if (TEL) await dokun(q, '#haritaKapat'); else await tus(q, 'Escape'); return oldu(q.s, () => !window.__dene.gorunur(document.getElementById('haritaModal')), null, 20); }

const telefonGorunur = () => window.__dene.gorunur(document.getElementById('telefon'));
async function telefonAc(q) { // telefonda düğme "Menü" kutusunun içinde olabilir
  if (!TEL) await tus(q, 'KeyT'); else if (!(await dokun(q, '#telBtn'))) { await dokun(q, '#ayarBtn'); await kareler(q.s, 3); if (!(await dokun(q, '#telBtn'))) await tus(q, 'KeyT'); }
  return oldu(q.s, telefonGorunur, null, 20);
}

// ================= ADIMLAR =================
const ADIM = {};

// İlk kez açan biri: menüden sürüşe kaç dokunuş
ADIM.acilis = { dk: 12, async kos() {
  const q = await sayfaAc({ gercekMenu: true }), { s } = q;
  const yuru = async (kim) => { // o an ekranda duran ana düğmeye bas, sürüş başlayana kadar
    ol(`${kim} menü`, await oldu(s, () => window.__dene.menu() && (!window.__introBitti || window.__introBittiMi) && !!window.__dene.bul('#menuBasla||#acilisMenu button'), null, 120), await metin(s, '#menuDugmeler'));
    if (kim === 'ilk') await foto('menu');
    let say = 0; const iz = []; let onceki = '';
    for (; say < 20 && (await durum(s)).menu; say++) {
      let y = null; for (const [a, kap] of [['#girisPerde .girisDugme'], ['#girisPerde'], ['#basBasla||.basBasla||#ilceDevam'], ['yazi:^(başla|devam|oyna|yola çık|sür)', '#acilisMenu'], ['#menuBasla']]) {
        y = await s.evaluate(([a, k]) => window.__dene.yer(a, k), [a, kap]); if (y && !y.kapali) break; y = null; }
      if (!y) { ol(`${kim} düğme`, false, 'menüde basılacak ana düğme yok · ' + (await metin(s, '#acilisMenu')).slice(0, 120)); break; }
      if (y.ortulu && !/girisPerde/.test(y.ad)) ol(`${kim} düğme`, false, `${y.ad} üstünü ${y.ortulu} örtüyor`);
      const iz0 = await s.evaluate(() => document.getElementById('girisPerde')?.innerText ?? document.getElementById('menuAltPanel')?.innerText ?? ''); await vur(q, y.x, y.y); iz.push(y.ad.replace(/^#/, '').slice(0, 26));
      const degisti = await oldu(s, (o) => !window.__dene.menu() || (document.getElementById('girisPerde')?.innerText ?? document.getElementById('menuAltPanel')?.innerText ?? '') !== o, iz0, 45);
      if (!degisti) { if (onceki === y.ad) { ol(`${kim} düğme`, false, `${y.ad} iki kez basıldı, ekran değişmedi`); say++; break; } onceki = y.ad; } else onceki = '';
    }
    const b = await durum(s); ol(`${kim} başladı`, !b.menu && !!b.kip, `${say} dokunuş · kip ${b.kip} · ${iz.join(' → ')}`); return { say, b };
  };
  const ilk = await yuru('ilk');
  if (!ilk.b.menu) {
    // hikâye metni ve kişileri menü kapanınca yüklenir; hedef kartı onlarla gelir (ekran kartsız makinede saniyeler sürer): süre ve kare sayısı yazılır
    const h0 = Date.now(), k0 = await s.evaluate(() => { window.__kareSay = 0; const f = () => { window.__kareSay++; if (window.__kareSay < 1e5) requestAnimationFrame(f); }; requestAnimationFrame(f); return 0; });
    const hedefli = await oldu(s, () => !!window.__dene.metin('#seKart') || window.__dene.durum().aktif, k0, 60); const kareN = await s.evaluate(() => window.__kareSay);
    not(`ilk hedef ${hedefli ? '' : 'GELMEDİ, '}${((Date.now() - h0) / 1000).toFixed(1)} sn ve ${kareN} karede`); ilk.b = await durum(s);
    const yurur = ilk.b.kip === 'yaya', yol = yurur ? 2 : 6; ol(yurur ? 'yürüyüş' : 'sürüş', await sur(q, yol, 90), `${TEL && !yurur ? 'gaz pedalı' : 'W'} ile ${yol} m`); // hikâye yürüyerek başlar, usta 6 m önde
    const n = await durum(s);
    ol('ilk hedef', n.aktif || !!(await metin(s, '#seKart')), n.nav ? `${n.nav.ad} · ${Math.round(n.nav.kalan ?? 0)} m` : (await metin(s, '#seKart')) || 'ilk kez oynayana hedef gösterilmiyor');
    await foto('ilk-surus');
  }
  await s.reload({ timeout: 180e3 }); await hazirBekle(s);
  await s.evaluate(() => { window.__perde = { enCok: 0, kare: 0 }; const f = () => { const e = document.getElementById('hkPerde'); if (e && !e.classList.contains('gor')) { const c = getComputedStyle(e); window.__perde.kare++; if (c.visibility !== 'hidden') window.__perde.enCok = Math.max(window.__perde.enCok, +c.opacity); } requestAnimationFrame(f); }; f(); });
  const iki = await yuru('dönen');
  await oldu(s, () => window.__perde.kare > 3, null, 40); const prd = await s.evaluate(() => window.__perde); ol('başlarken ekran kararmıyor', prd.kare > 3 && prd.enCok === 0, `hikâye perdesi en çok ${prd.enCok} · ${prd.kare} kare`);
  if (!iki.b.menu) { // duraklat: bilgisayarda Esc, telefonda Telefon › Menü
    if (TEL) { await telefonAc(q); await dokun(q, '#telMenu'); } else { // ortada kapanmakta olan bir pencere varken Esc oyunu durdurmaz (oyun-ui.js baskaAcik): ilk basış tutmazsa ortada ne olduğu yazılır, bir kez daha basılır
      const orta = () => s.evaluate(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2), acik = ['agridaGaraj', 'avBayi', 'evDuzenPanel', 'bilgiKart', 'durum'].filter((i) => { const d = document.getElementById(i)?.style.display; return d && d !== 'none'; }); return `orta: ${e ? window.__dene.ad(e) : '-'} · açık: ${acik.join(',') || '-'} · telefon ${window.__oyun?.telAcik ?? '?'}`; });
      const once = await orta(); await tus(q, 'Escape');
      if (!(await oldu(s, () => window.__dene.gorunur(document.getElementById('acilisMenu')), null, 5))) { not(`Esc tutmadı · basarken ${once} · 5 sn sonra ${await orta()}`); await tus(q, 'Escape'); }
    }
    if (ol('duraklatma', await oldu(s, () => window.__dene.gorunur(document.getElementById('acilisMenu')), null, 25), await metin(s, '#menuDugmeler'))) { await foto('duraklat'); await dokun(q, '#menuBasla'); ol('duraklatmadan dönüş', await oldu(s, () => !window.__dene.menu(), null, 25)); } }
  ol('dokunuş sayısı', ilk.say <= 7 && iki.say < ilk.say, `ilk oyun ${ilk.say}, dönen oyuncu ${iki.say} (açılış yazısını geçmek sayılmadı)`);
} };

// Sürüş ekranı: tek kart, hikâye görevi, hata verirse sessiz
ADIM.surus = { dk: 8, async kos() {
  const q = await ortak(), { s } = q, kart = () => metin(s, '#seKart');
  const b = await durum(s), Y = (await yolYeri(s, b.x, b.z)) ?? { x: b.x, z: b.z, yon: 0 }; await git(s, Y.x, Y.z, 'arac', Y.yon);
  ol('gösterge', !!(await metin(s, '#gosterge')), await metin(s, '#gosterge'));
  const h = await yolYeri(s, Y.x + 700, Y.z + 500); if (h) await s.evaluate((h) => window.__nav?.hedefAyarla?.({ x: h.x, z: h.z, ad: 'Deneme durağı' }), h);
  ol('yol tarifi kartta', await oldu(s, () => /Deneme durağı/.test(window.__dene.metin('#seKart')), null, 40), (await kart()) || '#seKart görünmüyor');
  const eski = await s.evaluate(() => ['navKart', 'rotaBilgi'].filter((i) => window.__dene.gorunur(document.getElementById(i)))); ol('tek kart', !eski?.length, eski?.length ? 'eski kart da açık: ' + eski.join(', ') : '');
  const tasan = await s.evaluate(() => [...document.querySelectorAll('#seKart, #seKart *, #gosterge, #gosterge *')].filter((e) => window.__dene.gorunur(e) && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && getComputedStyle(e).overflowX !== 'visible').map(window.__dene.ad)); ol('kesilen yazı', !tasan?.length, (tasan ?? []).join(' ; '));
  await foto('arac');
  if (!(await durum(s)).ctx) { ol('hikâye kartı', false, 'ctx yok, sahte görev konamadı'); return; }
  // sahte hikâye görevi
  await s.evaluate((h) => { const c = window.__ctx; window.__hikayeEski = c.hikaye; c.hikaye = { durum: () => ({ ad: 'Deneme görevi', adim: 2, adimSayisi: 5, yazi: 'Deneme adımı yazısı', hedef: { x: h.x, z: h.z, ad: 'Deneme yeri' }, ilce: 'dogubayazit' }) }; }, h ?? { x: b.x + 500, z: b.z });
  ol('hikâye kartı', await oldu(s, () => /Deneme görevi/i.test(window.__dene.metin('#seKart')), null, 30), await kart()); ol('hikâye adımı 2/5', /2\s*\/\s*5/.test(await kart()), await kart());
  const hn = hatalar.length; await s.evaluate(() => { window.__ctx.hikaye = { durum() { throw new Error('deneme hatası'); } }; }); const gitti = await oldu(s, () => !/Deneme görevi/i.test(window.__dene.metin('#seKart')), null, 30);
  const k0 = await s.evaluate(() => performance.now()); await kareler(s, 5); ol('hikâye hata verince', gitti && hatalar.length === hn, `kart ${gitti ? 'boşaldı' : 'eski görevde kaldı'} · yeni hata ${hatalar.length - hn} · 5 kare ${Math.round((await s.evaluate(() => performance.now())) - k0)} ms`);
  await s.evaluate(() => { window.__ctx.hikaye = window.__hikayeEski; }); await s.evaluate(() => window.__nav?.iptal?.());
  ol('boş kart küçük', await oldu(s, () => !/Deneme/.test(window.__dene.metin('#seKart')), null, 30), (await kart()) || 'kart gizli');
  await git(s, Y.x + 4, Y.z + 4, 'yaya', Y.yon); ol('yaya', await oldu(s, () => window.__oyun.kip === 'yaya', null, 20), await metin(s, '#ust')); await foto('yaya'); await git(s, Y.x, Y.z, 'arac', Y.yon);
} };

// Büyük harita: aç, dokun, yol tarifi; yazılar üst üste mi; il görünümü
ADIM.harita = { dk: 10, async kos() {
  const q = await ortak(), { s } = q, b = await durum(s), Y = await yolYeri(s, b.x, b.z); if (Y) await git(s, Y.x, Y.z, 'arac', Y.yon);
  if (!ol('açılıyor', await haritaAc(q), `çizim ${await s.evaluate(() => window.__haritaSure ?? '-')} ms`)) return;
  await oldu(s, () => window.__harita?.ayrintiHazir?.() !== false, null, 60); await kareler(s, 3);
  const goz = async () => s.evaluate(() => { const g = window.__harita?.gorunum?.(), r = document.getElementById('buyukHarita')?.getBoundingClientRect(); return g && r ? { ...g, l: r.left, t: r.top, w: r.width, h: r.height } : null; });
  const yazilar = async (ad) => { // bir kez baştan çizdir, yazılanları topla
    const Y = (await s.evaluate(async () => { const h = window.__harita; window.__yazi = []; try { if (h.ciz) h.ciz(); else { h.kaydir(0, 0); await window.__dene.kare(2); } } catch {} const y = window.__yazi; window.__yazi = null; return y; })) ?? [];
    const r = yaziBinme(Y); ol(ad, r.say > 0 && !r.binen.length, `${r.say} yazı, ${r.binen.length} çift üst üste · ${liste(r.binen)}`); };
  await yazilar('yazılar ilk görünüm'); await foto('ilce');
  const g = await goz(); if (!g) { ol('görünüm', false, 'window.__harita.gorunum yok'); return; }
  const ekranda = (x, z, g) => [g.l + g.w / 2 + (x - g.cx) / g.mpp, g.t + g.h / 2 + (z - g.cz) / g.mpp];
  const kendi = ekranda(b.x, b.z, g); ol('oyuncu görünüyor', kendi[0] > g.l && kendi[0] < g.l + g.w && kendi[1] > g.t && kendi[1] < g.t + g.h, `ekranda ${kendi.map(Math.round)} · ${g.mpp.toFixed(1)} m/px`);
  // parmakla hedef: hafif kayarak (telefonda parmak hiç yerinde durmaz)
  const secim = () => s.evaluate(() => !!window.__dene.bul('yazi:^(yola çık|yol tarifi)$', '#haritaModal')), hx = g.l + g.w * 0.62, hy = g.t + g.h * 0.36;
  if (TEL && q.cdp) {
    const P = (type, x, y) => q.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); await P('touchStart', hx, hy); await P('touchMove', hx + 5, hy + 5); await P('touchEnd');
    ol('kayan parmakla seçim', await oldu(s, () => !!window.__dene.bul('yazi:^(yola çık|yol tarifi)$', '#haritaModal'), null, 10), 'dokunurken 7 px kaydı');
  }
  if (!(await secim())) await vur(q, hx, hy);
  if (ol('yere dokununca kart', await oldu(s, () => !!window.__dene.bul('yazi:^(yola çık|yol tarifi)$', '#haritaModal'), null, 20), 'haritada "Yola çık" düğmesi beklendi')) {
    const y = await dokun(q, 'yazi:^(yola çık|yol tarifi)$', '#haritaModal'); ol('yol tarifi düğmesi', y && !y.ortulu, y ? `${y.ad} ${Math.round(y.w)}×${Math.round(y.h)}${y.ortulu ? ' üstünü ' + y.ortulu + ' örtüyor' : ''}` : '');
    const r = await oldu(s, () => { const d = window.__dene.durum(); return d.aktif && d.rota > 2; }, null, 40), d = await durum(s); ol('rota çizildi', r, `${d.rota} nokta · ${d.nav ? `${d.nav.ad} ${Math.round(d.nav.kalan ?? 0)} m · dönüş ${d.nav.donus} · saptı ${d.nav.sapti}` : 'durum() boş'}`);
  }
  // uzağa gidip yeniden açınca oyuncu görünmeli
  await haritaKapat(q); const U = (await yolYeri(s, b.x + 5200, b.z + 1500)) ?? { x: b.x + 1200, z: b.z + 900, yon: 0 }; await git(s, U.x, U.z, 'arac', U.yon); // eskiden yol bulunmayınca (0, 0) aranıyordu: yanlış alarm
  if (await haritaAc(q)) { await kareler(s, 2); const g2 = await goz(), p = g2 && ekranda(U?.x ?? 0, U?.z ?? 0, g2); ol('yeniden açınca oyuncu görünüyor', !!p && p[0] > g2.l && p[0] < g2.l + g2.w && p[1] > g2.t && p[1] < g2.t + g2.h, p ? `ekranda ${p.map(Math.round)}` : ''); await yazilar('yazılar ikinci görünüm'); }
  // il görünümü
  await oldu(s, (d) => !!window.__dene.bul(d, '#haritaModal'), IL_DUGME, 25); const y = await dokun(q, IL_DUGME, '#haritaModal'); if (ol('Ağrı ili anahtarı', !!y, y?.ad ?? 'haritada "Ağrı ili" yazan düğme yok')) { await kareler(s, 4); const m = await metin(s, '#haritaModal'), n = ['Diyadin', 'Taşlıçay', 'Eleşkirt', 'Hamur', 'Tutak', 'Patnos'].filter((a) => new RegExp(a, 'i').test(m)); not(`il görünümünde yazıyla duran ilçe: ${n.join(', ') || 'yok (tuvale çiziliyor olabilir)'}`); await foto('il'); }
  await haritaKapat(q); await s.evaluate(() => window.__nav?.iptal?.());
} };

// İpuçları: ilk oyunda sırayla çıkar, iş yapılınca kaybolur, bir daha çıkmaz
ADIM.ipucu = { dk: 12, async kos() {
  const q = await sayfaAc({ gercekMenu: true, adres: '&intro=0' }), { s } = q;
  for (let i = 0; i < 20 && (await durum(s)).menu; i++) { let y = null; for (const [a, k] of [['#girisGec'], ['#basBasla||#ilceDevam'], ['yazi:^(başla|devam|oyna|yola çık|geç)', '#acilisMenu'], ['#menuBasla']]) { y = await dokun(q, a, k); if (y) break; } if (!y && !(await oldu(s, () => !window.__dene.menu(), null, 10))) break; await kareler(s, 4); }
  if (!ol('oyun başladı', !(await durum(s)).menu)) return;
  await oldu(s, () => !!window.__ctx, null, 60); await s.evaluate(() => { const c = window.__ctx; if (c?.hikaye) { window.__hikayeEski = c.hikaye; c.hikaye = null; } }); // hikâye görevi sürerken ipuçları susuyor
  const gorulen = [], YAP = {
    sur: () => sur(q, 22, 90), kamera: async () => { if (TEL) { if (!(await dokun(q, '#kamBtn||#dokKamera'))) await tus(q, 'KeyC'); } else await tus(q, 'KeyC'); },
    // rotanın 130 m ilerisine konur (W ile düz sürünce ilk virajda duvara girer)
    yol: async () => { const p = await s.evaluate(() => { const n = (window.__ctx?.nav ?? window.__nav)?.rotaNoktalari?.(); if (!n) return null; let m = 0; for (let i = 1; i < n.length; i++) { m += Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]); if (m > 130) return n[i]; } return null; }); if (!p) return; const y = (await yolYeri(s, p[0], p[1])) ?? { x: p[0], z: p[1], yon: 0 }; await git(s, y.x, y.z, 'arac', y.yon); }, harita: async () => { await haritaAc(q); await haritaKapat(q); },
    telefon: async () => { await telefonAc(q); if (!TEL || !(await dokun(q, '#telKapat'))) await tus(q, 'KeyT'); },
    is: async () => { const n = await s.evaluate(() => { const c = window.__ctx, k = c.kip.konum(), L = (c.isNoktalari?.noktalar?.() ?? []).map((n) => ({ x: n.x, z: n.z, yon: n.yon ?? 0, u: Math.hypot(n.x - k.x, n.z - k.z) })).sort((a, b) => a.u - b.u); return L[0] ?? null; }); if (!n) return;
      await git(s, n.x + Math.sin(n.yon) * 2.6, n.z + Math.cos(n.yon) * 2.6, 'yaya', n.yon + Math.PI); if (TEL) await dokun(q, '#dokEylem'); else await tus(q, 'KeyF'); ol('iş tahtası açılıyor', await oldu(s, () => window.__dene.gorunur(document.getElementById('isPano')), null, 20)); await kareler(s, 20); await dokun(q, '#isPano [data-kapat]'); },
    yuru: async () => { await s.keyboard.down('KeyW'); await oldu(s, ([x, z]) => Math.hypot(window.__oyun.x - x, window.__oyun.z - z) > 14, await s.evaluate(() => [window.__oyun.x, window.__oyun.z]), 60); await s.keyboard.up('KeyW'); } };
  const oku = () => s.evaluate(() => { const e = document.getElementById('ipucu'); if (!e || !e.classList.contains('acik')) return null; const y = (e.querySelector('.ipYazi') ?? e).textContent.trim(); let id = null; try { id = window.__ctx?.ipucu?.durum?.().acik ?? window.__ipucu?.durum?.().acik ?? null; } catch {}
    return { y, id: id ?? (/telefon/i.test(y) ? 'telefon' : /harita/i.test(y) ? 'harita' : /kamera|görüş/i.test(y) ? 'kamera' : /okları izle/i.test(y) ? 'yol' : /tahta/i.test(y) ? 'is' : /gaz|pedal/i.test(y) ? 'sur' : /yürü/i.test(y) ? 'yuru' : 'öteki') }; });
  // yol ipucu için hedef gerek: giriş kurmadıysa biz kurarız
  const b = await durum(s), Y = await yolYeri(s, b.x, b.z); if (Y) await git(s, Y.x, Y.z, 'arac', Y.yon); if (!b.aktif) { const h = await yolYeri(s, b.x + 900, b.z + 700); if (h) await s.evaluate((h) => window.__nav?.hedefAyarla?.({ x: h.x, z: h.z, ad: 'Deneme durağı' }), h); }
  for (let tur = 0; tur < 6 && Date.now() - T0 < SINIR; tur++) {
    if (!(await oldu(s, () => !!document.querySelector('#ipucu.acik'), null, tur ? 75 : 100))) break; const i = await oku(); if (!i) continue; if (!tur) await foto('ilk');
    const kotu = []; if (i.y.length > 55) kotu.push(`${i.y.length} harf`); if (TEL && /(^|[\s(])[A-ZÇ] (ile|tuşu)|\([A-Z]\)/.test(i.y)) kotu.push('telefonda tuş adı söylüyor'); if (gorulen.includes(i.id)) kotu.push('ikinci kez çıktı');
    gorulen.push(i.id); if (YAP[i.id]) await YAP[i.id](); else not(`"${i.id}" için yapılacak iş bilinmiyor`);
    const gitti = await oldu(s, (y) => { const e = document.querySelector('#ipucu.acik'); return !e || (e.querySelector('.ipYazi') ?? e).textContent.trim() !== y; }, i.y, i.id === 'is' ? 60 : 30); if (!gitti) kotu.push('iş yapıldı ama kaybolmadı');
    ol(`${tur + 1}. ${i.id}`, !kotu.length, `"${i.y}" ${kotu.join(', ')}`);
  }
  ol('sıra', gorulen[0] === 'sur' && gorulen.length >= 3, gorulen.join(' → ') || 'hiç ipucu çıkmadı (#ipucu.acik beklendi)');
  await s.evaluate(() => { if (window.__hikayeEski) window.__ctx.hikaye = window.__hikayeEski; });
} };

// Yola dönme: tarlada ve takılınca öneri çıkıyor mu, dönünce yolda mı
ADIM.yoladon = { dk: 8, async kos() {
  const q = await ortak(), { s } = q, b = await durum(s);
  const oneri = () => s.evaluate(() => { const y = window.__ctx?.yolaDon ?? window.__yolaDon; let o = false; try { o = !!y?.onerilir?.(); } catch {} return { var: !!y, o, dugme: !!window.__dene.bul('yazi:yola dön|yola koy|yola al') }; });
  const bekleOneri = (sn) => oldu(s, () => { const y = window.__ctx?.yolaDon ?? window.__yolaDon; try { if (y?.onerilir?.()) return true; } catch {} return !!window.__dene.bul('yazi:yola dön|yola koy|yola al'); }, null, sn);
  const don = async (ad) => {
    const o = await oneri(), once = await durum(s); if (!o.dugme) { await oldu(s, () => !!window.__dene.bul('yazi:yola dön|yola koy|yola al'), null, 12); o.dugme = (await oneri()).dugme; } ol(`${ad} düğme`, o.dugme, o.dugme ? '' : 'öneri var ama ekranda "yola dön" düğmesi ya da yazısı yok'); if (ad === 'tarla') await foto('oneri');
    const y = await dokun(q, 'yazi:yola dön|yola koy|yola al'); await kareler(s, 6); const yolda = () => s.evaluate(() => { const S = window.__surus, A = window.__yolAgi, p = A?.enYakinYol?.(S.x, S.z), n = A?.enYakinYol?.(S.x + Math.sin(S.yon) * 9, S.z + Math.cos(S.yon) * 9); return { d: p?.d ?? 999, n: n?.d ?? 999, hiz: S.hiz, yakit: S.yakit, para: window.__oyun.para }; });
    let r = (await yolda()) ?? {}; if (!(r.d < 8) && o.var) { ol(`${ad} dokunuş`, false, `${y ? y.ad + ' basıldı, araba yerinde' : 'düğme yok'}; don() ile sürdürülüyor`); await s.evaluate(() => (window.__ctx?.yolaDon ?? window.__yolaDon).don()); await kareler(s, 6); r = (await yolda()) ?? {}; }
    ol(`${ad} yolda`, r.d < 8, `yola ${r.d?.toFixed?.(1)} m`); ol(`${ad} yol yönünde`, r.n < 4.5, `9 m önü yola ${r.n?.toFixed?.(1)} m`); ol(`${ad} duruyor`, Math.abs(r.hiz ?? 9) < 1, `${r.hiz} m/sn`); ol(`${ad} ücretsiz`, r.para === once.para && Math.abs((r.yakit ?? 0) - (once.yakit ?? 0)) < 2, `para ${once.para} → ${r.para}, yakıt ${once.yakit?.toFixed?.(0)} → ${r.yakit?.toFixed?.(0)}`);
    ol(`${ad} sonra sürülüyor`, await sur(q, 8, 60)); };
  // yoldan uzak, düzce bir yer
  const t = await s.evaluate(([x, z]) => { const A = window.__yolAgi, Z = window.__zemin; let en = null; for (let r = 500; r < 5200; r += 260) for (let a = 0; a < 6.28; a += 0.35) { const u = x + Math.sin(a) * r, v = z + Math.cos(a) * r, p = A?.enYakinYol?.(u, v, 900); if (!p || p.d < 90 || p.d > 420) continue; const h = Z.y(u, v), e = Math.max(...[[6, 0], [-6, 0], [0, 6], [0, -6]].map(([i, j]) => Math.abs(Z.y(u + i, v + j) - h))); if (!en || e < en.e) en = { x: u, z: v, d: p.d, e }; } return en; }, [b.x, b.z]);
  if (!t) ol('tarla yeri', false, 'yoldan 90–420 m uzakta yer bulunamadı'); else {
    await git(s, t.x, t.z, 'arac', 0.6); not(`tarla ${Math.round(t.x)},${Math.round(t.z)} · yola ${Math.round(t.d)} m`); await sur(q, 3, 20);
    if (ol('tarla önerisi', await bekleOneri(60), JSON.stringify(await oneri()))) await don('tarla'); }
  // takılma: araba yerinde tutulur, gaza basılır
  const Y = await yolYeri(s, b.x, b.z); if (!Y) { ol('takılma', false, 'yol ağı yok'); return; } await git(s, Y.x, Y.z, 'arac', Y.yon); ol('yolda dururken öneri yok', !(await bekleOneri(8)), 'boş yere önermesin');
  await s.evaluate(() => { const S = window.__surus, x = S.x, z = S.z; window.__tut = true; const f = () => { if (!window.__tut) return; S.x = x; S.z = z; S.hiz = 0; requestAnimationFrame(f); }; f(); }); const birak = await gaz(q), c = await bekleOneri(75); await birak();
  await s.evaluate(() => { window.__tut = false; }); ol('takılınca öneri', c, c ? '' : 'gazda 75 sn kımıldamadı, öneri çıkmadı'); if (c) await don('takılma');
} };

// İlçeler arası: il haritasından Taşlıçay seç, yol kapıya kurulsun, Diyadin'e geçince sürsün
ADIM.ilce = { dk: 14, async kos() {
  const { ILCELER } = await import(pathToFileURL(path.join(KOK, 'ornek/ilce.js'))), A = 'dogubayazit', B = 'diyadin', SON = 'taslicay';
  const kapi = (a, b) => ILCELER[a].kapilar.find((k) => k.hedef === b), K = kapi(A, B), V = kapi(B, A).varis, K2 = kapi(B, SON), q = await ortak(), { s } = q, para = (await durum(s)).para; let secildi = false;
  if (ol('harita', await haritaAc(q))) {
    await oldu(s, (d) => !!window.__dene.bul(d, '#haritaModal'), IL_DUGME, 25); const il = await dokun(q, IL_DUGME, '#haritaModal'); if (ol('il görünümü', !!il, il?.ad ?? '"Ağrı ili" düğmesi yok')) {
      await kareler(s, 4); const y = (await dokun(q, `[data-ilce="${SON}"]||[data-il="${SON}"]||[data-id="${SON}"]`, '#haritaModal')) ?? (await dokun(q, 'yazi:^taşlıçay', '#haritaModal')); ol('Taşlıçay seçilebiliyor', !!y, y ? y.ad + (y.ortulu ? ' · üstünü ' + y.ortulu + ' örtüyor' : '') : 'dokunulacak öğe yok (tuvalse data-ilce ile saydam düğme gerekir)');
      await kareler(s, 3); const m = await metin(s, '#haritaModal'); ol('geçilecek yol yazıyor', /Diyadin\s*(→|›|>|-)\s*Taşlıçay/i.test(m), m.match(/[^.]{0,30}Diyadin[^.]{0,30}/i)?.[0] ?? '');
      const c = await dokun(q, 'yazi:yola çık', '#haritaModal'); ol('Yola çık', !!c && !c.kapali, c?.ad ?? 'düğme yok'); secildi = !!c && !c.kapali; await foto('secim');
      if (secildi && (await oldu(s, () => !!window.__dene.bul('yazi:^yola çık$', '#haritaModal'), null, 6))) { ol('tek dokunuşta yola çıkılıyor', false, 'harita açık kaldı, ikinci "Yola çık" gerekti'); await dokun(q, 'yazi:^yola çık$', '#haritaModal'); } } }
  await haritaKapat(q);
  const r = await oldu(s, ([x, z]) => { const d = window.__dene.durum(); return d.aktif && d.nav && Math.hypot(d.nav.x - x, d.nav.z - z) < 700 && d.rota > 2; }, [K.x, K.z], 60), n = await durum(s); ol('yol tarifi kapıya', r, n.nav ? `${n.nav.ad} · kapıya ${Math.round(uzak(n.nav, K))} m · kalan ${((n.nav.kalan ?? 0) / 1000).toFixed(1)} km · ${n.rota} nokta` : 'yol tarifi kurulmadı');
  // kapının 160 m önü, yol yönünde (yol verisinden)
  let on = null; for (const y of JSON.parse(fs.readFileSync(path.join(KOK, 'ornek', ILCELER[A].veri, 'koyler.json'), 'utf8')).yollar) if (y.tur === 'ana') for (let i = 1; i < y.n.length && !on; i++) {
    const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az), yn = Math.sign((bx - ax) * K.yon) || 1; for (let t = 0; t < L && !on; t += 2) { const x = ax + ((bx - ax) * t) / L, z = az + ((bz - az) * t) / L; if (Math.abs((K.x - x) * K.yon - 160) < 1.5 && Math.abs(z - K.z) < 500) on = [x, z, Math.atan2((bx - ax) * yn, (bz - az) * yn)]; } }
  if (!ol('kapı yolu', !!on, on?.map((v) => v.toFixed(1)).join(',') ?? 'ana yol kapıya varmıyor')) return;
  await git(s, on[0], on[1], 'arac', on[2]); const gez = s.waitForURL(/ilce=diyadin/, { timeout: KURU ? 50 : 240e3, waitUntil: 'commit' }).then(() => true, () => false); await s.evaluate(() => { window.__surus.hiz = 22; }); const birak = await gaz(q), gecti = await gez; await birak().catch(() => {});
  if (!ol('kapıdan geçti', gecti, gecti ? '' : `araba ${JSON.stringify(await durum(s)).slice(0, 120)}`)) return;
  await hazirBekle(s); await oldu(s, () => !!window.__ctx && !window.__dene.menu(), null, 90); const v = await durum(s); await foto('varis');
  ol('menüsüz sürüyor', !v.menu && v.kip === 'arac', `kip ${v.kip}`); ol('yolun başında', uzak(v, V) < 80, `${Math.round(uzak(v, V))} m`); ol('para aynı', v.para === para, `${para} → ${v.para}`);
  const d = await oldu(s, ([x, z]) => { const d = window.__dene.durum(); return d.aktif && d.nav && Math.hypot(d.nav.x - x, d.nav.z - z) < 700; }, [K2.x, K2.z], secildi ? 60 : 8), e = await durum(s); ol('tarif sıradaki kapıya', d, e.nav ? `${e.nav.ad} · Taşlıçay kapısına ${Math.round(uzak(e.nav, K2))} m` : 'yeni ilçede yol tarifi yok');
  ol('yola devam', await sur(q, 15, 90)); await foto('devam'); acikSayfa.ortak = false; // öbür adımlar Doğubayazıt'ı yeniden açar
} };

// Kaldığı yer: köyde arabayla ve yaya bırakılan oyun, sayfa yenilenince "Devam et" ile aynı yere, aynı arabaya, aynı yakıta dönüyor mu
async function menudenBasla(q) {
  const { s } = q;
  for (let i = 0; i < 20 && (await durum(s)).menu; i++) { let y = null; for (const [a, k] of [['#girisGec'], ['#girisPerde .girisDugme'], ['#basBasla||.basBasla||#ilceDevam'], ['#menuBasla']]) { y = await dokun(q, a, k); if (y) break; } if (!y && !(await oldu(s, () => !window.__dene.menu(), null, 10))) break; await kareler(s, 4); }
  return oldu(s, () => !window.__dene.menu() && !window.__dene.gorunur(document.getElementById('durum')), null, 120);
}
ADIM.devam = { dk: 12, async kos() {
  const q = await sayfaAc({ gercekMenu: true, adres: '&intro=0&hikaye=0' }), { s } = q; if (!ol('oyun başladı', await menudenBasla(q))) return;
  const yer = () => s.evaluate(() => { const S = window.__surus, k = window.__ctx.kip.konum(); return { kip: window.__ctx.kip.aktifAd, x: k.x, z: k.z, ax: S.x, az: S.z, yon: S.yon, yakit: S.yakit, para: window.__oyun.para, saat: window.__ctx.o?.zaman?.saat ?? null, zy: (k.y ?? 0) - (window.__zemin?.yuzeyY?.(k.x, k.z) ?? 0) }; });
  const yenile = async (ad, once) => {
    await s.reload({ timeout: 180e3 }); await hazirBekle(s); not(`${ad} menüsü: ${await metin(s, '#menuDugmeler')}`); if (!ol(`${ad} devam edildi`, await menudenBasla(q))) return; await kareler(s, 12); const b = await yer();
    ol(`${ad} aynı yer`, Math.hypot(b.x - once.x, b.z - once.z) < 6 && b.kip === once.kip, `${once.kip} ${Math.round(once.x)},${Math.round(once.z)} → ${b.kip} ${Math.round(b.x)},${Math.round(b.z)}`); ol(`${ad} araba yerinde`, Math.hypot(b.ax - once.ax, b.az - once.az) < 6, `${Math.hypot(b.ax - once.ax, b.az - once.az).toFixed(1)} m`);
    ol(`${ad} yakıt ve para`, Math.abs(b.yakit - once.yakit) < 2 && b.para === once.para, `yakıt ${once.yakit.toFixed(1)} → ${b.yakit.toFixed(1)}, para ${once.para} → ${b.para}`); ol(`${ad} yerin üstünde`, Math.abs(b.zy) < 1.5, `yüzeyden ${b.zy.toFixed(2)} m`); await foto(ad);
    ol(`${ad} kımıldıyor`, await sur(q, 3, 60)); };
  const k9 = await durum(s); await oldu(s, () => !!window.__koyler, null, 90); await s.evaluate(() => window.__oyun.koyGit('Karabulak', 'arac')); ol('köye gidildi', await oldu(s, ([x, z]) => Math.hypot(window.__oyun.x - x, window.__oyun.z - z) > 800, [k9.x, k9.z], 90)); await kareler(s, 20); const k0 = await durum(s), Y = await yolYeri(s, k0.x, k0.z); if (Y) await git(s, Y.x, Y.z, 'arac', Y.yon); await sur(q, 8, 60); await s.evaluate(() => { window.__surus.hiz = 0; window.__surus.yakit = 47.3; }); await kareler(s, 6); await yenile('köyde arabada', await yer());
  const a = await yer(); await s.evaluate(([x, z]) => { window.__surus.hiz = 0; window.__ctx.kip.gec('yaya', { x: x + 9, z: z + 3, yon: 1 }); }, [a.ax, a.az]); await kareler(s, 10); await yenile('köyde yaya', await yer());
} };

// Baştan sona iş: kurye (telefondan al, yükle, teslim et) ve taksi (iş tahtası, müşteri, sefer). Uzak yola ışınlanır, son adımları oyuncu gibi yapar
ADIM.is = { dk: 12, async kos() {
  const q = await ortak(), { s } = q, para = async () => (await durum(s)).para, bilgi = () => s.evaluate(() => { const b = window.__ctx.surusEkran?.hedefBilgi?.(); return b ? { kaynak: b.kaynak, ad: b.ad, yazi: b.yazi, hedef: b.hedef ? { x: b.hedef.x, z: b.hedef.z } : null } : null; });
  // yere var: araba yolun üstünde kapının önüne konur; olmazsa oyuncu inip kapıya yürümüş sayılır. Dönen: 'arabayla' | 'yürüyerek' | null
  const var2 = async (h, bitti, arg) => {
    const Y = await yolYeri(s, h.x, h.z); if (Y) { await git(s, Y.x, Y.z, 'arac', Y.yon); if (await oldu(s, bitti, arg, 8)) return 'arabayla'; }
    not(`kapı yola ${Y ? uzak(Y, h).toFixed(0) : '?'} m`); await git(s, h.x, h.z, 'yaya'); return (await oldu(s, bitti, arg, 12)) ? 'yürüyerek' : null;
  };
  const b0 = await durum(s), Y0 = await yolYeri(s, b0.x, b0.z); if (Y0) await git(s, Y0.x, Y0.z, 'arac', Y0.yon);
  // kurye
  let p0 = await para(); ol('telefon açıldı', await telefonAc(q)); const al = await dokun(q, '[data-al]', '#telefon');
  if (ol('kurye alındı', !!al && !al.ortulu && (await oldu(s, () => window.__ctx.surusEkran?.hedefBilgi?.()?.kaynak === 'is', null, 15)), al?.ortulu ? `üstünü ${al.ortulu} örtüyor` : al ? '' : 'iş düğmesi yok')) {
    let b = await bilgi(); not(`alış: ${b.ad} · ${b.yazi}`); ol('alışta hedef var', !!b.hedef);
    const a = b.hedef && await var2(b.hedef, (y) => window.__ctx.surusEkran.hedefBilgi().yazi !== y, b.yazi); ol('yük alındı', a, a ?? '');
    b = await bilgi(); not(`teslim: ${b?.ad} · ${b?.yazi}`); await foto('kurye');
    const t = b?.kaynak === 'is' && b.hedef && await var2(b.hedef, () => window.__dene.gorunur(document.getElementById('fisPanel'))); ol('teslim edildi', t, t || '');
    const p1 = await para(); ol('kurye parası', p1 > p0, `${p0} → ${p1} ₺`); await foto('fis'); const k = await dokun(q, '#fisTamam'); ol('fiş kapandı', !!k && (await oldu(s, () => !window.__dene.gorunur(document.getElementById('fisPanel')), null, 10)), k?.ortulu ?? '');
  }
  // taksi: tahtaya yürü, başlat
  const n = await s.evaluate(() => { const n = window.__ctx.isNoktalari?.noktalar().find((q) => q.isler.includes('taksi')); return n ? { x: n.x, z: n.z, yon: n.yon ?? 0 } : null; }); if (!ol('taksi tahtası var', !!n)) return;
  const D = await yolYeri(s, n.x, n.z); if (D) await git(s, D.x, D.z, 'arac', D.yon); // araba durağın önünde
  await git(s, n.x + Math.sin(n.yon) * 2.6, n.z + Math.cos(n.yon) * 2.6, 'yaya', n.yon + Math.PI); await kareler(s, 6); if (TEL) await dokun(q, '#dokEylem'); else await tus(q, 'KeyF');
  if (!ol('iş panosu açıldı', await oldu(s, () => window.__dene.gorunur(document.getElementById('isPano')), null, 15))) return; await foto('pano');
  const bs = await dokun(q, '[data-bas="taksi"]', '#isPano'); if (!ol('taksi başladı', !!bs && (await oldu(s, () => window.__ctx.taksi.durum().vardiya, null, 10)), bs ? bs.ortulu : 'Başla düğmesi yok')) return;
  p0 = await para(); if (D) await git(s, D.x, D.z, 'arac', D.yon);
  if (!ol('müşteri çıktı', await oldu(s, () => window.__ctx.taksi.durum().musteri.some((m) => m.durum === 'bekliyor'), null, 60))) return;
  const m = await s.evaluate(() => { const S = window.__surus, L = window.__ctx.taksi.durum().musteri.filter((m) => m.durum === 'bekliyor').sort((a, b) => Math.hypot(a.x - S.x, a.z - S.z) - Math.hypot(b.x - S.x, b.z - S.z)); return L[0]; });
  not(`kart: ${(await metin(s, '#taksiKart')).slice(0, 120)}`); const my = await yolYeri(s, m.dur.x, m.dur.z); await git(s, m.dur.x, m.dur.z, 'arac', my?.yon ?? 0);
  if (!ol('müşteri bindi', await oldu(s, () => !!window.__ctx.taksi.durum().sefer, null, 45))) return; await kareler(s, 20);
  const b = await bilgi(); not(`sefer: ${b?.ad} · ${b?.yazi}`); if (!ol('seferde hedef var', !!b?.hedef)) return;
  const v = await yolYeri(s, b.hedef.x, b.hedef.z); await git(s, b.hedef.x, b.hedef.z, 'arac', v?.yon ?? 0); ol('sefer bitti', await oldu(s, () => !window.__ctx.taksi.durum().sefer, null, 20)); const p2 = await para(); ol('taksi parası', p2 > p0, `${p0} → ${p2} ₺`);
} };

// Yerleşim: üst üste binen, küçük, sıkışık, taşan parçalar
ADIM.yerlesim = { dk: 8, async kos() {
  const q = await ortak(), { s } = q, b = await durum(s), Y = (await yolYeri(s, b.x, b.z)) ?? { x: b.x, z: b.z, yon: 0 }, h = await yolYeri(s, Y.x + 700, Y.z + 500);
  const olc = async (ad) => {
    if (h) await s.evaluate((h) => window.__nav?.hedefAyarla?.({ x: h.x, z: h.z, ad: 'Deneme durağı' }), h); await s.evaluate(() => { const c = window.__ctx; (c?.oyunUi?.bildir ?? c?.tendurekUi?.bildir)?.('Deneme bildirimi, orta uzunlukta bir cümle'); }); await kareler(s, 8); // yol kartı ve bildirim açıkken: en kalabalık hâl
    const K = ((await s.evaluate(() => window.__dene.topla())) ?? []).map((k) => ({ ...k, soy: k.soy ?? [] })), D = K.filter((k) => k.dugme && !k.tutmaz);
    ol(`${ad} parça`, K.length > 3, `${K.length} parça, ${D.length} düğme`);
    const B = binenler(K); ol(`${ad} üst üste`, !B.length, `${B.length} çift · ${liste(B)}`);
    const T = K.filter((k) => k.disari); ol(`${ad} ekran dışı`, !T.length, `${T.length} · ${liste(T.map((k) => k.ad))}`);
    if (TEL) { const k = D.filter((k) => k.dar); ol(`${ad} 44 px altı`, !k.length, `${k.length} · ${liste(k.map((k) => `${k.ad} ${k.w}×${k.h}`))}`); const y = yakinlar(D); ol(`${ad} aralık 8 px`, !y.length, `${y.length} çift · ${liste(y)}`); }
    await foto(ad);
  };
  await git(s, Y.x, Y.z, 'arac', Y.yon); await olc('arac');
  await git(s, Y.x + 5, Y.z + 5, 'yaya', Y.yon); await oldu(s, () => window.__oyun.kip === 'yaya', null, 20); await olc('yaya');
  await git(s, 7900 - 16, -13000 + 12, 'yaya', 0.7); // Ağrı Dağı eteğindeki şantiye (kipler/santiye.js)
  const v = await oldu(s, () => !!window.__ctx?.santiye, null, 90); if (v) await s.evaluate(() => window.__ctx.kip.gec('santiye', {})).catch((e) => not('şantiye kipi: ' + e.message.slice(0, 120)));
  if (ol('şantiye kipi', v && (await oldu(s, () => window.__oyun.kip === 'santiye', null, 30)), v ? '' : 'şantiye kurulmadı (ctx.santiye yok)')) await olc('santiye');
  await git(s, Y.x, Y.z, 'arac', Y.yon); await s.evaluate(() => window.__nav?.iptal?.());
} };

// ================= KOŞU =================
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const istek = process.argv.slice(2), yok = istek.filter((a) => !ADIM[a]);
  if (!istek.length || yok.length) { console.error(`${yok.length ? 'bilinmeyen adım: ' + yok.join(', ') + '\n' : ''}kullanım: [MOBIL=1|KUCUK=1] node araclar/ekran-dene.mjs <adım ...>   adımlar: ${Object.keys(ADIM).join(' ')}`); process.exit(2); }
  if (!UZAK && !KURU) { console.error('Bu deneme tarayıcı açar, bu bilgisayarda koşmaz. GitHub: DAL=deneme-ekran node araclar/ilce-uzak.mjs kos "node araclar/ekran-dene.mjs …" · Colab: UZAK=1 ile'); process.exit(2); }
  fs.mkdirSync(CIK, { recursive: true }); adimAd = 'hazırlık';
  try {
    const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core');
    if (!KURU) { sunucu = spawn(process.execPath, [path.join(KOK, 'araclar/ilce-sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'ignore', 'inherit'] }); for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); } }
    tarayici = await chromium.launch({ channel: process.env.TARAYICI ?? 'chrome', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
    for (const a of istek) {
      adimAd = a; const kalan = SINIR - (Date.now() - T0), sure = Math.min(ADIM[a].dk * 60e3, kalan), hn = hatalar.length, b = Date.now(); if (kalan < 60e3) { ol('süre', false, `koşunun ${SINIR / 60e3} dakikası doldu, adıma başlanmadı`); continue; }
      console.log(`--- ${a} (${ETIKET} ${EKRAN.width}×${EKRAN.height})`); let sayac;
      try { await Promise.race([ADIM[a].kos(), new Promise((_, r) => { sayac = setTimeout(() => r(new Error(`adım ${Math.round(sure / 60e3)} dakikada bitmedi`)), sure); })]); }
      catch (e) { ol('yarıda kaldı', false, e.message.split('\n').slice(0, 2).join(' | ')); await foto('hata'); await acikSayfa?.c.close().catch(() => {}); acikSayfa = null; } finally { clearTimeout(sayac); } // sayfa kapanır: yarıda kalan adım arkada yazmayı sürdürmesin
      const H = [...new Set(hatalar.slice(hn))]; ol('konsol', !H.length, H.length ? `${H.length} hata · ${H.slice(0, 3).join(' ## ')}` : 'hata yok'); not(`${((Date.now() - b) / 1000).toFixed(0)} sn`);
    }
    if (!KURU) { const y = (await (await fetch(`http://localhost:${PORT}/api/eksik`)).text()).split('\n').filter((f) => f && !/favicon|gunluk|api\/|\/duzen\/[\w-]+\.json|\/koy\/dizin\.json/.test(f)); /* düzen ve köy dizini isteğe bağlıdır: yoksa oyun boş sayar */ adimAd = 'dosya'; ol('eksik', !y.length, y.slice(0, 8).join(' ')); }
  } catch (e) { ol('koşu', false, e.message.split('\n').slice(0, 3).join(' | ')); } finally { await tarayici?.close().catch(() => {}); sunucu?.kill(); }
  const K = sonuc.filter((q) => !q.iyi); console.log(`SONUÇ ${ETIKET} [${istek.join(' ')}] ${sonuc.length - K.length} tamam, ${K.length} HATA · ${((Date.now() - T0) / 60e3).toFixed(1)} dk${K.length ? ' · ' + K.map((q) => q.ad).join(' | ') : ''}`); process.exit(K.length ? 1 : 0);
}
