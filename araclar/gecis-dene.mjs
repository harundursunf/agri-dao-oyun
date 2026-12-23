// Kalkış, duruş ve dönüş denemesi (ornek/gecis-hareket.js + ornek/kipler/yaya.js). Oyunun yaya kipi boş bir zeminde, tuşlara
// basılmış gibi sürülür; oyun açılmaz, bir dakikadan kısa sürer.
// Kullanım: node araclar/gecis-dene.mjs [sayi|serit|dok|yuk|hepsi] [ana,anayaz] [senaryo adları]
//   sayi: basan ayağın kayması, eklemlerde ani sıçrama, tabanın yere girmesi, hangi kaydın ne kadar sürdüğü
//   dok: kare kare döküm (senaryo adı verin)
//   serit: her senaryo bir satır, 0,1 sn arayla 14 kare → ciktilar/karakter/<ON>gecis-<ad>-<n>.png
// Ortam: ESKI=<commit> (glb-karakter.js ve yaya.js'in o commit'teki hâli; önce/sonra), EK (adres eki; EK=hareket=gecissiz geçiş kayıtları olmadan), ON (dosya öneki), PORT; EK=kare=20 saniyede 20 kare (telefon)
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = 'C:/agridaoyun', PORT = Number(process.env.PORT ?? 8247), EK = process.env.EK ? `&${process.env.EK}` : '', ON = process.env.ON ? `${process.env.ON}-` : '';
const KIP = process.argv[2] ?? 'hepsi', ADLAR = (process.argv[3] ?? 'ana').split(','), YALNIZ = process.argv[4]?.split(',') ?? null;
const CIK = path.join(KOK, 'ciktilar', 'karakter'); fs.mkdirSync(CIK, { recursive: true });
const { chromium } = await import('file:///C:/agrioyun/node_modules/playwright-core/index.mjs');
let hata = 0; const sorun = (s) => { hata++; console.log('SORUN', s); };

// tuşlar: [saniye, basılı tuşlar]; bas: şeridin başladığı an; yon0: karakterin başlangıç yönü (kamera hep +z'ye bakar, W = +z)
const D = Math.PI / 180;
const SENARYO = {
  yuru_kalk: { t: [[0, ''], [1, 'gaz']], bas: 1, son: 3 },
  yuru_dur: { t: [[0, 'gaz'], [2.2, '']], bas: 2.1, son: 4.5 },
  yuru_dur2: { t: [[0, 'gaz'], [2.75, '']], bas: 2.65, son: 5 },
  kos_kalk: { t: [[0, ''], [1, 'gaz kos']], bas: 1, son: 3 },
  kos_dur: { t: [[0, 'gaz kos'], [3, '']], bas: 2.9, son: 5.4 },
  don_60: { t: [[0, ''], [1, 'gaz']], yon0: -60, bas: 1, son: 3 },
  don_90: { t: [[0, ''], [1, 'gaz']], yon0: 90, bas: 1, son: 3 },
  don_135: { t: [[0, ''], [1, 'gaz']], yon0: -135, bas: 1, son: 3 },
  don_180: { t: [[0, ''], [1, 'gaz']], yon0: 179, bas: 1, son: 3 },
  don_180s: { t: [[0, ''], [1, 'gaz']], yon0: -179, bas: 1, son: 3 },
  yuru_geri: { t: [[0, 'gaz'], [2, 'fren']], bas: 1.9, son: 4 },
  yuru_yan: { t: [[0, 'gaz'], [2, 'sol']], bas: 1.9, son: 4 },
  kos_geri: { t: [[0, 'gaz kos'], [2.5, 'fren kos']], bas: 2.4, son: 5 },
  cikis_kalk: { t: [[0, ''], [1, 'gaz'], [2.6, '']], bas: 1, son: 4, egim: 0.2 },
  inis_kalk: { t: [[0, ''], [1, 'gaz'], [2.6, '']], bas: 1, son: 4, egim: -0.2 },
  zipla_kalk: { t: [[0, ''], [1, 'gaz']], zipla: [1.25, 2.4], bas: 1, son: 4 },
  joy_yavas: { t: [[0, ''], [1, 'joy 0 0.35'], [2.2, 'joy 0 1'], [3.2, 'joy 0 0.5'], [4.2, '']], bas: 1, son: 5.5 },
  joy_cember: { t: [[0, ''], ...Array.from({ length: 60 }, (_, i) => [1 + i * 0.05, `joy ${Math.sin(i * 0.12).toFixed(3)} ${(0.7 * Math.cos(i * 0.12)).toFixed(3)}`]), [4, '']], bas: 1, son: 5 },
  tikla: { t: [[0, ''], [1, 'gaz'], [1.12, ''], [2, 'gaz'], [2.3, '']], bas: 1, son: 4 },
  durbas: { t: [[0, 'gaz'], [2, ''], [2.3, 'gaz'], [3.2, ''], [3.45, 'sag'], [4.4, 'sol'], [5, '']], bas: 2, son: 7 },
};

