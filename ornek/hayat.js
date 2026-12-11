// Gündelik Doğubayazıt hayatı (kodla):
//   - Akaryakıt istasyonu (gerçek konum -4089, -3100; yakıt doldurma)
//   - Çarşı çay ocağı, simit arabası (fırın/simitçi), bakkal (F ile alışveriş)
//   - Ağrı Caddesi trafik ışıkları (kırmızı/sarı/yeşil döngüsü) ve beyaz yaya geçitleri
//   - Dolmuş durakları ve hatta gidip gelen beyaz dolmuş minibüsleri
//   - Sokak kedileri ve köpekleri (çarşı ve kaldırımlarda)
//   - Kasaba kenarında yolu kesen çobanlı koyun sürüsü + işaretli park cepleri
import * as THREE from './lib/three.module.js';
import { AYAR, yenidenOrnekle } from './sahne.js';
import { karakterOlustur } from './karakter.js';
import { tabelaMesh } from './tabela.js';

export const AKARYAKIT_YER = { x: -4089.2, z: -3099.8 };

function mat(tur, renk, ek = {}) {
  const oz = { color: renk, ...ek };
  return AYAR.malzeme?.(tur, oz, THREE) ?? new THREE.MeshLambertMaterial(oz);
}

const kutu = (ust, w, h, d, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  ust.add(mesh);
  return mesh;
};

// 1) Akaryakıt istasyonu (kanopi, 2 pompa adası, market kulübesi, "AKARYAKIT" tabelası)
function akaryakitKur(zemin, maxAniso) {
  const g = new THREE.Group();
  const { x: cx, z: cz } = AKARYAKIT_YER;
  const cy = zemin.y(cx, cz);
  g.position.set(cx, cy, cz);
  g.rotation.y = 0.25;

  const beyaz = mat('bina', '#f0ece4');
  const kirmizi = mat('araba', '#c22e24');
  const koyu = mat('bina', '#30343b');
  const zeminM = mat('yol', '#7d7f84');

  // Beton ada platformu + 4 sütun + geniş kanopi çatısı
  kutu(g, 13.5, 0.35, 9.5, zeminM, 0, 0.12, 0);
  for (const [sx, sz] of [[-4.8, -3.2], [4.8, -3.2], [-4.8, 3.2], [4.8, 3.2]]) {
    kutu(g, 0.42, 4.9, 0.42, beyaz, sx, 2.55, sz);
  }
  kutu(g, 13.8, 0.95, 9.8, beyaz, 0, 5.3, 0);
  kutu(g, 14.0, 0.32, 10.0, kirmizi, 0, 5.65, 0);

  // 2 yakıt pompası
  for (const px of [-2.4, 2.4]) {
    kutu(g, 0.95, 1.85, 0.58, kirmizi, px, 1.15, 0);
    kutu(g, 0.72, 0.48, 0.62, koyu, px, 1.62, 0);
  }
  // Küçük istasyon ofisi
  kutu(g, 5.2, 3.1, 3.4, beyaz, 0, 1.75, -7.2);
  kutu(g, 3.6, 1.5, 0.14, mat('bina', '#283945'), 0, 1.85, -5.48);

  if (typeof document !== 'undefined') {
    const tab = tabelaMesh({ x: 0, y: 5.3, z: 5.05, nx: 0, nz: 1, en: 6.2, boy: 0.8, yazi: 'AKARYAKIT · 7/24', renk: '#c22e24', yaziRenk: '#ffffff' }, maxAniso);
    if (tab) g.add(tab);
  }
  return g;
}

