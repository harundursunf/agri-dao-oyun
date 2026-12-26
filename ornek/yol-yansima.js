// Islak yolda ışık yansımaları ve su sisi (onaylanan örnek sahnenin ucuz yöntemi, oyunda): araç farları ve stopları ıslak
// asfaltta kameraya doğru uzayan katkılı şeritler bırakır (yansıma noktası ışık ile kamera arasında, yüksekliklere göre);
// gece yağmurda lambaların çevresinde hale. Tek örnekli ağ (şerit + hale aynı çizim, doku atlası), su sisi tek nokta bulutu.
// Yalnız ıslakken görünür; kuru havada 0 çizim. Yandan bakışta söner: far yalnız önüne, stop yalnız arkasına yansır, yansıma
// noktası aracın kendi altına düşüyorsa gösterilmez. Ayrıca her kare yol gölgelendiricisinin gök yansıması rengini ve gece
// değerini günceller (yol-malzeme.js YOL_U).
//
// yolYansimaKur(ctx, { mobil, araclar: () => [{ grup, model }, ...] }) → { guncelle(dt), durum() }
//   Oyuncu aracı ctx.d.araba'dan; trafik ve kır trafiği `araclar` işleviyle verilir.
import * as THREE from './lib/three.module.js';
import { HAVA_U } from './stiller/ortak.js';
import { YOL_U } from './yol-malzeme.js';

