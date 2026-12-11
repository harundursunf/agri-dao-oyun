// Araba v2: kodla üretilen 80–90'lar genel Türk sokak arabası silueti (hazır model/resim yok).
// Sözleşme: export function arabaOlustur(sec?) → { grup, tekerler, onlar }
//   - arabaOlustur() | arabaOlustur('#renk') | arabaOlustur({ renk, sade, plaka })
//   - sade: park etmiş araçlar için < 800 üçgenlik hafif sürüm (aynı siluet).
//   - arabaSadeGeometri(): sokak.js'te InstancedMesh park araçları için { govde, ayrinti } geometrileri.
import * as THREE from './lib/three.module.js';
import { PALET, AYAR } from './sahne.js';

const PLAKA_ONBELLEK = new Map();

function malzAl(oz, ozelMalzeme) {
  if (ozelMalzeme) return ozelMalzeme('araba', oz);
  return AYAR.malzeme?.('araba', oz, THREE) ?? new THREE.MeshLambertMaterial(oz);
}

// Yan profil Shape: +x2d → aracın önü (+Z), y2d → yükseklik (+Y).
function govdeProfili(sade = false) {
  const s = new THREE.Shape();
  if (sade) {
    // Sade profil (çamurluk oyuksuz, sadeleştirilmiş köşeler → düşük üçgen)
    s.moveTo(-2.02, 0.34);
    s.lineTo(2.04, 0.34);
    s.lineTo(2.08, 0.56);
    s.lineTo(2.00, 0.76);
    s.lineTo(0.95, 0.86);
    s.lineTo(0.42, 1.38);
    s.lineTo(-0.84, 1.39);
    s.lineTo(-1.54, 0.90);
    s.lineTo(-2.02, 0.84);
    s.lineTo(-2.06, 0.54);
    s.closePath();
    return s;
  }
  // Ayrıntılı profil: ön ve arka tekerlek davlumbaz oyuklu 80–90'lar kompakt sedan/hatchback
  s.moveTo(-2.02, 0.34);
  s.lineTo(-1.68, 0.31);
  // Arka çamurluk oyuğu (z = -1.28)
  s.lineTo(-1.64, 0.50);
  s.lineTo(-1.48, 0.67);
  s.lineTo(-1.28, 0.71);
  s.lineTo(-1.08, 0.67);
  s.lineTo(-0.92, 0.50);
  s.lineTo(-0.88, 0.29);
  // Alt marşpiyel
  s.lineTo(0.90, 0.29);
  // Ön çamurluk oyuğu (z = +1.30)
  s.lineTo(0.94, 0.50);
  s.lineTo(1.10, 0.67);
  s.lineTo(1.30, 0.71);
  s.lineTo(1.50, 0.67);
  s.lineTo(1.66, 0.50);
  s.lineTo(1.70, 0.31);
  // Ön burun, kaput, ön cam, tavan, arka eğim ve kısa bagaj
  s.lineTo(2.04, 0.34);
  s.lineTo(2.08, 0.56);
  s.lineTo(2.00, 0.76);
  s.lineTo(0.95, 0.86);
  s.lineTo(0.42, 1.38);
  s.lineTo(-0.84, 1.39);
  s.lineTo(-1.54, 0.90);
  s.lineTo(-2.02, 0.84);
  s.lineTo(-2.06, 0.54);
  s.closePath();
  return s;
}

function govdeGeometrisi(sade = false) {
  const geo = new THREE.ExtrudeGeometry(govdeProfili(sade), {
    depth: 1.54,
    bevelEnabled: !sade,
    bevelThickness: sade ? 0 : 0.08,
    bevelSize: sade ? 0 : 0.06,
    bevelSegments: sade ? 0 : 2,
    curveSegments: sade ? 1 : 3,
  });
  geo.translate(0, 0, -0.77);
  // x2d → +Z (ön), extrude derinliği z2d → X (genişlik)
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function parcalariBirlestir(parcalar) {
  const P = [], N = [], C = [], U = [];
  for (const [ham, renkHex] of parcalar) {
    const g = ham.index ? ham.toNonIndexed() : ham;
    g.computeVertexNormals();
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    const col = renkHex instanceof THREE.Color ? renkHex : new THREE.Color(renkHex);
    for (let i = 0; i < pos.count; i++) {
      P.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      N.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      C.push(col.r, col.g, col.b);
      U.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    }
    if (g !== ham) g.dispose();
    ham.dispose();
  }
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  b.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  b.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  b.computeBoundingSphere();
  return b;
}

// Kurgusal "04 …" Ağrı plakası: tarayıcıda CanvasTexture, Node'da düz beyaz
function plakaMalzemesi(metin, ozelMalzeme) {
  if (typeof document === 'undefined') {
    return malzAl({ color: '#f0eee6' }, ozelMalzeme);
  }
  let tex = PLAKA_ONBELLEK.get(metin);
  if (!tex) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#f5f4ee'; x.fillRect(0, 0, 256, 64);
    x.fillStyle = '#1f4ea3'; x.fillRect(0, 0, 32, 64);
    x.fillStyle = '#ffffff'; x.font = '700 18px system-ui, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('TR', 16, 42);
    x.strokeStyle = '#1d1d1d'; x.lineWidth = 4; x.strokeRect(2, 2, 252, 60);
    x.fillStyle = '#151515'; x.font = '700 34px system-ui, sans-serif';
    x.fillText(metin, 144, 34);
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    PLAKA_ONBELLEK.set(metin, tex);
  }
  const m = new THREE.MeshBasicMaterial({ map: tex });
  m.userData.outlineParameters = { visible: false };
  return m;
}

