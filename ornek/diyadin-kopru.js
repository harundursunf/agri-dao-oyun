// Diyadin'in iki doğal taş köprüsü (Köprüçermik ve Kudret) ile aralarındaki travertenli dar vadi. Kodla çizim.
// Yer: uydudan (y-kaplica.jpg). Ölçü: S. Polat'ın traverten köprüleri makalesi (araclar/ilce/diyadin/KAYNAKLAR.md): Köprüçermik yatağı girişte 9,5 m, çıkışta 21 m, kemer altı sudan ~4 m;
//   Kudret girişte 10 m ve önü düşmüş bloklu, çıkış ağzı 30 m geniş, kalınlık en çok 12 m, üstünden Diyadin yolu geçer. Renk ve biçim videodan (a 115–130, b 216–276, f 1060–1260):
//   doğu yaka yayvan, boz-bej traverten sırtı; batı yaka dik, kızılca kaya; ağızların üstünde sarkık perde; Kudret'in yanında beyaz-sarı-pas akıntı; su boyunda yeşil şerit.
// Arazi bir yükseklik ağıdır, köprünün altı boşaltılamaz: vadi iki ağza kadar oyulur (araclar/ilce/diyadin/duz-kaplica.mjs), ağız burada kaya yüzü + içeri doğru kararan kısa girinti olarak çizilir.
//   Yolun bastığı düğümlere dokunulmadığı için ağızlar gerçeğinden 10–30 m dışarıdadır (Kudret'in güney ağzı ~30 m, öbürleri ~5–25 m).
// Tahmin: kaya yüzlerinin girinti çıkıntısı, düşmüş blokların tek tek yeri, güney ve doğu uçtaki kıyıların yüksekliği, suyun rengi (videoda baharda boz, yazın yeşil-mavi: yaz seçildi).
//   tasKopruVeri(sehir): yeraltındaki nehir parçasını ve vadideki şeridi listeden çıkarır; köy verisi (koyler.json) için tasKopruDere(dereler) aynı işi yapar.
//   tasKopruBos(x, z): ot, kaya, ağaç konmaz.  tasKopruKur(zemin, { mobil }) → { grup, sayi, engel, yuruY }.
// Ortak parçalar (tasMalzeme, Kabuk, otMalzeme) kaplıca modülünde de kullanılır.
import * as THREE from './lib/three.module.js';
import { HAVA_U, KAR_FOTO, KAR_RENK_GLSL } from './stiller/ortak.js';
import { doku } from './varlik.js';

export const TASKOPRU_YER = [{ ad: 'Kudret Köprüsü', x: -2070, z: 4760, r: 260 }, { ad: 'Köprüçermik Köprüsü', x: -2010, z: 5060, r: 260 }];

// ===== vadi ekseni: duz-kaplica.mjs'teki VADI ile aynı ([x, z, su yarı eni], akış yönünde; W: su kotu) =====
export const VADI = {
  orta: { p: [[-2034, 5005, 8], [-2044, 4999, 8], [-2056.5, 4984, 7.2], [-2070, 4962, 7.5], [-2091, 4934, 8], [-2120, 4909, 9], [-2138, 4887, 12.5], [-2142, 4863, 14], [-2135, 4843, 11], [-2121, 4826, 8], [-2109, 4812, 7], [-2105, 4801, 5.6], [-2104, 4791, 5.2]], W0: 1922.6, W1: 1920.9, sol: 'yar', sag: 'yamac', agiz: [true, true] },
  guney: { p: [[-2027, 5262, 6], [-2036, 5238, 6], [-2037, 5210, 6], [-2025, 5188, 6], [-2008, 5163, 6], [-1996, 5136, 5.5], [-1991, 5116, 5], [-1990, 5104, 4.8]], W0: 1924, W1: 1923.3, sol: 'yar', sag: 'duz', agiz: [false, true] },
  dogu: { p: [[-2034, 4734, 13], [-2018, 4738, 10.5], [-1992, 4743, 8.5], [-1962, 4746, 8], [-1930, 4745, 8], [-1900, 4741, 8.5], [-1868, 4737, 9]], W0: 1920.5, W1: 1919.4, sol: 'yar', sag: 'duz', agiz: [true, false] },
};
const DUZ_EN = { guney: (s) => (s < 60 ? 14 + s * 0.2 : s < 120 ? 34 : Math.max(9, 34 - (s - 120) * 0.55)), dogu: () => 15 };
// köprü ağızları: hangi vadinin hangi ucu, kemer yüksekliği, kararan girintinin derinliği, sarkıt
const AGIZLAR = [
  { ad: 'koprucermik_cikis', v: 'orta', uc: 0, b: 5.2, derin: 4.2, sarkit: 1 },
  { ad: 'kudret_giris', v: 'orta', uc: 1, b: 6.4, derin: 3.6, sarkit: 0.25 },
  { ad: 'koprucermik_giris', v: 'guney', uc: 1, b: 5.4, derin: 5, sarkit: 0.7 },
  { ad: 'kudret_cikis', v: 'dogu', uc: 0, b: 4.8, derin: 5.5, sarkit: 0 },
];
// vadinin oyulmadan önceki arazisi (Copernicus GLO-30, 20 m ağ; düğüm başına iki hane, 36'lık, 5 cm): köprü üstleri ve yar kenarları bu kota oturur
const HAM = { x0: -2240, z0: 4660, nx: 22, nz: 34, d: 't4swskscscses0reqep2nwnqp0qoryswtet8rkogiud8skscs2rws0s8rsqup0mslem8oqqcrmscsarep8lmg4bsryrsrircrgrsr8q6n4jii0kgogpsqsqupsnwkwhad4amrgr6quqeq6q2peoilsi2fkgejakakyksjuiafudeb8a2qwqiq4piouo8ngmikihae6d4e6eqf0eueadaboaia4aaqapqpgosnommm0kaj0haeucmbeb8b6b6b4ao9u9saic8pwoknun6m2kgiwheh8h2fydwc2bwc4c6c0bobac6dofopkngm4lgkiiefmemfmh0h4fkdye0emesege4dyfghaj2pcmyl6kcjghcdyd4f8hghygqfygih8hsi0hyhci0j6keosmckcj0hsficockfahyiqhwhoi0iciujcjgj0jikeleo6lujmhsfwdgbmckfiicjij2j2iyisj0jkjujukglam8nwm6jwhceuccbccqfkicjyk2jij4j0jek0kekkl4lyn0nmmkkoi2eubyb8ckfeickckwk6jkjijukekql2lwmwoancmslqjcfmc2bac6eyiakslml0kak4kckokylimqo2pwm8lak0i0facqbwbsdogyk2lsm8lgl0l0l8lqmoo8q6sekaj8hwg8ekdidse6esgmj8lamqmim0lum6munypss0uahmgmfce0deeggwj8i6hciak6mknen2mwnco8pcratmvkgof8eof6gkigl4noo4n6lijylinmoao2nyoopmritev6fwf4fohijum0ogqus8rmosl8m0o8pap4oqp4purcswuifcgmiwl8n4ouqksatqturyoooopcq0q4pspoq2qws2tiiqkqmwokpmqkrqt0u4uetaqmoypqq4qkqyqwqor2rosomgokqarcrqs0sitcu2uiu0ryoop2pmqmros4rircrgs4pqr8sgt6tgtasqt0tmu4u0sknymko6q0rit6skrkrgryr0sat2tctetcscsit8tkt4romykkmgouqosmtgsgrkrmresksysqsksmros2sqsorwqalqiikcncpmritmtcryriqwrwrsr6qqqkqmrsrwraq8ogjqfuh8l8ompwrstqtcsapwqqqkpwp8p4q0raqqpgo2m4h6e2fgjgn8ompus2tataoqpap8oknwnypmqopgnelgjcemcyeii6lsnio6pwsiu4ncncn6mqmgn2oupinyl2hwf0d6dkfmiekymunyp6r0t8mmm4lolalcm8nmnmlyiufgd6d4f0hajel6mqnmokpys6mclakkk6kelcm4lcjmgodscudogqj4kqlumwnao0p4qwlwl4k8jgj8jykkjghqfcd8cocugaiukilomsn6nmo8pml6kkjsisi0i8ikheg0eccycqcmeygyikk2lwmon6nmoikajqj8i2gog6g4fcegdkcwcwcucudqf4hakelsmsnank' };
// yolun %11'e indirildiği düğümler (duz-kaplica.mjs'teki YOL_KOT ile aynı; anahtar x/20,z/20)
export const YOL_KOT = {"-108,236":1946.5,"-108,237":1944.3,"-107,236":1944.4,"-107,237":1942.9,"-106,236":1942.3,"-106,237":1940.9,"-105,236":1940.2,"-105,237":1939,"-105,238":1935.9,"-104,236":1938.4,"-104,237":1937.6,"-104,238":1935.9,"-104,239":1933.8,"-104,240":1930,"-103,238":1935,"-103,239":1934,"-103,240":1932.1,"-102,239":1928.8,"-101,248":1938.5,"-100,247":1940.2,"-100,249":1940.2,"-100,250":1939.2,"-99,248":1940.6,"-99,249":1942,"-99,250":1942.8,"-99,251":1943.4,"-99,252":1944.8,"-98,251":1945.3};
const _ham = (() => { const o = new Float32Array(HAM.nx * HAM.nz); for (let i = 0; i < o.length; i++) o[i] = 1900 + parseInt(HAM.d.slice(i * 2, i * 2 + 2), 36) / 20; for (const k in YOL_KOT) { const [i, j] = k.split(',').map(Number); o[(j - HAM.z0 / 20) * HAM.nx + i - HAM.x0 / 20] = YOL_KOT[k]; } return o; })();
export function hamY(x, z) { const fx = Math.min(Math.max((x - HAM.x0) / 20, 0), HAM.nx - 1.000001), fz = Math.min(Math.max((z - HAM.z0) / 20, 0), HAM.nz - 1.000001), i = Math.floor(fx), j = Math.floor(fz), s = fx - i, t = fz - j, k = j * HAM.nx + i, A = _ham[k], B = _ham[k + 1], C = _ham[k + HAM.nx], D = _ham[k + HAM.nx + 1]; return s + t <= 1 ? A + (B - A) * s + (C - A) * t : D + (C - D) * (1 - s) + (B - D) * (1 - t); }
const YOL = [[-2300, 4778], [-2274.7, 4760.1], [-2236.2, 4725.4], [-2210.3, 4719.5], [-2123.7, 4724.7], [-2105.2, 4727.6], [-2094.1, 4735.7], [-2088.2, 4743.1], [-2073.4, 4769.7], [-2051.9, 4808], [-2043.8, 4855.9], [-2042.3, 4892.1], [-2020.1, 4940], [-1999.5, 4958.9], [-1985.6, 4972.7], [-1962.6, 4982.8]]; // Diyadin yolu: kabuk altına girer
const PATIKA = [[-2020.1, 4940], [-1985.3, 5009.3], [-1946.9, 5107.4], [-1913.1, 5146.2]];

