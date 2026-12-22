// node araclar/ciftepinar-yaz.mjs — Çiftepınar'ın kalanı: sokaklar ve binalar → ornek/veri/mahalle/ciftepinar-guney.json (dosyayı baştan yazar).
// Ölçü ağı (u, v): merkez (-4000, -2750), açı 37°; mahallenin sokak ızgarası bu ağda düz. Değerler Bing uydudan 7–10 px/m karelerde okundu.
// Sokaklar "sabit" yazılır (yollar.json kaydırması uygulanmaz); bitmiş adalardaki parsel ölçülü kesimler bugünkü yerleriyle aynen aktarılır.
import fs from 'node:fs';
import * as M from '../ornek/mahalle.js';
import { binalariKur } from './ciftepinar-bina.mjs';
const VERI = new URL('../ornek/veri/', import.meta.url), oku = (f) => JSON.parse(fs.readFileSync(new URL(f, VERI), 'utf8'));
export const MERKEZ = [-4000, -2750], ACI = 37;
const D = M.parcaDonusum({ merkez: MERKEZ, aci: ACI }), r2 = (v) => Math.round(v * 100) / 100, W = (u, v) => D.dunya(u, v).map(r2);
const ham = oku('sehir.json').yollar, cif = oku('mahalle/ciftepinar.json'), agri = oku('mahalle/agri-caddesi.json'), yol = oku('mahalle/yollar.json');
const S0 = { yollar: structuredClone(ham) }, S1 = { yollar: structuredClone(ham) };
M.yollariDuzelt(S0, [structuredClone(agri)]); M.yollariDuzelt(S1, [cif, structuredClone(agri), yol]); // S0: yalnız Ağrı Cd. kayıtları; S1: bugünkü hâl
const cift = (p) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
// n numaralı ham sokağın k. köşesinin bugünkü (kaydırılmış) yeri
const kose = (n, k) => { const x = ham[n].p[k * 2], z = ham[n].p[k * 2 + 1]; let en = [Infinity]; for (const q of cift(S1.yollar[n].p)) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < en[0]) en = [d, q]; } return en[1]; };
const nokta = (P) => P.flatMap((q) => (q.w ? q.w : W(q[0], q[1]))), w = (q) => ({ w: q });
const sokaklar = [];
const yaz = (n, not, uc, sil, P, ek = {}) => { const p = ham[n].p; sokaklar.push({ not, eski: [p[0], p[1], p[p.length - 2], p[p.length - 1]], uc, sil: sil === 'hep' ? S0.yollar[n].p.length / 2 : sil, p: nokta(P), sabit: 1, ...ek }); };
const yeni = (not, s, g, P, ek = {}) => sokaklar.push({ not, yeni: 1, s, g, p: nokta(P), sabit: 1, ...ek });

// ---- kavşaklar ----
const A1 = [-228.5, 5.5], A3 = [44.8, 6.2], B1 = [-232.3, 107.5], B2 = [-89.5, 106], B3 = [44.6, 114.3], B5 = [260, 117.8];
const C1 = [-232, 223.9], C2 = [-91.3, 223.6], C3 = [43.6, 226], C4 = [137.2, 228.5], C5 = [149, 228], D1 = [-230.5, 337.5], E0 = [45.5, 339], KALE = [267, -49.5], CIK = [299.5, 9.5];
const dar = [44.3, -45.9];
// refüjlü ara cadde: refüjün ortası (uyduda ağaç sırası ve çift kollu direkler)
const ekU = (v) => 145.3 + (v + 85) * 0.0155, REFUJ = 2, KOLG = 7.2, uz = REFUJ / 2 + KOLG / 2;
const batiKol = (v) => [ekU(v) - uz, v], doguKol = (v) => [ekU(v) + uz, v];
const N = w(kose(274, 0)); // İshak Paşa Sarayı yolu kavşağı
// doğu yamacının kavşakları
const J276 = [331.5, 113], J252 = [370, -109], J279 = [316, -69], J288 = [478.5, -110.6], J299 = [488, -63.7], J257 = [443, 277.5], J260 = [454, 149], J261 = [459, 149.3], J289 = [233, -222], J294 = [238, -278];

