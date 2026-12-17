// Av sahası: Bardaklı köyünün (Doğubayazıt) doğusundaki koruluk. Uydu örtüsü (ESA WorldCover) burada gerçekten ağaçlık
// (kavaklık, sulak çayır, tarla kenarları); oyun bunu sık bir ormana tamamlar. Köyün doğu çıkışındaki tabelanın yanından
// (OSM toprak yolu) ayrılan stabilize orman yolu ormanın kuzey kenarındaki açıklığa iner: orada oyuncunun arabası, saman
// balyalı römorklu bir traktör ve odun yığını durur. İçeride çayır açıklıkları, iki pusu kulesi, devrik ağaçlar, kütükler, kayalar.
//  · Ağaçlar: sarıçam, kavak, meşe (av-agac.js). Her tür için yakın (ayrıntılı) ve uzak (sade) InstancedMesh; örnek listesi
//    kamera kıpırdayınca yeniden yazılır (uzaklık + bakış açısı süzgeci): ormanda ~10–12 çizim.
//  · Mevsim: kışın kavak yapraksız, meşelerin bir kısmında kuru kahve yaprak, çam katlarında kar; güzün sarı/turuncu.
//  · Çarpışma: gövde/kaya/kütük çemberleri 8 m'lik ızgarada; mermi engeli (ızgarada ışın yürüyüşü) ve arazi.
//  · Hayvanlar (av-hayvan.js) burada yaşar; oyuncudan 1,6 km uzakta durur, 3 km uzakta saha gizlenir.
import * as THREE from './lib/three.module.js';
import { dokuEkle } from './stiller/ortak.js';
import * as AG from './av-agac.js';
import { ortamIsigi, AV_ORTAM } from './av-agac.js';
import { hayvanlarKur } from './av-hayvan.js';
import { avSesiKur } from './av-ses.js';
import { aracModeliOlustur } from './araclar-modeller.js';
import { aracKutusuOlc, sabitAracEkle } from './arac-engel.js';

// İç alan (hayvanlar ve av), dış alan (ağaçlar), orman yolu (köy yolundan açıklığa), açıklık ve çayırlar
const IC = { x0: -4880, x1: -4135, z0: -17990, z1: -17015 };
const DIS = { x0: -4960, x1: -3960, z0: -18070, z1: -16880 };
const YOL = [[-4813, -18762], [-4738, -18624], [-4655, -18432], [-4590, -18218], [-4540, -18010], [-4500, -17858], [-4480, -17790]];
const CAYIRLAR = [{ x: -4620, z: -17470, r: 58 }, { x: -4262, z: -17640, r: 45 }, { x: -4760, z: -17215, r: 42 }, { x: -4405, z: -17185, r: 38 }, { x: -4300, z: -17890, r: 34 }];
export const AV_SAHASI = {
  ad: 'Av Sahası', not: 'Bardaklı köyünün doğusundaki koruluk · tavşan, geyik', merkez: { x: (IC.x0 + IC.x1) / 2, z: (IC.z0 + IC.z1) / 2 },
  x: YOL[YOL.length - 1][0], z: YOL[YOL.length - 1][1], sinir: IC,
};

const KIS_CIPLAK = 0.85; // kışın meşelerin bu oranı yapraksız (kalanında kuru kahve yaprak)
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

// orman yolu: karda teker izleri (aIz) açık kalır, kar örtüsünün altında koyu çamur/çakıl görünür
function izliKar(m) {
  const eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => {
    eski?.(s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aIz;\nvarying float vIz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIz = aIz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vIz;')
      .replace('#include <roughnessmap_fragment>', 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.3, 0.26) * (0.85 + 0.3 * dkN(vDk.xz * 1.7)), clamp(vIz, 0.0, 1.0) * dkKarM * 0.8);\n#include <roughnessmap_fragment>');
  };
  m.customProgramCacheKey = () => (anahtar ? anahtar() : '') + 'iz1';
  return m;
}

