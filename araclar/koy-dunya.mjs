// Köy dünyasını tarayıcısız kurar: ornek/koyler.js'in kendisi koşar (kopyası değil), yalnız iç işlevleri dışarı açılır. Başka denemeler bunu içe aktarır.
//   const { ic, api, THREE } = await koyDunya('hamur', { surum: 'HEAD' })     surum: git sürümü (önce/sonra kıyası) ya da koyler.js yolu; verilmezse çalışma ağacı. Süreç başına tek ilçe.
//   evsiz: evler kurulmaz (yalnız yol ve zemin denemesi, çok daha hızlı)
//   ic: { yollar, yolBul, gorunenY, zemin, koyler, karolar, koyKurAdim, koyElektrigi, koyYaricap, hucreler, hucreKur, ozelde, kasabada, veri, D }
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { registerHooks } from 'node:module'; import { execFileSync } from 'node:child_process'; import { pathToFileURL, fileURLToPath } from 'node:url';
export const KOK = path.join(import.meta.dirname, '..'), ILCELER = ['dogubayazit', 'merkez', 'taslicay', 'diyadin', 'eleskirt', 'hamur', 'tutak', 'patnos'];
import './ilce-uc.mjs'; // 'three' adı ornek/lib'e
const OR = pathToFileURL(path.join(KOK, 'ornek') + path.sep).href;
const VARLIK = 'data:text/javascript,' + encodeURIComponent(`import { Texture } from '${OR}lib/three.module.js'; const t = new Texture(); export const varlikAyarla = () => {}, doku = async () => t, ses = async () => null, sesler4 = async () => [];`); // doku ve ses yerine boş nesne
const vekil = () => new Proxy(function () {}, { get: (h, k) => k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 10 : k === 'data' ? new Uint8ClampedArray(4) : vekil(), apply: () => vekil(), set: () => true, construct: () => vekil() });
// ornek/<dosya> (verilen sürümüyle) geçici kopyadan içe aktarılır; öbür içe aktarmalar çalışma ağacından
export async function surumdenAl(dosya, surum) {
  if (!surum) return import(OR + dosya); const g = fs.mkdtempSync(path.join(os.tmpdir(), 'koy-dunya-')), f = path.join(g, dosya.replace('.js', '.mjs'));
  fs.writeFileSync(f, (fs.existsSync(surum) ? fs.readFileSync(surum, 'utf8') : execFileSync('git', ['show', `${surum}:ornek/${dosya}`], { cwd: KOK, encoding: 'utf8', maxBuffer: 1e8 })).replace(/(from |import\()'\.\//g, `$1'${OR}`).replaceAll('import.meta.url', `'${OR}${dosya}'`));
  try { return await import(pathToFileURL(f).href); } finally { fs.rmSync(g, { recursive: true, force: true }); }
}
export async function koyDunya(ilce, { surum = null, mobil = false, evsiz = false } = {}) {
  if (!ILCELER.includes(ilce)) throw new Error('ilçe: ' + ILCELER.join(', '));
  registerHooks({ resolve: (ad, b, s) => (/(^|\/)varlik\.js$/.test(ad) ? { url: VARLIK, shortCircuit: true } : s(ad, b)) });
  globalThis.location = new URL(`http://x/?ilce=${ilce}`); globalThis.window ??= globalThis; globalThis.addEventListener ??= () => {};
  globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => vekil(), addEventListener() {} }), createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {} }), addEventListener() {} };
  const eskiFetch = globalThis.fetch; globalThis.fetch = async (u, s) => { const f = String(u); if (!f.startsWith('file:')) return eskiFetch(u, s); const p = fileURLToPath(f.split('?')[0]); return fs.existsSync(p) ? new Response(s?.method === 'HEAD' ? '' : fs.readFileSync(p)) : new Response('', { status: 404 }); };
  const THREE = await import(OR + 'lib/three.module.js'), { Izgara, Zemin, yolDizini, binaDizini, AYAR } = await import(OR + 'sahne.js'), { VERI } = await import(OR + 'ilce.js'); AYAR.mobil = mobil;
  const V = path.join(KOK, 'ornek', VERI), J = (f) => JSON.parse(fs.readFileSync(path.join(V, f), 'utf8')), iz = (b, f) => { const h = fs.readFileSync(path.join(V, f)); return new Izgara(b, new Float32Array(h.buffer.slice(h.byteOffset, h.byteOffset + h.length))); };
  const M = J('meta.json'), zemin = new Zemin(iz(M.yakin, 'yakin.bin'), iz(M.uzak, 'uzak.bin'), Object.entries(M.ekler ?? {}).filter(([k]) => fs.existsSync(path.join(V, k + '.bin'))).map(([k, b]) => iz(b, k + '.bin')));
  const S = J('sehir.json'), { mahalleleriYukle, mahalleVeriHazirla } = await import(OR + 'mahalle.js'); const sus = [console.info, console.warn]; console.info = console.warn = () => {};
  mahalleVeriHazirla(S, {}, await mahalleleriYukle(async (y) => { const f = path.join(KOK, 'ornek', y); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; }));
  const yd = yolDizini(S.yollar); zemin.yolUstunde = yd.uzerinde; zemin.yuzeyY = (x, z) => zemin.y(x, z) + (yd.uzerinde(x, z) ? 0.42 : 0);
  // koyler.js: içe aktarmalar ornek/'e çevrilir, iç işlevler dönen nesneye eklenir
  const kaynak = (surum == null ? fs.readFileSync(path.join(KOK, 'ornek/koyler.js'), 'utf8') : fs.existsSync(surum) ? fs.readFileSync(surum, 'utf8') : execFileSync('git', ['show', surum + ':ornek/koyler.js'], { cwd: KOK, encoding: 'utf8', maxBuffer: 1e8 })).replaceAll('\r\n', '\n');
  const girdili = kaynak.replace('let yapi = null;', 'k.__girdi = girdi; let yapi = null;').replace('g.add(yerEk.grup);', 'g.add(yerEk.grup); k.__yerEk = yerEk;').replace(evsiz ? 'if (yapiKur) {' : '\0', 'yapi = { grup: new THREE.Group(), engeller: [] }; if (0) {'), ek = 'return apiRef = {\n    __ic: { yollar, yolBul, gorunenY, zemin, koyler, karolar, koyKurAdim, koyElektrigi, koyYaricap, zeminYaricap, hucreler, hucreKur, ozelde, kasabada, karoYukle, veri, D },'; if (!kaynak.includes('return apiRef = {')) throw new Error('koyler.js değişmiş: dönen nesne bulunamadı');
  const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'koy-dunya-')), f = path.join(gecici, 'koyler.mjs');
  fs.writeFileSync(f, girdili.replace('return apiRef = {', ek).replace(/(from |import\()'\.\//g, `$1'${OR}`).replaceAll('import.meta.url', `'${OR}koyler.js'`));
  const malz = () => new THREE.MeshLambertMaterial({ vertexColors: true }), ag = (n) => new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)), malz()), yolM = malz(); yolM.userData.yolCizgiGolgelendirici = true;
  const sahne = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(), d = { zemin, dizin: binaDizini(S.binalar), gruplar: { arazi: [ag(3), ag(M.uzak.nx * M.uzak.nz)], yol: [{ material: yolM }], bina: [{ material: malz() }] } };
  try { const { koylerKur } = await import(pathToFileURL(f).href), api = await koylerKur({ d, sahne, renderer: { compileAsync: async () => {} }, kamera, mobil }); return { api, ic: api.__ic, THREE, S, yd, d, kaynak, binaDizini }; }
  finally { [console.info, console.warn] = sus; fs.rmSync(gecici, { recursive: true, force: true }); }
}
