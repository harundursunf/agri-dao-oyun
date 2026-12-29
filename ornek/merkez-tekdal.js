// Mustafa Tekdal Ortaokulu (Ağrı Merkez, kuzeybatı): krem-somon duvarlı, taş subasmanlı üç katlı uzun yapı; pencereleri beyaz söveli, en üstte kemerli düşey şeritler, aralarında kiremit rengi panolar; önünde kiremit kolonlu büyük düz saçak ve boydan boya merdiven (kodla çizim).
//   TEKDAL_YER | tekdalVeri(sehir): dunyaKur'dan önce | tekdalBos(x, z) | tekdalKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun sitesindeki 2024-04 tarihli cephe fotoğrafı (iletisim/kurumlar/foto-merkez/okul2/tekdal-1.jpg; 769216.meb.k12.tr). Yer, taban, çatı, avlu ve iki kapı uydudan (Bing 19 ve Esri 18, ±1 m).
//   Yerin kanıtı: fotoğraf uydudaki pencere aralığıyla (4,1 m) ölçeklenip çözülünce (ortalama sapma 1,3 piksel) yapının yarı boyu 28,1 m çıkıyor, Esri'deki çatıyla aynı; duvar dibi avlunun kotuna, avludaki insanlar 1,75 m'ye denk geliyor.
//   Kat boyu 3,97 m, saçak altı 13,6 m; öne çıkan orta bölümün saçağı 0,2 m yüksek (solda 1,2 m taşar, sağda duvarla birdir), geri çekilen iki ucunki 0,2 m alçak: uydudaki iç içe mahyalar da böyle.
// TAHMİN: ön yüzün sol ucu (sağın aynası; fotoğraf solda kesiliyor), kuzey, güney ve batı yüzler, saçağın ardındaki ikinci kat pencereleri, bacanın boyu, merdiven yanaklarının taşı, bahçe duvarının ve kapıların biçimi.
//   Avlu doğudaki komşu okulla ortak: çevre duvarı ve iki kapı burada, komşu yapıların kendisi çizilmedi (oyundaki hâlleri duruyor). Büst çizilmedi, kaidesi boş. Fotoğraftaki bayrak ipi ve balonlar törene ait, konmadı.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, kirma, camKapi, parca, cokgen, tekPencere, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, tel, kanat, rampa, kemer, kemerDelik, kemerIc, kemerSerit, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-1498.62, -1384.23], W = cerceve(O, -96.7), G = cerceve([-1472.1, -1352.9], -8.5), G2 = cerceve([-1428.1, -1355], 0), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: doğu (ön) yüzün ortası, u kuzeye, v doğuya (avluya); G, G2: güneydeki iki araba kapısı, +v dışarıya
const KREM = '#c1ab99', KREMO = '#c5a28e', GIRIS = '#b9937c', PANO = '#92533c', KOLON = '#93533a', BEYAZ = '#e4ddd2', KOVUK = '#6d4b40', DAM = '#843c38', ALIN = '#46302f', TAVAN = '#b98f77', TAS = '#4c4946', DERZ = '#272523', GRANIT = '#645c57', GRANIT2 = '#5b534f', CELIK = '#b4b7b8', KOYU = '#2a2523';
// yükseklikler avlunun kotundan: S pencere altları, PH pencere boyu, YT kemerin tepesi; kanatların saçak altı H, orta HO, uçlar HU
const S = [2.92, 6.89, 10.87], PH = 1.99, PW = 1.64, YT = 12.86, H = 13.65, HO = 13.84, HU = 13.46, SUB = 1.27, ZE = 2.145, SAC = 1.2, EG = 0.28;
const E1 = 24.5, E2 = 28.1, C0 = -8.2, C1 = 8.15, OV = 0.6, UV = -0.7, AR = -19.4, C = 9.99, P = 4.12;
const PL = [[-E2, UV, 'uc'], [-E1, UV], [-E1, 0, 'kanat'], [C0, 0], [C0, OV, 'orta'], [C1, OV], [C1, 0, 'kanat'], [E1, 0], [E1, UV, 'uc'], [E2, UV, 'yan'], [E2, AR - UV, 'uca'], [E1, AR - UV], [E1, AR, 'arka'], [4, AR], [4, AR - 1.2, 'arkaorta'], [-5, AR - 1.2], [-5, AR, 'arka'], [-E1, AR], [-E1, AR - UV, 'uca'], [-E2, AR - UV, 'yan']];
const SV = 7.8, S0 = -8.96, S1 = 9.64, SA = 6.1, SU = 7.55, KOL = [-8.55, -2.87, 3.47, 9.15], M0 = -8.45, M1 = 8.85, LV = 2.75, R1 = 1.95, R2 = 3.95; // saçak: önü, iki yanı, altı, üstü; kolonlar; merdivenin yanları ve sahanlığın önü; rampanın üst ve alt kolunun dış kenarı
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: dunya(W, [M0, 0, S1, SV]), terasRampa: dunya(W, [-17.1, 0, M0, 4]) };
const KUZEY = [[-1524.2, -1417.4], [-1503, -1420], [-1485, -1421.5], [-1457.5, -1424.8], [-1416, -1424.3], [-1399.5, -1420], [-1397, -1415.3], [-1397.8, -1378.7], [-1401.1, -1360], [-1404.4, -1355.1], G2(3.6, 0)], ORTA = [G2(-3.6, 0), [-1457.2, -1354.9]], GUNEY = [G(-3.7, 0), [-1497.2, -1349.2], [-1515, -1347.6], [-1520, -1381], [-1524.2, -1417.4]];
const KAMPUS = [...KUZEY, ...ORTA, [-1457.2, -1357.4], [-1464.2, -1357.2], G(3.7, 0), ...GUNEY.slice(0, -1)];
const AVLU = [[-1511, -1418.8], ...KUZEY.slice(1), ...ORTA, [-1457.2, -1357.4], [-1464.2, -1357.2], G(3.7, 0), G(-3.7, 0), [-1497.2, -1349.2], [-1506, -1348.6]], SERIT = [[-1466.9, -1357.6], [-1465.2, -1357.6], [-1467.3, -1391], [-1469, -1391]]; // SERIT: komşu okulun batı duvarı dibindeki yeşil şerit (Esri)
const YOL = [G(0, 8.35), G(0, 0), G(0, -2.6)], YOL2 = [[-1428.1, -1350.4], G2(0, 0), G2(0, -2.6)];
export const TEKDAL_YER = [{ x: -1498, z: -1384, r: 46 }, { x: -1428, z: -1362, r: 40 }];
export const tekdalBos = (x, z) => x > -1525 && x < -1396 && z > -1425 && z < -1347 && icinde(x, z, KAMPUS);
export function tekdalVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezTekdal) return 0; const n = yerAc(sehir, 'tekdal', TABAN); duvarAyikla(sehir, tekdalBos); duvarKes(sehir, tekdalBos, 0.8);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }, { p: yuvarla(SERIT), t: 'bahce' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 5, 'servis', { kose: 3 }); yolEkle(sehir, YOL2, 5, 'servis', { kose: 1.2 }); sehir.merkezTekdal = true; return n;
}

