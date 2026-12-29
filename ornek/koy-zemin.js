// Köyün yer ayrıntısı (gerçekçi görünüm; koyler.js çağırır): evlerin çevresinde ayak basılmış toprak, fotoğraf kuru ot, çalı,
// serpilmiş taş ve yamaçta volkanik kayalar (Esnemez videolarındaki gibi). Ağaç konmaz. Ot ve taş kameranın çevresinde, dünya
// ızgarasına bağlı yerlerde çizilir; 12 m'de bir, karelere bölünerek yenilenir.
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';
import { otMesafe } from './ot-mesafe.js';
import { koyMalzeme, tasGeometrisi, H, VN } from './koy-yapilari.js';
import { DOGU } from './ilce.js';
import { kayaDiz, kayaMalzemesi, obekGeometrisi, yumruGeometrisi, yuzGeometrisi } from './koy-kaya.js';

function otKarti() { // iki çapraz kart; normaller yukarı (araziyle aynı ışık)
  const P = [], N = [], U = [], I = [];
  for (let k = 0; k < 2; k++) { const a = k * Math.PI / 2 + 0.4, c = Math.cos(a) / 2, s = Math.sin(a) / 2, b = k * 4;
    P.push(-c, -0.04, -s, c, -0.04, s, c, 1, s, -c, 1, -s); U.push(0, 0, 1, 0, 1, 1, 0, 1); for (let q = 0; q < 4; q++) N.push(0, 1, 0); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return g;
}

// ayak basılmış toprak: kenarı dokuya göre girintili, saydam geçen leke
function toprakMalzemesi(toprak) {
  if (!toprak) return null;
  const m = new THREE.MeshStandardMaterial({ map: toprak, color: '#c4b49a', vertexColors: true, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -2 });
  m.onBeforeCompile = (s) => { // renk: soluk toprak; kenar: dokunun açık-koyusuna göre girintili çıkıntılı
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `vec4 kt = texture2D(map, vMapUv), kt2 = texture2D(map, vMapUv * 0.23 + 0.31);
      float kl = dot(kt.rgb, vec3(0.3, 0.59, 0.11)), kl2 = dot(kt2.rgb, vec3(0.3, 0.59, 0.11));
      diffuseColor.rgb *= mix(vec3(kl), kt.rgb, 0.45) * (0.7 + 1.3 * kl2);`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb; diffuseColor.a = 0.88 * smoothstep(0.12, 0.62, vColor.a + (kl2 - 0.32) * 1.1 + (kl - 0.32) * 0.4) * smoothstep(0.0, 0.2, vColor.a);');
  };
  m.customProgramCacheKey = () => 'koy-toprak-1'; return m;
}

// koy-hayati.js doldurur: evin taban çokgeni → () => ({ patika: [[x, z], …] | null, gen (yarım en), leke: [x, z, yarım en, yarım boy, yön] | null })
export const KOY_IZ = new WeakMap();

// o: { x, z, R, zemin, yolMu(x, z, pay), binaMi, engelMi, mobil, binalar: [{ p }] } → { grup, engeller, guncelle(x, z), dispose }
// koyZeminAdim: üreteç (karelere bölünür), koyZeminKur: hepsi birden
export function koyZeminKur(o) { const g = koyZeminAdim(o); let r; do r = g.next(); while (!r.done); return r.value; }
let _otM = null, _toprakM = null; // malzemeler bütün köylerde ortak
const OT_R = (mobil) => (mobil ? 30 : 62);
function otMalzemeleri([kuru, yesil, cali], mobil) {
  return (_otM ??= [[kuru, '#d8c9a4'], [yesil, '#c9c98e'], [cali, new THREE.Color(2.6, 2.4, 2.2)]].map(([t, renk]) => {
    if (!t) return null;
    const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 1, color: renk }); m.alphaToCoverage = !mobil; // kenar yumuşasın
    // iki yüz de yukarı bakan normalle aydınlansın (arka yüz kararmasın)
    // dokunun saydam yeri siyah: küçülen basamaklarda renge karışıp otu karartıyordu, saydamlığa bölünce asıl renk çıkar
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb /= max(diffuseColor.a, 0.12);\n{ float ol = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(vec3(ol) * vec3(1.16, 1.0, 0.74), diffuseColor.rgb, 0.42) * 1.35; }').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);'); };
    m.customProgramCacheKey = () => 'koy-ot-3'; otMesafe(m, OT_R(mobil) - 6); return m;
  }));
}
const kayaM = (mobil) => kayaMalzemesi(mobil, koyMalzeme(true).userData.gece); // kayalı köyün tek kaya malzemesi (koy-kaya.js)
const zeminDokulari = () => Promise.all([doku('ot_kuru_1.png'), doku('ot_yesil_1.png'), doku('cali_kuru_1.png'), doku('arsa_toprak_renk')]);
// açılışta bir kez: ot ve toprak lekesi gölgelendiricileri önceden derlenir, ilk köye girerken takılmasın
export async function koyZeminIsit(renderer, sahne, kamera, mobil) {
  const d = await zeminDokulari(), g = new THREE.Group(), kart = otKarti(); _toprakM ??= toprakMalzemesi(d[3]);
  for (const m of otMalzemeleri(d, mobil)) if (m) { const a = new THREE.InstancedMesh(kart, m, 1); a.setMatrixAt(0, new THREE.Matrix4()); a.setColorAt(0, new THREE.Color(1, 1, 1)); a.receiveShadow = true; a.frustumCulled = false; g.add(a); }
  if (_toprakM) { const p = new THREE.PlaneGeometry(1, 1); p.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(16).fill(1), 4)); const a = new THREE.Mesh(p, _toprakM); a.receiveShadow = true; g.add(a); }
  { const t = tasGeometrisi(0), b = new THREE.BatchedMesh(1, t.attributes.position.count, t.attributes.position.count, koyMalzeme(true)); b.addInstance(b.addGeometry(t)); b.setColorAt(0, new THREE.Color(1, 1, 1)); b.castShadow = !mobil; b.receiveShadow = true; b.frustumCulled = false; g.add(b); } // avlu eşyası (koy-hayati.js)
  { const t = yumruGeometrisi(0, 1), a = new THREE.InstancedMesh(t, kayaM(mobil), 1), b = new THREE.Mesh(t, kayaM(mobil)); a.setMatrixAt(0, new THREE.Matrix4()); a.setColorAt(0, new THREE.Color(1, 1, 1)); for (const q of [a, b]) { q.castShadow = !mobil; q.receiveShadow = true; q.frustumCulled = false; g.add(q); } } // kayalık köyler
  g.position.set(kamera.position.x, kamera.position.y - 1000, kamera.position.z); sahne.add(g);
  try { await renderer.compileAsync(g, kamera, sahne); } catch { /* eski tarayıcı: ilk çizimde derlenir */ }
  sahne.remove(g); g.traverse((n) => { if (n.isInstancedMesh || n.isBatchedMesh) n.dispose(); n.geometry?.dispose(); });
}
export function* koyZeminAdim(o) {
  const { zemin, yolMu, binaMi, mobil } = o, taslik = o.kaya?.pay ?? null, tasRenk = o.kaya?.renk ?? 0, grup = new THREE.Group(); grup.name = 'koy_zemin';
  const yer = (x, z) => Math.max(zemin.y(x, z), zemin.gorunurY?.(x, z) ?? -1e9), engeller = [];
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
  const koy = (ag, i, x, y, z, sx, sy, sz, a, egX = 0, egZ = 0) => ag.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(egX, a, egZ)), _s.set(sx, sy, sz)));

  // ---- yamaç kayaları: eğimli ve taşlık yerlerde kümeler ----
  {
    let Y = []; const G = taslik ? 7 : 13, yarBoy = taslik && !o.kaya.sik ? o.kaya.yarlar.reduce((t, y) => t + y.n.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - y.n[i - 1][0], p[1] - y.n[i - 1][1]) : 0), 0), 0) : 0, EN = taslik ? Math.round(mobil ? 760 - yarBoy * 0.4 : 2700 - yarBoy * 1.4) : mobil ? 320 : 1500, RENK = ['#6d5a4c', '#5c544d', '#7a5f4f', '#665a50', '#54504c'];
    const KT = taslik?.kutu ?? [1e9, 1e9, -1e9, -1e9], gz = (v, m) => m + Math.floor((v - m) / G) * G; // kayalık köyün evlerinden uzakta da olsa taşlık şerit dolar
    for (let x = gz(Math.min(o.x - o.R, KT[0]), o.x - o.R); x < Math.max(o.x + o.R, KT[2]); x += G, yield) for (let z = gz(Math.min(o.z - o.R, KT[1]), o.z - o.R); z < Math.max(o.z + o.R, KT[3]); z += G) {
      const jx = x + (H(x, z, 201) - 0.5) * G, jz = z + (H(z, x, 202) - 0.5) * G; const pay = taslik?.(jx, jz) ?? 0; if (pay < 0.02 && Math.hypot(jx - o.x, jz - o.z) > o.R) continue;
      const kura = H(jx, jz, 204);
      if (taslik && kura > (o.kaya.sik ? 0.05 : 0.3) + Math.sqrt(pay)) continue;
      const eg = Math.hypot(zemin.y(jx + 5, jz) - zemin.y(jx - 5, jz), zemin.y(jx, jz + 5) - zemin.y(jx, jz - 5)) / 10, tasli = VN(jx * 0.011, jz * 0.011, 203);
      const olasilik = Math.min(0.8, Math.max(0, (eg - 0.09) * 3.2) + Math.max(0, tasli - 0.66) * 1.3);
      if (kura > (taslik ? (o.kaya.sik ? 0.045 : 0.3) * olasilik + Math.sqrt(pay) * (0.5 + 0.6 * tasli) : olasilik)) continue;
      const n = 1 + Math.floor(H(jz, jx, 205) * (pay > 0.2 ? 6 : 4)), buyuk = 0.3 + (1 + pay * 0.76) * H(jx, jz, 206) ** 2 + Math.min(0.5, eg);
      for (let q = 0; q < n; q++) {
        let px = jx + (H(jx + q, jz, 207) - 0.5) * 5 * Math.min(1, q), pz = jz + (H(jz + q, jx, 208) - 0.5) * 5 * Math.min(1, q), r = buyuk * (q ? 0.25 + 0.45 * H(px, pz, 209) : 1);
        if (taslik && q) { const a = H(jx + q, jz, 207) * 6.283, d = (buyuk + r) * (0.62 + 0.5 * H(jz + q, jx, 208)); px = jx + Math.cos(a) * d; pz = jz + Math.sin(a) * d; } // kayalı köyde küme birbirine yaslanır
        if ([[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([a, b]) => yolMu(px + a * (1 + r), pz + b * (1 + r), 1.2) || binaMi(px + a * (1 + r), pz + b * (1 + r)))) continue;
        if (taslik && o.engelMi?.(px, pz)) continue;
        Y.push([px, pz, r]);
      }
    }
    if (Y.length > EN) { const oran = EN / Y.length; Y = Y.filter(([x, z]) => H(x, z, 212) < oran).slice(0, EN); } // sınır aşılırsa köyün her yanından eşit seyreltilir
    if (!taslik) for (const [x, z, r] of Y) if (r > 0.55) { const k = r * 0.8; engeller.push([x - k, z - k, x + k, z - k, x + k, z + k, x - k, z + k]); }
    for (const iri of taslik ? [] : [true, false]) { // iri kaya ayrıntılı ve gölgeli, küçüğü yalın
      const L = Y.filter(([, , r]) => (r > 0.75) === iri); if (!L.length) continue;
      const ag = new THREE.InstancedMesh(tasGeometrisi(iri && !mobil ? 1 : 0), koyMalzeme(true), L.length); ag.name = 'koy_kaya'; ag.castShadow = iri && !mobil; ag.receiveShadow = true;
      L.forEach(([x, z, r], i) => { const a = H(x, z, 210), b = H(z, x, 211); koy(ag, i, x, zemin.y(x, z) - r * 0.18, z, r * (0.9 + 0.7 * a), r * (0.65 + 0.4 * b), r * (0.8 + 0.4 * b), a * 6.28, (a - 0.5) * 0.7, (b - 0.5) * 0.7); ag.setColorAt(i, _c.set(RENK[Math.floor(b * RENK.length)]).multiplyScalar(0.95 + 0.4 * a)); });
      ag.computeBoundingSphere(); grup.add(ag);
    }
    // oyulmuş zeminin taşları (koy-ince-zemin.js): yarın bazalt blokları ve molozu, dere yatağının çakılı
    const T = zemin.ince?.kayalar(o.x, o.z, o.R + 150) ?? [], BAZALT = ['#4b433d', '#5a4f47', '#403a36', '#6a5848', '#554b45'], CAKIL = ['#8a8175', '#756a5e', '#9a8f80', '#625a52'];
    if (taslik) { // kayalı köy (koy-kaya.js): yarın dik yüzü tek parça ağ, dibinde ve yamaçta yumrulu kayalar, moloz
      const d = yield* kayaDiz({ yarlar: zemin.ince ? o.kaya.yarlar : [], tasRenk, yamac: Y, zemin, H, VN, mobil, yolMu, binaMi, engelMi: o.engelMi }), M = kayaM(mobil); for (const p of d.engel) engeller.push(p);
      const ekle = (ag, ad, golge) => { ag.name = ad; ag.position.set(o.x, 0, o.z); ag.updateMatrix(); ag.castShadow = golge && !mobil; ag.receiveShadow = true; grup.add(ag); return ag; }; // köyün ortasına göre: desen küçük sayılarla
      for (const L of d.yuz) { yield; ekle(new THREE.Mesh(yuzGeometrisi(L, o.x, o.z), M), 'koy_kaya_yuzu', true); }
      const orn = function* (geo, L, ad, golge) { if (!L.length) return; yield; const ag = ekle(new THREE.InstancedMesh(geo(), M, L.length), ad, golge); L.forEach(([m, c], i) => { m.elements[12] -= o.x; m.elements[14] -= o.z; ag.setMatrixAt(i, m); ag.setColorAt(i, c); }); ag.computeBoundingSphere(); };
      for (const [no, L] of d.iri.entries()) yield* orn(() => yumruGeometrisi(no, mobil ? 3 : 5), L, 'koy_kaya', true);
      yield* orn(() => yumruGeometrisi(0, mobil ? 2 : 3), d.ufak, 'koy_kaya', false); yield* orn(() => yumruGeometrisi(1, 2), d.kucuk, 'koy_kaya', false); yield* orn(() => obekGeometrisi(mobil), d.obek, 'koy_moloz', false);
    }
    for (const cakil of taslik ? [true] : [false, true]) {
      const L = T.filter((q) => (q[3] === 2) === cakil); if (!L.length) continue; yield;
      const ag = new THREE.InstancedMesh(tasGeometrisi(0), koyMalzeme(true), L.length); ag.name = cakil ? 'koy_cakil' : 'koy_bazalt'; ag.castShadow = !cakil && !mobil; ag.receiveShadow = true;
      L.forEach(([x, z, r, cins], i) => { const a = H(x, z, 214), b = H(z, x, 215), R = cakil ? CAKIL : BAZALT; koy(ag, i, x, zemin.y(x, z) + (cins ? r * 0.1 : -r * 0.05), z, r * (0.85 + 0.5 * a), r * (cins === 2 ? 0.6 : 0.8 + 0.6 * b), r * (0.85 + 0.5 * b), a * 6.28, (a - 0.5) * 0.6, (b - 0.5) * 0.6); ag.setColorAt(i, _c.set(R[Math.floor(a * R.length)]).multiplyScalar(0.85 + 0.4 * b));
        if (cins === 1 && r > 0.6) { const k = r * 0.8; engeller.push([x - k, z - k, x + k, z - k, x + k, z + k, x - k, z + k]); } });
      ag.computeBoundingSphere(); grup.add(ag);
    }
  }

  const aglar = []; let toprakM = null, dokular = null;
  const hazir = zeminDokulari().then((d) => { dokular = d; toprakM = _toprakM ??= toprakMalzemesi(d[3]); }).catch((h) => console.warn('köy zemini dokuları yüklenemedi', h));
  // ot, çalı ve taş ağları: oyuncu köye ilk yaklaştığında kurulur (uzaktaki köy bellek harcamasın)
  function otKur() {
    const R = OT_R(mobil), N = mobil ? 700 : 6500, kart = otKarti();
    otMalzemeleri(dokular, mobil);
    const ot = (m, n) => { if (!m) return null; const ag = new THREE.InstancedMesh(kart, m, n); ag.count = 0; ag.frustumCulled = false; ag.receiveShadow = true; ag.name = 'koy_ot'; ag.setColorAt(0, _c.setScalar(1)); grup.add(ag); aglar.push(ag); return ag; };
    const A = [ot(_otM[0], N), ot(_otM[1], DOGU ? N >> 2 : N >> 1), ot(_otM[2], N >> 3)];
    const tas = new THREE.InstancedMesh(taslik ? yumruGeometrisi(0, 2) : tasGeometrisi(0), taslik ? kayaM(mobil) : koyMalzeme(true), taslik ? Math.round(N * 0.85) : N >> 1); tas.count = 0; tas.frustumCulled = false; tas.receiveShadow = true; tas.name = 'koy_yer_tasi'; tas.setColorAt(0, _c.setScalar(1)); grup.add(tas); aglar.push(tas); A.push(tas);
    durum = { A, R };
  }

  // ---- ayak basılmış toprak: her evin çevresinde. Köy G metrelik bölgelere ayrılır; bölge kamera yaklaşınca kurulur (arazi o
  // sırada inceliğe ulaşmış olur), uzaklaşınca gizlenir ----
  const LG = 220, LR = mobil ? 260 : 420, bolgeler = new Map();
  for (const b of o.binalar) { const i = Math.floor(b.p[0][0] / LG), j = Math.floor(b.p[0][1] / LG), k = i + ',' + j; let q = bolgeler.get(k); if (!q) bolgeler.set(k, (q = { x: (i + 0.5) * LG, z: (j + 0.5) * LG, L: [], ag: null })); q.L.push(b); }
  // Patika ve ahır önü de aynı ağda (ek çizim yok). Patikanın geçtiği yerde ot bitmez (basik: 0,7 m'lik gözler).
  const BG = 0.7, basik = new Set(), basikNo = (x, z) => Math.floor(x / BG) * 1048576 + Math.floor(z / BG);
  function izKur(iz, P, C, U, I) {
    const kose = (x, z, dy, r, g, b, a) => { P.push(x, yer(x, z) + dy, z); U.push(x / 3.1, z / 3.1); C.push(r, g, b, a); };
    if (iz.leke) { // ahır önü: çiğnenmiş, gübreyle koyulaşmış yer
      const [lx, lz, a, c, yon] = iz.leke, K = mobil ? 4 : 6, b0 = P.length / 3, cs = Math.cos(yon), sn = Math.sin(yon);
      for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) { const u = (i / K) * 2 - 1, v = (j / K) * 2 - 1, x = lx + u * a * cs + v * c * sn, z = lz - u * a * sn + v * c * cs, t = 0.42 + 0.3 * VN(x * 0.7, z * 0.7, 222); kose(x, z, 0.06, t, t * 0.86, t * 0.68, i && j && i < K && j < K ? Math.max(0, 1.05 - Math.hypot(u, v) ** 2) * 0.9 : 0); }
      for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const q = b0 + j * (K + 1) + i, w = q + K + 1; I.push(q, w, q + 1, q + 1, w, w + 1); }
    }
    const L = iz.patika; if (!L || L.length < 2) return;
    const b0 = P.length / 3, n = L.length, KES = mobil ? [-1.5, 0, 1.5] : [-1.7, -0.75, 0.75, 1.7], m = KES.length; // kesit: ortası açık renk ve sıkı, kenarı söner
    for (let i = 0; i < n; i++) {
      const [ax, az] = L[Math.max(0, i - 1)], [bx, bz] = L[Math.min(n - 1, i + 1)], w = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / w, nz = (bx - ax) / w, [x, z] = L[i], g = iz.gen * (0.85 + 0.3 * VN(x * 0.5, z * 0.5, 223)), t = 1.08 + 0.16 * VN(x * 0.8, z * 0.8, 224);
      KES.forEach((k, q) => kose(x + nx * g * k, z + nz * g * k, 0.065, t, t * 0.97, t * 0.91, q && q < m - 1 ? (i ? 1 : 0.55) : 0));
      if (i) { const [px, pz] = L[i - 1], N = Math.ceil(Math.hypot(x - px, z - pz) / 0.45); for (let q = 0; q <= N; q++) for (const e of [-0.45, 0, 0.45]) basik.add(basikNo(px + ((x - px) * q) / N + nx * e, pz + ((z - pz) * q) / N + nz * e)); }
    }
    for (let i = 0; i < n - 1; i++) for (let q = 0; q < m - 1; q++) { const a = b0 + i * m + q, c = a + m; I.push(a, a + 1, c, a + 1, c + 1, c); }
  }
  // Örtü arazinin üstünde 5 cm durur; köşeleri arazinin 20 m'lik ağına denk gelmezse kırık yerde toprak örtünün üstüne çıkar, örtüde keskin kenarlı
  // açık yamalar açılırdı. Köşeler o ağın bölüntüsüne (adım 20'yi tam böler) konur, köşegen de aynıdır: her küçük üçgen tek bir arazi üçgeninin içinde kalır.
  // renk(u, v, x, z): [r, g, b, alfa]; u, v: örtünün içinde -1..1
  function ortuKafes(P, C, U, I, cx, cz, a, c, adim, dy, renk) {
    const oyuk = zemin.ince?.inceMi(cx - a, cz - c, cx + a, cz + c); if (oyuk) adim = zemin.ince.adim; // oyulmuş dere yatağının yanı: arazi orada daha sık gözlü (koy-ince-zemin.js); örtü yatakta söner, suyu kapatmaz
    const i0 = Math.floor((cx - a) / adim), i1 = Math.ceil((cx + a) / adim), j0 = Math.floor((cz - c) / adim), j1 = Math.ceil((cz + c) / adim), n = i1 - i0 + 1, b0 = P.length / 3;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = i * adim, z = j * adim; P.push(x, yer(x, z) + dy, z); U.push(x / 3.1, z / 3.1); const r = renk((x - cx) / a, (z - cz) / c, x, z); if (oyuk && r[3]) r[3] *= 1 - Math.min(1, Math.max(0, (zemin.ince.derin(x, z) - 0.15) / 0.5)); C.push(...r); }
    for (let j = 0; j < j1 - j0; j++) for (let i = 0; i < n - 1; i++) { const q = b0 + j * n + i, w = q + n; if (C[q * 4 + 3] + C[q * 4 + 7] + C[w * 4 + 3] + C[w * 4 + 7] > 0) I.push(q, w, q + 1, q + 1, w, w + 1); }
  }
  // evlerin arası otlu (fotoğraflardaki gibi; Doğubayazıt'ın onaylı toprağı aynen kalır): evlere 38 m'den yakın yerde geniş, kenarı sönen
  // yeşil-saman lekeler. Aynı ağda ve evin toprağının altında; yolun üstüne taşmaz
  function* cayirKur(bolge, P, C, U, I) {
    if (DOGU || mobil) return; const CG = 24, // telefonda yok: ekranı bir kat daha boyar
      x0 = bolge.x - LG / 2, z0 = bolge.z - LG / 2;
    for (let i = 0; i < LG / CG; i++) { yield; for (let j = 0; j < LG / CG; j++) {
      const gx = x0 + (i + 0.5) * CG, gz = z0 + (j + 0.5) * CG, x = gx + (H(gx, gz, 240) - 0.5) * CG * 0.7, z = gz + (H(gz, gx, 241) - 0.5) * CG * 0.7, yog = VN(x * 0.021, z * 0.021, 242); if (yog < 0.34 || Math.hypot(x - o.x, z - o.z) > o.R - 20 || !bolge.L.some((b) => Math.hypot(b.p[0][0] - x, b.p[0][1] - z) < 38)) continue;
      const a = CG * (0.56 + 0.26 * H(x, z, 243)), kuv = Math.min(0.92, 0.35 + yog);
      ortuKafes(P, C, U, I, x, z, a, a, 5, 0.045, (u, v, px, pz) => { const t = VN(px * 0.06, pz * 0.06, 244), ic = Math.min(1, 2 - 2 * Math.abs(u)) * Math.min(1, 2 - 2 * Math.abs(v)); return [0.56 + 0.34 * t, 0.66 + 0.22 * t, 0.38 + 0.26 * t, Math.abs(u) < 1 && Math.abs(v) < 1 && !yolMu(px, pz, 0.6) ? kuv * ic * Math.max(0, 1.1 - 0.5 * (u * u + v * v)) : 0]; });
    } }
  }
  function* lekeKur(bolge) {
    const P = [], C = [], U = [], I = []; let say = 0; yield* cayirKur(bolge, P, C, U, I);
    for (const b of bolge.L) {
      if (++say % 3 === 0) yield;
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of b.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, pay = 5 + 5 * H(cx, cz, 220), a = (x1 - x0) / 2 + pay, c = (z1 - z0) / 2 + pay, ton = 0.82 + 0.25 * H(cz, cx, 221);
      ortuKafes(P, C, U, I, cx, cz, a, c, mobil ? 20 / 3 : 4, 0.05, (u, v) => { const kenar = Math.max(0, Math.max(Math.abs(u) * a - (a - pay), Math.abs(v) * c - (c - pay)) / pay); return [ton, ton * 0.97, ton * 0.92, Math.abs(u) < 1 && Math.abs(v) < 1 ? Math.max(0, 1 - Math.hypot(kenar, 0.3 * Math.abs(u * v))) : 0]; });
    }
    for (const b of bolge.L) { const iz = KOY_IZ.get(b.p); if (iz) { izKur(iz(), P, C, U, I); yield; } } // toprağın üstüne: patikalar
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); yield; g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); yield; g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); yield; g.setIndex(I); yield; g.computeVertexNormals(); yield; // adım adım: büyük bölgede kare takılmasın
    const ag = new THREE.Mesh(g, toprakM); ag.name = 'koy_basik_toprak'; ag.receiveShadow = true; ag.renderOrder = -1; grup.add(ag); aglar.push(ag); bolge.ag = ag;
  }

  // ---- kameranın çevresi: ~1 m'lik gözlerde (telefonda 1,9) ot, çalı, taş ----
  let durum = null, mx = 1e9, mz = 1e9, is = null, lekeIs = null;
  const G = mobil ? 1.9 : 1.05;
  function* yenile(kx, kz) {
    const { A, R } = durum, L = [[], [], [], []], i0 = Math.floor((kx - R) / G), i1 = Math.ceil((kx + R) / G), j0 = Math.floor((kz - R) / G), j1 = Math.ceil((kz + R) / G);
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const gx = i * G, gz = j * G, x = gx + (H(gx, gz, 230) - 0.5) * G * 1.4, z = gz + (H(gz, gx, 231) - 0.5) * G * 1.4;
        if (Math.hypot(x - kx, z - kz) > R) continue;
        const pay = taslik?.(x, z) ?? 0, disi = Math.hypot(x - o.x, z - o.z) > o.R; if (disi && pay < 0.03) continue;
        const s = H(gx, gz, 232), yog = VN(x * 0.07, z * 0.07, 233) * 0.65 + VN(x * 0.29, z * 0.29, 234) * 0.35, sinif = s < Math.max(0.05, (yog - (DOGU ? 0.26 : 0.2)) * (DOGU ? 1.5 : 1.8)) * (1 - pay * 0.72) ? 0 : s > 0.93 - pay * 0.55 ? 3 : -1;
        if (sinif < 0 || (disi && sinif < 3) || yolMu(x, z, sinif ? 0.2 : 0.5) || binaMi(x, z) || (sinif < 3 && basik.has(basikNo(x, z))) || o.engelMi?.(x, z) || (zemin.camur?.(x, z) ?? 0) > 0.3) continue;
        const r = H(z, x, 235), y = yer(x, z);
        if (sinif === 3) { L[3].push([x, y + 0.01, z, 0.035 + (0.13 + 0.32 * pay) * r * r, r]); continue; }
        const yes = VN(x * 0.035, z * 0.035, 236) > (DOGU ? 0.6 : 0.47) && r < (DOGU ? 0.6 : 0.7), cal = !yes && r > 0.975;
        L[cal ? 2 : yes ? 1 : 0].push([x, y, z, cal ? 0.5 + 0.7 * H(x, z, 237) : 0.32 + 0.6 * H(x, z, 237) ** 1.6, H(z, x, 238)]);
      }
      yield;
    }
    L.forEach((l, t) => {
      const ag = A[t]; if (!ag) return; const n = Math.min(l.length, ag.instanceMatrix.count);
      for (let i = 0; i < n; i++) { const [x, y, z, w, r] = l[i];
        if (t === 3) { koy(ag, i, x, y, z, w * (1 + r * 0.6), w * 0.75, w, r * 40, r - 0.5, 0.3 - r * 0.6); ag.setColorAt(i, _c.set(r < 0.6 ? '#8d7d6a' : '#665b51').multiplyScalar((0.8 + 0.5 * r) * (taslik ? [1, 1.35, 1.8, 1.2][tasRenk] : 1))); }
        else { koy(ag, i, x, y - 0.02, z, w, w * (t === 2 ? 0.8 : 0.45 + 0.3 * r), w, r * 6.28); const k = H(x, z, 239); ag.setColorAt(i, _c.setRGB(0.85 + 0.35 * k, 0.86 + 0.32 * k, 0.86 + 0.2 * k)); } }
      ag.count = n; ag.instanceMatrix.needsUpdate = true; ag.instanceColor.needsUpdate = true;
    });
  }
  return {
    grup, engeller, hazir,
    guncelle(x, z) {
      const kar = globalThis.__agridaHavaU?.kar.value ?? 0, acik = kar < 0.35, D = Math.hypot(x - o.x, z - o.z); // karda örtülür (kayalar kalır, üstleri karlanır)
      for (const a of aglar) a.visible = acik;
      if (!dokular || !acik || D > o.R + LR + LG) { if (D > o.R + LR + LG) for (const q of bolgeler.values()) if (q.ag) q.ag.visible = false; return; }
      if (toprakM) { let en = null; for (const q of bolgeler.values()) { const u = Math.hypot(q.x - x, q.z - z) - LG * 0.7; if (q.ag) q.ag.visible = u < LR + 80; else if (u < LR && (!en || u < en.u)) en = { u, q }; } 
        if (en && !lekeIs) lekeIs = lekeKur(en.q); if (lekeIs) { const t = performance.now(); while (performance.now() - t < 2.5) if (lekeIs.next().done) { lekeIs = null; mx = 1e9; break; } return; } } // bölge karelere bölünür; bitince ot patikalara göre yenilenir
      if (D > o.R + 100 && !(taslik && x > taslik.kutu[0] - 60 && x < taslik.kutu[2] + 60 && z > taslik.kutu[1] - 60 && z < taslik.kutu[3] + 60)) return;
      if (!durum) { otKur(); return; }
      if (!is) { if (Math.hypot(x - mx, z - mz) < 12) return; mx = x; mz = z; is = yenile(x, z); }
      const t = performance.now(); while (performance.now() - t < 3) if (is.next().done) { is = null; break; }
    },
    dispose() { grup.traverse((n) => { if (n.isInstancedMesh) n.dispose(); n.geometry?.dispose?.(); }); },
  };
}