// 2) Çarşı gündelik esnaf noktaları: Çay ocağı, Simit arabası (fırın/simitçi), Bakkal
function esnafKur(zemin, maxAniso) {
  const g = new THREE.Group();
  const ahsap = mat('bina', '#7c5332');
  const kirmizi = mat('araba', '#c93326');
  const sari = mat('araba', '#e3aa30');
  const bakir = mat('araba', '#b86c34');
  const cam = mat('bina', '#b8d7e8', { transparent: true, opacity: 0.42 });

  // a) Çay ocağı (-3930, -2840): semaver + 2 alçak masa + tabureler
  const cay = { x: -3930, z: -2840 };
  const cy = zemin.yuzeyY ? zemin.yuzeyY(cay.x, cay.z) : zemin.y(cay.x, cay.z);
  const cg = new THREE.Group();
  cg.position.set(cay.x, cy, cay.z);
  kutu(cg, 1.6, 0.92, 0.75, ahsap, 0, 0.46, 0);
  const semaver = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 0.65, 8), bakir);
  semaver.position.set(-0.35, 1.24, 0);
  cg.add(semaver);
  for (const [mx, mz] of [[1.4, 0.8], [2.4, -0.4]]) {
    kutu(cg, 0.7, 0.06, 0.7, ahsap, mx, 0.48, mz);
    kutu(cg, 0.1, 0.48, 0.1, ahsap, mx, 0.24, mz);
    kutu(cg, 0.30, 0.34, 0.30, ahsap, mx - 0.52, 0.17, mz);
  }
  g.add(cg);

  // b) Simit arabası / Fırın (-3995, -2888): klasik kırmızı camlı simit arabası + altın simitler
  const sim = { x: -3995, z: -2888 };
  const sy = zemin.yuzeyY ? zemin.yuzeyY(sim.x, sim.z) : zemin.y(sim.x, sim.z);
  const sg = new THREE.Group();
  sg.position.set(sim.x, sy, sim.z);
  sg.rotation.y = 0.65;
  kutu(sg, 1.45, 0.78, 0.88, kirmizi, 0, 0.64, 0);
  kutu(sg, 1.40, 0.62, 0.84, cam, 0, 1.32, 0);
  kutu(sg, 1.56, 0.10, 0.98, kirmizi, 0, 1.66, 0);
  for (const wx of [-0.55, 0.55]) {
    const tek = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 10).rotateZ(Math.PI / 2), mat('araba', '#222428'));
    tek.position.set(wx, 0.26, 0.46);
    sg.add(tek);
  }
  const simGeo = new THREE.TorusGeometry(0.08, 0.026, 5, 10);
  for (let i = 0; i < 6; i++) {
    const sm = new THREE.Mesh(simGeo, sari);
    sm.position.set(-0.35 + (i % 3) * 0.35, 1.10 + Math.floor(i / 3) * 0.07, 0);
    sm.rotation.x = Math.PI / 2;
    sg.add(sm);
  }
  g.add(sg);

  // c) Bakkal manav tezgâhı (-4045, -2925): meyve/sebze kasaları + tente
  const bak = { x: -4045, z: -2925 };
  const by = zemin.yuzeyY ? zemin.yuzeyY(bak.x, bak.z) : zemin.y(bak.x, bak.z);
  const bg = new THREE.Group();
  bg.position.set(bak.x, by, bak.z);
  bg.rotation.y = -0.6;
  const kasaRenk = ['#d94526', '#6ca83b', '#e6b830', '#c45b2d'];
  for (let i = 0; i < 4; i++) {
    kutu(bg, 0.68, 0.46, 0.56, ahsap, -1.1 + i * 0.74, 0.23, 0);
    kutu(bg, 0.58, 0.14, 0.46, mat('araba', kasaRenk[i]), -1.1 + i * 0.74, 0.50, 0);
  }
  if (typeof document !== 'undefined') {
    const tab = tabelaMesh({ x: 0, y: 2.35, z: 0.1, nx: 0, nz: 1, en: 2.6, boy: 0.46, yazi: 'BAKKAL · MANAV', renk: '#266b3f', yaziRenk: '#ffffff' }, maxAniso);
    if (tab) bg.add(tab);
  }
  g.add(bg);

  return { grup: g, noktalar: { cay, sim, bak } };
}

