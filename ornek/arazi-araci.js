// 4x4 arazi aracı (kodla, marka/logo yok): çift kabin pikap. Yüksek gövde, çamurluk dodikleri (geniş siyah kemerler),
// iri dişli arazi lastikleri (diş blokları ve yanak dişleri gerçekten çıkıntılı), siyah çelik jantlar (gümüş halka),
// çelik ön tampon + koruma demiri + vinç, şnorkel, tavan barı ve ışık çubuğu, kasada devrilme demiri ve ayakta yedek lastik,
// basamaklar, çamurluk lastikleri (dodik), içeride torpido, koltuklar ve dönen direksiyon (kabin kamerası için camlar saydam).
// Çizim çağrısı az: gövde tek ağ (köşe renkli), camlar, lambalar, direksiyon, lastikler ve jantlar (5'er örnekli ağ) → 6 çizim.
// Kir/çamur: gövde gölgelendiricisinde alttan yükselen çamur + sıçrama lekeleri + kuru toz (kirAyarla(çamur, toz), 0..1).
// Yerel eksen: +Z ileri, +X sol (sürücü tarafı), kök yerde (dinlenmede teker merkezi y = R).
// Sözleşme: araziAraciOlustur({ mobil, renk }) → { grup, govde, tekerlerAyarla(tk, donus, direksiyon), kirAyarla(c, t),
//   farlar(acik), icGorunum(acik), kabinGoz(v), kabinBak(v), arkaTekerDunya(i, v), R }
import * as THREE from './lib/three.module.js';

const R = 0.40, IZ = 0.80, AKS = 1.55; // teker yarıçapı, iz yarısı, dingil yarı aralığı

// köşe renkli geometri biriktirici: her parça kendi rengiyle tek geometride (tek malzeme = tek çizim)
class Toplayici {
  constructor() { this.P = []; this.N = []; this.C = []; }
  ekle(geo, renk, m = null) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (m) g.applyMatrix4(m);
    if (!g.attributes.normal) g.computeVertexNormals();
    const c = renk instanceof THREE.Color ? renk : new THREE.Color(renk), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      this.P.push(p.getX(i), p.getY(i), p.getZ(i));
      this.N.push(n.getX(i), n.getY(i), n.getZ(i));
      this.C.push(c.r, c.g, c.b);
    }
    if (g !== geo) g.dispose();
    geo.dispose();
    return this;
  }
  // dörtgen (a,b,c,d saat tersi, dışa bakan); ic verilirse arkası da (içeriden görünür, ayrı renkle)
  dortgen(a, b, c, d, renk, ic = null) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    const k = renk instanceof THREE.Color ? renk : new THREE.Color(renk);
    for (const q of [a, b, c, a, c, d]) { this.P.push(...q); this.N.push(nx, ny, nz); this.C.push(k.r, k.g, k.b); }
    if (ic) {
      const ki = ic instanceof THREE.Color ? ic : new THREE.Color(ic);
      for (const q of [a, c, b, a, d, c]) { this.P.push(...q); this.N.push(-nx, -ny, -nz); this.C.push(ki.r, ki.g, ki.b); }
    }
  }
  geometri() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.computeBoundingSphere();
    return g;
  }
}

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3();
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(1, 1, 1));
const kutu = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// iki nokta arası boru (koruma demiri, tavan barı, şnorkel)
function boru(T, a, b, r, renk, seg = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r, r, L, seg, 1, false);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  T.ekle(g, renk, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
}
// yan profil (z, y) şeklini X boyunca kalınlıkla uzat (merkez x0)
function profil(noktalar, kalinlik, x0 = 0, bevel = 0) {
  const s = new THREE.Shape();
  noktalar.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: kalinlik - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 2 });
  g.translate(0, 0, -(kalinlik - 2 * bevel) / 2);
  g.rotateY(-Math.PI / 2); // şekil x → +Z (ön), uzatma → X
  g.translate(x0, 0, 0);
  return g;
}
// teker kemeri yayı: merkez (zc, yc), yarıçap r, alttaki y sınırından kesilerek (önden arkaya ya da tersi)
function kemer(zc, yc, r, yAlt, tersten = false, adim = 9) {
  const a0 = Math.asin(Math.max(-1, Math.min(1, (yAlt - yc) / r)));
  const pts = [];
  for (let i = 0; i <= adim; i++) {
    const a = Math.PI - a0 - ((Math.PI - 2 * a0) * i) / adim; // arkadan (z küçük) öne
    pts.push([zc + r * Math.cos(a), yc + r * Math.sin(a)]);
  }
  return tersten ? pts.reverse() : pts;
}

