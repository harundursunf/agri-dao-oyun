// Tanıtım videosu çekimi: oyun sahte saatle kare kare ilerletilir (Playwright clock), sahneler betikle çekilir.
// Kamera, ornek.js'deki window.__sinemaKam kancasıyla yönetilir (yalnız tanitim dalında); araç sürerken de çalışır.
// Sahte saat: her kare sabit süre ilerler (yavaş makinede de video akıcı), oyun kendini hızlı sanır ve çözünürlüğü düşürmez.
// Tarih haziran: hava.js mevsimi tarihten alır (aralıkta her yer kar olurdu).
//
//   --kareler            her sahneden bir kare (senaryo onayı)  → ciktilar/tanitim/kareler/<sahne>.png
//   --video              sahne videoları (30 kare/sn)           → ciktilar/tanitim/video/<sahne>.mp4 ve <sahne>-son.png
//   --sahne a,b          yalnız bu sahneler
//   --boyut 1080x1920    görüntü boyutu (dikey 9:16; --kareler için varsayılan 540x960)
// Bu bilgisayarda (Edge, ekran kartı): YEREL=1 node araclar/tanitim-cek.mjs --video
// Sunucuda (yazılım WebGL, kare başına ~1-3 sn): node araclar/uzak.mjs "npm i --no-save playwright@1 && npx playwright install --with-deps chromium && node araclar/tanitim-cek.mjs --kareler" --dal tanitim
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), PORT = 8097, FPS = 30;
const YEREL = process.env.YEREL === '1';
const arg = (ad, v) => { const i = process.argv.indexOf(ad); return i < 0 ? v : process.argv[i + 1]; };
const VIDEO = process.argv.includes('--video'), KARELER = !VIDEO;
const [W, H] = arg('--boyut', VIDEO ? '1080x1920' : '540x960').split('x').map(Number);
const SECILEN = arg('--sahne', '')?.split(',').filter(Boolean);
const ANLAR = (arg('--anlar', '') ?? '').split(',').filter(Boolean).map(Number); // --kareler ile: sahnenin bu anlarından (0..1) kare
const CIK = path.join(KOK, 'ciktilar', 'tanitim', VIDEO ? 'video' : 'kareler'); fs.mkdirSync(CIK, { recursive: true });
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sure = (t0) => ((Date.now() - t0) / 1000).toFixed(1) + ' sn';

// ---- Yerler (ornek/veri'den hesaplandı) ----
const yon = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const ara = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const CADDE = [[-3139, -2254], [-3820, -2751]];  // Belediye önünden geçen 843 m düz ana cadde, iki yanı bina
const D100 = [[12144, 6719], [20941, 11626]];     // Doğubayazıt–Gürbulak yolu, 10 km düz
const SARAY = [0, 0], BELEDIYE = [-3806, -2716], DOSTALI = [6060, 2594], ZIRVE = [14603, -20135];
const DAG_YON = [0.587, -0.81];                    // saraydan Ağrı Dağı zirvesine birim yön
// Dostali'ye giden çamurlu toprak yol (koyler.json, 456 m)
const KOY_YOLU = [[6262, 2208], [6260, 2216], [6263, 2234], [6259, 2251], [6239, 2277], [6229, 2301], [6209, 2326], [6189, 2337], [6167, 2355], [6159, 2364],
  [6155, 2387], [6144, 2412], [6131, 2427], [6107, 2446], [6076, 2428], [6065, 2433], [6073, 2455], [6067, 2488], [6068, 2540]];
const RENK = '#a3121a', PLAKA = '04 AGR 04'; // afişteki gibi: koyu kırmızı, 04 AGR 04

// ---- Sahneler ----
// kam.tip 'arac': konumlar araca göre [ileri, yukarı, sağ] metre; 'sabit': dünya [x, zemin + y, z] (bakKam: bakış y'si kameraya göre).
// bas → son: sahne boyunca kamera akar (yumuşak hızlanıp yavaşlar). surus: gaz (W), oncedenKare (çekimden önce gaza basılan kare), yol (otopilot).
const SANTIYE = [7900, -13000], SANTIYE_DAG = [0.685, -0.729]; // şantiye merkezi ve oradan Ağrı Dağı'na yön
const BALON = [-2400, -2200];
const DAG_YOLU = [[11204, 5461], [10520, 1717]]; // Gürbulak yolunun kuzeye dönen 3,8 km düz bölümü: Ağrı Dağı'na doğru
// gece: araba caddede bize doğru gelir; kamera önünde, yol ortasında, yerde sabit
const GECE_YON = yon(...CADDE), GECE_BAS = ara(...CADDE, 0.25);
const GECE_KAM = [GECE_BAS[0] + Math.sin(GECE_YON) * 38 + Math.cos(GECE_YON) * 1.6, GECE_BAS[1] + Math.cos(GECE_YON) * 38 - Math.sin(GECE_YON) * 1.6]; // araba 25 m yol alır, ~12 m kala biter
// ---- Kafe Reels'i (2026-12-17): Seyir Teras Kafe'de (sarayın karşısındaki yamaç) gün batımı. Kırmızı araba kafenin girişine
// burnu saraya dönük park etmiş; adam terasın çitinde saraya bakıp düşünür, döner, arabaya yürür, araba yokuştan iner.
// Kafe çerçevesi (ornek/saray-cevre-veri.js): u uzun eksen, v saraya doğru. 'taban': yükseklikler terasın kotuna göre.
const KO = [110, 149], KU = [0.974, -0.225], KV = [-0.225, -0.974];
const KD = (u, v) => [KO[0] + u * KU[0] + v * KV[0], KO[1] + u * KU[1] + v * KV[1]];
const KAFE_YON = Math.atan2(KV[0], KV[1]), KAFE_YAN = Math.atan2(KU[0], KU[1]);
const SARAY_BAK = [15, 5];                                  // sarayın kubbe ve minare yanı (bakış)
const ADAM = KD(-2.8, 8.55), ADAM_YON = yon(KD(-2.8, 8.55), SARAY_BAK); // terasın ön çitinde, iki ağacın arasında
const AD = (ileri, sag) => [ADAM[0] + Math.sin(ADAM_YON) * ileri - Math.cos(ADAM_YON) * sag, ADAM[1] + Math.cos(ADAM_YON) * ileri + Math.sin(ADAM_YON) * sag];
const PARK = [...KD(0, -3.6), KAFE_YON];                    // terasın girişinde (köşkün önü), burnu saraya
const PARK_YON = yon(PARK, SARAY_BAK);                      // arabadan saraya
const PK = (ileri, sag) => [PARK[0] + Math.sin(PARK_YON) * ileri - Math.cos(PARK_YON) * sag, PARK[1] + Math.cos(PARK_YON) * ileri + Math.sin(PARK_YON) * sag]; // arabadan saraya doğru çizgi
const KAFE_YOLU = [[105.7, 161], [102.7, 161.4], [99.8, 161.9], [96.8, 162.3], [94, 162.8], [91.1, 163.4], [88.2, 164.1], [85.9, 164.8], [83.2, 166.2],
  [80.6, 167.8], [79.2, 168.6], [77.2, 170.8], [75.2, 173.1], [73.2, 175.3], [71.2, 177.5], [69.1, 179.8], [67.1, 182.2], [65.2, 184.5], [63.2, 186.8],
  [61.3, 189.1], [59.3, 191.6], [57.2, 194.1], [55.3, 196.4], [53.4, 198.8], [51.4, 201]]; // kafeden inen yol: asfaltın ortası, 3 m'de bir (yol 3,5–4 m: seyrek noktada otopilot virajı kesip duvara sürtüyordu)
const XYZ = (p, h) => [p[0], h, p[1]];
const KAFE_ORTAK = { trafikYok: true, saat: Number(process.env.KAFE_SAAT ?? 18.9), hava: 'acik', arac: 'luks' };
const KAFE_SAHNELERI = [
  // 1) açılış: sarayın üstünde dar plan, geri ve yukarı çekilir: omzunun üstünden adam belirir (sırtı dönük, düşünceli)
  { id: 'kAcilis', ...KAFE_ORTAK, kolBagli: true, sure: 4.5, park: PARK, yaya: [...ADAM, ADAM_YON],
    kam: { tip: 'sabit', taban: KO, bas: { poz: XYZ(AD(-0.9, 0.6), 1.72), bak: XYZ(SARAY_BAK, -12), fov: 26 },
      son: { poz: XYZ(AD(-4.2, 0.45), 2.4), bak: XYZ(SARAY_BAK, -12), fov: 44 } } },
  // poz denemesi (videoda yok): önden ve çaprazdan yakın plan
  { id: 'kPoz', ...KAFE_ORTAK, kolBagli: true, sure: 1, park: PARK, yaya: [...ADAM, ADAM_YON],
    kam: { tip: 'sabit', taban: KO, bas: { poz: XYZ(AD(2.3, 0.2), 1.5), bak: XYZ(ADAM, 1.25), fov: 34 }, son: { poz: XYZ(AD(2.3, 0.2), 1.5), bak: XYZ(ADAM, 1.25), fov: 34 } } },
  { id: 'kPoz2', ...KAFE_ORTAK, kolBagli: true, sure: 1, park: PARK, yaya: [...ADAM, ADAM_YON],
    kam: { tip: 'sabit', taban: KO, bas: { poz: XYZ(AD(1.2, -1.9), 1.6), bak: XYZ(ADAM, 1.2), fov: 34 }, son: { poz: XYZ(AD(1.2, -1.9), 1.6), bak: XYZ(ADAM, 1.2), fov: 34 } } },
  // 2) havadan, arabanın arkasından: terasın girişinde park etmiş kırmızı araba, çitte adam, ileride saray
  { id: 'kKus', ...KAFE_ORTAK, kolBagli: true, sure: 3.5, park: PARK, yaya: [...ADAM, ADAM_YON],
    kam: { tip: 'sabit', taban: KO, bas: { poz: XYZ(PK(-22, 0.8), 20), bak: XYZ(PK(48, -1), -10), fov: 50 },
      son: { poz: XYZ(PK(-15, 0.6), 13), bak: XYZ(PK(48, -1), -10), fov: 50 } } },
  // 3) arkasından: son bir kez bakar, döner, kameranın yanından geçip arabaya yürür (kamera hafifçe onu izler)
  { id: 'kDon', ...KAFE_ORTAK, kolBagli: true, sure: 4.0, park: PARK, yaya: [...ADAM, ADAM_YON],
    yuru: { bas: 0.3, hiz: 1.45, donus: 3.5, yol: [KD(-1.7, 8.05), KD(-0.6, 7.45), KD(0.3, 7.7), KD(2.2, 7.75), KD(4.6, 7.72)] }, // çit boyunca sağa: kadrajdan çıkar
    kam: { tip: 'sabit', taban: KO, bas: { poz: XYZ(AD(-3.6, 0.1), 1.72), bak: XYZ(SARAY_BAK, -12), fov: 50 },
      son: { poz: XYZ(AD(-3.4, 0.1), 1.72), bak: XYZ(SARAY_BAK, -12), fov: 50 } } },
  // 4) arabanın arkasından, alçaktan (04 plaka): adam terastan arabanın önünü dolaşıp sürücü kapısına gelir
  { id: 'kKapi', ...KAFE_ORTAK, sure: 5.5, park: PARK, yaya: [...KD(1.6, 1.4), yon(KD(1.6, 1.4), KD(1.0, -0.2))],
    yuru: { bas: 0, hiz: 1.45, donus: 4, bak: KAFE_YAN, yol: [KD(1.0, -0.1), KD(-1.55, -0.6), KD(-1.65, -2.9)] }, // arabanın burnundan dışarıdan dolanır
    kam: { tip: 'sabit', taban: KO, bas: { poz: XYZ(KD(-2.4, -8.6), 2.0), bak: XYZ(KD(-0.6, -0.5), 1.0), fov: 46 },
      son: { poz: XYZ(KD(-2.2, -8.0), 1.9), bak: XYZ(KD(-0.8, -1.0), 1.0), fov: 46 } } },
  // 5) araba yokuştan iner: kamera önünde, alçakta, arabayla birlikte geri geri gider (arkada kafe)
  { id: 'kKalk', ...KAFE_ORTAK, sure: 3.0, git: [...ara(KAFE_YOLU[0], KAFE_YOLU[1], 0.15), yon(KAFE_YOLU[0], KAFE_YOLU[1])],
    surus: { gaz: true, oncedenKare: 20, hizSinir: 28, yol: KAFE_YOLU, ileri: 7, esik: 0.03 },
    kam: { tip: 'arac', bas: { poz: [6.5, 0.75, -0.6], bak: [0, 0.55, 0], fov: 42 }, son: { poz: [9, 1.1, 0.8], bak: [0, 0.6, 0], fov: 42 } } },
  // 6) kapanış: kamera yolda arabanın ardından yükselir, kafenin üstünden saraya döner (gün batımında geniş plan)
  { id: 'kSon', ...KAFE_ORTAK, sure: 7.0, git: [...ara(KAFE_YOLU[0], KAFE_YOLU[1], 0.15), yon(KAFE_YOLU[0], KAFE_YOLU[1])],
    surus: { gaz: true, oncedenKare: 20, hizSinir: 22, yol: KAFE_YOLU, ileri: 7, esik: 0.03 },
    kam: { tip: 'sabit', taban: KO, akici: true, bas: { poz: [105.5, 3.5, 161.6], bak: [88, -3, 164.5], fov: 50 }, son: { poz: [106.6, 31.5, 151.2], bak: [15, -16, 5], fov: 49 },
      kareler: [{ t: 0, poz: [105.5, 3.5, 161.6], bak: [88, -3, 164.5], fov: 50, arac: 0.6 }, { t: 0.43, poz: [103, 13, 159.5], bak: [82, -7, 167], fov: 52, arac: 1 },
        { t: 0.86, poz: [106, 30, 152], bak: [15, -16, 5], fov: 50, arac: 0 }, { t: 1, poz: [106.6, 31.5, 151.2], bak: [15, -16, 5], fov: 49, arac: 0 }] } },
];

