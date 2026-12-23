// Tendürek Dağı: ortak sabitler ve yardımcılar (saf sayı; THREE yok, tarayıcısız da çalışır). Bölgenin kurucusu tendurek.js.
// Yükselti: Copernicus GLO-30 (araclar/tendurek-veri.mjs → veri/tendurek.bin, 40 m). Krater ve göl ölçüleri bu veriden çıkarıldı.
// Resmî yükseklik 3.533 m: MTA, Türkiye Volkanları (https://www.mta.gov.tr/turkvolc/en/tendurek); yükselti verisinde zirve 3.527 m.
export const TENDUREK = { x: -21960, z: 18280, yukle: 9500, birak: 12500 }; // zirve; oyuncu "yukle" metreden yakınken kurulur, "birak"tan uzakta silinir
export const TENDUREK_KUTU = { x0: -27600, z0: 12400, x1: -15400, z1: 24600, dx: 40, dz: 40, nx: 306, nz: 306 }; // meta.json ekler.tendurek ile aynı
// Büyük krater: 249 m derin, ~75 ha kapalı çukur (dip 3.140 m, en alçak ağız 3.388 m). Kutu 40 m'lik ızgara çizgilerine hizalı: ince ağ buraya kurulur (tendurek-krater.js)
export const KRATER = { x: -22604, z: 18410, dip: { x: -22620, z: 18500, y: 3139.6 }, agizY: 3388.4, x0: -23400, z0: 17600, x1: -21800, z1: 19200 };
// Küçük Tendürek krateri ve içindeki göl (OSM gölet çokgeni: veri/koyler.json sular; su x −18351…−17987, z 17184…17417)
export const GOL = { x: -18169, z: 17301, r: 210, y: 3179.5, krater: { x: -18136, z: 17328, r: 480, agizY: 3191.6 } };
// Göle çıkan gerçek toprak yol (OSM): asfalttan (−12407, 14054) virajlarla göl kraterinin kenarına
export const YOL_UCU = { x: -17675, z: 17208 };
export const NOKTALAR = {
  gol:    { ad: 'Tendürek Krater Gölü',        x: -17607, z: 17250, yon: -1.5, arac: true }, // krater sırtının düzlüğü (yolun ucunda yan eğim %30)
  krater: { ad: 'Tendürek Krateri (park)',     x: -22094, z: 17578, yon: -1.286, arac: true },
  zirve:  { ad: 'Tendürek Zirvesi (3.533 m)',  x: -21960, z: 18280, yon: -1.6, arac: false },
};
export const kutuda = (b, x, z, pay = 0) => x >= b.x0 + pay && x <= b.x1 - pay && z >= b.z0 + pay && z <= b.z1 - pay;
export const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const rastgele = (s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// yumuşak değer gürültüsü −1..1 (x, z metre; ölçeği çağıran verir)
const _h = (i, j) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const gurultu = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return ((_h(i, j) * (1 - a) + _h(i + 1, j) * a) * (1 - b) + (_h(i, j + 1) * (1 - a) + _h(i + 1, j + 1) * a) * b) * 2 - 1; };
// ızgarada (Uint8/Float32, TENDUREK_KUTU düzeni) çift doğrusal okuma
export const izgaraOku = (D, x, z, b = TENDUREK_KUTU) => { const fx = Math.min(b.nx - 1.001, Math.max(0, (x - b.x0) / b.dx)), fz = Math.min(b.nz - 1.001, Math.max(0, (z - b.z0) / b.dz)), i = Math.floor(fx), j = Math.floor(fz), t = fx - i, u = fz - j, k = j * b.nx + i; return (D[k] * (1 - t) + D[k + 1] * t) * (1 - u) + (D[k + b.nx] * (1 - t) + D[k + b.nx + 1] * t) * u; };
// yol uzaklığı: yollar [{ n: [[x, z], …], gen }] → (x, z) yolun kenarına kaç metre (içindeyse eksi); 60 m'den uzaksa 60
export function yolUzaklikKur(yollar) {
  const H = 64, K = new Map(); for (const y of yollar) for (let i = 1; i < y.n.length; i++) { const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], s = [ax, az, bx, bz, y.gen / 2]; for (let a = Math.floor((Math.min(ax, bx) - 60) / H); a <= Math.floor((Math.max(ax, bx) + 60) / H); a++) for (let c = Math.floor((Math.min(az, bz) - 60) / H); c <= Math.floor((Math.max(az, bz) + 60) / H); c++) { const k = a * 65536 + c; (K.get(k) ?? K.set(k, []).get(k)).push(s); } }
  return (x, z) => { let en = 60; for (const [ax, az, bx, bz, w] of K.get(Math.floor(x / H) * 65536 + Math.floor(z / H)) ?? []) { const ex = bx - ax, ez = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), d = Math.hypot(ax + ex * t - x, az + ez * t - z) - w; if (d < en) en = d; } return en; };
}
// Uzak arazi ağlarının köşe rengini (doğrusal RGB) dağın çevresinde uydudaki zeytin-kahveye çeker: ayrıntılı ağın kutusu sarı bozkır içinde belli olmasın.
// Yalnız renkli (doygun) köşeler: kar ve kış renkleri olduğu gibi kalır. P: konum, C: renk (ikisi de köşe başına 3 sayı)
const TON = [0.164, 0.132, 0.103], TON_AYDINLIK = 0.39; // #63594f × 1,32 (tendurek-arazi.js ile aynı) · bozkırın ortalama aydınlığı
export function tendurekTonu(P, C) {
  for (let i = 0; i < C.length; i += 3) {
    const d = Math.hypot(P[i] + 21500, P[i + 2] - 18500); if (d > 17000) continue;
    const r = C[i], g = C[i + 1], b = C[i + 2], en = Math.max(r, g, b), w = (1 - smo(8000, 17000, d)) * smo(1950, 2450, P[i + 1]) * smo(0.12, 0.3, en > 0 ? (en - Math.min(r, g, b)) / en : 0); if (w <= 0) continue;
    const L = Math.min(1.35, Math.max(0.65, (0.3 * r + 0.59 * g + 0.11 * b) / TON_AYDINLIK)); for (let e = 0; e < 3; e++) C[i + e] += (TON[e] * L - C[i + e]) * w * 0.9;
  }
}
