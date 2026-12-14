// Doğubayazıt araç modelleri (kodla, marka/logo ve hazır model yok).
// 7 araç: eski tip sedan, hatchback, kamyonet/pikap, köy minibüsü, traktör (+ isteğe bağlı römork), panelvan, taksi.
// Sözleşme: aracModeliOlustur(tur, sec?) →
//   { grup, tekerler: [Mesh], onlar: [Object3D], renkAyarla(css), plakaAyarla(yazi),
//     surusAyar: { maxHiz, ivme, fren, donus, agirlik, yerdenYukseklik, tekerYaricap, aks }, ... }
// Köy minibüsü ayrıca: koltuklar: [{x,y,z}], kapi: {x,z}, kapiAc(t), yolcuAyarla(n), kabinGoz(v).
// Traktör ayrıca: romorkAyarla(acik).
// Bütçe: durağan parçalar birlestirStatik ile birleşir; araç başına ≤ 8 çizim, telefonda ≤ 10 bin üçgen; eskitme.js uygulanır.
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; lastiklerin altı tam y = 0.
import * as THREE from './lib/three.module.js';
import { birlestirStatik } from './birlestir.js';
import { eskit } from './eskitme.js';

const PLAKA_ONBELLEK = new Map();
const HARFLER = 'ABCDEFGHKLMNPRSTUVYZ';

export function rastgelePlaka(onEk = '') {
  const h = () => HARFLER[Math.floor(Math.random() * HARFLER.length)];
  const n = (min, max) => Math.floor(min + Math.random() * (max - min + 1));
  if (onEk === 'T') return `04 T ${String(n(1000, 9999))}`;
  const tur = Math.floor(Math.random() * 3);
  if (tur === 0) return `04 ${h()}${h()} ${n(100, 999)}`;
  if (tur === 1) return `04 ${h()}${h()}${h()} ${n(10, 99)}`;
  return `04 ${h()} ${n(1000, 9999)}`;
}

export const GARAJ_RENKLERI = [
  { ad: 'Kiremit', hex: '#c44d2d' },
  { ad: 'Beyaz', hex: '#f0eee6' },
  { ad: 'Gümüş', hex: '#b6bcc4' },
  { ad: 'Mavi', hex: '#2b6396' },
  { ad: 'Kırmızı', hex: '#b82924' },
  { ad: 'Taksi Sarı', hex: '#f2be1a' },
  { ad: 'Zeytin', hex: '#4b664f' },
  { ad: 'Lacivert', hex: '#1e3a5f' },
  { ad: 'Bordo', hex: '#6e2028' },
  { ad: 'Antrasit', hex: '#2f333a' },
];

export const ARAC_TURLERI = [
  {
    tur: 'sedan',
    ad: 'Eski Tip Sedan',
    etiket: 'Klasik',
    aciklama: 'Doğubayazıt sokaklarının tanıdık 3 kutulu klasiği. Dengeli sürüş ve sağlam gövde.',
    varsayilanRenk: '#c44d2d',
    varsayilanPlaka: '04 AGR 04',
    surusAyar: { maxHiz: 29.5, ivme: 8.6, fren: 16.0, donus: 1.0, agirlik: 1080, yerdenYukseklik: 0.21, tekerYaricap: 0.34, aks: 2.58 },
  },
  {
    tur: 'hatchback',
    ad: 'Hatchback',
    etiket: 'Şehir',
    aciklama: 'Kompakt, atik ve kıvrak. Çarşının dar sokaklarında rahat dönüş ve güçlü fren.',
    varsayilanRenk: '#2b6396',
    varsayilanPlaka: '04 DB 418',
    surusAyar: { maxHiz: 31.0, ivme: 9.8, fren: 17.5, donus: 1.14, agirlik: 960, yerdenYukseklik: 0.19, tekerYaricap: 0.32, aks: 2.42 },
  },
  {
    tur: 'kamyonet',
    ad: 'Kamyonet / Pikap',
    etiket: 'Yük',
    aciklama: 'Tek kabin, ahşap korkuluklu açık kasa. Bozuk köy yolları ve yük taşımak için yüksek şasi.',
    varsayilanRenk: '#ebe7dc',
    varsayilanPlaka: '04 KM 704',
    surusAyar: { maxHiz: 26.0, ivme: 7.4, fren: 14.2, donus: 0.90, agirlik: 1850, yerdenYukseklik: 0.31, tekerYaricap: 0.39, aks: 3.00 },
  },
  {
    tur: 'minibus',
    ad: 'Köy Minibüsü',
    etiket: 'Yolcu · 15',
    aciklama: '15 kişilik köy servisi. Sürgülü yan kapı, tavan bagajı ve içeriden görünen koltuk sıraları.',
    varsayilanRenk: '#f2f0e8',
    varsayilanPlaka: '04 M 0412',
    surusAyar: { maxHiz: 24.0, ivme: 6.2, fren: 13.0, donus: 0.82, agirlik: 2850, yerdenYukseklik: 0.28, tekerYaricap: 0.36, aks: 3.40 },
  },
  {
    tur: 'traktor',
    ad: 'Traktör',
    etiket: 'Tarım',
    aciklama: 'İri dişli arka tekerlekler, yüksek çekiş gücü ve isteğe bağlı saman yüklü çiftlik römorku.',
    varsayilanRenk: '#b82924',
    varsayilanPlaka: '04 TR 284',
    surusAyar: { maxHiz: 12.5, ivme: 5.5, fren: 11.5, donus: 0.95, agirlik: 3200, yerdenYukseklik: 0.48, tekerYaricap: 0.56, aks: 2.15 },
  },
  {
    tur: 'panelvan',
    ad: 'Panelvan',
    etiket: 'Ticari',
    aciklama: 'Kapalı kasalı dağıtım aracı. Geniş yük hacmi, çift arka kapı ve ağır ticari süspansiyon.',
    varsayilanRenk: '#e9e8e2',
    varsayilanPlaka: '04 PV 590',
    surusAyar: { maxHiz: 27.0, ivme: 7.2, fren: 14.5, donus: 0.88, agirlik: 2200, yerdenYukseklik: 0.25, tekerYaricap: 0.35, aks: 3.15 },
  },
  {
    tur: 'taksi',
    ad: 'Taksi',
    etiket: 'Hizmet',
    aciklama: 'Sarı şehir taksisi, ışıklı tepe tabelası ve damalı yan şerit. Hızlı ve çevik.',
    varsayilanRenk: '#f2be1a',
    varsayilanPlaka: '04 T 0421',
    surusAyar: { maxHiz: 30.5, ivme: 9.2, fren: 16.8, donus: 1.06, agirlik: 1120, yerdenYukseklik: 0.20, tekerYaricap: 0.34, aks: 2.62 },
  },
];

const C = (h) => (h instanceof THREE.Color ? h : new THREE.Color(h));

// Köşe renkli geometri biriktirici (tüm parçaları yüksek kalitede tek tamponda toplar)
class Ag {
  constructor() { this.P = []; this.N = []; this.C = []; }

  ekle(geo, renk = '#ffffff', mat4 = null) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (mat4) g.applyMatrix4(mat4);
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position, nor = g.attributes.normal;
    const col = C(renk);
    for (let i = 0; i < pos.count; i++) {
      this.P.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      this.N.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      this.C.push(col.r, col.g, col.b);
    }
    if (g !== geo) g.dispose();
    geo.dispose();
    return this;
  }

  kutu(x0, x1, y0, y1, z0, z1, renk = '#ffffff') {
    const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0);
    if (w < 1e-4 || h < 1e-4 || d < 1e-4) return this;
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    return this.ekle(g, renk);
  }

  // Saat tersi dışa bakan dörtgen
  dortgen(a, b, c, d, renk = '#ffffff', ciftYon = false) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const L = Math.hypot(nx, ny, nz) || 1;
    nx /= L; ny /= L; nz /= L;
    const col = C(renk);
    for (const q of [a, b, c, a, c, d]) {
      this.P.push(q[0], q[1], q[2]);
      this.N.push(nx, ny, nz);
      this.C.push(col.r, col.g, col.b);
    }
    if (ciftYon) {
      for (const q of [a, c, b, a, d, c]) {
        this.P.push(q[0], q[1], q[2]);
        this.N.push(-nx, -ny, -nz);
        this.C.push(col.r, col.g, col.b);
      }
    }
    return this;
  }

  // İki nokta arası dairesel boru (korkuluk, egzoz, şasi, ROPS, ayna kolu)
  boru(a, b, r, renk = '#ffffff', seg = 8, r2 = r) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const L = A.distanceTo(B);
    if (L < 1e-4) return this;
    const g = new THREE.CylinderGeometry(r2, r, L, seg);
    const dir = B.clone().sub(A).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const m = new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
    return this.ekle(g, renk, m);
  }

  // İki nokta arası kare kesitli kiriş/dikme (A/B/C/D pencere dikmeleri)
  dikme(a, b, wx, wz, renk = '#ffffff') {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const L = Math.hypot(...d);
    if (L < 1e-4) return this;
    const kx = wx * 0.5, kz = wz * 0.5;
    const p = [
      [a[0] - kx, a[1], a[2] - kz], [a[0] + kx, a[1], a[2] - kz],
      [a[0] + kx, a[1], a[2] + kz], [a[0] - kx, a[1], a[2] + kz],
    ];
    const q = [
      [b[0] - kx, b[1], b[2] - kz], [b[0] + kx, b[1], b[2] - kz],
      [b[0] + kx, b[1], b[2] + kz], [b[0] - kx, b[1], b[2] + kz],
    ];
    // 4 yan yüz (dışa bakan)
    this.dortgen(p[0], p[1], q[1], q[0], renk, true);
    this.dortgen(p[1], p[2], q[2], q[1], renk, true);
    this.dortgen(p[2], p[3], q[3], q[2], renk, true);
    this.dortgen(p[3], p[0], q[0], q[3], renk, true);
    return this;
  }

  // Bir dörtgen yüzeyin (bl, br, tr, tl) iç bölgesine normali boyunca `pay` dışarıda düzlem koy
  panel(bl, br, tr, tl, u0, u1, v0, v1, pay, renk, ciftYon = false) {
    const ux = br[0] - bl[0], uy = br[1] - bl[1], uz = br[2] - bl[2];
    const vx = tl[0] - bl[0], vy = tl[1] - bl[1], vz = tl[2] - bl[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const L = Math.hypot(nx, ny, nz) || 1;
    nx = (nx / L) * pay; ny = (ny / L) * pay; nz = (nz / L) * pay;
    const pt = (u, v) => [
      bl[0] + (br[0] - bl[0]) * u + (tl[0] - bl[0] + (tr[0] - tl[0] - (br[0] - bl[0])) * u) * v + nx,
      bl[1] + (br[1] - bl[1]) * u + (tl[1] - bl[1] + (tr[1] - tl[1] - (br[1] - bl[1])) * u) * v + ny,
      bl[2] + (br[2] - bl[2]) * u + (tl[2] - bl[2] + (tr[2] - tl[2] - (br[2] - bl[2])) * u) * v + nz,
    ];
    return this.dortgen(pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1), renk, ciftYon);
  }

  geometri(renkli = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    if (renkli) g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.computeBoundingSphere();
    return g;
  }
}

// Yan profil (z, y) → X ekseninde uzatılmış bevel'lı gövde geometrisi
function profilGeo(noktalar, genislik, bevel = 0.04, seg = 2) {
  const s = new THREE.Shape();
  noktalar.forEach(([z, y], i) => (i === 0 ? s.moveTo(z, y) : s.lineTo(z, y)));
  s.closePath();
  const depth = Math.max(0.02, genislik - 2 * bevel);
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: bevel > 0 ? seg : 0,
    curveSegments: 2,
  });
  g.translate(0, 0, -depth * 0.5);
  g.rotateY(-Math.PI / 2); // x2d → +Z (ön), y2d → +Y, depth → X
  g.computeVertexNormals();
  return g;
}

// Çamurluk kemeri yayı (arkadan öne: z küçüğünden büyüğüne)
function kemerNoktalari(zc, yc, r, yAlt, adim = 8) {
  const a0 = Math.asin(Math.max(-0.95, Math.min(0.95, (yAlt - yc) / r)));
  const pts = [];
  for (let i = 0; i <= adim; i++) {
    const a = Math.PI - a0 - ((Math.PI - 2 * a0) * i) / adim;
    pts.push([zc + r * Math.cos(a), yc + r * Math.sin(a)]);
  }
  return pts;
}

