// Birinci şahıs av tüfeği: ceviz kundaklı sürgülü (bolt action) tüfek, 4–12× dürbün, eldivenli eller ve mont kolları.
// Ayrı bir sahnede ve kamerada, dünya çiziminden sonra derinlik temizlenerek çizilir: ağaca, kayaya yaklaşınca tüfek içine girmez.
// Işık: dünyanın güneşi ve gök ışığı, kameraya göre çevrilerek (tüfek gölgede kararır, öğlen parlar).
// Hareketler: bel hizası ↔ nişan (dürbün göze gelir), yürürken sallanma, nefes salınımı, geri tepme, sürgü çekme (kovan fırlar),
// şarjör doldurma (tüfek yana yatar), namlu alevi.
import * as THREE from './lib/three.module.js';
import { Biriktir } from './av-agac.js';

const R = (h) => new THREE.Color(h);
const K = { ceviz: R('#6b4026'), ceviz2: R('#8c5630'), kabza: R('#56331e'), lastik: R('#222222'), celik: R('#3b3f46'), celikAcik: R('#626872'), durbun: R('#2b2e34'), mercek: R('#14243a'), eldiven: R('#3b2f25'), eldiven2: R('#2c231b'), mont: R('#4a5132'), mont2: R('#3c4228'), turuncu: R('#d8641c'), pirinc: R('#c9a043') };
const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Yerel çerçeve: namlu ekseni −z boyunca (namlu ucu z = −0,78; dipçik z = +0,38), y = 0 namlu ekseni, dürbün ekseni y = +0,048.
export const DURBUN_Y = 0.048, DURBUN_ARKA = 0.17;

