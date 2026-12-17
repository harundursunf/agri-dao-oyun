// Çarpışma kıvılcımları: araç duvara, direğe, engele ya da başka bir araca vurunca bir tutam kıvılcım; duvar boyunca
// sürtünürken ince bir kıvılcım akışı. Kıvılcım sıçrar, yerçekimiyle düşer, yerde seker; beyaz-sarıdan turuncuya ve
// koyu kırmızıya dönerek söner.
//  · tek havuz, tek çizim: her kıvılcım hız yönünde geriye sönen üç parıltı (Points: baş + iki iz; telefonda 1 px çizgi
//    görünmüyordu); yalnız canlılar çizilir (drawRange), hiç canlı yokken görünmez (çizim çağrısı yok)
//  · ışık eklemez (ışık sayısı değişince bütün gölgelendiriciler yeniden derlenir: iPhone'da uzun donma); malzemeler
//    ışıksız, açılışta bir kez derlenir (ilk çarpışmada takılma olmaz)
//  · kaynaklar: surus.js çarpışma olayı (carpmaOlay: bina/engel teması, vuran köşe) ve trafik darbeleri (aracDarbe)
import * as THREE from './lib/three.module.js';
import { carpmaOlay } from './surus.js';

let _doku = null;
function parilti() {
  if (_doku) return _doku;
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.95)'); g.addColorStop(0.6, 'rgba(255,255,255,0.32)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  _doku = new THREE.CanvasTexture(c);
  return _doku;
}

