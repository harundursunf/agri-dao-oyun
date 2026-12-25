// Doğubayazıt köy hayatı (koyler.js köy kurulunca çağırır).
// Arayüz: koyHayatiKur(koy, zemin, THREE, { mobil, yolMu, binaMi }) → { grup, guncelle(dt, kamera, gece?), dispose(), bilgi }
//  · Koyun sürüsü (20–60; telefonda yarı), çoban (sopalı) ve 1–2 Kangal köpeği (oyuncu yaklaşınca havlar)
//  · İnekler ve yanlarında buzağılar (ahır ve köy kenarlarında)
//  · Tavuklar, horoz ve kazlar (avlularda; tavuklar seker ve yemlenir)
//  · Bağlı eşekler (dağdaki binek.js eşeği: semer, kilim, heybe)
//  · Hayvanlar koy-hayvan.js'te çizilir (bir köyün hepsi tek çizim; adım, otlama, gagalama gölgelendiricide); model dosyası
//    gelince görünürler, köyün kuruluşunu bekletmezler
//  · Köylüler: çeşme başında su dolduran kadınlar, avluda tezek kalıplayan/istifleyenler,
//    yol kenarında oturan yaşlılar, sahada (veya düz açıklıkta) top oynayan çocuklar (gece çoğu içeride)
//  · Avlu eşyası: her evin çevresinde odun, balya, brandalı ot, tezek, tandır, yemlik, yalak, gübre, varil, çamaşır, bostan, römork...
//    (ESYA; köy yapılarının malzemesiyle tek BatchedMesh, yalnız yakında) ve kapıdan yola patika (koy-zemin.js çizer: KOY_IZ)
//  · Performans: köy başına 4 çizim (hayvanlar, köylüler, eşya, avlu eşyası) + eşek başına 2, ≤ 40 ms kurulum,
//    150 m dışında canlandırma durur, 400 m dışında çizilmez. Yol, bina ve çamur üstüne konmaz.

import { hayvanSesiKur } from './ses-hayvan.js';
import { canliKaynagiEkle } from './canli-engel.js'; // araba ve oyuncu içlerinden geçmesin
import { koyMalzeme } from './koy-yapilari.js';
import { koyGercekMi } from './koy-gercek.js';
import { KOY_IZ } from './koy-zemin.js';

// Konuma bağlı kararlı 0..1 karma sayı
function H(x, z, s = 0) {
  let h = Math.imul((Math.floor(x * 7.31) | 0) ^ 0x9e3779b9, 0x85ebca6b)
        ^ Math.imul((Math.floor(z * 3.17) | 0) + s * 1013, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x27d4eb2f);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

// Çokgen içinde mi (ray casting)
function icindeCokgen(x, z, p) {
  let ic = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const xi = p[i][0], zi = p[i][1], xj = p[j][0], zj = p[j][1];
    if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi)) ic = !ic;
  }
  return ic;
}

const smo3 = (v) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };

// -------- Hafif köşe renkli geometri biriktirici (modül düzeyinde bir kez kurulur) --------
class GeoTopla {
  constructor() {
    this.P = [];
    this.N = [];
    this.C = [];
    this.I = [];
    this.n = 0;
  }
  _rgb(hex, THREE) {
    const c = new THREE.Color(hex);
    return [c.r, c.g, c.b];
  }
  // Yönlendirilmiş kutu (yerel merkez cx,cy,cz, yarı/tam boyut wx,hy,dz, isteğe bağlı rx,ry,rz dönüş)
  kutu(cx, cy, cz, wx, hy, dz, hex, THREE, rx = 0, ry = 0, rz = 0) {
    const [r, g, b] = this._rgb(hex, THREE);
    const hx = wx * 0.5, h2 = hy * 0.5, hz = dz * 0.5;
    const m = (rx || ry || rz)
      ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))
      : null;
    const v = new THREE.Vector3(), nm = new THREE.Vector3();
    const yuzler = [
      { n: [1, 0, 0], k: [[hx, -h2, hz], [hx, -h2, -hz], [hx, h2, -hz], [hx, h2, hz]], s: 0.96 },
      { n: [-1, 0, 0], k: [[-hx, -h2, -hz], [-hx, -h2, hz], [-hx, h2, hz], [-hx, h2, -hz]], s: 0.92 },
      { n: [0, 1, 0], k: [[-hx, h2, hz], [hx, h2, hz], [hx, h2, -hz], [-hx, h2, -hz]], s: 1.05 },
      { n: [0, -1, 0], k: [[-hx, -h2, -hz], [hx, -h2, -hz], [hx, -h2, hz], [-hx, -h2, hz]], s: 0.78 },
      { n: [0, 0, 1], k: [[-hx, -h2, hz], [hx, -h2, hz], [hx, h2, hz], [-hx, h2, hz]], s: 1.0 },
      { n: [0, 0, -1], k: [[hx, -h2, -hz], [-hx, -h2, -hz], [-hx, h2, -hz], [hx, h2, -hz]], s: 0.9 },
    ];
    for (const f of yuzler) {
      nm.set(f.n[0], f.n[1], f.n[2]);
      if (m) nm.transformDirection(m);
      const b0 = this.n;
      for (const [px, py, pz] of f.k) {
        v.set(px, py, pz);
        if (m) v.applyMatrix4(m);
        this.P.push(cx + v.x, cy + v.y, cz + v.z);
        this.N.push(nm.x, nm.y, nm.z);
        this.C.push(Math.min(1, r * f.s), Math.min(1, g * f.s), Math.min(1, b * f.s));
        this.n++;
      }
      this.I.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
    }
  }
  // Dikey veya eğik silindir/koni parçası (rAlt, rUst, h, seg)
  silindir(cx, cy, cz, rAlt, rUst, h, seg, hex, THREE, rx = 0, ry = 0, rz = 0) {
    const [r, g, b] = this._rgb(hex, THREE);
    const m = (rx || ry || rz)
      ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))
      : null;
    const v = new THREE.Vector3(), nm = new THREE.Vector3();
    const h2 = h * 0.5;
    const ekle = (px, py, pz, nx, ny, nz, s) => {
      v.set(px, py, pz);
      nm.set(nx, ny, nz);
      if (m) { v.applyMatrix4(m); nm.transformDirection(m); }
      this.P.push(cx + v.x, cy + v.y, cz + v.z);
      this.N.push(nm.x, nm.y, nm.z);
      this.C.push(Math.min(1, r * s), Math.min(1, g * s), Math.min(1, b * s));
      return this.n++;
    };
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const am = (a0 + a1) * 0.5;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const nx = Math.cos(am), nz = Math.sin(am);
      const A = ekle(c0 * rAlt, -h2, s0 * rAlt, nx, 0, nz, 0.94);
      const B = ekle(c1 * rAlt, -h2, s1 * rAlt, nx, 0, nz, 0.94);
      const C = ekle(c1 * rUst, h2, s1 * rUst, nx, 0, nz, 1.02);
      const D = ekle(c0 * rUst, h2, s0 * rUst, nx, 0, nz, 1.02);
      this.I.push(A, C, B, A, D, C);
      if (rUst > 0.005) {
        const T0 = ekle(0, h2, 0, 0, 1, 0, 1.05);
        const T1 = ekle(c0 * rUst, h2, s0 * rUst, 0, 1, 0, 1.05);
        const T2 = ekle(c1 * rUst, h2, s1 * rUst, 0, 1, 0, 1.05);
        this.I.push(T0, T2, T1);
      }
      if (rAlt > 0.005) {
        const B0 = ekle(0, -h2, 0, 0, -1, 0, 0.8);
        const B1 = ekle(c0 * rAlt, -h2, s0 * rAlt, 0, -1, 0, 0.8);
        const B2 = ekle(c1 * rAlt, -h2, s1 * rAlt, 0, -1, 0, 0.8);
        this.I.push(B0, B1, B2);
      }
    }
  }
  bitir(THREE) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.I, 1) : new THREE.Uint16BufferAttribute(this.I, 1));
    g.computeBoundingSphere();
    return g;
  }
}

// -------- Modül düzeyinde önbellekli tür geometrileri ve tek ortak malzeme --------
const _onbellek = new WeakMap();

function kaynakAl(THREE) {
  let k = _onbellek.get(THREE);
  if (k) return k;

  const malzeme = new THREE.MeshLambertMaterial({ vertexColors: true });

  // 7) Çoban (keçe yelek/kepenek tonu, kasket, elinde uzun ahşap çoban sopası)
  const cobanGeo = (() => {
    const G = new GeoTopla();
    // Çizme ve koyu pantolon
    for (const sx of [-0.11, 0.11]) {
      G.kutu(sx, 0.12, 0.02, 0.11, 0.24, 0.18, '#342c26', THREE);
      G.kutu(sx, 0.52, 0, 0.14, 0.60, 0.16, '#43464b', THREE);
    }
    // Keçe çoban yeleği / paltosu
    G.kutu(0, 1.10, 0, 0.44, 0.62, 0.26, '#c4b49a', THREE);
    G.kutu(0, 1.12, 0.03, 0.36, 0.54, 0.24, '#7d6952', THREE); // iç yelek
    // Kollar (sağ el sopayı tutar)
    G.kutu(-0.28, 1.06, 0.04, 0.12, 0.50, 0.13, '#b8a88e', THREE, -0.15, 0, 0.08);
    G.kutu(0.28, 1.12, 0.16, 0.12, 0.46, 0.13, '#b8a88e', THREE, -0.68, 0, -0.05);
    // Baş, ten ve kasket
    G.kutu(0, 1.54, 0.01, 0.22, 0.24, 0.22, '#dfb595', THREE);
    G.kutu(0, 1.67, 0.02, 0.24, 0.08, 0.26, '#49443e', THREE);
    G.kutu(0, 1.64, 0.15, 0.20, 0.03, 0.10, '#3a3632', THREE);
    // Uzun ahşap çoban sopası (sağ elde, Y=0..1.92)
    G.silindir(0.32, 0.96, 0.26, 0.022, 0.026, 1.92, 6, '#6e4e32', THREE, 0.04, 0, 0);
    G.kutu(0.32, 1.92, 0.32, 0.045, 0.05, 0.14, '#5e4128', THREE); // kanca ucu
    return G.bitir(THREE);
  })();

  // 8) Köy kadını (yazma başörtüsü, uzun etek/şalvar, önde çalışan kollar — çeşme ve tezek için)
  const kadinGeo = (() => {
    const G = new GeoTopla();
    // Uzun etek ve ayakkabılar
    G.kutu(-0.09, 0.07, 0.02, 0.10, 0.14, 0.16, '#362e29', THREE);
    G.kutu(0.09, 0.07, 0.02, 0.10, 0.14, 0.16, '#362e29', THREE);
    G.silindir(0, 0.48, 0, 0.26, 0.18, 0.72, 7, '#8e3844', THREE); // bordo/al etek
    G.kutu(0, 1.06, 0, 0.36, 0.50, 0.22, '#3b6878', THREE); // hırka/yelek
    // Öne uzanan eller (su doldurma / tezek kalıplama pozu)
    G.kutu(-0.23, 1.02, 0.12, 0.10, 0.42, 0.11, '#3b6878', THREE, -0.52, 0, 0.1);
    G.kutu(0.23, 1.02, 0.12, 0.10, 0.42, 0.11, '#3b6878', THREE, -0.52, 0, -0.1);
    // Yüz + beyaz/krem başörtüsü (yazma)
    G.kutu(0, 1.44, 0.02, 0.19, 0.21, 0.19, '#e0b89a', THREE);
    G.kutu(0, 1.48, -0.02, 0.24, 0.24, 0.24, '#f0e7d6', THREE);
    G.kutu(0, 1.32, -0.08, 0.26, 0.22, 0.12, '#eae0cc', THREE); // omuza inen eşarp
    return G.bitir(THREE);
  })();

  // 9) Yol kenarında oturan köy yaşlısı (alçak taş blok + oturan figür + yelek + kasket)
  const yasliGeo = (() => {
    const G = new GeoTopla();
    // Oturulan kuru taş blok
    G.kutu(0, 0.22, -0.06, 0.56, 0.44, 0.42, '#968a78', THREE);
    // Oturan bacaklar (uyluk ileri + baldır aşağı)
    for (const sx of [-0.12, 0.12]) {
      G.kutu(sx, 0.48, 0.16, 0.14, 0.14, 0.42, '#41444a', THREE);
      G.kutu(sx, 0.24, 0.34, 0.13, 0.44, 0.14, '#3c3f45', THREE);
      G.kutu(sx, 0.06, 0.40, 0.11, 0.12, 0.18, '#2d2723', THREE);
    }
    // Gövde (koyu ceket/yelek, hafif öne eğik)
    G.kutu(0, 0.80, -0.04, 0.42, 0.56, 0.25, '#59524a', THREE, 0.08, 0, 0);
    // Dizde dinlenen kollar
    G.kutu(-0.25, 0.72, 0.12, 0.11, 0.38, 0.12, '#625a52', THREE, -0.75, 0, 0.12);
    G.kutu(0.25, 0.72, 0.12, 0.11, 0.38, 0.12, '#625a52', THREE, -0.75, 0, -0.12);
    // Baş, ak sakal, kasket
    G.kutu(0, 1.20, 0.0, 0.21, 0.23, 0.21, '#dcb394', THREE);
    G.kutu(0, 1.11, 0.08, 0.15, 0.09, 0.09, '#d9d5cc', THREE); // kır sakal
    G.kutu(0, 1.32, 0.01, 0.23, 0.07, 0.25, '#423f3b', THREE);
    G.kutu(0, 1.30, 0.14, 0.19, 0.025, 0.09, '#35322e', THREE);
    return G.bitir(THREE);
  })();

  // 10) Top oynayan köy çocuğu (canlı kazak, koşu/oyun pozu, ~1.28 m)
  const cocukGeo = (() => {
    const G = new GeoTopla();
    G.kutu(-0.09, 0.30, 0.04, 0.11, 0.52, 0.12, '#3a4659', THREE, -0.18, 0, 0);
    G.kutu(0.09, 0.30, -0.04, 0.11, 0.52, 0.12, '#3a4659', THREE, 0.18, 0, 0);
    G.kutu(-0.09, 0.05, 0.08, 0.10, 0.10, 0.15, '#2b2826', THREE);
    G.kutu(0.09, 0.05, -0.06, 0.10, 0.10, 0.15, '#2b2826', THREE);
    G.kutu(0, 0.78, 0, 0.32, 0.44, 0.20, '#d9483b', THREE); // kazak
    G.kutu(-0.21, 0.76, -0.04, 0.09, 0.36, 0.10, '#d9483b', THREE, 0.35, 0, 0.12);
    G.kutu(0.21, 0.76, 0.06, 0.09, 0.36, 0.10, '#d9483b', THREE, -0.35, 0, -0.12);
    G.kutu(0, 1.12, 0, 0.19, 0.20, 0.19, '#e2ba9b', THREE);
    G.kutu(0, 1.22, -0.01, 0.20, 0.07, 0.20, '#30261f', THREE); // saç
    return G.bitir(THREE);
  })();

  // 11) Çeşme su bidonu ve testi
  const bidonGeo = (() => {
    const G = new GeoTopla();
    G.kutu(-0.14, 0.24, 0, 0.24, 0.46, 0.20, '#2a6cb0', THREE); // mavi su bidonu
    G.kutu(-0.14, 0.50, 0, 0.07, 0.08, 0.07, '#f0f0f0', THREE);
    G.silindir(0.20, 0.20, 0.06, 0.11, 0.09, 0.38, 7, '#b56d44', THREE); // toprak testi
    G.silindir(0.20, 0.42, 0.06, 0.05, 0.07, 0.10, 7, '#b56d44', THREE);
    return G.bitir(THREE);
  })();

  // 12) Taze tezek kalıpları / istifi (tezek yapan köylünün önünde)
  const tezekGeo = (() => {
    const G = new GeoTopla();
    G.silindir(0, 0.10, 0, 0.42, 0.38, 0.18, 7, '#4c3a29', THREE);
    G.silindir(0.03, 0.26, -0.02, 0.34, 0.28, 0.16, 7, '#5c4632', THREE);
    G.silindir(-0.02, 0.40, 0.02, 0.24, 0.16, 0.14, 7, '#473626', THREE);
    // Yere kurumaya dizilmiş yassı tezek kekleri
    G.silindir(0.54, 0.04, 0.14, 0.16, 0.15, 0.07, 6, '#584430', THREE);
    G.silindir(0.46, 0.04, -0.22, 0.15, 0.14, 0.07, 6, '#4d3a28', THREE);
    return G.bitir(THREE);
  })();

  // 13) Siyah-beyaz futbol topu (çocukların sahadaki topu)
  const topGeo = (() => {
    const G = new GeoTopla();
    G.kutu(0, 0.15, 0, 0.26, 0.26, 0.26, '#f4f4f0', THREE);
    G.kutu(0, 0.15, 0, 0.275, 0.12, 0.12, '#222428', THREE);
    G.kutu(0, 0.15, 0, 0.12, 0.275, 0.12, '#222428', THREE);
    G.kutu(0, 0.15, 0, 0.12, 0.12, 0.275, '#222428', THREE);
    return G.bitir(THREE);
  })();

  k = {
    malzeme,
    cobanGeo, kadinGeo, yasliGeo, cocukGeo,
    bidonGeo, tezekGeo, topGeo,
  };
  _onbellek.set(THREE, k);
  return k;
}

// Modül düzeyinde gece ve ses paylaşımı
let _hariciGece = null;
let _ortakSes = null;
export function koyHayatiGeceAyarla(gece) {
  _hariciGece = Number.isFinite(gece) ? Math.max(0, Math.min(1, gece)) : null;
}

function sesAl(secSes) {
  if (secSes) return secSes;
  if (_ortakSes) return _ortakSes;
  if (typeof window === 'undefined') return null;
  try { _ortakSes = hayvanSesiKur(null); } catch { _ortakSes = null; }
  return _ortakSes;
}

// Canlı saat bilgisini oku (önce verilen saatAl, sonra #saatGosterge / URL)
function saatOku(saatAl) {
  if (typeof saatAl === 'function') {
    const s = saatAl();
    if (Number.isFinite(s)) return s;
  }
  if (typeof window !== 'undefined') {
    if (Number.isFinite(window.__oyun?.saat)) return window.__oyun.saat;
    const el = document.getElementById?.('saatGosterge');
    const txt = el?.textContent?.trim();
    if (txt && txt.includes(':')) {
      const [sa, dk] = txt.split(':').map(Number);
      if (Number.isFinite(sa) && Number.isFinite(dk)) return sa + dk / 60;
    }
    try {
      const qs = new URLSearchParams(window.location.search).get('saat');
      if (qs !== null && qs !== '') {
        const n = Number(qs);
        if (Number.isFinite(n)) return n;
      }
    } catch {}
  }
  return 14.0;
}

