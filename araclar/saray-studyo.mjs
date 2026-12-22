// İshak Paşa Sarayı bölgesinin hafif stüdyosu: oyunun tamamı yerine yalnız bu bölge kurulur (arazi, yollar, saray, meydan, kafeler,
// kale). Video kareleriyle aynı açılardan görüntü alır; oyunu açmaktan çok daha hızlı ve az bellekli.
//   node araclar/saray-studyo.mjs <etiket> <açı,açı,…>      → ciktilar/saray/s-<etiket>-<açı>.jpg
// Ortam: SAAT_Y (güneş yüksekliği °), SAAT_A (güneş azimutu °), KAR=1, MOBIL=1, GECE=0..1, CEVRE=0 (yalnız arazi+saray), OLC=1 (yalnız sayılar)
// Serbest açı: "ad:kx,ky,kz>bx,by,bz[@fov]" (dünya x, KOT'a göre yükseklik, z). "y…" yerel çerçeve: "ad:y:lx,ly,lz>lx,ly,lz".
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const KOK = 'C:/agridaoyun', PORT = +(process.env.PORT ?? 8263), ETIKET = process.argv[2] ?? 'dene', CIK = path.join(KOK, 'ciktilar', 'saray');
const ACI = {
  // havadan çekim (1. video)
  d1: [178, 22, -58, 10, 3, 4, 40], d2: [140, 24, -40, -10, 4, 0, 42], d4: [74, 30, 8, -40, 10, -22, 50], d5: [-62, 26, 92, 12, 7, -10, 44], d6: [-250, 80, 190, 40, 0, 0, 40],
  k1: [540, 60, 70, 60, 6, 10, 46], k2: [438, 40, 22, 268, 14, -90, 50], k3: [352, 38, -12, 262, 18, -110, 48], k4: [306, 30, -66, 262, 14, -100, 50], k5: [700, 90, 130, 330, 20, 20, 46], k6: [250, 40, -30, 20, 4, 5, 40],
  // saray gezisi (2. video)
  g1: [140, 40, 48, 10, 4, 5, 44], g2: [70, 34, 110, -20, 6, -10, 48], g3: [98, 9, 62, 40, 5, 20, 46], g4: [68, 2.2, 40, 52, 4.4, 22, 58], ust: [60, 420, 60, 60, 0, 59, 50], tepe: [0, 150, 20, 0, 0, 0, 50],
  av1: ['y', 0, 1.7, 55, 6, 4, 28, 62], av1b: ['y', 12, 1.7, 44, -4, 3, 28, 64], av2: ['y', 0, 2.1, 12, 9, 4.5, -8, 66], av2b: ['y', -1, 2.1, -8, 9, 3.5, 6, 66], har: ['y', 1.4, 2.1, -6, 1.4, 5, -19, 60], tor: ['y', 2, 2.9, -29, 2, 3.6, -46, 62], cam: ['y', 17.6, 2.4, -9, 17.6, 6, -18, 66],
  // çevre
  c1: [104, 3, 74, 70, 3, 44, 56], c2: [30, 12, 108, 76, 2, 66, 54], c3: [80, 26, 100, 120, 24, 146, 50], c4: [118, 26, 151, 40, 6, 20, 56], c5: [222, 14, 84, 170, 7, 92, 50], c6: [150, 30, 175, 105, 24, 140, 50], c7: [48, 40, 235, 110, 14, 120, 50], c8: [134, 25.4, 146, 108, 25, 146, 54],
  t1: [455, 34, 52, 482, 28, 14, 50], t2: [520, 29, -22, 478, 28, 18, 50],
};
const SEC = (process.argv[3] ?? 'd1').split(/,(?=[a-z][\w-]*(?::|,|$))/).map((s) => {
  const m = s.match(/^([\w-]+):(y:)?(.+)>(.+?)(?:@(\d+))?$/); if (m) return [m[1], [...(m[2] ? ['y'] : []), ...m[3].split(',').map(Number), ...m[4].split(',').map(Number), +(m[5] ?? 50)]];
  if (!ACI[s]) throw new Error('bilinmeyen açı: ' + s); return [s, ACI[s]];
});
fs.mkdirSync(CIK, { recursive: true });
const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const STUDYO = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden}</style>
<script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script></head><body><script type="module">
import * as THREE from 'three';
import { PROFIL, HAVA_U, gokKur } from '/stiller/ortak.js';
const q = new URLSearchParams(location.search), mobil = q.has('mobil'), t0 = performance.now(), sure = {};
PROFIL.mobil = mobil;
const { varlikAyarla } = await import('/varlik.js'); varlikAyarla({ mobil });
const { Izgara, Zemin, yollarOlustur, yolDizini, araziOlustur, sarayOlustur, stiliUygula, AYAR, PALET, binaDizini } = await import('/sahne.js');
const stil = (await import('/stiller/canli.js')).default; AYAR.mobil = mobil; stiliUygula(stil);
const { SarayArazi, sarayAraziMalzemesi } = await import('/saray-arazi.js');
const al = async (y, j) => { const r = await fetch('/veri/' + y); return j ? r.json() : r.arrayBuffer(); };
const [meta, yB, uB, sehir, sA, ortu, yerler] = await Promise.all([al('meta.json', 1), al('yakin.bin'), al('uzak.bin'), al('sehir.json', 1), al('saray-arazi.bin'), al('yakin-ortu.bin'), al('yerler.json', 1)]);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(1280, 720); r.shadowMap.enabled = !mobil; r.shadowMap.type = THREE.PCFSoftShadowMap; document.body.appendChild(r.domElement);
const sahne = new THREE.Scene(), kam = new THREE.PerspectiveCamera(50, 1280 / 720, 0.1, 500000), gunes = new THREE.DirectionalLight('#fff0d8', 3.4), hemi = new THREE.HemisphereLight('#fff', '#888', 0); sahne.add(gunes, gunes.target, hemi);
const GUNES = new THREE.Vector3(), gok = new THREE.Object3D();
const gece = +(q.get('gece') ?? 0);
gokKur({ renderer: r, sahne, gunes, hemi, kamera: kam, gok, GUNES }, { yukseklik: +(q.get('yuk') ?? 38), azimut: +(q.get('az') ?? 228), bulaniklik: 2.4, rayleigh: 1.3, mie: 0.004, ton: 'notr', pozlama: 1, gunesGucu: gece ? 0.12 : 3.4, gunesRengi: '#fff0d8', ortamGucu: gece ? 0.012 : 0.1, sis: gece ? '#0c1220' : '#c6d3de', sisYogunluk: 2.6e-5 });
gunes.castShadow = !mobil; gunes.shadow.mapSize.set(4096, 4096); gunes.shadow.bias = -0.0003; gunes.shadow.normalBias = 0.12; if (q.has('kar')) HAVA_U.kar.value = 1;
const yakin = new Izgara(meta.yakin, new Float32Array(yB), new Uint8Array(ortu)), uzak = new Izgara(meta.uzak, new Float32Array(uB)), zemin = new Zemin(yakin, uzak);
const mal = (t, o) => AYAR.malzeme(t, o, THREE), ol = (ad, f) => { const t = performance.now(), s = f(); sure[ad] = Math.round(performance.now() - t); return s; };
const arz = ol('arazi', () => new SarayArazi(yakin, sA, { mobil })), eskiY = zemin.y.bind(zemin); zemin.y = (x, z) => (arz.icinde(x, z) ? arz.y(x, z) : eskiY(x, z)); zemin.sarayArazi = arz;
const cevre = q.get('cevre') !== '0' ? await import('/saray-cevre.js') : null; if (cevre) cevre.sarayCevreVeriHazirla(sehir, null);
const yak = (y, u) => { for (let i = 0; i < y.p.length; i += 2) if (Math.abs(y.p[i] - 200) < u && Math.abs(y.p[i + 1]) < u) return true; return false; };
sehir.yollar = sehir.yollar.filter((y) => yak(y, 900)); sehir.dereler = sehir.dereler.filter((y) => yak(y, 900));
const grup = ol('yol', () => yollarOlustur(sehir.yollar, sehir.dereler, zemin)); sahne.add(...grup);
const yd = yolDizini(sehir.yollar); zemin.yolUstunde = yd.uzerinde; zemin.yayaMi = yd.yaya;
const aM = mal('arazi', { vertexColors: true }), ek = { kuzey: 0, cukur: 0 };
sahne.add(Object.assign(new THREE.Mesh(araziOlustur(yakin, { alcalt: [{ x0: arz.x0 - .5, x1: arz.x1 + .5, z0: arz.z0 - .5, z1: arz.z1 + .5 }] }), aM), { receiveShadow: true }), new THREE.Mesh(araziOlustur(uzak, { alcalt: [{ x0: arz.x0 - 260, x1: arz.x1 + 260, z0: arz.z0 - 260, z1: arz.z1 + 260, dus: 130 }, yakin], etek: true }), aM));
const lod = ol('araziAg', () => arz.kur(sarayAraziMalzemesi(mal('arazi', { vertexColors: true }), { mobil }), (x, z, h, tan, c) => AYAR.araziRengi(h, tan, .5, c, yakin.ortu[Math.round((z - yakin.z0) / yakin.dz) * yakin.nx + Math.round((x - yakin.x0) / yakin.dx)], ek))); sahne.add(lod);
const saray = ol('saray', () => sarayOlustur(sehir.saray, zemin)); if (saray) sahne.add(saray);
zemin.yuzeyY = (x, z) => saray?.userData.yuzeyY?.(x, z) ?? zemin.yolYuzey.y(x, z) ?? zemin.y(x, z);
let cv = null; if (cevre) { cv = ol('cevre', () => cevre.sarayCevreKur(zemin, { maxAniso: 8, mobil, yollar: sehir.yollar, saray })); sahne.add(cv.grup); await cv.hazir; }
const kale = cv ? { grup: cv.grup.getObjectByName('saray_kale') } : null;
saray?.userData.guncelle?.(gece); cv?.guncelle?.(gece);
const say = (o) => { let u = 0, c = 0; o?.traverse((m) => { if (m.isMesh) { c++; u += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 * (m.count ?? 1); } }); return Math.round(u) + ' üçgen / ' + c + ' ağ'; };
window.__bilgi = () => ({ sure, arazi: say(lod), saray: say(saray), cevre: say(cv?.grup), kale: say(kale?.grup), cizim: r.info.render.calls, ucgen: r.info.render.triangles, toplam: Math.round(performance.now() - t0) });
window.__cek = (a) => {
  const { KOT } = window.__yer; let K = a.slice(); if (K[0] === 'y') { K = K.slice(1); const p = window.__yer.dunyaya(K[0], K[2]), b = window.__yer.dunyaya(K[3], K[5]); K = [p[0], K[1], p[1], b[0], K[4], b[1], K[6]]; }
  const [x, y, z, bx, by, bz, fov] = K; kam.fov = fov ?? 50; kam.updateProjectionMatrix(); kam.position.set(x, KOT + y, z); kam.lookAt(bx, KOT + by, bz);
  const u = Math.hypot(x - bx, z - bz), od = new THREE.Vector3(bx, KOT + by, bz), R = Math.min(230, Math.max(26, u * 0.75)); od.lerp(kam.position, 0.35);
  gunes.target.position.copy(od); gunes.position.copy(od).addScaledVector(GUNES, 500); gunes.target.updateMatrixWorld(); Object.assign(gunes.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 1100 }); gunes.shadow.camera.updateProjectionMatrix();
  kam.updateMatrixWorld(); r.render(sahne, kam); r.render(sahne, kam); return { cizim: r.info.render.calls, ucgen: r.info.render.triangles };
};
window.__yer = await import('/saray-yer.js'); window.__zemin = zemin; window.__saray = saray; window.__sahne = sahne; window.__THREE = THREE;
r.render(sahne, kam); window.__hazir = true;
</script></body></html>`;
let tarayici;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await new Promise((c) => setTimeout(c, 100)); }
  tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await (await tarayici.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  s.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[' + m.type() + ']', m.text().slice(0, 600)); }); s.on('pageerror', (e) => console.log('SAYFA HATASI', e.message, (e.stack ?? '').split('\n').slice(1, 4).join(' | ')));
  await s.route('**/__studyo.html*', (y) => y.fulfill({ contentType: 'text/html; charset=utf-8', body: STUDYO }));
  const E = process.env, q = new URLSearchParams(); if (E.SAAT_Y) q.set('yuk', E.SAAT_Y); if (E.SAAT_A) q.set('az', E.SAAT_A); if (E.KAR) q.set('kar', 1); if (E.MOBIL) q.set('mobil', 1); if (E.GECE) q.set('gece', E.GECE); if (E.CEVRE) q.set('cevre', E.CEVRE);
  await s.goto(`http://localhost:${PORT}/__studyo.html?${q}`);
  await s.waitForFunction(() => window.__hazir, null, { timeout: 70000 });
  await s.waitForTimeout(+(E.BEKLE ?? 1500));
  if (E.JS) console.log(JSON.stringify(await s.evaluate(E.JS)));
  if (!E.OLC) for (const [ad, a] of SEC) { const b = await s.evaluate((v) => window.__cek(v), a); await s.waitForTimeout(150); await s.evaluate((v) => window.__cek(v), a); await s.screenshot({ path: path.join(CIK, `s-${ETIKET}-${ad}.jpg`), type: 'jpeg', quality: 88 }); console.log(ad, JSON.stringify(b)); }
  console.log(JSON.stringify(await s.evaluate(() => window.__bilgi())));
} finally { await tarayici?.close(); sunucu.kill(); }
