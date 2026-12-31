// Kar yağışı: kameranın çevresindeki kutuda sonsuz döngüyle düşen tanecikler (tek çizim çağrısı).
// uYogunluk (0..1) ve uRuzgar (0..2) uniform'ları ile gölgelendirici yeniden derlenmeden yumuşak geçiş destekler.
// Gerçek kar yağışı gibi: taneler küçük (ekranda 1–5 piksel), uzakta nokta kadar ve soluk, yakında biraz iri ama bulanık ve
// yarı saydam; kameranın dibindeki tane görünmez (ekranı kaplayan beyaz top olmaz). Renk karın kendisinden parlak değil
// (gök ışığına göre: gece sönük). Boyut çizim çözünürlüğüne göre ölçeklenir: telefonda çözünürlük düşünce taneler büyümez.
// Yoğunluk tane sayısını da belirler (hafif karda az tane), yalnız saydamlığı değil.
import * as THREE from './lib/three.module.js';

export function karYagdir(sahne, kamera, { adet = 6000, kutu = 50, hiz = 1.4, yogunluk = 1, ruzgar = 0.7 } = {}) {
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
      uKabin: { value: 0 },    // 1: kabin kamerası; arabanın içine yağmaz
      uPx: { value: 1 },       // çizim yüksekliği / 720 (tane boyutu ekranda sabit kalsın)
      uIsik: { value: 1 },     // gök ışığı (gündüz 1, gece ~0,25)
    },
    vertexShader: `
      uniform float uZaman, uKutu, uHiz, uRuzgar, uPx, uKabin; uniform vec3 uKamera;
      varying float vAlfa;
      void main() {
        vec3 p = position;
        float h = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5453);
        float h2 = fract(h * 91.7 + position.y * 0.37);
        p.y -= uZaman * uHiz * (0.75 + 0.5 * h);
        // rüzgârla sürüklenme + tanenin kendi salınımı (küçük, düzensiz)
        p.x += sin(uZaman * (0.5 + h2 * 0.5) + position.z * 0.3) * (0.35 + uRuzgar * 0.5) + uZaman * uRuzgar * 0.9;
        p.z += cos(uZaman * (0.4 + h * 0.4) + position.x * 0.3) * (0.3 + uRuzgar * 0.3);
        p = mod(p - uKamera, uKutu) + uKamera - uKutu * 0.5;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float uz = -mv.z;
        float boy = (0.7 + 0.7 * h2) * 75.0 / max(uz, 0.5);      // 720 piksel yükseklikte: 10 m'de ~7 piksel, 25 m'de ~3
        gl_PointSize = max(1.7, clamp(boy, 2.2, 9.0) * uPx);
        // çok yakındaki tane söner (ekranı kaplamasın); uzakta nokta kadar ve soluk; kutunun kenarında yumuşak biter
        vAlfa = smoothstep(0.7 + uKabin * 1.6, 2.6 + uKabin, uz) * (0.5 + 0.5 * clamp(boy / 5.0, 0.0, 1.0)) * (1.0 - smoothstep(uKutu * 0.34, uKutu * 0.5, uz));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uYogunluk, uIsik;
      varying float vAlfa;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = dot(c, c) * 4.0;               // 0 merkez … 1 kenar
        if (d > 1.0) discard;
        float a = (1.0 - d); a *= a;             // yumuşak kenar (top gibi değil, bulanık tane)
        gl_FragColor = vec4(vec3(0.97, 0.98, 1.0) * uIsik, 0.92 * a * vAlfa * min(1.0, uYogunluk * 1.6));
      }`,
  });
  const noktalar = new THREE.Points(g, m);
  noktalar.name = 'hava_kar';
  noktalar.frustumCulled = false;
  noktalar.renderOrder = 2;
  const _b = new THREE.Vector2();
  const sayiYaz = (v) => { g.setDrawRange(0, Math.max(0, Math.round(adet * Math.min(1, 0.25 + 0.75 * v)))); };
  sayiYaz(yogunluk);
  noktalar.visible = yogunluk > 0.01;
  noktalar.onBeforeRender = (r) => {
    m.uniforms.uZaman.value = performance.now() / 1000;
    if (kamera?.position) m.uniforms.uKamera.value.copy(kamera.position);
    m.uniforms.uKabin.value = r.kabinde ? 1 : 0;
    m.uniforms.uPx.value = Math.max(0.5, r.getDrawingBufferSize(_b).y / 720);
  };
  noktalar.userData.ayarla = (y, r = 0.7) => {
    const v = Math.max(0, Math.min(1, y || 0));
    m.uniforms.uYogunluk.value = v;
    m.uniforms.uRuzgar.value = Math.max(0, r);
    sayiYaz(v);
    noktalar.visible = v > 0.01;
  };
  noktalar.userData.isikAyarla = (v) => { m.uniforms.uIsik.value = Math.max(0.15, Math.min(1.1, v)); };
  noktalar.userData.kameraAyarla = (k) => { kamera = k; };
  if (sahne) sahne.add(noktalar);
  return noktalar;
}
