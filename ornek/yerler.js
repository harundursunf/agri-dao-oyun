// Saray çevresi gerçek OSM konumları (Doğubayazıt Kalesi, Urartu kaya mezarı, Eski Bayezıd Camii,
// Ahmed-i Hani Türbesi, kalıntılar, kafeler, piknik/kamp/seyir/otopark/gişe/tabela) ve kayalık taşlar.
// DOM yok, harici model/resim yok — her şey kodla üretilir, tüm 7 üslupla uyumlu (malzeme + PALET).
import * as THREE from './lib/three.module.js';
import { kesmeTasDokusu } from './saray.js';
import { arabaSadeGeometri } from './araba.js';
import { YERLER_ATLA, CEVRE_HARIC, PARK_YERLERI, MEYDAN_UST } from './saray-cevre-veri.js'; // saray meydanı ve kafe saray-cevre.js'te

const SARAY_YARICAP = 1250; // m: saray çevresindeki yerler
const PARK_RENKLER = ['#ece8df', '#c7c3bc', '#4a5562', '#8f3028', '#2f5372', '#4c6652', '#c8a85c', '#5b4c42'];

// Konuma bağlı deterministik 0..1 sayı
function hash(x, z, t = 0) {
  let h = Math.imul((Math.floor(x * 11.7) | 0) ^ 0x9e3779b9, 0x85ebca6b) ^
          Math.imul((Math.floor(z * 5.3) | 0) + t * 1013, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

function alan(p) {
  let a = 0;
  for (let i = 0, n = p.length / 2; i < n; i++) {
    const j = (i + 1) % n;
    a += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1];
  }
  return a / 2;
}

function tersCevir(p) {
  const r = [];
  for (let i = p.length / 2 - 1; i >= 0; i--) r.push(p[i * 2], p[i * 2 + 1]);
  return r;
}

function icindePoli(x, z, p) {
  let ic = false;
  for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic;
  }
  return ic;
}

// Köşe renkli düz-yüzeyli yapı toplayıcısı (tek çizim çağrısı)
class YapiAgi {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.k = 0; }
  _nor(a, b, c) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const L = Math.hypot(nx, ny, nz) || 1;
    return [nx / L, ny / L, nz / L];
  }
  _ekle(q, n, col) {
    const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
    const uv = ay >= ax && ay >= az ? [q[0] / 3, q[2] / 3] : (ax >= az ? [q[2] / 3, q[1] / 3] : [q[0] / 3, q[1] / 3]);
    this.p.push(q[0], q[1], q[2]);
    this.n.push(n[0], n[1], n[2]);
    this.c.push(col.r, col.g, col.b);
    this.u.push(uv[0], uv[1]);
    return this.k++;
  }
  ucgen(a, b, c, col) {
    const n = this._nor(a, b, c);
    const i0 = this._ekle(a, n, col), i1 = this._ekle(b, n, col), i2 = this._ekle(c, n, col);
    this.i.push(i0, i1, i2);
  }
  dortgen(a, b, c, d, col) {
    const n = this._nor(a, b, c);
    const i0 = this._ekle(a, n, col), i1 = this._ekle(b, n, col), i2 = this._ekle(c, n, col), i3 = this._ekle(d, n, col);
    this.i.push(i0, i1, i2, i0, i2, i3);
  }
  // Eksen hizalı veya Y ekseninde döndürülmüş prizma kutu
  kutuYonlu(cx, y0, cz, gen, yuk, der, yon, duvar, ust = duvar) {
    if (gen <= 1e-4 || yuk <= 1e-4 || der <= 1e-4) return;
    const hw = gen / 2, hd = der / 2, y1 = y0 + yuk;
    const s = Math.sin(yon), c = Math.cos(yon);
    const pt = (lx, ly, lz) => [cx + lx * c + lz * s, ly, cz - lx * s + lz * c];
    const A = pt(-hw, y0, hd), B = pt(hw, y0, hd), C = pt(hw, y1, hd), D = pt(-hw, y1, hd);
    const E = pt(hw, y0, -hd), F = pt(-hw, y0, -hd), G = pt(-hw, y1, -hd), H = pt(hw, y1, -hd);
    this.dortgen(A, B, C, D, duvar);
    this.dortgen(E, F, G, H, duvar);
    this.dortgen(B, E, H, C, duvar);
    this.dortgen(F, A, D, G, duvar);
    this.dortgen(D, C, H, G, ust);
  }
  // İki dünya noktası arasına kalın duvar parçası (eğimli arazide üst kotu uçlara göre değişebilir)
  duvarParca(ax, az, bx, bz, kalin, yAlt, yUstA, yUstB, duvar, ust = duvar) {
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    if (L < 0.15) return;
    const nx = (-dz / L) * (kalin / 2), nz = (dx / L) * (kalin / 2);
    const aL0 = [ax + nx, yAlt, az + nz], aR0 = [ax - nx, yAlt, az - nz];
    const bL0 = [bx + nx, yAlt, bz + nz], bR0 = [bx - nx, yAlt, bz - nz];
    const aL1 = [ax + nx, yUstA, az + nz], aR1 = [ax - nx, yUstA, az - nz];
    const bL1 = [bx + nx, yUstB, bz + nz], bR1 = [bx - nx, yUstB, bz - nz];
    this.dortgen(bL0, aL0, aL1, bL1, duvar);
    this.dortgen(aR0, bR0, bR1, aR1, duvar);
    this.dortgen(aL0, aR0, aR1, aL1, duvar);
    this.dortgen(bR0, bL0, bL1, bR1, duvar);
    this.dortgen(aL1, aR1, bR1, bL1, ust);
  }
  // Düz şerit (otopark çizgileri için yukarı bakan dörtgen)
  serit(ax, ya, az, bx, yb, bz, gen, col) {
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    if (L < 0.05) return;
    const nx = (-dz / L) * (gen / 2), nz = (dx / L) * (gen / 2);
    this.dortgen(
      [ax - nx, ya, az - nz], [ax + nx, ya, az + nz],
      [bx + nx, yb, bz + nz], [bx - nx, yb, bz - nz],
      col,
    );
  }
  // Çokgen prizma (isteğe bağlı yatay iki renkli taş kuşaklarıyla)
  cokgenPrizma(halka, yAlt, yUst, duvar, ust, bantRenk = null, bantYuk = 0.6) {
    const p = alan(halka) > 0 ? tersCevir(halka) : halka;
    const n = p.length / 2;
    const yKatlar = [];
    if (bantRenk && bantYuk > 0) {
      let y = yAlt;
      let bi = 0;
      while (y < yUst - 1e-3) {
        const y2 = Math.min(yUst, y + bantYuk);
        yKatlar.push([y, y2, bi % 2 ? bantRenk : duvar]);
        y = y2; bi++;
      }
    } else {
      yKatlar.push([yAlt, yUst, duvar]);
    }
    for (const [ya, yb, col] of yKatlar) {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1];
        this.dortgen([ax, ya, az], [bx, ya, bz], [bx, yb, bz], [ax, yb, az], col);
      }
    }
    // Üst kapak
    const v2 = [];
    for (let i = 0; i < n; i++) v2.push(new THREE.Vector2(p[i * 2], p[i * 2 + 1]));
    const tris = THREE.ShapeUtils.triangulateShape(v2, []);
    for (const [a, b, c] of tris) {
      const A = [p[a * 2], yUst, p[a * 2 + 1]];
      const B = [p[b * 2], yUst, p[b * 2 + 1]];
      const C = [p[c * 2], yUst, p[c * 2 + 1]];
      const nor = this._nor(A, B, C);
      if (nor[1] >= 0) this.ucgen(A, B, C, ust);
      else this.ucgen(A, C, B, ust);
    }
  }
  kesikKoni(cx, cz, rAlt, rUst, y0, y1, n, col, kapakUst = false, kapakAlt = false, aci = 0) {
    for (let i = 0; i < n; i++) {
      const a0 = aci + (Math.PI * 2 * i) / n, a1 = aci + (Math.PI * 2 * (i + 1)) / n;
      const b0 = [cx + rAlt * Math.sin(a0), y0, cz + rAlt * Math.cos(a0)];
      const b1 = [cx + rAlt * Math.sin(a1), y0, cz + rAlt * Math.cos(a1)];
      const u0 = [cx + rUst * Math.sin(a0), y1, cz + rUst * Math.cos(a0)];
      const u1 = [cx + rUst * Math.sin(a1), y1, cz + rUst * Math.cos(a1)];
      this.dortgen(b0, b1, u1, u0, col);
      if (kapakUst && rUst > 1e-4) this.ucgen(u0, u1, [cx, y1, cz], col);
      if (kapakAlt && rAlt > 1e-4) this.ucgen(b1, b0, [cx, y0, cz], col);
    }
  }
  koni(cx, cz, r, y0, y1, n, col) {
    const tepe = [cx, y1, cz];
    for (let i = 0; i < n; i++) {
      const a0 = (Math.PI * 2 * i) / n, a1 = (Math.PI * 2 * (i + 1)) / n;
      this.ucgen([cx + r * Math.sin(a0), y0, cz + r * Math.cos(a0)], [cx + r * Math.sin(a1), y0, cz + r * Math.cos(a1)], tepe, col);
    }
  }
  kubbe(cx, cz, r, hYuk, y0, n, halka, col) {
    const pt = (i, j) => {
      const t = (Math.PI / 2) * (j / halka), a = (Math.PI * 2 * i) / n;
      const rr = r * Math.pow(Math.cos(t), 0.88);
      return [cx + rr * Math.sin(a), y0 + hYuk * Math.sin(t), cz + rr * Math.cos(a)];
    };
    const tepe = [cx, y0 + hYuk, cz];
    for (let j = 0; j < halka; j++) for (let i = 0; i < n; i++) {
      if (j === halka - 1) this.ucgen(pt(i, j), pt(i + 1, j), tepe, col);
      else this.dortgen(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), col);
    }
  }
  // Üçgen kesitli çadır / beşik çatı
  cadir(cx, y0, cz, gen, yuk, boy, yon, col) {
    const hw = gen / 2, hb = boy / 2, s = Math.sin(yon), c = Math.cos(yon);
    const pt = (lx, ly, lz) => [cx + lx * c + lz * s, y0 + ly, cz - lx * s + lz * c];
    const A = pt(-hw, 0, hb), B = pt(hw, 0, hb), C = pt(0, yuk, hb);
    const D = pt(-hw, 0, -hb), E = pt(hw, 0, -hb), F = pt(0, yuk, -hb);
    this.ucgen(A, B, C, col);
    this.ucgen(E, D, F, col);
    this.dortgen(B, E, F, C, col);
    this.dortgen(D, A, C, F, col);
  }
  geometri() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.k > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere();
    return g;
  }
}