const SAYFA = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Geçiş denemesi</title>
<script type="importmap">{ "imports": { "three": "/lib/three.module.js", "three/addons/": "/lib/jsm/" } }</script></head><body style="margin:0">
<canvas id="c"></canvas><script type="module">
import * as THREE from 'three';
import { RoomEnvironment } from '/lib/jsm/environments/RoomEnvironment.js';
import { yayaKipiKur } from '/kipler/yaya.js';
import { karakterSecimi } from '/glb-karakter.js';
const P = new URLSearchParams(location.search);
const EN = 150, BOY = 250, SUTUN = 14;
const r = new THREE.WebGLRenderer({ antialias: true, canvas: document.getElementById('c'), preserveDrawingBuffer: true });
r.setPixelRatio(1); r.setScissorTest(true); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true;
const sahne = new THREE.Scene(); sahne.background = new THREE.Color('#e9e2da');
sahne.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture; sahne.environmentIntensity = 0.55;
const g = new THREE.DirectionalLight('#fff0dd', 2.4); g.castShadow = true; g.shadow.mapSize.set(1024, 1024); Object.assign(g.shadow.camera, { left: -2, right: 2, top: 2.5, bottom: -1, near: 1, far: 20 }); sahne.add(g, g.target);
const zem = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d5cabd', roughness: 1 })); zem.receiveShadow = true; sahne.add(zem);
const iz = new THREE.GridHelper(200, 400, '#a99a8a', '#c0b3a4'); iz.position.y = 0.002; sahne.add(iz);
const kam = new THREE.PerspectiveCamera(24, EN / BOY, 0.1, 100);
const basili = {}; let egim = 0, zipla = false;
const ctx = { THREE, sahne, kamera: kam, etkilesim: { ekle() {} }, zemin: { yuzeyY: (x, z) => z * egim, icinde: () => true }, ses: { adimSesi() { window.__adimSesi++; } }, hud: { ipucuAyarla() {} }, kip: { aktifAd: 'yaya' },
  girdi: { basili, fare: {}, tusuAldi: (t) => t === 'Space' && zipla }, d: { surus: { x: 50, z: 50, yon: 0 }, dizin: { icinde: () => false }, araba: null } };