// 3) Ağrı Caddesi trafik ışıkları + beyaz yaya geçitleri
function trafikIsiklariKur(zemin) {
  const g = new THREE.Group();
  const direkM = mat('bina', '#343840');
  const cizgiM = new THREE.MeshBasicMaterial({ color: '#f3efe6', polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  cizgiM.userData.outlineParameters = { visible: false };

  const kavsaklar = [
    { x: -4289, z: -3115, yon: 1.42, faz: 0 },
    { x: -3971, z: -2722, yon: 0.75, faz: 8 },
    { x: -4640, z: -3040, yon: 1.44, faz: 16 },
  ];

  const isiklar = kavsaklar.map((k) => {
    const y = zemin.yuzeyY ? zemin.yuzeyY(k.x, k.z) : zemin.y(k.x, k.z);
    // Beyaz yaya geçidi şeritleri
    const s = Math.sin(k.yon), c = Math.cos(k.yon);
    for (let i = -3; i <= 3; i++) {
      const serit = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 3.2).rotateX(-Math.PI / 2), cizgiM);
      serit.position.set(k.x + c * (i * 1.15), y + 0.08, k.z - s * (i * 1.15));
      serit.rotation.y = k.yon;
      g.add(serit);
    }
    // Trafik ışığı direği + 3 lamba (kırmızı, sarı, yeşil)
    const dx = k.x + c * 5.2, dz = k.z - s * 5.2, dy = zemin.y(dx, dz);
    const dg = new THREE.Group();
    dg.position.set(dx, dy, dz);
    dg.rotation.y = k.yon + Math.PI;
    kutu(dg, 0.16, 5.4, 0.16, direkM, 0, 2.7, 0);
    kutu(dg, 2.2, 0.14, 0.14, direkM, -1.1, 5.2, 0);
    kutu(dg, 0.42, 1.15, 0.32, direkM, -1.9, 4.95, 0);

    const rM = new THREE.MeshBasicMaterial({ color: '#451212' });
    const yM = new THREE.MeshBasicMaterial({ color: '#473c10' });
    const gM = new THREE.MeshBasicMaterial({ color: '#11421d' });
    const lGeo = new THREE.CircleGeometry(0.13, 8);
    const lK = new THREE.Mesh(lGeo, rM); lK.position.set(-1.9, 5.30, 0.17);
    const lS = new THREE.Mesh(lGeo, yM); lS.position.set(-1.9, 4.95, 0.17);
    const lY = new THREE.Mesh(lGeo, gM); lY.position.set(-1.9, 4.60, 0.17);
    dg.add(lK, lS, lY);
    g.add(dg);
    return { ...k, rM, yM, gM, durum: 'yesil' };
  });

  function guncelle(zamanSn) {
    for (const is of isiklar) {
      const t = (zamanSn + is.faz) % 24;
      is.durum = t < 11 ? 'yesil' : t < 13.5 ? 'sari' : 'kirmizi';
      is.rM.color.set(is.durum === 'kirmizi' ? '#ff2a22' : '#3a1414');
      is.yM.color.set(is.durum === 'sari' ? '#ffd026' : '#3d3310');
      is.gM.color.set(is.durum === 'yesil' ? '#24e65b' : '#11381b');
    }
  }
  return { grup: g, isiklar, guncelle };
}

