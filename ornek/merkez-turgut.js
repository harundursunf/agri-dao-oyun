// Turgut Özal İmam Hatip Ortaokulu (Ağrı Merkez, 100. Yıl Mahallesi, 1292. sokak): ortada kalkan alınlı beş katlı blok, iki yanında üç katlı kanatlar; gri-bej duvar, ince beyaz kat çizgileri, bordo çatı, dört ayaklı geniş giriş sundurması ve taş kaplı sahanlık (kodla çizim).
//   TURGUT_YER | turgutVeri(sehir): dunyaKur'dan önce | turgutBos(x, z) | turgutKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: ön cephe okulun sitesindeki fotoğraftan (2018-12, iletisim/kurumlar/foto-merkez/okul2/turgutozal-1.jpg; agriturgutozaliho.meb.k12.tr). Yer, taban, çatılar, arka ek, avlu, sahalar, kapılar ve ağaçlar uydudan (Bing 19, ±1 m).
//   Yerin kanıtı: fotoğraftaki kalkan alınlı orta blok ve 2,5 m gerideki iki kanat uydudaki çatıyla aynı düzende; orta bloğun uydudan ölçülen 18,6 m'lik yüzüyle fotoğraf ortalama 1,3 piksel sapmayla çözüldü (kat boyu 3,25 m), çatıdaki fenerin yeri de tutuyor.
// TAHMİN: kanatların fotoğrafta görünmeyen dış yarısı, yan ve arka yüzler, arkadaki alçak ekin duvarı, sol gözdeki merdiven (sağın aynası; fotoğrafta rampanın önü taş duvarla kapalı), saha çiti, bahçe duvarının biçimi. Tabelanın üst satırı okunmuyor, yazılmadı; amblemin yeri boş daire.
import { bolumKur, cerceve, dunya, icinde, yuz, parca, cokgen, tekPencere, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, korkuluk, kemerDolu, tel, kanat, kulube, rampa, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';
import { besikDam } from './merkez-yunus.js';

const O = [-2007.8, 3534.3], ACI = 40.4, W = cerceve(O, ACI), K = cerceve(O, ACI - 90), G = cerceve([-2050, 3537.1], 30), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: orta bloğun ön yüzünün ortası, u sağa (güneydoğuya), v avluya; K: u arkaya, v sağa; G: araba kapısı, +v sokağa
const ACIK = '#b7a296', KOYU = '#917d75', CIZGI = '#ebe7de', CERCEVE = '#e0dace', KAHVE = '#6a4336', DAM = '#80383c', ALIN = '#5f2c37', TAVAN = '#96897f', TAS = '#827e74', DERZ = '#46433c', KTAS = '#5b5f60', BETON = '#96928a', KILIT = '#a49c90';
// yükseklikler avludan: KAT beyaz kat çizgileri, KO koyu boyanın başladığı çizgi, ZE sahanlık, PO sundurmanın altındaki alçak seki
const E = 9.3, U1 = 25.2, KV = -2.5, KA = -18.6, OA = -20.8, KO = 11.75, KAT = [1.8, 5.2, 8.55, 11.75], HK = 13.08, HO = 16.2, ZE = 2, PO = 0.42, EK = 2.6, GR = 2.35, GU = 13.07;
const SIRA = [2.72, 6.15, 9.56], GRUP = [0, 1, 2, 3].map((k) => 10.33 + 3.85 * k), PA = 1.09; // kanat pencereleri: dörder üçlü grup
const PL = [[-U1, KV], [-E, KV], [-E, 0], [E, 0], [E, KV], [U1, KV], [U1, KA], [E, KA], [E, OA], [-E, OA], [-E, KA], [-U1, KA]], EKR = [-9.9, -24, 7.9, OA];
const TABAN = { ana: [...PL.slice(0, 3), [-2.5, 0], [-2.5, -0.6], [2.5, -0.6], [2.5, 0], ...PL.slice(3)].map((q) => W(...q)), ek: dunya(W, EKR), terasgiris: dunya(W, [-10.7, -2.4, E, 3.9]) };
const KUZEY = [[-2015.8, 3470], [-2003.6, 3477.8], [-1989.6, 3489], [-1978.4, 3498.6], [-1970.4, 3504], [-1936.5, 3529.5]], DOGU = [[-1936.5, 3529.5], [-1955.6, 3557.2]], DOGU2 = [[-1957.5, 3560.1], [-1971.5, 3582.4]], GUNEY = [[-1971.5, 3582.4], G(3.3, 0)], GUNEY2 = [G(-3.3, 0), [-2059.4, 3531.7]];
const BATI = [[-2045.4, 3510.6], [-2031, 3490.4]], KAMPUS = [...KUZEY, ...DOGU.slice(1), ...DOGU2, ...GUNEY.slice(1), ...GUNEY2, ...BATI]; // batı duvarı Soma 13 Mayıs İlkokulu ile ortak: merkez-soma.js çizer
const YOL = [G(0, 4.4), G(0, 0), G(0, -4)];
// uydudaki beton: ön avlu, iki yandan arkaya dolanan yol, arka avlu, doğudaki küçük kapı
const AVLU = [G(-3, 0.2), G(3, 0.2), [-2044, 3536.4], [-2030, 3542.6], [-2000, 3557.6], [-1988, 3564.6], [-1983, 3556], [-1977.4, 3549.8], [-1959.4, 3559.4], [-1956.6, 3556.2], [-1970, 3547.4], [-1970.4, 3541], [-1966, 3532.6], [-1960.4, 3523], [-1959, 3517], [-1979.6, 3502], [-1997, 3490.4], [-2011, 3484.6], [-2020, 3488], [-2030, 3502], [-2041, 3519], [-2050.6, 3532.6]];
const YESIL = [[-31, -26.5, -U1, 3], [-U1, -26.5, U1, KA], [U1, -26.5, 28.4, 0.5]].map((r) => dunya(W, r)), SAHA = [[-1951.5, 3520.8], [-1939.4, 3530.2], [-1955.6, 3554.6], [-1968.4, 3544.8]], SAHA2 = [[-1965, 3560.2], [-1961, 3562.6], [-1971.4, 3578.6], [-1975.6, 3575]];
const AGAC = [[-1973, 3562.4, 2, 6.6], [-1984.4, 3565.4, 2, 4.6], [-1980.6, 3569, 2, 3.8], [...W(27.8, -6), 2, 4.8], [-1987.4, 3494.6, 2, 3.2], [-2029.4, 3493.6, 2, 2.6], [-2027.6, 3547.4, 2, 2.2], [-2019.6, 3552.4, 2, 2.4], [-2011.4, 3557, 2, 2.1], [-1997.2, 3565.4, 2, 2.4], [-1990.4, 3569.4, 2, 2.6]];
export const TURGUT_YER = [{ x: -2003, z: 3532, r: 75 }];
export const turgutBos = (x, z) => x > -2060 && x < -1936 && z > 3469 && z < 3583 && icinde(x, z, KAMPUS);
export function turgutVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezTurgut) return 0; const n = yerAc(sehir, 'turgut', TABAN, { sil: [[-2052.6, 3529.9], [-1968.3, 3573.2]] }); // kapı kulübesinin ve küçük sahanın yerindeki oyun binaları: kulübe yerinde yeniden çizilir, saha uyduda boş beton
  duvarAyikla(sehir, turgutBos); duvarKes(sehir, turgutBos); yolEkle(sehir, YOL, 5, 'servis', { kose: 1.6 });
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }, ...YESIL.map((p) => ({ p: yuvarla(p), t: 'bahce' })), ...[SAHA, SAHA2].map((p) => ({ p: yuvarla(p), t: 'otopark' }))); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC); sehir.merkezTurgut = true; return n;
}

