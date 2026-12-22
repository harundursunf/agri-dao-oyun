// Ağaçlar (kasaba, köy, dere boyu): kavak, söğüt, sokak ağacı, meyve ağacı. İki kademe:
//  · Yakın: gerçek gövde, dal ve fotoğraf yapraklı dal kartları (agac-bicim.js + doku/agac_dal.webp); rüzgârda hafif sallanır.
//    Kameranın çevresindeki ağaçlar bir havuzdan çizilir (tür başına tek çizim), havuz kamera yürüdükçe yenilenir.
//  · Uzak: aynı ağacın yandan çekilmiş resmi (doku/agac_uzak.webp), kameraya dönen tek dörtgen: ağaç başına 2 üçgen, bütün liste tek çizim.
//  İki kademe YARIÇAP çevresinde noktalı geçişle birbirine karışır (gölgelendiricide, kamera uzaklığına göre).
// Mevsim uniform'la seçilir: yerde kar varsa yapraksız satır ve dal üstünde kar; gölgelendirici yeniden derlenmez.
// Köşe gölgesi geçişi (GTAO) saydamlığı bilmediği için ağaçları görmez: o geçişte ağların sayısı sıfırlanır (yoksa çevrelerinde soluk dikdörtgen çıkar).
import * as THREE from './lib/three.module.js';
import { agacGeometrisi, TURLER, UZAK, UZAK_PAY } from './agac-bicim.js';
import { doku } from './varlik.js';

