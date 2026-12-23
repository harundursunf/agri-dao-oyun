// Şantiyenin kepçesi, dozeri ve damperli kamyonu (kodla, marka/logo yok). Her makine: gövde tek çizim (makine-orgu.js,
// iskeletli), iki palet, cam, operatör ve toprak ayrı. Arayüz santiye.js'in eski işlevleriyle aynıdır; kipler/santiye.js kullanır.
// Eksenler: +Z ileri, +X sol. Kepçe 20 t, dozer 18 t, kamyon 3 dingilli sınıfı ölçülerindedir.
import * as THREE from './lib/three.module.js';
import { makineSurucu } from './makine-surucu.js';
import { AYAR } from './sahne.js';
import { Orgu, yuvar, serit, egri, yayNokta, makineBoya, makineCam, govdeAgi, duzAg, pistonKur, operatorKur, ortamAgi } from './makine-orgu.js';
import { Y, civata, civataSira, civataHalka, pimBasi, kapak, izgara, lambaKoy, farYuvarlak, camLamba, tepeLambasi, uyariSeridi, basamak, tutamak, platform, hortumlar, koltukKoy, direksiyon, pedal, pano, yanginTupu, ayna, silecek, lastik, toprakYigini, kesekGeo } from './makine-parca.js';

const PI = Math.PI;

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
function paletKur(o, kok, kemikler, sx, { uzunluk, yukseklik, en, makara = 7, tasiyici = 2, yuz = Y.sari }, H) {
  const g = new THREE.Group(); g.position.set(sx, 0, 0); kok.add(g);
  const dis = Math.sign(sx), r = yukseklik * 0.46, ym = r + 0.05, yarim = uzunluk * 0.5 - r, R = r + 0.03, ri = r - 0.055;
  const cer = new THREE.Object3D(); cer.position.set(0, ym, -yarim); g.add(cer);
  const kg = kemikler.push(g) - 1, kc = kemikler.push(cer) - 1;
  H.almaz.push(kc); H.kutular.push([sx - en / 2, 0, -yarim, sx + en / 2, 0.06, yarim], [sx - en / 2, ym + R - 0.05, -yarim, sx + en / 2, ym + R + 0.04, yarim]); // akan paletin gölgesi
  // çerçeve: yandan bakınca iki ucu daralan kiriş, dış yüzünde kapak ve basamak
  o.kemik = kg;
  o.profil(yuz, yuvar([[-yarim * 0.72, ym - 0.13], [yarim * 0.7, ym - 0.13], [yarim * 0.98, ym - 0.06], [yarim * 0.98, ym + 0.06], [yarim * 0.68, ym + 0.15], [-yarim * 0.62, ym + 0.15], [-yarim * 0.78, ym + 0.05]], 0.05), en * 0.56);
  o.profil(Y.koyu, yuvar([[-yarim * 0.7, 0.13], [yarim * 0.72, 0.13], [yarim * 0.66, 0.3], [-yarim * 0.64, 0.3]], 0.03), en * 0.66, null, { pah: 0.012 });
  o.yer([dis * en * 0.281, ym + 0.01, 0, 0, dis * PI / 2, 0], () => { // çerçevenin dış yüzü: gres kapağı, basamak, cıvatalar, taşıma halkası
    kapak(o, 0.34, 0.15, [-dis * yarim * 0.05, 0, 0], { yuz, r: 0.03, kol: false, mentese: 0 }); civataSira(o, [-dis * yarim * 0.05 - 0.145, 0.05, 0.018], [-dis * yarim * 0.05 + 0.145, 0.05, 0.018], 2, 0.009); civataSira(o, [-dis * yarim * 0.05 - 0.145, -0.05, 0.018], [-dis * yarim * 0.05 + 0.145, -0.05, 0.018], 2, 0.009);
    for (const k of [-1, 1]) { o.kutu(yuz, 0.05, 0.16, 0.05, [k * yarim * 0.42, 0, 0.02], { pah: 0.01 }); o.kutu(Y.koyu, 0.2, 0.05, 0.03, [k * yarim * 0.62, 0.02, 0.015], { pah: 0.008 }); }
  });
  for (let i = 0; i < makara; i++) { const z = -yarim * 0.8 + (i / (makara - 1)) * yarim * 1.6; o.kutu(Y.koyu, en * 0.60, 0.07, 0.12, [0, 0.262, z], { pah: 0.01 }); civata(o, 0, 0, 0, 0.014, [dis * en * 0.302, 0.262, z - 0.035, 0, dis * PI / 2, 0]); civata(o, 0, 0, 0, 0.014, [dis * en * 0.302, 0.262, z + 0.035, 0, dis * PI / 2, 0]); }
  for (const k of [-0.34, 0.34]) o.kutu(Y.palet, 0.035, 0.13, 0.42, [dis * 0.215, 0.2, yarim * k], { pah: 0.01 }); // zincir kılavuzu
  o.yer([dis * en * 0.29, ym, yarim * 0.93, 0, dis * PI / 2, 0], () => { o.kutu(yuz, 0.3, 0.17, 0.045, [dis * 0.1, 0, 0], { pah: 0.014 }); o.boylama(Y.koyu, 0.075, 0.05, 16, 0, 0, 0.03, { pah: 0.01 }); civataHalka(o, 0.052, 6, 0.008, [0, 0, 0.055]); });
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
  o.kemik = kg; o.silindir(Y.koyu, r * 0.42, en * 0.3, 20, [-dis * en * 0.2, ym, -yarim]); o.torna(yuz, dis > 0 ? [[en * 0.27, 0.19], [en * 0.33, 0.185], [en * 0.36, 0.15], [en * 0.36, 0]] : [[-en * 0.36, 0], [-en * 0.36, 0.15], [-en * 0.33, 0.185], [-en * 0.27, 0.19]], 24, [0, ym, -yarim]); civataHalka(o, 0.165, 10, 0.010, [dis * en * 0.335, ym, -yarim, 0, dis * PI / 2, 0]); // yürüyüş motoru kapağı
  // pabuçlar
  const duz = yarim * 2, yay = PI * R, CEVRE = 2 * duz + 2 * yay, adet = Math.round(CEVRE / 0.203);
  const im = new THREE.InstancedMesh(pabucGeometrisi(), makineBoya('ornek'), adet); im.name = 'palet'; im.castShadow = im.receiveShadow = true; ortamAgi(im);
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

// ============================================================ 1) Paletli ekskavatör ============================================================
const KOVA_GORUNUR = (a) => 0.95 + 1.2 * a; // kova silindiri dört çubuklu bağlantıyla kovayı eklem açısından daha çok döndürür
export function kepceOlustur() {
  Orgu.sade = !!AYAR.mobil;
  const grup = new THREE.Group(); grup.name = 'kepce'; grup.rotation.order = 'YXZ';
  const kemikler = [grup], o = new Orgu({ yerKiri: true }), H = { almaz: [], disi: [], kutular: [] }, R = PI / 2;
  const kabinGrup = new THREE.Group(); kabinGrup.position.set(0, 1.02, 0); grup.add(kabinGrup);
  const bom = new THREE.Group(); bom.position.set(-0.28, 0.98, 1.05); kabinGrup.add(bom);
  const arm = new THREE.Group(); arm.position.set(0, 2.08, 4.68); bom.add(arm);
  const kova = new THREE.Group(); kova.position.set(0, -2.76, 0.42); arm.add(kova);
  const KAB = kemikler.push(kabinGrup) - 1, BOM = kemikler.push(bom) - 1, ARM = kemikler.push(arm) - 1, KOVA = kemikler.push(kova) - 1;

  // ---- alt yürüyüş takımı ----
  const paletler = [-1.28, 1.28].map((sx) => paletKur(o, grup, kemikler, sx, { uzunluk: 4.45, yukseklik: 0.8, en: 0.62 }, H));
  o.kemik = 0;
  o.profilZ(Y.sari, yuvar([[-0.72, 0.4], [0.72, 0.4], [0.86, 0.56], [0.62, 0.74], [-0.62, 0.74], [-0.86, 0.56]], 0.05), 1.5, [0, 0, 0]);
  for (const sx of [1, -1]) for (const sz of [1, -1]) o.alti(Y.sari, [[sx * 0.55, 0.42, sz * 0.35], [sx * 1.08, 0.36, sz * 0.85], [sx * 0.55, 0.72, sz * 0.35], [sx * 1.08, 0.58, sz * 0.85], [sx * 0.4, 0.42, sz * 0.72], [sx * 1.08, 0.36, sz * 1.25], [sx * 0.4, 0.72, sz * 0.72], [sx * 1.08, 0.58, sz * 1.25]], 0.025);
  o.dikey(Y.palet, 0.74, 0.1, 36, 0, 0.8, 0); o.dikey(Y.siyah, 0.7, 0.14, 32, 0, 0.92, 0); civataHalka(o, 0.70, 28, 0.013, [0, 0.852, 0, -R, 0, 0]); civataHalka(o, 0.30, 8, 0.014, [0, 0.55, 0.755]); o.kutu(Y.koyu, 0.5, 0.2, 0.02, [0, 0.56, 0.756], { pah: 0.006 });
  for (const s of [1, -1]) { basamak(o, s * 1.66, 0.52, 0.3, 0.12); hortumlar(o, [[s * 0.25, 0.72, -0.62], [s * 0.6, 0.66, -0.95], [s * 0.98, 0.5, -1.5], [s * 1.12, 0.47, -1.78]], 0.018, 3, 0.045, [0, 0.7, 0.7]); }

  // ---- üst yapı ----
  o.kemik = KAB;
  o.profil(Y.koyu, yuvar([[-2.1, 0.02], [1.2, 0.02], [1.46, 0.1], [1.46, 0.24], [-2.1, 0.24]], 0.03), 2.5);
  for (const s of [1, -1]) civataSira(o, [s * 1.252, 0.13, -1.6], [s * 1.252, 0.13, 1.1], 12, 0.011, [0, s * R, 0]);
  // karşı ağırlık: üstten bakınca yuvarlak arkalı döküm
  const agir = (d) => yuvar([[-1.28 + d, -1.72], [1.28 - d, -1.72], [1.28 - d, -2.2, 0.1], [0.98 - d, -2.68 + d, 0.42], [-0.98 + d, -2.68 + d, 0.42], [-1.28 + d, -2.2, 0.1]], 0.04, 5);
  o.profilY(Y.koyu, agir(0), 0.86, [0, 0.55, 0], { pah: 0.05, yum: 0.6 }); o.profilY(Y.koyu, agir(0.05), 0.2, [0, 1.07, 0], { pah: 0.06, yum: 0.6 }); o.profilY(Y.siyah, agir(0.03), 0.02, [0, 0.978, 0], { pah: 0, yum: 0.6 });
  uyariSeridi(o, 1.5, 0.13, [0, 0.27, -2.6815, 0, PI, 0]); o.etiket(Y.koyu, 'santiye_b', 1.36, [0, 0.72, -2.683, 0, PI, 0]); for (const s of [1, -1]) { o.etiket(Y.koyu, 'u_ezilme', 0.2, [s * 1.283, 0.62, -1.96, 0, s * R, 0]); uyariSeridi(o, 0.36, 0.09, [s * 1.283, 0.27, -1.95, 0, s * R, 0], 'sk_serit'); }
  for (const s of [1, -1]) { o.dikey(Y.celik, 0.05, 0.05, 10, s * 0.55, 1.19, -2.2); o.geo(Y.celik, new THREE.TorusGeometry(0.05, 0.016, 8, 16), [s * 0.55, 1.25, -2.2, 0, R, 0]); camLamba(o, 'l_kirmizi', 0.15, 0.065, [s * 1.045, 0.86, -2.475, 0, PI - s * 0.82, 0]); }
  // motor bölmesi: üst kenarları yuvarlak gövde + kabaran kaput; menteşeli kapaklar, yürüme sacı
  o.profilZ(Y.sari, yuvar([[-1.25, 0.24, 0.02], [1.25, 0.24, 0.02], [1.25, 1.16, 0.16], [-1.25, 1.16, 0.16]], 0.1, 4), 1.36, [0, 0, -1.04]);
  o.profilZ(Y.sari, yuvar([[-0.98, 1.12, 0.01], [0.5, 1.12, 0.01], [0.42, 1.4, 0.12], [-0.9, 1.4, 0.12]], 0.1, 4), 1.24, [0, 0, -1.06]);
  kapak(o, 1.08, 0.94, [-0.24, 1.399, -1.02, -R, 0, 0], { mentese: 0, kol: false, r: 0.06, panjur: [0, 0.20, 0.8, 0.36, 9] }); for (const s of [1, -1]) o.boru(Y.koyu, [[-0.24 + s * 0.36, 1.41, -0.66], [-0.24 + s * 0.36, 1.45, -0.66], [-0.24 + s * 0.24, 1.45, -0.66], [-0.24 + s * 0.24, 1.41, -0.66]], 0.009, 6, 9, true); o.etiket(Y.sari, 'sicak', 0.17, [0.12, 1.4185, -0.72, -R, 0, 0]);
  kapak(o, 0.62, 0.72, [1.251, 0.67, -1.36, 0, R, 0], { panjur: [0, 0.05, 0.5, 0.46, 9], mentese: 1 }); kapak(o, 0.6, 0.72, [1.251, 0.67, -0.71, 0, R, 0], { mentese: 1, etiket: ['el', 0.17, 0.12, 0.24] });
  kapak(o, 0.62, 0.72, [-1.251, 0.67, -1.36, 0, -R, 0], { panjur: [0, 0.05, 0.5, 0.46, 9], mentese: -1 }); kapak(o, 0.6, 0.72, [-1.251, 0.67, -0.71, 0, -R, 0], { mentese: -1, etiket: ['basinc', 0.17, -0.12, 0.24] }); o.etiket(Y.sari, 'no_kepce', 0.42, [1.27, 0.50, -0.70, 0, R, 0]); o.etiket(Y.sari, 'filo0', 0.28, [-1.27, 0.50, -0.70, 0, -R, 0]);
  platform(o, 0.58, 1.2, [0.88, 1.167, -1.04]);
  // sağ ön: yakıt + yağ deposu, basamaklı alet dolabı
  o.profil(Y.sari, yuvar([[-0.36, 0.24, 0.02], [0.52, 0.24, 0.02], [0.52, 1.08], [-0.36, 1.16]], 0.07, 4), 0.78, [-0.86, 0, 0]);
  o.profil(Y.sari, yuvar([[0.54, 0.24, 0.02], [1.38, 0.24, 0.02], [1.38, 0.52], [0.98, 0.56], [0.94, 0.82], [0.54, 0.86]], 0.05, 3), 0.7, [-0.9, 0, 0]);
  for (const [y, z] of [[0.55, 1.18], [0.86, 0.74], [1.13, 0.2]]) platform(o, 0.52, 0.30, [-0.9, y + 0.006, z]);
  kapak(o, 0.3, 0.2, [-1.251, 0.39, 1.16, 0, -R, 0], { r: 0.02 }); kapak(o, 0.3, 0.44, [-1.251, 0.52, 0.75, 0, -R, 0], { r: 0.02 }); o.etiket(Y.sari, 'motorin', 0.2, [-1.2515, 0.98, 0.34, 0, -R, 0]); o.etiket(Y.sari, 'hidrolik', 0.24, [-1.2515, 0.98, -0.12, 0, -R, 0]);
  o.kutu(Y.siyah, 0.012, 0.30, 0.06, [-1.254, 0.62, 0.02], { pah: 0.003 }); o.kutu(Y.sinyal, 0.006, 0.24, 0.014, [-1.261, 0.62, 0.02]); // yağ seviye camı
  o.dikey(Y.siyah, 0.062, 0.05, 18, -1.05, 1.17, -0.1); o.dikey(Y.siyah, 0.045, 0.03, 14, -1.05, 1.205, -0.1); o.dikey(Y.celik, 0.045, 0.05, 14, -0.66, 1.17, -0.12);
  tutamak(o, [[-1.2, 0.5, 1.3], [-1.2, 1.35, 1.3], [-1.2, 1.35, 0.95], [-1.2, 1.68, 0.5], [-1.2, 1.68, -0.6], [-1.2, 1.16, -0.75]], Y.koyu, 0.02); tutamak(o, [[-1.2, 1.1, 0.3], [-1.2, 1.68, 0.3]], Y.koyu, 0.018); tutamak(o, [[-1.2, 0.92, 1.05], [-1.2, 1.12, 0.98], [-1.2, 1.36, 0.56], [-1.2, 1.38, -0.7]], Y.koyu, 0.014);
  tutamak(o, [[1.16, 1.16, -0.45], [1.16, 1.5, -0.45], [1.16, 1.5, -1.62], [1.16, 1.14, -1.62]], Y.koyu, 0.018); tutamak(o, [[1.16, 1.14, -1.04], [1.16, 1.5, -1.04]], Y.koyu, 0.018); tutamak(o, [[1.16, 1.32, -0.45], [1.16, 1.32, -1.62]], Y.koyu, 0.014);
  // egzoz ve hava filtresi
  o.dikey(Y.koyu, 0.115, 0.46, 20, -0.62, 1.6, -1.42, { pah: 0.03 }); for (const y of [1.44, 1.76]) o.torna(Y.celik, [[-0.012, 0.117], [0, 0.121], [0.012, 0.117]], 20, [-0.62, y, -1.42, 0, 0, R]); o.boru(Y.celik, [[-0.62, 1.8, -1.42], [-0.62, 2.05, -1.42], [-0.62, 2.18, -1.48], [-0.62, 2.24, -1.62]], 0.055, 12, 12); o.boru(Y.siyah, [[-0.62, 2.2, -1.53], [-0.62, 2.243, -1.628]], 0.048, 12, 1);
  o.dikey(Y.siyah, 0.055, 0.3, 12, 0.16, 1.5, -1.42); o.torna(Y.siyah, [[1.62, 0.05], [1.64, 0.13], [1.72, 0.135], [1.75, 0.10], [1.80, 0.085], [1.82, 0]], 20, [0.16, 0, -1.42, 0, 0, R]);
  // bom ayağı kulakları
  for (const s of [1, -1]) { o.profil(Y.sari, yuvar([[0.1, 0.22, 0], [1.5, 0.22, 0], [1.42, 0.62], [1.22, 1.14, 0.14], [0.92, 1.16, 0.14], [0.42, 0.6]], 0.08), 0.07, [-0.28 + s * 0.31, 0, 0]); pimBasi(o, 0.09, [-0.28 + s * 0.352, 0.98, 1.05, 0, s * R, 0]); pimBasi(o, 0.072, [-0.28 + s * 0.51, 0.4, 1.4, 0, s * R, 0]); }
  o.silindir(Y.celik, 0.075, 0.68, 16, [-0.28, 0.98, 1.05]); o.silindir(Y.celik, 0.06, 1.02, 14, [-0.28, 0.4, 1.4]);
  o.kutu(Y.koyu, 0.5, 0.5, 0.42, [-0.28, 0.48, 0.34], { pah: 0.03 }); o.kutu(Y.acik, 0.42, 0.06, 0.34, [-0.28, 0.75, 0.34], { pah: 0.012 }); // valf bloğu (hortum uçları içinde)

  // ---- kabin ----
  const kx = 0.76, ke = 0.98, kyan = yuvar([[-0.3, 0.26, 0.04], [1.36, 0.26, 0.06], [1.46, 0.62, 0.08], [1.42, 1.12, 0.1], [1.2, 2.12, 0.1], [1.06, 2.26, 0.1], [-0.2, 2.26, 0.12], [-0.32, 2.1, 0.06]], 0.06);
  for (const s of [1, -1]) o.profil(Y.koyu, kyan, 0.055, [kx + s * (ke / 2 - 0.028), 0, 0], { pah: 0.014, delik: [
    yuvar([[-0.2, 1.06], [-0.2, 2.1], [0.1, 2.1], [0.1, 1.06]], 0.05), yuvar([[0.17, 0.98], [0.17, 2.1], [1.08, 2.1], [1.3, 1.1], [1.3, 0.98]], 0.06), ...(s > 0 ? [yuvar([[0.62, 0.42], [0.62, 0.9], [1.32, 0.9], [1.35, 0.64], [1.26, 0.42]], 0.05)] : [])] });
  kapak(o, 0.42, 0.56, [kx + ke / 2 - 0.004, 0.62, 0.37, 0, R, 0], { mentese: 0, kol: false, r: 0.03 }); kapak(o, 0.34, 0.62, [kx + ke / 2 - 0.004, 0.64, -0.05, 0, R, 0], { mentese: 0, kol: false, r: 0.03, etiket: ['ezilme', 0.2, 0, 0.12] });
  o.kutu(Y.siyah, 0.03, 0.05, 0.17, [kx + ke / 2 + 0.012, 0.955, 0.33], { pah: 0.01 }); for (const y of [0.6, 1.5]) { o.dikey(Y.koyu, 0.018, 0.1, 8, kx + ke / 2 + 0.006, y, 0.135, { pah: 0 }); } o.kutu(Y.siyah, 0.006, 1.86, 0.012, [kx + ke / 2 + 0.001, 1.2, 0.145], { pah: 0 });
  o.kutu(Y.koyu, ke, 0.1, 1.7, [kx, 0.3, 0.54]); // taban
  o.kutu(Y.koyu, ke - 0.06, 0.8, 0.05, [kx, 0.66, -0.28]); o.kutu(Y.koyu, ke - 0.06, 0.12, 0.05, [kx, 2.16, -0.27]); // arka duvar (üstü cam)
  o.kutu(Y.koyu, ke - 0.06, 0.09, 0.05, [kx, 1.03, 1.43, 0.18]); o.kutu(Y.koyu, ke - 0.06, 0.07, 0.05, [kx, 0.31, 1.38]); o.kutu(Y.koyu, ke - 0.06, 0.08, 0.06, [kx, 2.15, 1.17, 0.21]); // ön cam çıtaları
  o.profil(Y.sari, yuvar([[-0.36, 2.24, 0.02], [1.16, 2.24, 0.02], [1.12, 2.34, 0.05], [0.8, 2.38, 0.2], [-0.28, 2.36, 0.08]], 0.03), ke + 0.05, [kx, 0, 0], { pah: 0.03 });
  o.kutu(Y.siyah, 0.56, 0.02, 0.5, [kx, 2.378, 0.2], { pah: 0.006 }); o.kutu(Y.sari, 0.52, 0.03, 0.46, [kx, 2.39, 0.2], { pah: 0.012 }); o.boru(Y.koyu, [[kx - 0.1, 2.4, 0.3], [kx - 0.1, 2.44, 0.3], [kx + 0.1, 2.44, 0.3], [kx + 0.1, 2.4, 0.3]], 0.01, 6, 9, true); o.kutu(Y.siyah, ke - 0.1, 0.02, 0.2, [kx, 2.2, 1.27, 0.35], { pah: 0.004 }); // tavan kapağı, yağmur siperi
  for (const s of [1, -1]) lambaKoy(o, [kx + s * 0.36, 2.45, 0.98, 0.12, 0, 0], 0.17, 0.11, { ayak: 0.03 }); lambaKoy(o, [kx - 0.34, 2.44, -0.3, 0.1, PI, 0], 0.15, 0.1, { ayak: 0.03 });
  tepeLambasi(o, kx + 0.3, 2.4, -0.18); o.boru(Y.siyah, [[kx - 0.42, 2.36, -0.24], [kx - 0.46, 2.7, -0.42], [kx - 0.5, 3.0, -0.72]], 0.005, 5, 8);
  silecek(o, [kx - 0.3, 1.09, 1.462], [kx - 0.02, 1.52, 1.375], 0.62);
  tutamak(o, [[1.25, 1.95, 1.18], [1.44, 1.98, 1.3], [1.47, 1.98, 1.31]], Y.siyah, 0.012); ayna(o, [1.5, 1.80, 1.32, 0, -0.12, 0], 0.19, 0.34); tutamak(o, [[-1.2, 1.35, 1.3], [-1.4, 1.6, 1.36], [-1.43, 1.6, 1.37]], Y.siyah, 0.012); ayna(o, [-1.44, 1.72, 1.38, 0, 0.2, 0], 0.19, 0.34);
  tutamak(o, [[kx + ke / 2 + 0.02, 0.62, 1.36], [kx + ke / 2 + 0.07, 0.62, 1.38], [kx + ke / 2 + 0.07, 1.25, 1.34], [kx + ke / 2 + 0.02, 1.25, 1.32]], Y.siyah, 0.015); tutamak(o, [[kx + ke / 2 + 0.01, 1.1, 0.04], [kx + ke / 2 + 0.065, 1.1, 0.04], [kx + ke / 2 + 0.065, 1.75, 0.04], [kx + ke / 2 + 0.01, 1.75, 0.04]], Y.siyah, 0.013);
  // kabin içi: koltuk ve konsollar, yürüyüş kolları ve pedalları, ekran, düğmeli sağ konsol, arka raf, güneşlik
  koltukKoy(o, kx, 0.72, 0.28); o.kutu(Y.paspas, ke - 0.12, 0.014, 0.86, [kx, 0.357, 0.86]);
  for (const s of [1, -1]) { o.cubuk(Y.koyu, [kx + s * 0.09, 0.4, 1.14], [kx + s * 0.09, 0.84, 1.08], 0.012, 0.012, 8); o.torna(Y.siyah, [[0, 0], [0, 0.017], [0.05, 0.021], [0.1, 0.017], [0.11, 0]], 10, [kx + s * 0.09, 0.80, 1.085, 0, 0, R], { yum: 0.3 }); pedal(o, kx + s * 0.1, 0.43, 1.12, 0.1, 0.2, 0); o.torna(Y.siyah, [[0, 0.045], [0.03, 0.03], [0.05, 0.014]], 10, [kx + s * 0.09, 0.365, 1.15, 0, 0, R]); }
  o.kutu(Y.ic, 0.17, 0.52, 0.66, [kx - 0.385, 0.62, 0.86], { pah: 0.03 }); o.kutu(Y.icKoyu, 0.16, 0.02, 0.60, [kx - 0.385, 0.886, 0.86, -0.0], { pah: 0.006 }); o.etiket(Y.icKoyu, 'dugmeler', 0.13, [kx - 0.385, 0.898, 0.74, -R, 0, 0]); o.etiket(Y.icKoyu, 'dugmeler', 0.13, [kx - 0.385, 0.898, 0.84, -R, 0, 0]); for (const z of [0.96, 1.03]) o.dikey(Y.krom, 0.02, 0.02, 14, kx - 0.385, 0.905, z);
  o.cubuk(Y.icKoyu, [kx - 0.385, 0.88, 1.12], [kx - 0.37, 1.1, 1.13], 0.016, 0.016, 8); pano(o, 'ekran', 0.2, [kx - 0.36, 1.2, 1.1, 0.06, 2.72, 0], { cerceve: 0.016, isik: Y.ekran });
  o.kutu(Y.ic, ke - 0.14, 0.05, 0.2, [kx, 1.04, -0.15], { pah: 0.01 }); pano(o, 'radyo', 0.18, [kx - 0.2, 2.13, 0.98, -0.5, PI, 0], { cerceve: 0.008 }); yanginTupu(o, [kx + 0.33, 0.55, -0.16]); o.kutu(Y.icAcik, ke - 0.13, 0.02, 1.2, [kx, 2.225, 0.42], { pah: 0.004 }); o.etiket(Y.icAcik, 'emniyet', 0.18, [kx + 0.24, 2.213, 0.92, R, 0, PI]); o.kutu(Y.icAcik, 0.1, 0.012, 0.16, [kx + 0.18, 2.208, 0.55]); o.dikey(Y.mavi, 0.035, 0.15, 14, kx - 0.385, 0.965, 0.60);

  // ---- bom ----
  o.kemik = BOM;
  const bomUst = egri([[-0.16, 0.06], [-0.02, 0.2], [0.5, 0.74], [1.3, 1.46], [1.95, 1.98], [2.5, 2.24], [3.3, 2.36], [4.3, 2.34]], 3), bomAlt = egri([[4.3, 1.86], [3.5, 1.68], [2.85, 1.44], [2.3, 1.08], [1.6, 0.52], [0.8, 0.0], [0.15, -0.2], [-0.12, -0.14]], 3), bomEn = () => 0.44;
  o.profil(Y.sari, [...bomAlt, ...bomUst], 0.40, null, { pah: 0.014, enF: (z) => bomEn(z) - 0.03 });
  o.profil(Y.sari, serit(bomUst, -0.022), 0.46, null, { pah: 0.005, enF: (z) => bomEn(z) + 0.02 }); o.profil(Y.sari, serit(bomAlt, -0.022), 0.46, null, { pah: 0.005, enF: (z) => bomEn(z) + 0.02 }); // üst ve alt kuşak sacı: yan sacdan taşar (kaynaklı kutu kiriş)
  for (const s of [1, -1]) {
    o.profil(Y.sari, yuvar([[3.7, 1.86], [4.35, 1.88], [4.68, 1.88, 0.18], [4.88, 2.0, 0.14], [4.88, 2.2, 0.14], [4.68, 2.3, 0.18], [4.3, 2.3], [3.7, 2.28]], 0.08), 0.05, [s * 0.205, 0, 0], { pah: 0.01 }); // uç yanakları
    o.torna(Y.sari, [[0, 0], [0, 0.16], [0.06, 0.13], [0.06, 0]], 20, [s > 0 ? 0.225 : -0.285, 0, 0]); pimBasi(o, 0.1, [s * 0.232, 2.08, 4.68, 0, s * R, 0]); pimBasi(o, 0.08, [s * 0.435, 1.48, 2.22, 0, s * R, 0]);
    o.profil(Y.sari, yuvar([[1.92, 1.24], [2.3, 1.2], [2.56, 1.5], [2.5, 1.76], [2.2, 1.8], [1.94, 1.6]], 0.12, 4), 0.026, [s * 0.216, 0, 0], { pah: 0.008 });
    o.etiket(Y.sari, 'no_kepce', 0.82, [s * 0.2075, 1.94, 3.10, 0, s * R, s * 0.12]); o.etiket(Y.sari, 'u_ezilme', 0.2, [s * 0.2065, 0.60, 1.12, 0, s * R, 0]); o.etiket(Y.sari, 'basinc', 0.18, [s * 0.2065, 2.05, 3.94, 0, s * R, 0]);
    for (let i = 0; i < 2; i++) o.boru(Y.acik, egri([[0.35, 0.74 + i * 0.05], [1.2, 1.52 + i * 0.05], [1.95, 2.11 + i * 0.05], [2.6, 2.36 + i * 0.04], [3.3, 2.47 + i * 0.04], [4.1, 2.46 + i * 0.03]], 2).map(([z, y]) => [s * (0.15 - i * 0.055), y, z]), 0.019, 8, 18);
  }
  for (const [z, y, a] of [[0.8, 1.07, 0.72], [1.6, 1.77, 0.6], [2.9, 2.42, 0.15], [3.9, 2.46, 0]]) { o.kutu(Y.koyu, 0.38, 0.045, 0.06, [0, y + 0.015, z, -a], { pah: 0.008 }); for (const s of [1, -1]) civata(o, 0, 0, 0, 0.011, [s * 0.1, y + 0.042, z, -R - a, 0, 0]); }
  for (const s of [1, -1]) for (let i = 0; i < 2; i++) { const x = s * (0.15 - i * 0.055), y = 0.74 + i * 0.05; o.boru(Y.hortum, [[x, y, 0.35], [x, y - 0.12, 0.14], [x, 0.56 + i * 0.05, -0.2], [x, 0.16, -0.5 - i * 0.04], [x, -0.28, -0.54 - i * 0.03], [x, -0.62, -0.36]], 0.024, 8, 22); o.cubuk(Y.celik, [x, y - 0.012, 0.332], [x, y + 0.055, 0.41], 0.029, 0.029, 8, true); } // borulardan sonra hortum: bom ayağının ardından valf bloğuna
  o.silindir(Y.celik, 0.07, 0.86, 16, [0, 1.48, 2.22]); // bom silindiri pimi
  for (const s of [1, -1]) o.profil(Y.sari, yuvar([[1.75, 1.8, 0], [2.4, 2.18, 0], [2.24, 2.46, 0.08], [2.06, 2.44, 0.08]], 0.05), 0.04, [s * 0.11, 0, 0], { pah: 0.008 }); // arm silindiri kulağı
  lambaKoy(o, [0.31, 1.44, 1.62, 0.1, 0, 0], 0.16, 0.12, { kafes: true }); o.kutu(Y.koyu, 0.12, 0.03, 0.05, [0.24, 1.44, 1.58]);

  // ---- arm ----
  o.kemik = ARM;
  const armK = yuvar([[-0.5, 0.68, 0.1], [-0.46, 0.4, 0.2], [-0.26, -0.3, 0.3], [0.06, -1.5, 0.2], [0.27, -2.7, 0.08], [0.33, -2.89, 0.08], [0.5, -2.9, 0.08], [0.56, -2.74, 0.08], [0.58, -2.1, 0.2], [0.5, -0.7, 0.3], [0.4, 0.1, 0.25], [0.16, 0.42, 0.2], [-0.34, 0.82, 0.08]], 0.08, 4);
  o.profil(Y.sari, armK, 0.28, null, { pah: 0.014 });
  o.profil(Y.sari, serit(egri([[-0.44, 0.28], [-0.26, -0.3], [0.06, -1.5], [0.25, -2.55]], 4), 0.02), 0.325, null, { pah: 0.005 }); o.profil(Y.sari, serit(egri([[0.585, -2.05], [0.5, -0.7], [0.415, 0.02]], 4), 0.02), 0.325, null, { pah: 0.005 });
  o.silindir(Y.celik, 0.1, 0.44, 16); o.silindir(Y.celik, 0.062, 0.42, 14, [0, 0.62, -0.38]); o.silindir(Y.celik, 0.07, 0.5, 16, [0, -2.76, 0.42]); o.silindir(Y.celik, 0.06, 0.56, 14, [0, -2.24, 0.44]);
  for (const s of [1, -1]) {
    o.profil(Y.sari, yuvar([[-0.30, 0.3], [0.10, 0.26], [0.22, 0], [0.06, -0.26], [-0.2, -0.22]], 0.1, 4), 0.02, [s * 0.148, 0, 0], { pah: 0.006 }); pimBasi(o, 0.07, [s * 0.215, 0.62, -0.38, 0, s * R, 0]); pimBasi(o, 0.082, [s * 0.255, -2.76, 0.42, 0, s * R, 0]); pimBasi(o, 0.07, [s * 0.285, -2.24, 0.44, 0, s * R, 0]);
    o.profil(Y.sari, yuvar([[0.36, 0.02, 0], [0.44, -0.62, 0], [0.6, -0.42, 0.06], [0.62, -0.2, 0.08], [0.52, -0.1, 0.08]], 0.06), 0.035, [s * 0.1, 0, 0], { pah: 0.007 }); hortumlar(o, [[s * 0.17, 0.35, -0.3], [s * 0.178, -0.2, 0.0], [s * 0.178, -0.9, 0.2], [s * 0.12, -0.75, 0.56]], 0.016, 2, 0.04, [0, 0, 1], { parca: 14 }); o.etiket(Y.sari, 'u_ezilme', 0.17, [s * 0.1415, -1.72, 0.33, 0, s * R, 0]); uyariSeridi(o, 0.36, 0.07, [s * 0.1415, -2.42, 0.42, 0, s * R, s * R], 'sk_serit');
  }
  o.silindir(Y.celik, 0.05, 0.27, 12, [0, -0.28, 0.54]);
  hortumlar(o, [[0, 0.26, -0.55], [0, 0.62, -0.74], [0, 1.02, -0.44], [0, 0.72, 0.0], [0, 0.36, 0.2]], 0.019, 4, 0.05, [1, 0, 0], { parca: 18 }); // hortum yayları: bom ucundan arma

  // ---- kova (gerçek ters kepçe kovası: ağzı makineye bakar) ----
  o.kemik = KOVA;
  const sirt = egri([[0.12, -0.2], [0.24, 0.14], [0.36, 0.33], [0.58, 0.42], [0.82, 0.33], [0.98, 0.1], [1.0, -0.2], [0.92, -0.5], [0.8, -0.74]], 4);
  o.profil(Y.kova, serit(sirt, 0.032), 1.26, null, { pah: 0.008 });
  for (const s of [1, -1]) {
    o.profil(Y.kova, sirt, 0.04, [s * 0.62, 0, 0], { pah: 0.008 }); o.profil(Y.kova, serit([[0.12, -0.2], [0.46, -0.47], [0.8, -0.74]], 0.05), 0.07, [s * 0.625, 0, 0], { pah: 0.012 }); // ağız kenarı takviyesi
    o.profil(Y.palet, yuvar([[0.62, -0.62, 0.02], [0.84, -0.72, 0.02], [0.94, -0.44, 0.03], [0.8, -0.3, 0.03]], 0.03), 0.045, [s * 0.655, 0, 0], { pah: 0.01 }); // yan kesici
    for (const [y, z] of [[-0.56, 0.75], [-0.42, 0.84]]) civata(o, 0, 0, 0, 0.022, [s * 0.678, y, z, 0, s * R, 0]);
    o.profil(Y.kova, yuvar([[-0.13, -0.08, 0.09], [0.1, -0.26, 0.02], [0.3, 0.1, 0.02], [0.5, 0.38, 0.05], [0.24, 0.5, 0.1], [0.04, 0.47, 0.1], [-0.12, 0.12, 0.1]], 0.05), 0.05, [s * 0.2, 0, 0], { pah: 0.01 }); // kulaklar
    pimBasi(o, 0.085, [s * 0.232, 0, 0, 0, s * R, 0]); pimBasi(o, 0.075, [s * 0.232, 0.395, 0.144, 0, s * R, 0]);
  }
  for (const x of [-0.46, -0.16, 0.16, 0.46]) o.profil(Y.palet, serit(egri([[0.70, 0.415], [0.90, 0.25], [1.0, 0.0], [1.0, -0.25], [0.93, -0.5]], 3), 0.045), 0.1, [x, 0.0, 0.026], { pah: 0.008 }); // sırt aşınma çubukları
  o.profil(Y.palet, [[0.76, -0.8], [0.8, -0.82], [0.95, -0.52], [0.89, -0.5]], 1.33, null, { pah: 0.008 }); // kesici ağız
  for (let i = 0; i < 5; i++) o.yer([(i - 2) * 0.285, -0.79, 0.785, 2.72], () => { // adaptör + diş (uç +Y yönünde)
    o.kutu(Y.palet, 0.1, 0.2, 0.1, [0, 0.02, 0], { pah: 0.016 }); o.kutu(Y.palet, 0.116, 0.05, 0.116, [0, 0.1, 0], { pah: 0.012 }); o.kutu(Y.asinmis, 0.092, 0.21, 0.09, [0, 0.215, 0], { pah: 0.012, bic: (x, y, z) => (y > 0 ? [-x * 0.014, 0, -z * 0.037] : null) }); o.silindir(Y.koyu, 0.013, 0.125, 8, [0, 0.1, 0], { pah: 0 });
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
  H.disi.push(...silK.flatMap((k) => [k, k + 1]));
  o.kemik = kemikler.push(kulbe) - 1; H.disi.push(o.kemik); for (const s of [1, -1]) o.profil(Y.koyu, yuvar([[-0.07, -0.07], [KL + 0.06, -0.06], [KL + 0.06, 0.06], [-0.07, 0.07]], 0.06), 0.04, [s * 0.2, 0, 0], { pah: 0.008 }); o.silindir(Y.celik, 0.05, 0.46, 12, [0, 0, KL]);
  o.kemik = kemikler.push(bag) - 1; H.disi.push(o.kemik); o.profil(Y.koyu, yuvar([[-0.08, -0.08], [BL * 0.5, -0.05], [BL + 0.08, -0.08], [BL + 0.08, 0.08], [BL * 0.5, 0.05], [-0.08, 0.08]], 0.07), 0.24, null, { pah: 0.016 });
  hazir = true; eklemleriUygula();

  // ---- cam, operatör, toprak ----
  const c = new Orgu(), CAM = Y.siyah;
  c.kutu(CAM, 0.012, 1.1, 0.34, [kx + ke / 2 - 0.02, 1.58, -0.05]); c.kutu(CAM, 0.012, 1.1, 0.34, [kx - ke / 2 + 0.02, 1.58, -0.05]);
  for (const s of [1, -1]) c.profil(CAM, [[0.15, 0.96], [0.15, 2.12], [1.1, 2.12], [1.33, 1.1], [1.33, 0.96]], 0.01, [kx + s * (ke / 2 - 0.02), 0, 0], { pah: 0 });
  c.profil(CAM, [[0.6, 0.4], [0.6, 0.92], [1.34, 0.92], [1.37, 0.64], [1.28, 0.4]], 0.01, [kx + ke / 2 - 0.02, 0, 0], { pah: 0 });
  c.kutu(CAM, ke - 0.1, 1.05, 0.01, [kx, 1.6, 1.305, -0.215]); c.kutu(CAM, ke - 0.1, 0.62, 0.01, [kx, 0.68, 1.44, 0.03]); c.kutu(CAM, ke - 0.1, 1.05, 0.01, [kx, 1.6, -0.28]);
  const cam = duzAg(c, 'cam', makineCam(), false); cam.renderOrder = 2; kabinGrup.add(cam);
  const operator = operatorKur({ eller: [[0.36, 0.33, 0.24], [-0.36, 0.33, 0.24]], ayak: 0.74 }); operator.position.set(kx, 0.86, 0.3); kabinGrup.add(operator);
  const surucu = makineSurucu({ kok: kabinGrup, goz: [kx, 1.58, 0.30], taban: 0.365, merkez: [kx, 1.085, 0.57], R: 0.38, kollu: true, operator });
  const toprak = toprakYigini('#7d6243', 0.56, 0.4, 0.44, 3); toprak.position.set(0, -0.12, 0.6); toprak.rotation.x = -0.75; toprak.visible = false; kova.add(toprak);
  const govde = govdeAgi(o, grup, kemikler, 'kepce_govde', [0, 2.6, 2.2, 8.2], H);

  // kazma noktası: kovanın ortası, yüksekliği kovanın en alçak yeri (dişler ya da sırt)
  const uclar = [[0, -0.98, 0.72], [0, -0.2, 1.02], [0, 0.42, 0.58], [0, 0.1, 0.98], [0, -0.55, 0.92]].map((q) => new THREE.Vector3(...q)), v = new THREE.Vector3();
  return {
    grup, paletler, kabinGrup, acilar, eklemleriUygula, operator, surucu, govde,
    kabinGoz(h) { kabinGrup.updateWorldMatrix(true, false); return h.set(kx, 1.62, 0.34).applyMatrix4(kabinGrup.matrixWorld); },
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
  const H = { almaz: [], disi: [], kutular: [] }, R = PI / 2;
  const paletler = [-1.28, 1.28].map((sx) => paletKur(o, grup, kemikler, sx, { uzunluk: 4.05, yukseklik: 0.88, en: 0.6, makara: 7, tasiyici: 1 }, H));
  o.kemik = 0;
  // gövde altı, şanzıman, denge kirişi
  o.profil(Y.koyu, yuvar([[-1.95, 0.5], [1.5, 0.46], [1.95, 0.66], [1.95, 0.9], [-1.95, 1.0]], 0.08), 1.3);
  o.silindir(Y.koyu, 0.13, 2.1, 16, [0, 0.62, 0.95]);
  // kaput: öne doğru alçalan, üstü yuvarlak
  const kaput = yuvar([[-0.62, 0.84, 0.02], [0.62, 0.84, 0.02], [0.62, 1.9, 0.16], [0.4, 2.02, 0.2], [-0.4, 2.02, 0.2], [-0.62, 1.9, 0.16]], 0.1, 5);
  o.yer([0, 0, 0.94], () => kaputCiz(o, kaput));
  for (const z of [0.06, 0.9]) o.kutu(Y.siyah, 0.9, 0.006, 0.012, [0, 2.022 - (z + 0.08) * 0.061, z, 0.06], { pah: 0 }); for (const s of [1, -1]) o.boru(Y.koyu, [[s * 0.2, 1.99, 0.42], [s * 0.2, 2.04, 0.42], [s * 0.34, 2.04, 0.42], [s * 0.34, 1.985, 0.42]], 0.009, 6, 9, true);
  // burun: kalın çerçeve + petek + ızgara
  o.profilZ(Y.sari, yuvar([[-0.68, 0.78, 0.05], [0.68, 0.78, 0.05], [0.68, 1.8, 0.14], [0.46, 1.93, 0.16], [-0.46, 1.93, 0.16], [-0.68, 1.8, 0.14]], 0.1, 5), 0.2, [0, 0, 1.94], { pah: 0.03, delik: [yuvar([[-0.55, 0.92], [0.55, 0.92], [0.55, 1.72], [-0.55, 1.72]], 0.08)] });
  izgara(o, 1.12, 0.84, 16, [0, 1.32, 1.9]); for (const x of [-0.27, 0.27]) o.kutu(Y.sari, 0.03, 0.82, 0.05, [x, 1.32, 1.96]); o.etiket(Y.sari, 'no_dozer', 0.42, [0, 1.825, 2.0425]); for (const s of [1, -1]) { civata(o, s * 0.61, 0.88, 2.04, 0.013); civata(o, s * 0.61, 1.66, 2.04, 0.013); } o.kutu(Y.koyu, 1.1, 0.12, 0.09, [0, 0.72, 2.0], { pah: 0.02 }); o.boru(Y.celik, [[-0.09, 0.72, 2.03], [-0.09, 0.72, 2.12], [0.09, 0.72, 2.12], [0.09, 0.72, 2.03]], 0.022, 8, 9, true); // çeki halkası
  for (const s of [1, -1]) {
    o.yer([s * 0.598, 0, 1.31, 0, s * (R + 0.0145), 0], () => kapak(o, 0.84, 0.76, [0, 1.35, 0], { mentese: s, panjur: [s * 0.03, 0.06, 0.6, 0.46, 9] })); o.yer([s * 0.611, 0, 0.42, 0, s * (R + 0.0145), 0], () => kapak(o, 0.8, 0.76, [0, 1.38, 0], { mentese: s, panjur: [-s * 0.16, -0.12, 0.3, 0.34, 7], etiket: ['sicak', 0.18, s * 0.12, 0.24] })); o.etiket(Y.sari, 'no_dozer', 0.36, [s * 0.6345, 1.62, 0.36, 0, s * (R + 0.0145), 0]);
    lambaKoy(o, [s * 0.5, 2.09, 1.8, 0.06, 0, 0], 0.2, 0.13, { ayak: 0.05, kafes: true }); tutamak(o, [[s * 0.5, 1.94, 0.3], [s * 0.5, 2.12, 0.3], [s * 0.5, 2.07, 1.4], [s * 0.5, 1.9, 1.4]], Y.koyu, 0.016);
  }
  // egzoz ve ön filtre
  o.dikey(Y.koyu, 0.1, 0.4, 20, 0.3, 2.16, 1.02, { pah: 0.03 }); for (const y of [2.04, 2.29]) o.torna(Y.celik, [[-0.012, 0.102], [0, 0.106], [0.012, 0.102]], 20, [0.3, y, 1.02, 0, 0, R]); o.boru(Y.celik, [[0.3, 2.35, 1.02], [0.3, 2.78, 1.02], [0.3, 2.9, 0.98], [0.3, 2.95, 0.86]], 0.055, 12, 12); o.boru(Y.siyah, [[0.3, 2.93, 0.92], [0.3, 2.953, 0.855]], 0.048, 12, 1);
  o.dikey(Y.siyah, 0.055, 0.42, 12, -0.3, 2.14, 1.1); o.torna(Y.siyah, [[2.32, 0.05], [2.34, 0.14], [2.44, 0.145], [2.47, 0.11], [2.53, 0.09], [2.55, 0]], 22, [-0.3, 0, 1.1, 0, 0, R]);
  // çamurluk platformları, depo, basamaklar
  for (const s of [1, -1]) {
    o.profil(Y.sari, serit(egri([[0.42, 1.0], [0.1, 1.14], [-0.4, 1.2], [-1.3, 1.2], [-1.9, 1.12], [-2.2, 0.9]], 3), -0.05), 0.66, [s * 1.24, 0, 0], { pah: 0.01 });
    platform(o, 0.58, 0.84, [s * 1.24, 1.262, -0.42]); basamak(o, s * 1.24, 1.09, 0.36, 0.46, 0, 0.16); civataSira(o, [s * 1.572, 1.17, -1.2], [s * 1.572, 1.17, -0.3], 5, 0.010, [0, s * R, 0]);
    o.kutu(Y.sari, 0.44, 0.5, 0.86, [s * 1.12, 1.5, -1.42], { pah: 0.05 }); kapak(o, 0.6, 0.34, [s * 1.341, 1.48, -1.42, 0, s * R, 0], { mentese: s }); o.etiket(Y.sari, s > 0 ? 'motorin' : 'hidrolik', 0.2, [s * 1.3425, 1.70, -1.42, 0, s * R, 0]); o.dikey(Y.siyah, 0.05, 0.04, 16, s * 1.16, 1.77, -1.6);
    tutamak(o, [[s * 1.5, 1.2, -0.42], [s * 1.5, 1.72, -0.42], [s * 1.36, 1.86, -0.7], [s * 1.36, 1.7, -0.96]], Y.koyu, 0.018);
  }
  o.profil(Y.sari, yuvar([[-2.2, 1.0, 0.05], [-1.7, 1.0, 0.02], [-1.66, 2.12, 0.1], [-2.02, 2.12, 0.18], [-2.24, 1.8, 0.14]], 0.08, 4), 1.5); o.dikey(Y.siyah, 0.07, 0.05, 16, 0.46, 2.14, -1.86); o.dikey(Y.siyah, 0.05, 0.03, 12, 0.46, 2.17, -1.86);
  o.etiket(Y.sari, 'santiye', 1.1, [0, 1.62, -2.2265, 0.09, PI, 0]); o.etiket(Y.sari, 'filo1', 0.26, [0.52, 1.28, -2.2085, 0.055, PI, 0]); o.etiket(Y.sari, 'kunye', 0.14, [-0.6, 1.3, -2.2095, 0.055, PI, 0]); for (const s of [1, -1]) camLamba(o, 'l_kirmizi', 0.12, 0.07, [s * 0.66, 1.92, -2.18, -0.35, PI, 0]);
  // ---- kabin: altıgen planlı, kalın ROPS direkli ----
  const kz = -0.82, kabYan = yuvar([[-1.6, 1.24, 0.03], [-0.06, 1.24, 0.03], [0.02, 1.7, 0.06], [-0.1, 2.98, 0.08], [-1.62, 2.98, 0.08]], 0.05);
  for (const s of [1, -1]) o.profil(Y.koyu, kabYan, 0.08, [s * 0.76, 0, 0], { pah: 0.018, delik: [yuvar([[-1.46, 1.9], [-1.46, 2.84], [-1.0, 2.84], [-1.0, 1.9]], 0.05), yuvar([[-0.88, 1.42], [-0.88, 2.84], [-0.24, 2.84], [-0.14, 1.72], [-0.2, 1.42]], 0.06)] });
  for (const s of [1, -1]) { kapak(o, 0.46, 0.48, [s * 0.798, 1.59, -1.23, 0, s * R, 0], { mentese: 0, kol: false, etiket: ['genel', 0.18, 0, 0.1] }); o.kutu(Y.siyah, 0.03, 0.05, 0.15, [s * 0.815, 1.95, -0.86], { pah: 0.01 }); for (const y of [1.6, 2.6]) o.dikey(Y.koyu, 0.018, 0.1, 8, s * 0.808, y, -0.155, { pah: 0 }); o.kutu(Y.siyah, 0.006, 1.6, 0.012, [s * 0.801, 2.12, -0.935], { pah: 0 }); }
  o.kutu(Y.koyu, 1.5, 0.1, 1.6, [0, 1.24, kz]); o.kutu(Y.koyu, 1.46, 0.62, 0.06, [0, 1.56, -1.58]); o.kutu(Y.koyu, 1.46, 0.5, 0.06, [0, 1.5, -0.03, 0.1]); o.kutu(Y.koyu, 1.46, 0.12, 0.07, [0, 2.92, -0.12]); o.kutu(Y.koyu, 1.46, 0.12, 0.07, [0, 2.92, -1.58]);
  for (const s of [1, -1]) { o.kutu(Y.sari, 0.17, 1.86, 0.2, [s * 0.86, 2.1, -1.72], { pah: 0.025 }); o.kutu(Y.sari, 0.24, 0.05, 0.28, [s * 0.87, 1.2, -1.72], { pah: 0.01 }); for (const q of [-0.1, 0.1]) civata(o, 0, 0, 0, 0.018, [s * 0.965, 1.226, -1.72 + q, -R, 0, 0]); civataSira(o, [s * 0.947, 2.86, -1.77], [s * 0.947, 2.86, -1.67], 2, 0.016, [0, s * R, 0]); } // ROPS direkleri
  o.kutu(Y.sari, 1.9, 0.17, 0.22, [0, 3.06, -1.72], { pah: 0.03 });
  o.profil(Y.sari, yuvar([[-1.72, 2.97, 0.02], [0.02, 2.97, 0.02], [-0.02, 3.09, 0.05], [-0.5, 3.15, 0.3], [-1.6, 3.14, 0.08]], 0.03), 1.68, null, { pah: 0.035 });
  for (const s of [1, -1]) { lambaKoy(o, [s * 0.56, 3.22, -0.12, 0.1, 0, 0], 0.17, 0.11, { ayak: 0.04 }); lambaKoy(o, [s * 0.62, 3.24, -1.74, 0.1, PI, 0], 0.17, 0.11, { ayak: 0.04 }); tutamak(o, [[s * 0.8, 2.7, -0.05], [s * 1.0, 2.72, 0.06], [s * 1.05, 2.72, 0.07]], Y.siyah, 0.013); ayna(o, [s * 1.08, 2.56, 0.08, 0, -s * 0.12, 0], 0.18, 0.3); }
  o.kutu(Y.koyu, 0.9, 0.24, 0.6, [0, 3.2, -1.05], { pah: 0.05 }); izgara(o, 0.6, 0.14, 4, [0, 3.2, -1.352, 0, PI, 0]); tepeLambasi(o, 0.62, 3.15, -1.0); silecek(o, [-0.3, 1.78, 0.025], [-0.02, 2.24, 0.0], 0.6); // klima, tepe lambası, silecek
  // kabin içi: koltuk, kollu konsollar, eğik gösterge masası, pedallar
  koltukKoy(o, 0, 1.68, -1.05); o.kutu(Y.paspas, 1.36, 0.014, 0.9, [0, 1.297, -0.62]); o.kutu(Y.ic, 1.3, 0.34, 0.26, [0, 1.60, -0.22, -0.3], { pah: 0.04 }); o.kutu(Y.icKoyu, 1.32, 0.03, 0.3, [0, 1.79, -0.24, 0.22], { pah: 0.01 }); pano(o, 'panel_makine', 0.4, [0, 1.74, -0.40, 0.62, PI, 0]);
  o.cubuk(Y.icKoyu, [-0.5, 1.78, -0.24], [-0.5, 1.96, -0.27], 0.015, 0.015, 8); pano(o, 'ekran', 0.19, [-0.49, 2.05, -0.29, 0.1, 2.72, 0], { cerceve: 0.015, isik: Y.ekran }); pano(o, 'radyo', 0.18, [0.46, 1.74, -0.40, 0.62, PI, 0], { cerceve: 0.01 }); for (const s of [1, -1]) pedal(o, s * 0.14, 1.38, -0.44, 0.1, 0.17, 0);
  o.kutu(Y.icAcik, 1.44, 0.02, 1.4, [0, 2.955, -0.84], { pah: 0.004 }); o.etiket(Y.icAcik, 'emniyet', 0.2, [0.4, 2.944, -0.3, R, 0, PI]); yanginTupu(o, [0.58, 1.48, -1.44]); for (const s of [1, -1]) o.kutu(Y.ic, 0.012, 0.42, 0.5, [s * 0.715, 1.62, -1.2], { pah: 0.004 });
  // ---- arka sökücü (riper) ----
  o.profil(Y.koyu, yuvar([[-2.62, 0.7], [-2.2, 0.62], [-2.0, 0.72], [-2.0, 1.12], [-2.3, 1.16], [-2.62, 1.0]], 0.05), 0.9);
  o.kutu(Y.sari, 2.0, 0.3, 0.3, [0, 0.94, -2.74], { pah: 0.03 }); uyariSeridi(o, 1.5, 0.1, [0, 0.98, -2.8905, 0, PI, 0], 'sk_serit');
  for (const s of [1, -1]) { o.kutu(Y.sari, 0.12, 0.16, 0.8, [s * 0.38, 0.8, -2.4, 0.1]); o.cubuk(Y.koyu, [s * 0.55, 1.5, -2.2], [s * 0.55, 1.22, -2.52], 0.07, 0.07, 16); o.cubuk(Y.krom, [s * 0.55, 1.22, -2.52], [s * 0.55, 1.08, -2.68], 0.035, 0.035, 12); hortumlar(o, [[s * 0.55, 1.42, -2.36], [s * 0.5, 1.6, -2.44], [s * 0.38, 1.4, -2.40], [s * 0.3, 1.1, -2.28]], 0.014, 2, 0.035, [1, 0, 0]); }
  for (const x of [-0.8, 0, 0.8]) { o.kutu(Y.sari, 0.2, 0.42, 0.24, [x, 0.98, -2.78], { pah: 0.02 }); o.silindir(Y.celik, 0.03, 0.24, 12, [x, 1.0, -2.80]); o.profil(Y.palet, yuvar([[-2.86, 1.28, 0.03], [-2.66, 1.28, 0.03], [-2.66, 0.7, 0.1], [-2.58, 0.42, 0.1], [-2.36, 0.26, 0.02], [-2.42, 0.2, 0.02], [-2.72, 0.32, 0.12], [-2.86, 0.62, 0.12]], 0.04), 0.075, [x, 0, 0], { pah: 0.012 }); o.kutu(Y.asinmis, 0.085, 0.09, 0.24, [x, 0.255, -2.44, 0.5], { pah: 0.012, bic: (a, b, c) => (c > 0 ? [0, -b * 0.034, 0] : null) }); }
  // ---- bıçak: aşınıp parlayan ön yüz, cıvatalı kesici ağız, kutu takviye ----
  o.kemik = BIC;
  const yuz = egri([[2.86, -0.42], [2.7, -0.16], [2.625, 0.12], [2.62, 0.42], [2.69, 0.7], [2.84, 0.94]], 4), kes = serit(yuz, 0.045), deri = serit(yuz.slice(0, 14), -0.005);
  o.profil(Y.sari, kes, 2.86, null, { pah: 0.008 }); o.profil(Y.celik, deri, 2.84, null, { pah: 0 });
  for (const s of [1, -1]) o.yer([s * 1.43, 0, 2.7, 0, -s * 0.36, 0], () => {
    o.profil(Y.sari, kes.map(([z, y]) => [z - 2.7, y]), 0.6, [s * 0.29, 0, 0], { pah: 0.008 }); o.profil(Y.celik, deri.map(([z, y]) => [z - 2.7, y]), 0.58, [s * 0.29, 0, 0], { pah: 0 }); o.profil(Y.palet, yuvar([[0.0, -0.44, 0.02], [0.19, -0.5, 0.02], [0.24, -0.1, 0.05], [0.18, 0.9, 0.05], [0.04, 0.92, 0.03], [-0.1, 0.5, 0.1], [-0.1, 0.1, 0.1]], 0.04), 0.05, [s * 0.6, 0, 0], { pah: 0.01 });
    o.kutu(Y.asinmis, 0.6, 0.2, 0.035, [s * 0.3, -0.42, 0.2, 0.42], { pah: 0.008 }); civataSira(o, [s * 0.1, -0.38, 0.206], [s * 0.5, -0.38, 0.206], 3, 0.019, [0.42 - 0.84, 0, 0], Y.palet);
  });
  o.kutu(Y.asinmis, 2.86, 0.2, 0.035, [0, -0.42, 2.9, 0.42], { pah: 0.008 }); civataSira(o, [-1.3, -0.365, 2.902], [1.3, -0.365, 2.902], 12, 0.019, [0.42 - 0.84, 0, 0], Y.palet);
  o.kutu(Y.sari, 2.86, 0.05, 0.12, [0, 0.95, 2.80], { pah: 0.012 }); o.etiket(Y.sari, 'santiye', 1.5, [0, 0.77, 2.718, 0.32 - 0.80, 0, 0]);
  for (const y of [-0.2, 0.3, 0.78]) o.kutu(Y.sari, 2.9, 0.1, 0.14, [0, y, y < 0 ? 2.64 : y < 0.5 ? 2.52 : 2.64], { pah: 0.014 }); // arka kirişler
  for (const x of [-1.2, -0.6, 0, 0.6, 1.2]) o.profil(Y.sari, [[2.72, -0.3], [2.6, 0.1], [2.58, 0.4], [2.72, 0.8], [2.5, 0.72], [2.44, 0.3], [2.5, -0.24]], 0.04, [x, 0, 0], { pah: 0.006 });
  for (const s of [1, -1]) {
    o.kutu(Y.sari, 0.15, 0.22, 2.62, [s * 1.7, -0.06, 1.36, 0.01], { pah: 0.025 }); o.silindir(Y.celik, 0.1, 0.22, 16, [s * 1.7, 0, 0.06]); pimBasi(o, 0.095, [s * 1.802, 0, 0.06, 0, s * R, 0]); o.kutu(Y.sari, 0.2, 0.34, 0.2, [s * 1.7, -0.02, 2.62], { pah: 0.02 }); uyariSeridi(o, 0.8, 0.1, [s * 1.7765, -0.05, 1.5, 0, s * R, 0], 'sk_serit');
    o.cubuk(Y.koyu, [s * 1.66, 0.1, 1.7], [s * 1.55, 0.62, 2.55], 0.05, 0.05, 14); o.cubuk(Y.krom, [s * 1.6, 0.42, 2.22], [s * 1.55, 0.62, 2.55], 0.03, 0.03, 12);
    o.kemik = 0; o.silindir(Y.koyu, 0.09, 0.2, 12, [s * 1.62, 0.5, 0.2]); o.kemik = BIC;
  }
  // kaldırma silindirleri
  const uc = new THREE.Object3D(); uc.position.set(0, 0.42, 2.46); bicakGrup.add(uc);
  const sil = pistonKur(grup, [0, 1.66, 1.62], uc);
  for (const y of [0.28, 1.18]) { bicakGrup.position.y = y; sil.olc(); }
  const sk = kemikler.length; kemikler.push(...sil.kemikler);
  sil.ciz(o, sk, { r: 0.07, xler: [0.78, -0.78], boya: Y.sari, krom: Y.krom, celik: Y.celik });
  H.disi.push(sk, sk + 1); o.kemik = 0; for (const s of [1, -1]) { o.kutu(Y.koyu, 0.16, 0.26, 0.26, [s * 0.68, 1.66, 1.62], { pah: 0.03 }); hortumlar(o, [[s * 0.66, 1.80, 1.5], [s * 0.72, 1.86, 1.2], [s * 0.72, 1.84, 0.4], [s * 0.70, 1.6, -0.02]], 0.014, 2, 0.036, [0, 1, 0]); }
  o.kemik = BIC; for (const s of [1, -1]) for (const e of [0.1, -0.1]) o.kutu(Y.sari, 0.03, 0.2, 0.2, [s * 0.78 + e, 0.42, 2.5], { pah: 0.008 });

  const c = new Orgu(), CAM = Y.siyah;
  for (const s of [1, -1]) { c.kutu(CAM, 0.01, 0.98, 0.5, [s * 0.76, 2.37, -1.23]); c.profil(CAM, [[-0.9, 1.4], [-0.9, 2.86], [-0.22, 2.86], [-0.12, 1.72], [-0.18, 1.4]], 0.01, [s * 0.76, 0, 0], { pah: 0 }); }
  c.kutu(CAM, 1.5, 1.2, 0.01, [0, 2.31, -0.05, -0.05]); c.kutu(CAM, 1.5, 1.06, 0.01, [0, 2.36, -1.59]);
  const cam = duzAg(c, 'cam', makineCam(), false); cam.renderOrder = 2; grup.add(cam);
  const operator = operatorKur({ eller: [[0.36, 0.33, 0.24], [-0.36, 0.33, 0.24]], ayak: 0.62, baret: '#e9e6dc' }); operator.position.set(0, 1.82, -1.03); grup.add(operator);
  const surucu = makineSurucu({ kok: grup, goz: [0, 2.54, -1.03], taban: 1.305, merkez: [0, 2.045, -0.76], R: 0.38, kollu: true, operator });
  const toprak = toprakYigini('#7d6243', 1.75, 0.95, 0.95, 5, { kesek: 260, kama: 0.72 }); toprak.position.set(0, -0.44, 3.30); toprak.visible = false; bicakGrup.add(toprak);
  bicakGrup.position.y = 0.58; const govde = govdeAgi(o, grup, kemikler, 'dozer_govde', [0, 1.5, 0.2, 4.6], H);
  const bicakUcu = new THREE.Object3D(); bicakUcu.position.set(0, -0.38, 2.86); bicakGrup.add(bicakUcu);
  let bicakYuk = 0.26;
  function bicakAyarla(v) { bicakYuk = Math.max(-0.18, Math.min(0.72, v)); bicakGrup.position.y = 0.46 + bicakYuk; sil.guncelle(); }
  bicakAyarla(bicakYuk);
  return {
    grup, paletler, operator, surucu, govde,
    get bicakYuk() { return bicakYuk; }, bicakAyarla,
    kabinGoz(h) { grup.updateWorldMatrix(true, false); return h.set(0, 2.58, -0.98).applyMatrix4(grup.matrixWorld); },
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
  const kemikler = [grup], o = new Orgu({ yerKiri: true }), H = { almaz: [], disi: [], kutular: [] }, R = PI / 2;
  const damper = new THREE.Group(); damper.position.set(0, 1.18, -3.35); grup.add(damper);
  const arkaKapak = new THREE.Group(); arkaKapak.position.set(0, 1.5, 0.02); damper.add(arkaKapak);
  const simit = new THREE.Group(), simitYer = new THREE.Group(); simitYer.position.set(0.56, 2.17, 2.55); simitYer.rotation.set(0.82, PI, 0); simitYer.add(simit); grup.add(simitYer);
  const DAM = kemikler.push(damper) - 1, KAP = kemikler.push(arkaKapak) - 1, SIM = kemikler.push(simit) - 1; H.almaz.push(SIM); H.disi.push(SIM);
  // ---- şasi: C kirişler, traversler, dingiller, makaslar, kardan ----
  for (const s of [1, -1]) { o.kutu(Y.koyu, 0.03, 0.28, 6.8, [s * 0.44, 0.94, -0.2]); for (const e of [1, -1]) o.kutu(Y.koyu, 0.1, 0.02, 6.8, [s * 0.4, 0.94 + e * 0.135, -0.2]); civataSira(o, [s * 0.456, 1.02, -3.3], [s * 0.456, 1.02, 1.1], 16, 0.010, [0, s * R, 0]); }
  for (const z of [2.9, 1.0, -0.3, -1.85, -3.3]) o.kutu(Y.koyu, 0.84, 0.18, 0.1, [0, 0.94, z]);
  for (const z of [2.38, -1.12, -2.52]) { o.silindir(Y.koyu, 0.09, 1.9, 14, [0, 0.56, z]); if (z < 0) { o.geo(Y.koyu, new THREE.SphereGeometry(0.24, 18, 12), [0, 0.58, z]); civataHalka(o, 0.19, 12, 0.011, [0, 0.58, z - 0.15, 0, PI, 0]); } for (const s of [1, -1]) { o.dikey(Y.koyu, 0.075, 0.12, 14, s * 0.66, 0.72, z - 0.16, { pah: 0.02 }); if (z > 0) for (let i = 0; i < 3; i++) o.profil(Y.koyu, serit(egri([[z - 0.7 + i * 0.12, 0.8 - i * 0.028], [z, 0.66 - i * 0.03], [z + 0.7 - i * 0.12, 0.8 - i * 0.028]], 4), 0.022), 0.08, [s * 0.44, 0, 0], { pah: 0 }); } }
  for (const s of [1, -1]) { for (let i = 0; i < 4; i++) o.profil(Y.koyu, serit(egri([[-2.6 + i * 0.13, 0.62 + i * 0.045], [-1.82, 0.8 + i * 0.008], [-1.04 - i * 0.13, 0.62 + i * 0.045]], 4), 0.024), 0.09, [s * 0.44, 0, 0], { pah: 0 }); o.kutu(Y.koyu, 0.13, 0.2, 0.2, [s * 0.44, 0.84, -1.82], { pah: 0.02 }); }
  o.boylama(Y.celik, 0.055, 2.3, 14, 0, 0.66, 0.25); for (const z of [-0.8, 1.32]) o.geo(Y.koyu, new THREE.SphereGeometry(0.085, 12, 8), [0, 0.66, z]);
  // yakıt deposu (kuşaklı), akü sandığı, hava tüpleri, yan koruma
  o.boylama(Y.celik, 0.3, 1.15, 28, -0.92, 0.8, 0.42, { pah: 0.04 }); for (const z of [0.08, 0.76]) { o.torna(Y.koyu, [[-0.025, 0.3], [-0.025, 0.312], [0.025, 0.312], [0.025, 0.3]], 28, [-0.92, 0.8, z, 0, R, 0]); o.kutu(Y.koyu, 0.4, 0.05, 0.05, [-0.66, 0.5, z]); } o.dikey(Y.siyah, 0.055, 0.05, 16, -0.98, 1.11, 0.42); o.etiket(Y.celik, 'motorin', 0.2, [-1.2215, 0.8, 0.42, 0, -R, 0]);
  o.kutu(Y.koyu, 0.44, 0.42, 0.66, [0.94, 0.8, 0.62], { pah: 0.03 }); kapak(o, 0.56, 0.32, [1.161, 0.8, 0.62, 0, R, 0], { yuz: Y.koyu, mentese: 0, etiket: ['aku', 0.16, 0.12, 0.08] }); platform(o, 0.42, 0.62, [0.94, 1.016, 0.62], Y.aluBaklava); for (const y of [0.92, 0.68]) o.boylama(Y.siyah, 0.11, 0.56, 18, 0.92, y, -0.04, { pah: 0.04 });
  hortumlar(o, [[0.3, 1.05, 1.12], [0.25, 0.95, 1.2], [0.1, 0.92, 1.3], [0.0, 1.0, 1.44]], 0.016, 3, 0.05, [1, 0, 0]);
  // arka çamurluklar, paçalıklar, tampon, stoplar
  for (const s of [1, -1]) {
    o.profil(Y.siyah, serit(egri([[-3.26, 0.72], [-3.2, 1.0], [-2.95, 1.17], [-1.82, 1.18], [-0.68, 1.17], [-0.44, 1.0], [-0.38, 0.74]], 5), 0.02), 0.6, [s * 1.0, 0, 0], { pah: 0 }); o.cubuk(Y.koyu, [s * 0.46, 1.0, -1.82], [s * 0.98, 1.17, -1.82], 0.022, 0.022, 8);
    o.kutu(Y.lastik, 0.54, 0.46, 0.014, [s * 1.0, 0.50, -3.3, 0.04]); o.kutu(Y.lastik, 0.54, 0.36, 0.014, [s * 1.0, 0.6, -0.36, -0.04]);
    o.kutu(Y.koyu, 0.05, 0.3, 0.05, [s * 0.44, 0.72, -3.52]); o.kutu(Y.siyah, 0.44, 0.15, 0.06, [s * 0.93, 0.9, -3.59], { pah: 0.012 });
    for (const [x, ad, w] of [[1.08, 'l_kirmizi', 0.11], [0.95, 'l_turuncu', 0.10], [0.84, 'l_beyaz', 0.08], [0.76, 'l_kirmizi', 0.05]]) o.etiket({ l_kirmizi: Y.stop, l_turuncu: Y.sinyal, l_beyaz: Y.lamba }[ad], ad, w, [s * x, 0.9, -3.6215, 0, PI, 0], { boy: 0.105 });
    uyariSeridi(o, 0.4, 0.1, [s * 0.94, 0.58, -3.6015, 0, PI, 0]);
  }
  o.kutu(Y.koyu, 2.3, 0.12, 0.1, [0, 0.58, -3.55], { pah: 0.014 }); o.kutu(Y.koyu, 1.36, 0.2, 0.06, [0, 0.9, -3.56]); o.kutu(Y.koyu, 0.56, 0.14, 0.012, [0, 0.9, -3.594]); o.etiket(Y.beyaz, 'plaka', 0.5, [0, 0.9, -3.6015, 0, PI, 0]); o.etiket(Y.beyaz, 'uzun', 0.42, [0, 0.58, -3.6015, 0, PI, 0], { boy: 0.1 });

  // ---- kabin: yuvarlak köşeli gövde halkası, cam çerçevesi, tavan ----
  const K0 = 1.42, KB = 2.36, W = KB / 2, camDelik = yuvar([[1.96, 2.08], [1.96, 2.8], [2.98, 2.8], [3.17, 2.08]], 0.07, 4);
  const halka = (d, on, kose) => yuvar([[-W + d, K0 + d, 0.05], [W - d, K0 + d, 0.05], [W - d, on, kose], [-W + d, on, kose]], 0.05, 7);
  o.profilY(Y.turuncu, halka(0, 3.47, 0.24), 0.62, [0, 1.75, 0], { pah: 0.012, yum: 0.5, delik: [halka(0.07, 3.40, 0.18)] });
  for (const s of [1, -1]) {
    o.profil(Y.turuncu, yuvar([[K0, 1.06, 0.03], [1.74, 1.06, 0.03], [1.8, 1.3, 0.16], [2.06, 1.44, 0.16], [2.7, 1.44, 0.16], [2.96, 1.3, 0.16], [3.02, 1.02, 0.03], [3.24, 1.02, 0.04], [3.24, 1.5, 0], [K0, 1.5, 0]], 0.05, 4), 0.07, [s * (W - 0.035), 0, 0], { pah: 0.014 });
    o.profil(Y.turuncu, yuvar([[K0, 2.04, 0], [3.40, 2.04, 0], [3.19, 2.86, 0.1], [3.02, 3.02, 0.12], [1.52, 3.02, 0.1], [K0, 2.9, 0.06]], 0.05, 4), 0.07, [s * (W - 0.035), 0, 0], { pah: 0.025, delik: [camDelik] });
    o.profil(Y.siyah, camDelik.map(([z, y]) => [2.55 + (z - 2.55) * 1.035, 2.44 + (y - 2.44) * 1.05]), 0.006, [s * (W + 0.001), 0, 0], { pah: 0, delik: [camDelik] }); // cam fitili
    // kapı: çevre boşluğu, menteşe, kol, yazı, basamaklar
    for (const [z, y, h] of [[1.9, 2.12, 1.56], [3.17, 1.74, 0.6]]) o.kutu(Y.siyah, 0.006, h, 0.012, [s * W, y, z]); o.kutu(Y.siyah, 0.006, 0.012, 1.27, [s * W, 1.455, 2.535]); o.kutu(Y.siyah, 0.006, 0.012, 1.1, [s * W, 2.895, 2.45]);
    for (const y of [1.58, 1.94]) o.kutu(Y.turuncu, 0.022, 0.07, 0.05, [s * (W + 0.008), y, 3.19], { pah: 0.006 }); o.kutu(Y.icKoyu, 0.008, 0.1, 0.24, [s * (W + 0.001), 1.93, 2.06], { pah: 0.002 }); o.kutu(Y.siyah, 0.022, 0.04, 0.2, [s * (W + 0.016), 1.945, 2.06], { pah: 0.008 });
    o.etiket(Y.turuncu, 'santiye_b', 0.86, [s * (W + 0.002), 1.64, 2.56, 0, s * R, 0]); o.etiket(Y.turuncu, 'no_kamyon', 0.3, [s * (W + 0.002), 1.82, 2.75, 0, s * R, 0]); camLamba(o, 'l_turuncu', 0.12, 0.05, [s * (W + 0.006), 1.30, 1.62, 0, s * R, 0]);
    o.kutu(Y.siyah, 0.04, 0.72, 0.42, [s * 0.98, 0.78, 3.17], { pah: 0.01 }); basamak(o, s * 1.08, 0.52, 3.17, 0.24, 0, 0.34); basamak(o, s * 1.09, 0.84, 3.17, 0.22, 0, 0.32); basamak(o, s * 1.10, 1.14, 3.17, 0.18, 0, 0.30);
    tutamak(o, [[s * (W + 0.0), 1.55, 1.8], [s * (W + 0.06), 1.55, 1.8], [s * (W + 0.06), 2.5, 1.8], [s * (W + 0.0), 2.5, 1.8]], Y.siyah, 0.015); o.profil(Y.siyah, serit(egri([[1.94, 2.84], [2.5, 2.875], [3.0, 2.84]], 3), 0.012), 0.05, [s * (W + 0.022), 0, 0], { pah: 0 }); // rüzgârlık
    // ayna: iki kollu, geniş ve küçük cam
    tutamak(o, [[s * 1.16, 2.72, 3.14], [s * 1.42, 2.76, 3.3], [s * 1.42, 2.02, 3.3], [s * 1.18, 1.98, 3.3]], Y.siyah, 0.015); ayna(o, [s * 1.42, 2.45, 3.31, 0, -s * 0.1, 0], 0.22, 0.46); ayna(o, [s * 1.42, 2.09, 3.31, 0.05, -s * 0.12, 0], 0.22, 0.2);
    // ön çamurluk içi ve dudağı
    o.profil(Y.siyah, serit(yayNokta(2.38, 0.6, 0.7, PI * 0.96, PI * 0.04, 14), -0.05), 0.56, [s * 1.08, 0, 0], { pah: 0.01, yum: 0.6 }); o.profil(Y.siyah, serit(yayNokta(2.38, 0.6, 0.74, PI * 0.98, PI * 0.02, 14), -0.05), 0.07, [s * 1.19, 0, 0], { pah: 0.012, yum: 0.6 });
  }
  // ön yüz: cam altı siyah şerit, ızgara, tampon, farlar
  o.kutu(Y.turuncu, KB - 0.12, 0.22, 0.07, [0, 2.89, 3.162, -0.26], { pah: 0.02 }); o.profil(Y.icAcik, yuvar([[3.06, 2.79], [3.135, 2.775], [3.115, 2.99], [2.86, 2.99], [2.86, 2.955]], 0.02), KB - 0.135, null, { pah: 0.006 }); // cam üstü kiriş ve iç kaplaması
  for (const s of [1, -1]) { o.alti(Y.ic, [[s * 1.03, 2.02, 3.30], [s * 1.115, 2.02, 3.28], [s * 1.03, 2.84, 3.08], [s * 1.115, 2.84, 3.06], [s * 1.03, 2.02, 3.40], [s * 1.115, 2.02, 3.38], [s * 1.03, 2.84, 3.18], [s * 1.115, 2.84, 3.16]], 0.01); o.profil(Y.ic, yuvar([[K0 + 0.04, 2.02], [3.33, 2.02], [3.15, 2.82, 0.08], [2.98, 2.97, 0.08], [K0 + 0.04, 2.97]], 0.04, 4), 0.012, [s * (W - 0.077), 0, 0], { pah: 0, delik: [camDelik] }); } o.kutu(Y.ic, KB - 0.15, 1.5, 0.014, [0, 2.2, K0 + 0.068]);
  for (const s of [1, -1]) o.alti(Y.turuncu, [[s * 1.05, 2.02, 3.34], [s * 1.17, 2.02, 3.32], [s * 1.05, 2.84, 3.12], [s * 1.17, 2.84, 3.12], [s * 1.05, 2.02, 3.44], [s * 1.17, 2.02, 3.40], [s * 1.05, 2.84, 3.22], [s * 1.17, 2.84, 3.19]], 0.018);
  o.kutu(Y.siyah, 1.86, 0.15, 0.03, [0, 1.965, 3.468], { pah: 0.01 }); o.profilZ(Y.siyah, yuvar([[-0.88, 1.44], [0.88, 1.44], [0.94, 1.84], [-0.94, 1.84]], 0.05), 0.014, [0, 0, 3.474], { pah: 0.004 }); for (let i = 0; i < 4; i++) { o.kutu(Y.koyu, 1.66 + i * 0.03, 0.045, 0.04, [0, 1.495 + i * 0.094, 3.49, 0.35], { pah: 0.008 }); } o.kutu(Y.krom, 1.78, 0.014, 0.012, [0, 1.868, 3.485]); o.etiket(Y.siyah, 'no_kamyon', 0.26, [0, 1.965, 3.4845]);
  o.profilY(Y.koyu, yuvar([[-1.27, 3.04, 0.04], [1.27, 3.04, 0.04], [1.27, 3.60, 0.26], [-1.27, 3.60, 0.26]], 0.05, 7), 0.52, [0, 1.0, 0], { pah: 0.035, yum: 0.5 }); o.profilY(Y.siyah, yuvar([[-1.2, 3.1, 0.04], [1.2, 3.1, 0.04], [1.2, 3.55, 0.24], [-1.2, 3.55, 0.24]], 0.05, 7), 0.16, [0, 0.68, 0], { pah: 0.03, yum: 0.5 });
  izgara(o, 1.0, 0.2, 4, [0, 1.12, 3.603], Y.siyah); platform(o, 0.9, 0.12, [0, 1.268, 3.52], Y.aluBaklava); o.kutu(Y.siyah, 0.56, 0.15, 0.012, [0, 0.87, 3.606]); o.etiket(Y.beyaz, 'plaka', 0.5, [0, 0.87, 3.6135]);
  for (const s of [1, -1]) {
    o.yer([s * 0.79, 1.06, 3.605], () => { // far kutusu
      o.kutu(Y.siyah, 0.52, 0.25, 0.03, null, { pah: 0.01 }); farYuvarlak(o, 0.092, [s * 0.10, 0, 0.012]); farYuvarlak(o, 0.092, [-s * 0.11, 0, 0.012]); o.etiket(Y.sinyal, 'l_turuncu', 0.055, [s * 0.225, 0, 0.0165], { boy: 0.2 }); for (const q of [-1, 1]) civata(o, -s * 0.235, q * 0.1, 0.015, 0.008);
    });
    farYuvarlak(o, 0.055, [s * 0.62, 0.70, 3.555]); o.boru(Y.celik, [[s * 0.4, 0.72, 3.52], [s * 0.4, 0.72, 3.62], [s * 0.32, 0.72, 3.62], [s * 0.32, 0.72, 3.52]], 0.018, 8, 9, true); }
  // tavan, arka duvar, siperlik, tepe lambaları, korna, silecekler
  o.profil(Y.turuncu, yuvar([[K0 + 0.02, 2.96, 0.02], [3.12, 2.96, 0.02], [3.0, 3.07, 0.08], [2.4, 3.12, 0.3], [1.6, 3.1, 0.12], [K0 + 0.04, 3.04, 0.05]], 0.05, 4), KB - 0.04, null, { pah: 0.05 });
  o.kutu(Y.turuncu, KB - 0.12, 1.9, 0.06, [0, 2.02, K0 + 0.03]); for (const x of [-0.7, 0, 0.7]) o.kutu(Y.turuncu, 0.1, 1.5, 0.03, [x, 2.1, K0 - 0.012], { pah: 0.01 }); o.kutu(Y.siyah, KB - 0.3, 0.1, 0.24, [0, 2.93, 3.34, 0.35], { pah: 0.02, bic: (x, y, z) => (z > 0 ? [0, y * -0.035, 0] : null) });
  for (const x of [-0.8, -0.27, 0.27, 0.8]) o.kutu(Y.sinyal, 0.12, 0.04, 0.05, [x, 3.08, 3.0], { pah: 0.012 }); tepeLambasi(o, 0, 3.12, 2.55); for (const s of [1, -1]) o.torna(Y.krom, [[-0.14, 0], [-0.14, 0.022], [0.02, 0.026], [0.1, 0.036], [0.15, 0.06], [0.14, 0.03], [0.1, 0]], 16, [s * 0.5, 3.17, 2.78, 0, -R, 0]);
  for (const s of [1, -1]) silecek(o, [s * 0.5, 2.0, 3.47], [s * 0.5 - 0.30, 2.30, 3.385], 0.6); for (const s of [1, -1]) o.kutu(Y.siyah, KB * 0.4, 0.004, 0.012, [s * 0.5, 2.075, 3.434]);
  o.dikey(Y.koyu, 0.1, 0.7, 20, -1.0, 1.7, 1.22, { pah: 0.03 }); o.torna(Y.celik, [[-0.3, 0.112], [-0.3, 0.118], [0.3, 0.118], [0.3, 0.112]], 20, [-1.0, 1.7, 1.22, 0, 0, R]); o.boru(Y.celik, [[-1.0, 2.0, 1.22], [-1.0, 2.9, 1.22], [-1.0, 3.06, 1.17], [-1.0, 3.12, 1.05]], 0.05, 12, 12);
  o.boru(Y.siyah, [[1.0, 1.3, 1.24], [1.0, 2.8, 1.24]], 0.09, 14, 1); for (let i = 0; i < 6; i++) o.torna(Y.siyah, [[-0.02, 0.09], [0, 0.102], [0.02, 0.09]], 14, [1.0, 1.36 + i * 0.05, 1.24, 0, 0, R]); o.dikey(Y.siyah, 0.14, 0.2, 18, 1.0, 2.88, 1.24, { pah: 0.04 });
  if (!Orgu.sade) [Y.kirmizi, Y.sinyal, Y.mavi].forEach((r, k) => { const x = -0.12 + k * 0.12, P = []; for (let i = 0; i <= 60; i++) { const a = i * 0.785; P.push([x + Math.cos(a) * 0.035, 1.5 - Math.sin(i / 60 * PI) * 0.16 + Math.sin(a) * 0.035, 1.38 - i / 60 * 0.22]); } o.boru(r, P, 0.006, 5, 90); }); // sarmal hava hortumları
  // kabin içi: taban, koltuklar, gösterge masası, direksiyon, vites, kapı içleri, güneşlik, nazar boncuğu
  o.kutu(Y.ic, KB - 0.14, 0.06, 1.9, [0, 1.44, 2.4]); o.kutu(Y.paspas, 0.7, 0.014, 0.8, [0.56, 1.478, 2.72]);
  o.profil(Y.ic, yuvar([[2.98, 1.5], [3.36, 1.5], [3.36, 2.04], [3.12, 2.06, 0.06], [2.98, 1.92, 0.05]], 0.03, 4), KB - 0.16, null, { pah: 0.01 }); o.profil(Y.icKoyu, yuvar([[2.94, 1.9], [3.02, 1.86], [3.14, 2.05], [3.36, 2.03], [3.36, 2.055], [3.1, 2.10, 0.05]], 0.02, 4), KB - 0.15, null, { pah: 0.004 }); o.profil(Y.icKoyu, yuvar([[2.86, 1.98], [3.12, 2.02], [3.12, 2.2, 0.06], [2.9, 2.2, 0.04]], 0.03, 4), 0.56, [0.56, 0, 0], { pah: 0.02 });
  pano(o, 'panel_kamyon', 0.42, [0.56, 2.095, 2.856, 0.18, PI, 0], { cerceve: 0.012 }); pano(o, 'radyo', 0.2, [0, 1.87, 2.965, 0.35, PI, 0], { cerceve: 0.01 }); pano(o, 'dugmeler', 0.2, [0, 1.74, 2.972, 0, PI, 0], { cerceve: 0.008, isik: Y.icKoyu }); for (const x of [-0.75, -0.35, 0.95]) { o.kutu(Y.siyah, 0.2, 0.09, 0.02, [x, 1.93, 2.965, 0.5, 0, 0], { pah: 0.006 }); if (!Orgu.sade) for (let i = 0; i < 4; i++) o.kutu(Y.ic, 0.18, 0.008, 0.02, [x, 1.905 + i * 0.018, 2.945 + i * 0.01, 0.2]); }
  for (const s of [1, -1]) koltukKoy(o, s * 0.56, 1.8, 1.96, { konsol: false }); o.cubuk(Y.icKoyu, [0.56, 1.72, 2.98], [0.56, 2.13, 2.59], 0.035, 0.03, 12); o.kemik = SIM; direksiyon(o, [0, 0, 0], 0.225, { topuz: false }); o.kemik = 0; for (const s of [1, -1]) o.cubuk(Y.icKoyu, [0.56, 2.10, 2.63], [0.56 + s * 0.15, 2.13, 2.64], 0.007, 0.009, 6);
  o.torna(Y.siyah, [[0, 0.07], [0.04, 0.05], [0.06, 0.056], [0.1, 0.03], [0.13, 0.016]], 14, [0.12, 1.47, 2.5, 0, 0, R], { yum: 0.3 }); o.cubuk(Y.krom, [0.12, 1.58, 2.5], [0.13, 1.84, 2.44], 0.009, 0.009, 8); o.geo(Y.siyah, new THREE.SphereGeometry(0.034, 12, 10), [0.13, 1.86, 2.435]); for (const [x, w] of [[0.72, 0.07], [0.56, 0.08], [0.41, 0.07]]) pedal(o, x, 1.57, 2.93, w, 0.13, 0.2);
  for (const s of [1, -1]) { o.kutu(Y.ic, 0.02, 0.5, 1.2, [s * (W - 0.082), 1.78, 2.5], { pah: 0.006 }); o.kutu(Y.icKoyu, 0.06, 0.05, 0.42, [s * (W - 0.11), 1.88, 2.42], { pah: 0.015 }); o.kutu(Y.icAcik, 0.78, 0.16, 0.016, [s * 0.56, 2.86, 3.02, 0.9], { pah: 0.006 }); } o.kutu(Y.icAcik, KB - 0.15, 0.02, 1.5, [0, 2.95, 2.25], { pah: 0.004 }); o.etiket(Y.icAcik, 'emniyet', 0.22, [0.56, 2.938, 2.6, R, 0, PI]);
  if (!Orgu.sade) { o.cubuk(Y.siyah, [0, 2.92, 3.0], [0, 2.72, 3.0], 0.002, 0.002, 4); for (const s of [1, -1]) { o.boylama(Y.mavi, 0.026, 0.008, 20, 0, 2.70, 3.0, { pah: 0.002 }); o.boylama(Y.beyaz, 0.015, 0.003, 16, 0, 2.70, 3.0 + s * 0.005, { pah: 0 }); o.boylama(Y.siyah, 0.0065, 0.003, 10, 0, 2.70, 3.0 + s * 0.007, { pah: 0 }); } }

  // ---- tekerler: ön tek (dışbükey göbek), arka çift (derin jant) ----
  const tekerler = [];
  for (const [tx, tz, cift] of [[-1.18, 2.38, 0], [1.18, 2.38, 0], [-1.16, -1.12, 1], [1.16, -1.12, 1], [-1.16, -2.52, 1], [1.16, -2.52, 1]]) {
    const t = new THREE.Group(); t.position.set(tx, 0.56, tz); grup.add(t); tekerler.push(t);
    const s = Math.sign(tx), yaz = (o2) => {
      const L = { tur: 'blok', n: 30, d: 0.026, dilim: 32 };
      if (cift) { lastik(o2, -0.29, -0.015, 0.56, 0.29, L); lastik(o2, 0.015, 0.29, 0.56, 0.29, L); o2.torna(Y.jant, [[0.27, 0.3], [0.285, 0.292], [0.275, 0.275], [0.12, 0.262], [0.07, 0.235], [0.06, 0.2], [0.07, 0.15], [0.2, 0.14, Y.koyu], [0.235, 0.125, Y.koyu], [0.24, 0.06, Y.koyu], [0.25, 0.05, Y.koyu], [0.25, 0, Y.koyu]], 28); o2.torna(Y.koyu, [[-0.29, 0], [-0.29, 0.28], [-0.26, 0.3]], 20); }
      else { lastik(o2, -0.15, 0.155, 0.56, 0.29, L); o2.torna(Y.jant, [[0.135, 0.3], [0.15, 0.292], [0.14, 0.275], [0.05, 0.262], [0.02, 0.23], [0.06, 0.17], [0.09, 0.15], [0.15, 0.115, Y.koyu], [0.18, 0.10, Y.koyu], [0.185, 0, Y.koyu]], 28); o2.torna(Y.koyu, [[-0.14, 0], [-0.14, 0.28], [-0.12, 0.3]], 20); }
      const zx = cift ? 0.062 : 0.045; for (let i = 0; i < 10; i++) { const q = i / 10 * PI * 2; o2.silindir(Y.celik, 0.017, 0.05, 6, [zx + 0.02, Math.cos(q) * 0.195, Math.sin(q) * 0.195], { pah: 0 }); if (!Orgu.sade) o2.silindir(Y.siyah, 0.034, 0.02, 12, [cift ? 0.092 : 0.036, Math.cos(q + 0.31) * 0.243, Math.sin(q + 0.31) * 0.243], { pah: 0 }); } civataHalka(o2, cift ? 0.095 : 0.075, 8, 0.009, [cift ? 0.24 : 0.184, 0, 0, 0, R, 0]);
    };
    o.kemik = kemikler.push(t) - 1; H.almaz.push(o.kemik); if (s > 0) yaz(o); else o.yer(null, () => yaz(o), [-1, 1, 1]);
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
  for (const s of [1, -1]) { o.kutu(Y.kova, 0.006, 1.2, 4.2, [s * 1.13, 0.82, 2.2], { pah: 0 }); o.etiket(Y.sari, 'santiye', 1.0, [s * 1.1845, 0.98, 3.05, 0, s * R, 0], { boy: 0.13, kes: [0, 1] }); uyariSeridi(o, 0.6, 0.07, [s * 1.2015, 0.2, 0.55, 0, s * R, 0]); uyariSeridi(o, 0.6, 0.07, [s * 1.2015, 0.2, 3.9, 0, s * R, 0]); } o.kutu(Y.kova, 2.24, 0.006, 4.26, [0, 0.194, 2.2], { pah: 0 }); o.kutu(Y.kova, 2.22, 1.3, 0.006, [0, 0.86, 4.336], { pah: 0 });
  o.boylama(Y.mavi, 0.075, 4.2, 14, 1.2, 1.65, 2.2, { pah: 0.02 }); for (const z of [0.5, 1.6, 2.8, 3.9]) o.torna(Y.siyah, [[-0.02, 0.076], [-0.02, 0.081], [0.02, 0.081], [0.02, 0.076]], 14, [1.2, 1.65, z, 0, R, 0]); o.cubuk(Y.celik, [1.2, 1.65, 0.1], [1.24, 1.0, 0.0], 0.012, 0.012, 8); // sarılı branda
  // arka kapak
  o.kemik = KAP; o.kutu(Y.sari, 2.24, 1.3, 0.06, [0, -0.66, 0], { pah: 0.012 }); for (const x of [-0.85, -0.28, 0.28, 0.85]) o.kutu(Y.sari, 0.11, 1.24, 0.06, [x, -0.66, -0.05], { pah: 0.014 }); for (const y of [-0.08, -1.24]) o.kutu(Y.sari, 2.24, 0.12, 0.08, [0, y, -0.05], { pah: 0.016 });
  o.silindir(Y.celik, 0.045, 2.5, 12, [0, 0.02, 0]); for (const s of [1, -1]) o.kutu(Y.koyu, 0.05, 0.16, 0.1, [s * 1.12, -0.02, 0], { pah: 0.014 });
  uyariSeridi(o, 0.9, 0.1, [0, -1.24, -0.0925, 0, PI, 0]); o.etiket(Y.sari, 'kapasite', 0.62, [0, -0.08, -0.0925, 0, PI, 0]); for (const s of [1, -1]) { o.kutu(Y.koyu, 0.09, 0.14, 0.05, [s * 1.06, -1.18, -0.05], { pah: 0.012 }); o.silindir(Y.celik, 0.02, 0.14, 10, [s * 1.06, -1.22, -0.08]); } o.kutu(Y.kova, 2.2, 1.24, 0.006, [0, -0.66, 0.032], { pah: 0 });

  // ---- ön teleskopik kaldırma silindiri (4 kademe) ----
  const ucD = new THREE.Object3D(); ucD.position.set(0, 1.3, 4.59); damper.add(ucD);
  const sil = pistonKur(grup, [0, 0.86, 1.24], ucD, 3); sil.govdeBoy = 1.5;
  const sk = kemikler.length; kemikler.push(...sil.kemikler);
  [0.105, 0.088, 0.071].forEach((r, i) => { o.kemik = sk + i; o.boylama(i ? Y.krom : Y.koyu, r, 1.5, 16, 0, 0, 0.75, { pah: 0.01 }); o.boylama(Y.celik, r * 1.08, 0.07, 16, 0, 0, 1.47, { pah: 0.01 }); });
  H.disi.push(sk, sk + 1, sk + 2, sk + 3); o.kemik = sk + 3; o.boylama(Y.krom, 0.054, 1.4, 14, 0, 0, -0.7, { pah: 0 }); o.silindir(Y.celik, 0.07, 0.3, 12);
  o.kemik = 0; o.kutu(Y.koyu, 0.4, 0.16, 0.2, [0, 0.86, 1.24], { pah: 0.02 });

  // ---- cam, sürücü ----
  const c = new Orgu(), CAM = Y.siyah;
  for (const s of [1, -1]) c.profil(CAM, camDelik, 0.01, [s * (KB / 2 - 0.03), 0, 0], { pah: 0 });
  c.kutu(CAM, KB - 0.2, 0.86, 0.01, [0, 2.42, 3.29, -0.257]);
  const cam = duzAg(c, 'cam', makineCam(), false); cam.renderOrder = 2; grup.add(cam);
  const operator = operatorKur({ eller: [[0.19, 0.27, 0.5], [-0.19, 0.27, 0.5]], ayak: 0.7, baret: '#e9e6dc' }); operator.position.set(0.56, 1.94, 1.98); grup.add(operator);
  const surucu = makineSurucu({ kok: grup, goz: [0.56, 2.62, 2.02], taban: 1.485, merkez: [0.56, 2.17, 2.55], egim: 0.82, R: 0.225, operator, simitKemik: simit });
  const govde = govdeAgi(o, grup, kemikler, 'kamyon_govde', [0, 2.0, 0, 5.4], H);

  // ---- kasadaki yük: alttan üste dolan toprak topları (doluluk kadarı görünür) ----
  const KTN = AYAR.mobil ? 320 : 720;
  const kasaToplar = new THREE.InstancedMesh(kesekGeo(), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true }), KTN);
  kasaToplar.name = 'kasa_yuku'; kasaToplar.castShadow = kasaToplar.receiveShadow = true; kasaToplar.frustumCulled = false;
  {
    const q = new THREE.Object3D(), r = new THREE.Color(), dizi = [], kat = AYAR.mobil ? 1.42 : 1; let t = 11;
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
    grup, tekerler, damper, hedefHalka, operator, surucu, govde,
    get damperAci() { return damperAci; }, damperAyarla,
    kabinGoz(h) { grup.updateWorldMatrix(true, false); return h.set(0.56, 2.64, 2.06).applyMatrix4(grup.matrixWorld); },
    yukOran(oran) { const k = Math.max(0, Math.min(1, oran)); kasaToplar.visible = k > 0.01; kasaToplar.count = Math.round(k * KTN); },
    kasaDunyaKonum(v = new THREE.Vector3()) { grup.updateMatrixWorld(true); return kasaMerkez.getWorldPosition(v); },
    arkaDokumKonum(v = new THREE.Vector3()) { grup.updateMatrixWorld(true); return arkaUcu.getWorldPosition(v); },
  };
}
