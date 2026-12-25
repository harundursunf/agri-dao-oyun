// "Starbucks Doğubayazıt · 04 Büfe": Doğubayazıt–Iğdır yolundaki ünlü çay ocağı (kodla çizim).
// Konum: Komoot "Starbucks Doğubayazıt Tea House With View of Mount Ararat" noktası (39,714387 K, 44,127620 D, ~1.650 m),
// ilçe merkezinin ~18 km kuzeyi. Haberlerde köy adı geçmiyor; OSM'de en yakın adlı köy Bozkurt (Qurtqepan, ~5,4 km güney),
// en yakın yerleşimler adsız mezralar (~1,8–2,2 km). Komoot noktası OSM yolunun ~60 m batısında; fotoğrafta Ağrı Dağı
// yapının arkasında göründüğü için (zirve buradan tam doğuda) yapı yolun doğusuna, yüzü yola dönük konur.
// Görünüş: kireç badanalı tek katlı düz damlı yapı; cephede yeşil elle boyanmış "STARBUCKS DOğUBAYAZIT", sağ üstte yuvarlak
// yeşil rozet, solda çay bardağı resmi ve "ÇAY LOVE YOU", kapı boşluğu, yeşil demirli pencere, "04 BÜFE"; önde beton yol,
// toprak alan, masa, iki kahvehane sandalyesi ve oturan kasketli amca.
// Rozet markanın amblemini kopyalamaz (ortasında çay bardağı); cephe yazıları YAZI'dan değişir.
import { DOGU as DOGU_ILCE } from './ilce.js';
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { karakterOlustur } from './karakter.js';
import { birlestirStatik } from './birlestir.js';
import { sabitAracEkle } from './arac-engel.js';
import { konusmaSistemi } from './konusma.js';
import * as SOHBET from './konusmalar/cay-ocagi.js';
import { oturanOyuncuKur } from './oturan-oyuncu.js';
import { DAMGA_YERLERI, BASARIMLAR } from './oyun-ui.js';
import { DOGAL_NOKTALAR } from './dogal.js';

export const YAZI = { baslik: 'STARBUCKS DOğUBAYAZIT', alt: 'ÇAY LOVE YOU', no: '04', bufe: 'BÜFE' };

// ---- yerleşim: OSM "Doğubayazıt - Iğdır Yolu" parçası (oyun koordinatı) + Komoot noktası ----
const YOL_A = [-106.9, -21397.4], YOL_B = [-13.5, -21780.7], KOMOOT = [-127, -21540];
const YOLDAN = 14; // yol ekseninden cepheye (m); ana yol 9 m genişliğinde
const _yl = Math.hypot(YOL_B[0] - YOL_A[0], YOL_B[1] - YOL_A[1]);
const YD = [(YOL_B[0] - YOL_A[0]) / _yl, (YOL_B[1] - YOL_A[1]) / _yl];       // yol yönü (kuzeye)
const DOGU = [-YD[1], YD[0]];                                                  // yolun doğu yanı
const _t = (KOMOOT[0] - YOL_A[0]) * YD[0] + (KOMOOT[1] - YOL_A[1]) * YD[1];
const YOL_P = [YOL_A[0] + YD[0] * _t, YOL_A[1] + YD[1] * _t];                 // Komoot'a en yakın yol noktası
// iş tahtası (is-noktasi.js): ocağın güney (kasaba) yanında, yol kenarında; levha kasabadan gelen sürücüye ve yola dönük
const _tf = Math.hypot(-DOGU[0] * 0.6 - YD[0] * 0.8, -DOGU[1] * 0.6 - YD[1] * 0.8);
export const CAY_ISTAHTASI = { x: YOL_P[0] + DOGU[0] * 8.5 - YD[0] * 16, z: YOL_P[1] + DOGU[1] * 8.5 - YD[1] * 16, yon: Math.atan2((-DOGU[0] * 0.6 - YD[0] * 0.8) / _tf, (-DOGU[1] * 0.6 - YD[1] * 0.8) / _tf), kesin: true };
export const CAY_OCAGI = {
  ad: 'Starbucks Doğubayazıt (04 Büfe)',
  x: YOL_P[0] + DOGU[0] * YOLDAN,
  z: YOL_P[1] + DOGU[1] * YOLDAN,
  yon: Math.atan2(-DOGU[0], -DOGU[1]), // yerel +z (cephe) batıya, yola bakar
  // haritadan ışınlanma: yolun doğu şeridi, büfenin önü, kuzeye (Iğdır'a) dönük
  durak: { x: YOL_P[0] + DOGU[0] * 2.2, z: YOL_P[1] + DOGU[1] * 2.2, yon: Math.atan2(YD[0], YD[1]) },
};

// Pasaport damgası (yaklaşınca) ve şeker görevi başarımı: oyun-ui.js listelerine eklenir
if (DOGU_ILCE) DAMGA_YERLERI.push({ id: 'cay-ocagi', ad: 'Starbucks Doğubayazıt', x: CAY_OCAGI.x, z: CAY_OCAGI.z, r: 30 });
BASARIMLAR.push({ id: 'apo-seker', ad: 'Apo\'nun Şekeri', aciklama: 'Iğdır yolundaki çay ocağına çarşıdan şeker götür.' });

// Apo ile sohbetin kaydı: ziyaret sayısı ve şeker görevi ('yok' | 'istendi' | 'alindi' | 'verildi' | 'reddetti')
const KAYIT_ANAHTAR = 'agri.cayOcagi';
let kayit = null;
export function apoKaydi() {
  if (!kayit) { try { kayit = JSON.parse(localStorage.getItem(KAYIT_ANAHTAR)) ?? {}; } catch { kayit = {}; } }
  kayit.ziyaret ??= 0; kayit.seker ??= 'yok';
  return kayit;
}
const kayitYaz = () => { try { localStorage.setItem(KAYIT_ANAHTAR, JSON.stringify({ ziyaret: kayit.ziyaret, seker: kayit.seker })); } catch {} };

