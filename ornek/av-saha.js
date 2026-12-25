// Av sahası: Yiğityatağı dağı (Doğubayazıt'ın güneydoğusu; OSM köyü ~2020 m, gerçek DEM 1715–2330 m). Vadideki Kargakonmaz'dan
// köye kıvrıla kıvrıla çıkan asfalt köy yolu ve köyün güneybatısında sırta tırmanan toprak yol (ikisi de OSM, köy modülü çizer).
// Uydu örtüsü burada çayır ve çıplak; oyun dik yamaçlara orman diker: aşağıda meşe–çam–kavak karışık, yukarıda sarıçam,
// 2300 m'de ağaç sınırı (seyrek, bodur). Köyün çevresi ve yumuşak omuzlar otlak/tarla kalır; dik yerlerde kaya çıkıntıları.
// Yükseklerde yer yer kar tutmuş (mevsime göre kar çizgisi: ilkbahar 2160, güz 2230, yaz 2300 m; kışın her yer karlı).
// Sırttaki düzlükte, toprak yolun kenarındaki açıklıkta oyuncunun arabası, saman balyalı traktör ve odun yığını durur.
// Çayırlarda iki pusu kulesi; devrik ağaçlar, kütükler.
//  · Ağaçlar: sarıçam, kavak, meşe (av-agac.js). Her tür için yakın (ayrıntılı) ve uzak (sade) InstancedMesh; örnek listesi
//    kamera kıpırdayınca yeniden yazılır (uzaklık + bakış açısı süzgeci): ormanda ~10–12 çizim.
//  · Mevsim: kışın kavak yapraksız, meşelerin bir kısmında kuru kahve yaprak, çam katlarında kar; güzün sarı/turuncu.
//  · Çarpışma: gövde/kaya/kütük çemberleri 8 m'lik ızgarada; mermi engeli (ızgarada ışın yürüyüşü) ve arazi.
//  · Hayvanlar (av-hayvan.js) burada yaşar; oyuncudan 1,6 km uzakta durur, 3 km uzakta saha gizlenir.
import * as THREE from './lib/three.module.js';
import { dokuEkle } from './stiller/ortak.js';
import * as AG from './av-agac.js';
import { ortamIsigi, AV_ORTAM, karLekesiEkle, AV_KAR, dalKariEkle } from './av-agac.js';
import { hayvanlarKur } from './av-hayvan.js';
import { kekliklerKur } from './av-kus.js';
import { ayakIziKur } from './av-ayakizi.js';
import { avSesiKur } from './av-ses.js';
import { aracModeliOlustur } from './araclar-modeller.js';
import { aracOturt, gorunenYuzey } from './teker-temas.js';
import { aracKutusuOlc, sabitAracEkle } from './arac-engel.js';
import { zeminDokula, kayaDokula } from './av-zemin.js';
import { dalAtlasi, camKartGeometrisi, camUzakKartGeometrisi, uzakDokuCiz, silindirUV, yaprakKartGeometrisi, kartAtlasi, caliKartGeometrisi } from './av-agac-kart.js';
import { doku, varlikAyarla } from './varlik.js';
import { gokKur } from './av-gok.js';
import { cimenKur } from './av-cimen.js';

// Bölgeler: köyün güneyindeki yamaçlar (vadiye iner) ve batıdaki yüksek yamaç (yaylaya çıkar); üst üste binerler (dikiş olmasın)
const BOLGELER = [{ x0: 10100, x1: 12450, z0: 11040, z1: 11960 }, { x0: 10100, x1: 10950, z0: 11800, z1: 13100 }];
const IC = { x0: 10100, x1: 12450, z0: 11040, z1: 13100 }; // kapsayan kutu
const DIS = { x0: 10040, x1: 12500, z0: 10990, z1: 13150 }; // ağaçlar (kenar şeridi dahil)
const bolgede = (x, z, pay = 0) => BOLGELER.some((b) => x > b.x0 + pay && x < b.x1 - pay && z > b.z0 + pay && z < b.z1 - pay);
const kenarUzak = (x, z) => Math.max(...BOLGELER.map((b) => Math.min(x - b.x0, b.x1 - x, z - b.z0, b.z1 - z))); // içeride +
const merkezYakin = (x, z) => { let en = BOLGELER[0], ed = Infinity; for (const b of BOLGELER) { const d = Math.hypot(x - (b.x0 + b.x1) / 2, z - (b.z0 + b.z1) / 2); if (d < ed) { ed = d; en = b; } } return { x: (en.x0 + en.x1) / 2, z: (en.z0 + en.z1) / 2 }; };
// çayırlar: alt (1810 m), orta düzlük (1890), yüksek (2200–2250) ve kuzeyde yayla kenarı (2235); sırttaki açıklık ayrıca (ACIKLIK)
const CAYIRLAR = [{ x: 12100, z: 11190, r: 58 }, { x: 11740, z: 11130, r: 55 }, { x: 10340, z: 11140, r: 55 }, { x: 10640, z: 12970, r: 60 }, { x: 11200, z: 11300, r: 40 }];
const ACIKLIK_M = { x: 10735, z: 11290 }; // sırt düzlüğü (~2145 m), toprak yolun kenarı
export const AV_SAHASI = {
  ad: 'Av Sahası', not: 'Yiğityatağı dağı · tavşan, geyik', merkez: { x: (DIS.x0 + DIS.x1) / 2, z: (DIS.z0 + DIS.z1) / 2 },
  x: ACIKLIK_M.x, z: ACIKLIK_M.z, sinir: IC,
};

