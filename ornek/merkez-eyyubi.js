// Selahaddin Eyyubi Ortaokulu (Ağrı Merkez): U biçimli, krem ve kiremit kırmızısı dört katlı yapı; taş kaplı yarım bodrum, ana cephede on pencere ve aralarında kırmızı şeritler, altı kırmızı sütunlu giriş sundurması, taş duvarlı teras ve geniş merdiven, batı kolda camlı cumba, doğuda yükselen kırmızı kule (kodla çizim).
//   EYYUBI_YER | eyyubiVeri(sehir): dunyaKur'dan önce | eyyubiBos(x, z) | eyyubiKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun sitesindeki 2020-11 tarihli fotoğraf (iletisim/kurumlar/foto-merkez/okul2/eyyubi-1.jpg; agriselahaddineyyubiortaokulu.meb.k12.tr). Kamera fotoğraftan çözüldü; yer, arka plan, çatı, duvar ve kapı uydudan (Bing 19, ±1 m).
// TAHMİN: kuzey, batı ve doğu yüzlerin pencereleri (ön yüzün düzeni), arka girişler çizilmedi; giriş kapısının yeri ve biçimi (sundurma altı fotoğrafta karanlık); sağ merdiven yanağının yeri ve doğusundaki taş parapet; kırmızı kutunun yeri (±0,7 m); kule penceresinin en alttaki sırası; kapı kanatları ve avlu duvarının biçimi.
//   Tabela yok: fotoğrafta okunan bir yazı yok. Kaide boş (büst çizilmez).
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, kirma, camKapi, parca, cokgen, tekPencere, bayrak, TIP, yerAc, duvarAyikla, ras, tohumla } from './tutak-ortak.js';
import { merdiven, yuruAlan, korkuluk, tel, kanat, rampa, kulube, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';
import { delikliYuz } from './merkez-ertugrul.js';

const O = [-3688.0, -51.5], W = cerceve(O, -2.4), G = cerceve([-3708, -97.2], 180), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u doğuya, v güneye (avluya); G: kuzeydeki araba kapısı, +v dışarıya
const KREM = '#e8d5ae', KIZIL = '#934130', SERIT = '#964a37', SUND = '#9d4833', DAM = '#94504a', ALIN = '#5a2a28', TAS = '#857764', DERZ = '#a89d88', BASA = '#958975', CER = '#e8eae9';
const KAT = 3.267, S0 = 2.555, PW = 1.59, PH = 1.617, H = 14.5, TE = 1.5;
// dış çizgi (u, v) ve o noktadan başlayan yüzün türü
const PL = [[-17.9, 3.46, 'bkol'], [-9.98, 3.46, 'cyan'], [-9.98, 4.34, 'cumba'], [-6.22, 4.34, 'ic'], [-6.22, -2.1, 'bag'], [0, -2.1, 'donus'], [0, 0, 'ana'], [26.65, 0, 'basamak'], [26.65, -2, 'kule'], [32.48, -2, 'dbati'], [32.48, 12, 'dcumba'], [36.9, 12, 'duz'], [36.9, 11.05, 'dis'], [43.2, 11.05, 'dis'], [43.2, -21.4, 'dis'], [38.3, -21.4, 'duz'], [38.3, -23.07, 'dis'], [32.48, -23.07, 'duz'], [32.48, -18, 'dis'], [26.65, -18, 'duz'], [26.65, -20.2, 'dis'], [0, -20.2, 'duz'], [0, -18, 'dis'], [-6.22, -18, 'duz'], [-6.22, -22.3, 'dis'], [-12, -22.3, 'duz'], [-12, -20.9, 'dis'], [-17.9, -20.9, 'dis']];
const TERAS = [[7.9, 0], [7.9, 3.36], [12.9, 3.36], [12.9, 4.4], [22, 4.4], [22, 3.36], [25.5, 3.36], [25.5, 0]];
const KUL = [-3716.7, -95, -3711.4, -89], K0 = cerceve([0, 0], 0);
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: TERAS.map(([u, v]) => W(u, v)), kulube: dunya(K0, KUL) };
const KAMPUS = [[-3718, -97], [-3623.7, -98.6], [-3620, -93.9], [-3641, -2.2], [-3646.4, 2], [-3742.6, -34]];
const YOL = [[-3708, -109.6], [-3708, -103], G(0, 0), G(0, -2.6)];
const AGAC = [[-3692, -81.5, 2, 1.8], [-3685.7, -81.5, 2, 1.7], [-3680, -81.5, 2, 1.9], [-3712.7, -53, 2, 2.4]];
export const EYYUBI_YER = [{ x: -3681, z: -50, r: 66 }];
export const eyyubiBos = (x, z) => x > -3745 && x < -3618 && z > -100 && z < 4 && icinde(x, z, KAMPUS);
export function eyyubiVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezEyyubi) return 0; const n = yerAc(sehir, 'eyyubi', TABAN); duvarAyikla(sehir, eyyubiBos); duvarKes(sehir, eyyubiBos, 0.8);
  const tas = [[[-3711.2, -97], [-3636, -98.2], [-3636, -86], [-3711.2, -85.8]], [[-3713.2, -86], [-3699.8, -86], [-3699.8, -44.8], [-3713.2, -44.8]], [[-3640.2, -86.2], [-3636.8, -86.2], [-3636.8, -42], [-3640.2, -42]], [[-3704.5, -53], [-3636.8, -55], [-3643.5, -21], [-3704.5, -21]]];
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, ...tas.map((p) => ({ p: yuvarla(p), t: 'otopark' }))); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5, 'servis', { kose: 1.4 }); sehir.merkezEyyubi = true; return n;
}

