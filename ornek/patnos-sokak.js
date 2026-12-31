// Patnos'un sokak adları ve zemini: 2023-2024 sokak kayıtlarında görülen hâl (veri: patnos-sokak-veri.js). patnos-guncel.js yapiGuncelle'nin sonunda çağırır.
// parke: gri kilit parke, stabilize: çakıllı düz yol (yol-malzeme.js YOL_TUR), toprak: çiğnenmiş toprak. Kaydı olmayan sokağa dokunulmaz.
// asfalt: haritada toprak yazan ama kayıtta asfalt görünen sokak. Zemini yol boyunca değişen sokak, değiştiği yerden bölünür.
import { YOL_TUR } from './yol-malzeme.js';
import { SOKAK } from './patnos-sokak-veri.js';

// iki kollu caddelerde kolun eni: haritada 8 m yazıyor, kolların arası ise 7-8 m; üst üste binip tek geniş asfalt oluyordu. Bu enle ortada, kayıtlarda ve uyduda görülen dar otlu refüje yer kalır (refüjü dar-refuj.js çizer)
//   [bir ucu x, z, öbür ucu x, z, en]: Cumhuriyet Caddesi, Kara Toklu Caddesi (haritada Patnos - Hamur yolu), Kanuni Caddesi
const KOL = [[201, 15, 292, -599, 6], [271, -601, 201, 15, 6], [118, -2329, 271, -601, 6.3], [292, -599, 118, -2329, 6.3], [1794, -381, 589, 19, 6.6], [526, 41, 1832, -376, 6.6]];
// Cumhuriyet Caddesi'nin ortası: haritada iki kol 4,3-6,5 m aralıkla çizilmiş, uyduda aralık 7 m. Ortak köşeler iki yana açılır: [x, z, kayma x, kayma z]; aynı köşeye bağlanan ara sokak da birlikte gider
const AC = [[273.5, -408.9, 2.1, 0.25], [269.3, -409.6, -0.7, -0.1], [250.9, -280.5, -0.3, -0.05], [240.5, -205.7, -0.35, -0.05], [248.1, -213.8, 0.35, 0.05], [246.7, -202.9, 0.3, 0.05]];
const TUR = { parke: YOL_TUR.parke, stabilize: YOL_TUR.duzStabilize };
// yolu (x, z) noktasında ikiye ayırır: başı y'de kalır, kalanı döner (tutak-sokak.js'teki yöntem). ton: 25 m'ye bir harf
function bol(y, x, z) {
  const p = y.p; let en = Infinity, i = 0, q = null, s = 0, yer = 0;
  for (let k = 2; k < p.length; k += 2) { const dx = p[k] - p[k - 2], dz = p[k + 1] - p[k - 1], l = Math.hypot(dx, dz) || 1e-6, t = Math.max(0, Math.min(1, ((x - p[k - 2]) * dx + (z - p[k - 1]) * dz) / l / l)), u = Math.hypot(p[k - 2] + dx * t - x, p[k - 1] + dz * t - z); if (u < en) { en = u; i = k; q = [p[k - 2] + dx * t, p[k - 1] + dz * t].map((v) => Math.round(v * 100) / 100); yer = s + l * t; } s += l; }
  if (en > 12) return null; for (const k of [i - 2, i]) if (Math.hypot(p[k] - q[0], p[k + 1] - q[1]) < 1.5) { q = [p[k], p[k + 1]]; i = k; break; }
  const bas = p.slice(0, i), son = p.slice(i); if (Math.hypot(bas.at(-2) - q[0], bas.at(-1) - q[1]) > 0.01) bas.push(...q); if (Math.hypot(son[0] - q[0], son[1] - q[1]) > 0.01) son.unshift(...q);
  if (bas.length < 4 || son.length < 4) return null; const e = { ...y, p: son }; if (y.ton) { const n = Math.max(1, Math.min(y.ton.length - 1, Math.round(yer / 25))); e.ton = y.ton.slice(n) || y.ton.slice(-1); y.ton = y.ton.slice(0, n); }
  y.p = bas; return e;
}
// toprak: uydu tonu yalnız haritada asfalt yazan yollarda ölçülmüş (yol-ton.json); toprağa çevrilen sokakta kalırsa yol asfalt gibi koyu görünür. Silinir, öbür toprak yolların rengini alır
function boya(y, zemin, S) {
  if (!zemin) return; S.zemin++; if (zemin === 'asfalt') { y.s = 'sokak'; return; } if (zemin !== 'toprak') { y.yt = TUR[zemin]; return; }
  y.s = 'toprak'; delete y.ton;
}
export function sokakGuncelle(sehir) {
  const S = { ad: 0, zemin: 0, bolunen: 0, yok: [] }, uc = (p, a, b, c, d) => Math.hypot(p[0] - a, p[1] - b) < 2.5 && Math.hypot(p.at(-2) - c, p.at(-1) - d) < 2.5;
  for (const [a, b, c, d, en] of KOL) { const y = sehir.yollar.find(({ p, g }) => g > 7 && p?.length >= 4 && uc(p, a, b, c, d)); if (y) y.g = en; else S.yok.push('kol ' + [a, b, c, d].join(',')); }
  for (const [x, z, dx, dz] of AC) { let n = 0; for (const { p } of sehir.yollar) for (let i = 0; i < (p?.length ?? 0); i += 2) if (Math.abs(p[i] - x) < 0.06 && Math.abs(p[i + 1] - z) < 0.06) { p[i] = +(p[i] + dx).toFixed(2); p[i + 1] = +(p[i + 1] + dz).toFixed(2); n++; } if (!n) S.yok.push(`köşe ${x},${z}`); }
  for (const [[a, b, c, d], ad, zemin, ...kes] of SOKAK) {
    const y = sehir.yollar.find(({ p }) => p?.length >= 4 && (uc(p, a, b, c, d) || uc(p, c, d, a, b))); if (!y) { S.yok.push([a, b, c, d].join(',')); continue; }
    if (ad && !y.ad) { y.ad = ad; S.ad++; }
    const Z = [zemin, ...kes.map((q) => q[2])], N = kes.map((q) => [q[0], q[1]]); if (N.length && !uc(y.p, a, b, c, d)) { Z.reverse(); N.reverse(); } // yol verisi ters çizilmişse parçalar da ters gelir
    let t = y; N.forEach((n, i) => { const e = bol(t, ...n); if (!e) { S.yok.push('bölünemedi ' + n.join(',')); return; } boya(t, Z[i], S); S.bolunen++; sehir.yollar.push(e); t = e; }); boya(t, Z.at(-1), S);
  }
  return S;
}
