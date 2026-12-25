// Gece farı ölçümü (tarayıcısız, ~10 sn): her aracın farının yola ve karşıdaki dik yüzeye düşen ışığı, önce ve sonra.
//   node araclar/far-olc.mjs [tur ...] [--uzun]     tur yazılmazsa garajdaki bütün araçlar
//   ESKI=<commit> node araclar/far-olc.mjs          "önce" sütunu o sürümden (varsayılan 0acf031: far düzeni değişmeden önceki)
// Işığı gerçek arac-isiklari.js kurar (sahte sayfa, gerçek SpotLight); şiddet three.js'in spot formülüyle hesaplanır, sis katılmaz.
// Denetler: yol 12, 25, 40 m'de ay ışığına göre yeterli mi; duvar ve karşıdaki araç patlıyor mu; karlı ve ıslak yüzey; aracın kendi
// gövdesi (kaput, kabin, gidon) aydınlanıyor mu; gündüz aynı mı; ışık sayısı ve yandığı an aynı mı (değişirse gölgelendiriciler
// yeniden derlenir, telefon donar).
import { registerHooks } from 'node:module'; import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
registerHooks({ resolve: (s, c, n) => (s === 'three' ? { url: new URL('../ornek/lib/three.module.js', import.meta.url).href, shortCircuit: true } : s.startsWith('three/addons/') ? { url: new URL('../ornek/lib/jsm/' + s.slice(13), import.meta.url).href, shortCircuit: true } : n(s, c)) });
const vekil = () => new Proxy(function () {}, { get: (h, k) => k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 10 : k === 'data' ? new Uint8ClampedArray(4) : vekil(), apply: () => vekil(), set: () => true, construct: () => vekil() });
const oge = () => ({ width: 1, height: 1, style: {}, children: [{ style: {} }, { style: {} }, { style: {} }], getContext: () => vekil(), addEventListener() {}, removeEventListener() {} });
globalThis.document = { createElement: oge, createElementNS: oge, addEventListener() {}, getElementById: () => null };
globalThis.requestAnimationFrame ??= () => 0; globalThis.Path2D ??= class {}; console.warn = () => {};
const KOK = path.join(import.meta.dirname, '..'), T = await import(new URL('../ornek/lib/three.module.js', import.meta.url).href);
const { aracModeliOlustur, ARAC_TURLERI } = await import('../ornek/araclar-modeller.js');
const arg = process.argv.slice(2), UZUN = arg.includes('--uzun'), sec = arg.filter((a) => !a.startsWith('--')), ESKI = process.env.ESKI || '0acf031';
const eskiMetin = execFileSync('git', ['show', `${ESKI}:ornek/arac-isiklari.js`], { cwd: KOK, encoding: 'utf8' });
const eskiM = await import('data:text/javascript;base64,' + Buffer.from(eskiMetin).toString('base64')), yeniM = await import('../ornek/arac-isiklari.js');
const araziMetin = fs.readFileSync(path.join(KOK, 'ornek/kipler/arazi.js'), 'utf8'), SPOT_4X4 = Function('return ' + araziMetin.match(/const SPOT = (\{[^}]*\})/)[1])();

