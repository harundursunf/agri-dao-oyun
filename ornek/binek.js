// At, katır ve eşek: tek parça derili, iskeletli model (araclar/hayvan-uret.mjs üretir → modeller/hayvan/*.bin).
//   - Donlar (doru, kır, yağız, al; eşek boz) ve desenler (sakar alın akıtması, seki beyaz ayaklar) burada köşe rengiyle boyanır; kırın beneği gölgelendiricide.
//   - Takım: dokuma kilim, atta deri eyer, katır ve eşekte semer, heybe, başlık, dizgin, püskül, nazar boncuğu; katırda açılıp kapanan ikmal yükü.
//   - Yürüyüş: adım (4 vuruş), tırıs (çapraz), dörtnala. Toynak yere basarken geri kaymaz (bacak eklemleri yere göre çözülür); dururken otlar, kulak ve kuyruk oynatır, ayak dinlendirir.
//   - Yük: hayvan başına 2 çizim (yüklüyse 3); uzakta daha az üçgen, 80 m'den sonra canlandırma durur.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';

const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const PI2 = Math.PI * 2, C = (h) => new THREE.Color(h), kar3 = (a, b, t) => a.lerp(b, Math.min(1, Math.max(0, t)));
const mobilMi = () => !!AYAR.mobil;

// ---- model dosyası ----
const dosya = new Map();
export function hayvanVerisi(tur) {
  if (!dosya.has(tur)) dosya.set(tur, fetch(new URL(`./modeller/hayvan/${tur}.bin`, import.meta.url)).then((c) => { if (!c.ok) throw new Error('hayvan modeli yok: ' + tur); return c.arrayBuffer(); }).then(coz));
  return dosya.get(tur);
}
function coz(b) {
  const g = new DataView(b), n = g.getUint32(4, true), bas = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), o = 8 + n, V = { bas, ag: {} };
  for (const [ad, a] of Object.entries(bas.ag)) {
    const P = new Int16Array(b, o + a.konum, a.n * 3), K = new Float32Array(a.n * 3); for (let i = 0; i < K.length; i++) K[i] = P[i] / 8192;
    V.ag[ad] = { n: a.n, katman: a.katman, ham: K, ek: new Uint8Array(b, o + a.ek, a.n * 4), nor: new Int8Array(b, o + a.normal, a.n * 4), ozn: {
      position: new THREE.BufferAttribute(K, 3), normal: new THREE.BufferAttribute(new Int8Array(b, o + a.normal, a.n * 4), 4, true),
      skinIndex: new THREE.BufferAttribute(new Uint8Array(b, o + a.kemikNo, a.n * 4), 4), skinWeight: new THREE.BufferAttribute(new Uint8Array(b, o + a.agirlik, a.n * 4), 4, true),
      uv: new THREE.BufferAttribute(new Uint16Array(b, o + a.uv, a.n * 2), 2, true) }, dizin: new THREE.BufferAttribute(new Uint16Array(b, o + a.dizin, a.dizinSay), 1) };
  }
  return V;
}

