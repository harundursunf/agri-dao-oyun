// İshak Paşa Sarayı v2: kodla kurulan düşük üçgenli kütle, ayrıntılı doğu taçkapısı, harem pencereleri,
// giriş merdiveni ve yaya için gezilebilir avlular (DOM yok).
// Bağlayıcı doğrulanmış ölçüler (saray-olculer.json, durum: dogrulandi):
//   - Taban 115 × 50 m, uzun eksen doğu–batı (OSM dış halka azimutu 115,2°), giriş doğu cephede (node 14122206741),
//   - Harem +0,8 m kot farkı, cami kubbe iç çapı > 8 m (pandantifli dört paye), minare kubbenin kuzeybatı köşesinde,
//   - Mutfak ≈ 100 m² (OSM way 1552243795).
// Yükseklikler, kapı/kubbe/minare profilleri ve saçak/mazgal ölçüleri görsel tahmindir; hiçbir yazıda gösterilmez.
import * as THREE from './lib/three.module.js';

const AZIMUT = (115.2 * Math.PI) / 180; // doğu giriş cephesine doğru uzun eksen azimutu
const UZUN = 115, KISA = 50;
const Z0 = -UZUN / 2, Z1 = UZUN / 2, X0 = -KISA / 2, X1 = KISA / 2;
const KARO = 3.0; // kesme taş UV ölçeği (m)

