// Ağrı Merkez'in güney girişi ve iki tanınan yapı (oyunu açmadan denemek: araclar/merkez-giris-dene.mjs).
//   girisVeri / girisBos / girisKur (yer: GIRIS_YER): Van–Ağrı yolunun havalimanı kavşağından Murat Köprüsü'ne kadar refüjü ve çift kollu direkleri, şehir giriş takı, çelik üst geçit.
//   kulturVeri / kulturBos / kulturKur (yer: KULTUR_YER): Hanibaba Bulvarı'ndaki kırmızı sivri çatılı sekizgen cam bina ve tahıl siloları.
// Yerler uydudan (düzleştirilmiş şerit: ilce-serit, ilce-refuj-olc), biçim videodan (yalnız bakıldı). Videoda bordür sarı-beyaz, direk çift kollu.
// Tahmin: yükseklikler (gözle oranlandı), direklerin tek tek yeri (aralık 30,5 m ölçüldü), takın arka yüzü, üst geçidin batı ucu, siloların arkası, kırmızı binanın arka yüzleri.
// Yazı: yalnız "AĞRI" (gerçek takta iki dilde karşılama yazısı var; kurum adı ve arma yok).
import * as THREE from './lib/three.module.js';
import { inceEngelEkle } from './ince-engel.js';
import { AYAR } from './sahne.js';
import { Ag, tuval, dokuYap } from './stadyum.js';

// ---------------- Van–Ağrı yolunun ekseni (refüjün ortası): kuzeyden (Murat Köprüsü) güneye, [x, z, …] ----------------
const EKSEN = [-127.6,1508.1,-165.9,1775.2,-182.1,1873.9,-187.2,1903.4,-194.7,1942.7,-203.2,1981.9,-210.2,2010.1,-219.1,2038.1,-225.7,2056.5,-237,2084,-257.2,2128.7,-275,2163.7,-284.8,2180.7,-301.2,2205.8,-329.8,2246.7,-341.9,2262.1,-368.8,2291.4,-396.4,2319.9,-424.9,2347.2,-439.7,2359.7,-463.3,2378.2,-487.2,2395.9,-503.7,2407.2,-545.4,2433.4,-562.7,2442.8,-598.2,2460.7,-699.2,2504.1,-801,2545.6,-865.6,2572.9,-920.6,2597.5,-929.9,2602,-938.9,2606.8,-973.3,2627.5,-990.2,2638.7,-1014.4,2656.7,-1046.1,2681.7,-1068.8,2702.1,-1090.7,2723.1,-1104.4,2737.9,-1124.6,2760.8,-1131.1,2768.7,-1143.3,2784.6,-1161,2809,-1183.2,2842.4,-1243.2,2934.8,-1282.1,2993,-1299.6,3017.5,-1316.2,3041.9,-1352,3089.7,-1364.1,3105.4,-1402.4,3151.3,-1441.8,3196.4,-1508.4,3270.9,-1568.1,3338.4,-1601.5,3375.5,-1780.9,3577.5,-1827.8,3629.9,-1840.6,3645.4,-1859.3,3669.2,-1871.2,3685.8,-1882.4,3702.4,-1898.2,3728.6,-1908,3746.5,-1921.7,3773.9,-1934,3801.7,-1948.7,3839.1,-2007.7,3998.5,-2039.3,4082.8,-2050.2,4110.5,-2061.7,4138,-2078.2,4174,-2091.4,4200.8,-2109.4,4236,-2119.1,4253.3,-2139.4,4287.7,-2155.3,4313.2,-2166,4329.6,-2274,4485.7,-2354.3,4600.5,-2382.1,4642.3,-2403.8,4676,-2424.9,4710.1,-2441.7,4735.5,-2451.9,4752.8,-2471.2,4787.5,-2512.5,4868,-2544.7,4935.4,-2565.4,4981.1,-2581.4,5017.9,-2607.2,5083.1,-2614,5101.9,-2630.2,5149.3,-2642.7,5187.6,-2651.4,5216.6,-2665.4,5264.8,-2675.7,5303.5,-2688.1,5352.2,-2692.8,5371.8,-2705.4,5430.5,-2713.2,5470,-2723.3,5529.3,-2729.3,5569.1,-2734.7,5608.9,-2749.2,5728,-2757.1,5797.6,-2768.7,5886.8,-2772.2,5916.6,-2777,5966.4,-2779.2,5986.2,-2790.8,6075.5,-2810,6254.7,-2812.4,6274.5,-2816.8,6304.2,-2821.4,6343.8,-2824.2,6363.4,-2829.2,6393,-2836.9,6432.3,-2840.4,6452,-2844.7,6482,-2854.8,6571.6,-2859,6641.6,-2863.8,6701.2,-2878.9,6830.4,-2888.9,6909.7,-2896.8,6989.2,-2900.3,7018.9,-2906.9,7068.3,-2911.9,7097.6,-2921.4,7146.5,-2931.9,7195.3,-2936.4,7214.1,-2950,7261.6,-2959.8,7289.7,-2967.4,7307.6,-2989.5,7352.1,-3065.4,7492.7,-3089.6,7536.6,-3127.4,7607.1,-3164.7,7677.9,-3201.1,7749,-3239.1,7819.5,-3262.4,7863.8,-3320.1,7968.5];
const YARI = [[0,2],[90,2],[170,1.7],[245,1.25],[253,1.25],[800,1.25],[810,1.7],[845,2.1],[4117,2.1],[4137,1.25],[4182,1.25],[4212,2.1],[5765,2],[5814,1.8],[5854,3.9],[5894,7.5],[5935,8.9],[5971,9],[6025,7.2],[6065,5.2],[6115,4],[6165,2.9],[6345,2.8],[6375,1.4],[6415,0.9]]; // [eksen boyunca m, refüjün yarı eni]: 253–800 boyalı orta şerit, 5814–6165 havalimanı kavşağının geniş adası, 6360 sonrası boyalı
const BOSLUK = [[1404, 1417], [1493, 1526], [2033, 2050], [2858, 2867], [3779, 3789], [3956, 3968], [4115, 4135], [5947, 5991]]; // uydudan okunan geçitler; yol kesen yerler girisVeri'de eklenir
const BAS_S = 40, SON_S = 6360, BOYALI = [253, 812], TAK_S = 775, G = 8.5; // G: kol genişliği (haritadaki)
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100, SOLMA = 34;
const L = [0]; for (let i = 2; i < EKSEN.length; i += 2) L.push(L.at(-1) + Math.hypot(EKSEN[i] - EKSEN[i - 2], EKSEN[i + 1] - EKSEN[i - 1]));
const NOKTA = L.length, BOY = L[NOKTA - 1], YON = L.map((_, i) => { const a = Math.max(0, i - 1) * 2, b = Math.min(NOKTA - 1, i + 1) * 2, x = EKSEN[b] - EKSEN[a], z = EKSEN[b + 1] - EKSEN[a + 1], l = Math.hypot(x, z); return [x / l, z / l]; });
const dilim = (s) => { let a = 1, b = NOKTA - 1; while (a < b) { const m = (a + b) >> 1; if (L[m] < s) a = m + 1; else b = m; } return a; };
// s: kuzeyden güneye metre, d: eksenin sağına (batıya) metre → { x, z, tx, tz, s }
export function yolYeri(s, d = 0) {
  const i = dilim(s), t = (s - L[i - 1]) / (L[i] - L[i - 1]), u = Math.max(0, Math.min(1, t)), [ax, az] = YON[i - 1], [bx, bz] = YON[i]; let tx = ax + (bx - ax) * u, tz = az + (bz - az) * u; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
  return { x: EKSEN[i * 2 - 2] + (EKSEN[i * 2] - EKSEN[i * 2 - 2]) * t - tz * d, z: EKSEN[i * 2 - 1] + (EKSEN[i * 2 + 1] - EKSEN[i * 2 - 1]) * t + tx * d, tx, tz, s };
}
export const yariEn = (s) => { if (s <= YARI[0][0]) return YARI[0][1]; for (let i = 1; i < YARI.length; i++) if (s <= YARI[i][0]) { const [a, p] = YARI[i - 1], [b, q] = YARI[i]; return p + ((q - p) * (s - a)) / (b - a); } return YARI.at(-1)[1]; };
const H = 60, KOVA = new Map(); // eksen parçaları 60 m'lik karelerde: uzak noktalar hesaba girmeden elenir
for (let i = 1; i < NOKTA; i++) { const [a, b, c, d] = [EKSEN[i * 2 - 2], EKSEN[i * 2 - 1], EKSEN[i * 2], EKSEN[i * 2 + 1]]; for (let p = Math.floor((Math.min(a, c) - 30) / H); p <= Math.floor((Math.max(a, c) + 30) / H); p++) for (let q = Math.floor((Math.min(b, d) - 30) / H); q <= Math.floor((Math.max(b, d) + 30) / H); q++) { const k = p * 4096 + q; (KOVA.get(k) ?? KOVA.set(k, []).get(k)).push(i); } }
// en yakın eksen noktası: { u: uzaklık, s, d (sağ +), tx, tz }; 30 m'den uzaksa null olabilir
export function yolIzi(x, z) {
  const l = KOVA.get(Math.floor(x / H) * 4096 + Math.floor(z / H)); if (!l) return null; let en = null;
  for (const i of l) { const ax = EKSEN[i * 2 - 2], az = EKSEN[i * 2 - 1], dx = EKSEN[i * 2] - ax, dz = EKSEN[i * 2 + 1] - az, m = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / m)), X = x - ax - dx * t, Z = z - az - dz * t, u = Math.hypot(X, Z); if (!en || u < en.u) { const b = Math.sqrt(m); en = { u, s: L[i - 1] + (L[i] - L[i - 1]) * t, d: (Z * dx - X * dz) / b, tx: dx / b, tz: dz / b }; } }
  return en;
}
const icte = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const orta = (p) => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [(x * 2) / p.length, (z * 2) / p.length]; };
const rast = (i, t = 0) => { const v = Math.sin(i * 127.1 + t * 311.7) * 43758.5453; return v - Math.floor(v); };

// üst geçit: yolu 19° eğik keser (uydu). e: batıdan doğuya güverte yönü; ayaklar M'den e boyunca B (batı) ve D (doğu) metre
const UST = { M: [-182.5, 1874.6], e: [0.985, -0.1726], B: -28, D: 11.9, mer: 13 };
export const ustYer = (a, w = 0) => [UST.M[0] + UST.e[0] * a - UST.e[1] * w, UST.M[1] + UST.e[1] * a + UST.e[0] * w]; // w: güneye doğru metre
const TAK = { ic: 11, dis: 17 }; // ayakların eksene uzaklığı (iç yüz, dış yüz)
const takYer = (d, w) => { const o = yolYeri(TAK_S), k = yolYeri(TAK_S, d); return [k.x + o.tx * w, k.z + o.tz * w]; };

