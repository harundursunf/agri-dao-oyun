// Hikâye görevlerinin yollarını tarayıcısız, baştan sona SÜRER (ışınlanma yok): oyunun kendi dünyası (sahne.js, koyler.js, ilçe yapıları), gerçek arazi yüksekliği,
// yol tarifi (yol-agi.js), araba fiziği (surus.js + arac-surus.js yayları), bina, duvar, direk, ağaç, park etmiş araç, köy avluları; sürücü hikaye-surucu.mjs. Trafik ve yaya yok.
//   node araclar/gorev-yolu-dene.mjs <ilçe> [görev …]     ilçe başına 20–60 sn; ilçeleri tek tek koş. Görev verilirse yalnız onlar (ör. tutak tutak-3 onsoz-3 tutak-is-1; bilinmeyen ad hata verir)
//   HIZ=14 (m/sn, düz yolda tavan) · KIS=1 (kar örtüsü, kaygan yol, tavan 10 m/sn; Eleşkirt'in kar görevlerinde kendiliğinden) · ARAC=suv (oyuncunun kendi arabası; yoksa sedan) · MOBIL=1 · AYRINTI=1 (sürücünün satırları) · BAK=x,z (o yerin krokisi, sürmeden) · DUZELT='dosya.js|eski|yeni' (düzeltmeyi yalnız bellekte dene) · DURUM=1 (temiz ayaklar da)
// Her ayak: rota, uzunluk, süre, takıldığı yer (5 sn ilerlemiyorsa), en dik yer, yol dışı, yakıt (depo görevdeki gibi dolar), hedefe en çok ne kadar yaklaştığı.
// Takılan yer başka hız ve çizgiyle üç kez daha denenir: orada takılmadan geçiyorsa "sürücü", yine takılıyorsa "zor", hiçbirinde geçemiyorsa (yolun üstündeyse) yol kapalı sayılır (KIRMIZI; ilk sürüş R ile ya da şans eseri geçmiş olabilir).
// Çıkış kodu: bitmeyen ayak varsa 1. Oyun dosyalarını değiştirmez; ağır çizim hesapları (arazi ağı) yalnız bellekte atlanır.
import './ilce-uc.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { registerHooks } from 'node:module'; import { hikayeKilidi } from './hikaye-kilit.mjs';
const ILCELER = ['dogubayazit', 'merkez', 'diyadin', 'taslicay', 'eleskirt', 'hamur', 'tutak', 'patnos'], [ilce, ...SUZ] = process.argv.slice(2), KOK = path.join(import.meta.dirname, '../ornek');
if (!ILCELER.includes(ilce)) { console.error('ilçe yaz:', ILCELER.join(' ')); process.exit(2); }
const { HIZ = '14', KIS, ARAC = 'sedan', MOBIL, AYRINTI, DURUM } = process.env, mobil = !!MOBIL, t0 = performance.now(), gecen = () => ((performance.now() - t0) / 1000).toFixed(0);
hikayeKilidi();
{ let t = 20261225; Math.random = () => { t = (t + 0x6d2b79f5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; } // her koşu aynı sonucu versin

// ---- oyunun modülleri: çizim ağı hesaplanmaz, köy kurucusu dışarı açılır (yalnız bellekte) ----
const YAMA = {
  'sahne.js': [['function araziHesap(p) {', 'function araziHesap(p) { return null; }\nfunction __araziHesap(p) {'], ['function araziGeometri(iz, s) {', 'function araziGeometri(iz, s) { return globalThis.__bosArazi(iz, THREE); }\nfunction __araziGeometri(iz, s) {']],
  'koyler.js': [['return apiRef = {', 'return apiRef = { __koyKur: koyKur,']],
};
if (process.env.DUZELT) { const [ad, eski, yeni = ''] = process.env.DUZELT.split('|'); (YAMA[ad] ??= []).push([eski, yeni]); } // önerilen düzeltme yalnız bellekte denenir
registerHooks({ load(url, b, sonraki) {
  const r = sonraki(url, b), ad = url.split('/').pop().split('?')[0]; if (!YAMA[ad] || !url.includes('/ornek/')) return r;
  let s = r.source.toString(); for (const [a, y] of YAMA[ad]) { if (!s.includes(a)) throw new Error(`${ad}: yama yeri bulunamadı: ${a}`); s = s.replace(a, () => y); } return { ...r, source: s };
} });
globalThis.__bosArazi = (iz, T) => { const n = iz.nx * iz.nz, g = new T.BufferGeometry(); for (const a of ['position', 'color', 'normal']) g.setAttribute(a, new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(0), 1)); g.boundingSphere = new T.Sphere(); return g; };
const cizim = new Proxy({}, { get: (_, k) => (k === 'canvas' ? tuval() : k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? (a, b, w, h) => ({ width: w ?? a, height: h ?? b, data: new Uint8ClampedArray(4 * (w ?? a) * (h ?? b)) }) : /Gradient/.test(String(k)) ? () => ({ addColorStop() {} }) : k === 'createPattern' ? () => ({}) : () => {}), set: () => true });
function tuval() { return { width: 1, height: 1, style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, getContext: () => cizim, toDataURL: () => '', addEventListener() {}, removeEventListener() {}, appendChild() {}, append() {}, remove() {}, setAttribute() {}, querySelector: () => tuval(), querySelectorAll: () => [] }; }
const resim = () => { const h = {}, o = { style: {}, addEventListener(a, f) { h[a] = f; }, removeEventListener() {} }; Object.defineProperty(o, 'src', { set: () => setTimeout(() => h.error?.({ type: 'error' }), 0) }); return o; }; // doku inmez: kodla çizilen yedeği kalır
globalThis.document = { createElement: tuval, createElementNS: resim, documentElement: tuval(), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, head: tuval(), body: tuval() };
globalThis.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 0); globalThis.Path2D ??= class { moveTo() {} lineTo() {} closePath() {} arc() {} rect() {} };
const yaz = console.log, sessiz = () => { console.log = console.info = console.warn = console.error = () => {}; }, sesli = () => { console.log = yaz; };
const nefes = (ms = 0) => new Promise((r) => setTimeout(r, ms));

