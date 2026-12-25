// Araç içi tasarım (ergonomik torpido, kadran/ibreler, orta konsol, kapı/tavan döşemesi, ayna, güneşlikler),
// fotoğraf dokulu gerçekçi direksiyon, nesne uzayında üç yönlü (triplanar) CC0 iç mekân fotoğraf malzemesi,
// oturan sürücü (dış kamerada 9 ve 3 yönünde eller direksiyonda; kabin kamerasında eller, kollar ve omuzlar tamamen gizli)
// ve 7+2 kanallı emissive lamba sistemi.
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı.
import { glbSurucuKur, glbSurucuSecili } from './glb-surucu.js';
import * as THREE from './lib/three.module.js';
import { KABIN_ISIK_TANIM, KABIN_ISIK_CARP, KABIN_TON } from './kabin-isik.js';
import { doku } from './varlik.js';

export const LAMBA = {
  FAR: 0,
  STOP: 1,
  GERI: 2,
  SOL_SINYAL: 3, // +X sol (arac-isiklari.js: sinyal === 1)
  SAG_SINYAL: 4, // -X sağ (arac-isiklari.js: sinyal === -1)
  PLAKA: 5,      // plaka lambası + taksi tepe ışığı
  IC: 6,         // gece gösterge aydınlatması, radyo, direksiyon düğmeleri, tavan lambası
};

// Köşe başına iç mekân malzeme türü (aMalz niteliği, #116.3):
//   -1: düz/dokulanmaz (cam, LED, ekran, ayna kromu, piyano siyahı)
//    0: boya / yumuşak dokulu plastik (torpido üstü, alt paneller)
//    1: deri (koltuk, kapı paneli, kolçak, direksiyon)
//    2: delikli deri (koltuk ortası, direksiyon 9-3 kavrama bölgeleri)
//    3: alcantara / süet (tavan, direkler, güneşlik)
//    4: ahşap kaplama / açık gözenekli ceviz (torpido şeridi, orta konsol)
//    5: fırçalanmış alüminyum / saten metal (çıtalar, direksiyon kolları, pedallar)
//    6: halı (taban ve bagaj halısı)
export const MALZ = {
  DUZ: -1,
  PLASTIK: 0,
  DERI: 1,
  DELIKLI_DERI: 2,
  ALCANTARA: 3,
  AHSAP: 4,
  METAL: 5,
  HALI: 6,
  KUMAS: 7, // dokuma koltuk kumaşı (dokusuz: gölgelendiricide örgü)
};

export const C = (h) => (h instanceof THREE.Color ? h : new THREE.Color(h));

// Köşe renkli (+ lamba UV + aMalz malzeme türü) geometri biriktirici
export class Ag {
  constructor() { this.P = []; this.N = []; this.C = []; this.U = []; this.M = []; this.mz = 0; }

  malz(mz = 0) { this.mz = mz; return this; }

  ekle(geo, renk = '#ffffff', mat4 = null, lambaId = 0, mz = this.mz) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (mat4) g.applyMatrix4(mat4);
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position, nor = g.attributes.normal;
    const col = C(renk);
    for (let i = 0; i < pos.count; i++) {
      this.P.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      this.N.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      this.C.push(col.r, col.g, col.b);
      this.U.push(lambaId, 0);
      this.M.push(mz);
    }
    if (g !== geo) g.dispose();
    geo.dispose();
    return this;
  }

  kutu(x0, x1, y0, y1, z0, z1, renk = '#ffffff', lambaId = 0, mz = this.mz) {
    const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0);
    if (w < 1e-4 || h < 1e-4 || d < 1e-4) return this;
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    return this.ekle(g, renk, null, lambaId, mz);
  }

  dortgen(a, b, c, d, renk = '#ffffff', ciftYon = false, lambaId = 0, mz = this.mz) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const L = Math.hypot(nx, ny, nz) || 1;
    nx /= L; ny /= L; nz /= L;
    const col = C(renk);
    for (const q of [a, b, c, a, c, d]) {
      this.P.push(q[0], q[1], q[2]);
      this.N.push(nx, ny, nz);
      this.C.push(col.r, col.g, col.b);
      this.U.push(lambaId, 0);
      this.M.push(mz);
    }
    if (ciftYon) {
      for (const q of [a, c, b, a, d, c]) {
        this.P.push(q[0], q[1], q[2]);
        this.N.push(-nx, -ny, -nz);
        this.C.push(col.r, col.g, col.b);
        this.U.push(lambaId, 0);
        this.M.push(mz);
      }
    }
    return this;
  }

  boru(a, b, r, renk = '#ffffff', seg = 8, r2 = r, lambaId = 0, mz = this.mz) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const L = A.distanceTo(B);
    if (L < 1e-4) return this;
    const g = new THREE.CylinderGeometry(r2, r, L, seg);
    const dir = B.clone().sub(A).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const m = new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
    return this.ekle(g, renk, m, lambaId, mz);
  }

  dikme(a, b, wx, wz, renk = '#ffffff', lambaId = 0, mz = this.mz) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (L < 1e-4) return this;
    const kx = wx * 0.5, kz = wz * 0.5;
    const p = [
      [a[0] - kx, a[1], a[2] - kz], [a[0] + kx, a[1], a[2] - kz],
      [a[0] + kx, a[1], a[2] + kz], [a[0] - kx, a[1], a[2] + kz],
    ];
    const q = [
      [b[0] - kx, b[1], b[2] - kz], [b[0] + kx, b[1], b[2] - kz],
      [b[0] + kx, b[1], b[2] + kz], [b[0] - kx, b[1], b[2] + kz],
    ];
    this.dortgen(p[0], p[1], q[1], q[0], renk, true, lambaId, mz);
    this.dortgen(p[1], p[2], q[2], q[1], renk, true, lambaId, mz);
    this.dortgen(p[2], p[3], q[3], q[2], renk, true, lambaId, mz);
    this.dortgen(p[3], p[0], q[0], q[3], renk, true, lambaId, mz);
    return this;
  }

  panel(bl, br, tr, tl, u0, u1, v0, v1, pay, renk, ciftYon = false, lambaId = 0, mz = this.mz) {
    const ux = br[0] - bl[0], uy = br[1] - bl[1], uz = br[2] - bl[2];
    const vx = tl[0] - bl[0], vy = tl[1] - bl[1], vz = tl[2] - bl[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const L = Math.hypot(nx, ny, nz) || 1;
    nx = (nx / L) * pay; ny = (ny / L) * pay; nz = (nz / L) * pay;
    const pt = (u, v) => [
      bl[0] + (br[0] - bl[0]) * u + (tl[0] - bl[0] + (tr[0] - tl[0] - (br[0] - bl[0])) * u) * v + nx,
      bl[1] + (br[1] - bl[1]) * u + (tl[1] - bl[1] + (tr[1] - tl[1] - (br[1] - bl[1])) * u) * v + ny,
      bl[2] + (br[2] - bl[2]) * u + (tl[2] - bl[2] + (tr[2] - tl[2] - (br[2] - bl[2])) * u) * v + nz,
    ];
    return this.dortgen(pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1), renk, ciftYon, lambaId, mz);
  }

  geometri(renkli = true, uvli = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    if (renkli) g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    if (uvli) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    if (this.M.length === this.P.length / 3) g.setAttribute('aMalz', new THREE.Float32BufferAttribute(this.M, 1));
    g.computeBoundingSphere();
    return g;
  }
}

// PBR [pürüzlülük, metallik] ve kanal değerinden varsayılan aMalz çıkarımı
export function pbrdenMalz(m, k = -1) {
  if (k !== undefined && k >= 0) return MALZ.DUZ;
  if (!m) return MALZ.PLASTIK;
  const r = m[0] ?? 0.72, met = m[1] ?? 0;
  if (met >= 0.92 || r <= 0.16) return MALZ.DUZ; // krom, reflektör, piyano siyahı, ekran, lens
  if (met >= 0.50) return MALZ.METAL;            // saten / fırçalanmış alüminyum
  if (Math.abs(r - 0.50) < 0.03) return MALZ.DERI;
  if (Math.abs(r - 0.94) < 0.015) return MALZ.ALCANTARA;
  if (r >= 0.945) return MALZ.HALI;
  return MALZ.PLASTIK;
}

// arac-ortak.js'ye dokunmadan herhangi bir Yigin örneğine köşe başına aMalz (0..6 / -1) desteği kazandırır
export function yiginMalzDestekle(y) {
  if (!y || y.__malzDestekli) return y;
  y.__malzDestekli = true;
  y.MZ = new Array(y.P.length / 3).fill(0);
  y.mz = 0;
  const eskiAyar = y.ayar.bind(y);
  const eskiKose = y.kose.bind(y);
  const eskiAgAktar = y.agAktar.bind(y);
  const eskiEkle = y.ekle.bind(y);
  const eskiGeo = y.geometri.bind(y);

  y.ayar = (renk, m = y.m, k = -1, mz = null) => {
    eskiAyar(renk, m, k);
    y.mz = mz !== null && mz !== undefined ? mz : pbrdenMalz(m, k);
    return y;
  };
  y.kose = (p, n) => {
    eskiKose(p, n);
    y.MZ.push(y.mz);
  };
  y.agAktar = (ag, sec = {}) => {
    const onceN = y.P.length / 3;
    eskiAgAktar(ag, sec);
    const yeniN = y.P.length / 3;
    for (let i = 0, n = yeniN - onceN; i < n; i++) {
      const mKose = sec.lamba ? MALZ.DUZ : (ag.M?.[i] ?? pbrdenMalz([y.R[(onceN + i) * 2], y.R[(onceN + i) * 2 + 1]], y.K[onceN + i] - 1));
      y.MZ.push(mKose);
    }
    return y;
  };
  y.ekle = (diger, mat = null) => {
    const onceN = y.P.length / 3;
    eskiEkle(diger, mat);
    const eklenen = y.P.length / 3 - onceN;
    if (diger.MZ && diger.MZ.length === eklenen) {
      for (let i = 0; i < eklenen; i++) y.MZ.push(diger.MZ[i]);
    } else {
      for (let i = 0; i < eklenen; i++) y.MZ.push(0);
    }
    return y;
  };
  y.geometri = (sec) => {
    const g = eskiGeo(sec);
    g.setAttribute('aMalz', new THREE.Float32BufferAttribute(y.MZ, 1));
    return g;
  };
  return y;
}