let LEV = null; // tabela ve kapının yeri: çizimden sonra levhaKur okur
const arac = (B) => { const z = B.Y(...W(0, 5)), y = (h) => z + h; return { y, q: (a, v, h) => { const w = W(a, v); return [w[0], y(h), w[1]]; }, ince: !B.mobil }; };
const ras = (i, j, k) => { const t = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return t - Math.floor(t) - 0.5; };
// düzensiz taş kaplama: koyu derz üstünde köşeleri kaymış altıgenler; ust(s): o yerdeki üst kot
function tasOrgu(B, F, s0, s1, y0, ust, o, R, a = 0.56, b = 0.4) {
  const V = (i, j) => [s0 + i * a * 0.5 + ras(i, j, 1) * 0.24, y0 + j * b + (((i + j) & 1) ? 0 : 0.14) + ras(i, j, 2) * 0.15], kis = ([s, h]) => { const t = Math.max(s0, Math.min(s1, s)); return [t, Math.max(y0, Math.min(ust(t), h))]; }, tepe = Math.max(...[0, 0.25, 0.5, 0.75, 1].map((t) => ust(s0 + (s1 - s0) * t)));
  for (let j = 0; y0 + j * b < tepe; j++) for (let i = (j & 1) - 2; s0 + i * a * 0.5 < s1; i += 2) {
    const N = [V(i, j), V(i + 1, j), V(i + 2, j), V(i + 2, j + 1), V(i + 1, j + 1), V(i, j + 1)].map(kis), m = N.reduce((t, p) => [t[0] + p[0] / 6, t[1] + p[1] / 6], [0, 0]), en = Math.max(...N.map((p) => p[0])) - Math.min(...N.map((p) => p[0])), boy = Math.max(...N.map((p) => p[1])) - Math.min(...N.map((p) => p[1])); if (en < 0.1 || boy < 0.1) continue;
    cokgen(B, N.map(([s, h]) => F.P(m[0] + (s - m[0]) * 0.92, m[1] + (h - m[1]) * 0.91, o)), R[Math.floor((ras(i, j, 3) + 0.5) * (R.length - 0.01))], F.n);
  }
}
const TASR = ['#8b887c', '#98927f', '#7d7b71', '#957f69', '#858177', '#918c7e', '#7a7a72'], KTASR = ['#66696a', '#727472', '#5a5e60'];