// Park etmiş araçlar (InstancedMesh) ve sade araba için paylaşılan < 800 üçgenlik geometriler
export function arabaSadeGeometri() {
  const govde = govdeGeometrisi(true); // ~40 üçgen!
  // Camlar, tamponlar, far/stop ve 4 tekerlek tek köşe-renkli geometride (~420 üçgen)
  const parcalar = [
    // Ön cam (eğik düzlem kutusu)
    [new THREE.BoxGeometry(1.42, 0.56, 0.05).rotateX(-0.78).translate(0, 1.11, 0.69), '#273640'],
    // Arka cam
    [new THREE.BoxGeometry(1.40, 0.62, 0.05).rotateX(0.95).translate(0, 1.14, -1.19), '#273640'],
    // Yan cam bandı (sol/sağ)
    [new THREE.BoxGeometry(1.57, 0.36, 1.48).translate(0, 1.12, -0.26), '#273640'],
    // Ön ve arka tampon
    [new THREE.BoxGeometry(1.66, 0.16, 0.14).translate(0, 0.42, 2.09), '#26282b'],
    [new THREE.BoxGeometry(1.66, 0.16, 0.14).translate(0, 0.42, -2.07), '#26282b'],
    // Ön panjur
    [new THREE.BoxGeometry(0.84, 0.16, 0.05).translate(0, 0.63, 2.06), '#1d1f22'],
    // Farlar ve stoplar
    [new THREE.BoxGeometry(0.32, 0.14, 0.05).translate(0.58, 0.64, 2.06), '#fff1c2'],
    [new THREE.BoxGeometry(0.32, 0.14, 0.05).translate(-0.58, 0.64, 2.06), '#fff1c2'],
    [new THREE.BoxGeometry(0.36, 0.14, 0.05).translate(0.58, 0.66, -2.05), '#bd2920'],
    [new THREE.BoxGeometry(0.36, 0.14, 0.05).translate(-0.58, 0.66, -2.05), '#bd2920'],
  ];
  for (const [x, z] of [[0.76, 1.30], [-0.76, 1.30], [0.76, -1.28], [-0.76, -1.28]]) {
    parcalar.push([new THREE.CylinderGeometry(0.33, 0.33, 0.22, 6).rotateZ(Math.PI / 2).translate(x, 0.33, z), '#1e1d1c']);
    parcalar.push([new THREE.BoxGeometry(0.24, 0.22, 0.22).translate(x, 0.33, z), '#b9b5ac']);
  }
  const ayrinti = parcalariBirlestir(parcalar);
  return { govde, ayrinti };
}

