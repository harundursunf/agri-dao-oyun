// Köy stüdyosu: oyunun tamamını açmadan yalnız bir köyün yapılarını, duvarlarını ve ağaçlarını gerçek yükseltiyle çizer
// (deneme-yanılma için; tam oyunda ~1 dk süren çekim burada birkaç saniye). Son denetim yine koy-dene.mjs ile oyunda yapılır.
// Kullanım: node araclar/koy-studyo.mjs <etiket> <köy adı (Esnemez; virgülle birkaç köy)> <çekim> [...] [--saat 11] [--mobil] [--ek "gercek=0"]
//   çekim: ad:x,y,z>hx,hy,hz  (y ve hy zemine göre metre) ya da oto (her köyde havadan genel + en kalabalık yolda göz hizası)
// Çıktı: ciktilar/koy-studyo/<etiket>-<ad>.png; ekrana üçgen, çizim, kurulum süresi ve gölgelendirici hataları.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), PORT = +(process.env.PORT ?? 8267), T0 = Date.now();
const arg = process.argv.slice(2), deger = (b) => (arg.includes(b) ? arg[arg.indexOf(b) + 1] : null), MOBIL = arg.includes('--mobil');
const [ETIKET, KOY, ...CEKIM] = arg.filter((a, i) => !a.startsWith('--') && !['--saat', '--ek'].includes(arg[i - 1]));
const CIK = path.join(KOK, 'ciktilar/koy-studyo'); fs.mkdirSync(CIK, { recursive: true });
const SAYFA = (KOY) => `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden}</style>
<script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script>
<script type="module">
import * as THREE from 'three';
import { gokKur } from '/stiller/ortak.js';
import { gunesKonumu } from '/zaman.js';
import { AYAR } from '/sahne.js';
import { varlikAyarla } from '/varlik.js';
const MOBIL = ${MOBIL}, t0 = performance.now(); AYAR.mobil = MOBIL; varlikAyarla({ mobil: MOBIL });
const mod = await import('/koy-yapilari.js'), al = (u, t = 'json') => fetch(u).then((r) => r[t]());
const [V, DZ, bin] = await Promise.all([al('/veri/koyler.json'), al('/veri/koy/dizin.json').catch(() => null), al('/veri/koyler.bin', 'arrayBuffer')]);
const duz = (q) => (q ?? '').toLocaleLowerCase('tr-TR'), k0 = V.koyler.find((q) => q.id === '${KOY}' || duz(q.ad) === duz('${KOY}'));
if (!k0) throw new Error('köy bulunamadı: ${KOY}');
// ayrıntı dosyası olan köyde (Esnemez) o dosya, ötekilerde koyler.json
const A = { ...k0, ...(k0.ayrintili ? await al('/veri/koy/' + duz(k0.ad) + '.json').catch(() => ({})) : {}), id: k0.id, ad: k0.ad };
const K = V.karo, H16 = new Uint16Array(bin), NN = K.n * K.n, yer = new Map(K.liste.map(([a, b], i) => [a + ',' + b, i]));
const y = (x, z) => { const fx = (x - K.x0) / K.boy, fz = (z - K.z0) / K.boy, ti = Math.floor(fx), tj = Math.floor(fz), k = yer.get(ti + ',' + tj); if (k === undefined) return 1500;
  const u = (fx - ti) * (K.n - 1), v = (fz - tj) * (K.n - 1), i = Math.min(K.n - 2, Math.floor(u)), j = Math.min(K.n - 2, Math.floor(v)), h = (a, b) => 1000 + H16[k * NN + b * K.n + a] / 10, s = u - i, t = v - j;
  return (h(i, j) * (1 - s) + h(i + 1, j) * s) * (1 - t) + (h(i, j + 1) * (1 - s) + h(i + 1, j + 1) * s) * t; };
const yollar = V.yollar.filter((q) => q.n.some(([x, z]) => Math.hypot(x - k0.x, z - k0.z) < 900)).map((q) => q.n);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = !MOBIL; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.append(renderer.domElement);
const sahne = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 5e5), gunes = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight();
sahne.add(gunes, gunes.target, hemi);
const o = { renderer, sahne, kamera, gunes, hemi, GUNES: new THREE.Vector3(), gok: { visible: true } }, gk = gunesKonumu(${+(deger('--saat') ?? 11)});
gokKur(o, { yukseklik: gk.yukseklik, azimut: gk.azimut, bulaniklik: 2.4, rayleigh: 1.3, mie: 0.004, ton: 'notr', pozlama: 1.0, gunesGucu: 3.4, gunesRengi: '#fff0d8', ortamGucu: 0.1, sis: '#cdd8e0', sisYogunluk: 2.6e-5 });
gunes.castShadow = !MOBIL; gunes.shadow.mapSize.set(2048, 2048); Object.assign(gunes.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 400 }); gunes.shadow.bias = -0.0004; gunes.shadow.normalBias = 0.05;
// arazi: köy çevresi, düz toprak rengi (oyunun arazisi değil; yalnız ışık ve temas için)
{ const g = new THREE.PlaneGeometry(1400, 1400, 140, 140).rotateX(-Math.PI / 2).translate(k0.x, 0, k0.z), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, y(P.getX(i), P.getZ(i))); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#a8926e', roughness: 1 })); m.receiveShadow = true; sahne.add(m); }
const D2 = (x, z, d) => { let en = 1e9; for (let i = 1; i < d.length; i++) { const [ax, az] = d[i - 1], [bx, bz] = d[i], ex = bx - ax, ez = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); en = Math.min(en, Math.hypot(ax + ex * t - x, az + ez * t - z)); } return en; };
const girdi = { id: A.id, ad: A.ad, x: k0.x, z: k0.z, yollar, binalar: A.binalar.map((b, i) => { const q = { ...b, id: A.id + ':' + i, taban: b.p }; const cx = b.p.reduce((s, p) => s + p[0], 0) / b.p.length, cz = b.p.reduce((s, p) => s + p[1], 0) / b.p.length; if (q.avlu == null && (A.duvarlar ?? []).some((d) => D2(cx, cz, d) < 8)) q.avlu = false; return q; }), cami: A.cami, okul: A.okul, cesme: A.cesme ?? [], mezarlik: A.mezarlik ?? [], duvar: A.duvarlar ?? A.duvar ?? [], saha: A.saha ?? [], uslup: A.uslup ?? null };
await mod.koyDokuHazir?.();
const bellek = () => { window.gc?.(); return performance.memory.usedJSHeapSize / 1e6; }, m0 = bellek(), t1 = performance.now(), adimlar = [], ur = mod.koyYapilariAdim(girdi, { y }, THREE, { mobil: MOBIL }); let yapi; for (;;) { const t = performance.now(), r = ur.next(); adimlar.push([Math.round((performance.now() - t) * 10) / 10, adimlar.length]); if (r.done) { yapi = r.value; break; } } const kurulum = performance.now() - t1; sahne.add(yapi.grup);
window.cek = async (k, h) => { kamera.position.set(k[0], y(k[0], k[2]) + k[1], k[2]); kamera.lookAt(h[0], y(h[0], h[2]) + h[1], h[2]);
  const ort = kamera.position.clone().lerp(new THREE.Vector3(h[0], y(h[0], h[2]), h[2]), 1); gunes.target.position.copy(ort); gunes.position.copy(ort).addScaledVector(o.GUNES, 200); yapi.guncelle?.(0.016, kamera); yapi.yakinKur?.(kamera.position.x, kamera.position.z);
  renderer.render(sahne, kamera); renderer.render(sahne, kamera); return renderer.info.render.calls + ' çizim · ' + Math.round(renderer.info.render.triangles / 1000) + 'k üçgen'; };
const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
// oto çekim: 25 m'sinde en çok ev olan yol noktası, yol boyunca bakış
{ let en = null; for (const n of yollar) for (let i = 1; i < n.length; i++) { const [x, z] = n[i - 1], [x2, z2] = n[i], L = Math.hypot(x2 - x, z2 - z); if (L < 6) continue; const s = A.binalar.filter((b) => { const u = Math.hypot(b.p[0][0] - x2, b.p[0][1] - z2); return u < 45 && u > 6; }).length; if (!en || s > en.s) en = { s, k: [x2 - (x2 - x) / L * 26, 1.7, z2 - (z2 - z) / L * 26], h: [x2, 1.6, z2] }; }
  window.OTO = [['genel', [k0.x - 130, 55, k0.z + 170], [k0.x, 0, k0.z]], ...(en ? [['yol', en.k, en.h], ['yan', [en.h[0] + 22, 7, en.h[2] + 22], [en.h[0] - 6, 1, en.h[2] - 6]]] : [])]; }
window.HAZIR = { bellekMB: Math.round((bellek() - m0) * 10) / 10, yukleme: Math.round(t1 - t0), kurulum: Math.round(kurulum), adim: adimlar.length, uzunAdim: adimlar.sort((a, b) => b[0] - a[0]).slice(0, 6).map((q) => q.join('ms#')).join(' '), ekran: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL), bilgi: yapi.bilgi };
</script>`;
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let hata = 0, tarayici = null;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await new Promise((c) => setTimeout(c, 100)); }
  tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const s = await (await tarayici.newContext({ viewport: MOBIL ? { width: 844, height: 390 } : { width: 1280, height: 720 } })).newPage();
  s.on('pageerror', (e) => { hata++; console.log('pageerror', e.message.slice(0, 600)); });
  s.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) { hata++; console.log('console', m.text().slice(0, 1500)); } });
  await s.route('**/studyo.html*', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: SAYFA(new URL(r.request().url()).searchParams.get('koy')) }));
  const KOYLER = KOY.split(',');
  for (const koy of KOYLER) {
    await s.goto(`http://localhost:${PORT}/studyo.html?koy=${encodeURIComponent(koy)}&${deger('--ek') ?? ''}`);
    await Promise.race([s.waitForFunction(() => window.HAZIR, null, { timeout: 60000 }), new Promise((_, r) => { const z = setInterval(() => { if (hata) { clearInterval(z); r(new Error('sayfa hatası, beklenmedi')); } }, 200); z.unref(); })]);
    console.log(koy, JSON.stringify(await s.evaluate(() => window.HAZIR)));
    const cekimler = CEKIM.flatMap((c) => { if (c === 'oto') return [null]; const [ad, ...g] = c.split(':'); return [[ad, ...g.join(':').split('>').map((q) => q.split(',').map(Number))]]; });
    for (const c of cekimler) for (const [ad, k, h] of c ? [c] : await s.evaluate(() => window.OTO)) {
      const b = await s.evaluate(([k, h]) => window.cek(k, h), [k, h]), isim = `${ETIKET}-${KOYLER.length > 1 ? koy + '-' : ''}${ad}.png`;
      await s.screenshot({ path: path.join(CIK, isim) }); console.log(`  ${((Date.now() - T0) / 1000).toFixed(1)} sn → ${isim} · ${b}`);
    }
  }
} catch (e) { hata++; console.log('HATA', e.message.slice(0, 600)); } finally { await tarayici?.close(); sunucu.kill(); }
console.log(hata ? `bitti, ${hata} hata` : 'bitti, hata yok');