// ---- dişli arazi lastiği (eksen X, merkezde) ----
function lastikGeometrisi(mobil) {
  const T = new Toplayici(), K = '#1c1c1d', D = '#232324';
  const prof = [[0.255, -0.128], [0.315, -0.142], [0.355, -0.14], [0.378, -0.122], [0.384, -0.1], [0.384, 0.1], [0.378, 0.122], [0.355, 0.14], [0.315, 0.142], [0.255, 0.128]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  T.ekle(new THREE.LatheGeometry(prof, mobil ? 18 : 26).rotateZ(Math.PI / 2), K);
  const N = mobil ? 16 : 22;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    for (const [s, ofs] of [[-1, 0], [1, 0.5]]) { // iki sıra, yarım adım kaydırılmış (zikzak) diş blokları
      const b = a + (ofs * Math.PI * 2) / N, r = 0.384 + 0.013;
      T.ekle(kutu(0.105, 0.03, 0.075), D, M(s * 0.058, Math.cos(b) * r, Math.sin(b) * r, b, 0, 0).multiply(M(0, 0, 0, 0, s * 0.38, 0)));
      if (!mobil) { // yanak dişi (omuzdan yanağa inen blok)
        const r2 = 0.362;
        T.ekle(kutu(0.035, 0.05, 0.06), D, M(s * 0.142, Math.cos(b) * r2, Math.sin(b) * r2, b, 0, 0));
      }
    }
  }
  const g = T.geometri();
  return g;
}
// ---- siyah çelik jant, gümüş kilit halkası, delikler, göbek ve bijonlar (eksen X, dış yüz +X) ----
function jantGeometrisi(mobil) {
  const T = new Toplayici(), X = (g) => g.rotateZ(-Math.PI / 2);
  T.ekle(X(new THREE.CylinderGeometry(0.252, 0.252, 0.25, mobil ? 12 : 18, 1, true)), '#1d1e20');           // iç namlu
  T.ekle(X(new THREE.CylinderGeometry(0.248, 0.248, 0.02, mobil ? 12 : 20)), '#26272a', M(0.1));          // disk yüzü
  T.ekle(X(new THREE.CylinderGeometry(0.256, 0.256, 0.035, mobil ? 12 : 20, 1, true)), '#9fa2a6', M(0.118)); // gümüş dudak
  const ring = new THREE.RingGeometry(0.205, 0.255, mobil ? 12 : 20).rotateY(Math.PI / 2);
  T.ekle(ring, '#b7babe', M(0.136));                                                                         // kilit halkası
  if (!mobil) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; T.ekle(X(new THREE.CylinderGeometry(0.009, 0.009, 0.014, 5)), '#e2e4e6', M(0.142, Math.cos(a) * 0.231, Math.sin(a) * 0.231)); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; T.ekle(X(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 8)), '#0b0b0c', M(0.112, Math.cos(a) * 0.162, Math.sin(a) * 0.162)); }
  T.ekle(X(new THREE.CylinderGeometry(0.08, 0.085, 0.06, 12)), '#4b4d51', M(0.13));                        // göbek
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; T.ekle(X(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 6)), '#c9ccd0', M(0.165, Math.cos(a) * 0.052, Math.sin(a) * 0.052)); }
  return T.geometri();
}