// ---- dünya ----
const { hikayeVeriKur } = await import('./hikaye-veri.mjs'), V = await hikayeVeriKur(ilce); sessiz();
const THREE = await import('../ornek/lib/three.module.js'), S0 = await import('../ornek/sahne.js'), { YolAgi: _y, yolAgiKur } = await import('../ornek/yol-agi.js'), { Surus, AraziSurus, surusAyarindan } = await import('../ornek/surus.js'), { aracSurusKur } = await import('../ornek/arac-surus.js'), { yolaDonKur, yerBul } = await import('../ornek/yola-don.js');
const M = await import('../ornek/hikaye-motor.js'), { kenarBul } = await import('../ornek/hikaye-yer.js'), { onsozKur } = await import('../ornek/hikaye-onsoz.js'), { surucuKur } = await import('./hikaye-surucu.mjs'), { koylerKur } = await import('../ornek/koyler.js'), { aracBilgiAl } = await import('../ornek/araclar-modeller.js');
const ham = (a) => { const b = fs.readFileSync(path.join(KOK, V.I.VERI, a)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, J = (a) => { try { return JSON.parse(fs.readFileSync(path.join(KOK, V.I.VERI, a), 'utf8')); } catch { return null; } };
Object.assign(S0.AYAR, { mobil, binaErtele: 1, bitkiOran: 0.01 }); const yakinH = new Float32Array(ham('yakin.bin'));
if (V.I.DOGU) { (await import('../ornek/stadyum.js')).stadyumZeminDuzle(V.meta.yakin, yakinH); V.sehir.sarayArazi = ham('saray-arazi.bin'); }
const d = S0.dunyaKur(V.meta, yakinH, new Float32Array(ham('uzak.bin')), V.sehir, { bolgeler: J('bolgeler.json'), duzen: {}, yerler: V.yerler, ekler: Object.fromEntries(Object.entries(V.meta.ekler ?? {}).map(([k, b]) => [k, new Float32Array(ham(b.dosya))])) });
const zemin = d.zemin, dizin = d.dizin, sahne = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(), eksik = [];
const koyD = await koylerKur({ d, sahne, renderer: { compileAsync: async () => {}, compile() {}, capabilities: { getMaxAnisotropy: () => 1 } }, kamera, mobil: true, ctx: null });
const ctx = { zemin, d: { ...d, surus: null }, sahne, koyler: koyD, girdi: { basili: {} }, kip: { aktifAd: 'arac', aktif: null, konum: () => ({ x: 0, y: 0, z: 0 }) } }, yolAgi = (ctx.yolAgi = yolAgiKur(ctx, { sehir: V.sehir })); await yolAgi.ilceYukle();
const BOLGE = !V.I.DOGU ? [] : await Promise.all([ // ornek.js bolgeHazirla: yaklaşınca kurulan yapılar [ad, modül, kur, x, z, yarıçap]
  ['avm', './avm.js', (m) => m.avmKur(zemin, { mobil }), -4024, -2993, 3500], ['stadyum', './stadyum.js', (m) => m.stadyumKur(zemin, { mobil }), null, null, 1800], ['hastane', './hastane-cevre.js', (m) => m.hastaneCevreKur(zemin, { mobil }), -9440, -2150, 1800],
  ['saray', './saray-cevre.js', (m) => m.sarayCevreKur(zemin, { mobil, yollar: V.sehir.yollar }), 92, 92, 2500], ['çarşı parkı', './bazit-park.js', (m) => m.bazitParkKur(zemin, { mobil }), -3789, -2689, 1600], ['çay ocağı', './cay-ocagi.js', (m) => m.cayOcagiKur(zemin, { ctx, oyunUi: { bildir() {} } }), -63, -21522, 3000],
].map(async ([ad, y, kur, x, z, r]) => { const m = await import(new URL(y, new URL('../ornek/', import.meta.url))); return { ad, m, kur, x: x ?? m.STADYUM.x, z: z ?? m.STADYUM.z, r }; }));
const kurulanKoy = new Set(); let tendurek = null;
async function cevreHazirla(P) { // P: [[x, z], …] rota boyunca: yapılar ve köyler oyundaki kurucularıyla
  for (const [x, z] of P) {
    for (let i = 0; i < 60; i++) { const n = sahne.children.length; try { V.I.ilceYapiKur(x, z, zemin, sahne, mobil, dizin); } catch (h) { eksik.push('ilçe yapısı: ' + h.message); if (eksik.length > 30) break; continue; } if (sahne.children.length === n) break; }
    for (const b of BOLGE) if (!b.bitti && Math.hypot(b.x - x, b.z - z) < b.r) { b.bitti = true; try { b.kur(b.m); } catch (h) { eksik.push(`${b.ad}: ${h.message}`); } }
    if (V.I.DOGU && !tendurek && Math.hypot(x + 21960, z - 18280) < 9500) { try { tendurek = await (await import('../ornek/tendurek.js')).tendurekKur(ctx, { sahne, zemin, mobil: true }); await tendurek.kurulum; } catch (h) { tendurek ??= {}; eksik.push('Tendürek: ' + h.message); } }
    for (const k of koyD.koyler) { if (kurulanKoy.has(k) || !k.binalar.length || Math.hypot(k.x - x, k.z - z) > 1100) continue; kurulanKoy.add(k); try { koyD.__koyKur(k); const g = k.nesne.grup; g.traverse((o) => o.geometry?.dispose()); g.removeFromParent(); k.nesne = { grup: new THREE.Group(), yapi: { grup: null } }; } catch (h) { eksik.push(`köy ${k.ad}: ${h.message}`); } } // yalnız çarpışma dizini kalır
  }
  yolAgi.rota(P[0][0], P[0][1], P[0][0] + 50, P[0][1]); await nefes(15); // döşemeler kapalı alanı büyüttüyse yol ağı yenilenir (yol-agi.js tazeMi)
}

// ---- görev ayakları: { ad, a, b, kisi, r, arac, depo, sure } ----
const icerik = (await import(`../ornek/hikaye-${ilce}.js`)).HIKAYE, ana = (await import('../ornek/hikaye-ana.js')).HIKAYE, HEPSI = await Promise.all(ILCELER.map((i) => import(`../ornek/hikaye-${i}.js`).then((m) => m.HIKAYE, () => null))), yedek = onsozKur(ilce);
const onsoz = icerik.onsoz?.gorevler?.length ? { ...icerik, ...icerik.onsoz, kisiler: { ...icerik.kisiler, ...icerik.onsoz.kisiler }, yerler: { ...icerik.yerler, ...icerik.onsoz.yerler } } : yedek;
const liste = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]), kapi = (h) => V.I.ILCE_KAPI_DURAK.find((q) => q.ilce === h), KAPILAR = V.I.ILCELER?.[ilce]?.kapilar ?? [], uzk = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const D = { yolda: (x, z) => !!zemin.yolUstunde?.(x, z), dolu: (x, z) => dizin.icinde(x, z) || !!zemin.engelMi?.(x, z), yuk: (x, z) => zemin.yuzeyY(x, z) };
const yerDunya = (y) => { let q = y; if (y.koy) { const k = koyD.liste.find((n) => n.ad.toLocaleLowerCase('tr-TR') === y.koy.toLocaleLowerCase('tr-TR')), p = k?.durak(); if (!p) return null; q = { x: p.x, z: p.z, ad: k.ad, r: 18 }; } if (!Number.isFinite(q.x) || !Number.isFinite(q.z)) return null; if (!y.kenar) return q; const p = yolAgi.enYakinYol(q.x, q.z, 120); return { ...q, ...((p && kenarBul(D, p, { yakin: q })) || q) }; };
const AYAK = [], gorulen = new Set(), not = [];
function gorevYollari(ob, ic, g, bas, secim) {
  const bilgi = (k) => ic.kisiler?.[k] ?? icerik.kisiler?.[k] ?? (ob === 'ana' ? HEPSI.find((h) => h?.kisiler?.[k])?.kisiler[k] : null) ?? M.ORTAK_KISILER[k], yerAl = (r) => { if (typeof r === 'string') { const y = ic.yerler?.[r] ?? icerik.yerler?.[r]; if (y) return yerDunya(y); const k = bilgi(r); return k?.yer ? yerAl(k.yer) : null; } return r?.yer ? yerAl(r.yer) : r && yerDunya(r); };
  const kisiY = {}, degerler = {}; for (const a of g.adimlar) for (const [k, v] of Object.entries(a.bayrakVarsa ?? {})) (degerler[k] ??= []).includes(liste(v)[0]) || degerler[k].push(liste(v)[0]);
  if (secim && !Object.values(degerler).some((L) => L.length > secim)) return bas; let yer = bas, onceki = ilce, ilk = true;
  g.adimlar.forEach((a, i) => {
    if (Object.entries(a.bayrakVarsa ?? {}).some(([k, v]) => !liste(v).includes(degerler[k][Math.min(secim, degerler[k].length - 1)]))) return; const bu = a.ilce ?? (ob === 'ana' ? onceki : ilce), ad = `${g.id} adım ${i + 1} (${a.tur})`;
    const arac = liste(a.arac ?? g.arac)[0] ?? ARAC, kar = !!KIS || (a.mevsim ?? g.mevsim) === 'kis', hedefler = [], ek = (b, o) => { if (!b) return not.push(`${ad}: yer çözülemedi`); hedefler.push({ b, ...o }); };
    if (bu !== onceki) { // ilçe değişti: buradan çıkarken kapıya, gelirken varış yerinden
      if (onceki === ilce && ob === 'ana' && !ilk) { const k = kapi(bu) ?? kapi({ merkez: 'taslicay', hamur: 'tutak' }[ilce]); if (k) { AYAK.push({ gorev: g.id, ad: `${ad} → ${k.ad}`, a: yer, b: { x: k.x, z: k.z }, r: 60, arac, kar, gecis: true }); } }
      if (bu === ilce) yer = KAPILAR[0]?.varis ?? yer; onceki = bu; }
    if (bu !== ilce) return; ilk = false; if (a.depo) hedefler.depo = true;
    if (a.tur === 'konus' || a.tur === 'yolcu') for (const k of a.tur === 'konus' ? liste(a.kisi).slice(0, 1) : liste(a.kisi)) { const q = kisiY[k] === undefined ? (bilgi(k)?.yer ? yerAl(bilgi(k).yer) : null) : kisiY[k]; if (q) ek(q, { kisi: true, r: a.tur === 'yolcu' ? M.R.binme : 45 }); }
    for (const [k, v] of Object.entries(a.kisiler ?? {})) kisiY[k] = v === null ? null : yerAl(v);
    const yurur = a.kip === 'yaya' || a.tur === 'topla' || a.tur === 'islem'; for (const r of [a.yer, ...(a.yerler ?? [])]) if (r) { const y = yerAl(r); ek(y, { kisi: yurur, yurur, r: yurur ? 45 : a.r ?? y?.r ?? (['yukle', 'bosalt'].includes(a.tur) ? M.R.yuk : M.R.git) }); }
    let depo = hedefler.depo; for (const h of hedefler) { const yk = h.kisi && yer && (h.b.patika || uzk(yer, h.b) < 120) ? yolAgi.enYakinYol(h.b.x, h.b.z, 120)?.d ?? 120 : 0; if (yk > 12) { if (uzk(yer, h.b) > 30) not.push(`${ad}: kişi araç yolundan ${yk.toFixed(0)} m içeride, arabadan ${uzk(yer, h.b).toFixed(0)} m yürünür (yürüyüş denenmedi)`); continue; } // çarşı içi gibi yerler görevde de yürünür; patika: true yazan yere hiç araba sürülmez
      if (yer && uzk(yer, h.b) > (h.yurur ? 60 : 25)) { const no = [ob === 'ana', yer.x, yer.z, h.b.x, h.b.z, arac, kar].map((v) => (typeof v === 'number' ? Math.round(v / 6) : v)).join(); if (!gorulen.has(no)) { gorulen.add(no); AYAK.push({ gorev: g.id, ad, a: yer, ...h, arac, kar, depo, sure: a.sure, bolluk: a.bolluk }); } depo = false; yer = h.b; } else if (!h.yurur && !h.kisi) yer = h.b; }
    if (depo) AYAK.push({ gorev: g.id, dolum: true });
    if (['yolcu', 'indir'].includes(a.tur) && a.yer && yer) for (const k of liste(a.kisi)) kisiY[k] = yerAl(a.inis ?? { ...yer, kenar: true });
  });
  return yer;
}
// telefondaki ilçe görevleri (gorev-<ilçe>.js)
const yan = await import(`../ornek/gorev-${ilce}.js`).then((m) => m.GOREV, () => null), telefon = { ...yan, kisiler: { ...icerik.kisiler, ...yan?.kisiler }, yerler: { ...icerik.yerler, ...yan?.yerler } };
{ let yer = V.baslangic; await cevreHazirla([[yer.x, yer.z]]); for (const [ob, ic] of [['önsöz', onsoz], [ilce, icerik], ['telefon', telefon], ['ana', ana]]) for (const g of ic.gorevler ?? []) { if (ob === 'ana' && !g.adimlar.some((a) => a.ilce === ilce)) continue; AYAK.push({ gorev: g.id, dolum: true }); const bas = ob === 'ana' ? (g.adimlar.find((a) => a.ilce)?.ilce === ilce ? V.baslangic : KAPILAR[0]?.varis ?? yer) : yer; const n = AYAK.length, son = gorevYollari(ob, ic, g, bas, 0); gorevYollari(ob, ic, g, bas, 1); if (g.adimlar[0].tur === 'konus' && liste(g.adimlar[0].kisi)[0] === g.veren && AYAK[n]?.ad?.includes(' adım 1 (')) [AYAK[n - 1], AYAK[n]] = [AYAK[n], AYAK[n - 1]]; /* depo görevi verenle konuşunca dolar */ yer = son; } }

