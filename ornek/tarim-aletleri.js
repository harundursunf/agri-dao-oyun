// Traktör tarım aletleri (kodla, 1 çizim/alet): pulluk (sürme), tırmık, mibzer (ekim), tarım römorku.
// Yerel eksenler (traktör arka 3 nokta askısına göre): [0, 0, 0] bağlantı pimi, -Z geriye uzanır, +Y yukarı.
// Garajdaki traktor modeline (araclar-modeller.js) dokunmaz; ayrı ek model olarak traktör arkasına takılır.
import * as THREE from './lib/three.module.js';
import { Ag } from './arac-ic.js';

export const ALET_TURLERI = ['pulluk', 'tirmik', 'mibzer', 'romork'];

export const ALET_BILGI = {
  pulluk: {
    tur: 'pulluk',
    ad: '3 Gövdeli Pulluk',
    kisa: 'Pulluk',
    islev: 'surme',
    genislik: 2.3,
    isZ: -2.75,
    renk: '#b83226',
    aciklama: 'Anız ve nadas toprağını devirip sürer.',
  },
  tirmik: {
    tur: 'tirmik',
    ad: 'Diskli Tırmık',
    kisa: 'Tırmık',
    islev: 'tirmik',
    genislik: 2.7,
    isZ: -2.65,
    renk: '#2c5d8a',
    aciklama: 'Sürülmüş kesekli toprağı inceltip ekime hazırlar.',
  },
  mibzer: {
    tur: 'mibzer',
    ad: 'Hububat Mibzeri',
    kisa: 'Mibzer',
    islev: 'ekim',
    genislik: 2.8,
    isZ: -2.70,
    renk: '#36753b',
    aciklama: 'Sürülmüş tarlaya sıra hâlinde buğday ve arpa eker.',
  },
  romork: {
    tur: 'romork',
    ad: 'Tarım Römorku',
    kisa: 'Römork',
    islev: 'tasima',
    genislik: 1.9,
    isZ: -3.60,
    renk: '#a63e28',
    aciklama: 'Hasat ve balya taşımak için tek dingilli köy römorku.',
  },
};

const _geoOnbellek = new Map();
let _matMasa = null;
let _matMobil = null;

function malzemeAl(mobil) {
  if (mobil) return (_matMobil ??= new THREE.MeshLambertMaterial({ vertexColors: true }));
  return (_matMasa ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.28 }));
}

// 3 nokta askı başlığı (tüm asılır aletlerin ortak bağlantı kulesi; z=0 askı pimleri)
function askiKulesiEkle(ag, anaRenk, koyu = '#24272c') {
  ag.kutu(-0.46, 0.46, -0.05, 0.05, -0.10, 0.04, anaRenk); // alt çapraz mil
  for (const s of [-1, 1]) {
    ag.boru([s * 0.42, 0.0, 0.0], [s * 0.50, 0.0, 0.0], 0.022, '#c5c9d0', 6); // alt askı pimleri
    ag.boru([s * 0.40, 0.02, -0.04], [s * 0.06, 0.56, -0.08], 0.032, anaRenk, 6); // A-çerçeve dikmeleri
  }
  ag.kutu(-0.08, 0.08, 0.50, 0.62, -0.14, 0.02, koyu); // üst orta kol yuvası
  ag.boru([-0.09, 0.56, -0.05], [0.09, 0.56, -0.05], 0.018, '#c5c9d0', 6);
}

// Küçük tekerlek (derinlik tekeri / mibzer / römork)
function tekerEkle(ag, x, y, z, r, en, jantRenk = '#ded9cc', seg = 10) {
  ag.ekle(new THREE.CylinderGeometry(r, r, en, seg).rotateZ(Math.PI / 2).translate(x, y, z), '#1e2024');
  ag.ekle(new THREE.CylinderGeometry(r * 0.56, r * 0.56, en + 0.015, seg).rotateZ(Math.PI / 2).translate(x, y, z), jantRenk);
  ag.ekle(new THREE.CylinderGeometry(r * 0.18, r * 0.18, en + 0.03, 6).rotateZ(Math.PI / 2).translate(x, y, z), '#3a3d42');
}