export function kivilcimKur({ sahne, zemin, mobil = false, derle = null, aktif = () => null, ses = null }) {
  const N = mobil ? 96 : 220, AZ = mobil ? 0.6 : 1;
  const p = new Float32Array(N * 3), v = new Float32Array(N * 3), om = new Float32Array(N), om0 = new Float32Array(N), zy = new Float32Array(N);
  const IZ = [0, 0.026, 0.058], IZ_PARL = [1, 0.62, 0.3]; // baş + iki iz örneği (s geriye) ve parlaklıkları
  const bPos = new Float32Array(N * 9), bRen = new Float32Array(N * 9);
  const nitelik = (dizi) => new THREE.BufferAttribute(dizi, 3).setUsage(THREE.DynamicDrawUsage);
  const gB = new THREE.BufferGeometry(); gB.setAttribute('position', nitelik(bPos)); gB.setAttribute('color', nitelik(bRen));
  gB.setDrawRange(0, 0);
  const grup = new THREE.Points(gB, new THREE.PointsMaterial({
    vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, size: mobil ? 0.36 : 0.3, map: parilti(),
  }));
  grup.name = 'kivilcim'; grup.frustumCulled = false; grup.renderOrder = 6;
  sahne.add(grup);
  // vuruş anındaki kısa parlama (tek sprite; ışık değil)
  const parlama = new THREE.Sprite(new THREE.SpriteMaterial({ map: parilti(), color: '#ffdcaa', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  parlama.name = 'kivilcim_parlama'; parlama.renderOrder = 6; parlama.frustumCulled = false;
  sahne.add(parlama);
  let parlamaOmur = 0;

  let canli = 0, sira = 0, birikim = 0, sonDt = 1 / 60, sonPatlama = -1, saat = 0, surtunme = 0, surtunmeOnce = 0;
  // açılışta bir kez derle (görünürken), sonra boşsa gizle
  grup.visible = true; parlama.visible = true;
  Promise.all([grup, parlama].map((o) => Promise.resolve(derle ? derle(o) : null).catch(() => {}))).finally(() => { if (!canli) grup.visible = false; if (parlamaOmur <= 0) parlama.visible = false; });
  const parla = (x, y, z, guc) => { parlama.position.set(x, y, z); parlama.scale.setScalar(1.1 + 0.6 * guc); parlamaOmur = 0.13; parlama.visible = true; };

  // (x, y, z) noktasından adet kıvılcım; guc hızı ölçekler; (bx, bz) yatay savrulma yönü ve hızı (m/s)
  function yay(x, y, z, adet, guc = 1, bx = 0, bz = 0) {
    const zY = (zemin.y ? zemin.y(x, z) : y - 0.4) + 0.03;
    for (let k = 0; k < adet; k++) {
      const i = sira; sira = (sira + 1) % N;
      const a = Math.random() * Math.PI * 2, yat = (1.4 + Math.random() * 4.6) * guc, o = i * 3, sb = 0.6 + Math.random() * 0.9;
      p[o] = x + (Math.random() - 0.5) * 0.25; p[o + 1] = y + (Math.random() - 0.5) * 0.2; p[o + 2] = z + (Math.random() - 0.5) * 0.25;
      v[o] = Math.cos(a) * yat + bx * sb; v[o + 1] = (2 + Math.random() * 4.5) * guc; v[o + 2] = Math.sin(a) * yat + bz * sb;
      om[i] = om0[i] = 0.3 + Math.random() * 0.45; zy[i] = zY;
    }
    grup.visible = true;
  }

  // temas noktası ve savrulma: kıvılcım gövdenin dışında doğar (yoksa takip kamerasında araba örter), yukarı ve geriye,
  // köşeden vurduysa o yana savrulur (arabanın yanlarından kameraya doğru)
  function savrul(s, x, z, hiz) {
    const fx = Math.sin(s.yon), fz = Math.cos(s.yon), lx = fz, lz = -fx, ileri = Math.sign(s.hiz) || 1; // l: aracın solu
    const yan = (x - s.x) * lx + (z - s.z) * lz, ys = Math.abs(yan) > 0.3 ? Math.sign(yan) : 0;
    const geri = 1.6 + Math.min(3, hiz * 0.18);
    return {
      x: x + fx * 0.2 * ileri + lx * ys * 0.25, z: z + fz * 0.2 * ileri + lz * ys * 0.25, y: (s.y ?? (zemin.y ? zemin.y(x, z) : 0)) + 0.55,
      bx: -fx * ileri * geri + lx * ys * 1.4, bz: -fz * ileri * geri + lz * ys * 1.4,
    };
  }

  // surus.js: bina ya da engel teması (her karede, temas sürdükçe). siddet > 0: vuruş (tutam); yoksa sürtünme (akış)
  carpmaOlay.dinleyici = (s, x0, z0, siddet, hiz) => {
    if (hiz < 2.2) return;
    const { x, y, z, bx: vx, bz: vz } = savrul(s, x0, z0, hiz);
    if (siddet > 0 && saat - sonPatlama > 0.25) {
      sonPatlama = saat;
      yay(x, y, z, Math.round((18 + 22 * Math.min(1, siddet / 2)) * AZ), 0.8 + 0.3 * Math.min(2, siddet), vx, vz);
      parla(x, y, z, Math.min(1, siddet / 2));
      ses?.carpmaSesi?.(siddet);
    } else {
      surtunme = Math.max(surtunme, Math.min(1, (hiz - 2.2) / 9));
      birikim += (hiz - 2.2) * 9 * sonDt * AZ;
      const k = Math.floor(birikim);
      if (k > 0) { birikim -= k; yay(x, y, z, Math.min(k, 6), 0.55, vx, vz); }
    }
  };

  // trafikteki bir araca vuruş (temas noktası yok: sürülen aracın burnu)
  function aracDarbe(siddet = 1) {
    const k = aktif();
    if (!k) return;
    const fx = Math.sin(k.yon ?? 0), fz = Math.cos(k.yon ?? 0);
    const { x, y, z, bx, bz } = savrul({ x: k.x, y: k.y, z: k.z, yon: k.yon ?? 0, hiz: k.hiz ?? 1 }, k.x + fx * 1.9, k.z + fz * 1.9, k.hiz ?? 5);
    sonPatlama = saat;
    yay(x, y, z, Math.round((16 + 18 * Math.min(1, siddet / 2)) * AZ), 0.75 + 0.25 * Math.min(2, siddet), bx, bz);
    parla(x, y, z, Math.min(1, siddet / 2));
    ses?.carpmaSesi?.(siddet);
  }

  function guncelle(dt) {
    saat += dt; sonDt = Math.min(dt, 0.1);
    if (surtunme || surtunmeOnce) ses?.surtunmeGuncelle?.(surtunme); // sürtünme sesi: temas bitince bir kez 0
    surtunmeOnce = surtunme; surtunme = 0;
    if (parlamaOmur > 0) { parlamaOmur -= dt; parlama.material.opacity = Math.max(0, parlamaOmur / 0.13); if (parlamaOmur <= 0) parlama.visible = false; }
    if (!grup.visible) return;
    dt = Math.min(dt, 0.05);
    const surt = Math.exp(-1.6 * dt);
    let n = 0;
    for (let i = 0; i < N; i++) {
      if (om[i] <= 0) continue;
      om[i] -= dt;
      if (om[i] <= 0) continue;
      const o = i * 3;
      v[o + 1] -= 9.8 * dt; v[o] *= surt; v[o + 2] *= surt;
      p[o] += v[o] * dt; p[o + 1] += v[o + 1] * dt; p[o + 2] += v[o + 2] * dt;
      if (p[o + 1] < zy[i]) { p[o + 1] = zy[i]; v[o + 1] = Math.abs(v[o + 1]) * 0.32; v[o] *= 0.55; v[o + 2] *= 0.55; } // yerde seker
      // renk: beyaz-sarı → turuncu → koyu kırmızı; sonda söner (toplamalı karışım: siyah = görünmez)
      const t = om[i] / om0[i];
      let r, g, b;
      if (t > 0.4) { const k = (t - 0.4) / 0.6; r = 1; g = 0.66 + 0.32 * k; b = 0.22 + 0.6 * k; }
      else { const k = t / 0.4; r = 0.55 + 0.45 * k; g = 0.12 + 0.54 * k; b = 0.03 + 0.19 * k; }
      const parl = Math.min(1, t * 2.2);
      r *= parl; g *= parl; b *= parl;
      for (let j = 0; j < 3; j++) { // baş ve hız yönünde geriye iki iz örneği
        const q = (n * 3 + j) * 3, s = IZ[j], c = IZ_PARL[j];
        bPos[q] = p[o] - v[o] * s; bPos[q + 1] = p[o + 1] - v[o + 1] * s; bPos[q + 2] = p[o + 2] - v[o + 2] * s;
        bRen[q] = r * c; bRen[q + 1] = g * c * (j ? 0.8 : 1); bRen[q + 2] = b * c * (j ? 0.6 : 1);
      }
      n++;
    }
    canli = n;
    if (!n) { grup.visible = false; gB.setDrawRange(0, 0); return; }
    gB.setDrawRange(0, n * 3);
    gB.attributes.position.needsUpdate = true; gB.attributes.color.needsUpdate = true;
  }

  return { yay, aracDarbe, guncelle, grup, canli: () => canli };
}
