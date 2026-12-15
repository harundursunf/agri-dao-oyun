// ÖRNEK: şehir dışı anayol (D100 benzeri, Doğubayazıt–Gürbulak ovası), yağmurda ve kuru gündüz.
// İki şeritli asfalt (bombeli), kenar ve kesikli orta çizgi, banket çakılı, hendek, çelik bariyer, yol dikmeleri, km taşı,
// beton elektrik direkleri, ot öbekleri, uzakta dağlar. Islak yüzey: koyulaşma + su filmi (clearcoat) + çukurlarda su
// birikintisi + damla halkaları; ışıkların ıslak yoldaki uzayan yansımaları katkılı şeritlerle (ucuz, oyunda da olur).
import * as THREE from 'three';
import { Sky } from '/lib/jsm/objects/Sky.js';
import { aracModeliOlustur } from '../araclar-modeller.js';
import { asfaltDokulari, cakilDokulari, bozkirDokulari, dataDoku, karma, rastgele, tuvalDoku, normalDoku, fbm } from './dokular.js';

// ---------------- yol hattı ----------------
const ADIM = 2, S0 = -80, S1 = 1700;
function hatKur() {
  const n = Math.round((S1 - S0) / ADIM) + 1, P = [];
  let x = 0, z = S0, th = 0;
  for (let i = 0; i < n; i++) {
    const s = S0 + i * ADIM;
    const kap = s > 140 && s < 520 ? 1 / 1100 : s > 820 && s < 1050 ? -1 / 1400 : 0; // hafif sola kıvrım, sonra sağa
    if (i) { th += kap * ADIM; x += Math.sin(th) * ADIM; z += Math.cos(th) * ADIM; }
    const y = 0.022 * Math.max(0, s - 260) - 0.000012 * Math.max(0, s - 260) ** 2 + 1.2 * Math.sin(s / 170) * Math.min(1, Math.max(0, (s - 120) / 200));
    P.push({ s, x, z, y, th, sag: new THREE.Vector3(-Math.cos(th), 0, Math.sin(th)), ileri: new THREE.Vector3(Math.sin(th), 0, Math.cos(th)) });
  }
  const al = (s) => { const f = Math.min(n - 1.001, Math.max(0, (s - S0) / ADIM)), i = Math.floor(f), t = f - i, a = P[i], b = P[i + 1];
    return { s, x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t, th: a.th + (b.th - a.th) * t, sag: a.sag.clone().lerp(b.sag, t).normalize(), ileri: a.ileri.clone().lerp(b.ileri, t).normalize() }; };
  // (s, o) → dünya; o: sağa uzaklık (m)
  const nokta = (s, o, dy = 0) => { const p = al(s); return new THREE.Vector3(p.x + p.sag.x * o, p.y + dy, p.z + p.sag.z * o); };
  return { P, n, al, nokta };
}
const YARI = 4.6; // asfalt yarı genişliği (3,5 m şerit + 1,1 m asfalt omuz)
const bombe = (o) => -0.02 * Math.abs(o); // %2 enine eğim