// Bir aletin yerel geometrisini üret (önbelleğe alınır)
function aletHamAgOlustur(tur, mobil) {
  const yer = new Ag();
  const CELIK = '#32363d', PARLAK = '#b9c0c8', KOYU = '#1f2228', SARI = '#e6b42c';

  if (tur === 'pulluk') {
    const KIRMIZI = '#b83226';
    askiKulesiEkle(yer, KIRMIZI, KOYU);
    // Çapraz ana şasi kirişi (soldan sağ-arkaya 3 pulluk gövdesi taşır)
    yer.boru([0.0, 0.02, -0.06], [0.0, 0.02, -0.45], 0.055, KIRMIZI, 6);
    yer.boru([0.44, 0.02, -0.35], [-0.74, 0.02, -2.05], 0.062, KIRMIZI, 6);
    yer.boru([-0.40, 0.02, -0.06], [-0.52, 0.02, -1.60], 0.035, KIRMIZI, 5); // yan destek

    // 3 adet kavisli pulluk gövdesi (deveboynu + kulak + parlak uç demiri)
    const govdeler = [
      [0.34, -0.52],
      [-0.14, -1.20],
      [-0.62, -1.88],
    ];
    for (const [gx, gz] of govdeler) {
      // Deveboynu bacak
      yer.kutu(gx - 0.035, gx + 0.035, -0.46, 0.05, gz - 0.09, gz + 0.05, CELIK);
      yer.kutu(gx - 0.04, gx + 0.04, -0.54, -0.38, gz - 0.24, gz - 0.02, CELIK);
      // Kavisli kulak (mouldboard) + parlak kesici uç demiri
      const k1 = [gx - 0.06, -0.56, gz + 0.14];
      const k2 = [gx + 0.32, -0.52, gz - 0.16];
      const k3 = [gx + 0.36, -0.22, gz - 0.24];
      const k4 = [gx - 0.02, -0.26, gz + 0.04];
      yer.dortgen(k1, k2, k3, k4, KIRMIZI, true);
      // Parlak çelik bıçak ağzı
      const b1 = [gx - 0.08, -0.59, gz + 0.18];
      const b2 = [gx + 0.26, -0.56, gz - 0.12];
      const b3 = [gx + 0.28, -0.49, gz - 0.14];
      const b4 = [gx - 0.05, -0.52, gz + 0.13];
      yer.dortgen(b1, b2, b3, b4, PARLAK, true);
      // Taban demiri (payanda)
      yer.kutu(gx - 0.06, gx - 0.01, -0.56, -0.45, gz - 0.34, gz + 0.04, KOYU);
    }
    // Arka derinlik ayar tekeri
    yer.boru([-0.68, 0.02, -2.02], [-0.90, -0.36, -2.12], 0.028, CELIK, 5);
    tekerEkle(yer, -0.94, -0.38, -2.14, 0.19, 0.09, SARI, mobil ? 6 : 10);
  } else if (tur === 'tirmik') {
    const MAVI = '#2c5d8a';
    askiKulesiEkle(yer, MAVI, KOYU);
    // Ağır dikdörtgen tırmık şasisi (2,65 m genişlik)
    yer.kutu(-1.32, 1.32, -0.04, 0.06, -0.44, -0.34, MAVI);
    yer.kutu(-1.32, 1.32, -0.04, 0.06, -1.42, -1.32, MAVI);
    yer.kutu(-1.32, 1.32, -0.04, 0.06, -0.94, -0.84, CELIK);
    for (const sx of [-1.28, -0.42, 0.42, 1.28]) {
      yer.kutu(sx - 0.04, sx + 0.04, -0.05, 0.06, -1.44, -0.32, MAVI);
    }
    yer.boru([0, 0.52, -0.08], [0, 0.06, -1.25], 0.032, MAVI, 6); // üst gergi kolu

    // 2 sıra açılı çelik disk bataryası (ön ve arka)
    const diskAdet = mobil ? 7 : 10;
    for (const [siraZ, egim] of [[-0.56, 0.20], [-1.18, -0.20]]) {
      yer.boru([-1.26, -0.30, siraZ], [1.26, -0.30, siraZ], 0.022, KOYU, 6);
      for (let i = 0; i < diskAdet; i++) {
        const dx = -1.16 + (i / (diskAdet - 1)) * 2.32;
        yer.kutu(dx - 0.02, dx + 0.02, -0.32, -0.02, siraZ - 0.03, siraZ + 0.03, CELIK);
        const dg = new THREE.CylinderGeometry(0.24, 0.24, 0.024, mobil ? 8 : 12);
        dg.rotateZ(Math.PI / 2).rotateY(egim).translate(dx, -0.32, siraZ);
        yer.ekle(dg, PARLAK);
      }
    }
    // Arka tesviye silindiri / tırmık laması
    yer.kutu(-1.26, 1.26, -0.42, -0.35, -1.68, -1.62, SARI);
    for (const sx of [-1.1, 1.1]) yer.boru([sx, -0.02, -1.38], [sx, -0.38, -1.64], 0.025, CELIK, 5);
  } else if (tur === 'mibzer') {
    const YESIL = '#36753b', YESIL2 = '#285a2d';
    askiKulesiEkle(yer, YESIL, KOYU);
    // Ana şasi + iki çeki kolu
    for (const sx of [-0.95, 0.95]) yer.boru([sx * 0.42, 0.0, -0.04], [sx, 0.02, -0.52], 0.04, YESIL2, 6);
    yer.kutu(-1.38, 1.38, -0.06, 0.05, -0.62, -0.48, CELIK);
    yer.kutu(-1.38, 1.38, -0.06, 0.05, -1.30, -1.18, CELIK);

    // Geniş tahıl tohum sandığı (trapez hazne + sarı kapak + ayak basamağı)
    yer.kutu(-1.30, 1.30, 0.06, 0.62, -1.14, -0.58, YESIL);
    yer.kutu(-1.34, 1.34, 0.62, 0.72, -1.18, -0.54, SARI); // sarı kapak
    yer.kutu(-0.22, 0.22, 0.72, 0.77, -0.89, -0.83, KOYU); // kapak kolu
    yer.kutu(-1.26, 1.26, -0.04, 0.02, -1.52, -1.28, '#555a62'); // arka basamak ızgarası

    // 9 adet tohum ekim ayağı (borular + toprak yarıcı bıçaklar)
    const ayak = mobil ? 7 : 9;
    for (let i = 0; i < ayak; i++) {
      const ax = -1.16 + (i / (ayak - 1)) * 2.32;
      const az = (i & 1) ? -1.04 : -0.76;
      yer.boru([ax, 0.08, -0.86], [ax, -0.48, az], 0.018, KOYU, 5);
      yer.kutu(ax - 0.025, ax + 0.025, -0.55, -0.40, az - 0.12, az + 0.04, PARLAK);
    }
    // İki yan hareket tekeri
    for (const s of [-1, 1]) {
      tekerEkle(yer, s * 1.46, -0.22, -0.88, 0.36, 0.14, SARI, mobil ? 8 : 12);
    }
  } else {
    // Tek dingilli köy tarım römorku (çeki oku, kırmızı/ahşap kasa, 2 dişli lastik, arka stoplar)
    const KIRMIZI = '#a63e28', AHSAP = '#8c663b';
    yer.boru([0, 0.0, 0.0], [0, 0.02, -0.95], 0.045, CELIK, 6); // çeki oku
    yer.boru([0, 0.02, -0.65], [0.72, 0.08, -1.10], 0.036, CELIK, 5);
    yer.boru([0, 0.02, -0.65], [-0.72, 0.08, -1.10], 0.036, CELIK, 5);
    // Kasa tabanı ve kapakları
    yer.kutu(-0.92, 0.92, 0.10, 0.22, -3.55, -0.95, CELIK);
    yer.kutu(-0.94, -0.87, 0.22, 0.88, -3.56, -0.94, KIRMIZI);
    yer.kutu(0.87, 0.94, 0.22, 0.88, -3.56, -0.94, KIRMIZI);
    yer.kutu(-0.94, 0.94, 0.22, 0.88, -1.01, -0.94, KIRMIZI);
    yer.kutu(-0.94, 0.94, 0.22, 0.88, -3.56, -3.49, KIRMIZI);
    // Üst ahşap ilave çıtalar
    yer.kutu(-0.94, -0.88, 0.90, 1.12, -3.54, -0.96, AHSAP);
    yer.kutu(0.88, 0.94, 0.90, 1.12, -3.54, -0.96, AHSAP);
    yer.kutu(-0.94, 0.94, 0.90, 1.12, -1.01, -0.95, AHSAP);
    // Arka ikaz stopları
    for (const s of [-1, 1]) {
      yer.kutu(s * 0.72 - 0.10, s * 0.72 + 0.10, 0.24, 0.36, -3.59, -3.55, '#d6281e');
      tekerEkle(yer, s * 0.94, -0.18, -2.30, 0.40, 0.24, '#dcd6c4', mobil ? 8 : 12);
    }
    yer.boru([-0.94, -0.18, -2.30], [0.94, -0.18, -2.30], 0.04, KOYU, 6);
  }
  return yer;
}

