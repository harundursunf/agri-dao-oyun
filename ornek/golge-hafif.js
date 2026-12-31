// Telefonda güneş gölgesi (Redmi'de Ağrı Caddesi'nde kareye +3 ms; sahne.js'teki derinlik ön çizimi bunu fazlasıyla geri kazandırır).
// Gölge haritası her karede değil, oyuncu ~18 m ilerleyince, güneş 1° dönünce, kip değişince ya da 5 sn'de bir çizilir; piksel başına tek okuma.
// Haritaya yalnız DURAN şeyler girer (bina, ağaç, direk, park eden araç). Haritada kalsaydı arkada donmuş gölge bırakacak olanlar:
//   kullanılan araç ve oyuncu → haritada gizlenir, gölgeleri ayrı küçük bir örtüde ışın hesabıyla çizilir (araç: iki kutu, insan ve at: elipsoit)
//   öbürleri (hayvan, yürüyen karakter) → son yenilemeden beri yeri değiştiyse haritaya alınmaz; üç kez değiştiyse artık hiç alınmaz
// Hava kapalıyken gölge zayıflar. ?golge=0 kapatır (ışık da eski hâline döner).
import * as THREE from './lib/three.module.js';
import { GOK_ISIGI, gokIsigiKur, gokParcasiKur } from './gok-isigi.js';

export const GOLGE = typeof location === 'undefined' || new URLSearchParams(location.search).get('golge') !== '0';
export const HAFIF = { acik: false }; // dünya kurulmadan ornek.js açar; stiller/canli.js (ışık) ve koy-agac.js (ağaç lekesi) okur
const YARI = 70, ILERI = 30, BOY = 1024, UZAK = 500, PAY = 120, DOSEME = 16; // m, m, nokta, güneşin uzaklığı, ışık boyunca derinlik payı, yaprak deseninin tekrarı (nokta; harita bunun katıyla kayar, desen yerinde durur)

// Yakında gölgenin kenarı kare kare ya da bulanık değil, yaprak ucu gibi biter; uzakta (nokta başına ~1 harita noktası) ve duvarda hesaplanmaz (bina gölgesinin kenarı düz kalsın). gN: haritadaki yer (nokta), gE: ekran noktasının haritadaki eni
const YAPRAK_UST = 'float gYap = 1.0, gBoy = 1.0; // yüzeyin yukarı bakışı; güneşin yüksekliği (sinüs)\n    ', GOLGE_SOR = '( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', YUKARI = '( gBoy = dot( directLight.direction, viewMatrix[ 1 ].xyz ), gYap = dot( geometryNormal, viewMatrix[ 1 ].xyz ) ) > -2.0';
// Yalnız ağaç: gölgeyi düşüren şey yerden AGAC[0]–AGAC[1] m yukarıda olmalı. Araba, koli, insan alçakta kalır, bina yukarıya taşar; onların kenarı düz biter.
// yer: haritadaki yer ve derinlik (vec3), adim: bir harita noktası, sm: gölge kamerasının derinlik boyu (m; bilgisayarda ornek.js'teki 1–1500)
const AGAC = [2.5, 8.2]; // üst sınır: sokak lambasının başı (9,3 m) yaprak sayılmasın
const yaprakUcu = (g, gen, yum, yer, adim, sm) => `if (${g} > 0.02 && ${g} < 0.98 && gE < 0.9 && gYap > 0.75) {
        float gm = 1.0 / (${sm}.0 * max(gBoy, 0.12)); vec3 gA = ${yer} - vec3(0.0, 0.0, ${AGAC[0].toFixed(1)} * gm), gB = ${yer} - vec3(0.0, 0.0, ${AGAC[1].toFixed(1)} * gm); vec2 gd = vec2(1.6, 1.6) * ${adim}, gc = vec2(gd.x, -gd.y);
        float gYuk = min(min(texture(shadowMap, gA + vec3(gd, 0.0)), texture(shadowMap, gA - vec3(gd, 0.0))), min(texture(shadowMap, gA + vec3(gc, 0.0)), texture(shadowMap, gA - vec3(gc, 0.0))));
        float gUst = min(texture(shadowMap, gB + vec3(gd, 0.0)), texture(shadowMap, gB - vec3(gd, 0.0)));
        vec2 t = fract(gN / ${DOSEME}.0) * 6.2831853;
        float y = sin(9.0 * t.x + 1.9 * sin(5.0 * t.y)) * sin(8.0 * t.y + 1.9 * sin(6.0 * t.x)) + 0.5 * sin(17.0 * t.x + 11.0 * t.y) * sin(14.0 * t.y - 13.0 * t.x);
        ${g} = mix(smoothstep(-${yum}, ${yum}, ${g} - 0.5 - ${gen} * y), ${g}, max(smoothstep(0.35, 0.9, gE), max(gYuk, 1.0 - gUst))); }`;

