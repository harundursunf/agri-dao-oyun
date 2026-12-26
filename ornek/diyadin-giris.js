// Diyadin'in kuzeybatı girişi (kodla çizim): ana yolun üstündeki yaya üst geçidi, yol boyundaki top ağaçlar ve az ötedeki üçgen park. Yapı araçları ve malzeme ornek/diyadin-kamu.js ile ortak.
//   GIRIS_YER | girisVeri(sehir): dunyaKur'dan önce | girisBos(x, z): buraya ot, kaya konmaz | girisKur(zemin, { mobil }) → { grup, geceAyarla, sayi }
// ÜST GEÇİT (kodda KAPI), uydudan: yeri ve yönü, 17,3 m açıklık (ortada ayak yok), 23 × 3 m güverte, iki yanda yol boyunca uzanan 38 m'lik koyu merdiven kolları (2,1 m kalın, uca doğru alçalıyor), her kolun üstünde üç açık renk çıkıntı.
//   Harun'un ana cadde videosundan (v14, 1–30. saniye): lacivert çelik gövde, dik nervürlü korkuluk, üstte ince kafes kiriş, ortada üç dikme ve yuvarlak levha, iki uçta çelik kafes kule ve içinde açık renk yuvarlak asansör boşluğu.
//   TAHMİN: ölçüler (videodan oranla: güverte altı 5,3 m, korkuluk üstü 7,45 m, kule 9,8 m), merdiven kollarının yan kaplaması, çıkıntıların biçimi. Pankart ve levhadaki arma çizilmedi. Geçide çıkılmaz: ayakları ve merdivenleri katı.
// TOP AĞAÇLAR: videoda yolun iki yanında kesintisiz sıra; uyduda aynı çizgide fidanlar. Sıranın nerede başlayıp bittiği ve ağaç aralığı (6,5 m) tahmin.
// PARK, uydudan: çevre yolu ve bütün iç yollar, pembe taş meydan, 32 çizgili otopark ve göbeği, kumlu çocuk alanı, turuncu saha, beyaz yuvarlak alan, kırmızı damlı küçük yapı, beton döşeme, doğu kapısı, masa ve direk yerleri.
//   TAHMİN: küçük beyaz kareler masa, soluk çerçeveler ahşap masa, yol kenarındaki 30–33 m aralıklı noktalar aydınlatma direği sayıldı; kırmızı damlı yapı büfe; oyun takımının biçimi (kahverengi kule, turuncu kaydıraklar);
//   sahanın basketbol için olduğu; çevre duvarının boyu (0,7 m) ve saha korkuluğu; beyaz alanın ortasındaki yuvarlak. Parkın içinde büyük ağaç görünmüyor: yalnız görünen çalı ve yol kenarı fidanları var.
import { cerceve, dik, birlesim, icinde, orta, uz, ara, bir, sirala, cift, kutular, uzakta, bolumKur } from './diyadin-kamu.js';