const ctx = { girdi: { tus: new Set(), tusuAldi(k) { return this.tus.delete(k); }, basili: {} }, ses: {}, o: { zaman: { gece: 1 } } };
// ornek.js'teki iki spotun aynısı; kip: J'ye kaç kez basıldığı (0 oto, 1 kısa, 2 uzun, 3 kapalı)
function kur(M, a, { gece = 1, kip = 0, park = false } = {}) {
  const sahne = new T.Scene(), grup = new T.Group(); sahne.add(grup);
  const farlar = [-0.56, 0.56].map((x) => { const f = new T.SpotLight('#fff0c8', 0, 58, Math.PI / 4.8, 0.45, 1.3), h = new T.Object3D(); f.visible = false; h.position.set(x * 0.7, 0.2, 22); grup.add(f, h); f.target = h; return f; });
  const I = M.aracIsiklariKur(ctx, { farlar }); ctx.o.zaman.gece = gece;
  const cagri = { s: {}, model: { ...a.model, lambalar() {} }, grup, tur: a.tur === 'kesif' ? 'arazi' : a.tur, spot: a.spot };
  for (let i = 0; i < Math.max(1, kip); i++) { if (kip) ctx.girdi.tus.add('KeyJ'); I.surus(0.016, cagri); I.kare(); }
  if (park) { I.birak(cagri.model); I.kare(); }
  let isik = 0; sahne.traverse((n) => { if (n.isLight) isik++; });
  sahne.updateMatrixWorld(true); return { farlar, isik, grup };
}
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const P = new T.Vector3(), Y = new T.Vector3(), E = new T.Vector3();
// noktaya düşen ışık (iki farın toplamı); n: yüzeyin normali
function isik(farlar, x, y, z, n) {
  let t = 0;
  for (const f of farlar) {
    if (!f.visible) continue;
    P.set(x, y, z).sub(f.position); const d = P.length(); P.divideScalar(d); E.copy(f.target.position).sub(f.position).normalize();
    const kon = ss(Math.cos(f.angle), Math.cos(f.angle * (1 - f.penumbra)), P.dot(E)); if (kon <= 0) continue;
    let s = 1 / Math.max(d ** f.decay, 0.01); if (f.distance > 0) s *= Math.min(1, Math.max(0, 1 - (d / f.distance) ** 4)) ** 2;
    t += f.intensity * kon * s * Math.max(0, -P.dot(n));
  }
  return t;
}
const YOL = new T.Vector3(0, 1, 0), DIK = new T.Vector3(0, 0, -1), uc = (farlar) => Math.max(...farlar.map((f) => f.position.z));
const yol = (farlar, m) => isik(farlar, 0, 0, uc(farlar) + m, YOL), dik = (farlar, m) => isik(farlar, 0, 1, uc(farlar) + m, DIK);
const imza = (farlar) => JSON.stringify(farlar.map((f) => [f.visible, f.intensity, f.decay, f.distance, f.angle, f.penumbra, ...f.position.toArray(), ...f.target.position.toArray(), f.castShadow]));

let hata = 0; const yaz = (ok, ad, ek = '') => { if (!ok) hata++; console.log(`${ok ? 'tamam' : 'HATA '} ${ad}${ek ? '  ' + ek : ''}`); }, s2 = (v) => (v >= 10 ? v.toFixed(1) : v >= 0.1 ? v.toFixed(2) : v.toFixed(3)).padStart(6);
const turler = sec.length ? sec : [...new Set(ARAC_TURLERI.map((a) => a.tur))], araclar = [];
for (const tur of turler) { const m = aracModeliOlustur(tur, { mobil: true }); araclar.push({ tur, govde: m.grup, model: { farNoktalari: m.farNoktalari, surusAyar: m.surusAyar, spot: m.spot }, spot: tur === 'kesif' ? SPOT_4X4 : m.spot ?? null }); }

