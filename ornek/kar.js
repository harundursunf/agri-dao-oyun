// Kar yağışı: kameranın çevresindeki kutuda sonsuz döngüyle düşen tanecikler (tek çizim çağrısı, kodla).
import * as THREE from 'three';

export function karYagdir(sahne, kamera, { adet = 9000, kutu = 70, hiz = 1.4 } = {}) {
  const P = new Float32Array(adet * 3);
  for (let i = 0; i < P.length; i++) P[i] = Math.random() * kutu;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uZaman: { value: 0 }, uKamera: { value: new THREE.Vector3() }, uKutu: { value: kutu }, uHiz: { value: hiz } },
    vertexShader: `
      uniform float uZaman, uKutu, uHiz; uniform vec3 uKamera;
      void main() {
        vec3 p = position;
        float h = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5453);
        p.y -= uZaman * uHiz * (0.7 + 0.6 * h);
        p.x += sin(uZaman * 0.6 + position.z * 0.3) * 0.8;
        p.z += cos(uZaman * 0.5 + position.x * 0.3) * 0.5;
        p = mod(p - uKamera, uKutu) + uKamera - uKutu * 0.5;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(130.0 / -mv.z, 2.0, 16.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = dot(c, c);
        if (d > 0.25) discard;
        gl_FragColor = vec4(1.0, 1.0, 1.0, 0.9 * (1.0 - d * 3.0));
      }`,
  });
  const noktalar = new THREE.Points(g, m);
  noktalar.frustumCulled = false;
  noktalar.renderOrder = 2;
  noktalar.onBeforeRender = () => { m.uniforms.uZaman.value = performance.now() / 1000; m.uniforms.uKamera.value.copy(kamera.position); };
  sahne.add(noktalar);
  return noktalar;
}
