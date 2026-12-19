// ÖRNEK: Doğubayazıt'ta tipik genel konut (belirli bir binanın kopyası değil). Üç katlı betonarme, sıvalı pastel cephe,
// sıva lekeleri ve pencere altı akıntıları, PVC pencereler ve panjur kutuları, mermer denizlikler, demir balkon korkulukları,
// düşük eğimli trapez saç çatı, oluk ve iniş boruları, soba boruları, çanak anten, çatıdan çıkan filiz demirler ve su deposu,
// taş kaplı subasman, bahçe duvarı ve demir kapı, beton basamaklar, kilit taşı kaldırım ve sokak. Gündüz / gece.
import * as THREE from 'three';
import { Sky } from '/lib/jsm/objects/Sky.js';
import { mergeGeometries } from '/lib/jsm/utils/BufferGeometryUtils.js';
import { sivaDokulari, parkeDokulari, mermerDoku, asfaltDokulari, cakilDokulari, fbm, rastgele, karma, tuvalDoku, dataDoku, normalDoku } from './dokular.js';

const GEN = 11, DER = 9, KAT = 2.9, SUB = 0.6, DOS = 0.22; // ev ölçüleri (m)
const KATLAR = [SUB, SUB + KAT, SUB + 2 * KAT], UST = SUB + 3 * KAT; // döşeme üstleri, çatı döşemesi üstü (9,3)
const SACAK = UST + 0.15, EGIM = Math.tan(THREE.MathUtils.degToRad(13)), MAHYA = SACAK + (DER / 2 + 0.55) * EGIM;

// geometri toplayıcı: malzeme anahtarına göre birleştirir (az çizim)
class Topla {
  constructor() { this.g = new Map(); }
  ekle(anah, geo, M = null) { if (M) geo.applyMatrix4(M); geo = geo.index ? geo.toNonIndexed() : geo; for (const a of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'uv1', 'color'].includes(a)) geo.deleteAttribute(a); if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); if (!geo.attributes.normal) geo.computeVertexNormals(); (this.g.get(anah) ?? this.g.set(anah, []).get(anah)).push(geo); }
  meshler(malz, sahne, golge = true) {
    for (const [k, L] of this.g) {
      const ad = new Set(); for (const g of L) for (const a of Object.keys(g.attributes)) ad.add(a);
      for (const g of L) for (const a of ad) if (!g.attributes[a]) g.setAttribute(a, new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * (a === 'color' ? 3 : 2)).fill(a === 'color' ? 1 : 0), a === 'color' ? 3 : 2));
      const m = new THREE.Mesh(mergeGeometries(L), malz[k]); m.castShadow = golge && !String(k).startsWith('cam'); m.receiveShadow = true; m.name = 'ev_' + k; sahne.add(m);
    }
  }
}
const kutu = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

// cephe çerçeveleri: (u, v, d) → dünya; d dışa doğru
const CEPHE = {
  on: { W: GEN, O: new THREE.Vector3(-GEN / 2, 0, 0), U: new THREE.Vector3(1, 0, 0), N: new THREE.Vector3(0, 0, 1) },
  sag: { W: DER, O: new THREE.Vector3(GEN / 2, 0, 0), U: new THREE.Vector3(0, 0, -1), N: new THREE.Vector3(1, 0, 0) },
  sol: { W: DER, O: new THREE.Vector3(-GEN / 2, 0, -DER), U: new THREE.Vector3(0, 0, 1), N: new THREE.Vector3(-1, 0, 0) },
  arka: { W: GEN, O: new THREE.Vector3(GEN / 2, 0, -DER), U: new THREE.Vector3(-1, 0, 0), N: new THREE.Vector3(0, 0, -1) },
};
for (const c of Object.values(CEPHE)) c.M = new THREE.Matrix4().makeBasis(c.U, new THREE.Vector3(0, 1, 0), c.N).setPosition(c.O);

// pencere/kapı açıklıkları (u0, v0, u1, v1, tür)
function aciklar() {
  const A = { on: [], sag: [], sol: [], arka: [] };
  // ön: zemin kat kapı + 3 pencere; üst katlarda ortada balkon kapısı + pencere, yanlarda pencere
  A.on.push({ u0: 1.05, v0: SUB, u1: 2.15, v1: SUB + 2.2, tur: 'kapi' });
  for (const [u0, u1] of [[3.6, 4.8], [6.2, 7.4], [8.9, 10.3]]) A.on.push({ u0, v0: SUB + 0.9, u1, v1: SUB + 2.35, tur: 'pencere' });
  for (const k of [1, 2]) {
    const f = KATLAR[k];
    A.on.push({ u0: 0.9, v0: f + 0.9, u1: 2.1, v1: f + 2.35, tur: 'pencere' });
    A.on.push({ u0: 3.75, v0: f, u1: 4.7, v1: f + 2.25, tur: 'balkonKapi' });
    A.on.push({ u0: 5.1, v0: f + 0.9, u1: 6.9, v1: f + 2.35, tur: 'pencere' });
    A.on.push({ u0: 8.9, v0: f + 0.9, u1: 10.3, v1: f + 2.35, tur: 'pencere' });
  }
  for (const f of KATLAR) {
    A.sag.push({ u0: 1.4, v0: f + 0.9, u1: 2.6, v1: f + 2.35, tur: 'pencere' });
    A.sag.push({ u0: 4.8, v0: f + 1.6, u1: 5.4, v1: f + 2.3, tur: 'banyo' });
    A.sag.push({ u0: 6.6, v0: f + 0.9, u1: 7.8, v1: f + 2.35, tur: 'pencere' });
    A.sol.push({ u0: 5.8, v0: f + 0.9, u1: 7.0, v1: f + 2.35, tur: 'pencere' });
    A.arka.push({ u0: 2, v0: f + 0.9, u1: 3.2, v1: f + 2.35, tur: 'pencere' }, { u0: 7.6, v0: f + 0.9, u1: 8.8, v1: f + 2.35, tur: 'pencere' });
  }
  return A;
}

