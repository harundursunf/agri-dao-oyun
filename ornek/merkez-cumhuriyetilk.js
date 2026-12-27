// Cumhuriyet İlkokulu ve Cumhuriyet Ortaokulu (Ağrı Merkez, Hürriyet Mahallesi): duvarla ayrılmış iki avluda iki ayrı bina (kodla çizim).
//   CUMHURIYETILK_YER | cumhuriyetilkVeri(sehir): dunyaKur'dan önce | cumhuriyetilkBos(x, z) | cumhuriyetilkKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: iki okulun kendi sitesindeki birer fotoğraf (iletisim/kurumlar/foto-merkez/okul2: cumhuriyet-ilk-1.jpg 2021-12, cumhuriyet-1.jpg 2017-01); yer, taban, çatı, avlu, duvar ve kapılar uydudan (±1,5 m).
//   Güneydeki pembe yapı ilkokul: güney avlusundan çekilen fotoğrafta sol uca bağlanan gri duvar, avlunun derinliği (28 m) ve sağ arkadaki kırmızı apartman uyduyla tutuyor.
//   Kuzeydeki gri yapı ortaokul: fotoğraf çözülünce çekildiği yer iki yapının arasına düşüyor; cephenin altına vuran gölge güneydeki yapının çatısının gölgesi, sağ arkada aynı apartman.
// TAHMİN: iki yapının doğu, batı ve kuzey yüzleri, ortaokulun çatısındaki yüksek bölümün duvarları ve kuzeybatıdaki kırmızı damlı ek (yalnız uydudan), bahçe duvarlarının ve kapıların biçimi, ortaokulun kapısındaki tabela (yazı Bakanlıktaki adı).
//   Kaidedeki büst, tabeladaki ve alınlıktaki amblem çizilmedi.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, duvarlar, kirma, izgara, camKapi, parca, cokgen, tekPencere, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, tel, kanat, rampa, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const UST = [0, 1, 0], ALT = [0, -1, 0];
const S = cerceve([440, -258], 7.5), K = cerceve([444, -289], 20); // S: ilkokul, K: ortaokul; ikisinde de u doğuya, v güneye (kendi avlusuna)
const ILK = [-12, -11.2, 22, 6.7], ORTA = [[-16.1, 6.2], [18.3, 6.2], [22, 0], [22, -12.5], [-16.1, -12.5]], EK = [-21.8, -11.8, -16.1, -7.8], YUKSEK = [-15.8, -8.6, -4.6, -1.2];
const SAH = [-6.72, 6.2, -3.2, 9.7]; // ortaokulun kapı sahanlığı; merdiven iki yanına iner
const TABAN = { ilk: dunya(S, ILK), orta: ORTA.map((q) => K(...q)), ek: dunya(K, EK), terasorta: dunya(K, [-10.4, 6.2, 0.4, 9.7]) };
const KAMPUS = [[404, -221.2], [412.6, -221.2], [421, -220.3], [436, -219.2], [456, -215.8], [464.2, -214.4], [464.8, -233], [464.8, -250], [466.2, -264.5], [467.6, -274.5], [469.5, -284.5], [471.4, -290.5], [469.3, -293.8], [433, -306.8], [427.4, -308.4], [420.8, -311.6], [419.3, -304.5], [417.6, -296], [414, -285.5], [411.2, -277], [408.2, -267.5], [406.6, -255.2], [404.4, -244]];
const GUNEY = [[409.4, -253.6], [424.5, -252.6], [464, -247.5], [462, -241], [461.2, -221.6], [437, -221.2], [411.6, -220.9], [411.2, -240]], KUZEY = [[408, -256], [409.6, -267], [412.6, -276.6], [415.4, -285.2], [419, -296], [420.7, -304.6], [421.8, -310], [427, -307], [434, -300], [463, -283], [467.3, -274], [465.7, -265.2], [440, -262], [424.5, -254]];
const G = cerceve([415.2, -221.2], 0), G2 = cerceve([467.05, -269.5], -80.3); // G: ilkokulun güney kapısı, G2: ortaokulun doğu kapısı; +v dışarıya, sokağa
const YOL = [[415.4, -213.2], G(0, 2.6), G(0, -3.4)], YOL2 = [G2(0, 3.8), G2(0, 0), G2(0, -2.6)];
const AGAC = [[408, -223.6, 2, 5.2], [423.5, -223, 2, 5.6], [428.6, -222.6, 2, 4.2], [462.6, -218.4, 2, 5.2], [463, -226, 2, 4.4], [463, -232, 2, 4.8], [463.2, -243, 2, 3.8], [406.8, -247.5, 2, 5], [407.4, -239, 2, 5.6], [407.8, -231, 2, 5], [468.6, -281, 0, 9.5], [469.6, -287.6, 0, 10.5], [441.5, -219.9, 3, 2.2], [447.5, -218.7, 3, 2.4], [453, -217.9, 3, 2.2]];
export const CUMHURIYETILK_YER = [{ x: 439, z: -262, r: 62 }];
export const cumhuriyetilkBos = (x, z) => x > 403 && x < 473 && z > -312 && z < -214 && icinde(x, z, KAMPUS);
export function cumhuriyetilkVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezCumhuriyetilk) return 0; const n = yerAc(sehir, 'cumhuriyetilk', TABAN); duvarAyikla(sehir, cumhuriyetilkBos); duvarKes(sehir, cumhuriyetilkBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(GUNEY), t: 'otopark' }, { p: yuvarla(KUZEY), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 4.4, 'servis', { kose: 1.2 }); yolEkle(sehir, YOL2, 4.4, 'servis', { kose: 0 }); sehir.merkezCumhuriyetilk = true; return n;
}

