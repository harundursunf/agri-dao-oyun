// Bozkır bitki örtüsü: kameranın çevresinde ~180 m'lik alanda sık ot ve kuru çalı öbekleri. Kamera 20 m kayınca alan
// yeniden dizilir; öbekler dünya ızgarasına bağlı (konuma bağlı sayı) olduğu için yerinde kalır, kaymaz.
// Uydu örtüsüne göre (ESA WorldCover): çalılıkta sık, çayırda orta, kasaba içinde ve çıplakta seyrek; yol ve binaya girmez.
// Tek InstancedMesh, gölgesiz.
import * as THREE from './lib/three.module.js';

const H = (x, z, t) => { let h = Math.imul((Math.floor(x * 1.31) | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((Math.floor(z * 1.77) | 0) + t * 613, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

function obekGeometrisi() { // 5 çapraz, hafif eğik yaprak düzlemi; dipte koyu, uçta açık
  const P = [], C = [], alt = new THREE.Color('#545126'), ust = new THREE.Color('#b9a862');
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI, ca = Math.cos(a) * 0.45, sa = Math.sin(a) * 0.45, egik = k % 2 ? 0.14 : -0.14;
    const v = [[-ca, 0, -sa], [ca, 0, sa], [ca + egik, 0.75, sa], [-ca + egik, 0.75, -sa]];
    for (const [i, j, l] of [[0, 1, 2], [0, 2, 3]]) for (const q of [v[i], v[j], v[l]]) { P.push(...q); const c = q[1] > 0.1 ? ust : alt; C.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeVertexNormals();
  return g;
}

export function bitkiKur(iz, zemin, malzeme, { dizin = null, yd = null, merkez = [-3950, -2860], yaricap = 90, adim = 2.4 } = {}) {
  const n = Math.ceil((yaricap * 2) / adim), EN = n * n;
  const m = new THREE.InstancedMesh(obekGeometrisi(), malzeme('agac', { vertexColors: true, side: THREE.DoubleSide }), EN); // üslubun malzemesi (gökten ortam ışığı alır)
  Object.assign(m, { castShadow: false, receiveShadow: true, name: 'bitki', frustumCulled: false });
  m.material.userData.outlineParameters = { visible: false };
  const o = new THREE.Object3D(), c = new THREE.Color();
  // örnek rengi tamponu baştan: gölgelendirici ilk derlemede örnek rengiyle derlensin
  for (let k = 0; k < EN; k++) m.setColorAt(k, c.setRGB(1, 1, 1));
  m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.count = 0;
  let sonX = Infinity, sonZ = Infinity;
  const diz = (kx, kz) => {
    let say = 0;
    const gx0 = Math.floor((kx - yaricap) / adim), gz0 = Math.floor((kz - yaricap) / adim);
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
      const gx = gx0 + a, gz = gz0 + b, x = (gx + H(gx, gz, 1)) * adim, z = (gz + H(gz, gx, 2)) * adim;
      if (Math.hypot(x - kx, z - kz) > yaricap) continue;
      let sinif = 30;
      if (iz.icinde(x, z)) { const i = Math.round((x - iz.x0) / iz.dx), j = Math.round((z - iz.z0) / iz.dz); sinif = iz.ortu ? iz.ortu[j * iz.nx + i] : 30; }
      else if (zemin.y(x, z) > 3000) continue; // dağda yüksekte ot yok
      const olasilik = sinif === 20 ? 0.8 : sinif === 30 ? (Math.hypot(x - merkez[0], z - merkez[1]) < 1500 ? 0.18 : 0.6) : sinif === 40 ? 0.35 : sinif === 60 ? 0.12 : 0;
      if (H(x, z, 3) > olasilik) continue;
      if (dizin?.icinde(x, z) || (yd && yd.mesafe(x, z) < 2.2)) continue;
      const s = (sinif === 20 ? 1.3 : 0.75) * (0.55 + H(x, z, 4) * 0.9);
      o.position.set(x, zemin.y(x, z) - 0.04, z); o.rotation.set(0, H(z, x, 5) * 6.28, 0); o.scale.set(s, s * (0.7 + H(x, z, 6) * 0.6), s);
      o.updateMatrix(); m.setMatrixAt(say, o.matrix);
      m.setColorAt(say, c.setHSL(0.12 + H(x, z, 7) * 0.07, 0.38, 0.48 + H(z, x, 8) * 0.25)); // kuru sarıdan zeytine
      say++;
    }
    m.count = say;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  };
  // kamera 20 m kayınca alanı yeniden diz (birkaç ms)
  m.onBeforeRender = (r, s, kamera) => {
    const kx = kamera.position.x, kz = kamera.position.z;
    if (Math.hypot(kx - sonX, kz - sonZ) < 20) return;
    sonX = kx; sonZ = kz; diz(kx, kz);
  };
  m.diz = diz;
  return m;
}
