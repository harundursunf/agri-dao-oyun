// Hüseyin Celal Yardımcı Kurtuluş İlkokulu, Ortaokulu, İHO (Doğubayazıt, İshakpaşa): alt iki katı koyu gri, üstü beyaz, güney ucunda yüksek köşe kulesi olan dört katlı okul (kodla çizim).
//   KURTULUS_YER | kurtulusVeri(sehir): dunyaKur'dan önce | kurtulusBos(x, z) | kurtulusKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun doğu avludan çekilmiş fotoğrafı (iletisim/kurumlar/foto-dogubayazit/ucuncu/kurtulus.jpg); yer, taban ve avlu uydudan (Bing ve Esri, ±2 m); ad Bakanlık listesinden.
// TAHMİN: arka (batı) ve kuzey yüzler, güney ucundaki sundurmanın ölçüsü, kulenin arka yanı, tabelanın yeri (fotoğrafta yazı okunmuyor), bahçe duvarı ve araba kapısının yeri.
import { bolumKur, cerceve, dunya, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, icinde, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, doguMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-4403.8, -3199.2], ACI = 298, W = cerceve(O, ACI), UST = [0, 1, 0]; // u kuzeye (fotoğrafta sağa), v doğu güneydoğuya (avluya)
const G = cerceve([-4397.4, -3157.8], 40.5); // güneydeki araba kapısı, +v caddeye
const GRI = '#545559', BEYAZ = '#c6c2ba', DAM = '#84433a', ALIN = '#4a3531', TAS = '#8a857b', DIREK = '#5c5e62';
const SUB = 1.5, KH = 3.25, ARA = SUB + 2 * KH, SA = SUB + 4 * KH, KULE = SA + 2.9;
// üç giriş: ön (ayaklı, merdivenli), güney uç, kuzey uç
const ON = cerceve(W(-6.7, 10.5), ACI), GUN = cerceve(W(-20.5, 2), ACI + 90), KUZ = cerceve(W(20.5, 0), ACI - 90);
const GIRIS = [[ON, 3.3, 3.5], [GUN, 2.4, 2.6], [KUZ, 1.8, 1.8]];
const TABAN = { ana: dunya(W, [-20.5, -10.5, 20.5, 10.5]), teras0: dunya(ON, [-3.3, 0, 3.3, 3.5]), teras1: dunya(KUZ, [-1.8, 0, 1.8, 1.8]) };
const KAMPUS = [[-4450, -3202.8], G(0, 0), [-4390, -3151.4], [-4381, -3153], [-4374.5, -3163], [-4377.5, -3215], [-4383, -3222], [-4405, -3224.5], [-4426, -3226], [-4440, -3221]];
const YOL = [G(0, 7.3), G(0, -3)];
export const KURTULUS_YER = [{ x: -4410, z: -3192, r: 58 }];
export const kurtulusBos = (x, z) => x > -4460 && x < -4368 && z > -3232 && z < -3145 && icinde(x, z, KAMPUS);
export function kurtulusVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguKurtulus) return 0; const n = yerAc(sehir, 'kurtulus', TABAN, { sil: [W(0, 0)], temiz: [KAMPUS] }); duvarAyikla(sehir, kurtulusBos); duvarKes(sehir, kurtulusBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 5.5, 'servis', { kose: 3 }); sehir.doguKurtulus = true; return n;
}

