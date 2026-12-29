// Araçların yere oturuşu, tarayıcısız: her lastiğin en alt noktası ile altındaki GÖRÜNEN yüzey arasındaki fark (cm; eksi: gömülü, artı: havada).
//   node araclar/arac-oturus-dene.mjs model                         garajdaki ve trafikteki bütün modeller: lastik altı y = 0 mı, teker ölçüsü fizikle tutuyor mu, gövde yere giriyor mu
//   node araclar/arac-oturus-dene.mjs <ilçe> [park|trafik|kir|surus …]   ilçenin gerçek dünyası (sahne.js, koyler.js, ilçe yapıları) kurulur; bölüm verilmezse hepsi
//     park    kasabada park eden araçlar, avlu araçları (ilce-hayat.js), oyuncunun bıraktığı araba, yol kenarındaki 4x4 ve minibüs
//     trafik  kasaba trafiği (trafik.js) ve dolmuş (hayat.js): oyundaki kodla yürütülür, her adımda bütün tekerler ölçülür
//     kir     kasaba dışı trafik (kir-trafik.js): tır, otobüs, minibüs, traktör, binek
//     surus   garajdaki bütün araçlar kasaba asfaltı, kaldırım, köy asfaltı, toprak yol ve arazide: dururken ve giderken
//   TUR=<tür,…> (surus) · SOR="x,z,yon;…" (o yerdeki yüzeyler) · MOBIL=1 (telefon sürümü) · AYRINTI=1 (en kötü yerler) · ADIM=<sayı> (trafik adımı) · TOHUM=<sayı>
// Görünen yüzey: arazi ağı, çizilen yol üçgenleri, köprü, kaldırım ve döşeme üçgenleri, ilçe yapılarının döşemeleri; köyde zemin.gorunurY.
// Sınırı aşan HATA'dır ve çıkış kodu 1 olur. Oyun dosyalarını değiştirmez.
import './ilce-uc.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { registerHooks } from 'node:module';
const ILCELER = ['dogubayazit', 'merkez', 'diyadin', 'taslicay', 'eleskirt', 'hamur', 'tutak', 'patnos'], [ilce, ...BOLUM] = process.argv.slice(2), KOK = path.join(import.meta.dirname, '../ornek');
if (ilce !== 'model' && !ILCELER.includes(ilce)) { console.error('model ya da ilçe yaz:', ILCELER.join(' ')); process.exit(2); }
const { MOBIL, AYRINTI, ADIM = '160', TOHUM = '20261226' } = process.env, mobil = !!MOBIL, t0 = performance.now(), ister = (b) => !BOLUM.length || BOLUM.includes(b);
{ let t = +TOHUM; Math.random = () => { t = (t + 0x6d2b79f5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }

// ---- oyunun modülleri: arazi ağı hesaplanmaz, araç listeleri ve avlu planı dışarı açılır (yalnız bellekte) ----
const YAMA = {
  'sahne.js': [['function araziHesap(p) {', 'function araziHesap(p) { return null; }\nfunction __araziHesap(p) {'], ['function araziGeometri(iz, s) {', 'function araziGeometri(iz, s) { return globalThis.__bosArazi(iz, THREE); }\nfunction __araziGeometri(iz, s) {']],
  'arac-kalabalik.js': [["export function aracKalabalikKur(araclar, { mobil = false, ad = 'park'", "export function aracKalabalikKur(araclar, ek) { (globalThis.__kalabalik ??= []).push({ ad: ek?.ad ?? 'park', araclar }); return __aracKalabalikKur(araclar, ek); }\nfunction __aracKalabalikKur(araclar, { mobil = false, ad = 'park'"]],
  'koyler.js': [['hazirla(x, z) { guncelle(x, z, true);', '__karo(x, z) { for (const t of karolar.values()) if (!t.ince && kutuUzak(t.x0, t.z0, t.x1, t.z1, x, z) < R_KARO) t.ince = {}; }, hazirla(x, z) { guncelle(x, z, true);']], // yakındaki arazi karosu ince sayılır (oyunda da öyle), ağı kurulmaz
  'ilce-hayat.js': [['const planlar = new Map()', 'globalThis.__avlu = { A, yerler, yer: (q) => AVLU_YER }; const planlar = new Map()']],
};
registerHooks({ load(url, b, sonraki) {
  const r = sonraki(url, b), ad = url.split('/').pop().split('?')[0]; if (!YAMA[ad] || !url.includes('/ornek/')) return r;
  let s = r.source.toString(); for (const [a, y] of YAMA[ad]) { if (!s.includes(a)) throw new Error(`${ad}: yama yeri bulunamadı: ${a}`); s = s.replace(a, () => y.replace('AVLU_YER', () => /parkAraci\((\[q\.x[^\]]*\])/.exec(s)?.[1] ?? '[q.x, q.y, q.z, q.yon]')); } return { ...r, source: s };
} });
globalThis.__bosArazi = (iz, T) => { const n = iz.nx * iz.nz, g = new T.BufferGeometry(); for (const a of ['position', 'color', 'normal']) g.setAttribute(a, new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(0), 1)); g.boundingSphere = new T.Sphere(); return g; };
const cizim = new Proxy({}, { get: (_, k) => (k === 'canvas' ? tuval() : k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? (a, b, w, h) => ({ width: w ?? a, height: h ?? b, data: new Uint8ClampedArray(4 * (w ?? a) * (h ?? b)) }) : /Gradient/.test(String(k)) ? () => ({ addColorStop() {} }) : k === 'createPattern' ? () => ({}) : () => {}), set: () => true });
function tuval() { return { width: 1, height: 1, style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, getContext: () => cizim, toDataURL: () => '', addEventListener() {}, removeEventListener() {}, appendChild() {}, append() {}, prepend() {}, remove() {}, setAttribute() {}, querySelector: () => tuval(), querySelectorAll: () => [] }; }
const resim = () => { const h = {}, o = { style: {}, addEventListener(a, f) { h[a] = f; }, removeEventListener() {} }; Object.defineProperty(o, 'src', { set: () => setTimeout(() => h.error?.({ type: 'error' }), 0) }); return o; };
globalThis.document = { createElement: tuval, createElementNS: resim, documentElement: tuval(), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, head: tuval(), body: tuval() };
globalThis.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 0); globalThis.Path2D ??= class { moveTo() {} lineTo() {} closePath() {} arc() {} rect() {} };
const yaz = console.log, sessiz = () => { console.log = console.info = console.warn = console.error = () => {}; }, sesli = () => { console.log = yaz; };
const nefes = (ms = 0) => new Promise((r) => setTimeout(r, ms)), cm = (v) => (v * 100).toFixed(1), gecen = () => ((performance.now() - t0) / 1000).toFixed(0);
let hataSay = 0; const HATA = (y) => { hataSay++; yaz('HATA ' + y); };

