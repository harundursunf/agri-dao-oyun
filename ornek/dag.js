// Ağrı Dağı dünyası (kodla): güney tırmanış rotası (Eli/Çevirme yakını → Kamp 1 → Kamp 2 → Zirve),
// Küçük Ağrı eteği, taş rüzgârlıklı kamp çadırları, bayraklar, taş işaretli patika,
// "Ağrı Dağı 5137 m" zirve levhası (HGM / TDF resmî yüksekliği) ve volkanik kaya serpintisi.
import * as THREE from './lib/three.module.js';
import { karakterOlustur } from './karakter.js';
import { binekOlustur } from './binek.js';
import { birlestirStatik } from './birlestir.js';

// Eli At Çiftliği ve 1. Kamp at alanı sabit etkileşim noktaları
export const AT_YERI = {
  eliYemlik:   { x: 11183 + 12.2, z: -11810 + 1.2 },
  eliSuluk:    { x: 11183 + 14.5, z: -11810 + 6.5 },
  eliSeyis:    { x: 11183 + 2.5,  z: -11810 + 2.2 },
  eliFoto:     { x: 11183 - 11.0, z: -11810 - 15.5 },
  kamp1Yemlik: { x: 13083 + 12.0, z: -16435 + 4.0 },
  kamp1Suluk:  { x: 13083 + 15.0, z: -16435 + 3.2 },
};

// Güney tırmanış rotası üzerindeki yaklaşık konumlar (Copernicus GLO-30 dag.bin üzerinden)
export const DAG_NOKTALAR = {
  eli:            { ad: 'Eli Köyü Yakını (Çıkış)',      x: 11183, z: -11810, arac: true,  aciklama: 'Güney rota başlangıcı (yaklaşık, ~2.200 m)' },
  kamp1:          { ad: 'Ağrı Dağı 1. Kamp (Ana Kamp)', x: 13083, z: -16435, arac: false, aciklama: 'Güney yamaç ana kamp (yaklaşık, ~3.200 m)' },
  kamp2:          { ad: 'Ağrı Dağı 2. Kamp (Yüksek)',   x: 14033, z: -18748, arac: false, aciklama: 'Yüksek kamp, kar sınırı üstü (yaklaşık, ~4.200 m)' },
  kayak:          { ad: 'Kayak Yamacı (~4.450 m)',      x: 14223, z: -19210, arac: false, aciklama: 'Karlı güney yamaç kayak başlangıcı' },
  zirveYakin:     { ad: 'Zirve Yakını (~4.810 m)',      x: 14413, z: -19673, arac: false, aciklama: 'Son buzul çıkışı (yaklaşık, ~4.810 m)' },
  zirve:          { ad: 'Büyük Ağrı Zirvesi (5.137 m)', x: 14603, z: -20135, arac: false, aciklama: 'Resmî yükseklik 5.137 m (HGM / TDF)' },
  kucukAgriEtek:  { ad: 'Küçük Ağrı Eteği',             x: 22401, z: -11395, arac: true,  aciklama: 'Küçük Ağrı güneybatı eteği (~2.520 m)' },
  kucukAgriZirve: { ad: 'Küçük Ağrı Zirvesi',           x: 24501, z: -14195, arac: false, aciklama: 'Küçük Ağrı konisi (~3.890 m)' },
};

export const KAR_SINIR_Y = 3900; // m: kayak yapılabilen karlı yamaç alt sınırı

