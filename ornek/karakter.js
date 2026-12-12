// Yürüyen karakter: tohumlu (rastgele) kodla üretilen insan (< 3 bin üçgen, DOM yok).
// Gerçekçi insan oranları (boy 1,65–1,85 m), yüz ayrıntıları, saç (kısa/kel/kıvırcık),
// bıyık ve kasket ihtimali, ceket/yelek, eklemli kol/el/bacak/ayakkabı ve yürüme/koşma/nefes animasyonu.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';

function prng(tohum) {
  let s = (Number(tohum) >>> 0) || 123456789;
  s = Math.imul(s ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const sec = (r, dizi) => dizi[Math.floor(r() * dizi.length)];

const TEN = ['#e9c5a8', '#dfb493', '#d3a27d', '#c5926d', '#edd0b6'];
const SAC = ['#1b1715', '#2c221b', '#463122', '#5b4636', '#6c6864'];
const CEKET = ['#253852', '#3f513b', '#6d322c', '#8a6b48', '#33373d', '#3e4f63', '#5c4637', '#2b4744'];
const GOMLEK = ['#efe9dc', '#dce4ea', '#e8dcc4', '#cbd6cd', '#e2d2c8'];
const PANTOLON = ['#2b313a', '#353942', '#4a4338', '#2a3c54', '#5b5245'];
const AYAKKABI = ['#221e1c', '#3d2a1e', '#2e2b29', '#4a3525'];
const KASKET = ['#3d3a36', '#2b3440', '#5a4a3a', '#4b4d47'];

function M(renk) {
  const oz = { color: renk };
  return AYAR.malzeme?.('bina', oz, THREE) ?? new THREE.MeshLambertMaterial(oz);
}

// Boy 1,75 m temel model; sonda `boy / 1.75` ile ölçeklenir. +Z yüz/ileri yönü, y = 0 ayak tabanı.
export function karakterOlustur(tohum = Math.floor(Math.random() * 1e9)) {
  const r = prng(tohum);
  const boy = 1.65 + r() * 0.20;
  const sacTipi = sec(r, ['kisa', 'kisa', 'kivircik', 'kel']);
  const biyikVar = r() < 0.48;
  const kasketVar = r() < 0.42;
  const yelekMi = r() < 0.45;

  const tenR = sec(r, TEN);
  const sacR = sec(r, SAC);
  const ceketR = sec(r, CEKET);
  const gomlekR = sec(r, GOMLEK);
  const pantR = sec(r, PANTOLON);
  const ayakR = sec(r, AYAKKABI);
  const kasketR = sec(r, KASKET);

  const mTen = M(tenR);
  const mSac = M(sacR);
  const mCeket = M(ceketR);
  const mGomlek = M(gomlekR);
  const mPant = M(pantR);
  const mAyak = M(ayakR);
  const mGoz = M('#1b1918');
  const mKemer = M('#241d18');
  const mKasket = M(kasketR);

  const ekle = (geo, mat, x, y, z, ust, golge = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = golge;
    m.receiveShadow = true;
    ust.add(m);
    return m;
  };

  const grup = new THREE.Group();
  grup.name = 'karakter';
  grup.rotation.order = 'YXZ';

  // Ölçek kökü (1,75 m temel → boy)
  const kok = new THREE.Group();
  kok.scale.setScalar(boy / 1.75);
  grup.add(kok);

  // Kalça / pelvis merkezi (y = 0.92 m)
  const kalca = new THREE.Group();
  kalca.position.set(0, 0.92, 0);
  kok.add(kalca);
  ekle(new THREE.CylinderGeometry(0.145, 0.14, 0.14, 10).scale(1.18, 1, 0.78), mPant, 0, -0.02, 0, kalca);
  ekle(new THREE.CylinderGeometry(0.15, 0.15, 0.045, 10).scale(1.18, 1, 0.8), mKemer, 0, 0.055, 0, kalca, false);

  // Üst gövde (belden omuzlara, y = 0.06..0.54 kalçaya göre)
  const govde = new THREE.Group();
  govde.position.set(0, 0.06, 0);
  kalca.add(govde);

  // Göğüs / sırt + doğal omuz eğimi (trapez)
  ekle(new THREE.CylinderGeometry(0.182, 0.145, 0.44, 10).scale(1.16, 1, 0.72), mCeket, 0, 0.22, 0, govde);
  ekle(new THREE.CylinderGeometry(0.075, 0.182, 0.07, 10).scale(1.14, 1, 0.72), mCeket, 0, 0.475, 0, govde);
  // Gömlek yaka ve ön açıklık
  ekle(new THREE.CylinderGeometry(0.068, 0.048, 0.22, 8).scale(1.0, 1, 0.65), mGomlek, 0, 0.37, 0.092, govde, false);
  // Omuz bağlantısı (doğal, kabarık olmayan)
  for (const s of [-1, 1]) {
    ekle(new THREE.SphereGeometry(0.058, 8, 6), yelekMi ? mGomlek : mCeket, s * 0.195, 0.405, 0, govde);
  }

  // Boyun + baş (y = 0.49 gövdeye göre → toplam baş tepesi ~1,75 m)
  const basGrup = new THREE.Group();
  basGrup.position.set(0, 0.49, 0);
  govde.add(basGrup);
  ekle(new THREE.CylinderGeometry(0.054, 0.064, 0.085, 8), mTen, 0, 0.032, 0, basGrup);

  const basY = 0.165;
  // Kafa (hafif yumurta biçimli insan kafası)
  ekle(new THREE.SphereGeometry(0.112, 12, 10).scale(0.92, 1.08, 0.96), mTen, 0, basY, 0.005, basGrup);
  // Kulaklar
  for (const s of [-1, 1]) {
    ekle(new THREE.SphereGeometry(0.024, 6, 5).scale(0.55, 1.15, 0.8), mTen, s * 0.102, basY - 0.005, -0.005, basGrup, false);
  }
  // Burun
  ekle(new THREE.ConeGeometry(0.018, 0.045, 5).rotateX(Math.PI * 0.42), mTen, 0, basY - 0.012, 0.112, basGrup, false);
  // Gözler ve kaşlar
  for (const s of [-1, 1]) {
    ekle(new THREE.SphereGeometry(0.012, 6, 5), mGoz, s * 0.036, basY + 0.018, 0.097, basGrup, false);
    ekle(new THREE.BoxGeometry(0.034, 0.009, 0.012), mSac, s * 0.036, basY + 0.040, 0.099, basGrup, false);
  }
  // Bıyık (ihtimalli)
  if (biyikVar) {
    for (const s of [-1, 1]) {
      const by = ekle(new THREE.BoxGeometry(0.036, 0.015, 0.018), mSac, s * 0.017, basY - 0.038, 0.104, basGrup, false);
      by.rotation.z = -s * 0.18;
    }
  }

  // Saç ve/veya kasket
  if (sacTipi === 'kisa') {
    ekle(new THREE.SphereGeometry(0.116, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(0.93, 1.07, 0.98), mSac, 0, basY + 0.005, -0.004, basGrup);
    ekle(new THREE.CylinderGeometry(0.105, 0.092, 0.09, 10, 1, false, Math.PI * 0.55, Math.PI * 0.9).scale(0.95, 1, 0.98), mSac, 0, basY - 0.02, -0.01, basGrup);
  } else if (sacTipi === 'kivircik') {
    const bukle = [
      [0, 0.10, -0.01, 0.072], [0.06, 0.08, 0.02, 0.056], [-0.06, 0.08, 0.02, 0.056],
      [0.075, 0.03, -0.03, 0.055], [-0.075, 0.03, -0.03, 0.055],
      [0, 0.06, -0.08, 0.064], [0, 0.09, 0.05, 0.052],
    ];
    for (const [bx, by, bz, br] of bukle) {
      ekle(new THREE.IcosahedronGeometry(br, 0), mSac, bx, basY + by, bz, basGrup);
    }
  } else {
    // Kel: yalnız yanlarda ve ensede ince saç şeridi
    ekle(new THREE.CylinderGeometry(0.104, 0.095, 0.055, 10, 1, false, Math.PI * 0.45, Math.PI * 1.1).scale(0.94, 1, 0.96), mSac, 0, basY - 0.015, -0.006, basGrup, false);
  }

  if (kasketVar) {
    // Geleneksel yassı kasket (başa tam oturan taç + öne uzanan siperlik)
    ekle(new THREE.SphereGeometry(0.126, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(0.96, 0.54, 1.08), mKasket, 0, basY + 0.052, 0.008, basGrup);
    const siper = ekle(new THREE.CylinderGeometry(0.095, 0.105, 0.016, 10).scale(1.0, 1, 0.85), mKasket, 0, basY + 0.054, 0.096, basGrup);
    siper.rotation.x = 0.16;
  }

  // Eklemli kollar (omuz → üst kol → dirsek → ön kol → el)
  const mKol = yelekMi ? mGomlek : mCeket;
  const kolKur = (s) => {
    const omuz = new THREE.Group();
    omuz.position.set(s * 0.205, 0.405, 0);
    govde.add(omuz);
    ekle(new THREE.CylinderGeometry(0.052, 0.044, 0.28, 8), mKol, 0, -0.14, 0, omuz);
    const dirsek = new THREE.Group();
    dirsek.position.set(0, -0.28, 0);
    omuz.add(dirsek);
    ekle(new THREE.SphereGeometry(0.042, 6, 5), mKol, 0, 0, 0, dirsek, false);
    ekle(new THREE.CylinderGeometry(0.042, 0.034, 0.25, 8), mKol, 0, -0.125, 0, dirsek);
    // El
    ekle(new THREE.SphereGeometry(0.038, 7, 6).scale(0.85, 1.15, 0.72), mTen, 0, -0.275, 0.008, dirsek);
    return { omuz, dirsek };
  };
  const solKol = kolKur(1);
  const sagKol = kolKur(-1);

  // Eklemli bacaklar (kalça → uyluk → diz → baldır → ayakkabı)
  const bacakKur = (s) => {
    const ust = new THREE.Group();
    ust.position.set(s * 0.095, -0.04, 0);
    kalca.add(ust);
    ekle(new THREE.CylinderGeometry(0.072, 0.056, 0.42, 8), mPant, 0, -0.21, 0, ust);
    const diz = new THREE.Group();
    diz.position.set(0, -0.42, 0);
    ust.add(diz);
    ekle(new THREE.SphereGeometry(0.054, 6, 5), mPant, 0, 0, 0, diz, false);
    ekle(new THREE.CylinderGeometry(0.054, 0.042, 0.40, 8), mPant, 0, -0.20, 0, diz);
    // Ayakkabı (topuk + burun)
    ekle(new THREE.BoxGeometry(0.092, 0.075, 0.22), mAyak, 0, -0.425, 0.045, diz);
    ekle(new THREE.SphereGeometry(0.046, 6, 5).scale(1.0, 0.72, 1.0), mAyak, 0, -0.432, 0.145, diz, false);
    return { ust, diz };
  };
  const solBacak = bacakKur(1);
  const sagBacak = bacakKur(-1);

  // Animasyon durumu
  let faz = 0, nefesFaz = r() * 6.28, adimIsaret = 1;

  function animasyon(dt, { hiz = 0, kosuyor = false, havada = false, binici = false, elSalla = false, adimCb = null } = {}) {
    nefesFaz += dt * 2.1;
    const hareket = Math.min(1, hiz / (kosuyor ? 5.2 : 2.5));

    // Binici pozu: bacaklar eyeri kavrar, ayaklar üzengide, eller dizginde!
    if (binici) {
      const yay = Math.sin(nefesFaz * (kosuyor ? 5.5 : 2.8)) * (kosuyor ? 0.035 : 0.015);
      kalca.position.y = 0.86 + yay;
      govde.rotation.x = kosuyor ? 0.28 : 0.10;
      solBacak.ust.rotation.set(-0.56, 0, 0.36);
      sagBacak.ust.rotation.set(-0.56, 0, -0.36);
      solBacak.diz.rotation.x = 0.76;
      sagBacak.diz.rotation.x = 0.76;
      solKol.omuz.rotation.set(-0.62, 0, 0.12);
      sagKol.omuz.rotation.set(-0.62, 0, -0.12);
      solKol.dirsek.rotation.x = -0.58;
      sagKol.dirsek.rotation.x = -0.58;
      return;
    }

    // Yürürken/dururken bacakların Z açısını sıfırla
    solBacak.ust.rotation.z = 0;
    sagBacak.ust.rotation.z = 0;

    if (elSalla && hareket <= 0.06) {
      kalca.position.y = 0.90;
      govde.rotation.x = 0;
      solBacak.ust.rotation.x = sagBacak.ust.rotation.x = 0;
      solBacak.diz.rotation.x = sagBacak.diz.rotation.x = 0;
      solKol.omuz.rotation.set(0, 0, 0.06); solKol.dirsek.rotation.x = -0.1;
      sagKol.omuz.rotation.set(-2.35, 0, -0.32 + Math.sin(nefesFaz * 3.2) * 0.28);
      sagKol.dirsek.rotation.x = -0.55;
      return;
    }

    if (havada) {
      // Zıplarken hafif bükülü bacak ve dengede kollar
      kalca.position.y = 0.92;
      govde.rotation.x = 0.12;
      solBacak.ust.rotation.x = -0.45; solBacak.diz.rotation.x = 0.65;
      sagBacak.ust.rotation.x = 0.25; sagBacak.diz.rotation.x = 0.45;
      solKol.omuz.rotation.x = -0.55; solKol.dirsek.rotation.x = -0.6;
      sagKol.omuz.rotation.x = -0.35; sagKol.dirsek.rotation.x = -0.6;
      return;
    }

    if (hareket > 0.06) {
      const frek = kosuyor ? 10.5 : 6.6;
      faz += dt * frek * (0.45 + 0.55 * hareket);
      const s = Math.sin(faz);
      // Adım sesi tetikleme (sinüs sıfırdan geçerken)
      if (adimCb && s * adimIsaret < 0) {
        adimIsaret = s >= 0 ? 1 : -1;
        adimCb(kosuyor);
      }

      const bacakGenlik = (kosuyor ? 0.82 : 0.48) * hareket;
      const kolGenlik = (kosuyor ? 0.92 : 0.44) * hareket;

      // Bacak salınımı + doğal diz bükülmesi
      solBacak.ust.rotation.x = s * bacakGenlik;
      sagBacak.ust.rotation.x = -s * bacakGenlik;
      solBacak.diz.rotation.x = Math.max(0.05, -s * (kosuyor ? 1.15 : 0.55) * hareket + (kosuyor ? 0.25 : 0.08));
      sagBacak.diz.rotation.x = Math.max(0.05, s * (kosuyor ? 1.15 : 0.55) * hareket + (kosuyor ? 0.25 : 0.08));

      // Karşıt kol salınımı + dirsek bükülmesi
      solKol.omuz.rotation.x = -s * kolGenlik;
      sagKol.omuz.rotation.x = s * kolGenlik;
      solKol.omuz.rotation.z = 0.08;
      sagKol.omuz.rotation.z = -0.08;
      solKol.dirsek.rotation.x = -(kosuyor ? 1.05 : 0.35 + Math.max(0, s) * 0.35) * hareket;
      sagKol.dirsek.rotation.x = -(kosuyor ? 1.05 : 0.35 + Math.max(0, -s) * 0.35) * hareket;

      // Gövde inip kalkma, hafif öne eğilme ve doğal omuz dönüşü
      kalca.position.y = 0.92 + Math.abs(Math.cos(faz)) * (kosuyor ? 0.065 : 0.032) * hareket;
      govde.rotation.x = (kosuyor ? 0.16 : 0.05) * hareket;
      govde.rotation.y = s * (kosuyor ? 0.14 : 0.07) * hareket;
      basGrup.rotation.y = -govde.rotation.y * 0.6;
    } else {
      // Dururken sakin nefes ve hafif baş/kol hareketi
      const k = Math.min(1, dt * 8);
      const nefes = Math.sin(nefesFaz);
      kalca.position.y += (0.92 + nefes * 0.008 - kalca.position.y) * k;
      govde.scale.set(1 + nefes * 0.012, 1, 1 + nefes * 0.018);
      govde.rotation.x += (0 - govde.rotation.x) * k;
      govde.rotation.y += (0 - govde.rotation.y) * k;
      basGrup.rotation.y += (Math.sin(nefesFaz * 0.35) * 0.08 - basGrup.rotation.y) * k;

      solBacak.ust.rotation.x *= 1 - k;
      sagBacak.ust.rotation.x *= 1 - k;
      solBacak.diz.rotation.x *= 1 - k;
      sagBacak.diz.rotation.x *= 1 - k;
      solKol.omuz.rotation.x *= 1 - k;
      sagKol.omuz.rotation.x *= 1 - k;
      solKol.omuz.rotation.z = 0.06 + nefes * 0.012;
      sagKol.omuz.rotation.z = -0.06 - nefes * 0.012;
      solKol.dirsek.rotation.x += (-0.12 - solKol.dirsek.rotation.x) * k;
      sagKol.dirsek.rotation.x += (-0.12 - sagKol.dirsek.rotation.x) * k;
    }
  }

  return {
    grup,
    animasyon,
    ozellikler: { tohum, boy: Math.round(boy * 100) / 100, sacTipi, biyikVar, kasketVar, yelekMi },
  };
}