// gövde boyası için kir/çamur/toz gölgelendiricisi (nesne uzayı: kök yerde)
function kirEkle(m, U) {
  const once = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    once?.call(m, s, r);
    s.uniforms.uKir = U.uKir; s.uniforms.uToz = U.uToz;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vKP; uniform float uKir; uniform float uToz;
      float kH(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float kN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(kH(i), kH(i + vec3(1, 0, 0)), f.x), mix(kH(i + vec3(0, 1, 0)), kH(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(kH(i + vec3(0, 0, 1)), kH(i + vec3(1, 0, 1)), f.x), mix(kH(i + vec3(0, 1, 1)), kH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float kirOran = 0.0;
      {
        float n1 = kN(vKP * 3.3), n2 = kN(vKP * 13.0 + 5.0), n3 = kN(vKP * 31.0 + 1.7);
        float kemer = smoothstep(0.75, 0.35, abs(abs(vKP.z) - ${AKS.toFixed(2)})) * smoothstep(1.25, 0.6, vKP.y); // teker kemerleri çevresi daha çamurlu
        float sinir = 0.3 + uKir * 0.95 + kemer * uKir * 0.35;
        float camur = smoothstep(sinir + 0.12, sinir - 0.22, vKP.y + (n1 - 0.5) * 0.4) * smoothstep(0.0, 0.18, uKir);
        float sicrama = smoothstep(0.8 - uKir * 0.2, 0.86 - uKir * 0.2, n3 * 0.6 + n2 * 0.4) * smoothstep(sinir + 0.75, sinir, vKP.y) * smoothstep(0.05, 0.4, uKir);
        float ic = step(abs(vKP.x), 0.935) * step(1.205, vKP.y) * step(vKP.y, 1.84) * step(-0.92, vKP.z) * step(vKP.z, 0.94); // kabin içi temiz
        kirOran = clamp(camur * 0.94 + sicrama * 0.85, 0.0, 0.96) * (1.0 - ic);
        vec3 camurRenk = mix(vec3(0.20, 0.14, 0.09), vec3(0.37, 0.28, 0.19), n2 * 0.7 + (1.0 - camur) * 0.3);
        diffuseColor.rgb = mix(diffuseColor.rgb, camurRenk, kirOran);
        float toz = uToz * (0.3 + 0.7 * smoothstep(2.0, 0.25, vKP.y)) * (0.55 + 0.45 * n1) * (1.0 - ic * 0.8);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.63, 0.54, 0.42), clamp(toz, 0.0, 0.55));
        kirOran = max(kirOran, toz * 0.6);
      }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.97, kirOran);');
  };
  const anahtar = m.customProgramCacheKey?.bind(m);
  m.customProgramCacheKey = () => 'arazi-kir' + (anahtar ? anahtar() : '');
}