// Şeker görevi: çarşıya yakın bakkal (OSM dukkan:convenience, adsız). Çay ocağı yüklenmeden de çalışır (oyun başında kurulur).
export const BAKKAL = { x: -3913, z: -3128 };
export function cayOcagiGorevKur(ctx, oyunUi = null) {
  const bildir = (y) => oyunUi?.bildir?.(y);
  ctx.etkilesim.ekle({
    id: 'apo-seker-bakkal', x: BAKKAL.x, z: BAKKAL.z, r: 14,
    yazi: 'F · Apo için şeker al',
    kosul: (c) => c.kip.aktifAd === 'yaya' && apoKaydi().seker === 'istendi',
    eylem: () => {
      apoKaydi().seker = 'alindi'; kayitYaz();
      bildir('Bir torba şeker aldın. Iğdır yolundaki çay ocağına, Apo\'ya götür.');
      ctx.nav?.hedefAyarla?.({ x: CAY_OCAGI.durak.x, z: CAY_OCAGI.durak.z, ad: CAY_OCAGI.ad });
    },
  });
  return true;
}

// Yapı ölçüleri (fotoğraftan: cephe en/boy ≈ 2,5)
const W = 7.6, H = 3.0, D = 4.4, T = 0.22;
const KAPI = { x0: -1.37, x1: -0.42, y1: 2.32 };
const PENC = { x0: -0.36, x1: 0.62, y0: 0.82, y1: 2.32 };
const YESIL = '#2f8a43';
const KARAKTER_TOHUM = 40406;

function rastgele(tohum) {
  let a = tohum >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---- dokular ----
// Kireç badana: kirli beyaz, lekeler, yağmur izleri, altta toprak sıçraması, birkaç dökülmüş sıva
function sivaCiz(x, w, h, pxm, r) {
  x.fillStyle = '#e7e2d6'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { // büyük lekeler
    const cx = r() * w, cy = r() * h, rr = (0.3 + r() * 1.1) * pxm;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, rr);
    g.addColorStop(0, `rgba(${120 + r() * 30 | 0},${110 + r() * 25 | 0},${88 + r() * 20 | 0},${0.05 + r() * 0.07})`); g.addColorStop(1, 'rgba(120,110,90,0)');
    x.fillStyle = g; x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
  }
  for (let i = 0; i < w / 6; i++) { // yağmur izleri: üstten aşağı ince süzülmeler
    const sx = r() * w, uz = (0.2 + r() * 0.9) * pxm;
    const g = x.createLinearGradient(0, 0, 0, uz);
    g.addColorStop(0, `rgba(95,88,74,${0.05 + r() * 0.08})`); g.addColorStop(1, 'rgba(95,88,74,0)');
    x.fillStyle = g; x.fillRect(sx, 0, 1 + r() * 3, uz);
  }
  const zb = 0.42 * pxm, g = x.createLinearGradient(0, h - zb, 0, h); // toprak sıçraması
  g.addColorStop(0, 'rgba(128,104,78,0)'); g.addColorStop(0.55, 'rgba(128,104,78,0.28)'); g.addColorStop(1, 'rgba(98,80,60,0.6)');
  x.fillStyle = g; x.fillRect(0, h - zb, w, zb);
  for (let i = 0; i < w * h / 900; i++) { // ince doku
    x.fillStyle = r() < 0.5 ? `rgba(255,255,250,${r() * 0.18})` : `rgba(90,84,70,${r() * 0.1})`;
    x.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5);
  }
  for (let i = 0; i < 9; i++) { // dökülmüş sıva (altta daha sık)
    const cx = r() * w, cy = h - Math.pow(r(), 2.2) * h * 0.9, s = (0.02 + r() * 0.05) * pxm;
    x.fillStyle = `rgba(${165 + r() * 25 | 0},${158 + r() * 20 | 0},${145 + r() * 15 | 0},0.45)`;
    x.beginPath();
    for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2, rr = s * (0.6 + r() * 0.6); x.lineTo(cx + Math.cos(a) * rr * 1.4, cy + Math.sin(a) * rr); }
    x.fill();
  }
  x.fillStyle = 'rgba(70,66,58,0.35)'; x.fillRect(0, 0, w, Math.max(2, 0.025 * pxm)); // dam kenarı gölgesi
}

// Elle boya: harf harf hafif eğik, fırça pürüzü (kaydırılmış yarı saydam kopyalar), yer yer akıntı
function boyaYazi(x, yazi, sx, sy, boy, r, { genislik = null, kalin = 900, egim = 0.04, aileler = '"Arial Rounded MT Bold","Arial Black","Segoe UI Black",Arial,sans-serif', akinti = 0.25 } = {}) {
  x.font = `${kalin} ${boy}px ${aileler}`;
  const genis = [...yazi].map((h) => x.measureText(h).width + boy * 0.05);
  let olcek = 1; const top = genis.reduce((a, b) => a + b, 0);
  if (genislik) olcek = genislik / top;
  let px = sx;
  for (let i = 0; i < yazi.length; i++) {
    const h = yazi[i], gw = genis[i] * olcek;
    if (h !== ' ') {
      x.save();
      x.translate(px + gw / 2, sy + (r() - 0.5) * boy * 0.06);
      x.rotate((r() - 0.5) * 2 * egim);
      x.scale(olcek * (0.96 + r() * 0.08), 1);
      x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      x.globalAlpha = 0.35;
      for (let k = 0; k < 4; k++) x.fillText(h, (r() - 0.5) * boy * 0.05, (r() - 0.5) * boy * 0.05);
      x.globalAlpha = 0.95; x.fillText(h, 0, 0);
      x.restore();
      if (r() < akinti) { // boya akıntısı
        const ax = px + gw * (0.25 + r() * 0.5), uz = boy * (0.08 + r() * 0.25);
        x.globalAlpha = 0.55; x.fillRect(ax, sy - boy * 0.05, Math.max(1.5, boy * 0.025), uz); x.globalAlpha = 1;
      }
    }
    px += gw;
  }
}

function fircaCizgi(x, noktalar, kal, r) { // elle çekilmiş çizgi: iki hafif kaymış geçiş
  x.lineCap = 'round'; x.lineJoin = 'round';
  for (let k = 0; k < 2; k++) {
    x.globalAlpha = k ? 0.95 : 0.4; x.lineWidth = kal * (k ? 1 : 1.25);
    x.beginPath();
    noktalar.forEach(([a, b], i) => { const jx = (r() - 0.5) * kal * 0.3, jy = (r() - 0.5) * kal * 0.3; i ? x.lineTo(a + jx, b + jy) : x.moveTo(a + jx, b + jy); });
    x.stroke();
  }
  x.globalAlpha = 1;
}

