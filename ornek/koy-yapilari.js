// Köy yapıları (koyler.js çağırır; dosya varsa sade evlerin yerine bu kullanılır).
// Doğubayazıt köylerinin gerçek bina tabanları (OSM + Microsoft) üzerine, Wikimedia Commons'taki Dostali köyü (Doğubayazıt)
// fotoğraflarına (Dosseman, CC BY-SA 4.0) bakılarak kodla çizilir:
//  · evler: tek katlı, alçak, çoğu sıvasız kaba taş; bir kısmı beyaz badana, gri sıva, briket ya da toprak sıva; birkaç yeni iki
//    katlı ev (mavi çerçeveli pencereler). Eğimde taş temel, yüksek tabanda taş basamak. Küçük pencereler (beyaz / mavi çerçeve,
//    ahşap kepenk), ahşap ya da metal kapı (yola bakan duvarda)
//  · damlar: düz toprak dam (kenarı hafif kalkık) ya da alçak eğimli oluklu saç beşik / kırma çatı (çoğu galvaniz gri);
//    çanak antenler (güneye, uyduya bakar), taş / sıvalı baca, siyah soba borusu, damda ot ya da tezek yığını, branda
//  · ahır: uzun, alçak, taş; küçük yüksek pencereler, geniş ahşap kapı, damında ot
//  · tezek: kubbe / arı kovanı yığınları ve duvar gibi tezek istifi; köy dışında yamaçta büyük ot yığınları (bazısı brandalı)
//  · kuru taş avlu duvarları (üstü düzensiz, yolda / binada / dik yerde kesilir, yola bakan kapı boşluğu), OSM duvarları
//  · cami (OSM tabanı): taş ya da beyaz gövde, saç kırma çatı, tek minare (gövde, şerefe, külah, alem)
//  · okul (OSM tabanı): uzun beyaz bina, taş temel, beton basamak, gri saç beşik çatı, sırtta bacalar, kepenkler, bayrak direği
//  · çeşme: taş gövde, sivri kemerli niş, musluk, akan su, taş yalak, ıslak zemin lekesi
//  · mezarlık (OSM): alçak taş duvar, sıralı mezar taşları; saha (OSM): toprak saha, çizgiler, kale direkleri
//  · tarım makineleri: römork, harman makinesi, traktör (avlularda, evlerin yanında)
// Taş örgü, briket, sıva, tezek kalıbı, oluklu saç, ot lifi ve toprak dam desenleri gölgelendiricide çizilir (dünya koordinatında;
// köşe başına desen numarası). Köy başına 1 ana ağ + okul varsa bayrak. Rastgelelik konumdan: her açılışta aynı köy.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { duvariBol } from './koy-duvar-yol.js';
import { koyGercekMi } from './koy-gercek.js';
import { D, PEN_CER, PEN_STIL, KAPI_TUR, penOlcuKodu, kapiOlcuKodu, yerelRenk, koyMalzemesiKur, koyFotoYukle, koyUslubu, paydanSec, sacGrubu } from './koy-cephe.js';
import { DOGU, ILCE } from './ilce.js';

export const H = (x, z, s = 0) => { // konuma bağlı 0..1 sayı
  let h = Math.imul((Math.floor(x * 7.31) | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((Math.floor(z * 3.17) | 0) + s * 1013, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
};
const R = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const T = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const K2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// desen numaraları (gölgelendirici: koy-cephe.js). Pencere ve kapı dörtgenleri D.PEN / D.KAPI + tür; köşe rengi yerel koordinat
const D_DUZ = D.DUZ, D_TAS = D.TAS, D_BRIKET = D.BRIKET, D_SIVA = D.SIVA, D_TEZEK = D.TEZEK, D_SAC = D.SAC, D_OT = D.OT, D_TOPRAK = D.TOPRAK;
const D_TUGLA = D.TUGLA, D_CAM = D.CAM; // D_CAM: cami camı (beşgen)
const D_KURU = D.KURU;
const D_CAMUR = D.CAMUR, D_SACPAS = D.SACPAS, D_KERPIC = D.KERPIC, D_BRANDA = D.BRANDA, D_BETON = D.BETON, D_KEPENK = D.KEPENK;
// renkler (Dostali fotoğraflarından)
const C = {
  kerpic: R('#a38b6c'), tuglaR: R('#a35a43'),
  tas: R('#9a8b74'), tas2: R('#8b7e6a'), tas3: R('#a39580'), temel: R('#8c8270'), avlu: R('#958670'), toz: R('#8a7c66'),
  beyaz: R('#ddd8cc'), griSiva: R('#b3afa5'), briket: R('#9c9a93'), toprakSiva: R('#a39279'),
  dam: R('#8b8274'), damKenar: R('#958c7d'),
  galvaniz: R('#a3a7a8'), sacMavi: R('#3f6c96'), sacKirmizi: R('#9c3f33'), sacYesil: R('#4f7752'),
  cam: R('#2e3940'), cerBeyaz: R('#ecebe6'), cerMavi: R('#3d6ea8'), cerAhsap: R('#6e5238'),
  kepenkYesil: R('#66756a'), kepenkAhsap: R('#7a5b3d'), kapiAhsap: R('#6b4a30'), kapiMetal: R('#5a6c7c'), kapiMavi: R('#41699a'),
  anten: R('#e9ebea'), antenArka: R('#c9cccc'), siyah: R('#272727'), baca: R('#d8d4ca'), bacaBas: R('#5c5a56'), tugla: R('#ab917e'),
  tezek: R('#4b3b2c'), tezek2: R('#57442f'), ot: R('#a8894f'), ot2: R('#b89a5d'), brandaBeyaz: R('#e6e4de'), brandaMavi: R('#2f5fae'), brandaTuruncu: R('#d6772f'),
  minare: R('#ecebe5'), kulah: R('#8e979c'), alem: R('#c9a64a'), camiCati: R('#7d8a86'),
  okul: R('#ecebe5'), beton: R('#b7b3aa'), direk: R('#cfd2d4'),
  su: R('#3f5a63'), suAkis: R('#9cc3d6'), islak: R('#5c5246'), musluk: R('#8c9196'), nis: R('#4e4a44'),
  mezarTas: R('#a9a59c'), mezarMermer: R('#d9d7d0'), mezarToprak: R('#8a8172'),
  saha: R('#a3927a'), sahaCizgi: R('#e8e6df'), kale: R('#efefef'),
  makMavi: R('#2f62b8'), makKirmizi: R('#b3392e'), lastik: R('#1f1f1f'), metal: R('#6f7275'), koltuk: R('#2a2a2a'),
};

// oyuncunun seçebildiği duvar türleri ("Evini düzenle"): desen + varsayılan renk
const DUVAR_TUR = {
  tas: { d: D_TAS, c: C.tas }, badana: { d: D_SIVA, c: C.beyaz }, siva: { d: D_SIVA, c: C.griSiva },
  briket: { d: D_BRIKET, c: C.briket }, kerpic: { d: D_KERPIC, c: C.kerpic }, tugla: { d: D_TUGLA, c: C.tuglaR },
};

// ---------------- köşe biriktirici (typed array; yüz başına köşe, yassı normal) ----------------
class Kurucu {
  constructor(kap = 1 << 15) {
    this.kap = kap; this.ik = kap * 2; this.n = 0; this.ni = 0;
    this.P = new Float32Array(kap * 3); this.N = new Int8Array(kap * 3); this.C = new Uint8Array(kap * 3); this.D = new Uint8Array(kap); this.I = new Uint32Array(this.ik);
    this.ince = false; this.F = new Uint8Array(this.ik / 3 + 1); // ince: bundan sonraki üçgenler yalnız yakında çizilen ayrıntı
  }
  yer(nv, ni) {
    if (this.n + nv > this.kap) {
      let k = this.kap; while (this.n + nv > k) k *= 2;
      const b = (A, m) => { const y = new A.constructor(k * m); y.set(A); return y; };
      this.P = b(this.P, 3); this.N = b(this.N, 3); this.C = b(this.C, 3); this.D = b(this.D, 1); this.kap = k;
    }
    if (this.ni + ni > this.ik) { let k = this.ik; while (this.ni + ni > k) k *= 2; const y = new Uint32Array(k); y.set(this.I); this.I = y; this.ik = k; const f = new Uint8Array(k / 3 + 1); f.set(this.F); this.F = f; }
  }
  _k(x, y, z, nx, ny, nz, c, d) {
    const i = this.n++, P = this.P, N = this.N, Cc = this.C;
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
    N[i * 3] = nx; N[i * 3 + 1] = ny; N[i * 3 + 2] = nz;
    Cc[i * 3] = c[0] >= 1 ? 255 : c[0] <= 0 ? 0 : (c[0] * 255 + 0.5) | 0;
    Cc[i * 3 + 1] = c[1] >= 1 ? 255 : c[1] <= 0 ? 0 : (c[1] * 255 + 0.5) | 0;
    Cc[i * 3 + 2] = c[2] >= 1 ? 255 : c[2] <= 0 ? 0 : (c[2] * 255 + 0.5) | 0;
    this.D[i] = d;
    return i;
  }
  // Desen koordinatı 512 m'de başa döner (koy-cephe.js). Dilim çizgisini kesen yüzde köşelerin biri 511, öbürü 1 olup doku çizgi çizgi
  // sıkışıyordu: böyle yüzün desen numarasına +64 (x) / +128 (z) eklenir, gölgelendirici o yüzde yarım dilim kaydırır.
  dilim(x0, x1, z0, z1) { return (Math.floor(x0 / 512) !== Math.floor(x1 / 512) ? 64 : 0) + (Math.floor(z0 / 512) !== Math.floor(z1 / 512) ? 128 : 0); }
  // dışbükey düzlem çokgen K = [[x,y,z],...]; ön yüz (B-A)x(C-A) yönü. disa verilirse normal ondan uzağa bakacak biçimde çevrilir.
  yuz(K, c, d, disa = null) {
    const m = K.length; this.yer(m, (m - 2) * 3);
    let nx = 0, ny = 0, nz = 0, mx = 0, my = 0, mz = 0, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < m; i++) {
      const a = K[i], b = K[(i + 1) % m]; if (a[0] < x0) x0 = a[0]; if (a[0] > x1) x1 = a[0]; if (a[2] < z0) z0 = a[2]; if (a[2] > z1) z1 = a[2];
      nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
      mx += a[0]; my += a[1]; mz += a[2];
    }
    d += this.dilim(x0, x1, z0, z1);
    let ters = false;
    if (disa && nx * (mx / m - disa[0]) + ny * (my / m - disa[1]) + nz * (mz / m - disa[2]) < 0) { ters = true; nx = -nx; ny = -ny; nz = -nz; }
    const L = Math.hypot(nx, ny, nz); if (L < 1e-9) return;
    const NX = Math.round((nx / L) * 127), NY = Math.round((ny / L) * 127), NZ = Math.round((nz / L) * 127);
    const b0 = this.n;
    const cok = Array.isArray(c[0]);
    for (let q = 0; q < m; q++) { const qq = ters ? m - 1 - q : q, v = K[qq]; this._k(v[0], v[1], v[2], NX, NY, NZ, cok ? c[qq] : c, d); }
    if (this.ince) this.F.fill(1, this.ni / 3, this.ni / 3 + m - 2);
    for (let q = 1; q < m - 1; q++) { this.I[this.ni++] = b0; this.I[this.ni++] = b0 + q; this.I[this.ni++] = b0 + q + 1; }
  }
  // yatay çokgen (iç bükey olabilir): p = [[x,z],...], y sabit; yukarı (ya da aşağı) bakar
  yatay(p, y, c, d, yukari = true) {
    const tri = THREE.ShapeUtils.triangulateShape(p.map(([x, z]) => new THREE.Vector2(x, z)), []);
    this.yer(p.length, tri.length * 3);
    const b0 = this.n, ny = yukari ? 127 : -127, X = p.map((q) => q[0]), Zz = p.map((q) => q[1]);
    d += this.dilim(Math.min(...X), Math.max(...X), Math.min(...Zz), Math.max(...Zz));
    for (const [x, z] of p) this._k(x, y, z, 0, ny, 0, c, d);
    for (const [a, b, e] of tri) {
      const A = p[a], B = p[b], E = p[e], yuk = (B[1] - A[1]) * (E[0] - A[0]) - (B[0] - A[0]) * (E[1] - A[1]) > 0;
      if (yuk === yukari) { this.I[this.ni++] = b0 + a; this.I[this.ni++] = b0 + b; this.I[this.ni++] = b0 + e; }
      else { this.I[this.ni++] = b0 + a; this.I[this.ni++] = b0 + e; this.I[this.ni++] = b0 + b; }
    }
  }
  geometri(dizinli = true) {
    const g = new THREE.BufferGeometry(), n = this.n;
    g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.N.slice(0, n * 3), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(this.C.slice(0, n * 3), 3, true));
    g.setAttribute('desen', new THREE.BufferAttribute(this.D.slice(0, n), 1));
    if (!dizinli) return g;
    g.setIndex(new THREE.BufferAttribute(this.I.slice(0, this.ni), 1));
    g.computeBoundingSphere();
    return g;
  }
  // Aynı köşeler, bölgelere ayrılmış üçgenler: görünmeyen ve gölge alanı dışındaki bölge hiç çizilmez (G: bölgenin kenarı, m).
  // Her bölgede önce ana biçim, sonra ince ayrıntı durur: uzakta yalnız ana biçim çizilir (userData.ana: onun dizin sayısı).
  *bolgeler(G) {
    const ortak = this.geometri(false), I = this.I, P = this.P, F = this.F, nT = this.ni / 3, no = new Uint16Array(nT), M = new Map(), B = [];
    yield;
    for (let t = 0; t < nT; t++) {
      const a = I[t * 3] * 3, k = (Math.floor(P[a] / G) + 4096) * 8192 + Math.floor(P[a + 2] / G) + 4096; let b = M.get(k);
      if (b === undefined) { M.set(k, b = B.length); B.push({ ana: 0, ince: 0, kutu: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity] }); }
      no[t] = b; const q = B[b], K = q.kutu; if (F[t]) q.ince++; else q.ana++;
      for (let e = 0; e < 3; e++) { const v = I[t * 3 + e] * 3; for (let c = 0; c < 3; c++) { const w = P[v + c]; if (w < K[c]) K[c] = w; if (w > K[c + 3]) K[c + 3] = w; } }
      if ((t & 32767) === 32767) yield;
    }
    for (const b of B) { b.I = new Uint32Array((b.ana + b.ince) * 3); b.y0 = 0; b.y1 = b.ana * 3; }
    for (let t = 0; t < nT; t++) { const b = B[no[t]], y = F[t] ? (b.y1 += 3) - 3 : (b.y0 += 3) - 3; b.I[y] = I[t * 3]; b.I[y + 1] = I[t * 3 + 1]; b.I[y + 2] = I[t * 3 + 2]; if ((t & 65535) === 65535) yield; }
    return B.map((b) => {
      const g = new THREE.BufferGeometry(), K = b.kutu; for (const ad in ortak.attributes) g.setAttribute(ad, ortak.attributes[ad]);
      g.setIndex(new THREE.BufferAttribute(b.I, 1)); g.userData.ana = b.ana * 3;
      g.boundingBox = new THREE.Box3(new THREE.Vector3(K[0], K[1], K[2]), new THREE.Vector3(K[3], K[4], K[5])); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
      return g;
    });
  }
}

// ---------------- malzeme: köşe rengi × desen (koy-cephe.js: taş, sıva, briket, kerpiç, saç, toprak dam; boyalı pencere ve kapı) ----------------
let _malz = null, _malzG = null, _bayrakM = null;
function malzeme(gercek = false) {
  _malz ??= koyMalzemesiKur({ mobil: !!AYAR.mobil });
  if (!gercek) return _malz;
  if (!_malzG) { _malzG = koyMalzemesiKur({ mobil: !!AYAR.mobil, gercek: true }); for (const a of ['gece', 'kar', 'islak']) _malzG.userData[a] = _malz.userData[a]; } // hava ve gece ikisinde ortak
  return _malzG;
}
// Gerçekçi görünüm (fotoğraf yüzey, taş taş duvar, saçak ve baca ayrıntısı): ayrıntı dosyasında "uslup.gercek" olan köyde; ?gercek=0 kapatır
const GERCEK_ACIK = koyGercekMi({ gercek: true });
export const koyMalzeme = (gercek) => malzeme(gercek);
export const koyDokuHazir = () => koyFotoYukle();
// yumuşak geçişli dünya gürültüsü (0..1; birim hücre)
export const VN = (x, z, s) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (H(i, j, s) * (1 - a) + H(i + 1, j, s) * a) * (1 - b) + (H(i, j + 1, s) * (1 - a) + H(i + 1, j + 1, s) * a) * b; };
// taş: köşeleri oynatılmış yirmiyüzlü, düz yüzlü (köy malzemesiyle çizilir)
export function tasGeometrisi(ayrinti = 0) {
  const g = new THREE.IcosahedronGeometry(1, ayrinti), P = g.attributes.position, n = P.count;
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 0.72 + 0.5 * H(x * 9 + 3.3, z * 9 + y * 23, 7); P.setXYZ(i, x * k, y * k * 0.8, z * k); }
  g.deleteAttribute('uv'); g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  g.setAttribute('desen', new THREE.BufferAttribute(new Uint8Array(n).fill(D_KURU), 1));
  return g;
}
let _bayrakDoku = null;
function bayrakMalzeme() {
  if (_bayrakM) return _bayrakM;
  const c = document.createElement('canvas'); c.width = 150; c.height = 100; const g = c.getContext('2d');
  g.fillStyle = '#e30a17'; g.fillRect(0, 0, 150, 100);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(50, 50, 25, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e30a17'; g.beginPath(); g.arc(56.25, 50, 20, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, r = i % 2 ? 5 : 12.5; g.lineTo(80 + Math.cos(a) * r, 50 + Math.sin(a) * r); }
  g.fill();
  _bayrakDoku = new THREE.CanvasTexture(c); _bayrakDoku.colorSpace = THREE.SRGBColorSpace;
  _bayrakM = new THREE.MeshStandardMaterial({ map: _bayrakDoku, side: THREE.DoubleSide, roughness: 0.8, metalness: 0 });
  return _bayrakM;
}

// ---------------- çokgen yardımcıları ----------------
function cokgenDuzelt(p) { // dışa bakan duvarlar için yön (shoelace < 0; x sağ, z aşağı) + neredeyse doğrusal / çok kısa köşeleri at
  let a = 0; for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; }
  const q = a < 0 ? p.slice() : p.slice().reverse();
  const r = [];
  for (let i = 0; i < q.length; i++) {
    const A = q[(i - 1 + q.length) % q.length], B = q[i], Cc = q[(i + 1) % q.length];
    const cr = (B[0] - A[0]) * (Cc[1] - B[1]) - (B[1] - A[1]) * (Cc[0] - B[0]), L = Math.hypot(B[0] - A[0], B[1] - A[1]) * Math.hypot(Cc[0] - B[0], Cc[1] - B[1]);
    if (L > 0 && Math.abs(cr) / L > 0.05 && Math.hypot(B[0] - A[0], B[1] - A[1]) > 0.3) r.push(B);
  }
  return { p: r.length >= 3 ? r : q, alan: Math.abs(a) / 2 };
}
function enKucukDikdortgen(p) { // en küçük alanlı yönlü dikdörtgen: merkez, uzun eksen (ux,uz), yarı boylar a ≥ b
  let en = null;
  for (let i = 0; i < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of p) { const u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const A = (u1 - u0) * (v1 - v0);
    if (!en || A < en.A) en = { A, ux, uz, um: (u0 + u1) / 2, vm: (v0 + v1) / 2, a: (u1 - u0) / 2, b: (v1 - v0) / 2 };
  }
  if (!en) return null;
  const cx = en.um * en.ux - en.vm * en.uz, cz = en.um * en.uz + en.vm * en.ux;
  return en.a >= en.b ? { cx, cz, ux: en.ux, uz: en.uz, a: en.a, b: en.b, A: en.A } : { cx, cz, ux: -en.uz, uz: en.ux, a: en.b, b: en.a, A: en.A };
}
const icindeMi = (x, z, p) => { let ic = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic; } return ic; };
const olcekle = (p, cx, cz, s) => p.map(([x, z]) => [cx + (x - cx) * s, cz + (z - cz) * s]);

