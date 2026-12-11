// Yağmur: kameranın çevresinde sonsuz döngüyle düşen ince çizgiler (tek çizim çağrısı, kodla).
import * as THREE from 'three';

export function yagmurYagdir(sahne, kamera, { adet = 7000, kutu = 60, hiz = 22 } = {}) {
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
    uniforms: { uZaman: { value: 0 }, uKamera: { value: new THREE.Vector3() }, uKutu: { value: kutu }, uHiz: { value: hiz } },
    vertexShader: `
      attribute float uc; uniform float uZaman, uKutu, uHiz; uniform vec3 uKamera; varying float vUc;
      void main() {
        vec3 p = position;
        p.y -= uZaman * uHiz * (0.85 + 0.3 * fract(position.x * 7.13));
        p.x += uZaman * 1.5;                         // hafif rüzgâr
        p = mod(p - uKamera, uKutu) + uKamera - uKutu * 0.5;
        p += vec3(0.04, 0.55, 0.0) * uc;              // çizgi boyu (hareket bulanıklığı)
        vUc = uc;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `varying float vUc; void main() { gl_FragColor = vec4(0.78, 0.82, 0.88, 0.35 * vUc + 0.1); }`,
  });
  const cizgiler = new THREE.LineSegments(g, m);
  cizgiler.frustumCulled = false; cizgiler.renderOrder = 2;
  cizgiler.onBeforeRender = () => { m.uniforms.uZaman.value = performance.now() / 1000; m.uniforms.uKamera.value.copy(kamera.position); };
  sahne.add(cizgiler);
  return cizgiler;
}