// ---- post boyama: köşe rengi + a kanalı (1 post, 0,75 yele, 0,5 toynak ve deri, 0 göz) ----
function postBoya(V, tur, anaHex, desen) {
  const a = V.ag.deri, R = new Uint8Array(a.n * 4), { P, d, n: nn, H } = V.bas.basEksen, ana = C(anaHex), esek = tur === 'esek', katir = tur === 'katir', at = tur === 'at', hsl = ana.getHSL({});
  const kir = at && ana.r > 0.42 && ana.g > 0.4, al = at && !kir && hsl.s > 0.35 && ana.r > 0.2, yagiz = at && !kir && ana.r < 0.05;
  const kara = C(esek ? '#3a3431' : kir ? '#53555a' : '#15110f'), yele = C(esek ? '#3d3532' : kir ? '#8b8d90' : al ? '#7a3a1c' : '#17120f'), acik = C(esek ? '#d6cec0' : katir ? '#a98a6c' : kir ? '#d9d8d4' : yagiz ? '#2c2422' : '#8a5230'), burun = C(esek ? '#cfc7ba' : kir ? '#3d3f43' : katir ? '#8b6f57' : '#2a1d18'), beyaz = C('#eeebe4'), toynak = C('#2b2622'), acikToynak = C('#a08c74'), ten = C('#4a3a36');
  const seki = desen === 'seki' || desen === 'sakar-seki', c = new THREE.Color(), K = a.ham, kucuk = (x, y, z) => Math.sin(x * 23 + z * 9) * Math.sin(y * 19 - z * 13) * Math.sin(z * 17 + x * 11);
  for (let i = 0; i < a.n; i++) {
    const x = K[i * 3], y = K[i * 3 + 1], z = K[i * 3 + 2], b = a.ek[i * 4], g = a.ek[i * 4 + 1] / 255, r = a.ek[i * 4 + 2] / 255, ny = a.nor[i * 4 + 1] / 127, sy = y - P[1], sz = z - P[2], s = (sy * d[1] + sz * d[2]) / H, t = (sy * nn[1] + sz * nn[2]) / H, ax = Math.abs(x) / H, basta = s > 0.02 && z > P[2] - 0.08 && y > 1.2; let al4 = 255;
    if (b === 2) { c.set('#1a0d06'); al4 = 0; } else if (b === 3) { c.copy(yele).multiplyScalar(0.7 + 0.65 * r); if (al && r > 0.6) kar3(c, C('#b9763f'), 0.35); if (kir && r > 0.45) kar3(c, beyaz, 0.45); al4 = 190; }
    else if (b === 1) { c.copy(seki && r < 0.9 ? acikToynak : toynak).multiplyScalar(0.85 + 0.3 * smo(0, 0.08, y)); al4 = 128; } else if (b === 5) { c.set('#0d0908'); al4 = 128; } else if (b === 6) { c.copy(ana).lerp(ten, 0.55).multiplyScalar(kir || esek ? 0.42 : 0.5); al4 = 128; }
    else if (b === 4) { c.copy(esek || katir ? acik : ana).lerp(ten, 0.45); }
    else {
      c.copy(ana); const but = Math.exp(-((z + 0.5) ** 2) / 0.05), kabur = Math.exp(-(z * z) / 0.12);
      kar3(c, acik, smo(-0.1, -0.95, ny) * (esek ? 0.95 : 0.45) * smo(0.62, 0.9, y)); // karın ve bacak içi açık
      c.multiplyScalar(1 + 0.1 * kucuk(x, y, z) + 0.08 * (but + kabur) * smo(-0.2, 0.7, ny));
      if (!al) kar3(c, kara, smo(0.66, 0.4, y) * (esek ? 0.25 : 0.94)); else c.multiplyScalar(1 - 0.25 * smo(0.6, 0.3, y)); // bacak ucu kara
      if (basta) { kar3(c, burun, smo(0.36, 0.47, s) * (esek ? 0.97 : al ? 0.6 : 0.9)); if (esek || katir) kar3(c, acik, Math.exp(-((s - 0.172) ** 2 / 0.0022 + (t - 0.035) ** 2 / 0.0016)) * (ax > 0.045 ? 0.9 : 0)); if (s > 0.5) kar3(c, ten, 0.35 * (esek ? 0.8 : 1)); }
      if (esek) { kar3(c, kara, Math.exp(-(x * x) / 0.0005) * smo(0.75, 0.95, ny) * 0.85); kar3(c, kara, Math.exp(-((z - 0.36) ** 2) / 0.0009) * smo(1.12, 1.3, y) * (z < 0.6 ? 0.75 : 0)); if (y < 0.75) kar3(c, kara, smo(0.35, 0.8, Math.sin(y * 62)) * 0.4 * smo(0.28, 0.36, y)); } // sırt çizgisi, omuz haçı, bacak halkaları
    }
    if (b !== 2) c.multiplyScalar(0.35 + 0.65 * g);
    R[i * 4] = Math.min(255, Math.max(0, c.r) * 255); R[i * 4 + 1] = Math.min(255, Math.max(0, c.g) * 255); R[i * 4 + 2] = Math.min(255, Math.max(0, c.b) * 255); R[i * 4 + 3] = al4;
  }
  return new THREE.BufferAttribute(R, 4, true);
}
const TAKIM_RENK = { at: { deri: '#5a2f18' }, katir: { deri: '#4a2a18' }, esek: { deri: '#6b3d22' } };
function takimBoya(V, tur) {
  const a = V.ag.takim, R = new Uint8Array(a.n * 4), c = new THREE.Color(), deri = C(TAKIM_RENK[tur].deri), renk = [C('#ffffff'), deri, C('#b9bdc2'), C('#8a6238'), C(tur === 'esek' ? '#a8452e' : '#b7a27c'), C('#1f6fd0')];
  for (let i = 0; i < a.n; i++) { const b = a.ek[i * 4], g = a.ek[i * 4 + 1] / 255, u = a.ozn.uv.getX(i), v = a.ozn.uv.getY(i); c.copy(renk[b]); if (b === 0 && u > 0.5 && v > 0.52) c.set('#a08558'); c.multiplyScalar(0.45 + 0.55 * g); R.set([c.r * 255, c.g * 255, c.b * 255, b === 2 ? 60 : b === 5 ? 0 : 255], i * 4); }
  return new THREE.BufferAttribute(R, 4, true);
}

