// Keçi ayaklı silindir (tek tamburlu toprak sıkıştırma makinesi; kodla, marka/logo yok). Ölçüler 12 t sınıfı:
// tambur Ø1,56 m (ayaklarla 1,74 m), en 2,13 m; arka lastikler Ø1,56 m; dingiller arası 4,3 m.
// Kırma şasi: ön çatal (tambur) mafsalda döner (acilar.kirma), arka şasi motor, kabin ve iki lastik taşır.
// Yerel eksen: +Z ileri, +X sağ, kök (grup) kırma mafsalının altında yerde. Arayüz yukleyici.js'e benzer.
// silindirSikistir(kazi, ...): tamburun bastığı şeridi sıkıştırır (ezik → 1), tümsekleri düzler, gevşek toprağı oturtur,
// iz dokusuna dünyaya sabit keçi ayağı deseni basar. Yeni sıkışan alanı (m²) döndürür.
import * as THREE from './lib/three.module.js';

const M = {
  sari: () => new THREE.MeshStandardMaterial({ color: '#f0b21a', roughness: 0.5, metalness: 0.05 }),
  sariKirli: () => new THREE.MeshStandardMaterial({ color: '#b98d3a', roughness: 0.82, metalness: 0.04 }),
  koyu: () => new THREE.MeshStandardMaterial({ color: '#2a2b2e', roughness: 0.62, metalness: 0.25 }),
  celik: () => new THREE.MeshStandardMaterial({ color: '#6a6c70', roughness: 0.5, metalness: 0.5 }),
  krom: () => new THREE.MeshStandardMaterial({ color: '#d9dde2', roughness: 0.16, metalness: 1.0 }),
  lastik: () => new THREE.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.93, metalness: 0 }),
  cam: () => new THREE.MeshStandardMaterial({ color: '#203845', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.38, depthWrite: false }),
  ic: () => new THREE.MeshStandardMaterial({ color: '#3a3c40', roughness: 0.8 }),
  lamba: () => new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#fff1c4', emissiveIntensity: 1.2 }),
  stop: () => new THREE.MeshStandardMaterial({ color: '#c0261e', emissive: '#7a0d08', emissiveIntensity: 0.6 }),
  turuncu: () => new THREE.MeshStandardMaterial({ color: '#ff8a10', emissive: '#ff6a00', emissiveIntensity: 0.9 }),
};

// Yuvarlatılmış kenarlı kutu: w × h kesit, d derinlik (Z boyunca), r köşe yarıçapı; merkezde
function yKutu(w, h, d, r = 0.08) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const b = Math.min(0.04, d * 0.2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -d / 2 + b);
  return g;
}
function ekle(ust, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, golge = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = golge; m.receiveShadow = true;
  ust.add(m);
  return m;
}
const m4 = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
function birlestir(parcalar) { // [{ geo, m4 }] → tek geometri (konum + normal)
  const P = [], N = [];
  for (const { geo, m4: m } of parcalar) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m);
    if (!g.attributes.normal) g.computeVertexNormals();
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return g;
}

// Arka lastik: gövde + V tırtıllar + sarı jant. Dönme ekseni X.
function lastikKur(mats, R, W, sag) {
  const g = new THREE.Group();
  ekle(g, new THREE.CylinderGeometry(R * 0.93, R * 0.93, W, 28).rotateZ(Math.PI / 2), mats.lastik);
  const tir = [], T = 22;
  for (let i = 0; i < T; i++) {
    const a = (i / T) * Math.PI * 2;
    for (const s of [-1, 1]) tir.push({ geo: new THREE.BoxGeometry(W * 0.46, 0.09, 0.15), m4: m4(s * W * 0.25, Math.cos(a) * R * 0.96, Math.sin(a) * R * 0.96, a, s * 0.45, 0) });
  }
  ekle(g, birlestir(tir), mats.lastik);
  ekle(g, new THREE.CylinderGeometry(R * 0.56, R * 0.56, W * 0.88, 24).rotateZ(Math.PI / 2), mats.sari, sag * 0.04, 0, 0, 0, 0, 0, false);
  ekle(g, new THREE.CylinderGeometry(0.17, 0.19, 0.12, 14).rotateZ(Math.PI / 2), mats.celik, sag * W * 0.48);
  return g;
}