// ---------------- AVLU EŞYASI: biçimler (köy yapılarının malzemesi ve desenleriyle; +Z ön, taban y = 0, metre) ----------------
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const RK = (h) => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));
const TN = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const EC = {
  kabuk: RK('#5a4a3a'), kesik: RK('#b8976a'), tahta: RK('#7d6246'), tahta2: RK('#695039'), ot: RK('#a8935f'), ot2: RK('#93814f'), ip: RK('#6f5a34'), mavi: RK('#3a62a0'), beyaz: RK('#d9d6cd'), gri: RK('#8d9390'), brKir: RK('#a39f90'), brMavi: RK('#5d7488'), brYesil: RK('#68745a'), brHaki: RK('#857a5a'), // güneşte solmuş, tozlu branda
 
  tezek: RK('#4b3b2c'), tezek2: RK('#5d4935'), gubre: RK('#3b2f23'), camur: RK('#9a8468'), kul: RK('#8f8c86'), is: RK('#1d1a18'), beton: RK('#a9a59b'), su: RK('#3f5a63'), metal: RK('#6f7275'), pas: RK('#6d4a35'),
  lastik: RK('#232323'), kirmizi: RK('#a23a2e'), makMavi: RK('#2f5c9e'), briket: RK('#9c9a93'), toprak: RK('#6b5743'), yesil: RK('#55743a'), yesil2: RK('#6f8a45'), galvaniz: RK('#a3a7a8'), siyah: RK('#272727'), acik: RK('#ece9e0'),
};
class EsyaOrgu { // köşe biriktirici; köşe düzeni koy-yapilari.js ile aynı (position, normal, color, desen)
  constructor(sade) { this.sade = sade; this.P = []; this.N = []; this.C = []; this.D = []; this.I = []; this.q = 1; }
  h() { this.q = (Math.imul(this.q, 1664525) + 1013904223) >>> 0; return this.q / 4294967296; } // tohumlu
  yuz(K, c, d = 0, ic = null, N = null) { // dışbükey yüz; ic: içeride kalan nokta (yüz ondan uzağa bakar); c: renk ya da köşe başına renk
    let nx = 0, ny = 0, nz = 0, mx = 0, my = 0, mz = 0; const m = K.length;
    for (let i = 0; i < m; i++) { const a = K[i], b = K[(i + 1) % m]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); mx += a[0] / m; my += a[1] / m; mz += a[2] / m; }
    const L = Math.hypot(nx, ny, nz); if (L < 1e-9) return; nx /= L; ny /= L; nz /= L;
    const ters = ic && nx * (mx - ic[0]) + ny * (my - ic[1]) + nz * (mz - ic[2]) < 0; if (ters) { nx = -nx; ny = -ny; nz = -nz; }
    const b0 = this.D.length;
    for (let i = 0; i < m; i++) { const k = ters ? m - 1 - i : i, v = K[k], n = N ? N[k] : [nx, ny, nz], q = c[0].length ? c[k] : c; this.P.push(v[0], v[1], v[2]); this.N.push(n[0], n[1], n[2]); this.C.push(q[0], q[1], q[2]); this.D.push(d); }
    for (let i = 1; i < m - 1; i++) this.I.push(b0, b0 + i, b0 + i + 1);
  }
  // yönlü kutu: merkez (x, y, z), tam boylar, dönüş (önce z, sonra x, sonra y); alt yüz yalnız istenince
  kutu(x, y, z, w, h, l, c, d = 0, { rx = 0, ry = 0, rz = 0, alt = false, dar = 1 } = {}) { // dar: üst yüzün oranı
    const cz = Math.cos(rz), sz = Math.sin(rz), cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry);
    const D = (a, b, e) => { const x1 = a * cz - b * sz, y1 = a * sz + b * cz, y2 = y1 * cx - e * sx, z2 = y1 * sx + e * cx; return [x + x1 * cy + z2 * sy, y + y2, z - x1 * sy + z2 * cy]; };
    const p = [], ic = [x, y, z]; for (const v of [-1, 1]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const k = v > 0 ? dar : 1; p.push(D((a * w * k) / 2, (v * h) / 2, (b * l * k) / 2)); }
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.yuz([p[i], p[j], p[j + 4], p[i + 4]], c, d, ic); }
    this.yuz([p[4], p[5], p[6], p[7]], c, d, ic); if (alt || rx || rz) this.yuz([p[0], p[1], p[2], p[3]], c, d, ic);
  }
  // A'dan B'ye silindir; uc: uçların rengi (null: kapaksız), yum: yanlar yumuşak
  sil(A, B, r, n, c, uc = c, d = 0, { r2 = r, yum = true, don = 0, tek = false } = {}) {
    const ex = B[0] - A[0], ey = B[1] - A[1], ez = B[2] - A[2], L = Math.hypot(ex, ey, ez) || 1, u = [ex / L, ey / L, ez / L], t = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let a = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]]; const l = Math.hypot(...a); a = a.map((v) => v / l); const b = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]];
    const yon = (i) => { const f = (i / n) * 6.28318 + don, k = Math.cos(f), s = Math.sin(f); return [a[0] * k + b[0] * s, a[1] * k + b[1] * s, a[2] * k + b[2] * s]; }, nok = (M, v, q) => [M[0] + v[0] * q, M[1] + v[1] * q, M[2] + v[2] * q], ic = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2], U = [], V = [];
    for (let i = 0; i < n; i++) { const p = yon(i), q = yon(i + 1); U.push(nok(A, p, r)); V.push(nok(B, p, r2)); this.yuz([nok(A, p, r), nok(A, q, r), nok(B, q, r2), nok(B, p, r2)], c, d, ic, yum ? [p, q, q, p] : null); }
    if (uc) { if (r2 > 0.01) this.yuz(V, uc, d, ic); if (!tek) this.yuz(U, uc, d, ic); }
  }
  // düşey dönel yüzey: [[yarıçap, yükseklik], …]; oy: köşe oynaması (düzensiz yığın)
  torna(x, z, PR, n, c, d = 0, { oy = 0, ez = 1, y0 = 0 } = {}) {
    const S = PR.map(([r, h], j) => Array.from({ length: n }, (_, i) => { const f = (i / n) * 6.28318 + (oy && j % 2 ? 0.13 : 0), k = r * (1 + oy * (this.h() - 0.5)); return [x + Math.cos(f) * k, y0 + h * (1 + oy * 0.35 * (this.h() - 0.5)), z + Math.sin(f) * k * ez]; }));
    for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < n; i++) { const q = (i + 1) % n, cc = typeof c === 'function' ? c(j) : c, dd = typeof d === 'function' ? d(j) : d, r1 = PR[j + 1][0], r0 = PR[j][0], h0 = PR[j][1], h1 = PR[j + 1][1], f = ((i + 0.5) / n) * 6.28318, rm = (r0 + r1) / 2, dr = r1 - r0, dh = h1 - h0; // normal dışa: (dh, −dr)
      this.yuz(r1 < 0.01 ? [S[j][i], S[j][q], [x, y0 + h1, z]] : r0 < 0.01 ? [[x, y0 + h0, z], S[j + 1][q], S[j + 1][i]] : [S[j][i], S[j][q], S[j + 1][q], S[j + 1][i]], cc, dd, [x + Math.cos(f) * (rm - dh * 40), y0 + (h0 + h1) / 2 + dr * 40, z + Math.sin(f) * (rm - dh * 40) * ez]); }
  }
  geo(THREE) {
    const g = new THREE.BufferGeometry(), n = this.D.length; // tür ve ölçü köy yapılarıyla aynı: renk 0..1 bayt, normal bayt
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.N, (v) => Math.round(v * 127)), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(Uint8Array.from(this.C, (v) => Math.round(Math.min(1, Math.max(0, v)) * 255)), 3, true)); g.setAttribute('desen', new THREE.BufferAttribute(Uint8Array.from(this.D), 1));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
}
const DS = { TAS: 1, SIVA: 3, TEZEK: 4, SAC: 5, OT: 6, TOPRAK: 7, KERPIC: 10, BRANDA: 11, BETON: 12, TAHTA: 13 }; // koy-cephe.js D (0: düz renk)
// balya: 0,9 × 0,36 × 0,46 m; öne bakan yüzde iki ip
const balyaKoy = (o, x, y, z, ry, ip) => { const c = TN(EC.ot, 0.82 + 0.3 * o.h()); o.kutu(x, y + 0.18, z, 0.88, 0.35, 0.45, c, DS.OT, { ry }); if (ip && !o.sade) for (const k of [-0.22, 0.22]) o.kutu(x + k * Math.cos(ry), y + 0.18, z - k * Math.sin(ry), 0.02, 0.362, 0.462, EC.ip, 0, { ry }); };
function balyaIstifi(o, n, kat) { // n: sıra başına balya
  for (let k = 0; k < kat; k++) for (let i = 0; i < n; i++) for (const s of [-1, 1]) { if (k === kat - 1 && (i + (s > 0)) % 3 === 0) continue; balyaKoy(o, (i - (n - 1) / 2) * 0.91 + (o.h() - 0.5) * 0.06, k * 0.36, s * 0.24 + (o.h() - 0.5) * 0.05, (o.h() - 0.5) * 0.08, s > 0); }
}
function teker(o, x, z, r, w, yatik = null) { // ekseni x; yatik: yere yatık (merkez yüksekliği)
  const n = o.sade ? 8 : 12, A = yatik === null ? [x - w / 2, r, z] : [x, yatik - w / 2, z], B = yatik === null ? [x + w / 2, r, z] : [x, yatik + w / 2, z];
  o.sil(A, B, r, n, EC.lastik, EC.lastik); if (yatik !== null) { o.sil([x, yatik + w / 2, z], [x, yatik + w / 2 + 0.006, z], r * 0.56, n, EC.is, EC.is); return; }
  if (!o.sade) o.sil([x - w / 2 - 0.02, r, z], [x + w / 2 + 0.02, r, z], r * 0.55, 8, EC.metal, TN(EC.metal, 0.8));
}
function brandaOrt(o, w, l, y, sark, c) { // tepeyi örten, kenarları sarkan branda; üstünde taş ve lastik
  const n = o.sade ? 2 : 4, P = []; for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1, a = []; for (const v of [-1, -0.98, 0, 0.98, 1]) { const dis = Math.abs(v) === 1; a.push([u * (w / 2 + 0.03), dis ? y - sark * (0.75 + 0.5 * o.h()) : y + 0.03 + 0.1 * (1 - v * v) + 0.03 * o.h(), v * (l / 2 + (dis ? 0.07 : 0.03))]); } P.push(a); }
  const ic = [0, y - 3, 0]; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) o.yuz([P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]], TN(c, 0.96 + 0.07 * o.h()), DS.BRANDA, j === 0 || j === 3 ? [0, y - sark / 2, 0] : ic);
  for (const i of [0, n]) { const s = i ? 1 : -1, x = s * (w / 2 + 0.07), a = P[i]; o.yuz([[x, y - sark * 0.8, -l / 2], [x, y - sark * 1.1, l / 2], a[3], a[2], a[1]], TN(c, 0.86), DS.BRANDA, [0, y, 0]); }
  if (!o.sade) for (const [u, v] of [[-0.3, 0.1], [0.32, -0.12]]) teker(o, u * w, v * l, 0.3, 0.16, y + 0.2);
}
// uzunlamasına ot yığını: yanları dikçe, sırtı yuvarlak; br verilirse sırttan sarkan, eteği düzensiz branda (altında 30–60 cm ot görünür).
// Branda ayrı kabuktur: normali ve rengi köşeden köşeye yumuşak (desen 0; desenli yüzeyde yumuşak normal, dokuyu yatay kaydırıp titretir)
function otYigin(o, A, B, Y, br, n, kat) { // A, B: yarı boy ve yarı en; Y: yükseklik; n: çevredeki köşe; kat: branda ya da açık ot kuşağı
  const f1 = o.h() * 6.28, f2 = o.h() * 6.28, f3 = o.h() * 6.28, TAU = 6.28318, us = (q) => Math.sign(q) * Math.abs(q) ** 0.8, mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  const birim = (v) => { const L = Math.hypot(...v) || 1; return v.map((q) => q / L); };
  const nok = (f, t, dis = 0) => { // t: 0 yer, 0,4 yanın üstü, 1 sırt; dis: yüzeyden dışa pay
    const alt = Math.min(1, t / 0.4), fi = Math.max(0, (t - 0.4) / 0.6) * 1.5708, k = (1.02 - 0.07 * alt) * Math.cos(fi), c = us(Math.cos(f)), z = us(Math.sin(f)), yum = 1 + 0.04 * Math.sin(2 * f + f1) + 0.03 * Math.sin(3 * f + f2) + 0.018 * Math.sin(5 * f + f3), x = c * A * (0.46 + 0.54 * k) * yum;
    const d = birim([c / A, 0, z / B]), y = Y * (0.54 * alt + 0.46 * Math.sin(fi)) * (1 - 0.13 * alt * (x / A) ** 2 + 0.035 * alt * Math.sin((x / A) * 3.1 + f3)); return [x + d[0] * dis * Math.cos(fi), y + dis * Math.sin(fi), z * B * k * yum + d[2] * dis * Math.cos(fi)]; };
  const ic = [0, Y * 0.35, 0], otR = (t, f) => TN(mix(EC.ot2, EC.ot, 0.3 + 0.5 * t + 0.2 * Math.sin(3 * f + f1)), 0.7 + 0.26 * Math.min(1, t * 2.2) + 0.05 * Math.sin(4 * f + f2));
  // ot gövdesi: yüzün yatay yönü sabit (lif dokusu düzgün), dikeyde yumuşak
  const T = br ? (o.sade ? [-0.17, 0.42] : [-0.17, 0.12, 0.42]) : [-0.17, ...Array.from({ length: kat }, (_, j) => 0.2 + (0.8 * j) / (kat - 1))], G = T.map((t, j) => Array.from({ length: n }, (_, i) => { const f = (i / n) * TAU, p = nok(f, Math.max(0, t), br || j === T.length - 1 ? 0 : 0.1 * (o.h() - 0.5)); if (t < 0) p[1] = t * Y; return p; }));
  const egim = (t) => (t < 0.4 ? 0.12 : Math.sin(((t - 0.4) / 0.6) * 1.45));
  for (let j = 0; j < T.length - 1; j++) for (let i = 0; i < n; i++) { const q = (i + 1) % n, fo = ((i + 0.5) / n) * TAU, d = birim([us(Math.cos(fo)) / A, 0, us(Math.sin(fo)) / B]), N = (t) => { const e = egim(t), c = Math.sqrt(1 - e * e); return [d[0] * c, e, d[2] * c]; }, [a, b] = [N(T[j]), N(T[j + 1])], R = (t, w) => otR(Math.max(0, t), (w / n) * TAU); o.yuz([G[j][i], G[j][q], G[j + 1][q], G[j + 1][i]], [R(T[j], i), R(T[j], i + 1), R(T[j + 1], i + 1), R(T[j + 1], i)], DS.OT, ic, [a, a, b, b]); }
  if (!br) return;
  const etek = Array.from({ length: n }, (_, i) => { const f = (i / n) * TAU; return Math.min(0.62, Math.max(0.28, 0.43 + 0.08 * Math.sin(2 * f + f2) + 0.08 * Math.sin(5 * f + f1) + 0.16 * (o.h() - 0.5))) / (0.54 * Y) * 0.4; }), kiv = etek.map((_, i) => (i % 2 ? 1 : -1) * (0.35 + 0.65 * o.h()));
  const S = Array.from({ length: kat + 1 }, (_, j) => etek.map((e, i) => { const u = 1 - j / kat; return nok((i / n) * TAU, e + (1 - e) * (j / kat), 0.06 + 0.045 * u * u + (o.sade ? 0 : 0.055 * kiv[i] * u ** 0.9 + 0.028 * Math.sin(7 * ((i / n) * TAU) + 7 * u + f2) * Math.min(1, 4 * u * (1.15 - u)))); })); // eteğe doğru büyüyen kıvrım, yanda buruşuk
  const NN = S.map((L, j) => L.map((p, i) => { if (j === kat) return birim([us(Math.cos((i / n) * TAU)) ** 3 * 0.7, 1, 0]); const a = S[j][(i + 1) % n], b = S[j][(i + n - 1) % n], c = S[j + 1][i], d = S[Math.max(0, j - 1)][i], u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]], m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; return birim(m[0] * p[0] + m[1] * 0.6 + m[2] * p[2] < 0 ? m.map((q) => -q) : m); }));
  const CC = S.map((L, j) => L.map((p, i) => { const f = (i / n) * TAU, u = 1 - j / kat; return TN(mix(br, EC.camur, Math.min(0.6, 0.08 + 0.34 * u * u + 0.1 * Math.max(0, Math.sin(3 * f + 2.3 * u + f3)))), 0.93 + 0.05 * Math.sin(2 * f + 4 * u + f1) + (o.sade ? 0 : 0.085 * kiv[i] * u ** 0.7 + 0.05 * Math.sin(7 * f + 7 * u + f2))); }));
  for (let j = 0; j < kat; j++) for (let i = 0; i < n; i++) { const q = (i + 1) % n; o.yuz([S[j][i], S[j][q], S[j + 1][q], S[j + 1][i]], [CC[j][i], CC[j][q], CC[j + 1][q], CC[j + 1][i]], 0, ic, [NN[j][i], NN[j][q], NN[j + 1][q], NN[j + 1][i]]); }
  // yamaca yatık lastik: halka, ortasından branda görünür
  const lastik = (j, i, q) => { const p = S[j][i], m = NN[j][i], at = (w) => p.map((v, a) => v + m[a] * w), k = o.sade ? 7 : 11; o.sil(at(-0.03), at(0.12), q, k, EC.lastik, EC.lastik, 0, { tek: true }); o.sil(at(0.1), at(0.126), q * 0.55, k, CC[j][i], CC[j][i], 0, { tek: true }); };
  if (kat < 4) return;
  lastik(kat - 2, Math.floor(n * 0.17), 0.29); if (o.sade) return; lastik(kat - 2, Math.floor(n * 0.62), 0.27);
  for (const i of [Math.round(n * 0.2), Math.round(n * 0.32)]) { // sırtın üstünden aşan ip, ucunda taş
    const w = (n - i) % n, L = [...S.map((q, j) => [q[i], NN[j][i]]), ...S.slice(0, -1).map((q, j) => [q[w], NN[j][w]]).reverse()].map(([p, m]) => p.map((v, a) => v + m[a] * 0.022)); for (let j = 1; j < L.length; j++) o.sil(L[j - 1], L[j], 0.014, 3, EC.ip, null, 0, { yum: false });
    for (const [p, m] of [[S[0][i], NN[0][i]], [S[0][w], NN[0][w]]]) o.kutu(p[0] + m[0] * 0.05, p[1] - 0.12, p[2] + m[2] * 0.05, 0.2, 0.15, 0.17, TN(EC.briket, 0.62), 0, { ry: i, dar: 0.8, alt: true });
  }
  for (let i = 0; i < n; i++) if (o.h() < 0.3) { const p = nok((i / n) * TAU, 0, 0.1); o.kutu(p[0], 0.07, p[2], 0.2 + 0.14 * o.h(), 0.17, 0.19, TN(EC.briket, 0.5 + 0.2 * o.h()), 0, { ry: i, dar: 0.75 }); }
}
const giysi = (o, x, y, z, w, h, c, tur) => { // ipte çamaşır: ince kutular, altı hafif savruk
  const e = (o.h() - 0.5) * 0.16, k = { rx: e, alt: true }; if (tur === 'don') { for (const s of [-1, 1]) o.kutu(x + s * w * 0.27, y - h / 2, z + e * h * 0.4, w * 0.42, h, 0.02, c, DS.BRANDA, k); return; }
  o.kutu(x, y - h / 2, z + e * h * 0.4, w, h, 0.02, c, DS.BRANDA, k); if (tur === 'gomlek') for (const s of [-1, 1]) o.kutu(x + s * (w / 2 + 0.07), y - h * 0.32, z + e * h * 0.3, 0.13, h * 0.55, 0.02, TN(c, 0.93), DS.BRANDA, { rx: e, rz: s * 0.28, alt: true });
};
// a, b: yarı en (x) ve yarı derinlik (z). kucuk: yalnız yakında çizilir, araba takılmaz · tel: telefonda da konur · yaz: yalnız yazın · dik: yamaca yatmaz
// (0,5: iki ucun ortasında, 1: alçak köşede durur) · duz: dayandığı en dik eğim · cesit: çeşit sayısı · kaba: iri (seyrek yoklanır, kenarı da ölçülür)
const ESYA = {
  odun: { a: 1.2, b: 0.33, tel: 1, ciz(o) { // istiflenmiş kesik odun, uçları öne bakar
    if (o.sade) { o.kutu(0, 0.45, 0, 2.3, 0.9, 0.5, EC.kabuk, DS.TAHTA); for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) { const x = -0.95 + i * 0.38 + (k % 2) * 0.12, y = 0.17 + k * 0.28; o.yuz([[x - 0.12, y - 0.08, 0.262], [x + 0.1, y - 0.1, 0.262], [x + 0.12, y + 0.08, 0.262], [x - 0.09, y + 0.11, 0.262]], TN(EC.kesik, 0.75 + 0.35 * o.h()), 0, [0, 0.4, 0]); } }
    else for (let k = 0; k < 4; k++) for (let i = 0; i < 9 - (k > 2 ? 2 : k % 2); i++) { const r = 0.105 + 0.03 * o.h(), x = -1.04 + i * 0.26 + (k % 2) * 0.13 + (k > 2 ? 0.13 : 0), y = 0.12 + k * 0.215, u = 0.25 + 0.06 * o.h(); o.sil([x, y, -u], [x, y + (o.h() - 0.5) * 0.03, u], r, 6, TN(EC.kabuk, 0.75 + 0.5 * o.h()), TN(EC.kesik, 0.72 + 0.42 * o.h()), 0, { don: o.h() * 6 }); }
    for (const s of [-1, 1]) o.kutu(s * 1.2, 0.5, 0, 0.06, 1.0, 0.07, EC.tahta2, DS.TAHTA);
  } },
  kutuk: { a: 0.75, b: 0.6, kucuk: 1, ciz(o) { // yarma kütüğü, balta, yarılmış odunlar
    o.sil([0, 0, 0], [0, 0.42, 0], 0.23, o.sade ? 6 : 9, EC.kabuk, EC.kesik, 0, { tek: true, r2: 0.21 });
    o.kutu(0.04, 0.72, 0.05, 0.035, 0.7, 0.04, EC.tahta, DS.TAHTA, { rz: -0.42, rx: 0.1 }); o.kutu(-0.09, 0.42, 0.03, 0.17, 0.11, 0.035, EC.metal, 0, { rz: -0.42 });
    for (let i = 0; i < (o.sade ? 3 : 8); i++) { const f = i * 0.83 + 0.3, r = 0.42 + 0.22 * o.h(); o.kutu(Math.cos(f) * r, 0.06, Math.sin(f) * r * 0.85, 0.34, 0.1, 0.1, o.h() < 0.5 ? EC.kesik : EC.kabuk, DS.TAHTA, { ry: o.h() * 3 }); }
  } },
  balya: { a: 1.42, b: 0.52, tel: 1, ciz(o) { if (o.sade) { o.kutu(0, 0.36, 0, 2.72, 0.72, 0.94, EC.ot, DS.OT); o.kutu(-0.4, 0.9, 0.02, 1.75, 0.36, 0.9, TN(EC.ot, 0.9), DS.OT); } else balyaIstifi(o, 3, 3); } },
  balyaBranda: { a: 1.9, b: 0.58, tel: 1, cesit: 2, ciz(o, v) { if (o.sade) o.kutu(0, 0.7, 0, 3.6, 1.4, 0.94, EC.ot, DS.OT); else for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) balyaKoy(o, (i - 1.5) * 0.91 + (o.h() - 0.5) * 0.05, k * 0.36, s * 0.24, (o.h() - 0.5) * 0.06, s > 0 && k < 3); brandaOrt(o, 3.68, 0.98, 1.45, 0.4, v ? EC.brMavi : EC.brKir); } },
  otKume: { a: 1.5, b: 1.05, tel: 1, ciz(o) { otYigin(o, 1.38, 0.92, 1.2, null, o.sade ? 8 : 16, o.sade ? 3 : 6); } }, // örtüsüz küçük ot kümesi
  yigin: { a: 2.0, b: 1.28, tel: 1, cesit: 6, kaba: 1, duz: 0.22, ciz(o, v) { // 4 m'lik ot yığını: 0–3 solmuş brandalı, 4–5 örtüsüz
    const br = [EC.brKir, EC.brMavi, EC.brYesil, EC.brHaki][v] ?? null; otYigin(o, 1.78, 1.06, br ? 1.66 : 1.6, br, o.sade ? 12 : 28, o.sade ? 4 : 7);
  } },
  agil: { a: 3.35, b: 2.65, kaba: 1, duz: 0.14, ciz(o) { // ahır yanında ağaç dalından ağıl: kazıklar, eğri dallar, aralık duran dal kapı
    const K = [[-3.2, -2.5], [3.2, -2.5], [3.2, 2.5], [-3.2, 2.5]], yy = o.sade ? [0.4, 0.95] : [0.3, 0.62, 0.98], m = o.sade ? 3 : 5, dal = (A, B, q) => o.sil(A, B, q, m, TN(EC.kabuk, 0.85 + 0.6 * o.h()), EC.kesik, 0, { r2: q * 0.7, yum: true });
    for (let k = 0; k < 4; k++) { const [ax, az] = K[k], [bx, bz] = K[(k + 1) % 4], N = k % 2 ? 3 : 4, ka = Array.from({ length: N + 1 }, (_, i) => [ax + ((bx - ax) * i) / N, az + ((bz - az) * i) / N]);
      for (let i = 0; i < N; i++) { const [x, z] = ka[i], [x2, z2] = ka[i + 1]; dal([x, -0.35, z], [x + (o.h() - 0.5) * 0.12, 1.1 + 0.3 * o.h(), z + (o.h() - 0.5) * 0.12], 0.055);
        if (k === 2 && i === 1) { const u = [x2 - x, z2 - z], c = Math.cos(0.7), s = Math.sin(0.7), g = [x + u[0] * c * 0.96, z + u[0] * s * 0.96]; for (const y of yy) dal([x, y, z], [g[0], y + 0.03, g[1]], 0.026); dal([x, 0.3, z], [g[0], 1.0, g[1]], 0.026); dal([g[0], 0.12, g[1]], [g[0], 1.12, g[1]], 0.035); continue; } // kapı içeri aralık
        for (const y of yy) { const e = 0.16; dal([x - (x2 - x) * 0.05, y + (o.h() - 0.5) * e, z - (z2 - z) * 0.05], [x2 + (x2 - x) * 0.05, y + (o.h() - 0.5) * e, z2 + (z2 - z) * 0.05], 0.036); } } }
    o.kutu(0.6, 0.3, -2.05, 2.2, 0.3, 0.5, EC.tahta, DS.TAHTA); o.kutu(0.6, 0.42, -2.05, 2.05, 0.16, 0.38, EC.ot, DS.OT); for (const u of [-0.35, 1.55]) o.kutu(u, 0.08, -2.05, 0.08, 0.34, 0.42, EC.tahta2, DS.TAHTA); // yemlik
  } },
  kalak: { a: 0.95, b: 0.95, tel: 1, ciz(o) { // tezek kalağı: kurumuş tezekler halka halka, yukarı daralarak örülür
    const k = o.sade ? 4 : 7, PR = []; for (let j = 0; j < k; j++) { const t = j / k, r = 0.86 * Math.sqrt(1 - (t * 0.96) ** 2.2), h = 1.55 / k; PR.push([r, j * h], [r * 1.02, (j + 0.72) * h], [r * 0.93, (j + 0.98) * h]); } PR.push([0, 1.6]);
    o.torna(0, 0, PR, o.sade ? 7 : 11, () => TN(EC.tezek2, 0.72 + 0.5 * o.h()), DS.TEZEK, { oy: 0.05 }); if (!o.sade) for (let i = 0; i < 6; i++) { const f = i * 1.1 + 0.4; o.sil([Math.cos(f) * 0.84, 0.01, Math.sin(f) * 0.84], [Math.cos(f) * 0.84, 0.06, Math.sin(f) * 0.84], 0.1, 6, EC.tezek2, EC.tezek2, 0, { tek: true }); }
  } },
  serili: { a: 1.7, b: 1.0, kucuk: 1, yaz: 1, ciz(o) { // yere serilmiş, kuruyan tezek kekleri
    for (let i = 0; i < (o.sade ? 4 : 6); i++) for (let j = 0; j < (o.sade ? 3 : 4); j++) { const x = (i - (o.sade ? 1.5 : 2.5)) * (o.sade ? 0.85 : 0.58) + (o.h() - 0.5) * 0.12, z = (j - (o.sade ? 1 : 1.5)) * (o.sade ? 0.62 : 0.5) + (o.h() - 0.5) * 0.12, r = 0.14 + 0.06 * o.h(); if (o.h() < 0.1) continue; o.sil([x, -0.02, z], [x, 0.045, z], r, o.sade ? 5 : 6, TN(EC.tezek, 0.8 + 0.5 * o.h()), TN(EC.tezek2, 0.75 + 0.55 * o.h()), 0, { r2: r * 0.86, tek: true, don: o.h() * 6 }); }
  } },
  tandir: { a: 1.0, b: 0.75, tel: 1, ciz(o) { // çamurdan tandır, isli ağzı, yanında kül ve sac kapak
    const n = o.sade ? 8 : 14; o.torna(-0.25, 0, [[0.66, 0], [0.64, 0.28], [0.54, 0.48], [0.36, 0.56], [0.28, 0.56], [0.26, 0.36]], n, (j) => (j < 3 ? TN(EC.camur, 1 - j * 0.1) : EC.is), (j) => (j < 3 ? DS.KERPIC : 0)); o.yuz(Array.from({ length: n }, (_, i) => [-0.25 + Math.cos((i / n) * 6.28318) * 0.27, 0.38, Math.sin((i / n) * 6.28318) * 0.27]), TN(EC.is, 0.6), 0, [0, -5, 0]);
    o.torna(0.68, 0.3, [[0.3, 0], [0.2, 0.09], [0, 0.14]], 7, EC.kul, DS.TOPRAK, { oy: 0.3 }); o.sil([0.5, 0.3, -0.22], [0.53, 0.32, -0.25], 0.33, n, EC.is, TN(EC.metal, 0.6)); if (!o.sade) { o.kutu(-0.25, 0.14, 0.66, 0.5, 0.1, 0.2, TN(EC.briket, 0.85), DS.BETON); for (let i = 0; i < 5; i++) o.kutu(0.55 + o.h() * 0.3, 0.05, 0.05 + o.h() * 0.1, 0.4, 0.06, 0.06, EC.kabuk, 0, { ry: 0.3 + o.h() }); }
  } },
  yemlik: { a: 1.35, b: 0.45, tel: 1, ciz(o) { // tahta yemlik, içi ot
    for (const s of [-1, 1]) { o.kutu(0, 0.42, s * 0.33, 2.6, 0.36, 0.05, EC.tahta, DS.TAHTA, { rx: s * 0.22, alt: true }); o.kutu(s * 1.28, 0.42, 0, 0.05, 0.36, 0.66, EC.tahta2, DS.TAHTA, { alt: true }); for (const t of [-1, 1]) o.kutu(s * 1.1, 0.16, t * 0.26, 0.09, 0.34, 0.09, EC.tahta2, DS.TAHTA); }
    const n = o.sade ? 3 : 6; for (let i = 0; i < n; i++) o.kutu((i - (n - 1) / 2) * (2.4 / n), 0.5 + 0.05 * o.h(), 0, 2.5 / n, 0.26 + 0.14 * o.h(), 0.52, TN(EC.ot, 0.75 + 0.4 * o.h()), DS.OT, { dar: 0.55, ry: (o.h() - 0.5) * 0.3 });
  } },
  yalak: { a: 1.1, b: 0.42, tel: 1, ciz(o) { // beton su yalağı, boru ve musluk
    for (const s of [-1, 1]) { o.kutu(0, 0.24, s * 0.34, 2.1, 0.48, 0.1, EC.beton, DS.BETON); o.kutu(s * 1.0, 0.24, 0, 0.1, 0.48, 0.6, EC.beton, DS.BETON); } o.yuz([[-0.96, 0.39, -0.3], [0.96, 0.39, -0.3], [0.96, 0.39, 0.3], [-0.96, 0.39, 0.3]], EC.su, 0, [0, -5, 0]);
    o.sil([0.8, 0, -0.42], [0.8, 0.86, -0.42], 0.025, 5, EC.metal, EC.metal, 0, { tek: true }); o.sil([0.8, 0.84, -0.44], [0.8, 0.82, -0.12], 0.022, 5, EC.metal, EC.metal);
  } },
  gubre: { a: 1.5, b: 1.2, tel: 1, ciz(o) { // ahır önünde gübre yığını, saplı dirgen
    o.torna(0, 0, [[1.45, 0], [1.2, 0.3], [0.75, 0.6], [0.3, 0.76], [0, 0.8]], o.sade ? 8 : 13, (j) => TN(EC.gubre, 0.85 + 0.35 * o.h()), DS.TOPRAK, { oy: 0.24, ez: 0.8 });
    for (let i = 0; i < (o.sade ? 3 : 12); i++) { const f = o.h() * 6.28, r = 0.3 + o.h() * 0.7; o.kutu(Math.cos(f) * r, 0.76 - r * 0.42, Math.sin(f) * r * 0.8, 0.34, 0.03, 0.05, EC.ot2, DS.OT, { ry: o.h() * 3, rz: (o.h() - 0.5) * 0.8 }); }
    o.sil([0.15, 0.62, 0.1], [0.62, 1.85, 0.32], 0.02, 5, EC.tahta, EC.tahta);
  } },
  varil: { a: 0.62, b: 0.36, dik: 1, duz: 0.16, tel: 1, ton: 1, ciz(o) { // biri dik, öbürü boyu kısa su varili (renk: örneğin rengi)
    const n = o.sade ? 7 : 11; for (const [x, z, h, r, k] of [[-0.3, 0, 0.88, 0.29, 1], [0.34, 0.04, 0.62, 0.23, 0.85]]) { const PR = o.sade ? [[r, 0], [r, h]] : [[r * 0.95, 0], [r, 0.06], [r, h * 0.32], [r * 1.05, h * 0.35], [r, h * 0.38], [r, h * 0.64], [r * 1.05, h * 0.67], [r, h * 0.7], [r, h * 0.95], [r * 0.93, h]]; o.torna(x, z, PR, n, TN([1, 1, 1], 0.92 * k), 0); o.yuz(Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.28318) * r * 0.93, h - (k === 1 ? 0 : 0.12), z + Math.sin((i / n) * 6.28318) * r * 0.93]), k === 1 ? [0.8, 0.8, 0.8] : TN(EC.su, 0.8), 0, [0, -5, 0]); }
  } },
  camasir: { a: 1.95, b: 0.3, tel: 1, cesit: 2, dik: 0.5, duz: 0.13, ciz(o, v) { // iki direk arasında ip, üstünde çamaşır
    for (const s of [-1, 1]) { o.kutu(s * 1.85, 0.8, 0, 0.07, 2.25, 0.07, EC.tahta2, DS.TAHTA); o.kutu(s * 1.85, 1.86, 0, 0.05, 0.05, 0.5, EC.tahta2, DS.TAHTA, { alt: true }); }
    const y = (x) => 1.86 - 0.1 * (1 - (x / 1.85) ** 2); for (const z of [-0.2, 0.2]) for (let i = 0; i < 4; i++) { const x0 = -1.85 + i * 0.925, x1 = x0 + 0.925; o.sil([x0, y(x0), z], [x1, y(x1), z], 0.008, 3, EC.acik, null); }
    const R = ['#d8d3c6', '#8c2f35', '#33507e', '#c9b27a', '#4b6b57', '#b9bcc0', '#6e4a6b', '#2d3138'].map(RK), L = v ? [[-1.35, 0.8, 0.95, 0, ''], [-0.45, 0.42, 0.6, 2, 'gomlek'], [0.2, 0.36, 0.85, 7, 'don'], [0.75, 0.3, 0.4, 5, ''], [1.3, 0.46, 0.55, 1, 'gomlek']] : [[-1.4, 0.4, 0.55, 5, 'gomlek'], [-0.7, 0.42, 0.6, 1, 'gomlek'], [0.0, 0.5, 0.75, 3, ''], [0.95, 1.05, 1.1, 0, '']];
    for (const [x, w, h, c, t] of L) giysi(o, x, y(x) + 0.01, 0.2, w, h, TN(R[c], 0.95), t); if (!o.sade) for (const [x, w, h, c, t] of [[-1.0, 1.0, 1.05, v ? 4 : 6, ''], [0.3, 0.7, 0.8, v ? 3 : 0, ''], [1.15, 0.34, 0.8, 2, 'don']]) giysi(o, x, y(x) + 0.01, -0.2, w, h, TN(R[c], 0.95), t);
  } },
  elArabasi: { a: 0.36, b: 0.85, ciz(o) { // el arabası: tekeri önde, içi toprak ya da gübre
    const c = EC.makMavi, A = [[-0.22, 0.3, -0.25], [0.22, 0.3, -0.25], [0.2, 0.3, 0.3], [-0.2, 0.3, 0.3]], B = [[-0.34, 0.6, -0.42], [0.34, 0.6, -0.42], [0.3, 0.56, 0.52], [-0.3, 0.56, 0.52]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; o.yuz([A[i], A[j], B[j], B[i]], c, 0, [0, 0.45, 0]); o.yuz([A[i], A[j], B[j], B[i]].map(([x, y, z]) => [x * 0.96, y, z * 0.97]), TN(c, 0.5), 0, [0, 9, 0].map((v, q) => (q === 1 ? 0.45 : (A[i][q] + A[j][q]) * 3))); } o.yuz(A, TN(c, 0.6), 0, [0, 9, 0]); o.kutu(0, 0.5, 0.02, 0.5, 0.16, 0.7, EC.toprak, DS.TOPRAK, { dar: 0.5 });
    teker(o, 0, 0.66, 0.19, 0.08); for (const s of [-1, 1]) { o.sil([s * 0.1, 0.2, 0.68], [s * 0.27, 0.5, -0.84], 0.018, 5, EC.metal, EC.metal); o.kutu(s * 0.22, 0.17, -0.3, 0.03, 0.34, 0.03, EC.metal); }
  } },
  pulluk: { a: 0.75, b: 1.05, ciz(o) { // üç kulaklı pulluk: çatı, okuma demirleri, kulaklar
    o.kutu(0, 0.62, 0, 0.09, 0.09, 1.9, EC.makMavi, 0, { ry: 0.38, alt: true }); o.kutu(0, 0.62, 0.72, 1.0, 0.08, 0.08, EC.makMavi, 0, { alt: true }); for (const s of [-1, 1]) o.kutu(s * 0.2, 0.86, 0.72, 0.05, 0.55, 0.07, EC.makMavi, 0, { rz: s * 0.3, alt: true });
    for (const i of [-1, 0, 1]) { const z = i * 0.62, x = i * 0.25; o.kutu(x, 0.36, z, 0.05, 0.5, 0.08, EC.makMavi, 0, { alt: true }); o.kutu(x + 0.14, 0.17, z + 0.05, 0.36, 0.3, 0.035, EC.pas, 0, { ry: -0.6, rx: -0.45, alt: true }); if (!o.sade) o.kutu(x - 0.02, 0.05, z + 0.2, 0.2, 0.03, 0.22, EC.metal, 0, { ry: -0.5 }); }
  } },
  romork: { a: 2.75, b: 1.05, tel: 1, ciz(o) { // tek dingilli römork, içi ot; oku yere dayalı
    const c = EC.kirmizi; o.kutu(-0.35, 0.72, 0, 3.6, 0.1, 1.8, TN(c, 0.6), 0, { alt: true }); for (const s of [-1, 1]) { o.kutu(-0.35, 0.98, s * 0.9, 3.6, 0.5, 0.04, c, 0, { alt: true }); o.kutu(-0.35 + s * 1.8, 0.98, 0, 0.04, 0.5, 1.8, c, 0, { alt: true }); if (!o.sade) for (const u of [-1.6, -0.55, 0.5]) o.kutu(u - 0.05, 0.98, s * 0.93, 0.06, 0.5, 0.04, TN(c, 0.7), 0, { alt: true }); }
    o.sil([-0.6, 0.42, -0.88], [-0.6, 0.42, 0.88], 0.05, 5, EC.metal); for (const s of [-1, 1]) { const n = o.sade ? 8 : 12; o.sil([-0.6, 0.42, s * 0.78], [-0.6, 0.42, s * 1.0], 0.42, n, EC.lastik); if (!o.sade) o.sil([-0.6, 0.42, s * 0.76], [-0.6, 0.42, s * 1.02], 0.22, 8, EC.metal, TN(EC.beyaz, 0.7)); }
    for (const s of [-1, 1]) o.sil([1.45, 0.66, s * 0.6], [2.6, 0.5, 0], 0.045, 5, EC.metal); o.kutu(2.5, 0.25, 0, 0.07, 0.5, 0.07, EC.metal);
    const n = o.sade ? 2 : 5; for (let i = 0; i < n; i++) o.kutu(-0.35 + (i - (n - 1) / 2) * (3.4 / n), 1.3, 0, 3.7 / n, 0.42 + 0.3 * o.h(), 1.65, TN(EC.ot, 0.78 + 0.35 * o.h()), DS.OT, { dar: 0.62 });
  } },
  kumes: { a: 0.85, b: 0.6, dik: 1, duz: 0.16, tel: 1, ciz(o) { // tahta kümes: saç çatı, telli ön, tünek merdiveni
    o.kutu(0, 0.55, 0, 1.5, 0.7, 0.9, EC.tahta, DS.TAHTA, { alt: true }); for (const s of [-1, 1]) for (const t of [-1, 1]) o.kutu(s * 0.68, 0.1, t * 0.38, 0.08, 0.2, 0.08, EC.tahta2);
    o.yuz([[-0.68, 0.32, 0.455], [0.1, 0.32, 0.455], [0.1, 0.78, 0.455], [-0.68, 0.78, 0.455]], TN(EC.is, 0.9), 0, [0, 0.5, 0]); o.yuz([[0.25, 0.25, 0.455], [0.6, 0.25, 0.455], [0.6, 0.7, 0.455], [0.25, 0.7, 0.455]], TN(EC.is, 0.5), 0, [0, 0.5, 0]); if (!o.sade) for (let i = 1; i < 8; i++) o.kutu(-0.68 + i * 0.0975, 0.55, 0.46, 0.01, 0.46, 0.01, EC.galvaniz);
    o.yuz([[-0.85, 1.08, -0.55], [0.85, 1.08, -0.55], [0.85, 0.9, 0.6], [-0.85, 0.9, 0.6]], EC.galvaniz, DS.SAC, [0, 0, 0]); o.yuz([[-0.85, 1.06, -0.55], [0.85, 1.06, -0.55], [0.85, 0.88, 0.6], [-0.85, 0.88, 0.6]], TN(EC.galvaniz, 0.5), 0, [0, 9, 0]); o.kutu(0.42, 0.13, 0.62, 0.2, 0.03, 0.5, EC.tahta2, DS.TAHTA, { rx: 0.52, alt: true });
  } },
  briket: { a: 0.95, b: 0.5, tel: 1, ciz(o) { // artmış briket yığını
    for (let k = 0; k < (o.sade ? 1 : 3); k++) o.kutu(k === 2 ? -0.2 : 0, 0.2 * (k + (o.sade ? 1.5 : 0.5)), 0, (k === 2 ? 1.2 : 1.62), o.sade ? 0.6 : 0.196, 0.8 - k * 0.02, TN(EC.briket, 0.92 + 0.12 * o.h()), 2); for (let i = 0; i < (o.sade ? 1 : 4); i++) o.kutu(-0.5 + i * 0.36, 0.71, (o.h() - 0.5) * 0.4, 0.39, 0.19, 0.19, TN(EC.briket, 0.85 + 0.25 * o.h()), DS.BETON, { ry: o.h() * 0.9 }); if (!o.sade) o.kutu(0.78, 0.1, 0.42, 0.39, 0.19, 0.19, EC.briket, DS.BETON, { ry: 0.7 });
  } },
  kova: { a: 0.45, b: 0.3, dik: 1, duz: 0.16, kucuk: 1, ciz(o) { // kova, leğen, güğüm
    const kap = (x, z, r, r2, h, c, n = 9) => { o.torna(x, z, [[r, 0], [r2, h], [r2 * 0.93, h], [r * 0.93, 0.03]], n, (j) => (j < 2 ? c : TN(c, 0.5)), 0); o.yuz(Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.28318) * r * 0.93, 0.03, z + Math.sin((i / n) * 6.28318) * r * 0.93]), TN(c, 0.45), 0, [0, -5, 0]); };
    kap(-0.25, 0.02, 0.11, 0.15, 0.27, RK('#b9402f')); kap(0.18, 0.06, 0.2, 0.27, 0.13, RK('#3f77b5')); o.torna(-0.02, -0.16, [[0.12, 0], [0.13, 0.26], [0.07, 0.34], [0.08, 0.4], [0, 0.41]], 9, EC.galvaniz, 0);
  } },
  kulube: { a: 0.5, b: 0.6, dik: 1, duz: 0.18, ciz(o) { // köpek kulübesi, önünde yal kabı
    o.kutu(0, 0.32, -0.08, 0.76, 0.64, 0.92, EC.tahta, DS.TAHTA); for (const s of [-1, 1]) o.yuz([[0, 0.92, -0.62], [0, 0.92, 0.46], [s * 0.5, 0.58, 0.46], [s * 0.5, 0.58, -0.62]], EC.galvaniz, DS.SAC, [0, 0, 0]); for (const s of [-1, 1]) o.yuz([[-0.38, 0.64, s * 0.46 - 0.08], [0.38, 0.64, s * 0.46 - 0.08], [0, 0.9, s * 0.46 - 0.08]], EC.tahta2, DS.TAHTA, [0, 0.6, 0]);
    o.yuz([[-0.17, 0.02, 0.385], [0.17, 0.02, 0.385], [0.17, 0.42, 0.385], [0, 0.52, 0.385], [-0.17, 0.42, 0.385]], TN(EC.is, 0.6), 0, [0, 0.3, 0]); o.sil([0.36, 0, 0.5], [0.36, 0.08, 0.5], 0.1, 7, EC.metal, TN(EC.is, 1.5), 0, { tek: true });
  } },
  lastik: { a: 0.55, b: 0.4, kucuk: 1, ciz(o) { teker(o, -0.1, 0, 0.34, 0.2, 0.1); teker(o, -0.06, 0.03, 0.33, 0.19, 0.3); teker(o, 0.42, 0.05, 0.3, 0.17); } },
  bostan: { a: 2.2, b: 1.5, yaz: 1, duz: 0.16, ciz(o) { // küçük bostan: karıklar, sebze, çubuk çit
    for (let j = 0; j < 4; j++) { const z = -1.05 + j * 0.7; o.kutu(0, 0.03, z, 4.0, 0.2, 0.44, TN(EC.toprak, 0.85 + 0.2 * o.h()), DS.TOPRAK, { dar: 0.8 }); const n = o.sade ? 5 : 8; for (let i = 0; i < n; i++) { if (o.h() < 0.08) continue; const x = -1.8 + (i * 3.6) / (n - 1) + (o.h() - 0.5) * 0.1, r = 0.11 + 0.08 * o.h(), h = (j % 2 ? 0.2 : 0.36) * (0.8 + 0.5 * o.h()); o.torna(x, z, [[r * 0.5, 0.1], [r * 1.25, 0.1 + h * 0.5], [0, 0.12 + h]], o.sade ? 3 : 4, () => TN(j % 2 ? EC.yesil2 : EC.yesil, 0.7 + 0.6 * o.h()), DS.OT, { oy: 0.5 }); } }
    for (const [x, z, w, l] of [[0, -1.45, 4.3, 0], [0, 1.45, 4.3, 0], [-2.15, 0, 0, 2.9], [2.15, 0, 0, 2.9]]) { const n = w ? 4 : 3; for (let i = 0; i < n; i++) o.kutu(x + (w ? (i / (n - 1) - 0.5) * w : 0), 0.3, z + (l ? (i / (n - 1) - 0.5) * l : 0), 0.05, 0.75, 0.05, EC.tahta2); if (!o.sade) o.kutu(x, 0.52, z, w || 0.025, 0.04, l || 0.025, EC.tahta, 0, { alt: true }); }
  } },
  saman: { a: 1.3, b: 1.0, kucuk: 1, ciz(o) { // yere dökülmüş saman kırıntısı (yemliğin ve istifin önünde)
    for (let i = 0; i < 64; i++) { const f = o.h() * 6.28, r = o.h() ** 0.7, x = Math.cos(f) * r * 1.25, z = Math.sin(f) * r * 0.95, a = o.h() * 3.1, l = 0.06 + 0.1 * o.h(), w = 0.008 + 0.012 * o.h(), y = 0.025 + 0.02 * o.h(), c = Math.cos(a), s = Math.sin(a); o.yuz([[x - c * l - s * w, y, z - s * l + c * w], [x + c * l - s * w, y + 0.012, z + s * l + c * w], [x + c * l + s * w, y + 0.012, z + s * l - c * w], [x - c * l + s * w, y, z - s * l - c * w]], TN(EC.ot, 0.8 + 0.6 * o.h()), 0, [x, -9, z]); }
  } },
};
const ESYA_TUR = Object.keys(ESYA);
export const esyaCiz = (tur, sade, THREE, v = 0) => { const o = new EsyaOrgu(sade); o.q = 7919 + ESYA_TUR.indexOf(tur) * 131 + v * 17; ESYA[tur].ciz(o, v); return o.geo(THREE); }; // deneme betiği de kullanır
// tür (ve çeşit) → [ayrıntılı, sade] geometri; telefonda ikisi de sade
function esyaGeolari(THREE, mobil) {
  const K = kaynakAl(THREE), ad = mobil ? 'esyaMobil' : 'esyaMasa'; if (K[ad]) return K[ad]; const G = {};
  for (const t of ESYA_TUR) { if (mobil && !ESYA[t].tel) continue; for (const v of ESYA[t].cesit ? Array(ESYA[t].cesit).keys() : ['']) { const s = esyaCiz(t, true, THREE, +v); G[t + v] = [mobil ? s : esyaCiz(t, false, THREE, +v), s]; } }
  return (K[ad] = G);
}