// ahşap renkli doğramalı pencere: s orta, h dıştan dışa alt kot, w × b dış ölçü; kan: kanat enleri. Taş çerçevenin iki ayağı denizlikten biraz sarkar
function pen(B, F, s, y, h, w, b, kan, o = 0) {
  const k = 0.14, a = s - w / 2, c = s + w / 2, ic = w - 2 * k, top = kan.reduce((t, v) => t + v, 0); if (B.mobil) { parca(B, F, a, c, y(h), y(h + b), CERCEVE, o + 0.03); tekPencere(B, F, s, y(h + 0.08), ic, b - 0.22, { stil: 1, cerceve: KAHVE, sove: KAHVE, o: o + 0.05, sadeCam: true }); return; }
  let t = a + k; kan.forEach((v, i) => { const e = (v / top) * ic; tekPencere(B, F, t + e / 2, y(h + 0.06), e, b - k - 0.04, { stil: e > 0.84 ? 3 : 1, cerceve: KAHVE, sove: KAHVE, o: o + 0.05, sadeCam: true }); if (i) parca(B, F, t - 0.055, t + 0.055, y(h + 0.06), y(h + b - k), KAHVE, o + 0.065, TIP.PVC); t += e; });
  parca(B, F, a - 0.02, c + 0.02, y(h + b - k), y(h + b), CERCEVE, o + 0.1); for (const [d, e] of [[a, a + k], [c - k, c]]) parca(B, F, d, e, y(h - 0.13), y(h + b - k), CERCEVE, o + 0.09); parca(B, F, a + k, c - k, y(h), y(h + 0.07), '#a9a49a', o + 0.09);
}
const sade = (B, F, s, y, h) => tekPencere(B, F, s, y(h), 0.8, 1.34, { stil: 1, cerceve: KAHVE, sove: KAHVE, o: 0.03, sadeCam: true }); // çerçevesiz, yalın pencere