function cepheDokusu(maxAniso, mobil) {
  const PXM = mobil ? 135 : 270, w = Math.round(W * PXM), h = Math.round(H * PXM);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), r = rastgele(4);
  const X = (m) => (m + W / 2) * PXM, Y = (m) => (H - m) * PXM; // cephe metresi → piksel
  sivaCiz(x, w, h, PXM, r);
  x.fillStyle = YESIL; x.strokeStyle = YESIL;

  // üst yazı (fotoğrafta x −3,18…+2,98, harf boyu ~0,45 m)
  boyaYazi(x, YAZI.baslik, X(-3.18), Y(2.38), 0.62 * PXM, r, { genislik: 6.16 * PXM });

  // rozet (yuvarlak yeşil, beyaz halka, ortada çay bardağı; markanın amblemi çizilmez)
  { const cx = X(3.37), cy = Y(2.62), R = 0.27 * PXM;
    x.fillStyle = '#1f6e3d'; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#f4f2ea'; x.lineWidth = R * 0.09; x.beginPath(); x.arc(cx, cy, R * 0.8, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.arc(cx, cy, R * 0.98, 0, Math.PI * 2); x.stroke();
    x.fillStyle = '#f4f2ea';
    for (const s of [-1, 1]) { x.beginPath(); x.arc(cx + s * R * 0.89, cy, R * 0.05, 0, Math.PI * 2); x.fill(); }
    x.beginPath(); // ince belli bardak
    x.moveTo(cx - R * 0.26, cy - R * 0.42); x.quadraticCurveTo(cx - R * 0.08, cy, cx - R * 0.2, cy + R * 0.38);
    x.lineTo(cx + R * 0.2, cy + R * 0.38); x.quadraticCurveTo(cx + R * 0.08, cy, cx + R * 0.26, cy - R * 0.42); x.closePath(); x.fill();
    x.fillRect(cx - R * 0.36, cy + R * 0.42, R * 0.72, R * 0.07);
    x.fillStyle = YESIL; x.strokeStyle = YESIL; }

  // çay bardağı resmi (sol): yukarı açılan bardak, içinde dalgalı çizgiler, çapraz kaşık/pipet
  { const k = 0.045 * PXM, ust = Y(1.92), alt = Y(0.66);
    fircaCizgi(x, [[X(-3.25), ust], [X(-3.1), alt], [X(-2.27), alt], [X(-2.12), ust]], k, r);
    fircaCizgi(x, [[X(-3.3), ust], [X(-2.07), ust]], k, r);
    for (let s = 0; s < 3; s++) {
      const bx = X(-2.98 + s * 0.27), n = [];
      for (let i = 0; i <= 10; i++) n.push([bx + Math.sin(i * 1.3) * 0.06 * PXM, Y(1.72 - i * 0.095)]);
      fircaCizgi(x, n, k * 0.75, r);
    }
    fircaCizgi(x, [[X(-2.55), Y(1.6)], [X(-2.25), Y(2.02)], [X(-2.0), Y(2.22)]], k * 0.9, r); }

  // ÇAY LOVE YOU (sol alt, ince el yazısı)
  boyaYazi(x, YAZI.alt, X(-3.72), Y(0.22), 0.38 * PXM, r, { genislik: 2.2 * PXM, kalin: 700, egim: 0.08, akinti: 0.05, aileler: '"Comic Sans MS","Segoe Print","Chalkboard SE","Trebuchet MS",sans-serif' });
  // 04 ve BÜFE
  boyaYazi(x, YAZI.no, X(0.86), Y(1.36), 1.2 * PXM, r, { genislik: 1.34 * PXM, egim: 0.05, akinti: 0.5, aileler: '"Trebuchet MS","Segoe UI",Arial,sans-serif' });
  boyaYazi(x, YAZI.bufe, X(2.36), Y(1.24), 0.6 * PXM, r, { genislik: 1.36 * PXM, kalin: 700, egim: 0.06, akinti: 0.3, aileler: '"Comic Sans MS","Segoe Print","Trebuchet MS",sans-serif' });

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  return t;
}

function sivaDokusu(maxAniso, mobil, tohum, en, boy) {
  const PXM = mobil ? 64 : 128, c = document.createElement('canvas');
  c.width = Math.round(en * PXM); c.height = Math.round(boy * PXM);
  sivaCiz(c.getContext('2d'), c.width, c.height, PXM, rastgele(tohum));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  return t;
}

function hasirDokusu(renk) { // sandalyenin örgü oturağı
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); x.fillStyle = renk; x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 64; i += 8) for (let j = 0; j < 64; j += 8) {
    x.fillStyle = ((i + j) / 8) % 2 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.12)';
    x.fillRect(i, j, 8, 4);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
  return t;
}

const malz = (renk, ek = {}) => new THREE.MeshStandardMaterial({ color: renk, roughness: 0.9, metalness: 0, ...ek });

function kutu(ust, m, sx, sy, sz, x, y, z, ry = 0) {
  const k = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m);
  k.position.set(x, y, z); k.rotation.y = ry; k.castShadow = true; k.receiveShadow = true;
  ust.add(k); return k;
}

// Kahvehane sandalyesi: ahşap/boyalı iskelet, örgü oturak ve arkalık; yerel +z önü
// oy: oturak tahtasının orta yüksekliği (üstü oy + 0,0175)
export const SANDALYE = { en: 0.42, kalin: 0.035, dikme: 0.032 };
function sandalye(iskeletM, oturakM, oy = 0.45) {
  const g = new THREE.Group();
  const s = SANDALYE.en, b = SANDALYE.dikme;
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kutu(g, iskeletM, b, oy, b, x * (s / 2 - b / 2), oy / 2, z * (s / 2 - b / 2));
  for (const x of [-1, 1]) kutu(g, iskeletM, b, 0.48, b, x * (s / 2 - b / 2), oy + 0.24, -(s / 2 - b / 2)); // arka dikmeler
  kutu(g, oturakM, s, SANDALYE.kalin, s, 0, oy, 0);
  kutu(g, oturakM, s - b, 0.2, 0.02, 0, oy + 0.3, -(s / 2 - b / 2));
  for (const z of [-1, 1]) kutu(g, iskeletM, s, 0.02, 0.02, 0, 0.16, z * (s / 2 - b / 2)); // çapraz kayıtlar
  return g;
}

