// Ağrı Caddesi'nin doğu yarısı (çarşının bitiminden şehrin çıkışına 1,8 km) ve uydurma yapıların ayıklanması. Yalnız veri: sokak-veri.js, yolların bayraklarını
// işlemeden önce çağırır; kaldırımı, ağacı, direği sokak.js, duvarı bahce-duvar.js çizer.
//   agriDoguVeri(sehir) → { cadde: [yollar], bayrak() } (bir kez; başka ilçede null). bayrak: kaldırım aralıkları, sokakVeri'nin genel kuralından sonra
//   uydurmaAyikla(sehir): uyduda karşılığı olmayan yapılar kalkar, birkaçı gerçek tabanına oturur; yola taşan gerçek yapıların köşesi yolun kenarına çekilir
// Kaynak uydu (yol boyunca doğrultulmuş şerit, ±0,4 m): bordür, güneydeki düz duvarın çizgisi, 163 ağacın yeri, doğudaki direkler. Eskiden güneyde 66 uydurma dükkân
// diziliydi. TAHMİN: boylar, duvarın yüksekliği (gölgesinden 2–2,6 m) ve rengi, çarşıya yakın direklerin yeri.
import { YOL_TUR } from './yol-malzeme.js';

const iki = (v) => Math.round(v * 100) / 100, r = (i, t = 0) => { const v = Math.sin(i * 127.1 + t * 311.7) * 43758.5453; return v - Math.floor(v); };
// yolun ortası: güney bordürü uydudakinin üstüne düşer (eski çizgi 1–5 m kuzeydeydi, dönemecin içini kesiyordu)
const EKSEN = [-3659.9, -3139.2, -3619.9, -3141.1, -3410.3, -3153, -3340.5, -3159.2, -3325.4, -3161, -3295.2, -3165.2, -3285.5, -3167.5, -3275.9, -3170.5, -3238.1, -3183.7, -3191, -3201.2, -3097.8, -3237.4, -2985.5, -3279.7, -2892.6, -3316.8, -2818.5, -3346.9, -2753.8, -3373.6, -2632.8, -3421.3, -2600.5, -3434.7, -2539.9, -3458.3, -2493.6, -3477.1, -2274.8, -3562.9, -2181.4, -3598.5, -2069.8, -3642.5, -1873.8, -3721.4, -1866.6, -3724.2];
const DUVAR = [-3660.8, -3122.6, -3603.2, -3126.5, -3594.3, -3127.9, -3554.5, -3131.8, -3514.6, -3135.5, -3474.7, -3138.7, -3444.8, -3140.8, -3394.1, -3143.7, -3374.1, -3145.4, -3354.2, -3147.3, -3313.3, -3151.7, -3303.3, -3152.4, -3291.7, -3153.7, -3282, -3156.3, -3272.7, -3159.9, -3235, -3173.4, -3215.9, -3180.6, -3197.1, -3187.3, -3140.3, -3208.9, -3084.5, -3230.8, -3018.8, -3255, -2981.4, -3269.3, -2925.5, -3291.1, -2814.2, -3336.1, -2749.5, -3362.8, -2721.7, -3374, -2675.1, -3392.1, -2619.4, -3414.3, -2582, -3428.5, -2479.6, -3468.8, -2442.6, -3483.9, -2396.5, -3503.4, -2377.8, -3510.5, -2321.4, -3531, -2300, -3539.4, -2293.1, -3543.8, -2284.8, -3547.1, -2265.9, -3553.7, -2190.6, -3580.8, -2162.5, -3591.5, -2131.8, -3603.5];
const EN = 11.6, AYRIM = 162, DARAL = 1452, KAL_SON = 1080; // iki bordürün arası; asfaltın eskidiği yan sokak; yolun daraldığı yer; ağaçlı kaldırımın sonu (hepsi yol boyu metre)
const GUNEY = [[0, 1.8], [12, 10], [54, 9.6], [66, 8.6], [146, 5.6], [186, 4.6], [214, 4.3], [250, 4.2], [266, 4.7], [286, 4.8], [322, 4.4], [346, 4.9], [366, 6], [374, 5.8], [386, 5.1], [446, 4.7], [526, 5.2], [586, 4.9], [654, 5.4], [698, 5.2], [758, 5.7], [798, 5.5], [946, 5.6], [978, 5.4], [1026, 5.7], [KAL_SON, 5.5]]; // kaldırımın eni: duvarın yüzüne kadar
const KUZEY = [[0, 2.8], [145, 2.8], [150, 1.5], [162, 1.5], [170, 3], [690, 3], [740, 3.4], [1078, 3.2]];
const AGAC_G = [50, 58, 65, 80, 86, 99, 108, 114, 122, 129, 137, 143, 150, 157, 164, 170, 178, 185, 193, 199, 207, 213, 221, 227, 235, 242, 249, 255, 262, 270, 284, 294, 304, 319, 326, 333, 340, 347, 354, 361, 368, 375, 388, 395, 402, 409, 416, 423, 430, 438, 445, 452, 459, 466, 482, 489, 502, 524, 530, 537, 545, 553, 558, 565, 572, 579, 600, 607, 614, 621, 628, 635, 642, 649, 657, 664, 670, 678, 684, 691, 698, 704, 712, 719, 726, 733, 740, 748, 754, 761, 768, 775, 782, 790, 796, 804, 812, 826, 832, 839, 846, 853, 860, 867, 874, 881, 888, 895, 902, 909, 916, 923, 930, 938, 951, 966, 972, 979, 993, 1001, 1008, 1014, 1022, 1036, 1042];
const AGAC_K = [372, 380, 441, 449, 464, 508, 546, 567, 579, 588, 593, 601, 609, 617, 677, 686, 702, 710, 746, 753, 760, 778, 787, 804, 811, 854, 861, 868, 875, 883, 889, 903, 910, 925, 931, 938, 946, 952, 960];
const DIREK = [22, 55, 88, 121, 154, 187, 220, 245, 272, 312, 337, 375, 407, 440, 472, 505, 538, 571, 604, 637, 670, 703, 736, 769, 802, 849, 882, 934, 977, 1019, 1106, 1190, 1276, 1360, 1456, 1531, 1616, 1701, 1786, 1861];

