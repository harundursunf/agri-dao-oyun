// Araba v2: kodla üretilen 80–90'lar genel Türk sokak arabası (hazır model/resim yok).
// İki katmanlı gerçekçi siluet: çamurluk oyuklu alt gövde + kenarları içeri daralan kabin (greenhouse),
// eğimli ön/arka camlar, belirgin stoplar, ön/arka tampon, kaput/bagaj/kapı çizgileri, plaka ve 5 kollu jantlar.
// Sözleşme: export function arabaOlustur(sec?) → { grup, tekerler, onlar }
import * as THREE from './lib/three.module.js';
import { PALET, AYAR } from './sahne.js';

const PLAKA_ONBELLEK = new Map();

function malzAl(oz, ozelMalzeme) {
  if (ozelMalzeme) return ozelMalzeme('araba', oz);
  return AYAR.malzeme?.('araba', oz, THREE) ?? new THREE.MeshLambertMaterial(oz);
}

// Alt gövde profili (y = 0.28..0.90, z = -2.06..+2.06). +x2d → aracın önü (+Z), y2d → yükseklik (+Y).
function altGovdeProfili(sade = false) {
  const s = new THREE.Shape();
  if (sade) {
    s.moveTo(-2.06, 0.34);
    s.lineTo(2.06, 0.34);
    s.lineTo(2.09, 0.56);
    s.lineTo(2.02, 0.78);
    s.lineTo(0.95, 0.89);
    s.lineTo(-1.50, 0.90);
    s.lineTo(-2.05, 0.86);
    s.lineTo(-2.08, 0.56);
    s.closePath();
    return s;
  }
  s.moveTo(-2.02, 0.36);
  s.lineTo(-1.68, 0.32);
  // Arka çamurluk oyuğu (z = -1.28)
  s.lineTo(-1.64, 0.52);
  s.lineTo(-1.48, 0.69);
  s.lineTo(-1.28, 0.73);
  s.lineTo(-1.08, 0.69);
  s.lineTo(-0.92, 0.52);
  s.lineTo(-0.88, 0.31);
  // Marşpiyel
  s.lineTo(0.90, 0.31);
  // Ön çamurluk oyuğu (z = +1.30)
  s.lineTo(0.94, 0.52);
  s.lineTo(1.10, 0.69);
  s.lineTo(1.30, 0.73);
  s.lineTo(1.50, 0.69);
  s.lineTo(1.66, 0.52);
  s.lineTo(1.70, 0.32);
  // Ön burun, hafif eğimli kaput, omuz çizgisi ve kısa bagaj
  s.lineTo(2.02, 0.36);
  s.lineTo(2.05, 0.56);
  s.lineTo(1.98, 0.77);
  s.lineTo(0.94, 0.87);
  s.lineTo(-1.50, 0.88);
  s.lineTo(-2.02, 0.85);
  s.lineTo(-2.05, 0.56);
  s.closePath();
  return s;
}

function altGovdeGeometrisi(sade = false) {
  const depth = sade ? 1.64 : 1.56;
  const geo = new THREE.ExtrudeGeometry(altGovdeProfili(sade), {
    depth,
    bevelEnabled: !sade,
    bevelThickness: sade ? 0 : 0.05,
    bevelSize: sade ? 0 : 0.04,
    bevelSegments: sade ? 0 : 2,
    curveSegments: sade ? 1 : 2,
  });
  geo.translate(0, 0, -depth / 2);
  // x2d → +Z (ön), extrude derinliği z2d → X (genişlik: sade ±0.82, detaylı ±0.83; Z: ±2.09)
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

// Dışa bakan dörtgen/kutu biriktirici (içeri daralan kabin ve eğimli cam panelleri için kesin koordinatlar)
class KabaAg {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  dortgen(a, b, c, d, col, ciftYon = false) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const L = Math.hypot(nx, ny, nz) || 1;
    nx /= L; ny /= L; nz /= L;
    const ekle = (q, sn) => {
      this.p.push(q[0], q[1], q[2]);
      this.n.push(nx * sn, ny * sn, nz * sn);
      this.c.push(col.r, col.g, col.b);
      this.u.push(0, 0);
    };
    for (const q of [a, b, c, a, c, d]) ekle(q, 1);
    if (ciftYon) for (const q of [a, c, b, a, d, c]) ekle(q, -1);
  }
  // Bir dörtgen yüzeyin (bl, br, tr, tl) iç bölgesine (u0..u1, v0..v1) normali boyunca `pay` dışarıda düzlem koy
  panel(bl, br, tr, tl, u0, u1, v0, v1, pay, col) {
    const ux = br[0] - bl[0], uy = br[1] - bl[1], uz = br[2] - bl[2];
    const vx = tl[0] - bl[0], vy = tl[1] - bl[1], vz = tl[2] - bl[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const L = Math.hypot(nx, ny, nz) || 1;
    nx = (nx / L) * pay; ny = (ny / L) * pay; nz = (nz / L) * pay;
    const pt = (u, v) => {
      const a0 = bl[0] + (br[0] - bl[0]) * u, a1 = bl[1] + (br[1] - bl[1]) * u, a2 = bl[2] + (br[2] - bl[2]) * u;
      const b0 = tl[0] + (tr[0] - tl[0]) * u, b1 = tl[1] + (tr[1] - tl[1]) * u, b2 = tl[2] + (tr[2] - tl[2]) * u;
      return [a0 + (b0 - a0) * v + nx, a1 + (b1 - a1) * v + ny, a2 + (b2 - a2) * v + nz];
    };
    this.dortgen(pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1), col);
  }
  geometri() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.computeBoundingSphere();
    return g;
  }
}

