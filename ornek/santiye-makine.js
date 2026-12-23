// Şantiyenin kepçesi, dozeri ve damperli kamyonu (kodla, marka/logo yok). Her makine: gövde tek çizim (makine-orgu.js,
// iskeletli), iki palet, cam, operatör ve toprak ayrı. Arayüz santiye.js'in eski işlevleriyle aynıdır; kipler/santiye.js kullanır.
// Eksenler: +Z ileri, +X sol. Kepçe 20 t, dozer 18 t, kamyon 3 dingilli sınıfı ölçülerindedir.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { Orgu, yuzey, yuvar, serit, egri, yayNokta, makineBoya, makineCam, govdeAgi, duzAg, pistonKur, operatorKur } from './makine-orgu.js';

const Y = {
  sari: yuzey('#e2a112', 0.42, 0, 0.36), koyu: yuzey('#2a2c30', 0.62, 0.1, 0.34), siyah: yuzey('#17181a', 0.72, 0, 0.2), gri: yuzey('#43474d', 0.55, 0.2, 0.34),
  celik: yuzey('#767a80', 0.42, 0.8, 0.3), palet: yuzey('#4c4b4a', 0.55, 0.65, 0.62), asinmis: yuzey('#a8abb0', 0.3, 0.95, 0.12), krom: yuzey('#e3e7ec', 0.13, 1, 0.02),
  lastik: yuzey('#1b1b1d', 0.93, 0, 0.42), jant: yuzey('#c9ccd0', 0.36, 0.35, 0.34), turuncu: yuzey('#cf5a14', 0.34, 0, 0.26), koltuk: yuzey('#222428', 0.92, 0, 0.05), ic: yuzey('#3b3e43', 0.8, 0, 0.05),
  lamba: yuzey('#fff3cf', 0.2, 0, 0, 1), stop: yuzey('#c4241a', 0.3, 0, 0, 1), tepe: yuzey('#ff8a12', 0.3, 0, 0, 1), sinyal: yuzey('#ff9d2a', 0.3, 0, 0), ekran: yuzey('#2f8aa0', 0.3, 0, 0, 1),
  kova: yuzey('#55585d', 0.5, 0.35, 0.5), beyaz: yuzey('#e6e3da', 0.5, 0, 0.2), kirmizi: yuzey('#c2281d', 0.5, 0, 0.2), ayna: yuzey('#aeb8c2', 0.06, 1, 0),
};
const malz = (tur, renk, ek) => (AYAR.malzeme ? AYAR.malzeme(tur, { color: renk, ...ek }, THREE) : new THREE.MeshLambertMaterial({ color: renk }));
const PI = Math.PI;

// ---- ortak parçalar ----
function izgara(o, en, boy, adet, t, yuz = Y.siyah) { // panjurlu hava ızgarası (X-Y düzleminde, +Z'ye bakar)
  o.yer(t, () => {
    o.kutu(yuz, en, boy, 0.02); const a = boy / adet;
    for (let i = 0; i < adet; i++) o.kutu(Y.koyu, en - 0.03, a * 0.42, 0.03, [0, -boy / 2 + a * (i + 0.5), 0.014, 0.5], { pah: 0 });
  });
}
function lambaKoy(o, t, w = 0.16, h = 0.1) { o.yer(t, () => { o.kutu(Y.siyah, w, h, 0.07, null, { pah: 0.012 }); o.kutu(Y.lamba, w * 0.8, h * 0.72, 0.012, [0, 0, 0.037]); }); }
function tepeLambasi(o, x, y, z) { o.dikey(Y.siyah, 0.085, 0.05, 12, x, y, z); o.dikey(Y.tepe, 0.07, 0.13, 12, x, y + 0.085, z, { r2: 0.058, pah: 0.02 }); }
function uyariSeridi(o, en, boy, t) { // kırmızı-beyaz eğik şerit (+Z'ye bakar)
  o.yer(t, () => {
    o.kutu(Y.beyaz, en, boy, 0.012, null, { pah: 0 }); const a = boy * 0.9, n = Math.max(2, Math.round(en / (a * 1.9))), d = en / n;
    for (let i = 0; i < n; i++) o.profilZ(Y.kirmizi, [[-en / 2 + d * i + 0.004, -boy / 2 + 0.002], [-en / 2 + d * (i + 0.5), -boy / 2 + 0.002], [-en / 2 + d * i + d - 0.004, boy / 2 - 0.002], [-en / 2 + d * (i + 0.5), boy / 2 - 0.002]].map(([x, y]) => [-x, y]), 0.006, [0, 0, 0.008], { pah: 0 });
  });
}
function basamak(o, x, y, z, en = 0.34, yon = 0) { o.yer([x, y, z, 0, yon, 0], () => { o.kutu(Y.koyu, en, 0.03, 0.2, null, { pah: 0.006 }); for (let i = 0; i < 4; i++) o.kutu(Y.celik, en * 0.9, 0.012, 0.012, [0, 0.02, -0.07 + i * 0.047]); }); }
function tutamak(o, noktalar, yuz = Y.koyu, r = 0.017) { o.boru(yuz, noktalar, r, 6, noktalar.length * 3, true); }
function koltukKoy(o, x, y, z, { konsol = true } = {}) {
  o.yer([x, y, z], () => {
    o.kutu(Y.ic, 0.4, 0.24, 0.42, [0, -0.16, 0]); o.kutu(Y.koltuk, 0.5, 0.13, 0.52, [0, 0, 0.03, -0.05], { pah: 0.04 });
    o.kutu(Y.koltuk, 0.48, 0.66, 0.13, [0, 0.36, -0.25, -0.13], { pah: 0.045 }); o.kutu(Y.koltuk, 0.27, 0.18, 0.1, [0, 0.79, -0.31, -0.13], { pah: 0.035 });
    if (konsol) for (const s of [1, -1]) {
      o.kutu(Y.ic, 0.15, 0.16, 0.56, [s * 0.36, 0.12, 0.08], { pah: 0.03 });
      o.dikey(Y.siyah, 0.045, 0.06, 8, s * 0.36, 0.22, 0.3, { r2: 0.022 }); o.dikey(Y.siyah, 0.012, 0.12, 6, s * 0.36, 0.29, 0.31); o.kutu(Y.siyah, 0.042, 0.11, 0.05, [s * 0.36, 0.39, 0.325, 0.15], { pah: 0.014 });
    }
  });
}

// Palet takımı: gövdeye bağlı çerçeve + makaralar (kemik), dönen cer dişlisi (kemik), akan pabuçlar (tek örneklenmiş ağ)
let pabucGeo = null;
function pabucGeometrisi() {
  if (pabucGeo) return pabucGeo;
  const o = new Orgu();
  // üç tırnaklı pabuç kesiti; +Y dışarı (yere basan yüz)
  o.profil(Y.palet, [[-0.094, -0.014], [0.094, -0.014], [0.098, 0.012], [0.09, 0.05], [0.074, 0.05], [0.064, 0.012], [0.01, 0.01], [0.008, 0.044], [-0.008, 0.044], [-0.01, 0.01], [-0.064, 0.012], [-0.072, 0.05], [-0.088, 0.05], [-0.092, 0.012]], 1, null, { pah: 0 });
  for (const s of [1, -1]) o.kutu(Y.koyu, 0.05, 0.075, 0.17, [s * 0.14, -0.048, 0.01], { pah: 0 });
  return (pabucGeo = o.geometri());
}
function paletKur(o, kok, kemikler, sx, { uzunluk, yukseklik, en, makara = 7, tasiyici = 2, yuz = Y.sari }) {
  const g = new THREE.Group(); g.position.set(sx, 0, 0); kok.add(g);
  const dis = Math.sign(sx), r = yukseklik * 0.46, ym = r + 0.05, yarim = uzunluk * 0.5 - r, R = r + 0.03, ri = r - 0.055;
  const cer = new THREE.Object3D(); cer.position.set(0, ym, -yarim); g.add(cer);
  const kg = kemikler.push(g) - 1, kc = kemikler.push(cer) - 1;
  // çerçeve: yandan bakınca iki ucu daralan kiriş, dış yüzünde kapak ve basamak
  o.kemik = kg;
  o.profil(yuz, yuvar([[-yarim * 0.72, ym - 0.13], [yarim * 0.7, ym - 0.13], [yarim * 0.98, ym - 0.06], [yarim * 0.98, ym + 0.06], [yarim * 0.68, ym + 0.15], [-yarim * 0.62, ym + 0.15], [-yarim * 0.78, ym + 0.05]], 0.05), en * 0.56);
  o.profil(Y.koyu, yuvar([[-yarim * 0.7, 0.13], [yarim * 0.72, 0.13], [yarim * 0.66, 0.3], [-yarim * 0.64, 0.3]], 0.03), en * 0.66, null, { pah: 0.012 });
  o.kutu(Y.koyu, 0.03, 0.12, 0.72, [dis * en * 0.3, ym + 0.02, yarim * 0.12]); o.kutu(Y.celik, 0.02, 0.05, 0.62, [dis * en * 0.315, ym + 0.02, yarim * 0.12]);
  // avara kasnağı (ön) ve makaralar: dönel simetrik, döndürmeye gerek yok
  o.torna(Y.palet, [[-0.13, 0], [-0.13, 0.12], [-0.09, 0.13], [-0.09, ri * 0.72], [-0.13, ri * 0.78], [-0.13, ri - 0.03], [-0.06, ri - 0.03], [-0.045, ri + 0.012], [0.045, ri + 0.012], [0.06, ri - 0.03], [0.13, ri - 0.03], [0.13, ri * 0.78], [0.09, ri * 0.72], [0.09, 0.13], [0.13, 0.12], [0.13, 0]], 24, [0, ym, yarim]);
  o.silindir(Y.koyu, 0.1, en * 0.62, 12, [0, ym, yarim]);
  for (let i = 0; i < makara; i++) { const z = -yarim * 0.8 + (i / (makara - 1)) * yarim * 1.6; o.torna(Y.palet, [[-0.2, 0], [-0.2, 0.06], [-0.18, 0.115], [-0.13, 0.115], [-0.12, 0.09], [0.12, 0.09], [0.13, 0.115], [0.18, 0.115], [0.2, 0.06], [0.2, 0]], 12, [0, 0.165, z]); }
  for (let i = 0; i < tasiyici; i++) { const z = yarim * (tasiyici === 1 ? 0 : -0.4 + 0.8 * i / (tasiyici - 1)); o.silindir(Y.palet, 0.075, en * 0.52, 12, [0, ym + ri - 0.07, z]); o.kutu(Y.koyu, 0.1, 0.16, 0.1, [-dis * 0.02, ym + ri - 0.2, z]); }
  // cer dişlisi: jant, boşluklar, cıvata halkası, 19 diş
  o.kemik = kc;
  o.torna(yuz, [[-0.09, 0], [-0.09, 0.2], [-0.035, ri * 0.6], [-0.035, ri - 0.06, Y.palet], [0.035, ri - 0.06, Y.palet], [0.035, ri * 0.6], [0.09, 0.2], [0.16 * dis + 0.02, 0.17], [0.16 * dis + 0.02, 0]].map((q, i, L) => (i > 6 ? [Math.max(0.1, en * 0.28), q[1]] : q)), 24, null, { yum: 0.8 });
  for (let i = 0; i < 19; i++) { const a = i / 19 * PI * 2; o.kutu(Y.palet, 0.066, 0.075, 0.06, [0, Math.cos(a) * (ri - 0.03), Math.sin(a) * (ri - 0.03), a], { pah: 0, bic: (x, y, z) => [0, 0, y > 0 ? -z * 0.014 : 0] }); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; o.silindir(Y.celik, 0.016, 0.03, 6, [dis * 0.075, Math.cos(a) * 0.25, Math.sin(a) * 0.25], { pah: 0 }); }
  o.kemik = kg; o.silindir(Y.koyu, r * 0.42, en * 0.3, 16, [-dis * en * 0.2, ym, -yarim]);
  // pabuçlar
  const duz = yarim * 2, yay = PI * R, CEVRE = 2 * duz + 2 * yay, adet = Math.round(CEVRE / 0.203);
  const im = new THREE.InstancedMesh(pabucGeometrisi(), makineBoya('ornek'), adet); im.name = 'palet'; im.castShadow = im.receiveShadow = true;
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(im);
  im.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, ym, 0), uzunluk * 0.62);
  const d = new THREE.Object3D(); d.scale.set(en, 1, CEVRE / adet / 0.203); let kay = 0;
  const diz = () => {
    for (let i = 0; i < adet; i++) {
      let u = (((i / adet) * CEVRE + kay) % CEVRE + CEVRE) % CEVRE;
      if (u < duz) { d.position.set(0, ym + R, -yarim + u); d.rotation.x = 0; }
      else if ((u -= duz) < yay) { const a = u / R; d.position.set(0, ym + Math.cos(a) * R, yarim + Math.sin(a) * R); d.rotation.x = a; }
      else if ((u -= yay) < duz) { d.position.set(0, ym - R, yarim - u); d.rotation.x = PI; }
      else { u -= duz; const a = u / R; d.position.set(0, ym - Math.cos(a) * R, -yarim - Math.sin(a) * R); d.rotation.x = PI + a; }
      d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  };
  diz();
  g.userData.ilerlet = (m) => { if (!m) return; kay = (kay + m) % CEVRE; diz(); cer.rotation.x += m / R; }; // m: paletin makineye göre ilerlemesi (metre)
  return g;
}