function serit(p) { // yol boyu metre ↔ yer; d artı: güney
  const S = [0]; for (let i = 2; i < p.length; i += 2) S.push(S.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); const L = S.at(-1);
  const yer = (s, d = 0) => { s = Math.max(0, Math.min(L, s)); let i = 1; while (i < S.length - 1 && S[i] < s) i++; const l = S[i] - S[i - 1] || 1, t = (s - S[i - 1]) / l, tx = (p[i * 2] - p[i * 2 - 2]) / l, tz = (p[i * 2 + 1] - p[i * 2 - 1]) / l; return [p[i * 2 - 2] + tx * l * t - tz * d, p[i * 2 - 1] + tz * l * t + tx * d, tx, tz]; };
  const iz = (x, z) => { let en = 1e9, s = 0, d = 0; for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], dx = p[i] - ax, dz = p[i + 1] - az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), ex = x - ax - dx * t, ez = z - az - dz * t, u = Math.hypot(ex, ez); if (u < en) { en = u; s = S[i / 2 - 1] + t * Math.sqrt(l2); d = u * Math.sign(dx * ez - dz * ex || 1); } } return [s, d]; };
  const parca = (a, b) => { const q = yer(a).slice(0, 2).map(iki); for (let i = 1; i < S.length - 1; i++) if (S[i] > a + 0.3 && S[i] < b - 0.3) q.push(p[i * 2], p[i * 2 + 1]); q.push(...yer(b).slice(0, 2).map(iki)); return q; };
  const ekle = (x, z) => { const s = iz(x, z)[0], [a, b] = yer(s).slice(0, 2).map(iki); let i = 1; while (i < S.length - 1 && S[i] < s) i++; if (Math.min(s - S[i - 1], S[i] - s) < 0.5) { const j = S[i] - s < 0.5 ? i : i - 1; return [p[j * 2], p[j * 2 + 1]]; } p.splice(i * 2, 0, a, b); S.splice(i, 0, s); return [a, b]; }; // yan sokağın bağlandığı düğüm
  return { p, S, L, yer, iz, parca, ekle };
}
const orta = (p) => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [(x * 2) / p.length, (z * 2) / p.length]; }, tonKes = (t, a, b) => { if (!t) return t; const i = Math.min(t.length - 1, Math.max(0, Math.round(a / 25))); return t.slice(i, Math.max(i + 1, Math.round(b / 25))); };
const araliklar = (T, yan, a, b) => { const L = []; for (let i = 1; i < T.length; i++) { const [s0, e0] = T[i - 1], [s1, e1] = T[i], x = Math.max(a, s0), y = Math.min(b, s1); if (y - x < 0.5) continue; const e = (s) => iki(e0 + ((e1 - e0) * (s - s0)) / (s1 - s0)); L.push({ yan, en: e(x), en2: e(y), s0: iki(x - a), s1: iki(y - a), pembe: 1 }); } return L; };