function halkaKot(halka, zemin) {
  let yMin = Infinity, yMax = -Infinity, cx = 0, cz = 0;
  const n = halka.length / 2;
  for (let i = 0; i < n; i++) {
    const x = halka[i * 2], z = halka[i * 2 + 1], y = zemin.y(x, z);
    yMin = Math.min(yMin, y); yMax = Math.max(yMax, y);
    cx += x; cz += z;
  }
  return { yMin, yMax, cx: cx / n, cz: cz / n };
}

function egimBul(zemin, x, z, d = 3) {
  const gx = (zemin.y(x + d, z) - zemin.y(x - d, z)) / (2 * d);
  const gz = (zemin.y(x, z + d) - zemin.y(x, z - d)) / (2 * d);
  return { gx, gz, egim: Math.hypot(gx, gz) };
}

// 1) Doğubayazıt Kalesi + sarp sırt taş basamaklı patikası
function kaleKur(ag, yer, zemin, R) {
  const cx = yer.x, cz = yer.z;
  // Kayalık sırta oturan düzensiz 7 köşeli kale sur hattı
  const kose = [
    [cx - 23, cz + 9],
    [cx - 12, cz + 17],
    [cx + 10, cz + 15],
    [cx + 24, cz + 4],
    [cx + 21, cz - 14],
    [cx + 3, cz - 18],
    [cx - 17, cz - 12],
  ];
  const kY = kose.map(([x, z]) => zemin.y(x, z));

  // Dış surlar (kısmen sağlam mazgallı, kısmen yıkık kademeli taş duvarlar)
  for (let i = 0; i < kose.length; i++) {
    const j = (i + 1) % kose.length;
    const [ax, az] = kose[i], [bx, bz] = kose[j];
    const ya = kY[i], yb = kY[j];
    const L = Math.hypot(bx - ax, bz - az);
    const parcaSay = Math.max(3, Math.round(L / 7));
    for (let s = 0; s < parcaSay; s++) {
      // Batı giriş kapısı boşluğu (kenar 6→0 ortası)
      if (i === 6 && s === Math.floor(parcaSay / 2)) continue;
      const t0 = s / parcaSay, t1 = (s + 1) / parcaSay;
      const p0x = ax + (bx - ax) * t0, p0z = az + (bz - az) * t0;
      const p1x = ax + (bx - ax) * t1, p1z = az + (bz - az) * t1;
      const z0 = zemin.y(p0x, p0z), z1 = zemin.y(p1x, p1z);
      const yAlt = Math.min(z0, z1) - 5.5;
      const yikik = hash(p0x, p0z, 31) > 0.62;
      const h0 = yikik ? 2.4 + hash(p0x, p0z, 32) * 2.2 : 5.4 + hash(p0x, p0z, 33) * 1.0;
      const h1 = yikik ? 2.1 + hash(p1x, p1z, 34) * 2.2 : 5.4 + hash(p1x, p1z, 35) * 1.0;
      ag.duvarParca(p0x, p0z, p1x, p1z, 1.8, yAlt, z0 + h0, z1 + h1, R.kaleTas, R.kaleUst);
      // Sağlam bölümlere mazgal dişleri
      if (!yikik) {
        const mx = (p0x + p1x) / 2, mz = (p0z + p1z) / 2;
        const my = (z0 + h0 + z1 + h1) / 2;
        const yon = Math.atan2(p1x - p0x, p1z - p0z);
        ag.kutuYonlu(mx, my, mz, 0.85, 0.95, 1.5, yon, R.kaleUst, R.kaleUst);
      }
    }
  }

  // Burçlar ve gözetleme kuleleri (yuvarlak ve kare)
  const burclar = [
    { idx: 0, tip: 'yuvarlak', r: 3.8, h: 8.6 },
    { idx: 2, tip: 'kare', r: 3.4, h: 9.2 },
    { idx: 3, tip: 'yuvarlak', r: 4.1, h: 9.8 },
    { idx: 5, tip: 'kare', r: 3.2, h: 7.4 }, // kısmen yıkık kuzey burcu
    { idx: 6, tip: 'yuvarlak', r: 3.5, h: 8.2 },
  ];
  for (const b of burclar) {
    const [bx, bz] = kose[b.idx];
    const by = kY[b.idx];
    if (b.tip === 'yuvarlak') {
      ag.kesikKoni(bx, bz, b.r + 0.5, b.r, by - 6.0, by + b.h, 12, R.kaleTas, true);
      ag.kesikKoni(bx, bz, b.r + 0.2, b.r + 0.2, by + b.h - 0.35, by + b.h + 0.15, 12, R.kaleUst, true);
      // Burç üstü mazgal dişleri
      for (let m = 0; m < 6; m++) {
        const a = (Math.PI * 2 * m) / 6;
        if (b.idx === 6 && m % 2 === 0) continue; // kısmen yıkık
        ag.kutuYonlu(bx + Math.sin(a) * (b.r - 0.35), by + b.h + 0.15, bz + Math.cos(a) * (b.r - 0.35), 1.15, 0.95, 0.7, a, R.kaleTas, R.kaleUst);
      }
    } else {
      ag.kutuYonlu(bx, by - 6.0, bz, b.r * 2, b.h + 6.0, b.r * 2, 0.35, R.kaleTas, R.kaleUst);
      ag.kutuYonlu(bx, by + b.h - 0.3, bz, b.r * 2 + 0.4, 0.45, b.r * 2 + 0.4, 0.35, R.kaleUst, R.kaleUst);
    }
  }

  // İç kale / sarnıç yıkık taş duvarları (sırtta merkezde)
  const ic = [
    [cx - 4, cz - 5, cx + 8, cz - 4],
    [cx + 8, cz - 4, cx + 10, cz + 5],
    [cx + 10, cz + 5, cx - 2, cz + 6],
    [cx - 2, cz + 6, cx - 4, cz + 1],
  ];
  for (const [ax, az, bx, bz] of ic) {
    const ya = zemin.y(ax, az), yb = zemin.y(bx, bz);
    ag.duvarParca(ax, az, bx, bz, 1.3, Math.min(ya, yb) - 3.5, ya + 3.4, yb + 2.8, R.kaleKoyu, R.kaleUst);
  }

  // Sırtı çıkan taş basamaklı patika (Eski Bayezıd Camii doğusundan kale kapısına)
  const basX = cx - 34, basZ = cz + 6;
  const bitX = cx - 19, bitZ = cz - 1;
  const yon = Math.atan2(bitX - basX, bitZ - basZ);
  const adimSay = 18;
  for (let i = 0; i <= adimSay; i++) {
    const t = i / adimSay;
    const sx = basX + (bitX - basX) * t + Math.sin(t * Math.PI) * 2.2;
    const sz = basZ + (bitZ - basZ) * t + Math.sin(t * Math.PI * 2) * 0.8;
    const sy = zemin.y(sx, sz);
    ag.kutuYonlu(sx, sy - 0.55, sz, 2.5, 0.72, 1.15, yon, R.kaleKoyu, R.silme);
  }
}

