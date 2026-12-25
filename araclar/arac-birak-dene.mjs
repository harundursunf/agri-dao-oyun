// Garajdan araç değişince eski modelin belleği geri veriliyor mu (ornek/arac-birak.js). Tarayıcısız: gerçek three.js çizicisi,
// yaratılan ve silinen tamponu, dokuyu ve köşe durumunu sayan sahte bir WebGL bağlamıyla koşar. aracUygula ornek.js'ten olduğu gibi okunur.
//   node araclar/arac-birak-dene.mjs                       sayım + her tür + ortak kaynaklar (telefon modelleri, ~30 sn)
//   node araclar/arac-birak-dene.mjs --masaustu            masaüstü modelleriyle (beş tür)
//   node araclar/arac-birak-dene.mjs --birakmadan          eski hâl: bırakma kapalı (sızıntıyı gösterir, HATA beklenir)
//   node araclar/arac-birak-dene.mjs --ikiz                aynı türden iki model hangi kaynağı paylaşıyor (yeni araç eklenince bak)
import fs from 'node:fs'; import v8 from 'node:v8'; import vm from 'node:vm'; import { registerHooks } from 'node:module';
const KOK = new URL('../ornek/', import.meta.url), url = (y) => new URL(y, KOK).href;
registerHooks({ resolve: (s, c, n) => (s === 'three' ? { url: url('lib/three.module.js'), shortCircuit: true } : s.startsWith('three/addons/') ? { url: url('lib/jsm/' + s.slice(13)), shortCircuit: true } : n(s, c)) });
const arg = process.argv.slice(2), MOBIL = !arg.includes('--masaustu'), BIRAKMADAN = arg.includes('--birakmadan');

// ---- sahte belge ve WebGL ----
const vekil = () => new Proxy(function () {}, { get: (h, k) => k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 10 : k === 'data' ? new Uint8ClampedArray(4) : vekil(), apply: () => vekil(), set: () => true, construct: () => vekil() });
const tuval = () => ({ width: 1, height: 1, style: {}, getContext: () => vekil(), addEventListener() {}, removeEventListener() {} });
globalThis.document = { createElement: tuval, createElementNS: tuval, addEventListener() {} };
globalThis.requestAnimationFrame ??= () => 0; globalThis.Path2D ??= class {};
const uyarilar = []; console.warn = (...a) => uyarilar.push(a.map((x) => x?.message ?? x).join(' '));

