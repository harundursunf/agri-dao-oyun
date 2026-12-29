// Doğubayazıt çevre yolunun yol verisi (saf hesap; Node'da da çalışır). cevre-yolu.js ilçe yapılarının en başında çağırır: sehir.yollar düzelir, eksik kavşaklar kurulur.
// Ölçüler uydu görüntüsünden gözle okundu (±0,5 m; yalnız bakıldı): göbeğin yarıçapı r0, dönel yolun dış kenarı r1, refüj burunlarının iki ucu.
//   y.halka: dönel yol (yolbul.js iki şeridi göbeğe yakın dizer, trafik.js hızlandırmaz) · y.kay: [sol, sağ] o yanda kaplama bu kadar daha sürüyor sayılır (tozlu kenar çizgisi asfaltın ortasına düşmez)
import { YOL_TUR } from './yol-malzeme.js';

const DON = Math.PI * 2, r2 = (v) => Math.round(v * 100) / 100;
// göbekler. c: orta, r0: göbek (bordürün dışı), r1: dönel yolun dış kenarı, ton: kaplamanın rengi (yol-malzeme.js tonRenk), ot ve par: adanın zemini (ot payı 0–1, parlaklık; uydudan)
export const GOBEK = [
  { ad: 'igdir', c: [-5427.5, -3842.8], r0: 12.2, r1: 28, ton: 's', ot: 0.35, par: 11 },
  { ad: 'bati', c: [-7381.1, -2502.9], r0: 16.4, r1: 31.5, ton: 'r', ot: 0.85, par: 8 },
  { ad: 'dogu', c: [-896.1, -4189.6], r0: 12.15, r1: 27.3, ton: 's', ot: 0.2, par: 11 },
  { ad: 'orta', c: [-2560.25, -4133.4], r0: 12.1, r1: 26.2, ton: 'q', ot: 0.32, par: 11 }, // haritada yoktu
  { ad: 'orta2', c: [-6390.3, -3228.3], r0: 8.3, r1: 24.05, ton: 'r', ot: 0.85, par: 8 }, // haritada yoktu
];
// Iğdır yolundaki yuvarlak dönüş adası (haritada iki ara yol; göbek değil): koyu parke, açık bordür
export const ADACIK = [{ c: [-6081.7, -6673.8], r: 9, tas: 1, ot: 0, par: 8 }];
// refüjlerin kavşağa bakan burunları: [göbek, x, z, x, z] (iki köşe; aradaki çizgi göbeğe bakan bordürdür)
export const BURUN = [
  ['igdir', -5457.5, -3842.5, -5449.6, -3823.1], ['igdir', -5406.9, -3860, -5397.3, -3843.2], ['igdir', -5439.1, -3870, -5428.7, -3869.4], ['igdir', -5427, -3814, -5416, -3818.2],
  ['bati', -7415.3, -2502.9, -7402.1, -2478.6], ['bati', -7359.3, -2527.1, -7347.1, -2502.9], ['bati', -7364.3, -2481, -7361.5, -2475.5],
  ['dogu', -923.6, -4199.4, -923.6, -4176.3], ['dogu', -869.1, -4201.9, -869.1, -4179.3], ['dogu', -905, -4161.5, -893, -4161.5],
  ['orta', -2586.5, -4143.3, -2586.5, -4120.1], ['orta', -2534.4, -4146.1, -2534.4, -4123.6],
  ['orta2', -6373.3, -3249.2, -6364.2, -3239.2], ['orta2', -6415.3, -3218, -6405.8, -3206.7],
];
// kavşak köşelerinde kaplamanın sağa dönen kolun dışına taşan yeri: [ton, en, dış kenarın noktaları (sağa dönüş yönünde)…]
const KOSE = [
  ['s', 5, -5456, -3803.3, -5450, -3804.8, -5444.4, -3805.8, -5441, -3803.5, -5438.5, -3798.5, -5436, -3790], ['s', 6, -5403.3, -3795, -5403.8, -3805, -5403, -3812, -5400, -3817.5, -5394, -3822, -5384, -3827.5],
  ['t', 8, -5392, -3884, -5401, -3881, -5409, -3879, -5414, -3880.5, -5418, -3886, -5423, -3896, -5428, -3908], ['s', 7, -5452.5, -3880, -5453.2, -3870, -5456, -3864, -5462, -3859.5, -5467, -3857],
  ['s', 7, -935, -4166, -924, -4163, -917.5, -4157, -915.5, -4149, -917, -4141, -922, -4136.5], ['s', 6, -903, -4132.5, -893, -4142, -886, -4152.5, -881.5, -4158, -877, -4161, -868, -4164.5],
  ['s', 5, -2577, -4109.5, -2571, -4108.5, -2567.5, -4103, -2566.5, -4095], ['s', 5, -2553.5, -4098, -2553, -4104, -2549, -4108.5, -2542, -4110.5],
  ['t', 6, -6392, -3250.5, -6400, -3251, -6406, -3252.5, -6411.5, -3258, -6417, -3266], ['t', 6, -6425, -3254, -6421, -3246.5, -6420, -3240.5, -6423, -3235.5, -6430, -3229.5],
];
// Iğdır yolunun kavşağa inen kolu 110 m önce genişler (üçüncü şerit): refüjün o yandaki kenarı
export const IGDIR_KENAR = [-5461.5, -3983.3, -5454.8, -3954, -5450.3, -3934.5, -5446, -3915, -5444.2, -3905.2, -5442.3, -3895.3, -5440.4, -3883.4, -5439.1, -3870, -5438.4, -3862];
// kullanılan yollar: iki ucu (haritadaki hâliyle; sıra numarası değişebilir)
const YOL = {
  y23: [-5444.8, -3852.4, -6305.71, -3308.76], y25: [-6292.12, -3290.68, -5932.44, -3564.47], y454: [-5932.44, -3564.47, -5433.6, -3824.4], y646: [-6281.87, -3326.97, -6879.98, -2855.38], y669: [-6875.87, -2838.85, -6292.12, -3290.68],
  y670: [-6896.59, -2842.41, -7381.8, -2526.6], y647: [-7362.3, -2489.5, -6891.04, -2827.09], y747: [-912.8, -4207.9, -5405.1, -3869.4], y748: [-5400.7, -3834.7, -912.5, -4167.5], y423: [-5405.1, -3869.4, -5419, -3861.1], y424: [-5415.5, -3827.2, -5400.7, -3834.7],
  h459: [-5415.5, -3827.2, -5419, -3861.1], h460: [-5433.6, -3824.4, -5415.5, -3827.2], h461: [-5444.8, -3852.4, -5433.6, -3824.4], h462: [-5419, -3861.1, -5444.8, -3852.4], h680: [-7368.1, -2482.6, -7368.1, -2482.6], h1187: [-888, -4162.1, -888, -4162.1],
  y609: [-7403.6, -2517.2, -8746.4, -2332.3], y610: [-8726.2, -2314.8, -7382.5, -2477], y1250: [-620.9, -4204.6, -879.7, -4209.7], y1251: [-873.9, -4171.5, -620.5, -4192.7], y1283: [-620.5, -4192.7], y1284: [-1e9, 0, -620.9, -4204.6],
  a651: [-6314.4, -2714.4, -7363.2, -2488], a696: [-6192.7, -2742.8, -6314.4, -2714.4], a55: [-5832.4, -2818.4, -6192.7, -2742.8], a69: [-5389.2, -2902, -5822.6, -2820.8], a178: [-5248.7, -2975.9, -5367.4, -2905.9], i441: [-5374.8, -3617.7, -5415.5, -3827.2], i165: [-5195.3, -2979.2, -5374.8, -3617.7], i440: [-5433.6, -3824.4, -5384.6, -3614.6], i464: [-5384.6, -3614.6, -5255.6, -3063.2], i135: [-5255.6, -3063.2, -5248.7, -2975.9],
  a26: [-6264.9, -2714.1, -5828, -2807], a71: [-5818.8, -2809.1, -5382.9, -2892.8], a183: [-5369.8, -2895.4, -5244.8, -2925.5], a671: [-7374.5, -2478.8, -6264.9, -2714.1], a80: [-5822.6, -2820.8, -5832.4, -2818.4], a81: [-5828, -2807, -5818.8, -2809.1], a181: [-5367.4, -2905.9, -5389.2, -2902], a184: [-5382.9, -2892.8, -5369.8, -2895.4],
  y1179: [-2557.42, -4150.49], y726: [-6382.09, -3216.5], y1198: [-910.9, -4131, -888, -4162.1], y1199: [-905.1, -4163.1, -910.9, -4131],
};
// haritada refüjü boydan boya geçen, uyduda refüjün kesintisiz olduğu ara yollar: karşı koldaki ucu (yol kendi yanındaki kolda biter, oradan yalnız sağa çıkılır)
const KESIK = [[-6176.8, -3385.1], [-6112, -3435.9], [-6046.2, -3485.1], [-5970.7, -3538.6], [-1426.3, -4162.6], [-6011.1, -6339.9], [-5800.2, -5439.3], [-5780.2, -5330.6], [-5681, -4900.3], [-5521.7, -4222.8], [-5510.8, -4176.1]];