// 2) Urartu kaya mezarı (doğal kayalık yamaca oyulmuş giriş açıklığı ve nişler)
function urartuMezariKur(ag, yer, zemin, R) {
  const cx = yer.x, cz = yer.z, cy = zemin.y(cx, cz);
  const { gx, gz } = egimBul(zemin, cx, cz, 4);
  // Yokuş aşağı dışa bakan yön (doğal kaya yüzü)
  const yon = Math.atan2(-gx, -gz);
  const s = Math.sin(yon), c = Math.cos(yon);
  const pt = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];

  // Yamaç içine gömülü ana kaya kütlesi + eğimli/kademeli doğal kaya tepesi (kutu gibi durmasın)
  ag.kutuYonlu(cx, cy - 5.5, cz, 8.8, 10.6, 5.2, yon, R.kayaKoyu, R.kaya);
  ag.cadir(cx, cy + 5.1, cz, 9.2, 2.8, 5.6, yon, R.kaya);
  const [kx1, kz1] = pt(-4.4, -0.7);
  ag.kutuYonlu(kx1, cy - 5.0, kz1, 3.6, 8.6, 4.4, yon + 0.22, R.kaya, R.kayaKoyu);
  ag.cadir(kx1, cy + 3.6, kz1, 3.8, 1.9, 4.6, yon + 0.22, R.kayaKoyu);
  const [kx2, kz2] = pt(4.5, -0.8);
  ag.kutuYonlu(kx2, cy - 5.0, kz2, 3.4, 9.1, 4.2, yon - 0.18, R.kaya, R.kayaKoyu);
  ag.cadir(kx2, cy + 4.1, kz2, 3.6, 2.1, 4.4, yon - 0.18, R.kayaKoyu);

  // Kaya yüzünde kademeli oyulmuş mezar çerçevesi ve karanlık oda açıklığı
  const [fx, fz] = pt(0, 2.55);
  ag.kutuYonlu(fx, cy + 0.2, fz, 3.4, 4.4, 0.55, yon, R.kaleKoyu, R.kaya);
  const [ox, oz] = pt(0, 2.75);
  ag.kutuYonlu(ox, cy + 0.45, oz, 2.1, 3.4, 0.45, yon, R.oyuk, R.oyuk);
  // Üst taş lento ve iki küçük Urartu adak nişi
  const [lx, lz] = pt(0, 2.72);
  ag.kutuYonlu(lx, cy + 3.85, lz, 3.9, 0.65, 0.72, yon, R.kaleUst, R.kaleUst);
  for (const yan of [-2.4, 2.4]) {
    const [nx, nz] = pt(yan, 2.65);
    ag.kutuYonlu(nx, cy + 1.5, nz, 0.85, 1.35, 0.35, yon, R.oyuk, R.oyuk);
  }
  // Önünde kayaya oyulmuş dar sahanlık
  const [sx, sz] = pt(0, 3.45);
  ag.kutuYonlu(sx, cy - 3.5, sz, 4.8, 3.85, 1.6, yon, R.kayaKoyu, R.kaleUst);
}