const YUZ = {}; // levhaların yeri: çizimden sonra levhaKur okur
const kur = (W, y0) => { const y = (h) => y0 + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }; return { y, q }; };
const sade = (B) => ({ ...B, mobil: true }); // saçağa parlak oluk eklenmesin: fotoğraflarda saçak koyu
const cita = (B, F, L, w, h, o = 0.02) => { if (!B.mobil) for (const [s, y] of L) parca(B, F, s - w / 2, s + w / 2, y + h - 0.025, y + h + 0.025, '#e6e4de', o); }; // doğramanın yatay kaydı
const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);

// ================= ilkokul: üç katlı pembe blok =================
function ilkokul(B) {
  const PEMBE = '#a6746e', BEYAZ = '#eceae4', MAVI = '#2b57a0', KAPI = '#a5716c', DAM = '#93393a', KH = 3.32, H = 9.62, yer = B.Y(...S(-2, 8)), { y, q } = kur(S, yer + 0.1), L = duvarlar(B, TABAN.ilk, y(0), H, PEMBE, { borusuz: true }), [on, dogu, arka, bati] = L;
  const pen = { kat: 3, kh: KH, P: 1.884, w: 1.5, h: 1.4, alt: 0.8, stil: 1, sove: BEYAZ };
  L.forEach((F) => parca(B, F, 0, F.L, y(-1), y(0.58), PEMBE, 0.012)); // gölgelendiricinin gri taşı görünmesin: duvar yere kadar sıva
  // güney yüz: solda sağır duvar, on iki pencere; zemin katta ilk ikisinin yerinde kapı
  izgara(B, on, { ...pen, n: 12, pay: 7.76, atla: (s, k) => !k && s < 11.4 }); izgara(B, arka, { ...pen, n: 16, pay: (arka.L - 16 * 1.884) / 2 }); izgara(B, dogu, { ...pen, n: 3, pay: (dogu.L - 3 * 1.884) / 2, atla: (s, k) => !k }); izgara(B, bati, { ...pen, n: 3, pay: (bati.L - 3 * 1.884) / 2, atla: (s, k) => !k });
  for (const [F, n, pay, bos] of [[on, 12, 7.76, (s, k) => !k && s < 11.4], [arka, 16, (arka.L - 16 * 1.884) / 2, () => false]]) for (let k = 0; k < 3; k++) cita(B, F, Array.from({ length: n }, (_, i) => [pay + (i + 0.5) * pen.P, y(k * KH + pen.alt)]).filter(([s]) => !bos(s, k)), pen.w, pen.h * 0.7);
  for (const [F, s] of [[on, 0.14], [on, on.L - 0.14], [arka, 0.14], [arka, arka.L - 0.14]]) parca(B, F, s - 0.1, s + 0.1, y(0.05), y(H - 0.1), '#e3e1db', 0.13, TIP.PVC); // köşelerdeki beyaz kutu oluklar
  parca(B, on, 0, on.L, y(H - 0.42), y(H), '#5d2a2a', 0.02); kirma(sade(B), S, ILK, y(H + 0.12), 0.6, 2.9, DAM, '#33191a', '#7c4342');
  B.kutu(...S(16.4, -1.4), 0.4, 0.4, y(H + 1), y(H + 3.4), '#8f7f78', { U: S.U, ustRenk: '#5d5855' });
  if (!B.mobil) for (const [s, h] of [[0.55, 3.45], [16.1, 3.4], [31.1, 3.1]]) { const a = on.P(s, 0, 0.22); B.kutu(a[0], a[2], 0.42, 0.2, y(h), y(h + 0.05), '#dfddd8', { U: S.U, alt: true }); for (const d of [-0.4, -0.13, 0.13, 0.4]) { const e = on.P(s + d, 0, 0.4); B.kutu(e[0], e[2], 0.02, 0.02, y(h), y(h + 0.5), '#dfddd8', { U: S.U }); } B.kutu(on.P(s, 0, 0.41)[0], on.P(s, 0, 0.41)[2], 0.42, 0.015, y(h + 0.46), y(h + 0.5), '#dfddd8', { U: S.U }); } // klima kafesleri
  // kapı: kızıl doğrama, üstü camlı; önünde dört mavi direkli beyaz alınlıklı sundurma
  parca(B, on, 7.95, 11.15, y(0), y(2.36), KAPI, 0.05); camKapi(B, on, 8.05, 9.62, y(0.96), y(1.98), { cerceve: KAPI, kanat: 0.78, o: 0.07 }); camKapi(B, on, 10.32, 11.1, y(0.96), y(1.98), { cerceve: KAPI, kanat: 0.78, o: 0.07 }); camKapi(B, on, 9.66, 10.28, y(0.02), y(1.98), { cerceve: '#4a3230', kanat: 0.68, o: 0.075 }); camKapi(B, on, 8.05, 11.05, y(2.02), y(2.32), { cerceve: KAPI, kanat: 0.6, o: 0.07 });
  { const u0 = -4.25, u1 = 0.35, o = (u0 + u1) / 2, V = 6.7 + 2.75, a = 2.5, b = a + 0.27, t = 3.6, F = yuz(S(u0, V), S(u1, V)); for (const u of [u0 + 0.42, u1 - 0.42]) for (const v of [V - 0.2, 6.95]) { B.boru(q(u, v, -0.4), q(u, v, a + 0.05), 0.06, MAVI, { m: 6 }); nokta(B, S(u, v), 0.1); }
    cokgen(B, [[0, a], [F.L, a], [F.L, b], [F.L / 2, t], [0, b]].map(([s, h]) => F.P(s, y(h))), '#e9ecec', F.n, TIP.PVC); parca(B, F, 0, F.L, y(a - 0.04), y(a + 0.04), MAVI, 0.012, TIP.PVC);
    for (const [u, s] of [[u0, -1], [u1, 1]]) { const N = [q(u, 6.7, b), q(u, V, b), q(o, V, t), q(o, 6.7, t)]; cokgen(B, N, '#7e2d30', UST, TIP.SAC); parca(B, s > 0 ? yuz(S(u, V), S(u, 6.7)) : yuz(S(u, 6.7), S(u, V)), 0, 2.75, y(a), y(b + 0.02), '#e9ecec', 0, TIP.PVC); }
    cokgen(B, [q(u0, 6.7, a), q(u1, 6.7, a), q(u1, V, a), q(u0, V, a)], '#d5d6d3', ALT, TIP.PVC); B.lamba.push(q(o, 8.2, a - 0.15)); YUZ.alin = { F, y }; YUZ.on = { F: on, y }; }
  // kapı önü: kızıl parke kaldırım, önünde ve duvar dibinde mavi beyaz boyalı bordür
  { const [a, b, c, d] = [-7.6, 6.7, 2.95, 9.95]; B.kutu(...S((a + c) / 2, (b + d) / 2), (c - a) / 2, (d - b) / 2, y(-1), y(0.0), '#97776d', { U: S.U }); yuruAlan(B, S, [a, b - 0.02, c, d], y(0));
    const bordur = (u0, u1, v) => { const n = Math.max(1, Math.round((u1 - u0) / (B.mobil ? 1.9 : 0.95))), g = (u1 - u0) / n; for (let i = 0; i < n; i++) { const u = u0 + g * (i + 0.5), w = S(u, v), z = Math.min(y(0.015), B.Y(...w) + 0.13); B.kutu(...w, g / 2, 0.08, z - 0.5, z, i % 2 ? '#e4e4e0' : '#2f5da8', { U: S.U }); } }; bordur(a, c, d); bordur(-12, a, b + 0.5); bordur(c, 22, b + 0.5); }
  // mermer kaide (üstündeki büst çizilmedi) ve bayrak direği
  { const c = S(-7, 9.1), z = y(0), g = (r, h) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([s, t]) => { const w = S(-7 + s * r, 9.1 + t * r); return [w[0], z + h, w[1]]; }), a = g(0.62, -0.5), b = g(0.42, 1.72); a.forEach((p, i) => { const j = (i + 1) % 4, m = [(p[0] + a[j][0]) / 2 - c[0], (p[2] + a[j][2]) / 2 - c[1]]; cokgen(B, [p, a[j], b[j], b[i]], '#e6e4de', [m[0], 0.1, m[1]], TIP.MERMER); }); B.kutu(...c, 0.47, 0.47, z + 1.72, z + 1.82, '#e2e0da', { U: S.U, alt: true }); nokta(B, c, 0.6); }
  { const p = S(-5.35, 7.75); bayrak(B, p, 10.9, 1, 0.6); nokta(B, p, 0.72); }
}