const kip = yayaKipiKur(ctx), k = kip.karakter; window.__adimSesi = 0; window.__k = k;
await k.sec(karakterSecimi()); const V = THREE.Vector3;
kip.gir(ctx, { x: 0, z: 0, yon: 0, y: 0 }); 
const DT = 1 / +(P.get('kare') ?? 60);
function tuslar(s) { for (const a of ['gaz', 'fren', 'sol', 'sag', 'kos']) basili[a] = s.split(' ').includes(a); const j = s.split(' '); basili.joyAktif = j[0] === 'joy'; basili.joyX = +j[1] || 0; basili.joyY = +j[2] || 0; }
let kemik = null;
function* oyna(sen) {
  egim = sen.egim ?? 0; zem.rotation.x = iz.rotation.x = -Math.atan(egim); zem.updateMatrixWorld(); kip.gir(ctx, { x: 0, z: 0, yon: 0, y: 0 }); tuslar('');
  for (let i = 0; i < 30; i++) kip.guncelle(ctx, DT);
  if (sen.yon0) { // karakteri dondur: kamera +z'ye bakar kalsın diye kipe yön verip kamerayı fareyle geri çevir
    kip.gir(ctx, { x: 0, z: 0, yon: sen.yon0, y: 0 }); ctx.girdi.fare = { surukle: true, dx: sen.yon0 / 0.006, dy: 0 }; kip.guncelle(ctx, DT); ctx.girdi.fare = {};
    for (let i = 0; i < 90; i++) kip.guncelle(ctx, DT);
  }
  const n = Math.round(sen.son / DT); let j = 0;
  for (let i = 0; i < n; i++) { while (j < sen.t.length && sen.t[j][0] <= i * DT + 1e-6) tuslar(sen.t[j++][1]); zipla = !!sen.zipla?.some((a) => Math.abs(a - i * DT) < DT / 2); kip.guncelle(ctx, DT); k.grup.updateMatrixWorld(true); yield i * DT; }
}
window.__serit = (senler) => {
  r.setSize(EN * SUTUN, BOY * senler.length);
  senler.forEach((sen, no) => {
    let s = 0, merkez = null;
    for (const t of oyna(sen)) {
      if (t < sen.bas - 1e-6 || s >= SUTUN || t < sen.bas + s * (sen.ara ?? 0.1) - 1e-6) continue;
      const p = k.grup.position, a = (sen.kam ?? 70) * Math.PI / 180, alan = [s * EN, (senler.length - 1 - no) * BOY, EN, BOY];
      const zy = p.z * egim; kam.position.set(p.x + Math.sin(a) * 5.4, zy + 1.25, p.z + Math.cos(a) * 5.4); kam.lookAt(p.x, zy + 0.9, p.z);
      g.position.set(p.x + 3, zy + 7, p.z + 2); g.target.position.copy(p);
      r.setViewport(...alan); r.setScissor(...alan); r.render(sahne, kam); s++;
    }
  });
};
const ADLAR = ['pelvis', 'spine_03', 'head', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r'];
window.__olc = (sen) => {
  kemik = {}; k.grup.traverse((o) => { if (o.visible && o.isBone && o.parent) kemik[o.name] ??= o; });
  const once = {}, wO = {}, enc = {}, ay = { l: [], r: [] }, kayit = []; let oEnc = 0, rEnc = 0; window.__adimSesi = 0; const yol = [];
  for (const t of oyna(sen)) {
    const G = k.gecis?.durum; if (t >= sen.bas - 0.05) {
      const son = kayit[kayit.length - 1], ad = G ? G.ad : '-'; if (!son || son[0] !== ad) kayit.push([ad, t, t, G?.t ?? 0, G?.t ?? 0]); else { son[2] = t; son[4] = G?.t ?? 0; }
      if (G) { oEnc = Math.max(oEnc, k.gecis.O.length()); rEnc = Math.max(rEnc, G.r); }
    }
    for (const a of ADLAR) {
      const q = kemik[a].quaternion.clone(), w = once[a] ? once[a].clone().invert().multiply(q) : null, v = w ? new V(w.x, w.y, w.z).multiplyScalar(2 * 57.3 * Math.sign(w.w || 1)) : new V();
      if (t >= sen.bas && wO[a]) { const d = v.distanceTo(wO[a]); if (!enc[a] || d > enc[a][0]) enc[a] = [d, t]; }
      once[a] = q; wO[a] = v;
    }
    for (const y of ['l', 'r']) { const A = kemik['foot_' + y].getWorldPosition(new V()), C = kemik['ball_' + y].getWorldPosition(new V()); ay[y].push({ t, A, C }); }
    yol.push([t, k.grup.position.x, k.grup.position.z, k.grup.rotation.y, kip.konum().hiz]);
  }
  // basan ayak: ayak ucu en alçak yerinin 0,7 cm üstünden aşağıda (ya da topuk); kayan yol
  let kayan = 0, basan = 0; const hizlar = []; let alt = Infinity;
  for (const y of ['l', 'r']) {
    const c0 = Math.min(...ay[y].map((p) => p.C.y)), a0 = Math.min(...ay[y].map((p) => p.A.y));
    for (let i = 1; i < ay[y].length; i++) { const p = ay[y][i], o = ay[y][i - 1]; alt = Math.min(alt, p.C.y); if (p.t < sen.bas) continue;
      const uc = p.C.y < c0 + 0.007 && o.C.y < c0 + 0.007, to = p.A.y < a0 + 0.007 && o.A.y < a0 + 0.007; if (!uc && !to) continue;
      const d = Math.min(uc ? Math.hypot(p.C.x - o.C.x, p.C.z - o.C.z) : 9, to ? Math.hypot(p.A.x - o.A.x, p.A.z - o.A.z) : 9); kayan += d; basan++; hizlar.push(d * 60); }
  }
  hizlar.sort((a, b) => a - b);
  const son = yol[yol.length - 1], hedefV = yol.reduce((m, p) => Math.max(m, p[4]), 0) * 0.9, varis = yol.find((p) => p[0] > sen.bas + 0.3 && p[4] >= hedefV);
  return { kayan, p90: hizlar[Math.floor(hizlar.length * 0.9)] ?? 0, enc: Object.entries(enc).sort((a, b) => b[1][0] - a[1][0]).slice(0, 4).map(([a, [d, t]]) => a + ' ' + d.toFixed(1) + '@' + (t - sen.bas).toFixed(2)), encMax: Math.max(...Object.values(enc).map((x) => x[0])), kayit: kayit.map(([a, b, c, d, e]) => a + ' ' + (b - sen.bas).toFixed(2) + '–' + (c - sen.bas).toFixed(2) + (a === '-' ? '' : ' (kayıt ' + d.toFixed(2) + '–' + e.toFixed(2) + ')')), oEnc, rEnc, ses: window.__adimSesi, varis: varis ? varis[0] - sen.bas : null };
};
// ayrıntı: her 2 karede bir satır (ayaklar: yükseklik cm, o karedeki kayma cm; diz açısı)
window.__dok = (sen) => {
  kemik = {}; k.grup.traverse((o) => { if (o.visible && o.isBone && o.parent) kemik[o.name] ??= o; });
  const o = {}, satir = []; let i = 0;
  for (const t of oyna(sen)) {
    const s = [t - sen.bas]; const G = k.gecis?.durum;
    for (const y of ['l', 'r']) { const A = kemik['foot_' + y].getWorldPosition(new V()), C = kemik['ball_' + y].getWorldPosition(new V()); s.push(A.y * 100, C.y * 100, o[y] ? Math.hypot(C.x - o[y].x, C.z - o[y].z) * 100 : 0, 2 * Math.acos(Math.min(1, Math.abs(kemik['calf_' + y].quaternion.w))) * 57.3); for (const a of ['thigh_', 'calf_']) { const q = kemik[a + y].quaternion; s.push(o[a + y] ? o[a + y].angleTo(q) * 57.3 : 0); o[a + y] = q.clone(); } o[y] = C; }
    const p = k.grup.position; s.push(p.x * 100, p.z * 100, k.grup.rotation.y * 57.3, kip.konum().hiz * 100, k.gecis?.O.x * 100, k.gecis?.O.y * 100);
    if (t >= sen.bas - 0.02 && i++ % 1 === 0) satir.push((G ? (G.ad + ' ' + G.t.toFixed(2) + ' x' + G.r.toFixed(1)) : '-').padEnd(20) + s.map((x, j) => x.toFixed(j ? 1 : 2).padStart(7)).join(''));
  }
  return satir.join(String.fromCharCode(10));
};
// karakterin bir karede harcadığı süre (ms): yürürken, geçişte, geçişe girilen karede
window.__yuk = () => {
  const o = { yurume: [], gecis: [], giris: [] }; let once = null; const asil = k.animasyon; let sure = 0; k.animasyon = (...a) => { const t = performance.now(); asil(...a); sure = performance.now() - t; };
  for (let r = 0; r < 12; r++) for (const _ of oyna({ t: [[0, 'gaz'], [0.8, ''], [1.8, 'gaz'], [2.6, 'fren'], [3.6, 'gaz kos'], [4.6, '']], bas: 0, son: 6 })) { const d = k.gecis?.durum?.ad ?? '-'; (d !== once ? o.giris : d === '-' ? o.yurume : o.gecis).push(sure); once = d; }
  k.animasyon = asil; return Object.fromEntries(Object.entries(o).map(([a, d]) => { d.sort((x, y) => x - y); return [a, [d.reduce((t, x) => t + x, 0) / d.length, d[Math.floor(d.length * 0.95)]].map((x) => x?.toFixed(3)).join(' / ')]; }));
};
window.__gorunen = () => k.gorunen; window.__hazir = true;
</script></body></html>`;

const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise((c) => setTimeout(c, 700));
const tar = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
try {
  for (const ad of ADLAR) {
    const s = await tar.newPage({ viewport: { width: 2100, height: 1250 } });
    s.on('pageerror', (e) => sorun(`pageerror ${e.message}`));
    s.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/favicon|404|GPU stall|GL Driver/.test(m.text())) sorun(`console ${m.text().slice(0, 300)}`); });
    if (process.env.ESKI) for (const d of ['glb-karakter.js', 'kipler/yaya.js']) { const e = execFileSync('git', ['-C', KOK, 'show', `${process.env.ESKI}:ornek/${d}`]); await s.route(`**/${d}*`, (y) => y.fulfill({ contentType: 'text/javascript; charset=utf-8', body: e })); }
    await s.route('**/__gecis.html*', (y) => y.fulfill({ contentType: 'text/html', body: SAYFA }));
    await s.goto(`http://localhost:${PORT}/__gecis.html?karakter=${ad}${EK}`);
    await Promise.race([s.waitForFunction(() => window.__hazir, null, { timeout: 20000 }), new Promise((_, r) => s.on('pageerror', r))]);
    const g = await s.evaluate(() => window.__gorunen()); if (g !== ad) sorun(`${ad} yüklenmedi (${g})`);
    const liste = Object.entries(SENARYO).filter(([n]) => !YALNIZ || YALNIZ.includes(n)).map(([n, x]) => [n, { ...x, yon0: x.yon0 ? x.yon0 * D : 0 }]);
    if (KIP === 'yuk') { console.log(`${ad} ms/kare (ortalama / %95): ${JSON.stringify(await s.evaluate(() => window.__yuk()))}`); continue; }
    if (KIP === 'dok') { for (const [n, x] of liste) console.log(`${n}: kayıt | sn | sol bilek y, uç y, uç kayması, diz°, uyluk ve baldır dönüşü °/kare | sağ … | kök x z cm, yön°, hız cm/s, O x z\n${await s.evaluate((x) => window.__dok(x), x)}`); continue; }
    if (KIP !== 'serit') for (const [n, x] of liste) {
      const o = await s.evaluate((x) => window.__olc(x), x);
      console.log(`${ad} ${n.padEnd(10)} basan ayak kaydı ${(o.kayan * 100).toFixed(1).padStart(5)} cm (p90 ${o.p90.toFixed(2)} m/s) · sıçrama ${o.enc.join(', ')} · gövde kayması ${(o.oEnc * 100).toFixed(0)} cm · en hızlı ×${o.rEnc.toFixed(1)} · ses ${o.ses} · hıza varış ${o.varis?.toFixed(2)} sn\n    ${o.kayit.join(' → ')}`);
    }
    if (KIP !== 'sayi') for (let i = 0; i < liste.length; i += 5) {
      const d = liste.slice(i, i + 5);
      await s.evaluate((x) => window.__serit(x), d.map(([, x]) => x));
      const yol = path.join(CIK, `${ON}gecis-${ad}-${i / 5 + 1}.png`);
      await s.locator('#c').screenshot({ path: yol }); console.log(`${yol}: ${d.map(([n]) => n).join(', ')}`);
    }
    await s.close();
  }
} finally { await tar.close(); sunucu.kill(); }
console.log(hata ? `${hata} sorun` : 'hata yok');