{ const yok = SUZ.filter((q) => !AYAK.some((A) => A.gorev === q)); if (yok.length) { console.error(`${ilce}: bu görev yok: ${yok.join(' ')}`); process.exit(2); } }

// ---- araç ----
const AD = { KeyW: 'gaz', KeyS: 'fren', KeyA: 'sol', KeyD: 'sag', Space: 'elFreni' }, yayli = aracSurusKur(), donus = yolaDonKur(ctx, { sehir: V.sehir }); let S = null, tur = null, model = null, g = {};
function aracVer(yeni, x, z, yon) {
  const yakit = S && tur === yeni ? S.yakit : 100; tur = yeni; yayli.coz(); const bas = { x, z, yon };
  if (yeni === 'kesif') S = new AraziSurus(zemin, dizin, bas); else { const a = aracBilgiAl(yeni).surusAyar, iz = { kamyon: 0.93, kamyonet: 0.84, panelvan: 0.84, minibus: 0.86 }[yeni] ?? 0.74, on = yeni === 'kamyon' ? 1.95 : (a.aks ?? 2.6) / 2; S = new Surus(zemin, dizin, bas, { ...surusAyarindan(a, yeni), ...a.oz }); model = { surusAyar: a, tekerYaricap: a.tekerYaricap, tekerNoktalari: [[iz, on], [-iz, on], [iz, on - (a.aks ?? 2.6)], [-iz, on - (a.aks ?? 2.6)]] }; }
  if (d.surusDizin) S.dizin = d.surusDizin(S); // ana yolun bariyeri (anayol.js) da engel
  S.yakit = yakit; ctx.d.surus = S; ctx.kip.aktifAd = yeni === 'kesif' ? 'arazi' : 'arac'; ctx.kip.aktif = { surus: S, konumla: (x2, z2, y2) => { S.bas = { x: x2, z: z2, yon: y2 }; const q = S.yakit; S.sifirla(); S.yakit = q; } };
}
const ortam = () => ({ zemin, dizin, engeller: [], burun: S?.oz.burun ?? 2.2, yariEn: S?.oz.yariEn ?? 0.95 });
function koy(x, z, yon) { const y = yolAgi.enYakinYol(x, z, 600), q = yerBul(yolAgi.yollar, x, z, yon, ortam(), (y?.d ?? 0) + 60); ctx.kip.aktif.konumla(q?.x ?? x, q?.z ?? z, q?.yon ?? yon); }
let bariyerSay = 0; // bariyer parçaları arabanın çevresinde kurulur (oyundaki gibi)
const adimla = (dt) => (bariyerSay++ % 90 === 0 && koyD.anayol?.guncelle(S.x, S.z, true), tur === 'kesif' ? S.guncelle(dt, g) : yayli.guncelle(dt, S, model, tur, g));