// ---------------------------------------------------------------------------------------------
// Nesne uzayında üç yönlü (triplanar) CC0 fotoğraf dokulu iç mekân ve direksiyon malzemesi (#116.2, #116.3)
// Doku henüz yüklenmemişse veya dosya yoksa uVar[mz] = 0 kalır ve eski görünüşe birebir düşer.
// ---------------------------------------------------------------------------------------------
function tekPiksel(r, g, b, srgb = true) {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1, THREE.RGBAFormat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}
const YEDEK_BEYAZ = tekPiksel(255, 255, 255, true);
const YEDEK_NRM = tekPiksel(128, 128, 255, false);

const IC_YER_ORTU = 'float icYerOrtu( vec3 v ) { return mix( 0.14, 0.92, smoothstep( -0.25, 0.55, v.y ) ); }\n';
function icYansimaBagla(sh) {
  const parca = THREE.ShaderChunk.envmap_physical_pars_fragment
    .replace('return envMapColor.rgb * envMapIntensity;', 'return envMapColor.rgb * envMapIntensity * icYerOrtu( reflectVec );')
    .replace('return PI * envMapColor.rgb * envMapIntensity;', 'return PI * envMapColor.rgb * envMapIntensity * icYerOrtu( worldNormal );');
  sh.fragmentShader = sh.fragmentShader.replace('#include <envmap_physical_pars_fragment>', IC_YER_ORTU + parca);
}

// Paylaşılan doku yükleme durumu: bütün iç mekân ve direksiyon örnekleri aynı dokuları tek sefer yükler
let icDokuBag = null;
function icDokulariHazirla() {
  if (icDokuBag) return icDokuBag;
  const u = {
    uVar: { value: [0, 0, 0, 0, 0, 0, 0] },
    uPlastikN: { value: YEDEK_NRM },
    uDeriR: { value: YEDEK_BEYAZ }, uDeriN: { value: YEDEK_NRM },
    uDelikliR: { value: YEDEK_BEYAZ }, uDelikliN: { value: YEDEK_NRM },
    uAlcantaraR: { value: YEDEK_BEYAZ }, uAlcantaraN: { value: YEDEK_NRM },
    uAhsapR: { value: YEDEK_BEYAZ }, uAhsapN: { value: YEDEK_NRM },
    uMetalR: { value: YEDEK_BEYAZ },
    uHaliR: { value: YEDEK_BEYAZ },
  };
  doku('ic_plastik_normal', { renk: false }).then((t) => { if (t) { u.uPlastikN.value = t; u.uVar.value[0] = 1; } });
  Promise.all([doku('ic_deri_renk'), doku('ic_deri_normal', { renk: false })]).then(([r, n]) => {
    if (r) { u.uDeriR.value = r; if (n) u.uDeriN.value = n; u.uVar.value[1] = 1; }
  });
  Promise.all([doku('ic_delikli_deri_renk'), doku('ic_delikli_deri_normal', { renk: false })]).then(([r, n]) => {
    if (r) { u.uDelikliR.value = r; if (n) u.uDelikliN.value = n; u.uVar.value[2] = 1; }
  });
  Promise.all([doku('ic_alcantara_renk'), doku('ic_alcantara_normal', { renk: false })]).then(([r, n]) => {
    if (r) { u.uAlcantaraR.value = r; if (n) u.uAlcantaraN.value = n; u.uVar.value[3] = 1; }
  });
  Promise.all([doku('ic_ahsap_renk'), doku('ic_ahsap_normal', { renk: false })]).then(([r, n]) => {
    if (r) { u.uAhsapR.value = r; if (n) u.uAhsapN.value = n; u.uVar.value[4] = 1; }
  });
  doku('ic_metal_renk').then((r) => { if (r) { u.uMetalR.value = r; u.uVar.value[5] = 1; } });
  doku('ic_hali_renk').then((r) => { if (r) { u.uHaliR.value = r; u.uVar.value[6] = 1; } });
  icDokuBag = u;
  return u;
}

// kabin: kabin-isik.js uniformları (kabinIsikUniform) + uKabinM (ağ → araç yerel) + uKabinTers (dünya → araç yerel)
export function fotoIcMalzemesi(uL, uSabit = { value: new THREE.Vector2(1.4, 1.0) }, { direksiyonMu = false, kabin = null } = {}) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.0 });
  mat.userData.outlineParameters = { visible: false };
  const dokular = icDokulariHazirla();
  const uDirOlcek = { value: direksiyonMu ? 1.55 : 1.0 };

  mat.onBeforeCompile = (sh) => {
    icYansimaBagla(sh);
    sh.uniforms.uL = uL;
    sh.uniforms.uSabit = uSabit;
    sh.uniforms.uDirOlcek = uDirOlcek;
    Object.assign(sh.uniforms, dokular);
    if (kabin) {
      Object.assign(sh.uniforms, kabin);
      sh.vertexShader = 'uniform mat4 uKabinM;\nvarying vec3 vKabP;\nvarying vec3 vKabN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKabP = (uKabinM * vec4(position, 1.0)).xyz;\nvKabN = mat3(uKabinM) * normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform mat4 uKabinTers;' + KABIN_ISIK_TANIM).replace('#include <lights_fragment_end>', KABIN_ISIK_CARP).replace('#include <tonemapping_fragment>', KABIN_TON);
    }

    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float kanal;
