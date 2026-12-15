// Telefon: çok sayıda küçük örnekli nesne (InstancedMesh: sokak donatısı, elektrik direkleri) yalnız kameranın çevresinde
// çizilir. Her girdi için R içindeki örnekler asıl ağda; dışındakiler sade ağ verildiyse onda (ör. izolatörsüz direk), yoksa
// hiç çizilmez. Kamera 20 m oynayınca yeniden dizilir (birkaç bin örnek, telefonda ~1 ms). Asıl matris ve renkler saklanır;
// sınır küresi bütün örneklerle kalır (görünmeyeni ayıklama doğru çalışır). Mesafeler nesne boyuna göre seçilir: kesilen
// örnek ekranda birkaç noktadan küçüktür.
import * as THREE from './lib/three.module.js';

export function ornekYakinKur(girdiler) {
  const L = [];
  for (const { im, R, sade = null } of girdiler) {
    if (!im?.isInstancedMesh || im.count < 2) continue;
    const n = im.count, M = im.instanceMatrix.array.slice(0, n * 16), C = im.instanceColor ? im.instanceColor.array.slice(0, n * 3) : null;
    im.updateMatrixWorld(true);
    const e = im.matrixWorld.elements, X = new Float32Array(n), Z = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = M[i * 16 + 12], y = M[i * 16 + 13], z = M[i * 16 + 14];
      X[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; Z[i] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
    if (!im.boundingSphere) im.computeBoundingSphere();
    let sadeIm = null;
    if (sade) {
      sadeIm = new THREE.InstancedMesh(sade, im.material, n);
      Object.assign(sadeIm, { name: im.name + '_sade', castShadow: im.castShadow, receiveShadow: im.receiveShadow, frustumCulled: im.frustumCulled });
      sadeIm.position.copy(im.position); sadeIm.quaternion.copy(im.quaternion); sadeIm.scale.copy(im.scale);
      sadeIm.boundingSphere = im.boundingSphere.clone();
      if (C) sadeIm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      sadeIm.count = 0;
      im.parent?.add(sadeIm);
      sadeIm.updateMatrixWorld(true); sadeIm.matrixAutoUpdate = false;
    }
    L.push({ im, R2: R * R, M, C, X, Z, n, sadeIm });
  }
  let sx = Infinity, sz = Infinity;
  return {
    sayi: () => L.map((o) => `${o.im.name}:${o.im.count}/${o.n}${o.sadeIm ? '+' + o.sadeIm.count : ''}`).join(' '),
    guncelle(kx, kz) {
      if ((kx - sx) ** 2 + (kz - sz) ** 2 < 400) return;
      sx = kx; sz = kz;
      for (const o of L) {
        const A = o.im.instanceMatrix.array, AC = o.im.instanceColor?.array;
        const B = o.sadeIm?.instanceMatrix.array, BC = o.sadeIm?.instanceColor?.array;
        let a = 0, b = 0;
        for (let i = 0; i < o.n; i++) {
          const dx = o.X[i] - kx, dz = o.Z[i] - kz;
          if (dx * dx + dz * dz < o.R2) {
            A.set(o.M.subarray(i * 16, i * 16 + 16), a * 16); if (AC) AC.set(o.C.subarray(i * 3, i * 3 + 3), a * 3); a++;
          } else if (B) {
            B.set(o.M.subarray(i * 16, i * 16 + 16), b * 16); if (BC) BC.set(o.C.subarray(i * 3, i * 3 + 3), b * 3); b++;
          }
        }
        o.im.count = a; o.im.instanceMatrix.needsUpdate = true; if (AC) o.im.instanceColor.needsUpdate = true;
        if (o.sadeIm) { o.sadeIm.count = b; o.sadeIm.instanceMatrix.needsUpdate = true; if (BC) o.sadeIm.instanceColor.needsUpdate = true; }
      }
    },
  };
}
