// Ağrı Hüseyin Celal Yardımcı Fen Lisesi (Ağrı Merkez, doğu girişi): pembe-kahve dört katlı okul, altı renkli sütunlu giriş, turuncu çerçeveli tabela, mermer merdiven, bordürlü çim şeritli taş avlu, araç kapısı (kodla çizim).
//   FEN_YER | fenVeri(sehir): dunyaKur'dan önce | fenBos(x, z) | fenKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: dört fotoğraf (Ağrı Basın'ın havadan ve girişten iki karesi, okulun kapısından çekilmiş bir kare; iletisim/kurumlar/foto-merkez 11, 48, 49, 50). Ölçüler iki fotoğrafın kamera yeri çözülerek çıkarıldı
//   (1200 pikselde 2–4 piksel tutuyor); yer, avlu, bordür, ağaç uydudan: 49'un çözülen kamera yeri uydudaki araç kapısına, 48'deki çim şeridi uydudakine yarım metre içinde oturuyor.
//   Yapı 24 derslikli Bakanlık tipinin küçüğüdür (orta cephe 10 değil 7 pencere, çıkmalar 3,7 m); mebGovde'nin planı tutmadığı için gövde burada kurulur.
// TAHMİN: güney ve doğu cepheler, araç kapısının üst örtüsünün ayağı ve kulübesi (uyduda yalnız üstü görünüyor), tel duvarın biçimi. Girişteki büst çizilmedi: yalnız kaidesi var. Bahçenin kuzeyindeki ikinci büyük yapı ile salon oyunun kendi binasıdır.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, pano, kirma, besik, izgara, camKapi, parca, cokgen, tekPencere, bayrak, uz, ara, TIP, SOGUK, yerAc, duvarAyikla } from './tutak-ortak.js';
import { duvarKaydet } from './tutak-cephe.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, tel, kanat, kulube, rampa, merkezMi, yuvarla, yolEkle, ladin } from './okul-ortak.js';

const O = [2993.8, 689.2], W = cerceve(O, 90), G = cerceve([2904.4, 678.5], 90), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u güneye, v batıya (avluya); G: araç kapısı, +v dışarıya (batıdaki sokağa)
const PEMBE = '#dcc5bb', KAHVE = '#ab8f81', TAS = '#ac9a82', SACAK = '#56302f', DAM = '#7c343a', SOVE = '#d6c0b6', BEYAZ = '#f0eeea', TURUNCU = '#d9783f', KREM = '#ddd6c6', MERMER = '#cbbfae', DEMIR = '#26282a';
const H = 15.85, KH = 3.25, KAT = 3.2, TASUST = 1.85, EGIM = 0.335, YER = 0.72; // yükseklikler gövde kotundan; KAT: zemin kat döşemesi, YER: avlunun gövde kotuna göre yüksekliği
// dış çizgi (u, v), ön yüzden başlayıp dolanır; üçüncü değer o noktadan başlayan kenarın düzeni
const CIZGI = [[0, 3.8, 'sagir'], [7.5, 3.8, 'kose'], [7.5, 4.6, 'cikma'], [11.1, 4.6, 'donus'], [11.1, 1.9, 'merdiven'], [16.3, 1.9, 'yanak'], [16.3, 3.2, 'on'], [34.9, 3.2, 'yanak'], [34.9, 1, 'merdiven'], [40.6, 1, 'ic'], [40.6, 12.4, 'cikma'], [44.4, 12.4, 'donus'], [44.4, 10.7, 'sagir'], [51.9, 10.7, 'yan'],
  [51.9, -18.2, 'sagir'], [44.4, -18.2, 'donus'], [44.4, -19.7, 'arkacikma'], [40.6, -19.7, 'ara'], [40.6, -13.5, 'arkamerd'], [34.9, -13.5, 'yanak'], [34.9, -15.8, 'arka'], [16.3, -15.8, 'yanak'], [16.3, -13.5, 'arkamerd'], [11.1, -13.5, 'ara'], [11.1, -19.2, 'arkacikma'], [7.5, -19.2, 'donus'], [7.5, -17.7, 'sagir'], [0, -17.7, 'yan']];