attribute vec2 pbr;
attribute float aMalz;
varying float vKanal;
varying vec2 vPbr;
varying float vMalz;
varying vec3 vObjP;
varying vec3 vObjN;
varying vec3 vVx;
varying vec3 vVy;
varying vec3 vVz;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vKanal = kanal;
vPbr = pbr;
vMalz = aMalz;
vObjP = position;
vObjN = normalize(normal);
vVx = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));
vVy = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
vVz = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));`);

    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uL[7];
uniform vec2 uSabit;
uniform float uDirOlcek;
uniform float uVar[7];
uniform sampler2D uPlastikN;
uniform sampler2D uDeriR, uDeriN;
uniform sampler2D uDelikliR, uDelikliN;
uniform sampler2D uAlcantaraR, uAlcantaraN;
uniform sampler2D uAhsapR, uAhsapN;
uniform sampler2D uMetalR;
uniform sampler2D uHaliR;
varying float vKanal;
varying vec2 vPbr;
varying float vMalz;
varying vec3 vObjP;
varying vec3 vObjN;
varying vec3 vVx;
varying vec3 vVy;
varying vec3 vVz;

vec3 triRenk(sampler2D tx, vec3 p, vec3 w) {
  return texture2D(tx, p.yz).rgb * w.x + texture2D(tx, p.xz).rgb * w.y + texture2D(tx, p.xy).rgb * w.z;
}
vec3 triNormal(sampler2D tx, vec3 p, vec3 w) {
  vec2 nx = texture2D(tx, p.yz).xy * 2.0 - 1.0;
  vec2 ny = texture2D(tx, p.xz).xy * 2.0 - 1.0;
  vec2 nz = texture2D(tx, p.xy).xy * 2.0 - 1.0;
  return vec3(0.0, nx.x, nx.y) * w.x + vec3(ny.x, 0.0, ny.y) * w.y + vec3(nz.x, nz.y, 0.0) * w.z;
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 icNormalD = vec3(0.0);
      float icPuruzEk = 0.0;
      {
        int mz = int(floor(vMalz + 0.5));
        vec3 nO = normalize(vObjN);
        vec3 tw = pow(abs(nO), vec3(4.0));
        tw /= max(tw.x + tw.y + tw.z, 1e-5);
        float kO = uDirOlcek;

        if (mz == 0 && uVar[0] > 0.5 && vKanal < 0.5 && (vPbr.x < 0.001 || (vPbr.x > 0.42 && vPbr.y < 0.25))) {
          // 0: Yumuşak dokulu plastik (torpido üstü, alt paneller, kolon kılıfı)
          vec3 dN = triNormal(uPlastikN, vObjP * (7.2 * kO), tw);
          icNormalD = dN * ${kabin ? '0.62' : '0.34'};
          float mikro = clamp(1.0 - dot(dN, dN) * 0.22, 0.86, 1.06);
          diffuseColor.rgb *= mikro;
          icPuruzEk = dot(dN, dN) * 0.05;
        } else if (mz == 1 && uVar[1] > 0.5) {
          // 1: Doğal Nappa deri (koltuk yanakları, kapı paneli, kolçak, direksiyon simidi ve göbeği)
          vec3 p = vObjP * (5.4 * kO);
          vec3 tx = triRenk(uDeriR, p, tw);
          vec3 dN = triNormal(uDeriN, p, tw);
          vec3 oran = clamp(tx / vec3(0.754, 0.584, 0.391), 0.52, 1.32);
          float parlak = dot(oran, vec3(0.333));
          // Hem açık krem deride hem koyu antrasit direksiyon derisinde gözenek kontrastı net okunsun
          diffuseColor.rgb *= mix(vec3(1.0), vec3(parlak), 0.82) * (0.94 + 0.10 * (1.0 - dot(dN, dN)));
          icNormalD = dN * ${kabin ? '0.95' : '0.52'};
          icPuruzEk = (1.0 - parlak) * 0.08${kabin ? ' + max(0.0, 0.60 - vPbr.x)' : ''};
        } else if (mz == 2 && uVar[2] > 0.5) {
          // 2: Delikli deri (koltuk ortaları, direksiyon saat 9-3 kavrama bölgeleri)
          vec3 p = vObjP * ${direksiyonMu ? '8.2' : '4.8'};
          vec3 tx = triRenk(uDelikliR, p, tw);
          vec3 dN = triNormal(uDelikliN, p, tw);
          vec3 oran = clamp(tx / vec3(0.749, 0.745, 0.638), 0.14, 1.22);
          float delik = dot(oran, vec3(0.333));
          diffuseColor.rgb *= mix(1.0, delik, 0.92);
          icNormalD = dN * ${kabin ? '1.0' : '0.68'};
          icPuruzEk = (1.0 - delik) * 0.18${kabin ? ' + max(0.0, 0.60 - vPbr.x)' : ''};
        } else if (mz == 3 && uVar[3] > 0.5) {
          // 3: Alcantara / süet (tavan döşemesi, A/B/C direkleri, güneşlikler)
          vec3 p = vObjP * 3.8;
          vec3 tx = triRenk(uAlcantaraR, p, tw);
          vec3 dN = triNormal(uAlcantaraN, p, tw);
          // Sarı renk kaymasını önlemek için ortalama doğrusal parlaklığa göre nötr süet tüy dokusu + kadifemsi kenar ışıltısı
          float suet = clamp(dot(tx, vec3(0.28, 0.54, 0.18)) / 0.610, 0.62, 1.28);
          diffuseColor.rgb *= mix(1.0, suet, 0.75);
          icNormalD = dN * 0.42;
          icPuruzEk = (1.0 - suet) * 0.06;
        } else if (mz == 4 && uVar[4] > 0.5) {
          // 4: Açık gözenekli Amerikan ceviz ahşap kaplama (torpido şeridi, orta konsol, kapı çıtası)
          // Torpido boyunca yatay (+X) ve konsol boyunca ileri (+Z) doğal uzun damar akışı
          vec3 pA = vec3(vObjP.x * 2.1, vObjP.y * 3.4, vObjP.z * 2.1);
          vec3 tx = texture2D(uAhsapR, pA.zy).rgb * tw.x + texture2D(uAhsapR, pA.xz).rgb * tw.y + texture2D(uAhsapR, pA.xy).rgb * tw.z;
          vec3 dN = triNormal(uAhsapN, pA, tw);
          vec3 damar = clamp(tx / vec3(0.171, 0.158, 0.143), 0.28, 1.65);
          diffuseColor.rgb *= mix(vec3(1.0), damar, 0.92);
          icNormalD = dN * 0.46;
          icPuruzEk = (1.0 - dot(damar, vec3(0.333))) * 0.10;
        } else if (mz == 5 && uVar[5] > 0.5) {
          // 5: Fırçalanmış alüminyum / saten metal (çıtalar, direksiyon kolları, kulakçıklar, pedallar)
          vec3 pM = vObjP * (6.5 * kO);
          vec3 tx = triRenk(uMetalR, pM, tw);
          float firca = clamp(dot(tx, vec3(0.333)) / 0.306, 0.62, 1.34);
          diffuseColor.rgb *= mix(1.0, firca, 0.72);
          icNormalD = vec3(dFdx(firca), dFdy(firca), 0.0) * 1.35;
          icPuruzEk = (1.0 - firca) * 0.08;
        } else if (mz == 6 && uVar[6] > 0.5) {
          // 6: Kısa havlı otomotiv taban halısı
          vec3 pH = vObjP * 5.2;
          vec3 tx = triRenk(uHaliR, pH, tw);
          float hav = clamp(dot(tx / vec3(0.509, 0.443, 0.299), vec3(0.333)), 0.46, 1.38);
          diffuseColor.rgb *= mix(1.0, hav, 0.88);
          icNormalD = vec3(dFdx(hav), dFdy(hav), 0.0) * 1.8;
          icPuruzEk = 0.04;
        } else if (mz == 7) {
          // 7: Dokuma kumaş: üstten alttan geçen iplikler (2,6 mm); uzakta örgü yerine hafif benek kalır
          vec2 q = (tw.x > tw.y && tw.x > tw.z ? vObjP.zy : tw.y > tw.z ? vObjP.xz : vObjP.xy) * 385.0;
          float yakin = 1.0 - smoothstep(0.35, 1.1, max(fwidth(q.x), fwidth(q.y)));
          vec2 h = floor(q), f = fract(q) - 0.5; float cift = mod(h.x + h.y, 2.0); if (cift > 0.5) f = f.yx;
          float iplik = (1.0 - f.y * f.y * 3.2) * (0.72 + 0.28 * cos(f.x * 3.14159));
          float benek = fract(sin(dot(h, vec2(12.9898, 78.233))) * 43758.5453);
          float iri = sin(vObjP.x * 61.0 + vObjP.z * 23.0) * sin(vObjP.y * 57.0 - vObjP.z * 31.0);
          diffuseColor.rgb *= mix(0.86, (0.55 + 0.52 * iplik) * (0.88 + 0.24 * benek), yakin) * (1.0 + 0.05 * iri);
          icPuruzEk = 0.10;
        }
      }`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      if (vPbr.x > 0.001) { roughnessFactor = vPbr.x; metalnessFactor = vPbr.y; }
      roughnessFactor = clamp(roughnessFactor + icPuruzEk, 0.04, 0.98);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (dot(icNormalD, icNormalD) > 1e-7) {
        vec3 viewDN = vVx * icNormalD.x + vVy * icNormalD.y + vVz * icNormalD.z;
        normal = normalize(normal + viewDN);
      }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        int li = int(floor(vKanal + 0.5)) - 1;
        float guc = 0.0;
        if (li >= 0) guc = li == 0 ? uL[0] : li == 1 ? uL[1] : li == 2 ? uL[2] : li == 3 ? uL[3] : li == 4 ? uL[4] : li == 5 ? uL[5] : li == 6 ? uL[6] : li == 7 ? uSabit.x : uSabit.y;
        totalEmissiveRadiance += diffuseColor.rgb * guc;
      }`);
  };
  mat.customProgramCacheKey = () => (direksiyonMu ? 'agrida-foto-direksiyon-v2' : 'agrida-foto-ic-v2') + (kabin ? '-kabin6' : '');
  return mat;
}

// ---------------------------------------------------------------------------------------------
// Gerçekçi 3B direksiyon geometrisi üretici (#116.2: hem arac-ic.js hem arac-kokpit.js kullanır)
// Kalın oval kesit, saat 10-2 başparmak tutamakları, arka parmak olukları, düz + delikli deri bölgeleri,
// 3B kontrast dikiş, saten metal / piyano siyahı çok işlevli düğme kümeleri, amblemsiz hava yastığı göbeği,
// arkada -/+ vites kulakçıkları.
// ---------------------------------------------------------------------------------------------
const smaxDir = (a, b, k) => k * Math.log(Math.exp(a / k) + Math.exp(b / k));

export function gercekciDireksiyonGeometrisi(R, L = 2, tema = {}) {
  const P = [], N = [], Cc = [], K = [], Rr = [], MZ = [];
  let aktRenk = new THREE.Color('#18191d'), aktPbr = [0.50, 0], aktKanal = 0, aktMalz = MALZ.DERI;
  const ayar = (renk, pbr, kanal = -1, mz = MALZ.DERI) => {
    aktRenk.copy(C(renk)); aktPbr = pbr; aktKanal = kanal + 1; aktMalz = mz;
  };
  const kose = (px, py, pz, nx, ny, nz) => {
    P.push(px, py, pz); N.push(nx, ny, nz); Cc.push(aktRenk.r, aktRenk.g, aktRenk.b);
    K.push(aktKanal); Rr.push(aktPbr[0], aktPbr[1]); MZ.push(aktMalz);
  };
  const ucgen = (a, b, c, na, nb = na, nc = na) => {
    kose(a[0], a[1], a[2], na[0], na[1], na[2]);
    kose(b[0], b[1], b[2], nb[0], nb[1], nb[2]);
    kose(c[0], c[1], c[2], nc[0], nc[1], nc[2]);
  };
  const geoEkle = (g, mat = null) => {
    const gg = g.index ? g.toNonIndexed() : g;
    if (mat) gg.applyMatrix4(mat);
    if (!gg.attributes.normal) gg.computeVertexNormals();
    const pos = gg.attributes.position, nor = gg.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      kose(pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i));
    }
    if (gg !== g) gg.dispose();
    g.dispose();
  };
  const yKutu = (cx, cy, cz, w, h, d, r, seg = 2, mat = null) => {
    const rr = Math.min(r, w * 0.5 - 1e-4, h * 0.5 - 1e-4, d * 0.5 - 1e-4);
    const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg);
    const p = g.attributes.position, n = g.attributes.normal, hx = w / 2 - rr, hy = h / 2 - rr, hz = d / 2 - rr;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const ix = Math.max(-hx, Math.min(hx, x)), iy = Math.max(-hy, Math.min(hy, y)), iz = Math.max(-hz, Math.min(hz, z));
      let dx = x - ix, dy = y - iy, dz = z - iz; const Ln = Math.hypot(dx, dy, dz);
      if (Ln > 1e-6) { dx /= Ln; dy /= Ln; dz /= Ln; } else { dx = n.getX(i); dy = n.getY(i); dz = n.getZ(i); }
      p.setXYZ(i, ix + dx * rr, iy + dy * rr, iz + dz * rr); n.setXYZ(i, dx, dy, dz);
    }
    g.translate(cx, cy, cz);
    geoEkle(g, mat);
  };
  const boru = (a, b, r1, seg = 8, r2 = r1) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), Ln = A.distanceTo(B);
    if (Ln < 1e-4) return;
    const g = new THREE.CylinderGeometry(r2, r1, Ln, seg);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    geoEkle(g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  };

  const DERI = tema.simitRenk ?? '#181a1e';
  const DERI_DELIK = tema.simitDelikli ?? '#202228';
  const GOBEK = tema.gobekRenk ?? DERI;
  const DIKIS = tema.dikis ?? '#b8a992';
  const VURGU = tema.vurgu ?? '#9aa0a8';
  const METAL_R = tema.metalRenk ?? '#b6bcc4';
  const PIYANO = '#090a0c';
  const PBR_DERI = [0.48, 0], PBR_DELIKLI = [0.54, 0], PBR_METAL = [0.30, 0.78], PBR_PIYANO = [0.10, 0.06], PBR_KROM = [0.10, 0.96], PBR_DUGME = [0.42, 0.05];

  const duzTaban = tema.duzTaban === true;
  const yAlt = duzTaban ? -R * 0.85 : -R * 1.6;
  const n = [36, 52, 80][L] ?? 72;
  const kes = [8, 12, 18][L] ?? 16;

  // 1) Kalın oval kesitli, başparmak tutamaklı (saat 10 ve 2), arka parmak oluklu deri simit
  const yol = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const x = R * Math.cos(t), yy = smaxDir(R * Math.sin(t), yAlt, 0.014);
    yol.push([x, yy, t]);
  }
  const aciUzak = (t, hedef) => Math.abs(Math.atan2(Math.sin(t - hedef), Math.cos(t - hedef)));
  const halka = [];
  for (let i = 0; i < n; i++) {
    const [x, yy, t] = yol[i], [xa, ya] = yol[(i + n - 1) % n], [xb, yb] = yol[(i + 1) % n];
    let tx = xb - xa, ty = yb - ya; const Lt = Math.hypot(tx, ty) || 1; tx /= Lt; ty /= Lt;
    const rx = ty, ry = -tx; // merkezden dışa birim dik
    // Saat 9 (π) ve saat 3 (0) kavrama kalınlaşması
    const yanAci = Math.min(aciUzak(t, 0), aciUzak(t, Math.PI));
    const kavra = Math.exp(-(yanAci * yanAci) / 0.28);
    // Saat 10 ve 2 (0.39 rad ve π - 0.39 rad) anatomik başparmak tutamakları + alt kavrama çıkıntısı (-0.34 rad)
    const basparmak = Math.exp(-(Math.min(aciUzak(t, 0.39), aciUzak(t, Math.PI - 0.39)) ** 2) / 0.022);
    const altDestek = Math.exp(-(Math.min(aciUzak(t, -0.34), aciUzak(t, Math.PI + 0.34)) ** 2) / 0.028);
    // Üst yayda arka yüzde hafif parmak boğum dalgaları
    const ustYay = Math.max(0, Math.sin(t)) * (1.0 - kavra * 0.7);
    const parmakOluk = ustYay * 0.0009 * Math.cos(t * 14.0);

    const aTaban = 0.0175 + kavra * 0.0022; // radyal yarı kalınlık (~36-40 mm çap)
    const bTaban = 0.0218 + kavra * 0.0032; // eksenel yarı kalınlık (~44-50 mm oval derinlik)
    const sira = [];
    for (let k = 0; k < kes; k++) {
      const f = (k / kes) * Math.PI * 2, cf = Math.cos(f), sf = Math.sin(f);
      // İç kenarda (cf < 0) ve sürücüye bakan ön-iç yüzde (sf > -0.2) başparmak boynuzu merkeze doğru kabarır
      const icPay = Math.max(0, -cf);
      const onIcPay = Math.max(0, -cf * 0.82 + sf * 0.42);
      const tutamak = basparmak * Math.pow(onIcPay, 1.5) * 0.0085 + altDestek * Math.pow(icPay, 1.6) * 0.0042;
      // Arka yüzde (sf < -0.5) hafif parmak oluğu
      const arkaOluk = sf < -0.35 ? parmakOluk * (-sf) : 0;
      // Eksenel oval kesit: ön yüz (+Z, sürücüye bakan) hafif yassı-ergonomik, arka yüz yuvarlak
      const rRadyal = aTaban + tutamak + arkaOluk;
      const rEksen = bTaban * (sf > 0 ? 0.94 : 1.04) + basparmak * Math.pow(onIcPay, 1.8) * 0.0032;
      const px = x + rx * (rRadyal * cf - tutamak * 0.45);
      const py = yy + ry * (rRadyal * cf - tutamak * 0.45);
      const pz = rEksen * sf;
      sira.push({ p: [px, py, pz], f });
    }
    halka.push({ sira, t, yanAci, kavra, rx, ry, x, yy });
  }

  // Simit üçgenleri + gerçeğe uygun yumuşak köşe normalleri + delikli deri bölgeleri + dikiş birleşim halkaları
  for (let i = 0; i < n; i++) {
    const A = halka[i], B = halka[(i + 1) % n];
    const tm = A.t;
    const yanM = Math.min(aciUzak(tm, 0), aciUzak(tm, Math.PI));
    const delikliBolge = yanM < 0.60; // saat 9 ve 3 çevresinde ±34° delikli deri kaplama
    const ekYer = Math.abs(yanM - 0.60) < (Math.PI * 2 / n) * 0.75; // deri panel birleşim dikiş halkası
    const ustIsaret = duzTaban && aciUzak(tm, Math.PI * 0.5) < 0.058;

    for (let k = 0; k < kes; k++) {
      const k2 = (k + 1) % kes;
      const fm = ((k + 0.5) / kes) * Math.PI * 2;
      const icDikis = Math.cos(fm) < -0.90 && Math.abs(Math.sin(fm)) < 0.44;
      if (ustIsaret) ayar(VURGU, PBR_DERI, -1, MALZ.DERI);
      else if (ekYer) ayar('#101114', PBR_DERI, -1, MALZ.DUZ);
      else if (icDikis) ayar('#0e0f12', PBR_DERI, -1, MALZ.DERI); // dikiş yuvası koyu deri; renkli iplik aşağıda 3B ilmeklerle
      else if (delikliBolge) ayar(DERI_DELIK, PBR_DELIKLI, -1, MALZ.DELIKLI_DERI);
      else ayar(DERI, PBR_DERI, -1, MALZ.DERI);

      const a0 = A.sira[k].p, a1 = A.sira[k2].p, b0 = B.sira[k].p, b1 = B.sira[k2].p;
      const nHesap = (H, kk) => {
        const pC = H.sira[kk].p, pPrev = H.sira[(kk + kes - 1) % kes].p, pNext = H.sira[(kk + 1) % kes].p;
        constHn: { void 0; }
        const Hprev = halka[(halka.indexOf(H) + n - 1) % n].sira[kk].p;
        const Hnext = halka[(halka.indexOf(H) + 1) % n].sira[kk].p;
        const ux = Hnext[0] - Hprev[0], uy = Hnext[1] - Hprev[1], uz = Hnext[2] - Hprev[2];
        const vx = pNext[0] - pPrev[0], vy = pNext[1] - pPrev[1], vz = pNext[2] - pPrev[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const Ln = Math.hypot(nx, ny, nz) || 1;
        // dışa baktığını doğrula
        const dx = pC[0] - H.x, dy = pC[1] - H.yy, dz = pC[2];
        if (nx * dx + ny * dy + nz * dz < 0) { nx = -nx; ny = -ny; nz = -nz; }
        return [nx / Ln, ny / Ln, nz / Ln];
      };
      const na0 = nHesap(A, k), na1 = nHesap(A, k2), nb0 = nHesap(B, k), nb1 = nHesap(B, k2);
      ucgen(a0, b0, b1, na0, nb0, nb1);
      ucgen(a0, b1, a1, na0, nb1, na1);
    }
  }

  // Simit iç dikiş hattında 3B çapraz kontrast dikiş ilmekleri (yakın kabin kamerasında gerçek dikiş dokusu)
  if (L >= 1) {
    ayar(DIKIS, [0.55, 0], -1, MALZ.DUZ);
    const adim = L === 2 ? 1 : 2;
    for (let i = 0; i < n; i += adim) {
      if (i % (adim * 2) === 0) {
        const A = halka[i], B = halka[(i + 1) % n];
        // İç ekvator noktasının hemen önünde ve arkasında zikzak çapraz dikiş teli
        const kIc = Math.round(kes * 0.5);
        const p0 = A.sira[kIc].p, p1 = B.sira[kIc].p;
        const yon = (i / adim) % 2 === 0 ? 1 : -1;
        boru(
          [p0[0] - A.rx * 0.0008, p0[1] - A.ry * 0.0008, -0.0028 * yon],
          [p1[0] - B.rx * 0.0008, p1[1] - B.ry * 0.0008, 0.0028 * yon],
          0.00095, 4,
        );
      }
    }
  }

  const sg = L === 2 ? 3 : 1;

  // 2) Göbek (Hava yastığı kapağı — deri kaplı, kavisli yamuk form, çevre dikiş oluğu, LOGO YOK!)
  ayar(GOBEK, PBR_DERI, -1, MALZ.DERI);
  yKutu(0, -0.006, -0.004, 0.126, 0.104, 0.044, 0.022, sg);
  yKutu(0, -0.005, 0.015, 0.112, 0.090, 0.020, 0.016, sg);
  // Hava yastığı ön bombesi (yumuşak deri yastık, amblemsiz)
  yKutu(0, -0.004, 0.024, 0.096, 0.076, 0.010, 0.014, sg);
  if (L >= 1) {
    // Göbek çevresinde ince saten metal / bronz çerçeve halkası + dikiş konturu (ortada hiçbir amblem/logo yok!)
    ayar(METAL_R, PBR_METAL, -1, MALZ.METAL);
    const cevN = L === 2 ? 28 : 16;
    for (let i = 0; i < cevN; i++) {
      const a0 = (i / cevN) * Math.PI * 2, a1 = ((i + 1) / cevN) * Math.PI * 2;
      const rX = 0.045, rY = 0.036 + 0.004 * Math.sin(a0);
      const rX1 = 0.045, rY1 = 0.036 + 0.004 * Math.sin(a1);
      boru([Math.cos(a0) * rX, -0.004 + Math.sin(a0) * rY, 0.0282], [Math.cos(a1) * rX1, -0.004 + Math.sin(a1) * rY1, 0.0282], 0.0014, 5);
    }
  }

  // 3) Sol ve sağ yatay kollar: saten metal taşıyıcı + piyano siyahı ada + çok işlevli düğme kümeleri (tırtıllı teker + 4 yönlü tuşlar + gece ışıklı simgeler)
  for (const s of [-1, 1]) {
    const xIc = s * 0.050, xDis = s * (R - 0.012);
    const wKol = Math.abs(xDis - xIc);
    const mKol = new THREE.Matrix4().makeTranslation((xIc + xDis) * 0.5, -0.006, 0.005).multiply(new THREE.Matrix4().makeRotationZ(-s * 0.055));

    // Arka deri/plastik taşıyıcı gövde + ön saten fırçalanmış alüminyum çerçeve
    ayar(GOBEK, PBR_DERI, -1, MALZ.DERI);
    yKutu(0, 0, -0.005, wKol, 0.048, 0.022, 0.009, sg, mKol);
    ayar(METAL_R, PBR_METAL, -1, MALZ.METAL);
    yKutu(0, -0.001, 0.006, wKol * 0.96, 0.044, 0.010, 0.007, sg, mKol);

    // Piyano siyahı çok işlevli düğme adası
    ayar(PIYANO, PBR_PIYANO, -1, MALZ.DUZ);
    yKutu(0, 0.001, 0.0115, wKol * 0.80, 0.034, 0.006, 0.005, 1, mKol);

    if (L >= 1) {
      // Ortada tırtıllı metal başparmak kaydırma tekeri (ses / hız sabitleyici silindiri) + yan çerçevesi
      ayar('#cfd4dc', PBR_KROM, -1, MALZ.DUZ);
      geoEkle(new THREE.CylinderGeometry(0.0062, 0.0062, 0.011, L === 2 ? 14 : 8).rotateZ(Math.PI / 2).translate(0, 0.001, 0.0145), mKol);
      ayar('#25282e', PBR_DUGME, -1, MALZ.DUZ);
      // Sol ve sağ dokunsal basmalı tuş takımları (üst-alt bölünmüş 4 tuş + iç/dış anahtar)
      for (const bx of [-wKol * 0.24, wKol * 0.24]) {
        yKutu(bx, 0.0075, 0.0138, wKol * 0.22, 0.011, 0.004, 0.0018, 1, mKol);
        yKutu(bx, -0.0055, 0.0138, wKol * 0.22, 0.011, 0.004, 0.0018, 1, mKol);
      }
      // Gece aydınlatmalı (LAMBA.IC -> kanal 6) ince simge çizgileri
      ayar('#e8eef6', [0.25, 0], LAMBA.IC, MALZ.DUZ);
      for (const bx of [-wKol * 0.24, wKol * 0.24]) {
        yKutu(bx, 0.0075, 0.0160, 0.0085, 0.0016, 0.001, 0.0004, 1, mKol);
        yKutu(bx, -0.0055, 0.0160, 0.0085, 0.0016, 0.001, 0.0004, 1, mKol);
      }
      yKutu(-s * wKol * 0.24, 0.0075, 0.0160, 0.0016, 0.0065, 0.001, 0.0004, 1, mKol); // '+' işareti

      if (tema.kulakcik === false) continue; // düz vites
      // 4) Arkada fırçalanmış alüminyum vites kulakçıkları (- sol, + sağ; simitle döner)
      const px = s * (R - 0.048);
      const mPad = new THREE.Matrix4().makeTranslation(px, 0.014, -0.030).multiply(new THREE.Matrix4().makeRotationY(s * 0.14));
      ayar(METAL_R, PBR_METAL, -1, MALZ.METAL);
      yKutu(0, 0, 0, 0.034, 0.086, 0.0065, 0.005, sg, mPad);
      yKutu(-s * 0.016, -0.012, 0.008, 0.024, 0.024, 0.014, 0.004, 1, mPad); // kol arkası bağlantı menteşesi
      // Kulakçık üstünde ışıklı '-' (sol, s = -1) ve '+' (sağ, s = +1) simgesi
      ayar('#eef3fa', [0.25, 0], LAMBA.IC, MALZ.DUZ);
      yKutu(0, 0.018, 0.0036, 0.010, 0.0020, 0.0012, 0.0004, 1, mPad);
      if (s > 0) yKutu(0, 0.018, 0.0036, 0.0020, 0.010, 0.0012, 0.0004, 1, mPad);
    }
  }

  // 5) Çift kollu Y-biçimli alt kol (saten metal iç kollar + piyano siyahı/vurgu kakma)
  const yAltK = Math.max(yAlt, -R) + 0.014;
  const hAlt = Math.abs(-0.046 - yAltK);
  ayar(GOBEK, PBR_DERI, -1, MALZ.DERI);
  yKutu(0, (-0.046 + yAltK) * 0.5, -0.004, 0.068, hAlt * 0.92, 0.018, 0.006, 1);
  for (const s of [-1, 1]) {
    ayar(METAL_R, PBR_METAL, -1, MALZ.METAL);
    boru([s * 0.019, -0.046, 0.007], [s * 0.036, yAltK + 0.004, 0.003], 0.0072, L === 2 ? 10 : 6, 0.0085);
  }
  ayar(PIYANO, PBR_PIYANO, -1, MALZ.DUZ);
  yKutu(0, (-0.046 + yAltK) * 0.5, 0.0055, 0.028, hAlt * 0.78, 0.008, 0.003, 1);
  ayar(VURGU, PBR_METAL, -1, MALZ.METAL);
  yKutu(0, yAltK + 0.014, 0.009, 0.046, 0.005, 0.004, 0.0015, 1);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
  g.setAttribute('kanal', new THREE.Float32BufferAttribute(K, 1));
  g.setAttribute('pbr', new THREE.Float32BufferAttribute(Rr, 2));
  g.setAttribute('aMalz', new THREE.Float32BufferAttribute(MZ, 1));
  g.computeBoundingSphere();
  return g;
}

// 7 bağımsız emissive kanalını tek çizim çağrısında süren lamba malzemesi
export function lambaMalzemesiKur() {
  const uL = { value: [0, 0, 0, 0, 0, 0, 0.14] };
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.22,
    metalness: 0.08,
  });
  mat.userData.outlineParameters = { visible: false };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uL = uL;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vLId;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvLId = uv.x;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uL[7];\nvarying float vLId;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        int li = int(clamp(floor(vLId + 0.5), 0.0, 6.0));
        float guc = li == 0 ? uL[0] : li == 1 ? uL[1] : li == 2 ? uL[2] : li == 3 ? uL[3] : li == 4 ? uL[4] : li == 5 ? uL[5] : uL[6];
        totalEmissiveRadiance += diffuseColor.rgb * guc;
      }`);
  };
  mat.customProgramCacheKey = () => 'agrida-lamba-v1';
  mat.userData.uL = uL;

  function guncelle(durum = {}) {
    const far = Number(durum.far) || 0;
    const stop = !!durum.stop;
    const geri = !!durum.geri;
    const sinyal = Number(durum.sinyal) || 0;
    const yanik = !!durum.sinyalYanik;
    const ic = !!durum.ic || far > 0;
    const a = uL.value;
    a[LAMBA.FAR] = far >= 2 ? 3.5 : far === 1 ? 2.0 : 0.0;
    a[LAMBA.STOP] = stop ? 3.2 : far > 0 ? 0.95 : 0.0;
    a[LAMBA.GERI] = geri ? 2.6 : 0.0;
    a[LAMBA.SOL_SINYAL] = (sinyal === 1 || sinyal === 2) && yanik ? 3.2 : 0.0;
    a[LAMBA.SAG_SINYAL] = (sinyal === -1 || sinyal === 2) && yanik ? 3.2 : 0.0;
    a[LAMBA.PLAKA] = far > 0 || durum.taksi ? 1.85 : 0.0;
    a[LAMBA.IC] = ic ? 1.45 : 0.16;
  }

  return { mat, guncelle, uL };
}