const KIP = UZUN ? 2 : 0, YER = [5, 12, 25, 40], DIKY = [3, 6, 12, 25];
const AY = 0.68 * 0.48; // açık gecede ay ışığının yola düşeni (hava.js: 3,4 × 0,2; zaman.js: yön y ≈ 0,48)
console.log(`${UZUN ? 'UZUN' : 'KISA'} FAR, saat 22, iki farın toplamı; ay ışığı yolda ${AY.toFixed(2)}; dik: 1 m yükseklikte`);
console.log(`${''.padEnd(11)}| yol  ${YER.map((m) => (m + ' m').padStart(15)).join('')} | dik  ${DIKY.map((m) => (m + ' m').padStart(15)).join('')}`);
const sonuc = [];
for (const a of araclar) {
  const e = kur(eskiM, a, { kip: KIP }), y = kur(yeniM, a, { kip: KIP }), r = { a, e, y, ye: YER.map((m) => yol(e.farlar, m)), yy: YER.map((m) => yol(y.farlar, m)), de: DIKY.map((m) => dik(e.farlar, m)), dy: DIKY.map((m) => dik(y.farlar, m)) };
  sonuc.push(r);
  console.log(`${a.tur.padEnd(11)}|      ${r.ye.map((v, i) => `${s2(v)} →${s2(r.yy[i])}`).join(' ')} |      ${r.de.map((v, i) => `${s2(v)} →${s2(r.dy[i])}`).join(' ')}`);
}
{ // ekrandaki tahmini renk: koyu asfalt (yansıtma 0,14), ay + far, pozlama 0,86, three.js Neutral ton eşlemesi (25 Aralık kareleriyle kıyaslandı: karanlıkta tutuyor, parlak yerde gerçeğinden 5–15 birim açık gösteriyor)
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), renk = (h) => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255)), FAR = renk('#fff0c8'), GOK = renk('#9fb6e8');
  const ekran = (e) => { const c = FAR.map((f, i) => 0.14 / Math.PI * 0.86 * (e * f + (AY * 1.3 + 0.05) * GOK[i])), x = Math.min(...c), o = x < 0.08 ? x - 6.25 * x * x : 0.04; return c.map((v) => { v = Math.max(0, v - o); return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); }).join(','); };
  const r = sonuc.find((q) => !q.a.spot) ?? sonuc[0]; console.log(`\nekranda yolun tahmini rengi (${r.a.tur}; far yokken ${ekran(0)}): ${[5, 8, 12, 18, 25, 30].map((m) => `${m} m ${ekran(yol(r.e.farlar, m))} → ${ekran(yol(r.y.farlar, m))}`).join(' · ')}`);
}
console.log('');
// 4x4 kendi ayarında; sınır: kamyonun değişmeden önceki farı (ESKI)
const beyaz = (farlar) => { let son = 0; for (let m = 0.2; m < 40; m += 0.1) if ((yol(farlar, m) + AY) * 0.85 / Math.PI * 0.72 >= 0.76) son = m; return son; }; // karlı yolda (yansıtma 0,85, pozlama 0,86 × 0,84) beyaza sıkışan lekenin ucu
const kasaba = sonuc.filter((r) => !r.a.spot?.led), agir = (() => { const m = aracModeliOlustur('kamyon', { mobil: true }), y = kur(eskiM, { tur: 'kamyon', model: m, spot: m.spot }, { kip: KIP }); return { farlar: y.farlar, dy: DIKY.map((q) => dik(y.farlar, q)), beyaz: beyaz(y.farlar) }; })();
const uc2 = (L, f, yon) => L.reduce((s, r) => { const v = f(r); return yon * v > yon * s[0] ? [v, r.a.tur] : s; }, [-yon * Infinity, '']), enAz = (f, L = kasaba) => uc2(L, f, -1), enCok = (f, L = kasaba) => uc2(L, f, 1);
{
  const y = [1, 2, 3].map((i) => enAz((r) => r.yy[i] / AY, sonuc));
  yaz(y[0][0] >= 1.5 && y[1][0] >= 0.5 && y[2][0] >= 0.1, 'yol ay ışığına göre: 12 m ≥ 1,5 · 25 m ≥ 0,5 · 40 m ≥ 0,1 (4x4 dahil)', y.map((q) => `${q[0].toFixed(2)} (${q[1]})`).join(' · '));
}
if (kasaba.length) {
  const yan = enAz((r) => Math.min(...[8, 12, 18].map((m) => isik(r.y.farlar, 3.5, 0, uc(r.y.farlar) + m, YOL) / yol(r.y.farlar, m)))); yaz(yan[0] >= 0.4, 'huzme yolun iki yanına da yetiyor (3,5 m yan / orta; 8–18 m)', `en az ${yan[0].toFixed(2)} (${yan[1]})`);
  const dk = enCok((r) => Math.max(...DIKY.map((m, i) => r.dy[i] / agir.dy[i]))); yaz(dk[0] <= 1.05, 'dik yüzey (1 m yükseklik; 3, 6, 12, 25 m) kamyonun eski farını geçmiyor', `en çok ${dk[0].toFixed(2)} katı (${dk[1]})`);
  const d5 = enCok((r) => Math.max(...[3, 6, 12, 25].map((m) => isik(r.y.farlar, 0, 0.5, uc(r.y.farlar) + m, DIK)))), d12 = enCok((r) => isik(r.y.farlar, 0, 0.5, uc(r.y.farlar) + 12, DIK)); console.log(`      not: tampon hizası (0,5 m) en çok ${d5[0].toFixed(2)}, 12 m'de ${d12[0].toFixed(2)} (kamyon eski ${isik(agir.farlar, 0, 0.5, uc(agir.farlar) + 12, DIK).toFixed(2)})`);
  const kar = enCok((r) => beyaz(r.y.farlar)), karE = enCok((r) => beyaz(r.e.farlar)); yaz(kar[0] <= agir.beyaz, 'karlı yolda bembeyaz leke kamyonun eskisinden uzun değil', `${karE[0].toFixed(1)} m → ${kar[0].toFixed(1)} m (${kar[1]}), sınır ${agir.beyaz.toFixed(1)} m`);
}
if (kasaba.length) { // ıslak yüzeyde parlama (GGX, F0 0,04): yakın kamera (3,1 m yukarıda, 8,6 m geride) ve kabin gözü; pürüz 0,05 su birikintisi, 0,2 ıslak boya, 0,35 ıslak asfalt
  const H = new T.Vector3(), L = new T.Vector3(), G = new T.Vector3(), parla = (farlar, x, y, z, n, goz, r) => {
    let t = 0; const a2 = r ** 4;
    for (const f of farlar) {
      L.copy(f.position).sub(P.set(x, y, z)).normalize(); G.copy(goz).sub(P).normalize(); H.copy(L).add(G).normalize(); const nl = Math.max(0, L.dot(n)), nv = Math.max(0, G.dot(n)), nh = Math.max(0, H.dot(n)); if (!nl || !nv) continue;
      const D = a2 / Math.PI / (nh * nh * (a2 - 1) + 1) ** 2, V = 0.5 / (nl * Math.sqrt(a2 + (1 - a2) * nv * nv) + nv * Math.sqrt(a2 + (1 - a2) * nl * nl)), Fr = 0.04 + 0.96 * 2 ** ((-5.55473 * G.dot(H) - 6.98316) * G.dot(H)); t += isik([f], x, y, z, n) * D * V * Fr;
    }
    return t * 0.72;
  };
  const GOZ = [new T.Vector3(0, 3.1, -8.6), new T.Vector3(0.35, 1.2, 0.2)], tara = (farlar, dikMi) => { let m = 0; for (const g of GOZ) for (const r of [0.05, 0.2, 0.35]) for (const d of [2, 3, 5, 8, 12, 18, 25]) for (const x of [0, 2, 4]) for (const yy of dikMi ? [0.3, 0.6, 1, 1.5, 2.2] : [0]) m = Math.max(m, parla(farlar, x, yy, uc(farlar) + d, dikMi ? DIK : YOL, g, r)); return m; };
  const yE = enCok((r) => tara(r.e.farlar, false)), yY = enCok((r) => tara(r.y.farlar, false)), dE = enCok((r) => tara(r.e.farlar, true)), dY = enCok((r) => tara(r.y.farlar, true));
  yaz(yY[0] < 0.2, 'ıslak yolda ayna parlaması yok', `${yE[0].toFixed(3)} → ${yY[0].toFixed(3)} (${yY[1]}), sınır 0,2`); yaz(dY[0] <= dE[0], 'ıslak duvar ve araç arkasındaki parlama artmadı', `en çok ${dE[0].toFixed(1)} (${dE[1]}) → ${dY[0].toFixed(1)} (${dY[1]})`);
}
{ // aracın kendi köşeleri (kaput, cam, kabin, gidon, sürücü): normaliyle birlikte üstüne düşen ışık
  const v = new T.Vector3(), n = new T.Vector3(), q = new T.Matrix4(), NM = new T.Matrix3(), kotu = []; let say = 0; const isikli = [];
  for (const r of sonuc) {
    if (r.a.spot?.led || !r.a.govde) continue; r.a.govde.updateMatrixWorld(true); let e = 0, y = 0, yer = '';
    r.a.govde.traverse((o) => {
      const p = o.isMesh && o.geometry?.attributes?.position, N = o.geometry?.attributes?.normal; if (!p || !N) return;
      for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) { q.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, q); q.premultiply(o.matrixWorld); } NM.getNormalMatrix(q);
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(q); n.fromBufferAttribute(N, i).applyMatrix3(NM).normalize(); say++; const { x, y: Y0, z } = v; if (!Number.isFinite(x + Y0 + z)) continue; e = Math.max(e, isik(r.e.farlar, x, Y0, z, n)); const w = isik(r.y.farlar, x, Y0, z, n); if (w > y) { y = w; yer = `${o.name || o.parent?.name || 'adsız'} (${x.toFixed(2)}, ${Y0.toFixed(2)}, ${z.toFixed(2)})`; } } }
    });
    if (y > 0.35) isikli.push(`${r.a.tur} ${e.toFixed(1)} → ${y.toFixed(1)} ${yer}`); if (y > 0.35 && y > e) kotu.push(`${r.a.tur}: ${e.toFixed(1)} → ${y.toFixed(1)} ${yer}`);
  }
  yaz(!kotu.length, 'aracın kendisi (kaput, kabin, gidon) eskisinden çok aydınlanmıyor', kotu.length ? kotu.join(' | ') : `${say} köşe; ışık alan: ${isikli.join(' | ') || 'yok'}`);
}
{ // gündüz (gece = 0): her far kipinde birebir aynı; alacakaranlık boyunca ışığın yanıp söndüğü an ve ışık sayısı aynı
  const fark = [], yanma = [], ara = []; let say = new Set();
  for (const a of araclar) for (const kip of [0, 1, 2, 3]) for (const park of [false, true]) {
    if (imza(kur(eskiM, a, { gece: 0, kip, park }).farlar) !== imza(kur(yeniM, a, { gece: 0, kip, park }).farlar)) fark.push(`${a.tur} kip ${kip}${park ? ' park' : ''}`);
    for (let g = 0; g <= 1.001; g += 0.05) { const e = kur(eskiM, a, { gece: g, kip, park }), y = kur(yeniM, a, { gece: g, kip, park }); say.add(e.isik + '/' + y.isik); if (e.farlar.some((f, i) => f.visible !== y.farlar[i].visible || y.farlar[i].castShadow)) yanma.push(`${a.tur} gece ${g.toFixed(2)}`);
      if (y.farlar[0].visible && g < 0.2 && !a.spot?.led) for (const m of DIKY) { const v = dik(y.farlar, m), s = Math.max(dik(e.farlar, m), agir.dy[DIKY.indexOf(m)]); if (v > Math.max(s * 1.05, 3.4)) ara.push(`${a.tur} gece ${g.toFixed(2)} ${m} m: ${v.toFixed(2)} / ${s.toFixed(2)}`); } }
  }
  yaz(!fark.length, 'gündüz birebir aynı (oto, kısa, uzun, kapalı; sürerken ve park)', fark.slice(0, 6).join(', '));
  yaz(say.size === 1 && say.has('2/2'), 'ışık sayısı aynı', [...say].join(' ')); yaz(!yanma.length, 'farın yandığı ve söndüğü an aynı, gölge atmıyor', yanma.slice(0, 6).join(', '));
  yaz(!ara.length, 'alacakaranlıkta (elle yakılan far) geçişte patlama yok: iki uçtan parlaksa beyaz boya sınırının (3,4) altında', ara.slice(0, 4).join(', '));
}
{ const ayri = sonuc.filter((r) => r.a.spot?.led && imza(r.e.farlar) !== imza(r.y.farlar)).map((r) => r.a.tur); yaz(!ayri.length, '4x4 sürerken aynı', ayri.join(', ')); }
console.log(hata ? `\n${hata} HATA` : '\nhepsi tamam'); process.exit(hata ? 1 : 0);