// kesit şeridi: profil [[o, dy, u?]], (s,o) örnekleri → ağ; uv: (o, s) metre, uvM: makro (o: -6..6 → 0..1, s/96)
function seritAg(hat, profil, { s0 = S0, s1 = S1, adim = ADIM } = {}) {
  const P = [], UV = [], UVM = [], I = [], m = profil.length;
  let satir = 0;
  for (let s = s0; s <= s1 + 1e-6; s += adim, satir++) {
    const p = hat.al(s);
    for (const [o, dy] of profil) {
      const x = p.x + p.sag.x * o, z = p.z + p.sag.z * o;
      P.push(x, typeof dy === 'function' ? dy(x, z, p, o) : p.y + dy, z);
      UV.push(o, s); UVM.push((o + 6) / 12, s / 96);
    }
    if (satir) for (let j = 0; j < m - 1; j++) { const a = (satir - 1) * m + j, b = a + 1, c = a + m, d = c + 1; I.push(a, b, c, b, d, c); } // o artan profil → normal yukarı
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setAttribute('uvM', new THREE.Float32BufferAttribute(UVM, 2));
  g.setIndex(I); g.computeVertexNormals();
  return g;
}

// ---------------- makro asfalt maskesi: R su birikintisi, G koyuluk (yama/çatlak), B teker izi, A katran dolgusu ----------------
function makroMaske() {
  const W = 512, L = 4096, v = new Uint8Array(W * L * 4), ppm = W / 12; // 12 m × 96 m
  const gur = (x, y, hucre, t, perY) => { // döşenebilir (s yönünde) değer gürültüsü, metre
    const fx = x / hucre, fy = y / hucre, i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j, ux = tx * tx * (3 - 2 * tx), uy = ty * ty * (3 - 2 * ty);
    const P = Math.round(perY / hucre), J = (q) => ((q % P) + P) % P;
    const a = karma(i, J(j), t), b = karma(i + 1, J(j), t), c = karma(i, J(j + 1), t), d = karma(i + 1, J(j + 1), t);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  const rnd = rastgele(5);
  // yamalar: dikdörtgen (yeniden kaplanmış), bazıları tek şeritte
  const yamalar = [];
  for (let k = 0; k < 7; k++) { const o = (rnd() < 0.5 ? -1 : 1) * (0.3 + rnd() * 3.2), s = rnd() * 96, en = 0.8 + rnd() * 2.2, boy = 1 + rnd() * 5; yamalar.push([o - en / 2, o + en / 2, s, s + boy]); }
  // enine çatlaklar (katranla doldurulmuş): s konumları
  const enine = Array.from({ length: 9 }, () => rnd() * 96);
  for (let y = 0; y < L; y++) {
    const s = y / ppm;
    for (let x = 0; x < W; x++) {
      const o = x / ppm - 6, ao = Math.abs(o), i = (y * W + x) * 4;
      // teker izleri: her şeritte iki iz (şerit ortası ±0,8 m), hafif oluk ve cilalanma
      const izMes = Math.min(Math.abs(ao - 1.05), Math.abs(ao - 2.65));
      const iz = Math.exp(-((izMes / 0.32) ** 2)) * (0.75 + 0.25 * gur(o, s, 3, 1, 96));
      // su: kenarda (bombe suyu kenara akıtır) ve iz oluklarında, gürültülü lekeler
      const kenar = Math.max(0, (ao - 3.4) / 1.2), n1 = gur(o, s, 1.6, 2, 96), n2 = gur(o, s, 0.5, 3, 96), n3 = gur(o, s, 6, 4, 96);
      let su = (n1 * 0.65 + n2 * 0.35) * (0.35 + 0.55 * kenar + 0.35 * iz) + (n3 - 0.5) * 0.35;
      su = Math.max(0, Math.min(1, (su - 0.3) * 3.0));
      { const dx = (o - 3.55) / 0.85, ds = (s - 12.5) / 2.6, e = dx * dx + ds * ds + (n2 - 0.5) * 0.5; if (e < 1) su = Math.max(su, Math.min(1, (1 - e) * 3)); } // yakında büyük birikinti (sağ kenar)
      // koyuluk: yamalar, boyuna orta derz çatlağı, timsah sırtı çatlak (iz bölgesinde), lekeler
      let koyu = 0, katran = 0;
      for (const [a, b, c, d] of yamalar) if (o > a && o < b && s > c && s < d) { koyu = Math.max(koyu, 0.35); const kn = Math.min(o - a, b - o, s - c, d - s); if (kn < 0.05) katran = 1; }
      if (Math.abs(o - 0.02 * Math.sin(s * 0.7)) < 0.025 + 0.02 * gur(o, s, 0.4, 5, 96) && gur(0, s, 4, 6, 96) > 0.35) katran = Math.max(katran, 0.9); // orta derz
      for (const e of enine) { const d = Math.abs(s - e - 0.15 * Math.sin(o * 1.7 + e)); if (d < 0.02 && ao < YARI - 0.2) katran = Math.max(katran, 0.85); }
      const timsah = iz > 0.4 && gur(o, s, 8, 7, 96) > 0.62 ? (Math.abs(Math.sin(o * 21 + s * 3.3) * Math.sin(s * 17 - o * 5)) < 0.06 ? 0.7 : 0) : 0;
      koyu = Math.max(koyu, timsah * 0.8, (gur(o, s, 2.5, 8, 96) - 0.5) * 0.4 + 0.08);
      v[i] = Math.round(su * 255); v[i + 1] = Math.round(Math.max(0, Math.min(1, koyu)) * 255); v[i + 2] = Math.round(Math.min(1, iz) * 255); v[i + 3] = Math.round(katran * 255);
    }
  }
  const t = new THREE.DataTexture(v, W, L, THREE.RGBAFormat);
  t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

// ıslak asfalt malzemesi (MeshPhysical + makro + su filmi + damla halkaları)
function asfaltMalzemesi(d, makro, U) {
  const m = new THREE.MeshPhysicalMaterial({ map: d.map, roughnessMap: d.roughnessMap, normalMap: d.normalMap, normalScale: new THREE.Vector2(1.1, 1.1), roughness: 1, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { makro: { value: makro }, uIslak: U.islak, uZaman: U.zaman });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 uvM;\nvarying vec2 vUvM;\nvarying vec3 vDunya;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvUvM = uvM;\nvDunya = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D makro; uniform float uIslak; uniform float uZaman; varying vec2 vUvM; varying vec3 vDunya;
float k21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
vec4 mk = texture2D(makro, vUvM);
float iz = mk.b, koyu = mk.g, katran = mk.a;
float su = smoothstep(0.18, 0.5, mk.r) * uIslak;
float islak = uIslak * (0.82 + 0.18 * iz);
diffuseColor.rgb *= 1.0 - 0.5 * koyu;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03), katran * 0.8);
diffuseColor.rgb *= mix(1.0, 0.86, iz);
diffuseColor.rgb *= mix(1.0, 0.42, islak);
diffuseColor.rgb *= 1.0 - 0.45 * su;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.5, katran) - 0.1 * iz;
roughnessFactor = mix(roughnessFactor, 0.3 * roughnessFactor + 0.12, islak);
roughnessFactor = mix(roughnessFactor, 0.04, su);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal = normalize(mix(normal, nonPerturbedNormal, clamp(su + islak * 0.4, 0.0, 1.0)));`)
      .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>
#ifdef USE_CLEARCOAT
{
  vec3 dalga = vec3(0.0);
  for (int k = 0; k < 3; k++) {
    vec2 q = vDunya.xz * 4.2 + float(k) * vec2(0.37, 0.71);
    vec2 c = floor(q), f = fract(q) - 0.5;
    vec2 mm = vec2(k21(c), k21(c + 3.1)) - 0.5;
    vec2 dv = f - mm * 0.6; float dd = length(dv);
    float faz = fract(uZaman * 1.1 + k21(c + 7.7) + float(k) * 0.33);
    float h = exp(-pow((dd - faz * 0.34) * 46.0, 2.0)) * (1.0 - faz) * step(0.35, k21(c + 1.3));
    dalga.xz += dv / (dd + 1e-3) * h;
  }
  vec3 dvv = (viewMatrix * vec4(dalga.x, 0.0, dalga.z, 0.0)).xyz;
  clearcoatNormal = normalize(clearcoatNormal + dvv * 0.32 * uIslak * max(su, 0.25));
}
#endif`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat = clamp(islak * (0.5 + 0.4 * iz) + su, 0.0, 1.0);
material.clearcoatRoughness = mix(0.12, 0.025, clamp(su + iz * islak * 0.6, 0.0, 1.0));
#endif`);
  };
  return m;
}

