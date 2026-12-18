// Av sahası gökyüzü fotoğrafı (CC0 Poly Haven "puresky": gok_gunduz, gok_aksam; yerdeki her şey silinmiş, yalnız gök).
// Oyunun kendi gök kubbesinin önünde iki kubbe (gündüz, gün batımı): güneş yüksekliğine göre geçiş, gece görünmez, bulutlu
// havada söner (oyunun bulut/yağış göğü görünsün). Fotoğraftaki güneş oyunun güneşiyle aynı yöne döndürülür.
// Dokular zaten ton eşlemeli: toneMapped kapalı. Kubbe kamerayla gezer; en önce çizilir (derinlik yazmaz, sınamaz).
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';

const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// equirect fotoğrafta en parlak noktanın (güneş) yatay açısı: SphereGeometry eşlemesinde atan2(z, x)
function gunesAcisi(tex) {
  const im = tex.image, W = 256, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H / 2).data; let en = -1, eu = 0;
  for (let i = 0; i < d.length; i += 4) { const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; if (l > en) { en = l; eu = ((i / 4) % W) / W; } }
  const phi = eu * Math.PI * 2; // SphereGeometry: x = -cos(phi), z = sin(phi)
  return Math.atan2(Math.sin(phi), -Math.cos(phi));
}

export async function gokKur(sahne, { mobil = false } = {}) {
  const [gd, ga] = await Promise.all([doku('gok_gunduz', { tekrar: false }), doku('gok_aksam', { tekrar: false })]);
  if (!gd) return null;
  const geo = new THREE.SphereGeometry(5000, mobil ? 32 : 48, mobil ? 16 : 24);
  const kubbe = (tex, sira) => {
    const m = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false, transparent: false, blending: THREE.CustomBlending, opacity: 0 });
    m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; // opak listede kalır (önce çizilir) ama karışır
    const k = new THREE.Mesh(geo, m); k.renderOrder = -0.9 + sira * 0.01; k.frustumCulled = false; k.name = 'av_gok'; k.userData.aci = gunesAcisi(tex);
    sahne.add(k); return k;
  };
  const gun = kubbe(gd, 0), aks = ga ? kubbe(ga, 1) : null;
  const _d = new THREE.Vector3();
  return {
    // gorunur: av sahası yakın mı · yk: güneş yüksekliği (°) · bulut 0..1 · gunes: DirectionalLight
    guncelle(kamera, { gorunur = true, yk = 40, bulut = 0, gunes = null } = {}) {
      const g0 = gorunur ? smo(-5, 6, yk) * (1 - 0.75 * bulut) : 0, aw = aks ? smo(16, 3, yk) : 0;
      gun.material.opacity = g0 * (1 - aw); gun.visible = gun.material.opacity > 0.005;
      if (aks) { aks.material.opacity = (gorunur ? smo(-7, 1, yk) * (1 - 0.75 * bulut) : 0) * aw; aks.visible = aks.material.opacity > 0.005; }
      let ga2 = 0; if (gunes) { _d.copy(gunes.position).sub(gunes.target.position); ga2 = Math.atan2(_d.z, _d.x); }
      for (const k of [gun, aks]) { if (!k?.visible) continue; k.position.copy(kamera.position); k.rotation.y = k.userData.aci - ga2; }
    },
  };
}