// ---- ölçüm ----
const yuv = (q) => `${q.x.toFixed(0)}, ${q.z.toFixed(0)}`;
const yolDisi = (x, z) => (zemin.yolUstunde?.(x, z) ? -1 : Math.min(V.arabaYol.mesafe(x, z), koyD.yolBul(x, z, 12)?.d ?? 12, 12)); // yolun kenarına uzaklık (m); eksi: yolda, 12: yakında yol yok
function neVar(s) { // arabanın çevresinde yolu kapatan ne (ileri ve geri burun, iki yan)
  const fx = Math.sin(s.yon), fz = Math.cos(s.yon), B = s.oz.burun + 0.25, L = new Set(), y0 = zemin.yuzeyY(s.x, s.z);
  for (const [u, ad] of [[B, 'önde'], [B + 0.8, 'önde'], [-B, 'arkada']]) for (const w of [0, s.oz.yariEn, -s.oz.yariEn]) { const x = s.x + fx * u + fz * w, z = s.z + fz * u - fx * w;
    if (koyD.anayol?.carp(s.x, s.z, x, z)) L.add(`${ad} ana yol bariyeri`);
    if (zemin.yayaMi?.(x, z)) L.add(`${ad} araca kapalı çarşı`); if (dizin.icinde(x, z)) { const kasaba = V.bina.icinde(x, z), ev = !kasaba && V.koyD.icinde(x, z); L.add(`${ad} ${kasaba ? 'bina' : ev ? 'köy evi' : 'köy duvarı, direği, ağacı ya da özel yapı'}`); } else if (zemin.inceMi?.(x, z)) { let e = null; zemin.inceYakin(x, z, 6, (q) => { const m = Math.hypot(q.x - x, q.z - z); if (!e || m < e.m) e = { m, q }; }); L.add(`${ad} ${e?.q.boy > 1 ? 'park etmiş araç' : e?.q.boy ? 'eşya' : 'direk ya da ağaç'}${e ? ` (${e.q.x.toFixed(1)}, ${e.q.z.toFixed(1)})` : ''}`); } else if (zemin.engelMi?.(x, z)) L.add(`${ad} duvar, çit ya da korkuluk`);
    if (!w && u > 0 && (zemin.yuzeyY(x, z) - y0) / u > s.oz.dikEsik) L.add('önde dik set'); if (!zemin.icinde(x, z, 60)) L.add('harita sınırı'); }
  const e = (zemin.yuzeyY(s.x + fx * 3, s.z + fz * 3) - zemin.yuzeyY(s.x - fx * 3, s.z - fz * 3)) / 6; if (Math.abs(e) > 0.18) L.add(`eğim %${(e * 100).toFixed(0)}`); if ((zemin.camur?.(s.x, s.z) ?? 0) > 0.3) L.add('çamur ya da dere'); return [...L].join(' + ') || 'görünür engel yok';
}
// bir sürüş: S'nin durduğu yerden hedefe. kay: yol tarifi çizgisi sağa kayar (m; sürücü zaten 1,6 m sağdan gider). bitir(): erken bitiş (yeniden denemede takılan yer geçildi)
function sur(h, { hiz = +HIZ, kay = 0, sinir, bitir = null }) {
  const kaydir = (r) => { if (!kay || !r) return r; const N = r.noktalar; return { ...r, noktalar: N.map((p, i) => { if (!i || i === N.length - 1) return p; const a = N[i - 1], b = N[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - ((b[1] - a[1]) / L) * kay, p[1] + ((b[0] - a[0]) / L) * kay]; }) }; };
  const genis = Math.max(0, S.oz.yariEn - 0.8), KEN = genis < 0.1 ? [[0, 0]] : [[0, 0], [genis, 0], [-genis, 0], [0, genis], [0, -genis]]; // sürücü 1,15 m yarı ene göre boşluk arar: kamyona daha çok
  g = {}; const A = { ...yolAgi, rota: (...k) => kaydir(yolAgi.rota(...k)), enYakinYol: yolAgi.enYakinYol }, s = surucuKur({ S, yolAgi: A, tut: (k, v) => { g[AD[k]] = v; }, bas: (k) => { if (k === 'KeyR') { takildi("R'ye basıldı"); donus.don(); } }, engel: (x, z) => KEN.some(([a, b]) => dizin.icinde(x + a, z + b) || !!zemin.engelMi?.(x + a, z + b) || !!zemin.yayaMi?.(x + a, z + b)), yuk: (x, z) => zemin.yuzeyY(x, z), yaz: (y) => { if (AYRINTI) yaz('      ', y); }, hiz });
  const R = { t: 0, ok: false, yol: 0, takil: [], dis: [], cik: { e: 0 }, in: { e: 0 }, iz: [], kapi: null, depo: null, enAz: 99, geri: 0, donus: 0 }; let vurdu = null, enI = -1, enN = 0, durT = 0, disM = 0, disB = null, sx = S.x, sz = S.z, k = 0; const DT = 1 / 60;
  function takildi(ek = '') { const v = R.takil.find((q) => Math.hypot(q.x - S.x, q.z - S.z) < 18), n = [vurdu && R.t - vurdu.t < 9 ? vurdu.n : neVar(S), ek].filter(Boolean).join(' · '); if (v) { if (/görünür engel yok/.test(v.neden) || ek) v.neden = n; } else R.takil.push({ x: S.x, z: S.z, yon: S.yon, yol: R.yol, neden: n, dis: yolDisi(S.x, S.z) }); }
  while (R.t < sinir) {
    R.t += DT; if (s.sur(h, DT)) { R.ok = true; break; } if (s.durum().umutsuz) break; adimla(DT); if (!Number.isFinite(S.x + S.z + S.hiz)) { R.bozuk = true; break; }
    if (g.gaz && Math.abs(S.hiz) < 0.6 && k % 6 === 0) { const n = neVar(S); if (!/görünür engel yok/.test(n)) vurdu = { t: R.t, n }; } // arabayı o anda durduran şey
    if (++k % 4 === 0) V.I.ilceYapiKur(S.x, S.z, zemin, sahne, mobil, dizin); // alt geçit ve viyadük: araba hangi katta
    if (k % 15) continue; // sn'de 4 ölçüm
    const m = Math.hypot(S.x - sx, S.z - sz); if (m < 25) R.yol += m; sx = S.x; sz = S.z; R.iz.push([S.x, S.z, S.yon, R.yol]);
    const [, i, N] = /nokta (\d+)\/(\d+)/.exec(s.durum().satir) ?? [0, 0, 0]; if (+N !== enN) { enN = +N; enI = +i; durT = R.t; } else if (+i > enI) { enI = +i; durT = R.t; } else if (R.t - durT > 5 && uzk(S, h) > 14) { durT = R.t; takildi(); } // rota boyunca 5 sn ilerlemedi (geri çıkıp dolaşmak da sayılır)
    const fx = Math.sin(S.yon), fz = Math.cos(S.yon), e = (zemin.yuzeyY(S.x + fx * 6, S.z + fz * 6) - zemin.yuzeyY(S.x - fx * 6, S.z - fz * 6)) / 12, o = yolDisi(S.x, S.z); if (S.hiz > 1 && o < 0) { if (e > R.cik.e) R.cik = { e, x: S.x, z: S.z, v: S.hiz }; if (e < R.in.e) R.in = { e, x: S.x, z: S.z, v: S.hiz }; }
    if (o > 1.5 && Math.abs(S.hiz) > 0.5) { if (!disB) { disB = { x: S.x, z: S.z, m: 0, en: 0 }; } disB.m += m; disB.en = Math.max(disB.en, o); } else if (disB && o < 0.5) { if (disB.m > 8) R.dis.push(disB); disB = null; }
    for (const q of KAPILAR) if (!h.gecis && !R.kapi && (q.x - S.x) * q.yon < 0 && Math.abs(S.z - q.z) < 260) R.kapi = { x: S.x, z: S.z, hedef: q.hedef };
    if (S.yakit < 10) { if (!sur.bidon) { sur.bidon = true; S.yakit = 80; R.depo = 'bidon'; } else if (S.yakit < 0.5) { R.depo = `bitti (${yuv(S)})`; S.yakit = 100; } }
    if (bitir?.(R)) { R.ok = true; R.erken = true; break; }
  }
  if (disB?.m > 8) R.dis.push(disB); s.birak(); Object.assign(R, { geri: s.durum().geri, donus: s.durum().donus }); R.uz = uzk(S, h); return R;
}
function yanas(h) { // son metreler: yoldan çıkıp hedefe elle yanaşır; en yakın uzaklık döner
  let en = uzk(S, h), t = 0, dur = 0; while (en > 5 && t < 25 && dur < 2.5) { t += 1 / 60; const f = Math.atan2(Math.sin(Math.atan2(h.x - S.x, h.z - S.z) - S.yon), Math.cos(Math.atan2(h.x - S.x, h.z - S.z) - S.yon)), geri = Math.abs(f) > 1.9; g = { gaz: !geri && S.hiz < 2.6, fren: geri ? S.hiz > -2.2 : S.hiz > 3.6, sol: geri ? f < 0 : f > 0.05, sag: geri ? f > 0 : f < -0.05 }; adimla(1 / 60); const u = uzk(S, h); if (u < en - 0.02) { en = u; } dur = Math.abs(S.hiz) < 0.15 ? dur + 1 / 60 : 0; }
  g = { elFreni: true }; for (let i = 0; i < 40; i++) adimla(1 / 60); g = {}; return en;
}