const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);
// taş örgü (merkez-soma.js'teki düzen): derz rengi zemin üstüne tek tek altıgen taşlar
function tasKapla(B, F, s0, s1, y0, y1, o = 0.03, a = 0.82, b = 0.54) {
  parca(B, F, s0, s1, y0, y1, B.mobil ? TAS : DERZ, o, B.mobil ? TIP.TAS : TIP.SIVA); if (B.mobil) return;
  const z = y0 + 0.4, V = (i, j) => [s0 + i * a * 0.5 + (ras() - 0.5) * 0.2, z + j * b + (((i + j) & 1) ? 0 : 0.13) + (ras() - 0.5) * 0.13], kis = ([s, h]) => [Math.max(s0, Math.min(s1, s)), Math.max(z, Math.min(y1 - 0.03, h))];
  for (let j = 0; z + j * b < y1; j++) for (let i = (j & 1) - 2; s0 + i * a * 0.5 < s1; i += 2) {
    const N = [V(i, j), V(i + 1, j), V(i + 2, j), V(i + 2, j + 1), V(i + 1, j + 1), V(i, j + 1)].map(kis), m = N.reduce((t, p) => [t[0] + p[0] / 6, t[1] + p[1] / 6], [0, 0]), en = Math.max(...N.map((p) => p[0])) - Math.min(...N.map((p) => p[0])), boy = Math.max(...N.map((p) => p[1])) - Math.min(...N.map((p) => p[1])); if (en < 0.1 || boy < 0.1) continue;
    cokgen(B, N.map(([s, h]) => F.P(m[0] + (s - m[0]) * 0.91, m[1] + (h - m[1]) * 0.9, o + 0.012)), ['#83705c', '#937d66', '#736557', '#8e705a'][Math.floor(ras() * 3.99)], F.n);
  }
}
// eşit aralıklı pencere ortaları
const aks = (L, ara = 2.6) => { const n = Math.floor((L - 0.4) / ara); return Array.from({ length: n }, (_, i) => L / 2 + (i - (n - 1) / 2) * ara); };

