// Gökyüzü görünürlüğü (telefon): dar sokak, duvar dibi, saçak ve balkon altı gökten daha az ışık alır; eksilen mavi gök ışığının yerine
// çevredeki duvar ve yerden sıcak ışık yansır. Yalnız ortam ışığını çarpar, güneşe dokunmaz.
//   1. Çevre 200 m tepeden derinlik olarak çizilir (gölge haritasının çizim yolu; golge-hafif.js çağırır, ~18 m'de bir)
//   2. 128×128 haritaya iki yarıçapta (3 m ve 13 m) özetlenir: oradaki yapıların oranı ve oran × yüksekliği
//   3. Işık hesabında piksel başına tek okuma: yapı ne kadar geniş ve piksele göre ne kadar yüksekse o kadar az gök
// Güneşli cephe karşısındaki gölgeli duvara sıcak ışık yansıtır (aynı okumadan, sokak ne kadar darsa o kadar).
// Gece aynı haritanın üstüne sokak lambaları işlenir: duvar, araba ve insan da lambanın altında aydınlanır (gerçek ışık eklenmez).
// ?gokisigi=0 kapatır.
import * as THREE from './lib/three.module.js';

export const GOK_ISIGI = typeof location === 'undefined' || new URLSearchParams(location.search).get('gokisigi') !== '0';
const YARI = 100, BOY = 256, OZET = 128, UST = 150, ALT = 100; // m, nokta, nokta, tepe kamerasının yüksekliği ve altındaki pay (m)
const U = { uGokHarita: { value: null }, uGokM: { value: new THREE.Matrix4() }, uGokGuc: { value: 0 }, uLamba: { value: 0 }, uOrtam: { value: 1 }, uSek: { value: new THREE.Vector3() }, uSekYon: { value: new THREE.Vector2() } }; // bütün malzemelerde ortak; uGokHarita: solda gök, sağda lambalar (tek doku: yol malzemesi 16 doku sınırında)
const LAMBA_R = 23, LAMBA_GUC = 100; // m; 6 m'lik lambanın tam altında ~2,7, 9 m'lik refüj lambasından 10 m ötedeki duvarda ~0,5 birim aydınlanma

