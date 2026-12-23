// Ağrı Dağı dünyası (kodla): güney tırmanış rotası (Eli/Çevirme yakını → Kamp 1 → Kamp 2 → Zirve),
// Küçük Ağrı eteği, taş rüzgârlıklı kamp çadırları, bayraklar, taş işaretli patika,
// "Ağrı Dağı 5137 m" zirve levhası (HGM / TDF resmî yüksekliği) ve volkanik kaya serpintisi.
// Yerlerin eşyası (çiftlik, kamplar, zirve, taş babalar, ateşler) dag-yerleri.js'te kurulur; burada noktalar, kayalar, dağcılar ve buzul yarıkları.
import * as THREE from './lib/three.module.js';
import { karakterOlustur } from './karakter.js';
import { binekOlustur } from './binek.js';
import { birlestirStatik } from './birlestir.js';
import { Parca, GOZ, rastgele } from './gezi-parca.js';
import { dagYerleriKur, sirtCantasi } from './dag-yerleri.js';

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

  // 1–6) Eli at çiftliği, 1. ve 2. kamp, zirve, Küçük Ağrı eteği, taş babalı patika ve ateşler: dag-yerleri.js
  const yerler = dagYerleriKur(zemin, { N: DAG_NOKTALAR, A: AT_YERI });
  grup.add(yerler.grup);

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

  // 9) Seyis (Eli at çiftliği), dağcılar/rehberler ve yüklü ikmal katırları (durağan parçalar birleştirildi, 80 m dışında durur!)
  const dagcilar = [];
  const cantaRenk = ['#c93b24', '#2663a8', '#d98a1c', '#2e7d52'];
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
      const P = new Parca();
      sirtCantasi(P, 0, 0.94, -0.2, Math.PI, cantaRenk[idx % cantaRenk.length], rastgele(idx + 3), { yas: 0 });
      P.boru([[0.32, 0.02, 0.32], [0.32, 1.18, 0.16]], 0.011, '#cfd4da', { seg: 6, g: GOZ.maden });
      P.boru([[0.32, 1.08, 0.174], [0.32, 1.24, 0.152]], 0.018, '#23272b', { seg: 6, g: GOZ.deri });
      k.grup.add(P.ag('dagci_canta'));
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
    yerler.guncelle(dt, kamera);
    const kx = kamera?.position?.x, kz = kamera?.position?.z;
    const yakinMi = (px, pz, lim = 85) => kx === undefined || Math.hypot(px - kx, pz - kz) < lim;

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
