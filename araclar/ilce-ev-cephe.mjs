// Cephe gölgelendiricisinin (ornek/bina-cephe.js) tarayıcısız denemesi: gerçek GLSL metni ilce-ev-glsl.mjs ile işlemcide yürür.
//   node araclar/ilce-ev-cephe.mjs denetle            tür denetimi (masaüstü + telefon), dal içinde kalan türev / doku
//   node araclar/ilce-ev-cephe.mjs nokta              siyah nokta: kabartının söndüğü şeritte bozuk piksel sayısı (şimdiki hâl ve HEAD~ eski hâl)
//   node araclar/ilce-ev-cephe.mjs goruntu <etiket>   örnek duvarlar → ciktilar/ilce-ev/<etiket>-*.png (ışık sade: yalnız cephe rengi ve kabartı)
//   Ortam: ESKI=<commit> → o commit'teki bina-cephe.js ile · MOBIL=1 → telefon yolu · SAHNE=duvar,cati,uzak · EN=… görüntü eni
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import os from 'node:os'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
import { derle, dokuYap, KUSUR } from './ilce-ev-glsl.mjs';
const KOK = path.join(import.meta.dirname, '..'), [is = 'denetle', etiket = 'simdi'] = process.argv.slice(2), MOBIL = !!process.env.MOBIL, CIK = path.join(KOK, 'ciktilar/ilce-ev');
console.info = () => {};
async function modul(surum) { // eski sürüm geçici dosyadan okunur (çalışma ağacına dokunulmaz)
  if (!surum) return import(pathToFileURL(path.join(KOK, 'ornek/bina-cephe.js')).href);
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'cephe-')), f = path.join(D, 'eski.mjs');
  fs.writeFileSync(f, execFileSync('git', ['show', `${surum}:ornek/bina-cephe.js`], { cwd: KOK, encoding: 'utf8' }).replace("'./lib/three.module.js'", `'${pathToFileURL(path.join(KOK, 'ornek/lib/three.module.js')).href}'`)); return import(pathToFileURL(f).href);
}
// three.js standart malzemesinin yerine geçen sade iskelet: aynı #include adları, aynı değişkenler
const ISKELET = `#include <common>
varying vec2 vMapUv; varying vec3 vViewPosition; varying vec3 vNormal; varying vec3 vColor; uniform sampler2D map; uniform vec3 uGunes; uniform vec3 cameraPosition;
vec4 gl_FragColor; vec3 ek_normal;
void main() {
  vec4 diffuseColor = vec4(1.0);
  #include <map_fragment>
  #include <color_fragment>
  float roughnessFactor = 0.85; float metalnessFactor = 0.0; vec3 normal = normalize(vNormal); vec3 totalEmissiveRadiance = vec3(0.0);
  #include <roughnessmap_fragment>
  #include <metalnessmap_fragment>
  #include <normal_fragment_maps>
  #include <emissivemap_fragment>
  float gl = max(dot(normal, uGunes), 0.0);
  vec3 outgoingLight = diffuseColor.rgb * (vec3(0.42, 0.47, 0.55) * (0.75 + 0.25 * normal.y) + vec3(1.0, 0.93, 0.8) * gl) + totalEmissiveRadiance;
  ek_normal = normal;
  #include <opaque_fragment>
}`, PARCA = { common: '', map_fragment: '', color_fragment: 'diffuseColor.rgb *= vColor;', roughnessmap_fragment: '', metalnessmap_fragment: '', normal_fragment_maps: '', emissivemap_fragment: '', opaque_fragment: 'gl_FragColor = vec4(outgoingLight, 1.0);' };
function hazirla(M, mobil) { // cepheMalzemesi'nin onBeforeCompile'ı gerçek hâliyle işler
  const m = { userData: {} }; M.cepheMalzemesi(m, { mobil }); const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: ISKELET }; m.onBeforeCompile(sh, null);
  const kaynak = sh.fragmentShader.replace(/#include <(\w+)>/g, (_, a) => PARCA[a] ?? `/* ${a} */`), P = derle(kaynak, { tanim: { USE_MAP: '' } });
  const a = sh.uniforms.uCepheAtlas.value.image, o = sh.uniforms.uCepheOn.value.image, U = { uCepheAtlas: dokuYap(a.data, a.width, a.height), uCepheOn: dokuYap(o.data, o.width, 1, { yakin: true }), uCepheOnN: sh.uniforms.uCepheOnN.value, uGeceK: +(process.env.GECE ?? 0), map: dokuYap(new Uint8Array(4).fill(255), 1, 1), cameraPosition: [0, 0, 0] };
  for (const [k, v] of Object.entries(sh.uniforms)) if (!(k in U)) U[k] = v.value; return { P, U, anahtar: m.customProgramCacheKey(), kaynak };
}
function png(ad, en, boy, d) { // RGB 8 bit
  const c = (t, v) => { const b = Buffer.concat([Buffer.from(t), v]), u = Buffer.alloc(4), k = Buffer.alloc(4); u.writeUInt32BE(v.length); k.writeUInt32BE(zlib.crc32(b)); return Buffer.concat([u, b, k]); }, h = Buffer.alloc(13); h.writeUInt32BE(en); h.writeUInt32BE(boy, 4); h[8] = 8; h[9] = 2;
  const s = Buffer.alloc((en * 3 + 1) * boy); for (let y = 0; y < boy; y++) d.copy(s, y * (en * 3 + 1) + 1, y * en * 3, (y + 1) * en * 3); fs.mkdirSync(CIK, { recursive: true }); const f = path.join(CIK, ad); fs.writeFileSync(f, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), c('IHDR', h), c('IDAT', zlib.deflateSync(s)), c('IEND', Buffer.alloc(0))])); console.log('  →', path.relative(KOK, f));
}
const n3 = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, nk = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], ca = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ci = (a, b) => a.map((v, i) => v - b[i]), srgb = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055))), hex = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
// yüzey: { o: köşe, u: boy yönü, v: yükseklik yönü, L, H, uv(s, t), renk } → ışınla vurulan düzlem; kamera: { p, hedef, fov }
function ciz({ P, U }, yuzeyler, kam, en, boy, { gunes = [0.35, 0.75, 0.55], secenek = {}, kare = null } = {}) {
  const ile = n3(ci(kam.hedef, kam.p)), sag = n3(ca(ile, [0, 1, 0])), ust = ca(sag, ile), f = boy / 2 / Math.tan(kam.fov * Math.PI / 360), d = Buffer.alloc(en * boy * 3), gor = (w) => [nk(w, sag), nk(w, ust), -nk(w, ile)], G = gor(n3(gunes)); U.cameraPosition = kam.p; U.uGunes = G; let bozuk = 0, top = 0;
  for (const y of yuzeyler) y.n = n3(ca(y.u, y.v)); const [x0, y0, x1, y1] = kare ?? [0, 0, en, boy];
  for (let y = y0 & ~1; y < y1; y += 2) for (let x = x0 & ~1; x < x1; x += 2) {
    const isin = [0, 1, 2, 3].map((k) => { const px = x + (k & 1) + 0.5 - en / 2, py = boy / 2 - (y + (k >> 1) + 0.5); return ile.map((v, i) => v * f + sag[i] * px + ust[i] * py); });
    const vur = (r) => { let iyi = null; for (const q of yuzeyler) { const p = nk(r, q.n); if (p >= 0) continue; const t = nk(ci(q.o, kam.p), q.n) / p; if (t <= 0 || (iyi && t > iyi.t)) continue; const w = ci(kam.p.map((v, i) => v + r[i] * t), q.o), s = nk(w, q.u), h = nk(w, q.v); if (s >= 0 && s <= q.L && h >= 0 && h <= (q.Hf ? q.Hf(s) : q.H)) iyi = { t, q }; } return iyi?.q; };
    const Q = isin.map(vur); for (const q of new Set(Q)) {
      const uy = (k) => k * 3; if (!q) { isin.forEach((r, k) => { if (Q[k]) return; const g = n3(r)[1], c = g > 0 ? [0.36 - g * 0.2, 0.5 - g * 0.18, 0.7 - g * 0.06] : [0.32, 0.27, 0.2]; c.forEach((v, i) => { d[uy((y + (k >> 1)) * en + x + (k & 1)) + i] = srgb(v); }); }); continue; }
      const dortlu = isin.map((r) => { const t = nk(ci(q.o, kam.p), q.n) / nk(r, q.n), W = kam.p.map((v, i) => Math.fround(v + r[i] * t)), w = ci(W, q.o), s = nk(w, q.u), h = nk(w, q.v), uv = q.uv(s, h), vk = ci(W, kam.p); return { vBk: W, vBkN: q.n, vMapUv: [uv[0], uv[1]], vCep: q.cep ? q.cep(s, h) : [0, 0, 0, 0], vViewPosition: gor(vk).map((v) => Math.fround(-v)), vNormal: gor(q.n), vColor: q.renk }; });
      const R = P.calistir(dortlu, U, secenek);
      R.forEach((r, k) => { if (Q[k] !== q || !r) return; top++; const c = r.renk, kotu = c.slice(0, 3).some((v) => !Number.isFinite(v) || v < 0) || r.ek.ek_normal.some((v) => !Number.isFinite(v)); if (kotu) bozuk++; for (let i = 0; i < 3; i++) d[uy((y + (k >> 1)) * en + x + (k & 1)) + i] = kotu ? 0 : srgb(c[i]); });
    }
  }
  return { d, bozuk, top };
}
// üç katlı sıradan ev cephesi (bina.js'teki gibi: P eksen aralığı, pencere 1,3 × 1,35, kat 2,9)
const duvar = (M, { o, yon = 0, L, kat = 3, renk, tip = M.TIP.SIVA, nB, on = {}, h0 = -0.3, s0 = 0 }) => { const u = [Math.cos(yon), 0, -Math.sin(yon)], K = M.cepheKayit({ P: 3, W: 1.3, H: 1.35, alt: 0.95, katY: 2.9, zY: 3, kapi: true, bAr: 2, ...on }), n = nB ?? Math.floor(L / (on.P ?? 3)), H = kat * 2.9 + 0.4 - h0; return { o: [o[0], o[1] + h0, o[2]], u, v: [0, 1, 0], L, H, renk: hex(renk), uv: (s, h) => { const r = M.kodUV(K, s + s0 - (L - n * (on.P ?? 3)) / 2, tip, n, h + h0); return [Math.fround(r[0]), Math.fround(r[1])]; } }; };