// ---- 2. Reels "Rota: Starbucks Doğubayazıt" (2026-12-17): ilk videodan sonra eklenenler (motor, kokpit, saray içi, zindan),
// Iğdır yolu ve büfede Apo'nun öğüdü. Yerel çerçeveler oyundan okunur (T: saray dunyaya/yAvlu, büfe CAY_OCAGI), açılıştan sonra kurulur.
// Büfe yereli: +z yola (batı), −x kuzey (Iğdır), +x güney; cephe z = 0, yol ekseni z = 14, doğu şeridi z = 11,8.
const SB_RENK = '#0b0b0d'; // Hiper Sport'un kendi rengi: siyah (kullanıcı: "o siyah motoru sür")
// Apo sohbeti: cümle seslerinin zarfı (1/30 sn RMS, konusma.js sesSiddeti ölçeğinde): sahte saatte baş sallama sesle uyuşsun
const ZARF = {};
for (const id of ['sus', 'o15', 'a23', 'a31b', 'a31c', 'a31', 'o14', 'a32']) {
  const f = path.join(KOK, 'ornek', 'ses', 'konusma', 'cay-ocagi', `${id}.mp3`);
  if (!fs.existsSync(f)) continue;
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], { maxBuffer: 1 << 26 });
  const n = pcm.length / 2, adim = 8000 / 30, v = [];
  for (let k = 0; (k + 1) * adim <= n; k++) {
    let t = 0; const a = Math.floor(k * adim), b = Math.floor((k + 1) * adim);
    for (let j = a; j < b; j++) { const x = pcm.readInt16LE(j * 2) / 32768; t += x * x; }
    v.push(Math.round(Math.min(1, Math.sqrt(t / (b - a)) * 5) * 1000) / 1000);
  }
  ZARF[id] = v;
}
const sbSahneleri = (T) => {
  const so = T.saray.o, sx = [T.saray.ex[0] - so[0], T.saray.ex[1] - so[1]], sz = [T.saray.ez[0] - so[0], T.saray.ez[1] - so[1]];
  const SY = (lx, lz) => [so[0] + lx * sx[0] + lz * sz[0], so[1] + lx * sx[1] + lz * sz[1]];  // saray yereli → dünya [x, z]
  const SP = (lx, ly, lz) => { const [x, z] = SY(lx, lz); return [x, ly, z]; };              // y: avlu kotuna göre (tabanY)
  const b = T.bufe, cs = Math.cos(b.yon), sn = Math.sin(b.yon);
  const BY = (lx, lz) => [b.x + lx * cs + lz * sn, b.z - lx * sn + lz * cs];                  // büfe yereli → dünya [x, z]
  const BP = (lx, ly, lz) => { const [x, z] = BY(lx, lz); return [x, ly, z]; };              // y: büfenin zeminine göre (taban)
  const KUZEY = b.durak.yon;                                                                   // Iğdır'a (kuzeye) yön
  const SERIT = (lx) => BY(lx, 11.8);                                                          // doğu şeridi (kuzeye giden)
  const SERIT_YOL = Array.from({ length: 25 }, (_, i) => SERIT(260 - i * 20));                  // otopilot: güneyden kuzeye
  const OX = -60000, OZ = 60000, ZY = -2400;
  const ZP = (x, y, z) => [OX + x, y, OZ + z];                                                 // zindan yereli (tabanY = ZY)
  const BUFE = { trafikYok: true, saat: 18.35, hava: 'acik' };
  const av = T.avm;
  return [
    // 1) kanca: "STARBUCKS" yazısına yakından başlar, geri çekilir: badanalı büfe, Apo, arkada Ağrı Dağı (gülümseten açılış)
    { id: 'sKanca', ...BUFE, sure: 3.6, arac: 'hiper', renk: SB_RENK, git: [...SERIT(-60), KUZEY],
      kam: { tip: 'sabit', taban: [b.x, b.z], bas: { poz: BP(-1.85, 2.62, 6.2), bak: BP(-1.85, 2.62, 0), fov: 48 },
        son: { poz: BP(0.3, 2.1, 20.5), bak: BP(0.5, 4.3, 0), fov: 50 } } },
    // 2) AVM önü: Hiper Sport kalkar (kamera önden-yandan alçakta başlar, arkasına geçer)
    { id: 'sMotor', sure: 3.6, trafikYok: true, saat: 16.2, hava: 'acik', arac: 'hiper', renk: SB_RENK, git: [...ara(...D100, 0.3), yon(...D100)], serit: true, surus: { gaz: true }, // açık yol: park etmiş araba yok
      kam: { tip: 'arac', bas: { poz: [3.2, 0.45, 1.7], bak: [0, 0.75, 0], fov: 44 }, son: { poz: [-5.5, 1.3, 0.9], bak: [6, 0.9, 0], fov: 50 },
        kareler: [{ t: 0, poz: [3.2, 0.45, 1.7], bak: [0, 0.75, 0], fov: 44 }, { t: 0.45, poz: [-0.6, 0.65, 2.9], bak: [-0.2, 0.8, 0], fov: 46 }, { t: 1, poz: [-5.5, 1.3, 0.9], bak: [6, 0.9, 0], fov: 50 }] } },
    // 3) kokpit: Lüks SUV, sürücünün gözünden (direksiyon, gösterge, ön camdan cadde)
    { id: 'sKokpit', sure: 3.6, trafikYok: true, saat: 16.6, hava: 'acik', arac: 'sportif', renk: '#1d2026', git: [...ara(...CADDE, 0.1), yon(...CADDE)], serit: true,
      surus: { gaz: true, oncedenKare: 150, hizSinir: 45, otopilotYok: true }, kam: { oyunKabin: true, fov: 94 } }, // oyunun kabin kamerası: oyuncunun gördüğü
    // kokpit adayları (yalnız kare): oyunun kabin kamerası, üç araç
    ...[['sKokpitL', 'luks', '#a3121a'], ['sKokpitS', 'sportif', '#1d2026'], ['sKokpitU', 'suv', '#1d2026']].map(([id, arac, renk]) => ({ id, sure: 3.6, trafikYok: true, saat: 16.6, hava: 'acik', arac, renk,
      git: [...ara(...CADDE, 0.1), yon(...CADDE)], serit: true, surus: { gaz: true, oncedenKare: 150, hizSinir: 45, otopilotYok: true },
      kam: { oyunKabin: true } })),
    // 4) saray dıştan: meydanın üstünden taçkapıya alçalan drone, ikindi güneşi
    { id: 'sSarayEski', sure: 4.2, trafikYok: true, saat: 17.7, hava: 'acik', arac: 'luks', renk: SB_RENK, git: [199, 84, 0],
      kam: { tip: 'sabit', bakKam: true, bas: { poz: [-DAG_YON[0] * 250, 72, -DAG_YON[1] * 250], bak: [DAG_YON[0] * 650, -118, DAG_YON[1] * 650], fov: 50 },
        son: { poz: [-DAG_YON[0] * 175 + 12, 46, -DAG_YON[1] * 175 + 8], bak: [DAG_YON[0] * 650, -80, DAG_YON[1] * 650], fov: 50 } } },
    { id: 'sSarayA', sure: 4.2, trafikYok: true, saat: 17.7, hava: 'acik', arac: 'luks', renk: SB_RENK, git: [199, 84, 0],
      kam: { tip: 'sabit', bas: { poz: [168, 34, -140], bak: [-5, 10, 0], fov: 46 }, son: { poz: [140, 24, -108], bak: [-5, 10, 0], fov: 46 } } },
    { id: 'sSarayB', sure: 4.2, trafikYok: true, saat: 17.7, hava: 'acik', arac: 'luks', renk: SB_RENK, git: [199, 84, 0],
      kam: { tip: 'sabit', bas: { poz: [158, 46, 205], bak: [4, 6, 4], fov: 46 }, son: { poz: [132, 34, 168], bak: [4, 6, 4], fov: 46 } } },
    { id: 'sSarayC', sure: 4.2, trafikYok: true, saat: 17.7, hava: 'acik', arac: 'luks', renk: SB_RENK, git: [199, 84, 0],
      kam: { tip: 'sabit', bas: { poz: [150, 40, 62], bak: [12, 10, 8], fov: 46 }, son: { poz: [118, 26, 48], bak: [10, 9, 8], fov: 48 } } },
    { id: 'sSaray', sure: 4.2, trafikYok: true, saat: 17.7, hava: 'acik', arac: 'luks', renk: SB_RENK, git: [199, 84, 0],
      kam: { tip: 'sabit', bas: { poz: [150, 62, 82], bak: [2, 4, 4], fov: 46 }, son: { poz: [112, 44, 60], bak: [2, 4, 4], fov: 48 } } },
    { id: 'sSarayE', sure: 4.2, trafikYok: true, saat: 17.7, hava: 'acik', arac: 'luks', renk: SB_RENK, git: [199, 84, 0],
      kam: { tip: 'sabit', bas: { poz: [132, 40, 150], bak: [2, 8, 2], fov: 44 }, son: { poz: [104, 30, 120], bak: [2, 8, 2], fov: 46 } } },
    // 5) saray içi: harem koridorundan üstü açık Tören Salonu'na yürür (kamera salonun içinde, kemerler ve yazıtlar)
    { id: 'sSarayIc', sure: 4.2, trafikYok: true, saat: 14.5, hava: 'acik', arac: 'luks', renk: SB_RENK, park: [...SY(60, 75), 0],
      yaya: [...SY(1.5, -26.2), yon(SY(1.5, -26.2), SY(1.5, -31))],
      yuru: { bas: 0, oncedenKare: 20, hiz: 1.45, donus: 4, yol: [SY(1.5, -30.6), SY(0.2, -33.4), SY(-1.6, -36.2)] },
      kam: { tip: 'sabit', tabanY: T.saray.y, bas: { poz: SP(-4.4, 2.25, -39.8), bak: SP(1.4, 2.4, -29.5), fov: 56 }, son: { poz: SP(-4.0, 2.15, -39.0), bak: SP(0.6, 2.1, -30.5), fov: 54 } } },
    // 6) zindan: merdivenin başından, meşale ışığında aşağı iner (arkasından)
    { id: 'sZindan', sure: 3.0, trafikYok: true, saat: 14.5, hava: 'acik', mod: 'zindan',
      yuru: { bas: 0, oncedenKare: 50, hiz: 1.3, donus: 4, yol: [[OX, OZ + 2.5], [OX, OZ + 6.3], [OX - 0.1, OZ + 11]] },
      kam: { tip: 'sabit', tabanY: ZY, mutlak: true, bas: { poz: ZP(0.35, 6.05, -1.05), bak: ZP(-0.05, 1.3, 12), fov: 62 }, son: { poz: ZP(0.25, 5.6, 0.2), bak: ZP(-0.05, 1.2, 13), fov: 62 } } },
    // 7) Iğdır yolu: motor kuzeye, Ağrı Dağı sağda (kamera solda-arkada, alçak; bakış sağ öne)
    { id: 'sYol', ...BUFE, sure: 4.2, saat: 18.2, arac: 'hiper', renk: SB_RENK, git: [...SERIT(230), KUZEY], surus: { gaz: true, oncedenKare: 150, hizSinir: 95, yol: SERIT_YOL, ileri: 25, esik: 0.02 },
      kam: { tip: 'arac', bas: { poz: [0.5, 0.85, -4.6], bak: [0.2, 1.9, 12], fov: 52 }, son: { poz: [-1.2, 1.05, -4.8], bak: [-0.4, 2.2, 12], fov: 52 } } },
    // 8) varış: yoldan büfeye bakış (arkada dağ), motor sağdan gelip büfenin önünde durur; Apo seslenir (ses kurguda)
    { id: 'sVaris', ...BUFE, sure: 4.2, arac: 'hiper', renk: SB_RENK, git: [...SERIT(42), KUZEY],
      surus: { gaz: true, oncedenKare: 150, hizSinir: 30, dur: [...SERIT(5.5), KUZEY], yol: SERIT_YOL, ileri: 12, esik: 0.02 },
      kam: { tip: 'izle', taban: [b.x, b.z], bas: { poz: BP(-1.2, 1.7, 24.5), bak: [0, 1.6, 1.0], fov: 44 }, son: { poz: BP(-0.9, 1.65, 23.8), bak: [0.6, 2.6, 2.6], fov: 46 } } },
    // 8b) motordan inmiş, masaya yürür; Apo başını ona çevirir (seslenme sesi kurguda)
    // Apo'nun omzunun arkasından: adam motordan yola, oradan Apo'ya doğru yürür (arkada siyah motor ve yol)
    { id: 'sYuru', ...BUFE, sure: 3.2, arac: 'hiper', renk: SB_RENK, park: [...SERIT(0.5), KUZEY], yaya: [...BY(0.4, 8.4), yon(BY(0.4, 8.4), BY(1.8, 5.4))],
      yuru: { bas: 0, oncedenKare: 30, hiz: 1.45, donus: 4, yol: [BY(1.8, 5.4), BY(2.8, 3.6), BY(3.15, 2.75)] },
      kam: { tip: 'sabit', taban: [b.x, b.z], bas: { poz: BP(2.35, 1.6, 0.42), bak: BP(1.0, 1.15, 8.0), fov: 50 }, son: { poz: BP(2.4, 1.58, 0.5), bak: BP(1.8, 1.2, 7.0), fov: 50 } } },
    // 9) sohbet: sus (1,3 sn) → o15 öğüt ister → a23 + a31b (üç öğüt) → o14 teşekkür → a32 "yavaş sür". Her parça kendi açısından
    //    (atla: sohbet başından, sn); zaman çizelgesi <id>-zaman.json (kurgu sesi ve altyazıyı buna dizer)
    ...[['sSohbetC1', 0, 2.0, 'C'], ['sSohbetB1', 1.4, 2.9, 'B'], ['sSohbetA', 4.0, 8.9, 'A'], ['sSohbetB2', 12.6, 3.8, 'B'], ['sSohbetC2', 16.4, 3.0, 'C']].map(([id, atla, sure, aci]) => {
      const K = {
        A: [{ poz: BP(3.35, 1.36, 3.95), bak: BP(2.05, 1.08, 1.4), fov: 40 }, { poz: BP(3.2, 1.33, 3.65), bak: BP(2.05, 1.08, 1.4), fov: 38 }],
        B: [{ poz: BP(2.55, 1.3, 3.75), bak: BP(3.55, 1.1, 1.75), fov: 36 }, { poz: BP(2.62, 1.29, 3.55), bak: BP(3.55, 1.1, 1.75), fov: 34 }],
        C: [{ poz: BP(1.3, 1.25, 11.3), bak: BP(1.5, 2.72, 0), fov: 46 }, { poz: BP(1.35, 1.22, 10.5), bak: BP(1.55, 2.62, 0), fov: 46 }],
      }[aci];
      return { id, ...BUFE, sure, arac: 'hiper', renk: SB_RENK, park: [...SERIT(0.5), KUZEY], yaya: [...BY(2.7, 2.6), b.yon + Math.PI],
        sohbet: { atla, soyle: ['sus', 'o15', 'a23', 'a31b', 'o14', 'a32'] }, kam: { tip: 'sabit', taban: [b.x, b.z], bas: K[0], son: K[1] } };
    }),
    // 10) "hêdî bajo" (yavaş sür) der, motor gazı kökler: kamera yolda kuzeyde, alçak; arkada büfe ve Apo, motor yanından geçer
    { id: 'sKalkis', ...BUFE, sure: 3.0, arac: 'hiper', renk: SB_RENK, git: [...SERIT(-1), KUZEY], surus: { gaz: true, yol: SERIT_YOL, ileri: 12, esik: 0.02 },
      kam: { tip: 'sabit', taban: [b.x, b.z], bas: { poz: BP(-16, 1.1, 13.1), bak: BP(-1, 2.4, 6.0), fov: 64 }, son: { poz: BP(-16, 1.1, 13.1), bak: BP(-1.5, 2.3, 6.4), fov: 64 } } },
  ];
};