// Malzemeler kurulmadan önce bir kez (telefon). Işık parçası: güneş almayan pikselde boşa yapılan parlama hesabı atlanır, görüntü aynıdır.
export function parcalariKur() {
  const C = THREE.ShaderChunk;
  if (GOLGE) {
    const p = C.shadowmap_pars_fragment, a = p.indexOf('float getShadow( sampler2DShadow'), b = p.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a);
    if (a < 0 || b < 0) console.warn('hafif gölge: three gölge parçası değişmiş');
    else C.shadowmap_pars_fragment = p.slice(0, a) + YAPRAK_UST + `float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
      vec2 gN = shadowCoord.xy * ${BOY}.0; float gE = fwidth(gN.x) + fwidth(gN.y);
      vec2 e = abs(shadowCoord.xy - 0.5); float k = (0.495 - max(e.x, e.y)) * 13.0; // haritanın kenarında söner
      if (k <= 0.0) return 1.0; k = min(k, 1.0) * shadowIntensity;
      float g = texture(shadowMap, vec3(shadowCoord.xy, shadowCoord.z + shadowBias));
      ${yaprakUcu('g', 0.36, 0.2, 'vec3(shadowCoord.xy, shadowCoord.z + shadowBias)', 'vec2(' + (1 / BOY).toFixed(7) + ')', 2 * PAY)}
      return 1.0 - k + k * g; }
    ` + p.slice(b);
  }
  if (GOLGE && GOK_ISIGI) gokParcasiKur();
  // yalnız kosinüsle çarpılan malzemeler (standart, lambert); vernikli boyanın ayrı normali var, dokunulmaz
  const kos = '#if ( defined( STANDARD ) || defined( LAMBERT ) ) && ! defined( USE_CLEARCOAT ) && ! defined( USE_SHEEN )', cag = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  let f = C.lights_fragment_begin; if (!f.includes(cag)) { console.warn('hafif gölge: three ışık parçası değişmiş'); return; }
  f = f.replaceAll(cag, `${kos}\n if ( dot( geometryNormal, directLight.direction ) > 0.0 && directLight.color.r + directLight.color.g + directLight.color.b > 0.0 )\n#endif\n { ${cag} }`);
  C.lights_fragment_begin = f.replaceAll(GOLGE_SOR, `( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 && ${YUKARI} ) ? getShadow( directionalShadowMap`);
}

// Güneşe giden ışın cismin içinden geçiyor mu; q, uD cismin kendi ekseninde. uG: yarım en, yarım boy, yükseklik. uT: üst kutu (en oranı, arka, ön)
const ORTAK = `varying vec3 vQ, vS; varying float vR; uniform vec3 uD, uG, uT; uniform float uK, uE; uniform highp sampler2DShadow uS;
  float kutu(vec3 q, vec3 a, vec3 b) {
    vec3 i = 1.0 / uD, t0 = (a - q) * i, t1 = (b - q) * i, mn = min(t0, t1), mx = max(t0, t1);
    float gir = max(max(max(mn.x, mn.y), mn.z), 0.0), cik = min(min(mx.x, mx.y), mx.z);
    // Tampon ve tavan köşesini yuvarla. Güneş tepedeyken de kenarda kısa bir yarı gölge kalsın.
    vec2 p = q.xz + 0.5 * (gir + cik) * uD.xz;
    vec2 ic = min(p - a.xz, b.xz - p);
    float kenar = 0.19 - length(max(vec2(0.19) - ic, 0.0));
    return min(cik - gir, 3.0 * kenar);
  }
  float elips(vec3 q, vec3 m, vec3 r) { vec3 p = (q - m) / r, d = uD / r; float a = dot(d, d), b = dot(p, d), k = b * b - a * (dot(p, p) - 1.0); return k <= 0.0 || b > 0.0 ? 0.0 : 2.0 * sqrt(k) / a; }`;
