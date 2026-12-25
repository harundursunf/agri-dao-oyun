// Büyük harita denemesi, tarayıcısız (node, ilçe başına birkaç saniye): ornek/harita.js'in kendisi sahte bir sayfa ve tuvalle, gerçek
// ilçe verisiyle (köyler, yerler, yollar, duraklar) ve gerçek yazı tipi genişlikleriyle çalıştırılır.
//   Yazı: tuvale gerçekten yazılan her yazının dönük kutusu alınır, ikişer ikişer çakışma aranır (0 olmalı); ekrandan taşan, düğme altında kalan sayılır.
//   Simge: üst üste binen simge (0 olmalı), her türün çizimi. Akış: dokun → iğne → sonraki karede rota, Vazgeç, Yola çık, kapatma, liste, noktaGoster.
//   Süre: katmanın dilimleri ve sürükleme karesi (tuvalin boyama süresi yok; yalnız bizim hesap).
// Kullanım: node araclar/harita-yazi-dene.mjs [ilçe …] [--mobil] [--ayrinti]   (ilçe yazılmazsa dogubayazit merkez patnos diyadin)
//   TUVAL=klasör: çizim komutlarını <klasör>/<ilçe>-<ad>.json olarak yazar (dışarıda resme çevirip bakmak için). MPP=5 yalnız o yakınlık.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { registerHooks } from 'node:module';

const KOK = path.join(import.meta.dirname, '..'), ORNEK = path.join(KOK, 'ornek'), arg = process.argv.slice(2), MOBIL = arg.includes('--mobil'), AYRINTI = arg.includes('--ayrinti');
if (!arg.includes('--tek')) {
  const ilceler = arg.filter((a) => !a.startsWith('--')); let hata = 0;
  for (const i of ilceler.length ? ilceler : ['dogubayazit', 'merkez', 'patnos', 'diyadin']) { const r = spawnSync(process.execPath, ['--max-old-space-size=700', fileURLToPath(import.meta.url), '--tek', i, ...arg.filter((a) => a.startsWith('--'))], { stdio: 'inherit' }); if (r.status) hata++; }
  console.log(hata ? `TOPLAM: ${hata} ilçede hata` : 'TOPLAM: hata yok'); process.exit(hata ? 1 : 0);
}
const ORNEK_URL = new URL('../ornek/', import.meta.url).href; registerHooks({ resolve: (s, c, n) => (s === 'three' ? { url: ORNEK_URL + 'lib/three.module.js', shortCircuit: true } : s.startsWith('three/addons/') ? { url: ORNEK_URL + 'lib/jsm/' + s.slice(13), shortCircuit: true } : n(s, c)) });
const ILCE = arg.find((a) => !a.startsWith('--')), TUVAL = process.env.TUVAL ?? null;
let hata = 0; const adim = (ok, ad, ek = '') => { if (!ok) hata++; if (!ok || AYRINTI || ek !== '') console.log(`  ${ok ? 'tamam' : 'HATA '} ${ad} ${ek}`); };