function yapi(B) {
  const { y, q, ince } = arac(B), L = PL.map((a, i) => yuz(W(...a), W(...PL[(i + 1) % PL.length]))), duv = (F, a, b, h0, h1, o = 0) => { if (h0 < KO) parca(B, F, a, b, y(h0), y(Math.min(h1, KO)), ACIK, o); if (h1 > KO) parca(B, F, a, b, y(Math.max(h0, KO)), y(h1), KOYU, o); }, cizgi = (F, a, b, h, o = 0.02) => parca(B, F, a, b, y(h - 0.045), y(h + 0.045), CIZGI, o), blok = (u0, u1, v0, v1, h0, h1, r) => dunya(W, [u0, v0, u1, v1]).forEach((a, i, P) => { const F = yuz(a, P[(i + 1) % 4]); parca(B, F, 0, F.L, y(h0), y(h1), r, 0); });
  // kanatlar: 0 sol ön, 4 sağ ön, 5 sağ uç, 6 sağ arka, 10 sol arka, 11 sol uç
  for (const i of [0, 4, 5, 6, 10, 11]) { const F = L[i], uc = i === 5 || i === 11, on = i === 0 || i === 4; duv(F, 0, F.L, -0.8, HK); for (const h of KAT) cizgi(F, 0, F.L, h); B.engel.push([...F.a, ...F.b, 0.15]);
    parca(B, F, 0, F.L, y(-0.8), y(1.1), ince && on ? DERZ : KTAS, 0.05, ince && on ? TIP.SIVA : TIP.TAS); if (ince && on) tasOrgu(B, F, 0, F.L, y(-0.1), () => y(1.08), 0.062, KTASR);
    const ici = (d) => (i === 0 || i === 6 ? F.L - d : d), yer = uc ? [4.4, 11.7].map((m) => m - PA) : GRUP.map((g) => g - E); // yer: grubun ilk penceresi, bloğun köşesinden
    yer.forEach((g, k) => { for (let j = 0; j < 3; j++) { const s = uc ? g + j * PA : ici(g + j * PA); for (const h of SIRA) if (on && !k) pen(B, F, s, y, h, 0.96, 1.65, [1]); else sade(B, F, s, y, h + 0.1); if ((ince || on) && !(i === 0 && !k)) tekPencere(B, F, s, y(0.42), 0.62, 0.52, { stil: 1, cerceve: '#303030', o: 0.075, sadeCam: true }); } }); }
  // orta blok: yan yüzleri kanatların çatısı üstünde de sürer
  for (const [a, b] of [[[-E, 0], [-E, OA]], [[E, OA], [E, 0]]]) { const F = yuz(W(...b), W(...a)); duv(F, 0, F.L, -0.8, HO); for (const [c, d] of [[0, -KV], [F.L - (KA - OA), F.L]]) for (const h of KAT) if (a[0] > 0) cizgi(F, c, d, h); else cizgi(F, F.L - d, F.L - c, h); B.engel.push([...F.a, ...F.b, 0.15]); }
  onYuz(B, { duv, cizgi });
  // orta bloğun arkası (TAHMİN) ve alçak ek
  { const F = L[8]; duv(F, 0, F.L, -0.8, HO); cizgi(F, 0, F.L, 8.55); cizgi(F, 0, F.L, KO); cizgi(F, 0, F.L, 15); for (const u of [-5.79, -1.05, 1.05, 5.79]) for (const h of [6.5, 9.75, 13]) pen(B, F, E - u, y, h, Math.abs(u) > 2 ? 2.81 : 2.09, 1.72, Math.abs(u) > 2 ? [0.62, 1.2, 0.62] : [1, 1, 1]); for (const u of [-5.19, 5.19]) yuvarlak(B, F, E - u, y); B.engel.push([...F.a, ...F.b, 0.15]);
    dunya(W, EKR).forEach((a, i, P) => { if (!i) return; const D = yuz(a, P[(i + 1) % 4]); parca(B, D, 0, D.L, y(-0.8), y(5), ACIK, 0); parca(B, D, 0, D.L, y(-0.8), y(1.1), KTAS, 0.05, TIP.TAS); B.engel.push([...D.a, ...D.b, 0.15]); if (i === 2) for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) sade(B, D, 2.4 + k * 3.25 + (j - 1) * PA, y, 2.8); if (i === 1) parca(B, D, 1.1, 2.1, y(0), y(2.15), '#5b4f48', 0.06, TIP.PVC); });
    const [u0, v0, u1, v1] = EKR; cokgen(B, [q(u0 - 0.4, v1, 6), q(u1 + 0.4, v1, 6), q(u1 + 0.4, v0 - 0.5, 5), q(u0 - 0.4, v0 - 0.5, 5)], DAM, UST, TIP.SAC); { const D = yuz(W(u1 + 0.4, v0 - 0.5), W(u0 - 0.4, v0 - 0.5)); parca(B, D, 0, D.L, y(4.78), y(5.02), ALIN, 0, TIP.METAL); cokgen(B, [q(u0 - 0.4, v0 - 0.5, 4.8), q(u1 + 0.4, v0 - 0.5, 4.8), q(u1 + 0.4, v0, 4.8), q(u0 - 0.4, v0, 4.8)], TAVAN, ALT); } for (const [u, s] of [[u0 - 0.4, -1], [u1 + 0.4, 1]]) cokgen(B, [q(u, v1, 4.8), q(u, v1, 6), q(u, v0 - 0.5, 5), q(u, v0 - 0.5, 4.8)], ACIK, [W.U[0] * s, 0, W.U[1] * s]); }
  // çatılar: kanatlarda mahya cepheye koşut, ortada dik; bordo saçak
  const dam = { renk: DAM, alin: ALIN, tavan: TAVAN }, kn = { ...dam, v: [KA, KV], y: y(13.4), yuk: 2.6, sa: 0.67, uc: 0.5, kal: 0.32 }; besikDam(B, W, { ...kn, on: [-U1, -E], kalkan: [[-U1, -1, 0, KOYU]] }); besikDam(B, W, { ...kn, on: [E, U1], kalkan: [[U1, 1, 0, KOYU]] });
  besikDam(B, K, { ...dam, on: [0, -OA], v: [-E, E], y: y(16.5), yuk: 2.86, sa: 0.65, uc: 0.6, kal: 0.3, kalkan: [[0, -1, 0, KOYU], [-OA, 1, 0, KOYU]] });
  // kanat çatılarındaki pencereli fenerler (önde ve arkada), sol mahyadaki baca ve isi, orta çatının sağ eğimindeki yükselti: yerleri uydudan
  const vm = (KV + KA) / 2, dh = (v) => 13.4 + (2.6 / 8.72) * (8.72 - Math.abs(v - vm)); for (const u of [-15.35, 15.1]) for (const s of [1, -1]) { const v = vm + s * 5.55, a = u - 1.07, b = u + 1.07, F = s > 0 ? yuz(W(a, v), W(b, v)) : yuz(W(b, v), W(a, v)), t = 15.44; parca(B, F, 0, F.L, y(dh(v) - 0.1), y(t), ALIN, 0, TIP.PVC); for (let k = 0; k < 3; k++) parca(B, F, 0.12 + k * 0.66, 0.7 + k * 0.66, y(t - 0.5), y(t - 0.08), '#4b5259', 0.02, TIP.PVC);
    cokgen(B, [q(a - 0.15, v + s * 0.2, t + 0.03), q(b + 0.15, v + s * 0.2, t + 0.03), q(b + 0.15, vm, 16.04), q(a - 0.15, vm, 16.04)], DAM, UST, TIP.SAC); parca(B, s > 0 ? yuz(W(a - 0.15, v + 0.2), W(b + 0.15, v + 0.2)) : yuz(W(b + 0.15, v - 0.2), W(a - 0.15, v - 0.2)), 0, b - a + 0.3, y(t - 0.1), y(t + 0.04), ALIN, 0, TIP.PVC); for (const [c, d] of [[a, -1], [b, 1]]) cokgen(B, [q(c, v, dh(v) - 0.1), q(c, v, t), q(c, vm, 16)], ALIN, [W.U[0] * d, 0, W.U[1] * d], TIP.PVC); }
  B.kutu(...W(-19.7, vm), 0.38, 0.38, y(15.3), y(17.3), '#5b4e4b', { U: W.U, ustRenk: '#1f1b1a' }); if (ince) cokgen(B, [[-20.5, vm - 0.1], [-18.9, vm - 0.1], [-18.6, vm - 3], [-19.1, vm - 6], [-20.3, vm - 6], [-20.9, vm - 3]].map(([a, v]) => q(a, v, dh(v) + 0.03)), '#43302f', UST, TIP.SAC);
  { const h = (u) => 16.5 + (2.86 / 9.95) * (9.95 - u) + 0.2, [a, b, c, d] = [2.6, 9.5, -14, -8]; cokgen(B, [q(a, c, h(a)), q(b, c, h(b)), q(b, d, h(b)), q(a, d, h(a))], DAM, UST, TIP.SAC); for (const [v, s] of [[c, -1], [d, 1]]) cokgen(B, [q(a, v, h(a) - 0.22), q(b, v, h(b) - 0.22), q(b, v, h(b)), q(a, v, h(a))], ALIN, [W.V[0] * s, 0, W.V[1] * s], TIP.PVC); cokgen(B, [q(a, c, h(a) - 0.22), q(a, d, h(a) - 0.22), q(a, d, h(a)), q(a, c, h(a))], ALIN, [-W.U[0], 0, -W.U[1]], TIP.PVC); }
  sundurma(B, blok); sahanlik(B);
}

