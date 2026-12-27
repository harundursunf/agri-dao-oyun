// Şehit Hikmet Koman İlkokulu (Ağrı Merkez, Abide Mahallesi): bej üç katlı yapı, ortada içeri çekik kahverengi giriş, tabelalı balkon, geniş koyu merdiven, üç kollu rampa, resimli mavi avlu duvarı (kodla çizim).
//   HIKMET_YER | hikmetVeri(sehir): dunyaKur'dan önce | hikmetBos(x, z) | hikmetKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun sitesindeki on altı fotoğraf (sehithikmetkomanilkokulu.meb.k12.tr, 2026-07; foto-merkez/okul2/hikmet-koman-ilk-1 aynı dizidendir). Cephe ölçüleri ön fotoğrafın kamera açısı çözülerek (hata 0,7 piksel), rampa ve kapanma duvarı duvar boyama fotoğrafından, avlu taşları, çizgiler, duvarlar ve kapı pencereden çekilmiş iki fotoğraftan; yer, çatı, çit, arka bahçe uydudan (±1 m).
//   Yerin kanıtı: merdiven yanları uydudaki gölgeden taşan iki uçla, kuzeybatı duvarı fotoğraftan hesaplanan çizgiyle yarım metre içinde tutuyor; sokak, köşedeki kapı, duvarın ardındaki uzun beyaz damlı yapı ve öndeki büyük ağaç da aynı yerde.
//   Avlunun kuzeydoğu duvarı uydudakinden 6 m içeride: yeni duvar (fotoğraflar) eski resimden sonra yapılmış. Ardındaki yeni gri bina uyduda yok, yeri ölçülemedi, çizilmedi.
// TAHMİN: arka ve yan cepheler, çatının yükselen bölümünün duvarları, arka bahçenin çiti. Duvar resimlerindeki çocuklar yüzsüz ve sade.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, dort, ara, duvarlar, kirma, izgara, camKapi, parca, pano, cokgen, serit, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, tel, kanat, rampa, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-345, -211], ACI = 140.5, W = cerceve(O, ACI), G = cerceve(W(13.1, 26.4), 72.2), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u güneybatıya, v kuzeybatıya (avluya); G: araba kapısı, +v sokağa
const KREM = '#d8c2b3', KAHVE = '#8a7068', TERRA = '#a97a64', SUB = '#84625a', KAPAK = '#c3bbae', DAM = '#7a6759', SACAK = '#454d57', DEMIR = '#26282b', GRANIT = ['#73777f', '#6c7078'];
const [U0, V0, U1, V1] = [-13.3, -10.3, 12.9, 6.3], SOL = -2.6, SAG = 5, VO = 5.3; // yapının dışı; orta bölüm SOL..SAG arasında 1 m içeride
const KB = 2.2, KH = 3.14, UZ = 9.2, T = KB - 0.03, VM = 7.95; // zemin kat, kat boyu, duvar; sahanlık kotu ve merdivenin başladığı yer
const CIZGI = [[U0, V1], [SOL, V1], [SOL, VO], [SAG, VO], [SAG, V1], [U1, V1], [U1, V0], [U0, V0]], dik = (a, b, c, d) => dunya(W, [a, b, c, d]);
const TABAN = { yapi: CIZGI.map((q) => W(...q)), teras: dik(U0, V1, 5.8, 12.6) };
const KD = [-14.6, 6.8], KU = [-12.6, 41.2], BA = [12, 29.3]; // resimli duvarların köşeleri
const KAMPUS = [KD, KU, BA, [14.2, 23.7], [16.4, 20], [18.4, 13.9], [20.4, 5.1], [23.5, -10.5], [17.6, -19.8], [-14.6, -21.3]].map((q) => W(...q));
const AVLU = [KD, KU, BA, [14.2, 23.7], [15.4, 19], [14.8, 8], [14.3, 4], [13, 4], [-13.4, 4]].map((q) => W(...q)), YOLCUK = [[14.5, -11.2], [17.5, -16.4], [-14.6, -17], [-14.6, -11.6]].map((q) => W(...q));
const YOL = [[-379.86, -220.55], G(0, 0), G(0, -3.4)], RAMPA = [-2.3, 2.3, -3.2, -5.7, -10.4], KOMSU = [[-16.5, -9.5], [-16.5, 6.5], [-44, 6.5], [-44, -9.5]].map((q) => W(...q));
const AGAC = [[16.4, 15.6, 2, 8.5], [18, 9.8, 2, 7], [7, 30.4, 2, 6], [-4, 35.2, 2, 7.5], [-9.3, 37.6, 2, 5], [21.2, -5.5, 2, 8], [-6, -19, 2, 3], [-11, -19.2, 2, 3.2], [2, -18.9, 2, 2.8]].map(([u, v, t, h]) => [...W(u, v), t, h]);
export const HIKMET_YER = [{ x: -355, z: -218, r: 45 }];
export const hikmetBos = (x, z) => x > -376 && x < -316 && z > -254 && z < -184 && icinde(x, z, KAMPUS);
export function hikmetVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezHikmet) return 0;
  for (const b of sehir.binalar) if (b.id === 'g-abide-79') b.p = yuvarla(KOMSU); // haritada okulla komşu tek katlı yapı tek binaydı: geriye komşu kalır
  const n = yerAc(sehir, 'hikmet', TABAN); duvarAyikla(sehir, hikmetBos); duvarKes(sehir, hikmetBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(YOLCUK), t: 'otopark' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 4.6, 'servis', { kose: 3 }); sehir.merkezHikmet = true; return n;
}