// ===== yardımcılar =====
export const kis = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const yum = (a, b, v) => { const t = kis((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rastgele = (t) => () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
const _h = (i, j) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const gur = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (_h(i, j) * (1 - a) + _h(i + 1, j) * a) * (1 - b) + (_h(i, j + 1) * (1 - a) + _h(i + 1, j + 1) * a) * b; };
export const yolaUzak = (x, z, p) => { let e = 1e18; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], dx = bx - ax, dz = bz - az, t = kis(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)), u = x - ax - dx * t, w = z - az - dz * t; e = Math.min(e, u * u + w * w); } return Math.sqrt(e); };
const _c = new THREE.Color(), _renk = new Map();
export const rgb = (h) => { let r = _renk.get(h); if (!r) { _c.set(h); _renk.set(h, (r = [_c.r, _c.g, _c.b])); } return r; };
export const kar3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const carp = (a, k) => a.map((v) => v * k);

// Ağ kurucu. Köşe: yer, renk (doğrusal), A = [görünürlük, su, akıntı, ot], B = [yol boyu (m), kaynama, kaya dokusu, sıcak]
export class Kabuk {
  constructor() { this.p = []; this.c = []; this.a = []; this.b = []; this.i = []; }
  get n() { return this.p.length / 3; }
  v(x, y, z, renk, a = [1, 0, 0, 0], b = [0, 0, 1, 0]) { this.p.push(x, y, z); this.c.push(renk[0], renk[1], renk[2]); this.a.push(a[0], a[1], a[2], a[3]); this.b.push(b[0], b[1], b[2], b[3]); return this.p.length / 3 - 1; }
  // üçgen; yön (nx, ny, nz) dışarısı
  u(a, b, c, nx = 0, ny = 1, nz = 0) { const p = this.p, A = a * 3, B = b * 3, C = c * 3, ex = p[B] - p[A], ey = p[B + 1] - p[A + 1], ez = p[B + 2] - p[A + 2], fx = p[C] - p[A], fy = p[C + 1] - p[A + 1], fz = p[C + 2] - p[A + 2], d = (ey * fz - ez * fy) * nx + (ez * fx - ex * fz) * ny + (ex * fy - ey * fx) * nz; if (d < 0) this.i.push(a, c, b); else this.i.push(a, b, c); }
  d(a, b, c, e, nx, ny, nz) { this.u(a, b, c, nx, ny, nz); this.u(a, c, e, nx, ny, nz); }
  // düzenli ağın dörtgeni: sarım yönü sabit (a→b boyuna, a→e sağa); sarkan yüzde de ters dönmez
  s(a, b, c, e) { this.i.push(a, c, b, a, e, c); }
  geo(K) {
    const g = new THREE.BufferGeometry(), p = new Float32Array(this.p.length); for (let i = 0; i < p.length; i += 3) { p[i] = this.p[i] - K[0]; p[i + 1] = this.p[i + 1] - K[1]; p[i + 2] = this.p[i + 2] - K[2]; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3)); g.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(this.a), 4)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(this.b), 4));
    g.setIndex(new THREE.BufferAttribute(this.n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }
}
// birim küreden bozulmuş kaya bloğu; inc: bölme (0: 20, 1: 80 üçgen)
const _ico = []; const ico = (n) => (_ico[n] ??= (() => { const g = new THREE.IcosahedronGeometry(1, n), P = g.attributes.position, m = new Map(), V = [], I = []; for (let i = 0; i < P.count; i++) { const q = [P.getX(i), P.getY(i), P.getZ(i)], k = q.map((v) => v.toFixed(3)).join(); if (!m.has(k)) { m.set(k, V.length); V.push(q); } I.push(m.get(k)); } return { V, I }; })());
export function blok(K, x, y, z, r, tohum, renk, { inc = 1, yas = 0.7, ot = 0, kaya = 1, sicak = 0 } = {}) {
  const { V, I } = ico(inc), R = rastgele(tohum), a = R() * 6.28, ca = Math.cos(a), sa = Math.sin(a), e = 0.75 + R() * 0.6, f = yas * (0.8 + R() * 0.45), o = R() * 50;
  const N = V.map(([vx, vy, vz], i) => { const g = 0.74 + 0.5 * _h(i * 7 + tohum, 3) * 0.5 + 0.32 * gur(vx * 1.7 + o, vz * 1.7 + vy * 1.3 + o), qx = vx * e * r * g, qy = Math.max(-0.45, vy) * f * r * g, qz = (vz / e) * r * g; return [x + qx * ca - qz * sa, y + qy, z + qx * sa + qz * ca, vy]; });
  for (const i of I) { const q = N[i]; K.i.push(K.v(q[0], q[1], q[2], carp(renk, 0.72 + 0.34 * (q[3] * 0.5 + 0.5)), [1, 0, 0, q[3] > 0.5 ? ot : 0], [q[0] + q[2], 0, kaya, sicak])); } // köşeler ayrı: yüzleri keskin
}

