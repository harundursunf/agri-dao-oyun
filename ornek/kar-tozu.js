// Kar tozu bulutu (4x4): karda tekerlerin kaldırdığı yumuşak, ışık alan kar bulutu. Hızla ve patinajla artar.
// Tek çizim (Points). Her parça: doğar, büyür (yayılır), yavaşlar ve hafifçe çöker, saydamlaşarak kaybolur.
// Görünüş: kenarı yumuşak, içi kümeli (iki ölçekli gürültü) bulut; nokta bir küre gibi ışıklanır (uv'den yarım küre normali):
// güneşe/aya bakan yanı aydınlık, öbür yanı gölgeli, arkadan ışıkta kenarı parlar; sahnenin sisiyle uzakta solar.
// Işık her karede verilir (guncelle: güneş yönü ve rengi, ortam rengi). Telefonda az parça, gürültüsüz sade nokta.
import * as THREE from './lib/three.module.js';

export function karTozuKur(sahne, { mobil = false } = {}) {
  const N = mobil ? 90 : 300;
  const pos = new Float32Array(N * 3).fill(-9999), vel = new Float32Array(N * 3);
  const veri = new Float32Array(N * 4); // [yaş 0..1, boy (m), tohum, güç]
  const omur = new Float32Array(N), yas = new Float32Array(N).fill(1), renk = new Float32Array(N * 3).fill(1); // renk: 1 = kar; toprak tozu ve su serpintisi için çarpan
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aVeri', new THREE.BufferAttribute(veri, 4)); g.setAttribute('aRenk', new THREE.BufferAttribute(renk, 3));
  const U = {
    uOlcek: { value: 600 }, uGunes: { value: new THREE.Vector3(0.3, 0.8, 0.5) }, uGunesRenk: { value: new THREE.Color(1, 1, 1) },
    uOrtam: { value: new THREE.Color(0.7, 0.75, 0.82) }, uSis: { value: new THREE.Color(0.8, 0.84, 0.88) }, uSisY: { value: 0.0002 },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, toneMapped: false, // renk ekran uzayında (sis ve gök rengiyle aynı): ton eşleme yok
    vertexShader: `
attribute vec4 aVeri; attribute vec3 aRenk;
uniform float uOlcek;
varying vec4 vV; varying float vDer; varying vec3 vRk;
void main() {
  vV = aVeri; vRk = aRenk;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vDer = -mv.z;
  gl_Position = projectionMatrix * mv;
  float boy = aVeri.y * (0.45 + 1.9 * sqrt(aVeri.x)); // doğunca hızla, sonra yavaş büyür
  gl_PointSize = min(${mobil ? '220.0' : '520.0'}, boy * uOlcek / max(0.3, vDer));
}`,
    fragmentShader: `
uniform vec3 uGunes, uGunesRenk, uOrtam, uSis; uniform float uSisY;
varying vec4 vV; varying float vDer; varying vec3 vRk;
float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0; p.y = -p.y;
  float r2 = dot(p, p);
  if (r2 > 1.0) discard;
  ${mobil ? 'float kume = 1.0;' : `// kümeli iç yapı: parça başına ayrı desen (tohum), yaşla birlikte dağılır
  float kume = 0.55 + 0.75 * n2(p * 2.1 + vV.z * 37.0) * (0.6 + 0.4 * n2(p * 5.3 - vV.z * 11.0));`}
  float kenar = pow(1.0 - r2, 1.4);
  float yas = vV.x;
  float a = kenar * kume * vV.w * smoothstep(0.0, 0.08, yas) * pow(1.0 - yas, 1.35);
  if (a < 0.004) discard;
  // küre gibi ışıklanma (görüş uzayında): güneşe bakan yan aydınlık; arkadan ışıkta kenar parlar
  vec3 n = vec3(p, sqrt(max(0.0, 1.0 - r2)));
  float nd = dot(n, uGunes), sarma = nd * 0.5 + 0.5;
  float arka = pow(max(0.0, -uGunes.z), 2.0) * pow(r2, 1.5) * 0.6;
  // kar tozu göğün/sisin renginden biraz parlak (beyaz, ışığı saçar); üstü aydınlık altı gölgeli, güneş yanı sıcak parlak
  vec3 c = uOrtam * (0.90 + 0.22 * n.y) + uGunesRenk * (sarma * sarma * 0.24 + arka * 0.5);
  c = min(c, vec3(1.0));
  c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11))), clamp((vRk.r - vRk.b) * 3.4, 0.0, 1.0)) * vRk; // toprak tozu göğün mavisini almaz, kendi renginde kalır
  float sis = 1.0 - exp(-uSisY * uSisY * vDer * vDer);
  c = mix(c, uSis, sis * 0.6);
  gl_FragColor = vec4(c, a * (1.0 - sis * 0.85));
  #include <colorspace_fragment>
}`,
  });
  const pts = new THREE.Points(g, m);
  pts.name = 'kar_tozu'; pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 3;
  sahne.add(pts);
  let sira = 0, canli = 0;
  const _g = new THREE.Vector3(), _c = new THREE.Color();
  return {
    pts,
    get canli() { return canli; },
    // konum, hız (m/sn), boy (m, doğuştaki çap), ömür (sn), güç (0..1 yoğunluk), renk çarpanı (verilmezse kar beyazı)
    yay(x, y, z, vx, vy, vz, boy = 0.7, sure = 1.4, guc = 0.6, rk = null) {
      const i = sira; sira = (sira + 1) % N;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
      omur[i] = sure; yas[i] = 0;
      if (rk) renk.set(rk, i * 3); else renk.fill(1, i * 3, i * 3 + 3);
      veri[i * 4] = 0; veri[i * 4 + 1] = boy; veri[i * 4 + 2] = Math.random(); veri[i * 4 + 3] = guc;
      pts.visible = true;
    },
    // isik: { gunes: DirectionalLight (ya da null), ortam: THREE.Color (sis/gök rengi), gece 0..1 }
    guncelle(dt, yerY, kamera, renderer, isik = {}) {
      if (!pts.visible) return;
      canli = 0;
      const sur = Math.exp(-1.7 * dt); // hava direnci: fırlayan kar tozu çabuk yavaşlar, asılı kalır
      for (let i = 0; i < N; i++) {
        if (yas[i] >= 1) continue;
        yas[i] += dt / omur[i];
        if (yas[i] >= 1) { pos[i * 3 + 1] = -9999; veri[i * 4] = 1; continue; }
        const k = i * 3;
        vel[k] *= sur; vel[k + 2] *= sur; vel[k + 1] = vel[k + 1] * sur - 0.55 * dt; // hafifçe çöker
        pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
        if ((i & 3) === (sira & 3)) { const y = yerY(pos[k], pos[k + 2]) + 0.12; if (pos[k + 1] < y) { pos[k + 1] = y; vel[k + 1] = Math.abs(vel[k + 1]) * 0.2; } } // yere gömülmez
        veri[i * 4] = yas[i];
        canli++;
      }
      g.attributes.position.needsUpdate = true; g.attributes.aVeri.needsUpdate = true; g.attributes.aRenk.needsUpdate = true;
      if (!canli) { pts.visible = false; return; }
      // nokta boyu ölçeği (piksel = boy × ölçek / uzaklık) ve ışık (görüş uzayında güneş yönü)
      const yuk = renderer?.domElement?.height ?? 720;
      U.uOlcek.value = yuk / (2 * Math.tan(((kamera?.fov ?? 60) * Math.PI) / 360));
      const gn = isik.gunes, gece = isik.gece ?? 0;
      if (gn && kamera) {
        _g.copy(gn.position).sub(gn.target.position).normalize().transformDirection(kamera.matrixWorldInverse);
        U.uGunes.value.copy(_g);
        U.uGunesRenk.value.copy(gn.color).multiplyScalar(Math.min(1.1, gn.intensity / 3.2) * (1 - gece * 0.8));
      }
      if (isik.ortam) { U.uOrtam.value.copy(isik.ortam).multiplyScalar(1.1 * (1 - gece * 0.3)); U.uSis.value.copy(isik.ortam); }
      U.uSisY.value = isik.sisYogunluk ?? 0.0002;
    },
    dispose() { g.dispose(); m.dispose(); pts.removeFromParent(); },
  };
}