export function agriDoguVeri(sehir) {
  if (!Array.isArray(sehir?.yollar) || !Array.isArray(sehir.binalar)) return null;
  const Y = sehir.yollar, bul = (x, z) => Y.find((y) => y.ad === 'Ağrı Cd.' && y.p && Math.abs(y.p[0] - x) < 0.6 && Math.abs(y.p[1] - z) < 0.6), bati = bul(-4070, -3123.2), dogu = bul(-3412.8, -3152.6); if (!bati || !dogu) return null;
  const eski = [...bati.p, ...dogu.p.slice(2)], E = serit(EKSEN.slice()), eskiE = serit(eski), kes = bati.p.findIndex((v, i) => i % 2 === 0 && v > EKSEN[0]); if (kes < 4) return null;
  // caddeye bağlanan yan sokağın ucu yeni çizgiye taşınır (ağ kopmaz); düz duvarın içine giren servis yolu duvarın ardında başlar
  const uc = []; for (const y of Y) if (y !== bati && y !== dogu && y.p) for (const i of [0, y.p.length - 2]) for (let j = kes; j < eski.length; j += 2) if (Math.hypot(y.p[i] - eski[j], y.p[i + 1] - eski[j + 1]) < 0.05) uc.push([y, i]);
  for (const [y, i] of uc) { const [x, z] = [y.p[i], y.p[i + 1]], k = i ? i - 2 : 2, d = E.iz(y.p[k], y.p[k + 1])[1]; if (d > 12 && E.iz(x, z)[0] < 1530) { const l = Math.hypot(y.p[k] - x, y.p[k + 1] - z), t = 19 / l; y.p = y.p.slice(); y.p[i] = iki(x + (y.p[k] - x) * t); y.p[i + 1] = iki(z + (y.p[k + 1] - z) * t); continue; } y.p = y.p.slice(); [y.p[i], y.p[i + 1]] = E.ekle(x, z); }
  // yol parçaları: yeni asfalt | ağarmış cadde | daralan uç
  const toplam = serit(EKSEN).L, tonB = bati.ton, tonD = dogu.ton, sB = eskiE.iz(...E.yer(0))[0], sD = eskiE.iz(-3412.8, -3152.6)[0], ton = (a, b) => { const x = sB + a, y = sB + b; if (!tonB || !tonD) return tonB ?? tonD; return y <= sD ? tonKes(tonB, x, y) : (x < sD ? tonKes(tonB, x, sD) : '') + tonKes(tonD, Math.max(0, x - sD), y - sD); };
  const yol = (a, b, g, ek) => ({ ...dogu, g, p: E.parca(a, b), ...(tonD ? { ton: ton(a, b) } : {}), ...ek }), A = yol(0, AYRIM, EN, {}); delete A.yt; if (bati.yt !== undefined) A.yt = bati.yt;
  const B = yol(AYRIM, DARAL, EN), uclar = [11, 10.4, 9.8, 9.2].map((g, i) => yol(DARAL + i * 9, DARAL + (i + 1) * 9, g)), C = yol(DARAL + 36, toplam, 8.6);
  bati.p = [...bati.p.slice(0, kes), ...E.yer(0).slice(0, 2).map(iki)]; if (tonB) bati.ton = tonKes(tonB, 0, sB); Object.assign(dogu, B); Y.push(A, ...uclar, C);
  // eski uydurma sıra, duvarın dibindeki kulübeler ve yeni kaldırımın üstünde kalan ağaçlar
  const once = sehir.binalar.length; sehir.binalar = sehir.binalar.filter((b) => { if (!b.p || b.p[0] < -3680 || b.p[0] > -2100 || (!b.uretilmis && !b.id?.startsWith('m-'))) return true; const [s, d] = E.iz(...orta(b.p)); return !(s > 0 && s < 1540 && d > 0 && d < (b.uretilmis ? 45 : 30)); });
  const kalDis = (s) => (s < KAL_SON ? 20 : EN / 2 + 1), agac = (sehir.mahalleAgac ?? []).filter(([x, z]) => { if (x < -3680 || x > -1850) return true; const [s, d] = E.iz(x, z); return s <= 0 || s >= toplam || !(d < kalDis(s) && d > -EN / 2 - (s < KAL_SON ? 3.4 : 1)); });
  // başka yolun ağzına ağaç, direk konmaz
  const YAN = []; for (const y of Y) { if (!y.p || y.ad === 'Ağrı Cd.') continue; for (let i = 2; i < y.p.length; i += 2) if (Math.abs(E.iz(y.p[i], y.p[i + 1])[1]) < 40 || Math.abs(E.iz(y.p[i - 2], y.p[i - 1])[1]) < 40) YAN.push([y.p[i - 2], y.p[i - 1], y.p[i], y.p[i + 1], y.g / 2]); }
  const uzak = (x, z) => { let en = 99; for (const [a, b, c, d, g] of YAN) { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); en = Math.min(en, Math.hypot(a + dx * t - x, b + dz * t - z) - g); } return en; };
  const dik = (s, d) => { const [x, z] = E.yer(s, d); if (uzak(x, z) > 1.3) agac.push([iki(x), iki(z), 5, iki(4.5 + r(s) * 1.1), 2, iki(2.6 + r(s, 1) * 0.9)]); }; // 5: hepsi aynı yuvarlak taçlı tür; 2: kaldırımda durur
  for (const s of AGAC_G) dik(s + (r(s, 2) - 0.5) * 0.5, EN / 2 + 1.75); for (const s of AGAC_K) dik(s, -EN / 2 - 1.8); sehir.mahalleAgac = agac;
  const P = (sehir.yolDirek ??= []); for (let s of DIREK) { for (let n = 0; n < 6 && AGAC_G.some((a) => Math.abs(a - s) < 2.2); n++) s += 0.8; const w = s > DARAL + 36 ? 4.3 : EN / 2, [x, z, tx, tz] = E.yer(s, w + (s < KAL_SON ? 0.55 : 1)); if (uzak(x, z) > 1.3) P.push([iki(x), iki(z), Math.atan2(tz, -tx), 1.5]); }
  (sehir.mahalleDuvar ??= []).push({ p: DUVAR.slice(), tur: ['#d8cdbb', '#cdc5b6', 2.7], serit: 1 });
  const bayrak = () => { for (const [y, a, b] of [[A, 0, AYRIM], [dogu, AYRIM, DARAL]]) Object.assign(y, { duz: 1, etek: 1, kal: [...araliklar(GUNEY, 1, a, b), ...araliklar(KUZEY, -1, a, b)] }); };
  return { cadde: [bati, A, dogu, ...uclar, C], bayrak, silinen: once - sehir.binalar.length };
}

