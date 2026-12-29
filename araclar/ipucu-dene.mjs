// İlk açılış, menü, ipucu sırası ve bildirimler: tarayıcısız deneme (sahte DOM, sahte saat; birkaç saniye).
//   node araclar/ipucu-dene.mjs            hepsi
//   node araclar/ipucu-dene.mjs akis       ilk açılıştan sürmeye kaç dokunuş (önce: 9d7259c kaydı, sonra: çalışma ağacı), ilçe değiştirme, duraklatma, telefon, kayıt, bildirim
//   node araclar/ipucu-dene.mjs yazi       telefonda tuş adı temizliği (dokunmaYazi), oyunun kendi cümleleriyle
//   node araclar/ipucu-dene.mjs ipucu      ipucu sırası benzetimi (klavye, telefon, ikinci oyun, hikâye, konuşma), yazı boyları
//   node araclar/ipucu-dene.mjs yer        menü bölümleri telefona sığıyor mu, ipucu kutusu düğmelere biniyor mu (gerçek CSS; yerleşim hesabı ekran-yerlesim.mjs'in)
import { registerHooks } from 'node:module';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { performance as saatli } from 'node:perf_hooks';

const KOK = new URL('..', import.meta.url), ORNEK = new URL('../ornek/', import.meta.url).href, ESKI_KAYIT = '9d7259c';
const neler = process.argv.slice(2), kos = (ad) => !neler.length || neler.includes(ad);
let kusur = 0;
const bak = (ad, tamam, ek = '') => { if (!tamam) kusur++; console.log(`  ${tamam ? 'tamam' : 'KUSUR'}  ${ad}${ek !== '' ? `  (${ek})` : ''}`); };