function aletGeometriAl(tur, mobil) {
  const anahtar = `${tur}:${mobil ? 'm' : 'd'}`;
  let g = _geoOnbellek.get(anahtar);
  if (g) return g;
  g = aletHamAgOlustur(tur, mobil).geometri(true, false);
  _geoOnbellek.set(anahtar, g);
  return g;
}

// Önbellekteki alet geometrisini (x, y, z, ry) dönüşümüyle hedef Ag'ye çok hızlı (< 0,3 ms) kopyalar
export function tarimAletiAgaEkle(ag, tur, { x = 0, y = 0, z = 0, ry = 0, mobil = false } = {}) {
  const g = aletGeometriAl(tur, mobil);
  const P = g.attributes.position.array;
  const N = g.attributes.normal.array;
  const C = g.attributes.color.array;
  const c = Math.cos(ry), s = Math.sin(ry);
  for (let i = 0; i < P.length; i += 3) {
    const px = P[i], py = P[i + 1], pz = P[i + 2];
    const nx = N[i], ny = N[i + 1], nz = N[i + 2];
    ag.P.push(x + px * c + pz * s, y + py, z - px * s + pz * c);
    ag.N.push(nx * c + nz * s, ny, -nx * s + nz * c);
    ag.C.push(C[i], C[i + 1], C[i + 2]);
    ag.U.push(0, 0);
  }
}