// ===== malzeme: traverten, kaya, akıntı, ot, su (kaynayan göz dâhil) ve kar tek gölgelendiricide =====
const glslRenk = (h) => `vec3(${rgb(h).map((v) => v.toFixed(4)).join(', ')})`;
export const SAAT = { value: 0 }; let _tas = {};
export const saatIlerlet = () => { SAAT.value = (performance.now() / 1000) % 4000; };
export function tasMalzeme(mobil = false) {
  if (_tas[mobil]) return _tas[mobil];
  const bos = new THREE.DataTexture(new Uint8Array([107, 107, 107, 255]), 1, 1); bos.colorSpace = THREE.SRGBColorSpace; bos.needsUpdate = true;
  const U = { tKaya: { value: bos }, uSaat: SAAT, uKar: HAVA_U.kar, uIslak: HAVA_U.islaklik, tKarFoto: KAR_FOTO.renk, uKarFotoVar: KAR_FOTO.var };
  if (typeof document !== 'undefined') doku('saray_kaya_renk').then((t) => { if (t) U.tKaya.value = t; }).catch(() => 0);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0, transparent: true, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aA, aB; varying vec4 vA, vB; varying vec3 vYer, vYon;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = aA; vB = aB; vYer = (modelMatrix * vec4(transformed, 1.0)).xyz; vYon = normalize(mat3(modelMatrix) * objectNormal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vA, vB; varying vec3 vYer, vYon; uniform sampler2D tKaya, tKarFoto; uniform float uSaat, uKar, uIslak, uKarFotoVar; float nSu = 0.0, nKar = 0.0, nIslak = 0.0, nPx = 0.0; vec2 nEgim = vec2(0.0);
      ${KAR_RENK_GLSL}
      float nH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float nN(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(nH(i), nH(i + vec2(1.0, 0.0)), u.x), mix(nH(i + vec2(0.0, 1.0)), nH(i + vec2(1.0, 1.0)), u.x), u.y); }
      float nL(vec2 p) { return dot(texture2D(tKaya, p).rgb, vec3(0.3, 0.59, 0.11)) / 0.145; }
      float nKaya(vec3 q, vec3 n, float o) { ${mobil ? 'vec3 a = abs(n); return a.y > 0.6 ? nL(q.xz / o) : a.x > a.z ? nL(q.zy / o) : nL(q.xy / o);' : 'vec3 a = pow(abs(n), vec3(4.0)); a /= a.x + a.y + a.z; return a.y * nL(q.xz / o) + a.x * nL(q.zy / o) + a.z * nL(q.xy / o);'} }
      float nDalga(vec2 p) { return nN(p * vec2(1.7, 2.1) + uSaat * vec2(0.45, 0.32)) * 0.5 + nN(p * 4.3 - uSaat * vec2(0.4, 0.75) + 7.0) * 0.5; }
      vec3 nBoz(vec3 p, vec3 n, float h) { vec3 a = dFdx(p), b = dFdy(p), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1); return normalize(abs(d) * n - sign(d) * (dFdx(h) * r1 + dFdy(h) * r2)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p = vYer.xz; vec3 yon = normalize(vYon), ham = diffuseColor.rgb, c = ham; nPx = length(fwidth(vYer)); float yakin = 1.0 - smoothstep(0.03, 0.45, nPx), orta = 1.0 - smoothstep(0.35, 3.0, nPx);
      float n0 = nN(p / 19.0 + 3.0), n1 = nN(p / 4.3 + vYer.y * 0.13 + 11.0), n2 = nN(p * 0.95 + vYer.y * 0.8), dik = 1.0 - smoothstep(0.45, 0.8, yon.y);
      float kL = clamp(nKaya(vYer, yon, 7.3), 0.2, 2.4); ${mobil ? '' : 'kL = mix(kL, kL * (0.35 + 0.65 * clamp(nKaya(vYer + 3.1, yon, 1.9), 0.2, 2.2)), yakin * 0.8);'} 
      float kat = nN(vec2(vYer.y * 1.9 + n1 * 2.2, vB.x * 0.06 + n0)); // yatay tabakalar
      c *= mix(1.0, clamp(0.4 + 0.62 * kL, 0.3, 1.7), vB.z * mix(0.5, 1.0, orta)); c *= 1.0 - 0.3 * dik * vB.z * smoothstep(0.52, 0.8, kat); c = mix(c, c * vec3(0.70, 0.72, 0.74), 0.6 * vB.z * smoothstep(0.46, 0.72, n0 * 0.55 + n1 * 0.45)); c *= 0.9 + 0.2 * n2;
      if (vA.z > 0.01) { // mineralli su izi: beyaz üstünde sarı ve pas damarlar, yamaç aşağı uzar
        float a1 = nN(vec2(vB.x * 0.45 + n1 * 2.6 + n2 * 0.7, vYer.y * 0.16)), a2 = nN(vec2(vB.x * 1.1 + n1 * 3.1 + n2, vYer.y * 0.21 + 4.0)); vec3 ak = mix(${glslRenk('#e6e0d2')}, ${glslRenk('#cdbb6e')}, smoothstep(0.5, 0.74, a1) * 0.75); ak = mix(ak, ${glslRenk('#c07f45')}, smoothstep(0.6, 0.8, a2) * 0.7);
        c = mix(c, ak * clamp(0.62 + 0.36 * kL, 0.5, 1.2), smoothstep(0.2, 0.62, vA.z + (n1 - 0.5) * 0.6)); }
      float ot = smoothstep(0.36, 0.62, vA.w + (n1 - 0.5) * 0.5 + (n2 - 0.5) * 0.3) * step(0.03, vA.w); c = mix(c, mix(${glslRenk('#65713a')}, ${glslRenk('#455a2a')}, n0 * 0.5 + n2 * 0.5) * (0.72 + 0.32 * kL), ot * 0.93);
      float ky = max(0.05, min(0.3, nPx * 0.2)); nSu = smoothstep(0.5 - ky, 0.5 + ky, vA.y + (n2 - 0.5) * 0.14); nIslak = smoothstep(0.05, 0.42, vA.y) * (1.0 - nSu); c *= (1.0 - 0.42 * nIslak) * (1.0 - 0.22 * uIslak);
      if (nSu > 0.01) { float dl = nDalga(p), derin = smoothstep(0.5, 1.0, vA.y), kb = 0.0; vec3 sr = ham * mix(1.18, 0.92, derin) * (0.92 + 0.16 * dl * orta);
        if (vB.y > 0.02) { float hl = sin((1.0 - vB.y) * 26.0 - uSaat * 5.0 + n2 * 5.0) * 0.5 + 0.5; kb = smoothstep(0.35, 0.9, vB.y + (nN(p * 3.1 + uSaat * vec2(0.9, -0.7)) - 0.5) * 0.7) * (0.4 + 0.6 * hl); sr = mix(sr, sr * 1.25 + 0.07, kb * orta); } // kaynama: ortadan yayılan halkalar
        sr = mix(sr, mix(sr * 0.6 + 0.2, ${glslRenk('#cfdade')}, 0.5 + 0.4 * n2), smoothstep(0.25, 0.75, uKar) * (1.0 - vB.w) * smoothstep(0.0, 0.42, (1.0 - derin) * 0.9 + (nN(p * 0.55 + 5.0) * 0.6 + n2 * 0.4 - 0.56) * 1.1)); c = mix(c, sr, nSu); } // kışın kıyı buzu; ortada açık su ve yüzen parçalar
      diffuseColor.rgb = c;
      if (uKar > 0.005) { float kN = nN(p * 0.065 + 4.1), yuk = smoothstep(0.42, 0.76, yon.y + (kN - 0.5) * 0.22), ort = smoothstep(0.08, 0.88, uKar + (kN - 0.5) * 0.32); nKar = mix(yuk * ort * 0.96, yuk, smoothstep(0.4, 0.74, uKar)); nKar *= (1.0 - nSu * (vB.w > 0.5 ? 1.0 : 0.8)) * (1.0 - vB.w * smoothstep(0.25, 0.6, n1 * 0.5 + vB.w * 0.4)); nKar *= smoothstep(0.01, 0.06, dot(ham, vec3(0.33))); diffuseColor.rgb = mix(diffuseColor.rgb, kisKarRengi(p), nKar); }
      diffuseColor.a = smoothstep(0.02, 0.98, vA.x + (n1 * 0.6 + n2 * 0.4 - 0.5) * 0.9 * (1.0 - abs(vA.x * 2.0 - 1.0))); if (diffuseColor.a < 0.02) discard;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, 0.55, max(nIslak * 0.8, uIslak * 0.5)), 0.36, nSu); roughnessFactor = mix(roughnessFactor, 0.9, nKar);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (nSu > 0.02 && nPx < 0.5) { float g = 0.18, d0 = nDalga(vYer.xz); nEgim = vec2(nDalga(vYer.xz + vec2(g, 0.0)) - d0, nDalga(vYer.xz + vec2(0.0, g)) - d0) / g * (0.06 + 0.11 * vB.y) * nSu * (1.0 - smoothstep(0.1, 0.5, nPx)); normal = normalize(normal - (viewMatrix * vec4(clamp(nEgim, -0.7, 0.7), 0.0, 0.0).xzyw).xyz); }
      ${mobil ? '' : 'if (nPx < 0.14) normal = nBoz(-vViewPosition, normal, (nN(vec2(vYer.x + vYer.y * 0.7, vYer.z + vYer.y * 0.9) * 2.3) * 0.05 + nN(vec2(vYer.z - vYer.y * 0.8, vYer.x + vYer.y * 0.6) * 6.1) * 0.01 * (1.0 - smoothstep(0.03, 0.08, nPx))) * vB.z * (1.0 - nSu) * (1.0 - nKar * 0.8) * (1.0 - smoothstep(0.08, 0.14, nPx)));'}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (nKar > 0.01) totalEmissiveRadiance += vec3(0.14, 0.16, 0.19) * nKar * (uKarFotoVar > 0.5 ? 0.3 : 1.0);');
  };
  m.customProgramCacheKey = () => 'diyadin-tas-7' + (mobil ? 'm' : ''); m.userData.outlineParameters = { visible: false }; return (_tas[mobil] = m);
}
// kıyı otu ve saz: çapraz iki kart; liste [x, y, z, boy, tür (0 ot, 1 saz)]. Kışın boyu kısalır, sararır.
const _ot = {};
export function otAgi(L, K, mobil) {
  const p = [], uv = [], c = [], n = [], I = [], R = rastgele(77); for (const [x, y, z, h, t] of L) { const a = R() * 3.14, e = h * (t ? 0.5 : 0.75) * (0.8 + R() * 0.5), k = 0.75 + R() * 0.4, r = t ? [2.6 * k, 2.6 * k, 1.5 * k] : [2.9 * k, 3 * k, 1.8 * k]; for (const b of mobil ? [a] : [a, a + 1.57]) { const dx = Math.cos(b) * e, dz = Math.sin(b) * e, q = p.length / 3; for (const [i, j] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(x + dx * i - K[0], y - 0.08 + h * j - K[1], z + dz * i - K[2]); uv.push(i * 0.5 + 0.5, j); c.push(...r.map((v) => v * (j ? 1 : 0.55))); n.push(0, 1, 0); } I.push(q, q + 1, q + 2, q, q + 2, q + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(I);
  let m = _ot[mobil]; if (!m) { m = _ot[mobil] = new THREE.MeshLambertMaterial({ vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide }); m.visible = false; if (typeof document !== 'undefined') doku('ot_yesil_1.png').then((t) => { if (t) { m.map = t; m.visible = true; m.needsUpdate = true; } }).catch(() => 0);
    m.onBeforeCompile = (s) => { s.uniforms.uKar = HAVA_U.kar; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uKar;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y -= uv.y * uKar * 0.3;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uKar;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.4, 0.5, 0.1))) * vec3(3.1, 2.7, 1.9), smoothstep(0.1, 0.7, uKar));'); }; m.customProgramCacheKey = () => 'diyadin-ot-2'; m.userData.outlineParameters = { visible: false }; }
  g.computeBoundingSphere(); return new THREE.Mesh(g, m);
}
// yürünen üçgenler 4 m'lik kovalarda; y(x, z) → en üstteki yüzey ya da null. suY: su üçgeninde dip payı
export function yuzeyDizin(parcalar) {
  const H = 4, kova = new Map(), T = [];
  for (const { K, bas = 0, son = Infinity, dik = 0.3 } of parcalar) for (let i = bas; i < Math.min(son, K.i.length); i += 3) {
    const [a, b, c] = [K.i[i] * 3, K.i[i + 1] * 3, K.i[i + 2] * 3], P = K.p, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], ny = uz * vx - ux * vz, l = Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx) || 1; if (ny / l < dik) continue; if (Math.max(K.a[K.i[i] * 4], K.a[K.i[i + 1] * 4], K.a[K.i[i + 2] * 4]) < 0.3) continue;
    const t = T.length; T.push([P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2], K.a[K.i[i] * 4 + 1], K.a[K.i[i + 1] * 4 + 1], K.a[K.i[i + 2] * 4 + 1]]);
    for (let q = Math.floor(Math.min(P[a], P[b], P[c]) / H); q <= Math.floor(Math.max(P[a], P[b], P[c]) / H); q++) for (let w = Math.floor(Math.min(P[a + 2], P[b + 2], P[c + 2]) / H); w <= Math.floor(Math.max(P[a + 2], P[b + 2], P[c + 2]) / H); w++) { const k = q * 65536 + w; let s = kova.get(k); if (!s) kova.set(k, (s = [])); s.push(t); }
  }
  return (x, z) => { const l = kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H)); if (!l) return null; let en = null; for (const t of l) { const [ax, ay, az, bx, by, bz, cx, cy, cz, sa, sb, sc] = T[t], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-9) continue; const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w = 1 - u - v; if (u < -0.001 || v < -0.001 || w < -0.001) continue; const y = ay * u + by * v + cy * w - 0.45 * yum(0.5, 0.9, sa * u + sb * v + sc * w); if (en === null || y > en) en = y; } return en; };
}
// engel kovası: [x0, z0, x1, z1, yarıçap] → (x, z) engelde mi
export function engelDizin(L) { const H = 8, kova = new Map(); L.forEach(([a, b, c, d, r], i) => { for (let p = Math.floor((Math.min(a, c) - r) / H); p <= Math.floor((Math.max(a, c) + r) / H); p++) for (let q = Math.floor((Math.min(b, d) - r) / H); q <= Math.floor((Math.max(b, d) + r) / H); q++) { const k = p * 65536 + q; if (!kova.has(k)) kova.set(k, []); kova.get(k).push(i); } }); return (x, z) => { for (const i of kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H)) ?? []) { const [a, b, c, d, r] = L[i], dx = c - a, dz = d - b, t = kis(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)); if (Math.hypot(a + dx * t - x, b + dz * t - z) < r) return true; } return false; }; }