// ---------------- köy ----------------
// koyYapilariAdim: üreteç; ev ev durur, köy karelere bölünerek kurulur (sürerken takılma olmasın). koyYapilariKur: hepsi birden.
export function koyYapilariKur(...a) { const g = koyYapilariAdim(...a); let r; do r = g.next(); while (!r.done); return r.value; }
export function* koyYapilariAdim(girdi, zemin, _THREE, secenek = {}) {
  const t0 = performance.now();
  const mobil = !!secenek.mobil, gercek = koyGercekMi(girdi.uslup);
  const zengin = gercek && (secenek.zengin ?? !DOGU); // Doğubayazıt köyleri (Esnemez, Dostali…) beğenilen hâliyle kalır; öbür ilçelerde evler zenginEv ile
  const taslar = [], kayalar = []; // gerçekçi görünüm: duvar üstü ve dibi taşları [x, y, z, r, ton] (yakında çizilir), yamaç kayaları
  // çarpışma engelleri (araç ve yaya için): avlu duvarları, tezek ve ot yığınları, tarım makineleri — düz [x,z,x,z,...] çokgenler
  const engeller = [];
  const engelDikdortgen = (cx, cz, ux, uz, a, b) => { const vx = -uz, vz = ux; engeller.push([[-a, -b], [a, -b], [a, b], [-a, b]].flatMap(([u, v]) => [cx + ux * u + vx * v, cz + uz * u + vz * v])); };
  const engelDaire = (x, z, r) => { const p = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.push(x + Math.cos(a) * r, z + Math.sin(a) * r); } engeller.push(p); };
  // yol ve bina denetimi: verilmezse girdiden kendi dizinlerimiz (köy yollarının orta çizgisi ± 3,2 m, bina tabanları)
  const kAnah = (a, c) => (a + 32768) * 65536 + (c + 32768);
  let yolMu = secenek.yolMu, binaMi = secenek.binaMi;
  if (!binaMi) {
    const BK = 16, kova = new Map();
    girdi.binalar.forEach((b, i) => {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of b.taban) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const k = { p: b.taban, x0, x1, z0, z1 };
      for (let a = Math.floor(x0 / BK); a <= Math.floor(x1 / BK); a++) for (let c = Math.floor(z0 / BK); c <= Math.floor(z1 / BK); c++) { const an = kAnah(a, c); let L = kova.get(an); if (!L) kova.set(an, (L = [])); L.push(k); }
    });
    binaMi = (x, z) => { for (const k of kova.get(kAnah(Math.floor(x / BK), Math.floor(z / BK))) ?? []) if (x >= k.x0 && x <= k.x1 && z >= k.z0 && z <= k.z1 && icindeMi(x, z, k.p)) return true; return false; };
  }
  if (!yolMu) {
    const YK = 20, kova = new Map(), YAR = 3.2;
    for (const c of girdi.yollar ?? []) for (let i = 1; i < c.length; i++) {
      const [ax, az] = c[i - 1], [bx, bz] = c[i], sg = { ax, az, bx, bz };
      for (let a = Math.floor((Math.min(ax, bx) - YAR) / YK); a <= Math.floor((Math.max(ax, bx) + YAR) / YK); a++) for (let cc = Math.floor((Math.min(az, bz) - YAR) / YK); cc <= Math.floor((Math.max(az, bz) + YAR) / YK); cc++) { const an = kAnah(a, cc); let L = kova.get(an); if (!L) kova.set(an, (L = [])); L.push(sg); }
    }
    yolMu = (x, z) => {
      for (const s of kova.get(kAnah(Math.floor(x / YK), Math.floor(z / YK))) ?? []) { const ex = s.bx - s.ax, ez = s.bz - s.az, L2 = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((x - s.ax) * ex + (z - s.az) * ez) / L2)); if (Math.hypot(s.ax + ex * t - x, s.az + ez * t - z) < YAR) return true; }
      const t = zemin.zeminTuru?.(x, z); return t === 'asfalt' || t === 'stabilize';
    };
  }
  const yer = (x, z) => zemin.y(x, z);
  const B = new Kurucu(mobil ? 1 << 14 : 1 << 16);
  const dagilim = {}; let _son = 0, _ad = null; const say = (ad) => { if (_ad) dagilim[_ad] = (dagilim[_ad] ?? 0) + (B.ni - _son) / 3; _ad = ad; _son = B.ni; };

  const inceCiz = (f) => { const e = B.ince; B.ince = gercek; f(); B.ince = e; };
  // ---- şekil yardımcıları ----
  // duvar: p (shoelace < 0) kenarları boyunca dikey yüzler; alt ve üst sabit
  const duvarlar = (p, y0, y1, c, d, kir = 0.8) => { // alt köşeler koyu: dipte toz, sıçrayan çamur
    const ca = T(K2(c, C.toz, 0.25), kir), cs = [ca, ca, c, c];
    for (let i = 0; i < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length]; B.yuz([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], kir < 1 ? cs : c, d); }
  };
  // yönlü kutu (merkez cx,cz; uzun eksen ux,uz; yarı boylar a,b; y0..y1); alt yüz isteğe bağlı
  const kutu = (cx, cz, ux, uz, a, b, y0, y1, c, d, alt = false, cUst = c, dUst = d) => {
    const vx = -uz, vz = ux, P = (u, v, y) => [cx + ux * u + vx * v, y, cz + uz * u + vz * v], ic = [cx, (y0 + y1) / 2, cz];
    const k = [[-a, -b], [a, -b], [a, b], [-a, b]];
    for (let i = 0; i < 4; i++) { const [u1, v1] = k[i], [u2, v2] = k[(i + 1) % 4]; B.yuz([P(u1, v1, y0), P(u2, v2, y0), P(u2, v2, y1), P(u1, v1, y1)], c, d, ic); }
    B.yuz(k.map(([u, v]) => P(u, v, y1)), cUst, dUst, ic);
    if (alt) B.yuz(k.map(([u, v]) => P(u, v, y0)), c, d, ic);
  };
  // yerel çerçevede kutu (makineler için): u0..u1 ileri, v0..v1 yan, y0..y1 (zemin yüksekliğine göre)
  const yerelKutu = (o, u0, u1, v0, v1, y0, y1, c, d = D_DUZ) => {
    const um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
    kutu(o.x + o.ux * um - o.uz * vm, o.z + o.uz * um + o.ux * vm, o.ux, o.uz, (u1 - u0) / 2, (v1 - v0) / 2, o.y + y0, o.y + y1, c, d, y0 > 0.15);
  };
  // dönel yüzey: profil [[r, h], ...] (alttan üste), seg dilim; renk ring indeksine göre işlev olabilir
  const torna = (cx, y0, cz, profil, seg, c, d, aci0 = 0) => {
    for (let j = 0; j < profil.length - 1; j++) {
      const [r0, h0] = profil[j], [r1, h1] = profil[j + 1], cc = typeof c === 'function' ? c(j) : c, dd = typeof d === 'function' ? d(j) : d;
      const dr = r1 - r0, dh = h1 - h0, rm = (r0 + r1) / 2, hm = y0 + (h0 + h1) / 2;
      for (let i = 0; i < seg; i++) {
        const a0 = aci0 + (i / seg) * Math.PI * 2, a1 = aci0 + ((i + 1) / seg) * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const am = (a0 + a1) / 2, ca = Math.cos(am), sa = Math.sin(am), disa = [cx + ca * rm - ca * dh * 50, hm + dr * 50, cz + sa * rm - sa * dh * 50]; // dış normalin tersi yönde uzak nokta
        if (r1 < 1e-3) B.yuz([[cx + c0 * r0, y0 + h0, cz + s0 * r0], [cx, y0 + h1, cz], [cx + c1 * r0, y0 + h0, cz + s1 * r0]], cc, dd, disa);
        else if (r0 < 1e-3) B.yuz([[cx, y0 + h0, cz], [cx + c0 * r1, y0 + h1, cz + s0 * r1], [cx + c1 * r1, y0 + h1, cz + s1 * r1]], cc, dd, disa);
        else B.yuz([[cx + c0 * r0, y0 + h0, cz + s0 * r0], [cx + c0 * r1, y0 + h1, cz + s0 * r1], [cx + c1 * r1, y0 + h1, cz + s1 * r1], [cx + c1 * r0, y0 + h0, cz + s1 * r0]], cc, dd, disa);
      }
    }
  };
  // teker: yerel çerçevede ekseni yan (v) yönünde silindir
  const teker = (o, u, v, yc, r, w, seg = mobil ? 6 : 8) => {
    const vx = -o.uz, vz = o.ux, mx = o.x + o.ux * u + vx * v, mz = o.z + o.uz * u + vz * v, my = o.y + yc, ic = [mx, my, mz];
    const nokta = (t, s) => [mx + o.ux * Math.cos(t) * r + vx * s, my + Math.sin(t) * r, mz + o.uz * Math.cos(t) * r + vz * s];
    for (let i = 0; i < seg; i++) { const t0 = (i / seg) * Math.PI * 2, t1 = ((i + 1) / seg) * Math.PI * 2; B.yuz([nokta(t0, -w / 2), nokta(t1, -w / 2), nokta(t1, w / 2), nokta(t0, w / 2)], C.lastik, D_DUZ, ic); }
    for (const s of [-w / 2, w / 2]) B.yuz(Array.from({ length: seg }, (_, i) => nokta((i / seg) * Math.PI * 2, s)), C.metal, D_DUZ, ic);
  };
  // duvar düzleminde (kenar a→b, dışa normal (-tz, tx)) s0..s1, y0..y1 dörtgeni, o kadar dışarıda
  const duvarUstu = (ax, az, tx, tz, s0, s1, y0, y1, o, c, d = D_DUZ) => {
    const nx = -tz, nz = tx, P = (s, y) => [ax + tx * s + nx * o, y, az + tz * s + nz * o];
    B.yuz([P(s0, y0), P(s1, y0), P(s1, y1), P(s0, y1)], c, d);
  };
  // kuru taş duvar: sürekli şerit (iki yan + üst), üstü dalgalı (taş taş); uçlarda kapak. Nokta aralığı zemine göre 1,5–6 m.
  // köyün kendi üslubu (ayrıntılı köy dosyası "uslup"): ör. Esnemez'de avlu duvarları koyu bazalt
  const AVLU = girdi.uslup?.avlu ? (gercek ? K2(R(girdi.uslup.avlu), R('#83766a'), 0.45) : R(girdi.uslup.avlu)) : C.avlu;
  const kuruDuvar = (ax, az, bx, bz, yuk, kal, c = AVLU) => {
    const kirik = zengin && Math.hypot(bx - ax, bz - az) > 4; // yolda bölünen duvardan artan kısa parça tek başına kalmasın
    duvariBol(ax, az, bx, bz, yolMu, (x, z, u, v) => { if (!kirik || Math.hypot(u - x, v - z) > 3.9) duvarParcasi(x, z, u, v, yuk, kal, c); });
  };
  // Duvar yalnız bir evin avlusunda durur (kullanıcı kararı 2026-12-22): boş arazide ya da yol kenarında tek başına duvar yok.
  // Her metre için: P çokgenlerinden birine en çok `uzak` m (haritadaki duvarda 5, evin kendi avlusunda köşe payıyla 7) ve arada yol yok; uymayan kısım ve kırpılınca kalan kısa artık çizilmez.
  const evinMi = (x, z, P, uzak) => {
    for (const p of P) {
      if (Math.abs(p[0][0] - x) > 60 || Math.abs(p[0][1] - z) > 60) continue;
      let en = Infinity, ex = 0, ez = 0;
      for (let i = 0; i < p.length; i++) {
        const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), qx = ax + dx * t, qz = az + dz * t, u = Math.hypot(qx - x, qz - z);
        if (u < en) { en = u; ex = qx; ez = qz; }
      }
      if (en > uzak) continue;
      let yolVar = false; for (let q = 0.5; q < en && !yolVar; q += 0.5) yolVar = yolMu(x + ((ex - x) * q) / en, z + ((ez - z) * q) / en);
      if (!yolVar) return true;
    }
    return false;
  };
  const evDuvari = (ax, az, bx, bz, P, uzak, enKisa) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L)), N = (i) => [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n]; let ilk = -1;
    for (let i = 0; i <= n + 1; i++) {
      const var_ = i <= n && evinMi(...N(i), P, uzak);
      if (var_ && ilk < 0) ilk = i;
      if (!var_ && ilk >= 0) { const a = N(ilk), b = N(i - 1); if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= enKisa) kuruDuvar(a[0], a[1], b[0], b[1], 1.15, 0.5); ilk = -1; }
    }
  };
  const duvarParcasi = (ax, az, bx, bz, yuk, kal, c) => {
    const L = Math.hypot(bx - ax, bz - az); if (L < 0.6) return;
    const tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz * kal / 2, nz = tx * kal / 2, cc = T(c, 0.9 + 0.2 * H(ax, az, 72));
    engelDikdortgen((ax + bx) / 2, (az + bz) / 2, tx, tz, L / 2, Math.max(0.4, kal / 2)); // çarpışma: hızlı araç içinden geçmesin diye biraz kalın
    if (gercek) { tasDuvar(ax, az, tx, tz, L, yuk, kal, c); return; }
    const S = [0]; let son = 0, ySon = yer(ax, az);
    for (let s = 1.5; s < L; s += 1.5) { const y = yer(ax + tx * s, az + tz * s); if (s - son >= 7.5 || Math.abs(y - ySon) > 0.4) { S.push(s); son = s; ySon = y; } }
    if (L - son > 0.3) S.push(L); else S[S.length - 1] = L;
    const N = S.map((s) => { const x = ax + tx * s, z = az + tz * s, y = yer(x, z); return { x, z, alt: y - 0.35, ust: y + yuk * (0.85 + 0.3 * H(x, z, 71)) }; });
    for (let i = 0; i < N.length - 1; i++) {
      const A = N[i], Bq = N[i + 1];
      B.yuz([[A.x + nx, A.alt, A.z + nz], [A.x + nx, A.ust, A.z + nz], [Bq.x + nx, Bq.ust, Bq.z + nz], [Bq.x + nx, Bq.alt, Bq.z + nz]], cc, D_TAS, [A.x - nx * 50, A.ust, A.z - nz * 50]);
      B.yuz([[A.x - nx, A.alt, A.z - nz], [A.x - nx, A.ust, A.z - nz], [Bq.x - nx, Bq.ust, Bq.z - nz], [Bq.x - nx, Bq.alt, Bq.z - nz]], cc, D_TAS, [A.x + nx * 50, A.ust, A.z + nz * 50]);
      B.yuz([[A.x + nx, A.ust, A.z + nz], [A.x - nx, A.ust + 0.04, A.z - nz], [Bq.x - nx, Bq.ust + 0.04, Bq.z - nz], [Bq.x + nx, Bq.ust, Bq.z + nz]], T(cc, 1.06), D_TAS, [(A.x + Bq.x) / 2, A.ust - 50, (A.z + Bq.z) / 2]);
    }
    for (const [Q, yon] of [[N[0], -1], [N[N.length - 1], 1]]) B.yuz([[Q.x + nx, Q.alt, Q.z + nz], [Q.x - nx, Q.alt, Q.z - nz], [Q.x - nx, Q.ust, Q.z - nz], [Q.x + nx, Q.ust, Q.z + nz]], cc, D_TAS, [Q.x - tx * yon * 50, Q.ust, Q.z - tz * yon * 50]);
  };

  // kuru taş duvar, gerçekçi: tabanı geniş, yüzü eğri büğrü, tepesi taş taş inip çıkan, yer yer yıkılmış; üstünde ve dibinde ayrı taşlar
  const tasDuvar = (ax, az, tx, tz, L, yuk, kal, c) => {
    if (L < 4) yuk *= 0.2 + 0.18 * L; // tek başına duran kısa parça dikili taş gibi görünmesin: yıkıntı
    const n = Math.max(1, Math.round(L / (mobil ? 1.6 : 0.9))), nx = -tz, nz = tx, S = [];
    for (let i = 0; i <= n; i++) {
      const s = (L * i) / n, x = ax + tx * s, z = az + tz * s, y = yer(x, z), v = VN(x * 0.13, z * 0.13, 75), uc = Math.min(s, L - s);
      let h = yuk * (0.7 + 0.5 * v) + (H(x, z, 71) - 0.5) * 0.2;
      if (v < 0.24) h *= 0.42 + 2.4 * v;                 // yıkık yer
      if (uc < 0.7) h *= 0.72 + 0.28 * (uc / 0.7);        // uçları alçalır
      const j = (q) => (H(x + q, z - q, 72 + q) - 0.5) * 0.11, k0 = kal * 0.62, k1 = kal * 0.52, k2 = kal * 0.38;
      const P = (o, yy) => [x + nx * o, yy, z + nz * o];
      S.push([P(k0 + j(1), y - 0.35), P(k1 + j(2), y + h * 0.52), P(k2 + j(3), y + h + j(4)), P(-k2 + j(5), y + h + j(6)), P(-k1 + j(7), y + h * 0.5), P(-k0 + j(8), y - 0.35), [x, y + h * 0.4, z]]);
      if (H(z, x, 76) < 0.86) taslar.push([x + j(9), y + h - 0.02, z + j(10), 0.11 + 0.11 * H(x, z, 77), 0.8 + 0.45 * H(z, x, 78)]);
      if (H(x, z, 79) < 0.3 && !yolMu(x + nx * 1.1, z + nz * 1.1)) { const o = (kal * 0.6 + 0.1 + 0.7 * H(z, x, 80)) * (H(x, z, 81) < 0.5 ? 1 : -1), qx = x + nx * o, qz = z + nz * o; taslar.push([qx, yer(qx, qz) + 0.03, qz, 0.09 + 0.15 * H(qx, qz, 82) ** 2, 0.8 + 0.4 * H(qz, qx, 83)]); }
    }
    const dip = T(K2(c, C.toz, 0.35), 0.86), ust = T(c, 1.05);
    // sade gövde: taş örgünün içinde kalır, uzakta (örgü çizilmezken) duvarın kendisi olur
    for (let i = 0, adim = mobil ? 3 : 5; i < n; i += adim) {
      const j = Math.min(n, i + adim), A = S[i], Z = S[j]; let ha = A[2][1] - 0.1, hz = Z[2][1] - 0.1, tas = 0; for (let q = i + 1; q < j; q++) tas = Math.max(tas, ha + ((hz - ha) * (q - i)) / (j - i) - S[q][2][1] + 0.1);
      ha = Math.max(A[0][1] + 0.4, ha - tas); hz = Math.max(Z[0][1] + 0.4, hz - tas); const G = (Q, o, y) => [Q[6][0] + nx * o, y, Q[6][2] + nz * o], w = 0.11;
      for (const o of [-w, w]) B.yuz([G(A, o, A[0][1]), G(Z, o, Z[0][1]), G(Z, o, hz), G(A, o, ha)], c, D_KURU, [A[6][0] - nx * o * 90, ha, A[6][2] - nz * o * 90]);
      B.yuz([G(A, -w, ha), G(Z, -w, hz), G(Z, w, hz), G(A, w, ha)], ust, D_KURU, [A[6][0], ha - 50, A[6][2]]);
    }
    const eskiInce = B.ince; B.ince = true;
    for (let i = 0; i < n; i++) {
      const A = S[i], Bq = S[i + 1], ic = A[6];
      B.yuz([A[0], Bq[0], Bq[1], A[1]], [dip, dip, c, c], D_KURU, ic); B.yuz([A[1], Bq[1], Bq[2], A[2]], [c, c, ust, ust], D_KURU, ic);
      B.yuz([A[2], Bq[2], Bq[3], A[3]], ust, D_KURU, ic);
      B.yuz([A[3], Bq[3], Bq[4], A[4]], [ust, ust, c, c], D_KURU, ic); B.yuz([A[4], Bq[4], Bq[5], A[5]], [c, c, dip, dip], D_KURU, ic);
    }
    B.yuz(S[0].slice(0, 6), c, D_KURU, S[Math.min(1, n)][6]); B.yuz(S[n].slice(0, 6), c, D_KURU, S[Math.max(0, n - 1)][6]);
    B.ince = eskiInce;
  };

  // ---- yapılar ----
  const evler = []; // makineler ve avlu öğeleri için
  const bayraklar = [];
  const yolaYakinKenar = (p, cx, cz, haric = null) => { // kapı: yola en yakın kenar; yol yoksa köy merkezine bakan kenar
    let en = -1, enD = Infinity, enIyi = -1, enDot = -Infinity;
    for (let i = 0; i < p.length; i++) {
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < 1.6 || haric?.includes(i)) continue;
      const nx = -(bz - az) / L, nz = (bx - ax) / L, mx = (ax + bx) / 2, mz = (az + bz) / 2;
      for (let dd = 2; dd <= 26; dd += 4) if (yolMu(mx + nx * dd, mz + nz * dd)) { if (dd < enD) { enD = dd; en = i; } break; }
      const dm = Math.hypot(girdi.x - mx, girdi.z - mz) || 1, dt = (nx * (girdi.x - mx) + nz * (girdi.z - mz)) / dm + L * 0.02;
      if (dt > enDot) { enDot = dt; enIyi = i; }
    }
    return en >= 0 ? en : enIyi >= 0 ? enIyi : 0;
  };
  const cerKod = (cer) => (cer === C.cerMavi ? PEN_CER.mavi : cer === C.cerAhsap ? PEN_CER.ahsap : cer === C.kepenkYesil ? PEN_CER.yesil : PEN_CER.beyaz);
  const pencereKur = (ax, az, tx, tz, s, y0, w, h, cer, kepenk, denizlik = true, stil = PEN_STIL.eski) => {
    if (!mobil) duvarUstu(ax, az, tx, tz, s - w / 2 - 0.07, s + w / 2 + 0.07, y0 - 0.07, y0 + h + 0.07, 0.025, T(cer, .82));
    { const e = B.ince; B.ince = false; duvarUstu(ax, az, tx, tz, s - w / 2, s + w / 2, y0, y0 + h, 0.04, yerelRenk(penOlcuKodu(w, h)), D.PEN + cerKod(cer) + 4 * stil); B.ince = e; }
    if (mobil && denizlik) duvarUstu(ax, az, tx, tz, s-w/2-.09, s+w/2+.09, y0-.1, y0, .055, C.beton);
    if (!mobil) {
      // Denizlik alnı, duvara düşen gölge ve üst söve.
      if (denizlik) {
        const a = s-w/2-.1, b = s+w/2+.1;
        duvarUstu(ax, az, tx, tz, a, b, y0-.19, y0-.08, .014, T(C.beton, .48));
        duvarUstu(ax, az, tx, tz, a, b, y0-.15, y0-.07, .14, C.beton, D_BETON);
        duvarUstu(ax, az, tx, tz, a, b, y0+h+.06, y0+h+.15, .046, C.beton, D_BETON);
      }
      const nx = -tz, nz = tx, P = (ss, y, o) => [ax + tx * ss + nx * o, y, az + tz * ss + nz * o];
      if (denizlik) B.yuz([P(s - w / 2 - 0.1, y0 - 0.07, 0.14), P(s + w / 2 + 0.1, y0 - 0.07, 0.14), P(s + w / 2 + 0.1, y0 - 0.07, 0.0), P(s - w / 2 - 0.1, y0 - 0.07, 0.0)], T(cer, 0.92), D_DUZ, [ax + tx * s, y0 - 5, az + tz * s]);
      if (kepenk) { duvarUstu(ax, az, tx, tz, s - w / 2 - 0.07 - w / 2, s - w / 2 - 0.07, y0, y0 + h, 0.035, kepenk, D_KEPENK); duvarUstu(ax, az, tx, tz, s + w / 2 + 0.07, s + w / 2 + 0.07 + w / 2, y0, y0 + h, 0.035, kepenk, D_KEPENK); }
    }
  };
  const anten = (x, y, z, r, az) => { // çanak anten: direk + güneye ve yukarı bakan çanak (Türksat yönü kabaca güney)
    const el = 0.62, dx = Math.sin(az) * Math.cos(el), dy = Math.sin(el), dz = Math.cos(az) * Math.cos(el);
    const e1x = Math.cos(az), e1z = -Math.sin(az), e2x = -dy * Math.sin(az), e2y = Math.cos(el), e2z = -dy * Math.cos(az);
    const my = y + 0.75, kos = [], arka = [];
    const n = mobil ? (zengin ? 7 : 5) : zengin ? 16 : 6, aC = zengin ? T(C.anten, 0.72) : C.anten;
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, c1 = Math.cos(t) * r, s1 = Math.sin(t) * r; kos.push([x + e1x * c1 + e2x * s1, my + e2y * s1, z + e1z * c1 + e2z * s1]); }
    const merkez = [x - dx * r * 0.25, my - dy * r * 0.25, z - dz * r * 0.25];
    for (let i = 0; i < n; i++) { B.yuz([merkez, kos[i], kos[(i + 1) % n]], aC, D_DUZ, [x - dx * 5, my - dy * 5, z - dz * 5]); arka.push(kos[i]); }
    B.yuz(arka, C.antenArka, D_DUZ, [x + dx * 5, my + dy * 5, z + dz * 5]);
    if (zengin && !mobil) cubuk(kos[Math.round(n * 0.75)], [x + dx * r * 0.95, my + dy * r * 0.95, z + dz * r * 0.95], 0.018, C.metal);
    const px = x - dx * 0.15, pz = z - dz * 0.15; // direk: iki çapraz ince yüz
    B.yuz([[px - 0.04, y, pz], [px + 0.04, y, pz], [px + 0.04, my, pz], [px - 0.04, my, pz]], C.metal, D_DUZ, [px, my, pz - 5]);
    B.yuz([[px, y, pz - 0.04], [px, y, pz + 0.04], [px, my, pz + 0.04], [px, my, pz - 0.04]], C.metal, D_DUZ, [px - 5, my, pz]);
  };
  const baca = (x, y, z, ux, uz, c, d, yuk = 0.9, sade = false) => {
    if (gercek) { // sıvalı ya da boyalı gövde, üstte dört ayaklı saç külah (Esnemez'deki bacalar)
      const g = d === D_TAS ? c : K2(C.tuglaR, C.baca, H(x, z, 27) < 0.55 ? 0.1 : 0.85), vx = -uz, vz = ux;
      const r = zengin ? 0.21 : 0.27; kutu(x, z, ux, uz, r, r, y - 0.25, y + yuk + 0.1, g, d === D_TAS ? D_TAS : D_SIVA); kutu(x, z, ux, uz, r + 0.05, r + 0.05, y + yuk + 0.1, y + yuk + 0.17, T(g, 0.85), D_BETON, true);
      if (sade) return;
      if (!mobil) for (const [u, v] of [[0.03 - r, 0.03 - r], [r - 0.03, 0.03 - r], [r - 0.03, r - 0.03], [0.03 - r, r - 0.03]]) inceCiz(() => kutu(x + ux * u + vx * v, z + uz * u + vz * v, ux, uz, 0.018, 0.018, y + yuk + 0.17, y + yuk + 0.4, C.siyah, D_DUZ));
      kutu(x, z, ux, uz, r + 0.09, r + 0.09, y + yuk + 0.4, y + yuk + 0.43, R('#4a4340'), D_DUZ, true);
      return;
    }
    kutu(x, z, ux, uz, 0.24, 0.24, y - 0.1, y + yuk, c, d);
    const vx = -uz, vz = ux, P = (u, v) => [x + ux * u + vx * v, y + yuk + 0.08, z + uz * u + vz * v];
    B.yuz([P(-0.31, -0.31), P(0.31, -0.31), P(0.31, 0.31), P(-0.31, 0.31)], C.bacaBas, D_DUZ, [x, y - 50, z]);
  };
  const soba = (x, y, z, ux, uz) => { // siyah soba borusu, ucu dirsekli
    kutu(x, z, ux, uz, 0.06, 0.06, y - 0.05, y + 1.05, C.siyah, D_DUZ);
    kutu(x + ux * 0.18, z + uz * 0.18, ux, uz, 0.22, 0.06, y + 0.95, y + 1.07, C.siyah, D_DUZ, true);
  };
  const tezekKubbe = (x, z, r, h) => {
    engelDaire(x, z, r * 0.95);
    const y = yer(x, z) - 0.12, c = T(C.tezek, 0.85 + 0.3 * H(x, z, 81));
    torna(x, y, z, mobil ? [[r, 0], [r * 0.92, h * 0.55], [r * 0.45, h * 0.9], [0, h]] : [[r, 0], [r * 1.02, h * 0.3], [r * 0.86, h * 0.65], [r * 0.45, h * 0.9], [0, h]], 6, c, D_TEZEK, H(z, x, 82) * 6);
  };
  // branda rengi: yedi ilçede güneşte solmuş (koy-hayati.js'teki yığınlarla aynı tonlar)
  const BR = zengin ? { beyaz: R('#a39f90'), mavi: R('#5d7488'), haki: R('#857a5a') } : { beyaz: T(C.brandaBeyaz, 0.9), mavi: K2(C.brandaMavi, C.griSiva, 0.2) };
  // gerçekçi ot yığını: yanları dik, tepesi yuvarlak, çevresi düzensiz (köşe başına oynar); branda tepeyi ve yanların bir kısmını örter
  const otKume = (x, y, z, ra, rb, ux, uz, h, branda = null) => {
    const n = mobil ? 8 : 14, PR = [[1.02, 0], [1.0, 0.34], [0.9, 0.66], [0.62, 0.9], [0.26, 1.0]], vx = -uz, vz = ux, c0 = T(K2(C.ot, R('#8f8160'), 0.55), 0.85 + 0.25 * H(x, z, 94)), S = [];
    for (let j = 0; j < PR.length; j++) { const a = []; for (let i = 0; i < n; i++) { const t = (i / n) * 6.2832, k = PR[j][0] * (0.88 + 0.26 * H(x + i * 1.7, z + j * 2.3, 95)), u = Math.cos(t) * ra * k, v = Math.sin(t) * rb * k; a.push([x + ux * u + vx * v, y + h * PR[j][1] * (0.93 + 0.14 * H(z + i * 1.3, x + j, 96)), z + uz * u + vz * v]); } S.push(a); }
    const ic = [x, y - 2, z], tepe = [x, y + h * 1.03, z];
    for (let j = 0; j < PR.length - 1; j++) for (let i = 0; i < n; i++) { const q = (i + 1) % n, br = branda && (j >= 2 || (j === 1 && H(x + i, z, 97) < 0.7)); B.yuz([S[j][i], S[j][q], S[j + 1][q], S[j + 1][i]], br ? branda : T(c0, 0.82 + 0.3 * H(x + i, z + j, 98)), br ? D_BRANDA : D_OT, ic); }
    for (let i = 0; i < n; i++) B.yuz([S[PR.length - 1][i], S[PR.length - 1][(i + 1) % n], tepe], branda ?? c0, branda ? D_BRANDA : D_OT, ic);
  };
  const otYigini = (x, z, r, h, branda) => {
    if (gercek) { engelDaire(x, z, r * 0.95); const a = H(x, z, 93) * 3.14; otKume(x, yer(x, z) - 0.15, z, r * 1.25, r * 0.85, Math.cos(a), Math.sin(a), h * 0.82, branda === 1 ? BR.beyaz : branda === 2 ? BR.mavi : null); return; }
    engelDaire(x, z, r * 0.95);
    const y = yer(x, z) - 0.15, c = T(K2(C.ot, C.ot2, H(x, z, 91)), 0.9 + 0.2 * H(z, x, 92));
    const bc = branda === 1 ? C.brandaBeyaz : branda === 2 ? C.brandaMavi : null;
    torna(x, y, z, [[r, 0], [r * 0.99, h * 0.3], [r * 0.86, h * 0.55], [r * 0.6, h * 0.78], [r * 0.3, h * 0.93], [0, h]], mobil ? 7 : 10, (j) => (bc && j >= 2 ? bc : c), (j) => (bc && j >= 2 ? D_BRANDA : D_OT), H(x, z, 93) * 6);
  };
  // beşik çatı (dikdörtgen üzerine, uzun eksen boyunca sırt); alınlıklar duvar renginde
  let D_CATI = D_SAC; // çizilen damın saçı: zenginEv eski damda paslıya çevirir
  const besikCati = (rc, y, sirt, c, alinlikC, alinlikD, sacak = 0.35, altYuz = true) => {
    const { cx, cz, ux, uz } = rc, a = rc.a + sacak, b = rc.b + sacak, vx = -uz, vz = ux;
    const P = (u, v, h) => [cx + ux * u + vx * v, y + h, cz + uz * u + vz * v], alt = [cx, y - 50, cz];
    B.yuz([P(-a, -b, -0.12), P(-a, 0, sirt), P(a, 0, sirt), P(a, -b, -0.12)], c, D_CATI, alt);
    B.yuz([P(a, b, -0.12), P(a, 0, sirt), P(-a, 0, sirt), P(-a, b, -0.12)], c, D_CATI, alt);
    if (altYuz && !mobil) { // saçak altı (alttan bakınca gök görünmesin)
      const g = T(c, 0.55), ust = [cx, y + 50, cz];
      B.yuz([P(-a, -b, -0.15), P(-a, 0, sirt - 0.03), P(a, 0, sirt - 0.03), P(a, -b, -0.15)], g, D_DUZ, ust);
      B.yuz([P(a, b, -0.15), P(a, 0, sirt - 0.03), P(-a, 0, sirt - 0.03), P(-a, b, -0.15)], g, D_DUZ, ust);
    }
    for (const s of [-1, 1]) B.yuz([P(s * rc.a, -rc.b, 0), P(s * rc.a, rc.b, 0), P(s * rc.a, 0, sirt - 0.1)], alinlikC, alinlikD, [cx, y, cz]);
  };
  // tek eğimli çatı: kısa eksen boyunca yüksek yandan (yon) alçak yana iner; yan alınlıklar ve yüksek yanın duvar şeridi duvar renginde
  const tekEgimCati = (rc, y, yuk, c, duvarC, duvarD, yon = 1, sacak = 0.35) => {
    const { cx, cz, ux, uz } = rc, a = rc.a + sacak, b = rc.b + sacak, vx = -uz, vz = ux;
    const P = (u, v, h) => [cx + ux * u + vx * v * yon, y + h, cz + uz * u + vz * v * yon], ic = [cx, y, cz];
    const hAt = (v) => yuk + ((v + b) / (2 * b)) * (-0.12 - yuk); // v = -b yüksek, +b alçak
    B.yuz([P(-a, -b, hAt(-b)), P(a, -b, hAt(-b)), P(a, b, hAt(b)), P(-a, b, hAt(b))], c, D_CATI, [cx, y - 50, cz]);
    if (!mobil) B.yuz([P(-a, -b, hAt(-b) - 0.04), P(a, -b, hAt(-b) - 0.04), P(a, b, hAt(b) - 0.04), P(-a, b, hAt(b) - 0.04)], T(c, 0.55), D_DUZ, [cx, y + 50, cz]);
    const hy = hAt(-rc.b), ha = hAt(rc.b);
    for (const s of [-1, 1]) B.yuz([P(s * rc.a, -rc.b, 0), P(s * rc.a, rc.b, 0), P(s * rc.a, rc.b, Math.max(0, ha)), P(s * rc.a, -rc.b, hy)].filter((q, i) => !(i === 2 && ha <= 0.01)), duvarC, duvarD, ic);
    B.yuz([P(-rc.a, -rc.b, 0), P(rc.a, -rc.b, 0), P(rc.a, -rc.b, hy), P(-rc.a, -rc.b, hy)], duvarC, duvarD, ic);
  };
  // kırma çatı: dört eğimli yüz (sırt uzun eksende), saçaklı
  const kirmaCati = (rc, y, sirt, c, sacak = 0.4) => {
    const { cx, cz, ux, uz } = rc, a = rc.a + sacak, b = rc.b + sacak, vx = -uz, vz = ux, r = Math.max(0, a - b);
    const P = (u, v, h) => [cx + ux * u + vx * v, y + h, cz + uz * u + vz * v], alt = [cx, y - 50, cz];
    B.yuz([P(-a, -b, -0.12), P(-r, 0, sirt), P(r, 0, sirt), P(a, -b, -0.12)].filter((q, i, A) => !(i === 2 && r < 0.01)), c, D_CATI, alt);
    B.yuz([P(a, b, -0.12), P(r, 0, sirt), P(-r, 0, sirt), P(-a, b, -0.12)].filter((q, i, A) => !(i === 2 && r < 0.01)), c, D_CATI, alt);
    B.yuz([P(a, -b, -0.12), P(r, 0, sirt), P(a, b, -0.12)], c, D_CATI, alt);
    B.yuz([P(-a, b, -0.12), P(-r, 0, sirt), P(-a, -b, -0.12)], c, D_CATI, alt);
    if (!mobil) { const g = T(c, 0.55); B.yuz([P(-a, -b, -0.15), P(a, -b, -0.15), P(a, b, -0.15), P(-a, b, -0.15)], g, D_DUZ, [cx, y + 50, cz]); }
  };
  // gerçekçi görünüm: saçak alnı (çatının kalınlığı) ve mahya kapakları
  const sacakAlni = (rc, y, sacak, c, kirma, sirt) => {
    const { cx, cz, ux, uz } = rc, a = rc.a + sacak, b = rc.b + sacak, vx = -uz, vz = ux, P = (u, v, h) => [cx + ux * u + vx * v, y + h, cz + uz * u + vz * v], ic = [cx, y, cz], al = T(c, 0.72);
    const serit = (A, Bq) => B.yuz([[A[0], A[1] - 0.17, A[2]], [Bq[0], Bq[1] - 0.17, Bq[2]], [Bq[0], Bq[1] + 0.015, Bq[2]], [A[0], A[1] + 0.015, A[2]]], al, D_DUZ, ic);
    const K = [P(-a, -b, -0.12), P(a, -b, -0.12), P(a, b, -0.12), P(-a, b, -0.12)];
    serit(K[0], K[1]); serit(K[2], K[3]);
    if (kirma) { serit(K[1], K[2]); serit(K[3], K[0]); } else for (const s of [-1, 1]) { serit(P(s * a, -b, -0.12), P(s * a, 0, sirt)); serit(P(s * a, 0, sirt), P(s * a, b, -0.12)); }
    if (mobil) return;
    const r = kirma ? Math.max(0, a - b) : a, kapak = (A, Bq) => { // ince üçgen kesitli şerit
      const dx = Bq[0] - A[0], dz = Bq[2] - A[2], L = Math.hypot(dx, dz) || 1, ox = (-dz / L) * 0.13, oz = (dx / L) * 0.13, alt = [(A[0] + Bq[0]) / 2, y - 50, (A[2] + Bq[2]) / 2];
      for (const s of [-1, 1]) B.yuz([[A[0], A[1] + 0.06, A[2]], [Bq[0], Bq[1] + 0.06, Bq[2]], [Bq[0] + ox * s, Bq[1] - 0.005, Bq[2] + oz * s], [A[0] + ox * s, A[1] - 0.005, A[2] + oz * s]], T(c, 0.88), D_DUZ, alt);
    };
    if (r > 0.05) kapak(P(-r, 0, sirt), P(r, 0, sirt));
    if (kirma) { kapak(P(-r, 0, sirt), K[0]); kapak(P(-r, 0, sirt), K[3]); kapak(P(r, 0, sirt), K[1]); kapak(P(r, 0, sirt), K[2]); }
  };
  // düz damın altından çıkan ahşap mertek uçları (uzun kenarlarda)
  const mertekler = (p, y) => {
    for (let i = 0; i < p.length; i++) {
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < 4) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx;
      for (let s = 0.45; s < L - 0.2; s += 0.95) { // görünen üç yüz: uç ve iki yan
        const o = 0.14 + 0.14 * H(ax + s, az, 28), c = T(C.cerAhsap, 0.7 + 0.5 * H(az + s, ax, 29)), P = (ss, yy, oo) => [ax + tx * ss + nx * oo, yy, az + tz * ss + nz * oo], ic = [ax + tx * s, y - 0.1, az + tz * s];
        B.yuz([P(s - 0.06, y - 0.22, o), P(s + 0.06, y - 0.22, o), P(s + 0.06, y - 0.08, o), P(s - 0.06, y - 0.08, o)], c, D_DUZ, ic);
        for (const q of [-0.06, 0.06]) B.yuz([P(s + q, y - 0.22, 0), P(s + q, y - 0.22, o), P(s + q, y - 0.08, o), P(s + q, y - 0.08, 0)], T(c, 0.75), D_DUZ, ic);
      }
    }
  };
  // düz toprak dam: dışa hafif taşan döşeme, kenarı kalkık (ortası 8 cm çukur)
  const toprakDam = (p, cx, cz, alan, y, c, sacKenar = null) => { // sacKenar: kenarı saçla çevrili damda sacın rengi
    const s = 1 + 0.16 / Math.max(2, Math.sqrt(alan)), pd = olcekle(p, cx, cz, s);
    duvarlar(pd, y - 0.08, y + 0.3, sacKenar ?? T(c, 0.92), sacKenar ? D_DUZ : D_TOPRAK, sacKenar ? 1 : 0.8);
    if (mobil) { B.yatay(pd, y + 0.3, c, D_TOPRAK); return; }
    const pi = olcekle(p, cx, cz, 1 - 0.45 / Math.max(2, Math.sqrt(alan)));
    for (let i = 0; i < pd.length; i++) { const j = (i + 1) % pd.length; B.yuz([[pd[i][0], y + 0.3, pd[i][1]], [pd[j][0], y + 0.3, pd[j][1]], [pi[j][0], y + 0.3, pi[j][1]], [pi[i][0], y + 0.3, pi[i][1]]], T(C.damKenar, 0.95 + 0.1 * H(cx, cz, 5)), D_TOPRAK, [cx, y - 50, cz]); }
    for (let i = 0; i < pi.length; i++) { const j = (i + 1) % pi.length; B.yuz([[pi[j][0], y + 0.22, pi[j][1]], [pi[i][0], y + 0.22, pi[i][1]], [pi[i][0], y + 0.3, pi[i][1]], [pi[j][0], y + 0.3, pi[j][1]]], T(c, 0.85), D_TOPRAK, null); }
    B.yatay(pi, y + 0.22, c, D_TOPRAK);
  };

  // ---- ilçe köylerinin evleri (Doğubayazıt dışı): verisi boş olan eve tohumlu çeşit; veride ya da "Evini düzenle"de verilen alan üstündür ----
  // Köşeler [x, z, kaynak]: kaynak, o köşeden çıkan kenarın tabandaki sırası; −1 = iki bölüm arasındaki iç kenar.
  const US = zengin ? koyUslubu(girdi.uslup, (s) => H(girdi.x, girdi.z, 300 + s), secenek.ilce ?? ILCE) : null;
  const seciliEv = new Map(); // 24 m'lik kova → [x, z, görünüş, taşlı mı, taşlı komşu sayısı]: komşusunun aynısı çıkan ev yeniden seçilir
  const TASLI = new Set(['tas', 'camur', 'taskerpic']);
  const alanBul = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length]; a += P[i][0] * q[1] - q[0] * P[i][1]; } return Math.abs(a) / 2; };
  const enDar = (P) => { const q = enKucukDikdortgen(P); return q ? Math.min(q.a, q.b) * 2 : 0; };
  const duzKes = (P, nx, nz, c) => { // dışbükey tabanı n·p = c doğrusuyla ikiye böler
    const A = [], Z = [];
    for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length], a = p[0] * nx + p[1] * nz - c, b = q[0] * nx + q[1] * nz - c;
      (a < 0 ? A : Z).push(p);
      if (a < 0 !== b < 0) { const t = a / (a - b), x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t; (a < 0 ? A : Z).push([x, z, -1]); (a < 0 ? Z : A).push([x, z, p[2]]); }
    }
    return A.length > 2 && Z.length > 2 ? [A, Z] : null;
  };
  const koseKes = (P) => { // L, T biçimli taban: içe dönük köşeden duvarı uzatıp en büyük düzgün gövdeyi ayırır
    const n = P.length; let en = null;
    for (let i = 0; i < n; i++) {
      const A = P[(i + n - 1) % n], V = P[i], K = P[(i + 1) % n], e1 = [V[0] - A[0], V[1] - A[1]], e2 = [K[0] - V[0], K[1] - V[1]], L1 = Math.hypot(...e1), L2 = Math.hypot(...e2);
      if (L1 < 0.8 || L2 < 0.8 || (e1[0] * e2[1] - e1[1] * e2[0]) / (L1 * L2) < 0.5) continue;
      for (const [dx, dz] of [[e1[0] / L1, e1[1] / L1], [-e2[0] / L2, -e2[1] / L2]]) {
        let t = Infinity, j = -1;
        for (let k = 0; k < n; k++) {
          if (k === i || k === (i + n - 1) % n) continue;
          const [ax, az] = P[k], [bx, bz] = P[(k + 1) % n], ex = bx - ax, ez = bz - az, pay = dx * ez - dz * ex; if (Math.abs(pay) < 1e-6) continue;
          const s = ((ax - V[0]) * ez - (az - V[1]) * ex) / pay, w = ((ax - V[0]) * dz - (az - V[1]) * dx) / pay; if (s > 0.3 && s < t && w >= -1e-6 && w <= 1 + 1e-6) { t = s; j = k; }
        }
        if (j < 0) continue;
        const Q = [V[0] + dx * t, V[1] + dz * t], b1 = [V], b2 = [[Q[0], Q[1], P[j][2]]];
        for (let k = (i + 1) % n; ; k = (k + 1) % n) { b1.push(P[k]); if (k === j) break; }
        b1.push([Q[0], Q[1], -1]);
        for (let k = (j + 1) % n; k !== i; k = (k + 1) % n) b2.push(P[k]);
        b2.push([V[0], V[1], -1]);
        const a1 = alanBul(b1), a2 = alanBul(b2); if (Math.min(a1, a2) < 9 || enDar(b1) < 2.2 || enDar(b2) < 2.2) continue;
        const [B1, B2, buyuk] = a1 > a2 ? [b1, b2, a1] : [b2, b1, a2], rq = enKucukDikdortgen(B1), puan = rq ? (buyuk * buyuk) / rq.A : 0;
        if (!en || puan > en.puan) en = { puan, B: [B1, B2] };
      }
    }
    return en?.B ?? null;
  };
  const cubuk = (A, Z, r, c, d = D_DUZ, yuz = 3) => { // iki nokta arasında ince çubuk (boruda altı yüz)
    const dx = Z[0] - A[0], dy = Z[1] - A[1], dz = Z[2] - A[2], L = Math.hypot(dx, dy, dz) || 1, yx = Math.abs(dy) / L > 0.9 ? 1 : 0, yy = 1 - yx; // iki dik eksen
    let ux = (dy * 0 - dz * yy) / L, uy = (dz * yx - dx * 0) / L, uz = (dx * yy - dy * yx) / L; const U = Math.hypot(ux, uy, uz) || 1; ux /= U; uy /= U; uz /= U;
    const vx = (dy * uz - dz * uy) / L, vy = (dz * ux - dx * uz) / L, vz = (dx * uy - dy * ux) / L, ic = [(A[0] + Z[0]) / 2, (A[1] + Z[1]) / 2, (A[2] + Z[2]) / 2];
    const N = Array.from({ length: yuz }, (_, i) => { const a = (i * 6.2832) / yuz + 0.5, c1 = Math.cos(a) * r, s1 = Math.sin(a) * r; return [ux * c1 + vx * s1, uy * c1 + vy * s1, uz * c1 + vz * s1]; }), P = (q, o) => [q[0] + o[0], q[1] + o[1], q[2] + o[2]];
    for (let i = 0; i < yuz; i++) { const j = (i + 1) % yuz; B.yuz([P(A, N[i]), P(Z, N[i]), P(Z, N[j]), P(A, N[j])], c, d, ic); }
  };
  const kenarDuvar = (a, b, y0, y1, c, d, kir = 0.8) => { const ca = T(K2(c, C.toz, 0.25), kir); B.yuz([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], kir < 1 ? [ca, ca, c, c] : c, d); };
  // sokaktaki öbür evlerle aynı gerçekçi ton (yukarıdaki eski yolda da bu dönüşüm var)
  const tonla = (c, d) => { const g = c[0] * 0.3 + c[1] * 0.5 + c[2] * 0.2; return d === D_TAS ? T(K2(c, R('#8b7b69'), 0.3), 1.12) : d === D_BRIKET ? T(K2(c, R('#a49a8a'), 0.5), 1.08) : K2(c, [g * 1.06, g, g * 0.9], d === D_SIVA ? 0.36 : 0.2); };
  const sacTonla = (c) => {
    if (c[0] > c[1] && c[2] > c[1]) c = [c[0], c[1], c[1] * 0.9]; // uyduda mora kayık okunan solmuş bordo
    const g = c[0] * 0.3 + c[1] * 0.5 + c[2] * 0.2, M = Math.max(...c), f = (M - Math.min(...c)) || 1e-9;
    if (c[0] < c[1] && c[0] < c[2] && Math.min(c[1], c[2]) - c[0] > 0.55 * f) c = K2(c, [g * 0.97, g, g * 1.02], 0.72); // uyduda turkuaz okunan dam gerçekte gri saç
    else if (c[1] === M && f > 0.2 * M) c = K2(c, [g * 0.98, g, g * 0.97], 0.45); // çimen yeşili → yeşilimsi gri
    c = T(K2(c, [g, g, g], 0.16), 0.92); return c[0] > c[2] * 1.8 ? [c[0] * 0.95, c[1] * 1.12, c[2] * 0.6] : c;
  };
  const DUVAR_D = { tas: D_TAS, briket: D_BRIKET, siva: D_SIVA, badana: D_SIVA, kerpic: D_KERPIC, tugla: D_TUGLA, camur: D_CAMUR, taskerpic: D_KERPIC, onsiva: D_SIVA, yarimsiva: D_SIVA };
  const CATI_AD = { gabled: 'besik', hipped: 'kirma', pyramidal: 'kirma', equal_hipped: 'kirma', shed: 'tek', flat: 'dam' };
  // evi kurar; kapı kenarının tabandaki sırasını döndürür
  const zenginEv = (b, p, alan, cx, cz, rc, dik, ahir, temelUst, alt, yMax) => {
    const h = (s) => H(cx, cz, 200 + s), oz = (s) => H(cz, cx, 260 + s), dolu = (b.dolu = []);
    // --- çatı: veride varsa o; yoksa köyün düz dam payına göre ---
    const uydu = b.cati != null, kat = Math.max(1, Math.min(3, Math.round(b.kat ?? (!ahir && alan > 85 && alan < 260 && h(2) < 0.015 ? 2 : 1)))); // köyde iki katlı ev çok seyrek (Harun, 2026-12-27; önce %13'tü)
    let cati = CATI_AD[b.cati] ?? null;
    if (!cati) { const kose = p.length > 4 && !dik; cati = !rc || h(1) < US.duz + (ahir ? 0.08 : -0.03) - (kat > 1 ? 0.2 : 0) || (alan > 330 && (kose || rc.b > 8)) ? 'dam' : !ahir && alan < 40 && h(6) < 0.3 ? 'tek' : h(3) < US.kirma * (ahir ? 0.65 : 0.95) * (rc.a / rc.b < 1.35 ? 1.35 : 0.9) ? 'kirma' : 'besik'; }
    if (!rc) cati = 'dam';
    const sacHex = b.catiRenk ?? paydanSec(US.sac, h(4))[0], grup = ahir ? 'ahir' : cati === 'dam' ? 'eski' : sacGrubu(sacHex);
    // betonarme düz dam: uyduda açık gri okunan dam ya da iki katlı evin düz damı
    const betonDam = cati === 'dam' && !ahir && (b.catiRenk ? (() => { const q = R(b.catiRenk), M = Math.max(...q), m = Math.min(...q); return M > 0.3 && (M - m) / M < 0.16; })() : kat > 1 && h(5) < 0.7);
    // --- duvar: grubun dağılımından; en yakın komşular aynıysa yeniden ---
    let duvar = b.duvar && DUVAR_D[b.duvar] !== undefined ? b.duvar : null, renk = b.duvarRenk ?? null, tek = ''; const kx = Math.floor(cx / 24), kz = Math.floor(cz / 24);
    const komsu = []; for (let a = kx - 1; a <= kx + 1; a++) for (let c = kz - 1; c <= kz + 1; c++) for (const s of seciliEv.get(a * 65536 + c) ?? []) if (Math.hypot(s[0] - cx, s[1] - cz) < 26) komsu.push(s);
    const tasK = komsu.filter((s) => s[3]); // çıplak taşlı komşular; yan yana üç taş ev gelmesin, ikisi de az olsun
    if (!duvar) {
      let L = US[betonDam || (kat > 1 && grup === 'eski') ? 'yeni' : grup]; if (tasK.length > 1 || tasK.some((s) => s[4] > 0) || (tasK.length && h(9) < 0.65)) L = L.filter((q) => !TASLI.has(q[0]));
      for (let q = 0; q < 4; q++) { [duvar, renk] = paydanSec(L, h(10 + q)); tek = duvar + renk; if (!komsu.some((s) => s[2] === tek)) break; }
    }
    { const an = kx * 65536 + kz, t = TASLI.has(duvar); let L = seciliEv.get(an); if (!L) seciliEv.set(an, (L = [])); if (t) for (const s of tasK) s[4]++; L.push([cx, cz, tek, t, t ? tasK.length : 0]); }
    const tas = tonla(T(K2(R('#57504a'), R('#8f826e'), 0.15 + 0.55 * US.tasTon + 0.25 * (h(15) - 0.5)), 0.92 + 0.16 * h(16)), D_TAS), parlak = 0.93 + 0.13 * h(17);
    const dD = DUVAR_D[duvar], dC = tonla(T(renk ? (dD === D_TAS && !b.duvarRenk ? K2(R(renk), R(US.tasTon > 0.5 ? '#8f826e' : '#5b544d'), 0.3) : R(renk)) : (DUVAR_TUR[duvar]?.c ?? C.griSiva), parlak), dD);
    const yan = duvar === 'onsiva' ? { c: tas, d: D_TAS } : duvar === 'yarimsiva' ? (h(18) < 0.72 ? { c: tonla(C.briket, D_BRIKET), d: D_BRIKET } : { c: tonla(T(C.tuglaR, 0.95), D_TUGLA), d: D_TUGLA }) : { c: dC, d: dD };
    const altTas = duvar === 'taskerpic' ? 0.75 + 0.5 * h(19) : 0, yeniEv = grup === 'yeni' || betonDam || kat > 1, kusak = h(23) < 0.2 ? 0.7 + 0.35 * h(29) : 0;
    const katY = ahir ? 2.25 + 0.3 * h(20) : yeniEv ? 2.75 + 0.15 * h(20) : 2.5 + 0.25 * h(20), ust = temelUst + kat * katY + (kat - 1) * 0.25;
    const sacC = sacTonla(T(R(sacHex), b.catiRenk ? 0.92 + 0.16 * h(21) : 0.88 + 0.22 * h(21))), damC = T(b.cati === 'flat' && b.catiRenk ? ((q) => K2(q, C.dam, q[0] < q[1] || q[0] < q[2] ? 0.75 : 0.35))(R(b.catiRenk)) : C.dam, 0.9 + 0.18 * h(22)), pasli = kat === 1 && cati !== 'dam' && h(7) < US.pas * (ahir ? 1.3 : 1); // uydudaki dam rengi gölge ve ot yüzünden yeşile, maviye kayık: toprağa yaklaştırılır
    // --- bölümler: L, T tabanda ayrılan kol; uzun ya da geniş düz damlı yapıda bitişik oda / ahır bölümü ---
    const P0 = p.map((q, i) => [q[0], q[1], i]); let bol = [P0];
    for (let q = 0, S = mobil ? 1 : 2; q < S; q++) { // en büyük bölümü yeniden dene
      const M = bol[0], mr = enKucukDikdortgen(M); if (!mr) break; const icbukey = alanBul(M) / mr.A < 0.9 && M.length > 4;
      let y = icbukey ? koseKes(M) : null;
      if (!y && !icbukey && cati === 'dam' && M.length === 4 && kat === 1 && (mr.a / mr.b > 1.65 ? mr.a > 5.2 : alanBul(M) > 150) && h(24 + q) < 0.72) { const o = (0.18 + 0.3 * h(26 + q)) * (h(28 + q) < 0.5 ? 1 : -1) * mr.a; y = duzKes(M, mr.ux, mr.uz, mr.cx * mr.ux + mr.cz * mr.uz + o); if (y && Math.min(alanBul(y[0]), alanBul(y[1])) < 9) y = null; }
      if (!y) break;
      y.sort((a, c) => alanBul(c) - alanBul(a)); bol = [y[0], ...bol.slice(1), y[1]]; bol.sort((a, c) => alanBul(c) - alanBul(a));
    }
    const kapiSec = (P) => { // yola bakan kenar; orada yer çok alçaktaysa (yamaç) kapı yokuşun üst yanına açılır
      const ic = P.map((q, i) => (q[2] < 0 ? i : -1)).filter((i) => i >= 0), n = P.length, fark = (i) => { const a = P[i], c = P[(i + 1) % n], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return L < 2.2 ? 99 : temelUst - yer((a[0] + c[0]) / 2 - ((c[1] - a[1]) / L) * 1.2, (a[1] + c[1]) / 2 + ((c[0] - a[0]) / L) * 1.2); };
      let j = yolaYakinKenar(P, cx, cz, ic); if (P[j][2] < 0) j = P.findIndex((q) => q[2] >= 0);
      if (fark(j) > 1.2) for (let i = 0; i < n; i++) if (P[i][2] >= 0 && fark(i) < fark(j) - 0.3) j = i;
      return j;
    };
    const BL = bol.map((P, i) => {
      const q = enKucukDikdortgen(P), ana = i === 0, al = alanBul(P), ek = ana ? null : !ahir && al > 22 && oz(i) < 0.55 ? 'ahir' : 'oda';
      const dus = ana ? 0 : cati === 'dam' ? 0.22 + 0.4 * oz(3 + i) : 0.55 + 0.2 * oz(3 + i), u = ana ? ust : Math.max(temelUst + 2.1, temelUst + katY - dus);
      const m = ana ? { on: { c: dC, d: dD }, yan, alt: altTas } : ek === 'ahir' ? (oz(6 + i) < 0.6 ? { on: { c: tas, d: D_TAS }, yan: { c: tas, d: D_TAS }, alt: 0 } : { on: { c: tonla(C.briket, D_BRIKET), d: D_BRIKET }, yan: { c: tonla(C.briket, D_BRIKET), d: D_BRIKET }, alt: 0 }) : oz(6 + i) < 0.55 ? { on: { c: T(dC, 0.94), d: dD }, yan, alt: altTas } : { on: yan, yan, alt: 0 };
      return { P, rc: q, ana, ek, alan: al, ust: u, m };
    });
    const A = BL[0], kj = kapiSec(A.P), kapiK = Math.max(0, A.P[kj][2]), kL = [A.P[kj], A.P[(kj + 1) % A.P.length]], kl = Math.hypot(kL[1][0] - kL[0][0], kL[1][1] - kL[0][1]) || 1, onX = -(kL[1][1] - kL[0][1]) / kl, onZ = (kL[1][0] - kL[0][0]) / kl;
    // --- duvarlar ---
    const temelC = yeniEv ? T(C.beton, 0.62 + 0.1 * h(30)) : T(C.temel, 0.92 + 0.15 * h(30)), temelD = yeniEv ? D_BETON : D_TAS;
    for (const S of BL) {
      const enAlt = Math.min(...BL.map((q) => q.ust));
      for (let i = 0; i < S.P.length; i++) {
        const a = S.P[i], c = S.P[(i + 1) % S.P.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 0.05) continue;
        if (a[2] < 0) { if (S.ust > enAlt + 0.05) kenarDuvar(a, c, enAlt - 0.1, S.ust, S.m.yan.c, S.m.yan.d, 1); continue; }
        const on = (-(c[1] - a[1]) * onX + (c[0] - a[0]) * onZ) / L > 0.7, m = on ? S.m.on : S.m.yan;
        if (m.d === D_TAS && !yeniEv) kenarDuvar(a, c, alt, S.ust, m.c, m.d); // taş ev: temel gövdeyle aynı örgü
        else if (S.m.alt && m.d === D_KERPIC) { kenarDuvar(a, c, alt, temelUst + S.m.alt, tas, D_TAS); kenarDuvar(a, c, temelUst + S.m.alt, S.ust, m.c, m.d, 1); }
        else {
          kenarDuvar(a, c, alt, temelUst, temelC, temelD); const ky = kusak && m.d === D_SIVA ? temelUst + kusak : temelUst; // boyalı evin bir kısmında dipte koyu boya kuşağı
          if (ky > temelUst) kenarDuvar(a, c, temelUst, ky, T(m.c, 0.62), m.d);
          kenarDuvar(a, c, ky, S.ust, m.c, m.d, ky > temelUst ? 1 : 0.8);
        }
      }
    }
    for (let kk = 1; kk < kat; kk++) duvarlar(olcekle(A.P, A.rc?.cx ?? cx, A.rc?.cz ?? cz, 1 + 0.05 / Math.sqrt(A.alan)), temelUst + kk * (katY + 0.25) - 0.25, temelUst + kk * (katY + 0.25) - 0.03, C.beton, D_BETON, 1);
    // --- çatılar ---
    say('cati');
    let sirtY = ust + 0.3, anaTur = cati; D_CATI = pasli ? D_SACPAS : D_SAC; const sacKenar = !betonDam && !mobil && h(32) < 0.3, merkezi = (P) => P.reduce((s, q) => [s[0] + q[0] / P.length, s[1] + q[1] / P.length], [0, 0]);
    for (const S of BL) {
      const [mx, mz] = merkezi(S.P), { c: wC, d: wD } = S.m.yan, q = S.rc;
      if (cati === 'dam' || !q || S.alan / q.A < 0.62) {
        if (betonDam && S.ana) { const pd = olcekle(S.P, mx, mz, 1 + 0.5 / Math.max(2, Math.sqrt(S.alan))), y = S.ust; duvarlar(pd, y - 0.02, y + 0.17, T(C.beton, 0.8), D_BETON, 1); if (!mobil) B.yatay(pd, y - 0.02, T(C.beton, 0.55), D_BETON, false); B.yatay(pd, y + 0.17, b.catiRenk ? damC : T(C.beton, 0.7), D_BETON); }
        else { toprakDam(S.P, mx, mz, S.alan, S.ust, S.ana || cati === 'dam' ? T(damC, S.ana ? 1 : 0.94) : C.dam, sacKenar ? K2(C.galvaniz, R('#7d6a58'), 0.5 * h(33)) : null); if (!mobil && !b.kat && (wD === D_TAS || wD === D_KERPIC || wD === D_CAMUR) && S.ana) inceCiz(() => mertekler(S.P, S.ust)); }
        continue;
      }
      if (S.ana) {
        const dolmaz = S.alan / q.A < 0.85; // eğri taban: çatı en küçük dikdörtgene oturur, alınlık boşta kalmasın
        const tur = (anaTur = cati === 'besik' && dolmaz ? 'kirma' : cati);
        if (tur === 'besik') { const s = Math.min(1.8, 0.35 + q.b * (0.14 + 0.06 * h(34))); besikCati(q, S.ust, s, sacC, wC, wD); sirtY = S.ust + s; inceCiz(() => sacakAlni(q, S.ust, 0.35, sacC, false, s)); }
        else if (tur === 'kirma') { const s = Math.min(2.0, 0.4 + q.b * (0.19 + 0.06 * h(34))); kirmaCati(q, S.ust, s, sacC); sirtY = S.ust + s; inceCiz(() => sacakAlni(q, S.ust, 0.4, sacC, true, s)); }
        else { const s = Math.min(1.5, 0.28 + q.b * 0.15), yon = onX * -q.uz + onZ * q.ux > 0 ? -1 : 1; tekEgimCati(q, S.ust, s, sacC, wC, wD, yon); sirtY = S.ust + s; }
        continue;
      }
      // kol: gövdeye dayalı tek eğim (kısa ekseni gövdeye bakıyorsa) ya da sırtı gövdeye giren alçak beşik; üstü gövdenin saçağını geçmez
      const pay = Math.max(0.2, ust - S.ust - 0.12), gx = A.rc.cx - q.cx, gz = A.rc.cz - q.cz, G = Math.hypot(gx, gz) || 1, dk = (gx * -q.uz + gz * q.ux) / G, kc = uydu ? T(sacC, 0.95) : K2(sacC, sacTonla(C.galvaniz), 0.4);
      if (Math.abs(dk) > 0.7) tekEgimCati(q, S.ust, Math.min(pay, 0.25 + q.b * 0.14), kc, wC, wD, dk > 0 ? -1 : 1, 0.25); else besikCati(q, S.ust, Math.min(pay, 0.2 + q.b * 0.16), kc, wC, wD, 0.25);
    }
    D_CATI = D_SAC;
    // --- kapı, pencere ---
    say('pencere'); B.ince = true;
    const cerC = h(40) < (yeniEv ? 0.68 : 0.52) ? C.cerBeyaz : h(40) < (yeniEv ? 0.88 : 0.85) ? C.cerAhsap : C.cerMavi; // beyaz ~55, ahşap ~30, mavi ~15 (iletisim/ilce-ev-kaynak.md)
    const adimM = 2.35 + 0.95 * h(41), pw = yeniEv ? [1.0, 1.1, 1.2, 1.4][Math.floor(h(42) * 4)] : [0.7, 0.8, 0.9, 1.0][Math.floor(h(42) * 4)], ph = yeniEv ? 1.0 + 0.2 * h(43) : 0.8 + 0.25 * h(43), stil = yeniEv ? PEN_STIL.yeni : PEN_STIL.eski;
    const kepenk = !yeniEv && h(44) < 0.16 ? (h(45) < 0.5 ? C.kepenkYesil : C.kepenkAhsap) : null, saksi = !ahir && !mobil && h(46) < 0.2;
    let sundurma = null;
    for (const S of BL) for (let i = 0; i < S.P.length; i++) {
      const [ax, az, kay] = S.P[i], [bx, bz] = S.P[(i + 1) % S.P.length], L = Math.hypot(bx - ax, bz - az); if (kay < 0 || L < 2) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx, ahirM = ahir || S.ek === 'ahir', kapida = S.ana && i === kj, on = nx * onX + nz * onZ > 0.7, hk = H(ax + bx, az + bz, 47), P = (ss, y, o) => [ax + tx * ss + nx * o, y, az + tz * ss + nz * o];
      const cephe = !ahirM && L >= 4 && (kapida || on || [2, 5, 8, 12, 16].some((d) => yolMu((ax + bx) / 2 + nx * d, (az + bz) / 2 + nz * d)));
      if (cephe && S.ana) { duvarUstu(ax, az, tx, tz, 0, L, S.ust - 0.13, S.ust, 0.025, T(S.m.yan.c, 0.5), S.m.yan.d); if (yeniEv || (on ? S.m.on : S.m.yan).d === D_SIVA) duvarUstu(ax, az, tx, tz, 0, L, temelUst, temelUst + 0.09, 0.025, T(C.beton, 0.8), D_BETON); }
      // bodrum: yokuş aşağı duvarda yer yüksekse alt katın ahır pencereleri
      const yOrta = yer((ax + bx) / 2 + nx, (az + bz) / 2 + nz); if (!mobil && temelUst - yOrta > 2.4 && L > 4) for (let k = 0, m = Math.min(3, Math.floor(L / 4)); k < m; k++) pencereKur(ax, az, tx, tz, (L * (k + 0.5)) / m, temelUst - 0.95, 0.6, 0.42, C.cerAhsap, null, true, PEN_STIL.ahir);
      const ekKapi = !S.ana && on && L > 2.4, n = cephe ? Math.min(6, Math.max(kapida ? (L > 5.4 ? 3 : 2) : L > 4.6 ? 2 : 1, Math.floor(L / adimM))) : kapida ? (ahirM ? 1 + Math.floor(L / 4.5) : L > 3.6 ? 2 : 1) : ekKapi ? (L > 4.6 ? 2 : 1) : mobil ? 0 : ahirM ? (L > 9 ? Math.min(4, Math.floor(L / 6)) : hk < 0.45 && L > 4.5 ? 1 : 0) : L > 9 ? Math.min(4, Math.floor(L / 4.5)) : L > 3.2 && hk < (kat > 1 ? 0.8 : L > 5 ? 0.72 : 0.5) ? (L > 6.5 ? 2 : 1) : 0;
      const kapiN = kapida || ekKapi ? Math.min(n - 1, Math.max(0, Math.floor(n * (0.25 + 0.55 * hk)))) : -1;
      for (let k = 0; k < n; k++) {
        const s = Math.min(L - 0.75, Math.max(0.75, (L * (k + 0.5)) / n + (kapiN >= 0 && k !== kapiN && n > 1 ? (H(ax + k, az, 48) - 0.5) * 0.35 : 0)));
        if (k !== kapiN) {
          if (ahirM) { pencereKur(ax, az, tx, tz, s, temelUst + 1.45, 0.55, 0.38, C.cerAhsap, null, true, PEN_STIL.ahir); continue; }
          const gen = Math.min(pw, (L / n) * 0.55), yuk = Math.min(ph, S.ust - temelUst - 1.2);
          for (let kk = 0; kk < (S.ana ? kat : 1); kk++) {
            const y0 = temelUst + 0.95 + kk * (katY + 0.25); pencereKur(ax, az, tx, tz, s, y0, cephe ? gen : gen * 0.8, cephe ? yuk : yuk * 0.85, cerC, cephe && kk === 0 ? kepenk : null, cephe, stil);
            if (saksi && cephe && kk === 0 && H(ax + k, bz, 49) < 0.75) for (const o of gen > 0.85 ? [-0.24, 0.2] : [0.02]) { const [sx, , sz] = P(s + o, 0, 0.1), cicek = H(sx, sz, 50); kutu(sx, sz, tx, tz, 0.08, 0.055, y0 - 0.07, y0 + 0.07, T(C.tuglaR, 0.9), D_DUZ); kutu(sx, sz, tx, tz, 0.1, 0.075, y0 + 0.07, y0 + 0.2, cicek < 0.45 ? R('#4d6b35') : cicek < 0.75 ? R('#a83a3f') : R('#c06a86'), D_OT); } // pencere önü saksı
          }
          continue;
        }
        const w = ahirM ? 1.02 : h(31) < 0.5 ? 0.42 : 0.48, kTur = ahirM ? KAPI_TUR.ahir : [KAPI_TUR.ahsap, KAPI_TUR.metal, cerC === C.cerMavi ? KAPI_TUR.kahve : KAPI_TUR.mavi, KAPI_TUR.yesil, KAPI_TUR.kahve][Math.floor((yeniEv ? 0.2 + 0.8 * h(51) : h(51)) * 4.999)], kc = [C.kapiAhsap, C.kapiMetal, C.kapiMavi, C.kapiAhsap, C.kapiMetal, C.kapiMetal, R('#3f5a49'), R('#5c3d33')][kTur] ?? C.kapiAhsap;
        const ks = Math.min(L - w - 0.1, Math.max(w + 0.1, s)), kh = Math.min(h(35) < 0.5 ? 1.9 : 1.96, S.ust - temelUst - 0.12);
        if (!mobil) duvarUstu(ax, az, tx, tz, ks - w - 0.06, ks + w + 0.06, temelUst, temelUst + kh + 0.06, 0.02, T(kc, 0.75));
        B.ince = false; duvarUstu(ax, az, tx, tz, ks - w, ks + w, temelUst, temelUst + kh, 0.035, yerelRenk(kapiOlcuKodu(2 * w, kh)), D.KAPI + kTur); B.ince = true;
        const yk = yer(ax + tx * ks + nx * 1.2, az + tz * ks + nz * 1.2), fark = temelUst - yk;
        if (kapida) {
          b.kapi = { x: ax + tx * ks, z: az + tz * ks, nx, nz, y: temelUst, w: 2 * w };
          // sundurma (hayat): kapı önünde direkli saçak; yer yüksekse altında taş set
          if (!ahir && !mobil && L > 4.2 && h(52) < 0.27 && fark > -0.1 && fark < 1.1) {
            const der = 1.5 + 0.5 * h(53), s0 = h(54) < 0.4 ? 0.1 : Math.max(0.1, ks - 1.7 - 0.8 * h(55)), s1 = h(54) < 0.4 ? L - 0.1 : Math.min(L - 0.1, ks + 1.7 + 0.8 * h(56));
            let bos = s1 - s0 > 2.6; for (let q = 0; q <= 6 && bos; q++) for (const o of [0.6, der + 0.7]) { const [x, , z] = P(s0 + ((s1 - s0) * q) / 6, 0, o); if (yolMu(x, z) || binaMi(x, z) || Math.abs(yer(x, z) - yk) > 0.9) bos = false; }
            if (bos) sundurma = { P, tx, tz, nx, nz, der, s0, s1, y0: temelUst, y1: Math.min(S.ust - 0.1, temelUst + 2.55), yk, set: fark > 0.28 }, b.sundurma = der;
          }
        }
        if (sundurma && kapida) { // set ve direkler
          const { der, s0, s1, y1 } = sundurma, yu = y1 - 0.32, [ox, , oz2] = P((s0 + s1) / 2, 0, der / 2), sc = h(57) < 0.6 ? sacTonla(C.galvaniz) : cati === 'dam' ? sacTonla(R('#8f8174')) : sacC, m = Math.max(2, Math.round((s1 - s0) / 2.4) + 1);
          if (sundurma.set) kutu(ox, oz2, tx, tz, (s1 - s0) / 2, der / 2, yk - 0.5, temelUst - 0.04, T(C.beton, 0.72), D_BETON);
          for (let q = 0; q < m; q++) { const sd = s0 + 0.12 + ((s1 - s0 - 0.24) * q) / (m - 1), [x, , z] = P(sd, 0, der - 0.12), y = sundurma.set ? temelUst - 0.1 : yer(x, z) - 0.2; kutu(x, z, tx, tz, 0.055, 0.055, y, yu, h(58) < 0.7 ? T(C.cerAhsap, 0.8) : C.metal, D_DUZ); dolu.push([x, z, 0.35]); }
          kutu(...((q) => [q[0], q[2]])(P((s0 + s1) / 2, 0, der - 0.12)), tx, tz, (s1 - s0) / 2, 0.05, yu, yu + 0.11, T(C.cerAhsap, 0.75), D_DUZ, true);
          B.ince = false; B.yuz([P(s0 - 0.15, y1, 0.02), P(s1 + 0.15, y1, 0.02), P(s1 + 0.15, y1 - 0.22, der + 0.15), P(s0 - 0.15, y1 - 0.22, der + 0.15)], sc, D_SAC, [ox, y1 - 50, oz2]); B.ince = true;
          B.yuz([P(s0 - 0.15, y1 - 0.03, 0.02), P(s1 + 0.15, y1 - 0.03, 0.02), P(s1 + 0.15, y1 - 0.25, der + 0.15), P(s0 - 0.15, y1 - 0.25, der + 0.15)], T(sc, 0.5), D_DUZ, [ox, y1 + 50, oz2]);
          for (let q = 0; q <= Math.ceil(s1 - s0); q += 1.2) { const [x, , z] = P(Math.min(s1, s0 + q), 0, der * 0.55); dolu.push([x, z, der * 0.6]); }
        }
        const o0 = sundurma?.set && kapida ? sundurma.der : 0, yb = o0 ? yer(...((q) => [q[0], q[2]])(P(ks, 0, o0 + 0.5))) : yk, fb = temelUst - 0.02 - yb;
        if (fb > 0.28 && !ahirM) { // basamaklar (sundurma varsa setin önünde)
          let adim = Math.min(mobil ? 1 : 6, Math.max(1, Math.round(fb / 0.24) - 1)); const bc = yeniEv ? T(C.beton, 0.75) : T(C.temel, 1.05), bd = yeniEv ? D_BETON : D_TAS;
          while (adim > 1 && [-w, w].some((u) => { const [x, , z] = P(ks + u, 0, o0 + 0.32 * adim + 0.1); return yolMu(x, z) || binaMi(x, z); })) adim--; // yola ve komşuya taşmaz
          for (let q = 0; q < adim; q++) { const o1 = 0.32 * (adim - q) + 0.02, yy = temelUst - (fb * (q + 1)) / (adim + 1), [x, , z] = P(ks, 0, o0 + o1 / 2); kutu(x, z, tx, tz, w + 0.3, o1 / 2, yb - 0.3, yy, bc, bd); }
        }
        if (!sundurma && !ahirM && !mobil && h(59) < 0.3 && !yolMu(...((q) => [q[0], q[2]])(P(ks, 0, 1.3)))) B.yuz([P(ks - w - 0.5, temelUst + 2.4, 0), P(ks + w + 0.5, temelUst + 2.4, 0), P(ks + w + 0.5, temelUst + 2.22, 1.0), P(ks - w - 0.5, temelUst + 2.22, 1.0)], sacTonla(C.galvaniz), D_SAC, [ax + tx * ks, temelUst - 50, az + tz * ks]); // kapı üstü saç
      }
    }
    B.ince = false;
    // --- dam ve duvar üstü ayrıntı: gövdenin üstünde ---
    say('dam_ayrinti');
    const q = A.rc, dam = cati === 'dam', yd = ust + (betonDam ? 0.17 : dam ? 0.22 : 0); let canak = null;
    if (q) {
      const vx = -q.uz, vz = q.ux, nokta = (u, v) => [q.cx + q.ux * u * q.a + vx * v * q.b, q.cz + q.uz * u * q.a + vz * v * q.b], bosluk = (u, v) => icindeMi(...nokta(u, v), A.P);
      // damın (u, v) noktasındaki yüksekliği; u, v yarı boyun oranı
      const damY = (u, v) => { if (dam) return yd; const s = sirtY - ust, k = anaTur === 'kirma' ? 0.4 : 0.35, kb = q.b + k; if (cati === 'tek') return ust + s * 0.5; const d = Math.min(kb - Math.abs(v) * q.b, anaTur === 'kirma' ? q.a + k - Math.abs(u) * q.a : Infinity); return ust - 0.12 + (d / kb) * (s + 0.12); };
      if (b.anten === true || (b.anten !== false && !ahir && h(60) < (mobil ? 0.34 : 0.42))) { // çanak: güneye bakan duvarın ucunda, saçağın altında; düz damda yarısı dam kenarında
        if (dam && h(61) < 0.5) { let enZ = -Infinity; for (const [u, v] of [[-0.8, -0.7], [0.8, -0.7], [0.8, 0.7], [-0.8, 0.7], [0, 0.75], [0, -0.75]]) { const [x, z] = nokta(u, v); if (z > enZ && bosluk(u, v)) { enZ = z; canak = [x, yd, z]; } } }
        else {
          let enP = 0.15; for (let i = 0; i < A.P.length; i++) {
            const [ax, az, kay] = A.P[i], [bx, bz] = A.P[(i + 1) % A.P.length], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx; if (kay < 0 || L < 2.4 || nz <= enP || (sundurma && i === kj)) continue;
            for (const uc of h(61) < 0.75 ? [0.42, L - 0.42] : [L - 0.42, 0.42]) { const dx = ax + tx * uc, dz = az + tz * uc, x = dx + nx * 0.62, z = dz + nz * 0.62; if (yolMu(x, z) || binaMi(x, z) || (b.kapi && Math.hypot(b.kapi.x - dx, b.kapi.z - dz) < 1.5)) continue; canak = [x, ust - 1.32, z, dx, dz]; enP = nz; break; }
          }
        }
        if (canak) inceCiz(() => { const [x, y, z, dx, dz] = canak; anten(x, y, z, 0.36 + 0.12 * h(62), (h(64) - 0.5) * 0.5); if (dx !== undefined) cubuk([dx, y + 0.12, dz], [x, y + 0.12, z], 0.028, C.metal); });
      }
      const yon = h(65) < 0.5 ? 1 : -1;
      const bacaYer = []; if (!ahir) for (let k = 0, m = mobil ? (h(66) < 0.36 ? 1 : 0) : kat > 1 ? 2 + Math.floor(2.4 * h(66)) : h(66) < 0.2 ? 2 : h(66) < 0.72 ? 1 : 0; k < m; k++) { // kısa bacalar: mahyada değil, yamacın ortasında
        const u = (0.24 + 0.34 * h(67 + k * 5)) * (k % 2 ? -yon : yon), v = (cati === 'tek' ? 0 : dam ? 0.35 : 0.42) * (((k >> 1) + (h(68) < 0.5 ? 1 : 0)) % 2 ? 1 : -1); if (dam && !bosluk(u, v)) continue; const [x, z] = nokta(u, v); bacaYer.push([x, z]);
        baca(x, damY(u, v), z, q.ux, q.uz, yan.d === D_TAS ? tas : C.baca, yan.d === D_TAS ? D_TAS : D_SIVA, (dam ? 0.45 : 0.6) + 0.35 * h(69 + k), k > 0);
      }
      if (!ahir && !mobil && h(70) < 0.34) for (const v of dam ? [-0.35, 0.35] : [-0.5, 0.5]) { // soba borusu: ince, ucu dirsekli; bacanın dibinde değil
        const u = -0.5 * yon, [x, z] = nokta(u, v), y = damY(u, v), c = K2(C.siyah, C.metal, 0.35), e = h(82) < 0.5 ? 0.2 : -0.2; if ((dam && !bosluk(u, v)) || bacaYer.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.7)) continue;
        inceCiz(() => { cubuk([x, y - 0.1, z], [x, y + 0.82, z], 0.045, c, D_DUZ, 6); cubuk([x - q.ux * e * 0.2, y + 0.82, z - q.uz * e * 0.2], [x + q.ux * e, y + 0.85, z + q.uz * e], 0.045, c, D_DUZ, 6); }); break;
      }
      if (!ahir && !mobil && cati !== 'tek' && h(71) < (yeniEv ? 0.13 : 0.06)) { // güneş enerjisi: güneye eğik panel, arkasında yatık depo
        const [x, z] = dam ? nokta(-0.15 * yon, 0.1) : nokta(0.05 * yon, 0), y = dam ? yd : sirtY - 0.1, pc = R('#1d2a3a'), mc = T(C.galvaniz, 1.05), g = 0.95;
        inceCiz(() => {
          B.yuz([[x - g, y + 0.25, z + 0.75], [x + g, y + 0.25, z + 0.75], [x + g, y + 1.15, z - 0.35], [x - g, y + 1.15, z - 0.35]], pc, D_DUZ, [x, y - 50, z]); B.yuz([[x - g, y + 0.23, z + 0.75], [x + g, y + 0.23, z + 0.75], [x + g, y + 1.13, z - 0.35], [x - g, y + 1.13, z - 0.35]], T(mc, 0.6), D_DUZ, [x, y + 50, z + 5]);
          for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832, c = ((i + 1) / 6) * 6.2832, N = (t, s) => [x + s, y + 1.35 + Math.sin(t) * 0.24, z - 0.5 + Math.cos(t) * 0.24]; B.yuz([N(a, -0.85), N(c, -0.85), N(c, 0.85), N(a, 0.85)], mc, D_DUZ, [x, y + 1.35, z - 0.5]); }
          for (const s of [-0.85, 0.85]) { B.yuz(Array.from({ length: 6 }, (_, i) => [x + s, y + 1.35 + Math.sin((i / 6) * 6.2832) * 0.24, z - 0.5 + Math.cos((i / 6) * 6.2832) * 0.24]), T(mc, 0.8), D_DUZ, [x, y + 1.35, z - 0.5]); cubuk([x + s * 0.9, y - 0.1, z - 0.5], [x + s * 0.9, y + 1.15, z - 0.5], 0.03, C.metal); cubuk([x + s * 0.9, y - 0.1, z + 0.7], [x + s * 0.9, y + 0.3, z + 0.7], 0.03, C.metal); }
        });
      }
      if (dam && !betonDam) {
        const dr = h(72);
        if (ahir ? dr < 0.34 : dr < 0.07) { const [x, z] = nokta(0.1 * yon, 0.05); if (bosluk(0.1 * yon, 0.05)) otKume(x, yd - 0.02, z, Math.min(q.a * 0.55, 2.4), Math.min(q.b * 0.55, 1.5), q.ux, q.uz, 1.1, dr < 0.03 ? (zengin ? BR.mavi : K2(C.brandaMavi, C.griSiva, 0.35)) : null); }
        if (!mobil) for (const S of BL) inceCiz(() => { // kenarda biten ot; damın suyunu atan oluk
          for (let i = 0; i < S.P.length; i++) {
            const [ax, az, kay] = S.P[i], [bx, bz] = S.P[(i + 1) % S.P.length], L = Math.hypot(bx - ax, bz - az); if (kay < 0 || L < 3) continue;
            const tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx, hk = H(ax, bz, 73);
            if (!sacKenar && h(74) < 0.55) for (let k = 0, m = Math.min(3, Math.floor(L / 3)); k < m; k++) { const s = L * H(ax + k, az, 75), y = S.ust + 0.28, o = -0.06, g = 0.1 + 0.12 * H(az + k, ax, 76), P = (u, v, yy) => [ax + tx * (s + u) + nx * (o + v), y + yy, az + tz * (s + u) + nz * (o + v)], c = T(K2(C.ot, R('#7d8550'), H(ax, az + k, 77)), 0.9); for (const u of [-1, 1]) B.yuz([P(-g, 0.04 * u, 0), P(g, 0.02 * u, 0), P(g * 0.5 * u, 0, g * 1.7)], c, D_OT, P(0, -5 * u, 0)); }
            if (hk < (nx * onX + nz * onZ > 0.7 ? 0.25 : 0.4) && !yolMu((ax + bx) / 2 + nx, (az + bz) / 2 + nz)) { const s = L * (0.3 + 0.4 * H(bx, az, 78)), x = ax + tx * s + nx * 0.3, z = az + tz * s + nz * 0.3; kutu(x, z, nx, nz, 0.34, 0.06, S.ust + 0.1, S.ust + 0.19, h(79) < 0.5 ? T(C.cerAhsap, 0.8) : T(C.galvaniz, 0.8), D_DUZ, true); }
          }
        });
        if (!mobil && h(80) < 0.2) { // dama çıkan ahşap merdiven: kapı cephesi olmayan duvarda, uçta
          let en = -1, enS = 0; for (let i = 0; i < A.P.length; i++) { const [ax, az, kay] = A.P[i], [bx, bz] = A.P[(i + 1) % A.P.length], L = Math.hypot(bx - ax, bz - az); if (kay < 0 || i === kj || L < 2.6) continue; const s = L - 0.55, nx = -(bz - az) / L, nz = (bx - ax) / L, x = ax + ((bx - ax) / L) * s, z = az + ((bz - az) / L) * s; if (![0.5, 1.1].some((o) => yolMu(x + nx * o, z + nz * o) || binaMi(x + nx * o, z + nz * o)) && ust - yer(x + nx, z + nz) < 4) { en = i; enS = s; break; } }
          if (en >= 0) inceCiz(() => {
            const [ax, az] = A.P[en], [bx, bz] = A.P[(en + 1) % A.P.length], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx, y0 = yer(ax + tx * enS + nx * 0.95, az + tz * enS + nz * 0.95) - 0.1, y1 = ust + 0.75, c = T(C.cerAhsap, 0.95), P = (s, t) => [ax + tx * (enS + s) + nx * (0.95 - 0.75 * t), y0 + (y1 - y0) * t, az + tz * (enS + s) + nz * (0.95 - 0.75 * t)];
            for (const s of [-0.21, 0.21]) cubuk(P(s, 0), P(s * 0.85, 1), 0.035, c);
            const m = Math.round((y1 - y0) / 0.38); for (let k = 1; k < m; k++) { const t = k / m, a = P(-0.2, t), d = P(0.2, t); B.yuz([[a[0], a[1] - 0.025, a[2]], [d[0], d[1] - 0.025, d[2]], [d[0], d[1] + 0.025, d[2]], [a[0], a[1] + 0.025, a[2]]], T(c, 0.9), D_DUZ, [a[0] - nx * 5, a[1], a[2] - nz * 5]); }
            const o = P(0, 0.3); dolu.push([o[0], o[2], 0.7]);
          });
        }
      }
      if (!ahir && !mobil && kat === 1 && h(81) < 0.14) { // duvardan çıkıp saçağı aşan soba borusu
        const i = A.P.findIndex((r, k) => r[2] >= 0 && k !== kj && Math.hypot(A.P[(k + 1) % A.P.length][0] - r[0], A.P[(k + 1) % A.P.length][1] - r[1]) > 2.6);
        if (i >= 0) inceCiz(() => { const [ax, az] = A.P[i], [bx, bz] = A.P[(i + 1) % A.P.length], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx, o = dam ? 0.36 : 0.55, x = ax + tx * 0.7 + nx * o, z = az + tz * 0.7 + nz * o; if (canak && Math.hypot(canak[0] - x, canak[2] - z) < 1.1) return; const c = K2(C.siyah, C.metal, 0.35); cubuk([ax + tx * 0.7, temelUst + 2, az + tz * 0.7], [x + nx * 0.03, temelUst + 2, z + nz * 0.03], 0.045, c, D_DUZ, 6); cubuk([x, temelUst + 1.96, z], [x, ust + 0.9, z], 0.045, c, D_DUZ, 6); });
      }
    }
    b.gorunus = { duvar, renk: renk ?? '-', cati: cati === 'dam' && betonDam ? 'beton dam' : cati, grup, cerceve: cerC === C.cerBeyaz ? 'beyaz' : cerC === C.cerMavi ? 'mavi' : 'ahşap', pas: pasli, canak: !!canak, bolum: String(BL.length), sundurma: !!sundurma };
    return kapiK;
  };

  for (const b of girdi.binalar) {
    yield;
    const { p, alan } = cokgenDuzelt(b.taban);
    if (p.length < 3 || alan < 8) continue;
    let cx = 0, cz = 0; for (const [x, z] of p) { cx += x; cz += z; } cx /= p.length; cz /= p.length;
    const r1 = H(cx, cz, 1), r2 = H(cx, cz, 2), r3 = H(cx, cz, 3), r4 = H(cx, cz, 4), r5 = H(cx, cz, 5), r6 = H(cx, cz, 6);
    let yMin = yer(cx, cz), yMax = yMin;
    for (const [x, z] of p) { const y = yer(x, z); if (y < yMin) yMin = y; if (y > yMax) yMax = y; }
    const rc = enKucukDikdortgen(p), dik = rc && alan / rc.A > 0.8 && rc.a < 26;
    const tur = b.tur; let kapiK = zengin && tur !== 'cami' && tur !== 'okul' ? 0 : yolaYakinKenar(p, cx, cz);
    const temelUst = yMax + 0.2, alt = yMin - 0.35;
    // Yalnız çatısı doğrulanan ek yapıya avlu, baca veya tarım eşyası yerleştirme.
    if (tur === 'ek' && rc) {
      duvarlar(p, alt, temelUst, C.temel, D_TAS);
      duvarlar(p, temelUst, temelUst + 3, C.beton, D_SIVA);
      kirmaCati(rc, temelUst + 3, 1.4, b.catiRenk ? R(b.catiRenk) : C.galvaniz, .22);
      continue;
    }
    say(tur === 'cami' || tur === 'okul' ? tur : 'duvar');

    if (tur === 'cami') {
      const dt = b.duvar && DUVAR_TUR[b.duvar], tas = dt ? dt.d === D_TAS : r1 < 0.55;
      const govdeC = dt ? (b.duvarRenk ? R(b.duvarRenk) : dt.c) : tas ? T(C.tas3, 0.95 + 0.1 * r2) : C.beyaz, govdeD = dt ? dt.d : tas ? D_TAS : D_SIVA, ust = temelUst + 5.4;
      duvarlar(p, alt, temelUst, C.temel, D_TAS); duvarlar(p, temelUst, ust, govdeC, govdeD);
      if (dik || b.catiRenk) kirmaCati(rc ?? enKucukDikdortgen(p), ust, Math.min(2.6, 0.8 + (rc ?? enKucukDikdortgen(p)).b * 0.22), b.catiRenk ? R(b.catiRenk) : r3 < 0.6 ? C.camiCati : C.galvaniz, 0.5); else toprakDam(p, cx, cz, alan, ust, C.dam);
      for (let i = 0; i < p.length; i++) { // uzun, sivri kemerli pencereler
        const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < 3) continue;
        const tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx, n = Math.max(1, Math.floor(L / 3.2));
        for (let k = 0; k < n; k++) {
          const s = (L * (k + 0.5)) / n, y0 = temelUst + 1.5, w = 0.5, h = 1.9, P = (ss, y, o) => [ax + tx * ss + nx * o, y, az + tz * ss + nz * o];
          if (i === kapiK && k === Math.floor(n / 2)) { // kapı + saçak
            duvarUstu(ax, az, tx, tz, s - 0.75, s + 0.75, temelUst, temelUst + 2.5, 0.04, yerelRenk(kapiOlcuKodu(1.5, 2.5)), D.KAPI + KAPI_TUR.cami);
            B.yuz([P(s - 1.3, temelUst + 3.0, 0), P(s + 1.3, temelUst + 3.0, 0), P(s + 1.3, temelUst + 2.8, 1.6), P(s - 1.3, temelUst + 2.8, 1.6)], C.galvaniz, D_SAC, [ax + tx * s, temelUst - 50, az + tz * s]);
            continue;
          }
          if (!mobil) B.yuz([P(s - w - 0.08, y0 - 0.08, 0.025), P(s + w + 0.08, y0 - 0.08, 0.025), P(s + w + 0.08, y0 + h, 0.025), P(s, y0 + h + w + 0.25, 0.025), P(s - w - 0.08, y0 + h, 0.025)], C.cerBeyaz, D_DUZ);
          B.yuz([P(s - w, y0, 0.04), P(s + w, y0, 0.04), P(s + w, y0 + h, 0.04), P(s, y0 + h + w * 0.85, 0.04), P(s - w, y0 + h, 0.04)], C.cam, D_CAM);
        }
      }
      // minare: kare kaide, sekizgen gövde, şerefe, üst gövde, kurşun külah, alem
      const mrc = rc ?? { cx, cz, ux: 1, uz: 0, a: 3, b: 3 }, vx = -mrc.uz, vz = mrc.ux, yan = r4 < 0.5 ? 1 : -1;
      // yeri biliniyorsa (ayrıntılı köy: uydudaki minare gölgesinin dibi) orada; yoksa uzun eksenin ucunda bir köşede
      const mx = b.minare ? b.minare[0] : mrc.cx + mrc.ux * (mrc.a + 1.0) + vx * (mrc.b - 1.0) * yan, mz = b.minare ? b.minare[1] : mrc.cz + mrc.uz * (mrc.a + 1.0) + vz * (mrc.b - 1.0) * yan, my = yer(mx, mz) - 0.2;
      const mc = tas ? C.tas3 : C.minare, md = tas ? D_TAS : D_SIVA, sg = mobil ? 6 : 8;
      kutu(mx, mz, mrc.ux, mrc.uz, 0.95, 0.95, my, my + 2.6, mc, md);
      // bantlı minare (b.minareBant: [açık, koyu]; Esnemez: krem ve gri-kahve yatay bantlar): gövde 0,7 m'lik halkalar
      const bant = b.minareBant ? b.minareBant.map(R) : null, halka = (y0, y1, r, adim = 0.7) => { const P = []; for (let y = y0; y < y1 - 1e-3; y += adim) P.push([r, y]); P.push([r, y1]); return P; };
      if (bant) {
        const govde = [[0.95, 0], ...halka(0.3, 8.4, 0.82), [1.25, 8.8], [1.28, 9.15]], nG = govde.length - 1;
        torna(mx, my + 2.6, mz, govde, sg, (j) => (j === 0 || j >= nG - 2 ? bant[0] : bant[(j - 1) % 2]), D_SIVA, Math.PI / 8);
        torna(mx, my + 11.75, mz, [[1.28, 0], [1.2, 0.0001], [1.2, 0.75], [0.7, 0.75], ...halka(0.75, 3.0, 0.7, 0.56)], sg, (j) => (j === 1 ? C.cerBeyaz : j < 3 ? bant[0] : bant[(j - 3) % 2]), D_SIVA, Math.PI / 8);
      } else {
        torna(mx, my + 2.6, mz, [[0.95, 0], [0.82, 0.3], [0.82, 8.4], [1.25, 8.8], [1.28, 9.15]], sg, mc, md, Math.PI / 8);
        torna(mx, my + 11.75, mz, [[1.28, 0], [1.2, 0.0001], [1.2, 0.75], [0.7, 0.75], [0.7, 3.0]], sg, (j) => (j === 1 ? C.cerBeyaz : mc), md, Math.PI / 8);
      }
      torna(mx, my + 14.75, mz, [[0.84, 0], [0.84, 0.15], [0, 3.4]], sg, C.kulah, D_DUZ, Math.PI / 8);
      kutu(mx, mz, 1, 0, 0.03, 0.03, my + 18.1, my + 18.8, C.alem, D_DUZ);
      torna(mx, my + 18.75, mz, [[0.001, 0], [0.13, 0.12], [0.001, 0.25]], 6, C.alem, D_DUZ);
      continue;
    }

    if (tur === 'okul') {
      const kat = Math.max(1, Math.min(3, b.kat ?? (alan > 320 ? 2 : 1))), ust = temelUst + 0.4 + kat * 3.1;
      // ayrıntılı köyde cephe (duvarRenk; altRenk verilirse zemin kat o renkte, ör. Esnemez: üst krem, alt antrasit) ve çatı
      const okulC = b.duvarRenk ? R(b.duvarRenk) : C.okul, okulAlt = b.altRenk ? R(b.altRenk) : okulC, okulCati = b.catiRenk ? R(b.catiRenk) : C.galvaniz;
      duvarlar(p, alt, temelUst + 0.4, C.temel, D_TAS);
      if (kat > 1 && b.altRenk) { duvarlar(p, temelUst + 0.4, temelUst + 0.4 + 3.1, okulAlt, D_SIVA); duvarlar(p, temelUst + 0.4 + 3.1, ust, okulC, D_SIVA); }
      else duvarlar(p, temelUst + 0.4, ust, okulC, D_SIVA);
      if (dik) {
        const sirt = Math.min(2.2, 0.5 + rc.b * 0.13);
        if (b.cati === 'hipped') kirmaCati(rc, ust, sirt, okulCati, 0.6); else besikCati(rc, ust, sirt, okulCati, okulC, D_SIVA, 0.45);
        const nb = rc.a > 9 ? 3 : 2;
        for (let k = 0; k < nb; k++) { const u = (-0.6 + (1.2 * k) / Math.max(1, nb - 1)) * rc.a * 0.8; baca(rc.cx + rc.ux * u, ust + sirt - 0.2, rc.cz + rc.uz * u, rc.ux, rc.uz, C.tugla, D_BRIKET, 1.0); }
      } else toprakDam(p, cx, cz, alan, ust, C.dam);
      for (let i = 0; i < p.length; i++) {
        const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < 2.6) continue;
        const tx = (bx - ax) / L, tz = (bz - az) / L, n = Math.max(1, Math.floor(L / 2.9));
        for (let k = 0; k < n; k++) {
          const s = (L * (k + 0.5)) / n;
          if (i === kapiK && k === Math.floor(n / 2)) {
            duvarUstu(ax, az, tx, tz, s - 0.7, s + 0.7, temelUst + 0.4, temelUst + 2.6, 0.04, yerelRenk(kapiOlcuKodu(1.4, 2.2)), D.KAPI + KAPI_TUR.okul);
            // beton sahanlık ve basamaklar (081.jpg)
            const nx = -tz, nz = tx, yb = yer(ax + tx * s + nx * 2, az + tz * s + nz * 2), fark = temelUst + 0.4 - yb, adim = Math.max(1, Math.min(8, Math.round(fark / 0.17)));
            kutu(ax + tx * s + nx * 0.5, az + tz * s + nz * 0.5, tx, tz, 1.4, 0.5, yb - 0.3, temelUst + 0.42, C.beton, D_BETON);
            for (let q = 1; q < adim; q++) { const o = 1.0 + 0.3 * (q - 0.5), yy = temelUst + 0.42 - (fark * q) / adim; kutu(ax + tx * s + nx * o, az + tz * s + nz * o, tx, tz, 1.4, 0.15, yb - 0.3, yy, C.beton, D_BETON); }
            continue;
          }
          for (let kk = 0; kk < kat; kk++) pencereKur(ax, az, tx, tz, s, temelUst + 1.4 + kk * 3.1, 1.15, 1.3, C.cerBeyaz, C.kepenkYesil, true, PEN_STIL.okul);
        }
      }
      if (rc) { // bayrak direği: kapı tarafında, binadan 6 m önde
        const [ax, az] = p[kapiK], [bx, bz] = p[(kapiK + 1) % p.length], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L;
        const fx = (ax + bx) / 2 + nx * 6 + ((bx - ax) / L) * 3, fz = (az + bz) / 2 + nz * 6 + ((bz - az) / L) * 3, fy = yer(fx, fz);
        if (!yolMu(fx, fz)) { torna(fx, fy - 0.2, fz, [[0.18, 0], [0.18, 0.4], [0.05, 0.4], [0.04, 9.2], [0.07, 9.25], [0.001, 9.4]], 6, C.direk, D_DUZ); bayraklar.push([fx, fy + 9.1, fz]); }
      }
      continue;
    }

    // ---- ev ve ahır ----
    const ahir = tur === 'ahir';
    if (zengin) kapiK = zenginEv(b, p, alan, cx, cz, rc, dik, ahir, temelUst, alt, yMax);
    else {
    // kat sayısı: veri ya da oyuncunun "Evini düzenle" seçimi (1–3); yoksa büyük evlerin bir kısmı iki katlı
    const kat = Math.max(1, Math.min(3, Math.round(b.kat ?? (!ahir && alan > 85 && r2 < 0.015 ? 2 : 1)))), ikiKat = kat >= 2;
    let duvarC, duvarD, cerC = r5 < 0.3 ? C.cerMavi : r5 < 0.8 ? C.cerBeyaz : C.cerAhsap;
    if (b.duvar && DUVAR_TUR[b.duvar]) { // oyuncunun seçtiği duvar (renk verilmişse o)
      const dt = DUVAR_TUR[b.duvar]; duvarD = dt.d; duvarC = b.duvarRenk ? R(b.duvarRenk) : dt.c;
      if (ikiKat && duvarD === D_SIVA) cerC = r5 < 0.7 ? C.cerMavi : C.cerBeyaz;
    } else if (ahir) { duvarC = T(r1 < 0.75 ? C.tas2 : C.toprakSiva, 0.9 + 0.2 * r3); duvarD = r1 < 0.75 ? D_TAS : D_SIVA; }
    else if (ikiKat) { duvarC = r1 < 0.6 ? C.beyaz : C.griSiva; duvarD = D_SIVA; cerC = r5 < 0.7 ? C.cerMavi : C.cerBeyaz; }
    else if (r1 < 0.55) { duvarC = T(K2(C.tas, r3 < 0.5 ? C.tas2 : C.tas3, r4), 0.92 + 0.16 * r6); duvarD = D_TAS; }
    else if (r1 < 0.7) { duvarC = T(C.beyaz, 0.95 + 0.06 * r6); duvarD = D_SIVA; }
    else if (r1 < 0.8) { duvarC = C.griSiva; duvarD = D_SIVA; }
    else if (r1 < 0.92) { duvarC = C.briket; duvarD = D_BRIKET; }
    else { duvarC = C.toprakSiva; duvarD = D_SIVA; }
    if (gercek) { const g = duvarC[0] * 0.3 + duvarC[1] * 0.5 + duvarC[2] * 0.2; duvarC = duvarD === D_TAS ? T(K2(duvarC, R('#8b7b69'), 0.3), 1.12) : duvarD === D_BRIKET ? T(K2(duvarC, R('#a49a8a'), 0.5), 1.08) : K2(duvarC, [g * 1.06, g, g * 0.9], 0.36); }
    const katY = ahir ? 2.4 : 2.75, ust = temelUst + kat * katY + (kat - 1) * 0.25;
    if (yMax - yMin > 0.3 || duvarD !== D_TAS) { duvarlar(p, alt, temelUst, T(C.temel, 0.92 + 0.15 * r4), D_TAS); duvarlar(p, temelUst, ust, duvarC, duvarD); }
    else duvarlar(p, alt, ust, duvarC, duvarD); // düz yerde taş ev: temel bandı gövdeyle aynı örgü
    for (let kk = 1; kk < kat; kk++) duvarlar(olcekle(p, cx, cz, 1 + 0.05 / Math.sqrt(alan)), temelUst + kk * (katY + 0.25) - 0.25, temelUst + kk * (katY + 0.25) - 0.03, C.beton, D_BETON, 1); // kat döşemesi hattı
    // çatı: OSM çatı bilgisi varsa o; yoksa çoğu düz toprak dam, yenilerde ve badanalılarda oluklu saç
    say('cati');
    let catiTur = b.cati === 'gabled' ? 'besik' : b.cati === 'hipped' ? 'kirma' : b.cati === 'shed' ? 'tek' : b.cati === 'flat' ? 'dam' : null;
    if (!catiTur) catiTur = !dik || ahir ? 'dam' : (ikiKat ? r3 < 0.6 : duvarD === D_SIVA ? r3 < 0.35 : r3 < 0.12) ? (rc.a / rc.b < 1.35 ? 'kirma' : 'besik') : 'dam';
    if (catiTur !== 'dam' && !rc) catiTur = 'dam';
    // kapı cephesi kısa eksenin hangi yanında (tek eğimli çatıda kapı yanı yüksek, arkaya iner)
    const kapiYan = rc ? (() => { const [ax, az] = p[kapiK], [bx, bz] = p[(kapiK + 1) % p.length]; return (-(bz - az)) * -rc.uz + (bx - ax) * rc.ux > 0 ? 1 : -1; })() : 1;
    let sacC = b.catiRenk ? R(b.catiRenk) : r6 < 0.62 ? T(C.galvaniz, 0.9 + 0.15 * r4) : r6 < 0.76 ? C.sacMavi : r6 < 0.9 ? C.sacKirmizi : C.sacYesil;
    let sirtY = ust + 0.3;
    if (gercek && catiTur !== 'dam') { const g = sacC[0] * 0.3 + sacC[1] * 0.5 + sacC[2] * 0.2; sacC = T(K2(sacC, [g, g, g], 0.16), 0.92); if (sacC[0] > sacC[2] * 1.8) sacC = [sacC[0] * 0.95, sacC[1] * 1.12, sacC[2] * 0.6]; } // uydudan okunan çatı rengi oyunda fazla parlıyordu
    if (catiTur === 'besik') { const s = Math.min(1.8, 0.35 + rc.b * 0.16); besikCati(rc, ust, s, sacC, duvarC, duvarD); sirtY = ust + s; if (gercek) inceCiz(() => sacakAlni(rc, ust, 0.35, sacC, false, s)); }
    else if (catiTur === 'kirma') { const s = Math.min(2.0, 0.4 + rc.b * 0.22); kirmaCati(rc, ust, s, sacC); sirtY = ust + s; if (gercek) inceCiz(() => sacakAlni(rc, ust, 0.4, sacC, true, s)); }
    else if (catiTur === 'tek') { const s = Math.min(1.6, 0.3 + rc.b * 0.16); tekEgimCati(rc, ust, s, sacC, duvarC, duvarD, -kapiYan); sirtY = ust + s; }
    else toprakDam(p, cx, cz, alan, ust, b.cati === 'flat' && b.catiRenk ? R(b.catiRenk) : T(C.dam, 0.9 + 0.18 * r2));
    if (gercek && !mobil && catiTur === 'dam' && (duvarD === D_TAS || duvarD === D_KERPIC)) inceCiz(() => mertekler(p, ust));

    say('pencere'); B.ince = gercek; // cam ve kapı kanadı dışındakiler ayrıntı
    let kapiS = null;
    for (let i = 0; i < p.length; i++) {
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < 2.2) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L;
      const kapida = i === kapiK, hk = H(cx + i * 1.7, cz, 14);
      const onCephe = !ahir && L >= 5 && (kapida || [2, 5, 8, 11].some(d => yolMu((ax+bx)/2-tz*d, (az+bz)/2+tx*d)));
      if (onCephe) {
        // Saçak altı ve temel başlığı, bina tabanı değişmeden cepheye oturur.
        duvarUstu(ax, az, tx, tz, 0, L, ust-.16, ust, .025, T(duvarC, .48), duvarD);
        duvarUstu(ax, az, tx, tz, 0, L, temelUst, temelUst+.11, .025, T(C.beton, .86), D_BETON);
      }
      const n = onCephe ? Math.min(6, Math.max(2, Math.floor(L / 2.7))) :
        kapida ? (ahir ? 1 + Math.floor(L / 4.5) : 1) : mobil ? 0 : ahir ? (hk < 0.4 && L > 5 ? 1 : 0) : L > 3.4 && hk < (ikiKat ? 0.75 : 0.45) ? (L > 8 ? 2 : 1) : 0;
      for (let k = 0; k < n; k++) {
        const s = (L * (k + 0.5)) / n;
        if (kapida && k === Math.floor(n / 2)) {
          const w = ahir ? 1.1 : 0.5, kc = ahir ? C.kapiAhsap : r4 < 0.5 ? C.kapiAhsap : r4 < 0.8 ? C.kapiMetal : C.kapiMavi;
          if (!mobil) duvarUstu(ax, az, tx, tz, s - w - 0.08, s + w + 0.08, temelUst, temelUst + 2.08, 0.02, T(kc, 0.75));
          const kTur = ahir ? KAPI_TUR.ahir : kc === C.kapiAhsap ? KAPI_TUR.ahsap : kc === C.kapiMetal ? KAPI_TUR.metal : KAPI_TUR.mavi;
          B.ince = false; duvarUstu(ax, az, tx, tz, s - w, s + w, temelUst, temelUst + 2.0, 0.035, yerelRenk(kapiOlcuKodu(2 * w, 2.0)), D.KAPI + kTur); B.ince = gercek;
          kapiS = { ax, az, tx, tz, s };
          b.kapi = { x: ax + tx * s, z: az + tz * s, nx: -tz, nz: tx, y: temelUst, w: 2 * w }; // kapı yeri: köy çevresi (koy-hayati.js) buradan okur
          // taş basamaklar (taban yerden yüksekse)
          const nx = -tz, nz = tx, yk = yer(ax + tx * s + nx * 1.2, az + tz * s + nz * 1.2), fark = temelUst - yk;
          if (fark > 0.3) { // taş basamaklar: üst, ön ve iki yan yüz (arka duvara dayalı, alt toprağa gömülü)
            const adim = Math.min(mobil ? 1 : 2, Math.round(fark / 0.22)), bc = T(C.temel, 1.05), P = (ss, y, o) => [ax + tx * ss + nx * o, y, az + tz * ss + nz * o];
            for (let q = 0; q < adim; q++) {
              const o0 = 0.02, o1 = 0.32 * (adim - q) + 0.02, yy = temelUst - (fark * (q + 1)) / (adim + 1), s0 = s - w - 0.3, s1 = s + w + 0.3, ic = [ax + tx * s + nx * 0.1, yy - 0.5, az + tz * s + nz * 0.1];
              B.yuz([P(s0, yy, o0), P(s1, yy, o0), P(s1, yy, o1), P(s0, yy, o1)], bc, D_TAS, ic);
              B.yuz([P(s0, yk - 0.3, o1), P(s1, yk - 0.3, o1), P(s1, yy, o1), P(s0, yy, o1)], bc, D_TAS, ic);
              if (!mobil) { B.yuz([P(s0, yk - 0.3, o0), P(s0, yk - 0.3, o1), P(s0, yy, o1), P(s0, yy, o0)], bc, D_TAS, ic); B.yuz([P(s1, yk - 0.3, o0), P(s1, yk - 0.3, o1), P(s1, yy, o1), P(s1, yy, o0)], bc, D_TAS, ic); }
            }
          }
          if (!ahir && !mobil && r6 > 0.82) { const P = (ss, y, o) => [ax + tx * ss + nx * o, y, az + tz * ss + nz * o]; B.yuz([P(s - w - 0.5, temelUst + 2.45, 0), P(s + w + 0.5, temelUst + 2.45, 0), P(s + w + 0.5, temelUst + 2.25, 1.1), P(s - w - 0.5, temelUst + 2.25, 1.1)], C.galvaniz, D_SAC, [ax + tx * s, temelUst - 50, az + tz * s]); }
          continue;
        }
        if (ahir) pencereKur(ax, az, tx, tz, s, temelUst + 1.55, 0.55, 0.38, C.cerAhsap, null, true, PEN_STIL.ahir);
        else for (let kk = 0; kk < kat; kk++) pencereKur(ax, az, tx, tz, s, temelUst + 0.95 + kk * (katY + 0.25), ikiKat ? 1.0 : onCephe ? .94 : .72, ikiKat ? 1.15 : onCephe ? 1.08 : .85, cerC, onCephe && !ikiKat && H(cx + i, cz, 13) < 0.3 ? (r6 < 0.5 ? C.kepenkYesil : C.kepenkAhsap) : null, onCephe || (kapida && ikiKat), ikiKat ? PEN_STIL.yeni : PEN_STIL.eski);
      }
    }

    B.ince = false;
    say('dam_ayrinti');
    if (rc) {
      const vx = -rc.uz, vz = rc.ux;
      const damNokta = (u, v) => [rc.cx + rc.ux * u * rc.a + vx * v * rc.b, rc.cz + rc.uz * u * rc.a + vz * v * rc.b];
      if (b.anten === true || (b.anten !== false && !ahir && r3 > (mobil ? 0.5 : 0.35))) { // çanak anten: güneye bakan dam kenarında
        const na = mobil || b.anten === true ? 1 : r3 > 0.8 ? 2 : 1;
        for (let q = 0; q < na; q++) {
          let en = null, enZ = -Infinity;
          for (const [u, v] of [[-0.75, -0.75], [0.75, -0.75], [0.75, 0.75], [-0.75, 0.75], [0, 0.75], [0, -0.75]]) { const [x, z] = damNokta(u + q * 0.35 * (u < 0 ? 1 : -1), v); if (z > enZ) { enZ = z; en = [x, z]; } }
          const yy = catiTur === 'dam' ? ust + 0.22 : ust + (catiTur === 'tek' ? 0.6 : 0.1);
          inceCiz(() => anten(en[0] + rc.ux * (q - 1) * 0.9, yy, en[1] + rc.uz * (q - 1) * 0.9, 0.42 + 0.14 * H(cx, cz, 30 + q), (H(cz, cx, 31) - 0.5) * 0.5));
        }
      }
      if (!ahir && r4 > (mobil ? 0.65 : 0.42)) { const [x, z] = damNokta(0.45 * (r5 < 0.5 ? 1 : -1), catiTur === 'dam' ? 0.3 : 0); baca(x, catiTur === 'dam' ? ust + 0.22 : sirtY - 0.15, z, rc.ux, rc.uz, duvarD === D_TAS ? duvarC : C.baca, duvarD === D_TAS ? D_TAS : D_SIVA); }
      if (!ahir && !mobil && r6 > 0.62) { const [x, z] = damNokta(-0.5 * (r5 < 0.5 ? 1 : -1), catiTur === 'dam' ? -0.35 : -0.5); inceCiz(() => soba(x, catiTur === 'dam' ? ust + 0.22 : ust + 0.3, z, rc.ux, rc.uz)); }
      if (catiTur === 'dam') { // damda ot, tezek ya da branda
        const yy = ust + 0.2, dr = H(cx, cz, 17);
        if (gercek && (ahir ? dr < 0.5 : dr < 0.12)) { const [x, z] = damNokta(0.15, 0.05); otKume(x, yy, z, Math.min(rc.a * 0.6, 2.6), Math.min(rc.b * 0.62, 1.7), rc.ux, rc.uz, 1.25, dr < 0.05 ? BR.mavi : null); }
        else if (ahir ? dr < 0.6 : dr < 0.16) { const [x, z] = damNokta(0.15, 0.05); torna(x, yy, z, [[Math.min(rc.b * 0.7, 1.9), 0], [Math.min(rc.b * 0.66, 1.8), 0.5], [Math.min(rc.b * 0.45, 1.3), 1.0], [0, 1.35]], mobil ? 6 : 8, T(C.ot, 0.9 + 0.2 * dr), D_OT); }
        else if (!ahir && dr < 0.24) { const [x, z] = damNokta(-0.2, 0.1); kutu(x, z, rc.ux, rc.uz, Math.min(1.6, rc.a * 0.4), Math.min(0.8, rc.b * 0.4), yy, yy + 0.9, C.tezek2, D_TEZEK); }
        else if (!ahir && dr < 0.32) { const [x, z] = damNokta(0.25, -0.15); kutu(x, z, rc.ux, rc.uz, Math.min(1.1, rc.a * 0.35), Math.min(0.7, rc.b * 0.4), yy, yy + 0.55, dr < 0.28 ? (zengin ? BR.mavi : C.brandaMavi) : zengin ? BR.haki : C.brandaTuruncu, D_BRANDA); }
      }
    }
    }

    // avlu duvarı (evlerin çoğu): evden 2,5–5,5 m dışarıda; yol, başka bina ya da dik yerde kesilir; kapı tarafında boşluk
    say('avlu');
    let avlu = null;
    if (rc && (b.avlu === true || (b.avlu !== false && !ahir && H(cx, cz, 31) < (mobil ? (zengin ? 0.2 : 0.22) : 0.66)))) {
      const pay = Math.max(1.8 + H(cz, cx, 33) * 2.6, b.sundurma ? b.sundurma + 1.3 : 0), a = rc.a + pay, b2 = rc.b + pay, vx = -rc.uz, vz = rc.ux;
      let K4 = [[-a, -b2], [-a, b2], [a, b2], [a, -b2]].map(([u, v]) => [rc.cx + rc.ux * u + vx * v, rc.cz + rc.uz * u + vz * v]);
      if (zengin) { // yola ya da komşuya taşan kenar eve yaklaşır: duvar yolda kesilip ucu açık kalmasın, avluyu çevirsin
        const o = [pay, pay, pay, pay], kn = [[-rc.ux, -rc.uz], [vx, vz], [rc.ux, rc.uz], [-vx, -vz]], kose = () => [[-rc.a - o[0], -rc.b - o[3]], [-rc.a - o[0], rc.b + o[1]], [rc.a + o[2], rc.b + o[1]], [rc.a + o[2], -rc.b - o[3]]].map(([u, v]) => [rc.cx + rc.ux * u + vx * v, rc.cz + rc.uz * u + vz * v]);
        for (let i = 0; i < 4; i++) {
          const enAz = b.kapi && b.kapi.nx * kn[i][0] + b.kapi.nz * kn[i][1] > 0.7 ? Math.max(2.3, (b.sundurma ?? 0) + 1.3) : 1.3;
          for (const k of [1, 0.7, 0.45, 0.2]) { o[i] = Math.max(enAz, pay * k); const Q = kose(), [ax, az] = Q[i], [bx, bz] = Q[(i + 1) % 4]; let dolu = 0; for (const t of [0.12, 0.31, 0.5, 0.69, 0.88]) { const x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (yolMu(x, z) || binaMi(x, z)) dolu++; } if (dolu < 2) break; if (k === 0.2) o[i] = pay; }
        }
        K4 = kose();
      }
      const parca = []; // [kenar, baş, son, kenar boyu]
      // kapı kenarının dış normaline en yakın avlu kenarı → kapı boşluğu
      const [kax, kaz] = p[kapiK], [kbx, kbz] = p[(kapiK + 1) % p.length], kL = Math.hypot(kbx - kax, kbz - kaz) || 1, knx = -(kbz - kaz) / kL, knz = (kbx - kax) / kL;
      let kapiA = 0, enD = -Infinity;
      for (let i = 0; i < 4; i++) { const [ax, az] = K4[i], [bx, bz] = K4[(i + 1) % 4], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L, dd = nx * knx + nz * knz; if (dd > enD) { enD = dd; kapiA = i; } }
      for (let i = 0; i < 4; i++) {
        const [ax, az] = K4[i], [bx, bz] = K4[(i + 1) % 4], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.5)), tx = (bx - ax) / L, tz = (bz - az) / L;
        let bas = null;
        const kapiS = zengin && b.kapi ? Math.max(Math.min(1.8, L / 2), Math.min(L - 1.8, (b.kapi.x - ax) * tx + (b.kapi.z - az) * tz)) : L / 2; // avlunun açıklığı evin kapısının karşısında
        const bitir = (son) => { if (bas === null) return; const s0 = bas; bas = null; if (son - s0 < 1.4) return; if (zengin) { parca.push([i, s0, son, L]); return; } evDuvari(ax + tx * s0, az + tz * s0, ax + tx * son, az + tz * son, [p], 7, 1.4); };
        for (let q = 0; q <= n; q++) {
          const s = (L * q) / n, x = ax + tx * s, z = az + tz * s, kapi = i === kapiA && Math.abs(s - kapiS) < 1.6;
          const engel = kapi || yolMu(x, z) || binaMi(x, z) || Math.abs(yer(x, z) - yer(x + tx * 1.5, z + tz * 1.5)) > 1.1;
          if (engel) bitir(Math.max(0, s - 0.75)); else if (bas === null) bas = s;
        }
        bitir(L);
      }
      if (parca.length) { // köşe dönmeyen kısa parça ve ucu açık tek duvar çizilmez
        const N = parca.length, zincir = []; let bas = 0; for (let k = 0; k < N; k++) { const q = parca[k], o = parca[(k + N - 1) % N]; if (!(N > 1 && q[1] < 0.01 && o[2] > o[3] - 0.01 && (o[0] + 1) % 4 === q[0])) { bas = k; break; } }
        for (let k = 0; k < N; k++) { const q = parca[(bas + k) % N], o = zincir.at(-1)?.at(-1); if (o && q[1] < 0.01 && o[2] > o[3] - 0.01 && (o[0] + 1) % 4 === q[0]) zincir.at(-1).push(q); else zincir.push([q]); }
        for (const Z of zincir) if (b.avlu === true || (Z.length > 1 ? Z.reduce((t, q) => t + q[2] - q[1], 0) > 4.5 : Z[0][2] - Z[0][1] > Math.max(5, Z[0][3] * 0.6))) for (const [i, s0, s1, L] of Z) { const [ax, az] = K4[i], [bx, bz] = K4[(i + 1) % 4], tx = (bx - ax) / L, tz = (bz - az) / L; evDuvari(ax + tx * s0, az + tz * s0, ax + tx * s1, az + tz * s1, [p], 7, Math.max(1.4, Math.min(4, s1 - s0 - 0.4))); }
      }
      avlu = { pay };
    }
    evler.push({ rc, cx, cz, p, kapiK, avlu, ahir, dolu: b.dolu });

    say('tezek');
    // tezek: avluda ya da duvar dibinde kubbe yığınlar; bazı evlerde duvar gibi tezek istifi
    if (rc && (ahir ? r2 < (mobil ? 0.4 : 0.65) : r2 < (mobil ? 0.28 : 0.58))) {
      const vx = -rc.uz, vz = rc.ux, kn = (-(p[(kapiK + 1) % p.length][1] - p[kapiK][1])) * vx + (p[(kapiK + 1) % p.length][0] - p[kapiK][0]) * vz, arka = kn > 0 ? -1 : 1;
      const n = 1 + (!mobil && H(cx, cz, 41) < 0.15 ? 1 : 0);
      for (let q = 0; q < n; q++) {
        const r = 0.95 + 0.7 * H(cx + q, cz, 44), u = (H(cx + q, cz, 42) - 0.5) * 1.6 * rc.a, v = arka * (rc.b + r + 0.3 + H(cz, cx + q, 43) * 0.8);
        const x = rc.cx + rc.ux * u + vx * v, z = rc.cz + rc.uz * u + vz * v;
        if (yolMu(x, z) || binaMi(x, z) || binaMi(x + r, z) || binaMi(x - r, z)) continue;
        if (zengin && [[r, 0], [-r, 0], [0, r], [0, -r]].some(([a, c]) => yolMu(x + a, z + c) || binaMi(x + a, z + c))) continue;
        tezekKubbe(x, z, r, r * (1.35 + 0.45 * H(z, x, 45)));
      }
      if (!mobil && H(cx, cz, 46) < 0.22) {
        const v = arka * (rc.b + 1.0), u = (H(cx, cz, 47) - 0.5) * rc.a, x = rc.cx + rc.ux * u + vx * v, z = rc.cz + rc.uz * u + vz * v, L = 1.4 + 1.2 * H(x, z, 48);
        if (!yolMu(x, z) && !binaMi(x, z)) { engelDikdortgen(x, z, rc.ux, rc.uz, L, 0.5); const y = yer(x, z) - 0.1, c = T(C.tezek, 0.9 + 0.2 * H(z, x, 49)); kutu(x, z, rc.ux, rc.uz, L, 0.45, y, y + 1.4, c, D_TEZEK); const P = (uu, vv, h) => [x + rc.ux * uu + vx * vv, y + h, z + rc.uz * uu + vz * vv]; B.yuz([P(-L, -0.45, 1.4), P(L, -0.45, 1.4), P(L, 0, 1.75), P(-L, 0, 1.75)], c, D_TEZEK, [x, y, z]); B.yuz([P(L, 0.45, 1.4), P(-L, 0.45, 1.4), P(-L, 0, 1.75), P(L, 0, 1.75)], c, D_TEZEK, [x, y, z]); }
      }
    }
  }

  say('ot_yigini');
  // ---- köy dışında ot yığınları (yamaçta kümeler; bazısı brandalı) ----
  {
    const uz = evler.map((e) => Math.hypot(e.cx - girdi.x, e.cz - girdi.z)).sort((a, b) => a - b);
    const R85 = uz.length ? uz[Math.floor(uz.length * 0.85)] : 150, kume = Math.max(2, Math.min(mobil ? 6 : 16, Math.round(evler.length / 30)));
    for (let k = 0; k < kume; k++) {
      const a = H(girdi.x + k, girdi.z, 51) * Math.PI * 2, d = R85 + 25 + H(girdi.z, girdi.x + k, 52) * 140, kx = girdi.x + Math.cos(a) * d, kz = girdi.z + Math.sin(a) * d;
      const n = 1 + Math.floor(H(kx, kz, 53) * (mobil ? 2 : 4));
      for (let q = 0; q < n; q++) {
        const x = kx + (H(kx + q, kz, 54) - 0.5) * 16, z = kz + (H(kz, kx + q, 55) - 0.5) * 16, r = 1.7 + H(x, z, 56) * 1.1;
        if (yolMu(x, z) || binaMi(x, z) || Math.abs(yer(x + r, z) - yer(x - r, z)) > r * 0.9) continue;
        if (zengin && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => yolMu(x + a * r * 1.3, z + c * r * 1.3))) continue; // yığının kenarı da yola girmesin
        const br = H(z, x, 57); otYigini(x, z, r, r * (1.3 + H(x, z, 58) * 0.6), br < (zengin ? 0.25 : 0.18) ? 1 : br < (zengin ? 0.45 : 0.26) ? 2 : 0);
      }
    }
  }

  say('cesme');
  // ---- çeşmeler: taş gövde, sivri kemerli niş, musluk, akan su, taş yalak, ıslak zemin ----
  for (const [x, z] of girdi.cesme ?? []) {
    let fx = 0, fz = 1, enD = Infinity;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, ax = Math.cos(a), az = Math.sin(a); for (let d = 2; d <= 14; d += 3) if (yolMu(x + ax * d, z + az * d)) { if (d < enD) { enD = d; fx = ax; fz = az; } break; } }
    if (enD === Infinity) { const L = Math.hypot(girdi.x - x, girdi.z - z) || 1; fx = (girdi.x - x) / L; fz = (girdi.z - z) / L; }
    const rx = -fz, rz = fx, y = Math.min(yer(x, z), yer(x + fx * 1.2, z + fz * 1.2)) - 0.05; // sağ: (rx, rz); ön: (fx, fz)
    const P = (s, h, o) => [x + rx * s + fx * o, y + h, z + rz * s + fz * o];
    kutu(x - fx * 0.1, z - fz * 0.1, rx, rz, 0.9, 0.38, y - 0.4, y + 1.95, C.tas3, D_TAS);
    kutu(x - fx * 0.1, z - fz * 0.1, rx, rz, 1.0, 0.48, y + 1.95, y + 2.08, C.temel, D_TAS);
    B.yuz([P(-1.0, 2.08, 0.38), P(1.0, 2.08, 0.38), P(0, 2.45, 0.38)], C.temel, D_TAS, [x - fx * 5, y + 2.1, z - fz * 5]);
    B.yuz([P(1.0, 2.08, -0.58), P(-1.0, 2.08, -0.58), P(0, 2.45, -0.58)], C.temel, D_TAS, [x + fx * 5, y + 2.1, z + fz * 5]);
    B.yuz([P(-1.0, 2.08, -0.58), P(-1.0, 2.08, 0.38), P(0, 2.45, 0.38), P(0, 2.45, -0.58)], C.temel, D_TAS, [x, y, z]);
    B.yuz([P(1.0, 2.08, 0.38), P(1.0, 2.08, -0.58), P(0, 2.45, -0.58), P(0, 2.45, 0.38)], C.temel, D_TAS, [x, y, z]);
    // niş (sivri kemer) ve kitabe yeri yok (yazı yok)
    B.yuz([P(-0.45, 0.55, 0.29), P(0.45, 0.55, 0.29), P(0.45, 1.35, 0.29), P(0.2, 1.62, 0.29), P(0, 1.72, 0.29), P(-0.2, 1.62, 0.29), P(-0.45, 1.35, 0.29)], C.nis, D_TAS, [x - fx * 5, y + 1, z - fz * 5]);
    kutu(x + fx * 0.38, z + fz * 0.38, fx, fz, 0.12, 0.035, y + 0.82, y + 0.88, C.musluk, D_DUZ);
    // akan su: musluktan yalağa ince şerit (iki çapraz yüz)
    for (const [ax, az] of [[rx, rz], [fx, fz]]) B.yuz([[x + fx * 0.48 - ax * 0.025, y + 0.4, z + fz * 0.48 - az * 0.025], [x + fx * 0.48 + ax * 0.025, y + 0.4, z + fz * 0.48 + az * 0.025], [x + fx * 0.48 + ax * 0.025, y + 0.83, z + fz * 0.48 + az * 0.025], [x + fx * 0.48 - ax * 0.025, y + 0.83, z + fz * 0.48 - az * 0.025]], C.suAkis, D_DUZ, [x + fx * 0.48 - az * 5, y + 0.6, z + fz * 0.48 + ax * 5]);
    // yalak: dış yüzler, kenar halkası, su
    const ox = x + fx * 0.72, oz = z + fz * 0.72, ic = [ox, y + 0.25, oz], L = 0.8, W = 0.3;
    const Q = (s, o, h) => [ox + rx * s + fx * o, y + h, oz + rz * s + fz * o];
    for (const [a, bq] of [[[-L, -W], [L, -W]], [[L, -W], [L, W]], [[L, W], [-L, W]], [[-L, W], [-L, -W]]]) B.yuz([Q(a[0], a[1], -0.3), Q(bq[0], bq[1], -0.3), Q(bq[0], bq[1], 0.5), Q(a[0], a[1], 0.5)], C.tas3, D_TAS, ic);
    const i2 = 0.1;
    B.yuz([Q(-L, -W, 0.5), Q(L, -W, 0.5), Q(L - i2, -W + i2, 0.5), Q(-L + i2, -W + i2, 0.5)], C.temel, D_TAS, [ox, y - 50, oz]);
    B.yuz([Q(L, W, 0.5), Q(-L, W, 0.5), Q(-L + i2, W - i2, 0.5), Q(L - i2, W - i2, 0.5)], C.temel, D_TAS, [ox, y - 50, oz]);
    B.yuz([Q(L, -W, 0.5), Q(L, W, 0.5), Q(L - i2, W - i2, 0.5), Q(L - i2, -W + i2, 0.5)], C.temel, D_TAS, [ox, y - 50, oz]);
    B.yuz([Q(-L, W, 0.5), Q(-L, -W, 0.5), Q(-L + i2, -W + i2, 0.5), Q(-L + i2, W - i2, 0.5)], C.temel, D_TAS, [ox, y - 50, oz]);
    B.yuz([Q(-L + i2, -W + i2, 0.42), Q(L - i2, -W + i2, 0.42), Q(L - i2, W - i2, 0.42), Q(-L + i2, W - i2, 0.42)], C.su, D_DUZ, [ox, y - 50, oz]);
    { const a2 = L - i2, w2 = W - i2; // iç yüzler (sudan kenara)
      B.yuz([Q(-a2, -w2, 0.42), Q(a2, -w2, 0.42), Q(a2, -w2, 0.5), Q(-a2, -w2, 0.5)], T(C.temel, 0.8), D_TAS, Q(0, -20, 0.45));
      B.yuz([Q(-a2, w2, 0.42), Q(a2, w2, 0.42), Q(a2, w2, 0.5), Q(-a2, w2, 0.5)], T(C.temel, 0.8), D_TAS, Q(0, 20, 0.45));
      B.yuz([Q(-a2, -w2, 0.42), Q(-a2, w2, 0.42), Q(-a2, w2, 0.5), Q(-a2, -w2, 0.5)], T(C.temel, 0.8), D_TAS, Q(-20, 0, 0.45));
      B.yuz([Q(a2, -w2, 0.42), Q(a2, w2, 0.42), Q(a2, w2, 0.5), Q(a2, -w2, 0.5)], T(C.temel, 0.8), D_TAS, Q(20, 0, 0.45)); }
    // ıslak zemin lekesi (taşan su)
    const n = 12, mx2 = ox + fx * 0.9, mz2 = oz + fz * 0.9, kenar = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = 1.3 * (1 + 0.25 * Math.sin(a * 3 + x)), px = mx2 + Math.cos(a) * r, pz = mz2 + Math.sin(a) * r; kenar.push([px, yer(px, pz) + 0.035, pz]); }
    const merk = [mx2, yer(mx2, mz2) + 0.04, mz2];
    for (let i = 0; i < n; i++) B.yuz([merk, kenar[i], kenar[(i + 1) % n]], C.islak, D_TOPRAK, [mx2, merk[1] - 50, mz2]);
  }

  say('diger');
  // ---- haritadan ve uydudan gelen taş duvarlar: yalnız bir eve ait olanlar ----
  const evTabanlari = girdi.binalar.map((b) => b.taban).filter((p) => p?.length > 2);
  for (const c of girdi.duvar ?? []) for (let i = 1; i < c.length; i++, yield) evDuvari(c[i - 1][0], c[i - 1][1], c[i][0], c[i][1], evTabanlari, 5, 6);

  // ---- mezarlıklar: alçak taş duvar (girişte boşluk), sıralı mezar taşları ----
  for (const q0 of girdi.mezarlik ?? []) {
    yield;
    const { p: q } = cokgenDuzelt(q0); if (q.length < 3) continue;
    let giris = 0, enD = Infinity;
    for (let i = 0; i < q.length; i++) { const mx = (q[i][0] + q[(i + 1) % q.length][0]) / 2, mz = (q[i][1] + q[(i + 1) % q.length][1]) / 2, d = Math.hypot(mx - girdi.x, mz - girdi.z); if (d < enD) { enD = d; giris = i; } }
    for (let i = 0; i < q.length; i++) {
      const [ax, az] = q[i], [bx, bz] = q[(i + 1) % q.length];
      if (i === giris) { const L = Math.hypot(bx - ax, bz - az), t = Math.max(0, (L / 2 - 1.2) / L); kuruDuvar(ax, az, ax + (bx - ax) * t, az + (bz - az) * t, 0.8, 0.45); kuruDuvar(bx + (ax - bx) * t, bz + (az - bz) * t, bx, bz, 0.8, 0.45); }
      else kuruDuvar(ax, az, bx, bz, 0.8, 0.45);
    }
    const rc = enKucukDikdortgen(q); if (!rc) continue;
    const vx = -rc.uz, vz = rc.ux, sinir = mobil ? 60 : 260;
    let say = 0;
    for (let u = -rc.a + 1.2; u < rc.a - 0.8 && say < sinir; u += 1.7) for (let v = -rc.b + 1.5; v < rc.b - 1.0 && say < sinir; v += 2.7) {
      const x = rc.cx + rc.ux * u + vx * v + (H(u, v, 61) - 0.5) * 0.3, z = rc.cz + rc.uz * u + vz * v + (H(v, u, 62) - 0.5) * 0.3;
      if (!icindeMi(x, z, q) || H(x, z, 63) > 0.72 || yolMu(x, z) || yolMu(x - vx * 1.8, z - vz * 1.8)) continue; // haritada yol mezarlığın içinden geçebiliyor
      const y = yer(x, z), h = 0.5 + 0.45 * H(z, x, 64), yan = (H(x, z, 65) - 0.5) * 0.16, ux = rc.ux * Math.cos(yan) - rc.uz * Math.sin(yan), uz2 = rc.uz * Math.cos(yan) + rc.ux * Math.sin(yan);
      kutu(x, z, ux, uz2, 0.24, 0.06, y - 0.2, y + h, H(x, z, 66) < 0.3 ? C.mezarMermer : T(C.mezarTas, 0.9 + 0.2 * H(z, x, 67)), D_BETON);
      if (!mobil && H(x, z, 68) < 0.55) kutu(x - vx * 0.95, z - vz * 0.95, ux, uz2, 0.32, 0.85, y - 0.2, y + 0.16, C.mezarToprak, D_TAS);
      say++;
    }
  }

  // ---- sahalar: toprak saha (araziye oturan ızgara), çizgiler, iki kale ----
  for (const q0 of girdi.saha ?? []) {
    const { p: q } = cokgenDuzelt(q0); const rc = enKucukDikdortgen(q); if (!rc || rc.a < 8) continue;
    const vx = -rc.uz, vz = rc.ux, P = (u, v, dy = 0.06) => { const x = rc.cx + rc.ux * u + vx * v, z = rc.cz + rc.uz * u + vz * v; return [x, yer(x, z) + dy, z]; };
    const nu = Math.max(2, Math.ceil(rc.a / 5)), nv = Math.max(2, Math.ceil(rc.b / 5));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const u0 = -rc.a + (2 * rc.a * i) / nu, u1 = -rc.a + (2 * rc.a * (i + 1)) / nu, v0 = -rc.b + (2 * rc.b * j) / nv, v1 = -rc.b + (2 * rc.b * (j + 1)) / nv; B.yuz([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], C.saha, D_TOPRAK, [rc.cx, P(0, 0)[1] - 50, rc.cz]); }
    if (!mobil) for (const [u0, v0, u1, v1] of [[-rc.a + 1, -rc.b + 1, rc.a - 1, -rc.b + 1], [-rc.a + 1, rc.b - 1, rc.a - 1, rc.b - 1], [-rc.a + 1, -rc.b + 1, -rc.a + 1, rc.b - 1], [rc.a - 1, -rc.b + 1, rc.a - 1, rc.b - 1], [0, -rc.b + 1, 0, rc.b - 1]]) {
      const L = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.ceil(L / 4)), tu = (u1 - u0) / L, tv = (v1 - v0) / L;
      for (let k = 0; k < n; k++) { const s0 = (L * k) / n, s1 = (L * (k + 1)) / n, w = 0.06; B.yuz([P(u0 + tu * s0 + tv * w, v0 + tv * s0 - tu * w, 0.09), P(u0 + tu * s1 + tv * w, v0 + tv * s1 - tu * w, 0.09), P(u0 + tu * s1 - tv * w, v0 + tv * s1 + tu * w, 0.09), P(u0 + tu * s0 - tv * w, v0 + tv * s0 + tu * w, 0.09)], C.sahaCizgi, D_DUZ, [rc.cx, -1e4, rc.cz]); }
    }
    const kg = Math.min(3.66, rc.b * 0.35);
    for (const s of [-1, 1]) {
      const u = s * (rc.a - 1.0), [x1, y1, z1] = P(u, -kg, 0), [x2, y2, z2] = P(u, kg, 0);
      kutu(x1, z1, rc.ux, rc.uz, 0.06, 0.06, y1 - 0.2, y1 + 2.44, C.kale, D_DUZ); kutu(x2, z2, rc.ux, rc.uz, 0.06, 0.06, y2 - 0.2, y2 + 2.44, C.kale, D_DUZ);
      const [mx, my, mz] = P(u, 0, 0); kutu(mx, mz, -rc.uz, rc.ux, kg + 0.06, 0.06, Math.max(y1, y2) + 2.38, Math.max(y1, y2) + 2.5, C.kale, D_DUZ);
    }
  }

  // ---- tarım makineleri: römork, harman makinesi, traktör (evlerin yanında, yolda değil) ----
  {
    const nm = Math.max(evler.length > 6 ? 1 : 0, Math.min(mobil ? 2 : 7, Math.floor(evler.length / 70) + 1));
    let kondu = 0;
    for (let k = 0; k < evler.length * 3 && kondu < nm; k++) {
      const e = evler[Math.floor(H(girdi.x + k * 3.1, girdi.z, 101) * evler.length)];
      if (!e?.rc) continue;
      const vx = -e.rc.uz, vz = e.rc.ux, yan = H(e.cx, e.cz, 102) < 0.5 ? 1 : -1, v = yan * (e.rc.b + 2.3), u = (H(e.cz, e.cx, 103) - 0.5) * e.rc.a;
      const x = e.rc.cx + e.rc.ux * u + vx * v, z = e.rc.cz + e.rc.uz * u + vz * v;
      let bos = true; for (const [du, dv] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 1.2], [0, -1.2]]) { const px = x + e.rc.ux * du + vx * dv, pz = z + e.rc.uz * du + vz * dv; if (yolMu(px, pz) || binaMi(px, pz) || e.dolu?.some((q) => Math.hypot(q[0] - px, q[1] - pz) < q[2] + 0.6)) { bos = false; break; } }
      if (!bos || Math.abs(yer(x + e.rc.ux * 2, z + e.rc.uz * 2) - yer(x - e.rc.ux * 2, z - e.rc.uz * 2)) > 0.9) continue;
      const tur = H(x, z, 104), renk = H(z, x, 105) < 0.65 ? C.makMavi : C.makKirmizi, s = H(x, z, 106) < 0.5 ? 1 : -1;
      const o = { x, z, y: yer(x, z), ux: e.rc.ux * s, uz: e.rc.uz * s };
      engelDikdortgen(x + o.ux * 0.3, z + o.uz * 0.3, o.ux, o.uz, 2.6, 1.0); // makine (römork, harman, traktör) kaba kutusu
      if (tur < 0.45) { // römork
        yerelKutu(o, -1.7, 1.7, -0.85, 0.85, 0.55, 0.65, T(renk, 0.8));
        for (const [u0, u1, v0, v1] of [[-1.7, 1.7, -0.85, -0.8], [-1.7, 1.7, 0.8, 0.85], [-1.7, -1.65, -0.85, 0.85], [1.65, 1.7, -0.85, 0.85]]) yerelKutu(o, u0, u1, v0, v1, 0.65, 1.15, renk);
        teker(o, 0, -0.98, 0.38, 0.38, 0.22); teker(o, 0, 0.98, 0.38, 0.38, 0.22);
        yerelKutu(o, 1.7, 2.9, -0.06, 0.06, 0.45, 0.55, C.metal); yerelKutu(o, 2.65, 2.72, -0.04, 0.04, 0, 0.45, C.metal);
      } else if (tur < 0.75) { // harman makinesi
        yerelKutu(o, -1.1, 1.1, -0.7, 0.7, 0.5, 1.9, renk); yerelKutu(o, -0.4, 0.4, -0.5, 0.5, 1.9, 2.3, T(renk, 0.8));
        yerelKutu(o, 1.1, 1.85, -0.18, 0.18, 1.35, 1.6, T(renk, 0.85));
        teker(o, -0.4, 0.78, 1.25, 0.45, 0.08); // kayış kasnağı (kırmızı değil: lastik rengi yerine metal yan yüz)
        teker(o, 0, -0.85, 0.4, 0.4, 0.2); teker(o, 0, 0.85, 0.4, 0.4, 0.2);
        yerelKutu(o, -2.2, -1.1, -0.06, 0.06, 0.45, 0.55, C.metal);
      } else { // traktör
        yerelKutu(o, 0, 1.5, -0.42, 0.42, 0.55, 1.25, renk); yerelKutu(o, -0.85, 0, -0.5, 0.5, 0.6, 1.1, renk);
        yerelKutu(o, -0.65, -0.25, -0.25, 0.25, 1.1, 1.35, C.koltuk); yerelKutu(o, -0.12, -0.05, -0.03, 0.03, 1.1, 1.65, C.koltuk);
        for (const sv of [-1, 1]) { yerelKutu(o, -1.05, -0.15, sv > 0 ? 0.55 : -0.95, sv > 0 ? 0.95 : -0.55, 1.42, 1.48, renk); teker(o, -0.6, sv * 0.78, 0.72, 0.72, 0.4); teker(o, 1.15, sv * 0.6, 0.38, 0.38, 0.2); }
        yerelKutu(o, 1.15, 1.23, 0.2, 0.28, 1.25, 2.05, C.siyah);
        if (H(x, z, 107) < 0.5) { for (const [uu, vv] of [[-0.95, -0.5], [-0.95, 0.5], [0.05, -0.5], [0.05, 0.5]]) yerelKutu(o, uu - 0.03, uu + 0.03, vv - 0.03, vv + 0.03, 1.1, 2.3, C.metal); yerelKutu(o, -1.05, 0.15, -0.65, 0.65, 2.3, 2.36, renk); }
      }
      kondu++;
    }
  }

  // ---- ağlar ----
  const grup = new THREE.Group(); grup.name = 'koy_yapilari';
  const agParca = [];
  yield;
  if (B.n) for (const g of gercek ? yield* B.bolgeler(mobil ? 220 : 150) : [B.geometri()]) { const mesh = new THREE.Mesh(g, malzeme(gercek)); mesh.castShadow = !mobil; mesh.receiveShadow = true; mesh.name = 'koy_yapilari_ag'; grup.add(mesh); agParca.push(mesh); }
  B.P = B.N = B.C = B.D = B.I = B.F = null; // kurulum dizileri bırakılır (aşağıdaki işlevler B'yi canlı tutuyor, köy başına onlarca MB kalıyordu)
  // ince ayrıntı (taş örgü, pencere sövesi, mertek, çanak...) yalnız yakındaki bölgelerde; uzakta ana biçim ve sade duvar gövdesi
  const AYRINTI = mobil ? 150 : 300;
  const ayrintiAyarla = (x, z) => { for (const m of agParca) { const g = m.geometry, s = g.boundingSphere; if (g.userData.ana !== undefined) g.drawRange.count = Math.hypot(s.center.x - x, s.center.z - z) - s.radius > AYRINTI ? g.userData.ana : Infinity; } };
  ayrintiAyarla(1e9, 1e9);
  const bayrakAglari = [];
  for (const [x, y, z] of bayraklar) {
    const g = new THREE.PlaneGeometry(1.5, 1.0, mobil ? 1 : 6, 1).translate(0.75, 0, 0), m = new THREE.Mesh(g, bayrakMalzeme());
    m.position.set(x + 0.04, y - 0.5, z); m.rotation.y = H(x, z, 111) * 6.28; m.userData.taban = g.attributes.position.array.slice();
    grup.add(m); bayrakAglari.push(m);
  }
  // duvar taşları: yalnız kameranın çevresinde çizilir (10 m'de bir yenilenir)
  let tasAg = null, tasX = Infinity, tasZ = Infinity;
  const TAS_R = mobil ? 32 : 75, TAS_N = mobil ? 420 : 3200, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
  if (gercek && taslar.length) {
    tasAg = new THREE.InstancedMesh(tasGeometrisi(0), malzeme(true), Math.min(TAS_N, taslar.length)); tasAg.count = 0; tasAg.name = 'koy_duvar_tasi';
    tasAg.setColorAt(0, _c.setScalar(1)); tasAg.frustumCulled = false; tasAg.receiveShadow = true; tasAg.castShadow = !mobil; grup.add(tasAg);
  }
  const taslariKur = (x, z) => {
    if (!tasAg || Math.hypot(x - tasX, z - tasZ) < 10) return;
    tasX = x; tasZ = z; let yakin = taslar.filter((t) => Math.abs(t[0] - x) < TAS_R && Math.abs(t[2] - z) < TAS_R && Math.hypot(t[0] - x, t[2] - z) < TAS_R);
    if (yakin.length > tasAg.instanceMatrix.count) yakin = yakin.map((t) => [Math.hypot(t[0] - x, t[2] - z), t]).sort((a, b) => a[0] - b[0]).slice(0, tasAg.instanceMatrix.count).map((q) => q[1]);
    yakin.forEach(([tx, ty, tz, r, ton], i) => {
      const a = H(tx, tz, 85), b = H(tz, tx, 86); _q.setFromEuler(_e.set((a - 0.5) * 0.9, b * 6.28, (b - 0.5) * 0.9));
      tasAg.setMatrixAt(i, _m.compose(_p.set(tx, ty, tz), _q, _s.set(r * (0.95 + 0.7 * a), r * (0.7 + 0.4 * b), r))); tasAg.setColorAt(i, _c.setRGB(AVLU[0] * ton, AVLU[1] * ton, AVLU[2] * ton));
    });
    tasAg.count = yakin.length; tasAg.instanceMatrix.needsUpdate = true; tasAg.instanceColor.needsUpdate = true;
  };
  girdi.engeller = engeller; // köy çevresi (koy-hayati.js) eşyasını duvarın, tezeğin, makinenin üstüne koymasın
  const sure = performance.now() - t0;
  say(null);
  if (girdi.ad) console.info(`köy yapıları: ${girdi.ad} · ${girdi.binalar.length} bina · ${Math.round(B.ni / 3000)}k üçgen · ${Math.round(sure)} ms · ${JSON.stringify(Object.fromEntries(Object.entries(dagilim).map(([k, v]) => [k, Math.round(v / 1000)])))}`);
  grup.userData.bilgi = { ucgen: B.ni / 3, kose: B.n, sure: Math.round(sure), bina: girdi.binalar.length, dagilim: Object.fromEntries(Object.entries(dagilim).map(([k, v]) => [k, Math.round(v)])) };
  let zaman = 0;
  return {
    grup,
    engeller,
    bilgi: grup.userData.bilgi,
    yakinKur: taslariKur,
    guncelle(dt = 0.016, kamera = null) { // duvar taşları, bayrak dalgalanması
      if (kamera?.position) { taslariKur(kamera.position.x, kamera.position.z); ayrintiAyarla(kamera.position.x, kamera.position.z); }
      if (mobil || !bayrakAglari.length) return;
      zaman += dt;
      for (const m of bayrakAglari) {
        const P = m.geometry.attributes.position, A = P.array, T0 = m.userData.taban;
        for (let i = 0; i < P.count; i++) { const u = T0[i * 3]; A[i * 3 + 2] = T0[i * 3 + 2] + Math.sin(zaman * 5 - u * 4.2) * 0.09 * u; }
        P.needsUpdate = true;
      }
    },
    dispose() { for (const m of agParca) m.geometry.dispose(); if (tasAg) { tasAg.geometry.dispose(); tasAg.dispose(); } for (const m of bayrakAglari) m.geometry.dispose(); },
  };
}

