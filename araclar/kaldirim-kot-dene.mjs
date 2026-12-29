// node araclar/kaldirim-kot-dene.mjs [ilçe ...] — çizilen kaldırım ve çarşı döşemesi (ornek/sokak.js) ile yürünen yüzey (ornek/sahne.js yuzeyKur) aynı mı, tarayıcısız.
// Boşsa sekiz ilçe de. Gerçek arazi, yol ve mahalle verisiyle sokak kurulur; çizilen üst yüzlerin çevresi yarım metrede bir yoklanır (yapı içi sayılmaz):
//   gömülü  : çizilen, yürünenden 12 cm'den çok yukarıda (ayak döşemeye batar) · havada: tersi · boşta: döşeme çizilmemiş ama yürünen yüzey 12 cm'den çok yukarıda
// Yol üstünde ve kaldırımın ilk 1,8 m'sinde sonuç eski kuralla (0acf031) birebir aynı olmalı: arabaların duyduğu basamak değişmesin. Süre de eski kuralla karşılaştırılır.
// Bakılmaz: ilçe yapılarının kendi zeminleri (kurulunca yuzeyY'yi saranlar) ve yol çukurları.
import { readFileSync } from 'node:fs'; import { spawnSync } from 'node:child_process'; import { registerHooks } from 'node:module';
const KOK = new URL('../ornek/', import.meta.url), HEPSI = ['dogubayazit', 'merkez', 'taslicay', 'diyadin', 'eleskirt', 'hamur', 'tutak', 'patnos'], ist = process.argv.slice(2);
if (ist.length !== 1) { let hata = 0; for (const i of ist.length ? ist : HEPSI) hata += spawnSync(process.execPath, [import.meta.filename, i], { stdio: 'inherit' }).status ? 1 : 0; console.log(hata ? `${hata} ilçede KUSUR` : 'hepsi tamam'); process.exit(hata ? 1 : 0); }
const ilce = ist[0], ham = (f) => { try { return readFileSync(new URL(f, KOK)); } catch { return null; } }, al = (f) => { const b = ham(f); return b && JSON.parse(b); }, kayan = (f) => { const b = ham(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
globalThis.location = new URL(`http://x/?ilce=${ilce}`); globalThis.fetch = async (u) => { const b = ham(String(u)); return new Response(b ?? '', { status: b ? 200 : 404 }); };
registerHooks({ resolve: (s, c, n) => (s === 'three' ? { url: new URL('lib/three.module.js', KOK).href, shortCircuit: true } : s.startsWith('three/addons/') ? { url: new URL('lib/jsm/' + s.slice(13), KOK).href, shortCircuit: true } : n(s, c)) });
const I = (f) => import(new URL(f, KOK)), THREE = await I('lib/three.module.js'); THREE.TextureLoader.prototype.loadAsync = async () => ({}); // resim gerekmez
const { VERI, DOGU, ilceYapiVeri } = await I('ilce.js'), M = await I('mahalle.js'), { varsayilanTanim } = await I('bina.js'), S = await I('sahne.js'), { sokakKur } = await I('sokak.js');
// ---- veri ve sokak, oyundaki sırayla (ornek.js, sahne.js dunyaUret) ----
const sehir = al(VERI + 'sehir.json'), bolgeler = al(VERI + 'bolgeler.json') ?? {}, meta = al(VERI + 'meta.json'), yakinH = kayan(VERI + 'yakin.bin'), ortu = ham(VERI + 'yakin-ortu.bin');
M.mahalleVeriHazirla(sehir, {}, await M.mahalleleriYukle(async (y) => al(y)));
if (DOGU) { const b = await I('bazit-yol.js'); b.bazitYolVeri(sehir, al('veri/yol-ton.json')); } // yolların rengi: kaldırımsız ara sokaklar buna göre seçilir (sokak-veri.js)
if (DOGU) { (await I('avm.js')).avmVeriHazirla(sehir, {}); const st = await I('stadyum.js'); st.stadyumVeriHazirla(sehir); st.stadyumZeminDuzle(meta.yakin, yakinH); (await I('saray-cevre.js')).sarayCevreVeriHazirla(sehir, {}); }
await ilceYapiVeri(sehir, meta.yakin, ortu);
const zemin = new S.Zemin(new S.Izgara(meta.yakin, yakinH), new S.Izgara(meta.uzak, kayan(VERI + 'uzak.bin')), []), cizilen = sehir.yolDolgu ? [...sehir.yollar, ...sehir.yolDolgu] : sehir.yollar;
S.yollarOlustur(cizilen, sehir.dereler ?? [], zemin); const yd = S.yolDizini(sehir.altAlan ? [...cizilen, ...sehir.altAlan] : cizilen); zemin.yolUstunde = yd.uzerinde; zemin.yayaMi = yd.yaya;
const dizin = S.binaDizini(sehir.binalar.filter((b) => b.p.length >= 6)), tanim = new Map(), baglam = { yolMesafe: (x, z) => yd.mesafe(x, z) }, kk = bolgeler.carsi?.kutu;
sehir.binalar.forEach((b, i) => { const id = b.id ?? 'i' + i; if (!b.ozel && b.p.length >= 6) tanim.set(id, Object.assign(varsayilanTanim({ ...b, id }, baglam), b.ek)); });
const yuzey = S.yuzeyKur(zemin, { sehir, kutu: kk, yd }), sokak = sokakKur(sehir, zemin, bolgeler, (_, o = {}) => new THREE.MeshLambertMaterial({ color: o.color ?? '#fff', vertexColors: !!o.vertexColors }), {}, dizin, tanim, yd);
let t0 = performance.now(); const saklanan = yuzey.dosemeAl(sokak), msAl = performance.now() - t0, yeni = zemin.yuzeyY;
// ---- eski kural (0acf031): yol üstü ve ilk 1,8 m bununla aynı kalmalı ----
const KP = 300, PAY = { ana: 0.5, ara: 0.46, sokak: 0.42, servis: 0.4, toprak: 0.36, tas: 0.44, yaya: 0.48 }, YOL_UST = S.YOL_UST, tekYol = sehir.caddeler?.length ? (q) => !!q.ty : null, tekK = Math.max(0, ...(sehir.caddeler ?? []).map((c) => c.kaldirim));
const duvarOnu = (x, z, d, son, f) => { const w = dizin.enYakinKenar(x, z, 1.7); return !!w && w.mesafe < son - d && yd.mesafe(x - w.nx * 0.4, z - w.nz * 0.4, f) > d + 0.25; }, tasit = (q) => q.sinif !== 'yaya' && q.sinif !== 'toprak' && !q.k && !q.kampus && !q.duz, kutuda = (x, z) => !!kk && x >= kk[0] - KP && x <= kk[2] + KP && z >= kk[1] - KP && z <= kk[3] + KP;
const kaldirimda = (x, z) => { if (tekYol) { const d = yd.mesafe(x, z, tekYol); if (d >= 0 && d < tekK + 1.6 && (d < tekK || duvarOnu(x, z, d, tekK + 1.6, tekYol))) return true; } if (!kutuda(x, z)) return false; const d = yd.mesafe(x, z, tasit); return d >= 0 && d < 3.4 && (d < 1.8 || duvarOnu(x, z, d, 3.4, tasit)); };
const carsiSeridi = (x, z) => { if (!kutuda(x, z)) return false; const d = yd.mesafe(x, z, (q) => q.sinif === 'yaya'); return d >= 0 && d < 2.4 && yd.mesafe(x, z, (q) => q.sinif !== 'yaya') > 1.15; };
const eski = (x, z) => { const k = zemin.kopruY(x, z); if (k !== null) return k; const yy = zemin.yolYuzey.y(x, z); if (yy !== null) return yy; const s = yd.uzerinde(x, z); if (s) return zemin.y(x, z) + (PAY[s] ?? YOL_UST); if (kaldirimda(x, z)) return zemin.y(x, z) + YOL_UST + 0.15; if (carsiSeridi(x, z)) return zemin.y(x, z) + PAY.yaya + 0.04; return zemin.y(x, z); };
// ---- çizilen üst yüzler (sokağın kendi ağından) ----
const D = new zemin.yolYuzey.constructor(4); sokak.updateMatrixWorld(true);
sokak.traverse((m) => { if (!m.isMesh || !/^(yaya_doseme|kaldirim_karo)$/.test(m.name)) return; const P = m.geometry.attributes.position.array, X = m.geometry.index.array, r = m.geometry.drawRange, son = Math.min(X.length, r.start + r.count); for (let i = r.start; i < son; i += 3) D.ucgen(...[0, 1, 2].flatMap((q) => [0, 1, 2].map((e) => P[X[i + q] * 3 + e]))); }); D.bitir();
// ---- yoklama: her üst yüzün 1 m çevresi, 0,5 m arayla ----
const A = 0.5, no = new Set(), yer = []; for (let o = 0, U = D.U; o < D.n * 9; o += 9) for (let a = Math.floor((Math.min(U[o], U[o + 3], U[o + 6]) - 1) / A), a1 = (Math.max(U[o], U[o + 3], U[o + 6]) + 1) / A; a <= a1; a++) for (let c = Math.floor((Math.min(U[o + 2], U[o + 5], U[o + 8]) - 1) / A), c1 = (Math.max(U[o + 2], U[o + 5], U[o + 8]) + 1) / A; c <= c1; c++) { const k = (a + 65536) * 262144 + c + 65536; if (!no.has(k)) { no.add(k); yer.push(a * A + 0.13, c * A + 0.17); } }
const bos = () => ({ gomulu: 0, havada: 0, bosta: 0, ornek: [] }), E = bos(), Y = bos(), ilk = bos(); let bakilan = 0, cizili = 0, ayni = 0, farkli = 0, duzelen = 0; const farkOrnek = [], olc = [];
const adim = 2 * Math.ceil(yer.length / 1.6e6); // büyük ilçede noktaların yarısı, üçte biri (süre)
for (let i = 0; i < yer.length; i += adim) {
  const x = yer[i], z = yer[i + 1]; if (dizin.icinde(x, z)) continue; bakilan++;
  const e = eski(x, z), y = yeni(x, z), yol = zemin.kopruY(x, z) !== null || zemin.yolYuzey.y(x, z) !== null || !!yd.uzerinde(x, z), d = yd.mesafe(x, z, tasit), dT = tekYol ? yd.mesafe(x, z, tekYol) : Infinity, c = D.y(x, z), icte = yol || (dT >= 0 && dT < 1.8) || (d >= 0 && d < 1.8 && (c !== null || kutuda(x, z))); // kutunun dışındaki ara sokağın kaldırımı yok
  const T = c ?? zemin.etek?.y(x, z) ?? zemin.y(x, z);
  if (icte) { if (e === y) ayni++; else if (zemin.etek && Math.abs(T - y) <= 0.07) duzelen++; /* Doğubayazıt'ta kutunun kenarını aşan son parça ve kaldırımsız sokağın ağzı artık çizildiği kotta */ else { farkli++; if (farkOrnek.length < 5) farkOrnek.push([+x.toFixed(2), +z.toFixed(2), +(y - e).toFixed(2)]); } }
  if (c !== null) cizili++; const say = (K, v) => { const f = T - v; if (Math.abs(f) <= 0.12) return; if (c === null) K.bosta++; else if (f > 0) K.gomulu++; else K.havada++; if (K.ornek.length < 6) K.ornek.push([+x.toFixed(1), +z.toFixed(1), +f.toFixed(2)]); };
  if (icte) { if (!yol) say(ilk, y); } else if (Math.abs(d - 1.8) > 1e-3) { say(E, e); say(Y, y); } // tam 1,8 m çizgisi: köşeler 32 bit, yuvarlama
}
// ---- süre: aynı noktalar (kaldırım çevresi) ve kasabaya yayılmış noktalar, iki kural sırayla ----
{ const N = 60000, P = new Float64Array(N * 2); let t = 11; const r = () => (t = (t * 48271) % 2147483647) / 2147483647, sure = (f) => { let en = Infinity, top = 0; for (let q = 0; q < 5; q++) { const b = performance.now(); for (let i = 0; i < N * 2; i += 2) top += f(P[i], P[i + 1]); en = Math.min(en, performance.now() - b); } return top === 0.5 ? 0 : (en / N) * 1000; };
  for (let i = 0; i < N; i++) { const k = Math.floor(r() * yer.length / 2) * 2; P[i * 2] = yer[k]; P[i * 2 + 1] = yer[k + 1]; } olc.push(sure(eski), sure(yeni));
  for (let i = 0; i < N; i++) { P[i * 2] = kk[0] - 400 + r() * (kk[2] - kk[0] + 800); P[i * 2 + 1] = kk[1] - 400 + r() * (kk[3] - kk[1] + 800); } olc.push(sure(eski), sure(yeni)); }
const sorun = [], sinir = Math.max(20, cizili * 0.0001); if (farkli) sorun.push(`yolda ya da ilk 1,8 m'de ${farkli} yer eskisinden farklı ${JSON.stringify(farkOrnek)}`);
for (const [ad, n] of [['gömülü', Y.gomulu], ['havada', Y.havada], ['boşta', Y.bosta]]) if (n > sinir) sorun.push(`${ad} ${n}`); if (cizili < 1000) sorun.push('döşeme çizilmemiş');
// Doğubayazıt'ta yüzey çakıl eteği (sokak-etek.js) ve kaldırımsız sokağı da sorar: çağrı başına 0,3 µs kadar uzar. Karede en çok birkaç yüz çağrı var (tekerler, yayalar): 0,1 ms bile etmez
const ekPay = zemin.etek ? 0.4 : 0.05; if (olc[1] > olc[0] * 1.15 + ekPay || olc[3] > olc[2] * 1.15 + ekPay) sorun.push('yavaşladı');
const yaz = (K) => `gömülü ${K.gomulu}, havada ${K.havada}, boşta ${K.bosta}`;
console.log(`${sorun.length ? 'KUSUR' : 'tamam'}  ${ilce.padEnd(12)} ${bakilan} nokta (${cizili} döşemede) · 1,8 m'den ötesi önce ${yaz(E)} → şimdi ${yaz(Y)} · aynı kalan ${ayni}, değişen ${farkli}${duzelen ? `, çizilene oturan ${duzelen}` : ''} · µs/çağrı kaldırımda ${olc[0].toFixed(2)} → ${olc[1].toFixed(2)}, kasabada ${olc[2].toFixed(2)} → ${olc[3].toFixed(2)} · saklanan ${saklanan} üçgen, ${msAl.toFixed(0)} ms\n       bilerek bırakılan (ilk 1,8 m): ${yaz(ilk)}${Y.ornek.length ? ' · kalan ' + JSON.stringify(Y.ornek) : ''}${sorun.length ? '\n       ' + sorun.join(' · ') : ''}`);
process.exit(sorun.length ? 1 : 0);