export function silindirOlustur() {
  const mats = Object.fromEntries(Object.entries(M).map(([k, f]) => [k, f()]));
  const grup = new THREE.Group();
  grup.name = 'silindir';
  const arka = new THREE.Group(), on = new THREE.Group();
  grup.add(arka, on);

  // ---- ölçüler
  const RT = 0.78, AY = 0.09, TW = 2.13, TZ = 1.75, TY = RT + AY; // tambur yarıçapı, ayak boyu, en, mafsala uzaklık, mil yüksekliği
  const RL = 0.78, LW = 0.6, LZ = -2.55, IZ = 0.96;               // arka lastik

  // ---- ön çatal + tambur
  const tambur = new THREE.Group(); tambur.position.set(0, TY, TZ); on.add(tambur);
  ekle(tambur, new THREE.CylinderGeometry(RT, RT, TW, 32, 1, true).rotateZ(Math.PI / 2), mats.sariKirli); // tambur gövdesi (kirli sarı)
  { // keçi ayakları: 16 sıra çevre × 7 sıra en, kaydırmalı; kesik piramit
    const ayakG = new THREE.CylinderGeometry(0.055, 0.085, AY + 0.03, 4, 1).rotateY(Math.PI / 4), par = [];
    for (let s = 0; s < 7; s++) for (let i = 0; i < 16; i++) {
      const a = ((i + (s % 2) * 0.5) / 16) * Math.PI * 2, x = (s / 6 - 0.5) * (TW - 0.24), r = RT + AY / 2 - 0.01;
      par.push({ geo: ayakG, m4: m4(x, Math.cos(a) * r, Math.sin(a) * r, a, 0, 0) });
    }
    ekle(tambur, birlestir(par), mats.sari);
  }
  for (const s of [-1, 1]) { // yan kapak: sarı disk + siyah çubuklar (videodaki gibi) + göbek
    ekle(tambur, new THREE.CylinderGeometry(RT * 0.99, RT * 0.99, 0.04, 32).rotateZ(Math.PI / 2), mats.sari, s * (TW / 2 + 0.01), 0, 0, 0, 0, 0, false);
    const cub = [];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI; cub.push({ geo: new THREE.BoxGeometry(0.035, 0.06, RT * 1.86), m4: m4(s * (TW / 2 + 0.04), 0, 0, a, 0, 0) }); }
    ekle(tambur, birlestir(cub), mats.koyu, 0, 0, 0, 0, 0, 0, false);
    ekle(tambur, new THREE.CylinderGeometry(0.24, 0.26, 0.12, 18).rotateZ(Math.PI / 2), mats.koyu, s * (TW / 2 + 0.07));
  }
  const PX = TW / 2 + 0.2;
  for (const s of [-1, 1]) {
    // çatal yanı: göbek yatağı + dikme + üst ray (tamburun sarı, çubuklu yan kapağı görünür kalır)
    ekle(on, yKutu(0.14, 0.48, 0.62, 0.1), mats.sari, s * PX, TY, TZ);
    ekle(on, yKutu(0.14, 1.66 - TY, 0.3, 0.05), mats.sari, s * PX, (TY + 1.66) / 2, TZ);
    ekle(on, yKutu(0.14, 0.24, 2.36, 0.06), mats.sari, s * PX, 1.66, TZ);
    ekle(on, new THREE.CylinderGeometry(0.2, 0.2, 0.12, 16).rotateZ(Math.PI / 2), mats.koyu, s * (PX + 0.06), TY, TZ); // titreşim motoru kapağı
    ekle(on, yKutu(0.14, 0.42, 0.9, 0.06), mats.sari, s * PX, 1.5, 0.75, 0.25);               // çatal kolu (mafsala iner)
  }
  ekle(on, yKutu(2.68, 0.3, 0.34, 0.06), mats.sari, 0, 1.62, TZ + 0.98);                       // ön kiriş
  ekle(on, yKutu(2.68, 0.34, 0.5, 0.06), mats.sari, 0, 1.68, 0.42);                            // arka kiriş
  ekle(on, yKutu(0.85, 0.62, 0.9, 0.08), mats.sari, 0, 1.2, 0.05);                             // mafsal boynu
  for (const z of [TZ + RT + 0.2, TZ - RT - 0.2]) ekle(on, yKutu(TW, 0.07, 0.12, 0.02), mats.koyu, 0, 0.5, z); // sıyırıcı çubuklar
  for (const s of [-1, 1]) ekle(on, new THREE.BoxGeometry(0.22, 0.14, 0.08), mats.lamba, s * 1.05, 1.66, TZ + 1.16, 0, 0, 0, false); // ön farlar
  ekle(on, new THREE.CylinderGeometry(0.14, 0.14, 0.9, 14), mats.celik, 0, 0.95, -0.05);       // mafsal pimi

  // ---- arka şasi: motor, karşı ağırlık, çamurluklar, lastikler
  ekle(arka, yKutu(1.1, 0.6, 3.3, 0.08), mats.koyu, 0, 0.98, -2.05);                           // şasi kirişi
  ekle(arka, yKutu(1.22, 0.98, 2.05, 0.18), mats.sari, 0, 1.6, -2.75);                         // motor kaputu (lastikler arasında)
  ekle(arka, yKutu(1.28, 0.16, 2.1, 0.07), mats.sari, 0, 2.12, -2.75);                         // kaput kapağı
  for (let i = 0; i < 6; i++) ekle(arka, new THREE.BoxGeometry(1.0, 0.03, 0.06), mats.koyu, 0, 2.21, -3.4 + i * 0.2, 0, 0, 0, false); // ızgara
  ekle(arka, yKutu(2.1, 0.95, 0.42, 0.16), mats.sari, 0, 1.22, -3.98);                         // karşı ağırlık
  for (const s of [-1, 1]) ekle(arka, new THREE.BoxGeometry(0.28, 0.12, 0.05), mats.stop, s * 0.78, 1.5, -4.2, 0, 0, 0, false); // stop
  ekle(arka, new THREE.CylinderGeometry(0.07, 0.08, 0.85, 12), mats.koyu, 0.42, 2.55, -3.3);   // egzoz
  ekle(arka, new THREE.CylinderGeometry(0.12, 0.12, 0.3, 12), mats.koyu, -0.42, 2.32, -3.1);   // hava filtresi
  for (const s of [-1, 1]) {
    ekle(arka, yKutu(0.78, 0.08, 1.9, 0.03), mats.sari, s * IZ, 1.66, LZ);                      // çamurluk
    ekle(arka, yKutu(0.08, 0.3, 1.9, 0.03), mats.sari, s * (IZ + 0.36), 1.52, LZ);
  }
  ekle(arka, new THREE.CylinderGeometry(0.15, 0.15, IZ * 2 - 0.4, 12).rotateZ(Math.PI / 2), mats.koyu, 0, RL, LZ); // dingil
  const lastikSol = lastikKur(mats, RL, LW, -1), lastikSag = lastikKur(mats, RL, LW, 1);
  lastikSol.position.set(-IZ, RL, LZ); lastikSag.position.set(IZ, RL, LZ);
  arka.add(lastikSol, lastikSag);

  // ---- kabin (mafsalın arkasında, platform üstünde)
  const kab = new THREE.Group(); kab.position.set(0, 1.42, -1.05); arka.add(kab);
  ekle(arka, yKutu(1.9, 0.18, 1.5, 0.05), mats.koyu, 0, 1.33, -1.05);                          // platform
  for (const s of [-1, 1]) ekle(arka, new THREE.BoxGeometry(0.42, 0.04, 0.22), mats.koyu, s * 1.0, 0.75, -0.8, 0, 0, 0, false); // basamak
  ekle(kab, yKutu(1.5, 0.2, 1.55, 0.05), mats.koyu, 0, 0, 0);                                  // kabin tabanı
  for (const [x, z] of [[-0.72, 0.72], [0.72, 0.72], [-0.72, -0.72], [0.72, -0.72]]) ekle(kab, yKutu(0.08, 1.85, 0.08, 0.03), mats.koyu, x, 0.98, z);
  ekle(kab, yKutu(1.68, 0.14, 1.75, 0.06), mats.sari, 0, 1.92, 0);                             // tavan
  ekle(kab, new THREE.BoxGeometry(1.4, 1.62, 0.02), mats.cam, 0, 0.98, 0.74, -0.06, 0, 0, false);
  ekle(kab, new THREE.BoxGeometry(1.4, 1.5, 0.02), mats.cam, 0, 0.98, -0.74, 0, 0, 0, false);
  for (const s of [-1, 1]) ekle(kab, new THREE.BoxGeometry(0.02, 1.5, 1.38), mats.cam, s * 0.74, 0.98, 0, 0, 0, 0, false);
  ekle(kab, yKutu(0.5, 0.14, 0.5, 0.05), mats.ic, 0, 0.42, -0.2);                              // koltuk
  ekle(kab, yKutu(0.5, 0.62, 0.12, 0.05), mats.ic, 0, 0.78, -0.46, -0.12);
  ekle(kab, yKutu(1.1, 0.32, 0.28, 0.06), mats.ic, 0, 0.62, 0.52, -0.35);                      // gösterge
  ekle(kab, new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), mats.koyu, 0, 0.72, 0.36, -0.7, 0, 0, false);
  const direksiyon = ekle(kab, new THREE.TorusGeometry(0.17, 0.02, 6, 18), mats.koyu, 0, 0.92, 0.26, -0.75, 0, 0, false);
  for (const s of [-1, 1]) ekle(kab, new THREE.BoxGeometry(0.05, 0.2, 0.12), mats.koyu, s * 0.92, 1.45, 0.62, 0, 0, 0, false); // ayna
  const tepeLamba = ekle(kab, new THREE.CylinderGeometry(0.09, 0.11, 0.16, 10), mats.turuncu, 0.5, 2.07, -0.55, 0, 0, 0, false);
  const operator = new THREE.Group(); operator.position.set(0, 0.5, -0.2); kab.add(operator);
  ekle(operator, yKutu(0.38, 0.5, 0.22, 0.06), new THREE.MeshStandardMaterial({ color: '#e8641e', roughness: 0.8 }), 0, 0.42, 0);
  ekle(operator, new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshStandardMaterial({ color: '#c99a76', roughness: 0.7 }), 0, 0.82, 0.02);
  ekle(operator, new THREE.SphereGeometry(0.125, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f5f5f0', roughness: 0.5 }), 0, 0.86, 0.02);
  for (const s of [-1, 1]) ekle(operator, yKutu(0.12, 0.12, 0.42, 0.04), new THREE.MeshStandardMaterial({ color: '#2b3d55', roughness: 0.85 }), s * 0.1, 0.12, 0.2);

  // durağan parçaları malzemeye göre birleştir; hareketli/başvurulan parçalar korunur
  const korunan = new Set([tepeLamba, direksiyon]);
  for (const ust of [arka, kab, on, tambur, lastikSol, lastikSag]) { // tambur ve lastikler kendi içinde (dönen gruplar)
    const gruplar = new Map();
    for (const c of [...ust.children]) if (c.isMesh && !korunan.has(c)) { if (!gruplar.has(c.material)) gruplar.set(c.material, []); gruplar.get(c.material).push(c); }
    for (const [mat, liste] of gruplar) {
      if (liste.length < 2) continue;
      const geo = birlestir(liste.map((c) => { c.updateMatrix(); return { geo: c.geometry, m4: c.matrix.clone() }; }));
      liste.forEach((c) => ust.remove(c));
      ekle(ust, geo, mat, 0, 0, 0, 0, 0, 0, liste.some((c) => c.castShadow));
    }
  }

  const acilar = { kirma: 0 };
  let tamburAci = 0, lastikAci = 0, titZaman = 0, titGuc = 0;
  function uygula() {
    on.rotation.y = acilar.kirma;
    tambur.rotation.x = tamburAci;
    lastikSol.rotation.x = lastikSag.rotation.x = lastikAci;
    tambur.position.y = TY + Math.sin(titZaman * 95) * 0.006 * titGuc; // titreşim: tambur hafifçe sarsılır
    direksiyon.rotation.z = -acilar.kirma * 4;
  }
  uygula();

  return {
    grup, on, arka, tambur, operator, acilar, uygula, tepeLamba, mats,
    ogeler: { TAMBUR_Z: TZ, TAMBUR_R: RT + AY, TAMBUR_EN: TW, LASTIK_Z: LZ, LASTIK_R: RL, IZ },
    // dOn: tambur açısı artışı (rad), dArka: lastik açısı artışı (rad); ileri sürüşte ikisi de +
    tekerDondur(dOn, dArka = dOn) { tamburAci += dOn; lastikAci += dArka; },
    // titreşim aç/kapat (her karede çağrılır): tambur sarsılır
    titresim(acik, dt) { titZaman += dt; titGuc += ((acik ? 1 : 0) - titGuc) * Math.min(1, dt * 6); },
    get titresimGuc() { return titGuc; },
    tamburDunya(v) { return v.set(0, 0, 0).applyMatrix4(tambur.matrixWorld); },     // tambur ekseninin ortası (dünya)
    onYon(v) { return v.set(0, 0, 1).transformDirection(on.matrixWorld); },          // ön çatalın ileri yönü (dünya)
    kabinGoz(v) { return v.set(0, 1.3, -0.15).applyMatrix4(kab.matrixWorld); },
    egzozDunya(v) { return v.set(0.42, 3.0, -3.3).applyMatrix4(arka.matrixWorld); },
  };
}

// Tamburun bastığı şerit: (x, z) tambur ortası, (yonX, yonZ) ilerleme yönü, en tambur eni, dt saniye.
// Sıkıştırır (ezik → 1), tümsekleri komşu ortalamasına düzler, gevşek toprağı oturtur, çimi ezer ve iz dokusuna
// dünyaya sabit keçi ayağı deseni basar. Yeni sıkışan alan (m²) döner.
export function silindirSikistir(kazi, x, z, yonX, yonZ, en = 2.13, dt = 1 / 60) {
  if (!kazi?.icinde(x, z, 1)) return 0;
  const L = Math.hypot(yonX, yonZ) || 1, fx = yonX / L, fz = yonZ / L, BOY = 0.55, YAN = en / 2;
  const r = Math.hypot(BOY, YAN) + kazi.adim;
  const i0 = Math.max(1, Math.floor((x - r - kazi.x0) / kazi.adim)), i1 = Math.min(kazi.nx - 2, Math.ceil((x + r - kazi.x0) / kazi.adim));
  const j0 = Math.max(1, Math.floor((z - r - kazi.z0) / kazi.adim)), j1 = Math.min(kazi.nz - 2, Math.ceil((z + r - kazi.z0) / kazi.adim));
  if (i1 < i0 || j1 < j0) return 0;
  const n = kazi.nx, A = kazi.adim * kazi.adim, H = kazi.h;
  const k1 = Math.min(1, dt * 5), sik = Math.min(1, dt * 4);
  // önce hedef yükseklikler (3×3 ortalama, sıralama etkisi olmasın), sonra yaz
  const hedef = [];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const wx = kazi.x0 + i * kazi.adim - x, wz = kazi.z0 + j * kazi.adim - z, boy = wx * fx + wz * fz, yan = -wx * fz + wz * fx;
    if (Math.abs(boy) > BOY || Math.abs(yan) > YAN) continue;
    const k = j * n + i;
    if (kazi.sabit[k]) continue;
    let t = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) t += H[k + b * n + a];
    hedef.push(k, t / 9);
  }
  let yeni = 0;
  for (let q = 0; q < hedef.length; q += 2) {
    const k = hedef[q];
    H[k] += (hedef[q + 1] - H[k]) * k1;
    if (kazi.yigin[k] > 0) { const d = Math.min(kazi.yigin[k], dt * 0.06); H[k] -= d; kazi.yigin[k] -= d; } // gevşek toprak oturur
    const once = kazi.ezik[k];
    kazi.ezik[k] = Math.min(1, once + sik);
    yeni += (kazi.ezik[k] - once) * A;
    if (kazi.cim[k] > 0) { kazi.cim[k] *= 1 - Math.min(1, dt * 3); kazi._cimIz = (kazi._cimIz || 0) + 1; }
  }
  if (!hedef.length) return 0;
  if ((kazi._cimIz || 0) > 40) { kazi._cimIz = 0; kazi.cimSurum++; }
  kazi._yaz(i0 - 1, j0 - 1, i1 + 1, j1 + 1);
  // iz dokusu: önceki tekerlek izlerini ezip yerine keçi ayağı çukurları (dünyaya sabit ızgara)
  if (kazi.izVeri) {
    const IP = kazi.izPx, pr = Math.ceil((Math.max(YAN, BOY) + 0.2) / IP), cx = (x - kazi.x0) / IP, cz = (z - kazi.z0) / IP;
    const fr = (v) => v - Math.floor(v);
    for (let py = Math.max(0, Math.floor(cz - pr)); py <= Math.min(kazi.izH - 1, Math.ceil(cz + pr)); py++)
      for (let px = Math.max(0, Math.floor(cx - pr)); px <= Math.min(kazi.izW - 1, Math.ceil(cx + pr)); px++) {
        const wx = (px - cx) * IP, wz = (py - cz) * IP, boy = wx * fx + wz * fz, yan = -wx * fz + wz * fx;
        if (Math.abs(boy) > BOY || Math.abs(yan) > YAN) continue;
        const ub = x * fx + z * fz + boy, uy = -x * fz + z * fx + yan, sira = Math.floor(uy / 0.3);
        const ayak = fr(ub / 0.31 + (sira & 1) * 0.5) < 0.36 && fr(uy / 0.3) < 0.42;
        kazi.izVeri[py * kazi.izW + px] = ayak ? 235 : 40;
      }
    kazi.izKirli = true;
  }
  return yeni;
}