const RENK = { cikma: PEMBE, kose: PEMBE, donus: PEMBE, on: PEMBE, yan: PEMBE, arka: PEMBE, arkacikma: PEMBE };
const TERAS = [17.1, 3.2, 34.3, 7.3], MER = [21.8, 29], ORTA = 25.4, KULUBE = [2905.9, 670.2, 2909.7, 675.2];
const TABAN = { ana: CIZGI.map((q) => W(q[0], q[1])), teras: dunya(W, TERAS), kulube: [[KULUBE[0], KULUBE[3]], [KULUBE[2], KULUBE[3]], [KULUBE[2], KULUBE[1]], [KULUBE[0], KULUBE[1]]] };
const KAMPUS = [[2903, 664.4], [2984, 664.4], [2984, 666.6], [3022.8, 666.6], [3022.8, 748.6], [2977, 746.6], [2903, 743.4]]; // tel çizgisi (kuzeyi açık: yerleşke sürer)
const AVLU = [[[2903.4, 665.4], [2984, 665.4], [2984, 666.8], [3021, 666.8], [3021, 683], [2903.4, 683]], [[2925, 683], [2977, 683], [2984, 689], [2984, 727.6], [2976.4, 739.8], [2925, 739]], [[3010.5, 683], [3021, 683], [3021, 713], [3010.5, 713]]];
const CIM = [[[2911, 681.9], [2930, 681.9], [2930, 684.6], [2911, 684.6]], [[2938, 682.2], [2965, 682.8], [2965, 685.5], [2938, 685]], [[2944.4, 685.4], [2947, 685.4], [2947, 739.6], [2944.4, 739.6]], [[2911, 672.6], [2930, 672.6], [2930, 674.9], [2911, 674.9]], [[2938, 672.6], [2966, 672.8], [2966, 675], [2938, 674.9]],
  [[2977, 683.1], [2994, 683.1], [2994, 705.4], [2982.6, 705.4], [2982.3, 689.3], [2977, 689]], [[2983.2, 719], [2989.4, 719], [2989.4, 724.6], [2983.8, 726]], [[2975.9, 728.2], [2981.9, 728.8], [2984.5, 741], [2977, 741]]];
const BORDUR = [[[2911, 681.9], [2930, 681.9], [2930, 684.6], [2925, 684.6]], [[2944.4, 685.2], [2938, 685], [2938, 682.2], [2965, 682.8], [2965, 685.5], [2947, 685.4], [2947, 739.6]], [[2944.4, 685.2], [2944.4, 739.6]], [[2977, 683.1], [2977, 689], [2982.3, 689.3], [2982.6, 705.4]], [[2983.2, 719], [2983.8, 726]], [[2981.9, 728.8], [2975.9, 728.2], [2977, 740]], [[2925, 684.6], [2925, 739]]];
const YOL = [[2890.95, 678.5], [2904.4, 678.5], [2912.4, 678.5]], RAMPA = [-2.3, 2.3, -7.8, -10.3, -15];
const AGAC = [...[687.8, 692.6, 697.9, 701.9, 705.8, 709.6, 714, 718.6, 723, 727.4, 731.8, 736].map((z, i) => [2945.7, z, 2, 2.5 + (i % 3) * 0.3]), ...[[2963.4, 684.2], [2959, 684], [2954.5, 683.9], [2949.6, 683.8], [2940.6, 683.6], [2927, 683.3], [2921.5, 683.2], [2916, 683.2], [2911.8, 683.2]].map((q, i) => [...q, 2, 2.6 + (i % 3) * 0.25]),
  [2914, 673.7, 2, 5.6], [2921.6, 673.7, 2, 5], [2926.4, 673.7, 2, 5.4], [2940.6, 673.8, 2, 4.6], [2946, 673.8, 2, 5.2], [2952, 673.8, 2, 4.6], [2983.4, 690.6, 2, 5], [2985.2, 702.6, 2, 3.6], [2985.6, 723.6, 1, 4.2], [2980, 736.2, 2, 2.4], [2909, 692, 3, 3.2], [2916, 700, 3, 3.6], [2908, 712, 3, 3], [2965, 742.6, 2, 3.4], [2908, 741.6, 2, 3]];