// ---- dokuma kilim, deri ve çuval dokusu (kodla) ----
const KILIM = { at: ['#8c2019', '#17294a', '#e3b04a', '#efe6d2', '#2f5a3c'], katir: ['#a33a1c', '#2b2320', '#d9a441', '#ead9bb', '#35506b'], esek: ['#c08a2c', '#7c1f22', '#22405f', '#f0e5cb', '#3c6248'] };
const kilimDoku = new Map();
function kilim(tur) {
  if (kilimDoku.has(tur)) return kilimDoku.get(tur);
  const B = mobilMi() ? 256 : 512, cv = document.createElement('canvas'); cv.width = cv.height = B; const q = cv.getContext('2d'), k = B / 512, [ana, koyu, sari, krem, yesil] = KILIM[tur], a = 4; q.scale(k, k);
  const kut = (r, x, y, w, h) => { q.fillStyle = r; q.fillRect(x, y, w, h); }, goz = (cx, cy, r, L) => { L.forEach((c, i) => { const R = r - i * a * 2; for (let y = -R; y <= R; y += a) kut(c, cx - (R - Math.abs(y)), cy + y, 2 * (R - Math.abs(y)) + a, a); }); }; // basamaklı baklava
  kut(ana, 0, 0, 512, 256);
  for (const yan of [0, 1]) { const X = (x, w) => (yan ? 512 - x - w : x); kut(krem, X(0, 10), 0, 10, 256); kut(koyu, X(10, 34), 0, 34, 256); kut(sari, X(44, 6), 0, 6, 256); kut(krem, X(56, 4), 0, 4, 256); for (let y = 8; y < 256; y += 32) { goz(X(27, 0), y + 8, 14, [sari, ana, krem]); } for (let y = 0; y < 256; y += 16) { kut(yesil, X(62, 8), y, 8, 8); kut(krem, X(62, 8), y + 8, 8, 8); } }
  for (let i = 0; i < 5; i++) { const x = 104 + i * 76; for (const y of [64, 192]) { goz(x, y, 44, [krem, koyu, i % 2 ? sari : yesil, ana, krem]); for (const s of [-1, 1]) { kut(sari, x + s * 34 - 2, y - 30, 4, 12); kut(sari, x + s * 34 - 2, y + 18, 4, 12); } } goz(x + 38, 128, 24, [sari, koyu, krem]); }
  for (let x = 72; x < 440; x += 16) { kut(koyu, x, 0, 8, 8); kut(koyu, x, 248, 8, 8); kut(sari, x + 8, 0, 8, 4); kut(sari, x + 8, 252, 8, 4); }
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < 256; y += 2) { q.fillStyle = `rgba(0,0,0,${0.05 + 0.1 * (y % 4 ? 1 : 0)})`; q.fillRect(0, y, 512, 1); } for (let i = 0; i < 2600; i++) kut(`rgba(${r() < 0.5 ? '0,0,0' : '255,240,210'},${0.04 + r() * 0.08})`, r() * 512, r() * 256, 3 + r() * 9, 1.5); // dokuma ve solma
  kut('#e9e2da', 0, 256, 256, 256); for (let i = 0; i < 3200; i++) kut(`rgba(${r() < 0.6 ? '30,14,6' : '255,236,214'},${r() * 0.13})`, r() * 256, 256 + r() * 256, 1 + r() * 4, 1 + r() * 3); // deri
  kut('#f2ece0', 256, 256, 256, 256); for (let y = 256; y < 512; y += 3) for (let x = 256; x < 512; x += 3) kut(`rgba(60,44,22,${((x / 3 + y / 3) % 2 ? 0.16 : 0.02) + r() * 0.08})`, x, y, 2.2, 2.2); // çuval
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; kilimDoku.set(tur, t); return t;
}

