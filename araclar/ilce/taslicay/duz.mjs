// Taşlıçay'da düzlenecek yerler (araclar/ilce-duzle.mjs okur). Ağrı yolu Murat'ın yarının kenarından geçiyor; 30 m'lik yükselti verisi yarı yolun altına
// kaydırıyordu (bir şeritte %43 eğim). Uyduda iki yol da yarın üstünde, düzgün iner: kotlar yolun iki ucundaki ölçümden, arası düz.
import '../../ilce-uc.mjs'; // 'three' adını ornek/lib'e bağlar
const { KIYI_DUZ } = await import('../../../ornek/taslicay-kiyi.js');
const { DOGU_DUZ } = await import('../../../ornek/taslicay-dogu.js');
const serit = (n, yari = 4, omuz = 4, solma = 16) => n.slice(1).map((b, i) => { const a = n[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), u = dx / L, v = dz / L, k = (q, s, e) => [q[0] - v * s * yari + u * e, q[1] + u * s * yari + v * e]; return { p: [k(a, 1, -1), k(b, 1, 1), k(b, -1, 1), k(a, -1, -1)], kot: (x, z) => a[2] + (b[2] - a[2]) * Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / L)), omuz, solma }; });
export const alanlar = [
  KIYI_DUZ, // kavaklık: yükselti verisi ağaç tepelerini zemin sanmış (5 m'ye varan şişlik)
  ...DOGU_DUZ, // doğu okulları ve çarşı istasyonu: 30 m'lik yükselti verisi düzlükleri yamaç sanıyor
  ...serit([[-1111, -1754, 1726.5], [-1050, -1697, 1727.3], [-1000, -1651, 1729.2], [-950, -1603, 1731.8], [-900, -1553, 1733.8], [-850, -1503, 1735.2], [-800, -1456, 1736.7], [-750, -1405, 1738], [-700, -1354, 1740]], 14, 5, 13), // Ağrı yolu, iki yön birlikte
  ...serit([[-838, -1476, 1735.3], [-826, -1450, 1734.2], [-816, -1424, 1733], [-812, -1389, 1731.4], [-815, -1348, 1729.4], [-824, -1306, 1727.3], [-836, -1265, 1725.4], [-850, -1214, 1725.3], [-866, -1168, 1726.5]], 5, 5, 12), // şehre inen kol
  ...serit([[-811, -1389, 1731.4], [-788, -1403, 1734.4], [-768, -1408, 1737]], 4, 4, 8), // ikisini bağlayan kısa kol
];
export const ortu = (x, z, s) => s;
// alanlardan sonra: yan yatan yollar düzelir (araclar/ilce-yolduz.mjs); elle ölçülen iki alan olduğu gibi kalır
const icinde = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
export async function sonra(zemin, m) { const { kasabaYollari, yolDuz } = await import('../../ilce-yolduz.mjs'), S = await kasabaYollari('taslicay'), sular = S.dereler.filter((d) => d.nehir || d.kol || d.g >= 6), dokunma = (x, z) => [KIYI_DUZ, ...DOGU_DUZ].some((a) => icinde(x, z, a.p)), R = []; for (let t = 0; t < 2; t++) R.push(yolDuz(zemin, m, { yollar: S.yollar, sular, dokunma })); return R; }