const LADIN = [[2985, 692.6, 2.6], [2986.2, 696.4, 2.2], [2985.8, 699.6, 2.8], [2979.4, 730.4, 2.4]], LAMBA = [[2945.6, 694.9, 1], [2964.2, 684.6, 1], [2939.2, 683.6, 1], [2945.6, 729.6, 1]];
const ARAC = [[2974.4, 722, 0], [2974.2, 725, 0], [2972.6, 733, 0]];
export const FEN_YER = [{ x: 2950, z: 705, r: 95 }];
export const fenBos = (x, z) => x > 2902 && x < 3023 && z > 664 && z < 749 && icinde(x, z, KAMPUS);
export function fenVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezFen) return 0; const n = yerAc(sehir, 'fen', TABAN, { temiz: [[[2911, 664.5], [2968, 664.5], [2968, 682], [2911, 682]]] }); duvarAyikla(sehir, fenBos); // temiz: refüjdeki ağaçlar açık haritada küçük bina sanılmış
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, ...AVLU.map((p) => ({ p: yuvarla(p), t: 'otopark' })), ...CIM.map((p) => ({ p: yuvarla(p), t: 'bahce' }))); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC); (sehir.otoparkArac ??= []).push(...ARAC);
  yolEkle(sehir, YOL, 4.6, 'servis', { kose: 3 }); sehir.merkezFen = true; return n;
}

