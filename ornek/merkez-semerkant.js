// Semerkant Ticaret Mesleki ve Teknik Anadolu Lisesi (Ağrı Merkez, Kâzım Karabekir Mahallesi, Cumhuriyet Caddesi; eski adı Ağrı Ticaret Meslek Lisesi): dört katlı, üç kollu uzun yapı; ön yüzünde kırmızı ve krem düşey kuşaklar, ikişerli pencereler, köşede çıkmalı saçak, oyuk giriş (kodla çizim).
//   SEMERKANT_YER | semerkantVeri(sehir): dunyaKur'dan önce | semerkantBos(x, z) | semerkantKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: ön yüzün tamamı (kuşak ve pencere aralığı, girişin yeri, tabelanın yeri, baca, direkler, kırmızı ayaklı bahçe duvarı) okulun sokaktan çekilmiş fotoğrafından (iletisim/kurumlar/foto-merkez 21 = 66; semerkantmtal.meb.k12.tr); yer, taban, dam, kapı, kulübe, avlu uydudan (±1,5 m).
//   Yerin kanıtı: okulun adresi ve telefonu eski adıyla aynı; fotoğraftaki dokuz pencere çifti, bacanın ve alçalan güney ucun yeri 62 m'lik batı yüzüyle bire bir tutuyor.
// TAHMİN: kuzey, doğu, güney yüzler ve kolların pencereleri (ön yüzün düzeniyle), güney uçtaki son pencere çifti, kapı kanadı ile kulübenin biçimi, güney ve doğudaki tel. Tabelada fotoğraftaki eski ad yerine Bakanlıktaki bugünkü ad yazılı.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, kirma, izgara, camKapi, parca, cokgen, tekPencere, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { duvarKaydet } from './tutak-cephe.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { yuruAlan, tel, kanat, kulube, rampa, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [570.8, -1037.9], ACI = 104.3, W = cerceve(O, ACI), G = cerceve([525.4, -1026.3], 106.4), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u güneye, v batıya (sokağa); G: bahçe kapısı, +v sokağa
const KIRMIZI = '#96605a', KREM = '#e2dac3', KAIDE = '#8b534e', DAM = '#c0604a', SACAK = '#4b4a4a', SOVE = '#eceae4', DEMIR = '#dcd9d2', AL = '#b3302c';
const KH = 3.5, H = 14.3, P = 1.69, ARA = 3 * P, S1 = 48.25, ONG = [2.7, 13.1, 2.4, 2.65]; // ARA: pencere çiftlerinin aralığı; S1: krem güney ucun başı; ONG: girişin oyuğu (başı, sonu, derinliği, yüksekliği)
// dış çizgi (u, v), batı yüzünden başlayıp dolanır; üçüncü değer o noktadan başlayan yüzün türü
const CIZGI = [[ONG[0], 0, 'giris'], [ONG[1], 0, 'on'], [S1, 0, 'dis'], [S1, -0.25, 'uc'], [62.3, -0.25, 'gun'], [62.3, -14, 'kusak'], [62.3, -35.7, 'kol'], [44.4, -35.7, 'kusak'], [44.4, -14.2, 'dis'], [39.5, -14.2, 'kusak'], [39.5, -36.2, 'kol'], [21, -36.2, 'kusak'], [21, -24.9, 'dis'], [23.5, -24.9, 'kusak'], [23.5, -15.1, 'kusak'], [16.4, -15.1, 'kusak'], [16.4, -37.3, 'kol'], [-2.1, -37.3, 'kusak'], [-2.1, -15.1, 'dis'], [3.3, -15.1, 'dis'], [3.3, -10.1, 'dis'], [0, -10.1, 'kusak'], [0, -1.2, 'kose'], [ONG[0], -1.2, 'dis']];
const TABAN = { govde: [[ONG[0], -ONG[2]], [ONG[1], -ONG[2]], ...CIZGI.slice(1).map(([u, v]) => [u, v])].map((q) => W(...q)), kulube: dunya(G, [3.35, -3.9, 7.2, -0.35]) };
const KAMPUS = [[526.6, -1029.6], [535.6, -1027], [535.8, -1023.6], [554.4, -1021.2], [561, -1046.5], [568.6, -1044.4], [614.8, -1031.8], [614.6, -1036], [591.6, -959.8], [580, -960.4], [561.5, -964.2], [554, -965.8], [542, -966.6], [533.4, -969.6], [532, -973.8], [536.4, -987.4], [538.6, -996], [535.2, -1006], [519.8, -1008], [522.4, -1016.4], [523.4, -1021.6]];
const AVLU = [[526.4, -1028.8], [534.8, -1026.2], [535, -1022.8], [555, -1020.2], [561.6, -1045.8], [568.4, -1043.8], [570.2, -1037], [573, -1036], [558.4, -977.4], [547.6, -980], [545.6, -1000], [535.6, -1005], [521, -1007.2], [524.6, -1021]];
const YOL = [[520.95, -1027.6], G(0, 0), G(0, -2)], RAMPA = [-2.7, 2.7, -1.8, -4.4, -9];
const AGAC = [[540.8, -996.5, 1, 7.6], [539.6, -988.6, 1, 6.6], [541, -981.6, 2, 5.6], [548, -970.4, 2, 5], [564, -967.4, 2, 5]];
export const SEMERKANT_YER = [{ x: 568, z: -1002, r: 62 }];
export const semerkantBos = (x, z) => x > 519 && x < 616 && z > -1047 && z < -959 && icinde(x, z, KAMPUS);
export function semerkantVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezSemerkant) return 0; const n = yerAc(sehir, 'semerkant', TABAN); duvarAyikla(sehir, semerkantBos); duvarKes(sehir, semerkantBos, 3.2);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5, 'servis', { kose: 2 }); sehir.merkezSemerkant = true; return n;
}