let ON = null; // levhaların yeri: çizimden sonra levhaKur okur
const kot = (B) => B.Y(...W(1.5, 13)) + 0.02; // bütün yapı ve avlu kotları buradan
function yapi(B) {
  const z0 = kot(B), y = (h) => z0 + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, F0 = (a, b) => yuz(W(...a), W(...b));
  const L = duvarlar(B, TABAN.yapi, y(KB), UZ, KREM, { borusuz: true }), pen = { kat: 3, kh: KH, P: 1.28, w: 0.84, h: 1.6, alt: 0.92, stil: 1, sove: KREM };
  L.forEach((F, i) => { const orta = i > 0 && i < 4; if (orta) pano(B, F, 0, F.L, y(KB + KH), y(KB + UZ), KAHVE, 0.012); else parca(B, F, 0, F.L, y(-1.6), y(1.82), SUB, 0.05); parca(B, F, 0, F.L, y(1.8), y(KB + (orta ? KH : 0.56)), orta ? KAHVE : KREM, 0.02); });
  izgara(B, L[0], { ...pen, n: 6, pay: 1.69 }); izgara(B, L[2], { ...pen, n: 6, pay: -0.04, atla: (s, k) => !k, sove: KAHVE }); izgara(B, L[4], { ...pen, n: 4, pay: 1.28 });
  izgara(B, L[6], { ...pen, n: 19, pay: 0.94, atla: (s) => Math.round((s - 0.94) / 1.28 - 0.5) % 5 === 4 }); for (const i of [5, 7]) izgara(B, L[i], { ...pen, n: 2, pay: (L[i].L - 2.56) / 2 });
  // doğrama: üstte vasistas, altta iki kanat; zemin katta ince demir parmaklık
  for (const [i, pay, n, k0] of [[0, 1.69, 6, 0], [2, -0.04, 6, 1], [4, 1.28, 4, 0], ...(B.mobil ? [] : [[5, 7.02, 2, 0], [6, 0.94, 19, 0], [7, 7.02, 2, 0]])]) for (let e = 0; e < n; e++) for (let k = k0; k < 3; k++) { if (i === 6 && e % 5 === 4) continue; const F = L[i], s = pay + 1.28 * (e + 0.5), h = KB + k * KH + 0.92; parca(B, F, s - 0.4, s + 0.4, y(h + 1.09), y(h + 1.15), '#eceae4', 0.02); parca(B, F, s - 0.03, s + 0.03, y(h + 0.03), y(h + 1.09), '#eceae4', 0.02);
    if (!B.mobil && !k && i < 5) { for (const d of [-0.28, -0.1, 0.1, 0.28]) parca(B, F, s + d - 0.007, s + d + 0.007, y(h), y(h + 1.6), '#3d3e40', 0.07, TIP.METAL); for (const d of [0.5, 1.06]) parca(B, F, s - 0.42, s + 0.42, y(h + d), y(h + d + 0.014), '#3d3e40', 0.07, TIP.METAL); } }
  for (const [a, b] of [[0.35, 1.94], [2.88, 4.5], [5.45, 7.05]]) { camKapi(B, L[2], a, b, y(KB), y(KB + 2.42), { cerceve: '#2f3234', kanat: 0.8 }); parca(B, L[2], a - 0.1, b + 0.1, y(KB + 2.42), y(KB + 2.55), '#6f5148', 0.05); }
  for (const [i, s, h] of [[0, 1.45, 5.25], [4, 6.15, 5]]) { const p = L[i].P(s, 0, 0.16); B.kutu(p[0], p[2], 0.24, 0.14, y(h), y(h + 0.42), '#77777a', { U: W.U, alt: true }); }
  { const p = L[0].P(0.12, 0, 0.09); B.boru([p[0], y(0), p[2]], [p[0], y(11.3), p[2]], 0.06, '#e6e5e2', { m: 5 }); }
  // çatı: ince koyu saçaklı kırma dam, arkada ortası yükselen kare bölüm
  kirma(B, W, [U0, V0, U1, V1], y(11.54), 0.72, 2.3, DAM, SACAK, '#cbbcaf'); const X = [-2, -10.2, 9, 0.4]; yuzler(dik(...X)).forEach((F) => parca(B, F, 0, F.L, y(11.6), y(14.1), '#7f6d60', 0)); kirma(B, W, X, y(14.3), 0.35, 1.5, '#6c5d53', SACAK); B.kutu(...W(10.4, -4), 0.4, 0.4, y(12), y(14.2), '#6b5f58', { U: W.U, ustRenk: '#3f3a37' });
  // tabelalı balkon: kiremit rengi korkuluk, açık renkli kapak
  { const [a, c, d] = [-2.85, 5.45, 7.6], alt = 4.85, ust = 6.15, k = 0.28, D = 5.36; const on = F0([a, d], [c, d]); parca(B, on, 0, on.L, y(alt), y(ust), TERRA, 0); ON = { F: on, y0: z0 };
    for (const F of [F0([a, V1], [a, d]), F0([c, d], [c, V1])]) parca(B, F, 0, F.L, y(alt), y(ust), TERRA, 0); for (const [r, h, n, t] of [[[a, V1, c, d], alt, ALT, '#a99a8d'], [[SOL, VO, SAG, V1], alt, ALT, '#a99a8d'], [[SOL, VO, SAG, d - k], D, UST, '#8d8881'], [[a, d - k, c, d], ust, UST, KAPAK], [[a, V1, a + k, d - k], ust, UST, KAPAK], [[c - k, V1, c, d - k], ust, UST, KAPAK]]) cokgen(B, [q(r[0], r[1], h), q(r[2], r[1], h), q(r[2], r[3], h), q(r[0], r[3], h)], t, n);
    if (!B.mobil) for (const F of [F0([c - k, d - k], [a + k, d - k]), F0([a + k, d - k], [a + k, V1]), F0([c - k, V1], [c - k, d - k])]) parca(B, F, 0, F.L, y(D), y(ust), TERRA, 0);
    for (const [u, h] of [[SOL - 0.18, ust], [SAG + 0.05, KB]]) B.kutu(...W(u, V1 + 0.14), 0.21, 0.15, y(h - 0.6), y(8.1), TERRA, { U: W.U }); // iki yanındaki dikmeler
    // sundurma: ortası yüksek, altı koyu sac
    const A = -3.05, C = 5.75, V = 8.05, m = 1.35, E = 7.95, Z = 8.65, e = 0.13; for (const [u, s] of [[A, -1], [C, 1]]) { cokgen(B, [q(u, VO, E), q(u, V, E), q(m, V, Z), q(m, VO, Z)], '#a4673f', UST, TIP.PVC); cokgen(B, [q(u, VO, E - e), q(u, V, E - e), q(m, V, Z - e), q(m, VO, Z - e)], '#2b2f34', ALT, TIP.PVC); cokgen(B, [q(u, V, E - e), q(m, V, Z - e), q(m, V, Z), q(u, V, E)], '#33383d', [W.V[0], 0, W.V[1]], TIP.PVC); cokgen(B, [q(u, V1, E - e), q(u, V, E - e), q(u, V, E), q(u, V1, E)], '#33383d', [W.U[0] * s, 0, W.U[1] * s], TIP.PVC); }
    for (const u of [a + 0.15, c - 0.15]) B.boru(q(u, d - 0.14, ust), q(u, d - 0.05, E + 0.02), 0.05, DEMIR, { m: 5 }); B.lamba.push(q(m, 7, alt - 0.1)); }
  // sahanlık ve geniş merdiven, iki yanda eğik kalın korkuluk
  cokgen(B, [q(-2.9, V1, T), q(5.2, V1, T), q(5.2, VM, T), q(-2.9, VM, T)], GRANIT[0], UST, TIP.SIVA); cokgen(B, [q(SOL, VO, T), q(SAG, VO, T), q(SAG, V1, T), q(SOL, V1, T)], GRANIT[0], UST, TIP.SIVA); yuruAlan(B, W, [-2.92, VO - 0.02, 5.22, VM], y(T));
  const m = merdiven(B, W, { u0: -2.2, u1: 5.2, v0: VM, ust: y(T), alt: B.Y(...W(1.5, 12.7)), bas: 0.37, renk: GRANIT, alin: '#51555d' }), h = (T - (B.Y(...W(1.5, 12.7)) - z0)) / m.n;
  if (!B.mobil) for (let i = 1; i < m.n; i++) for (let k = 0; k < 2; k++) { const u = -1.9 + ((i * 2.63 + k * 3.7) % 6.4), v = VM + (i - 1) * 0.37, r = [q(u, v + 0.03, T - h * i + 0.004), q(u + 0.6, v + 0.03, T - h * i + 0.004), q(u + 0.6, v + 0.34, T - h * i + 0.004), q(u, v + 0.34, T - h * i + 0.004)]; B.A.cok(r, '#a9abab', UST); } // araya serpilmiş açık renkli taşlar
  prizma(B, W, [[VM - 0.1, y(-1)], [12.75, y(-1)], [12.75, y(0.8)], [VM - 0.1, y(2.95)]], -2.9, -2.2, TERRA, { ust: KAPAK }); prizma(B, W, [[V1, y(-1)], [12.75, y(-1)], [12.75, y(0.8)], [VM - 0.2, y(3)], [V1, y(3)]], 5.2, 5.85, TERRA, { ust: KAPAK });
  for (const [u, b] of [[-2.55, VM - 0.1], [5.52, V1]]) B.engel.push([...W(u, b), ...W(u, 12.7), 0.3]); for (const u of [-2.36, 5.36]) korkuluk(B, [q(u, 12.6, 0.85), q(u, VM, 2.92)], { renk: DEMIR, h: 0.52, bar: [0.12, 1], adim: 0.75, engel: false });
  // üç kollu rampa: öndeki kol sokağa yakın uçtan sağa, ortadaki sola, arkadaki sahanlığa çıkar
  const yer = B.Y(...W(-9.9, 10.5)) - z0;
  const egim = (u0, u1, v0, v1, a, b) => { cokgen(B, [q(u0, v0, a), q(u1, v0, b), q(u1, v1, b), q(u0, v1, a)], '#a8a096', UST); yuruAlan(B, W, [u0 - 0.01, v0, u1 + 0.01, v1], (u) => y(a + (b - a) * Math.min(1, Math.max(0, (u - u0) / (u1 - u0))))); };
  egim(-9.9, -4.2, 9.4, 11.5, yer + 0.02, 0.75); egim(-4.2, -2.9, 7.85, 11.5, 0.75, 0.75); egim(-11.9, -4.2, 7.85, 9.4, 1.4, 0.75); egim(U0, -11.9, V1, 9.4, 1.4, 1.4); egim(-11.9, -2.9, V1, 7.85, 1.4, T);
  const pah = (v, N) => { for (let i = 1; i < N.length; i++) { const [a, ha] = N[i - 1], [b, hb] = N[i]; for (const [o, s] of [[0.09, 1], [-0.09, -1]]) cokgen(B, [q(a, v + o, -0.9), q(b, v + o, -0.9), q(b, v + o, hb), q(a, v + o, ha)], TERRA, [W.V[0] * s, 0, W.V[1] * s]); cokgen(B, [q(a, v - 0.13, ha + 0.01), q(b, v - 0.13, hb + 0.01), q(b, v + 0.13, hb + 0.01), q(a, v + 0.13, ha + 0.01)], KAPAK, UST); } };
  pah(11.5, [[-9.9, yer + 0.14], [-4.2, 0.87], [-2.9, 0.87]]); pah(9.4, [[U0 - 0.09, 1.5], [-11.9, 1.5], [-4.2, 0.87]]); pah(7.85, [[-11.9, 1.5], [-2.9, T + 0.1]]); { const F = F0([U0 - 0.09, V1], [U0 - 0.09, 9.49]); parca(B, F, 0, F.L, y(-0.9), y(1.5), TERRA, 0); }
  const ray = { renk: DEMIR, h: 0.95, bar: [0.38, 0.68, 1], adim: 1.7 }; korkuluk(B, [q(-9.9, 11.5, yer + 0.14), q(-4.2, 11.5, 0.87), q(-2.95, 11.5, 0.87)], ray); korkuluk(B, [q(U0, 6.45, 1.45), q(U0, 9.4, 1.5), q(-11.9, 9.4, 1.5), q(-4.2, 9.4, 0.87)], ray); korkuluk(B, [q(-11.9, 7.85, 1.5), q(-2.95, 7.85, T + 0.1)], ray);
  bayrak({ ...B, boru: (a, b, r, c, e) => B.boru(a, b, 0.06, c, { ...e, r2: 0.04 }), kutu: () => {} }, W(-3.06, 10.6), 8.3, 0.95, (ACI * Math.PI) / 180); // ince direk B.engel.push([...W(-3.06, 10.6), ...W(-3.05, 10.6), 0.1]);
}

