// Kamp, tabela ve eşya: park (yön tabelası, pano), seyir yeri, zirve, göl kampı. Yerleri kod seçtiği için kareler de aynı seçiciden (kampYerleri) hesaplanır: yol ya da krater verisi değişince kare kaymaz.
import fs from 'node:fs';
import * as modul from 'node:module';
const O = new URL('../../ornek/', import.meta.url), coz = (a) => (a === 'three' ? new URL('lib/three.module.js', O).href : a.startsWith('three/addons/') ? new URL('lib/jsm/' + a.slice(13), O).href : a);
if (modul.registerHooks) modul.registerHooks({ resolve: (a, b, devam) => devam(coz(a), b) }); else modul.register('data:text/javascript,' + encodeURIComponent(`const O=${JSON.stringify(O.href)};export const resolve=(a,b,d)=>d(a==='three'?O+'lib/three.module.js':a.startsWith('three/addons/')?O+'lib/jsm/'+a.slice(13):a,b)`));
const al = (y) => import(new URL(y, O).href), eski = globalThis.fetch; globalThis.fetch = async (u) => { const f = new URL('veri/' + String(u).replace(/^.*veri\//, ''), O); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 }); };
const { Izgara, Zemin } = await al('sahne.js'), { TENDUREK_KUTU: b } = await al('tendurek-yer.js'), { ortakKur, tendurekVeri } = await al('tendurek.js'), h = new Float32Array(new Uint8Array(fs.readFileSync(new URL('veri/tendurek.bin', O))).buffer), bos = () => new Izgara({ x0: 1e6, z0: 1e6, dx: 1, dz: 1, nx: 2, nz: 2 }, new Float32Array(4));
const zemin = new Zemin(bos(), bos(), [Object.assign(new Izgara(b, h), { ad: 'tendurek' })]), T = ortakKur({ ctx: {}, zemin, mobil: process.argv.includes('--mobil'), maxAniso: 4, h }, await tendurekVeri()); try { await (await al('tendurek-krater.js')).kur(T); } catch (e) { console.log('krater kurulamadı, kareler kaba zemine göre:', e.message); }
export const S = await (await al('tendurek-kamp.js')).kampYerleri(T); globalThis.fetch = eski;
// p yerine, ona (ax, az) yönünden m metre uzaktan bakan kare
export const kare = (ad, p, m, a, { goz = 1.7, by = 1.2, fov = 58, ek = '' } = {}) => [ad, p.x + Math.sin(a) * m, goz, p.z + Math.cos(a) * m, p.x, by, p.z, fov, ek];
const orta = (p, q) => ({ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 }), z = S.zirve, zo = orta(z.yigin, orta(z.levha, z.bayrak));
export const PARCA = ['krater', 'arazi', 'kaya', 'gol', 'kamp'];
export const KARELER = [
  kare('park yeri', orta(S.pano, S.tabela), 7.5, S.pano.ry - 0.35, { by: 1.25, fov: 62 }),
  kare('seyir yeri', S.seyir.otur, 5.2, S.seyir.otur.ry + Math.PI - 0.5, { by: 0.3, fov: 62 }),
  kare('zirve', zo, 7.5, z.levha.ry, { by: 1.5, fov: 62 }),
  kare('göl kampı', S.kamp, 11, S.kamp.ry + Math.PI + 0.55, { goz: 2.4, by: 0.4, fov: 60 }),
];