function sahteGL() {
  const canli = { tampon: new Map(), doku: new Map(), koseDurumu: new Set(), program: new Set(), cizimTamponu: new Map() };
  const bagli = {}, TIP = { vec2: 0x8b50, vec3: 0x8b51, vec4: 0x8b52, mat3: 0x8b5b, mat4: 0x8b5c, float: 0x1406, int: 0x1404, sampler2D: 0x8b5e, sampler3D: 0x8b5f, samplerCube: 0x8b60 };
  const SABIT = { VERSION: 0x1f02, SCISSOR_BOX: 0x0c10, VIEWPORT: 0x0ba2, LINK_STATUS: 0x8b82, ACTIVE_UNIFORMS: 0x8b86, ACTIVE_ATTRIBUTES: 0x8b89, FRAMEBUFFER_COMPLETE: 0x8cd5, TEXTURE_2D: 0x0de1, TEXTURE_3D: 0x806f, TEXTURE_CUBE_MAP: 0x8513, TEXTURE_2D_ARRAY: 0x8c1a, TEXTURE0: 0x84c0, COMPLETION_STATUS_KHR: 0x91b1, RGBA16F: 0x881a, RGBA32F: 0x8814, SHADING_LANGUAGE_VERSION: 0x8b8c, ARRAY_BUFFER: 0x8892, ELEMENT_ARRAY_BUFFER: 0x8893 };
  let no = 0x20000, birim = 0; const nesne = (tur) => ({ tur, no: ++no }), yer = (hedef) => `${birim}|${hedef}`;
  const bpp = (f) => (f === SABIT.RGBA32F ? 16 : f === SABIT.RGBA16F ? 8 : 4), dokuYaz = (hedef, b) => { const t = bagli[yer(hedef)]; if (t && canli.doku.has(t)) canli.doku.set(t, Math.max(canli.doku.get(t), b)); };
  const F = {
    createBuffer() { const o = nesne('tampon'); canli.tampon.set(o, 0); return o; }, deleteBuffer(o) { canli.tampon.delete(o); }, bindBuffer(h, o) { bagli['b' + h] = o; },
    bufferData(h, v) { const o = bagli['b' + h]; if (canli.tampon.has(o)) canli.tampon.set(o, typeof v === 'number' ? v : v.byteLength); },
    createTexture() { const o = nesne('doku'); canli.doku.set(o, 0); return o; }, deleteTexture(o) { canli.doku.delete(o); }, activeTexture(u) { birim = u; }, bindTexture(h, o) { bagli[yer(h)] = o; },
    texStorage2D(h, k, f, w, y) { dokuYaz(h, w * y * bpp(f) * (k > 1 ? 4 / 3 : 1)); }, texStorage3D(h, k, f, w, y, d) { dokuYaz(h, w * y * d * bpp(f)); },
    texImage2D(h, k, f, w, y) { if (typeof w === 'number' && typeof y === 'number') dokuYaz(h, w * y * bpp(f)); }, texImage3D(h, k, f, w, y, d) { dokuYaz(h, w * y * d * bpp(f)); },
    createRenderbuffer() { const o = nesne('cizimTamponu'); canli.cizimTamponu.set(o, 0); return o; }, deleteRenderbuffer(o) { canli.cizimTamponu.delete(o); }, bindRenderbuffer(h, o) { bagli.r = o; },
    renderbufferStorage(h, f, w, y) { if (bagli.r) canli.cizimTamponu.set(bagli.r, w * y * 4); }, renderbufferStorageMultisample(h, n, f, w, y) { if (bagli.r) canli.cizimTamponu.set(bagli.r, w * y * 4 * n); },
    createVertexArray() { const o = nesne('koseDurumu'); canli.koseDurumu.add(o); return o; }, deleteVertexArray(o) { canli.koseDurumu.delete(o); },
    createProgram() { const o = nesne('program'); o.kod = ''; canli.program.add(o); return o; }, deleteProgram(o) { canli.program.delete(o); },
    createShader(t) { return { t, kod: '' }; }, shaderSource(s, k) { s.kod = k; }, attachShader(p, s) { p.kod += '\n' + s.kod; },
    getShaderInfoLog: () => '', getProgramInfoLog: () => '', getShaderSource: () => '', getError: () => 0, isContextLost: () => false, checkFramebufferStatus: () => SABIT.FRAMEBUFFER_COMPLETE,
    getContextAttributes: () => ({ alpha: true, antialias: true }), getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }), getSupportedExtensions: () => [], getExtension: (ad) => (ad === 'EXT_color_buffer_float' ? {} : null),
    getParameter(p) { return p === SABIT.VERSION ? 'WebGL 2.0' : p === SABIT.SHADING_LANGUAGE_VERSION ? 'WebGL GLSL ES 3.00' : p === SABIT.SCISSOR_BOX || p === SABIT.VIEWPORT ? [0, 0, 800, 400] : 4096; },
    getProgramParameter(p, k) { coz(p); return k === SABIT.ACTIVE_UNIFORMS ? p.U.length : k === SABIT.ACTIVE_ATTRIBUTES ? p.A.length : true; },
    getActiveUniform: (p, i) => p.U[i], getActiveAttrib: (p, i) => p.A[i], getUniformLocation: (p, ad) => ({ ad }), getAttribLocation: (p, ad) => p.A.findIndex((a) => a.name === ad),
  };
  function coz(p) { // etkin sayılan özellik ve uniformlar: kaynaktaki düz bildirimler
    if (p.U) return; const ara = (re, ek) => { const m = new Map(); for (const [, t, ad] of p.kod.matchAll(re)) if (TIP[t] && !m.has(ad)) m.set(ad, { name: ad, type: TIP[t], size: 1 }); if (ek) for (const [ad, t] of ek) m.set(ad, { name: ad, type: TIP[t], size: 1 }); return [...m.values()]; };
    p.U = ara(/^\s*uniform\s+(?:lowp |mediump |highp )?(\w+)\s+(\w+)\s*;/gm); p.A = ara(/^\s*attribute\s+(\w+)\s+(\w+)\s*;/gm, /attribute mat4 instanceMatrix/.test(p.kod) ? [['instanceMatrix', 'mat4']] : null);
  }
  const gl = new Proxy(F, { get(h, k) { if (k in h) return h[k]; if (typeof k !== 'string') return undefined; if (/^[A-Z][A-Z0-9_]*$/.test(k)) return (SABIT[k] ??= ++no); return (h[k] = () => (/^create/.test(k) ? {} : undefined)); }, has: () => true });
  const top = (m) => [...m.values()].reduce((a, b) => a + b, 0);
  return { gl, canli, ozet: () => ({ tampon: canli.tampon.size, koseDurumu: canli.koseDurumu.size, doku: canli.doku.size, program: canli.program.size, mb: (top(canli.tampon) + top(canli.doku) + top(canli.cizimTamponu)) / 1e6 }) };
}