const KIS_CIPLAK = 1.01; // kışın meşelerin bu oranı yapraksız (hepsi: karlı ormanda yapraklı taç yaz ağacı gibi duruyordu)
const H = (x, z, t) => { let h = Math.imul((Math.floor(x * 3.1) | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((Math.floor(z * 2.7) | 0) + t * 7919, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const sn = (x, z, o) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = H(i, j, o), b = H(i + 1, j, o), c = H(i, j + 1, o), d = H(i + 1, j + 1, o), su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v); return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv; };
const fbm = (x, z, o = 0) => sn(x / 150, z / 150, o) * 0.55 + sn(x / 55, z / 55, o + 3) * 0.3 + sn(x / 20, z / 20, o + 7) * 0.15;
const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const nefes = () => new Promise((r) => setTimeout(r, 0));

// mermi ↔ tek engel, gerçek biçimiyle (d birim). Dönüş: { t, tur: 'agac' | 'tas', n: [x, y, z] } ya da null
//   ağaç gövdesi: yukarı incelen dikey silindir · direk, odun yığını, kütük: dikey silindir (kütüğün kesik üstü de)
//   kaya: yöne dönük elipsoit · devrik ağaç: yatık kapsül
function isinEngel(e, ox, oy, oz, dx, dy, dz, maxT) {
  const daire = (cx, cz, r) => {
    const fx = ox - cx, fz = oz - cz, a = dx * dx + dz * dz; if (a < 1e-12) return Infinity;
    const b = fx * dx + fz * dz, c = fx * fx + fz * fz - r * r, d = b * b - a * c; if (d < 0) return Infinity;
    return (-b - Math.sqrt(d)) / a;
  };
  if (e.tur === 'kaya') {
    const c = Math.cos(e.yon), s = Math.sin(e.yon), px = ox - e.x, py = oy - e.cy, pz = oz - e.z;
    const lx = (px * c - pz * s) / e.rx, ly = py / e.ry, lz = (px * s + pz * c) / e.rz;
    const vx = (dx * c - dz * s) / e.rx, vy = dy / e.ry, vz = (dx * s + dz * c) / e.rz;
    const a = vx * vx + vy * vy + vz * vz, b = lx * vx + ly * vy + lz * vz, cc = lx * lx + ly * ly + lz * lz - 1, d = b * b - a * cc;
    if (d < 0) return null; const t = (-b - Math.sqrt(d)) / a; if (t < 0.3 || t > maxT) return null;
    const hx = (lx + vx * t) / e.rx, hy = (ly + vy * t) / e.ry, hz = (lz + vz * t) / e.rz;
    const nx = hx * c + hz * s, nz = -hx * s + hz * c, L = Math.hypot(nx, hy, nz) || 1;
    return { t, tur: 'tas', n: [nx / L, hy / L, nz / L], ag: 'kaya' };
  }
  if (e.tur === 'devrik') {
    const ux = e.bx - e.ax, uy = e.by - e.ay, uz = e.bz - e.az, L2 = ux * ux + uy * uy + uz * uz;
    const wx = ox - e.ax, wy = oy - e.ay, wz = oz - e.az, b = dx * ux + dy * uy + dz * uz, d0 = dx * wx + dy * wy + dz * wz, e0 = ux * wx + uy * wy + uz * wz;
    const den = L2 - b * b; let tc = den > 1e-9 ? (e0 - b * d0) / den : 0; tc = Math.min(1, Math.max(0, tc)); const sc = b * tc - d0;
    const qx = ox + dx * sc - (e.ax + ux * tc), qy = oy + dy * sc - (e.ay + uy * tc), qz = oz + dz * sc - (e.az + uz * tc), m2 = qx * qx + qy * qy + qz * qz;
    if (m2 > e.rk * e.rk) return null;
    const sin = Math.sqrt(Math.max(0.04, 1 - (b * b) / L2)), t = sc - Math.sqrt(e.rk * e.rk - m2) / sin;
    if (t < 0.3 || t > maxT) return null;
    const px = ox + dx * t, py = oy + dy * t, pz = oz + dz * t, tp = Math.min(1, Math.max(0, ((px - e.ax) * ux + (py - e.ay) * uy + (pz - e.az) * uz) / L2));
    const nx = px - (e.ax + ux * tp), ny = py - (e.ay + uy * tp), nz = pz - (e.az + uz * tp), L = Math.hypot(nx, ny, nz) || 1;
    return { t, tur: 'agac', n: [nx / L, ny / L, nz / L], ag: 'devrik' };
  }
  // dikey silindirler
  // ağaç gövdesi yedi yüzlü: çember yarıçapı yüzlerin ortasına yakın (0,95) alınır, iz gövdeye yapışık dursun
  let r = e.tur === 'agac' ? e.r0 * 0.95 : e.r, t = daire(e.x, e.z, r);
  if (e.tur === 'agac' && Number.isFinite(t)) { const h = Math.min(1, Math.max(0, (oy + dy * t - e.y0) / e.h)); r = (e.r0 + (e.r1 - e.r0) * h) * 0.95; t = daire(e.x, e.z, r); }
  const ust = e.tur === 'kutuk' ? e.ust : e.y0 + e.h;
  if (Number.isFinite(t) && t >= 0.3 && t <= maxT) {
    const y = oy + dy * t;
    if (y >= e.y0 && y <= ust) { const hx = ox + dx * t - e.x, hz = oz + dz * t - e.z, L = Math.hypot(hx, hz) || 1; return { t, tur: 'agac', n: [hx / L, 0, hz / L], ag: e.tur === 'kutuk' ? 'kutuk' : null }; }
  }
  if (e.tur === 'kutuk' && dy < -1e-4) { // kesik üst yüz
    const tu = (ust - oy) / dy; if (tu >= 0.3 && tu <= maxT) { const hx = ox + dx * tu - e.x, hz = oz + dz * tu - e.z; if (hx * hx + hz * hz < r * r) return { t: tu, tur: 'agac', n: [0, 1, 0], ag: 'kutuk' }; }
  }
  return null;
}

// Mevsim tonları (yaprak ve çalı örnek rengi)
const TON = {
  kavak: { ilkbahar: '#86a650', yaz: '#5f8236', sonbahar: '#d8b23e', kis: '#6e675d' },
  mese: { ilkbahar: '#79a24a', yaz: '#4e7031', sonbahar: '#b3672b', kis: '#7d6446' },
  cali: { ilkbahar: '#729748', yaz: '#5a7a35', sonbahar: '#9b4a2b', kis: '#6a5a4b' },
};

function sallaEkle(m, guc, taban = 2) { // rüzgârda tepe salınımı (örnek konumuna göre evreli; yükseklikle artar)
  const eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => {
    eski?.(s, r);
    s.uniforms.uHavaZaman ??= (globalThis.__agridaHavaU?.zaman ?? { value: 0 });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uHavaZaman;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec2 ko = instanceMatrix[3].xz; float yk = max(0.0, transformed.y - ${taban.toFixed(1)});
        float w = sin(uHavaZaman * 1.25 + ko.x * 0.11 + ko.y * 0.07) + 0.5 * sin(uHavaZaman * 2.6 + ko.y * 0.19 - ko.x * 0.05);
        transformed.x += w * yk * yk * ${guc.toFixed(5)}; transformed.z += w * yk * yk * ${(guc * 0.6).toFixed(5)}; }
      #endif`);
  };
  m.customProgramCacheKey = () => (anahtar ? anahtar() : '') + 'salla' + guc + taban;
  return m;
}


export async function avSahasiKur(ctx, { mobil = false, durumYaz = () => {} } = {}) {
  const { sahne, zemin } = ctx;
  varlikAyarla({ mobil }); // telefonda küçük dokular (ornek/varlik/doku/512/)
  const ayr = mobil ? 0.6 : 1;
  const grup = new THREE.Group(); grup.name = 'av_sahasi';
  const ortu = (x, z) => { const iz = zemin.izgara(x, z); if (!iz?.ortu || iz.ad !== 'koy') return -1; const i = Math.round((x - iz.x0) / iz.dx), j = Math.round((z - iz.z0) / iz.dz); return iz.ortu[Math.min(iz.nz - 1, Math.max(0, j)) * iz.nx + Math.min(iz.nx - 1, Math.max(0, i))]; };
  const yerY = (x, z) => zemin.y(x, z);

  // ---------- malzemeler ----------
  const std = (ek) => new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, ...ek });
  const ignelikM = karLekesiEkle(ortamIsigi(sallaEkle(dokuEkle(std({ roughness: 0.9, side: THREE.DoubleSide }), [[0.7, 0.12], [3, 0.08]], { havaTur: 'genel' }), 0.0011, 5), 1.2));
  const yaprakM = karLekesiEkle(ortamIsigi(sallaEkle(dokuEkle(std({ roughness: 0.86 }), [[0.6, 0.14], [2.5, 0.08]], { havaTur: 'genel' }), 0.0014, 3), 1.2));
  const kabukM = karLekesiEkle(ortamIsigi(dokuEkle(std({ roughness: 0.95 }), [[0.25, 0.12], [1.2, 0.06]], { havaTur: 'genel' }), 1.2));
  const caliM = karLekesiEkle(ortamIsigi(sallaEkle(dokuEkle(std({ roughness: 0.9 }), [[0.4, 0.15]], { havaTur: 'genel' }), 0.02, 0.3), 1.2));

  // ---------- gerçek yollar (köy modülü) ve evler: ağaç ve donatı yollardan ve evlerden uzak durur ----------
  const yolBul = (x, z, pay) => ctx.koyler?.yolBul?.(x, z, pay) ?? null; // { yol, d (kaplama kenarından), s, t } ya da null
  const yolYakin = (x, z, pay) => !!yolBul(x, z, pay);
  const BH = 100, binaKova = new Map();
  for (const k of ctx.koyler?.koyler ?? []) for (const b of k.binalar ?? []) {
    const [bx, bz] = b.p[0]; if (bx < DIS.x0 - 400 || bx > DIS.x1 + 400 || bz < DIS.z0 - 400 || bz > DIS.z1 + 400) continue;
    const kk = Math.floor(bx / BH) * 100000 + Math.floor(bz / BH); if (!binaKova.has(kk)) binaKova.set(kk, []); binaKova.get(kk).push([bx, bz]);
  }
  const binaUzak = (x, z) => { let en = 1e9; const i = Math.floor(x / BH), j = Math.floor(z / BH); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (const [bx, bz] of binaKova.get((i + a) * 100000 + j + b) ?? []) en = Math.min(en, Math.hypot(bx - x, bz - z)); return en; };
  const egimAl = (x, z) => Math.hypot(yerY(x + 6, z) - yerY(x - 6, z), yerY(x, z + 6) - yerY(x, z - 6)) / 12;

  // ---------- açıklık: toprak yolun kenarında arabanın, traktörün ve odun yığınının yeri ----------
  const yk = yolBul(ACIKLIK_M.x, ACIKLIK_M.z, 60);
  let ex = ACIKLIK_M.x, ez = ACIKLIK_M.z, fx = 0, fz = 1;
  if (yk) { const sg = yk.s, L = Math.hypot(sg.bx - sg.ax, sg.bz - sg.az) || 1; fx = (sg.bx - sg.ax) / L; fz = (sg.bz - sg.az) / L; ex = sg.ax + (sg.bx - sg.ax) * yk.t; ez = sg.az + (sg.bz - sg.az) * yk.t; }
  let yanX = fz, yanZ = -fx; // yola dik; açıklığın olduğu yana çevir
  if ((ACIKLIK_M.x - ex) * yanX + (ACIKLIK_M.z - ez) * yanZ < 0) { yanX = -yanX; yanZ = -yanZ; }
  const yolY = (yk?.yol?.gen ?? 3.6) / 2, yonF = Math.atan2(fx, fz);
  const ACIKLIK = { x: ex + yanX * (yolY + 16), z: ez + yanZ * (yolY + 16), r: 30 };
  const park = { x: ex + yanX * (yolY + 2.6), z: ez + yanZ * (yolY + 2.6), yon: yonF + Math.PI };
  const traktorYer = { x: ex + yanX * (yolY + 9) + fx * 9, z: ez + yanZ * (yolY + 9) + fz * 9, yon: yonF + 0.4 };
  const odunYer = { x: ex + yanX * (yolY + 12) - fx * 6, z: ez + yanZ * (yolY + 12) - fz * 6, yon: yonF + Math.PI / 2 };
  const baslangic = { x: ex + yanX * (yolY + 6) - fx * 3, z: ez + yanZ * (yolY + 6) - fz * 3, yon: Math.atan2(yanX, yanZ) }; // dağa (yolun öte yanından yukarı) değil, açıklığa ve yamaca bakar

  // pusu kuleleri: çayırların kenarında, merdiven çayırın tersine (oturan avcı çayıra bakar)
  const kuleler = [];
  for (const [ci, ux, uz] of [[0, 0.7, 0.7], [2, 0.8, 0.6]]) {
    const c = CAYIRLAR[ci], L = Math.hypot(ux, uz), x = c.x + (ux / L) * (c.r + 5), z = c.z + (uz / L) * (c.r + 5);
    const yon = Math.atan2(x - c.x, z - c.z); // +z (merdiven) çayırdan uzağa
    kuleler.push({ x, z, yon, y: yerY(x, z), cayir: c, merdiven: { x: x + Math.sin(yon) * (AG.KULE.en / 2 + 1.25), z: z + Math.cos(yon) * (AG.KULE.en / 2 + 1.25) } });
  }

  // ---------- çarpışma ızgarası: { x, z, r, y0, h, tur, ... } (tur: agac, kaya, kutuk, devrik, direk, odun) ----------
  //   x, z, r: yürüyen ve sürülen için çember (8 m'lik ızgarada); mermi için türüne göre gerçek biçim (engelKesisim)
  const HC = 8, izgara = new Map(), engeller = [];
  const hk = (ix, iz) => (ix + 8192) * 16384 + (iz + 8192);
  const engelEkle = (x, z, r, boy, tur = 'agac', ek = {}) => {
    const i = engeller.length; engeller.push({ x, z, r, y0: yerY(x, z) - 0.3, h: boy, tur, ...ek });
    for (let a = Math.floor((x - r) / HC); a <= Math.floor((x + r) / HC); a++) for (let b = Math.floor((z - r) / HC); b <= Math.floor((z + r) / HC); b++) { const k = hk(a, b); let L = izgara.get(k); if (!L) izgara.set(k, (L = [])); L.push(i); }
  };
  for (const k of kuleler) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const lx = sx * (AG.KULE.en / 2 + 0.1), lz = sz * (AG.KULE.en / 2 + 0.1), c = Math.cos(k.yon), s = Math.sin(k.yon);
    engelEkle(k.x + lx * c + lz * s, k.z - lx * s + lz * c, 0.14, 6.3, 'direk');
  }
  engelEkle(odunYer.x, odunYer.z, 0.75, 1.25, 'odun');

  // ---------- ağaç yerleşimi ----------
  durumYaz('Orman dikiliyor…');
  await nefes();
  const ADIM = mobil ? 14 : 10, tAgac = [], caliYer = [];
  const acikMi = (x, z) => { // çayır ve açıklıklarda ağaç yok (kenarı gürültülü), kenarda seyrelir
    let k = 1;
    for (const c of [...CAYIRLAR, ACIKLIK]) { const d = Math.hypot(x - c.x, z - c.z) - c.r * (0.82 + 0.36 * sn(x / 14, z / 14, 11)); if (d < 0) return 0; if (d < 14) k = Math.min(k, d / 14); }
    for (const t of kuleler) if (Math.hypot(x - t.x, z - t.z) < 6) return 0;
    if (Math.hypot(x - traktorYer.x, z - traktorYer.z) < 12 || Math.hypot(x - odunYer.x, z - odunYer.z) < 5) return 0;
    return k;
  };
  // orman olasılığı (rastgelesiz): dik yamaç orman, yumuşak omuz ve köy çevresi otlak/tarla, gürültülü açıklıklar, ağaç sınırı
  const ormanP = (x, z, h = yerY(x, z), e = egimAl(x, z), bd = binaUzak(x, z), o = ortu(x, z)) => {
    if (o === 80 || o === 50 || bd < 75) return 0;
    const n = fbm(x, z);
    let p = Math.max(smo(0.1, 0.22, e) * 0.92, n > 0.6 ? 0.55 : 0); // dik yer orman; düzde yer yer koru
    p *= n > 0.3 ? 1 : 0.15;                                           // açıklıklar
    p *= 1 - smo(2270, 2345, h) * 0.85;                                // ağaç sınırı (~2300 m)
    if (e > 0.62) p *= 0.45;                                            // kayalık dikler
    if (o === 40) p *= 0.08;                                            // tarla
    p *= 0.15 + 0.85 * smo(90, 260, bd);                                // köyün çevresi açık (otlak, harman, tarla)
    return p * smo(0, 70, kenarUzak(x, z));
  };
  let sayac = 0;
  for (let z = DIS.z0; z <= DIS.z1; z += ADIM) {
    for (let x = DIS.x0; x <= DIS.x1; x += ADIM) {
      const jx = x + (H(x, z, 1) - 0.5) * ADIM * 0.85, jz = z + (H(x, z, 2) - 0.5) * ADIM * 0.85;
      if (kenarUzak(jx, jz) < 0) continue;
      const h = yerY(jx, jz), e = egimAl(jx, jz);
      let p = ormanP(jx, jz, h, e) * acikMi(jx, jz);
      if (p <= 0.001) continue;
      if (yolYakin(jx, jz, 4) || zemin.bitkiYok?.(jx, jz)) continue; // yoldan en az 4 m (araç geçsin)
      const r = H(jx, jz, 3);
      if (r > p) { // ağaç yok: otlakta ve kenarda çalı (dağ ardıcı, kuşburnu)
        const cp = p > 0.5 ? 0.14 : p > 0.08 ? 0.26 : e > 0.2 ? 0.1 : 0.04;
        if (H(jx, jz, 4) < cp) caliYer.push([jx + (H(jx, jz, 9) - 0.5) * 3, jz + (H(jx, jz, 10) - 0.5) * 3]);
        continue;
      }
      const s = H(jx, jz, 6), v = H(jx, jz, 7);
      let tur; // 0 çam, 1 kavak, 2 meşe — yükseltiye göre: aşağıda karışık, yukarıda sarıçam
      if (h < 1860) tur = e < 0.25 && s < 0.25 ? 1 : s < 0.62 ? 2 : 0;
      else if (h < 2120) tur = s < 0.62 ? 0 : 2;
      else tur = s < 0.92 ? 0 : 2;
      const bodur = 1 - 0.38 * smo(2140, 2330, h); // yükseklerde ağaçlar kısalır
      const olcek = (tur === 0 ? 0.7 + v * 0.55 : tur === 1 ? 0.75 + v * 0.45 : 0.72 + v * 0.5) * (tur === 1 ? 1 : bodur);
      tAgac.push([jx, jz, tur, olcek, H(jx, jz, 8) * Math.PI * 2, v]);
      // sık koru: alanın ~beşte biri (kuzeye bakan dik yamaçlarda ve derelerde daha çok); kapalı çatı, ağaçlar 5–6 m arayla
      const kuzey = Math.max(0, (yerY(jx, jz - 8) - yerY(jx, jz + 8)) / 16), sik = fbm(jx, jz, 9) + kuzey * 0.6 + (e > 0.25 ? 0.05 : 0);
      if (sik > 0.6 && p > 0.5) {
        const ek = mobil ? 1 : sik > 0.68 ? 3 : 2;
        for (let q = 0; q < ek; q++) {
          const a = q * 2.1 + H(jx, jz, 30 + q) * 1.5, d = ADIM * (0.38 + H(jz, jx, 34 + q) * 0.18), qx = jx + Math.cos(a) * d, qz = jz + Math.sin(a) * d;
          if (acikMi(qx, qz) < 0.5 || yolYakin(qx, qz, 4) || zemin.bitkiYok?.(qx, qz)) continue;
          const vq = H(qx, qz, 7), tq = H(qx, qz, 6) < 0.8 ? tur : (h < 1860 ? 2 : 0);
          tAgac.push([qx, qz, tq, (tq === 1 ? 0.75 + vq * 0.4 : 0.66 + vq * 0.48) * (tq === 1 ? 1 : bodur), H(qx, qz, 8) * Math.PI * 2, vq]);
        }
      } else if (H(jx, jz, 12) < (p > 0.5 ? 0.1 : 0.05)) caliYer.push([jx + 3 + H(jx, jz, 13) * 2, jz - 2 + H(jx, jz, 14) * 3]);
      if (++sayac % 1500 === 0) await nefes();
    }
  }
  // yol kenarı: çalı öbekleri (kaplamanın 2–8,5 m dışında). Ağaçlar yoldan 4 m uzakta başlar; yol ile orman arası bomboş
  // kalıyordu (örnek oyunda yol kenarında kardan çıkan çalılar ve kuru otlar var)
  const yolKenari = [];
  for (let z = DIS.z0; z <= DIS.z1; z += 9) for (let x = DIS.x0; x <= DIS.x1; x += 9) {
    const jx = x + (H(x, z, 51) - 0.5) * 8, jz = z + (H(x, z, 52) - 0.5) * 8;
    if (kenarUzak(jx, jz) < 0) continue;
    const r = yolBul(jx, jz, 9); if (!r || r.d < 2.0 || r.d > 8.5) continue;
    if (acikMi(jx, jz) < 0.5 || zemin.bitkiYok?.(jx, jz) || binaUzak(jx, jz) < 60) continue;
    const h = H(jx, jz, 53);
    if (h < 0.3) caliYer.push([jx, jz]);
    else if (h > 0.955 && r.d > 3.5) yolKenari.push([jx, jz]); // tek tük kaya (aşağıda kayalara eklenir)
  }
  // 100 m'lik parçalara göre sırala: ayrıntı düzeyi yalnız yakın ve bakılan parçaları dolaşır
  const PB = 100, parcaAnah = (x, z) => Math.floor(z / PB) * 10000 + Math.floor(x / PB);
  tAgac.sort((a, b) => parcaAnah(a[0], a[1]) - parcaAnah(b[0], b[1]));
  caliYer.sort((a, b) => parcaAnah(a[0], a[1]) - parcaAnah(b[0], b[1]));
  const parcala = (L) => { const P = []; let i = 0; while (i < L.length) { const k = parcaAnah(L[i][0], L[i][1]); let j = i; while (j < L.length && parcaAnah(L[j][0], L[j][1]) === k) j++; P.push({ x: (Math.floor(L[i][0] / PB) + 0.5) * PB, z: (Math.floor(L[i][1] / PB) + 0.5) * PB, i0: i, i1: j }); i = j; } return P; };
  const agacParca = parcala(tAgac), caliParca = parcala(caliYer);
  const NA = tAgac.length;
  const tx = new Float32Array(NA), tz = new Float32Array(NA), tTur = new Uint8Array(NA), tVar = new Float32Array(NA), tM = new Float32Array(NA * 16), tSeyrek = new Float32Array(NA);
  const BOY = [AG.CAM_BOY, AG.KAVAK_BOY, AG.MESE_BOY], GOVDE_R = [0.3, 0.32, 0.36];
  const GOVDE = [[0.3, 0.09, AG.CAM_BOY * 0.95], [0.32, 0.07, AG.KAVAK_BOY * 0.9], [0.36, 0.22, 3.4]]; // taban r, tepe r, gövde boyu (geometriyle aynı)
  {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), yEks = new THREE.Vector3(0, 1, 0);
    tAgac.forEach(([x, z, tur, olcek, yon, v], i) => {
      tx[i] = x; tz[i] = z; tTur[i] = tur; tVar[i] = v; tSeyrek[i] = H(x, z, 77);
      const egik = (H(x, z, 15) - 0.5) * 0.06; // hafif eğik gövde
      q.setFromAxisAngle(yEks, yon).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), egik));
      m.compose(p.set(x, yerY(x, z) - 0.18, z), q, s.set(olcek, olcek * (0.92 + v * 0.16), olcek)); m.toArray(tM, i * 16);
      const sy = olcek * (0.92 + v * 0.16), [g0, g1, gb] = GOVDE[tur];
      engelEkle(x, z, GOVDE_R[tur] * olcek, gb * sy, 'agac', { y0: yerY(x, z) - 0.18, r0: g0 * olcek, r1: g1 * olcek });
    });
  }
  // çalılar
  const NC = caliYer.length, cx = new Float32Array(NC), cz = new Float32Array(NC), cM = new Float32Array(NC * 16), cVar = new Float32Array(NC);
  {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), yEks = new THREE.Vector3(0, 1, 0);
    caliYer.forEach(([x, z], i) => { cx[i] = x; cz[i] = z; const v = H(x, z, 21); cVar[i] = v; const o = 0.7 + v * 0.8; m.compose(p.set(x, yerY(x, z) - 0.1, z), q.setFromAxisAngle(yEks, v * 9), s.set(o, o * (0.8 + H(x, z, 22) * 0.5), o)); m.toArray(cM, i * 16); });
  }
  let tabanYog = null;
  // ---------- orman tabanı: köy karosunun 20 m ızgarasıyla birebir aynı üçgenler (aynı köşegen), 4 cm üstte, saydam katman ----------
  //   ağaç altında yaprak/iğne döküntüsü, açıklıkta çim; gölgede gök ışığı alır (köy arazisinin gündüz gölgesi zifiri kalmasın), kışın kar
  {
    const A = 20, i0 = Math.floor(DIS.x0 / A), i1 = Math.ceil(DIS.x1 / A), j0 = Math.floor(DIS.z0 / A), j1 = Math.ceil(DIS.z1 / A), NX = i1 - i0 + 1, NZ = j1 - j0 + 1;
    const yog = new Float32Array(NX * NZ); // ağaç yoğunluğu (köşe başına, 14 m içi)
    for (let i = 0; i < NA; i++) { const gi = Math.round(tAgac[i][0] / A) - i0, gj = Math.round(tAgac[i][1] / A) - j0; if (gi >= 0 && gi < NX && gj >= 0 && gj < NZ) yog[gj * NX + gi] += 1; }
    const yog2 = new Float32Array(NX * NZ); tabanYog = { yog2, i0, j0, NX, NZ, A };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let t = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const ii = i + a, jj = j + b; if (ii >= 0 && ii < NX && jj >= 0 && jj < NZ) t += yog[jj * NX + ii] * (a || b ? 0.5 : 1); } yog2[j * NX + i] = Math.min(1, t / 9); }
    const koyMu = (x, z) => zemin.izgara(x, z)?.ad === 'koy';
    const P = new Float32Array(NX * NZ * 3), C = new Float32Array(NX * NZ * 4), K = new Float32Array(NX * NZ * 3), I = []; // K: fotoğraf dokulu sürüm için yoğunluk, ton, kenar saydamlığı
    const DOK = new THREE.Color('#5b5236'), IGNE = new THREE.Color('#6a5638'), CIM = new THREE.Color('#6f7c3d'), c = new THREE.Color();
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = (i0 + i) * A, z = (j0 + j) * A, k = j * NX + i, d = yog2[k];
      P[k * 3] = x; P[k * 3 + 1] = yerY(x, z) + 0.04; P[k * 3 + 2] = z;
      c.copy(CIM).lerp(H(x, z, 61) < 0.5 ? DOK : IGNE, smo(0.15, 0.7, d)).multiplyScalar(0.9 + H(x, z, 62) * 0.2);
      const kenar = kenarUzak(x, z);
      const sonum0 = smo(-10, 90, kenar) * smo(60, 140, binaUzak(x, z)) * (ortu(x, z) === 80 ? 0 : 1), sonum = sonum0 * (yolYakin(x, z, 1.5) ? 0 : 1);
      C[k * 4] = c.r; C[k * 4 + 1] = c.g; C[k * 4 + 2] = c.b; C[k * 4 + 3] = (0.42 + 0.48 * smo(0.1, 0.6, d)) * sonum;
      K[k * 3] = d; K[k * 3 + 1] = 0.86 + H(x, z, 62) * 0.24; K[k * 3 + 2] = sonum0; // dokulu sürüm yolun altına da uzanır (üstüne dokulu yol)
    }
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const x = (i0 + i) * A, z = (j0 + j) * A;
      if (!koyMu(x + 1, z + 1) || !koyMu(x + A - 1, z + A - 1)) continue; // yalnız köy karosu üstünde (kaba arazide köşegen başka)
      const a = j * NX + i, b = a + 1, cc = a + NX, dd = cc + 1;
      if (C[a * 4 + 3] + C[b * 4 + 3] + C[cc * 4 + 3] + C[dd * 4 + 3] + K[a * 3 + 2] + K[b * 3 + 2] + K[cc * 3 + 2] + K[dd * 3 + 2] < 0.01) continue; // görünmez hücre çizilmez
      I.push(a, cc, b, dd, b, cc); // köşegen b–c (Izgara.yukseklik ile aynı), yüzler yukarı
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 4)); g.setAttribute('aAvK', new THREE.BufferAttribute(K, 3));
    g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
    const tm = karLekesiEkle(ortamIsigi(dokuEkle(std({ roughness: 0.97, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 }), [[1.3, 0.16], [5, 0.12], [18, 0.08]], { havaTur: 'genel' }), 1.4), true);
    const taban = new THREE.Mesh(g, tm); taban.receiveShadow = true; taban.renderOrder = -1; taban.name = 'av_orman_tabani'; grup.add(taban);
    zeminDokula(taban, { mobil }).then((v) => { if (v) console.log('av sahası: fotoğraf dokulu zemin'); }).catch((h) => console.warn('av zemini dokulanamadı', h)); // CC0 dokular varsa
  }
  durumYaz('Ağaç modelleri…');
  await nefes();

  // ---------- örnekli ağlar ----------
  const ornekli = (geo, mat, kap, ad, golge = false) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, kap));
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, kap) * 3).fill(1), 3);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.count = 0; m.frustumCulled = false; m.castShadow = golge && !mobil; m.receiveShadow = true; m.name = ad;
    grup.add(m); return m;
  };
  const sayTur = [0, 0, 0]; for (let i = 0; i < NA; i++) sayTur[tTur[i]]++;
  const YKAP = (t) => Math.min(sayTur[t], mobil ? 700 : 2400);
  const TURLER = [
    { yakin: [ornekli(AG.camGeometrisi(ayr), ignelikM, YKAP(0), 'av_cam', true)], uzak: ornekli(AG.camUzakGeometrisi(), ignelikM, sayTur[0], 'av_cam_uzak'), yaprak: -1 },
    { yakin: [ornekli(AG.kavakGovdeGeometrisi(ayr), kabukM, YKAP(1), 'av_kavak', true), ornekli(AG.kavakYaprakGeometrisi(ayr), yaprakM, YKAP(1), 'av_kavak_yaprak', true)], uzak: ornekli(AG.kavakUzakGeometrisi(), yaprakM, sayTur[1], 'av_kavak_uzak'), ciplak: ornekli(AG.kavakCiplakUzakGeometrisi(), kabukM, sayTur[1], 'av_kavak_ciplak'), yaprak: 1, ton: 'kavak' },
    { yakin: [ornekli(AG.meseGovdeGeometrisi(ayr), kabukM, YKAP(2), 'av_mese', true), ornekli(AG.meseYaprakGeometrisi(ayr), yaprakM, YKAP(2), 'av_mese_yaprak', true)], uzak: ornekli(AG.meseUzakGeometrisi(), yaprakM, sayTur[2], 'av_mese_uzak'), ciplak: ornekli(AG.meseCiplakUzakGeometrisi(), kabukM, sayTur[2], 'av_mese_ciplak'), yaprak: 1, ton: 'mese' },
  ];
  const caliMesh = ornekli(AG.caliGeometrisi(ayr), caliM, Math.min(NC, mobil ? 500 : 1600), 'av_cali');

  // ---------- duran donatılar: kaya, kütük, devrik ağaç (tek seferde, hepsi) ----------
  const donati = (geo, mat, yerler, ad, golge = true) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, yerler.length)), o = new THREE.Object3D();
    yerler.forEach(([x, z, yon, s, dy = 0], i) => { o.position.set(x, yerY(x, z) + dy, z); o.rotation.set(0, yon, 0); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.count = yerler.length; m.castShadow = golge && !mobil; m.receiveShadow = true; m.name = ad; m.computeBoundingSphere(); grup.add(m); return m;
  };
  const rastIc = (k, kosul) => { const L = []; for (let i = 0; i < k * 12 && L.length < k; i++) { const x = IC.x0 + H(i, k, 31) * (IC.x1 - IC.x0), z = IC.z0 + H(k, i, 32) * (IC.z1 - IC.z0); if (!bolgede(x, z, 15) || ortu(x, z) === 80 || yolYakin(x, z, 5) || binaUzak(x, z) < 90 || acikMi(x, z) < 0.5 || zemin.bitkiYok?.(x, z) || engelYakin(x, z, 2.5)) continue; if (kosul && !kosul(x, z)) continue; L.push([x, z]); } return L; };
  const engelYakin = (x, z, r) => { for (const i of izgara.get(hk(Math.floor(x / HC), Math.floor(z / HC))) ?? []) { const e = engeller[i]; if (Math.hypot(e.x - x, e.z - z) < r + e.r) return true; } return false; };
  // kaya çıkıntıları: dik yamaçta ve yükseklerde kümeler (3–6 kaya), aralarda tek tük iri kayalar
  const kayalar = [];
  for (const [x, z] of rastIc(mobil ? 28 : 55, (x, z) => egimAl(x, z) > 0.3 || yerY(x, z) > 2180)) {
    const n = 3 + Math.floor(H(x, z, 47) * 4), e = egimAl(x, z);
    for (let q = 0; q < n; q++) { const a = H(x + q, z, 48) * 6.28, d = q ? 1.5 + H(z, x + q, 49) * 5 : 0, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (yolYakin(px, pz, 4)) continue; kayalar.push([px, pz, H(px, pz, 41) * 6.28, (0.5 + H(px, pz, 42) * (e > 0.4 ? 1.7 : 1.2)) * (q ? 0.8 : 1.15), -0.2]); }
  }
  for (const [x, z] of rastIc(mobil ? 20 : 40)) kayalar.push([x, z, H(x, z, 41) * 6.28, 0.5 + H(x, z, 42) * 1.1, -0.15]);
  for (const [x, z] of yolKenari) if (!engelYakin(x, z, 2)) kayalar.push([x, z, H(x, z, 41) * 6.28, 0.32 + H(x, z, 42) * 0.5, -0.12]); // yol kenarında küçük kayalar
  const kutukler = rastIc(mobil ? 40 : 80, (x, z) => ormanP(x, z) > 0.4).map(([x, z]) => [x, z, H(x, z, 43) * 6.28, 0.8 + H(x, z, 44) * 0.5, -0.05]);
  const devrikler = rastIc(mobil ? 25 : 50, (x, z) => ormanP(x, z) > 0.45).map(([x, z]) => [x, z, H(x, z, 45) * 6.28, 0.8 + H(x, z, 46) * 0.4, -0.05]);
  const donatiAg = { kaya: donati(AG.kayaGeometrisi(), kabukM, kayalar, 'av_kaya'), kutuk: donati(AG.kutukGeometrisi(), kabukM, kutukler, 'av_kutuk'), devrik: donati(AG.devrikGeometrisi(), kabukM, devrikler, 'av_devrik') };
  for (const [x, z, yon, s] of kayalar) engelEkle(x, z, 0.85 * s, 0.6 * s, 'kaya', { cy: yerY(x, z) - 0.15, rx: 1.02 * s, ry: 0.58 * s, rz: 0.84 * s, yon });
  for (const [x, z, , s] of kutukler) engelEkle(x, z, 0.33 * s, 0.6 * s, 'kutuk', { y0: yerY(x, z) - 0.05, ust: yerY(x, z) - 0.05 + 0.55 * s });
  for (const [x, z, yon, s] of devrikler) {
    const y = yerY(x, z) - 0.05 + 0.22 * s, c = Math.cos(yon), sn2 = Math.sin(yon), L = 2.75 * s;
    const ek = { ax: x - c * L, az: z + sn2 * L, ay: y, bx: x + c * L, bz: z - sn2 * L, by: y, rk: 0.21 * s };
    for (const u of [-2.1, -0.7, 0.7, 2.1]) engelEkle(x + c * u * s, z - sn2 * u * s, 0.26 * s, 0.5 * s, 'devrik', ek);
  }

  // ---------- pusu kuleleri + odun yığını: tek ağ ----------
  {
    const B = new AG.Biriktir(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), yEks = new THREE.Vector3(0, 1, 0), bir = new THREE.Vector3(1, 1, 1);
    const kopya = (geo, x, y, z, yon) => { const col = geo.attributes.color, g = geo.clone(); B.ekle(g, (a, b, c, i) => new THREE.Color(col.getX(i), col.getY(i), col.getZ(i)), m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(yEks, yon), bir)); };
    const kule = AG.kuleGeometrisi(), odun = AG.odunYiginiGeometrisi();
    for (const k of kuleler) kopya(kule, k.x, k.y, k.z, k.yon);
    kopya(odun, odunYer.x, yerY(odunYer.x, odunYer.z), odunYer.z, odunYer.yon);
    kopya(odun, odunYer.x + Math.sin(odunYer.yon) * 1.1, yerY(odunYer.x, odunYer.z), odunYer.z + Math.cos(odunYer.yon) * 1.1, odunYer.yon + 0.05);
    const ms = new THREE.Mesh(B.geometri(), kabukM); ms.castShadow = !mobil; ms.receiveShadow = true; ms.name = 'av_kule_odun'; grup.add(ms);
  }

  // ---------- traktör (saman balyalı römorklu, tek birleşik ağ; yaya içinden geçmez) ----------
  let traktorKutu = null;
  const traktorYerel = (x, z) => { const dx = x - traktorYer.x, dz = z - traktorYer.z, c = Math.cos(traktorYer.yon), s = Math.sin(traktorYer.yon); return [dx * c - dz * s, dx * s + dz * c]; };
  const traktorIcinde = (x, z, pay = 0) => { if (!traktorKutu) return false; const [u, w] = traktorYerel(x, z); return Math.abs(u - traktorKutu.cx) < traktorKutu.hx + pay && Math.abs(w - traktorKutu.cz) < traktorKutu.hz + pay; };
  durumYaz('Traktör…');
  await nefes();
  try {
    const tm = aracModeliOlustur('traktor', { ic: false, mobil: true, renk: '#2d5f9e', romork: true });
    const kutu = aracKutusuOlc(tm.grup);
    const o = aracOturt(gorunenYuzey(zemin), traktorYer.x, traktorYer.z, traktorYer.yon, 1.2, -3.68, 0.85, {}, -0.95); // eğimde tekerleriyle oturur (teker-temas.js)
    tm.grup.position.set(traktorYer.x, o.y, traktorYer.z); tm.grup.rotation.set(-o.egim, traktorYer.yon, o.yatis, 'YXZ'); tm.grup.updateMatrixWorld(true);
    const B = new AG.Biriktir(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), nn = new THREE.Vector3();
    tm.grup.traverse((o) => {
      if (!o.isMesh || !o.geometry || o.isSkinnedMesh) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry; if (!g.attributes.normal) g.computeVertexNormals();
      const pos = g.attributes.position, nor = g.attributes.normal, col = g.attributes.color, defC = o.material?.color ?? new THREE.Color('#888');
      nm.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); nn.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
        B.P.push(v.x, v.y, v.z); B.N.push(nn.x, nn.y, nn.z);
        if (col) B.C.push(col.getX(i), col.getY(i), col.getZ(i)); else B.C.push(defC.r, defC.g, defC.b);
      }
      if (g !== o.geometry) g.dispose(); // asıl geometri ve malzemeler araç önbelleğiyle ortak olabilir: dokunulmaz
    });
    const trM = ortamIsigi(dokuEkle(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.12 }), [[0.8, 0.03]], { havaTur: 'bina' }), 1.1);
    const trMesh = new THREE.Mesh(B.geometri(), trM); trMesh.castShadow = !mobil; trMesh.receiveShadow = true; trMesh.name = 'av_traktor'; grup.add(trMesh);
    if (kutu) {
      const kok = new THREE.Object3D(); kok.name = 'av_traktor_engel';
      kok.position.set(traktorYer.x, yerY(traktorYer.x, traktorYer.z) + 0.02, traktorYer.z); kok.rotation.y = traktorYer.yon;
      grup.add(kok); kok.updateMatrixWorld(true);
      sabitAracEkle(kok, { x: 0, z: 0, yon: 0, kutu }); // ebeveyn yerde duruyor: yaya kutunun yükseklik aralığına girer (önce y = 0'daydı, yaya "üstünde" sayılıp geçiyordu)
      traktorKutu = { ...kutu, y: kok.position.y };
    }
  } catch (h) { console.warn('av sahası: traktör kurulamadı', h); }

  sahne.add(grup);

  // ---------- örnek listelerini yaz (uzaklık + bakış süzgeci) ----------
  let mevsim = null, kis = false, sonLod = { x: 1e9, z: 1e9, yon: 0, fov: 0, t: 0 };
  const tonRenk = { kavak: new THREE.Color(), mese: new THREE.Color(), cali: new THREE.Color() };
  let yaprakKart = null; // { m: malzeme, yaz, guz } (fotoğraf yaprak kartları kurulunca)
  let camUzak = null; // { m: uzak çam malzemesi, yaz, kar: karsız / karlı ağaç dokusu, karli }
  let caliHucre = null; // çalı kartı atlas hücresi (örnek başına; fotoğraf çalı kartları kurulunca)
  function mevsimUygula(m) {
    mevsim = m; kis = m === 'kis';
    if (yaprakKart) yaprakKart.m.map = m === 'sonbahar' ? yaprakKart.guz : yaprakKart.yaz;
    for (const k of ['kavak', 'mese', 'cali']) tonRenk[k].set(TON[k][m] ?? TON[k].yaz);
    hayvanlar?.kisAyarla(kis);
    sonLod.t = -1; // yeniden yaz
  }
  function lodYaz(kam) {
    const kx = kam.position.x, kz = kam.position.z;
    kam.getWorldDirection(_dir); let dl = Math.hypot(_dir.x, _dir.z); const bx = dl > 0.05 ? _dir.x / dl : 0, bz = dl > 0.05 ? _dir.z / dl : 1;
    const yatayYarim = Math.atan(Math.tan((kam.fov * Math.PI) / 360) * kam.aspect);
    const sinir = Math.min(Math.PI, yatayYarim + 0.5), cosLim = dl > 0.05 ? Math.cos(sinir) : -2;
    const zoom = Math.min(2.4, 60 / kam.fov), YR = (mobil ? 55 : 115) * zoom, YR2 = YR * YR, UR = mobil ? 1000 : 2600, UR2 = UR * UR; // dağda uzak manzara
    const SEY0 = (mobil ? 300 : 600) * zoom, SEY1 = (mobil ? 520 : 950) * zoom, SEY2 = (mobil ? 700 : 1350) * zoom;
    const sY = [0, 0, 0], sU = [0, 0, 0], sC = [0, 0, 0], PR = PB * 0.72;
    const parcaGorunur = (P) => { const dx = P.x - kx, dz = P.z - kz, d = Math.hypot(dx, dz); if (d - PR > UR) return false; if (d < PR * 1.5 || cosLim < -1) return true; const ac = Math.acos(Math.max(-1, Math.min(1, (dx * bx + dz * bz) / d))); return ac - Math.asin(Math.min(1, PR / d)) <= sinir; };
    for (const P of agacParca) { if (!parcaGorunur(P)) continue; for (let i = P.i0; i < P.i1; i++) {
      const dx = tx[i] - kx, dz = tz[i] - kz, d2 = dx * dx + dz * dz;
      if (d2 > UR2) continue;
      if (d2 > 625) { const d = Math.sqrt(d2); if (dx * bx + dz * bz < cosLim * d) continue; if (d > SEY0 && tSeyrek[i] > (d > SEY2 ? 0.28 : d > SEY1 ? 0.5 : 0.75)) continue; } // uzakta seyrelt
      const t = tTur[i], T = TURLER[t], v = 0.82 + tVar[i] * 0.3;
      if (d2 < YR2 && sY[t] < T.yakin[0].instanceMatrix.count) {
        const j = sY[t]++;
        for (let k = 0; k < T.yakin.length; k++) {
          const M = T.yakin[k];
          if (k === T.yaprak) {
            if (kis && (t === 1 || tVar[i] < KIS_CIPLAK)) continue; // kışın kavak çıplak, meşelerin çoğu da (kalanında kuru yaprak)
            const c = tonRenk[T.ton], vv = 0.85 + tVar[i] * 0.25, s = M.userData.s ?? 0;
            M.instanceMatrix.array.set(tM.subarray(i * 16, i * 16 + 16), s * 16);
            M.instanceColor.array[s * 3] = c.r * vv; M.instanceColor.array[s * 3 + 1] = c.g * vv; M.instanceColor.array[s * 3 + 2] = c.b * vv;
            M.userData.s = s + 1;
          } else {
            M.instanceMatrix.array.set(tM.subarray(i * 16, i * 16 + 16), j * 16);
            M.instanceColor.array[j * 3] = M.instanceColor.array[j * 3 + 1] = M.instanceColor.array[j * 3 + 2] = v;
          }
        }
      } else if (kis && t > 0 && (t === 1 || tVar[i] < KIS_CIPLAK)) { // kışın yapraksız: dal silueti
        const j = sC[t]++, M = T.ciplak;
        M.instanceMatrix.array.set(tM.subarray(i * 16, i * 16 + 16), j * 16);
        M.instanceColor.array[j * 3] = M.instanceColor.array[j * 3 + 1] = M.instanceColor.array[j * 3 + 2] = v;
      } else {
        const j = sU[t]++, M = T.uzak;
        M.instanceMatrix.array.set(tM.subarray(i * 16, i * 16 + 16), j * 16);
        if (t === 0) M.instanceColor.array[j * 3] = M.instanceColor.array[j * 3 + 1] = M.instanceColor.array[j * 3 + 2] = v;
        else {
          const c = tonRenk[TURLER[t].ton], vv = 0.85 + tVar[i] * 0.25;
          M.instanceColor.array[j * 3] = c.r * vv; M.instanceColor.array[j * 3 + 1] = c.g * vv; M.instanceColor.array[j * 3 + 2] = c.b * vv;
        }
      }
    } }
    for (let t = 0; t < 3; t++) {
      const T = TURLER[t];
      T.yakin.forEach((M, k) => { M.count = k === T.yaprak ? (M.userData.s ?? 0) : sY[t]; M.userData.s = 0; M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; });
      T.uzak.count = sU[t]; T.uzak.instanceMatrix.needsUpdate = true; T.uzak.instanceColor.needsUpdate = true;
      if (T.ciplak) { T.ciplak.count = sC[t]; T.ciplak.instanceMatrix.needsUpdate = true; T.ciplak.instanceColor.needsUpdate = true; }
    }
    // çalılar (yakında)
    const CR2 = (mobil ? 110 : 220) ** 2 * zoom; let sc = 0;
    const ck = caliMesh.instanceMatrix.count, c = tonRenk.cali;
    const CR = Math.sqrt(CR2);
    for (const P of caliParca) { if (Math.hypot(P.x - kx, P.z - kz) - PR > CR || !parcaGorunur(P)) continue; for (let i = P.i0; i < P.i1 && sc < ck; i++) {
      const dx = cx[i] - kx, dz = cz[i] - kz, d2 = dx * dx + dz * dz;
      if (d2 > CR2) continue;
      if (d2 > 400) { const d = Math.sqrt(d2); if (dx * bx + dz * bz < cosLim * d) continue; }
      caliMesh.instanceMatrix.array.set(cM.subarray(i * 16, i * 16 + 16), sc * 16);
      if (caliHucre) { // 0–1 ardıç (her mevsim yeşil), 2–3 kuşburnu (kışın 4: yapraksız)
        const ardic = cVar[i] < 0.38, h = ardic ? (cVar[i] < 0.19 ? 0 : 1) : kis ? 4 : (cVar[i] < 0.69 ? 2 : 3);
        caliHucre.array[sc] = h;
      }
      const vv = 0.8 + cVar[i] * 0.35; caliMesh.instanceColor.array[sc * 3] = c.r * vv; caliMesh.instanceColor.array[sc * 3 + 1] = c.g * vv; caliMesh.instanceColor.array[sc * 3 + 2] = c.b * vv;
      sc++;
    } }
    caliMesh.count = sc; caliMesh.instanceMatrix.needsUpdate = true; caliMesh.instanceColor.needsUpdate = true;
    if (caliHucre) caliHucre.needsUpdate = true;
  }
  const tabanYogunlugu = (x, z) => { if (!tabanYog) return 0; const i = Math.round(x / tabanYog.A) - tabanYog.i0, j = Math.round(z / tabanYog.A) - tabanYog.j0; return i >= 0 && j >= 0 && i < tabanYog.NX && j < tabanYog.NZ ? tabanYog.yog2[j * tabanYog.NX + i] : 0; };
  const _dir = new THREE.Vector3(), _isin = new THREE.Raycaster(), _mm = new THREE.Matrix4(), _nv = new THREE.Vector3();

  // ---------- saha sorguları (hayvanlar ve av kipi) ----------
  const saha = {
    get merkez() { return AV_SAHASI.merkez; },
    merkezYakin,
    icinde: (x, z) => bolgede(x, z, 10) && binaUzak(x, z) > 140, // hayvanlar köye inmez
    zeminY: yerY,
    suMu: (x, z) => ortu(x, z) === 80,
    engelVar(x, z, r) {
      const ix = Math.floor(x / HC), iz = Math.floor(z / HC);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of izgara.get(hk(ix + a, iz + b)) ?? []) { const e = engeller[i]; const dx = e.x - x, dz = e.z - z, rr = r + e.r; if (dx * dx + dz * dz < rr * rr) return true; }
      return false;
    },
    // çemberlerden dışarı it (yaya/avcı)
    it(x, z, r) {
      const ix = Math.floor(x / HC), iz = Math.floor(z / HC);
      for (let k = 0; k < 2; k++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of izgara.get(hk(ix + a, iz + b)) ?? []) {
        const e = engeller[i], dx = x - e.x, dz = z - e.z, rr = r + e.r, d2 = dx * dx + dz * dz;
        if (d2 < rr * rr && d2 > 1e-8) { const d = Math.sqrt(d2), p = (rr - d) / d; x += dx * p; z += dz * p; }
      }
      return [x, z];
    },
    // tür yaşam alanı: geyik ve tavşan çayır kenarı (cayirP: çayırda olma olasılığı, gün saatine göre), domuz ve ayı sık koru,
    // kurt koru kenarı, tilki her yer, dağ keçisi yüksek ve dik kayalık
    rastgeleNokta(tur, cx0 = null, cz0 = null, r0 = 0, cayirP = null) {
      const P = cayirP ?? (tur === 'geyik' ? 0.55 : tur === 'tavsan' ? 0.35 : tur === 'tilki' ? 0.3 : 0), N = tur === 'keci' ? 160 : 40;
      for (let k = 0; k < N; k++) {
        let x, z;
        if (cx0 !== null) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r0; x = cx0 + Math.cos(a) * d; z = cz0 + Math.sin(a) * d; }
        else if (Math.random() < P) { const c = CAYIRLAR[Math.floor(Math.random() * CAYIRLAR.length)], a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * c.r * 0.85; x = c.x + Math.cos(a) * d; z = c.z + Math.sin(a) * d; }
        else { const b = BOLGELER[Math.random() < 0.65 ? 0 : 1]; x = b.x0 + 20 + Math.random() * (b.x1 - b.x0 - 40); z = b.z0 + 20 + Math.random() * (b.z1 - b.z0 - 40); }
        if (!saha.icinde(x, z) || saha.suMu(x, z) || saha.engelVar(x, z, 1.2) || Math.hypot(x - ACIKLIK.x, z - ACIKLIK.z) < 45) continue;
        if (tur === 'keci') { const e = egimAl(x, z); if ((cx0 === null && (e < 0.36 || yerY(x, z) < 1980)) || (cx0 !== null && e < 0.22 && k < N - 10)) continue; }
        else if (cx0 === null && (tur === 'domuz' || tur === 'ayi') && tabanYogunlugu(x, z) < 0.25 && k < 30) continue;
        else if (cx0 === null && tur === 'kurt' && tabanYogunlugu(x, z) < 0.08 && k < 25) continue;
        return [x, z];
      }
      return null;
    },
    // keklik: açık, otlu–taşlı yamaçlar (orman olasılığı düşük, hafif–orta eğim); kayalığa yakın daha iyi
    kekliklikMi(x, z) {
      if (!saha.icinde(x, z) || saha.suMu(x, z) || saha.engelVar(x, z, 1.0) || Math.hypot(x - ACIKLIK.x, z - ACIKLIK.z) < 45) return false;
      const e = egimAl(x, z); if (e < 0.06 || e > 0.95) return false;
      return ormanP(x, z) < 0.22 && tabanYogunlugu(x, z) < 0.25;
    },
    kusYeri() {
      for (let k = 0; k < 40; k++) {
        const b = BOLGELER[Math.random() < 0.65 ? 0 : 1], x = b.x0 + 30 + Math.random() * (b.x1 - b.x0 - 60), z = b.z0 + 30 + Math.random() * (b.z1 - b.z0 - 60);
        if (saha.kekliklikMi(x, z)) return [x, z];
      }
      return null;
    },
    // ürken sürü: kaçış yönünde 110–260 m, çoğunlukla yamaç aşağı süzülür (sonra yokuş yukarı yürüyerek döner)
    ucusHedefi(x, z, kac) {
      const h0 = yerY(x, z); let en = null, ep = -Infinity;
      for (let k = 0; k < 16; k++) {
        const a = kac + (Math.random() - 0.5) * 1.4, d = 110 + Math.random() * 150, nx = x + Math.sin(a) * d, nz = z + Math.cos(a) * d;
        if (!saha.kekliklikMi(nx, nz)) continue;
        const p = (h0 - yerY(nx, nz)) * 0.25 + Math.random() * 10;
        if (p > ep) { ep = p; en = [nx, nz]; }
      }
      return en;
    },
    yokusYukari(x, z) { const gx = yerY(x + 3, z) - yerY(x - 3, z), gz = yerY(x, z + 3) - yerY(x, z - 3); return Math.atan2(gx, gz); },
    // mermi engeli: ızgarada ışın yürüyüşü; her engel kendi biçimiyle → { t, tur, n: [nx, ny, nz] } ya da null
    engelKesisim(ox, oy, oz, dx, dy, dz, maxT) {
      let ix = Math.floor(ox / HC), iz = Math.floor(oz / HC);
      const adX = dx > 0 ? 1 : -1, adZ = dz > 0 ? 1 : -1;
      const tdX = Math.abs(dx) > 1e-9 ? HC / Math.abs(dx) : Infinity, tdZ = Math.abs(dz) > 1e-9 ? HC / Math.abs(dz) : Infinity;
      let tmX = Math.abs(dx) > 1e-9 ? ((adX > 0 ? (ix + 1) * HC - ox : ox - ix * HC) / Math.abs(dx)) : Infinity;
      let tmZ = Math.abs(dz) > 1e-9 ? ((adZ > 0 ? (iz + 1) * HC - oz : oz - iz * HC) / Math.abs(dz)) : Infinity;
      let en = null, tCik = 0;
      const bakilan = new Set();
      for (let adim = 0; adim < 400 && tCik <= maxT; adim++) {
        for (const i of izgara.get(hk(ix, iz)) ?? []) {
          const e = engeller[i];
          if (e.tur === 'devrik') { if (bakilan.has(e.ax)) continue; bakilan.add(e.ax); } // aynı devrik ağacın dört çemberi: bir kez
          const v = isinEngel(e, ox, oy, oz, dx, dy, dz, en ? en.t : maxT);
          if (v) en = v;
        }
        tCik = Math.min(tmX, tmZ);
        if (en && en.t <= tCik) return en;
        if (tmX < tmZ) { tmX += tdX; ix += adX; } else { tmZ += tdZ; iz += adZ; }
      }
      return en;
    },
    // araçlar: traktör ve oyuncunun arabası (yerel kutu, ışın–kutu) → { t, tur: 'metal', n } ya da null
    aracKesisim(ox, oy, oz, dx, dy, dz, maxT, arabaGrup = null) {
      let en = null;
      const kutuIsin = (e, k, y0) => { // e: dünya matrisi öğeleri (ölçeksiz kabul), k: { cx, cz, hx, hz, ymin, ymax }
        const ax = e[0], az = e[2], bx = e[8], bz = e[10], px = ox - e[12], pz = oz - e[14], py = oy - (y0 ?? e[13]);
        const lo = [px * ax + pz * az - k.cx, py, px * bx + pz * bz - k.cz], ld = [dx * ax + dz * az, dy, dx * bx + dz * bz];
        const yar = [k.hx, (k.ymax - k.ymin) / 2, k.hz]; lo[1] -= (k.ymax + k.ymin) / 2;
        let t0 = 0, t1 = maxT, eks = -1, isr = 0;
        for (let q = 0; q < 3; q++) {
          if (Math.abs(ld[q]) < 1e-9) { if (Math.abs(lo[q]) > yar[q]) return; continue; }
          let a = (-yar[q] - lo[q]) / ld[q], b = (yar[q] - lo[q]) / ld[q], s = -1;
          if (a > b) { [a, b] = [b, a]; s = 1; }
          if (a > t0) { t0 = a; eks = q; isr = s; }
          t1 = Math.min(t1, b); if (t0 > t1) return;
        }
        if (t0 < 0.3 || (en && t0 >= en.t)) return;
        const nl = [0, 0, 0]; if (eks >= 0) nl[eks] = isr;
        en = { t: t0, tur: 'metal', n: [nl[0] * ax + nl[2] * bx, nl[1], nl[0] * az + nl[2] * bz] };
      };
      if (traktorKutu) { const c = Math.cos(traktorYer.yon), s = Math.sin(traktorYer.yon); kutuIsin([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, traktorYer.x, traktorKutu.y, traktorYer.z, 1], traktorKutu); }
      if (arabaGrup?.visible) {
        const k = (arabaGrup.userData._yayaKutu ??= aracKutusuOlc(arabaGrup) ?? { yok: true });
        if (!k.yok) { arabaGrup.updateMatrixWorld(); kutuIsin(arabaGrup.matrixWorld.elements, k); }
      }
      return en;
    },
    engelListe: () => engeller.map((e) => ({ x: e.x, z: e.z, tur: e.tur, r: e.r })), // deneme
    // kaya, kütük, devrik ağaç: düzensiz biçim; isabeti gerçek ağa ışınla kesinleştir (iz yüzeye otursun). Ağa değmediyse null
    kesinlestir(isb, o, d) {
      const m = isb?.ag ? donatiAg[isb.ag] : null; if (!m) return isb;
      _isin.set(o, d); _isin.near = Math.max(0, isb.t - 2.5); _isin.far = isb.t + 2.5;
      const h = _isin.intersectObject(m, false)[0]; if (!h) return null;
      m.getMatrixAt(h.instanceId, _mm); _nv.copy(h.face.normal).transformDirection(_mm);
      return { t: h.distance, tur: isb.tur, n: [_nv.x, _nv.y, _nv.z] };
    },
    // ayak sesi için zemin: kar, çakıl (orman yolu), çamur (sulak), yaprak / kuru yaprak (orman tabanı), çim
    zeminSesi(x, z) {
      const hd = ctx.hava?.durum?.() ?? {};
      if ((hd.karKalinlik ?? 0) > 0.3) return 'kar';
      if (yerY(x, z) > AV_KAR.value + 25 + (sn(x / 9, z / 9, 5) - 0.5) * 60) return 'kar'; // kar çizgisinin üstü
      const yl = yolBul(x, z, 0.4); if (yl && yl.d < 0.4) return 'cakil'; // gerçek yol (asfalt, stabilize, toprak)
      const o = ortu(x, z);
      if (o === 90 || o === 80 || (hd.islaklik ?? 0) > 0.55) return 'camur';
      const d = tabanYogunlugu(x, z);
      if (d > 0.3) return mevsim === 'sonbahar' ? 'kuru' : 'yaprak';
      return 'cim';
    },
    zeminKesisim(ox, oy, oz, dx, dy, dz, maxT) { // arazi: 1,5 m adımla, sonra ikiye bölerek
      let t0 = 0;
      for (let t = 1.5; t <= maxT; t += 1.5) {
        if (oy + dy * t < yerY(ox + dx * t, oz + dz * t)) { let a = t0, b = t; for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (oy + dy * m < yerY(ox + dx * m, oz + dz * m)) b = m; else a = m; } return b; }
        t0 = t;
      }
      return Infinity;
    },
  };

  // araçlar (oyuncu arabası, 4x4) ağaç gövdesine, kayaya, kütüğe, kule direğine ve traktöre çarpar (surus.js zemin.engelMi
  // burnun üç noktasına sorar; noktalar ~0,85 m arayla: ince gövde aradan kaçmasın diye 0,45 m pay). Zincir: önceki engeller de kalır
  const eskiEngel = zemin.engelMi;
  const sahada = (x, z) => x > DIS.x0 - 5 && x < DIS.x1 + 5 && z > DIS.z0 - 5 && z < DIS.z1 + 5;
  zemin.engelMi = (x, z) => (sahada(x, z) && (saha.engelVar(x, z, 0.45) || traktorIcinde(x, z, 0.15))) || (eskiEngel ? eskiEngel(x, z) : false);
  // yaya kipi (tüfeksiz yürürken) de gövdelerden itilir (kipler/yaya.js ctx.engelIt)
  ctx.engelIt = (x, z, r) => (sahada(x, z) ? saha.it(x, z, r) : null);

  const ses = avSesiKur(ctx.ses);
  const ayakIzi = ayakIziKur(grup, zemin, { mobil }); // oyuncunun, geyiğin ve tavşanın ayak izleri
  ayakIzi.zeminTurBul = (x, z) => saha.zeminSesi(x, z); // kan damlasının rengi zemine göre
  const kancalar = { saldiri: null }; // av kipi doldurur: yaralı domuz/ayı saldırınca
  const hayvanlar = hayvanlarKur({ sahne: grup, saha, mobil, ses, izBirak: ayakIzi.birak, kanBirak: ayakIzi.kan, saldiri: (h) => kancalar.saldiri?.(h) });
  const kuslar = kekliklerKur({ sahne: grup, saha, mobil, ses }); // keklik sürüleri (çifteyle)
  let yayaSag = false; // tüfeksiz yürürken de iz (kipler/yaya.js ctx.yayaAdim)
  ctx.yayaAdim = (x, z, yon) => { if (sahada(x, z)) { yayaSag = !yayaSag; ayakIzi.adim(x, z, yon, yayaSag, saha.zeminSesi(x, z)); } };
  mevsimUygula(ctx.hava?.durum?.().mevsim ?? 'yaz'); // önce mevsim: kışın ayı kış uykusunda
  hayvanlar.doldur({ x: baslangic.x, z: baslangic.z, fx: Math.sin(baslangic.yon), fz: Math.cos(baslangic.yon), saat: ctx.o?.zaman?.saat ?? 13 }, true);
  kuslar.doldur({ x: baslangic.x, z: baslangic.z }, true);

  // oyuncu durumu: av kipi her kare yazar; başka kiplerde kip adına göre (araç gürültülü)
  let avOyuncu = null, doldurT = 0, ortamT = 3;
  // kart saydamlığı: atlas hücresi kenarındaki komşu dal artıklarını sil (n > 0); uzakta küçük doku katlarında incelen
  // saydamlığı katla orantılı güçlendir (dallar uzakta kaybolmasın)
  const kartAlfa = (m, n, en, boy) => {
    const eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey?.bind(m);
    m.onBeforeCompile = (s, r) => { eski?.(s, r); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { ${n ? `float hu = fract(vMapUv.x * ${n.toFixed(1)}); diffuseColor.a *= smoothstep(0.0, 0.07, hu) * smoothstep(1.0, 0.93, hu) * smoothstep(1.0, 0.95, vMapUv.y);` : ''}
        vec2 tx = vMapUv * vec2(${en.toFixed(1)}, ${boy.toFixed(1)}), ddx = dFdx(tx), ddy = dFdy(tx);
        float kat = max(0.0, 0.5 * log2(max(dot(ddx, ddx), dot(ddy, ddy))));
        diffuseColor.a *= 1.0 + kat * 0.28; }`); };
    m.customProgramCacheKey = () => (anahtar ? anahtar() : '') + 'kartA' + n;
    return m;
  };
  kayaDokula(donatiAg.kaya).catch(() => {}); // kaya fotoğraf dokusu (üç yönlü)
  // çalılar: CC0 çalı kartları (ardıç, kuşburnu, kuru çalı) tek atlasta, üç çapraz kart; ardıç hep yeşil, kuşburnu kışın yapraksız
  kartAtlasi(['cali_ardic_1', 'cali_ardic_2', 'cali_gul_1', 'cali_gul_2', 'cali_kuru_1']).then((at) => {
    if (!at) return;
    const geo = caliKartGeometrisi(1.8, 1.45), KAPc = caliMesh.instanceMatrix.count;
    caliHucre = new THREE.InstancedBufferAttribute(new Float32Array(KAPc), 1); caliHucre.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iHucre', caliHucre);
    const m = karLekesiEkle(ortamIsigi(sallaEkle(kartAlfa(dokuEkle(std({ map: at.tex, vertexColors: false, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9 }), [[2, 0.04]], { havaTur: 'genel' }), at.n, 512 * at.n, 512), 0.03, 0.2), 1.2));
    const eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey?.bind(m);
    m.onBeforeCompile = (s, r) => { eski?.(s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float iHucre;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv.x = (vMapUv.x + iHucre) / ${at.n.toFixed(1)};`); };
    m.customProgramCacheKey = () => (anahtar ? anahtar() : '') + 'caliH';
    m.alphaToCoverage = !mobil;
    caliMesh.geometry.dispose(); caliMesh.geometry = geo; caliMesh.material = m; sonLod.t = -1;
    console.log('av sahası: çalı kartları');
  }).catch((h) => console.warn('çalı kartları kurulamadı', h));
  // çimen (av-cimen.js): oyuncunun çevresinde ot kartı tutamları; çayırda sık, orman tabanında seyrek, yolda/suda/dikte yok
  let cimen = null;
  const cimenYog = (x, z) => {
    if (kenarUzak(x, z) < 0) return 0;
    const o = ortu(x, z); if (o === 80 || o === 50 || o === 60) return 0;
    if (yolBul(x, z, 1.2)) return 0;
    const e = egimAl(x, z); if (e > 0.7) return 0;
    return (1 - 0.8 * tabanYogunlugu(x, z)) * (1 - smo(0.4, 0.7, e)) * smo(60, 140, binaUzak(x, z));
  };
  cimenKur(grup, {
    mobil, yogunluk: cimenYog, yerY: (x, z) => zemin.yuzeyY?.(x, z) ?? yerY(x, z),
    malzemeYap: (map) => { const m = ortamIsigi(sallaEkle(dokuEkle(std({ map, vertexColors: false, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.95 }), [[2, 0.04]], { havaTur: 'genel' }), 0.12, 0), 1.2); m.alphaToCoverage = !mobil; return m; },
  }).then((c) => { cimen = c; if (c) console.log('av sahası: ot kartları'); }).catch((h) => console.warn('çimen kurulamadı', h));
  // toprak yollar: her yerde çalışan fotoğraf dokulu yol şeridi kipler/arazi.js'te (av-yol.js yolOrtuKur)
  let avGok = null; if (!mobil) gokKur(sahne, { mobil }).then((g) => { avGok = g; }).catch((h) => console.warn('av göğü kurulamadı', h)); // gök fotoğrafı (av-gok.js)
  // ---------- fotoğraf dal kartlı çamlar (CC0, av-agac-kart.js): dal dokuları gelince düşük çokgenli çamın yerine geçer ----------
  (async () => {
    const atlas = await dalAtlasi(); if (!atlas) return;
    const kartM = dalKariEkle(karLekesiEkle(ortamIsigi(sallaEkle(kartAlfa(dokuEkle(std({ map: atlas.tex, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.92 }), [[3, 0.05]], { havaTur: 'genel' }), atlas.n, 512 * atlas.n, 512), 0.0011, 5), 1.25)), 512 * atlas.n, 512); // kışın dallarda kar öbekleri
    kartM.alphaToCoverage = !mobil;
    // çekirdek: eski düşük çokgenli çamın tacı, %78'e daraltılmış (kartların arası dolu ve koyu görünür); gövde kabuk dokulu
    const cekirdekGeo = AG.camGeometrisi(ayr, false).scale(0.6, 1, 0.6), kartGeo = camKartGeometrisi(atlas.n, ayr);
    { const c = cekirdekGeo.attributes.color; for (let i = 0; i < c.array.length; i++) c.array[i] *= 0.32; } // çekirdek gölgeli iç gibi koyu
    { // normaller aşağı-dışa: çekirdek üstten ışık ve kar almaz (dalların arasından yeşil-beyaz düz yüzeyler görünmesin)
      const nr = cekirdekGeo.attributes.normal;
      for (let i = 0; i < nr.count; i++) { const x = nr.getX(i), z = nr.getZ(i), L = Math.hypot(x, z) || 1; nr.setXYZ(i, (x / L) * 0.8, -0.6, (z / L) * 0.8); }
    }
    const [cR, cN, mR, mN] = await Promise.all([doku('cam_kabuk_renk'), doku('cam_kabuk_normal', { renk: false }), doku('mese_kabuk_renk'), doku('mese_kabuk_normal', { renk: false })]);
    const kabukDoku = (map, nm) => (map ? karLekesiEkle(ortamIsigi(dokuEkle(std({ map, normalMap: mobil ? null : nm, roughness: 0.95 }), [[3, 0.04]], { havaTur: 'genel' }), 1.2)) : kabukM);
    const camKabukM = kabukDoku(cR, cN), meseKabukM = kabukDoku(mR, mN);
    const govdeGeo = silindirUV(AG.camGovdeGeometrisi(ayr), 2, 1.6);
    for (const t of [1, 2]) { const M = TURLER[t].yakin[0]; if (mR) { silindirUV(M.geometry, 3, 1.4); M.material = meseKabukM; } } // kavak ve meşe gövdesi
    // uzak ağaç dokusu: kar ve ıslaklık olmadan çizilir (mevsimi uzak malzeme kendisi uygular)
    const HU = globalThis.__agridaHavaU, k0 = HU?.kar.value ?? 0, i0 = HU?.islaklik.value ?? 0;
    if (HU) { HU.kar.value = 0; HU.islaklik.value = 0; }
    const uzakTex = uzakDokuCiz(ctx.renderer, [[govdeGeo, camKabukM], [cekirdekGeo, ignelikM], [kartGeo, kartM]]);
    // karlı sürümü: dallardaki kar öbekleriyle (uzak ağaç yakındakiyle aynı görünür); kar kalınlığına göre seçilir (kare)
    if (HU) HU.kar.value = 1;
    const uzakTexKar = HU ? uzakDokuCiz(ctx.renderer, [[govdeGeo, camKabukM], [cekirdekGeo, ignelikM], [kartGeo, kartM]]) : uzakTex;
    if (HU) { HU.kar.value = k0; HU.islaklik.value = i0; }
    camUzak = { yaz: uzakTex, kar: uzakTexKar, karli: false };
    const uzakM = karLekesiEkle(ortamIsigi(kartAlfa(dokuEkle(std({ map: uzakTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.95 }), [[3, 0.04]], { havaTur: 'genel' }), 0, 256, 512), 1.25));
    const T0 = TURLER[0], eski = [...T0.yakin, T0.uzak];
    T0.yakin = [ornekli(govdeGeo, camKabukM, YKAP(0), 'av_cam', true), ornekli(cekirdekGeo, ignelikM, YKAP(0), 'av_cam_tac', true), ornekli(kartGeo, kartM, YKAP(0), 'av_cam_kart', true)];
    T0.uzak = ornekli(camUzakKartGeometrisi(undefined, undefined, true), uzakM, sayTur[0], 'av_cam_uzak');
    camUzak.m = uzakM;
    for (const m of eski) { grup.remove(m); m.geometry.dispose(); }
    // yapraklı ağaçlar (kavak, meşe): taç çekirdeği + yaprak demeti kartları; uzakta aynı ağacın dokusu; sonbaharda güz dokusu
    const [yYaz, yGuz] = await Promise.all([doku('yaprak_mese_yaz.png', { tekrar: false }), doku('yaprak_mese_guz.png', { tekrar: false })]);
    if (yYaz) {
      const yKartM = karLekesiEkle(ortamIsigi(sallaEkle(kartAlfa(dokuEkle(std({ map: yYaz, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 }), [[2.5, 0.05]], { havaTur: 'genel' }), 0, 512, 483), 0.0014, 3), 1.2));
      yKartM.alphaToCoverage = !mobil;
      const HU = globalThis.__agridaHavaU, k0 = HU?.kar.value ?? 0;
      for (const [t, geoF, n, boy] of [[1, AG.kavakYaprakGeometrisi, mobil ? 120 : 230, 1.5], [2, AG.meseYaprakGeometrisi, mobil ? 110 : 220, 1.6]]) {
        const T = TURLER[t], eskiY = T.yakin[1], eskiU = T.uzak;
        const geo = yaprakKartGeometrisi(geoF(ayr), { n, boy, tohum: 500 + t });
        T.yakin[1] = ornekli(geo, [yaprakM, yKartM], YKAP(t), eskiY.name, true);
        const bb = new THREE.Box3().setFromBufferAttribute(geo.attributes.position), R = Math.max(bb.max.x, -bb.min.x, bb.max.z, -bb.min.z), H = bb.max.y;
        if (HU) HU.kar.value = 0;
        const tex = uzakDokuCiz(ctx.renderer, [[T.yakin[0].geometry, meseKabukM], [geo, [yaprakM, yKartM]]], { R, H });
        if (HU) HU.kar.value = k0;
        T.uzak = ornekli(camUzakKartGeometrisi(R, H), karLekesiEkle(ortamIsigi(kartAlfa(dokuEkle(std({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9 }), [[3, 0.04]], { havaTur: 'genel' }), 0, 256, 512), 1.2)), eskiU.instanceMatrix.count, eskiU.name);
        for (const m of [eskiY, eskiU]) { grup.remove(m); m.geometry.dispose(); }
      }
      yaprakKart = { m: yKartM, yaz: yYaz, guz: yGuz ?? yYaz };
      if (mevsim) mevsimUygula(mevsim);
    }
    sonLod.t = -1;
    console.log('av sahası: fotoğraf dal kartlı çamlar ve yapraklı ağaçlar');
  })().catch((h) => console.warn('dal kartlı çam kurulamadı', h));

  return {
    grup, saha, hayvanlar, kuslar, ses, ayakIzi, kuleler, kancalar, park, traktorYer, baslangic, IC, agacSayisi: NA, caliSayisi: NC,
    icerdeMi: (x, z) => x > DIS.x0 - 50 && x < DIS.x1 + 50 && z > DIS.z0 - 50 && z < DIS.z1 + 50,
    oyuncuYaz(o) { avOyuncu = o; },
    get mevsim() { return mevsim; },
    get kis() { return kis; },
    lodYenile() { sonLod.t = -1; },
    kare(dt, kamera, k, kipAd) {
      const dM = Math.hypot(k.x - AV_SAHASI.merkez.x, k.z - AV_SAHASI.merkez.z);
      grup.visible = dM < 3400;
      if (!grup.visible) { ses.ortam(false); avGok?.guncelle(kamera, { gorunur: false }); return; }
      const hd = ctx.hava?.durum?.(), m = hd?.mevsim; if (m && m !== mevsim) mevsimUygula(m);
      { // gök ışığı: gündüz mavimsi, karda daha çok (kar yansıtır), bulutta biraz az, gece çok az
        const yk = ctx.o?.zaman?.yukseklik ?? 40, gun = Math.min(1, Math.max(0, (yk + 4) / 12)), kar = hd?.karKalinlik ?? 0, bulut = hd?.bulutluluk ?? 0;
        avGok?.guncelle(kamera, { gorunur: dM < 3000, yk, bulut, gunes: ctx.o?.gunes });
        cimen?.guncelle(kamera.position.x, kamera.position.z, mevsim, dM < 2600);
        const g = (0.035 + 0.26 * gun * (1 + 0.45 * kar) * (1 - 0.25 * bulut));
        AV_ORTAM.value.setRGB(0.55 * g, 0.62 * g, 0.74 * g);
      }
      const sim = performance.now();
      const yon = Math.atan2(kamera.matrixWorld.elements[8], kamera.matrixWorld.elements[10]);
      if (sonLod.t < 0 || (sim - sonLod.t > 70 && (Math.hypot(kamera.position.x - sonLod.x, kamera.position.z - sonLod.z) > 5 || Math.abs(Math.atan2(Math.sin(yon - sonLod.yon), Math.cos(yon - sonLod.yon))) > 0.16 || Math.abs(kamera.fov - sonLod.fov) > 4)) || sim - sonLod.t > 2000) { // en çok ~14 kez/sn
        lodYaz(kamera); sonLod = { x: kamera.position.x, z: kamera.position.z, yon, fov: kamera.fov, t: sim };
      }
      AV_KAR.value = { kis: 1850, ilkbahar: 2210, sonbahar: 2260, yaz: 2310 }[mevsim] ?? 2310;
      if (camUzak?.m) { const karli = (globalThis.__agridaHavaU?.kar.value ?? hd?.karKalinlik ?? 0) > (camUzak.karli ? 0.3 : 0.45); if (karli !== camUzak.karli) { camUzak.karli = karli; camUzak.m.map = karli ? camUzak.kar : camUzak.yaz; } }
      ayakIzi.karYagiyor(hd?.tur === 'kar' ? 1 : 0); ayakIzi.guncelle(dt); // izler solar; kar yağarken çabuk kapanır
      if (dM > 2300) { ses.ortam(false); return; }
      const arac = kipAd !== 'av' && kipAd !== 'yaya' && kipAd !== 'kayak';
      const fx = -kamera.matrixWorld.elements[8], fz = -kamera.matrixWorld.elements[10];
      const saat0 = ctx.o?.zaman?.saat ?? 13;
      const oyuncu = kipAd === 'av' && avOyuncu ? { ...avOyuncu, fx, fz, saat: saat0 }
        : { x: k.x, z: k.z, gurultu: arac ? 150 * Math.min(1, 0.4 + (k.hiz ?? 0) / 8) : 30, siluet: arac ? 170 : 95, hareketli: (k.hiz ?? 0) > 0.3, comel: false, fx, fz, saat: saat0 };
      hayvanlar.guncelle(dt, oyuncu);
      hayvanlar.yaz();
      kuslar.guncelle(dt, oyuncu); kuslar.yaz();
      doldurT -= dt; if (doldurT <= 0) { doldurT = 22 + Math.random() * 18; hayvanlar.doldur(oyuncu); kuslar.doldur(oyuncu); }
      // ortam: ağaçlar arasında rüzgâr, gündüz kuş (kışın karga)
      const icerde = saha.icinde(k.x, k.z) || Math.hypot(k.x - ACIKLIK.x, k.z - ACIKLIK.z) < 120;
      ses.ortam(icerde && !arac, (ctx.hava?.durum?.().ruzgar ?? 0.3));
      ortamT -= dt;
      if (icerde && !arac && ortamT <= 0) {
        const saat = ctx.o?.zaman?.saat ?? 13; ortamT = 3 + Math.random() * 7;
        if (saat > 5.5 && saat < 19.5) { if (kis) { if (Math.random() < 0.35) ses.karga(); } else if (Math.random() < 0.8) ses.kus(); }
      }
    },
  };
}