// ---- yazı tipi genişliği: TTF cmap + hmtx (aralık düzeltmesi yok) ----
function ttf(ad) {
  const b = fs.readFileSync(path.join(ORNEK, 'yazi', ad)), T = {}; for (let i = 0; i < b.readUInt16BE(4); i++) { const o = 12 + i * 16; T[b.toString('latin1', o, o + 4)] = b.readUInt32BE(o + 8); }
  const em = b.readUInt16BE(T.head + 18), nH = b.readUInt16BE(T.hhea + 34); let c = 0; for (let i = 0; i < b.readUInt16BE(T.cmap + 2); i++) { const o = T.cmap + b.readUInt32BE(T.cmap + 4 + i * 8 + 4); if (b.readUInt16BE(o) === 4) c = o; }
  const sg = b.readUInt16BE(c + 6) / 2, glif = (k) => { for (let i = 0; i < sg; i++) if (k <= b.readUInt16BE(c + 14 + i * 2)) { const bas = b.readUInt16BE(c + 16 + sg * 2 + i * 2); if (k < bas) return 0; const ro = c + 16 + sg * 6 + i * 2, r = b.readUInt16BE(ro), d = b.readInt16BE(c + 16 + sg * 4 + i * 2); if (!r) return (k + d) & 65535; const g = b.readUInt16BE(ro + r + (k - bas) * 2); return g ? (g + d) & 65535 : 0; } return 0; };
  const en = new Map(); return (yazi, boy) => { let t = 0; for (const ch of yazi) { const k = ch.codePointAt(0); let w = en.get(k); if (w === undefined) en.set(k, (w = b.readUInt16BE(T.hmtx + Math.min(glif(k), nH - 1) * 4) / em)); t += w; } return t * boy; };
}
const YAZI = { sc500: ttf('BarlowSemiCondensed-Medium.ttf'), sc600: ttf('BarlowSemiCondensed-SemiBold.ttf'), sc700: ttf('BarlowSemiCondensed-Bold.ttf'), c: ttf('BarlowCondensed-Bold.ttf') };
const fontCoz = (f) => { const m = /(\d+)\s+([\d.]+)px\s+(.*)/.exec(f) ?? [0, 400, 10, '']; return { ag: +m[1], boy: +m[2], tip: /^['"]Barlow C['"]/.test(m[3]) ? 'c' : +m[1] >= 700 ? 'sc700' : +m[1] >= 600 ? 'sc600' : 'sc500' }; };

// ---- sahte tuval: dönüşümü izler, yazıları (ve TUVAL varsa bütün çizimi) kaydeder ----
let tuvalSira = 0;
class Tuval2D {
  constructor(c) { this.canvas = c; this.m = [1, 0, 0, 1, 0, 0]; this.yigin = []; this.yazilar = []; this.kayit = []; this.durum = { fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1, font: '10px x', textAlign: 'left', textBaseline: 'alphabetic', lineCap: 'butt', lineJoin: 'miter', dash: [] }; this.yol = []; this.nokta = [0, 0]; }
  sifirla() { this.m = [1, 0, 0, 1, 0, 0]; this.kayit = []; this.yazilar = []; }
  save() { this.yigin.push([this.m.slice(), { ...this.durum }]); if (this.yigin.length > 50) throw new Error('save/restore dengesiz'); }
  restore() { const p = this.yigin.pop(); if (p) [this.m, this.durum] = p; }
  setTransform(...a) { this.m = a; } getTransform() { const [a, b, c, d, e, f] = this.m; return { a, b, c, d, e, f }; }
  _c(a, b, c, d, e, f) { const [A, B, C, D, E, F] = this.m; this.m = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F]; }
  translate(x, y) { this._c(1, 0, 0, 1, x, y); } scale(x, y) { this._c(x, 0, 0, y, 0, 0); } rotate(a) { const c = Math.cos(a), s = Math.sin(a); this._c(c, s, -s, c, 0, 0); }
  _p(x, y) { if (!Number.isFinite(x + y)) throw new Error(`tuvale sayı olmayan nokta: ${x}, ${y}`); const [a, b, c, d, e, f] = this.m; return [a * x + c * y + e, b * x + d * y + f]; }
  beginPath() { this.yol = []; }
  moveTo(x, y) { const p = this._p(x, y); this.nokta = [x, y]; if (TUVAL) this.yol.push([p]); } lineTo(x, y) { const p = this._p(x, y); this.nokta = [x, y]; if (TUVAL) { if (!this.yol.length) this.yol.push([]); this.yol.at(-1).push(p); } }
  closePath() { if (TUVAL && this.yol.at(-1)?.length) this.yol.at(-1).push(this.yol.at(-1)[0]); }
  quadraticCurveTo(a, b, x, y) { if (TUVAL) { const [ox, oy] = this.nokta; for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; this.lineTo(u * u * ox + 2 * u * t * a + t * t * x, u * u * oy + 2 * u * t * b + t * t * y); } } else this._p(a + x, b + y); this.nokta = [x, y]; }
  arc(x, y, r, a0, a1, ters = false) { if (r < 0) throw new Error('eksi yarıçap'); this._p(x, y); if (!TUVAL) return; let d = a1 - a0; if (ters) { while (d > 0) d -= Math.PI * 2; } else { while (d < 0) d += Math.PI * 2; d = Math.min(d, Math.PI * 2); } const n = 24; for (let i = 0; i <= n; i++) { const a = a0 + (d * i) / n; if (!i && (!this.yol.length || Math.abs(d) > 6.28)) this.moveTo(x + r * Math.cos(a), y + r * Math.sin(a)); else this.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } }
  rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); } roundRect(x, y, w, h) { this.rect(x, y, w, h); }
  _yaz(o) { if (TUVAL) this.kayit.push({ ...o, a: this.durum.globalAlpha }); }
  fill() { this._yaz({ t: 'f', y: this.yol.map((p) => p.slice()), c: this.durum.fillStyle }); } stroke() { this._yaz({ t: 's', y: this.yol.map((p) => p.slice()), c: this.durum.strokeStyle, w: this.durum.lineWidth * Math.hypot(this.m[0], this.m[1]), d: this.durum.dash }); }
  fillRect(x, y, w, h) { const p = this._p(x, y), q = this._p(x + w, y + h); if (p[0] <= 0 && p[1] <= 0 && q[0] >= this.canvas.width - 1 && q[1] >= this.canvas.height - 1) { this.kayit = []; this.yazilar = []; } this._yaz({ t: 'f', y: [[p, [q[0], p[1]], q, [p[0], q[1]]]], c: this.durum.fillStyle }); }
  clearRect() {} clip() {} setLineDash(d) { this.durum.dash = d; }
  drawImage(c, x, y, w = c.width, h = c.height) { if (!c.width || !c.height) throw new Error('boş tuval çizildi'); (this.cizilen ??= []).unshift(c); this.cizilen.length = Math.min(this.cizilen.length, 8); const p = this._p(x, y); this._yaz({ t: 'i', id: c.sira, x: p[0], y: p[1], w: w * this.m[0], h: h * this.m[3] }); }
  createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; } putImageData(i) { if (TUVAL) this.canvas.resim = i; }
  createLinearGradient() { return { addColorStop() {} }; } createRadialGradient() { return { addColorStop() {} }; }
  measureText(s) { const f = fontCoz(this.durum.font); Tuval2D.olcum++; return { width: YAZI[f.tip](s, f.boy) }; }
  strokeText(s, x, y) { this._yaz({ t: 'hs', s, p: this._p(x, y), aci: Math.atan2(this.m[1], this.m[0]), font: this.durum.font, k: Math.hypot(this.m[0], this.m[1]), c: this.durum.strokeStyle, w: this.durum.lineWidth * Math.hypot(this.m[0], this.m[1]) }); }
  fillText(s, x, y) { const f = fontCoz(this.durum.font), w = YAZI[f.tip](s, f.boy), x0 = this.durum.textAlign === 'center' ? x - w / 2 : x; this.yazilar.push({ s, kose: [[x0, y - f.boy * 0.92], [x0 + w, y - f.boy * 0.92], [x0 + w, y + f.boy * 0.24], [x0, y + f.boy * 0.24]].map((p) => this._p(...p)) }); this._yaz({ t: 'h', s, p: this._p(x0, y), aci: Math.atan2(this.m[1], this.m[0]), font: this.durum.font, k: Math.hypot(this.m[0], this.m[1]), c: this.durum.fillStyle }); }
}
Tuval2D.olcum = 0;
for (const k of ['fillStyle', 'strokeStyle', 'lineWidth', 'globalAlpha', 'font', 'textAlign', 'textBaseline', 'lineCap', 'lineJoin']) Object.defineProperty(Tuval2D.prototype, k, { get() { return this.durum[k]; }, set(v) { this.durum[k] = v; } });