const T = await import(url('lib/three.module.js')), A = await import(url('araclar-modeller.js')), { surusAyarindan } = await import(url('surus.js'));
const { aracKaydet, aracBirak: gercekBirak } = await import(url('arac-birak.js')), aracBirak = BIRAKMADAN ? () => null : gercekBirak;
let hata = 0; const kontrol = (ad, ok, ek = '') => { if (!ok) hata++; console.log(`  ${ok ? 'tamam' : 'HATA '} ${ad.padEnd(56)} ${ek}`); };
const mats = (o) => [].concat(o.material ?? []);

if (arg.includes('--ikiz')) {
  const kaynak = (m) => { const g = new Map(), t = new Map(), z = new Map(); m.grup.traverse((o) => { const ad = o.name || o.type; if (o.geometry) g.set(o.geometry, ad); for (const x of mats(o)) { z.set(x, ad); if (x.map) t.set(x.map, `${ad} ${x.map.image?.width}x${x.map.image?.height}`); } }); return { g, t, z }; };
  for (const { tur } of A.ARAC_TURLERI) { const [a, b] = [0, 1].map(() => kaynak(A.aracModeliOlustur(tur, { mobil: MOBIL }))), f = (k, ort) => [...a[k]].filter(([x]) => b[k].has(x) === ort).map(([, ad]) => ad).join(', ') || '-'; console.log(`${tur.padEnd(11)} ortak geometri: ${f('g', true)} · ortak malzeme: ${f('z', true)} · ortak doku: ${f('t', true)} · kendi dokusu: ${f('t', false)}`); }
  process.exit(0);
}

