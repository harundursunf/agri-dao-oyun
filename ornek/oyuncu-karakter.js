// Oyuncu karakteri (kullanıcının verdiği görüntüden): kısa dikleştirilmiş koyu saç, kalın kaşlar, iri kahve gözler, kısa
// düzgün sakal, siyah deri ceket (dik yaka, açık fermuar, göğüs dikişi, yan cep ve manşet fermuarları), koyu gri tişört,
// koyu lacivert kot, açık gri tabanlı koyu gri spor ayakkabı. Yarı stilize, sevimli 3B (orijinal; bir film karakteri değil).
// Arayüz karakter.js ile aynı: oyuncuKarakteriOlustur({ mobil }) → { grup, animasyon(dt, opts), ozellikler }
//   opts: { hiz, kosuyor, havada, adimCb, binici, oturuyor, elSalla } (kipler/yaya.js, binek.js, balon.js, kayak.js)
// Tek iskelet (21 kemik), üç SkinnedMesh (genel: ten/saç/göz/tişört/ayakkabı/metal · deri ceket · kot) → 3 çizim.
// Canlı hareket: bacaklar ayak hedefinden IK (basan ayak yerde kaymaz; adım boyu ve sıklığı hıza göre), topuk-parmak
// basışı, kalça dönüşü ve yan salınımı, omuzların kalçaya karşı dönmesi, kol sallanması; koşuda öne eğilme, 90° dirsek
// pompası ve uçuş evresi; dönüşe yaslanma ve başın dönüşe önden bakması; dururken nefes (efora göre hızlanır), ağırlık
// aktarma, etrafa bakma, göz kırpma ve birkaç saniye sonra kolları göğüste kavuşturma; zıplamada kalkış, havada toplanma,
// iniş sönümü; ceket eteği ve saçta yaylı ikincil hareket. Köken ayak tabanı y = 0, ileri +Z, sol +X.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';

// ---------------- renkler (referans görüntüden) ----------------
const RENK = {
  ten: '#c07f59', tenKoyu: '#a16a47', dudak: '#a65f4e', dudakUst: '#8e5243',
  sac: '#2a2019', sacUc: '#3a2c24', kas: '#1f1713', sakal: '#2e231d',
  gozAk: '#eceff2', iris: '#6b4226', irisKoyu: '#2f1d12', bebek: '#0b0807', parilti: '#ffffff', kirpik: '#130d0a',
  deri: '#141416', deriDikis: '#121214', tisort: '#3b3b3e', tisortYaka: '#343437',
  kot: '#26344f', kotAcik: '#4a6086', kotKoyu: '#1b263a', kotDikis: '#5d5340',
  ayakkabi: '#3a3b3f', ayakkabiKoyu: '#2c2d30', taban: '#a3a5a8', tabanKoyu: '#7f8285', bagcik: '#d4d4d2',
  metal: '#a9abb0', metalKoyu: '#6f7176',
};
// desen kodları (gölgelendirici)
const D_DUZ = 0, D_SAKAL = 1, D_SAC = 2, D_ORGU = 3, D_SUET = 4, D_FERMUAR = 5, D_DERI = 6, D_KOT = 7, D_TEN = 8, D_YUZ = 9, D_IRIS = 10;

// ---------------- kemikler ----------------
const B = { kok: 0, bel: 1, gogus: 2, boyun: 3, bas: 4, solOmuz: 5, solDirsek: 6, solEl: 7, sagOmuz: 8, sagDirsek: 9, sagEl: 10,
  solUyluk: 11, solDiz: 12, solAyak: 13, sagUyluk: 14, sagDiz: 15, sagAyak: 16, kapak: 17, sac: 18, ceketSol: 19, ceketSag: 20 };
const Y = { kok: 0.985, bel: 1.105, gogus: 1.32, boyun: 1.51, bas: 1.585 }; // bağlama pozunda dünya yükseklikleri
const OMUZ_X = 0.178, OMUZ_Y = 1.445, KALCA_X = 0.094, KALCA_Y = 0.92;
const L_UST_KOL = 0.272, L_ON_KOL = 0.25, L_UYLUK = 0.425, L_BALDIR = 0.415;
const GOZ = { x: 0.0345, y: 1.673, z: 0.0735, r: 0.0195 };
const BAS_OLCEK = 1.18, PV = [0, 1.60, 0.012], BAS_KALDIR = 0.012; // yarı stilize iri baş, belirgin boyun

const _c = new THREE.Color();
const lerpRenk = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const rgb = (hex, ton = 1) => { _c.set(hex); return [Math.min(1, _c.r * ton), Math.min(1, _c.g * ton), Math.min(1, _c.b * ton)]; };
const lerp = (a, b, t) => a + (b - a) * t;
const sat = (x) => Math.max(0, Math.min(1, x));
const yumusak = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (i, j = 0) => { let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(j + 0x165667b1, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

// ---------------- ağırlıklar ----------------
const GOVDE_SEVIYE = [[0.93, B.kok], [1.105, B.bel], [1.30, B.gogus], [1.50, B.boyun], [1.585, B.bas]];
function govdeK(y) {
  const L = GOVDE_SEVIYE;
  if (y <= L[0][0]) return [[L[0][1], 1]];
  for (let i = 0; i < L.length - 1; i++) {
    if (y <= L[i + 1][0]) { const t = (y - L[i][0]) / (L[i + 1][0] - L[i][0]); return [[L[i][1], 1 - t], [L[i + 1][1], t]]; }
  }
  return [[L[L.length - 1][1], 1]];
}
function kolK(y, s) { // bağlama pozunda kol dikey: omuz 1,445 → dirsek 1,173 → bilek 0,923
  const om = s > 0 ? B.solOmuz : B.sagOmuz, di = s > 0 ? B.solDirsek : B.sagDirsek, el = s > 0 ? B.solEl : B.sagEl;
  if (y >= 1.47) return [[B.gogus, 1]];
  if (y >= 1.39) { const t = (y - 1.39) / 0.08; return [[om, 1 - t * 0.7], [B.gogus, t * 0.7]]; }
  if (y >= 1.21) return [[om, 1]];
  if (y >= 1.135) { const t = (y - 1.135) / 0.075; return [[om, t], [di, 1 - t]]; }
  if (y >= 0.95) return [[di, 1]];
  if (y >= 0.905) { const t = (y - 0.905) / 0.045; return [[di, t], [el, 1 - t]]; }
  return [[el, 1]];
}
function bacakK(y, s) { // kalça 0,92 → diz 0,495 → bilek 0,08
  const uy = s > 0 ? B.solUyluk : B.sagUyluk, di = s > 0 ? B.solDiz : B.sagDiz, ay = s > 0 ? B.solAyak : B.sagAyak;
  if (y >= 0.95) return [[B.kok, 1]];
  if (y >= 0.86) { const t = (y - 0.86) / 0.09; return [[uy, 1 - t], [B.kok, t]]; }
  if (y >= 0.54) return [[uy, 1]];
  if (y >= 0.45) { const t = (y - 0.45) / 0.09; return [[uy, t], [di, 1 - t]]; }
  if (y >= 0.125) return [[di, 1]];
  if (y >= 0.085) { const t = (y - 0.085) / 0.04; return [[di, t], [ay, 1 - t]]; }
  return [[ay, 1]];
}

// ---------------- geometri kurucu (köşe: konum, renk, desen, pürüzlülük/metal, 4 kemik) ----------------
class Kurucu {
  constructor() { this.P = []; this.C = []; this.D = []; this.M = []; this.SI = []; this.SW = []; this.I = []; this.n = 0; }
  kose(x, y, z, st, kemik) {
    const k = kemik ?? st.k;
    const c = st.rgb ?? rgb(st.renk ?? '#ff00ff', st.ton ?? 1);
    this.P.push(x, y, z); this.C.push(c[0], c[1], c[2]);
    this.D.push(st.d ?? D_DUZ, st.dp ?? 1); this.M.push(st.pur ?? 0.8, st.met ?? 0);
    let top = 0; for (const [, w] of k ?? []) top += w; top = top || 1;
    for (let i = 0; i < 4; i++) { this.SI.push(k?.[i]?.[0] ?? 0); this.SW.push((k?.[i]?.[1] ?? 0) / top); }
    return this.n++;
  }
  // satırlar: [[{p:[x,y,z], st, k}...], ...] → ızgara (u yönü açıyla artar, satırlar yukarı: dışa bakan yüz)
  izgara(satirlar, kapali = false, ters = false) {
    const idx = satirlar.map((s) => s.map((v) => this.kose(v.p[0], v.p[1], v.p[2], v.st, v.k)));
    for (let j = 0; j < idx.length - 1; j++) {
      const A = idx[j], Bb = idx[j + 1], n = Math.min(A.length, Bb.length);
      for (let i = 0; i < (kapali ? n : n - 1); i++) {
        const i1 = (i + 1) % n;
        if (ters) this.I.push(A[i], Bb[i1], Bb[i], A[i], A[i1], Bb[i1]);
        else this.I.push(A[i], Bb[i], Bb[i1], A[i], Bb[i1], A[i1]);
      }
    }
    return idx;
  }
  // halkalar: { y, rx, rz, ox, oz, onDuz, arkaDuz, st, k?, bosluk (ön açıklık yarı açısı), kalin } — dikey loft
  loft(halkalar, seg, kapakAlt = false, kapakUst = false) {
    if (halkalar.length > 1 && halkalar[0].y > halkalar[halkalar.length - 1].y) { halkalar = [...halkalar].reverse(); [kapakAlt, kapakUst] = [kapakUst, kapakAlt]; }
    const satirlar = [];
    for (const h of halkalar) {
      const k = h.k ?? h.kf?.(h.y) ?? [[B.kok, 1]];
      const row = [];
      const nokta = (a, olcek = 1) => {
        if (h.rf) olcek *= h.rf(a);
        const ca = Math.cos(a), sa = Math.sin(a);
        let px = ca * h.rx * olcek, pz = sa * h.rz * olcek;
        if (sa > 0 && h.onDuz) pz *= h.onDuz;
        if (sa < 0 && h.arkaDuz) pz *= h.arkaDuz;
        const st = h.stf ? h.stf(a) : h.st;
        return { p: [(h.ox ?? 0) + px, h.y, (h.oz ?? 0) + pz], st, k: st.k ?? k };
      };
      if (h.bosluk) { // ön açık kalın kabuk: dış yay (artan açı) + iç yay (azalan)
        const a0 = Math.PI / 2 + h.bosluk, a1 = Math.PI / 2 + Math.PI * 2 - h.bosluk, ic = 1 - (h.kalin ?? 0.01) / Math.max(h.rx, h.rz);
        for (let i = 0; i <= seg; i++) row.push(nokta(a0 + ((a1 - a0) * i) / seg));
        for (let i = seg; i >= 0; i--) row.push(nokta(a0 + ((a1 - a0) * i) / seg, ic));
      } else for (let i = 0; i < seg; i++) row.push(nokta((i / seg) * Math.PI * 2));
      satirlar.push(row);
    }
    const idx = this.izgara(satirlar, true);
    const kapak = (j, alt) => {
      const h = halkalar[j], st = h.st, k = h.k ?? h.kf?.(h.y) ?? [[B.kok, 1]];
      const m = this.kose(h.ox ?? 0, h.y, h.oz ?? 0, st, st.k ?? k), R = idx[j], n = R.length;
      for (let i = 0; i < n; i++) { const i1 = (i + 1) % n; if (alt) this.I.push(m, R[i], R[i1]); else this.I.push(m, R[i1], R[i]); }
    };
    if (kapakAlt) kapak(0, true);
    if (kapakUst) kapak(halkalar.length - 1, false);
  }
  elipsoid(c, r, segU, segV, st, k, rot = null, faz = [0, Math.PI]) {
    const m = rot ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])) : null, v = new THREE.Vector3();
    const satirlar = [];
    for (let iv = 0; iv <= segV; iv++) {
      const phi = faz[0] + ((faz[1] - faz[0]) * iv) / segV, sp = Math.sin(phi), cp = Math.cos(phi);
      const row = [];
      for (let iu = 0; iu < segU; iu++) {
        const th = (iu / segU) * Math.PI * 2;
        v.set(Math.cos(th) * sp * r[0], -cp * r[1], Math.sin(th) * sp * r[2]);
        if (m) v.applyMatrix4(m);
        row.push({ p: [c[0] + v.x, c[1] + v.y, c[2] + v.z], st, k });
      }
      satirlar.push(row);
    }
    this.izgara(satirlar, true);
  }
  disk(c, n, r, halka, seg, st, k, kubbe = 0) { // n yönüne bakan yuvarlak disk (hafif kubbe); dp: 0 merkez → 1 kenar
    const N = new THREE.Vector3(...n).normalize(), U = new THREE.Vector3(0, 1, 0).cross(N).normalize(), V = new THREE.Vector3().crossVectors(N, U);
    const satirlar = [];
    for (let j = 0; j <= halka; j++) {
      const t = j / halka, rr = r * Math.max(0.02, t), dz = kubbe * (1 - t * t), row = [];
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        row.push({ p: [c[0] + (U.x * ca + V.x * sa) * rr + N.x * dz, c[1] + (U.y * ca + V.y * sa) * rr + N.y * dz, c[2] + (U.z * ca + V.z * sa) * rr + N.z * dz], st: { ...st, dp: t }, k });
      }
      satirlar.push(row);
    }
    this.izgara(satirlar, true, false);
  }
  kutu(c, s, st, k, rot = null) {
    const m = rot ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])) : null, v = new THREE.Vector3();
    const [hx, hy, hz] = [s[0] / 2, s[1] / 2, s[2] / 2];
    const yuz = [[[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]], [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]],
      [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]], [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]],
      [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]], [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]]];
    for (const f of yuz) {
      const b = this.n;
      for (const q of f) { v.set(q[0], q[1], q[2]); if (m) v.applyMatrix4(m); this.kose(c[0] + v.x, c[1] + v.y, c[2] + v.z, st, k); }
      this.I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  // yol boyunca tüp: noktalar [{p, r, ry?, st?}], kesit elips (r yanal, ry dik), uçları sivri/kapalı
  tup(noktalar, seg, st, k, { kapakBas = true, kapakSon = true, yukari = [0, 1, 0] } = {}) {
    const P = noktalar.map((n) => new THREE.Vector3(...n.p)), N = P.length;
    const satirlar = [], up = new THREE.Vector3(...yukari), T = new THREE.Vector3(), X = new THREE.Vector3(), Yv = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      T.copy(P[Math.min(N - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize();
      X.crossVectors(T, up); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); X.normalize();
      Yv.crossVectors(X, T).normalize();
      const n = noktalar[i], r = n.r, ry = n.ry ?? r, row = [];
      for (let j = 0; j < seg; j++) {
        const a = (j / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        row.push({ p: [P[i].x + X.x * ca * r + Yv.x * sa * ry, P[i].y + X.y * ca * r + Yv.y * sa * ry, P[i].z + X.z * ca * r + Yv.z * sa * ry], st: n.st ?? st, k: n.k ?? k });
      }
      satirlar.push(row);
    }
    const idx = this.izgara(satirlar, true, false);
    const kap = (i, bas) => {
      const n = noktalar[i], m = this.kose(P[i].x, P[i].y, P[i].z, n.st ?? st, n.k ?? k), R = idx[i];
      for (let j = 0; j < seg; j++) { const j1 = (j + 1) % seg; if (bas) this.I.push(m, R[j], R[j1]); else this.I.push(m, R[j1], R[j]); }
    };
    if (kapakBas) kap(0, true);
    if (kapakSon) kap(N - 1, false);
  }
  bitir() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setAttribute('aDesen', new THREE.Float32BufferAttribute(this.D, 2));
    g.setAttribute('aPM', new THREE.Float32BufferAttribute(this.M, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.SI, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.SW, 4));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.I, 1) : new THREE.Uint16BufferAttribute(this.I, 1));
    g.computeVertexNormals();
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.5);
    return g;
  }
}

