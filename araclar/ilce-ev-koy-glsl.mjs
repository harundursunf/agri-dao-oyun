// Köy yapılarının gölgelendiricisini (ornek/koy-cephe.js) tarayıcısız sınar: GLSL türleri, dal içinde türev / doku, bozuk sayı; istenirse
// işlemcide düz yüzey örneği çizer. Fotoğraf dokusu yerine gürültü kullanılır: renk ve leke düzeni gerçek, taşın kendi yüzü değil.
//   node araclar/ilce-ev-koy-glsl.mjs            denetle
//   node araclar/ilce-ev-koy-glsl.mjs goruntu    ciktilar/ilce-ev-koy/yuzey-<ad>.png (duvar 12 × 3 m, dam 12 × 6 m; ILCE=dogubayazit → Doğubayazıt'ın sıvası)
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { derle, dokuYap, KUSUR } from './ilce-ev-glsl.mjs';
const KOK = path.join(import.meta.dirname, '..'), is = process.argv[2] ?? 'denetle', ilce = process.env.ILCE ?? 'hamur';
const vekil = () => new Proxy(function () {}, { get: (h, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : vekil(), apply: () => vekil(), construct: () => vekil(), set: () => true });
globalThis.document = { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => vekil(), addEventListener() {} }), createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {} }) }; globalThis.location = new URL(`http://x/?ilce=${ilce}`); console.warn = () => {}; console.info = () => {};
const M = await import(pathToFileURL(path.join(KOK, 'ornek/koy-cephe.js')).href), { D } = M;
const ISKELET = `#include <common>
varying vec3 vViewPosition; varying vec3 vNormal; varying vec3 vColor; uniform vec3 uGunes; uniform vec3 cameraPosition;
vec4 gl_FragColor; vec3 ek_normal;
void main() {
  vec4 diffuseColor = vec4(1.0);
  #include <color_fragment>
  float roughnessFactor = 0.85; float metalnessFactor = 0.0; vec3 normal = normalize(vNormal); vec3 totalEmissiveRadiance = vec3(0.0);
  #include <roughnessmap_fragment>
  #include <metalnessmap_fragment>
  #include <normal_fragment_maps>
  #include <emissivemap_fragment>
  vec3 outgoingLight = diffuseColor.rgb * (vec3(0.42, 0.47, 0.55) * (0.75 + 0.25 * normal.y) + vec3(1.0, 0.93, 0.8) * max(dot(normal, uGunes), 0.0)) + totalEmissiveRadiance;
  ek_normal = normal;
  #include <opaque_fragment>
}`, PARCA = { common: '', color_fragment: 'diffuseColor.rgb *= vColor;', opaque_fragment: 'gl_FragColor = vec4(outgoingLight, 1.0);' };
const gradCevir = (s) => { // textureGrad(d, uv, dx, dy) → türevsiz okuma; fotoğraf dizisi → gürültü
  for (let i; (i = s.indexOf('textureGrad(')) >= 0;) { let k = i + 12, der = 0; const A = ['']; for (; ; k++) { const c = s[k]; if (c === ')' && !der) break; if (c === '(') der++; if (c === ')') der--; if (c === ',' && !der) A.push(''); else A[A.length - 1] += c; } s = s.slice(0, i) + (A[0].trim() === 'uKoyFoto' ? `kTaklit(${A[1]})` : `textureLod(${A[0]}, ${A[1]}, 0.0)`) + s.slice(k + 1); }
  return s;
};
function hazirla(mobil, gercek) {
  const m = M.koyMalzemesiKur({ mobil, gercek }), sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: ISKELET }; m.onBeforeCompile(sh, null);
  let k = gradCevir(sh.fragmentShader.replace(/#include <(\w+)>/g, (_, a) => PARCA[a] ?? '')).replace('uniform highp sampler2DArray uKoyFoto;', 'vec4 kTaklit(vec3 q) { vec4 a = textureLod(uKoyAtlas, q.xy, 0.0); return vec4(vec3(0.25) * (0.8 + 0.4 * a.r), a.r); }').replace('vec2 kFx, kFy;', 'vec2 kFx; vec2 kFy;').replaceAll('mat3(viewMatrix) * ', '');
  const a = sh.uniforms.uKoyAtlas.value.image, U = { uKoyAtlas: dokuYap(a.data, a.width, a.height), uGece: 0, uKar: 0, uIslak: 0, cameraPosition: [0, 1.6, 9], uGunes: [0.35, 0.72, 0.6] };
  return { P: derle(k), U, anahtar: m.customProgramCacheKey() };
}
const dortlu = (s, h, adim, desen, renk, n, uz) => { const L = Math.hypot(n[0], n[2]) || 1, yat = Math.abs(n[1]) > 0.72, t = yat ? [1, 0, 0] : [-n[2] / L, 0, n[0] / L]; return [0, 1, 2, 3].map((i) => { const a = s + (i & 1) * adim, b = h - (i >> 1) * adim, W = yat ? [a, 3 - (b * Math.hypot(n[0], n[2])) / n[1], b] : [t[0] * a, b, t[2] * a]; return { vDesen: desen, vDP: [W[0] + 200, W[1] - 20, W[2] + 200].map(Math.fround), vDN: n, vUz: uz, vKW: W.map(Math.fround), vColor: renk, vNormal: n, vViewPosition: [a, b, uz].map((v) => Math.fround(-v)) }; }); };
let kotu = 0; const ol = (ad, iyi, ek = '') => { console.log(iyi ? 'TAMAM' : 'HATA ', ad, ek); if (!iyi) kotu++; }, b3 = (n) => { const l = Math.hypot(...n); return n.map((v) => v / l); };
if (is === 'denetle') for (const [mobil, gercek] of [[false, true], [true, true], [false, false], [true, false]]) {
  const ad = `${mobil ? 'telefon' : 'masaüstü'}${gercek ? '' : ' (eski görünüm)'}`; try {
    const { P, U, anahtar } = hazirla(mobil, gercek); ol(`${ad}: GLSL türleri doğru`, true, anahtar); if (gercek) { ol(`${ad}: dal içinde türev yok`, !P.dalTurev.length, P.dalTurev.join(' · ')); ol(`${ad}: dal içinde doku yok`, !P.dalDoku.length, P.dalDoku.join(' · ')); } // eski görünüm yalnız ?gercek=0 ile açılır
    // (ters kenarlı smoothstep baştan beri var, sayılmaz)
    let bozuk = 0, say = 0; KUSUR.clear(); for (const desen of [...Array(49).keys()].filter((q) => q < 40 || q === 48)) for (const kar of [0, 1]) for (const n of [[0, 0, 1], [0.7071, 0, 0.7071], [0, 1, 0], [0.2, 0.95, 0.1]]) for (let q = 0; q < 16; q++) {
      U.uKar = kar; const kap = desen >= 16 && desen < 48, renk = kap ? [(q % 4) / 4, (q >> 2) / 4, 0.5] : [0.4, 0.37, 0.32], r = P.calistir(dortlu((q * 1.37) % 9, (q * 0.73) % 3, 0.003 * 4 ** (q % 4), desen, renk, b3(n), 9), U);
      for (const p of r) if (p) { say++; if (p.renk.some((v) => !Number.isFinite(v) || v < 0) || p.ek.ek_normal.some((v) => !Number.isFinite(v))) { if (!bozuk) console.log('   ilk bozuk: desen', desen, 'kar', kar, n, p.renk); bozuk++; } } }
    ol(`${ad}: ${say} girdide bozuk değer yok`, !bozuk, String(bozuk)); KUSUR.delete('smoothstep kenarları ters ya da eşit'); ol(`${ad}: şüpheli matematik yok`, !KUSUR.size, [...KUSUR].join(' · ')); } catch (h) { ol(ad, false, h.message); } }
else {
  const { P, U } = hazirla(!!process.env.MOBIL, true), CIK = path.join(KOK, 'ciktilar/ilce-ev-koy'), lin = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2); fs.mkdirSync(CIK, { recursive: true });
  for (const [ad, desen, renk, n, H] of [['siva', D.SIVA, '#ddd8cc', [0, 0, 1], 3], ['camur', D.CAMUR, '#9c8a6c', [0, 0, 1], 3], ['sac', D.SAC, '#9da1a3', [0, 0.95, 0.3], 6], ['sacpas', D.SACPAS, '#9da1a3', [0, 0.95, 0.3], 6], ['sacpas-bordo', D.SACPAS, '#7f302b', [0, 0.95, 0.3], 6]]) {
    if (process.env.AD && !process.env.AD.split(',').includes(ad)) continue; const en = +(process.env.EN ?? 960), boy = (en / 12) * H, d = Buffer.alloc((en * 3 + 1) * boy); for (let y = 0; y < boy; y += 2) for (let x = 0; x < en; x += 2) P.calistir(dortlu((x / en) * 12, H - (y / boy) * H, 12 / en, desen, lin(renk), b3(n), 9), U).forEach((r, k) => { if (r) for (let i = 0; i < 3; i++) d[(y + (k >> 1)) * (en * 3 + 1) + 1 + (x + (k & 1)) * 3 + i] = Math.round(255 * Math.min(1, Math.max(0, r.renk[i])) ** (1 / 2.2)); });
    const c = (t, v) => { const b = Buffer.concat([Buffer.from(t), v]), u = Buffer.alloc(4), k = Buffer.alloc(4); u.writeUInt32BE(v.length); k.writeUInt32BE(zlib.crc32(b)); return Buffer.concat([u, b, k]); }, h = Buffer.alloc(13); h.writeUInt32BE(en); h.writeUInt32BE(boy, 4); h[8] = 8; h[9] = 2;
    const f = path.join(CIK, `yuzey-${ilce === 'dogubayazit' ? 'dogu-' : ''}${ad}.png`); fs.writeFileSync(f, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), c('IHDR', h), c('IDAT', zlib.deflateSync(d)), c('IEND', Buffer.alloc(0))])); console.log('→', path.relative(KOK, f));
  }
}
process.exitCode = kotu ? 1 : 0;