// Kadran yüzü: koyu fon + metal çerçeve + gece parlayan kademeli çizgiler + kırmızı devir bölgesi
function kadranCiz(icAg, lamAg, { cx, cy, z, r, cizgiSay = 9, kirmiziSon = 0, egimX = 0.16, renk = '#f2e4c2' }) {
  const m = new THREE.Matrix4().makeTranslation(cx, cy, z)
    .multiply(new THREE.Matrix4().makeRotationX(egimX));

  const arkaM = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.005));
  icAg.ekle(new THREE.CylinderGeometry(r * 1.08, r * 1.08, 0.010, 20).rotateX(Math.PI / 2), '#101318', arkaM);
  icAg.ekle(new THREE.TorusGeometry(r * 1.05, 0.006, 5, 20), '#6d7480', m);

  const onM = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.004));
  lamAg.ekle(new THREE.TorusGeometry(r * 0.94, 0.0038, 4, 20), renk, onM, LAMBA.IC);

  for (let i = 0; i < cizgiSay; i++) {
    const t = i / Math.max(1, cizgiSay - 1);
    const a = -2.1 + t * 4.2;
    const uzun = (i % 2 === 0) ? r * 0.28 : r * 0.16;
    const kalin = (i % 2 === 0) ? 0.0052 : 0.0032;
    const rr = r * 0.74;
    const c = (kirmiziSon > 0 && i >= cizgiSay - kirmiziSon) ? '#ff2a1a' : renk;
    const tm = m.clone()
      .multiply(new THREE.Matrix4().makeTranslation(-Math.sin(a) * rr, Math.cos(a) * rr, -0.006))
      .multiply(new THREE.Matrix4().makeRotationZ(a));
    lamAg.ekle(new THREE.BoxGeometry(kalin, uzun, 0.003), c, tm, LAMBA.IC);
  }
  const kapM = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.013));
  icAg.ekle(new THREE.CylinderGeometry(r * 0.13, r * 0.15, 0.008, 10).rotateX(Math.PI / 2), '#2e333c', kapM);
}