let ON = null; // tabelanın yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const y0 = B.Y(...W(ORTA, 12)) + 0.04 - YER, y = (h) => y0 + h, q = (u, v, h) => { const w = W(u, v); return [w[0], h, w[1]]; }, pen = { kat: 5, kh: KH, w: 1.35, h: 1.55, alt: 0.66, stil: 1, cerceve: '#f6f5f1', sove: SOVE };
  const L = yuzler(TABAN.ana); L.forEach((F, i) => { const ad = CIZGI[i][2]; duvarKaydet(B, F, y0, y(H), RENK[ad] ?? KAHVE); B.engel.push([...F.a, ...F.b, 0.15]); });
  // camların yatay kaydı (yalnız bilgisayarda): üst bölme açılır kanattır
  const ser = (F, a, b, h, o = 0.062) => { if (!B.mobil) parca(B, F, a, b, y(h), y(h + 0.065), '#f6f5f1', o, TIP.PVC); }, sira = (F, n, P, pay, w, k0, atla) => { for (let k = k0; k < 5; k++) for (let e = 0; e < n; e++) { const s = pay + (e + 0.5) * P; if (!atla?.(s, k)) ser(F, s - w / 2 + 0.03, s + w / 2 - 0.03, k * KH + 1.6, 0.015); } };
  const tur = (ad) => L.filter((_, i) => CIZGI[i][2] === ad), bant = (F, a, b, k, kn = 0.8) => { camKapi(B, F, a, b, y(k * KH + 0.56), y(k * KH + 2.12), { kanat: kn, cerceve: '#f6f5f1', o: 0.05 }); ser(F, a, b, k * KH + 1.42); };
  L.forEach((F, i) => { if (CIZGI[i][2] === 'on') return; const g = Math.max(...[0, 0.5, 1].map((s) => { const p = F.P(F.L * s, 0); return B.Y(p[0], p[2]); })); parca(B, F, 0, F.L, Math.min(y0, g) - 1, y(TASUST), TAS, 0.045, TIP.TAS); });
  // ön orta cephe: üstte üç sıra yedi pencere; zemin katta yarım boy turuncu, üstü krem, iki yanda geniş pencereler, ortada üç kapı
  { const F = tur('on')[0], s = (u) => u - 16.3; izgara(B, F, { ...pen, n: 7, P: 2.5, pay: s(ORTA) - 8.75, atla: (_, k) => k < 2 }); sira(F, 7, 2.5, s(ORTA) - 8.75, 1.35, 2); parca(B, F, 0, F.L, y(KAT - 0.1), y(KAT + 0.95), '#dd8c62', 0.02); parca(B, F, 0, F.L, y(KAT + 0.95), y(5.75), KREM, 0.02);
    for (const e of [-7.5, -5, 5, 7.5]) tekPencere(B, F, s(ORTA + e), y(KAT + 0.8), 1.95, 1.7, { stil: 0, cerceve: '#dcdad4', sove: KREM }); for (const e of [-2.5, 0, 2.5]) camKapi(B, F, s(ORTA + e) - 1.05, s(ORTA + e) + 1.05, y(KAT), y(KAT + 2.45), { cerceve: e ? '#2b2d2f' : '#d5d5d1', kanat: e ? 0.7 : 1.05 }); for (const e of [-2.5, 2.5]) parca(B, F, s(ORTA + e) - 1.05, s(ORTA + e) + (e < 0 ? 0.3 : 1.05), y(KAT + 0.02), y(KAT + 1.05), '#222426', 0.09, TIP.METAL); }
  // çıkmalar: her katta bant pencere; kuzeydeki kuzeye, güneydeki merdiven tarafına döner
  tur('cikma').forEach((F) => { for (let k = 1; k < 5; k++) bant(F, 0.05, F.L - 0.42, k); }); for (let k = 1; k < 5; k++) { bant(tur('kose')[0], 0.05, 0.75, k); const F = tur('ic')[0]; bant(F, F.L - 0.92, F.L - 0.05, k, 0.45); }
  { const F = tur('ic')[0]; izgara(B, F, { ...pen, w: 1.2, n: 3, P: 2.63, pay: 1.85, atla: (_, k) => !k }); sira(F, 3, 2.63, 1.85, 1.2, 1); parca(B, F, F.L - 0.98, F.L, y(TASUST), y(H), PEMBE, 0.02); }
  // merdiven bölümleri: koyu duvar üstünde açık renk düşey ayaklar, aralarında yarım kot dar pencereler; altta iki küçük pencere
  tur('merdiven').forEach((F, i) => { const P = i ? [[0, 0.9], [1.5, 2.5], [3.1, 4.1], [4.7, 5.7]] : [[0, 0.85], [1.45, 2.4], [3, 3.95], [4.55, 5.2]]; for (const [a, b] of P) parca(B, F, a, b, y(4.3), y(15.25), PEMBE, 0.06); for (let e = 0; e < 3; e++) for (const h of [5.45, 8.7, 11.95]) tekPencere(B, F, (P[e][1] + P[e + 1][0]) / 2, y(h), 0.42, 1.55, { stil: 1, sove: KAHVE });
    if (!i) for (const s of [1.15, 2.7]) tekPencere(B, F, s, y(2.85), 0.5, 0.85, { stil: 1, sove: BEYAZ }); else camKapi(B, F, 2.3, 3.4, y(0.85), y(2.95), { cerceve: '#3a3d3f', kanat: 0.55 }); });
  // yanlar: pencereler ve ortada koyu düşey yarık (kuzey yüz fotoğraftan)
  tur('yan').forEach((F, i) => { const n = i ? 8 : 11, e = i ? 4 : 5, p = 2.62, pay = (F.L - n * p) / 2, m = pay + (e + 0.5) * p; izgara(B, F, { ...pen, w: 1.2, n, P: p, pay, atla: (s, k) => !k || Math.abs(s - m) < 0.6 }); sira(F, n, p, pay, 1.2, 1, (s) => Math.abs(s - m) < 0.6); parca(B, F, m - 0.85, m + 0.85, y(TASUST), y(H), '#5e4a44', 0.02); });
  // arka cephe
  { const F = tur('arka')[0]; izgara(B, F, { ...pen, n: 7, P: 2.5, pay: F.L / 2 - 8.75, atla: (s, k) => !k || (k === 1 && Math.abs(s - F.L / 2) < 1.5) }); camKapi(B, F, F.L / 2 - 0.95, F.L / 2 + 0.95, y(0.85), y(3.1), { cerceve: '#d9d8d2' }); const p = F.P(F.L / 2, 0, 0.8); B.kutu(p[0], p[2], 1.7, 0.8, y(3.3), y(3.46), SACAK, { U: F.d, alt: true }); }
  for (const F of tur('arkamerd')) izgara(B, F, { ...pen, w: 1.2, n: 2, P: 2.5, pay: F.L / 2 - 2.5, atla: (_, k) => !k }); for (const F of tur('arkacikma')) for (let k = 1; k < 5; k++) bant(F, 0.42, F.L - 0.42, k);
  // çatılar ve çatıdan taşan iki kutu (güneydeki beşik damlı, kuzeydeki alçak)
  [[4, -13.5, 47, 1.9], [16.3, -15.8, 34.9, 3.2], [0, -17.7, 11.1, 3.8], [3, -19.2, 11.1, 4.6], [40.6, -18.2, 51.9, 10.7], [40.6, -19.7, 47.5, 12.4]].forEach((r, i) => kirma(B, W, r, y(H + i * 0.012), 0.9, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.9) * EGIM, DAM, SACAK));
  for (const [a, b, c, d, ust, yuk] of [[35.2, -11.1, 40.7, -5.7, 19.35, 1.5], [13.4, -9.3, 18, -6.7, 19.05, 0.45]]) { const P = [[c, d], [c, b], [a, b], [a, d]].map((p) => W(...p)); yuzler(P).forEach((F) => parca(B, F, 0, F.L, y(16.2), y(ust), '#a98d81', 0)); besik(B, P, y(ust), yuk, DAM, SACAK, { duvar: KAHVE, sacak: 0.4 }); }
  // teras: moloz taş yüz, mermer döşeme; ortada geniş merdiven, iki yanı eğik yanaklı, ortasında demir korkuluk
  const yer = B.Y(...W(ORTA, 12.2)), ust = y(KAT), [t0, tb, t1, tv] = TERAS, on = yuz(W(t0, tv), W(t1, tv));
  cokgen(B, [q(t0, tb, ust), q(t1, tb, ust), q(t1, tv, ust), q(t0, tv, ust)], '#b3a48e', UST, TIP.BETON); yuruAlan(B, W, [t0, tb, t1, tv + 0.02], ust);
  for (const [a, b] of [[t0, MER[0] - 0.35], [MER[1] + 0.35, t1]]) { parca(B, on, a - t0, b - t0, yer - 0.8, ust - 0.12, TAS, 0, TIP.TAS); parca(B, on, a - t0, b - t0, ust - 0.12, ust + 0.02, MERMER, 0.04); } for (const F of [yuz(W(t0, tb), W(t0, tv)), yuz(W(t1, tv), W(t1, tb))]) { parca(B, F, 0, F.L, yer - 0.8, ust - 0.12, TAS, 0, TIP.TAS); parca(B, F, 0, F.L, ust - 0.12, ust + 0.02, MERMER, 0.04); }
  const { uc } = merdiven(B, W, { u0: MER[0], u1: MER[1], v0: tv, ust, alt: yer, bas: 0.3, renk: ['#cfc4b4', '#c6baa9'], alin: '#c2b6a6' });
  for (const [a, b] of [[MER[0] - 0.35, MER[0]], [MER[1], MER[1] + 0.35]]) { prizma(B, W, [[tv - 0.4, yer - 0.5], [uc + 0.55, yer - 0.5], [uc + 0.55, yer + 0.5], [uc + 0.2, yer + 0.62], [tv, ust + 0.55], [tv - 0.4, ust + 0.55]], a, b, MERMER, { ust: '#d8cfc1' }); korkuluk(B, [q((a + b) / 2, tv, ust + 0.55), q((a + b) / 2, uc + 0.3, yer + 0.6)], { h: 0.5, renk: DEMIR, bar: [0.5, 1] }); B.engel.push([...W((a + b) / 2, tv), ...W((a + b) / 2, uc + 0.5), 0.17]); }
  for (const u of B.mobil ? [ORTA] : [ORTA - 0.16, ORTA + 0.16]) korkuluk(B, [q(u, tv + 0.2, ust), q(u, uc, yer + 0.1)], { h: 0.9, renk: DEMIR, engel: u >= ORTA });
  korkuluk(B, [q(t0 + 0.08, tb + 0.1, ust), q(t0 + 0.08, tv - 0.08, ust), q(MER[0] - 0.35, tv - 0.08, ust)], { adim: 1.2, renk: DEMIR }); korkuluk(B, [q(MER[1] + 0.35, tv - 0.08, ust), q(t1 - 0.08, tv - 0.08, ust), q(t1 - 0.08, tb + 0.1, ust)], { adim: 1.2, renk: DEMIR });
  // saçak: altı renkli sütun, düz tabla, arkasında basık bordo dam; önünde tabela
  { const s0 = 18.5, s1 = 32.3, a = y(5.6); B.kutu(...W(ORTA, (tb + tv) / 2), (s1 - s0) / 2, (tv - tb) / 2, a, a + 0.24, '#cfc8bc', { U: W.U, alt: true, ustRenk: '#7d6a66' }); for (const e of [s0 - 0.3, s1 + 0.3]) cokgen(B, [q(e, tb, y(5.92)), q(ORTA, tb, y(6.55)), q(ORTA, tv, y(6.55)), q(e, tv, y(5.92))], DAM, UST, TIP.SAC);
    const F = yuz(W(s0 - 0.3, tv), W(s1 + 0.3, tv)), o = F.L / 2; cokgen(B, [F.P(0, y(5.82), 0), F.P(F.L, y(5.82), 0), F.P(F.L, y(5.92), 0), F.P(o, y(6.55), 0), F.P(0, y(5.92), 0)], SACAK, F.n, TIP.METAL);
    ['#6fb3b8', '#6b6390', '#e0662c', '#3f6b45', '#a8364a', '#2a2b2d'].forEach((r, i) => { const p = W(ORTA + (i - 2.5) * 2.5, 6.75); B.boru([p[0], ust, p[1]], [p[0], a, p[1]], 0.27, r, { m: B.mobil ? 7 : 16 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.29]); });
    B.kutu(...W(ORTA - 0.1, tv + 0.09), 7.32, 0.07, y(5.45), y(6.95), TURUNCU, { U: W.U, alt: true }); const m = W(ORTA, 5.3); B.lamba.push([m[0], a - 0.1, m[1]]); B.kutu(...m, 1.2, 0.12, a - 0.06, a - 0.01, '#f4f2ea', { U: W.U, alt: true, gece: [SOGUK, 0.7] }); ON = { F: yuz(W(ORTA - 7.42, tv + 0.16), W(ORTA + 7.22, tv + 0.16)), y }; }
  // merdivenin solunda döşeli alan: siyah kaide, iki direk
  B.yama([W(16.4, 7.5), W(21.1, 7.5), W(21.1, 11.7), W(16.4, 11.7)], 0.07, '#bdb5a8'); { const p = W(18.3, 9.4), z = B.Y(...p); B.kutu(...p, 0.62, 0.62, z, z + 0.16, '#d9d4ca', { U: W.U }); B.boru([p[0], z + 0.1, p[1]], [p[0], z + 1.35, p[1]], 0.72, '#2c2d30', { m: 4, r2: 0.52 }); B.kutu(...p, 0.44, 0.44, z + 1.3, z + 1.44, '#d9d4ca', { U: W.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.7]); }
  bayrak(B, W(20.1, 10.9), 8.6, 0.95, 2.1); B.engel.push([...W(20.1, 10.9), ...W(20.11, 10.9), 0.72]); { const p = W(18.9, 11.2), z = B.Y(...p); B.boru([p[0], z - 0.3, p[1]], [p[0], z + 8.6, p[1]], 0.06, '#e6e6e2', { r2: 0.04, uc: true, G: B.M }); B.engel.push([...p, p[0] + 0.01, p[1], 0.12]); }
}