const UST = [0, 1, 0];
// halkayı d kadar kaydırır (saat yönünde gezilen halkada + içe); köşelerde kenara uzaklık korunur
const buyut = (P, d) => P.map((q, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], k = uz(a, q) || 1, l = uz(q, b) || 1, n = [-(q[1] - a[1]) / k, (q[0] - a[0]) / k], m = [-(b[1] - q[1]) / l, (b[0] - q[0]) / l], t = d / Math.max(0.35, 1 + n[0] * m[0] + n[1] * m[1]); return [q[0] + (n[0] + m[0]) * t, q[1] + (n[1] + m[1]) * t]; });
// ================= yerler (dünya x, z) =================
const K = cerceve([-828.8, -1329.1], [0.77, -0.638]); // u: yola dik (kuzeydoğuya), v: yol boyunca kasabaya
const KAPI = { u: 9.7, kal: 2.1, boy: 19, v0: 1.6, alt: 5.3, dos: 5.95, dam: 7.45, kule: 9.8, yari: 11.5, en: 1.5 }, CIKINTI = { '-1': [8.4, 11, 14.5], 1: [9.6, 13.5, 16.3] }; // çıkıntılar: kapıdan uzaklık (−: kuzeybatı kolu)
const KANAT = [-1, 1].map((s) => dik([s * KAPI.u - KAPI.kal / 2, -KAPI.boy, s * KAPI.u + KAPI.kal / 2, KAPI.boy]).map((q) => K(...q)));
const BUFE = cerceve([-913.15, -1820.8], [5.7, 1.4]), BUFE_R = [-2.6, -2.3, 2.6, 2.3], TABAN = { kapibati: KANAT[0], kapidogu: KANAT[1], bufe: dik(BUFE_R).map((q) => BUFE(...q)) };
// çevre yolunun ekseni: batı köşesinden kuzeydoğuya, burnu dönüp doğu kenarından güney köşesine, oradan geri (dışı solda); doğu kenarı 0,6 m içeride: oyundaki sokak uydudakinden yarım metre geniş
const CEVRE = [[-1087.7, -1669.3], [-1077, -1679.5], [-1064, -1691], [-1052, -1701.2], [-1042, -1710.5], [-1030.3, -1721.3], [-1019.5, -1731], [-1005, -1743], [-988, -1757.5], [-973.5, -1772.5], [-955, -1789.5], [-945, -1798.5], [-932.5, -1810], [-922.5, -1819.5], [-918.5, -1823.7], [-915.5, -1826], [-912.5, -1826.9], [-909.8, -1825.9], [-908, -1823], [-908.6, -1819], [-910.6, -1814.2], [-916.6, -1801.7], [-921.2, -1791.7], [-931.5, -1770.2], [-941.6, -1749.8], [-950.2, -1731.3], [-958.2, -1717.3], [-966, -1700.7], [-971, -1690.7], [-986, -1661.2], [-993, -1646.2], [-1001.4, -1627.3], [-1012.7, -1603.3], [-1020.7, -1589.2], [-1032.5, -1602], [-1045, -1617.5], [-1064, -1640.5], [-1075, -1653.7]];
const DUVAR = buyut(CEVRE, -1.2), PARK = buyut(CEVRE, -1.4), GECIT = [[-994.4, -1640.4], [-996.4, -1635.8]]; // doğu kapısı: duvarın tek açıklığı
const sade = (P, tol) => { const L = [...P]; for (let i = 1; i < L.length - 1;) { const a = L[i - 1], b = L[i + 1], l = uz(a, b) || 1; if (Math.abs((b[0] - a[0]) * (L[i][1] - a[1]) - (b[1] - a[1]) * (L[i][0] - a[0])) / l < tol) L.splice(i, 1); else i++; } return L; }; // telefonda az köşe
const YOL = [ // [en, renk, noktalar]
  [1, '#b7b7a7', [[-1024.8, -1656.8], [-1027.5, -1659], [-1033.5, -1665.5], [-1036.5, -1673], [-1038.5, -1679], [-1039.2, -1686], [-1038.5, -1693], [-1037.3, -1698.3], [-1034.5, -1702.5], [-1027.4, -1709.7], [-1023, -1713.5], [-1018.4, -1715.1], [-1015, -1716], [-1009, -1716.3]]],
  [0.9, '#b7b7a7', [[-1018.6, -1657.6], [-1010.2, -1674.5], [-1000.2, -1694], [-991.8, -1709.8]]], [1.1, '#bcbbab', [[-1010.2, -1674.5], [-998.2, -1668.6], [-985.7, -1661.8]]], [0.7, '#a9ab98', [[-974.9, -1704.6], [-982, -1691], [-994.3, -1667]]],
  [1.5, '#c2bfb1', [[-1052, -1700.7], [-1038, -1697]]], [0.9, '#bcbbab', [[-1026, -1715.6], [-1022.8, -1713.4]]], [2, '#c2bfb1', [[-1014.6, -1734.4], [-1001.5, -1730.8]]], [1.9, '#c2bfb1', [[-966, -1720.2], [-958.6, -1717]]],
  [1.2, '#bcbbab', [[-989, -1756.3], [-973, -1752], [-957.5, -1747.8], [-952.3, -1745.7]]], [1.1, '#bcbbab', [[-988.4, -1755.4], [-991.8, -1747.2]]], [0.8, '#b1b2a1', [[-957.6, -1736], [-952.3, -1746], [-939.5, -1770], [-932, -1785], [-926, -1798.6]]],
  [1.4, '#b9a79f', [[-957, -1748.2], [-945.8, -1771.6]]], [1, '#cfcabb', [[-918, -1810.4], [-915.3, -1811.2], [-912.4, -1810.8]]],
];
const PEMBE = '#b7a29b', MEYDAN = [[-992, -1747.5], [-957.6, -1735.8], [-974.8, -1704.5], [-1009.4, -1715.8]], OTOPARK = [[-1014.4, -1646.4], [-1000.2, -1639.9], [-1019.8, -1600], [-1033.4, -1606.8]], GIRIS_YOL = [[-1018.3, -1652.8], [-1016.6, -1647.4], [-997, -1637.4], [-995, -1642.4]], CEP = [[-1029.4, -1605.2], [-1024.4, -1602.6], [-1025.8, -1601], [-1028.4, -1601.8]];
const GOBEK = { o: [-1021.2, -1653.7], r: 4.5, ic: 1.7 }, BEYAZ = { o: [-923.9, -1805.9], r: 6.9, ic: 1.7 }, DOSEME = [[-1033.6, -1716.6], [-1026.4, -1724.6], [-1021.8, -1721], [-1030.4, -1713.4]];
const KUM = [[-1001, -1693.4], [-1003.2, -1694.8], [-1006.6, -1695.2], [-1009.6, -1694.4], [-1012.7, -1692.6], [-1015.2, -1690], [-1016.8, -1687.3], [-1017.1, -1685], [-1015.7, -1682.8], [-1014.6, -1680.3], [-1013.8, -1677.8], [-1012.1, -1677], [-1010.6, -1678.4], [-1009, -1680.2], [-1006.4, -1683], [-1003.6, -1688.4]], SAHA = [[-959, -1775], [-948, -1770.6], [-958, -1749.2], [-968.6, -1754]];
const MASA = [[-1076.5, -1667.3], [-1061, -1670.3], [-1049.2, -1659.7], [-1066, -1654.9], [-1052.8, -1639.7], [-1035, -1647.4], [-1045.1, -1684.5], [-1033.2, -1692.2], [-1040, -1626.2], [-933.8, -1798.5]];
const AHSAP = [[-1021.5, -1706.7], [-1019, -1693.6], [-1033.5, -1683.4], [-1023.8, -1685.4], [-1030, -1700.5], [-1019.5, -1677.6], [-1006.5, -1652.7], [-1012.7, -1656.8], [-998, -1654.5], [-1002.5, -1707], [-1013.4, -1709.7], [-1010, -1702], [-976, -1760.3], [-948.5, -1782.2], [-936.3, -1787.3], [-998.8, -1681.5], [-990.5, -1696.5], [-983.7, -1698.6]];
const DIREK = [[-1084.5, -1669], [-1061.5, -1690.9], [-1037, -1712.6], [-1014.9, -1732.6], [-989.8, -1754.6], [-965.5, -1776.4], [-941.5, -1798.8], [-1064.2, -1644.4], [-1042, -1618], [-1037.4, -1695.7], [-1036.6, -1674.9], [-1024.5, -1695.3], [-999.8, -1733.4], [-989, -1709.5], [-961.3, -1725.3], [-976.7, -1696.4], [-971, -1753.3], [-951.6, -1746.6], [-939, -1770.1], [-950.5, -1774.5], [-1001.2, -1687.2], [-1016.3, -1662.4]];
// yol kenarındaki fidanlar, parktaki çalı ve üst geçidin batısındaki ağaç sırası: [x, z, tür, boy]; yakınında ağaç varsa yenisi eklenmez
const AGAC = [[-1086.5, -1654, 1, 2.2], [-1077, -1643, 1, 2.2], [-1056.5, -1617.3, 1, 1.9], [-1049.7, -1609.8, 1, 2.3], [-1044, -1602.7, 1, 2.3], [-1040.3, -1598.6, 1, 2.3], [-1036, -1594.3, 1, 1.9], [-943.6, -1769.6, 1, 3.2], [-857.5, -1333.5, 1, 6], [-852, -1327.5, 1, 6.5], [-847.5, -1321.5, 1, 6.5], [-842.5, -1311.5, 1, 6.5], [-836.5, -1303.5, 1, 6.5], [-826.5, -1299.5, 1, 6]];
const DAIRE = (o, r, n) => sirala(n, (i) => [o[0] + r * Math.cos((i / n) * 2 * Math.PI), o[1] + r * Math.sin((i / n) * 2 * Math.PI)]);
const SIRA = { once: 640, sonra: 190, ara: 6.5, uzak: 8.4 }; // top ağaç sırası: üst geçitten kuzeybatıya ve kasabaya doğru uzunluk, aralık, yol ekseninden uzaklık
export const GIRIS_YER = [{ x: -829, z: -1329, r: 32 }, { x: -1000, z: -1700, r: 145 }];
const kapida = (x, z, d) => { const [u, v] = K.ters(x, z); return Math.abs(u) < KAPI.yari + d && Math.abs(v) < KAPI.boy + d; };
export const girisBos = (x, z) => kapida(x, z, 1.5) || (x > -1092 && x < -904 && z > -1831 && z < -1584 && icinde(x, z, PARK));