// 3) Eski Bayezıd Camii (gerçek halka üzerinde tek kubbeli, kuzeybatı tek şerefeli minareli erken Osmanlı camisi)
function eskiCamiiKur(ag, yer, zemin, R) {
  const halka = yer.halka;
  if (!halka?.length) return;
  const { yMin, yMax, cx, cz } = halkaKot(halka, zemin);
  const yTaban = yMax + 0.35;
  const hDuvar = 8.4;

  // Altı dolu taş teras kaidesi (dik yamaçta sağlam oturur, ayak gibi durmaz)
  const genisHalka = [];
  for (let i = 0; i < halka.length; i += 2) {
    const dx = halka[i] - cx, dz = halka[i + 1] - cz;
    const L = Math.hypot(dx, dz) || 1;
    genisHalka.push(halka[i] + (dx / L) * 0.55, halka[i + 1] + (dz / L) * 0.55);
  }
  ag.cokgenPrizma(genisHalka, yMin - 5.0, yTaban - 0.35, R.kaide, R.silme);
  ag.cokgenPrizma(genisHalka, yTaban - 0.35, yTaban, R.silme, R.cati);
  // Kesme taş gövde + hafif yatay bant vurgusu + saçak silmesi
  ag.cokgenPrizma(halka, yTaban, yTaban + hDuvar, R.tas, R.cati, R.tasBant, 1.4);
  ag.cokgenPrizma(halka, yTaban + hDuvar, yTaban + hDuvar + 0.35, R.silme, R.cati);

  // Yan cephe pencereleri ve batı/kuzey giriş kemeri
  for (const dz of [-4.2, 0.0, 4.2]) {
    ag.kutuYonlu(270.25, yTaban + 2.2, cz + dz, 0.28, 2.1, 1.25, 0, R.oyuk, R.silme);
    ag.kutuYonlu(283.75, yTaban + 2.2, cz + dz, 0.28, 2.1, 1.25, 0, R.oyuk, R.silme);
  }
  ag.kutuYonlu(cx, yTaban + 0.1, -101.1, 2.4, 4.0, 0.45, 0, R.oyuk, R.silme);
  ag.kutuYonlu(cx, yTaban + 4.1, -101.15, 3.1, 0.45, 0.6, 0, R.silme, R.silme);

  // Merkezi tek kubbe (sekizgen geçiş + kasnak + taş kubbe + alem)
  const kcx = cx, kcz = cz + 0.8;
  const rKubbe = 5.15;
  const yUst = yTaban + hDuvar + 0.35;
  ag.kesikKoni(kcx, kcz, rKubbe + 0.85, rKubbe + 0.32, yUst, yUst + 1.45, 8, R.tas, true, false, Math.PI / 8);
  ag.kesikKoni(kcx, kcz, rKubbe + 0.22, rKubbe + 0.22, yUst + 1.45, yUst + 2.65, 16, R.tasBant, true);
  ag.kesikKoni(kcx, kcz, rKubbe + 0.38, rKubbe + 0.38, yUst + 2.5, yUst + 2.75, 16, R.silme, true, true);
  ag.kubbe(kcx, kcz, rKubbe, 4.6, yUst + 2.75, 18, 7, R.kubbe);
  ag.kesikKoni(kcx, kcz, 0.16, 0.05, yUst + 7.25, yUst + 8.65, 8, R.silme, true);

  // Kuzeybatı köşesinde tek şerefeli kesme taş minare (OSM halka KB köşesi ≈ 271.9, -99.3)
  const mx = 271.9, mz = -99.3;
  ag.kutuYonlu(mx, yTaban, mz, 2.8, hDuvar + 1.4, 2.8, 0, R.tas, R.cati);
  ag.kesikKoni(mx, mz, 1.55, 1.0, yTaban + hDuvar + 1.4, yTaban + hDuvar + 2.5, 8, R.tasBant, true, false, Math.PI / 8);
  const yGov = yTaban + hDuvar + 2.5, ySer = yTaban + 17.4;
  ag.kesikKoni(mx, mz, 0.96, 0.90, yGov, ySer, 14, R.tas);
  // Tek şerefe + petek + taş külah + alem
  ag.kesikKoni(mx, mz, 0.90, 1.45, ySer - 0.55, ySer, 14, R.silme, false, true);
  ag.kesikKoni(mx, mz, 1.45, 1.45, ySer, ySer + 0.92, 14, R.tas, true);
  ag.kesikKoni(mx, mz, 0.74, 0.70, ySer + 0.92, ySer + 3.6, 14, R.tas);
  ag.koni(mx, mz, 0.82, ySer + 3.6, ySer + 6.9, 14, R.kubbe);
  ag.kesikKoni(mx, mz, 0.07, 0.03, ySer + 6.8, ySer + 7.9, 8, R.silme, true);
}

// 4) Ahmed-i Hani Türbesi (beyaz/kırmızı almaşık kesme taş sıraları ve taş kubbe/külah)
function ahmedHaniKur(ag, yer, zemin, R) {
  const halka = yer.halka;
  if (!halka?.length) return;
  const { yMin, yMax, cx, cz } = halkaKot(halka, zemin);
  const yTaban = yMax + 0.3;
  const hDuvar = 6.8;

  // Kaide + beyaz ve kırmızı almaşık kesme taş duvar sıraları
  ag.cokgenPrizma(halka, yMin - 3.5, yTaban, R.kaide, R.cati);
  ag.cokgenPrizma(halka, yTaban, yTaban + hDuvar, R.beyazTas, R.cati, R.kirmiziTas, 0.58);
  ag.cokgenPrizma(halka, yTaban + hDuvar, yTaban + hDuvar + 0.36, R.silme, R.cati);

  // Ana türbe kubbesi (güney kanat) ve yan bölüm kubbesi (kuzey kanat)
  const yUst = yTaban + hDuvar + 0.36;
  const k1x = cx - 0.8, k1z = cz + 3.4;
  ag.kesikKoni(k1x, k1z, 4.5, 4.1, yUst, yUst + 1.35, 8, R.beyazTas, true, false, Math.PI / 8);
  ag.kesikKoni(k1x, k1z, 4.25, 4.25, yUst + 1.15, yUst + 1.45, 8, R.kirmiziTas, true, true, Math.PI / 8);
  ag.kubbe(k1x, k1z, 4.05, 4.3, yUst + 1.45, 16, 7, R.kubbe);
  ag.kesikKoni(k1x, k1z, 0.14, 0.04, yUst + 5.65, yUst + 6.9, 8, R.silme, true);

  const k2x = cx + 0.4, k2z = cz - 5.4;
  ag.kesikKoni(k2x, k2z, 3.25, 3.0, yUst, yUst + 1.0, 8, R.beyazTas, true, false, Math.PI / 8);
  ag.kubbe(k2x, k2z, 2.95, 2.9, yUst + 1.0, 14, 6, R.kubbe);
  ag.kesikKoni(k2x, k2z, 0.11, 0.04, yUst + 3.85, yUst + 4.75, 8, R.silme, true);

  // Batı cephesinde küçük taş giriş sundurması / kemerli açıklık
  ag.kutuYonlu(cx - 6.8, yTaban, cz + 1.5, 1.4, 4.2, 3.0, 0.4, R.beyazTas, R.kirmiziTas);
  ag.kutuYonlu(cx - 7.3, yTaban + 0.1, cz + 1.5, 0.45, 3.2, 1.8, 0.4, R.oyuk, R.oyuk);
}

