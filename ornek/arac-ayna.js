// Gerçek aynalar: iç dikiz aynası ve iki yan ayna, kabin kamerasında arkadaki dünyayı gösterir.
// Her ayna için göz, ayna düzlemine göre yansıtılır; o noktadan aynanın dörtgeninden geçen eksen dışı görüntü küçük bir dokuya
// çizilir. Baş oynayınca görüntü gerçekteki gibi kayar. Yan aynalar dışbükeydir (yansıyan göz yaklaştırılır: daha geniş açı).
// Yük: karede yalnız bir ayna çizilir (sırayla; iç ayna daha sık), uzaklık sınırlıdır, gölge haritası yeniden kurulmaz. Üç ayna tek
// ağ ve tek dokudur (bir çizim). Dokunun renk yolu ana çizimle aynıdır; yoksa bütün gölgelendiriciler ikinci kez derlenir ve kabine
// ilk geçişte oyun donardı. Ana çizim doğrudan ekranaysa doku isXRRenderTarget olarak işaretlenir (ton + sRGB uygulanmış renk);
// son işlem zincirindeyse (renderer.dogrusalCizim, stiller/canli.js) doğrusal yarım duyarlıklı dokudur, tonu zincir uygular.
import * as THREE from './lib/three.module.js';

const _e = new THREE.Vector3(), _c = new THREE.Vector3(), _u = new THREE.Vector3(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _r = new THREE.Vector3(), _d = new THREE.Vector3();
const _m = new THREE.Matrix4(), _g = new THREE.Vector3();

// aynayı kendiliğinden ayarla: sürücü bakınca hedef yönü (araç yerel; varsayılan düz arka) görsün
export function aynaTabani(c, goz, hedef = [0, -0.02, -1]) {
  const C = c.isVector3 ? c : new THREE.Vector3(...c), n = new THREE.Vector3(...goz).sub(C).normalize().add(new THREE.Vector3(...hedef).normalize()).normalize();
  const u = new THREE.Vector3(0, 1, 0).cross(n).normalize(), v = new THREE.Vector3().crossVectors(n, u);
  return { c: C.clone(), n, u, v };
}

// aynalar: [{ c, u, v, n (Vector3, araç yerel; u sürücünün gözünde sağ), w, h, kose (0..1: süper elips üssü), disbukey, kenar: [[x, y], …] }]
export function aynaKur(grup, aynalar, { mobil = false } = {}) {
  if (!aynalar?.length) return null;
  const EN = mobil ? 512 : 1024, BOY = mobil ? 192 : 384, UST = Math.round(BOY * 0.42);
  // atlas: ilk ayna (iç) üstte boydan boya; öbürleri altta yan yana
  const yer = aynalar.map((a, i) => (i === 0 && aynalar.length !== 2 ? [0, BOY - UST, EN, UST] : [((aynalar.length === 2 ? i : i - 1) * EN) / 2, 0, EN / 2, aynalar.length === 2 ? BOY : BOY - UST]));
  let rt = null;
  const P = [], U = [], KN = [];
  aynalar.forEach((a, i) => {
    const [X, Y, W, H] = yer[i], pay = 1.5, uv = (x, y) => [(X + pay + (0.5 - x / a.w) * (W - 2 * pay)) / EN, (Y + pay + (0.5 + y / a.h) * (H - 2 * pay)) / BOY];
    const e = a.kose ?? 0.36, N = 44, k = a.kenar ?? Array.from({ length: N }, (_, q) => { const f = (q / N) * Math.PI * 2, p = (t) => Math.sign(t) * Math.pow(Math.abs(t), e); return [(a.w / 2) * p(Math.cos(f)), (a.h / 2) * p(Math.sin(f))]; });
    const kos = (x, y, kn) => { const q = a.c.clone().addScaledVector(a.u, x).addScaledVector(a.v, y); P.push(q.x, q.y, q.z); U.push(...uv(x, y)); KN.push(kn); };
    const mx = k.reduce((s, q) => s + q[0], 0) / k.length, my = k.reduce((s, q) => s + q[1], 0) / k.length;
    // sarım: yüz sürücüye baksın
    let al = 0; for (let q = 0; q < k.length; q++) { const p = k[q], s = k[(q + 1) % k.length]; al += p[0] * s[1] - s[0] * p[1]; }
    const uvn = new THREE.Vector3().crossVectors(a.u, a.v).dot(a.n) * al > 0;
    for (let q = 0; q < k.length; q++) { const p = k[q], s = k[(q + 1) % k.length]; kos(mx, my, 0); if (uvn) { kos(...p, 1); kos(...s, 1); } else { kos(...s, 1); kos(...p, 1); } }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('kenar', new THREE.Float32BufferAttribute(KN, 1)); g.computeBoundingSphere();
  // dokudaki renk ana çizimin renk yolundadır: olduğu gibi yazılır; gümüş sırın hafif koyuluğu ve kenar gölgesi eklenir
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: { value: null }, uDog: { value: 0 } }, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: 'attribute float kenar; varying vec2 vU; varying float vK; void main() { vU = uv; vK = kenar; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D t; uniform float uDog; varying vec2 vU; varying float vK;
void main() { vec3 r = texture2D(t, vU).rgb; r = mix(r * vec3(0.90, 0.92, 0.93) + 0.012, r * vec3(0.80, 0.83, 0.85) + 0.001, uDog); r *= 1.0 - mix(0.55, 0.80, uDog) * smoothstep(0.955, 1.0, vK); gl_FragColor = vec4(r, 1.0); }`,
  });
  mat.userData.outlineParameters = { visible: false };
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'kabin_aynalar'; mesh.visible = false; mesh.castShadow = mesh.receiveShadow = false; grup.add(mesh);
  const kam = new THREE.PerspectiveCamera(); kam.matrixAutoUpdate = false; kam.matrixWorldAutoUpdate = false; 
  const SIRA = aynalar.length === 3 ? [0, 1, 0, 2] : aynalar.map((_, i) => i);
  let adim = 0, kare = 0, ilk = true;
  // telefon: ekrana girmeyen ayna (yan koltuğun aynası çoğu zaman görüş dışında) çizilmez, sırası boş geçer; öbürlerinin sıklığı değişmez.
  // Baş çevrilip ekrana girince sırasını beklemeden tazelenir (bayat)
  const _ps = new THREE.Matrix4(), _fr = new THREE.Frustum(), _kure = new THREE.Sphere(), bayat = aynalar.map(() => false);
  const gorunur = (i) => { const a = aynalar[i]; _kure.center.copy(a.c).applyMatrix4(grup.matrixWorld); _kure.radius = Math.hypot(a.w, a.h) / 2 + 0.02; return _fr.intersectsSphere(_kure); };

  function birCiz(renderer, sahne, goz, i, uzak) {
    const a = aynalar[i], [X, Y, W, H] = yer[i];
    _m.copy(grup.matrixWorld); _c.copy(a.c).applyMatrix4(_m); _u.copy(a.u).transformDirection(_m); _v.copy(a.v).transformDirection(_m); _n.copy(a.n).transformDirection(_m);
    let d = _d.subVectors(goz, _c).dot(_n); if (d < 0.03) return false; // göz aynanın arkasında
    _e.copy(goz).addScaledVector(_n, -2 * d); // yansıyan göz
    if (a.disbukey) { _e.sub(_c).multiplyScalar(1 / a.disbukey).add(_c); d /= a.disbukey; }
    _r.copy(_u).negate(); // görüntü sağı: n × v
    _d.subVectors(_c, _e); const mx = _d.dot(_r), my = _d.dot(_v), n = d + 0.02, o = n / d;
    kam.projectionMatrix.makePerspective((mx - a.w / 2) * o, (mx + a.w / 2) * o, (my + a.h / 2) * o, (my - a.h / 2) * o, n, uzak, renderer.coordinateSystem ?? THREE.WebGLCoordinateSystem);
    kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert(); kam.near = n; kam.far = uzak;
    kam.matrixWorld.makeBasis(_r, _v, _d.copy(_n).negate()).setPosition(_e); kam.matrixWorldInverse.copy(kam.matrixWorld).invert(); kam.position.copy(_e);
    rt.viewport.set(X, Y, W, H); rt.scissor.set(X, Y, W, H); rt.scissorTest = true;
    renderer.setRenderTarget(rt); renderer.render(sahne, kam);
    return true;
  }
  return {
    mesh, aynalar,
    gorunum(acik) { mesh.visible = !!acik && !!rt; ilk = ilk || !acik; },
    get doku() { return rt?.texture ?? null; },
    // kabin kamerası kurulduktan sonra, sahne çizilmeden önce çağrılır
    ciz(renderer, sahne, kamera, { uzak = mobil ? 110 : 420, hepsi = false } = {}) {
      const dog = renderer.dogrusalCizim === true;
      if (rt && rt.dogrusal !== dog) { rt.dispose(); rt = null; ilk = true; }
      if (!rt) {
        rt = new THREE.WebGLRenderTarget(EN, BOY, { samples: mobil ? 0 : 4, type: dog ? THREE.HalfFloatType : THREE.UnsignedByteType, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
        rt.texture.name = 'ayna'; rt.dogrusal = dog;
        if (!dog) { rt.texture.colorSpace = THREE.SRGBColorSpace; rt.isXRRenderTarget = true; rt.texture.internalFormat = 'RGBA8'; } // iç biçim verilmezse doku SRGB8, örnekleme arabelleği RGBA8 olur: çözümleme hata verir, ayna siyah kalır
        mat.uniforms.t.value = rt.texture; mat.uniforms.uDog.value = dog ? 1 : 0;
      }
      kare++;
      if (!ilk && !hepsi && mobil && kare % 3) return; // telefonda üç karede bir ayna
      let liste = ilk || hepsi ? aynalar.map((_, i) => i) : [SIRA[adim++ % SIRA.length]];
      if (mobil && !ilk && !hepsi) { kamera.updateMatrixWorld(); _fr.setFromProjectionMatrix(_ps.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse)); const b = bayat.findIndex((x, i) => x && gorunur(i)); if (b >= 0) liste = [b]; else if (!gorunur(liste[0])) { bayat[liste[0]] = true; return; } bayat[liste[0]] = false; }
      const eskiRt = renderer.getRenderTarget(), golge = renderer.shadowMap.autoUpdate, gn = renderer.shadowMap.needsUpdate, info = renderer.info.autoReset;
      renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false; renderer.info.autoReset = false;
      mesh.visible = false; grup.updateMatrixWorld(true); kamera.updateMatrixWorld(); const goz = _g.setFromMatrixPosition(kamera.matrixWorld);
      // telefon: sahnenin matrisleri ana çizimde zaten tazelenir; ayna için ikinci kez gezilmez (aracınki yukarıda tazelendi)
      const matris = sahne.matrixWorldAutoUpdate; if (mobil && !ilk) sahne.matrixWorldAutoUpdate = false;
      try { for (const i of liste) birCiz(renderer, sahne, goz, i, uzak); } finally {
        sahne.matrixWorldAutoUpdate = matris; renderer.setRenderTarget(eskiRt); renderer.shadowMap.autoUpdate = golge; renderer.shadowMap.needsUpdate = gn; renderer.info.autoReset = info; mesh.visible = true; ilk = false;
      }
    },
    birak() { mesh.visible = false; ilk = true; if (rt) { rt.dispose(); rt = null; mat.uniforms.t.value = null; } },
  };
}