const yakin = (a, b, c, d, r = 0.6) => { const x = a - c, z = b - d; return x < r && x > -r && x * x + z * z < r * r; };
export const boyu = (p) => { let L = 0; for (let i = 2; i < p.length; i += 2) L += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return L; };
// (x, z)'nin yol üstündeki izi: { s: başından uzaklık, d: yana uzaklık, x, z, tx, tz }
export function yolIzi(p, x, z) {
  let en = Infinity, s = 0, eI = 0, eT = 0, eS = 0;
  for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], dx = p[i] - ax, dz = p[i + 1] - az, L2 = dx * dx + dz * dz; if (L2 < 1e-12) continue; let t = ((x - ax) * dx + (z - az) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = ax + dx * t - x, ez = az + dz * t - z, d = ex * ex + ez * ez, L = Math.sqrt(L2); if (d < en) { en = d; eI = i; eT = t; eS = s + t * L; } s += L; }
  if (!eI) return null; const ax = p[eI - 2], az = p[eI - 1], dx = p[eI] - ax, dz = p[eI + 1] - az, L = Math.sqrt(dx * dx + dz * dz); return { s: eS, d: Math.sqrt(en), x: ax + dx * eT, z: az + dz * eT, tx: dx / L, tz: dz / L };
}
// yolun orta çizgisi c'ye r'den yakın mı (yalnız kutuya bakar; ucuz ön eleme)
const kutuda = (p, c, r) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < p.length; i += 2) { const x = p[i], z = p[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return x0 < c[0] + r && x1 > c[0] - r && z0 < c[1] + r && z1 > c[1] - r; };

// çizgiyi gidişin sağına d metre kaydırır
const yanaAl = (p, d) => { const o = []; for (let i = 0; i < p.length; i += 2) { const a = Math.max(0, i - 2), b = Math.min(p.length - 2, i + 2), tx = p[b] - p[a], tz = p[b + 1] - p[a + 1], L = Math.hypot(tx, tz); o.push(r2(p[i] - (tz / L) * d), r2(p[i + 1] + (tx / L) * d)); } return o; };
// yolu başından s metre ötede ikiye böler (yakında köşesi varsa orada); ikinci parça listenin sonuna girer ve döner
function bol(yollar, y, s) {
  const p = y.p; let t = 0;
  for (let i = 2; i < p.length; i += 2) {
    const L = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); if (s > t + L && i < p.length - 2) { t += L; continue; }
    let k = i, sk = t + L; if (s - t < 1.5 && i > 2) { k = i - 2; sk = t; } else if (t + L - s > 1.5 || i === p.length - 2) { const u = (s - t) / L; p.splice(i, 0, r2(p[i - 2] + (p[i] - p[i - 2]) * u), r2(p[i - 1] + (p[i + 1] - p[i - 1]) * u)); sk = s; }
    const y2 = { ...y, p: p.slice(k) }; y.p = p.slice(0, k + 2); if (y.ton) y2.ton = y.ton.slice(Math.min(y.ton.length - 1, Math.max(0, Math.round(sk / 25 - 0.5)))); yollar.push(y2); return y2;
  }
  return null;
}
// (x, z)'den (nx, nz) yönünde yollara bakan ışın karşı yönde akan kolun yakın kenarına kaç metrede değer (yoksa null)
export function kolAra(kollar, x, z, tx, tz, enCok = 34) { const nx = tz, nz = -tx; let en = null; for (const q of kollar) { const p = q.p; for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2] - x, az = p[i - 1] - z, bx = p[i] - x, bz = p[i + 1] - z, sa = ax * tx + az * tz, sb = bx * tx + bz * tz; if ((sa > 0) === (sb > 0) || sb > sa) continue; const t = sa / (sa - sb), d = (ax + (bx - ax) * t) * nx + (az + (bz - az) * t) * nz; if (d < 0 || d > enCok + q.g / 2) continue; const L = Math.hypot(bx - ax, bz - az), k = d - (q.g / 2) / Math.max(0.5, (sa - sb) / L); if (!en || k < en.d) en = { d: k, y: q }; } } return en; }
const kAd = (x, z) => (Math.round(x * 5) + 131072) * 262144 + Math.round(z * 5) + 131072; // ortak köşe anahtarı (20 cm)
// haritada iki kol birbirine fazla sokulmuş: A kolu (karşısı L) sağına kayar, arada en az enAz metre refüj kalır; ucu ve köşesi ortak yollar da birlikte.
// enCok verilirse fazla açık yerde sola kayar (fazlanın payı kadarı; kavşağa doğru 7 m'den çok açılan yere dokunmaz)
function ayir(kose, A, L, enAz, enCok = 0, pay = 1) {
  const p = A.p, N = []; for (let i = 0; i < p.length; i += 2) { if (i) { const n = Math.ceil(Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) / 40); for (let k = 1; k < n; k++) N.push([p[i - 2] + ((p[i] - p[i - 2]) * k) / n, p[i - 1] + ((p[i + 1] - p[i - 1]) * k) / n, 0]); } N.push([p[i], p[i + 1], 1]); }
  const T = N.map((_, i) => { const a = N[Math.max(0, i - 1)], b = N[Math.min(N.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const F = N.map(() => 0), D = N.map((q, i) => { const k = kolAra(L, q[0], q[1], ...T[i]); if (!k) return 0; const G = k.d - A.g / 2; if (enCok && G > enCok) F[i] = (enCok - G) * pay * Math.max(0, Math.min(1, (7 - G) / 1.5)); return Math.max(0, enAz - G); }), E = D.map((_, i) => { let e = 0; for (let j = 0; j < D.length; j++) if (D[j]) e = Math.max(e, D[j] * (1 - Math.max(0, Math.hypot(N[j][0] - N[i][0], N[j][1] - N[i][1]) - 45) / 90)); return e || F[i]; }); if (!E.some((e) => Math.abs(e) > 0.05)) return 0;
  const S = E.map((_, i) => (E[Math.max(0, i - 1)] + 2 * E[i] + E[Math.min(E.length - 1, i + 1)]) / 4), o = [];
  N.forEach((q, i) => { const x = r2(q[0] - T[i][1] * S[i]), z = r2(q[1] + T[i][0] * S[i]); if (q[2] && Math.abs(S[i]) > 0.004) { const l = kose.get(kAd(q[0], q[1])); if (l) { for (const y of l) if (y !== A) for (let k = 0; k < y.p.length; k += 2) if (yakin(y.p[k], y.p[k + 1], q[0], q[1], 0.05)) { y.p[k] = x; y.p[k + 1] = z; } kose.set(kAd(x, z), l); } } if (q[2] || Math.abs(S[i]) > 0.05) o.push(x, z); });
  A.p = o; return Math.max(...S);
}
// c çevresinde yarıçapı R olan yay: a0'dan saat yönünün tersine (sağdan akışın dönüşü; kuzey yukarı) a1'e, en çok 9 derecelik adımlarla. Açı: atan2(-z, x)
const aci = (c, x, z) => Math.atan2(-(z - c[1]), x - c[0]), nokta = (c, R, a) => [r2(c[0] + Math.cos(a) * R), r2(c[1] - Math.sin(a) * R)];
function yay(c, R, a0, a1, ilk = null, son = null) { let d = (a1 - a0) % DON; if (d <= 1e-6) d += DON; const n = Math.max(1, Math.ceil(d / 0.157)), o = []; for (let i = 0; i <= n; i++) o.push(...(i === 0 && ilk ? ilk : i === n && son ? son : nokta(c, R, a0 + (d * i) / n))); return o; }

export function cevreYolDuzelt(sehir) {
  const Y = sehir?.yollar; if (!Array.isArray(Y) || sehir.cevreYol) return sehir?.cevreYol ?? null;
  const E = {}, aday = Y.filter((y) => y.p?.length >= 4); for (const [ad, u] of Object.entries(YOL)) { E[ad] = aday.find((y) => { const p = y.p, n = p.length; return (u[0] === -1e9 || yakin(p[0], p[1], u[0], u[1], 1)) && (u.length < 4 || yakin(p[n - 2], p[n - 1], u[2], u[3], 1)) && (ad[0] !== 'h' || y.s === 'ana'); }); if (!E[ad]) { console.warn('çevre yolu: yol bulunamadı', ad); return null; } }
  const G = Object.fromEntries(GOBEK.map((g) => [g.ad, g])), kes = (y, n) => { const p = y.p, L = boyu(p.slice(0, n * 2 + 2)); y.p = p.slice(n * 2); if (y.ton) y.ton = y.ton.slice(Math.min(y.ton.length - 1, Math.round(L / 25))); };
  // haritanın yanlışları: 23'ün ucu 646'nın ikinci noktasıydı (refüje giriyordu); 1179 ve 726 kurulmamış iki kavşağın içinden geçiyordu
  E.y23.p.length -= 2; E.y646.p.splice(2, 2, -6305.71, -3308.76); kes(E.y1179, 4); kes(E.y726, 4);
  const kolNokta = new Set(); for (const y of Y) if (y.tek && y.p) for (let i = 0; i < y.p.length; i += 2) kolNokta.add(kAd(y.p[i], y.p[i + 1]));
  for (const y of Y) { let p = y.p; if (y.tek || !p || p.length < 6) continue; const n = p.length, son = KESIK.some(([x, z]) => yakin(p[n - 2], p[n - 1], x, z, 0.3)); if (!son && !KESIK.some(([x, z]) => yakin(p[0], p[1], x, z, 0.3))) continue; const at = () => (son ? p.slice(0, -2) : p.slice(2)), k = () => (son ? kAd(p.at(-2), p.at(-1)) : kAd(p[0], p[1])); p = at(); while (p.length > 4 && !kolNokta.has(k())) p = at(); if (kolNokta.has(k())) y.p = p; }
  // Iğdır yolunun kuzeye giden kolunda bir nokta 6 m batıya kaçmıştı; −3465'teki ara yolun önünde refüj uyduda açık, haritada yoktu
  for (const y of Y) if (y.p) for (let i = 0; i < y.p.length; i += 2) if (yakin(y.p[i], y.p[i + 1], -5770.9, -5333.2, 0.3)) { y.p = [...y.p]; y.p[i] = -5765; y.p[i + 1] = -5333.6; }
  { const p = E.y748.p, k = yolIzi(p, -3464.6, -4093.7); let i = 2, s = 0; for (; i < p.length; i += 2) { const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); if (s + l > k.s) break; s += l; } E.y748.p = [...p.slice(0, i), r2(k.x), r2(k.z), ...p.slice(i)]; Y.push({ s: 'sokak', g: 9, p: [-3463.5, -4109.4, r2(k.x), r2(k.z)] }); }
  // Ağrı Cd. kollarını uç uca ekleyen dört kısa parça iki yönlü kalmıştı; iç caddenin (Iğdır kavşağı – merkez) kolları kaldırımın üstüne taşacak kadar geniş çizilmişti
  for (const ad of ['a80', 'a81', 'a181', 'a184']) Object.assign(E[ad], { tek: 1, yt: YOL_TUR.cevre }); E.i440.p[6] = -5403.5; E.i440.p[7] = -3687.7; for (const ad of ['i440', 'i441', 'i464', 'i135', 'i165']) E[ad].g = 8; /* uyduda 7,2–8,4 m okunuyor; hepsi 8 m: ek yerinde kenar ve çizgi sıçramıyor */
  // doğu kavşağının iki yanı uydudaki yerine: Gürbulak yolunun iki kolu 3 m ayrık, güneydeki caddenin iki kolu arasında üçgen ada
  const tasi = (y, i, x, z) => { const a = y.p[i], b = y.p[i + 1]; for (const q of Y) if (q.p) for (const k of [0, q.p.length - 2]) if (yakin(q.p[k], q.p[k + 1], a, b, 0.05)) { q.p[k] = x; q.p[k + 1] = z; } y.p[i] = x; y.p[i + 1] = z; };
  tasi(E.y1284, E.y1284.p.length - 2, -620.9, -4207.1); tasi(E.y1283, 0, -620.5, -4191.4);
  E.y1250.p = [-620.9, -4207.1, -684.7, -4206.3, -731.3, -4206.5, -810, -4207.5, -866, -4207.6, ...E.y1250.p.slice(-2)]; E.y1251.p = [...E.y1251.p.slice(0, 2), -867, -4173.8, -840, -4174.8, -810, -4178, -740.7, -4185.4, -690, -4188.9, -620.5, -4191.4];
  // 747 ile 748'in halkaya giren kısa uçları ayrı yoldu: birleşir
  E.y747.p = [...E.y747.p, ...E.y423.p.slice(2)]; E.y748.p = [...E.y424.p, ...E.y748.p.slice(2)]; if (E.y748.ton) E.y748.ton = E.y748.ton[0] + E.y748.ton; for (const y of [E.y423, E.y424]) Y.splice(Y.indexOf(y), 1);
  Object.assign(E.y1198, { tek: 1, yt: YOL_TUR.cadde }); Object.assign(E.y1199, { tek: 1, yt: YOL_TUR.cadde });
  E.y1198.p = [-910.9, -4131, -902.3, -4139.5, -889.4, -4160.3, ...E.y1198.p.slice(-2)]; E.y1199.p = [...E.y1199.p.slice(0, 2), -909.2, -4161.5, -909.3, -4143, -910.9, -4131];
  // Ağrı Cd.'nin doğu göbeğine varan son 150 m'si uyduda ~12 m, haritada 8 m'ydi: 7 m'de bir 0,8 m genişler (tek adımda kenar basamak yapardı)
  { let y = Y.find((q) => !q.tek && q.s === 'ana' && q.p?.length > 4 && yakin(q.p.at(-2), q.p.at(-1), -910.9, -4131, 0.3)); const s0 = y ? boyu(y.p) - 185 : 0; for (let i = 1; i <= 5 && y && s0 > 10; i++) { y = bol(Y, y, i === 1 ? s0 : 7); if (y) y.g = r2(8 + 0.8 * i); } }

  // ---- haritadaki üç halka: ölçülen yarıçapa gelir, bağlı kolların ucu birlikte kayar ----
  const halkalar = [];
  for (const [g, L] of [[G.igdir, ['h459', 'h460', 'h461', 'h462']], [G.bati, ['h680']], [G.dogu, ['h1187']]]) {
    const R = (g.r0 + g.r1) / 2, eski = L.flatMap((ad) => { const p = E[ad].p, o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; }), uclar = [];
    for (const y of Y) { if (!y.p || (!yakin(y.p[0], y.p[1], ...g.c, 60) && !yakin(y.p[y.p.length - 2], y.p[y.p.length - 1], ...g.c, 60)) || L.some((ad) => E[ad] === y)) continue; for (const i of [0, y.p.length - 2]) { if (!eski.some((q) => yakin(q[0], q[1], y.p[i], y.p[i + 1], 0.3))) continue; const a = y === E.y1199 ? 4.03 : y === E.y1198 ? 5.24 : aci(g.c, y.p[i], y.p[i + 1]), q = nokta(g.c, R, a); y.p = [...y.p]; y.p[i] = q[0]; y.p[i + 1] = q[1]; if (!uclar.some((u) => yakin(u.q[0], u.q[1], ...q))) uclar.push({ a: (a + DON) % DON, q }); } }
    uclar.sort((p, q) => p.a - q.a); const T = E[L[0]]; for (const ad of L) Y.splice(Y.indexOf(E[ad]), 1);
    uclar.forEach((u, i) => { const v = uclar[(i + 1) % uclar.length]; halkalar.push({ g, y: { ...T, p: yay(g.c, R, u.a, v.a, u.q, v.q), g: r2(g.r1 - g.r0), tek: 1, halka: 1, yt: YOL_TUR.cadde, ton: g.ton } }); });
  }
  // ---- haritada olmayan iki kavşak: düz geçen iki kol yerinde kalır, aralarını iki yay bağlar (kolların altında çizilir) ----
  const orta = (g, A, B) => { // A: karşı yöne (kuzeyden batıya), B: güneyden doğuya giden kol
    const R = (g.r0 + g.r1) / 2, uc = (y) => { const k = yolIzi(y.p, ...g.c), e = Math.sqrt(R * R - k.d * k.d); return [k.s - e, k.s + e]; }, [a0, a1] = uc(A), [b0, b1] = uc(B), T = { ...A, g: r2(g.r1 - g.r0), tek: 1, halka: 1, dolgu: 1, yt: YOL_TUR.cadde, ton: g.ton };
    const A2 = bol(Y, A, a0), A3 = bol(Y, A2, a1 - a0), B2 = bol(Y, B, b0), B3 = bol(Y, B2, b1 - b0), q = (y) => [y.p[0], y.p[1]], P = { a0: q(A2), a1: q(A3), b0: q(B2), b1: q(B3) };
    for (const [u, v] of [[P.a1, P.b0], [P.b1, P.a0]]) { const a = aci(g.c, ...u), b = aci(g.c, ...v); halkalar.push({ g, y: { ...T, p: yay(g.c, R, a, b, u, v) } }); }
    return { A: [A, A2, A3], B: [B, B2, B3] };
  };
  const M1 = orta(G.orta, E.y747, E.y748), M2 = orta(G.orta2, E.y646, E.y669);

  // ---- uyduda refüj 4,5 m, haritada iki kol yer yer bitişik: kuzeydeki kol dışa kayar (kayan yanı uydudan; harita dışındaki uzak kesimde refüj 2,2 m, tahmin) ----
  const tekler = Y.filter((y) => y.tek && !y.halka && !y.k && y.p.length >= 4), uzak = tekler.filter((y) => /^Doğubayazıt - (Ağrı|Gürbulak)/.test(y.ad ?? '')), kuzey = uzak.filter((y) => y.p.at(-2) < y.p[0]);
  const kose = new Map(), kolKose = new Set(); for (const y of [...kuzey, E.a651, E.a696, E.a55, E.a80, E.a69, E.a181, E.a178, E.a671, E.a26, E.a71, E.a183, E.i441, E.i165]) for (let i = 0; i < y.p.length; i += 2) kolKose.add(kAd(y.p[i], y.p[i + 1]));
  for (const y of Y) if (y.p) for (let k = 0; k < y.p.length; k += 2) { const ad = kAd(y.p[k], y.p[k + 1]); if (kolKose.has(ad)) kose.has(ad) ? kose.get(ad).push(y) : kose.set(ad, [y]); }
  let kayan = 0; for (const y of kuzey) kayan = Math.max(kayan, ayir(kose, y, uzak.filter((q) => !kuzey.includes(q)), y === E.y609 ? 4.5 : y === E.y1250 ? 1 : 2.2));
  const guneyA = tekler.filter((y) => y.s === 'ana' && !uzak.includes(y) && y.p.at(-2) > y.p[0]), guneyI = tekler.filter((y) => y.p.at(-1) > y.p[1] && y.p[0] < -5230 && y.p[0] > -5450); // karşı kollar: Ağrı Cd. doğuya, iç cadde güneye akan
  for (const ad of ['a671', 'a26', 'a71', 'a183']) ayir(kose, E[ad], [E.a651, E.a696, E.a55, E.a80, E.a69, E.a181, E.a178], 0, 3.3, 0.5);
  for (const [L, k, ...o] of [[['a651', 'a696', 'a55', 'a80', 'a69', 'a181', 'a178'], guneyA, 3, 3.4], [['i165', 'i441'], guneyI, 2.8]]) for (const ad of L) kayan = Math.max(kayan, ayir(kose, E[ad], k, ...o));
  // kayan kolun halkaya giren ucu yerinden 0,8 m oynamıştı: 1 m'lik yol ağında kopuyor, Ağrı Cd.'den gelen araç göbeğe giremiyordu → en yakın halka düğümüne oturur
  const dugumler = halkalar.map(({ y }) => [y.p[0], y.p[1]]);
  for (const y of Y) if (y.p && !y.halka) for (const i of [0, y.p.length - 2]) { let en = 2.5, q = null; for (const d of dugumler) { const l = Math.hypot(d[0] - y.p[i], d[1] - y.p[i + 1]); if (l < en) { en = l; q = d; } } if (q && en > 0.001) { y.p = [...y.p]; y.p[i] = q[0]; y.p[i + 1] = q[1]; } }

  // ---- burunla halka arası: kol burunda bölünür (çizgisiz), önü asfaltla dolar ----
  const kollar = Y.filter((y) => y.tek && !y.halka && !y.k), dolgu = (sehir.yolDolgu ??= []);
  for (const [ad, ax, az, bx, bz] of BURUN) {
    const g = G[ad], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L; let nx = -tz, nz = tx; if ((g.c[0] - ax) * nx + (g.c[1] - az) * nz < 0) { nx = -nx; nz = -nz; }
    const w = Math.min(7, Math.max(3.5, g.r1 - g.r0 - 8)), u = w / 2 - 0.35; dolgu.push({ s: 'ana', g: w, p: [ax + nx * u - tx * 0.4, az + nz * u - tz * 0.4, bx + nx * u + tx * 0.4, bz + nz * u + tz * 0.4].map(r2), ty: 1, dolgu: 1, yt: YOL_TUR.cadde, kay: [1.6, 1.6], ton: g.ton });
    for (const [x, z] of [[ax, az], [bx, bz]]) for (const y of [...kollar]) {
      const k = yolIzi(y.p, x, z); if (k.d > y.g / 2 + 3.5 || k.d < y.g / 2 - 3.5) continue; const top = boyu(y.p), R = (g.r0 + g.r1) / 2, sonu = Math.hypot(y.p.at(-2) - g.c[0], y.p.at(-1) - g.c[1]) < R + 1, basi = Math.hypot(y.p[0] - g.c[0], y.p[1] - g.c[1]) < R + 1;
      if ((!sonu && !basi) || k.s < 2 || k.s > top - 2) continue; const y2 = bol(Y, y, k.s); if (!y2) continue; const ic = sonu ? y2 : y; ic.yt = YOL_TUR.cadde; ic.kay = [1.6, 0]; if (sonu) kollar.push(y2); else kollar.push(y2); break;
    }
  }
  dolgu.push({ s: 'ana', g: 3.6, p: yanaAl(IGDIR_KENAR, 1.8), ty: 1, dolgu: 1, kenar: 1, yt: YOL_TUR.cadde, kay: [0, 1.6], ton: 's' }); // Iğdır yolunun kavşağa inen kolu burada 10,4 m
  for (const y of [M1.A[1], M1.B[1], M2.A[1], M2.B[1]]) { y.yt = YOL_TUR.cadde; y.kay = [1.6, 0]; }
  for (const [ton, en, ...p] of KOSE) { const o = yanaAl(p, -en / 2); dolgu.push({ s: 'ana', g: en, p: o, ty: 1, dolgu: 1, yt: YOL_TUR.cadde, kay: [1.6, 0], ton }); }
  // dönel yolun dışı: kolun ağzında ve dolgunun yanında asfalt sürer (orada tozlu kenar yok); parçalar bu iki hâle göre bölünür
  const yanlar = new Map(GOBEK.map((g) => [g, [...Y, ...dolgu].filter((q) => q.p && !q.halka && q.s !== 'yaya' && kutuda(q.p, g.c, g.r1 + 12) && yolIzi(q.p, ...g.c)?.d < g.r1 + 12)]));
  for (const { g, y } of halkalar) {
    const yan = yanlar.get(g), p = y.p, R = g.r1 + 0.8, dolu = []; for (let i = 2; i < p.length; i += 2) { const a = aci(g.c, (p[i] + p[i - 2]) / 2, (p[i + 1] + p[i - 1]) / 2), [x, z] = nokta(g.c, R, a); dolu.push(yan.some((q) => yolIzi(q.p, x, z).d < q.g / 2)); }
    for (let i = 1; i < dolu.length - 1; i++) if (dolu[i - 1] === dolu[i + 1]) dolu[i] = dolu[i - 1]; // tek adımlık parça olmasın
    for (let i = 0; i < dolu.length;) { let k = i; while (k < dolu.length && dolu[k] === dolu[i]) k++; Y.push({ ...y, p: p.slice(i * 2, k * 2 + 2), kay: [0, dolu[i] ? 1.6 : 0] }); i = k; }
  }
  return (sehir.cevreYol = { halka: halkalar.length, dolgu: BURUN.length + KOSE.length + 1 });
}
