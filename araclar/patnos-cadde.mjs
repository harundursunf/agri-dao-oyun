// Patnos'un refüjlü ana caddeleri: node araclar/patnos-cadde.mjs  →  ornek/veri/patnos/cadde.json
//   Refüj ortası, eni ve açıklıkları Esri 2025-04-26 karesinden ölçüldü (yol boyunca düzleştirilmiş şeritte iki bordür arası, 15–20 m'de bir; çarşıda ağaç dipleri).
//   Sıra: ilce-hazirla → bu betik → patnos-arazi (kot düzleme cadde.json'ı da okur). Denetim: node araclar/ilce-cadde-dene.mjs patnos
//   Ortak alanlar: ornek/ilce-cadde.js başındaki açıklama. Yalnız Patnos'ta olan alanlar (ornek/patnos-giris.js okur, ortak düzen bakmaz):
//     yer: caddenin raporda ve oyunda kullanılan adı (haritada iki yolun adı yok; yer adı değil, tarif).
//     boya: [[s0, s1, 'siyah' | 'beyaz' | 'krem'], …]: bordürde sarı ile sıralanan renk (krem: düz solgun sarı). boşsa bordür gri beton.
//     acik: uydudan okunan açıklıklar (bosluk'un aslı; patnos-giris.js kolları yerine oturtunca refüjü yeniden böler). kenar: 1 → kaldırım bordürü de boyalı, şerit çizgisi var.
//     solma: [baş, son] 1 → kol bu uçta 34 m'de haritadaki yerine döner. kaldirimFidan: [s0, s1] sağ kaldırımda 8 m'de bir yaprak döken fidan.
//     ust: [[s0, s1, 'ot' | 'toprak'], …]: refüjün üstü. fidan: { ara, tur: 'cam' | 'karma' | 'ladin', boy: [en az, en çok] }.
import fs from 'node:fs'; import path from 'node:path';
const V = path.join(import.meta.dirname, '../ornek/veri/patnos');
const cift = (p) => Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]), duz = (P) => P.flat().map((v) => Math.round(v * 10) / 10);
const boyu = (p) => { let t = 0; for (let i = 2; i < p.length; i += 2) t += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return t; };
// iki köşe arası uzunsa kırık çizgi Catmull-Rom ile yumuşar (kolun kırıkları direksiyonda hissedilmesin)
const yumusat = (p, ara = 24) => { const P = cift(p), C = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / ara)); for (let k = 0; k < n; k++) { const t = k / n; C.push([0, 1].map((q) => { const m1 = (c[q] - a[q]) / 2 * (Math.hypot(c[0] - b[0], c[1] - b[1]) / Math.max(1, Math.hypot(c[0] - a[0], c[1] - a[1]) / 2)), m2 = (d[q] - b[q]) / 2 * (Math.hypot(c[0] - b[0], c[1] - b[1]) / Math.max(1, Math.hypot(d[0] - b[0], d[1] - b[1]) / 2)); return (2 * t ** 3 - 3 * t * t + 1) * b[q] + (t ** 3 - 2 * t * t + t) * m1 + (-2 * t ** 3 + 3 * t * t) * c[q] + (t ** 3 - t * t) * m2; })); } } C.push(P.at(-1)); return duz(C); };

// ---- ölçülen refüj ortaları (dünya metresi) ----
const D965 = [-3137.6, -1327.2, -3100.6, -1294.4, -3089.1, -1284.6, -3077.4, -1275.2, -3065.3, -1266.3, -3015.5, -1232.8, -3003.3, -1224, -2991.5, -1214.8, -2980, -1205, -2969, -1194.9, -2958.3, -1184.3, -2937.7, -1162.5, -2886.7, -1107.5]; // taktan ışıklı kavşağa; son ~130 m'si üçgen ada (patnos-giris.js)
const BATI = [-2735.7, -1026.3, -2716.7, -1032.6, -2697.1, -1036, -2677.3, -1035.1, -2657.8, -1030.5, -2639.3, -1023.1, -2621.5, -1014, -2516.3, -956.3, -2498.6, -947, -2480.5, -938.5, -2462, -930.8, -2369.2, -893.7, -2276.2, -856.9, -2220.2, -835.4, -2127.1, -799.1, -2033.7, -763.4, -1996.1, -749.9, -1920.6, -723.5, -1844.9, -697.6, -1788, -678.7, -1750, -667, -1692.7, -649.9, -1654.2, -639.2, -1596, -624.6, -1537.9, -609.5, -1363.4, -565.2, -1324.8, -554.9, -1228.5, -527.6, -1170.4, -512.8, -1093.1, -492, -1015.6, -472.4, -880.2, -436.8, -850, -428.9]; // ışıklı kavşaktan dönel kavşağın üçgen adasına
// çarşı: ağaç dipleri (gölgenin güney ucu). Büyük caminin önünde ağaçlar damların gölgesinde: eksen çitin kuzey yüzünden, (−72.8, −82.8) → (−6.9, −50), 9,6–9,9 m kuzeyde: çit önünde ~3 m kaldırım + 5,8 m kol + refüjün yarısı
const CARSI = [-582, -347.2, -566, -338.8, -549, -331.5, -531.2, -324.2, -501.7, -313.2, -470.7, -295.6, -447.2, -284.9, -423.2, -272.8, -399.7, -261.4, -348.2, -236.9, -328.2, -226.4, -306.2, -216.4, -267, -196.4, -248.2, -186.9, -226.4, -176.2, -210, -166.9, -184.2, -153.4, -135.5, -126.9, -108.8, -112.6, -80, -97.9, -63.8, -89.5, -46.1, -80.4, -23.8, -69.1, -5.9, -60.1, 2, -56];
const GUNEY = [-100, 539, -112.1, 551.2, -182.5, 622.1, -210.5, 650.8, -321.1, 766.4, -389.8, 839, -459.6, 910.7, -515.1, 968.3, -611.4, 1069.9, -639.2, 1098.7, -680.3, 1142.3, -721.8, 1185.6, -805.6, 1271.6, -833.1, 1300.6, -846.5, 1315.5, -859.2, 1330.9, -871, 1347, -882.1, 1363.7, -912.7, 1415.3, -923.6, 1432, -936, 1449];

