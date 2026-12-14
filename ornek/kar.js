// Kar yağışı: kameranın çevresindeki kutuda sonsuz döngüyle düşen tanecikler (tek çizim çağrısı, kodla).
// uYogunluk (0..1) ve uRuzgar (0..2) uniform'ları ile gölgelendirici yeniden derlenmeden yumuşak geçiş destekler.
import * as THREE from './lib/three.module.js';

export function karYagdir(sahne, kamera, { adet = 9000, kutu = 70, hiz = 1.4, yogunluk = 1, ruzgar = 0.7 } = {}) {
  const P = new Float32Array(adet * 3);
  for (let i = 0; i < P.length; i++) P[i] = Math.random() * kutu;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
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
      uniform float uZaman, uKutu, uHiz, uRuzgar; uniform vec3 uKamera;
      void main() {
        vec3 p = position;
        float h = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5453);
        p.y -= uZaman * uHiz * (0.7 + 0.6 * h);
        p.x += sin(uZaman * 0.6 + position.z * 0.3) * (0.7 + uRuzgar * 0.6) + uZaman * uRuzgar * 0.9;
        p.z += cos(uZaman * 0.5 + position.x * 0.3) * (0.5 + uRuzgar * 0.3);
        p = mod(p - uKamera, uKutu) + uKamera - uKutu * 0.5;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(130.0 / -mv.z, 2.0, 14.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uYogunluk;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = dot(c, c);
        if (d > 0.25) discard;
        gl_FragColor = vec4(0.97, 0.98, 1.0, 0.9 * (1.0 - d * 3.0) * uYogunluk);
      }`,
  });
  const noktalar = new THREE.Points(g, m);
  noktalar.name = 'hava_kar';
  noktalar.frustumCulled = false;
  noktalar.renderOrder = 2;
  noktalar.visible = yogunluk > 0.01;
  noktalar.onBeforeRender = () => {
    m.uniforms.uZaman.value = performance.now() / 1000;
    if (kamera?.position) m.uniforms.uKamera.value.copy(kamera.position);
  };
  noktalar.userData.ayarla = (y, r = 0.7) => {
    const v = Math.max(0, Math.min(1, y || 0));
    m.uniforms.uYogunluk.value = v;
    m.uniforms.uRuzgar.value = Math.max(0, r);
    noktalar.visible = v > 0.01;
  };
  noktalar.userData.kameraAyarla = (k) => { kamera = k; };
  if (sahne) sahne.add(noktalar);
  return noktalar;
}