const uKis = { value: 0 }, uZaman = globalThis.__agridaHavaU?.zaman ?? { value: 0 }, uDal = { value: null }, uUzak = { value: null };
const GECIS = 7, HAVUZ_PAY = 6; // m: noktalı geçişin eni; havuzun yarıçap payı
const NOKTA = 'float agNokta(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }';
const KAR = 'vec3(0.86, 0.90, 0.96)';
// ağaçtan ağaca ton farkı; doygunluk biraz kısık, sıcak güneş altında yaprak sarıya kaçmasın diye mavisi hafif yüksek
const RENK = 'mix(vec3(dot(agT.rgb, vec3(0.3, 0.59, 0.11))), agT.rgb, 0.84) * vec3(0.93, 0.97, 1.08) * vec3(1.0 + (vAgTon - 0.5) * 0.3, 1.0 + (vAgTon - 0.5) * 0.1, 1.0 - (vAgTon - 0.5) * 0.2) * (0.88 + 0.2 * fract(vAgTon * 7.3))';
let ORTAK = null;
function ortakKur(mobil) {
  if (ORTAK) return ORTAK;
  // dokular gelene dek tek noktalı saydam resim (ağaç görünmez); sonra yerine konur, gölgelendirici aynı kalır
  const bos = new THREE.DataTexture(new Uint8Array([90, 104, 60, 0]), 1, 1); bos.colorSpace = THREE.SRGBColorSpace; bos.needsUpdate = true;
  uDal.value = bos; uUzak.value = bos;
  const k = mobil ? '512/' : ''; // telefonda yarı boy (bellek)
  doku(k + 'agac_dal.webp', { tekrar: false }).then((t) => { if (t) uDal.value = t; }); doku(k + 'agac_uzak.webp', { tekrar: false }).then((t) => { if (t) uUzak.value = t; });
  const yakin = TURLER.map((_, tur) => { const g = agacGeometrisi(tur, { tohum: 1, ayrinti: mobil ? 0.45 : 1, ince: !mobil }); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 0.9); return g; });
  // uzak ağacın yeri: kameraya (gölge geçişinde ışığa) dönen dik dörtgen; kamera yukarıdaysa hafif geriye yatar
  const uzakYer = (golge) => `
    vec4 agKok = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec3 agGoz = normalize(cameraPosition - agKok.xyz - vec3(0.0, length(instanceMatrix[1].xyz) * 0.5, 0.0));
    vec3 agOn = normalize(vec3(agGoz.x, 0.0, agGoz.z) + vec3(1e-5, 0.0, 0.0)), agSag = vec3(agOn.z, 0.0, -agOn.x);
    float agYat = ${golge ? '0.0' : `clamp(asin(clamp(agGoz.y, -1.0, 1.0)), 0.0, 1.4) * 0.62`};
    vec3 agUst = vec3(0.0, cos(agYat), 0.0) - agOn * sin(agYat);`;
  const uzakVert = (s, renkli) => {
    s.uniforms.uKisAgac = uKis; s.uniforms.uAgUzak = uUzak;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 aHucre; attribute float aTon;\nuniform float uKisAgac; varying vec2 vAgUv; varying float vAgUz; varying float vAgTon; ${renkli ? 'varying vec3 vAgN;' : ''}`)
      .replace('#include <project_vertex>', `${uzakYer(!renkli)}
        vec4 mvPosition = viewMatrix * vec4(agKok.xyz + agSag * (position.x * length(instanceMatrix[0].xyz) * ${UZAK_PAY.toFixed(3)}) + agUst * (position.y * length(instanceMatrix[1].xyz)), 1.0);
        gl_Position = projectionMatrix * mvPosition;
        vAgUv = vec2(aHucre.x + aHucre.z * uv.x + step(0.5, uKisAgac) * 0.5, aHucre.y + aHucre.w * uv.y); vAgUz = distance(cameraPosition, agKok.xyz); vAgTon = aTon;
        ${renkli ? 'vAgN = (viewMatrix * vec4(agSag * (position.x * 1.7) + vec3(0.0, 1.0, 0.0) * (position.y * 1.5 - 0.35) + agOn * 0.55, 0.0)).xyz;' : ''}`);
  };
  const derinlik = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  derinlik.onBeforeCompile = (s) => { uzakVert(s, false); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uAgUzak; varying vec2 vAgUv;').replace('#include <alphatest_fragment>', 'if (texture2D(uAgUzak, vAgUv).a < 0.4) discard;'); };
  derinlik.customProgramCacheKey = () => 'agrida-agac-golge-v3';
  const uzakYap = (uR) => {
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      uzakVert(s, true); s.uniforms.uAgR = uR;
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uAgUzak; uniform float uAgR; uniform float uKisAgac; varying vec2 vAgUv; varying float vAgUz; varying float vAgTon; varying vec3 vAgN; ${NOKTA}`)
        .replace('#include <map_fragment>', `vec4 agT = texture2D(uAgUzak, vAgUv);
          vec2 agPx = fwidth(vAgUv) * vec2(2048.0, 1024.0); float agKat = max(0.0, log2(max(agPx.x, agPx.y))); // küçülen resimde ince dallar kaybolmasın
          if (agT.a * (1.0 + agKat * 0.22) < 0.42 || agNokta(gl_FragCoord.xy) > smoothstep(uAgR - ${GECIS.toFixed(1)}, uAgR, vAgUz)) discard;
          diffuseColor.rgb *= ${RENK};
          diffuseColor.rgb = mix(diffuseColor.rgb, ${KAR}, step(0.5, uKisAgac) * (0.30 + 0.12 * vAgN.y));`)
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vAgN); vec3 nonPerturbedNormal = normal;');
    };
    m.customProgramCacheKey = () => 'agrida-agac-uzak-v4'; return m;
  };
  const yakinYap = (uR) => {
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uKisAgac: uKis, uAgDal: uDal, uAgR: uR, uAgZaman: uZaman });
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aYap; attribute float aTon; uniform float uKisAgac; uniform float uAgZaman; varying vec2 vAgUv; varying float vAgYap; varying float vAgUz; varying float vAgTon; varying float vAgUst;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 agK = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float agF = agK.x * 0.13 + agK.z * 0.17;
          transformed.xz += vec2(sin(uAgZaman * 1.1 + agF), cos(uAgZaman * 0.9 + agF * 1.3)) * 0.012 * position.y * position.y; // gövde salınımı
          transformed += normal * (aYap * 0.006 * sin(uAgZaman * 3.1 + agF + position.x * 23.0 + position.y * 31.0)); // yaprak kıpırtısı
          vAgUv = vec2(uv.x, uv.y - aYap * 0.5 * step(0.5, uKisAgac)); vAgYap = aYap; vAgUz = distance(cameraPosition, agK); vAgTon = aTon; vAgUst = normal.y;`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform sampler2D uAgDal; uniform float uAgR; uniform float uKisAgac; varying vec2 vAgUv; varying float vAgYap; varying float vAgUz; varying float vAgTon; varying float vAgUst; ${NOKTA}`)
        .replace('#include <map_fragment>', `vec4 agT = texture2D(uAgDal, vAgUv);
          vec2 agPx = fwidth(vAgUv) * vec2(2048.0, 1024.0); float agKat = max(0.0, log2(max(agPx.x, agPx.y)));
          if (vAgYap > 0.5 && agT.a * (1.0 + agKat * 0.25) < 0.42) discard;
          if (agNokta(gl_FragCoord.xy) <= smoothstep(uAgR - ${GECIS.toFixed(1)}, uAgR, vAgUz)) discard;
          diffuseColor.rgb *= ${RENK};
          diffuseColor.rgb = mix(diffuseColor.rgb, ${KAR}, step(0.5, uKisAgac) * (vAgYap > 0.5 ? 0.30 : smoothstep(0.1, 0.65, vAgUst) * 0.85));`)
        // yaprak kartının iki yüzü de taç merkezinden dışarı bakan aynı normali alır (hacim ışığı; arkası kararmaz)
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); if (vAgYap < 0.5) normal *= gl_FrontFacing ? 1.0 : -1.0; vec3 nonPerturbedNormal = normal;');
    };
    m.customProgramCacheKey = () => 'agrida-agac-yakin-v3'; return m;
  };
  // telefonda güneş gölgesi kapalı: ağacın dibine yumuşak gölge lekesi (yalnız 90 m içinde)
  const leke = new THREE.MeshBasicMaterial({ color: '#1c1f1a', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  leke.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLk; varying float vLu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLk = position.xz * 2.0; vLu = 1.0 - smoothstep(60.0, 90.0, distance(cameraPosition, (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz)); if (vLu <= 0.0) transformed *= 0.0;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLk; varying float vLu;').replace('#include <map_fragment>', 'float lk = max(0.0, 1.0 - dot(vLk, vLk)); diffuseColor.a = vLu * 0.42 * lk * (0.55 + 0.45 * lk);');
  };
  leke.customProgramCacheKey = () => 'agrida-agac-leke-v1';
  const lekeGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  return (ORTAK = { yakin, derinlik, uzakYap, yakinYap, leke, lekeGeo });
}

const kesir = (v) => { const s = Math.sin(v) * 43758.5453; return s - Math.floor(s); };
const _m = new THREE.Matrix4(), _g = new THREE.Vector3();
// Köşe gölgesi geçişinde (MeshNormalMaterial) ağaçları atla
const aoAtla = (ag, once) => { ag.onBeforeRender = (r, s, kam, g, mal) => { if (mal?.isMeshNormalMaterial) { ag.userData.sakli = ag.count; ag.count = 0; return; } once?.(kam); }; ag.onAfterRender = () => { if (ag.userData.sakli !== undefined) { ag.count = ag.userData.sakli; ag.userData.sakli = undefined; } }; };

// liste: [{ x, y, z, tur (0 kavak, 1 söğüt, 2 sokak ağacı, 3 meyve), boy (m), en (isteğe bağlı, m), yon (rad) }] → InstancedMesh (uzak ağaçlar; yakın havuz çocuğu) ya da null
export function koyAgacKur(liste, { mobil = false, zemin = null } = {}) { // zemin: verilirse telefonda gölge lekesi eğime yatırılır
  if (!liste?.length || typeof document === 'undefined') return null;
  const o = ortakKur(mobil), R0 = mobil ? 34 : 70, SINIR = mobil ? 16 : 60, uR = { value: R0 }, n = liste.length;
  const geo = new THREE.BufferGeometry(), hucre = new Float32Array(n * 4), ton = new Float32Array(n), mat = new Float32Array(n * 16);
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1.02, 0, -0.5, 1.02, 0], 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const uzak = new THREE.InstancedMesh(geo, o.uzakYap(uR), n), q = new THREE.Quaternion(), yUp = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), adet = [0, 0, 0, 0];
  liste.forEach((a, i) => {
    const T = TURLER[a.tur], en = a.en ?? a.boy * (T.en / T.boy), r = kesir(a.x * 12.9898 + a.z * 78.233), H = UZAK[a.tur], c = H[Math.floor(r * H.length)]; adet[a.tur]++;
    uzak.setMatrixAt(i, _m.compose(p.set(a.x, a.y - 0.1, a.z), q.setFromAxisAngle(yUp, a.yon ?? 0), s.set(en, a.boy, en))); _m.toArray(mat, i * 16);
    hucre.set([c[0] / 2048, 1 - (c[1] + c[3]) / 1024, c[2] / 2048, c[3] / 1024], i * 4); ton[i] = r;
  });
  geo.setAttribute('aHucre', new THREE.InstancedBufferAttribute(hucre, 4)); geo.setAttribute('aTon', new THREE.InstancedBufferAttribute(ton, 1));
  uzak.boundingSphere = null; uzak.computeBoundingSphere(); uzak.boundingSphere.radius += 12; // dönen dörtgen payı
  uzak.name = 'koy_agac_kart'; uzak.castShadow = !mobil; uzak.receiveShadow = false; uzak.userData.agacKart = true; uzak.customDepthMaterial = o.derinlik;
  if (mobil && zemin) {
    const l = new THREE.InstancedMesh(o.lekeGeo, o.leke, n), nr = new THREE.Vector3();
    liste.forEach((a, i) => { const en = (a.en ?? a.boy * (TURLER[a.tur].en / TURLER[a.tur].boy)) * 1.15; nr.set(zemin.y(a.x - 1.5, a.z) - zemin.y(a.x + 1.5, a.z), 3, zemin.y(a.x, a.z - 1.5) - zemin.y(a.x, a.z + 1.5)).normalize(); l.setMatrixAt(i, _m.compose(p.set(a.x, a.y + 0.05, a.z), q.setFromUnitVectors(yUp, nr), s.set(en, 1, en))); });
    l.computeBoundingSphere(); l.name = 'agac_leke'; l.receiveShadow = l.castShadow = false; l.userData.paylasimli = true; aoAtla(l); uzak.add(l);
  }
  // yakın havuz
  const ym = o.yakinYap(uR), havuz = adet.map((k, tur) => {
    if (!k) return null; const g = new THREE.BufferGeometry(), kay = o.yakin[tur]; for (const ad in kay.attributes) g.setAttribute(ad, kay.attributes[ad]); g.setIndex(kay.index); // tamponlar ortak, örnek tonu kendinin
    const N = Math.min(k, SINIR), t = new THREE.InstancedBufferAttribute(new Float32Array(N), 1), a = new THREE.InstancedMesh(g, ym, N); g.setAttribute('aTon', t); a.count = 0; a.frustumCulled = false; a.name = 'agac_yakin_' + TURLER[tur].ad; a.castShadow = false; a.receiveShadow = false; a.userData.paylasimli = true;
    aoAtla(a); uzak.add(a); return { a, t, N };
  });
  let sonX = 1e9, sonZ = 1e9, bekleyen = null;
  const yenile = (kam) => {
    uKis.value = globalThis.__agridaHavaU?.kar.value > 0.35 ? 1 : 0;
    if (bekleyen) { havuz.forEach((h, t) => { if (h) h.a.count = bekleyen[t]; }); bekleyen = null; }
    _g.setFromMatrixPosition(kam.matrixWorld); if (Math.hypot(_g.x - sonX, _g.z - sonZ) < R0 * 0.05) return; sonX = _g.x; sonZ = _g.z;
    const L = [[], [], [], []], R2 = (R0 + HAVUZ_PAY) ** 2; for (let i = 0; i < n; i++) { const a = liste[i], d = (a.x - sonX) ** 2 + (a.z - sonZ) ** 2; if (d < R2) L[a.tur].push([d, i]); }
    let R = R0; bekleyen = [0, 0, 0, 0];
    L.forEach((l, t) => { const h = havuz[t]; if (!h) return; if (l.length > h.N) { l.sort((a, b) => a[0] - b[0]); R = Math.min(R, Math.sqrt(l[h.N][0]) - HAVUZ_PAY * 0.6); l.length = h.N; } }); uR.value = Math.max(GECIS + 1, R);
    L.forEach((l, t) => { const h = havuz[t]; if (!h) return; l.forEach(([, i], k) => { h.a.instanceMatrix.array.set(mat.subarray(i * 16, i * 16 + 16), k * 16); h.t.array[k] = ton[i]; }); if (l.length) { h.a.instanceMatrix.needsUpdate = true; h.t.needsUpdate = true; } bekleyen[t] = l.length; });
  };
  aoAtla(uzak, yenile); uzak.onBeforeShadow = () => { uKis.value = globalThis.__agridaHavaU?.kar.value > 0.35 ? 1 : 0; };
  return uzak;
}