// İçeri daralan kabin (greenhouse) köşeleri: taban genişliği 1,56 m → tavan genişliği 1,24 m
const KABIN = {
  // Taban (y = 0.87; ön z = +0.94, arka z = -1.50, yarı en = 0.78)
  FL0: [0.78, 0.87, 0.94], FR0: [-0.78, 0.87, 0.94],
  RL0: [0.78, 0.87, -1.50], RR0: [-0.78, 0.87, -1.50],
  // Tavan (y = 1.44; ön z = +0.34, arka z = -0.84, yarı en = 0.62 — kenarlar 16 cm içeri çekik!)
  FL1: [0.62, 1.44, 0.34], FR1: [-0.62, 1.44, 0.34],
  RL1: [0.62, 1.44, -0.84], RR1: [-0.62, 1.44, -0.84],
};

function kabinGeometrisi() {
  const ag = new KabaAg();
  const w = new THREE.Color('#ffffff');
  const { FL0, FR0, RL0, RR0, FL1, FR1, RL1, RR1 } = KABIN;
  // Dışa bakan yüzler (saat tersi)
  ag.dortgen(FR0, FL0, FL1, FR1, w); // Ön (+Z eğimli)
  ag.dortgen(RL0, RR0, RR1, RL1, w); // Arka (-Z eğimli)
  ag.dortgen(FL0, RL0, RL1, FL1, w); // Sol (+X eğimli)
  ag.dortgen(RR0, FR0, FR1, RR1, w); // Sağ (-X eğimli)
  ag.dortgen(FR1, FL1, RL1, RR1, w); // Tavan (+Y)
  return ag.geometri();
}