// cephe tuvali: pastel boya × sıva benekleri × kir (pencere altı akıntıları, döşeme bandı altı, zemin sıçraması, is)
function cepheTuvali(ad, W, H, renk, delikler, { isler = [], rnd }) {
  const ppm = 72, w = Math.round(W * ppm), h = Math.round(H * ppm);
  return tuvalDoku(w, h, (c) => {
    const Y = (v) => (H - v) * ppm, X = (u) => u * ppm;
    c.fillStyle = renk; c.fillRect(0, 0, w, h);
    // benek (tekrarlı gürültü deseni)
    const n = 256, f = fbm(n, [[8, 0.5], [32, 0.3], [128, 0.2]], 200 + ad.length), d = c.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const g = 228 + (f[i] - 0.5) * 70; d.data[i * 4] = g; d.data[i * 4 + 1] = g; d.data[i * 4 + 2] = g; d.data[i * 4 + 3] = 255; }
    const tc = document.createElement('canvas'); tc.width = tc.height = n; tc.getContext('2d').putImageData(d, 0, 0);
    c.globalCompositeOperation = 'multiply'; c.fillStyle = c.createPattern(tc, 'repeat'); c.fillRect(0, 0, w, h);
    // geniş ton farkı (güneşte solma, rötuş yamaları)
    for (let k = 0; k < 7; k++) { const x = rnd() * w, y = rnd() * h, rw = 60 + rnd() * 220, rh = 40 + rnd() * 160; c.fillStyle = `rgba(${215 + rnd() * 30},${210 + rnd() * 30},${200 + rnd() * 30},0.18)`; c.fillRect(x, y, rw, rh); }
    c.globalCompositeOperation = 'source-over';
    const akinti = (x, y, en, boy, a) => { const g = c.createLinearGradient(0, y, 0, y + boy); g.addColorStop(0, `rgba(70,62,52,${a})`); g.addColorStop(0.35, `rgba(70,62,52,${a * 0.55})`); g.addColorStop(1, 'rgba(70,62,52,0)'); c.fillStyle = g; c.fillRect(x - en / 2, y, en, boy); };
    // pencere altı akıntıları (denizlik uçlarından ve ortasından)
    for (const dl of delikler) {
      if (dl.tur === 'kapi' || dl.tur === 'balkonKapi') continue;
      const x0 = X(dl.u0 - 0.05), x1 = X(dl.u1 + 0.05), y = Y(dl.v0) + 4;
      akinti((x0 + x1) / 2, y, x1 - x0, ppm * 0.5, 0.12);
      for (const x of [x0 + 3, x1 - 3]) akinti(x, y, 5 + rnd() * 7, ppm * (0.9 + rnd() * 1.3), 0.32);
      for (let k = 0; k < 3; k++) akinti(x0 + rnd() * (x1 - x0), y, 2 + rnd() * 4, ppm * (0.4 + rnd() * 1.0), 0.2);
    }
    // döşeme bantları altı ve saçak altı ince izler
    for (const f of [KATLAR[1], KATLAR[2], UST]) for (let k = 0; k < W * 2.2; k++) akinti(rnd() * w, Y(f - DOS / 2) + 3, 1.5 + rnd() * 3, ppm * (0.2 + rnd() * 0.9), 0.14 + rnd() * 0.12);
    // zemin sıçraması (yağmur toprağı cepheye sıçratır)
    { const g = c.createLinearGradient(0, Y(0), 0, Y(1.1)); g.addColorStop(0, 'rgba(95,80,62,0.55)'); g.addColorStop(1, 'rgba(95,80,62,0)'); c.fillStyle = g; c.fillRect(0, Y(1.1), w, Y(0) - Y(1.1)); }
    // soba borusu çıkışı isi
    for (const [u, v] of isler) { const g = c.createRadialGradient(X(u), Y(v + 0.4), 2, X(u), Y(v + 0.4), ppm * 0.8); g.addColorStop(0, 'rgba(30,28,26,0.5)'); g.addColorStop(1, 'rgba(30,28,26,0)'); c.fillStyle = g; c.fillRect(X(u) - ppm, Y(v + 1.4), ppm * 2, ppm * 1.4); }
    // kılcal çatlaklar
    c.strokeStyle = 'rgba(80,72,64,0.35)'; c.lineWidth = 1;
    for (let k = 0; k < 9; k++) { let x = rnd() * w, y = rnd() * h; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 8; q++) { x += (rnd() - 0.5) * 14; y += 4 + rnd() * 8; c.lineTo(x, y); } c.stroke(); }
  });
}