// ===== vadi geometrisi =====
// eksen: Catmull-Rom, ds aralıkla; her nokta { x, z, w, tx, tz (akış), s, W, k (eğrilik, + sağa döner) }
export function eksen(v, ds) {
  const P = v.p, Q = [], al = (i) => P[kis(i, 0, P.length - 1)];
  for (let i = 0; i < P.length - 1; i++) { const [a, b, c, d] = [al(i - 1), al(i), al(i + 1), al(i + 2)], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1)); for (let k = 0; k < n; k++) { const t = k / n; Q.push([0, 1, 2].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); } } Q.push([...P.at(-1)]);
  let L = 0; const S = [0]; for (let i = 1; i < Q.length; i++) S.push((L += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]))); const n = Math.round(L / ds), O = []; let j = 0;
  for (let i = 0; i <= n; i++) { const s = (L * i) / n; while (j < S.length - 2 && S[j + 1] < s) j++; const t = kis((s - S[j]) / (S[j + 1] - S[j] || 1)); O.push({ s, x: Q[j][0] + (Q[j + 1][0] - Q[j][0]) * t, z: Q[j][1] + (Q[j + 1][1] - Q[j][1]) * t, w: Q[j][2] + (Q[j + 1][2] - Q[j][2]) * t, W: v.W0 + ((v.W1 - v.W0) * s) / L }); }
  O.forEach((o, i) => { const a = O[Math.max(0, i - 1)], b = O[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; o.tx = (b.x - a.x) / l; o.tz = (b.z - a.z) / l; }); O.forEach((o, i) => { const a = O[Math.max(0, i - 2)], b = O[Math.min(n, i + 2)]; o.k = (a.tx * b.tz - a.tz * b.tx) / (b.s - a.s || 1); }); { const k = O.map((o) => o.k), g = Math.max(1, Math.round(16 / ds)); O.forEach((o, i) => { let t = 0, m = 0; for (let q = -g; q <= g; q++) if (k[i + q] !== undefined) { t += k[i + q]; m++; } o.k = t / m; }); } O.L = L; return O;
}
const R = { boz: '#a9a194', bej: '#c9b698', ak: '#ddd3c2', kizil: '#a78a70', koyu: '#7d6b5b', cakil: '#a39a89', ot: '#6d7440', su: '#55695e' };
const renkT = (x, z, y, tur) => { const a = gur(x / 14 + 5, z / 14 + y * 0.05), b = gur(x / 4 + 31, z / 4 + y * 0.2); let c = tur === 'yar' ? kar3(rgb(R.kizil), rgb(R.koyu), a * 0.9) : kar3(rgb(R.boz), rgb(R.bej), yum(0.3, 0.7, a)); if (tur !== 'yar') c = kar3(c, rgb(R.ak), yum(0.62, 0.9, b) * 0.7); else c = kar3(c, rgb(R.bej), yum(0.55, 0.85, b) * 0.6); return c; };

