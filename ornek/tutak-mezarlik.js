// Tutak mezarlığı: yola açılan kemerli kapı yapısı, yol boyundaki taş duvar, lamba. Kodla çizim.
//   MEZAR_YER | mezarlikVeri(sehir): dunyaKur'dan önce | mezarlikBos(x, z) | mezarlikKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Mezar taşlarını oyunun kendi mezarlik.js'i çizer (sehir.mezarliklar), arka duvarları bahce-duvar.js (sehir.mahalleDuvar); buradaki veri yalnız yerlerini verir.
// Yer: sınır, patika, kapının damı ve güneydeki tek tek mezarlar uydudan (2023-04-19). Kapının ve duvarın görünüşü, kuzey yarının sıklığı Harun'un videosundan (v4 82–94 sn).
// Tahmin: kapının yüksekliği (~4,3 m; gölge ve videodaki en-boy oranıyla), taşların tek tek yeri (sık bölümde sıra sıra dizilir), güneydeki eski küçük taşlar.
import { bolumKur, sirala, uz, ara, cift, cerceve, dunya, icinde, bir, yuzler, serit, yerAc, tutakMi, duvarAyikla, SOGUK } from './tutak-ortak.js';

const UST = [0, 1, 0], ALT = [0, -1, 0], MAVI = '#d2e8e8', TAS = '#cfc7b6', KAPAK = '#e2dccd';
const KW = cerceve([-567.6, -452.2], -22.3), KR = [-5.6, -3.35, 5.6, 3.35], KH = 4.3; // kapı: uzun yanı yoldan mezarlığa uzanır; +u yola, +v güneye
const TABAN = { kapi: dunya(KW, KR) };
const YOL_DUVAR = [[[-633, -565], [-623.1, -555.8], [-604.2, -534.7], [-593.1, -521.3], [-581.4, -505.8], [-572, -488], [-566.8, -474]], [[-559.2, -449.6], [-554.4, -437.5], [-546.3, -415], [-537.5, -392.5], [-528.8, -385], [-487, -346]]]; // arada kapı ve patikanın ağzı
const ARKA = [[-651.4, -568, -652.8, -472, -652.6, -457, -651.9, -445, -650.3, -424], [-649.6, -421.6, -669, -405.4, -678.4, -385, -672, -372.8, -662, -357, -652, -347.2], [-641, -346.3, -612, -342.3, -600, -340.6, -564.4, -332.8, -533, -330.6, -500, -333]];
const KUZEY = [[-647, -556.5], [-633.6, -557.6], [-624.6, -549.5], [-611.2, -537.6], [-600.6, -525], [-593.6, -510.8], [-583.6, -499.6], [-578.8, -484.5], [-576.6, -470.8], [-593.3, -462.2], [-604.6, -455], [-620.4, -443.2], [-635, -432.4], [-642, -434], [-646, -439], [-648, -450]];
const HEPSI = [[-652, -566], [-634, -563.5], [-623.9, -554.8], [-605, -533.9], [-594, -520.6], [-582.4, -505.1], [-573, -487.5], [-565.6, -467], [-561, -450], [-555.6, -437], [-547.4, -414.4], [-538.4, -391.8], [-529.6, -384], [-488, -345], [-500, -334.5], [-564, -334.5], [-612, -344], [-650, -348], [-676.5, -385], [-667.8, -404.4], [-651, -421]];
const CIFTLER = [[-633.1, -421, 1], [-629.4, -421.9, 1], [-605, -421.6, 1], [-612.3, -418.8, 1], [-615.4, -411.5, 1], [-596.6, -429, 1], [-611.5, -437.5, 1], [-650, -395.4, 1], [-579.4, -398.4, 2], [-575.4, -396.6, 3], [-553.8, -392.9, 1], [-605.6, -372, 3], [-637.8, -368.4, 1], [-646.9, -364.4, 1], [-581.3, -350.3, 1], [-569, -358, 2], [-613.4, -379.8, 1], [-547.9, -379.4, 1], [-661.5, -386, 2], [-593.8, -448.5, 2]]; // güney yarıda uyduda seçilen çerçeveli mezarlar: x, z, yan yana sayısı
const YOL_AGZI = [[-576, -472], [-566, -474], [-558, -455], [-561, -449], [-576, -444], [-578, -462]]; // kapının çevresi ve patikanın yola açıldığı düzlük
const LAMBA = [-567.7, -475.4];
export const MEZAR_YER = [{ x: -590, z: -445, r: 145 }];
const kapida = (x, z, pay = 0) => { const dx = x - KW(0, 0)[0], dz = z - KW(0, 0)[1], u = dx * KW.U[0] + dz * KW.U[1], v = dx * KW.V[0] + dz * KW.V[1]; return Math.abs(u) < KR[2] + pay && Math.abs(v) < KR[3] + pay; };
export const mezarlikBos = (x, z) => kapida(x, z, 1.2) || (x > -582 && x < -550 && z > -480 && z < -440 && icinde(x, z, YOL_AGZI));
const E = [Math.sin((104 * Math.PI) / 180), -Math.cos((104 * Math.PI) / 180)]; // mezarın boyu (mezarlik.js ile aynı yön)
const kutu = (x, z, u, v0, v1) => [[-u, v0], [u, v0], [u, v1], [-u, v1]].flatMap(([a, b]) => [bir(x + a * E[0] - b * E[1]), bir(z + a * E[1] + b * E[0])]);