// BAK=x,z[,yarıçap[,yön]]: yerin üstten krokisi (1 m): R yol tarifi, . yol, boşluk yol dışı, # bina ya da köy duvarı, X duvar/korkuluk, o park etmiş araç/direk/eşya, Y araca kapalı; yanında yükseklikler
if (process.env.BAK) {
  const [bx, bz, br = 24, byon] = process.env.BAK.split(',').map(Number); await cevreHazirla([[bx, bz]]); V.I.ilceYapiKur(bx, bz, zemin, sahne, mobil, dizin); const yk = yolAgi.enYakinYol(bx, bz, 80), RT = []; for (const A of AYAK) if (A.b && (!SUZ.length || SUZ.includes(A.gorev))) { const P = yolAgi.rota(A.a.x, A.a.z, A.b.x, A.b.z)?.noktalar ?? []; for (let i = 1; i < P.length; i++) { const m = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); for (let t = 0; t <= m; t += 0.5) { const x = P[i - 1][0] + ((P[i][0] - P[i - 1][0]) * t) / m, z = P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * t) / m; if (Math.abs(x - bx) <= br && Math.abs(z - bz) <= br) RT.push(`${Math.round(x)},${Math.round(z)}`); } } }
  const rt = new Set(RT); sesli(); yaz(`${ilce} (${bx}, ${bz}) en yakın yol:`, yk ? `${yk.d.toFixed(1)} m, ${yk.x.toFixed(1)}, ${yk.z.toFixed(1)}` : 'yok');
  for (let z = Math.round(bz - br); z <= bz + br; z++) { let y = ''; for (let x = Math.round(bx - br); x <= bx + br; x++) y += dizin.icinde(x, z) ? '#' : zemin.yayaMi?.(x, z) ? 'Y' : zemin.inceMi?.(x, z) ? 'o' : zemin.engelMi?.(x, z) ? 'X' : rt.has(`${x},${z}`) ? 'R' : zemin.yolUstunde?.(x, z) ? '.' : ' '; yaz(String(z).padStart(6), y, [-br, -br / 2, 0, br / 2, br].map((o) => zemin.yuzeyY(bx + o, z).toFixed(1)).join(' ')); }
  zemin.hava = { kar: KIS ? 1 : 0, islaklik: 0 }; if (byon !== undefined) for (const [ad, tus] of [['ileri', { gaz: true }], ['geri', { fren: true }], ['ileri sol', { gaz: true, sol: true }], ['ileri sağ', { gaz: true, sag: true }], ['geri sol', { fren: true, sol: true }], ['geri sağ', { fren: true, sag: true }]]) { // araba orada bu yönle dururken 3 sn: çıkabiliyor mu
    aracVer(ARAC, bx, bz, byon); ctx.kip.aktif.konumla(bx, bz, byon); g = {}; for (let i = 0; i < 30; i++) adimla(1 / 60); const n0 = neVar(S), x0 = S.x, z0 = S.z; g = tus; for (let i = 0; i < 180; i++) adimla(1 / 60); yaz(`  ${ad}: ${Math.hypot(S.x - x0, S.z - z0).toFixed(1)} m gitti → ${S.x.toFixed(1)}, ${S.z.toFixed(1)} · başta ${n0} · sonda ${neVar(S)} · ${S.zeminTur}, tutunma ${S.mu?.toFixed(2)}, arka/orta/ön kot ${[-2.15, 0, 2.15].map((u) => zemin.yuzeyY(S.x + Math.sin(S.yon) * u, S.z + Math.cos(S.yon) * u).toFixed(2)).join(' ')}`); }
  process.exit(0);
}