// ---- küçük oyun: çizici, sahne, oyuncu arabası, trafik ----
function oyunKur() {
  const { gl, ozet } = sahteGL(), kanvas = { ...tuval(), width: 800, height: 400 };
  const renderer = new T.WebGLRenderer({ canvas: kanvas, context: gl }), sahne = new T.Scene(), kamera = new T.PerspectiveCamera(60, 2, 0.1, 500); kamera.position.set(0, 2, 12); renderer.debug.checkShaderErrors = false;
  const ortam = new T.DataTexture(new Uint8Array(768 * 4 * 4), 768, 4); ortam.mapping = T.CubeUVReflectionMapping; ortam.needsUpdate = true; sahne.environment = ortam;
  sahne.add(new T.DirectionalLight());
  const araba = { grup: new T.Group(), tekerler: [], onlar: [], model: null }, surus = { oz: {}, x: 0, z: 0 }; sahne.add(araba.grup);
  const isik = new T.SpotLight(), hedef = new T.Object3D(); isik.target = hedef; isik.visible = false; araba.grup.add(isik, hedef);
  // aracUygula: ornek.js'teki satırların kendisi
  const S = fs.readFileSync(new URL('ornek.js', KOK), 'utf8'), a = S.indexOf('const aracUygula = ('), b = S.indexOf('\n    };', a); if (a < 0 || b < 0) throw new Error('ornek.js içinde aracUygula bulunamadı');
  const kod = S.slice(S.indexOf('(', a), b) + '\n}', D = { aracModeliOlustur: A.aracModeliOlustur, surusAyarindan, araba, surus, sahne, renderer, MOBIL, farHedef: new Set([hedef]), ctx: { isiklar: { aracDegisti() {} } }, aracKaydet, aracBirak, console };
  const aracUygula = new Function(...Object.keys(D), `return ${kod}`)(...Object.values(D));
  const ciz = () => { sahne.traverse((o) => { o.frustumCulled = false; }); renderer.render(sahne, kamera); };
  const kabin = () => { const m = araba.model; m.icGorunum?.(true); m.ibreler?.hiz?.(40); m.aynalar?.ciz?.(renderer, sahne, kamera, { hepsi: true }); ciz(); }; // sürücü gözü: ekranlar ve aynalar da yüklenir
  const say = () => ({ ...ozet(), geometri: renderer.info.memory.geometries, dokuSay: renderer.info.memory.textures });
  return { renderer, sahne, kamera, araba, isik, hedef, aracUygula, ciz, kabin, say };
}
const yaz = (s) => `geometri ${s.geometri}, doku ${s.dokuSay}, tampon ${s.tampon}, köşe durumu ${s.koseDurumu}, program ${s.program}, ${s.mb.toFixed(1)} MB`;
// sürücü yerine geçen GLB: glbKopya gibi geometri, malzeme ve doku ortak, iskelet kopyaya özel; glb-surucu.js gibi modele sonradan eklenir
const ortakGeo = new T.SphereGeometry(0.4, 12, 8); { const n = ortakGeo.attributes.position.count; ortakGeo.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(n * 4), 4)); ortakGeo.setAttribute('skinWeight', new T.BufferAttribute(new Float32Array(n * 4).fill(0.25), 4)); }
const karDoku = new T.DataTexture(new Uint8Array(64), 4, 4); karDoku.needsUpdate = true; const ortakMat = new T.MeshStandardMaterial({ map: karDoku });
const surucu = () => { const s = new T.SkinnedMesh(ortakGeo, ortakMat), k = new T.Bone(), g = new T.Group(); s.add(k); s.bind(new T.Skeleton([k])); g.add(s, new T.Mesh(ortakGeo, ortakMat)); return g; };

const sureli = globalThis.setTimeout, arkaPlan = (acik) => { globalThis.setTimeout = acik ? sureli : () => 0; }; arkaPlan(false); const nefes = () => new Promise((r) => sureli(r, 4)); // arka plandaki kabin ışığı hesabı yalnız kendi bölümünde koşar (yoksa sıraya girip belleği doldurur); nefes: yarım kalan GLB istekleri sonuçlansın, eski modeli tutmasın
console.log(`== on kez değiştir (${MOBIL ? 'telefon' : 'masaüstü'} modelleri${BIRAKMADAN ? ', bırakma KAPALI' : ''})`);
{
  const O = oyunKur(), trafik = ['sedan', 'hatchback', 'kamyonet', 'panelvan', 'taksi', 'otobus'].map((t) => A.aracModeliOlustur(t, { mobil: MOBIL, ic: false, plaka: '04 AGR 04' })); trafik.forEach((m) => O.sahne.add(m.grup));
  const oyuncu = surucu(); O.sahne.add(oyuncu); // yürüyen karakter: sürücüyle aynı geometri
  const birak = new Set(), dinle = (nesne, ad) => nesne.addEventListener('dispose', () => birak.add(ad));
  for (const m of trafik) m.grup.traverse((o) => { if (o.geometry) dinle(o.geometry, 'trafik geometrisi'); for (const x of mats(o)) { dinle(x, 'trafik malzemesi'); if (x.map) dinle(x.map, 'trafik dokusu ' + o.name); } });
  dinle(ortakGeo, 'karakter geometrisi'); dinle(ortakMat, 'karakter malzemesi'); dinle(karDoku, 'karakter dokusu'); dinle(O.sahne.environment, 'ortam haritası');
  const tur = (t) => { O.aracUygula(t, '#335577', '04 AGR 04'); O.araba.model.grup.add(surucu()); O.ciz(); O.kabin(); O.ciz(); };
  const SIRA = ['sedan', 'luks', 'motor']; for (const t of SIRA) tur(t); tur('sedan'); const ilk = O.say(); console.log('  başta  ', yaz(ilk));
  for (let i = 1; i <= 10; i++) { tur(i === 5 ? 'sedan' : i % 3 === 0 ? 'motor' : i % 3 === 1 ? 'luks' : 'sedan'); } // 4→5: aynı tür yeniden seçilir
  tur('sedan'); const son = O.say(); console.log('  sonunda', yaz(son));
  for (const [ad, k] of [['geometri sayısı aynı', 'geometri'], ['doku sayısı aynı', 'dokuSay'], ['tampon sayısı aynı', 'tampon'], ['köşe durumu sayısı aynı', 'koseDurumu'], ['program sayısı aynı (yeniden derleme yok)', 'program']]) kontrol(ad, son[k] === ilk[k], `${ilk[k]} → ${son[k]}`);
  kontrol('ekran kartı belleği aynı', Math.abs(son.mb - ilk.mb) < 0.05, `${ilk.mb.toFixed(1)} → ${son.mb.toFixed(1)} MB`);
  kontrol('ortak geometri, malzeme ve doku bırakılmadı', !birak.size, [...birak].join(', '));
  kontrol('farlar yeni araçta duruyor', O.isik.parent === O.araba.grup && O.hedef.parent === O.araba.grup && O.araba.grup.children.length === 3);
}