export function mezarlikVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!tutakMi(sehir) || sehir.tutakMezarlik) return 0; const n = yerAc(sehir, 'mezarlik', TABAN);
  // duvarın batısındaki asfalt kırmızı çatılı evde biter; duvarın içinden dönen iki ucu kesilir
  const pt = sehir.yollar.find((y) => y.s === 'servis' && cift(y.p).some((q) => uz(q, [-653.2, -549]) < 2)); if (pt) pt.p = cift(pt.p).filter(([x, z]) => x < -652.5 && z < -460 && z > -549.5).flat().map(bir);
  const ic = (x, z) => icinde(x, z, HEPSI), yol = sehir.yollar.filter((y) => !y.k && cift(y.p).some((q) => ic(...q))).map((y) => ({ g: y.g, p: y.p }));
  const bolum = [{ tur: 'eski', p: KUZEY.flat() }, ...CIFTLER.map(([x, z, k]) => ({ tur: 'yeni', p: kutu(x, z, 1.9, -1.55, 1.5 * (k - 1) + 0.15) }))];
  for (let i = 1, k = 0; i < 900 && k < 90; i++) { const h = (b) => { let f = 1, r = 0; for (let j = i; j; j = Math.floor(j / b)) { f /= b; r += f * (j % b); } return r; }, x = -672 + 170 * h(2), z = -455 + 118 * h(3), d = Math.abs((x + 587.4) * 0.587 + (z + 461.4) * 0.81); if (!ic(x, z) || icinde(x, z, KUZEY) || d > 12 + 60 * h(5) ** 2) continue; k++; bolum.push({ tur: 'eski', p: kutu(x, z, 2.2, -1.7, 0.2) }); } // güneyde patikadan uzaklaştıkça seyrelen eski taşlar
  (sehir.mezarliklar ??= []).push({ kapi: [], yapi: [], yol, bos: [YOL_AGZI.flat(), dunya(KW, [-8, -5.5, 8, 5.5]).flat()], bolum });
  duvarAyikla(sehir, mezarlikBos); const yakin = (x, z) => ic(x, z) || [...ARKA.map(cift), ...YOL_DUVAR].some((L) => L.some((b, i) => { if (!i) return false; const a = L[i - 1], l = uz(a, b), t = Math.min(1, Math.max(0, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / (l * l))); return Math.hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - z) < 2.6; }));
  sehir.mahalleDuvar = (sehir.mahalleDuvar ?? []).filter((w) => { const L = cift(w.p ?? w); return L.filter((q) => yakin(...q)).length * 2 <= L.length; }); for (const p of ARKA) sehir.mahalleDuvar.push({ p, tur: ['#b7ad9a', '#c9c0ad', 1.15] });
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !icinde(x, z, KUZEY)); sehir.tutakMezarlik = true; return n;
}

