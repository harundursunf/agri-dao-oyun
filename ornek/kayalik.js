// Kayalık yamaçlar: kasabayı çevreleyen volkanik tepelerin dik yamaçlarına kodla, düzensiz kaya çıkıntıları.
// Eğim arttıkça sıklaşır; yol ve binalara girmez. Tek InstancedMesh (bir çizim çağrısı).
import * as THREE from './lib/three.module.js';

const H = (x, z, t) => { let h = Math.imul((Math.floor(x * 0.37) | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((Math.floor(z * 0.53) | 0) + t * 733, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

function kayaGeometrisi() { // bozulmuş ikosahedron: her köşe kendi yönünde ±%35
  const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    const k = 0.7 + 0.6 * H(v.x * 50 + 3, v.z * 50 + v.y * 17, 1);
    P.setXYZ(i, v.x * k * 1.25, v.y * k * 0.75, v.z * k);
  }
  g.computeVertexNormals();
  return g;
}

export function kayalikKur(iz, zemin, malzeme, { dizin = null, yd = null, adim = 22, sinir = 2800 } = {}) {
  const yerler = [];
  for (let z = iz.z0 + adim; z < iz.z1 - adim && yerler.length < sinir; z += adim) for (let x = iz.x0 + adim; x < iz.x1 - adim && yerler.length < sinir; x += adim) {
    const jx = x + (H(x, z, 2) - 0.5) * adim, jz = z + (H(z, x, 3) - 0.5) * adim;
    const e = 6, gx = (zemin.y(jx + e, jz) - zemin.y(jx - e, jz)) / (2 * e), gz = (zemin.y(jx, jz + e) - zemin.y(jx, jz - e)) / (2 * e), egim = Math.hypot(gx, gz);
    if (egim < 0.32) continue;
    if (H(jx, jz, 4) > Math.min(0.85, (egim - 0.32) * 1.6)) continue; // dik yamaçta sık, ılımlıda seyrek
    if (dizin?.icinde(jx, jz) || (yd && yd.mesafe(jx, jz) < 4)) continue;
    const s = 1.2 + H(jx, jz, 5) * 4.5 * Math.min(1.5, egim);
    yerler.push([jx, jz, s, Math.atan2(gx, gz)]);
  }
  const m = new THREE.InstancedMesh(kayaGeometrisi(), malzeme('agac', { vertexColors: false, flatShading: true }), yerler.length);
  const o = new THREE.Object3D(), c = new THREE.Color(), RENK = ['#6f6359', '#7d7064', '#5f5650', '#857868', '#6a5f57'];
  yerler.forEach(([x, z, s, yon], i) => {
    o.position.set(x, zemin.y(x, z) - s * 0.28, z);
    o.rotation.set((H(x, z, 6) - 0.5) * 0.5, yon + H(z, x, 7) * 1.5, (H(x, z, 8) - 0.5) * 0.4);
    o.scale.set(s * (0.8 + H(x, z, 9) * 0.5), s * (0.6 + H(z, x, 10) * 0.5), s);
    o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, c.set(RENK[Math.floor(H(x, z, 11) * RENK.length)]));
  });
  Object.assign(m, { castShadow: false, receiveShadow: true, name: 'kayalik' }); // gölge geçişine girmez (performans)
  m.computeBoundingSphere();
  if (m.material.userData) m.material.userData.outlineParameters = { visible: false };
  return m;
}

// Ağrı Dağı volkanik blok alanı: kameranın 200 m çevresinde koyu bazalt bloklar (çoğu küçük, arada büyük kaya).
// 2.250 m üstünde başlar, yükseldikçe ve dikleştikçe sıklaşır; kamplara, tırmanış rotasına, kar/kayak yamacına girmez.
// Kamera 25 m kayınca yeniden dizilir; bloklar dünya ızgarasına bağlı olduğu için yerinde kalır. Gölgesiz (performans).
export function dagKayaAlaniKur(zemin, malzeme, { kutu = [6100, -25490, 28460, -8840], noktalar = [], rota = [], karY = 3850, yaricap = 200, adim = 4 } = {}) {
  const geo = kayaGeometrisi(), n = Math.ceil((yaricap * 2) / adim), EN = n * n;
  const m = new THREE.InstancedMesh(geo, malzeme('agac', { vertexColors: false, flatShading: true }), EN);
  Object.assign(m, { castShadow: false, receiveShadow: true, name: 'dag_kaya', frustumCulled: false });
  if (m.material.userData) m.material.userData.outlineParameters = { visible: false };
  const o = new THREE.Object3D(), c = new THREE.Color(), RENK = ['#46403b', '#3d3835', '#544b44', '#5c463b', '#4e4a46', '#62574d'].map((h) => new THREE.Color(h));
  for (let k = 0; k < EN; k++) m.setColorAt(k, c.setRGB(1, 1, 1));
  m.count = 0;
  const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const segUzak = (x, z) => { // rotaya en yakın uzaklık
    let d = Infinity;
    for (let i = 0; i < rota.length - 1; i++) {
      const a = rota[i], b = rota[i + 1], vx = b.x - a.x, vz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz)));
      d = Math.min(d, Math.hypot(x - a.x - vx * t, z - a.z - vz * t));
    }
    return d;
  };
  const diz = (kx, kz) => {
    let say = 0;
    const gx0 = Math.floor((kx - yaricap) / adim), gz0 = Math.floor((kz - yaricap) / adim);
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
      const gx = gx0 + a, gz = gz0 + b, x = (gx + H(gx * 3.1, gz * 3.1, 21)) * adim, z = (gz + H(gz * 3.1, gx * 3.1, 22)) * adim;
      const uz = Math.hypot(x - kx, z - kz);
      if (uz > yaricap || x < kutu[0] || x > kutu[2] || z < kutu[1] || z > kutu[3]) continue;
      const h = zemin.y(x, z);
      if (h < 2250 || h > karY) continue;
      const e = 3, gxs = (zemin.y(x + e, z) - zemin.y(x - e, z)) / (2 * e), gzs = (zemin.y(x, z + e) - zemin.y(x, z - e)) / (2 * e), egim = Math.hypot(gxs, gzs);
      const p = smo(2250, 3000, h) * 0.22 + smo(0.25, 0.7, egim) * 0.25 + 0.05 * smo(2250, 2600, h);
      if (H(x * 1.7, z * 1.7, 23) > p) continue;
      if (noktalar.some((q) => Math.hypot(x - q.x, z - q.z) < 30) || segUzak(x, z) < 4) continue;
      const r = H(z * 1.3, x * 1.3, 24), s = (r > 0.975 ? 2.6 + r * 1.8 : 0.3 + r * r * 1.8) * smo(yaricap, yaricap * 0.75, uz);
      if (s < 0.12) continue;
      o.position.set(x, h - s * 0.3, z);
      o.rotation.set((H(x, z, 25) - 0.5) * 0.6, H(z, x, 26) * 6.28, (H(x, z, 27) - 0.5) * 0.5);
      o.scale.set(s * (0.8 + H(x, z, 28) * 0.5), s * (0.55 + H(z, x, 29) * 0.5), s);
      o.updateMatrix(); m.setMatrixAt(say, o.matrix);
      m.setColorAt(say, c.copy(RENK[Math.floor(H(x, z, 30) * RENK.length)]).multiplyScalar(0.9 + H(z, x, 31) * 0.25));
      say++;
    }
    m.count = say;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  };
  let sonX = Infinity, sonZ = Infinity;
  m.onBeforeRender = (r, s, kamera) => {
    const kx = kamera.position.x, kz = kamera.position.z;
    if (Math.hypot(kx - sonX, kz - sonZ) < 25) return;
    sonX = kx; sonZ = kz;
    if (kx < kutu[0] - yaricap || kx > kutu[2] + yaricap || kz < kutu[1] - yaricap || kz > kutu[3] + yaricap) { m.count = 0; return; }
    diz(kx, kz);
  };
  m.diz = diz;
  return m;
}