// Trafik ve yayaların temas lekesi aynı çizimde güneş gölgesini de verir (arac-kalabalik.js, yaya-kalabalik.js): ek çizim yok
export const LEKE_U = { uGY: { value: new THREE.Vector3(0, 1, 0) }, uGGuc: { value: 0 }, uGS: { value: null }, uGSM: { value: null } };
export const LEKE_KOSE = 'uniform vec3 uGY; uniform mat4 uGSM; varying vec3 vGS; ';
export const LEKE_NOKTA = `uniform vec3 uGY; uniform float uGGuc; uniform highp sampler2DShadow uGS; varying vec3 vGS;
  float gKutu(vec3 q, vec3 d, vec3 a, vec3 b) { vec3 i = 1.0 / (d + step(abs(d), vec3(1e-4)) * 2e-4), t0 = (a - q) * i, t1 = (b - q) * i, mn = min(t0, t1), mx = max(t0, t1); return min(min(mx.x, mx.y), mx.z) - max(max(max(mn.x, mn.y), mn.z), 0.0); }
  float gElips(vec3 q, vec3 d, vec3 m, vec3 r) { vec3 p = (q - m) / r; d /= r; float a = dot(d, d), b = dot(p, d), k = b * b - a * (dot(p, p) - 1.0); return k <= 0.0 || b > 0.0 ? 0.0 : 2.0 * sqrt(k) / a; }
  float gGunes() { vec2 e = abs(vGS.xy - 0.5); return uGGuc * (max(e.x, e.y) < 0.49 ? texture(uGS, vec3(vGS.xy, vGS.z - 0.002)) : 1.0); } // zaten gölgedeyse iki kez koyulaşmasın
`;
const BOL = 5; // örtünün bölmesi: zemine oturur