const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);
const arac = (B) => { const zt = B.Y(...W(0, 9)), y = (h) => zt + h; return { zt, y, q: (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, ince: !B.mobil }; };
let LEV = null; // tabelanın yeri: çizimden sonra levhaKur okur

// düzensiz taş kaplama: koyu derz üstünde köşeleri kaymış altıgenler (merkez-baydar.js'teki örgünün iri taşlısı); y1 sayı ya da s'ye göre üst kenar
function tasOrgu(B, F, s0, s1, y0, y1, o) {
  const a = 0.72, b = 0.44, ras = (i, j, k) => { const t = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return t - Math.floor(t) - 0.5; }, V = (i, j) => [s0 + i * a * 0.5 + ras(i, j, 1) * 0.24, y0 + j * b + (((i + j) & 1) ? 0 : 0.14) + ras(i, j, 2) * 0.13], yu = typeof y1 === 'function' ? y1 : () => y1, tepe = Math.max(yu(s0), yu(s1)), kis = ([s, h]) => { const t = Math.max(s0, Math.min(s1, s)); return [t, Math.min(yu(t), h)]; };
  for (let j = 0; y0 + j * b < tepe; j++) for (let i = (j & 1) - 2; s0 + i * a * 0.5 < s1; i += 2) { const N = [V(i, j), V(i + 1, j), V(i + 2, j), V(i + 2, j + 1), V(i + 1, j + 1), V(i, j + 1)].map(kis), m = N.reduce((t, p) => [t[0] + p[0] / 6, t[1] + p[1] / 6], [0, 0]), alan = Math.abs(N.reduce((t, p, k) => { const r = N[(k + 1) % 6]; return t + p[0] * r[1] - r[0] * p[1]; }, 0)) / 2; if (alan < 0.03) continue;
    cokgen(B, N.map(([s, h]) => F.P(m[0] + (s - m[0]) * 0.93, m[1] + (h - m[1]) * 0.91, o)), ['#524f4b', '#484542', '#5a5652', '#413e3c'][Math.floor((ras(i, j, 3) + 0.5) * 3.99)], F.n); }
}

// düşey pencere şeritli yüz. L: soldan sağa [{ s orta, w, K: [[alt, boy], …] alttan üste, tepe: kemerin tepesi (yoksa düz biter), izgara: ilk pencere demirli }]; duvar alt..ust
function seritli(B, F, L, alt, ust, renk, y) {
  const ince = !B.mobil, der = 0.08, cam = -0.27, dy = [F.d[0], 0, F.d[1]]; if (!ince) parca(B, F, 0, F.L, y(alt), y(ust), renk, 0); if (!L.length) { if (ince) parca(B, F, 0, F.L, y(alt), y(ust), renk, 0); return; }
  L.forEach(({ s, w, K, tepe, izgara: demir }, i) => {
    const r = w / 2, a = s - r, b = s + r, c0 = i ? (L[i - 1].s + s) / 2 : 0, c1 = L[i + 1] ? (L[i + 1].s + s) / 2 : F.L, y0 = K[0][0], son = K.at(-1), y1 = tepe ?? son[0] + son[1], KN = (alt2, e = 0) => (tepe ? kemer(a - e, b + e, y(alt2), y(tepe - r), r + e, { n: ince ? 6 : 3 }) : [[a - e, y(alt2)], [b + e, y(alt2)], [b + e, y(y1 + e)], [a - e, y(y1 + e)]]), N = KN(y0);
    // beyaz söve: şeridin bütün çevresi
    if (tepe) kemerSerit(B, F, N, 0.2, BEYAZ, ince ? 0.045 : 0.02); else for (const [p0, p1, h0, h1] of [[a - 0.2, a, y0 - 0.2, y1 + 0.2], [b, b + 0.2, y0 - 0.2, y1 + 0.2], [a, b, y1, y1 + 0.2]]) parca(B, F, p0, p1, y(h0), y(h1), BEYAZ, ince ? 0.045 : 0.02); parca(B, F, a - 0.2, b + 0.2, y(y0 - 0.2), y(y0), BEYAZ, ince ? 0.05 : 0.022);
    if (!ince) { K.forEach(([h, boy], k) => { if (k) parca(B, F, a, b, y(K[k - 1][0] + K[k - 1][1]), y(h), PANO, 0.015); const kem = tepe && k === K.length - 1; tekPencere(B, F, s, y(h), w, kem ? tepe - h : boy, { stil: 1, o: 0.02, sadeCam: true, ...(kem ? { N: KN(h) } : {}) }); }); return; }
    parca(B, F, c0, c1, y(alt), y(y0), renk, 0); if (tepe) kemerDelik(B, F, [c0, c1], [y(y0), y(ust)], N, renk); else { parca(B, F, c0, a, y(y0), y(ust), renk, 0); parca(B, F, b, c1, y(y0), y(ust), renk, 0); parca(B, F, a, b, y(y1), y(ust), renk, 0); }
    if (tepe) kemerIc(B, F, N, -der, 0, BEYAZ); else for (const [x, t] of [[a, 1], [b, -1]]) cokgen(B, [F.P(x, y(y0), 0), F.P(x, y(y0), -der), F.P(x, y(y1), -der), F.P(x, y(y1), 0)], BEYAZ, dy.map((v) => v * t));
    K.forEach(([h, boy], k) => {
      const kem = tepe && k === K.length - 1, h1 = kem ? tepe : h + boy, cita = (p0, p1, q0, q1) => parca(B, F, p0, p1, y(q0), y(q1), '#efece4', cam + 0.02, TIP.PVC); if (k) parca(B, F, a, b, y(K[k - 1][0] + K[k - 1][1]), y(h), PANO, -der);
      if (kem) kemerIc(B, F, KN(h), cam, -der, KOVUK); else { for (const [x, t] of [[a, 1], [b, -1]]) cokgen(B, [F.P(x, y(h), -der), F.P(x, y(h), cam), F.P(x, y(h1), cam), F.P(x, y(h1), -der)], KOVUK, dy.map((v) => v * t)); cokgen(B, [F.P(a, y(h1), -der), F.P(b, y(h1), -der), F.P(b, y(h1), cam), F.P(a, y(h1), cam)], KOVUK, ALT); }
      cokgen(B, [F.P(a, y(h), 0.02), F.P(b, y(h), 0.02), F.P(b, y(h), cam), F.P(a, y(h), cam)], '#cfc8bd', UST); parca(B, F, a, b, y(h - 0.05), y(h), '#cfc8bd', 0.02, TIP.PVC);
      tekPencere(B, F, s, y(h), w, h1 - h, { stil: 3, o: cam, sadeCam: true, ...(kem ? { N: KN(h) } : {}) }); // doğrama: solda dar kanat, altta ve üstte yatay kayıt
      const bas2 = kem ? tepe - r : h1 - 0.32; cita(a + w * 0.36, a + w * 0.36 + 0.06, h, bas2); for (const c of [h + 0.3, bas2]) cita(a + 0.03, b - 0.03, c - 0.03, c + 0.03);
      if (demir && !k) { for (let e = 1; e < 8; e++) parca(B, F, a + (w * e) / 8 - 0.009, a + (w * e) / 8 + 0.009, y(h + 0.04), y(h1 - 0.04), '#34373a', -der - 0.02, TIP.PVC); for (const c of [0.5, 1, 1.5]) parca(B, F, a, b, y(h + c - 0.01), y(h + c + 0.01), '#34373a', -der - 0.015, TIP.PVC); } }); });
}

function yapi(B) {
  const { zt, y, q, ince } = arac(B), Y = yuzler(TABAN.ana), tur = (t) => Y.filter((_, i) => PL[i][2] === t), UC = [[S[0], PH], [S[1], PH], [S[2], PH]], tam = (s, demir = false) => ({ s, w: PW, K: UC, tepe: YT, izgara: demir }), duz = (s, w = PW) => ({ s, w, K: [UC[0], UC[1], [S[2], 1.88]] });
  Y.forEach((F) => B.engel.push([...F.a, ...F.b, 0.15]));
  const [K1, K2] = tur('kanat'), sr = [0, 1, 2, 3].map((i) => C + i * P); seritli(B, K1, sr.map((u) => tam(E1 - u, true)).reverse(), -0.8, H, KREM, y); seritli(B, K2, sr.map((u) => tam(u - C1, true)), -0.8, H, KREM, y); // ön yüzün iki kanadı
  { const [a, b] = tur('uc'); seritli(B, a, [duz(E2 - 25.4, 1.3)], -0.8, HU, KREM, y); seritli(B, b, [duz(25.4 - E1, 1.3)], -0.8, HU, KREM, y); }
  { const F = tur('orta')[0], s = (u) => u - C0, w = 1.69; parca(B, F, 0, F.L, y(-0.8), y(SA), GIRIS, 0); parca(B, F, 0, F.L, y(SA), y(6.2), KREMO, 0); seritli(B, F, [{ s: s(-4.9), w, K: [[S[1], PH], [S[2], PH]], tepe: 12.97 }, { s: s(0.2), w, K: [[S[1], PH], [S[2], PH]], tepe: 12.97 }, { s: s(4.86), w, K: [[6.1, PH], [10.05, PH]], tepe: 12.04 }], 6.2, HO, KREMO, y); giris(B, F, s, { y, q, ince }); }
  // öbür yüzler (TAHMİN): aynı şeritler
  for (const F of tur('yan')) seritli(B, F, [tam(3), tam(F.L / 2), tam(F.L - 3)], -0.8, HU, KREM, y); for (const F of tur('uca')) seritli(B, F, [duz(F.L / 2, 1.3)], -0.8, HU, KREM, y);
  for (const F of tur('arka')) { const n = Math.round(F.L / P), p = F.L / n; seritli(B, F, Array.from({ length: n }, (_, i) => (ince ? tam : duz)(p * (i + 0.5))), -0.8, H, KREM, y); } for (const F of tur('arkaorta')) seritli(B, F, [duz(2.4), duz(F.L - 2.4)], -0.8, H, KREM, y);
  Y.forEach((F, i) => { if (!PL[i][2]) seritli(B, F, [], -0.8, [3, 5].includes(i) ? HO : [1, 7].includes(i) ? H : i > 9 && Math.abs(PL[i][0]) < 20 ? H : HU + 0.2, i === 3 || i === 5 ? KREMO : KREM, y); });

  // taş subasman ve bodrum pencereleri; köşelerde ince beyaz taş şerit
  Y.forEach((F, i) => { const t = PL[i][2], on = ['kanat', 'uc', 'yan', 'orta'].includes(t); if (t === 'orta') return; parca(B, F, -0.05, F.L + 0.05, y(-0.9), y(SUB), ince && on ? DERZ : TAS, 0.05, ince && on ? TIP.SIVA : TIP.TAS); if (!ince) return; if (on) tasOrgu(B, F, -0.05, F.L + 0.05, y(-0.12), y(SUB), 0.062); cokgen(B, [F.P(-0.05, y(SUB), 0.062), F.P(F.L + 0.05, y(SUB), 0.062), F.P(F.L, y(SUB), 0), F.P(0, y(SUB), 0)], '#716d68', UST);
    if (t === 'arka' || t === 'kanat') { const n = t === 'kanat' ? 4 : Math.round(F.L / P); for (let k = 0; k < n; k++) { const s = t === 'arka' ? (F.L / n) * (k + 0.5) : i === 2 ? E1 - sr[k] : sr[k] - C1; if (i === 2 && k < 3) continue; tekPencere(B, F, s, y(0.62), 1.6, 0.64, { stil: 1, o: 0.075, cerceve: '#8f9290', sadeCam: true }); if (t === 'kanat') for (let e = 1; e < 10; e++) parca(B, F, s - 0.8 + e * 0.16 - 0.008, s - 0.8 + e * 0.16 + 0.008, y(0.62), y(1.26), '#2f3234', 0.09, TIP.PVC); parca(B, F, s - 0.86, s + 0.86, y(0.55), y(0.62), '#a19c95', 0.1, TIP.PVC); } } });
  const kose = (F, s, a, b) => { parca(B, F, s - 0.1, s + 0.1, y(a), y(b), BEYAZ, 0.03); if (ince) for (let h = a + 0.5; h < b - 0.2; h += 0.5) parca(B, F, s - 0.1, s + 0.1, y(h - 0.01), y(h + 0.01), '#a89d92', 0.034); };
  { const F = tur('orta')[0]; kose(F, 0.1, ZE, HO); kose(F, F.L - 0.1, ZE, HO); kose(K1, 0.1, SUB, H); kose(K2, K2.L - 0.1, SUB, H); const [a, b] = tur('uc'); kose(a, 0.1, SUB, HU); kose(b, b.L - 0.1, SUB, HU); }
  if (ince) for (const [F, s, h] of [[K1, E1 - 16.2, 4.9], [K1, E1 - 11.9, 5.1], [K2, 16.2 - C1, 5.1], [K2, 20.4 - C1, 5.1], [K2, K2.L - 0.5, 5.3]]) { const p = F.P(s, 0, 0.14); B.kutu(p[0], p[2], 0.07, 0.14, y(h), y(h + 0.13), '#dcdcd6', { U: F.d, alt: true }); } // duvardaki kameralar

  // iç içe kırma çatılar (aynı eğim): uçlar, kanatlar, arka çıkma, orta bölüm; geniş saçağın altı duvar renginde
  const dam = ([a, b, c, d], t) => kirma({ ...B, mobil: true }, W, [a, b, c, d], y(t), SAC, (Math.min(c - a, d - b) / 2 + SAC) * EG, DAM, ALIN, TAVAN); dam([-E1, AR, E1, 0], H + 0.2); dam([-5, AR - 1.2, 4, AR + 9], H + 0.21); dam([C0, AR, C1 - SAC, 0.54], HO + 0.2); ucDam(B, y(HU + 0.2), 1); ucDam(B, y(HU + 0.2), -1);
  B.kutu(...W(-13.2, -12.6), 0.5, 0.4, y(15.6), y(17.9), '#a5776a', { U: W.U }); B.kutu(...W(-13.2, -12.6), 0.58, 0.48, y(17.9), y(18.1), '#3a3331', { U: W.U, alt: true }); // baca (yeri uydudan)
  sacak(B, { y, q, ince }); on(B, { y, q, ince, zt }); engelliRampa(B, { y, q, ince, zt });
  // iki bayrak direği (biri boş) ve büstsüz kaide
  bayrak({ ...B, boru() {}, kutu() {} }, W(-13.9, 6.95), 5.75, 0.9, 0.5); for (const w of [W(-13.9, 6.95), W(-12.6, 6.8)]) { const g = B.Y(...w); B.boru([w[0], g - 0.3, w[1]], [w[0], g + 5.8, w[1]], 0.06, '#c9cccd', { G: B.M, r2: 0.04, uc: true }); B.kutu(...w, 0.2, 0.2, g - 0.3, g + 0.07, '#b9b4aa', { U: W.U }); nokta(B, w, 0.22); }
  { const w = W(-11.75, 5.9), g = B.Y(...w); B.kutu(...w, 0.5, 0.42, g - 0.3, g + 0.18, '#c9c6bf', { U: W.U }); B.kutu(...w, 0.34, 0.28, g + 0.18, g + 1.02, '#dedbd4', { U: W.U }); B.kutu(...w, 0.4, 0.34, g + 1.02, g + 1.11, '#cfccc4', { U: W.U, alt: true }); nokta(B, w, 0.6); }
}

// geri çekilen ucun alçak çatısı: kanat çatısının altından çıkan yarım kırma
function ucDam(B, h, s) {
  const v0 = UV + SAC, v1 = AR - UV - SAC, m = (v0 + v1) / 2, g = (v0 - v1) / 2, u1 = E2 + SAC, t = g * EG, q = (u, v, k = 0) => { const w = W(s * u, v); return [w[0], h + k, w[1]]; }, D = (...N) => cokgen(B, N, DAM, UST, TIP.SAC);
  D(q(E1, v0), q(u1, v0), q(u1 - g, m, t), q(16, m, t)); D(q(u1, v0), q(u1, v1), q(u1 - g, m, t)); D(q(E1, v1), q(u1, v1), q(u1 - g, m, t), q(16, m, t));
  const F = yuzler(dunya(W, [Math.min(s * E1, s * u1), v1, Math.max(s * E1, s * u1), v0])); for (const i of [0, s > 0 ? 1 : 3, 2]) parca(B, F[i], 0, F[i].L, h - 0.24, h, ALIN, 0, TIP.METAL);
  cokgen(B, [q(E1, v0, -0.24), q(u1, v0, -0.24), q(u1, v1, -0.24), q(E1, v1, -0.24)], TAVAN, ALT, TIP.PVC); cokgen(B, [q(E1, 0, -0.24), q(E1, v0, -0.24), q(E1, v0), q(E1, 0, 0.14)], ALIN, [-W.U[0] * s, 0, -W.U[1] * s], TIP.METAL);
}

// giriş duvarı: altı kanatlı koyu demir kapı, solda söveli pencere, sağda kahverengi yan kapı; sahanlığın döşemesi
function giris(B, F, s, { y, q, ince }) {
  const a = s(-2.47), b = s(2.95); parca(B, F, a, b, y(ZE), y(5), KOYU, 0.02, TIP.PVC); camKapi(B, F, a + 0.06, b - 0.06, y(ZE + 0.98), y(4.95), { cerceve: '#3a332f', kanat: 0.9, o: 0.04 });
  if (ince) { for (let i = 0; i <= 6; i++) { const c = a + ((b - a) * i) / 6; parca(B, F, c - 0.045, c + 0.045, y(ZE), y(5), '#1f1b1a', 0.06, TIP.PVC); } for (const h of [ZE + 0.96, 4.02, 4.93]) parca(B, F, a, b, y(h), y(h + 0.08), '#1f1b1a', 0.062, TIP.PVC); for (let i = 1; i < 24; i++) if (i % 4) { const c = a + ((b - a) * i) / 24; parca(B, F, c - 0.008, c + 0.008, y(4.1), y(4.93), '#171414', 0.05, TIP.PVC); } }
  tekPencere(B, F, s(-4.75), y(3), PW, 2.02, { stil: 1, o: 0.03, sadeCam: true }); const cer = (c0, c1, h0, h1) => { for (const [p0, p1, k0, k1] of [[c0 - 0.16, c0, h0, h1 + 0.16], [c1, c1 + 0.16, h0, h1 + 0.16], [c0, c1, h1, h1 + 0.16]]) parca(B, F, p0, p1, y(k0), y(k1), BEYAZ, 0.05); }; cer(s(-4.75) - 0.82, s(-4.75) + 0.82, 3, 5.02); parca(B, F, s(-4.75) - 0.98, s(-4.75) + 0.98, y(2.84), y(3), BEYAZ, 0.055);
  const c = s(4.92); parca(B, F, c - 0.86, c + 0.86, y(ZE), y(4.99), '#7a4b3b', 0.02, TIP.PVC); camKapi(B, F, c - 0.8, c + 0.8, y(4.18), y(4.94), { cerceve: '#3a332f', kanat: 0.8, o: 0.04 }); if (ince) { parca(B, F, c - 0.03, c + 0.03, y(ZE), y(4.99), '#2f211c', 0.045, TIP.PVC); parca(B, F, c - 0.8, c + 0.8, y(4.1), y(4.18), '#2f211c', 0.045, TIP.PVC); } cer(c - 0.86, c + 0.86, ZE, 4.99);
  if (ince) for (const u of [-6, -2.9, 3.4, 6.7]) { const p = F.P(s(u), 0, 0.13); B.kutu(p[0], p[2], 0.07, 0.09, y(5.2), y(5.42), '#26282a', { U: F.d, alt: true }); }
  cokgen(B, [q(M0, 0, ZE), q(M1, 0, ZE), q(M1, LV, ZE), q(M0, LV, ZE)], '#7d746e', UST, TIP.PVC); yuruAlan(B, W, [M0, -0.02, M1, LV + 0.02], y(ZE)); B.lamba.push(q(-5, 3, SA - 0.2), q(5.6, 3, SA - 0.2));
}

// büyük saçak: dört kolon, kirişler, yüksek parapet; içi kırmızı sac (uydu)
function sacak(B, { y, q, ince }) {
  const V0 = 0, F = yuzler(dunya(W, [S0, V0, S1, SV])), r = '#c9a996', kol = (u, v0, v1) => B.kutu(...W(u, (v0 + v1) / 2), 0.26, (v1 - v0) / 2, y(-0.3), y(SA), KOLON, { U: W.U, ust: false }); for (const u of KOL) { kol(u, 5, 5.8); B.engel.push([...W(u, 5.25), ...W(u, 5.55), 0.28]); }
  for (const i of [0, 1, 3]) { parca(B, F[i], 0, F[i].L, y(SA), y(SU), r, 0); parca(B, F[i], -0.03, F[i].L + 0.03, y(SU - 0.04), y(SU + 0.04), '#6f5b52', 0.035, TIP.PVC); } cokgen(B, [q(S0, V0, SA), q(S1, V0, SA), q(S1, SV, SA), q(S0, SV, SA)], '#c0977f', ALT);
  const k = 0.22, I = [S0 + k, V0, S1 - k, SV - k], T = yuzler(dunya(W, I)); for (const i of [0, 1, 3]) { const f = yuz(T[i].b, T[i].a); parca(B, f, 0, f.L, y(SU - 0.75), y(SU), '#b99d8d', 0); } for (const [a, b, c, d] of [[S0, SV - k, S1, SV], [S0, V0, S0 + k, SV - k], [S1 - k, V0, S1, SV - k]]) cokgen(B, [q(a, d, SU + 0.04), q(c, d, SU + 0.04), q(c, b, SU + 0.04), q(a, b, SU + 0.04)], '#6f5b52', UST, TIP.PVC);
  cokgen(B, [q(I[0], I[1], SU - 0.2), q(I[2], I[1], SU - 0.2), q(I[2], I[3], SU - 0.55), q(I[0], I[3], SU - 0.55)], DAM, UST, TIP.SAC);
  const kir = (u0, u1, v0, v1) => B.kutu(...W((u0 + u1) / 2, (v0 + v1) / 2), (u1 - u0) / 2, (v1 - v0) / 2, y(5.84), y(SA), '#c39f89', { U: W.U, ust: false, alt: true }); kir(KOL[0] - 0.26, KOL[3] + 0.26, 5.15, 5.75); for (const u of KOL) kir(u - 0.2, u + 0.2, OV, 5.15);
  const f = yuz(W(-2.92, 5.83), W(3.84, 5.83)); B.kutu(...W(0.46, 5.81), 3.38, 0.07, y(5), y(6.12), '#24407c', { U: W.U, alt: true }); LEV = { F: f, s: [0, f.L], y: [y(5), y(6.12)] };
}

// boydan boya merdiven: altta 1,5 m derin ilk basamak, sonra on iki basamak; yanlarda ve orta kolonların iki yanında çelik korkuluk
function on(B, { y, q, ince, zt }) {
  const m = merdiven(B, W, { u0: M0, u1: M1, v0: LV, ust: y(ZE), alt: y(0.33), renk: [GRANIT, GRANIT2], alin: '#4d4642' }), e = m.uc, a = 0.33, b = 0.165;
  cokgen(B, [q(-8.85, e, a), q(9.4, e, a), q(9.4, e + 0.3, a), q(-8.85, e + 0.3, a)], GRANIT2, UST, TIP.PVC); for (const [u0, u1, v0, v1, h] of [[-8.85, 9.4, e - 0.9, e + 0.3, a], [-8.1, 8.6, e + 0.3, e + 1.8, b]]) B.kutu(...W((u0 + u1) / 2, (v0 + v1) / 2), (u1 - u0) / 2, (v1 - v0) / 2, y(-0.4), y(h) - 0.004, GRANIT2, { U: W.U }); yuruAlan(B, W, [-8.85, e, 9.4, e + 0.31], y(a)); yuruAlan(B, W, [-8.1, e + 0.3, 8.6, e + 1.8], y(b));
  for (const [u0, u1] of [[M0 - 0.12, M0], [M1, M1 + 0.12]]) prizma(B, W, [[u0 < 0 ? R1 : 0, y(-0.5)], [e, y(-0.5)], [e, y(0.4)], [LV, y(ZE + 0.05)], [u0 < 0 ? R1 : 0, y(ZE + 0.05)]], u0, u1, ince ? DERZ : TAS, { tip: ince ? TIP.SIVA : TIP.TAS, ust: GRANIT });
  if (ince) { const yan = (v) => y(v < LV ? ZE : ZE - ((v - LV) * (ZE - 0.38)) / (e - LV)), a1 = yuz(W(M0 - 0.12, R1), W(M0 - 0.12, e)), a2 = yuz(W(M1 + 0.12, e), W(M1 + 0.12, 0)); tasOrgu(B, a1, 0, a1.L, y(-0.12), (s) => yan(R1 + s), 0.012); tasOrgu(B, a2, 0, a2.L, y(-0.12), (s) => yan(e - s), 0.012); }
  const R = { renk: CELIK, h: 0.88, adim: ince ? 0.95 : 3, bar: ince ? [0.35, 0.6, 0.82, 1] : [1] }, egim = (u, v1 = 4.95) => [q(u, LV + 0.05, ZE), q(u, v1, ZE - (v1 - LV) * 0.55)]; korkuluk(B, egim(M0 + 0.06), R); korkuluk(B, egim(M1 - 0.06), R); korkuluk(B, [q(M1 - 0.06, OV + 0.05, ZE), q(M1 - 0.06, LV, ZE)], R); korkuluk(B, [q(M0 + 0.06, R1, ZE), q(M0 + 0.06, LV, ZE)], R);
  for (const u of KOL.slice(1, 3)) { for (const t of [-0.42, 0.42]) korkuluk(B, egim(u + t, 5.95), R); korkuluk(B, [q(u - 0.42, 5.95, a), q(u + 0.42, 5.95, a)], { ...R, adim: 0.84 }); }
}

// sol kanadın önünde iki kollu engelli rampası: taş duvarlı, çelik korkuluklu
function engelliRampa(B, { y, q, ince }) {
  const D = 0.72, A = -15.1, U0 = -17, B0 = -10.8, ust = (u) => D + ((u - A) * (ZE - D)) / (M0 - A), alt = (u) => Math.max(0.01, D * (1 - (u - A) / (B0 - A))), r = '#8d8781';
  cokgen(B, [q(A, 0.02, D), q(M0, 0.02, ZE), q(M0, R1, ZE), q(A, R1, D)], r, UST); cokgen(B, [q(U0, 0.02, D), q(A, 0.02, D), q(A, R2, D), q(U0, R2, D)], r, UST); cokgen(B, [q(A, R1, D), q(B0, R1, 0.01), q(B0, R2, 0.01), q(A, R2, D)], r, UST);
  yuruAlan(B, W, [A - 0.01, 0, M0 + 0.01, R1], (u) => y(ust(u))); yuruAlan(B, W, [U0, 0, A, R2], y(D)); yuruAlan(B, W, [A - 0.01, R1, B0, R2], (u) => y(alt(u)));
  for (const [F, N] of [[yuz(W(A, R1), W(M0, R1)), [[0, D], [M0 - A, ZE]]], [yuz(W(U0, R2), W(B0, R2)), [[0, D], [A - U0, D], [B0 - U0, 0.01]]], [yuz(W(U0, 0), W(U0, R2)), [[0, D], [R2, D]]]]) {
    const yan = (t) => { const k = Math.max(1, N.findIndex((p) => p[0] >= t - 1e-6)), [a, b] = [N[k - 1], N[k]]; return y(a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0])); }; cokgen(B, [F.P(0, y(-0.5), 0), F.P(F.L, y(-0.5), 0), ...N.map(([t, h]) => F.P(t, y(h), 0)).reverse()], ince ? DERZ : TAS, F.n, ince ? TIP.SIVA : TIP.TAS); if (ince) tasOrgu(B, F, 0, F.L, y(-0.12), (t) => yan(t) - 0.02, 0.012); }
  const R = { renk: CELIK, h: 0.88, adim: ince ? 0.95 : 3, bar: ince ? [0.35, 0.6, 0.82, 1] : [1] }; korkuluk(B, [q(A, R1 - 0.06, D), q(M0, R1 - 0.06, ZE)], R); korkuluk(B, [q(U0 + 0.06, 0.1, D), q(U0 + 0.06, R2 - 0.06, D), q(A, R2 - 0.06, D), q(B0, R2 - 0.06, 0.01)], R);
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#8f8b85', ust: '#a5a19a', dh: 0.75, h: 1.75, demir: '#3f4547', adim: ince ? 3.4 : 5, ince: false }; for (const L of [KUZEY, ORTA, GUNEY]) tel(B, L, T); tel(B, [[-1464.2, -1354], G(3.7, 0)], T);
  for (const [K, e] of [[G, 3.7], [G2, 3.6]]) { for (const s of [-e, e]) { const p = K(s, 0), g = B.Y(...p); B.kutu(...p, 0.24, 0.24, g - 0.5, g + 2.05, '#a9a49c', { U: K.U }); B.kutu(...p, 0.31, 0.31, g + 2.05, g + 2.16, '#7d7872', { U: K.U, alt: true }); nokta(B, p, 0.26); const t = Math.sign(s); kanat(B, K(s - t * 0.05, -0.38), K(s + t * 2.9, -0.5), { h: 1.75, demir: '#3d4346' }); } rampa(B, K, [-2.5, 2.5, -2.4, -5.1, -9.6]); } // kanatlar duvara yaslı açık durur
  // açık renk kilit taşı (yeşil şerit açıkta kalır); fotoğraftaki koyu baklavalar sırası
  const ya = (...P2) => B.yama(P2, 0.03, '#aca79f', { adim: ince ? 8 : 18 }); ya([-1511, -1418.6], [-1485, -1421.2], [-1476.8, -1352.5], [-1506, -1348.9]); ya([-1485.2, -1421.2], [-1457.4, -1424.5], [-1457.4, -1391], [-1481.6, -1391]); ya([-1481.7, -1391.2], [-1469, -1391.2], [-1466.9, -1353.9], [-1477, -1352.6]); ya([-1457.6, -1424.5], [-1416, -1424], [-1404.6, -1355.4], [-1457.4, -1355.2]); ya([-1416.2, -1424], [-1397.3, -1415.4], [-1398.1, -1378.7], [-1404.8, -1355.6]);
  if (ince) for (let i = 0; i < 9; i++) { const [x, z] = i < 8 ? W(-6.35 + i * 0.98, 15 - i * 0.6) : W(6.9, 14.7), k = 0.4; B.yama([[x - k, z], [x, z - k], [x + k, z], [x, z + k]], 0.05, '#7f7b76', { adim: 9 }); }
}
const levhalar = () => [{ F: LEV.F, s: LEV.s, y: LEV.y, o: 0.07, px: [1024, 170], isiksiz: true, ciz: (g, w, h) => {
  dolgu(g, '#d9dcdf', 0, 0, w, h); dolgu(g, '#24407c', 5, 5, w - 10, h - 10); g.fillStyle = '#dcdcda'; g.beginPath(); g.arc(98, h / 2, 64, Math.PI / 2, -Math.PI / 2); g.arc(w - 98, h / 2, 64, -Math.PI / 2, Math.PI / 2); g.closePath(); g.fill();
  g.strokeStyle = '#c0888a'; g.lineWidth = 4; for (const r of [54, 38]) { g.beginPath(); g.arc(98, h / 2, r, 0, 7); g.stroke(); } yazi(g, 'AĞRI - MERKEZ', 184, 50, 27, '#55585b', { hiza: 'left', kalin: 600 }); yazi(g, 'MUSTAFA TEKDAL ORTAOKULU', 182, 100, 66, '#2a2d30', { hiza: 'left', en: w - 260 }); } }];
export const tekdalKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_tekdal', [['okul', O, yapi], ['avlu', [-1460, -1388], avlu]], zemin, mobil); return levhaKur(R, 'merkez_tekdal', O, zemin, levhalar(), { mobil, boy: 256 }); };
export const TEKDAL_OLCU = { TABAN, YURU: [[G(0, -3), G(0, -14), W(0.3, 12), W(0.3, 1.2)], [G(0, -14), W(-9.9, 8), W(-9.9, 2.95), W(-15.1, 2.95), W(-16, 2.95), W(-16, 1), W(-15.1, 1), W(-9.3, 1.3), W(-7, 1.35)], [G2(0, -3), G2(0, -14), [-1412, -1390], [-1414, -1417], [-1470, -1419], W(26, 6), W(12, 9)], [W(26, 6), W(31, 2), W(31, -18)]] };