const YESIL = '#5cab50', MAVI = '#62b1e2', TABA = '#ad6d4c', BY = 2.5, KES = [0, 512, 1024, 1367, 2048]; // avlu duvarının boyaları, boyu, resimli parçaların tuvaldeki sınırları (sahne tek parçada kalsın)
function avlu(B) {
  // beton duvar: 8–9 m'lik düz parçalar, zemine uyarak kademelenir; resim: yazılı levha, değilse üç boya kuşağı
  const duvar = (a, b, S, resim) => S.slice(1).map((s1, i) => { const p = ara(a, b, S[i] / S.at(-1)), r = ara(a, b, s1 / S.at(-1)), F = yuz(p, r), m = ara(p, r, 0.5), t = Math.min(B.Y(...p), B.Y(...r)); B.kutu(...m, F.L / 2, 0.1, t - 0.4, t + BY, '#a9a8a2', { U: F.d, ustRenk: '#bcbbb5' }); if (!resim) for (const [h0, h1, c] of [[-0.3, 0.48, TABA], [0.48, 0.85, YESIL], [0.85, BY, MAVI]]) B.A.cok(dort(F, 0, F.L, t + h0, t + h1, 0.115), c, F.n); return { F, t }; });
  ON.duvar = duvar(W(...KU), W(...KD), KES, true); duvar(W(...BA), W(...KU), [0, 1, 2, 3]); duvar(W(...KD), W(U0 + 0.1, KD[1]), [0, 1]); B.engel.push([...W(...KD), ...W(...KU), 0.12], [...W(...KU), ...W(...BA), 0.12], [...W(...KD), ...W(U0, KD[1]), 0.12]);
  // sokak yanı: alçak taş duvar üstünde demir parmaklık, köşede araba kapısı
  const N = { h: 1.85, dh: 0.85, kal: 0.3, duvar: '#8d857a', ust: '#9f978b', demir: '#2d2f32', adim: 2.6, ayak: { yari: 0.17, h: 1.95, renk: '#8d857a' } }; tel(B, [G(2.95, 0), ...KAMPUS.slice(4, 7)], N); tel(B, KAMPUS.slice(6), { ...N, ayak: null, ince: false, adim: 3.4 });
  for (const s of [-1, 1]) { const p = G(s * 2.95, 0), t = B.Y(...p); B.kutu(...p, 0.24, 0.24, t - 0.4, t + 2.3, '#8d857a', { U: G.U, ustRenk: '#a59d91' }); B.engel.push([...p, p[0] + 0.01, p[1], 0.28]); } rampa(B, G, RAMPA, 0.4, '#908e87');
  kanat(B, W(11.75, 28.95), W(9.35, 30), { demir: '#26282b', h: 1.9 }); kanat(B, W(14.05, 23.1), W(15.3, 20.95), { demir: '#26282b', h: 1.9 }); // kanatlar içeride duvara ve çite yaslı
  // kilit taşının iki kırmızı kuşağı ve oyun çizgileri
  serit(B, [[8.2, 6.6], [8.3, 14], [9.4, 22], [9.6, 29]].map((q) => W(...q)), 3.6, '#b08577', 0.035); serit(B, [[-6.4, 11.9], [-5.6, 17], [-3.8, 25], [-2.9, 34.3]].map((q) => W(...q)), 4, '#b08577', 0.035);
  if (!B.mobil) { const C = (a, b, e = 0.11, r = '#e6e6e0') => serit(B, [W(...a), W(...b)], e, r, 0.055), S = (t, v) => [6.1 - 11.1 * t - (v - 13.8) * 0.13 * (1 - t), v]; for (let i = 0; i <= 7; i++) for (const k of i % 7 ? [-0.012, 0.012] : [0]) C(S(i / 7 + k, 13.85), S(i / 7 + k, 19)); C(S(0, 13.8), S(1, 13.95));
    const K = [[-6.5, 27.7], [-11, 29.7], [-11.6, 25.2], [-7.2, 23.7]], o = [-9.1, 26.6]; K.forEach((a, i) => { const b = K[(i + 1) % 4], r = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; C(a, b); C(o, a); C(o, r); }); for (const u of [-9.1, -11.5]) for (let i = 0; i < 10; i++) C([u + (i % 2 ? 0.28 : -0.28), 22.8 - i * 0.74], [u + (i % 2 ? -0.28 : 0.28), 22.06 - i * 0.74]); }
  for (const [u, v] of [[-13.05, 11], [-13.2, 23], [-1.5, 35.2], [9.3, 30.1]]) { const p = W(u, v), t = B.Y(...p), c = W(u + (u < -10 ? 0.7 : 0), v - (u < -10 ? 0 : 0.7)); B.boru([p[0], t - 0.3, p[1]], [p[0], t + 6, p[1]], 0.055, '#a9adb0', { m: 5 }); B.boru([p[0], t + 5.9, p[1]], [c[0], t + 6.15, c[1]], 0.05, '#a9adb0', { m: 4 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.1]); B.lamba.push([c[0], t + 6.05, c[1]]); }
}