// Kurgusal "04 ..." Ağrı plakası (tarayıcıda önbellekli CanvasTexture, Node'da düz açık renk)
function plakaMalzemesi(metin) {
  const temiz = String(metin || '04 AGR 04').toUpperCase().trim().slice(0, 12) || '04 AGR 04';
  if (typeof document === 'undefined') {
    const m = new THREE.MeshBasicMaterial({ color: '#f0eee6' });
    m.userData.outlineParameters = { visible: false };
    return m;
  }
  let tex = PLAKA_ONBELLEK.get(temiz);
  if (!tex) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#f5f4ee'; x.fillRect(0, 0, 256, 64);
    x.fillStyle = '#1b479e'; x.fillRect(0, 0, 32, 64);
    x.fillStyle = '#ffffff'; x.font = '700 17px system-ui, Arial, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('TR', 16, 44);
    x.strokeStyle = '#181818'; x.lineWidth = 4; x.strokeRect(2, 2, 252, 60);
    x.fillStyle = '#141414'; x.font = '700 33px system-ui, Arial, sans-serif';
    x.fillText(temiz, 144, 34);
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    PLAKA_ONBELLEK.set(temiz, tex);
  }
  const m = new THREE.MeshBasicMaterial({ map: tex });
  m.userData.outlineParameters = { visible: false };
  return m;
}

// Ön ve arka plakayı tek geometride birleştir (1 çizim)
function plakaMeshKur(yerler, metin) {
  const P = [], N = [], U = [];
  for (const { x = 0, y, z, w = 0.50, h = 0.11, arka = false } of yerler) {
    const hw = w * 0.5, hh = h * 0.5;
    if (!arka) {
      // +Z yönüne bakan ön plaka (dış normal +Z, soldan sağa doğru okunur)
      const a = [x - hw, y - hh, z], b = [x + hw, y - hh, z], c = [x + hw, y + hh, z], d = [x - hw, y + hh, z];
      P.push(...a, ...b, ...c, ...a, ...c, ...d);
      for (let i = 0; i < 6; i++) N.push(0, 0, 1);
      U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    } else {
      // -Z yönüne bakan arka plaka (dış normal -Z, arkadan bakınca soldan sağa doğru okunur)
      const a = [x + hw, y - hh, z], b = [x - hw, y - hh, z], c = [x - hw, y + hh, z], d = [x + hw, y + hh, z];
      P.push(...a, ...b, ...c, ...a, ...c, ...d);
      for (let i = 0; i < 6; i++) N.push(0, 0, -1);
      U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, plakaMalzemesi(metin));
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

// Tekerlek geometrisi (eksen X, merkez (0,0,0), jant dışı `sol ? +X : -X` yönünde; pozitif rotation.x hep ileri döner)
function tekerGeometrisiEkle(ag, {
  cx = 0, r = 0.34, en = 0.22, jantR = r * 0.60, kol = 5,
  disli = false, traktor = false, sol = true, mobil = false,
  lastikRenk = '#1d1e20', disRenk = '#252629', jantRenk = '#bfc3c8', gobekRenk = '#3b3e44',
}) {
  const seg = mobil ? (traktor ? 14 : 12) : (traktor ? 20 : 16);
  const sgn = sol ? 1 : -1;
  const hw = en * 0.5;
  const lugH = traktor ? r * 0.072 : disli ? r * 0.028 : 0;
  const rKarkas = r - lugH * 0.85;

  // Yuvarlatılmış lastik profili (LatheGeometry → rotateZ(PI/2); diş uçları tam y = 0'a oturur)
  const prof = [
    new THREE.Vector2(jantR * 0.96, -hw * 0.88),
    new THREE.Vector2(rKarkas * 0.86, -hw * 1.02),
    new THREE.Vector2(rKarkas * 0.96, -hw * 0.92),
    new THREE.Vector2(rKarkas, -hw * 0.72),
    new THREE.Vector2(rKarkas, hw * 0.72),
    new THREE.Vector2(rKarkas * 0.96, hw * 0.92),
    new THREE.Vector2(rKarkas * 0.86, hw * 1.02),
    new THREE.Vector2(jantR * 0.96, hw * 0.88),
  ];
  const lastikG = new THREE.LatheGeometry(prof, seg).rotateZ(Math.PI / 2);
  lastikG.translate(cx, 0, 0);
  ag.ekle(lastikG, lastikRenk);

  // Diş blokları (traktör V-çavuş dişleri veya kamyonet/minibüs dişleri)
  if (traktor || disli) {
    const N = traktor ? (mobil ? 12 : 16) : (mobil ? 10 : 14);
    const lugW = en * (traktor ? 0.44 : 0.38);
    const lugD = (Math.PI * 2 * rKarkas / N) * (traktor ? 0.32 : 0.42);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2;
      for (const side of [-1, 1]) {
        const a = a0 + (side > 0 ? Math.PI / N : 0);
        const rr = rKarkas + lugH * 0.35;
        p.set(cx + side * en * 0.22, Math.cos(a) * rr, Math.sin(a) * rr);
        e.set(a, traktor ? side * 0.42 : side * 0.2, 0, 'XYZ');
        q.setFromEuler(e);
        m.compose(p, q, sc);
        ag.ekle(new THREE.BoxGeometry(lugW, lugH, lugD), disRenk, m);
      }
    }
  }

  // Jant iç koyu çanağı + dış metal jant halkası (halka içi boş ki kollar net görünsün!) + göbek + kollar
  const jantDisk = new THREE.CylinderGeometry(jantR * 0.96, jantR * 0.96, en * 0.74, Math.min(seg, 14)).rotateZ(Math.PI / 2);
  jantDisk.translate(cx, 0, 0);
  ag.ekle(jantDisk, gobekRenk);

  // Dış metal jant çemberi (TorusGeometry: ortası boş, kolların önünü kapatmaz!)
  const rimTorus = new THREE.TorusGeometry(jantR * 0.93, jantR * 0.11, 6, Math.min(seg, 16)).rotateY(Math.PI / 2);
  rimTorus.translate(cx + sgn * hw * 0.80, 0, 0);
  ag.ekle(rimTorus, jantRenk);

  const gobek = new THREE.CylinderGeometry(jantR * 0.28, jantR * 0.30, en * 0.24, 8).rotateZ(Math.PI / 2);
  gobek.translate(cx + sgn * hw * 0.76, 0, 0);
  ag.ekle(gobek, jantRenk);

  const kapak = new THREE.CylinderGeometry(jantR * 0.14, jantR * 0.14, en * 0.28, 8).rotateZ(Math.PI / 2);
  kapak.translate(cx + sgn * hw * 0.78, 0, 0);
  ag.ekle(kapak, gobekRenk);

  const kolSay = Math.max(4, kol);
  const kolBoy = jantR * 0.74;
  const kolKalin = jantR * (traktor ? 0.25 : 0.17);
  const m2 = new THREE.Matrix4(), q2 = new THREE.Quaternion(), e2 = new THREE.Euler(), p2 = new THREE.Vector3(), sc2 = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < kolSay; i++) {
    const a = (i / kolSay) * Math.PI * 2;
    p2.set(cx + sgn * hw * 0.81, Math.cos(a) * jantR * 0.48, Math.sin(a) * jantR * 0.48);
    e2.set(a, 0, 0);
    q2.setFromEuler(e2);
    m2.compose(p2, q2, sc2);
    ag.ekle(new THREE.BoxGeometry(en * 0.10, kolBoy, kolKalin), jantRenk, m2);
  }
}

// 3 çizimlik tekerlek takımı kur: sol ön (mil + mesh), sağ ön (mil + mesh), arka aks (iki arka teker tek mesh!)
function tekerTakimiKur(grup, korunan, {
  izOn, zOn, rOn, enOn,
  izArka = izOn, zArka, rArka = rOn, enArka = enOn,
  jantROn = rOn * 0.60, jantRArka = rArka * 0.60,
  kolOn = 5, kolArka = kolOn,
  disli = false, traktor = false, mobil = false,
  jantRenk = '#bfc3c8', aksCubugu = false, malzemeFn = null,
}) {
  const tekerM = malzemeFn
    ? malzemeFn('araba', { vertexColors: true, roughness: 0.78, metalness: 0.12 })
    : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.12 });

  const tekerler = [];
  const onlar = [];

  for (const sol of [true, false]) {
    const mil = new THREE.Group();
    mil.position.set(sol ? izOn : -izOn, rOn, zOn);
    grup.add(mil);

    const ag = new Ag();
    tekerGeometrisiEkle(ag, { cx: 0, r: rOn, en: enOn, jantR: jantROn, kol: kolOn, disli, traktor: false, sol, mobil, jantRenk });
    const mesh = new THREE.Mesh(ag.geometri(true), tekerM);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.yaricap = rOn;
    mil.add(mesh);

    onlar.push(mil);
    tekerler.push(mesh);
  }

  // Arka dingil: iki arka teker tek Mesh'te (+ isteğe bağlı dingil mili), tam (0, rArka, zArka) merkezli
  const arkaAg = new Ag();
  tekerGeometrisiEkle(arkaAg, { cx: izArka, r: rArka, en: enArka, jantR: jantRArka, kol: kolArka, disli, traktor, sol: true, mobil, jantRenk });
  tekerGeometrisiEkle(arkaAg, { cx: -izArka, r: rArka, en: enArka, jantR: jantRArka, kol: kolArka, disli, traktor, sol: false, mobil, jantRenk });
  if (aksCubugu) {
    const milG = new THREE.CylinderGeometry(0.055, 0.055, izArka * 2 - enArka * 0.5, 8).rotateZ(Math.PI / 2);
    arkaAg.ekle(milG, '#242629');
  }
  const arkaMesh = new THREE.Mesh(arkaAg.geometri(true), tekerM);
  arkaMesh.position.set(0, rArka, zArka);
  arkaMesh.castShadow = true;
  arkaMesh.receiveShadow = true;
  arkaMesh.userData.yaricap = rArka;
  grup.add(arkaMesh);
  korunan.add(arkaMesh);
  tekerler.push(arkaMesh);

  return { tekerler, onlar, tekerM };
}

// Ortak kabin içi elemanları (koltuk, torpido, direksiyon)
function icKabinEkle(ayr, { zTorp, yTaban, yTorp, en = 1.4, zOnKoltuk, zArkaKoltuk = null, direksiyonX = 0.36 }) {
  const IC = '#2a2d33', KOLTUK = '#3d434f', KOLTUK2 = '#4a5160', DIR = '#18191c';
  // Zemin ve torpido
  ayr.kutu(-en * 0.5, en * 0.5, yTaban, yTaban + 0.05, (zArkaKoltuk ?? zOnKoltuk) - 0.35, zTorp + 0.12, '#222428');
  ayr.kutu(-en * 0.48, en * 0.48, yTorp - 0.18, yTorp, zTorp - 0.22, zTorp + 0.10, IC);
  // Direksiyon simidi + kolon
  ayr.boru([direksiyonX, yTorp - 0.10, zTorp - 0.06], [direksiyonX, yTorp + 0.04, zTorp - 0.28], 0.025, DIR, 6);
  const simit = new THREE.TorusGeometry(0.16, 0.022, 6, 14);
  simit.rotateX(-0.35);
  simit.translate(direksiyonX, yTorp + 0.05, zTorp - 0.30);
  ayr.ekle(simit, DIR);
  // Ön iki koltuk
  for (const s of [1, -1]) {
    const cx = s * Math.min(0.36, en * 0.27);
    ayr.kutu(cx - 0.20, cx + 0.20, yTaban + 0.05, yTaban + 0.22, zOnKoltuk - 0.20, zOnKoltuk + 0.20, KOLTUK);
    ayr.kutu(cx - 0.19, cx + 0.19, yTaban + 0.20, yTaban + 0.68, zOnKoltuk - 0.26, zOnKoltuk - 0.16, KOLTUK2);
    ayr.kutu(cx - 0.10, cx + 0.10, yTaban + 0.70, yTaban + 0.84, zOnKoltuk - 0.25, zOnKoltuk - 0.18, KOLTUK);
  }
  // Arka koltuk sırası (varsa)
  if (zArkaKoltuk !== null) {
    ayr.kutu(-en * 0.44, en * 0.44, yTaban + 0.06, yTaban + 0.24, zArkaKoltuk - 0.22, zArkaKoltuk + 0.20, KOLTUK);
    ayr.kutu(-en * 0.44, en * 0.44, yTaban + 0.22, yTaban + 0.66, zArkaKoltuk - 0.28, zArkaKoltuk - 0.18, KOLTUK2);
  }
}

