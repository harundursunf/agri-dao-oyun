// Ağrı Merkez'de düzlenecek yerler (araclar/ilce-duzle.mjs okur). Yükselti verisi havalimanı büyütülmeden önce ölçülmüş: apronun batısı 6–10 m çukur görünüyor.
import { SERT, OTOPARK, OTOPARK_Y, havaKot, havaAlani, sertte } from '../../../ornek/havalimani.js';
// yol şeridi: [x, z, kot] noktaları arasında kot düz değişir
const serit = (n, yari = 4, omuz = 4, solma = 16) => n.slice(1).map((b, i) => { const a = n[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), u = dx / L, v = dz / L, k = (q, s, e) => [q[0] - v * s * yari + u * e, q[1] + u * s * yari + v * e]; return { p: [k(a, 1, -1), k(b, 1, 1), k(b, -1, 1), k(a, -1, -1)], kot: (x, z) => a[2] + (b[2] - a[2]) * Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / L)), omuz, solma }; });
const on = (x, z) => 1646.2 + 6.1 * Math.max(-0.05, Math.min(1, (z - 7190) / 145)); // terminalin önü: uyduda istinat duvarlı rampalar apron kotuna çıkıyor
export const alanlar = [
  ...SERT.map((p) => ({ p, kot: (x, z) => havaKot(x, z) - 0.12, omuz: 23, solma: 30 })), // çizilen yüzey arazinin 12 cm üstünde
  { p: OTOPARK, kot: () => OTOPARK_Y, omuz: 5, solma: 14 },
  { p: [[-2537, 7188], [-2512, 7182], [-2469, 7338], [-2494, 7345]], kot: on, omuz: 3, solma: 14 },
  ...serit([[-2590, 7042, 1625.5], [-2603, 7086, 1628.3], [-2610, 7136, 1632], [-2607, 7201, 1636.3], [-2603, 7225, 1637], [-2583, 7306, 1638.2], [-2570, 7355, 1639.4], [-2561, 7383, 1640.6], [-2549, 7397, 1641.4]], 6, 5, 22), // çevre yolu
  ...serit([[-2549, 7397, 1641.4], [-2529, 7405, 1643], [-2513, 7407, 1644.4], [-2489, 7397, 1646.8], [-2477, 7385, 1648.4], [-2471, 7370, 1649.8], [-2473, 7350, 1651.4], [-2476, 7340, 1652.2]]), // dış rampa
  ...serit([[-2570, 7355, 1639.4], [-2559, 7368, 1641.2], [-2548, 7375, 1642.6], [-2532, 7380, 1644.4], [-2516, 7378, 1646.2], [-2503, 7373, 1647.8], [-2494, 7366, 1649], [-2486, 7355, 1650.4], [-2482, 7345, 1651.5], [-2477, 7325, 1652]]), // iç rampa
  ...serit([[-2533, 7199, 1646.2], [-2580, 7213, 1639.9], [-2604, 7220, 1637]], 9, 5, 14), // otoparkın kuzeyindeki bağlantı
  ...serit([[-2529, 7208, 1645.4], [-2530, 7216, 1644.6], [-2545, 7221, 1642.2], [-2572, 7228, 1640.2]], 2, 2, 8), // otopark girişi
  ...serit([[-2523, 7172, 1645.9], [-2530, 7131, 1643], [-2541, 7077, 1638.3], [-2548, 7026, 1634], [-2554, 6975, 1630], [-2559, 6953, 1628.8]], 5, 4, 20), // kuzey çıkışı
  ...serit([[-2477, 7325, 1652], [-2457, 7373, 1649], [-2444, 7393, 1646.6], [-2430, 7414, 1644.2], [-2391, 7470, 1639.5]], 3, 4, 16), // güneye inen servis yolu
];
export const ortu = (x, z, s) => (sertte(x, z) ? 60 : s === 40 && havaAlani(x, z) ? 30 : s); // çitin içinde tarla yok; pistin altı çıplak