let LEV = null;
function yapi(B) {
  const zt = B.Y(...W(0, 15)), y = (h) => zt + h, ince = !B.mobil, q = (E, u, v, h) => { const w = E(u, v); return [w[0], y(h), w[1]]; };
  const ring = [[-20.5, 10.5], [20.5, 10.5], [20.5, -10.5], [-20.5, -10.5]].map(([u, v]) => W(u, v));
  const ALT = duvarlar(B, ring, y(SUB), SA - SUB, BEYAZ, { borusuz: true }); // duvar yere kadar iner: tek halka, gri yarı üstüne boyanır
  const iz = { kat: 2, kh: KH, P: 2.35, w: 1.25, h: 1.55, alt: 1, stil: 1 };
  // yüz sırası: 0 ön (+v), 1 kuzey uç, 2 arka, 3 güney uç. Ön yüzde güney yanı sağır (fotoğraf)
  const duzen = (i, L) => (i === 0 ? { n: 14, pay: 7.33 } : { n: i === 2 ? 16 : 7, pay: (L - (i === 2 ? 16 : 7) * 2.35) / 2 });
  ALT.forEach((F, i) => {
    pano(B, F, 0, F.L, y(SUB), y(ARA), GRI, 0.014); parca(B, F, 0, F.L, y(-1), y(SUB), GRI, 0.02); parca(B, F, -0.04, F.L + 0.04, y(-1), y(0.4), TAS, 0.06, TIP.TAS);
    const { n, pay } = duzen(i, F.L);
    izgara(B, F, { ...iz, n, pay, sove: '#e4e5e2', atla: (s, k) => !k && ((i === 0 && s - 20.5 > -10.2 && s - 20.5 < -3.2) || (i === 3 && s > 9.5 && s < 15.5) || (i === 1 && s > 8.5 && s < 12.5)) });
    for (let k = 0; k < 2; k++) for (let j = 0; j < n; j++) tekPencere(B, F, pay + 2.35 * (j + 0.5), y(ARA + 1 + k * KH), 1.25, 1.55, { stil: 1, sove: '#55595e' });
    for (let j = 0; j < 9; j++) { const s = F.L - 2.2 - j * 2.35; if (s < (i === 0 ? 18 : 2) || i === 3) continue; tekPencere(B, F, s, y(0.6), 0.9, 0.55, { sove: '#d8d8d4' }); }
  });
  // gri/beyaz köşe şeritleri
  for (const [u, v] of [[-20.5, 10.5], [20.5, 10.5]]) B.kutu(...W(u, v), 0.14, 0.14, y(SUB), y(SA), '#77787b', { U: W.U, ust: false });
  // ---- güney uçtaki köşe kulesi ve damlar ----
  kirma(B, W, [-20.5, -10.5, 20.5, 10.5], y(SA + 0.24), 0.9, 2.6, DAM, ALIN);
  const K = [[-20.6, 10.6], [-11.5, 10.6], [-11.5, -5], [-20.6, -5]].map(([u, v]) => W(u, v));
  K.forEach((a, i) => { const F = yuz(a, K[(i + 1) % 4]); parca(B, F, 0, F.L, y(SA), y(KULE), BEYAZ, 0.02); const n = i % 2 ? 4 : 2; for (let j = 0; j < n; j++) tekPencere(B, F, (F.L * (j + 0.5)) / n, y(SA + 1.15), 1, 1.2, { sove: '#55595e' }); });
  kirma(B, W, [-20.6, -5, -11.5, 10.6], y(KULE + 0.24), 0.9, 1.8, DAM, ALIN);

  // ---- girişler: sahanlık, ayaklar, üçgen alınlıklı kırmızı dam, kapı ----
  GIRIS.forEach(([E, w, d], i) => {
    const F = yuz(E(-w, 0), E(w, 0)), dip = B.Y(...E(0, d + 2.5)), alcak = i === 1, taban = alcak ? 0.12 : SUB; // güney uçta avlu dar: kapı yerden
    camKapi(B, F, w - 1.3, w + 1.3, y(taban), y(taban + 2.6), { cerceve: '#2a2d31', kanat: 0.85, o: 0.07 });
    if (!alcak) {
      for (const [a, b] of [[E(-w, d), E(-w, 0)], [E(w, 0), E(w, d)]]) { const S = yuz(a, b); parca(B, S, 0, S.L, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...a, ...b, 0.15]); }
      const bas = i === 2 ? 1.2 : 1.7;
      { const S = yuz(E(-w, d), E(w, d)); for (const [s0, s1] of [[0, w - bas], [w + bas, 2 * w]]) if (s1 - s0 > 0.05) { parca(B, S, s0, s1, y(-1), y(SUB), TAS, 0, TIP.TAS); B.engel.push([...S.a.map((v, k) => v + S.d[k] * s0), ...S.a.map((v, k) => v + S.d[k] * s1), 0.12]); } }
      cokgen(B, [q(E, -w, 0, SUB), q(E, w, 0, SUB), q(E, w, d, SUB), q(E, -w, d, SUB)], '#aaa59a', UST, TIP.MERMER); yuruAlan(B, E, [-w, -0.05, w, d + 0.01], y(SUB));
      const m = merdiven(B, E, { u0: -bas, u1: bas, v0: d, ust: y(SUB), alt: dip, bas: 0.32, h: 0.165, renk: ['#a7a39a', '#9c988f'], alin: '#88847c' });
      for (const t of [-1, 1]) { const u0 = t < 0 ? -bas - 0.35 : bas, u1 = u0 + 0.35; prizma(B, E, [[d - 0.02, dip - 0.6], [m.uc + 0.3, dip - 0.6], [m.uc + 0.3, dip + 0.5], [d - 0.02, y(SUB + 0.55)]], u0, u1, TAS, { tip: TIP.TAS, ust: '#cfc9bc' }); B.engel.push([...E((u0 + u1) / 2, d), ...E((u0 + u1) / 2, m.uc + 0.3), 0.18]); }
    }
    const dv = d - 0.3, du = w - 0.22, h0 = SUB + 3, h1 = h0 + 0.55;
    for (const u of [-du, du]) { B.kutu(...E(u, dv), 0.2, 0.2, y(alcak ? -0.3 : SUB), y(h0), DIREK, { U: E.U, ust: false }); B.engel.push([...E(u, dv), ...E(u + 0.01, dv), 0.22]); }
    const a = w + 0.25, v1 = d + 0.15, tepe = h1 + (i ? 0.8 : 1.15);
    for (const S of [yuz(E(-a, v1), E(a, v1)), yuz(E(-a, 0), E(-a, v1)), yuz(E(a, v1), E(a, 0))]) parca(B, S, 0, S.L, y(h0), y(h1), DIREK, 0);
    cokgen(B, [q(E, -a, 0, h0), q(E, a, 0, h0), q(E, a, v1, h0), q(E, -a, v1, h0)], '#b9b6ae', [0, -1, 0]);
    cokgen(B, [q(E, -a, v1, h1), q(E, a, v1, h1), q(E, 0, v1, tepe)], DIREK, [E.V[0], 0, E.V[1]]);
    for (const t of [-1, 1]) { cokgen(B, [q(E, t * (a + 0.2), 0, h1), q(E, t * (a + 0.2), v1 + 0.25, h1), q(E, 0, v1 + 0.25, tepe + 0.1), q(E, 0, 0, tepe + 0.1)], DAM, UST, TIP.SAC); }
    if (!i) LEV = { F: yuz(E(-a, v1), E(a, v1)), y: [y(h0 + 0.02), y(h1 - 0.02)] };
  });
  // ön yüz boyunca güney yanındaki taş rampa duvarı
  { const a = W(-20.3, 14.6), b = W(-10.6, 14.6); B.duvar(a, b, 1.15, 0.35, TAS, { ust: '#cfc9bc' }); B.engel.push([...a, ...b, 0.2]); const c = W(-20.3, 10.6); B.duvar(c, a, 1.15, 0.35, TAS, { ust: '#cfc9bc' }); B.engel.push([...c, ...a, 0.2]); }
}