// 5) Kalıntılar (Eski Doğubeyazıt ve saray çevresindeki tarihi:ruins halkaları)
function kalintiKur(ag, yer, zemin, yd, R) {
  const halka = yer.halka;
  if (!halka?.length) return;
  const n = halka.length / 2;
  const buyuk = yer.id === 'w95822701';

  // Çevre boyunca yıkık, kesintili alçak taş duvar parçaları
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ax = halka[i * 2], az = halka[i * 2 + 1], bx = halka[j * 2], bz = halka[j * 2 + 1];
    const L = Math.hypot(bx - ax, bz - az);
    const adim = buyuk ? 14 : 9;
    const parca = Math.max(1, Math.round(L / adim));
    for (let s = 0; s < parca; s++) {
      const t0 = s / parca, t1 = (s + 0.85) / parca;
      const p0x = ax + (bx - ax) * t0, p0z = az + (bz - az) * t0;
      const p1x = ax + (bx - ax) * t1, p1z = az + (bz - az) * t1;
      const r = hash(p0x, p0z, 41);
      if (r < (buyuk ? 0.42 : 0.26)) continue; // yıkık boşluk
      if (yd && yd.mesafe((p0x + p1x) / 2, (p0z + p1z) / 2) < 2.2) continue;
      const y0 = zemin.y(p0x, p0z), y1 = zemin.y(p1x, p1z);
      const h0 = 0.85 + hash(p0x, p0z, 42) * 1.7;
      const h1 = 0.85 + hash(p1x, p1z, 43) * 1.6;
      ag.duvarParca(p0x, p0z, p1x, p1z, 0.85, Math.min(y0, y1) - 1.4, y0 + h0, y1 + h1, R.kalinti, R.kaleUst);
    }
  }

  // Eski Doğubeyazıt (w95822701) içinde yıkık taş ev temelleri / L duvarlar
  if (buyuk) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) {
      x0 = Math.min(x0, halka[i * 2]); x1 = Math.max(x1, halka[i * 2]);
      z0 = Math.min(z0, halka[i * 2 + 1]); z1 = Math.max(z1, halka[i * 2 + 1]);
    }
    let say = 0;
    for (let gx = x0 + 18; gx < x1 - 15 && say < 24; gx += 42) {
      for (let gz = z0 + 18; gz < z1 - 15 && say < 24; gz += 42) {
        const px = gx + (hash(gx, gz, 44) - 0.5) * 24;
        const pz = gz + (hash(gx, gz, 45) - 0.5) * 24;
        if (!icindePoli(px, pz, halka)) continue;
        if (yd && yd.mesafe(px, pz) < 4.5) continue;
        const a = hash(px, pz, 46) * Math.PI * 2;
        const boy1 = 5.5 + hash(px, pz, 47) * 5.0;
        const boy2 = 4.0 + hash(px, pz, 48) * 4.0;
        const ax = px + Math.cos(a) * boy1, az = pz + Math.sin(a) * boy1;
        const bx = px - Math.sin(a) * boy2, bz = pz + Math.cos(a) * boy2;
        const yp = zemin.y(px, pz), ya = zemin.y(ax, az), yb = zemin.y(bx, bz);
        ag.duvarParca(px, pz, ax, az, 0.72, Math.min(yp, ya) - 1.2, yp + 1.9, ya + 1.1, R.kalinti, R.kaleUst);
        ag.duvarParca(px, pz, bx, bz, 0.72, Math.min(yp, yb) - 1.2, yp + 1.8, yb + 1.25, R.kalinti, R.kaleUst);
        say++;
      }
    }
  }
}

// 6) Kafe, çay bahçesi ve hediyelik eşya (küçük yapı + teras + şemsiyeli masa/sandalyeler)
function kafeKur(ag, yer, zemin, dizin, semsiyeler, R) {
  const cx = yer.x, cz = yer.z, cy = zemin.y(cx, cz);
  const hediyelik = yer.tur === 'dukkan:gift';
  const yon = Math.atan2(-cx, -cz); // saraya / manzaraya dönük
  const s = Math.sin(yon), c = Math.cos(yon);
  const pt = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];

  // Düz taş/ahşap teras platformu (eğime sağlam gömülü)
  const terGen = hediyelik ? 7.2 : 10.5, terDer = hediyelik ? 5.6 : 7.8;
  let yMin = cy, yMax = cy;
  for (const [dx, dz] of [[-terGen / 2, -terDer / 2], [terGen / 2, -terDer / 2], [-terGen / 2, terDer / 2], [terGen / 2, terDer / 2]]) {
    const [wx, wz] = pt(dx, dz);
    const wy = zemin.y(wx, wz);
    yMin = Math.min(yMin, wy); yMax = Math.max(yMax, wy);
  }
  const yTer = yMax + 0.15;
  ag.kutuYonlu(cx, yMin - 2.6, cz, terGen, yTer - (yMin - 2.6), terDer, yon, R.kaide, R.ahsapAcik);

  // Küçük kafe / çay ocağı / dükkan yapısı (mevcut bina üstüne binmiyorsa)
  const [yx, yz] = pt(0, -terDer * 0.24);
  if (!dizin?.icinde(yx, yz)) {
    const kw = hediyelik ? 4.8 : 5.6, kd = 3.2, kh = 3.0;
    ag.kutuYonlu(yx, yTer, yz, kw, kh, kd, yon, R.tas, R.cati);
    ag.cadir(yx, yTer + kh, yz, kw + 0.5, 1.1, kd + 0.5, yon, R.kirmiziTas);
    // Ön pencere / tezgah + tente
    const [tx, tz] = pt(0, -terDer * 0.24 + kd / 2 + 0.08);
    ag.kutuYonlu(tx, yTer + 1.0, tz, kw * 0.68, 1.25, 0.2, yon, R.oyuk, R.oyuk);
    const [tenX, tenZ] = pt(0, -terDer * 0.24 + kd / 2 + 0.75);
    ag.kutuYonlu(tenX, yTer + 2.45, tenZ, kw + 0.2, 0.14, 1.55, yon, R.tente, R.tente);
  }

  // Teras masaları, tabureler ve şemsiyeler (hediyelik dükkânda 1, kafelerde 4)
  const noktalar = hediyelik ? [[0, 1.4]] : [[-3.2, 1.6], [0, 1.9], [3.2, 1.6], [-1.7, -0.4], [2.4, -0.4]];
  for (let i = 0; i < noktalar.length; i++) {
    const [lx, lz] = noktalar[i];
    const [mx, mz] = pt(lx, lz);
    semsiyeler.push({ x: mx, y: yTer, z: mz, renkIdx: i });
  }
}

// 7) Piknik alanı (ahşap piknik masaları + taş ocak)
function piknikKur(ag, yer, zemin, R) {
  const cx = yer.x, cz = yer.z;
  const yerlesim = [[-4.2, -1.8, 0.2], [1.2, -2.5, -0.35], [4.0, 2.2, 0.6], [-2.5, 3.2, -0.15]];
  for (const [dx, dz, yon] of yerlesim) {
    const px = cx + dx, pz = cz + dz, py = zemin.y(px, pz);
    // Masa üstü + 2 bank + ayaklar
    ag.kutuYonlu(px, py + 0.72, pz, 1.9, 0.09, 0.85, yon, R.ahsap, R.ahsapAcik);
    ag.kutuYonlu(px, py - 0.35, pz, 1.4, 1.08, 0.16, yon, R.ahsapKoyu, R.ahsapKoyu);
    const s = Math.sin(yon), c = Math.cos(yon);
    for (const yan of [-0.72, 0.72]) {
      ag.kutuYonlu(px + yan * s, py + 0.44, pz + yan * c, 1.85, 0.08, 0.32, yon, R.ahsap, R.ahsapAcik);
      ag.kutuYonlu(px + yan * s, py - 0.35, pz + yan * c, 1.35, 0.8, 0.12, yon, R.ahsapKoyu, R.ahsapKoyu);
    }
  }
  // Küçük taş piknik ocağı
  const ox = cx - 0.5, oz = cz + 0.8, oy = zemin.y(ox, oz);
  ag.kutuYonlu(ox, oy - 0.4, oz, 1.2, 1.25, 1.0, 0.3, R.kaleTas, R.kaleUst);
  ag.kutuYonlu(ox, oy + 0.85, oz, 0.55, 0.7, 0.55, 0.3, R.kaleKoyu, R.kaleUst);
}

