// Şehrin arabaları (park etmiş ve giden): çok sayıda araç, az çizim. İki kademe:
//  · Yakın: oyuncunun sürdüğü araçların sade modeli (araclar-modeller.js, ic: false) tek ağda toplanıp örneklenir (tür başına 1 çizim);
//    tekerler döner, ön tekerler kırılır, far ve stop yanar, plakası ve alt kısmında yol tozu vardır.
//  · Uzak: aynı modeli saran 348 üçgenlik kabuk (arac-kabuk-veri.js + doku/arac_kabuk*.webp, araclar/arac-kabuk-uret.mjs yazar).
//    Köşeler örneğin türüne göre veri dokusundan okunur: bütün türler tek çizim. Masaüstünde güneş gölgesini de bu kabuk düşürür.
//  Kademeler yarıçap çevresinde noktalı geçişle karışır. Her aracın altında koyu temas lekesi (bütün liste tek çizim).
// Yakın modeller açılışta değil, sırayla ve arada kurulur (telefon donmasın); hazır olmayan tür kabukla çizilir.
//   aracKalabalikKur(araclar, { mobil, ad, hareketli }) → { grup, guncelle(kamX, kamZ), sinir }
//   araclar: [{ tur, renk: THREE.Color, m: Matrix4 (dünya), durum: [teker açısı, ön teker dönüşü, lamba (1 far + 2 stop), tohum 0..1], gizli }]
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';
import { KABUK, DILIM, KESIT } from './arac-kabuk-veri.js';
import { aracOturt, gorunenYuzey } from './teker-temas.js';

// araç modelleri ve ortam bağı ilk çizimde yüklenir (tarayıcısız denemeler yalnız yerleri kullanır)
let aracModeliOlustur = null, ortamBagla = null;
const modeller = () => Promise.all([import('./araclar-modeller.js'), import('./arac-ortak.js')]).then(([a, b]) => { aracModeliOlustur = a.aracModeliOlustur; ortamBagla = b.ortamBagla; });
export const KALABALIK_TURLER = Object.keys(KABUK);
const TIP = new Map(KALABALIK_TURLER.map((t, i) => [t, i])), GECIS = 5, HAVUZ_PAY = 5;
export const kalabalikTuru = (tur) => TIP.has(tur);
// yaya çarpışması ve ıslak yol yansıması için ölçüler (arac-engel.js kutusu, far ve stop yerleri)
export function kalabalikOlcu(tur) {
  const k = KABUK[tur], cift = ([x, y, z]) => [new THREE.Vector3(x, y, z), new THREE.Vector3(-x, y, z)];
  return { en: k.en, z0: k.z[0], z1: k.z[1], boy: k.boy, R: k.R, aks: k.aks, far: cift(k.far), stop: cift(k.stop) };
}

const HAVA = () => globalThis.__agridaHavaU, uKar = { value: 0 };
const NOKTA = 'float akNokta(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }';
// kar: üste bakan yüzlerde; toz: gövdenin altında, araçtan araca değişir
const YUZEY = `
  float akToz = ((0.08 + 0.42 * vAkD.w * vAkD.w) * smoothstep(0.85, 0.12, vAkP.y) + 0.04 * vAkD.w) * akTozK;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.26, 0.215, 0.165), akToz);
  float akKar = uAkKar * smoothstep(0.52, 0.74, akUst + 0.10 * sin(vAkP.x * 7.0 + vAkD.w * 40.0) * sin(vAkP.z * 5.0 + vAkD.w * 17.0)) * step(0.55, vAkP.y) * mix(1.0, smoothstep(0.88, 0.95, akUst) * step(1.15, vAkP.y), uAkGiden); // giden araçta yalnız tavanda
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.84, 0.90), akKar);`;
const YER = 'float akYerOrtu(vec3 v) { return mix(0.12, 1.0, smoothstep(-0.2, 0.5, v.y)); }\n';
const yerYansimasi = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', YER + THREE.ShaderChunk.envmap_physical_pars_fragment
  .replace('return envMapColor.rgb * envMapIntensity;', 'return envMapColor.rgb * envMapIntensity * akYerOrtu( reflectVec );').replace('return PI * envMapColor.rgb * envMapIntensity;', 'return PI * envMapColor.rgb * envMapIntensity * akYerOrtu( worldNormal );')); };

