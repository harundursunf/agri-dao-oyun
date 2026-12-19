// Av sahası bitki ve donatı geometrileri (kodla; dış model yok). Hepsi köşe renkli, birleşik tek geometri → InstancedMesh.
//  · Sarıçam (Pinus sylvestris; Doğu Anadolu'nun çamı, ör. Sarıkamış): üstte turuncu, altta koyu kabuk; kat kat sarkık dal
//    katları (yıldız kenarlı etek). Karda katların üstü beyazlar (stiller/ortak.js kar örtüsü yüzey normaline bakar).
//  · Kavak (Populus nigra, ova ve dere kenarı): ince uzun gövde, dik yukarı dallar; yaprak kümesi ayrı (kışın gizlenir).
//  · Meşe: kısa gövde, yayvan taç; yaprak kümesi ayrı (kışın kuru yapraklar bir kısmında kalır).
//  · Uzak sürümler (az üçgenli), çalı, kaya, kütük, devrik ağaç, odun yığını, ağaç kulesi (pusu kulesi).
// Yaprak ve çalı renkleri nötrdür (açık gri); mevsim tonu InstancedMesh örnek rengiyle verilir (yeniden derleme yok).
import * as THREE from './lib/three.module.js';

// av sahasının ortak gök ışığı (gölgedeki yüzlere eklenen; saate ve kara göre av-saha.js her kare yazar)
export const AV_ORTAM = { value: new THREE.Color(0.12, 0.13, 0.15) };
export function ortamIsigi(m, k = 1.2) {
  const eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => {
    eski?.(s, r);
    s.uniforms.uAvOrtam = AV_ORTAM;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uAvOrtam;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nreflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * ${k.toFixed(2)} + diffuseColor.rgb * uAvOrtam;`);
  };
  m.customProgramCacheKey = () => (anahtar ? anahtar() : '') + 'avOrt' + k;
  return m;
}
// yükseklerde yer yer tutmuş kar: kar çizgisinin (AV_KAR, m) üstünde, gürültülü lekeler; kuzeye bakan yüzde daha çok,
// yukarı bakan yüzeye oturur. dokuEkle'nin kar karışımıyla birleşir (pürüz ve parlaklık aynı). taban: saydam katmanda leke opak
export const AV_KAR = { value: 9999 };
export function karLekesiEkle(m, taban = false) {
  const eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => {
    eski?.(s, r);
    s.uniforms.uKarHatti = AV_KAR;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uKarHatti;')
      .replace('#include <roughnessmap_fragment>', `{
        float kn = dkF(vDk.xz / 13.0 + 2.7), kn2 = dkN(vDk.xz / 4.0 + 7.1);
        float yuk = (vDk.y - uKarHatti) / 90.0 + (kn - 0.5) * 2.8 + (kn2 - 0.5) * 0.35 + clamp(-vDkN.z, 0.0, 1.0) * 0.55; // kuzeye bakan yamaçta daha çok
        float lk = smoothstep(0.12, 0.3, yuk) * smoothstep(0.35, 0.65, vDkN.y);
        ${taban ? 'lk *= smoothstep(0.0, 0.3, vColor.a); // bölge kenarında ve yolda söner' : ''}
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.99) * (0.93 + 0.07 * kn), lk);
        ${taban ? 'diffuseColor.a = max(diffuseColor.a, lk);' : ''}
        dkKarM = max(dkKarM, lk);
      }
      #include <roughnessmap_fragment>`);
  };
  m.customProgramCacheKey = () => (anahtar ? anahtar() : '') + 'karL' + (taban ? 't' : '');
  return m;
}
// Kışın çam dallarına oturan kar (fotoğraf dal kartları): gerçek ladinde kar her dalın üstünde öbek öbek durur, iğne uçları
// kenarlardan çıkar; ağaç koyu, mavimsi yeşile döner. Dalın dolu ortası dokunun bulanık (üst kat) saydamlığından bulunur:
// orası karla dolar (iğne aralarını da kapatır), kenarlar yeşil kalır. Dünya konumlu gürültü öbekleri düzensizleştirir;
// dal dibi (gölgede, üst dalın altında) az, ucu çok kar tutar (köşe rengi: av-agac-kart.js ton). Kar miktarı hava karıyla.
// Uzaklaştıkça doku küçük katlardan okunur, bulanık saydamlık her yerde aynılaşır: öbek maskesi yerini düzgün bir kar
// oranına bırakır (uzaktaki ağaç da karlı görünür, yeşile dönmez). en, boy: dokunun piksel ölçüsü (kat hesabı için)
export function dalKariEkle(m, en = 1536, boy = 512) {
  const eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => {
    eski?.(s, r);
    s.fragmentShader = s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
      float dalKar = 0.0;
      #ifdef USE_MAP
      { float ka = smoothstep(0.08, 0.6, uHavaKar);
        if (ka > 0.01) {
          float dolu = texture2D(map, vMapUv, 3.2).a;
          float gn = dkN(vDk.xz * 1.3 + vDk.y * 0.7 + 3.1), gn2 = dkN(vDk.xz * 5.0 - vDk.y * 2.0);
          dalKar = smoothstep(0.40, 0.66, dolu * (0.52 + 0.7 * gn) + (gn2 - 0.5) * 0.16) * ka;
          diffuseColor.a = max(diffuseColor.a, dalKar * smoothstep(0.28, 0.5, dolu));
          vec2 dtx = vMapUv * vec2(${en.toFixed(1)}, ${boy.toFixed(1)}), dx = dFdx(dtx), dy = dFdy(dtx);
          float uzakO = smoothstep(1.2, 3.2, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)) + 1e-6));
          dalKar = mix(dalKar, ka * (0.22 + 0.36 * gn), uzakO);
        } }
      #endif`)
      .replace('#include <roughnessmap_fragment>', `{
        float ka = smoothstep(0.08, 0.6, uHavaKar);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.50, 0.60, 0.60), ka);          // kışın iğneler koyu, mavimsi
        #ifdef USE_COLOR
        float dk = dalKar * (0.4 + 0.6 * smoothstep(0.4, 0.95, vColor.r));
        vec3 dkR = vec3(0.93, 0.94, 0.96) * (0.72 + 0.28 * vColor.r);
        #else
        float dk = dalKar; vec3 dkR = vec3(0.93, 0.94, 0.96);
        #endif
        diffuseColor.rgb = mix(diffuseColor.rgb, dkR, dk);
        dkKarM = max(dkKarM, dk);
      }
      #include <roughnessmap_fragment>`);
  };
  m.customProgramCacheKey = () => (anahtar ? anahtar() : '') + 'dalKar4' + en;
  return m;
}
export function rastgele(tohum) { let s = tohum >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = (h) => new THREE.Color(h);
const _c = new THREE.Color(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();

// Köşe biriktirici (indekssiz): üçgen, hazır geometri, normal işlevi
export class Biriktir {
  constructor() { this.P = []; this.N = []; this.C = []; }
  get bos() { return this.P.length === 0; }
  // üç köşe; renkler Color; normaller verilmezse yüz normali
  ucgen(a, b, c, ca, cb = ca, cc = ca, na = null, nb = null, nc = null) {
    if (!na) {
      _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _b.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
      _n.crossVectors(_a, _b).normalize(); na = nb = nc = [_n.x, _n.y, _n.z];
    }
    for (const [p, cl, nn] of [[a, ca, na], [b, cb, nb], [c, cc, nc]]) { this.P.push(p[0], p[1], p[2]); this.N.push(nn[0], nn[1], nn[2]); this.C.push(cl.r, cl.g, cl.b); }
  }
  // geo: BufferGeometry; renk: Color ya da (x, y, z, i) => Color; m: Matrix4; normalF: (p, n) => n (yerinde)
  ekle(geo, renk, m = null, normalF = null) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (m) g.applyMatrix4(m);
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position, nor = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      _n.set(nor.getX(i), nor.getY(i), nor.getZ(i));
      if (normalF) normalF(_v.set(x, y, z), _n);
      const c = typeof renk === 'function' ? renk(x, y, z, i) : renk;
      this.P.push(x, y, z); this.N.push(_n.x, _n.y, _n.z); this.C.push(c.r, c.g, c.b);
    }
    if (g !== geo) g.dispose();
    geo.dispose();
    return this;
  }
  // a → b arası konik boru (dal, ayak, namlu…)
  boru(a, b, r0, r1, renk, seg = 5, acik = true) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
    if (L < 1e-4) return this;
    const g = new THREE.CylinderGeometry(r1, r0, L, seg, 1, acik);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    return this.ekle(g, renk, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  }
  geometri() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

const oyna = (c, r, g = 0.09) => _c.copy(c).multiplyScalar(1 - g + r() * g * 2);
const karis = (a, b, t) => new THREE.Color().copy(a).lerp(b, Math.min(1, Math.max(0, t)));

// ---------------- Sarıçam ----------------
export const CAM_BOY = 15; // geometrinin boyu (m); örnek ölçeği 0,7–1,3
const CAM_K = { kabukAlt: R('#5a4a3e'), kabukUst: R('#b4703f'), ic: R('#1b2d1c'), orta: R('#2a4529'), uc: R('#476a3a'), alt: R('#17261a') };
function gövdeEkle(B, r, H, rAlt, rUst, seg, renkF) {
  B.ekle(new THREE.CylinderGeometry(rUst, rAlt, H, seg, 4, true).translate(0, H / 2, 0), (x, y) => renkF(y), null);
  B.ekle(new THREE.CylinderGeometry(rAlt, rAlt * 1.45, 0.55, seg, 1, true).translate(0, 0.2, 0), (x, y) => renkF(y)); // kök genişlemesi
}
export function camGovdeGeometrisi(ayrinti = 1) { // yalnız gövde (dal kartlı çam için, av-agac-kart.js)
  const B = new Biriktir(), r = rastgele(101), H = CAM_BOY;
  gövdeEkle(B, r, H * 0.95, 0.3, 0.09, ayrinti > 0.7 ? 7 : 5, (y) => karis(CAM_K.kabukAlt, CAM_K.kabukUst, (y / H - 0.3) / 0.35));
  return B.geometri();
}
export function camGeometrisi(ayrinti = 1, govdeli = true) {
  const B = new Biriktir(), r = rastgele(101), H = CAM_BOY;
  if (govdeli) gövdeEkle(B, r, H * 0.95, 0.3, 0.09, ayrinti > 0.7 ? 7 : 5, (y) => karis(CAM_K.kabukAlt, CAM_K.kabukUst, (y / H - 0.3) / 0.35));

  const T = ayrinti > 0.7 ? 9 : 6, N = ayrinti > 0.7 ? 11 : 8;
  const merkezY = H * 0.68;
  const yumusat = (p, n) => { // yüz normali + taç merkezinden dışarı + biraz yukarı: hacimli, yumuşak ışık
    _a.set(p.x, (p.y - merkezY) * 0.35, p.z).normalize();
    n.multiplyScalar(0.55).addScaledVector(_a, 0.45); n.y += 0.12; n.normalize();
  };
  for (let k = 0; k < T; k++) {
    const t = k / (T - 1), y = H * (0.34 + 0.6 * t);
    const Rk = (2.75 * Math.pow(1 - t, 1.1) + 0.5) * (0.86 + 0.28 * r()), sark = Rk * 0.34, tepe = y + 0.42 + Rk * 0.12;
    const a0 = r() * Math.PI * 2, kenar = [], orta = [];
    for (let j = 0; j < N; j++) {
      const a = a0 + (j / N) * Math.PI * 2 + (r() - 0.5) * 0.28, rr = Rk * (j % 2 ? 0.72 : 1) * (0.88 + 0.24 * r());
      kenar.push([Math.cos(a) * rr, y - sark * (0.75 + 0.5 * r()), Math.sin(a) * rr]);
      orta.push([Math.cos(a) * rr * 0.5, y + 0.06 + (r() - 0.5) * 0.12, Math.sin(a) * rr * 0.5]);
    }
    const ust = [0, tepe, 0], dip = [0, y - sark * 0.55, 0];
    const tri = (a, b, c, ca, cb, cc) => {
      _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _b.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); _n.crossVectors(_a, _b).normalize();
      const ns = [a, b, c].map((p) => { const n = _n.clone(); yumusat(_v.set(p[0], p[1], p[2]), n); return [n.x, n.y, n.z]; });
      B.ucgen(a, b, c, ca, cb, cc, ns[0], ns[1], ns[2]);
    };
    for (let j = 0; j < N; j++) {
      const j2 = (j + 1) % N, ic = oyna(CAM_K.ic, r).clone(), om = oyna(CAM_K.orta, r).clone(), o2 = oyna(CAM_K.orta, r).clone();
      const u1 = oyna(j % 2 ? CAM_K.orta : CAM_K.uc, r, 0.12).clone(), u2 = oyna(j2 % 2 ? CAM_K.orta : CAM_K.uc, r, 0.12).clone();
      tri(ust, orta[j2], orta[j], ic, o2, om);
      tri(orta[j], orta[j2], kenar[j2], om, o2, u2);
      tri(orta[j], kenar[j2], kenar[j], om, u2, u1);
      B.ucgen(kenar[j], kenar[j2], dip, CAM_K.alt, CAM_K.alt, CAM_K.ic); // alt yüz (aşağıdan bakınca boşluk görünmesin)
    }
  }
  const sivri = new THREE.ConeGeometry(0.42, 1.6, 6, 1, true).translate(0, H * 0.94 + 0.95, 0);
  B.ekle(sivri, (x, y) => karis(CAM_K.orta, CAM_K.uc, (y - H * 0.94) / 1.8));
  return B.geometri();
}
export function camUzakGeometrisi() { // 3 katlı dört yüzlü piramit (katlar 45° dönük) + üç yüzlü gövde: ~18 üçgen
  const B = new Biriktir(), H = CAM_BOY;
  B.ekle(new THREE.CylinderGeometry(0.12, 0.3, H * 0.5, 3, 1, true).translate(0, H * 0.25, 0), CAM_K.kabukAlt);
  [[0.3, 0.68, 3.0, CAM_K.orta], [0.52, 0.86, 2.1, R('#2f4d2d')], [0.72, 1.04, 1.2, R('#3a5a35')]].forEach(([y0, y1, rr, c], k) => {
    const h = (y1 - y0) * H, g = new THREE.ConeGeometry(rr, h, 4, 1, true).rotateY(k * Math.PI / 4).translate(0, y0 * H + h / 2, 0);
    B.ekle(g, (x, y) => karis(CAM_K.alt, c, (y - y0 * H) / (h * 0.5)));
  });
  return B.geometri();
}