// Malzemeler kurulmadan önce bir kez. Dünya konumu güneş gölgesinin koordinatından geri alınır: yeni ara değişken yok.
export function gokParcasiKur() {
  const C = THREE.ShaderChunk, son = '#if defined( RE_IndirectDiffuse )';
  if (!C.lights_fragment_end.startsWith(son)) { console.warn('gök ışığı: three ışık parçası değişmiş'); return; }
  const kos = '#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0 && ( defined( STANDARD ) || defined( LAMBERT ) )';
  C.shadowmap_pars_fragment += `\n${kos}
    uniform sampler2D uGokHarita; uniform mat4 uGokM; uniform float uGokGuc; uniform float uLamba, uOrtam; uniform vec3 uSek; uniform vec2 uSekYon; vec3 gLamba = vec3(0.0); float gKarsi = 0.0; // gLamba: lambaya yön, gKarsi: karşıdaki yapıların payı
    vec3 lambaIsigi(vec3 n, vec3 g) { // haritada: r yakınlık, gb lambaya yatay uzaklık (±24 m), a lamba başının yüksekliği (±64 m)
      if (min(g.x, g.y) < 0.004 || max(g.x, g.y) > 0.996) return vec3(0.0); vec4 l = texture2D(uGokHarita, vec2(g.x * 0.5 + 0.5, g.y)); if (l.r < 0.01) return vec3(0.0);
      vec3 d = vec3((l.g - 0.5) * 48.0, (l.a - 0.5) * 128.0 - g.z, (l.b - 0.5) * 48.0); float k = dot(d, d) + 1.5; gLamba = d / sqrt(k);
      return vec3(1.0, 0.74, 0.44) * (uLamba * l.r * smoothstep(-0.6, 1.0, d.y) * clamp(dot(n, d) / sqrt(k) * 0.85 + 0.15, 0.0, 1.0) / k);
    }
    vec3 gokGorus(vec3 n, vec3 g) { // n: dünya yönü, g: haritadaki yer ve yükseklik
      vec2 e = abs(g.xy - 0.5); float k = clamp((0.49 - max(e.x, e.y)) * 8.0, 0.0, 1.0) * uGokGuc;
      if (k <= 0.0) return vec3(1.0);
      vec4 t = texture2D(uGokHarita, (g.xy + vec2(n.x, -n.z) * ${(4.5 / (2 * YARI)).toFixed(5)}) * vec2(0.5, 1.0)); // duvar kendi binasını değil önünü görsün
      float dar = clamp((t.y - g.z * t.x) / 2.5, 0.0, t.x), genis = clamp((t.w - g.z * t.z) / 13.0, 0.0, t.z);
      gKarsi = genis * k;
      return mix(vec3(1.0), vec3(0.34, 0.30, 0.26), k * (1.0 - (1.0 - 0.6 * dar) * (1.0 - 0.95 * genis)));
    }
  #endif\n`;
  C.lights_fragment_end = `${kos}
    { vec3 gN = (vec4(geometryNormal, 0.0) * viewMatrix).xyz, gY = (uGokM * vDirectionalShadowCoord[0]).xyz, gG = gokGorus(gN, gY) * uOrtam;
      #if defined( RE_IndirectDiffuse )
        irradiance *= gG; iblIrradiance *= gG; irradiance += uSek * gKarsi * (max(-dot(gN.xz, uSekYon), 0.0) + 0.25 * max(gN.y, 0.0));
        if (uLamba > 0.0) {
          vec3 gE = lambaIsigi(gN, gY); irradiance += gE;
          #ifdef STANDARD // lambanın ıslak yolda ve boyada parlaması
            float gNL = dot(gN, gLamba);
            if (material.roughness < 0.6 && gNL > 0.0 && gE.r > 0.01) {
              vec3 gV = (vec4(geometryViewDir, 0.0) * viewMatrix).xyz, gT = gLamba + gV, gH = gT / max(length(gT), 0.001); float gA = max(material.roughness * material.roughness, 0.05), gHN = clamp(dot(gN, gH), 0.0, 1.0), gP = gHN * gHN * (gA * gA - 1.0) + 1.0;
              reflectedLight.directSpecular += gE * (0.04 + 0.96 * pow(clamp(1.0 - dot(gV, gH), 0.0001, 1.0), 5.0)) * min(gA * gA / (PI * gP * gP) * 0.25, 12.0) * smoothstep(0.6, 0.45, material.roughness);
            }
          #endif
        }
      #endif
      #if defined( RE_IndirectSpecular )
        radiance *= mix(vec3(1.0), gG, 0.6);
      #endif
    }
  #endif\n` + C.lights_fragment_end;
  for (const ad of ['physical', 'standard', 'lambert']) Object.assign(THREE.ShaderLib[ad].uniforms, U);
  // three her malzemede uniform'ları kopyalar (çizim hedefinin dokusunu kopyalayamaz): bizimkiler kopyalanmaz, hepsi aynı nesneyi okur
  const ilk = THREE.UniformsUtils.clone;
  THREE.UniformsUtils.clone = (kaynak) => { if (!kaynak.uGokHarita) return ilk(kaynak); const kalan = { ...kaynak }; for (const ad in U) delete kalan[ad]; return Object.assign(ilk(kalan), U); };
}