function cayBardagi(cayM, camM, tabakM) {
  const g = new THREE.Group();
  const P = [[0.0, 0], [0.021, 0], [0.023, 0.008], [0.017, 0.035], [0.015, 0.05], [0.019, 0.075], [0.024, 0.1]].map(([a, b]) => new THREE.Vector2(a, b));
  const cam = new THREE.Mesh(new THREE.LatheGeometry(P, 12), camM);
  const cay = new THREE.Mesh(new THREE.LatheGeometry(P.slice(0, 6).map((v) => new THREE.Vector2(v.x * 0.9, v.y * 0.95 + 0.003)), 10), cayM);
  g.add(cay, cam);
  if (tabakM) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.01, 14), tabakM); t.position.y = -0.005; g.add(t); }
  return g;
}

// Oturan karakterin ölçüsü (karakter yerelinde, iskelet uygulanmış köşeler): ayak tabanı, uyluk/kalça altı ve
// oturak ile arkalık yüksekliğindeki en arka nokta (kalça ya da sırt)
function oturusOlc(kg) {
  const ag = kg.getObjectByProperty('isSkinnedMesh', true);
  if (!ag) return { ayakAlt: 0, kalcaAlt: 0.45, arka: -0.15 };
  kg.updateMatrixWorld(true);
  const v = new THREE.Vector3(), n = ag.geometry.attributes.position.count, P = [];
  let ayakAlt = Infinity;
  for (let i = 0; i < n; i++) {
    ag.getVertexPosition(i, v).applyMatrix4(ag.matrixWorld);
    P.push(v.x, v.y, v.z); if (v.y < ayakAlt) ayakAlt = v.y;
  }
  // kalça arkası: kalça yüksekliğinde gövdenin en arka noktası; oturak bu noktadan öne doğru uzanır
  let arka = Infinity;
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < 0.22 && P[i + 1] > ayakAlt + 0.3 && P[i + 1] < ayakAlt + 1.05 && P[i + 2] < arka) arka = P[i + 2];
  let kalcaAlt = Infinity;
  for (let i = 0; i < P.length; i += 3) {
    const [x, y, z] = [P[i], P[i + 1], P[i + 2]];
    if (Math.abs(x) < SANDALYE.en / 2 && z < arka + SANDALYE.en && y > ayakAlt + 0.2 && y < kalcaAlt) kalcaAlt = y;
  }
  return { ayakAlt, kalcaAlt, arka };
}

// Araziye serilen yerel ızgara (beton yol, toprak alan): yer(lx, lz) → dünya yüksekliği
function serilmisAg(lx0, lz0, lx1, lz1, nx, nz, yer, renk, alfa = null) {
  const P = [], C = [], I = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const lx = lx0 + (lx1 - lx0) * (i / nx), lz = lz0 + (lz1 - lz0) * (j / nz);
    P.push(lx, yer(lx, lz), lz);
    const [r, g, b, a] = renk(lx, lz, i, j);
    C.push(r, g, b); if (alfa) alfa.push(a);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    I.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  if (alfa) { const C4 = []; for (let k = 0; k < C.length / 3; k++) C4.push(C[k * 3], C[k * 3 + 1], C[k * 3 + 2], alfa[k]); g.setAttribute('color', new THREE.Float32BufferAttribute(C4, 4)); }
  else g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.computeVertexNormals();
  return g;
}