// mineralli akıntı (orta vadinin doğu yamacı): Kudret'in güney ağzına yakın geniş bant, Köprüçermik çıkışında ince sızıntı. Kenarı düz değil; yukarıda kayaya karışır
const akBant = (s, L, d, x, z) => { const q = s + (gur(x / 7 + 3, z / 7) - 0.5) * 13 + (gur(x / 2.3, z / 2.3 + 9) - 0.5) * 4, u = d + (gur(x / 6 + 21, z / 6) - 0.5) * 16; return Math.max(yum(L - 64, L - 50, q) * (1 - yum(L - 27, L - 14, q)), 0.8 * yum(4, 10, q) * (1 - yum(20, 30, q))) * (1 - yum(20, 40, u)); };
function vadiKur(ad, Y, K, mobil) {
  const v = VADI[ad], E = eksen(v, mobil ? 8 : 3.6), kup = (x, z) => yolaUzak(x, z, YOL) < 7.4 || yolaUzak(x, z, PATIKA) < 5.6, n = E.length, yonler = [[-1, v.sol], [1, v.sag]], ek = [];
  // yan kesitin noktaları (su kenarından uzaklık, dışa doğru): [uzaklık, tür]
  const yan = { yar: mobil ? [2.4, 5, 5.6, 7, 13] : [1.4, 2.8, 4.4, 5, 5.3, 5.6, 6.1, 7.2, 9.5, 13], yamac: mobil ? [2.4, 5, 10, 17, 25, 33] : [1.4, 3, 5, 8, 11.5, 15, 19, 24, 29, 35], duz: mobil ? [3, 0.4, 1, 1.35] : [1.6, 4, 0.35, 0.65, 1, 1.35] };
  const st = E.map(() => []);
  for (const [yn, tur] of yonler) {
    const U = yan[tur], nokta = (e, d) => { const u = yn * (e.w + d); return [e.x - e.tz * u, e.z + e.tx * u]; };
    // sırtın kotu: oyuğun dışındaki doğal arazi, eksen boyunca yumuşatılır
    const dis = tur === 'yar' ? 9 : 29, ham = E.map((e) => { const q = nokta(e, dis), q2 = nokta(e, dis - 2); return Math.max(hamY(...q), hamY(...q2)); }), pen = mobil ? 1 : 3, N = ham.map((_, i) => { let t = 0, m = 0; for (let k = -pen; k <= pen; k++) if (ham[i + k] !== undefined) { t += ham[i + k]; m++; } return t / m; });
    E.forEach((e, i) => {
      const W = e.W, H = Math.max(0.6, N[i] - W), D = tur === 'duz' ? DUZ_EN[ad](ad === 'guney' ? E.L - (E.L - e.s) : e.s) : 0, sinir = e.k * yn > 0.004 ? 0.82 / Math.abs(e.k) - e.w : 1e9; // iç bükeyde kesitler birbirini kesmesin
      const L = []; U.forEach((d0, j) => {
        let d = tur === 'duz' && d0 <= 1.4 && j > (mobil ? 0 : 1) ? d0 * D : d0; d = Math.min(d, sinir - (U.length - 1 - j) * 0.05); const g1 = gur(e.s / 5.5 + yn * 40, j * 1.7 + 3) - 0.5, g2 = gur(e.s / 1.9 + yn * 90, j * 2.3) - 0.5; let [x, z] = nokta(e, d), y, ot = 0, kaya = 1, a = 1, renk = null; const son = j === U.length - 1;
        if (tur === 'yar') {
          const M = mobil ? { 2.4: 0, 5: 0.1, 5.6: 0.55, 7: 0.97 } : { 1.4: 0, 2.8: 0, 4.4: 0.07, 5: 0.26, 5.3: 0.46, 5.6: 0.66, 6.1: 0.85, 7.2: 0.98 }, f = M[d0]; if (f !== undefined && d0 >= 4.4) { d += (g1 * 3.4 + g2 * 1.3 - 0.9) * (f > 0.05 ? 1 : 0.4) * Math.min(1, H / 8); [x, z] = nokta(e, d); }
          y = f === undefined ? hamY(x, z) + (gur(x / 7, z / 7) - 0.3) * (d0 > 12 ? 0.2 : 0.7) : d0 < 4 ? W + 0.18 + 0.28 * d0 : W + 0.9 + (H - 0.9) * f + (f > 0.05 ? g1 * 0.8 : 0); ot = d0 < 4 ? 0.62 : f === undefined ? 0.3 + 0.2 * g1 : 0.12; kaya = d0 < 3 ? 0.5 : 1; if (d0 < 3) renk = kar3(rgb(R.cakil), rgb(R.ot), 0.35);
        } else if (tur === 'yamac') { const f = kis((d - 3) / 26); y = d0 < 4 ? W + 0.15 + 0.25 * d0 : W + 0.9 + (H - 0.9) * Math.pow(f, 0.85) + (g1 * 2.2 + g2 * 0.8) * Math.sin(Math.PI * Math.min(1, f)); ot = d0 < 4 ? 0.7 : 0.18 + (f < 0.25 ? 0.2 : 0); kaya = d0 < 4 ? 0.5 : 1; if (d0 < 4) renk = kar3(rgb(R.cakil), rgb(R.ot), 0.4); }
        else { y = W + 0.25 + 0.1 * Math.min(6, d) + g1 * 0.3; ot = ad === 'guney' ? 0.85 : 0.5; kaya = 0.6; renk = kar3(rgb(R.cakil), rgb(R.ot), 0.55); }
        const T = Y(x, z); if (son || kup(x, z)) { y = (tur === 'yar' && !kup(x, z) ? Math.max(T, hamY(x, z)) : T) - 0.6; a = 0; } else y = Math.max(y, T + 0.28, (tur === 'duz' && d > D * 0.5) || (tur === 'yamac' && d > 4) ? Math.max(Y(x + 2, z), Y(x - 2, z), Y(x, z + 2), Y(x, z - 2)) - 0.1 : -1e9);
        // akıntı: Kudret'in güney ağzına yakın doğu yamacı; Köprüçermik çıkışında yamaçtaki kaynaktan inen açık renkli sızıntı
        const ak = ad === 'orta' && yn > 0 && d0 > 2 ? akBant(e.s, E.L, d, x, z) : 0; if (ak > 0.3) ot *= 0.2;
        const alt = tur === 'duz' && j >= U.length - 2 ? 0.5 : 1; L.push(K.v(x, y, z, renk ?? renkT(x, z, y, tur), [a * (j === U.length - 2 && tur !== 'duz' ? 0.75 : alt), 0, ak, ot], [e.s, 0, kaya, 0]));
      }); st[i][yn < 0 ? 0 : 1] = L;
      if (tur === 'yar' && i && H > 3) { const a = nokta(E[i - 1], 5.6), b = nokta(e, 5.6); ek.push([...a, ...b, 1.3]); }
    });
  }
  const su = rgb(R.su); E.forEach((e, i) => { const p = (u, y, s, renk = su, ot = 0) => K.v(e.x - e.tz * u, y, e.z + e.tx * u, renk, [1, s, 0, ot], [e.s, 0, 0.4, 0]), c = rgb(R.cakil); st[i][2] = [p(-e.w - 0.7, e.W + 0.12, 0, c, 0.2), p(-e.w + 0.5, e.W, 0.84), p(0, e.W, 1), p(e.w - 0.5, e.W, 0.84), p(e.w + 0.7, e.W + 0.12, 0, c, 0.2)]; });
  const zincir = E.map((_, i) => [...[...st[i][0]].reverse(), ...st[i][2], ...st[i][1]]); for (let i = 1; i < n; i++) for (let j = 1; j < zincir[i].length; j++) K.s(zincir[i - 1][j - 1], zincir[i][j - 1], zincir[i][j], zincir[i - 1][j]);
  // açık uçta su, haritanın çizdiği nehre karışır
  v.agiz.forEach((k, uc) => { if (k) return; const z = zincir[uc ? n - 1 : 0]; for (const i of z) K.a[i * 4] = 0; const z2 = zincir[uc ? n - 2 : 1]; if (mobil) return; for (const i of z2) K.a[i * 4] *= 0.6; });
  return { E, engel: ek };
}