// avlu duvarının resmi: uzak köşeden okula doğru; x metre, y yerden metre
function resim(g, w, h, x0) {
  const S = h / BY, n = KES.at(-1), X = (m) => m * S - x0, Y = (m) => h - m * S, daire = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(X(x), Y(y), r * S, 0, 7); g.fill(); }, kutu = (x, y, a, b, c) => dolgu(g, c, X(x), Y(y + b), a * S, b * S);
  dolgu(g, MAVI, 0, 0, w, h); g.fillStyle = YESIL; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 6) g.lineTo(x, Y(0.86 + 0.09 * Math.sin((x + x0) * 1.7) * Math.sin((x + x0) * 0.31))); g.lineTo(w, h); g.fill(); dolgu(g, TABA, 0, Y(0.48), w, h);
  for (let k = 0; k * 0.9 < n / S; k++) { const x = 0.5 + k * 0.9 + 0.3 * Math.sin(k * 5.1); if ((x > 22.6 && x < 28.4) || x > 31) continue; const y = 0.98 + 0.12 * Math.sin(k * 3.3); for (let e = 0; e < 5; e++) daire(x + 0.06 * Math.cos(e * 1.26), y + 0.06 * Math.sin(e * 1.26), 0.045, ['#e0559a', '#e8c23a', '#d8473c', '#f0efe8'][k % 4]); daire(x, y, 0.035, '#f3d64c'); }
  // okuyan tırtıl, sayılı tırtıl
  for (const [x, y, r] of [[6.4, 1.15, 0.24], [6.2, 1.4, 0.2], [6.3, 1.7, 0.18]]) daire(x, y, r, '#4fae3d'); kutu(6.42, 1.32, 0.34, 0.22, '#e3c13a'); for (let k = 0; k < 9; k++) { const x = 7.8 + k * 0.34, y = 1.72 + 0.07 * Math.sin(k * 1.3); daire(x, y, 0.2, ['#f0cf35', '#e2703c', '#3f8fd0', '#58b04c', '#5f7f8c', '#7fb8c9', '#eeeae0', '#e6b93c', '#d9553f'][k]); if (k) yazi(g, String(k), X(x), Y(y), 0.26 * S, '#23262b'); }
  // kelebek, balonlu çocuklar ve dünya
  for (const s of [-1, 1]) { for (const [a, b, r, c] of [[0.42, 1.95, 0.34, '#efe9de'], [0.34, 1.35, 0.26, '#efe9de'], [0.44, 1.97, 0.2, '#c86a5a'], [0.34, 1.35, 0.13, '#6aa36a']]) daire(11.9 + s * a, b, r, c); } kutu(11.85, 1.15, 0.1, 0.95, '#3a3430');
  for (const [x, c] of [[14.2, '#d8473c'], [14.45, '#e8a23a'], [14.3, '#4f7fd0']]) daire(x, 2.05 + (x % 0.2), 0.13, c); [[14.8, 1.25, '#5a9a44'], [15.35, 1.45, '#b55a9c'], [15.85, 1.65, '#3f6fc0'], [16.35, 1.78, '#d65f86'], [16.85, 1.84, '#e0a63a'], [17.35, 1.72, '#e9e5da']].forEach(([x, y, c], k) => { kutu(x - 0.1, y, 0.2, 0.28, c); kutu(x - 0.08, y - 0.2, 0.06, 0.2, '#4a4f63'); kutu(x + 0.02, y - 0.2, 0.06, 0.2, '#4a4f63'); daire(x, y + 0.38, 0.12, ['#8a5c42', '#e7bd97'][k % 2]); });
  daire(16.8, 1.08, 0.56, '#2f6fc4'); for (const [a, b, r] of [[-0.22, 0.2, 0.2], [0.2, 0.08, 0.17], [-0.05, -0.28, 0.16], [0.3, -0.2, 0.1]]) daire(16.8 + a, 1.08 + b, r, '#57a046');
  // harf kulesi
  ['A', 'BC', 'DEF', 'GĞHI', 'İJKLM', 'NOÖPRS', 'ŞTUÜVYZ'].forEach((t, r) => [...t].forEach((c, k) => { const x = 21.1 + (k - t.length / 2) * 0.27, y = 2.12 - r * 0.215; kutu(x, y, 0.25, 0.2, ['#d8473c', '#3f8f4c', '#3f6fc0', '#e6b93c', '#7a4a34'][(r * 2 + k) % 5]); yazi(g, c, X(x + 0.125), Y(y + 0.09), 0.19 * S, '#f5f3ec'); }));
  // perdeli sahne: yazısı fotoğraftaki gibi
  kutu(23.3, 0.12, 4.2, 0.55, '#8f4a30'); for (let r = 0; r < 4; r++) kutu(23.3, 0.12 + r * 0.14, 4.2, 0.012, '#c98f6c'); kutu(23.3, 0.67, 4.2, 0.36, '#7a4526'); kutu(23.7, 1.03, 3.4, 1.42, '#4fa2e4'); for (const x of [23.3, 27.02]) { kutu(x, 0.72, 0.48, 1.76, '#a92d22'); for (const a of [0.1, 0.24, 0.38]) kutu(x + a, 0.72, 0.03, 1.76, '#7d1f18'); kutu(x, 1.38, 0.48, 0.06, '#e0b13c'); } for (let k = 0; k < 4; k++) { daire(23.82 + k * 1.05, 2.5, 0.5, '#a92d22'); daire(23.82 + k * 1.05, 2.53, 0.34, '#8d251c'); }
  for (const [x, y, c] of [[24.1, 1.75, '#e5e0d5'], [24.35, 1.85, '#d8473c'], [24.2, 1.5, '#e8b63a'], [26.45, 1.8, '#4f9a4c'], [26.7, 1.65, '#e8b63a'], [26.6, 1.95, '#c65a9c']]) daire(x, y, 0.12, c); yazi(g, 'Şehit Hikmet Koman', X(25.4), Y(1.72), 0.2 * S, '#14233f', { en: 1.9 * S }); yazi(g, 'İlkokulu', X(25.4), Y(1.48), 0.2 * S, '#14233f', { en: 1.9 * S });
  // ağaç
  kutu(29.22, 0.6, 0.22, 1.1, '#7a4a2c'); for (const [a, b, r] of [[0, 1.95, 0.5], [-0.5, 1.85, 0.36], [0.5, 1.85, 0.36], [0, 2.2, 0.4]]) daire(29.33 + a, b, r, a ? '#4f9a35' : '#62ad3f'); kutu(28.36, 1.0, 0.2, 0.28, '#3f6fc0'); kutu(28.38, 0.8, 0.06, 0.2, '#4a4f63'); kutu(28.48, 0.8, 0.06, 0.2, '#4a4f63'); daire(28.46, 1.4, 0.13, '#e7bd97'); kutu(28.33, 1.47, 0.26, 0.09, '#3f6fc0');
}
const levhalar = ({ F, y0, duvar }) => [
  { F, s: [0.85, 6.75], y: [y0 + 5.12, y0 + 6.18], o: 0.05, px: [1024, 184], ciz: (g, w, h) => { dolgu(g, '#2f86c4', 0, 0, w, h); g.fillStyle = '#e9eff5'; g.beginPath(); g.roundRect(18, 16, w - 36, h - 32, 68); g.fill(); g.fillStyle = '#e3c3c6'; g.beginPath(); g.arc(96, h / 2, 50, 0, 7); g.fill(); yazi(g, 'ŞEHİT HİKMET KOMAN İLKOKULU', 160, h / 2 + 10, 82, '#5b2f3c', { en: w - 230, hiza: 'left' }); } },
  ...duvar.map(({ F: D, t }, i) => ({ F: D, s: [0, D.L], y: [t, t + BY], o: 0.115, px: [KES[i + 1] - KES[i], 148], isiksiz: true, ciz: (g, w, h) => resim(g, w, h, KES[i]) })),
];
export const hikmetKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_hikmet', [['yapi', W(0, 0), yapi], ['avlu', W(0, 20), avlu]], zemin, mobil); return levhaKur(R, 'merkez_hikmet', O, zemin, levhalar(ON), { mobil, boy: 512 }); };
export const HIKMET_OLCU = { TABAN, YURU: [[G(0, -6), W(1.5, 20), W(1.5, 13.2), W(1.5, 7), W(1.5, 6)], [W(-11.2, 10.5), W(-3.6, 10.5), W(-3.65, 8.6), W(-12.6, 8.6), W(-12.6, 7.05), W(-2, 7.05)]] };