// ---------------- gökyüzü ----------------
function bulutluGok() { // eşdikdörtgensel, kapalı yağmur bulutu (açık ufuk, koyu tavan, bulut yığınları)
  const W = 1024, H = 512, f = fbm(256, [[4, 0.45], [8, 0.3], [16, 0.15], [32, 0.1]], 61), v = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const enl = (0.5 - y / H) * Math.PI, yuk = Math.sin(enl), n = f[(Math.floor(y / 2) % 256) * 256 + (x % 256)];
    let c;
    if (yuk < 0) { const t = Math.min(1, -yuk * 4); c = [0.47 - 0.15 * t, 0.49 - 0.15 * t, 0.5 - 0.15 * t]; } // yer (ortam yansıması için koyu gri-kahve)
    else { const t = Math.pow(yuk, 0.55), ac = 0.72 - 0.3 * t + (n - 0.5) * (0.12 + 0.25 * t); c = [ac * 0.97, ac * 1.0, ac * 1.05]; }
    const i = (y * W + x) * 4; v[i] = Math.min(255, c[0] * 255); v[i + 1] = Math.min(255, c[1] * 255); v[i + 2] = Math.min(255, c[2] * 255); v[i + 3] = 255;
  }
  const t = new THREE.DataTexture(v, W, H, THREE.RGBAFormat); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

