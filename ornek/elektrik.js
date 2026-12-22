// Elektrik direkleri ve sarkık teller: kasaba sokaklarında yolun bir yanında ~35 m arayla beton direk + travers,
// aralarında üç tel (zincir eğrisi gibi sarkık). Direkler InstancedMesh, teller tek LineSegments: 2 çizim çağrısı.
import * as THREE from './lib/three.module.js';

const H = (x, z, t) => { let h = Math.imul((Math.floor(x * 1.7) | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((Math.floor(z * 2.3) | 0) + t * 911, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

export function elektrikKur(yollar, zemin, malzeme, { merkez = [-3950, -2860], yaricap = 1700, dizin = null, yd = null } = {}) {
  const grup = new THREE.Group(); grup.name = 'elektrik';
  const direkler = [], teller = [], izgara = new Map(), K = 12;
  const yakinVar = (x, z, r) => { for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const [px, pz] of izgara.get((Math.floor(x / K) + a) + ',' + (Math.floor(z / K) + c)) ?? []) if (Math.hypot(px - x, pz - z) < r) return true; return false; };
  const ekle = (x, z) => { const k = Math.floor(x / K) + ',' + Math.floor(z / K); if (!izgara.has(k)) izgara.set(k, []); izgara.get(k).push([x, z]); };
  const BOY = 8.4;
  for (const y of yollar) {
    if (y.s !== 'sokak' && y.s !== 'ara') continue;
    const yan = H(y.p[0], y.p[1], 1) < 0.5 ? 1 : -1, ofs = y.g / 2 + 1.0;
    let s = 0, onceki = null, hedef = 10 + H(y.p[1], y.p[0], 2) * 20;
    for (let i = 2; i < y.p.length; i += 2) {
      const ax = y.p[i - 2], az = y.p[i - 1], bx = y.p[i], bz = y.p[i + 1], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.1) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L;
      for (let u = 0; u < L; u += 1) {
        s += 1;
        if (s < hedef) continue;
        hedef = s + 32 + H(ax + u, az, 3) * 8;
        const x = ax + tx * u - tz * ofs * yan, z = az + tz * u + tx * ofs * yan;
        if (Math.hypot(x - merkez[0], z - merkez[1]) > yaricap || !zemin.yakin.icinde(x, z, 80)) { onceki = null; continue; }
        if (dizin?.icinde(x, z) || (yd && yd.mesafe(x, z) < 0.3) || yakinVar(x, z, 14)) { onceki = null; continue; }
        const y0 = zemin.y(x, z) + 0.1, d = { x, z, y: y0, yon: Math.atan2(tx, tz) };
        direkler.push(d); ekle(x, z);
        if (onceki && Math.hypot(onceki.x - x, onceki.z - z) < 60) teller.push([onceki, d]);
        onceki = d;
      }
    }
  }
  // direk: beton gövde + travers (yola dik değil, yol boyunca: teller boyunca uzanır)
  const govde = new THREE.CylinderGeometry(0.11, 0.17, BOY, 6).translate(0, BOY / 2, 0).toNonIndexed();
  const travers = new THREE.BoxGeometry(1.7, 0.12, 0.12).translate(0, BOY - 0.45, 0).rotateY(Math.PI / 2).toNonIndexed();
  const izolator = new THREE.CylinderGeometry(0.05, 0.05, 0.22, 5).toNonIndexed();
  const parcalar = [[govde, '#a7a49d'], [travers, '#7d7a74']];
  for (const zz of [-0.7, 0, 0.7]) parcalar.push([izolator.clone().translate(0, BOY - 0.28, zz), '#3c5a6e']);
  const P = [], N = [], C = [], c = new THREE.Color();
  for (const [g, renk] of parcalar) {
    g.computeVertexNormals(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
    c.set(renk); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b);
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); dg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); dg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  // sade direk (telefonda uzaktakiler, ornek-yakin.js): yalnız gövde + travers (ilk köşeler); izolatörler 50 m'den öte seçilmez
  const ns = govde.attributes.position.count + travers.attributes.position.count, sg = new THREE.BufferGeometry();
  for (const ad of ['position', 'normal', 'color']) sg.setAttribute(ad, new THREE.Float32BufferAttribute(dg.attributes[ad].array.slice(0, ns * 3), 3));
  const im = new THREE.InstancedMesh(dg, malzeme('bina', { vertexColors: true }), direkler.length);
  im.userData.sadeGeo = sg;
  const o = new THREE.Object3D();
  direkler.forEach((d, i) => { o.position.set(d.x, d.y, d.z); o.rotation.set(0, d.yon, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  Object.assign(im, { castShadow: true, receiveShadow: false, name: 'elektrik_direkleri' });
  im.computeBoundingSphere();
  if (im.material.userData) im.material.userData.outlineParameters = { visible: false };
  grup.add(im);
  // teller: üç iletken, 8 parçalı sarkık eğri (orta noktada ~0,45 m sarkma)
  const T = [];
  for (const [a, b] of teller) {
    const ux = Math.sin(a.yon), uz = Math.cos(a.yon), vx = Math.sin(b.yon), vz = Math.cos(b.yon);
    for (const k of [-0.7, 0, 0.7]) {
      const ax = a.x + ux * k, az = a.z + uz * k, ay = a.y + BOY - 0.17, bx = b.x + vx * k, bz = b.z + vz * k, by = b.y + BOY - 0.17;
      const n = 8, sark = 0.45 + Math.hypot(bx - ax, bz - az) * 0.004;
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, f = (t) => [ax + (bx - ax) * t, ay + (by - ay) * t - sark * 4 * t * (1 - t), az + (bz - az) * t];
        T.push(...f(t0), ...f(t1));
      }
    }
  }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); tg.computeBoundingSphere();
  // çizgi uzakta incelmez: uzaklıkla solar, 500 m'den sonra çizilmez (5 km'den bütün teller üst üste binip kasabayı siyah gösteriyordu)
  const telM = new THREE.LineBasicMaterial({ color: '#262626', transparent: true, opacity: 0.8, depthWrite: false });
  telM.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTelU;').replace('#include <project_vertex>', '#include <project_vertex>\nvTelU = -mvPosition.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTelU;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= clamp(45.0 / max(vTelU, 1.0), 0.0, 1.0) * smoothstep(500.0, 260.0, vTelU);\nif (diffuseColor.a < 0.01) discard;');
  };
  telM.customProgramCacheKey = () => 'kasaba-tel-1';
  const tel = new THREE.LineSegments(tg, telM);
  tel.name = 'elektrik_telleri';
  grup.add(tel);
  grup.userData.sayi = { direk: direkler.length, aciklik: teller.length };
  return grup;
}