console.log('== her tür: seç, sür, kabinden bak, yükle, değiştir → sayım başa döner');
{
  const O = oyunKur(), gez = async (tur) => {
    await nefes();
    O.aracUygula(tur, null, '04 AGR 04', { romork: true }); O.araba.grup.visible = true; const m = O.araba.model; m.grup.add(surucu()); O.ciz(); O.kabin();
    if (m.yukKoy) for (const [t, adet] of [['saman', 60], ['patates', 5], ['saman', 60]]) { m.yukKoy({ tur: t, adet }); O.ciz(); }
    if (m.yolcuAyarla) for (const n of [9, 0]) { m.yolcuAyarla(n); O.ciz(); }
    O.araba.grup.visible = false; const dolu = O.say(); O.aracUygula('hatchback', null, '04 AGR 04'); // yerine gelen araç çizilmez: hiçbir şeyi yüklü değildir
    const s = O.say(); return { s: [s.geometri, s.dokuSay, s.tampon, s.koseDurumu], mb: dolu.mb - s.mb };
  };
  O.sahne.add(surucu()); const TUR = MOBIL ? A.ARAC_TURLERI.map((a) => a.tur).filter((t) => t !== 'kesif') : ['minibus', 'traktor', 'motor', 'kamyon', 'otobus']; // masaüstü modelleri ağır: farklı yapıdaki beş tür
  // kesif (4x4) garajda seçilince yerine model konmaz: kipler/arazi.js'teki tek model kalır
  for (const t of BIRAKMADAN ? ['sedan'] : TUR) await gez(t); // ilk tur: ortak dokular, plakalar, gölgelendiriciler bir kez yüklensin
  let once = (await gez('sedan')).s; for (const t of TUR) { const { s, mb } = await gez(t), f = s.map((v, i) => v - once[i]); once = s; kontrol(t, f.every((v) => v === 0), `geri verilen ${mb.toFixed(1)} MB; artan geometri ${f[0]}, doku ${f[1]}, tampon ${f[2]}, köşe durumu ${f[3]}`); }
}