const OYUNCU = { ceket: '#17171a', manset: '#101012', ten: '#cd9068', ten2: '#b8805c', tisort: '#3b3b3e', kot: '#26344f', ayakkabi: '#3a3b3f', sac: '#241b17', sakal: '#2a201a' };

function direksiyonVeEllerKur({ R, mobil, icM, uL, kabin = null, dirTema = {}, koltukRenk = OYUNCU.ceket, tenRenk = OYUNCU.ten }) {
  const elAg = new Ag(), bilekler = [];
  const TEN = tenRenk, TEN2 = OYUNCU.ten2, KOL = koltukRenk, MANS = OYUNCU.manset;

  // 1) Fotoğraf dokulu (deri + delikli deri + kontrast dikiş + saten metal düğme kümeleri + kulakçıklar) gerçekçi direksiyon
  const dirGeo = gercekciDireksiyonGeometrisi(R, mobil ? 1 : 2, dirTema);
  const dirMat = uL ? fotoIcMalzemesi(uL, undefined, { direksiyonMu: true, kabin }) : icM;
  const simit = new THREE.Mesh(dirGeo, dirMat);
  simit.castShadow = false; simit.receiveShadow = true; simit.name = 'direksiyon';
  simit.userData.fotoMalz = dirMat;

  // 2) Dış kamera için saat 9 ve 3'te kavrayan eller (kabin kamerasında icGorunum(true) ile tamamen gizlenir!)
  for (const s of [-1, 1]) {
    const hx = s * R;
    elAg.kutu(hx + (s > 0 ? -0.016 : -0.026), hx + (s > 0 ? 0.026 : 0.016), -0.042, 0.038, -0.012, 0.042, TEN);
    for (let f = -1; f <= 1; f++) {
      elAg.boru([hx + s * 0.012, f * 0.024, -0.004], [hx - s * 0.016, f * 0.024, -0.028], 0.011, TEN2, 5, 0.009);
    }
    elAg.boru([hx - s * 0.008, 0.016, 0.022], [hx - s * 0.020, 0.052, 0.012], 0.012, TEN, 6, 0.0095);
    elAg.boru([hx + s * 0.006, -0.022, 0.040], [hx + s * 0.018, -0.062, 0.115], 0.025, TEN2, 6, 0.028);
    elAg.boru([hx + s * 0.016, -0.058, 0.105], [hx + s * 0.026, -0.086, 0.160], 0.035, MANS, 7, 0.037);
    bilekler.push([hx + s * 0.024, -0.082, 0.152]);
  }

  const eller = new THREE.Mesh(elAg.geometri(true, false), icM);
  eller.castShadow = false; eller.receiveShadow = true; eller.name = 'surucu_eller';
  return { simit, eller, bilekler, kolRenk: KOL };
}