// kemerli yüz: F yüzünde n göz; ayak genişliği a, kemer başlangıcı h1, tepesi h2. İç yüzü ve kemerin altı da çizilir
function kemerli(B, F, n, y0, alt, a, h1, h2) {
  const K = 0.42, m = B.mobil ? 6 : 14, w = F.L / n, N = F.n, I = N.map((v) => -v), D = [F.d[0], 0, F.d[1]], gece = [SOGUK, 0.05];
  for (let g = 0; g < n; g++) {
    const s0 = g * w + (g ? a / 2 : a), s1 = (g + 1) * w - (g < n - 1 ? a / 2 : a), o = (s0 + s1) / 2, r = (s1 - s0) / 2, y = (s) => y0 + h1 + (h2 - h1) * Math.sqrt(Math.max(0, 1 - ((s - o) / r) ** 2)), S = sirala(m + 1, (i) => o - r * Math.cos((i / m) * Math.PI));
    for (const [d, nn] of [[0, N], [-K, I]]) {
      if (!g) B.A.cok([F.P(0, alt, d), F.P(s0, alt, d), F.P(s0, y0 + KH, d), F.P(0, y0 + KH, d)], MAVI, nn, { gece }); const s2 = g < n - 1 ? s1 + a : F.L; B.A.cok([F.P(s1, alt, d), F.P(s2, alt, d), F.P(s2, y0 + KH, d), F.P(s1, y0 + KH, d)], MAVI, nn, { gece });
      for (let i = 0; i < m; i++) B.A.cok([F.P(S[i], y(S[i]), d), F.P(S[i + 1], y(S[i + 1]), d), F.P(S[i + 1], y0 + KH, d), F.P(S[i], y0 + KH, d)], MAVI, nn, { gece });
    }
    for (const [s, e] of [[s0, 1], [s1, -1]]) B.A.cok([F.P(s, alt, 0), F.P(s, alt, -K), F.P(s, y0 + h1, -K), F.P(s, y0 + h1, 0)], '#aed0d3', D.map((v) => v * e));
    for (let i = 0; i < m; i++) { const q = (S[i] + S[i + 1]) / 2 - o, t = [-(q / r) * F.d[0], -Math.sqrt(1 - (q / r) ** 2), -(q / r) * F.d[1]]; B.A.cok([F.P(S[i], y(S[i]), 0), F.P(S[i + 1], y(S[i + 1]), 0), F.P(S[i + 1], y(S[i + 1]), -K), F.P(S[i], y(S[i]), -K)], '#aed0d3', t); }
    const e = (p, q) => { const A = F.P(p, 0, -K / 2), C = F.P(q, 0, -K / 2); B.engel.push([A[0], A[2], C[0], C[2], K / 2]); }; if (!g) e(0, s0); e(s1, g < n - 1 ? s1 + a : F.L);
  }
}
function kapiCiz(B) {
  const P = TABAN.kapi, U = KW.U, [ox, oz] = KW(0, 0), T = P.flatMap((q, i) => [B.Y(...q), B.Y(...ara(q, P[(i + 1) % 4], 0.5))]), y0 = Math.max(...T) + 0.05, alt = Math.min(...T) - 0.7;
  yuzler(P).forEach((F, i) => (F.L > 8 ? kemerli(B, F, 3, y0, alt, 0.55, 2, 3.2) : kemerli(B, F, 1, y0, alt, 1.05, 2, 3.45)));
  serit(B, [KW(-5.5, 0), KW(5.5, 0)], 6.2, '#b3ada0', 0.05); B.kutu(ox, oz, 5.75, 3.5, y0 + KH - 0.32, y0 + KH, '#d3e9ea', { U, alt: true, ustRenk: '#8d7f70' });
  yuzler(dunya(KW, [-5.75, -3.5, 5.75, 3.5])).forEach((F) => { const y = y0 + KH; B.A.cok([F.P(0, y), F.P(F.L, y), F.P(F.L, y + 0.16), F.P(0, y + 0.16)], '#d3e9ea', F.n); B.A.cok([F.P(0.2, y, -0.2), F.P(F.L - 0.2, y, -0.2), F.P(F.L - 0.2, y + 0.16, -0.2), F.P(0.2, y + 0.16, -0.2)], '#b9cfd0', F.n.map((v) => -v)); B.A.cok([F.P(0, y + 0.16), F.P(F.L, y + 0.16), F.P(F.L - 0.2, y + 0.16, -0.2), F.P(0.2, y + 0.16, -0.2)], '#e3f0f0', UST); });
}
function duvarCiz(B) {
  for (const L of YOL_DUVAR) for (let i = 1; i < L.length; i++) { B.duvar(L[i - 1], L[i], 0.95, 0.42, TAS, { ust: KAPAK, adim: B.mobil ? 14 : 5 }); if (B.mobil) continue; // kapak taşı duvardan biraz taşar
    const [a, b] = [L[i - 1], L[i]], l = uz(a, b), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], m = Math.max(1, Math.round(l / 5)); for (let k = 0; k < m; k++) { const p = ara(a, b, k / m), q = ara(a, b, (k + 1) / m), g = (w, s, h) => [w[0] + n[0] * s, B.Y(...w) + h, w[1] + n[1] * s]; for (const s of [-1, 1]) { B.A.cok([g(p, 0.28 * s, 0.9), g(q, 0.28 * s, 0.9), g(q, 0.28 * s, 1.03), g(p, 0.28 * s, 1.03)], KAPAK, [n[0] * s, 0, n[1] * s]); B.A.cok([g(p, 0.2 * s, 0.9), g(q, 0.2 * s, 0.9), g(q, 0.28 * s, 0.9), g(p, 0.28 * s, 0.9)], '#8f887a', ALT); } B.A.cok([g(p, -0.28, 1.03), g(q, -0.28, 1.03), g(q, 0.28, 1.03), g(p, 0.28, 1.03)], KAPAK, UST); } }
  const [x, z] = LAMBA, y = B.Y(x, z); B.boru([x, y - 0.5, z], [x, y + 5.4, z], 0.07, '#d9dcdc', { r2: 0.045, m: B.mobil ? 4 : 8, G: B.M }); B.kutu(x, z, 0.2, 0.2, y + 5.35, y + 5.72, '#f4f6f4', { alt: true, gece: [SOGUK, 0.95] }); B.kutu(x, z, 0.26, 0.26, y + 5.72, y + 5.78, '#c9cecf'); B.engel.push([x, z, x + 0.01, z, 0.12]); B.lamba.push([x, y + 5.3, z]);
}
export const mezarlikKur = (zemin, { mobil = false } = {}) => bolumKur('tutak_mezarlik', [['kapi', [-567, -452], kapiCiz], ['duvar', [-570, -450], duvarCiz]], zemin, mobil);
export const MEZAR_OLCU = { KW, KR, YOL_DUVAR, YURU: [[KW(9, 0), KW(-9, 0), [-583, -463], [-600, -453.7]], [[-560.5, -471.5], [-575, -466], [-600, -453.7]]] };