// ================= ortaokul: taş bodrum üstünde üç katlı gri blok =================
function ortaokul(B) {
  const KREM = '#bab5a7', GRI = '#76746d', KOYU = '#5f6165', ACIK = '#cfccc1', TAS = '#a3906f', DAM = '#9d3f3e', SACAK = '#5b2426', KH = 3.4, H = 10.1, yer = B.Y(...K(1, 8)), { y, q } = kur(K, yer + 2.05), D = -2.05, L = duvarlar(B, TABAN.orta, y(0), H, KREM, { borusuz: true }), [on, pah, dogu, arka, bati] = L;
  const pen = { kat: 3, kh: KH, P: 1.727, w: 1, h: 1.5, alt: 0.7, stil: 1, sove: KOYU }, sut = (F, n, pay) => Array.from({ length: n }, (_, i) => pay + (i + 0.5) * pen.P), duzen = new Map([[on, [14, 9.7]], [pah, [3, (pah.L - 3 * pen.P) / 2]], [dogu, [5, (dogu.L - 5 * pen.P) / 2]], [arka, [20, (arka.L - 20 * pen.P) / 2]], [bati, [5, 1]]]);
  for (const F of L) {
    const [n, pay] = duzen.get(F), zeminde = (s) => (F === on ? s > 13.2 : F === bati ? false : true); izgara(B, F, { ...pen, n, pay, atla: (s, k) => !k || (F === bati && s > 11) });
    parca(B, F, 0, F.L, y(-1.5), y(3.46), GRI, 0.012); parca(B, F, 0, F.L, y(D - 1.4), y(-0.92), TAS, 0.05, TIP.TAS); parca(B, F, 0, F.L, y(3.44), y(3.6), '#d8d5ca', 0.05); if (!B.mobil) parca(B, F, 0, F.L, y(3.64), y(3.7), '#dddacf', 0.035); // gri zemin kat, üstünde çift silme
    for (const s of sut(F, n, pay)) { if (zeminde(s)) tekPencere(B, F, s, y(pen.alt), pen.w, pen.h, { stil: 1, sove: ACIK }); if ((F === on ? s > 16.8 : F !== bati) && !(B.mobil && F !== on)) tekPencere(B, F, s, y(-1.42), 0.6, 0.42, { stil: 1, sove: '#8b7d66', o: 0.07 }); if (!B.mobil) for (let k = 1; k < 3; k++) if (!(F === bati && s > 11)) { parca(B, F, s - 0.66, s + 0.66, y(k * KH + pen.alt - 0.11), y(k * KH + pen.alt), KOYU, 0.118); cita(B, F, [[s, y(k * KH + pen.alt)]], pen.w, pen.h * 0.32); } if (zeminde(s)) cita(B, F, [[s, y(pen.alt)]], pen.w, pen.h * 0.32, 0.065); }
  }
  for (const s of [16.6, 20.05, on.L - 0.12]) parca(B, on, s - 0.06, s + 0.06, y(D + 0.2), y(H - 0.05), '#dedcd4', 0.1, TIP.PVC); // beyaz iniş boruları
  // çatı: dört yana eğimli, güneydoğu köşesi pahlı; beş yüz aynı eğimde
  { const t = 0.29, Y0 = H + 0.12, A = [-16.7, 6.8], C = [18.6, 6.8], E = [22.6, 0.1], F = [22.6, -13.1], G0 = [-16.7, -13.1], R = [-6.75, -3.15], P = [12.65, -3.15], Q = [13.36, -2.44], kot = new Map([[R, 9.95 * t], [P, 9.95 * t], [Q, 9.24 * t]]), n = (p) => q(...p, Y0 + (kot.get(p) ?? 0)); for (const N of [[A, C, Q, P, R], [C, E, Q], [E, F, P, Q], [F, G0, R, P], [G0, A, R]]) cokgen(B, N.map(n), DAM, UST, TIP.SAC);
    const e = [A, C, E, F, G0]; yuzler(e.map((p) => K(...p))).forEach((N) => parca(B, N, 0, N.L, y(Y0 - 0.24), y(Y0), SACAK, 0, TIP.METAL)); cokgen(B, e.map((p) => q(...p, Y0 - 0.24)), '#cfccc4', ALT, TIP.PVC); }
  // çatıdan taşan yüksek bölüm (uyduda ayrı çatısı ve gölgesi var)
  yuzler(dunya(K, YUKSEK)).forEach((F, i) => { parca(B, F, 0, F.L, y(H + 0.1), y(H + 3.7), KREM, 0); if (i % 2 === 0) for (const s of [0.25, 0.5, 0.75]) tekPencere(B, F, F.L * s, y(H + 2.7), 0.6, 0.42, { stil: 1, sove: KOYU }); }); kirma(sade(B), K, YUKSEK, y(H + 3.8), 0.5, 1.15, DAM, SACAK, '#cfccc4'); B.kutu(...K(9.5, -5.6), 0.4, 0.4, y(H + 1.4), y(H + 4.2), '#8f8a82', { U: K.U, ustRenk: '#5d5855' });
  // kuzeybatıdaki alçak ek
  { const N = duvarlar(B, TABAN.ek, B.Y(...K(-19, -7)) + 0.1, 5.6, GRI, { borusuz: true }), z = B.Y(...K(-19, -7)) + 0.1; N.forEach((F) => parca(B, F, 0, F.L, z - 0.8, z + 0.58, GRI, 0.012)); kirma(sade(B), K, EK, z + 5.7, 0.4, 0.7, DAM, SACAK); camKapi(B, N[0], 2.2, 3.4, z, z + 2.2, { cerceve: '#d9d8d2', kanat: 0.6 }); }
  // giriş: üç ayaklı, kırmızı saçaklı sundurma; sahanlığın iki yanına inen merdiven, önünde yamuk biçimli dolu korkuluk
  { const T = -0.4, [a, b, c, d] = SAH, ic = d - 0.28, us = 0.3, kut = (u0, v0, u1, v1, h0, h1, r, o) => B.kutu(...K((u0 + u1) / 2, (v0 + v1) / 2), (u1 - u0) / 2, (v1 - v0) / 2, y(h0), y(h1), r, { U: K.U, ...o });
    camKapi(B, on, 10.36, 13.15, y(T), y(2.05), { cerceve: '#33302e', kanat: 0.93 }); cokgen(B, [q(a, b, T), q(c, b, T), q(c, ic, T), q(a, ic, T)], '#a5a19a', UST, TIP.MERMER); yuruAlan(B, K, [a - 0.02, b - 0.02, c + 0.02, d], y(T));
    const X = cerceve(K(a, b), 110), X2 = cerceve(K(c, ic), -70), m = { u0: 0, u1: ic - b, v0: 0, ust: y(T), bas: us, renk: ['#a19d96', '#97938c'], alin: '#7c7872' }; merdiven(B, X, { ...m, alt: B.Y(...K(a - 3.2, 8)) }); merdiven(B, X2, { ...m, alt: B.Y(...K(c + 3.2, 8)) });
    // korkuluk duvarı X2'nin düzleminde: v doğuya
    const sol = a - c - 3.35, sag = 3.45, yb = (v) => B.Y(...X2(-0.14, v)), N = [[sol, yb(sol) - 0.5], [sag, yb(sag) - 0.5], [sag, yb(sag) + 0.82], [0.1, y(0.36)], [a - c - 0.1, y(0.36)], [sol, yb(sol) + 0.82]]; prizma(B, X2, N, -0.28, 0, GRI, { ust: '#a9a7a1' });
    B.engel.push([...X2(-0.14, sol + 0.1), ...X2(-0.14, sag - 0.1), 0.14]);
    const kol = [-10.24, -6.72, -3.27], v0 = d - 0.42; for (const u of kol) { kut(u - 0.2, v0, u + 0.2, d + 0.015, u < -8 ? D - 0.4 : 0.3, 2.2, '#8a8985', { ust: false }); nokta(B, K(u, d - 0.2), 0.2); } kut(-10.24 - 0.2, b, -10.24 + 0.2, b + 0.3, D - 0.4, 2.2, '#8a8985', { ust: false }); nokta(B, K(-10.24, b + 0.1), 0.18);
    kut(-10.6, v0, -2.95, d, 2.17, 2.66, GRI, { alt: true }); kut(-10.6, b, -10.2, v0, 2.17, 2.66, GRI, { alt: true }); kut(-3.35, b, -2.95, v0, 2.17, 2.66, GRI, { alt: true });
    const A = -11, C = -2.6, V = d + 0.5; cokgen(B, [q(A, V, 2.9), q(C, V, 2.9), q(C, b, 3.4), q(A, b, 3.4)], '#7d2f31', UST, TIP.SAC); cokgen(B, [q(A, V, 2.66), q(C, V, 2.66), q(C, b, 2.66), q(A, b, 2.66)], '#b9b6ae', ALT, TIP.PVC); parca(B, yuz(K(A, V), K(C, V)), 0, C - A, y(2.64), y(2.92), '#6a2023', 0.01, TIP.METAL);
    for (const [u, n] of [[A, -1], [C, 1]]) cokgen(B, [q(u, V, 2.64), q(u, b, 2.64), q(u, b, 3.42), q(u, V, 2.92)], '#6a2023', [K.U[0] * n, 0, K.U[1] * n], TIP.METAL); B.lamba.push(q(-5, 8, 2.4)); }
  { const p = K(2.6, 10.2); bayrak(B, p, 7.4, 0.95, 0.5); nokta(B, p, 0.72); }
}