// ---- dikine (u sabit) sokaklar ----
yaz(143, 'u −230, güneyi', 'son', 6, [D1]);
yeni('u −230, orta', 'ara', 6, [D1, [-230.8, 315], [-231.3, 285], [-231.6, 262], [-231.6, 240], C1, [-233.5, 200], [-233.5, 125], B1]);
yeni('u −230, kuzey', 'ara', 5.5, [B1, [-231, 85], [-229.5, 57], [-229.5, 15], A1, [-227.8, -8], [-227.4, -45], [-226.8, -62], [-227, -99], w(kose(177, 1))]);
{ const kuzey = cift(S1.yollar[159].p).filter(([x, z]) => D.yerel(x, z)[1] < 90).map(w); yaz(159, 'u −90, bitmiş adalar', 'bas', 'hep', [...kuzey, B2], { g: 7 }); }
yeni('u −90, güney', 'sokak', 5.5, [B2, [-89.6, 125], [-89.5, 165], [-90.3, 205], C2, [-93.5, 238], [-93.3, 262], [-91.5, 280], [-90.8, 292]]);
yeni('dere boyu yol', 'sokak', 3.6, [[-90.8, 292], [-84.5, 303], [-74, 312], [-55, 314.3], [-32, 311.5], [-19, 318], [-7, 327], [6.8, 330.3]]);
yaz(275, 'u 45, Rıfkı Başkaya–çarşı', 'bas', 'hep', [w(kose(275, 0)), [43.2, -200], [43.6, -180], [43.5, -150], [43.3, -120], w(kose(275, 1))], { g: 5.5 });
yeni('u 45, çarşının arkası', 'ara', 4.4, [w(kose(275, 1)), [43.9, -100], [44.1, -75], dar]);
yeni('u 45, dereye kadar', 'ara', 5, [dar, [44.9, -25], A3, [45, 30], [44.7, 70], [44.8, 100], B3, [43.9, 150], [43.4, 190], C3, [44.6, 262], [45, 300], E0]);
yeni('u 45, güney ucu', 'ara', 7, [E0, [44, 360], w([ham[275].p.at(-2), ham[275].p.at(-1)])]);
yaz(286, 'u 138 dar sokak', 'bas', 2, [[138, 295.4], [137, 262], C4], { g: 3.6 });
// ---- refüjlü ara cadde: haritada tek çizgi; iki tek yönlü kol olarak kurulur (caddeler) ----
yaz(274, 'refüjlü ara cadde, batı kolu', 'bas', 'hep', [N, C5]);
yeni('refüjlü ara cadde, doğu kolu', 'sokak', KOLG, [C5, N]);
// Rıfkı Başkaya Cd.'nin çarşı ucuna inen kesimi de refüjlü: haritadaki caddenin ilk köşesi ayrılıp iki kol olur
const R = w(kose(251, 1)), RIFKI = ham[251].ad; sokaklar.push({ not: 'Rıfkı Başkaya Cd. başı ayrıldı', eski: [ham[251].p[0], ham[251].p[1], ham[251].p.at(-2), ham[251].p.at(-1)], uc: 'bas', sil: 1, p: [] });
yeni('Rıfkı Başkaya Cd. refüjlü kesim, batı kolu', 'ara', 6.4, [R, N], { ad: RIFKI }); yeni('Rıfkı Başkaya Cd. refüjlü kesim, doğu kolu', 'ara', 6.4, [N, R], { ad: RIFKI });
// ---- enine (v sabit) sokaklar ----
{ const P = cift(S1.yollar[154].p).map((q) => [...D.yerel(...q), q]), a = [], b = []; // Büyük Ağrı Cad.: parsel ölçülü çizgi, iki kavşak yerine oturtulur
  for (const [u, v, q] of P) { if (u < 36 && u > -217) a.push(w(q)); if (u < -240) b.push(w(q)); }
  yaz(154, 'Büyük Ağrı Cad.', 'bas', 'hep', [A3, ...a, A1], { g: 6.5 }); yeni('Büyük Ağrı Cad. batı', 'sokak', 5, [A1, ...b], { ad: ham[154].ad }); }