export const GIRIS_YER = [300, 1100, 1900, 2700, 3500, 4300, 5100, 5900].map((s) => ({ x: r1(yolYeri(s).x), z: r1(yolYeri(s).z), r: 420 }));
// yolun durumu: girisVeri yoldan okur; veri yoksa (stüdyo) uydudaki açıklıklar yeter
let DURUM = durumKur(() => false);
function durumKur(kesen) {
  const B = [BOYALI, ...BOSLUK].map((q) => [...q]); for (let s = BAS_S + 4; s < SON_S - 4; s += 2) { const q = yolYeri(s); if (kesen(q.x, q.z, 0.3)) B.push([s - 3, s + 3]); }
  B.sort((a, b) => a[0] - b[0]); const T = []; for (const q of B) { const o = T.at(-1); if (o && q[0] < o[1] + 6) o[1] = Math.max(o[1], q[1]); else T.push(q); }
  const parca = []; let bas = BAS_S; for (const [a, b] of [...T, [SON_S, SON_S]]) { if (a - bas > 6) parca.push([bas, a]); bas = b; }
  const direk = []; for (const [a, b] of parca) for (let s = Math.ceil((a + 3 - 12) / 30.5) * 30.5 + 12; s < b - 3; s += 30.5) { const q = yolYeri(s); if (!kesen(q.x, q.z, 1)) direk.push(q); }
  return { parca, direk, bosluk: T };
}
export const girisDurum = () => DURUM;

// Yol verisi (mahalleler ve caddeVeri'den sonra, dunyaKur'dan önce): iki kolu gerçek yerine taşır (kola bağlanan yolların ortak köşesi de taşınır), refüjün kesildiği yerleri
// asfaltla doldurur, asfaltta kalan ağacı ve bahçe duvarını kaldırır, refüje fidan diker, takın ayak tabanlarını ekler. İkinci çağrıda bir şey yapmaz.
export function girisVeri(sehir) {
  if (!Array.isArray(sehir?.yollar) || sehir.vanGirisi) return { kol: 0 };
  sehir.vanGirisi = true; const tasinan = new Map(), an = (x, z) => Math.round(x * 20) + '_' + Math.round(z * 20), kollar = [];
  const agirlik = (s) => { const t = Math.max(0, Math.min(1, Math.min(s, BOY - s) / SOLMA)); return t * t * (3 - 2 * t); }; // iki uçta haritadaki yerine döner
  for (const y of sehir.yollar) {
    if (y.ty !== 1 || y.s !== 'ana' || y.cadde || !y.p || y.p.length < 4) continue;
    const I = []; for (let i = 0; i < y.p.length; i += 2) I.push(yolIzi(y.p[i], y.p[i + 1])); if (I.some((q) => !q || q.u > 14 + yariEn(q.s)) || Math.abs(I.at(-1).s - I[0].s) < 6) continue;
    const yon = Math.sign(I.at(-1).s - I[0].s); if (((y.p[2] - y.p[0]) * I[0].tx + (y.p[3] - y.p[1]) * I[0].tz) * yon <= 0) continue; // yon +1: güneye giden kol (sağda, batıda)
    const p = [], it = (s, x, z) => { const w = agirlik(s), h = yolYeri(s, (yariEn(s) + G / 2) * yon); return [r2(x + (h.x - x) * w), r2(z + (h.z - z) * w)]; };
    I.forEach((q, i) => {
      if (i) { const o = I[i - 1], ara = new Set(); for (const s of [...L, ...YARI.map((k) => k[0])]) if ((s - o.s) * yon > 4 && (q.s - s) * yon > 4) ara.add(Math.round(s)); for (const s of [...ara].sort((a, b) => (a - b) * yon)) { const t = (s - o.s) / (q.s - o.s); p.push(...it(s, y.p[i * 2 - 2] + (y.p[i * 2] - y.p[i * 2 - 2]) * t, y.p[i * 2 - 1] + (y.p[i * 2 + 1] - y.p[i * 2 - 1]) * t)); } }
      const n = it(q.s, y.p[i * 2], y.p[i * 2 + 1]); tasinan.set(an(y.p[i * 2], y.p[i * 2 + 1]), n); p.push(...n);
    });
    kollar.push([y, p]);
  }
  const KOL = new Set(kollar.map(([y, p]) => { y.p = p; return y; }));
  for (const y of sehir.yollar) if (!KOL.has(y) && y.p) for (let i = 0; i < y.p.length; i += 2) { const n = tasinan.get(an(y.p[i], y.p[i + 1])); if (n) { y.p[i] = n[0]; y.p[i + 1] = n[1]; } }
  const D = []; for (const y of sehir.yollar) { if (KOL.has(y) || !y.p || y.k) continue; for (let i = 2; i < y.p.length; i += 2) if (yolIzi(y.p[i], y.p[i + 1]) || yolIzi(y.p[i - 2], y.p[i - 1])) D.push([y.p[i - 2], y.p[i - 1], y.p[i], y.p[i + 1], y.g / 2]); }
  const kesen = (x, z, pay) => D.some(([a, b, c, d, g]) => { if (Math.min(a, c) - x > 12 || x - Math.max(a, c) > 12 || Math.min(b, d) - z > 12 || z - Math.max(b, d) > 12) return false; const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a + dx * t - x, b + dz * t - z) < g + pay; });
  DURUM = durumKur(kesen);
  const kolda = (x, z, pay) => { const q = yolIzi(x, z); return q && q.s > SOLMA && q.s < BOY - SOLMA && q.u < yariEn(q.s) + G + pay ? q : null; }; let itilen = 0;
  for (const b of sehir.binalar ?? []) for (let i = 0; i < (b.p?.length ?? 0); i += 2) { const q = kolda(b.p[i], b.p[i + 1], 0.8); if (!q) continue; const g = yariEn(q.s) + G + 0.8 - q.u; if (g > 1.8) continue; const y = Math.sign(q.d) || 1; b.p[i] = r2(b.p[i] - q.tz * y * g); b.p[i + 1] = r2(b.p[i + 1] + q.tx * y * g); itilen++; }
  const n0 = sehir.mahalleAgac?.length ?? 0, agac = (sehir.mahalleAgac ?? []).filter(([x, z]) => !kolda(x, z, 0.8) && !ustYakin(x, z, 1.6)), agacSilinen = n0 - agac.length; sehir.mahalleAgac = agac;
  const d0 = sehir.mahalleDuvar?.length ?? 0; if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => { const p = w.p ?? w; for (let i = 2; i < p.length; i += 2) { const n = Math.max(1, Math.ceil(Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) / 2)); for (let k = 0; k <= n; k++) { const x = p[i - 2] + ((p[i] - p[i - 2]) * k) / n, z = p[i - 1] + ((p[i + 1] - p[i - 1]) * k) / n; if (kolda(x, z, 0.2) || ustYakin(x, z, 1.2)) return false; } } return true; });
  const doldur = (a, b) => { const p = [], n = Math.max(1, Math.ceil((b - a) / 12)); let g = 0; for (let i = 0; i <= n; i++) { const s = a + ((b - a) * i) / n, q = yolYeri(s); p.push(r2(q.x), r2(q.z)); g = Math.max(g, yariEn(s) * 2); } (sehir.yolDolgu ??= []).push({ s: 'ana', g: r2(g + 0.6), p, ty: 1, dolgu: 1 }); };
  for (const [a, b] of DURUM.bosluk) if (yariEn((a + b) / 2) < 3.2) doldur(a - 1, b + 1); doldur(SON_S - 1, BOY - 4); // geniş adada kavşağın kendi yolları var
  let fidan = 0; for (const [a, b] of DURUM.parca) for (let s = a + 6; s < b - 4; s += 17) { const k = Math.round(s), y = yariEn(s); if (rast(k, 3) > 0.85 || DURUM.direk.some((q) => Math.abs(q.s - s) < 2)) continue; const q = yolYeri(s + rast(k, 1) * 3, (rast(k, 4) - 0.5) * Math.min(6, y)); agac.push([r2(q.x), r2(q.z), 1, r2(1.5 + rast(k, 2) * 1.3)]); fidan++; }
  for (const y of [1, -1]) (sehir.binalar ??= []).push({ id: 'ozel-giris-tak-' + (y > 0 ? 'bati' : 'dogu'), p: [[TAK.ic, -2.1], [TAK.ic, 2.1], [TAK.dis + 1.6, 2.1], [TAK.dis + 1.6, -2.1]].flatMap(([d, w]) => takYer(d * y, w).map(r2)), kat: 0, tarihi: 0, osm: 0, ozel: true });
  return { kol: kollar.length, parca: DURUM.parca.length, direk: DURUM.direk.length, itilen, agacSilinen, duvarSilinen: d0 - (sehir.mahalleDuvar?.length ?? 0), fidan };
}
// üst geçidin ayak ve merdiveninin üstü mü? (güvertenin altı boş sayılır)
export function ustYakin(x, z, pay) { const X = x - UST.M[0], Z = z - UST.M[1], a = X * UST.e[0] + Z * UST.e[1], w = Z * UST.e[0] - X * UST.e[1]; return Math.abs(w) < 1.1 + pay && ((a > UST.D - 0.6 - pay && a < UST.D + UST.mer + pay) || (a < UST.B + 0.6 + pay && a > UST.B - UST.mer - pay)); }
export function girisBos(x, z) { const q = yolIzi(x, z); return (!!q && q.u < yariEn(q.s) + G + 1) || ustYakin(x, z, 1) || [1, -1].some((y) => { const [a, b] = takYer(14.8 * y, 0); return Math.hypot(x - a, z - b) < 5; }); }