// kalkandaki yuvarlak pencere: taş halka, cam ve içinde kare kanat
function yuvarlak(B, F, s, y) {
  const r = 0.5, R = 0.62, h = 16.95, n = B.mobil ? 10 : 20, c = (k, e) => [s + e * Math.cos((k * 2 * Math.PI) / n), y(h) + e * Math.sin((k * 2 * Math.PI) / n)]; tekPencere(B, F, s, y(h - r), 2 * r, 2 * r, { stil: 3, cerceve: KAHVE, o: 0.03, N: Array.from({ length: n }, (_, k) => c(k, r)) });
  for (let k = 0; k < n; k++) cokgen(B, [c(k, r - 0.02), c(k + 1, r - 0.02), c(k + 1, R), c(k, R)].map(([a, b]) => F.P(a, b, 0.07)), CERCEVE, F.n); if (B.mobil) return;
  for (const [a, b, d, e] of [[-0.17, -0.11, -0.44, 0.44], [0.25, 0.31, -0.38, 0.38], [-0.11, 0.25, 0.14, 0.2], [-0.11, 0.25, -0.33, -0.27]]) parca(B, F, s + a, s + b, y(h + d), y(h + e), KAHVE, 0.05, TIP.PVC);
}

function onYuz(B, { duv, cizgi }) {
  const { y, q, ince } = arac(B), F = yuz(W(-E, 0), W(E, 0)), s = (u) => u + E, N = yuz(W(-GR, -0.3), W(GR, -0.3)), D = yuz(W(-2.5, -0.6), W(2.5, -0.6)); LEV = { D, y };
  for (const t of [-1, 1]) { const [a, b] = t < 0 ? [0, E - 2.5] : [E + 2.5, 2 * E], [c, d] = t < 0 ? [0, E - GR] : [E + GR, 2 * E]; duv(F, a, b, -0.8, 5); duv(F, c, d, 5, HO); for (const h of [8.55, KO]) cizgi(F, c, d, h);
    for (const [h, b1, kan] of [[6.84, 0.94, [1, 1, 1]], [10.2, 0.94, [1, 1, 1]], [12.97, 1.69, [0.62, 1.2, 0.62]]]) pen(B, F, s(t * 5.79), y, h, 2.81, b1, kan); yuvarlak(B, F, s(t * 5.19), y);
    for (const u of [5.13, 6.55]) { tekPencere(B, F, s(t * u), y(3.4), 0.94, 0.76, { stil: 3, cerceve: '#5b5f60', sove: '#5b5f60', o: 0.03, sadeCam: true }); if (ince) parca(B, F, s(t * u) - 0.52, s(t * u) + 0.52, y(3.33), y(3.4), '#8f8a80', 0.07); } // sundurmanın altındaki küçük pencereler
    parca(B, t < 0 ? yuz(W(-GR, 0), W(-GR, -0.3)) : yuz(W(GR, -0.3), W(GR, 0)), 0, 0.3, y(5), y(KO), ACIK, 0); parca(B, t < 0 ? yuz(W(-GR, 0), W(-GR, -0.3)) : yuz(W(GR, -0.3), W(GR, 0)), 0, 0.3, y(KO), y(GU), KOYU, 0); parca(B, t < 0 ? yuz(W(-2.5, 0), W(-2.5, -0.6)) : yuz(W(2.5, -0.6), W(2.5, 0)), 0, 0.6, y(1), y(5), ACIK, 0); B.engel.push([...W(t * E, 0), ...W(t * 2.5, 0), 0.12], [...W(t * 2.5, 0), ...W(t * 2.5, -0.6), 0.06]); }
  duv(F, s(-GR), s(GR), GU, HO); duv(N, 0, N.L, 5, GU); duv(D, 0, D.L, 1, 5); for (const h of [8.55, KO]) cizgi(N, 0, N.L, h); cizgi(F, 0, 2 * E, 15); cizgi(F, s(-3.6), s(3.6), 17.95); cokgen(B, [q(-GR, 0, GU), q(GR, 0, GU), q(GR, -0.3, GU), q(-GR, -0.3, GU)], KOYU, ALT); B.engel.push([...D.a, ...D.b, 0.1]);
  for (const t of [-1, 1]) { pen(B, F, s(t * 1.06 + 0.06), y, 14.45, 2.08, 1.78, [1, 1, 1]); for (const h of [7.82, 11.12]) pen(B, N, GR + t * 1.06 + 0.02, y, h, 2.08, 1.78, [1, 1, 1]); }
  parca(B, F, s(4.95), s(7.1), y(0.48), y(0.78), '#25272b', 0.04, TIP.PVC); if (ince) for (const u of [5.65, 6.4]) parca(B, F, s(u) - 0.03, s(u) + 0.03, y(0.48), y(0.78), '#4b4f54', 0.05, TIP.PVC); // bodrum ışıklığı
}