console.log('== kabin ışığı hesabı (arka planda, araç ilk çizilince başlar)'); arkaPlan(true);
{
  const O = oyunKur(), bekle = (ms) => new Promise((r) => setTimeout(r, ms)), dokular = () => O.say().dokuSay; O.sahne.add(surucu());
  for (const t of ['luks', 'sedan']) { O.aracUygula(t, null, '04 AGR 04'); O.ciz(); } const ilk = dokular();
  O.aracUygula('luks', null, '04 AGR 04'); O.ciz(); const eski = O.araba.model.grup; O.aracUygula('sedan', null, '04 AGR 04'); O.ciz(); const yeni = O.araba.model.grup; // hesap sürerken değişti
  for (let i = 0; i < 400 && !(eski.userData.kabinIsikHazir && yeni.userData.kabinIsikHazir); i++) await bekle(50);
  O.ciz(); kontrol('hesap bitti', !!(eski.userData.kabinIsikHazir && yeni.userData.kabinIsikHazir)); kontrol('hesap sürerken değişen araç doku bırakmıyor', dokular() === ilk, `${ilk} → ${dokular()}`);
  O.aracUygula('sedan', null, '04 AGR 04'); O.ciz(); kontrol('hesabı bitmiş araç değişince doku artmıyor', dokular() === ilk, `${ilk} → ${dokular()}`);
}
arkaPlan(false);

console.log('== eski model JavaScript belleğinde de kalmıyor');
{
  v8.setFlagsFromString('--expose-gc'); const cop = vm.runInNewContext('gc'), O = oyunKur(), iz = [], bekle = () => new Promise((r) => sureli(r, 30));
  for (const t of ['sedan', 'luks', 'motor', 'otobus', 'traktor', 'kamyon', 'sedan']) { O.aracUygula(t, null, '04 AGR 04'); O.araba.model.grup.add(surucu()); O.kabin(); O.ciz(); iz.push([t, new WeakRef(O.araba.model.grup), new WeakRef(O.araba.model.grup.getObjectByProperty('isMesh', true).geometry.attributes.position)]); }
  O.ciz(); for (let i = 0; i < 4; i++) { await bekle(); cop(); } const eskiler = iz.slice(0, -1);
  const kalan = (k) => eskiler.filter((q) => q[k].deref()).map((q) => q[0]); kontrol('köşe dizileri toplandı', !kalan(2).length, kalan(2).join(', ')); kontrol('model toplandı', !kalan(1).length, kalan(1).join(', '));
}

console.log('== garajın vitrini (garaj.js modelSil): ortak olan bırakılmaz, vitrin sayımı artmaz');
{
  const O = oyunKur(), oyuncu = surucu(), birak = new Set(); O.sahne.add(oyuncu); O.aracUygula('motor', null, '04 SS 1000'); O.araba.model.plakaAyarla('04 SS 1000'); O.ciz(); // oyundaki araç ve karakter
  const plakaM = []; O.araba.model.grup.traverse((o) => { if (/plaka/.test(o.name)) plakaM.push(o.material); }); for (const [n, ad] of [[ortakGeo, 'karakter geometrisi'], [ortakMat, 'karakter malzemesi'], ...plakaM.map((m) => [m, 'plaka malzemesi'])]) n.addEventListener('dispose', () => birak.add(ad));
  const S = fs.readFileSync(new URL('garaj.js', KOK), 'utf8'), a = S.indexOf('function modelSil('), modelSil = new Function('aracBirak', 'aracKaydet', `return ${S.slice(a, S.indexOf('\n', a))}`)(aracBirak, aracKaydet);
  const V = oyunKur(), vitrin = (tur) => { const m = aracKaydet(A.aracModeliOlustur(tur, { mobil: MOBIL, plaka: '04 SS 1000' })); m.grup.add(surucu()); V.sahne.add(m.grup); V.ciz(); V.sahne.remove(m.grup); modelSil(m, V.renderer); const s = V.say(); return `${s.geometri}/${s.dokuSay}/${s.koseDurumu}`; };
  const L = ['otobus', 'motor', 'traktor', 'luks'], ilk = L.map(vitrin).at(-1), son = [...L, ...L].map(vitrin).at(-1);
  kontrol('oyundaki karakter ve plaka bırakılmadı', !birak.size, [...birak].join(', ')); kontrol('vitrinde geometri/doku/köşe durumu artmıyor', ilk === son, `${ilk} → ${son}`);
}

const uy = uyarilar.filter((u) => /bırak|WebGL|THREE/.test(u)); kontrol('uyarı yok', !uy.length, [...new Set(uy)].slice(0, 3).join(' | '));
console.log(hata ? `\n${hata} HATA` : '\nhepsi tamam'); process.exit(hata ? 1 : 0);