// uydudaki açıklık: iki ucunun dünya yeri → eksende s
const izdusum = (E, x, z) => { let en = 1e9, s = 0, L = 0; for (let i = 2; i < E.length; i += 2) { const dx = E[i] - E[i - 2], dz = E[i + 1] - E[i - 1], l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - E[i - 2]) * dx + (z - E[i - 1]) * dz) / l / l)), u = Math.hypot(E[i - 2] + dx * t - x, E[i - 1] + dz * t - z); if (u < en) { en = u; s = L + l * t; } L += l; } return s; };
const acik = (E, L) => L.map(([x0, z0, x1, z1]) => [izdusum(E, x0, z0), izdusum(E, x1, z1)].map((v) => Math.round(v * 10) / 10));

const C = [];
{ const E = yumusat(D965), b = boyu(E);
  C.push({ ad: 'Patnos - Tutak Yolu', yer: 'Tutak yönü (D965)', refuj: 4.2, g: 8.5, kaldirim: 2, bol: 1, orta: { ara: 40, yuk: 11 }, iriAgac: 0, eksen: E, bosluk: [], agacsiz: [], ustgecit: [], solma: [1, 0], kenar: 1, kaldirimFidan: [20, 300], boya: [[0, b, 'beyaz']], ust: [[0, b, 'ot']], fidan: { ara: 14, tur: 'cam', boy: [1.4, 2.4] } }); }
{ const E = yumusat(BATI), b = boyu(E), t = izdusum(E, -2255, -848);
  C.push({ ad: '', yer: 'Batı girişi', refuj: 4.3, g: 8.5, kaldirim: 2.2, bol: 1, orta: { ara: 40, yuk: 11 }, iriAgac: 0, eksen: E, bosluk: acik(E, [[-1713, -656.1, -1704.5, -653.4], [-1141.5, -505, -1133, -502.7]]), agacsiz: [], ustgecit: [], solma: [0, 0], kenar: 1, kaldirimFidan: [45, 1690], boya: [[0, 70, 'siyah'], [70, b, 'beyaz']], ust: [[0, t, 'ot'], [t, b, 'toprak']], fidan: { ara: 14, tur: 'cam', boy: [1.2, 2.4] } }); }
{ const E = yumusat(CARSI, 16), o = { refuj: 1.6, g: 5.8, kaldirim: 2.6, bol: 1, orta: { ara: 24, yuk: 8 }, iriAgac: 0, eksen: E, agacsiz: [], ustgecit: [] };
  C.push({ ad: 'Van-Ağrı yolu', yer: 'Çarşı caddesi', ...o, bosluk: acik(E, [[-499, -312.2, -473, -297.5], [-301, -214.3, -269, -198], [-245, -185.8, -229, -178], [-160, -140.8, -138, -128.8], [-17.4, -66, 2, -56]]), solma: [0, 0], boya: [], ust: [], fidan: { ara: 6, tur: 'ladin', boy: [2.6, 4.8] } });
  C.push({ ad: '', yer: 'Çarşı caddesi (öbür kol)', ...o, bosluk: [[0, Math.round(boyu(E) * 10) / 10]] }); } // iki kolun haritadaki adı ayrı: refüjü birinci kayıt çizer, bu yalnız kolu yerine taşır
{ const E = yumusat(GUNEY), b = boyu(E);
  C.push({ ad: '', yer: 'Güney caddesi', refuj: 3.2, g: 8, kaldirim: 2, bol: 1, orta: { ara: 36, yuk: 9 }, iriAgac: 0, eksen: E, bosluk: [], agacsiz: [], ustgecit: [], solma: [1, 1], boya: [[0, b, 'krem']], ust: [[0, b, 'toprak']], fidan: { ara: 5.5, tur: 'karma', boy: [2.2, 4.4] } }); }
{ const G = C.at(-1); // güney şeridinde s (0: −45, 471) → refüj ortası: açıklıklar şeritten okundu, köşeler ölçüm çizgisinde
  const s0 = 88; G.bosluk = [[250, 267], [430, 445], [583, 602], [810, 833], [866, 885], [1102, 1125]].map((q) => q.map((v) => v - s0)); }
for (const c of C) if (c.bosluk.length !== 1 || c.bosluk[0][0]) c.acik = c.bosluk;
fs.writeFileSync(path.join(V, 'cadde.json'), JSON.stringify(C)); for (const c of C) console.log(c.yer, 'boy', Math.round(boyu(c.eksen)), 'köşe', c.eksen.length / 2, 'refüj', c.refuj, 'kol', c.g, 'açıklık', JSON.stringify(c.bosluk));