// Toprak yığını: bozuk yüzeyli kümbet (kova ve bıçak önü)
function toprakYigini(renk, rx, ry, rz, tohum) {
  const g = new THREE.SphereGeometry(1, AYAR.mobil ? 20 : 34, AYAR.mobil ? 12 : 20), p = g.attributes.position, v = new THREE.Vector3();
  const n = (a, b, c) => Math.sin(a * 5.1 + tohum) * Math.sin(b * 6.3 + tohum * 2) * Math.sin(c * 5.7 + tohum * 3) * 0.2 + Math.sin(a * 13 + b * 11 + tohum) * Math.sin(c * 14 - b * 9) * 0.05 + Math.sin(a * 27 - c * 23 + tohum) * Math.sin(b * 25 + a * 19) * 0.018;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const k = 1 + n(v.x, v.y, v.z); p.setXYZ(i, v.x * k * rx, v.y * k * ry, v.z * k * rz); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, malz('arazi', renk, { roughness: 0.95 })); m.castShadow = m.receiveShadow = true;
  return m;
}

// ============================================================ 1) Paletli ekskavatör ============================================================
const KOVA_GORUNUR = (a) => 0.95 + 1.2 * a; // kova silindiri dört çubuklu bağlantıyla kovayı eklem açısından daha çok döndürür
export function kepceOlustur() {
  Orgu.sade = !!AYAR.mobil;
  const grup = new THREE.Group(); grup.name = 'kepce'; grup.rotation.order = 'YXZ';
  const kemikler = [grup], o = new Orgu({ yerKiri: true });
  const kabinGrup = new THREE.Group(); kabinGrup.position.set(0, 1.02, 0); grup.add(kabinGrup);
  const bom = new THREE.Group(); bom.position.set(-0.28, 0.98, 1.05); kabinGrup.add(bom);
  const arm = new THREE.Group(); arm.position.set(0, 2.08, 4.68); bom.add(arm);
  const kova = new THREE.Group(); kova.position.set(0, -2.76, 0.42); arm.add(kova);
  const KAB = kemikler.push(kabinGrup) - 1, BOM = kemikler.push(bom) - 1, ARM = kemikler.push(arm) - 1, KOVA = kemikler.push(kova) - 1;

  // ---- alt yürüyüş takımı ----
  const paletler = [-1.28, 1.28].map((sx) => paletKur(o, grup, kemikler, sx, { uzunluk: 4.45, yukseklik: 0.8, en: 0.62 }));
  o.kemik = 0;
  o.profilZ(Y.sari, yuvar([[-0.72, 0.4], [0.72, 0.4], [0.86, 0.56], [0.62, 0.74], [-0.62, 0.74], [-0.86, 0.56]], 0.05), 1.5, [0, 0, 0]);
  for (const sx of [1, -1]) for (const sz of [1, -1]) o.alti(Y.sari, [[sx * 0.55, 0.42, sz * 0.35], [sx * 1.08, 0.36, sz * 0.85], [sx * 0.55, 0.72, sz * 0.35], [sx * 1.08, 0.58, sz * 0.85], [sx * 0.4, 0.42, sz * 0.72], [sx * 1.08, 0.36, sz * 1.25], [sx * 0.4, 0.72, sz * 0.72], [sx * 1.08, 0.58, sz * 1.25]], 0.025);
  o.dikey(Y.palet, 0.74, 0.1, 32, 0, 0.8, 0); o.dikey(Y.siyah, 0.7, 0.14, 28, 0, 0.92, 0);
  for (const s of [1, -1]) basamak(o, s * 1.66, 0.52, 0.3, 0.12);

  // ---- üst yapı ----
  o.kemik = KAB;
  o.profil(Y.koyu, yuvar([[-2.1, 0.02], [1.2, 0.02], [1.46, 0.1], [1.46, 0.24], [-2.1, 0.24]], 0.03), 2.5);
  // karşı ağırlık: üstten bakınca yuvarlak arkalı döküm
  const agir = (d) => yuvar([[-1.28 + d, -1.72], [1.28 - d, -1.72], [1.28 - d, -2.2, 0.1], [0.98 - d, -2.68 + d, 0.42], [-0.98 + d, -2.68 + d, 0.42], [-1.28 + d, -2.2, 0.1]], 0.04, 5);
  o.profilY(Y.koyu, agir(0), 0.86, [0, 0.55, 0], { pah: 0.05, yum: 0.6 }); o.profilY(Y.koyu, agir(0.05), 0.2, [0, 1.07, 0], { pah: 0.06, yum: 0.6 });
  uyariSeridi(o, 1.5, 0.17, [0, 0.42, -2.688, 0, PI, 0]);
  for (const s of [1, -1]) { o.dikey(Y.celik, 0.05, 0.05, 10, s * 0.55, 1.19, -2.2); o.kutu(Y.stop, 0.16, 0.07, 0.02, [s * 0.98, 0.78, -2.5, 0, s * 0.62 + PI, 0]); }
  // motor bölmesi: üst kenarları yuvarlak gövde + kabaran kaput
  o.profilZ(Y.sari, yuvar([[-1.25, 0.24, 0.02], [1.25, 0.24, 0.02], [1.25, 1.16, 0.16], [-1.25, 1.16, 0.16]], 0.1, 4), 1.36, [0, 0, -1.04]);
  o.profilZ(Y.sari, yuvar([[-0.98, 1.12, 0.01], [0.5, 1.12, 0.01], [0.42, 1.4, 0.12], [-0.9, 1.4, 0.12]], 0.1, 4), 1.24, [0, 0, -1.06]);
  izgara(o, 0.86, 0.42, 9, [-0.24, 1.402, -1.06, -PI / 2, 0, 0]);
  izgara(o, 1.05, 0.56, 10, [1.252, 0.68, -1.02, 0, PI / 2, 0]); izgara(o, 0.62, 0.5, 9, [-1.252, 0.7, -1.32, 0, -PI / 2, 0]);
  for (const z of [-0.42, -0.95, -1.7]) for (const s of [1, -1]) o.kutu(Y.siyah, 0.006, 0.84, 0.014, [s * 1.251, 0.68, z]);
  o.kutu(Y.siyah, 0.02, 0.05, 0.12, [-1.258, 0.62, -0.62]); o.kutu(Y.siyah, 0.02, 0.05, 0.12, [1.258, 0.5, -0.46]);
  // sağ ön: yakıt + yağ deposu, basamaklı alet dolabı
  o.profil(Y.sari, yuvar([[-0.36, 0.24, 0.02], [0.52, 0.24, 0.02], [0.52, 1.08], [-0.36, 1.16]], 0.07, 4), 0.78, [-0.86, 0, 0]);
  o.profil(Y.sari, yuvar([[0.54, 0.24, 0.02], [1.38, 0.24, 0.02], [1.38, 0.52], [0.98, 0.56], [0.94, 0.82], [0.54, 0.86]], 0.05, 3), 0.7, [-0.9, 0, 0]);
  for (const [y, z] of [[0.55, 1.18], [0.86, 0.74], [1.13, 0.2]]) { o.kutu(Y.koyu, 0.5, 0.012, 0.28, [-0.9, y + 0.006, z]); for (let i = 0; i < 5; i++) o.kutu(Y.celik, 0.46, 0.01, 0.014, [-0.9, y + 0.018, z - 0.11 + i * 0.055]); }
  o.dikey(Y.siyah, 0.06, 0.05, 12, -1.05, 1.17, -0.1); o.dikey(Y.celik, 0.045, 0.05, 10, -0.66, 1.17, -0.12);
  tutamak(o, [[-1.2, 0.5, 1.3], [-1.2, 1.35, 1.3], [-1.2, 1.35, 0.95], [-1.2, 1.68, 0.5], [-1.2, 1.68, -0.6], [-1.2, 1.16, -0.75]], Y.koyu, 0.02); tutamak(o, [[-1.2, 1.1, 0.3], [-1.2, 1.68, 0.3]], Y.koyu, 0.02);
  tutamak(o, [[1.16, 1.16, -0.45], [1.16, 1.5, -0.45], [1.16, 1.5, -1.62], [1.16, 1.14, -1.62]], Y.koyu, 0.018); tutamak(o, [[1.16, 1.14, -1.04], [1.16, 1.5, -1.04]], Y.koyu, 0.018);
  // egzoz ve hava filtresi
  o.dikey(Y.siyah, 0.115, 0.46, 14, -0.62, 1.6, -1.42, { pah: 0.03 }); o.boru(Y.celik, [[-0.62, 1.8, -1.42], [-0.62, 2.05, -1.42], [-0.62, 2.18, -1.48], [-0.62, 2.24, -1.62]], 0.055, 10, 10);
  o.dikey(Y.siyah, 0.055, 0.3, 10, 0.16, 1.5, -1.42); o.dikey(Y.siyah, 0.13, 0.12, 14, 0.16, 1.7, -1.42, { r2: 0.1, pah: 0.03 });
  // bom ayağı kulakları
  for (const s of [1, -1]) o.profil(Y.sari, yuvar([[0.1, 0.22, 0], [1.5, 0.22, 0], [1.42, 0.62], [1.22, 1.14, 0.14], [0.92, 1.16, 0.14], [0.42, 0.6]], 0.08), 0.07, [-0.28 + s * 0.31, 0, 0]);
  o.silindir(Y.celik, 0.075, 0.74, 14, [-0.28, 0.98, 1.05]); o.silindir(Y.celik, 0.06, 1.02, 12, [-0.28, 0.4, 1.4]);

  // ---- kabin ----
  const kx = 0.76, ke = 0.98, kyan = yuvar([[-0.3, 0.26, 0.04], [1.36, 0.26, 0.06], [1.46, 0.62, 0.08], [1.42, 1.12, 0.1], [1.2, 2.12, 0.1], [1.06, 2.26, 0.1], [-0.2, 2.26, 0.12], [-0.32, 2.1, 0.06]], 0.06);
  for (const s of [1, -1]) o.profil(Y.koyu, kyan, 0.055, [kx + s * (ke / 2 - 0.028), 0, 0], { pah: 0.014, delik: [
    yuvar([[-0.2, 1.06], [-0.2, 2.1], [0.1, 2.1], [0.1, 1.06]], 0.05), yuvar([[0.17, 0.98], [0.17, 2.1], [1.08, 2.1], [1.3, 1.1], [1.3, 0.98]], 0.06), ...(s > 0 ? [yuvar([[0.62, 0.42], [0.62, 0.9], [1.32, 0.9], [1.35, 0.64], [1.26, 0.42]], 0.05)] : [])] });
  o.kutu(Y.sari, 0.014, 0.5, 0.42, [kx + ke / 2, 0.64, 0.37], { pah: 0.004 }); o.kutu(Y.siyah, 0.03, 0.035, 0.14, [kx + ke / 2 + 0.01, 0.94, 0.3]);
  o.kutu(Y.sari, 0.014, 0.62, 0.34, [kx + ke / 2, 0.66, -0.06], { pah: 0.004 });
  o.kutu(Y.koyu, ke, 0.1, 1.7, [kx, 0.3, 0.54]); // taban
  o.kutu(Y.koyu, ke - 0.06, 0.8, 0.05, [kx, 0.66, -0.28]); o.kutu(Y.koyu, ke - 0.06, 0.12, 0.05, [kx, 2.16, -0.27]); // arka duvar (üstü cam)
  o.kutu(Y.koyu, ke - 0.06, 0.09, 0.05, [kx, 1.03, 1.43, 0.18]); o.kutu(Y.koyu, ke - 0.06, 0.07, 0.05, [kx, 0.31, 1.38]); o.kutu(Y.koyu, ke - 0.06, 0.08, 0.06, [kx, 2.15, 1.17, 0.21]); // ön cam çıtaları
  o.profil(Y.sari, yuvar([[-0.36, 2.24, 0.02], [1.16, 2.24, 0.02], [1.12, 2.34, 0.05], [0.8, 2.38, 0.2], [-0.28, 2.36, 0.08]], 0.03), ke + 0.05, [kx, 0, 0], { pah: 0.03 });
  o.kutu(Y.siyah, 0.5, 0.03, 0.44, [kx, 2.39, 0.2], { pah: 0.01 });
  for (const s of [1, -1]) lambaKoy(o, [kx + s * 0.36, 2.44, 1.0, 0.12, 0, 0]);
  tepeLambasi(o, kx + 0.28, 2.4, -0.18);
  o.cubuk(Y.siyah, [kx - 0.3, 1.09, 1.45], [kx + 0.06, 1.7, 1.32], 0.012, 0.009, 5); // silecek
  for (const s of [1, -1]) { const x = s > 0 ? kx + ke / 2 : -1.2; tutamak(o, [[x, s > 0 ? 1.95 : 1.35, s > 0 ? 1.18 : 1.3], [x + s * 0.2, s > 0 ? 1.98 : 1.6, s > 0 ? 1.3 : 1.36]], Y.siyah, 0.013); o.kutu(Y.siyah, 0.19, 0.3, 0.05, [x + s * 0.24, s > 0 ? 1.82 : 1.66, s > 0 ? 1.31 : 1.38], { pah: 0.02 }); o.kutu(Y.ayna, 0.16, 0.26, 0.006, [x + s * 0.24, s > 0 ? 1.82 : 1.66, s > 0 ? 1.282 : 1.352]); }
  tutamak(o, [[kx + ke / 2 + 0.02, 0.62, 1.36], [kx + ke / 2 + 0.07, 0.62, 1.38], [kx + ke / 2 + 0.07, 1.25, 1.34], [kx + ke / 2 + 0.02, 1.25, 1.32]], Y.siyah, 0.015);
  // kabin içi
  koltukKoy(o, kx, 0.72, 0.28);
  for (const s of [1, -1]) { o.dikey(Y.siyah, 0.013, 0.44, 6, kx + s * 0.09, 0.62, 1.12); o.kutu(Y.siyah, 0.05, 0.05, 0.05, [kx + s * 0.09, 0.86, 1.12], { pah: 0.014 }); o.kutu(Y.celik, 0.11, 0.02, 0.24, [kx + s * 0.1, 0.42, 1.1, -0.4]); }
  o.kutu(Y.siyah, 0.04, 0.3, 0.04, [kx - 0.38, 1.0, 1.1]); o.kutu(Y.siyah, 0.2, 0.15, 0.03, [kx - 0.35, 1.2, 1.08, -0.2, 0.35, 0], { pah: 0.01 }); o.kutu(Y.ekran, 0.17, 0.12, 0.004, [kx - 0.345, 1.2, 1.062, -0.2, 0.35 + PI, 0]);

  // ---- bom ----
  o.kemik = BOM;
  const bomUst = egri([[-0.16, 0.06], [-0.02, 0.2], [0.5, 0.74], [1.3, 1.46], [1.95, 1.98], [2.5, 2.24], [3.3, 2.36], [4.3, 2.34]], 3), bomAlt = egri([[4.3, 1.86], [3.5, 1.68], [2.85, 1.44], [2.3, 1.08], [1.6, 0.52], [0.8, 0.0], [0.15, -0.2], [-0.12, -0.14]], 3);
  o.profil(Y.sari, [...bomAlt, ...bomUst], 0.44, null, { pah: 0.022, enF: (z) => (z < 0.6 ? 0.5 - z * 0.1 : 0.44) });
  for (const s of [1, -1]) {
    o.profil(Y.sari, yuvar([[3.7, 1.86], [4.35, 1.88], [4.68, 1.88, 0.18], [4.88, 2.0, 0.14], [4.88, 2.2, 0.14], [4.68, 2.3, 0.18], [4.3, 2.3], [3.7, 2.28]], 0.08), 0.05, [s * 0.205, 0, 0], { pah: 0.01 }); // uç yanakları
    o.torna(Y.sari, [[0, 0], [0, 0.16], [0.06, 0.13], [0.06, 0]], 16, [s > 0 ? 0.225 : -0.285, 0, 0]);
    o.torna(Y.celik, [[0, 0], [0, 0.1], [0.05, 0.1], [0.05, 0]], 14, [s > 0 ? 0.225 : -0.275, 2.08, 4.68]);
    o.kutu(Y.sari, 0.02, 0.34, 0.52, [s * 0.226, 1.5, 2.22, 0.5], { pah: 0.006 });
    for (let i = 0; i < 2; i++) o.boru(Y.siyah, egri([[0.35, 0.72 + i * 0.05], [1.2, 1.5 + i * 0.05], [1.95, 2.09 + i * 0.05], [2.6, 2.34 + i * 0.04], [3.3, 2.45 + i * 0.04], [4.1, 2.44 + i * 0.03]], 2).map(([z, y]) => [s * (0.13 - i * 0.05), y, z]), 0.02, 6, 16);
  }
  for (const [z, y, a] of [[0.8, 1.06, 0.72], [1.6, 1.76, 0.6], [2.9, 2.4, 0.15], [3.9, 2.43, 0]]) o.kutu(Y.celik, 0.36, 0.05, 0.05, [0, y, z, -a]);
  o.silindir(Y.celik, 0.07, 0.86, 14, [0, 1.48, 2.22]); // bom silindiri pimi
  for (const s of [1, -1]) o.profil(Y.sari, yuvar([[1.75, 1.8, 0], [2.4, 2.18, 0], [2.24, 2.46, 0.08], [2.06, 2.44, 0.08]], 0.05), 0.04, [s * 0.11, 0, 0], { pah: 0.008 }); // arm silindiri kulağı
  lambaKoy(o, [0.29, 1.42, 1.62, 0.1, 0, 0], 0.15, 0.12); o.kutu(Y.siyah, 0.12, 0.03, 0.03, [0.23, 1.42, 1.58]);

  // ---- arm ----
  o.kemik = ARM;
  o.profil(Y.sari, yuvar([[-0.5, 0.68, 0.1], [-0.46, 0.4, 0.2], [-0.26, -0.3, 0.3], [0.06, -1.5, 0.2], [0.27, -2.7, 0.08], [0.33, -2.89, 0.08], [0.5, -2.9, 0.08], [0.56, -2.74, 0.08], [0.58, -2.1, 0.2], [0.5, -0.7, 0.3], [0.4, 0.1, 0.25], [0.16, 0.42, 0.2], [-0.34, 0.82, 0.08]], 0.08, 4), 0.3, null, { pah: 0.02 });
  o.silindir(Y.celik, 0.1, 0.44, 14); o.silindir(Y.celik, 0.062, 0.42, 12, [0, 0.62, -0.38]); o.silindir(Y.celik, 0.07, 0.5, 14, [0, -2.76, 0.42]); o.silindir(Y.celik, 0.06, 0.56, 12, [0, -2.24, 0.44]);
  for (const s of [1, -1]) { o.profil(Y.sari, yuvar([[0.36, 0.02, 0], [0.44, -0.62, 0], [0.6, -0.42, 0.06], [0.62, -0.2, 0.08], [0.52, -0.1, 0.08]], 0.06), 0.035, [s * 0.1, 0, 0], { pah: 0.007 }); o.boru(Y.siyah, [[s * 0.17, 0.35, -0.3], [s * 0.175, -0.2, 0.0], [s * 0.175, -0.9, 0.2], [s * 0.12, -0.75, 0.56]], 0.017, 6, 12); }
  o.silindir(Y.celik, 0.05, 0.27, 12, [0, -0.28, 0.54]);
  // hortum yayları: bom ucundan arma
  for (const x of [0.06, 0, -0.06]) o.boru(Y.siyah, [[x, 0.26, -0.55], [x, 0.62, -0.72], [x, 0.98, -0.42], [x, 0.7, 0.0], [x, 0.36, 0.2]], 0.019, 6, 14);

  // ---- kova (gerçek ters kepçe kovası: ağzı makineye bakar) ----
  o.kemik = KOVA;
  const sirt = egri([[0.12, -0.2], [0.24, 0.14], [0.36, 0.33], [0.58, 0.42], [0.82, 0.33], [0.98, 0.1], [1.0, -0.2], [0.92, -0.5], [0.8, -0.74]], 3);
  o.profil(Y.kova, serit(sirt, 0.035), 1.26, null, { pah: 0.008 });
  for (const s of [1, -1]) {
    o.profil(Y.kova, sirt, 0.04, [s * 0.62, 0, 0], { pah: 0.008 });
    o.profil(Y.palet, yuvar([[0.62, -0.62, 0.02], [0.84, -0.72, 0.02], [0.94, -0.44, 0.03], [0.8, -0.3, 0.03]], 0.03), 0.045, [s * 0.655, 0, 0], { pah: 0.01 }); // yan kesici
    o.profil(Y.kova, yuvar([[-0.13, -0.08, 0.09], [0.1, -0.26, 0.02], [0.3, 0.1, 0.02], [0.5, 0.38, 0.05], [0.24, 0.5, 0.1], [0.04, 0.47, 0.1], [-0.12, 0.12, 0.1]], 0.05), 0.05, [s * 0.2, 0, 0], { pah: 0.01 }); // kulaklar
    o.silindir(Y.celik, 0.085, 0.05, 12, [s * 0.25, 0, 0]); o.silindir(Y.celik, 0.075, 0.05, 12, [s * 0.25, 0.395, 0.144]);
  }
  o.profil(Y.palet, serit(egri([[0.98, 0.06], [1.02, -0.2], [0.94, -0.52]], 3), 0.05), 0.16, [0.36, 0, 0.012], { pah: 0.008 }); o.profil(Y.palet, serit(egri([[0.98, 0.06], [1.02, -0.2], [0.94, -0.52]], 3), 0.05), 0.16, [-0.36, 0, 0.012], { pah: 0.008 });
  o.profil(Y.palet, [[0.76, -0.8], [0.8, -0.82], [0.95, -0.52], [0.89, -0.5]], 1.33, null, { pah: 0.008 }); // kesici ağız
  for (let i = 0; i < 5; i++) o.yer([(i - 2) * 0.285, -0.79, 0.785, 2.72], () => { // adaptör + diş (uç +Y yönünde)
    o.kutu(Y.palet, 0.1, 0.2, 0.1, [0, 0.02, 0], { pah: 0.016 }); o.kutu(Y.asinmis, 0.088, 0.22, 0.085, [0, 0.2, 0], { pah: 0.012, bic: (x, y, z) => (y > 0 ? [-x * 0.012, 0, -z * 0.034] : null) });
  });

  // ---- hidrolik silindirler + kova bağlantısı ----
  const dugum = (ust, x, y, z) => { const d = new THREE.Object3D(); d.position.set(x, y, z); ust.add(d); return d; };
  const bomSil = pistonKur(kabinGrup, [-0.28, 0.4, 1.4], dugum(bom, 0, 1.48, 2.22));
  const armSil = pistonKur(bom, [0, 2.32, 2.16], dugum(arm, 0, 0.62, -0.38));
  const E = dugum(arm, 0, 0, 0), kovaSil = pistonKur(arm, [0, -0.28, 0.54], E), kulbe = new THREE.Object3D(), bag = new THREE.Object3D(); arm.add(kulbe, bag);
  const Rz = 0.44, Ry = -2.24, KL = 0.52, BL = 0.46;
  const acilar = { kabin: 0, bom: 0.12, arm: -0.36, kova: 0.28 }; // kova yere değer durur
  function eklemleriUygula() {
    kabinGrup.rotation.y = acilar.kabin; bom.rotation.x = acilar.bom; arm.rotation.x = acilar.arm;
    const t = kova.rotation.x = KOVA_GORUNUR(acilar.kova), s = Math.sin(t), c = Math.cos(t);
    const bz = 0.42 + 0.395 * s + 0.144 * c, by = -2.76 + 0.395 * c - 0.144 * s, dz = bz - Rz, dy = by - Ry, d = Math.min(KL + BL - 1e-3, Math.max(KL - BL + 1e-3, Math.hypot(dz, dy)));
    const a = (KL * KL - BL * BL + d * d) / (2 * d), h = Math.sqrt(Math.max(0, KL * KL - a * a)), uz = dz / d, uy = dy / d, ez = Rz + uz * a - uy * h, ey = Ry + uy * a + uz * h; // iki çember kesişimi: dış yandaki
    E.position.set(0, ey, ez); kulbe.position.set(0, Ry, Rz); kulbe.rotation.x = Math.atan2(-(ey - Ry), ez - Rz); bag.position.set(0, ey, ez); bag.rotation.x = Math.atan2(-(by - ey), bz - ez);
    if (hazir) for (const q of [bomSil, armSil, kovaSil]) q.guncelle();
  }
  let hazir = false;
  const once = { ...acilar };
  for (let i = 0; i <= 8; i++) { const k = i / 8; Object.assign(acilar, { bom: -0.55 + 1.23 * k, arm: -1.05 + 1.6 * k, kova: -0.95 + 2.1 * k }); eklemleriUygula(); for (const q of [bomSil, armSil, kovaSil]) q.olc(); }
  Object.assign(acilar, once);
  const silK = [bomSil, armSil, kovaSil].map((q) => { const i = kemikler.length; kemikler.push(...q.kemikler); return i; });
  bomSil.ciz(o, silK[0], { r: 0.082, xler: [0.36, -0.36], boya: Y.sari, krom: Y.krom, celik: Y.celik });
  armSil.ciz(o, silK[1], { r: 0.085, boya: Y.sari, krom: Y.krom, celik: Y.celik }); kovaSil.ciz(o, silK[2], { r: 0.072, boya: Y.sari, krom: Y.krom, celik: Y.celik });
  o.kemik = kemikler.push(kulbe) - 1; for (const s of [1, -1]) o.profil(Y.koyu, yuvar([[-0.07, -0.07], [KL + 0.06, -0.06], [KL + 0.06, 0.06], [-0.07, 0.07]], 0.06), 0.04, [s * 0.2, 0, 0], { pah: 0.008 }); o.silindir(Y.celik, 0.05, 0.46, 12, [0, 0, KL]);
  o.kemik = kemikler.push(bag) - 1; o.profil(Y.koyu, yuvar([[-0.08, -0.08], [BL * 0.5, -0.05], [BL + 0.08, -0.08], [BL + 0.08, 0.08], [BL * 0.5, 0.05], [-0.08, 0.08]], 0.07), 0.24, null, { pah: 0.016 });
  hazir = true; eklemleriUygula();

  // ---- cam, operatör, toprak ----
  const c = new Orgu(), CAM = Y.siyah;
  c.kutu(CAM, 0.012, 1.1, 0.34, [kx + ke / 2 - 0.02, 1.58, -0.05]); c.kutu(CAM, 0.012, 1.1, 0.34, [kx - ke / 2 + 0.02, 1.58, -0.05]);
  for (const s of [1, -1]) c.profil(CAM, [[0.15, 0.96], [0.15, 2.12], [1.1, 2.12], [1.33, 1.1], [1.33, 0.96]], 0.01, [kx + s * (ke / 2 - 0.02), 0, 0], { pah: 0 });
  c.profil(CAM, [[0.6, 0.4], [0.6, 0.92], [1.34, 0.92], [1.37, 0.64], [1.28, 0.4]], 0.01, [kx + ke / 2 - 0.02, 0, 0], { pah: 0 });
  c.kutu(CAM, ke - 0.1, 1.05, 0.01, [kx, 1.6, 1.305, -0.215]); c.kutu(CAM, ke - 0.1, 0.62, 0.01, [kx, 0.68, 1.44, 0.03]); c.kutu(CAM, ke - 0.1, 1.05, 0.01, [kx, 1.6, -0.28]);
  const cam = duzAg(c, 'cam', makineCam(), false); cam.renderOrder = 2; kabinGrup.add(cam);
  const operator = operatorKur({ eller: [[0.36, 0.33, 0.24], [-0.36, 0.33, 0.24]], ayak: 0.74 }); operator.position.set(kx, 0.86, 0.3); kabinGrup.add(operator);
  const toprak = toprakYigini('#6a4b30', 0.56, 0.4, 0.44, 3); toprak.position.set(0, -0.12, 0.6); toprak.rotation.x = -0.75; toprak.visible = false; kova.add(toprak);
  const govde = govdeAgi(o, grup, kemikler, 'kepce_govde', [0, 2.6, 2.2, 8.2]);

  // kazma noktası: kovanın ortası, yüksekliği kovanın en alçak yeri (dişler ya da sırt)
  const uclar = [[0, -0.98, 0.72], [0, -0.2, 1.02], [0, 0.42, 0.58], [0, 0.1, 0.98], [0, -0.55, 0.92]].map((q) => new THREE.Vector3(...q)), v = new THREE.Vector3();
  return {
    grup, paletler, kabinGrup, acilar, eklemleriUygula, operator, govde,
    kabinGoz(h) { kabinGrup.updateWorldMatrix(true, false); return h.set(kx, 1.66, 0.36).applyMatrix4(kabinGrup.matrixWorld); },
    kovaDunyaKonum(h = new THREE.Vector3()) {
      kova.updateWorldMatrix(true, false); let y = Infinity;
      for (const q of uclar) y = Math.min(y, v.copy(q).applyMatrix4(kova.matrixWorld).y);
      h.set(0, -0.35, 0.55).applyMatrix4(kova.matrixWorld); h.y = y; return h;
    },
    toprakOran(oran) { const k = Math.max(0, Math.min(1, oran)); toprak.visible = k > 0.04; toprak.scale.set(0.86 + k * 0.16, 0.45 + k * 0.6, 0.7 + k * 0.32); },
  };
}