// ---- modüller: ağır olanların yerine küçük karşılıklar; ?s=<ad> her sahnede ilce, giris, ipucu, oyun-ui'yi baştan yükler; ?s=eski… eski kayıttan ----
const YEDEK = {
  'gorevler.js': "export const GOREV_HEPSI = [], GOREV_LISTE = [{ id: 'a', ad: 'Deneme görevi', ikon: '', ozet: '', odul: 1 }]; export const eldekiSorulsun = () => false;",
  'glb-karakter.js': "export const KARAKTER_SECENEKLERI = [{ kod: 'ana', ad: 'Ana karakter' }]; export const karakterSecimi = () => 'ana'; export const karakterSecimiKaydet = () => {};",
  'hava.js': "export const varsayilanMevsim = () => 'kis';",
  'dag.js': 'export const DAG_NOKTALAR = { zirve: { x: 14603, z: -20135 } };',
  'araclar-modeller.js': "export const ARAC_TURLERI = [{ tur: 'sedan', ad: 'Eski taksi' }, { tur: 'kamyonet', ad: 'Kamyonet' }];",
};
const TAZE = new Set(['ilce-kilit.js', 'ilce-sema.js', 'ilce.js', 'giris.js', 'ipucu.js', 'oyun-ui.js']);
registerHooks({
  resolve(s, c, n) {
    const r = n(s, c), ad = r.url.startsWith(ORNEK) ? r.url.slice(ORNEK.length).split('?')[0] : '';
    const q = c.parentURL?.startsWith('file:') ? new URL(c.parentURL).searchParams.get('s') : null;
    return q && TAZE.has(ad) && !r.url.includes('?') ? { ...r, url: `${r.url}?s=${q}` } : r;
  },
  load(u, c, n) {
    const ad = u.startsWith(ORNEK) ? u.slice(ORNEK.length).split('?')[0] : '';
    if (YEDEK[ad]) return { format: 'module', source: YEDEK[ad], shortCircuit: true };
    if (u.includes('?s=eski') && ['oyun-ui.js', 'giris.js'].includes(ad)) return { format: 'module', source: execFileSync('git', ['show', `${ESKI_KAYIT}:ornek/${ad}`], { cwd: KOK, encoding: 'utf8' }), shortCircuit: true };
    if (u.endsWith('ekran-yerlesim.mjs?yalniz')) { const k = readFileSync(new URL('araclar/ekran-yerlesim.mjs', KOK), 'utf8'); return { format: 'module', source: k.slice(0, k.search(/\nif \(ARG/)) + '\nexport { E, Yerlesim, css, denetle, KIPLER };', shortCircuit: true }; }
    return n(u, c);
  },
});

// ---- sahte DOM: innerHTML okur, basit seçicileri bilir, yazmaları sayar ----
let yazma = 0;
const BOS = new Set(['img', 'input', 'br', 'path', 'circle', 'polygon', 'polyline', 'line', 'rect']);
const deve = (s) => s.replace(/-(\w)/g, (_, c) => c.toUpperCase());
class Oge {
  constructor(tur) {
    this.tur = tur.toLowerCase(); this.tagName = tur.toUpperCase(); this.dugumler = []; this.ust = null; this.oz = {}; this.dinle = {}; this.sinif = new Set(); this.dataset = {}; this.value = ''; this.disabled = false; this.scrollTop = 0; this.offsetWidth = 0;
    this.style = new Proxy({}, { set: (o, k, v) => { yazma++; o[k] = v; return true; } });
    const s = this.sinif;
    this.classList = { add: (...a) => { yazma++; a.forEach((x) => s.add(x)); }, remove: (...a) => { yazma++; a.forEach((x) => s.delete(x)); }, toggle: (a, v) => { yazma++; const d = v ?? !s.has(a); if (d) s.add(a); else s.delete(a); return d; }, contains: (a) => s.has(a) };
  }
  get id() { return this.oz.id ?? ''; } set id(v) { this.oz.id = v; }
  get className() { return [...this.sinif].join(' '); } set className(v) { yazma++; this.sinif.clear(); String(v).split(/\s+/).forEach((x) => x && this.sinif.add(x)); }
  get children() { return this.dugumler.filter((d) => d instanceof Oge); } get parentElement() { return this.ust; }
  get firstElementChild() { return this.children[0] ?? null; } get lastElementChild() { return this.children.at(-1) ?? null; }
  get textContent() { return this.dugumler.map((d) => (d instanceof Oge ? d.textContent : d)).join(''); } set textContent(v) { yazma++; this.dugumler = [String(v)]; }
  setAttribute(a, v) {
    if (a === 'class') this.className = v;
    else if (a === 'style') for (const q of v.split(';')) { const [k, d] = q.split(':'); if (d) this.style[deve(k.trim())] = d.trim(); }
    else { this.oz[a] = v; if (a.startsWith('data-')) this.dataset[deve(a.slice(5))] = v; if (a === 'disabled') this.disabled = true; if (a === 'value') this.value = v; }
  }
  getAttribute(a) { return this.oz[a] ?? null; }
  set innerHTML(h) {
    yazma++; this.dugumler = []; let u = this;
    for (const m of String(h).matchAll(/<\/(\w+)>|<(\w+)((?:[^>"]|"[^"]*")*?)(\/)?>|([^<]+)/g)) {
      if (m[1]) { let e = u; while (e !== this && e.tur !== m[1].toLowerCase()) e = e.ust; if (e === this) throw new Error(`fazla kapanış </${m[1]}>: ${String(h).slice(0, 80)}`); u = e.ust; }
      else if (m[2]) { const e = new Oge(m[2]); for (const q of m[3].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) e.setAttribute(q[1], q[2] ?? ''); e.ust = u; u.dugumler.push(e); if (!m[4] && !BOS.has(e.tur)) u = e; }
      else if (m[5].trim()) u.dugumler.push(m[5]);
    }
    if (u !== this) throw new Error(`kapanmayan <${u.tur}>: ${String(h).slice(0, 80)}`);
  }
  _al(e) { if (e.ust) e.ust.dugumler.splice(e.ust.dugumler.indexOf(e), 1); }
  appendChild(e) { yazma++; this._al(e); e.ust = this; this.dugumler.push(e); return e; }
  append(...l) { l.forEach((e) => this.appendChild(e)); }
  before(e) { this._al(e); e.ust = this.ust; this.ust.dugumler.splice(this.ust.dugumler.indexOf(this), 0, e); }
  remove() { this._al(this); this.ust = null; }
  addEventListener(o, f) { (this.dinle[o] ??= []).push(f); }
  olay(o, e = {}) { e.target ??= this; for (let u = this; u; u = u.ust) for (const f of [...(u.dinle[o] ?? [])]) f(e); }
  click() { if (!this.disabled) this.olay('click'); }
  uyar(s) {
    const m = s.match(/^(\w+)?(?:#([\w-]+))?((?:\.[\w-]+)*)((?:\[[^\]]+\])*)$/); if (!m) throw new Error('seçici: ' + s);
    return (!m[1] || m[1] === this.tur) && (!m[2] || m[2] === this.id) && m[3].split('.').filter(Boolean).every((c) => this.sinif.has(c)) && [...m[4].matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)].every(([, a, v]) => a in this.oz && (v === undefined || this.oz[a] === v));
  }
  closest(s) { for (let u = this; u; u = u.ust) if (u.uyar(s)) return u; return null; }
  querySelectorAll(s) { const p = s.trim().split(/\s+/), l = []; const gez = (e) => { for (const c of e.children) { if (c.uyar(p.at(-1))) { let i = p.length - 2; for (let u = c.ust; u && i >= 0; u = u.ust) if (u.uyar(p[i])) i--; if (i < 0) l.push(c); } gez(c); } }; gez(this); return l; }
  querySelector(s) { return this.querySelectorAll(s)[0] ?? null; }
  getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
  getContext() { return null; }
}
const depo = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
let zaman0 = 0, sayaclar = [], sayacNo = 0; // sahte saat: girişin kendiliğinden geçen kartları, ilçe perdesi
globalThis.setTimeout = (f, ms = 0) => { sayaclar.push({ no: ++sayacNo, t: zaman0 + ms, f }); return sayacNo; };
globalThis.clearTimeout = (n) => { sayaclar = sayaclar.filter((s) => s.no !== n); };
const ilerlet = (ms) => { const son = zaman0 + ms; for (;;) { const s = sayaclar.filter((q) => q.t <= son).sort((a, b) => a.t - b.t)[0]; if (!s) break; sayaclar.splice(sayaclar.indexOf(s), 1); zaman0 = s.t; s.f(); } zaman0 = son; };
let pencere = {}, belge = {}, yenilenen = [];
const G = (ad, v) => Object.defineProperty(globalThis, ad, { value: v, configurable: true, writable: true });
const yeniDepo = () => { G('localStorage', depo()); G('sessionStorage', depo()); }; yeniDepo();
G('addEventListener', (o, f, c) => { (pencere[o] ??= []).push({ f, c: !!(c?.capture ?? c) }); });
G('removeEventListener', (o, f) => { pencere[o] = (pencere[o] ?? []).filter((q) => q.f !== f); });
const olay = (o, e = {}) => { let dur = false; Object.assign(e, { preventDefault() {}, stopImmediatePropagation() { dur = true; } }); for (const q of [...(pencere[o] ?? [])].sort((a, b) => b.c - a.c)) { if (dur) break; q.f(e); } };
const tus = (code) => olay('keydown', { code, repeat: false });

const INDEX = readFileSync(new URL('ornek/index.html', KOK), 'utf8');
const SAYFA = INDEX.match(/<div id="telefon">[\s\S]*?<div id="telIcerik"><\/div>\s*<\/div>/)[0] + INDEX.match(/<div class="panel" id="fisPanel">[\s\S]*?<\/button>\s*<\/div>/)[0]
  + '<div id="bildirim"></div><div id="rotaBilgi"></div><div id="sesDurum"></div><button id="telBtn"></button><div id="bilgiKart"></div>';
function sayfa({ webdriver = false, dokunma = false, W = 1280, H = 720, adres = 'https://ornek.invalid/' } = {}) {
  pencere = {}; belge = {}; sayaclar = []; yenilenen = [];
  const html = new Oge('html'), body = new Oge('body'), tuval = new Oge('canvas'), kap = new Oge('div'); html.appendChild(body); body.appendChild(tuval); kap.innerHTML = SAYFA; body.appendChild(kap);
  G('document', { documentElement: html, head: new Oge('head'), body, activeElement: body, pointerLockElement: null, hidden: false, createElement: (t) => new Oge(t), getElementById: (id) => html.querySelector('#' + id), querySelector: (s) => html.querySelector(s), querySelectorAll: (s) => html.querySelectorAll(s), addEventListener: (o, f) => (belge[o] ??= []).push(f), elementFromPoint: () => tuval });
  G('location', { href: adres, search: new URL(adres).search, reload() { yenilenen.push(adres); }, replace(u) { yenilenen.push(u); } });
  G('navigator', { webdriver }); G('innerWidth', W); G('innerHeight', H);
  if (dokunma) html.sinif.add('dok-acik');
  return { html, body, tuval };
}
const el = (s) => document.querySelector(s);
const gorunen = (e) => { for (let u = e; u; u = u.ust) if (u.style.display === 'none') return false; return !!e; };
let dokunus = 0;
const dokun = (s) => { const e = el(s); if (!gorunen(e)) throw new Error('görünmeyen düğme: ' + s); if (e.disabled) throw new Error('kapalı düğme: ' + s); dokunus++; e.click(); };

let sahneNo = 0;
async function oyun(ad, S = {}) {
  const M = await import(`../ornek/oyun-ui.js?s=${ad}${++sahneNo}`), k = { x: 0, y: 1900, z: 0, yon: 0, hiz: 0 }, basla = [], uygulanan = [];
  const ctx = { sahne: { add() {} }, zemin: { y: () => 1900 }, kip: { aktifAd: 'arac', konum: () => k }, renderer: { domElement: S.tuval }, girdi: { basili: { gaz: true } }, nav: { hedefler: [], hedefAyarla(h) { this.hedefler.push(h); } }, ...(S.ctx ?? {}) };
  const isler = { para: 0, gecmis: [], etkin: null, hedef: () => null, guncelle: () => null, teklifler: () => [], rota: () => null, ...(S.isler ?? {}) };
  const zaman = { saat: 16, hiz: 0.5, ayarla(s) { this.saat = s; } };
  const ui = M.oyunUiKur(ctx, { isler, stiller: [{ kod: 'sinema', ad: 'Sinema' }], aktifStil: { kod: 'sinema' }, zaman, mevsim: 'takvim', kalite: 'oto', meta: { atif: 'OpenStreetMap' }, ses: { sessiz: false, sessizDegistir: () => true }, kayit: M.kayitOku(), onBasla: (s) => basla.push(s), uygula: (s) => uygulanan.push(s), ...(S.secenek ?? {}) });
  if (S.ekonomi) ctx.ekonomi = S.ekonomi(isler);
  ui.menuGoster(); return { M, ctx, isler, ui, basla, uygulanan, k, zaman };
}
const sec3 = () => { dokun('#menuBasla'); dokun('#ilceDevam'); dokun('#basBasla'); }; // Başla → ilçe → saat, mevsim, akış
const basla = () => { sec3(); if (el('#girisPerde')) dokun('#girisGec'); };

// ================= 1) AKIŞ =================
if (kos('akis')) {
  console.log('\nAKIŞ: ilk açılıştan sürmeye dokunuş');
  const ac = async (ad, yol, taze = true) => { if (taze) yeniDepo(); const O = await oyun(ad, sayfa()); dokunus = 0; const t = zaman0; yol(); return { O, n: dokunus, sn: (zaman0 - t) / 1000 }; };
  const eskiYol = (son) => () => { dokun('#menuBasla'); dokun('#ilceDevam'); dokun('#basBasla'); son?.(); };
  const A = await ac('eski', eskiYol(() => { while (el('#girisPerde')) dokun(el('.girisDugme') ? '.girisDugme' : '#girisIc'); }));
  const A2 = await ac('eski', eskiYol(() => dokun('#girisGec')));
  const C = await ac('eski', eskiYol(), false);
  const B = await ac('yeni', () => { sec3(); while (!el('.girisDugme')) ilerlet(500); dokun('.girisDugme'); });
  const B2 = await ac('yeni', () => { sec3(); dokun('#girisGec'); });
  let yazi = ''; const D = await ac('yeni', () => { yazi = el('#menuDevam').textContent; dokun('#menuDevam'); }, false);
  console.log(`  ilk oyun   önce: ${A.n} (kartları okuyan), ${A2.n} (Geç)   sonra: ${B.n} (kartlar ${B.sn.toFixed(0)} sn'de kendi akar), ${B2.n} (Geç)`);
  console.log(`  ikinci oyun önce: ${C.n}   sonra: ${D.n}   düğme: "${yazi}"`);
  bak('altı yolda da oyun bir kez başladı', [A, A2, B, B2, C, D].every((q) => q.O.basla.length === 1), [A, A2, B, B2, C, D].map((q) => q.O.basla.length).join());
  bak('ilk oyun 16:00, ilkGiris', B.O.basla[0].saat === '16' && B.O.basla[0].ilkGiris === true, JSON.stringify(B.O.basla[0]));
  bak('ikinci oyun tek dokunuş, kaldığı saat, girişsiz', D.n === 1 && D.O.basla[0].saat === 'kayit' && !D.O.basla[0].ilkGiris && yazi.startsWith('Devam et'));
  { const O = await oyun('yeni', sayfa()); tus('Enter'); bak('kayıt varken Enter kaldığı yerden sürdürür', O.basla.length === 1 && O.basla[0].saat === 'kayit'); }
  { yeniDepo(); const O = await oyun('yeni', sayfa()); bak('ilk açılışta yalnız "Başla", "Devam et" yok', el('#menuBasla span').textContent === 'Başla' && !el('#menuDevam')); tus('Enter'); tus('Enter'); tus('Enter'); if (el('#girisPerde')) dokun('#girisGec'); bak('Enter üç adımı da geçer', O.basla.length === 1); }
  // Başla → ilçe → saat, mevsim, akış: sıra, Geri, önizleme, seçilenle başlama
  { yeniDepo(); const O = await oyun('yeni', sayfa()); basla(); const O2 = await oyun('yeni', sayfa()), ad = () => el('#menuAltPanel h3').textContent; const s = [];
    dokun('#menuBasla'); s.push(ad()); dokun('#ilceDevam'); s.push(ad()); dokun('#menuGeri'); s.push(ad()); dokun('#menuGeri'); bak('sıra: ilçe → saat ve mevsim; Geri bir adım geri gider', s.join(' | ') === 'İlçe seç | Doğubayazıt · Saat ve mevsim | İlçe seç' && !el('#acilisMenu').sinif.has('panelli'), s.join(' | '));
    dokun('#menuBasla'); dokun('#ilceDevam'); dokun('.basSecim[data-grup="saat"] button[data-k="7"]'); dokun('.basSecim[data-grup="mevsim"] button[data-k="yaz"]'); dokun('.basSecim[data-grup="hiz"] button[data-k="0.0166667"]');
    bak('seçilen saat ve mevsim menü arkasında hemen görünür', O2.uygulanan.at(-1)?.saat === '7' && O2.uygulanan.at(-1)?.mevsim === 'yaz' && !O2.basla.length, JSON.stringify(O2.uygulanan.at(-1)));
    dokun('#basBasla'); const b = O2.basla[0]; bak('oyun seçilen saat, mevsim ve akışla, ilçenin başında açılır', O2.basla.length === 1 && b.saat === '7' && b.mevsim === 'yaz' && b.hiz === '0.0166667' && !b.yer, JSON.stringify(b)); }
  { const O = await oyun('yeni', sayfa()); dokun('#menuBasla'); dokun('#ilceDevam'); dokun('.basSecim[data-grup="saat"] button[data-k="22"]'); dokun('#menuGeri'); dokun('#menuGeri'); dokun('#menuDevam'); bak('saate bakıp vazgeçince "Devam et" kaldığı saatle açar', O.basla[0]?.saat === '16', JSON.stringify(O.basla[0])); }
  { yeniDepo(); const O = await oyun('yeni', sayfa()); basla(); bak('hiç seçilmediyse akış "Gerçek"', O.basla[0].hiz === '0.0166667'); }
  { yeniDepo(); const O = await oyun('yeni', sayfa({ webdriver: true })); dokun('#menuBasla'); bak('navigator.webdriver: tek tık, girişsiz', O.basla.length === 1 && !el('#girisPerde')); tus('Escape'); bak('navigator.webdriver: boşta Esc duraklatmaz', !O.ui.menuAcik); }
  { await oyun('yeni', sayfa()); const hata = [];
    for (const id of ['menuBasla', 'menuAyarlar', 'menuKontroller', 'menuKunye']) { try { dokun('#' + id); if (!el('#acilisMenu').sinif.has('panelli') || !el('#menuGeri')) hata.push(id + ' açılmadı'); tus('Escape'); if (el('#acilisMenu').sinif.has('panelli')) hata.push(id + ' kapanmadı'); } catch (h) { hata.push(`${id}: ${h.message}`); } }
    bak('dört bölüm açılır, Esc ile kapanır; ilçe, saat ve av ayrı düğme değil', !hata.length && !['menuIlce', 'menuSaat', 'menuAv'].some((id) => el('#' + id)), hata.join(' · '));
    dokun('#menuAyarlar'); for (const s of ['ses', 'goruntu', 'dunya']) dokun(`[data-as="${s}"]`); dokun('#mIpucu');
    dokun('#menuKontroller'); const s1 = el('.kontrolGrid').children.length / 2; dokun('#tusHepsi'); const s2 = el('.kontrolGrid').children.length / 2; bak('kontroller: 8 satır, "Hepsi" ile çoğu', s1 === 8 && s2 > 8, `${s1} → ${s2}`); }
  { await oyun('yeni', sayfa()); const v = ['#menuBasla']; dokun('#menuBasla'); v.push(el('#ilceDevam') && '#ilceDevam', document.querySelectorAll('#ilceHarita .ilce').length === 8 && '#ilceHarita .ilce'); dokun('#ilceDevam'); v.push(el('#basBasla') && '#basBasla'); bak('eski kimlikler duruyor', v.every(Boolean), v.join(' ')); }
  { yeniDepo(); const perde = []; const S = sayfa(); S.secenek = { gecisPerdesi: (ad) => perde.push(ad) }; await oyun('yeni', S); dokunus = 0; dokun('#menuBasla'); dokun('.ilceListe button[data-ilce="tutak"]'); dokun('#ilceDevam'); dokun('.basSecim[data-grup="saat"] button[data-k="7"]'); dokun('.basSecim[data-grup="mevsim"] button[data-k="ilkbahar"]'); dokun('#basBasla'); const once = yenilenen.length; ilerlet(100);
    const O = await oyun('yeni', sayfa({ adres: yenilenen[0] ?? 'https://ornek.invalid/' })); if (el('#girisPerde')) dokun('#girisGec'); const b = O.basla[0];
    bak('başka ilçe: seçimler bitince perde → yenilenir → oyun kendiliğinden başlar', perde.join() === 'Tutak' && once === 0 && O.basla.length === 1 && b.ilce === 'tutak' && b.saat === '7' && b.mevsim === 'ilkbahar', `${dokunus} dokunuş, ${JSON.stringify(b)}`); }
  { yeniDepo(); const perde = []; const S = sayfa(); S.secenek = { gecisPerdesi: (ad) => perde.push(ad) }; await oyun('yeni', S); basla(); tus('Escape'); dokunus = 0; dokun('#menuIlce'); dokun('.ilceListe button[data-ilce="tutak"]'); const d = el('#ilceDevam').textContent; dokun('#ilceDevam'); const once = yenilenen.length; ilerlet(100);
    const O = await oyun('yeni', sayfa({ adres: yenilenen[0] ?? 'https://ornek.invalid/' })), hazir = el('#acilisMenu').sinif.has('hazir'), n = document.querySelectorAll('#basBasla').length; dokun('#basBasla'); if (el('#girisPerde')) dokun('#girisGec');
    bak('duraklatmada ilçe değiştir → perde → yenilenir → tek "Başla" → oyun', d === 'Buraya git' && perde.join() === 'Tutak' && once === 0 && hazir && n === 1 && O.basla[0]?.ilce === 'tutak', `${dokunus} dokunuş, perde "${perde.join()}", ilçe ${O.basla[0]?.ilce}`); }
  // duraklatma
  { yeniDepo(); const S = sayfa(), O = await oyun('yeni', S); basla(); tus('Escape');
    bak('Esc duraklatır, pedal bırakılır', O.ui.duraklatAcik && O.ui.menuAcik && S.html.sinif.has('menu-acik') && O.ctx.girdi.basili.gaz === false && el('#menuBasla span').textContent === 'Devam et');
    tus('Escape'); bak('Esc sürdürür; değişmeyen seçim uygulanmaz', !O.ui.menuAcik && !O.uygulanan.length && O.basla.length === 1);
    tus('Escape'); dokun('#menuSaat'); dokun('.basSecim[data-grup="mevsim"] button[data-k="yaz"]'); dokun('#basBasla'); bak('duraklatmada mevsim değişir, saat kalır', O.uygulanan.length === 1 && O.uygulanan[0].mevsim === 'yaz' && O.uygulanan[0].saat === 'kayit' && !O.ui.menuAcik, JSON.stringify(O.uygulanan[0]));
    O.ctx.harita = { acikMi: () => true }; tus('Escape'); bak('harita açıkken Esc duraklatmaz', !O.ui.menuAcik); O.ctx.harita = null;
    document.elementFromPoint = () => S.body.children[1]; tus('Escape'); bak('tanınmayan pencere açıkken Esc duraklatmaz', !O.ui.menuAcik); document.elementFromPoint = () => S.tuval;
    dokun('#telBtn'); dokun('#telMenu'); bak('telefonda "Duraklat" düğmesi', el('#telMenu').textContent === 'Duraklat' && O.ui.duraklatAcik && !O.ui.telAcik); dokun('#menuBasla');
    const O2 = await oyun('yeni', sayfa()); dokun('#menuDevam'); bak('sonraki açılışta mevsim kayıtlı hâliyle', O2.basla[0].mevsim === 'yaz' && O2.basla[0].saat === 'kayit'); }
  // av kilidi: gerçek ekonomi.js
  { yeniDepo(); const { ekonomiKur } = await import('../ornek/ekonomi.js'); const S = sayfa(); S.ekonomi = (isler) => ekonomiKur({ isler }); const O = await oyun('yeni', S); let av = 0; O.ctx.avaCik = () => av++; basla(); O.ui.avAc(); const b = el('#avBasla'); b.olay('click');
    bak('tüfek yokken "Ava çık" kilitli, basılamaz', b.disabled && b.textContent === 'Av tüfeği gerekir · 8.000 ₺' && !av && !yenilenen.length, `"${b.textContent}"`);
    dokun('#menuGeri'); bak('av bölümünde "Geri" doğrudan oyuna döner', !O.ui.menuAcik && !O.uygulanan.length);
    O.isler.para = 9000; O.ctx.ekonomi.satinAl('tufek'); O.ui.avAc(); dokun('#avBasla'); const u = O.uygulanan.at(-1); bak('tüfek alınınca açılır; dokunulmayan saat ve mevsim değişmez', av === 1 && !O.ui.menuAcik && u.saat === 'kayit' && u.mevsim === 'kis', JSON.stringify(u));
    O.ctx.kip.aktifAd = 'av'; bak('av sahasındayken yeniden açılmaz', O.ui.avAc() === false && !O.ui.menuAcik); O.ctx.kip.aktifAd = 'binek'; bak('at üstünde açılmaz', O.ui.avAc() === false && !O.ui.menuAcik); }
  // ilçe kilidi (ilce-kilit.js): soru cevaplanınca sıradaki adım, kilitli ilçeyi menüden ve telefondan açma, sınırdaki kart, av sahası
  { const kilitli = async (S = sayfa()) => { yeniDepo(); const no = `yeni${sahneNo + 1}`, K = await import(`../ornek/ilce-kilit.js?s=${no}`); K.basSec('hamur'); const { ekonomiKur } = await import(`../ornek/ekonomi.js?s=${no}`); S.ekonomi = (isler) => ekonomiKur({ isler }); return { K, O: await oyun('yeni', S) }; };
    const ad = () => el('#menuAltPanel h3').textContent; const { K, O } = await kilitli();
    bak('soru cevaplanınca menü saat ve mevsimle açılır, ilçe yeniden sorulmaz', ad() === 'Hamur · Saat ve mevsim', ad()); dokun('#menuGeri'); const L = document.querySelectorAll('.ilceListe button.kilitli').length; bak('Geri: ilçe adımında yedi ilçe kilitli', ad() === 'İlçe seç' && L === 7, `${ad()} ${L}`);
    dokun('#ilceDevam'); dokun('#basBasla'); if (el('#girisPerde')) dokun('#girisGec'); bak('oyun başladı', O.basla.length === 1);
    tus('Escape'); dokun('#menuIlce'); dokun('.ilceListe button[data-ilce="tutak"]'); bak('para yokken kilitli ilçe açılamaz', el('#ilceDevam').disabled && el('#ilceDevam').textContent === 'Aç · 5.000 ₺' && /5\.000 ₺ daha biriktir/.test(el('.ilceKart').textContent), el('.ilceAlt').textContent);
    O.isler.para = 12000; dokun('.ilceListe button[data-ilce="tutak"]'); dokun('#ilceDevam'); bak('açılınca 5.000 ₺ düşer, sayfa değişmez', O.isler.para === 7000 && K.ilceAcikMi('tutak') && !yenilenen.length && el('#ilceDevam').textContent === 'Buraya git' && el('#menuAlt').textContent.endsWith('7.000 ₺'), `${O.isler.para} ${el('#menuAlt').textContent}`);
    dokun('#ilceDevam'); ilerlet(100); bak('ikinci basış o ilçeye götürür', yenilenen.length === 1 && /ilce=tutak|invalid/.test(yenilenen[0]), yenilenen.join());
    // sınır kartı
    { const { K: K2, O: O2 } = await kilitli(); let don = 0; dokun('#basBasla'); if (el('#girisPerde')) dokun('#girisGec'); O2.isler.para = 1600; const git = { tur: 'yol', kapi: 'hamur', kip: 'arac' };
      O2.ui.ilceKilitAc('merkez', git, () => don++); bak('sınırda para yetmezse yalnız geri dönülür', O2.ui.duraklatAcik && el('#kilitAc').disabled && /3\.400 ₺ daha biriktir/.test(el('#menuAltPanel').textContent), el('#menuAltPanel').textContent);
      tus('Escape'); bak('Esc: araba geri döner, oyun sürer', don === 1 && !O2.ui.menuAcik); O2.ui.ilceKilitAc('merkez', git, () => don++); dokun('#kilitDon'); bak('"Geri dön" de aynı', don === 2 && !O2.ui.menuAcik);
      O2.isler.para = 5000; O2.ui.ilceKilitAc('merkez', git, () => don++); dokun('#kilitAc'); ilerlet(100); const g = JSON.parse(sessionStorage.getItem('agrida_gecis_v1') ?? 'null'); bak('"Aç ve geç": ödenir, yoldan geçilir', O2.isler.para === 0 && K2.ilceAcikMi('merkez') && yenilenen.length === 1 && g?.tur === 'yol' && g.kapi === 'hamur' && g.ilce === 'merkez' && don === 2, JSON.stringify(g)); }
    // telefon ve av
    { const { K: K3, O: O3 } = await kilitli(); dokun('#basBasla'); if (el('#girisPerde')) dokun('#girisGec'); O3.isler.para = 6000; dokun('#telBtn'); dokun('#telSekmeler button[data-sekme="cuzdan"]'); dokun('[data-ilceal="patnos"]'); bak('telefon Cüzdan\'dan da açılır', O3.isler.para === 1000 && K3.ilceAcikMi('patnos') && !el('[data-ilceal="patnos"]') && document.querySelectorAll('[data-ilceal]').length === 6, `${O3.isler.para}`); O3.ui.telefonKapat();
      O3.ui.avAc(); bak('Doğubayazıt kilitliyken av açılmaz', el('#avBasla').disabled && /Doğubayazıt kilitli · 5\.000 ₺/.test(el('#avBasla').textContent), el('#avBasla').textContent); }
  }
  // kaldığı yer, kapanırken kayıt
  { yeniDepo(); let yer = { kip: 'arac', x: 10.123, z: 20, yon: 1, araba: { x: 10.123, z: 20, yon: 1 }, yakit: 63.4 }; const S = sayfa(); S.secenek = { yerAl: () => yer }; const O = await oyun('yeni', S), oku = () => JSON.parse(localStorage.getItem('agrida_kayit_v1') ?? 'null');
    O.ui.kaydet(); bak('Oyna denmeden yer yazılmaz', !oku().yer); basla(); O.isler.para = 77; olay('pagehide'); bak('pagehide kaydeder', oku().para === 77 && oku().yer?.x === 10.12 && oku().yer.ilce === 'dogubayazit' && oku().yer.yakit === 63.4, JSON.stringify(oku().yer));
    yer = { kip: 'balon', x: 1, z: 1 }; O.ui.kaydet(); bak('güvensiz kipte son güvenli yer kalır', oku().yer.x === 10.12); yer = null; O.isler.para = 78; document.hidden = true; for (const f of belge.visibilitychange) f(); bak('arka plana geçince kaydeder', oku().para === 78 && oku().yer.x === 10.12);
    const v = oku(); localStorage.setItem('agrida_kayit_v1', JSON.stringify({ ...v, para: 500 })); olay('pagehide'); bak('başka sekmenin yeni kaydı ezilmez', oku().para === 500);
    const O2 = await oyun('yeni', sayfa()); dokun('#menuDevam'); bak('"Devam et" yeri verir', O2.basla[0].yer?.kip === 'arac' && O2.basla[0].yer.araba.z === 20);
    const O3 = await oyun('yeni', sayfa({ adres: 'https://ornek.invalid/?ilce=tutak' })); basla(); bak('başka ilçede eski yer verilmez', O3.basla.length === 1 && !O3.basla[0].yer); }
  // telefon: işler, teklif yenileme, hikâye, yol tarifi, etkin iş
  { yeniDepo(); const nokta = [900, 300, 5000, 1500, 60].map((x, i) => ({ id: 'n' + i, ad: 'Yer ' + i, x, z: 0, tur: i === 2 ? 'koy' : 'kasaba', uzaklik: x, satirlar: [{ ad: 'İş', ucret: '100 ₺', acik: i !== 4, mesaj: "Paran yetiyor: Garaj'dan (K) al." }] }));
    let hik = null, uretim = 0, acikH = false; const S = sayfa({ dokunma: true });
    S.ctx = { isNoktalari: { liste: () => nokta.map((n) => ({ ...n })), bul: (id) => nokta.find((n) => n.id === id), degisince() {} }, hikaye: { durum: () => hik }, harita: { acikMi: () => acikH, noktaGoster() {} } };
    S.isler = { teklifler: () => { uretim++; return [{ alis: { ad: 'Fırın' }, teslim: { ad: 'Ev' }, yuk: { ad: 'Ekmek' }, ucret: 100, mesafe: 900, sanaUzaklik: 50, dakikaBasi: 60 }]; } };
    const O = await oyun('yeni', S); basla(); dokunus = 0; dokun('#telBtn');
    const ad = document.querySelectorAll('.isKart .telSatir b').map((b) => b.textContent); bak('İşler: en yakın üç açık iş', ad.join() === 'Yer 1,Yer 0,Yer 3', ad.join()); dokun('.isKart [data-yol]');
    bak('yol tarifi: telefon + bir dokunuş', dokunus === 2 && O.ctx.nav.hedefler[0]?.x === 300 && !O.ui.telAcik);
    dokun('#telBtn'); dokun('#isTumBtn'); bak('"Hepsi": kilitli iş sebebiyle, tuş adı yok', document.querySelectorAll('.isKart').length === 5 && el('.isKart .kilitli').textContent.includes("Garaj'dan al"), el('.isKart .kilitli').textContent); dokun('#isTumBtn'); O.ui.telefonKapat();
    const u0 = uretim; O.k.x = 800; dokun('#telBtn'); O.ui.telefonKapat(); const u1 = uretim; O.k.x = 1200; dokun('#telBtn'); O.ui.telefonKapat(); bak('teklifler 1 km sonra yenilenir', u0 === 1 && u1 === 1 && uretim === 2, `${u0}, ${u1}, ${uretim}`); O.k.x = 0;
    hik = { ad: 'İlk gün', yazi: 'Çarşıya git', hedef: { x: 5, z: 6, ad: 'Çarşı' }, adim: 1, adimSayisi: 4, kalanSure: 75 }; dokun('#telBtn'); bak('Görev sekmesinde nokta', el('#telSekmeler button[data-sekme="gorev"]').sinif.has('haber'));
    dokun('#telSekmeler button[data-sekme="gorev"]'); const kart = el('#telIcerik').firstElementChild; bak('hikâye görevi en üstte, süreyle', kart.sinif.has('hikayeKart') && kart.textContent.includes('1/4 · 1:15')); dokun('#hikayeYol'); bak('hikâye hedefine yol tarifi', O.ctx.nav.hedefler[1]?.x === 5);
    hik = { ad: 'Konuş', yazi: 'Apo ile konuş', hedef: null, adim: 1, adimSayisi: 1, kalanSure: null }; dokun('#telBtn'); bak('hedefsiz, süresiz hikâye görevi', !el('#hikayeYol') && !/null|0:00/.test(el('.hikayeKart').textContent)); O.ui.telefonKapat();
    for (const s of ['cuzdan', 'damga', 'ayarlar', 'isler']) { dokun('#telBtn'); dokun(`#telSekmeler button[data-sekme="${s}"]`); O.ui.telefonKapat(); }
    bak('iş yokken etkinBilgi null', O.ui.etkinBilgi() === null);
    O.isler.etkin = { asama: 'teslim', yuk: { ad: 'Ekmek' }, alis: { ad: 'Fırın' }, sure: 120, baslangic: 0 }; O.isler.hedef = () => ({ x: 300, z: 400 }); const e0 = O.ui.etkinBilgi();
    bak('etkinBilgi biçimi', e0.tur === 'kurye' && e0.kalan === 500 && e0.sure === 120 && e0.hedef.x === 300, JSON.stringify(e0));
    for (let i = 0; i < 100; i++) O.ui.guncelle(0.1, O.k); const s1 = O.ui.etkinBilgi().sure; acikH = true; for (let i = 0; i < 100; i++) O.ui.guncelle(0.1, O.k); const s2 = O.ui.etkinBilgi().sure; acikH = false; bak('kurye süresi haritada durur', s1 === 110 && s2 === 110, `10 sn sürüş ${s1}, 10 sn harita ${s2}`); }
  // yol tarifi yazısı: cadde adı ek almaz
  { yeniDepo(); const S = sayfa(); S.isler = { etkin: { asama: 'alis', yuk: { ad: 'Ekmek' }, alis: { ad: 'Fırın', x: 100, z: 100 }, sure: 1, baslangic: 0 }, hedef: () => ({ x: 100, z: 100 }), rota: () => ({ nokta: [[0, 0], [0, 100], [100, 100]], uzunluk: 200 }) }; S.secenek = { yollar: [{ ad: 'Ağrı Caddesi', p: [0, 100, 100, 100] }] };
    const O = await oyun('yeni', S); basla(); for (let i = 0; i < 30; i++) O.ui.guncelle(0.1, O.k); const y = el('#rotaBilgi').textContent; bak('yol tarifinde "Caddesi\'a" yok', y.includes('dön · Ağrı Caddesi') && !y.includes("'a "), y); const y0 = yazma; O.ctx.surusEkran = {}; O.ui.guncelle(0.1, O.k); bak('sürüş ekranı varsa rotaBilgi gizli', el('#rotaBilgi').style.display === 'none' && yazma - y0 === 1, `${yazma - y0} yazma`); }
  // bildirim sırası
  { yeniDepo(); const O = await oyun('yeni', sayfa()); basla(); for (let i = 0; i < 9; i++) O.ui.guncelle(20, O.k);
    const B3 = el('#bildirim'), gor = []; let son = ''; const izle = (sn, f) => { for (let t = 0; t < sn; t += 0.1) { const y = B3.style.display === 'none' ? '' : B3.textContent; if (y !== son) { f(y, t); son = y; } O.ui.guncelle(0.1, O.k); } };
    for (const y of ['A', 'B', 'A', 'B', 'C']) O.ui.bildir(y); izle(12, (y, t) => gor.push([y || 'boş', t.toFixed(1)])); bak('üç bildirim sırayla, tekrar yok', gor.map((g) => g[0]).join() === 'A,B,C,boş', gor.map((g) => g.join(' ')).join(' → '));
    let n = 0; for (let i = 0; i < 9; i++) O.ui.bildir('Y' + i); izle(30, (y) => { if (y) n++; }); bak('dokuz bildirim yığılmaz', n <= 4, `${n} gösterildi`);
    const y0 = yazma; for (let i = 0; i < 600; i++) O.ui.guncelle(1 / 60, O.k); bak('boşta 600 karede DOM yazması 0', yazma === y0, String(yazma - y0)); }
}

// ================= 2) TELEFONDA TUŞ ADI =================
if (kos('yazi')) {
  console.log('\nYAZI: telefonda tuş adı (oyunun kendi cümleleri)');
  sayfa(); const { dokunmaYazi } = await import('../ornek/oyun-ui.js?s=yazi');
  const kalan = /(?<![\p{L}\d'’])(?:Space|Shift|Esc|1\/2\/3|[FKVTHCMRSBE])(?= ile|\)|$)/u; let n = 0, degisen = 0; const kotu = [];
  for (const d of ['ekonomi.js', 'is-noktasi.js', 'tarla.js', 'erzak.js', 'kurtarma.js', 'gorevler.js']) {
    const satirlar = readFileSync(new URL('ornek/' + d, KOK), 'utf8').split('\n').filter((s) => !/^\s*\/\//.test(s) && /bildir|return `|nereden|MAGAZA|mesaj/.test(s));
    for (const s of satirlar) for (const m of s.matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\$]|\\.|\$(?!\{)|\$\{(?:[^{}`]|`[^`]*`|\{[^}]*\})*\})*)`/g)) {
      const y = (m[1] ?? m[2] ?? m[3]).replace(/\\'/g, "'").replace(/\$\{(?:[^{}`]|`[^`]*`|\{[^}]*\})*\}/g, '…'); if (!/\p{Ll}{3}/u.test(y) || !y.includes(' ')) continue;
      n++; const z = dokunmaYazi(y); if (z !== y) { degisen++; console.log(`    ${d}: ${y}\n      → ${z}`); } if (kalan.test(z) || / {2}|\(\)|\s[,.]/.test(z)) kotu.push(`${d}: ${z}`);
    }
  }
  bak(`${n} cümle, ${degisen} değişti, tuş adı kalmadı`, degisen >= 10 && !kotu.length, kotu.join(' | '));
  const D = [['F ile yükle', 'Düğmeyle yükle'], ['Pulluk ile sür, Mibzer ile ek', null], ['5.137 m (zirve)', null], ['Kış deposunda dur, F', 'Kış deposunda dur, düğmeye bas'], ['Bin (F).', 'Bin.'], ['F’ye bas', 'Düğmeye bas'], ['Kart gezdir (1/2 · F)', 'Kart gezdir (1/2)'], ['F · Bin', 'Bin'], ['Apo ile konuş', null], ['', null]];
  bak('küçük örnekler', D.every(([a, b]) => dokunmaYazi(a) === (b ?? a)), D.filter(([a, b]) => dokunmaYazi(a) !== (b ?? a)).map(([a]) => `${a} → ${dokunmaYazi(a)}`).join(' | '));
}

// ================= 3) İPUCU SIRASI =================
if (kos('ipucu')) {
  sayfa(); const I = await import('../ornek/ipucu.js'), { ILCELER, ILCE_KAPI_DURAK } = await import('../ornek/ilce.js');
  const kur = ({ dokunma = false, hikaye = null, temel = false, taze = true } = {}) => {
    if (taze) yeniDepo(); const S = sayfa({ dokunma, W: dokunma ? 844 : 1280, H: dokunma ? 390 : 720 });
    const O = { S, k: { x: 0, y: 0, z: 0, yon: 0, hiz: 0 }, tuslar: new Set(), basildi: new Set(), harita: false, tel: false, pano: false, hikaye, tahta: null, nav: null, t: 0, gunluk: [], acik: null, don: 0, takili: false };
    O.araba = { yakit: 80, x: 0, z: 0 };
    O.ctx = { kip: { aktifAd: 'arac' }, girdi: { basildi: O.basildi, tusuAldi: (t) => O.tuslar.has(t), fare: { surukle: false, dx: 0 } }, harita: { acikMi: () => O.harita }, nav: { durum: () => (O.nav ? { kalan: O.nav } : null) }, isNoktalari: { panoAcikMi: () => O.pano, noktalar: () => (O.tahta ? [O.tahta] : []) },
      hikaye: { durum: () => O.hikaye }, gorevler: { aktif: null }, d: { surus: O.araba }, o: { zaman: { gece: 0 } }, isiklar: { farKip: 'oto' }, yolaDon: { onerilir: () => O.takili, don: () => { O.don++; O.takili = false; } } };
    O.ip = I.ipucuKur(O.ctx, { telAcik: () => O.tel, hikayedeTemel: temel });
    O.adim = (sn, hiz = O.k.hiz) => { O.k.hiz = hiz; for (let i = 0; i < Math.round(sn * 30); i++) { O.k.z += hiz / 30; if (O.ctx.kip.aktifAd === 'arac') { O.araba.x = O.k.x; O.araba.z = O.k.z; } O.ip.guncelle(1 / 30, O.k); O.tuslar.clear(); O.t += 1 / 30; const d = O.ip.durum(), g = d.gorunuyor ? d.acik : null; if (g !== O.acik) { O.gunluk.push({ g, y: d.yazi, t: O.t }); O.acik = g; } } };
    O.bekle = (id, enCok = 60) => { const t = O.t; while (O.acik !== id && O.t - t < enCok) O.adim(0.1); return O.acik === id; };
    O.sira = () => O.gunluk.filter((q) => q.g).map((q) => q.g).join();
    return O;
  };
  const ilkOyun = (sec) => { // yeni oyuncu: her ipucunu okur, dediğini yapar
    const O = kur(sec), sonra = {}, kapandi = (id) => { sonra[id] = O.acik === null; };
    O.bekle('sur'); O.adim(2); O.adim(3, 8); kapandi('sur');
    O.bekle('kamera'); O.adim(1.5); O.tuslar.add('KeyC'); O.adim(0.5); kapandi('kamera');
    O.nav = 900; O.bekle('yol'); O.adim(3); O.nav = 800; O.adim(0.5); kapandi('yol');
    O.bekle('harita'); O.adim(1); O.harita = true; O.adim(3); kapandi('harita'); O.harita = false;
    O.k.hiz = 0; O.tahta = { x: O.k.x + 20, z: O.k.z, tur: 'kasaba' }; O.bekle('is'); O.adim(1); O.pano = true; O.adim(2); kapandi('is'); O.pano = false; O.tahta = null;
    O.bekle('telefon'); O.adim(1); O.tel = true; O.adim(1); kapandi('telefon'); O.tel = false; O.adim(30);
    return { O, sonra };
  };
  const BEKLENEN = 'sur,kamera,yol,harita,is,telefon';
  for (const dokunma of [false, true]) {
    console.log(`\nİPUCU: ${dokunma ? 'telefon' : 'klavye'}, ilk oyun`); const { O, sonra } = ilkOyun({ dokunma }); for (const q of O.gunluk) if (q.g) console.log(`    ${q.t.toFixed(1).padStart(5)} sn  ${q.g.padEnd(8)} ${q.y}`);
    bak('sıra: sür, kamera, yol, harita, iş, telefon', O.sira() === BEKLENEN, O.sira()); bak('yapılınca hemen kaybolur', Object.values(sonra).every(Boolean), Object.entries(sonra).filter((q) => !q[1]).join());
    let en = 1e9; O.gunluk.forEach((q, i) => { if (i && q.g) en = Math.min(en, q.t - O.gunluk[i - 1].t); }); bak('iki ipucu arası ≥ 5 sn', en >= 4.9, en.toFixed(1));
    if (dokunma) bak('telefon yazısında tuş adı yok', !O.gunluk.some((q) => /(?<!\p{L})([WASDCHFTJR]|Shift|Esc) (ile|ve|A)(?!\p{L})/u.test(q.y)));
    const O2 = kur({ taze: false, dokunma }); O2.nav = 900; O2.tahta = { x: 20, z: 0, tur: 'kasaba' }; O2.adim(60, 0); O2.adim(60, 1); bak('ikinci oyunda hiçbiri çıkmaz', !O2.gunluk.length, O2.sira()); O2.ip.sifirla(); O2.k.hiz = 0; bak('"yeniden göster" sonrası yine çıkar', O2.bekle('sur'));
  }
  { const O = kur(); O.adim(1, 0); O.adim(3, 12); O.tuslar.add('KeyC'); O.adim(5); O.harita = true; O.adim(1); O.harita = false; O.tel = true; O.adim(1); O.tel = false; O.adim(40, 12); bak('bilen oyuncuya hiçbiri çıkmaz', !O.gunluk.length, O.sira()); }
  console.log('\nİPUCU: susma');
  { const O = kur({ hikaye: { ad: 'x' } }); O.adim(40, 0); bak('hikâye görevi sürerken susar', !O.gunluk.length); O.adim(10, 10); O.hikaye = null; O.adim(3, 0); O.adim(20, 6); bak('hikâyede öğrendiği (sürmek) sonra gösterilmez', O.sira() === 'kamera' || O.sira().startsWith('kamera,'), O.sira()); }
  { const O = kur({ hikaye: { ad: 'x' }, temel: true }); O.adim(20, 0); O.adim(20, 8); bak('hikayedeTemel: hikâyede yalnız "sür" çıkar', O.sira() === 'sur', O.sira()); }
  for (const s of ['menu-acik', 'konusma-acik', 'foto-mod', 'ekran-ortulu']) { const O = kur({ temel: true }); O.S.html.sinif.add(s); O.adim(20, 0); bak(`${s}: susar`, !O.gunluk.length); }
  { const O = kur({ dokunma: true }), b = new Oge('div'); b.id = 'gosterge'; b.getBoundingClientRect = () => ({ left: 0, top: 0, right: 844, bottom: 390, width: 844, height: 390 }); O.S.body.appendChild(b); O.adim(20, 0); const y = !O.gunluk.length; b.style.display = 'none'; O.adim(2); bak('ekranda yer yoksa bekler, açılınca çıkar', y && O.acik === 'sur', O.sira()); }
  { const O = kur(); O.bekle('sur'); O.S.html.sinif.add('konusma-acik'); O.adim(1); const sustu = O.acik === null; O.S.html.sinif.delete('konusma-acik'); O.adim(4); bak('konuşma araya girince gizlenir, sonra geri gelir', sustu && O.acik === 'sur'); }
  console.log('\nİPUCU: duruma göre');
  const bilen = (dokunma = false) => { const O = kur({ dokunma }); localStorage.setItem('agrida_ipucu_v1', JSON.stringify({ bitti: I.SIRA.map((s) => s.id) })); O.ip = I.ipucuKur(O.ctx, { telAcik: () => O.tel }); O.adim(4, 5); return O; };
  { const O = bilen(); O.takili = true; const c = O.bekle('takildi', 5), d = el('#ipucu .ipDugme'), y = d.textContent; d.click(); O.adim(1); ilerlet(300); bak('takılınca "Yola dön" düğmesi çalışır, sonra yazı silinir', c && y === 'Yola dön' && O.don === 1 && O.acik === null && !/yola dön/i.test(el('#ipucu').textContent)); }
  { const O = bilen(true), b = new Oge('button'); b.id = 'dokYola'; O.S.body.appendChild(b); O.takili = true; O.bekle('takildi', 5); bak('telefonda #dokYola varken ikinci düğme yok', O.acik === 'takildi' && el('#ipucu .ipDugme').style.display === 'none', O.gunluk.at(-1)?.y); }
  { const O = bilen(); O.araba.yakit = 15; const c = O.bekle('yakit', 5); O.harita = true; O.adim(1); bak('yakıt azalınca çıkar, haritayı açınca biter', c && O.acik === null); const O2 = bilen(); O2.ctx.surusEkran = {}; O2.araba.yakit = 15; O2.adim(10); bak('sürüş ekranı varsa yakıt ipucu çıkmaz', !O2.gunluk.length); }
  { const O = bilen(); O.ctx.o.zaman.gece = 1; const c = O.bekle('gece', 10); O.ctx.isiklar.farKip = 'kisa'; O.adim(1); bak('gece farı, far değişince biter', c && O.acik === null); }
  { const O = bilen(); O.ctx.kip.aktifAd = 'yaya'; O.k.hiz = 0; const c = O.bekle('yuru', 10); O.adim(5, 1.5); bak('ilk yürüyüş, 5 m yürüyünce biter', c && O.acik === null);
    O.adim(8, 1.5); O.adim(60, 5); const u = O.k.z - O.araba.z; bak('arabadan 200 m uzaklaşınca bir kez', O.sira() === 'yuru,araba', `${u.toFixed(0)} m, ${O.sira()}`); O.k.z = O.araba.z; O.adim(1, 0); O.adim(60, 5); bak('ikinci kez çıkmaz', O.sira() === 'yuru,araba'); }
  { const O = bilen(true); O.ctx.kip.aktifAd = 'yaya'; O.k.z += 500; O.bekle('araba', 60); const d = el('#ipucu .ipDugme'); const g = d.style.display !== 'none'; d.click(); bak('telefonda "Arabana dön" düğmesi R\'ye basar', g && O.basildi.has('KeyR')); const O2 = bilen(); O2.ctx.arazi = { surus: { x: O2.k.x, z: O2.k.z + 500 } }; O2.ctx.kip.aktifAd = 'yaya'; O2.k.z += 500; O2.adim(40, 0); bak('4x4 yanındayken "araban uzakta" demez', !O2.sira().includes('araba'), O2.sira()); }
  { const O = bilen(); O.tahta = { x: O.k.x, z: O.k.z + 40, tur: 'koy' }; O.k.hiz = 0; bak('köy tahtası', O.bekle('koy', 20)); }
  { const O = bilen(), q = ILCE_KAPI_DURAK[0]; O.k.x = q.x; O.k.z = q.z - 1900; const c = O.bekle('kapi', 15); bak('ilçe kapısı', c, O.gunluk.at(-1)?.y); }
  { const l = []; for (const q of [...I.SIRA, ...I.DURUMA]) for (const d of [false, true]) for (const ar of [true, false]) for (const far of ['oto', 'kapali']) for (const v of q.id === 'kapi' ? Object.values(ILCELER) : [{ ad: '' }]) l.push(I.ipucuYazi(q, { arabada: ar, far, kapi: v.ad }, d));
    l.sort((a, b) => b.length - a.length); bak(`hepsi ≤ ${I.ENCOK_HARF} harf, tek cümle`, l.every((y) => y.length <= I.ENCOK_HARF && !/[.!]\s/.test(y)), `en uzun ${l[0].length}: "${l[0]}"`); }
  { const O = kur(); O.bekle('sur'); const y0 = yazma; O.adim(5, 0); const y1 = yazma - y0, t = saatli.now(); for (let i = 0; i < 20000; i++) O.ip.guncelle(1 / 60, O.k); const ms = (saatli.now() - t) / 20000; bak('ipucu dururken 150 karede DOM yazması 0', y1 === 0, String(y1)); bak('kare başına ≤ 0,05 ms (node, sahte DOM)', ms <= 0.05, ms.toFixed(4) + ' ms'); }
}

// ================= 4) YERLEŞİM =================
if (kos('yer')) {
  let Y = null; try { Y = await import('./ekran-yerlesim.mjs?yalniz'); } catch (h) { bak('ekran-yerlesim.mjs okunamadı, yerleşim denetlenmedi', false, h.message); }
  const EKR = [[667, 375, 0, 0, 0], [844, 390, 47, 47, 21], [915, 412, 0, 0, 0], [932, 430, 59, 59, 21]];
  if (Y) {
    console.log('\nYERLEŞİM: menü bölümlerinin boyu (gerçek CSS; içerik oyunun yazdığı HTML)');
    const SATIRICI = new Set(['b', 'i', 'em', 'kbd', 'span', 'small', 'u']);
    const cevir = (e) => { // sahte DOM → yerleşim ağacı; yalnız yazı taşıyan karışık satırlar tek yazı sayılır
      const c = e.dugumler.filter((d) => d instanceof Oge || d.trim()), yalin = c.every((d) => !(d instanceof Oge) || (SATIRICI.has(d.tur) && !d.sinif.size && !d.id && !d.children.length));
      const o = { oznit: { ...e.oz }, satirIci: { ...e.style }, tur: e.tur === 'button' || e.tur === 'select' ? 'dok' : 'yok' }, bas = `${e.tur}${e.id ? '#' + e.id : ''}${[...e.sinif].map((s) => '.' + s).join('')}`;
      if (e.tur === 'select') return Y.E(bas, { ...o, yazi: e.children[0]?.textContent ?? '' });
      if (['svg', 'img'].includes(e.tur)) return Y.E(bas, o);
      if (c.length === 1 && !(c[0] instanceof Oge)) return Y.E(bas, { ...o, yazi: c[0] });
      if (c.length && yalin && e.tur !== 'button' && c.some((d) => !(d instanceof Oge))) return Y.E(bas, { ...o, yazi: e.textContent });
      return Y.E(bas, o, ...c.map((d) => (d instanceof Oge ? cevir(d) : Y.E('span', { yazi: d }))));
    };
    const { ekonomiKur } = await import('../ornek/ekonomi.js');
    for (const [W, H, sol, sag, alt] of EKR) {
      yeniDepo(); const S = sayfa({ dokunma: true, W, H }); S.ekonomi = (isler) => ekonomiKur({ isler }); const OY = await oyun('yeni', S); const kural = Y.css(W, H), satir = [], yer = H - 20 - alt;
      const olc = (ad, kap) => {
        const menu = kap === '#menuSol', genis = menu ? Math.min(360, W * 0.44) : Math.min(780, W - 22 - 14 - sol - sag), ic = genis - 24, a = (ic - 10) * 1.25 / 2.25, p = cevir(el(kap));
        const kok = Y.E('html.dok-acik.dok-arac.menu-acik', {}), kk = Y.E('#acilisMenu' + (el('#acilisMenu').sinif.has('panelli') ? '.panelli' : ''), { satirIci: { display: 'block', position: 'fixed', left: '0', top: '0', width: W + 'px', height: H + 'px', padding: '0' } });
        p.satirIci = { ...p.satirIci, display: 'block', position: 'absolute', left: '0', top: '0', maxHeight: 'none', height: 'auto', width: genis + 'px', ...(menu ? { padding: '0' } : {}) };
        const gez = (e, f) => { f(e); e.cocuk.forEach((c) => gez(c, f)); };
        gez(p, (e) => { // yerleşim hesabının bilmediği üç şey: kesirli sütun, sütunca akan ızgara, resmin kendi boyu
          if (e.sinif.includes('ilceSecim') || e.sinif.includes('ilceAlt')) e.satirIci.gridTemplateColumns = `${a}px ${ic - 10 - a}px`;
          if (e.sinif.includes('basSecim')) e.satirIci.gridTemplateColumns = Array(e.cocuk.length).fill(`${(ic - 8 * (e.cocuk.length - 1)) / e.cocuk.length}px`).join(' ');
          if (e.id === 'ilceHarita') { const [, , vw, vh] = e.oznit.viewBox.split(' ').map(Number); e.ic = [a, a * vh / vw]; }
          if (e.sinif.includes('menuLogo')) e.ic = [genis, genis * 213 / 960];
          if (e.sinif.includes('ekranSecim')) { const w = (ic - 20) / 3; e.satirIci.gridTemplateColumns = `${w}px ${w}px ${w}px`; for (const k of e.cocuk) Object.assign(k.cocuk[0].satirIci, { width: `${w - 4}px`, height: `${(w - 4) * 222 / 492}px` }); } // sürüş ekranı kartları (resim: varlik/ekran)
          if (e.sinif.includes('menuKilit')) e.ic = [13, 13];
          if (['menuBasla', 'menuDevam'].includes(e.id)) e.satirIci.gridColumn = 'span 2'; // 1 / -1
        });
        const bagla = (e) => { for (const c of e.cocuk) { c.ust = e; bagla(c); } }; kk.cocuk = [p]; kok.cocuk = [kk]; bagla(kok);
        const L = Y.Yerlesim(kural, W, H, { top: 0, left: sol, right: sag, bottom: alt }); L.yerlestir(kok, null); const h = L.kutu.get(p).h, kucuk = [], tasan = [];
        gez(p, (e) => { const b = L.kutu.get(e); if (e.tur !== 'dok' || !b || !L.gorunur(e)) return; const y = e.id || (e.yazi ?? e.cocuk[0]?.yazi); if (Math.min(b.w, b.h) < 43.9) kucuk.push(`${y} ${b.w.toFixed(0)}×${b.h.toFixed(0)}`); if (e.etiket === 'button' && L.sigmaz(e) > 1) tasan.push(`${y} +${L.sigmaz(e).toFixed(0)}`); });
        satir.push(`${ad} ${h.toFixed(0)}`); if (h > yer + 0.5) bak(`${W}×${H} ${ad} sığmıyor`, false, `${h.toFixed(0)} > ${yer}`); if (kucuk.length) bak(`${W}×${H} ${ad}: 44 px altı`, false, kucuk.join(' · ')); if (tasan.length) bak(`${W}×${H} ${ad}: düğmesine sığmayan yazı`, false, tasan.join(' · '));
      };
      olc('menü', '#menuSol'); dokun('#menuBasla'); olc('ilçe', '#menuAltPanel'); dokun('#ilceDevam'); olc('saat', '#menuAltPanel'); tus('Escape'); tus('Escape');
      for (const [ad, id] of [['ayarlar', 'menuAyarlar'], ['kontroller', 'menuKontroller']]) { dokun('#' + id); olc(ad, '#menuAltPanel'); tus('Escape'); }
      basla(); OY.ui.avAc(); olc('av', '#menuAltPanel'); tus('Escape'); tus('Escape'); olc('duraklat', '#menuSol'); { const S2 = sayfa({ dokunma: true, W, H }); await oyun('yeni', S2); } olc('menü (kayıtlı)', '#menuSol');
      console.log(`  ${W}×${H}, yer ${yer} px: ${satir.join(' · ')}`);
    }
    console.log('\nYERLEŞİM: ipucu kutusunun alttan uzaklığı (px), düğmelerin gerçek yeriyle');
    // oyunun engel saydığı parçalar (ipucu.js ENGEL_ID + #dokSag ve #ustOrta'nın çocukları + data-ipucu-engel); çakışma ekrandaki bütün parçalarla denetlenir
    const I = await import('../ornek/ipucu.js'), kaynak = readFileSync(new URL('ornek/ipucu.js', KOK), 'utf8'), ID = new Set([...kaynak.match(/ENGEL_ID = \[([^\]]*)\]/)[1].matchAll(/'(\w+)'/g)].map((m) => m[1]));
    const EKLI = new Set(['seKart', 'seYakit', 'tarlaHud']); // data-ipucu-engel (surus-ekran.js)
    const enGenis = +readFileSync(new URL('ornek/ekran-menu.css', KOK), 'utf8').match(/html\.dok-acik #ipucu \{ max-width: min\((\d+)px/)[1];
    for (const [W, H, sol, sag, alt] of EKR) {
      const l = [];
      for (const kip of Y.KIPLER) {
        if (kip[2].menu || kip[1] === 'av') continue; // av kipinde ipucu çıkmaz
        const { l: E, K } = Y.denetle([`${W}x${H}`, sol, sag, alt], kip), hepsi = E.map((e) => { const b = K(e); let u = e, eng = false; for (; u; u = u.ust) if (ID.has(u.id) || EKLI.has(u.id) || ['dokSag', 'ustOrta'].includes(u.ust?.id)) eng = true; return { ad: e.id || e.sinif.join('.') || e.yazi, eng, l: b.x, t: b.y, r: b.x + b.w, b: b.y + b.h }; });
        for (const h of [42, 60]) {
          const w = Math.min(enGenis, W - 32), y = I.ipucuYeri({ W, H, w, h, alt: 14 }, hepsi.filter((q) => q.eng)); if (!y) { l.push(`${kip[0]} yer yok (${h} px kutu bekler)`); continue; }
          const k = { l: (W - w) / 2 + y.kay, r: (W + w) / 2 + y.kay, t: H - y.alt - h, b: H - y.alt }, c = hepsi.filter((q) => q.l < k.r && q.r > k.l && q.t < k.b && q.b > k.t).map((q) => q.ad + (q.eng ? '' : ' [engel sayılmıyor]'));
          if (h === 42) l.push(`${kip[0]} ${y.alt}${y.kay ? (y.kay > 0 ? '→' : '←') + Math.abs(y.kay) : ''}`); if (c.length) bak(`${W}×${H} ${kip[0]}: ipucu biniyor (kutu ${h} px)`, false, c.join(', '));
        }
      }
      console.log(`  ${W}×${H}: ${l.join(' · ')}`);
    }
  }
}
console.log(kusur ? `\n${kusur} KUSUR` : '\nhepsi tamam'); process.exitCode = kusur ? 1 : 0;