export function gokIsigiKur(renderer) {
  const isik = new THREE.DirectionalLight(), S = isik.shadow, k = S.camera, m = new THREE.Vector3(), yeni = new THREE.Vector3(), T = new THREE.Matrix4(), A = new THREE.Matrix4();
  isik.castShadow = true; S.mapSize.set(BOY, BOY); S.bias = S.normalBias = 0; S.autoUpdate = false; S.needsUpdate = false; k.up.set(0, 0, -1);
  Object.assign(k, { left: -YARI, right: YARI, top: YARI, bottom: -YARI, near: 0, far: UST + ALT }); k.updateProjectionMatrix();
  const h = S.map = new THREE.WebGLRenderTarget(BOY, BOY, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  h.texture.name = 'gok_tepe_renk'; h.depthTexture = new THREE.DepthTexture(BOY, BOY, THREE.UnsignedShortType);
  Object.assign(h.depthTexture, { name: 'gok_tepe', format: THREE.DepthFormat, compareFunction: null, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const ozet = new THREE.WebGLRenderTarget(OZET * 2, OZET, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); ozet.texture.name = 'gok_ozet';
  const mal = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uD: { value: h.depthTexture } },
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vU; uniform highp sampler2D uD;
      vec2 oku(vec2 p) { float d = texture2D(uD, p).r; return d < 0.9995 ? vec2(1.0, ${UST.toFixed(1)} - d * ${(UST + ALT).toFixed(1)}) : vec2(0.0); }
      vec2 topla(float r) { vec2 s = vec2(0.0); for (int i = 0; i < 24; i++) { float f = float(i) + 0.5, a = f * 2.39996, q = sqrt(f / 24.0) * r; s += oku(vU + vec2(cos(a), sin(a)) * q); } return s / 24.0; }
      void main() { gl_FragColor = vec4(topla(${(3 / (2 * YARI)).toFixed(5)}), topla(${(13 / (2 * YARI)).toFixed(5)})); }` });
  const sahne = new THREE.Scene(), kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), dort = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mal); dort.frustumCulled = false; sahne.add(dort);
  // sokak lambaları: harita ortalanınca ya da liste değişince yeniden işlenir (gece)
  const N = OZET * OZET, top = new Float32Array(N * 5), bayt = new Uint8Array(N * 4), lamba = new THREE.DataTexture(bayt, OZET, OZET, THREE.RGBAFormat); lamba.minFilter = lamba.magFilter = THREE.LinearFilter; lamba.name = 'gok_lamba';
  const lambaMal = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uL: { value: lamba } }, vertexShader: mal.vertexShader, fragmentShader: 'varying vec2 vU; uniform sampler2D uL; void main() { gl_FragColor = texture2D(uL, vU); }' });
  const ozetCiz = (m, sag) => { // haritanın sol ya da sağ yarısı
    const eski = renderer.getRenderTarget(), sil = renderer.autoClear; dort.material = m; ozet.viewport.set(sag ? OZET : 0, 0, OZET, OZET); ozet.scissor.copy(ozet.viewport); ozet.scissorTest = true;
    renderer.autoClear = false; renderer.setRenderTarget(ozet); renderer.render(sahne, kam); renderer.setRenderTarget(eski); renderer.autoClear = sil;
  };
  const lambaIsle = (listeler) => {
    top.fill(0); const b = (2 * YARI) / OZET, r = Math.ceil(LAMBA_R / b);
    for (const L of listeler) for (const [x, y, z] of L) {
      const u = (x - m.x + YARI) / b - 0.5, v = (m.z - z + YARI) / b - 0.5; if (u < -r || v < -r || u > OZET + r || v > OZET + r) continue;
      for (let j = Math.max(0, Math.ceil(v - r)); j <= Math.min(OZET - 1, v + r); j++) for (let i = Math.max(0, Math.ceil(u - r)); i <= Math.min(OZET - 1, u + r); i++) {
        const dx = (u - i) * b, dz = (j - v) * b, d = dx * dx + dz * dz; if (d > LAMBA_R * LAMBA_R) continue;
        const w = 1 / (d + 9) ** 2, t = (j * OZET + i) * 5, s = 1 - d / (LAMBA_R * LAMBA_R); top[t] += w; top[t + 1] += w * dx; top[t + 2] += w * dz; top[t + 3] += w * (y - m.y); if (s > top[t + 4]) top[t + 4] = s;
      }
    }
    for (let t = 0; t < N; t++) { const w = top[t * 5], k = t * 4; if (!w) { bayt[k] = 0; bayt[k + 1] = bayt[k + 2] = bayt[k + 3] = 128; continue; } bayt[k] = 255 * Math.min(1, top[t * 5 + 4] * 1.6); bayt[k + 1] = 255 * (0.5 + top[t * 5 + 1] / w / 48); bayt[k + 2] = 255 * (0.5 + top[t * 5 + 2] / w / 48); bayt[k + 3] = 255 * Math.min(1, Math.max(0, 0.5 + top[t * 5 + 3] / w / 128)); }
    lamba.needsUpdate = true; ozetCiz(lambaMal, true);
  };
  let lambaSay = -1, lambaT = 0;
  let asama = 0; // 0 yok, 1 tepeden çizilecek, 2 özetlenecek
  U.uGokHarita.value = ozet.texture;
  return {
    isik, U, lambalar: null, // ornek.js bağlar: () => [[x, y (lamba başı), z], ...] listeleri (isik-havuzu.js)
    iste(x, y, z) { yeni.set(x, y, z); asama = 1; }, // y: oradaki yerin yüksekliği
    get cizilecek() { return asama === 1; },
    // çizimin içinde, güneş haritasının çizilmediği bir karede
    tepeden(ciz) { m.copy(yeni); isik.position.set(m.x, m.y + UST, m.z); isik.target.position.set(m.x, m.y, m.z); isik.updateMatrixWorld(); isik.target.updateMatrixWorld(); S.needsUpdate = true; ciz([isik]); asama = 2; },
    // çizimden önce, her karede. gunesM: güneş gölgesinin matrisi (dünya → harita)
    // gunesY: güneşin yüksekliği (sinüs). Alçak güneşte gökyüzünün payı artar (16°'de güneş 8, gök 12 bin lüks): gölgedeki sokak simsiyah kalmasın
    guncelle(gunesM, gece = 0, gunesY = 1, gunes = null, G = null, acik = 1) {
      if (gunes && G) { const y = Math.hypot(G.x, G.z) || 1, c = gunes.intensity * y * 0.24 * (1 - gece) * acik; U.uSek.value.set(gunes.color.r * c, gunes.color.g * c * 0.93, gunes.color.b * c * 0.82); U.uSekYon.value.set(G.x / y, G.z / y); } // cephelerin ~%45'i yansır, yarısı güneşte
      const a = Math.min(1, Math.max(0, (0.42 - gunesY) / 0.35)); U.uOrtam.value = 1 + 1.3 * a * a * (3 - 2 * a) * (1 - gece);
      const g = this.lambalar && U.uGokGuc.value ? Math.min(1, Math.max(0, (gece - 0.15) / 0.35)) : 0; U.uLamba.value = g * LAMBA_GUC;
      if (g > 0) { const t = performance.now(); if (t - lambaT > 1500 || lambaSay < 0) { lambaT = t; const L = this.lambalar(); let s = 0; for (const q of L) s += q.length; if (s !== lambaSay) { lambaSay = s; lambaIsle(L); } } }
      if (asama === 2) {
        ozetCiz(mal, false); asama = 0; U.uGokGuc.value = 1;
        const b = 1 / (2 * YARI); T.set(b, 0, 0, 0.5 - m.x * b, 0, 0, -b, 0.5 + m.z * b, 0, 1, 0, -m.y, 0, 0, 0, 1);
        this.esle(gunesM); lambaSay = -1; if (g > 0) { const L = this.lambalar(); lambaSay = 0; for (const q of L) lambaSay += q.length; lambaIsle(L); }
      }
    },
    esle(gunesM) { if (U.uGokGuc.value) U.uGokM.value.multiplyMatrices(T, A.copy(gunesM).invert()); },
  };
}
