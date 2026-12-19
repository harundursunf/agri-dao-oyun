// Ön camda çamur: çarpan çamur ve sulu çamur lekeleri (saçaklı, damlacıklı, aşağı süzülen) ön camın dış yüzüne yapışır;
// kabinden bakınca karşı ışıkta koyu, dışarıdan ıslak kahve görünür. Silecek (V): iki silecek yelpaze biçiminde süpürür,
// her geçişte çamurun çoğunu alır, kenarlarda ve bıçak ucunda sıvanmış iz bırakır; yağmur yavaşça yıkar.
// Cam yüzeyi modelden okunur: kabin camı ağına dışarıdan ışın atılır, isabet eden noktalardan ızgara kurulur (model
// değişse de cama oturur). Silecek ölçüsü arac-kesif.js ile aynı: pivot x = 0.60 / −0.06, s = 0.03; boy 0.58; θ = π − a·1.95.
import * as THREE from './lib/three.module.js';

const X0 = -0.9, X1 = 0.9, S0 = -0.06, S1 = 0.95; // camın düzlem koordinatları (m): x yana, s tabandan cam boyunca yukarı
const SILECEK = [{ x: 0.6, s: 0.03 }, { x: -0.06, s: 0.03 }], BOY = 0.58, BIC0 = 0.1, ACI = 1.95;