// girişin önünü boydan boya örten sundurma: dört ayak, kalın kiriş, tek eğimli bordo dam
function sundurma(B, blok) {
  const { y, q } = arac(B), T = 5, A = 4.32, on = yuz(W(-E, 3.6), W(E, 3.6)), V = 4.1, X = 9.55; LEV.K = on;
  for (const [a, b, v0] of [[-E, -8.9, 2.95], [-2.97, -2.35, 3.05], [2.4, 3.02, 3.05], [8.9, E, 2.95]]) { blok(a, b, v0, 3.6, Math.abs(a) < 5 ? ZE - 0.05 : -0.5, A + 0.02, ACIK); const m = (a + b) / 2; B.engel.push([...W(m, v0 + 0.2), ...W(m, 3.4), 0.2]); } blok(-E - 0.05, -8.85, 2.9, 3.65, -0.5, 0.98, KTAS);
  parca(B, on, 0, on.L, y(A), y(4.88), ACIK, 0); { const R = yuz(W(8.9, 3), W(-8.9, 3)); parca(B, R, 0, R.L, y(A), y(T), ACIK, 0); } cokgen(B, [q(-E, 3, A), q(E, 3, A), q(E, 3.6, A), q(-E, 3.6, A)], TAVAN, ALT);
  for (const t of [-1, 1]) { const a = t * E, b = t * 8.9; for (const [u, v0, v1, yon] of [[a, 3.6, 0, t], [b, 3, 0, -t]]) { const R = yon > 0 ? yuz(W(u, v0), W(u, v1)) : yuz(W(u, v1), W(u, v0)); parca(B, R, 0, R.L, y(A), y(T), ACIK, 0); } cokgen(B, [q(a, 0, A), q(b, 0, A), q(b, 3, A), q(a, 3, A)], TAVAN, ALT);
    cokgen(B, [q(t * X, 0, 4.84), q(t * X, 0, 6.6), q(t * X, V, 5), q(t * X, V, 4.84)], ACIK, [W.U[0] * t, 0, W.U[1] * t]); cokgen(B, [q(a, 0, 4.84), q(t * X, 0, 4.84), q(t * X, V, 4.84), q(a, V, 4.84)], TAVAN, ALT); }
  cokgen(B, [q(-8.9, -0.6, T), q(8.9, -0.6, T), q(8.9, 3, T), q(-8.9, 3, T)], '#ab9d93', ALT); cokgen(B, [q(-X, 0, 6.6), q(X, 0, 6.6), q(X, V, 5), q(-X, V, 5)], DAM, UST, TIP.SAC); cokgen(B, [q(-X, 3.6, 4.84), q(X, 3.6, 4.84), q(X, V, 4.84), q(-X, V, 4.84)], TAVAN, ALT); { const R = yuz(W(-X, V), W(X, V)); parca(B, R, 0, R.L, y(4.84), y(5.01), ALIN, 0, TIP.METAL); }
  { const F = yuz(W(-E, 0), W(E, 0)); parca(B, F, 0, F.L, y(6.36), y(6.68), ALIN, 0.05, TIP.METAL); } B.lamba.push(q(0, 1.6, T - 0.2)); if (!B.mobil) B.kutu(...W(1.2, 1.4), 0.12, 0.12, y(T - 0.18), y(T), '#4a4845', { U: W.U, alt: true });
}