let ON = null; // tabelanın yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const y0 = B.Y(...W(8, 1)) + 0.16, y = (h) => y0 + h, pen = { kat: 4, kh: KH, P, w: 1.15, h: 1.6, alt: 1.05, stil: 3, sove: SOVE, cerceve: '#f0efec' }, D = Object.create(B, { mobil: { value: true } }), cam = { stil: 3, sove: '#a89f8c', cerceve: '#8d877c' }; // D: oluksuz, ince saçaklı dam
  const L = yuzler(CIZGI.map(([u, v]) => W(u, v))), serit = (F, a, b, alt, ust, renk = KREM) => parca(B, F, Math.max(0, a), Math.min(F.L, b), alt, ust, renk, 0.04), ucuncu = (pay) => (s) => Math.round((s - pay) / P - 0.5);
  const vasistas = (F, pay, n, yok) => { for (let k = 0; k < 4; k++) for (let e = 0; e < n; e++) if (e % 3 !== 2 && !yok(e, k)) parca(B, F, pay + (e + 0.5) * P - 0.56, pay + (e + 0.5) * P + 0.56, y(k * KH + 1.5), y(k * KH + 1.58), '#efeeea', 0.03, TIP.PVC); }; // pencerenin alttaki yatay kaydı
  L.forEach((F, i) => {
    const t = CIZGI[i][2], krem = t === 'uc' || t === 'gun' || t === 'kol' || t === 'dis', renk = krem && i > 2 ? KREM : KIRMIZI, ust = y(t === 'uc' || t === 'gun' ? H - 0.3 : H);
    if (t === 'giris') { // üst katlar oyuğun üstünde; tabanı girişin tavanı
      duvarKaydet(B, F, y(KH), ust, KIRMIZI); F.duvar.alt = y(ONG[3]); parca(B, F, 0, F.L, y(ONG[3]), y(KH + 0.6), KIRMIZI, 0.02); izgara(B, F, { ...pen, kat: 3, n: 5, pay: 1.61, atla: (s) => ucuncu(1.61)(s) % 3 === 2 }); vasistas(F, 1.61, 5, (e, k) => !k); serit(F, 6 + 1.46 - ONG[0], 6 + ARA - 1.46 - ONG[0], y(ONG[3]), y(H - 0.28)); serit(F, 6 + ARA + 1.46 - ONG[0], 99, y(ONG[3]), y(H - 0.28)); return;
    }
    duvarKaydet(B, F, y0, ust, renk); B.engel.push([...F.a, ...F.b, 0.15]); const g = Math.max(...[0, 0.5, 1].map((k) => { const p = F.P(F.L * k, 0); return B.Y(p[0], p[2]); }));
    if (t === 'on') { const pay = 6 + 2 * ARA - P - ONG[1], e = ucuncu(pay); izgara(B, F, { ...pen, n: 20, pay, atla: (s, k) => e(s) % 3 === 2 || (!k && e(s) > 11) }); vasistas(F, pay, 20, (e, k) => !k && e > 11); for (let b = 1; b < 8; b++) serit(F, 6 + b * ARA + 1.46 - ONG[1], 6 + (b + 1) * ARA - 1.46 - ONG[1], y(0.7), y(H - 0.28)); for (let b = 6; b < 9; b++) for (const k of [-1, 1]) tekPencere(B, F, 6 + b * ARA + (k * P) / 2 - ONG[1], y(1.95), 0.8, 0.6, cam); }
    if (t === 'uc') for (const m of [2.1, 6.75, 11.4]) for (const k of [-0.7, 0.7]) for (let n = 0; n < 4; n++) tekPencere(B, F, m + k, y(n * KH + (n ? 1.55 : 1.95)), 0.92, 0.58, cam);
    if (t === 'kose') for (let k = 0; k < 4; k++) if (k) tekPencere(B, F, 1.92, y(k * KH + 0.15), 1.05, 1.55, pen); else camKapi(B, F, 0.75, 1.75, y(0.02), y(2.2), { cerceve: '#c9c8c4', kanat: 1 });
    if (t === 'kusak' && F.L > 4) { const n = Math.max(1, Math.round(F.L / ARA)), q = F.L / (3 * n), e = (s) => Math.round((s - q / 2) / q - 0.5) % 3; izgara(B, F, { ...pen, P: q, n: 3 * n - 1, pay: q / 2, atla: (s) => e(s) === 2 }); for (let b = 0; b <= n; b++) serit(F, 3 * q * b - q * 0.64, 3 * q * b + q * 0.64, y(0.7), y(H - 0.28)); }
    if (t === 'kol') { parca(B, F, F.L / 2 - 2.4, F.L / 2 + 2.4, y(0.7), y(H - 0.28), KIRMIZI, 0.02); for (let k = 0; k < 4; k++) for (const d of [-1, 1]) tekPencere(B, F, F.L / 2 + d * 1.1, y(k * KH + 1.05), 1.25, 1.6, pen); }
    if (t === 'gun') for (let k = 1; k < 4; k++) for (const s of [4.6, 9.2]) tekPencere(B, F, s, y(k * KH + 1.05), 1.15, 1.6, pen);
    parca(B, F, 0, F.L, y0 - 1.4, Math.max(y(0.72), g + 0.6), KAIDE, 0.055); // kırmızı kaide
  });
  // giriş: zemin katta içeri çekilmiş camlı ön; ortada kırmızı ayak
  { const [a, b, d, h] = ONG, T = y(h), q = (u, v, e) => { const w = W(u, v); return [w[0], e, w[1]]; }, F = yuz(W(a, -d), W(b, -d)), ic = [yuz(W(a, 0), W(a, -d)), yuz(W(b, -d), W(b, 0))]; for (const N of [F, ...ic]) { parca(B, N, 0, N.L, y0 - 0.6, T, KIRMIZI, 0); B.engel.push([...N.a, ...N.b, 0.12]); }
    camKapi(B, F, 0.35, F.L - 0.35, y(0.02), y(2.5), { cerceve: '#54585a', kanat: 0.92 }); cokgen(B, [q(a, -d, T), q(b, -d, T), q(b, 0, T), q(a, 0, T)], '#b9b3a6', ALT); cokgen(B, [q(a, -d, y0), q(b, -d, y0), q(b, 1.3, y0), q(a, 1.3, y0)], '#a29d94', UST, TIP.MERMER); for (const N of [yuz(W(a, 1.3), W(b, 1.3)), yuz(W(b, 1.3), W(b, 0)), yuz(W(a, 0), W(a, 1.3))]) parca(B, N, 0, N.L, y0 - 0.7, y0, '#8d8981', 0, TIP.MERMER);
    yuruAlan(B, W, [a, -d, b, 1.3], y0); const o = W(8.45, -0.25); B.kutu(...o, 0.25, 0.25, y0, T, KIRMIZI, { U: W.U, ust: false }); B.engel.push([...o, o[0] + 0.01, o[1], 0.28]); B.lamba.push(q(5.6, -1, T - 0.1), q(11, -1, T - 0.1)); }
  // kuzey köşesindeki oyuğun üstünden geçen kuşak ve küçük damı
  { const r = [-0.2, -10.1, ONG[0] + 0.1, 0.07], K = dunya(W, r); yuzler(K).forEach((F) => parca(B, F, 0, F.L, y(H - 1.15), y(H), KIRMIZI, 0.02)); cokgen(B, K.map((p) => [p[0], y(H - 1.15), p[1]]), '#6d302c', ALT); kirma(D, W, r, y(H + 0.2), 0.22, 1.05, DAM, SACAK); }
  // damlar: uzun ön gövde, alçak güney ucu, üç kol
  [[ONG[0], -15.1, S1, 0, 0.2], [S1, -15.1, 62.3, -0.25, -0.1], [-2.1, -37.3, 16.4, -5, 0.21], [21, -36.2, 39.5, -5, 0.22], [44.4, -35.7, 62.3, -9, 0.23], [16, -15.2, 23.6, -4, 0.19]].forEach(([a, b, c, d, h]) => kirma(D, W, [a, b, c, d], y(H + h), 0.35, (Math.min(c - a, d - b) / 2 + 0.35) * 0.23, DAM, SACAK));
  { const p = W(49.4, -3.4); B.kutu(...p, 1.15, 0.55, y(H - 0.2), y(H + 2.1), '#8b8a82', { U: W.U }); B.kutu(...p, 1.3, 0.7, y(H + 2.1), y(H + 2.28), '#3f3c3a', { U: W.U, alt: true }); }
  ON = { F: yuz(W(0, 0), W(62.3, 0)), y0 };
}
function avlu(B) {
  const T = { h: 2.4, dh: 1.3, kal: 0.36, duvar: '#a39c8f', ust: '#c9c5bb', demir: DEMIR, ayak: { adim: 3, yari: 0.07, h: 2.5, renk: AL }, adim: 3 }, N = { h: 1.75, dh: 0.5, duvar: '#aaa497', ust: '#c1bbaf', demir: '#6b716e', adim: 3.6, ince: false };
  tel(B, [G(7.3, -0.4), [522.4, -1016.4], [519.8, -1008]], T); tel(B, [G(-3.2, 0), [535.4, -1026.6]], T); tel(B, [[519.8, -1008], [535.2, -1006], [538.6, -996], [536.4, -987.4], [532, -973.8], [533.4, -969.6], [542, -966.6], [554, -965.8], [561.5, -964.2], [580, -960.4], [591.6, -959.8], [614.4, -1035.2]], N);
  for (const s of [-1, 1]) { const p = G(s * 3.05, 0); B.kutu(...p, 0.16, 0.16, B.Y(...p) - 0.5, B.Y(...p) + 2.3, AL, { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.2]); } kanat(B, G(-2.9, -0.2), G(-2.95, -3.1), { h: 1.9, demir: DEMIR }); kanat(B, G(2.9, -0.2), G(2.95, -3.1), { h: 1.9, demir: DEMIR }); rampa(B, G, RAMPA);
  kulube(B, G, [3.35, -3.9, 7.2, -0.35], { duvar: KREM, dam: '#d39a78', sacak: '#7a5a48', h: 2.6, tasma: 0.3, yuk: 0.5, pencere: [0, 3], kapi: 2 });
  // iki beyaz direk (biri boş), aralarında beyaz taş
  bayrak(B, W(30.4, 5), 9.4, 1.3, 1.9); { const p = W(25.8, 5), y = B.Y(...p); B.boru([p[0], y - 0.4, p[1]], [p[0], y + 9.2, p[1]], 0.07, '#e4e5e4', { m: 6, r2: 0.045 }); B.kutu(...p, 0.4, 0.4, y - 0.3, y + 0.3, '#cfccc4'); B.engel.push([...p, p[0] + 0.01, p[1], 0.42]); const k = W(28, 5.2), e = B.Y(...k); B.kutu(...k, 0.55, 0.22, e - 0.3, e + 1.35, '#e6e4de', { U: W.U }); B.engel.push([...W(27.5, 5.2), ...W(28.5, 5.2), 0.25]); } { const p = W(30.4, 5); B.engel.push([...p, p[0] + 0.01, p[1], 0.72]); }
}
const levhalar = ({ F, y0 }) => [{ F, s: [8.9, 15.2], y: [y0 + 3.62, y0 + 4.42], o: 0.13, px: [1024, 130], ciz: (g, w, h) => { dolgu(g, '#f1f0ec', 0, 0, w, h); dolgu(g, '#c9c7c1', 0, h - 4, w, 4); yazi(g, 'SEMERKANT TİCARET', w / 2, 36, 58, '#26262a', { en: w - 40 }); yazi(g, 'MESLEKİ VE TEKNİK ANADOLU LİSESİ', w / 2, 94, 58, '#26262a', { en: w - 40 }); } }];
export const semerkantKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_semerkant', [['yapi', W(31, -10), yapi], ['avlu', W(30, 25), avlu]], zemin, mobil); return levhaKur(R, 'merkez_semerkant', O, zemin, levhalar(ON), { mobil, boy: 256 }); };
export const SEMERKANT_OLCU = { TABAN, YURU: [[G(0, 5), G(0, -11), [549, -1016], [558.5, -1022], W(11, 3), W(11, -1.2)], [G(0, -11), W(40, 14), W(58, 5)]] };