yaz(278, 'Büyük Ağrı Cad. doğusu', 'bas', 'hep', [CIK, [282, 8], [265, 7.8], [215, 8.3], [175, 8.5], doguKol(6.6), batiKol(6), [126, 5], [100, 5], A3], { g: 5.5, kol: [5, 6] });
yaz(276, 'v 115', 'bas', 'hep', [J276, [320, 114.2], [307.6, 114.9], [291, 115.7], [275.3, 116.6], B5, [230, 117.4], [175, 115.8], doguKol(115.4), batiKol(114.9), [138, 114.6], [116, 114.8], [100, 116.9], [70, 116.8], B3, [30, 113.5], [0, 112.4], [-50, 112.4], [-75, 110.6], B2, [-98, 102.3], [-110, 100.8], [-150, 101.6], [-190, 104], B1], { g: 5, kol: [7, 8] });
yaz(149, 'v 225', 'bas', 'hep', [C5, C4, [100, 228.3], C3, [0, 225.3], [-50, 224], C2, [-160, 222.4], [-205, 222.8], C1, [-262, 225.6], [-290, 226.2], [-304.3, 226.9], [-318.5, 229.5], w([ham[149].p.at(-2), ham[149].p.at(-1)])], { g: 6 });
yaz(282, 'çarşı arkası dar sokak', 'bas', 'hep', [w(kose(282, 0)), w(kose(282, 1)), [20, -46.8], dar], { g: 3.6 });
yaz(176, 'v 105, batı', 'bas', 'hep', [B1, [-251.2, 110.2], [-285, 108.3], [-300, 104.8], [-337.6, 103.8]], { g: 4.5 });
yaz(252, 'Kale Sk.', 'bas', 'hep', [batiKol(-51), doguKol(-51), [244.5, -50.5], KALE, [287, -53], [302, -59], J279, [330, -79.5], [350, -92], [361, -99.5], J252], { kol: [0, 1] });
sokaklar.push({ not: 'Ararat Sok. ağzı', eski: [ham[205].p[0], ham[205].p[1], ham[205].p.at(-2), ham[205].p.at(-1)], uc: 'son', sil: 3, p: [ham[205].p.at(-2), ham[205].p.at(-1), ...W(-391, -9), ...W(-398, 0)] });
yaz(151, 'v 336', 'bas', 1, [D1]); yaz(204, 'v 338', 'son', 1, [D1]);
yaz(285, 'dere köprüsü doğusu', 'bas', 3, [[6.8, 330.3], [19.8, 333], [32, 336], E0], { tut: 1 });
yeni('dere yamacındaki bloklara çıkan dar yol', 'sokak', 3, [B1, [-243, 97.5], [-256, 87.5], [-266, 75.5], [-275, 63.5], [-283, 52], [-296, 42]]);
// ---- doğu: eğri sokak ----
yaz(277, 'doğu eğrisi, güney', 'bas', 'hep', [E0, [70, 331], [96, 317.5], [118, 305.4], [138, 295.4], [151, 288.8], [163, 284], [174, 277.5], [200, 244.7], [226, 212], [239.5, 191], [241, 182], [245, 168], [249, 152], [253.5, 135], B5], { g: 5 });
yeni('doğu eğrisi, kuzey', 'sokak', 3.6, [B5, [262, 110], [267, 96], [271.5, 82], [274, 71], [277, 61], [283, 51], [289, 42], [295, 33], [298.5, 24], CIK, [297, 3], [293, -6], [286, -13], [276, -16.5], [271.5, -24], [270.5, -36], KALE]);
yaz(280, 'yamaç yolu', 'bas', 'hep', [[239.5, 191], [251, 199.5], [264, 208.5], [283, 221], [299, 232], [306, 237.5], [313, 245], [327, 261]], { g: 5 });
yaz(283, 'güneye inen sokak', 'bas', 2, [[163, 284], [163.8, 297], [165, 312], [169, 333]], { g: 5 });