function golgeOrtusu(sahne, S, doku, ad) {
  const U = { uM: { value: new THREE.Matrix4() }, uD: { value: new THREE.Vector3(0, 1, 0) }, uG: { value: new THREE.Vector3(0.8, 2.05, 1.38) }, uT: { value: new THREE.Vector3(0.8, 0.55, 0.42) }, uO: { value: new THREE.Vector3() }, uS: { value: doku }, uSM: { value: S.matrix }, uK: { value: 0.7 }, uE: { value: 0 } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: U,
    vertexShader: 'uniform mat4 uM, uSM; uniform vec3 uO; varying vec3 vQ, vS; varying float vR; void main() { vec4 w = vec4(position, 1.0); vQ = (uM * w).xyz; vS = (uSM * w).xyz; vR = length(w.xz - uO.xy) / uO.z; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: ORTAK + `
      void main() {
        float L = uE > 0.5 ? elips(vQ, vec3(0.0, uG.z * 0.5, 0.0), vec3(uG.x, uG.z * 0.5, uG.y))
          : max(kutu(vQ, vec3(-uG.x, 0.2, -uG.y), vec3(uG.x, uG.z * 0.6, uG.y)), kutu(vQ, vec3(-uG.x * uT.x, uG.z * 0.55, -uG.y * uT.y), vec3(uG.x * uT.x, uG.z, uG.y * uT.z)));
        // Teker hizasındaki temas karaltısı kapalı havada ve bina gölgesinde de aracı yola oturtur.
        vec2 pay = abs(vQ.xz) / uG.xy;
        float temas = uE > 0.5 ? 0.0 : (1.0 - smoothstep(0.68, 1.10, max(pay.x, pay.y))) * 0.38;
        if (L <= 0.0 && temas <= 0.0) discard;
        vec2 e = abs(vS.xy - 0.5); float s = max(e.x, e.y) < 0.49 ? texture(uS, vec3(vS.xy, vS.z - 0.002)) : 1.0; // zaten gölgedeyse iki kez koyulaşmasın
        gl_FragColor = vec4(0.02, 0.028, 0.045, max(temas, smoothstep(0.0, uE > 0.5 ? 0.16 : 0.43, L) * uK * s) * (1.0 - smoothstep(0.8, 1.0, vR)));
        #include <colorspace_fragment>
      }` });
  m.userData.outlineParameters = { visible: false };
  const geo = new THREE.PlaneGeometry(1, 1, BOL, BOL), ag = new THREE.Mesh(geo, m), P = geo.attributes.position, A = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Vector3(), bir = new THREE.Vector3(1, 1, 1), don = new THREE.Euler(0, 0, 0, 'XYZ');
  ag.name = ad; ag.renderOrder = 2; ag.frustumCulled = false; ag.visible = false; ag.matrixAutoUpdate = false; sahne.add(ag);
  let ox = 1e9, oz = 1e9, oR = 0, oGx = 0, oGz = 0;
  return { ag, U,
    // y: cismin tabanı; egim, yatis: aracın yere göre eğikliği
    goster(x, y, z, yon, egim, yatis, GUNES, guc, zemin) {
      const G = U.uG.value, uz = Math.min(G.z > 2.1 ? 13 : 9, (G.z / Math.max(0.1, GUNES.y)) * Math.hypot(GUNES.x, GUNES.z)), h = Math.hypot(GUNES.x, GUNES.z) || 1, gx = -GUNES.x / h, gz = -GUNES.z / h;
      const R = Math.hypot(G.x, G.y) + uz * 0.5 + 0.4, cx = x + gx * uz * 0.5, cz = z + gz * uz * 0.5;
      A.compose(c.set(x, y, z), q.setFromEuler(don.set(-egim, yon, yatis)), bir).invert(); U.uM.value.copy(A); U.uD.value.copy(GUNES).transformDirection(A);
      for (const k of ['x', 'y', 'z']) if (Math.abs(U.uD.value[k]) < 1e-4) U.uD.value[k] = 1e-4;
      U.uO.value.set(cx, cz, R * 1.25); U.uK.value = guc; ag.visible = guc > 0.03;
      if (Math.hypot(cx - ox, cz - oz) < 0.8 && Math.abs(R - oR) < 0.4 && Math.hypot(gx - oGx, gz - oGz) < 0.1) return; // örtü 1 m paylı: yer her karede örneklenmez
      ox = cx; oz = cz; oR = R; oGx = gx; oGz = gz; const Y = R + 1; let i = 0;
      for (let b = 0; b <= BOL; b++) for (let a = 0; a <= BOL; a++, i++) { const px = cx + (a / BOL - 0.5) * 2 * Y, pz = cz + (b / BOL - 0.5) * 2 * Y; P.setXYZ(i, px, Math.max(zemin.gorunurY?.(px, pz) ?? (zemin.yuzeyY ?? zemin.y)(px, pz), zemin.y(px, pz)) + 0.1, pz); }
      P.needsUpdate = true;
    } };
}

export function golgeKur({ renderer, sahne, gunes, GUNES, zemin }) {
  const S = gunes.shadow, k = S.camera, SM = renderer.shadowMap, say = { yenile: 0, atlanan: 0 };
  Object.assign(k, { left: -YARI, right: YARI, top: YARI, bottom: -YARI, near: UZAK - PAY, far: UZAK + PAY }); k.updateProjectionMatrix();
  S.mapSize.set(BOY, BOY); S.normalBias = 0.06; S.bias = -0.0012; S.autoUpdate = false; S.needsUpdate = false;
  // 16 bit derinlik (240 m'de 4 mm), tek kanallı renk: 8 MB yerine 3 MB
  const h = S.map = new THREE.WebGLRenderTarget(BOY, BOY, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  h.texture.name = 'gunes_golge_renk'; h.depthTexture = new THREE.DepthTexture(BOY, BOY, THREE.UnsignedShortType);
  Object.assign(h.depthTexture, { name: 'gunes_golge', format: THREE.DepthFormat, compareFunction: THREE.LessEqualCompare, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });

  const gok = GOK_ISIGI ? gokIsigiKur(renderer) : null; // sokak arası ve duvar dibi
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), c = new THREE.Vector3(), p0 = new THREE.Vector3(), t0 = new THREE.Vector3(), mrk = new THREE.Vector3(1e9, 0, 0), sonG = new THREE.Vector3(), hed = new THREE.Vector3();
  const ilk = S.updateMatrices.bind(S);
  S.updateMatrices = (isik, kam) => { // harita noktasına oturt: yenilenince gölge kenarı oynamasın
    p0.copy(isik.position); t0.copy(isik.target.position); Z.copy(sonG).normalize(); X.crossVectors(isik.up, Z).normalize(); Y.crossVectors(Z, X); const b = (2 * YARI * DOSEME) / BOY;
    c.set(0, 0, 0).addScaledVector(X, Math.round(mrk.dot(X) / b) * b).addScaledVector(Y, Math.round(mrk.dot(Y) / b) * b).addScaledVector(Z, mrk.dot(Z));
    isik.target.position.copy(c); isik.position.copy(c).addScaledVector(Z, UZAK); isik.updateMatrixWorld(); isik.target.updateMatrixWorld(); ilk(isik, kam);
    isik.position.copy(p0); isik.target.position.copy(t0); isik.updateMatrixWorld(); isik.target.updateMatrixWorld(); gok?.esle(S.matrix);
  };

  // Haritanın çizimi: yer değiştirenler o yenilemede dışarıda. Dondurulmuş kümelere (ornek.js dondur) bakılmaz, onlar durur.
  const yerler = new WeakMap(), kapali = [], sakla = []; const ilkCiz = SM.render;
  const tara = (o) => {
    for (const q of o.children) {
      if (!q.visible) continue;
      if (q.castShadow && q.matrixAutoUpdate && !q.isInstancedMesh && !q.isBatchedMesh) {
        const e = q.matrixWorld.elements, y = yerler.get(q);
        if (!y) yerler.set(q, [e[12], e[13], e[14], e[0], e[2], 0]);
        else { const d = Math.abs(y[0] - e[12]) + Math.abs(y[1] - e[13]) + Math.abs(y[2] - e[14]) + Math.abs(y[3] - e[0]) + Math.abs(y[4] - e[2]); if (d > 0.03 || y[5] > 2) { if (d > 0.03) y[5]++; y[0] = e[12]; y[1] = e[13]; y[2] = e[14]; y[3] = e[0]; y[4] = e[2]; q.castShadow = false; kapali.push(q); } }
      }
      if (q.children.length && (q.matrixAutoUpdate || o !== sahne)) tara(q);
    }
  };
  const haritaCiz = (isiklar, kam) => {
    for (const g of sakla) g.userData._gg = g.visible, g.visible = false;
    tara(sahne); say.atlanan = kapali.length;
    try { ilkCiz.call(SM, isiklar, sahne, kam); } finally { for (const q of kapali) q.castShadow = true; kapali.length = 0; for (const g of sakla) g.visible = g.userData._gg; }
  };
  SM.render = (isiklar, s, kam) => {
    if (s !== sahne) return ilkCiz.call(SM, isiklar, s, kam);
    if (SM.autoUpdate === false && SM.needsUpdate === false) return;
    if (S.needsUpdate) { haritaCiz(isiklar, kam); say.yenile++; } // güneşten başka gölge düşüren ışık yok
    else if (gok?.cizilecek) gok.tepeden((L) => haritaCiz(L, kam)); // güneş haritasından sonraki kare
  };

  const arac = golgeOrtusu(sahne, S, h.depthTexture, 'arac_gunes_golgesi'), kisi = golgeOrtusu(sahne, S, h.depthTexture, 'kisi_gunes_golgesi'); kisi.U.uE.value = 1;
  // aracın kendi ekseninde yarım eni, yarım boyu, yüksekliği: gövde ağları (ad: ..._boya, ..._tavan), yoksa bütün dolu ağlar
  const kutu = new THREE.Box3(), b3 = new THREE.Box3(), ters = new THREE.Matrix4(), w = new THREE.Matrix4(); let anahtar = '';
  const olculer = (grup) => {
    grup.updateWorldMatrix(true, true); ters.copy(grup.matrixWorld).invert();
    for (const gecis of [0, 1]) {
      kutu.makeEmpty();
      grup.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || !o.geometry?.attributes.position || (gecis ? o.material?.transparent || !o.visible : !/_(boya|tavan)$/.test(o.name))) return; o.geometry.boundingBox ?? o.geometry.computeBoundingBox(); kutu.union(b3.copy(o.geometry.boundingBox).applyMatrix4(w.multiplyMatrices(ters, o.matrixWorld))); });
      if (!kutu.isEmpty()) break;
    }
    const G = arac.U.uG.value, sin = (v, a, b) => Math.min(b, Math.max(a, v));
    if (kutu.isEmpty()) G.set(0.8, 2.05, 1.38); else G.set(sin(Math.min(-kutu.min.x, kutu.max.x) - 0.06, 0.28, 1.3), sin((kutu.max.z - kutu.min.z) / 2, 0.8, 7), sin(kutu.max.y, 0.9, 3.8));
    arac.U.uT.value.set(...(G.z > 2.05 || G.x < 0.5 ? [1, 1, 1] : [0.8, 0.55, 0.42])); // yüksek araç ve motosiklet tek kutu
  };

  LEKE_U.uGY.value = GUNES; LEKE_U.uGS.value = h.depthTexture; LEKE_U.uGSM.value = S.matrix;
  let kip = null, sonT = 0, at = null;
  return {
    say, arac, kisi, S, gok,
    // Çizimden önce her karede. ctx yoksa (fotoğraf kipi) yalnız harita, güneşin baktığı yerde
    guncelle(ctx, surus, araba, gece = 0) {
      const t = performance.now(), o = gunes.target.position; hed.copy(o);
      const ad = ctx?.kip?.aktifAd ?? null, dort = ad === 'arazi' ? ctx.arazi : null, su = dort ? dort.surus : ad === 'arac' ? surus : null, grup = dort ? dort.model?.grup : araba?.grup;
      if (su && Math.hypot(su.x - o.x, su.z - o.z) < 3) { hed.x += Math.sin(su.yon) * ILERI; hed.z += Math.cos(su.yon) * ILERI; }
      sakla.length = 0; if (su && grup) sakla.push(grup); else if (ad === 'yaya' && ctx.yaya?.karakter?.grup) sakla.push(ctx.yaya.karakter.grup); else if (ad === 'binek' && (at ??= sahne.getObjectByName('dag_binekler'))) sakla.push(at);
      if (hed.distanceToSquared(mrk) > 18 * 18 || sonG.dot(GUNES) < 0.99985 || ad !== kip || t - sonT > 5000) { mrk.copy(hed); sonG.copy(GUNES); sonT = t; kip = ad; S.needsUpdate = true; gok?.iste(hed.x, hed.y, hed.z); }
      const hv = sahne.userData.hava, acik = 1 - 0.8 * Math.min(1, hv?.kapali ?? 0); S.intensity = acik; gok?.guncelle(S.matrix, gece, GUNES.y, gunes, GUNES, acik); // bulut altında gölge belirsiz
      const D = gunes.intensity * Math.max(0, GUNES.y), guc = GUNES.y > 0.05 ? (0.82 * D * acik) / (D + 6 * (sahne.environmentIntensity ?? 0) + 2 * hemi(sahne) + 1e-3) : 0;
      LEKE_U.uGGuc.value = guc;
      if (su && grup?.visible) {
        const an = grup.uuid + grup.children.length + (araba?.tur ?? ''); if (an !== anahtar) { anahtar = an; olculer(grup); grup.traverse((q) => { if (q.isMesh && q.castShadow) for (const m of [q.material].flat()) if (m.side === THREE.FrontSide) m.shadowSide = THREE.FrontSide; }); } // araba kabuğunun altı açık: three.js'in arka yüzle çizdiği gölgede çatı eksik kalırdı
        arac.goster(su.x, su.y, su.z, su.yon, su.egim ?? 0, su.yatis ?? 0, GUNES, guc, zemin);
      } else arac.ag.visible = false;
      if (ad === 'yaya' || ad === 'binek') { const y = ctx.kip.konum(); kisi.U.uG.value.set(...(ad === 'yaya' ? [0.23, 0.17, 1.75] : [0.34, 1.1, 2.1])); kisi.goster(y.x, y.y, y.z, y.yon, 0, 0, GUNES, guc * 0.9, zemin); } else kisi.ag.visible = false;
    },
  };
}
// Bilgisayar: gölge her karede tam çizilir; burada yalnız alanı daralır (140 → 80 m, bakılan yöne kayık: gölge keskin ve cisme bitişik),
// harita noktasına oturur (sürerken kenar titremez) ve telefondaki gök, seken ışık, lamba ışığı (gok-isigi.js) eklenir.
export const pcParcalariKur = () => { // bilgisayarda harita iki kat ince (8 cm): beş okuma kalır ama ekrana bağlı kumlanma yok, kenarı yaprak ucu gibi biter
  if (GOLGE) {
    const C = THREE.ShaderChunk, p = C.shadowmap_pars_fragment, a = p.indexOf('float getShadow( sampler2DShadow'), b = p.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a), bas = 'float shadow = 1.0;', don = 'float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;', cap = 'vec2 radius = shadowRadius * texelSize;', son = 'return mix( 1.0, shadow, shadowIntensity );', q = p.slice(a, b);
    if (a < 0 || b < 0 || ![bas, don, cap, son].every((w) => q.includes(w))) console.warn('bilgisayar gölgesi: three gölge parçası değişmiş');
    else {
      C.lights_fragment_begin = C.lights_fragment_begin.replaceAll(GOLGE_SOR, `( directLight.visible && receiveShadow && ${YUKARI} ) ? getShadow( directionalShadowMap`);
      C.shadowmap_pars_fragment = p.slice(0, a) + YAPRAK_UST + q.replace(bas, bas + ' vec2 gN = shadowCoord.xy * shadowMapSize * 0.5; float gE = fwidth(gN.x) + fwidth(gN.y);').replace(don, 'float phi = 0.6;').replace(cap, 'vec2 radius = 0.6 * shadowRadius * texelSize;').replace(son, yaprakUcu('shadow', 0.24, 0.3, 'shadowCoord.xyz', '(vec2(1.0) / shadowMapSize)', 1499) + ' ' + son) + p.slice(b); }
  }
  if (GOLGE && GOK_ISIGI) gokParcasiKur(); };
export function golgeKurPc({ renderer, sahne, gunes, GUNES }) {
  const S = gunes.shadow, k = S.camera, SM = renderer.shadowMap, YAY = 80, ON = 45, IRAK = 500, gok = GOK_ISIGI ? gokIsigiKur(renderer) : null;
  Object.assign(k, { left: -YAY, right: YAY, top: YAY, bottom: -YAY }); k.updateProjectionMatrix(); S.normalBias = 0.08; S.bias = -0.0002; S.radius = 1.8;
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), c = new THREE.Vector3(), p0 = new THREE.Vector3(), t0 = new THREE.Vector3(), hed = new THREE.Vector3(), mrk = new THREE.Vector3(1e9, 0, 0), ilk = S.updateMatrices.bind(S), ilkCiz = SM.render;
  S.updateMatrices = (isik, kam) => {
    p0.copy(isik.position); t0.copy(isik.target.position); Z.copy(GUNES).normalize(); X.crossVectors(isik.up, Z).normalize(); Y.crossVectors(Z, X); const b = (4 * YAY * DOSEME) / S.mapSize.x;
    c.set(0, 0, 0).addScaledVector(X, Math.round(hed.dot(X) / b) * b).addScaledVector(Y, Math.round(hed.dot(Y) / b) * b).addScaledVector(Z, hed.dot(Z));
    isik.target.position.copy(c); isik.position.copy(c).addScaledVector(Z, IRAK); isik.updateMatrixWorld(); isik.target.updateMatrixWorld(); ilk(isik, kam);
    isik.position.copy(p0); isik.target.position.copy(t0); isik.updateMatrixWorld(); isik.target.updateMatrixWorld(); gok?.esle(S.matrix);
  };
  SM.render = (isiklar, s, kam) => { ilkCiz.call(SM, isiklar, s, kam); if (s === sahne && gok?.cizilecek && SM.enabled) gok.tepeden((L) => ilkCiz.call(SM, L, s, kam)); };
  let sonT = 0;
  return { S, gok, pc: true,
    guncelle(ctx, surus, araba, gece = 0) {
      const o = gunes.target.position, ad = ctx?.kip?.aktifAd ?? null, su = ad === 'arazi' ? ctx.arazi?.surus : ad === 'arac' ? surus : null; hed.copy(o);
      if (su && Math.hypot(su.x - o.x, su.z - o.z) < 3) { hed.x += Math.sin(su.yon) * ON; hed.z += Math.cos(su.yon) * ON; }
      const t = performance.now(); if (hed.distanceToSquared(mrk) > 18 * 18 || t - sonT > 5000) { mrk.copy(hed); sonT = t; gok?.iste(hed.x, hed.y, hed.z); }
      const acik = 1 - 0.8 * Math.min(1, sahne.userData.hava?.kapali ?? 0); S.intensity = acik; gok?.guncelle(S.matrix, gece, GUNES.y, gunes, GUNES, acik);
    },
  };
}
let _hemi = null; const hemi = (sahne) => (_hemi ??= sahne.children.find((q) => q.isHemisphereLight))?.intensity ?? 0;
