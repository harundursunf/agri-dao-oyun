// Durağan parçaları birleştir: bir grubun doğrudan Mesh çocuklarını malzemeye göre tek geometride toplar (çizim çağrısı azalır).
// Korunanlar, örneklenmiş ağlar, dokulu (map) malzemeler ve tek kalanlar dokunulmadan kalır. Konum, normal, varsa renk ve uv taşınır.
import * as THREE from './lib/three.module.js';

export function birlestirStatik(ust, korunan = new Set()) {
  const gruplar = new Map();
  for (const c of ust.children) {
    if (!c.isMesh || c.isInstancedMesh || c.isSkinnedMesh || korunan.has(c) || c.children.length || c.material?.map || Array.isArray(c.material)) continue;
    const k = c.material;
    if (!gruplar.has(k)) gruplar.set(k, []);
    gruplar.get(k).push(c);
  }
  let azalan = 0;
  for (const [mat, liste] of gruplar) {
    if (liste.length < 2) continue;
    const renkli = liste.every((c) => c.geometry.attributes.color), uvli = liste.every((c) => c.geometry.attributes.uv);
    const P = [], N = [], C = [], U = [];
    for (const c of liste) {
      c.updateMatrix();
      const g = (c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone()).applyMatrix4(c.matrix);
      if (!g.attributes.normal) g.computeVertexNormals();
      P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
      if (renkli) C.push(...g.attributes.color.array);
      if (uvli) U.push(...g.attributes.uv.array);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    if (renkli) g.setAttribute('color', new THREE.Float32BufferAttribute(C, liste[0].geometry.attributes.color.itemSize));
    if (uvli) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    const m = new THREE.Mesh(g, mat);
    m.castShadow = liste.some((c) => c.castShadow); m.receiveShadow = liste.some((c) => c.receiveShadow);
    for (const c of liste) ust.remove(c);
    ust.add(m);
    azalan += liste.length - 1;
  }
  return azalan;
}