// ================= avlu duvarları, kapılar =================
function avlu(B) {
  const T = { duvar: '#b9b2a4', ust: '#cbc5b8', dh: 0.6, h: 1.7, demir: '#55605c', adim: 2.8 }, U = { ...T, ince: false };
  tel(B, [KAMPUS[0], G(-2.9, 0)], T); tel(B, [G(2.9, 0), KAMPUS[2], KAMPUS[3], KAMPUS[4], KAMPUS[5]], T); tel(B, [KAMPUS[5], KAMPUS[6], KAMPUS[7], KAMPUS[8], G2(-2.9, 0)], T); tel(B, [G2(2.9, 0), KAMPUS[9], KAMPUS[10], KAMPUS[11], K(22, -12.2)], U);
  tel(B, [K(-21.6, -11.8), KAMPUS[15], ...KAMPUS.slice(16, 22)], U); tel(B, [KAMPUS[21], KAMPUS[22], KAMPUS[0]], U);
  // iki okulu ayıran beton duvar: batıda ilkokulun duvarına, doğuda sokak duvarına bağlanır
  const A = { duvar: '#8f8e88', ust: '#a5a39c', dh: 1.5, h: 0, kal: 0.22 }; tel(B, [KAMPUS[21], S(-12.05, 5.6)], A); tel(B, [S(21.8, -10.9), KAMPUS[8]], A);
  for (const [g, r] of [[G, '#c9c4b8'], [G2, '#8f8e88']]) for (const s of [-3.05, 3.05]) { const p = g(s, 0), z = B.Y(...p); B.kutu(...p, 0.22, 0.22, z - 0.4, z + 2, r, { U: g.U }); B.kutu(...p, 0.28, 0.28, z + 2, z + 2.1, '#dcd8ce', { U: g.U, alt: true }); nokta(B, p, 0.22); }
  kanat(B, G(-2.8, -0.2), G(-2.75, -2.7), { demir: '#3b5f8f' }); kanat(B, G(2.8, -0.2), G(2.75, -2.7), { demir: '#3b5f8f' }); kanat(B, G2(-2.8, -0.2), G2(-2.75, -2.5), { demir: '#2b2d30' }); kanat(B, G2(2.8, -0.2), G2(2.75, -2.5), { demir: '#2b2d30' });
  rampa(B, G, [-2.2, 2.2, -3.2, -5.6, -10.4]); rampa(B, G2, [-2.2, 2.2, -2.4, -4.8, -9.6]);
  { const p = KAMPUS[9], F = yuz(G2(3.35, 0.2), G2(5.5, 0.2)), z = B.Y(...p); parca(B, F, 0, F.L, z + 0.55, z + 1.75, '#2d6f9c', 0, TIP.PVC); parca(B, yuz(G2(5.5, 0.14), G2(3.35, 0.14)), 0, F.L, z + 0.55, z + 1.75, '#8d9297', 0, TIP.METAL); YUZ.kapi = { F, y: (h) => z + h }; } // ortaokulun kapı yanındaki tabelası
}
const mavi = (g, w, h, satir) => { dolgu(g, '#dfe6e6', 0, 0, w, h); dolgu(g, '#2f8fb3', 7, 7, w - 14, h - 14); g.fillStyle = '#eceade'; g.beginPath(); g.arc(h * 0.5, h / 2, h * 0.31, 0, 7); g.fill(); g.lineJoin = 'round'; for (const [t, y, px, x, en] of satir) { yazi(g, t, x, y, px, '#eef1f0', { en }); g.lineWidth = px * 0.1; g.strokeStyle = '#2b3438'; g.strokeText(t, x, y, en); g.fillText(t, x, y, en); } };
const levhalar = () => { const { on, alin, kapi } = YUZ; return [
  { F: on.F, s: [1.44, 5.5], y: [on.y(5.55), on.y(7)], o: 0.09, px: [716, 256], ciz: (g, w, h) => mavi(g, w, h, [['AĞRI MERKEZ', 52, 32, 456, 300], ['CUMHURİYET', 118, 80, 456, 480], ['İLKOKULU', 194, 80, 456, 400]]) },
  { F: alin.F, s: [alin.F.L / 2 - 1.72, alin.F.L / 2 + 1.72], y: [alin.y(2.6), alin.y(2.93)], o: 0.02, px: [716, 68], ciz: (g, w, h) => { dolgu(g, '#e9ecec', 0, 0, w, h); yazi(g, 'CUMHURİYET İLKOKULU', w / 2, h / 2 + 3, 66, '#3c86ab', { en: w - 12, kalin: 700 }); } },
  { F: kapi.F, s: [0.04, kapi.F.L - 0.04], y: [kapi.y(0.6), kapi.y(1.7)], o: 0.012, px: [360, 184], ciz: (g, w, h) => mavi(g, w, h, [['CUMHURİYET', 66, 46, 246, 200], ['ORTAOKULU', 120, 46, 246, 200]]) },
]; };
export const cumhuriyetilkKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_cumhuriyetilk', [['okullar', S(5, -8), (B) => { ilkokul(B); ortaokul(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'merkez_cumhuriyetilk', S(5, -8), zemin, levhalar(), { mobil, boy: 512 }); };
export const CUMHURIYETILK_OLCU = { TABAN, YURU: [[G(0, -5), G(0, -11), S(-2.3, 13), S(-2.3, 6.95)], [G2(0, -4.2), G2(0, -10), K(1.6, 8), K(-0.6, 8), K(-4, 8), K(-4.6, 6.5)], [K(-14, 8), K(-9.6, 8), K(-5, 8)]] };