// ---- 3. Reels (2026-12-18, kullanıcı kare kare senaryoyu onayladı): "Bu oyunda sadece araba sürmüyorsun…" → Apo'ya teşekkür (2. Reels'in
// sSohbetB2 klibi) → Doğubayazıt ve Ağrı Dağı → mahalle/köy/ev → köy yolunda SUV → Apo'nun üç öğüdü (yavaş: a31c) → AVM önünde Lüks GT →
// av (tavşan, keklik) → Av Bayii → yeni Oto Galeri vitrini. Yerel çerçeveler oyundan (büfe, Av Bayii kapısı).
// her(sayfa, u): sahnenin her karesinde (av: nişan ve atış; galeri: araç değişimi). hazirla(sayfa): kayıttan önce.
const ESNEMEZ_YOL = [[-19226, 6130], [-19206, 6124], [-19192, 6113], [-19180, 6092], [-19167, 6060], [-19151, 6061], [-19136, 6054]];
const AVM_YOL = [-4046.0, -3043.0, 0.926]; // AVM'nin önündeki cadde (oyunun açılış noktası), AVM sağda
const r3Sahneleri = (T) => {
  const b = T.bufe, cs = Math.cos(b.yon), sn = Math.sin(b.yon);
  const BY = (lx, lz) => [b.x + lx * cs + lz * sn, b.z - lx * sn + lz * cs];
  const BP = (lx, ly, lz) => { const [x, z] = BY(lx, lz); return [x, ly, z]; };
  const KUZEY = b.durak.yon, SERIT = (lx) => BY(lx, 11.8);
  const BUFE = { trafikYok: true, saat: 18.1, hava: 'acik', arac: 'luks', renk: '#101a31', plaka: '04 GT 04', park: [...SERIT(-30), KUZEY], yaya: [...BY(2.7, 2.6), b.yon + Math.PI] }; // araba kadraj dışında (büfeyi kapatmasın)
  const KOY = { trafikYok: true, saat: 16.8, hava: 'acik', arac: 'suv', renk: '#a8836c', plaka: '04 LS 404', git: [...ESNEMEZ_YOL[1], Math.atan2(ESNEMEZ_YOL[2][0] - ESNEMEZ_YOL[1][0], ESNEMEZ_YOL[2][1] - ESNEMEZ_YOL[1][1])] };
  const f = [Math.sin(AVM_YOL[2]), Math.cos(AVM_YOL[2])], AVM_BAS = [AVM_YOL[0] + f[0] * 12, AVM_YOL[1] + f[1] * 12, AVM_YOL[2]];
  const bk = T.bayi, out = [Math.sin(bk.yon), Math.cos(bk.yon)], yan = [Math.cos(bk.yon), -Math.sin(bk.yon)];
  const BK = (o, y) => [bk.kapi.x + out[0] * o + yan[0] * y, bk.kapi.z + out[1] * o + yan[1] * y];
  // av: nişan (salınım ve tepme düşülür), hedef kimliği window.__r3Hedef
  const nisanAl = (sayfa, ates = false) => sayfa.evaluate((ates) => {
    const h = window.__r3Hedef; if (!h) return;
    const l = h.tur === 'keklik' ? window.__avKip.keklikler().find((k) => k.id === h.id) : window.__av.hayvanlar.liste.find((q) => q.id === h.id);
    if (!l) return;
    const r = window.__avKip.isin(), dx = l.x - r.o.x, dz = l.z - r.o.z, L = Math.hypot(dx, dz), dy = l.y + (h.tur === 'keklik' ? 0.1 : 0.17) - r.o.y;
    window.__avKip.bak(Math.atan2(dx, dz) - r.swayX, Math.atan2(dy, L) - r.swayY - r.tepmeP);
    if (ates) window.__avKip.atesHemen();
  }, ates);
  return [
    // 1) açılış: büfe geniş, Apo ile adam karşılıklı oturur (sessiz), kamera yavaşça yaklaşır; yolda Lüks GT park etmiş
    { id: 'r3Kanca', ...BUFE, sure: 3.6, sohbet: { atla: 0, soyle: ['sus', 'sus', 'sus', 'sus'] },
      kam: { tip: 'sabit', taban: [b.x, b.z], bas: { poz: BP(0.6, 1.75, 17.5), bak: BP(1.6, 1.9, 0), fov: 46 }, son: { poz: BP(1.2, 1.35, 12.2), bak: BP(1.6, 1.85, 0), fov: 46 } } },
    // 2) teşekkür: adam yakın plan (yandan), "Xwedê ji te razî be, apo. Ez ê ji bîr nekim." (o14; eller uyluğa yatık yeni oturuş)
    { id: 'r3Tesekkur', ...BUFE, sure: 5.8, sohbet: { atla: 0, soyle: ['sus', 'o14', 'sus'] },
      kam: { tip: 'sabit', taban: [b.x, b.z], bas: { poz: BP(2.55, 1.3, 3.75), bak: BP(3.55, 1.1, 1.75), fov: 36 }, son: { poz: BP(2.62, 1.29, 3.55), bak: BP(3.55, 1.1, 1.75), fov: 34 } } },
    // 3) Doğubayazıt havadan, arkada Ağrı Dağı: kamera ileri süzülür
    { id: 'r3Dag', trafikYok: true, sure: 5.2, saat: 16.6, hava: 'acik', arac: 'luks', renk: '#101a31', git: AVM_YOL,
      kam: { tip: 'sabit', bas: { poz: [-4185, 104, -2800], bak: [-3985, 0, -3050], fov: 55 }, son: { poz: [-4120, 88, -2880], bak: [-3955, 0, -3085], fov: 55 } } },
    // 4) üç hızlı geçiş: mahalle (Çiftepınar, gerçek binalar), köy (Esnemez havadan), köyde bir ev
    { id: 'r3Mahalle', trafikYok: true, sure: 1.8, saat: 16.6, hava: 'acik', arac: 'luks', renk: '#101a31', git: AVM_YOL,
      kam: { tip: 'sabit', bas: { poz: [-3845, 152, -2765], bak: [-4040, 0, -3010], fov: 55 }, son: { poz: [-3870, 140, -2795], bak: [-4045, 0, -3020], fov: 55 } } },
    { id: 'r3Koy', ...KOY, sure: 1.8, kam: { tip: 'sabit', bas: { poz: [-19262, 58, 5935], bak: [-19190, 0, 6085], fov: 55 }, son: { poz: [-19250, 52, 5952], bak: [-19188, 0, 6088], fov: 55 } } },
    { id: 'r3Ev', ...KOY, sure: 1.8, kam: { tip: 'sabit', bas: { poz: [-19268, 4.2, 6058], bak: [-19255, 3, 6086], fov: 52 }, son: { poz: [-19265, 5.0, 6062], bak: [-19255, 3.2, 6086], fov: 50 } } },
    // 5) köy yolu: Lüks SUV toprak yolda bize doğru gelir (kamera yol kenarında, yerde sabit)
    { id: 'r3KoyYol', ...KOY, sure: 3.2, surus: { gaz: true, oncedenKare: 60, hizSinir: 40, yol: ESNEMEZ_YOL, ileri: 10, esik: 0.03 },
      kam: { tip: 'izle', bas: { poz: [-19177, 1.1, 6093.8], bak: [0, 0.9, 0], fov: 42 }, son: { poz: [-19176.6, 1.05, 6093.6], bak: [0, 0.9, 0], fov: 46 } } },
    // 6–7) Apo yakın plan: önce sessiz (anlatıcı "İster Apo'dan nasihat dinle"), sonra üç öğüt arasında duraksayarak (a31c)
    { id: 'r3Ogut', ...BUFE, sure: 10.6, sohbet: { atla: 0, soyle: ['sus', 'sus', 'a31c', 'sus'] },
      kam: { tip: 'sabit', taban: [b.x, b.z], bas: { poz: BP(3.4, 1.37, 4.05), bak: BP(2.05, 1.1, 1.4), fov: 40 }, son: { poz: BP(3.2, 1.33, 3.65), bak: BP(2.05, 1.08, 1.4), fov: 37 } } },
    // 8) AVM önünde piyasa: Lüks GT ağır ağır geçer; kamera önden çaprazdan başlar, soluna geçer (AVM arkada)
    { id: 'r3Avm', trafikYok: true, sure: 4.4, saat: 17.4, hava: 'acik', arac: 'luks', renk: '#101a31', plaka: '04 GT 04', git: AVM_BAS, serit: true,
      surus: { gaz: true, oncedenKare: 120, hizSinir: 20 },
      kam: { tip: 'arac', bas: { poz: [4.5, 1.35, -9.5], bak: [-0.5, 2.6, 7], fov: 56 }, son: { poz: [-1.5, 1.55, -10], bak: [0.5, 3.0, 7], fov: 56 } } }, // arabanın solunda, geniş: arkada AVM cephesi
    // 9) av: tüfekle tavşan (bel hizasından dürbüne, ateş, devrilir)
    { id: 'r3AvTavsan', mod: 'av', sure: 3.4, saat: 9.5, hava: 'acik', kam: {},
      hazirla: async (sayfa) => {
        await sayfa.evaluate(() => window.__avKip.silah('tufek'));
        for (let i = 0; i < 70; i++) await sayfa.clock.runFor(1000 / 60);
        const h = await sayfa.evaluate(() => { const d = window.__avKip.durum(); const l = window.__av.hayvanlar.liste.filter((q) => !q.olu && q.tur === 'tavsan').sort((a, c) => Math.hypot(a.x - d.x, a.z - d.z) - Math.hypot(c.x - d.x, c.z - d.z))[0];
          if (!l) return null; window.__r3Hedef = { tur: 'tavsan', id: l.id }; window.__avKip.konumla(l.x - 7.4, l.z - 7.1, Math.atan2(7.4, 7.1), -0.05); return { x: l.x, z: l.z }; });
        console.log('  tavşan:', JSON.stringify(h));
      },
      her: async (sayfa, u) => {
        const h = await sayfa.evaluate(() => window.__r3Hedef);
        if (!h || h.atildi) return;
        if (u >= 0.32 && !h.nisan) await sayfa.evaluate(() => { window.__avKip.nisan(true); window.__r3Hedef.nisan = true; });
        if (u >= 0.6) { await nisanAl(sayfa, true); await sayfa.evaluate(() => { window.__r3Hedef.atildi = true; }); } else await nisanAl(sayfa);
      } },
    // 9b) çifteyle keklik: sürüye yürür, sürü kalkar, uçan kuşa ateş, düşer
    { id: 'r3AvKeklik', mod: 'av', sure: 3.4, saat: 9.5, hava: 'acik', kam: {},
      hazirla: async (sayfa) => {
        await sayfa.evaluate(() => { window.__avKip.nisan(false); window.__avKip.silah('cifte'); });
        for (let i = 0; i < 80; i++) await sayfa.clock.runFor(1000 / 60);
        const h = await sayfa.evaluate(() => { const d = window.__avKip.durum(); const l = window.__avKip.keklikler().filter((k) => !k.olu && k.durum === 'yer').sort((a, c) => Math.hypot(a.x - d.x, a.z - d.z) - Math.hypot(c.x - d.x, c.z - d.z))[0];
          if (!l) return null; const dx = 12.6, dz = 7.5, L = Math.hypot(dx, dz); window.__r3Hedef = { tur: 'keklik', id: l.id, x: l.x, z: l.z, ux: dx / L, uz: dz / L, d: L };
          window.__avKip.konumla(l.x - dx, l.z - dz, Math.atan2(dx, dz), -0.06); return { x: l.x, z: l.z }; });
        console.log('  keklik:', JSON.stringify(h));
      },
      her: async (sayfa, u, kare, N) => {
        await sayfa.evaluate(([u, N]) => {
          const h = window.__r3Hedef; if (!h || h.atildi) return;
          if (!h.kalkti) { // sürüye doğru yavaş yürü (~2 m/sn); kalkınca dur
            const d = window.__avKip.durum(); h.d -= 2.2 / 30;
            window.__avKip.konumla(h.x - h.ux * h.d, h.z - h.uz * h.d, Math.atan2(h.ux, h.uz), -0.06 + 0.02 * Math.sin(u * 30)); void d;
            const ucan = window.__avKip.keklikler().filter((k) => !k.olu && k.durum !== 'yer');
            if (ucan.length) { h.kalkti = true; const o = window.__avKip.durum(); h.id = ucan.sort((a, c) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(c.x - o.x, c.z - o.z))[0].id; } // en yakın uçan kuş
          }
        }, [u, N]);
        const h = await sayfa.evaluate(() => window.__r3Hedef);
        if (!h || h.atildi || !h.kalkti) return;
        if (u >= 0.45) { await nisanAl(sayfa, true); await sayfa.evaluate(() => { window.__r3Hedef.atildi = true; }); for (let i = 0; i < 3; i++) await sayfa.clock.runFor(1000 / 60);
          console.log('  keklik atışı:', await sayfa.evaluate(() => window.__avKip.keklikler().filter((k) => k.olu || k.durum === 'dus').length), 'düştü'); } else await nisanAl(sayfa);
      } },
    // 10) Av Bayii: adam karşı kaldırımdan dükkâna yürür (satış ve "+470 ₺" kurguda)
    { id: 'r3Bayi', trafikYok: true, sure: 3.0, saat: 16.8, hava: 'acik', yaya: [...BK(8, 3.2), Math.atan2(-out[0], -out[1])],
      yuru: { bas: 0, oncedenKare: 20, hiz: 1.55, donus: 4, yol: [BK(4, 1), BK(1.2, 0.2)] },
      kam: { tip: 'sabit', bas: { poz: [...BK(15, -4.5)].flatMap((v, i) => (i === 0 ? [v, 1.7] : [v])), bak: [...BK(0, 0.5)].flatMap((v, i) => (i === 0 ? [v, 2.1] : [v])), fov: 50 },
        son: { poz: [...BK(13.5, -4)].flatMap((v, i) => (i === 0 ? [v, 1.65] : [v])), bak: [...BK(0, 0.3)].flatMap((v, i) => (i === 0 ? [v, 2.0] : [v])), fov: 50 } } },
    // 11) yeni Oto Galeri vitrini (garaj.js, dikey kadraj, arayüz gizli): Lüks GT → Lüks SUV → Sportif Hatch → Hiper Sport
    { id: 'r3Galeri', mod: 'galeri', sure: 4.6, saat: 16.8, hava: 'acik', kam: {},
      her: async (sayfa, u) => { const t = u < 0.27 ? 'luks' : u < 0.52 ? 'suv' : u < 0.76 ? 'sportif' : 'hiper';
        await sayfa.evaluate((t) => { const k = document.querySelector(`.ag-g-kart[data-tur="${t}"]`); if (k && !k.classList.contains('secili')) k.click(); }, t); } },
  ];
};

