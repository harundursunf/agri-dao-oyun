// Yapının çevresinde oyundaki gerçek yürüme ve sürüş yüzeyi (arazi, yol, kaldırım, yapının kendi terası, rampası, merdiveni) ile engeller, tarayıcısız (~10 sn).
//   node araclar/yapi-yuzey-dene.mjs <ilçe> <modül>:<kurIslevi>[,<modül>:<kurIslevi>…] <hat> [<hat> …]      hat: x,z~x,z~…  (araba ya da yaya yolu, dümdüz gidilir)
//   Örnek: node araclar/yapi-yuzey-dene.mjs merkez merkez-semsi:semsiKur -625.7,90.4~-602,90.9~-575,92
//   Her hatta 0,25 m'de bir bakar: BASAMAK (0,2 m'den büyük kot farkı; araba orada çarpar), ENGEL (duvar, çit, direk, bina gövdesi). EN=1.9: arabanın eni, iki yan teker de yoklanır (yaya için EN=0). DOK=1: bütün kotları yazar.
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
yuzey.dosemeAl(sokak); const eng = []; zemin.engelMi ??= () => false; { const once = zemin.engelMi; zemin.engelMi = (x, z) => once(x, z); } for (const k of Mo) { const R = await k(zemin, { mobil: false }); await R.hazir; }
let kusur = 0; for (const h of HAT) {
  const P = h.split('~').map((q) => q.replace(/^d/, '').split(',').map(Number)), B = [], E = [], D = [], o = {}; let yol = 0;
  for (let k = 1; k < P.length; k++) { const [a, b] = [P[k - 1], P[k]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    for (let t = 0; t <= L; t += 0.25) for (const y of EN ? [-EN / 2, 0, EN / 2] : [0]) { const x = a[0] + d[0] * t - d[1] * y, z = a[1] + d[1] * t + d[0] * y, v = zemin.yuzeyY(x, z), m = (yol + t).toFixed(1), yan = y < 0 ? 'sol' : y ? 'sağ' : 'orta';
      if (t && Math.abs(v - o[y]) > 0.2) B.push(`${m} m ${yan} (${x.toFixed(1)},${z.toFixed(1)}) ${(v - o[y]).toFixed(2)}`); o[y] = v; const bi = dizin.icinde(x, z); if (bi || zemin.engelMi(x, z)) E.push(`${m} m ${yan} (${x.toFixed(1)},${z.toFixed(1)})${bi ? ' bina' : ''}`); if (process.env.DOK && !y) D.push(`${x.toFixed(1)},${z.toFixed(1)}: ${v.toFixed(2)}${zemin.yolUstunde(x, z) ? ' yol' : ''} (arazi ${zemin.y(x, z).toFixed(2)})`); } yol += L; }
  kusur += B.length + E.length; console.log(`${B.length + E.length ? 'KUSUR' : 'tamam'} ${h} · ${yol.toFixed(0)} m · basamak ${B.length} engel ${E.length}`); if (B.length) console.log('  basamak:', B.slice(0, 14).join(' · ')); if (E.length) console.log('  engel:', E.slice(0, 14).join(' · ')); if (D.length) console.log('  ' + D.join('\n  '));
}
process.exit(kusur ? 1 : 0);
