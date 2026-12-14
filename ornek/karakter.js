// Gerçekçi Doğubayazıt karakterleri: tek SkinnedMesh (karakter başına 1 çizim!), 17 kemikli iskelet,
// yumuşak organik insan anatomisi, ayrıntılı yüz (göz, göz kapağı, kaş, burun, dudak, bıyık/sakal), yöresel ve
// gündelik giyim (kasket, şalvar+köstek, desenli yazma/başörtüsü, uzun etek, manto, eşofman, işçi bareti+reflektif
// yelek, dağcı montu+çanta+bere, turist şapka+çanta+fotoğraf makinesi) ve tek paylaşımlı kumaş desenli malzeme.
// Arayüz: karakterOlustur(tohum?, secenek?) → { grup, animasyon(dt, opts), ozellikler }
// Köken: ayak tabanı y = 0, ileri yön +Z. Masaüstü ≤ 4.000 üçgen, mobil ≤ 1.800 üçgen.

import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';

// ---------------- Kararlı PRNG ----------------
function prng(tohum) {
  let s = (Number(tohum) >>> 0) || 123456789;
  s = Math.imul(s ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const sec = (r, d) => d[Math.floor(r() * d.length)];

// ---------------- Soluk ve gerçekçi Doğubayazıt renk paletleri ----------------
const TEN = ['#e5bfa2', '#dab08f', '#ce9f7c', '#c3906e', '#ead0b8', '#d5a886'];
const SAC_GENC = ['#1c1816', '#2b221c', '#3d2c20', '#4f3a29', '#251e1a'];
const SAC_YASLI = ['#8d8a85', '#a5a29c', '#6e6a65', '#b8b5ae', '#5a5652'];
const CEKET_ERKEK = ['#344252', '#455143', '#5c4b3d', '#3e4248', '#4c5864', '#57423c', '#3b4a48', '#685947'];
const YELEK_ERKEK = ['#43464b', '#524438', '#394652', '#4a4e42', '#5b3d3a', '#635646'];
const GOMLEK = ['#e0dad0', '#ccd5dc', '#ddd2bf', '#c5cec7', '#d7cac2', '#d2d8de'];
const PANTOLON = ['#343942', '#43413d', '#4c463d', '#313d4d', '#544d42', '#3a3c40'];
const ETEK_KADIN = ['#5e383d', '#3a4b59', '#4f463b', '#3e5246', '#614a42', '#483f54', '#524339'];
const MANTO_KADIN = ['#4a4642', '#3c4954', '#5c443f', '#465249', '#61564a', '#433d4a', '#6e5c4d'];
const YAZMA_KADIN = ['#c8b9a6', '#8f474a', '#496e78', '#b59259', '#d8d0c4', '#72506a', '#567058', '#a6654e'];
const COCUK_UST = ['#486684', '#9e4c44', '#4d7354', '#b08846', '#685278', '#447078'];
const COCUK_ALT = ['#323842', '#3c434d', '#3a3e38', '#443d39'];
const DAGCI_MONT = ['#9c3f34', '#385c78', '#3f6b52', '#b37a32', '#47525e'];
const TURIST_UST = ['#5d7362', '#6e7c85', '#a38968', '#8c5646', '#4d6575'];
const AYAKKABI = ['#282422', '#3d2d22', '#33302d', '#4a382b', '#2d3136'];
const KASKET = ['#4a4640', '#38404a', '#5c4e40', '#4d504a', '#574b44'];

// Kumaş desen numaraları (gölgelendirici)
const K_DUZ = 0;       // ten, saç, ayakkabı, düz mat yüzey
const K_CIZGI = 1;     // ince kumaş / takım çizgisi
const K_EKOSE = 2;     // Anadolu ekose / kareli desen
const K_YAZMA = 3;     // yazma / başörtüsü çiçek-nokta motifi
const K_ORGU = 4;      // örgü kazak / yelek / bere dokusu
const K_REFLEKTIF = 5; // işçi yeleği parlak reflektif şeridi

// ---------------- Tek paylaşımlı gölgelendiricili karakter malzemesi ----------------
let _paylasimliMalzeme = null;
function karakterMalzemeAl() {
  if (_paylasimliMalzeme) return _paylasimliMalzeme;
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.87,
    metalness: 0.0,
  });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec2 aKumas;\nvarying vec2 vKumas;\nvarying vec3 vKP;'
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n  vKumas = aKumas;\n  vKP = position;' // bağlama pozu koordinatı: hareket ederken desen kaymaz!
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vKumas;
        varying vec3 vKP;
        float kHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float kDesen(out float refl) {
          refl = 0.0;
          float id = floor(vKumas.x + 0.5);
          float sc = max(0.2, vKumas.y);
          vec2 uv = vec2(atan(vKP.x, vKP.z + 1e-4) * 0.16, vKP.y) * sc;
          if (id < 0.5) {
            return 0.988 + 0.024 * kHash(floor(vKP.xy * 120.0));
          } else if (id < 1.5) {
            // İnce dikey kumaş çizgisi
            float c = smoothstep(0.35, 0.5, abs(fract(uv.x * 26.0) - 0.5));
            return mix(0.91, 1.05, c);
          } else if (id < 2.5) {
            // Yumuşak ekose (flanel / yelek / etek)
            float gx = smoothstep(0.32, 0.48, abs(fract(uv.x * 13.0) - 0.5));
            float gy = smoothstep(0.32, 0.48, abs(fract(uv.y * 13.0) - 0.5));
            return 0.86 + 0.14 * gx + 0.10 * gy - 0.06 * gx * gy;
          } else if (id < 3.5) {
            // Yazma / başörtüsü: zarif yöresel çiçek-nokta deseni
            vec2 q = fract(vec2(vKP.x + vKP.z * 0.7, vKP.y) * 26.0 * sc) - 0.5;
            float d = length(q);
            float cicek = 1.0 - smoothstep(0.13, 0.23, d);
            float kenar = smoothstep(0.42, 0.49, max(abs(q.x), abs(q.y)));
            return 0.92 + 0.26 * cicek - 0.11 * kenar;
          } else if (id < 4.5) {
            // Örgü kazak / bere / yün
            float s1 = sin(uv.x * 95.0) * 0.5 + 0.5;
            float s2 = sin(uv.y * 72.0 + s1 * 1.4) * 0.5 + 0.5;
            return 0.90 + 0.15 * s2;
          } else {
            // Reflektif işçi şeridi / metal köstek
            refl = 1.0;
            return 1.12;
          }
        }`
      )
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n  float _kRefl = 0.0;\n  diffuseColor.rgb *= kDesen(_kRefl);'
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * _kRefl * 0.28;'
      );
  };
  m.customProgramCacheKey = () => 'karakter-kumas-v2';
  _paylasimliMalzeme = m;
  return m;
}

// ---------------- Kemik dizinleri (17 kemik) ----------------
const B_KOK = 0;
const B_BEL = 1;
const B_GOGUS = 2;
const B_BOYUN = 3;
const B_BAS = 4;
const B_SOL_OMUZ = 5;
const B_SOL_DIRSEK = 6;
const B_SOL_EL = 7;
const B_SAG_OMUZ = 8;
const B_SAG_DIRSEK = 9;
const B_SAG_EL = 10;
const B_SOL_UYLUK = 11;
const B_SOL_DIZ = 12;
const B_SOL_AYAK = 13;
const B_SAG_UYLUK = 14;
const B_SAG_DIZ = 15;
const B_SAG_AYAK = 16;

// ---------------- Organik kemik-ağırlıklı geometri kurucu ----------------
const _tmpC = new THREE.Color();
class BedenKurucu {
  constructor() {
    this.P = [];
    this.C = [];
    this.K = []; // aKumas (2)
    this.SI = []; // skinIndex (4)
    this.SW = []; // skinWeight (4)
    this.I = [];
    this.n = 0;
  }
  _rgb(hex, ton = 1) {
    _tmpC.set(hex);
    return [Math.min(1, _tmpC.r * ton), Math.min(1, _tmpC.g * ton), Math.min(1, _tmpC.b * ton)];
  }
  kose(x, y, z, rgb, kumasId, kumasOlcek, b0, w0, b1 = 0, w1 = 0, b2 = 0, w2 = 0) {
    const top = w0 + w1 + w2 || 1;
    this.P.push(x, y, z);
    this.C.push(rgb[0], rgb[1], rgb[2]);
    this.K.push(kumasId, kumasOlcek);
    this.SI.push(b0, b1, b2, 0);
    this.SW.push(w0 / top, w1 / top, w2 / top, 0);
    return this.n++;
  }
  // Yumuşak organik kesit dizisi (loft): renk değişiminde keskin dikiş için h.keskin = true destekler
  loft(halkalar, seg, varsRenk, varsKumas = K_DUZ, varsSc = 1, kapakAlt = false, kapakUst = false) {
    const sira = [];
    for (let j = 0; j < halkalar.length; j++) {
      const h = halkalar[j];
      const rgb = this._rgb(h.renk ?? varsRenk, h.ton ?? 1);
      const km = h.kumas ?? varsKumas;
      const sc = h.sc ?? varsSc;
      const ox = h.ox ?? 0, oz = h.oz ?? 0;
      const b0 = h.b0 ?? 0, w0 = h.w0 ?? 1, b1 = h.b1 ?? 0, w1 = h.w1 ?? 0;
      const row = [];
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        let px = ca * h.rx;
        let pz = sa * h.rz;
        if (h.onDuz && sa > 0) pz *= h.onDuz;
        if (h.arkaDuz && sa < 0) pz *= h.arkaDuz;
        // İsteğe bağlı ön gömlek V-yaka renklendirmesi (yalnız göğüs ön ortası!)
        let vRgb = rgb, vKm = km;
        if (h.yakaV && sa > 0.72 && Math.abs(ca) < h.yakaV) {
          vRgb = this._rgb(h.yakaRenk, 1.0);
          vKm = K_DUZ;
        }
        if (h.etekAgirlik) {
          const ew = h.etekAgirlik;
          const dizPay = h.etekDiz ?? 0;
          const solPay = Math.max(0, Math.min(1, 0.5 + ca * 0.72));
          const sagPay = 1 - solPay;
          const kA = dizPay > 0.5 ? B_SOL_DIZ : B_SOL_UYLUK;
          const kB = dizPay > 0.5 ? B_SAG_DIZ : B_SAG_UYLUK;
          row.push(this.kose(ox + px, h.y, oz + pz, vRgb, vKm, sc, B_KOK, 1 - ew, kA, ew * solPay, kB, ew * sagPay));
        } else {
          row.push(this.kose(ox + px, h.y, oz + pz, vRgb, vKm, sc, b0, w0, b1, w1));
        }
      }
      sira.push(row);
    }
    for (let j = 0; j < sira.length - 1; j++) {
      if (halkalar[j + 1].kopuk) continue;
      const A = sira[j], B = sira[j + 1];
      for (let i = 0; i < seg; i++) {
        const i1 = (i + 1) % seg;
        this.I.push(A[i], B[i], B[i1], A[i], B[i1], A[i1]);
      }
    }
    if (kapakAlt && sira.length) {
      const h = halkalar[0], A = sira[0], rgb = this._rgb(h.renk ?? varsRenk, 0.85);
      const m = this.kose(h.ox ?? 0, h.y, h.oz ?? 0, rgb, h.kumas ?? varsKumas, h.sc ?? varsSc, h.b0 ?? 0, h.w0 ?? 1, h.b1 ?? 0, h.w1 ?? 0);
      for (let i = 0; i < seg; i++) this.I.push(m, A[i], A[(i + 1) % seg]);
    }
    if (kapakUst && sira.length) {
      const h = halkalar[sira.length - 1], B = sira[sira.length - 1], rgb = this._rgb(h.renk ?? varsRenk, 1.04);
      const m = this.kose(h.ox ?? 0, h.y, h.oz ?? 0, rgb, h.kumas ?? varsKumas, h.sc ?? varsSc, h.b0 ?? 0, h.w0 ?? 1, h.b1 ?? 0, h.w1 ?? 0);
      for (let i = 0; i < seg; i++) this.I.push(m, B[(i + 1) % seg], B[i]);
    }
  }
  // Organik elipsoid
  elipsoid(cx, cy, cz, rx, ry, rz, segU, segV, hex, b0, w0 = 1, b1 = 0, w1 = 0, kumas = K_DUZ, sc = 1, rxR = 0, ryR = 0, rzR = 0, ton = 1) {
    const rgb = this._rgb(hex, ton);
    const mat = (rxR || ryR || rzR) ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rxR, ryR, rzR)) : null;
    const v = new THREE.Vector3();
    const halkalar = [];
    for (let iv = 0; iv <= segV; iv++) {
      const phi = (iv / segV) * Math.PI;
      const sp = Math.sin(phi), cp = Math.cos(phi);
      const row = [];
      for (let iu = 0; iu < segU; iu++) {
        const th = (iu / segU) * Math.PI * 2;
        v.set(Math.cos(th) * sp * rx, -cp * ry, Math.sin(th) * sp * rz);
        if (mat) v.applyMatrix4(mat);
        row.push(this.kose(cx + v.x, cy + v.y, cz + v.z, rgb, kumas, sc, b0, w0, b1, w1));
      }
      halkalar.push(row);
    }
    for (let iv = 0; iv < segV; iv++) {
      const A = halkalar[iv], B = halkalar[iv + 1];
      for (let iu = 0; iu < segU; iu++) {
        const iu1 = (iu + 1) % segU;
        if (iv > 0) this.I.push(A[iu], B[iu], B[iu1]);
        if (iv < segV - 1) this.I.push(A[iu], B[iu1], A[iu1]);
      }
    }
  }
  // Yönlü kutu (aksesuarlar, ayakkabı tabanı, kaş, şapka siperliği vb.)
  kutu(cx, cy, cz, wx, hy, dz, hex, b0, w0 = 1, b1 = 0, w1 = 0, kumas = K_DUZ, sc = 1, rx = 0, ry = 0, rz = 0, ton = 1) {
    const rgb = this._rgb(hex, ton);
    const hx = wx * 0.5, h2 = hy * 0.5, hz = dz * 0.5;
    const mat = (rx || ry || rz) ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)) : null;
    const v = new THREE.Vector3();
    const yuzler = [
      { k: [[hx, -h2, hz], [hx, -h2, -hz], [hx, h2, -hz], [hx, h2, hz]], s: 0.96 },
      { k: [[-hx, -h2, -hz], [-hx, -h2, hz], [-hx, h2, hz], [-hx, h2, -hz]], s: 0.93 },
      { k: [[-hx, h2, hz], [hx, h2, hz], [hx, h2, -hz], [-hx, h2, -hz]], s: 1.04 },
      { k: [[-hx, -h2, -hz], [hx, -h2, -hz], [hx, -h2, hz], [-hx, -h2, hz]], s: 0.80 },
      { k: [[-hx, -h2, hz], [hx, -h2, hz], [hx, h2, hz], [-hx, h2, hz]], s: 1.0 },
      { k: [[hx, -h2, -hz], [-hx, -h2, -hz], [-hx, h2, -hz], [hx, h2, -hz]], s: 0.90 },
    ];
    for (const f of yuzler) {
      const frgb = [Math.min(1, rgb[0] * f.s), Math.min(1, rgb[1] * f.s), Math.min(1, rgb[2] * f.s)];
      const b = this.n;
      for (const [px, py, pz] of f.k) {
        v.set(px, py, pz);
        if (mat) v.applyMatrix4(mat);
        this.kose(cx + v.x, cy + v.y, cz + v.z, frgb, kumas, sc, b0, w0, b1, w1);
      }
      this.I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  bitir() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setAttribute('aKumas', new THREE.Float32BufferAttribute(this.K, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.SI, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.SW, 4));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.I, 1) : new THREE.Uint16BufferAttribute(this.I, 1));
    g.computeVertexNormals();
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.45);
    return g;
  }
}

// ---------------- Ana karakter oluşturucu ----------------
export function karakterOlustur(tohum = Math.floor(Math.random() * 1e9), secenek = {}) {
  const r = prng(tohum);
  const mobil = !!(secenek?.mobil ?? AYAR.mobil);

  // Demografi: verilmezse tohumdan dengeli dağılım (%50 erkek / %50 kadın; %14 çocuk, %62 genç, %24 yaşlı)
  const cinsiyet = secenek?.cinsiyet === 'kadin' || secenek?.cinsiyet === 'erkek'
    ? secenek.cinsiyet
    : (r() < 0.5 ? 'erkek' : 'kadin');
  const yas = secenek?.yas === 'cocuk' || secenek?.yas === 'genc' || secenek?.yas === 'yasli'
    ? secenek.yas
    : (() => { const u = r(); return u < 0.14 ? 'cocuk' : u < 0.76 ? 'genc' : 'yasli'; })();
  const giyim = secenek?.giyim ?? (() => {
    const u = r();
    if (u < 0.36) return 'koylu';
    if (u < 0.80) return 'kasaba';
    if (u < 0.92) return 'turist';
    return 'dagci';
  })();

  const kadinMi = cinsiyet === 'kadin';
  const cocukMu = yas === 'cocuk';
  const yasliMi = yas === 'yasli';

  // Boy (yetişkin 1,55–1,90 m; çocuk 1,34–1,50 m)
  const boy = cocukMu
    ? 1.34 + r() * 0.16
    : kadinMi
      ? 1.56 + r() * 0.15
      : (yasliMi ? 1.62 + r() * 0.16 : 1.68 + r() * 0.21);

  const tenR = sec(r, TEN);
  const sacR = yasliMi ? sec(r, SAC_YASLI) : sec(r, SAC_GENC);
  // Çocuklar asla kel olmaz!
  const sacTipi = kadinMi
    ? (cocukMu ? sec(r, ['omuz', 'topuz']) : sec(r, ['topuz', 'omuz', 'topuz']))
    : (cocukMu ? sec(r, ['kisa', 'kivircik']) : yasliMi ? sec(r, ['kisa', 'kel', 'kel']) : sec(r, ['kisa', 'kisa', 'kivircik', 'kel']));

  const isciMi = giyim === 'isci';
  const dagciMi = giyim === 'dagci';
  const turistMi = giyim === 'turist';
  const koyluMi = giyim === 'koylu';

  // Başörtüsü / yazma: Doğubayazıt'ta yetişkin kadınların çoğunda (isteğe bağlı secenek.yazma ile zorlanabilir)
  const yazmaVar = secenek?.yazma !== undefined
    ? !!secenek.yazma
    : (kadinMi && !cocukMu && !isciMi && !dagciMi && (turistMi ? r() < 0.15 : (koyluMi ? r() < 0.88 : r() < 0.72)));
  const kasketVar = !kadinMi && !cocukMu && !isciMi && !dagciMi && !turistMi && (yasliMi ? r() < 0.78 : koyluMi ? r() < 0.58 : r() < 0.30);
  const bereVar = !isciMi && !yazmaVar && (dagciMi || (cocukMu && r() < 0.32));
  const sapkaVar = !isciMi && !yazmaVar && turistMi && r() < 0.85;
  const baretVar = isciMi;

  const biyikVar = !kadinMi && !cocukMu && (yasliMi ? r() < 0.78 : r() < 0.54);
  const sakalVar = !kadinMi && !cocukMu && (yasliMi ? r() < 0.56 : r() < 0.22);

  // Giyim biçimi ve renkler
  const yelekMi = !cocukMu && !isciMi && !dagciMi && !turistMi && r() < 0.48;
  const salvarMi = !cocukMu && !isciMi && !dagciMi && !turistMi && ((kadinMi && koyluMi && r() < 0.32) || (!kadinMi && yasliMi && r() < 0.36));
  const etekMi = kadinMi && !cocukMu && !isciMi && !dagciMi && !turistMi && !salvarMi && r() < 0.62;
  const mantoMi = kadinMi && !cocukMu && !isciMi && !dagciMi && !turistMi && !salvarMi && !etekMi;
  const esofmanMi = cocukMu && r() < 0.55;
  const kostekVar = !kadinMi && yasliMi && (yelekMi || salvarMi) && r() < 0.70;

  const ustR = isciMi ? '#d96a24'
    : dagciMi ? sec(r, DAGCI_MONT)
    : turistMi ? sec(r, TURIST_UST)
    : cocukMu ? sec(r, COCUK_UST)
    : mantoMi ? sec(r, MANTO_KADIN)
    : (yelekMi ? sec(r, YELEK_ERKEK) : sec(r, CEKET_ERKEK));
  const icR = sec(r, GOMLEK);
  const altR = cocukMu ? sec(r, COCUK_ALT)
    : (etekMi ? sec(r, ETEK_KADIN) : (mantoMi ? ustR : sec(r, PANTOLON)));
  const ayakR = sec(r, AYAKKABI);
  const baslikR = baretVar ? sec(r, ['#dfae28', '#e6e4de', '#d87024'])
    : yazmaVar ? sec(r, YAZMA_KADIN)
    : bereVar ? sec(r, ['#3b4a5e', '#7a3b34', '#465745', '#5a5046'])
    : sapkaVar ? sec(r, ['#b39d7a', '#6d7564', '#5c6a78'])
    : sec(r, KASKET);

  const ustKumas = isciMi ? K_DUZ
    : cocukMu ? (esofmanMi ? K_DUZ : K_ORGU)
    : (yelekMi || dagciMi) ? K_ORGU
    : (r() < 0.38 ? K_EKOSE : r() < 0.72 ? K_CIZGI : K_DUZ);
  const altKumas = etekMi ? (r() < 0.45 ? K_EKOSE : K_DUZ) : (r() < 0.35 ? K_CIZGI : K_DUZ);
  const yazmaKumas = r() < 0.78 ? K_YAZMA : K_DUZ;
  const kolR = yelekMi ? icR : ustR;
  const kolKumas = yelekMi ? (r() < 0.45 ? K_EKOSE : K_CIZGI) : ustKumas;

  // ---------------- 17 KEMİKLİ İSKELET (1,75 m referans uzayında) ----------------
  const kemikler = [];
  const kKur = (ad, x, y, z, ust = null) => {
    const b = new THREE.Bone();
    b.name = ad;
    b.position.set(x, y, z);
    if (ust) ust.add(b);
    kemikler.push(b);
    return b;
  };
  const omuzX = kadinMi ? 0.168 : (cocukMu ? 0.162 : 0.194);
  const kalcaX = kadinMi ? 0.096 : 0.090;

  const bKok = kKur('kok', 0, 0.92, 0);
  const bBel = kKur('bel', 0, 0.14, 0, bKok);
  const bGogus = kKur('gogus', 0, 0.24, 0, bBel);
  const bBoyun = kKur('boyun', 0, 0.175, 0.008, bGogus);
  const bBas = kKur('bas', 0, 0.070, 0.004, bBoyun);

  const bSolOmuz = kKur('solOmuz', omuzX, 0.115, -0.004, bGogus);
  const bSolDirsek = kKur('solDirsek', 0, -0.265, 0, bSolOmuz);
  const bSolEl = kKur('solEl', 0, -0.240, 0, bSolDirsek);

  const bSagOmuz = kKur('sagOmuz', -omuzX, 0.115, -0.004, bGogus);
  const bSagDirsek = kKur('sagDirsek', 0, -0.265, 0, bSagOmuz);
  const bSagEl = kKur('sagEl', 0, -0.240, 0, bSagDirsek);

  const bSolUyluk = kKur('solUyluk', kalcaX, -0.04, 0, bKok);
  const bSolDiz = kKur('solDiz', 0, -0.41, 0, bSolUyluk);
  const bSolAyak = kKur('solAyak', 0, -0.40, 0, bSolDiz);

  const bSagUyluk = kKur('sagUyluk', -kalcaX, -0.04, 0, bKok);
  const bSagDiz = kKur('sagDiz', 0, -0.41, 0, bSagUyluk);
  const bSagAyak = kKur('sagAyak', 0, -0.40, 0, bSagDiz);

  // Organik çözünürlük (masaüstü ~2.0–2.4k üçgen ≤ 4k, mobil ~1.2–1.5k üçgen ≤ 1.8k)
  const segGovde = mobil ? 8 : 12;
  const segBas = mobil ? 9 : 13;
  const segUzuv = mobil ? 6 : 8;
  const segMini = mobil ? 5 : 6;

  const G = new BedenKurucu();

  // ---------------- 1) GÖVDE (Keskin renk dikişli, yumuşak eğimli omuzlar!) ----------------
  const omuzEn = kadinMi ? 0.174 : (cocukMu ? 0.168 : 0.204);
  const belEn = kadinMi ? 0.126 : (yasliMi ? 0.162 : 0.148);
  const kalcaEn = kadinMi ? 0.174 : (yasliMi ? 0.166 : 0.158);
  const gogusDer = kadinMi ? 0.122 : (dagciMi ? 0.136 : 0.120);
  const kalcaDer = kadinMi ? 0.122 : 0.110;
  const kemerR = (mantoMi || dagciMi || cocukMu) ? ustR : '#29221d';
  const yakaVVar = false; // gövdede keskin temiz kumaş (yaka şeridi boyun çevresinde temiz görünür)

  // Keskin dikiş: renk değiştiren her hatta iki bitişik halka (bulanık gradyan sıfır!)
  const govdeHalkalar = [
    { y: 0.85, rx: kalcaEn * 0.96, rz: kalcaDer * 0.94, b0: B_KOK, w0: 1.0, renk: altR, kumas: altKumas },
    { y: 0.945, rx: kalcaEn, rz: kalcaDer, b0: B_KOK, w0: 0.92, b1: B_BEL, w1: 0.08, renk: mantoMi ? ustR : altR, kumas: mantoMi ? ustKumas : altKumas },
    // Kemer bandı (keskin alt-üst sınır)
    { y: 0.950, rx: belEn * 1.05, rz: kalcaDer * 0.95, b0: B_KOK, w0: 0.78, b1: B_BEL, w1: 0.22, renk: kemerR, kumas: K_DUZ },
    { y: 0.992, rx: belEn * 1.04, rz: kalcaDer * 0.94, b0: B_KOK, w0: 0.55, b1: B_BEL, w1: 0.45, renk: kemerR, kumas: K_DUZ },
    // Üst giysi başlangıcı (keskin sınır!)
    { y: 0.998, rx: belEn * 1.03, rz: gogusDer * 0.92, b0: B_KOK, w0: 0.45, b1: B_BEL, w1: 0.55, renk: ustR, kumas: ustKumas },
    { y: 1.08, rx: belEn, rz: gogusDer * 0.89, b0: B_BEL, w0: 0.85, b1: B_GOGUS, w1: 0.15, renk: ustR, kumas: ustKumas },
    { y: 1.21, rx: (belEn + omuzEn) * 0.51, rz: gogusDer * 1.02, oz: kadinMi ? 0.012 : 0.006, b0: B_BEL, w0: 0.28, b1: B_GOGUS, w1: 0.72, renk: ustR, kumas: ustKumas },
    { y: 1.33, rx: omuzEn, rz: gogusDer * 0.96, oz: 0.005, b0: B_GOGUS, w0: 1.0, renk: ustR, kumas: ustKumas, onDuz: 0.94, yakaV: yakaVVar ? 0.22 : 0, yakaRenk: icR },
    // Doğal eğimli trapez omuz geçişi (kare omuz yok!)
    { y: 1.395, rx: omuzEn * 0.88, rz: gogusDer * 0.84, oz: 0.006, b0: B_GOGUS, w0: 0.96, b1: B_BOYUN, w1: 0.04, renk: ustR, kumas: ustKumas, yakaV: yakaVVar ? 0.34 : 0, yakaRenk: icR },
    { y: 1.445, rx: omuzEn * 0.62, rz: gogusDer * 0.68, oz: 0.007, b0: B_GOGUS, w0: 0.80, b1: B_BOYUN, w1: 0.20, renk: ustR, kumas: ustKumas, yakaV: yakaVVar ? 0.48 : 0, yakaRenk: icR },
    { y: 1.468, rx: 0.088, rz: 0.078, oz: 0.008, b0: B_GOGUS, w0: 0.55, b1: B_BOYUN, w1: 0.45, renk: ustR, kumas: ustKumas },
    // Yaka şeridi (keskin renk dikişi: omuza beyaz sızmaz!)
    { y: 1.472, rx: 0.080, rz: 0.073, oz: 0.008, b0: B_GOGUS, w0: 0.40, b1: B_BOYUN, w1: 0.60, renk: icR, kumas: K_DUZ },
    { y: 1.498, rx: 0.070, rz: 0.066, oz: 0.009, b0: B_GOGUS, w0: 0.20, b1: B_BOYUN, w1: 0.80, renk: icR, kumas: K_DUZ },
  ];
  G.loft(govdeHalkalar, segGovde, ustR, ustKumas, 1.0, true, true);

  // İşçi reflektif yeleği şeritleri (2 yatay + 2 dikey omuz şeridi)
  if (isciMi) {
    for (const sy of [1.10, 1.22]) {
      const rx = (sy > 1.16 ? (belEn + omuzEn) * 0.52 : belEn * 1.04) + 0.008;
      const rz = gogusDer * 0.98 + 0.008;
      G.loft([
        { y: sy - 0.022, rx, rz, oz: 0.005, b0: B_BEL, w0: sy > 1.16 ? 0.28 : 0.72, b1: B_GOGUS, w1: sy > 1.16 ? 0.72 : 0.28 },
        { y: sy + 0.022, rx, rz, oz: 0.005, b0: B_BEL, w0: sy > 1.16 ? 0.28 : 0.72, b1: B_GOGUS, w1: sy > 1.16 ? 0.72 : 0.28 },
      ], segGovde, '#dfe6ec', K_REFLEKTIF, 1, false, false);
    }
    for (const s of [-1, 1]) {
      G.kutu(s * 0.082, 1.33, gogusDer * 0.94, 0.034, 0.17, 0.02, '#dfe6ec', B_GOGUS, 1, 0, 0, K_REFLEKTIF);
      G.kutu(s * 0.082, 1.33, -gogusDer * 0.88, 0.034, 0.17, 0.02, '#dfe6ec', B_GOGUS, 1, 0, 0, K_REFLEKTIF);
    }
  }
  // Çocuk eşofmanında yan şerit vurgusu
  if (esofmanMi) {
    for (const s of [-1, 1]) {
      G.kutu(s * (omuzEn * 0.92), 1.24, 0.01, 0.018, 0.24, 0.035, '#e2dfd8', B_GOGUS, 0.8, B_BEL, 0.2);
    }
  }
  // Yaşlı erkeklerde yelek üstünde altın cep saati kösteği
  if (kostekVar) {
    for (let i = 0; i < 4; i++) {
      const t = i / 3;
      const kx = 0.01 + t * 0.092;
      const ky = 1.11 - Math.sin(t * Math.PI) * 0.042;
      G.kutu(kx, ky, gogusDer * 0.98, 0.025, 0.011, 0.012, '#c8a64e', B_BEL, 0.55, B_GOGUS, 0.45, K_REFLEKTIF);
    }
  }

  // Uzun etek veya manto eteği (bacak ağırlıklı, yumuşak açılan kesim)
  if (etekMi || mantoMi) {
    const altY = etekMi ? 0.16 : 0.38;
    const altRenk = etekMi ? altR : ustR;
    const altK = etekMi ? altKumas : ustKumas;
    G.loft([
      { y: altY, rx: kalcaEn * (etekMi ? 1.34 : 1.18), rz: kalcaDer * (etekMi ? 1.36 : 1.24), etekAgirlik: 0.92, etekDiz: 0.8 },
      { y: 0.52, rx: kalcaEn * (etekMi ? 1.17 : 1.09), rz: kalcaDer * (etekMi ? 1.18 : 1.12), etekAgirlik: 0.72, etekDiz: 0.25 },
      { y: 0.76, rx: kalcaEn * 1.06, rz: kalcaDer * 1.06, etekAgirlik: 0.36, etekDiz: 0 },
      { y: 0.93, rx: kalcaEn * 1.02, rz: kalcaDer * 1.02, b0: B_KOK, w0: 1 },
    ], segGovde, altRenk, altK, 1.0, false, false);
  }

  // Dağcı veya turist sırt çantası + göğüs askıları
  if (dagciMi || turistMi) {
    const cantaR = dagciMi ? sec(r, ['#374b5e', '#7d3a2f', '#3c5442', '#4a4e52']) : sec(r, ['#586652', '#4a5a6b', '#755b43']);
    const ch = dagciMi ? 0.48 : 0.36, cw = dagciMi ? 0.30 : 0.25, cd = dagciMi ? 0.18 : 0.13;
    G.kutu(0, 1.24, -gogusDer - cd * 0.42, cw, ch, cd, cantaR, B_GOGUS, 0.85, B_BEL, 0.15, K_DUZ);
    G.kutu(0, 1.24 + ch * 0.42, -gogusDer - cd * 0.36, cw * 0.94, 0.08, cd * 0.92, '#2c2f33', B_GOGUS, 1);
    for (const s of [-1, 1]) {
      G.kutu(s * (omuzEn * 0.54), 1.29, gogusDer * 0.88, 0.030, 0.25, 0.022, '#2d2d2f', B_GOGUS, 1);
    }
  }
  // Turist boyun askılı fotoğraf makinesi
  if (turistMi) {
    G.kutu(0, 1.22, gogusDer + 0.032, 0.105, 0.068, 0.048, '#23262a', B_GOGUS, 1);
    G.elipsoid(0, 1.22, gogusDer + 0.065, 0.024, 0.024, 0.020, segMini, 3, '#17191c', B_GOGUS, 1);
    for (const s of [-1, 1]) {
      G.kutu(s * 0.054, 1.34, gogusDer * 0.86, 0.011, 0.20, 0.011, '#2b2b2b', B_GOGUS, 1, 0, 0, K_DUZ, 1, 0, 0, s * 0.22);
    }
  }

  // ---------------- 2) BOYUN VE DOĞAL ORANLI BAŞ + CANLI YÜZ AYRINTILARI ----------------
  // Çocuklarda baş gövdeye oranla ~%12 daha büyük (doğal çocuk oranı)
  const basOlcek = cocukMu ? 1.13 : 1.07;
  const basY = 1.640;
  const kafaEn = (kadinMi ? 0.090 : 0.096) * basOlcek;
  const kafaDer = (kadinMi ? 0.104 : 0.110) * basOlcek;
  const kafaYuk = 1.0 * basOlcek;

  // Doğal boyun (kısa ve kaslı, zürafa boyun yok!)
  G.loft([
    { y: 1.47, rx: 0.060, rz: 0.058, oz: 0.008, b0: B_GOGUS, w0: 0.35, b1: B_BOYUN, w1: 0.65 },
    { y: 1.535, rx: 0.052, rz: 0.052, oz: 0.010, b0: B_BOYUN, w0: 0.60, b1: B_BAS, w1: 0.40 },
    { y: 1.575, rx: 0.054, rz: 0.054, oz: 0.010, b0: B_BAS, w0: 1.0 },
  ], segUzuv, tenR, K_DUZ, 1, false, false);

  // Anatomik kafa: çene → alt çene → yanak/elmacık → göz/şakak → alın → tepe
  G.loft([
    { y: basY - 0.098 * kafaYuk, rx: kafaEn * 0.44, rz: kafaDer * 0.48, oz: 0.020, b0: B_BAS, w0: 1.0 },
    { y: basY - 0.066 * kafaYuk, rx: kafaEn * 0.80, rz: kafaDer * 0.82, oz: 0.014, b0: B_BAS, w0: 1.0 },
    { y: basY - 0.020 * kafaYuk, rx: kafaEn * 0.97, rz: kafaDer * 0.96, oz: 0.008, b0: B_BAS, w0: 1.0 },
    { y: basY + 0.024 * kafaYuk, rx: kafaEn * 1.00, rz: kafaDer * 1.00, oz: 0.004, b0: B_BAS, w0: 1.0 },
    { y: basY + 0.068 * kafaYuk, rx: kafaEn * 0.95, rz: kafaDer * 0.96, oz: -0.002, b0: B_BAS, w0: 1.0 },
    { y: basY + 0.105 * kafaYuk, rx: kafaEn * 0.70, rz: kafaDer * 0.72, oz: -0.008, b0: B_BAS, w0: 1.0 },
    { y: basY + 0.122 * kafaYuk, rx: kafaEn * 0.24, rz: kafaDer * 0.24, oz: -0.010, b0: B_BAS, w0: 1.0 },
  ], segBas, tenR, K_DUZ, 1, true, true);

  if (!yazmaVar) {
    for (const s of [-1, 1]) {
      G.elipsoid(s * (kafaEn * 0.98), basY - 0.004, -0.004, 0.015, 0.029, 0.018, segMini, 3, tenR, B_BAS, 1, 0, 0, K_DUZ, 1, 0, 0, 0, 0.96);
    }
  }
  // Yumuşak anatomik burun (köprü + yuvarlak uç)
  const yuzZ = kafaDer * 0.94 + 0.006;
  G.elipsoid(0, basY - 0.004, yuzZ + 0.006, 0.011, 0.022, 0.013, segMini, 3, tenR, B_BAS, 1, 0, 0, K_DUZ, 1, -0.22, 0, 0, 0.98);
  G.elipsoid(0, basY - 0.021 * kafaYuk, yuzZ + 0.014, 0.016, 0.011, 0.014, segMini, 3, tenR, B_BAS, 1, 0, 0, K_DUZ, 1, 0, 0, 0, 0.95);

  // Canlı, ifadeli gözler (göz akı + iri koyu iris + ince üst kirpik/kapak) ve kavisli kaşlar
  const gozZ = yuzZ - 0.006;
  const gozX = 0.034 * basOlcek;
  const gozY = basY + 0.013 * kafaYuk;
  for (const s of [-1, 1]) {
    G.elipsoid(s * gozX, gozY, gozZ, 0.015, 0.010, 0.009, segMini, 3, '#efede8', B_BAS, 1);
    G.elipsoid(s * gozX, gozY, gozZ + 0.006, 0.010, 0.0095, 0.006, segMini, 3, '#211914', B_BAS, 1);
    // Üst göz kapağı / kirpik çizgisi
    G.kutu(s * gozX, gozY + 0.009, gozZ + 0.005, 0.028, 0.004, 0.007, '#2d231d', B_BAS, 1, 0, 0, K_DUZ, 1, 0, -s * 0.18, -s * 0.06);
    // Kaş
    G.kutu(s * (gozX + 0.001), gozY + 0.021, gozZ + 0.007, 0.033, kadinMi ? 0.0065 : 0.009, 0.009, sacR, B_BAS, 1, 0, 0, K_DUZ, 1, 0, -s * 0.18, -s * 0.08);
  }
  // Dudak / ağız (doğal sıcak ton)
  G.elipsoid(0, basY - 0.052 * kafaYuk, yuzZ - 0.002, 0.022, 0.008, 0.009, segMini, 2, kadinMi ? '#b87468' : '#a97062', B_BAS, 1);

  // Bıyık ve/veya sakal
  if (biyikVar) {
    for (const s of [-1, 1]) {
      G.kutu(s * 0.017, basY - 0.038 * kafaYuk, yuzZ + 0.005, 0.032, 0.013, 0.014, sacR, B_BAS, 1, 0, 0, K_DUZ, 1, 0, -s * 0.22, -s * 0.15);
    }
  }
  if (sakalVar) {
    G.loft([
      { y: basY - 0.105 * kafaYuk, rx: kafaEn * 0.52, rz: kafaDer * 0.52, oz: 0.024, b0: B_BAS, w0: 1 },
      { y: basY - 0.068 * kafaYuk, rx: kafaEn * 0.86, rz: kafaDer * 0.86, oz: 0.018, b0: B_BAS, w0: 1 },
      { y: basY - 0.036 * kafaYuk, rx: kafaEn * 0.90, rz: kafaDer * 0.88, oz: 0.010, b0: B_BAS, w0: 1 },
    ], segUzuv, sacR, K_ORGU, 1.5, true, false);
  }

  // ---------------- 3) SAÇ VE BAŞLIKLAR (Desenli Yazma, Kasket, Bere, Şapka, Baret) ----------------
  if (yazmaVar) {
    // Yöresel desenli yazma / başörtüsü: başı ve yanak kenarlarını sarar, omuzlara ve üst göğse zarifçe dökülür
    G.loft([
      { y: 1.38, rx: omuzEn * 0.88, rz: gogusDer * 0.96, oz: -0.014, b0: B_GOGUS, w0: 0.82, b1: B_BOYUN, w1: 0.18 },
      { y: 1.48, rx: 0.125, rz: 0.106, oz: -0.010, b0: B_GOGUS, w0: 0.45, b1: B_BOYUN, w1: 0.55 },
      { y: basY - 0.088 * kafaYuk, rx: kafaEn * 0.92, rz: kafaDer * 0.94, oz: -0.008, b0: B_BOYUN, w0: 0.35, b1: B_BAS, w1: 0.65 }, // çene altı bağlama
      { y: basY - 0.015 * kafaYuk, rx: kafaEn * 1.12, rz: kafaDer * 1.08, oz: -0.022, b0: B_BAS, w0: 1.0, onDuz: 0.62 }, // yüzü açık bırakır
      { y: basY + 0.055 * kafaYuk, rx: kafaEn * 1.12, rz: kafaDer * 1.12, oz: -0.012, b0: B_BAS, w0: 1.0 },
      { y: basY + 0.115 * kafaYuk, rx: kafaEn * 0.84, rz: kafaDer * 0.88, oz: -0.016, b0: B_BAS, w0: 1.0 },
      { y: basY + 0.132 * kafaYuk, rx: 0.030, rz: 0.030, oz: -0.018, b0: B_BAS, w0: 1.0 },
    ], segBas, baslikR, yazmaKumas, 1.0, false, true);
  } else {
    // Doğal saç
    if (sacTipi === 'kisa' || sacTipi === 'kivircik') {
      G.loft([
        { y: basY - 0.02 * kafaYuk, rx: kafaEn * 1.03, rz: kafaDer * 1.03, oz: -0.018, b0: B_BAS, w0: 1, onDuz: 0.65 },
        { y: basY + 0.056 * kafaYuk, rx: kafaEn * 1.07, rz: kafaDer * 1.07, oz: -0.010, b0: B_BAS, w0: 1 },
        { y: basY + 0.112 * kafaYuk, rx: kafaEn * 0.82, rz: kafaDer * 0.84, oz: -0.012, b0: B_BAS, w0: 1 },
        { y: basY + 0.130 * kafaYuk, rx: 0.028, rz: 0.028, oz: -0.012, b0: B_BAS, w0: 1 },
      ], segBas, sacR, sacTipi === 'kivircik' ? K_ORGU : K_DUZ, 1.4, false, true);
    } else if (sacTipi === 'topuz' || sacTipi === 'omuz') {
      G.loft([
        { y: sacTipi === 'omuz' ? 1.45 : basY - 0.03 * kafaYuk, rx: kafaEn * 1.09, rz: kafaDer * 1.07, oz: -0.024, b0: sacTipi === 'omuz' ? B_BOYUN : B_BAS, w0: 0.5, b1: B_BAS, w1: 0.5, onDuz: 0.62 },
        { y: basY + 0.056 * kafaYuk, rx: kafaEn * 1.08, rz: kafaDer * 1.08, oz: -0.012, b0: B_BAS, w0: 1 },
        { y: basY + 0.116 * kafaYuk, rx: kafaEn * 0.80, rz: kafaDer * 0.82, oz: -0.014, b0: B_BAS, w0: 1 },
        { y: basY + 0.132 * kafaYuk, rx: 0.026, rz: 0.026, oz: -0.014, b0: B_BAS, w0: 1 },
      ], segBas, sacR, K_DUZ, 1, false, true);
      if (sacTipi === 'topuz') {
        G.elipsoid(0, basY + 0.032 * kafaYuk, -kafaDer * 1.12, 0.056, 0.054, 0.050, segMini, 3, sacR, B_BAS, 1);
      }
    } else {
      // Kel / seyrek saç (yan ve ense şeridi)
      G.loft([
        { y: basY - 0.025 * kafaYuk, rx: kafaEn * 1.02, rz: kafaDer * 1.02, oz: -0.020, b0: B_BAS, w0: 1, onDuz: 0.58 },
        { y: basY + 0.030 * kafaYuk, rx: kafaEn * 1.03, rz: kafaDer * 1.03, oz: -0.020, b0: B_BAS, w0: 1, onDuz: 0.58 },
      ], segUzuv, sacR, K_DUZ, 1, false, false);
    }

    if (kasketVar) {
      G.loft([
        { y: basY + 0.054 * kafaYuk, rx: kafaEn * 1.10, rz: kafaDer * 1.14, oz: 0.008, b0: B_BAS, w0: 1 },
        { y: basY + 0.105 * kafaYuk, rx: kafaEn * 1.16, rz: kafaDer * 1.24, oz: 0.016, b0: B_BAS, w0: 1 },
        { y: basY + 0.138 * kafaYuk, rx: kafaEn * 0.72, rz: kafaDer * 0.78, oz: 0.008, b0: B_BAS, w0: 1 },
      ], segBas, baslikR, K_CIZGI, 1.3, true, true);
      G.kutu(0, basY + 0.064 * kafaYuk, kafaDer * 1.12, kafaEn * 1.65, 0.015, 0.088, baslikR, B_BAS, 1, 0, 0, K_DUZ, 1, 0.18, 0, 0);
    } else if (bereVar) {
      G.loft([
        { y: basY + 0.044 * kafaYuk, rx: kafaEn * 1.12, rz: kafaDer * 1.12, oz: -0.006, b0: B_BAS, w0: 1 },
        { y: basY + 0.082 * kafaYuk, rx: kafaEn * 1.13, rz: kafaDer * 1.13, oz: -0.008, b0: B_BAS, w0: 1 },
        { y: basY + 0.146 * kafaYuk, rx: kafaEn * 0.80, rz: kafaDer * 0.82, oz: -0.012, b0: B_BAS, w0: 1 },
        { y: basY + 0.168 * kafaYuk, rx: 0.025, rz: 0.025, oz: -0.014, b0: B_BAS, w0: 1 },
      ], segBas, baslikR, K_ORGU, 1.4, false, true);
    } else if (sapkaVar) {
      G.loft([
        { y: basY + 0.056 * kafaYuk, rx: kafaEn * 1.66, rz: kafaDer * 1.66, oz: 0.002, b0: B_BAS, w0: 1 },
        { y: basY + 0.068 * kafaYuk, rx: kafaEn * 1.10, rz: kafaDer * 1.12, oz: 0.0, b0: B_BAS, w0: 1 },
        { y: basY + 0.138 * kafaYuk, rx: kafaEn * 0.96, rz: kafaDer * 0.98, oz: -0.004, b0: B_BAS, w0: 1 },
      ], segBas, baslikR, K_DUZ, 1, true, true);
    } else if (baretVar) {
      G.loft([
        { y: basY + 0.048 * kafaYuk, rx: kafaEn * 1.24, rz: kafaDer * 1.28, oz: 0.004, b0: B_BAS, w0: 1 },
        { y: basY + 0.095 * kafaYuk, rx: kafaEn * 1.18, rz: kafaDer * 1.20, oz: 0.0, b0: B_BAS, w0: 1 },
        { y: basY + 0.148 * kafaYuk, rx: kafaEn * 0.78, rz: kafaDer * 0.82, oz: -0.004, b0: B_BAS, w0: 1 },
        { y: basY + 0.164 * kafaYuk, rx: 0.03, rz: 0.03, oz: -0.004, b0: B_BAS, w0: 1 },
      ], segBas, baslikR, K_DUZ, 1, true, true);
      G.kutu(0, basY + 0.056 * kafaYuk, kafaDer * 1.22, kafaEn * 1.75, 0.016, 0.075, baslikR, B_BAS, 1, 0, 0, K_DUZ, 1, 0.12, 0, 0);
      G.kutu(0, basY + 0.145 * kafaYuk, 0.0, 0.032, 0.026, kafaDer * 1.6, baslikR, B_BAS, 1);
    }
  }

  // ---------------- 4) ANATOMİK KOLLAR, KESİNTİSİZ BİLEKLER VE DOĞAL ELLER ----------------
  const kolKur = (s, bOm, bDi, bEl) => {
    const cx = s * omuzX, cz = -0.004;
    const rOm = kadinMi ? 0.055 : (dagciMi ? 0.068 : 0.063);
    const rDi = rOm * 0.80, rBi = rOm * 0.64;
    // Yumuşak yuvarlak omuz kası (deltoid) geçişi (omuz eğimiyle kesintisiz birleşir)
    G.elipsoid(cx - s * 0.018, 1.362, cz, rOm * 1.00, rOm * 0.88, rOm * 0.98, segUzuv, 4, kolR, bOm, 0.65, B_GOGUS, 0.35, kolKumas, 1.0);
    G.loft([
      { y: 1.365, rx: rOm * 0.96, rz: rOm * 0.96, ox: cx, oz: cz, b0: bOm, w0: 0.85, b1: B_GOGUS, w1: 0.15, renk: kolR, kumas: kolKumas },
      { y: 1.25, rx: rOm * 0.89, rz: rOm * 0.89, ox: cx, oz: cz, b0: bOm, w0: 1.0, renk: kolR, kumas: kolKumas },
      { y: 1.155, rx: rDi, rz: rDi, ox: cx, oz: cz, b0: bOm, w0: 0.50, b1: bDi, w1: 0.50, renk: kolR, kumas: kolKumas },
      { y: 1.03, rx: rDi * 0.92, rz: rDi * 0.92, ox: cx, oz: cz, b0: bDi, w0: 1.0, renk: kolR, kumas: kolKumas },
      { y: 0.930, rx: rBi, rz: rBi, ox: cx, oz: cz, b0: bDi, w0: 0.80, b1: bEl, w1: 0.20, renk: kolR, kumas: kolKumas },
      // Keskin manşet → ten bileği
      { y: 0.926, rx: rBi * 0.84, rz: rBi * 0.82, ox: cx, oz: cz, b0: bDi, w0: 0.45, b1: bEl, w1: 0.55, renk: tenR, kumas: K_DUZ },
      { y: 0.900, rx: rBi * 0.80, rz: rBi * 0.78, ox: cx, oz: cz, b0: bEl, w0: 1.0, renk: tenR, kumas: K_DUZ },
    ], segUzuv, kolR, kolKumas, 1.0, true, false);
    // Doğal el (bilekle kesintisiz birleşik)
    G.elipsoid(cx, 0.874, cz + 0.005, 0.032, 0.054, 0.038, segMini, 3, tenR, bEl, 1.0);
    G.kutu(cx - s * 0.019, 0.886, cz + 0.028, 0.016, 0.032, 0.020, tenR, bEl, 1, 0, 0, K_DUZ, 1, 0.32, 0, 0);
  };
  kolKur(1, B_SOL_OMUZ, B_SOL_DIRSEK, B_SOL_EL);
  kolKur(-1, B_SAG_OMUZ, B_SAG_DIRSEK, B_SAG_EL);

  // ---------------- 5) ANATOMİK BACAKLAR VE AYAKKABILAR (Y=0 ayak tabanı) ----------------
  const bacakKur = (s, bUy, bDz, bAy) => {
    const cx = s * kalcaX;
    const rUy = salvarMi ? 0.116 : (kadinMi ? 0.074 : 0.080);
    const rDz = salvarMi ? 0.084 : (kadinMi ? 0.056 : 0.060);
    const rBal = kadinMi ? 0.055 : 0.062;
    const rBil = 0.042;
    const pantR = etekMi ? '#302e2c' : altR;
    G.loft([
      { y: 0.90, rx: rUy * 1.02, rz: rUy * 0.96, ox: cx, b0: B_KOK, w0: 0.55, b1: bUy, w1: 0.45, renk: pantR, kumas: altKumas },
      { y: 0.72, rx: rUy * (salvarMi ? 1.10 : 0.94), rz: rUy * (salvarMi ? 1.06 : 0.92), ox: cx, b0: bUy, w0: 1.0, renk: pantR, kumas: altKumas },
      { y: 0.55, rx: rDz * 1.05, rz: rDz * 1.05, ox: cx, b0: bUy, w0: 0.85, b1: bDz, w1: 0.15, renk: pantR, kumas: altKumas },
      { y: 0.47, rx: rDz, rz: rDz, ox: cx, b0: bUy, w0: 0.48, b1: bDz, w1: 0.52, renk: pantR, kumas: altKumas },
      { y: 0.34, rx: rBal, rz: rBal * 1.06, ox: cx, oz: -0.008, b0: bDz, w0: 1.0, renk: pantR, kumas: altKumas },
      { y: 0.125, rx: rBil, rz: rBil * 1.05, ox: cx, b0: bDz, w0: 0.85, b1: bAy, w1: 0.15, renk: pantR, kumas: altKumas },
      // Keskin paça → ayakkabı sınırı
      { y: 0.120, rx: rBil * 0.96, rz: rBil * 1.04, ox: cx, b0: bAy, w0: 0.80, b1: bDz, w1: 0.20, renk: ayakR, kumas: K_DUZ },
      { y: 0.062, rx: rBil * 0.96, rz: rBil * 1.05, ox: cx, b0: bAy, w0: 1.0, renk: ayakR, kumas: K_DUZ },
    ], segUzuv, pantR, altKumas, 1.0, false, true);

    G.kutu(cx, 0.036, 0.042, 0.088, 0.056, 0.215, ayakR, bAy, 1);
    G.elipsoid(cx, 0.034, 0.142, 0.044, 0.028, 0.042, segMini, 2, ayakR, bAy, 1);
    G.kutu(cx, 0.009, 0.052, 0.092, 0.018, 0.245, '#191817', bAy, 1);
  };
  bacakKur(1, B_SOL_UYLUK, B_SOL_DIZ, B_SOL_AYAK);
  bacakKur(-1, B_SAG_UYLUK, B_SAG_DIZ, B_SAG_AYAK);

  // ---------------- TEK SkinnedMesh + İSKELET BAĞLAMA (1 ÇİZİM!) ----------------
  const geo = G.bitir();
  const ucgen = geo.index ? Math.round(geo.index.count / 3) : Math.round(geo.attributes.position.count / 3);
  const malzeme = karakterMalzemeAl();
  const mesh = new THREE.SkinnedMesh(geo, malzeme);
  mesh.name = 'karakter_ag';
  mesh.castShadow = !mobil;
  mesh.receiveShadow = true;

  const grup = new THREE.Group();
  grup.name = 'karakter';
  grup.rotation.order = 'YXZ';

  const kok = new THREE.Group();
  kok.add(bKok);
  kok.add(mesh);
  kok.updateMatrixWorld(true);
  const iskelet = new THREE.Skeleton(kemikler);
  mesh.bind(iskelet);
  kok.scale.setScalar(boy / 1.75);
  grup.add(kok);

  // ---------------- GERÇEKÇİ İSKELET CANLANDIRMASI ----------------
  let faz = r() * Math.PI * 2;
  let nefesFaz = r() * Math.PI * 2;
  let bakisFaz = r() * Math.PI * 2;
  let adimIsaret = 1;
  const yasliEgim = yasliMi ? 0.10 : 0;

  function animasyon(dt, opts = {}) {
    if (!dt || dt <= 0) return;
    const adim = dt > 0.1 ? 0.1 : dt;
    const hiz = opts.hiz ?? 0;
    const kosuyor = !!opts.kosuyor;
    const havada = !!opts.havada;
    const binici = !!opts.binici;
    const elSalla = !!opts.elSalla;
    const oturuyor = !!opts.oturuyor;
    const adimCb = opts.adimCb ?? null;

    nefesFaz += adim * 2.0;
    bakisFaz += adim * 0.42;
    const hareket = Math.min(1, hiz / (kosuyor ? 5.2 : 2.3));
    const yum = 1 - Math.exp(-10 * adim);

    if (binici) {
      const yay = Math.sin(nefesFaz * (kosuyor ? 5.2 : 2.6)) * (kosuyor ? 0.036 : 0.014);
      bKok.position.set(0, 0.85 + yay, 0);
      bKok.rotation.set(0, 0, 0);
      bBel.rotation.set(kosuyor ? 0.16 : 0.05, 0, 0);
      bGogus.rotation.set(kosuyor ? 0.14 : 0.05, 0, 0);
      bBoyun.rotation.set(-0.08, 0, 0);
      bBas.rotation.set(-0.06, Math.sin(bakisFaz) * 0.12, 0);
      bSolUyluk.rotation.set(-0.62, 0, 0.36);
      bSagUyluk.rotation.set(-0.62, 0, -0.36);
      bSolDiz.rotation.set(0.82, 0, 0);
      bSagDiz.rotation.set(0.82, 0, 0);
      bSolAyak.rotation.set(-0.18, 0, 0);
      bSagAyak.rotation.set(-0.18, 0, 0);
      bSolOmuz.rotation.set(-0.62, 0, 0.10);
      bSagOmuz.rotation.set(-0.62, 0, -0.10);
      bSolDirsek.rotation.set(-0.56, 0, 0);
      bSagDirsek.rotation.set(-0.56, 0, 0);
      bSolEl.rotation.set(0, 0, 0);
      bSagEl.rotation.set(0, 0, 0);
      return;
    }

    if (oturuyor) {
      const nef = Math.sin(nefesFaz);
      bKok.position.set(0, 0.50, -0.02);
      bKok.rotation.set(0, 0, 0);
      bBel.rotation.set(0.05 + yasliEgim * 0.6, 0, 0);
      bGogus.rotation.set(0.03 + nef * 0.015, 0, 0);
      bBoyun.rotation.set(-0.02, Math.sin(bakisFaz) * 0.08, 0);
      bBas.rotation.set(Math.sin(bakisFaz * 0.7) * 0.05, Math.sin(bakisFaz * 1.1) * 0.18, 0);
      bSolUyluk.rotation.set(-1.46, 0, 0.08);
      bSagUyluk.rotation.set(-1.46, 0, -0.08);
      bSolDiz.rotation.set(1.46, 0, 0);
      bSagDiz.rotation.set(1.46, 0, 0);
      bSolAyak.rotation.set(0, 0, 0);
      bSagAyak.rotation.set(0, 0, 0);
      bSolOmuz.rotation.set(-0.46, 0, 0.08);
      bSagOmuz.rotation.set(-0.46, 0, -0.08);
      bSolDirsek.rotation.set(-0.68, 0, -0.12);
      bSagDirsek.rotation.set(-0.68, 0, 0.12);
      bSolEl.rotation.set(0.15, 0, 0);
      bSagEl.rotation.set(0.15, 0, 0);
      return;
    }

    if (elSalla && hareket <= 0.06) {
      const sal = Math.sin(nefesFaz * 3.4);
      bKok.position.set(0, 0.915, 0);
      bKok.rotation.set(0, 0, 0);
      bBel.rotation.set(yasliEgim * 0.5, 0, 0.03);
      bGogus.rotation.set(0, -0.08, 0.04);
      bBoyun.rotation.set(0, 0.04, 0);
      bBas.rotation.set(-0.04, 0.06, -0.05);
      bSolUyluk.rotation.set(0, 0, 0.02); bSolDiz.rotation.set(0.03, 0, 0); bSolAyak.rotation.set(0, 0, 0);
      bSagUyluk.rotation.set(0, 0, -0.02); bSagDiz.rotation.set(0.03, 0, 0); bSagAyak.rotation.set(0, 0, 0);
      bSolOmuz.rotation.set(0.04, 0, 0.07); bSolDirsek.rotation.set(-0.14, 0, 0); bSolEl.rotation.set(0, 0, 0);
      bSagOmuz.rotation.set(-2.45, 0, -0.34 + sal * 0.22);
      bSagDirsek.rotation.set(-0.48, 0, sal * 0.18);
      bSagEl.rotation.set(0, 0, sal * 0.26);
      return;
    }

    if (havada) {
      bKok.position.set(0, 0.93, 0);
      bKok.rotation.set(0, 0, 0);
      bBel.rotation.set(0.08, 0, 0);
      bGogus.rotation.set(0.08, 0, 0);
      bBas.rotation.set(-0.06, 0, 0);
      bSolUyluk.rotation.set(-0.52, 0, 0.06); bSolDiz.rotation.set(0.75, 0, 0); bSolAyak.rotation.set(0.25, 0, 0);
      bSagUyluk.rotation.set(0.26, 0, -0.06); bSagDiz.rotation.set(0.48, 0, 0); bSagAyak.rotation.set(0.20, 0, 0);
      bSolOmuz.rotation.set(-0.62, 0, 0.22); bSolDirsek.rotation.set(-0.65, 0, 0);
      bSagOmuz.rotation.set(-0.38, 0, -0.22); bSagDirsek.rotation.set(-0.65, 0, 0);
      return;
    }

    if (hareket > 0.06) {
      const frek = kosuyor ? 10.6 : (yasliMi ? 5.6 : 6.8);
      faz += adim * frek * (0.45 + 0.55 * hareket);
      const s = Math.sin(faz);
      const c = Math.cos(faz);
      if (adimCb && s * adimIsaret < 0) {
        adimIsaret = s >= 0 ? 1 : -1;
        adimCb(kosuyor);
      }

      const bacakGen = (kosuyor ? 0.84 : (etekMi ? 0.36 : yasliMi ? 0.38 : 0.50)) * hareket;
      const kolGen = (kosuyor ? 0.94 : (yasliMi ? 0.30 : 0.46)) * hareket;

      bKok.position.set(
        s * (kosuyor ? 0.018 : 0.014) * hareket,
        0.915 + Math.abs(c) * (kosuyor ? 0.062 : 0.028) * hareket - (kosuyor ? 0.025 : 0.008) * hareket,
        0
      );
      bKok.rotation.set(0, s * (kosuyor ? 0.14 : 0.085) * hareket, -s * (kosuyor ? 0.045 : 0.032) * hareket);

      const oneEgim = (kosuyor ? 0.18 : 0.045) * hareket + yasliEgim;
      bBel.rotation.set(oneEgim * 0.45, -s * (kosuyor ? 0.10 : 0.055) * hareket, s * 0.02 * hareket);
      bGogus.rotation.set(oneEgim * 0.55, -s * (kosuyor ? 0.18 : 0.11) * hareket, s * 0.018 * hareket);

      bBoyun.rotation.set(-oneEgim * 0.45, s * (kosuyor ? 0.08 : 0.045) * hareket, 0);
      bBas.rotation.set(-oneEgim * 0.35 + Math.abs(c) * 0.02, s * (kosuyor ? 0.09 : 0.045) * hareket, 0);

      bSolUyluk.rotation.set(s * bacakGen, 0, 0.015);
      bSagUyluk.rotation.set(-s * bacakGen, 0, -0.015);

      const solDizB = Math.max(0.04, (-s * 0.65 + c * 0.45) * (kosuyor ? 1.15 : 0.62) * hareket + (kosuyor ? 0.22 : 0.06));
      const sagDizB = Math.max(0.04, (s * 0.65 - c * 0.45) * (kosuyor ? 1.15 : 0.62) * hareket + (kosuyor ? 0.22 : 0.06));
      bSolDiz.rotation.set(solDizB, 0, 0);
      bSagDiz.rotation.set(sagDizB, 0, 0);

      bSolAyak.rotation.set((s > 0 ? s * 0.28 : s * 0.18) * hareket, 0, 0);
      bSagAyak.rotation.set((-s > 0 ? -s * 0.28 : -s * 0.18) * hareket, 0, 0);

      bSolOmuz.rotation.set(-s * kolGen, 0, 0.06 + (kosuyor ? 0.05 : 0));
      bSagOmuz.rotation.set(s * kolGen, 0, -0.06 - (kosuyor ? 0.05 : 0));
      bSolDirsek.rotation.set(-(kosuyor ? 1.18 + Math.max(0, -s) * 0.28 : 0.20 + Math.max(0, -s) * 0.36) * hareket, 0, 0);
      bSagDirsek.rotation.set(-(kosuyor ? 1.18 + Math.max(0, s) * 0.28 : 0.20 + Math.max(0, s) * 0.36) * hareket, 0, 0);
      bSolEl.rotation.set(0, 0, 0);
      bSagEl.rotation.set(0, 0, 0);
      return;
    }

    const nef = Math.sin(nefesFaz);
    const bakis = Math.sin(bakisFaz) * 0.26 * Math.max(0, Math.sin(bakisFaz * 0.37));
    const bakisEgim = Math.sin(bakisFaz * 0.63) * 0.05;

    bKok.position.x += (Math.sin(nefesFaz * 0.35) * 0.008 - bKok.position.x) * yum;
    bKok.position.y += (0.915 + nef * 0.006 - bKok.position.y) * yum;
    bKok.position.z += (0 - bKok.position.z) * yum;
    bKok.rotation.x *= 1 - yum;
    bKok.rotation.y *= 1 - yum;
    bKok.rotation.z += (Math.sin(nefesFaz * 0.35) * 0.014 - bKok.rotation.z) * yum;

    bBel.rotation.x += (yasliEgim * 0.55 - bBel.rotation.x) * yum;
    bBel.rotation.y *= 1 - yum;
    bBel.rotation.z *= 1 - yum;

    bGogus.rotation.x += (yasliEgim * 0.45 + nef * 0.018 - bGogus.rotation.x) * yum;
    bGogus.rotation.y += (bakis * 0.16 - bGogus.rotation.y) * yum;
    bGogus.rotation.z *= 1 - yum;

    bBoyun.rotation.x += (-yasliEgim * 0.4 + bakisEgim * 0.4 - bBoyun.rotation.x) * yum;
    bBoyun.rotation.y += (bakis * 0.35 - bBoyun.rotation.y) * yum;
    bBas.rotation.x += (-yasliEgim * 0.3 + bakisEgim * 0.6 - bBas.rotation.x) * yum;
    bBas.rotation.y += (bakis * 0.55 - bBas.rotation.y) * yum;
    bBas.rotation.z += (Math.sin(bakisFaz * 0.5) * 0.03 - bBas.rotation.z) * yum;

    bSolUyluk.rotation.x *= 1 - yum; bSolUyluk.rotation.z += (0.025 - bSolUyluk.rotation.z) * yum;
    bSagUyluk.rotation.x *= 1 - yum; bSagUyluk.rotation.z += (-0.025 - bSagUyluk.rotation.z) * yum;
    bSolDiz.rotation.x += (0.03 - bSolDiz.rotation.x) * yum;
    bSagDiz.rotation.x += (0.03 - bSagDiz.rotation.x) * yum;
    bSolAyak.rotation.x *= 1 - yum;
    bSagAyak.rotation.x *= 1 - yum;

    bSolOmuz.rotation.x += (0.02 + nef * 0.015 - bSolOmuz.rotation.x) * yum;
    bSagOmuz.rotation.x += (0.02 - nef * 0.015 - bSagOmuz.rotation.x) * yum;
    bSolOmuz.rotation.z += (0.055 + nef * 0.012 - bSolOmuz.rotation.z) * yum;
    bSagOmuz.rotation.z += (-0.055 - nef * 0.012 - bSagOmuz.rotation.z) * yum;
    bSolDirsek.rotation.x += (-0.12 - bSolDirsek.rotation.x) * yum;
    bSagDirsek.rotation.x += (-0.12 - bSagDirsek.rotation.x) * yum;
    bSolDirsek.rotation.z *= 1 - yum;
    bSagDirsek.rotation.z *= 1 - yum;
    bSolEl.rotation.z *= 1 - yum;
    bSagEl.rotation.z *= 1 - yum;
  }

  return {
    grup,
    animasyon,
    ozellikler: {
      tohum,
      boy: Math.round(boy * 100) / 100,
      cinsiyet,
      yas,
      giyim,
      sacTipi,
      biyikVar,
      sakalVar,
      kasketVar,
      yazmaVar,
      yelekMi,
      salvarMi,
      etekMi,
      mantoMi,
      ucgen,
      cizim: 1,
    },
  };
}