// 2 m yukarıdaki taş kaplı sahanlık: sağında merdiven, solunda merdiven ve duvar dibinde rampa; ikisi de üç basamakla çıkılan sekiye iner
function sahanlik(B) {
  const { y, q, ince } = arac(B), S = cerceve(W(EK, 0), ACI - 90), S2 = cerceve(W(-EK, 0), ACI + 90), P = W(0, 4.4), yer = B.Y(...P), FA = 3.25, FB = 3.6, R = { renk: ['#94928c', '#8a8882'], alin: '#6c6a66' }, kr = (u) => PO + ((u + E) * (ZE - PO)) / (E - EK), y0 = -0.6;
  cokgen(B, [q(-EK, -0.6, ZE), q(EK, -0.6, ZE), q(EK, FA, ZE), q(-EK, FA, ZE)], BETON, UST, TIP.PVC); yuruAlan(B, W, [-EK - 0.02, -0.62, EK + 0.02, FA + 0.05], y(ZE));
  // sekiler ve ön basamakları
  for (const [a, b, v0] of [[-10.7, -E, KV], [-E, -EK, 0], [EK, E, 0]]) { cokgen(B, [q(a, v0, PO), q(b, v0, PO), q(b, 3.3, PO), q(a, 3.3, PO)], BETON, UST, TIP.PVC); yuruAlan(B, W, [a - 0.02, v0, b + 0.02, 3.31], y(PO)); } for (const [a, b] of [[-10.7, -8.7], [8.88, E]]) { const F = yuz(W(a, 3.3), W(b, 3.3)); parca(B, F, 0, F.L, y(y0), y(PO), '#77756f', 0); }
  for (const F of [yuz(W(-10.7, KV), W(-10.7, 3.3)), yuz(W(E, 3.3), W(E, 0))]) parca(B, F, 0, F.L, y(y0), y(PO), '#77756f', 0); for (const [a, b] of [[-8.7, -4.86], [4.94, 8.88]]) merdiven(B, W, { u0: a, u1: b, v0: 3.3, ust: y(PO), alt: yer, h: 0.14, ...R });
  merdiven(B, S, { u0: -FA, u1: 0, v0: 0, ust: y(ZE), alt: y(PO), ...R }); merdiven(B, S2, { u0: 1.74, u1: FA, v0: 0, ust: y(ZE), alt: y(PO), ...R });
  // rampa: soldan başlar, cephe boyunca sahanlığa çıkar
  cokgen(B, [q(-E, 0, PO), q(-EK, 0, ZE), q(-EK, 1.62, ZE), q(-E, 1.62, PO)], '#a39c8d', UST, TIP.PVC); yuruAlan(B, W, [-E, -0.05, -EK + 0.02, 1.62], (u) => y(kr(u))); { const F = yuz(W(-E, 1.62), W(-EK, 1.62)); kemerDolu(B, F, [[0, y(0.2)], [F.L, y(0.2)], [F.L, y(ZE)], [0, y(PO)]], '#a89d88', 0); const M = yuz(W(-EK, 1.74), W(-E, 1.74)); kemerDolu(B, M, [[0, y(0.2)], [M.L, y(0.2)], [M.L, y(PO)], [0, y(ZE)]], '#a89d88', -0.12); } B.engel.push([...W(-8.9, 1.68), ...W(-EK - 0.1, 1.68), 0.04]);
  // taş kaplı ön duvar: ortası düz, iki ucu merdivenle birlikte iner
  const A = [-4.84, 4.92], F = yuz(W(A[0], FB), W(A[1], FB)), N = [[0, y0], [F.L, y0], [F.L, 0.78], [3.04 - A[0], 1.64], [3.04 - A[0], ZE], [-2.97 - A[0], ZE], [0, 0.72]], ust = (t) => { const u = t + A[0]; return y((u < -2.97 ? 0.72 + ((u - A[0]) * (ZE - 0.72)) / 1.87 : u < 3.04 ? ZE : 1.64 - ((u - 3.04) * 0.86) / 1.88) - 0.05); };
  kemerDolu(B, F, N.map(([a, h]) => [a, y(h)]), ince ? DERZ : TAS, 0, ince ? TIP.SIVA : TIP.TAS); if (ince) { tasOrgu(B, F, 0.02, F.L - 0.02, y(-0.1), ust, 0.012, TASR); cokgen(B, [[2.62, 1.66], [3.02, 1.58], [3.02, 1.94], [2.7, 1.94]].map(([u, h]) => F.P(u - A[0], y(h), 0.016)), TASR[1], F.n); } // ikincisi: üst köşedeki basamağın taşı
  { const Z = yuz(W(A[1], FA), W(A[0], FA)), t = (u) => A[1] - u; kemerDolu(B, Z, [[t(A[1]), y(0)], [t(A[0]), y(0)], [t(A[0]), y(0.72)], [t(-2.97), y(ZE)], [t(3.04), y(ZE)], [t(3.04), y(1.64)], [t(A[1]), y(0.78)]], TAS, 0, TIP.TAS); for (const [u, h, d] of [[A[0], 0.72, -1], [A[1], 0.78, 1]]) parca(B, d < 0 ? yuz(W(u, FA), W(u, FB)) : yuz(W(u, FB), W(u, FA)), 0, FB - FA, y(y0), y(h), '#a59c8d', 0); }
  for (const [a, b, h0, h1] of [[A[0], -2.97, 0.72, ZE], [-2.97, 3.04, ZE, ZE], [3.04, A[1], 1.64, 0.78]]) { cokgen(B, [q(a, FA - 0.02, h0 + 0.05), q(b, FA - 0.02, h1 + 0.05), q(b, FB + 0.05, h1 + 0.05), q(a, FB + 0.05, h0 + 0.05)], '#c3bcae', UST); kemerDolu(B, F, [[a - A[0], y(h0 - 0.03)], [b - A[0], y(h1 - 0.03)], [b - A[0], y(h1 + 0.05)], [a - A[0], y(h0 + 0.05)]], '#c3bcae', 0.05); } B.engel.push([...W(A[0], 3.43), ...W(A[1], 3.43), 0.15]);
}