// Ortak malzeme seti ve sonlandırıcı (birlestirStatik + eskitme)
function aracTabaniKur(turBilgi, sec, { kir = 0.26, camSaydam = 0.46, ayriLamba = true } = {}) {
  const { renk = turBilgi.varsayilanRenk, plaka = turBilgi.varsayilanPlaka, malzeme: ozelM = null } = sec ?? {};
  const grup = new THREE.Group();
  grup.rotation.order = 'YXZ';
  grup.name = turBilgi.tur;

  const std = (oz) => (ozelM ? ozelM('araba', oz) : new THREE.MeshStandardMaterial(oz));
  const govdeM = std({ color: renk, roughness: 0.36, metalness: 0.22 });
  eskit(govdeM, { kir });

  const ayrintiM = std({ vertexColors: true, roughness: 0.66, metalness: 0.14 });
  eskit(ayrintiM, { kir: kir * 0.75 });

  const camM = new THREE.MeshStandardMaterial({
    color: '#1b2b36',
    roughness: 0.08,
    metalness: 0.32,
    transparent: true,
    opacity: camSaydam,
    side: THREE.DoubleSide,
  });

  const lambaM = ayriLamba ? new THREE.MeshBasicMaterial({ vertexColors: true }) : null;
  if (lambaM) lambaM.userData.outlineParameters = { visible: false };
  camM.userData.outlineParameters = { visible: false };

  return { grup, govdeM, ayrintiM, camM, lambaM, renk, plaka, ozelM };
}

function aracBitir({ grup, govdeM, ayrintiM, camM, lambaM, plakaMesh, tekerler, onlar, korunan, turBilgi, ek = {} }) {
  birlestirStatik(grup, korunan);
  return {
    grup,
    tekerler,
    onlar,
    surusAyar: { ...turBilgi.surusAyar },
    renkAyarla(css) {
      if (css) govdeM.color.set(css);
    },
    plakaAyarla(yazi) {
      const temiz = String(yazi ?? turBilgi.varsayilanPlaka).toUpperCase().trim().slice(0, 12) || turBilgi.varsayilanPlaka;
      if (plakaMesh) plakaMesh.material = plakaMalzemesi(temiz);
    },
    farlar(gece) {
      if (lambaM) lambaM.color.setScalar(gece ? 1.3 : 1.0);
    },
    ...ek,
  };
}

// =====================================================================
// 1. ESKİ TİP SEDAN (3 kutulu klasik Doğubayazıt sokak arabası)
// =====================================================================
function sedanKur(turBilgi, sec = {}, taksi = false) {
  const mobil = !!sec.mobil;
  const { grup, govdeM, ayrintiM, camM, lambaM, plaka, ozelM } = aracTabaniKur(turBilgi, sec, {
    kir: taksi ? 0.20 : 0.24,
    camSaydam: 0.44,
    ayriLamba: true,
  });
  const korunan = new Set();

  // Alt gövde yan profili (z = -2.10..+2.10, çamurluk oyuklu)
  const profil = [
    [-2.06, 0.34], [-1.72, 0.30],
    ...kemerNoktalari(-1.28, 0.34, 0.41, 0.30, mobil ? 6 : 8),
    [0.88, 0.29],
    ...kemerNoktalari(1.30, 0.34, 0.41, 0.29, mobil ? 6 : 8),
    [1.72, 0.30], [2.06, 0.35], [2.09, 0.56], [2.02, 0.78],
    [0.95, 0.87], [-1.52, 0.88], [-2.04, 0.85], [-2.08, 0.56],
  ];
  const altM = new THREE.Mesh(profilGeo(profil, 1.66, 0.04, mobil ? 1 : 2), govdeM);
  altM.castShadow = true; altM.receiveShadow = true;
  grup.add(altM);

  // İçeri daralan tavan + A/B/C dikmeleri (gerçekçi cam açıklıklı kabin)
  const gov = new Ag();
  const cam = new Ag();
  const ayr = new Ag();
  const lam = new Ag();

  const x0 = 0.79, x1 = 0.63, y0 = 0.86, y1 = 1.43;
  const zF0 = 0.94, zF1 = 0.36, zR0 = -1.48, zR1 = -0.84;
  // Tavan sacı
  const FL1 = [x1, y1, zF1], FR1 = [-x1, y1, zF1], RL1 = [x1, y1, zR1], RR1 = [-x1, y1, zR1];
  const FL0 = [x0, y0, zF0], FR0 = [-x0, y0, zF0], RL0 = [x0, y0, zR0], RR0 = [-x0, y0, zR0];
  gov.dortgen(FR1, FL1, RL1, RR1, '#ffffff');
  gov.kutu(-x1, x1, y1 - 0.045, y1, zR1, zF1, '#ffffff');
  // A, B, C dikmeleri (gövde rengi)
  for (const s of [1, -1]) {
    gov.dikme([s * (x0 - 0.04), y0, zF0 - 0.04], [s * (x1 - 0.03), y1 - 0.02, zF1 - 0.03], 0.075, 0.08, '#ffffff'); // A
    gov.dikme([s * (x0 - 0.04), y0, -0.18], [s * (x1 - 0.03), y1 - 0.02, -0.18], 0.075, 0.09, '#ffffff');          // B
    gov.dikme([s * (x0 - 0.04), y0, zR0 + 0.08], [s * (x1 - 0.03), y1 - 0.02, zR1 + 0.06], 0.085, 0.20, '#ffffff'); // C
    // Üst yan tavan kirişi
    gov.dikme([s * (x1 - 0.02), y1 - 0.03, zF1], [s * (x1 - 0.02), y1 - 0.03, zR1], 0.06, 0.06, '#ffffff');
  }

  // Ön, arka ve yan cam panelleri (saydam; iç mekan görünür!)
  cam.panel(FR0, FL0, FL1, FR1, 0.06, 0.94, 0.06, 0.94, 0.008, '#1e303c', true); // ön cam
  cam.panel(RL0, RR0, RR1, RL1, 0.08, 0.92, 0.08, 0.92, 0.008, '#1b2b36', true); // arka cam
  for (const [bl, br, tr, tl] of [[FL0, RL0, RL1, FL1], [RR0, FR0, FR1, RR1]]) {
    cam.panel(bl, br, tr, tl, 0.08, 0.90, 0.06, 0.92, 0.006, '#1c2d38', true);
  }

  // İç kabin (koltuklar, torpido, direksiyon)
  icKabinEkle(ayr, { zTorp: 0.78, yTaban: 0.42, yTorp: 0.88, en: 1.38, zOnKoltuk: 0.12, zArkaKoltuk: -0.78, direksiyonX: 0.36 });

  const KOYU = '#202328', TAMPON = '#272a2f', KROM = '#d8d5cc';
  // Ön ve arka tampon + krom çıtalar + egzoz
  ayr.kutu(-0.87, 0.87, 0.38, 0.55, 2.06, 2.22, TAMPON);
  ayr.kutu(-0.84, 0.84, 0.46, 0.49, 2.21, 2.24, KROM);
  ayr.kutu(-0.87, 0.87, 0.38, 0.55, -2.22, -2.06, TAMPON);
  ayr.kutu(-0.84, 0.84, 0.46, 0.49, -2.24, -2.21, KROM);
  for (const s of [-1, 1]) {
    ayr.kutu(s * 0.82, s * 0.89, 0.39, 0.54, 1.82, 2.15, TAMPON);
    ayr.kutu(s * 0.82, s * 0.89, 0.39, 0.54, -2.15, -1.82, TAMPON);
  }
  ayr.boru([0.48, 0.34, -2.00], [0.48, 0.34, -2.24], 0.036, KROM, 8);

  // Ön panjur + krom ızgara çıtaları + farlar + sinyaller
  ayr.kutu(-0.44, 0.44, 0.59, 0.77, 2.07, 2.12, KOYU);
  for (const dy of [-0.045, 0, 0.045]) ayr.kutu(-0.41, 0.41, 0.675 + dy, 0.692 + dy, 2.11, 2.135, KROM);
  for (const s of [-1, 1]) {
    lam.kutu(s > 0 ? 0.45 : -0.74, s > 0 ? 0.74 : -0.45, 0.61, 0.76, 2.08, 2.13, '#fff4cb');
    lam.kutu(s > 0 ? 0.74 : -0.84, s > 0 ? 0.84 : -0.74, 0.61, 0.76, 2.06, 2.12, '#ee9620');
    if (taksi) lam.kutu(s > 0 ? 0.48 : -0.68, s > 0 ? 0.68 : -0.48, 0.41, 0.48, 2.21, 2.24, '#ffe89c'); // sis farı
  }

  // Arka stop kümesi + bagaj çıtası + plaka yuvası
  for (const s of [-1, 1]) {
    ayr.kutu(s > 0 ? 0.32 : -0.82, s > 0 ? 0.82 : -0.32, 0.64, 0.82, -2.12, -2.07, KOYU);
    lam.kutu(s > 0 ? 0.50 : -0.74, s > 0 ? 0.74 : -0.50, 0.66, 0.80, -2.135, -2.10, '#d92218');
    lam.kutu(s > 0 ? 0.74 : -0.82, s > 0 ? 0.82 : -0.74, 0.66, 0.80, -2.135, -2.10, '#ee9620');
    lam.kutu(s > 0 ? 0.34 : -0.48, s > 0 ? 0.48 : -0.34, 0.66, 0.76, -2.135, -2.10, '#f2f0e8');
  }
  ayr.kutu(-0.30, 0.30, 0.65, 0.81, -2.115, -2.07, KOYU);
  ayr.kutu(-0.32, 0.32, 0.81, 0.84, -2.125, -2.09, KROM);

  // Yan çıta, kapı çizgileri, kollar, aynalar (+ taksi damalı bant ve ışıklı tepe lambası)
  for (const s of [-1, 1]) {
    const xY = s * 0.838;
    ayr.kutu(xY - 0.015, xY + 0.015, 0.54, 0.60, -0.86, 0.84, TAMPON);
    ayr.kutu(xY - 0.018, xY + 0.018, 0.77, 0.81, -0.14, 0.02, KOYU);
    ayr.kutu(xY - 0.018, xY + 0.018, 0.77, 0.81, -0.78, -0.62, KOYU);
    // Kapı olukları
    for (const zc of [0.56, -0.18, -0.84]) ayr.kutu(xY - 0.008, xY + 0.008, 0.34, 0.85, zc - 0.01, zc + 0.01, KOYU);
    // Yan ayna
    ayr.kutu(s > 0 ? 0.79 : -0.96, s > 0 ? 0.96 : -0.79, 0.91, 0.95, 0.52, 0.57, KOYU);
    ayr.kutu(s > 0 ? 0.90 : -1.03, s > 0 ? 1.03 : -0.90, 0.90, 1.01, 0.49, 0.58, TAMPON);
    // Taksi damalı şerit (kapılar boyunca siyah-sarı kareler)
    if (taksi) {
      for (let i = 0; i < 12; i++) {
        const z0 = -0.82 + i * 0.135;
        const c1 = (i & 1) ? '#171717' : '#f4c824';
        const c2 = (i & 1) ? '#f4c824' : '#171717';
        ayr.kutu(xY - 0.014, xY + 0.014, 0.62, 0.675, z0, z0 + 0.135, c1);
        ayr.kutu(xY - 0.014, xY + 0.014, 0.675, 0.73, z0, z0 + 0.135, c2);
      }
    }
  }

  // Taksi ışıklı tepe tabelası (marka/logo yok, klasik sarı-siyah taksi tepe ışığı)
  if (taksi) {
    ayr.kutu(-0.29, 0.29, y1, y1 + 0.045, -0.26, 0.02, '#1d1f23');
    lam.kutu(-0.26, 0.26, y1 + 0.045, y1 + 0.20, -0.24, 0.00, '#fff29c');
    ayr.kutu(-0.27, -0.23, y1 + 0.045, y1 + 0.205, -0.245, 0.005, '#1d1f23');
    ayr.kutu(0.23, 0.27, y1 + 0.045, y1 + 0.205, -0.245, 0.005, '#1d1f23');
    ayr.kutu(-0.27, 0.27, y1 + 0.185, y1 + 0.215, -0.245, 0.005, '#1d1f23');
  }

  const gMesh = new THREE.Mesh(gov.geometri(false), govdeM);
  gMesh.castShadow = true; gMesh.receiveShadow = true;
  const aMesh = new THREE.Mesh(ayr.geometri(true), ayrintiM);
  aMesh.castShadow = true; aMesh.receiveShadow = true;
  const cMesh = new THREE.Mesh(cam.geometri(false), camM);
  const lMesh = new THREE.Mesh(lam.geometri(true), lambaM);
  grup.add(gMesh, aMesh, cMesh, lMesh);

  const plakaMesh = plakaMeshKur([
    { x: 0, y: 0.46, z: 2.248, w: 0.48, h: 0.105, arka: false },
    { x: 0, y: 0.73, z: -2.132, w: 0.50, h: 0.11, arka: true },
  ], plaka);
  grup.add(plakaMesh);

  const { tekerler, onlar } = tekerTakimiKur(grup, korunan, {
    izOn: 0.79, zOn: 1.30, rOn: 0.34, enOn: 0.22,
    izArka: 0.79, zArka: -1.28, rArka: 0.34, enArka: 0.22,
    kolOn: 5, mobil, jantRenk: taksi ? '#d2d5da' : '#c0c4ca', malzemeFn: ozelM,
  });

  return aracBitir({ grup, govdeM, ayrintiM, camM, lambaM, plakaMesh, tekerler, onlar, korunan, turBilgi });
}

