// Cephe gölgelendiricisinin (ornek/bina-cephe.js) tarayıcısız denemesi: gerçek GLSL metni ilce-ev-glsl.mjs ile işlemcide yürür.
//   node araclar/ilce-ev-cephe.mjs denetle            tür denetimi (masaüstü + telefonun bütün yolları), dal içinde kalan türev / doku; telefonun hızlı yolu ve ayrı korkuluk programı eski yolla aynı rengi veriyor mu
//   node araclar/ilce-ev-cephe.mjs nokta              siyah nokta: kabartının söndüğü şeritte bozuk piksel sayısı (şimdiki hâl ve HEAD~ eski hâl)
//   node araclar/ilce-ev-cephe.mjs goruntu <etiket>   örnek duvarlar → ciktilar/ilce-ev/<etiket>-*.png (ışık sade: yalnız cephe rengi ve kabartı)
//   node araclar/ilce-ev-cephe.mjs oluk               galvaniz sac damda titreşim (moiré): kamera 2 cm kayınca piksel değişimi, önce → şimdi
//   renk ve sıva payları gerçek binalarda: araclar/ilce-ev-cephe-renk.mjs ve ilce-ev-cephe-pay.mjs
//   node araclar/ilce-ev-cephe.mjs maliyet            piksel başına doku okuması ve işlem: önce (0acf031) → şimdi, dört uzaklıkta (denetim: 1 doku okuması = 32 işlem sayılır)
//     SATIR='masaüstü · ön yüz · uzak 90 m' ile: o satırın işlem dökümü (hangi kod satırı kaç işlem)
//   Ortam: ESKI=<commit> → o commit'teki bina-cephe.js ile · ILCE=eleskirt → o ilçenin tanımlarıyla · MOBIL=1 → telefon yolu · SAHNE=duvar,cati,uzak · EN=… görüntü eni
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import os from 'node:os'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
import { derle, tepeDerle, onIsle, dokuYap, KUSUR } from './ilce-ev-glsl.mjs';
const KOK = path.join(import.meta.dirname, '..'), [is = 'denetle', etiket = 'simdi'] = process.argv.slice(2), MOBIL = !!process.env.MOBIL, CIK = path.join(KOK, 'ciktilar/ilce-ev');
console.info = () => {}; if (process.env.ILCE) globalThis.location = { search: '?ilce=' + process.env.ILCE, href: 'http://x/' }; // ILCE=eleskirt: o ilçenin renk ve pay tanımlarıyla
const eskiler = new Set();
async function modul(surum) { // eski sürüm geçici dosyadan okunur (çalışma ağacına dokunulmaz)
  if (!surum) return import(pathToFileURL(path.join(KOK, 'ornek/bina-cephe.js')).href);
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'cephe-')), f = path.join(D, 'eski.mjs');
  fs.writeFileSync(f, execFileSync('git', ['show', `${surum}:ornek/bina-cephe.js`], { cwd: KOK, encoding: 'utf8' }).replace(/'\.\/(lib\/three\.module|ilce)\.js'/g, (_, a) => `'${pathToFileURL(path.join(KOK, `ornek/${a}.js`)).href}'`)); const M = await import(pathToFileURL(f).href); eskiler.add(M); return M;
}
// three.js standart malzemesinin yerine geçen sade iskelet: aynı #include adları, aynı değişkenler
const ISKELET = `#include <common>
varying vec2 vMapUv; varying vec3 vViewPosition; varying vec3 vNormal; varying vec3 vColor; varying vec4 gl_FragCoord; uniform sampler2D map; uniform vec3 uGunes; uniform vec3 cameraPosition;
vec4 gl_FragColor; vec3 ek_normal; vec2 ek_pm;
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
  ek_normal = normal; ek_pm = vec2(roughnessFactor, metalnessFactor);
  #include <opaque_fragment>
}`, PARCA = { common: '', map_fragment: '', color_fragment: 'diffuseColor.rgb *= vColor;', roughnessmap_fragment: '', metalnessmap_fragment: '', normal_fragment_maps: '', emissivemap_fragment: '', opaque_fragment: 'gl_FragColor = vec4(outgoingLight, 1.0);' };
// yol: 'hizli' oyundaki telefon yolu (CEPHE_HIZ, CEPHE_DK) · 'deliksiz' aynısı, korkuluğu ayrılmış ana ağ (oyunun telefonda kullandığı) · 'delik' o ayrı korkuluk ağının programı · 'yedek' köşe rengi olmayan malzeme: hızlı yol kapalı
const TASINAN = '#include <common>\nvarying vec3 vDk; varying vec3 vDkN;'; // stiller/ortak.js dokuEkle'nin taşıdıkları: hızlı yol onları kullanır
function hazirla(M, mobil, yol = mobil && M.cepheDelik ? 'hizli' : 'yedek') { // cepheMalzemesi'nin onBeforeCompile'ı gerçek hâliyle işler
  const hizli = yol !== 'yedek', ek = (s) => (hizli ? s.replace('#include <common>', TASINAN) : s), m0 = { userData: {}, clone: () => ({ userData: {} }) }; M.cepheMalzemesi(m0, { mobil, deliksiz: yol === 'deliksiz' });
  const m = yol === 'delik' ? M.cepheDelik(m0) : m0, sh = { uniforms: {}, vertexShader: ek('#include <common>\n#include <begin_vertex>'), fragmentShader: ek(ISKELET) }; m.onBeforeCompile(sh, null); const T0 = { ...m.defines, ...(hizli || !mobil ? { USE_MAP: '', USE_COLOR: '' } : {}) };
  const kaynak = sh.fragmentShader.replace(/#include <(\w+)>/g, (_, a) => PARCA[a] ?? `/* ${a} */`), tanim = { USE_MAP: '', ...T0 }, P = derle(kaynak, { tanim });
  const a = sh.uniforms.uCepheAtlas.value.image, o = sh.uniforms.uCepheOn.value.image, U = { uCepheAtlas: dokuYap(a.data, a.width, a.height), uCepheOn: dokuYap(o.data, o.width, 1, { yakin: true }), uCepheOnN: sh.uniforms.uCepheOnN.value, uGeceK: +(process.env.GECE ?? 0), map: dokuYap(new Uint8Array(4).fill(255), 1, 1), cameraPosition: [0, 0, 0] };
  for (const [k, v] of Object.entries(sh.uniforms)) if (!(k in U)) U[k] = v.value;
  // köşe gölgelendiricisindeki cTepe (tohum, ton): aynı derleyiciyle, nokta başına çağrılır; yüz boyunca sabit ya da yüksekliğe göre doğrusal olduğu için ara değerleme gerekmez
  const TP = tepeDerle(sh.vertexShader, { tanim: { USE_COLOR: '', ...T0 }, govde: !eskiler.has(M) }), duzFark = new Set();
  const tepe = (D) => { for (const g of D) { g.vDk = g.vBk; g.vDkN = g.vBkN; } if (TP) TP.calistir(D.map((g) => ({ iP: g.vBk, iN: g.vBkN, iK: g.vMapUv, iC: g.vColor, iE: g.vCep })), U).forEach((r, i) => { D[i].vColor = r.renk.slice(0, 3); for (const a of TP.cik) if (r.ek['ek_' + a] !== undefined) D[i][a] = r.ek['ek_' + a]; });
    for (const a of P.duz) for (const g of D) { if (!g[a].every((v, i) => v === D[3][a][i])) duzFark.add(a); g[a] = D[3][a]; } return D; }; // 'flat': ekran kartı üçgenin bir köşesinin değerini bütün yüze yayar; yüz içinde değişen bilgi flat olamaz
  return { P, U, tepe, tepeSayac: TP?.sayac, anahtar: m.customProgramCacheKey(), kaynak, duzFark, atar: /\bdiscard\b/.test(onIsle(kaynak, tanim)) };
}
function png(ad, en, boy, d) { // RGB 8 bit
  const c = (t, v) => { const b = Buffer.concat([Buffer.from(t), v]), u = Buffer.alloc(4), k = Buffer.alloc(4); u.writeUInt32BE(v.length); k.writeUInt32BE(zlib.crc32(b)); return Buffer.concat([u, b, k]); }, h = Buffer.alloc(13); h.writeUInt32BE(en); h.writeUInt32BE(boy, 4); h[8] = 8; h[9] = 2;
  const s = Buffer.alloc((en * 3 + 1) * boy); for (let y = 0; y < boy; y++) d.copy(s, y * (en * 3 + 1) + 1, y * en * 3, (y + 1) * en * 3); fs.mkdirSync(CIK, { recursive: true }); const f = path.join(CIK, ad); fs.writeFileSync(f, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), c('IHDR', h), c('IDAT', zlib.deflateSync(s)), c('IEND', Buffer.alloc(0))])); console.log('  →', path.relative(KOK, f));
}
const n3 = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, nk = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], ca = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ci = (a, b) => a.map((v, i) => v - b[i]), srgb = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055))), hex = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
// yüzey: { o: köşe, u: boy yönü, v: yükseklik yönü, L, H, uv(s, t), renk } → ışınla vurulan düzlem; kamera: { p, hedef, fov }
function ciz({ P, U: U0, tepe }, yuzeyler, kam, en, boy, { gunes = [0.35, 0.75, 0.55], secenek = {}, kare = null } = {}) {
  const ile = n3(ci(kam.hedef, kam.p)), sag = n3(ca(ile, [0, 1, 0])), ust = ca(sag, ile), f = boy / 2 / Math.tan(kam.fov * Math.PI / 360), d = Buffer.alloc(en * boy * 3), gor = (w) => [nk(w, sag), nk(w, ust), -nk(w, ile)], G = gor(n3(gunes)), U = { ...U0, cameraPosition: kam.p, uGunes: G }; let bozuk = 0, top = 0; // her görüntüde yeni nesne: çalıştırıcı uniform'ları nesne değişince okur
  for (const y of yuzeyler) y.n = n3(ca(y.u, y.v)); const [x0, y0, x1, y1] = kare ?? [0, 0, en, boy];
  for (let y = y0 & ~1; y < y1; y += 2) for (let x = x0 & ~1; x < x1; x += 2) {
    const isin = [0, 1, 2, 3].map((k) => { const px = x + (k & 1) + 0.5 - en / 2, py = boy / 2 - (y + (k >> 1) + 0.5); return ile.map((v, i) => v * f + sag[i] * px + ust[i] * py); });
    const vur = (r) => { let iyi = null; for (const q of yuzeyler) { const p = nk(r, q.n); if (p >= 0) continue; const t = nk(ci(q.o, kam.p), q.n) / p; if (t <= 0 || (iyi && t > iyi.t)) continue; const w = ci(kam.p.map((v, i) => v + r[i] * t), q.o), s = nk(w, q.u), h = nk(w, q.v); if (s >= 0 && s <= q.L && h >= 0 && h <= (q.Hf ? q.Hf(s) : q.H)) iyi = { t, q }; } return iyi?.q; };
    const Q = isin.map(vur); for (const q of new Set(Q)) {
      const uy = (k) => k * 3; if (!q) { isin.forEach((r, k) => { if (Q[k]) return; const g = n3(r)[1], c = g > 0 ? [0.36 - g * 0.2, 0.5 - g * 0.18, 0.7 - g * 0.06] : [0.32, 0.27, 0.2]; c.forEach((v, i) => { d[uy((y + (k >> 1)) * en + x + (k & 1)) + i] = srgb(v); }); }); continue; }
      const dortlu = isin.map((r) => { const t = nk(ci(q.o, kam.p), q.n) / nk(r, q.n), W = kam.p.map((v, i) => Math.fround(v + r[i] * t)), w = ci(W, q.o), s = nk(w, q.u), h = nk(w, q.v), uv = q.uv(s, h), vk = ci(W, kam.p); return { vBk: W, vBkN: q.n, vMapUv: [uv[0], uv[1]], vCep: q.cep ? q.cep(s, h) : [0, 0, 0, 0], vViewPosition: gor(vk).map((v) => Math.fround(-v)), vNormal: gor(q.n), vColor: q.renk, gl_FragCoord: [x + (isin.indexOf(r) & 1) + 0.5, boy - y - (isin.indexOf(r) >> 1) - 0.5, 0.5, 1] }; });
      const sk = P.sayac.isl, sd = P.sayac.dok; const ss = P.sayac.sat; P.sayac.sat = {}; tepe(dortlu); P.sayac.isl = sk; P.sayac.dok = sd; P.sayac.sat = ss; const R = P.calistir(dortlu, U, secenek);
      R.forEach((r, k) => { if (Q[k] !== q || !r) return; top++; const c = r.renk, kotu = c.slice(0, 3).some((v) => !Number.isFinite(v) || v < 0) || r.ek.ek_normal.some((v) => !Number.isFinite(v)); if (kotu) bozuk++; for (let i = 0; i < 3; i++) d[uy((y + (k >> 1)) * en + x + (k & 1)) + i] = kotu ? 0 : srgb(c[i]); });
    }
  }
  return { d, bozuk, top };
}
// üç katlı sıradan ev cephesi (bina.js'teki gibi: P eksen aralığı, pencere 1,3 × 1,35, kat 2,9)
const duvar = (M, { o, yon = 0, L, kat = 3, renk, tip = M.TIP.SIVA, nB, on = {}, h0 = -0.3, s0 = 0 }) => { const u = [Math.cos(yon), 0, -Math.sin(yon)], K = M.cepheKayit({ P: 3, W: 1.3, H: 1.35, alt: 0.95, katY: 2.9, zY: 3, kapi: true, bAr: 2, ...on }), n = nB ?? Math.floor(L / (on.P ?? 3)), H = kat * 2.9 + 0.4 - h0; return { o: [o[0], o[1] + h0, o[2]], u, v: [0, 1, 0], L, H, renk: hex(renk), uv: (s, h) => { const r = M.kodUV(K, s + s0 - (L - n * (on.P ?? 3)) / 2, tip, n, h + h0); return [Math.fround(r[0]), Math.fround(r[1])]; } }; };