// ============================================================ 2) Paletli dozer ============================================================
export function dozerOlustur() {
  Orgu.sade = !!AYAR.mobil;
  const grup = new THREE.Group(); grup.name = 'dozer'; grup.rotation.order = 'YXZ';
  const kemikler = [grup], o = new Orgu({ yerKiri: true });
  const bicakGrup = new THREE.Group(); bicakGrup.position.set(0, 0.58, 0.15); grup.add(bicakGrup);
  const BIC = kemikler.push(bicakGrup) - 1;
  const paletler = [-1.28, 1.28].map((sx) => paletKur(o, grup, kemikler, sx, { uzunluk: 4.05, yukseklik: 0.88, en: 0.6, makara: 7, tasiyici: 1 }));
  o.kemik = 0;
  // gövde altı, şanzıman, denge kirişi
  o.profil(Y.koyu, yuvar([[-1.95, 0.5], [1.5, 0.46], [1.95, 0.66], [1.95, 0.9], [-1.95, 1.0]], 0.08), 1.3);
  o.silindir(Y.koyu, 0.13, 2.1, 14, [0, 0.62, 0.95]);
  // kaput: öne doğru alçalan, üstü yuvarlak
  const kaput = (d) => yuvar([[-0.62 + d, 0.84, 0.02], [0.62 - d, 0.84, 0.02], [0.62 - d, 1.9 - d, 0.16], [0.4, 2.02 - d, 0.2], [-0.4, 2.02 - d, 0.2], [-0.62 + d, 1.9 - d, 0.16]], 0.1, 4);
  o.yer([0, 0, 0.94], () => kaputCiz(o, kaput(0)));
  // burun: kalın çerçeve + ızgara
  o.profilZ(Y.sari, yuvar([[-0.68, 0.78, 0.05], [0.68, 0.78, 0.05], [0.68, 1.8, 0.14], [0.46, 1.93, 0.16], [-0.46, 1.93, 0.16], [-0.68, 1.8, 0.14]], 0.1, 4), 0.2, [0, 0, 1.94], { pah: 0.03, delik: [yuvar([[-0.55, 0.92], [0.55, 0.92], [0.55, 1.72], [-0.55, 1.72]], 0.08)] });
  izgara(o, 1.12, 0.84, 14, [0, 1.32, 1.9]); for (const x of [-0.27, 0.27]) o.kutu(Y.sari, 0.03, 0.82, 0.05, [x, 1.32, 1.96]);
  for (const s of [1, -1]) {
    izgara(o, 0.62, 0.5, 9, [s * 0.625, 1.42, 1.3, 0, s * PI / 2, 0]); izgara(o, 0.5, 0.4, 8, [s * 0.625, 1.46, 0.5, 0, s * PI / 2, 0]);
    o.kutu(Y.siyah, 0.008, 1.0, 0.014, [s * 0.622, 1.38, 0.88]); o.kutu(Y.siyah, 0.02, 0.05, 0.13, [s * 0.63, 1.1, 0.98]);
    lambaKoy(o, [s * 0.5, 2.06, 1.82, 0.06, 0, 0], 0.2, 0.13); tutamak(o, [[s * 0.5, 1.94, 0.3], [s * 0.5, 2.12, 0.3], [s * 0.5, 2.07, 1.4], [s * 0.5, 1.9, 1.4]], Y.koyu, 0.016);
  }
  // egzoz ve ön filtre
  o.dikey(Y.siyah, 0.1, 0.4, 14, 0.3, 2.16, 1.02, { pah: 0.03 }); o.boru(Y.celik, [[0.3, 2.35, 1.02], [0.3, 2.78, 1.02], [0.3, 2.9, 0.98], [0.3, 2.95, 0.86]], 0.055, 10, 10);
  o.dikey(Y.siyah, 0.055, 0.42, 10, -0.3, 2.14, 1.1); o.dikey(Y.siyah, 0.14, 0.15, 14, -0.3, 2.4, 1.1, { r2: 0.11, pah: 0.03 });
  // çamurluk platformları, depo, basamaklar
  for (const s of [1, -1]) {
    o.profil(Y.sari, serit(egri([[0.42, 1.0], [0.1, 1.14], [-0.4, 1.2], [-1.3, 1.2], [-1.9, 1.12], [-2.2, 0.9]], 3), -0.05), 0.66, [s * 1.24, 0, 0], { pah: 0.01 });
    for (let i = 0; i < 5; i++) o.kutu(Y.celik, 0.5, 0.014, 0.02, [s * 1.24, 1.268, -0.2 - i * 0.16]);
    o.kutu(Y.sari, 0.44, 0.5, 0.86, [s * 1.12, 1.5, -1.42], { pah: 0.05 });
    tutamak(o, [[s * 1.5, 1.2, -0.42], [s * 1.5, 1.72, -0.42], [s * 1.36, 1.86, -0.7]], Y.koyu, 0.018);
  }
  o.profil(Y.sari, yuvar([[-2.2, 1.0, 0.05], [-1.7, 1.0, 0.02], [-1.66, 2.12, 0.1], [-2.02, 2.12, 0.18], [-2.24, 1.8, 0.14]], 0.08, 4), 1.5); o.dikey(Y.siyah, 0.07, 0.05, 12, 0.46, 2.14, -1.86);
  o.kutu(Y.siyah, 0.6, 0.012, 0.012, [0, 1.6, -2.225]);
  // ---- kabin: altıgen planlı, kalın ROPS direkli ----
  const kz = -0.82, kabYan = yuvar([[-1.6, 1.24, 0.03], [-0.06, 1.24, 0.03], [0.02, 1.7, 0.06], [-0.1, 2.98, 0.08], [-1.62, 2.98, 0.08]], 0.05);
  for (const s of [1, -1]) o.profil(Y.koyu, kabYan, 0.08, [s * 0.76, 0, 0], { pah: 0.018, delik: [yuvar([[-1.46, 1.9], [-1.46, 2.84], [-1.0, 2.84], [-1.0, 1.9]], 0.05), yuvar([[-0.88, 1.42], [-0.88, 2.84], [-0.24, 2.84], [-0.14, 1.72], [-0.2, 1.42]], 0.06)] });
  o.kutu(Y.sari, 0.02, 0.5, 0.44, [0.8, 1.6, -1.23], { pah: 0.004 }); o.kutu(Y.sari, 0.02, 0.5, 0.44, [-0.8, 1.6, -1.23], { pah: 0.004 }); for (const s of [1, -1]) o.kutu(Y.siyah, 0.03, 0.04, 0.13, [s * 0.815, 1.95, -0.84]);
  o.kutu(Y.koyu, 1.5, 0.1, 1.6, [0, 1.24, kz]); o.kutu(Y.koyu, 1.46, 0.62, 0.06, [0, 1.56, -1.58]); o.kutu(Y.koyu, 1.46, 0.5, 0.06, [0, 1.5, -0.03, 0.1]); o.kutu(Y.koyu, 1.46, 0.12, 0.07, [0, 2.92, -0.12]); o.kutu(Y.koyu, 1.46, 0.12, 0.07, [0, 2.92, -1.58]);
  for (const s of [1, -1]) o.kutu(Y.sari, 0.17, 1.86, 0.2, [s * 0.86, 2.1, -1.72], { pah: 0.025 }); // ROPS direkleri
  o.kutu(Y.sari, 1.9, 0.17, 0.22, [0, 3.06, -1.72], { pah: 0.03 });
  o.profil(Y.sari, yuvar([[-1.72, 2.97, 0.02], [0.02, 2.97, 0.02], [-0.02, 3.09, 0.05], [-0.5, 3.15, 0.3], [-1.6, 3.14, 0.08]], 0.03), 1.68, null, { pah: 0.035 });
  for (const s of [1, -1]) { lambaKoy(o, [s * 0.56, 3.21, -0.12, 0.1, 0, 0]); lambaKoy(o, [s * 0.62, 3.21, -1.74, 0.1, PI, 0]); tutamak(o, [[s * 0.8, 2.7, -0.05], [s * 1.02, 2.72, 0.06]], Y.siyah, 0.013); o.kutu(Y.siyah, 0.18, 0.28, 0.045, [s * 1.06, 2.56, 0.08], { pah: 0.018 }); o.kutu(Y.ayna, 0.15, 0.24, 0.006, [s * 1.06, 2.56, 0.054]); }
  tepeLambasi(o, 0.4, 3.16, -1.2); o.cubuk(Y.siyah, [-0.3, 1.78, 0.02], [0.05, 2.35, -0.03], 0.012, 0.009, 5);
  koltukKoy(o, 0, 1.68, -1.05); o.kutu(Y.ic, 1.1, 0.3, 0.26, [0, 1.62, -0.24, -0.3], { pah: 0.04 }); o.kutu(Y.ekran, 0.22, 0.12, 0.005, [0.1, 1.8, -0.33, -0.7 + PI, 0, 0]);
  // ---- arka sökücü (riper) ----
  o.profil(Y.koyu, yuvar([[-2.62, 0.7], [-2.2, 0.62], [-2.0, 0.72], [-2.0, 1.12], [-2.3, 1.16], [-2.62, 1.0]], 0.05), 0.9);
  o.kutu(Y.sari, 2.0, 0.3, 0.3, [0, 0.94, -2.74], { pah: 0.03 });
  for (const s of [1, -1]) { o.kutu(Y.sari, 0.12, 0.16, 0.8, [s * 0.38, 0.8, -2.4, 0.1]); o.cubuk(Y.koyu, [s * 0.55, 1.5, -2.2], [s * 0.55, 1.22, -2.52], 0.07, 0.07, 12); o.cubuk(Y.krom, [s * 0.55, 1.22, -2.52], [s * 0.55, 1.08, -2.68], 0.035, 0.035, 8); }
  for (const x of [-0.8, 0, 0.8]) { o.profil(Y.palet, yuvar([[-2.86, 1.28, 0.03], [-2.66, 1.28, 0.03], [-2.66, 0.7, 0.1], [-2.58, 0.42, 0.1], [-2.36, 0.26, 0.02], [-2.42, 0.2, 0.02], [-2.72, 0.32, 0.12], [-2.86, 0.62, 0.12]], 0.04), 0.075, [x, 0, 0], { pah: 0.012 }); o.kutu(Y.asinmis, 0.085, 0.09, 0.24, [x, 0.255, -2.44, 0.5], { pah: 0.012, bic: (a, b, c) => (c > 0 ? [0, -b * 0.034, 0] : null) }); }
  // ---- bıçak ----
  o.kemik = BIC;
  const yuz = egri([[2.86, -0.42], [2.7, -0.16], [2.625, 0.12], [2.62, 0.42], [2.69, 0.7], [2.84, 0.94]], 3), kes = serit(yuz, 0.045);
  o.profil(Y.sari, kes, 2.86, null, { pah: 0.008 });
  for (const s of [1, -1]) o.yer([s * 1.43, 0, 2.7, 0, -s * 0.36, 0], () => {
    o.profil(Y.sari, kes.map(([z, y]) => [z - 2.7, y]), 0.6, [s * 0.29, 0, 0], { pah: 0.008 }); o.profil(Y.palet, yuvar([[0.0, -0.44, 0.02], [0.19, -0.5, 0.02], [0.24, -0.1, 0.05], [0.18, 0.9, 0.05], [0.04, 0.92, 0.03], [-0.1, 0.5, 0.1], [-0.1, 0.1, 0.1]], 0.04), 0.05, [s * 0.6, 0, 0], { pah: 0.01 });
    o.kutu(Y.asinmis, 0.6, 0.2, 0.035, [s * 0.3, -0.42, 0.2, 0.42], { pah: 0.008 });
  });
  o.kutu(Y.asinmis, 2.86, 0.2, 0.035, [0, -0.42, 2.9, 0.42], { pah: 0.008 }); for (let i = 0; i < 12; i++) o.boylama(Y.koyu, 0.017, 0.02, 6, -1.3 + i * 0.236, -0.38, 2.9, { pah: 0 });
  for (const y of [-0.2, 0.3, 0.78]) o.kutu(Y.sari, 2.9, 0.1, 0.14, [0, y, y < 0 ? 2.64 : y < 0.5 ? 2.52 : 2.64], { pah: 0.014 }); // arka kirişler
  for (const x of [-1.2, -0.6, 0, 0.6, 1.2]) o.profil(Y.sari, [[2.72, -0.3], [2.6, 0.1], [2.58, 0.4], [2.72, 0.8], [2.5, 0.72], [2.44, 0.3], [2.5, -0.24]], 0.04, [x, 0, 0], { pah: 0.006 });
  for (const s of [1, -1]) {
    o.kutu(Y.sari, 0.15, 0.22, 2.62, [s * 1.7, -0.06, 1.36, 0.01], { pah: 0.025 }); o.silindir(Y.celik, 0.1, 0.22, 14, [s * 1.7, 0, 0.06]); o.kutu(Y.sari, 0.2, 0.34, 0.2, [s * 1.7, -0.02, 2.62], { pah: 0.02 });
    o.cubuk(Y.koyu, [s * 1.66, 0.1, 1.7], [s * 1.55, 0.62, 2.55], 0.05, 0.05, 10);
    o.kemik = 0; o.silindir(Y.koyu, 0.09, 0.2, 12, [s * 1.62, 0.5, 0.2]); o.kemik = BIC;
  }
  // kaldırma silindirleri
  const uc = new THREE.Object3D(); uc.position.set(0, 0.42, 2.46); bicakGrup.add(uc);
  const sil = pistonKur(grup, [0, 1.66, 1.62], uc);
  for (const y of [0.28, 1.18]) { bicakGrup.position.y = y; sil.olc(); }
  const sk = kemikler.length; kemikler.push(...sil.kemikler);
  sil.ciz(o, sk, { r: 0.07, xler: [0.78, -0.78], boya: Y.sari, krom: Y.krom, celik: Y.celik });
  o.kemik = 0; for (const s of [1, -1]) o.kutu(Y.koyu, 0.16, 0.26, 0.26, [s * 0.68, 1.66, 1.62], { pah: 0.03 });
  o.kemik = BIC; for (const s of [1, -1]) for (const e of [0.1, -0.1]) o.kutu(Y.sari, 0.03, 0.2, 0.2, [s * 0.78 + e, 0.42, 2.5], { pah: 0.008 });

  const c = new Orgu(), CAM = Y.siyah;
  for (const s of [1, -1]) { c.kutu(CAM, 0.01, 0.98, 0.5, [s * 0.76, 2.37, -1.23]); c.profil(CAM, [[-0.9, 1.4], [-0.9, 2.86], [-0.22, 2.86], [-0.12, 1.72], [-0.18, 1.4]], 0.01, [s * 0.76, 0, 0], { pah: 0 }); }
  c.kutu(CAM, 1.5, 1.2, 0.01, [0, 2.31, -0.05, -0.05]); c.kutu(CAM, 1.5, 1.06, 0.01, [0, 2.36, -1.59]);
  const cam = duzAg(c, 'cam', makineCam(), false); cam.renderOrder = 2; grup.add(cam);
  const operator = operatorKur({ eller: [[0.36, 0.33, 0.24], [-0.36, 0.33, 0.24]], ayak: 0.62, baret: '#e9e6dc' }); operator.position.set(0, 1.82, -1.03); grup.add(operator);
  const toprak = toprakYigini('#725234', 1.8, 0.6, 0.66, 5); toprak.position.set(0, -0.26, 3.08); toprak.visible = false; bicakGrup.add(toprak);
  const govde = govdeAgi(o, grup, kemikler, 'dozer_govde', [0, 1.5, 0.2, 4.6]);
  const bicakUcu = new THREE.Object3D(); bicakUcu.position.set(0, -0.38, 2.86); bicakGrup.add(bicakUcu);
  let bicakYuk = 0.26;
  function bicakAyarla(v) { bicakYuk = Math.max(-0.18, Math.min(0.72, v)); bicakGrup.position.y = 0.46 + bicakYuk; sil.guncelle(); }
  bicakAyarla(bicakYuk);
  return {
    grup, paletler, operator, govde,
    get bicakYuk() { return bicakYuk; }, bicakAyarla,
    kabinGoz(h) { grup.updateWorldMatrix(true, false); return h.set(0, 2.58, -0.92).applyMatrix4(grup.matrixWorld); },
    toprakYiginOran(oran) { const k = Math.max(0, Math.min(1, oran)); toprak.visible = k > 0.06; toprak.scale.set(0.8 + k * 0.25, 0.5 + k * 0.6, 0.65 + k * 0.4); },
    bicakDunyaKonum(h = new THREE.Vector3()) { grup.updateMatrixWorld(true); return bicakUcu.getWorldPosition(h); },
  };
}
// Kaput gövdesi: arkadan öne alçalan kesit (iki kesit arası)
function kaputCiz(o, K) {
  const n = K.length, on = K.map(([x, y]) => [x * 0.97, 0.84 + (y - 0.84) * 0.9]), z0 = -1.02, z1 = 0.92;
  const N = K.map((p, i) => { const a = K[(i + n - 1) % n], b = K[(i + 1) % n], q = [-(a[1] - b[1]), a[0] - b[0]], l = Math.hypot(...q) || 1; return [q[0] / l, q[1] / l, 0]; });
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; o.dort([K[i][0], K[i][1], z0], [K[j][0], K[j][1], z0], [on[j][0], on[j][1], z1], [on[i][0], on[i][1], z1], N[i], N[j], N[j], N[i], Y.sari); }
}