export function cayOcagiKur(zemin, { maxAniso = 4, ctx = null, oyunUi = null } = {}) {
  const bildir = (y) => oyunUi?.bildir?.(y);
  const mobil = !!AYAR.mobil;
  const grup = new THREE.Group(); grup.name = 'cay_ocagi';
  const { x: X0, z: Z0, yon } = CAY_OCAGI;
  const cs = Math.cos(yon), sn = Math.sin(yon);
  const dunya = (lx, lz) => [X0 + lx * cs + lz * sn, Z0 - lx * sn + lz * cs];
  const zy = (lx, lz) => { const [x, z] = dunya(lx, lz); return zemin.y(x, z); };
  // taban: ayak izinin en yüksek köşesi (yapı gömülmez), alçak yanlarda temel görünür
  const koseler = [[-W / 2, 0.6], [W / 2, 0.6], [-W / 2, -D], [W / 2, -D], [0, -D / 2]].map(([a, b]) => zy(a, b));
  const Y0 = Math.max(...koseler) + 0.06, Ymin = Math.min(...koseler);
  grup.position.set(X0, Y0, Z0); grup.rotation.y = yon;
  const yer = (lx, lz, ust = 0.03) => zy(lx, lz) - Y0 + ust;

  const yapi = new THREE.Group(); grup.add(yapi);
  const sivaM = malz('#ffffff', { map: sivaDokusu(maxAniso, mobil, 9, D, H) });
  const arkaM = malz('#ffffff', { map: sivaDokusu(maxAniso, mobil, 17, W, H) });
  const icM = malz('#3f3b35'), betonM = malz('#8f8c84'), temelM = malz('#7d776c'), damM = malz('#9a968c');

  // ön cephe: kapı ve pencere boşluklu yüzey, doku cephe metresine göre
  const sekil = new THREE.Shape([[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]].map(([a, b]) => new THREE.Vector2(a, b)));
  const delik = (x0, y0, x1, y1) => new THREE.Path([[x0, y0], [x0, y1], [x1, y1], [x1, y0]].map(([a, b]) => new THREE.Vector2(a, b)));
  // kapı boşluğu dış kenara değerse delik kesilmez: 1 cm yukarıdan başlar (alt şerit temelin içinde kalır)
  sekil.holes.push(delik(KAPI.x0, 0.01, KAPI.x1, KAPI.y1), delik(PENC.x0, PENC.y0, PENC.x1, PENC.y1));
  const onG = new THREE.ShapeGeometry(sekil);
  { const uv = onG.attributes.uv, p = onG.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + W / 2) / W, p.getY(i) / H); }
  const on = new THREE.Mesh(onG, malz('#ffffff', { map: cepheDokusu(maxAniso, mobil) }));
  on.receiveShadow = true; on.castShadow = true; yapi.add(on);
  const icOn = new THREE.Mesh(onG, icM); icOn.position.z = -T; icOn.rotation.y = Math.PI; icOn.scale.x = -1; yapi.add(icOn);
  // boşluk içi (söve) yüzleri
  const sove = (x0, y0, x1, y1) => {
    kutu(yapi, sivaM, 0.02, y1 - y0, T, x0 - 0.01, (y0 + y1) / 2, -T / 2);
    kutu(yapi, sivaM, 0.02, y1 - y0, T, x1 + 0.01, (y0 + y1) / 2, -T / 2);
    kutu(yapi, sivaM, x1 - x0 + 0.04, 0.02, T, (x0 + x1) / 2, y1 + 0.01, -T / 2);
  };
  sove(KAPI.x0, 0, KAPI.x1, KAPI.y1);
  sove(PENC.x0, PENC.y0, PENC.x1, PENC.y1);
  kutu(yapi, betonM, PENC.x1 - PENC.x0 + 0.12, 0.05, T + 0.06, (PENC.x0 + PENC.x1) / 2, PENC.y0 - 0.025, -T / 2 + 0.03); // denizlik

  // yan ve arka duvarlar, dam, temel
  // iç yüzler loş (kutu yüz sırası: +x, −x, +y, −y, +z, −z)
  for (const sx of [-1, 1]) kutu(yapi, sx < 0 ? [icM, sivaM, sivaM, sivaM, sivaM, sivaM] : [sivaM, icM, sivaM, sivaM, sivaM, sivaM], T, H, D - T, sx * (W / 2 - T / 2), H / 2, -T - (D - T) / 2);
  kutu(yapi, [arkaM, arkaM, arkaM, arkaM, icM, arkaM], W, H, T, 0, H / 2, -D + T / 2);
  kutu(yapi, [damM, damM, damM, icM, damM, damM], W + 0.08, 0.2, D + 0.08, 0, H + 0.08, -D / 2);
  kutu(yapi, temelM, W + 0.12, 0.08 + (Y0 - Ymin) + 0.4, D + 0.12, 0, -((Y0 - Ymin) + 0.4) / 2 + 0.03, -D / 2);
  kutu(yapi, malz('#3a3833'), W - 2 * T, 0.03, D - 2 * T, 0, 0.085, -D / 2); // iç döşeme (temel üstü 0,07)

  // iç: tezgah, buzdolabı, raflar (loş: koyu renkler), semaver
  const ic = new THREE.Group(); yapi.add(ic);
  kutu(ic, malz('#4a3a2c'), 2.4, 0.95, 0.6, 1.4, 0.475, -D + T + 0.3);
  kutu(ic, malz('#8d9092'), 0.65, 1.75, 0.62, -W / 2 + T + 0.4, 0.875, -D + T + 0.35);
  const rafM = malz('#3e3328'), urunM = ['#7c3a2a', '#355e74', '#8a7a2e', '#5a6d3a'].map((r) => malz(r));
  for (let i = 0; i < 3; i++) {
    kutu(ic, rafM, 1.8, 0.03, 0.3, -1.0, 1.2 + i * 0.42, -D + T + 0.15);
    for (let k = 0; k < 7; k++) kutu(ic, urunM[(i + k) % 4], 0.16, 0.22, 0.18, -1.75 + k * 0.24, 1.33 + i * 0.42, -D + T + 0.15);
  }
  const semaverM = malz('#a8a49a', { metalness: 0.6, roughness: 0.35 });
  { const s = new THREE.Group(); s.position.set(1.0, 0.95, -D + T + 0.3);
    const gv = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.42, 14), semaverM); gv.position.y = 0.25;
    const ust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.1, 12), semaverM); ust.position.y = 0.51;
    const dm = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), malz('#f2f0ea')); dm.position.y = 0.62; dm.scale.y = 0.8;
    s.add(gv, ust, dm); ic.add(s); }

  // pencere: yeşil kasa, orta kayıt ve üst kayıt, önünde demir parmaklık; arkada koyu cam
  { const yM = malz(YESIL, { roughness: 0.6 }), pw = PENC.x1 - PENC.x0, ph = PENC.y1 - PENC.y0, cx = (PENC.x0 + PENC.x1) / 2, cy = (PENC.y0 + PENC.y1) / 2;
    const camM = new THREE.MeshStandardMaterial({ color: '#202a2e', roughness: 0.15, metalness: 0.3 });
    const cam = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), camM); cam.position.set(cx, cy, -T + 0.06); yapi.add(cam);
    const kz = -T + 0.08, f = 0.06;
    kutu(yapi, yM, pw, f, 0.05, cx, PENC.y0 + f / 2, kz); kutu(yapi, yM, pw, f, 0.05, cx, PENC.y1 - f / 2, kz);
    kutu(yapi, yM, f, ph, 0.05, PENC.x0 + f / 2, cy, kz); kutu(yapi, yM, f, ph, 0.05, PENC.x1 - f / 2, cy, kz);
    kutu(yapi, yM, 0.045, ph, 0.05, cx, cy, kz); kutu(yapi, yM, pw, 0.045, 0.05, cx, PENC.y0 + ph * 0.74, kz);
    for (let i = 1; i < 7; i++) kutu(yapi, yM, 0.018, ph, 0.018, PENC.x0 + (pw * i) / 7, cy, -0.04); // parmaklık
    for (const t of [0.12, 0.5, 0.88]) kutu(yapi, yM, pw, 0.022, 0.022, cx, PENC.y0 + ph * t, -0.04); }

  // ön ayak: duvar dibinde beton şerit, kapıdan yola beton yol, çevrede toprak alan (kenarları araziye yumuşak geçer)
  // köşe renkleri doğrusal (sRGB değil): beton ~#9d9a92, toprak ~#7d6a53
  const betonRenk = (lx, lz) => { const v = 0.3 + 0.025 * Math.sin(lx * 7.1 + lz * 3.3) + 0.02 * Math.sin(lz * 13.7); return [v, v * 0.97, v * 0.9, 1]; };
  const betonSerit = new THREE.Mesh(serilmisAg(-W / 2 - 0.1, 0.02, W / 2 + 0.1, 0.6, 16, 2, (a, b) => yer(a, b, 0.05), betonRenk), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  const kx = (KAPI.x0 + KAPI.x1) / 2;
  const betonYol = new THREE.Mesh(serilmisAg(kx - 0.75, 0.6, kx + 0.75, YOLDAN - 4.7, 3, 26, (a, b) => yer(a, b, 0.05), betonRenk), betonSerit.material);
  betonSerit.receiveShadow = betonYol.receiveShadow = true;
  const alfa = [];
  const topRenk = (lx, lz) => {
    const ex = lx / 6.2, ez = (lz - 2.6) / 3.4, d = Math.hypot(ex, ez), n = 0.5 + 0.5 * Math.sin(lx * 2.3) * Math.cos(lz * 3.1);
    const aci = Math.atan2(ez, ex), kenar = 0.95 + 0.16 * Math.sin(aci * 3 + 1.3) + 0.1 * Math.sin(aci * 5 + 0.4) + 0.08 * Math.sin(lx * 1.7 + lz * 2.3);
    const a = Math.max(0, Math.min(1, (kenar - d) / 0.4)) * (0.72 + 0.28 * n);
    return [0.19 + 0.04 * n, 0.14 + 0.03 * n, 0.09 + 0.02 * n, a];
  };
  const toprak = new THREE.Mesh(serilmisAg(-7.2, 0.0, 7.2, 7.2, 36, 18, (a, b) => yer(a, b, 0.025), topRenk, alfa),
    new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  toprak.receiveShadow = true; toprak.renderOrder = 1;
  grup.add(betonSerit, betonYol, toprak);

  // masa, sandalyeler, çay
  const koyuM = malz('#26221e', { roughness: 0.7 }), turkuazM = malz('#5f9fa0', { roughness: 0.6 }), beyazM = malz('#e9ebe6', { roughness: 0.7 });
  const camM = new THREE.MeshStandardMaterial({ color: '#f2f6f4', transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0, depthWrite: false });
  const cayM = malz('#8c2a10', { roughness: 0.3 }), tabakM = malz('#b8352c', { roughness: 0.5 });
  const masa = new THREE.Group(); masa.position.set(2.78, yer(2.78, 0.75, 0), 0.75); masa.rotation.y = 0.12;
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kutu(masa, turkuazM, 0.03, 0.7, 0.03, a * 0.27, 0.35, b * 0.27);
  kutu(masa, turkuazM, 0.6, 0.06, 0.6, 0, 0.66, 0);
  kutu(masa, beyazM, 0.64, 0.025, 0.64, 0, 0.705, 0);
  for (const [a, b] of [[-0.12, 0.08], [0.14, -0.1]]) { const c = cayBardagi(cayM, camM, tabakM); c.position.set(a, 0.728, b); masa.add(c); }
  { const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.07, 12), beyazM); sk.position.set(0.05, 0.75, 0.15); masa.add(sk); }
  grup.add(masa);
  // oturan amca: kasket, koyu ceket; sağ elinde çay. Oturuş duruşu ölçülür: ayak tabanı yerde, kalça oturağın üstünde,
  // kalça ve sırt arkalığın önünde; sandalyenin oturak yüksekliği karakterin uyluk altına göre seçilir.
  const amca = karakterOlustur(KARAKTER_TOHUM, { cinsiyet: 'erkek', yas: 'yasli', giyim: 'kasaba', mobil });
  amca.animasyon(0.016, { oturuyor: true });
  const ol = oturusOlc(amca.grup);
  const oturakUst = Math.min(0.5, Math.max(0.36, ol.kalcaAlt - ol.ayakAlt + 0.008)); // tahtaya 8 mm basar
  const oy = oturakUst - SANDALYE.kalin / 2;
  const s1 = sandalye(koyuM, malz('#3a302a'), oy); s1.position.set(2.0, yer(2.0, 1.45, 0), 1.45); s1.rotation.y = -0.25; grup.add(s1);
  const s2 = sandalye(koyuM, malz('#ffffff', { map: hasirDokusu('#c2566a') }), oy); s2.position.set(3.55, yer(3.55, 1.05, 0), 1.05); s2.rotation.y = -0.5; grup.add(s2);
  const arkalikOn = -(SANDALYE.en / 2 - SANDALYE.dikme / 2) + 0.012; // arkalık tahtasının ön yüzü (sandalye yereli)
  amca.grup.position.set(0, -ol.ayakAlt, arkalikOn + 0.01 - ol.arka);
  s1.add(amca.grup);
  // Apo: gerçekçi GLB (Tripo modeli, 2026-12-21: kasket, kır bıyık, siyah kazak modelin kendisinde; eski MakeHuman Apo'ya
  // bunları apo-aksesuar.js ekliyordu) çizim amcanın yerine aynı sandalyeye oturur (oturan-oyuncu.js); yüklenene dek (ya da
  // yüklenemezse) çizim amca görünür. Başı yaklaşan oyuncuya, sohbette konuşana döner; konuşurken ağzı ve elleri oynar, dinlerken başıyla
  // onaylar, boşta çevreye bakar, yüzünü sıvazlar (oturan-canli.js)
  const apoGlb = oturanOyuncuKur({ oturakUst, oturakEn: SANDALYE.en, mobil, karakter: 'apo', cizimYok: true, canli: true });
  s1.add(apoGlb.grup);
  let apoHazir = false, apoSoz = null;
  const apoYukle = () => (apoSoz ??= apoGlb.hazirla().then((ok) => { if (ok) { apoHazir = true; apoGlb.goster(true); amca.grup.visible = false; } }).catch(() => {}));
  const el = amca.grup.getObjectByName('sagEl');
  if (el) { const c = cayBardagi(cayM, camM, null); c.position.set(0, -0.07, 0.05); el.add(c); }
  // nefes/baş hareketi yalnız çizildiği karelerde (döngüye ayrıca bağlanmaz)
  let son = 0;
  const amcaAg = amca.grup.getObjectByProperty('isSkinnedMesh', true);
  const amcaBas = amca.grup.getObjectByName('bas'), amcaBoyun = amca.grup.getObjectByName('boyun');
  const sohbet = { aktif: false, apo: 0, oyuncu: 0, t: 0, kim: null, suruyor: false, kalan: 0, dudak: null };
  const seslenme = { seviye: 0, kalan: 0, dudak: null }; // sohbet dışında uzaktan seslenirken
  const _b = new THREE.Vector3();
  if (amcaAg) amcaAg.onBeforeRender = () => {
    const t = performance.now(); if (son > 0 && t - son < 8) return;
    const dt = son > 0 ? Math.min(0.1, (t - son) / 1000) : 0.016; son = t;
    amca.animasyon(dt, { oturuyor: true });
    if (!sohbet.aktif || !amcaBas) return;
    // oyuncunun başına dön (amca yerelinde), konuşurken baş salla
    sohbet.t += dt;
    const h = amca.grup.worldToLocal(oturan.basKonum(_b));
    const yaw = Math.max(-1.1, Math.min(1.1, Math.atan2(h.x, h.z)));
    const egim = Math.max(-0.3, Math.min(0.3, -Math.atan2(h.y - 1.15, Math.hypot(h.x, h.z)))) + Math.sin(sohbet.t * 7.5) * 0.06 * sohbet.apo;
    if (amcaBoyun) amcaBoyun.rotation.y = yaw * 0.4;
    amcaBas.rotation.set(egim, yaw * 0.6, Math.sin(sohbet.t * 3.1) * 0.03 * sohbet.apo);
  };

  birlestirStatik(yapi); birlestirStatik(ic); birlestirStatik(masa);

  // yaya duvarlardan geçmez (kapıdan girilir): duvar ve masa kutuları yapının yerel uzayında
  for (const [cx, cz, hx, hz] of [
    [0, -D + T / 2, W / 2, T / 2], [-(W / 2 - T / 2), -D / 2, T / 2, D / 2], [W / 2 - T / 2, -D / 2, T / 2, D / 2],
    [(KAPI.x0 - W / 2) / 2, -T / 2, (KAPI.x0 + W / 2) / 2, T / 2], [(KAPI.x1 + W / 2) / 2, -T / 2, (W / 2 - KAPI.x1) / 2, T / 2],
    [masa.position.x, masa.position.z, 0.34, 0.34],
  ]) sabitAracEkle(grup, { kutu: { cx, cz, hx, hz, ymin: -1, ymax: H + 0.3 } });

  // ---- Apo ile sohbet (konusma.js, konusmalar/cay-ocagi.js) ----
  // Sohbet düzeni: Apo sandalyesini oyuncuya çevirir, pembe sandalye masanın karşısına gelir, oyuncu oturur; bitince fotoğraftaki düzen
  const DUZEN = {
    foto:   { s1: [2.0, 1.45, -0.25], s2: [3.55, 1.05, -0.5], masa: [2.78, 0.75, 0.12] },
    sohbet: { s1: [2.0, 1.45, 0.75], s2: [3.55, 1.75, -1.76], masa: [2.8, 1.2, 0.3] },
  };
  const duzen = (ad) => {
    for (const [n, [x, z, r]] of Object.entries(DUZEN[ad])) { const o = { s1, s2, masa }[n]; o.position.set(x, yer(x, z, 0), z); o.rotation.y = r; }
    grup.updateMatrixWorld(true);
  };
  const oturan = oturanOyuncuKur({ oturakUst, oturakEn: SANDALYE.en, mobil });
  s2.add(oturan.grup);
  const oyuncuCayi = cayBardagi(cayM, camM, tabakM); oyuncuCayi.position.set(0.2, 0.728, 0.05); oyuncuCayi.visible = false; masa.add(oyuncuCayi);

  // kamera çekimleri (dünya): konuşanın omzunun üstünden, geniş, cephe, dağ, masa
  const L = (x, y, z) => grup.localToWorld(new THREE.Vector3(x, y, z));
  const apoBas = (v = new THREE.Vector3()) => (apoHazir ? apoGlb.basKonum(v).add(_b.set(0, 0.03, 0)) : amcaBas ? amcaBas.getWorldPosition(v).add(_b.set(0, 0.1, 0)) : L(2.0, 1.2, 1.45));
  const yolYonu = () => L(0, 0, 1).sub(L(0, 0, 0)).normalize();
  // konuşanın önünden, yol tarafından 3/4 açı (yüz görünür, dinleyen kadraj dışında ya da kenarında)
  function onden(konusan, dinleyen, fov = 38) {
    const d = dinleyen.clone().sub(konusan); d.y = 0; d.normalize().multiplyScalar(0.6).add(yolYonu()).normalize();
    const poz = konusan.clone().addScaledVector(d, 2.1); poz.y = konusan.y + 0.05;
    const bak = konusan.clone().lerp(dinleyen, 0.18); bak.y = konusan.y - 0.12;
    return { poz, bak, fov, kayma: d.clone().multiplyScalar(-0.025) };
  }
  function cekim(ad) {
    const a = apoBas(new THREE.Vector3()), o = oturan.basKonum(new THREE.Vector3());
    if (ad === 'apo') return onden(a, o);
    if (ad === 'oyuncu') return onden(o, a);
    if (ad === 'genis') { const poz = L(2.85, 1.55, 6.4), bak = L(2.8, 0.95, 1.4); return { poz, bak, fov: 42, kayma: bak.clone().sub(poz).normalize().multiplyScalar(0.05) }; }
    // tabela ve dağ çekimlerinde de konuşanlar kadrajda: yol tarafından, cephe yazısı / dağ arkada
    if (ad === 'cephe') { const poz = L(0.9, 1.55, 7.4), bak = L(1.4, 1.5, 0.6); return { poz, bak, fov: 54, kayma: bak.clone().sub(poz).normalize().multiplyScalar(0.06) }; }
    if (ad === 'masa') return { poz: L(2.75, 1.3, 3.3), bak: L(2.78, 0.82, 1.3), fov: 40, kayma: new THREE.Vector3(0, -0.012, 0) };
    if (ad === 'dag') { // Ağrı Dağı damın üstünde görünsün diye geriden (dam açısı < zirve açısı ~13°), ikisi önde
      const poz = L(1.7, 1.5, 9.8), bak = L(2.3, 1.8, 0.4);
      return { poz, bak, fov: 44, kayma: bak.clone().sub(poz).normalize().multiplyScalar(0.05) };
    }
    return onden(a, o);
  }
  const eylemler = {
    cayKoy: () => { oyuncuCayi.visible = true; },
    fotoIpucu: () => bildir('İpucu: P ile fotoğraf moduna geç, duvarın önünde bir fotoğraf çek.'),
    durupinarYolu: () => {
      const n = DOGAL_NOKTALAR.nuh;
      ctx.nav?.hedefAyarla?.({ x: n.x + 68, z: n.z - 22, ad: "Durupınar (Nuh'un Gemisi)" });
      bildir("Yol tarifi: Durupınar (Nuh'un Gemisi)");
    },
    sekerGorevi: (d) => {
      d.seker = 'istendi'; kayitYaz();
      ctx.nav?.hedefAyarla?.({ x: BAKKAL.x, z: BAKKAL.z, ad: 'Çarşıdaki bakkal (şeker)' });
      bildir('Görev: Doğubayazıt çarşısındaki bakkaldan Apo için şeker al.');
    },
    sekerRet: (d) => { d.seker = 'reddetti'; kayitYaz(); },
    sekerTeslim: (d) => { d.seker = 'verildi'; kayitYaz(); oyunUi?.basarimAc?.('apo-seker'); bildir('Apo\'nun şekerini getirdin. Bu büfede çay artık hep bedava!'); },
  };
  const _k = new THREE.Vector3();
  const sahne = {
    cekim,
    basKonum: (kim, v = new THREE.Vector3()) => (kim === 'apo' ? apoBas(v) : oturan.basKonum(v)), // balon altyazı
    get konum() { const p = s2.getWorldPosition(_k); return { x: p.x, y: p.y, z: p.z, yon: s2.rotation.y + yon }; },
    konusuyor(kim, seviye, dt, { suruyor = seviye > 0.05, kalan = 0, dudak = null } = {}) {
      sohbet.kim = kim; sohbet.suruyor = suruyor; sohbet.kalan = kalan;
      sohbet.apo = kim === 'apo' ? seviye : 0; sohbet.oyuncu = kim === 'oyuncu' ? seviye : 0;
      sohbet.dudak = kim === 'apo' ? dudak : null;
      oturan.guncelle(dt, apoBas(new THREE.Vector3()), sohbet.oyuncu, { dudak: kim === 'oyuncu' ? dudak : null, dinliyor: kim === 'apo' && suruyor });
    },
  };
  async function sohbetBaslat() {
    if (!ctx || ctx.konusma?.aktif || sohbet.aktif) return;
    const k = konusmaSistemi(ctx);
    sohbet.aktif = true;
    duzen('sohbet');
    await oturan.hazirla();
    oturan.goster(true);
    const d = apoKaydi();
    const [kx, kz] = dunya(3.7, 3.0);
    k.baslat({
      ad: 'cay-ocagi', veri: SOHBET, durum: d, sahne, eylemler,
      kalkis: { x: kx, z: kz, yon: yon + Math.PI }, // büfeye dönük kalkar: kamera yol tarafında kalır (duvarın içine girmez)
      bitince: (dd) => {
        dd.ziyaret = (dd.ziyaret ?? 0) + 1; kayitYaz();
        sohbet.aktif = false; sohbet.kim = null; sohbet.suruyor = false; sohbet.dudak = null; oturan.goster(false); oyuncuCayi.visible = false;
        if (amcaBas) { amcaBas.rotation.set(0, 0, 0); amcaBoyun?.rotation.set(0, 0, 0); }
        duzen('foto');
      },
    });
  }
  const [ex, ez] = dunya(2.7, 2.1);
  ctx?.etkilesim?.ekle({
    id: 'cay-ocagi', x: ex, z: ez, r: 4.5,
    yazi: 'F · Apo ile sohbet et',
    kosul: (c) => c.kip.aktifAd === 'yaya' && !c.konusma?.aktif && !c.hikaye?.oncelikli?.(), // hikâye görevi buradayken eski sohbet açılmaz
    eylem: () => { sohbetBaslat(); },
  });

  // oyuncu yaya olarak yaklaşınca (araçtan inince) Apo seslenir: "Lawo, were çayekê vexwe!"
  // ~250 m'de boşta hazırlık: oturan oyuncu (GLB kopya + oturuş ölçümü) ve sesler; sohbet başlarken donmasın
  let seslendi = false, hazirlandi = false;
  const bostaHazirla = () => {
    const is = () => { oturan.hazirla(); apoYukle(); konusmaSistemi(ctx).onYukle({ ad: 'cay-ocagi', veri: SOHBET }); };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(is, { timeout: 3000 }); else setTimeout(is, 400);
  };
  let apoSon = 0;
  const _ab = new THREE.Vector3();
  function guncelle(px, pz) {
    const d = Math.hypot(px - X0, pz - Z0);
    grup.visible = d < 2600;
    const yakin = d < 420 || sohbet.aktif;
    ic.visible = masa.visible = yakin;
    amca.grup.visible = yakin && !apoHazir;
    apoGlb.grup.visible = yakin && apoHazir;
    if (apoHazir && yakin) { // Apo'nun başı: sohbette konuşana, oyuncu yakındaysa oyuncuya, yoksa yola
      const t = performance.now(), dt = apoSon > 0 ? Math.min(0.1, (t - apoSon) / 1000) : 0.016; apoSon = t;
      const bak = sohbet.aktif ? oturan.basKonum(_ab) : d < 30 ? _ab.set(px, zemin.y(px, pz) + 1.6, pz) : L(1.0, 1.3, 9.0);
      apoGlb.guncelle(dt, bak, sohbet.aktif ? sohbet.apo : seslenme.seviye, sohbet.aktif
        ? { sohbet: true, konusuyor: sohbet.kim === 'apo' && sohbet.suruyor, kalan: sohbet.kalan, dudak: sohbet.dudak, dinliyor: sohbet.kim === 'oyuncu' && sohbet.suruyor }
        : { konusuyor: seslenme.kalan > 0, kalan: seslenme.kalan, dudak: seslenme.dudak });
    }
    if (!ctx) return;
    if (!hazirlandi && d < 250) { hazirlandi = true; bostaHazirla(); }
    if (d > 70) seslendi = false;
    else if (!seslendi && d < 24 && ctx.kip.aktifAd === 'yaya' && !ctx.konusma?.aktif) {
      seslendi = true;
      konusmaSistemi(ctx).seslen({ ad: 'cay-ocagi', veri: SOHBET }, 'a0', {
        konum: () => apoBas(new THREE.Vector3()).add(_b.set(0, 0.35, 0)), konusuyor: (seviye, kalan, dudak = null) => { seslenme.seviye = seviye; seslenme.kalan = kalan; seslenme.dudak = dudak; },
      });
    }
  }
  return { grup, guncelle, sohbetBaslat };
}