// 4) Dolmuş durakları + hatta çalışan beyaz dolmuş minibüsleri
function dolmusSistemiKur(sehir, zemin, maxAniso) {
  const g = new THREE.Group();
  const duraklar = [
    { ad: 'Ağrı Cd. Durağı',     x: -4265, z: -3102, yon: 1.4 },
    { ad: 'Çarşı Durağı',        x: -3822, z: -2746, yon: 0.9 },
    { ad: 'Mahalle Durağı',      x: -3340, z: -2375, yon: 0.9 },
    { ad: 'Saray Yolu Durağı',   x: -2605, z: -1760, yon: 0.9 },
  ];

  const mavi = mat('araba', '#1e5a9e');
  const beyaz = mat('bina', '#f0eee8');
  const cam = mat('bina', '#a7c8de', { transparent: true, opacity: 0.45 });
  const ahsap = mat('bina', '#855a36');

  for (const d of duraklar) {
    const dg = new THREE.Group();
    const y = zemin.y(d.x, d.z);
    dg.position.set(d.x, y, d.z);
    dg.rotation.y = d.yon;
    kutu(dg, 3.2, 0.12, 1.45, mavi, 0, 2.38, 0);
    kutu(dg, 3.1, 2.2, 0.08, cam, 0, 1.2, -0.68);
    for (const sx of [-1.48, 1.48]) kutu(dg, 0.10, 2.35, 0.10, mavi, sx, 1.18, -0.64);
    kutu(dg, 2.2, 0.08, 0.42, ahsap, 0, 0.48, -0.35);
    if (typeof document !== 'undefined') {
      const tab = tabelaMesh({ x: 0, y: 2.68, z: 0.72, nx: 0, nz: 1, en: 2.2, boy: 0.42, yazi: 'DOLMUŞ DURAĞI', renk: '#1e5a9e', yaziRenk: '#ffffff' }, maxAniso);
      if (tab) dg.add(tab);
    }
    g.add(dg);
  }

  // Hat: İshak Paşa Sarayı yolu ana parçası (-4289,-3115 ↔ -2591,-1754)
  const yol = sehir.yollar.find((r) => r.s === 'ana' && r.ad && /saray/i.test(r.ad) && Math.hypot(r.p[0] + 2591, r.p[1] + 1754) < 500);
  const hatPts = yol ? yenidenOrnekle(yol.p, 6) : duraklar.map((d) => [d.x, d.z, 0]);

  const dolmusYap = () => {
    const m = new THREE.Group();
    m.rotation.order = 'YXZ';
    kutu(m, 2.02, 1.85, 5.2, beyaz, 0, 1.28, 0);
    kutu(m, 2.06, 0.24, 5.24, mavi, 0, 0.85, 0);
    kutu(m, 2.05, 0.65, 3.8, mat('araba', '#253542'), 0, 1.62, 0.45);
    kutu(m, 1.15, 0.24, 0.18, mavi, 0, 2.32, 2.35);
    const tGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.24, 10).rotateZ(Math.PI / 2);
    const tM = mat('araba', '#1f2024');
    for (const [tx, tz] of [[-0.98, 1.6], [0.98, 1.6], [-0.98, -1.6], [0.98, -1.6]]) {
      const t = new THREE.Mesh(tGeo, tM);
      t.position.set(tx, 0.38, tz);
      m.add(t);
    }
    return m;
  };

  const dolmuslar = [0.15, 0.55, 0.85].map((oran, idx) => {
    const model = dolmusYap();
    g.add(model);
    return { model, idx: Math.floor(oran * (hatPts.length - 1)), yonIs: idx % 2 ? -1 : 1, bekle: 0 };
  });

  function guncelle(dt, oyuncu) {
    const kasabada = zemin.yakin.icinde(oyuncu.x, oyuncu.z, 100);
    g.visible = kasabada;
    if (!kasabada || hatPts.length < 2) return;
    for (const dm of dolmuslar) {
      if (dm.bekle > 0) { dm.bekle -= dt; continue; }
      const p0 = hatPts[dm.idx];
      const next = dm.idx + dm.yonIs;
      if (next < 0 || next >= hatPts.length) { dm.yonIs *= -1; dm.bekle = 2.5; continue; }
      const p1 = hatPts[next];
      dm.idx = next;
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz) || 1;
      const fx = dx / L, fz = dz / L;
      const x = p1[0] - fz * 1.6, z = p1[1] + fx * 1.6;
      const y = zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.yolY(x, z);
      dm.model.position.set(x, y, z);
      dm.model.rotation.y = Math.atan2(fx, fz);
      // Durak önündeyse 2.5 sn yolcu al/indir
      if (duraklar.some((d) => Math.hypot(d.x - x, d.z - z) < 9)) dm.bekle = 2.5;
    }
  }

  return { grup: g, duraklar, guncelle };
}