// turuncu ve beyaz boyalı bordür taşı (telefonda tek renk)
function bordur(B, P, en = 0.13, h = 0.16) {
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = uz(a, b), n = Math.max(1, Math.round(l / (B.mobil ? 14 : 1.1))), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], N = [-d[1] * en, d[0] * en]; for (let k = 0; k < n; k++) { const p = ara(a, b, k / n), r = ara(a, b, (k + 1) / n), yp = B.Y(...p), yr = B.Y(...r), c = B.mobil ? '#cfa892' : k & 1 ? '#ece8df' : '#b9683f', o = (w, y, s, e) => [w[0] + N[0] * s, y + e, w[1] + N[1] * s];
    B.A.cok([o(p, yp, -1, h), o(r, yr, -1, h), o(r, yr, 1, h), o(p, yp, 1, h)], c, UST); for (const s of [-1, 1]) B.A.cok([o(p, yp, s, -0.05), o(r, yr, s, -0.05), o(r, yr, s, h), o(p, yp, s, h)], c, [N[0] * s, 0, N[1] * s]); } }
}
function avlu(B) {
  const D = { h: 1.75, dh: 0.55, duvar: '#a99f92', ust: '#bab1a4', demir: '#4a4f50', adim: 3.2, ince: false }; tel(B, [[2903.6, 682], [2903, 743.4], [2977, 746.6], [3022.8, 748.6], [3022.8, 666.6]], D); tel(B, [[2904.6, 608], [2903.6, 664.4]], D); BORDUR.forEach((P) => bordur(B, P));
  // araç kapısı: iki geçiş, arada kulübe, üstünde ince uzun beyaz örtü; güney kanat açık, kuzey kapalı
  { const x0 = 2903.6, x1 = 2907.6, z0 = 664.3, z1 = 681.9, m = [(x0 + x1) / 2, (z0 + z1) / 2], t = B.Y(...m); B.kutu(...m, (x1 - x0) / 2, (z1 - z0) / 2, t + 4.55, t + 5.05, '#ece8e2', { alt: true, ustRenk: '#e6e2db' }); for (const z of [z0 + 0.35, 675.55, z1 - 0.35]) for (const x of z > 680 ? [x0 + 0.4] : [x0 + 0.4, x1 - 0.4]) { const v = B.Y(x, z); B.kutu(x, z, 0.24, 0.24, v - 0.4, t + 4.56, '#e2ddd5', {}); B.engel.push([x, z, x + 0.01, z, 0.26]); }
    kulube(B, cerceve([(KULUBE[0] + KULUBE[2]) / 2, (KULUBE[1] + KULUBE[3]) / 2], 0), [-1.9, -2.5, 1.9, 2.5], { duvar: '#e6dccf', dam: '#a8453f', sacak: SACAK, kapi: 1, pencere: [0, 2, 3], tasma: 0.4, yuk: 0.7, h: 2.6 }); kanat(B, G(3.05, -0.3), G(3.2, -1.5), { h: 1.15, demir: DEMIR }); kanat(B, G(-2.75, -0.2), G(-3.05, -3), { demir: DEMIR }); kanat(B, [2904.2, 669.9], [2904.2, 664.9], { demir: DEMIR }); }
  rampa(B, G, RAMPA, 0.4, '#8d8880'); for (const [x, z, h] of LADIN) ladin(B, [x, z], h);
  // avlunun sokak lambaları
  for (const [x, z, s] of LAMBA) { const v = B.Y(x, z), M = B.mobil ? B.A : B.M; B.boru([x, v - 0.3, z], [x, v + 7.2, z], 0.075, '#8f9698', { r2: 0.05, m: B.mobil ? 4 : 6, G: M }); B.boru([x, v + 7.15, z], [x + 1.5 * s, v + 7.45, z], 0.04, '#8f9698', { m: B.mobil ? 3 : 5, G: M }); B.kutu(x + 1.7 * s, z, 0.3, 0.09, v + 7.4, v + 7.5, '#7f8688', { alt: true, gece: [SOGUK, 0.8] }); B.lamba.push([x + 1.7 * s, v + 7.35, z]); B.engel.push([x, z, x + 0.01, z, 0.14]); }
  if (B.mobil) return; for (const [x, z, a] of [[2947.6, 716, 90], [2947.6, 703.6, 90], [2958, 686, 0], [2952.6, 685.9, 0], [2982.2, 695.4, 90]]) { const v = B.Y(x, z), U = cerceve([0, 0], a).U, V = [-U[1], U[0]], s = a ? -1 : 1; B.kutu(x + V[0] * 0.3 * s, z + V[1] * 0.3 * s, 0.9, 0.22, v + 0.4, v + 0.46, '#6d5647', { U, alt: true }); B.kutu(x + V[0] * 0.08 * s, z + V[1] * 0.08 * s, 0.9, 0.025, v + 0.55, v + 0.85, '#6d5647', { U }); for (const e of [-0.7, 0.7]) B.kutu(x + V[0] * 0.25 * s + U[0] * e, z + V[1] * 0.25 * s + U[1] * e, 0.03, 0.25, v, v + 0.42, '#3b3e40', { U }); } // banklar
}
const levhalar = ({ F, y }) => [{ F, s: [0, F.L], y: [y(5.45), y(6.95)], o: 0.01, px: [1024, 105], ciz: (g, w, h) => {
  dolgu(g, TURUNCU, 0, 0, w, h); const x0 = 26, x1 = w - 14, r = h / 2 - 9, m = h / 2; g.fillStyle = '#f1efeb'; g.beginPath(); g.arc(x0 + r, m, r, Math.PI / 2, Math.PI * 1.5); g.arc(x1 - r, m, r, -Math.PI / 2, Math.PI / 2); g.closePath(); g.fill();
  g.strokeStyle = '#c9837f'; g.lineWidth = 2.5; g.beginPath(); g.arc(x0 + r + 2, m, r - 7, 0, Math.PI * 2); g.stroke(); yazi(g, 'AĞRI/ MERKEZ', 108, 27, 17, '#55504c', { hiza: 'left' }); yazi(g, 'HÜSEYİN CELAL YARDIMCI FEN LİSESİ', 108, 62, 54, '#4c4845', { hiza: 'left', en: 806 }); } }];
export const fenKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_fen', [['yapi', O, yapi], ['avlu', [2945, 705], avlu]], zemin, mobil); return levhaKur(R, 'merkez_fen', O, zemin, levhalar(ON), { mobil, boy: 128 }); };
export const FEN_OLCU = { TABAN, YURU: [[G(0, 6), G(0, -20)], [G(0, -20), [2934, 679], [2934, 688], [2970, 679], [2972, 700], W(22.9, 15), W(22.9, 5), W(22.9, 4)], [W(37.8, 16), W(37.8, 12.5), W(37.8, 3)]] };
