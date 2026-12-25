// Kapalı havada bulutlu gök (hacimsiz bulut katmanı, kodla; resim yok). Kar, yağmur ve bulutlu havada düz renkli arka plan
// yerine: iki ölçekli, rüzgârla ağır ağır kayan bulut örtüsü (koyu bulut altları, aralarda açık gri boşluklar), güneşin
// bulunduğu yönde bulutun arkasından sızan parlaklık, ufka doğru pusa karışma. Ufukta renk tam sis rengidir: arazinin sisi
// gökle dikişsiz birleşir, yükseklik sisinin üstünde kalan dağlar (Ağrı Dağı) bulutların önünde görünür.
// Hava kapanırken örtü açık göğün üstünde yavaşça belirir (ort 0..1): mavi gök bir karede griye dönmez.
// Kamerayı izleyen kubbe; derinlik yazmaz/okumaz, en önce çizilir. Renk ekran rengidir (ton eşleme yok): sahne.fog ve
// sahne.background ile aynı uzay. hava.js kurar ve sürer (ayarla).
import * as THREE from './lib/three.module.js';

export function bulutGokKur({ mobil = false } = {}) {
  const u = {
    uSis: { value: new THREE.Color('#d2dae2') }, uGunes: { value: new THREE.Vector3(0.3, 0.6, 0.5) },
    uZaman: { value: 0 }, uKontrast: { value: 1 }, uParlak: { value: 1 }, uOrt: { value: 1 },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
    // yarı saydamken de opak sırada (her şeyden önce) çizilir: transparent açılmaz, yalnız karıştırma değişir (ayarla)
    blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 vY; void main(){ vY = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
varying vec3 vY;
uniform vec3 uSis, uGunes;
uniform float uZaman, uKontrast, uParlak, uOrt;
float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p) { float t = 0.0, a = 0.5; for (int i = 0; i < ${mobil ? 3 : 5}; i++) { t += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= 0.5; } return t; }
void main() {
  vec3 d = normalize(vY);
  float y = max(d.y, 0.0);
  vec3 c = uSis;
  if (d.y > -0.02) {
    vec2 uv = d.xz / (y + 0.14);                      // bulut tabanı düzlemine izdüşüm: ufka doğru sıklaşır
    float t = uZaman * 0.004;
    float n = fbm(uv * 0.55 + vec2(t, t * 0.35));
    ${mobil ? 'float bulut = smoothstep(0.30, 0.74, n);' : `float nI = fbm(uv * 1.7 + vec2(-t * 1.7, t * 0.5) + 5.2);
    float bulut = smoothstep(0.30, 0.74, n * 0.68 + nI * 0.32);`}
    vec3 koyu = uSis * vec3(0.56, 0.60, 0.66), acik = uSis * vec3(1.13, 1.12, 1.10);
    vec3 g = mix(acik, koyu, bulut);
    float gs = max(dot(d, normalize(uGunes)), 0.0);   // bulutun arkasında güneş
    g += vec3(0.20, 0.18, 0.14) * (pow(gs, 9.0) * (1.0 - 0.6 * bulut) + 0.35 * pow(gs, 2.0)) * uParlak;
    g = mix(uSis, g, uKontrast);
    c = mix(g, uSis, pow(1.0 - y, 5.0));              // ufukta pus
  }
  gl_FragColor = vec4(c, uOrt);
  #include <colorspace_fragment>
}`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(900, mobil ? 16 : 32, mobil ? 8 : 16), m);
  mesh.name = 'bulut_gok'; mesh.frustumCulled = false; mesh.renderOrder = -1000; mesh.visible = false;
  mesh.matrixAutoUpdate = true;
  return {
    mesh,
    // gorunur: kapalı hava; sis: sis/arka plan rengi; gunes: ışık yönü (dünya); kontrast: 0 düz renk (yoğun sis) .. 1 belirgin bulut;
    // ort: örtünün görünürlüğü (1: gök tamamen kapalı)
    ayarla(gorunur, { sis = null, gunes = null, kontrast = 1, parlak = 1, ort = 1 } = {}) {
      mesh.visible = !!gorunur;
      if (!gorunur) return;
      if (sis) u.uSis.value.copy(sis);
      if (gunes) u.uGunes.value.copy(gunes);
      u.uKontrast.value = kontrast; u.uParlak.value = parlak; u.uOrt.value = ort;
      m.blending = ort < 1 ? THREE.CustomBlending : THREE.NormalBlending; // tam kapalıyken karıştırma yok (telefonda ucuz)
    },
    guncelle(dt, kamera, ruzgar = 0.5) {
      u.uZaman.value += dt * (0.4 + ruzgar * 1.6);
      if (kamera && mesh.visible) mesh.position.copy(kamera.position);
    },
    dispose() { mesh.geometry.dispose(); m.dispose(); mesh.removeFromParent(); },
  };
}