// ---------------- Kavak ----------------
export const KAVAK_BOY = 19;
const KAVAK_K = { kabukAlt: R('#7e786c'), kabukUst: R('#aaa498'), dal: R('#7a7266') };
export function kavakGovdeGeometrisi(ayrinti = 1) {
  const B = new Biriktir(), r = rastgele(202), H = KAVAK_BOY;
  gövdeEkle(B, r, H * 0.9, 0.32, 0.07, ayrinti > 0.7 ? 7 : 5, (y) => karis(KAVAK_K.kabukAlt, KAVAK_K.kabukUst, y / (H * 0.5)));
  const n = ayrinti > 0.7 ? 26 : 14;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), y = H * (0.14 + 0.76 * t) + (r() - 0.5) * 0.8, a = i * 2.399 + r() * 0.6;
    const L = (1.6 + 3.0 * Math.sin(Math.PI * (0.12 + 0.8 * t))) * (0.8 + 0.4 * r()), acik = 0.28 + 0.22 * (1 - t) + r() * 0.1;
    const rx = Math.cos(a) * 0.12, rz = Math.sin(a) * 0.12, uc = [rx + Math.cos(a) * Math.sin(acik) * L, y + Math.cos(acik) * L, rz + Math.sin(a) * Math.sin(acik) * L];
    B.boru([rx, y, rz], uc, 0.075 * (1.1 - t * 0.6), 0.015, KAVAK_K.dal, 4);
    if (ayrinti > 0.7) for (let k = 0; k < 2; k++) { // ince sürgünler
      const s = 0.45 + k * 0.25, b0 = [rx + (uc[0] - rx) * s, y + (uc[1] - y) * s, rz + (uc[2] - rz) * s], aa = a + (k ? 0.9 : -0.9);
      B.boru(b0, [b0[0] + Math.cos(aa) * 0.6, b0[1] + 1.1, b0[2] + Math.sin(aa) * 0.6], 0.025, 0.008, KAVAK_K.dal, 3);
    }
  }
  return B.geometri();
}
// Yaprak kümesi: tek tek bozulmuş küreler (yapraklı, topak görünüş); renk yalnız parlaklık, ton örnek renginden
function topakEkle(B, r, cx, cy, cz, rx, ry, rz, ayrinti, parlak = 0.85) {
  const g = new THREE.IcosahedronGeometry(1, ayrinti > 0.7 ? 1 : 0), p = g.attributes.position, boz = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!boz.has(k)) boz.set(k, 0.78 + r() * 0.44);
    const s = boz.get(k); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s);
  }
  const m = new THREE.Matrix4().compose(new THREE.Vector3(cx, cy, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)), new THREE.Vector3(rx, ry, rz));
  B.ekle(g, (x, y, z) => { const t = (y - (cy - ry)) / (2 * ry); _c.setScalar(Math.min(1, (0.55 + 0.4 * t) * parlak * (0.9 + r() * 0.2))); return _c; }, m,
    (pp, n) => { n.set((pp.x - cx) / rx, (pp.y - cy) / ry + 0.25, (pp.z - cz) / rz).normalize(); });
}
export function kavakYaprakGeometrisi(ayrinti = 1) {
  const B = new Biriktir(), r = rastgele(203), H = KAVAK_BOY, n = ayrinti > 0.7 ? 10 : 6;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), y = H * (0.3 + 0.62 * t), R0 = 1.9 * Math.pow(Math.sin(Math.PI * (0.2 + 0.78 * t)), 0.7) + 0.5;
    const a = r() * 6.28, o = R0 * 0.3 * r();
    topakEkle(B, r, Math.cos(a) * o, y, Math.sin(a) * o, R0 * (0.9 + 0.2 * r()), R0 * 1.55, R0 * (0.9 + 0.2 * r()), ayrinti, 0.8 + 0.2 * t);
  }
  return B.geometri();
}
// kışın uzaktaki yapraksız kavak ve meşe: gövde + birkaç ince dal (dal silueti; gri iğ gibi durmasın)
export function kavakCiplakUzakGeometrisi() {
  const B = new Biriktir(), r = rastgele(211), H = KAVAK_BOY;
  B.ekle(new THREE.CylinderGeometry(0.06, 0.3, H * 0.92, 4, 1, true).translate(0, H * 0.46, 0), KAVAK_K.kabukAlt);
  for (let i = 0; i < 4; i++) {
    const t = i / 3, y = H * (0.24 + 0.6 * t), a = i * 2.399, L = (2.2 + 2.8 * Math.sin(Math.PI * (0.15 + 0.8 * t))) * (0.85 + 0.3 * r()), acik = 0.32 + 0.15 * (1 - t);
    B.boru([0, y, 0], [Math.cos(a) * Math.sin(acik) * L, y + Math.cos(acik) * L, Math.sin(a) * Math.sin(acik) * L], 0.07, 0.02, KAVAK_K.dal, 3);
  }
  return B.geometri();
}
export function meseCiplakUzakGeometrisi() {
  const B = new Biriktir(), r = rastgele(311);
  B.ekle(new THREE.CylinderGeometry(0.2, 0.34, 3.2, 3, 1, true).translate(0, 1.6, 0), MESE_K.kabuk);
  for (let i = 0; i < 4; i++) { // uzaktan dört kalın kol yeter (~30 üçgen)
    const a = (i / 4) * 6.28 + r(), L = 3.4 + r() * 1.2;
    B.boru([0, 2.7, 0], [Math.cos(a) * L * 0.85, 2.8 + L * 0.9, Math.sin(a) * L * 0.85], 0.17, 0.03, MESE_K.kabuk2, 3);
  }
  return B.geometri();
}
export function kavakUzakGeometrisi() {
  const B = new Biriktir(), H = KAVAK_BOY;
  B.ekle(new THREE.CylinderGeometry(0.08, 0.3, H * 0.35, 3, 1, true).translate(0, H * 0.17, 0), R('#3c3832'));
  const prof = [[0, 0.24], [2.1, 0.48], [1.5, 0.78], [0, 1.0]].map(([x, y]) => new THREE.Vector2(x, y * H));
  B.ekle(new THREE.LatheGeometry(prof, 5), (x, y) => { _c.setScalar(0.6 + 0.35 * (y / H)); return _c; });
  return B.geometri();
}