// =====================================================================
// 2. HATCHBACK (kompakt 5 kapılı, eğimli arka kapak + tavan spoyleri)
// =====================================================================
function hatchbackKur(turBilgi, sec = {}) {
  const mobil = !!sec.mobil;
  const { grup, govdeM, ayrintiM, camM, lambaM, plaka, ozelM } = aracTabaniKur(turBilgi, sec, {
    kir: 0.18,
    camSaydam: 0.44,
    ayriLamba: true,
  });
  const korunan = new Set();

  // Alt gövde yan profili (daha kısa ve küt arka: z = -1.86..+1.90)
  const profil = [
    [-1.82, 0.34], [-1.58, 0.29],
    ...kemerNoktalari(-1.20, 0.32, 0.39, 0.29, mobil ? 6 : 8),
    [0.82, 0.28],
    ...kemerNoktalari(1.22, 0.32, 0.39, 0.28, mobil ? 6 : 8),
    [1.62, 0.30], [1.88, 0.36], [1.91, 0.58], [1.80, 0.80],
    [0.92, 0.90], [-1.76, 0.92], [-1.85, 0.78], [-1.86, 0.50],
  ];
  const altM = new THREE.Mesh(profilGeo(profil, 1.68, 0.045, mobil ? 1 : 2), govdeM);
  altM.castShadow = true; altM.receiveShadow = true;
  grup.add(altM);

  const gov = new Ag(), cam = new Ag(), ayr = new Ag(), lam = new Ag();

  const x0 = 0.80, x1 = 0.65, y0 = 0.90, y1 = 1.47;
  const zF0 = 0.92, zF1 = 0.32, zR0 = -1.78, zR1 = -1.34;
  const FL0 = [x0, y0, zF0], FR0 = [-x0, y0, zF0], RL0 = [x0, y0, zR0], RR0 = [-x0, y0, zR0];
  const FL1 = [x1, y1, zF1], FR1 = [-x1, y1, zF1], RL1 = [x1, y1, zR1], RR1 = [-x1, y1, zR1];

  // Tavan + arka spoyler dudağı + A/B/C dikmeleri
  gov.dortgen(FR1, FL1, RL1, RR1, '#ffffff');
  gov.kutu(-x1, x1, y1 - 0.05, y1, zR1, zF1, '#ffffff');
  gov.kutu(-x1 + 0.02, x1 - 0.02, y1 - 0.04, y1 + 0.03, zR1 - 0.16, zR1 + 0.02, '#ffffff'); // tavan spoyleri
  for (const s of [1, -1]) {
    gov.dikme([s * (x0 - 0.04), y0, zF0 - 0.04], [s * (x1 - 0.03), y1 - 0.02, zF1 - 0.03], 0.075, 0.08, '#ffffff');
    gov.dikme([s * (x0 - 0.04), y0, -0.26], [s * (x1 - 0.03), y1 - 0.02, -0.28], 0.065, 0.09, '#ffffff');
    gov.dikme([s * (x0 - 0.05), y0, zR0 + 0.08], [s * (x1 - 0.04), y1 - 0.02, zR1 + 0.05], 0.09, 0.22, '#ffffff');
    gov.dikme([s * (x1 - 0.02), y1 - 0.03, zF1], [s * (x1 - 0.02), y1 - 0.03, zR1], 0.06, 0.06, '#ffffff');
  }

  // Camlar (ön, dik arka bagaj camı ve uzun yan camlar)
  cam.panel(FR0, FL0, FL1, FR1, 0.06, 0.94, 0.06, 0.94, 0.008, '#1e303c', true);
  cam.panel(RL0, RR0, RR1, RL1, 0.10, 0.90, 0.08, 0.90, 0.008, '#1b2b36', true);
  for (const [bl, br, tr, tl] of [[FL0, RL0, RL1, FL1], [RR0, FR0, FR1, RR1]]) {
    cam.panel(bl, br, tr, tl, 0.07, 0.90, 0.06, 0.92, 0.006, '#1c2d38', true);
  }

  icKabinEkle(ayr, { zTorp: 0.72, yTaban: 0.42, yTorp: 0.90, en: 1.40, zOnKoltuk: 0.04, zArkaKoltuk: -0.92, direksiyonX: 0.36 });

  const KOYU = '#1e2126', TAMPON = '#26292e', KROM = '#d4d6dc';
  // Alt ön/arka spor tampon etekleri + hava ızgarası + arka silecek + tavan anteni
  ayr.kutu(-0.84, 0.84, 0.31, 0.46, 1.84, 1.98, TAMPON);
  ayr.kutu(-0.56, 0.56, 0.34, 0.44, 1.96, 1.99, KOYU);
  ayr.kutu(-0.84, 0.84, 0.32, 0.48, -1.96, -1.82, TAMPON);
  ayr.boru([0.44, 0.32, -1.78], [0.44, 0.32, -1.99], 0.034, KROM, 8);
  ayr.boru([0, y1, zR1 + 0.14], [0, y1 + 0.22, zR1 + 0.02], 0.012, KOYU, 5); // tavan anteni
  // Arka cam sileceği
  ayr.kutu(-0.02, 0.26, 0.96, 0.99, -1.79, -1.75, KOYU);

  // Ön panjur + çekik modern farlar
  ayr.kutu(-0.42, 0.42, 0.62, 0.76, 1.88, 1.93, KOYU);
  ayr.kutu(-0.38, 0.38, 0.68, 0.71, 1.92, 1.94, KROM);
  for (const s of [-1, 1]) {
    lam.kutu(s > 0 ? 0.44 : -0.78, s > 0 ? 0.78 : -0.44, 0.63, 0.78, 1.86, 1.93, '#fff4cf');
    lam.kutu(s > 0 ? 0.56 : -0.72, s > 0 ? 0.72 : -0.56, 0.40, 0.46, 1.95, 1.99, '#ffe9a8');
    // Dik hatchback stopları (C sütunu altında belirgin)
    ayr.kutu(s > 0 ? 0.62 : -0.84, s > 0 ? 0.84 : -0.62, 0.66, 1.06, -1.90, -1.83, KOYU);
    lam.kutu(s > 0 ? 0.64 : -0.82, s > 0 ? 0.82 : -0.64, 0.76, 1.04, -1.915, -1.88, '#dd2218');
    lam.kutu(s > 0 ? 0.64 : -0.82, s > 0 ? 0.82 : -0.64, 0.67, 0.76, -1.915, -1.88, '#f09620');
  }

  // Kapı çizgileri, kolları, yan etek ve aynalar
  for (const s of [-1, 1]) {
    const xY = s * 0.845;
    ayr.kutu(xY - 0.014, xY + 0.014, 0.31, 0.37, -0.82, 0.84, TAMPON);
    ayr.kutu(xY - 0.016, xY + 0.016, 0.78, 0.82, -0.22, -0.08, KOYU);
    ayr.kutu(xY - 0.016, xY + 0.016, 0.78, 0.82, -0.96, -0.82, KOYU);
    ayr.kutu(s > 0 ? 0.79 : -0.96, s > 0 ? 0.96 : -0.79, 0.94, 0.98, 0.48, 0.53, KOYU);
    ayr.kutu(s > 0 ? 0.90 : -1.03, s > 0 ? 1.03 : -0.90, 0.93, 1.03, 0.45, 0.54, TAMPON);
  }

  const gMesh = new THREE.Mesh(gov.geometri(false), govdeM);
  gMesh.castShadow = true; gMesh.receiveShadow = true;
  const aMesh = new THREE.Mesh(ayr.geometri(true), ayrintiM);
  aMesh.castShadow = true; aMesh.receiveShadow = true;
  const cMesh = new THREE.Mesh(cam.geometri(false), camM);
  const lMesh = new THREE.Mesh(lam.geometri(true), lambaM);
  grup.add(gMesh, aMesh, cMesh, lMesh);

  const plakaMesh = plakaMeshKur([
    { x: 0, y: 0.40, z: 1.995, w: 0.46, h: 0.10, arka: false },
    { x: 0, y: 0.58, z: -1.905, w: 0.48, h: 0.105, arka: true },
  ], plaka);
  grup.add(plakaMesh);

  const { tekerler, onlar } = tekerTakimiKur(grup, korunan, {
    izOn: 0.79, zOn: 1.22, rOn: 0.32, enOn: 0.21,
    izArka: 0.79, zArka: -1.20, rArka: 0.32, enArka: 0.21,
    kolOn: 6, mobil, jantRenk: '#d0d5dd', malzemeFn: ozelM,
  });

  return aracBitir({ grup, govdeM, ayrintiM, camM, lambaM, plakaMesh, tekerler, onlar, korunan, turBilgi });
}