let kotu = 0; const ol = (ad, iyi, ek = '') => { console.log(iyi ? 'TAMAM' : 'HATA ', ad, ek); if (!iyi) kotu++; };
if (is === 'denetle') {
  const M = await modul(process.env.ESKI);
  for (const mobil of [false, true]) { const ad = mobil ? 'telefon' : 'masaüstü'; try { const { P, U, anahtar } = hazirla(M, mobil); ol(`${ad}: GLSL türleri doğru`, true, anahtar); ol(`${ad}: dal içinde türev yok`, !P.dalTurev.length, P.dalTurev.join(' · ')); ol(`${ad}: dal içinde doku yok`, !P.dalDoku.length, P.dalDoku.join(' · '));
      // bütün tipler ve uç girdilerle yürüt: bozuk değer çıkmasın
      let bozuk = 0, say = 0; const N = [[0, 0, 1], [0.7071, 0, 0.7071], [0, 1, 0], [0, -1, 0], [0.3, 0.9, 0.1]], K = [0, M.cepheKayit({ P: 3, W: 1.3, H: 1.35, alt: 0.95, katY: 2.9, zY: 3, kapi: true, bAr: 2, balkon: true }), M.cepheKayit({ P: 2.4, W: 0.7, H: 0.6, alt: 1.6, katY: 2.7, zY: 3.4, dukkan: true, bAr: 1, stil: 2 })]; KUSUR.clear();
      for (let tip = 1; tip <= 20; tip++) for (const k of K) for (const n of N) for (const c of [[0, 0, 0, 0], [0.4, 0.7, 2, 1.2]]) for (let q = 0; q < 24; q++) { const nn = n3(n), s = (q * 1.37) % 9 - 0.4, h = (q * 0.73) % 9 - 0.6, b = 0.002 * 4 ** (q % 5); U.cameraPosition = [0, 1.6, 8]; U.uGunes = n3([0.3, 0.8, 0.5]);
        const D = [0, 1, 2, 3].map((i) => { const a = (i & 1) * b, e = (i >> 1) * b, uv = M.kodUV(k, s + a, tip, 3, h - e), W = [s + a - 4000, h - e, 3000]; return { vBk: W.map(Math.fround), vBkN: nn, vMapUv: [...uv].map(Math.fround), vCep: c, vViewPosition: [s + a, h - e, 7].map((v) => Math.fround(-v)), vNormal: [0.1, 0.2, 0.97], vColor: [0.6, 0.55, 0.5] }; });
        for (const r of P.calistir(D, U)) if (r) { say++; if (r.renk.some((v) => !Number.isFinite(v) || v < 0) || r.ek.ek_normal.some((v) => !Number.isFinite(v))) { if (!bozuk) console.log('   ilk bozuk: tip', tip, 'K', k, 'n', n, 'cep', c, r.renk); bozuk++; } } }
      ol(`${ad}: ${say} uç girdide bozuk değer yok`, !bozuk, String(bozuk)); ol(`${ad}: şüpheli matematik yok`, !KUSUR.size, [...KUSUR].join(' · ')); } catch (h) { ol(ad, false, h.message); } }
} else if (is === 'nokta') {
  // çarşıdaki karenin benzeri: sola uzanan sıvalı duvar 26 m ötede, dünya konumu (-4030, -3050) dolayında
  for (const [ad, surum] of [['önce', process.env.ESKI ?? '0acf031'], ['sonra', null]]) { const M = await modul(surum), Z = hazirla(M, false), kam = { p: [-4030, 3, -3050], hedef: [-4030, 2.6, -3064], fov: 58 }, Y = [duvar(M, { o: [-4052, 0, -3051], yon: 0.45, L: 46, kat: 4, renk: '#cfd3c0' })];
    for (const [ka, kalinti] of [['sıfır', 0], ['NaN', NaN]]) { const say = { karma: 0 }, r = ciz(Z, Y, kam, 640, 360, { secenek: { kalinti, say } }); console.log(`${ad}: kalıntı ${ka}: ${r.top} pikselde bozuk ${r.bozuk}, karma dörtlü türev ${say.karma}`); if (ka === 'sıfır') { png(`nokta-${ad === 'önce' ? 'once' : 'sonra'}.png`, 640, 360, r.d); if (ad === 'sonra') ol('siyah nokta kalmadı', !r.bozuk && !say.karma); } } }
} else if (is === 'goruntu') {
  const M = await modul(process.env.ESKI), Z = hazirla(M, MOBIL), S = (process.env.SAHNE ?? 'duvar').split(','), en = +(process.env.EN ?? 960), boy = Math.round(en * 0.5);
  const sahne = await import(pathToFileURL(path.join(import.meta.dirname, 'ilce-ev-cephe-sahne.mjs')).href).catch(() => null); if (!sahne) throw new Error('sahne dosyası yok');
  for (const s of S) { const q = sahne.default[s](M, { duvar, hex }), b0 = Date.now(), r = ciz(Z, q.yuzey, q.kam, en, boy, q); png(`${etiket}-${s}.png`, en, boy, r.d); console.log(`  ${s}: bozuk ${r.bozuk} / ${r.top}, ${Date.now() - b0} ms`); }
}
console.log(kotu ? `${kotu} HATA` : 'hepsi tamam'); process.exit(kotu ? 1 : 0);