// ---------------- Meşe ----------------
export const MESE_BOY = 9;
const MESE_K = { kabuk: R('#675b50'), kabuk2: R('#7a6e62') };
export function meseGovdeGeometrisi(ayrinti = 1) {
  const B = new Biriktir(), r = rastgele(303);
  gövdeEkle(B, r, 3.4, 0.36, 0.22, 7, (y) => karis(MESE_K.kabuk, MESE_K.kabuk2, y / 3));
  const kol = ayrinti > 0.7 ? 5 : 4;
  for (let i = 0; i < kol; i++) {
    const a = (i / kol) * 6.28 + r() * 0.5, L = 3.0 + r() * 1.4, y0 = 2.6 + r() * 0.5;
    const uc = [Math.cos(a) * L * 0.75, y0 + L * 0.8, Math.sin(a) * L * 0.75], orta = [Math.cos(a) * L * 0.3, y0 + L * 0.45, Math.sin(a) * L * 0.3];
    B.boru([0, y0, 0], orta, 0.2, 0.13, MESE_K.kabuk, 5); B.boru(orta, uc, 0.13, 0.04, MESE_K.kabuk2, 5);
    if (ayrinti > 0.7) for (let k = 0; k < 2; k++) {
      const aa = a + (k ? 0.8 : -0.8), s = [orta[0] + (uc[0] - orta[0]) * 0.5, orta[1] + (uc[1] - orta[1]) * 0.5, orta[2] + (uc[2] - orta[2]) * 0.5];
      B.boru(s, [s[0] + Math.cos(aa) * 1.4, s[1] + 0.9, s[2] + Math.sin(aa) * 1.4], 0.06, 0.015, MESE_K.kabuk2, 4);
    }
  }
  return B.geometri();
}
export function meseYaprakGeometrisi(ayrinti = 1) {
  const B = new Biriktir(), r = rastgele(304), n = ayrinti > 0.7 ? 9 : 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28 + r() * 0.4, d = i === 0 ? 0 : 1.4 + r() * 1.3, y = i === 0 ? 7.4 : 5.4 + r() * 2.0, rr = 1.5 + r() * 0.7;
    topakEkle(B, r, Math.cos(a) * d, y, Math.sin(a) * d, rr * 1.1, rr * 0.8, rr * 1.1, ayrinti, 0.8 + 0.1 * (y - 5));
  }
  return B.geometri();
}
export function meseUzakGeometrisi() {
  const B = new Biriktir();
  B.ekle(new THREE.CylinderGeometry(0.2, 0.34, 4, 4, 1, true).translate(0, 2, 0), MESE_K.kabuk);
  B.ekle(new THREE.IcosahedronGeometry(1, 0).scale(3.4, 2.3, 3.4).translate(0, 6.6, 0), (x, y) => { _c.setScalar(0.55 + 0.4 * Math.max(0, (y - 4.3) / 4.6)); return _c; });
  return B.geometri();
}