// ana yolun iki yanına budanmış top ağaç sırası: yan yol ağzı, bina, park ve üst geçit atlanır; sıranın yerindeki eski ağaçlar kalkar
function topAgac(sehir, A) {
  const Y = (sehir.yollar ?? []).map((y) => ({ y, p: y.n ?? (y.p ? cift(y.p) : []) })), yak = (p, q) => { let en = 1e9, eu = 0, u = 0; const x = q[0], z = q[1]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (l * l))), m = Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t)); if (m < en) { en = m; eu = u + t * l; } u += l; } return [en, eu]; };
  const kutu = (p) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, z] of p) { if (x < a) a = x; if (x > c) c = x; if (z < b) b = z; if (z > d) d = z; } return [a, b, c, d]; }, dista = (k, q, pay) => q[0] < k[0] - pay || q[0] > k[2] + pay || q[1] < k[1] - pay || q[1] > k[3] + pay; // kutusu uzak yol ve ev atlanır
  let ana = null, anaU = Infinity; for (const q of Y) { q.k = kutu(q.p); if (q.p.length < 2) continue; const u = yak(q.p, K.O)[0]; if (u < anaU) { anaU = u; ana = q; } } if (!ana) return A; const p = ana.p, u0 = yak(p, K.O)[1], ters = p[0][0] < p.at(-1)[0], L = [], evler = (sehir.binalar ?? []).filter((b) => Array.isArray(b.p) && typeof b.p[0] === 'number' && uz(b.p, K.O) < 760).map((b) => { const e = cift(b.p); return { e, k: kutu(e) }; });
  const bas = Math.max(4, u0 - (ters ? SIRA.once : SIRA.sonra)), son = u0 + (ters ? SIRA.sonra : SIRA.once); let u = 0, hedef = bas, no = 0; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = uz(a, b) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; for (; hedef < Math.min(u + l, son); hedef += SIRA.ara) for (const s of [1, -1]) { const m = ara(a, b, (hedef - u) / l), q = [bir(m[0] + n[0] * s * SIRA.uzak), bir(m[1] + n[1] * s * SIRA.uzak)]; no++;
    if (kapida(...q, 1.5) || icinde(...q, PARK) || Y.some((w) => w !== ana && w.p.length > 1 && !dista(w.k, q, (w.y.g ?? w.y.gen ?? 6) / 2 + 2.7) && yak(w.p, q)[0] < (w.y.g ?? w.y.gen ?? 6) / 2 + 2.6) || evler.some(({ e, k }) => !dista(k, q, 2.3) && (icinde(...q, e) || yak([...e, e[0]], q)[0] < 2.2))) continue; L.push([...q, 1, bir(4.1 + ((no * 37) % 9) * 0.1)]); } u += l; }
  const [LK] = kutular([L.length ? L : [K.O]], 4); return [...A.filter((a) => dista(LK, a, 0) || !L.some((q) => Math.abs(q[0] - a[0]) < 4 && Math.abs(q[1] - a[1]) < 4 && uz(q, a) < 3.6)), ...L];
}
export function girisVeri(sehir) { // başka ilçede, boş veride ve ikinci çağrıda iş yapmaz
  if (!Array.isArray(sehir?.binalar) || sehir.diyadinGiris) return 0; const alan = (P) => Math.abs(P.reduce((t, q, i) => { const w = P[(i + 1) % P.length]; return t + q[0] * w[1] - w[0] * q[1]; }, 0)) / 2;
  const eski = sehir.binalar.filter((b) => { if (b.ozel || !b.p) return false; const p = cift(b.p); return p.length > 2 && uz(orta(p), BUFE.O) < 3 && alan(p) > 14 && alan(p) < 45; });
  const yolda = !sehir.yollar?.length || sehir.yollar.some((y) => { const p = y.n ?? (y.p ? cift(y.p) : []); return p.some((q, i) => { if (!i) return false; const a = p[i - 1], l = uz(a, q) || 1, t = ((K.O[0] - a[0]) * (q[0] - a[0]) + (K.O[1] - a[1]) * (q[1] - a[1])) / (l * l); return t >= 0 && t <= 1 && uz(ara(a, q, t), K.O) < 7; }); }); if (!eski.length || !yolda) return 0; // parktaki küçük yapı ve kapının altından geçen yol yoksa burası Diyadin değil
  sehir.binalar = sehir.binalar.filter((b) => !eski.includes(b)); for (const [k, p] of Object.entries(TABAN)) sehir.binalar.push({ id: 'ozel-diyadin-' + k, p: p.flat().map(bir), kat: 0, tarihi: 0, osm: 0, ozel: true });
  const A = (sehir.mahalleAgac ?? []).filter(([x, z]) => !icinde(x, z, PARK) && !kapida(x, z, 0.4)); for (const a of AGAC) if (!A.some((q) => uz(q, a) < 3.5)) A.push(a); sehir.mahalleAgac = topAgac(sehir, A); // parkın içindekiler çimin koyuluğundan yanlış bulunmuştu
  const D = [...DUVAR, DUVAR[0]], yakin = (q) => D.some((b, i) => { if (!i) return false; const a = D[i - 1], l = uz(a, b) || 1, t = Math.max(0, Math.min(1, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / (l * l))); return uz(ara(a, b, t), q) < 3.5; });
  const DK = kutular([DUVAR, PARK], 3.6); if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => { const p = cift(w.p ?? w); if (p.length > 1 && uzakta(p, DK)) return true; const n = p.flatMap((a, i) => (i ? sirala(5, (k) => ara(p[i - 1], a, k / 4)) : [])); return n.filter((q) => yakin(q) || icinde(...q, PARK)).length * 2 < n.length; }); // parkın duvarı burada çizilir
  const duz = (p) => p.flat().map(bir); (sehir.sehirZemin ??= []).push({ p: duz(PARK), t: 'bahce' }, ...[MEYDAN, OTOPARK].map((p) => ({ p: duz(p), t: 'otopark' }))); (sehir.agacOlculu ??= []).push(duz(PARK), duz(dik([-KAPI.yari, -KAPI.boy, KAPI.yari, KAPI.boy]).map((q) => K(...q)))); sehir.diyadinGiris = true; return eski.length;
}