const SAHNELER = [
  // açılış: gün doğarken kırmızı araba Ağrı Dağı'na giden yolda. Kamera arka plakada alçaktan başlar, yükselir: önde dağ ve doğan güneş
  { id: 'acilis', sure: 2.0, saat: 5.9, hava: 'acik', arac: 'luks', git: [...ara(...DAG_YOLU, 0.3), yon(...DAG_YOLU)], serit: true, surus: { gaz: true, oncedenKare: 120 },
    kam: { tip: 'arac', bas: { poz: [-4.6, 0.6, 0.5], bak: [3, 0.6, 0], fov: 40 }, son: { poz: [-10, 3.2, -1.5], bak: [40, 5, 9], fov: 50 } } }, // kamera arabanın solunda, bakış hafif sağa: hem araba hem dağ (yolun ~20° sağında)
  // 46 sn senaryo (tanitim/video/kurgu.mjs ile aynı sıra ve süreler)
  { id: 'plaka', sure: 2.0, saat: 17.8, hava: 'acik', arac: 'luks', git: [...ara(...CADDE, 0.05), yon(...CADDE)],
    kam: { tip: 'arac', bas: { poz: [3.9, 0.5, 0.45], bak: [2.2, 0.42, 0], fov: 30 }, son: { poz: [7.4, 1.1, 2.4], bak: [0.4, 0.9, 0], fov: 40 } } },
  { id: 'saray', sure: 2.5, saat: 7.2, hava: 'acik', arac: 'luks', git: [199, 84, 0], // alçaktan yükselir: tepenin ardından dağ çıkar
    kam: { tip: 'sabit', bakKam: true,
      bas: { poz: [SARAY[0] - DAG_YON[0] * 260, 90, SARAY[1] - DAG_YON[1] * 260], bak: [SARAY[0] + DAG_YON[0] * 650, -128, SARAY[1] + DAG_YON[1] * 650], fov: 52 },
      son: { poz: [SARAY[0] - DAG_YON[0] * 280, 175, SARAY[1] - DAG_YON[1] * 280], bak: [SARAY[0] + DAG_YON[0] * 650, -200, SARAY[1] + DAG_YON[1] * 650], fov: 52 } } },
  { id: 'sehir', sure: 3.4, saat: 19.0, hava: 'acik', arac: 'luks', git: [...ara(...CADDE, 0.5), yon(...CADDE)],
    kam: { tip: 'sabit', bas: { poz: [BELEDIYE[0] - DAG_YON[0] * 680, 180, BELEDIYE[1] - DAG_YON[1] * 680], bak: [BELEDIYE[0] + DAG_YON[0] * 2000, 200, BELEDIYE[1] + DAG_YON[1] * 2000], fov: 55 },
      son: { poz: [BELEDIYE[0] - DAG_YON[0] * 460, 160, BELEDIYE[1] - DAG_YON[1] * 460], bak: [BELEDIYE[0] + DAG_YON[0] * 2000, 200, BELEDIYE[1] + DAG_YON[1] * 2000], fov: 55 } } },
  // cadde: araba gaza basar, kamera yandan arkaya döner; sonra yükselip uzaklaşır, sonra daha da uzaklaşır (vinç gibi)
  { id: 'cadde', sure: 5.0, saat: 18.0, hava: 'acik', arac: 'luks', git: [...ara(...CADDE, 0.1), yon(...CADDE)], serit: true, surus: { gaz: true },
    kam: { tip: 'arac', bas: { poz: [2.6, 0.55, -2.7], bak: [-1, 0.75, 0], fov: 48 }, son: { poz: [-45, 38, -6], bak: [25, 0, 0], fov: 55 },
      kareler: [{ t: 0, poz: [2.6, 0.55, -2.7], bak: [-1, 0.75, 0], fov: 48 }, { t: 0.38, poz: [-8, 1.7, -1.4], bak: [10, 0.9, 0], fov: 52 },
        { t: 0.68, poz: [-22, 14, -3], bak: [18, 0, 0], fov: 54 }, { t: 1, poz: [-45, 38, -6], bak: [25, 0, 0], fov: 55 }] } },
  { id: 'd100', sure: 2.5, saat: 17.4, hava: 'acik', arac: 'luks', git: [...ara(...D100, 0.3), yon(...D100)], serit: 'sol', surus: { gaz: true, oncedenKare: 150 },
    kam: { tip: 'arac', bas: { poz: [2.0, 1.4, 6.5], bak: [0, 0.9, 0], fov: 50 }, son: { poz: [-2.0, 1.6, 6.8], bak: [0, 0.9, 0], fov: 50 } } }, // iç şeritteki arabanın sağında, yol üstünde
  { id: 'koy', sure: 2.3, saat: 12.5, hava: 'yagmur', koy: 'Dostali', yer: 11, far: true, surus: { gaz: true, oncedenKare: 40, yol: KOY_YOLU },
    kam: { tip: 'arac', bas: { poz: [7.5, 1.9, -3.2], bak: [0, 0.7, 0], fov: 46 }, son: { poz: [5.5, 1.5, -3.8], bak: [0, 0.7, 0], fov: 46 } } },
  { id: 'koyUst', sure: 1.7, saat: 12.5, hava: 'yagmur', koy: 'Dostali', yer: 12,
    kam: { tip: 'sabit', bas: { poz: [DOSTALI[0] - 75, 30, DOSTALI[1] - 120], bak: [DOSTALI[0] + 15, 0, DOSTALI[1] - 10], fov: 55 },
      son: { poz: [DOSTALI[0] - 58, 27, DOSTALI[1] - 98], bak: [DOSTALI[0] + 15, 0, DOSTALI[1] - 10], fov: 55 } } },
  // köy minibüsü: durakta kapı açılır, bekleyen köylüler yürüyüp biner. Kamera kapı (sağ) tarafında, minibüs kadrajın kenarında
  // Bardaklı: köy tabelası önde (güney girişi, Doğubayazıt yolu), kırmızı araba yanımızdan geçip köye girer. Akşamüstü, sıcak ışık
  { id: 'bardakli', sure: 3.8, saat: 18.6, hava: 'acik', arac: 'luks', git: [-5923.6, -17321.4, 2.471], // kameranın hemen önünden, duran hâlden kalkar
    // köy yolunda yavaş (en çok 38 km/sa), tabelayı geçer geçmez durur
    surus: { gaz: true, hizSinir: 38, dur: [-5912.0, -17337.7, 2.471], yol: [[-6052, -17161], [-5907, -17344], [-5788, -17523], [-5718, -17636], [-5684, -17707]] },
    // kamera yolun sağında (tabela tarafı), arabayı izler: araba tabelanın önünden geçerken ikisi birlikte kadrajda
    kam: { tip: 'izle', bas: { poz: [-5924.1, 1.5, -17316.7], bak: [0, 1.0, 1.0], fov: 50 }, son: { poz: [-5922.0, 1.7, -17319.0], bak: [0, 1.4, 3.6], fov: 52 } } }, // bakış arabanın sağına kayar: tabela da kadrajda
  // köy minibüsü: dolu (yolcular binmiş), Ağrı Dağı'na giden yolda. Kamera yandan (camdan yolcular) başlar, arkaya ve yukarı çıkar: önde dağ
  { id: 'minibus', sure: 3.5, saat: 17.0, hava: 'acik', mod: 'minibusYol', yol: [...ara(...DAG_YOLU, 0.4), yon(...DAG_YOLU)], serit: true, surus: { gaz: true, oncedenKare: 120 },
    kam: { tip: 'arac', bas: { poz: [1.0, 1.9, -7.5], bak: [0, 1.5, 0], fov: 50 }, son: { poz: [-12, 4.0, -2.0], bak: [10, 1.8, 0], fov: 52 } } }, // bakış minibüse yakın kalır: dönerken kadrajdan çıkmaz
  // şantiye: dozer bıçağı indirir, toprağı iter (yakın, alçak). Sonra alanın tamamı havadan, arkada Ağrı Dağı
  { id: 'santiye', sure: 2.3, saat: 10.5, hava: 'acik', mod: 'dozer', surus: { gaz: true },
    kam: { tip: 'arac', bas: { poz: [7.5, 1.1, 4.2], bak: [1.5, 1.0, 0], fov: 46 }, son: { poz: [6.0, 1.0, 5.2], bak: [1.5, 1.0, 0], fov: 46 } } },
  { id: 'santiye2', sure: 2.2, saat: 10.5, hava: 'acik', mod: 'devam', surus: { gaz: true },
    kam: { tip: 'sabit', bakKam: true,
      bas: { poz: [SANTIYE[0] - SANTIYE_DAG[0] * 120, 50, SANTIYE[1] - SANTIYE_DAG[1] * 120], bak: [SANTIYE[0] + SANTIYE_DAG[0] * 300, -95, SANTIYE[1] + SANTIYE_DAG[1] * 300], fov: 55 },
      son: { poz: [SANTIYE[0] - SANTIYE_DAG[0] * 100, 44, SANTIYE[1] - SANTIYE_DAG[1] * 100 + 25], bak: [SANTIYE[0] + SANTIYE_DAG[0] * 300, -85, SANTIYE[1] + SANTIYE_DAG[1] * 300], fov: 55 } } },
  // balon: sabah (gökte 5 süs balonu daha). Yerden, brülörü yanarak yükselen balona bakış; sonra sepetin kenarından aşağı
  { id: 'balon', sure: 2.0, saat: 5.5, hava: 'acik', mod: 'balon', surus: { yak: true, yakOnce: 150 },
    kam: { tip: 'izle', bas: { poz: [BALON[0] - 26, 2.0, BALON[1] + 30], bak: [0, 13, 0], fov: 55 }, son: { poz: [BALON[0] - 24, 1.6, BALON[1] + 27], bak: [0, 15, 0], fov: 55 } } },
  // sepetin kenarından gün doğumunda Ağrı Dağı'na bakış: bakış dağın solundan sağına yavaşça kayar
  { id: 'balonAlt', sure: 3.0, saat: 5.55, hava: 'acik', mod: 'devam', yukselKare: 1500,
    kam: { tip: 'sepet', bas: { poz: [-5.2, 3.2, 5.4], bak: [ZIRVE[0] - 2500, 2400, ZIRVE[1] + 1500], fov: 50 }, son: { poz: [-4.6, 3.4, 4.8], bak: [ZIRVE[0] + 1500, 2600, ZIRVE[1] - 500], fov: 48 } } }, // sepetin dağa göre arkasından ve uzağından: sepet bir yanda, karşıda dağ
  // gece, yağmur: kamera yolda sabit, farları yanan araba karşıdan gelir (ıslak asfaltta yansıma, ışıkta yağmur)
  { id: 'gece', sure: 1.5, saat: 21.2, hava: 'yagmur', arac: 'luks', git: [...GECE_BAS, GECE_YON], serit: true, surus: { gaz: true, oncedenKare: 60 },
    kam: { tip: 'izle', bas: { poz: [GECE_KAM[0], 0.9, GECE_KAM[1]], bak: [0, 0.7, 0], fov: 40 }, son: { poz: [GECE_KAM[0], 0.85, GECE_KAM[1]], bak: [0, 0.7, 0], fov: 38 } } },
  // hemen ardından: yukarıdan ve uzaktan, lambaların ışığında yol alan araba
  { id: 'geceUst', sure: 1.5, saat: 21.2, hava: 'yagmur', mod: 'devam', surus: { gaz: true }, isinma: 40,
    kam: { tip: 'arac', bas: { poz: [-26, 24, 0], bak: [18, 0, 0], fov: 50 }, son: { poz: [-21, 20, 0], bak: [18, 0, 0], fov: 50 } } }, // tam yolun üstünden (yandan binalar arabayı kapatıyordu)
  // kapanış öncesi çağrı: gün batımında saraydan geri çekilip yükselen geniş plan
  { id: 'son', sure: 5.2, saat: 18.9, hava: 'acik', arac: 'luks', git: [199, 84, 0],
    kam: { tip: 'sabit', bakKam: true,
      bas: { poz: [SARAY[0] - DAG_YON[0] * 200, 55, SARAY[1] - DAG_YON[1] * 200], bak: [SARAY[0] + DAG_YON[0] * 650, -80, SARAY[1] + DAG_YON[1] * 650], fov: 50 },
      son: { poz: [SARAY[0] - DAG_YON[0] * 340, 150, SARAY[1] - DAG_YON[1] * 340], bak: [SARAY[0] + DAG_YON[0] * 650, -170, SARAY[1] + DAG_YON[1] * 650], fov: 52 } } },

  // ---- Gece sürüşü (hikâye videosu, ~30 sn, yazısız; müziği kullanıcı ekler): yağmurlu gecede ana cadde, ıslak asfaltta far ve stop yansıması.
  // Lüks araba iki kişilik; kam.goz: konumlar sürücünün gözüne göre [ileri, yukarı, sağ] (yolcunun gözü [0, 0, 0.74]).
  // fren: [[u0, u1]…] sahnenin bu kesitlerinde gaz bırakılır, S (fren) basılır: stop lambaları yanar
  // 1) içeriden: yolcu koltuğundan sürücü, direksiyon ve gösterge; kamera sağ yan camdan çıkıp arabanın arkasına geçer
  { id: 'hIc', trafikYok: true, sure: 5.0, saat: 21.5, hava: 'yagmur', arac: 'luks', git: [...ara(...CADDE, 0.06), yon(...CADDE)], serit: true, surus: { gaz: true, oncedenKare: 150, hizSinir: 48 },
    kam: { tip: 'arac', goz: true, bas: { poz: [-0.08, 0.05, 0.85], bak: [0.8, -0.2, -0.35], fov: 78 }, son: { poz: [-6.5, 0.8, 0.4], bak: [6, -0.3, 0.37], fov: 52 },
      kareler: [{ t: 0, poz: [-0.08, 0.05, 0.85], bak: [0.8, -0.2, -0.35], fov: 78 }, { t: 0.32, poz: [-0.08, 0.05, 0.85], bak: [1.4, -0.22, -0.3], fov: 74 },
        { t: 0.55, poz: [-0.1, 0.1, 1.7], bak: [2.5, -0.25, 0.1], fov: 62 }, { t: 0.78, poz: [-2.6, 0.4, 2.0], bak: [3, -0.3, 0.3], fov: 56 }, { t: 1, poz: [-6.5, 0.8, 0.4], bak: [6, -0.3, 0.37], fov: 52 }] } },
  // 2) arkadan alçak takip: hafif fren (stop lambaları ve ıslak yolda kırmızı yansıma), sonra yeniden gaz
  { id: 'hFren', trafikYok: true, sure: 7.0, saat: 21.5, hava: 'yagmur', arac: 'luks', git: [...ara(...CADDE, 0.24), yon(...CADDE)], serit: true, surus: { gaz: true, oncedenKare: 150, hizSinir: 52, fren: [[0.22, 0.3], [0.62, 0.72]] },
    kam: { tip: 'arac', bas: { poz: [-5.6, 0.75, 0.7], bak: [4, 0.6, 0], fov: 45 }, son: { poz: [-6.4, 0.9, -0.5], bak: [4, 0.6, 0], fov: 45 } } },
  // 3) önden: kamera yolda alçakta sabit (arabanın şeridinin 2,6 m solunda, 48 m önde), farları yanan araba karşıdan gelip yanından geçer
  { id: 'hOn', trafikYok: true, sure: 4.5, saat: 21.5, hava: 'yagmur', arac: 'luks', git: [...ara(...CADDE, 0.4), yon(...CADDE)], serit: true, surus: { gaz: true, oncedenKare: 150, hizSinir: 50 },
    kam: { tip: 'izle', seritKam: { ileri: 48, sol: 3.2, y: [0.9, 0.85] }, bas: { poz: [0, 0.9, 0], bak: [0, 0.7, 0], fov: 42 }, son: { poz: [0, 0.85, 0], bak: [0, 0.8, 0], fov: 46 } } },
  // 4) sağ yandan, alçak — gece arabanın yanı kapkara kalıyor; hikâye videosundan çıkarıldı (yine de çekilebilir)
  // eski not: sağ yandan, alçak (dükkân ışıklarının vurduğu kaldırım tarafı): önden çaprazdan yana kayar, kısa fren (yolda kırmızı yansıma)
  { id: 'hYan', trafikYok: true, sure: 5.0, saat: 21.5, hava: 'yagmur', arac: 'luks', git: [...ara(...CADDE, 0.5), yon(...CADDE)], serit: true, surus: { gaz: true, oncedenKare: 150, hizSinir: 45, fren: [[0.6, 0.72]] },
    kam: { tip: 'arac', bas: { poz: [2.4, 0.55, 2.3], bak: [0, 0.55, 0], fov: 44 }, son: { poz: [-1.2, 0.7, 2.5], bak: [0.4, 0.6, 0], fov: 46 } } },
  // 5) sürücünün gözünden: direksiyon, gösterge, ön camdan ıslak cadde; kamera ön camdan çıkar, kaputun üstünden yükselip arabanın üstüne geçer
  { id: 'hIc2', trafikYok: true, sure: 4.5, saat: 21.5, hava: 'yagmur', arac: 'luks', git: [...ara(...CADDE, 0.64), yon(...CADDE)], serit: true, surus: { gaz: true, oncedenKare: 150, hizSinir: 45 },
    kam: { tip: 'arac', goz: true, bas: { poz: [0, 0, 0], bak: [6, -0.35, 0], fov: 70 }, son: { poz: [-3, 5, 0.37], bak: [5, -1, 0.37], fov: 55 },
      kareler: [{ t: 0, poz: [0, 0, 0], bak: [6, -0.35, 0], fov: 70 }, { t: 0.3, poz: [0.04, 0, 0], bak: [6, -0.35, 0], fov: 70 },
        { t: 0.6, poz: [1.8, 0.15, 0.37], bak: [6, -0.3, 0.37], fov: 62 }, { t: 1, poz: [-3, 5, 0.37], bak: [5, -1, 0.37], fov: 55 }] } },
  // tek çekim (kullanıcı isteği): sürücünün gözünden direksiyon ve yol, sonra ön camdan çıkıp yavaş yavaş yükselerek uzaklaşır
  { id: 'hTek', trafikYok: true, sure: 28, saat: 21.5, hava: 'yagmur', arac: 'luks', git: [...ara(...CADDE, 0.06), yon(...CADDE)], serit: true,
    surus: { gaz: true, oncedenKare: 150, hizSinir: 40, fren: [[0.5, 0.52], [0.8, 0.82]] },
    kam: { tip: 'arac', goz: true, akici: true, bas: { poz: [-0.05, 0.03, 0], bak: [6, -0.4, 0], fov: 70 }, son: { poz: [-28, 38, 0.37], bak: [21, -1, 0.37], fov: 54 },
      kareler: [{ t: 0, poz: [-0.05, 0.03, 0], bak: [6, -0.4, 0], fov: 70 }, { t: 0.16, poz: [-0.05, 0.03, 0], bak: [6, -0.35, 0.05], fov: 70 },
        { t: 0.27, poz: [1.7, 0.18, 0.37], bak: [9, -0.5, 0.37], fov: 64 }, { t: 0.42, poz: [-1.5, 3.0, 0.37], bak: [7, -0.8, 0.37], fov: 58 },
        { t: 0.62, poz: [-8, 10, 0.37], bak: [10, -1, 0.37], fov: 55 }, { t: 0.82, poz: [-17, 22, 0.37], bak: [15, -1, 0.37], fov: 54 },
        { t: 1, poz: [-28, 38, 0.37], bak: [21, -1, 0.37], fov: 54 }] } },
  // 6) yukarıdan: kamera yükselir, ıslak ışıklı cadde; sonda fren (yolda kırmızı yansıma)
  { id: 'hUst', trafikYok: true, sure: 8.5, saat: 21.5, hava: 'yagmur', arac: 'luks', git: [...ara(...CADDE, 0.16), yon(...CADDE)], serit: true, surus: { gaz: true, oncedenKare: 150, hizSinir: 50, fren: [[0.78, 0.93]] },
    kam: { tip: 'arac', bas: { poz: [-8, 3.5, 0], bak: [8, 0.5, 0], fov: 50 }, son: { poz: [-24, 34, 0], bak: [22, 0, 0], fov: 52 },
      kareler: [{ t: 0, poz: [-8, 3.5, 0], bak: [8, 0.5, 0], fov: 50 }, { t: 0.5, poz: [-14, 14, 0], bak: [14, 0, 0], fov: 50 }, { t: 1, poz: [-24, 34, 0], bak: [22, 0, 0], fov: 52 }] } },
  ...KAFE_SAHNELERI,
];