// ---- koşu ----
sesli(); yaz(`${ilce}: dünya ${gecen()} sn, ${(process.memoryUsage().rss / 1e6).toFixed(0)} MB${KIS ? ' · kar' : ''}`); sessiz();
const KIRMIZI = [], ZOR = [], SURUCU = new Map(), TOP = { ayak: 0, m: 0, t: 0 }, dikL = []; let sureA = '', sureT = 0;
for (const A of AYAK) {
  if (SUZ.length && !SUZ.includes(A.gorev)) continue; if (A.dolum) { if (S) S.yakit = 100; sur.bidon = false; continue; }
  const h = { x: A.b.x, z: A.b.z, kisi: A.kisi, gecis: A.gecis }, r0 = yolAgi.rota(A.a.x, A.a.z, h.x, h.z), uz = uzk(A.a, h), sat = [], cizgi = [], bas = `${A.ad} · ${yuv(A.a)} → ${yuv(h)}`;
  if (!r0) { KIRMIZI.push(`${bas}: YOL YOK (kuş uçuşu ${uz.toFixed(0)} m)`); continue; } const P = r0.noktalar, orn = [[A.a.x, A.a.z]]; let L = 0, on = 0; for (let i = 1; i < P.length; i++) { const m = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); L += m; if (L - on > 250) { on = L; orn.push(P[i]); } } orn.push([h.x, h.z]);
  zemin.hava = { kar: A.kar ? 1 : 0, islaklik: 0 }; await cevreHazirla(orn); const r = yolAgi.rota(A.a.x, A.a.z, h.x, h.z) ?? r0; if (r.kapali) sat.push(`yol tarifi ${r.kapali} yerde araca kapalı çarşıdan geçiyor`);
  for (let i = 2, s0 = null; i < r.noktalar.length - 1; i++) { const [a, b] = [r.noktalar[i - 1], r.noktalar[i]], m = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t < m; t += 1.5) { const x = a[0] + ((b[0] - a[0]) * t) / m, z = a[1] + ((b[1] - a[1]) * t) / m; if ((dizin.icinde(x, z) || zemin.engelMi?.(x, z)) && (!s0 || Math.hypot(s0[0] - x, s0[1] - z) > 20)) { s0 = [x, z]; cizgi.push({ x, z, bina: dizin.icinde(x, z) }); } } }
  if (!S || tur !== A.arac || uzk(S, A.a) > 45) { const q = r.noktalar[Math.min(2, r.noktalar.length - 1)]; aracVer(A.arac, A.a.x, A.a.z, Math.atan2(q[0] - A.a.x, q[1] - A.a.z)); koy(A.a.x, A.a.z, S.yon); } if (A.depo) { S.yakit = 100; sur.bidon = false; }
  if (AYRINTI) { sesli(); yaz(`  ${bas}`); sessiz(); if (AYRINTI) console.log = yaz; }
  const yakit0 = S.yakit, R = sur(h, { hiz: A.kar ? Math.min(+HIZ, 10) : +HIZ, sinir: 60 + (L / 14) * 3 }); let t = R.t, uzak = R.ok ? yanas(h) : R.uz, sonuc = R.ok ? 'vardı' : 'BİTMEDİ'; const yakit = R.depo === null ? yakit0 - S.yakit : NaN;
  // takılan yer: 150 m geriden başka hız ve çizgiyle iki deneme
  for (const q of cizgi) if (R.takil.some((v) => uzk(v, q) < 25)) sat.push(`yol çizgisinin ortasında engel (${yuv(q)})${q.bina ? ' bina ya da köy duvarı' : ''}`); // köprü ayağı arabanın hangi katta olduğuna göre engeldir: takılmadıysa sayılmaz
  const son = { x: S.x, z: S.z, yon: S.yon, yakit: S.yakit }; const takil = [...R.takil]; if (!R.ok && !takil.some((q) => Math.hypot(q.x - S.x, q.z - S.z) < 40)) takil.push({ x: S.x, z: S.z, yol: R.yol, neden: neVar(S) });
  for (const q of takil.slice(0, 5)) { if (R.ok && (q.yol < 30 || uzk(q, A.a) < 30)) { q.sonuc = 'sürücü'; SURUCU.set(yuv(q), `kalkışta dönüş: ${q.neden};`); continue; } const DEN = [[7, -1.4], [4.5, 0.6], [4.5, -2.6]], sonra = [];
    for (const [hiz, kay] of DEN) { const b = [...R.iz].reverse().find((p) => p[3] < q.yol - 150) ?? [A.a.x, A.a.z, 0]; koy(b[0], b[1], b[2]); if (R.iz[0] && b.length === 3) S.yon = R.iz[0][2]; S.yakit = 90; let gecti = 0; const E = sur(h, { hiz, kay, sinir: 100, bitir: (X) => { const m = Math.hypot(S.x - q.x, S.z - q.z); if (m < 12) gecti = 1; return (gecti && m > 45) || uzk(S, h) < 9; } }), burada = E.takil.filter((p) => Math.hypot(p.x - q.x, p.z - q.z) < 30); sonra.push(!E.ok ? 'geçemedi' : burada.length ? 'takıldı ama geçti' : 'temiz geçti'); if (sonra.at(-1) === 'temiz geçti') break; }
    q.sonuc = sonra.includes('temiz geçti') ? 'sürücü' : sonra.every((v) => v === 'geçemedi') && !(q.dis > 5) ? 'kapalı' : 'zor'; const y = `takıldı ${yuv(q)}${q.dis > 5 ? ' (yoldan inmiş, geri çıkamıyor)' : ''}: ${q.neden}; yeniden: ${sonra.join(', ')}`; if (q.sonuc !== 'sürücü') sat.push(y); else SURUCU.set(yuv(q), y); }
  if (!R.ok) { if (!takil.some((q) => q.sonuc === 'kapalı')) { // başka çizgiyle geçildi: kalan yol oradan sürülür
    const E = sur(h, { hiz: 9, kay: -1.4, sinir: 90 + (L / 9) * 3 }); t += E.t; R.dis.push(...E.dis); if (E.ok) { sonuc = 'ikinci denemede vardı'; uzak = yanas(h); } else sat.push(`ikinci sürüş de bitmedi, kaldığı yer ${yuv(S)}: ${neVar(S)}`); } } else ctx.kip.aktif.konumla(son.x, son.z, son.yon);
  S.yakit = son.yakit;
  // değerlendirme
  const bitti = sonuc !== 'BİTMEDİ', R2 = A.r ?? 14; if (R.kapi) sat.push(`yol ilçe kapısından geçiyor (${R.kapi.hedef} açılır) ${yuv(R.kapi)}`); if (R.donus) sat.push(`${R.donus} kez R'ye (yola dön) mecbur kaldı`); if (R.depo) sat.push(`yakıt: ${R.depo === 'bidon' ? 'depo %10\'a indi, yedek bidon kullanıldı' : 'yedek bidondan sonra da ' + R.depo}`);
  for (const q of R.dis.filter((q) => q.en > 3 && uzk(q, h) > 40 && uzk(q, A.a) > 40)) sat.push(`yol dışı ${q.m.toFixed(0)} m, kenardan en çok ${q.en >= 12 ? '12+' : q.en.toFixed(0)} m (${yuv(q)})`);
  if (R.cik.e > 0.17) sat.push(`çıkış %${(R.cik.e * 100).toFixed(0)} (${yuv(R.cik)}, ${(R.cik.v * 3.6).toFixed(0)} km/sa)`); if (R.in.e < -0.17) sat.push(`iniş %${(-R.in.e * 100).toFixed(0)} (${yuv(R.in)})`);
  if (bitti && uzak > 12) sat.push(`hedefe en çok ${uzak.toFixed(0)} m yaklaşıldı (görev yarıçapı ${R2} m${A.kisi ? ', kalanı yürünür' : ''})`); const no = A.sure ? A.ad : ''; if (A.sure) { if (no !== sureA) sureT = 0; sureT += t; const s = A.sure === 'oto' ? M.sureHesap(r.uzunluk, A.bolluk) : A.sure; if (sureT > s) sat.push(`süre yetmiyor: ${sureT.toFixed(0)} sn sürüldü, süre ${s} sn`); } sureA = no;
  const kapali = takil.some((q) => q.sonuc === 'kapalı'), kotu = !bitti || kapali || uzak > R2 || R.kapi || r.kapali || /bitti \(/.test(R.depo ?? ''), ozet = `${bas} · ${tur} · ${(L / 1000).toFixed(2)} km, ${t.toFixed(0)} sn, yakıt %${Number.isNaN(yakit) ? '?' : yakit.toFixed(0)} · en dik +%${(R.cik.e * 100).toFixed(0)}/−%${(-R.in.e * 100).toFixed(0)} · ${sonuc}${bitti && kapali ? ' AMA YOL KAPALI' : ''}, hedefe ${uzak.toFixed(0)} m`;
  TOP.ayak++; TOP.m += L; TOP.t += t; sesli(); if (kotu) { KIRMIZI.push(ozet); yaz('KIRMIZI', ozet); } else if (sat.length) { ZOR.push(ozet); yaz('  SARI ', ozet); } else if (DURUM) yaz('  temiz', ozet); for (const y of sat) yaz('         -', y); sessiz();
  if (!bitti) { aracVer(A.arac, h.x, h.z, S.yon); koy(h.x, h.z, S.yon); }
}
sesli(); if (SURUCU.size) yaz(`sürücünün takıldığı, başka çizgiyle temiz geçilen ${SURUCU.size} yer: ${[...SURUCU].map(([k, y]) => `(${k}) ${y.split(': ')[1].split(';')[0]}`).slice(0, 14).join(' · ')}`);
for (const n of [...new Set([...not, ...eksik.map((e) => 'kurulamadı ' + e)])].slice(0, 12)) yaz('  not:', n);
yaz(`${ilce}: ${TOP.ayak} ayak, ${(TOP.m / 1000).toFixed(1)} km, ${(TOP.t / 60).toFixed(0)} dk sürüş · ana yol bariyeri ${koyD.anayol ? koyD.anayol.sayac().parca + ' parça' : 'YOK'} · KIRMIZI ${KIRMIZI.length}, sarı ${ZOR.length} · ${gecen()} sn, ${(process.memoryUsage().rss / 1e6).toFixed(0)} MB`); process.exit(KIRMIZI.length ? 1 : 0);
