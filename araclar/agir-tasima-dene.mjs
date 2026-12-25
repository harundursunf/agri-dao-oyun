// Ürün taşıma işi (ornek/tasima.js) tarayıcısız, saniyeler sürer: node araclar/agir-tasima-dene.mjs
//   iş al → köyde yükle → yolda düşür → teslim et; yüklüyken aynı araç yeniden boyanır ya da başka araca geçilir; kamyonun parça sayısı ve ağırlığı.
import './ilce-uc.mjs';
const bos = () => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : bos()), set: () => true, apply: () => bos() });
const oge = () => ({ width: 1, height: 1, style: {}, innerHTML: '', getContext: () => bos(), appendChild() {}, addEventListener() {}, classList: { add() {}, remove() {}, toggle() {} } });
globalThis.document = { createElement: oge, body: oge(), documentElement: oge(), getElementById: () => null, querySelector: () => null }; globalThis.location = { search: '', href: 'http://localhost/' }; globalThis.window = globalThis; globalThis.addEventListener = () => {};
globalThis.localStorage = globalThis.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const T = await import('../ornek/lib/three.module.js'), { tasimaKur } = await import('../ornek/tasima.js'), { kamyonYukKur } = await import('../ornek/arac-kamyon-yuk.js');
let kotu = 0; const yaz = (ad, ok, ek = '') => { if (!ok) kotu++; console.log(ok ? 'tamam' : 'SORUN', ad, ek && `· ${ek}`); };

const TUR = { kamyonet: { agirlik: 1850, guc: 56, ilkIvme: 4.3 }, panelvan: { agirlik: 1900, guc: 52, ilkIvme: 4 }, kamyon: { agirlik: 7800, guc: 14, ilkIvme: 2 }, sedan: { agirlik: 1400, guc: 70, ilkIvme: 5 } };
function kur() {
  const s = { x: 0, z: 0, y: 0, yon: 0, hiz: 0, sonDarbe: 0, oz: {} }, araba = { tur: null, model: null, grup: new T.Group() }, sahne = new T.Scene(), bildirim = [], o = { para: 0 };
  const ev = (x, z) => ({ tur: 'ev', p: [[x - 4, z - 4], [x + 4, z - 4], [x + 4, z + 4], [x - 4, z + 4]] });
  const koyler = { koyler: [{ id: 'k1', ad: 'Deneme köyü', x: 3000, z: 0, binalar: Array.from({ length: 24 }, (_, i) => ev(3000 + i * 30, 0)) }], yolBul: (x) => ({ t: 0.5, d: 8, s: { ax: x - 10, az: -10, bx: x + 10, bz: -10 } }) };
  const ctx = { sahne, zemin: { y: () => 0, yuzeyY: () => 0 }, d: { surus: s, araba }, girdi: { tusuAldi: () => false }, koyler, kip: { aktifAd: 'arac' }, ekonomi: { kazan: (tl) => { o.para += tl; } } };
  // ornek.js aracUygula ile aynı sıra: grubun çocukları çıkar, yeni model girer, sürüş özellikleri baştan yazılır
  const uygula = (tur) => { for (const c of [...araba.grup.children]) araba.grup.remove(c); const grup = new T.Group(), y = tur === 'kamyon' ? kamyonYukKur({ grup, mobil: true }) : {}; araba.grup.add(grup); araba.tur = tur; araba.model = { grup, ...y }; Object.assign(s.oz, TUR[tur]); };
  const t = tasimaKur(ctx, { bildir: (y) => bildirim.push(y) }), don = (n, dt = 0.05) => { for (let i = 0; i < n; i++) t.guncelle(dt); }, git = (h) => { Object.assign(s, { x: h.x, z: h.z, hiz: 0 }); don(70); };
  const kasa = () => { if (araba.model.yukDurum) return araba.model.yukDurum()?.adet ?? 0; let n = 0; const M = new T.Matrix4(); araba.grup.traverse((m) => { if (m.isInstancedMesh) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); if (M.elements[5]) n++; } }); return n; }; // düşen parça sıfır ölçekle gizlenir
  return { s, araba, sahne, bildirim, o, t, don, git, uygula, kasa, al() { t.isAc(); don(2); t.teklifSec(0); return t.durum().is; } };
}
for (const tur of ['kamyonet', 'panelvan', 'kamyon']) {
  const k = kur(); k.uygula(tur); const is = k.al(); if (!is) { yaz(`${tur}: iş alındı`, false, JSON.stringify(k.t.durum())); continue; }
  k.git(is.ev.dur); const y = k.t.durum().is, N = is.say, kasada = k.kasa(); yaz(`${tur}: yüklendi`, y?.asama === 'teslim' && (tur === 'panelvan' ? kasada === 0 : kasada === N) && k.s.oz.agirlik > TUR[tur].agirlik, `${N} parça, ${y?.agirlik} kg`); if (tur === 'kamyon') yaz('kamyon en çok 54 parça alır', N <= 54, N);
  k.t.sarsinti(); const d = k.t.durum().is; yaz(`${tur}: bir parça düştü`, d.kalan === N - 1 && (tur === 'panelvan' || k.kasa() === N - 1) && d.agirlik < y.agirlik);
  // garajda rengi değişti: aynı tür, yeni model
  const a0 = d.agirlik; k.uygula(tur); k.don(2); const r = k.t.durum().is; yaz(`${tur}: yüklüyken boyanınca iş sürer, yük kasada`, r?.asama === 'teslim' && r.kalan === N - 1 && r.agirlik === a0 && (tur === 'panelvan' || k.kasa() === N - 1), r ? `${r.kalan}/${N}, ${r.agirlik} kg, kasada ${k.kasa()}` : k.bildirim.at(-1));
  if (r) { k.git(r.teslim); const oz = k.s.oz; yaz(`${tur}: teslimde ücret bir kez, araç eski ağırlığında`, !k.t.durum().is && k.o.para > 0 && k.o.para < is.ucret && oz.agirlik === TUR[tur].agirlik && oz.guc === TUR[tur].guc && k.kasa() === 0, `${k.o.para} ₺`); const p = k.o.para; k.don(200); yaz(`${tur}: ikinci ödeme yok`, k.o.para === p); }
}
{ const k = kur(); k.uygula('kamyonet'); const is = k.al(); k.uygula('kamyonet'); k.don(2); yaz('yüklemeden önce boyanınca iş sürer', k.t.durum().is?.asama === 'alis'); k.git(is.ev.dur); yaz('sonra yüklenir', k.t.durum().is?.asama === 'teslim'); k.uygula('sedan'); k.don(2); yaz('başka araca geçince iş biter, yük ve ağırlık kalmaz', !k.t.durum().is && k.o.para === 0 && k.s.oz.agirlik === TUR.sedan.agirlik && k.kasa() === 0, k.bildirim.at(-1)); }
{ const k = kur(); k.uygula('kamyon'); const is = k.al(); k.git(is.ev.dur); k.uygula('kamyonet'); k.don(2); yaz('kamyon yükü kamyonete geçmez', !k.t.durum().is && k.kasa() === 0 && k.s.oz.agirlik === TUR.kamyonet.agirlik); }
console.log(kotu ? `${kotu} SORUN` : 'sorun yok'); process.exit(kotu ? 1 : 0);