// ---- tarayıcı ve oyun ----
const { chromium } = YEREL
  ? await import(new URL('file:///' + (process.env.AGRI_ESKI ?? 'C:/agrioyun') + '/node_modules/playwright-core/index.mjs').href)
  : await import('playwright');
const sunucu = spawn(process.execPath, [path.join(KOK, 'ornek', 'sunucu.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let tarayici;
try {
  for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await bekle(150); }
  tarayici = await chromium.launch(YEREL ? { channel: 'msedge', args: ['--ignore-gpu-blocklist'] }
    // sunucuda tam Chromium, yeni başsız kip: eski "headless shell" saat durdurulunca yeni kare üretmiyor, ekran görüntüsü takılıyor
    : { channel: 'chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const sayfa = await tarayici.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  sayfa.on('pageerror', (e) => console.log('  ! pageerror', e.message.slice(0, 200)));
  sayfa.on('console', (m) => { const t = m.text(); if ((m.type() === 'error' && !/404/.test(t)) || /çözünürlük ölçeği/.test(t)) console.log('  ·', t.slice(0, 160)); });

  await sayfa.clock.install({ time: new Date('2026-06-20T07:00:00') });
  const t0 = Date.now();
  await sayfa.goto(`http://localhost:${PORT}/?kalite=yuksek&ertelesiz&mevsim=yaz&hava=acik`);
  await sayfa.waitForSelector('#menuBasla', { timeout: 600000 });
  await sayfa.evaluate(() => document.getElementById('menuBasla').click()); // tıklama sonrası gezinme beklenmez (yavaş sunucuda zaman aşımı)
  await sayfa.waitForFunction(() => window.__oyun?.menu === 'kapali', null, { timeout: 120000 });
  await sayfa.evaluate(() => window.__oyun.koyYukle());
  console.log(`oyun açıldı (${sure(t0)})`);
  { // 2. Reels: saray ve büfe çerçeveleri oyundan (sahneler bunlarla kurulur)
    const T = await sayfa.evaluate(async () => {
      const u = window.__sahne.getObjectByName('saray')?.userData;
      const { CAY_OCAGI } = await import('/cay-ocagi.js');
      const { AVM } = await import('/avm.js');
      return { saray: { o: u.dunyaya(0, 0), ex: u.dunyaya(1, 0), ez: u.dunyaya(0, 1), y: u.yAvlu }, bufe: { x: CAY_OCAGI.x, z: CAY_OCAGI.z, yon: CAY_OCAGI.yon, durak: CAY_OCAGI.durak }, avm: AVM.baslangic };
    });
    await sayfa.waitForFunction(() => !!window.__avBayiTest, null, { timeout: 60000 });
    T.bayi = await sayfa.evaluate(() => ({ kapi: { x: window.__avBayiTest.kapi.x, z: window.__avBayiTest.kapi.z }, yon: window.__avBayiTest.yon }));
    SAHNELER.push(...sbSahneleri(T), ...r3Sahneleri(T));
  }

  // arayüzü gizle: yalnız oyun tuvali görünür; mini harita gibi küçük tuvaller de gizlenir
  await sayfa.addStyleTag({ content: 'body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important} canvas.gizli{visibility:hidden!important}'
    + ' html.r3-av #avDurbun, html.r3-av #avDurbun *{visibility:visible!important}' // av: dürbün halkası görünür
    + ' html.r3-galeri .ag-garaj{visibility:visible!important} html.r3-galeri .ag-g-sahne, html.r3-galeri .ag-g-sahne canvas{visibility:visible!important}' }); // galeri: vitrin arka planı ve tuvali
  await sayfa.evaluate(() => {
    const t = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height);
    for (const c of t.slice(1)) c.classList.add('gizli');
  });

  // kamera kancası: __sinemaAyar (bas → son) ve __sinemaU (0..1) ile her karede kamerayı yerleştirir
  await sayfa.evaluate(() => {
    const ileriSag = (yon) => ({ fx: Math.sin(yon), fz: Math.cos(yon), rx: -Math.cos(yon), rz: Math.sin(yon) });
    const karis = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
    // oyunun rota göstergeleri (yol okları, hedef halkası ve sarı ışık sütunu: oyun-ui.js rotaGrup) çekimde görünmesin
    // ve iş işaretleri (minibüs durağı, taksi hedefi, kurye rotası: 40 m'lik sarı ışık sütunları)
    const gizle = [];
    window.__sahne.traverse((o) => {
      const p = o.geometry?.parameters;
      if (o.isMesh && o.geometry.type === 'CylinderGeometry' && p.height === 28 && p.radiusTop === 1.4 && o.parent?.parent) gizle.push(o.parent.parent);
      if (/^(sofor_isaret|taksi_hedef|kurye_rota_3b)$/.test(o.name)) gizle.push(o);
      if (o.isMesh && o.geometry.type === 'CylinderGeometry' && p.height === 260 && p.radiusTop === 3) gizle.push(o); // eski hedef ışığı (sahne.js, sarayda)
    });
    window.__sinemaKam = (kam, dt, k) => {
      for (const g of gizle) g.visible = false;
      window.__sinemaK = { x: k.x, y: k.y, z: k.z, yon: k.yon ?? 0 };
      // sürücü: GLB sürücü yalnız sürüş güncellemesi her karede çağrılırsa görünür (park hâlinde gizlenir); zorla göster
      // (GLB sürücü çekimde görünmüyor; modeldeki çizim sürücü parçaları — surucu_govde, _kafa, _onkol, _eller — açılır)
      const kipAd = window.__oyun?.kip;
      if (window.__sinemaAyar?.oyunKabin) { // oyunun kabin kamerası (kabin.js): oyuncunun gördüğünün aynısı; dikey kadrajda görüş açısı geniş (fov)
        const f = window.__sinemaAyar.fov; if (f && Math.abs(kam.fov - f) > 0.01) { kam.fov = f; kam.updateProjectionMatrix(); }
        return;
      }
      if (kipAd === 'minibus' && window.__sinemaYolcu) window.__sofor?.kip?.model?.yolcuAyarla?.(window.__sinemaYolcu);
      if (kipAd === 'arac' || kipAd === 'minibus') {
        const m = kipAd === 'arac' ? window.__araba?.model : window.__sofor?.kip?.model;
        if (m && m !== window.__surucuModel) { window.__surucuModel = m; window.__surucuParca = []; m.grup.traverse((o) => { if (/^surucu_/.test(o.name)) window.__surucuParca.push(o); }); }
        for (const o of window.__surucuParca ?? []) o.visible = !(window.__gozYakin && o.name === 'surucu_kafa'); // kendi gözünden bakışta baş gizli
      } else if (kipAd === 'yaya') for (const o of window.__surucuParca ?? []) o.visible = false; // park etmiş arabada sürücü yok (adam dışarıda)
      const a = window.__sinemaAyar; if (!a) return;
      if (window.__yumusakAyar !== a) { window.__yumusakAyar = a; window.__yk = { ...window.__sinemaK }; } // sahne başında sıfırla
      { const y = window.__yk, h = window.__sinemaK, al = 0.12, ad = Math.atan2(Math.sin(h.yon - y.yon), Math.cos(h.yon - y.yon));
        y.x = h.x; y.z = h.z; y.y += (h.y - y.y) * al; y.yon += ad * al; k = y; }
      // kamera akışı: bas → son, ya da ara duraklı (kareler: [{t, poz, bak, fov}…]); her parça yumuşak başlar, yumuşak durur
      const u0 = window.__sinemaU ?? 1;
      let A = a.bas, B = a.son, uu = u0;
      if (a.kareler) { let i = 0; while (i < a.kareler.length - 2 && u0 > a.kareler[i + 1].t) i++; A = a.kareler[i]; B = a.kareler[i + 1]; uu = Math.min(1, Math.max(0, (u0 - A.t) / (B.t - A.t)));
        if (a.akici) { // tek akış: ara karelerde durmaz (Catmull-Rom); aynı konumdaki iki kare arası bekleme
          const K = a.kareler, P = (j) => K[Math.max(0, Math.min(K.length - 1, j))], l = uu;
          const f = (p0, p1, p2, p3) => 0.5 * (2 * p1 + (-p0 + p2) * l + (2 * p0 - 5 * p1 + 4 * p2 - p3) * l * l + (-p0 + 3 * p1 - 3 * p2 + p3) * l * l * l);
          const cr = (ad) => { const p0 = P(i - 1)[ad], p1 = P(i)[ad], p2 = P(i + 1)[ad], p3 = P(i + 2)[ad];
            if (!Array.isArray(p1)) return f(p0, p1, p2, p3);
            if (ad === 'poz' && p1.every((v, k) => v === p2[k])) return p1; // bekleme
            return p1.map((_, k) => f(p0[k], p1[k], p2[k], p3[k])); };
          A = B = { poz: cr('poz'), bak: cr('bak'), fov: cr('fov'), pozM: K[0].pozM && cr('pozM'), bakM: K[0].bakM && cr('bakM'), arac: K[0].arac !== undefined ? cr('arac') : undefined };
        } }
      const u = uu * uu * (3 - 2 * uu);
      let poz, bak;
      let icerde = false, gozYakin = false;
      if (a.tip === 'arac') {
        const { fx, fz, rx, rz } = ileriSag(k.yon ?? 0), m = window.__araba?.model;
        let b = [k.x, k.y, k.z];
        // goz: konumlar sürücünün gözüne göre (oyunun kabin kamerası noktası; kabin içi çekimler için)
        if (a.goz && m?.kabinGoz) { const v = kam.position.clone(); m.kabinGoz(v); b = [v.x, v.y, v.z]; }
        const yer = (o) => [b[0] + fx * o[0] + rx * o[2], b[1] + o[1], b[2] + fz * o[0] + rz * o[2]];
        const op = karis(A.poz, B.poz, u);
        poz = yer(op); bak = yer(karis(A.bak, B.bak, u));
        if (a.goz) { // lüks araba kabini göze göre: ileri −0.45..1.0, sağ −0.46..1.2, tavan +0.24
          icerde = op[0] > -0.45 && op[0] < 1.0 && op[2] > -0.46 && op[2] < 1.2 && op[1] < 0.24;
          gozYakin = Math.hypot(op[0], op[1], op[2]) < 0.3;
          if (m && window.__gozYakin !== gozYakin) m.icGorunum?.(gozYakin); // gösterge ibreleri ve baş (kabin kamerası gibi)
        }
      } else if (a.tip === 'izle') { // kamera yerde sabit, bakış araca göre (yükselen balonu izler)
        const { fx, fz, rx, rz } = ileriSag(k.yon ?? 0), o = karis(A.bak, B.bak, u);
        poz = karis(A.pozM, B.pozM, u); bak = [k.x + fx * o[0] + rx * o[2], k.y + o[1], k.z + fz * o[0] + rz * o[2]];
      } else if (a.tip === 'sepet') { // araçla birlikte (dünya eksenlerinde kayık), bakış dünyada bir noktaya (balondan dağa)
        const o = karis(A.poz, B.poz, u); poz = [k.x + o[0], k.y + o[1], k.z + o[2]]; bak = karis(A.bak, B.bak, u);
      } else { poz = karis(A.pozM, B.pozM, u); bak = karis(A.bakM, B.bakM, u);
        // arac (0..1, karelerde): bakış araca doğru kayar (kamera yükselirken arabayı kadrajda tutar)
        const w = A.arac === undefined ? 0 : A.arac + ((B.arac ?? A.arac) - A.arac) * u;
        if (w > 0) bak = karis(bak, [k.x, k.y + 0.8, k.z], Math.min(1, w)); }
      if (!a.mutlak) poz[1] = Math.max(poz[1], window.__zemin.y(poz[0], poz[2]) + 0.5); // yamaçta kamera toprağın altına inmesin (zindan: mutlak)
      const fov = A.fov + (B.fov - A.fov) * u;
      if (Math.abs(kam.fov - fov) > 1e-3) { kam.fov = fov; kam.updateProjectionMatrix(); }
      window.__gozYakin = gozYakin;
      { const yag = window.__sahne.getObjectByName('hava_yagmur'); // kamera kabindeyken yağmur çizgileri arabanın içine yağmasın
        if (yag && icerde) { yag.visible = false; window.__yagGizli = true; } else if (yag && window.__yagGizli) { yag.visible = true; window.__yagGizli = false; } }
      kam.position.set(poz[0], poz[1], poz[2]);
      kam.lookAt(bak[0], bak[1], bak[2]);
    };
  });

  await sayfa.evaluate(() => {
    window.__serit = (x, z, yon, sol = false) => { // haritadaki yol çizgisine göre sağ (ya da iç/sollama) şeridin ortası (m, sağa +)
      const sag = [-Math.cos(yon), Math.sin(yon)], gruplar = []; let b = null;
      for (let d = -18; d <= 18.01; d += 0.5) { const a = window.__oyun.zeminTuru(x + sag[0] * d, z + sag[1] * d) === 'asfalt';
        if (a && b === null) b = d; if (!a && b !== null) { if (d - b >= 3) gruplar.push([b, d - 0.5]); b = null; } }
      if (b !== null) gruplar.push([b, 18]);
      if (!gruplar.length) return 0;
      const orta = (g) => (g[0] + g[1]) / 2;
      let g = gruplar.reduce((a, c) => (Math.abs(orta(a)) < Math.abs(orta(c)) ? a : c)); // çizgiye en yakın asfalt
      const komsu = gruplar.find((c) => c !== g && Math.abs(orta(c) - orta(g)) < 16);
      if (komsu && orta(komsu) > orta(g)) g = komsu; // bölünmüş yol: sağdan gidilir
      return orta(g) + (sol ? -1 : 1) * (g[1] - g[0]) / 4;
    };
  });

  // saati durdur: bundan sonra oyun yalnız bizim ilerlettiğimiz kadar ilerler
  await sayfa.clock.pauseAt(new Date((await sayfa.evaluate(() => Date.now())) + 5000)); // yavaş makinede istek varana dek saat ilerler: pay bırak
  const ISINMA = Number(arg('--isinma', YEREL ? 240 : 120)); // sahne başına ısınma karesi (yükleme, ayrıntı düzeyi)

  // tuşlar ve otopilot: A yönü artırır (sola), D azaltır (sağa); hedef yolda 12 m ilerideki nokta
  const basili = new Set();
  const tus = async (kod, ac) => { if (ac && !basili.has(kod)) { await sayfa.keyboard.down(kod); basili.add(kod); } else if (!ac && basili.has(kod)) { await sayfa.keyboard.up(kod); basili.delete(kod); } };
  const birak = async () => { for (const k of [...basili]) await tus(k, false); };
  const otopilot = async (sr) => { const yol = sr.yol, ileri = sr.ileri ?? 12, esik = sr.esik ?? 0.05;
    const k = await sayfa.evaluate(() => window.__sinemaK);
    if (!k) return;
    let en = 0; for (let i = 1; i < yol.length; i++) if (Math.hypot(yol[i][0] - k.x, yol[i][1] - k.z) < Math.hypot(yol[en][0] - k.x, yol[en][1] - k.z)) en = i;
    let j = en, d = 0; while (j < yol.length - 1 && d < ileri) { d += Math.hypot(yol[j + 1][0] - yol[j][0], yol[j + 1][1] - yol[j][1]); j++; }
    const hedef = Math.atan2(yol[j][0] - k.x, yol[j][1] - k.z), fark = Math.atan2(Math.sin(hedef - k.yon), Math.cos(hedef - k.yon));
    await tus('KeyA', fark > esik); await tus('KeyD', fark < -esik);
  };
  // hız sınırı (km/sa; gaz bırakılır, düşünce yeniden basılır) ve durma noktası ([x, z, yön]: geçilince gaz bırakılır, el freni çekilir)
  const surusKontrol = async (sr, u) => {
    if (!sr._aktif) return; // yalnız gaza basılması gereken andan sonra (ısınmada araç yerinde bekler)
    if (sr.fren) { // fren kesiti: gaz bırakılır, S basılı (stop lambaları yanar); kesit bitince gaz yeniden
      const f = sr.fren.some(([a, b]) => u >= a && u <= b);
      await tus('KeyS', f);
      if (f) { await tus('KeyW', false); return; }
      if (!sr.hizSinir) await tus('KeyW', true);
    }
    const k = await sayfa.evaluate(() => ({ ...window.__sinemaK, hiz: window.__oyun.hiz }));
    if (!k) return;
    if (sr.dur && !sr._durdu && (k.x - sr.dur[0]) * Math.sin(sr.dur[2]) + (k.z - sr.dur[1]) * Math.cos(sr.dur[2]) > 0) sr._durdu = true;
    if (sr._durdu) { await tus('KeyW', false); await tus('Space', true); return; }
    if (sr.hizSinir) await tus('KeyW', k.hiz < sr.hizSinir);
  };
  const yuruBaslat = async (s) => {
    s._yuru = true;
    await sayfa.evaluate((y) => { window.__kolBagli = false; window.__yayaSinema = { yol: y.yol.map((p) => [...p]), hiz: y.hiz, donus: y.donus, bak: y.bak }; }, s.yuru);
  };
  const adim = async (s, ms) => {
    if (s.yuru && !s._yuru && s._cekim && (s._u ?? 0) >= s.yuru.bas) await yuruBaslat(s); // yaya yürüyüşü (ornek/kipler/yaya.js __yayaSinema)
    if (s.surus?.hizSinir || s.surus?.dur || s.surus?.fren) await surusKontrol(s.surus, s._u ?? 0);
    if (s.surus?.yol) await otopilot(s.surus);
    await sayfa.clock.runFor(ms);
  };

  const seritYerlestir = async (s) => { // araç şeridin ortasına; önündeki 500 m için şerit ortası rotası (otopilot izler)
    for (let i = 0; i < 20; i++) await sayfa.clock.runFor(1000 / 60);
    const [x0, z0, y0] = s.mod === 'minibusYol' ? s.yol : s.git;
    const r = await sayfa.evaluate(([x0, z0, y0, mb, sol]) => {
      const f = [Math.sin(y0), Math.cos(y0)], sg = [-Math.cos(y0), Math.sin(y0)], yol = [];
      for (let d = 0; d <= 500; d += 20) { const x = x0 + f[0] * d, z = z0 + f[1] * d, o = window.__serit(x, z, y0, sol); yol.push([x + sg[0] * o, z + sg[1] * o]); }
      const [x, z] = yol[0];
      if (mb) window.__sofor.kip.konumla(x, z, y0); else window.__oyun.testGit(x, z, 'arac', y0);
      return { yol, kayma: window.__serit(x0, z0, y0, sol) };
    }, [x0, z0, y0, s.mod === 'minibusYol', s.serit === 'sol']);
    s.surus = { ...(s.surus ?? {}), yol: s.surus?.otopilotYok ? null : r.yol, ileri: 30, esik: 0.02 };
    console.log(`  şerit: ${r.kayma.toFixed(1)} m sağa`);
  };
  const sahneler = SAHNELER.map((s) => ({ renk: RENK, plaka: PLAKA, ...s })).filter((s) => !SECILEN?.length || SECILEN.includes(s.id));
  for (const s of sahneler) {
    const t1 = Date.now();
    await birak();
    if (await sayfa.evaluate(() => window.__konusma?.aktif)) { // önceki sohbet çekimi yarıda kaldıysa kapat
      await sayfa.evaluate(() => window.__konusma.gec());
      for (let i = 0; i < 30; i++) await sayfa.clock.runFor(1000 / 60);
    }
    await sayfa.evaluate(async (s) => {
      const o = window.__oyun;
      window.__hava?.ayarla?.(s.hava, { aninda: true, otomatik: false });
      const el = document.getElementById('fotoSaat');
      if (el) { el.disabled = false; el.value = String(s.saat); el.dispatchEvent(new Event('input')); }
      const g = window.__garaj?.garaj; if (s.mod !== 'galeri' && g?.acikMi?.()) g.kapat();
      document.documentElement.classList.toggle('r3-av', s.mod === 'av'); document.documentElement.classList.toggle('r3-galeri', s.mod === 'galeri');
      if (s.mod === 'av' || s.mod === 'galeri') { /* betikte kurulur (aşağıda) */ }
      else if (s.mod === 'devam') { if (s.binisAtla) window.__sofor?.binisAtla(); /* önceki sahnenin aracı ve kipi sürer */ }
      else if (s.mod === 'minibus' || s.mod === 'minibusYol') window.__sofor?.minibuseBin();
      else if (s.mod === 'dozer') o.testGit(7900, -13000, 'yaya'); // şantiye yüklenince dozerin yanına geçilir (yeri oyundan okunur)
      else if (s.mod === 'balon') o.testGit(-2398, -2198, 'yaya');
      else if (s.mod === 'zindan') { // avludaki zindan kapısından iner (oyuncu merdivenin başında)
        const u = window.__sahne.getObjectByName('saray').userData, zg = u.zindanGirisi, [x, z] = u.dunyaya(zg.lx - 1.6, zg.lz);
        o.testGit(x, z, 'yaya', 0); o.zindanGir();
      }
      else if (s.koy) {
        if (o.kip !== 'arazi') o.koyGit(s.koy, 'arazi');
        const y = s.surus?.yol ?? null, i = s.yer ?? 0;
        if (y) window.__arazi?.konumla(y[i][0], y[i][1], Math.atan2(y[i + 1][0] - y[i][0], y[i + 1][1] - y[i][1]));
      } else if (s.yaya) { // araba park yerinde (bırakıldığı yerde durur), oyuncu yaya
        if (s.arac) window.__garaj?.aracUygula(s.arac, s.renk, s.plaka);
        if (s.park) o.testGit(s.park[0], s.park[1], 'arac', s.park[2]);
        o.testGit(s.yaya[0], s.yaya[1], 'yaya', s.yaya[2]);
      } else { if (s.arac) window.__garaj?.aracUygula(s.arac, s.renk, s.plaka); o.testGit(s.git[0], s.git[1], 'arac', s.git[2]); }
      window.__yayaSinema = s.yaya ? { bak: s.yaya[2] } : null; // yaya: yerinde durur (yürüyüşü betik başlatır)
      window.__kolBagli = !!s.kolBagli; // düşünceli duruş: kollar bağlı (ornek/glb-karakter.js)
      if (o.kip === 'arac') window.__araba?.model?.icGorunum?.(false); window.__gozYakin = false; // kabin görünümü kapalı başlar (göze yakın çekimde kanca açar)
      const kam = JSON.parse(JSON.stringify(s.kam));
      // taban: [x, z] — bütün yükseklikler o noktanın yüzeyine göre (kafe terası); yoksa her nokta kendi zeminine göre
      const tabanY = kam.tabanY ?? (kam.taban ? window.__zemin.yuzeyY(kam.taban[0], kam.taban[1]) : null); // tabanY: mutlak (saray avlusu, zindan)
      if (kam.tip === 'sabit' || kam.tip === 'izle') for (const p of [kam.bas, kam.son, ...(kam.kareler ?? [])]) {
        const y = (x, z) => tabanY ?? window.__zemin.y(x, z);
        p.pozM = [p.poz[0], y(p.poz[0], p.poz[2]) + p.poz[1], p.poz[2]];
        if (kam.tip === 'sabit') p.bakM = kam.bakKam ? [p.bak[0], p.pozM[1] + p.bak[1], p.bak[2]] : [p.bak[0], y(p.bak[0], p.bak[2]) + p.bak[1], p.bak[2]];
      }
      // trafikYok: kasaba trafiği kapalı (araçlar hazır değil sayılır: güncellenmez, çizilmez, çarpışmaz, yansıması olmaz)
      const dl = window.__dolmus; // dolmuşlar da: güncellenmez, çarpışmaz, görünmez
      if (dl && s.trafikYok) { dl._g ??= dl.guncelle; dl._c ??= dl.carpisma; dl.guncelle = () => {}; dl.carpisma = () => {}; dl.grup.visible = false; }
      else if (dl?._g) { dl.guncelle = dl._g; dl.carpisma = dl._c; }
      const tr = window.__trafik?.araclar ?? [];
      for (const t of tr) {
        if (s.trafikYok && t.hazir) { t.hazir = false; t._sinemaKapali = true; t.grup.visible = false; }
        else if (!s.trafikYok && t._sinemaKapali) { t.hazir = true; t._sinemaKapali = false; }
      }
      window.__sinemaAyar = s.mod === 'av' || s.mod === 'galeri' ? null : kam; window.__sinemaU = 0; // av: oyunun birinci şahıs kamerası
    }, { ...s, surus: s.surus ? { ...s.surus, yol: s.surus.yol ?? null } : null, hazirla: null, her: null });
    if (s.mod === 'av') { // Ava çık (Yiğityatağı dağı): yükleme bitene dek kare ilerlet
      if (!(await sayfa.evaluate(() => document.documentElement.classList.contains('av-kip')))) {
        await sayfa.evaluate(() => { window.__avaCik(); }); // söz beklenmez: saat duruk, yükleme ancak kare ilerletilince sürer
        let i = 0; for (; i < 9000 && !(await sayfa.evaluate(() => document.documentElement.classList.contains('av-kip') && getComputedStyle(document.getElementById('durum')).display === 'none')); i++) await sayfa.clock.runFor(1000 / 60);
        console.log(`  av sahası: ${i} karede yüklendi`);
      }
      await sayfa.evaluate(() => { window.__r3Hedef = null; const y = document.getElementById('avYardim'); if (y) y.style.display = 'none'; });
    }
    if (s.mod === 'galeri') { // vitrin: her aracı bir kez derle (çekimde geçişler anında olsun), Lüks GT ile başla
      await sayfa.evaluate(() => window.__garaj.garaj.ac({ kip: 'galeri', tur: 'luks' }));
      for (const t of ['suv', 'sportif', 'hiper', 'luks']) {
        for (let i = 0; i < 45; i++) await sayfa.clock.runFor(1000 / 60);
        await sayfa.evaluate((t) => document.querySelector(`.ag-g-kart[data-tur="${t}"]`)?.click(), t);
      }
    }

    if (s.serit && s.mod !== 'minibusYol') await seritYerlestir(s);
    { // oyunun kamera kipi: oyunKabin sahnesinde 'Kabin', diğerlerinde kabinden çıkılır (C kamera kiplerini döndürür)
      const ister = !!s.kam.oyunKabin;
      for (let i = 0; i < 6; i++) {
        await sayfa.clock.runFor(1000 / 60);
        const ad = await sayfa.evaluate(() => window.__kameraAd?.() ?? '');
        if (ister ? ad === 'Kabin' : ad !== 'Kabin') break;
        await sayfa.evaluate(() => { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC', key: 'c', bubbles: true })); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyC', key: 'c', bubbles: true })); });
      }
      if (ister) console.log(`  kamera: ${await sayfa.evaluate(() => window.__kameraAd?.())}`);
      if (ister && process.env.SURUCU_TANI) { for (let i = 0; i < 120; i++) await sayfa.clock.runFor(1000 / 60);
        console.log('  sürücü:', await sayfa.evaluate(() => { const o = []; window.__araba.model.grup.traverse((m) => { if (m.isSkinnedMesh || /surucu/.test(m.name)) { let v = m.visible; for (let p = m.parent; p; p = p.parent) v = v && p.visible; o.push(`${m.name || m.type}:${m.visible ? 1 : 0}/${v ? 1 : 0}`); } }); return o.join(' '); }));
        console.log('  kesme:', await sayfa.evaluate(async () => { const { KESME } = await import('/glb-karakter.js'); const k = KESME.value; const c = window.__kamera?.position ?? null; return JSON.stringify({ k: [k.x, k.y, k.z, k.w].map((v) => +v.toFixed(2)), sahip: !!KESME.sahip }); }));
        await sayfa.screenshot({ path: path.join(CIK, 'tani-kesmeli.png') });
        console.log('  konumlar:', await sayfa.evaluate(() => { const r = {}; const f = (v) => v.toArray().map((x) => +x.toFixed(2));
          const g = window.__araba.model.grup; r.arac = f(g.getWorldPosition(g.position.clone()));
          g.traverse((m) => { if (m.isSkinnedMesh && m.name === 'govde') { const b = m.skeleton.bones; for (const ad of ['hand_l', 'hand_r', 'head', 'pelvis']) { const k = b.find((x) => x.name === ad); if (k) r[ad] = f(k.getWorldPosition(k.position.clone())); }
            r.mesh = f(m.getWorldPosition(m.position.clone())); r.bindMode = m.bindMode; r.kemikKok = b[0]?.parent?.name; let p = b[0]; while (p.parent) p = p.parent; r.kokTur = p.type + ':' + p.name; } });
          const sim = window.__araba.model.direksiyon; if (sim) { sim.updateWorldMatrix(true, false); r.R = sim.userData?.yaricap?.(0); g.traverse((m) => { if (m.isSkinnedMesh && m.name === 'govde') for (const ad of ['hand_l', 'thigh_l', 'calf_l', 'foot_l', 'calf_r']) { const k = m.skeleton.bones.find((x) => x.name === ad); if (k) r['s_' + ad] = f(sim.worldToLocal(k.getWorldPosition(k.position.clone()))); } }); }
          r.diz = window.__surucuDiz; return JSON.stringify(r); }));
        await sayfa.evaluate(async () => { const { KESME } = await import('/glb-karakter.js'); KESME._w = KESME.value.w; KESME.value.w = 0; window.__kesmeKapali = true; });
        await sayfa.screenshot({ path: path.join(CIK, 'tani-kesmesiz.png') }); }
    }
    if (s.kam.seritKam) { // izle kamerası şerit rotasına göre: arabanın gideceği çizginin önünde ve solunda (araba yanından geçer)
      const sk = s.kam.seritKam, yol = s.surus.yol, i = Math.floor(sk.ileri / 20), t = (sk.ileri % 20) / 20, y0 = s.git[2];
      const p = [yol[i][0] + (yol[i + 1][0] - yol[i][0]) * t, yol[i][1] + (yol[i + 1][1] - yol[i][1]) * t];
      const c = [p[0] + Math.cos(y0) * sk.sol, p[1] - Math.sin(y0) * sk.sol];
      await sayfa.evaluate(([c, h]) => { const a = window.__sinemaAyar, y = window.__zemin.y(c[0], c[1]); a.bas.pozM = [c[0], y + h[0], c[1]]; a.son.pozM = [c[0], y + h[1], c[1]]; }, [c, sk.y]);
    }
    if (s.far) { await sayfa.keyboard.press('KeyJ'); } // farlar (aç/kapa; sonraki köy sahnelerinde açık kalır)
    // tutulan tuş "tekrar" olarak gönderilir: oyunun tek basışlık kısayollarını (K garaj, M ses, G ev) tetiklemez, sürüş girdisi olarak işler
    const tekrar = (kod, ac) => sayfa.evaluate(([kod, ac]) => dispatchEvent(new KeyboardEvent(ac ? 'keydown' : 'keyup', { code: kod, key: kod.replace('Key', '').toLowerCase(), repeat: ac, bubbles: true })), [kod, ac]);
    if (s.mod === 'dozer' || s.mod === 'balon') { // yürüyerek gelinen araca F ile binilir (şantiye/balon alanı yüklenene dek beklenir)
      const ad = s.mod === 'dozer' ? 'santiye_tumu' : 'balon_alani';
      for (let i = 0; i < 900 && !(await sayfa.evaluate((ad) => !!window.__sahne.getObjectByName(ad)?.visible, ad)); i++) await sayfa.clock.runFor(1000 / 60);
      if (s.mod === 'dozer') await sayfa.evaluate(() => { const m = window.__oyun.santiye.makineler.dozer; window.__oyun.testGit(m.x + 1.5, m.z + 1.5, 'yaya'); });
      for (let i = 0; i < 30; i++) await sayfa.clock.runFor(1000 / 60);
      await sayfa.keyboard.press('KeyF');
      for (let i = 0; i < 20; i++) await sayfa.clock.runFor(1000 / 60);
      if (s.mod === 'dozer') { await tekrar('KeyG', true); for (let i = 0; i < 55; i++) await sayfa.clock.runFor(1000 / 60); await tekrar('KeyG', false); } // bıçak iner
    }
    if (s.yukselKare) { // balon: brülörle yüksel (Boşluk), sonra bırak; yükseklikte süzülür
      await tus('Space', true); for (let i = 0; i < s.yukselKare; i++) await sayfa.clock.runFor(1000 / 60); await tus('Space', false);
    }
    if (s.mod === 'minibus' || s.mod === 'minibusYol') { // teklif gelene dek bekle (durakta, köy verisi yüklü)
      for (let i = 0; i < 600 && !(await sayfa.evaluate(() => window.__sofor?.durum()?.teklifler?.length)); i++) await sayfa.clock.runFor(1000 / 60);
    }
    if (s.mod === 'minibusYol') { // yolcular binmiş sayılır (kapı kapanır, koltuklar dolar), minibüs dağ yoluna, sağ şeride
      await sayfa.evaluate((y) => {
        const so = window.__sofor; so.teklifSec(0); so.binisAtla();
        so.kip.konumla(y[0], y[1], y[2]); // şeride yerleştirme sonra (s.serit)
        window.__sinemaYolcu = 14;
      }, s.yol);
      if (s.serit) await seritYerlestir(s);
    } else await sayfa.evaluate(() => { window.__sinemaYolcu = 0; });
    // ısınma: yükleme ve ayrıntı düzeyi otursun; araç sürülecekse son kareler gaz basılı (çekime hızla girer)
    const n = s.isinma ?? ISINMA, once = s.surus?.oncedenKare ?? 0, tk = Date.now();
    for (let i = 0; i < n; i++) {
      if (i === n - once) { await tus('KeyW', true); if (s.surus) s.surus._aktif = true; }
      if (s.surus?.yakOnce && i === n - s.surus.yakOnce) await tus('Space', true);
      if (s.yuru?.oncedenKare && !s._yuru && i === n - s.yuru.oncedenKare) await yuruBaslat(s);
      await adim(s, 1000 / 60);
    }
    const kareMs = Math.round((Date.now() - tk) / n);
    if (s.yaya || s.mod === 'zindan') { // GLB karakter (MakeHuman) yüklenene dek: yüklenmezse çizim karakter görünür
      let i = 0; for (; i < 900 && (await sayfa.evaluate(() => window.__yayaKarakter?.gorunen === 'cizim')); i++) await sayfa.clock.runFor(1000 / 60);
      if (i) console.log(`  karakter: ${await sayfa.evaluate(() => window.__yayaKarakter?.gorunen)} (${i} kare beklendi)`);
    }
    if (s.hazirla) { await s.hazirla(sayfa); for (let i = 0; i < 20; i++) await sayfa.clock.runFor(1000 / 60); }
    if (s.sohbet) { // Apo ile sohbet: akış yalnız istenen cümleler (a31 → o14 → a32), baş sallama sesin zarfından; a31 başında t = 0
      await sayfa.evaluate(async ([soyle, zarf]) => {
        const { AKIS, CUMLELER } = await import('/konusmalar/cay-ocagi.js');
        CUMLELER.sus ??= { kim: 'oyuncu', ku: '', tr: '' }; // 1,3 sn sessizlik: karşılıklı oturup bakışırlar
        CUMLELER.a31b ??= { kim: 'apo', grup: 'hikaye', ku: 'Rêya mezin bernede, ya ku ne karê te be pirs neke, û hêrsa xwe heta sibê bihêle.', tr: 'Ana yoldan ayrılma, seni ilgilendirmeyeni sorma, öfkeni sabaha bırak.' };
        CUMLELER.a31c ??= { ...CUMLELER.a31b }; // 3. Reels: aynı öğütler, aralarında duraksayarak (ses dosyası a31c.mp3)
        AKIS.giris = () => 'tanitim';
        AKIS.tanitim = { eylem: 'cayKoy', soyle, son: true };
        window.__zarf = zarf;
        window.__sahteSiddet = (id, t) => { const z = window.__zarf[id]; return z ? z[Math.min(z.length - 1, Math.max(0, Math.floor(t * 30)))] : 0; };
      }, [s.sohbet.soyle, ZARF]);
      await sayfa.keyboard.press('KeyF');
      let i = 0;
      for (; i < 900 && (await sayfa.evaluate(() => window.__konusma?.ekran?.satir)) !== s.sohbet.soyle[0]; i++) await sayfa.clock.runFor(1000 / 60);
      if (i >= 900) throw new Error(`${s.id}: sohbet başlamadı (${await sayfa.evaluate(() => JSON.stringify(window.__oyun.etkilesim))})`);
      await sayfa.evaluate(() => window.__konusma.satirOrani(0));
      for (let k = 0; k < Math.round(s.sohbet.atla * 60); k++) await sayfa.clock.runFor(1000 / 60);
      console.log(`  sohbet: ${i} karede başladı, ${s.sohbet.atla} sn atlandı`);
    }
    s._cekim = true;

    if (KARELER && !ANLAR.length) {
      await sayfa.evaluate(() => { window.__sinemaU = 1; });
      await adim(s, 1000 / 60);
      await sayfa.screenshot({ path: path.join(CIK, `${s.id}.png`), timeout: 180000 });
    } else {
      // video: her kare 1/30 sn; kareler doğrudan ffmpeg'e akar. --kareler --anlar: sahne video gibi oynar, yalnız o anlarda kare alınır
      const N = Math.round(s.sure * FPS), mp4 = path.join(CIK, `${s.id}.mp4`);
      const anKare = new Map(ANLAR.map((u, i) => [Math.round(u * (N - 1)), i]));
      const ff = VIDEO ? spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', mp4], { stdio: ['pipe', 'inherit', 'inherit'] }) : null;
      const bitti = ff ? new Promise((c) => ff.on('close', c)) : Promise.resolve();
      if (s.surus?.gaz) { await tus('KeyW', true); s.surus._aktif = true; }
      if (s.surus?.yak) await tus('Space', true);
      if (s.mod === 'minibus') await sayfa.evaluate(() => window.__sofor?.teklifSec(0)); // kapı açılır, köylüler biner
      let son = null; const zaman = [];
      for (let f = 0; f < N; f++) {
        if (s.sohbet) zaman.push(await sayfa.evaluate(() => window.__konusma?.ekran?.satir ?? null));
        if (f === s.simsekKare) await sayfa.evaluate(() => { const h = window.__hava; let i = 0; while (h.durum().simsek === 0 && i++ < 120) h.guncelle(0.5); });
        s._u = N > 1 ? f / (N - 1) : 1;
        await sayfa.evaluate((u) => { window.__sinemaU = u; }, s._u);
        if (s.her) await s.her(sayfa, s._u, f, N);
        await adim(s, 1000 / FPS);
        if (ff) {
          son = await sayfa.screenshot({ type: 'jpeg', quality: 93, timeout: 180000 });
          if (!ff.stdin.write(son)) await new Promise((c) => ff.stdin.once('drain', c));
        } else if (anKare.has(f)) await sayfa.screenshot({ path: path.join(CIK, `${s.id}-${anKare.get(f) + 1}.png`), timeout: 180000 });
      }
      if (ff) { ff.stdin.end(); await bitti; fs.writeFileSync(path.join(CIK, `${s.id}-son.jpg`), son); }
      if (s.sohbet) fs.writeFileSync(path.join(CIK, `${s.id}-zaman.json`), JSON.stringify({ atla: s.sohbet.atla, fps: FPS, satir: zaman }));
    }
    const d = await sayfa.evaluate(() => ({ kip: window.__oyun.kip, x: window.__oyun.x, z: window.__oyun.z, hiz: Math.round(window.__oyun.hiz) }));
    console.log(`✓ ${s.id.padEnd(7)} (${sure(t1)}; ısınma karesi ${kareMs} ms; kip=${d.kip} x=${d.x} z=${d.z} hız=${d.hiz} km/sa)`);
  }
  await birak();
} finally {
  await tarayici?.close();
  sunucu.kill();
}