function atlas() { // sol yarı: yansıma şeridi (v boyunca: başta sönük, ~%22'de en parlak, kameraya doğru söner); sağ yarı: hale
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  const s = g.createLinearGradient(0, 256, 0, 0);
  s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(0.1, 'rgba(255,255,255,0.75)'); s.addColorStop(0.22, 'rgba(255,255,255,1)');
  s.addColorStop(0.5, 'rgba(255,255,255,0.4)'); s.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = s; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-out';
  const x = g.createLinearGradient(0, 0, 64, 0); x.addColorStop(0, 'rgba(0,0,0,1)'); x.addColorStop(0.5, 'rgba(0,0,0,0)'); x.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = x; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'source-over';
  // hale: sağ yarı 64×256 kare dörtgene basılır → dikeyde 4 kat uzatılmış daire çiz (ekranda yuvarlak)
  g.setTransform(1, 0, 0, 4, 0, 0);
  const h = g.createRadialGradient(96, 32, 0, 96, 32, 31);
  h.addColorStop(0, 'rgba(255,255,255,1)'); h.addColorStop(0.15, 'rgba(255,255,255,0.5)'); h.addColorStop(0.45, 'rgba(255,255,255,0.1)'); h.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = h; g.fillRect(64, 0, 64, 64);
  g.setTransform(1, 0, 0, 1, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function sisDoku() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,0.55)'); r.addColorStop(0.6, 'rgba(255,255,255,0.15)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function yolYansimaKur(ctx, { mobil = false, araclar = null } = {}) {
  const { sahne, kamera, zemin } = ctx;
  const MAKS = mobil ? 28 : 72, SIS = mobil ? 48 : 140, MENZIL = mobil ? 90 : 140;
  // şerit/hale örnekli ağı: köşe (−0,5..0,5, 0, 0..1), uv; örnek niteliği yUv: atlas yarısı (0 şerit, 0,5 hale)
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 0, 1, -0.5, 0, 1], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 2, 1, 0, 3, 2]);
  const yUv = new THREE.InstancedBufferAttribute(new Float32Array(MAKS), 1);
  g.setAttribute('yUv', yUv);
  const mat = new THREE.MeshBasicMaterial({ map: atlas(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: true, toneMapped: true, polygonOffset: true, polygonOffsetUnits: -4 });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float yUv;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2(vMapUv.x * 0.5 + yUv, vMapUv.y);');
  };
  mat.customProgramCacheKey = () => 'yolYansima1';
  const im = new THREE.InstancedMesh(g, mat, MAKS);
  im.name = 'yol_yansima'; im.frustumCulled = false; im.renderOrder = 3; im.count = 0; im.visible = false;
  im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAKS * 3), 3);
  sahne.add(im);

  // su sisi (oyuncu aracının arka tekerlerinden, ıslak yolda hızlanınca)
  const sp = new Float32Array(SIS * 3).fill(-1e5), sv = new Float32Array(SIS * 3), so = new Float32Array(SIS), sa = new Float32Array(SIS);
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  sg.setAttribute('alpha', new THREE.BufferAttribute(sa, 1));
  const sm = new THREE.PointsMaterial({ map: sisDoku(), color: '#dfe4e8', size: 1.6, sizeAttenuation: true, transparent: true, depthWrite: false, opacity: 0.32, fog: true });
  sm.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float alpha;\nvarying float vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = alpha;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA;').replace('#include <premultiplied_alpha_fragment>', 'gl_FragColor.a *= vA;\n#include <premultiplied_alpha_fragment>');
  };
  sm.customProgramCacheKey = () => 'yolSis1';
  const sis = new THREE.Points(sg, sm);
  sis.name = 'yol_su_sisi'; sis.frustumCulled = false; sis.visible = false;
  sahne.add(sis);

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
  const YUK = new THREE.Vector3(), ON = new THREE.Vector3(), kutu = new THREE.Box3();
  const HALE_D = new THREE.Matrix4().makeRotationX(Math.PI / 2).multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.5)); // düz dörtgeni kameraya çevir, ortala
  const yuzey = (x, z) => (zemin.gorunurY ? zemin.gorunurY(x, z) : zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z));
  const FAR = new THREE.Color('#fff1d6'), STOP = new THREE.Color('#ff2814'), KUYRUK = new THREE.Color('#ff1e10');
  let n = 0, sisSira = 0, sisBirikim = 0, son = { serit: 0, hale: 0, sis: 0 };

  // modelin lamba durumunu öğren (lambalar() çağrılarını kaydet); boyut kutusu bir kez
  const tani = (m) => {
    if (!m || m.__yolY) return m?.__yolY;
    const y = { durum: null, yariX: 0.9, yariZ: 2.2, merkezZ: 0 };
    if (typeof m.lambalar === 'function') { const f = m.lambalar; m.lambalar = function (d) { y.durum = d; return f.call(this, d); }; }
    try { m.grup.updateMatrixWorld(true); const ters = new THREE.Matrix4().copy(m.grup.matrixWorld).invert(); kutu.setFromObject(m.grup).applyMatrix4(ters); y.yariX = (kutu.max.x - kutu.min.x) / 2; y.yariZ = (kutu.max.z - kutu.min.z) / 2; y.merkezZ = (kutu.max.z + kutu.min.z) / 2; } catch {}
    m.__yolY = y;
    return y;
  };

  function serit(lx, ly, lz, fx, fz, renk, guc, en, bilgi, grupM) {
    if (n >= MAKS) return;
    const kx = kamera.position.x, ky = kamera.position.y, kz = kamera.position.z;
    const gy = yuzey(lx, lz), h = ly - gy, H = ky - yuzey(kx, kz) + 0.05;
    if (h <= 0.05 || H <= 0.1) return;
    let dx = kx - lx, dz = kz - lz; const D = Math.hypot(dx, dz);
    if (D < 0.5 || D > MENZIL) return;
    dx /= D; dz /= D;
    const yonlu = Math.max(0, (fx * dx + fz * dz - 0.05) / 0.95); // ışık kameraya bakmıyorsa yansımaz
    if (yonlu <= 0.01) return;
    const d = (D * h) / (h + H), sx = lx + dx * d, sz = lz + dz * d; // yansıma noktası (yer)
    if (bilgi && grupM) { // yansıma noktası aracın altındaysa (gövde örter) gösterme
      V.set(sx, gy, sz).applyMatrix4(M.copy(grupM).invert());
      const ic = Math.max(Math.abs(V.x) / (bilgi.yariX + 0.15), Math.abs(V.z - bilgi.merkezZ) / (bilgi.yariZ + 0.15));
      if (ic < 1) return;
      guc *= Math.min(1, (ic - 1) / 0.25);
    }
    const uzak = 1 - Math.max(0, (D - MENZIL * 0.6) / (MENZIL * 0.4));
    const L = Math.min(D * 0.95, 3 + h * 9 + D * 0.25), bas = d - L * 0.22; // şerit boyu: ışık yükseldikçe ve uzaklaştıkça uzar
    const b0 = Math.max(0, bas), ox = lx + dx * b0, oz = lz + dz * b0, ex = ox + dx * L, ez = oz + dz * L;
    let oy = yuzey(ox, oz), ey = yuzey(ex, ez);
    const ort = yuzey(ox + dx * L * 0.5, oz + dz * L * 0.5) - (oy + ey) / 2; // ortada tümsek (bombe, tepe): ikisini kaldır
    if (ort > 0) { oy += ort; ey += ort; }
    oy += 0.04; ey += 0.04;
    V.set(dx * L, ey - oy, dz * L); const uz = V.length(); V.divideScalar(uz);
    Q.setFromUnitVectors(ON.set(0, 0, 1), V);
    M.compose(P.set(ox, oy, oz), Q, S.set(en * (1 + D * 0.004), 1, uz));
    im.setMatrixAt(n, M);
    C.copy(renk).multiplyScalar(guc * yonlu * uzak);
    im.setColorAt(n, C); yUv.array[n] = 0; n++; son.serit++;
  }
  function hale(lx, ly, lz, renk, guc, boy) {
    if (n >= MAKS || guc < 0.02) return;
    const D = kamera.position.distanceTo(P.set(lx, ly, lz)); if (D > MENZIL) return;
    YUK.copy(kamera.position).sub(P).normalize();
    P.addScaledVector(YUK, 0.15);
    M.compose(P, kamera.quaternion, S.set(boy, boy, 1)).multiply(HALE_D);
    im.setMatrixAt(n, M);
    C.copy(renk).multiplyScalar(guc); im.setColorAt(n, C); yUv.array[n] = 0.5; n++; son.hale++;
  }

  function aracIsle(grup, model, oyuncu, gece, islak, karanlik) {
    if (!grup?.visible || !model) return;
    grup.updateMatrixWorld();
    if (grup.position.distanceToSquared(kamera.position) > MENZIL * MENZIL) return;
    const b = tani(model), du = b?.durum;
    const farAcik = du ? (du.far ?? 0) > 0 : gece > 0.2, stop = du ? !!du.stop : false, kuyruk = gece > 0.2 || farAcik;
    const e = grup.matrixWorld.elements, fx = e[8], fz = e[10], fl = Math.hypot(fx, fz) || 1; // aracın ileri yönü (yerel +z)
    const ileriX = fx / fl, ileriZ = fz / fl;
    if (farAcik) for (const p of model.farNoktalari ?? []) {
      V.set(p.x, p.y, p.z).applyMatrix4(grup.matrixWorld);
      serit(V.x, V.y, V.z, ileriX, ileriZ, FAR, islak * (0.55 + 0.45 * karanlik) * (du?.far === 2 ? 1.3 : 1), 0.55, b, grup.matrixWorld);
      if (karanlik > 0.3) hale(V.x, V.y, V.z, FAR, islak * karanlik * 0.55, 1.7);
    }
    if (stop || kuyruk) for (const p of model.stopNoktalari ?? []) {
      V.set(p.x, p.y, p.z).applyMatrix4(grup.matrixWorld);
      const g = stop ? islak * (0.5 + 0.5 * karanlik) : islak * karanlik * 0.35;
      serit(V.x, V.y, V.z, -ileriX, -ileriZ, stop ? STOP : KUYRUK, g, 0.34, b, grup.matrixWorld);
      if (karanlik > 0.3) hale(V.x, V.y, V.z, STOP, g * 0.6, stop ? 0.8 : 0.5);
    }
  }

  // su sisi: oyuncu aracının arka teker hizasından geriye ve yukarı
  function sisGuncelle(dt, islak) {
    const s = ctx.d?.surus, a = ctx.d?.araba, surulen = ctx.kip?.aktifAd === 'arac';
    const hiz = Math.abs(s?.hiz ?? 0);
    let canli = 0;
    if (surulen && a?.grup && islak > 0.25 && hiz > 6) {
      sisBirikim += dt * Math.min(1, (hiz - 6) / 14) * (mobil ? 40 : 110) * islak;
      const e = a.grup.matrixWorld.elements, fx = e[8], fz = e[10], fl = Math.hypot(fx, fz) || 1, ix = fx / fl, iz = fz / fl, sx = -iz, sz = ix;
      const geri = (a.model?.surusAyar?.aks ?? 2.6) / 2 + 0.35;
      while (sisBirikim >= 1) {
        sisBirikim -= 1;
        const i = sisSira; sisSira = (sisSira + 1) % SIS;
        const yan = (Math.random() < 0.5 ? -1 : 1) * (0.75 + Math.random() * 0.25);
        const x = s.x - ix * geri + sx * yan, z = s.z - iz * geri + sz * yan;
        sp[i * 3] = x; sp[i * 3 + 1] = yuzey(x, z) + 0.15; sp[i * 3 + 2] = z;
        const k = hiz * (0.25 + Math.random() * 0.2);
        sv[i * 3] = ix * hiz * 0.55 - ix * k * 0.3 + sx * yan * 0.6 + (Math.random() - 0.5); sv[i * 3 + 1] = 0.8 + Math.random() * 1.4; sv[i * 3 + 2] = iz * hiz * 0.55 - iz * k * 0.3 + sz * yan * 0.6 + (Math.random() - 0.5);
        so[i] = 0.7 + Math.random() * 0.6;
      }
    }
    for (let i = 0; i < SIS; i++) {
      if (so[i] <= 0) { sa[i] = 0; continue; }
      so[i] -= dt; canli++;
      sv[i * 3] *= Math.exp(-2.2 * dt); sv[i * 3 + 2] *= Math.exp(-2.2 * dt); sv[i * 3 + 1] -= 1.2 * dt;
      sp[i * 3] += sv[i * 3] * dt; sp[i * 3 + 1] += sv[i * 3 + 1] * dt; sp[i * 3 + 2] += sv[i * 3 + 2] * dt;
      sa[i] = Math.max(0, Math.min(1, so[i] / 0.5)) * islak;
    }
    sis.visible = canli > 0;
    if (sis.visible) { sg.attributes.position.needsUpdate = true; sg.attributes.alpha.needsUpdate = true; }
    son.sis = canli;
  }

  const sisRenk = new THREE.Color();
  return {
    grup: im,
    guncelle(dt) {
      const gece = ctx.o?.zaman?.gece ?? 0, islak = HAVA_U.islaklik.value * (1 - 0.8 * HAVA_U.kar.value);
      YOL_U.gece.value = gece;
      // ıslak yolda Fresnel ile yansıyan gök: pus rengi (doğrusal), ortam ışığına göre
      if (sahne.fog?.color) { sisRenk.copy(sahne.fog.color); const l = sisRenk.r * 0.3 + sisRenk.g * 0.59 + sisRenk.b * 0.11; YOL_U.gok.value.setRGB(l, l, l).lerp(sisRenk, 0.35).multiplyScalar(0.5); }
      son = { serit: 0, hale: 0, sis: son.sis };
      n = 0;
      if (islak > 0.03) {
        const karanlik = Math.min(1, gece + 0.25 * islak);
        const a = ctx.d?.araba;
        if (a?.model) aracIsle(a.grup, a.model, true, gece, islak, karanlik);
        for (const x of araclar?.() ?? []) { if (n >= MAKS) break; aracIsle(x.grup, x.model, false, gece, islak, karanlik); }
      }
      im.count = n; im.visible = n > 0;
      if (n) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; yUv.needsUpdate = true; }
      sisGuncelle(Math.min(dt, 0.1), islak);
    },
    durum: () => ({ ...son, islak: HAVA_U.islaklik.value }),
  };
}