// 5) Sokak kedileri, köpekleri ve kasaba kenarında yolu kesen çobanlı koyun sürüsü
function hayvanlarKur(zemin) {
  const g = new THREE.Group();

  // Sokak kedileri (10) ve köpekleri (6) çarşıda
  const canlilar = [];
  const kediRenk = ['#d98638', '#75787d', '#ebe6dc', '#383432'];
  for (let i = 0; i < 16; i++) {
    const kopek = i >= 10;
    const hG = new THREE.Group();
    const col = kopek ? mat('bina', i % 2 ? '#c49b6c' : '#856142') : mat('bina', kediRenk[i % kediRenk.length]);
    const olc = kopek ? 1.0 : 0.56;
    kutu(hG, 0.24 * olc, 0.26 * olc, 0.58 * olc, col, 0, 0.34 * olc, 0);
    kutu(hG, 0.20 * olc, 0.20 * olc, 0.22 * olc, col, 0, 0.44 * olc, 0.34 * olc);
    kutu(hG, 0.05 * olc, 0.05 * olc, 0.32 * olc, col, 0, 0.46 * olc, -0.34 * olc, kopek ? 0.35 : 0.85);
    for (const [bx, bz] of [[-0.08, 0.20], [0.08, 0.20], [-0.08, -0.20], [0.08, -0.20]]) {
      kutu(hG, 0.06 * olc, 0.24 * olc, 0.06 * olc, col, bx * olc, 0.12 * olc, bz * olc);
    }
    const cx = -3960 + ((i * 53) % 240) - 120;
    const cz = -2860 + ((i * 37) % 190) - 95;
    g.add(hG);
    canlilar.push({ g: hG, cx, cz, r: 3.5 + (i % 4) * 1.4, faz: i * 1.1, hiz: kopek ? 0.9 : 0.65 });
  }

  // Kasaba kenarında İshak Paşa Sarayı yolunu kesen koyun sürüsü (18 koyun + çoban, -2720, -1855)
  const suruMerkez = { x: -2720, z: -1855 };
  const yunM = mat('bina', '#f0eadc');
  const yuzM = mat('bina', '#322c28');
  const koyunlar = [];
  for (let i = 0; i < 18; i++) {
    const kg = new THREE.Group();
    const gov = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), yunM);
    gov.scale.set(0.85, 0.78, 1.32);
    gov.position.set(0, 0.56, 0);
    gov.castShadow = true;
    const bas = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.30), yuzM);
    bas.position.set(0, 0.68, 0.55);
    kg.add(gov, bas);
    for (const [bx, bz] of [[-0.18, 0.28], [0.18, 0.28], [-0.18, -0.28], [0.18, -0.28]]) {
      kutu(kg, 0.08, 0.38, 0.08, yuzM, bx, 0.19, bz);
    }
    g.add(kg);
    koyunlar.push({
      g: kg,
      dx: ((i % 6) - 2.5) * 1.65,
      dz: (Math.floor(i / 6) - 1) * 1.75,
      faz: i * 0.7,
      x: suruMerkez.x,
      z: suruMerkez.z,
    });
  }
  // Çoban (karakter.js + değnek)
  const coban = karakterOlustur(888);
  const degnek = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.65, 5), mat('bina', '#6b492c'));
  degnek.position.set(-0.34, 0.85, 0.18);
  coban.grup.add(degnek);
  g.add(coban.grup);

  let t = 0;
  function guncelle(dt, oyuncu, surus, arabaEtkin) {
    t += dt;
    // Sokak kedileri ve köpekleri (yalnız yakında görünür)
    for (const c of canlilar) {
      const a = t * 0.35 * c.hiz + c.faz;
      const x = c.cx + Math.cos(a) * c.r;
      const z = c.cz + Math.sin(a) * c.r;
      const mes = Math.hypot(x - oyuncu.x, z - oyuncu.z);
      c.g.visible = mes < 130;
      if (!c.g.visible) continue;
      const y = zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z);
      c.g.position.set(x, y, z);
      c.g.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
    }

    // Koyun sürüsü yolu enine kesip geri döner (araba yaklaşınca durdurur!)
    const suruMes = Math.hypot(suruMerkez.x - oyuncu.x, suruMerkez.z - oyuncu.z);
    const gor = suruMes < 280;
    coban.grup.visible = gor;
    for (const k of koyunlar) k.g.visible = gor;
    if (!gor) return;

    const salinim = Math.sin(t * 0.12) * 16; // yolun iki yakası arasında yavaş geçiş
    const nx = -0.62, nz = 0.78;             // yola dik geçiş ekseni
    const yon = Math.cos(t * 0.12) >= 0 ? Math.atan2(nx, nz) : Math.atan2(-nx, -nz);

    let yolKesildi = false;
    for (const k of koyunlar) {
      k.x = suruMerkez.x + nx * salinim + k.dx;
      k.z = suruMerkez.z + nz * salinim + k.dz;
      const ky = zemin.yuzeyY ? zemin.yuzeyY(k.x, k.z) : zemin.y(k.x, k.z);
      k.g.position.set(k.x, ky + Math.abs(Math.sin(t * 4 + k.faz)) * 0.05, k.z);
      k.g.rotation.y = yon + Math.sin(t * 1.5 + k.faz) * 0.15;
      if (arabaEtkin && surus && Math.hypot(k.x - surus.x, k.z - surus.z) < 4.8) yolKesildi = true;
    }
    const cx = suruMerkez.x + nx * (salinim - 5.5), cz = suruMerkez.z + nz * (salinim - 5.5);
    coban.grup.position.set(cx, zemin.yuzeyY ? zemin.yuzeyY(cx, cz) : zemin.y(cx, cz), cz);
    coban.grup.rotation.y = yon;
    coban.animasyon(dt, { hiz: 1.1 });

    // Koyunlar arabanın önündeyse araba yumuşakça durur (koyunlara çarpmaz!)
    if (yolKesildi && surus) {
      surus.hiz *= Math.exp(-10 * dt);
      if (Math.abs(surus.hiz) < 0.3) surus.hiz = 0;
    }
  }

  return { grup: g, suruMerkez, guncelle };
}