const V = ilce === 'model' ? null : await (await import('./hikaye-veri.mjs')).hikayeVeriKur(ilce); // ilçe, oyunun öbür modüllerinden önce açılır
const THREE = await import('../ornek/lib/three.module.js'), AM = await import('../ornek/araclar-modeller.js'), TT = await import('../ornek/teker-temas.js'), { tekerTemasKur } = TT;
const TURLER = AM.ARAC_TURLERI.map((a) => a.tur), IKI = new Set(['motor', 'enduro', 'hiper', 'naked']);

// ---- modelin lastik altları: yere yakın köşeler teker teker öbeklenir → [{ x, y, z, o: ağ, i: köşe, k: örnek }] ----
const _v = new THREE.Vector3(), _m = new THREE.Matrix4();
function noktaAl(p, hedef = _v) { hedef.fromBufferAttribute(p.o.geometry.attributes.position, p.i); if (p.o.isInstancedMesh) { p.o.getMatrixAt(p.k, _m); hedef.applyMatrix4(_m); } return hedef; }
const agBak = (kok, f) => kok.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh) return; for (let p = o; p && p !== kok.parent; p = p.parent) if (!p.visible) return; f(o); });
function lastikler(model, esik = 0.09) {
  const G = model.grup, ters = new THREE.Matrix4(), L = []; G.updateMatrixWorld(true); ters.copy(G.matrixWorld).invert(); const T = new Set(model.tekerler ?? []);
  agBak(G, (o) => { const P = o.geometry.attributes.position; if (!P) return; const n = o.isInstancedMesh ? o.count : 1, d = o.geometry.drawRange, ix = o.geometry.index, son = Math.min(ix ? ix.count : P.count, d.start + d.count), gor = new Set(); for (let q = d.start; q < son; q++) gor.add(ix ? ix.getX(q) : q);
    for (let k = 0; k < n; k++) for (const i of gor) { const p = { o, i, k }; noktaAl(p).applyMatrix4(o.matrixWorld).applyMatrix4(ters); if (_v.y < esik) L.push({ ...p, x: _v.x, y: _v.y, z: _v.z, teker: T.has(o) || /teker|lastik/i.test(o.name) || o.isInstancedMesh }); } });
  L.sort((a, b) => a.y - b.y); const S = []; for (const p of L) if (!S.some((q) => Math.abs(q.z - p.z) < 0.62 && Math.abs(q.x - p.x) < 0.5)) S.push(p);
  const yanda = S.filter((p) => Math.abs(p.x) > 0.4); return (yanda.length >= 4 ? yanda : S.filter((p) => Math.abs(p.x) < 0.15)).sort((a, b) => b.z - a.z || b.x - a.x); // orta parça (araç altı ayrıntısı) lastik değildir
}
if (ilce === 'model') {
  console.warn = () => {}; yaz('tür         sürüm      lastik altı (cm)                         yarıçap model/ayar   dingil model/ayar  gövde altı');
  const { KABUK } = await import('../ornek/arac-kabuk-veri.js'), { yayliMi } = await import('../ornek/arac-surus.js');
  for (const tur of [...TURLER, 'tir']) for (const [ad, sec] of [['masaüstü', {}], ['mobil', { mobil: true }], ['sade', { ic: false }], ['sade mobil', { ic: false, mobil: true }]]) {
    if (/sade/.test(ad) && (IKI.has(tur) || tur === 'kesif')) continue; let m; try { m = AM.aracModeliOlustur(tur, sec); } catch (h) { HATA(`${tur} ${ad}: kurulamadı: ${h.message}`); continue; }
    if (tur === 'kesif') { m.tekerlerAyarla?.([m.R, m.R, m.R, m.R], [0, 0, 0, 0], 0, 0); }
    const S = lastikler(m), ayar = m.surusAyar ?? {}, R = m.R ?? m.tekerYaricap ?? (m.tekerler ?? [])[0]?.userData?.yaricap ?? m.onlar?.[0]?.position.y, z = S.filter((p) => p.x > (IKI.has(tur) ? -1 : 0.2)).map((p) => p.z), dingil = z.length > 1 ? Math.max(...z) - Math.min(...z) : 0;
    yaz(`${tur.padEnd(11)} ${ad.padEnd(10)} ${S.map((p) => cm(p.y)).join(' ').padEnd(40)} ${(R ?? 0).toFixed(3)}/${(ayar.tekerYaricap ?? 0).toFixed(3)}          ${dingil.toFixed(2)}/${(ayar.aks ?? 0).toFixed(2)}   ${S.filter((p) => !p.teker).length ? 'tekerden başka ' + S.filter((p) => !p.teker).length + ' öbek' : ''}`);
    const L = S.map((p) => p.y);
    if (Math.min(...L) < -0.02 || Math.max(...L) > 0.025) HATA(`${tur} ${ad}: lastik altı ${cm(Math.min(...L))} … ${cm(Math.max(...L))} cm (0 olmalı)`); if (!/sade/.test(ad) && tur !== 'kesif' && R && ayar.tekerYaricap && Math.abs(R - ayar.tekerYaricap) > 0.012) HATA(`${tur} ${ad}: teker yarıçapı ${R.toFixed(3)}, sürüş ayarında ${ayar.tekerYaricap}`);
    const temas = !/sade/.test(ad) && !IKI.has(tur) && tur !== 'kesif' ? tekerTemasKur(m) : null; if (temas && !temas.gecerli) HATA(`${tur} ${ad}: teker teması çıkarılamadı (tekerler zemine oturmaz)`); if (temas && !yayliMi(tur) && !['traktor', 'bicerdover', 'tir'].includes(tur)) HATA(`${tur}: arac-surus.js'te yayı yok`);
  }
  for (const [tur, k] of Object.entries(KABUK)) { let en = Infinity; for (let q = 1; q < k.p.length; q += 3) en = Math.min(en, k.p[q] / 1000); if (en < 0) HATA(`kabuk ${tur}: en alt ${cm(en)} cm`); }
  yaz(hataSay ? `${hataSay} HATA` : 'bütün modeller tamam'); process.exit(hataSay ? 1 : 0);
}