// ---- sahte sayfa: harita.js'in kullandığı kadar DOM ----
const EKRAN = { w: 1240, h: 790 };
class Oge {
  constructor(tag) {
    this.tagName = tag.toUpperCase(); this.children = []; this.parentElement = null; this.dataset = {}; this.dinleyen = {}; this.sinif = new Set(); this.yazi = ''; this.options = []; this.value = ''; this.id = ''; this.oz = {}; this.style = { setProperty(k, v) { this[k] = v; } };
    this.classList = { add: (...a) => a.forEach((x) => this.sinif.add(x)), remove: (...a) => a.forEach((x) => this.sinif.delete(x)), contains: (x) => this.sinif.has(x), toggle: (x, v) => { const e = v ?? !this.sinif.has(x); if (e) this.sinif.add(x); else this.sinif.delete(x); return e; } };
  }
  get className() { return [...this.sinif].join(' '); } set className(v) { this.sinif = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get lastElementChild() { return this.children.at(-1) ?? null; } get firstElementChild() { return this.children[0] ?? null; }
  _al(e) { if (typeof e === 'string') { const t = new Oge('#yazi'); t.yazi = e; e = t; } if (e.parentElement) e.parentElement.children.splice(e.parentElement.children.indexOf(e), 1); e.parentElement = this; return e; }
  appendChild(e) { e = this._al(e); this.children.push(e); return e; } append(...L) { for (const e of L) this.appendChild(e); } insertBefore(e, o) { this._al(e); const i = o ? this.children.indexOf(o) : -1; if (i < 0) this.children.push(e); else this.children.splice(i, 0, e); return e; }
  replaceChildren(...L) { this.children = []; this.yazi = ''; this.append(...L); } remove() { if (this.parentElement) { this.parentElement.children.splice(this.parentElement.children.indexOf(this), 1); this.parentElement = null; } }
  setAttribute(k, v) { this.oz[k] = v; if (k === 'id') this.id = v; else if (k === 'class') this.className = v; else if (k.startsWith('data-')) this.dataset[k.slice(5)] = v; else if (k === 'value') this.value = v; } getAttribute(k) { return this.oz[k] ?? null; } hasAttribute(k) { return k in this.oz; }
  get textContent() { return this.yazi + this.children.map((c) => c.textContent).join(''); } set textContent(v) { this.children = []; this.yazi = String(v); }
  get innerText() { return this.textContent; }
  set innerHTML(h) {
    this.children = []; this.yazi = ''; const Y = [this];
    for (const m of h.matchAll(/<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>|([^<]+)/g)) {
      if (m[5] !== undefined) { const t = new Oge('#yazi'); t.yazi = m[5].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'); Y.at(-1).appendChild(t); } else if (m[1]) { if (Y.length > 1) Y.pop(); }
      else { const e = new Oge(m[2]); for (const a of m[3].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) e.setAttribute(a[1], a[2] ?? ''); Y.at(-1).appendChild(e); if (!m[4] && !/^(input|br|img)$/i.test(m[2])) Y.push(e); }
    }
  }
  _uyar(s) { return s.split(/(?=[#.[])/).every((p) => (p[0] === '#' ? this.id === p.slice(1) : p[0] === '.' ? this.sinif.has(p.slice(1)) : p[0] === '[' ? p.slice(1, -1).split('=')[0] in this.oz : this.tagName === p.toUpperCase())); }
  querySelectorAll(s) { const L = [], P = s.trim().split(/\s+/), gez = (e) => { for (const c of e.children) { if (c._uyar(P.at(-1))) { let u = c.parentElement, i = P.length - 2; while (i >= 0 && u) { if (u._uyar(P[i])) i--; u = u.parentElement; } if (i < 0) L.push(c); } gez(c); } }; gez(this); return L; }
  querySelector(s) { return this.querySelectorAll(s)[0] ?? null; } closest(s) { let e = this; while (e && !e._uyar(s)) e = e.parentElement; return e; }
  addEventListener(t, f) { (this.dinleyen[t] ??= []).push(f); } removeEventListener() {} olay(t, o = {}) { const e = { target: this, preventDefault() {}, stopPropagation() {}, ...o }; let q = this; while (q) { for (const f of q.dinleyen[t] ?? []) f(e); q = q.parentElement; } } click() { this.olay('click'); }
  focus() {} blur() {} setPointerCapture() {} add(o) { this.options.push(o); }
  getContext() { return (this.g ??= new Tuval2D(this)); }
  // kaba yerleşim (ekran-harita.css ile aynı yerler): haritanın üstündeki düğme ve kartların kutuları
  getBoundingClientRect() {
    const { w, h } = EKRAN, k = (l, t, g, y) => ({ left: l, top: t, width: g, height: y, right: l + g, bottom: t + y }), dar = kokOge.classList.contains('hrDok');
    if (this.id === 'buyukHarita') return k(0, 0, w, h); if (this.style.display === 'none') return k(0, 0, 0, 0);
    if (this.sinif.has('hrDugmeler')) return dar ? k(w - 52, 60, 44, 200) : k(w - 54, 10, 44, 200);
    if (this.id === 'haritaOlcek') return dar && kokOge.querySelector('.kartAcik') ? k(0, 0, 0, 0) : k(10, h - 34, 150, 24); if (this.id === 'haritaSecim') return this.style.display === 'flex' ? (dar ? k(8, h - 70, w - 68, 62) : k(w / 2 - 300, h - 76, 600, 66)) : k(0, 0, 0, 0); if (this.id === 'haritaNav') return this.style.display === 'flex' ? k(w / 2 - 150, h - 64, 300, 54) : k(0, 0, 0, 0);
    if (!dar) return k(0, -60, 0, 0); if (this.id === 'haritaKapat') return k(w - 52, 8, 44, 44); if (this.id === 'haritaListeBtn') return k(8, 8, 44, 44); if (this.id === 'haritaGorunum') return k(60, 8, 170, 46); return k(0, 0, 0, 0);
  }
}
const tuvaller = new Map();
class SahteTuval extends Oge { constructor() { super('canvas'); this.sira = ++tuvalSira; this._w = 300; this._h = 150; tuvaller.set(this.sira, this); this.sahip = /ornek[\\/]([\w-]+\.js)/.exec(new Error().stack)?.[1] ?? ''; } get width() { return this._w; } set width(v) { this._w = Math.floor(v); this.g?.sifirla(); } get height() { return this._h; } set height(v) { this._h = Math.floor(v); this.g?.sifirla(); } }
const yapOge = (t) => (t.toLowerCase() === 'canvas' ? new SahteTuval() : new Oge(t));
const govde = new Oge('body'), html = new Oge('html'); html.appendChild(govde);
const kokOge = new Oge('div'); kokOge.id = 'haritaModal'; govde.appendChild(kokOge);
{ const koy = (ust, tag, id) => { const e = ust.appendChild(yapOge(tag)); if (id) e.id = id; return e; }, kutu = koy(kokOge, 'div', 'haritaKutu'), bas = koy(kutu, 'div', 'haritaBaslik'); koy(bas, 'b'); const sag = koy(bas, 'div'); koy(sag, 'select', 'haritaKip').options = [{ value: 'otomatik' }]; koy(sag, 'button', 'haritaKapat');
  const gv = koy(kutu, 'div', 'haritaGovde'); koy(gv, 'canvas', 'buyukHarita'); koy(koy(gv, 'div', 'haritaSag'), 'div', 'haritaListe'); koy(kutu, 'div', 'haritaNot'); }
if (MOBIL) html.classList.add('dok-acik');
const degisken = {}; for (const m of fs.readFileSync(path.join(ORNEK, 'index.html'), 'utf8').matchAll(/:root\s*\{([^}]*)\}/g)) for (const a of m[1].matchAll(/(--[\w-]+):\s*([^;]+)/g)) degisken[a[1]] ??= a[2].trim();
const kareler = [], pencereOlay = {}, depo = new Map();
const D = (ad, deger) => Object.defineProperty(globalThis, ad, { value: deger, configurable: true, writable: true });
for (const [ad, deger] of Object.entries({
  document: { documentElement: html, body: govde, head: new Oge('head'), activeElement: null, createElement: yapOge, createElementNS: (_, t) => yapOge(t), getElementById: (i) => html.querySelector('#' + i), querySelector: (s) => html.querySelector(s), querySelectorAll: (s) => html.querySelectorAll(s), addEventListener() {}, fonts: { ready: Promise.resolve() } },
  location: { search: `?ilce=${ILCE}${MOBIL ? '&mobil' : ''}`, href: 'http://yerel/' }, window: globalThis, devicePixelRatio: MOBIL ? 3 : 1.25, getComputedStyle: () => ({ getPropertyValue: (k) => degisken[k] ?? '' }), navigator: { userAgent: 'deneme' },
  requestAnimationFrame: (f) => { kareler.push(f); return kareler.length; }, cancelAnimationFrame: (i) => { kareler[i - 1] = () => {}; }, addEventListener: (t, f) => { (pencereOlay[t] ??= []).push(f); }, Option: class { constructor(t, v) { this.text = t; this.value = v; } },
  localStorage: { getItem: (k) => depo.get(k) ?? null, setItem: (k, v) => depo.set(k, String(v)), removeItem: (k) => depo.delete(k) }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  fetch: async (u) => { const p = path.join(ORNEK, new URL(u).pathname.replace(/^.*\/ornek\//, '')); return { ok: fs.existsSync(p), json: async () => JSON.parse(fs.readFileSync(p, 'utf8')) }; },
})) D(ad, deger);
const bekle = (ms = 0) => new Promise((c) => setTimeout(c, ms));
let enUzunKare = 0; // bir karede harita döngüsünün işi (ms)
async function kare(n = 1) { for (let i = 0; i < n; i++) { const L = kareler.splice(0); const t = performance.now(); for (const f of L) f(performance.now()); enUzunKare = Math.max(enUzunKare, performance.now() - t); await bekle(0); } }

// ---- oyunun haritaya verdiği nesneler (gerçek veriyle) ----
const I = await import('../ornek/ilce.js');
const oku = (ad) => { try { return JSON.parse(fs.readFileSync(path.join(ORNEK, I.VERI, ad), 'utf8')); } catch { return null; } };
const sehir = oku('sehir.json'), yerler = oku('yerler.json'), kv = oku('koyler.json'); sehir.dereler ??= []; sehir.mahalleSinirlari = oku('mahalle/sinirlar.json')?.sinirlar ?? [];
const koyler = kv.koyler.map((k) => ({ ...k, binalar: k.binalar ?? [] })), liste = koyler.filter((k) => k.ad && k.ad.toLocaleLowerCase('tr-TR') !== 'mezra').map((k) => ({ id: k.id, ad: k.ad, tur: k.tur, x: k.x, z: k.z, bina: k.binalar.length, durak: () => ({ x: k.x + 6, z: k.z + 6, yon: 0 }) })).sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
const [mx, mz] = I.ILCE_MERKEZ, oyuncu = { x: mx + 60, z: mz + 40, yon: 0.7 }, { TAKSI_DURAGI } = await import('../ornek/galeri.js');
const isN = [['taksi', 'Taksi durağı', TAKSI_DURAGI], ['cay', 'Çay ocağı', I.DOGU ? { x: -3990, z: -2760 } : I.ilceYer('cay')], ['minibus', 'Minibüs garajı', I.DOGU ? { x: -4120, z: -2700 } : I.ilceListe('minibus')?.[0] ?? TAKSI_DURAGI], ['hal', 'Hal', I.ilceYer('hal') ?? { x: -3950, z: -2880 }], ['kis', 'Kış deposu', I.ilceYer('hal') ?? { x: -3950, z: -2880 }], ['kurtarma', 'Oto kurtarma', I.ilceYer('kurtarma') ?? { x: -5785, z: -3694 }]].map(([id, ad, p], i) => ({ id: 'kasaba:' + id, tur: 'kasaba', ad, x: p.x + 9 + i * 3, z: p.z + 7, yon: 0, isler: [id] }));
for (const k of liste) isN.push({ id: 'koy:' + k.id, tur: 'koy', ad: `${k.ad} iş tahtası`, x: k.x + 14, z: k.z - 9, yon: 0, isler: ['tarla'], koyId: k.id });
const bildirimler = [], isinlanan = []; let hikaye = null, isRota = null;
const ctx = {
  zemin: { y: (x, z) => 1620 + 260 * Math.sin(x / 5200) * Math.cos(z / 4100) + 3200 * Math.exp(-((x - 14600) ** 2 + (z + 20135) ** 2) / 9e7), yuzeyY: () => 1600 }, sahne: { add() {} }, kip: { aktifAd: 'yaya', konum: () => ({ ...oyuncu }) }, d: { surus: { x: mx + 95, z: mz + 70 } }, arazi: { surus: { x: mx - 160, z: mz + 30 } },
  koyler: { liste, koyler }, isNoktalari: { noktalar: () => isN, bul: (id) => isN.find((n) => n.id === id) ?? null, acikMi: (n) => n.tur === 'kasaba', satirlar: (n) => n.isler.map((s) => ({ ikon: 'x', ad: s, acik: true })) },
  tarla: { isler: () => [0, 1, 2].map((i) => ({ id: 't' + i, ad: `Tarla ${i + 1}`, koyAd: liste[0].ad, donum: 14 + i, odul: 360, aktif: i === 1, durum: 'aniz', x: liste[0].x + 180 + i * 130, z: liste[0].z + 120 })) },
  gorevler: { hedef: () => null, aktif: null }, hikaye: { durum: () => hikaye }, etkinRota: () => isRota,
};
const { yolAgiKur } = await import('../ornek/yol-agi.js'); ctx.yolAgi = yolAgiKur(ctx, { sehir }); await ctx.yolAgi.ilceYukle();
const { navigasyonKur } = await import('../ornek/navigasyon.js'); ctx.nav = navigasyonKur(ctx, { bildir: (y) => bildirimler.push(y) });
const { haritaSistemiKur, HIZLI_DURAKLAR } = await import('../ornek/harita.js');
const hatalar = [], asilHata = console.error; console.error = (...a) => { hatalar.push(a.map((x) => x?.stack ?? x).join(' ')); asilHata(...a); };
const harita = haritaSistemiKur(ctx, { yerler, sehir, isinlan: (d, kip) => isinlanan.push([d.ad, kip]) }), H = globalThis.__harita, cv = document.getElementById('buyukHarita');
console.log(`== ${I.ILCE_AD}${MOBIL ? ' (telefon)' : ''}: ${liste.length} köy, ${yerler.length} yer, ${HIZLI_DURAKLAR.length} durak, ${ctx.yolAgi.yollar.length} yol`);

// ---- 1) simgeler: her tür, her boy; bilinmeyen tür ----
{
  const S = await import('../ornek/harita-simge.js'), g = new SahteTuval().getContext(); let n = 0;
  for (const t of [...S.SIMGE_TURLERI, 'yokboyle']) for (const boy of [6, 9, 18, 22, 32]) for (const o of [{}, { soluk: true }, { secili: true }, { renk: '#123456' }]) { S.simgeCiz(g, t, 40, 40, { boy, ...o }); n++; const k = S.simgeKutu(t, 40, 40, boy); if (!(k[2] > k[0] && k[3] > k[1])) hata++; }
  const istenen = 'durak gorev benzin galeri taksi minibus is av avbayi koy mezra eczane otel cami okul lokanta kafe otogar ptt belediye adliye hastane otopark kamp seyir gezi kale turbe market park tarla at araba arazi kapi hedef zirve'.split(' '), yok = istenen.filter((t) => !S.SIMGE_TURLERI.includes(t));
  adim(!yok.length && !g.yigin.length && !g.yazilar.length, 'simge', `${S.SIMGE_TURLERI.length} tür, ${n} çizim, harf yok${yok.length ? ' · EKSİK ' + yok : ''}`);
  adim(S.SIMGE_TURLERI.every((t) => /^<svg.*<\/svg>$/.test(S.simgeSvg(t)) && !/NaN|undefined/.test(S.simgeSvg(t))), 'simge svg');
}

// ---- 2) yazı yerleşimi: ekran boyları × yakınlıklar × yerler ----
const ayrik = (P, Q) => { for (const A of [P, Q]) for (let i = 0; i < 2; i++) { const nx = -(A[i + 1][1] - A[i][1]), ny = A[i + 1][0] - A[i][0]; let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (const [x, y] of P) { const d = x * nx + y * ny; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const [x, y] of Q) { const d = x * nx + y * ny; b0 = Math.min(b0, d); b1 = Math.max(b1, d); } if (a1 <= b0 + 1e-6 || b1 <= a0 + 1e-6) return true; } return false; };
const dokum = (ad) => { // TUVAL: görünen kareyi oluşturan bütün tuvaller
  fs.mkdirSync(TUVAL, { recursive: true }); const T = {}, al = (id) => { if (T[id]) return; const c = tuvaller.get(id); T[id] = { w: c.width, h: c.height, k: c.g?.kayit ?? [] }; if (c.resim) { fs.writeFileSync(path.join(TUVAL, `${ILCE}-${id}.rgba`), Buffer.from(c.resim.data.buffer)); T[id].resim = `${ILCE}-${id}.rgba`; T[id].k = []; } for (const o of T[id].k) if (o.t === 'i') al(o.id); };
  al(cv.sira); fs.writeFileSync(path.join(TUVAL, `${ILCE}-${ad}.json`), JSON.stringify({ kok: cv.sira, T }));
};
harita.ac(); await kare(3);
const EKRANLAR = MOBIL ? [[667, 375], [932, 430]] : [[960, 700], [1240, 790]], bk = liste.reduce((a, b) => (b.bina > a.bina ? b : a));
const MERKEZLER = [['kasaba', mx, mz], ['köy', bk.x, bk.z], ...(I.DOGU ? [['dağ', 14600, -18000]] : [])];
const satir = []; let topCak = 0, topSimge = 0, topTas = 0, topAlt = 0;
isRota = [[oyuncu.x, oyuncu.z], [oyuncu.x + 300, oyuncu.z + 120], [bk.x + 40, bk.z + 25]]; hikaye = { ad: 'Emanet', adim: 1, adimSayisi: 4, yazi: 'Zarfı götür', hedef: { x: liste.at(-1).x, z: liste.at(-1).z, ad: `${liste.at(-1).ad} köyü` }, ilce: ILCE };
for (const [ew, eh] of EKRANLAR) {
  Object.assign(EKRAN, { w: ew, h: eh }); for (const f of pencereOlay.resize ?? []) f(); await kare(2);
  for (const m of process.env.MPP ? [+process.env.MPP] : [1e9, 45, 24, 11, 5, 2, 0.8]) {
    const o = { yazi: 0, simge: 0, gizli: 0, ms: 0, cak: 0 };
    for (const [yer, x, z] of m > 1e6 ? MERKEZLER.slice(0, 1) : MERKEZLER) {
      { const g = H.gorunum(); H.yakinlas(g.mpp / m); } for (let i = 0; i < 2; i++) { const g = H.gorunum(); H.kaydir((x - g.cx) / g.mpp, (z - g.cz) / g.mpp); }
      if (yer === 'kasaba' && m <= 45 && m > 3) { H.tikla(x + m * 90, z - m * 60); await kare(2); }
      const ms = H.ciz(), Y = H.yerlesim(), gt = cv.getContext('2d').cizilen?.find((c) => c.g?.yazilar.length === Y.yazilar.length && c.width > EKRAN.w * 1.05)?.g; if (!gt) { adim(false, 'katman tuvali bulunamadı'); continue; }
      // gt: ekrana en son basılan katman (iki katman tuvali sırayla kullanılır; bütün tuvallerde aranınca aynı sayıda yazısı olan eskisi çıkabiliyordu)
      const dpr = gt.canvas.width / (EKRAN.w + Y.pay * 2), L = gt.yazilar; let cak = 0;
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (!ayrik(L[i].kose, L[j].kose)) { cak++; if (cak < 4) console.log(`    çakışma ${yer} mpp ${m}: "${L[i].s}" × "${L[j].s}"`); }
      const kutular = ['.hrDugmeler', '#haritaOlcek', '#haritaSecim', '#haritaNav', '#haritaKapat', '#haritaListeBtn'].map((q) => kokOge.querySelector(q)?.getBoundingClientRect()).filter((q) => q?.width);
      for (const t of L) { const px = t.kose.map((p) => [p[0] / dpr - Y.pay, p[1] / dpr - Y.pay]); if (px.some(([a, b]) => a < 0 || b < 0 || a > EKRAN.w || b > EKRAN.h)) topTas++; if (kutular.some((k) => !ayrik(px, [[k.left, k.top], [k.right, k.top], [k.right, k.bottom], [k.left, k.bottom]]))) topAlt++; }
      const g = Y.simgeler.filter((s) => s.son && !s.gizli), oy = (s) => (s.yer[1] + s.yer[3]) / 2; let sc = 0; for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) if (!g[i].zorunlu && !g[j].zorunlu && Math.hypot(g[i].x - g[j].x, oy(g[i]) - oy(g[j])) < (g[i].son + g[j].son) / 2 - 1) sc++;
      o.yazi += L.length; o.simge += g.length; o.gizli += Y.simgeler.length - g.length; o.ms = Math.max(o.ms, ms); o.cak += cak; topCak += cak; topSimge += sc;
      if (TUVAL && ew === EKRANLAR.at(MOBIL ? 0 : -1)[0]) dokum(`${MOBIL ? 'tel' : 'mas'}-${yer}-${m > 1e6 ? 'tum' : m}`);
    }
    satir.push([`${ew}×${eh}`, m > 1e6 ? 'bütün ilçe' : m + ' m/px', o.yazi, o.simge, o.gizli, o.cak, o.ms.toFixed(1)]);
    if (H.secili()) kokOge.querySelectorAll('.hrEylem button').at(-1)?.click();
  }
}
console.log('  ekran      yakınlık     yazı  simge  gizli  çakışan  hesap ms'); for (const s of satir) console.log('  ' + s[0].padEnd(11) + s[1].padEnd(12) + s.slice(2, 5).map((v) => String(v).padStart(5) + '  ').join('') + String(s[5]).padStart(7) + '  ' + s[6].padStart(8));
adim(topCak === 0, 'üst üste binen yazı', String(topCak)); adim(topSimge === 0, 'üst üste binen simge', String(topSimge)); adim(topTas === 0, 'ekrandan taşan yazı', String(topTas)); adim(topAlt === 0, 'düğme ya da kart altında kalan yazı', String(topAlt));

// ---- 3) sürükleme: kare başına iş ----
{
  const g0 = H.gorunum(); H.yakinlas(g0.mpp / 5); H.ciz(); await kare(4); const olay = (t, x, y) => cv.olay(t, { pointerId: 1, pointerType: 'touch', clientX: x, clientY: y, type: t });
  let uzun = Infinity; for (let n = 0; n < 3 && uzun >= 16; n++) { // bilgisayar o an doluysa tek kare uzar: en çok üç kez denenir, gerçek takılma her seferinde çıkar
    enUzunKare = 0; olay('pointerdown', 300, 200); for (let i = 1; i <= 60; i++) { olay('pointermove', 300 - i * 6, 200 + i * 2); await kare(); } uzun = Math.min(uzun, enUzunKare); olay('pointerup', -60, 320); await bekle(120); await kare(40);
  }
  adim(!H.secili(), 'sürükleme seçim yapmaz'); adim(uzun < 16, 'sürükleme', `60 kare, en uzun iş ${uzun.toFixed(1)} ms (bilgisayarda; tuval boyaması hariç)`);
}
// ---- 4) akış: dokun → iğne → rota; Vazgeç; Yola çık; kapatma; liste; noktaGoster; av / kapı / minibüs ----
{
  const dugmeler = () => kokOge.querySelectorAll('#haritaSecim .hrEylem button'), eylem = () => dugmeler().map((b) => b.textContent), bas = (ad) => dugmeler().find((b) => b.textContent === ad)?.click(), hedefAd = () => ctx.nav.durum()?.hedef.ad ?? null, acik = () => kokOge.style.display === 'flex', kartAcik = () => document.getElementById('haritaSecim').style.display === 'flex', dur = async (n = 4) => { for (let i = 0; i < n; i++) { await kare(); await bekle(2); } }, yolYazi = () => kokOge.querySelector('.hrYol').textContent;
  if (H.secili()) bas('Vazgeç'); await dur(); ctx.nav.iptal(); isRota = null; hikaye = null; const uzakta = liste.filter((k) => Math.hypot(k.x - mx, k.z - mz) > 4000), k1 = uzakta[2], k2 = uzakta[uzakta.length >> 1];
  if (!harita.acikMi()) harita.ac(); await dur();
  H.sigdir([oyuncu, k1, k2]); H.tikla(k1.x, k1.z); adim(kartAcik() && hedefAd() === null && acik(), 'dokununca kart ve iğne hemen, rota sonraki karede'); await dur();
  adim(hedefAd() !== null && ctx.nav.durum().nokta > 2 && acik(), 'rota kuruldu, harita açık', `${hedefAd()} · ${yolYazi()} · ${eylem().join(', ')}`);
  bas('Yola çık'); await dur(); const ilk = hedefAd(); adim(!acik() && ilk !== null, '"Yola çık" haritayı kapatır, hedef kalır', ilk);
  harita.ac(); await dur(); { const g = H.gorunum(), px = (x) => (x - g.cx) / g.mpp + g.Wc / 2, pz = (z) => (z - g.cz) / g.mpp + g.Hc / 2, d = ctx.nav.durum().hedef, ic = (x, z) => px(x) > 0 && px(x) < g.Wc && pz(z) > 0 && pz(z) < g.Hc; adim(ic(oyuncu.x, oyuncu.z) && ic(d.x, d.z), 'açılınca oyuncu ve hedef birlikte görünür'); }
  adim(document.getElementById('haritaNav').style.display === 'flex', 'etkin yol tarifi şeridi', document.getElementById('haritaNav').textContent);
  H.sigdir([oyuncu, k1, k2]); H.tikla(k2.x, k2.z); await dur(); const yeni = hedefAd(); bas('Vazgeç'); await dur(); adim(yeni !== ilk && hedefAd() === ilk && acik(), 'Vazgeç: önceki yol tarifi geri geldi', `${ilk} → ${yeni} → ${hedefAd()}`);
  H.tikla(k2.x, k2.z); await dur(); harita.kapat(); await dur(); adim(hedefAd() === ilk, 'onaylamadan kapatınca önceki hedef durur', hedefAd());
  ctx.nav.iptal(); harita.ac(); await dur(); H.tikla(mx + 5000, mz + 3500); await dur(); const ara1 = hedefAd(); harita.kapat(); await dur(); adim(ara1 !== null && hedefAd() === null, 'önceki hedef yokken onaylamadan kapatınca hedef kalmaz', `${ara1} → ${hedefAd()}`);
  const kalan = [...tuvaller.values()].filter((c) => c.width * c.height > 2e5), benim = kalan.filter((c) => c === cv || c.sahip === 'harita.js'); adim(cv.width === 0 && benim.length <= 1, 'kapanınca büyük tuvaller bırakıldı (yalnız bütün ilçe resmi kalır)', 'kalan: ' + kalan.map((c) => `${c.sahip} ${c.width}×${c.height}`).join(', '));
  adim(harita.noktaGoster('kasaba:hal') && acik() && kokOge.querySelector('.hrBilgi b').textContent === 'Hal', 'noktaGoster("kasaba:hal")', eylem().join(', ')); await dur(); bas('Işınlan'); await dur(); adim(isinlanan.at(-1)?.[0] === 'Hal' && isinlanan.at(-1)[1] === 'yaya' && !acik() && hedefAd() === null, 'Işınlan', JSON.stringify(isinlanan.at(-1)));
  harita.ac(); H.listeAyarla(true); const say = H.ara('').length, cami = H.ara('cami').length, koy = H.ara(k1.ad.slice(0, 4)); adim(say > 10 && koy.includes(k1.ad), 'arama', `boş ${say}, "cami" ${cami}, "${k1.ad.slice(0, 4)}" ${koy.length}`);
  H.ara(k1.ad); document.getElementById('haritaListe').querySelectorAll('.durakBtn')[0].click(); await dur(); adim(H.secili() !== null && kartAcik(), 'listeden seçim', H.secili()?.ad); bas('Vazgeç'); await dur();
  const kapi = I.ILCE_KAPI_DURAK[0]; H.sigdir([oyuncu, kapi]); H.tikla(kapi.x, kapi.z); await dur(); adim(H.secili()?.ad === kapi.ad && eylem().includes('Işınlan'), 'ilçe kapısı', `${H.secili()?.ad} · ${yolYazi()}`); bas('Işınlan'); await dur(); adim(isinlanan.at(-1)[0] === kapi.ad, 'ilçe kapısından geçiş isinlan ile', isinlanan.at(-1).join(' '));
  if (I.DOGU) { harita.ac(); H.ara('av'); document.getElementById('haritaListe').querySelectorAll('.durakBtn')[0].click(); await dur(); adim(eylem().includes('Ava çık'), 'av sahası', eylem().join(', ')); bas('Ava çık'); await dur(); adim(isinlanan.at(-1)[1] === 'av', 'Ava çık', isinlanan.at(-1).join(' ')); }
  hikaye = { ad: 'Emanet', yazi: 'Zarfı götür', hedef: { x: k2.x, z: k2.z, ad: k2.ad }, ilce: ILCE }; ctx.nav.iptal(); harita.ac(); await dur(); H.ciz(); const gv = H.yerlesim().simgeler.find((s) => s.tur === 'gorev'); adim(!!gv?.son, 'görev hedefi haritada, açılışta görünür', gv?.ad); H.tikla(k2.x, k2.z); await dur(); adim(H.secili()?.tur === 'gorev', 'görev iğnesine dokununca görev kartı', kokOge.querySelector('.hrBilgi small').textContent); bas('Vazgeç'); await dur();
  const komsu = I.ILCE_KAPI_DURAK[0]; hikaye = { ad: 'Emanet', hedef: { x: 1, z: 1, ad: 'x' }, ilce: komsu.ilce }; H.sigdir([oyuncu, komsu]); H.ciz(); const gk = H.yerlesim().simgeler.find((s) => s.tur === 'gorev'); adim(!!gk && Math.hypot(komsu.x - gk.wx, komsu.z - gk.wz) < 1, 'başka ilçedeki görev: kapı gösterilir', gk?.ad ?? 'yok');
  hikaye = null; await dur(); // çift dokunuş: yakınlaşır, ilk dokunuşun hedefi geri alınır
  ctx.nav.iptal(); const m0 = H.gorunum().mpp, dokun = (x, y) => { cv.olay('pointerdown', { pointerId: 3, pointerType: 'touch', clientX: x, clientY: y, type: 'pointerdown' }); cv.olay('pointerup', { pointerId: 3, pointerType: 'touch', clientX: x, clientY: y, type: 'pointerup' }); }; dokun(210, 170); dokun(212, 171); await dur(); adim(H.gorunum().mpp < m0 && !H.secili() && hedefAd() === null, 'çift dokunuş yakınlaştırır, hedef koymaz');
  // il haritası: anahtar görünür, açılır, seçilen ilçenin kapısı ilçe haritasında seçilir
  const gor = document.getElementById('haritaGorunum'); await bekle(60); if (gor.style.display !== 'none') { gor.querySelectorAll('button')[1].click(); await dur(); const ilAcik = document.getElementById('haritaIl').style.display === 'block' && document.getElementById('haritaIl').children.length > 0; gor.querySelectorAll('button')[0].click(); await dur(); adim(ilAcik && document.getElementById('haritaIl').style.display === 'none', 'İlçe / Ağrı ili anahtarı', gor.textContent); } else console.log('  bilgi  harita-il.js yüklenemedi, anahtar gizli');
  kokOge.querySelectorAll('[data-h]').forEach((b) => b.click()); await dur(8); adim(kokOge.sinif.has('hrGece'), 'düğmeler (tema dahil) hatasız'); harita.acKapa(); await dur(); adim(!acik() && !harita.acikMi(), 'acKapa');
}
adim(!hatalar.length, 'çizim hatası', hatalar.length ? String(hatalar.length) : '');
console.log(hata ? `  ${hata} hata` : '  hata yok'); process.exit(hata ? 1 : 0);
