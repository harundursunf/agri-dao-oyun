// Yağmur: kameranın çevresinde sonsuz döngüyle düşen ince çizgiler (tek çizim çağrısı, kodla).
// uYogunluk (0..1) ve uRuzgar (0..2) uniform'ları ile gölgelendirici yeniden derlenmeden yumuşak geçiş destekler.
import * as THREE from './lib/three.module.js';

export function yagmurYagdir(sahne, kamera, { adet = 7000, kutu = 60, hiz = 22, yogunluk = 1, ruzgar = 0.8 } = {}) {
  const P = new Float32Array(adet * 6), U = new Float32Array(adet * 2);
  for (let i = 0; i < adet; i++) {
    const x = Math.random() * kutu, y = Math.random() * kutu, z = Math.random() * kutu;
    P.set([x, y, z, x, y, z], i * 6); U[i * 2] = 0; U[i * 2 + 1] = 1; // 0: alt uç, 1: üst uç
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('uc', new THREE.BufferAttribute(U, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      uZaman: { value: 0 },
      uKamera: { value: new THREE.Vector3() },
      uKutu: { value: kutu },
      uHiz: { value: hiz },
      uYogunluk: { value: yogunluk },
      uRuzgar: { value: ruzgar },
    },
    vertexShader: `
      attribute float uc; uniform float uZaman, uKutu, uHiz, uRuzgar; uniform vec3 uKamera; varying float vUc;
      void main() {
        vec3 p = position;
        p.y -= uZaman * uHiz * (0.85 + 0.3 * fract(position.x * 7.13));
        p.x += uZaman * (1.2 + uRuzgar * 2.4);
        p = mod(p - uKamera, uKutu) + uKamera - uKutu * 0.5;
        p += vec3(0.03 + uRuzgar * 0.08, 0.58, 0.0) * uc;
        vUc = uc;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform float uYogunluk; varying float vUc;
      void main() { gl_FragColor = vec4(0.80, 0.84, 0.90, (0.36 * vUc + 0.10) * uYogunluk); }`,
  });
  const cizgiler = new THREE.LineSegments(g, m);
  cizgiler.name = 'hava_yagmur';
  cizgiler.frustumCulled = false; cizgiler.renderOrder = 2;
  cizgiler.visible = yogunluk > 0.01;
  cizgiler.onBeforeRender = () => {
    m.uniforms.uZaman.value = performance.now() / 1000;
    if (kamera?.position) m.uniforms.uKamera.value.copy(kamera.position);
  };
  cizgiler.userData.ayarla = (y, r = 0.8) => {
    const v = Math.max(0, Math.min(1, y || 0));
    m.uniforms.uYogunluk.value = v;
    m.uniforms.uRuzgar.value = Math.max(0, r);
    cizgiler.visible = v > 0.01;
  };
  cizgiler.userData.kameraAyarla = (k) => { kamera = k; };
  if (sahne) sahne.add(cizgiler);
  return cizgiler;
}