// ---- kuzeydoğu ve doğu yamacı: haritadaki çizgiler 3–7 m kaymıştı ----
yaz(271, 'İshak Paşa Sarayı yolu, kasabadaki ucu', 'son', 5, [[542, -111.3], J288, [420, -110.3], J252, [330, -107.8], [300, -107], [260, -106.8], [200, -107.3], N].reverse()); // 'son' ucunda noktalar uçtan içeri yazılır
yaz(279, 'Kale Sk. altındaki geçit', 'bas', 'hep', [J279, [325, -58], [332.5, -49], [339, -41], [346, -34]], { g: 3 });
yaz(288, 'Ogar Sk.', 'bas', 'hep', [J288, [479.5, -101], [481.5, -91], [484.4, -78], J299, [492.5, -49.4], [494.7, -35], [496, -21], [499.3, -6.6], [501, 0]], { g: 5 });
yaz(299, 'Ogar Sk. batısı, toprak yol', 'bas', 'hep', [[375, -6.6], [381, -15], [386.6, -23], [394, -31], [402, -37.5], [411, -43.7], [418, -46], [429.4, -48.7], [441, -51.6], [455, -54.4], [468, -56], [479, -59], J299]);
yaz(256, 'yamaç yolu, batı', 'son', 20, [[511, 327.5], [495, 314.4], [476, 301], [457, 287.8], J257, [431.7, 267.8], [422.8, 259], [416, 245.5], [410.5, 230], [402.8, 212], [396.3, 202], [385.9, 190.7], [376.3, 179.3], [369.9, 167.9], [363.7, 156.4], [356, 145], [347.7, 133.6], [339.9, 122], J276, [328, 98], [328.9, 84], [330, 73], [329.5, 67]].reverse(), { g: 5.5 });
yaz(257, 'yamaç yolu, doğu', 'son', 28, [J257, [446, 267.8], [448.3, 259], [450.6, 245.5], [455.5, 230], [455.7, 212], [452.8, 203.6], [452.4, 191], [452.9, 179], [452.9, 168], [453.4, 158], J260, [448.5, 141], [443, 132.5], [438.4, 125], [433.4, 118], [429.4, 110.7], [426.3, 102], [424.6, 92], [423.7, 82], [424.6, 72], [427.4, 62], [428.3, 53.6], [428.3, 39], [425.5, 27], [422, 20], [417.5, 14.5], [412, 9], [406, 3]].reverse(), { g: 5 });
yaz(260, 'dar yamaç yolu, üst', 'bas', 'hep', [J260, J261, [467, 146], [476.3, 138.9], [487.7, 130.3], [496.3, 123.6], [502, 118.7], w([ham[260].p.at(-2), ham[260].p.at(-1)])], { g: 4 });
yaz(261, 'dar yamaç yolu, alt', 'bas', 'hep', [J261, [463, 153], [469, 155.7], [479, 156.4], [489, 154], [497.7, 147.9], [504.9, 139.3], [511.5, 131.5]], { g: 4.5 });
yaz(300, 'doğu ucundaki salonlara inen yol', 'bas', 'hep', [w([ham[300].p[0], ham[300].p[1]]), [636.5, -106], [633, -95], [628.5, -84], [623, -72.5], [617, -56], [610, -38], [603, -20], [598, -5], [597.5, 3], [602, 8.5], [612, 10], [640, 11], [677, 12.2]], { g: 3.6 });
yaz(289, 'Rıfkı Başkaya Cd. ucundan kuzeye', 'bas', 7, [w([ham[289].p[0], ham[289].p[1]]), [227, -217], J289, [235.5, -232], [236, -242], [237, -260], J294, [240.5, -300], [242.5, -325]]);
yaz(294, 'kuzeydoğu, doğuya giden yol', 'bas', 1, [J294]);
yaz(265, 'kuzeydoğu duvar yolu', 'bas', 3, [w([ham[265].p[0], ham[265].p[1]]), [106, -528], [118, -514.5], [133, -496.7], [148, -480.5], [163, -463], [172, -451]]);
yeni('haritada olmayan yol: Rıfkı Başkaya Cd. ucundan güneydoğuya', 'sokak', 6, [J289, [240.5, -212.5], [249, -204], [262, -195.5], [276, -186.5], [292, -177], [308, -170], [322, -165.5], [338, -160.5]]);

