// 4. Reels "Mevsim değişir, yol değişir" çekimi. Kışın Yanoba yolunda 4x4 çamura saplanır, 4L ile çıkar, ön cama çamur
// çarpar; orman yolunda kıştan yaza geçiş; yazın orman, Esnemez köy yolu, çimenlik ve Ağrı Dağı; sonbaharda çamurlu dağ
// yolunda traktör yokuşu çıkmaya çalışır. Oyun sahte saatle kare kare ilerletilir (yavaş makinede de akıcı). Kamera
// sahnenin çizim öncesi kancasıyla (scene.onBeforeRender) yerleşir: oyunun kamerası alttan işlemeyi sürdürür, ornek.js'e
// kanca gerekmez, ana dalda çalışır. Merceğe çarpan çamur yalnız videoda (sayfanın üstünde ayrı tuval), oyunda yok. Ses yok.
//
//   node araclar/reels-mevsim-cek.mjs --kareler   her çekimden üç kare + senaryo sayfası → ciktilar/reels-mevsim/senaryo.jpg
//   node araclar/reels-mevsim-cek.mjs --video     çekimler 1080x1920 → ciktilar/reels-mevsim/<ad>.mp4
//   --bolum kis,yaz   yalnız bu bölümler          --cekim kArka,kTeker   yalnız bu çekimler kaydedilir (sürüş yine akar)
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = 8139, FPS = 30;
const arg = (ad, v) => { const i = process.argv.indexOf(ad); return i < 0 ? v : process.argv[i + 1]; };
const VIDEO = process.argv.includes('--video');
const [W, H] = arg('--boyut', VIDEO ? '1080x1920' : '540x960').split('x').map(Number);
const SEC_BOLUM = (arg('--bolum', '') ?? '').split(',').filter(Boolean);
const SEC_CEKIM = (arg('--cekim', '') ?? '').split(',').filter(Boolean);
const HAM = path.join(KOK, 'ciktilar', 'reels-mevsim');
fs.mkdirSync(HAM, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sure = (t0) => ((Date.now() - t0) / 1000).toFixed(1) + ' sn';

// Bölüm: ayrı sayfa açılışı (mevsim adres parametresiyle kurulur)
const BOLUMLER = {
  kis: 'mevsim=kis&saat=13',
  yaz: 'mevsim=yaz&saat=10.5',
  guz: 'mevsim=sonbahar&hava=yagmur&saat=15',
};
// Yerler. yol: yol üstünde bir nokta (çamur birikintisinin merkezi), araç ondan 'geri' metre önce başlar ve ona doğru
// gider; yukari: yokuşun alt ucundan başlar. serbest: yolsuz, sabit yön. hiz: sürücünün hedef hızı (m/sn).
const YERLER = {
  yanobaB: { kip: 'arazi', yol: [-7123, -2844], geri: 70, hiz: 10 },     // 4H'de saplanır, 4L ile çıkar (yoklandı)
  yanobaA: { kip: 'arazi', yol: [-7220, -3649], geri: 30, hiz: 10 },
  orman: { kip: 'arazi', yol: [10617.7, 11112.6], geri: 0, yon: -0.33, hiz: 8, orman: true }, // av sahası orman yolu (hikaye-4x4)
  esnemez: { kip: 'arazi', yol: [-19026, 6027], geri: 96, hiz: 7 },      // doğudan köye giren toprak yol (uçtaki nokta asfaltı seçiyordu)
  // Ağrı Dağı'nın güney eteği (2160 m, çayır): 25 m çevrede ~480 çim, ~75 çiçek öbeği (eski düzlükte 26 ve 1); araç zirveden
  // (≈ 14900, -19600) kameraya doğru gelir
  cimen: { kip: 'arazi', serbest: [10000, -13000, Math.atan2(14900 - 10000, -19600 + 13000) - Math.PI], hiz: 9 },
  // traktör: ıslak yokuşta tekerler boşa dönmez, ağır ağır tırmanır (%6'da ~2 m/sn; %12'de ~0,5 m/sn); boşa dönme yalnız
  // çamur birikintisinin içinde olur. Geniş açı dağ yolunda (2000 m), yakın çekimler Yanoba birikintisinde (yoklandı).
  dagYolu: { kip: 'arac', arac: 'traktor', yol: [2488, 13084], geri: 60, yukari: true, hiz: 6 },
  camurT: { kip: 'arac', arac: 'traktor', yol: [-7220, -3649], geri: 18, hiz: 6 },
};
// Çekimler (sırayla). kam: araca göre [sağ, yukarı, ileri] metre; bas → son yumuşak geçer; bak / bakSon bakış noktası;
// tip 'oyun': oyunun kendi kamerası (kabin: C ile Kabin). on: kaydetmeden önce sürülen kare; yakin: kaydetmeden önce
// araç çamur merkezine bu kadar metre yaklaşana dek sürülür. olay: [u, tuş] çekimin u anında tuşa basılır.
// lens: merceğe çamurun çarptığı an (0..1). yolda: kamera yol çizgisinde, aracın bu kadar metre önünde.
const CEKIMLER = [
  { ad: 'kArka', bolum: 'kis', yer: 'yanobaB', sure: 3.0, yakin: 52, kam: { tip: 'oyun' },
    ses: "Ağrı'nın kışında köye çıkabilir misin?" },
  { ad: 'kTeker', bolum: 'kis', yer: 'yanobaB', sure: 3.0, yakin: 21, lens: 0.5,
    kam: { bas: [-1.0, 0.85, -5.6], son: [-0.95, 0.9, -6.2], bak: [-0.55, 0.55, 0.5], fov: 58, yay: 9 }, ses: 'Bir de oyunda dene!' },
  { ad: 'kSaplan', bolum: 'kis', yer: 'yanobaB', sure: 3.5,
    kam: { bas: [6.8, 2.0, -9.5], son: [7.2, 2.2, -7.5], bak: [0, 0.8, -0.6], fov: 50, yay: 3 }, ses: 'Kar, çamur, buz. Yol senden güçlü.' },
  { ad: 'k4L', bolum: 'kis', yer: 'yanobaB', sure: 4.5, kabin: true, olay: [[0.06, 'KeyL']], kam: { tip: 'oyun', fov: 88 },
    ses: "Saplandın mı? 4L'ye al, yüklen!" },
  { ad: 'kCam', bolum: 'kis', yer: 'yanobaA', sure: 3.4, kabin: true, on: 75, olay: [[0.72, 'KeyV']], kam: { tip: 'oyun', fov: 88 },
    ses: 'Çamur camı kapattı mı? Sil, devam et.' },
  { ad: 'gKis', bolum: 'kis', yer: 'orman', sure: 3.0, on: 120, kam: { yolda: [12.5, 11], bas: [0, 0.95, 0], son: [0, 1.1, 0], bak: [0, 1.0, 0], fov: 42 },
    ses: 'Mevsim değişir, yol değişir.' },
  { ad: 'gYaz', bolum: 'yaz', yer: 'orman', sure: 3.0, on: 120, kam: { yolda: [12.5, 11], bas: [0, 0.95, 0], son: [0, 1.1, 0], bak: [0, 1.0, 0], fov: 42 },
    ses: '(kıştan yaza geçiş)' },
  { ad: 'yOrman', bolum: 'yaz', yer: 'orman', sure: 3.5, kam: { bas: [0, 5.5, -9], son: [0, 16, -24], bak: [0, 1.5, 6], bakSon: [0, 1.5, 13], fov: 55 },
    ses: 'Çamların arasından…' },
  { ad: 'yEsnemez', bolum: 'yaz', yer: 'esnemez', sure: 4.0, on: 120, kam: { bas: [0.9, 2.4, -11], son: [0.7, 2.8, -12.5], bak: [0, 1.0, 16], fov: 46, yay: 3 },
    ses: '…köy yollarından…' },
  { ad: 'yCimen', bolum: 'yaz', yer: 'cimen', sure: 4.0, on: 150, kam: { bas: [1.0, 0.5, 19], son: [0.6, 0.55, 15.5], bak: [0, 2.4, 0], fov: 28 },
    ses: '…çimenlerin üstünden dağa!' },
  { ad: 'sDag', bolum: 'guz', yer: 'dagYolu', sure: 3.0, on: 45, kam: { bas: [-9, 6, 13], son: [-10, 6.5, 11], bak: [0, 1.2, 0], fov: 46, yay: 2 },
    ses: 'Sonbahar gelince…' },
  { ad: 'sTeker', bolum: 'guz', yer: 'camurT', sure: 3.0, yakin: 11, kam: { bas: [2.3, 0.9, -5.4], son: [2.2, 0.95, -4.8], bak: [1.0, 0.75, -1.2], fov: 56, yay: 6 },
    ses: '…çamur bu kez traktörü sınıyor.' },
  { ad: 'sArka', bolum: 'guz', yer: 'camurT', sure: 4.0, kam: { bas: [0.5, 1.0, -8], son: [0.4, 1.4, -10], bak: [0, 1.6, 2], fov: 44, yay: 3 },
    ses: 'Çıkacak mı?' },
];

const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let tarayici, hata = 0;
const kareler = []; // senaryo sayfası: { C, dosyalar }

// merceğe çarpan çamur: sayfanın üstünde ayrı 2B tuval; t: çarpmadan bu yana saniye (t < 0 → boş). Mercekteki çamur
// odak dışındadır: kenarları bulanık, öbek öbek, yarı saydam; birkaç öbekten aşağı damla süzülür.
function lensKur() {
  const c = document.createElement('canvas'); c.id = 'lensCamur';
  c.width = innerWidth; c.height = innerHeight;
  Object.assign(c.style, { position: 'fixed', left: '0', top: '0', width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: '99999' });
  document.body.appendChild(c);
  const g = c.getContext('2d'), Wd = c.width, Hd = c.height, S = Wd / 540;
  let tohum = 7; const r = () => { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647; };
  const obekler = [];
  const obek = (x, y, R, damla, gecikme = 0) => {
    const parca = Array.from({ length: 5 + Math.floor(r() * 5) }, () => { const a = r() * Math.PI * 2, d = r() * 0.55; return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.8, r: 0.35 + r() * 0.45, e: 0.7 + r() * 0.5, q: r() * Math.PI }; });
    const uydu = Array.from({ length: Math.floor(r() * 6) }, () => { const a = r() * Math.PI * 2, d = 1.1 + r() * 1.3; return { x: Math.cos(a) * d, y: Math.sin(a) * d, r: 0.06 + r() * 0.12 }; });
    obekler.push({ x, y, R, parca, uydu, gecikme, ton: r(), damla: damla ? { L: (60 + r() * 160) * S, v: (25 + r() * 45) * S, e: 0.1 + r() * 0.08, dx: (r() - 0.5) * 0.5 } : null });
  };
  obek(0.28 * Wd, 0.60 * Hd, 70 * S, true); obek(0.12 * Wd, 0.38 * Hd, 40 * S, true, 0.04); obek(0.62 * Wd, 0.80 * Hd, 52 * S, true, 0.02);
  obek(0.74 * Wd, 0.52 * Hd, 24 * S, false, 0.06); obek(0.46 * Wd, 0.44 * Hd, 18 * S, true, 0.05);
  for (let i = 0; i < 14; i++) obek((0.04 + r() * 0.9) * Wd, (0.28 + r() * 0.68) * Hd, (4 + r() * 10) * S, r() < 0.3, r() * 0.08);
  const boya = (k, a) => `rgba(${k | 0},${(k * 0.74) | 0},${(k * 0.52) | 0},${a})`;
  window.__lensCiz = (t) => {
    g.clearRect(0, 0, Wd, Hd);
    if (!(t >= 0)) return;
    for (const O of obekler) {
      const tt = t - O.gecikme; if (tt < 0) continue;
      const b = Math.min(1, tt / 0.06), R = O.R * (0.6 + 0.4 * b), k = 42 + O.ton * 22;
      g.save(); g.translate(O.x, O.y);
      g.filter = `blur(${(1.2 + O.R / (14 * S)) * S}px)`; // büyük öbek daha çok odak dışı
      if (O.damla && tt > 0.3) { // damla izi
        const boy = Math.min(O.damla.L, (tt - 0.3) * O.damla.v), e = R * O.damla.e, dx = O.damla.dx * boy;
        g.fillStyle = boya(k + 18, 0.55); g.beginPath(); g.moveTo(-e, R * 0.3); g.quadraticCurveTo(dx * 0.4 - e * 0.7, R * 0.3 + boy * 0.6, dx - e * 0.5, R * 0.35 + boy);
        g.lineTo(dx + e * 0.5, R * 0.35 + boy); g.quadraticCurveTo(dx * 0.4 + e * 0.7, R * 0.3 + boy * 0.6, e, R * 0.3); g.fill();
        g.beginPath(); g.ellipse(dx, R * 0.35 + boy, e * 0.9, e * 1.2, 0, 0, Math.PI * 2); g.fill();
      }
      for (const p of O.parca) { // öbeği oluşturan üst üste lekeler: ortası koyu, kenarı saydam
        const gv = g.createRadialGradient(p.x * R, p.y * R, 0, p.x * R, p.y * R, p.r * R * 1.6);
        gv.addColorStop(0, boya(k, 0.9)); gv.addColorStop(0.55, boya(k + 14, 0.75)); gv.addColorStop(1, boya(k + 40, 0));
        g.fillStyle = gv; g.beginPath(); g.ellipse(p.x * R, p.y * R, p.r * R * 1.6 * p.e, p.r * R * 1.6 / p.e, p.q, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = boya(k + 10, 0.7);
      for (const u of O.uydu) { g.beginPath(); g.arc(u.x * R * b, u.y * R * b, u.r * R, 0, Math.PI * 2); g.fill(); }
      g.filter = `blur(${2 * S}px)`; // ıslak parıltı
      g.fillStyle = 'rgba(255,246,230,0.10)'; g.beginPath(); g.ellipse(-R * 0.25, -R * 0.3, R * 0.3, R * 0.12, -0.5, 0, Math.PI * 2); g.fill();
      g.restore();
    }
  };
}

// kamera kancası: __hk (çekimin kam ayarı) ve __hu (0..1); oyunun kamerası alttan işler, biz çizimden hemen önce yerleştiririz
function kameraKur() {
  const D = { K: null, yon: null, y: 0, i: 0, p: null };
  const aci = (x) => Math.atan2(Math.sin(x), Math.cos(x));
  const yolSira = (yol, x, z) => {
    let en = D.i, enD = Infinity;
    for (let i = Math.max(0, D.i - 6); i < Math.min(yol.length, D.i + 60); i++) { const d = Math.hypot(yol[i][0] - x, yol[i][1] - z); if (d < enD) { enD = d; en = i; } }
    if (enD > 40) { for (let i = 0; i < yol.length; i++) { const d = Math.hypot(yol[i][0] - x, yol[i][1] - z); if (d < enD) { enD = d; en = i; } } }
    D.i = en;
    const j = Math.min(yol.length - 2, Math.max(0, en - 1)); let iyi = en, iyiD = Infinity;
    for (const k of [j, Math.min(yol.length - 2, j + 1)]) {
      const [ax, az] = yol[k], [bx, bz] = yol[k + 1], ex = bx - ax, ez = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
      const d = Math.hypot(ax + ex * t - x, az + ez * t - z); if (d < iyiD) { iyiD = d; iyi = k + t; }
    }
    return iyi;
  };
  const yolNokta = (yol, f) => { const i = Math.min(yol.length - 2, Math.max(0, Math.floor(f))), t = Math.min(1, Math.max(0, f - i)); return [yol[i][0] + (yol[i + 1][0] - yol[i][0]) * t, yol[i][1] + (yol[i + 1][1] - yol[i][1]) * t]; };
  window.__hk = null; window.__hu = 0; window.__hdt = 1 / 30;
  window.__sahne.onBeforeRender = (_r, _s, kam, hedef) => {
    const K = window.__hk;
    if (hedef || kam !== window.__anaKam) return;
    if (D.K !== K) { D.K = K; D.yon = null; D.p = null; D.i = 0; }
    if (!K || K.tip === 'oyun') { if (K?.fov && Math.abs(kam.fov - K.fov) > 0.01) { kam.fov = K.fov; kam.updateProjectionMatrix(); } return; }
    const arazi = window.__oyun.kip === 'arazi', g = arazi ? window.__arazi.model.grup : window.__araba.model.grup;
    const sr = arazi ? window.__arazi.surus : window.__surus, dt = window.__hdt;
    g.updateMatrixWorld();
    const e = g.matrixWorld.elements, gx = e[12], gy = e[13], gz = e[14];
    const yerY = (x, z) => { const y = window.__zemin?.y?.(x, z); return Number.isFinite(y) ? y : gy - 0.9; };
    const u0 = Math.min(1, Math.max(0, window.__hu)), u = u0 * u0 * (3 - 2 * u0);
    if (D.yon === null) { D.yon = sr.yon; D.y = yerY(gx, gz); }
    D.yon += aci(sr.yon - D.yon) * (1 - Math.exp(-dt * (K.yay ?? 3)));
    D.y += (yerY(gx, gz) - D.y) * (1 - Math.exp(-dt * 3));
    const fx = Math.sin(D.yon), fz = Math.cos(D.yon), rx = -fz, rz = fx;
    const kar = (p, q) => p.map((v, i) => v + ((q ?? p)[i] - v) * u);
    const nokta = ([sag, yuk, ileri]) => [gx + fx * ileri + rx * sag, D.y + yuk, gz + fz * ileri + rz * sag];
    const P = nokta(kar(K.bas, K.son)), B = nokta(kar(K.bak, K.bakSon));
    const yol = window.__hyol;
    if (K.yolda && yol) {
      const q = yolNokta(yol, yolSira(yol, gx, gz) + (K.yolda[0] + (K.yolda[1] - K.yolda[0]) * u) / 2);
      if (!D.p) D.p = q; else { const k = 1 - Math.exp(-dt * 6); D.p = [D.p[0] + (q[0] - D.p[0]) * k, D.p[1] + (q[1] - D.p[1]) * k]; }
      P[0] = D.p[0]; P[2] = D.p[1];
    }
    P[1] = Math.max(P[1], yerY(P[0], P[2]) + 0.35);
    kam.position.set(P[0], P[1], P[2]); kam.up.set(0, 1, 0); kam.lookAt(B[0], B[1], B[2]);
    const f = K.fov ?? 55; if (Math.abs(kam.fov - f) > 0.01) { kam.fov = f; kam.updateProjectionMatrix(); }
    kam.updateMatrixWorld();
  };
}

async function bolumCek(bolum) {
  const cekimler = CEKIMLER.filter((c) => c.bolum === bolum);
  const s = await tarayici.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  s.on('pageerror', (e) => { hata++; console.log('  ! pageerror', e.message.slice(0, 200)); });
  s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/404|favicon/.test(t)) console.log('  ·', t.slice(0, 160)); });
  await s.clock.install({ time: new Date() });
  const t0 = Date.now();
  await s.goto(`http://localhost:${PORT}/?${BOLUMLER[bolum]}&kalite=yuksek&ertelesiz`);
  await s.waitForFunction(() => window.__oyun && window.__arazi && window.__garaj, null, { timeout: 180000 });
  await bekle(800);
  const b = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first();
  if (await b.count()) await b.click({ timeout: 8000, force: true }).catch(() => s.keyboard.press('Enter')); else await s.keyboard.press('Enter');
  await bekle(1000);
  await s.evaluate(() => window.__oyun.koyYukle?.());
  await s.evaluate(() => { window.__oyun.koyGit('Karabulak', 'arazi'); });
  await bekle(3500);
  if (cekimler.some((c) => YERLER[c.yer].orman)) {
    await s.evaluate(() => { window.__avaCik(); }); await bekle(6000); // av sahası (orman) ilk "Ava çık"ta kurulur
    await s.evaluate(() => { window.__oyun.koyGit('Karabulak', 'arazi'); }); await bekle(2500);
  }
  // ana kamera: arazi kipinin kamera işlevine gelen kamera
  await s.evaluate(() => { const a = window.__arazi, k = a.kamera; a.kamera = (c, dt) => { window.__anaKam = c.kamera; return k(c, dt); }; });
  await s.clock.runFor(200); await bekle(300);
  console.log(`[${bolum}] oyun açıldı (${sure(t0)})`);

  // arayüzü gizle: yalnız oyun tuvali (ve mercek tuvali) görünür
  await s.addStyleTag({ content: 'body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important} canvas.gizli{visibility:hidden!important}' });
  // oyun tuvali ekranı kaplayandır (piksel boyutu değil: yavaş açılışta oyun çözünürlüğü düşer, başka tuval büyük kalır)
  await s.evaluate(() => { const alan = (c) => { const r = c.getBoundingClientRect(); return r.width * r.height; }; const t = [...document.querySelectorAll('canvas')].sort((a, b) => alan(b) - alan(a)); for (const c of t.slice(1)) c.classList.add('gizli'); });
  await s.evaluate(lensKur);
  await s.evaluate(kameraKur);

  await s.clock.pauseAt(new Date((await s.evaluate(() => Date.now())) + 5000));
  const kare = () => s.clock.runFor(1000 / FPS);
  const basili = new Set();
  const tus = async (kod, ac) => { if (ac && !basili.has(kod)) { await s.keyboard.down(kod); basili.add(kod); } else if (!ac && basili.has(kod)) { await s.keyboard.up(kod); basili.delete(kod); } };
  const konum = () => s.evaluate(() => {
    if (window.__oyun.kip === 'arazi') { const k = window.__arazi.konum(), r = window.__arazi.surus; return { ...k, l4: r.l4, patinaj: r.patinaj ?? 0, camur: r.camurYog ?? 0 }; }
    const r = window.__surus; return { x: r.x, z: r.z, yon: r.yon, hiz: Math.abs(r.hiz), patinaj: r.patinaj ?? 0, camur: r.camurYog ?? 0 };
  });

  // yerin yol çizgisi: 2 m'de bir yeniden örneklenir, gidiş yönüne çevrilir; araç 'geri' metre önce başlar
  const yolHazirla = async (Y) => {
    if (Y.serbest) return { yol: null, bas: { x: Y.serbest[0], z: Y.serbest[1], yon: Y.serbest[2] } };
    const ham = await s.evaluate(([x, z]) => window.__koyler.yolBul(x, z, 8)?.yol.n ?? null, Y.yol);
    if (!ham) throw new Error('yol bulunamadı: ' + Y.yol);
    let yol = [];
    for (let i = 1; i < ham.length; i++) {
      const [ax, az] = ham[i - 1], [bx, bz] = ham[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2));
      for (let k = 0; k < n; k++) yol.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
    }
    yol.push(ham[ham.length - 1]);
    const yakin = (p) => yol.reduce((en, q, i) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(yol[en][0] - p[0], yol[en][1] - p[1]) ? i : en), 0);
    let im = yakin(Y.yol);
    const geriN = Math.round((Y.geri ?? 0) / 2);
    if (Y.yukari) { // yokuşun alt ucundan başla
      const ys = await s.evaluate(([a, c]) => [window.__zemin.y(a[0], a[1]), window.__zemin.y(c[0], c[1])], [yol[Math.max(0, im - geriN)], yol[Math.min(yol.length - 1, im + geriN)]]);
      if (ys[1] < ys[0]) { yol = yol.reverse(); im = yol.length - 1 - im; }
    } else if (Y.yon != null) { // verilen yöne bakan taraf
      const j = Math.min(yol.length - 1, im + 3), k = Math.max(0, im - 3);
      if ((yol[j][0] - yol[k][0]) * Math.sin(Y.yon) + (yol[j][1] - yol[k][1]) * Math.cos(Y.yon) < 0) { yol = yol.reverse(); im = yol.length - 1 - im; }
    } else if (im - geriN < 0) { yol = yol.reverse(); im = yol.length - 1 - im; }
    const i0 = Math.max(0, Math.min(yol.length - 2, im - geriN));
    return { yol, i0, bas: { x: yol[i0][0], z: yol[i0][1], yon: Math.atan2(yol[i0 + 1][0] - yol[i0][0], yol[i0 + 1][1] - yol[i0][1]) } };
  };

  let Y = null, R = null, yi = 0;
  const surucu = async () => {
    const k = await konum();
    let hedef = R.bas.yon;
    if (R.yol) {
      let en = yi, enD = Infinity;
      for (let i = Math.max(0, yi - 5); i < Math.min(R.yol.length, yi + 40); i++) { const d = Math.hypot(R.yol[i][0] - k.x, R.yol[i][1] - k.z); if (d < enD) { enD = d; en = i; } }
      yi = en;
      const h = R.yol[Math.min(R.yol.length - 1, en + 5)];
      hedef = Math.atan2(h[0] - k.x, h[1] - k.z);
    }
    const fark = Math.atan2(Math.sin(hedef - k.yon), Math.cos(hedef - k.yon));
    await tus('KeyA', fark > 0.03); await tus('KeyD', fark < -0.03);
    await tus('KeyW', k.hiz < Y.hiz);
    return k;
  };
  const adim = async () => { const k = await surucu(); await kare(); return k; };
  const isinla = (Yy, b) => s.evaluate(([kip, arac, x, z, yon]) => {
    if (kip === 'arac') {
      if (arac && window.__araba?.tur !== arac) window.__garaj.aracUygula(arac);
      if (window.__oyun.kip !== 'arac') window.__oyun.koyGit('Karabulak', 'arac');
      window.__oyun.testGit(x, z, 'arac', yon);
    }
    else { if (window.__oyun.kip !== 'arazi') window.__oyun.koyGit('Karabulak', 'arazi'); window.__arazi.konumla(x, z, yon); window.__arazi.surus.l4 = false; }
  }, [Yy.kip, Yy.arac ?? null, b.x, b.z, b.yon]);
  // araç yerine: kar katmanı ve yol örtüsü ışınlanmadan sonra geç gelir (öteye gidip dönülür)
  const yerles = async (ad) => {
    for (const k of [...basili]) await tus(k, false);
    Y = YERLER[ad]; R = await yolHazirla(Y); yi = R.i0 ?? 0;
    await s.evaluate((yol) => { window.__hyol = yol; window.__hk = { tip: 'oyun' }; window.__lensCiz(-1); }, R.yol);
    await isinla(Y, R.bas); for (let i = 0; i < 90; i++) { await kare(); if (i % 30 === 29) await bekle(700); }
    await isinla(Y, { ...R.bas, x: R.bas.x + 300, z: R.bas.z + 300 }); for (let i = 0; i < 24; i++) await kare(); await bekle(500);
    await isinla(Y, R.bas); for (let i = 0; i < 45; i++) await kare(); await bekle(500);
    if (Y.kip === 'arazi') await s.evaluate((k) => window.__arazi.karAyarla?.(k), bolum === 'kis' ? 0.3 : 0); // gövdede biraz kar
    console.log(`  ${ad}: ${R.yol ? `yol ${R.yol.length * 2} m, başlangıç ${R.i0 * 2} m` : 'yolsuz'}`);
  };

  let sira = 0, simdiki = null;
  for (const C of cekimler) {
    if (C.yer !== simdiki) { simdiki = C.yer; await yerles(C.yer); }
    const t1 = Date.now(), N = Math.round(C.sure * FPS), cek = !SEC_CEKIM.length || SEC_CEKIM.includes(C.ad);
    if (C.kabin) for (let i = 0; i < 4; i++) { await s.keyboard.press('KeyC'); await s.clock.runFor(1000 / 60); } // Arka → … → Kabin
    await s.evaluate((K) => { window.__hk = K; window.__hu = 0; }, C.kam);
    for (let i = 0; i < (C.on ?? 0); i++) await adim();
    if (C.yakin) for (let i = 0; i < 20 * FPS; i++) { const k = await adim(); if (Math.hypot(k.x - Y.yol[0], k.z - Y.yol[1]) < C.yakin) break; }
    const mp4 = path.join(HAM, `${C.ad}.mp4`);
    const ff = VIDEO && cek ? spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', mp4], { stdio: ['pipe', 'inherit', 'inherit'] }) : null;
    const bitti = ff ? new Promise((c) => ff.on('close', c)) : Promise.resolve();
    const anlar = new Map([0.12, 0.5, 0.9].map((u, i) => [Math.round(u * (N - 1)), i]));
    const olaylar = new Map((C.olay ?? []).map(([u, t]) => [Math.round(u * (N - 1)), t]));
    const lensKare = C.lens != null ? Math.round(C.lens * (N - 1)) : null;
    const dosyalar = [], olc = [];
    for (let f = 0; f < N; f++) {
      if (olaylar.has(f)) await s.keyboard.press(olaylar.get(f));
      await s.evaluate(([u, t]) => { window.__hu = u; window.__lensCiz(t); }, [N > 1 ? f / (N - 1) : 1, lensKare == null ? -1 : (f - lensKare) / FPS]);
      const k = await adim();
      if (f % 15 === 0) olc.push(k);
      if (ff) { const r = await s.screenshot({ type: 'jpeg', quality: 94, timeout: 180000 }); if (!ff.stdin.write(r)) await new Promise((c) => ff.stdin.once('drain', c)); }
      else if (!VIDEO && cek && anlar.has(f)) { const d = path.join(HAM, `k-${C.ad}-${anlar.get(f)}.jpg`); await s.screenshot({ path: d, type: 'jpeg', quality: 88, timeout: 180000 }); dosyalar.push(d); }
    }
    if (ff) { ff.stdin.end(); await bitti; }
    await s.evaluate(() => window.__lensCiz(-1));
    if (C.kabin) { await s.keyboard.press('KeyC'); await s.evaluate(() => { window.__hk = { tip: 'oyun' }; }); await s.clock.runFor(1000 / 60); } // Kabin → Arka
    const hizlar = olc.map((k) => k.hiz.toFixed(1)).join(' '), pat = Math.max(...olc.map((k) => k.patinaj)).toFixed(2), cam = Math.max(...olc.map((k) => k.camur)).toFixed(2);
    const merkez = Y.yol ? ` · çamura ${Math.round(Math.hypot(olc.at(-1).x - Y.yol[0], olc.at(-1).z - Y.yol[1]))} m` : '';
    console.log(`✓ ${C.ad.padEnd(9)} ${C.sure} sn (${sure(t1)}) · hız ${hizlar} · patinaj en çok ${pat} · çamur ${cam}${merkez}${olc.at(-1).l4 ? ' · 4L' : ''}`);
    if (dosyalar.length) kareler.push({ C, dosyalar });
    sira++;
  }
  for (const k of [...basili]) await tus(k, false);
  await s.close();
}