// =====================================================================
// 3. KAMYONET / PİKAP (tek kabin, ahşap korkuluklu açık yük kasası)
// =====================================================================
function kamyonetKur(turBilgi, sec = {}) {
  const mobil = !!sec.mobil;
  const { grup, govdeM, ayrintiM, camM, lambaM, plaka, ozelM } = aracTabaniKur(turBilgi, sec, {
    kir: 0.42,
    camSaydam: 0.42,
    ayriLamba: true,
  });
  const korunan = new Set();

  // Tek kabin ön gövde profili (z = 0.26..+2.42)
  const kabinProfil = [
    [0.26, 0.46], [1.04, 0.46],
    ...kemerNoktalari(1.54, 0.40, 0.48, 0.46, mobil ? 6 : 8),
    [2.04, 0.46], [2.40, 0.48], [2.43, 0.88], [2.32, 1.12],
    [1.46, 1.18], [0.26, 1.18],
  ];
  const altM = new THREE.Mesh(profilGeo(kabinProfil, 1.82, 0.04, mobil ? 1 : 2), govdeM);
  altM.castShadow = true; altM.receiveShadow = true;
  grup.add(altM);

  const gov = new Ag(), cam = new Ag(), ayr = new Ag(), lam = new Ag();

  // Tek kabin üst çerçeve (y = 1.16..1.84, z = 0.26..1.46)
  const x0 = 0.88, x1 = 0.78, y0 = 1.16, y1 = 1.84;
  const FL0 = [x0, y0, 1.46], FR0 = [-x0, y0, 1.46], RL0 = [x0, y0, 0.28], RR0 = [-x0, y0, 0.28];
  const FL1 = [x1, y1, 1.14], FR1 = [-x1, y1, 1.14], RL1 = [x1, y1, 0.30], RR1 = [-x1, y1, 0.30];

  gov.dortgen(FR1, FL1, RL1, RR1, '#ffffff');
  gov.kutu(-x1, x1, y1 - 0.06, y1, 0.30, 1.14, '#ffffff');
  for (const s of [1, -1]) {
    gov.dikme([s * (x0 - 0.04), y0, 1.42], [s * (x1 - 0.04), y1 - 0.02, 1.12], 0.08, 0.09, '#ffffff'); // A
    gov.dikme([s * (x0 - 0.05), y0, 0.34], [s * (x1 - 0.05), y1 - 0.02, 0.34], 0.10, 0.14, '#ffffff'); // B (kabin arkası)
    gov.dikme([s * (x1 - 0.03), y1 - 0.03, 1.14], [s * (x1 - 0.03), y1 - 0.03, 0.30], 0.07, 0.07, '#ffffff');
  }
  // Kabin arka panelinin alt yarısı (gövde rengi)
  gov.kutu(-x0 + 0.02, x0 - 0.02, y0, y0 + 0.14, 0.26, 0.36, '#ffffff');

  // Kabin camları
  cam.panel(FR0, FL0, FL1, FR1, 0.06, 0.94, 0.06, 0.94, 0.008, '#1e303c', true);
  cam.panel(RL0, RR0, RR1, RL1, 0.14, 0.86, 0.22, 0.86, 0.008, '#1b2b36', true);
  for (const [bl, br, tr, tl] of [[FL0, RL0, RL1, FL1], [RR0, FR0, FR1, RR1]]) {
    cam.panel(bl, br, tr, tl, 0.08, 0.88, 0.06, 0.92, 0.006, '#1c2d38', true);
  }

  // Açık kasa yan kapakları (gövde renginde sac kasa + nervür kaburgaları)
  const kasaZ0 = -2.42, kasaZ1 = 0.16, kasaY0 = 0.82, kasaY1 = 1.32, kasaX = 0.94;
  gov.kutu(-kasaX, -kasaX + 0.07, kasaY0, kasaY1, kasaZ0, kasaZ1, '#ffffff'); // sağ yan sac
  gov.kutu(kasaX - 0.07, kasaX, kasaY0, kasaY1, kasaZ0, kasaZ1, '#ffffff');  // sol yan sac
  gov.kutu(-kasaX, kasaX, kasaY0, kasaY1, kasaZ0, kasaZ0 + 0.07, '#ffffff'); // arka kapak
  gov.kutu(-kasaX, kasaX, kasaY0, kasaY1, kasaZ1 - 0.07, kasaZ1, '#ffffff'); // ön kasa duvarı

  // İç kabin (tek sıra koltuk + torpido + direksiyon)
  icKabinEkle(ayr, { zTorp: 1.32, yTaban: 0.62, yTorp: 1.16, en: 1.56, zOnKoltuk: 0.64, zArkaKoltuk: null, direksiyonX: 0.42 });

  const SASI = '#222428', DEMIR = '#34383e', AHSAP = '#8b633d', AHSAP2 = '#755130', CUVAL = '#cdb98c', SANDIK = '#9b7444';
  // Şasi kirişleri + yakıt tankı + arka çamurluk/tozluk
  for (const s of [-1, 1]) {
    ayr.kutu(s * 0.44 - 0.06, s * 0.44 + 0.06, 0.44, 0.62, -2.36, 2.38, SASI);
    ayr.kutu(s > 0 ? 0.56 : -0.94, s > 0 ? 0.94 : -0.56, 0.24, 0.68, -1.96, -1.92, '#18181a'); // arka paçalık
    ayr.kutu(s > 0 ? 0.56 : -0.94, s > 0 ? 0.94 : -0.56, 0.24, 0.56, 1.02, 1.06, '#18181a');   // ön paçalık
  }
  ayr.kutu(0.54, 0.84, 0.46, 0.72, -0.58, 0.06, '#363a40'); // sol yakıt tankı

  // Kasa ahşap döşeme + yan ahşap korkuluk çıtaları + kabin arkası demir koruma (headache rack)
  ayr.kutu(-kasaX + 0.04, kasaX - 0.04, kasaY0 - 0.06, kasaY0 + 0.04, kasaZ0 + 0.04, kasaZ1 - 0.04, AHSAP2);
  for (let i = -3; i <= 3; i++) {
    ayr.kutu(i * 0.24 - 0.09, i * 0.24 + 0.09, kasaY0 + 0.04, kasaY0 + 0.06, kasaZ0 + 0.08, kasaZ1 - 0.08, AHSAP);
  }
  // Ahşap üst korkuluklar + dikey kasa nervürleri
  for (const s of [-1, 1]) {
    const sx = s * (kasaX - 0.035);
    ayr.kutu(sx - 0.03, sx + 0.03, kasaY1 + 0.04, kasaY1 + 0.14, kasaZ0 + 0.02, kasaZ1 - 0.02, AHSAP);
    ayr.kutu(sx - 0.03, sx + 0.03, kasaY1 + 0.20, kasaY1 + 0.30, kasaZ0 + 0.02, kasaZ1 - 0.02, AHSAP);
    for (const zD of [-2.36, -1.52, -0.68, 0.12]) {
      ayr.kutu(sx - 0.045, sx + 0.045, kasaY0, kasaY1 + 0.32, zD - 0.03, zD + 0.03, DEMIR);
    }
  }
  // Kabin arkası koruma kafesi
  ayr.boru([-0.82, kasaY1, 0.12], [-0.82, 1.92, 0.12], 0.026, DEMIR, 6);
  ayr.boru([0.82, kasaY1, 0.12], [0.82, 1.92, 0.12], 0.026, DEMIR, 6);
  ayr.boru([-0.82, 1.92, 0.12], [0.82, 1.92, 0.12], 0.026, DEMIR, 6);
  for (const xC of [-0.42, 0, 0.42]) ayr.boru([xC, kasaY1, 0.12], [xC, 1.92, 0.12], 0.016, DEMIR, 5);

  // Kasa içi yük (2 çuval + 1 ahşap alet sandığı)
  ayr.kutu(-0.76, -0.08, kasaY0 + 0.06, kasaY0 + 0.46, -0.58, 0.02, SANDIK);
  ayr.kutu(-0.78, -0.06, kasaY0 + 0.24, kasaY0 + 0.28, -0.60, 0.04, '#5e4425');
  ayr.kutu(0.08, 0.76, kasaY0 + 0.06, kasaY0 + 0.34, -0.52, -0.02, CUVAL);
  ayr.kutu(0.12, 0.72, kasaY0 + 0.34, kasaY0 + 0.56, -0.48, -0.06, '#bfab7e');

  // Çelik ön tampon, ızgara, büyük kamyonet aynaları, arka tampon & far/stoplar
  ayr.kutu(-0.95, 0.95, 0.42, 0.64, 2.38, 2.54, SASI);
  ayr.kutu(-0.92, 0.92, 0.44, 0.58, -2.50, -2.36, SASI);
  ayr.kutu(-0.56, 0.56, 0.74, 1.02, 2.41, 2.46, '#1a1c20');
  for (let i = 0; i < 4; i++) ayr.kutu(-0.52, 0.52, 0.77 + i * 0.065, 0.795 + i * 0.065, 2.45, 2.47, '#5a5f66');
  for (const s of [-1, 1]) {
    lam.kutu(s > 0 ? 0.58 : -0.84, s > 0 ? 0.84 : -0.58, 0.78, 0.96, 2.41, 2.47, '#fff4cb');
    lam.kutu(s > 0 ? 0.84 : -0.92, s > 0 ? 0.92 : -0.84, 0.78, 0.96, 2.38, 2.45, '#f0941e');
    // Arka dik iş kamyoneti stopları
    ayr.kutu(s > 0 ? 0.64 : -0.92, s > 0 ? 0.92 : -0.64, 0.60, 0.78, -2.48, -2.40, '#1a1c20');
    lam.kutu(s > 0 ? 0.66 : -0.80, s > 0 ? 0.80 : -0.66, 0.62, 0.76, -2.495, -2.46, '#d92218');
    lam.kutu(s > 0 ? 0.80 : -0.90, s > 0 ? 0.90 : -0.80, 0.62, 0.76, -2.495, -2.46, '#f0941e');
    // Büyük kamyonet yan aynası
    ayr.boru([s * 0.87, 1.56, 1.18], [s * 1.10, 1.56, 1.24], 0.016, SASI, 5);
    ayr.boru([s * 0.87, 1.24, 1.18], [s * 1.10, 1.28, 1.24], 0.016, SASI, 5);
    ayr.kutu(s > 0 ? 1.06 : -1.16, s > 0 ? 1.16 : -1.06, 1.28, 1.58, 1.20, 1.28, SASI);
    // Basamak
    ayr.kutu(s > 0 ? 0.84 : -0.98, s > 0 ? 0.98 : -0.84, 0.42, 0.48, 0.42, 1.00, DEMIR);
  }

  const gMesh = new THREE.Mesh(gov.geometri(false), govdeM);
  gMesh.castShadow = true; gMesh.receiveShadow = true;
  const aMesh = new THREE.Mesh(ayr.geometri(true), ayrintiM);
  aMesh.castShadow = true; aMesh.receiveShadow = true;
  const cMesh = new THREE.Mesh(cam.geometri(false), camM);
  const lMesh = new THREE.Mesh(lam.geometri(true), lambaM);
  grup.add(gMesh, aMesh, cMesh, lMesh);

  const plakaMesh = plakaMeshKur([
    { x: 0, y: 0.52, z: 2.55, w: 0.50, h: 0.11, arka: false },
    { x: 0, y: 0.68, z: -2.47, w: 0.50, h: 0.11, arka: true },
  ], plaka);
  grup.add(plakaMesh);

  const { tekerler, onlar } = tekerTakimiKur(grup, korunan, {
    izOn: 0.86, zOn: 1.54, rOn: 0.39, enOn: 0.25,
    izArka: 0.86, zArka: -1.46, rArka: 0.39, enArka: 0.26,
    kolOn: 5, disli: true, mobil, jantRenk: '#aeb3ba', aksCubugu: true, malzemeFn: ozelM,
  });

  return aracBitir({ grup, govdeM, ayrintiM, camM, lambaM, plakaMesh, tekerler, onlar, korunan, turBilgi });
}