// yerel çerçevede kutu: u0–u1, v0–v1, yerden y1–y2
const kutuYap = (B, W, y) => (u0, u1, v0, v1, y1, y2, renk, o = {}) => { const F = B.yuz(W(u0, v1), W(u1, v1), y); B.kutu(F, 0, u1 - u0, y1, y2, v0 - v1, 0, renk, { arka: true, ...o }); };
const CELIK = '#2b3039', LACI = '#232c45', LACI2 = '#1a2236', ACIK = '#d9dad4';
function gecitCiz(B) {
  const { mobil } = B, G = KAPI, y0 = B.Y(...K.O), kut = kutuYap(B, K, y0), N = (u, v, y) => { const q = K(u, v); return [q[0], y0 + y, q[1]]; }, cubuk = (a, b, r, renk, n = 3) => B.boru(N(...a), N(...b), r, renk, n), dip = -1.3, KU = [K.U[0], 0, K.U[1]], KV = [-K.U[1], 0, K.U[0]], kat = (V, k) => V.map((q) => q * k);
  const zem = (v) => G.dos - ((v - G.v0) * (G.dos - 0.25)) / (G.boy - G.v0), uc = G.u - 1.05; // merdivenin döşemesi: güverteden yere
  // ---- güverte: kiriş, nervürlü korkuluk, üstte kafes kiriş ----
  kut(-uc, uc, -G.en, G.en, G.alt, G.dos, CELIK, { alt: true, ustRenk: '#8b8d8c', uc: false });
  for (const e of [-1, 1]) {
    const d = kat(KV, e), v = e * (G.en - 0.02), P = (a, b, y1, y2, o, renk, yon = d) => B.duz([N(a, v + o * e, y1), N(b, v + o * e, y1), N(b, v + o * e, y2), N(a, v + o * e, y2)], renk, yon); P(-uc, uc, G.dos, G.dam, 0, LACI); P(-uc, uc, G.dos, G.dam, -0.06, LACI2, kat(d, -1)); P(-uc, uc, G.dam - 0.07, G.dam, 0.05, '#465072'); P(-uc, uc, G.alt, G.alt + 0.1, 0.05, '#465072');
    if (!mobil) for (let i = 0; i < 20; i++) { const u = -uc + ((i + 0.5) * 2 * uc) / 20; P(u - 0.13, u + 0.13, G.dos + 0.02, G.dam - 0.07, 0.03, LACI2); }
    { const n = mobil ? 8 : 12, C = [0, G.dos + 0.8], D = (r, o, renk) => B.duz(sirala(n, (i) => N(C[0] + Math.cos((i / n) * 2 * Math.PI) * r, v + o * e, C[1] + Math.sin((i / n) * 2 * Math.PI) * r)), renk, d); D(0.56, 0.08, '#c9ccca'); if (!mobil) D(0.45, 0.1, '#5a6a92'); }
    if (mobil && e < 0) continue; const w = mobil ? 0 : e * 1.25; for (const y of [8.6, 9.1]) kut(-uc, uc, w - 0.045, w + 0.045, y, y + 0.09, CELIK, { alt: true, uc: false, arka: true, on: true }); const m = mobil ? 8 : 12; for (let i = 0; i < m; i++) { const a = -uc + (i * 2 * uc) / m, b = a + (2 * uc) / m; cubuk([a, w, i % 2 ? 9.1 : 8.65], [b, w, i % 2 ? 8.65 : 9.1], 0.028, CELIK); }
    for (const u of [-1.35, 0, 1.35]) kut(u - 0.05, u + 0.05, w - 0.05, w + 0.05, mobil ? G.dam : G.dos, 9.35, CELIK, { arka: true });
  }
  for (const s of [-1, 1]) {
    const a = s * G.u - G.kal / 2, b = s * G.u + G.kal / 2, t = mobil ? 0.09 : 0.075;
    // ---- kule: dört dikme, kat kuşakları, içinde yuvarlak asansör boşluğu ----
    for (const u of [a + t, b - t]) for (const v of [-1.45, 1.45]) kut(u - t, u + t, v - t, v + t, dip, G.kule, CELIK, { arka: true, ust: false });
    for (const y of mobil ? [G.kule - 0.14] : [G.alt, 7.6, G.kule - 0.14]) { for (const v of [-1.45, 1.45]) kut(a, b, v - 0.06, v + 0.06, y, y + 0.14, CELIK, { alt: true, arka: true, uc: false }); if (!mobil) for (const u of [a + 0.07, b - 0.07]) kut(u - 0.06, u + 0.06, -1.45, 1.45, y, y + 0.14, CELIK, { alt: true, arka: true }); }
    kut(a, b, -1.5, 1.5, G.kule, G.kule + 0.07, LACI2, { alt: true, arka: true }); B.boru(N(s * G.u, 0, G.alt), N(s * G.u, 0, G.kule - 0.2), 0.9, '#dfe1df', mobil ? 6 : 12); if (!mobil) for (const [y, h] of [[6.6, 0.4]]) B.boru(N(s * G.u, 0, y), N(s * G.u, 0, y + h), 0.915, '#39404f', 12); kut(s * G.u - 0.8, s * G.u + 0.8, -0.85, 0.85, dip, G.alt, '#3b4350', { ust: false, arka: true });
    // ---- merdiven kolları: yol boyunca iki yana iner; altı sık çıtalı, üstü lacivert korkuluk ----
    for (const e of [-1, 1]) { const V = (u, v, y) => N(u, e * v, y);
      for (const [u, k] of [[a, -1], [b, 1]]) { const d = kat(KU, k), n = mobil ? 0 : 8; B.duz([V(u, G.v0, dip), V(u, G.boy, dip), V(u, G.boy, zem(G.boy)), V(u, G.v0, G.dos)], CELIK, d); for (let i = 0; i < n; i++) { const v = G.v0 + ((i + 0.5) * (G.boy - G.v0)) / n; B.duz([V(u + 0.03 * k, v - 0.3, -0.4), V(u + 0.03 * k, v + 0.3, -0.4), V(u + 0.03 * k, v + 0.3, zem(v + 0.3)), V(u + 0.03 * k, v - 0.3, zem(v - 0.3))], '#434b59', d); }
        const L = (w) => [V(w, G.v0, G.dos), V(w, G.boy, zem(G.boy)), V(w, G.boy, zem(G.boy) + 1.3), V(w, G.v0, G.dam)]; B.duz(L(u), LACI, d); B.duz(L(u - 0.05 * k), LACI2, kat(d, -1)); if (!mobil) B.duz([V(u + 0.04 * k, G.v0, G.dam - 0.1), V(u + 0.04 * k, G.boy, zem(G.boy) + 1.2), V(u + 0.04 * k, G.boy, zem(G.boy) + 1.3), V(u + 0.04 * k, G.v0, G.dam)], '#465072', d); }
      B.duz([V(a, G.v0, G.dos), V(b, G.v0, G.dos), V(b, G.boy, zem(G.boy)), V(a, G.boy, zem(G.boy))], '#8b8d8c', UST); B.duz([V(a, G.boy, dip), V(b, G.boy, dip), V(b, G.boy, zem(G.boy)), V(a, G.boy, zem(G.boy))], CELIK, kat(KV, e)); B.duz([V(a, G.v0, dip), V(b, G.v0, dip), V(b, G.v0, G.dos), V(a, G.v0, G.dos)], '#3b4350', kat(KV, -e));
      if (!mobil) for (const c of CIKINTI[e]) { const h = zem(c); for (const u of [a + 0.1, b - 0.1]) cubuk([u, e * c, h], [u, e * c, h + 2.2], 0.045, ACIK); kut(a - 0.1, b + 0.1, e * c - 0.3, e * c + 0.3, h + 2.2, h + 2.3, ACIK, { alt: true, arka: true }); } }
    // merdiven ağzında kapalı demir kapı: geçide çıkılmadığı görünsün (tahmin)
    for (const e of [-1, 1]) for (const [v, y1, y2, renk] of [[0.03, -0.3, 1.4, LACI], [0.05, 0.62, 0.74, '#c9ccca']]) B.duz([N(a, e * (G.boy + v), y1), N(b, e * (G.boy + v), y1), N(b, e * (G.boy + v), y2), N(a, e * (G.boy + v), y2)], renk, kat(KV, e));
    B.engel.push([...K(s * G.u, -G.boy + 1), ...K(s * G.u, G.boy - 1), G.kal / 2 + 0.05], [...K(s * G.u, -0.7), ...K(s * G.u, 0.7), G.kal / 2 + 0.35]);
  }
}