// 6) İşaretli park cepleri (P levhası + beyaz park çizgisi)
function parkCepleriKur(zemin, maxAniso) {
  const g = new THREE.Group();
  const cepler = [
    { ad: 'Çarşı Park Cebi', x: -3805, z: -2738, yon: 0.9 },
    { ad: 'Saray Park Cebi', x: 42,    z: 65,    yon: 0.4 },
  ];
  const direkM = mat('bina', '#353a42');
  for (const c of cepler) {
    const y = zemin.y(c.x, c.z);
    kutu(g, 0.10, 2.3, 0.10, direkM, c.x + 2.4, y + 1.15, c.z);
    if (typeof document !== 'undefined') {
      const tab = tabelaMesh({ x: c.x + 2.4, y: y + 2.35, z: c.z + 0.08, nx: 0, nz: 1, en: 0.65, boy: 0.65, yazi: 'P', renk: '#1e5a9e', yaziRenk: '#ffffff' }, maxAniso);
      if (tab) { tab.material.side = THREE.DoubleSide; g.add(tab); }
    }
  }
  return { grup: g, cepler };
}

export function hayatKur(ctx, { sehir, maxAniso = 4, paraHarca = null, bildir = null } = {}) {
  const { sahne, zemin, etkilesim, d } = ctx;
  const grup = new THREE.Group();
  grup.name = 'gundelik_hayat';

  const akaryakit = akaryakitKur(zemin, maxAniso);
  const esnaf = esnafKur(zemin, maxAniso);
  const isiklar = trafikIsiklariKur(zemin);
  const dolmus = dolmusSistemiKur(sehir, zemin, maxAniso);
  const hayvanlar = hayvanlarKur(zemin);
  const park = parkCepleriKur(zemin, maxAniso);

  grup.add(akaryakit, esnaf.grup, isiklar.grup, dolmus.grup, hayvanlar.grup, park.grup);
  sahne.add(grup);

  // Yakıt doldurma (araba veya yaya)
  etkilesim.ekle({
    id: 'yakit-doldur',
    x: AKARYAKIT_YER.x,
    z: AKARYAKIT_YER.z,
    r: 12,
    yazi: 'F · Yakıt doldur',
    kosul: (c) => c.d.surus.yakit < 98 && (c.kip.aktifAd === 'arac' || c.kip.aktifAd === 'yaya'),
    eylem: (c) => {
      const eksik = 100 - c.d.surus.yakit;
      const tutar = Math.max(10, Math.round(eksik * 1.5));
      c.d.surus.yakit = 100;
      const odenen = paraHarca?.(tutar) ?? 0;
      bildir?.(odenen > 0 ? `Depo doldu (-${odenen} ₺)` : 'Depo ücretsiz dolduruldu!');
    },
  });

  // Çay ocağı, simitçi ve bakkal etkileşimleri
  etkilesim.ekle({
    id: 'cay-ic', x: esnaf.noktalar.cay.x, z: esnaf.noktalar.cay.z, r: 4.5,
    yazi: 'F · Çay iç (15 ₺)', kosul: (c) => c.kip.aktifAd === 'yaya',
    eylem: () => { paraHarca?.(15); bildir?.('Sıcak Doğubayazıt çayı içtin! Dinçleştin.'); },
  });
  etkilesim.ekle({
    id: 'simit-al', x: esnaf.noktalar.sim.x, z: esnaf.noktalar.sim.z, r: 4.5,
    yazi: 'F · Sıcak simit al (20 ₺)', kosul: (c) => c.kip.aktifAd === 'yaya',
    eylem: () => { paraHarca?.(20); bildir?.('Çıtır sıcak simit aldın!'); },
  });
  etkilesim.ekle({
    id: 'bakkal-al', x: esnaf.noktalar.bak.x, z: esnaf.noktalar.bak.z, r: 4.5,
    yazi: 'F · Bakkaldan su & atıştırmalık (25 ₺)', kosul: (c) => c.kip.aktifAd === 'yaya',
    eylem: () => { paraHarca?.(25); bildir?.('Bakkaldan su ve atıştırmalık aldın!'); },
  });

  // Dolmuş duraklarından sonraki durağa hızlı yolculuk
  dolmus.duraklar.forEach((dur, idx) => {
    const sonraki = dolmus.duraklar[(idx + 1) % dolmus.duraklar.length];
    etkilesim.ekle({
      id: `dolmus-durak-${idx}`, x: dur.x, z: dur.z, r: 5.5,
      yazi: `F · Dolmuş → ${sonraki.ad} (10 ₺)`,
      kosul: (c) => c.kip.aktifAd === 'yaya',
      eylem: (c) => {
        paraHarca?.(10);
        c.kip.gec('yaya', { x: sonraki.x + 2, z: sonraki.z + 2, yon: sonraki.yon });
        bildir?.(`Dolmuşla ${sonraki.ad} durağına geldin.`);
      },
    });
  });

  // Park ceplerinde düzgün park etme
  park.cepler.forEach((p, idx) => {
    etkilesim.ekle({
      id: `park-et-${idx}`, x: p.x, z: p.z, r: 7.5,
      yazi: 'F · Park et ve in',
      kosul: (c) => c.kip.aktifAd === 'arac' && Math.abs(c.d.surus.hiz) < 2.2,
      eylem: (c) => {
        c.d.surus.hiz = 0;
        c.ses.kapiSesi(true);
        c.kip.gec('yaya', { x: c.d.surus.x + Math.cos(c.d.surus.yon) * 2.1, z: c.d.surus.z - Math.sin(c.d.surus.yon) * 2.1, yon: c.d.surus.yon });
        bildir?.(`Araç ${p.ad} içine güvenle park edildi.`);
      },
    });
  });

  let sure = 0;
  function guncelle(dt, oyuncu, surus, arabaEtkin) {
    sure += dt;
    isiklar.guncelle(sure);
    dolmus.guncelle(dt, oyuncu);
    hayvanlar.guncelle(dt, oyuncu, surus, arabaEtkin);
  }

  return { grup, isiklar: isiklar.isiklar, guncelle };
}