// =====================================================================
// 4. KÖY MİNİBÜSÜ (15 kişilik, sürgülü kapı, görünür koltuklar, tavan yükü)
// =====================================================================
function minibusKur(turBilgi, sec = {}) {
  const mobil = !!sec.mobil;
  // Çizim bütçesi ≤ 8: gövde (1) + ayrıntı/koltuk/lamba (1) + saydam cam (1) + hareketli sürgülü kapı (1) + plaka (1) + 3 teker = 8!
  const { grup, govdeM, ayrintiM, camM, plaka, ozelM } = aracTabaniKur(turBilgi, sec, {
    kir: 0.30,
    camSaydam: 0.34, // içerideki 15 koltuk dışarıdan net görünsün!
    ayriLamba: false,
  });
  const korunan = new Set();

  const gov = new Ag(), cam = new Ag(), ayr = new Ag();
  const X = 0.99;

  // Alt gövde kabuğu (pencere altı y = 0.44..1.34; sol duvar tam, sağ duvar sürgülü kapı boşluklu!)
  // Sol yan alt panel (x = +X, çamurluk oyuklu Extrude yerine temiz segmentler)
  const yanProfil = (zA, zB) => [
    [zA, 0.44], [zB, 0.44], [zB, 1.34], [zA, 1.34],
  ];
  const solAltProfil = [
    [-2.94, 0.44], [-1.96, 0.44],
    ...kemerNoktalari(-1.45, 0.38, 0.49, 0.44, mobil ? 6 : 8),
    [1.46, 0.44],
    ...kemerNoktalari(1.95, 0.38, 0.49, 0.44, mobil ? 6 : 8),
    [2.94, 0.44], [2.98, 0.96], [2.80, 1.20], [2.42, 1.34], [-2.94, 1.34],
  ];
  // Sol duvar kalınlığı (0.09 m) — içi BOŞ kabin ki koltuklar görünsün!
  const solDuvar = profilGeo(solAltProfil, 0.09, 0.015, 1);
  solDuvar.translate(X - 0.045, 0, 0);
  const solM = new THREE.Mesh(solDuvar, govdeM);
  solM.castShadow = true; solM.receiveShadow = true;
  grup.add(solM);

  // Sağ duvar iki parça: arka (-2.94..0.52) ve ön (1.72..2.98) — ortası GERÇEK AÇIK SÜRGÜLÜ KAPI BOŞLUĞU!
  const sagArkaProfil = [
    [-2.94, 0.44], [-1.96, 0.44],
    ...kemerNoktalari(-1.45, 0.38, 0.49, 0.44, mobil ? 6 : 8),
    [0.52, 0.44], [0.52, 1.34], [-2.94, 1.34],
  ];
  const sagArka = profilGeo(sagArkaProfil, 0.09, 0.015, 1);
  sagArka.translate(-(X - 0.045), 0, 0);
  const sagOnProfil = [
    [1.72, 0.44],
    ...kemerNoktalari(1.95, 0.38, 0.49, 0.44, mobil ? 6 : 8),
    [2.94, 0.44], [2.98, 0.96], [2.80, 1.20], [2.42, 1.34], [1.72, 1.34],
  ];
  const sagOn = profilGeo(sagOnProfil, 0.09, 0.015, 1);
  sagOn.translate(-(X - 0.045), 0, 0);
  const sm1 = new THREE.Mesh(sagArka, govdeM); sm1.castShadow = true; sm1.receiveShadow = true;
  const sm2 = new THREE.Mesh(sagOn, govdeM); sm2.castShadow = true; sm2.receiveShadow = true;
  grup.add(sm1, sm2);

  // Ön burun (motor kaputu + alın), arka alt duvar ve tavan sacı (gövde rengi)
  const burunProfil = [
    [2.42, 0.44], [2.94, 0.44], [2.98, 0.96], [2.80, 1.20], [2.42, 1.34],
  ];
  const burunM = new THREE.Mesh(profilGeo(burunProfil, X * 2 - 0.04, 0.03, 1), govdeM);
  burunM.castShadow = true; burunM.receiveShadow = true;
  grup.add(burunM);

  // Arka alt duvar + tavan kubbe kenarlı tavan bloğu + dikmeler
  gov.kutu(-X, X, 0.46, 1.34, -2.96, -2.86, '#ffffff');
  gov.kutu(-X + 0.04, X - 0.04, 2.24, 2.40, -2.92, 1.86, '#ffffff');
  gov.kutu(-X + 0.10, X - 0.10, 2.38, 2.45, -2.84, 1.78, '#ffffff');
  // Yan tavan üst kenar kirişleri + ön/arka üst alın
  gov.kutu(-X, -X + 0.09, 2.12, 2.36, -2.92, 1.88, '#ffffff');
  gov.kutu(X - 0.09, X, 2.12, 2.36, -2.92, 1.88, '#ffffff');
  gov.kutu(-X + 0.04, X - 0.04, 2.14, 2.36, -2.96, -2.86, '#ffffff');

  // Pencere dikmeleri (A eğik + yan dikmeler + arka köşeler)
  for (const s of [1, -1]) {
    gov.dikme([s * (X - 0.05), 1.32, 2.42], [s * (X - 0.08), 2.26, 1.88], 0.08, 0.09, '#ffffff'); // A
    const zs = s > 0 ? [1.68, 0.84, -0.18, -1.22, -2.26, -2.88] : [1.72, 0.52, -0.18, -1.22, -2.26, -2.88];
    for (const z of zs) {
      gov.dikme([s * (X - 0.05), 1.32, z], [s * (X - 0.05), 2.20, z], 0.08, 0.09, '#ffffff');
    }
  }

  // Saydam camlar (ön eğik, arka, sol yanlar, sağ yanlar — sürgülü kapı boşluğu hariç!)
  cam.dortgen([-0.92, 1.35, 2.42], [0.92, 1.35, 2.42], [0.89, 2.24, 1.90], [-0.89, 2.24, 1.90], '#20323e', true);
  cam.dortgen([0.86, 1.36, -2.95], [-0.86, 1.36, -2.95], [-0.86, 2.12, -2.95], [0.86, 2.12, -2.95], '#1b2b36', true);
  // Sol yan cam şeridi
  cam.dortgen([X - 0.02, 1.36, 2.32], [X - 0.02, 1.36, -2.84], [X - 0.02, 2.12, -2.84], [X - 0.02, 2.12, 1.90], '#1d2f3b', true);
  // Sağ yan camlar (ön kapı + arka yolcu bölümü; kapı açıklığı 0.52..1.72 ayrı sürgülü kapıda!)
  cam.dortgen([-(X - 0.02), 1.36, 1.76], [-(X - 0.02), 1.36, 2.32], [-(X - 0.02), 2.12, 1.90], [-(X - 0.02), 2.12, 1.76], '#1d2f3b', true);
  cam.dortgen([-(X - 0.02), 1.36, -2.84], [-(X - 0.02), 1.36, 0.48], [-(X - 0.02), 2.12, 0.48], [-(X - 0.02), 2.12, -2.84], '#1d2f3b', true);

  // İç mekan: zemin, basamak, torpido, direksiyon, sürücü + 15 yolcu koltuğu!
  const ZEMIN = '#2d3036', TORP = '#23262b', KOLTUK1 = '#384c6b', KOLTUK2 = '#4a6185', BASLIK = '#c7c1b4';
  const SERIT = '#b8322a', KOYU = '#23262b', TAMPON = '#2d3036', DEMIR = '#474b52';

  ayr.kutu(-0.92, 0.92, 0.58, 0.64, -2.86, 2.40, ZEMIN);
  ayr.kutu(-0.96, -0.58, 0.40, 0.47, 0.54, 1.70, '#3a3e44'); // biniş basamağı
  ayr.kutu(-0.90, 0.90, 1.02, 1.34, 2.18, 2.42, TORP);
  ayr.boru([0.52, 1.18, 2.22], [0.52, 1.36, 2.02], 0.028, '#16171a', 6);
  const mSimit = new THREE.TorusGeometry(0.19, 0.024, 6, 14);
  mSimit.rotateX(-0.42);
  mSimit.translate(0.52, 1.38, 2.00);
  ayr.ekle(mSimit, '#16171a');

  const koltukCiz = (x, z, c) => {
    ayr.kutu(x - 0.19, x + 0.19, 0.64, 0.96, z - 0.12, z + 0.12, '#2a2d33');        // ayak kaidesi
    ayr.kutu(x - 0.20, x + 0.20, 0.96, 1.07, z - 0.19, z + 0.22, c);                // oturak
    ayr.kutu(x - 0.20, x + 0.20, 1.06, 1.62, z - 0.25, z - 0.16, c);                // sırtlık
    ayr.kutu(x - 0.12, x + 0.12, 1.62, 1.74, z - 0.24, z - 0.17, BASLIK);           // açık renk başlık örtüsü (dışarıdan çok okunur!)
  };
  // Sürücü ve ön yardımcı koltuğu
  koltukCiz(0.52, 1.76, '#363b45');
  koltukCiz(-0.48, 1.76, '#363b45');

  // 15 yolcu koltuğu (5 sıra: 2 + 3 + 3 + 3 + 4 = 15 koltuk, koridor açık)
  const koltuklar = [];
  const siralar = [
    [1.10, [0.62, 0.18]],
    [0.30, [0.62, 0.18, -0.62]],
    [-0.50, [0.62, 0.18, -0.62]],
    [-1.30, [0.62, 0.18, -0.62]],
    [-2.12, [0.64, 0.21, -0.21, -0.64]],
  ];
  for (const [z, xs] of siralar) {
    for (const x of xs) {
      koltukCiz(x, z, (koltuklar.length & 1) ? KOLTUK2 : KOLTUK1);
      koltuklar.push({ x, y: 1.07, z });
    }
  }

  // Yan şerit, sürgülü kapı rayı, tamponlar, panjur, aynalar, lambalar, tavan bagajı + yük
  for (const s of [1, -1]) {
    const sx = s * (X + 0.008);
    if (s > 0) {
      ayr.kutu(sx - 0.006, sx + 0.006, 1.02, 1.14, -2.90, 2.55, SERIT);
      ayr.kutu(sx - 0.006, sx + 0.006, 1.18, 1.21, -2.90, 2.45, SERIT);
    } else {
      ayr.kutu(sx - 0.006, sx + 0.006, 1.02, 1.14, -2.90, 0.50, SERIT);
      ayr.kutu(sx - 0.006, sx + 0.006, 1.02, 1.14, 1.74, 2.55, SERIT);
      // Sağ sürgülü kapı kılavuz rayı
      ayr.kutu(sx - 0.016, sx + 0.004, 1.26, 1.31, -0.95, 0.54, KOYU);
    }
    // Büyük minibüs yan aynaları
    ayr.boru([s * X, 1.66, 2.28], [s * (X + 0.22), 1.66, 2.34], 0.016, KOYU, 5);
    ayr.kutu(s > 0 ? X + 0.18 : -(X + 0.28), s > 0 ? X + 0.28 : -(X + 0.18), 1.50, 1.84, 2.28, 2.38, KOYU);
  }
  // Tamponlar + ızgara + farlar + stoplar
  ayr.kutu(-1.02, 1.02, 0.36, 0.59, 2.90, 3.09, TAMPON);
  ayr.kutu(-1.02, 1.02, 0.36, 0.60, -3.06, -2.90, TAMPON);
  ayr.kutu(-0.62, 0.62, 0.66, 0.94, 2.97, 3.02, KOYU);
  for (let i = 0; i < 4; i++) ayr.kutu(-0.58, 0.58, 0.69 + i * 0.065, 0.715 + i * 0.065, 3.01, 3.03, '#686c72');
  for (const s of [-1, 1]) {
    ayr.kutu(s > 0 ? 0.58 : -0.92, s > 0 ? 0.92 : -0.58, 0.84, 1.00, 2.97, 3.03, '#fff4cf');
    ayr.kutu(s > 0 ? 0.92 : -1.00, s > 0 ? 1.00 : -0.92, 0.84, 1.00, 2.94, 3.02, '#f0961e');
    ayr.kutu(s > 0 ? 0.74 : -0.96, s > 0 ? 0.96 : -0.74, 0.74, 1.28, -3.00, -2.95, '#d6231a');
    ayr.kutu(s > 0 ? 0.74 : -0.96, s > 0 ? 0.96 : -0.74, 0.62, 0.74, -3.00, -2.95, '#f2f0e6');
  }
  // Tavan bagaj demiri + çuval + sandık + rulo kilim
  for (const s of [-1, 1]) {
    ayr.kutu(s * 0.82 - 0.025, s * 0.82 + 0.025, 2.55, 2.60, -2.55, 1.35, DEMIR);
    for (const z of [-2.45, -1.45, -0.45, 0.55, 1.30]) {
      ayr.kutu(s * 0.82 - 0.02, s * 0.82 + 0.02, 2.38, 2.56, z - 0.02, z + 0.02, DEMIR);
    }
  }
  for (const z of [-2.2, -1.2, -0.2, 0.8]) ayr.kutu(-0.82, 0.82, 2.52, 2.55, z - 0.02, z + 0.02, DEMIR);
  ayr.kutu(-0.56, 0.16, 2.56, 2.92, -0.55, 0.06, '#8b6842'); // sandık
  ayr.kutu(0.14, 0.72, 2.56, 2.82, -2.10, -1.52, '#d0be92'); // çuval 1
  ayr.kutu(-0.68, -0.06, 2.56, 2.82, -1.96, -1.36, '#c4b184'); // çuval 2
  const haliG = new THREE.CylinderGeometry(0.12, 0.12, 1.46, mobil ? 6 : 8).rotateZ(Math.PI / 2);
  haliG.translate(0, 2.68, 0.72);
  ayr.ekle(haliG, '#8e2d28'); // rulo kilim

  // Hareketli sağ sürgülü kapı (1 korunan Mesh: alt gövde + bordo şerit + kol + cam çerçeve)
  const kapiAg = new Ag();
  const kx = -(X + 0.016);
  const kapiGovdeC = C(sec.renk ?? turBilgi.varsayilanRenk);
  kapiAg.kutu(kx - 0.04, kx + 0.01, 0.46, 1.35, 0.52, 1.72, kapiGovdeC);
  kapiAg.kutu(kx - 0.045, kx - 0.036, 1.02, 1.14, 0.52, 1.72, SERIT);
  // Kapı üst cam çerçevesi (ortası cam açık, koltuklar sürgülü kapı kapalıyken de görünür!)
  kapiAg.kutu(kx - 0.04, kx + 0.01, 2.08, 2.18, 0.52, 1.72, kapiGovdeC);
  kapiAg.kutu(kx - 0.04, kx + 0.01, 1.35, 2.12, 0.52, 0.62, kapiGovdeC);
  kapiAg.kutu(kx - 0.04, kx + 0.01, 1.35, 2.12, 1.62, 1.72, kapiGovdeC);
  kapiAg.kutu(kx - 0.055, kx - 0.035, 1.20, 1.26, 1.50, 1.66, KOYU); // kapı kolu
  const kapiM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.40, metalness: 0.14 });
  eskit(kapiM, { kir: 0.28 });
  const kapiMesh = new THREE.Mesh(kapiAg.geometri(true), kapiM);
  kapiMesh.castShadow = true; kapiMesh.receiveShadow = true;
  korunan.add(kapiMesh);

  const gMesh = new THREE.Mesh(gov.geometri(false), govdeM);
  gMesh.castShadow = true; gMesh.receiveShadow = true;
  const aMesh = new THREE.Mesh(ayr.geometri(true), ayrintiM);
  aMesh.castShadow = true; aMesh.receiveShadow = true;
  const cMesh = new THREE.Mesh(cam.geometri(false), camM);
  grup.add(gMesh, aMesh, cMesh, kapiMesh);

  const plakaMesh = plakaMeshKur([
    { x: 0, y: 0.48, z: 3.095, w: 0.52, h: 0.11, arka: false },
    { x: 0, y: 0.72, z: -3.01, w: 0.52, h: 0.11, arka: true },
  ], plaka);
  grup.add(plakaMesh);

  // Opsiyonel oturan yolcular (0 yolcuda visible = false → 0 ek çizim!)
  const yAg = new Ag();
  yAg.kutu(-0.18, 0.18, 0.02, 0.54, -0.14, 0.08, '#46546a');
  yAg.ekle(new THREE.IcosahedronGeometry(0.11, 1).translate(0, 0.68, -0.02), '#c99a7a');
  const yolcuIM = new THREE.InstancedMesh(yAg.geometri(true), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }), koltuklar.length);
  const _o = new THREE.Object3D();
  koltuklar.forEach((k, i) => {
    _o.position.set(k.x, k.y, k.z);
    _o.updateMatrix();
    yolcuIM.setMatrixAt(i, _o.matrix);
  });
  yolcuIM.count = 0;
  yolcuIM.visible = false;
  yolcuIM.frustumCulled = false;
  grup.add(yolcuIM);

  const { tekerler, onlar } = tekerTakimiKur(grup, korunan, {
    izOn: 0.89, zOn: 1.95, rOn: 0.36, enOn: 0.24,
    izArka: 0.89, zArka: -1.45, rArka: 0.36, enArka: 0.25,
    kolOn: 5, disli: true, mobil, jantRenk: '#c2c5ca', malzemeFn: ozelM,
  });

  const son = aracBitir({
    grup, govdeM, ayrintiM, camM, lambaM: null, plakaMesh, tekerler, onlar, korunan, turBilgi,
    ek: {
      koltuklar,
      kapi: { x: -1.55, z: 1.12 },
      R: 0.36,
      kapiAc(t) {
        const u = Math.max(0, Math.min(1, t));
        kapiMesh.position.set(-0.08 * Math.min(1, u * 4), 0, -1.18 * u);
      },
      yolcuAyarla(n) {
        const c = Math.max(0, Math.min(koltuklar.length, Math.floor(n || 0)));
        yolcuIM.count = c;
        yolcuIM.visible = c > 0;
      },
      kabinGoz(v) {
        return v.set(0.52, 1.84, 1.66).applyMatrix4(grup.matrixWorld);
      },
    },
  });

  // Sürgülü kapının boyanan köşeleri de renkAyarla ile birlikte güncellensin
  const temelRenk = son.renkAyarla;
  const kapOnce = kapiGovdeC.clone();
  son.renkAyarla = (css) => {
    temelRenk(css);
    if (!css) return;
    const yeni = C(css);
    const colAttr = kapiMesh.geometry.attributes.color;
    const arr = colAttr.array;
    for (let i = 0; i < arr.length; i += 3) {
      if (Math.abs(arr[i] - kapOnce.r) + Math.abs(arr[i + 1] - kapOnce.g) + Math.abs(arr[i + 2] - kapOnce.b) < 0.02) {
        arr[i] = yeni.r; arr[i + 1] = yeni.g; arr[i + 2] = yeni.b;
      }
    }
    colAttr.needsUpdate = true;
    kapOnce.copy(yeni);
  };
  return son;
}