// ---- dünya (gorev-yolu-dene.mjs ile aynı sıra) ----
sessiz();
const S0 = await import('../ornek/sahne.js'), { yolAgiKur } = await import('../ornek/yol-agi.js'), { YolAgi } = await import('../ornek/yolbul.js'), { Surus, AraziSurus, surusAyarindan } = await import('../ornek/surus.js'), { aracSurusKur, yayliMi } = await import('../ornek/arac-surus.js'), { koylerKur } = await import('../ornek/koyler.js');
const AK = await import('../ornek/arac-kalabalik.js'), { KABUK } = await import('../ornek/arac-kabuk-veri.js');
const ham = (a) => { const b = fs.readFileSync(path.join(KOK, V.I.VERI, a)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, J = (a) => { try { return JSON.parse(fs.readFileSync(path.join(KOK, V.I.VERI, a), 'utf8')); } catch { return null; } };
Object.assign(S0.AYAR, { mobil, binaErtele: 1, bitkiOran: 0.01 }); const yakinH = new Float32Array(ham('yakin.bin'));
if (V.I.DOGU) { (await import('../ornek/stadyum.js')).stadyumZeminDuzle(V.meta.yakin, yakinH); V.sehir.sarayArazi = ham('saray-arazi.bin'); }
const d = S0.dunyaKur(V.meta, yakinH, new Float32Array(ham('uzak.bin')), V.sehir, { bolgeler: J('bolgeler.json'), duzen: {}, yerler: V.yerler, ekler: Object.fromEntries(Object.entries(V.meta.ekler ?? {}).map(([k, b]) => [k, new Float32Array(ham(b.dosya))])) });
const zemin = d.zemin, sahne = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(), eksik = [], temelY = zemin.yuzeyY; // temelY: ilçe yapıları yüzeyi sarmadan önceki kasaba yüzeyi
// kaldırım ve yaya döşemesi üçgenleri (sokak.js'in çizdiği)
const kaldirim = new zemin.yolYuzey.constructor(8); for (const ad of ['yaya_doseme', 'kaldirim_yaya']) d.gruplar.sokak?.getObjectByName(ad)?.traverse((m) => { if (!m.isMesh) return; const P = m.geometry.attributes.position.array, I = m.geometry.index.array; for (let i = 0; i + 2 < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]; if (Math.abs((P[b + 2] - P[c + 2]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 2] - P[c + 2])) > 1e-3) kaldirim.ucgen(P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2]); } });
d.gruplar.sokak?.traverse((m) => { if (!m.isMesh || m.name !== 'refuj') return; const P = m.geometry.attributes.position.array, I = m.geometry.index.array, alt = (i) => { const f = P[i + 1] - zemin.y(P[i], P[i + 2]); return f > 0.45 && f < 0.8; }; for (let i = 0; i + 2 < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]; if (alt(a) && alt(b) && alt(c) && Math.abs((P[b + 2] - P[c + 2]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 2] - P[c + 2])) > 1e-2) kaldirim.ucgen(P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2]); } }); kaldirim.bitir(); // orta refüjün üstü
const koyD = await koylerKur({ d, sahne, renderer: { compileAsync: async () => {}, compile() {}, capabilities: { getMaxAnisotropy: () => 1 } }, kamera, mobil: true, ctx: null });
const koyYuzeyY = zemin.yuzeyY; // sonradan kurulan ilçe yapılarının çoğu yalnız yuzeyY'yi sarar, köylerin gorunurY'si onları görmez
const ctx = { zemin, d: { ...d, surus: null }, sahne, koyler: koyD, girdi: { basili: {} }, kip: { aktifAd: 'yaya', aktif: null, konum: () => ({ x: 0, y: 0, z: 0 }) } }, yolAgi = (ctx.yolAgi = yolAgiKur(ctx, { sehir: V.sehir })); await yolAgi.ilceYukle();
const kasabaYol = V.sehir.yollar.filter((y) => !y.kaldir && y.p?.length >= 4 && y.s !== 'yaya');
{ // ilçe yapıları kasabanın her yerinde kurulur (döşemeleri yüzeyi sarar)
  const gor = new Set(); for (const y of kasabaYol) for (let i = 0; i < y.p.length; i += 2) gor.add(Math.round(y.p[i] / 700) + ',' + Math.round(y.p[i + 1] / 700));
  const YER = [...gor].map((q) => q.split(',').map((v) => v * 700)); for (const [x, z] of [[V.baslangic.x, V.baslangic.z], ...YER]) for (let i = 0; i < 40; i++) { const n = sahne.children.length; try { V.I.ilceYapiKur(x, z, zemin, sahne, mobil, d.dizin); } catch (h) { eksik.push('ilçe yapısı: ' + h.message); if (eksik.length > 30) break; continue; } if (sahne.children.length === n) break; }
  await nefes(5);
  if (V.I.DOGU) for (const [dosya, ad] of [['avm', 'avmKur'], ['stadyum', 'stadyumKur'], ['hastane-cevre', 'hastaneCevreKur'], ['saray-cevre', 'sarayCevreKur'], ['bazit-park', 'bazitParkKur']]) try { await (await import(`../ornek/${dosya}.js`))[ad](zemin, { mobil, maxAniso: 1, yollar: V.sehir.yollar }); } catch (h) { eksik.push(`${dosya}: ${h.message}`); } } // ornek.js'in kurduğu yapılar