// ---------------- kur ----------------
export async function kur(o, { hal = 'yagmur' } = {}) {
  const { sahne, renderer, kamera } = o, YAG = hal === 'yagmur';
  const U = { islak: { value: YAG ? 1 : 0 }, zaman: { value: 3.7 } };
  const hat = hatKur();
  const pm = new THREE.PMREMGenerator(renderer);

  // ışık ve gök
  let gunes;
  if (YAG) {
    const gok = bulutluGok(); sahne.background = gok;
    sahne.environment = pm.fromEquirectangular(gok).texture; sahne.environmentIntensity = 1.0;
    sahne.fog = new THREE.FogExp2('#a9aeb3', 0.0058);
    const hemi = new THREE.HemisphereLight('#c3cbd4', '#5a574c', 0.8); sahne.add(hemi);
    gunes = new THREE.DirectionalLight('#dde4ec', 0.55); gunes.position.set(-30, 80, 40);
    renderer.toneMappingExposure = 1.12;
  } else {
    const gok = new Sky(); gok.scale.setScalar(450000);
    const u = gok.material.uniforms; u.turbidity.value = 2.4; u.rayleigh.value = 1.3; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
    const yon = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 36), THREE.MathUtils.degToRad(200));
    u.sunPosition.value.copy(yon);
    const os = new THREE.Scene(); os.add(gok); sahne.environment = pm.fromScene(os).texture; sahne.environmentIntensity = 0.35; sahne.add(gok);
    sahne.fog = new THREE.FogExp2('#bccad7', 0.000032);
    const hemi = new THREE.HemisphereLight('#cfe0ff', '#7a6a50', 0.35); sahne.add(hemi);
    gunes = new THREE.DirectionalLight('#fff0d8', 3.3); gunes.position.copy(yon).multiplyScalar(100);
    renderer.toneMappingExposure = 1.0;
  }
  gunes.castShadow = true; gunes.shadow.mapSize.set(4096, 4096); gunes.shadow.bias = -0.0003; gunes.shadow.normalBias = 0.02;
  Object.assign(gunes.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 400 });
  gunes.shadow.radius = YAG ? 8 : 2; gunes.shadow.camera.updateProjectionMatrix();
  sahne.add(gunes, gunes.target);

  // dokular
  const asf = asfaltDokulari(1024, 3, [1, 1]);
  for (const t of Object.values(asf)) t.repeat.set(1 / 3, 1 / 3);
  const makro = makroMaske();
  const asfM = asfaltMalzemesi(asf, makro, U);
  const ckl = cakilDokulari(512); for (const t of Object.values(ckl)) t.repeat.set(1 / 1.6, 1 / 1.6);
  const bzk = bozkirDokulari(1024, [1, 1], 0.3); for (const t of Object.values(bzk)) t.repeat.set(1 / 7, 1 / 7);
  const cakilM = new THREE.MeshStandardMaterial({ ...ckl, roughness: YAG ? 0.55 : 1, color: YAG ? '#8a8580' : '#ffffff', envMapIntensity: YAG ? 1.2 : 1 });
  const hendekM = new THREE.MeshStandardMaterial({ ...bzk, roughness: YAG ? 0.85 : 1, color: YAG ? '#d6cebd' : '#f0ebe0' });

  // yol ve kenarları
  const asfP = [-YARI, -3.5, -2.65, -1.75, -1.05, 0, 1.05, 1.75, 2.65, 3.5, YARI].map((q) => [q, bombe(q)]);
  const yol = new THREE.Mesh(seritAg(hat, asfP), asfM); yol.receiveShadow = true; sahne.add(yol);
  for (const k of [1, -1]) {
    const pr = k > 0 ? [[YARI, bombe(YARI)], [YARI + 0.03, bombe(YARI) - 0.07], [5.4, -0.2], [6.1, -0.26]] : [[-6.1, -0.26], [-5.4, -0.2], [-YARI - 0.03, bombe(YARI) - 0.07], [-YARI, bombe(YARI)]];
    const b = new THREE.Mesh(seritAg(hat, pr), cakilM); b.receiveShadow = true; sahne.add(b);
    const hp = k > 0 ? [[6.1, -0.26], [6.9, -0.72], [7.5, -0.78], [8.6, -0.25], [10.5, -0.12], [12, -0.35]] : [[-12, -0.35], [-10.5, -0.12], [-8.6, -0.25], [-7.5, -0.78], [-6.9, -0.72], [-6.1, -0.26]];
    const h = new THREE.Mesh(seritAg(hat, hp), hendekM); h.receiveShadow = true; sahne.add(h);
  }
  // hendekte su (yağmurda)
  if (YAG) for (const k of [1, -1]) {
    const pr = k > 0 ? [[6.95, -0.66], [7.95, -0.66]] : [[-7.95, -0.66], [-6.95, -0.66]];
    const su = new THREE.Mesh(seritAg(hat, pr, { s0: -60, s1: 600 }), new THREE.MeshPhysicalMaterial({ color: '#3b3a33', roughness: 0.05, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.92 }));
    sahne.add(su);
  }

  // çizgiler: kenar (sürekli) ve orta (kesikli), 4 mm kabarık
  const cizgiM = new THREE.MeshPhysicalMaterial({ color: '#f1efe6', roughness: YAG ? 0.35 : 0.6, clearcoat: YAG ? 0.7 : 0, clearcoatRoughness: 0.15, emissive: '#ffffff', emissiveIntensity: 0.015 });
  const cizgi = (o0, o1, s0, s1) => { const g = seritAg(hat, [[o0, bombe((o0 + o1) / 2) + 0.004], [o1, bombe((o0 + o1) / 2) + 0.004]], { s0, s1, adim: Math.min(2, s1 - s0) }); return g; };
  const cizgiGeo = [];
  for (const k of [1, -1]) cizgiGeo.push(cizgi(k * 4.3 - 0.075, k * 4.3 + 0.075, S0, S1));
  for (let s = S0; s < S1; s += 12) cizgiGeo.push(cizgi(-0.06, 0.06, s, s + 4));
  const { mergeGeometries } = await import('/lib/jsm/utils/BufferGeometryUtils.js');
  const temiz = (g) => { if (g.attributes.uvM) g.deleteAttribute('uvM'); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
  const cz = new THREE.Mesh(mergeGeometries(cizgiGeo.map(temiz)), cizgiM); cz.receiveShadow = true; sahne.add(cz);

  // arazi: yola hizalı yan şeritler (hendek kenarından ±340 m'ye; yakında ince) + onların altında kalan uzak ova ağı
  const gur2 = (x, z, f0, okt, t) => { let h = 0, a = 1, f = f0; for (let k = 0; k < okt; k++) { const i = Math.floor(x * f), j = Math.floor(z * f), tx = x * f - i, tz = z * f - j; const q = (ii, jj) => karma(ii, jj, t + k); const ux = tx * tx * (3 - 2 * tx), uz = tz * tz * (3 - 2 * tz); h += a * (q(i, j) + (q(i + 1, j) - q(i, j)) * ux + (q(i, j + 1) - q(i, j)) * uz + (q(i, j) - q(i + 1, j) - q(i, j + 1) + q(i + 1, j + 1)) * ux * uz); a *= 0.5; f *= 2.1; } return h; };
  const ova = (x, z, ey) => ey * 0.7 + (gur2(x, z, 1 / 420, 4, 70) - 0.94) * 4.5 + (gur2(x, z, 1 / 60, 3, 90) - 0.875) * 0.6;
  const aRenk = (x, z) => { const l = gur2(x, z, 1 / 320, 3, 110) - 0.9; return [0.9 + 0.22 * l, 0.88 + 0.18 * l, 0.84 + 0.12 * l]; }; // yalnız geniş ölçek (uzun üçgenlerde çizgi olmasın)
  {
    const m = new THREE.MeshStandardMaterial({ ...bzk, vertexColors: true, roughness: YAG ? 0.85 : 1, color: YAG ? '#e2dacb' : '#ffffff' });
    const OF = [12, 13.5, 15.5, 18, 21.5, 26, 32, 40, 50, 63, 80, 100, 125, 155, 190, 230, 280, 340];
    for (const k of [1, -1]) {
      const pr = (k > 0 ? OF : [...OF].reverse()).map((q) => [k * q, (x, z, p, o) => { const w = Math.min(1, Math.max(0, (Math.abs(o) - 12) / 45)), ww = w * w * (3 - 2 * w); return (p.y - 0.35) * (1 - ww) + ova(x, z, p.y) * ww; }]);
      const g = seritAg(hat, pr); g.deleteAttribute('uvM');
      const pp = g.attributes.position, renk = new Float32Array(pp.count * 3);
      for (let i = 0; i < pp.count; i++) renk.set(aRenk(pp.getX(i), pp.getZ(i)), i * 3);
      g.setAttribute('color', new THREE.Float32BufferAttribute(renk, 3)); g.computeVertexNormals();
      const a = new THREE.Mesh(g, m); a.receiveShadow = true; sahne.add(a);
    }
    // uzak ova (yan şeritlerin altında kalan bölge çökertilir)
    const N = 220, BOY = 9000, g = new THREE.PlaneGeometry(BOY, BOY, N, N).rotateX(-Math.PI / 2).translate(0, 0, 2500), p = g.attributes.position, renk = new Float32Array(p.count * 3), uvA = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      let en = Infinity, ey = 0;
      const j0 = Math.max(0, Math.min(hat.n - 1, Math.round((z - S0) / ADIM)));
      for (let j = Math.max(0, j0 - 260); j < Math.min(hat.n, j0 + 260); j += 2) { const q = hat.P[j], d = Math.hypot(q.x - x, q.z - z); if (d < en) { en = d; ey = q.y; } }
      const icerde = en < 345 && z > S0 - 20 && z < S1 - 40;
      const uzak = Math.max(0, (Math.hypot(x, z - 600) - 2800) / 2500);
      p.setY(i, icerde ? ey - 6 : ova(x, z, ey) + uzak * uzak * 70);
      renk.set(aRenk(x, z), i * 3); uvA[i * 2] = x; uvA[i * 2 + 1] = z;
    }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvA, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(renk, 3)); g.computeVertexNormals();
    const a = new THREE.Mesh(g, m); a.receiveShadow = true; sahne.add(a);
  }

  // uzak dağlar: yükseklik alanı (80 km × 80 km, 200 m hücre): 7–12 km'den yükselen sırtlı dağlar + büyük volkanik koni (karlı)
  const daglar = new THREE.Group(); sahne.add(daglar);
  {
    const N = 400, BOY = 80000, MX = 0, MZ = 700, g = new THREE.PlaneGeometry(BOY, BOY, N, N).rotateX(-Math.PI / 2).translate(MX, 0, MZ + 18000), p = g.attributes.position, renk = new Float32Array(p.count * 3);
    const deger = (x, z, f, t) => { const i = Math.floor(x * f), j = Math.floor(z * f), tx = x * f - i, tz = z * f - j, ux = tx * tx * (3 - 2 * tx), uz = tz * tz * (3 - 2 * tz), q = (a, b) => karma(a, b, t); return q(i, j) + (q(i + 1, j) - q(i, j)) * ux + (q(i, j + 1) - q(i, j)) * uz + (q(i, j) - q(i + 1, j) - q(i, j + 1) + q(i + 1, j + 1)) * ux * uz; };
    const sirtli = (x, z) => { let h = 0, a = 1, f = 1 / 9000, w = 1; for (let k = 0; k < 6; k++) { const n = 1 - Math.abs(deger(x, z, f, 300 + k) * 2 - 1); const v = n * n * w; h += v * a; w = Math.min(1, v * 2.2); a *= 0.48; f *= 2.05; } return h; };
    const KX = -14000, KZ = 30000; // volkanik koni (sağ önde, ~33 km)
    const yuk = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x - MX, z - MZ), az = Math.atan2(x - MX, z - MZ);
      const acik = 0.55 + 0.45 * Math.cos(az * 2 + 0.6); // bazı yönlerde ova daha uzağa açılır
      const m = Math.min(1, Math.max(0, (r - (6500 + 4500 * acik)) / 6000)), mm = m * m * (3 - 2 * m);
      let h = mm * (sirtli(x, z) * 1050 + 120) - 40;
      const rk = Math.hypot(x - KX, z - KZ), ak = Math.atan2(x - KX, z - KZ);
      const kon = Math.max(0, 1 - rk / (15500 * (1 + 0.05 * Math.sin(ak * 3)))), oluk = 1 - 0.05 * Math.pow(Math.abs(Math.sin(ak * 13 + Math.sin(ak * 4) * 1.5)), 4) * (1 - kon);
      h = Math.max(h, (Math.pow(kon, 1.35) * 3700 - 60) * oluk + sirtli(x * 1.7, z * 1.7) * 120 * kon);
      if (r < 5200) h = -80; // ova ağlarının altında
      yuk[i] = h; p.setY(i, h);
    }
    g.computeVertexNormals();
    const nr = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const h = yuk[i], egim = 1 - nr.getY(i), x = p.getX(i), z = p.getZ(i), n = deger(x, z, 1 / 700, 77);
      const karSinir = Math.hypot(x - KX, z - KZ) < 15000 ? 2450 + 350 * n : 1500 + 300 * n;
      const kar = Math.min(1, Math.max(0, (h - karSinir) / 220)) * (egim > 0.55 ? 0.35 : 1);
      const kaya = Math.min(1, egim * 2.2), etek = Math.min(1, Math.max(0, (h - 200) / 900));
      // köşe renkleri doğrusal uzayda: etek (bozkır) → kahve-gri kaya → koyu sarp kaya → kar
      let c = [0.3, 0.25, 0.16].map((v, k) => v + ([0.17, 0.15, 0.13][k] - v) * etek);
      c = c.map((v, k) => v + ([0.1, 0.09, 0.085][k] - v) * kaya * 0.7);
      c = c.map((v) => v * (0.85 + 0.3 * n));
      c = c.map((v, k) => v + ([0.8, 0.83, 0.88][k] - v) * kar);
      renk.set(c, i * 3);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(renk, 3));
    daglar.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
    daglar.visible = !YAG; // yağmurda sis içinde görünmez
  }

  // çelik bariyer (W profil) ve dikmeleri: sağda, yakın kısımda (s -30..110) ve kıvrımın dışında
  const galvM = new THREE.MeshStandardMaterial({ color: YAG ? '#9ea4a8' : '#b8bdc0', metalness: 0.85, roughness: YAG ? 0.28 : 0.42, side: THREE.DoubleSide });
  const bariyerGeo = [];
  const W = [[0, 0.31], [0.035, 0.29], [0.07, 0.24], [0.055, 0.175], [0.02, 0.155], [0.055, 0.135], [0.07, 0.07], [0.035, 0.02], [0, 0]];
  for (const [s0, s1, k] of [[-30, 110, 1], [180, 470, 1]]) {
    const o0 = k * 5.75;
    bariyerGeo.push(seritAg(hat, W.map(([d, y]) => [o0 - k * d, y + 0.25]).reverse(), { s0, s1, adim: 2 }));
    for (let s = s0; s <= s1; s += 4) {
      const p = hat.nokta(s, o0 + k * 0.22), dik = new THREE.BoxGeometry(0.1, 1.05, 0.06).translate(0, 0.22, 0);
      const al = hat.al(s); dik.rotateY(al.th).translate(p.x, p.y, p.z); bariyerGeo.push(dik);
      const ara = new THREE.BoxGeometry(0.06, 0.32, 0.14).translate(0, 0.4, 0); ara.rotateY(al.th); const pa = hat.nokta(s, o0 + k * 0.1); ara.translate(pa.x, pa.y, pa.z); bariyerGeo.push(ara);
    }
  }
  const bar = new THREE.Mesh(mergeGeometries(bariyerGeo.map(temiz)), galvM);
  bar.castShadow = bar.receiveShadow = true; sahne.add(bar);

  // yol dikmeleri (beyaz gövde, siyah bant, reflektör) her 50 m, iki yanda
  {
    const govde = [], bant = [], refl = [];
    for (let s = -40; s < 900; s += 50) for (const k of [1, -1]) {
      if (k > 0 && ((s > -30 && s < 110) || (s > 180 && s < 470))) continue;
      const p = hat.nokta(s, k * 6.3), al = hat.al(s), dz = (g, y) => g.rotateY(al.th).translate(p.x, p.y - 0.25 + y, p.z);
      govde.push(dz(new THREE.BoxGeometry(0.12, 1.05, 0.1), 0.52)); bant.push(dz(new THREE.BoxGeometry(0.125, 0.25, 0.105), 0.9));
      refl.push(dz(new THREE.BoxGeometry(0.05, 0.12, 0.11), 0.9));
    }
    const ekle = (L, m) => { const x = new THREE.Mesh(mergeGeometries(L), m); x.castShadow = true; sahne.add(x); };
    ekle(govde, new THREE.MeshStandardMaterial({ color: '#efefea', roughness: YAG ? 0.3 : 0.6 })); ekle(bant, new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.5 }));
    ekle(refl, new THREE.MeshStandardMaterial({ color: '#ffb340', emissive: '#ff9a20', emissiveIntensity: YAG ? 0.6 : 0.15, roughness: 0.2 }));
  }

  // km taşı (beton, yuvarlak tepe, yol numarası ve kilometre)
  {
    const p = hat.nokta(38, 6.45), al = hat.al(38), g = new THREE.Group();
    const yazi = tuvalDoku(256, 384, (c, w, h) => { c.fillStyle = '#f2f1ec'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8b417'; c.fillRect(0, 0, w, h * 0.33); c.fillStyle = '#111'; c.font = 'bold 72px sans-serif'; c.textAlign = 'center'; c.fillText('D100', w / 2, h * 0.24); c.font = 'bold 120px sans-serif'; c.fillText('12', w / 2, h * 0.72); });
    const ta = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.16), [new THREE.MeshStandardMaterial({ color: '#e9e8e2', roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: '#e9e8e2', roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: '#e9e8e2' }), new THREE.MeshStandardMaterial({ color: '#e9e8e2' }), new THREE.MeshStandardMaterial({ map: yazi, roughness: 0.7 }), new THREE.MeshStandardMaterial({ color: '#e9e8e2', roughness: 0.8 })]);
    ta.position.y = 0.31; const tep = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.16, 24, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e8b417', roughness: 0.7 }));
    tep.position.y = 0.62; g.add(ta, tep); g.traverse((m) => { m.castShadow = true; }); g.position.set(p.x, p.y - 0.27, p.z); g.rotation.y = al.th + Math.PI; sahne.add(g);
  }
  // hız sınırı levhası (genel trafik işareti: 90)
  {
    const p = hat.nokta(70, 6.6), al = hat.al(70), g = new THREE.Group();
    const lev = tuvalDoku(256, 256, (c, w) => { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 2, 0, 7); c.fill(); c.lineWidth = 30; c.strokeStyle = '#c8102e'; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 17, 0, 7); c.stroke(); c.fillStyle = '#111'; c.font = 'bold 110px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('90', w / 2, w / 2 + 6); });
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.02, 40).rotateX(Math.PI / 2), [new THREE.MeshStandardMaterial({ color: '#aaa', metalness: 0.6 }), new THREE.MeshStandardMaterial({ map: lev, roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: '#9aa', metalness: 0.6, roughness: 0.5 })]);
    d.position.y = 2.1; const dir = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.3, 10), galvM); dir.position.y = 1.0; g.add(d, dir);
    g.traverse((m) => { m.castShadow = true; }); g.position.set(p.x, p.y - 0.25, p.z); g.rotation.y = al.th + Math.PI; sahne.add(g);
  }
  // beton elektrik direkleri ve teller (solda, 15 m açıkta)
  {
    const dirG = [], tel = [], tepeler = [];
    for (let s = -60; s < 1500; s += 55) {
      const p = hat.nokta(s, -15.5), y0 = p.y - 0.2;
      const d = new THREE.CylinderGeometry(0.11, 0.17, 9, 8).translate(p.x, y0 + 4.5, p.z); dirG.push(d);
      const al = hat.al(s), kol = new THREE.BoxGeometry(1.8, 0.1, 0.1).rotateY(al.th + Math.PI / 2).translate(p.x, y0 + 8.4, p.z); dirG.push(kol);
      tepeler.push([-0.8, 0, 0.8].map((q) => new THREE.Vector3(p.x - al.ileri.z * q * 0 + al.sag.x * q, y0 + 8.5, p.z + al.sag.z * q)));
    }
    for (let i = 1; i < tepeler.length; i++) for (let k = 0; k < 3; k++) { const a = tepeler[i - 1][k], b = tepeler[i][k]; for (let t = 0; t < 12; t++) { const u0 = t / 12, u1 = (t + 1) / 12; const sar = (u) => 0.9 * 4 * u * (1 - u); tel.push(a.x + (b.x - a.x) * u0, a.y + (b.y - a.y) * u0 - sar(u0), a.z + (b.z - a.z) * u0, a.x + (b.x - a.x) * u1, a.y + (b.y - a.y) * u1 - sar(u1), a.z + (b.z - a.z) * u1); } }
    const dm = new THREE.Mesh(mergeGeometries(dirG), new THREE.MeshStandardMaterial({ color: '#a7a39a', roughness: 0.85 })); dm.castShadow = true; sahne.add(dm);
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tel, 3));
    sahne.add(new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color: '#2a2a2a', transparent: true, opacity: 0.7 })));
  }

  // ot öbekleri (örnekli; çapraz düzlemler, kodla çizilmiş yaprak dokusu)
  {
    const otDoku = tuvalDoku(256, 256, (c, w, h) => {
      c.clearRect(0, 0, w, h); const r = rastgele(91);
      for (let k = 0; k < 70; k++) { const x0 = w * (0.3 + 0.4 * r()), x1 = x0 + (r() - 0.5) * w * 0.9, hh = h * (0.35 + 0.6 * r()); const g = 150 + r() * 70;
        c.strokeStyle = `rgb(${g}, ${g * 0.88}, ${g * 0.5})`; c.lineWidth = 2 + r() * 3; c.beginPath(); c.moveTo(x0, h); c.quadraticCurveTo(x0, h - hh * 0.6, x1, h - hh); c.stroke(); }
    });
    const tek = new THREE.PlaneGeometry(0.5, 0.36).translate(0, 0.17, 0), g2 = mergeGeometries([tek.clone(), tek.clone().rotateY(Math.PI / 3), tek.clone().rotateY(-Math.PI / 3)]);
    const m = new THREE.MeshStandardMaterial({ map: otDoku, alphaTest: 0.45, side: THREE.DoubleSide, roughness: YAG ? 0.6 : 0.95, color: YAG ? '#a9a68c' : '#aaa386' });
    const SAY = 6000, im = new THREE.InstancedMesh(g2, m, SAY), r = rastgele(93), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    let k = 0;
    while (k < SAY) {
      const s = -40 + Math.pow(r(), 1.7) * 420, side = r() < 0.5 ? -1 : 1, off = side * (6.4 + Math.pow(r(), 1.3) * 40);
      const p = hat.nokta(s, off), al = hat.al(s), ao = Math.abs(off);
      const w = Math.min(1, Math.max(0, (ao - 12) / 45)), ww = w * w * (3 - 2 * w);
      const y = ao < 12 ? (ao < 6.9 ? p.y - 0.26 : ao < 8.6 ? p.y - 0.6 : p.y - 0.2) : (p.y - 0.35) * (1 - ww) + ova(p.x, p.z, p.y) * ww;
      if (ao > 6.8 && ao < 8.0) continue; // hendek dibi (su)
      const sc = 0.35 + Math.pow(r(), 2.5) * 1.0; e.set(0, r() * 6.28, 0); q.setFromEuler(e); M.compose(new THREE.Vector3(p.x, y, p.z), q, new THREE.Vector3(sc, sc * (0.6 + r() * 0.8), sc)); im.setColorAt(k, new THREE.Color().setHSL(0.1 + r() * 0.08, 0.05 + r() * 0.12, 0.38 + r() * 0.3)); im.setMatrixAt(k++, M);
    }
    im.castShadow = false; im.receiveShadow = true; sahne.add(im);
  }

  // ---------------- arabalar ----------------
  const arabalar = [];
  const arabaKoy = (s, o, ters, renk) => {
    const m = aracModeliOlustur('luks', { mobil: false, ...(renk ? { renk } : {}) });
    const p = hat.nokta(s, o), al = hat.al(s), on = hat.al(s + 1.45), ar = hat.al(s - 1.45);
    m.grup.position.set(p.x, p.y + bombe(o), p.z); m.grup.rotation.set(-Math.atan2(on.y - ar.y, 2.9) * (ters ? -1 : 1), al.th + (ters ? Math.PI : 0), 0);
    m.grup.traverse((x) => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; } });
    sahne.add(m.grup); m.grup.updateMatrixWorld(true); arabalar.push(m); return m;
  };
  const A = arabaKoy(24, 1.85, false), B = arabaKoy(82, -1.85, true, '#8a8f96');
  A.lambalar?.({ far: YAG ? 1 : 0, stop: YAG, ic: false }); B.lambalar?.({ far: YAG ? 1 : 0, stop: false, ic: false });

  // far ışıkları (spot) — yolu aydınlatır, ıslak yolda parlar
  const spotlar = [];
  if (YAG) for (const [m, guc] of [[A, 9], [B, 16]]) for (const fp of m.farNoktalari ?? []) {
    const p = new THREE.Vector3(fp.x, fp.y, fp.z).applyMatrix4(m.grup.matrixWorld), h = new THREE.Vector3(fp.x, 0, fp.z + 22).applyMatrix4(m.grup.matrixWorld);
    const sp = new THREE.SpotLight('#fff4e2', guc, 70, 0.42, 0.55, 1.6); sp.position.copy(p); sp.target.position.copy(h); sahne.add(sp, sp.target); spotlar.push(sp);
  }

  // ışıkların ıslak yoldaki yansımaları: kameraya doğru uzayan katkılı şeritler + parlama halesi
  const yansimaDoku = tuvalDoku(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, h, 0, 0); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,255,255,0.75)'); g.addColorStop(0.5, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); const gx = c.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = gx; c.fillRect(0, 0, w, h); }, false);
  const haleDoku = tuvalDoku(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.15, 'rgba(255,255,255,0.5)'); g.addColorStop(0.45, 'rgba(255,255,255,0.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }, false);
  const yansimalar = new THREE.Group(); sahne.add(yansimalar);
  function yansimaKur() {
    yansimalar.clear(); if (!YAG) return;
    const kam = kamera.position;
    const ekle = (m, noktalar, renk, en, guc, hale) => {
      for (const n of noktalar ?? []) {
        const p = new THREE.Vector3(n.x, n.y, n.z).applyMatrix4(m.grup.matrixWorld);
        // hale
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haleDoku, color: renk, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9, fog: false }));
        sp.position.copy(p).addScaledVector(kam.clone().sub(p).normalize(), 0.12); sp.scale.setScalar(hale); yansimalar.add(sp);
        // yoldaki uzayan yansıma: ışığın yerdeki izdüşümünden kameraya doğru
        const yer = new THREE.Vector3(p.x, p.y - n.y + 0.012, p.z), d = new THREE.Vector3(kam.x - yer.x, 0, kam.z - yer.z), L = d.length(); d.normalize();
        const boy = Math.min(L * 0.85, 4 + n.y * 22), yan = new THREE.Vector3(-d.z, 0, d.x);
        const P = [], q = (u, w) => { const v = yer.clone().addScaledVector(d, u).addScaledVector(yan, w); P.push(v.x, v.y + 0.006, v.z); };
        q(-0.15, -en / 2); q(-0.15, en / 2); q(boy, en / 2 * 1.4); q(boy, -en / 2 * 1.4);
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 2, 1, 0, 3, 2]);
        const mm = new THREE.MeshBasicMaterial({ map: yansimaDoku, color: renk, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: guc, side: THREE.DoubleSide, fog: true });
        mm.color.multiplyScalar(1.0); yansimalar.add(new THREE.Mesh(g, mm));
      }
    };
    ekle(A, A.stopNoktalari, new THREE.Color('#ff2a1a'), 0.42, 0.8, 0.55);
    ekle(B, B.farNoktalari, new THREE.Color('#fff2d8'), 0.8, 1.0, 2.2);
  }

  // yağmur çizgileri ve arka teker su sisi
  let yagmur = null;
  if (YAG) {
    const SAY = 6500, P = new Float32Array(SAY * 6), r = rastgele(101);
    for (let i = 0; i < SAY; i++) {
      const x = (r() - 0.5) * 60, y = r() * 22, z = r() * 70 - 8, L = 0.35 + r() * 0.45;
      P.set([x, y, z, x + 0.06 * L, y - L, z - 0.1 * L], i * 6);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    yagmur = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#d5dde4', transparent: true, opacity: 0.15, depthWrite: false }));
    sahne.add(yagmur);
    // su sisi (arka tekerlerden kalkan)
    const sisDoku = tuvalDoku(128, 128, (c, w) => { const gr = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.15)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); }, false);
    const rr = rastgele(103);
    for (const m of [A, B]) for (const yanTek of [1, -1]) for (let k = 0; k < 26; k++) {
      const geri = 0.3 + Math.pow(rr(), 0.8) * 4.0, yuk = 0.1 + rr() * (0.2 + geri * 0.15), yan = yanTek * (0.8 + (rr() - 0.3) * 0.4);
      const p = new THREE.Vector3(yan, yuk, -1.45 - geri).applyMatrix4(m.grup.matrixWorld);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sisDoku, color: '#d9dee3', transparent: true, opacity: 0.16 * (1 - geri / 5.5), depthWrite: false }));
      sp.position.copy(p); sp.scale.setScalar(0.5 + geri * 0.45); sahne.add(sp);
    }
  }

  // görünüşler
  const G = {
    // arkadan, sürücüden biraz yüksek: öndeki araç (stop), karşıdan gelen (far)
    ana: () => { const p = hat.nokta(9, 1.55), h = hat.nokta(70, 0.4); kamera.position.set(p.x, p.y + 1.45, p.z); kamera.lookAt(h.x, h.y + 0.6, h.z); kamera.fov = 52; },
    alcak: () => { const p = hat.nokta(16, 3.4), h = hat.nokta(32, 0.6); kamera.position.set(p.x, p.y + 0.62, p.z); kamera.lookAt(h.x, h.y + 0.55, h.z); kamera.fov = 50; },
    yan: () => { const p = hat.nokta(30, 5.4), h = hat.nokta(22, 0.5); kamera.position.set(p.x, p.y + 1.1, p.z); kamera.lookAt(h.x, h.y + 0.5, h.z); kamera.fov = 50; },
  };
  return {
    gorunus(ad = 'ana') {
      (G[ad] ?? G.ana)(); kamera.updateProjectionMatrix(); kamera.updateMatrixWorld();
      if (yagmur) yagmur.position.copy(kamera.position).setY(kamera.position.y - 6), yagmur.rotation.y = Math.atan2(kamera.getWorldDirection(new THREE.Vector3()).x, kamera.getWorldDirection(new THREE.Vector3()).z);
      const kp = kamera.position; gunes.target.position.set(kp.x, 0, kp.z + 25); gunes.position.copy(gunes.target.position).add(YAG ? new THREE.Vector3(-30, 80, 40) : new THREE.Vector3().setFromSphericalCoords(100, THREE.MathUtils.degToRad(54), THREE.MathUtils.degToRad(200)));
      yansimaKur();
    },
  };
}