function hash(x, z, t = 0) {
  let h = Math.imul((Math.floor(x * 7.13) | 0) ^ 0x9e3779b9, 0x85ebca6b) ^
          Math.imul((Math.floor(z * 4.91) | 0) + t * 1013, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

class YapiAgi {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.k = 0; }
  _nor(a, b, c) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const L = Math.hypot(nx, ny, nz) || 1;
    return [nx / L, ny / L, nz / L];
  }
  _ekle(q, n, col) {
    this.p.push(q[0], q[1], q[2]);
    this.n.push(n[0], n[1], n[2]);
    this.c.push(col.r, col.g, col.b);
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
  // Kubbe/expedition dağ çadırı (6 köşeli alçak kubbe + koyu giriş)
  dagCadiri(cx, y0, cz, r, h, yon, col, koyu) {
    const n = 6;
    const s = Math.sin(yon), c = Math.cos(yon);
    const halka = (rad, yy) => {
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + yon;
        pts.push([cx + Math.sin(a) * rad, y0 + yy, cz + Math.cos(a) * rad]);
      }
      return pts;
    };
    const b0 = halka(r, -0.35), b1 = halka(r * 0.88, h * 0.58), tepe = [cx, y0 + h, cz];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.dortgen(b0[i], b0[j], b1[j], b1[i], col);
      this.ucgen(b1[i], b1[j], tepe, col);
    }
    // Giriş körüğü
    this.kutuYonlu(cx + s * (r * 0.85), y0 - 0.15, cz + c * (r * 0.85), 0.72, h * 0.62, 0.55, yon, koyu, col);
    // 4 köşe gergi ipi ve zemin kazığı
    for (let i = 0; i < 4; i++) {
      const a = yon + (Math.PI / 2) * i + Math.PI / 4;
      const sx = Math.sin(a), sz = Math.cos(a);
      const ax = cx + sx * r * 0.88, ay = y0 + h * 0.55, az = cz + sz * r * 0.88;
      const bx = cx + sx * (r + 1.05), by = y0 - 0.12, bz = cz + sz * (r + 1.05);
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      const boy = Math.hypot(bx - ax, bz - az);
      this.kutuYonlu(bx, by - 0.12, bz, 0.06, 0.28, 0.06, a, koyu, koyu);
      // Gergi ipi şeridi (eğimli ince çubuk)
      const q0 = [ax - sz * 0.02, ay, az + sx * 0.02], q1 = [ax + sz * 0.02, ay, az - sx * 0.02];
      const q2 = [bx + sz * 0.02, by + 0.08, bz - sx * 0.02], q3 = [bx - sz * 0.02, by + 0.08, bz + sx * 0.02];
      this.dortgen(q0, q1, q2, q3, koyu);
      this.dortgen(q1, q0, q3, q2, koyu);
    }
  }
  // Kamp yemek masası + banklar
  yemekMasasi(cx, y0, cz, yon, ahsap) {
    this.kutuYonlu(cx, y0 + 0.72, cz, 2.2, 0.09, 0.92, yon, ahsap, ahsap);
    const s = Math.sin(yon), c = Math.cos(yon);
    for (const lx of [-0.85, 0.85]) this.kutuYonlu(cx + lx * c, y0 - 0.15, cz - lx * s, 0.12, 0.88, 0.78, yon, ahsap, ahsap);
    for (const dz of [-0.78, 0.78]) this.kutuYonlu(cx + dz * s, y0 + 0.42, cz + dz * c, 2.1, 0.07, 0.32, yon, ahsap, ahsap);
  }
  // Taş duvar rüzgârlık (hilal yay şeklinde)
  ruzgarlik(cx, cz, r, aciBas, aciBit, yuk, zemin, col, ust) {
    const adim = 8;
    for (let i = 0; i < adim; i++) {
      const a0 = aciBas + ((aciBit - aciBas) * i) / adim;
      const a1 = aciBas + ((aciBit - aciBas) * (i + 1)) / adim;
      const ax = cx + Math.sin(a0) * r, az = cz + Math.cos(a0) * r;
      const bx = cx + Math.sin(a1) * r, bz = cz + Math.cos(a1) * r;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      const my = zemin.y(mx, mz);
      const boy = Math.hypot(bx - ax, bz - az) + 0.12;
      const yon = Math.atan2(bx - ax, bz - az);
      this.kutuYonlu(mx, my - 0.8, mz, 0.65, yuk + 0.8, boy, yon, col, ust);
    }
  }
  // Bayrak direği + dalgalanan bayrak
  bayrak(cx, y0, cz, h, yon, direkCol, bayrakCol) {
    this.kutuYonlu(cx, y0 - 0.6, cz, 0.11, h + 0.6, 0.11, 0, direkCol, direkCol);
    const s = Math.sin(yon), c = Math.cos(yon);
    this.kutuYonlu(cx + s * 0.75, y0 + h - 0.92, cz + c * 0.75, 0.05, 0.85, 1.45, yon, bayrakCol, bayrakCol);
  }
  // Taş işaret babası (3 üst üste taş + turuncu rota boyası)
  tasBaba(cx, y0, cz, tasCol, boyaCol) {
    this.kutuYonlu(cx, y0 - 0.25, cz, 0.75, 0.52, 0.72, 0.2, tasCol, tasCol);
    this.kutuYonlu(cx + 0.04, y0 + 0.26, cz - 0.03, 0.50, 0.36, 0.48, 0.8, tasCol, tasCol);
    this.kutuYonlu(cx, y0 + 0.60, cz, 0.30, 0.26, 0.28, 1.4, boyaCol, boyaCol);
  }
  geometri() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.k > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere();
    return g;
  }
}

// Zirve levhası: "Ağrı Dağı 5137 m" (CanvasTexture; DOM yokken sade renk döner)
function zirveLevhasi(cx, y0, cz, malzeme) {
  const grup = new THREE.Group();
  grup.position.set(cx, y0, cz);
  grup.rotation.y = 2.72; // güney rotasından tırmanan dağcıya dönük

  const direkM = malzeme('bina', { color: '#3b3f46' });
  for (const dx of [-0.95, 0.95]) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.7, 0.10), direkM);
    d.position.set(dx, 1.05, 0);
    d.castShadow = true;
    grup.add(d);
  }

  let yuzM = null;
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 256;
    const x = cv.getContext('2d');
    x.fillStyle = '#1f262e';
    x.fillRect(0, 0, 512, 256);
    x.strokeStyle = '#e2b74a';
    x.lineWidth = 10;
    x.strokeRect(12, 12, 488, 232);
    x.fillStyle = '#c92a22';
    x.fillRect(24, 24, 464, 46);
    x.fillStyle = '#ffffff';
    x.font = 'bold 28px system-ui, sans-serif';
    x.textAlign = 'center';
    x.fillText('TÜRKİYE\'NİN EN YÜKSEK ZİRVESİ', 256, 56);
    x.fillStyle = '#fff5dc';
    x.font = 'bold 54px system-ui, sans-serif';
    x.fillText('AĞRI DAĞI', 256, 134);
    x.fillStyle = '#e2b74a';
    x.font = 'bold 46px system-ui, sans-serif';
    x.fillText('5.137 m', 256, 192);
    x.fillStyle = '#cfd6de';
    x.font = '18px system-ui, sans-serif';
    x.fillText('Resmî yükseklik (HGM / TDF)', 256, 228);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    yuzM = new THREE.MeshBasicMaterial({ map: tex });
  } else {
    yuzM = malzeme('bina', { color: '#2b323b' });
  }

  const arkaM = malzeme('bina', { color: '#2b323b' });
  const levha = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 1.18, 0.09),
    [arkaM, arkaM, arkaM, arkaM, yuzM, yuzM],
  );
  levha.position.set(0, 1.85, 0);
  levha.castShadow = true;
  grup.add(levha);
  return grup;
}