sesli();
// görünen yüzey: kasabada en üstteki çizilen üçgen; köyde zemin.gorunurY (yol kesiti + çizilen arazi)
function gorunen(x, z) {
  const u = zemin.yuzeyY(x, z); if (Math.abs(u - koyYuzeyY(x, z)) > 0.004) return u; // yapının döşemesi
  if (!zemin.yakin.icinde(x, z, 2)) return zemin.gorunurY(x, z);
  const k = zemin.kopruY(x, z), sar = zemin.gorunurY(x, z), alt = temelY(x, z); if (Math.abs(sar - alt) > 0.02) return sar; // ilçe yapısının döşemesi ya da köy yolunun ucu
  return k ?? Math.max(zemin.y(x, z), zemin.yolYuzey.y(x, z) ?? -1e9, kaldirim.y(x, z) ?? -1e9, etekY(x, z));
}
// kaldırımsız sokağın çakıl eteği (sokak-etek.js; yalnız Doğubayazıt): karosu burada hesaplatılır, kot çizilen üçgenden okunur
function etekY(x, z) { const E = zemin.etek; if (!E) return -1e9; const a = Math.floor(x / 48), b = Math.floor(z / 48), k = (a + 4096) * 8192 + b + 4096; if (E.karolar.get(k) === undefined) E.hesapla(a, b); return E.y(x, z) ?? -1e9; }
yaz(`${ilce}${mobil ? ' (telefon)' : ''}: dünya ${gecen()} sn${eksik.length ? ', eksik: ' + [...new Set(eksik)].slice(0, 3).join(' | ') : ''}`);

// ---- sayım: bir öbek ölçüm (tekerler) → dağılım; sınır: [gömülü, havada] cm ----
function sayac(ad, sinir, yorum = '') {
  const G = [], E = []; // araç başına en gömülü ve en havada teker
  return { ekle(farklar, yer) { const a = Math.min(...farklar), b = Math.max(...farklar); G.push(a); E.push(b); this.L.push([Math.max(-a, b), a, b, yer]); }, L: [],
    yaz() { if (!G.length) { yaz(`${ad}: ölçülecek araç yok`); return; } const s = (L, p) => [...L].sort((x, y) => x - y)[Math.min(L.length - 1, Math.floor(L.length * p))], [gs, hs] = sinir, kotu = this.L.filter((q) => q[1] < -gs / 100 || q[2] > hs / 100);
      yaz(`${ad.padEnd(30)} ${String(G.length).padStart(6)} ölçüm · gömülü en çok ${cm(-Math.min(...G))}, %99 ${cm(-s(G, 0.01))}, ortanca ${cm(-s(G, 0.5))} · havada en çok ${cm(Math.max(...E))}, %99 ${cm(s(E, 0.99))} · sınırı (${gs}/${hs} cm) aşan ${kotu.length} (%${((kotu.length / G.length) * 100).toFixed(1)})${yorum ? ' · ' + yorum : ''}`);
      if (kotu.length) HATA(`${ad}: ${kotu.length} ölçüm sınırı aşıyor`); if (AYRINTI) for (const q of this.L.sort((x, y) => y[0] - x[0]).slice(0, +AYRINTI || 8)) yaz(`      ${q[3]}  gömülü ${cm(-q[1])}  havada ${cm(q[2])}`); } };
}
const _w = new THREE.Vector3(), IZ = 0.72, kalabalikNokta = (tur) => { const k = KABUK[tur]; return [[IZ, k.aks[0]], [-IZ, k.aks[0]], [IZ, k.aks[1]], [-IZ, k.aks[1]]]; };
const matrisFark = (tur, m, Y = gorunen) => kalabalikNokta(tur).map(([x, z]) => { _w.set(x, 0, z).applyMatrix4(m); return _w.y - Y(_w.x, _w.z); });
const yuv = (x, z) => `(${x.toFixed(1)}, ${z.toFixed(1)})`;