function surucuEkle(hedefAg, { ex, ey, ez, yTaban, icM, koltukRenk = OYUNCU.ceket, tenRenk = OYUNCU.ten, mobil = false, ayri = false }) {
  const PANT = OYUNCU.kot, AYAK = OYUNCU.ayakkabi, SAC = OYUNCU.sac, YAKA = OYUNCU.tisort;
  const zSirt = ez - 0.11;
  const yOtur = yTaban + 0.24;
  const yOmuz = ey - 0.18;
  const icAg = ayri ? new Ag() : hedefAg;

  icAg.kutu(ex - 0.19, ex + 0.19, yOtur, yOmuz, zSirt - 0.06, zSirt + 0.12, koltukRenk);
  icAg.kutu(ex - 0.08, ex + 0.08, yOmuz - 0.05, yOmuz + 0.03, zSirt + 0.02, zSirt + 0.11, YAKA);
  icAg.kutu(ex - 0.055, ex + 0.055, yOtur + 0.02, yOmuz - 0.04, zSirt + 0.10, zSirt + 0.123, YAKA);
  for (const s of [-1, 1]) {
    icAg.boru([ex + s * 0.20, yOmuz - 0.03, zSirt + 0.03], [ex + s * 0.24, yOmuz - 0.20, zSirt + 0.22], 0.052, koltukRenk, 6, 0.046);
  }
  for (const s of [-1, 1]) {
    const bx = ex + s * 0.10;
    icAg.boru([bx, yOtur + 0.04, zSirt + 0.08], [bx, yOtur + 0.05, zSirt + 0.44], 0.068, PANT, 6, 0.058);
    icAg.boru([bx, yOtur + 0.05, zSirt + 0.44], [bx, yTaban + 0.08, zSirt + 0.56], 0.052, PANT, 6, 0.044);
    icAg.kutu(bx - 0.045, bx + 0.045, yTaban + 0.03, yTaban + 0.09, zSirt + 0.52, zSirt + 0.68, AYAK);
  }

  const kAg = new Ag();
  kAg.boru([ex, yOmuz, zSirt + 0.04], [ex, ey - 0.08, ez - 0.03], 0.048, tenRenk, 7, 0.045);
  kAg.ekle(new THREE.IcosahedronGeometry(0.105, mobil ? 1 : 2).scale(0.92, 1.08, 0.98).translate(ex, ey, ez - 0.03), tenRenk);
  kAg.ekle(new THREE.IcosahedronGeometry(0.112, mobil ? 1 : 2).scale(0.96, 0.74, 1.04).translate(ex, ey + 0.062, ez - 0.048), SAC);
  kAg.ekle(new THREE.IcosahedronGeometry(0.100, mobil ? 0 : 2).scale(0.95, 0.62, 1.0).translate(ex, ey - 0.052, ez - 0.022), OYUNCU.sakal);
  const kafa = new THREE.Mesh(kAg.geometri(true, false), icM);
  kafa.castShadow = false;
  kafa.name = 'surucu_kafa';
  let govde = null;
  if (ayri) {
    govde = new THREE.Mesh(icAg.geometri(true, false), icM);
    govde.castShadow = false; govde.receiveShadow = true; govde.name = 'surucu_govde';
  }
  return { govde, kafa };
}