// Üst geçidin altında yolun iki yanı: yol araziden 0,5 m yukarıda çizilir, burada kaldırım da yok; sıkışmış toprak banket yolu araziye bağlar (yoksa yaya yolun kenarında yarım metre zıplıyordu)
const BANKET = { v: [-27, -21, 0, 21, 27], duz: 1.1, egim: 1.9 };
function banketCiz(B, zemin) {
  if (!zemin.yuzeyY) return; const G = BANKET, n = G.v.length - 1, yuk = (u, v) => { const q = K(u, v); return zemin.yuzeyY(...q) - B.Y(...q); };
  for (const s of [-1, 1]) {
    const kes = sirala(n + 1, (i) => { const v = G.v[i]; let u = 1; while (u < 8 && yuk(s * (u + 0.1), v) > 0.3) u += 0.1; const p = K(s * (u - 0.1), v), y = zemin.yuzeyY(...p) - 0.015, q = K(s * (u + G.duz), v), d = K(s * (u + G.duz + G.egim), v); const uc = i === 0 || i === n, yer = (r) => B.Y(...r) + 0.02, yi = uc ? yer(p) : y, yo = uc ? yer(q) : y, yd = yer(d); return { u, yi, yo, yd, ic: [p[0], yi, p[1]], orta: [q[0], yo, q[1]], dis: [d[0], yd, d[1]] }; }); // iki uçta araziye iner
    if (kes.some((k) => k.u <= 1.05 || k.u >= 7.95)) continue; // altında beklenen yol yok
    for (let i = 1; i <= n; i++) { const a = kes[i - 1], b = kes[i]; B.siva([a.ic, b.ic, b.orta, a.orta], '#a2967f', UST); B.siva([a.orta, b.orta, b.dis, a.dis], '#9c907a', UST); }
    const f = (x, z) => { const [u, v] = K.ters(x, z); if (Math.abs(v) >= G.v[n] || s * u < 1) return null; let i = 0; while (v > G.v[i + 1]) i++; const t = (v - G.v[i]) / (G.v[i + 1] - G.v[i]), a = kes[i], b = kes[i + 1], m = (k) => a[k] + (b[k] - a[k]) * t, d = s * u - m('u'); if (d < -0.1 || d > G.duz + G.egim) return null; return d <= G.duz ? m('yi') + ((m('yo') - m('yi')) * Math.max(0, d)) / G.duz : m('yo') + ((m('yd') - m('yo')) * (d - G.duz)) / G.egim; };
    f.yer = sirala(9, (i) => K(s * 6, -26 + i * 6.5)); B.yuru.push(f);
  }
}