// oyuğun, dik yakanın ardına taşan kısmını eski arazi kotunda örter (arazi ağına hizalı ızgara). Dış kenarı araziye gömülür: son 5–10 m'de kaya ota karışır, köşeler arazinin altına iner
const KENAR = { yar: 8, yamac: 25, duz: 0 };
function vadide(ad, x, z) { const v = VADI[ad]; let en = null, L = 0; const n = v.p.length; for (let i = 1; i < n; i++) { const [ax, az, aw] = v.p[i - 1], [bx, bz, bw] = v.p[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t0 = ((x - ax) * dx + (z - az) * dz) / (l * l), t = kis(t0), m = Math.hypot(x - ax - dx * t, z - az - dz * t); if (!en || m < en.m) en = { m, px: ax + dx * t, pz: az + dz * t, s: L + l * t, u: Math.sign((z - az) * dx - (x - ax) * dz || 1) * m, w: aw + (bw - aw) * t, tasma: i === 1 && t0 < 0 ? -t0 * l : i === n - 1 && t0 > 1 ? (t0 - 1) * l : 0, uc: t0 < 0.5 ? 0 : 1 }; L += l; } en.L = L; return en; }
function kapakKur(Y, agSec, mobil) {
  // düz yakanın ardında örtü arazinin kendisine serilir. İç kenara düşen köşe yakanın kenarına kaydırılır: kabukla arasında boşluk kalmaz
  const h = 5, x0 = -2220, z0 = 4680, nx = 380 / h, nz = 620 / h, G = new Map(), kes = (i, j) => j * (nx + 1) + i;
  const bak = (x, z) => { let ok = true, it = null, ser = false, ak = 0, s0 = x + z; for (const ad in VADI) { const q = vadide(ad, x, z), a = Math.abs(q.u) - q.w, v = VADI[ad], t = q.u < 0 ? v.sol : v.sag; if (q.m > 70) continue; if (q.tasma) { if (!v.agiz[q.uc]) { if (a < 4) return { ok: false }; continue; } if (t === 'duz') { if (a < 4 && q.tasma < 26) return { ok: false }; if (q.tasma < 45) ser = true; } else if (q.tasma < 9 && a < 6) return { ok: false }; continue; }
      if (ad === 'orta' && q.u > 0) { ak = akBant(q.s, q.L, a, x, z); s0 = q.s; } const s = t === 'duz' ? DUZ_EN[ad](q.s) * 0.92 : KENAR[t]; if (t === 'duz' && a < s + 26) ser = true; if (a < s) { ok = false; it = s - a < h * 1.5 ? { q, d: s - 0.6 - a } : null; if (!it) return { ok }; } } return { ok, it, ser, ak, s0 }; };
  const al = (i, j) => { const k = kes(i, j); let g = G.get(k); if (g) return g; let x = x0 + i * h, z = z0 + j * h; const { ok, it, ser, ak = 0, s0 } = bak(x, z); if (it) { const l = it.q.m || 1; x += ((x - it.q.px) / l) * it.d; z += ((z - it.q.pz) / l) * it.d; } const T = Y(x, z), H = hamY(x, z), yl = yolaUzak(x, z, YOL) < 8.5 || yolaUzak(x, z, PATIKA) < 7; G.set(k, (g = { x, z, ok, it, dolu: ok || !!it, ser, ak, s0, T, oy: T < H - 0.12, yl, y: ser ? Math.max(T + 0.16, (T + Y(x + 6, z) + Y(x - 6, z) + Y(x, z + 6) + Y(x, z - 6)) / 5) : Math.max(T, H) + 0.05, m: 9, i: -1 })); return g; };
  const goz = (i, j) => (i < 0 || j < 0 || i >= nx || j >= nz ? null : [al(i, j), al(i + 1, j), al(i, j + 1), al(i + 1, j + 1)]), dolu = (q) => q && q.every((g) => g.dolu); let C = new Set(); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = goz(i, j); if (dolu(q) && q.some((g) => g.ok) && q.some((g) => g.oy)) C.add(j * nx + i); }
  for (let t = mobil ? 1 : 2; t--; ) { const Y2 = new Set(C); for (const k of C) { const i = k % nx, j = (k - i) / nx; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = goz(i + a, j + b); if (dolu(q) && q.some((g) => g.ok)) Y2.add((j + b) * nx + i + a); } } C = Y2; }
  // m: dış kenara uzaklık (göz). Kenar: çevresindeki dört gözden biri çizilmiyor ve o göz kabuğun içi değil; yol da kenar sayılır
  const S = new Map(); for (const k of C) { const i = k % nx, j = (k - i) / nx; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) S.set(kes(i + a, j + b), [i + a, j + b]); }
  let sira = []; for (const [k, [i, j]] of S) { const g = G.get(k); if (g.yl || (!g.it && [[-1, -1], [0, -1], [-1, 0], [0, 0]].some(([a, b]) => { const q = goz(i + a, j + b); return !q || (!C.has((j + b) * nx + i + a) && dolu(q)); }))) { g.m = 0; sira.push([i, j]); } }
  for (let t = 1; t < 3; t++) { const yeni = []; for (const [i, j] of sira) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const g = S.has(kes(i + a, j + b)) && G.get(kes(i + a, j + b)); if (g && g.m > t) { g.m = t; yeni.push([i + a, j + b]); } } sira = yeni; }
  const ver = (K, g) => { if (g.i >= 0) return g.i; const n = gur(g.x / 6 + 13, g.z / 6), yakin = g.y - g.T < 0.6; let y = g.y; if (g.m === 0) y = g.T - 0.3 - 0.3 * n; else if (g.m === 1 && yakin) y = g.T - 0.28 + 0.5 * n; const ot = g.m === 0 ? 0.85 : g.m === 1 ? 0.7 : g.m === 2 ? 0.5 : 0.36, c = kar3(kar3(renkT(g.x, g.z, g.y, 'duz'), rgb('#9a8c6c'), 0.45 * (1 - g.ak)), rgb('#7d7850'), g.m === 0 ? 0.75 : g.m === 1 ? 0.45 : 0); return (g.i = K.v(g.x, y, g.z, c, [g.m === 0 ? 0.1 : g.m === 1 ? 0.75 : 1, 0, g.m < 2 ? g.ak * 0.4 * g.m : g.ak, ot * (1 - 0.8 * g.ak)], [g.s0, 0, 0.8, 0])); };
  for (const K of agSec.map((a) => a.K)) { for (const g of G.values()) g.i = -1; for (const k of C) { const i = k % nx, j = (k - i) / nx; if (agSec.find((a) => a.sec(z0 + j * h)).K !== K) continue; const [a, b, c, d] = goz(i, j).map((g) => ver(K, g)); K.u(a, c, b); K.u(b, c, d); } }
}