// ---------------- Ana kurucu ----------------
export function koyHayatiKur(koy, zemin, THREE, sec = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const mobil = !!sec.mobil;
  const yolMu = typeof sec.yolMu === 'function' ? sec.yolMu : () => false;
  const binaMi = typeof sec.binaMi === 'function' ? sec.binaMi : () => false;
  const saatAl = sec.saatAl ?? null;

  const K = kaynakAl(THREE);
  const kx = koy.x ?? 0, kz = koy.z ?? 0;
  const binalar = Array.isArray(koy.binalar) ? koy.binalar : [];
  const cesmeler = Array.isArray(koy.cesme) ? koy.cesme : [];
  const mezarliklar = Array.isArray(koy.mezarlik) ? koy.mezarlik : [];
  const sahalar = Array.isArray(koy.saha) ? koy.saha : [];
  const yollar = Array.isArray(koy.yollar) ? koy.yollar : [];

  const yer = (x, z) => {
    const y = zemin?.y ? zemin.y(x, z) : 0;
    return Number.isFinite(y) ? y : 0;
  };
  const camurMu = (x, z) => {
    if (zemin?.zeminTuru && zemin.zeminTuru(x, z) === 'camur') return true;
    if (zemin?.camur && zemin.camur(x, z) > 0.14) return true;
    return false;
  };
  const mezarliktaMi = (x, z) => {
    for (const m of mezarliklar) {
      if (m.length >= 3 && icindeCokgen(x, z, m)) return true;
    }
    return false;
  };
  const dikMi = (x, z, maxEgim = 0.42) => {
    const dx = Math.abs(yer(x + 2, z) - yer(x - 2, z)) * 0.25;
    const dz = Math.abs(yer(x, z + 2) - yer(x, z - 2)) * 0.25;
    return dx > maxEgim || dz > maxEgim;
  };
  // Yol, bina, çamur, mezarlık ve dik eğimden arınmış güvenli konum testi
  const uygunMu = (x, z, r = 1.0, maxEgim = 0.42) => {
    if (yolMu(x, z) || binaMi(x, z) || camurMu(x, z) || mezarliktaMi(x, z)) return false;
    if (dikMi(x, z, maxEgim)) return false;
    if (r > 0.75) {
      if (yolMu(x + r, z) || yolMu(x - r, z) || yolMu(x, z + r) || yolMu(x, z - r)) return false;
      if (binaMi(x + r, z) || binaMi(x - r, z) || binaMi(x, z + r) || binaMi(x, z - r)) return false;
      if (camurMu(x + r, z) || camurMu(x - r, z) || camurMu(x, z + r) || camurMu(x, z - r)) return false;
    }
    return true;
  };

  // Köy binalarını hızlıca özetle (en çok ~120 örnekleyerek ≤ 1 ms tut)
  const evler = [], ahirlar = [];
  const adimB = Math.max(1, Math.floor(binalar.length / 120));
  const mesafeler = [];
  for (let i = 0; i < binalar.length; i++) {
    const b = binalar[i], p = b?.taban;
    if (!p || p.length < 3) continue;
    const d0 = Math.hypot(p[0][0] - kx, p[0][1] - kz);
    mesafeler.push(d0);
    if (i % adimB !== 0 && b.tur !== 'ahir') continue;
    let cx = 0, cz = 0;
    for (const q of p) { cx += q[0]; cz += q[1]; }
    cx /= p.length; cz /= p.length;
    let rMax = 3;
    for (const q of p) rMax = Math.max(rMax, Math.hypot(q[0] - cx, q[1] - cz));
    const o = { cx, cz, r: Math.min(rMax, 18), d: Math.hypot(cx - kx, cz - kz), tur: b.tur };
    if (b.tur === 'ahir') ahirlar.push(o);
    else if (b.tur !== 'cami' && b.tur !== 'okul') evler.push(o);
  }
  mesafeler.sort((a, b) => a - b);
  const r50 = mesafeler.length ? mesafeler[Math.floor(mesafeler.length * 0.5)] : 45;
  const r88 = mesafeler.length ? mesafeler[Math.floor(mesafeler.length * 0.88)] : 75;
  // Büyük köylerde (Karabulak vb.) hem merkez/orta kuşakta hem dış yamaçta yaşam olsun
  const rSuru = Math.max(38, Math.min(260, r88 > 240 ? r50 * 0.72 : r88 + 26));

  // Örneklenmiş köy içi yol noktaları (yaşlılar ve çeşme yönelimi için)
  const yolNoktalari = [];
  for (const yl of yollar) {
    if (!Array.isArray(yl)) continue;
    for (let i = 0; i < yl.length; i += 2) {
      const [px, pz] = yl[i];
      if (Math.hypot(px - kx, pz - kz) < Math.max(220, r88 + 40)) {
        const b = yl[Math.min(yl.length - 1, i + 1)];
        const tx = b[0] - px, tz = b[1] - pz, L = Math.hypot(tx, tz) || 1;
        yolNoktalari.push({ x: px, z: pz, tx: tx / L, tz: tz / L });
        if (yolNoktalari.length >= 90) break;
      }
    }
    if (yolNoktalari.length >= 90) break;
  }

  // Konum çakışma listesi (küçük, ~90 kayıt)
  const dolu = [];
  const bosMu = (x, z, minD = 1.1) => {
    const m2 = minD * minD;
    for (let i = 0; i < dolu.length; i++) {
      const dx = dolu[i][0] - x, dz = dolu[i][1] - z;
      if (dx * dx + dz * dz < m2) return false;
    }
    return true;
  };
  const yerles = (x, z) => { dolu.push([x, z]); };

  // Yakındaki boş bir noktayı spiral taramayla bul
  function yakinBosBul(ox, oz, rMin, rMax, rKoruma = 1.0, maxEgim = 0.42, tohum = 1, minAra = 1.1) {
    const faz = H(ox, oz, tohum) * Math.PI * 2;
    for (let adim = 0; adim < 18; adim++) {
      const t = adim / 17;
      const r = rMin + (rMax - rMin) * t;
      const a = faz + adim * 2.39996; // altın açı
      const x = ox + Math.cos(a) * r, z = oz + Math.sin(a) * r;
      if (bosMu(x, z, minAra) && uygunMu(x, z, rKoruma, maxEgim)) return [x, z];
    }
    return null;
  }

  // ---------------- 1) KOYUN SÜRÜSÜ + ÇOBAN + KANGAL KÖPEKLERİ ----------------
  // Masaüstü: 24–54 koyun (bina sayısına göre), telefon: yarısı (12–27)
  const buyukKoy = binalar.length >= 120;
  const bazKoyun = Math.min(54, Math.max(22, Math.round(22 + Math.sqrt(Math.max(1, binalar.length)) * 1.6)));
  const koyunHedef = mobil ? Math.max(11, Math.round(bazKoyun * 0.5)) : bazKoyun;
  const suruSayisi = (buyukKoy && !mobil) ? 2 : 1;

  const suruler = [];
  const koyunlar = [];
  const cobanlar = [];
  const kopekler = [];

  for (let sIdx = 0; sIdx < suruSayisi; sIdx++) {
    let sx = null, sz = null;
    const temelAci = H(kx, kz, 11 + sIdx * 17) * Math.PI * 2 + sIdx * Math.PI;
    const radAday = sIdx === 0
      ? [rSuru, rSuru + 24, rSuru - 22, rSuru + 52, 48, 85, 130]
      : [Math.min(340, r88 * 0.65), Math.min(300, r50 * 0.9), 150, 190];
    outer: for (const rr of radAday) {
      if (rr < 18) continue;
      for (let i = 0; i < 16; i++) {
        const a = temelAci + (i / 16) * Math.PI * 2;
        const cx = kx + Math.cos(a) * rr, cz = kz + Math.sin(a) * rr;
        // Sürü merası: geniş 5 m çaplı temiz otlak yamaç
        if (uygunMu(cx, cz, 3.8, 0.36) && uygunMu(cx + 5, cz, 2.0, 0.38) && uygunMu(cx - 5, cz, 2.0, 0.38)) {
          sx = cx; sz = cz; break outer;
        }
      }
    }
    if (sx === null) {
      const fb = yakinBosBul(kx, kz, 18, 120, 1.8, 0.46, 13 + sIdx, 2.0);
      if (fb) { sx = fb[0]; sz = fb[1]; }
    }
    if (sx === null) continue;

    const adet = sIdx === 0
      ? Math.ceil(koyunHedef / suruSayisi)
      : koyunHedef - Math.ceil(koyunHedef / suruSayisi);
    const suru = {
      ox: sx, oz: sz, x: sx, z: sz,
      yon: H(sx, sz, 21) * Math.PI * 2,
      faz: H(sx, sz, 22) * 10,
      sesSayac: 2.5 + H(sx, sz, 23) * 4,
      canSayac: 1.5 + H(sx, sz, 24) * 3,
    };
    suruler.push(suru);

    for (let i = 0; i < adet; i++) {
      const a = i * 2.39996 + H(sx, sz, 30 + i) * 0.5;
      const r = 1.6 + Math.sqrt((i + 0.5) / adet) * (6.5 + Math.min(8, adet * 0.18));
      let x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r;
      if (!uygunMu(x, z, 0.7, 0.44)) {
        const alt = yakinBosBul(sx, sz, 1.0, 14, 0.7, 0.44, 40 + i, 0.85);
        if (!alt) continue;
        x = alt[0]; z = alt[1];
      }
      yerles(x, z);
      const rKuzu = H(x, z, 41);
      const rRenk = H(z, x, 42);
      const olcek = rKuzu < 0.14 ? (0.64 + rKuzu * 0.6) : (0.88 + rKuzu * 0.24);
      // Akkaraman krem, bej ve arada Morkaraman koyu kahve/siyah koyun
      const renk = rRenk < 0.5 ? 0xffffff : rRenk < 0.7 ? 0xf0e4cc : rRenk < 0.86 ? 0x64412f : 0x43302a; // Akkaraman, kirli ak, Morkaraman kızılı ve koyusu
      koyunlar.push({
        suru, x, z, y: yer(x, z),
        offX: x - sx, offZ: z - sz,
        yon: H(x, z, 43) * Math.PI * 2,
        hedefYon: H(z, x, 44) * Math.PI * 2,
        olcek, renk,
        faz: H(x, z, 45) * Math.PI * 2,
        hiz: 0.22 + H(x, z, 46) * 0.25,
        otlama: H(x, z, 47) < 0.65,
        durumSure: 2 + H(x, z, 48) * 6,
      });
    }

    // Çoban (sürünün kenarında, sopasıyla)
    const cobYer = yakinBosBul(sx + 6, sz + 4, 2.5, 14, 0.8, 0.44, 51 + sIdx, 1.5);
    if (cobYer) {
      yerles(cobYer[0], cobYer[1]);
      cobanlar.push({
        suru, x: cobYer[0], z: cobYer[1], ox: cobYer[0], oz: cobYer[1],
        y: yer(cobYer[0], cobYer[1]),
        yon: Math.atan2(sx - cobYer[0], sz - cobYer[1]),
        faz: H(cobYer[0], cobYer[1], 52) * 6.28,
      });
    }

    // 1–2 Kangal çoban köpeği (sürüyü bekler; oyuncu yaklaşınca havlar)
    const kopekSay = mobil ? 1 : (sIdx === 0 ? 2 : 1);
    for (let dk = 0; dk < kopekSay; dk++) {
      const a = temelAci + (dk === 0 ? 0.9 : -1.4);
      const kpYer = yakinBosBul(sx + Math.cos(a) * 8, sz + Math.sin(a) * 8, 1.5, 13, 0.8, 0.44, 60 + sIdx * 5 + dk, 1.6);
      if (!kpYer) continue;
      yerles(kpYer[0], kpYer[1]);
      kopekler.push({
        suru,
        ox: kpYer[0], oz: kpYer[1],
        x: kpYer[0], z: kpYer[1], y: yer(kpYer[0], kpYer[1]),
        yon: H(kpYer[0], kpYer[1], 61) * Math.PI * 2,
        olcek: 0.96 + H(kpYer[0], kpYer[1], 62) * 0.14,
        faz: H(kpYer[0], kpYer[1], 63) * 6.28,
        havlaBekle: 0,
        havlaAn: 0,
      });
    }
  }

  // ---------------- 2) AVLU HAYVANLARI (HAVUZ): inek, buzağı, tavuk, horoz, kaz, avlu köpeği ----------------
  // Sayı köyün büyüklüğüyle artar ama sınırlıdır; hayvanlar oyuncunun çevresindeki evlerin yuvalarına dağıtılır (yuvaDagit), böylece
  // 500 evlik köyde de her sokakta hayvan görülür, kare başı iş büyümez.
  const pay = 0.4 + 0.6 * Math.min(1, binalar.length / 90), adet = (masa, tel) => Math.max(1, Math.round((mobil ? tel : masa) * pay));
  const avluHayvani = (n, s, f) => Array.from({ length: n }, (_, i) => { const h = (q) => H(kx + i * 3.7, kz + s * 11.3, q); return { yuva: null, yok: true, ox: kx, oz: kz, x: kx, z: kz, y: 0, yon: h(74) * 6.28, faz: h(76) * 6.28, durumSure: 1 + h(78) * 5, otlama: h(77) < 0.7, ...f(h, i) }; });
  const tavukRenkleri = [0xfff8ec, 0xb0622a, 0x8f431c, 0x9a5228, 0xe8d6b0, 0x3a2e28];
  const inekler = [...avluHayvani(adet(11, 4), 1, (h) => ({ buzagi: false, cins: Math.floor(h(73) * 6), olcek: 0.96 + h(75) * 0.14 })), ...avluHayvani(adet(5, 1), 2, (h) => ({ buzagi: true, cins: Math.floor(h(73) * 6), olcek: 0.58 + h(81) * 0.08 }))];
  const tavuklar = [false, true].flatMap((horoz) => avluHayvani(horoz ? adet(6, 2) : adet(42, 12), horoz ? 3 : 4, (h) => ({ horoz, olcek: horoz ? 1.05 : 0.9 + h(102) * 0.18, cil: h(108) < 0.2, renk: horoz ? 0xffffff : tavukRenkleri[Math.floor(h(103) * 6)], sekmeFaz: h(105) * 6.28, gagalama: h(106) < 0.45 })));
  const kazlar = avluHayvani(adet(9, 3), 5, (h) => ({ olcek: 0.94 + h(112) * 0.14, renk: h(113) < 0.45 ? 0xffffff : h(115) < 0.5 ? 0x8d857a : 0x6a5f55 })); // ak ya da boz sırtlı
  kopekler.push(...avluHayvani(adet(5, 2), 6, (h) => ({ avlu: true, suru: null, olcek: 0.8 + h(62) * 0.16, havlaBekle: 0, havlaAn: 0 })));
  const siraliEv = evler.slice().sort((a, b) => a.d - b.d);

  // ---------------- 4) YÜKLÜ / BAĞLI EŞEKLER ----------------
  const esekHedef = mobil ? 1 : Math.min(3, Math.max(2, Math.floor(binalar.length / 80) + 1));
  const esekler = [];
  const esekAday = [...ahirlar, ...siraliEv].slice(0, 30);
  for (let i = 0; i < esekAday.length && esekler.length < esekHedef; i++) {
    const e = esekAday[(i * 5 + 2) % esekAday.length];
    const p = yakinBosBul(e.cx, e.cz, e.r + 2.0, e.r + 8.5, 1.1, 0.36, 120 + i, 2.0);
    if (!p) continue;
    yerles(p[0], p[1]);
    esekler.push({
      x: p[0], z: p[1], y: yer(p[0], p[1]),
      yon: H(p[0], p[1], 121) * 6.28,
      olcek: 0.92 + H(p[0], p[1], 122) * 0.12,
      renk: ['#7d7973', '#6a625a', '#8a837a'][Math.floor(H(p[0], p[1], 123) * 3)],
      faz: H(p[0], p[1], 124) * 6.28,
    });
  }

  // ---------------- 5) KÖYLÜLER (ÇEŞME, TEZEK, YAŞLILAR, ÇOCUKLAR) ----------------
  const kadinlar = []; // çeşme başında su dolduran & avluda tezek kalıplayan
  const bidonlar = [];
  const tezekler = [];
  const yaslilar = [];
  const cocuklar = [];
  let futbolTopu = null;

  // 5a) Çeşme başında su dolduran köylüler + su bidonu/testi
  if (cesmeler.length) {
    const [cx, cz] = cesmeler[0];
    const kadinSay = mobil ? 1 : 2;
    for (let i = 0; i < kadinSay; i++) {
      const p = yakinBosBul(cx, cz, 1.8, 4.4, 0.7, 0.42, 130 + i, 1.1);
      if (!p) continue;
      yerles(p[0], p[1]);
      const yon = Math.atan2(cx - p[0], cz - p[1]);
      kadinlar.push({
        rol: 'cesme',
        x: p[0], z: p[1], y: yer(p[0], p[1]), yon,
        olcek: 0.94 + H(p[0], p[1], 131) * 0.08,
        renk: i === 0 ? 0xffffff : 0xf4e4d6,
        faz: H(p[0], p[1], 132) * 6.28,
      });
      if (i === 0) {
        const bx = p[0] + Math.sin(yon) * 0.55 + Math.cos(yon) * 0.35;
        const bz = p[1] + Math.cos(yon) * 0.55 - Math.sin(yon) * 0.35;
        if (!yolMu(bx, bz) && !binaMi(bx, bz)) {
          bidonlar.push({ x: bx, z: bz, y: yer(bx, bz), yon: yon + 0.4 });
        }
      }
    }
  }

  // 5b) Avluda tezek kalıplayan / istifleyen köylüler
  const tezekSay = mobil ? 1 : 2;
  for (let i = 0; i < siraliEv.length && tezekler.length < tezekSay; i++) {
    const e = siraliEv[(i * 4 + 1) % siraliEv.length];
    const p = yakinBosBul(e.cx, e.cz, e.r + 2.0, e.r + 7.5, 0.85, 0.36, 140 + i, 1.8);
    if (!p) continue;
    const yon = H(p[0], p[1], 141) * 6.28;
    const tx = p[0] + Math.sin(yon) * 0.85, tz = p[1] + Math.cos(yon) * 0.85;
    if (!uygunMu(tx, tz, 0.6, 0.38)) continue;
    yerles(p[0], p[1]); yerles(tx, tz);
    kadinlar.push({
      rol: 'tezek',
      x: p[0], z: p[1], y: yer(p[0], p[1]), yon,
      olcek: 0.96, renk: 0xf0e8dc,
      faz: H(p[0], p[1], 142) * 6.28,
    });
    tezekler.push({ x: tx, z: tz, y: yer(tx, tz), yon });
  }

  // 5c) Yol kenarında oturan yaşlılar (yoldan 2.4–4.5 m dışarıda, yola bakarak)
  const yasliHedef = mobil ? 2 : 4;
  for (let i = 0; i < yolNoktalari.length && yaslilar.length < yasliHedef; i += Math.max(1, Math.floor(yolNoktalari.length / 10))) {
    const yn = yolNoktalari[i];
    const nx = -yn.tz, nz = yn.tx;
    for (const taraf of [1, -1]) {
      const dist = 3.2 + H(yn.x, yn.z, 150 + i) * 1.6;
      const x = yn.x + nx * dist * taraf, z = yn.z + nz * dist * taraf;
      if (!uygunMu(x, z, 0.95, 0.36) || !bosMu(x, z, 2.2)) continue;
      yerles(x, z);
      const yon = Math.atan2(yn.x - x, yn.z - z);
      yaslilar.push({
        x, z, y: yer(x, z), yon,
        olcek: 0.96 + H(x, z, 151) * 0.08,
        renk: H(x, z, 152) < 0.5 ? 0xffffff : 0xeae2d6,
        faz: H(x, z, 153) * 6.28,
      });
      // Yanına bir yaşlı sohbet arkadaşı daha koy
      if (yaslilar.length < yasliHedef) {
        const x2 = x + yn.tx * 1.15, z2 = z + yn.tz * 1.15;
        if (uygunMu(x2, z2, 0.85, 0.38) && bosMu(x2, z2, 0.9)) {
          yerles(x2, z2);
          yaslilar.push({
            x: x2, z: z2, y: yer(x2, z2), yon: yon - 0.22 * taraf,
            olcek: 0.94, renk: 0xe6dfd2,
            faz: H(x2, z2, 154) * 6.28,
          });
        }
      }
      break;
    }
  }

  // 5d) Top oynayan çocuklar (köyde saha varsa orada, yoksa düz bir açık alanda)
  let sahaMerkez = null, sahaR = 6.5;
  if (sahalar.length && sahalar[0].length >= 3) {
    const q = sahalar[0];
    let sx = 0, sz = 0;
    for (const pt of q) { sx += pt[0]; sz += pt[1]; }
    sx /= q.length; sz /= q.length;
    if (uygunMu(sx, sz, 1.5, 0.35)) { sahaMerkez = [sx, sz]; sahaR = 9.0; }
  }
  if (!sahaMerkez) {
    // Köy merkezine yakın düz, yol/bina/çamursuz bir oyun açıklığı bul
    for (let r = 16; r <= 120 && !sahaMerkez; r += 10) {
      for (let i = 0; i < 12; i++) {
        const a = H(kx, kz, 160) * 6.28 + (i / 12) * Math.PI * 2;
        const cx = kx + Math.cos(a) * r, cz = kz + Math.sin(a) * r;
        if (uygunMu(cx, cz, 4.5, 0.25) && bosMu(cx, cz, 5.5)) {
          sahaMerkez = [cx, cz]; sahaR = 5.5; break;
        }
      }
    }
  }
  if (sahaMerkez) {
    const [ox, oz] = sahaMerkez;
    const cocukSay = mobil ? 2 : 4;
    // Ten rengini bozmadan sıcak tonlarda hafif kazak çeşitlemesi
    const kazakTint = [0xffffff, 0xf6dfd2, 0xfaeac8, 0xe6cec2];
    for (let i = 0; i < cocukSay; i++) {
      const a = (i / cocukSay) * Math.PI * 2 + 0.4;
      const x = ox + Math.cos(a) * (sahaR * 0.55), z = oz + Math.sin(a) * (sahaR * 0.55);
      if (!uygunMu(x, z, 0.65, 0.35)) continue;
      yerles(x, z);
      cocuklar.push({
        ox, oz, r: sahaR * 0.58, aci0: a,
        x, z, y: yer(x, z),
        yon: Math.atan2(ox - x, oz - z),
        olcek: 0.92 + H(x, z, 161) * 0.14,
        renk: kazakTint[i % kazakTint.length],
        faz: H(x, z, 162) * 6.28,
      });
    }
    if (cocuklar.length >= 2) {
      futbolTopu = {
        ox, oz, x: ox, z: oz, y: yer(ox, oz),
        hedefI: 0, kaynakI: 1, t: 0, sure: 1.4,
      };
    }
  }

  // ---------------- EVİN ÇEVRESİ: patika, avlu eşyası ve avlu hayvanları ----------------
  // Ev ev planlanır, ama yalnız oyuncu yaklaşınca (köy kurulumunu uzatmaz). Sonuç evin yerine bağlıdır: hangi yoldan gelinirse
  // gelinsin aynı çıkar. Eşya evin kendi payında durur (köşeleri başka eve daha yakın olamaz), böylece komşununkiyle çakışmaz.
  const EH = 24, evKova = new Map(), evAnah = (a, c) => (a + 32768) * 65536 + (c + 32768), evL = [];
  for (const b of binalar) {
    const p = b?.taban; if (!p || p.length < 3) continue; let cx = 0, cz = 0, r = 0; for (const q of p) { cx += q[0] / p.length; cz += q[1] / p.length; } for (const q of p) r = Math.max(r, Math.hypot(q[0] - cx, q[1] - cz));
    const e = { b, p, cx, cz, r, tur: b.tur, plan: null, yuva: null, patika: undefined, kutu: null }, k = evAnah(Math.floor(cx / EH), Math.floor(cz / EH)); evL.push(e); if (!evKova.has(k)) evKova.set(k, []); evKova.get(k).push(e);
  }
  const evYakin = (x, z, R, f) => { for (let a = Math.floor((x - R) / EH); a <= Math.floor((x + R) / EH); a++) for (let c = Math.floor((z - R) / EH); c <= Math.floor((z + R) / EH); c++) for (const e of evKova.get(evAnah(a, c)) ?? []) if (Math.abs(e.cx - x) < R && Math.abs(e.cz - z) < R) f(e); };
  // evin çerçevesi: kök kapının önü; n duvardan dışa, t duvar boyunca (eşyanın +x yönü); kapı koy-yapilari.js'ten gelir (b.kapi)
  function evKutu(e) {
    if (e.kutu) return e.kutu; const p = e.p, d = e.b.kapi; let ox, oz, nx, nz;
    if (d) { ox = d.x; oz = d.z; nx = d.nx; nz = d.nz; }
    else { let en = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L <= en) continue; en = L; ox = (a[0] + b[0]) / 2; oz = (a[1] + b[1]) / 2; nx = (b[1] - a[1]) / L; nz = -(b[0] - a[0]) / L; if ((ox - e.cx) * nx + (oz - e.cz) * nz < 0) { nx = -nx; nz = -nz; } } }
    const k = { ox, oz, nx, nz, tx: nz, tz: -nx, t0: 1e9, t1: -1e9, n0: 1e9, n1: -1e9, kw: d ? d.w / 2 : 0.5, yon: Math.atan2(nx, nz) };
    for (const [x, z] of p) { const t = (x - ox) * k.tx + (z - oz) * k.tz, n = (x - ox) * nx + (z - oz) * nz; k.t0 = Math.min(k.t0, t); k.t1 = Math.max(k.t1, t); k.n0 = Math.min(k.n0, n); k.n1 = Math.max(k.n1, n); }
    return (e.kutu = k);
  }
  const evUzakligi = (e, x, z) => { const k = evKutu(e), t = (x - k.ox) * k.tx + (z - k.oz) * k.tz, n = (x - k.ox) * k.nx + (z - k.oz) * k.nz; return Math.hypot(Math.max(k.t0 - t, 0, t - k.t1), Math.max(k.n0 - n, 0, n - k.n1)); };
  // avlu duvarı, tezek ve ot yığını, makineler (koy-yapilari.js girdi.engeller: düz [x, z, …] çokgenler); ilk planda dizilir
  let engelKova = null;
  const engelMi = (x, z) => {
    if (!engelKova) { engelKova = new Map(); for (const q of koy.engeller ?? []) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < q.length; i += 2) { a = Math.min(a, q[i]); b = Math.max(b, q[i]); c = Math.min(c, q[i + 1]); d = Math.max(d, q[i + 1]); } const o = [a - 0.12, b + 0.12, c - 0.12, d + 0.12, q]; for (let i = Math.floor(o[0] / 12); i <= Math.floor(o[1] / 12); i++) for (let j = Math.floor(o[2] / 12); j <= Math.floor(o[3] / 12); j++) { const k = evAnah(i, j); if (!engelKova.has(k)) engelKova.set(k, []); engelKova.get(k).push(o); } } }
    for (const [a, b, c, d, q] of engelKova.get(evAnah(Math.floor(x / 12), Math.floor(z / 12))) ?? []) {
      if (x < a || x > b || z < c || z > d) continue; const n = q.length; let ic = false;
      for (let i = 0, j = n - 2; i < n; j = i, i += 2) { const ex = q[i] - q[j], ez = q[i + 1] - q[j + 1], L2 = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((x - q[j]) * ex + (z - q[j + 1]) * ez) / L2)), u = q[j] + ex * t - x, v = q[j + 1] + ez * t - z; if (u * u + v * v < 0.0144) return true; if ((q[i + 1] > z) !== (q[j + 1] > z) && x < ((q[j] - q[i]) * (z - q[i + 1])) / (q[j + 1] - q[i + 1]) + q[i]) ic = !ic; }
      if (ic) return true;
    }
    return false;
  };
  // köy yollarının parçaları (patikanın bağlanacağı yer)
  let yolKova = null;
  const yolaEnYakin = (x, z, R) => {
    if (!yolKova) { yolKova = new Map(); for (const y of yollar) if (Array.isArray(y)) for (let i = 1; i < y.length; i++) { const s = [y[i - 1][0], y[i - 1][1], y[i][0], y[i][1]]; for (let a = Math.floor(Math.min(s[0], s[2]) / 40); a <= Math.floor(Math.max(s[0], s[2]) / 40); a++) for (let c = Math.floor(Math.min(s[1], s[3]) / 40); c <= Math.floor(Math.max(s[1], s[3]) / 40); c++) { const k = evAnah(a, c); if (!yolKova.has(k)) yolKova.set(k, []); yolKova.get(k).push(s); } } }
    let en = null, enD = R; for (let a = Math.floor((x - R) / 40); a <= Math.floor((x + R) / 40); a++) for (let c = Math.floor((z - R) / 40); c <= Math.floor((z + R) / 40); c++) for (const s of yolKova.get(evAnah(a, c)) ?? []) { const ex = s[2] - s[0], ez = s[3] - s[1], t = Math.min(1, Math.max(0, ((x - s[0]) * ex + (z - s[1]) * ez) / (ex * ex + ez * ez || 1))), px = s[0] + ex * t, pz = s[1] + ez * t, d = Math.hypot(px - x, pz - z); if (d < enD) { enD = d; en = [px, pz]; } }
    return en;
  };
  // patika: kapıdan düz çıkar, yola kıvrılır; duvardan ve evden geçemiyorsa daha geç kıvrılır, o da olmazsa kapı önünde biter
  function patikaAl(e) {
    if (e.patika !== undefined) return e.patika; e.patika = null; if (!e.b.kapi || e.tur === 'cami' || e.tur === 'okul') return null;
    const k = evKutu(e), nok = (n, t = 0) => [k.ox + k.nx * n + k.tx * t, k.oz + k.nz * n + k.tz * t], bos = (x, z) => !binaMi(x, z) && !engelMi(x, z);
    const dene = (cik, Q) => {
      const A = nok(0.25), B = nok(cik), L = [A], n1 = Math.max(1, Math.round(cik / 1.3)); for (let i = 1; i <= n1; i++) L.push(nok(0.25 + ((cik - 0.25) * i) / n1));
      if (Q) { const C = nok(cik + Math.min(4, Math.hypot(Q[0] - B[0], Q[1] - B[1]) * 0.45)), U = Math.hypot(Q[0] - B[0], Q[1] - B[1]), m = Math.max(2, Math.round(U / 1.3)); for (let i = 1; i <= m; i++) { const t = i / m, u = 1 - t, sal = (H(e.cx + i, e.cz, 261) - 0.5) * 0.5 * (1 - t); L.push([u * u * B[0] + 2 * u * t * C[0] + t * t * Q[0] + sal, u * u * B[1] + 2 * u * t * C[1] + t * t * Q[1] + sal]); } }
      const S = [L[0]]; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], w = Math.hypot(bx - ax, bz - az) || 1, yx = (-(bz - az) / w) * 0.4, yz = ((bx - ax) / w) * 0.4; if (i > 1 && yolMu(bx, bz)) { S.push(L[i]); return S; } for (const f of [0.5, 1]) { const x = ax + (bx - ax) * f, z = az + (bz - az) * f; if (!bos(x, z) || (i > 1 && (!bos(x + yx, z + yz) || !bos(x - yx, z - yz)))) return Q ? null : S.length > 2 ? S : null; } S.push(L[i]); }
      return S;
    };
    const P = nok(2.4), Q = yolaEnYakin(P[0], P[1], 38); let y = null; if (Q) for (const c of [2.4, 4.2, 6.5]) if ((y = dene(c, Q))) break;
    return (e.patika = y ?? dene(5.5, null));
  }
  // eşya oraya sığar mı: yol, bina, duvar, kapı önü, patika, mezarlık, komşunun payı, evin öbür eşyası; eğimde yere yatar → { y, mx, mz }
  function sigar(e, E, x, z, yon, plan, cevre) {
    if (yolMu(x, z) || binaMi(x, z) || camurMu(x, z)) return null;
    const c = Math.cos(yon), s = Math.sin(yon), a = E.a + 0.1, b = E.b + 0.1, hx1 = yer(x + c * a, z - s * a), hx0 = yer(x - c * a, z + s * a), hz1 = yer(x + s * b, z + c * b), hz0 = yer(x - s * b, z - c * b), mx = (hx1 - hx0) / (2 * a), mz = (hz1 - hz0) / (2 * b), eg = E.duz ?? 0.24;
    if (Math.abs(mx) > eg || Math.abs(mz) > eg) return null; const y = Math.min(yer(x, z), (hx1 + hx0) / 2, (hz1 + hz0) / 2), R = Math.max(a, b);
    for (const q of dolu) if (Math.abs(q[0] - x) < R + 0.9 && Math.abs(q[1] - z) < R + 0.9) return null;
    for (let i = 0; i < 4; i++) { const u = i & 1 ? a : -a, v = i & 2 ? b : -b, px = x + u * c + v * s, pz = z - u * s + v * c; if (yolMu(px, pz) || binaMi(px, pz)) return null; } // çoğu aday burada elenir
    const sik = E.kaba ? 0.7 : 0.55, nu = Math.max(2, Math.ceil((2 * a) / sik)), nv = Math.max(2, Math.ceil((2 * b) / sik));
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = -a + (2 * a * i) / nu, v = -b + (2 * b * j) / nv, px = x + u * c + v * s, pz = z - u * s + v * c, kose = E.kaba ? i === 0 || i === nu || j === 0 || j === nv : (i === 0 || i === nu) && (j === 0 || j === nv);
      if (yolMu(px, pz) || binaMi(px, pz) || engelMi(px, pz)) return null;
      if (kose && (Math.abs(yer(px, pz) - (y + u * mx + v * mz)) > 0.2 || mezarliktaMi(px, pz))) return null;
      for (const S of cevre.par) { const ex = S[2] - S[0], ez = S[3] - S[1], t = Math.min(1, Math.max(0, ((px - S[0]) * ex + (pz - S[1]) * ez) / (ex * ex + ez * ez || 1))), dx = S[0] + ex * t - px, dz = S[1] + ez * t - pz; if (dx * dx + dz * dz < 0.36) return null; }
      for (const q of cevre.ev) { const k = q.kutu; if (q.b.kapi) { const n = (px - k.ox) * k.nx + (pz - k.oz) * k.nz; if (n > -0.3 && n < 2.3 && Math.abs((px - k.ox) * k.tx + (pz - k.oz) * k.tz) < k.kw + 0.45) return null; } for (const g of q.b.dolu ?? []) if (Math.hypot(px - g[0], pz - g[1]) < g[2] + 0.1) return null; if (kose && q !== e && evUzakligi(q, px, pz) < evUzakligi(e, px, pz) + 0.15) return null; }
      for (const o of plan) { const dx = px - o.x, dz = pz - o.z, oc = Math.cos(o.yon), os = Math.sin(o.yon); if (Math.abs(dx * oc - dz * os) < o.a + 0.2 && Math.abs(dx * os + dz * oc) < o.b + 0.2) return null; }
    }
    return E.dik ? { y: y - (Math.abs(mx) * a + Math.abs(mz) * b) * E.dik, mx: 0, mz: 0 } : { y, mx, mz };
  }
  // istek listesi: [tür, evde olasılık, ahırda olasılık, denenecek yerler]; mevsim ESYA'da (yaz) ya da burada: kışlık payı
  const ISTEK = [['yemlik', 0.05, 0.85, 'on yan avlu'], ['gubre', 0.03, 0.75, 'avlu dis'], ['yalak', 0.04, 0.5, 'avlu yan dis'], ['otKume', 0.015, 0.16, 'arka dis'], ['balyaBranda', 0.07, 0.3, 'yan arka dis'], ['balya', 0.1, 0.35, 'yan on arka'], ['romork', 0.035, 0.16, 'dis yan arka'], ['odun', 0.7, 0.05, 'yan arka on'],
    ['tandir', 0.17, 0, 'avlu dis arka'], ['kalak', 0.14, 0.25, 'arka yan dis'], ['bostan', 0.14, 0, 'dis arka avlu'], ['camasir', 0.28, 0, 'avlu dis arka'], ['serili', 0.2, 0.15, 'dis avlu arka'], ['pulluk', 0.04, 0.16, 'dis arka'], ['kumes', 0.18, 0.05, 'yan arka avlu'], ['kulube', 0.1, 0.08, 'avlu on dis'], ['kutuk', 0.2, 0, 'avlu yan'],
    ['varil', 0.24, 0.2, 'on yan'], ['briket', 0.12, 0.08, 'arka yan dis'], ['elArabasi', 0.13, 0.2, 'avlu on yan'], ['lastik', 0.08, 0.12, 'yan arka'], ['kova', 0.26, 0.2, 'on']];
  const VARIL_RENK = [0x3f6ea8, 0x3f6ea8, 0x7a4a34, 0x5f7f62, 0xb9b4a8], KISLIK = { odun: 0.4, camasir: 0.25 }; // KISLIK: bütün yıl duran pay (odunun kalanı yalnız kışın, çamaşırınki yalnız yazın)
  const DIP_EV = ['odun', 'varil', 'kova', 'kalak', 'kutuk', 'odun', 'balya', 'elArabasi', 'briket', 'odun', 'kumes', 'lastik', 'kova'], DIP_AHIR = ['yemlik', 'balya', 'varil', 'yalak', 'elArabasi', 'briket', 'kalak', 'kova'];
  // hangi evin ot yığını olur: 34 m içindeki istekli evlerden yalnız biri; ikinci yığın ve küçük küme ancak yakında başka yığın sahibi yoksa (bir yerde en çok iki). Komşunun planına bakmaz, sıraya bağlı değildir
  const AZ_YIGIN = koy.ad === 'Esnemez'; // Harun'un onayladığı köy: birkaç tane, evin arkasında
  const yiginIstek = (e) => { if (!e.b.kapi || e.tur === 'cami' || e.tur === 'okul' || e.tur === 'ek') return 9; const q = H(e.cx, e.cz, 352), es = AZ_YIGIN ? 0.02 : (e.tur === 'ahir' ? 0.9 : 0.55) * (H(e.cx, e.cz, 301) < 0.14 ? 0.5 : 1); return q < es ? q - (e.tur === 'ahir' ? 0.3 : 0) : 9; };
  const yiginHak = (e) => { const b = yiginIstek(e); if (b > 8) return false; let v = true; evYakin(e.cx, e.cz, 34, (q) => { if (v && q !== e && Math.hypot(q.cx - e.cx, q.cz - e.cz) < 34 && yiginIstek(q) < b) v = false; }); return v; };
  const yiginYok = (e, R) => { let v = true; evYakin(e.cx, e.cz, R, (q) => { if (v && q !== e && Math.hypot(q.cx - e.cx, q.cz - e.cz) < R && yiginHak(q)) v = false; }); return v; }; // çevrede başka yığın sahibi yok
  const yakinEv = (x, z, R) => { const L = []; evYakin(x, z, R, (q) => L.push(q)); return L; };
  const planla = (e) => { const g = planIs(e); while (!g.next().done); return e.plan; };
  function* planIs(e) { // üreteç: kare başı bütçeyle ilerler (cevreAdim)
    if (e.plan) return; const P = [], Y = []; if (e.tur === 'cami' || e.tur === 'okul' || e.tur === 'ek' || !e.b.kapi) { e.plan = P; e.yuva = Y; return; }
    const ahir = e.tur === 'ahir', k = evKutu(e), cevre = { ev: [], par: [] }, h = (s, q = 0) => H(e.cx + q * 1.37, e.cz + q * 0.71, 300 + s), RC = e.r + 12;
    evYakin(e.cx, e.cz, RC + 22, (q) => { evKutu(q); if (Math.hypot(q.cx - e.cx, q.cz - e.cz) < RC + q.r) cevre.ev.push(q); }); // çevredeki evler
    for (const q of yakinEv(e.cx, e.cz, RC + 44)) { const L = patikaAl(q); yield; if (L) for (let i = 1; i < L.length; i++) if (Math.hypot(L[i][0] - e.cx, L[i][1] - e.cz) < RC + 3) cevre.par.push([L[i - 1][0], L[i - 1][1], L[i][0], L[i][1]]); }
    const sade = h(1) < 0.14 ? 0.3 : 1, enCok = ahir ? 6 : 5, W = (k.t1 - k.t0) / 2, tm = (k.t0 + k.t1) / 2; // kimi evin çevresi sade ve toplu
    const dunya = (t, n, yon) => [k.ox + k.tx * t + k.nx * n, k.oz + k.tz * t + k.nz * n, yon];
    const aday = (yerAd, E, i, no, ys = 0) => { const r = h(40 + no, i), r2 = h(80 + no, i), s = ys || (h(120 + no) < 0.5 ? 1 : -1) * (i % 2 ? -1 : 1);
      if (yerAd === 'on') { const en = k.kw + 0.9 + E.a, son = (s > 0 ? k.t1 : -k.t0) - E.a; return dunya(s * (son > en ? en + (son - en) * r : en), k.n1 + E.b + 0.28, k.yon); }
      if (yerAd === 'yan') { const pay = Math.max(0, (k.n1 - k.n0) / 2 - E.a); return dunya((s > 0 ? k.t1 : k.t0) + s * (E.b + 0.3), (k.n0 + k.n1) / 2 + (r - 0.5) * 2 * pay, k.yon + (s * Math.PI) / 2); }
      if (yerAd === 'arka') return dunya(tm + (r - 0.5) * 2 * Math.max(0, W - E.a) + (i > 2 ? s * 1.2 : 0), k.n0 - E.b - 0.35 - (i > 1 ? r2 * 1.5 : 0), k.yon + Math.PI);
      if (yerAd === 'avlu') return dunya(s * (k.kw + 0.9 + E.a + r * (W + 0.5)), k.n1 + 1.2 + E.b + r2 * 4, k.yon + (h(160 + no, i) - 0.5) * 0.5 + (h(161 + no) < 0.3 ? Math.PI / 2 : 0));
      return dunya(tm + s * (W + 0.9 + E.a + r * 4), k.n0 + (k.n1 - k.n0 + 7) * r2, k.yon + (h(162 + no, i) - 0.5) * 0.7 + (h(163 + no) < 0.5 ? Math.PI / 2 : 0)); };
    const koy1 = (tur, yerler, no, m, ys) => { const E = ESYA[tur]; for (const yerAd of yerler.split(' ')) for (let i = 0; i < 4; i++) { const [x, z, yon] = aday(yerAd, E, i, no, ys), g = sigar(e, E, x, z, yon, P, cevre); if (!g) continue; const o = { tur, x, z, yon, a: E.a, b: E.b, ...g, m, ton: 0.9 + 0.2 * H(x, z, 271), v: H(z, x, 272) < 0.5 ? 1 : 0 }; P.push(o); return o; } return null; };
    for (let no = 0; no < ISTEK.length; no++) {
      const [tur, pe, pa, yerler] = ISTEK[no], E = ESYA[tur], p = (ahir ? pa : pe) * sade, r = h(2 + no); if (r >= p || P.length >= enCok || (mobil && !E.tel)) continue; if (tur === 'otKume' && (AZ_YIGIN || yiginHak(e) || !yiginYok(e, 34))) continue; yield;
      const yil = KISLIK[tur], m = E.yaz ? 1 : yil === undefined || r < p * yil ? 0 : tur === 'odun' ? 2 : 1, o = koy1(tur, yerler, no, m); if (!o) continue;
      if (tur === 'varil') o.renk = VARIL_RENK[Math.floor(H(o.x, o.z, 273) * 5)];
      if (!mobil && (tur === 'yemlik' || tur === 'balya' || tur === 'balyaBranda') && h(24 + no) < 0.75) { const d = E.b + 0.55, x = o.x + Math.sin(o.yon) * d, z = o.z + Math.cos(o.yon) * d; if (uygunMu(x, z, 1.3, 0.24) && [[0, 0], [1, 0.8], [1, -0.8], [-1, 0.8], [-1, -0.8], [1, 0], [-1, 0], [0, 0.8], [0, -0.8]].every(([u, v]) => !engelMi(x + u, z + v))) { const hx = (yer(x + 1, z) - yer(x - 1, z)) / 2, hz = (yer(x, z + 1) - yer(x, z - 1)) / 2; P.push({ tur: 'saman', x, z, yon: 0, a: 1.0, b: 0.8, y: yer(x, z), mx: hx, mz: hz, m: 0, ton: o.ton, v: 0 }); } }
    }
    // yola bakan duvarın dibi boş kalmasın: orada bir şey yoksa oraya sığan ilk küçük eşya
    e.yuz = null; const Q = yolaEnYakin(e.cx, e.cz, RC + 20); if (Q) {
      const yt = (Q[0] - k.ox) * k.tx + (Q[1] - k.oz) * k.tz, yn = (Q[0] - k.ox) * k.nx + (Q[1] - k.oz) * k.nz, [yerAd, , ys] = [['on', yn - k.n1, 0], ['arka', k.n0 - yn, 0], ['yan', yt - k.t1, 1], ['yan', k.t0 - yt, -1]].sort((a, b) => b[1] - a[1])[0];
      const var1 = () => P.some((o) => { const t = (o.x - k.ox) * k.tx + (o.z - k.oz) * k.tz, n = (o.x - k.ox) * k.nx + (o.z - k.oz) * k.nz; return o.tur !== 'saman' && o.m !== 1 && (yerAd === 'yan' ? n > k.n0 - 1 && n < k.n1 + 1 && (ys > 0 ? t > k.t1 && t < k.t1 + 5 : t < k.t0 && t > k.t0 - 5) : t > k.t0 - 1 && t < k.t1 + 1 && (yerAd === 'on' ? n > k.n1 && n < k.n1 + 5 : n < k.n0 && n > k.n0 - 5)); });
      if (!var1() && h(50) < (sade < 1 ? 0.6 : 0.95)) { const L = ahir ? DIP_AHIR : DIP_EV, b0 = Math.floor(h(51) * L.length); for (let i = 0; i < L.length; i++) { const tur = L[(b0 + i) % L.length]; if (mobil && !ESYA[tur].tel) continue; yield; const o = koy1(tur, yerAd, 22 + i, 0, ys); if (!o) continue; if (tur === 'varil') o.renk = VARIL_RENK[Math.floor(H(o.x, o.z, 273) * 5)]; break; } }
      e.yuz = var1();
    }
    // brandalı ot yığını ve ağıl evden açıkta durur: komşular daha geniş taranır
    const ciftlik = yiginHak(e), agilVar = ahir && !mobil && h(53) < 0.8;
    if (ciftlik || agilVar) {
      const RG = e.r + 24, gen = { ev: [], par: [] }; evYakin(e.cx, e.cz, RG + 22, (q) => { evKutu(q); if (Math.hypot(q.cx - e.cx, q.cz - e.cz) < RG + q.r) gen.ev.push(q); });
      for (const q of yakinEv(e.cx, e.cz, RG + 44)) { const L = patikaAl(q); yield; if (L) for (let i = 1; i < L.length; i++) if (Math.hypot(L[i][0] - e.cx, L[i][1] - e.cz) < RG + 3) gen.par.push([L[i - 1][0], L[i - 1][1], L[i][0], L[i][1]]); }
      const yolUzak = (x, z, yon, a, b) => { const c = Math.cos(yon), s = Math.sin(yon); for (let i = 0; i < 12; i++) { const f = i * 0.5236, u = Math.cos(f) * (a + 3.2), v = Math.sin(f) * (b + 3.2); if (yolMu(x + u * c + v * s, z - u * s + v * c)) return false; } return true; }; // yola en az 4 m
      const iri = (tur, olc, x, z, yon, ek) => { const E = ESYA[tur], a = E.a * olc, b = E.b * olc; if (!yolUzak(x, z, yon, a, b)) return null; const g = sigar(e, { ...E, a, b }, x, z, yon, P, gen); if (!g) return null; const o = { tur, x, z, yon, a, b, ...g, m: 0, ton: 0.92 + 0.14 * H(x, z, 271), v: 0, ...ek }; P.push(o); return o; };
      if (agilVar) for (let i = 0; i < 14; i++) { yield; const E = ESYA.agil, s = i % 2 ? -1 : 1, r = h(54, i), y90 = h(55, i) < 0.4, A = y90 ? E.b : E.a, B = y90 ? E.a : E.b, [x, z] = i < 8 ? dunya(s * (k.kw + 1.2 + A + r * Math.max(0, W - A)), k.n1 + B + 0.4 + (i > 3 ? r * 3 : 0)) : dunya(tm + s * (W + A + 0.5 + r * 2), (k.n0 + k.n1) / 2 + (r - 0.5) * 5); if (iri('agil', 1, x, z, k.yon + (y90 ? Math.PI / 2 : 0))) break; }
      const yolD = (x, z) => { const q = yolaEnYakin(x, z, 80); return q ? Math.hypot(q[0] - x, q[1] - z) : 80; };
      if (ciftlik) for (let i = 0; i < 24; i++) { yield;
        const olc = 0.9 + 0.16 * h(56), d = 2.6 + (ahir ? 2 : 0) + 7 * h(57, i), f = h(58, i) * 6.283, cf = Math.cos(f), sf = Math.sin(f), t = cf > 0 ? k.t1 + cf * d : k.t0 + cf * d, n = sf > 0 ? k.n1 + sf * d : k.n0 + sf * d; if (AZ_YIGIN ? n > k.n0 - 1 : n > k.n1 - 1 && (i < 14 || Math.abs(t) < k.kw + 3)) continue; // önce evin arkası ve yanı; kapının karşısı hep açık
        const v = (q) => { const u = h(59, q); return u < 0.25 ? 4 : u < 0.5 ? 5 : u < 0.68 ? 0 : u < 0.84 ? 1 : u < 0.91 ? 2 : 3; }, [x, z, yon] = dunya(t * 0.9 + tm * 0.1, n, k.yon + (h(60) < 0.35 ? Math.PI / 2 : 0) + (h(61, i) - 0.5) * 0.4); if (AZ_YIGIN && yolD(x, z) < yolD(e.cx, e.cz)) continue;
        const o = iri('yigin', olc, x, z, yon, { v: v(0), olc }); if (!o) continue;
        if (!AZ_YIGIN && h(62) < (ahir ? 0.75 : 0.55) && yiginYok(e, 50)) for (const s of h(63) < 0.5 ? [1, -1] : [-1, 1]) { const ol = olc * (0.88 + 0.16 * h(64)), u = s * (o.b + ESYA.yigin.b * ol + 0.6), w = (h(65) - 0.5) * 1.4; if (iri('yigin', ol, o.x + Math.sin(yon) * u + Math.cos(yon) * w, o.z + Math.cos(yon) * u - Math.sin(yon) * w, yon + (h(66) - 0.5) * 0.16, { v: v(1), olc: ol })) break; } // yanında ikincisi
        break;
      }
    }
    // avlu hayvanları: yerleri burada, hayvanlar havuzdan (yuvaDagit)
    const temiz = (x, z, r) => !engelMi(x, z) && uygunMu(x, z, r, 0.4) && !P.some((o) => ESYA[o.tur].b > 0.29 && o.tur !== 'saman' && Math.hypot(o.x - x, o.z - z) < Math.min(o.a, o.b) + r * 0.7 + 0.15);
    const yuva = (tur, ox, oz, R, r, n, s) => { let x = 0, z = 0; for (let i = 0, k2 = 0; i < n * 4 && k2 < n; i++) { const a = h(200 + s, i) * 6.283, d = R * (0.25 + 0.75 * h(210 + s, i)); x = ox + Math.cos(a) * d; z = oz + Math.sin(a) * d; if (!temiz(x, z, r) || Y.some((q) => Math.hypot(q.x - x, q.z - z) < r + 0.25)) continue; Y.push({ tur: tur === 'tavuk' && k2 === 0 && h(220) < 0.5 ? 'horoz' : tur === 'inek' && k2 === 1 ? 'buzagi' : tur, x, z, h: H(x, z, 274), e }); k2++; } };
    const bul = (t) => P.find((o) => o.tur === t), on = (n, t) => [k.ox + k.nx * n + k.tx * t, k.oz + k.nz * n + k.tz * t], ku = bul('kumes'), kl = bul('kulube'), ye = bul('yemlik');
    if (ku || h(230) < (ahir ? 0.3 : 0.42) * sade) { const [x, z] = ku ? [ku.x + Math.sin(ku.yon) * 1.6, ku.z + Math.cos(ku.yon) * 1.6] : on(4, (h(231) - 0.5) * 6); yuva('tavuk', x, z, 2.8, 0.35, 3 + Math.floor(h(232) * 4), 1); }
    if (h(233) < 0.08) yuva('kaz', ...on(5, (h(234) - 0.5) * 8), 3.2, 0.5, 3 + Math.floor(h(235) * 3), 2);
    const ag = bul('agil'); if (ag) { const n = 1 + Math.floor(h(238) * 2.9); for (let i = 0, k2 = 0; i < 12 && k2 < n; i++) { const u = (h(203, i) - 0.5) * 2 * (ag.a - 1.5), v = (h(213, i) - 0.4) * (ag.b - 1.1), x = ag.x + u * Math.cos(ag.yon) + v * Math.sin(ag.yon), z = ag.z - u * Math.sin(ag.yon) + v * Math.cos(ag.yon); if (Y.some((q) => Math.hypot(q.x - x, q.z - z) < 1.7)) continue; Y.push({ tur: k2 === 1 ? 'buzagi' : 'inek', x, z, h: H(x, z, 274), e, ic: ag }); k2++; } } // ağılın içinde
    else if (h(236) < (ahir ? 0.8 : 0.08)) { const [x, z] = ye ? [ye.x + Math.sin(ye.yon) * 2.4, ye.z + Math.cos(ye.yon) * 2.4] : on(5, (h(237) - 0.5) * 5); yuva('inek', x, z, 3.4, 1.2, 1 + Math.floor(h(238) * (ahir ? 2.9 : 1.6)), 3); }
    if (kl || h(239) < 0.1) yuva('kopek', ...(kl ? [kl.x + Math.sin(kl.yon) * 1.5, kl.z + Math.cos(kl.yon) * 1.5] : on(3.4, (h(240) < 0.5 ? 1 : -1) * 2.2)), 1.4, 0.45, 1, 4);
    e.plan = P; e.yuva = Y;
  }
  // yere işlenenler (koy-zemin.js çizer, ek çizim yok): patika ve ahır önünde çiğnenmiş, gübreli yer
  for (const e of evL) if (e.b.kapi && e.tur !== 'cami' && e.tur !== 'okul') KOY_IZ.set(e.p, () => { const k = evKutu(e), L = patikaAl(e), ahir = e.tur === 'ahir'; return { patika: L, gen: ahir ? 1.0 : 0.62 + 0.2 * H(e.cx, e.cz, 262), leke: ahir ? [k.ox + k.nx * 3, k.oz + k.nz * 3, Math.min(5.5, (k.t1 - k.t0) / 2 + 0.8), 3.4, k.yon] : null }; });

  // ---------------- 3B GRUP: hayvanlar (tek çizim), koyluBM, detayBM, eşekler ----------------
  const grup = new THREE.Group();
  grup.name = 'koy_hayati_' + (koy.ad ?? 'koy');
  grup.position.set(kx, 0, kz);

  const dummy = new THREE.Object3D();
  const renkObj = new THREE.Color();
  let cizimSayisi = 0;
  const kumeMerkezleri = []; // 150 m / 400 m uzaklık elemesi için gerçek dünya konumları
  const kumeEkle = (x, z) => {
    for (const k of kumeMerkezleri) if (Math.hypot(k[0] - x, k[1] - z) < 18) return;
    kumeMerkezleri.push([x, z]);
  };
  for (const s of suruler) kumeEkle(s.x, s.z);
  for (const q of esekler) kumeEkle(q.x, q.z);
  for (const q of kadinlar) kumeEkle(q.x, q.z);
  for (const q of yaslilar) kumeEkle(q.x, q.z);
  if (sahaMerkez) kumeEkle(sahaMerkez[0], sahaMerkez[1]);
  if (!kumeMerkezleri.length) kumeMerkezleri.push([kx, kz]);

  // Hayvanlar: modül ve model dosyası gelince kurulur (koy-hayvan.js, eşek binek.js)
  let H3 = null, kapandi = false, OTLA = {};
  const esekAgi = [];
  const INEK_RENK = [[0x642c17, 0], [0x703218, 0], [0x86502c, 0], [0x4a2a1a, 0], [0x7a3014, 1], [0x231a16, 1]]; // yerli kırmızı, boz, alaca
  function hayvanlariKur(M, B) {
    if (kapandi) return;
    H3 = M.ciftlikKur(THREE, { mobil, adet: { koyun: koyunlar.length, inek: inekler.length, tavuk: tavuklar.filter((a) => !a.horoz).length, horoz: tavuklar.filter((a) => a.horoz).length, kaz: kazlar.length, kopek: kopekler.length } });
    for (const t of ['koyun', 'inek', 'tavuk', 'horoz', 'kaz', 'kopek']) OTLA[t] = M.otlaAcisi(t);
    if (H3) {
      const ek = (a, tur, renk, desen = 0) => { a.tur = tur; a.hid = H3.ekle(tur, { renk, desen, tohum: H(a.x, a.z, 210) }); a.evre = H(a.x, a.z, 211); a.adim = 0; a.ot = 0; a.eg = 0; durus(a, 0, 999); };
      for (const a of koyunlar) ek(a, 'koyun', a.renk);
      for (const a of inekler) { const r = INEK_RENK[a.cins % INEK_RENK.length]; ek(a, 'inek', r[0], r[1]); }
      for (const a of tavuklar) ek(a, a.horoz ? 'horoz' : 'tavuk', a.renk, a.cil ? 2 : 0);
      for (const a of kazlar) ek(a, 'kaz', a.renk);
      for (const a of kopekler) ek(a, 'kopek', 0xffffff);
      for (const L of [koyunlar, inekler, tavuklar, kazlar, kopekler]) for (const a of L) if (a.yok) H3.goster(a.hid, false);
      H3.bitir(); grup.add(H3.ag); bilgi.cizim = cizimSayisi + 1 + esekAgi.length * 2;
    }
    for (const a of esekler) { const e = B.binekOlustur('esek', a.renk, { sade: mobil }); e.grup.position.set(a.x - kx, a.y, a.z - kz); e.grup.rotation.y = a.yon; e.grup.scale.setScalar(a.olcek); grup.add(e.grup); esekAgi.push({ a, e }); }
    bilgi.cizim = cizimSayisi + (H3 ? 1 : 0) + esekAgi.length * 2;
  }
  if (typeof document !== 'undefined') Promise.all([import('./koy-hayvan.js'), import('./binek.js')]).then(async ([M, B]) => { await M.ciftlikYukle(); hayvanlariKur(M, B); }).catch((h) => console.warn('köy hayvanları kurulamadı', koy.ad, h));

  // Yamaçta ön ve arka ayak yere bassın: eğim yönüne göre gövde açısı
  const egimAl = (a, u) => { const sx = Math.sin(a.yon) * u, sz = Math.cos(a.yon) * u; a.eg = Math.max(-0.4, Math.min(0.4, Math.atan2(yer(a.x - sx, a.z - sz) - yer(a.x + sx, a.z + sz), 2 * u))); };
  const SUR = { koyun: { boy: 0.52, A: 0.36, u: 0.26 }, inek: { boy: 1.15, A: 0.36, u: 0.5 }, kopek: { boy: 0.85, A: 0.42, u: 0.32 }, tavuk: { boy: 0.2, A: 0.42, u: 0 }, horoz: { boy: 0.24, A: 0.42, u: 0 }, kaz: { boy: 0.24, A: 0.4, u: 0 } };
  // Bir hayvanın duruşu: v yürüdüğü hız; ek: { ot 0..1 otlama hedefi, boyun, bas, govde, kuyruk, yatis, dy }
  const EK0 = {};
  function durus(a, adim, d, v = 0, ek = EK0) {
    if (!H3 || a.hid === undefined) return;
    const S = SUR[a.tur]; H3.kademe(a.hid, d);
    a.evre += (v * adim) / (S.boy * a.olcek); a.adim += ((v > 0.02 ? S.A * Math.min(1.25, 0.72 + v / (S.boy * 3)) : 0) - a.adim) * Math.min(1, adim * 7);
    if (S.u && (a.egX === undefined || Math.abs(a.x - a.egX) + Math.abs(a.z - a.egZ) + Math.abs(a.yon - a.egY) * 0.3 > 0.25)) { a.egX = a.x; a.egZ = a.z; a.egY = a.yon; egimAl(a, S.u * a.olcek); }
    a.ot += ((ek.ot ?? 0) - a.ot) * Math.min(1, adim * (a.tur === 'tavuk' || a.tur === 'horoz' ? 16 : 2.4)); const o = a.ot * a.ot * (3 - 2 * a.ot), O = OTLA[a.tur], oa = O.a;
    H3.yaz(a.hid, a.x - kx, a.y + (ek.dy ?? 0), a.z - kz, a.yon, a.eg, ek.yatis ?? 0, a.olcek, a.evre, a.adim, oa * o + (ek.boyun ?? 0), O.bas * oa * o + (ek.bas ?? 0), O.egik * o + (ek.govde ?? 0), ek.kuyruk ?? 0);
  }

  // BatchedMesh yardımcısı (farklı geometrileri tek çizim çağrısında toplar)
  function bmKur(ad, geolar, toplamOrnek) {
    if (toplamOrnek <= 0) return null;
    let maxV = 0, maxI = 0;
    for (const g of geolar) {
      maxV += g.attributes.position.count;
      maxI += g.index ? g.index.count : g.attributes.position.count;
    }
    const bm = new THREE.BatchedMesh(toplamOrnek, Math.max(64, maxV + 16), Math.max(64, maxI + 16), K.malzeme);
    bm.name = ad;
    bm.castShadow = !mobil;
    bm.receiveShadow = true;
    bm.frustumCulled = false;
    grup.add(bm);
    cizimSayisi++;
    return bm;
  }

  // 5) KÖYLÜLER BatchedMesh (çoban + kadınlar + oturan yaşlılar + top oynayan çocuklar)
  const koyluSay = cobanlar.length + kadinlar.length + yaslilar.length + cocuklar.length;
  const koyluBM = bmKur('kh_koylu', [K.cobanGeo, K.kadinGeo, K.yasliGeo, K.cocukGeo], koyluSay);
  if (koyluBM) {
    const gCoban = koyluBM.addGeometry(K.cobanGeo);
    const gKadin = koyluBM.addGeometry(K.kadinGeo);
    const gYasli = koyluBM.addGeometry(K.yasliGeo);
    const gCocuk = koyluBM.addGeometry(K.cocukGeo);
    const ekleK = (gid, o, renkHex) => {
      const id = koyluBM.addInstance(gid);
      dummy.position.set(o.x - kx, o.y, o.z - kz);
      dummy.rotation.set(0, o.yon, 0, 'YXZ');
      dummy.scale.setScalar(o.olcek ?? 1);
      dummy.updateMatrix();
      koyluBM.setMatrixAt(id, dummy.matrix);
      koyluBM.setColorAt(id, renkObj.setHex(renkHex ?? 0xffffff));
      o.id = id;
    };
    for (const o of cobanlar) ekleK(gCoban, o, 0xffffff);
    for (const o of kadinlar) ekleK(gKadin, o, o.renk);
    for (const o of yaslilar) ekleK(gYasli, o, o.renk);
    for (const o of cocuklar) ekleK(gCocuk, o, o.renk);
  }

  // 6) DETAYLAR BatchedMesh (bidon + tezek + futbol topu)
  const detaySay = bidonlar.length + tezekler.length + (futbolTopu ? 1 : 0);
  const detayBM = bmKur('kh_detay', [K.bidonGeo, K.tezekGeo, K.topGeo], detaySay);
  if (detayBM) {
    const gBidon = detayBM.addGeometry(K.bidonGeo);
    const gTezek = detayBM.addGeometry(K.tezekGeo);
    const gTop = detayBM.addGeometry(K.topGeo);
    const ekleD = (gid, o, renkHex = 0xffffff) => {
      const id = detayBM.addInstance(gid);
      dummy.position.set(o.x - kx, o.y, o.z - kz);
      dummy.rotation.set(0, o.yon ?? 0, 0, 'YXZ');
      dummy.scale.setScalar(o.olcek ?? 1);
      dummy.updateMatrix();
      detayBM.setMatrixAt(id, dummy.matrix);
      detayBM.setColorAt(id, renkObj.setHex(renkHex));
      o.id = id;
    };
    for (const o of bidonlar) ekleD(gBidon, o, 0xffffff);
    for (const o of tezekler) ekleD(gTezek, o, 0xffffff);
    if (futbolTopu) ekleD(gTop, futbolTopu, 0xffffff);
  }

  // ---- çizim: köy başına tek yığın ağı (BatchedMesh, köy yapılarının malzemesi); kameranın çevresindeki eşya, 6 m'de bir tazelenir ----
  const esyaN = mobil ? 44 : 280, ER = mobil ? [62, 0] : [175, 60], INCE = 40, PLAN_R = ER[0] + 25; // ER: iri ve küçük eşyanın görünme uzaklığı; INCE: ayrıntılı biçim
  let esyaBM = null, esyaNo = null, kirli = false, tazeX = 1e9, tazeZ = 1e9, sira = [], planG = null, siraX = 1e9, siraZ = 1e9, evD = 1e9, evSayac = 0, tazeSayac = 0, kis = null;
  const kisMi = () => (globalThis.__agridaTarlaU?.mevsim.value ?? 1) === 3 || (globalThis.__agridaHavaU?.kar.value ?? 0) > 0.5;
  const _X = new THREE.Vector3(), _Y = new THREE.Vector3(), _Z = new THREE.Vector3(), _M = new THREE.Matrix4(), _C = new THREE.Color();
  function esyaKur() {
    const G = esyaGeolari(THREE, mobil), L = Object.values(G).flat(); let v = 0, n = 0; for (const g of new Set(L)) { v += g.attributes.position.count; n += g.index.count; }
    esyaBM = new THREE.BatchedMesh(esyaN, v, n, koyMalzeme(koyGercekMi(koy.uslup))); esyaBM.name = 'koy_avlu'; esyaBM.castShadow = !mobil; esyaBM.receiveShadow = true; esyaBM.frustumCulled = false; esyaBM.sortObjects = false;
    const no = new Map(); esyaNo = {}; for (const [ad, q] of Object.entries(G)) esyaNo[ad] = q.map((g) => { if (!no.has(g)) no.set(g, esyaBM.addGeometry(g)); return no.get(g); });
    for (let i = 0; i < esyaN; i++) { esyaBM.addInstance(0); esyaBM.setColorAt(i, _C.setRGB(1, 1, 1)); esyaBM.setVisibleAt(i, false); } grup.add(esyaBM); bilgi.cizim++;
  }
  function tazele(x, z) {
    const L = []; evYakin(x, z, ER[0] + 16, (e) => { if (e.plan) for (const o of e.plan) { if ((o.m === 1 && kis) || (o.m === 2 && !kis)) continue; const d = Math.hypot(o.x - x, o.z - z); if (d < (ESYA[o.tur].kucuk ? ER[1] : ER[0])) L.push([d, o]); } });
    if (!L.length && !esyaBM) return; if (!esyaBM) esyaKur(); if (L.length > esyaN) { const on = (q) => q[0] * (ESYA[q[1].tur].kaba ? 0.6 : 1); L.sort((a, b) => on(a) - on(b)); L.length = esyaN; } // iri olan önce
    for (let i = 0; i < esyaN; i++) {
      const q = L[i]; if (!q) { esyaBM.setVisibleAt(i, false); continue; } const [d, o] = q, c = Math.cos(o.yon), s = Math.sin(o.yon);
      _X.set(c, o.mx, -s).normalize(); _Z.set(s, o.mz, c).normalize(); _Y.crossVectors(_Z, _X).normalize(); _Z.crossVectors(_X, _Y); if (o.olc) { _X.multiplyScalar(o.olc); _Y.multiplyScalar(o.olc); _Z.multiplyScalar(o.olc); } // eğimli yerde yamaca yatar
      esyaBM.setGeometryIdAt(i, esyaNo[o.tur + (ESYA[o.tur].cesit ? o.v : '')][d < INCE ? 0 : 1]); esyaBM.setMatrixAt(i, _M.makeBasis(_X, _Y, _Z).setPosition(o.x - kx, o.y - 0.02, o.z - kz));
      if (o.renk) _C.setHex(o.renk); else _C.setRGB(o.ton, o.ton, o.ton); esyaBM.setColorAt(i, _C); esyaBM.setVisibleAt(i, true);
    }
  }
  // avlu hayvanları havuzdan: oyuncuya en yakın yuvalara yerleşir, kışın çoğu içeride
  const HAVUZ = { tavuk: [tavuklar.filter((a) => !a.horoz), 95, 0.4], horoz: [tavuklar.filter((a) => a.horoz), 95, 0.4], kaz: [kazlar, 105, 0.5], inek: [inekler.filter((a) => !a.buzagi), 150, 0.3], buzagi: [inekler.filter((a) => a.buzagi), 140, 0.15], kopek: [kopekler.filter((a) => a.avlu), 110, 1] };
  const goster = (a, v) => { a.yok = !v; if (H3 && a.hid !== undefined) H3.goster(a.hid, v); };
  function yuvaDagit(x, z) {
    const L = {}; for (const t in HAVUZ) L[t] = [];
    evYakin(x, z, (mobil ? 85 : 150) + 16, (e) => { for (const y of e.yuva ?? []) { const [, R, pay] = HAVUZ[y.tur], d = Math.hypot(y.x - x, y.z - z); if (d < R * (mobil ? 0.55 : 1) && (!kis || y.h < pay)) L[y.tur].push([d, y]); } });
    for (const t in HAVUZ) {
      const A = HAVUZ[t][0], S = L[t].sort((a, b) => a[0] - b[0]).slice(0, A.length).map((q) => q[1]), ist = new Set(S), bosta = [];
      for (const a of A) if (!a.yuva || !ist.has(a.yuva)) { if (a.yuva) a.yuva.a = null; a.yuva = null; bosta.push(a); }
      for (const y of S) { if (y.a) continue; const a = bosta.pop(); if (!a) break; a.yuva = y; y.a = a; a.ox = a.x = y.x; a.oz = a.z = y.z; a.y = yer(y.x, y.z); a.yon = y.h * 6.28; a.egX = undefined; a.gez = false; goster(a, true); if (H3 && a.tur) durus(a, 0, 60); }
      for (const a of bosta) if (!a.yok) goster(a, false);
    }
  }
  const esyada = (a, x, z) => { const P = a.yuva?.e.plan; if (P) for (const o of P) { if (o.tur === 'saman' || o.tur === 'serili') continue; const dx = x - o.x, dz = z - o.z, c = Math.cos(o.yon), s = Math.sin(o.yon); if (Math.abs(dx * c - dz * s) < o.a + 0.08 && Math.abs(dx * s + dz * c) < o.b + 0.08) return true; } return false; };
  const icinde = (o, x, z, p) => { const dx = x - o.x, dz = z - o.z, c = Math.cos(o.yon), s = Math.sin(o.yon); return Math.abs(dx * c - dz * s) < o.a - p && Math.abs(dx * s + dz * c) < o.b - p; };
  const gecemez = (a, x, z) => a.yuva?.ic ? !icinde(a.yuva.ic, x, z, 0.35) : yolMu(x, z) || binaMi(x, z) || camurMu(x, z) || (esyada(a, x, z) && !esyada(a, a.x, a.z));
  function cevreAdim(adim, x, z) {
    if ((evSayac -= adim) <= 0) {
      evSayac = 0.4; evD = 1e9; for (const e of evL) { const d = Math.hypot(e.cx - x, e.cz - z); if (d < evD) evD = d; }
      const k = kisMi(); if (k !== kis) { kis = k; kirli = true; tazeSayac = 0; for (const a of koyunlar) goster(a, !k || H(a.offX, a.offZ, 275) < 0.45); } // kışın sürünün çoğu ağılda
    }
    if (evD > PLAN_R) return;
    if (Math.hypot(x - siraX, z - siraZ) > 14) { siraX = x; siraZ = z; sira = []; evYakin(x, z, PLAN_R, (e) => { if (!e.plan) sira.push([Math.hypot(e.cx - x, e.cz - z), e]); }); sira.sort((a, b) => b[0] - a[0]); }
    if (planG || sira.length) { const t = performance.now(), but = mobil ? 1 : 1.5; do { planG ??= planIs(sira.pop()[1]); if (planG.next().done) { planG = null; kirli = true; } } while ((planG || sira.length) && performance.now() - t < but); }
    tazeSayac -= adim; const git = Math.hypot(x - tazeX, z - tazeZ);
    if ((kirli && (tazeSayac <= 0 || !sira.length)) || git > 6) { kirli = false; tazeSayac = 0.35; tazeX = x; tazeZ = z; tazele(x, z); yuvaDagit(x, z); }
  }

  // ---------------- GÜNCELLEME & CANLANDIRMA & SES ----------------
  let zaman = 0;
  let saatSayac = 0;
  let saat = saatOku(saatAl);
  let sonGeceMi = null;
  let inekSesSayac = 7 + H(kx, kz, 201) * 7;
  let tavukSesSayac = 3.5 + H(kx, kz, 202) * 4;
  let horozSesSayac = 4 + H(kx, kz, 203) * 6;
  let esekSesSayac = 14 + H(kx, kz, 204) * 12;

  function geceDurumUygula(geceMi) {
    if (sonGeceMi === geceMi) return;
    sonGeceMi = geceMi;
    // Gece köylülerin çoğu (kadınlar, yaşlılar, çocuklar) ve oyun topu içeri gider; çoban yalnız sürü nöbetinde kalabilir
    if (koyluBM) {
      for (const o of kadinlar) koyluBM.setVisibleAt(o.id, !geceMi);
      for (const o of yaslilar) koyluBM.setVisibleAt(o.id, !geceMi);
      for (const o of cocuklar) koyluBM.setVisibleAt(o.id, !geceMi);
      // İkinci çoban varsa o da gece içeride olsun (en fazla 1 nöbetçi çoban veya hiç)
      for (let i = 0; i < cobanlar.length; i++) koyluBM.setVisibleAt(cobanlar[i].id, !geceMi || i === 0);
    }
    if (detayBM && futbolTopu) {
      detayBM.setVisibleAt(futbolTopu.id, !geceMi);
    }
  }
  geceDurumUygula((_hariciGece !== null && _hariciGece > 0.35) || saat >= 20.5 || saat < 6.0);

  function guncelle(dt = 0.016, kamera = null, geceArg = null) {
    const adim = Math.min(Math.max(dt || 0, 0), 0.1);
    const camX = kamera?.position?.x ?? kx;
    const camZ = kamera?.position?.z ?? kz;

    // En yakın köy yaşamı kümesine uzaklık
    let enYakinD = Infinity;
    for (let i = 0; i < kumeMerkezleri.length; i++) {
      const d = Math.hypot(camX - kumeMerkezleri[i][0], camZ - kumeMerkezleri[i][1]);
      if (d < enYakinD) enYakinD = d;
    }
    cevreAdim(adim, camX, camZ);
    if (evD < enYakinD) enYakinD = evD;

    // 400 m dışında çizilmez
    if (enYakinD > 400) {
      grup.visible = false;
      return;
    }
    grup.visible = true;

    // Gece/gündüz ve sabah saati denetimi (0.5 sn'de bir)
    saatSayac -= adim;
    if (saatSayac <= 0 || geceArg !== null) {
      saatSayac = 0.5;
      saat = saatOku(saatAl);
      const gVal = geceArg !== null ? geceArg : _hariciGece;
      const geceMi = gVal !== null ? gVal > 0.35 : (saat >= 20.5 || saat < 6.0);
      geceDurumUygula(geceMi);
    }

    // 150 m dışında canlandırma tamamen durur
    if (enYakinD > 150) return;

    zaman += adim;
    const geceMi = !!sonGeceMi;
    const sabahMi = saat >= 5.0 && saat <= 9.0;
    const ses = sesAl(sec.ses);

    // ---- 1) Koyun sürüsü (yavaş yamaçta gezinme + otlama salınımı + bacak titreşimi) ----
    if (koyunlar.length) {
      for (const s of suruler) {
        const ds = Math.hypot(camX - s.x, camZ - s.z);
        if (ds > 155) continue;
        // Sürü merkezi gündüz yamaçta ağır ağır dolaşır (meradan sapmadan)
        if (!geceMi) {
          s.faz += adim * 0.14;
          const hdx = Math.cos(s.faz) * 8.5, hdz = Math.sin(s.faz * 0.73) * 8.5;
          const nx = s.ox + hdx, nz = s.oz + hdz;
          const gx = s.x + (nx - s.x) * Math.min(1, adim * 0.18);
          const gz = s.z + (nz - s.z) * Math.min(1, adim * 0.18);
          if (!yolMu(gx, gz) && !binaMi(gx, gz) && !camurMu(gx, gz)) { s.x = gx; s.z = gz; }
        }
        // Sürü sesleri: koyun meleme ve koyun çanı
        if (ses && ds < 98) {
          s.sesSayac -= adim;
          if (s.sesSayac <= 0) {
            ses.koyunMeleme?.(ds);
            s.sesSayac = (geceMi ? 18 : 5.5) + Math.random() * 6.5;
          }
          s.canSayac -= adim;
          if (s.canSayac <= 0) {
            if (!geceMi || Math.random() < 0.25) ses.koyunCani?.(ds);
            s.canSayac = (geceMi ? 16 : 3.8) + Math.random() * 5.0;
          }
        }
      }
      for (let i = 0; i < koyunlar.length; i++) {
        const a = koyunlar[i]; if (a.yok) continue;
        const da = Math.hypot(camX - a.x, camZ - a.z);
        if (da > 150) continue;
        a.durumSure -= adim;
        if (a.durumSure <= 0) {
          a.otlama = geceMi ? true : (Math.random() < 0.62);
          a.durumSure = 2.5 + Math.random() * 5.5;
          if (!a.otlama) {
            const hx = a.suru.x + a.offX - a.x, hz = a.suru.z + a.offZ - a.z;
            const cekim = Math.hypot(hx, hz) > 4.5 ? Math.atan2(hx, hz) : a.yon + (Math.random() - 0.5) * 1.8;
            a.hedefYon = cekim;
          }
        }
        let v = 0;
        if (!a.otlama && !geceMi) {
          // Yumuşak dönüş ve yavaş yürüyüş (yol/bina/çamur kontrolü)
          let fark = a.hedefYon - a.yon;
          while (fark > Math.PI) fark -= Math.PI * 2;
          while (fark < -Math.PI) fark += Math.PI * 2;
          a.yon += fark * Math.min(1, adim * 2.2);
          const nx = a.x + Math.sin(a.yon) * a.hiz * adim;
          const nz = a.z + Math.cos(a.yon) * a.hiz * adim;
          if (!yolMu(nx, nz) && !binaMi(nx, nz) && !camurMu(nx, nz) && !mezarliktaMi(nx, nz)) {
            a.x = nx; a.z = nz; a.y = yer(nx, nz); v = a.hiz;
          } else {
            a.hedefYon = Math.atan2(a.suru.x - a.x, a.suru.z - a.z);
          }
        }
        // Otlarken ağız yerde, çiğneyerek; yürürken baş hafif salınır; gece baş önde durur
        const f = zaman * 3.4 + a.faz;
        durus(a, adim, da, v, { ot: geceMi ? 0 : a.otlama ? 1 : 0, boyun: geceMi ? 0.34 + Math.sin(f * 0.3) * 0.03 : a.otlama ? Math.sin(f) * 0.035 : 0.1 + Math.sin(a.evre * 12.56) * 0.05, bas: a.otlama ? Math.sin(f * 2.1) * 0.05 : 0, kuyruk: Math.sin(f * 0.8) * 0.1 });
      }
    }

    // ---- 2) İnekler ve buzağılar ----
    if (inekler.length) {
      let enYakinInek = Infinity;
      for (let i = 0; i < inekler.length; i++) {
        const a = inekler[i]; if (a.yok) continue;
        const da = Math.hypot(camX - a.x, camZ - a.z);
        if (da < enYakinInek) enYakinInek = da;
        if (da > 150) continue;
        a.durumSure -= adim;
        if (a.durumSure <= 0) {
          a.otlama = geceMi ? false : (Math.random() < 0.62);
          a.durumSure = 4 + Math.random() * 7;
          a.gez = !a.otlama && !geceMi && Math.random() < 0.6;
          if (a.gez) { const dx = a.ox - a.x, dz = a.oz - a.z; a.hedefYon = Math.hypot(dx, dz) > 3 ? Math.atan2(dx, dz) : a.yon + (Math.random() - 0.5) * 1.6; }
        }
        let v = 0;
        if (a.gez) { // ahırın çevresinde birkaç adım
          let fark = a.hedefYon - a.yon; while (fark > Math.PI) fark -= Math.PI * 2; while (fark < -Math.PI) fark += Math.PI * 2;
          a.yon += fark * Math.min(1, adim * 0.9); const h = a.buzagi ? 0.3 : 0.38, nx = a.x + Math.sin(a.yon) * h * adim, nz = a.z + Math.cos(a.yon) * h * adim, u = 1.3 * a.olcek, bx = nx + Math.sin(a.yon) * u, bz = nz + Math.cos(a.yon) * u;
          if (!gecemez(a, bx, bz)) { a.x = nx; a.z = nz; a.y = yer(nx, nz); v = h; } else a.gez = false;
        }
        const f = zaman * (geceMi ? 1.1 : 2.1) + a.faz, sinek = Math.max(0, Math.sin(f * 0.23)) ** 3; // sinek kovalayan kuyruk
        durus(a, adim, da, v, { ot: a.otlama ? 1 : 0, boyun: a.otlama ? Math.sin(f) * 0.03 : (geceMi ? 0.3 : 0.12) + Math.sin(f * 0.33) * 0.06 + Math.sin(a.evre * 12.56) * 0.03 * (v ? 1 : 0), bas: a.otlama ? 0 : Math.sin(f * 1.4) * 0.025, kuyruk: Math.sin(f * 2.3) * (0.08 + 0.42 * sinek) });
      }
      if (ses && enYakinInek < 105) {
        inekSesSayac -= adim;
        if (inekSesSayac <= 0) {
          ses.inekBogurme?.(enYakinInek);
          inekSesSayac = (geceMi ? 24 : 11) + Math.random() * 11;
        }
      }
    }

    // ---- 3) Tavuklar ve horoz (sekerler ve yemlenirler) ----
    if (tavuklar.length) {
      let enYakinTavuk = Infinity, enYakinHoroz = Infinity;
      for (let i = 0; i < tavuklar.length; i++) {
        const a = tavuklar[i]; if (a.yok) continue;
        const da = Math.hypot(camX - a.x, camZ - a.z);
        if (da < enYakinTavuk) enYakinTavuk = da;
        if (a.horoz && da < enYakinHoroz) enYakinHoroz = da;
        if (da > 150) continue;
        if (geceMi) { // tünemiş: çökük, boynu içeride
          durus(a, adim, da, 0, { dy: -0.05 * a.olcek, boyun: -0.25, bas: 0.5 });
          continue;
        }
        a.durumSure -= adim;
        if (a.durumSure <= 0) {
          a.gagalama = Math.random() < 0.45;
          a.durumSure = 0.9 + Math.random() * 2.2;
          if (!a.gagalama) {
            const dx = a.ox - a.x, dz = a.oz - a.z;
            a.yon = Math.hypot(dx, dz) > 3.2 ? Math.atan2(dx, dz) : a.yon + (Math.random() - 0.5) * 2.2;
          }
        }
        let v = 0;
        if (!a.gagalama) { // kısa kısa yürür: iki adım, dur
          v = Math.sin(zaman * 2.3 + a.sekmeFaz) > -0.35 ? (a.horoz ? 0.34 : 0.4) : 0;
          const nx = a.x + Math.sin(a.yon) * v * adim;
          const nz = a.z + Math.cos(a.yon) * v * adim;
          if (!gecemez(a, nx, nz)) {
            a.x = nx; a.z = nz; a.y = yer(nx, nz);
          } else {
            a.yon += 2.1;
          }
        }
        const g = a.gagalama ? smo3(Math.sin(zaman * 5.2 + a.faz) * 1.4 + 0.45) : 0; // gagalama: gövde öne eğilir, gaga yere değer
        durus(a, adim, da, v, { ot: g, boyun: v ? Math.sin(a.evre * 12.56) * 0.16 : Math.sin(zaman * 0.9 + a.faz) * 0.05, bas: v ? -Math.sin(a.evre * 12.56) * 0.14 : Math.sin(zaman * 1.7 + a.faz) * 0.1 });
      }
      if (ses && !geceMi && enYakinTavuk < 65) {
        tavukSesSayac -= adim;
        if (tavukSesSayac <= 0) {
          ses.tavukGidaklama?.(enYakinTavuk);
          tavukSesSayac = 4.5 + Math.random() * 6.0;
        }
      }
      if (ses && sabahMi && enYakinHoroz < 118) {
        horozSesSayac -= adim;
        if (horozSesSayac <= 0) {
          ses.horozOtusu?.(enYakinHoroz);
          horozSesSayac = 11 + Math.random() * 11;
        }
      }
    }

    // ---- 4) Eşekler (hafif nefes ve baş/gövde salınımı) ----
    if (esekler.length) {
      let enYakinEsek = Infinity;
      for (let i = 0; i < esekler.length; i++) {
        const a = esekler[i];
        const da = Math.hypot(camX - a.x, camZ - a.z);
        if (da < enYakinEsek) enYakinEsek = da;
        if (da < 150) esekAgi[i]?.e.animasyon(adim, { hiz: 0, mesafe: da, otlan: !geceMi });
      }
      if (ses && !geceMi && enYakinEsek < 82) {
        esekSesSayac -= adim;
        if (esekSesSayac <= 0) {
          ses.anirma?.(enYakinEsek);
          esekSesSayac = 18 + Math.random() * 18;
        }
      }
    }

    // ---- 5) Köylüler BatchedMesh (çoban, çeşme, tezek, yaşlılar, top oynayan çocuklar) ----
    if (koyluBM) {
      for (let i = 0; i < cobanlar.length; i++) {
        const c = cobanlar[i];
        if (geceMi && i > 0) continue;
        if (Math.hypot(camX - c.x, camZ - c.z) > 150) continue;
        const f = zaman * 1.8 + c.faz;
        const yon = Math.atan2(c.suru.x - c.x, c.suru.z - c.z) + Math.sin(f * 0.4) * 0.25;
        dummy.position.set(c.x - kx, c.y, c.z - kz);
        dummy.rotation.set(Math.sin(f) * 0.03, yon, Math.cos(f * 0.7) * 0.025, 'YXZ');
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        koyluBM.setMatrixAt(c.id, dummy.matrix);
      }
      if (!geceMi) {
        for (const k of kadinlar) {
          if (Math.hypot(camX - k.x, camZ - k.z) > 150) continue;
          const f = zaman * (k.rol === 'tezek' ? 3.2 : 2.1) + k.faz;
          const egim = k.rol === 'tezek' ? (0.34 + Math.sin(f) * 0.14) : (0.14 + Math.sin(f) * 0.08);
          dummy.position.set(k.x - kx, k.y, k.z - kz);
          dummy.rotation.set(egim, k.yon + Math.sin(f * 0.5) * 0.12, Math.cos(f) * 0.04, 'YXZ');
          dummy.scale.setScalar(k.olcek);
          dummy.updateMatrix();
          koyluBM.setMatrixAt(k.id, dummy.matrix);
        }
        for (const y of yaslilar) {
          if (Math.hypot(camX - y.x, camZ - y.z) > 150) continue;
          const f = zaman * 1.4 + y.faz;
          dummy.position.set(y.x - kx, y.y, y.z - kz);
          dummy.rotation.set(Math.sin(f) * 0.03, y.yon + Math.sin(f * 0.5) * 0.08, 0, 'YXZ');
          dummy.scale.setScalar(y.olcek);
          dummy.updateMatrix();
          koyluBM.setMatrixAt(y.id, dummy.matrix);
        }
        for (let i = 0; i < cocuklar.length; i++) {
          const ch = cocuklar[i];
          if (Math.hypot(camX - ch.x, camZ - ch.z) > 150) continue;
          const f = zaman * 2.2 + ch.faz;
          const a = ch.aci0 + Math.sin(f * 0.45) * 0.45;
          const r = ch.r * (0.82 + Math.sin(f * 0.7) * 0.18);
          const nx = ch.ox + Math.cos(a) * r, nz = ch.oz + Math.sin(a) * r;
          if (!yolMu(nx, nz) && !binaMi(nx, nz) && !camurMu(nx, nz)) {
            ch.x = nx; ch.z = nz; ch.y = yer(nx, nz);
          }
          const topX = futbolTopu ? futbolTopu.x : ch.ox;
          const topZ = futbolTopu ? futbolTopu.z : ch.oz;
          ch.yon = Math.atan2(topX - ch.x, topZ - ch.z);
          const kos = zaman * 9.0 + ch.faz;
          dummy.position.set(ch.x - kx, ch.y + Math.abs(Math.sin(kos)) * 0.07, ch.z - kz);
          dummy.rotation.set(0.08, ch.yon, Math.sin(kos) * 0.09, 'YXZ');
          dummy.scale.setScalar(ch.olcek);
          dummy.updateMatrix();
          koyluBM.setMatrixAt(ch.id, dummy.matrix);
        }
      }
    }

    // ---- 6) Kangal köpekleri ve kazlar ----
    {
      // Kangal köpekleri: sürü başında nöbet; oyuncu < 36 m yaklaşınca dönüp havlar ve öne atılır
      for (const kp of kopekler) {
        if (kp.yok) continue;
        const dk = Math.hypot(camX - kp.x, camZ - kp.z);
        if (dk > 150) continue;
        kp.havlaBekle = Math.max(0, kp.havlaBekle - adim);
        kp.havlaAn = Math.max(0, kp.havlaAn - adim);
        let v = 0, havla = 0;

        const HR = kp.avlu ? 13 : 36; // avlu köpeği yalnız avlusuna yaklaşana havlar
        if (dk < HR) {
          // Oyuncuya dön ve havla
          kp.yon = Math.atan2(camX - kp.x, camZ - kp.z);
          if (kp.havlaBekle <= 0) {
            ses?.kopekHavlama?.(dk);
            kp.havlaBekle = 4.2 + Math.random() * 3.8;
            kp.havlaAn = 0.65;
          }
          // Oyuncuya doğru 4 m kadar tetikte yaklaş (sürüden kopmadan)
          if (dk > 7.5 && Math.hypot(kp.x - kp.ox, kp.z - kp.oz) < (kp.avlu ? 1.6 : 6.5)) {
            const nx = kp.x + Math.sin(kp.yon) * 1.9 * adim;
            const nz = kp.z + Math.cos(kp.yon) * 1.9 * adim;
            if (!gecemez(kp, nx, nz)) {
              kp.x = nx; kp.z = nz; kp.y = yer(nx, nz); v = 1.9;
            }
          }
          if (kp.havlaAn > 0) havla = Math.abs(Math.sin(zaman * 14));
        } else {
          // Sürü çevresinde sakin devriye
          const pA = zaman * 0.35 + kp.faz;
          const dR = kp.avlu ? 1.1 : 3.2, hx = kp.ox + Math.cos(pA) * dR, hz = kp.oz + Math.sin(pA) * dR;
          const dx = hx - kp.x, dz = hz - kp.z, d = Math.hypot(dx, dz);
          if (d > 0.25) {
            kp.yon = Math.atan2(dx, dz);
            const nx = kp.x + (dx / d) * 0.65 * adim, nz = kp.z + (dz / d) * 0.65 * adim;
            if (!gecemez(kp, nx, nz)) {
              kp.x = nx; kp.z = nz; kp.y = yer(nx, nz); v = 0.65;
            }
          }
        }
        durus(kp, adim, dk, v, { boyun: dk < HR ? -0.08 - havla * 0.16 : 0.16 + Math.sin(zaman * 0.7 + kp.faz) * 0.05, bas: havla * 0.2 - (dk < HR ? 0.05 : 0), govde: -havla * 0.05, kuyruk: Math.sin(zaman * (dk < HR ? 9 : 2.2) + kp.faz) * (dk < HR ? 0.3 : 0.12) });
      }

      // Kazlar (paytak paytak salınarak yürür)
      for (const kzA of kazlar) {
        if (kzA.yok) continue;
        const dKaz = Math.hypot(camX - kzA.x, camZ - kzA.z);
        if (dKaz > 150) continue;
        const otK = Math.sin(zaman * 0.31 + kzA.faz * 3) > 0.35; let v = 0; // ara ara durup otlar
        if (!geceMi && !otK) {
          const pA = zaman * 0.55 + kzA.faz;
          const hx = kzA.ox + Math.cos(pA) * 2.2, hz = kzA.oz + Math.sin(pA * 0.8) * 2.2;
          const dx = hx - kzA.x, dz = hz - kzA.z, d = Math.hypot(dx, dz);
          if (d > 0.15) {
            kzA.yon = Math.atan2(dx, dz);
            const nx = kzA.x + (dx / d) * 0.45 * adim, nz = kzA.z + (dz / d) * 0.45 * adim;
            if (!gecemez(kzA, nx, nz)) {
              kzA.x = nx; kzA.z = nz; kzA.y = yer(nx, nz); v = 0.45;
            }
          }
        }
        durus(kzA, adim, dKaz, v, { ot: otK && !geceMi ? 1 : 0, dy: geceMi ? -0.09 * kzA.olcek : 0, yatis: v ? Math.sin(kzA.evre * 6.283) * 0.1 : 0, boyun: (geceMi ? -0.3 : 0) + Math.sin(zaman * 0.8 + kzA.faz) * 0.05 + (otK ? Math.sin(zaman * 7 + kzA.faz) * 0.06 : 0), bas: Math.sin(zaman * 1.1 + kzA.faz) * 0.06, kuyruk: Math.sin(zaman * 3 + kzA.faz) * 0.08 });
      }

      // Futbol topu (çocuklar arasında paslaşır ve seker)
      if (detayBM && futbolTopu && !geceMi && cocuklar.length >= 2) {
        const dtTop = Math.hypot(camX - futbolTopu.ox, camZ - futbolTopu.oz);
        if (dtTop <= 150) {
          futbolTopu.t += adim / futbolTopu.sure;
          if (futbolTopu.t >= 1) {
            futbolTopu.t = 0;
            futbolTopu.kaynakI = futbolTopu.hedefI;
            futbolTopu.hedefI = (futbolTopu.hedefI + 1 + Math.floor(Math.random() * (cocuklar.length - 1))) % cocuklar.length;
            futbolTopu.sure = 1.0 + Math.random() * 0.7;
          }
          const a = cocuklar[futbolTopu.kaynakI], b = cocuklar[futbolTopu.hedefI];
          const u = futbolTopu.t;
          futbolTopu.x = a.x + (b.x - a.x) * u;
          futbolTopu.z = a.z + (b.z - a.z) * u;
          futbolTopu.y = yer(futbolTopu.x, futbolTopu.z) + Math.sin(u * Math.PI) * 0.75;
          dummy.position.set(futbolTopu.x - kx, futbolTopu.y, futbolTopu.z - kz);
          dummy.rotation.set(zaman * 5, zaman * 3, 0);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          detayBM.setMatrixAt(futbolTopu.id, dummy.matrix);
        }
      }
    }
    H3?.bitir();
  }

  // Çarpışma (canli-engel.js): koyun, köpek, kaz ve tavuk kaçar; inek ağır çekilir; eşek ve köylüler yerinde durur (araba önlerinde durur)
  const kaydir = (a, oran) => (dx, dz, temas) => {
    if (temas && oran < 1) return false; // inek itilmez, araba önünde durur
    const nx = a.x + dx * oran, nz = a.z + dz * oran; if (binaMi(nx, nz) || mezarliktaMi(nx, nz)) return false;
    a.x = nx; a.z = nz; a.y = yer(nx, nz); if (oran === 1) a.yon = Math.atan2(dx, dz); a.otlama = a.gagalama = false; a.durumSure = Math.max(a.durumSure ?? 0, 0.6); return true;
  };
  const canliSil = canliKaynagiEkle((x, z, R, cb) => {
    if (!grup.visible || kapandi || Math.hypot(kx - x, kz - z) > 2500) return;
    const bak = (L, r, oran, hafif) => { for (const a of L) if (!a.yok && Math.abs(a.x - x) < R && Math.abs(a.z - z) < R) cb(a.x, a.z, a.buzagi ? r * 0.6 : r, oran ? (a._kaydir ??= kaydir(a, oran)) : null, hafif); };
    bak(koyunlar, 0.34, 1); bak(inekler, 0.62, 0.4); bak(kopekler, 0.3, 1); bak(tavuklar, 0.12, 1, true); bak(kazlar, 0.16, 1, true); bak(esekler, 0.5, 0);
    if (evD < R + 60) evYakin(x, z, R + 16, (e) => { if (e.plan) for (const o of e.plan) { // avlu eşyası: uzun olan yan yana dairelerle; yumuşak ve küçük olan engel değil
      const E = ESYA[o.tur]; if (E.kucuk || (o.m === 1 && kis) || (o.m === 2 && !kis) || (mobil && Math.hypot(o.x - x, o.z - z) > ER[0]) || Math.abs(o.x - x) > R + o.a || Math.abs(o.z - z) > R + o.a) continue;
      if (o.tur === 'agil') { const c = Math.cos(o.yon), s = Math.sin(o.yon); for (let i = 0; i < 24; i++) { const q = (i % 6) / 6 * 2 - 1, y = Math.floor(i / 6), u = y === 0 ? q : y === 1 ? 1 : y === 2 ? -q : -1, v = y === 0 ? -1 : y === 1 ? q : y === 2 ? 1 : -q; cb(o.x + u * o.a * c + v * o.b * s, o.z - u * o.a * s + v * o.b * c, 0.3, null); } continue; }
      const n = Math.max(1, Math.round(o.a / o.b)), u = Math.max(0, o.a - o.b), c = Math.cos(o.yon), s = Math.sin(o.yon); for (let i = 0; i < n; i++) { const q = n > 1 ? ((2 * i) / (n - 1) - 1) * u : 0; cb(o.x + c * q, o.z - s * q, o.b * 0.95, null); }
    } });
    if (sonGeceMi) { if (cobanlar.length) bak([cobanlar[0]], 0.3, 0); } else { bak(cobanlar, 0.3, 0); bak(kadinlar, 0.32, 0); bak(yaslilar, 0.34, 0); bak(cocuklar, 0.26, 0); }
  });

  function dispose() {
    canliSil();
    if (grup.parent) grup.parent.remove(grup);
    // Paylaşılan tür geometrileri ve malzeme önbellekte kalır; yalnız bu köyün örnek/yığın tamponları bırakılır
    kapandi = true; H3?.dispose();
    for (const { e } of esekAgi) e.grup.traverse((o) => { o.skeleton?.dispose(); o.geometry?.dispose(); });
    koyluBM?.dispose();
    detayBM?.dispose();
    esyaBM?.dispose();
  }

  const konum = (tur) => { for (const { cx, cz } of siraliEv.slice(0, 40)) { let q = null; evYakin(cx, cz, 0.5, (e) => { planla(e); q ??= e.yuva.find((y) => y.tur === tur); }); if (q) return [Math.round(q.x * 10) / 10, Math.round(q.z * 10) / 10]; } return null; };
  const sureMs = Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0) * 10) / 10;
  const bilgi = {
    ad: koy.ad ?? '',
    mobil,
    cizim: cizimSayisi,
    sureMs,
    koyun: koyunlar.length,
    inek: inekler.length,
    tavuk: tavuklar.length,
    kaz: kazlar.length,
    esek: esekler.length,
    kopek: kopekler.length,
    koylu: koyluSay,
    kumeler: kumeMerkezleri.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10]),
    suruMerkez: suruler[0] ? [Math.round(suruler[0].x * 10) / 10, Math.round(suruler[0].z * 10) / 10] : null,
    cesmeMerkez: cesmeler[0] ? [Math.round(cesmeler[0][0] * 10) / 10, Math.round(cesmeler[0][1] * 10) / 10] : null,
    sahaMerkez: sahaMerkez ? [Math.round(sahaMerkez[0] * 10) / 10, Math.round(sahaMerkez[1] * 10) / 10] : null,
    kopekKonum: kopekler[0] ? [Math.round(kopekler[0].x * 10) / 10, Math.round(kopekler[0].z * 10) / 10] : null,
    get inekKonum() { return konum('inek'); }, get avluKonum() { return konum('tavuk'); }, // köy merkezine en yakın yuva
    esekKonum: esekler[0] ? [Math.round(esekler[0].x * 10) / 10, Math.round(esekler[0].z * 10) / 10] : null,
    yasliKonum: yaslilar[0] ? [Math.round(yaslilar[0].x * 10) / 10, Math.round(yaslilar[0].z * 10) / 10] : null,
  };
  grup.userData.bilgi = bilgi;

  // hepsiniPlanla: deneme betiği için (araclar/ilce-ev-koyhayat.mjs); oyunda ev ev, yaklaşınca
  return { grup, guncelle, dispose, bilgi, hepsiniPlanla() { let enUzun = 0; for (const e of evL) { const g = planIs(e); let b; do { const t = performance.now(); b = g.next().done; enUzun = Math.max(enUzun, performance.now() - t); } while (!b); } return { enUzun, esya: evL.flatMap((e) => e.plan), patika: evL.map((e) => e.patika).filter(Boolean), yuva: evL.flatMap((e) => e.yuva), yuz: evL.map((e) => e.yuz).filter((v) => typeof v === 'boolean') }; } };
}