// SOR="x,z,yon;…": o yerdeki dört teker noktasında bütün yüzeyler (nedenini aramak için)
for (const q of process.env.SOR?.split(';') ?? []) { const [x, z, yon = 0] = q.split(',').map(Number), c = Math.cos(yon), s = Math.sin(yon), y0 = zemin.y(x, z), f = (v) => (v === null || v === undefined ? '   -  ' : ((v - y0) * 100).toFixed(1).padStart(6)); yaz(`${yuv(x, z)} arazi ${y0.toFixed(2)} (farklar cm)   arazi  yolağı kaldırım  köprü  temel  yüzeyY  görünürY  GÖRÜNEN`);
  for (const [ad, u, w] of [['sol ön', 0.75, 1.35], ['sağ ön', -0.75, 1.35], ['sol arka', 0.75, -1.35], ['sağ arka', -0.75, -1.35], ['merkez', 0, 0]]) { const px = x + u * c + w * s, pz = z - u * s + w * c; yaz(`   ${ad.padEnd(9)} ${yuv(px, pz).padEnd(20)}`, f(zemin.y(px, pz)), f(zemin.yolYuzey.y(px, pz)), f(kaldirim.y(px, pz)), f(zemin.kopruY(px, pz)), f(temelY(px, pz)), f(zemin.yuzeyY(px, pz)), f(zemin.gorunurY(px, pz)), f(gorunen(px, pz)), zemin.yolUstunde?.(px, pz) ?? ''); } }

if (process.env.DOK) fs.writeFileSync(process.env.DOK, JSON.stringify((globalThis.__kalabalik ?? []).filter((k) => /park/.test(k.ad)).flatMap((k) => k.araclar.filter((a) => !a.gizli).map((a) => ({ liste: k.ad, tur: a.tur, x: a.m.elements[12], z: a.m.elements[14], yon: Math.atan2(a.m.elements[8], a.m.elements[10]) }))))); // park listesi (tarayıcıdaki taramayla karşılaştırmak için)

// ==== park ====
if (ister('park')) {
  for (const { ad, araclar } of globalThis.__kalabalik ?? []) { if (!/park/.test(ad)) continue; const S = sayac(`park: ${ad === 'park' ? 'sokak.js' : ad}`, [3, 6]); for (const a of araclar) a.yenile?.(); /* oyunda yaklaşınca bir kez daha oturur */ for (const a of araclar) if (!a.gizli) S.ekle(matrisFark(a.tur, a.m), `${a.tur} ${yuv(a.m.elements[12], a.m.elements[14])}`); S.yaz(); }
  { // geçit: park aracının yanında, yolun bir kenarından öbürüne araçsız kalan en geniş aralık (binek araç ~1,9 m)
    const P = (globalThis.__kalabalik ?? []).filter((k) => /park/.test(k.ad)).flatMap((k) => k.araclar).filter((a) => !a.gizli).map((a) => ({ tur: a.tur, x: a.m.elements[12], z: a.m.elements[14], c: a.m.elements[10], s: a.m.elements[8], K: KABUK[a.tur] })).map((a) => { const L = Math.hypot(a.c, a.s); a.c /= L; a.s /= L; return a; });
    const icinde = (a, x, z) => { const dx = x - a.x, dz = z - a.z, u = dx * a.c - dz * a.s, w = dx * a.s + dz * a.c; return Math.abs(u) < a.K.en && w > a.K.z[0] && w < a.K.z[1]; }, G = [];
    const seg = kasabaYol.filter((y) => y.s !== 'servis').flatMap((y) => Array.from({ length: y.p.length / 2 - 1 }, (_, i) => ({ y, ax: y.p[i * 2], az: y.p[i * 2 + 1], bx: y.p[i * 2 + 2], bz: y.p[i * 2 + 3] })));
    for (const a of P) for (const q of seg) { const ex = q.bx - q.ax, ez = q.bz - q.az, L = Math.hypot(ex, ez); if (L < 0.5) continue; const t = ((a.x - q.ax) * ex + (a.z - q.az) * ez) / (L * L), o = Math.abs((a.x - q.ax) * ez - (a.z - q.az) * ex) / L; if (t < 0 || t > 1 || o > q.y.g / 2 + 0.8) continue;
      const yakin = P.filter((b) => Math.hypot(b.x - a.x, b.z - a.z) < 12); let en = 99; for (const d of [-2, -1, 0, 1, 2]) { const cx = q.ax + ex * t + (ex / L) * d, cz = q.az + ez * t + (ez / L) * d; let bos = 0, enB = 0; for (let v = -q.y.g / 2; v <= q.y.g / 2; v += 0.05) { if (yakin.some((b) => icinde(b, cx + (ez / L) * v, cz - (ex / L) * v))) bos = 0; else enB = Math.max(enB, (bos += 0.05)); } en = Math.min(en, enB); } G.push([en, `${a.tur} ${yuv(a.x, a.z)} yol eni ${q.y.g} (${q.y.s})`]); }
    G.sort((a, b) => a[0] - b[0]); const dar = G.filter((q) => q[0] < 3.2); if (G.length) yaz(`park: yolda kalan geçit           ${String(G.length).padStart(5)} yer · en dar ${G[0][0].toFixed(2)} m, %10 ${G[Math.floor(G.length * 0.1)][0].toFixed(2)}, ortanca ${G[G.length >> 1][0].toFixed(2)} · 3,2 m'den dar ${dar.length}`); if (dar.length) HATA(`park: ${dar.length} yerde geçit 3,2 m'den dar`); if (AYRINTI) for (const q of G.slice(0, +AYRINTI || 8)) yaz(`      ${q[1]} geçit ${q[0].toFixed(2)} m`); }
  const A = V.I.DOGU || mobil ? null : await (async () => { sessiz(); try { const m = await import('../ornek/ilce-hayat.js'); m.ilceHayatKur(ctx, { d, sehir: V.sehir, sahne, zemin, bolgeler: J('bolgeler.json'), mobil }); for (let i = 0; i < 60 && !globalThis.__avlu; i++) await nefes(20); return globalThis.__avlu; } catch (h) { sesli(); yaz('avlu araçları kurulamadı:', h.message); return null; } finally { sesli(); } })();
  if (A) { const S = sayac('park: avlu (ilce-hayat.js)', [3, 6]); for (const y of A.yerler) { let p; try { p = A.A.plan(y, false); } catch { continue; } if (!p?.arac) continue; const q = p.arac, v = AK.parkAraci(A.yer(q), () => 0.5, zemin, true); S.ekle(matrisFark(q.tur, v.m), `${q.tur} ${yuv(q.x, q.z)}`); } S.yaz(); }
}