// 8) Seyir noktası (taş teras + korkuluk + saraya bakan dürbün direği + bank)
function seyirKur(ag, yer, zemin, R) {
  const cx = yer.x, cz = yer.z, cy = zemin.y(cx, cz);
  const yon = Math.atan2(-cx, -cz); // İshak Paşa Sarayı'na (0,0) doğru
  const s = Math.sin(yon), c = Math.cos(yon);
  const pt = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];

  // Eğimli yamaca sağlam oturan taş seyir platformu (6.8 × 4.6 m)
  let yMin = cy, yMax = cy;
  for (const [dx, dz] of [[-3.4, -2.3], [3.4, -2.3], [-3.4, 2.3], [3.4, 2.3]]) {
    const [wx, wz] = pt(dx, dz);
    const wy = zemin.y(wx, wz);
    yMin = Math.min(yMin, wy); yMax = Math.max(yMax, wy);
  }
  const yTer = yMax + 0.2;
  ag.kutuYonlu(cx, yMin - 3.5, cz, 6.8, yTer - (yMin - 3.5), 4.6, yon, R.kaide, R.silme);

  // Ön ve yan korkuluklar (dikmeler + 2 yatay çubuk)
  const dikmeNoktalar = [[-3.2, 2.1], [-1.6, 2.1], [0, 2.1], [1.6, 2.1], [3.2, 2.1], [-3.2, 0], [3.2, 0], [-3.2, -2.1], [3.2, -2.1]];
  for (const [dx, dz] of dikmeNoktalar) {
    const [px, pz] = pt(dx, dz);
    ag.kutuYonlu(px, yTer, pz, 0.12, 1.08, 0.12, yon, R.demir, R.demir);
  }
  const [onX, onZ] = pt(0, 2.1);
  ag.kutuYonlu(onX, yTer + 0.98, onZ, 6.5, 0.08, 0.1, yon, R.ahsap, R.ahsap);
  ag.kutuYonlu(onX, yTer + 0.52, onZ, 6.5, 0.06, 0.08, yon, R.demir, R.demir);
  for (const yan of [-3.2, 3.2]) {
    const [yx, yz] = pt(yan, 0);
    ag.kutuYonlu(yx, yTer + 0.98, yz, 0.1, 0.08, 4.3, yon, R.ahsap, R.ahsap);
  }

  // Seyir dürbünü direği (saraya doğru bakar)
  const [dx, dz] = pt(0.2, 1.45);
  ag.kesikKoni(dx, dz, 0.24, 0.20, yTer, yTer + 0.12, 8, R.demir, true);
  ag.kesikKoni(dx, dz, 0.065, 0.055, yTer + 0.12, yTer + 1.38, 8, R.demir, true);
  ag.kutuYonlu(dx, yTer + 1.34, dz, 0.28, 0.18, 0.54, yon, R.demirAcik, R.demirAcik);
  // Bank
  const [bx, bz] = pt(-1.3, -1.1);
  ag.kutuYonlu(bx, yTer + 0.45, bz, 2.1, 0.09, 0.48, yon, R.ahsap, R.ahsapAcik);
  ag.kutuYonlu(bx, yTer, bz, 1.7, 0.45, 0.12, yon, R.demir, R.demir);
}

// 9) Bilgi tabelası ve bilet gişesi
function tabelaVeGiseKur(ag, yer, zemin, R) {
  if (yer.tur === 'turizm:information') {
    const cx = yer.x, cz = yer.z, cy = zemin.y(cx, cz);
    const yon = Math.atan2(-cx, -cz);
    const s = Math.sin(yon), c = Math.cos(yon);
    const pt = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
    for (const dx of [-1.15, 1.15]) {
      const [px, pz] = pt(dx, 0);
      ag.kutuYonlu(px, cy - 0.5, pz, 0.16, 2.9, 0.16, yon, R.ahsapKoyu, R.ahsapKoyu);
    }
    ag.kutuYonlu(cx, cy + 0.95, cz, 2.35, 1.35, 0.14, yon, R.ahsap, R.ahsap);
    const [px, pz] = pt(0, 0.08);
    ag.kutuYonlu(px, cy + 1.05, pz, 2.1, 1.12, 0.04, yon, R.beyazTas, R.beyazTas);
    ag.cadir(cx, cy + 2.35, cz, 2.85, 0.45, 0.95, yon, R.kirmiziTas);
  } else if (yer.tur === 'dukkan:ticket') {
    // Doğu merdivenini kapatmamak için merdiven güneyine 5 m yanaş
    const cx = yer.x + 2.5, cz = yer.z + 7.2, cy = zemin.y(cx, cz);
    const yon = Math.atan2(-cx, -cz) + 0.35;
    const s = Math.sin(yon), c = Math.cos(yon);
    const pt = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
    ag.kutuYonlu(cx, cy - 1.2, cz, 3.4, 3.9, 2.6, yon, R.tas, R.cati);
    ag.cadir(cx, cy + 2.7, cz, 4.1, 0.95, 3.3, yon, R.kirmiziTas);
    const [wx, wz] = pt(0, 1.32);
    ag.kutuYonlu(wx, cy + 1.05, wz, 1.7, 1.05, 0.12, yon, R.oyuk, R.oyuk);
    ag.kutuYonlu(wx, cy + 0.95, wz, 1.95, 0.12, 0.38, yon, R.silme, R.silme);
  }
}

// 10) Kamp yerleri (renkli A-çadırlar + taş ateş çemberi)
function kampKur(ag, yer, zemin, R) {
  const cx = yer.x, cz = yer.z;
  const cadirRenk = [R.cadir1, R.cadir2, R.cadir3, R.tente];
  const yerlesim = [[-4.8, -2.0, 0.4], [3.6, -3.2, -0.7], [4.5, 3.4, 1.2], [-3.2, 4.2, -0.3]];
  for (let i = 0; i < yerlesim.length; i++) {
    const [dx, dz, yon] = yerlesim[i];
    const px = cx + dx, pz = cz + dz, py = zemin.y(px, pz);
    ag.cadir(px, py - 0.15, pz, 2.2, 1.55, 2.8, yon, cadirRenk[i % cadirRenk.length]);
  }
  // Kamp ateşi taş çemberi
  const cy = zemin.y(cx, cz);
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8;
    ag.kutuYonlu(cx + Math.sin(a) * 0.65, cy - 0.1, cz + Math.cos(a) * 0.65, 0.28, 0.24, 0.26, a, R.kayaKoyu, R.kaya);
  }
  ag.kutuYonlu(cx, cy, cz, 0.65, 0.14, 0.14, 0.5, R.ahsapKoyu, R.ahsapKoyu);
  ag.kutuYonlu(cx, cy, cz, 0.65, 0.14, 0.14, -0.7, R.ahsapKoyu, R.ahsapKoyu);
}

// 11) Otopark çizgileri ve park halindeki arabalar
function otoparkKur(cizgiAg, yer, zemin, yd, parkArabalar, R) {
  const cx = yer.x, cz = yer.z;
  let yon = 0.1;
  let say = 6;
  let basX = cx - 8.5, basZ = cz;
  if (yer.id === 'w1552243786') {
    yon = 0.08;
    say = 10;
    basX = 166; basZ = 82;
  } else {
    yon = 0.42;
    say = 5;
    basX = cx - 7; basZ = cz - 1;
  }
  const ux = Math.cos(yon), uz = -Math.sin(yon); // sıra ekseni
  const vx = Math.sin(yon), vz = Math.cos(yon);  // araç yönü
  const ara = 2.95, boy = 4.9;

  for (let i = 0; i <= say; i++) {
    const ox = basX + ux * (i * ara), oz = basZ + uz * (i * ara);
    const ax = ox - vx * (boy / 2), az = oz - vz * (boy / 2);
    const bx = ox + vx * (boy / 2), bz = oz + vz * (boy / 2);
    cizgiAg.serit(ax, zemin.y(ax, az) + 0.14, az, bx, zemin.y(bx, bz) + 0.14, bz, 0.14, R.cizgi);
    if (i < say && hash(ox, oz, 55) > 0.34) {
      const mx = ox + ux * (ara / 2), mz = oz + uz * (ara / 2);
      if (yd && yd.uzerinde(mx, mz)) continue;
      const arYon = Math.atan2(vx, vz) + (hash(mx, mz, 56) > 0.5 ? Math.PI : 0);
      parkArabalar.push({ x: mx, z: mz, yon: arYon, renkIdx: Math.floor(hash(mx, mz, 57) * PARK_RENKLER.length) });
    }
  }
}

