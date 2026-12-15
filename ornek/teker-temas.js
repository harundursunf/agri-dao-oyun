// Teker teması (yay altı kütle): gövde gazda, frende ve virajda yaylanıp eğilirken her teker kendi altındaki zemine
// oturur. Teker yay boşluğu içinde gövdeye göre yukarı (sıkışma) ya da aşağı (sarkma) iner. Sıkışma sınırı aşılırsa
// gövde kaldırılır (tampon lastiği), böylece teker asfalta, toprağa, kaldırıma hiç gömülmez; sarkma sınırı aşılırsa
// teker havada kalır (tümsek üstü, kaldırım kenarı).
//
// Modelden okunan düzen (araclar-modeller.js sözleşmesi):
//  - onlar: ön direksiyon milleri (Group, y = teker yarıçapı) → mil.position.y oynar
//  - tekerler içinde mile bağlı olmayan ağ: arka aks (iki teker tek ağ) → position.y ortalama, rotation.z sol/sağ farkı
//    (sert aks gibi; dönme rotation.x olduğu için sıra 'ZYX': önce kendi ekseninde döner, sonra aks eğilir)
//  - model.tekerNoktalari [[x, z] ×4: sol ön, sağ ön, sol arka, sağ arka] + model.tekerOfsetAyarla(dy[4]) varsa onlar
//    kullanılır (lüks GT: tekerler tek InstancedMesh)
//  - dört teker tek ağsa (sade trafik sürümü) ya da düzen çıkarılamazsa hiçbir şey yapmaz
import * as THREE from './lib/three.module.js';

const _M = new THREE.Matrix4(), _v = new THREE.Vector3();

// ağın en alt noktaları (sol: x > 0, sağ: x < 0), ağın kendi koordinatında
function altNoktalar(mesh) {
  const pos = mesh.geometry?.attributes?.position;
  if (!pos || pos.count < 8) return null;
  const sol = { y: Infinity, x: 0, z: 0 }, sag = { y: Infinity, x: 0, z: 0 };
  let zMin = Infinity, zMax = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (z < zMin) zMin = z; if (z > zMax) zMax = z;
    const k = x > 0 ? sol : sag;
    if (y < k.y) { k.y = y; k.x = x; k.z = z; }
  }
  return { sol, sag, zBoy: zMax - zMin };
}

export function tekerTemasKur(model, { sikisma = null, sarkma = 0.12 } = {}) {
  const grup = model.grup;
  const temaslar = []; // { x, y, z } grup yerelinde, durgun konumda teker altı
  const parcalar = []; // { tur: 'mil' | 'aks' | 'ozel', nesne, tabanY, idx: [...], iz }
  let R = 0.34;

  if (model.tekerNoktalari && model.tekerOfsetAyarla) {
    R = model.tekerYaricap ?? model.surusAyar?.tekerYaricap ?? R;
    for (const [x, z] of model.tekerNoktalari) temaslar.push({ x, y: 0, z });
    parcalar.push({ tur: 'ozel', idx: [0, 1, 2, 3] });
  } else {
    const milSet = new Set(model.onlar ?? []);
    for (const mil of model.onlar ?? []) {
      if (mil.parent !== grup) continue;
      const t = (model.tekerler ?? []).find((m) => m.parent === mil);
      const r = t?.userData?.yaricap ?? mil.position.y;
      R = r;
      parcalar.push({ tur: 'mil', nesne: mil, tabanY: mil.position.y, idx: [temaslar.length] });
      temaslar.push({ x: mil.position.x, y: mil.position.y - r, z: mil.position.z });
    }
    for (const t of model.tekerler ?? []) {
      if (milSet.has(t.parent) || t.parent !== grup || !t.isMesh) continue;
      const a = altNoktalar(t);
      if (!a || a.sol.y === Infinity || a.sag.y === Infinity) continue;
      const r = t.userData?.yaricap ?? t.position.y;
      if (a.zBoy > r * 3.2) continue; // önü ve arkası tek ağda (sade sürüm): aks değil
      t.rotation.order = 'ZYX';
      const i0 = temaslar.length;
      for (const k of [a.sol, a.sag]) temaslar.push({ x: t.position.x + k.x, y: t.position.y + k.y, z: t.position.z + k.z });
      parcalar.push({ tur: 'aks', nesne: t, tabanY: t.position.y, idx: [i0, i0 + 1], iz: Math.max(0.3, (a.sol.x - a.sag.x) / 2) });
    }
  }
  const gecerli = temaslar.length >= 3;
  const SIK = sikisma ?? Math.min(0.11, Math.max(0.06, R * 0.3));
  const dy = new Float32Array(temaslar.length), dyOzel = [0, 0, 0, 0];

  // kok: konumu ve dönüşü bu karede yazılmış en üst grup (araba.grup ya da model.grup); s: sürüş (y'si tamponla kalkar)
  function guncelle(kok, yuzey, s = null) {
    if (!gecerli) return 0;
    grup.updateWorldMatrix(true, false);
    const e = grup.matrixWorld.elements, uy = Math.max(0.5, e[5]); // gövdenin yukarı ekseninin dünya y bileşeni
    let fazla = 0;
    for (let i = 0; i < temaslar.length; i++) {
      const t = temaslar[i];
      _v.set(t.x, t.y, t.z).applyMatrix4(grup.matrixWorld);
      dy[i] = (yuzey(_v.x, _v.z) - _v.y) / uy;
      if (dy[i] - SIK > fazla) fazla = dy[i] - SIK;
    }
    // tampon: teker yay sonuna dayandıysa gövde kalkar (teker zemine gömülmez)
    if (fazla > 0.002) {
      const k = fazla * uy;
      kok.position.y += k;
      if (s) s.y += k;
      for (let i = 0; i < dy.length; i++) dy[i] -= fazla;
    }
    for (let i = 0; i < dy.length; i++) dy[i] = Math.max(-sarkma, Math.min(SIK, dy[i]));
    for (const p of parcalar) {
      if (p.tur === 'mil') p.nesne.position.y = p.tabanY + dy[p.idx[0]];
      else if (p.tur === 'aks') {
        const a = dy[p.idx[0]], b = dy[p.idx[1]];
        p.nesne.position.y = p.tabanY + (a + b) / 2;
        p.nesne.rotation.z = Math.asin(Math.max(-0.5, Math.min(0.5, (a - b) / (2 * p.iz))));
      } else {
        for (let i = 0; i < 4; i++) dyOzel[i] = dy[i] ?? 0;
        model.tekerOfsetAyarla(dyOzel);
      }
    }
    if (fazla > 0.002) kok.updateMatrixWorld();
    return fazla;
  }

  function sifirla() {
    for (const p of parcalar) {
      if (p.tur === 'mil') p.nesne.position.y = p.tabanY;
      else if (p.tur === 'aks') { p.nesne.position.y = p.tabanY; p.nesne.rotation.z = 0; }
      else model.tekerOfsetAyarla([0, 0, 0, 0]);
    }
  }

  return { guncelle, sifirla, gecerli, temasSayisi: temaslar.length };
}