// ===== köprü ağzı: kemerli kaya yüzü, içeri doğru kararan girinti, arkaya araziye bağlanan sırt =====
function agizKur(A, Y, K, E, mobil, yz) {
  const v = VADI[A.v], e = A.uc ? E.at(-1) : E[0], yon = A.uc ? 1 : -1, fx = e.tx * yon, fz = e.tz * yon, W = e.W, w = e.w, a = w + 0.9, b = A.b; // f: tünelin içine doğru
  const sagTur = A.uc ? v.sag : v.sol, solTur = A.uc ? v.sol : v.sag, sx = -fz, sz = fx; // içeri bakınca sağ
  const SOL = solTur === 'yamac' ? a + 21 : solTur === 'duz' ? a + 15 : a + 9, SAG = sagTur === 'yamac' ? a + 21 : sagTur === 'duz' ? a + 15 : a + 9, yer = (u, d) => [e.x + sx * u + fx * d, e.z + sz * u + fz * d], kup = (x, z) => yolaUzak(x, z, YOL) < 6.6 || yolaUzak(x, z, PATIKA) < 4.8;
  const N0 = Math.max(...[6, 12, 18, 24, 30].map((d) => hamY(...yer(0, d)))) - 1, // köprünün üstü: ağzın ardındaki doğal arazi
     U = [], nk = mobil ? 10 : 26; for (let i = 0; i <= nk; i++) U.push(-a * Math.cos((Math.PI * i) / nk)); const ad = mobil ? 4.5 : 1.7; for (let u = a + ad; u < SAG; u += ad) U.push(u); U.push(SAG); for (let u = -a - ad; u > -SOL; u -= ad) U.unshift(u); U.unshift(-SOL);
  const kemer = (u) => { const t = Math.abs(u) / a; if (t >= 1) return -0.6; const g = 1 - Math.pow(t, 2.5); return b * Math.sqrt(g) * (0.9 + 0.2 * gur(u * 0.5 + 9, A.b * 7)) - A.sarkit * (gur(u * 1.7, 3.3) * 1.1 + (mobil ? 0 : _h(Math.round(u * 3.1), 5) * 0.55)) * yum(0, 0.4, g); };
  const ileri = (u) => { const o = Math.abs(u) - a, sp = u > 0 ? SAG - a : SOL - a, t = kis(o / sp), k = u > 0 ? sagTur : solTur; return k === 'duz' ? -7 * t * t : 4.5 * t * t; }; // yanlarda yamaca döner
  const tepe = (u) => { const o = kis((Math.abs(u) - a) / ((u > 0 ? SAG : SOL) - a)), q = yer(u, -ileri(u) + 2), T = Math.max(Y(...q), hamY(...q)) + 0.35, dogal = Math.max(T, hamY(...yer(u, 14 - ileri(u))) - 1.2); const ust = Math.max(T, (N0 - 1.4) * (1 - yum(0.35, 1, o)) + dogal * yum(0.35, 1, o)) + (gur(u * 0.23 + 3, 8) - 0.5) * 1.8, alt = Math.max(Y(...q), yz(...q) ?? -1e9) + 0.15, t = yum(0.55, 1, o); return ust + (Math.min(ust, alt) - ust) * t; }; // uçta yamacın kendi yüzüne iner
  const SN = mobil ? 4 : 8, sutun = U.map((u) => { const y0 = W + kemer(u), y1 = Math.max(y0 + 1.2, tepe(u)), ic = Math.abs(u) < a, L = []; for (let j = 0; j <= SN; j++) { const t = j / SN, y = y0 + (y1 - y0) * Math.pow(t, 0.85), g = (gur(u * 0.33 + 7, y * 0.3) - 0.5) * 2.6 + (gur(u * 1.25, y * 0.16 + 40) - 0.5) * 1.1, dudak = ic ? 1.1 * Math.exp(-t * 5) : 0, d = -ileri(u) - (j === SN ? -0.6 : g * Math.min(1, 0.3 + t * 2) + dudak + 0.5 * Math.sin(Math.PI * t)), [x, z] = yer(u, d);
    const c = kar3(renkT(x, z, y, 'duz'), rgb(R.kizil), 0.55 * gur(u * 0.2 + 2, y * 0.12)), golge = ic ? 0.5 + 0.5 * yum(0, 0.28, t) : 0.8 + 0.2 * t; L.push(K.v(x, y, z, carp(c, golge), [1, 0, 0, (u > 0 ? sagTur : solTur) !== 'yar' && Math.abs(u) > a ? 0.3 : 0.16 + 0.2 * t], [u + 300, 0, 1, 0])); } return L; });
  for (let i = 1; i < U.length; i++) for (let j = 1; j <= SN; j++) K.d(sutun[i - 1][j - 1], sutun[i][j - 1], sutun[i][j], sutun[i - 1][j], -fx, 0.15, -fz);
  // sırt: yüzün tepesinden geriye, araziye gömülünceye kadar
  const DR = mobil ? [8, 18, 27] : [2.5, 6, 10, 15, 20, 26]; let once = sutun.map((s) => s[SN]); const cat0 = K.i.length;
  DR.forEach((d, q) => { const son = q === DR.length - 1, sira = U.map((u, i) => { const [x, z] = yer(u, d - ileri(u) * (1 - d / 26)), T = Math.max(Y(x, z), hamY(x, z)), y1 = K.p[sutun[i][SN] * 3 + 1], f = yum(0, 22, d); let y = Math.max(T + 0.28, y1 + (T - y1) * f + (gur(x / 5, z / 5) - 0.5) * 0.7 * (1 - f)), al = 1; const ke = yum(0, 5, (u > 0 ? SAG : SOL) - Math.abs(u) + (gur(x / 3, z / 3) - 0.5) * 2); if (ke < 1) { y = T - 0.45 + (y - T + 0.45) * ke; al = 0.15 + 0.85 * ke; } if (son || kup(x, z)) { y = T - 0.6; al = 0; } return K.v(x, y, z, renkT(x, z, y, 'duz'), [al, 0, 0, 0.28], [u + 300, 0, 1, 0]); }); for (let i = 1; i < U.length; i++) K.d(once[i - 1], once[i], sira[i], sira[i - 1], 0, 1, 0); once = sira; });
  // girinti: halkalar daralır ve kararır, sonunda kara kapak
  const ic = U.map((u, i) => [u, i]).filter(([u]) => Math.abs(u) <= a + 0.01), HK = mobil ? [1.4, A.derin] : [0.7, 1.7, 2.9, A.derin], kr = mobil ? [0.16, 0] : [0.34, 0.14, 0.04, 0]; let on = ic.map(([, i]) => sutun[i][0]);
  HK.forEach((d, q) => { const sk = 1 - 0.05 * (q + 1), sira = ic.map(([u]) => { const y = W + Math.max(-0.6, (kemer(u) + 0.35 + 0.5 * (gur(u * 0.8, d * 0.9) - 0.5)) * sk), [x, z] = yer(u * sk, d); return K.v(x, y, z, carp(rgb(R.kizil), kr[q]), [1, 0, 0, 0], [u, 0, kr[q] ? 0.8 : 0, 1]); }); for (let i = 1; i < sira.length; i++) K.d(on[i - 1], on[i], sira[i], sira[i - 1], 0, -1, 0); on = sira; });
  { const kara = [0, 0, 0], o = yer(0, A.derin), m = K.v(o[0], W - 0.3, o[1], kara, [1, 0, 0, 0], [0, 0, 0, 1]); for (let i = 1; i < on.length; i++) K.u(on[i - 1], on[i], m, -fx, 0, -fz); }
  // girintinin tabanı: su içeri doğru kararır; arazi taban düzeyini aşıyorsa üstünden geçer
  { const D = [-0.8, A.derin * 0.4, A.derin], ue = [-a - 0.3, -a * 0.5, 0, a * 0.5, a + 0.3], S = D.map((d, q) => ue.map((u) => { const [x, z] = yer(u, d), y = Math.max(W + 0.02, Y(x, z) + 0.2); return K.v(x, y, z, carp(rgb(R.su), [0.75, 0.12, 0][q]), [1, q < 2 ? 1 : 0.6, 0, 0], [u, 0, 0, 1]); })); for (let q = 1; q < 3; q++) for (let i = 1; i < 5; i++) K.d(S[q - 1][i - 1], S[q - 1][i], S[q][i], S[q][i - 1], 0, 1, 0); }
  // sarkıtlar
  if (!mobil && A.sarkit > 0.5) { const r = rastgele(31 + A.b * 10), ns = Math.round(18 * A.sarkit); for (let i = 0; i < ns; i++) { const u = (r() * 2 - 1) * a * 0.86, y = W + kemer(u) + 0.35, h = Math.min(0.5 + r() * 1.5, y - W - 1.6), q = 0.14 + r() * 0.22, [x, z] = yer(u, -0.4 + r() * 1.3), c = carp(rgb(R.bej), 0.35 + r() * 0.4); if (h < 0.4) continue; const uc = K.v(x, y - h, z, c, [1, 0, 0, 0], [u, 0, 0.8, 0]), hl = [0, 1, 2, 3, 4].map((k) => K.v(x + Math.cos(k * 1.257) * q, y + 0.3, z + Math.sin(k * 1.257) * q, c, [1, 0, 0, 0], [u, 0, 0.8, 0])); for (let k = 0; k < 5; k++) { const m = k * 1.257 + 0.63; K.u(hl[k], hl[(k + 1) % 5], uc, Math.cos(m), 0, Math.sin(m)); } } }
  const eng = []; for (let i = 3; i < U.length - 2; i += mobil ? 2 : 3) { const p = yer(U[i - (mobil ? 2 : 3)], -ileri(U[i - (mobil ? 2 : 3)]) + 0.3), q = yer(U[i], -ileri(U[i]) + 0.3); if (hamY(...p) > W + 12 && Math.abs(U[i]) > a) continue; eng.push([...p, ...q, 1.1]); }
  return { engel: eng, x: e.x, z: e.z, fx, fz, a, W, cat0, tepe: N0 };
}

// ===== veri =====
const vadideMi = (x, z, pay = 14) => Object.values(VADI).some((v) => { let e = false; for (let i = 1; i < v.p.length && !e; i++) e = yolaUzak(x, z, [v.p[i - 1], v.p[i]]) < Math.max(v.p[i - 1][2], v.p[i][2]) + pay; return e; });
const TUNEL = [[[-2106, 4790], [-2098, 4768], [-2066, 4748], [-2032, 4738]], [[-1990, 5110], [-1995, 5085], [-2010, 5030], [-2036, 5004]]];
const gizli = (x, z) => vadideMi(x, z, 18) || TUNEL.some((p) => yolaUzak(x, z, p) < 22);
// koyler.json biçimindeki dere listesinden ({ n: [[x, z], …] }) vadideki ve yeraltındaki parçaları çıkarır; şerit iki uçta sürer. İkinci çağrı zararsız.
export function tasKopruDere(dereler) {
  if (!Array.isArray(dereler)) return dereler; const O = [];
  for (const d of dereler) { const duz = !d.n && Array.isArray(d.p), n = d.n ?? (duz && typeof d.p[0] === 'number' ? Array.from({ length: d.p.length / 2 }, (_, i) => [d.p[i * 2], d.p[i * 2 + 1]]) : null); if (!n || !/murat/i.test(d.ad ?? '') || !n.some(([x, z]) => x > -2220 && x < -1830 && z > 4680 && z < 5300)) { O.push(d); continue; }
    const sik = [n[0]]; for (let i = 1; i < n.length; i++) { const [a, b] = n[i - 1], [c, e] = n[i], m = Math.max(1, Math.ceil(Math.hypot(c - a, e - b) / 6)); for (let k = 1; k <= m; k++) sik.push([Math.round((a + ((c - a) * k) / m) * 10) / 10, Math.round((b + ((e - b) * k) / m) * 10) / 10]); }
    let cur = []; const kapat = () => { if (cur.length > 1) O.push(duz ? { ...d, p: cur.flat() } : { ...d, n: cur }); cur = []; }; for (const q of sik) if (gizli(...q)) kapat(); else cur.push(q); kapat(); }
  return O;
}
export function tasKopruVeri(sehir) { if (Array.isArray(sehir?.dereler)) sehir.dereler = tasKopruDere(sehir.dereler); return { dere: sehir?.dereler?.length ?? 0 }; }
export const tasKopruBos = (x, z) => x > -2200 && x < -1840 && z > 4690 && z < 5300 && gizli(x, z);

