// Instagram hikâyesi "Karda 4x4": iki bölüm, art arda kameralardan. 1) kışlık orman yolunda sürüş (av sahası, Yiğityatağı),
// 2) el değmemiş karlı düzlükte Ağrı Dağı'na doğru sürüş (arkada teker izleri).
// Oyun sahte saatle kare kare ilerletilir (Playwright clock): yavaş makinede de video akıcıdır, oyun çözünürlüğü düşürmez.
// Kamera __arazi.kamera ile yönetilir (ornek.js'e kanca gerekmez, ana dalda çalışır). Ses yok: şarkı Instagram'da eklenir.
//
//   node araclar/hikaye-4x4-cek.mjs --kareler   her çekimden üç kare, tek sayfada → ciktilar/hikaye-4x4/kareler.png
//   node araclar/hikaye-4x4-cek.mjs --video     çekimler ve birleşik video → tanitim/video/cikti/kar-4x4/kar-4x4-hikaye.mp4
//   --hiz 10    sürüş hızı (m/sn)      --boyut 1080x1920      --cekim on,arka   yalnız bu çekimler yenilenir (sürüş yine baştan)
//   --birlestir yalnız eldeki çekimleri yeniden birleştirir
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = 8137, FPS = 30;
const arg = (ad, v) => { const i = process.argv.indexOf(ad); return i < 0 ? v : process.argv[i + 1]; };
const VIDEO = process.argv.includes('--video');
const [W, H] = arg('--boyut', VIDEO ? '1080x1920' : '540x960').split('x').map(Number);
const HIZ = Number(arg('--hiz', 10));
const SECILEN = (arg('--cekim', '') ?? '').split(',').filter(Boolean);
const KOY = 'Karabulak';
const ORMAN = [10617.7, 11112.6, -0.33];  // orman içi toprak yol (kis-4x4-goruntu.mjs 'orman-yol'); araç yolu izler
// karlı düzlük (kis-4x4-goruntu.mjs 'gok-dag' noktasının 190 m ötesi): araç Ağrı Dağı'ndan bize doğru gelir, yönünü korur;
// öndeki kamera araca bakınca izler arkada dağa doğru uzanır
const DUZLUK = [-5688, -17002, 1.72 - Math.PI];
const HAM = path.join(KOK, 'ciktilar', 'hikaye-4x4'), SON = path.join(KOK, 'tanitim', 'video', 'cikti', 'kar-4x4');
fs.mkdirSync(HAM, { recursive: true }); fs.mkdirSync(SON, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sure = (t0) => ((Date.now() - t0) / 1000).toFixed(1) + ' sn';

// Çekimler (sırayla; yer değişince araç oraya ışınlanır ve yeniden hızlanır). kam: araca göre [sağ, yerden yukarı, ileri] metre
// (yalnız yön izlenir: gövde sallansa da ufuk düz kalır); bas → son arasında yumuşak geçer, bak / bakSon bakış noktası.
// tip 'oyun': oyunun kendi kamerası (kabin: C ile Kabin); on: çekimden önce çekilmeyen kare sayısı (takip kamerası araca
// oturur, gösterge yenilenir). yolda: [baş, son] kamera aracın önünde, yol çizgisinin üstünde bu kadar metre ileride durur
// (virajda yol kenarındaki kar yığınının üstüne taşmaz; yığın kameranın dibinde kocaman köşeli parçalar gibi görünüyordu).
const CEKIMLER = [
  { ad: 'on', yer: 'orman', sure: 3.0, kam: { yolda: [12.5, 11], bas: [0, 0.95, 0], son: [0, 1.1, 0], bak: [0, 1.0, 0], fov: 42 } },
  // teker: kamera yolun içinde kalır (yana en çok ~2 m): daha dışarıda yol kenarındaki çamların içinden geçiyordu
  { ad: 'teker', yer: 'orman', sure: 2.5, kam: { bas: [2.1, 1.1, 5.2], son: [2.0, 1.15, 4.6], bak: [0.8, 0.6, 1.2], fov: 52, yay: 8 } },
  { ad: 'arka', yer: 'orman', sure: 3.0, on: 30, kam: { tip: 'oyun', fov: 46 } },
  { ad: 'kabin', yer: 'orman', sure: 3.0, on: 12, kabin: true, kam: { tip: 'oyun', fov: 88 } },
  { ad: 'orman-ust', yer: 'orman', sure: 3.0, kam: { bas: [0, 5.5, -9], son: [0, 16, -24], bak: [0, 1.5, 6], bakSon: [0, 1.5, 13], fov: 55 } },
  // düzlük: araç el değmemiş karı yarar; uzun odak (dar görüş açısı) dağı büyütür
  { ad: 'kar-on', yer: 'duzluk', sure: 3.0, kam: { bas: [1.0, 0.6, 19], son: [0.6, 0.7, 15.5], bak: [0, 2.4, 0], fov: 26 } }, // önden, alçaktan, uzun odak: dağ aracın tam arkasında yükselir
  { ad: 'iz', yer: 'duzluk', sure: 4.0, kam: { bas: [0.85, 0.9, -9], son: [0.85, 1.4, -16], bak: [0, 1.1, 2], fov: 38 } },    // arkadan, teker izinin üstünden
  { ad: 'ust', yer: 'duzluk', sure: 4.5, kam: { bas: [0.8, 2.0, 11], son: [0, 8, 24], bak: [0, 1.2, 0], bakSon: [0, 1, -34], fov: 40 } }, // önden yükselir: araç, izler, dağ
];

const birlestir = () => { // birleşik video: sert kesmeler, sonda kısa kararma, sessiz ses izi
  const T = CEKIMLER.reduce((t, c) => t + c.sure, 0), cikti = path.join(SON, 'kar-4x4-hikaye.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...CEKIMLER.flatMap((c) => ['-i', path.join(HAM, `${c.ad}.mp4`)]), '-f', 'lavfi', '-t', String(T), '-i', 'anullsrc=r=44100:cl=stereo',
    '-filter_complex', `${CEKIMLER.map((_, i) => `[${i}:v]`).join('')}concat=n=${CEKIMLER.length}:v=1:a=0,fade=t=out:st=${(T - 0.35).toFixed(2)}:d=0.35[v]`,
    '-map', '[v]', '-map', `${CEKIMLER.length}:a`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-pix_fmt', 'yuv420p', '-r', String(FPS),
    '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', cikti]);
  console.log(`video: ${cikti} (${T} sn, ${(fs.statSync(cikti).size / 1e6).toFixed(1)} MB)`);
};
if (process.argv.includes('--birlestir')) { birlestir(); process.exit(0); }