// ---- okul bahçelerinin sokağı (çarşının doğusu): 13 uydurma apartmanın yerinde alçak bahçe duvarı ve yaşlı ağaç sırası var; yolun gerçek ortası 2 m güneydoğuda ----
const OKUL_YOLU = [-3940.7, -2965.89, -3807.5, -3135.5], OKUL_AGAC = [[12, 11.5, 8.5], [18, 13, 8], [27, 10.6, 7], [33, 10.6, 6.5], [49, 10.6, 7.5], [55, 11, 7], [63, 10.6, 6.5], [69, 10.6, 7], [77, 11, 8], [84, 11, 8], [91, 11, 8.5], [98, 11.5, 9], [105, 11, 8.5], [112, 12, 9], [119, 12, 9], [126, 12.5, 9.5], [133, 12, 9], [139, 14, 8.5], [184, 11, 5], [191, 11, 5]]; // [yol boyu, uzaklık, boy]
function okulSokagi(sehir) {
  const y = sehir.yollar.find((q) => q.p?.length > 8 && !q.k && Math.hypot(q.p[0] - OKUL_YOLU[0], q.p[1] - OKUL_YOLU[1]) < 1 && Math.hypot(q.p.at(-2) - OKUL_YOLU[2], q.p.at(-1) - OKUL_YOLU[3]) < 1); if (!y) return 0;
  const E = serit(OKUL_YOLU.slice()), T = serit(y.p.slice()), n = y.p.length / 2; y.p = y.p.slice(); for (let i = 1; i < n - 1; i++) { const s = T.S[i], [, , tx, tz] = T.yer(s), k = 2 * Math.min(1, s / 16, (T.L - s) / 16); y.p[i * 2] = iki(y.p[i * 2] - tz * k); y.p[i * 2 + 1] = iki(y.p[i * 2 + 1] + tx * k); } y.g = 7.2;
  const once = sehir.binalar.length; sehir.binalar = sehir.binalar.filter((b) => { if (!b.uretilmis || !b.p) return true; const [s, d] = E.iz(...orta(b.p)); return !(s > 2 && s < 200 && d > 0 && d < 20 && Math.hypot(b.p[0] + 3874, b.p[1] + 3050) < 130); });
  (sehir.mahalleDuvar ??= []).push({ p: [8, 60, 110, 160, 205].flatMap((s) => E.yer(s, 8.1).slice(0, 2).map(iki)), tur: ['#c4bcae', '#aaa294', 1.5], serit: 1 }); (sehir.mahalleAgac ??= []).push(...OKUL_AGAC.map(([s, d, boy]) => [...E.yer(s, d).slice(0, 2).map(iki), 1, boy])); return once - sehir.binalar.length;
}