export async function avSahasiKur(ctx, { mobil = false, durumYaz = () => {} } = {}) {
  const { sahne, zemin } = ctx;
  const ayr = mobil ? 0.6 : 1;
  const grup = new THREE.Group(); grup.name = 'av_sahasi';
  const ortu = (x, z) => { const iz = zemin.izgara(x, z); if (!iz?.ortu || iz.ad !== 'koy') return -1; const i = Math.round((x - iz.x0) / iz.dx), j = Math.round((z - iz.z0) / iz.dz); return iz.ortu[Math.min(iz.nz - 1, Math.max(0, j)) * iz.nx + Math.min(iz.nx - 1, Math.max(0, i))]; };
  const yerY = (x, z) => zemin.y(x, z);

  // ---------- malzemeler ----------
  const std = (ek) => new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, ...ek });
  const ignelikM = ortamIsigi(sallaEkle(dokuEkle(std({ roughness: 0.9, side: THREE.DoubleSide }), [[0.7, 0.12], [3, 0.08]], { havaTur: 'genel' }), 0.0011, 5), 1.2);
  const yaprakM = ortamIsigi(sallaEkle(dokuEkle(std({ roughness: 0.86 }), [[0.6, 0.14], [2.5, 0.08]], { havaTur: 'genel' }), 0.0014, 3), 1.2);
  const kabukM = ortamIsigi(dokuEkle(std({ roughness: 0.95 }), [[0.25, 0.12], [1.2, 0.06]], { havaTur: 'genel' }), 1.2);
  const caliM = ortamIsigi(sallaEkle(dokuEkle(std({ roughness: 0.9 }), [[0.4, 0.15]], { havaTur: 'genel' }), 0.02, 0.3), 1.2);
  const yolM = izliKar(dokuEkle(std({ roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }), [[0.9, 0.14], [4, 0.1]], { havaTur: 'yol' }));

  // ---------- orman yolu: Catmull-Rom, 3 m'de bir kesit; banket, çakıl, iki teker izi, ortası otlu ----------
  durumYaz('Orman yolu…');
  const egri = new THREE.CatmullRomCurve3(YOL.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const yolNok = egri.getSpacedPoints(Math.ceil(egri.getLength() / 3)).map((p) => [p.x, p.z]);
  const yolKovasi = new Map(); // yol noktaları 20 m kovalarda (uzaklık sorgusu)
  const kova = (x, z) => Math.floor(x / 20) * 100000 + Math.floor(z / 20);
  yolNok.forEach(([x, z], i) => { const k = kova(x, z); if (!yolKovasi.has(k)) yolKovasi.set(k, []); yolKovasi.get(k).push(i); });
  const yolMesafe = (x, z) => {
    let en = Infinity; const ix = Math.floor(x / 20), iz = Math.floor(z / 20);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of yolKovasi.get((ix + a) * 100000 + iz + b) ?? []) { const [px, pz] = yolNok[i]; en = Math.min(en, Math.hypot(px - x, pz - z)); }
    return en;
  };
  {
    const KES = [[-2.1, '#72684a', 0.03, 0], [-1.45, '#9a8b6d', 0.07, 0.15], [-1.05, '#6a5942', 0.05, 1], [-0.65, '#6a5942', 0.05, 1], [-0.25, '#6e7445', 0.075, 0.1], [0.25, '#6e7445', 0.075, 0.1], [0.65, '#6a5942', 0.05, 1], [1.05, '#6a5942', 0.05, 1], [1.45, '#9a8b6d', 0.07, 0.15], [2.1, '#72684a', 0.03, 0]].map(([o, c, y, iz]) => [o, new THREE.Color(c), y, iz]);
    const P = [], C = [], N = [], I = [], IZ = [], n = yolNok.length, w = KES.length;
    for (let i = 0; i < n; i++) {
      const a = yolNok[Math.max(0, i - 1)], b = yolNok[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
      const bas = smo(0, 8, i * 3); // köy yoluna karışan baş
      for (const [o, c, y, iz] of KES) {
        IZ.push(iz * (0.75 + 0.25 * sn(i / 3, o, 17)));
        const x = yolNok[i][0] - tz * o, z = yolNok[i][1] + tx * o, r = 0.9 + H(x, z, 5) * 0.2;
        P.push(x, yerY(x, z) + y * (0.4 + 0.6 * bas) + 0.035, z); N.push(0, 1, 0); C.push(c.r * r, c.g * r, c.b * r); // ayrıntılı karo yüzeyi (görünen kaba ağ değil)
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j, b = a + 1, c = a + w, d = c + 1; I.push(a, b, c, b, d, c); } // yüzler yukarı
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('aIz', new THREE.Float32BufferAttribute(IZ, 1));
    g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, yolM); m.receiveShadow = true; m.name = 'av_orman_yolu'; grup.add(m);
  }

  // ---------- açıklık: arabanın, traktörün ve odun yığınının yeri ----------
  const [ex, ez] = YOL[YOL.length - 1], [px0, pz0] = yolNok[yolNok.length - 4];
  const fL = Math.hypot(ex - px0, ez - pz0), fx = (ex - px0) / fL, fz = (ez - pz0) / fL, yanX = fz, yanZ = -fx, yonF = Math.atan2(fx, fz);
  const ACIKLIK = { x: ex + fx * 6, z: ez + fz * 6, r: 30 };
  const park = { x: ex + yanX * 4.2 - fx * 2, z: ez + yanZ * 4.2 - fz * 2, yon: yonF + Math.PI };
  const traktorYer = { x: ex - yanX * 5.5 + fx * 5, z: ez - yanZ * 5.5 + fz * 5, yon: yonF + 0.35 };
  const odunYer = { x: ex - yanX * 7.5 - fx * 4, z: ez - yanZ * 7.5 - fz * 4, yon: yonF + Math.PI / 2 };
  const baslangic = { x: ex + fx * 8 + yanX * 1.5, z: ez + fz * 8 + yanZ * 1.5, yon: yonF };

  // pusu kuleleri: çayırların kenarında, merdiven çayırın tersine (oturan avcı çayıra bakar)
  const kuleler = [];
  for (const [ci, ux, uz] of [[0, 0.75, -0.66], [2, 0.7, -0.7]]) {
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
  const ADIM = mobil ? 10.5 : 8.2, tAgac = [], caliYer = [];
  const acikMi = (x, z) => { // çayır ve açıklıklarda ağaç yok (kenarı gürültülü), kenarda seyrelir
    let k = 1;
    for (const c of [...CAYIRLAR, ACIKLIK]) { const d = Math.hypot(x - c.x, z - c.z) - c.r * (0.82 + 0.36 * sn(x / 14, z / 14, 11)); if (d < 0) return 0; if (d < 14) k = Math.min(k, d / 14); }
    for (const t of kuleler) if (Math.hypot(x - t.x, z - t.z) < 6) return 0;
    if (Math.hypot(x - traktorYer.x, z - traktorYer.z) < 12 || Math.hypot(x - odunYer.x, z - odunYer.z) < 5) return 0;
    return k;
  };
  let sayac = 0;
  for (let z = DIS.z0; z <= DIS.z1; z += ADIM) {
    for (let x = DIS.x0; x <= DIS.x1; x += ADIM) {
      const o0 = ortu(x, z), dikim = o0 === 40; // tarla: sıralı çam dikimi (ağaçlandırma)
      const jit = dikim ? 0.22 : 0.85;
      const jx = x + (H(x, z, 1) - 0.5) * ADIM * jit, jz = z + (H(x, z, 2) - 0.5) * ADIM * jit;
      const o = dikim ? o0 : ortu(jx, jz);
      if (o === 80 || o === 50) continue;
      if (yolMesafe(jx, jz) < 5.5) continue;
      const n = fbm(jx, jz);
      let p;
      if (o === 10 || o === -1) p = 0.9;
      else if (o === 90) p = 0.55;
      else if (o === 40) p = n > 0.47 ? 0.9 : 0.04;
      else p = n > 0.42 ? 0.86 : n > 0.34 ? 0.4 : 0.07;
      p *= smo(DIS.x0, IC.x0 + 30, jx) * smo(DIS.z0, IC.z0 - 10, jz); // köy ve tarla yanında seyrel
      p *= acikMi(jx, jz);
      if (p <= 0.001) continue;
      if (zemin.bitkiYok?.(jx, jz)) continue;
      const r = H(jx, jz, 3);
      if (r > p) { // ağaç yok: kenarda ve boşlukta çalı
        const cp = p > 0.5 ? 0.16 : p > 0.08 ? 0.3 : 0.04;
        if (H(jx, jz, 4) < cp) caliYer.push([jx + (H(jx, jz, 9) - 0.5) * 3, jz + (H(jx, jz, 10) - 0.5) * 3]);
        continue;
      }
      const s = H(jx, jz, 6);
      let tur; // 0 çam, 1 kavak, 2 meşe
      if (dikim) tur = s < 0.9 ? 0 : 2;
      else if (o === 10 || o === -1) tur = s < 0.42 ? 1 : s < 0.76 ? 0 : 2;
      else if (o === 90) tur = s < 0.78 ? 1 : 2;
      else tur = s < 0.6 ? 0 : 2;
      const v = H(jx, jz, 7);
      const olcek = dikim ? 0.72 + v * 0.26 : tur === 0 ? 0.7 + v * 0.55 : tur === 1 ? 0.75 + v * 0.45 : 0.75 + v * 0.5;
      tAgac.push([jx, jz, tur, olcek, H(jx, jz, 8) * Math.PI * 2, v]);
      if (H(jx, jz, 12) < (p > 0.5 ? 0.1 : 0.05)) caliYer.push([jx + 3 + H(jx, jz, 13) * 2, jz - 2 + H(jx, jz, 14) * 3]);
      if (++sayac % 1500 === 0) await nefes();
    }
  }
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
    const P = new Float32Array(NX * NZ * 3), C = new Float32Array(NX * NZ * 4), I = [];
    const DOK = new THREE.Color('#5b5236'), IGNE = new THREE.Color('#6a5638'), CIM = new THREE.Color('#6f7c3d'), c = new THREE.Color();
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = (i0 + i) * A, z = (j0 + j) * A, k = j * NX + i, d = yog2[k];
      P[k * 3] = x; P[k * 3 + 1] = yerY(x, z) + 0.04; P[k * 3 + 2] = z;
      c.copy(CIM).lerp(H(x, z, 61) < 0.5 ? DOK : IGNE, smo(0.15, 0.7, d)).multiplyScalar(0.9 + H(x, z, 62) * 0.2);
      const kenar = Math.min(x - DIS.x0, DIS.x1 - x, z - DIS.z0, DIS.z1 - z);
      C[k * 4] = c.r; C[k * 4 + 1] = c.g; C[k * 4 + 2] = c.b; C[k * 4 + 3] = (0.42 + 0.48 * smo(0.1, 0.6, d)) * smo(0, 90, kenar) * smo(2.5, 7, yolMesafe(x, z)) * (ortu(x, z) === 80 ? 0 : 1);
    }
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const x = (i0 + i) * A, z = (j0 + j) * A;
      if (!koyMu(x + 1, z + 1) || !koyMu(x + A - 1, z + A - 1)) continue; // yalnız köy karosu üstünde (kaba arazide köşegen başka)
      const a = j * NX + i, b = a + 1, cc = a + NX, dd = cc + 1;
      I.push(a, cc, b, dd, b, cc); // köşegen b–c (Izgara.yukseklik ile aynı), yüzler yukarı
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 4));
    g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
    const tm = ortamIsigi(dokuEkle(std({ roughness: 0.97, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 }), [[1.3, 0.16], [5, 0.12], [18, 0.08]], { havaTur: 'genel' }), 1.4);
    const taban = new THREE.Mesh(g, tm); taban.receiveShadow = true; taban.renderOrder = -1; taban.name = 'av_orman_tabani'; grup.add(taban);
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
  const rastIc = (k, kosul) => { const L = []; for (let i = 0; i < k * 8 && L.length < k; i++) { const x = IC.x0 + H(i, k, 31) * (IC.x1 - IC.x0), z = IC.z0 + H(k, i, 32) * (IC.z1 - IC.z0); if (ortu(x, z) === 80 || yolMesafe(x, z) < 6 || acikMi(x, z) < 0.5 || zemin.bitkiYok?.(x, z) || engelYakin(x, z, 2.5)) continue; if (kosul && !kosul(x, z)) continue; L.push([x, z]); } return L; };
  const engelYakin = (x, z, r) => { for (const i of izgara.get(hk(Math.floor(x / HC), Math.floor(z / HC))) ?? []) { const e = engeller[i]; if (Math.hypot(e.x - x, e.z - z) < r + e.r) return true; } return false; };
  const kayalar = rastIc(mobil ? 30 : 55).map(([x, z], i) => [x, z, H(x, z, 41) * 6.28, 0.5 + H(x, z, 42) * 1.1, -0.15]);
  const kutukler = rastIc(mobil ? 40 : 80, (x, z) => fbm(x, z) > 0.38).map(([x, z]) => [x, z, H(x, z, 43) * 6.28, 0.8 + H(x, z, 44) * 0.5, -0.05]);
  const devrikler = rastIc(mobil ? 25 : 50, (x, z) => fbm(x, z) > 0.4).map(([x, z]) => [x, z, H(x, z, 45) * 6.28, 0.8 + H(x, z, 46) * 0.4, -0.05]);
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
    tm.grup.position.set(traktorYer.x, yerY(traktorYer.x, traktorYer.z) + 0.02, traktorYer.z); tm.grup.rotation.set(0, traktorYer.yon, 0); tm.grup.updateMatrixWorld(true);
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
  function mevsimUygula(m) {
    mevsim = m; kis = m === 'kis';
    for (const k of ['kavak', 'mese', 'cali']) tonRenk[k].set(TON[k][m] ?? TON[k].yaz);
    hayvanlar?.kisAyarla(kis);
    sonLod.t = -1; // yeniden yaz
  }
  function lodYaz(kam) {
    const kx = kam.position.x, kz = kam.position.z;
    kam.getWorldDirection(_dir); let dl = Math.hypot(_dir.x, _dir.z); const bx = dl > 0.05 ? _dir.x / dl : 0, bz = dl > 0.05 ? _dir.z / dl : 1;
    const yatayYarim = Math.atan(Math.tan((kam.fov * Math.PI) / 360) * kam.aspect);
    const sinir = Math.min(Math.PI, yatayYarim + 0.5), cosLim = dl > 0.05 ? Math.cos(sinir) : -2;
    const zoom = Math.min(2.4, 60 / kam.fov), YR = (mobil ? 55 : 115) * zoom, YR2 = YR * YR, UR = mobil ? 650 : 1150, UR2 = UR * UR;
    const SEY0 = (mobil ? 220 : 380) * zoom, SEY1 = (mobil ? 400 : 650) * zoom;
    const sY = [0, 0, 0], sU = [0, 0, 0], sC = [0, 0, 0];
    for (let i = 0; i < NA; i++) {
      const dx = tx[i] - kx, dz = tz[i] - kz, d2 = dx * dx + dz * dz;
      if (d2 > UR2) continue;
      if (d2 > 625) { const d = Math.sqrt(d2); if (dx * bx + dz * bz < cosLim * d) continue; if (d > SEY0 && tSeyrek[i] > (d > SEY1 ? 0.38 : 0.62)) continue; } // uzakta seyrelt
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
    }
    for (let t = 0; t < 3; t++) {
      const T = TURLER[t];
      T.yakin.forEach((M, k) => { M.count = k === T.yaprak ? (M.userData.s ?? 0) : sY[t]; M.userData.s = 0; M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; });
      T.uzak.count = sU[t]; T.uzak.instanceMatrix.needsUpdate = true; T.uzak.instanceColor.needsUpdate = true;
      if (T.ciplak) { T.ciplak.count = sC[t]; T.ciplak.instanceMatrix.needsUpdate = true; T.ciplak.instanceColor.needsUpdate = true; }
    }
    // çalılar (yakında)
    const CR2 = (mobil ? 110 : 220) ** 2 * zoom; let sc = 0;
    const ck = caliMesh.instanceMatrix.count, c = tonRenk.cali;
    for (let i = 0; i < NC && sc < ck; i++) {
      const dx = cx[i] - kx, dz = cz[i] - kz, d2 = dx * dx + dz * dz;
      if (d2 > CR2) continue;
      if (d2 > 400) { const d = Math.sqrt(d2); if (dx * bx + dz * bz < cosLim * d) continue; }
      caliMesh.instanceMatrix.array.set(cM.subarray(i * 16, i * 16 + 16), sc * 16);
      const vv = 0.8 + cVar[i] * 0.35; caliMesh.instanceColor.array[sc * 3] = c.r * vv; caliMesh.instanceColor.array[sc * 3 + 1] = c.g * vv; caliMesh.instanceColor.array[sc * 3 + 2] = c.b * vv;
      sc++;
    }
    caliMesh.count = sc; caliMesh.instanceMatrix.needsUpdate = true; caliMesh.instanceColor.needsUpdate = true;
  }
  const _dir = new THREE.Vector3(), _isin = new THREE.Raycaster(), _mm = new THREE.Matrix4(), _nv = new THREE.Vector3();

  // ---------- saha sorguları (hayvanlar ve av kipi) ----------
  const saha = {
    merkez: AV_SAHASI.merkez,
    icinde: (x, z) => x > IC.x0 && x < IC.x1 && z > IC.z0 && z < IC.z1,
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
    rastgeleNokta(tur, cx0 = null, cz0 = null, r0 = 0) {
      for (let k = 0; k < 30; k++) {
        let x, z;
        if (cx0 !== null) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r0; x = cx0 + Math.cos(a) * d; z = cz0 + Math.sin(a) * d; }
        else if (Math.random() < (tur === 'geyik' ? 0.55 : 0.35)) { const c = CAYIRLAR[Math.floor(Math.random() * CAYIRLAR.length)], a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * c.r * 0.85; x = c.x + Math.cos(a) * d; z = c.z + Math.sin(a) * d; }
        else { x = IC.x0 + 15 + Math.random() * (IC.x1 - IC.x0 - 30); z = IC.z0 + 15 + Math.random() * (IC.z1 - IC.z0 - 30); }
        if (!saha.icinde(x, z) || saha.suMu(x, z) || saha.engelVar(x, z, 1.2) || Math.hypot(x - ACIKLIK.x, z - ACIKLIK.z) < 45) continue;
        return [x, z];
      }
      return null;
    },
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
      if (yolMesafe(x, z) < 2.3) return 'cakil';
      const o = ortu(x, z);
      if (o === 90 || o === 80 || (hd.islaklik ?? 0) > 0.55) return 'camur';
      let d = 0; if (tabanYog) { const i = Math.round(x / tabanYog.A) - tabanYog.i0, j = Math.round(z / tabanYog.A) - tabanYog.j0; if (i >= 0 && j >= 0 && i < tabanYog.NX && j < tabanYog.NZ) d = tabanYog.yog2[j * tabanYog.NX + i]; }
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
  const hayvanlar = hayvanlarKur({ sahne: grup, saha, mobil, ses });
  hayvanlar.doldur({ x: baslangic.x, z: baslangic.z, fx: Math.sin(baslangic.yon), fz: Math.cos(baslangic.yon) }, true);
  mevsimUygula(ctx.hava?.durum?.().mevsim ?? 'yaz');

  // oyuncu durumu: av kipi her kare yazar; başka kiplerde kip adına göre (araç gürültülü)
  let avOyuncu = null, doldurT = 0, ortamT = 3;
  return {
    grup, saha, hayvanlar, ses, kuleler, park, traktorYer, baslangic, IC,
    icerdeMi: (x, z) => x > DIS.x0 - 50 && x < DIS.x1 + 50 && z > DIS.z0 - 50 && z < DIS.z1 + 50,
    oyuncuYaz(o) { avOyuncu = o; },
    get mevsim() { return mevsim; },
    get kis() { return kis; },
    lodYenile() { sonLod.t = -1; },
    kare(dt, kamera, k, kipAd) {
      const dM = Math.hypot(k.x - AV_SAHASI.merkez.x, k.z - AV_SAHASI.merkez.z);
      grup.visible = dM < 3000;
      if (!grup.visible) { ses.ortam(false); return; }
      const hd = ctx.hava?.durum?.(), m = hd?.mevsim; if (m && m !== mevsim) mevsimUygula(m);
      { // gök ışığı: gündüz mavimsi, karda daha çok (kar yansıtır), bulutta biraz az, gece çok az
        const yk = ctx.o?.zaman?.yukseklik ?? 40, gun = Math.min(1, Math.max(0, (yk + 4) / 12)), kar = hd?.karKalinlik ?? 0, bulut = hd?.bulutluluk ?? 0;
        const g = (0.035 + 0.26 * gun * (1 + 0.45 * kar) * (1 - 0.25 * bulut));
        AV_ORTAM.value.setRGB(0.55 * g, 0.62 * g, 0.74 * g);
      }
      const sim = performance.now();
      const yon = Math.atan2(kamera.matrixWorld.elements[8], kamera.matrixWorld.elements[10]);
      if (sonLod.t < 0 || (sim - sonLod.t > 70 && (Math.hypot(kamera.position.x - sonLod.x, kamera.position.z - sonLod.z) > 5 || Math.abs(Math.atan2(Math.sin(yon - sonLod.yon), Math.cos(yon - sonLod.yon))) > 0.16 || Math.abs(kamera.fov - sonLod.fov) > 4)) || sim - sonLod.t > 2000) { // en çok ~14 kez/sn
        lodYaz(kamera); sonLod = { x: kamera.position.x, z: kamera.position.z, yon, fov: kamera.fov, t: sim };
      }
      if (dM > 1600) { ses.ortam(false); return; }
      const arac = kipAd !== 'av' && kipAd !== 'yaya' && kipAd !== 'kayak';
      const fx = -kamera.matrixWorld.elements[8], fz = -kamera.matrixWorld.elements[10];
      const oyuncu = kipAd === 'av' && avOyuncu ? { ...avOyuncu, fx, fz }
        : { x: k.x, z: k.z, gurultu: arac ? 150 * Math.min(1, 0.4 + (k.hiz ?? 0) / 8) : 30, siluet: arac ? 170 : 95, hareketli: (k.hiz ?? 0) > 0.3, comel: false, fx, fz };
      hayvanlar.guncelle(dt, oyuncu);
      hayvanlar.yaz();
      doldurT -= dt; if (doldurT <= 0) { doldurT = 22 + Math.random() * 18; hayvanlar.doldur(oyuncu); }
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