const { chromium } = await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href);
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let tarayici, hata = 0;
try {
  for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tarayici = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] });
  const s = await tarayici.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  s.on('pageerror', (e) => { hata++; console.log('  ! pageerror', e.message.slice(0, 200)); });
  s.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/404|favicon/.test(t)) console.log('  ·', t.slice(0, 160)); });

  await s.clock.install({ time: new Date() });
  const t0 = Date.now();
  await s.goto(`http://localhost:${PORT}/?mevsim=kis&saat=13&kalite=yuksek&ertelesiz`);
  await s.waitForFunction(() => window.__oyun && window.__arazi, null, { timeout: 180000 });
  await bekle(800);
  const b = s.locator('button', { hasText: /Başla|Oyna|Devam/ }).first();
  if (await b.count()) await b.click({ timeout: 8000, force: true }).catch(() => s.keyboard.press('Enter')); else await s.keyboard.press('Enter');
  await bekle(1000);
  await s.evaluate(() => window.__oyun.koyYukle?.());
  await s.evaluate((ad) => { window.__oyun.koyGit(ad, 'arazi'); }, KOY);
  await bekle(3500);
  await s.evaluate(() => { window.__avaCik(); }); // av sahası (orman) ilk "Ava çık"ta kurulur; sonra 4x4'e dönülür
  await bekle(6000);
  await s.evaluate((ad) => { window.__oyun.koyGit(ad, 'arazi'); }, KOY);
  await bekle(2500);
  console.log(`oyun açıldı (${sure(t0)}) · orman: ${await s.evaluate(() => `${window.__av?.agacSayisi} ağaç`)}`);

  // orman yolu: çizgi 2 m'de bir yeniden örneklenir, gidiş yönüne çevrilir
  const ham = await s.evaluate(([x, z]) => window.__koyler.yolBul(x, z, 8)?.yol.n ?? null, ORMAN);
  if (!ham) throw new Error('orman yolu bulunamadı');
  const yol = [];
  for (let i = 1; i < ham.length; i++) {
    const [ax, az] = ham[i - 1], [bx, bz] = ham[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2));
    for (let k = 0; k < n; k++) yol.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  yol.push(ham[ham.length - 1]);
  const yakin = (p) => yol.reduce((en, q, i) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(yol[en][0] - p[0], yol[en][1] - p[1]) ? i : en), 0);
  { const i = yakin(ORMAN), j = Math.min(yol.length - 1, i + 3), k = Math.max(0, i - 3);
    if ((yol[j][0] - yol[k][0]) * Math.sin(ORMAN[2]) + (yol[j][1] - yol[k][1]) * Math.cos(ORMAN[2]) < 0) yol.reverse(); }
  const i0 = Math.min(yol.length - 2, yakin(ORMAN));
  const YERLER = {
    orman: { x: yol[i0][0], z: yol[i0][1], yon: Math.atan2(yol[i0 + 1][0] - yol[i0][0], yol[i0 + 1][1] - yol[i0][1]), yol: true },
    duzluk: { x: DUZLUK[0], z: DUZLUK[1], yon: DUZLUK[2] },
  };
  console.log(`orman yolu ${(yol.length * 2).toFixed(0)} m · başlangıç ${i0 * 2} m · önde ${(yol.length - i0) * 2} m`);

  // arayüzü gizle: yalnız oyun tuvali görünür
  await s.addStyleTag({ content: 'body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important} canvas.gizli{visibility:hidden!important}' });
  await s.evaluate(() => {
    const t = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height);
    for (const c of t.slice(1)) c.classList.add('gizli');
  });

  // kamera: __hk (çekimin kam ayarı) ve __hu (0..1) ile her karede yerleşir
  await s.evaluate((yol) => {
    const a = window.__arazi, oyunKam = a.kamera, D = { yon: null, y: 0, i: 0, p: null };
    const aci = (x) => Math.atan2(Math.sin(x), Math.cos(x));
    // yol çizgisi: aracın yol üstündeki kesirli sırası ve sıradan nokta
    const yolSira = (x, z) => {
      let en = D.i, enD = Infinity;
      for (let i = Math.max(0, D.i - 6); i < Math.min(yol.length, D.i + 60); i++) { const d = Math.hypot(yol[i][0] - x, yol[i][1] - z); if (d < enD) { enD = d; en = i; } }
      if (enD > 40) { en = 0; enD = Infinity; for (let i = 0; i < yol.length; i++) { const d = Math.hypot(yol[i][0] - x, yol[i][1] - z); if (d < enD) { enD = d; en = i; } } }
      D.i = en;
      const j = Math.min(yol.length - 2, Math.max(0, en - 1)); let iyi = en, iyiD = Infinity;
      for (const k of [j, Math.min(yol.length - 2, j + 1)]) {
        const [ax, az] = yol[k], [bx, bz] = yol[k + 1], ex = bx - ax, ez = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
        const d = Math.hypot(ax + ex * t - x, az + ez * t - z); if (d < iyiD) { iyiD = d; iyi = k + t; }
      }
      return iyi;
    };
    const yolNokta = (f) => { const i = Math.min(yol.length - 2, Math.max(0, Math.floor(f))), t = Math.min(1, Math.max(0, f - i)); return [yol[i][0] + (yol[i + 1][0] - yol[i][0]) * t, yol[i][1] + (yol[i + 1][1] - yol[i][1]) * t]; };
    window.__hk = null; window.__hu = 0;
    a.kamera = (c, dt) => {
      const K = window.__hk, kam = c.kamera, sr = a.surus, g = a.model.grup;
      const fov = (f) => { if (f && Math.abs(kam.fov - f) > 0.01) { kam.fov = f; kam.updateProjectionMatrix(); } };
      if (D.K !== K) { D.K = K; D.yon = null; D.p = null; }
      if (!K || K.tip === 'oyun') { oyunKam(c, dt); fov(K?.fov); D.yon = null; return; }
      a.model.icGorunum(false);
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
      if (K.yolda) { // yol çizgisinin üstünde, aracın önünde; çizginin köşeleri yumuşatılır
        const q = yolNokta(yolSira(gx, gz) + (K.yolda[0] + (K.yolda[1] - K.yolda[0]) * u) / 2);
        if (!D.p) D.p = q; else { const k = 1 - Math.exp(-dt * 6); D.p = [D.p[0] + (q[0] - D.p[0]) * k, D.p[1] + (q[1] - D.p[1]) * k]; }
        P[0] = D.p[0]; P[2] = D.p[1];
      }
      P[1] = Math.max(P[1], yerY(P[0], P[2]) + 0.35);
      kam.position.set(P[0], P[1], P[2]); kam.up.set(0, 1, 0); kam.lookAt(B[0], B[1], B[2]);
      fov(K.fov ?? 55);
    };
  }, yol);

  // saati durdur: bundan sonra oyun yalnız bizim ilerlettiğimiz kadar ilerler
  await s.clock.pauseAt(new Date((await s.evaluate(() => Date.now())) + 5000));
  const kare = () => s.clock.runFor(1000 / FPS);
  const basili = new Set();
  const tus = async (kod, ac) => { if (ac && !basili.has(kod)) { await s.keyboard.down(kod); basili.add(kod); } else if (!ac && basili.has(kod)) { await s.keyboard.up(kod); basili.delete(kod); } };
  // sürücü: A yönü artırır (sola), D azaltır (sağa). Ormanda hedef yolda 10 m ilerideki nokta, düzlükte sabit yön.
  let yi = i0, enSapma = 0, yer = null;
  const surucu = async () => {
    const k = await s.evaluate(() => window.__arazi.konum());
    let hedef = yer.yon;
    if (yer.yol) {
      let en = yi, enD = Infinity;
      for (let i = Math.max(0, yi - 5); i < Math.min(yol.length, yi + 40); i++) { const d = Math.hypot(yol[i][0] - k.x, yol[i][1] - k.z); if (d < enD) { enD = d; en = i; } }
      yi = en; enSapma = Math.max(enSapma, enD);
      const h = yol[Math.min(yol.length - 1, en + 5)];
      hedef = Math.atan2(h[0] - k.x, h[1] - k.z);
    }
    const fark = Math.atan2(Math.sin(hedef - k.yon), Math.cos(hedef - k.yon));
    await tus('KeyA', fark > 0.03); await tus('KeyD', fark < -0.03);
    await tus('KeyW', k.hiz < HIZ);
    return k;
  };
  const adim = async () => { const k = await surucu(); await kare(); return k; };
  const konumla = (x, z, yon) => s.evaluate(([x, z, yon]) => { window.__arazi.konumla(x, z, yon); }, [x, z, yon]);
  // araç yerine: kar katmanı ve yol örtüsü ışınlanmadan sonra geç gelir (öteye gidip dönülür); sonra 5 sn hızlanır
  // (gölgelendiriciler derlenir, kar izi oluşur). Saat durmuşken eşzamansız yüklemeler için araya gerçek bekleme konur.
  const yerles = async (Y) => {
    for (const k of [...basili]) await tus(k, false);
    yer = Y; yi = i0;
    await s.evaluate(() => { window.__hk = { tip: 'oyun' }; window.__arazi.karAyarla(0.3); }); // gövdede biraz kar
    await konumla(Y.x, Y.z, Y.yon); for (let i = 0; i < 90; i++) { await kare(); if (i % 30 === 29) await bekle(700); }
    await konumla(Y.x + 300, Y.z + 300, Y.yon); for (let i = 0; i < 24; i++) await kare(); await bekle(500);
    await konumla(Y.x, Y.z, Y.yon); for (let i = 0; i < 45; i++) await kare(); await bekle(500);
    for (let i = 0; i < 5 * FPS; i++) await adim();
    const k = await s.evaluate(() => { const a = window.__arazi, k = a.konum(); return { hiz: k.hiz, govde: k.y - (window.__zemin?.y?.(k.x, k.z) ?? NaN) }; });
    console.log(`${Y.yol ? 'orman' : 'düzlük'}: hız ${k.hiz.toFixed(1)} m/sn · gövde yerden ${k.govde.toFixed(2)} m${Y.yol ? ` · yoldan sapma en çok ${enSapma.toFixed(2)} m` : ''}`);
  };

  let sira = 0, simdiki = null;
  for (const C of CEKIMLER) {
    if (C.yer !== simdiki) { simdiki = C.yer; await yerles(YERLER[C.yer]); }
    const t1 = Date.now(), N = Math.round(C.sure * FPS), cek = !SECILEN.length || SECILEN.includes(C.ad);
    if (C.kabin) for (let i = 0; i < 4; i++) { await s.keyboard.press('KeyC'); await s.clock.runFor(1000 / 60); } // Arka → Yakın → Geniş → Yüksek → Kabin
    await s.evaluate((K) => { window.__hk = K; window.__hu = 0; }, C.kam);
    for (let i = 0; i < (C.on ?? 0); i++) await adim();
    enSapma = 0;
    const mp4 = path.join(HAM, `${C.ad}.mp4`);
    const ff = VIDEO && cek ? spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', mp4], { stdio: ['pipe', 'inherit', 'inherit'] }) : null;
    const bitti = ff ? new Promise((c) => ff.on('close', c)) : Promise.resolve();
    const anlar = new Map([0.12, 0.5, 0.9].map((u, i) => [Math.round(u * (N - 1)), i]));
    for (let f = 0; f < N; f++) {
      await s.evaluate((u) => { window.__hu = u; }, N > 1 ? f / (N - 1) : 1);
      await adim();
      if (ff) { const r = await s.screenshot({ type: 'jpeg', quality: 94, timeout: 180000 }); if (!ff.stdin.write(r)) await new Promise((c) => ff.stdin.once('drain', c)); }
      else if (!VIDEO && cek && anlar.has(f)) await s.screenshot({ path: path.join(HAM, `k-${String(anlar.get(f) * CEKIMLER.length + sira + 1).padStart(2, '0')}.png`), timeout: 180000 });
    }
    if (ff) { ff.stdin.end(); await bitti; }
    if (C.kabin) { await s.keyboard.press('KeyC'); await s.evaluate(() => { window.__hk = { tip: 'oyun' }; }); await s.clock.runFor(1000 / 60); } // Kabin → Arka (iç görünüm kapanır)
    const k = await s.evaluate(() => window.__arazi.konum());
    console.log(`✓ ${C.ad.padEnd(9)} ${C.sure} sn (${sure(t1)}) · hız ${k.hiz.toFixed(1)} m/sn${yer.yol ? ` · sapma en çok ${enSapma.toFixed(2)} m · yol ${yi * 2} m` : ` · x ${k.x.toFixed(0)} z ${k.z.toFixed(0)}`}`);
    sira++;
  }
  for (const k of [...basili]) await tus(k, false);
  await tarayici.close(); tarayici = null;

  if (!VIDEO) { // her sütun bir çekim; üç satır: baş, orta, son
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(HAM, 'k-%02d.png'), '-vf', `scale=216:384,tile=${CEKIMLER.length}x3`, '-frames:v', '1', path.join(HAM, 'kareler.png')]);
    console.log('kareler:', path.join(HAM, 'kareler.png'));
  } else birlestir(); // yalnız seçilen çekimler yenilendiyse öbürleri eldeki dosyalardan
} catch (e) {
  console.log('HATA', e.message); hata++;
} finally {
  await tarayici?.close();
  sunucu.kill();
}
console.log(hata ? `TOPLAM: ${hata} hata` : 'TOPLAM: hata yok');
process.exit(hata ? 1 : 0);