// ---- malzeme: hava (kar, ıslaklık) AYAR.malzeme'den; üstüne tüy çizgisi, kır beneği, göz ve maden parlaklığı ----
const malzemeler = new Map();
function malzeme(tur, takim, benek = false, desen = null, E = null) {
  const sakar = desen === 'sakar' || desen === 'sakar-seki', seki = desen === 'seki' || desen === 'sakar-seki', nis = tur === 'at', ad = takim ? 't' + tur : (nis ? 'a' : 'p') + (benek ? 'b' : '') + (sakar ? 's' : '') + (seki ? 'k' : ''), f = (v) => v.toFixed(4); if (malzemeler.has(ad)) return malzemeler.get(ad);
  const oz = { vertexColors: true, ...(takim ? { map: kilim(tur) } : {}) }, m = AYAR.malzeme?.('bina', oz, THREE) ?? new THREE.MeshStandardMaterial({ ...oz, roughness: 0.85 });
  const eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey?.bind(m), std = !!m.isMeshStandardMaterial;
  m.onBeforeCompile = (s, r) => {
    eski?.(s, r); s.uniforms.uDesen = { value: new THREE.Vector3(+sakar, +seki, +benek) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHp = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vHp; uniform vec3 uDesen;
      float hyH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float hyN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hyH(i), hyH(i + vec3(1, 0, 0)), f.x), mix(hyH(i + vec3(0, 1, 0)), hyH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hyH(i + vec3(0, 0, 1)), hyH(i + vec3(1, 0, 1)), f.x), mix(hyH(i + vec3(0, 1, 1)), hyH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`);
    if (!takim) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float post = smoothstep(0.9, 1.0, vColor.a), ip = smoothstep(0.6, 0.72, vColor.a) * (1.0 - post);
        float t1 = hyN(vHp * vec3(210.0, 210.0, 46.0)), t2 = hyN(vHp * vec3(34.0, 40.0, 17.0) + 4.0);
        diffuseColor.rgb *= 1.0 + post * ((t1 - 0.5) * 0.2 + (t2 - 0.5) * 0.16) + ip * (hyN(vHp * vec3(260.0, 60.0, 200.0)) - 0.5) * 0.6;
        ${nis ? `if (uDesen.z > 0.5) { // kır: koyu ağ içinde açık yuvarlak benek
          vec3 q = vHp * 9.0 + 0.55 * vec3(hyN(vHp * 13.0), hyN(vHp * 13.0 + 7.0), hyN(vHp * 13.0 + 19.0)); vec3 qi = floor(q); float en = 9.0;
          for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) { vec3 h = qi + vec3(i, j, k); h += 0.2 + 0.6 * vec3(hyH(h), hyH(h + 5.3), hyH(h + 11.7)); en = min(en, dot(h - q, h - q)); }
          float gv = smoothstep(0.55, 0.85, vHp.y) * (1.0 - smoothstep(0.35, 0.95, vHp.z)); diffuseColor.rgb *= mix(1.0, mix(1.1, 0.56, smoothstep(0.08, 0.46, en)), post * gv * (0.45 + 0.55 * smoothstep(0.3, -0.6, vHp.z))); }
        { float kil = (t1 - 0.5) * 0.02 + (t2 - 0.5) * 0.035; vec2 bs = vHp.yz - vec2(${f(E.P[1])}, ${f(E.P[2])}); float s1 = dot(bs, vec2(${f(E.d[1])}, ${f(E.d[2])})) / ${f(E.H)}, t0 = dot(bs, vec2(${f(E.n[1])}, ${f(E.n[2])})) / ${f(E.H)}, ax = abs(vHp.x + 0.006 * sin(s1 * 21.0)) / ${f(E.H)};
          float en = 0.011 + 0.021 * exp(-(s1 - 0.15) * (s1 - 0.15) / 0.0016) + 0.007 * sin(s1 * 26.0 + 1.0) + 0.012 * smoothstep(0.34, 0.46, s1); // akıtma: alında yıldız, burna inen şerit
          float ak = uDesen.x * smoothstep(0.004, -0.004, ax - en + kil * 0.35) * smoothstep(0.085, 0.11, s1) * (1.0 - smoothstep(0.5, 0.515, s1)) * smoothstep(0.0, 0.02, t0) * step(1.3, vHp.y);
          float sk = uDesen.y * smoothstep(0.008, -0.008, vHp.y - (vHp.z > 0.0 ? 0.25 : 0.34) + kil * 2.0 + 0.018 * sin(atan(vHp.x - sign(vHp.x) * 0.15, vHp.z - (vHp.z > 0.0 ? 0.49 : -0.76)) * 2.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82, 0.79, 0.73) * (0.9 + 0.2 * t1), post * max(ak, sk)); }` : ''} }`);
    if (std) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      ${takim ? 'roughnessFactor = vColor.a < 0.1 ? 0.12 : vColor.a < 0.4 ? 0.34 : roughnessFactor;' : 'roughnessFactor = vColor.a < 0.1 ? 0.06 : vColor.a > 0.9 ? 0.62 : vColor.a > 0.6 ? 0.55 : 0.5;'}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${takim ? 'if (vColor.a > 0.1 && vColor.a < 0.4) metalnessFactor = 0.75;' : ''}`);
  };
  m.customProgramCacheKey = () => (anahtar ? anahtar() : '') + 'binek4' + (takim ? 't' : nis ? 'a' : 'p');
  malzemeler.set(ad, m); return m;
}

// ---- dağ yükü (katıra bağlanan ikmal): iki seyahat hurcu, mat rulosu, bidon, ip ----
let yukGeo = null;
function yukGeometrisi() {
  if (yukGeo) return yukGeo; const P = [], N = [], K = [], m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), c = new THREE.Color();
  const ekle = (g0, renk, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, desen = null) => { const g = g0.index ? g0.toNonIndexed() : g0; g.applyMatrix4(m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); c.set(renk); if (desen) desen(c, p.getX(i), p.getY(i), p.getZ(i)); c.multiplyScalar(0.72 + 0.28 * smo(-0.6, 0.6, n.getY(i))); K.push(c.r, c.g, c.b); } };
  for (const [s, r] of [[1, '#7a3a20'], [-1, '#2c4452']]) {
    ekle(new THREE.CapsuleGeometry(0.155, 0.42, 6, 18), r, s * 0.335, 1.415, -0.06, Math.PI / 2, 0, 0, 0.88, 1, 1.12, (c, x, y, z) => c.multiplyScalar(0.86 + 0.14 * Math.sin(z * 38 + x * 9) * Math.sin(y * 30)));
    for (const z of [-0.22, 0.1]) ekle(new THREE.TorusGeometry(0.158, 0.009, 5, 22), '#1b1b1d', s * 0.335, 1.415, z, 0, 0, 0, 0.89, 1.0, 1.6);
    ekle(new THREE.TorusGeometry(0.06, 0.01, 5, 10, Math.PI), '#1b1b1d', s * 0.335, 1.585, -0.06, 0, Math.PI / 2, 0);
  }
  ekle(new THREE.CylinderGeometry(0.105, 0.105, 0.66, 18), '#b8923a', 0, 1.735, -0.2, 0, 0, Math.PI / 2); ekle(new THREE.TorusGeometry(0.05, 0.012, 4, 14), '#8a6a1c', 0.332, 1.735, -0.2, 0, Math.PI / 2, 0); ekle(new THREE.TorusGeometry(0.05, 0.012, 4, 14), '#8a6a1c', -0.332, 1.735, -0.2, 0, Math.PI / 2, 0);
  ekle(new THREE.CapsuleGeometry(0.12, 0.3, 5, 14), '#47593c', 0, 1.725, 0.06, 0, 0, Math.PI / 2, 1, 1, 1);
  for (const x of [-0.2, 0.2]) { ekle(new THREE.TorusGeometry(0.13, 0.008, 4, 18), '#e9e2cf', x, 1.725, -0.07, 0, Math.PI / 2, 0, 1.9, 1.05, 1); }
  ekle(new THREE.TorusKnotGeometry(0.075, 0.013, 50, 5, 1, 7), '#c9b88f', 0.12, 1.862, 0.04, Math.PI / 2 - 0.3, 0, 0);
  yukGeo = new THREE.BufferGeometry(); yukGeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); yukGeo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); yukGeo.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); yukGeo.computeBoundingSphere(); return yukGeo;
}

// ---- bacak çözümü: ayak bileğinin (y, z) yerine göre eklem açıları; +açı geriye ----
const aci = (y, z) => { const a = Math.atan2(z, y); return a < 0 ? a + PI2 : a; };
function bacakKur(E, ust, orta, incik, alt) { // ön: orta = null (iki kemik) · arka: üç kemik, diz ve ökçe birlikte bükülür
  const y = (i) => E[i][1], z = (i) => E[i][2];
  if (orta === null) {
    const l1 = Math.hypot(y(incik) - y(ust), z(incik) - z(ust)), l2 = Math.hypot(y(alt) - y(incik), z(alt) - z(incik)), a1 = aci(y(incik) - y(ust), z(incik) - z(ust)), a2 = aci(y(alt) - y(incik), z(alt) - z(incik));
    return { y0: y(alt), z0: z(alt), coz(ty, tz, o) { const dy = ty - y(ust), dz = tz - z(ust), D = Math.min((l1 + l2) * 0.9998, Math.max(0.35, Math.hypot(dy, dz))), k = Math.PI - Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - D * D) / (2 * l1 * l2)))), al = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D)))), f1 = aci(dy, dz) - al; o[0] = f1 - a1; o[1] = f1 + k - a2 - o[0]; o[2] = 0; } };
  }
  const T = [], vA = [y(orta) - y(ust), z(orta) - z(ust)], vB = [y(incik) - y(orta), z(incik) - z(orta)], vC = [y(alt) - y(incik), z(alt) - z(incik)], don = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
  for (let i = 0; i <= 48; i++) { const f = -0.42 + i * 0.045, b = don(vB, f), c = don(vC, f - f * 1.08), py = vA[0] + b[0] + c[0], pz = vA[1] + b[1] + c[1]; T.push([Math.hypot(py, pz), aci(py, pz), f]); }
  let bas = 0; for (let i = 1; i < T.length; i++) if (T[i][0] > T[bas][0]) bas = i; // en uzun hâlden sonrası tekdüze kısalır
  return { y0: y(alt), z0: z(alt), coz(ty, tz, o) { const dy = ty - y(ust), dz = tz - z(ust), D = Math.hypot(dy, dz); let i = bas; while (i < T.length - 2 && T[i + 1][0] > D) i++; const t = Math.min(1, Math.max(0, (T[i][0] - D) / (T[i][0] - T[i + 1][0] || 1))), f = T[i][2] + (T[i + 1][2] - T[i][2]) * t; o[0] = aci(dy, dz) - (T[i][1] + (T[i + 1][1] - T[i][1]) * t); o[1] = f; o[2] = -f * 1.08; } };
}

// yürüyüşler: yerde kalma oranı, ayakların evresi [sol arka, sol ön, sağ arka, sağ ön], adım boyu, kaldırış, gövde salınımı
const YURUYUS = {
  yuru: { yer: 0.62, evre: [0, 0.25, 0.5, 0.75], boy: (v) => 1.0 + 0.32 * v, kaldir: 0.1, sal: 0.014, egil: 0.012, vurus: 4 },
  tiris: { yer: 0.44, evre: [0, 0.5, 0.5, 0], boy: (v) => 1.55 + 0.21 * v, kaldir: 0.17, sal: 0.034, egil: 0.008, vurus: 2 },
  dortnala: { yer: 0.3, evre: [0, 0.42, 0.13, 0.56], boy: (v) => 2.3 + 0.24 * v, kaldir: 0.24, sal: 0.055, egil: 0.075, vurus: 3 },
};

export function binekOlustur(tur = 'at', renkHex = null, { yuklu = false, desen = null, sade = false } = {}) {
  const esek = tur === 'esek', katir = tur === 'katir', olcek = esek ? 0.77 : katir ? 0.91 : 1.0, anaRenk = renkHex ?? (esek ? '#7d7973' : katir ? '#5d4230' : '#6c3920');
  const grup = new THREE.Group(); grup.name = esek ? 'esek' : katir ? 'katir' : 'at'; grup.rotation.order = 'YXZ';
  const kok = new THREE.Group(); kok.scale.setScalar(olcek); grup.add(kok);
  let K = null, E = null, B = null, deri = null, takim = null, yukMesh = null, yukAcik = !!yuklu, katman = -1, otlaAci = null, katmanlar = null;
  const rast = Math.random() * 100;

  const hazir = hayvanVerisi(tur).then((V) => {
    E = V.bas.eklem; const kemik = V.bas.kemik.map((ad, i) => { const b = new THREE.Bone(), u = V.bas.ust[i]; b.name = ad; b.position.set(...E[i].map((v, a) => v - (u >= 0 ? E[u][a] : 0))); return b; });
    kemik.forEach((b, i) => { if (V.bas.ust[i] >= 0) kemik[V.bas.ust[i]].add(b); }); K = Object.fromEntries(kemik.map((b) => [b.name, b])); kok.add(K.govde);
    const iskelet = new THREE.Skeleton(kemik, E.map((p) => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]))), kimlik = new THREE.Matrix4();
    const ag = (ad, renk, m) => { const a = V.ag[ad], g = new THREE.BufferGeometry(); for (const [k, o] of Object.entries(a.ozn)) g.setAttribute(k, o); g.setAttribute('color', renk); g.setIndex(a.dizin); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0.25), 1.75); const q = new THREE.SkinnedMesh(g, m); q.name = grup.name + '_' + ad; q.boundingSphere = g.boundingSphere.clone(); q.boundingBox = new THREE.Box3(new THREE.Vector3(-0.6, 0, -1.2), new THREE.Vector3(0.6, 2.3, 1.7)); q.bind(iskelet, kimlik); q.castShadow = !sade; q.receiveShadow = !mobilMi(); kok.add(q); return q; };
    const t = C(anaRenk), kir = tur === 'at' && t.r > 0.42 && t.g > 0.4;
    deri = ag('deri', postBoya(V, tur, anaRenk, desen), malzeme(tur, false, kir, desen, V.bas.basEksen)); takim = ag('takim', takimBoya(V, tur), malzeme(tur, true)); katmanlar = { deri: V.ag.deri.katman, takim: V.ag.takim.katman };
    B = { ol: bacakKur(E, 9, null, 10, 11), or: bacakKur(E, 12, null, 13, 14), al: bacakKur(E, 15, 16, 17, 18), ar: bacakKur(E, 19, 20, 21, 22) };
    // otlarken burnun yere değdiği boyun açısı
    const uc = V.bas.basEksen, m0 = [0, uc.P[1] + uc.d[1] * 0.53 * uc.H, uc.P[2] + uc.d[2] * 0.53 * uc.H], burunY = (a) => { let y = m0[1], z = m0[2]; for (const [i, r] of [[3, 0.75 - 1.5 * a], [2, 0.5 * a], [1, a]]) { const dy = y - E[i][1], dz = z - E[i][2]; y = E[i][1] + dy * Math.cos(r) - dz * Math.sin(r); z = E[i][2] + dy * Math.sin(r) + dz * Math.cos(r); } return y; };
    let a0 = 0.4, a1 = 2.0; for (let i = 0; i < 20; i++) { const a = (a0 + a1) / 2; if (burunY(a) > 0.06) a0 = a; else a1 = a; } otlaAci = a0;
    if (katir || yuklu) { yukMesh = new THREE.Mesh(yukGeometrisi(), AYAR.malzeme?.('bina', { vertexColors: true }, THREE) ?? new THREE.MeshLambertMaterial({ vertexColors: true })); yukMesh.position.y = -E[0][1]; yukMesh.castShadow = !sade; yukMesh.visible = yukAcik; K.govde.add(yukMesh); }
    katmanSec(sade ? 40 : 0); api.animasyon(0.001, { hiz: 0 }); grup.updateMatrixWorld(true);
  }).catch((h) => console.warn('hayvan modeli yüklenemedi', h));

  function katmanSec(mesafe) { const mob = mobilMi(), k = mesafe < (mob ? 4 : 20) && !sade ? (mob ? 1 : 0) : mesafe < (mob ? 22 : 55) ? 1 : 2; if (k === katman || !deri) return; katman = k; deri.geometry.setDrawRange(...katmanlar.deri[k]); takim.geometry.setDrawRange(...katmanlar.takim[k]); }

  let faz = Math.random(), zam = Math.random() * 50, otlan01 = 0, kulakZ = 0, kulakH = 0, yavas = 0, yurAd = 'yuru', gec = 0; const o = [0, 0, 0], sonra = { by: 0, bz: 0 };
  const ayak = (b, Kk, evre, Y, A, siddet, on, by, pitch) => { // tek bacak: evreye göre hedef, çözüm, toynak açısı
    let t = (faz + evre) % 1, z = 0, kal = 0, toy = 0;
    if (t < Y.yer) { const u = t / Y.yer; z = A * (1 - 2 * u); toy = 0.5 * smo(0.8, 1, u); kal = 0.03 * smo(0.85, 1, u); } else { const u = (t - Y.yer) / (1 - Y.yer), s = u * u * (3 - 2 * u); z = -A + 2 * A * s; kal = Y.kaldir * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.94 + 0.06)), 0.9) * (1 - 0.25 * u) + 0.03 * (1 - u); toy = 0.5 * (1 - u) + 1.05 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - u * 0.55) - 0.16 * smo(0.75, 1, u); }
    z *= siddet; kal *= siddet; toy *= siddet; let ty = b.y0 + kal - by, tz = b.z0 + z + (on ? 0.02 : -0.02) * siddet; const dy = ty - E[0][1], cp = Math.cos(-pitch), sp = Math.sin(-pitch), yy = dy * cp - tz * sp; tz = dy * sp + tz * cp; ty = yy + E[0][1];
    b.coz(ty, tz, o); K[Kk[0]].rotation.x = o[0]; K[Kk[1]].rotation.x = o[1]; if (Kk.length > 3) { K[Kk[2]].rotation.x = o[2]; K[Kk[3]].rotation.x = toy - pitch - o[0] - o[1] - o[2]; } else K[Kk[2]].rotation.x = toy - pitch - o[0] - o[1];
  };

  const api = {
    grup, tur, hazir, ad: esek ? 'Eşek' : katir ? 'Katır' : 'At',
    hizYuru: esek ? 3.2 : katir ? 3.8 : 4.2, hizTiris: esek ? 5.2 : katir ? 6.4 : 7.4, hizDortnala: esek ? 7.6 : katir ? 9.4 : 11.8, biniciY: 1.62 * olcek, olcek, faz: () => faz,
    yukAyarla(acik) { yukAcik = !!acik; if (yukMesh) yukMesh.visible = yukAcik; },
    kemikler: () => K,
    animasyon(dt, { hiz = 0, adimCb = null, mesafe = 0, otlan = true } = {}) {
      if (!K) return; katmanSec(mesafe); if (mesafe > 80) return; zam += dt; // uzaktaki de en hafif katmana geçer
      const v = Math.abs(hiz) / olcek, hedef = v > 0.16 ? 1 : 0; yavas += (hedef - yavas) * Math.min(1, dt * 6); if (yavas < 0.004) yavas = 0;
      if (hedef) { yurAd = v > 7.6 ? 'dortnala' : v > 3.2 ? 'tiris' : 'yuru'; }
      const Y = YURUYUS[yurAd]; gec += ((yurAd === 'dortnala' ? 1 : 0) - gec) * Math.min(1, dt * 4);
      if (v > 0.05) { const L = Y.boy(v), once = Math.floor(faz * Y.vurus); faz = faz + (dt * v * Math.sign(hiz || 1)) / L; if (adimCb && Math.floor(faz * Y.vurus) !== once) adimCb(yurAd); faz = ((faz % 1) + 1) % 1; }
      const A = Math.min(0.43, (Y.yer * Y.boy(Math.max(v, 0.6))) / 2), g = faz * PI2, dn = yurAd === 'dortnala';
      // otlama: aralıklı, başını indirir; ağır ağır çiğner
      const ist = otlan && !hedef && Math.sin(zam * 0.13 + rast) > -0.15 ? 1 : 0; otlan01 += (ist - otlan01) * Math.min(1, dt * 1.3); if (hedef) otlan01 *= Math.max(0, 1 - dt * 5); const ot = otlan01 * otlan01 * (3 - 2 * otlan01);
      const by = (dn ? -0.03 + Y.sal * Math.sin(g + 0.6) : Y.sal * Math.cos(2 * g + (yurAd === 'tiris' ? 0.9 : 0.4)) - 0.012) * yavas - 0.02 * ot + 0.003 * Math.sin(zam * 1.5) * (1 - yavas), pitch = (dn ? Y.egil * Math.sin(g + 2.2) : Y.egil * Math.sin(2 * g)) * yavas + 0.035 * ot;
      K.govde.position.y = E[0][1] + by; K.govde.rotation.x = pitch; K.govde.rotation.z = yurAd === 'yuru' ? 0.018 * Math.sin(g) * yavas : 0;
      const Z = Math.max(0, yavas), kay = 1 - Z; // dururken: ayaklar altta, ara sıra bir arka ayak dinlenir
      ayak(B.al, ['butL', 'baldirL', 'arkaIncikL', 'arkaBilekL'], Y.evre[0], Y, A, Z, false, by, pitch); ayak(B.ol, ['kolL', 'incikL', 'bilekL'], Y.evre[1], Y, A, Z, true, by, pitch);
      ayak(B.ar, ['butR', 'baldirR', 'arkaIncikR', 'arkaBilekR'], Y.evre[2], Y, A, Z, false, by, pitch); ayak(B.or, ['kolR', 'incikR', 'bilekR'], Y.evre[3], Y, A, Z, true, by, pitch);
      const din = smo(0.35, 0.6, Math.sin(zam * 0.09 + rast * 2)) * kay * (1 - ot * 0.5); if (din > 0.01) { K.butR.rotation.x -= 0.16 * din; K.baldirR.rotation.x += 0.34 * din; K.arkaIncikR.rotation.x -= 0.2 * din; K.arkaBilekR.rotation.x += 0.5 * din; }
      // boyun ve baş
      const bak = Math.sin(zam * 0.31 + rast) * Math.sin(zam * 0.17 + rast * 3) * kay * (1 - ot), sal = yurAd === 'yuru' ? 0.045 * Math.sin(2 * g + 0.5) : dn ? 0.1 * Math.sin(g + 1.2) : 0.012 * Math.sin(2 * g), uz = gec * 0.3 * yavas, cig = ot * 0.03 * Math.sin(zam * 5.2);
      K.boyun1.rotation.set((sal * 0.6 + uz) * yavas + (otlaAci - 0.02 * by) * ot + 0.02 * Math.sin(zam * 0.7) * kay - pitch, bak * 0.32, 0); K.boyun2.rotation.set(sal * 0.4 * yavas + otlaAci * 0.5 * ot, bak * 0.3, 0); K.bas.rotation.set(-sal * 0.8 * yavas - uz * 0.75 + (0.75 - 1.5 * otlaAci) * ot + cig, bak * 0.35, 0.05 * bak);
      if ((kulakZ -= dt) < 0) { kulakZ = 0.7 + Math.random() * 3; kulakH = Math.random() < 0.6 ? (Math.random() - 0.5) * 1.1 : 0; } const kl = K.kulakL.rotation, kr = K.kulakR.rotation, kh = -0.5 * gec * yavas, kd = Math.min(1, dt * 9); kl.x += (kh - kl.x) * kd; kr.x += (kh - kr.x) * kd; kl.y += (kulakH - kl.y) * kd; kr.y += (kulakH * 0.4 - kr.y) * kd;
      // kuyruk: dururken savurur, koşarken geriye kalkar
      const kk = 0.12 * yavas + 0.62 * gec * yavas, sv = Math.sin(zam * 2.1 + rast) * smo(-0.2, 0.7, Math.sin(zam * 0.43 + rast)); K.kuyruk1.rotation.set(kk + 0.04 * Math.sin(g * 2) * yavas, 0, sv * 0.2 * kay); K.kuyruk2.rotation.set(kk * 0.35 - 0.1 * yavas, 0, Math.sin(zam * 2.1 + rast - 0.7) * 0.26 * kay + 0.07 * Math.sin(g) * yavas); K.kuyruk3.rotation.set(-kk * 0.35, 0, Math.sin(zam * 2.1 + rast - 1.4) * 0.3 * kay + 0.1 * Math.sin(g - 0.8) * yavas);
    },
  };
  return api;
}