function yapi(B) {
  tohumla(4127);
  const zt = B.Y(...W(0, 1)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, ince = !B.mobil, Y = yuzler(TABAN.ana);
  const sira = (S, w = PW, kat = [0, 1, 2, 3]) => S.length ? kat.map((k) => ({ y: y(S0 + k * KAT), h: PH, w, S })) : [];
  const govde = (F, SIRA, renk = KREM, ek = {}) => delikliYuz(B, F, { alt: y(1.2), ust: y(H), renk, SIRA, der: 0.3, esik: CER, cerceve: CER, vas: 0.3, ...ek });
  const serit = (F, s, o = 0.015) => parca(B, F, s - 0.19, s + 0.19, y(1.2), y(H), SERIT, o);
  const bodrum = (F, s) => { parca(B, F, s - 0.62, s + 0.62, y(0.34), y(0.98), CER, 0.055); tekPencere(B, F, s, y(0.4), 1.12, 0.52, { stil: 1, cerceve: CER, o: 0.07, sadeCam: true }); };
  Y.forEach((F, i) => {
    const tur = PL[i][2]; B.engel.push([...F.a, ...F.b, 0.15]);
    if (tur !== 'cumba') { const taslı = !['ic', 'duz'].includes(tur) && !(tur === 'dis' && PL[i][1] < -17); if (taslı) tasKapla(B, F, 0, F.L, y(-0.8), y(1.2), 0.03); else parca(B, F, 0, F.L, y(-0.8), y(1.2), TAS, 0.03, TIP.TAS); }
    if (tur === 'ana') { // on pencere sütunu; sundurmanın altında kapı
      const S = Array.from({ length: 10 }, (_, k) => 1.6 + 2.6 * k), kapi = 17.4, alt = { y: y(S0), h: PH, w: PW, S: S.filter((s) => Math.abs(s - kapi) > 2) };
      govde(F, [alt, ...sira(S, PW, [1, 2, 3])]); for (let k = 0; k <= 10; k++) serit(F, 0.3 + 2.6 * k); for (const s of S.slice(0, 3)) bodrum(F, s);
      parca(B, F, 7.9, 24.25, y(TE), y(2.55), SUND, 0.03);
      parca(B, F, kapi - 1.35, kapi + 1.35, y(TE), y(4.15), '#33211c', 0.04, TIP.PVC); camKapi(B, F, kapi - 1.2, kapi + 1.2, y(TE + 0.02), y(4), { cerceve: '#5d5650', kanat: 0.6, o: 0.06 });
    } else if (tur === 'bag') { govde(F, [0, 1, 2, 3].map((k) => ({ y: y(0.96 + k * KAT + (k ? 0 : 0.34)), h: 1.55, w: 0.5, S: [F.L - 1.5] })), KIZIL, { vas: 0 });
    } else if (tur === 'donus') govde(F, [], KIZIL);
    else if (tur === 'basamak') parca(B, F, 0, F.L, y(1.2), y(17.75), KIZIL, 0);
    else if (tur === 'kule') { govde(F, [4.23, 7.5, 10.78].map((h) => ({ y: y(h), h: 1.55, w: 0.5, S: [31 - 26.65] })), KIZIL, { ust: y(17.75), vas: 0 }); }
    else if (tur === 'dbati') { // s = v + 2: güneyde krem, kuzey ucu kırmızı
      const S = [1.565, 4.175, 6.775, 9.375].map((v) => v + 2); govde(F, sira([0.96], 0.5).map((r) => ({ ...r, h: 1.55 })), KIZIL, { s1: 2.04, vas: 0 }); govde(F, sira(S), KREM, { s0: 2.04 });
      for (const v of [0.25, 3, 5.68, 8.28, 10.88]) { const s = v + 2; parca(B, F, s - 0.205, s + 0.205, y(1.2), y(H), KREM, 0.45); for (const [c, d] of [[s - 0.205, -1], [s + 0.205, 1]]) cokgen(B, [F.P(c, y(1.2), 0), F.P(c, y(1.2), 0.45), F.P(c, y(H), 0.45), F.P(c, y(H), 0)], '#cbb996', [F.d[0] * d, 0, F.d[1] * d]); cokgen(B, [F.P(s - 0.205, y(1.2), 0.45), F.P(s + 0.205, y(1.2), 0.45), F.P(s + 0.205, y(1.2), 0), F.P(s - 0.205, y(1.2), 0)], TAS, UST); }
    } else if (tur === 'dcumba') { govde(F, sira([1.2, 3.2]), KIZIL); }
    else if (tur === 'cumba' || tur === 'cyan') { // krem parapet kutuları arasında kesintisiz cam
      const n = tur === 'cumba' ? 5 : 1, w = F.L - 0.24; let a = y(-0.8);
      for (let k = 0; k < 4; k++) { const s = y(2.454 + k * KAT), l = y(4.095 + k * KAT); parca(B, F, 0, F.L, a, s, KREM, 0.04); parca(B, F, 0, 0.12, s, l, KREM, 0); parca(B, F, F.L - 0.12, F.L, s, l, KREM, 0);
        if (ince) { cokgen(B, [F.P(0.12, s, 0.04), F.P(F.L - 0.12, s, 0.04), F.P(F.L - 0.12, s, -0.3), F.P(0.12, s, -0.3)], CER, UST); cokgen(B, [F.P(0, l, 0.04), F.P(F.L, l, 0.04), F.P(F.L, l, -0.3), F.P(0, l, -0.3)], '#b9ab8d', ALT); }
        if (ince) for (let j = 0; j < n; j++) { const m = 0.12 + (w * (j + 0.5)) / n; tekPencere(B, F, m, s, 0.7, PH * 0.7, { stil: 1, cerceve: CER, o: -0.28, sadeCam: true }); tekPencere(B, F, m, s + PH * 0.7, 0.7, PH * 0.3, { stil: 3, cerceve: CER, o: -0.28, sadeCam: true }); }
        else tekPencere(B, F, F.L / 2, s, w, l - s, { stil: 1, cerceve: CER, o: 0.02, sadeCam: true }); a = l; }
      parca(B, F, 0, F.L, a, y(H), KREM, 0.04); parca(B, F, 0, F.L, y(-0.8), y(1.2), TAS, 0.06, TIP.TAS);
    } else govde(F, sira(aks(F.L, F.L > 25 ? 2.66 : 2.7)));
  });
  for (const [u, v] of [[-9.84, 4.2], [-9.84, 3.55], [-6.36, 4.2]]) B.kutu(...W(u, v), 0.13, 0.13, y(1.2), y(H), KREM, { U: W.U }); // cumba köşe dikmeleri
  // kulenin ana çatıdan yükselen yüzleri
  for (const [a, b] of [[[26.65, -13.7], [26.65, -2]], [[32.48, -2], [32.48, -13.7]], [[32.48, -13.7], [26.65, -13.7]]]) { const F = yuz(W(...a), W(...b)); parca(B, F, 0, F.L, y(H), y(17.75), KIZIL, 0); }
  kirma(B, W, [26.65, -13.7, 32.48, -2], y(17.99), 0.5, 1, DAM, ALIN, '#c9b896');

  // ana gövde ve batı bağın beşik çatısı (mahya u boyunca), doğu bağın eğik örtüsü
  const vm = -10.1, besik = (u0, u1, v0, v1) => { const vo = (v0 + v1) / 2, t = 14.74, m = t + ((v1 - v0) / 2 + 0.76) * 0.288;
    for (const [v, s] of [[v1 + 0.76, 1], [v0 - 0.76, -1]]) { cokgen(B, [q(u0, v, t), q(u1, v, t), q(u1, vo, m), q(u0, vo, m)], DAM, UST, TIP.SAC); cokgen(B, [q(u0, v, H), q(u1, v, H), q(u1, v - s * 0.76, H), q(u0, v - s * 0.76, H)], '#c9b896', ALT); const F = s > 0 ? yuz(W(u0, v), W(u1, v)) : yuz(W(u1, v), W(u0, v)); parca(B, F, 0, F.L, y(H), y(t + 0.02), ALIN, 0, TIP.METAL); }
    return m; };
  besik(0, 26.65, -20.2, 0); besik(-6.3, 0, -18, -2.1);
  cokgen(B, [q(26.65, -13.7, 16), q(32.48, -13.7, 16), q(32.48, -18.6, 14.7), q(26.65, -18.6, 14.7)], DAM, UST, TIP.SAC); { const F = yuz(W(32.48, -18.6), W(26.65, -18.6)); parca(B, F, 0, F.L, y(H), y(14.72), ALIN, 0, TIP.METAL); }
  // batı kalkan duvarı: kaba gri sıva, açık harpuşta, ön ucunda kırmızı şerit
  const KN = [[0.87, 14.3], [0.87, 15.1], [vm, 18.25], [-21.07, 15.1], [-21.07, 14.3]];
  for (const [u, s] of [[0, -1], [0.33, 1]]) cokgen(B, KN.map(([v, h]) => q(u, v, h)), '#8d877b', [W.U[0] * s, 0, W.U[1] * s]);
  for (let i = 0; i < 4; i++) { const [a, ha] = KN[i], [b, hb] = KN[i + 1]; cokgen(B, [q(0, a, ha), q(0.33, a, ha), q(0.33, b, hb), q(0, b, hb)], i === 1 || i === 2 ? '#d3c7ae' : '#8d877b', i ? UST : [W.V[0], 0, W.V[1]]); }
  cokgen(B, [q(-0.012, 0.87, 14.3), q(-0.012, 0.45, 14.3), q(-0.012, 0.45, 15.22), q(-0.012, 0.87, 15.1)], KIZIL, [-W.U[0], 0, -W.U[1]]);
  // kolların kırma çatıları ve bacalar
  kirma(B, W, [-17.9, -20.9, -6.22, 3.75], y(14.74), 0.76, 1.9, DAM, ALIN, '#c9b896'); kirma(B, W, [32.48, -21.4, 43.2, 11.45], y(14.76), 0.76, 1.76, DAM, ALIN, '#c9b896');
  for (const [u, v, a, b] of [[36.4, 2.8, 0.35, 0.65], [-4.3, -16.4, 0.35, 0.4], [29.2, -16, 0.35, 0.4]]) { B.kutu(...W(u, v), a, b, y(14.8), y(17.36), '#8a4b39', { U: W.U }); B.kutu(...W(u, v), a * 0.6, b * 0.6, y(17.36), y(17.72), '#24211f', { U: W.U }); B.kutu(...W(u, v), a + 0.1, b + 0.1, y(17.72), y(18.05), '#24211f', { U: W.U, alt: true }); }
  giris(B, { y, q, ince, zt });
  // doğu kola yaslı kırmızı kutu, güneyi karanlık açıklık
  B.kutu(...W(31.75, 2), 0.73, 0.96, y(-0.5), y(4.65), SUND, { U: W.U }); { const F = yuz(W(31.02, 2.96), W(32.48, 2.96)); parca(B, F, 0.22, 1.24, y(-0.1), y(2.3), '#241a17', 0.012, TIP.PVC); } B.engel.push([...W(31.75, 1.4), ...W(31.75, 2.5), 0.8]);
  // batı cumbada projektörler
  if (ince) for (const [u, h] of [[-8.9, 5.45], [-7.3, 5.6]]) B.kutu(...W(u, 4.5), 0.22, 0.1, y(h), y(h + 0.24), '#3c3c3c', { U: W.U, alt: true });
  // bayrak direkleri ve boş kaide
  for (const [u, v] of [[2.8, 5.3], [8.3, 5.4]]) { bayrak(B, W(u, v), 9.4, 0.7, 0.25); nokta(B, W(u, v), 0.72); }
  B.kutu(...W(5, 6.5), 0.85, 0.85, y(-0.5), y(0.02), '#bda984', { U: W.U }); B.kutu(...W(5, 6.5), 0.62, 0.62, y(0), y(0.2), '#c9b48d', { U: W.U }); B.kutu(...W(5, 6.5), 0.32, 0.32, y(0.2), y(1.55), '#cdb289', { U: W.U }); B.kutu(...W(5, 6.5), 0.38, 0.38, y(1.55), y(1.66), '#b79d76', { U: W.U }); nokta(B, W(5, 6.5), 0.8);
}

// sundurma, altı kırmızı sütun, taş duvarlı teras, merdiven
function giris(B, { y, q, ince, zt }) {
  cokgen(B, TERAS.map(([u, v]) => q(u, v, TE)), '#8f846f', UST, TIP.PVC); yuruAlan(B, W, [7.9, -0.1, 25.5, 3.4], y(TE)); yuruAlan(B, W, [13.95, 3.3, 21.75, 4.45], y(TE));
  const duvar = (a, b, h = 2.2, ray = true) => { const F = yuz(W(...a), W(...b)); tasKapla(B, F, 0, F.L, y(-0.8), y(h), 0); const I = yuz(W(...b), W(...a)); parca(B, I, 0, I.L, y(TE), y(h), '#8d8270', 0.26); cokgen(B, [F.P(0, y(h), 0.04), F.P(F.L, y(h), 0.04), F.P(F.L, y(h), -0.26), F.P(0, y(h), -0.26)], '#b4a890', UST); B.engel.push([...F.a, ...F.b, 0.14]); if (ray) korkuluk(B, [F.P(0, y(h), -0.13), F.P(F.L, y(h), -0.13)], { h: 0.55, adim: 1.6, bar: [1], engel: false }); };
  duvar([7.9, 0], [7.9, 3.36]); duvar([7.9, 3.36], [12.9, 3.36]); duvar([22, 3.36], [25.5, 3.36], 2.3, false); duvar([25.5, 3.36], [27.4, 3.36], 1.73, false); duvar([25.5, 3.36], [25.5, 0], 2.3, false);
  merdiven(B, W, { u0: 13.95, u1: 21.75, v0: 4.4, ust: y(TE), alt: y(-0.15), bas: 0.33, renk: [BASA, '#877b67'], alin: '#6f6553' });
  // yanaklar: solda kalın taş (açık harpuştalı), sağda ince kırmızı
  const yanak = (u0, u1, A, Z, tas, renk) => { const [va, ha] = A, [vb, hb] = Z, N = [[3.36, -0.8], [vb, -0.8], [vb, hb], [va, ha], [3.36, ha]];
    for (const [u, s] of [[u0, -1], [u1, 1]]) cokgen(B, N.map(([v, h]) => q(u, v, h)), renk, [W.U[0] * s, 0, W.U[1] * s], tas ? TIP.TAS : TIP.SIVA);
    for (let i = 2; i < 4; i++) cokgen(B, [q(u0, N[i][0], N[i][1]), q(u1, N[i][0], N[i][1]), q(u1, N[i + 1][0], N[i + 1][1]), q(u0, N[i + 1][0], N[i + 1][1])], tas ? '#b4a890' : '#a25a45', UST);
    const F = yuz(W(u0, vb), W(u1, vb)); if (tas) tasKapla(B, F, 0, F.L, y(-0.8), y(hb), 0); else parca(B, F, 0, F.L, y(-0.8), y(hb), renk, 0);
    B.engel.push([...W((u0 + u1) / 2, 3.36), ...W((u0 + u1) / 2, vb - 0.1), (u1 - u0) / 2]); };
  yanak(12.9, 13.95, [3.9, 2.25], [6.9, 1.05], true, '#857764'); yanak(21.75, 21.99, [3.73, 2.17], [7.08, 0.79], false, SUND);
  // sundurma: alın, açık üst çizgi, tavan, floresanlar
  const u0 = 10.53, u1 = 24.25, V = 3.36, K = [[u0, 0], [u1, 0], [u1, V], [u0, V]];
  cokgen(B, K.map(([u, v]) => q(u, v, 5.2)), '#7a4536', UST, TIP.SAC); cokgen(B, K.map(([u, v]) => q(u, v, 4.17)), '#6b5a45', ALT, TIP.PVC);
  for (const [a, b] of [[[u0, 0], [u0, V]], [[u0, V], [u1, V]], [[u1, V], [u1, 0]]]) { const F = yuz(W(...a), W(...b)); parca(B, F, 0, F.L, y(4.17), y(5.26), SUND, 0, TIP.PVC); parca(B, F, 0, F.L, y(5.18), y(5.27), '#c9b6a4', 0.02, TIP.PVC); }
  for (let i = 0; i < 6; i++) { const u = 10.87 + 2.6 * i; B.boru(q(u, 2.13, TE), q(u, 2.13, 4.17), 0.31, SUND, { m: ince ? 10 : 6, G: B.M }); nokta(B, W(u, 2.13), 0.31); }
  if (ince) for (const u of [13.5, 17.4, 21.3]) cokgen(B, [q(u - 0.6, 1, 4.16), q(u + 0.6, 1, 4.16), q(u + 0.6, 1.16, 4.16), q(u - 0.6, 1.16, 4.16)], '#e8eae9', ALT, TIP.PVC);
  B.lamba.push(q(17.4, 1.5, 3.9));
}

function avlu(B) {
  const ince = !B.mobil, D = (a, b) => B.duvar(a, b, 1.6, 0.24, '#a3967f', { ust: '#b9ae99' });
  D([-3718, -97], [-3711.2, -97.14]); D(G(-3.3, 0), [-3623.7, -98.6]); for (let i = 1; i < KAMPUS.length - 1; i++) D(KAMPUS[i], KAMPUS[i + 1]); D(KAMPUS[5], KAMPUS[0]);
  for (const s of [-3.3, 3.3]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.24, 0.24, g - 0.5, g + 2, '#a3967f', { U: G.U }); B.kutu(...p, 0.31, 0.31, g + 2, g + 2.12, '#8a7f6b', { U: G.U, alt: true }); nokta(B, p, 0.26); }
  kanat(B, G(-3.25, -0.35), G(-5.9, -0.6), { h: 1.7, demir: '#3d4443' }); kanat(B, G(3.25, -0.35), G(5.9, -0.6), { h: 1.7, demir: '#3d4443' }); rampa(B, G, [-2.5, 2.5, -2.4, -5.1, -9.6]);
  kulube(B, K0, KUL, { duvar: '#d8c9a8', dam: '#94504a', pencere: [0, 1], kapi: 1 });
  // avlu betonu, taş yollar ve güneydoğudaki çitli saha
  const ya = (r, ...P) => B.yama(P, 0.03, r, { adim: ince ? 7 : 16 });
  ya('#8f8069', [-3704.5, -52.6], [-3643.5, -55], [-3643.5, -21], [-3704.5, -21]); ya('#9c917d', [-3711, -96.8], [-3636, -98], [-3636, -86], [-3711, -86]); ya('#9c917d', [-3713, -86], [-3700, -86], [-3700, -45], [-3713, -45]); ya('#9c917d', [-3640, -86], [-3637, -86], [-3637, -42], [-3640, -42]);
  B.yama([[-3679.5, -22], [-3673.5, -22], [-3673.5, -16], [-3679.5, -16]], 0.045, '#d3ccbb', { adim: 6 });
  tel(B, [[-3670, -23.7], [-3643.9, -24.7], [-3643.4, -8.3], [-3669.6, -7.4], [-3670, -20]], { dh: 0.35, h: 2.4, adim: 3.5 });
}
export const eyyubiKur = (zemin, { mobil = false } = {}) => bolumKur('merkez_eyyubi', [['okul', O, yapi], ['avlu', [-3680, -50], avlu]], zemin, mobil);
export const EYYUBI_OLCU = { TABAN, YURU: [[G(0, 8), G(0, -12), [-3710.5, -80], [-3710.5, -45], [-3704, -36], [-3690, -34]], [[-3690, -34], W(17.9, 12), W(17.9, 6), W(17.6, 1)], [W(17.9, 12), W(-20, 12), W(-20, -24), W(0, -25), W(45, -26), W(45, 14), W(17.9, 12)]] };