// ==== kasaba trafiği ve dolmuş ====
if (ister('trafik')) {
  const { trafikKur } = await import('../ornek/trafik.js'), ag = new YolAgi(V.sehir.yollar.filter((y) => !y.kaldir)); sessiz(); const TR = trafikKur(sahne, ag, zemin, { adet: mobil ? 8 : 22, mobil }); sesli();
  const S = sayac('trafik: kasaba', [3, 6]), T = sayac('trafik: traktör', [4, 7]), R = tohumlu(7), Ç = {}; let durdu = 0, adimS = 0, sure = 0;
  const D = []; for (const y of kasabaYol) if (y.s !== 'toprak') for (let i = 0; i < y.p.length; i += 2) D.push([y.p[i], y.p[i + 1]]);
  for (let k = 0; k < 24; k++) { const [px, pz] = D[Math.floor(R() * D.length)], o = { x: px, y: 0, z: pz }; TR.uzaklas?.(1e9, 1e9); for (const a of TR.araclar) a.aktif = false;
    for (let i = 0; i < +ADIM; i++) { const t = performance.now(); TR.guncelle(1 / 15, o, null, false); sure += performance.now() - t; if (i < 6 || i % 3) continue; for (const a of TR.araclar) { if (!a.grup.visible || !a.aktif) continue; adimS++; if (a.hiz < 0.05) durdu++; const ya = `${a.tur} ${yuv(a.x, a.z)} yön ${a.yon.toFixed(2)} yan ${(+a.yan).toFixed(2)}`;
      const Yk = zemin.yuzeyKat ? (x, z) => { const t = zemin.yuzeyKat(a, x, z); return Math.abs(t - zemin.yuzeyY(x, z)) > 0.3 ? t : gorunen(x, z); } : gorunen; // alt geçitteki araç kendi katında ölçülür
      if (a.kayit) { a.grup.updateMatrix(); S.ekle(matrisFark(a.tur, a.kayit.m, Yk), ya); } else { Ç[a.tur] ??= lastikler(a.model).map((p) => [p.x, p.y, p.z]); a.grup.updateMatrixWorld(true); T.ekle(Ç[a.tur].map(([x, y, z]) => { _w.set(x, y, z).applyMatrix4(a.grup.matrixWorld); return _w.y - Yk(_w.x, _w.z); }), ya); } } } }
  S.yaz(); T.yaz(); yaz(`      duran araç payı %${((durdu / adimS) * 100).toFixed(1)} · bir adım ${(sure / 24 / +ADIM).toFixed(2)} ms`);
  try { sessiz(); const { dolmusSistemiKur } = await import('../ornek/hayat.js'), H = dolmusSistemiKur(V.sehir, zemin, 1); sesli(); const Q = sayac('trafik: dolmuş', [3, 6]); for (let i = 0; i < 12000; i++) { H.guncelle(1 / 15, { x: V.baslangic.x + 400, z: V.baslangic.z + 400 }); if (i > 20 && i % 7 === 0) for (const m of H.dolmuslar) if (m.aci !== null) Q.ekle(matrisFark('minibus', m.model.matrix), `dolmuş ${yuv(m.model.position.x, m.model.position.z)}`); } Q.yaz(); } catch (h) { sesli(); yaz('dolmuş kurulamadı:', h.message); }
}
function tohumlu(t) { return () => { t = (t * 16807 + 11) % 2147483647; return t / 2147483647; }; }

// ==== kasaba dışı trafik ====
if (ister('kir')) {
  const { kirTrafikKur } = await import('../ornek/kir-trafik.js'); sessiz(); const K = kirTrafikKur({ zemin, yolAgi, d: { zemin, surus: null } }, { mobil, sahne, zemin, yolAgi, sinir: mobil ? 6 : 16, geceAl: () => 0 }); sesli();
  const S = {}, Ç = new Map(), R = tohumlu(11), yol = yolAgi.yollar.filter((y) => !y.kasaba && y.n.length > 1), sec = [...yol.filter((y) => y.tur === 'ana'), ...yol.filter((y) => y.tur === 'ana'), ...yol];
  for (let k = 0; k < 30; k++) { const y = sec[Math.floor(R() * sec.length)], [px, pz] = y.n[Math.floor(R() * y.n.length)]; if (zemin.yakin.icinde(px, pz, 0)) continue; koyD.__karo(px, pz); kamera.position.set(px, zemin.y(px, pz) + 3, pz); kamera.lookAt(px + 50, kamera.position.y, pz); kamera.updateMatrixWorld();
    for (let i = 0; i < +ADIM * 2; i++) { K.guncelle(1 / 15, kamera); if (i < 30 || i % 4) continue;
      for (const a of K.araclar) { if (!a.aktif || !a.grup.visible || Math.hypot(a.x - px, a.z - pz) > 150 && (a.uzakSay & 3)) continue; let N = Ç.get(a.model); if (!N) { const g = a.grup, e = [g.position.clone(), g.rotation.clone()]; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); N = lastikler(a.model).map((p) => [p.x, p.y, p.z]); g.position.copy(e[0]); g.rotation.copy(e[1]); Ç.set(a.model, N); }
        a.grup.updateMatrixWorld(true); const uzun = a.tur === 'tir' || a.tur === 'otobus', sin = a.kenar?.sinif ?? 'ana'; (S[`${a.tur} · ${sin}`] ??= sayac(`kır: ${a.tur} · ${sin}`, uzun ? [6, 12] : [4, 8])).ekle(N.map(([x, y2, z]) => { _w.set(x, y2, z).applyMatrix4(a.grup.matrixWorld); return _w.y - gorunen(_w.x, _w.z); }), `${a.tur} ${yuv(a.x, a.z)} yön ${a.yon.toFixed(2)}`); } } }
  for (const k of Object.keys(S).sort()) S[k].yaz();
}

