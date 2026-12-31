// Doğubayazıt arazisinin gerçek yer rengi: veri/yer-renk.bin (Sentinel-2 uydusu, 2024–2026 yaz sonundan yedi bulutsuz günün ortancası; araclar/bazit-yer-renk.mjs + .py).
//   yerRenkKur(tampon) → (x, z, c): c'yi o noktanın rengine çevirir. sahne.js arazi köşelerini kurarken bir kez çağırır; ekran kartına ek yük getirmez.
// Eskiden bozkırın hepsi tek altın sarısıydı. Şimdi kasabanın güneybatısındaki kızıl kayalık, doğudaki beyaz sırtlar, gri-yeşil yamaçlar, sulak ova yerinde.
// İki ızgara: kasaba ve çevresi 16 m (yakın arazinin köşeleriyle birebir), ilçenin tamamı 100 m. Yakın ızgaranın kenarında 200 m'de uzaktakine geçilir (dikiş görünmez).
const PARLAK = [1.58, 1.66, 1.62]; // yansıma → oyunun ışığı; kasaba içindeki toprak paletiyle (sehir-zemin.js) aynı yerde ölçülen oran
// Uydunun yansıması olduğu gibi konunca tepeler gri duruyordu (doygunluk 0,15–0,20). kullanıcının videolarında aynı tepeler 0,25–0,45, ton 23–30°: telefon kamerası rengi canlandırır.
// Parlaklık korunur, renk griden bu kadar uzaklaştırılır (0,22 → ~0,31).
const CANLI = 1.45, KISIK = 0.95;
// Uydunun toprağı sarımtırak (ton 36–39°), kullanıcının videolarında kızıl kahve (19–30°). Yalnız toprak kaydırılır; gri kayalık sırtlar ve otlak olduğu gibi kalır, böylece
// videodaki gibi gri kaya ile kızıl yamaç birbirinden ayrılır. Kasaba içindeki toprak da aynı oranla kayar (sehir-zemin.js).
export const KIZIL = [1.02, 0.9, 0.84];
const dogrusal = (s) => (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);

export function yerRenkKur(tampon) {
  const bayt = tampon instanceof Uint8Array ? tampon : new Uint8Array(tampon), g = new DataView(bayt.buffer, bayt.byteOffset, bayt.byteLength);
  if (String.fromCharCode(...bayt.subarray(0, 4)) !== 'YRK1') return null;
  const sayi = g.getUint16(4, true), renk = g.getUint16(6, true), P = new Float32Array(renk * 3); let o = 8;
  for (let i = 0; i < renk * 3; i++) P[i] = dogrusal(bayt[o + i] / 255) * PARLAK[i % 3] * KISIK; o += renk * 3;
  for (let i = 0; i < renk * 3; i += 3) { const l = 0.3 * P[i] + 0.59 * P[i + 1] + 0.11 * P[i + 2]; for (let e = 0; e < 3; e++) P[i + e] = Math.min(0.86, Math.max(0.004, l + (P[i + e] - l) * CANLI)); const o = Math.min(1, Math.max(0, (P[i] / P[i + 1] - 1.07) / 0.15)), w = o * o * (3 - 2 * o); for (let e = 0; e < 3; e++) P[i + e] *= 1 + (KIZIL[e] - 1) * w; }
  const I = []; for (let i = 0; i < sayi; i++, o += 20) I.push({ x0: g.getFloat32(o, true), z0: g.getFloat32(o + 4, true), dx: g.getFloat32(o + 8, true), dz: g.getFloat32(o + 12, true), nx: g.getUint16(o + 16, true), nz: g.getUint16(o + 18, true) });
  for (const z of I) { z.no = bayt.slice(o, o + z.nx * z.nz); o += z.nx * z.nz; }
  const [Y, U] = I, a = [0, 0, 0], b = [0, 0, 0];
  const al = (z, x, y, r) => { // çift doğrusal
    const fx = Math.min(Math.max((x - z.x0) / z.dx, 0), z.nx - 1.0001), fz = Math.min(Math.max((y - z.z0) / z.dz, 0), z.nz - 1.0001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * z.nx + i, n = z.no;
    const p = n[k] * 3, q = n[k + 1] * 3, s = n[k + z.nx] * 3, t = n[k + z.nx + 1] * 3, A = (1 - u) * (1 - v), B = u * (1 - v), C = (1 - u) * v, D = u * v;
    for (let e = 0; e < 3; e++) r[e] = P[p + e] * A + P[q + e] * B + P[s + e] * C + P[t + e] * D;
  };
  const Yx = Y.x0 + (Y.nx - 1) * Y.dx, Yz = Y.z0 + (Y.nz - 1) * Y.dz;
  return (x, z, c) => {
    const w = Math.min(1, Math.max(0, Math.min(x - Y.x0, Yx - x, z - Y.z0, Yz - z) / 200));
    if (w < 1) al(U, x, z, a); if (w > 0) al(Y, x, z, b);
    // saray yokuşunun güneyindeki yamaçlar: araç içi videoda kızıl kayanın arası sarı kuru ot (uydunun 16 m'lik karesinde ikisi karışıp düz kahverengi kalıyor)
    const o = Math.min(1, Math.max(0, Math.min(x + 760, 980 - x, z - 230, 1380 - z) / 160)), l = o && o * (0.72 + 0.28 * Math.sin(x * 0.031 + 1.7 * Math.sin(z * 0.019)) * Math.sin(z * 0.043 + x * 0.011));
    return c.setRGB((a[0] * (1 - w) + b[0] * w) * (1 + 0.2 * l), (a[1] * (1 - w) + b[1] * w) * (1 + 0.36 * l), (a[2] * (1 - w) + b[2] * w) * (1 + 0.1 * l));
  };
}