// malzemeleri önceden derle: ilk köy görünürken gölgelendirici derlemesi takılma yapmasın
// gece 0..1 (zaman.gece): pencere ışıkları; kar/ıslaklık 0..1 (hava.js): damlarda ve taş duvar üstlerinde biriken kar/yağmur
export function koyGeceAyarla(gece) { const m = malzeme(); m.userData.gece.value = Math.max(0, Math.min(1, gece || 0)); }
export function koyKarAyarla(kar) { const m = malzeme(); m.userData.kar.value = Math.max(0, Math.min(1, kar || 0)); }
export function koyIslaklikAyarla(islak) { const m = malzeme(); m.userData.islak.value = Math.max(0, Math.min(1, islak || 0)); }

export async function koyYapilariIsit(renderer, sahne, kamera) {
  const g = new THREE.Group();
  const B = new Kurucu(64);
  B.yuz([[-1, 0, 0], [1, 0, 0], [1, 2, 0], [-1, 2, 0]], C.tas, D_TAS);
  const m = new THREE.Mesh(B.geometri(), malzeme(GERCEK_ACIK)); m.castShadow = true; m.receiveShadow = true;
  const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), bayrakMalzeme());
  g.add(m, f);
  if (GERCEK_ACIK) { // gerçekçi görünümün iki sürümü de (ağ ve tek tek taşlar) önceden derlensin
    const t = new THREE.InstancedMesh(tasGeometrisi(0), malzeme(true), 1);
    t.setMatrixAt(0, new THREE.Matrix4()); t.setColorAt(0, new THREE.Color(1, 1, 1)); t.castShadow = t.receiveShadow = true; g.add(t);
    await koyFotoYukle();
  }
  g.position.set(kamera.position.x, kamera.position.y - 1000, kamera.position.z); // görünmeyen yerde (derleme yine yapılır)
  sahne.add(g);
  try { await renderer.compileAsync(sahne, kamera); } catch { /* eski tarayıcı: ilk çizimde derlenir */ }
  sahne.remove(g); m.geometry.dispose(); f.geometry.dispose();
}