// ---------------- Çalı, kaya, kütük, devrik ağaç ----------------
export function caliGeometrisi(ayrinti = 1) {
  const B = new Biriktir(), r = rastgele(404);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + r(), d = i ? 0.45 : 0;
    topakEkle(B, r, Math.cos(a) * d, 0.55 + r() * 0.15, Math.sin(a) * d, 0.7 + r() * 0.2, 0.55 + r() * 0.15, 0.7 + r() * 0.2, 0, 0.75);
  }
  return B.geometri();
}
export function kayaGeometrisi() {
  const B = new Biriktir(), r = rastgele(505), g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, boz = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!boz.has(k)) boz.set(k, 0.75 + r() * 0.45);
    const s = boz.get(k); p.setXYZ(i, p.getX(i) * s * 1.1, Math.max(-0.25, p.getY(i)) * s * 0.62, p.getZ(i) * s * 0.9);
  }
  const ust = R('#8c877d'), yan = R('#6d6a64');
  B.ekle(g, (x, y) => oyna(karis(yan, ust, (y + 0.1) / 0.6), r, 0.08).clone());
  return B.geometri();
}
const ODUN = R('#c9a878'), ODUN_IC = R('#b08a5a'), KABUK = R('#4b4037');
export function kutukGeometrisi() {
  const B = new Biriktir();
  B.ekle(new THREE.CylinderGeometry(0.3, 0.36, 0.55, 8, 1, true).translate(0, 0.27, 0), KABUK);
  B.ekle(new THREE.CircleGeometry(0.3, 8).rotateX(-Math.PI / 2).translate(0, 0.55, 0), (x, y, z) => karis(ODUN_IC, ODUN, Math.hypot(x, z) / 0.3));
  return B.geometri();
}
export function devrikGeometrisi() { // devrik ağaç gövdesi: x ekseni boyunca 5,5 m, kırık dal çıkıntıları
  const B = new Biriktir();
  const m = new THREE.Matrix4().makeRotationZ(Math.PI / 2);
  B.ekle(new THREE.CylinderGeometry(0.16, 0.25, 5.5, 7, 2, true).applyMatrix4(m).translate(0, 0.22, 0), (x) => karis(KABUK, R('#5d5248'), (x + 2.75) / 5.5));
  B.ekle(new THREE.CircleGeometry(0.25, 7).rotateY(-Math.PI / 2).translate(2.75, 0.22, 0), ODUN_IC); // kesik uç (+x: kalın)
  B.ekle(new THREE.CircleGeometry(0.16, 7).rotateY(Math.PI / 2).translate(-2.75, 0.22, 0), ODUN_IC);
  B.boru([0.6, 0.3, 0.1], [0.9, 0.9, 0.5], 0.06, 0.02, KABUK, 4);
  B.boru([-1.2, 0.25, -0.1], [-1.6, 0.6, -0.7], 0.05, 0.02, KABUK, 4);
  return B.geometri();
}
// odun yığını: istiflenmiş kesik odunlar (traktörün yanında; köylü kış odunu)
export function odunYiginiGeometrisi() {
  const B = new Biriktir(), r = rastgele(606);
  for (let sira = 0; sira < 4; sira++) {
    const n = 7 - sira;
    for (let i = 0; i < n; i++) {
      const rr = 0.11 + r() * 0.05, x = (i - (n - 1) / 2) * 0.27 + (r() - 0.5) * 0.04, y = 0.12 + sira * 0.23, zo = (r() - 0.5) * 0.12;
      const m = new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, y, zo);
      B.ekle(new THREE.CylinderGeometry(rr, rr, 1.0, 7, 1, true).applyMatrix4(m), oyna(KABUK, r, 0.12).clone());
      for (const s of [-1, 1]) {
        const kapak = new THREE.CircleGeometry(rr, 7); if (s < 0) kapak.rotateY(Math.PI);
        B.ekle(kapak.translate(x, y, zo + s * 0.5), (xx, yy) => karis(ODUN_IC, ODUN, Math.hypot(xx - x, yy - y) / rr));
      }
    }
  }
  return B.geometri();
}