function geometrileriBirlestir(list) {
  const P = [], N = [], C = [], U = [];
  for (const [ham, renkHex] of list) {
    const g = ham.index ? ham.toNonIndexed() : ham;
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, colAttr = g.attributes.color;
    const col = renkHex ? (renkHex instanceof THREE.Color ? renkHex : new THREE.Color(renkHex)) : null;
    for (let i = 0; i < pos.count; i++) {
      P.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      N.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      if (col) C.push(col.r, col.g, col.b);
      else if (colAttr) C.push(colAttr.getX(i), colAttr.getY(i), colAttr.getZ(i));
      else C.push(1, 1, 1);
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

// Kabin cam panelleri (çerçeve + koyu cam, kesin yüzey normali boyunca dışarıda → asla gömülmez)
function camPanelleriGeometrisi(camHex, cerceveHex, sade = false) {
  const ag = new KabaAg();
  const camC = camHex instanceof THREE.Color ? camHex : new THREE.Color(camHex);
  const cerC = new THREE.Color(cerceveHex);
  const { FL0, FR0, RL0, RR0, FL1, FR1, RL1, RR1 } = KABIN;

  // Ön cam (+Z eğimli)
  if (!sade) ag.panel(FR0, FL0, FL1, FR1, 0.06, 0.94, 0.06, 0.93, 0.012, cerC);
  ag.panel(FR0, FL0, FL1, FR1, 0.09, 0.91, 0.10, 0.89, 0.020, camC);

  // Arka cam (-Z eğimli) — takip kamerasından en belirgin yüzey!
  if (!sade) ag.panel(RL0, RR0, RR1, RL1, 0.07, 0.93, 0.08, 0.92, 0.012, cerC);
  ag.panel(RL0, RR0, RR1, RL1, 0.10, 0.90, 0.12, 0.88, 0.020, camC);

  // Sol (+X) ve Sağ (-X) yan camlar
  for (const [bl, br, tr, tl] of [[FL0, RL0, RL1, FL1], [RR0, FR0, FR1, RR1]]) {
    if (sade) {
      ag.panel(bl, br, tr, tl, 0.14, 0.86, 0.14, 0.86, 0.016, camC);
    } else {
      // Koyu cam çerçevesi + 3 ayrı cam bölmesi (ön kapı, arka kapı, kelebek cam)
      ag.panel(bl, br, tr, tl, 0.11, 0.89, 0.10, 0.90, 0.012, cerC);
      ag.panel(bl, br, tr, tl, 0.14, 0.48, 0.14, 0.85, 0.020, camC);
      ag.panel(bl, br, tr, tl, 0.52, 0.77, 0.14, 0.85, 0.020, camC);
      ag.panel(bl, br, tr, tl, 0.80, 0.87, 0.16, 0.83, 0.020, camC);
    }
  }
  return ag.geometri();
}

// Kurgusal "04 …" Ağrı plakası: tarayıcıda önbellekli CanvasTexture, Node'da düz beyaz
function plakaMalzemesi(metin, ozelMalzeme) {
  if (typeof document === 'undefined') return malzAl({ color: '#f0eee6' }, ozelMalzeme);
  let tex = PLAKA_ONBELLEK.get(metin);
  if (!tex) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#f5f4ee'; x.fillRect(0, 0, 256, 64);
    x.fillStyle = '#1f4ea3'; x.fillRect(0, 0, 32, 64);
    x.fillStyle = '#ffffff'; x.font = '700 18px Barlow SC, system-ui, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('TR', 16, 42);
    x.strokeStyle = '#1d1d1d'; x.lineWidth = 4; x.strokeRect(2, 2, 252, 60);
    x.fillStyle = '#151515'; x.font = '700 34px Barlow C, system-ui, sans-serif';
    x.fillText(metin, 144, 34);
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    PLAKA_ONBELLEK.set(metin, tex);
  }
  const m = new THREE.MeshBasicMaterial({ map: tex });
  m.userData.outlineParameters = { visible: false };
  return m;
}

// Park etmiş araçlar (InstancedMesh) ve sade araba için paylaşılan < 300 üçgenlik geometriler (aynı daralan kabin silueti!)
export function arabaSadeGeometri() {
  // Boyanan gövde (alt gövde + daralan kabin: ~46 üçgen)
  const govde = geometrileriBirlestir([
    [altGovdeGeometrisi(true), '#ffffff'],
    [kabinGeometrisi(), '#ffffff'],
  ]);
  // Camlar + tamponlar + far/stop + 4 teker (~180 üçgen; toplam ~226 üçgen < 800!)
  const parcalar = [
    [camPanelleriGeometrisi('#22313b', '#1c1f24', true), null],
    // Ön ve arka tampon (gövde ucu ±2.08'in belirgin biçimde dışında)
    [new THREE.BoxGeometry(1.68, 0.16, 0.14).translate(0, 0.45, 2.13), '#24272b'],
    [new THREE.BoxGeometry(1.68, 0.16, 0.14).translate(0, 0.45, -2.13), '#24272b'],
    // Ön panjur + far şeridi, arka stop şeridi + plaka
    [new THREE.BoxGeometry(1.48, 0.15, 0.05).translate(0, 0.68, 2.09), '#202226'],
    [new THREE.BoxGeometry(0.34, 0.13, 0.05).translate(0.56, 0.68, 2.105), '#fff1c2'],
    [new THREE.BoxGeometry(0.34, 0.13, 0.05).translate(-0.56, 0.68, 2.105), '#fff1c2'],
    [new THREE.BoxGeometry(0.42, 0.14, 0.05).translate(0.55, 0.72, -2.105), '#c9251c'],
    [new THREE.BoxGeometry(0.42, 0.14, 0.05).translate(-0.55, 0.72, -2.105), '#c9251c'],
    [new THREE.BoxGeometry(0.46, 0.11, 0.04).translate(0, 0.68, -2.10), '#eeece4'],
  ];
  for (const [x, z] of [[0.78, 1.30], [-0.78, 1.30], [0.78, -1.28], [-0.78, -1.28]]) {
    parcalar.push([new THREE.CylinderGeometry(0.33, 0.33, 0.22, 6).rotateZ(Math.PI / 2).translate(x, 0.33, z), '#1e1d1c']);
  }
  const ayrinti = geometrileriBirlestir(parcalar);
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

  // ---- Ayrıntılı oyuncu arabası (< 6 bin üçgen) ----
  const govdeM = M(govdeRenk);
  const camPanelM = malzAl({ vertexColors: true }, ozelMalzeme);
  const cerceveM = M('#1f2226');
  const tamponM = M('#26292d');
  const kromM = M(A.krom);
  const farM = M(A.far, A.farIsik);
  const sinyalM = M('#e89422', '#5c3406');
  const stopM = M('#d92218', '#6b0d08');
  const geriM = M('#f0eee4');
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

  // 1) Alt gövde (bevel'lı ExtrudeGeometry, dış sınır: x ±0.83, z ±2.09, y 0.27..0.92) + içeri daralan kabin (greenhouse)
  ekle(altGovdeGeometrisi(false), govdeM, 0, 0, 0, grup, true);
  ekle(kabinGeometrisi(), govdeM, 0, 0, 0, grup, true);

  // 2) Ön, arka ve yan cam panelleri + koyu çerçeveler (kabin yüzeyinin hemen dışında)
  ekle(camPanelleriGeometrisi(A.cam, '#1d2024', false), camPanelM, 0, 0, 0, grup, false);

  // 3) Ön ve arka tampon (gövde uçları ±2.09'dan dışa taşar, krom çıtalı + egzoz)
  kutu(1.74, 0.17, 0.17, tamponM, 0, 0.48, 2.15);
  kutu(1.70, 0.032, 0.04, kromM, 0, 0.50, 2.23, grup, false);
  kutu(1.74, 0.17, 0.17, tamponM, 0, 0.48, -2.15);
  kutu(1.70, 0.032, 0.04, kromM, 0, 0.50, -2.23, grup, false);
  // Tampon yan sarıcıları + sol arka egzoz ucu
  for (const s of [-1, 1]) {
    kutu(0.08, 0.16, 0.36, tamponM, s * 0.85, 0.48, 2.00);
    kutu(0.08, 0.16, 0.36, tamponM, s * 0.85, 0.48, -2.00);
  }
  ekle(new THREE.CylinderGeometry(0.036, 0.036, 0.18, 8).rotateX(Math.PI / 2), kromM, 0.48, 0.36, -2.14, grup, false);

  // 4) Ön panjur + farlar + sinyaller (z = +2.10..+2.13, gövde önü +2.09'un kesin dışında)
  kutu(0.84, 0.17, 0.05, cerceveM, 0, 0.68, 2.105, grup, false);
  for (const dy of [-0.045, 0, 0.045]) kutu(0.80, 0.018, 0.03, kromM, 0, 0.68 + dy, 2.125, grup, false);
  for (const s of [-1, 1]) {
    kutu(0.32, 0.15, 0.05, farM, s * 0.57, 0.69, 2.108, grup, false);
    kutu(0.11, 0.15, 0.06, sinyalM, s * 0.77, 0.69, 2.095, grup, false);
  }

  // 5) Arka stop kümesi + bagaj reflektör bandı + plaka yuvası (z = -2.10..-2.14, gövde arkası -2.09'un kesin dışında!)
  // Koyu çerçeve ve belirgin kırmızı/turuncu/beyaz stoplar
  for (const s of [-1, 1]) {
    kutu(0.52, 0.18, 0.04, cerceveM, s * 0.56, 0.75, -2.102, grup, false);
    kutu(0.28, 0.14, 0.05, stopM, s * 0.64, 0.76, -2.115, grup, false);
    kutu(0.11, 0.14, 0.05, sinyalM, s * 0.77, 0.76, -2.116, grup, false);
    kutu(0.12, 0.09, 0.05, geriM, s * 0.43, 0.74, -2.115, grup, false);
  }
  // Arka plaka koyu yuvası + üst bagaj açma çıtası
  kutu(0.58, 0.16, 0.035, cerceveM, 0, 0.73, -2.102, grup, false);
  kutu(0.62, 0.028, 0.04, kromM, 0, 0.83, -2.11, grup, false);

  // 6) Bagaj ve kaput panel çizgileri (üst yüzeylerde ince koyu oluk çizgisi)
  // Bagaj kapağı çizgisi (y ≈ 0.915)
  kutu(1.26, 0.014, 0.018, cerceveM, 0, 0.918, -1.56, grup, false);
  kutu(0.018, 0.014, 0.48, cerceveM, 0.62, 0.912, -1.80, grup, false);
  kutu(0.018, 0.014, 0.48, cerceveM, -0.62, 0.912, -1.80, grup, false);
  kutu(0.018, 0.24, 0.018, cerceveM, 0.62, 0.78, -2.095, grup, false);
  kutu(0.018, 0.24, 0.018, cerceveM, -0.62, 0.78, -2.095, grup, false);
  // Kaput çizgisi (ön eğimli kaput üstü)
  for (const s of [-1, 1]) {
    const kaputCizgi = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.014, 0.98), cerceveM);
    kaputCizgi.position.set(s * 0.64, 0.865, 1.46);
    kaputCizgi.rotation.x = 0.095;
    grup.add(kaputCizgi);
  }

  // 7) Kapı çizgileri, yan çıta, kapı kolları ve yan aynalar
  for (const s of [-1, 1]) {
    const xYuz = s * 0.838;
    kutu(0.018, 0.56, 0.018, cerceveM, xYuz, 0.60, 0.58, grup, false);
    kutu(0.018, 0.56, 0.018, cerceveM, xYuz, 0.60, -0.18, grup, false);
    kutu(0.018, 0.52, 0.018, cerceveM, xYuz, 0.62, -0.84, grup, false);
    kutu(0.018, 0.016, 1.40, cerceveM, xYuz, 0.34, -0.13, grup, false);
    // Yan koruma çıtası + kapı kolları
    kutu(0.032, 0.055, 1.66, tamponM, xYuz + s * 0.008, 0.58, -0.02, grup, false);
    kutu(0.038, 0.034, 0.14, cerceveM, xYuz + s * 0.015, 0.80, -0.06, grup, false);
    kutu(0.038, 0.034, 0.14, cerceveM, xYuz + s * 0.015, 0.80, -0.70, grup, false);
    // Yan aynalar
    kutu(0.10, 0.04, 0.05, cerceveM, s * 0.85, 0.95, 0.56, grup, false);
    kutu(0.14, 0.10, 0.08, tamponM, s * 0.94, 0.97, 0.54, grup, true);
  }

  // 8) Ön ve arka plaka ("04 AGR 04")
  const onPlaka = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.11), plakaM);
  onPlaka.position.set(0, 0.48, 2.242);
  grup.add(onPlaka);
  const arkaPlaka = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.12), plakaM);
  arkaPlaka.position.set(0, 0.73, -2.126);
  arkaPlaka.rotation.y = Math.PI;
  grup.add(arkaPlaka);

  // 9) 5 kollu jantlı 4 tekerlek (mil → direksiyon, teker → dönüş)
  const lastikG = new THREE.CylinderGeometry(0.34, 0.34, 0.23, 16).rotateZ(Math.PI / 2);
  const jantHalkaG = new THREE.CylinderGeometry(0.21, 0.21, 0.236, 14).rotateZ(Math.PI / 2);
  const icKoyuG = new THREE.CylinderGeometry(0.18, 0.18, 0.242, 12).rotateZ(Math.PI / 2);
  const gobekG = new THREE.CylinderGeometry(0.055, 0.055, 0.254, 10).rotateZ(Math.PI / 2);
  const kolG = new THREE.BoxGeometry(0.248, 0.18, 0.042);

  const tekerler = [], onlar = [];
  for (const [x, z] of [[0.79, 1.30], [-0.79, 1.30], [0.79, -1.28], [-0.79, -1.28]]) {
    const mil = new THREE.Group();
    mil.position.set(x, 0.34, z);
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

  return {
    grup,
    tekerler,
    onlar,
    renkAyarla(hex) {
      if (hex) govdeM.color.set(hex);
    },
    // lambalar (arac-isiklari.js): far 0|1|2, stop, geri, sinyal (iki yan birlikte yanar), gece stop camları hafif parlar
    lambalar({ far = 0, stop = false, geri = false, sinyal = 0, sinyalYanik = false } = {}) {
      farM.emissive.set(far ? '#fff0c0' : A.farIsik); farM.emissiveIntensity = far === 2 ? 2.6 : far ? 1.7 : 1;
      stopM.emissive.set(stop ? '#ff1e0e' : far ? '#8a0c06' : '#6b0d08'); stopM.emissiveIntensity = stop ? 2.4 : far ? 1.4 : 1;
      geriM.emissive.set(geri ? '#ffffff' : '#000000'); geriM.emissiveIntensity = geri ? 1.5 : 1;
      const yan = sinyal && sinyalYanik;
      sinyalM.emissive.set(yan ? '#ffa020' : '#5c3406'); sinyalM.emissiveIntensity = yan ? 2.4 : 1;
    },
    plakaAyarla(yazi) {
      const temiz = String(yazi ?? '04 AGR 04').toUpperCase().trim().slice(0, 12) || '04 AGR 04';
      const yeniM = plakaMalzemesi(temiz, ozelMalzeme);
      onPlaka.material = yeniM;
      arkaPlaka.material = yeniM;
    },
  };
}