// Ana araç içi kurucu: tüm araçlar için torpido, kadran/ibreler, konsol, kapı/tavan, sürücü ve gerçekçi direksiyon
export function aracIciKur(grup, korunan, icAg, lamAg, icM, lambaM, cfg, sec = {}) {
  const sade = sec.ic === false;
  const mobil = !!sec.mobil;
  const [ex, ey, ez] = cfg.goz;
  const en = cfg.en;
  const hw = en * 0.5;
  const yTaban = cfg.yTaban;
  const R = cfg.direksiyonR ?? 0.19;
  const kolonEgim = cfg.kolonEgim ?? 0.38;
  const maxKmh = cfg.maxKmh ?? 180;
  const maxRpm = cfg.maxRpm ?? 7000;
  const acikKabin = !!cfg.acikKabin;
  const yalniz = !!cfg.yalnizSurucu;

  const sx = ex;
  const sy = ey - (cfg.direksiyonAsagi ?? 0.31);
  const sz = ez + (cfg.direksiyonIleri ?? 0.62);
  const gz = sz + 0.16;
  const gy = ey - (cfg.kadranAsagi ?? 0.21);
  const zSirt = ez - 0.16;

  const TORP_UST = '#23262c', TORP_ALT = '#32363f', KONSOL = '#1d2026', METAL = '#6c727c';
  const KOLTUK1 = cfg.koltukRenk ?? '#39414f', KOLTUK2 = '#475163', TAVAN = '#bfb9ac', KAPI_IC = '#2f333c';

  if (sade) {
    if (!acikKabin) {
      icAg.kutu(-hw, hw, yTaban, yTaban + 0.04, zSirt - 0.30, sz + 0.32, '#1e2026');
      icAg.kutu(-hw + 0.02, hw - 0.02, sy - 0.16, gy + 0.07, sz + 0.14, sz + 0.36, TORP_UST);
      for (const cx of (cfg.tekKoltuk ? [ex] : [ex, -ex])) {
        icAg.kutu(cx - 0.20, cx + 0.20, yTaban + 0.05, yTaban + 0.22, zSirt, zSirt + 0.42, KOLTUK1);
        icAg.kutu(cx - 0.19, cx + 0.19, yTaban + 0.20, ey - 0.10, zSirt - 0.04, zSirt + 0.06, KOLTUK2);
      }
    }
    const dirG = new THREE.Group();
    dirG.position.set(sx, sy, sz);
    dirG.rotation.set(-kolonEgim, Math.PI, 0, 'YXZ');
    grup.add(dirG);
    const bosIbre = { hiz() {}, devir() {} };
    return {
      direksiyon: dirG,
      ibreler: bosIbre,
      kabinGoz: (v) => v.set(ex, ey, ez).applyMatrix4(grup.matrixWorld),
      icGorunum() {},
    };
  }

  // ---- 2) AYRINTILI TORPİDO, KOLON KILIFI & KOLLAR, ORTA KONSOL, KAPI VE TAVAN DÖŞEMESİ ----
  if (yalniz) {
    // modern kokpit: torpido, konsol, kapı, tavan ve koltuklar arac-kokpit.js'te
  } else if (acikKabin) {
    icAg.kutu(-0.27, 0.27, sy - 0.22, gy + 0.10, gz + 0.026, gz + 0.26, '#24272d');
    icAg.kutu(-0.29, 0.29, gy + 0.08, gy + 0.13, gz - 0.04, gz + 0.26, '#1a1c20');
    icAg.kutu(-0.28, -0.24, gy - 0.09, gy + 0.10, gz - 0.02, gz + 0.04, '#1a1c20');
    icAg.kutu(0.24, 0.28, gy - 0.09, gy + 0.10, gz - 0.02, gz + 0.04, '#1a1c20');
    icAg.boru([sx, sy - 0.03, sz + 0.04], [sx, sy - 0.28, gz + 0.06], 0.032, '#1a1c20', 8);
    icAg.boru([sx - 0.18, gy - 0.02, gz + 0.01], [sx - 0.25, gy + 0.06, sz + 0.04], 0.010, '#8d929a', 5);
    icAg.ekle(new THREE.SphereGeometry(0.018, 6, 5).translate(sx - 0.25, gy + 0.065, sz + 0.035), '#c93824');
    icAg.kutu(ex - 0.23, ex + 0.23, yTaban + 0.14, yTaban + 0.26, zSirt, zSirt + 0.38, '#1f2228');
    icAg.kutu(ex - 0.22, ex + 0.22, yTaban + 0.24, ey - 0.20, zSirt - 0.06, zSirt + 0.04, '#262930');
    icAg.boru([-0.34, yTaban + 0.10, zSirt + 0.18], [-0.36, yTaban + 0.44, zSirt + 0.22], 0.012, METAL, 5);
    icAg.ekle(new THREE.SphereGeometry(0.022, 6, 5).translate(-0.36, yTaban + 0.45, zSirt + 0.22), '#d89b24');
  } else {
    const zTorpArka = gz + 0.032;
    const zTorpOn = Math.max(zTorpArka + 0.22, cfg.zOnCamAlt ?? (zTorpArka + 0.28));
    const yTorpUst = gy + 0.082;
    const yTorpAlt = sy - 0.24;

    icAg.malz(MALZ.HALI);
    icAg.kutu(-hw, hw, yTaban, yTaban + 0.04, (cfg.zArka ?? zSirt - 0.40), zTorpOn, '#181a1f');
    icAg.kutu(-hw + 0.02, hw - 0.02, yTaban + 0.02, yTorpAlt + 0.06, zTorpOn - 0.06, zTorpOn - 0.01, '#181a1f');
    icAg.malz(MALZ.METAL);
    for (const px of [ex + 0.11, ex, ex - 0.11]) {
      icAg.kutu(px - 0.024, px + 0.024, yTaban + 0.10, yTaban + 0.18, zTorpArka + 0.12, zTorpArka + 0.14, '#2f343d');
    }

    icAg.malz(MALZ.PLASTIK);
    icAg.kutu(-hw + 0.02, hw - 0.02, yTorpAlt, yTorpUst - 0.055, zTorpArka + 0.02, zTorpOn, TORP_ALT);
    icAg.kutu(-hw + 0.02, hw - 0.02, yTorpUst - 0.06, yTorpUst, zTorpArka - 0.01, zTorpOn + 0.02, TORP_UST);
    icAg.kutu(ex - 0.22, ex + 0.22, yTorpUst - 0.01, yTorpUst + 0.045, gz - 0.045, zTorpArka + 0.16, TORP_UST);
    icAg.kutu(ex - 0.23, ex - 0.19, gy - 0.09, yTorpUst + 0.045, gz - 0.04, zTorpArka + 0.08, TORP_UST);
    icAg.kutu(ex + 0.19, ex + 0.23, gy - 0.09, yTorpUst + 0.045, gz - 0.04, zTorpArka + 0.08, TORP_UST);
    icAg.kutu(ex - 0.20, ex + 0.20, gy - 0.095, yTorpUst + 0.02, zTorpArka - 0.004, zTorpArka + 0.03, '#0e1015');

    // Gerçekçi iki parçalı direksiyon kolon kılıfı + körük + konik sinyal ve silecek kolları (#116.2)
    icAg.boru([sx, sy - 0.012, sz + 0.030], [sx, sy - 0.065, sz + 0.105], 0.048, '#1b1d22', 12, 0.056);
    icAg.kutu(sx - 0.058, sx + 0.058, sy - 0.072, sy + 0.026, sz + 0.046, sz + 0.128, '#1b1d22'); // üst/alt kolon kılıfı
    icAg.boru([sx, sy - 0.065, sz + 0.105], [sx, sy - 0.115, gz + 0.025], 0.052, '#14161a', 10, 0.058); // kolon körüğü
    for (const [s, egY] of [[1, 0.034], [-1, 0.030]]) {
      // Sol sinyal/far kolu (+X) ve sağ silecek kolu (-X): körük, konik gövde ve döner uç halkası
      icAg.boru([sx + s * 0.048, sy + 0.004, sz + 0.068], [sx + s * 0.072, sy + 0.010, sz + 0.066], 0.014, '#14161a', 7, 0.011);
      icAg.boru([sx + s * 0.070, sy + 0.010, sz + 0.066], [sx + s * 0.155, sy + egY, sz + 0.054], 0.0095, '#191b20', 8, 0.0075);
      icAg.boru([sx + s * 0.155, sy + egY, sz + 0.054], [sx + s * 0.184, sy + egY + 0.008, sz + 0.050], 0.0105, '#262930', 8, 0.0090);
      icAg.boru([sx + s * 0.146, sy + egY - 0.002, sz + 0.055], [sx + s * 0.154, sy + egY, sz + 0.054], 0.0108, METAL, 8, 0.0108);
    }

    const kx = 0;
    icAg.kutu(kx - 0.15, kx + 0.15, yTaban + 0.04, yTorpUst - 0.03, zTorpArka + 0.01, zTorpArka + 0.18, KONSOL);
    for (const s of [-1, 1]) {
      const vx = kx + s * 0.065;
      icAg.kutu(vx - 0.048, vx + 0.048, gy - 0.01, gy + 0.045, zTorpArka, zTorpArka + 0.02, '#111317');
      for (let i = 0; i < 3; i++) {
        icAg.kutu(vx - 0.042, vx + 0.042, gy + i * 0.016, gy + 0.005 + i * 0.016, zTorpArka - 0.004, zTorpArka + 0.006, '#3a3f4a');
      }
    }
    for (const s of [-1, 1]) {
      const vx = s * (hw - 0.09);
      icAg.kutu(vx - 0.042, vx + 0.042, gy - 0.02, gy + 0.035, zTorpArka + 0.02, zTorpArka + 0.04, '#121418');
    }
    const ry = gy - 0.075;
    icAg.kutu(kx - 0.11, kx + 0.11, ry - 0.035, ry + 0.035, zTorpArka - 0.005, zTorpArka + 0.025, '#14161b');
    lamAg.kutu(kx - 0.068, kx + 0.068, ry - 0.010, ry + 0.018, zTorpArka - 0.009, zTorpArka - 0.003, '#4ce0a8', LAMBA.IC);
    icAg.ekle(new THREE.CylinderGeometry(0.013, 0.013, 0.016, 8).rotateX(Math.PI / 2).translate(kx - 0.088, ry, zTorpArka - 0.010), METAL);
    icAg.ekle(new THREE.CylinderGeometry(0.013, 0.013, 0.016, 8).rotateX(Math.PI / 2).translate(kx + 0.088, ry, zTorpArka - 0.010), METAL);
    lamAg.kutu(kx - 0.016, kx + 0.016, ry + 0.044, ry + 0.062, zTorpArka - 0.008, zTorpArka, '#e63224', LAMBA.IC);
    for (let i = -1; i <= 1; i++) {
      icAg.ekle(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 8).rotateX(Math.PI / 2).translate(kx + i * 0.055, ry - 0.065, zTorpArka - 0.008), '#3d424c');
    }
    icAg.kutu(-hw + 0.08, -0.18, yTorpAlt + 0.04, gy - 0.01, zTorpArka + 0.04, zTorpArka + 0.07, '#282c34');
    icAg.kutu(-hw * 0.56 - 0.04, -hw * 0.56 + 0.04, gy - 0.045, gy - 0.028, zTorpArka + 0.03, zTorpArka + 0.05, METAL);

    const yTunel = yTaban + 0.14;
    const zVites = sz - 0.06;
    icAg.kutu(-0.12, 0.12, yTaban + 0.03, yTunel, zSirt - 0.05, zTorpArka + 0.14, '#20232a');
    icAg.ekle(new THREE.ConeGeometry(0.052, 0.09, 8).translate(0, yTunel + 0.045, zVites), '#181a1f');
    icAg.boru([0, yTunel + 0.06, zVites], [0.01, yTunel + 0.28, zVites + 0.03], 0.009, METAL, 6);
    icAg.ekle(new THREE.SphereGeometry(0.026, 8, 6).translate(0.01, yTunel + 0.295, zVites + 0.032), '#17191d');
    const zElFren = zSirt + 0.18;
    icAg.boru([-0.03, yTunel + 0.01, zElFren - 0.06], [-0.03, yTunel + 0.09, zElFren + 0.14], 0.016, '#1a1c21', 6);
    icAg.ekle(new THREE.CylinderGeometry(0.008, 0.008, 0.018, 6).rotateX(Math.PI / 2).translate(-0.03, yTunel + 0.095, zElFren + 0.15), METAL);

    if (!mobil) {
      const yKapiUst = Math.min(gy + 0.01, (cfg.yCamAlt ?? (gy + 0.01)) - 0.005);
      for (const s of [-1, 1]) {
        const dx = s * (hw - 0.025);
        icAg.kutu(dx - 0.02, dx + 0.02, yTaban + 0.06, yKapiUst, zSirt - 0.08, zTorpArka + 0.08, KAPI_IC);
        const yKolcak = Math.min(yTaban + 0.36, yKapiUst - 0.14);
        icAg.kutu(dx - s * 0.052, dx, yKolcak - 0.025, yKolcak + 0.025, zSirt + 0.04, zSirt + 0.44, '#22252c');
        icAg.kutu(dx - s * 0.034, dx - s * 0.010, yKapiUst - 0.12, yKapiUst - 0.085, zSirt + 0.34, zSirt + 0.44, METAL);
        icAg.kutu(dx - s * 0.030, dx - s * 0.010, yKolcak + 0.02, yKolcak + 0.055, zSirt + 0.42, zSirt + 0.50, '#181a1f');
      }
    }

    const yTav = cfg.yTavan ?? (ey + 0.24);
    const zTavOn = cfg.zOnCamUst ?? (sz + 0.10);
    const zTavArka = cfg.zTavanArka ?? (zSirt - 0.50);
    if (!cfg.tavansiz) {
      icAg.malz(MALZ.ALCANTARA);
      icAg.dortgen([-hw + 0.10, yTav, zTavOn], [hw - 0.10, yTav, zTavOn], [hw - 0.10, yTav, zTavArka], [-hw + 0.10, yTav, zTavArka], TAVAN, true);
      icAg.malz(MALZ.PLASTIK);
      icAg.kutu(-0.075, 0.075, yTav - 0.022, yTav, ez + 0.10, ez + 0.24, '#363a42');
      lamAg.kutu(-0.055, 0.055, yTav - 0.026, yTav - 0.016, ez + 0.12, ez + 0.22, '#ffe4a8', LAMBA.IC);
    }

    const zAyna = zTavOn - 0.04;
    const yAyna = yTav - 0.085;
    icAg.boru([0, yTav, zTavOn - 0.01], [0, yAyna + 0.02, zAyna], 0.008, '#1b1d22', 5);
    icAg.kutu(-0.105, 0.105, yAyna - 0.030, yAyna + 0.030, zAyna - 0.008, zAyna + 0.012, '#1d2026');
    icAg.kutu(-0.096, 0.096, yAyna - 0.024, yAyna + 0.024, zAyna - 0.011, zAyna - 0.006, '#7a8a98');

    for (const s of [-1, 1]) {
      const gx0 = s > 0 ? 0.14 : -(hw - 0.16);
      const gx1 = s > 0 ? (hw - 0.16) : -0.14;
      if (gx1 - gx0 > 0.10) {
        icAg.kutu(gx0, gx1, yTav - 0.055, yTav - 0.010, zTavOn - 0.03, zTavOn + 0.01, '#a9a295');
      }
    }

    if (cfg.tutamaklar) {
      for (const s of [-1, 1]) {
        const tx = s * 0.42;
        icAg.boru([tx, yTav - 0.10, zTavArka + 0.30], [tx, yTav - 0.10, ez - 0.35], 0.014, METAL, 6);
        for (let z = ez - 0.55; z > zTavArka + 0.40; z -= 0.85) {
          icAg.boru([tx, yTav, z], [tx, yTav - 0.10, z], 0.010, METAL, 5);
          icAg.kutu(tx - 0.012, tx + 0.012, yTav - 0.26, yTav - 0.10, z - 0.014, z + 0.014, '#24272e');
        }
      }
    }

    if (!cfg.koltuklarDisarda) {
      icAg.malz(MALZ.DERI);
      for (const cx of (cfg.tekKoltuk ? [ex] : [ex, -ex])) {
        icAg.kutu(cx - 0.21, cx + 0.21, yTaban + 0.05, yTaban + 0.22, zSirt, zSirt + 0.42, KOLTUK1);
        icAg.kutu(cx - 0.20, cx + 0.20, yTaban + 0.20, ey - 0.12, zSirt - 0.05, zSirt + 0.04, KOLTUK2);
        icAg.kutu(cx - 0.10, cx + 0.10, ey - 0.07, ey + 0.06, zSirt - 0.06, zSirt + 0.01, KOLTUK1);
      }
      if (cfg.arkaKoltukZ !== null && cfg.arkaKoltukZ !== undefined) {
        const az = cfg.arkaKoltukZ;
        icAg.kutu(-hw + 0.08, hw - 0.08, yTaban + 0.06, yTaban + 0.24, az - 0.22, az + 0.20, KOLTUK1);
        icAg.kutu(-hw + 0.08, hw - 0.08, yTaban + 0.22, yTaban + 0.66, az - 0.28, az - 0.18, KOLTUK2);
      }
      icAg.malz(MALZ.PLASTIK);
    }
  }

  // ---- 3) KADRANLAR VE İBRELER ----
  let ibreIM = null, ibreler;
  if (yalniz) {
    ibreler = {
      hiz(kmh) { kollariGuncelle?.(); cfg.ibreler?.hiz?.(kmh); },
      devir(rpm) { cfg.ibreler?.devir?.(rpm); },
      vites(v) { cfg.ibreler?.vites?.(v); },
    };
  } else {
    const kadranEgim = acikKabin ? 0.20 : 0.12;
    const rAna = acikKabin ? 0.064 : 0.066;
    const xHiz = ex + 0.082;
    const xDev = ex - 0.082;
    kadranCiz(icAg, lamAg, { cx: xHiz, cy: gy, z: gz, r: rAna, cizgiSay: 9, kirmiziSon: 0, egimX: kadranEgim, renk: '#f4e5c0' });
    kadranCiz(icAg, lamAg, { cx: xDev, cy: gy, z: gz, r: rAna, cizgiSay: 8, kirmiziSon: 2, egimX: kadranEgim, renk: '#f4e5c0' });
    kadranCiz(icAg, lamAg, { cx: ex, cy: gy + 0.032, z: gz, r: 0.024, cizgiSay: 5, kirmiziSon: 0, egimX: kadranEgim, renk: '#d8e6f4' });
    kadranCiz(icAg, lamAg, { cx: ex, cy: gy - 0.030, z: gz, r: 0.024, cizgiSay: 5, kirmiziSon: 1, egimX: kadranEgim, renk: '#d8e6f4' });

    lamAg.kutu(ex + 0.026, ex + 0.050, gy + 0.060, gy + 0.072, gz - 0.015, gz - 0.008, '#2cf052', LAMBA.SOL_SINYAL);
    lamAg.kutu(ex - 0.050, ex - 0.026, gy + 0.060, gy + 0.072, gz - 0.015, gz - 0.008, '#2cf052', LAMBA.SAG_SINYAL);
    lamAg.kutu(ex - 0.009, ex + 0.009, gy + 0.060, gy + 0.072, gz - 0.015, gz - 0.008, '#3898ff', LAMBA.FAR);

    const ibreAg = new Ag();
    ibreAg.dortgen([-0.0042, -0.010, 0], [0.0042, -0.010, 0], [0.0014, 0.054, 0], [-0.0014, 0.054, 0], '#ff3d1f', true, LAMBA.IC);
    ibreIM = new THREE.InstancedMesh(ibreAg.geometri(true, true), lambaM, 4);
    ibreIM.frustumCulled = false;
    ibreIM.castShadow = false;
    ibreIM.name = 'ibreler';
    ibreIM.visible = false;
    grup.add(ibreIM);
    korunan.add(ibreIM);

    const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _t = new THREE.Matrix4(), _sc = new THREE.Matrix4();
    const ibreYerlestir = (idx, cx, cy, z, olcek, aci) => {
      _m.makeTranslation(cx, cy, z);
      _r.makeRotationX(kadranEgim);
      _m.multiply(_r);
      _t.makeTranslation(0, 0, -0.012);
      _m.multiply(_t);
      _r.makeRotationZ(aci);
      _m.multiply(_r);
      _sc.makeScale(olcek, olcek, 1);
      _m.multiply(_sc);
      ibreIM.setMatrixAt(idx, _m);
      ibreIM.instanceMatrix.needsUpdate = true;
    };
    ibreYerlestir(0, xHiz, gy, gz, rAna / 0.064, -2.1);
    ibreYerlestir(1, xDev, gy, gz, rAna / 0.064, -2.1 + (850 / maxRpm) * 4.2);
    ibreYerlestir(2, ex, gy + 0.032, gz, 0.36, 0.95);
    ibreYerlestir(3, ex, gy - 0.030, gz, 0.36, -0.15);

    ibreler = {
      hiz(kmh) {
        kollariGuncelle?.();
        const oran = Math.max(0, Math.min(1, (Number(kmh) || 0) / maxKmh));
        ibreYerlestir(0, xHiz, gy, gz, rAna / 0.064, -2.1 + oran * 4.2);
      },
      devir(rpm) {
        const oran = Math.max(0, Math.min(1, (Number(rpm) || 0) / maxRpm));
        ibreYerlestir(1, xDev, gy, gz, rAna / 0.064, -2.1 + oran * 4.2);
      },
    };
  }

  // ---- 5) DİREKSİYON + ELLER (kabinde GLB sürücünün kolları görünür, çizim sürücününkiler gizli; #116.1'deki gizleme ?eller=0 ile) ----
  const dirKok = new THREE.Group();
  dirKok.position.set(sx, sy, sz);
  dirKok.rotation.set(-kolonEgim, Math.PI, 0, 'YXZ');
  const uL = lambaM?.userData?.uL ?? null;
  const { simit: direksiyon, eller, bilekler, kolRenk } = direksiyonVeEllerKur({
    R, mobil, icM, uL, kabin: cfg.kabinIsik ?? null, dirTema: cfg.direksiyonTema ?? {}, koltukRenk: OYUNCU.ceket,
  });
  dirKok.add(direksiyon);
  grup.add(dirKok);

  const elKok = new THREE.Group();
  elKok.add(eller); dirKok.add(elKok);

  const kolAg = new Ag(); kolAg.boru([0, 0, 0], [0, 1, 0], 0.033, kolRenk, 7, 0.041);
  const kolGeo = kolAg.geometri(true, false);
  const kollar = [0, 1].map(() => {
    const m = new THREE.Mesh(kolGeo, icM);
    m.castShadow = false; m.receiveShadow = true; m.name = 'surucu_onkol';
    grup.add(m); korunan.add(m);
    return m;
  });

  const dirsekler = [-1, 1].map((s) => new THREE.Vector3(ex + s * 0.24, ey - 0.38, ez + 0.11));
  const _bv = new THREE.Vector3(), _yv = new THREE.Vector3(0, 1, 0), _dv = new THREE.Vector3(), _gozD = new THREE.Vector3();
  let surucu = null;
  let kabinde = false;

  // ?eller=0: GLB sürücünün kol/omuz kemiklerini bulup kabinde (icGorunum(true)) göz küresi merkezine (kd < 0.33 discard bölgesi) çökertir,
  // dış kamerada (icGorunum(false)) dinlenme konumuna ve ölçek=1'e geri yükler (#116.1).
  // 2026-12-22 (kullanıcı isteği): eller kabinde yeniden görünür, avuçla çevirir (glb-surucu.js); ?eller=0 eski hâli açar.
  const ELLER_KABINDE = typeof location === 'undefined' || new URLSearchParams(location.search).get('eller') !== '0';
  let glbKolKemikleri = null;
  function glbKolKemikleriniBul() {
    if (glbKolKemikleri) return glbKolKemikleri;
    const bulunan = [];
    grup.traverse((o) => {
      if (!o.isSkinnedMesh || !o.skeleton?.bones) return;
      for (const ad of ['clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r']) {
        const b = o.skeleton.bones.find((x) => x.name === ad);
        if (b && !bulunan.includes(b)) {
          if (!b.userData.__ilkKonum) b.userData.__ilkKonum = b.position.clone();
          bulunan.push(b);
        }
      }
    });
    if (bulunan.length) glbKolKemikleri = bulunan;
    return glbKolKemikleri;
  }

  function surucuKolGorunurluguUygula() {
    if (kabinde) {
      eller.visible = false;
      kollar[0].visible = false;
      kollar[1].visible = false;
      if (kafa) kafa.visible = false;
      if (surucuGovde) surucuGovde.visible = false;
      const kemikler = ELLER_KABINDE ? null : glbKolKemikleriniBul();
      if (kemikler) {
        grup.updateWorldMatrix(true, false);
        grup.localToWorld(_gozD.set(ex, ey, ez));
        for (const b of kemikler) {
          if (b.parent) {
            b.parent.updateWorldMatrix(true, false);
            b.position.copy(_gozD);
            b.parent.worldToLocal(b.position);
          }
          b.scale.setScalar(1e-5);
          b.updateMatrixWorld(true);
        }
      }
    } else {
      const kemikler = ELLER_KABINDE ? null : glbKolKemikleriniBul();
      if (kemikler) {
        for (const b of kemikler) {
          if (b.userData.__ilkKonum) b.position.copy(b.userData.__ilkKonum);
          b.scale.setScalar(1);
          b.updateMatrixWorld(true);
        }
      }
    }
  }

  const kollariGuncelle = () => {
    elKok.rotation.z = Math.max(-0.6, Math.min(0.6, direksiyon.rotation.z));
    dirKok.updateMatrix(); elKok.updateMatrix();
    for (let i = 0; i < 2; i++) {
      _bv.set(...bilekler[i]).applyMatrix4(elKok.matrix).applyMatrix4(dirKok.matrix);
      const e = Math.abs(dirsekler[0].x - _bv.x) < Math.abs(dirsekler[1].x - _bv.x) ? dirsekler[0] : dirsekler[1];
      _dv.subVectors(_bv, e); const Ln = _dv.length() || 0.01;
      kollar[i].position.copy(e); kollar[i].quaternion.setFromUnitVectors(_yv, _dv.multiplyScalar(1 / Ln)); kollar[i].scale.set(1, Ln, 1);
    }
    if (!kabinde) surucuKolGorunurluguUygula();
    surucu?.guncelle();
    if (kabinde) surucuKolGorunurluguUygula();
  };

  // GLB eşzamansız yüklendiğinde icGorunum(true) çoktan çağrılmışsa ilk çizimden hemen önce kolları gizle
  const eskiDirOnBefore = direksiyon.onBeforeRender;
  direksiyon.onBeforeRender = function (...args) {
    eskiDirOnBefore?.apply(this, args);
    if (kabinde) surucuKolGorunurluguUygula();
  };

  // ---- 6) OTURAN SÜRÜCÜ + GİZLENEBİLİR KAFA VE GÖVDE ----
  const glbVar = glbSurucuSecili();
  const { govde: surucuGovde, kafa } = surucuEkle(icAg, { ex, ey, ez, yTaban, icM, koltukRenk: OYUNCU.ceket, mobil, ayri: true });
  grup.add(kafa); korunan.add(kafa);
  if (surucuGovde) { grup.add(surucuGovde); korunan.add(surucuGovde); }
  if (glbVar) {
    surucu = glbSurucuKur({ grup, goz: [ex, ey, ez], alcalt: cfg.surucuAlcalt ?? 0, yTaban, elKok, R, simit: direksiyon, cizimParcalari: [eller, ...kollar], cizimKafa: kafa, cizimGovde: surucuGovde, mobil });
  }
  kollariGuncelle();

  return {
    direksiyon,
    ibreler,
    kollariGuncelle,
    kabinGoz(v) {
      return v.set(ex, ey, ez).applyMatrix4(grup.matrixWorld);
    },
    icGorunum(acik) {
      const a = !!acik;
      kabinde = a;
      if (surucu) {
        if (!a) surucuKolGorunurluguUygula();
        surucu.icGorunum(a);
        if (!a) surucu.guncelle();
      } else {
        eller.visible = !a;
        kollar[0].visible = !a;
        kollar[1].visible = !a;
        kafa.visible = !a;
        if (surucuGovde) surucuGovde.visible = !a;
      }
      if (a) surucuKolGorunurluguUygula();
      if (ibreIM) ibreIM.visible = a;
      cfg.icGorunum?.(a);
    },
  };
}
