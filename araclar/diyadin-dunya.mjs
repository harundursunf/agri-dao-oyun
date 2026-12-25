// Diyadin'in oyundaki dünyası tarayıcısız (çizimsiz): arazi, kasaba, sokak donatısı, köyler ve ilçenin bütün yapıları, oyunun kendi kurucularıyla. ~8 sn, ~800 MB.
//   const D = await dunyaKurNode({ mobil, yapilar: true, koyler: true }) → { V, THREE, d, zemin, dizin, sahne, ctx, yolAgi, gruplar: Map(ad → grup), hatalar }
// Kullananlar: diyadin-yapi-denetle.mjs, diyadin-ev-denetle.mjs, diyadin-is-denetle.mjs. Ağır çizim hesapları (arazi ağı) yalnız bellekte atlanır.
import './ilce-uc.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { registerHooks } from 'node:module';
const KOK = path.join(import.meta.dirname, '../ornek');
const YAMA = {
  'sahne.js': [['function araziHesap(p) {', 'function araziHesap(p) { return null; }\nfunction __araziHesap(p) {'], ['function araziGeometri(iz, s) {', 'function araziGeometri(iz, s) { return globalThis.__bosArazi(iz, THREE); }\nfunction __araziGeometri(iz, s) {']],
  'bina.js': [["const duz = T.cati === 'duz' || cami || tarihi;", "const duz = T.cati === 'duz' || cami || tarihi; if (globalThis.__evKayit) Object.assign(globalThis.__evKayit, { p, E, kot, taban, yMin, yMax, yuz: new Map() });"], ['if (gomulu) duvar(e, taban,', 'globalThis.__evKayit?.yuz.set(e.k, { pen: !gomulu && penVar && nB > 0 && !dukK && K > 0, alt: kot + pA, boy: pH, on: onYuz, kapi: kapiBu }); if (gomulu) duvar(e, taban,']],
  'koyler.js': [['return apiRef = {', 'return apiRef = { __koyKur: koyKur,'], ['return t.ince ? t.yukseklik(x, z) : t.sade.yukseklik(x, z); return zemin.y(x, z); };', 'return t.yukseklik(x, z); return zemin.y(x, z); };']], // görünen arazi: oyuncunun yanındaki gibi hep ayrıntılı karo
};
let kancali = false;
function kanca() {
  if (kancali) return; kancali = true;
  registerHooks({ load(url, b, sonraki) {
    const r = sonraki(url, b), ad = url.split('/').pop().split('?')[0]; if (!YAMA[ad] || !url.includes('/ornek/')) return r;
    let s = r.source.toString(); for (const [a, y] of YAMA[ad]) { if (!s.includes(a)) throw new Error(`${ad}: yama yeri bulunamadı: ${a}`); s = s.replace(a, () => y); } return { ...r, source: s };
  } });
  globalThis.__bosArazi = (iz, T) => { const n = iz.nx * iz.nz, g = new T.BufferGeometry(); for (const a of ['position', 'color', 'normal']) g.setAttribute(a, new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(0), 1)); g.boundingSphere = new T.Sphere(); return g; };
  const cizim = new Proxy({}, { get: (_, k) => (k === 'canvas' ? tuval() : k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? (a, b, w, h) => ({ width: w ?? a, height: h ?? b, data: new Uint8ClampedArray(4 * (w ?? a) * (h ?? b)) }) : /Gradient/.test(String(k)) ? () => ({ addColorStop() {} }) : k === 'createPattern' ? () => ({}) : () => {}), set: () => true });
  function tuval() { return { width: 1, height: 1, style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, getContext: () => cizim, toDataURL: () => '', addEventListener() {}, removeEventListener() {}, appendChild() {}, append() {}, remove() {}, setAttribute() {}, querySelector: () => tuval(), querySelectorAll: () => [] }; }
  const resim = () => { const h = {}, o = { style: {}, addEventListener(a, f) { h[a] = f; }, removeEventListener() {} }; Object.defineProperty(o, 'src', { set: () => setTimeout(() => h.error?.({ type: 'error' }), 0) }); return o; };
  globalThis.document = { createElement: tuval, createElementNS: resim, documentElement: tuval(), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, head: tuval(), body: tuval() };
  globalThis.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 0); globalThis.Path2D ??= class { moveTo() {} lineTo() {} closePath() {} arc() {} rect() {} };
}
// bina.js'in o evi kurarken bulduğu kotlar: { p, E, kot, taban, yMin, yMax, yuz: Map(kenar → { pen, alt, boy, on, kapi }) }
export function evKaydi(kur) { const k = (globalThis.__evKayit = {}); try { kur(); } finally { globalThis.__evKayit = null; } return k.p ? k : null; }
export async function dunyaKurNode({ ilce = 'diyadin', mobil = false, yapilar = true, koyler = true, binaErtele = 1 } = {}) {
  kanca();
  { let t = 20261225; Math.random = () => { t = (t + 0x6d2b79f5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; } // her koşu aynı
  const { hikayeVeriKur } = await import('./hikaye-veri.mjs'), V = await hikayeVeriKur(ilce), eski = [console.log, console.info, console.warn, console.error], hatalar = [];
  console.log = console.info = () => {}; console.warn = console.error = (...a) => hatalar.push(a.map((q) => q?.message ?? String(q)).join(' ').slice(0, 200));
  try {
    const THREE = await import('../ornek/lib/three.module.js'), S = await import('../ornek/sahne.js'), { yolAgiKur } = await import('../ornek/yol-agi.js');
    const ham = (a) => { const b = fs.readFileSync(path.join(KOK, V.I.VERI, a)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, J = (a) => { try { return JSON.parse(fs.readFileSync(path.join(KOK, V.I.VERI, a), 'utf8')); } catch { return null; } };
    Object.assign(S.AYAR, { mobil, binaErtele, bitkiOran: 0.01 });
    const d = S.dunyaKur(V.meta, new Float32Array(ham('yakin.bin')), new Float32Array(ham('uzak.bin')), V.sehir, { bolgeler: J('bolgeler.json'), duzen: {}, yerler: V.yerler, ekler: {} });
    const { zemin, dizin } = d, sahne = new THREE.Scene(), gruplar = new Map(), ctx = { zemin, d: { ...d, surus: null }, sahne, girdi: { basili: {} }, kip: { aktifAd: 'arac', aktif: null, konum: () => ({ x: 0, y: 0, z: 0 }) } };
    if (koyler) { const { koylerKur } = await import('../ornek/koyler.js'); ctx.koyler = await koylerKur({ d, sahne, renderer: { compileAsync: async () => {}, compile() {}, capabilities: { getMaxAnisotropy: () => 1 } }, kamera: new THREE.PerspectiveCamera(), mobil: true, ctx: null }); }
    const st = globalThis.setTimeout; globalThis.setTimeout = () => 0; const yolAgi = (ctx.yolAgi = yolAgiKur(ctx, { sehir: V.sehir })); globalThis.setTimeout = st; await yolAgi.ilceYukle(); // bekleme döngüsü kurulmasın (süreç kapanmaz)
    const temiz = { y: zemin.y, yuzeyY: zemin.yuzeyY, gorunurY: zemin.gorunurY, engelMi: zemin.engelMi }; // yapılar kurulmadan önceki yer (yapıların kendi basamağı ve duvarı sayılmaz)
    if (yapilar) { // her yapı kendi yerinde kurulur; çağrı başına en çok bir yapı
      const bas = sahne.children.length, YER = [[-429, 262], [120, 12], [-763, -1468], [-758, -1245], [-371, -592], [-2073, 4769], [-1569, 5577], [-10606, 5819], [-10913, 8069], [-12171, 2542], [-104, -1947], [0, 0]];
      for (const [x, z] of YER) for (let i = 0; i < 40; i++) { const n = sahne.children.length; try { V.I.ilceYapiKur(x, z, zemin, sahne, mobil, dizin); } catch (h) { hatalar.push('yapı kurulamadı: ' + h.stack?.split('\n').slice(0, 3).join(' | ')); if (hatalar.length > 30) break; continue; } if (sahne.children.length === n) break; }
      await new Promise((r) => setTimeout(r, 50)); // dokusunu bekleyen yapı
      for (const g of sahne.children.slice(bas)) gruplar.set(g.name || `adsiz${gruplar.size}`, g);
      sahne.updateMatrixWorld(true);
    }
    return { V, I: V.I, THREE, S, d, zemin, dizin, sahne, ctx, yolAgi, gruplar, hatalar, temiz };
  } finally { [console.log, console.info, console.warn, console.error] = eski; }
}