// ==== sürülen araçlar ====
if (ister('surus')) {
  const R = tohumlu(5), YER = { asfalt: [], kaldırım: [], 'köy asfaltı': [], 'toprak yol': [], arazi: [], döşeme: [] }, bos = (x, z) => ![[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].some(([a, b]) => d.dizin.icinde(x + a, z + b) || zemin.engelMi?.(x + a, z + b));
  const N0 = 14, KY = yolAgi.yollar.filter((y) => !y.kasaba && y.n.length > 1);
  for (let i = 0; i < 40000 && Object.entries(YER).some(([ad, L]) => ad !== 'döşeme' && L.length < N0); i++) { const kas = i % 2, y = kas ? kasabaYol[Math.floor(R() * kasabaYol.length)] : KY[Math.floor(R() * KY.length)], n = kas ? Array.from({ length: y.p.length / 2 }, (_, k) => [y.p[k * 2], y.p[k * 2 + 1]]) : y.n, q = 1 + Math.floor(R() * (n.length - 1)), [ax, az] = n[q - 1], [bx, bz] = n[q], L = Math.hypot(bx - ax, bz - az); if (L < 9) continue; const t = 0.3 + R() * 0.4, ex = (bx - ax) / L, ez = (bz - az) / L, x = ax + (bx - ax) * t, z = az + (bz - az) * t, yon = Math.atan2(ex, ez);
    const koy = (ad, px, pz, a) => { if (YER[ad].length < N0 && bos(px, pz) && (kas || (koyD.__karo(px, pz), 1))) YER[ad].push([px, pz, a]); };
    if (kas) { if (y.s === 'toprak' || y.k) continue; koy('asfalt', x, z, yon); const kx = x + ez * (y.g / 2 + 0.2), kz = z - ex * (y.g / 2 + 0.2); if (kaldirim.y(kx, kz) !== null) koy('kaldırım', kx, kz, yon + (R() - 0.5) * 0.8); } else { if (zemin.yakin.icinde(x, z, -20)) continue; koy(y.yuzey === 'asfalt' ? 'köy asfaltı' : 'toprak yol', x, z, yon); const u = 12 + R() * 20, eg = Math.hypot(zemin.y(x + ez * u + 3, z - ex * u) - zemin.y(x + ez * u - 3, z - ex * u), zemin.y(x + ez * u, z - ex * u + 3) - zemin.y(x + ez * u, z - ex * u - 3)) / 6; if (eg > 0.08 && eg < 0.35) koy('arazi', x + ez * u, z - ex * u, R() * 6.28); } }
  for (let i = 0; i < 60000 && YER.döşeme.length < N0 * 2; i++) { // ilçe yapılarının araca açık döşemesi (otopark, meydan, köprü)
    const n = i % 3 ? null : KY[Math.floor(R() * KY.length)]?.n, y = kasabaYol[Math.floor(R() * kasabaYol.length)], k = n ? Math.floor(R() * n.length) : Math.floor((R() * y.p.length) / 2), x = (n ? n[k][0] : y.p[k * 2]) + (R() - 0.5) * 70, z = (n ? n[k][1] : y.p[k * 2 + 1]) + (R() - 0.5) * 70, dos = (a, b) => Math.abs(zemin.yuzeyY(a, b) - koyYuzeyY(a, b)) > 0.02;
    if (dos(x, z) && dos(x + 2, z) && dos(x - 2, z) && dos(x, z + 2) && dos(x, z - 2) && bos(x, z) && !YER.döşeme.some((q) => Math.hypot(q[0] - x, q[1] - z) < 12)) YER.döşeme.push([x, z, R() * 6.28]); }
  if (!YER.döşeme.length) delete YER.döşeme; else yaz(`döşeme: ${YER.döşeme.length} yer, araziden ${YER.döşeme.map(([x, z]) => cm(zemin.yuzeyY(x, z) - zemin.y(x, z)) + '/' + cm(zemin.yuzeyY(x, z) - zemin.gorunurY(x, z))).join(' ')} cm (yuzeyY−arazi / yuzeyY−gorunurY)`);
  const cizilen = TT.gorunenYuzey?.(zemin) ?? ((x, z) => (zemin.gorunurY ? zemin.gorunurY(x, z) : zemin.yuzeyY(x, z))); // kipler/arac.js'in kullandığı
  const birakilan = [sayac('bırakılan araba (dört teker)', [3, 6]), sayac('bırakılan motosiklet', [4, 7])];
  for (const tur of TURLER) {
    if (tur === 'bicerdover' || (process.env.TUR && !process.env.TUR.split(',').includes(tur))) continue; sessiz(); const m = AM.aracModeliOlustur(tur, { mobil }), a = m.surusAyar ?? {}; sesli(); const kok = new THREE.Group(); kok.rotation.order = 'YXZ'; if (tur !== 'kesif') kok.add(m.grup); const G = tur === 'kesif' ? m.grup : kok; if (tur === 'kesif') m.tekerlerAyarla([m.R, m.R, m.R, m.R], [0, 0, 0, 0], 0, 0);
    const N = lastikler(m), temas = tur === 'kesif' ? null : tekerTemasKur(m), SS = [];
    const kes4 = tur === 'kesif';
    for (const [ad, L] of Object.entries(YER)) for (const [hal, sur] of [['dururken', 0], ['giderken', 1]]) {
      const S = sayac(`${tur} · ${ad} · ${hal}`, hal === 'dururken' ? [3, 6] : [4, 99]);
      for (const [x, z, yon] of L) { const bas = { x, z, yon }, s = kes4 ? new AraziSurus(zemin, d.dizin, bas) : new Surus(zemin, d.dizin, bas, { ...surusAyarindan(a, tur), ...a.oz }); if (kes4) { s.oz.R = m.R; s.sifirla(); } const yayli = kes4 ? null : aracSurusKur(), g = sur ? { gaz: true } : { elFreni: true };
        for (let i = 0; i < (sur ? 50 : 45); i++) { if (kes4) s.guncelle(1 / 30, g); else yayli.guncelle(1 / 30, s, m, tur, g); if (sur && s.hiz > 9) g.gaz = false;
          G.position.set(s.x, s.y, s.z); G.rotation.set(-s.egim, s.yon, s.yatis); if (temas) temas.guncelle(kok, cizilen, s); else if (kes4) { const yt = s.tk.map((t) => t.yt); if (TT.araziTekerleri) G.position.y += TT.araziTekerleri(s, m.R, cizilen, yt); m.tekerlerAyarla(yt, [0, 0, 0, 0], 0, 0); } m.guncelle?.(1 / 30, s);
          if ((sur ? i > 6 && i % 4 === 0 : i === 44)) { G.updateMatrixWorld(true); const F = N.map((p) => { noktaAl(p, _w).applyMatrix4(p.o.matrixWorld); return _w.y - gorunen(_w.x, _w.z); }); S.ekle(F, `${tur} ${yuv(s.x, s.z)} yön ${s.yon.toFixed(2)} hız ${s.hiz.toFixed(1)}`); } } }
      SS.push([ad, hal, S]);
    }
    if (!kes4) { // arabadan inilip (ya da haritadan gidilip) bırakılan araba: ornek.js ve teker-temas.js duranArabaKur
      if (m.guncelle) { const s0 = new Surus(zemin, d.dizin, { x: YER.asfalt[0][0], z: YER.asfalt[0][1], yon: 0 }, surusAyarindan(a, tur)); for (let i = 0; i < 90; i++) { s0.guncelle(1 / 30, { elFreni: true }); m.guncelle(1 / 30, s0); } } // duruş hâli (motosikletin yatışı ve süspansiyonu)
      const S = birakilan[IKI.has(tur) ? 1 : 0], s = {}, dur = TT.duranArabaKur?.({ grup: kok, model: m }, s, zemin);
      for (const [ad, L] of Object.entries(YER)) if (ad !== 'kaldırım') for (const [x, z, yon] of L) { Object.assign(s, { x, z, yon }); temas?.sifirla(); if (dur) dur(1); else { kok.position.set(x, zemin.yuzeyY(x, z), z); kok.rotation.set(0, yon, 0); } kok.updateMatrixWorld(true); S.ekle(N.map((p) => { noktaAl(p, _w).applyMatrix4(p.o.matrixWorld); return _w.y - gorunen(_w.x, _w.z); }), `${tur} ${ad} ${yuv(x, z)} yön ${yon.toFixed(2)}`); }
    }
    // araç başına tek satır: yüzey başına en gömülü / en havada
    yaz(`sürüş ${tur.padEnd(10)} ` + SS.map(([ad, hal, S]) => { const g = -Math.min(...S.L.map((q) => q[1])), h = Math.max(...S.L.map((q) => q[2])), say = S.L.filter((q) => q[1] < (hal === 'dururken' ? -0.03 : -0.05) || (hal === 'dururken' && ad !== 'kaldırım' && q[2] > 0.06)); S.kotu = say.length; if (say.length) hataSay++; return `${hal === 'dururken' ? ad + ' ' : '/ '}${cm(g)}▼${cm(h)}▲${say.length ? '!' + say.length : ''}`; }).join(' '));
    if (AYRINTI) for (const [ad, hal, S] of SS) if (S.kotu) for (const q of S.L.sort((x, y) => y[0] - x[0]).slice(0, 2)) yaz(`      ${ad} ${hal}: ${q[3]} gömülü ${cm(-q[1])} havada ${cm(q[2])}`);
  }
  for (const S of birakilan) S.yaz();
  yaz('      (▼ en gömülü, ▲ en havada teker, cm; önce dururken, / sonra giderken; ! sınırı aşan ölçüm)');
}
if (process.env.SURE) { const L = []; for (let i = 0; i < 4000; i++) { const y = kasabaYol[i % kasabaYol.length]; L.push([y.p[0] + (i % 7) - 3, y.p[1] + (i % 5) - 2]); } for (const [ad, f] of [['zemin.y', zemin.y], ['yuzeyY', zemin.yuzeyY], ['gorunurY', zemin.gorunurY], ['yolYuzey', (x, z) => zemin.yolYuzey.y(x, z)]]) { for (const [x, z] of L) f(x, z); const t = performance.now(); for (let k = 0; k < 10; k++) for (const [x, z] of L) f(x, z); yaz(`   ${ad}: ${((performance.now() - t) / 40).toFixed(2)} µs`); } }
yaz(`${hataSay ? hataSay + ' HATA' : 'hepsi tamam'} · ${gecen()} sn`); process.exit(hataSay ? 1 : 0);