try {
  for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  for (const bolum of Object.keys(BOLUMLER)) if (!SEC_BOLUM.length || SEC_BOLUM.includes(bolum)) await bolumCek(bolum);

  if (!VIDEO && kareler.length) { // senaryo sayfası: her satır bir çekim (baş, orta, son) + konuşma; önceki koşulardan kalan kareler de girer
    const MEV = { kis: 'Kış', yaz: 'Yaz', guz: 'Sonbahar' };
    let t = 0;
    const hepsi = CEKIMLER.map((C) => ({ C, dosyalar: [0, 1, 2].map((i) => path.join(HAM, `k-${C.ad}-${i}.jpg`)) })).filter((k) => k.dosyalar.every((d) => fs.existsSync(d)));
    const satir = hepsi.map(({ C, dosyalar }) => {
      const z0 = t; t += C.sure;
      const img = dosyalar.map((d) => `<img src="data:image/jpeg;base64,${fs.readFileSync(d).toString('base64')}">`).join('');
      return `<div class="s"><div class="y"><b>${C.ad}</b><span>${z0.toFixed(1)}–${t.toFixed(1)} sn · ${MEV[C.bolum]}</span><i>${C.ses}</i>${C.lens != null ? '<em>+ merceğe çamur (yalnız video)</em>' : ''}</div>${img}</div>`;
    }).join('');
    const p = await tarayici.newPage({ viewport: { width: 1180, height: 800 } });
    await p.setContent(`<html><body style="margin:0;background:#111;color:#eee;font:15px Segoe UI,sans-serif"><style>
      .s{display:flex;gap:6px;padding:6px;border-bottom:1px solid #333}.y{width:200px;display:flex;flex-direction:column;gap:6px;padding:6px}
      .y b{font-size:18px}.y span{color:#9ab}.y i{color:#fd8;font-size:16px}.y em{color:#f88;font-size:13px}img{width:300px;height:533px;object-fit:cover}</style>${satir}</body></html>`);
    const cikti = path.join(HAM, 'senaryo.jpg');
    await p.screenshot({ path: cikti, fullPage: true, type: 'jpeg', quality: 82 });
    await p.close();
    console.log('senaryo:', cikti, `(${t.toFixed(1)} sn)`);
  }
} catch (e) {
  console.log('HATA', e.stack?.split('\n').slice(0, 3).join(' | ')); hata++;
} finally {
  await tarayici?.close();
  sunucu.kill();
}
console.log(hata ? `TOPLAM: ${hata} hata` : 'TOPLAM: hata yok');
process.exit(hata ? 1 : 0);