// ---------------- malzemeler (paylaşımlı; tek derleme) ----------------
const GLSL_ORTAK = `
  float oH(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float oN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(oH(i), oH(i + vec3(1,0,0)), f.x), mix(oH(i + vec3(0,1,0)), oH(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(oH(i + vec3(0,0,1)), oH(i + vec3(1,0,1)), f.x), mix(oH(i + vec3(0,1,1)), oH(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
function malzemeKur(tur, mobil) {
  const fiz = tur === 'deri' && !mobil;
  const m = fiz
    ? new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, metalness: 0, clearcoat: 0.32, clearcoatRoughness: 0.42 })
    : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aDesen;\nattribute vec2 aPM;\nvarying vec2 vDesen;\nvarying vec2 vPM;\nvarying vec3 vKP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vDesen = aDesen; vPM = aPM; vKP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vDesen;\nvarying vec2 vPM;\nvarying vec3 vKP;\n${GLSL_ORTAK}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dId = floor(vDesen.x + 0.5), dP = vDesen.y;
        float pEk = 0.0, mEk = 0.0;
        ${tur === 'deri' ? `
        { // deri: ince gren, geniş kırışık ve hafif parlak aşınma
          float g = oN(vKP * 620.0), g2 = oN(vKP * 150.0), kr = oN(vec3(vKP.x * 22.0, vKP.y * 55.0, vKP.z * 22.0));
          diffuseColor.rgb *= 0.90 + 0.10 * g + 0.10 * g2;
          diffuseColor.rgb *= mix(0.82, 1.08, smoothstep(0.25, 0.75, kr));
          pEk = (g - 0.5) * 0.14 - smoothstep(0.62, 0.9, kr) * 0.10;
        }` : ''}
        ${tur === 'kot' ? `
        { // kot: çapraz dimi, atkı benekleri, dokuma çizgileri ve yıkanmış lekeler
          float u = atan(vKP.x - sign(vKP.x) * 0.094, vKP.z) * 0.085;
          float d = fract((u + vKP.y) * 520.0);
          float dimi = smoothstep(0.15, 0.5, abs(d - 0.5));
          float benek = oN(vKP * vec3(900.0, 140.0, 900.0));
          float leke = oN(vKP * vec3(18.0, 7.0, 18.0));
          diffuseColor.rgb *= 0.84 + 0.18 * dimi;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.35 + 0.02, smoothstep(0.8, 0.99, benek) * 0.35);
          diffuseColor.rgb *= 0.92 + 0.14 * leke;
        }` : ''}
        ${tur === 'genel' ? `
        if (dId > 5.5 && dId < 6.5) { // deri (telefonda tek ağ)
          float g = oN(vKP * 620.0), kr = oN(vec3(vKP.x * 22.0, vKP.y * 55.0, vKP.z * 22.0));
          diffuseColor.rgb *= (0.92 + 0.12 * g) * mix(0.84, 1.06, smoothstep(0.25, 0.75, kr));
        } else if (dId > 6.5 && dId < 7.5) { // kot (telefonda tek ağ)
          float u = atan(vKP.x - sign(vKP.x) * 0.094, vKP.z) * 0.085;
          float dimi = smoothstep(0.15, 0.5, abs(fract((u + vKP.y) * 520.0) - 0.5));
          diffuseColor.rgb *= (0.86 + 0.16 * dimi) * (0.92 + 0.14 * oN(vKP * vec3(18.0, 7.0, 18.0)));
        }` : ''}
        if (dId > 0.5 && dId < 1.5) { // sakal: kıl uçları (ten ile koyu kıl karışımı)
          float kil = oN(vKP * 1900.0), yog = dP;
          diffuseColor.rgb = mix(vec3(0.84, 0.60, 0.46) * diffuseColor.rgb * 1.9, diffuseColor.rgb, smoothstep(0.62 - yog * 0.45, 0.78 - yog * 0.4, kil + yog * 0.25));
          pEk = 0.08;
        } else if (dId > 1.5 && dId < 2.5) { // saç telleri
          float tel = oN(vec3(vKP.x * 420.0, vKP.y * 70.0, vKP.z * 420.0));
          diffuseColor.rgb *= 0.75 + 0.45 * tel;
          pEk = -0.12 * tel;
        } else if (dId > 2.5 && dId < 3.5) { // tişört örgüsü
          float o = oN(vKP * 1400.0);
          diffuseColor.rgb *= 0.92 + 0.12 * o;
        } else if (dId > 3.5 && dId < 4.5) { // ayakkabı süet / kanvas
          float o = oN(vKP * 900.0), o2 = oN(vKP * 120.0);
          diffuseColor.rgb *= 0.86 + 0.12 * o + 0.08 * o2;
        } else if (dId > 4.5 && dId < 5.5) { // fermuar dişleri
          float t = fract(vKP.y * 260.0 + vKP.z * 30.0);
          diffuseColor.rgb *= mix(0.55, 1.15, smoothstep(0.2, 0.45, t) * (1.0 - smoothstep(0.65, 0.9, t)));
        } else if (dId > 8.5 && dId < 9.5) { // yüz: gözenek + kısa sakal kılları (dP: yoğunluk)
          float o = oN(vKP * 1100.0), kil = oN(vKP * vec3(1800.0, 900.0, 1800.0)), kil2 = oN(vKP * 260.0);
          diffuseColor.rgb *= 0.97 + 0.04 * o;
          float yog = smoothstep(0.08, 0.6, clamp(dP, 0.0, 1.0));
          // tasarım koordinatı (baş 1,12 ölçekli; pivot y 1,60)
          vec2 q = vec2(vKP.x / ${BAS_OLCEK.toFixed(3)}, (vKP.y - ${BAS_KALDIR.toFixed(3)} - 1.60) / ${BAS_OLCEK.toFixed(3)} + 1.60);
          float onYuz = step(0.06, vKP.z), ax = abs(q.x);
          float gul = 0.0056 * min(1.0, pow(q.x / 0.023, 2.0));
          float ustD = clamp(1.0 - abs(q.y - (1.6030 + gul * 0.6)) / 0.0028, 0.0, 1.0) * clamp((0.0225 - ax) / 0.005, 0.0, 1.0);
          float altD = clamp(1.0 - abs(q.y - 1.5920) / 0.0038, 0.0, 1.0) * clamp((0.0175 - ax) / 0.006, 0.0, 1.0);
          float cizgi = clamp(1.0 - abs(q.y - (1.5985 + gul)) / 0.0009, 0.0, 1.0) * clamp((0.0235 - ax) / 0.003, 0.0, 1.0);
          float e = length(vec2(q.x / 0.0218, (q.y - 1.5978) / 0.0066));
          yog *= mix(1.0, smoothstep(0.92, 1.12, e), onYuz);
          float biyik = onYuz * smoothstep(0.0330, 0.0265, ax) * smoothstep(1.6076, 1.6090, q.y) * smoothstep(1.6152, 1.6132, q.y + ax * ax * 2.5);
          float kose = onYuz * smoothstep(0.0215, 0.0255, ax) * smoothstep(0.0335, 0.0295, ax) * smoothstep(1.5870, 1.5920, q.y) * smoothstep(1.6100, 1.6060, q.y);
          yog = max(yog, max(biyik * 0.88, kose * 0.6));
          float dud = smoothstep(0.0, 0.7, max(ustD, altD)) * onYuz;
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.42, 0.20, 0.16), vec3(0.47, 0.24, 0.19), altD), dud * 0.82);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.11, 0.09), smoothstep(0.0, 0.75, cizgi) * onYuz);
          vec3 sakalR = vec3(0.034, 0.025, 0.020) * (0.78 + 0.22 * kil + 0.45 * kil2);
          diffuseColor.rgb = mix(diffuseColor.rgb, sakalR, yog * (0.86 + 0.14 * kil));
          pEk = yog * 0.3 - max(ustD, altD) * 0.15;
        } else if (dId > 9.5 && dId < 10.5) { // iris: koyu dış halka, ışınsal lifler
          float lif = oN(vKP * 2600.0);
          diffuseColor.rgb *= mix(1.18, 0.42, smoothstep(0.68, 1.0, dP));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35, 1.2, 0.95), smoothstep(0.62, 0.40, dP));
          diffuseColor.rgb *= 0.82 + 0.34 * lif;
        } else if (dId > 7.5 && dId < 8.5) { // ten: hafif gözenek ve renk oynaması
          float o = oN(vKP * 1100.0), o2 = oN(vKP * 60.0);
          diffuseColor.rgb *= 0.97 + 0.04 * o;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.04, 0.96, 0.95), o2 * 0.5);
        }
        float _pur = clamp(vPM.x + pEk, 0.04, 1.0), _met = clamp(vPM.y + mEk, 0.0, 1.0);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = _pur;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = _met;');
  };
  m.customProgramCacheKey = () => 'oyuncu-' + tur + (fiz ? '-f' : '') + '-v2';
  return m;
}
const _malzeme = {};
const malzemeAl = (tur, mobil) => (_malzeme[tur + mobil] ??= malzemeKur(tur, mobil));

// ---------------- baş yüzeyi (yüz, saç, sakal ve kaşlar bu yüzeye oturur) ----------------
// halka: [y, rx, rz, oz, onDuz]
const KAFA = [
  [1.546, 0.018, 0.022, 0.060, 1], [1.556, 0.036, 0.042, 0.052, 1], [1.572, 0.054, 0.062, 0.038, 0.95], [1.592, 0.070, 0.079, 0.022, 0.92],
  [1.612, 0.077, 0.089, 0.012, 0.91], [1.638, 0.082, 0.097, 0.006, 0.90], [1.664, 0.086, 0.101, 0.002, 0.90], [1.690, 0.088, 0.104, -0.001, 0.91],
  [1.718, 0.087, 0.104, -0.004, 0.93], [1.744, 0.082, 0.099, -0.007, 0.95], [1.766, 0.072, 0.088, -0.010, 0.97], [1.784, 0.054, 0.068, -0.012, 1],
  [1.796, 0.032, 0.042, -0.013, 1], [1.802, 0.008, 0.012, -0.013, 1],
];
function kafaHalka(y) {
  const K = KAFA;
  if (y <= K[0][0]) return K[0];
  for (let i = 0; i < K.length - 1; i++) if (y <= K[i + 1][0]) { const t = (y - K[i][0]) / (K[i + 1][0] - K[i][0]); return K[i].map((v, j) => lerp(v, K[i + 1][j], t)); }
  return K[K.length - 1];
}
function kafaNokta(a, y, ofset = 0) { // a: 0 sol (+X), π/2 ön (+Z), π sağ, 3π/2 arka
  const h = kafaHalka(y), ca = Math.cos(a), sa = Math.sin(a);
  let pz = sa * h[2]; if (sa > 0) pz *= h[4];
  const p = [ca * h[1], y, pz + h[3]];
  if (ofset) { // normal: komşu noktalardan
    const e = 0.004, A = kafaNokta(a + 0.03, y), C = kafaNokta(a, y + e), D2 = kafaNokta(a, y - e);
    const tu = [A[0] - p[0], 0, A[2] - p[2]], tv = [C[0] - D2[0], C[1] - D2[1], C[2] - D2[2]];
    let n = [tv[1] * tu[2] - tv[2] * tu[1], tv[2] * tu[0] - tv[0] * tu[2], tv[0] * tu[1] - tv[1] * tu[0]];
    const L = Math.hypot(...n) || 1; n = n.map((v) => v / L);
    if (n[0] * ca + n[2] * sa < 0) n = n.map((v) => -v);
    return [p[0] + n[0] * ofset, p[1] + n[1] * ofset, p[2] + n[2] * ofset];
  }
  return p;
}
// x konumundaki ön yüz noktası (yüz önünde, verilen yükseklikte)
function yuzNokta(x, y, ofset = 0) {
  const h = kafaHalka(y);
  return kafaNokta(Math.PI / 2 - Math.asin(Math.max(-0.999, Math.min(0.999, x / h[1]))), y, ofset);
}

// saç çizgisi yüksekliği (açıya göre): favoriler sakala bağlanır, ense alçak, alında hafif M
const SAC_CIZGI = [[0, 1.700], [16, 1.652], [30, 1.662], [52, 1.730], [74, 1.742], [90, 1.740], [106, 1.742], [128, 1.730], [150, 1.662], [164, 1.652], [180, 1.700], [225, 1.628], [270, 1.598], [315, 1.628], [360, 1.700]];
function sacCizgi(a) {
  let d = ((a * 180) / Math.PI) % 360; if (d < 0) d += 360;
  for (let i = 0; i < SAC_CIZGI.length - 1; i++) if (d <= SAC_CIZGI[i + 1][0]) { const [d0, y0] = SAC_CIZGI[i], [d1, y1] = SAC_CIZGI[i + 1]; const t = (d - d0) / (d1 - d0); return lerp(y0, y1, t * t * (3 - 2 * t)); }
  return 1.7;
}

// ================================================================================================
export function oyuncuKarakteriOlustur(secenek = {}) {
  const mobil = !!(secenek?.mobil ?? AYAR.mobil);
  const seg = { kafa: mobil ? 16 : 30, govde: mobil ? 10 : 22, kol: mobil ? 7 : 12, bacak: mobil ? 8 : 14, kucuk: mobil ? 5 : 9 };
  const G = new Kurucu(), Dr = mobil ? G : new Kurucu(), K = mobil ? G : new Kurucu(); // genel, deri, kot (telefonda tek ağ: 1 çizim)
  const st = (renk, d = D_DUZ, pur = 0.8, met = 0, ek = {}) => ({ renk, d, pur, met, ...ek });
  const BAS = [[B.bas, 1]];

  // ---------------- BAŞ: tek pürüzsüz yüz yüzeyi (burun, göz çukuru, elmacık, dudak, çene şekillendirilmiş;
  //                  dudak rengi ve sakal yoğunluğu aynı yüzeyde, sakal kılları gölgelendiricide) ----------------
  const yuzSt = (x, y, a) => {
    const on = Math.sin(a), ax = Math.abs(x);
    // dudaklar
    const gul = 0.0042 * Math.min(1, (x / 0.025) ** 2);
    const ustD = sat(1 - Math.abs(y - (1.6035 + gul * 0.6)) / 0.0042) * sat((0.0255 - ax) / 0.004);
    const altD = sat(1 - Math.abs(y - 1.5915) / 0.0052) * sat((0.0215 - ax) / 0.005);
    const dudak = Math.max(ustD, altD) * (on > 0.6 ? 1 : 0);
    // sakal yoğunluğu: favoriden ağız köşesine inen üst sınır, çene, bıyık; dudak ve boyun hariç
    const arka = on < -0.2;
    // sakal: favoriden çene hattını izler; yanakta elmacığın altından ince başlar, çene hattında dolgun
    const ustSinir = on < 0.25 ? 1.652 : lerp(1.648, 1.611, sat((on - 0.25) / 0.6));
    const ince = sat((ustSinir - y) / 0.016);
    let sk = arka ? 0 : ince * (0.5 + 0.5 * sat((ustSinir - 0.022 - y) / 0.02)) * sat((y - (1.547 + (1 - Math.max(0, on)) * 0.016)) / 0.009);
    if (on > 0.75 && y < 1.586) sk = Math.max(sk, 0.92 * sat((y - 1.549) / 0.008)); // çene dolgun
    void dudak;
    const gs = (cx, cy, sx, sy) => Math.exp(-(((ax - cx) / sx) ** 2) - (((y - cy) / sy) ** 2));
    let renk = lerpRenk(RENK.ten, '#c2715a', gs(0.046, 1.636, 0.016, 0.011) * 0.35 * Math.max(0, on)); // yanakta hafif kızarıklık
    renk = lerpRenk(renk, RENK.tenKoyu, gs(0.034, 1.6605, 0.015, 0.0035) * 0.35 * Math.max(0, on)); // göz altı gölgesi
    renk = lerpRenk(renk, '#6d3f2e', gs(0.0105, 1.6185, 0.0045, 0.0028) * 0.8 * Math.max(0, on)); // burun delikleri
    return { rgb: rgb(renk, 1 - 0.03 * sat((1.6 - y) / 0.04)), d: D_YUZ, dp: Math.max(0, sk), pur: 0.6, met: 0 };
  };
  const yuzOfset = (x, y) => {
    const g = (cx, cy, sx, sy, A) => A * Math.exp(-(((x - cx) / sx) ** 2) - (((y - cy) / sy) ** 2));
    let d = 0;
    d += g(0, 1.661, 0.0066, 0.016, 0.009) + g(0, 1.643, 0.0084, 0.011, 0.016) + g(0, 1.629, 0.0106, 0.0080, 0.020) + g(0, 1.6185, 0.0095, 0.0038, 0.008); // burun kemeri, uç
    d += g(0.0142, 1.6215, 0.0064, 0.0057, 0.0105) + g(-0.0142, 1.6215, 0.0064, 0.0057, 0.0105) - g(0.0195, 1.625, 0.004, 0.008, 0.002) - g(-0.0195, 1.625, 0.004, 0.008, 0.002); // kanatlar ve kıvrımı
    d += g(0.0345, 1.673, 0.019, 0.0115, -0.0105) + g(-0.0345, 1.673, 0.019, 0.0115, -0.0105); // göz çukurları
    d += g(0.034, 1.697, 0.022, 0.0055, 0.004) + g(-0.034, 1.697, 0.022, 0.0055, 0.004) + g(0, 1.689, 0.012, 0.008, 0.003); // kaş kemeri, alın
    d += g(0.051, 1.646, 0.020, 0.014, 0.0055) + g(-0.051, 1.646, 0.020, 0.014, 0.0055); // elmacık
    d += g(0.036, 1.621, 0.013, 0.0095, 0.0035) + g(-0.036, 1.621, 0.013, 0.0095, 0.0035); // gülümseyen yanak
    const gul = 0.0056 * Math.min(1, (x / 0.023) ** 2);
    d += g(0, 1.6045, 0.020, 0.0042, 0.0042) + g(0, 1.6075, 0.004, 0.004, 0.0012); // üst dudak, filtrum
    d -= 0.0036 * Math.exp(-(((y - (1.5985 + gul)) / 0.0015) ** 2)) * sat((0.025 - Math.abs(x)) / 0.004); // ağız çizgisi
    d += g(0, 1.5915, 0.017, 0.0048, 0.0048); // alt dudak
    d += g(0, 1.5615, 0.019, 0.012, 0.0066) - g(0, 1.580, 0.016, 0.004, 0.0018); // çene, çene çukuru
    return d;
  };
  const yuzNoktasi = (a, y) => { // şekillendirilmiş yüz yüzeyi
    const p = kafaNokta(a, y), on = yumusak(0.12, 0.62, Math.sin(a)), d = yuzOfset(p[0], y) * on;
    return [p[0] + Math.cos(a) * d, y, p[2] + Math.sin(a) * d];
  };
  const xdenA = (x, y) => Math.PI / 2 - Math.asin(Math.max(-0.999, Math.min(0.999, x / kafaHalka(y)[1])));
  const yuzNoktasiX = (x, y, ofset = 0) => { const a = xdenA(x, y), p = yuzNoktasi(a, y); return [p[0] + Math.cos(a) * ofset * 0.4, p[1], p[2] + Math.sin(a) * ofset]; };
  {
    const NA = mobil ? 24 : 46, NY = mobil ? 18 : 38, satir = [];
    for (let j = 0; j <= NY; j++) {
      const v = j / NY, y = 1.546 + 0.256 * (v + 0.1 * Math.sin(2 * Math.PI * v)); // yüz bölgesinde sık
      const row = [];
      for (let i = 0; i < NA; i++) {
        const t = (i / NA) * 2 - 1, a = Math.PI / 2 + Math.PI * (0.55 * t + 0.45 * t * t * t); // önde sık
        row.push({ p: yuzNoktasi(a, y), st: yuzSt(kafaNokta(a, y)[0], y, a), k: BAS });
      }
      satir.push(row);
    }
    const idx = G.izgara(satir, true);
    for (const [j, alt] of [[0, true], [idx.length - 1, false]]) {
      const R0 = idx[j], y = j ? 1.802 : 1.546, m = G.kose(0, y, kafaHalka(y)[3], { rgb: rgb(RENK.ten), d: D_YUZ, dp: 0, pur: 0.6 }, BAS);
      for (let i = 0; i < R0.length; i++) { const i1 = (i + 1) % R0.length; if (alt) G.I.push(m, R0[i], R0[i1]); else G.I.push(m, R0[i1], R0[i]); }
    }
  }
  const tenSt = st(RENK.ten, D_TEN, 0.6);
  // boyun
  G.loft([
    { y: 1.455, rx: 0.058, rz: 0.056, oz: 0.004, st: tenSt, k: [[B.gogus, 0.6], [B.boyun, 0.4]] },
    { y: 1.51, rx: 0.055, rz: 0.055, oz: 0.008, st: tenSt, k: [[B.boyun, 1]] },
    { y: 1.565, rx: 0.052, rz: 0.056, oz: 0.002, st: tenSt, k: [[B.boyun, 0.3], [B.bas, 0.7]] },
  ], seg.kucuk + 4);
  // kulaklar
  for (const s of [1, -1]) {
    G.elipsoid([s * 0.087, 1.664, -0.006], [0.011, 0.026, 0.018], seg.kucuk + 2, 6, st(RENK.ten, D_TEN, 0.6, 0, { ton: 0.98 }), BAS, [0, 0, s * 0.2]);
    if (!mobil) G.elipsoid([s * 0.093, 1.662, -0.004], [0.004, 0.016, 0.010], 6, 3, st(RENK.tenKoyu, D_TEN, 0.7), BAS, [0, 0, s * 0.2]);
  }
  // gözler: göz çukuruna oturan göz akı, iri iris, bebek, parıltı; üst kapak (kırpma kemiği), kirpik çizgisi, kaşlar
  const GZ = {}; // gerçek göz merkezi (yüzeyden hesaplanır)
  for (const s of [1, -1]) {
    const gx = s * GOZ.x, yuzey = yuzNoktasiX(gx, GOZ.y);
    const gz = yuzey[2] + 0.0085 - GOZ.r;
    GZ.z = gz;
    const yon = new THREE.Vector3(s * 0.10, 0.01, 1).normalize();
    G.elipsoid([gx, GOZ.y, gz], [GOZ.r, GOZ.r, GOZ.r], mobil ? 10 : 22, mobil ? 6 : 12, st(RENK.gozAk, D_DUZ, 0.15), BAS);
    const ic = (d) => [gx + yon.x * d, GOZ.y + yon.y * d, gz + yon.z * d];
    const rot = [-Math.asin(yon.y), Math.atan2(yon.x, yon.z), 0];
    void rot;
    G.disk(ic(GOZ.r - 0.0010), [yon.x, yon.y, yon.z], 0.0112, mobil ? 2 : 4, mobil ? 12 : 28, st(RENK.iris, D_IRIS, 0.1), BAS, 0.0012);
    G.disk(ic(GOZ.r + 0.0004), [yon.x, yon.y, yon.z], 0.0050, 1, mobil ? 10 : 20, st(RENK.bebek, D_DUZ, 0.06), BAS, 0.0003);
    G.elipsoid([gx + yon.x * GOZ.r - s * 0.0034, GOZ.y + 0.0043, gz + GOZ.r * 0.985], [0.0017, 0.0017, 0.0009], 5, 3, st(RENK.parilti, D_DUZ, 0.05, 0, { ton: 1.5 }), BAS);
    const kapak = [[B.kapak, 1]], r = GOZ.r + 0.0015;
    G.elipsoid([gx, GOZ.y, gz], [r, r, r], seg.kucuk + 6, 6, st(RENK.ten, D_TEN, 0.55, 0, { ton: 0.97 }), kapak, [0.16, 0, 0], [Math.PI - 1.0, Math.PI]);
    const kirpik = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, u = Math.cos(Math.PI * (1 - t)) * 0.97, kenar = 1.02 - 0.30 + 0.30 * Math.sin(0.30); // kapak kenarı
      const aci = Math.PI - 1.02 + 0.30, yy = Math.cos(aci) * -1; void kenar; void yy;
      const ex = u * r, eyy = Math.sqrt(Math.max(0, 1 - u * u)) * r;
      // kapak kenarı: kapak kubbesinin alt çemberi (eğik)
      const cy = Math.cos(1.0) * r, cz0 = Math.sqrt(Math.max(0, r * r - cy * cy - ex * ex));
      const yk = cy * Math.cos(0.16) - cz0 * Math.sin(0.16), zk = cy * Math.sin(0.16) + cz0 * Math.cos(0.16);
      kirpik.push({ p: [gx + ex, GOZ.y + yk * 0.98 - 0.0004, gz + zk + 0.0007], r: 0.0027 * (0.5 + 0.5 * Math.sin(Math.PI * t)) + (s * u > 0.5 ? 0.0007 : 0), ry: 0.0013 });
    }
    G.tup(kirpik, 4, st(RENK.kirpik, D_DUZ, 0.6), kapak);
    const kas = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, x = s * lerp(0.011, 0.062, t), y = 1.6945 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.0060 - t * 0.0040 - (t < 0.12 ? 0.0010 : 0);
      kas.push({ p: yuzNoktasiX(x, y, 0.0018), r: lerp(0.0050, 0.0016, Math.pow(t, 1.6)), ry: lerp(0.0024, 0.0012, t) });
    }
    G.tup(kas, mobil ? 5 : 8, st(RENK.kas, D_SAC, 0.95), BAS, { yukari: [0, 0, 1] });
  }

  // ---------------- SAÇ: yanlar kısa ve kafaya yakın; önde yukarı-geriye taranmış, kümeli yuvarlak kütleli perçem (quiff) ----------------
  {
    const sacSt = (ton, pur = 0.58) => st(RENK.sac, D_SAC, pur, 0, { ton });
    const NU = mobil ? 22 : 64, NV = mobil ? 7 : 18, satir = [];
    for (let j = 0; j <= NV; j++) {
      const row = [];
      for (let i = 0; i < NU; i++) {
        const a = (i / NU) * Math.PI * 2, y0 = sacCizgi(a), v = j / NV;
        const y = lerp(y0, 1.801, v), on = Math.max(0, Math.sin(a));
        const tepe = yumusak(1.70, 1.78, y);
        const perc = Math.pow(on, 1.15) * yumusak(0.0, 0.22, v) * (1 - 0.55 * yumusak(0.35, 1.0, v)); // perçem kütlesi: alın üstünde
        const sirt = 0.5 + 0.5 * Math.cos(a * 21 + 1.8 * oN2(v * 4 + 1.3, a * 3)); // önden arkaya uzanan tutam sırtları
        const kume = 0.78 + 0.34 * sirt * Math.max(tepe, perc * 1.5);
        const kalin = (0.0026 + tepe * 0.013 + perc * 0.033) * kume;
        const kenarYum = Math.min(1, v * 6 + perc * 2);
        const sacK = tepe > 0.3 || perc > 0.2 ? [[B.bas, 0.6], [B.sac, 0.4]] : BAS;
        const q = kafaNokta(a, Math.min(y, 1.7995), kalin * kenarYum + 0.0012);
        row.push({ p: [q[0], q[1] + perc * 0.015, q[2] + perc * 0.006], st: sacSt(0.78 + 0.18 * tepe + 0.22 * sirt * (tepe + perc)), k: sacK });
      }
      satir.push(row);
    }
    G.izgara(satir, true);
    // perçemin ön kenarında yukarı-geriye kalkan yuvarlak kütleli, uçları hafif sivri tutamlar
    const N = mobil ? 4 : 9;
    for (let i = 0; i < N; i++) {
      const r3 = hash(i, 11), r4 = hash(i, 19);
      const a = Math.PI / 2 + ((i + 0.5) / N - 0.5) * 1.25 + (r3 - 0.5) * 0.08;
      const yk = sacCizgi(a) + 0.018 + r4 * 0.01;
      const kok = kafaNokta(a, yk, 0.024 * Math.pow(Math.max(0, Math.sin(a)), 1.15) + 0.006);
      kok[1] += 0.016; kok[2] += 0.004;
      const yonV = new THREE.Vector3(Math.cos(a) * 0.25 + (r3 - 0.5) * 0.25, 1, -0.30 - r4 * 0.25).normalize();
      const L = lerp(0.024, 0.036, r4), W = lerp(0.012, 0.017, r3);
      const pts = [], NS = mobil ? 3 : 5;
      for (let k = 0; k <= NS; k++) {
        const t = k / NS, kv = t * t * L * 0.45;
        pts.push({ p: [kok[0] + yonV.x * L * t, kok[1] + yonV.y * L * t - kv * 0.2, kok[2] + yonV.z * L * t - kv], r: W * Math.pow(1 - t, 0.55) + 0.0012, ry: W * 0.55 * Math.pow(1 - t, 0.6) + 0.001, st: sacSt(0.86 + 0.3 * t), k: [[B.bas, 0.5 - t * 0.3], [B.sac, 0.5 + t * 0.3]] });
      }
      G.tup(pts, mobil ? 4 : 7, null, null, { kapakSon: true, yukari: [Math.sin(a), 0, -Math.cos(a)] });
    }
  }

  // ---------------- TİŞÖRT (ceketin altında; önde görünür) ----------------
  const tsSt = st(RENK.tisort, D_ORGU, 0.92);
  G.loft([
    { y: 0.90, rx: 0.150, rz: 0.108, st: tsSt, kf: govdeK },
    { y: 1.00, rx: 0.148, rz: 0.104, st: tsSt, kf: govdeK },
    { y: 1.12, rx: 0.150, rz: 0.106, oz: 0.004, st: tsSt, kf: govdeK },
    { y: 1.25, rx: 0.165, rz: 0.118, oz: 0.008, st: tsSt, kf: govdeK },
    { y: 1.36, rx: 0.168, rz: 0.115, oz: 0.008, st: tsSt, kf: govdeK },
    { y: 1.44, rx: 0.120, rz: 0.090, oz: 0.008, st: tsSt, kf: govdeK },
    { y: 1.47, rx: 0.068, rz: 0.064, oz: 0.008, st: st(RENK.tisortYaka, D_ORGU, 0.9), kf: govdeK },
    { y: 1.482, rx: 0.060, rz: 0.058, oz: 0.008, st: st(RENK.tisortYaka, D_ORGU, 0.9), kf: govdeK },
  ], seg.govde, true, false);

  // ---------------- DERİ CEKET (ön açık kalın kabuk, dik yaka, kollar) ----------------
  const deriSt = (ton = 1, pur = 0.5) => st(RENK.deri, D_DERI, pur, 0, { ton });
  {
    // gövde: etek bandı → bel → göğüs → omuz → yaka; ön açıklık yukarıda daralır, yakada açılır
    const etekK = (s) => (y) => { // ön panel alt kısmı ceket kemiğine (ikincil hareket)
      const g = govdeK(y), w = yumusak(1.08, 0.88, y) * 0.55;
      return w > 0.01 ? [...g.map(([b, v]) => [b, v * (1 - w)]), [s > 0 ? B.ceketSol : B.ceketSag, w]] : g;
    };
    const H = [
      { y: 0.872, rx: 0.170, rz: 0.124, bosluk: 0.50, tonEk: 0.85 },
      { y: 0.904, rx: 0.172, rz: 0.126, bosluk: 0.49, tonEk: 0.85 },
      { y: 0.910, rx: 0.170, rz: 0.124, bosluk: 0.48 },
      { y: 0.99, rx: 0.160, rz: 0.118, bosluk: 0.43 },
      { y: 1.08, rx: 0.156, rz: 0.117, oz: 0.004, bosluk: 0.38 },
      { y: 1.18, rx: 0.166, rz: 0.126, oz: 0.008, bosluk: 0.34 },
      { y: 1.27, rx: 0.178, rz: 0.132, oz: 0.010, bosluk: 0.32 },
      { y: 1.35, rx: 0.186, rz: 0.128, oz: 0.010, bosluk: 0.32 },
      { y: 1.415, rx: 0.190, rz: 0.116, oz: 0.008, bosluk: 0.36 },
      { y: 1.445, rx: 0.162, rz: 0.106, oz: 0.008, bosluk: 0.39 },
      { y: 1.455, rx: 0.128, rz: 0.098, oz: 0.008, bosluk: 0.42 },
      { y: 1.478, rx: 0.080, rz: 0.076, oz: 0.006, bosluk: 0.55 },
      // dik yaka
      { y: 1.486, rx: 0.075, rz: 0.073, oz: 0.004, bosluk: 0.58 },
      { y: 1.535, rx: 0.071, rz: 0.069, oz: -0.002, bosluk: 0.62 },
      { y: 1.545, rx: 0.069, rz: 0.067, oz: -0.003, bosluk: 0.63, tonEk: 0.9 },
    ];
    const satir = [];
    const SEG = seg.govde;
    for (const h of H) {
      const row = [];
      const a0 = Math.PI / 2 + h.bosluk, a1 = Math.PI / 2 + Math.PI * 2 - h.bosluk, ic = 1 - 0.009 / h.rx;
      const nok = (a, olcek, onPanel) => {
        const ca = Math.cos(a), sa = Math.sin(a);
        const ox = 0, oz = h.oz ?? 0;
        // göğüste öne doğru dolgun, arkada düz
        const rz = h.rz * (sa > 0 ? 1.0 : 0.94);
        const p = [ox + ca * h.rx * olcek, h.y, oz + sa * rz * olcek];
        const s = ca > 0 ? 1 : -1;
        let ton = (h.tonEk ?? 1) * (0.94 + 0.12 * hash(Math.round(a * 40), Math.round(h.y * 60)));
        const k = h.y > 1.47 ? [[B.gogus, 0.65], [B.boyun, 0.35]] : onPanel ? etekK(s)(h.y) : govdeK(h.y);
        return { p, st: deriSt(ton), k };
      };
      for (let i = 0; i <= SEG; i++) { const a = a0 + ((a1 - a0) * i) / SEG; row.push(nok(a, 1, Math.sin(a) > 0.2)); }
      for (let i = SEG; i >= 0; i--) { const a = a0 + ((a1 - a0) * i) / SEG; row.push(nok(a, ic, Math.sin(a) > 0.2)); }
      satir.push(row);
    }
    Dr.izgara(satir, true);
    // fermuar dişleri (iki kenar) + çekece (altta, bir yanda sarkık)
    for (const s of [1, -1]) {
      const pts = [];
      for (const h of H.slice(0, 11)) {
        const a = Math.PI / 2 + s * -h.bosluk; // sol kenar a = π/2 − b? (s=+1: sol = +X tarafı: π/2 − bosluk)
        const ca = Math.cos(a), sa = Math.sin(a);
        pts.push({ p: [ca * h.rx * 1.004 - s * 0.002, h.y, (h.oz ?? 0) + sa * h.rz * 1.004], r: 0.0042, ry: 0.0022 });
      }
      G.tup(pts, 4, st('#6d6f74', D_FERMUAR, 0.45, 0.8), null, {});
      // tüpün kemikleri: noktalara göre (G.tup tek k alır) → kemiksiz kalmasın: yeniden kur
    }
    // göğüs dikiş/cep çizgileri, yan cep fermuarları, omuz dikişi
    for (const s of [1, -1]) {
      for (const [y, x0, x1] of [[1.300, 0.050, 0.150], [1.255, 0.062, 0.128]]) {
        const pts = [];
        for (let i = 0; i <= 6; i++) {
          const x = s * lerp(x0, x1, i / 6), h = { rx: lerp(0.184, 0.19, (y - 1.27) / 0.08), rz: 0.134 };
          const ca = x / h.rx, sa = Math.sqrt(Math.max(0, 1 - ca * ca));
          pts.push({ p: [x, y, 0.010 + sa * h.rz + 0.0015], r: 0.0022, ry: 0.0012 });
        }
        Dr.tup(pts, 4, deriSt(0.55, 0.5), govdeK(y));
      }
      // yan cep fermuarı (çapraz)
      const cep = [];
      for (let i = 0; i <= 5; i++) {
        const t = i / 5, y = lerp(0.955, 1.075, t), x = s * lerp(0.140, 0.118, t), rx = 0.166, rz = 0.12;
        const ca = x / rx, sa = Math.sqrt(Math.max(0, 1 - ca * ca));
        cep.push({ p: [x, y, sa * rz + 0.0024], r: 0.0035, ry: 0.0018 });
      }
      G.tup(cep, 4, st(RENK.metalKoyu, D_FERMUAR, 0.35, 0.85), govdeK(1.0));
    }
    // ön kenar fermuarlarının kemikleri: tüm noktalar gövde ağırlığı
  }
  // fermuar tüpleri gövde kemiklerine bağlansın (yukarıda k verilmedi): yeniden ağırlıkla
  for (let i = 0; i < G.n; i++) {
    if (G.SW[i * 4] === 0 && G.SW[i * 4 + 1] === 0) {
      const y = G.P[i * 3 + 1], k = govdeK(y);
      for (let j = 0; j < 4; j++) { G.SI[i * 4 + j] = k[j]?.[0] ?? 0; G.SW[i * 4 + j] = k[j]?.[1] ?? 0; }
    }
  }
  // fermuar çekeceği (ceket altında, sol kenarda)
  G.kutu([0.066, 0.892, 0.118], [0.006, 0.018, 0.0025], st('#6d6f74', D_DUZ, 0.4, 0.85), govdeK(0.91), [0.1, -0.5, 0]);

  // kollar (deri kol + manşet + manşet fermuarı) ve eller
  for (const s of [1, -1]) {
    const cx = s * OMUZ_X, cz = -0.006;
    // omuz kubbesi (deltoid) gövde kabuğuyla birleşir
    Dr.elipsoid([s * (OMUZ_X - 0.006), 1.402, cz], [0.064, 0.050, 0.064], seg.kol, 6, deriSt(1), [[s > 0 ? B.solOmuz : B.sagOmuz, 0.65], [B.gogus, 0.35]]);
    const kol = [
      [1.442, 0.040], [1.428, 0.056], [1.40, 0.060], [1.31, 0.056], [1.24, 0.053], [1.205, 0.051], [1.19, 0.0535, 0.8], [1.175, 0.050], [1.16, 0.053, 0.8], [1.145, 0.049],
      [1.13, 0.051, 0.85], [1.10, 0.048], [1.03, 0.046], [1.00, 0.0465], [0.985, 0.0445, 0.85], [0.972, 0.0465], [0.962, 0.044],
      [0.952, 0.0455, 0.8], [0.930, 0.0450, 0.8], [0.926, 0.038, 0.8],
    ];
    Dr.loft(kol.map(([y, r, ton]) => ({
      y, rx: r, rz: r * 1.03, ox: cx, oz: cz, st: deriSt(ton ?? 1), k: kolK(y, s),
      rf: y > 1.12 && y < 1.21 ? (a) => 1 + 0.035 * Math.sin(a * 3 + y * 90) * Math.max(0, -Math.sin(a)) : null, // dirsek içi kırışık
    })), seg.kol, false, false);
    // omuz dikişi ve kol arka dikişi
    if (!mobil) {
      const om = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2; om.push({ p: [cx + Math.cos(a) * 0.060, 1.425 + Math.sin(a) * 0.006, cz + Math.sin(a) * 0.062], r: 0.0018, ry: 0.0012 }); }
      Dr.tup(om, 3, deriSt(0.5, 0.55), kolK(1.43, s), { kapakBas: false, kapakSon: false });
      Dr.tup([1.40, 1.25, 1.10, 0.97].map((y) => ({ p: [cx + s * 0.010, y, cz - (y > 1.2 ? 0.057 : 0.048)], r: 0.0016, ry: 0.0011 })), 3, deriSt(0.55, 0.55), null);
    }
    // dirsek kırışıkları (koyu ince halkalar)
    if (!mobil) for (const y of [1.12, 1.15, 1.205]) {
      const pts = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.15 + 0.7 * (i / 8)) + Math.PI; pts.push({ p: [cx + Math.cos(a) * 0.0565, y + Math.sin(i * 1.7) * 0.004, cz + Math.sin(a) * 0.0575], r: 0.002, ry: 0.0014 }); }
      Dr.tup(pts, 3, deriSt(0.5, 0.55), kolK(y, s));
    }
    // manşet fermuarı (dışta, dikey)
    G.tup([{ p: [cx + s * 0.044, 0.93, cz + 0.006], r: 0.003, ry: 0.0016 }, { p: [cx + s * 0.049, 0.99, cz + 0.004], r: 0.003, ry: 0.0016 }], 4, st(RENK.metalKoyu, D_FERMUAR, 0.35, 0.85), kolK(0.95, s));
    // el: avuç + dört parmak + başparmak (bağlama pozunda aşağı sarkık, avuç içe bakar)
    const EL = [[s > 0 ? B.solEl : B.sagEl, 1]], el = s > 0 ? B.solEl : B.sagEl;
    G.loft([
      { y: 0.932, rx: 0.026, rz: 0.022, ox: cx, oz: cz, st: tenSt, k: kolK(0.93, s) },
      { y: 0.905, rx: 0.025, rz: 0.020, ox: cx, oz: cz, st: tenSt, k: [[el, 1]] },
      { y: 0.875, rx: 0.020, rz: 0.040, ox: cx - s * 0.002, oz: cz + 0.004, st: tenSt, k: [[el, 1]] },
      { y: 0.845, rx: 0.017, rz: 0.042, ox: cx - s * 0.004, oz: cz + 0.004, st: tenSt, k: [[el, 1]] },
      { y: 0.835, rx: 0.015, rz: 0.038, ox: cx - s * 0.005, oz: cz + 0.004, st: tenSt, k: [[el, 1]] },
    ], seg.kucuk + 2, false, mobil);
    if (!mobil) {
      for (let f = 0; f < 4; f++) {
        const z = cz + 0.004 + lerp(0.026, -0.024, f / 3), L = [0.072, 0.080, 0.076, 0.062][f];
        G.tup([
          { p: [cx - s * 0.005, 0.840, z], r: 0.0085 },
          { p: [cx - s * 0.011, 0.840 - L * 0.5, z + 0.001], r: 0.0078 },
          { p: [cx - s * 0.020, 0.840 - L * 0.88, z], r: 0.0068 },
          { p: [cx - s * 0.028, 0.840 - L * 1.02, z - 0.001], r: 0.0058 },
        ], 6, tenSt, EL, {});
      }
      G.tup([{ p: [cx - s * 0.012, 0.880, cz + 0.034], r: 0.010 }, { p: [cx - s * 0.020, 0.852, cz + 0.046], r: 0.0088 }, { p: [cx - s * 0.024, 0.826, cz + 0.046], r: 0.0075 }], 6, tenSt, EL, {});
    } else {
      G.elipsoid([cx - s * 0.008, 0.805, cz + 0.004], [0.016, 0.038, 0.034], 6, 4, tenSt, EL);
    }
  }

  // ---------------- KOT PANTOLON ----------------
  {
    const kotSt = (ton) => st(RENK.kot, D_KOT, 0.9, 0, { ton });
    // kalça / ağ kısmı (ceketin altından görünür)
    K.loft([
      { y: 0.838, rx: 0.085, rz: 0.070, st: kotSt(0.8), kf: () => [[B.kok, 1]] },
      { y: 0.865, rx: 0.140, rz: 0.100, st: kotSt(0.9), kf: () => [[B.kok, 1]] },
      { y: 0.895, rx: 0.158, rz: 0.110, st: kotSt(0.95), kf: () => [[B.kok, 1]] },
      { y: 0.96, rx: 0.160, rz: 0.110, st: kotSt(0.95), kf: govdeK },
      { y: 1.00, rx: 0.156, rz: 0.108, st: st(RENK.kotKoyu, D_KOT, 0.85), kf: govdeK },
    ], seg.govde, true, true);
    for (const s of [1, -1]) {
      const cx = s * KALCA_X;
      const H = [
        [0.93, 0.082, 0.95], [0.84, 0.079, 1.0], [0.74, 0.073, 1.05], [0.64, 0.064, 1.02], [0.56, 0.057, 1.08], [0.52, 0.0555, 1.12], [0.49, 0.0565, 1.1], [0.46, 0.0545, 1.04],
        [0.37, 0.0535, 0.95], [0.28, 0.050, 0.95], [0.20, 0.0485, 0.95], [0.165, 0.050, 0.92], [0.145, 0.0535, 0.88], [0.128, 0.0515, 0.85], [0.112, 0.0555, 0.85], [0.096, 0.0545, 0.8],
      ];
      K.loft(H.map(([y, r, ton]) => ({
        y, rx: r, rz: r * 1.04, ox: cx, oz: y < 0.2 ? 0.004 : 0,
        rf: y < 0.17 ? (a) => 1 + 0.06 * Math.sin(a * 3 + y * 140 + s) : (y > 0.45 && y < 0.53 ? (a) => 1 + 0.03 * Math.sin(a * 4 + y * 200) * Math.max(0, -Math.sin(a)) : null), // paça toplanması, diz arkası kırışığı
        stf: (a) => { // yıkanmış ön yüz (uyluk önü ve diz açık), iç bacak ve arka koyu
          const on = Math.max(0, Math.sin(a)), ic = Math.max(0, -Math.cos(a) * s);
          const acik = (y > 0.55 && y < 0.88 ? on * 0.32 : 0) + (y > 0.44 && y < 0.56 ? on * 0.26 : 0) + (y < 0.2 ? -0.08 : 0);
          return kotSt(ton * (1 + acik - ic * 0.12) * (0.95 + 0.1 * hash(Math.round(a * 30), Math.round(y * 50))));
        },
        k: bacakK(y, s),
      })), seg.bacak, false, false);
      // yan dikiş (açık sarı-kahve) ve ön cep ağzı
      if (!mobil) {
        const dikis = [];
        for (const y of [0.92, 0.75, 0.55, 0.35, 0.15]) dikis.push({ p: [cx + s * (y > 0.6 ? 0.088 : y > 0.4 ? 0.066 : 0.0585), y, -0.004], r: 0.0012, ry: 0.0012 });
        const cep = [];
        for (let i = 0; i <= 5; i++) { const t = i / 5; cep.push({ p: [s * lerp(0.080, 0.150, t), lerp(0.865, 0.835, t * t) , 0.103 - t * 0.02], r: 0.0014, ry: 0.0014 }); }
        G.tup(cep, 3, st(RENK.kotDikis, D_DUZ, 0.9), [[B.kok, 1]], {});
      }
    }
  }
  for (const KK of [Dr]) for (let i = 0; i < KK.n; i++) { // deri: kemiksiz kol dikişi
    if (KK !== G && KK.SW[i * 4] === 0 && KK.SW[i * 4 + 1] === 0) {
      const x = KK.P[i * 3], y = KK.P[i * 3 + 1], k = Math.abs(x) > 0.12 ? kolK(y, x > 0 ? 1 : -1) : govdeK(y);
      for (let j = 0; j < 4; j++) { KK.SI[i * 4 + j] = k[j]?.[0] ?? 0; KK.SW[i * 4 + j] = k[j]?.[1] ?? 0; }
    }
  }
  for (let i = 0; i < G.n; i++) { // kemiksiz kalan dikişler: bacak ya da gövde
    if (G.SW[i * 4] === 0 && G.SW[i * 4 + 1] === 0) {
      const x = G.P[i * 3], y = G.P[i * 3 + 1], k = y > 0.9 ? govdeK(y) : bacakK(y, x > 0 ? 1 : -1);
      for (let j = 0; j < 4; j++) { G.SI[i * 4 + j] = k[j]?.[0] ?? 0; G.SW[i * 4 + j] = k[j]?.[1] ?? 0; }
    }
  }

  // ---------------- SPOR AYAKKABI (alçak, yuvarlak burun; koyu gri süet, açık gri taban, beyazımsı bağcık) ----------------
  const ayakW = (z) => { // yarı genişlik (topuk ve burun yuvarlak)
    if (z < -0.035) return 0.041 * Math.sqrt(Math.max(0, 1 - ((z + 0.035) / 0.043) ** 2));
    if (z > 0.140) return 0.047 * Math.sqrt(Math.max(0, 1 - ((z - 0.140) / 0.067) ** 2));
    return lerp(0.041, 0.049, yumusak(-0.035, 0.09, z)) - 0.002 * Math.exp(-(((z - 0.03) / 0.03) ** 2));
  };
  const ayakH = (z) => { // üst yüzey yüksekliği
    if (z < -0.02) return lerp(0.078, 0.074, yumusak(-0.078, -0.02, z));
    if (z < 0.04) return lerp(0.074, 0.091, yumusak(-0.02, 0.04, z));
    return lerp(0.091, 0.040, yumusak(0.04, 0.207, z));
  };
  for (const s of [1, -1]) {
    const cx = s * KALCA_X, AY = [[s > 0 ? B.solAyak : B.sagAyak, 1]], oz = 0.018;
    const NZ = mobil ? 8 : 18, NU = mobil ? 8 : 18, Z0 = -0.077, Z1 = 0.206;
    const zler = []; for (let i = 0; i <= NZ; i++) { const t = i / NZ; zler.push(Z0 + (Z1 - Z0) * (0.5 - 0.5 * Math.cos(Math.PI * t))); }
    // üst
    const satir = zler.map((z) => {
      const w = Math.max(0.0015, ayakW(z)), h = ayakH(z), row = [];
      for (let i = 0; i < NU; i++) {
        const a = (i / NU) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const se = Math.sign(sa) * Math.pow(Math.abs(sa), 0.8), ce = Math.sign(ca) * Math.pow(Math.abs(ca), 0.75);
        const y = sa > 0 ? 0.025 + se * (h - 0.025) : 0.025 + se * 0.003;
        const burun = yumusak(0.13, 0.19, z), ust = sa > 0.6 && z > -0.015 && z < 0.12;
        row.push({ p: [cx + ce * w, y, z + oz], st: st(ust ? RENK.ayakkabiKoyu : RENK.ayakkabi, D_SUET, 0.82, 0, { ton: 1 - 0.06 * burun }), k: AY });
      }
      return row;
    });
    G.izgara(satir, true, true);
    // taban: yuvarlak kenarlı, ince
    const taban = [[0.000, -0.001, 0.80], [0.005, 0.0045, 0.92], [0.0225, 0.0045, 1.0], [0.0275, 0.0015, 1.04]].map(([hy, ek, ton]) => {
      const row = [];
      for (let i = 0; i < NU * 2; i++) {
        const a = (i / (NU * 2)) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const z = lerp(Z0 - 0.004, Z1 + 0.004, 0.5 + 0.5 * sa), w = ayakW(Math.max(Z0, Math.min(Z1, z))) + ek;
        row.push({ p: [cx + ca * Math.max(0.002, w), hy + Math.max(0, z - 0.17) * 0.18, z + oz], st: st(RENK.taban, D_DUZ, 0.72, 0, { ton }), k: AY });
      }
      return row;
    });
    const ti = G.izgara(taban, true);
    { const R0 = ti[0], m = G.kose(cx, 0, 0.07 + oz, st(RENK.tabanKoyu, D_DUZ, 0.8), AY); for (let i = 0; i < R0.length; i++) G.I.push(m, R0[i], R0[(i + 1) % R0.length]); }
    // bilek ve çorap (paça altında boşluk kalmasın)
    G.loft([
      { y: 0.060, rx: 0.028, rz: 0.030, ox: cx, oz: 0.012, st: st('#232326', D_ORGU, 0.9), k: AY },
      { y: 0.095, rx: 0.028, rz: 0.029, ox: cx, oz: 0.006, st: st('#232326', D_ORGU, 0.9), k: AY },
      { y: 0.135, rx: 0.031, rz: 0.032, ox: cx, oz: 0.004, st: st('#232326', D_ORGU, 0.9), k: bacakK(0.135, s) },
    ], seg.kucuk + 2, false, false);
    // bağcıklar (dil üstünde çapraz)
    const NB = mobil ? 3 : 5;
    for (let i = 0; i < NB; i++) {
      const z = lerp(0.006, 0.094, i / (NB - 1)), y = ayakH(z) + 0.0015;
      G.kutu([cx, y, z + oz], [0.030, 0.0032, 0.0065], st(RENK.bagcik, D_DUZ, 0.75, 0, { ton: 0.92 }), AY, [-0.35 + i * 0.05, 0, (i % 2 ? 1 : -1) * 0.10]);
    }
  }

  // ---------------- BAŞ ÖLÇEĞİ (yarı stilize: baş biraz iri) ----------------
  for (let i = 0; i < G.n; i++) {
    const b0 = G.SI[i * 4], w0 = G.SW[i * 4];
    if ((b0 === B.bas || b0 === B.kapak || b0 === B.sac) && w0 >= 0.5) {
      for (let j = 0; j < 3; j++) G.P[i * 3 + j] = PV[j] + (G.P[i * 3 + j] - PV[j]) * BAS_OLCEK;
      G.P[i * 3 + 1] += BAS_KALDIR;
    }
  }
  const olc = (y, z) => [PV[1] + (y - PV[1]) * BAS_OLCEK, PV[2] + (z - PV[2]) * BAS_OLCEK];
  // ---------------- İSKELET ----------------
  const kemikler = [];
  const kk = (ad, x, y, z, ust = null) => { const b = new THREE.Bone(); b.name = ad; b.position.set(x, y, z); if (ust) ust.add(b); kemikler.push(b); return b; };
  const bKok = kk('kok', 0, Y.kok, 0);
  const bBel = kk('bel', 0, Y.bel - Y.kok, 0, bKok);
  const bGogus = kk('gogus', 0, Y.gogus - Y.bel, 0, bBel);
  const bBoyun = kk('boyun', 0, Y.boyun - Y.gogus, 0.004, bGogus);
  const bBas = kk('bas', 0, Y.bas - Y.boyun + BAS_KALDIR, 0.004, bBoyun);
  const bSolOmuz = kk('solOmuz', OMUZ_X, OMUZ_Y - Y.gogus, -0.006, bGogus);
  const bSolDirsek = kk('solDirsek', 0, -L_UST_KOL, 0, bSolOmuz);
  const bSolEl = kk('solEl', 0, -L_ON_KOL, 0, bSolDirsek);
  const bSagOmuz = kk('sagOmuz', -OMUZ_X, OMUZ_Y - Y.gogus, -0.006, bGogus);
  const bSagDirsek = kk('sagDirsek', 0, -L_UST_KOL, 0, bSagOmuz);
  const bSagEl = kk('sagEl', 0, -L_ON_KOL, 0, bSagDirsek);
  const bSolUyluk = kk('solUyluk', KALCA_X, KALCA_Y - Y.kok, 0, bKok);
  const bSolDiz = kk('solDiz', 0, -L_UYLUK, 0, bSolUyluk);
  const bSolAyak = kk('solAyak', 0, -L_BALDIR, 0, bSolDiz);
  const bSagUyluk = kk('sagUyluk', -KALCA_X, KALCA_Y - Y.kok, 0, bKok);
  const bSagDiz = kk('sagDiz', 0, -L_UYLUK, 0, bSagUyluk);
  const bSagAyak = kk('sagAyak', 0, -L_BALDIR, 0, bSagDiz);
  const [kapY, kapZ] = olc(GOZ.y, GZ.z ?? GOZ.z), [sacY, sacZ] = olc(1.79, -0.012);
  const bKapak = kk('kapak', 0, kapY - Y.bas, kapZ - 0.008, bBas);
  const bSac = kk('sac', 0, sacY - Y.bas, sacZ - 0.008, bBas);
  const bCeketSol = kk('ceketSol', 0.085, 0, 0.11, bBel);
  const bCeketSag = kk('ceketSag', -0.085, 0, 0.11, bBel);
  for (const b of [bSolOmuz, bSagOmuz]) b.rotation.order = 'XZY';
  for (const b of [bSolUyluk, bSagUyluk]) b.rotation.order = 'XZY';

  const kokGrup = new THREE.Group();
  kokGrup.add(bKok);
  const iskelet = new THREE.Skeleton(kemikler);
  const meshler = [];
  const kur = (kurucu, tur, ad) => {
    const geo = kurucu.bitir();
    const m = new THREE.SkinnedMesh(geo, malzemeAl(tur, mobil));
    m.name = ad; m.castShadow = !mobil; m.receiveShadow = true;
    kokGrup.add(m); meshler.push(m);
    return m;
  };
  const genelM = kur(G, 'genel', 'oyuncu_genel'), deriM = mobil ? genelM : kur(Dr, 'deri', 'oyuncu_deri'), kotM = mobil ? genelM : kur(K, 'kot', 'oyuncu_kot');
  kokGrup.updateMatrixWorld(true);
  for (const m of meshler) m.bind(iskelet);
  // ortam yansıması: sahnenin göğü (deri parlaklığı için) — oyun üslubu ortam gücünü kıstığı için malzemeye kendimiz veririz
  const ortam = mobil ? [[genelM.material, 0.3]] : [[genelM.material, 0.4], [deriM.material, 0.42], [kotM.material, 0.22]];
  deriM.onBeforeRender = (r, sahne) => {
    const env = sahne?.environment ?? null, guc = env ? Math.min(1.1, Math.max(0.08, (sahne.environmentIntensity ?? 1) * 6)) : 0;
    for (const [m, k] of ortam) { if (!m.envMap !== !env) m.needsUpdate = true; m.envMap = env; m.envMapIntensity = guc * k; }
  };

  const grup = new THREE.Group();
  grup.name = 'oyuncu_karakter';
  grup.rotation.order = 'YXZ';
  grup.add(kokGrup);
  const ucgen = meshler.reduce((t, m) => t + m.geometry.index.count / 3, 0);

  // ================================================================================================
  // CANLANDIRMA
  // ================================================================================================
  const S = {
    faz: 0, m: 0, r: 0, v: 0, capraz: 0, durT: 0, oncekiYon: null, oncekiP: null, donus: 0, ivme: 0, vOnce: 0,
    bakY: 0, bakX: 0, bakYH: 0, bakXH: 0, bakVY: 0, bakVX: 0, bakSure: 1.5, kirp: 0, kirpSure: 2.5,
    nefes: 0, efor: 0, agirlik: 0, agirlikH: 0.6, agirlikSure: 3, hava: 0, havaT: 0, vy: 0, yOnce: null, inis: 0, inisV: 0, havadaOnce: false,
    ceket: [0, 0], ceketV: [0, 0], sac: 0, sacV: 0, basYawOnce: 0, t: 0, ilk: true, egik: 0,
  };
  const _m4 = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _v = new THREE.Vector3(), _e = new THREE.Euler();
  const kalcaYerel = [new THREE.Vector3(KALCA_X, KALCA_Y - Y.kok, 0), new THREE.Vector3(-KALCA_X, KALCA_Y - Y.kok, 0)];
  const bacakK3 = [[bSolUyluk, bSolDiz, bSolAyak], [bSagUyluk, bSagDiz, bSagAyak]];
  const ayakHedef = [new THREE.Vector3(), new THREE.Vector3()], ayakEgim = [0, 0];
  const BILEK = 0.08, TOPUK = [-0.065, -0.078], PARMAK = [0.135, -0.078];

  // iki kemikli bacak IK (kök yerel uzayında hedef); kalça dönüşüne karşı ayak ileri bakar
  function bacakIK(i, hedefKok, ayakAci, kokYaw, kokEgim) {
    const [uy, di, ay] = bacakK3[i];
    _v.copy(hedefKok).applyMatrix4(_inv).sub(kalcaYerel[i]); // kalça ekleminden hedefe (kok yerel)
    const rz = Math.atan2(_v.x, -_v.y);
    const yp = Math.hypot(_v.x, _v.y), z = _v.z;
    const D = Math.min(L_UYLUK + L_BALDIR - 0.0008, Math.max(0.12, Math.hypot(yp, z)));
    const cosK = (L_UYLUK * L_UYLUK + L_BALDIR * L_BALDIR - D * D) / (2 * L_UYLUK * L_BALDIR);
    const k = Math.PI - Math.acos(Math.max(-1, Math.min(1, cosK)));
    const hc = Math.atan2(-z, yp), beta = Math.acos(Math.max(-1, Math.min(1, (L_UYLUK * L_UYLUK + D * D - L_BALDIR * L_BALDIR) / (2 * L_UYLUK * D))));
    const h = hc - beta;
    uy.rotation.set(h, -kokYaw * 0.85, rz);
    di.rotation.set(k, 0, 0);
    ay.rotation.set(ayakAci - (h + k) - kokEgim, 0, -rz * 0.8);
  }

  function ayakKonumu(i, faz, duty, R, H, r, m, cikti) { // ayak bileği hedefi (gövde uzayında) ve ayak eğimi
    const s = i === 0 ? 1 : -1, p = (faz + (i === 0 ? 0 : 0.5)) % 1;
    let fz, fy = 0, aci = 0, pivot = null;
    if (p < duty) {
      const t = p / duty;
      fz = R * (0.5 - t);
      if (t < 0.16) { aci = -lerp(0.28, 0, t / 0.16) * (0.6 + 0.4 * (1 - r)) * m; pivot = TOPUK; }
      else if (t > 0.66) { aci = lerp(0, 0.62 + 0.25 * r, (t - 0.66) / 0.34) * m; pivot = PARMAK; }
    } else {
      const t = (p - duty) / (1 - duty), e = 0.5 - 0.5 * Math.cos(Math.PI * t);
      fz = R * (-0.5 + e);
      fy = H * Math.pow(Math.sin(Math.PI * Math.min(1, t * (1 + 0.25 * r))), 0.9);
      fz -= r * 0.16 * Math.sin(Math.PI * t) * (1 - t) * 1.4; // koşuda topuk arkaya (kalçaya) toplanır
      aci = lerp(0.62 + 0.25 * r, -0.18, yumusak(0, 0.55, t)) * m;
    }
    let bz = fz, by = BILEK + fy;
    if (pivot) { // topuk ya da parmak ucu (yerde sabit) üstünde dönerek: bilek yükselir
      const pz = fz + pivot[0], py = BILEK + pivot[1], ca = Math.cos(aci), sa = Math.sin(aci);
      const ry = pivot[1] * ca - pivot[0] * sa, rz = pivot[1] * sa + pivot[0] * ca;
      bz = pz - rz; by = py - ry;
    }
    cikti.set(s * lerp(0.098, 0.074, r), by, bz);
    return aci;
  }

  // sağdan/soldan kol pozu: [omuzX, omuzY(büküm), omuzZ, dirsekX, dirsekY, elX, elZ]
  const POZ = {
    bos: (s, nef) => [0.02 + nef * 0.012 * s, 0, 0.11 * s, -0.16, 0, 0.05, -0.04 * s],
    capraz: (s, nef) => s > 0
      ? [-0.26 + nef * 0.012, -1.42, 0.10, -1.62, 0.0, 0.05, 0.25]
      : [-0.40 + nef * 0.012, 1.40, -0.10, -1.58, 0.0, 0.12, -0.20],
  };

  function animasyon(dt, opts = {}) {
    if (!(dt > 0)) dt = 0.0001;
    const adim = Math.min(0.05, dt);
    S.t += adim;
    const hizIstek = Math.max(0, opts.hiz ?? 0), kosuyor = !!opts.kosuyor, havada = !!opts.havada;
    // ölçülen yatay hız (basan ayak kaymasın); takılınca ya da ışınlanınca istek hızına düşer
    const p = grup.position, yon = grup.rotation.y;
    let vOlc = hizIstek;
    if (S.oncekiP) {
      const d = Math.hypot(p.x - S.oncekiP.x, p.z - S.oncekiP.z) / adim;
      if (d < 14) vOlc = hizIstek > 0.1 ? Math.min(hizIstek, d) : 0;
    } else S.oncekiP = new THREE.Vector3();
    const dy = S.yOnce === null ? 0 : (p.y - S.yOnce) / adim;
    S.oncekiP.copy(p); S.yOnce = p.y;
    let donusH = 0;
    if (S.oncekiYon !== null) { let f = yon - S.oncekiYon; f = Math.atan2(Math.sin(f), Math.cos(f)); donusH = Math.abs(f) < 1 ? f / adim : 0; }
    S.oncekiYon = yon;
    const yk = (k) => 1 - Math.exp(-k * adim);
    S.donus += (donusH - S.donus) * yk(8);
    S.v += (vOlc - S.v) * yk(10);
    S.ivme += ((S.v - S.vOnce) / adim - S.ivme) * yk(6); S.vOnce = S.v;
    S.egik += ((Math.abs(grup.rotation.x) > 0.05 || Math.abs(grup.rotation.z) > 0.05 ? 1 : 0) - S.egik) * yk(4); // kayak gibi eğik duruş

    if (opts.binici) return binici(opts, adim);
    if (opts.oturuyor) return oturan(adim);

    const v = S.v;
    S.m += ((v > 0.12 ? 1 : 0) - S.m) * yk(v > 0.12 ? 7 : 5);
    S.r += ((kosuyor || v > 3.6 ? sat((v - 2.9) / 1.6) : 0) - S.r) * yk(5);
    const m = S.m, r = S.r;
    S.efor = Math.max(0, Math.min(1, S.efor + adim * (r > 0.5 ? 0.07 : -0.045)));
    // adım: hıza göre uzunluk ve sıklık; döngü 2 adım
    const adimBoy = lerp(Math.min(0.92, 0.40 + 0.19 * v), 0.72 + 0.15 * v, r);
    if (v > 0.05) S.faz = (S.faz + (v / (2 * adimBoy)) * adim) % 1;
    const duty = lerp(0.61, 0.37, r), R = duty * 2 * adimBoy, H = lerp(0.075, 0.17, r);
    const f2 = S.faz * Math.PI * 2;

    // hava: kalkış, toplanma, iniş sönümü
    if (havada && !S.havadaOnce) { S.havaT = 0; }
    if (!havada && S.havadaOnce) { S.inisV = -Math.max(1.6, Math.min(5, -S.vy)) * 0.55; }
    S.havadaOnce = havada;
    S.vy += (dy - S.vy) * yk(12);
    S.havaT += adim;
    S.hava += ((havada ? 1 : 0) - S.hava) * yk(havada ? 14 : 18);
    S.inisV += (-S.inis * 140 - S.inisV * 16) * adim; S.inis += S.inisV * adim; // yay: hızlı çöküş, sönümlü kalkış
    const inis = Math.max(0, -S.inis); // 0..~0.25

    // durma süresi: kol kavuşturma, ağırlık aktarma
    if (m < 0.1 && !havada && S.egik < 0.5) S.durT += adim; else S.durT = 0;
    S.capraz += ((S.durT > 2.6 ? 1 : 0) - S.capraz) * yk(S.durT > 2.6 ? 2.6 : 7);
    const cap = S.capraz * S.capraz * (3 - 2 * S.capraz);
    S.agirlikSure -= adim;
    if (S.agirlikSure <= 0) { S.agirlikH = (S.agirlikH > 0 ? -1 : 1) * (0.5 + hash(Math.floor(S.t * 7)) * 0.5); S.agirlikSure = 3.5 + hash(Math.floor(S.t * 11), 3) * 5; }
    S.agirlik += (S.agirlikH * (1 - m) - S.agirlik) * yk(1.3);

    // nefes (efora göre hızlı ve derin)
    const nefesHz = lerp(0.24, 0.62, S.efor);
    S.nefes += adim * nefesHz * Math.PI * 2;
    const nef = Math.sin(S.nefes) * lerp(1, 1.9, S.efor);

    // bakış: dururken etrafa, yürürken öne; dönüşe önden bakar
    S.bakSure -= adim;
    if (S.bakSure <= 0) {
      const u = hash(Math.floor(S.t * 13), 5), w = hash(Math.floor(S.t * 17), 9);
      S.bakYH = m > 0.5 ? (u - 0.5) * 0.25 : (u - 0.5) * 1.15; S.bakXH = (w - 0.5) * 0.28 - 0.02;
      S.bakSure = m > 0.5 ? 1.2 + u * 1.5 : 1.4 + w * 3.2;
    }
    if (opts.bak) { S.bakYH = opts.bak[0]; S.bakXH = opts.bak[1]; S.bakSure = 1; }
    const kritik = (x, v2, h, w0) => { const a = w0 * w0 * (h - x) - 2 * w0 * v2; return a; };
    S.bakVY += kritik(S.bakY, S.bakVY, S.bakYH, 7) * adim; S.bakY += S.bakVY * adim;
    S.bakVX += kritik(S.bakX, S.bakVX, S.bakXH, 7) * adim; S.bakX += S.bakVX * adim;
    // göz kırpma
    S.kirpSure -= adim;
    if (S.kirpSure <= 0) { S.kirp = 0.16; S.kirpSure = 2.2 + hash(Math.floor(S.t * 29), 2) * 4.5; }
    S.kirp = Math.max(0, S.kirp - adim);
    const kapakAci = S.kirp > 0 ? Math.sin(((0.16 - S.kirp) / 0.16) * Math.PI) * 1.25 : 0;

    // ---- KALÇA (kök) ----
    const ortaDur = (S.faz - duty / 2) * Math.PI * 2;
    const bobY = m * lerp(0.016 * Math.cos(2 * ortaDur), -0.026 * Math.cos(2 * ortaDur) + 0.012, r);
    let kokY = Y.kok - m * (0.018 + 0.022 * r) + bobY - inis * 0.42 - S.egik * 0.06;
    let kokX = m * (1 - r) * 0.020 * Math.cos(ortaDur) + (1 - m) * S.agirlik * 0.032;
    const kokYaw = -m * lerp(0.11, 0.17, r) * Math.cos(f2);
    const kokRoll = m * (1 - r) * 0.045 * Math.cos(ortaDur) + (1 - m) * S.agirlik * 0.045 - Math.max(-0.22, Math.min(0.22, S.donus * v * 0.035));
    const kokEgim = m * (0.02 + 0.06 * r) + inis * 0.35 + S.egik * 0.12;
    // havada: kalça biraz yukarı, bacaklar toplanır
    kokY += S.hava * 0.03;
    bKok.position.set(kokX, kokY, 0);
    bKok.rotation.set(kokEgim, kokYaw, kokRoll);
    bKok.updateMatrix();
    _inv.copy(bKok.matrix).invert();

    // ---- BACAKLAR (IK) ----
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1;
      // yürüme ayağı
      let aci = ayakKonumu(i, S.faz, duty, R, H, r, m, ayakHedef[i]);
      // durma ayağı: hafif açık, ağırlık aktarılan bacak düz; serbest bacak öne-yana
      const serbest = Math.max(0, -S.agirlik * s);
      const dx = s * (0.112 + serbest * 0.02), dz = (i === 0 ? 0.035 : -0.025) + serbest * 0.05;
      _v.set(dx, BILEK + serbest * 0.006, dz);
      ayakHedef[i].lerp(_v, 1 - m);
      aci = aci * m - serbest * 0.12 * (1 - m);
      // havada: toplanan dizler (yükselirken), inişe uzanan bacaklar (düşerken)
      if (S.hava > 0.01) {
        const yuks = S.vy > 0 ? 1 : 0;
        const hz = (i === 0 ? 0.16 : -0.08) * yuks + 0.03, hy = kokY - (yuks ? (i === 0 ? 0.58 : 0.74) : 0.82);
        ayakHedef[i].lerp(_v.set(s * 0.11, hy, hz), S.hava);
        aci = lerp(aci, 0.25, S.hava);
      }
      ayakEgim[i] = aci;
      bacakIK(i, ayakHedef[i], aci, kokYaw, kokEgim);
    }

    // ---- GÖVDE, BAŞ ----
    const ileri = m * (0.035 + 0.13 * r) + Math.max(-0.08, Math.min(0.12, S.ivme * 0.018)) + inis * 0.30 + S.hava * 0.06;
    const omuzKarsi = m * lerp(0.10, 0.16, r) * Math.cos(f2) * 1.5; // omuzlar kalçaya karşı
    bBel.rotation.set(ileri * 0.45 + nef * 0.004, omuzKarsi * 0.45, -kokRoll * 0.55);
    bGogus.rotation.set(ileri * 0.35 + nef * 0.016, omuzKarsi * 0.55, -kokRoll * 0.25 + m * (1 - r) * 0.012 * Math.sin(ortaDur));
    const govdeYaw = kokYaw + omuzKarsi;
    const onBakis = Math.max(-0.55, Math.min(0.55, S.donus * 0.22)); // dönüşe önden bak
    const basYaw = S.bakY * (1 - m * 0.6) + onBakis - govdeYaw;
    const basEgim = S.bakX - ileri * 0.75 - kokEgim * 0.6 + m * 0.012 * Math.cos(2 * ortaDur) + nef * 0.006;
    bBoyun.rotation.set(basEgim * 0.4, basYaw * 0.45, -(bBel.rotation.z + bGogus.rotation.z + kokRoll) * 0.4);
    bBas.rotation.set(basEgim * 0.6, basYaw * 0.55, Math.sin(S.t * 0.37) * 0.025 * (1 - m) - (bBel.rotation.z + bGogus.rotation.z + kokRoll) * 0.35);
    bKapak.rotation.set(kapakAci, 0, 0);

    // ---- KOLLAR ----
    const kolYurume = (s) => {
      const gec = f2 - 0.25; // kol sallanması bacaktan hafif geride
      const A = lerp(0.32, 0.74, r) * m;
      const sal = s > 0 ? A * Math.cos(gec) : -A * Math.cos(gec);
      const dirsek = -lerp(0.22 + 0.22 * Math.max(0, -sal / Math.max(0.01, A)), 1.45 + 0.25 * Math.max(0, -sal / Math.max(0.01, A)), r);
      return [sal, -0.22 * r * s, lerp(0.09, 0.15, r) * s, dirsek * Math.max(m, 0.001) / Math.max(m, 0.001), 0, 0.05 + 0.15 * r, -0.04 * s];
    };
    const kolHava = (s) => [-0.75 + S.hava * 0.1, 0, (0.28 + 0.1 * (S.vy < 0 ? 1 : 0)) * s, -0.55, 0, 0, 0];
    for (const s of [1, -1]) {
      const bos = POZ.bos(s, nef), cp = POZ.capraz(s, nef), yr = kolYurume(s), hv = kolHava(s);
      const q = new Array(7);
      for (let j = 0; j < 7; j++) {
        let x = lerp(bos[j], cp[j], cap);
        x = lerp(x, yr[j], m);
        x = lerp(x, hv[j], S.hava);
        if (j === 0) x -= inis * 0.6;
        if (j === 3) x -= inis * 0.5;
        q[j] = x;
      }
      // kavuşmuş kollarda nefesle omuzlar hafif kalkar
      const omuzKalk = cap * nef * 0.012;
      const [om, di, el] = s > 0 ? [bSolOmuz, bSolDirsek, bSolEl] : [bSagOmuz, bSagDirsek, bSagEl];
      om.rotation.set(q[0], q[1], q[2] + s * omuzKalk);
      di.rotation.set(q[3], q[4], 0);
      el.rotation.set(q[5], 0, q[6]);
      om.position.y = OMUZ_Y - Y.gogus + nef * 0.0025 * (1 - m) + cap * 0.004;
    }

    // ---- İKİNCİL: ceket eteği ve saç ----
    const hedefCeket = m * (0.05 * r + 0.012 * Math.sin(2 * f2)) - S.ivme * 0.010 + inis * 0.2 - S.hava * 0.08;
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1;
      const h = hedefCeket + s * m * 0.02 * Math.sin(f2);
      S.ceketV[i] += ((h - S.ceket[i]) * 90 - S.ceketV[i] * 9) * adim; S.ceket[i] += S.ceketV[i] * adim;
    }
    bCeketSol.rotation.set(S.ceket[0], 0, -Math.abs(S.ceket[0]) * 0.6);
    bCeketSag.rotation.set(S.ceket[1], 0, Math.abs(S.ceket[1]) * 0.6);
    const basHiz = (bBas.rotation.y - S.basYawOnce) / adim; S.basYawOnce = bBas.rotation.y;
    S.sacV += ((-basHiz * 0.01 - S.ivme * 0.004 - S.vy * 0.004 * (havada ? 1 : 0) - S.sac) * 160 - S.sacV * 12) * adim; S.sac += S.sacV * adim;
    bSac.rotation.set(Math.max(-0.08, Math.min(0.08, S.sac * 0.5 + m * 0.01 * Math.sin(2 * f2))), Math.max(-0.08, Math.min(0.08, S.sac)), 0);

    // adım sesi: basan ayak yere değdiğinde
    if (opts.adimCb && m > 0.3) {
      const yeni = Math.floor((S.faz + 1) * 2) % 2;
      if (S.adimIz !== undefined && yeni !== S.adimIz) opts.adimCb(kosuyor);
      S.adimIz = yeni;
    }
    if (opts.elSalla && m < 0.1) elSalla();
  }

  function elSalla() { // sağ kol yukarıda sallanır (NPC'lerle aynı arayüz)
    const sal = Math.sin(S.t * 6.5);
    bSagOmuz.rotation.set(-2.45, 0, -0.34 + sal * 0.22);
    bSagDirsek.rotation.set(-0.48, 0, sal * 0.18);
    bSagEl.rotation.set(0, 0, sal * 0.26);
  }
  function binici(opts, adim) { // at üstünde: bacaklar ayrık ve bükük, eller dizginde; yürüyüşle yaylanır
    const k = !!opts.kosuyor, yay = Math.sin(S.t * (k ? 16 : 8.5)) * (k ? 0.032 : 0.013);
    bKok.position.set(0, 0.85 + yay, 0); bKok.rotation.set(k ? 0.08 : 0.02, 0, 0);
    bBel.rotation.set(k ? 0.14 : 0.05, 0, 0); bGogus.rotation.set(k ? 0.12 : 0.04, 0, 0);
    bBoyun.rotation.set(-0.08, 0, 0); bBas.rotation.set(-0.06, Math.sin(S.t * 0.4) * 0.14, 0);
    bSolUyluk.rotation.set(-0.62, 0, 0.36); bSagUyluk.rotation.set(-0.62, 0, -0.36);
    bSolDiz.rotation.set(0.86, 0, 0); bSagDiz.rotation.set(0.86, 0, 0);
    bSolAyak.rotation.set(-0.2, 0, 0); bSagAyak.rotation.set(-0.2, 0, 0);
    bSolOmuz.rotation.set(-0.62, 0, 0.1); bSagOmuz.rotation.set(-0.62, 0, -0.1);
    bSolDirsek.rotation.set(-0.6, 0, 0); bSagDirsek.rotation.set(-0.6, 0, 0);
    bSolEl.rotation.set(0, 0, 0); bSagEl.rotation.set(0, 0, 0);
    bKapak.rotation.set(0, 0, 0); S.capraz = 0; S.durT = 0;
  }
  function oturan() {
    const nef = Math.sin(S.t * 1.5);
    bKok.position.set(0, 0.50, -0.02); bKok.rotation.set(0, 0, 0);
    bBel.rotation.set(0.05, 0, 0); bGogus.rotation.set(0.03 + nef * 0.015, 0, 0);
    bBoyun.rotation.set(-0.02, Math.sin(S.t * 0.4) * 0.08, 0); bBas.rotation.set(0, Math.sin(S.t * 0.46) * 0.18, 0);
    bSolUyluk.rotation.set(-1.46, 0, 0.08); bSagUyluk.rotation.set(-1.46, 0, -0.08);
    bSolDiz.rotation.set(1.46, 0, 0); bSagDiz.rotation.set(1.46, 0, 0);
    bSolAyak.rotation.set(0, 0, 0); bSagAyak.rotation.set(0, 0, 0);
    bSolOmuz.rotation.set(-0.46, 0, 0.08); bSagOmuz.rotation.set(-0.46, 0, -0.08);
    bSolDirsek.rotation.set(-0.68, 0, 0); bSagDirsek.rotation.set(-0.68, 0, 0);
  }

  animasyon(0.016, { hiz: 0 });
  return {
    grup,
    animasyon,
    ozellikler: { tohum: 0, boy: 1.80, cinsiyet: 'erkek', yas: 'genc', giyim: 'deri-ceket', sacTipi: 'dik', biyikVar: true, sakalVar: true, kasketVar: false, yazmaVar: false, oyuncu: true, ucgen, cizim: meshler.length },
  };
}

function oN2(x, y) { // CPU tarafı basit değer gürültüsü (saç hacmi)
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
