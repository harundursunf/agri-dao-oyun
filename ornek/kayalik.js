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