export function arabaOlustur(sec = {}) {
  if (typeof sec === 'string' || sec?.isColor) sec = { renk: sec };
  const { renk = null, sade = false, malzeme: ozelMalzeme = null, plaka = '04 AGR 04' } = sec ?? {};
  const A = PALET?.araba ?? {
    govde: '#b8452f', cam: '#28323a', krom: '#d9d4c8',
    far: '#fff3c4', farIsik: '#6b6450', stop: '#c4261d', stopIsik: '#3a0a08',
    lastik: '#1f1d1c', jant: '#bdb8ae',
  };
  const govdeRenk = renk ?? A.govde;
  const M = (c, e) => malzAl({ color: c, emissive: e ?? 0x000000 }, ozelMalzeme);

  const grup = new THREE.Group();
  grup.rotation.order = 'YXZ';

  // ---- Sade sürüm (< 800 üçgen) ----
  if (sade) {
    const { govde, ayrinti } = arabaSadeGeometri();
    const gM = new THREE.Mesh(govde, M(govdeRenk));
    gM.castShadow = true; gM.receiveShadow = true;
    const aM = new THREE.Mesh(ayrinti, malzAl({ vertexColors: true }, ozelMalzeme));
    aM.castShadow = true;
    grup.add(gM, aM);
    return { grup, tekerler: [], onlar: [] };
  }

  // ---- Ayrıntılı sürüm (< 6 bin üçgen) ----
  const govdeM = M(govdeRenk);
  const camM = M(A.cam);
  const cerceveM = M('#202226');
  const tamponM = M('#27292c');
  const kromM = M(A.krom);
  const farM = M(A.far, A.farIsik);
  const sinyalM = M('#e39324', '#4d2b05');
  const stopM = M(A.stop, A.stopIsik);
  const geriM = M('#ebe9df');
  const lastikM = M(A.lastik);
  const jantM = M(A.jant);
  const gobekM = M('#383b40');
  const plakaM = plakaMalzemesi(plaka, ozelMalzeme);

  const ekle = (geo, m, x = 0, y = 0, z = 0, ust = grup, golge = true) => {
    const k = new THREE.Mesh(geo, m);
    k.position.set(x, y, z);
    k.castShadow = golge;
    k.receiveShadow = true;
    ust.add(k);
    return k;
  };
  const kutu = (w, h, d, m, x, y, z, ust = grup, golge = true) =>
    ekle(new THREE.BoxGeometry(w, h, d), m, x, y, z, ust, golge);

  // 1) Yuvarlatılmış ana gövde (bevel'lı ExtrudeGeometry)
  ekle(govdeGeometrisi(false), govdeM, 0, 0, 0, grup, true);

  // 2) Ön ve arka tampon + ince krom çıta
  kutu(1.74, 0.17, 0.16, tamponM, 0, 0.42, 2.13);
  kutu(1.70, 0.035, 0.04, kromM, 0, 0.44, 2.20, grup, false);
  kutu(1.74, 0.17, 0.16, tamponM, 0, 0.42, -2.11);
  kutu(1.70, 0.035, 0.04, kromM, 0, 0.44, -2.18, grup, false);
  // Tampon yan sarıcıları
  for (const s of [-1, 1]) {
    kutu(0.08, 0.16, 0.34, tamponM, s * 0.85, 0.42, 1.98);
    kutu(0.08, 0.16, 0.32, tamponM, s * 0.85, 0.42, -1.96);
  }

  // 3) Ön panjur (ızgara + 3 yatay çıta)
  kutu(0.86, 0.17, 0.05, cerceveM, 0, 0.63, 2.09, grup, false);
  for (const dy of [-0.045, 0, 0.045]) kutu(0.82, 0.018, 0.03, kromM, 0, 0.63 + dy, 2.11, grup, false);

  // 4) Farlar + sinyal köşeleri + arka stop kümesi
  for (const s of [-1, 1]) {
    kutu(0.30, 0.14, 0.05, farM, s * 0.56, 0.64, 2.09, grup, false);
    kutu(0.11, 0.14, 0.06, sinyalM, s * 0.77, 0.64, 2.08, grup, false);
    // Arka stop: kırmızı fren + sarı sinyal + küçük geri vites
    kutu(0.28, 0.13, 0.05, stopM, s * 0.56, 0.67, -2.07, grup, false);
    kutu(0.12, 0.13, 0.05, sinyalM, s * 0.76, 0.67, -2.07, grup, false);
    kutu(0.10, 0.06, 0.05, geriM, s * 0.38, 0.64, -2.07, grup, false);
  }

  // 5) Ön/arka camlar ve cam çerçeveleri
  const onCamGrup = new THREE.Group();
  onCamGrup.position.set(0, 1.13, 0.70);
  onCamGrup.rotation.x = -0.80;
  kutu(1.48, 0.62, 0.04, cerceveM, 0, 0, 0, onCamGrup, false);
  kutu(1.38, 0.54, 0.045, camM, 0, 0, 0.005, onCamGrup, false);
  grup.add(onCamGrup);

  const arkaCamGrup = new THREE.Group();
  arkaCamGrup.position.set(0, 1.16, -1.21);
  arkaCamGrup.rotation.x = 0.96;
  kutu(1.46, 0.68, 0.04, cerceveM, 0, 0, 0, arkaCamGrup, false);
  kutu(1.36, 0.58, 0.045, camM, 0, 0, -0.005, arkaCamGrup, false);
  grup.add(arkaCamGrup);

  // Yan camlar, cam çerçeveleri, B/C sütunları, kapı çizgileri, yan çıta ve kapı kolları
  for (const s of [-1, 1]) {
    const xYuz = s * 0.835;
    // Cam çerçevesi + koyu yan cam şeridi
    kutu(0.03, 0.40, 1.44, cerceveM, xYuz, 1.13, -0.25, grup, false);
    kutu(0.035, 0.34, 0.60, camM, xYuz + s * 0.005, 1.13, 0.14, grup, false);   // ön kapı camı
    kutu(0.035, 0.34, 0.52, camM, xYuz + s * 0.005, 1.13, -0.49, grup, false);  // arka kapı camı
    kutu(0.035, 0.30, 0.16, camM, xYuz + s * 0.005, 1.12, -0.87, grup, false);  // kelebek cam
    // Kapı çizgileri (ince koyu şeritler)
    kutu(0.02, 0.56, 0.018, cerceveM, xYuz + s * 0.01, 0.60, 0.56, grup, false);  // ön kapı ön çizgi
    kutu(0.02, 0.56, 0.018, cerceveM, xYuz + s * 0.01, 0.60, -0.19, grup, false); // orta kapı çizgi
    kutu(0.02, 0.52, 0.018, cerceveM, xYuz + s * 0.01, 0.62, -0.82, grup, false); // arka kapı çizgi
    kutu(0.02, 0.016, 1.38, cerceveM, xYuz + s * 0.01, 0.34, -0.13, grup, false); // alt kapı çizgi
    // Yan koruma çıtası ve kapı kolları
    kutu(0.035, 0.055, 1.66, tamponM, xYuz + s * 0.012, 0.58, -0.02, grup, false);
    kutu(0.04, 0.035, 0.14, cerceveM, xYuz + s * 0.02, 0.80, -0.08, grup, false);
    kutu(0.04, 0.035, 0.14, cerceveM, xYuz + s * 0.02, 0.80, -0.70, grup, false);
    // Yan aynalar
    kutu(0.09, 0.04, 0.05, cerceveM, s * 0.87, 0.94, 0.56, grup, false);
    kutu(0.14, 0.10, 0.08, tamponM, s * 0.94, 0.96, 0.54, grup, true);
  }

  // 6) Ön ve arka plaka ("04 …")
  const onPlaka = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.11), plakaM);
  onPlaka.position.set(0, 0.42, 2.215);
  grup.add(onPlaka);
  const arkaPlaka = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.11), plakaM);
  arkaPlaka.position.set(0, 0.60, -2.09);
  arkaPlaka.rotation.y = Math.PI;
  grup.add(arkaPlaka);

  // 7) 5 kollu jantlı 4 tekerlek (mil → direksiyon, teker → dönüş)
  const lastikG = new THREE.CylinderGeometry(0.33, 0.33, 0.23, 16).rotateZ(Math.PI / 2);
  const jantHalkaG = new THREE.CylinderGeometry(0.21, 0.21, 0.236, 14).rotateZ(Math.PI / 2);
  const icKoyuG = new THREE.CylinderGeometry(0.18, 0.18, 0.242, 12).rotateZ(Math.PI / 2);
  const gobekG = new THREE.CylinderGeometry(0.055, 0.055, 0.254, 10).rotateZ(Math.PI / 2);
  const kolG = new THREE.BoxGeometry(0.248, 0.18, 0.042);

  const tekerler = [], onlar = [];
  for (const [x, z] of [[0.79, 1.30], [-0.79, 1.30], [0.79, -1.28], [-0.79, -1.28]]) {
    const mil = new THREE.Group();
    mil.position.set(x, 0.33, z);
    grup.add(mil);

    const teker = new THREE.Group();
    const lastikMesh = new THREE.Mesh(lastikG, lastikM);
    lastikMesh.castShadow = true;
    teker.add(
      lastikMesh,
      new THREE.Mesh(jantHalkaG, jantM),
      new THREE.Mesh(icKoyuG, gobekM),
      new THREE.Mesh(gobekG, jantM),
    );
    // 5 kollu jant kolları
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5;
      const kol = new THREE.Mesh(kolG, jantM);
      kol.position.set(0, Math.cos(a) * 0.10, Math.sin(a) * 0.10);
      kol.rotation.x = a;
      teker.add(kol);
    }
    mil.add(teker);
    tekerler.push(teker);
    if (z > 0) onlar.push(mil);
  }

  return { grup, tekerler, onlar };
}