function avlu(B) {
  const { y, ince } = arac(B), D = '#a29a8d', T = '#bcb4a6', C = { duvar: D, ust: T, dh: 0.7, h: 1.75, demir: '#4a5257', adim: 3, kal: 0.24 };
  for (let i = 1; i < KUZEY.length; i++) B.duvar(KUZEY[i - 1], KUZEY[i], 1.45, 0.2, D, { ust: T }); for (const P of [DOGU, DOGU2, GUNEY, GUNEY2]) tel(B, P, C);
  for (const [p, U] of [[G(-3.35, 0), G.U], [G(3.35, 0), G.U], [DOGU[1], W.U], [DOGU2[0], W.U]]) { const g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#b3a99b', { U }); B.kutu(...p, 0.32, 0.32, g + 2.1, g + 2.22, '#857c72', { U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.28]); }
  for (const s of [-1, 1]) kanat(B, G(s * 3.75, -0.32), G(s * 6.7, -0.45), { h: 1.7, demir: '#3d4346' }); rampa(B, G, [-2.5, 2.5, -3.8, -6.5, -11.5]); kulube(B, cerceve([-2054.6, 3529], 38), [-1.7, -1.7, 1.7, 1.7], { duvar: '#d8cbb4', dam: '#8f8a80', sacak: '#7b766d', yuk: 0.35, tasma: 0.3, h: 2.6, pencere: [0, 1], kapi: 2 });
  // beton avlu ve iki saha; parçalar birbirine biner
  const yama = (r, ...P) => B.yama(P, 0.03, r, { adim: ince ? 8 : 14 }); yama(KILIT, W(-25.4, -2.6), W(25.4, -2.6), W(24.6, 17), W(-19.5, 24)); yama(KILIT, W(-22.4, 2.8), W(-18.4, 24.2), [-2044, 3536.4], [-2041, 3519.4]); yama(KILIT, G(-2.7, -11), G(-2.7, -2.5), G(5, -1.2), [-2038, 3516]); yama('#b3ada3', ...SAHA); yama('#b3ada3', ...SAHA2);
  const [a, b, c, d] = SAHA, kes = [d[0] + (a[0] - d[0]) * 0.14, d[1] + (a[1] - d[1]) * 0.14]; korkuluk(B, [kes, a, b, c, d].map(([x, z]) => [x, B.Y(x, z), z]), { h: 2.6, renk: '#5c6a63', adim: 3, bar: [0.02, 0.34, 0.67, 1] });
  // bayrak direği ve sarkan bayrak
  const w = W(-4.2, 5), g = y(0); B.boru([w[0], g - 0.3, w[1]], [w[0], g + 7.7, w[1]], 0.05, '#d9dbdb', { G: B.M, r2: 0.035 }); B.kutu(...w, 0.25, 0.25, g - 0.3, g + 0.08, '#b0aa9f', { U: W.U }); B.engel.push([...w, w[0] + 0.01, w[1], 0.14]);
  for (const [s0, s1, v0, v1] of [[-0.04, -0.16, 0, 0.1], [-0.16, -0.28, 0.1, -0.02], [-0.28, -0.38, -0.02, 0.08]]) { const p = [[s0, v0], [s1, v1]].map(([s, v]) => W(-4.2 + s, 5 + v)); for (const n of [1, -1]) B.A.cok([[p[0][0], g + 6.2 + s0, p[0][1]], [p[1][0], g + 6.2 + s1, p[1][1]], [p[1][0], g + 7.5 + s1 * 0.9, p[1][1]], [p[0][0], g + 7.5 + s0 * 0.9, p[0][1]]], '#b81c2a', [W.V[0] * n, 0, W.V[1] * n]); }
}

// iki çift kanatlı, üstü ve yanları camlı giriş
function kapiCiz(g, w, h) {
  dolgu(g, '#b8b0a0', 0, 0, w, h); const x = (u) => ((u + 2.47) / 4.67) * w, cam = (a, b, c, d) => { const r = g.createLinearGradient(0, c, 0, d); r.addColorStop(0, '#5a5650'); r.addColorStop(0.4, '#a09a91'); r.addColorStop(0.75, '#7c766e'); r.addColorStop(1, '#4a4742'); g.fillStyle = r; g.fillRect(x(a) + 5, c, x(b) - x(a) - 10, d - c); }, t = h * 0.25;
  for (const s of [-2.47, 0.02]) { for (const [a, b] of [[0, 0.44], [0.44, 1.78], [1.78, 2.19]]) { cam(s + a, s + b, 10, t); if (b - a < 1) cam(s + a, s + b, t + 14, h - 10); } for (const [a, b] of [[0.5, 1.09], [1.13, 1.72]]) { dolgu(g, '#cbc2b2', x(s + a), t + 14, x(s + b) - x(s + a), h - t - 14); cam(s + a + 0.05, s + b - 0.05, t + 28, h - 26); dolgu(g, '#8d8c80', x(s + b) - 3, t + 14, 3, h); } dolgu(g, '#e3e1d6', x(s + 1.0), h * 0.6, 5, h * 0.12); }
}
const levhalar = () => { const { K: F, D, y } = LEV; return [
  { F, s: [E - 1.4, E + 1.65], y: [y(4.36), y(4.94)], o: 0.06, px: [1000, 190], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#dfe6e8', 0, 0, w, h); dolgu(g, '#2479ae', 6, 0, w - 12, h - 8); g.fillStyle = '#e6e5df'; g.beginPath(); g.arc(112, h / 2, 76, 0, 7); g.fill(); g.strokeStyle = '#a7a9a6'; g.lineWidth = 4; g.beginPath(); g.arc(112, h / 2, 54, 0, 7); g.stroke(); yazi(g, 'TURGUT ÖZAL İMAM HATİP ORTAOKULU', 588, 116, 66, '#f0ede6', { en: 750 }); yazi(g, 'TURGUT ÖZAL İMAM HATİP ORTAOKULU', 586, 113, 66, '#3c2733', { en: 750 }); } },
  { F: D, s: [0.03, 4.7], y: [y(ZE), y(4.56)], o: 0.03, px: [560, 307], isiksiz: true, ciz: kapiCiz },
]; };
export const turgutKur = (zemin, { mobil = false } = {}) => { const M = W(0, -9), R = bolumKur('merkez_turgut', [['okul', M, yapi], ['avlu', [-2003, 3532], avlu]], zemin, mobil); return levhaKur(R, 'merkez_turgut', M, zemin, levhalar(), { mobil, boy: 512 }); };
export const TURGUT_OLCU = { TABAN, YURU: [[G(0, -8), G(0, -14), W(-14, 14), W(6.8, 9), W(6.8, 2.2), W(5.9, 1.6), W(2, 1.6), W(0, 1.4), W(0, 0)], [W(-7, 8), W(-7, 2.4), W(-9.9, 2.3), W(-9.9, 0.8), W(-2, 0.8), W(0, 0.8)], [G(0, -14), W(-28.6, 4), W(-28.6, -22), W(0, -28), W(30, -26), W(30, 8), W(6.8, 9)]] };