// ===== kurulum =====
export function tasKopruKur(zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(); grup.name = 'diyadin_taskopru'; const Y = (x, z) => zemin.y(x, z), M = tasMalzeme(mobil), engel = [], parca = [], otlar = [], agizlar = []; let ucgen = 0;
  // çakıl adası: sırtı alçak, kenarı sığ suya karışarak iner (kıyı çizgisi girintili). Halka: [oran, sudan yükseklik, su payı]
  const ada = (K, x, z, rx, rz, aci, E, yk = 0.55) => { const c = rgb('#b3a894'), su = (X, Z) => { let m = 1e9, W = 0; for (const e of E) { const d = (e.x - X) ** 2 + (e.z - Z) ** 2; if (d < m) { m = d; W = e.W; } } return W; }, sg = kar3(rgb(R.su), rgb('#9c9682'), 0.35), n = mobil ? 12 : 28, H = (mobil ? [[0.5, yk * 0.7, 0], [0.92, 0.07, 0.3], [1.3, 0.03, 0.95], [1.5, -0.25, 1]] : [[0.32, yk * 0.85, 0], [0.62, yk * 0.46, 0], [0.86, 0.12, 0.12], [1.02, 0.05, 0.42], [1.24, 0.03, 0.85], [1.5, -0.25, 1]]).map(([k, y, sp], q) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832, e = gur(Math.cos(a) * 1.6 + x, Math.sin(a) * 1.6 + z), g = 0.74 + 0.4 * e + 0.12 * gur(i * 0.8, x), u = Math.cos(a) * rx * k * g, v = Math.sin(a) * rz * k * g, X = x + u * Math.cos(aci) - v * Math.sin(aci), Z = z + u * Math.sin(aci) + v * Math.cos(aci); return K.v(X, su(X, Z) + y * (q < 2 ? 0.75 + 0.5 * e : 1), Z, sp > 0.6 ? (sp > 0.99 ? rgb(R.su) : sg) : carp(c, 1 - 0.25 * sp), [sp > 0.99 ? 0.2 : 1, sp, 0, q === 1 ? 0.28 : 0.12], [0, 0, 0.6, 0]); })), m = K.v(x, su(x, z) + yk, z, c, [1, 0, 0, 0.2], [0, 0, 0.6, 0]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; K.u(m, H[0][i], H[0][j]); for (let q = 1; q < H.length; q++) K.d(H[q - 1][i], H[q - 1][j], H[q][j], H[q][i], 0, 1, 0); } };
  // iki ağ: kuzey (Kudret: doğu kolu + orta vadinin kuzeyi birlikte) ve güney (Köprüçermik)
  const KN = new Kabuk(), KG = new Kabuk(), V = { orta: vadiKur('orta', Y, KN, mobil), dogu: vadiKur('dogu', Y, KN, mobil), guney: vadiKur('guney', Y, KG, mobil) };
  for (const v of Object.values(V)) engel.push(...v.engel);
  ada(KN, -2133.5, 4866, 5.5, 17, 0.12, V.orta.E); ada(KN, -2054.5, 4973.5, 4.4, 10, 0.62, V.orta.E, 1.7); ada(KN, -1965, 4751, 14, 2.6, 0.02, V.dogu.E);
  const YZ = new Map([KN, KG].map((K) => [K, yuzeyDizin([{ K, son: K.i.length }])]));
  for (const A of AGIZLAR) { const K = A.ad.startsWith('kudret') ? KN : KG, r = agizKur(A, Y, K, V[A.v].E, mobil, YZ.get(V[A.v] === V.guney ? KG : KN)); engel.push(...r.engel); agizlar.push({ ad: A.ad, ...r }); }
  kapakKur(Y, [{ K: KN, sec: (z) => z < 4960 }, { K: KG, sec: () => true }], mobil);
  const yuruY = yuzeyDizin([{ K: KN, son: KN.i.length }, { K: KG, son: KG.i.length }]), r = rastgele(4711), YY = (x, z) => Math.max(Y(x, z), yuruY(x, z) ?? -1e9);
  // bloklar: Kudret'in güney ağzı önünde düşmüş iri kayalar; dik yakanın dibinde moloz; yamaçta tek tük
  const koy = (K, x, z, R0, o, enY = 1e9) => { const y = YY(x, z); if (y > enY) return; blok(K, x, y + R0 * 0.12, z, R0, Math.floor(r() * 1e6), renkT(x, z, y, r() < 0.5 ? 'yar' : 'duz'), { inc: mobil ? 0 : 1, ...o }); if (R0 > 0.6) engel.push([x, z, x, z, R0 * 0.92]); };
  for (const [x, z, R0] of [[-2110.5, 4796, 2.6], [-2098.5, 4797.5, 2.2], [-2109, 4801.5, 1.7], [-2100.8, 4803.5, 1.5], [-2112, 4804, 1.9], [-2104.5, 4798.8, 1.1], [-2097.5, 4793, 1.7], [-2107, 4793.2, 1.3], [-2034.8, 4996.6, 2.7], [-2037.6, 4994, 1.7], [-2032.6, 4998.6, 1.6]]) koy(KN, x, z, R0);
  for (const [ad, K, adim] of [['orta', KN, mobil ? 22 : 7], ['dogu', KN, mobil ? 30 : 10], ['guney', KG, mobil ? 30 : 11]]) { const E = V[ad].E, L = E.L; for (let s = 14; s < L - 14; s += adim * (0.5 + r())) { const e = E[Math.min(E.length - 1, Math.round((s / L) * (E.length - 1)))], d = e.w + 2.2 + r() * 2.6, R0 = 0.35 + r() * r() * 1.5; koy(K, e.x + e.tz * d, e.z - e.tx * d, R0, {}, e.W + 2); if (ad === 'orta' && r() < 0.45) { const q = e.w + 4 + r() * 20; koy(K, e.x - e.tz * q, e.z + e.tx * q, 0.3 + r() * 0.8); } } }
  // kıyı otu
  for (const [ad, ds] of [['orta', mobil ? 6 : 1.9], ['guney', mobil ? 6 : 2], ['dogu', mobil ? 8 : 3]]) { const E = V[ad].E, L = E.L; for (let s = 8; s < L - 8; s += ds * (0.5 + r())) { const e = E[Math.min(E.length - 1, Math.round((s / L) * (E.length - 1)))], yn = r() < 0.42 ? -1 : 1, d = e.w + 0.9 + r() * (yn > 0 && ad === 'guney' ? 13 : 2.6), x = e.x - e.tz * yn * d, z = e.z + e.tx * yn * d, y = YY(x, z); if (y - e.W < 3) otlar.push([x, y, z, 0.45 + r() * 0.75, r() < 0.2 ? 1 : 0]); } }
  for (const [K, kok, ad] of [[KN, [-2060, 1925, 4830], 'kudret'], [KG, [-2015, 1928, 5120], 'koprucermik']]) { const o = new THREE.Mesh(K.geo(kok), M); o.name = 'diyadin_taskopru_' + ad; o.position.set(...kok); o.castShadow = !mobil; o.receiveShadow = true; o.onBeforeRender = saatIlerlet; grup.add(o); ucgen += K.i.length / 3; parca.push({ ad, K }); }
  if (otlar.length) { const kok = [-2060, 1925, 4950], o = otAgi(otlar, kok, mobil); o.name = 'diyadin_taskopru_ot'; o.position.set(...kok); o.receiveShadow = true; grup.add(o); ucgen += o.geometry.index.count / 3; }
  grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });
  const icte = (x, z) => x > -2200 && x < -1845 && z > 4690 && z < 5290, eng = engelDizin(engel), eskiE = zemin.engelMi, eskiY = zemin.yuzeyY;
  zemin.engelMi = (x, z, ...k) => (icte(x, z) && eng(x, z)) || (eskiE ? eskiE.call(zemin, x, z, ...k) : false);
  zemin.yuzeyY = (x, z, ...k) => { const e = eskiY ? eskiY.call(zemin, x, z, ...k) : Y(x, z); if (!icte(x, z)) return e; const y = yuruY(x, z); return y === null ? e : Math.max(e, y); };
  return { grup, engel, yuruY, agizlar, parca, sayi: { cizim: grup.children.length, ucgen: Math.round(ucgen), engel: engel.length } };
}