// =====================================================================
// 5. TRAKTÖR (kırmızı/mavi, iri arka tekerler, ROPS bar + opsiyonel römork)
// =====================================================================
function traktorKur(turBilgi, sec = {}) {
  const mobil = !!sec.mobil;
  const romorkBas = !!sec.romork;
  // Açık ROPS traktör (cam yok → 7 çizim; römork eklenince tam 8 çizim!)
  const { grup, govdeM, ayrintiM, lambaM, plaka, ozelM } = aracTabaniKur(turBilgi, sec, {
    kir: 0.56,
    camSaydam: 0.4,
    ayriLamba: true,
  });
  const korunan = new Set();

  const gov = new Ag(), ayr = new Ag(), lam = new Ag();

  // Boyanan kaput (dar uzun tarım traktörü kaputu) + üst tavan şapkası + geniş arka çamurluklar
  const kaputProfil = [
    [0.20, 0.96], [1.74, 0.96], [1.80, 1.08], [1.76, 1.50], [1.62, 1.58], [0.22, 1.54],
  ];
  const kaputM = new THREE.Mesh(profilGeo(kaputProfil, 0.72, 0.04, mobil ? 1 : 2), govdeM);
  kaputM.castShadow = true; kaputM.receiveShadow = true;
  grup.add(kaputM);

  // Geniş kavisli arka çamurluklar (iri 0.74 m arka tekerlerin üstünde)
  const camurlukProfil = [
    [-1.72, 1.04], [-1.52, 1.48], [-1.18, 1.66], [-0.72, 1.66], [-0.42, 1.44], [-0.30, 1.12],
    [-0.42, 1.06], [-0.52, 1.36], [-0.78, 1.55], [-1.14, 1.55], [-1.42, 1.40], [-1.58, 1.00],
  ];
  for (const s of [-1, 1]) {
    const cg = profilGeo(camurlukProfil, 0.46, 0.015, 1);
    cg.translate(s * 0.79, 0, 0);
    const cm = new THREE.Mesh(cg, govdeM);
    cm.castShadow = true; cm.receiveShadow = true;
    grup.add(cm);
  }
  // ROPS güneşlik üst şapkası (gövde rengi)
  gov.kutu(-0.62, 0.62, 2.30, 2.38, -1.44, -0.46, '#ffffff');

  // Döküm motor bloğu, şanzıman, ön aks, ağırlıklar, egzoz bacası, hava filtresi, koltuk, direksiyon, ROPS kafesi, 3 nokta askı
  const DOKUM = '#292c30', KOYU = '#1c1e22', KROM = '#c6c9ce', ROPS = '#202226';
  ayr.kutu(-0.26, 0.26, 0.56, 1.04, -1.16, 1.68, DOKUM); // ana motor & şanzıman gövdesi
  ayr.kutu(-0.42, 0.42, 0.66, 0.94, -1.24, -0.64, DOKUM); // arka diferansiyel
  ayr.kutu(-0.76, 0.76, 0.36, 0.48, 1.12, 1.28, DOKUM);   // ön dingil kirişi
  // Ön tampon ağırlık plakaları
  for (let i = -2; i <= 2; i++) {
    ayr.kutu(i * 0.11 - 0.04, i * 0.11 + 0.04, 0.56, 0.96, 1.76, 2.02, '#35383e');
  }
  // Ön radyatör ızgarası + yan havalandırma panjurları
  ayr.kutu(-0.28, 0.28, 1.02, 1.48, 1.77, 1.82, KOYU);
  for (let i = 0; i < 6; i++) ayr.kutu(-0.24, 0.24, 1.06 + i * 0.07, 1.085 + i * 0.07, 1.81, 1.835, '#595e66');
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) ayr.kutu(s * 0.355 - 0.01, s * 0.355 + 0.01, 1.08 + i * 0.075, 1.11 + i * 0.075, 0.74, 1.42, KOYU);
  }
  // Dikey egzoz borusu + susturucu + yağmur kapağı (sol taraf) ve hava ön filtresi (sağ taraf)
  ayr.boru([0.36, 1.18, 1.05], [0.46, 1.24, 1.05], 0.04, KOYU, 6);
  ayr.boru([0.46, 1.22, 1.05], [0.46, 1.76, 1.05], 0.062, '#2d2826', 8); // susturucu
  ayr.boru([0.46, 1.76, 1.05], [0.46, 2.34, 1.05], 0.036, KOYU, 8);
  ayr.boru([0.46, 2.34, 1.05], [0.51, 2.42, 1.02], 0.036, KOYU, 6);
  ayr.boru([-0.34, 1.46, 1.38], [-0.34, 1.88, 1.38], 0.032, KOYU, 6);
  ayr.ekle(new THREE.CylinderGeometry(0.085, 0.075, 0.14, 10).translate(-0.34, 1.94, 1.38), '#3b3e44');

  // Sürücü platformu: ayak basamağı, yaylı koltuk, eğik direksiyon, vites kolları, ROPS güvenlik barı
  ayr.kutu(-0.56, 0.56, 0.84, 0.90, -0.78, 0.24, DOKUM);
  ayr.kutu(-0.24, 0.24, 1.04, 1.16, -1.06, -0.64, '#1f2226'); // koltuk oturak
  ayr.kutu(-0.24, 0.24, 1.14, 1.56, -1.12, -1.02, '#1f2226'); // koltuk sırt
  ayr.boru([0, 1.28, 0.24], [0, 1.64, -0.34], 0.032, KOYU, 6); // direksiyon kolonu
  const tSimit = new THREE.TorusGeometry(0.20, 0.026, 6, 14);
  tSimit.rotateX(0.95);
  tSimit.translate(0, 1.66, -0.36);
  ayr.ekle(tSimit, '#151619');
  ayr.boru([0.16, 0.90, -0.04], [0.22, 1.32, -0.14], 0.015, KROM, 5); // vites kolu
  ayr.boru([-0.16, 0.90, -0.08], [-0.20, 1.24, -0.18], 0.015, KROM, 5); // takviye kolu

  // 2 direkli ROPS güvenlik kemeri
  for (const s of [-1, 1]) {
    ayr.boru([s * 0.54, 1.02, -1.24], [s * 0.54, 2.30, -1.24], 0.04, ROPS, 6);
    ayr.boru([s * 0.54, 2.30, -1.24], [s * 0.54, 2.30, -0.52], 0.032, ROPS, 6);
    ayr.boru([s * 0.54, 1.54, -1.24], [s * 0.54, 2.26, -0.60], 0.024, ROPS, 5);
  }
  ayr.boru([-0.54, 2.30, -1.24], [0.54, 2.30, -1.24], 0.04, ROPS, 6);

  // Arka 3 nokta hidrolik askı kolları + çeki demiri
  for (const s of [-1, 1]) {
    ayr.boru([s * 0.34, 0.64, -1.10], [s * 0.40, 0.56, -1.78], 0.032, DOKUM, 6);
    ayr.boru([s * 0.36, 0.98, -1.18], [s * 0.39, 0.58, -1.56], 0.022, KROM, 5);
  }
  ayr.kutu(-0.12, 0.12, 0.54, 0.62, -1.84, -1.16, DOKUM); // çeki oku yuvası

  // Çıkıntılı yuvarlak ön farlar + çamurluk üstü stoplar + tepe ikaz ışığı
  for (const s of [-1, 1]) {
    ayr.boru([s * 0.34, 1.22, 1.56], [s * 0.54, 1.22, 1.58], 0.02, KOYU, 5);
    ayr.ekle(new THREE.CylinderGeometry(0.095, 0.08, 0.14, 10).rotateX(Math.PI / 2).translate(s * 0.58, 1.22, 1.58), KOYU);
    lam.ekle(new THREE.CylinderGeometry(0.082, 0.082, 0.03, 10).rotateX(Math.PI / 2).translate(s * 0.58, 1.22, 1.655), '#fff4c8');
    // Arka çamurluk stopları
    ayr.kutu(s * 0.80 - 0.11, s * 0.80 + 0.11, 1.46, 1.58, -1.60, -1.52, KOYU);
    lam.kutu(s * 0.80 - 0.09, s * 0.80 + 0.02, 1.48, 1.56, -1.615, -1.58, '#dd2218');
    lam.kutu(s * 0.80 + 0.02, s * 0.80 + 0.09, 1.48, 1.56, -1.615, -1.58, '#f0941e');
  }
  // ROPS üstü sarı döner ikaz lambası
  ayr.ekle(new THREE.CylinderGeometry(0.05, 0.055, 0.06, 8).translate(0, 2.41, -1.24), KOYU);
  lam.ekle(new THREE.CylinderGeometry(0.055, 0.06, 0.11, 8).translate(0, 2.49, -1.24), '#ff9c18');

  // İsteğe bağlı çiftlik römorku (1 korunan Mesh: şasi + ahşap kasa + saman balyaları + tekerlekler; toplam çizim ≤ 8!)
  const romAg = new Ag();
  const BALYA = '#d5b254', BALYA2 = '#c4a046';
  romAg.boru([0, 0.58, -1.80], [0, 0.62, -2.50], 0.042, DOKUM, 6);
  romAg.boru([0, 0.62, -2.35], [0.68, 0.72, -2.65], 0.034, DOKUM, 5);
  romAg.boru([0, 0.62, -2.35], [-0.68, 0.72, -2.65], 0.034, DOKUM, 5);
  romAg.kutu(-0.88, 0.88, 0.70, 0.82, -4.92, -2.48, '#383c42');
  romAg.kutu(-0.92, -0.85, 0.82, 1.46, -4.94, -2.46, '#7a5a38');
  romAg.kutu(0.85, 0.92, 0.82, 1.46, -4.94, -2.46, '#7a5a38');
  romAg.kutu(-0.92, 0.92, 0.82, 1.46, -2.53, -2.46, '#7a5a38');
  romAg.kutu(-0.92, 0.92, 0.82, 1.46, -4.94, -4.87, '#7a5a38');
  romAg.kutu(-0.78, -0.04, 0.84, 1.38, -3.55, -2.60, BALYA);
  romAg.kutu(0.04, 0.78, 0.84, 1.38, -3.55, -2.60, BALYA2);
  romAg.kutu(-0.78, -0.04, 0.84, 1.38, -4.75, -3.68, BALYA2);
  romAg.kutu(0.04, 0.78, 0.84, 1.38, -4.75, -3.68, BALYA);
  romAg.kutu(-0.56, 0.56, 1.38, 1.84, -4.35, -3.00, '#dec064');
  for (const s of [-1, 1]) romAg.kutu(s * 0.70 - 0.10, s * 0.70 + 0.10, 0.86, 1.02, -4.96, -4.92, '#d8241a');
  const rtAg = new Ag();
  tekerGeometrisiEkle(rtAg, { cx: 0.88, r: 0.38, en: 0.24, jantR: 0.22, kol: 5, disli: true, sol: true, mobil, jantRenk: '#c8c4b6' });
  tekerGeometrisiEkle(rtAg, { cx: -0.88, r: 0.38, en: 0.24, jantR: 0.22, kol: 5, disli: true, sol: false, mobil, jantRenk: '#c8c4b6' });
  for (let i = 0; i < rtAg.P.length; i += 3) {
    romAg.P.push(rtAg.P[i], rtAg.P[i + 1] + 0.38, rtAg.P[i + 2] - 3.72);
    romAg.N.push(rtAg.N[i], rtAg.N[i + 1], rtAg.N[i + 2]);
    romAg.C.push(rtAg.C[i], rtAg.C[i + 1], rtAg.C[i + 2]);
  }
  const romMesh = new THREE.Mesh(romAg.geometri(true), ayrintiM);
  romMesh.castShadow = true; romMesh.receiveShadow = true;
  romMesh.visible = romorkBas;
  korunan.add(romMesh);

  const gMesh = new THREE.Mesh(gov.geometri(false), govdeM);
  gMesh.castShadow = true; gMesh.receiveShadow = true;
  const aMesh = new THREE.Mesh(ayr.geometri(true), ayrintiM);
  aMesh.castShadow = true; aMesh.receiveShadow = true;
  const lMesh = new THREE.Mesh(lam.geometri(true), lambaM);
  grup.add(gMesh, aMesh, lMesh, romMesh);

  const plakaMesh = plakaMeshKur([
    { x: 0, y: 1.50, z: -1.30, w: 0.44, h: 0.10, arka: true },
  ], plaka);
  grup.add(plakaMesh);

  // Traktör tekerlekleri: küçük ön (r=0.38) + İRİ dişli arka tarım tekerleri (r=0.74)!
  const { tekerler, onlar } = tekerTakimiKur(grup, korunan, {
    izOn: 0.74, zOn: 1.20, rOn: 0.38, enOn: 0.21, jantROn: 0.22,
    izArka: 0.79, zArka: -0.95, rArka: 0.74, enArka: 0.42, jantRArka: 0.42,
    kolOn: 5, kolArka: 6, disli: true, traktor: true, mobil, jantRenk: '#dcd6c4', aksCubugu: true, malzemeFn: ozelM,
  });

  return aracBitir({
    grup, govdeM, ayrintiM, camM: null, lambaM, plakaMesh, tekerler, onlar, korunan, turBilgi,
    ek: {
      romorkAyarla(acik) {
        romMesh.visible = !!acik;
      },
      romorkAcikMi() {
        return romMesh.visible;
      },
    },
  });
}