export function camCamurKur(model, { mobil = false } = {}) {
  const grup = model?.grup; if (!grup) return null;
  const camlar = [];
  grup.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.material?.transparent && o.material.isMeshPhysicalMaterial) camlar.push(o); });
  if (!camlar.length) return null;
  grup.updateMatrixWorld(true);
  // ön cam düzlemi (yaklaşık): taban (y 1.27, z 0.92), üst (y 1.90, z 0.36); ışınlar dışarıdan normal boyunca içeri
  const oc = model.onCam; // yeni gövde (arac-kesif2.js) ön cam düzlemini kendisi verir: taban (y, z), yukarı (dy, dz), normal (ny, nz)
  const B = oc ? new THREE.Vector3(0, oc.taban[0], oc.taban[1]) : new THREE.Vector3(0, 1.27, 0.92);
  const T = (oc ? new THREE.Vector3(0, oc.yukari[0], oc.yukari[1]) : new THREE.Vector3(0, 0.63, -0.56)).normalize();
  const Nd = (oc ? new THREE.Vector3(0, oc.normal[0], oc.normal[1]) : new THREE.Vector3(0, 0.66, 0.75)).normalize();
  const NX = mobil ? 16 : 26, NY = mobil ? 10 : 16;
  const P = new Float32Array(NX * NY * 3), UV = new Float32Array(NX * NY * 2), gecerli = new Uint8Array(NX * NY);
  const ray = new THREE.Raycaster(), ters = new THREE.Matrix4().copy(grup.matrixWorld).invert(), nM = new THREE.Matrix3();
  const o = new THREE.Vector3(), d = new THREE.Vector3(), hn = new THREE.Vector3(), _yy = new THREE.Vector3();
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const u = i / (NX - 1), v = j / (NY - 1), x = X0 + (X1 - X0) * u, sv = S0 + (S1 - S0) * v, k = j * NX + i;
    o.copy(B).addScaledVector(T, sv); o.x = x; o.addScaledVector(Nd, 0.6).applyMatrix4(grup.matrixWorld);
    d.copy(Nd).negate().transformDirection(grup.matrixWorld);
    ray.set(o, d); ray.far = 1.2;
    const h = ray.intersectObjects(camlar, false)[0];
    UV[k * 2] = u; UV[k * 2 + 1] = v;
    if (!h || !h.face) continue;
    hn.copy(h.face.normal); nM.getNormalMatrix(h.object.matrixWorld); hn.applyMatrix3(nM).normalize().transformDirection(ters);
    if (hn.dot(Nd) < 0) hn.negate();
    const p = h.point.clone().applyMatrix4(ters);
    if (hn.dot(Nd) < 0.55 || p.z < 0.2 || p.z > 1.05) continue; // yan cam ya da başka yüz
    if (Math.abs(_yy.copy(p).sub(B).dot(Nd)) > 0.15) continue; // ön camı ıskalayıp kabin içindeki bir cama (gösterge camı) çarpan ışın
    p.addScaledVector(hn, 0.005); // camın 5 mm dışı
    P[k * 3] = p.x; P[k * 3 + 1] = p.y; P[k * 3 + 2] = p.z; gecerli[k] = 1;
  }
  const I = [];
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const a = j * NX + i, b = a + 1, c = a + NX, e = c + 1;
    if (gecerli[a] && gecerli[b] && gecerli[c] && gecerli[e]) I.push(a, b, c, b, e, c);
  }
  if (I.length < 30) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); geo.setIndex(I);
  geo.computeVertexNormals();

  // örtü: siyah zemin üstüne beyaz = çamur kalınlığı (alphaMap yeşil kanalı okur)
  const W = mobil ? 256 : 512, H = Math.round(W * (S1 - S0) / (X1 - X0)), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace;
  const px = (x) => ((x - X0) / (X1 - X0)) * W, py = (s) => (1 - (s - S0) / (S1 - S0)) * H, mPx = W / (X1 - X0);
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.2, 0.14, 0.09), roughness: 0.45, metalness: 0, alphaMap: tex, transparent: true, depthWrite: true, alphaTest: 0.12, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  m.forceSinglePass = true; // saydam + çift yüzlü: three.js iki geçişte çizip her karede program denetler (telefonda boşa işlemci); tek düzlemde tek geçiş yeter
  m.onBeforeCompile = (s) => { // kalın çamur koyu ve mat, ince sıvanma açık ve ıslak
    s.fragmentShader = s.fragmentShader.replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
      vec2 ccP = vAlphaMapUv * vec2(90.0, 50.0), ccI = floor(ccP), ccF = fract(ccP); ccF = ccF * ccF * (3.0 - 2.0 * ccF);
      float ccH = mix(mix(fract(sin(dot(ccI, vec2(127.1, 311.7))) * 43758.5), fract(sin(dot(ccI + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5), ccF.x),
                      mix(fract(sin(dot(ccI + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5), fract(sin(dot(ccI + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5), ccF.x), ccF.y);
      float ccK = texture2D(alphaMap, vAlphaMapUv).g * (0.82 + 0.36 * ccH); // kalınlık, taneli
      diffuseColor.rgb *= mix(vec3(1.75, 1.6, 1.4), vec3(0.62), smoothstep(0.25, 0.85, ccK)); // ince: açık kahve, kalın: koyu
      diffuseColor.a = smoothstep(0.05, 0.4, ccK) * mix(0.5, 1.0, smoothstep(0.3, 0.75, ccK)); // ince sıvanma yarı saydam`);
  };
  m.customProgramCacheKey = () => 'camCamur1';
  // saydamlardan önce çizilir ve derinlik yazar: arkasındaki saydamlar (yerdeki çamur, ağaç kartı) örtülür, önündeki kabin
  // ekranları ve cam üstte kalır
  const mesh = new THREE.Mesh(geo, m); mesh.name = 'cam_camuru'; mesh.renderOrder = -1; mesh.frustumCulled = false;
  grup.add(mesh);

  let degisti = false, leke = 0;
  const rnd = Math.random;
  // leke: iç içe yuvarlaklardan çekirdek (yumuşak kenar), çevresinde ince yarı saydam sıvanma, çarpma yönünden uzaklaştıkça
  // küçülen uzun damlacıklar, ıslaksa aşağı süzülen iz. Değer kalınlıktır (0..1, üst üste biner)
  const yumusak = 'filter' in g;
  function lekeCiz(x, y, R, a, sulu) { // x, y: piksel; R: piksel
    g.save(); g.translate(x, y); g.fillStyle = '#fff';
    if (yumusak) g.filter = `blur(${Math.max(0.6, R * 0.08).toFixed(1)}px)`;
    const yon = rnd() * Math.PI * 2;
    g.globalAlpha = a * 0.28; g.beginPath(); g.ellipse(Math.cos(yon) * R * 0.3, Math.sin(yon) * R * 0.3, R * 1.45, R * (1.0 + rnd() * 0.3), yon, 0, 6.29); g.fill(); // ince sıvanma
    g.globalAlpha = a * 0.55;
    for (let i = 0, k = 3 + Math.floor(rnd() * 4); i < k; i++) { const t = rnd() * 6.29, d = R * rnd() * 0.45; g.beginPath(); g.arc(Math.cos(t) * d, Math.sin(t) * d, R * (0.38 + rnd() * 0.32), 0, 6.29); g.fill(); } // çekirdek
    for (let i = 0, k = 5 + Math.floor(rnd() * (sulu ? 14 : 9)); i < k; i++) { // damlacıklar: çarpma yönünde uzun, uzakta küçük
      const t = yon + (rnd() - 0.5) * 1.9, u = rnd(), d = R * (1.15 + u * 2.2), r2 = R * (0.05 + (1 - u) * 0.14) * (0.6 + rnd() * 0.6);
      g.globalAlpha = a * (0.45 + rnd() * 0.45); g.beginPath(); g.ellipse(Math.cos(t) * d, Math.sin(t) * d, r2 * (1.6 + u), r2, t, 0, 6.29); g.fill();
    }
    if (sulu || rnd() < 0.3) { // aşağı süzülen iz (cam boyunca aşağı = tuvalde +y)
      const L = R * (0.8 + rnd() * (sulu ? 3.2 : 1.4)), w = R * (0.1 + rnd() * 0.12), ox = (rnd() - 0.5) * R * 0.6;
      const gr = g.createLinearGradient(0, 0, 0, L); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.globalAlpha = a * 0.5; g.fillStyle = gr; g.fillRect(ox - w / 2, 0, w, L);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ox, L * 0.92, w * 0.7, 0, 6.29); g.fill();
    }
    g.restore(); degisti = true;
  }
  // guc 0..1: çarpan miktarın büyüklüğü; sulu: su birikintisinden (açık, damlacıklı, süzülen)
  // yer verilmezse rastgele (alt kısma daha çok); yer: camın düzlem koordinatı (x yana, s tabandan yukarı, m)
  function sicrat(guc = 0.5, sulu = false, x = X0 + 0.08 + rnd() * (X1 - X0 - 0.16), s = S0 + 0.06 + Math.pow(rnd(), 1.5) * (S1 - S0 - 0.12)) {
    const R = (0.01 + guc * 0.04 * (0.3 + rnd() * rnd() * 1.4)) * mPx;
    lekeCiz(px(x), py(s), R, sulu ? 0.35 + rnd() * 0.25 : 0.65 + rnd() * 0.35, sulu);
    leke++;
  }
  // silecek: a 0..1..0 iki tur; her karede önceki ile şimdiki açı arasındaki halka dilimi silinir (%85), bıçak ucunda sıvanma
  let silT = -1, silA = 0;
  const SURE = 1.15, TUR = 2;
  function dilimSil(a0, a1, film = 0) { // film: son geçişte bırakılan ince çamur tabakası (0..1)
    const t0 = Math.PI - a0 * ACI, t1 = Math.PI - a1 * ACI;
    if (Math.abs(t1 - t0) < 1e-4) return;
    g.save(); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(0,0,0,0.85)';
    for (const p of SILECEK) {
      const cx = px(p.x), cy = py(p.s), r0 = BIC0 * mPx, r1 = BOY * mPx;
      // tuvalde y aşağı: cam açısı θ → tuval açısı −θ
      g.beginPath(); g.arc(cx, cy, r1, -t0, -t1, t1 > t0); g.arc(cx, cy, r0, -t1, -t0, t1 <= t0); g.closePath(); g.fill();
      if (film > 0) { g.fillStyle = `rgba(255,255,255,${film.toFixed(3)})`; g.fill(); g.fillStyle = 'rgba(0,0,0,0.85)'; } // sıvanmış ince tabaka
    }
    g.restore(); degisti = true;
  }
  let silKir = 0;
  function silecek() { if (silT < 0) { silT = 0; silKir = leke; } else silT = Math.min(silT, SURE); }
  let yikamaB = 0;
  function guncelle(dt, { yagmur = 0 } = {}) {
    if (silT >= 0) {
      silT += dt;
      const a = silT >= SURE * TUR ? 0 : 0.5 - 0.5 * Math.cos((silT / SURE) * Math.PI * 2);
      const sonGecis = silT > SURE * (TUR - 0.5); // son dönüş: kirli camda yelpaze biçimli ince tabaka kalır
      dilimSil(silA, a, sonGecis ? Math.min(0.2, silKir * 0.008) : 0); silA = a; model.silecekAyarla?.(a);
      if (silT >= SURE * TUR) { silT = -1; silA = 0; leke = 0; }
    }
    if (mobil && silT < 0 && leke > 18) silecek(); // dokunmatikte silecek kendiliğinden
    if (yagmur > 0.05) { yikamaB += dt; if (yikamaB > 0.4) { yikamaB = 0; g.fillStyle = `rgba(0,0,0,${0.025 * yagmur})`; g.fillRect(0, 0, W, H); degisti = true; } }
    if (degisti) { tex.needsUpdate = true; degisti = false; }
  }
  function temizle() { g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); degisti = true; leke = 0; }
  // aracın yerel noktası ön camın üstünde mi: öyleyse camın düzlem koordinatı { x, s }, değilse null
  const _y = new THREE.Vector3();
  function camda(p) {
    _y.copy(p).sub(B); const s = _y.dot(T), n = _y.dot(Nd);
    return s > S0 && s < S1 && Math.abs(p.x) < 0.8 && n > -0.05 && n < 0.25 ? { x: p.x, s } : null;
  }
  return { mesh, sicrat, silecek, guncelle, temizle, camda, get siliyor() { return silT >= 0; } };
}