// ---------------- Pusu kulesi (ağaç kulesi): 4 direk, merdiven, 3,6 m'de platform, korkuluk, çatı ----------------
export const KULE = { platformY: 3.6, en: 1.7, merdivenZ: 1.25 }; // merdiven +z yüzünde
export function kuleGeometrisi() {
  const B = new Biriktir(), r = rastgele(707), A = R('#7b5d3f'), A2 = R('#8f6e4b'), A3 = R('#5f4630'), CATI = R('#4d4a45');
  const h = KULE.en / 2, py = KULE.platformY;
  const kutu = (x0, x1, y0, y1, z0, z1, c) => B.ekle(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), oyna(c, r, 0.07).clone());
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.boru([sx * (h + 0.25), -0.3, sz * (h + 0.25)], [sx * (h - 0.05), py + 2.55, sz * (h - 0.05)], 0.08, 0.07, A3, 6);
  for (let i = 0; i < 7; i++) kutu(-h, h, py - 0.05, py, -h + i * (KULE.en / 7), -h + (i + 0.9) * (KULE.en / 7), i % 2 ? A : A2); // döşeme
  for (const s of [-1, 1]) { kutu(-h, h, py - 0.18, py - 0.05, s * h - 0.05, s * h + 0.05, A3); kutu(s * h - 0.05, s * h + 0.05, py - 0.18, py - 0.05, -h, h, A3); }
  for (const yy of [py + 0.55, py + 1.0]) { // korkuluk (merdiven tarafı açık)
    kutu(-h, h, yy, yy + 0.08, -h - 0.04, -h + 0.04, A); kutu(-h - 0.04, -h + 0.04, yy, yy + 0.08, -h, h, A); kutu(h - 0.04, h + 0.04, yy, yy + 0.08, -h, h, A);
  }
  for (const s of [-1, 1]) { // çatı: iki eğimli yüz
    const g = new THREE.BoxGeometry(KULE.en + 0.6, 0.05, KULE.en * 0.62).rotateX(s * 0.42).translate(0, py + 2.72, s * KULE.en * 0.27);
    B.ekle(g, CATI);
  }
  // merdiven: iki yan kiriş ve basamaklar (+z yüzü, eğik)
  const z0 = h + 1.05, z1 = h + 0.05;
  for (const sx of [-0.28, 0.28]) B.boru([sx, -0.1, z0], [sx, py + 0.9, z1], 0.045, 0.04, A3, 5);
  for (let i = 1; i <= 11; i++) { const t = i / 12, y = -0.1 + t * (py + 1.0), z = z0 + (z1 - z0) * t; kutu(-0.28, 0.28, y - 0.025, y + 0.025, z - 0.04, z + 0.04, A); }
  return B.geometri();
}