// Volkanik koyu bazalt kaya geometrisi (InstancedMesh)
function volkanikKayaGeo() {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const kx = Math.round(x * 100), ky = Math.round(y * 100), kz = Math.round(z * 100);
    const n = 0.72 + hash(kx + ky * 1.9, kz - ky * 1.3, 97) * 0.52;
    pos.setXYZ(i, x * n, y * n * (y < -0.3 ? 0.6 : 0.92), z * n);
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

export function dagKur(zemin, malzeme, PALET) {
  const grup = new THREE.Group();
  grup.name = 'dag_donati';
  const dagIzgara = zemin.ekler?.find((e) => e.ad === 'dag');
  if (!dagIzgara) return grup;

  const R = {
    sari: new THREE.Color('#e8b62c'),
    turuncu: new THREE.Color('#de5b26'),
    kirmizi: new THREE.Color('#b82820'),
    mavi: new THREE.Color('#2d6da3'),
    koyu: new THREE.Color('#24272c'),
    tas: new THREE.Color('#5a534e'),
    tasAcik: new THREE.Color('#776e66'),
    ahsap: new THREE.Color('#735136'),
    direk: new THREE.Color('#d2d6dc'),
    boya: new THREE.Color('#e85c1f'),
  };

  const ag = new YapiAgi();
  const cadirRenk = [R.turuncu, R.sari, R.mavi, R.kirmizi];

  // 1) Eli Köyü At Çiftliği ve Çıkış (~2.200 m): taş barınak + ahşap ahır sundurması + çit ağılı + yemlik/suluk + saman balyaları + çiçekli çayır + at yolu + fotoğraf noktası
  {
    const { x, z } = DAG_NOKTALAR.eli;
    const y = zemin.y(x, z);
    const R_SU = new THREE.Color('#3b7fa8');
    const R_SAMAN = new THREE.Color('#d8b552');
    const R_SAMAN2 = new THREE.Color('#c29f42');
    const R_AHSAP2 = new THREE.Color('#5c3e26');
    const R_CATI = new THREE.Color('#6f3a29');
    const R_PATIKA = new THREE.Color('#9c8462');
    const R_CICEK = [new THREE.Color('#d93b2b'), new THREE.Color('#f0c432'), new THREE.Color('#8a5cc2'), new THREE.Color('#f4efe4')];
    const R_YAPRAK = new THREE.Color('#4f7e32');

    // Taş barınak ve rüzgârlık
    { // barınak kendi yerinin en alçak köşesine oturur (yamaçta havada kalmasın; eskiden çıkış noktasının yüksekliğini alıyordu)
      const by = Math.min(zemin.y(x - 13, z - 10), zemin.y(x - 7, z - 10), zemin.y(x - 13, z - 6), zemin.y(x - 7, z - 6), zemin.y(x - 10, z - 8));
      ag.kutuYonlu(x - 10, by - 1.5, z - 8, 6.2, 4.4 + Math.max(0, zemin.y(x - 10, z - 8) - by), 4.6, 0.35, R.tas, R.tasAcik);
      ag.kutuYonlu(x - 10, zemin.y(x - 10, z - 5.6) + 0.1, z - 5.6, 1.3, 2.0, 0.25, 0.35, R.koyu, R.koyu);
    }
    ag.ruzgarlik(x + 8, z - 6, 7.5, -1.2, 1.8, 1.15, zemin, R.tas, R.tasAcik);

    // Ahşap Ahır Sundurması (atların gölgeliği, 3 direk sırası + eğimli çatı + arka duvar)
    const ax = x + 15.5, az = z - 3.5, ay = zemin.y(ax, az);
    ag.kutuYonlu(ax, ay - 0.8, az - 2.2, 7.6, 3.6, 0.24, 0, R.ahsap, R.ahsap); // arka tahta duvar
    for (const dx of [-3.6, -1.2, 1.2, 3.6]) {
      ag.kutuYonlu(ax + dx, ay - 0.6, az + 2.0, 0.18, 3.3, 0.18, 0, R_AHSAP2, R_AHSAP2);
      ag.kutuYonlu(ax + dx, ay - 0.6, az - 2.1, 0.18, 3.6, 0.18, 0, R_AHSAP2, R_AHSAP2);
    }
    ag.kutuYonlu(ax, ay + 2.75, az, 8.2, 0.18, 5.0, 0, R_CATI, R_CATI); // çatı örtüsü

    // Çit Ağılı (atların durduğu geniş ahşap ağıl; giriş kapısı açık)
    const citCiz = (x0, z0, x1, z1) => {
      const L = Math.hypot(x1 - x0, z1 - z0);
      const n = Math.max(2, Math.round(L / 2.6));
      const yon = Math.atan2(x1 - x0, z1 - z0);
      for (let i = 0; i <= n; i++) {
        const px = x0 + ((x1 - x0) * i) / n, pz = z0 + ((z1 - z0) * i) / n;
        ag.kutuYonlu(px, zemin.y(px, pz) - 0.3, pz, 0.14, 1.48, 0.14, yon, R_AHSAP2, R_AHSAP2);
      }
      for (let i = 0; i < n; i++) {
        const mx = x0 + ((x1 - x0) * (i + 0.5)) / n, mz = z0 + ((z1 - z0) * (i + 0.5)) / n;
        const my = zemin.y(mx, mz);
        const segL = L / n + 0.08;
        ag.kutuYonlu(mx, my + 0.52, mz, 0.07, 0.11, segL, yon, R.ahsap, R.ahsap);
        ag.kutuYonlu(mx, my + 0.98, mz, 0.07, 0.11, segL, yon, R.ahsap, R.ahsap);
      }
    };
    citCiz(x + 2, z + 11.5, x + 19, z + 11.5);   // güney çit
    citCiz(x + 19, z + 11.5, x + 19, z - 5.5);   // doğu çit
    citCiz(x + 19, z - 5.5, x + 10.5, z - 5.5);  // kuzey çit
    citCiz(x + 2, z + 11.5, x + 2, z + 5.8);     // batı alt çit (giriş aralığı açık!)

    // Bağlama direkleri (2 adet)
    for (const [bx, bz, byon] of [[x + 4.8, z + 4.0, 0], [x + 11.2, z + 9.2, 0.25]]) {
      const by = zemin.y(bx, bz);
      const c = Math.cos(byon), s = Math.sin(byon);
      ag.kutuYonlu(bx - 1.5 * c, by - 0.3, bz + 1.5 * s, 0.14, 1.4, 0.14, byon, R_AHSAP2, R_AHSAP2);
      ag.kutuYonlu(bx + 1.5 * c, by - 0.3, bz - 1.5 * s, 0.14, 1.4, 0.14, byon, R_AHSAP2, R_AHSAP2);
      ag.kutuYonlu(bx, by + 0.96, bz, 3.3, 0.12, 0.12, byon, R.ahsap, R.ahsap);
    }

    // Yemlik (saman dolu ahşap yemlik) ve Suluk (mavi sulu taş/ahşap yalak)
    {
      const ym = AT_YERI.eliYemlik, ymy = zemin.y(ym.x, ym.z);
      ag.kutuYonlu(ym.x, ymy - 0.2, ym.z, 2.4, 0.78, 0.86, 0.2, R_AHSAP2, R.ahsap);
      ag.kutuYonlu(ym.x, ymy + 0.54, ym.z, 2.1, 0.32, 0.68, 0.2, R_SAMAN, R_SAMAN);

      const sl = AT_YERI.eliSuluk, sly = zemin.y(sl.x, sl.z);
      ag.kutuYonlu(sl.x, sly - 0.2, sl.z, 2.2, 0.74, 0.92, -0.15, R.tas, R.tasAcik);
      ag.kutuYonlu(sl.x, sly + 0.48, sl.z, 1.9, 0.12, 0.66, -0.15, R_SU, R_SU);
    }

    // Saman balyaları yığını (ahır ve yemlik yanında)
    for (const [hx, hz, hyEk, yon, col] of [
      [x + 13.8, z - 1.0, 0, 0.1, R_SAMAN], [x + 15.1, z - 1.1, 0, -0.15, R_SAMAN2],
      [x + 16.4, z - 0.9, 0, 0.2, R_SAMAN], [x + 14.4, z - 1.0, 0.54, 0.05, R_SAMAN2],
      [x + 15.7, z - 1.0, 0.54, -0.1, R_SAMAN], [x + 15.0, z - 1.0, 1.08, 0.12, R_SAMAN],
      [x + 11.0, z + 0.6, 0, 0.4, R_SAMAN], [x + 10.1, z + 1.2, 0, -0.2, R_SAMAN2],
    ]) {
      ag.kutuYonlu(hx, zemin.y(hx, hz) + hyEk - 0.08, hz, 1.15, 0.56, 0.72, yon, col, col);
    }

    // At yolu / patika şeridi (ağıldan çayır ve dağ rotasına uzanan toprak iz)
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      const px = x + 3 + Math.sin(t * 1.9) * 14 + t * 22;
      const pz = z + 9 + Math.cos(t * 2.1) * 12 - t * 26;
      const py = zemin.y(px, pz);
      ag.kutuYonlu(px, py - 0.16, pz, 2.4, 0.20, 2.6, t * 0.8, R_PATIKA, R_PATIKA);
    }

    // Ağılın yanında çiçekli dağ çayırı (kırmızı gelincik, sarı düğünçiçeği, mor yonca)
    for (let i = 0; i < 72; i++) {
      const a = hash(i, 7, 3) * Math.PI * 2;
      const rr = 4 + hash(i, 13, 5) * 18;
      const fx = x + 16 + Math.cos(a) * rr, fz = z + 15 + Math.sin(a) * rr;
      const fy = zemin.y(fx, fz);
      const fc = R_CICEK[i % R_CICEK.length];
      ag.kutuYonlu(fx, fy - 0.05, fz, 0.22, 0.22, 0.22, a, R_YAPRAK, R_YAPRAK);
      ag.kutuYonlu(fx, fy + 0.14, fz, 0.18, 0.14, 0.18, a, fc, fc);
    }

    // Ağrı Dağı Fotoğraf Noktası (seyir korkuluğu + tabela)
    {
      const fp = AT_YERI.eliFoto, fpy = zemin.y(fp.x, fp.z);
      ag.kutuYonlu(fp.x - 1.4, fpy - 0.2, fp.z, 0.12, 1.2, 0.12, 0.4, R_AHSAP2, R_AHSAP2);
      ag.kutuYonlu(fp.x + 1.4, fpy - 0.2, fp.z, 0.12, 1.2, 0.12, 0.4, R_AHSAP2, R_AHSAP2);
      ag.kutuYonlu(fp.x, fpy + 0.85, fp.z, 3.0, 0.10, 0.10, 0.4, R.ahsap, R.ahsap);
      ag.kutuYonlu(fp.x, fpy + 1.05, fp.z - 0.2, 0.9, 0.55, 0.08, 0.4, R.mavi, R.sari);
    }

    ag.bayrak(x - 4, zemin.y(x - 4, z - 12), z - 12, 5.2, 0.9, R.direk, R.kirmizi);
  }

  // 2) Kamp 1 (~3.200 m Ana Kamp): 6 dağ çadırı + hilal taş rüzgârlıklar + bayraklar + ikmal sandıkları
  {
    const { x, z } = DAG_NOKTALAR.kamp1;
    const cadirlar = [
      [-11, -7, 0.4], [-4, -10, -0.3], [5, -9, 0.7],
      [-13, 3, 1.1],  [7, 4, -0.8],    [-3, 9, 0.2],
    ];
    cadirlar.forEach(([dx, dz, yon], idx) => {
      const px = x + dx, pz = z + dz;
      ag.dagCadiri(px, zemin.y(px, pz), pz, 2.05, 1.65, yon, cadirRenk[idx % cadirRenk.length], R.koyu);
    });
    // Yamaç yukarısından esen rüzgâra karşı hilal taş duvar rüzgârlıklar
    ag.ruzgarlik(x - 6, z - 8, 9.5, -2.5, -0.4, 1.35, zemin, R.tas, R.tasAcik);
    ag.ruzgarlik(x + 6, z - 4, 8.0, -2.2, 0.1, 1.25, zemin, R.tas, R.tasAcik);
    // Kamp bayrakları (uzaktan seçilir)
    ag.bayrak(x + 1, zemin.y(x + 1, z - 2), z - 2, 5.8, 0.7, R.direk, R.kirmizi);
    ag.bayrak(x - 8, zemin.y(x - 8, z + 5), z + 5, 4.6, 0.85, R.direk, R.sari);
    // Kamp 1 yemek çadırı (büyük yeşil/sarı kubbe) + ahşap yemek masası + banklar
    const ymx = x - 1.5, ymz = z + 2.2, ymy = zemin.y(ymx, ymz);
    ag.dagCadiri(ymx - 4.2, zemin.y(ymx - 4.2, ymz + 3.5), ymz + 3.5, 3.1, 2.35, 0.25, R.sari, R.koyu);
    ag.yemekMasasi(ymx, ymy, ymz, 0.25, R.ahsap);
    // Taş ateş çemberi, sandıklar ve 1. Kamp at bağlama/yemlik/suluk alanı
    const cy = zemin.y(x, z);
    ag.kutuYonlu(x + 2.5, cy - 0.2, z + 3.2, 1.1, 0.75, 0.7, 0.3, R.ahsap, R.ahsap);
    ag.kutuYonlu(x + 3.8, cy - 0.2, z + 2.8, 0.8, 0.65, 0.65, -0.4, R.mavi, R.mavi);
    const k1y = AT_YERI.kamp1Yemlik, k1s = AT_YERI.kamp1Suluk;
    ag.kutuYonlu(k1y.x, zemin.y(k1y.x, k1y.z) - 0.2, k1y.z, 2.0, 0.72, 0.76, -0.2, R.ahsap, R.ahsap);
    ag.kutuYonlu(k1y.x, zemin.y(k1y.x, k1y.z) + 0.48, k1y.z, 1.7, 0.26, 0.60, -0.2, new THREE.Color('#d8b552'), new THREE.Color('#d8b552'));
    ag.kutuYonlu(k1s.x, zemin.y(k1s.x, k1s.z) - 0.2, k1s.z, 1.9, 0.68, 0.82, 0.1, R.tas, R.tasAcik);
    ag.kutuYonlu(k1s.x, zemin.y(k1s.x, k1s.z) + 0.44, k1s.z, 1.6, 0.10, 0.58, 0.1, new THREE.Color('#3b7fa8'), new THREE.Color('#3b7fa8'));
    // Bağlama barı
    const b1y = zemin.y(x + 13, z + 1);
    ag.kutuYonlu(x + 11.5, b1y - 0.3, z + 1, 0.13, 1.35, 0.13, 0, R.ahsap, R.ahsap);
    ag.kutuYonlu(x + 14.5, b1y - 0.3, z + 1, 0.13, 1.35, 0.13, 0, R.ahsap, R.ahsap);
    ag.kutuYonlu(x + 13.0, b1y + 0.92, z + 1, 3.2, 0.11, 0.11, 0, R.ahsap, R.ahsap);
  }

  // 3) Kamp 2 (~4.200 m Yüksek Kamp): 4 çadır + taş rüzgârlık + bayrak
  {
    const { x, z } = DAG_NOKTALAR.kamp2;
    const cadirlar = [[-7, -5, 0.2], [4, -6, -0.5], [-6, 5, 0.9], [6, 4, -0.2]];
    cadirlar.forEach(([dx, dz, yon], idx) => {
      const px = x + dx, pz = z + dz;
      ag.dagCadiri(px, zemin.y(px, pz), pz, 1.85, 1.5, yon, cadirRenk[(idx + 1) % cadirRenk.length], R.koyu);
    });
    ag.ruzgarlik(x, z - 4, 10.5, -2.6, -0.3, 1.4, zemin, R.tas, R.tasAcik);
    ag.bayrak(x, zemin.y(x, z), z, 5.4, 0.6, R.direk, R.kirmizi);
  }

  // 4) Zirve (5.137 m): taş yığını, bayrak ve resmî levha
  {
    const { x, z } = DAG_NOKTALAR.zirve;
    const y = zemin.y(x, z);
    ag.tasBaba(x - 3.2, y, z + 1.5, R.tas, R.boya);
    ag.bayrak(x + 3.0, zemin.y(x + 3.0, z - 1.2), z - 1.2, 5.6, 0.75, R.direk, R.kirmizi);
    grup.add(zirveLevhasi(x, y, z, malzeme));
  }

  // 5) Küçük Ağrı eteği (~2.520 m): taş baba ve küçük mola duvarı
  {
    const { x, z } = DAG_NOKTALAR.kucukAgriEtek;
    ag.ruzgarlik(x - 4, z - 4, 5.5, -2.1, 0.3, 1.1, zemin, R.tas, R.tasAcik);
    ag.tasBaba(x + 4, zemin.y(x + 4, z + 2), z + 2, R.tas, R.boya);
    ag.bayrak(x - 2, zemin.y(x - 2, z - 6), z - 6, 4.5, 0.9, R.direk, R.turuncu);
  }

  // 6) Güney tırmanış rotası boyunca taş işaretli patika (Eli → Kamp 1 → Kamp 2 → Zirve)
  const rota = [DAG_NOKTALAR.eli, DAG_NOKTALAR.kamp1, DAG_NOKTALAR.kamp2, DAG_NOKTALAR.zirve];
  for (let s = 0; s < rota.length - 1; s++) {
    const a = rota[s], b = rota[s + 1];
    const L = Math.hypot(b.x - a.x, b.z - a.z);
    const adet = Math.max(6, Math.floor(L / 82));
    for (let k = 1; k < adet; k++) {
      const t = k / adet;
      // Doğal kıvrımlı patika hattı
      const kivrim = Math.sin(t * Math.PI * 3 + s) * 18;
      const dx = (b.x - a.x) / L, dz = (b.z - a.z) / L;
      const px = a.x + (b.x - a.x) * t - dz * kivrim;
      const pz = a.z + (b.z - a.z) * t + dx * kivrim;
      ag.tasBaba(px, zemin.y(px, pz), pz, R.tas, R.boya);
    }
  }

  // 8) Kamp ateşleri: taş ocak + odun kütükleri tek durağan YapiAgi'ye eklendi; yalnız titreyen alev + duman hareketli (çizim tasarrufu!)
  const atesNoktalari = [[DAG_NOKTALAR.kamp1.x + 0.5, DAG_NOKTALAR.kamp1.z + 1.2], [DAG_NOKTALAR.eli.x - 1.2, DAG_NOKTALAR.eli.z - 2.5]];
  const R_ODUN = new THREE.Color('#473020');
  for (const [fx, fz] of atesNoktalari) {
    const fy = zemin.y(fx, fz);
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      ag.kutuYonlu(fx + Math.sin(a) * 0.72, fy - 0.08, fz + Math.cos(a) * 0.72, 0.30, 0.24, 0.28, a, R.tas, R.tasAcik);
    }
    ag.kutuYonlu(fx, fy - 0.02, fz, 0.75, 0.18, 0.16, 0.3, R_ODUN, R_ODUN);
    ag.kutuYonlu(fx, fy + 0.02, fz, 0.75, 0.18, 0.16, 1.4, R_ODUN, R_ODUN);
  }

  if (ag.k > 0) {
    const m = new THREE.Mesh(ag.geometri(), malzeme('bina', { vertexColors: true }));
    m.name = 'dag_kamplar_patika';
    m.castShadow = true;
    m.receiveShadow = true;
    grup.add(m);
  }

  // 7) Volkanik koyu bazalt kaya serpintisi (Büyük ve Küçük Ağrı yamaçlarında + kamp çevrelerinde sık)
  const kayalar = [];
  const MAX_KAYA = 1150;
  const bolgeler = [
    // Kamp 1 ve Kamp 2 yakın çevresi (yakın çekimde doğal volkanik doku)
    { cx: DAG_NOKTALAR.kamp1.x, cz: DAG_NOKTALAR.kamp1.z, rx: 220, rz: 220, adim: 36, ol: 0.58, minS: 0.65, maxS: 2.1 },
    { cx: DAG_NOKTALAR.kamp2.x, cz: DAG_NOKTALAR.kamp2.z, rx: 180, rz: 180, adim: 40, ol: 0.52, minS: 0.7, maxS: 2.0 },
    // Güney tırmanış rotası ve Büyük Ağrı yamaçları (geniş dağılım)
    { cx: 13200, cz: -16800, rx: 4200, rz: 4800, adim: 220, ol: 0.62, minS: 1.4, maxS: 5.2 },
    // Büyük Ağrı üst kayalık kuşağı
    { cx: 14600, cz: -19500, rx: 3200, rz: 3200, adim: 210, ol: 0.48, minS: 1.4, maxS: 4.8 },
    // Küçük Ağrı etek ve konisi
    { cx: 23500, cz: -13000, rx: 3200, rz: 3000, adim: 260, ol: 0.45, minS: 1.4, maxS: 4.6 },
  ];
  for (const b of bolgeler) {
    for (let gx = b.cx - b.rx; gx <= b.cx + b.rx && kayalar.length < MAX_KAYA; gx += b.adim) {
      for (let gz = b.cz - b.rz; gz <= b.cz + b.rz && kayalar.length < MAX_KAYA; gz += b.adim) {
        const px = gx + (hash(gx, gz, 11) - 0.5) * b.adim * 0.85;
        const pz = gz + (hash(gx, gz, 12) - 0.5) * b.adim * 0.85;
        if (!dagIzgara.icinde(px, pz, 120)) continue;
        // Kamp merkezlerinden uzak tut
        if (Math.hypot(px - DAG_NOKTALAR.kamp1.x, pz - DAG_NOKTALAR.kamp1.z) < 26) continue;
        if (Math.hypot(px - DAG_NOKTALAR.kamp2.x, pz - DAG_NOKTALAR.kamp2.z) < 24) continue;
        if (Math.hypot(px - DAG_NOKTALAR.eli.x, pz - DAG_NOKTALAR.eli.z) < 26) continue;
        const py = zemin.y(px, pz);
        if (py < 2050 || py > 4380) continue; // buzul üstünü temiz bırak
        if (hash(px, pz, 13) > b.ol) continue;
        const s = b.minS + hash(px, pz, 14) * (b.maxS - b.minS);
        kayalar.push([px, py, pz, s]);
      }
    }
  }
  if (kayalar.length) {
    const kMat = malzeme('arazi', { flatShading: true });
    kMat.userData.outlineParameters = { visible: false };
    const inst = new THREE.InstancedMesh(volkanikKayaGeo(), kMat, kayalar.length);
    inst.name = 'dag_volkanik_kayalar';
    const o = new THREE.Object3D(), col = new THREE.Color();
    const bazalt = new THREE.Color('#4a433e');
    const andezit = new THREE.Color('#665b53');
    kayalar.forEach(([x, y, z, s], i) => {
      const sx = s * (0.85 + hash(x, z, 15) * 0.55);
      const sy = s * (0.42 + hash(x, z, 16) * 0.38);
      const sz = s * (0.80 + hash(x, z, 17) * 0.55);
      o.position.set(x, y - sy * 0.32, z);
      o.rotation.set((hash(x, z, 18) - 0.5) * 0.3, hash(x, z, 19) * Math.PI * 2, (hash(x, z, 20) - 0.5) * 0.3);
      o.scale.set(sx, sy, sz);
      o.updateMatrix();
      inst.setMatrixAt(i, o.matrix);
      col.copy(bazalt).lerp(andezit, hash(x, z, 21)).multiplyScalar(0.78 + hash(x, z, 22) * 0.34);
      inst.setColorAt(i, col);
    });
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.computeBoundingSphere();
    grup.add(inst);
  }

  // Kamp ateşi alev + dumanı (hareketli, az parça; 85 m dışında canlandırma durur)
  const atesler = [];
  const alevDisM = new THREE.MeshBasicMaterial({ color: '#ff6d18' });
  const alevIcM = new THREE.MeshBasicMaterial({ color: '#ffe66e' });
  const dumanM = new THREE.MeshBasicMaterial({ color: '#c8cfd6', transparent: true, opacity: 0.42, depthWrite: false });
  const alevDisG = new THREE.ConeGeometry(0.32, 0.95, 6);
  const alevIcG = new THREE.ConeGeometry(0.16, 0.62, 5);
  const dumanG = new THREE.SphereGeometry(0.28, 6, 5);
  for (const [fx, fz] of atesNoktalari) {
    const fy = zemin.y(fx, fz);
    const fg = new THREE.Group();
    fg.position.set(fx, fy, fz);
    const aDis = new THREE.Mesh(alevDisG, alevDisM);
    aDis.position.y = 0.50;
    const aIc = new THREE.Mesh(alevIcG, alevIcM);
    aIc.position.y = 0.36;
    fg.add(aDis, aIc);
    const dumanlar = [];
    for (let i = 0; i < 4; i++) {
      const dm = new THREE.Mesh(dumanG, dumanM);
      dm.position.set(i * 0.22, 1.0 + i * 0.85, 0);
      fg.add(dm);
      dumanlar.push({ mesh: dm, faz: i / 4 });
    }
    grup.add(fg);
    atesler.push({ fg, fx, fz, aDis, aIc, dumanlar });
  }

  // 9) Seyis (Eli at çiftliği), dağcılar/rehberler ve yüklü ikmal katırları (durağan parçalar birleştirildi, 80 m dışında durur!)
  const dagcilar = [];
  const cantaRenk = ['#c93b24', '#2663a8', '#d98a1c', '#2e7d52'];
  const batonM = malzeme('bina', { color: '#cfd4da' });
  const dagciNoktalar = [
    // Eli at çiftliği seyisi (hayvanlara bakan görevli)
    { x: AT_YERI.eliSeyis.x, z: AT_YERI.eliSeyis.z, yon: 0.9, tohum: 6104, yuru: false, seyis: true },
    // 1. Kamp dağcıları ve rehber
    { x: DAG_NOKTALAR.kamp1.x - 2.2, z: DAG_NOKTALAR.kamp1.z + 0.6, yon: 0.9,  tohum: 6101, yuru: false },
    { x: DAG_NOKTALAR.kamp1.x - 5.5, z: DAG_NOKTALAR.kamp1.z - 2.0, yon: 0.4,  tohum: 6103, yuru: true  },
    // 2. Kamp yüksek irtifa dağcısı
    { x: DAG_NOKTALAR.kamp2.x - 1.5, z: DAG_NOKTALAR.kamp2.z + 1.2, yon: 0.3,  tohum: 6105, yuru: false },
    // Kamp 1 → Kamp 2 patikasında tırmanan dağcı
    { x: (DAG_NOKTALAR.kamp1.x + DAG_NOKTALAR.kamp2.x) * 0.5, z: (DAG_NOKTALAR.kamp1.z + DAG_NOKTALAR.kamp2.z) * 0.5, yon: -0.38, tohum: 6107, yuru: true },
  ];
  dagciNoktalar.forEach((dn, idx) => {
    const k = karakterOlustur(dn.tohum);
    if (!dn.seyis) {
      const canta = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.54, 0.24), malzeme('bina', { color: cantaRenk[idx % cantaRenk.length] }));
      canta.position.set(0, 1.24, -0.22);
      const baton = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 1.25, 5), batonM);
      baton.position.set(0.32, 0.65, 0.22);
      baton.rotation.x = 0.14;
      k.grup.add(canta, baton);
    }
    birlestirStatik(k.grup);
    k.grup.position.set(dn.x, zemin.y(dn.x, dn.z), dn.z);
    k.grup.rotation.y = dn.yon;
    grup.add(k.grup);
    dagcilar.push({ k, ...dn, faz: idx * 1.1 });
  });

  // Yüklü dağ ikmal katırı (1. Kamp'ta; sade düşük çizimli)
  const km = binekOlustur('katir', '#5a3f2d', { yuklu: true, sade: true });
  km.grup.position.set(DAG_NOKTALAR.kamp1.x + 5.2, zemin.y(DAG_NOKTALAR.kamp1.x + 5.2, DAG_NOKTALAR.kamp1.z - 4.2), DAG_NOKTALAR.kamp1.z - 4.2);
  km.grup.rotation.y = -0.8;
  grup.add(km.grup);

  // 10) Buzul yarıkları: tüm 5 yarık yalnız 2 birleşik Mesh'te (10 yerine 2 çizim!)
  const yarikDisM = new THREE.MeshLambertMaterial({ color: '#4c88b0', side: THREE.DoubleSide });
  const yarikIcM = new THREE.MeshLambertMaterial({ color: '#142c44', side: THREE.DoubleSide });
  const yDisP = [], yDisI = [], yIcP = [], yIcI = [];
  const yarikEkle = (ux, uz, boy, yon, en, yPay, P, I) => {
    const seg = 10, s = Math.sin(yon), c = Math.cos(yon);
    const baz = P.length / 3;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg - 0.5;
      const w = en * Math.sin((i / seg) * Math.PI);
      const cx2 = ux + s * t * boy, cz2 = uz + c * t * boy;
      const lx = c * w, lz = -s * w;
      P.push(cx2 - lx, zemin.y(cx2 - lx, cz2 - lz) + yPay, cz2 - lz, cx2 + lx, zemin.y(cx2 + lx, cz2 + lz) + yPay, cz2 + lz);
      if (i < seg) { const b = baz + i * 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
  };
  for (const [ux, uz, boy, yon] of [
    [14140, -19020, 26, 1.15], [14285, -19340, 34, 0.95], [14370, -19560, 28, 1.32], [14490, -19840, 30, 0.85], [14190, -19140, 20, 1.40],
  ]) {
    yarikEkle(ux, uz, boy, yon, 1.9, 0.12, yDisP, yDisI);
    yarikEkle(ux, uz, boy, yon, 0.75, 0.16, yIcP, yIcI);
  }
  for (const [P, I, m] of [[yDisP, yDisI, yarikDisM], [yIcP, yIcI, yarikIcM]]) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    grup.add(new THREE.Mesh(g, m));
  }

  // Canlı animasyon kancası (85 m mesafe sınırı ile: uzakta sıfır işlem yükü!)
  let tAnim = 0;
  grup.userData.guncelle = (dt, kamera = null) => {
    tAnim += dt;
    const kx = kamera?.position?.x, kz = kamera?.position?.z;
    const yakinMi = (px, pz, lim = 85) => kx === undefined || Math.hypot(px - kx, pz - kz) < lim;

    for (const a of atesler) {
      if (!yakinMi(a.fx, a.fz, 95)) continue;
      const tit = 0.86 + Math.sin(tAnim * 18) * 0.12 + Math.cos(tAnim * 27) * 0.08;
      a.aDis.scale.set(1, tit, 1);
      a.aDis.updateMatrix();
      a.aIc.scale.set(1, 0.9 + Math.cos(tAnim * 22) * 0.15, 1);
      a.aIc.updateMatrix();
      for (const d of a.dumanlar) {
        d.faz = (d.faz + dt * 0.22) % 1;
        d.mesh.position.set(Math.sin(tAnim * 1.2 + d.faz * 5) * 0.35 * d.faz, 0.9 + d.faz * 4.2, Math.cos(tAnim * 0.9 + d.faz * 4) * 0.25 * d.faz);
        d.mesh.scale.setScalar(0.7 + d.faz * 1.4);
        d.mesh.updateMatrix();
      }
      a.fg.updateMatrixWorld(true);
    }
    for (const d of dagcilar) {
      if (!yakinMi(d.x, d.z, 85)) continue;
      if (d.yuru) {
        const kay = Math.sin(tAnim * 0.24 + d.faz) * 5.0;
        const nx = d.x + Math.sin(d.yon) * kay, nz = d.z + Math.cos(d.yon) * kay;
        const ileri = Math.cos(tAnim * 0.24 + d.faz) >= 0;
        d.k.grup.position.set(nx, zemin.y(nx, nz), nz);
        d.k.grup.rotation.y = ileri ? d.yon : d.yon + Math.PI;
        d.k.animasyon(dt, { hiz: 1.25 });
      } else {
        d.k.animasyon(dt, { hiz: 0 });
      }
      d.k.grup.traverse((o) => o.updateMatrix());
      d.k.grup.updateMatrixWorld(true);
    }
  };

  // Durağan dağ donatısı matrislerini dondur (hareketli ateş/dağcılar yalnız <95 m iken yukarıda güncellenir)
  grup.updateMatrixWorld(true);
  grup.traverse((o) => { o.matrixAutoUpdate = false; });

  return grup;
}