// Kodla kesme taş duvar dokusu (saray ve kale/cami duvarları için; Node'da null)
let _kesmeTasTex = null;
export function kesmeTasDokusu() {
  if (typeof document === 'undefined') return null;
  if (_kesmeTasTex) return _kesmeTasTex;
  const W = 256, H = 256;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = '#e6d8c2'; // sıcak bal/aşı rengi kesme taş (gölgede de sıcak kalsın)
  g.fillRect(0, 0, W, H);
  const satir = 8, sutun = 4, sH = H / satir, sW = W / sutun;
  let tohum = 1337;
  const rnd = () => { tohum = (Math.imul(tohum, 1664525) + 1013904223) >>> 0; return tohum / 4294967296; };
  for (let r = 0; r < satir; r++) {
    const kay = (r % 2) * (sW * 0.5);
    for (let c = -1; c <= sutun; c++) {
      const bx = c * sW + kay, by = r * sH;
      const ton = Math.round(222 + (rnd() - 0.5) * 22);
      const sic = Math.round((rnd() - 0.5) * 12), tur = rnd();
      let rr = ton + 10 + sic, gg = ton - 2, bb = ton - 20 - sic;            // bal rengi
      if (tur < 0.05) { rr += 4; gg -= 5; bb -= 4; }                        // hafif pembemsi taş (seyrek)
      else if (tur > 0.95) { rr -= 14; gg -= 14; bb -= 12; }                // yıpranmış koyu taş (seyrek)
      g.fillStyle = `rgb(${Math.min(255, rr)},${Math.min(255, gg)},${Math.max(0, bb)})`;
      g.fillRect(bx + 1.5, by + 1.5, sW - 3, sH - 3);
      for (let t = 0; t < 26; t++) { // taş tanesi benekleri
        g.fillStyle = rnd() < 0.5 ? 'rgba(90,70,50,0.10)' : 'rgba(255,248,235,0.10)';
        g.fillRect(bx + 2 + rnd() * (sW - 5), by + 2 + rnd() * (sH - 5), 1 + rnd() * 2, 1 + rnd() * 1.5);
      }
      // Hafif üst ışık ve alt gölge kenarı (kabartma hissi)
      g.fillStyle = 'rgba(255,252,244,0.22)';
      g.fillRect(bx + 2, by + 2, sW - 4, 2);
      g.fillStyle = 'rgba(70,56,42,0.18)';
      g.fillRect(bx + 2, by + sH - 4, sW - 4, 2);
    }
  }
  // Harç derz çizgileri
  g.strokeStyle = 'rgba(82,68,54,0.34)';
  g.lineWidth = 2;
  for (let r = 0; r <= satir; r++) {
    g.beginPath(); g.moveTo(0, r * sH); g.lineTo(W, r * sH); g.stroke();
  }
  for (let r = 0; r < satir; r++) {
    const kay = (r % 2) * (sW * 0.5);
    for (let c = 0; c <= sutun; c++) {
      const x = (c * sW + kay) % W;
      g.beginPath(); g.moveTo(x, r * sH); g.lineTo(x, (r + 1) * sH); g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  _kesmeTasTex = tex;
  return tex;
}

// Yerel eksenler: +Z doğu (giriş cephesi), +X kuzey (girişe bakınca sol), +Y yukarı; y = 0 avlu döşemesi.
class YapiAgi {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.k = 0; }
  _uv(q, n) {
    const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
    if (ay >= ax && ay >= az) return [q[0] / KARO, q[2] / KARO];
    if (ax >= az) return [(n[0] > 0 ? -q[2] : q[2]) / KARO, q[1] / KARO];
    return [(n[2] > 0 ? q[0] : -q[0]) / KARO, q[1] / KARO];
  }
  _nor(a, b, c) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const L = Math.hypot(nx, ny, nz) || 1;
    return [nx / L, ny / L, nz / L];
  }
  _ekle(q, n, col) {
    const [u, v] = this._uv(q, n);
    this.p.push(q[0], q[1], q[2]);
    this.n.push(n[0], n[1], n[2]);
    this.c.push(col.r, col.g, col.b);
    this.u.push(u, v);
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
  kutu(mn, mx, duvar, ust = duvar, alt = false) {
    const [x0, y0, z0] = mn, [x1, y1, z1] = mx;
    if (x1 - x0 <= 1e-5 || y1 - y0 <= 1e-5 || z1 - z0 <= 1e-5) return;
    const A = [x0, y0, z1], B = [x1, y0, z1], C = [x1, y1, z1], D = [x0, y1, z1];
    const E = [x1, y0, z0], F = [x0, y0, z0], G = [x0, y1, z0], H = [x1, y1, z0];
    this.dortgen(A, B, C, D, duvar); // +Z
    this.dortgen(E, F, G, H, duvar); // -Z
    this.dortgen(B, E, H, C, duvar); // +X
    this.dortgen(F, A, D, G, duvar); // -X
    this.dortgen(D, C, H, G, ust);   // +Y
    if (alt) this.dortgen(F, E, B, A, duvar);
  }
  kesikKoni(cx, cz, rAlt, rUst, y0, y1, n, col, kapakUst = false, kapakAlt = false, aciKayma = 0) {
    for (let i = 0; i < n; i++) {
      const a0 = aciKayma + (Math.PI * 2 * i) / n, a1 = aciKayma + (Math.PI * 2 * (i + 1)) / n;
      const s0 = Math.sin(a0), c0 = Math.cos(a0), s1 = Math.sin(a1), c1 = Math.cos(a1);
      const b0 = [cx + rAlt * s0, y0, cz + rAlt * c0], b1 = [cx + rAlt * s1, y0, cz + rAlt * c1];
      const u0 = [cx + rUst * s0, y1, cz + rUst * c0], u1 = [cx + rUst * s1, y1, cz + rUst * c1];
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
  kubbe(cx, cz, r, hYuk, y0, n, halka, col, sivrilik = 0.9) {
    const pt = (i, j) => {
      const t = (Math.PI / 2) * (j / halka), a = (Math.PI * 2 * i) / n;
      const rr = r * Math.pow(Math.cos(t), sivrilik);
      return [cx + rr * Math.sin(a), y0 + hYuk * Math.sin(t), cz + rr * Math.cos(a)];
    };
    const tepe = [cx, y0 + hYuk, cz];
    for (let j = 0; j < halka; j++) for (let i = 0; i < n; i++) {
      if (j === halka - 1) this.ucgen(pt(i, j), pt(i + 1, j), tepe, col);
      else this.dortgen(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), col);
    }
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

// Dış halkanın azimut 115,2° eksenindeki en küçük dikdörtgen merkezi
function yerlesimBul(disHalka, zemin) {
  const zx = Math.sin(AZIMUT), zz = -Math.cos(AZIMUT);
  const xx = zz, xz = -zx;
  let uMin = Infinity, uMax = -Infinity, vMin = Infinity, vMax = -Infinity;
  for (let i = 0; i < disHalka.length; i += 2) {
    const x = disHalka[i], z = disHalka[i + 1];
    const u = x * xx + z * xz, v = x * zx + z * zz;
    uMin = Math.min(uMin, u); uMax = Math.max(uMax, u);
    vMin = Math.min(vMin, v); vMax = Math.max(vMax, v);
  }
  const uC = (uMin + uMax) / 2, vC = (vMin + vMax) / 2;
  const cx = uC * xx + vC * zx, cz = uC * xz + vC * zz;

  // 115×50 taban üzerinde arazi en düşük / en yüksek kotu (kayalık uçurumda kaide havada kalmasın)
  let yMin = Infinity, yMax = -Infinity;
  for (let ix = 0; ix <= 6; ix++) for (let iz = 0; iz <= 10; iz++) {
    const lx = X0 + (KISA * ix) / 6, lz = Z0 + (UZUN * iz) / 10;
    const y = zemin.y(cx + lx * xx + lz * zx, cz + lx * xz + lz * zz);
    yMin = Math.min(yMin, y); yMax = Math.max(yMax, y);
  }
  const yAvlu = yMax + 0.3;
  const kaideDerin = Math.max(4.5, yAvlu - (yMin - 3.5));
  return { cx, cz, yAvlu, kaideDerin, xx, xz, zx, zz };
}

// Duvar üstü silme + basit mazgal dişleri (dış kenar boyunca)
function mazgalDiz(ag, x0, x1, z0, z1, y, kenarlar, col, kalin = 0.55, yuk = 0.72, disBoy = 1.15, aralik = 3.2) {
  for (const k of kenarlar) {
    if (k === '+Z' || k === '-Z') {
      const zA = k === '+Z' ? z1 - kalin : z0, zB = k === '+Z' ? z1 : z0 + kalin;
      const n = Math.max(1, Math.floor((x1 - x0 - 0.6) / aralik));
      const adim = (x1 - x0 - disBoy - 0.4) / Math.max(1, n - 1);
      for (let i = 0; i < n; i++) {
        const a = x0 + 0.2 + i * adim;
        ag.kutu([a, y, zA], [Math.min(x1 - 0.1, a + disBoy), y + yuk, zB], col, col);
      }
    } else {
      const xA = k === '+X' ? x1 - kalin : x0, xB = k === '+X' ? x1 : x0 + kalin;
      const n = Math.max(1, Math.floor((z1 - z0 - 0.6) / aralik));
      const adim = (z1 - z0 - disBoy - 0.4) / Math.max(1, n - 1);
      for (let i = 0; i < n; i++) {
        const a = z0 + 0.2 + i * adim;
        ag.kutu([xA, y, a], [xB, y + yuk, Math.min(z1 - 0.1, a + disBoy)], col, col);
      }
    }
  }
}

// Dış cephelere taş çerçeveli pencere dizisi (harem, selamlık ve cami için)
function pencereSirasi(ag, yuz, sabit, a0, a1, yAlt, gen, yuk, adim, pencR, silmeR) {
  const n = Math.floor((a1 - a0) / adim);
  if (n <= 0) return;
  const bas = (a0 + a1) / 2 - ((n - 1) * adim) / 2;
  const hg = gen / 2;
  for (let i = 0; i < n; i++) {
    const m = bas + i * adim;
    if (yuz === '+X' || yuz === '-X') {
      const s = yuz === '+X' ? 1 : -1;
      const xA = s > 0 ? sabit : sabit - 0.16, xB = s > 0 ? sabit + 0.16 : sabit;
      const sA = s > 0 ? sabit : sabit - 0.24, sB = s > 0 ? sabit + 0.24 : sabit;
      ag.kutu([xA, yAlt, m - hg], [xB, yAlt + yuk, m + hg], pencR, pencR);
      ag.kutu([sA, yAlt - 0.18, m - hg - 0.18], [sB, yAlt, m + hg + 0.18], silmeR, silmeR);
      ag.kutu([sA, yAlt + yuk, m - hg - 0.14], [sB, yAlt + yuk + 0.22, m + hg + 0.14], silmeR, silmeR);
    } else {
      const s = yuz === '+Z' ? 1 : -1;
      const zA = s > 0 ? sabit : sabit - 0.16, zB = s > 0 ? sabit + 0.16 : sabit;
      const sA = s > 0 ? sabit : sabit - 0.24, sB = s > 0 ? sabit + 0.24 : sabit;
      ag.kutu([m - hg, yAlt, zA], [m + hg, yAlt + yuk, zB], pencR, pencR);
      ag.kutu([m - hg - 0.18, yAlt - 0.18, sA], [m + hg + 0.18, yAlt, sB], silmeR, silmeR);
      ag.kutu([m - hg - 0.14, yAlt + yuk, sA], [m + hg + 0.14, yAlt + yuk + 0.22, sB], silmeR, silmeR);
    }
  }
}

// Avlu iç duvarlarına taş kemerli/revaklı niş dizisi
function avluNisleri(ag, yuz, sabit, a0, a1, yAlt, yuk, adim, nisR, silmeR) {
  const n = Math.floor((a1 - a0) / adim);
  if (n <= 0) return;
  const bas = (a0 + a1) / 2 - ((n - 1) * adim) / 2;
  const hg = adim * 0.34;
  for (let i = 0; i < n; i++) {
    const m = bas + i * adim;
    if (yuz === '+X' || yuz === '-X') {
      const s = yuz === '+X' ? 1 : -1;
      const xA = s > 0 ? sabit : sabit - 0.18, xB = s > 0 ? sabit + 0.18 : sabit;
      const pA = s > 0 ? sabit : sabit - 0.26, pB = s > 0 ? sabit + 0.26 : sabit;
      ag.kutu([xA, yAlt, m - hg], [xB, yAlt + yuk, m + hg], nisR, nisR);
      ag.kutu([pA, yAlt, m - hg - 0.28], [pB, yAlt + yuk + 0.35, m - hg], silmeR, silmeR);
      ag.kutu([pA, yAlt, m + hg], [pB, yAlt + yuk + 0.35, m + hg + 0.28], silmeR, silmeR);
      ag.kutu([pA, yAlt + yuk, m - hg - 0.28], [pB, yAlt + yuk + 0.38, m + hg + 0.28], silmeR, silmeR);
    }
  }
}

export function sarayKur(saray, zemin, malzeme, PALET) {
  if (!saray?.dis?.length) return null;

  const { cx, cz, yAvlu, kaideDerin, xx, xz, zx, zz } = yerlesimBul(saray.dis[0], zemin);
  const dunyaya = (lx, lz) => [cx + lx * xx + lz * zx, cz + lx * xz + lz * zz];
  const yerele = (wx, wz) => {
    const dx = wx - cx, dz = wz - cz;
    return [dx * xx + dz * xz, dx * zx + dz * zz];
  };

  // Renkler: yalnız PALET.tas ve PALET.tasCati'ndan türetilir (7 üslubun hepsiyle uyumlu)
  const duvar = PALET.tas.clone();
  const cati = PALET.tasCati.clone();
  const kaideR = PALET.tasCati.clone().multiplyScalar(0.92);
  const avluR = PALET.tasCati.clone().multiplyScalar(0.86);
  const kubbeR = PALET.tasCati.clone().multiplyScalar(0.8);
  const bantR = PALET.tas.clone().lerp(PALET.tasCati, 0.72).multiplyScalar(0.88);
  const nisR = PALET.tasCati.clone().multiplyScalar(0.72);
  const pencR = PALET.tasCati.clone().multiplyScalar(0.38);
  const silmeR = PALET.tas.clone().lerp(new THREE.Color('#ffffff'), 0.15);

  const ag = new YapiAgi();

  // 1) Kaide ve avlu döşemesi (115 × 50 m taban, kayalık yamaca gömülü)
  ag.kutu([X0, -kaideDerin, Z0], [X1, 0, Z1], kaideR, avluR);
  // Batı ve kuzey uçurum cephesinde payanda/istinat kademeleri
  for (let z = Z0 + 6; z <= Z1 - 8; z += 14) {
    ag.kutu([X1, -kaideDerin, z - 1.2], [X1 + 0.9, -0.4, z + 1.2], kaideR, kaideR);
  }
  for (let x = X0 + 6; x <= X1 - 6; x += 12) {
    ag.kutu([x - 1.3, -kaideDerin, Z0 - 1.0], [x + 1.3, -0.4, Z0], kaideR, kaideR);
  }

  // Avlu, cami ve mutfak yerleşimi (model_v0, OSM relation 1382693'ten 115 × 50'ye oranlı)
  const av1 = [-10.5, 15.5, 26.0, 54.5];
  const av2 = [-3.0, 9.0, -16.0, 14.5];
  const cami = [9.0, 19.0, -16.0, -6.5];
  const mutfak = [-9.9, 0.6, -41.1, -30.7];
  const hDis = 9.0, hOn = 7.0, hKanat = 10.0, hCami = 11.2, hHarem = 12.6, haremKot = 0.8;

  // 2) Doğu cephesi duvarları ve ayrıntılı yüksek taçkapı (giriş X = 1,2..5,2 açık geçit)
  const tk = {
    x0: -3.2, x1: 9.6, zOn: Z1 + 0.9, zArka: Z1 - 3.0, h: 15.6,
    nx0: 0.2, nx1: 6.2, nDer: 2.1, omuz: 8.0, tepe: 12.0,
    gx0: 1.2, gx1: 5.2, gh: 5.8,
  };
  ag.kutu([tk.x1, 0, av1[3]], [X1, hDis, Z1], duvar, cati);
  ag.kutu([X0, 0, av1[3]], [tk.x0, hDis, Z1], duvar, cati);
  // Taçkapı ayakları, eyvan arka duvarı ve geçit lentosu
  const zb = tk.zOn - tk.nDer, xm = (tk.nx0 + tk.nx1) / 2;
  ag.kutu([tk.nx1, 0, tk.zArka], [tk.x1, tk.h, tk.zOn], duvar, cati);
  ag.kutu([tk.x0, 0, tk.zArka], [tk.nx0, tk.h, tk.zOn], duvar, cati);
  ag.kutu([tk.gx1, 0, tk.zArka], [tk.nx1, tk.h, zb], nisR, cati);
  ag.kutu([tk.nx0, 0, tk.zArka], [tk.gx0, tk.h, zb], nisR, cati);
  ag.kutu([tk.gx0, tk.gh, tk.zArka], [tk.gx1, tk.h, zb], nisR, cati);
  ag.kutu([tk.nx0, tk.tepe, zb], [tk.nx1, tk.h, tk.zOn], duvar, cati);

  // Kademeli sivri kemer ve mukarnas basamakları (4 iç içe kademe)
  for (let kat = 0; kat < 4; kat++) {
    const f = kat / 4;
    const kx0 = tk.nx0 + f * 0.65, kx1 = tk.nx1 - f * 0.65;
    const kzOn = tk.zOn - f * (tk.nDer * 0.78);
    const kzAr = kzOn - (tk.nDer * 0.22);
    const kOmuz = tk.omuz - f * 0.55;
    const kTepe = tk.tepe - f * 0.75;
    const cKat = kat % 2 === 0 ? duvar : silmeR;
    // Sol ve sağ kemer köşelikleri
    ag.ucgen([kx0, kOmuz, kzOn], [xm, kTepe, kzOn], [kx0, kTepe, kzOn], cKat);
    ag.dortgen([kx0, kOmuz, kzOn], [kx0, kOmuz, kzAr], [xm, kTepe, kzAr], [xm, kTepe, kzOn], nisR);
    ag.ucgen([kx1, kOmuz, kzOn], [kx1, kTepe, kzOn], [xm, kTepe, kzOn], cKat);
    ag.dortgen([xm, kTepe, kzOn], [xm, kTepe, kzAr], [kx1, kOmuz, kzAr], [kx1, kOmuz, kzOn], nisR);
    // Kademe alınlığı (mukarnas dişleri hissi veren yatay taş kademesi)
    if (kat > 0) {
      ag.kutu([kx0, kTepe, kzAr], [kx1, kTepe + 0.35, kzOn], bantR, silmeR);
    }
  }
  // Eyvan içi üst kemer alınlığı ve kabartma kitabe kuşağı
  ag.kutu([tk.gx0 - 0.15, tk.gh, zb - 0.1], [tk.gx1 + 0.15, tk.gh + 0.55, zb + 0.22], silmeR, silmeR);
  ag.kutu([tk.gx0 + 0.25, tk.gh + 0.75, zb - 0.05], [tk.gx1 - 0.25, tk.gh + 1.55, zb + 0.15], bantR, bantR);

  // Eyvan köşe sütunçeleri (kaide + gövde + başlık)
  for (const sx of [tk.nx0 + 0.22, tk.nx1 - 0.22]) {
    const sz = tk.zOn - 0.22;
    ag.kutu([sx - 0.34, 0, sz - 0.34], [sx + 0.34, 0.85, sz + 0.34], silmeR, silmeR);
    ag.kesikKoni(sx, sz, 0.24, 0.22, 0.85, tk.omuz - 0.55, 10, silmeR);
    ag.kesikKoni(sx, sz, 0.22, 0.36, tk.omuz - 0.55, tk.omuz, 8, bantR, true);
  }
  // Taçkapı dış kademeli pilasterleri, yan dekoratif nişler ve taç silmesi
  for (const sx of [tk.x0, tk.x1 - 0.75]) {
    ag.kutu([sx - 0.25, 0, tk.zOn - 0.2], [sx + 0.95, tk.h + 0.35, tk.zOn + 0.42], silmeR, silmeR);
    ag.kutu([sx + 0.08, 1.4, tk.zOn + 0.36], [sx + 0.62, 5.2, tk.zOn + 0.48], bantR, bantR);
    ag.kutu([sx + 0.08, 6.2, tk.zOn + 0.36], [sx + 0.62, 10.6, tk.zOn + 0.48], bantR, bantR);
  }
  ag.kutu([tk.x0 - 0.45, tk.h - 0.55, tk.zArka - 0.2], [tk.x1 + 0.45, tk.h + 0.18, tk.zOn + 0.52], silmeR, silmeR);
  mazgalDiz(ag, tk.x0 - 0.2, tk.x1 + 0.2, tk.zArka, tk.zOn + 0.4, tk.h + 0.18, ['+Z'], silmeR, 0.5, 0.68, 1.0, 2.4);

  // 2b) Doğu giriş taş merdiveni (avlu kotundan dış yol zeminine yumuşak iniş)
  const merdZ0 = tk.zOn, merdUzun = 8.4, merdZ1 = merdZ0 + merdUzun;
  const merdX0 = 0.5, merdX1 = 5.9;
  const [dipWx, dipWz] = dunyaya((merdX0 + merdX1) / 2, merdZ1);
  const yDipYerel = Math.min(-0.6, zemin.y(dipWx, dipWz) - yAvlu);
  const basamakSay = 12;
  const sahanlik = 0.9;
  // Üst sahanlık
  ag.kutu([merdX0, yDipYerel - 2.5, merdZ0 - 0.3], [merdX1, 0, merdZ0 + sahanlik], kaideR, avluR);
  // Basamaklar
  const basUzun = (merdUzun - sahanlik) / basamakSay;
  for (let b = 0; b < basamakSay; b++) {
    const bz0 = merdZ0 + sahanlik + b * basUzun;
    const bz1 = bz0 + basUzun + 0.05;
    const by = yDipYerel * ((b + 1) / basamakSay);
    ag.kutu([merdX0 + 0.55, yDipYerel - 2.5, bz0], [merdX1 - 0.55, by, bz1], kaideR, b % 2 ? silmeR : avluR);
  }
  // Merdiven yan taş korkuluk duvarları (kademeli iniş)
  for (let b = 0; b < 4; b++) {
    const f0 = b / 4, f1 = (b + 1) / 4;
    const kz0 = merdZ0 + f0 * merdUzun, kz1 = merdZ0 + f1 * merdUzun;
    const ky = yDipYerel * f0 + 0.95;
    ag.kutu([merdX0, yDipYerel - 2.5, kz0], [merdX0 + 0.58, ky, kz1], duvar, silmeR);
    ag.kutu([merdX1 - 0.58, yDipYerel - 2.5, kz0], [merdX1, ky, kz1], duvar, silmeR);
  }

  // 3) Birinci avlu kanatları (avlunun ortası tamamen gezilebilir)
  ag.kutu([av1[1], 0, av1[2]], [X1, hOn, av1[3]], duvar, cati);
  ag.kutu([X0, 0, av1[2]], [av1[0], hOn, av1[3]], duvar, cati);
  avluNisleri(ag, '-X', av1[1], av1[2] + 2.5, av1[3] - 2.5, 0.2, 4.2, 4.6, nisR, silmeR);
  avluNisleri(ag, '+X', av1[0], av1[2] + 2.5, av1[3] - 2.5, 0.2, 4.2, 4.6, nisR, silmeR);

  // 4) İki avlu arası bölme ve ikinci taçkapı (geçit X = 1,0..5,0 açık)
  const ik = { gx0: 1.0, gx1: 5.0, gh: 5.5, h: 12.2 };
  ag.kutu([ik.gx1, 0, av2[3]], [X1, ik.h, av1[2]], duvar, cati);
  ag.kutu([X0, 0, av2[3]], [ik.gx0, ik.h, av1[2]], duvar, cati);
  ag.kutu([ik.gx0, ik.gh, av2[3]], [ik.gx1, ik.h, av1[2]], nisR, cati);
  // İkinci kapı dış çerçevesi (1. avluya bakan +Z = av1[2])
  ag.kutu([ik.gx0 - 1.4, 0, av1[2]], [ik.gx0, ik.h + 1.1, av1[2] + 0.85], silmeR, cati);
  ag.kutu([ik.gx1, 0, av1[2]], [ik.gx1 + 1.4, ik.h + 1.1, av1[2] + 0.85], silmeR, cati);
  ag.kutu([ik.gx0 - 1.4, ik.gh + 1.8, av1[2]], [ik.gx1 + 1.4, ik.h + 1.1, av1[2] + 0.85], duvar, cati);
  ag.kutu([ik.gx0 - 1.6, ik.h + 0.9, av1[2] - 0.1], [ik.gx1 + 1.6, ik.h + 1.4, av1[2] + 1.0], silmeR, silmeR);
  // 2. kapı sivri kemer köşelikleri
  const ikm = (ik.gx0 + ik.gx1) / 2;
  ag.ucgen([ik.gx0, ik.gh, av1[2] + 0.85], [ikm, ik.gh + 1.8, av1[2] + 0.85], [ik.gx0, ik.gh + 1.8, av1[2] + 0.85], duvar);
  ag.ucgen([ik.gx1, ik.gh, av1[2] + 0.85], [ik.gx1, ik.gh + 1.8, av1[2] + 0.85], [ikm, ik.gh + 1.8, av1[2] + 0.85], duvar);

  // 5) İkinci avlu kanatları (güneyde selamlık, kuzeyde cami çevresi; avlu boş)
  ag.kutu([X0, 0, av2[2]], [av2[0], hKanat, av2[3]], duvar, cati);
  ag.kutu([av2[1], 0, cami[3]], [X1, hKanat, av2[3]], duvar, cati);
  ag.kutu([cami[1], 0, cami[2]], [X1, hKanat, cami[3]], duvar, cati);
  avluNisleri(ag, '+X', av2[0], av2[2] + 3.0, av2[3] - 2.5, 0.2, 4.8, 5.0, nisR, silmeR);
  avluNisleri(ag, '-X', av2[1], cami[3] + 2.0, av2[3] - 2.0, 0.2, 4.8, 5.0, nisR, silmeR);
  // Selamlık dış cephe pencereleri
  pencereSirasi(ag, '-X', X0, av2[2] + 3.5, av2[3] - 3.0, 5.4, 1.3, 2.2, 4.8, pencR, silmeR);

  // 6) Cami: kare gövde, dört köşe payesi, pandantif geçişi, kasnak, sivri taş kubbe ve alem (iç çap > 8 m)
  ag.kutu([cami[0], 0, cami[2]], [cami[1], hCami, cami[3]], duvar, cati);
  pencereSirasi(ag, '-X', cami[0], cami[2] + 2.0, cami[3] - 2.0, 2.2, 1.25, 2.3, 3.6, pencR, silmeR);
  pencereSirasi(ag, '-X', cami[0], cami[2] + 2.0, cami[3] - 2.0, 6.4, 1.05, 1.8, 3.6, pencR, silmeR);
  pencereSirasi(ag, '+Z', cami[3], cami[0] + 2.0, cami[1] - 2.0, 2.2, 1.25, 2.3, 3.6, pencR, silmeR);
  const cmx = (cami[0] + cami[1]) / 2, cmz = (cami[2] + cami[3]) / 2;
  // Pandantifli dört köşe paye vurgusu + sekizgen geçiş eteği
  for (const px of [cami[0], cami[1] - 1.1]) for (const pz of [cami[2], cami[3] - 1.1]) {
    ag.kutu([px - 0.25, 0, pz - 0.25], [px + 1.35, hCami + 0.55, pz + 1.35], duvar, cati);
  }
  const rKubbe = 4.75; // dış yarıçap 4,75 m (iç çap > 8 m koşulunu sağlar)
  ag.kesikKoni(cmx, cmz, rKubbe + 0.85, rKubbe + 0.35, hCami, hCami + 1.35, 8, duvar, true, false, Math.PI / 8);
  const yKasnak = hCami + 1.35, yKubbe = yKasnak + 1.65;
  ag.kesikKoni(cmx, cmz, rKubbe + 0.28, rKubbe + 0.28, yKasnak, yKubbe, 20, duvar, true);
  // Kasnak üst silmesi ve hafif sivri taş kubbe
  ag.kesikKoni(cmx, cmz, rKubbe + 0.46, rKubbe + 0.46, yKubbe - 0.26, yKubbe + 0.08, 20, silmeR, true, true);
  ag.kubbe(cmx, cmz, rKubbe, 5.4, yKubbe, 20, 8, kubbeR, 0.86);
  // Kubbe alemi (kaide + küre + sivri uç)
  ag.kesikKoni(cmx, cmz, 0.22, 0.10, yKubbe + 5.25, yKubbe + 5.75, 8, silmeR, true);
  ag.kesikKoni(cmx, cmz, 0.16, 0.16, yKubbe + 5.75, yKubbe + 6.05, 8, silmeR, true, true);
  ag.koni(cmx, cmz, 0.09, yKubbe + 6.05, yKubbe + 6.85, 8, silmeR);

  // 7) Minare: kubbenin kuzeybatı köşesinde (X = 18.4, Z = -15.4), iki renkli taş kuşaklı, mukarnas şerefeli, külahlı
  const mx = 18.4, mz = -15.4, mk = 1.65, rMin = 1.18;
  ag.kutu([mx - mk, 0, mz - mk], [mx + mk, hCami + 1.2, mz + mk], duvar, cati);
  ag.kesikKoni(mx, mz, mk * 1.14, rMin + 0.12, hCami + 1.2, hCami + 2.45, 8, duvar, true, false, Math.PI / 8);
  const yGovdeBas = hCami + 2.45, ySerefe = 21.0, bant = 0.62;
  let y = yGovdeBas, bi = 0;
  while (y < ySerefe - 1e-4) {
    const y2 = Math.min(ySerefe, y + bant);
    ag.kesikKoni(mx, mz, rMin, rMin * 0.985, y, y2, 16, bi % 2 ? bantR : duvar);
    y = y2; bi++;
  }
  // 3 kademeli şerefe çıkması + korkuluk, petek, ince taş külah ve alem
  ag.kesikKoni(mx, mz, rMin, rMin + 0.26, ySerefe - 0.68, ySerefe - 0.42, 16, bantR, false, true);
  ag.kesikKoni(mx, mz, rMin + 0.26, rMin + 0.56, ySerefe - 0.42, ySerefe - 0.14, 16, silmeR, false, true);
  ag.kesikKoni(mx, mz, rMin + 0.56, rMin + 0.66, ySerefe - 0.14, ySerefe, 16, silmeR, false, true);
  ag.kesikKoni(mx, mz, rMin + 0.66, rMin + 0.66, ySerefe, ySerefe + 0.98, 16, duvar, true);
  const yPetekUst = 24.4, yKulahUst = 28.4;
  ag.kesikKoni(mx, mz, rMin * 0.80, rMin * 0.76, ySerefe + 0.98, yPetekUst, 16, duvar);
  ag.kesikKoni(mx, mz, rMin * 0.88, rMin * 0.88, yPetekUst - 0.18, yPetekUst + 0.06, 16, silmeR, true, true);
  ag.koni(mx, mz, rMin * 0.90, yPetekUst + 0.06, yKulahUst, 16, kubbeR);
  ag.kesikKoni(mx, mz, 0.08, 0.03, yKulahUst - 0.1, yKulahUst + 1.25, 8, silmeR, true);

  // 8) Harem (+0,8 m kot farkı, daha yüksek batı kütlesi, çift sıra harem pencereleri) ve mutfak (≈100 m²)
  const hz1 = av2[2];
  ag.kutu([X0, 0, Z0], [X1, haremKot, hz1 + 1.2], duvar, avluR); // +0,8 m harem kaidesi
  // Harem terasına 3 taş basamak (yaya rahat çıksın)
  for (let b = 0; b < 3; b++) {
    const bz = hz1 + 1.2 + b * 0.55;
    const bh = haremKot * ((3 - b) / 3);
    ag.kutu([0.8, 0, bz], [5.2, bh, bz + 0.6], silmeR, avluR);
  }
  ag.kutu([X0, haremKot, Z0], [X1, hHarem, hz1], duvar, cati);
  // Harem avlu girişi vurgusu (ikinci avluya bakan doğu harem cephesinde)
  ag.kutu([-0.2, haremKot, hz1 - 0.2], [6.2, hHarem + 1.1, hz1 + 0.8], duvar, cati);
  ag.kutu([1.4, haremKot, hz1 + 0.15], [4.6, haremKot + 6.4, hz1 + 0.86], nisR, nisR);
  ag.kutu([-0.4, hHarem + 0.9, hz1 - 0.25], [6.4, hHarem + 1.35, hz1 + 0.98], silmeR, silmeR);

  // Harem pencereleri (kuzey +X, güney -X, batı -Z ve avlu doğu cephesi: alt ve üst sıra)
  pencereSirasi(ag, '+X', X1, Z0 + 4.5, hz1 - 4.0, haremKot + 2.4, 1.3, 2.2, 4.6, pencR, silmeR);
  pencereSirasi(ag, '+X', X1, Z0 + 4.5, hz1 - 4.0, haremKot + 6.6, 1.35, 2.4, 4.6, pencR, silmeR);
  pencereSirasi(ag, '-X', X0, Z0 + 4.5, hz1 - 4.0, haremKot + 2.4, 1.3, 2.2, 4.6, pencR, silmeR);
  pencereSirasi(ag, '-X', X0, Z0 + 4.5, hz1 - 4.0, haremKot + 6.6, 1.35, 2.4, 4.6, pencR, silmeR);
  pencereSirasi(ag, '-Z', Z0, X0 + 4.5, X1 - 4.5, haremKot + 2.6, 1.35, 2.3, 4.8, pencR, silmeR);
  pencereSirasi(ag, '-Z', Z0, X0 + 4.5, X1 - 4.5, haremKot + 6.8, 1.4, 2.5, 4.8, pencR, silmeR);
  pencereSirasi(ag, '+Z', hz1, av2[0] + 0.8, -0.6, haremKot + 6.4, 1.1, 2.0, 2.8, pencR, silmeR);
  pencereSirasi(ag, '+Z', hz1, 6.6, av2[1] - 0.8, haremKot + 6.4, 1.1, 2.0, 2.8, pencR, silmeR);

  // Mutfak kütlesi (haremin içinde, çatısı sekizgen fener/baca yükseltisiyle)
  ag.kutu([mutfak[0], hHarem, mutfak[2]], [mutfak[1], hHarem + 1.5, mutfak[3]], duvar, cati);
  const mkx = (mutfak[0] + mutfak[1]) / 2, mkz = (mutfak[2] + mutfak[3]) / 2;
  ag.kesikKoni(mkx, mkz, 2.4, 2.2, hHarem + 1.5, hHarem + 2.4, 8, silmeR, true);
  ag.koni(mkx, mkz, 2.35, hHarem + 2.4, hHarem + 4.4, 8, kubbeR);

  // 9) Dış duvar üstü silme ve mazgal çizgisi
  const tasma = 0.28, sk = 0.36;
  const silmeler = [
    [X0, X1, Z0, hz1, hHarem, ['-X', '+X', '-Z']],
    [X0, av2[0], av2[2], av2[3], hKanat, ['-X']],
    [av2[1], X1, cami[3], av2[3], hKanat, ['+X']],
    [X0, av1[0], av1[2], av1[3], hOn, ['-X']],
    [av1[1], X1, av1[2], av1[3], hOn, ['+X']],
    [X0, tk.x0, av1[3], Z1, hDis, ['+Z', '-X']],
    [tk.x1, X1, av1[3], Z1, hDis, ['+Z', '+X']],
  ];
  for (const [a0, a1, b0, b1, h, kenar] of silmeler) {
    ag.kutu([a0 - tasma, h - sk, b0 - tasma], [a1 + tasma, h + 0.08, b1 + tasma], silmeR, cati);
    mazgalDiz(ag, a0, a1, b0, b1, h + 0.08, kenar, silmeR);
  }

  const tasTex = kesmeTasDokusu();
  const mesh = new THREE.Mesh(ag.geometri(), malzeme('bina', tasTex ? { vertexColors: true, map: tasTex } : { vertexColors: true }));
  mesh.name = 'ishak_pasa_sarayi';
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  // 10) Gezilebilir avlu çarpışma parçaları (doğu taçkapı, 1. avlu, 2. kapı ve 2. avlu AÇIK!)
  const duvarlar = [];
  const duvarKutu = (x0, z0, x1, z1) => {
    const [ax, az] = dunyaya(x0, z0);
    const [bx, bz] = dunyaya(x1, z0);
    const [cx2, cz2] = dunyaya(x1, z1);
    const [dx2, dz2] = dunyaya(x0, z1);
    duvarlar.push({ p: [ax, az, bx, bz, cx2, cz2, dx2, dz2] });
  };
  // Doğu cephe (giriş geçidi tk.gx0..tk.gx1 açık)
  duvarKutu(X0, av1[3], tk.gx0, tk.zOn);
  duvarKutu(tk.gx1, av1[3], X1, tk.zOn);
  // Merdiven yan korkulukları
  duvarKutu(merdX0 - 0.1, merdZ0, merdX0 + 0.58, merdZ1);
  duvarKutu(merdX1 - 0.58, merdZ0, merdX1 + 0.1, merdZ1);
  // 1. avlu yan kanatları
  duvarKutu(X0, av1[2], av1[0], av1[3]);
  duvarKutu(av1[1], av1[2], X1, av1[3]);
  // 1. ve 2. avlu arası bölme (2. kapı ik.gx0..ik.gx1 açık)
  duvarKutu(X0, av2[3], ik.gx0, av1[2]);
  duvarKutu(ik.gx1, av2[3], X1, av1[2]);
  // 2. avlu yan kanatları ve cami kütlesi
  duvarKutu(X0, av2[2], av2[0], av2[3]);
  duvarKutu(av2[1], cami[3], X1, av2[3]);
  duvarKutu(cami[0], cami[2], X1, cami[3]);
  // Harem batı kütlesi
  duvarKutu(X0, Z0, X1, hz1);

  // Yaya için avlu döşemesi ve giriş merdiveni yükseklik sorgusu
  const yuzeyY = (wx, wz) => {
    const [lx, lz] = yerele(wx, wz);
    // Saray içi avlular ve harem terası
    if (lx >= X0 - 0.2 && lx <= X1 + 0.2 && lz >= Z0 - 0.2 && lz <= merdZ0 + 0.1) {
      if (lz <= hz1 + 1.2) return yAvlu + haremKot;
      if (lz <= hz1 + 2.85 && lx >= 0.6 && lx <= 5.4) {
        const t = Math.max(0, Math.min(1, (hz1 + 2.85 - lz) / 1.65));
        return yAvlu + haremKot * t;
      }
      return yAvlu;
    }
    // Doğu giriş taş merdiveni
    if (lx >= merdX0 + 0.4 && lx <= merdX1 - 0.4 && lz > merdZ0 && lz <= merdZ1 + 0.4) {
      if (lz <= merdZ0 + sahanlik) return yAvlu;
      const t = Math.max(0, Math.min(1, (lz - (merdZ0 + sahanlik)) / (merdUzun - sahanlik)));
      return Math.max(zemin.y(wx, wz), yAvlu + yDipYerel * t);
    }
    return null;
  };

  const grup = new THREE.Group();
  grup.name = 'saray';
  grup.position.set(cx, yAvlu, cz);
  grup.rotation.y = Math.PI - AZIMUT;
  grup.userData.duvarlar = duvarlar;
  grup.userData.yuzeyY = yuzeyY;
  grup.add(mesh);
  return grup;
}