// ---- tek tek yapılar (uyduyla yan yana bakıldı) ----
const YOK = ['u-5189_-2959_54', 'u-5198_-2967_55' /* parkın köşesi */, 'u-4780_-2068_784', 'u-4739_-2069_785' /* çalılık */, 'u-4850_-2085_792', 'u-4840_-2085_793' /* duvarlı boş arsa */, 'u-4191_-3049_98' /* tenteli pazar yeri */, 'u-4511_-2580_1820', 'u-4534_-2583_1822', 'u-4529_-2558_1824', 'u-4541_-2557_1825' /* bahçe */, 'm330_-4226'];
const TABAN = { // gerçek yapının tabanı ve kat sayısı
  'u-5185_-2987_52': [[-5198.4, -2993.8, -5180.8, -2993.5, -5181.8, -2980.3, -5188.6, -2980.2, -5198.6, -2985.9], 2, { tur: 'mustakil', cati: 'kirma', catiRenk: '#c9ccca' }], 'u-4523_-2581_1821': [[-4536, -2577.2, -4528.2, -2587.7, -4520.5, -2583.8, -4525.7, -2572.4, -4535.4, -2573.6], 2, { tur: 'mustakil', cati: 'kirma', catiRenk: '#a03d3a' }],
  'm-477_-4214': [[-469.9, -4226.2, -483.7, -4225.9, -483.5, -4215.2, -469.7, -4215.5], null, null] };