// Traktör arkasına takılan canlı alet modeli (tek Mesh = 1 çizim!)
export function tarimAletiOlustur(tur = 'pulluk', sec = {}) {
  const anahtar = ALET_BILGI[tur] ? tur : 'pulluk';
  const bilgi = ALET_BILGI[anahtar];
  const mobil = !!sec.mobil;
  const grup = new THREE.Group();
  grup.name = 'tarim_alet_' + anahtar;

  const mesh = new THREE.Mesh(aletGeometriAl(anahtar, mobil), malzemeAl(mobil));
  mesh.name = 'tarim_alet_ag_' + anahtar;
  mesh.castShadow = !mobil;
  mesh.receiveShadow = true;
  grup.add(mesh);

  // Hidrolik 3 nokta askı animasyonu (0 = kalkık/taşıma, 1 = inik/çalışma)
  let hedefInik = 0;
  let anlikInik = 0;
  const romorkMu = anahtar === 'romork';

  function konumUygula() {
    if (romorkMu) {
      mesh.position.set(0, 0.0, 0);
      mesh.rotation.set(0, 0, 0);
      return;
    }
    // Kalkıkken yerden ~36 cm yukarıda ve hafif arkaya eğik; inikken toprağa gömülü
    mesh.position.set(0, 0.36 * (1 - anlikInik) - 0.04 * anlikInik, 0);
    mesh.rotation.set(0.11 * (1 - anlikInik) - 0.04 * anlikInik, 0, 0);
  }
  konumUygula();

  return {
    grup,
    mesh,
    tur: anahtar,
    ad: bilgi.ad,
    bilgi,
    genislik: bilgi.genislik,
    get inik() { return hedefInik > 0.5; },
    indir(durum) {
      hedefInik = romorkMu ? 0 : (durum ? 1 : 0);
    },
    guncelle(dt) {
      const hiz = Math.min(1, dt * 6.5);
      if (Math.abs(hedefInik - anlikInik) > 0.002) {
        anlikInik += (hedefInik - anlikInik) * hiz;
        konumUygula();
      }
    },
    dispose() {
      if (grup.parent) grup.parent.remove(grup);
    },
  };
}
