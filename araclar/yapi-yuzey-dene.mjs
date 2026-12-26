// Yapının çevresinde oyundaki gerçek yürüme ve sürüş yüzeyi (arazi, yol, kaldırım, yapının kendi terası, rampası, merdiveni) ile engeller, tarayıcısız (~10 sn).
//   node araclar/yapi-yuzey-dene.mjs <ilçe> <modül>:<kurIslevi>[,<modül>:<kurIslevi>…] <hat> [<hat> …]      hat: x,z~x,z~…  (araba ya da yaya yolu, dümdüz gidilir)
//   Örnek: node araclar/yapi-yuzey-dene.mjs merkez merkez-semsi:semsiKur -625.7,90.4~-602,90.9~-575,92
//   Her hatta 0,25 m'de bir bakar (engele 8 cm'de bir: bahçe duvarı 20 cm kalınlıkta): BASAMAK (0,2 m'den büyük kot farkı; araba orada çarpar), ENGEL (duvar, çit, direk, bina gövdesi). EN=1.9: arabanın eni, iki yan teker de yoklanır (yaya için EN=0). DOK=1: bütün kotları yazar.
//   ULAS=1: hattı izlemez, karakterin eniyle (omuz 0,21 m, basamak 0,35 m) hattın başından sonuna yürünebiliyor mu diye bakar (ULAŞIR / KAPALI); dar korkuluk ve kapıda köşe kesen ilce-oyna'dan güvenilir.
import { readFileSync } from 'node:fs'; import { registerHooks } from 'node:module';
const KOK = new URL('../ornek/', import.meta.url), [ilce, mod, ...HAT] = process.argv.slice(2), moduller = (mod ?? '').split(',').filter(Boolean), EN = +(process.env.EN ?? 1.9); if (!HAT.length) { console.error('kullanım: node araclar/yapi-yuzey-dene.mjs <ilçe> <modül>:<kurIslevi> x,z~x,z …'); process.exit(2); }
const ham = (f) => { try { return readFileSync(new URL(f, KOK)); } catch { return null; } }, al = (f) => { const b = ham(f); return b && JSON.parse(b); }, kayan = (f) => { const b = ham(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
globalThis.location = new URL(`http://x/?ilce=${ilce}`); globalThis.fetch = async (u) => { const b = ham(String(u)); return new Response(b ?? '', { status: b ? 200 : 404 }); };
registerHooks({ resolve: (s, c, n) => (s === 'three' ? { url: new URL('lib/three.module.js', KOK).href, shortCircuit: true } : s.startsWith('three/addons/') ? { url: new URL('lib/jsm/' + s.slice(13), KOK).href, shortCircuit: true } : n(s, c)) });
const I = (f) => import(new URL(f, KOK)), THREE = await I('lib/three.module.js'); THREE.TextureLoader.prototype.loadAsync = async () => ({}); // resim gerekmez
const { VERI, DOGU, ilceYapiVeri } = await I('ilce.js'), M = await I('mahalle.js'), { varsayilanTanim } = await I('bina.js'), S = await I('sahne.js'), { sokakKur } = await I('sokak.js');
// ---- veri ve sokak, oyundaki sırayla (ornek.js, sahne.js dunyaUret) ----
const sehir = al(VERI + 'sehir.json'), bolgeler = al(VERI + 'bolgeler.json') ?? {}, meta = al(VERI + 'meta.json'), yakinH = kayan(VERI + 'yakin.bin'), ortu = ham(VERI + 'yakin-ortu.bin');
M.mahalleVeriHazirla(sehir, {}, await M.mahalleleriYukle(async (y) => al(y)));
if (DOGU) { (await I('avm.js')).avmVeriHazirla(sehir, {}); const st = await I('stadyum.js'); st.stadyumVeriHazirla(sehir); st.stadyumZeminDuzle(meta.yakin, yakinH); (await I('saray-cevre.js')).sarayCevreVeriHazirla(sehir, {}); }
await ilceYapiVeri(sehir, meta.yakin, ortu);
const Mo = await Promise.all(moduller.map(async (m) => { const [ad, kur] = m.split(':'), M2 = await I(ad + '.js'); M2[kur.replace('Kur', 'Veri')]?.(sehir); return M2[kur]; })); // ilce.js'e daha bağlanmamış modülün verisi de işlensin
const zemin = new S.Zemin(new S.Izgara(meta.yakin, yakinH), new S.Izgara(meta.uzak, kayan(VERI + 'uzak.bin')), []), cizilen = sehir.yolDolgu ? [...sehir.yollar, ...sehir.yolDolgu] : sehir.yollar;
S.yollarOlustur(cizilen, sehir.dereler ?? [], zemin); const yd = S.yolDizini(sehir.altAlan ? [...cizilen, ...sehir.altAlan] : cizilen); zemin.yolUstunde = yd.uzerinde; zemin.yayaMi = yd.yaya;
const dizin = S.binaDizini(sehir.binalar.filter((b) => b.p.length >= 6)), tanim = new Map(), baglam = { yolMesafe: (x, z) => yd.mesafe(x, z) }, kk = bolgeler.carsi?.kutu;
sehir.binalar.forEach((b, i) => { const id = b.id ?? 'i' + i; if (!b.ozel && b.p.length >= 6) tanim.set(id, Object.assign(varsayilanTanim({ ...b, id }, baglam), b.ek)); });
const yuzey = S.yuzeyKur(zemin, { sehir, kutu: kk, yd }), sokak = sokakKur(sehir, zemin, bolgeler, (_, o = {}) => new THREE.MeshLambertMaterial({ color: o.color ?? '#fff', vertexColors: !!o.vertexColors }), {}, dizin, tanim, yd);
{ // bahçe duvarları: bahce-duvar.js tuval olmadan kurulmaz; dokusu gerekmez, sahte tuval yeter
  const sahte = new Proxy(function () {}, { get: (o, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : sahte), set: () => true, apply: () => sahte, construct: () => sahte }); globalThis.document = { createElement: () => sahte }; const { bahceDuvarKur } = await I('bahce-duvar.js'), { binaKapilari } = await I('bina.js');
  const W = bahceDuvarKur(sehir.mahalleDuvar, zemin, { binaIcinde: dizin.icinde, kapilar: { tanimlar: tanim.values(), bul: (T) => binaKapilari(T, baglam) }, malzemeYap: () => new THREE.MeshBasicMaterial() }), once = zemin.engelMi; delete globalThis.document; if (W) zemin.engelMi = (x, z) => W.engelMi(x, z) || !!once?.(x, z); }
yuzey.dosemeAl(sokak); const eng = []; zemin.engelMi ??= () => false; { const once = zemin.engelMi; zemin.engelMi = (x, z) => once(x, z); } for (const k of Mo) { const R = await k(zemin, { mobil: false }); await R.hazir; }
if (process.env.ULAS) {
  const engelde = (x, z) => !!zemin.engelMi(x, z) || !!dizin.icinde(x, z), dar = (x, z) => engelde(x, z) || [0, 1, 2, 3, 4, 5, 6, 7].some((k) => engelde(x + 0.21 * Math.cos(k * Math.PI / 4), z + 0.21 * Math.sin(k * Math.PI / 4)));
  let kapali = 0; for (const h of HAT) { // hat: başlangıç~…~son: karakterin eniyle ulaşılıyor mu (0,1 m ızgara, basamak en çok 0,35 m)
    const P = h.split('~').map((q) => q.split(',').map(Number)), A = 0.1, xs = P.map((p) => p[0]), zs = P.map((p) => p[1]), x0 = Math.min(...xs) - 4, z0 = Math.min(...zs) - 4, nx = Math.ceil((Math.max(...xs) + 4 - x0) / A), nz = Math.ceil((Math.max(...zs) + 4 - z0) / A), G = new Uint8Array(nx * nz), Yk = new Float32Array(nx * nz).fill(NaN), yer = ([x, z]) => [Math.round((x - x0) / A), Math.round((z - z0) / A)];
    const Yal = (i, j) => { const k = j * nx + i; if (Number.isNaN(Yk[k])) Yk[k] = dar(x0 + i * A, z0 + j * A) ? 1e9 : zemin.yuzeyY(x0 + i * A, z0 + j * A); return Yk[k]; };
    const s = yer(P[0]), e = yer(P.at(-1)), Q = [s]; G[s[1] * nx + s[0]] = 1; let bul = false;
    for (let q = 0; q < Q.length && !bul; q++) { const [i, j] = Q[q]; if (Math.hypot(i - e[0], j - e[1]) * A < 0.5) bul = true; const y = Yal(i, j); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= nx || v >= nz || G[v * nx + u]) continue; const w = Yal(u, v); if (w > 1e8 || w - y > 0.35) continue; G[v * nx + u] = 1; Q.push([u, v]); } }
    if (!bul) kapali++; console.log(bul ? 'ULAŞIR' : 'KAPALI', h); }
  process.exit(kapali ? 1 : 0);
}
let kusur = 0; for (const h of HAT) {
  const P = h.split('~').map((q) => q.replace(/^d/, '').split(',').map(Number)), B = [], E = [], D = [], o = {}; let yol = 0;
  for (let k = 1; k < P.length; k++) { const [a, b] = [P[k - 1], P[k]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    for (let t = 0; t <= L; t += 0.25) for (const y of EN ? [-EN / 2, 0, EN / 2] : [0]) { const x = a[0] + d[0] * t - d[1] * y, z = a[1] + d[1] * t + d[0] * y, v = zemin.yuzeyY(x, z), m = (yol + t).toFixed(1), yan = y < 0 ? 'sol' : y ? 'sağ' : 'orta';
      if (t && Math.abs(v - o[y]) > 0.2) B.push(`${m} m ${yan} (${x.toFixed(1)},${z.toFixed(1)}) ${(v - o[y]).toFixed(2)}`); o[y] = v; const bi = dizin.icinde(x, z); if (bi || [0, 0.08, 0.16].some((e) => zemin.engelMi(x + d[0] * e, z + d[1] * e))) E.push(`${m} m ${yan} (${x.toFixed(1)},${z.toFixed(1)})${bi ? ' bina' : ''}`); if (process.env.DOK && !y) D.push(`${x.toFixed(1)},${z.toFixed(1)}: ${v.toFixed(2)}${zemin.yolUstunde(x, z) ? ' yol' : ''} (arazi ${zemin.y(x, z).toFixed(2)})`); } yol += L; }
  kusur += B.length + E.length; console.log(`${B.length + E.length ? 'KUSUR' : 'tamam'} ${h} · ${yol.toFixed(0)} m · basamak ${B.length} engel ${E.length}`); if (B.length) console.log('  basamak:', B.slice(0, 14).join(' · ')); if (E.length) console.log('  engel:', E.slice(0, 14).join(' · ')); if (D.length) console.log('  ' + D.join('\n  '));
}
process.exit(kusur ? 1 : 0);