const eksen = [], V0 = -92, V1 = 207; for (let v = V0; v <= V1 + 0.1; v += (V1 - V0) / 8) eksen.push(...W(ekU(v), v));
const kes = (a, b) => [r2(a - V0), r2(b - V0)], S = kose(274, 0), G = W(...C5);
const caddeler = [{ ad: 'Çiftepınar refüjlü ara cadde', adsiz: 1, refuj: REFUJ, g: KOLG, kaldirim: 2.2, lale: 0, eksen, bosluk: [kes(-60, -43), kes(-1, 15), kes(110, 124)], kollar: [{ yon: 'dogu', eski: [...S, ...G], bas: W(ekU(-100) - uz + 0.6, -100), son: W(ekU(215) - uz + 0.6, 215) }, { yon: 'bati', eski: [...G, ...S], bas: W(ekU(215) + uz - 0.6, 215), son: W(ekU(-100) + uz - 0.6, -100) }] },
  { ad: RIFKI, refuj: 2, g: 6.4, kaldirim: 2.2, lale: 0, eksen: [-198, -170, -143, -119].flatMap((v) => W(146.4, v)), bosluk: [], kollar: [{ yon: 'dogu', eski: [...R.w, ...S], bas: W(142.8, -204), son: W(142.6, -112.5) }, { yon: 'bati', eski: [...S, ...R.w], bas: [...W(147.2, -112.4), ...W(149.9, -115.4)], son: W(150, -204) }] }];

const J = { ad: 'Çiftepınar', kaynak: 'Uydu görüntüsü (dam köşeleri, gölge boyundan yükseklik) + u −230 sokağında kullanıcının sürüş videosu (kat, renk; 2026-12-22). İşletme adı yazılmadı.', egiklik: { aci: 0, k: 0.26, not: 'Ağrı Cd. ile aynı uydu karesi: damlar güneye yükseklik × 0,26 kaymış (cephe bantlarından ölçüldü)' }, caddeler, sokaklar, parcalar: [] };
J.parcalar = binalariKur({ M, J, D, MERKEZ, ACI, cif, agri, yol, oku });
const t = JSON.stringify, s = `{\n "ad": ${t(J.ad)},\n "kaynak": ${t(J.kaynak)},\n "egiklik": ${t(J.egiklik)},\n "caddeler": [\n  ${caddeler.map(t).join(',\n  ')}\n ],\n "sokaklar": [\n  ${sokaklar.map(t).join(',\n  ')}\n ],\n "parcalar": [${J.parcalar.map((p) => { const { binalar, ...r } = p; return '\n  ' + t(r).slice(0, -1) + ', "binalar": [\n   ' + binalar.map(t).join(',\n   ') + '\n  ]}'; }).join(',')}\n ]\n}\n`;
JSON.parse(s); fs.writeFileSync(new URL('mahalle/ciftepinar-guney.json', VERI), s);
console.log(sokaklar.length, 'sokak,', J.parcalar.length, 'parça,', J.parcalar.reduce((a, p) => a + p.binalar.length, 0), 'bina');