function kundak(B) {
  // dipçik + kabza + ön kundak profili (z, y); profil x = −z (y ekseni etrafında çevirince z'ye oturur)
  const P = [[0.37, -0.028], [0.38, -0.135], [0.31, -0.138], [0.2, -0.11], [0.125, -0.08], [0.085, -0.114], [0.05, -0.106], [0.036, -0.05], [-0.05, -0.046], [-0.37, -0.039], [-0.43, -0.034], [-0.44, -0.016], [-0.15, -0.011], [0.06, -0.011], [0.11, -0.024], [0.3, -0.014]];
  const sh = new THREE.Shape(P.map(([z, y]) => new THREE.Vector2(-z, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.036, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.006, bevelSegments: 2, curveSegments: 4, steps: 1 });
  g.rotateY(Math.PI / 2); g.translate(-0.018, 0, 0);
  B.ekle(g, (x, y, z) => { const c = new THREE.Color().copy(K.ceviz).lerp(K.ceviz2, 0.5 + 0.5 * Math.sin(z * 90 + y * 40)); if (z > 0.03 && z < 0.12 && y < -0.05) c.lerp(K.kabza, 0.6); return c.multiplyScalar(0.92 + 0.08 * Math.sin(z * 260)); });
  B.ekle(new THREE.BoxGeometry(0.05, 0.112, 0.022).translate(0, -0.081, 0.385), K.lastik); // dipçik lastiği
}
function metal(B) {
  const yatay = (geo, x, y, z) => B.ekle(geo.rotateX(Math.PI / 2).translate(x, y, z), K.celik); // y ekseni → z ekseni
  B.boru([0, 0, -0.06], [0, 0, -0.78], 0.0115, 0.0092, K.celik, 10, false);                        // namlu
  B.ekle(new THREE.TorusGeometry(0.0085, 0.0018, 4, 10).translate(0, 0, -0.78), K.celikAcik);        // namlu ağzı
  B.boru([0, 0, -0.17], [0, 0, 0.055], 0.0165, 0.0165, K.celik, 10, false);                           // mekanizma gövdesi
  B.ekle(new THREE.BoxGeometry(0.022, 0.02, 0.07).translate(0, -0.045, -0.04), K.celik);              // şarjör tabanı
  const kayis = new THREE.TorusGeometry(0.026, 0.0035, 4, 10, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI); kayis.translate(0, -0.05, 0.02);
  B.ekle(kayis, K.celik);                                                                             // tetik korkuluğu
  B.ekle(new THREE.BoxGeometry(0.006, 0.026, 0.008).rotateX(0.35).translate(0, -0.062, 0.018), K.celikAcik); // tetik
  for (const z of [-0.36, 0.27]) yatay(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 6), 0, z < 0 ? -0.05 : -0.155, z); // kayış mapaları
  // dürbün
  const prof = [[0.0, -0.243], [0.023, -0.243], [0.025, -0.232], [0.025, -0.175], [0.0128, -0.135], [0.0128, 0.085], [0.0195, 0.118], [0.0198, DURBUN_ARKA], [0.0, DURBUN_ARKA]].map(([r, z]) => new THREE.Vector2(r, z));
  const dg = new THREE.LatheGeometry(prof, 14).rotateX(Math.PI / 2); // y ekseni → z
  // LatheGeometry (y ekseni) → rotateX(π/2): y → z yönüne; profilin z'si yeni z olur
  dg.translate(0, DURBUN_Y, 0);
  B.ekle(dg, K.durbun);
  for (const [x, y, rx, rz] of [[0, DURBUN_Y + 0.016, 0, 0], [0.016, DURBUN_Y, 0, -Math.PI / 2]]) B.ekle(new THREE.CylinderGeometry(0.0105, 0.0105, 0.018, 10).rotateZ(rz).rotateX(rx).translate(x, y, -0.02), K.celikAcik); // kuleler
  for (const z of [-0.085, 0.03]) { B.ekle(new THREE.CylinderGeometry(0.0158, 0.0158, 0.013, 12).rotateX(Math.PI / 2).translate(0, DURBUN_Y, z), K.celik); B.ekle(new THREE.BoxGeometry(0.014, 0.034, 0.013).translate(0, DURBUN_Y * 0.42, z), K.celik); }
  B.ekle(new THREE.CircleGeometry(0.0225, 14).rotateY(Math.PI).translate(0, DURBUN_Y, -0.2435), K.mercek); // objektif
  B.ekle(new THREE.CircleGeometry(0.018, 14).translate(0, DURBUN_Y, DURBUN_ARKA + 0.0005), K.mercek);       // göz merceği
}
const elYardim = (B) => {
  // parmaklar kavranan parçayı saran yaylar (TorusGeometry yayı): sol el ön kundağı, sağ el kabzayı tutar
  const yay = (r, tup, bas, aci, m, renk) => B.ekle(new THREE.TorusGeometry(r, tup, 6, 9, aci).rotateZ(bas).applyMatrix4(m), renk);
  const kum = (cx, cy, cz, rx, ry, rz, renk, m = null) => { const g = new THREE.SphereGeometry(1, 10, 8).scale(rx, ry, rz).translate(cx, cy, cz); if (m) g.applyMatrix4(m); B.ekle(g, renk); };
  const M = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
  return { yay, kum, M };
};
function solEl(B, dz = 0) { // ön kundağı kavrayan sol el (dz: ön kundak konumu farkı)
  const { yay, kum, M } = elYardim(B);
  // sol el: avuç kundağın altında sağa yakın, dört parmak alttan sola dolanıp üst sola çıkar, başparmak sağ yanda öne uzanır
  kum(0.016, -0.057, -0.268 + dz, 0.024, 0.017, 0.05, K.eldiven);
  for (let i = 0; i < 4; i++) yay(0.031 - i * 0.0015, 0.0092, (135 * Math.PI) / 180, (160 * Math.PI) / 180, M(0, -0.029, -0.238 - i * 0.02 + dz), i % 2 ? K.eldiven : K.eldiven2);
  B.boru([0.024, -0.042, -0.24 + dz], [0.029, -0.026, -0.296 + dz], 0.0095, 0.0085, K.eldiven, 7);
  kum(0.012, -0.072, -0.222 + dz, 0.026, 0.024, 0.03, K.eldiven2);                                       // bilek
  B.boru([0.012, -0.08, -0.215 + dz], [-0.15, -0.36, 0.03 + dz], 0.03, 0.045, K.mont2, 10);                  // sol kol
}
function sagEl(B) { // kabzayı kavrayan sağ el
  const { yay, kum, M } = elYardim(B);
  // sağ el: kabzanın sağında elin sırtı, üç parmak kabzayı önden sarar, işaret parmağı tetikte, başparmak bileğin üstünden sola
  const egik = -0.5; // kabza ekseni geriye yatık
  for (let i = 0; i < 3; i++) yay(0.024, 0.0095, (160 * Math.PI) / 180, (200 * Math.PI) / 180, new THREE.Matrix4().multiplyMatrices(M(0, -0.075 - i * 0.016, 0.057 + i * 0.009), new THREE.Matrix4().makeRotationX(Math.PI / 2 + egik)), i % 2 ? K.eldiven : K.eldiven2);
  kum(0.026, -0.082, 0.078, 0.016, 0.042, 0.034, K.eldiven, M(0, 0, 0, egik * 0.6, 0, 0));
  B.boru([0.018, -0.06, 0.05], [0.006, -0.062, 0.016], 0.0088, 0.008, K.eldiven2, 7);               // işaret parmağı tetiğe
  B.boru([0.024, -0.04, 0.09], [-0.016, -0.027, 0.062], 0.0098, 0.0088, K.eldiven, 7);             // başparmak
  kum(0.028, -0.095, 0.112, 0.026, 0.03, 0.032, K.eldiven2);                                       // bilek
  B.boru([0.03, -0.1, 0.115], [0.13, -0.32, 0.43], 0.031, 0.046, K.mont, 10);                      // sağ kol
  B.boru([0.03, -0.1, 0.115], [0.045, -0.125, 0.16], 0.034, 0.035, K.turuncu, 10);                 // mont kolu ağzı (turuncu av şeridi)
}
function eller(B) { solEl(B); sagEl(B); }
// ---- çifte (yan yana çift namlu, kırma av tüfeği; saçmalı) ----
export const MENTESE = { y: -0.022, z: -0.065 }; // namlular bu menteşe etrafında aşağı kırılır
function cifteDipcik(B) { // dipçik ve kabza (ön kundak namluyla birlikte kırılır); nişanda gizlenir
  // dipçik sırtı nişan şeridinin ~4–6 cm altında (av tüfeği düşüşü): nişan alınca göz şeridin üstünde, dipçik görüş dışında
  const P = [[0.37, -0.05], [0.38, -0.155], [0.3, -0.155], [0.2, -0.12], [0.125, -0.088], [0.085, -0.112], [0.05, -0.104], [0.04, -0.046], [0.062, -0.036], [0.062, -0.01], [0.11, -0.03], [0.3, -0.037]];
  const sh = new THREE.Shape(P.map(([z, y]) => new THREE.Vector2(-z, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.034, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.006, bevelSegments: 2, curveSegments: 4, steps: 1 });
  g.rotateY(Math.PI / 2); g.translate(-0.017, 0, 0);
  B.ekle(g, (x, y, z) => { const c = new THREE.Color().copy(K.ceviz).lerp(K.ceviz2, 0.5 + 0.5 * Math.sin(z * 80 + y * 35)); return c.multiplyScalar(0.92 + 0.08 * Math.sin(z * 240)); });
  B.ekle(new THREE.BoxGeometry(0.048, 0.106, 0.02).translate(0, -0.1, 0.384), K.lastik);
}
const GUMUS = new THREE.Color('#9a9b9e'), GUMUS2 = new THREE.Color('#6d6e72');
function cifteKilit(B) {
  // kilit gövdesi (çelik, yanları hafif gravürlü açık ton), üst kol, tetik korkuluğu, iki tetik
  B.ekle(new THREE.BoxGeometry(0.042, 0.046, 0.13).translate(0, -0.016, -0.005), (x, y, z) => (Math.abs(x) > 0.02 ? (Math.sin(z * 160) * Math.sin(y * 200) > 0.2 ? GUMUS2 : GUMUS) : y > 0.005 ? GUMUS : K.celik)); // gümüş, yanları gravürlü
  B.ekle(new THREE.BoxGeometry(0.03, 0.004, 0.1).translate(0, 0.008, -0.01), K.celikAcik);  // kilit üstü (açık çelik, şeridin devamı)
  B.ekle(new THREE.BoxGeometry(0.012, 0.005, 0.04).translate(0.004, 0.011, 0.055), K.celikAcik); // üst kol
  const kayis = new THREE.TorusGeometry(0.026, 0.0035, 4, 10, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI); kayis.translate(0, -0.04, 0.015);
  B.ekle(kayis, K.celik);
  for (const z of [0.0, 0.02]) B.ekle(new THREE.BoxGeometry(0.006, 0.024, 0.007).rotateX(0.35).translate(0, -0.052, z), K.celikAcik);
}
function cifteNamlu(B) { // iki namlu, aralarında düz nişan şeridi, ucunda arpacık; altında ön kundak
  for (const x of [-0.0108, 0.0108]) {
    B.boru([x, 0, MENTESE.z], [x, 0, -0.78], 0.0112, 0.0104, K.celik, 12, false);
    B.ekle(new THREE.TorusGeometry(0.0094, 0.0016, 4, 12).translate(x, 0, -0.78), K.celikAcik);
    B.ekle(new THREE.CircleGeometry(0.0094, 12).rotateY(Math.PI).translate(x, 0, -0.7795), R('#0a0a0b'));
  }
  B.ekle(new THREE.BoxGeometry(0.008, 0.006, 0.7).translate(0, 0.0125, -0.42), K.celikAcik);            // nişan şeridi
  B.ekle(new THREE.SphereGeometry(0.0028, 8, 6).translate(0, 0.018, -0.772), R('#e8e2d0'));             // arpacık
  B.ekle(new THREE.BoxGeometry(0.02, 0.008, 0.68).translate(0, -0.012, -0.42), K.celik);                // alt şerit
  B.ekle(new THREE.BoxGeometry(0.044, 0.03, 0.06).translate(0, -0.006, -0.035), K.celik);               // namlu bloğu
  const sh = new THREE.Shape([[-0.075, -0.012], [-0.3, -0.014], [-0.31, -0.026], [-0.29, -0.038], [-0.085, -0.04]].map(([z, y]) => new THREE.Vector2(-z, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.036, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2, curveSegments: 3, steps: 1 });
  g.rotateY(Math.PI / 2); g.translate(-0.018, 0, 0);
  B.ekle(g, (x, y, z) => new THREE.Color().copy(K.ceviz).lerp(K.ceviz2, 0.5 + 0.5 * Math.sin(z * 80)));         // ön kundak
}
function fisekGeometrisi() { // av fişeği: kırmızı plastik gövde, pirinç dip
  const B = new Biriktir();
  B.boru([0, 0, -0.035], [0, 0, 0.03], 0.0098, 0.0098, R('#b3261e'), 8, false);
  B.boru([0, 0, 0.022], [0, 0, 0.035], 0.0104, 0.0104, K.pirinc, 8, false);
  B.ekle(new THREE.CircleGeometry(0.0104, 8).translate(0, 0, 0.035), K.pirinc);
  return B.geometri();
}
function surguGeometrisi() {
  const B = new Biriktir();
  B.boru([0, 0.004, -0.02], [0, 0.004, 0.08], 0.0098, 0.0098, K.celikAcik, 8, false);
  B.boru([0.008, 0.004, 0.066], [0.052, -0.022, 0.07], 0.0055, 0.0045, K.celikAcik, 6);
  B.ekle(new THREE.SphereGeometry(0.011, 8, 6).translate(0.056, -0.025, 0.07), K.celik);
  return B.geometri();
}

function alevDokusu() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 1, 32, 32, 31);
  gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.25, 'rgba(255,200,90,0.9)'); gr.addColorStop(0.6, 'rgba(255,120,30,0.35)'); gr.addColorStop(1, 'rgba(255,80,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,220,140,0.55)'; g.lineWidth = 3;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + Math.cos(a) * 30, 32 + Math.sin(a) * 30); g.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function tufekKur({ mobil = false, tur = 'tufek' } = {}) {
  const cifte = tur === 'cifte';
  const sahne = new THREE.Scene();
  const kam = new THREE.PerspectiveCamera(45, 1, 0.01, 6);
  const hemi = new THREE.HemisphereLight('#dfe8f2', '#5a4a3c', 1.0), gunes = new THREE.DirectionalLight('#fff4e0', 1.5);
  sahne.add(hemi, gunes, gunes.target);
  const kok = new THREE.Group(); sahne.add(kok);
  const malz = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.06 });
  const B = new Biriktir();
  let dipcik = null;
  if (cifte) { cifteKilit(B); const DB = new Biriktir(); cifteDipcik(DB); sagEl(DB); dipcik = new THREE.Mesh(DB.geometri(), malz); kok.add(dipcik); }
  else { kundak(B); metal(B); eller(B); }
  const govde = new THREE.Mesh(B.geometri(), malz); kok.add(govde);
  const surgu = cifte ? null : new THREE.Mesh(surguGeometrisi(), malz); if (surgu) kok.add(surgu);
  let namlu = null, atildi = false; const fisekler = [];
  if (cifte) { // namlu + ön kundak + sol el: menteşe etrafında kırılır
    const NB = new Biriktir(); cifteNamlu(NB); solEl(NB, 0.07);
    const ng = NB.geometri(); ng.translate(0, -MENTESE.y, -MENTESE.z);
    namlu = new THREE.Mesh(ng, malz); namlu.position.set(0, MENTESE.y, MENTESE.z); kok.add(namlu);
    const fg = fisekGeometrisi(), fm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.3 });
    for (let i = 0; i < 2; i++) { const f = new THREE.Mesh(fg, fm); f.visible = false; sahne.add(f); fisekler.push({ m: f, t: 9, p: new THREE.Vector3(), v: new THREE.Vector3() }); }
  }
  const kovanM = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.05, 7).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: K.pirinc, roughness: 0.35, metalness: 0.8 }));
  kovanM.visible = false; sahne.add(kovanM);
  const alev = new THREE.Sprite(new THREE.SpriteMaterial({ map: alevDokusu(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  alev.position.set(0, 0, cifte ? -0.8 : -0.84); alev.scale.setScalar(0.22); alev.visible = false; kok.add(alev);
  const duman = new THREE.Sprite(new THREE.SpriteMaterial({ map: alev.material.map, color: '#cfcac0', transparent: true, opacity: 0, depthWrite: false }));
  duman.position.set(0, 0.01, -0.9); kok.add(duman);

  // durum
  let nisan = 0, tepme = 0, surguT = 1, doldurT = 1, alevT = 0, dumanT = 1, kovan = null, zaman = 0;
  const BEL = { p: new THREE.Vector3(0.16, -0.17, -0.55), r: new THREE.Euler(-0.02, 0.02, 0.07) };
  const NISAN = cifte ? { p: new THREE.Vector3(0, -0.075, -0.3), r: new THREE.Euler(0.07, 0, 0) } : { p: new THREE.Vector3(0, -DURBUN_Y, -(DURBUN_ARKA + 0.1)), r: new THREE.Euler(0, 0, 0) }; // çifte: arpacık ekranın ortasında, namlu hafif yukarı (kilit ve dipçik görüşün altında)
  const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _d = new THREE.Vector3();

  return {
    sahne, kam,
    get nisan() { return nisan; },
    get mesgul() { return surguT < 1 || doldurT < 1; },
    get doluyor() { return doldurT < 1; },
    ates() { tepme = 1; alevT = 0.06; dumanT = 0; alev.material.rotation = Math.random() * 6.28; },
    surguCek() { surguT = 0; kovan = null; },
    doldur(sure = 2.4) { doldurT = 0; this._doldurSure = sure; },
    _doldurSure: 2.4,
    // dt, { nisanHedef 0..1, hiz (m/sn), adimFaz, comel, nefes (0..1 salınım), kosuyor }
    guncelle(dt, d) {
      zaman += dt;
      const hedef = d.nisanHedef && doldurT >= 1 ? 1 : 0;
      nisan += (hedef - nisan) * Math.min(1, dt * (hedef ? 9 : 11));
      if (Math.abs(hedef - nisan) < 0.002) nisan = hedef;
      tepme = Math.max(0, tepme - dt * 4.2);
      if (alevT > 0) alevT -= dt;
      if (dumanT < 1) dumanT = Math.min(1, dumanT + dt * 0.9);
      // sürgü: 0–0,18 kalk, 0,18–0,48 geri, 0,48–0,78 ileri, 0,78–1 in
      if (surguT < 1) surguT = Math.min(1, surguT + dt / 0.78);
      if (doldurT < 1) doldurT = Math.min(1, doldurT + dt / this._doldurSure);
      const acik = doldurT < 1 ? (doldurT < 0.86 ? 1 : 1 - (doldurT - 0.86) / 0.14) : surguT < 1 ? (surguT < 0.18 ? surguT / 0.18 : surguT < 0.78 ? 1 : 1 - (surguT - 0.78) / 0.22) : 0;
      const geri = doldurT < 1 ? (doldurT < 0.86 ? 1 : 1 - (doldurT - 0.86) / 0.14) : surguT < 1 ? (surguT < 0.18 ? 0 : surguT < 0.48 ? (surguT - 0.18) / 0.3 : surguT < 0.78 ? 1 - (surguT - 0.48) / 0.3 : 0) : 0;
      if (surgu) { surgu.rotation.z = acik * 1.05; surgu.position.z = geri * 0.075; }
      if (namlu) { // kırma: doldururken namlular aşağı açılır, boş kovanlar geriye fırlar
        const kir = doldurT < 1 ? Math.min(1, doldurT / 0.15) * (doldurT > 0.85 ? Math.max(0, 1 - (doldurT - 0.85) / 0.12) : 1) : 0;
        namlu.rotation.x = -kir * 0.62;
        if (doldurT < 1 && doldurT > 0.15 && !atildi) { atildi = true; for (const [i, f] of fisekler.entries()) { f.t = 0; f.p.set(i ? 0.011 : -0.011, MENTESE.y + 0.03, MENTESE.z - 0.02); f.v.set((i ? 0.7 : 0.45), 1.5, 0.5); } }
        if (doldurT >= 1) atildi = false;
        for (const f of fisekler) { f.t += dt; f.v.y -= 9.8 * dt; f.p.addScaledVector(f.v, dt); f.m.visible = f.t < 0.7 && kok.visible; f.m.position.copy(f.p).applyEuler(kok.rotation).add(kok.position); f.m.rotation.set(f.t * 9, f.t * 4, 0); }
      }
      if (surgu && surguT >= 0.45 && surguT < 0.5 && !kovan) { // kovan fırlar (sağa, yukarı)
        kovan = { p: new THREE.Vector3(0.03, 0.02, 0.02), v: new THREE.Vector3(0.9 + Math.random() * 0.3, 1.1 + Math.random() * 0.4, 0.25), r: 0, t: 0 };
      }
      // duruş: bel ↔ nişan, yürüme salınımı, nefes, geri tepme, sürgü ve doldurma eğilmesi
      const n = nisan * nisan * (3 - 2 * nisan);
      _p.copy(BEL.p).lerp(NISAN.p, n);
      const salla = (1 - n * 0.85) * Math.min(1, d.hiz / 3);
      const f = d.adimFaz * Math.PI * 2;
      _p.x += Math.sin(f) * 0.012 * salla * (d.kosuyor ? 2 : 1);
      _p.y += -Math.abs(Math.cos(f)) * 0.01 * salla * (d.kosuyor ? 2.2 : 1) + Math.sin(zaman * 1.7) * 0.0025 * (1 - n);
      _p.z += tepme * tepme * 0.075;
      const egil = (surguT < 1 ? Math.sin(Math.min(1, surguT) * Math.PI) * 0.12 : 0) * (1 - n * 0.7);
      const dolEg = doldurT < 1 ? smo(0, 0.12, doldurT) * (1 - smo(0.86, 1, doldurT)) : 0;
      // doldurma: tüfekte sağa yatırıp sürgüye bakılır; çiftede namlu aşağı, kırılmış yatak göze yakın
      const [ex, ey, ez] = cifte ? [-0.12, 0.4, 0.12] : [0.35, 0.25, 0.55];
      _e.set(BEL.r.x * (1 - n) + NISAN.r.x * n + tepme * tepme * (cifte ? 0.3 : 0.2) + dolEg * ex + (d.kosuyor ? 0.25 : 0) * (1 - n),
        BEL.r.y * (1 - n) + (d.kosuyor ? 0.5 : 0) * (1 - n) + dolEg * ey,
        BEL.r.z * (1 - n) + egil + dolEg * ez + Math.sin(f) * 0.02 * salla);
      if (d.kosuyor) { _p.x += 0.04 * (1 - n); _p.y -= 0.05 * (1 - n); }
      if (cifte) { _p.y += dolEg * 0.07; _p.z += dolEg * 0.12; _p.x -= dolEg * 0.1; } else { _p.y -= dolEg * 0.06; _p.x -= dolEg * 0.03; }
      const ind = d.indir ?? 0; // silah değiştirirken: aşağı indirilir (0..1)
      if (ind > 0) { _p.y -= ind * ind * 0.32; _p.x += ind * 0.05; _e.x -= ind * 0.7; _e.z += ind * 0.3; }
      kok.position.copy(_p); kok.rotation.copy(_e);
      kok.visible = cifte || n < 0.97; // dürbün göze gelince tüfek gizlenir (dürbün görünümü CSS katmanı); çiftede nişan şeridinden bakılır

      alev.visible = alevT > 0 && kok.visible; alev.scale.setScalar(0.16 + Math.random() * 0.12);
      duman.material.opacity = dumanT < 1 ? (1 - dumanT) * 0.35 : 0; duman.scale.setScalar(0.1 + dumanT * 0.5); duman.position.y = 0.01 + dumanT * 0.08;
      if (kovan) {
        kovan.t += dt; kovan.v.y -= 9.8 * dt; kovan.p.addScaledVector(kovan.v, dt); kovan.r += dt * 18;
        kovanM.visible = kovan.t < 0.7 && kok.visible;
        kovanM.position.copy(kovan.p).applyEuler(kok.rotation).add(kok.position); kovanM.rotation.set(kovan.r, kovan.r * 0.7, 0);
        if (kovan.t > 0.7) kovanM.visible = false;
      }
    },
    // dünya çiziminden sonra: derinlik temizlenir, tüfek üstte
    ciz(renderer, anaKam, o) {
      if (!kok.visible && !kovanM.visible) return;
      if (kam.aspect !== anaKam.aspect) { kam.aspect = anaKam.aspect; kam.updateProjectionMatrix(); }
      if (o?.gunes) {
        _q.copy(anaKam.quaternion).invert();
        _d.copy(o.gunes.position).sub(o.gunes.target.position).normalize().applyQuaternion(_q);
        gunes.position.copy(_d); gunes.color.copy(o.gunes.color); gunes.intensity = o.gunes.intensity * 1.1;
      }
      if (o?.hemi) { hemi.color.copy(o.hemi.color); hemi.groundColor.copy(o.hemi.groundColor); hemi.intensity = o.hemi.intensity * 1.5; }
      const eski = renderer.autoClear;
      renderer.autoClear = false; renderer.clearDepth(); renderer.render(sahne, kam); renderer.autoClear = eski;
    },
    gizle(g) { kok.visible = !g; },
  };
}