// ---- fotoğraf dokulu kip (?foto): aynı ev, kodla üretilen dokular yerine CC0 fotoğraf dokular (ambientCG; ornek/varlik/doku,
// kaynaklar KAYNAKLAR.md). Dokular dünya koordinatında üç yönlü izdüşümle (uv'den bağımsız) uygulanır. 'detay': mevcut renk
// (cephe lekeleri, akıntılar, köşe renkleri) korunur, fotoğrafın tanesi üstüne biner; 'tam': renk fotoğraftan (tonla).
const FOTO = new URLSearchParams(location.search).has('foto');
const fotoYukle = (ad, renk) => new Promise((ok) => new THREE.TextureLoader().load(`/varlik/doku/${ad}.jpg`, (t) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = renk ? THREE.SRGBColorSpace : THREE.NoColorSpace; ok(t);
}, undefined, () => ok(null)));
const ortalama = (t) => { const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d'); g.drawImage(t.image, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; let r = 0, gg = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; } const s2l = (v) => Math.pow(v / 64 / 255, 2.2); return new THREE.Vector3(s2l(r), s2l(gg), s2l(b)); };
function ucYonlu(mat, { renk, normal = null, olcek = 1, ton = '#ffffff', kip = 'tam', guc = 1, nGuc = 1, kay = [0, 0] }) {
  const ort = ortalama(renk);
  if (normal) mat.normalMap = null;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { fR: { value: renk }, fN: { value: normal }, fOlcek: { value: olcek }, fTon: { value: new THREE.Color(ton) }, fOrt: { value: ort }, fGuc: { value: guc }, fNGuc: { value: nGuc }, fKay: { value: new THREE.Vector2(...kay) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFw; varying vec3 vFn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFw = (modelMatrix * vec4(transformed, 1.0)).xyz; vFn = normalize(mat3(modelMatrix) * objectNormal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vFw; varying vec3 vFn; uniform sampler2D fR; uniform sampler2D fN; uniform float fOlcek, fGuc, fNGuc; uniform vec3 fTon, fOrt; uniform vec2 fKay;
      vec3 fAg() { vec3 w = pow(abs(normalize(vFn)), vec3(4.0)); return w / (w.x + w.y + w.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 w = fAg(); vec2 uX = vFw.zy / fOlcek, uY = vFw.xz / fOlcek + fKay, uZ = vFw.xy / fOlcek;
        vec3 fc = texture2D(fR, uX).rgb * w.x + texture2D(fR, uY).rgb * w.y + texture2D(fR, uZ).rgb * w.z;
        ${kip === 'detay' ? 'diffuseColor.rgb *= mix(vec3(1.0), fc / max(fOrt, vec3(0.02)), fGuc);' : 'diffuseColor.rgb = mix(diffuseColor.rgb, fc * fTon, fGuc);'} }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${normal ? `{ vec3 w = fAg(), nW = normalize(vFn); vec2 uX = vFw.zy / fOlcek, uY = vFw.xz / fOlcek + fKay, uZ = vFw.xy / fOlcek;
        vec3 tX = texture2D(fN, uX).xyz * 2.0 - 1.0, tY = texture2D(fN, uY).xyz * 2.0 - 1.0, tZ = texture2D(fN, uZ).xyz * 2.0 - 1.0;
        tX.xy *= fNGuc; tY.xy *= fNGuc; tZ.xy *= fNGuc;
        tX = vec3(tX.xy + nW.zy, abs(tX.z) * nW.x); tY = vec3(tY.xy + nW.xz, abs(tY.z) * nW.y); tZ = vec3(tZ.xy + nW.xy, abs(tZ.z) * nW.z);
        vec3 nP = normalize(tX.zyx * w.x + tY.xzy * w.y + tZ.xyz * w.z);
        normal = normalize((viewMatrix * vec4(nP, 0.0)).xyz); }` : ''}`);
  };
  mat.customProgramCacheKey = () => 'foto-' + kip + (normal ? 'n' : '');
  mat.needsUpdate = true;
}
async function fotoKipi(sahne, malz) {
  const ad = ['bina_siva', 'bina_sac', 'bina_beton', 'kilit_tasi', 'tas_kaplama', 'asfalt', 'cakil', 'arsa_toprak'];
  const D = {}; await Promise.all(ad.map(async (a) => { D[a] = { r: await fotoYukle(a + '_renk', true), n: await fotoYukle(a + '_normal', false) }; }));
  if (!D.bina_siva.r) { console.warn('fotoğraf dokular yok'); return; }
  for (const [k, m] of Object.entries(malz)) {
    if (k.startsWith('cephe_')) ucYonlu(m, { renk: D.bina_siva.r, normal: D.bina_siva.n, olcek: 1.3, kip: 'detay', guc: 0.85, nGuc: 1.2 });
  }
  const u = (m, o) => { if (m) ucYonlu(m, o); };
  u(malz.bant, { renk: D.bina_siva.r, normal: D.bina_siva.n, olcek: 1.3, kip: 'detay', guc: 0.7 });
  u(malz.duvar, { renk: D.bina_siva.r, normal: D.bina_siva.n, olcek: 1.3, ton: '#e8dcc8', guc: 1 });
  u(malz.tas, { renk: D.tas_kaplama.r, normal: D.tas_kaplama.n, olcek: 1.1, ton: '#8a8580', nGuc: 1.3 });
  u(malz.beton, { renk: D.bina_beton.r, normal: D.bina_beton.n, olcek: 1.6, ton: '#d6d0c6' });
  u(malz.sac, { renk: D.bina_sac.r, olcek: 2.0, kip: 'detay', guc: 0.9, kay: [-0.05, 0] }); // vidalar nervür tepesinde (25 cm aralık)
  sahne.traverse((o) => {
    const f = o.userData?.foto; if (!f || !o.material) return;
    if (f === 'cakil') ucYonlu(o.material, { renk: D.cakil.r, normal: D.cakil.n, olcek: 1.4, ton: '#e6dccb' });
    if (f === 'toprak') ucYonlu(o.material, { renk: D.arsa_toprak.r, normal: D.arsa_toprak.n, olcek: 3.5, ton: '#d8cbb4' });
    if (f === 'kilit') ucYonlu(o.material, { renk: D.kilit_tasi.r, normal: D.kilit_tasi.n, olcek: 1.2, ton: '#cfc8bd', nGuc: 1.2 });
    if (f === 'asfalt') ucYonlu(o.material, { renk: D.asfalt.r, normal: D.asfalt.n, olcek: 3, ton: '#8a8a88' });
  });
}

export async function kur(o, { hal = 'gunduz' } = {}) {
  const { sahne, renderer, kamera } = o, GECE = hal === 'gece';
  const rnd = rastgele(7);
  const pm = new THREE.PMREMGenerator(renderer);

  // ---- ışık ve gök ----
  const gok = new Sky(); gok.scale.setScalar(450000);
  const u = gok.material.uniforms; u.turbidity.value = GECE ? 0.6 : 2.4; u.rayleigh.value = GECE ? 0.25 : 1.3; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
  const gunYon = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - (GECE ? -14 : 38)), THREE.MathUtils.degToRad(-52));
  u.sunPosition.value.copy(gunYon);
  const os = new THREE.Scene(); os.add(gok);
  if (GECE) {
    const yg = new THREE.BufferGeometry(), yp = [], ry = rastgele(77); for (let i = 0; i < 1800; i++) { const a = ry() * Math.PI * 2, e = Math.asin(0.08 + ry() * 0.92); yp.push(Math.cos(e) * Math.sin(a) * 900, Math.sin(e) * 900, Math.cos(e) * Math.cos(a) * 900); }
    yg.setAttribute('position', new THREE.Float32BufferAttribute(yp, 3)); sahne.add(new THREE.Points(yg, new THREE.PointsMaterial({ color: '#cfd8ff', size: 1.4, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 })));
  }
  if (GECE) { sahne.background = new THREE.Color('#0b1322'); const ge = new THREE.Scene(); ge.background = new THREE.Color('#1a2438'); sahne.environment = pm.fromScene(ge).texture; sahne.environmentIntensity = 0.25; }
  else { sahne.environment = pm.fromScene(os).texture; sahne.environmentIntensity = 0.1; sahne.add(gok); }
  sahne.fog = new THREE.FogExp2(GECE ? '#0b1322' : '#c9d6e2', GECE ? 0.004 : 0.0016);
  const hemi = new THREE.HemisphereLight(GECE ? '#3a4a6a' : '#cfe0ff', GECE ? '#151515' : '#8a7a62', GECE ? 0.25 : 0.25); sahne.add(hemi);
  const gunes = new THREE.DirectionalLight(GECE ? '#8fa6d8' : '#fff0d8', GECE ? 0.18 : 3.3);
  gunes.position.copy(GECE ? new THREE.Vector3(-0.4, 0.8, 0.5) : gunYon).multiplyScalar(60); gunes.castShadow = true; gunes.shadow.mapSize.set(4096, 4096);
  Object.assign(gunes.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 160 }); gunes.shadow.bias = -0.0003; gunes.shadow.normalBias = 0.025; gunes.shadow.camera.updateProjectionMatrix();
  sahne.add(gunes, gunes.target); gunes.target.position.set(0, 3, 2);
  renderer.toneMappingExposure = GECE ? 1.05 : 0.9;

  // ---- dokular ----
  const siva = sivaDokulari(512); for (const t of Object.values(siva)) { t.channel = 1; } // cephe: uv1 (1,4 m döşeme)
  const sivaK = sivaDokulari(256); // kutu parçaları: kendi uv'leri
  const malz = {
    taban: new THREE.MeshStandardMaterial({ color: '#d9d4c8', roughness: 0.95 }),
    pvc: new THREE.MeshStandardMaterial({ color: '#f2f2ee', roughness: 0.42 }),
    pvcGri: new THREE.MeshStandardMaterial({ color: '#cfd1cf', roughness: 0.5 }),
    demir: new THREE.MeshStandardMaterial({ color: '#2f3a36', roughness: 0.55, metalness: 0.55 }),
    pas: new THREE.MeshStandardMaterial({ color: '#6b3a22', roughness: 0.9, metalness: 0.3 }),
    galv: new THREE.MeshStandardMaterial({ color: '#b5b9bb', roughness: 0.38, metalness: 0.85 }),
    sac: new THREE.MeshStandardMaterial({ color: '#9c3a2b', roughness: 0.5, metalness: 0.45, vertexColors: true, side: THREE.DoubleSide }),
    beton: new THREE.MeshStandardMaterial({ color: '#b9b5ad', roughness: 0.92 }),
    mermer: new THREE.MeshStandardMaterial({ map: mermerDoku(256), roughness: 0.25 }),
    kapi: new THREE.MeshStandardMaterial({ color: '#5a4636', roughness: 0.45, metalness: 0.5 }),
    depo: new THREE.MeshStandardMaterial({ color: '#2d5f8a', roughness: 0.55 }),
    anten: new THREE.MeshStandardMaterial({ color: '#dcdcd8', roughness: 0.4, metalness: 0.2 }),
    saksi: new THREE.MeshStandardMaterial({ color: '#a4532f', roughness: 0.85 }),
    cicek: new THREE.MeshStandardMaterial({ color: '#d0233a', roughness: 0.7 }),
    yaprak: new THREE.MeshStandardMaterial({ color: '#3d6b2c', roughness: 0.8 }),
    plastik: new THREE.MeshStandardMaterial({ color: '#f4f4f0', roughness: 0.5 }),
    oluk: new THREE.MeshStandardMaterial({ color: '#8d8f8c', roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide }),
    cam: new THREE.MeshPhysicalMaterial({ color: '#90a4b4', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.32, envMapIntensity: 2.2, depthWrite: false }),
  };

  // ---- cepheler ----
  const A = aciklar(), top = new Topla();
  const RENK = { on: '#efd8b8', sag: '#efd8b8', sol: '#e9d2b2', arka: '#e9d2b2' }; // krem (pastel)
  const isler = { sag: [[4.0, KATLAR[0] + 2.2], [4.0, KATLAR[1] + 2.2], [4.0, KATLAR[2] + 2.2]] };
  for (const [ad, c] of Object.entries(CEPHE)) {
    const ust = ad === 'sag' || ad === 'sol' ? MAHYA - 0.05 : SACAK;
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(c.W, 0); sh.lineTo(c.W, SACAK); if (ad === 'sag' || ad === 'sol') sh.lineTo(c.W / 2, ust); sh.lineTo(0, SACAK); sh.closePath();
    for (const d of A[ad]) { const p = new THREE.Path(); p.moveTo(d.u0, d.v0); p.lineTo(d.u0, d.v1); p.lineTo(d.u1, d.v1); p.lineTo(d.u1, d.v0); p.closePath(); sh.holes.push(p); }
    const g = new THREE.ShapeGeometry(sh, 4), pos = g.attributes.position, uv = new Float32Array(pos.count * 2), uv1 = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) / c.W; uv[i * 2 + 1] = pos.getY(i) / ust; uv1[i * 2] = pos.getX(i) / 1.4; uv1[i * 2 + 1] = pos.getY(i) / 1.4; }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1, 2));
    const harita = cepheTuvali(ad, c.W, ust, RENK[ad], A[ad], { isler: isler[ad] ?? [], rnd });
    malz['cephe_' + ad] = new THREE.MeshStandardMaterial({ map: harita, normalMap: siva.normalMap, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.9 });
    g.applyMatrix4(c.M);
    const m = new THREE.Mesh(g, malz['cephe_' + ad]); m.castShadow = m.receiveShadow = true; sahne.add(m);
    // açıklık kenarları (iç yanak, 22 cm), denizlik, panjur kutusu, doğrama
    for (const d of A[ad]) {
      const w = d.u1 - d.u0, h = d.v1 - d.v0, cu = (d.u0 + d.u1) / 2;
      const yan = (x, y, z, sx, sy, sz) => top.ekle('taban', kutu(sx, sy, sz), new THREE.Matrix4().multiplyMatrices(c.M, T(x, y, z)));
      yan(d.u0 - 0.01, (d.v0 + d.v1) / 2, -0.11, 0.02, h, 0.22); yan(d.u1 + 0.01, (d.v0 + d.v1) / 2, -0.11, 0.02, h, 0.22); yan(cu, d.v1 + 0.01, -0.11, w + 0.04, 0.02, 0.22);
      if (d.tur !== 'kapi' && d.tur !== 'balkonKapi') {
        const den = kutu(w + 0.12, 0.035, 0.3); top.ekle('mermer', den, new THREE.Matrix4().multiplyMatrices(c.M, T(cu, d.v0 - 0.0175, -0.08)));
      }
      pencereKur(top, malz, c.M, d, ad, rnd, GECE);
    }
    // döşeme bantları (2 cm çıkıntı, açık boya) — açıklık kesmesin diye parça parça
    for (const f of [KATLAR[1], KATLAR[2], UST]) {
      const bant = kutu(c.W + 0.04, DOS, 0.03); top.ekle('bant', bant, new THREE.Matrix4().multiplyMatrices(c.M, T(c.W / 2, f - DOS / 2 + 0.02, 0.015)));
    }
    // subasman: taş kaplama bandı
    const sb = kutu(c.W + 0.08, SUB, 0.05); top.ekle('tas', sb, new THREE.Matrix4().multiplyMatrices(c.M, T(c.W / 2, SUB / 2, 0.025)));
  }
  malz.bant = new THREE.MeshStandardMaterial({ color: '#f6efe2', roughness: 0.85 });
  // taş kaplama dokusu (kesme bazalt/andezit, düzensiz derz)
  malz.tas = new THREE.MeshStandardMaterial({ map: tuvalDoku(1024, 64, (c, w, h) => { c.fillStyle = '#6b655e'; c.fillRect(0, 0, w, h); const r = rastgele(17); let x = 0; for (let s = 0; s < 2; s++) { x = s * 9; while (x < w) { const bw = 18 + r() * 30, y0 = s * 32 + 1, g = 70 + r() * 40; c.fillStyle = `rgb(${g + 8},${g + 2},${g - 4})`; c.fillRect(x + 1, y0, bw - 2, 30); x += bw; } } }), roughness: 0.85 });
  for (const t of [malz.tas.map]) { t.wrapS = THREE.RepeatWrapping; }

  // ---- balkonlar (ön, iki üst kat) ----
  for (const k of [1, 2]) {
    const f = KATLAR[k], bx0 = -GEN / 2 + 3.1, bx1 = -GEN / 2 + 7.4, bd = 1.3, bxc = (bx0 + bx1) / 2, bw = bx1 - bx0;
    top.ekle('beton', kutu(bw, 0.16, bd), T(bxc, f - 0.08, bd / 2));
    top.ekle('mermer', kutu(bw - 0.02, 0.02, bd - 0.02), T(bxc, f + 0.01, bd / 2));
    // korkuluk: üst ve alt lama, dikmeler, dikey çubuklar (ön ve iki yan)
    const kenar = [[bx0, bd, bx1, bd], [bx0, 0.02, bx0, bd], [bx1, 0.02, bx1, bd]];
    for (const [x0, z0, x1, z1] of kenar) {
      const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const R = (y, gg) => { gg.rotateY(-a); top.ekle('demir', gg, T(cx, f + y, cz)); };
      R(1.0, kutu(L, 0.04, 0.05)); R(0.12, kutu(L, 0.03, 0.03));
      for (let t = 0.06; t < L; t += 0.12) { const g = kutu(0.014, 0.86, 0.014); top.ekle('demir', g, T(x0 + (x1 - x0) * (t / L), f + 0.56, z0 + (z1 - z0) * (t / L))); }
    }
    // balkonda saksılar ve sandalye
    for (let q = 0; q < 3; q++) { const x = bx1 - 0.35 - q * 0.42, z = bd - 0.25; top.ekle('saksi', new THREE.CylinderGeometry(0.13, 0.1, 0.22, 12), T(x, f + 0.13, z)); for (let c2 = 0; c2 < 9; c2++) { const s = new THREE.IcosahedronGeometry(0.035 + rnd() * 0.03, 0); top.ekle(c2 < 5 ? 'cicek' : 'yaprak', s, T(x + (rnd() - 0.5) * 0.22, f + 0.3 + rnd() * 0.15, z + (rnd() - 0.5) * 0.22)); } }
    if (k === 1) { const sx = bx0 + 0.6; top.ekle('plastik', kutu(0.44, 0.04, 0.44), T(sx, f + 0.44, 0.5)); top.ekle('plastik', kutu(0.44, 0.45, 0.04), T(sx, f + 0.7, 0.28)); for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) top.ekle('plastik', kutu(0.03, 0.44, 0.03), T(sx + dx, f + 0.22, 0.5 + dz)); }
    // balkon korkuluğuna çanak anten (alt balkonda)
    if (k === 1) canakAnten(top, new THREE.Vector3(bx1 - 0.15, f + 1.15, bd - 0.05), -0.6);
  }
  // giriş saçağı ve basamaklar, kapı korkuluğu
  {
    const kx = -GEN / 2 + 1.6;
    top.ekle('beton', kutu(1.8, 0.12, 1.1), T(kx, SUB + 2.62, 0.55));
    for (let s = 0; s < 4; s++) top.ekle('beton', kutu(1.6, 0.15, 0.32 * (4 - s) + 0.2), T(kx, 0.075 + s * 0.15, (0.32 * (4 - s) + 0.2) / 2));
    for (let s = 0; s < 4; s++) top.ekle('mermer', kutu(1.62, 0.02, 0.3), T(kx, 0.16 + s * 0.15, 0.32 * (4 - s) + 0.05));
    const kr = kx + 0.85; for (let s = 0; s < 4; s++) top.ekle('demir', kutu(0.025, 0.9, 0.025), T(kr, 0.15 * s + 0.6, 0.32 * (4 - s) + 0.04));
    const tir = new THREE.CylinderGeometry(0.02, 0.02, 1.5, 8).rotateX(Math.PI / 2 - Math.atan2(0.6, 1.28)); top.ekle('demir', tir, T(kr, 0.95 + 0.3, 0.66));
    // kapı numarası levhası (mavi)
    const lev = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), new THREE.MeshStandardMaterial({ map: tuvalDoku(150, 100, (c, w, h) => { c.fillStyle = '#1f4d9a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#fff'; c.font = 'bold 46px sans-serif'; c.textAlign = 'center'; c.fillText('7', w / 2, h * 0.68); }), roughness: 0.4 }));
    lev.position.set(kx + 0.75, SUB + 2.1, 0.012); sahne.add(lev);
    // elektrik sayaç kutusu
    top.ekle('pvcGri', kutu(0.42, 0.55, 0.18), T(-GEN / 2 + 2.6, SUB + 1.4, 0.09));
  }

  // ---- çatı: düşük eğimli trapez saç (beşik), mahya kapağı, saçak, oluk ve iniş boruları ----
  {
    const TASMA = 0.55, X0 = -GEN / 2 - 0.4, X1 = GEN / 2 + 0.4, ADIM = 0.25;
    const prof = []; for (let x = X0; x < X1 - 1e-3; x += ADIM) prof.push([x, 0], [x + 0.08, 0], [x + 0.1, 0.035], [x + 0.15, 0.035], [x + 0.17, 0]); prof.push([X1, 0]);
    const egimAci = Math.atan(EGIM), L = (DER / 2 + TASMA) / Math.cos(egimAci);
    const r = rastgele(5);
    for (const yon of [1, -1]) {
      const P = [], C = [], I = [], n = prof.length, seg = 12;
      for (let j = 0; j <= seg; j++) {
        const t = j / seg, zz = yon * (-DER / 2 + 0) , zEv = yon > 0 ? TASMA : -DER - TASMA, zMah = -DER / 2;
        const z = zEv + (zMah - zEv) * t, y = SACAK - TASMA * EGIM + (MAHYA - (SACAK - TASMA * EGIM)) * t;
        for (const [x, h] of prof) { P.push(x, y + h * Math.cos(egimAci), z - yon * h * Math.sin(egimAci) * 0); const solgun = 0.85 + 0.15 * karma(Math.floor(x * 4), j, 9) - (j === 0 ? 0.12 : 0); C.push(solgun, solgun * (0.96 + 0.04 * r()), solgun); }
        if (j) for (let i = 0; i < n - 1; i++) { const a = (j - 1) * n + i, b = a + 1, c = j * n + i, d = c + 1; if (yon > 0) I.push(a, b, c, b, d, c); else I.push(a, c, b, b, c, d); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
      top.ekle('sac', g);
      // oluk (yarım boru) ve saçak tahtası
      const zO = yon > 0 ? TASMA + 0.06 : -DER - TASMA - 0.06, yO = SACAK - TASMA * EGIM - 0.06;
      const ol = new THREE.CylinderGeometry(0.07, 0.07, X1 - X0, 16, 1, true, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2); top.ekle('oluk', ol, T(0, yO, zO));
      top.ekle('beton', kutu(X1 - X0, 0.18, 0.03), T(0, SACAK - TASMA * EGIM - 0.06, yon > 0 ? TASMA - 0.02 : -DER - TASMA + 0.02));
      // iniş boruları (köşelerde)
      for (const xx of [X0 + 0.25, X1 - 0.25]) {
        const bz = yon > 0 ? 0.08 : -DER - 0.08;
        top.ekle('oluk', new THREE.CylinderGeometry(0.045, 0.045, yO - 0.3, 10), T(xx, (yO - 0.3) / 2 + 0.3, bz));
        const dirsek = new THREE.CylinderGeometry(0.045, 0.045, Math.abs(zO - bz) + 0.05, 10).rotateX(Math.PI / 2); top.ekle('oluk', dirsek, T(xx, yO - 0.05, (zO + bz) / 2));
        top.ekle('oluk', new THREE.CylinderGeometry(0.05, 0.05, 0.3, 10).rotateX(Math.PI / 2.6), T(xx, 0.2, bz + yon * 0.12));
      }
    }
    // mahya kapağı (ters V)
    const mk = new THREE.BufferGeometry(), mP = [], X = [X0, X1];
    for (const [x, xx] of [[X[0], X[1]]]) mP.push(x, MAHYA + 0.04, -DER / 2 + 0.2, xx, MAHYA + 0.04, -DER / 2 + 0.2, xx, MAHYA + 0.09, -DER / 2, x, MAHYA + 0.04, -DER / 2 + 0.2, xx, MAHYA + 0.09, -DER / 2, x, MAHYA + 0.09, -DER / 2,
      x, MAHYA + 0.09, -DER / 2, xx, MAHYA + 0.09, -DER / 2, xx, MAHYA + 0.04, -DER / 2 - 0.2, x, MAHYA + 0.09, -DER / 2, xx, MAHYA + 0.04, -DER / 2 - 0.2, x, MAHYA + 0.04, -DER / 2 - 0.2);
    mk.setAttribute('position', new THREE.Float32BufferAttribute(mP, 3)); mk.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(mP.length).fill(0.82), 3)); mk.computeVertexNormals(); top.ekle('sac', mk);
    // beşik uçları (alın sacı)
    for (const x of [X0, X1]) for (const yon of [1, -1]) {
      const z0 = yon > 0 ? TASMA : -DER - TASMA, y0 = SACAK - TASMA * EGIM, L2 = Math.hypot(DER / 2 + TASMA, MAHYA - y0);
      const al = kutu(0.03, 0.14, L2); al.rotateX(yon * Math.atan2(MAHYA - y0, DER / 2 + TASMA)); top.ekle('sac', al, T(x, (y0 + MAHYA) / 2 + 0.03, (z0 + -DER / 2) / 2));
    }
    // çatıyı taşıyan kısa duvar/dikmeler (saçak altında görünür)
  }
  // filiz demirleri (köşe ve ara kolonlar, çatı sacının içinden çıkar; paslı) ve etriye
  for (const [x, z] of [[-GEN / 2 + 0.15, -0.15], [GEN / 2 - 0.15, -0.15], [-GEN / 2 + 0.15, -DER + 0.15], [GEN / 2 - 0.15, -DER + 0.15], [0, -0.15], [0, -DER + 0.15]]) {
    const yz = SACAK + (Math.min(Math.abs(z), Math.abs(z + DER)) + 0.55) * EGIM - 0.55 * EGIM; // sacın o noktadaki yüksekliği
    const boy = Math.max(0.6, yz - UST + 0.55 + rnd() * 0.3);
    for (const [dx, dz] of [[-0.09, -0.09], [0.09, -0.09], [-0.09, 0.09], [0.09, 0.09]]) { const c = new THREE.CylinderGeometry(0.007, 0.007, boy, 5); c.rotateZ((rnd() - 0.5) * 0.08); top.ekle('pas', c, T(x + dx, UST + boy / 2, z + dz)); }
    top.ekle('pas', new THREE.TorusGeometry(0.13, 0.005, 4, 12).rotateX(Math.PI / 2), T(x, UST + boy - 0.25, z));
    top.ekle('beton', kutu(0.32, 0.1, 0.32), T(x, UST + 0.05, z)); // kolon başı
  }
  // su deposu (çelik ayak üstünde, çatıda) ve çatıya çanak anten
  {
    const dx = 2.2, dz = -DER / 2 + 0.9, ty = MAHYA - 0.25;
    for (const [ax, az] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) top.ekle('galv', kutu(0.05, 0.9, 0.05), T(dx + ax, ty + 0.3, dz + az));
    top.ekle('galv', kutu(1.0, 0.05, 1.0), T(dx, ty + 0.76, dz));
    top.ekle('depo', new THREE.CylinderGeometry(0.55, 0.58, 1.25, 28), T(dx, ty + 1.4, dz));
    top.ekle('depo', new THREE.CylinderGeometry(0.25, 0.25, 0.08, 20), T(dx, ty + 2.06, dz));
    top.ekle('galv', new THREE.CylinderGeometry(0.015, 0.015, 1.6, 6), T(dx + 0.5, ty + 0.4, dz + 0.3));
    canakAnten(top, new THREE.Vector3(-3.2, MAHYA + 0.9, -DER / 2 + 0.5), 0.4, true);
  }
  // soba boruları (sağ cephede, her kattan çıkıp saçak üstüne kadar; şapkalı)
  for (let k = 0; k < 3; k++) {
    const z = -4.0 - k * 0.22, y0 = KATLAR[k] + 2.2, x = GEN / 2 + 0.18, yUst = MAHYA + 0.9 - k * 0.05;
    top.ekle('galv', new THREE.CylinderGeometry(0.06, 0.06, 0.2, 12).rotateZ(Math.PI / 2), T(GEN / 2 + 0.08, y0, z));
    top.ekle('galv', new THREE.CylinderGeometry(0.06, 0.06, yUst - y0, 12), T(x, (y0 + yUst) / 2, z));
    for (let y = y0 + 1.2; y < UST; y += 1.6) top.ekle('demir', kutu(0.2, 0.02, 0.02), T(GEN / 2 + 0.09, y, z));
    top.ekle('galv', new THREE.ConeGeometry(0.16, 0.12, 14), T(x, yUst + 0.12, z));
    top.ekle('galv', new THREE.CylinderGeometry(0.012, 0.012, 0.1, 4), T(x + 0.08, yUst + 0.04, z));
  }

  // ---- bahçe, duvar, kapı, kaldırım, sokak ----
  const BAHCE = 4.2, KALD = BAHCE + 2.2;
  {
    // bahçe zemini (beton yol + toprak)
    top.ekle('beton', kutu(1.5, 0.06, BAHCE - 0.3), T(-GEN / 2 + 1.6, 0.03, BAHCE / 2 - 0.2));
    const cak = cakilDokulari(512); for (const t of Object.values(cak)) t.repeat.set(16 / 0.9, (BAHCE + DER + 2) / 0.9);
    const bz = new THREE.Mesh(new THREE.PlaneGeometry(16, BAHCE + DER + 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ ...cak, color: '#e0cfb2', roughness: 1 })); bz.userData.foto = 'cakil';
    bz.position.set(0, 0.005, (BAHCE - DER - 2) / 2); bz.receiveShadow = true; sahne.add(bz);
    const dis = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#a8977a', roughness: 1 })); dis.userData.foto = 'toprak';
    dis.position.set(0, -0.04, -150); dis.receiveShadow = true; sahne.add(dis);
    // bahçe duvarı (sıvalı briket, beton harpuşta) — kapı açıklığı solda
    const duvarRenk = new THREE.MeshStandardMaterial({ color: '#e3d8c6', roughness: 0.95 });
    malz.duvar = duvarRenk;
    const parca = (x0, x1, z) => { top.ekle('duvar', kutu(x1 - x0, 1.05, 0.2), T((x0 + x1) / 2, 0.525, z)); top.ekle('beton', kutu(x1 - x0 + 0.06, 0.07, 0.28), T((x0 + x1) / 2, 1.085, z)); };
    parca(-8, -4.75, BAHCE); parca(-2.45, 8, BAHCE);
    for (const x of [-4.6, -2.6]) { top.ekle('duvar', kutu(0.32, 1.5, 0.32), T(x, 0.75, BAHCE)); top.ekle('beton', kutu(0.4, 0.08, 0.4), T(x, 1.54, BAHCE)); }
    for (const x of [-8, 8]) { top.ekle('duvar', kutu(0.2, 1.05, BAHCE + 2), T(x, 0.525, BAHCE / 2 - 1)); }
    // demir kapı (iki kanat, dikey lamalar, ok uçlu, ortada süs)
    for (const [x0, x1] of [[-4.44, -3.61], [-3.59, -2.76]]) {
      top.ekle('demir', kutu(x1 - x0, 0.05, 0.04), T((x0 + x1) / 2, 1.3, BAHCE)); top.ekle('demir', kutu(x1 - x0, 0.05, 0.04), T((x0 + x1) / 2, 0.12, BAHCE)); top.ekle('demir', kutu(x1 - x0, 0.04, 0.04), T((x0 + x1) / 2, 0.75, BAHCE));
      for (let x = x0 + 0.05; x < x1; x += 0.11) { top.ekle('demir', kutu(0.018, 1.35, 0.018), T(x, 0.75, BAHCE)); top.ekle('demir', new THREE.ConeGeometry(0.025, 0.08, 4), T(x, 1.47, BAHCE)); }
      top.ekle('demir', kutu(x1 - x0 - 0.1, 0.3, 0.008), T((x0 + x1) / 2, 0.35, BAHCE));
    }
    // kaldırım (kilit taşı) ve bordür
    const pk = parkeDokulari(1024, 2); for (const t of Object.values(pk)) t.repeat.set(30 / 2, 2.2 / 2);
    const kal = new THREE.Mesh(kutu(30, 0.15, 2.2), new THREE.MeshStandardMaterial({ ...pk, roughness: 1 })); kal.userData.foto = 'kilit';
    kal.position.set(0, 0.075, BAHCE + 0.1 + 1.1); kal.receiveShadow = true; sahne.add(kal);
    top.ekle('beton', kutu(30, 0.2, 0.15), T(0, 0.06, KALD + 0.075));
    // sokak asfaltı (yamalı)
    const asf = asfaltDokulari(1024, 3); for (const t of Object.values(asf)) t.repeat.set(30 / 3, 9 / 3);
    const sok = new THREE.Mesh(new THREE.PlaneGeometry(30, 9).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ ...asf, roughness: 1, color: '#d8d8d8' })); sok.userData.foto = 'asfalt';
    sok.position.set(0, -0.02, KALD + 0.15 + 4.5); sok.receiveShadow = true; sahne.add(sok);
    // karşı kaldırım
    const kal2 = kal.clone(); kal2.position.z = KALD + 0.15 + 9 + 1.1; sahne.add(kal2);
    // sokak lambası (direk + kol + armatür)
    const lx = 8.6, lz = KALD - 0.4;
    top.ekle('galv', new THREE.CylinderGeometry(0.06, 0.09, 7, 10), T(lx, 3.5, lz));
    top.ekle('galv', kutu(0.06, 0.06, 1.6), T(lx, 6.95, lz + 0.8));
    top.ekle('pvcGri', kutu(0.32, 0.12, 0.6), T(lx, 6.9, lz + 1.55));
    if (GECE) {
      const sp = new THREE.SpotLight('#ffcf8a', 260, 30, 1.0, 0.6, 1.6); sp.position.set(lx, 6.8, lz + 1.55); sp.target.position.set(lx, 0, lz + 1.0); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sahne.add(sp, sp.target);
      const ar = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.5).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe2b0' })); ar.position.set(lx, 6.83, lz + 1.55); sahne.add(ar);
      const giris = new THREE.PointLight('#ffd49a', 6, 8, 1.8); giris.position.set(-GEN / 2 + 1.6, SUB + 2.45, 0.45); sahne.add(giris);
      const amp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff1d0' })); amp.position.copy(giris.position); sahne.add(amp);
    }
  }
  // komşu yapılar (çerçeve): solda sıvasız tuğla (yarım kalmış üst kat), sağda başka renkli ev, arkada uzak evler
  {
    const tugla = tuvalDoku(512, 512, (c, w, h) => { c.fillStyle = '#9c9488'; c.fillRect(0, 0, w, h); const r = rastgele(3); for (let y = 0; y < h; y += 16) for (let x = -(y / 16 % 2) * 32; x < w; x += 64) { const g = 150 + r() * 40; c.fillStyle = `rgb(${g + 30},${g - 20},${g - 45})`; c.fillRect(x + 2, y + 2, 60, 12); } });
    tugla.wrapS = tugla.wrapT = THREE.RepeatWrapping; tugla.repeat.set(4, 3);
    const pencereli = (zemin, cerceve, bos) => tuvalDoku(900, 950, (c, w, h) => { // 9 m × 9,5 m: üç kat, katta üç pencere
      if (zemin.image) c.drawImage(zemin.image, 0, 0, w, h); else { c.fillStyle = zemin; c.fillRect(0, 0, w, h); }
      for (let k = 0; k < 3; k++) for (let q = 0; q < 3; q++) { const x = 90 + q * 270, y = h - (k * 290 + 60 + 150 + 90); c.fillStyle = bos ? '#2a2622' : '#24313b'; c.fillRect(x, y, 130, 145); if (cerceve) { c.strokeStyle = cerceve; c.lineWidth = 9; c.strokeRect(x, y, 130, 145); c.beginPath(); c.moveTo(x + 65, y); c.lineTo(x + 65, y + 145); c.stroke(); c.fillStyle = '#e8e6df'; c.fillRect(x - 6, y + 145, 142, 8); } }
      if (bos) { c.fillStyle = 'rgba(120,120,118,1)'; for (let k = 1; k < 4; k++) c.fillRect(0, h - k * 290 - 60, w, 22); }
    });
    const tuglaOn = pencereli(tuvalDoku(900, 950, (c, w, h) => { const r = rastgele(3); c.fillStyle = '#9c9488'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 19) for (let x = -((y / 19) % 2) * 38; x < w; x += 76) { const g = 150 + r() * 40; c.fillStyle = `rgb(${g + 30},${g - 20},${g - 45})`; c.fillRect(x + 2, y + 2, 72, 15); } }), null, true);
    const kom = new THREE.Mesh(kutu(9, 9.5, 10), [new THREE.MeshStandardMaterial({ map: tugla, roughness: 0.95 }), new THREE.MeshStandardMaterial({ color: '#b9b2a6', roughness: 0.95 }), new THREE.MeshStandardMaterial({ color: '#8d877e' }), new THREE.MeshStandardMaterial({ color: '#8d877e' }), new THREE.MeshStandardMaterial({ map: tuglaOn, roughness: 0.95 }), new THREE.MeshStandardMaterial({ color: '#b9b2a6' })]);
    kom.position.set(-GEN / 2 - 3.2 - 4.5, 4.75, -5); kom.castShadow = kom.receiveShadow = true; sahne.add(kom);
    const k2 = new THREE.MeshStandardMaterial({ map: pencereli('#b4c8d0', '#f2f2ee', false), roughness: 0.92 }); const kom2 = new THREE.Mesh(kutu(10, 6.6, 9), [k2, k2, new THREE.MeshStandardMaterial({ color: '#8d9599' }), new THREE.MeshStandardMaterial({ color: '#8d9599' }), k2, k2]);
    kom2.position.set(GEN / 2 + 3.4 + 5, 3.3, -4.8); kom2.castShadow = kom2.receiveShadow = true; sahne.add(kom2);
    const cat2 = new THREE.Mesh(new THREE.ConeGeometry(7.6, 1.6, 4).rotateY(Math.PI / 4).scale(1, 1, 0.9), new THREE.MeshStandardMaterial({ color: '#4f6b4a', roughness: 0.6, metalness: 0.3 })); cat2.position.set(GEN / 2 + 8.4, 7.4, -4.8); cat2.castShadow = true; sahne.add(cat2);
    for (let k = 0; k < 14; k++) { const g = new THREE.Mesh(kutu(8 + rnd() * 6, 5 + rnd() * 6, 8), new THREE.MeshStandardMaterial({ color: ['#e7d6b8', '#d6dde3', '#f0c4a8', '#cfe0c8', '#efe6d6'][k % 5], roughness: 0.95 })); g.position.set(-40 + k * 6.5, g.geometry.parameters.height / 2, -26 - rnd() * 14); sahne.add(g); }
  }

  top.meshler(malz, sahne);
  if (FOTO) await fotoKipi(sahne, malz);

  const G = {
    ana: () => { kamera.position.set(7.6, 1.7, 14.6); kamera.lookAt(-1.0, 4.7, -2.2); kamera.fov = 55; },
    yakin: () => { kamera.position.set(3.2, 3.2, 8.5); kamera.lookAt(-1.2, 4.8, 0); kamera.fov = 50; },
    cati: () => { kamera.position.set(13, 13.5, 12); kamera.lookAt(0, 8.6, -3.5); kamera.fov = 50; },
  };
  return { ao: true, gorunus(ad = 'ana') { (G[ad] ?? G.ana)(); kamera.updateProjectionMatrix(); } };
}

// PVC pencere / balkon kapısı / bina kapısı: kasa, kanat, kayıt, cam, içeride oda + tül perde, panjur kutusu ve kepenk
function pencereKur(top, malz, M, d, ad, rnd, GECE) {
  const w = d.u1 - d.u0, h = d.v1 - d.v0, cu = (d.u0 + d.u1) / 2, cv = (d.v0 + d.v1) / 2, D = -0.1; // doğrama yüzü
  const E = (geo, x, y, z, k) => top.ekle(k, geo, new THREE.Matrix4().multiplyMatrices(M, T(x, y, z)));
  if (d.tur === 'kapi') { // çelik bina kapısı: panelli, üstte dar cam
    E(kutu(w, h, 0.06), cu, cv, D - 0.03, 'kapi');
    for (const [y, hh] of [[d.v0 + 0.55, 0.7], [d.v0 + 1.35, 0.6]]) E(kutu(w - 0.3, hh, 0.02), cu, y, D + 0.01, 'kapi');
    E(kutu(0.05, 0.22, 0.05), d.u1 - 0.15, d.v0 + 1.05, D + 0.03, 'galv');
    return;
  }
  const kutuVar = d.tur !== 'banyo', kutuH = kutuVar ? 0.2 : 0;
  const pv = d.v1 - kutuH; // doğramanın üstü (panjur kutusu açıklığın üstünde)
  const hh = pv - d.v0, ch = (d.v0 + pv) / 2, K = 0.065;
  // kasa
  E(kutu(w, K, 0.07), cu, pv - K / 2, D, 'pvc'); E(kutu(w, K, 0.07), cu, d.v0 + K / 2, D, 'pvc');
  E(kutu(K, hh, 0.07), d.u0 + K / 2, ch, D, 'pvc'); E(kutu(K, hh, 0.07), d.u1 - K / 2, ch, D, 'pvc');
  // kanatlar (iki kanat; balkon kapısında tek)
  const kanat = d.tur === 'balkonKapi' || d.tur === 'banyo' || w < 1.0 ? 1 : 2;
  for (let k = 0; k < kanat; k++) {
    const a0 = d.u0 + K + ((w - 2 * K) / kanat) * k, a1 = a0 + (w - 2 * K) / kanat, ac = (a0 + a1) / 2, aw = a1 - a0, KK = 0.06;
    E(kutu(aw, KK, 0.06), ac, pv - K - KK / 2, D + 0.01, 'pvc'); E(kutu(aw, KK, 0.06), ac, d.v0 + K + KK / 2, D + 0.01, 'pvc');
    E(kutu(KK, hh - 2 * K, 0.06), a0 + KK / 2, ch, D + 0.01, 'pvc'); E(kutu(KK, hh - 2 * K, 0.06), a1 - KK / 2, ch, D + 0.01, 'pvc');
    E(kutu(0.02, 0.12, 0.03), k === 0 ? a1 - 0.04 : a0 + 0.04, ch, D + 0.05, 'pvc'); // kol
    if (d.tur === 'balkonKapi') E(kutu(aw - 0.1, 0.05, 0.04), ac, d.v0 + 0.95, D + 0.02, 'pvc'); // orta kayıt
    E(new THREE.PlaneGeometry(aw - 2 * KK, hh - 2 * K - 2 * KK), ac, ch, D + 0.005, 'cam');
  }
  // içeride oda: arka duvar, tavan, tül perde ve yan perdeler; gece bazı pencereler yanık
  const yanik = GECE && rnd() < 0.6, oda = new THREE.Color().setHSL(0.08 + rnd() * 0.1, 0.25, 0.55 + rnd() * 0.2);
  const anah = 'oda_' + (yanik ? 'y' : 'k');
  E(new THREE.PlaneGeometry(w + 0.6, h + 0.4), cu, cv, -1.6, anah);
  const tul = rnd() < 0.85, perdeR = ['#8a2f3a', '#3f5b7a', '#b89a62', '#6b7d4a', '#c9b8a6'][Math.floor(rnd() * 5)];
  if (tul) E(new THREE.PlaneGeometry(w - 0.1, hh - 0.1), cu, ch, -0.3, yanik ? 'tulY' : 'tul');
  for (const s of [-1, 1]) { const pg = new THREE.PlaneGeometry(0.28, hh); const g2 = top; E(pg, s < 0 ? d.u0 + 0.16 : d.u1 - 0.16, ch, -0.36, 'perde' + perdeR.slice(1)); if (!malz['perde' + perdeR.slice(1)]) malz['perde' + perdeR.slice(1)] = new THREE.MeshStandardMaterial({ color: perdeR, roughness: 0.9, emissive: perdeR, emissiveIntensity: GECE ? 0.25 : 0 }); }
  malz[anah] ??= new THREE.MeshStandardMaterial({ color: yanik ? '#ffe0b0' : '#4a4238', emissive: yanik ? '#ffb866' : '#000000', emissiveIntensity: yanik ? 1.4 : 0, roughness: 0.9 });
  malz.tul ??= new THREE.MeshStandardMaterial({ map: tulDoku(), transparent: true, opacity: 0.85, roughness: 0.9, side: THREE.DoubleSide, depthWrite: false });
  malz.tulY ??= new THREE.MeshStandardMaterial({ map: tulDoku(), transparent: true, opacity: 0.9, roughness: 0.9, side: THREE.DoubleSide, emissive: '#ffcf8f', emissiveMap: tulDoku(), emissiveIntensity: 1.1, depthWrite: false });
  // panjur kutusu ve kepenk (bazıları yarı inik)
  if (kutuVar) {
    E(kutu(w, kutuH, 0.2), cu, d.v1 - kutuH / 2, -0.1, 'pvcGri');
    const inik = rnd() < 0.45 ? 0.15 + rnd() * 0.5 : 0;
    if (inik > 0) { const kh = hh * inik; const kg = kutu(w - 0.06, kh, 0.015); E(kg, cu, pv - kh / 2, D + 0.05, 'kepenk'); }
    malz.kepenk ??= new THREE.MeshStandardMaterial({ map: kepenkDoku(), roughness: 0.55, color: '#e8e6df' });
  }
}
let _tul = null, _kep = null;
function tulDoku() { const t = (_tul ??= tuvalDoku(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(246,244,236,0.62)'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1; for (let y = 4; y < h; y += 8) for (let x = 4; x < w; x += 8) { c.beginPath(); c.arc(x + ((y / 8) % 2) * 4, y, 2.2, 0, 7); c.stroke(); } for (let x = 0; x < w; x += 18) { const g = c.createLinearGradient(x, 0, x + 18, 0); g.addColorStop(0, 'rgba(160,155,145,0.0)'); g.addColorStop(0.5, 'rgba(160,155,145,0.28)'); g.addColorStop(1, 'rgba(160,155,145,0.0)'); c.fillStyle = g; c.fillRect(x, 0, 18, h); } })); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.5, 3); return t; }
function kepenkDoku() { const t = (_kep ??= tuvalDoku(64, 256, (c, w, h) => { for (let y = 0; y < h; y += 8) { const g = c.createLinearGradient(0, y, 0, y + 8); g.addColorStop(0, '#f4f2ec'); g.addColorStop(0.8, '#cfccc4'); g.addColorStop(1, '#8f8c86'); c.fillStyle = g; c.fillRect(0, y, w, 8); } })); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 6); return t; }

// çanak anten (ayak, çanak, LNB kolu)
function canakAnten(top, p, yon, direkli = false) {
  const R = (geo, x, y, z) => { geo.rotateY(yon); top.ekle('anten', geo, T(p.x + x, p.y + y, p.z + z)); };
  if (direkli) top.ekle('galv', new THREE.CylinderGeometry(0.025, 0.025, 1.2, 8), T(p.x, p.y - 0.6, p.z));
  const canak = new THREE.SphereGeometry(0.45, 20, 8, 0, Math.PI * 2, 0, 0.55).rotateX(-Math.PI / 2 - 0.5); R(canak, 0, 0.05, 0);
  const kol = new THREE.CylinderGeometry(0.012, 0.012, 0.55, 6).rotateX(Math.PI / 2 - 0.4); R(kol, 0, -0.05, 0.25);
  R(kutu(0.06, 0.06, 0.1), 0, 0.02, 0.48);
}