// ---------------- çizim yardımcıları ----------------
const YER = 512, vv = (a, b) => [1 - b / YER, 1 - a / YER];
const V = { bordur: vv(4, 58), toprak: vv(70, 186), kaplama: vv(193, 319), duz: vv(330, 346), levha: vv(358, 474), lamba: vv(490, 506) }, LU = { ok: [0.004, 0.23], serit: [0.246, 0.424] };
// atlas (yatayda döner): sarı-beyaz bordür (2 m), refüj toprağı (4 m), koyu gri kaplama + beyaz derz (dikeyde 2,2 m), düz, trafik levhaları, lamba
function girisDoku(kis, mobil) {
  const k = mobil ? 0.5 : 1, [c, g] = tuval(YER * k); g.scale(k, k); let t = 7; const r = () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, YER, YER);
  for (let i = 0; i < 4; i++) { g.fillStyle = i < 2 ? '#e0a32a' : '#dedbd2'; g.fillRect(i * 128, 0, 128, 62); g.fillStyle = 'rgba(44,38,32,0.5)'; g.fillRect(i * 128, 0, 2, 62); } // 0,5 m'lik taşlar, ikişer ikişer boyalı
  for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(76,66,54,${0.05 + r() * 0.13})`; g.fillRect(r() * 512, r() * 62, 3 + r() * 12, 1 + r() * 3); } g.fillStyle = 'rgba(58,50,42,0.34)'; for (let x = 0; x < 512; x += 8) g.fillRect(x, 52 - r() * 8, 8, 20);
  g.fillStyle = kis ? '#7b6b55' : '#7c7350'; g.fillRect(0, 62, 512, 130); for (let i = 0; i < 3600; i++) { const a = r(); g.fillStyle = a < 0.4 ? (kis ? '#8d7c61' : '#878a4c') : a < 0.72 ? (kis ? '#6a5b47' : '#66733a') : '#94835f'; g.fillRect(r() * 512, 64 + r() * 124, 1 + r() * 3, 1 + r() * 4); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = 94 + Math.round(r() * 10); g.fillStyle = `rgb(${v},${v + 1},${v + 2})`; g.fillRect(i * 128, 192 + j * 32, 128, 32); g.fillStyle = '#b9bbba'; g.fillRect(i * 128, 192 + j * 32, 128, 3.4); g.fillStyle = 'rgba(20,22,24,0.6)'; g.fillRect(i * 128, 192 + j * 32, 1.6, 32); }
  g.fillStyle = '#ffffff'; g.fillRect(0, 320, 512, 192);
  g.save(); g.translate(60, 416); g.fillStyle = '#f2f4f5'; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fill(); g.fillStyle = '#1a55b0'; g.beginPath(); g.arc(0, 0, 53, 0, 7); g.fill(); g.rotate(Math.PI / 4); g.fillStyle = '#f7f8fa'; g.fillRect(-37, -8, 43, 16); g.beginPath(); g.moveTo(40, 0); g.lineTo(3, -27); g.lineTo(3, 27); g.fill(); g.restore();
  g.save(); g.beginPath(); g.rect(124, 356, 96, 120); g.clip(); g.fillStyle = '#f3c81c'; g.fillRect(124, 356, 96, 120); g.strokeStyle = '#17181a'; g.lineWidth = 17; for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(112, 380 + i * 38 + 44); g.lineTo(232, 380 + i * 38 - 30); g.stroke(); } g.restore();
  const d = dokuYap(c); d.wrapT = THREE.ClampToEdgeWrapping; d.anisotropy = mobil ? 2 : 8; return d;
}
function lambaDoku() { const [c, g] = tuval(4, 128); g.fillStyle = '#000'; g.fillRect(0, 0, 4, 128); g.fillStyle = '#fff'; g.fillRect(0, 121, 4, 7); const d = dokuYap(c); d.wrapT = THREE.ClampToEdgeWrapping; return d; }
const _r = new THREE.Color();
const ucgen = (A, a, b, c, renk, dis, uv = [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]], iki = false) => { // dış yönü verilen tek üçgen
  const e = [0, 1, 2].map((i) => b[i] - a[i]), f = [0, 1, 2].map((i) => c[i] - a[i]); let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...n) || 1; n = n.map((v) => v / l);
  const ters = n[0] * dis[0] + n[1] * dis[1] + n[2] * dis[2] < 0; if (ters) n = n.map((v) => -v); _r.set(renk);
  for (const [N, t] of iki ? [[n, ters], [n.map((v) => -v), !ters]] : [[n, ters]]) { [a, b, c].forEach((q, i) => { A.p.push(...q); A.n.push(...N); A.c.push(_r.r, _r.g, _r.b); A.u.push(...uv[i]); }); const k = A.k; A.i.push(k, ...(t ? [k + 2, k + 1] : [k + 1, k + 2])); A.k += 3; }
};
const DUZ = [[0.1, V.duz[0]], [0.4, V.duz[0]], [0.4, V.duz[1]], [0.1, V.duz[1]]];
const fark = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
// iki nokta arasında kare kesitli çubuk (uv: düz bölge)
function cubuk(A, a, b, en, renk, boy = en, uv = DUZ) {
  const t = fark(a, b), l = Math.hypot(...t) || 1, T = t.map((v) => v / l), dik = Math.abs(T[1]) > 0.95, u = dik ? [1, 0, 0] : [T[2] / Math.hypot(T[0], T[2]), 0, -T[0] / Math.hypot(T[0], T[2])], w = [T[1] * u[2] - T[2] * u[1], T[2] * u[0] - T[0] * u[2], T[0] * u[1] - T[1] * u[0]];
  const q = (o, i, j) => [0, 1, 2].map((k) => o[k] + (u[k] * i * en) / 2 + (w[k] * j * boy) / 2);
  for (const s of [1, -1]) { A.dort([q(a, s, -1), q(a, s, 1), q(b, s, 1), q(b, s, -1)], renk, u.map((v) => v * s), { uv }); A.dort([q(a, -1, s), q(a, 1, s), q(b, 1, s), q(b, -1, s)], renk, w.map((v) => v * s), { uv }); }
}
// köşeli kesit (yarıçap r0 → r1) dik direk
function dikme(A, x, z, y0, y1, a0, a1, renk, n) { for (let i = 0; i < n; i++) { const f = (i / n) * 6.2832, g = ((i + 1) / n) * 6.2832, m = (f + g) / 2, q = (h, r, y) => [x + Math.cos(h) * r, y, z + Math.sin(h) * r]; A.dort([q(f, a0, y0), q(g, a0, y0), q(g, a1, y1), q(f, a1, y1)], renk, [Math.cos(m), 0, Math.sin(m)], { uv: DUZ }); } }
// "AĞRI": çizgi kalınlığı k, yükseklik 1 birim; P(q, y) → dünya
const HARF = [[0.68, [[0, 0, 0.33, 1], [0.66, 0, 0.33, 1], [0.12, 0.32, 0.54, 0.32]]], [0.66, [[0.62, 0.84, 0.48, 1], [0.48, 1, 0.16, 1], [0.16, 1, 0.02, 0.84], [0.02, 0.84, 0.02, 0.16], [0.02, 0.16, 0.16, 0], [0.16, 0, 0.48, 0], [0.48, 0, 0.62, 0.16], [0.62, 0.16, 0.62, 0.48], [0.62, 0.48, 0.34, 0.48], [0.14, 1.36, 0.24, 1.24], [0.24, 1.24, 0.4, 1.24], [0.4, 1.24, 0.5, 1.36]]], [0.64, [[0.02, 0, 0.02, 1], [0.02, 1, 0.42, 1], [0.42, 1, 0.58, 0.86], [0.58, 0.86, 0.58, 0.62], [0.58, 0.62, 0.42, 0.48], [0.42, 0.48, 0.02, 0.48], [0.3, 0.48, 0.62, 0]]], [0.1, [[0.05, 0, 0.05, 1]]]];
const YAZI_EN = HARF.reduce((t, [e]) => t + e, 0) + 0.24 * 3;
function agriYaz(A, P, boy, renk, dis, uv, k = 0.075) { let x0 = -YAZI_EN / 2; for (const [en, C] of HARF) { for (const [a, b, c, d] of C) { const l = Math.hypot(c - a, d - b), tx = ((c - a) / l) * k, ty = ((d - b) / l) * k, nx = -ty, ny = tx, q = (x, y) => P((x0 + x) * boy, y * boy); A.dort([q(a - tx + nx, b - ty + ny), q(a - tx - nx, b - ty - ny), q(c + tx - nx, d + ty - ny), q(c + tx + nx, d + ty + ny)], renk, dis, { uv }); } x0 += en + 0.24; } }

// ---------------- güney girişi ----------------
const YUK = 0.22, PARCA = 480;
export function girisKur(zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(); grup.name = 'merkez_giris'; const { parca, direk, bosluk } = DURUM, yolY = (x, z) => zemin.kopruY?.(x, z) ?? zemin.yolYuzey?.y(x, z) ?? zemin.y(x, z) + 0.5, lambalar = [], engel = [];
  const kok = (x, z) => [r1(x), r1(zemin.y(x, z)), r1(z)], ag = (x, z) => Object.assign(new Ag(1), { kok: kok(x, z) }), CEL = '#a9b0b3';
  const K = Array.from({ length: Math.ceil(SON_S / PARCA) }, (_, i) => { const q = yolYeri((i + 0.5) * PARCA); return ag(q.x, q.z); }), sec = (s) => K[Math.max(0, Math.min(K.length - 1, Math.floor(s / PARCA)))];
  if (!zemin.yolYuzey) { const A = K[0]; for (const y of [1, -1]) for (let s = 0; s < SON_S; s += 12) { const q = (a, d) => { const o = yolYeri(a, d * y); return [o.x, zemin.y(o.x, o.z) + 0.5, o.z]; }; sec(s).dort([q(s, 0), q(s + 12, 0), q(s + 12, yariEn(s + 12) + G), q(s, yariEn(s) + G)], '#4a4d50', [0, 1, 0], { uv: DUZ }); } } // yalnız stüdyoda (yol ağı yokken) düz asfalt
  // ---- refüj: eğimli sarı-beyaz bordür, üstü toprak; kesit kotu iki kolun asfaltından ----
  const YUZ = []; // sürüş yüzeyi: [s, üst kotu (sağ), üst kotu (sol)]
  for (const [s0, s1] of parca) {
    const B = s1 - s0, d = [0, 0.4, 1.1], n = Math.max(1, Math.round((B - 2.2) / (mobil ? 15 : 8))); for (let i = 1; i < n; i++) d.push(1.1 + ((B - 2.2) * i) / n); d.push(B - 1.1, B - 0.4, B);
    const kes = d.map((t) => {
      const u = Math.min(t, B - t), s = s0 + t, h = Math.max(0.36, yariEn(s) * (u >= 1.1 ? 1 : 0.35 + 0.65 * Math.sqrt(1 - (1 - u / 1.1) ** 2))), o = yolYeri(s), yan = [1, -1].map((y) => { const k = yolYeri(s, (yariEn(s) + 0.3) * y), a = yolY(k.x, k.z), q = (e, h2) => [o.x - o.tz * e * y, a + h2, o.z + o.tx * e * y]; return { a, alt: q(h, -0.12), dis: q(h - 0.09, YUK), ic: q(h - 0.32, YUK), yer: q(h - 0.32, YUK - 0.04), dus: q(h - 0.32, -0.3) }; });
      return { s, o, h, yan };
    });
    for (const k of kes) YUZ.push([k.s, k.yan[0].a + YUK, k.yan[1].a + YUK]);
    for (let i = 1; i < kes.length; i++) {
      const a = kes[i - 1], b = kes[i], A = sec(a.s), kb = Math.floor(a.s / PARCA) * PARCA, u0 = (a.s - kb) / 2, u1 = (b.s - kb) / 2, [v0, v1] = V.bordur, vm = v0 + (v1 - v0) * 0.62;
      for (const [j, y] of [[0, 1], [1, -1]]) { const p = a.yan[j], q = b.yan[j]; A.dort([p.alt, q.alt, q.dis, p.dis], '#ffffff', [-a.o.tz * y, 0.3, a.o.tx * y], { uv: [[u0, v0], [u1, v0], [u1, vm], [u0, vm]] }); A.dort([p.dis, q.dis, q.ic, p.ic], '#ffffff', [0, 1, 0], { uv: [[u0, vm], [u1, vm], [u1, v1], [u0, v1]] }); if (a.h > 3.2 || b.h > 3.2) A.dort([p.ic, q.ic, q.dus, p.dus], '#c9c6bd', [a.o.tz * y, 0, -a.o.tx * y], { uv: DUZ }); }
      if (a.h <= 3.2 && b.h <= 3.2) { const w0 = (a.s - kb) / 4, w1 = (b.s - kb) / 4, [t0, t1] = V.toprak; A.dort([a.yan[0].yer, b.yan[0].yer, b.yan[1].yer, a.yan[1].yer], '#ffffff', [0, 1, 0], { uv: [[w0, t0], [w1, t0], [w1, t1], [w0, t1]] }); }
    }
    for (const [k, y] of [[kes[0], -1], [kes.at(-1), 1]]) sec(k.s).dort([k.yan[0].alt, k.yan[1].alt, k.yan[1].dis, k.yan[0].dis], '#ffffff', [k.o.tx * y, 0, k.o.tz * y], { uv: [[0, V.bordur[0]], [0.24, V.bordur[0]], [0.24, V.bordur[1]], [0, V.bordur[1]]] });
    if (B > 20) for (const [s, y] of [[s0 + 0.9, -1], [s1 - 0.9, 1]]) levha(sec(s), yolYeri(s), y, yolY(yolYeri(s, yariEn(s) + 0.3).x, yolYeri(s, yariEn(s) + 0.3).z) + YUK); // burunda "sağdan gidiniz"
  }
  function levha(A, o, y, y0, on = 0) { // y: baktığı yön (+1 güney); sürücü kendi sağından geçer
    const p = (a, h, w = 0) => [o.x - o.tz * a + o.tx * (w + on) * y, y0 + h, o.z + o.tx * a + o.tz * (w + on) * y], n = [o.tx * y, 0, o.tz * y], uv = ([a, b], [c, d]) => (y > 0 ? [[b, c], [a, c], [a, d], [b, d]] : [[a, c], [b, c], [b, d], [a, d]]);
    if (!on) cubuk(A, p(0, -0.1, -0.05), p(0, 1.95, -0.05), 0.07, CEL);
    A.dort([p(-0.3, 1.35), p(0.3, 1.35), p(0.3, 1.95), p(-0.3, 1.95)], '#ffffff', n, { uv: uv(LU.ok, V.levha) }); A.dort([p(-0.25, 0.65), p(0.25, 0.65), p(0.25, 1.28), p(-0.25, 1.28)], '#ffffff', n, { uv: uv(LU.serit, V.levha) });
    if (!on) for (const [e, h0, h1] of [[0.3, 1.35, 1.95], [0.25, 0.65, 1.28]]) A.dort([p(-e, h0, -0.01), p(e, h0, -0.01), p(e, h1, -0.01), p(-e, h1, -0.01)], '#8d9396', n.map((v) => -v), { uv: DUZ });
  }
  // ---- direkler: ince uzun gövde, iki yana yukarı eğik düz kol ----
  const kn = mobil ? 4 : 6;
  for (const q of direk) {
    const A = sec(q.s), y0 = zemin.y(q.x, q.z) + 0.55, nx = -q.tz, nz = q.tx, p = (a, h, w = 0) => [q.x + nx * a + q.tx * w, y0 + h, q.z + nz * a + q.tz * w]; engel.push([q.x, q.z, q.x, q.z, 0.2]);
    dikme(A, q.x, q.z, y0 - 0.4, y0 + 10.4, 0.13, 0.07, CEL, kn);
    for (const y of [1, -1]) {
      if (mobil) A.dort([p(0, 10.28), p(0, 10.42), p(2.4 * y, 11.12), p(2.4 * y, 11)], CEL, [q.tx, 0, q.tz], { uv: DUZ, iki: true }); else cubuk(A, p(0, 10.35), p(2.4 * y, 11.05), 0.08, CEL);
      const a0 = 2.3 * y, a1 = 3.05 * y, e = 0.14, U = [[0.1, V.lamba[0]], [0.4, V.lamba[0]], [0.4, V.lamba[1]], [0.1, V.lamba[1]]];
      A.dort([p(a0, 11.1, -e), p(a1, 11.26, -e), p(a1, 11.26, e), p(a0, 11.1, e)], '#8f969a', [0, 1, 0], { uv: DUZ }); A.dort([p(a0, 11, -e), p(a1, 11.16, -e), p(a1, 11.16, e), p(a0, 11, e)], '#f3f1e6', [0, -1, 0], { uv: U });
      if (!mobil) { for (const w of [e, -e]) A.dort([p(a0, 11, w), p(a1, 11.16, w), p(a1, 11.26, w), p(a0, 11.1, w)], '#8f969a', [q.tx * w, 0, q.tz * w], { uv: DUZ }); A.dort([p(a1, 11.16, -e), p(a1, 11.16, e), p(a1, 11.26, e), p(a1, 11.26, -e)], '#8f969a', [nx * y, 0, nz * y], { uv: DUZ }); }
      lambalar.push([r2(q.x + nx * 2.7 * y), r2(y0 + 11.05), r2(q.z + nz * 2.7 * y)]);
    }
  }
  // küçük çamlar (videoda refüjde seyrek): iki katlı koni; yalnız masaüstünde
  if (!mobil) for (const [a, b] of parca) for (let s = a + 24; s < b - 8; s += 61) { const k = Math.round(s), q = yolYeri(s, (rast(k, 6) - 0.5) * 1.2), A = sec(s), boy = 1.5 + rast(k, 7), y0 = yolY(yolYeri(s, yariEn(s) + 0.3).x, yolYeri(s, yariEn(s) + 0.3).z) + 0.15; if (yariEn(s) > 3.2 || direk.some((e) => Math.abs(e.s - s) < 2)) continue; for (const [h0, h1, r] of [[0.12, 0.62, 0.3], [0.42, 1, 0.21]]) for (let i = 0; i < 7; i++) { const f = i * 0.8976, g = f + 0.8976, m = f + 0.4488, u = [0.1, V.duz[0]]; ucgen(A, [q.x + Math.cos(f) * r * boy, y0 + h0 * boy, q.z + Math.sin(f) * r * boy], [q.x + Math.cos(g) * r * boy, y0 + h0 * boy, q.z + Math.sin(g) * r * boy], [q.x, y0 + h1 * boy, q.z], i % 2 ? '#3a4f35' : '#456040', [Math.cos(m), 0.4, Math.sin(m)], [u, u, u]); } }
  // boyalı orta şerit: iki düz çizgi, arada 6 m'de bir eğik çizgi (uydu)
  { const [a, b] = [BOYALI[0] + 2, BOYALI[1] - 3], bz = '#dcdad2', ser = (s, w0, w1, s2 = s) => { const y = (q) => [q.x, yolY(q.x, q.z) + 0.03, q.z]; return [y(yolYeri(s, w0)), y(yolYeri(s2, w1))]; }, W = 1.05;
    for (const y of [1, -1]) for (let s = a; s < b; s += 12) { const e = Math.min(b, s + 12), [p, q] = ser(s, W * y - 0.07, W * y + 0.07), [r, t] = ser(e, W * y - 0.07, W * y + 0.07); sec(s).dort([p, q, t, r], bz, [0, 1, 0], { uv: DUZ }); }
    for (let s = a + 3; s < b - 3; s += mobil ? 12 : 6) { if (Math.abs(s - TAK_S) < 5) continue; const [p, q] = ser(s, -W, W, s + 1.4), [r, t] = ser(s + 0.45, -W, W, s + 1.85); sec(s).dort([p, q, t, r], bz, [0, 1, 0], { uv: DUZ }); } }
  // ---- şehir giriş takı: üç ayak, geçit güvertesi, üstte kiriş; koyu gri kaplama ----
  const TO = yolYeri(TAK_S), TA = ag(TO.x, TO.z), KP = '#ffffff';
  { const P = (d, w, y) => { const [x, z] = takYer(d, w); return [x, y, z]; }, n1 = [-TO.tz, 0, TO.tx], n2 = [TO.tx, 0, TO.tz]; let Y0 = -1e9; for (let d = -9.7; d <= 9.7; d += 0.97) for (const w of [-2, 0, 2]) { const [x, z] = takYer(d, w); Y0 = Math.max(Y0, yolY(x, z)); }
    const yer = (d, w) => { const [x, z] = takYer(d, w); return zemin.y(x, z) - Y0; }, KU = (u) => u / 4.8; // kaplama: yatayda 4,8 m, dikeyde 2,2 m'de bir döner
    // d–y düzleminde dışbükey çokgen, w0–w1 arası kalınlık; yan yüzler 2,2 m'lik kaplama bantlarına bölünür
    const levhaKat = (y0, y1) => { const K = [y0]; for (let k = Math.floor(y0 / 2.2) + 1; k * 2.2 < y1 - 1e-6; k++) K.push(k * 2.2); K.push(y1); return K.slice(1).map((b, i) => [K[i], b]); }, KV = (y, a) => V.kaplama[0] + (V.kaplama[1] - V.kaplama[0]) * (y / 2.2 - Math.floor((a + 1e-6) / 2.2));
    const blok = (d0, d1, w0, w1, y0, y1, kap = true) => { const T = kap ? levhaKat(y0, y1) : [[y0, y1]];
      for (const [a, b] of T) { const v0 = kap ? KV(a, a) : V.duz[0], v1 = kap ? KV(b, a) : V.duz[1]; for (const w of [w0, w1]) TA.dort([P(d0, w, Y0 + a), P(d1, w, Y0 + a), P(d1, w, Y0 + b), P(d0, w, Y0 + b)], kap ? KP : CEL, n2.map((v) => v * (w === w1 ? 1 : -1)), { uv: [[KU(d0), v0], [KU(d1), v0], [KU(d1), v1], [KU(d0), v1]] }); for (const d of [d0, d1]) TA.dort([P(d, w0, Y0 + a), P(d, w1, Y0 + a), P(d, w1, Y0 + b), P(d, w0, Y0 + b)], kap ? KP : CEL, n1.map((v) => v * (d === d1 ? 1 : -1)), { uv: [[KU(w0), v0], [KU(w1), v0], [KU(w1), v1], [KU(w0), v1]] }); }
      TA.dort([P(d0, w0, Y0 + y1), P(d1, w0, Y0 + y1), P(d1, w1, Y0 + y1), P(d0, w1, Y0 + y1)], '#6d7276', [0, 1, 0], { uv: DUZ }); if (y0 > 1) TA.dort([P(d0, w0, Y0 + y0), P(d1, w0, Y0 + y0), P(d1, w1, Y0 + y0), P(d0, w1, Y0 + y0)], '#5d6266', [0, -1, 0], { uv: DUZ }); };
    const GU = 5.55, GUS = 6.1; // güvertenin altı ve üstü (yoldan)
    const [i0, i1] = [TAK.ic, TAK.dis];
    for (const y of [1, -1]) {
      const S = (a, b) => (y > 0 ? [a, b] : [-b, -a]), tab = Math.min(yer((i0 + 2) * y, 0), yer(i1 * y, 0), 0) - 0.4;
      blok(...S(i0, 14.6), -2.1, 2.1, tab, GUS); blok(...S(i0 + 0.2, 14.3), -2.1, 0.1, GUS, 8.7); // alt ve üst gövde
      { const p = [[14.6, tab], [i1, tab], [i1, 3.9], [14.6, GUS + 0.05]]; for (const [w0, w1] of [[1.75, 2.1], [-0.1, 0.25]]) { for (const [w, k] of [[w1, 1], [w0, -1]]) TA.dort(p.map(([d, h]) => P(d * y, w, Y0 + h)), KP, n2.map((v) => v * k), { uv: p.map(([d]) => [KU(d), 0]).map(([u], i) => [u, V.kaplama[0] + (V.kaplama[1] - V.kaplama[0]) * (i < 2 ? 0.02 : 0.98)]) }); TA.dort([P(14.6 * y, w0, Y0 + GUS + 0.05), P(14.6 * y, w1, Y0 + GUS + 0.05), P(i1 * y, w1, Y0 + 3.9), P(i1 * y, w0, Y0 + 3.9)], '#8d9294', [n1[0] * y, 1, n1[2] * y], { uv: DUZ }); TA.dort([P(i1 * y, w0, Y0 + tab), P(i1 * y, w1, Y0 + tab), P(i1 * y, w1, Y0 + 3.9), P(i1 * y, w0, Y0 + 3.9)], '#5b5f63', n1.map((v) => v * y), { uv: DUZ }); } } // merdiven korkuluğu duvarları
      const bas = mobil ? 7 : 16, m1 = 18.6, yb = yer(m1 * y, 1) + 0.05; for (let i = 0; i < bas; i++) { const a = i / bas, b = (i + 1) / bas, da = (14.2 + (m1 - 14.2) * a) * y, db = (14.2 + (m1 - 14.2) * b) * y, ha = Y0 + GUS + (yb - GUS) * a, hb = Y0 + GUS + (yb - GUS) * b; TA.dort([P(da, 0.25, ha), P(db, 0.25, ha), P(db, 1.75, ha), P(da, 1.75, ha)], '#9a9d9c', [0, 1, 0], { uv: DUZ }); TA.dort([P(db, 0.25, ha), P(db, 1.75, ha), P(db, 1.75, hb), P(db, 0.25, hb)], '#7f8382', n1.map((v) => v * y), { uv: DUZ }); }
      // başlık: dışa taşan, altı eğik
      const c = [[i0 - 0.1, 8.7], [14.5, 8.7], [i1 + 0.1, 9.7], [i1 + 0.1, 10.9], [i0 - 0.1, 10.9]], w0 = -2.35, w1 = 1.1; for (const [w, k] of [[w1, 1], [w0, -1]]) { const q = c.map(([d, h]) => P(d * y, w, Y0 + h)), n = n2.map((v) => v * k), u = c.map(([d, h]) => [KU(d), V.kaplama[0] + (V.kaplama[1] - V.kaplama[0]) * ((h - 8.7) / 2.2)]); TA.dort([q[0], q[1], q[2], q[4]], KP, n, { uv: [u[0], u[1], u[2], u[4]] }); ucgen(TA, q[2], q[3], q[4], KP, n, [u[2], u[3], u[4]]); }
      for (let i = 0; i < c.length; i++) { const [a, b] = [c[i], c[(i + 1) % c.length]], n = [(b[1] - a[1]) * n1[0] * y, a[0] - b[0], (b[1] - a[1]) * n1[2] * y]; TA.dort([P(a[0] * y, w0, Y0 + a[1]), P(b[0] * y, w0, Y0 + b[1]), P(b[0] * y, w1, Y0 + b[1]), P(a[0] * y, w1, Y0 + a[1])], i === 3 ? '#6d7276' : '#5b6064', i === 3 ? [0, 1, 0] : n, { uv: DUZ }); }
    }
    blok(-0.65, 0.65, -1.1, 0.7, -0.5, 10.9); // orta ayak, alçak beton adasında
    blok(-1, 1, -2.2, 2, -0.4, 0.22, false); for (const [w, y] of [[0.74, 1], [1.14, -1]]) levha(TA, TO, y, Y0 + 0.45, w);
    // güverte: iki yanda I kiriş, üstünde döşeme ve korkuluk; kiriş ve dikmeler
    const w0 = -0.35, w1 = 2.02; for (const w of [w0, w1]) { const k = w === w1 ? 1 : -1; TA.dort([P(-i0 - 0.3, w, Y0 + GU), P(i0 + 0.3, w, Y0 + GU), P(i0 + 0.3, w, Y0 + GUS), P(-i0 - 0.3, w, Y0 + GUS)], '#7d8387', n2.map((v) => v * k), { uv: DUZ }); for (const h of [GU + 0.04, GUS - 0.04]) TA.dort([P(-i0, w + 0.06 * k, Y0 + h - 0.05), P(i0, w + 0.06 * k, Y0 + h - 0.05), P(i0, w + 0.06 * k, Y0 + h + 0.05), P(-i0, w + 0.06 * k, Y0 + h + 0.05)], '#a3a9ac', n2.map((v) => v * k), { uv: DUZ }); }
    TA.dort([P(-i0 - 0.3, w0, Y0 + GUS), P(i0 + 0.3, w0, Y0 + GUS), P(i0 + 0.3, w1, Y0 + GUS), P(-i0 - 0.3, w1, Y0 + GUS)], '#83878a', [0, 1, 0], { uv: DUZ }); TA.dort([P(-i0 - 0.3, w0, Y0 + GU), P(i0 + 0.3, w0, Y0 + GU), P(i0 + 0.3, w1, Y0 + GU), P(-i0 - 0.3, w1, Y0 + GU)], '#54595d', [0, -1, 0], { uv: DUZ });
    const kor = mobil ? 5.5 : 1.83; for (const w of [w0 + 0.05, w1 - 0.05]) { for (const h of mobil ? [1.05] : [0.55, 1.05]) cubuk(TA, P(-i0, w, Y0 + GUS + h), P(i0, w, Y0 + GUS + h), 0.05, '#c3c8ca'); for (let d = -i0; d <= i0 + 0.01; d += kor) cubuk(TA, P(d, w, Y0 + GUS), P(d, w, Y0 + GUS + 1.05), 0.045, '#c3c8ca'); }
    for (const y of [1, -1]) blok(...(y > 0 ? [0.6, i0] : [-i0, -0.6]), -0.9, 0.55, 8.95, 10.05); // üst kiriş
    for (const y of [1, -1]) for (const d of [3.9, 7.7]) for (const w of [-0.3, 0.4]) cubuk(TA, P(d * y, w, Y0 + GUS), P(d * y, w, Y0 + 8.96), 0.2, '#b7bdc0');
    for (const y of [1, -1]) for (const [w, k] of [[0.6, 1], [-0.95, -1]]) agriYaz(TA, (q, h) => P(5.8 * y - q * k, w, Y0 + 9.13 + h), 0.6, '#e6e8e8', n2.map((v) => v * k), DUZ, 0.085);
    engel.push([...takYer(0, -1.7), ...takYer(0, 1.5), 0.75]); TA.kotlar = { yol: Y0, alt: Y0 + GU };
  }
  // ---- çelik üst geçit: kutu kiriş güverte, uçlarda ikiz kule ve germe çubukları, güverte yönünde merdiven ----
  const UA = ag(...UST.M), KUL = '#8b969d', KOYU = '#6f7a81';
  { const P = (a, w, y) => { const [x, z] = ustYer(a, w); return [x, y, z]; }, nw = [-UST.e[1], 0, UST.e[0]], ne = [UST.e[0], 0, UST.e[1]]; let Y0 = -1e9; for (let a = UST.B; a <= UST.D; a += 1) for (const w of [-1.2, 1.2]) { const [x, z] = ustYer(a, w), q = yolIzi(x, z); if (q && q.u < yariEn(q.s) + G) Y0 = Math.max(Y0, yolY(x, z)); }
    const W = 1.1, GU = 5.6, GUS = 6.35, [B, D] = [UST.B, UST.D], yer = (a, w = 0) => { const [x, z] = ustYer(a, w); return zemin.y(x, z) - Y0; };
    for (const y of [1, -1]) { UA.dort([P(B, W * y, Y0 + GU), P(D, W * y, Y0 + GU), P(D, W * y, Y0 + GUS), P(B, W * y, Y0 + GUS)], KUL, nw.map((v) => v * y), { uv: DUZ }); for (const h of [GU, GUS]) UA.dort([P(B, (W + 0.09) * y, Y0 + h - 0.05), P(D, (W + 0.09) * y, Y0 + h - 0.05), P(D, (W + 0.09) * y, Y0 + h + 0.05), P(B, (W + 0.09) * y, Y0 + h + 0.05)], '#a4aeb4', nw.map((v) => v * y), { uv: DUZ }); if (!mobil) for (let a = B + 1.5; a < D - 1; a += 1.5) UA.dort([P(a - 0.04, (W + 0.05) * y, Y0 + GU), P(a + 0.04, (W + 0.05) * y, Y0 + GU), P(a + 0.04, (W + 0.05) * y, Y0 + GUS), P(a - 0.04, (W + 0.05) * y, Y0 + GUS)], KOYU, nw.map((v) => v * y), { uv: DUZ }); }
    UA.dort([P(B, -W, Y0 + GUS), P(D, -W, Y0 + GUS), P(D, W, Y0 + GUS), P(B, W, Y0 + GUS)], '#7f8587', [0, 1, 0], { uv: DUZ }); UA.dort([P(B, -W, Y0 + GU), P(D, -W, Y0 + GU), P(D, W, Y0 + GU), P(B, W, Y0 + GU)], KOYU, [0, -1, 0], { uv: DUZ });
    const kork = (a0, h0, a1, h1) => { for (const y of [1, -1]) { const w = (W - 0.03) * y, n = Math.max(1, Math.round(Math.abs(a1 - a0) / (mobil ? 3 : 0.55))); cubuk(UA, P(a0, w, Y0 + h0 + 1.2), P(a1, w, Y0 + h1 + 1.2), 0.06, '#a9b2b7'); for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + (a1 - a0) * t, h = Y0 + h0 + (h1 - h0) * t; UA.dort([P(a - 0.025, w, h), P(a + 0.025, w, h), P(a + 0.025, w, h + 1.2), P(a - 0.025, w, h + 1.2)], '#a9b2b7', nw, { uv: DUZ, iki: true }); } } }; kork(B, GUS, D, GUS);
    for (const [a, y] of [[B, -1], [D, 1]]) { // y: merdivenin yönü (e boyunca)
      for (const w of [W + 0.24, -W - 0.24]) { const [x, z] = ustYer(a, w); cubuk(UA, [x, Y0 + yer(a, w) - 0.4, z], [x, Y0 + 10, z], 0.42, KUL, 0.42); engel.push([x, z, x, z, 0.36]); cubuk(UA, P(a - 0.2 * y, w, Y0 + 9.8), P(a - 8 * y, w * 0.86, Y0 + GUS), 0.09, '#a4aeb4'); cubuk(UA, P(a - 0.2 * y, w, Y0 + GU - 1.9), P(a - 1.9 * y, w * 0.86, Y0 + GU + 0.05), 0.3, KOYU); }
      cubuk(UA, P(a, -W - 0.24, Y0 + GU - 0.15), P(a, W + 0.24, Y0 + GU - 0.15), 0.3, KOYU);
      const L1 = UST.mer, a1 = a + L1 * y, y1 = yer(a1) + 0.05, bas = mobil ? 9 : 22, w = W - 0.1; for (let i = 0; i < bas; i++) { const p = a + (L1 * i * y) / bas, q = a + (L1 * (i + 1) * y) / bas, ha = Y0 + GUS + ((y1 - GUS) * i) / bas, hb = Y0 + GUS + ((y1 - GUS) * (i + 1)) / bas; UA.dort([P(p, -w, ha), P(q, -w, ha), P(q, w, ha), P(p, w, ha)], '#858c8f', [0, 1, 0], { uv: DUZ }); UA.dort([P(q, -w, ha), P(q, w, ha), P(q, w, hb), P(q, -w, hb)], '#6b7376', ne.map((v) => v * y), { uv: DUZ }); }
      for (const k of [1, -1]) UA.dort([P(a, W * k, Y0 + GUS - 0.4), P(a1, W * k, Y0 + y1 - 0.4), P(a1, W * k, Y0 + y1 + 0.12), P(a, W * k, Y0 + GUS + 0.12)], KUL, nw.map((v) => v * k), { uv: DUZ, iki: true });
      UA.dort([P(a, -W, Y0 + GUS - 0.4), P(a1, -W, Y0 + y1 - 0.4), P(a1, W, Y0 + y1 - 0.4), P(a, W, Y0 + GUS - 0.4)], KOYU, [0, -1, 0], { uv: DUZ }); kork(a, GUS, a1, y1);
      const [x0, z0] = ustYer(a + L1 * 0.62 * y), [x1, z1] = ustYer(a1); engel.push([x0, z0, x1, z1, W + 0.1]);
    }
    UA.kotlar = { yol: Y0, alt: Y0 + GU };
  }

  // ---- ağlar: 480 m'lik refüj parçaları uzakta çizilmez (LOD); tak ve üst geçit ayrı ----
  const tar = typeof document !== 'undefined', T = tar ? { yaz: girisDoku(false, mobil), kis: girisDoku(true, mobil), lamba: lambaDoku() } : {};
  const m = AYAR.malzeme?.('bina', { vertexColors: true, map: T.yaz ?? null, emissive: '#ffdca0', emissiveIntensity: 0, emissiveMap: T.lamba ?? null }, THREE) ?? new THREE.MeshStandardMaterial({ vertexColors: true, map: T.yaz ?? null, emissive: '#ffdca0', emissiveIntensity: 0, emissiveMap: T.lamba ?? null, roughness: 0.88 }); m.userData.outlineParameters = { visible: false };
  let ucgenS = 0, cizim = 0; const parcaU = [], UZAK = mobil ? 700 : 1300;
  for (const [i, A] of [...K, TA, UA].entries()) {
    if (!A.k) continue; const o = A.ag(m, i < K.length ? 'giris_refuj' : A === TA ? 'giris_tak' : 'giris_ustgecit'); o.receiveShadow = true; o.castShadow = !mobil; o.geometry.computeBoundingSphere(); ucgenS += A.i.length / 3; cizim++; parcaU.push({ ad: o.name, x: A.kok[0], z: A.kok[2], u: A.i.length / 3 });
    if (tar) o.onBeforeRender = () => { const t = globalThis.__agridaHavaU?.kar?.value > 0.35 ? T.kis : T.yaz; if (m.map !== t) m.map = t; }; // yalnız doku değişir
    const l = new THREE.LOD(); l.name = o.name + '_lod'; l.addLevel(o, 0); l.addLevel(new THREE.Object3D(), i < K.length ? UZAK : UZAK * 1.6); l.position.set(...A.kok); grup.add(l);
  }
  grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; }); grup.userData.lambalar = lambalar;

  // ---- sürüş yüzeyi (refüjün üstü) ve çarpışma (direk, ayak, merdiven) ----
  YUZ.sort((a, b) => a[0] - b[0]); const eskiY = zemin.yuzeyY, eskiE = zemin.engelMi, KE = new Map(), kare = (v) => Math.floor(v / 16);
  for (const e of engel) for (let i = kare(Math.min(e[0], e[2]) - 2); i <= kare(Math.max(e[0], e[2]) + 2); i++) for (let j = kare(Math.min(e[1], e[3]) - 2); j <= kare(Math.max(e[1], e[3]) + 2); j++) { const k = i * 65536 + j; (KE.get(k) ?? KE.set(k, []).get(k)).push(e); }
  const refujY = (x, z) => { const q = yolIzi(x, z); if (!q || q.u > yariEn(q.s) - 0.05 || q.u > 3.2 || !parca.some(([a, b]) => q.s > a && q.s < b)) return null; let a = 0, b = YUZ.length - 1; while (b - a > 1) { const o = (a + b) >> 1; if (YUZ[o][0] <= q.s) a = o; else b = o; } const t = Math.max(0, Math.min(1, (q.s - YUZ[a][0]) / (YUZ[b][0] - YUZ[a][0] || 1))), k = yariEn(q.s), v = (i) => YUZ[i][2] + ((YUZ[i][1] - YUZ[i][2]) * (q.d + k)) / (2 * k); return v(a) + (v(b) - v(a)) * t; };
  if (eskiY) zemin.yuzeyY = (x, z, ...k) => refujY(x, z) ?? eskiY.call(zemin, x, z, ...k);
  zemin.engelMi = (x, z, ...k) => { const l = KE.get(kare(x) * 65536 + kare(z)); if (l) for (const [a, b, c, d, r] of l) { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(a + dx * t - x, b + dz * t - z) < r + 0.1) return true; } return eskiE ? eskiE.call(zemin, x, z, ...k) : false; };
  let son = -1; const geceAyarla = (g = 0) => { const v = Math.round(g * 20) / 20; if (v !== son) { son = v; m.emissiveIntensity = v * 2.4; } }; geceAyarla(0);
  return { grup, geceAyarla, lambalar, engel, kotlar: { tak: TA.kotlar, ust: UA.kotlar }, sayi: { cizim, ucgen: ucgenS, parcalar: parcaU, uzak: UZAK } };
}

// ================= Hanibaba Bulvarı: kırmızı sivri çatılı sekizgen cam bina ve tahıl siloları =================
const KM = { x: -694.3, z: 45.6, R: 26.4, sacak: 12, tepe: 26.5 }, AP = KM.R * Math.cos(Math.PI / 8), YK = KM.R * Math.sin(Math.PI / 8); // köşe yarıçapı, saçak ve tepe yüksekliği; yüz ortası uzaklığı, yarım yüz
const SILO = { bati: [31.2, 39.8, 48.4, 56.8, 65.3].map((z) => [-493.6, z]), dogu: [30.8, 39.4, 47.9, 56.3, 64.8].map((z) => [-485.2, z]), r: 3.95, boy: 18, kule: [-489.4, 61], merdiven: [-480.1, 63.6] };
const SUNDURMA = [-494, 69.6, -484.2, 74.6], KULUBE = [-497, 91.4, -491.4, 95.1], DEPO = [[-479.2, 24.8, -473.4, 33.4], [-479, 35.6, -473.8, 43.8], [-479, 45.6, -471.8, 58.4]]; // [x0, z0, x1, z1]: önündeki sac sundurma, bekçi kulübesi, doğudaki alçak yapılar
export const KULTUR_YER = [{ x: KM.x, z: KM.z, r: 60 }, { x: -487, z: 55, r: 45 }];
const kose8 = (r, i) => [KM.x + r * Math.cos(((i + 0.5) * Math.PI) / 4), KM.z + r * Math.sin(((i + 0.5) * Math.PI) / 4)], dikd = ([a, b, c, d], p = 0) => [a - p, b - p, c + p, b - p, c + p, d + p, a - p, d + p];
const ALAN = [SILO.bati[0][0] - SILO.r, SILO.dogu[0][1] - SILO.r, SILO.dogu[0][0] + SILO.r, SILO.bati[4][1] + SILO.r]; // siloların oturduğu dikdörtgen
export function kulturVeri(sehir) {
  if (!Array.isArray(sehir?.binalar) || sehir.binalar.some((b) => b.id === 'ozel-kultur')) return 0;
  const T = [['kultur', Array.from({ length: 8 }, (_, i) => kose8(KM.R, i)).flat()], ['silo', dikd(ALAN)], ['silo-sundurma', dikd(SUNDURMA)], ['silo-kulube', dikd(KULUBE)], ...DEPO.map((q, i) => ['silo-depo' + i, dikd(q)])];
  const n0 = sehir.binalar.length; sehir.binalar = sehir.binalar.filter((b) => { if (!b.p || b.p.length < 6) return true; const [x, z] = orta(b.p); return !(Math.hypot(x - KM.x, z - KM.z) < 14 || (x > -499 && x < -471 && z > 24 && z < 78)); }); const silinen = n0 - sehir.binalar.length;
  for (const [ad, p] of T) sehir.binalar.push({ id: 'ozel-' + ad, p: p.map(r1), kat: 0, tarihi: 0, osm: 0, ozel: true });
  const dolu = (x, z) => Math.hypot(x - KM.x, z - KM.z) < KM.R + 2.5 || (Math.abs(x + 694.3) < 9 && z > 69 && z < 78) || T.slice(1).some(([, p]) => x > p[0] - 0.6 && x < p[2] + 0.6 && z > p[1] - 0.6 && z < p[5] + 0.6);
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !dolu(x, z));
  if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => { const p = w.p ?? w; for (let i = 2; i < p.length; i += 2) for (let k = 0; k <= 12; k++) if (dolu(p[i - 2] + ((p[i] - p[i - 2]) * k) / 12, p[i - 1] + ((p[i + 1] - p[i - 1]) * k) / 12)) return false; return true; });
  return silinen;
}
export const kulturBos = (x, z) => Math.hypot(x - KM.x, z - KM.z) < KM.R + 9 || (x > -500 && x < -470 && z > 22 && z < 97);

// ---- dokular ----
const zar = (t) => () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
function panelDoku() { const [c, g] = tuval(128), r = zar(3); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = 240 + Math.round(r() * 14); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * 64, j * 64, 64, 64); } g.fillStyle = 'rgba(40,10,14,0.55)'; for (const k of [0, 64]) { g.fillRect(k, 0, 1.6, 128); g.fillRect(0, k, 128, 1.6); } return dokuYap(c); } // 3,4 × 2,6 m: kompozit levha
function camDoku() { const [c, g] = tuval(128), r = zar(9), q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#b4c3ca'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 2; i++) { g.fillStyle = `rgba(20,50,70,${0.06 + r() * 0.2})`; g.fillRect(i * 64, 0, 64, 128); } g.fillStyle = '#39474f'; for (const k of [0, 64]) g.fillRect(k, 0, 3, 128); return dokuYap(c); } // 3 m: iki cam
function sacDoku() { // üst yarı düz, alt yarı 1,2 m'de dört oluklu sac (yatayda döner)
  const [c, g] = tuval(128); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 4; i++) { const q = g.createLinearGradient(i * 32, 0, i * 32 + 32, 0); q.addColorStop(0, '#9a9a9a'); q.addColorStop(0.14, '#ffffff'); q.addColorStop(0.3, '#d8d8d8'); q.addColorStop(1, '#cfcfcf'); g.fillStyle = q; g.fillRect(i * 32, 64, 32, 64); } const d = dokuYap(c); d.wrapT = THREE.ClampToEdgeWrapping; return d;
}
function celikDoku(mobil) { // silo sacı: 6,2 m × 2,25 m (bir halka); derz, perçin, pas akıntısı
  const k = mobil ? 1 : 2, [c, g] = tuval(256 * k, 128 * k), r = zar(21); g.scale(k, k); g.fillStyle = '#94989a'; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 130; i++) { const v = r() < 0.5 ? '232,234,234' : '112,112,110'; g.fillStyle = `rgba(${v},${0.05 + r() * 0.13})`; g.fillRect(r() * 256, r() * 60, 2 + r() * 14, 40 + r() * 80); }
  for (let i = 0; i < 26; i++) { const x = r() * 256, q = g.createLinearGradient(0, 4, 0, 40 + r() * 80); q.addColorStop(0, `rgba(104,66,38,${0.25 + r() * 0.35})`); q.addColorStop(1, 'rgba(110,74,46,0)'); g.fillStyle = q; g.fillRect(x, 4, 1.5 + r() * 5, 124); }
  g.fillStyle = 'rgba(58,56,54,0.85)'; g.fillRect(0, 0, 256, 3); g.fillStyle = 'rgba(240,240,240,0.5)'; g.fillRect(0, 3, 256, 1.6); g.fillStyle = 'rgba(70,68,66,0.45)'; for (const x of [0, 128]) g.fillRect(x, 0, 1.4, 128); return dokuYap(c);
}
const SV = { duz: [0.62, 0.9], sac: [0.03, 0.47] };

export function kulturKur(zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(); grup.name = 'merkez_kultur'; const Y = (x, z) => zemin.y(x, z), UST_Y = [0, 1, 0], KU = [[0.1, SV.duz[0]], [0.4, SV.duz[0]], [0.4, SV.duz[1]], [0.1, SV.duz[1]]];
  // ---- sekizgen bina ----
  const kotlar = Array.from({ length: 8 }, (_, i) => Y(...kose8(KM.R, i))), T0 = Math.min(...kotlar) - 0.6, Z0 = Math.max(...kotlar.slice(0, 4)) + 0.95, KOK = [KM.x, Z0, KM.z], P = Object.assign(new Ag(1), { kok: KOK }), C = Object.assign(new Ag(1), { kok: KOK }), S = Object.assign(new Ag(1), { kok: KOK });
  const KIR = '#c4222f', CAM = '#3f93bd', CATI = '#93323b', hw = (y) => (y <= KM.sacak ? YK : (YK * (KM.tepe - y)) / (KM.tepe - KM.sacak));
  const SIRA = [[0.35, 4.3], [9.6, 11.8], [13.7, 15.7], [17.4, 19.2], [20.8, 22.2]]; // cam kuşaklar (yerden)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, n = [Math.cos(a), 0, Math.sin(a)], t = [-n[2], n[0]], on = i === 2, W = (q, y, e = 0) => [KM.x + n[0] * (AP + e) + t[0] * q, Z0 + y, KM.z + n[2] * (AP + e) + t[1] * q]; // i = 2: güney yüzü (giriş)
    const pn = (A, q, renk) => A.dort(q.map(([x, y]) => W(x, y)), renk, n, { uv: q.map(([x, y]) => (A === C ? [x / 3 + 0.5, (y - q[0][1]) / (q[2][1] - q[0][1])] : [x / 3.4 + 0.5, y / 2.6])) });
    let y0 = T0 - Z0; const serit = (b) => { for (const [p, q] of y0 < KM.sacak && b > KM.sacak ? [[y0, KM.sacak], [KM.sacak, b]] : [[y0, b]]) pn(P, [[-hw(p), p], [hw(p), p], [hw(q), q], [-hw(q), q]], KIR); y0 = b; };
    for (const [k, [p, q]] of SIRA.entries()) {
      serit(p); const g = k < 2 ? YK - 0.45 : hw(q) - 0.55; for (const s of [1, -1]) pn(P, [[g * s, p], [hw(p) * s, p], [hw(q) * s, q], [g * s, q]], KIR);
      if (on && !k) { for (const [x0, x1] of [[-g, -3], [3, g]]) pn(C, [[x0, p], [x1, p], [x1, q], [x0, q]], CAM); pn(P, [[-3, 2.75], [3, 2.75], [3, q], [-3, q]], KIR); pn(C, [[-2.85, p - 0.3], [2.85, p - 0.3], [2.85, 2.7], [-2.85, 2.7]], '#5b7480'); for (const x of [-3, -1.5, 0, 1.5, 3]) cubuk(S, W(x, 0, 0.05), W(x, 2.75, 0.05), 0.12, '#eceeee', 0.12, KU); cubuk(S, W(-3, 2.75, 0.05), W(3, 2.75, 0.05), 0.12, '#eceeee', 0.12, KU); }
      else pn(C, [[-g, p], [g, p], [g, q], [-g, q]], CAM); y0 = q;
    }
    ucgen(P, W(-hw(y0), y0), W(hw(y0), y0), W(0, KM.tepe), KIR, n, [[0, 0], [1, 0], [0.5, 1]].map(([u, v]) => [u * 2, v * 1.6]));
    // çatı: tepe noktasından yüzün tepesine düz mahya, iki yanda köşeye inen eğik düzlem; kenarda kırmızı alın
    const O = [KM.x, Z0 + KM.tepe + 0.25, KM.z], M = W(0, KM.tepe + 0.25, 0.7), u0 = AP + 0.7;
    for (const s of [1, -1]) { const e = a + (s * Math.PI) / 8, R = KM.R + 0.75, Ks = [KM.x + R * Math.cos(e), Z0 + KM.sacak - 0.35, KM.z + R * Math.sin(e)], d = [n[0] + t[0] * s * 1.4, 1, n[2] + t[1] * s * 1.4]; ucgen(S, O, M, Ks, CATI, d, [[0, SV.sac[1]], [u0 / 1.2, SV.sac[1]], [(AP + 0.6) / 1.2, SV.sac[0]]], true); const alt = (q) => [q[0], q[1] - 0.6, q[2]]; S.dort([M, Ks, alt(Ks), alt(M)], '#b5202c', n, { uv: KU, iki: true }); }
  }
  // giriş sahanlığı, basamaklar, iki yanda rampa; cephede yalnız şehrin adı
  { const z1 = KM.z + AP, alt = (x, z) => Y(x, z) - 0.3, q = (x, y, z) => [KM.x + x, y, z], kut = (x0, x1, za, zb, y, renk) => { S.dort([q(x0, y, za), q(x1, y, za), q(x1, y, zb), q(x0, y, zb)], renk, UST_Y, { uv: KU }); const y0 = alt(KM.x + (x0 + x1) / 2, zb); S.dort([q(x0, y0, zb), q(x1, y0, zb), q(x1, y, zb), q(x0, y, zb)], '#8b8a86', [0, 0, 1], { uv: KU }); for (const [x, s] of [[x0, -1], [x1, 1]]) S.dort([q(x, y0, za), q(x, y0, zb), q(x, y, zb), q(x, y, za)], '#8b8a86', [s, 0, 0], { uv: KU }); };
    kut(-4.4, 4.4, z1, z1 + 2.4, Z0, '#a5a39d'); const yer = Y(KM.x, z1 + 4.6), n = Math.max(1, Math.round((Z0 - yer) / 0.17)); for (let i = 1; i < n; i++) kut(-3.6, 3.6, z1 + 2.4 + (i - 1) * 0.34, z1 + 2.4 + i * 0.34, Z0 - ((Z0 - yer) * i) / n, '#a5a39d');
    for (const s of [1, -1]) { const a = q(4.4 * s, Z0, z1 + 0.4), b = q(12.5 * s, Y(KM.x + 12.5 * s, z1 + 1.4) + 0.05, z1 + 0.4), k = ([x, y, z], d, h = 0) => [x, y + h, z + d]; S.dort([a, b, k(b, 1.8), k(a, 1.8)], '#a5a39d', UST_Y, { uv: KU }); S.dort([k(a, 1.8), k(b, 1.8), k(b, 1.8, -0.5), k(a, 1.8, -1.6)], '#8b8a86', [0, 0, 1], { uv: KU }); cubuk(S, k(a, 1.75, 0.95), k(b, 1.75, 0.95), 0.06, '#c23a44', 0.06, KU); for (let i = 0; i <= (mobil ? 2 : 6); i++) { const t = i / (mobil ? 2 : 6), o = [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * t); cubuk(S, k(o, 1.75), k(o, 1.75, 0.95), 0.045, '#c23a44', 0.045, KU); } }
    agriYaz(S, (x, y) => [KM.x + x, Z0 + 6.4 + y, z1 + 0.07], 1.25, '#e9ecee', [0, 0, 1], KU, 0.085);
    // sahanlığa, basamaklara ve rampalara çıkılır (yoksa oyuncu bir metre betonun içinde yürüyordu); rampa korkuluğu ve silonun merdiven kulesi katı
    const ucY = [-1, 1].map((s) => Y(KM.x + 12.5 * s, z1 + 1.4) + 0.05), eskiY = zemin.yuzeyY, kapi = (x, z) => { const a = Math.abs(x - KM.x), v = z - z1; if (a > 12.5 || v < -0.6 || v > 2.4 + n * 0.34) return null; if (a <= 4.4 && v <= 2.4) return Z0; if (v > 2.4) return a <= 3.6 ? Z0 - ((Z0 - yer) * Math.ceil((v - 2.4) / 0.34)) / n : null; return v >= 0.4 && v <= 2.2 ? Z0 + ((ucY[x < KM.x ? 0 : 1] - Z0) * (a - 4.4)) / 8.1 : null; };
    if (eskiY) zemin.yuzeyY = (x, z, ...k) => { const e = eskiY.call(zemin, x, z, ...k), y = kapi(x, z); return y === null ? e : Math.max(e, y); };
    inceEngelEkle(zemin, { kutu: [...[-1, 1].map((s) => [KM.x + 8.45 * s, z1 + 2.15, Math.PI / 2, 0.06, 4.05]), [...SILO.merdiven, 0, 1.05, 1.05]] }); }

  // ---- tahıl siloları ----
  const SK = [-487, Y(-487, 50), 52], E = Object.assign(new Ag(1), { kok: SK }), D = Object.assign(new Ag(1), { kok: SK }), n = mobil ? 12 : 22, SY = Math.max(...[...SILO.bati, ...SILO.dogu].map((q) => Y(...q)));
  const silindir = (A, [x, z], r0, r1, y0, y1, m, renk, uv, yat = 0) => { _r.set(renk); for (let i = 0; i <= m; i++) { const f = (i / m) * Math.PI * 2, c = Math.cos(f), s = Math.sin(f), l = Math.hypot(1, yat); for (const [r, y, j] of [[r0, y0, 0], [r1, y1, 1]]) { A.p.push(x + c * r, y, z + s * r); A.n.push(c / l, yat / l, s / l); A.c.push(_r.r, _r.g, _r.b); A.u.push(...uv(i / m, j)); } } const k = A.k; for (let i = 0; i < m; i++) { const a = k + i * 2; A.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } A.k += (m + 1) * 2; };
  for (const [j, q] of [...SILO.bati, ...SILO.dogu].entries()) {
    const y0 = Y(...q) - 0.5, y1 = SY + SILO.boy, h = y1 - y0, kay = rast(j, 1); silindir(E, q, SILO.r, SILO.r, y0, y1, n, '#ffffff', (u, v) => [u * 4 + kay, v ? h / 2.25 : 0]);
    silindir(E, q, SILO.r + 0.12, 0.35, y1 - 0.05, y1 + 1.7, n, j === 4 || j === 9 ? '#c3c8c8' : '#c9b9a6', (u, v) => [u * 4, v ? 0.92 : 0.12], SILO.r / 1.75); silindir(E, q, 0.35, 0.02, y1 + 1.65, y1 + 1.95, 6, '#a8a29a', () => [0.3, 0.5], 1.2);
  }
  { const [kx, kz] = SILO.kule, y1 = SY + SILO.boy, b = y1 + 1.5; silindir(E, SILO.kule, 3.1, 3.1, b, b + 10.2, n, '#ffffff', (u, v) => [u * 3, v * 4.5]); silindir(E, SILO.kule, 3.2, 0.02, b + 10.2, b + 10.9, n, '#b9bdbd', (u, v) => [u * 3, v ? 0.9 : 0.15], 4.5); silindir(E, SILO.kule, 1.2, 3.1, b - 1.6, b, n, '#8f9393', (u, v) => [u * 2, v ? 0.9 : 0.15], -1.2);
    for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) cubuk(D, [kx + a * 2.1, y1 - 3, kz + c * 2.1], [kx + a * 2.1, b + 0.2, kz + c * 2.1], 0.22, '#6e7376', 0.22, KU); cubuk(D, [kx, b + 10.8, kz], [kx, b + 13.4, kz], 0.06, '#8b8f91', 0.06, KU);
    const hx = kx + 4.5; silindir(E, [hx, kz], 1.15, 1.15, b + 7.2, b + 8.4, mobil ? 8 : 12, '#dfe2e2', (u, v) => [u, v ? 0.9 : 0.15]); silindir(E, [hx, kz], 0.16, 1.15, b + 5.2, b + 7.2, mobil ? 8 : 12, '#c3c6c6', (u, v) => [u, v ? 0.9 : 0.15], -0.5); silindir(E, [hx, kz], 1.2, 0.05, b + 8.4, b + 8.8, mobil ? 8 : 12, '#cfd3d3', (u, v) => [u, v ? 0.9 : 0.15], 2.6); cubuk(D, [hx, b + 5.3, kz], [hx - 0.6, y1 + 0.8, kz + 0.6], 0.2, '#a5a9aa', 0.2, KU); cubuk(D, [kx + 2.6, b + 7.6, kz], [hx, b + 7.6, kz], 0.25, '#8b8f91', 0.25, KU);
    cubuk(D, [kx, y1 + 1.25, SILO.bati[0][1] - 2], [kx, y1 + 1.25, kz - 2.2], 1.1, '#9ba4a8', 1.3, KU); // iki sıranın ortasındaki taşıyıcı galeri
    // yan merdiven kulesi
    const [mx, mz] = SILO.merdiven, my = Y(mx, mz) - 0.3, H1 = y1 + 1.2, kat = 8, m = 0.95; for (const a of [m, -m]) for (const c of [m, -m]) cubuk(D, [mx + a, my, mz + c], [mx + a, H1 + 2.2, mz + c], 0.12, '#6b7276', 0.12, KU);
    for (let i = 1; i <= kat; i++) { const y = my + ((H1 - my) * i) / kat, y0 = my + ((H1 - my) * (i - 1)) / kat, s = i % 2 ? 1 : -1; D.dort([[mx - m, y, mz - m], [mx + m, y, mz - m], [mx + m, y, mz + m], [mx - m, y, mz + m]].map(([x, h, z]) => [x, h, s > 0 ? z * 0.5 + (mz + m) * 0.5 : z * 0.5 + (mz - m) * 0.5]), '#7b8285', UST_Y, { uv: KU, iki: true }); if (!mobil) { cubuk(D, [mx + m, y0, mz - m * s], [mx + m, y, mz + m * s], 0.07, '#6b7276', 0.07, KU); cubuk(D, [mx - m, y0, mz - m * s], [mx - m, y, mz + m * s], 0.07, '#6b7276', 0.07, KU); D.dort([[mx - 0.45, y0, mz - m * s], [mx + 0.45, y0, mz - m * s], [mx + 0.45, y, mz + m * s], [mx - 0.45, y, mz + m * s]], '#868d90', [0, 1, -s], { uv: KU, iki: true }); } }
    for (const s of [1, -1]) D.dort([[mx - m - 0.3, H1 + 2.2, mz + (m + 0.3) * s], [mx + m + 0.3, H1 + 2.2, mz + (m + 0.3) * s], [mx + m + 0.3, H1 + 2.9, mz], [mx - m - 0.3, H1 + 2.9, mz]], '#7f878b', [0, 1, s], { uv: KU, iki: true }); }
  // beşik çatılı yapı: mahya z (k = 1) ya da x yönünde; sac: duvarı oluklu
  const ev = ([x0, z0, x1, z1], h, th, k, duvar, cati, sac, alt) => {
    const y0 = Math.min(Y(x0, z0), Y(x1, z0), Y(x1, z1), Y(x0, z1)) - 0.4, yb = Math.max(Y(x0, z0), Y(x1, z1)) + h, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, UV = (a, b) => (sac ? [[a / 1.2, SV.sac[0]], [b / 1.2, SV.sac[0]], [b / 1.2, SV.sac[1]], [a / 1.2, SV.sac[1]]] : KU);
    const yuz = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), uc = k ? Math.abs(d[2]) > 0.5 : Math.abs(d[0]) > 0.5; D.dort([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], yb, b[1]], [a[0], yb, a[1]]], duvar, d, { uv: UV(0, l) }); if (alt) D.dort([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y0 + 1, b[1]], [a[0], y0 + 1, a[1]]].map(([x, y, z]) => [x + d[0] * 0.04, y, z + d[2] * 0.04]), alt, d, { uv: KU }); if (uc) ucgen(D, [a[0], yb, a[1]], [b[0], yb, b[1]], [(a[0] + b[0]) / 2, yb + th, (a[1] + b[1]) / 2], duvar, d, sac ? [[0, SV.sac[0]], [l / 1.2, SV.sac[0]], [l / 2.4, SV.sac[1]]] : [KU[0], KU[1], KU[2]]); };
    yuz([x0, z1], [x1, z1], [0, 0, 1]); yuz([x0, z0], [x1, z0], [0, 0, -1]); yuz([x1, z0], [x1, z1], [1, 0, 0]); yuz([x0, z0], [x0, z1], [-1, 0, 0]);
    const e = 0.35, ye = yb - (th * e) / ((k ? x1 - x0 : z1 - z0) / 2); for (const s of [1, -1]) { const q = k ? [[mx + s * ((x1 - x0) / 2 + e), ye, z0 - e], [mx + s * ((x1 - x0) / 2 + e), ye, z1 + e], [mx, yb + th, z1 + e], [mx, yb + th, z0 - e]] : [[x0 - e, ye, mz + s * ((z1 - z0) / 2 + e)], [x1 + e, ye, mz + s * ((z1 - z0) / 2 + e)], [x1 + e, yb + th, mz], [x0 - e, yb + th, mz]], l = (k ? z1 - z0 : x1 - x0) + 2 * e; D.dort(q.map(([x, y, z]) => [x, y + 0.06, z]), cati, k ? [s, 1, 0] : [0, 1, s], { uv: [[0, SV.sac[0]], [l / 1.2, SV.sac[0]], [l / 1.2, SV.sac[1]], [0, SV.sac[1]]], iki: true }); }
    return { y0: y0 + 0.4, yb };
  };
  { const [x0, , x1, z1] = SUNDURMA, o = ev(SUNDURMA, 5.6, 2.9, 1, '#a9bccb', '#b9c6cf', true), z = z1 + 0.05, k = (a, b, c, d, renk, e = 0) => D.dort([[a, c, z + e], [b, c, z + e], [b, d, z + e], [a, d, z + e]], renk, [0, 0, 1], { uv: KU }); k(x0 + 5.4, x1 - 0.7, o.y0, o.y0 + 3.3, '#93a6b4'); cubuk(D, [x0 + 5.2, o.y0 + 3.5, z + 0.35], [x1 - 0.6, o.y0 + 3.5, z + 0.35], 0.7, '#7f8f9a', 0.14, KU); cubuk(D, [x0 + 5.2, o.y0 + 4.5, z + 0.66], [x1 - 0.6, o.y0 + 4.5, z + 0.66], 0.06, '#7f8f9a', 0.06, KU); for (const x of [x0 + 5.2, (x0 + x1) / 2 + 2.3, x1 - 0.6]) cubuk(D, [x, o.y0 + 3.5, z + 0.66], [x, o.y0 + 4.5, z + 0.66], 0.06, '#7f8f9a', 0.06, KU);
    const q = [x1 - 2.4, SUNDURMA[1] + 1.4], y = Y(...q); silindir(D, q, 1.55, 1.55, y + 4, y + 9.4, mobil ? 8 : 14, '#a8b0b3', (u, v) => [u * 8, v ? SV.sac[1] : SV.sac[0]]); silindir(D, q, 1.65, 0.1, y + 9.4, y + 10.3, mobil ? 8 : 14, '#b4bcbf', (u, v) => [u * 8, v ? SV.sac[1] : SV.sac[0]], 1.7); } // sundurmanın arkasındaki küçük oluklu silo
  { const [x0, , x1, z1] = KULUBE, o = ev(KULUBE, 2.9, 0.95, 0, '#e8e3d3', '#ccd8dc', false), pen = (a, b, c, d) => { for (const [e, renk, h] of [[0.14, '#1f6b3c', 0.03], [0, '#33424a', 0.06]]) D.dort([[a - e, o.y0 + c - e, z1 + h], [b + e, o.y0 + c - e, z1 + h], [b + e, o.y0 + d + e, z1 + h], [a - e, o.y0 + d + e, z1 + h]], renk, [0, 0, 1], { uv: KU }); }; pen(x0 + 0.8, x0 + 2.2, 0.9, 2.3); pen(x1 - 1.6, x1 - 0.7, 0.15, 2.3); for (const x of [x0, x1]) cubuk(D, [x, o.y0 - 0.3, z1], [x, o.yb, z1], 0.3, '#1f6b3c', 0.3, KU); }
  for (const q of DEPO) { const o = ev(q, 3, 1.1, 1, '#ece9dc', '#d9d6cd', false, '#2b7045'), [x0, z0, , z1] = q; for (let z = z0 + 1.6; z < z1 - 1; z += 2.7) D.dort([[x0 - 0.05, o.y0 + 1.25, z - 0.5], [x0 - 0.05, o.y0 + 1.25, z + 0.5], [x0 - 0.05, o.y0 + 2.35, z + 0.5], [x0 - 0.05, o.y0 + 2.35, z - 0.5]], '#33424a', [-1, 0, 0], { uv: KU }); }

  const tar = typeof document !== 'undefined', T = tar ? { panel: panelDoku(), cam: camDoku(), sac: sacDoku(), celik: celikDoku(mobil) } : {}, mal = (o) => { const m = AYAR.malzeme?.('bina', o, THREE) ?? new THREE.MeshStandardMaterial({ roughness: 0.88, ...o }); m.userData.outlineParameters = { visible: false }; return m; };
  const pm = mal({ vertexColors: true, map: T.panel ?? null }), sm = mal({ vertexColors: true, map: T.sac ?? null }), em = mal({ vertexColors: true, map: T.celik ?? null }); pm.roughness = 0.5; em.roughness = 0.55;
  const cm = new THREE.MeshStandardMaterial({ vertexColors: true, map: T.cam ?? null, roughness: 0.14, metalness: 0.4, emissive: '#ffdfa8', emissiveIntensity: 0, emissiveMap: T.cam ?? null }); cm.userData.outlineParameters = { visible: false };
  for (const [A, m, ad] of [[P, pm, 'panel'], [C, cm, 'cam'], [S, sm, 'cati'], [E, em, 'silo'], [D, sm, 'silo_yapi']]) { const o = A.ag(m, 'kultur_' + ad); o.position.set(...A.kok); o.receiveShadow = true; o.castShadow = !mobil && A !== C; o.geometry.computeBoundingSphere(); grup.add(o); }
  grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });
  let son = -1; const geceAyarla = (g = 0) => { const v = Math.round(g * 20) / 20; if (v !== son) { son = v; cm.emissiveIntensity = v * 0.4; } }; geceAyarla(0);
  return { grup, geceAyarla, sayi: { cizim: grup.children.length, ucgen: grup.children.reduce((t, o) => t + o.geometry.index.count / 3, 0) } };
}