function avlu(B) {
  const T = { duvar: TAS, ust: '#cfc9bc', dh: 0.8, kal: 0.26, h: 1.8, demir: '#2f3336', adim: 3.4, ince: false };
  tel(B, [G(3.35, 0), ...KAMPUS.slice(2), KAMPUS[0], G(-3.35, 0)], T);
  for (const s of [-3.35, 3.35]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, TAS, { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
  kanat(B, G(3.45, -0.32), G(6.3, -0.45), { h: 1.7 }); kanat(B, G(-6.3, -0.45), G(-3.45, -0.32), { h: 1.7 }); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10]);
  { const p = W(2, 15.2), g = B.Y(...p); B.kutu(...p, 0.5, 0.5, g - 0.2, g + 0.45, '#b8b3a8', { U: W.U }); bayrak(B, p, 7.5, 0.9, 2.9); B.engel.push([...p, p[0] + 0.01, p[1], 0.6]); }
  for (const u of [-11.2, 6.5]) { const p = W(u, 11.4), g = B.Y(...p); B.boru([p[0], g, p[1]], [p[0], g + 0.9, p[1]], 0.25, '#2d4a3c', { m: B.mobil ? 5 : 8 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
}

const levhalar = () => [
  { F: LEV.F, s: [0.6, LEV.F.L - 0.6], y: LEV.y, o: 0.04, px: [1024, 80], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#e6e7e3', 0, 0, w, h); yazi(g, 'HÜSEYİN CELAL YARDIMCI KURTULUŞ OKULU', w / 2, h / 2, 52, '#1c2a44', { en: w - 40 }); } },
];
export const kurtulusKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('dogu_kurtulus', [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_kurtulus', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const KURTULUS_OLCU = { TABAN, YURU: [[G(0, 6), G(0, -8), W(-6.7, 26), W(-6.7, 11.5)], [W(-6.7, 24), W(-24, 18), W(-26, 6), GUN(0, 4), GUN(0, 1)]] };