// lastik ve jant: konumdan bağımsız çamur sıvaması (diş aralarına dolan koyu çamur, kuruyunca açık toz)
function lastikKirEkle(m, U, guc) {
  const once = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    once?.call(m, s, r);
    s.uniforms.uKir = U.uKir; s.uniforms.uToz = U.uToz;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vLP; uniform float uKir; uniform float uToz;
      float lH(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        float n = lH(floor(vLP * 38.0)) * 0.6 + lH(floor(vLP * 11.0) + 3.0) * 0.4;
        float c = smoothstep(1.0 - uKir * 1.15, 1.05 - uKir * 1.15 + 0.25, n) * ${guc.toFixed(2)};
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.17, 0.12, 0.08), vec3(0.3, 0.22, 0.15), n), clamp(c, 0.0, 0.92));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.43, 0.34), clamp(uToz * 0.5 * ${guc.toFixed(2)} * (0.5 + n * 0.5), 0.0, 0.5));
      }`);
  };
  const anahtar = m.customProgramCacheKey?.bind(m);
  m.customProgramCacheKey = () => 'arazi-lastik' + guc + (anahtar ? anahtar() : '');
}

export function araziAraciOlustur({ mobil = false, renk = '#556240' } = {}) {
  const grup = new THREE.Group(); grup.name = 'arazi_araci';
  grup.rotation.order = 'YXZ';
  const BOYA = new THREE.Color(renk), SIYAH = '#1d1e1f', CELIK = '#2a2b2d', KOYU = '#141415', KROM = '#b5b8bc', IC = '#2d2e30', KOLTUK = '#3a3531', ASTAR = '#232323';
  const T = new Toplayici(), L = new Toplayici(), C = new Toplayici();
  const yb = 0.52; // gövde alt çizgisi

  // 1) burun + kabin alt gövdesi (ön teker kemeri oyuklu, kaput eğimli) — tek parça, hafif yuvarlatılmış
  T.ekle(profil([
    [-0.98, yb], ...kemer(AKS, R, 0.53, yb), [2.56, yb], [2.63, 0.62], [2.66, 0.96], [2.6, 1.1], [2.3, 1.15], [1.0, 1.19], [-0.98, 1.19],
  ], 1.84, 0, 0.03), BOYA);
  // kaput kabartması ve hava girişi
  T.ekle(kutu(0.78, 0.045, 1.05), BOYA, M(0, 1.185, 1.75, -0.03));
  T.ekle(kutu(0.5, 0.05, 0.05), KOYU, M(0, 1.2, 2.26, -0.03));
  // 2) kasa yan panelleri (arka teker kemeri oyuklu, ince), kasa içi astar, taban, teker yuvaları, bagaj kapağı
  for (const s of [1, -1]) {
    T.ekle(profil([[-1.0, yb], ...kemer(-AKS, R, 0.53, yb, true), [-2.6, yb], [-2.62, 1.23], [-1.0, 1.23]], 0.07, s * 0.885, 0.012), BOYA);
    T.ekle(kutu(0.012, 0.42, 1.56), ASTAR, M(s * 0.846, 1.02, -1.8));          // kasa iç astarı
    T.ekle(kutu(0.1, 0.035, 1.64), SIYAH, M(s * 0.88, 1.245, -1.8));            // kasa üst kenar kapağı (plastik)
    T.ekle(kutu(0.26, 0.3, 0.96), ASTAR, M(s * 0.71, 0.95, -AKS));              // içeri taşan teker yuvası
  }
  T.ekle(kutu(1.68, 0.04, 1.58), ASTAR, M(0, 0.8, -1.8));                       // kasa tabanı
  T.ekle(kutu(1.84, 0.68, 0.06), BOYA, M(0, 0.89, -2.6));                       // bagaj kapağı
  T.ekle(kutu(0.32, 0.06, 0.02), KOYU, M(0, 1.1, -2.635));                      // kapak kolu
  T.ekle(kutu(1.6, 0.012, 0.012), KOYU, M(0, 0.62, -2.632));                    // kapak alt çizgisi
  // 3) kabin (yan kenarlar içeri daralan; pencereler açık, camlar ayrı; içeriden tavan döşemesi)
  const yA = 1.19, yT = 1.86, zOA = 1.0, zAA = -0.98, zOT = 0.2, zAT = -0.88, eA = 0.9, eT = 0.79;
  const P0 = { FL: [eA, yA, zOA], FR: [-eA, yA, zOA], RL: [eA, yA, zAA], RR: [-eA, yA, zAA] };
  const P1 = { FL: [eT, yT, zOT], FR: [-eT, yT, zOT], RL: [eT, yT, zAT], RR: [-eT, yT, zAT] };
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // yüzey (bl, br, tr, tl) üzerinde (u, v) noktası
  const yuzNokta = (q, u, v) => lerp3(lerp3(q[0], q[1], u), lerp3(q[3], q[2], u), v);
  // pencereli yüzey: çerçeve şeritleri (boya, içi döşeme) + pencere boşluklarına cam (biraz içeride)
  function pencereliYuzey(q, pencereler, v0, v1) {
    const parca = (u0, u1, va, vb) => T.dortgen(yuzNokta(q, u0, va), yuzNokta(q, u1, va), yuzNokta(q, u1, vb), yuzNokta(q, u0, vb), BOYA, IC);
    parca(0, 1, 0, v0); parca(0, 1, v1, 1);
    let u = 0;
    for (const [a, b] of pencereler) { if (a > u) parca(u, a, v0, v1); u = b; C.dortgen(yuzNokta(q, a, v0), yuzNokta(q, b, v0), yuzNokta(q, b, v1), yuzNokta(q, a, v1), '#ffffff'); }
    if (u < 1) parca(u, 1, v0, v1);
  }
  pencereliYuzey([P0.FR, P0.FL, P1.FL, P1.FR], [[0.045, 0.955]], 0.06, 0.94);                    // ön cam
  pencereliYuzey([P0.RL, P0.RR, P1.RR, P1.RL], [[0.12, 0.88]], 0.22, 0.88);                    // arka cam
  pencereliYuzey([P0.FL, P0.RL, P1.RL, P1.FL], [[0.07, 0.5], [0.56, 0.9]], 0.08, 0.91);       // sol yan (ön ve arka kapı camı)
  pencereliYuzey([P0.RR, P0.FR, P1.FR, P1.RR], [[0.1, 0.44], [0.5, 0.93]], 0.08, 0.91);       // sağ yan
  T.dortgen(P1.FR, P1.FL, P1.RL, P1.RR, BOYA, '#5b5a57');                                       // tavan (içi döşeme)
  // kapı çizgileri, kollar, aynalar, basamaklar
  for (const s of [1, -1]) {
    const xd = s * 0.925;
    for (const z of [0.98, 0.02, -0.96]) T.ekle(kutu(0.012, 0.62, 0.014), KOYU, M(xd, 0.86, z));
    T.ekle(kutu(0.012, 0.012, 1.94), KOYU, M(xd, 0.58, 0.01));
    for (const z of [0.18, -0.78]) T.ekle(kutu(0.03, 0.035, 0.15), SIYAH, M(xd + s * 0.012, 1.08, z));
    T.ekle(kutu(0.13, 0.05, 0.05), SIYAH, M(s * 0.96, 1.3, 0.86));
    T.ekle(kutu(0.05, 0.2, 0.26), SIYAH, M(s * 1.04, 1.36, 0.84));
    T.ekle(kutu(0.012, 0.16, 0.22), '#7d8890', M(s * 1.066, 1.36, 0.84));        // ayna camı (mat)
    T.ekle(kutu(0.2, 0.05, 1.86), SIYAH, M(s * 1.0, 0.45, 0.0));                // yan basamak
    T.ekle(kutu(0.18, 0.012, 1.8), '#3a3b3d', M(s * 1.0, 0.478, 0.0));          // basamak kaymaz yüzeyi
    for (const z of [-0.7, 0.7]) T.ekle(kutu(0.14, 0.08, 0.05), KOYU, M(s * 0.92, 0.47, z));
  }
  // 4) çamurluk dodikleri (geniş siyah kemerler) ve çamurluk lastikleri
  for (const s of [1, -1]) for (const zc of [AKS, -AKS]) {
    const sh = new THREE.Shape(), r1 = 0.505, r2 = 0.6, a0 = 0.16, a1 = Math.PI - 0.16;
    sh.absarc(0, 0, r2, a0, a1, false); sh.absarc(0, 0, r1, a1, a0, true); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.11, bevelEnabled: false, curveSegments: 10 });
    g.rotateY(-Math.PI / 2); // şekil x → +Z
    T.ekle(g, SIYAH, M(s > 0 ? 1.04 : -0.93, R, zc)); // uzatma −x yönünde: sol (1.04→0.93), sağ (−0.93→−1.04)
    T.ekle(kutu(0.3, 0.32, 0.022), '#151515', M(s * IZ, 0.33, zc - 0.62));   // dodik (arkada)
  }
  // 5) ön yüz: ızgara, farlar, sinyaller, sis lambaları; çelik tampon, vinç, kancalar, koruma demiri
  T.ekle(kutu(1.3, 0.36, 0.05), KOYU, M(0, 0.86, 2.655));
  for (const dy of [-0.1, 0, 0.1]) T.ekle(kutu(1.24, 0.035, 0.03), '#4a4c50', M(0, 0.86 + dy, 2.675));
  T.ekle(kutu(0.04, 0.32, 0.035), '#4a4c50', M(0, 0.86, 2.676));
  for (const s of [1, -1]) {
    T.ekle(kutu(0.34, 0.2, 0.04), KOYU, M(s * 0.72, 0.98, 2.64));
    L.ekle(kutu(0.3, 0.15, 0.03), '#f4efe0', M(s * 0.72, 0.985, 2.66));        // far
    L.ekle(kutu(0.12, 0.06, 0.03), '#ff9a2a', M(s * 0.72, 0.85, 2.66));        // sinyal
    L.ekle(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 10).rotateX(Math.PI / 2), '#f1ead2', M(s * 0.72, 0.6, 2.82)); // sis
  }
  T.ekle(kutu(1.96, 0.26, 0.24), CELIK, M(0, 0.6, 2.7));                         // çelik ön tampon
  for (const s of [1, -1]) T.ekle(kutu(0.3, 0.2, 0.2), CELIK, M(s * 0.95, 0.66, 2.6, 0, s * 0.45));
  T.ekle(new THREE.CylinderGeometry(0.075, 0.075, 0.5, 10).rotateZ(Math.PI / 2), '#2f3033', M(0, 0.6, 2.85)); // vinç tamburu
  T.ekle(kutu(0.16, 0.08, 0.06), '#59595b', M(0, 0.6, 2.93));                   // vinç kılavuzu
  for (const s of [1, -1]) T.ekle(new THREE.TorusGeometry(0.045, 0.014, 6, 10), '#c3262b', M(s * 0.55, 0.62, 2.84, 0, Math.PI / 2)); // kancalar
  for (const s of [1, -1]) boru(T, [s * 0.42, 0.72, 2.86], [s * 0.4, 1.13, 2.8], 0.034, SIYAH);
  boru(T, [0.43, 1.13, 2.8], [-0.43, 1.13, 2.8], 0.034, SIYAH);
  boru(T, [0.66, 0.93, 2.83], [-0.66, 0.93, 2.83], 0.028, SIYAH);
  for (const s of [1, -1]) boru(T, [s * 0.42, 1.12, 2.8], [s * 0.66, 0.93, 2.83], 0.028, SIYAH);
  // plaka (Türkiye biçimi, yazısız: mavi TR şeridi)
  T.ekle(kutu(0.5, 0.11, 0.012), '#f2f1ea', M(0, 0.745, 2.83));
  T.ekle(kutu(0.06, 0.11, 0.014), '#1f4ea3', M(0.22, 0.745, 2.831));
  // 6) arka: stoplar, tampon + basamak, çeki demiri, plaka, egzoz
  for (const s of [1, -1]) {
    T.ekle(kutu(0.1, 0.36, 0.04), KOYU, M(s * 0.87, 1.0, -2.63));
    L.ekle(kutu(0.08, 0.2, 0.03), '#d42a1f', M(s * 0.87, 1.06, -2.65));
    L.ekle(kutu(0.08, 0.07, 0.03), '#ff9a2a', M(s * 0.87, 0.92, -2.65));
    L.ekle(kutu(0.08, 0.05, 0.03), '#f2f0e8', M(s * 0.87, 0.86, -2.65));
  }
  T.ekle(kutu(1.9, 0.18, 0.2), CELIK, M(0, 0.53, -2.7));
  T.ekle(kutu(0.5, 0.03, 0.16), '#3a3b3d', M(0, 0.625, -2.72));
  T.ekle(kutu(0.08, 0.08, 0.26), CELIK, M(0, 0.46, -2.88));
  T.ekle(new THREE.SphereGeometry(0.04, 8, 6), KROM, M(0, 0.53, -2.97));
  T.ekle(kutu(0.5, 0.11, 0.012), '#f2f1ea', M(0, 0.74, -2.635));
  T.ekle(kutu(0.06, 0.11, 0.014), '#1f4ea3', M(0.22, 0.74, -2.636));
  T.ekle(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 8).rotateX(Math.PI / 2), '#5a5a5c', M(-0.62, 0.38, -2.55));
  // 7) şasi (alttan görünür): kirişler, akslar, diferansiyel, yakıt deposu, egzoz borusu
  for (const s of [1, -1]) T.ekle(kutu(0.1, 0.18, 4.7), KOYU, M(s * 0.46, 0.47, 0.05));
  for (const zc of [AKS, -AKS]) {
    T.ekle(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 8).rotateZ(Math.PI / 2), '#222324', M(0, R, zc));
    T.ekle(new THREE.SphereGeometry(0.15, 10, 8), '#262729', M(0, R, zc + (zc > 0 ? -0.05 : 0.05)));
  }
  T.ekle(new THREE.CylinderGeometry(0.04, 0.04, 3.0, 6).rotateX(Math.PI / 2), '#2a2a2b', M(0, 0.38, 0));  // kardan mili
  T.ekle(kutu(0.6, 0.24, 0.7), '#202122', M(-0.3, 0.42, -0.6));
  T.ekle(new THREE.CylinderGeometry(0.03, 0.03, 4.0, 6).rotateX(Math.PI / 2), '#47484a', M(-0.62, 0.36, -0.55));
  T.ekle(kutu(1.3, 0.04, 1.2), KOYU, M(0, 0.52, 1.9));                           // karter koruması
  // 8) şnorkel (sağ ön çamurluktan A direğine, tavana kadar)
  boru(T, [-0.95, 1.08, 1.28], [-0.95, 1.2, 1.2], 0.05, SIYAH);
  boru(T, [-0.95, 1.2, 1.2], [-0.88, 1.86, 0.36], 0.045, SIYAH);
  T.ekle(kutu(0.13, 0.13, 0.2), SIYAH, M(-0.87, 1.92, 0.36));
  // 9) tavan barı ve ışık çubuğu
  for (const s of [1, -1]) {
    T.ekle(kutu(0.04, 0.04, 1.08), SIYAH, M(s * 0.68, 1.95, -0.34));
    for (const z of [0.12, -0.8]) T.ekle(kutu(0.05, 0.08, 0.06), SIYAH, M(s * 0.68, 1.9, z));
  }
  for (const z of [0.05, -0.34, -0.72]) T.ekle(kutu(1.4, 0.03, 0.04), SIYAH, M(0, 1.975, z));
  T.ekle(kutu(1.16, 0.11, 0.08), KOYU, M(0, 2.0, 0.17));
  for (let i = 0; i < 4; i++) L.ekle(new THREE.CylinderGeometry(0.042, 0.042, 0.02, 10).rotateX(Math.PI / 2), '#f6f2e4', M(-0.42 + i * 0.28, 2.0, 0.215));
  // 10) kasada devrilme demiri ve yedek lastik yuvası
  for (const s of [1, -1]) {
    boru(T, [s * 0.8, 1.24, -1.1], [s * 0.78, 1.78, -1.12], 0.04, SIYAH);
    boru(T, [s * 0.78, 1.76, -1.12], [s * 0.8, 1.24, -1.55], 0.032, SIYAH);
  }
  boru(T, [0.79, 1.78, -1.12], [-0.79, 1.78, -1.12], 0.04, SIYAH);
  T.ekle(kutu(0.5, 0.04, 0.06), '#d8a21c', M(0, 1.27, -1.32));                   // yedek lastik kayışı (sarı)
  // 11) iç mekân: torpido, gösterge, orta konsol, koltuklar, arka sıra, direksiyon mili
  T.ekle(kutu(1.68, 0.14, 0.28), IC, M(0, 1.26, 0.66));
  T.ekle(kutu(0.3, 0.08, 0.04), '#121314', M(0.4, 1.35, 0.7, -0.5));
  T.ekle(kutu(0.24, 0.16, 0.7), IC, M(0, 1.24, 0.2));
  for (const s of [1, -1]) {
    T.ekle(kutu(0.5, 0.1, 0.5), KOLTUK, M(s * 0.42, 1.25, 0.08));
    T.ekle(kutu(0.5, 0.5, 0.1), KOLTUK, M(s * 0.42, 1.48, -0.2, -0.12));
    T.ekle(kutu(0.26, 0.13, 0.09), KOLTUK, M(s * 0.42, 1.77, -0.24, -0.12));
  }
  T.ekle(kutu(1.5, 0.1, 0.46), KOLTUK, M(0, 1.25, -0.62));
  T.ekle(kutu(1.5, 0.48, 0.1), KOLTUK, M(0, 1.5, -0.87, -0.08));
  T.ekle(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6).rotateX(Math.PI / 2 - 0.62), '#111', M(0.4, 1.33, 0.72));

  // ---- malzemeler ve ağlar ----
  const U = { uKir: { value: 0 }, uToz: { value: 0 } };
  const govdeM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.18 });
  kirEkle(govdeM, U);
  const govde = new THREE.Mesh(T.geometri(), govdeM);
  govde.castShadow = true; govde.receiveShadow = true; govde.name = 'arazi_govde';
  const camM = new THREE.MeshStandardMaterial({ color: '#1c2a32', roughness: 0.06, metalness: 0.4, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  const cam = new THREE.Mesh(C.geometri(), camM);
  cam.renderOrder = 2; cam.name = 'arazi_cam';
  const lambaM = new THREE.MeshBasicMaterial({ vertexColors: true });
  lambaM.color.setScalar(0.85);
  const lamba = new THREE.Mesh(L.geometri(), lambaM); lamba.name = 'arazi_lamba';
  // direksiyon (dönen): halka + 3 kol
  const D = new Toplayici();
  D.ekle(new THREE.TorusGeometry(0.19, 0.022, 6, mobil ? 14 : 22), '#141414');
  for (const a of [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6]) D.ekle(kutu(0.17, 0.028, 0.02), '#2a2a2a', M(Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0, 0, 0, a));
  D.ekle(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10).rotateX(Math.PI / 2), '#202020');
  const direksiyon = new THREE.Mesh(D.geometri(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  const dirKok = new THREE.Group();
  dirKok.position.set(0.4, 1.44, 0.6); dirKok.rotation.x = -0.62; // eğik kolon
  dirKok.add(direksiyon);
  grup.add(govde, cam, lamba, dirKok);

  // lastikler ve jantlar: 4 teker + 1 yedek (kasada ayakta), örnekli ağ
  const lastikM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0 });
  const jantM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.45 });
  lastikKirEkle(lastikM, U, 1.0); lastikKirEkle(jantM, U, 0.7);
  const lastikler = new THREE.InstancedMesh(lastikGeometrisi(mobil), lastikM, 5);
  const jantlar = new THREE.InstancedMesh(jantGeometrisi(mobil), jantM, 5);
  for (const m of [lastikler, jantlar]) { m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; grup.add(m); }
  lastikler.name = 'arazi_lastik'; jantlar.name = 'arazi_jant';
  const yedekM = M(0, 0.82 + R, -1.27, 0, Math.PI / 2, 0); // kasada, jant arkaya bakar
  lastikler.setMatrixAt(4, yedekM); jantlar.setMatrixAt(4, yedekM);

  const TEK = [[IZ, AKS], [-IZ, AKS], [IZ, -AKS], [-IZ, -AKS]];
  const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
  const donusAci = [0, 0, 0, 0];

  return {
    grup, govde, R,
    malzemeler: { govdeM, camM, lambaM, lastikM, jantM },
    // tk: [{ yt }] süspansiyondan teker yükseklikleri (yerel), donus: [teker dönüş hızı m/s * dt] yerine toplam açı farkı, dir: ön teker açısı
    tekerlerAyarla(ytler, dAci, dir, dirSimit = 0) {
      for (let i = 0; i < 4; i++) {
        donusAci[i] += dAci[i] ?? dAci;
        const [x, z] = TEK[i], sag = x < 0, yt = ytler[i] ?? R;
        _m.makeTranslation(x + (sag ? -0.02 : 0.02), yt, z);
        _m2.makeRotationY((z > 0 ? dir : 0) + (sag ? Math.PI : 0)); _m.multiply(_m2);
        _m2.makeRotationX(sag ? -donusAci[i] : donusAci[i]); _m.multiply(_m2);
        lastikler.setMatrixAt(i, _m); jantlar.setMatrixAt(i, _m);
      }
      lastikler.instanceMatrix.needsUpdate = true; jantlar.instanceMatrix.needsUpdate = true;
      direksiyon.rotation.z = dirSimit;
    },
    // c: çamur (0..1), t: kuru toz (0..1)
    kirAyarla(c, t = 0) {
      U.uKir.value = c; U.uToz.value = t;
    },
    farlar(acik, guc = 1) { lambaM.color.setScalar(acik ? 1.2 + 0.6 * guc : 0.85); },
    icGorunum(acik) { camM.opacity = acik ? 0.14 : 0.55; },
    kabinGoz(v) { return v.set(0.4, 1.7, -0.04).applyMatrix4(grup.matrixWorld); },
    kabinBak(v, aci = 0, egim = 0) { return v.set(0.4 + Math.sin(aci) * 10, 1.58 + egim * 10, -0.04 + Math.cos(aci) * 10).applyMatrix4(grup.matrixWorld); },
    tekerDunya(i, v, ytler) { const [x, z] = TEK[i]; return v.set(x, (ytler?.[i] ?? R) - R + 0.05, z).applyMatrix4(grup.matrixWorld); },
  };
}