// Kafe masa + 4 tabure + şemsiye tek birleştirilmiş geometri (InstancedMesh için)
function semsiyeMasaGeometrisi(R) {
  const ag = new YapiAgi();
  // Masa ayağı + tablası
  ag.kesikKoni(0, 0, 0.07, 0.05, -0.1, 0.74, 6, R.demir);
  ag.kesikKoni(0, 0, 0.58, 0.58, 0.74, 0.80, 10, R.ahsapAcik, true, true);
  // Şemsiye direği + 8 köşeli şemsiye tentesi
  ag.kesikKoni(0, 0, 0.032, 0.028, 0.80, 2.38, 6, R.demirAcik);
  ag.koni(0, 0, 1.32, 2.02, 2.48, 8, R.beyazTas); // örnek rengi instanceColor ile verilir
  // 4 küçük sandalye / tabure
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI * 2 * i) / 4 + 0.4;
    const sx = Math.sin(a) * 0.85, sz = Math.cos(a) * 0.85;
    ag.kutuYonlu(sx, 0, sz, 0.36, 0.46, 0.36, a, R.ahsap, R.ahsapAcik);
  }
  return ag.geometri();
}

// Köşeli doğal kaya geometrisi (InstancedMesh: düz yüzeyli bozulmuş ikosahedron)
function kayaGeometrisi() {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    // Aynı konumdaki köşeler aynı ölçeği alsın diye yuvarlanmış anahtar
    const kx = Math.round(x * 100), ky = Math.round(y * 100), kz = Math.round(z * 100);
    const n = 0.74 + hash(kx + ky * 1.7, kz - ky * 1.3, 71) * 0.46;
    const altDuz = y < -0.35 ? 0.65 : 1.0;
    pos.setXYZ(i, x * n, y * n * altDuz, z * n);
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

export function yerlerKur(yerler, zemin, malzeme, PALET, d = null) {
  const grup = new THREE.Group();
  grup.name = 'yerler';
  if (!Array.isArray(yerler) || !yerler.length) return grup;

  const dizin = d?.dizin ?? null;
  const yd = d?.yd ?? null;
  const sarayYuzey = d?.saray?.userData?.yuzeyY ?? null;

  // Tüm 7 üslupla uyumlu türetilmiş malzeme renkleri
  const R = {
    tas: PALET.tas.clone(),
    tasBant: PALET.tas.clone().lerp(PALET.tasCati, 0.55),
    cati: PALET.tasCati.clone(),
    kaide: PALET.tasCati.clone().multiplyScalar(0.84),
    kubbe: PALET.tasCati.clone().multiplyScalar(0.76),
    silme: PALET.tas.clone().lerp(new THREE.Color('#ffffff'), 0.16),
    beyazTas: PALET.tas.clone().lerp(new THREE.Color('#f4efe4'), 0.62),
    kirmiziTas: PALET.tas.clone().lerp(new THREE.Color('#96422e'), 0.62),
    kaleTas: PALET.arazi.kaya.clone().lerp(PALET.tas, 0.38),
    kaleKoyu: PALET.arazi.kaya.clone().multiplyScalar(0.78),
    kaleUst: PALET.arazi.kaya.clone().lerp(PALET.tas, 0.52),
    kalinti: PALET.arazi.kaya.clone().lerp(PALET.tasCati, 0.48),
    kaya: PALET.arazi.kaya.clone().multiplyScalar(0.92),
    kayaKoyu: PALET.arazi.kaya.clone().multiplyScalar(0.68),
    oyuk: new THREE.Color('#231e1a'),
    ahsap: new THREE.Color('#7a5436'),
    ahsapAcik: new THREE.Color('#9e744e'),
    ahsapKoyu: new THREE.Color('#4f3521'),
    demir: new THREE.Color('#34383d'),
    demirAcik: new THREE.Color('#6b727a'),
    tente: new THREE.Color('#b8442f'),
    cadir1: new THREE.Color('#c85a2b'),
    cadir2: new THREE.Color('#4e754a'),
    cadir3: new THREE.Color('#386985'),
    cizgi: PALET.cizgi.clone(),
  };

  const ag = new YapiAgi();
  const cizgiAg = new YapiAgi();
  const semsiyeler = [];
  const parkArabalar = [];
  const haricPoliler = [];

  // saray çevresi (saray-cevre.js): meydan ve kafe terasına taş saçılmaz; meydanın park yerlerine arabalar (döşeme kotunda)
  for (const p of CEVRE_HARIC) haricPoliler.push(p.flat());
  for (const p of PARK_YERLERI) if (hash(p.x, p.z, 55) > 0.22) parkArabalar.push({ x: p.x, z: p.z, yon: p.yon + (hash(p.x, p.z, 56) > 0.6 ? Math.PI : 0), renkIdx: Math.floor(hash(p.x, p.z, 57) * PARK_RENKLER.length), ust: MEYDAN_UST });
  for (const yer of yerler) {
    if (Math.hypot(yer.x, yer.z) > SARAY_YARICAP) continue;
    if (YERLER_ATLA.has(yer.id)) continue; // seyir noktası, meydan otoparkı, bilet gişesi: saray-cevre.js çizer
    if (yer.id === 'n1502162942') {
      kaleKur(ag, yer, zemin, R);
    } else if (yer.id === 'n12862758801') {
      urartuMezariKur(ag, yer, zemin, R);
    } else if (yer.id === 'w304043708') {
      eskiCamiiKur(ag, yer, zemin, R);
    } else if (yer.id === 'w361317175') {
      ahmedHaniKur(ag, yer, zemin, R);
    } else if (yer.tur === 'tarihi:ruins' && yer.halka?.length) {
      kalintiKur(ag, yer, zemin, yd, R);
    } else if (yer.tur === 'hizmet:cafe' || yer.tur === 'dukkan:gift') {
      kafeKur(ag, yer, zemin, dizin, semsiyeler, R);
    } else if (yer.tur === 'turizm:picnic_site') {
      piknikKur(ag, yer, zemin, R);
    } else if (yer.tur === 'turizm:viewpoint') {
      seyirKur(ag, yer, zemin, R);
    } else if (yer.tur === 'turizm:information' || yer.tur === 'dukkan:ticket') {
      tabelaVeGiseKur(ag, yer, zemin, R);
    } else if (yer.tur === 'turizm:camp_site' || yer.tur === 'turizm:caravan_site') {
      kampKur(ag, yer, zemin, R);
    } else if (yer.tur === 'hizmet:parking') {
      if (yer.halka?.length) haricPoliler.push(yer.halka);
      otoparkKur(cizgiAg, yer, zemin, yd, parkArabalar, R);
    }
  }

  // 1) Ana tarihi yapılar + tesisler tek mesh (kesme taş dokusu ile!)
  if (ag.k > 0) {
    const tasTex = kesmeTasDokusu();
    const m = new THREE.Mesh(ag.geometri(), malzeme('bina', tasTex ? { vertexColors: true, map: tasTex } : { vertexColors: true }));
    m.name = 'yerler_yapilar';
    m.castShadow = true;
    m.receiveShadow = true;
    grup.add(m);
  }

  // 2) Otopark çizgileri
  if (cizgiAg.k > 0) {
    const cm = new THREE.Mesh(
      cizgiAg.geometri(),
      malzeme('yol', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 }),
    );
    cm.name = 'yerler_otopark_cizgi';
    cm.receiveShadow = true;
    grup.add(cm);
  }

  // 3) Kafe şemsiyeleri ve masalar (InstancedMesh)
  if (semsiyeler.length) {
    const smMat = malzeme('bina', { vertexColors: true });
    smMat.userData.outlineParameters = { visible: false };
    const inst = new THREE.InstancedMesh(semsiyeMasaGeometrisi(R), smMat, semsiyeler.length);
    inst.name = 'yerler_semsiyeler';
    const o = new THREE.Object3D();
    const sRenk = [new THREE.Color('#f0eadb'), new THREE.Color('#d9b675'), new THREE.Color('#d47f6a'), new THREE.Color('#9db392')];
    semsiyeler.forEach((s, i) => {
      o.position.set(s.x, s.y, s.z);
      o.rotation.set(0, hash(s.x, s.z, 61) * Math.PI * 2, 0);
      o.scale.set(1, 1, 1);
      o.updateMatrix();
      inst.setMatrixAt(i, o.matrix);
      inst.setColorAt(i, sRenk[s.renkIdx % sRenk.length]);
    });
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.computeBoundingSphere();
    grup.add(inst);
  }

  // 4) Otopark arabaları (arabaSadeGeometri, 2 InstancedMesh)
  if (parkArabalar.length) {
    const { govde, ayrinti } = arabaSadeGeometri();
    const gM = malzeme('araba', {});
    const aM = malzeme('araba', { vertexColors: true });
    gM.userData.outlineParameters = { visible: false };
    aM.userData.outlineParameters = { visible: false };
    const gInst = new THREE.InstancedMesh(govde, gM, parkArabalar.length);
    const aInst = new THREE.InstancedMesh(ayrinti, aM, parkArabalar.length);
    gInst.name = 'yerler_park_govde';
    aInst.name = 'yerler_park_ayrinti';
    const o = new THREE.Object3D(), c = new THREE.Color();
    o.rotation.order = 'YXZ';
    parkArabalar.forEach((p, i) => {
      const fx = Math.sin(p.yon), fz = Math.cos(p.yon);
      const rx = fz, rz = -fx;
      const yOn = zemin.y(p.x + fx * 1.3, p.z + fz * 1.3);
      const yAr = zemin.y(p.x - fx * 1.3, p.z - fz * 1.3);
      const ySol = zemin.y(p.x + rx * 0.75, p.z + rz * 0.75);
      const ySag = zemin.y(p.x - rx * 0.75, p.z - rz * 0.75);
      const yOrt = (yOn + yAr + ySol + ySag) / 4;
      const egim = Math.atan2(yOn - yAr, 2.6);
      const yatis = Math.atan2(ySol - ySag, 1.5);
      o.position.set(p.x, yOrt + 0.02 + (p.ust ?? 0), p.z);
      o.rotation.set(-egim, p.yon, -yatis);
      o.scale.set(1, 1, 1);
      o.updateMatrix();
      gInst.setMatrixAt(i, o.matrix);
      aInst.setMatrixAt(i, o.matrix);
      gInst.setColorAt(i, c.set(PARK_RENKLER[p.renkIdx]));
    });
    gInst.castShadow = true; gInst.receiveShadow = true;
    aInst.castShadow = true;
    gInst.computeBoundingSphere(); aInst.computeBoundingSphere();
    grup.add(gInst, aInst);
  }

  // 5) Saray çevresi yamaç kayalıkları ve taşlar (eğimli yamaçta sıklaşır, yol/bina hariç)
  const kayalar = [];
  const MAX_KAYA = 720;
  for (let gx = -680; gx <= 780 && kayalar.length < MAX_KAYA; gx += 26) {
    for (let gz = -520; gz <= 520 && kayalar.length < MAX_KAYA; gz += 26) {
      const px = gx + (hash(gx, gz, 81) - 0.5) * 22;
      const pz = gz + (hash(gx, gz, 82) - 0.5) * 22;
      if (Math.hypot(px, pz) > 850) continue;
      if (!zemin.yakin.icinde(px, pz, 40)) continue;
      if (dizin?.icinde(px, pz)) continue;
      if (sarayYuzey && sarayYuzey(px, pz) !== null) continue;
      if (yd && yd.mesafe(px, pz) < 4.5) continue;
      if (haricPoliler.some((h) => icindePoli(px, pz, h))) continue;
      // Doğubayazıt Kalesi & Urartu kaya mezarı sırtında ve dik yamaçlarda yoğunlaşsın
      const { egim } = egimBul(zemin, px, pz, 4);
      const kaleYakin = Math.hypot(px - 320, pz + 110) < 120;
      const olasilik = kaleYakin ? 0.78 : egim > 0.35 ? 0.66 : egim > 0.22 ? 0.34 : 0.08;
      if (hash(px, pz, 83) > olasilik) continue;
      const buyuk = egim > 0.36 || kaleYakin ? 1.15 + hash(px, pz, 84) * 2.1 : 0.55 + hash(px, pz, 84) * 1.15;
      kayalar.push([px, pz, buyuk]);
    }
  }
  if (kayalar.length) {
    const kMat = malzeme('arazi', { flatShading: true });
    kMat.userData.outlineParameters = { visible: false };
    const kInst = new THREE.InstancedMesh(kayaGeometrisi(), kMat, kayalar.length);
    kInst.name = 'yerler_kayalar';
    const o = new THREE.Object3D(), col = new THREE.Color();
    const kBaz = PALET.arazi.kaya.clone();
    kayalar.forEach(([x, z, s], i) => {
      const y = zemin.y(x, z);
      const sx = s * (0.85 + hash(x, z, 85) * 0.55);
      const sy = s * (0.45 + hash(x, z, 86) * 0.42);
      const sz = s * (0.80 + hash(x, z, 87) * 0.55);
      o.position.set(x, y - sy * 0.28, z); // yamaca gömülü, havada kalmaz
      o.rotation.set((hash(x, z, 88) - 0.5) * 0.35, hash(x, z, 89) * Math.PI * 2, (hash(x, z, 90) - 0.5) * 0.35);
      o.scale.set(sx, sy, sz);
      o.updateMatrix();
      kInst.setMatrixAt(i, o.matrix);
      const ton = 0.78 + hash(x, z, 91) * 0.34;
      col.copy(kBaz).lerp(PALET.arazi.kahve, hash(x, z, 92) * 0.28).multiplyScalar(ton);
      kInst.setColorAt(i, col);
    });
    kInst.castShadow = true;
    kInst.receiveShadow = true;
    kInst.computeBoundingSphere();
    grup.add(kInst);
  }

  return grup;
}