// =====================================================================
// 6. PANELVAN (kapalı yüksek tavanlı ticari dağıtım aracı)
// =====================================================================
function panelvanKur(turBilgi, sec = {}) {
  const mobil = !!sec.mobil;
  const { grup, govdeM, ayrintiM, camM, lambaM, plaka, ozelM } = aracTabaniKur(turBilgi, sec, {
    kir: 0.28,
    camSaydam: 0.42,
    ayriLamba: true,
  });
  const korunan = new Set();

  // Alt + kargo gövde yan profili (z = -2.54..+2.52; kabin pencere bölgesi hariç kapalı yüksek kargo!)
  const kargoProfil = [
    [-2.54, 0.42], [-1.86, 0.42],
    ...kemerNoktalari(-1.38, 0.36, 0.45, 0.42, mobil ? 6 : 8),
    [0.82, 0.42], [0.82, 2.28], [-2.42, 2.28], [-2.54, 2.16],
  ];
  const kargoM = new THREE.Mesh(profilGeo(kargoProfil, 1.92, 0.045, mobil ? 1 : 2), govdeM);
  kargoM.castShadow = true; kargoM.receiveShadow = true;
  grup.add(kargoM);

  // Ön kabin alt gövdesi (z = 0.80..2.52, y = 0.42..1.30)
  const onAltProfil = [
    [0.80, 0.42], [1.28, 0.42],
    ...kemerNoktalari(1.77, 0.36, 0.45, 0.42, mobil ? 6 : 8),
    [2.24, 0.42], [2.50, 0.46], [2.53, 0.90], [2.36, 1.16], [1.86, 1.30], [0.80, 1.30],
  ];
  const onAltM = new THREE.Mesh(profilGeo(onAltProfil, 1.92, 0.045, mobil ? 1 : 2), govdeM);
  onAltM.castShadow = true; onAltM.receiveShadow = true;
  grup.add(onAltM);

  const gov = new Ag(), cam = new Ag(), ayr = new Ag(), lam = new Ag();

  // Ön kabin tavanı + A dikmeleri (camlı ön kabin → içi görünür)
  const X = 0.96;
  gov.kutu(-X + 0.06, X - 0.06, 2.12, 2.28, 0.80, 1.46, '#ffffff');
  gov.kutu(-X + 0.14, X - 0.14, 2.26, 2.34, -2.38, 1.36, '#ffffff'); // yüksek tavan kabartması
  for (const s of [-1, 1]) {
    gov.dikme([s * (X - 0.06), 1.28, 1.88], [s * (X - 0.10), 2.18, 1.42], 0.08, 0.09, '#ffffff');
    gov.dikme([s * (X - 0.08), 2.14, 1.42], [s * (X - 0.06), 2.18, 0.82], 0.08, 0.08, '#ffffff');
  }

  // Ön cam ve kabin yan camları (kargo kısmı kapalı sac!)
  cam.dortgen([-0.86, 1.31, 1.88], [0.86, 1.31, 1.88], [0.82, 2.14, 1.44], [-0.82, 2.14, 1.44], '#1f323e', true);
  for (const s of [1, -1]) {
    const sx = s * (X - 0.03);
    if (s > 0) cam.dortgen([sx, 1.32, 1.82], [sx, 1.32, 0.86], [sx, 2.10, 0.86], [sx, 2.10, 1.44], '#1c2e39', true);
    else cam.dortgen([sx, 1.32, 0.86], [sx, 1.32, 1.82], [sx, 2.10, 1.44], [sx, 2.10, 0.86], '#1c2e39', true);
  }

  icKabinEkle(ayr, { zTorp: 1.76, yTaban: 0.60, yTorp: 1.26, en: 1.62, zOnKoltuk: 1.14, zArkaKoltuk: null, direksiyonX: 0.44 });

  const KOYU = '#212429', TAMPON = '#2a2d33', GRI = '#595d64';
  // Çepeçevre ticari plastik yan koruma bantları + ön/arka ağır tampon + arka basamak
  ayr.kutu(-0.99, 0.99, 0.36, 0.62, 2.44, 2.62, TAMPON);
  ayr.kutu(-0.99, 0.99, 0.36, 0.62, -2.64, -2.48, TAMPON);
  ayr.kutu(-0.74, 0.74, 0.34, 0.42, -2.74, -2.60, '#3a3e44'); // arka biniş basamağı
  for (const s of [-1, 1]) {
    const sx = s * (X + 0.01);
    // Alt yan koruma bandı
    ayr.kutu(sx - 0.02, sx + 0.02, 0.46, 0.72, -0.84, 1.24, TAMPON);
    ayr.kutu(sx - 0.02, sx + 0.02, 0.46, 0.72, -2.48, -1.90, TAMPON);
    // Kargo gövde yan pres hatları (girintili ticari panel çizgileri)
    ayr.kutu(sx - 0.01, sx + 0.01, 1.30, 1.34, -2.42, 0.78, '#b6b8bc');
    ayr.kutu(sx - 0.01, sx + 0.01, 1.98, 2.02, -2.42, 0.78, '#b6b8bc');
    // Ön kapı kolu
    ayr.kutu(sx - 0.024, sx + 0.024, 1.16, 1.22, 0.96, 1.12, KOYU);
    // Sağ sürgülü yük kapısı rayı + çizgisi + kolu
    if (s < 0) {
      ayr.kutu(sx - 0.024, sx + 0.008, 1.24, 1.29, -1.56, -0.18, KOYU);
      ayr.kutu(sx - 0.012, sx + 0.012, 0.48, 2.06, -0.18, -0.15, KOYU);
      ayr.kutu(sx - 0.012, sx + 0.012, 0.48, 2.06, 0.78, 0.81, KOYU);
      ayr.kutu(sx - 0.026, sx + 0.01, 1.16, 1.22, 0.56, 0.72, KOYU);
    }
    // Büyük çift kollu ticari yan aynalar
    ayr.boru([s * X, 1.62, 1.68], [s * (X + 0.22), 1.62, 1.72], 0.016, KOYU, 5);
    ayr.boru([s * X, 1.36, 1.68], [s * (X + 0.22), 1.38, 1.72], 0.016, KOYU, 5);
    ayr.kutu(s > 0 ? X + 0.18 : -(X + 0.28), s > 0 ? X + 0.28 : -(X + 0.18), 1.34, 1.68, 1.68, 1.78, KOYU);
  }

  // Çift kanat arka kargo kapısı (orta yarık + 4 ağır menteşe + kapı kolu)
  ayr.kutu(-0.014, 0.014, 0.62, 2.16, -2.575, -2.53, KOYU);
  ayr.kutu(-0.84, 0.84, 2.14, 2.17, -2.575, -2.53, KOYU);
  ayr.kutu(0.08, 0.22, 1.16, 1.24, -2.59, -2.54, KOYU); // arka kapı kolu
  for (const s of [-1, 1]) {
    for (const yh of [0.92, 1.88]) ayr.kutu(s * 0.88 - 0.04, s * 0.88 + 0.04, yh - 0.04, yh + 0.04, -2.595, -2.53, KOYU);
  }

  // Ön panjur + farlar + uzun dik arka panelvan stopları + 3. fren lambası
  ayr.kutu(-0.56, 0.56, 0.68, 0.98, 2.49, 2.55, KOYU);
  for (let i = 0; i < 4; i++) ayr.kutu(-0.52, 0.52, 0.72 + i * 0.068, 0.745 + i * 0.068, 2.54, 2.565, GRI);
  for (const s of [-1, 1]) {
    lam.kutu(s > 0 ? 0.58 : -0.88, s > 0 ? 0.88 : -0.58, 0.78, 0.98, 2.49, 2.55, '#fff4cf');
    lam.kutu(s > 0 ? 0.88 : -0.96, s > 0 ? 0.96 : -0.88, 0.78, 0.98, 2.44, 2.53, '#f0941e');
    // Uzun dik arka stoplar
    ayr.kutu(s > 0 ? 0.76 : -0.96, s > 0 ? 0.96 : -0.76, 0.72, 1.48, -2.58, -2.52, KOYU);
    lam.kutu(s > 0 ? 0.78 : -0.94, s > 0 ? 0.94 : -0.78, 0.94, 1.44, -2.595, -2.56, '#d92218');
    lam.kutu(s > 0 ? 0.78 : -0.94, s > 0 ? 0.94 : -0.78, 0.82, 0.94, -2.595, -2.56, '#f0941e');
    lam.kutu(s > 0 ? 0.78 : -0.94, s > 0 ? 0.94 : -0.78, 0.74, 0.82, -2.595, -2.56, '#f2f0e8');
  }
  lam.kutu(-0.18, 0.18, 2.20, 2.26, -2.565, -2.52, '#e2261c'); // üst 3. fren lambası

  const gMesh = new THREE.Mesh(gov.geometri(false), govdeM);
  gMesh.castShadow = true; gMesh.receiveShadow = true;
  const aMesh = new THREE.Mesh(ayr.geometri(true), ayrintiM);
  aMesh.castShadow = true; aMesh.receiveShadow = true;
  const cMesh = new THREE.Mesh(cam.geometri(false), camM);
  const lMesh = new THREE.Mesh(lam.geometri(true), lambaM);
  grup.add(gMesh, aMesh, cMesh, lMesh);

  const plakaMesh = plakaMeshKur([
    { x: 0, y: 0.49, z: 2.63, w: 0.50, h: 0.11, arka: false },
    { x: -0.36, y: 0.96, z: -2.585, w: 0.48, h: 0.105, arka: true },
  ], plaka);
  grup.add(plakaMesh);

  const { tekerler, onlar } = tekerTakimiKur(grup, korunan, {
    izOn: 0.87, zOn: 1.77, rOn: 0.35, enOn: 0.23,
    izArka: 0.87, zArka: -1.38, rArka: 0.35, enArka: 0.23,
    kolOn: 5, disli: true, mobil, jantRenk: '#bdc2c8', malzemeFn: ozelM,
  });

  return aracBitir({ grup, govdeM, ayrintiM, camM, lambaM, plakaMesh, tekerler, onlar, korunan, turBilgi });
}

// =====================================================================
// ANA FABRİKA
// =====================================================================
const KURUCULAR = {
  sedan: (b, s) => sedanKur(b, s, false),
  hatchback: (b, s) => hatchbackKur(b, s),
  kamyonet: (b, s) => kamyonetKur(b, s),
  minibus: (b, s) => minibusKur(b, s),
  traktor: (b, s) => traktorKur(b, s),
  panelvan: (b, s) => panelvanKur(b, s),
  taksi: (b, s) => sedanKur(b, s, true),
};

export function aracBilgiAl(tur) {
  return ARAC_TURLERI.find((a) => a.tur === tur) ?? ARAC_TURLERI[0];
}

export function aracModeliOlustur(tur = 'sedan', sec = {}) {
  const bilgi = aracBilgiAl(tur);
  const fn = KURUCULAR[bilgi.tur] ?? KURUCULAR.sedan;
  return fn(bilgi, sec);
}

// Kısa takma adlar
export const modelOlustur = aracModeliOlustur;
export const ARAC_KATALOG = ARAC_TURLERI;