// ---- plakalar: kurgusal "04" numaraları, tek resimde 64 tane ----
function plakaResmi() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), H = 'ABCDEFGHKLMNPRSTUVYZ'; let t = 7; const r = (n) => { t = (t * 16807) % 2147483647; return t % n; };
  g.textBaseline = 'middle'; g.textAlign = 'center';
  for (let i = 0; i < 64; i++) { const x = (i % 4) * 128, y = Math.floor(i / 4) * 32; g.fillStyle = '#f1f0ea'; g.fillRect(x, y, 128, 32); g.fillStyle = '#1f4ea3'; g.fillRect(x, y, 14, 32); g.fillStyle = '#181818'; g.fillRect(x + 14, y, 114, 1); g.fillRect(x + 14, y + 31, 114, 1); g.font = '700 21px Barlow Condensed, Arial Narrow, Arial, sans-serif'; g.fillText(`04 ${H[r(20)]}${H[r(20)]} ${100 + r(900)}`, x + 71, y + 17, 108); }
  const d = new THREE.CanvasTexture(c); d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 4; return d;
}

// ---- yakın model: sade modelin ağları tek geometri (konum, normal, renk+boya, malzeme+teker) ----
const yakinGeo = new Map();
function yakinKur(tur, mobil) {
  const k = `${tur}|${mobil}`; if (yakinGeo.has(k)) return yakinGeo.get(k);
  const V = KABUK[tur], az = mobil || /kamyonet|panelvan|minibus/.test(tur), m = aracModeliOlustur(tur, { mobil: az, ic: false, renk: '#ffffff' }), ag = [];
  m.grup.traverse((o) => { if (o.isMesh && o.visible && o.geometry.attributes.pbr) ag.push(o); });
  const n = ag.reduce((a, o) => a + o.geometry.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Int8Array(n * 4), R = new Uint8Array(n * 4), M = new Uint8Array(n * 4), ix = new Uint16Array(n), harita = new Map(), b8 = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  let y = 0, s = 0;
  for (const o of ag) {
    const a = o.geometry.attributes, boya = /boya/.test(o.name), p = a.position.array, nr = a.normal.array, c = a.color.array, kn = a.kanal.array, pb = a.pbr.array;
    for (let i = 0; i < a.position.count; i += 3) {
      const teker = [0, 1].find((w) => !boya && [0, 1, 2].every((e) => { const q = (i + e) * 3; return Math.abs(p[q]) > 0.42 && Math.hypot(p[q + 1] - V.R, p[q + 2] - V.aks[w]) < V.R + 0.012; }));
      // plaka: 50 × 11 cm beyaz, düz yüz
      const xs = [p[i * 3], p[i * 3 + 3], p[i * 3 + 6]], zs = [p[i * 3 + 2], p[i * 3 + 5], p[i * 3 + 8]], plaka = !boya && c[i * 3] > 0.6 && c[i * 3 + 2] > 0.6 && Math.max(...xs) < 0.252 && Math.min(...xs) > -0.252 && Math.max(...xs) - Math.min(...xs) > 0.49 && Math.max(...zs) - Math.min(...zs) < 0.03 && Math.abs(nr[i * 3 + 2]) > 0.9 && Math.min(...zs) * nr[i * 3 + 2] > 1.5;
      const yb = plaka ? Math.min(p[i * 3 + 1], p[i * 3 + 4], p[i * 3 + 7]) : 0;
      for (let e = 0; e < 3; e++) {
        const q = i + e, q3 = q * 3, Nx = Math.round(nr[q3] * 127), Ny = Math.round(nr[q3 + 1] * 127), Nz = Math.round(nr[q3 + 2] * 127);
        let r0 = b8(Math.sqrt(c[q3])), r1 = b8(Math.sqrt(c[q3 + 1])), r2 = b8(Math.sqrt(c[q3 + 2])); if (plaka) { r0 = p[q3] * nr[i * 3 + 2] > 0 ? 255 : 0; r1 = p[q3 + 1] > yb + 0.05 ? 255 : 0; }
        const m0 = b8(boya ? 0.3 : pb[q * 2] || 0.6), m1 = b8(boya ? 0.1 : pb[q * 2 + 1]), m2 = plaka ? 240 : Math.min(14, Math.round(kn[q])) * 16, m3 = teker === undefined ? 0 : teker ? 255 : 128;
        const an = `${Math.round(p[q3] * 2000)},${Math.round(p[q3 + 1] * 2000)},${Math.round(p[q3 + 2] * 2000)},${Nx},${Ny},${Nz},${r0 << 16 | r1 << 8 | r2},${m0 << 16 | m1 << 8 | m2},${m3}`;
        let no = harita.get(an);
        if (no === undefined) { no = s++; harita.set(an, no); P.set([p[q3], p[q3 + 1], p[q3 + 2]], no * 3); N.set([Nx, Ny, Nz, 0], no * 4); R.set([r0, r1, r2, boya ? 255 : 0], no * 4); M.set([m0, m1, m2, m3], no * 4); }
        ix[y++] = no;
      }
    }
    o.geometry.dispose?.();
  }
  const g = { konum: new THREE.BufferAttribute(P.slice(0, s * 3), 3), normal: new THREE.BufferAttribute(N.slice(0, s * 4), 4, true), renk: new THREE.BufferAttribute(R.slice(0, s * 4), 4, true), mal: new THREE.BufferAttribute(M.slice(0, s * 4), 4, true), dizin: new THREE.BufferAttribute(ix.slice(0, y), 1), ucgen: y / 3, kose: s };
  yakinGeo.set(k, g); return g;
}
const BOS = { konum: new THREE.BufferAttribute(new Float32Array(9), 3), normal: new THREE.BufferAttribute(new Int8Array(12), 4, true), renk: new THREE.BufferAttribute(new Uint8Array(12), 4, true), mal: new THREE.BufferAttribute(new Uint8Array(12), 4, true), dizin: new THREE.BufferAttribute(new Uint16Array([0, 1, 2]), 1) };

// ---- kabuk: köşe verisi dokuda (satır = tür × 2: konum + görünüş, uv) ----
const DORT = (DILIM - 1) * (KESIT - 1) + 2 * (KESIT >> 1), KOSE = DORT * 4;
function kabukDokusu() {
  const D = new Float32Array(KOSE * 4 * KALABALIK_TURLER.length * 2);
  KALABALIK_TURLER.forEach((ad, t) => {
    const V = KABUK[ad], S = KESIT, nokta = (i, j) => { const q = (i * S + j) * 3; return [V.p[q] / 1000, V.p[q + 1] / 1000, V.p[q + 2] / 1000]; }; let v = 0;
    const dort = (l, yuz) => { const sol = l[0][0] + l[1][0] + l[2][0] + l[3][0] < 0; for (const [x, y, z] of l) {
      const h = V.hucre[yuz], a = yuz < 2 ? -z : x, b = yuz === 1 ? x : y, q = (t * 2 * KOSE + v) * 4, q2 = ((t * 2 + 1) * KOSE + v) * 4; v++;
      D.set([x, y, z, yuz === 0 ? (sol ? 1 : 0) : yuz + 1], q); D.set([h[0] + (a - h[4]) * h[2], h[1] + (b - h[5]) * h[3], 0, 0], q2); } };
    for (let i = 0; i < DILIM - 1; i++) for (let j = 0; j < S - 1; j++) dort([nokta(i, j), nokta(i, j + 1), nokta(i + 1, j + 1), nokta(i + 1, j)], +V.yuz[i * (S - 1) + j]);
    for (let j = 0; j < S >> 1; j++) { const u = DILIM - 1; dort([nokta(u, j), nokta(u, j + 1), nokta(u, S - 2 - j), nokta(u, S - 1 - j)], 2); dort([nokta(0, S - 1 - j), nokta(0, S - 2 - j), nokta(0, j + 1), nokta(0, j)], 3); }
  });
  const d = new THREE.DataTexture(D, KOSE, KALABALIK_TURLER.length * 2, THREE.RGBAFormat, THREE.FloatType); d.needsUpdate = true; return d;
}

let ORTAK = null;
function ortakKur(mobil) {
  if (ORTAK) return ORTAK;
  const gri = (r, g, b, renk) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); if (renk) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const uRenk = { value: gri(20, 22, 26, true) }, uNor = { value: gri(128, 128, 200, false) }, uKabuk = { value: kabukDokusu() }, uPlaka = { value: plakaResmi() };
  doku('arac_kabuk.webp', { tekrar: false }).then((t) => { if (t) uRenk.value = t; }); doku('arac_kabuk_n.webp', { tekrar: false, renk: false }).then((t) => { if (t) uNor.value = t; });
  const ORTAK_V = 'attribute vec3 aRenk; attribute vec4 aDurum; varying vec3 vAkRenk; varying vec3 vAkP; varying float vAkUz; varying vec4 vAkD;';
  const uzaklik = 'vAkUz = distance(cameraPosition, (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz); vAkRenk = aRenk; vAkD = aDurum;';

  const yakin = (uR, uGiden) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.4 }); m.userData.outlineParameters = { visible: false };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uAkR: uR, uAkKar: uKar, uAkGiden: uGiden, uAkPlaka: uPlaka }); yerYansimasi(s);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\n${ORTAK_V} attribute vec4 aAkR; attribute vec4 aAkM; attribute vec3 aAkTip; varying vec4 vAkR; varying vec3 vAkM; varying float vAkUst;
          vec3 akTeker(vec3 v, bool nr) { // teker: önce dönme (x ekseni), öndekiler sonra direksiyon (y ekseni)
            if (aAkM.w < 0.25) return v; bool on = aAkM.w < 0.75; vec3 o = nr ? vec3(0.0) : vec3(sign(position.x) * 0.72, aAkTip.z, on ? aAkTip.x : aAkTip.y);
            v -= o; float c = cos(aDurum.x), s = sin(aDurum.x); v.yz = vec2(c * v.y - s * v.z, s * v.y + c * v.z);
            if (on) { c = cos(aDurum.y); s = sin(aDurum.y); v.xz = vec2(c * v.x + s * v.z, -s * v.x + c * v.z); } return v + o; }`)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = akTeker(objectNormal, true);')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvAkP = transformed; transformed = akTeker(transformed, false); ${uzaklik} vAkR = aAkR; vAkM = vec3(aAkM.xy, floor(aAkM.z * 255.0 / 16.0 + 0.5)); vAkUst = (mat3(instanceMatrix) * objectNormal).y;`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform float uAkR, uAkKar, uAkGiden; uniform sampler2D uAkPlaka; varying vec3 vAkRenk; varying vec3 vAkP; varying float vAkUz; varying vec4 vAkD; varying vec4 vAkR; varying vec3 vAkM; varying float vAkUst; ${NOKTA}`)
        .replace('#include <map_fragment>', `if (akNokta(gl_FragCoord.xy) <= smoothstep(uAkR - ${GECIS.toFixed(1)}, uAkR, vAkUz)) discard;
          float akUst = vAkUst, akTozK = mix(0.32, 1.0, vAkR.a); diffuseColor.rgb = mix(vAkR.rgb * vAkR.rgb, vAkRenk, vAkR.a);
          vec2 akPu = (vec2(0.0, 15.0) + vec2(floor(fract(vAkD.w * 53.0) * 4.0), -floor(fract(vAkD.w * 97.0) * 16.0)) + clamp(vAkR.rg, 0.01, 0.99)) / vec2(4.0, 16.0); vec3 akPl = texture2D(uAkPlaka, akPu).rgb; if (vAkM.z > 14.5) diffuseColor.rgb = akPl;
          ${YUZEY}`)
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vAkM.y * (1.0 - akKar); roughnessFactor = max(0.06, mix(mix(vAkM.x, 0.95, akToz), 0.9, akKar));')
        .replace('#include <emissivemap_fragment>', `float akFar = mod(vAkD.z, 2.0), akStop = step(1.5, vAkD.z), akK = vAkM.z;
          totalEmissiveRadiance += diffuseColor.rgb * (akK < 0.5 || akK > 14.5 ? 0.0 : akK < 1.5 ? akFar * 2.0 : akK < 2.5 ? max(akStop * 3.2, akFar * 0.95) : akK > 5.5 && akK < 6.5 ? akFar * 1.85 : akK > 7.5 ? step(0.5, vAkD.z + step(0.001, abs(vAkD.x))) * 0.9 : 0.0);`);
    };
    m.customProgramCacheKey = () => 'agrida-kalabalik-yakin-v1'; return m;
  };

  const kabukVert = (s, renkli) => {
    s.uniforms.uAkKabuk = uKabuk;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D uAkKabuk; attribute float aTur; ${renkli ? `${ORTAK_V} varying vec2 vAkUv; flat varying float vAkYon; flat varying vec3 vAkX; flat varying vec3 vAkY; flat varying vec3 vAkZ; flat varying vec4 vAkFar; flat varying vec2 vAkStop; attribute vec4 aFar; attribute vec2 aStop;` : ''}`)
      .replace('#include <begin_vertex>', `vec4 akK = texelFetch(uAkKabuk, ivec2(gl_VertexID, int(aTur + 0.5) * 2), 0); vec3 transformed = akK.xyz;
        ${renkli ? `vAkUv = texelFetch(uAkKabuk, ivec2(gl_VertexID, int(aTur + 0.5) * 2 + 1), 0).xy; vAkP = akK.xyz; vAkYon = akK.w; vAkFar = aFar; vAkStop = aStop; ${uzaklik}
        mat3 akM = mat3(viewMatrix) * mat3(modelMatrix) * mat3(instanceMatrix); vAkX = akM[0]; vAkY = akM[1]; vAkZ = akM[2];` : ''}`);
    if (renkli) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{ float y = texelFetch(uAkKabuk, ivec2(gl_VertexID, int(aTur + 0.5) * 2), 0).w; objectNormal = y < 0.5 ? vec3(1.0, 0.0, 0.0) : y < 1.5 ? vec3(-1.0, 0.0, 0.0) : y < 2.5 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, y < 3.5 ? 1.0 : -1.0); }');
  };
  const uzak = (uR, uGiden) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.4 }); m.userData.outlineParameters = { visible: false };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uAkR: uR, uAkKar: uKar, uAkGiden: uGiden, uAkRenk: uRenk, uAkNor: uNor }); kabukVert(s, true); yerYansimasi(s);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform float uAkR, uAkKar, uAkGiden; uniform sampler2D uAkRenk, uAkNor; varying vec3 vAkRenk; varying vec3 vAkP; varying float vAkUz; varying vec4 vAkD; varying vec2 vAkUv; flat varying float vAkYon; flat varying vec3 vAkX; flat varying vec3 vAkY; flat varying vec3 vAkZ; flat varying vec4 vAkFar; flat varying vec2 vAkStop; ${NOKTA}`)
        .replace('#include <map_fragment>', `if (akNokta(gl_FragCoord.xy) > smoothstep(uAkR - ${GECIS.toFixed(1)}, uAkR, vAkUz)) discard;
          vec3 akT = texture2D(uAkRenk, vAkUv).rgb, akN = texture2D(uAkNor, vAkUv).rgb; vec2 akS = akN.rg * 2.0 - 1.0; float akW = sqrt(max(0.0, 1.0 - dot(akS, akS)));
          vec3 akNo = vAkYon < 0.5 ? vec3(akW, akS.y, -akS.x) : vAkYon < 1.5 ? vec3(-akW, akS.y, -akS.x) : vAkYon < 2.5 ? vec3(akS.y, akW, -akS.x) : vec3(akS, vAkYon < 3.5 ? akW : -akW);
          vec3 akGn = normalize(vAkX * akNo.x + vAkY * akNo.y + vAkZ * akNo.z); float akUst = akNo.y, akTozK = mix(0.32, 1.0, akN.b);
          float akBoya = akN.b, akCam = (1.0 - akBoya) * step(0.8, vAkP.y) * smoothstep(-0.002, 0.004, akT.b - akT.r);
          diffuseColor.rgb = akT + vAkRenk * akBoya;
          ${YUZEY}`)
        .replace('#include <normal_fragment_begin>', 'vec3 normal = akGn; vec3 nonPerturbedNormal = normal;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.1 * akBoya; roughnessFactor = mix(mix(mix(0.62, 0.3, akBoya), 0.08, akCam), 0.92, max(akToz, akKar));')
        .replace('#include <emissivemap_fragment>', `float akFar = mod(vAkD.z, 2.0), akStop = step(1.5, vAkD.z); vec2 akL = vec2(abs(vAkP.x), vAkP.y);
          if (vAkYon > 2.5) totalEmissiveRadiance += vAkYon < 3.5 ? vec3(1.0, 0.93, 0.78) * akFar * 2.6 * smoothstep(0.17, 0.05, distance(akL, vAkFar.xy)) : vec3(1.0, 0.03, 0.02) * max(akStop * 2.6, akFar * 0.8) * smoothstep(0.19, 0.06, distance(akL, vAkStop));`);
    };
    m.customProgramCacheKey = () => 'agrida-kalabalik-uzak-v1'; return m;
  };
  const derinlik = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  derinlik.onBeforeCompile = (s) => kabukVert(s, false); derinlik.customProgramCacheKey = () => 'agrida-kalabalik-golge-v1';
  const uzakGeo = { position: new THREE.BufferAttribute(new Float32Array(KOSE * 3), 3), normal: new THREE.BufferAttribute(new Int8Array(KOSE * 4), 4, true), dizin: new THREE.BufferAttribute(new Uint16Array(Array.from({ length: DORT }, (_, i) => [0, 1, 2, 0, 2, 3].map((v) => v + i * 4)).flat()), 1) };
  return (ORTAK = { yakin, uzak, derinlik, uzakGeo });
}
// temas lekesi: aracın altındaki koyuluk (yuvarlatılmış dikdörtgen, kenarı yumuşak)
let LEKE = null;
function lekeKur() {
  if (LEKE) return LEKE;
  const mat = new THREE.MeshBasicMaterial({ color: '#0b0b0c', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }); mat.userData.outlineParameters = { visible: false };
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aBoy; varying vec2 vLk; varying vec2 vLb; varying float vLu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLb = aBoy; vLk = sign(position.xz) * aBoy; transformed = vec3(vLk.x, 0.025, vLk.y); vLu = 1.0 - smoothstep(90.0, 140.0, distance(cameraPosition, (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLk; varying vec2 vLb; varying float vLu;').replace('#include <map_fragment>', 'vec2 lq = abs(vLk) - (vLb - 0.62); float ld = length(max(lq, 0.0)) + min(max(lq.x, lq.y), 0.0); diffuseColor.a = vLu * 0.78 * smoothstep(0.6, -0.25, ld);');
  };
  mat.customProgramCacheKey = () => 'agrida-kalabalik-leke-v1';
  return (LEKE = { mat, geo: new THREE.PlaneGeometry(2.4, 5).rotateX(-Math.PI / 2) });
}

const aoAtla = (ag, once) => { ag.onBeforeRender = (r, s, kam, g, mal) => { if (mal?.isMeshNormalMaterial) { ag.userData.sakli = ag.count; ag.count = 0; return; } once?.(r, s, kam); }; ag.onAfterRender = () => { if (ag.userData.sakli !== undefined) { ag.count = ag.userData.sakli; delete ag.userData.sakli; } }; };
const ornek = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };

export function aracKalabalikKur(araclar, { mobil = false, ad = 'park', hareketli = false, yaricap = 0 } = {}) {
  const grup = new THREE.Group(), n = araclar.length; grup.name = `${ad}_araclari`; if (!n) return null;
  const L = lekeKur(), lg = L.geo.clone(), boy = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2), leke = new THREE.InstancedMesh(lg, L.mat, n); lg.setAttribute('aBoy', boy);
  const lekeYaz = (k, a) => { const V = KABUK[a.tur]; leke.setMatrixAt(k, a.m); boy.array[k * 2] = V.en + 0.28; boy.array[k * 2 + 1] = (V.z[1] - V.z[0]) / 2 + 0.25; };
  araclar.forEach((a, i) => lekeYaz(i, a));
  leke.name = `${ad}_govde`; leke.receiveShadow = leke.castShadow = false; leke.renderOrder = 1; leke.frustumCulled = !hareketli; leke.computeBoundingSphere(); grup.add(leke);
  if (typeof document === 'undefined') return { grup, guncelle() {}, tazele() {} }; // tarayıcısız denemeler: yalnız araçların yeri

  const o = ortakKur(mobil), R0 = yaricap || (hareketli ? (mobil ? 30 : 90) : mobil ? 17 : 48), SINIR = hareketli ? n : mobil ? 8 : 34, MENZIL = mobil ? 260 : 900, uR = { value: R0 };
  const uGiden = { value: hareketli ? 1 : 0 }, ym = o.yakin(uR, uGiden), um = o.uzak(uR, uGiden), ortam = {};
  const ug = new THREE.BufferGeometry(); ug.setAttribute('position', o.uzakGeo.position); ug.setAttribute('normal', o.uzakGeo.normal); ug.setIndex(o.uzakGeo.dizin);
  const uA = { aRenk: ornek(n, 3), aDurum: ornek(n, 4), aTur: ornek(n, 1), aFar: ornek(n, 4), aStop: ornek(n, 2) }; for (const k in uA) ug.setAttribute(k, uA[k]);
  const uzak = new THREE.InstancedMesh(ug, um, n); uzak.instanceMatrix.setUsage(THREE.DynamicDrawUsage); uzak.count = 0; uzak.frustumCulled = false; uzak.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); uzak.name = `${ad}_kabuk`; uzak.castShadow = !mobil; uzak.receiveShadow = true; uzak.customDepthMaterial = o.derinlik; grup.add(uzak);
  // yakın havuz: yalnız listede geçen türler
  const havuz = KALABALIK_TURLER.map((tur) => {
    const k = araclar.filter((a) => a.tur === tur).length; if (!k) return null; const N = Math.min(k, SINIR), V = KABUK[tur], I = { aRenk: ornek(N, 3), aDurum: ornek(N, 4), aAkTip: new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: N }, () => [...V.aks, V.R]).flat()), 3) };
    const geo = (B) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', B.konum); g.setAttribute('normal', B.normal); g.setAttribute('aAkR', B.renk); g.setAttribute('aAkM', B.mal); g.setIndex(B.dizin); for (const q in I) g.setAttribute(q, I[q]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); return g; };
    const a = new THREE.InstancedMesh(geo(BOS), ym, N); a.instanceMatrix.setUsage(THREE.DynamicDrawUsage); a.count = 0; a.frustumCulled = false; a.name = `${ad}_yakin_${tur}`; a.receiveShadow = true; a.castShadow = false; grup.add(a);
    return { a, I, N, tur, hazir: false, kur() { a.geometry = geo(yakinKur(tur, mobil)); this.hazir = true; } };
  });
  let kurulum = false; const sirayla = () => { const h = havuz.find((q) => q && !q.hazir); if (!h) return; h.kur(); sonX = 1e9; setTimeout(sirayla, mobil ? 350 : 60); };

  let sonX = 1e9, sonZ = 1e9, sonT = 0, bekleyen = null, golgeSay = 0, anaSay = 0, kX = 1e9, kZ = 1e9; const say = new Int32Array(havuz.length);
  const uzakYaz = (k, a) => { const V = KABUK[a.tur]; a.m.toArray(uzak.instanceMatrix.array, k * 16); a.renk.toArray(uA.aRenk.array, k * 3); uA.aDurum.array.set(a.durum, k * 4); uA.aTur.array[k] = TIP.get(a.tur); uA.aFar.array.set([V.far[0], V.far[1], 0, 0], k * 4); uA.aStop.array.set([V.stop[0], V.stop[1]], k * 2); };
  // duran araçlar: ilçe yapıları ve köy karoları yüzeyi sonradan değiştirir; her çağrıda 90 m içindeki üç aracın oturuşuna sırayla bakılır
  let sorSira = 0;
  function yenile(x, z) { for (let k = 0, sor = 3; k < n && sor; k++) { const i = sorSira = (sorSira + 1) % n, a = araclar[i], e = a.m.elements; if (!a.yenile || a.gizli || Math.abs(e[12] - x) > 90 || Math.abs(e[14] - z) > 90) continue; sor--; if (a.yenile()) { lekeYaz(i, a); leke.instanceMatrix.needsUpdate = true; } } }
  function topla(x, z) { // yakın havuzu ve uzak listeyi yeniden doldur; sayılar çizimden önce uygulanır
    if (!hareketli) yenile(x, z);
    const Y = [], U = []; for (let i = 0; i < n; i++) { const a = araclar[i]; if (a.gizli) continue; const e = a.m.elements, d = Math.hypot(e[12] - x, e[14] - z); if (d > MENZIL) continue; if (d < R0 + HAVUZ_PAY && havuz[TIP.get(a.tur)].hazir) Y.push([d, a]); else U.push(a); }
    Y.sort((a, b) => a[0] - b[0]); let R = R0; if (Y.length > SINIR) { R = Math.max(GECIS + 1, Y[SINIR][0] - HAVUZ_PAY * 0.6); for (const q of Y.splice(SINIR)) U.push(q[1]); } uR.value = R;
    const sayi = new Int32Array(havuz.length), ic = [];
    for (const [d, a] of Y) { const h = havuz[TIP.get(a.tur)], k = sayi[TIP.get(a.tur)]++; a.m.toArray(h.a.instanceMatrix.array, k * 16); a.renk.toArray(h.I.aRenk.array, k * 3); h.I.aDurum.array.set(a.durum, k * 4); if (d > R - GECIS - HAVUZ_PAY) U.push(a); else ic.push(a); }
    let k = 0; for (const a of U) uzakYaz(k++, a); const ana = k; if (!mobil) for (const a of ic) uzakYaz(k++, a); // tam yakındakiler sona: yalnız gölge için
    uzak.instanceMatrix.needsUpdate = true; for (const q in uA) uA[q].needsUpdate = true;
    havuz.forEach((h, t) => { if (h && sayi[t]) { h.a.instanceMatrix.needsUpdate = h.I.aRenk.needsUpdate = h.I.aDurum.needsUpdate = true; } });
    return { sayi, ana, hepsi: k };
  }
  const uygula = (b) => { havuz.forEach((h, t) => { if (h) { h.a.count = b.sayi[t]; h.a.visible = b.sayi[t] > 0; } }); anaSay = b.ana; golgeSay = b.hepsi; };
  const cizimden = (r, s, kam) => {
    ortam.onBeforeRender?.(r, s); uKar.value = HAVA()?.kar.value ?? 0; kX = kam.matrixWorld.elements[12]; kZ = kam.matrixWorld.elements[14];
    if (!kurulum) { kurulum = true; modeller().then(() => { ortamBagla(ortam, [[ym, 0.7], [um, 0.7]]); setTimeout(sirayla, mobil ? 1500 : 200); }); }
    if (!hareketli) { if (bekleyen) { uygula(bekleyen); bekleyen = null; } const t = performance.now(); if (Math.hypot(kX - sonX, kZ - sonZ) > R0 * 0.05 || t - sonT > 1500) { sonX = kX; sonZ = kZ; sonT = t; bekleyen = topla(kX, kZ); } } // tamponlar bir sonraki karede yüklenir
    uzak.count = anaSay;
  };
  aoAtla(leke, cizimden); aoAtla(uzak, () => { uzak.count = anaSay; }); uzak.onBeforeShadow = () => { uzak.count = golgeSay; };
  uzak.count = 1; // ilk karede çizim listesine girsin
  return {
    grup, havuz, uR,
    tazele() { sonX = 1e9; }, // duran listede araç eklendi ya da gizlendi: kamera kıpırdamasa da yeniden toplanır (yoksa yalnız gölgesi görünür)
    // hareketli araçlar (trafik): her karede, çizimden önce
    guncelle(x, z) { if (kX < 1e8) { x = kX; z = kZ; } uygula(topla(x, z)); let k = 0; for (let i = 0; i < n; i++) if (!araclar[i].gizli) lekeYaz(k++, araclar[i]); leke.count = k; leke.instanceMatrix.needsUpdate = boy.needsUpdate = true; },
  };
}

// ---- park etmiş araçların türü, rengi ve duruşu ----
const BEYAZ = ['#f2f1ed', '#eceae4', '#f4f4f2'], RENKLER = [...BEYAZ, ...BEYAZ, '#e7e5df', '#c3c7ca', '#aeb3b8', '#8b9096', '#6a7076', '#474c52', '#2a2d31', '#17181a', '#1b1c20', '#7d1f1c', '#93261f', '#4f1c20', '#1e2c42', '#2a3c57', '#51677a', '#a89c84', '#6a5a48', '#2c3831'];
const PARK_TUR = [['sedan', 0.37], ['hatchback', 0.24], ['suv', 0.13], ['sportif', 0.07], ['kamyonet', 0.09], ['panelvan', 0.07], ['taksi', 0.03]];
const kes = (v) => v - Math.floor(v);
// r: 0..1 sayı üreten işlev (tohum → sayı); yer: [x, y, z, yön]; zemin verilirse araç yolun eğimine yatar; yalnizBinek: dar park yerinde kamyonet ve panelvan durmaz
export function parkAraci([x, y, z, yon], r, zemin = null, yalnizBinek = false, belli = null) { // belli: araç türü rastgele değil (duraktaki taksi)
  let v = r(71) * (yalnizBinek ? 0.81 : 0.97 + 0.03), tur = 'sedan'; for (const [t, pay] of PARK_TUR) { tur = t; if ((v -= pay) < 0) break; } if (belli) tur = belli;
  const renk = new THREE.Color(tur === 'taksi' ? '#f0b81a' : /kamyonet|panelvan/.test(tur) && r(72) < 0.7 ? BEYAZ[Math.floor(r(73) * 3)] : RENKLER[Math.floor(r(73) * RENKLER.length)]);
  const m = new THREE.Matrix4(), a = { tur, renk, m, durum: [r(75) * 6.28, r(76) < 0.35 ? (r(77) - 0.5) * 0.9 : 0, 0, 0.02 + 0.96 * kes(r(78) * 3.7)] }, e = yon + (r(74) - 0.5) * 0.07;
  return zemin ? parkOturt(a, zemin, x, z, e, y - zemin.y(x, z)) : (m.makeRotationY(e).setPosition(x, y, z), a);
}
// kaydı (tur, m) dört tekerin altındaki görünen yüzeye oturtur. pay: yüzeyi zemine yazılmamış döşemenin araziden yüksekliği (m). a.yenile(): ilçe yapısı,
// köy karosu yüzeyi sonradan değiştirdiyse yeniden oturtur, değiştiyse true (yakındaki araçlara topla() sorar). a.egri: düzlem değil, oraya park edilmez
const _o = {}, _e = new THREE.Euler(0, 0, 0, 'YXZ');
export function parkOturt(a, zemin, x, z, yon, pay = 0) {
  const g = gorunenYuzey(zemin), Y = pay > 0.03 ? (px, pz) => Math.max(g(px, pz), zemin.y(px, pz) + pay) : g, [zOn, zArka] = KABUK[a.tur].aks; let sy = NaN, se = 0, sr = 0;
  a.yenile = () => { aracOturt(Y, x, z, yon, zOn, zArka, 0.72, _o); if (Math.abs(_o.y - sy) < 0.008 && Math.abs(_o.egim - se) + Math.abs(_o.yatis - sr) < 0.006) return false; sy = _o.y; se = _o.egim; sr = _o.yatis; a.egri = _o.burulma > 0.045 || Math.abs(se) > 0.24 || Math.abs(sr) > 0.17; a.m.makeRotationFromEuler(_e.set(-se, yon, sr)).setPosition(x, sy, z); return true; };
  a.yenile(); return a;
}