// uyduda duran (yeni tarihlisinde de), oyunda hiç olmayan yapılar: [ad, taban, kat, çatı, cephe, zemin katı]; kat ve cephe rengi tahmin
const EKSIK = [
  ['parkli-kose', [-5172.7, -2995.5, -5155.8, -2992.7, -5160.8, -2965.3, -5175.9, -2970.2], 6, '#9a3a3b', '#d8c3a0', '#b7a68a'],
  ['carsi-arka', [-4347.6, -3065.7, -4327.7, -3068.7, -4327.3, -3057.6, -4335.6, -3054.5, -4344.5, -3056.3], 4, '#9c4a49', '#cfc8ba', '#a89f90'],
  ['bahceli', [-6298, -2968.8, -6293.2, -2970.8, -6292.2, -2974.6, -6287.8, -2975.4, -6285.6, -2962.4, -6293.8, -2957.2], 1, '#7d2b29', '#d9cfbd', null],
];
const TASAN = ['g-buyukagri-guney-dogu-14', 'g-agri-3-32', 'g-buyuk-agri-225', 'm-3615_-2271', 'g-agri-3-2', 'm-3262_-2721', 'g-vatan-642', 'g-carsi-belediye-kuzey-0', 'g-hurriyet-orta-301', 'g-ishakpasa-671', 'g-agri-4-55']; // köşesi yolun kaplamasına 0,25–0,9 m giren gerçek yapılar
const TAKSI = [[-3780.5, -2711.4], [-3784.9, -2715], [-3789.2, -2718.5], [-3793.7, -2722.2]]; // çarşının ucunda, İshakpaşa yolunun kenarında bekleyen taksiler (v02'de ve uyduda sarı)
const PARK = [[-5208, -2986.4, -5174.8, -2958.2], [-5175.4, -2950.6, -5213.4, -2945.8]]; // parkın iki kenarındaki sık çamlar
export function uydurmaAyikla(sehir) {
  const kes = okulSokagi(sehir), sil = new Set(YOK), once = sehir.binalar.length; sehir.binalar = sehir.binalar.filter((b) => !sil.has(b.id)); let n = 0;
  const tasan = new Set(TASAN); for (const b of sehir.binalar) { const t = TABAN[b.id]; if (t) { b.p = koseCek(t[0], sehir.yollar); if (t[1] !== null) { b.kat = t[1]; b.uretilmis = 0; b.dukkan = false; b.ek = { ...b.ek, ...t[2] }; } n++; } else if (tasan.has(b.id)) { b.p = koseCek(b.p, sehir.yollar); n++; } }
  (sehir.otoparkArac ??= []).push(...TAKSI.map(([x, z]) => [x, z, -2.255, 'taksi']));
  for (const [ad, p, kat, catiRenk, cephe, zemin] of EKSIK) sehir.binalar.push({ id: 'ek-' + ad, p: koseCek(p, sehir.yollar), kat, tarihi: 0, osm: 0, dukkan: kat > 3, ek: { kat, tur: kat > 3 ? 'apartman' : 'mustakil', cati: 'kirma', catiRenk, cephe, zemin, parmaklik: false, yarim: false, filiz: false, balkon: kat > 3, bAralik: 2, silme: false } });
  if (sehir.mahalleAgac) for (const [x0, z0, x1, z1] of PARK) { const L = Math.hypot(x1 - x0, z1 - z0), m = Math.round(L / 2.8); for (let i = 0; i <= m; i++) sehir.mahalleAgac.push([iki(x0 + ((x1 - x0) * i) / m + r(i, x0) * 0.5), iki(z0 + ((z1 - z0) * i) / m + r(i, z0) * 0.5), 0, iki(4.6 + r(i, 9) * 1.8)]); }
  return { silinen: kes + once - sehir.binalar.length + EKSIK.length, duzelen: n };
}
function koseCek(p, yollar) { // yolun içinde kalan köşe, yolun kenarından 25 cm dışarı
  const S = [], [ox, oz] = orta(p); for (const y of yollar) if (y.p && !y.k && y.s !== 'yaya' && !y.kaldir) for (let i = 2, q = y.p; i < q.length; i += 2) { const t = Math.max(0, Math.min(1, ((ox - q[i - 2]) * (q[i] - q[i - 2]) + (oz - q[i - 1]) * (q[i + 1] - q[i - 1])) / ((q[i] - q[i - 2]) ** 2 + (q[i + 1] - q[i - 1]) ** 2 || 1))); if (Math.hypot(q[i - 2] + (q[i] - q[i - 2]) * t - ox, q[i - 1] + (q[i + 1] - q[i - 1]) * t - oz) < 60) S.push([q[i - 2], q[i - 1], q[i], q[i + 1], y.g / 2 + 0.25]); }
  const it = (x, z) => { for (let n = 0; n < 4; n++) { let en = 0, yer = null; for (const [a, b, c, d, g] of S) { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))), px = a + dx * t, pz = b + dz * t, u = Math.hypot(x - px, z - pz); if (g - u > en + 0.004 && u > 0.3) { en = g - u; yer = [px + ((x - px) * g) / u, pz + ((z - pz) * g) / u]; } } if (!yer) break; [x, z] = yer; } return [x, z]; };
  const Q = []; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, L = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]), m = Math.max(1, Math.ceil(L / 1)); for (let k = 0; k < m; k++) { const x = p[i] + ((p[j] - p[i]) * k) / m, z = p[i + 1] + ((p[j + 1] - p[i + 1]) * k) / m, q = it(x, z); if (!k || Math.hypot(q[0] - x, q[1] - z) > 0.03) Q.push(q); } }
  for (let i = Q.length - 1; i >= 0 && Q.length > 4; i--) { const a = Q[(i + Q.length - 1) % Q.length], b = Q[(i + 1) % Q.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((Q[i][0] - a[0]) * dx + (Q[i][1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(a[0] + dx * t - Q[i][0], a[1] + dz * t - Q[i][1]) < 0.06) Q.splice(i, 1); }
  return Q.flat().map(iki);
}