// ================= park =================
const seritCiz = (B, P, en, renk, e, kapali = false) => { // araziye uyan yol; köşelerde kenarlar birleşir
  const adim = B.mobil ? 12 : 5, H = kapali ? [...P, P[0]] : P, Q = H.flatMap((q, i) => { if (!i) return [q]; const n = Math.max(1, Math.round(uz(H[i - 1], q) / adim)); return sirala(n, (k) => ara(H[i - 1], q, (k + 1) / n)); }), L = Q.length, yon = (a, b) => { const l = uz(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const kes = Q.map((q, i) => { const g = i ? yon(Q[i - 1], q) : kapali ? yon(Q[L - 2], q) : null, c = i < L - 1 ? yon(q, Q[i + 1]) : kapali ? yon(q, Q[1]) : null, a = g ?? c, b = c ?? g, t = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...t) || 1, k = en / 2 / Math.max(0.5, (t[0] * a[0] + t[1] * a[1]) / l), n = [-t[1] / l, t[0] / l]; return [1, -1].map((s) => { const x = q[0] + n[0] * k * s, z = q[1] + n[1] * k * s; return [x, B.Y(x, z) + e, z]; }); });
  for (let i = 1; i < L; i++) B.siva([kes[i - 1][0], kes[i][0], kes[i][1], kes[i - 1][1]], renk, UST);
};
const halkaCiz = (B, o, r0, r1, n, renk, e) => { for (let i = 0; i < n; i++) { const q = (r, k) => { const t = (k / n) * 2 * Math.PI, x = o[0] + r * Math.cos(t), z = o[1] + r * Math.sin(t); return [x, B.Y(x, z) + e, z]; }; B.siva(r0 ? [q(r0, i), q(r0, i + 1), q(r1, i + 1), q(r1, i)] : [q(0, 0), q(r1, i + 1), q(r1, i)], renk, UST); } };
function masaCiz(B, [x, z], a, beyaz) {
  const { mobil } = B, W = cerceve([x, z], [Math.cos(a), Math.sin(a)]), y = B.Y(x, z), k = kutuYap(B, W, y), t = beyaz ? 0.85 : 0.42, u = beyaz ? 0.85 : 0.9, R = beyaz ? '#e6e3da' : '#8a6b49', S = beyaz ? '#cdc9be' : '#7a5d3f', b = beyaz ? 1.15 : 0.72;
  if (mobil) { const lev = (u0, u1, v0, v1, h, r) => B.duz(dik([u0, v0, u1, v1]).map((q) => W(...q)).map((q) => [q[0], y + h, q[1]]), r, UST); k(-0.3, 0.3, -0.25, 0.25, -0.25, 0.74, S, { ust: false, uc: false }); lev(-u, u, -t, t, 0.76, R); for (const s of [-1, 1]) lev(-u, u, s * b - 0.17, s * b + 0.17, 0.44, S); }
  else { k(-u, u, -t, t, 0.7, 0.78, R, { alt: true }); for (const s of beyaz ? [0] : [-1, 1]) k(s * 0.62 - (beyaz ? 0.25 : 0.06), s * 0.62 + (beyaz ? 0.25 : 0.06), -0.3, 0.3, -0.25, 0.7, S, { ust: false }); for (const s of [-1, 1]) { k(-u, u, s * b - 0.17, s * b + 0.17, 0.38, 0.45, R, { alt: true }); k(-u + 0.3, u - 0.3, s * b - 0.06, s * b + 0.06, -0.2, 0.38, S, { ust: false }); } }
  B.engel.push([...W(-u + 0.5, 0), ...W(u - 0.5, 0), Math.hypot(0.5, b + 0.17)]); // sıraların uçları da içinde
}
function oyunCiz(B) { // kahverengi damlı kule, üç yana inen turuncu kaydırak ve tırmanma, yanında küçük kule
  const { mobil } = B, KH = '#7a4a26', TU = '#d07a35', AH = '#a06a3a', o = [-1010.2, -1686.4], y = B.Y(...o), nk = (q, h) => [q[0], y + h, q[1]];
  const kule = ([x, z], r, plat, h, a) => { const W = cerceve([x, z], [Math.cos(a), Math.sin(a)]), P = dik([-r, -r, r, r]).map((q) => W(...q)); for (const p of P) B.boru([p[0], B.Y(...p) - 0.3, p[1]], nk(p, h), 0.07, AH, 3); kutuYap(B, W, y)(-r, r, -r, r, plat - 0.1, plat, AH, { alt: true }); const D = dik([-r - 0.3, -r - 0.3, r + 0.3, r + 0.3]).map((q) => W(...q)); D.forEach((p, i) => { const q = D[(i + 1) % 4], m = ara(p, q, 0.5), d = [m[0] - x, 1, m[1] - z], N = [nk(p, h), nk(q, h), nk([x, z], h + 0.9)]; B.duz(N, KH, d); B.duz(N, KH, d.map((v) => -v)); }); };
  kule(o, 0.9, 1.5, 3, 0.4); if (!mobil) { kule([-1011.3, -1688.6], 0.7, 1.1, 2.4, 0.4); B.boru([-1013.2, B.Y(-1013.2, -1688.2) - 0.2, -1688.2], [-1013.2, B.Y(-1013.2, -1688.2) + 1.1, -1688.2], 0.32, KH, 6); B.engel.push([-1013.2, -1688.2, -1013.2, -1688.19, 0.36]); }
  for (const [uc, en, h, renk] of [[[-1007.2, -1684.8], 0.35, 1.5, TU], [[-1010.1, -1682.4], 0.35, 1.5, TU], [[-1013.4, -1684], 0.3, 1.5, AH]]) { const l = uz(o, uc), d = [(uc[0] - o[0]) / l, (uc[1] - o[1]) / l], n = [-d[1] * en, d[0] * en], a = ara(o, uc, 0.95 / l), t = B.Y(...uc) + 0.12, p = (q, s, yy) => [q[0] + n[0] * s, yy, q[1] + n[1] * s], N = [p(a, 1, y + h), p(a, -1, y + h), p(uc, -1, t), p(uc, 1, t)]; B.duz(N, renk, UST); B.duz(N, renk, [0, -1, 0]); if (!mobil) for (const s of [1, -1]) { const M = [p(a, s, y + h), p(uc, s, t), p(uc, s, t + 0.2), p(a, s, y + h + 0.2)], e = [n[0] * s, 0, n[1] * s]; B.duz(M, renk, e); B.duz(M, renk, e.map((v) => -v)); } B.engel.push([...a, ...uc, 0.4]); }
  B.engel.push([...o, -1011.3, -1688.6, 1]);
}
function parkCiz(B) {
  const { mobil, Y } = B, CV = mobil ? sade(CEVRE, 0.45) : CEVRE, E = mobil ? 0.03 : 0, adim = mobil ? 12 : 5, yama = (P, e, renk) => B.yama(P, e + E, renk, { adim });
  // ---- döşemeler: alttan üste kum, pembe taş, yollar, çizgiler ----
  { const o = [-1009.4, -1687.2], n = KUM.length, q = (i, t) => { const p = ara(o, KUM[i % n], t); return [p[0], Y(...p) + 0.045 + E, p[1]]; }; for (let i = 0; i < n; i++) { if (mobil) B.siva([q(i, 0), q(i, 1), q(i + 1, 1)], '#e2cfae', UST); else { B.siva([q(i, 0), q(i, 0.55), q(i + 1, 0.55)], '#e2cfae', UST); B.siva([q(i, 0.55), q(i, 1), q(i + 1, 1), q(i + 1, 0.55)], '#e2cfae', UST); } } }
  yama(MEYDAN, 0.055, PEMBE); yama(OTOPARK, 0.055, PEMBE); yama(GIRIS_YOL, 0.07, '#bda89f'); if (!mobil) yama(CEP, 0.06, PEMBE); yama(DOSEME, 0.07, '#d8c8bb'); const n = mobil ? 8 : 20;
  halkaCiz(B, GOBEK.o, GOBEK.ic, GOBEK.r, n, PEMBE, 0.085 + E); halkaCiz(B, BEYAZ.o, BEYAZ.ic, BEYAZ.r, mobil ? 10 : n, '#ece4d5', 0.055 + E); seritCiz(B, CV, 1.9, '#c9c5b7', 0.1 + E, true); for (const [en, renk, P] of YOL) seritCiz(B, P, en, renk, 0.075 + E);
  for (const [a, b, y] of [[[-1014.2, -1645.4], [-1033, -1607.2], 1], [[-1001, -1639.4], [-1020, -1601.4], -1]]) for (let i = 0; i < 16; i++) { const q = ara(a, b, i / 15); B.cizgi(q, [q[0] + 4.43 * y, q[1] + 2.09 * y], 0.14, '#e4e2da', 0.085 + E); }
  // ---- göbek ve beyaz alanın ortası: alçak kenarlı yuvarlak ----
  for (const [{ o, ic }, renk, ust, h] of [[GOBEK, '#a7a196', '#4c5c33', 0.35], [BEYAZ, '#a9a59c', '#8f8d86', 0.45]]) { const P = DAIRE(o, ic, mobil ? 8 : 16), y = Y(...o); P.forEach((a, i) => { const b = P[(i + 1) % P.length], m = ara(a, b, 0.5); B.duz([[a[0], y - 0.3, a[1]], [b[0], y - 0.3, b[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]]], renk, [m[0] - o[0], 0, m[1] - o[1]]); }); B.siva(P.map((q) => [q[0], y + h, q[1]]), ust, UST); B.engel.push([...o, o[0], o[1] + 0.01, ic]); }
  oyunCiz(B); MASA.forEach((q, i) => masaCiz(B, q, 0.66 + (i % 3) * 0.1, true)); AHSAP.forEach((q, i) => masaCiz(B, q, i % 2 ? 0.44 : 2.01, false));
  // ---- saha: çevresinde alçak korkuluk, güney kenarının ortası açık ----
  B.saha(SAHA, 'pota', '#c88a6a'); { const P = buyut(SAHA, -0.35), R = '#5c6461', a = P[2], b = P[3], cit = (p, q) => { const m = Math.max(1, Math.round(uz(p, q) / (mobil ? 30 : 4))); for (let i = 0; i < m; i++) { const s = ara(p, q, i / m), t = ara(p, q, (i + 1) / m); B.boru([s[0], Y(...s) - 0.2, s[1]], [s[0], Y(...s) + 1, s[1]], 0.04, R, 3); for (const h of mobil ? [0.97] : [0.5, 0.97]) B.boru([s[0], Y(...s) + h, s[1]], [t[0], Y(...t) + h, t[1]], 0.03, R, 3); } if (!mobil) B.boru([q[0], Y(...q) - 0.2, q[1]], [q[0], Y(...q) + 1, q[1]], 0.04, R, 3); B.engel.push([...p, ...q, 0.06]); }; cit(P[0], P[1]); cit(P[1], a); cit(a, ara(a, b, 0.4)); cit(ara(a, b, 0.6), b); cit(b, P[0]); }
  // ---- aydınlatma direkleri ----
  for (const [x, z] of DIREK) { const y = Y(x, z); B.boru([x, y - 0.3, z], [x, y + 4, z], 0.055, '#e2e4e2', mobil ? 3 : 5); if (!mobil) kutuYap(B, cerceve([x, z], [1, 0]), y)(-0.22, 0.22, -0.22, 0.22, 4, 4.12, '#d9dbd9'); B.isik(B.yuz([x, z], [x + 1, z], y), 0, 3.99, 0, 0.2, 0.2); B.engel.push([x, z, x, z + 0.01, 0.12]); }
  // ---- kırmızı damlı küçük yapı ----
  { const P = birlesim([BUFE_R]).halka.map((q) => BUFE(...q)), y = B.kot(P) + 0.15, H = 2.7; P.forEach((a, i) => { const F = B.yuz(a, P[(i + 1) % 4], y), on = F.n[2] > 0.5; if (on) B.cephe(F, { kat: 1, kh: H, bant: 'konut', renk: '#e9e0cd', s0: 1.5, silme: '#d5ccb8' }); else B.siva(B.dort(F, 0, F.L, 0, H), '#e9e0cd', F.n); if (on) { B.siva(B.dort(F, 0, 1.5, 0, H), '#e9e0cd', F.n); B.resim(F, 0.3, 1.25, 0.02, 2.15, 0.03, 'kapiB'); } B.dip(F); }); B.damlar(BUFE, [BUFE_R], y + H, 0.45, '#ad3036', { egim: 0.36 }); P.forEach((a, i) => B.engel.push([...a, ...P[(i + 1) % 4], 0.1])); }
  // ---- çevre duvarı ve doğudaki kapı ----
  const D0 = buyut(CV, -1.2), D = [...D0, D0[0]]; for (let i = 1; i < D.length; i++) { const a = D[i - 1], b = D[i], l = uz(a, b), t = (q) => ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / (l * l), o = ara(...GECIT, 0.5), to = t(o); const parca = to > 0 && to < 1 && uz(ara(a, b, to), o) < 2 ? [[a, ara(a, b, to - 2.65 / l)], [ara(a, b, to + 2.65 / l), b]] : [[a, b]]; for (const [p, q] of parca) B.duvar(p, q, 0.7, '#9b958a', '#aaa498', 0.2); }
  { const [a, b] = GECIT, F = B.yuz(a, b, Math.min(Y(...a), Y(...b))), R = '#4d4038'; for (const s of [0, F.L]) { B.kutu(F, s - 0.2, s + 0.2, -0.4, 3.2, -0.2, 0.2, R, { arka: true, ust: false }); B.engel.push([...F.xz(s), ...F.xz(s + 0.01), 0.24]); } B.kutu(F, -0.2, F.L + 0.2, 2.85, 3.25, -0.22, 0.22, R, { arka: true, alt: true }); }
}

export function girisKur(zemin, { mobil = false } = {}) { return bolumKur('diyadin_giris', [['ustgecit', [-829, -1329], (B) => { gecitCiz(B); banketCiz(B, zemin); }], ['park', [-1000, -1700], parkCiz]], zemin, mobil); }
export const GIRIS_OLCU = { TABAN, KAPI, K, PARK, CEVRE, DUVAR, YURU: [[[-989.5, -1637.6], [-1000, -1642.6], [-1012, -1647.6], [-1017, -1655], [-1010.2, -1674.5], [-1000.2, -1694], [-991.8, -1709.8], [-983, -1725]], [[-980, -1745], [-973, -1752], [-957.5, -1747.8], [-952.3, -1746.8], [-939.8, -1770.8]], [K(0, -26), K(0, 26)]] }; // deneme betiği için