// ============================================================ 3) Üç dingilli damperli kamyon ============================================================
export function kamyonOlustur() {
  Orgu.sade = !!AYAR.mobil;
  const grup = new THREE.Group(); grup.name = 'damperli_kamyon'; grup.rotation.order = 'YXZ';
  const kemikler = [grup], o = new Orgu({ yerKiri: true });
  const damper = new THREE.Group(); damper.position.set(0, 1.18, -3.35); grup.add(damper);
  const arkaKapak = new THREE.Group(); arkaKapak.position.set(0, 1.5, 0.02); damper.add(arkaKapak);
  const DAM = kemikler.push(damper) - 1, KAP = kemikler.push(arkaKapak) - 1;
  // ---- şasi ----
  for (const s of [1, -1]) { o.kutu(Y.koyu, 0.03, 0.28, 6.8, [s * 0.44, 0.94, -0.2]); for (const e of [1, -1]) o.kutu(Y.koyu, 0.1, 0.02, 6.8, [s * 0.4, 0.94 + e * 0.135, -0.2]); }
  for (const z of [2.9, 1.0, -0.3, -1.85, -3.3]) o.kutu(Y.koyu, 0.84, 0.18, 0.1, [0, 0.94, z]);
  for (const z of [2.38, -1.12, -2.52]) { o.silindir(Y.koyu, 0.09, 1.9, 12, [0, 0.56, z]); if (z < 0) o.geo(Y.koyu, new THREE.SphereGeometry(0.24, 14, 10), [0, 0.58, z]); for (const s of [1, -1]) if (z > 0) o.profil(Y.koyu, serit(egri([[z - 0.7, 0.8], [z, 0.66], [z + 0.7, 0.8]], 4), 0.07), 0.08, [s * 0.44, 0, 0], { pah: 0 }); }
  for (const s of [1, -1]) o.profil(Y.koyu, serit(egri([[-2.6, 0.62], [-1.82, 0.8], [-1.04, 0.62]], 4), 0.09), 0.09, [s * 0.44, 0, 0], { pah: 0 });
  o.boylama(Y.celik, 0.06, 2.3, 10, 0, 0.66, 0.25);
  // yakıt deposu, akü, hava tüpleri
  o.boylama(Y.celik, 0.3, 1.15, 22, -0.92, 0.8, 0.42, { pah: 0.04 }); for (const z of [0.08, 0.76]) o.torna(Y.koyu, [[-0.025, 0.3], [-0.025, 0.312], [0.025, 0.312], [0.025, 0.3]], 22, [-0.92, 0.8, z, 0, PI / 2, 0]); o.dikey(Y.siyah, 0.05, 0.05, 10, -0.98, 1.1, 0.42);
  o.kutu(Y.koyu, 0.44, 0.42, 0.66, [0.94, 0.8, 0.62], { pah: 0.03 }); basamak(o, 0.98, 1.02, 0.62, 0.36); for (const y of [0.92, 0.68]) o.boylama(Y.siyah, 0.11, 0.56, 14, 0.92, y, -0.04, { pah: 0.04 });
  // arka çamurluklar, paçalıklar, tampon, stoplar
  for (const s of [1, -1]) {
    o.profil(Y.siyah, serit(egri([[-3.26, 0.72], [-3.2, 1.0], [-2.95, 1.17], [-1.82, 1.18], [-0.68, 1.17], [-0.44, 1.0], [-0.38, 0.74]], 4), 0.02), 0.6, [s * 1.0, 0, 0], { pah: 0 });
    o.kutu(Y.siyah, 0.54, 0.44, 0.02, [s * 1.0, 0.52, -3.3, 0.04]);
    o.kutu(Y.koyu, 0.05, 0.3, 0.05, [s * 0.44, 0.72, -3.52]);
    o.kutu(Y.siyah, 0.36, 0.13, 0.06, [s * 0.94, 0.9, -3.6], { pah: 0.012 }); o.kutu(Y.stop, 0.12, 0.09, 0.02, [s * 1.03, 0.9, -3.632]); o.kutu(Y.sinyal, 0.09, 0.09, 0.02, [s * 0.91, 0.9, -3.632]); o.kutu(Y.beyaz, 0.07, 0.09, 0.02, [s * 0.82, 0.9, -3.632]);
  }
  o.kutu(Y.koyu, 2.3, 0.12, 0.1, [0, 0.58, -3.55], { pah: 0.014 }); uyariSeridi(o, 1.3, 0.13, [0, 0.9, -3.6, 0, PI, 0]); o.kutu(Y.koyu, 1.36, 0.2, 0.06, [0, 0.9, -3.56]);

  // ---- kabin ----
  const K0 = 1.42, KB = 2.36, kyan = yuvar([[K0, 1.06, 0.03], [1.74, 1.06, 0.03], [1.8, 1.3, 0.16], [2.06, 1.42, 0.16], [2.7, 1.42, 0.16], [2.96, 1.3, 0.16], [3.02, 1.02, 0.03], [3.4, 1.02, 0.04], [3.46, 1.5, 0.1], [3.42, 2.02, 0.1], [3.2, 2.86, 0.1], [3.02, 3.02, 0.12], [1.52, 3.02, 0.1], [K0, 2.9, 0.06]], 0.05);
  const camDelik = yuvar([[1.96, 2.06], [1.96, 2.8], [2.98, 2.8], [3.18, 2.06]], 0.07);
  for (const s of [1, -1]) {
    o.profil(Y.turuncu, kyan, 0.07, [s * (KB / 2 - 0.035), 0, 0], { pah: 0.025, delik: [camDelik] });
    for (const [z, y, h] of [[1.9, 2.12, 1.56], [3.24, 1.74, 0.62]]) o.kutu(Y.siyah, 0.006, h, 0.012, [s * KB / 2, y, z]); o.kutu(Y.siyah, 0.006, 0.012, 1.34, [s * KB / 2, 1.44, 2.57]);
    o.kutu(Y.siyah, 0.03, 0.05, 0.17, [s * (KB / 2 + 0.01), 1.9, 2.06], { pah: 0.01 }); o.kutu(Y.sinyal, 0.02, 0.05, 0.1, [s * (KB / 2 + 0.004), 1.62, 3.3]);
    basamak(o, s * 1.02, 0.6, 3.18, 0.26); basamak(o, s * 1.02, 0.94, 3.18, 0.26); o.kutu(Y.siyah, 0.03, 0.5, 0.34, [s * 0.88, 0.78, 3.18]);
    tutamak(o, [[s * (KB / 2 + 0.01), 1.55, 1.8], [s * (KB / 2 + 0.06), 1.55, 1.8], [s * (KB / 2 + 0.06), 2.5, 1.8], [s * (KB / 2 + 0.01), 2.5, 1.8]], Y.siyah, 0.015);
    // ayna: iki kollu, geniş ve küçük cam
    tutamak(o, [[s * 1.16, 2.72, 3.14], [s * 1.42, 2.76, 3.3], [s * 1.42, 2.02, 3.3], [s * 1.18, 1.98, 3.3]], Y.siyah, 0.015); o.kutu(Y.siyah, 0.22, 0.44, 0.07, [s * 1.42, 2.44, 3.31], { pah: 0.025 }); o.kutu(Y.ayna, 0.185, 0.4, 0.006, [s * 1.42, 2.44, 3.272]); o.kutu(Y.siyah, 0.22, 0.2, 0.07, [s * 1.42, 2.1, 3.31], { pah: 0.025 }); o.kutu(Y.ayna, 0.185, 0.165, 0.006, [s * 1.42, 2.1, 3.272]);
    // ön çamurluk içi
    o.profil(Y.siyah, serit(yayNokta(2.38, 0.6, 0.7, PI * 0.96, PI * 0.04, 12), -0.05), 0.56, [s * 1.08, 0, 0], { pah: 0.01, yum: 0.6 });
  }
  // ön yüz: alt gövde, eğimli cam çerçevesi, ızgara, farlar, tampon
  o.kutu(Y.turuncu, KB - 0.12, 0.72, 0.07, [0, 1.67, 3.42], { pah: 0.02 }); o.kutu(Y.turuncu, KB - 0.12, 0.16, 0.07, [0, 2.86, 3.17, -0.26], { pah: 0.02 });
  for (const s of [1, -1]) o.alti(Y.turuncu, [[s * 1.05, 2.0, 3.34], [s * 1.17, 2.0, 3.34], [s * 1.05, 2.84, 3.12], [s * 1.17, 2.84, 3.12], [s * 1.05, 2.0, 3.44], [s * 1.17, 2.0, 3.42], [s * 1.05, 2.84, 3.22], [s * 1.17, 2.84, 3.2]], 0.018);
  izgara(o, 1.5, 0.42, 6, [0, 1.6, 3.455]); o.kutu(Y.siyah, 1.9, 0.07, 0.03, [0, 1.93, 3.46], { pah: 0.01 });
  o.profil(Y.koyu, yuvar([[3.3, 0.66, 0.04], [3.56, 0.7, 0.06], [3.6, 1.0, 0.05], [3.52, 1.26, 0.05], [3.3, 1.28, 0.02]], 0.04), KB + 0.2, null, { pah: 0.04 });
  for (const s of [1, -1]) {
    o.yer([s * 0.86, 1.12, 3.585, -0.1, s * 0.1, 0], () => { // far kutusu
      o.kutu(Y.siyah, 0.5, 0.23, 0.05, null, { pah: 0.014 });
      for (const x of [-0.11, 0.07]) { o.torna(Y.krom, [[0, 0.094], [0.014, 0.094], [0.012, 0.08], [0.004, 0.07]], 18, [s * x, 0, 0.024, 0, -PI / 2, 0]); o.boylama(Y.lamba, 0.074, 0.016, 18, s * x, 0, 0.03, { pah: 0.006 }); }
      o.kutu(Y.sinyal, 0.07, 0.17, 0.02, [s * 0.2, 0, 0.028], { pah: 0.006 });
    });
    o.boylama(Y.lamba, 0.055, 0.03, 12, s * 0.6, 0.83, 3.585, { pah: 0.008 }); o.boru(Y.celik, [[s * 0.35, 0.82, 3.55], [s * 0.35, 0.82, 3.66], [s * 0.27, 0.82, 3.66], [s * 0.27, 0.82, 3.55]], 0.018, 6, 9, true); }
  // tavan, arka duvar, siperlik, tepe lambaları
  o.profil(Y.turuncu, yuvar([[K0 + 0.02, 2.96, 0.02], [3.12, 2.96, 0.02], [3.0, 3.07, 0.08], [2.4, 3.12, 0.3], [1.6, 3.1, 0.12], [K0 + 0.04, 3.04, 0.05]], 0.05, 4), KB - 0.04, null, { pah: 0.05 });
  o.kutu(Y.turuncu, KB - 0.12, 1.9, 0.06, [0, 2.02, K0 + 0.03]); o.kutu(Y.siyah, KB - 0.3, 0.1, 0.24, [0, 2.93, 3.34, 0.35], { pah: 0.02, bic: (x, y, z) => (z > 0 ? [0, y * -0.035, 0] : null) });
  for (const x of [-0.8, -0.27, 0.27, 0.8]) o.kutu(Y.sinyal, 0.12, 0.04, 0.05, [x, 3.08, 3.0], { pah: 0.012 }); tepeLambasi(o, 0, 3.12, 2.55);
  for (const s of [1, -1]) o.cubuk(Y.siyah, [s * 0.5, 2.0, 3.45], [s * 0.5 - 0.42, 2.28, 3.38], 0.012, 0.009, 5);
  o.dikey(Y.siyah, 0.1, 0.7, 14, -1.0, 1.7, 1.22, { pah: 0.03 }); o.boru(Y.celik, [[-1.0, 2.0, 1.22], [-1.0, 2.9, 1.22], [-1.0, 3.06, 1.17], [-1.0, 3.12, 1.05]], 0.05, 10, 10);
  o.boru(Y.siyah, [[1.0, 1.3, 1.24], [1.0, 2.8, 1.24]], 0.09, 10, 3); o.dikey(Y.siyah, 0.14, 0.2, 14, 1.0, 2.88, 1.24, { pah: 0.04 });
  // kabin içi: taban, koltuklar, gösterge, direksiyon
  o.kutu(Y.ic, KB - 0.14, 0.06, 1.9, [0, 1.44, 2.4]); o.kutu(Y.ic, KB - 0.16, 0.42, 0.34, [0, 1.86, 3.22, -0.2], { pah: 0.05 }); o.kutu(Y.ekran, 0.34, 0.13, 0.005, [0.56, 2.02, 3.045, -0.6 + PI, 0, 0]);
  for (const s of [1, -1]) koltukKoy(o, s * 0.56, 1.8, 1.96, { konsol: false }); o.cubuk(Y.siyah, [0.56, 1.8, 2.95], [0.56, 2.16, 2.56], 0.025, 0.025, 8); o.geo(Y.siyah, new THREE.TorusGeometry(0.215, 0.018, 6, 22), [0.56, 2.17, 2.55, -0.95, 0, 0]); o.kutu(Y.siyah, 0.4, 0.05, 0.02, [0.56, 2.17, 2.55, -0.95], { pah: 0 }); o.dikey(Y.siyah, 0.013, 0.4, 6, 0.1, 1.66, 2.5); o.geo(Y.siyah, new THREE.SphereGeometry(0.035, 8, 6), [0.1, 1.88, 2.5]);

  // ---- tekerler ----
  const lastikKesit = (x0, x1, r, ri) => { const w = x1 - x0; return [[x0 + 0.03, ri], [x0, ri + 0.06], [x0 - 0.008, r - 0.14], [x0 + 0.012, r - 0.04], [x0 + 0.045, r - 0.004], [x0 + w * 0.3, r], [x0 + w * 0.32, r - 0.016], [x0 + w * 0.36, r - 0.016], [x0 + w * 0.38, r], [x0 + w * 0.62, r], [x0 + w * 0.64, r - 0.016], [x0 + w * 0.68, r - 0.016], [x0 + w * 0.7, r], [x1 - 0.045, r - 0.004], [x1 - 0.012, r - 0.04], [x1 + 0.008, r - 0.14], [x1, ri + 0.06], [x1 - 0.03, ri]]; };
  const tekerler = [];
  for (const [tx, tz, cift] of [[-1.18, 2.38, 0], [1.18, 2.38, 0], [-1.16, -1.12, 1], [1.16, -1.12, 1], [-1.16, -2.52, 1], [1.16, -2.52, 1]]) {
    const t = new THREE.Group(); t.position.set(tx, 0.56, tz); grup.add(t); tekerler.push(t);
    const s = Math.sign(tx), yaz = (o2) => {
      const lastik = (a, b) => { o2.torna(Y.lastik, lastikKesit(a, b, 0.56, 0.29), 26, null, { yum: 0.6 }); for (let i = 0; i < 26; i++) for (const k of [a + 0.03, b - 0.03]) { const q = (i + (k > a + 0.05 ? 0.5 : 0)) / 26 * PI * 2; o2.kutu(Y.lastik, 0.075, 0.03, 0.075, [k, Math.cos(q) * 0.548, Math.sin(q) * 0.548, q], { pah: 0 }); } };
      if (cift) { lastik(-0.29, -0.015); lastik(0.015, 0.29); o2.torna(Y.jant, [[0.27, 0.3], [0.275, 0.285], [0.1, 0.262], [0.06, 0.2], [0.07, 0.15], [0.2, 0.14, Y.koyu], [0.235, 0.1, Y.koyu], [0.24, 0, Y.koyu]], 24); o2.torna(Y.koyu, [[-0.29, 0], [-0.29, 0.28], [-0.26, 0.3]], 20); }
      else { lastik(-0.15, 0.155); o2.torna(Y.jant, [[0.135, 0.3], [0.14, 0.285], [0.04, 0.262], [0.02, 0.23], [0.06, 0.16], [0.09, 0.15], [0.16, 0.11, Y.koyu], [0.17, 0, Y.koyu]], 24); o2.torna(Y.koyu, [[-0.14, 0], [-0.14, 0.28], [-0.12, 0.3]], 20); }
      for (let i = 0; i < 10; i++) { const q = i / 10 * PI * 2; o2.silindir(Y.celik, 0.017, 0.045, 6, [cift ? 0.085 : 0.075, Math.cos(q) * 0.19, Math.sin(q) * 0.19], { pah: 0 }); }
    };
    o.kemik = kemikler.push(t) - 1; if (s > 0) yaz(o); else o.yer(null, () => yaz(o), [-1, 1, 1]);
  }

  // ---- damper kasası (iç ölçü: x ±1,13, z 0,1…4,33, taban 0,19; santiye-ocak.js KASA ile aynı) ----
  o.kemik = DAM;
  o.kutu(Y.sari, 2.4, 0.07, 4.36, [0, 0.155, 2.21]); for (const s of [1, -1]) o.kutu(Y.koyu, 0.1, 0.16, 4.3, [s * 0.42, 0.04, 2.15]); for (let i = 0; i < 7; i++) o.kutu(Y.koyu, 2.3, 0.08, 0.07, [0, 0.08, 0.3 + i * 0.65]);
  for (const s of [1, -1]) {
    o.kutu(Y.sari, 0.05, 1.3, 4.32, [s * 1.158, 0.84, 2.21], { pah: 0.01 }); o.kutu(Y.sari, 0.15, 0.12, 4.5, [s * 1.2, 1.52, 2.24], { pah: 0.025 }); o.kutu(Y.sari, 0.12, 0.13, 4.44, [s * 1.2, 0.2, 2.22], { pah: 0.02 });
    for (let i = 0; i < 6; i++) o.kutu(Y.sari, 0.1, 1.22, 0.13, [s * 1.225, 0.86, 0.14 + i * 0.84], { pah: 0.022, bic: (x, y) => (x * s > 0 && y < 0 ? [-s * 0.025, 0, 0] : null) });
    o.kutu(Y.koyu, 0.05, 0.2, 0.3, [s * 1.2, 1.6, 0.06], { pah: 0.02 }); for (let i = 0; i < 4; i++) o.kutu(Y.sinyal, 0.012, 0.035, 0.1, [s * 1.264, 0.2, 0.55 + i * 1.1]);
    for (let i = 0; i < 4; i++) o.kutu(Y.koyu, 0.05, 0.02, 0.3, [s * 1.27, 0.5 + i * 0.3, 3.92]);
  }
  o.kutu(Y.sari, 2.38, 1.44, 0.06, [0, 0.9, 4.37], { pah: 0.012 }); for (const x of [-0.8, -0.4, 0.4, 0.8]) o.kutu(Y.sari, 0.1, 1.4, 0.06, [x, 0.9, 4.42], { pah: 0.014 });
  // kabin üstü siperi: öne yükselen sac + nervür
  o.profil(Y.sari, [[4.34, 1.6], [4.44, 1.6], [4.72, 1.98], [5.62, 2.06], [5.62, 2.11], [4.68, 2.04]], 2.4, null, { pah: 0.008 }); for (const x of [-1.15, -0.4, 0.4, 1.15]) o.profil(Y.sari, [[4.42, 1.52], [4.74, 1.92], [5.5, 1.99], [5.5, 2.06], [4.7, 2.0], [4.38, 1.62]], 0.05, [x, 0, 0], { pah: 0.006 });
  o.kutu(Y.koyu, 0.3, 0.2, 0.12, [0, 1.3, 4.5], { pah: 0.02 }); o.silindir(Y.koyu, 0.07, 1.1, 12, [0, 0, 0]);
  // arka kapak
  o.kemik = KAP; o.kutu(Y.sari, 2.24, 1.3, 0.06, [0, -0.66, 0], { pah: 0.012 }); for (const x of [-0.85, -0.28, 0.28, 0.85]) o.kutu(Y.sari, 0.11, 1.24, 0.06, [x, -0.66, -0.05], { pah: 0.014 }); for (const y of [-0.08, -1.24]) o.kutu(Y.sari, 2.24, 0.12, 0.08, [0, y, -0.05], { pah: 0.016 });
  o.silindir(Y.celik, 0.045, 2.5, 12, [0, 0.02, 0]); for (const s of [1, -1]) o.kutu(Y.koyu, 0.05, 0.16, 0.1, [s * 1.12, -0.02, 0], { pah: 0.014 });
  uyariSeridi(o, 0.9, 0.12, [0, -0.66, -0.088, 0, PI, 0]);

  // ---- ön teleskopik kaldırma silindiri (4 kademe) ----
  const ucD = new THREE.Object3D(); ucD.position.set(0, 1.3, 4.59); damper.add(ucD);
  const sil = pistonKur(grup, [0, 0.86, 1.24], ucD, 3); sil.govdeBoy = 1.5;
  const sk = kemikler.length; kemikler.push(...sil.kemikler);
  [0.105, 0.088, 0.071].forEach((r, i) => { o.kemik = sk + i; o.boylama(i ? Y.krom : Y.koyu, r, 1.5, 16, 0, 0, 0.75, { pah: 0.01 }); o.boylama(Y.celik, r * 1.08, 0.07, 16, 0, 0, 1.47, { pah: 0.01 }); });
  o.kemik = sk + 3; o.boylama(Y.krom, 0.054, 1.4, 14, 0, 0, -0.7, { pah: 0 }); o.silindir(Y.celik, 0.07, 0.3, 12);
  o.kemik = 0; o.kutu(Y.koyu, 0.4, 0.16, 0.2, [0, 0.86, 1.24], { pah: 0.02 });

  // ---- cam, sürücü ----
  const c = new Orgu(), CAM = Y.siyah;
  for (const s of [1, -1]) c.profil(CAM, camDelik, 0.01, [s * (KB / 2 - 0.03), 0, 0], { pah: 0 });
  c.kutu(CAM, KB - 0.2, 0.86, 0.01, [0, 2.42, 3.29, -0.257]);
  const cam = duzAg(c, 'cam', makineCam(), false); cam.renderOrder = 2; grup.add(cam);
  const operator = operatorKur({ eller: [[0.19, 0.27, 0.5], [-0.19, 0.27, 0.5]], ayak: 0.7, baret: '#e9e6dc' }); operator.position.set(0.56, 1.94, 1.98); grup.add(operator);
  const govde = govdeAgi(o, grup, kemikler, 'kamyon_govde', [0, 2.0, 0, 5.4]);

  // ---- kasadaki yük: alttan üste dolan toprak topları (doluluk kadarı görünür) ----
  const KTN = AYAR.mobil ? 420 : 720;
  const kasaToplar = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true }), KTN);
  kasaToplar.name = 'kasa_yuku'; kasaToplar.castShadow = kasaToplar.receiveShadow = true; kasaToplar.frustumCulled = false;
  {
    const q = new THREE.Object3D(), r = new THREE.Color(), dizi = [], kat = AYAR.mobil ? 1.24 : 1; let t = 11;
    const rnd = () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
    for (let i = 0; i < KTN; i++) {
      const x = (rnd() - 0.5) * 2.0, z = 0.45 + rnd() * 3.6, tepe = 1.3 * Math.pow(Math.max(0, 1 - (x / 1.12) ** 2), 0.7) * Math.pow(Math.max(0, 1 - ((z - 2.25) / 2.05) ** 2), 0.5);
      dizi.push({ x, z, y: 0.2 + rnd() * Math.max(0.15, tepe), r: (0.09 + rnd() * 0.1) * kat });
    }
    dizi.sort((a, b) => a.y - b.y).forEach((d, i) => { q.position.set(d.x, d.y, d.z); q.rotation.set(rnd() * 6, rnd() * 6, 0); q.scale.set(d.r, d.r * 0.8, d.r); q.updateMatrix(); kasaToplar.setMatrixAt(i, q.matrix); kasaToplar.setColorAt(i, r.set('#ad8e66').multiplyScalar(0.75 + rnd() * 0.5)); });
  }
  kasaToplar.count = 0; kasaToplar.visible = false; damper.add(kasaToplar);
  // yükleme halkası: kepçe doluyken kasanın üstünde belirir
  const hedefHalka = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.32, 24).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#4fe07d', side: THREE.DoubleSide, transparent: true, opacity: 0.78 }));
  hedefHalka.material.userData.outlineParameters = { visible: false }; hedefHalka.position.set(0, 1.62, 2.22); hedefHalka.visible = false; damper.add(hedefHalka);
  const kasaMerkez = new THREE.Object3D(), arkaUcu = new THREE.Object3D(); kasaMerkez.position.set(0, 1.15, 2.22); arkaUcu.position.set(0, 0.25, -0.78); damper.add(kasaMerkez, arkaUcu);

  let damperAci = 0;
  function damperAyarla(a) { damperAci = Math.max(0, Math.min(0.84, a)); damper.rotation.x = -damperAci; arkaKapak.rotation.x = damperAci * 1.12; sil.guncelle(); }
  damperAyarla(0);
  return {
    grup, tekerler, damper, hedefHalka, operator, govde,
    get damperAci() { return damperAci; }, damperAyarla,
    kabinGoz(h) { grup.updateWorldMatrix(true, false); return h.set(0.56, 2.6, 2.32).applyMatrix4(grup.matrixWorld); },
    yukOran(oran) { const k = Math.max(0, Math.min(1, oran)); kasaToplar.visible = k > 0.01; kasaToplar.count = Math.round(k * KTN); },
    kasaDunyaKonum(v = new THREE.Vector3()) { grup.updateMatrixWorld(true); return kasaMerkez.getWorldPosition(v); },
    arkaDokumKonum(v = new THREE.Vector3()) { grup.updateMatrixWorld(true); return arkaUcu.getWorldPosition(v); },
  };
}