// sac çatı yüzü: saçaktan mahyaya bir eğik dörtgen (o: saçak köşesi, yon: saçak doğrultusu)
const cati = (M, { o, yon = 0, L, egim = 18, boy, renk, tip = M.TIP.SAC }) => { const e = egim * Math.PI / 180, u = [Math.cos(yon), 0, -Math.sin(yon)], ic = [-Math.sin(yon), 0, -Math.cos(yon)]; return [{ o, u, v: [ic[0] * Math.cos(e), Math.sin(e), ic[2] * Math.cos(e)], L, H: boy / Math.cos(e), renk: hex(renk), uv: (s) => { const r = M.kodUV(0, s, tip, 0, 0); return [Math.fround(r[0]), Math.fround(r[1])]; } }]; };

let kotu = 0; const ol = (ad, iyi, ek = '') => { console.log(iyi ? 'TAMAM' : 'HATA ', ad, ek); if (!iyi) kotu++; };
if (is === 'denetle') {
  const M = await modul(process.env.ESKI);
  const YOL = [['masaüstü', false, 'yedek'], ['telefon', true, 'yedek'], ...(M.cepheDelik ? [['telefon hızlı', true, 'hizli'], ['telefon deliksiz', true, 'deliksiz'], ['telefon korkuluk', true, 'delik']] : [])], CIKTI = {};
  for (const [ad, mobil, yol] of YOL) { try { const { P, U, tepe, anahtar, duzFark, atar } = hazirla(M, mobil, yol), C = (CIKTI[ad] = []); ol(`${ad}: GLSL türleri doğru`, true, anahtar); if (yol !== 'yedek') { ol(`${ad}: hızlı yol açık, düz bilgi var`, P.duz.length > 0, P.duz.join(' ')); ol(`${ad}: ${yol === 'deliksiz' ? "programda discard yok" : 'korkuluk çubukları atılıyor'}`, atar === (yol !== 'deliksiz')); } ol(`${ad}: dal içinde türev yok`, !P.dalTurev.length, P.dalTurev.join(' · ')); ol(`${ad}: dal içinde doku yok`, !P.dalDoku.length, P.dalDoku.join(' · '));
      // bütün tipler ve uç girdilerle yürüt: bozuk değer çıkmasın
      let bozuk = 0, say = 0; const N = [[0, 0, 1], [0.7071, 0, 0.7071], [0, 1, 0], [0, -1, 0], [0.3, 0.9, 0.1]], K = [0, M.cepheKayit({ P: 3, W: 1.3, H: 1.35, alt: 0.95, katY: 2.9, zY: 3, kapi: true, bAr: 2, balkon: true }), M.cepheKayit({ P: 2.4, W: 0.7, H: 0.6, alt: 1.6, katY: 2.7, zY: 3.4, dukkan: true, bAr: 1, stil: 2 })]; KUSUR.clear();
      for (let tip = 0; tip <= 20; tip++) for (const k of K) for (const n of N) for (const c of [[0, 0, 0, 0], [0.4, 0.7, 2, 1.2]]) for (let q = 0, kor = tip === M.TIP.KORKULUK && c[3] > 0; q < (kor ? 240 : 24); q++) { const nn = n3(n), s = (q * 1.37) % 9 - 0.4, h = (q * 0.73) % 9 - 0.6, b = 0.002 * 4 ** (q % 5); U.cameraPosition = [0, 1.6, 8]; U.uGunes = n3([0.3, 0.8, 0.5]);
        const D = [0, 1, 2, 3].map((i) => { const a = (i & 1) * b, e = (i >> 1) * b, uv = tip ? M.kodUV(k, s + a, tip, 3, h - e) : [0.2 + a, 0.7 - e], W = [s + a - 4000, h - e, 3000]; return { vBk: W.map(Math.fround), vBkN: nn, vMapUv: [...uv].map(Math.fround), vCep: kor ? [0.0173 * q + a, 0.005 * q + e, 2, 1.2] : c, vViewPosition: [s + a, h - e, 7].map((v) => Math.fround(-v)), vNormal: [0.1, 0.2, 0.97], gl_FragCoord: [q + (i & 1) + 0.5, q + (i >> 1) + 0.5, 0.5, 1], vColor: tip === 12 ? [1 + (q & 1), (q % 6) / 8, 0.4] : [0.6, 0.55, 0.5] }; });
        for (const r of P.calistir(tepe(D), U)) { C.push(r ? [tip, !!k, ...r.renk.slice(0, 3), ...r.ek.ek_normal, ...r.ek.ek_pm] : [tip, !!k]); if (r) { say++; if (r.renk.some((v) => !Number.isFinite(v) || v < 0) || r.ek.ek_normal.some((v) => !Number.isFinite(v))) { if (!bozuk) console.log('   ilk bozuk: tip', tip, 'K', k, 'n', n, 'cep', c, r.renk); bozuk++; } } } }
      ol(`${ad}: ${say} uç girdide bozuk değer yok`, !bozuk, String(bozuk)); ol(`${ad}: şüpheli matematik yok`, !KUSUR.size, [...KUSUR].join(' · ')); if (yol !== 'yedek') ol(`${ad}: düz bilgi yüz içinde değişmiyor`, !duzFark.size, [...duzFark].join(' ')); } catch (h) { ol(ad, false, h.message); } }
  // telefonun yolları birbirinin aynısını çizmeli: hızlı = yedek (bütün tipler) · korkuluğu ayrılmış ağ = hızlı (korkuluk dışında) · korkuluk programı = hızlı (yalnız korkuluk). Ön ayarsız is lekesi ağlarda yok, orada atma beklenmez.
  if (M.cepheDelik) for (const [ad, eski, hangi] of [['telefon hızlı', 'telefon', () => true], ['telefon deliksiz', 'telefon hızlı', (t, k) => t !== M.TIP.KORKULUK && (t !== M.TIP.IS || k)], ['telefon korkuluk', 'telefon hızlı', (t) => t === M.TIP.KORKULUK]]) { const a = CIKTI[ad] ?? [], b = CIKTI[eski] ?? []; let en = 0, say = 0, atma = 0; a.forEach((r, i) => { const q = b[i]; if (!hangi(r[0], r[1])) return; say++; if (!q || r.length !== q.length) atma++; else for (let j = 2; j < r.length; j++) en = Math.max(en, Math.abs(r[j] - q[j])); }); ol(`${ad} = ${eski}: ${say} noktada renk, normal, pürüz ve metal aynı`, say > 0 && a.length === b.length && !atma && en < 1e-6, `en büyük fark ${en.toExponential(1)}, atma farkı ${atma}`); }
} else if (is === 'nokta') {
  // çarşıdaki karenin benzeri: sola uzanan sıvalı duvar 26 m ötede, dünya konumu (-4030, -3050) dolayında
  for (const [ad, surum] of [['önce', process.env.ESKI ?? '0acf031'], ['sonra', null]]) { const M = await modul(surum), Z = hazirla(M, false), kam = { p: [-4030, 3, -3050], hedef: [-4030, 2.6, -3064], fov: 58 }, Y = [duvar(M, { o: [-4052, 0, -3051], yon: 0.45, L: 46, kat: 4, renk: '#cfd3c0' })];
    { const C = hazirla(M, false), say = { karma: 0 }, r = ciz(C, cati(M, { o: [-4042, 3, -3056], yon: 0.1, L: 16, egim: 16, boy: 8, renk: '#d3d7d1' }), { p: [-4034, 5.6, -3050], hedef: [-4035, 4, -3058], fov: 58 }, 640, 360, { secenek: { kalinti: 0, say } }); console.log(`${ad}: galvaniz çatı: ${r.top} pikselde bozuk ${r.bozuk}, karma dörtlü türev ${say.karma}`); png(`nokta-cati-${ad === 'önce' ? 'once' : 'sonra'}.png`, 640, 360, r.d); if (ad === 'sonra') ol('çatıda siyah nokta kalmadı', !r.bozuk && !say.karma); }
    for (const [ka, kalinti] of [['sıfır', 0], ['NaN', NaN]]) { const say = { karma: 0 }, r = ciz(Z, Y, kam, 640, 360, { secenek: { kalinti, say } }); console.log(`${ad}: kalıntı ${ka}: ${r.top} pikselde bozuk ${r.bozuk}, karma dörtlü türev ${say.karma}`); if (ka === 'sıfır') { png(`nokta-${ad === 'önce' ? 'once' : 'sonra'}.png`, 640, 360, r.d); if (ad === 'sonra') ol('siyah nokta kalmadı', !r.bozuk && !say.karma); } } }
} else if (is === 'goruntu') {
  const M = await modul(process.env.ESKI), Z = hazirla(M, MOBIL), S = (process.env.SAHNE ?? 'duvar').split(','), en = +(process.env.EN ?? 960), boy = Math.round(en * 0.5);
  const sahne = await import(pathToFileURL(path.join(import.meta.dirname, 'ilce-ev-cephe-sahne.mjs')).href).catch(() => null); if (!sahne) throw new Error('sahne dosyası yok');
  for (const s of S) { const q = sahne.default[s](M, { duvar, hex }), b0 = Date.now(), r = ciz(Z, q.yuzey, q.kam, en, boy, q); png(`${etiket}-${s}.png`, en, boy, r.d); console.log(`  ${s}: bozuk ${r.bozuk} / ${r.top}, ${Date.now() - b0} ms`); }
}
if (is === 'maliyet') { // piksel başına ortalama doku okuması ve skaler işlem: önce (0acf031) ve şimdi
  const FOV = 2 * Math.atan(Math.tan(29 * Math.PI / 180) * 16 / 1080) * 180 / Math.PI, D = [['yakın 6 m', 6], ['orta 25 m', 25], ['uzak 90 m', 90], ['çok uzak 300 m', 300]], T = {};
  for (const [ad, surum] of [['önce', process.env.ESKI ?? '0acf031'], ['şimdi', null]]) { const M = await modul(surum); for (const mobil of [false, true]) { if (surum && mobil) M.CEPHE.mobil = true; const Z = hazirla(M, mobil), X = 106, Zk = 170;
    const cep = (s, h) => [s, h, 4, 2.8], yan = { kapi: false, bAr: 0 }, Y = { 'ön yüz': (i) => duvar(M, { o: [X - 6 + i * 23, 0, Zk], L: 12, renk: '#d9c39a', on: { balkon: false } }), 'kör yüz': (i) => ({ ...duvar(M, { o: [X - 6 + i * 23, 0, Zk], L: 12, renk: '#d9c39a' }), uv: (s, h) => M.kodUV(0, s, 1, 3, h - 0.3).map(Math.fround) }), 'briket': (i) => duvar(M, { o: [X - 6 + i * 23, 0, Zk], L: 12, renk: '#8d8a82', tip: 2, on: yan }), 'sac dam': (i) => cati(M, { o: [X - 6 + i * 23, 3, Zk], L: 12, egim: 20, boy: 5, renk: '#9b2f22' })[0], 'vitrin': (i) => ({ o: [X - 6 + i * 23, 0, Zk], u: [1, 0, 0], v: [0, 1, 0], L: 4, H: 2.8, renk: [0.1, 0.1, 0.1], uv: (s, h) => M.kodUV(0, s, 12, 0, h).map(Math.fround), cep }) };
    for (const [ya, y] of Object.entries(Y)) for (const [da, d] of D) { let isl = 0, dok = 0, n = 0; if (process.env.SATIR && `${mobil ? 'telefon' : 'masaüstü'} · ${ya} · ${da}` !== process.env.SATIR) continue; Z.P.sayac.sat = {}; for (let i = 0; i < 120; i++) { const q = y(i % 24), a1 = (i * 0.618) % 1, a2 = (i * 0.7549) % 1, hd = [0, 1, 2].map((j) => q.o[j] + q.u[j] * q.L * (0.05 + 0.9 * a1) + q.v[j] * q.H * (0.05 + 0.9 * a2)), k = [hd[0] + d * 0.35, 2.2 + (ya === 'sac dam' ? 4 + d * 0.25 : 0), Zk + d]; Z.P.sayac.isl = Z.P.sayac.dok = 0; const r = ciz(Z, [q], { p: k, hedef: hd, fov: FOV }, 16, 16); isl += Z.P.sayac.isl; dok += Z.P.sayac.dok; n += r.top; }
      if (process.env.SATIR) { const L = Z.kaynak.split('\n'); console.log(`--- ${ad}`); for (const [l, k] of Object.entries(Z.P.sayac.sat).sort((a, b) => b[1] - a[1]).slice(0, 34)) console.log((k / n).toFixed(1).padStart(7), l, L[l - 1].trim().slice(0, 150)); }
      const a = `${mobil ? 'telefon' : 'masaüstü'} · ${ya} · ${da}`; (T[a] ??= {})[ad] = [dok / n, isl / n]; } } }
  let kd = 0; for (const [a, t] of Object.entries(T)) { const [o, s] = [t['önce'], t['şimdi']], f = (s[1] / o[1] - 1) * 100; console.log(`${a.padEnd(40)} doku ${o[0].toFixed(1)} → ${s[0].toFixed(1)}   işlem ${o[1].toFixed(0)} → ${s[1].toFixed(0)} (%${f.toFixed(0)})`); if (/uzak/.test(a) && (s[0] > o[0] + 0.05 || s[1] + 32 * s[0] > (o[1] + 32 * o[0]) * 1.03)) kd++; }
  ol('uzak piksel eskisinden pahalı değil', !kd, `${kd} satır`);
}
if (is === 'oluk') { // galvaniz damda titreşim: kamera 2 cm kayınca piksel parlaklığındaki değişim (karesel ortalama, 0–255), önce ve şimdi
  for (const d of [12, 25, 50, 90]) { const S = []; for (const surum of [process.env.ESKI ?? '0acf031', null]) { const M = await modul(surum), Z = hazirla(M, MOBIL), Y = cati(M, { o: [100, 6, 170], L: 14, egim: 20, boy: 5, renk: '#b9bdba' }), K = (k) => ciz(Z, Y, { p: [100 + d * 0.8 + k, 9, 170 + d * 0.6], hedef: [107, 6.8, 168], fov: 6 }, 160, 90, {}).d.map((v) => v); const a = K(0), b = K(0.02); let t = 0, n = 0; for (let i = 0; i < a.length; i += 3) { t += (a[i] - b[i]) ** 2; n++; } S.push(Math.sqrt(t / n)); } console.log(`${d} m: ${S[0].toFixed(2)} → ${S[1].toFixed(2)}`); }
}
console.log(kotu ? `${kotu} HATA` : 'hepsi tamam'); process.exit(kotu ? 1 : 0);
