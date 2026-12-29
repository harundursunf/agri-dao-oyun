// Ertuğrul Gazi Ortaokulu (Ağrı Merkez, kuzey): krem duvarlı, yüksek bodrumlu dört katlı yapı; ortası kiremit kırmızısı ve girintili, önünde basamaklı üç kemerli somon revak, üstünde sac sundurma, 3 m yükselen çarpık geniş merdiven (kodla çizim).
//   ERTUGRUL_YER | ertugrulVeri(sehir): dunyaKur'dan önce | ertugrulBos(x, z) | ertugrulKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
//   delikliYuz(B, F, …): pencereleri duvarın içine gömülü yüz.
// Kaynak: okulun sitesindeki 2017-11 tarihli cephe fotoğrafı (iletisim/kurumlar/foto-merkez/okul2/ertugrulgazi-1.jpg; agriertugrulgaziortaokulu.meb.k12.tr). Yer, taban, çatı, avlu ve kapı uydudan (Bing 19, ±1 m).
//   Yerin kanıtı: fotoğraf çözülünce (129 ölçü, ortalama sapma 0,8 piksel) ön yüz 23,5 m, saçak 15,9 m çıkıyor; ikisi de uydudaki çatı ve yatıklıkla tutuyor. Merdivenin sola kayan çarpık planı ile sundurma uyduda aynı yerde.
// TAHMİN: güney, batı ve kuzey yüzlerin pencereleri, güney yüzdeki baca (uyduda çatının güney kenarında koyu bir çıkıntı var), girişin fotoğrafta görünmeyen sağ bölümü, kuzey kapısının kendisi (merdiveni ve sundurması fotoğrafta), avlu duvarının biçimi, doğu kapısının kanatları.
//   Avlunun güneyindeki yeni kırmızı çatılı yapı yalnız daha yeni olan Esri karesinde var, ne olduğu bilinmiyor: çizilmedi. Tabeladaki amblem yerine boş daire var.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, kirma, camKapi, parca, cokgen, tekPencere, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, korkuluk, tel, kanat, rampa, terslik, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [-359.3, -2556.5], W = cerceve(O, -95), G = cerceve([-323.3, -2563], -90), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: doğu (ön) yüzün ortası, u kuzeye, v doğuya (avluya); G: doğudaki araba kapısı, +v dışarıya
const KREM = '#d7ccb7', KIZIL = '#8d5e51', SOMON = '#d2ab88', SOMONK = '#bf977a', TAS = '#a8997f', DAM = '#87423f', ALIN = '#d3c8b4', KENAR = '#6f3233', DUVARK = '#a3906f', BASA = '#cbc0aa', KOYU = '#2f2b29', DEMIR = '#3a3431';
// yükseklikler avlunun kotundan: giriş katı ZE, pencere altı S0 + kat · KH, boyu PH; duvar H'de biter
const H = 15.93, ZE = 2.75, S0 = 4.02, KH = 3.4, PH = 1.63, PW = 0.9, L = 11.77, C = 3.7, GIR = 0.88, SAC = 0.5, SUB = 1.1;
const PL = [[-L, 0, 'kanat'], [-C, 0], [-C, -GIR, 'orta'], [C, -GIR], [C, 0, 'kanat'], [L, 0, 'yan'], [L, -6.4], [11, -6.4, 'kuzey'], [11, -17.4, 'uc'], [3.3, -17.4], [3.3, -16.2, 'arka'], [-L, -16.2, 'guney']];
const RV = 4, RU = 4, TER = 6.15, RUST = 6.95, SOL = (v) => -3.72 - (v - RV) * 0.56, SAG = (v) => 3.72 - (v - RV) * 0.25, BAS = 0.32; // revak; merdivenin iki yanı aşağı doğru güneye kayar
const TABAN = { ana: PL.map(([u, v]) => W(u, v)), teras: [W(-RU, 0), W(-RU, RV), W(-6.8, 9.6), W(-6.8, 13.4), W(4, 13.4), W(RU, RV), W(RU, 0)], terasKuzey: dunya(W, [11, -9.1, 13.9, -0.6]) };
const KUZEY = [[-385.2, -2573.7], [-373, -2574.6], [-342, -2581.7], [-324.6, -2585.4]], DOGU = [[-324.6, -2585.4], [-324.4, -2573], G(3.4, 0)], DOGU2 = [G(-3.4, 0), [-323.2, -2540], [-323, -2522]], GUNEY = [[-323, -2522], [-342.6, -2520.6]], GUNEY2 = [[-349.2, -2520.2], [-387.4, -2519.2]], BATI = [[-387.4, -2519.2], [-386.6, -2543], [-385.2, -2573.7]];
const KAMPUS = [...KUZEY, ...DOGU.slice(1), ...DOGU2, ...GUNEY.slice(1), ...GUNEY2, BATI[1]];
const YOL = [[-312.6, -2561.6], [-317.6, -2562.5], G(0, 0), G(0, -2.6)];
const AGAC = [[-326.4, -2551, 0, 11.5], [-326.2, -2547, 0, 13], [-326.6, -2543, 0, 12], [-326.1, -2539, 0, 13.5], [-326.5, -2535, 0, 12.4], [-326.2, -2531, 0, 13.2], [-326.4, -2527, 0, 11.8], [-331.4, -2529, 2, 6.4], [-331, -2543.6, 2, 6], [-334.4, -2578.4, 2, 7.6], [-327.4, -2575.6, 2, 5.4]];
export const ERTUGRUL_YER = [{ x: -355, z: -2553, r: 44 }];
export const ertugrulBos = (x, z) => x > -388 && x < -322 && z > -2586 && z < -2518 && icinde(x, z, KAMPUS);
export function ertugrulVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezErtugrul) return 0; const n = yerAc(sehir, 'ertugrul', TABAN); duvarAyikla(sehir, ertugrulBos); duvarKes(sehir, ertugrulBos, 0.8);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(KAMPUS), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5, 'servis', { kose: 1.4 }); sehir.merkezErtugrul = true; return n;
}

const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);
// pencereleri duvara gömülü düz yüz. s0..s1 × alt..ust; SIRA: [{ y, h, w, S: [orta, …], bos }] alttan üste, dünya kotu; der gömme payı; ic kovuğun rengi; vas: üst camın payı (0: tek parça); bos: yalnız delik
export function delikliYuz(B, F, { s0 = 0, s1 = F.L, alt, ust, renk, SIRA, der = 0.2, ic = renk, esik = '#d8d1c2', vas = 0.38, cerceve: cer = '#f1efe9', o = 0, tip = TIP.SIVA, stil = 1 }) {
  if (B.mobil) { parca(B, F, s0, s1, alt, ust, renk, o, tip); for (const { y, h, w, S } of SIRA) for (const s of S) tekPencere(B, F, s, y, w, h, { stil, cerceve: cer, o: o + 0.03, sadeCam: true }); return; }
  let y0 = alt; for (const { y, h, w, S, bos } of SIRA) {
    parca(B, F, s0, s1, y0, y, renk, o, tip); let a = s0; for (const s of S) { parca(B, F, a, s - w / 2, y, y + h, renk, o, tip); a = s + w / 2; } parca(B, F, a, s1, y, y + h, renk, o, tip); y0 = y + h;
    for (const s of S) { const l = s - w / 2, r = s + w / 2, d = o - der, dy = [F.d[0], 0, F.d[1]]; cokgen(B, [F.P(l, y, o), F.P(l, y, d), F.P(l, y + h, d), F.P(l, y + h, o)], ic, dy); cokgen(B, [F.P(r, y, o), F.P(r, y, d), F.P(r, y + h, d), F.P(r, y + h, o)], ic, dy.map((v) => -v)); cokgen(B, [F.P(l, y + h, o), F.P(r, y + h, o), F.P(r, y + h, d), F.P(l, y + h, d)], ic, ALT); if (bos) continue;
      parca(B, F, l - 0.04, r + 0.04, y - 0.06, y, esik, o + 0.05, TIP.PVC); cokgen(B, [F.P(l - 0.04, y, o + 0.05), F.P(r + 0.04, y, o + 0.05), F.P(r + 0.04, y, d), F.P(l - 0.04, y, d)], esik, UST, TIP.PVC);
      const k = vas ? h * (1 - vas) : h; tekPencere(B, F, s, y, w, k, { stil, cerceve: cer, o: d + 0.02, sadeCam: true }); if (vas) tekPencere(B, F, s, y + k, w, h - k, { stil: 3, cerceve: cer, o: d + 0.02, sadeCam: true }); }
  }
  parca(B, F, s0, s1, y0, ust, renk, o, tip);
}
// basamaklı kemerin köşeleri: orta m, yarı en w, alttan y0; yan duvar yk'da biter, dört basamakla tepeye çıkar
const basamakli = (m, w, y0, yk) => { const K = [[w, 0.14], [w * 0.7, 0.3], [w * 0.4, 0.46], [w * 0.14, 0.58]]; return { m, w, y0, yk, K }; };
// F yüzünün s0..s1 × alt..ust alanında basamaklı kemer deliği; der: duvarın kalınlığı
function kemerliPano(B, F, s0, s1, alt, ust, { m, w, y0, yk, K }, renk, o, der, ic) {
  parca(B, F, s0, m - w, alt, ust, renk, o); parca(B, F, m + w, s1, alt, ust, renk, o); if (y0 > alt) parca(B, F, m - w, m + w, alt, y0, renk, o); const n = B.mobil ? [K[0], K[2]] : K, dy = [F.d[0], 0, F.d[1]];
  n.forEach(([x, h], i) => { const son = i === n.length - 1, x1 = son ? 0 : n[i + 1][0]; for (const t of [-1, 1]) { const a = m + t * x, b = m + t * x1; parca(B, F, Math.min(a, b), Math.max(a, b), yk + h, ust, renk, o); if (!B.mobil) { const h0 = i ? n[i - 1][1] : -(yk - y0); cokgen(B, [F.P(a, yk + h0, o), F.P(a, yk + h, o), F.P(a, yk + h, o - der), F.P(a, yk + h0, o - der)], ic, dy.map((v) => -v * t)); cokgen(B, [F.P(a, yk + h, o), F.P(b, yk + h, o), F.P(b, yk + h, o - der), F.P(a, yk + h, o - der)], ic, ALT); } } });
}

let LEV = null; // tabelanın yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const zt = B.Y(...W(0, 7)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, ince = !B.mobil, Y = yuzler(TABAN.ana), tur = (t) => Y.filter((_, i) => PL[i][2] === t);
  const sira = (S, kat = [0, 1, 2, 3], w = PW) => kat.map((k) => ({ y: y(S0 + k * KH), h: PH, w, S })), govde = (F, SIRA, renk = KREM) => delikliYuz(B, F, { alt: y(-0.8), ust: y(H), renk, SIRA });
  // taş kaplı alçak subasman ve ikinci kat üstündeki ince derz
  const giyim = (F, a = 0, b = F.L) => { parca(B, F, a - 0.04, b + 0.04, y(-0.9), y(SUB), TAS, 0.04, TIP.TAS); if (!ince) return; cokgen(B, [F.P(a - 0.04, y(SUB), 0.04), F.P(b + 0.04, y(SUB), 0.04), F.P(b, y(SUB), 0), F.P(a, y(SUB), 0)], '#b7a98f', UST); parca(B, F, a, b, y(9.37), y(9.41), '#b3a587', 0.004); };
  Y.forEach((F) => B.engel.push([...F.a, ...F.b, 0.15]));
  // ön yüz: iki kanatta beşer pencere, girintili kızıl ortada altışar
  const D = [0, 1, 2, 3, 4].map((i) => 0.404 + PW / 2 + i * 1.275), [K1, K2] = tur('kanat'); govde(K1, sira(D.map((d) => K1.L - d).reverse())); govde(K2, sira(D)); giyim(K1); giyim(K2);
  { const F = tur('orta')[0], S = [0, 1, 2, 3, 4, 5].map((i) => C + (i - 2.5) * 1.24); delikliYuz(B, F, { alt: y(TER), ust: y(H), renk: KIZIL, SIRA: sira(S, [1, 2, 3]), ic: '#824a3e' }); parca(B, F, 0, F.L, y(-0.5), y(TER), SOMON, 0);
    for (const i of [1, 3]) parca(B, Y[i], 0, Y[i].L, y(-0.5), y(H), i === 1 ? '#7e463b' : KIZIL, 0); giris(B, F, { y, q, ince }); }
  // öbür yüzler: kuzeydoğu köşesinin dar pencereleri, batıda sınıf pencereleri, güneyde koridor ucu
  for (const F of tur('yan')) { govde(F, sira([F.L * 0.36], [1, 2, 3])); giyim(F); } for (const F of tur('kuzey')) { govde(F, sira([5.2, 6.475, 7.75])); giyim(F); } for (const F of tur('uc')) { govde(F, sira([1.3, 2.575, 3.85, 5.125, 6.4])); giyim(F); }
  for (const F of tur('arka')) { govde(F, sira([1.4, 2.675, 3.95, 5.9, 7.175, 8.45, 9.725, 11.7, 12.975, 14.25])); giyim(F); } for (const F of tur('guney')) { govde(F, sira([4.1, 9, 10.275])); giyim(F); }
  for (const i of [6, 9]) { govde(Y[i], []); giyim(Y[i]); }
  // yer yer paslı projektörler
  if (ince) for (const [F, s] of [[K2, K2.L - 0.12], [K1, 0.5]]) { const p = F.P(s, 0, 0.3); B.kutu(p[0], p[2], 0.05, 0.3, y(4.66), y(4.7), DEMIR, { U: F.d, alt: true }); const r = F.P(s, 0, 0.62); B.kutu(r[0], r[2], 0.16, 0.07, y(4.55), y(4.78), '#4a4a4a', { U: F.d, alt: true }); }

  // alçak kırma çatılar: ana gövde, kuzeybatı kolu, kuzeydoğu köşesi (uydudaki mahya ve dereler); saçak alnı iki sıra açık renk silme, üstünde ince kırmızı kenar
  const eg = 0.3, R = [[-L, -16.2, 11, 0], [3.3, -17.4, 11, -3], [2, -6.4, L, 0]]; R.forEach(([a, b, c, d], i) => { const t = y(H + 0.42 + i * 0.012); kirma({ ...B, mobil: true }, W, [a, b, c, d], t, SAC, (Math.min(c - a, d - b) / 2 + SAC) * eg, DAM, ALIN, '#cfc4ae');
    if (ince) yuzler(dunya(W, [a - SAC, b - SAC, c + SAC, d + SAC])).forEach((F) => { parca(B, F, 0, F.L, t - 0.07, t + 0.01, KENAR, 0.02, TIP.PVC); parca(B, F, 0, F.L, t - 0.17, t - 0.13, '#98897a', 0.004, TIP.PVC); }); });
  if (ince) for (const F of [K1, K2, ...tur('yan'), ...tur('guney')]) parca(B, F, 0, F.L, y(H - 0.02), y(H + 0.2), '#e0d8c6', 0.16, TIP.PVC);
  B.kutu(...W(-L - 0.42, -9.4), 0.42, 0.5, y(-0.5), y(18.1), '#8f5146', { U: W.U }); B.kutu(...W(-L - 0.42, -9.4), 0.52, 0.6, y(18.1), y(18.45), '#2e2a29', { U: W.U, alt: true }); nokta(B, W(-L - 0.42, -9.4), 0.55); // güney yüzdeki baca
  revak(B, { y, q, ince }); on(B, { y, q, ince, zt }); kuzeyKapi(B, { y, q, ince, zt });
  bayrak(B, W(-7.7, 12.6), 9.2, 1, 0.7); nokta(B, W(-7.7, 12.6), 0.72);
}

// kapı duvarı: iki koyu çift kanatlı kapı, sağda pencere; döşeme ve revağın tavanı
function giris(B, F, { y, q, ince }) {
  parca(B, F, 0, F.L, y(ZE), y(ZE + 0.95), DUVARK, 0.012); for (const s of [C - 2.3, C + 0.33]) { parca(B, F, s - 0.64, s + 0.64, y(ZE), y(ZE + 2.95), KOYU, 0.02, TIP.PVC); camKapi(B, F, s - 0.58, s + 0.58, y(ZE + 0.02), y(ZE + 2.35), { cerceve: '#5a4636', kanat: 0.58, o: 0.04 }); if (ince) parca(B, F, s - 0.58, s + 0.58, y(ZE), y(ZE + 0.85), '#46372d', 0.045, TIP.PVC); }
  tekPencere(B, F, C + 2.6, y(S0), PW, PH, { stil: 1, o: 0.03, sadeCam: true });
  cokgen(B, [q(-RU, 0, ZE), q(RU, 0, ZE), q(RU, RV + 0.1, ZE), q(-RU, RV + 0.1, ZE)], '#b5a88e', UST, TIP.PVC); cokgen(B, [q(-C, -GIR, ZE), q(C, -GIR, ZE), q(C, 0, ZE), q(-C, 0, ZE)], '#a99c84', UST, TIP.PVC); yuruAlan(B, W, [-3.95, -GIR - 0.05, 3.95, RV + 0.12], y(ZE));
  cokgen(B, [q(-RU, -GIR, TER - 0.12), q(RU, -GIR, TER - 0.12), q(RU, RV - 0.1, TER - 0.12), q(-RU, RV - 0.1, TER - 0.12)], '#cfa27a', ALT); cokgen(B, [q(-RU, -GIR, TER), q(RU, -GIR, TER), q(RU, RV - 0.1, TER), q(-RU, RV - 0.1, TER)], '#9d9384', UST, TIP.PVC); B.lamba.push(q(0, 2, TER - 0.3));
}

// somon revak: önde dört ayak arasında basamaklı üç kemer, yanlarda birer kemer; üstü parapetli teras, terasın üstünde sac sundurma
function revak(B, { y, q, ince }) {
  const F = yuz(W(-RU, RV), W(RU, RV)), s = (u) => u + RU, AY = [[-4, -3.58], [-1.44, -0.98], [0.98, 1.44], [3.58, 4]], PAN = [[-3.58, -1.44], [-0.98, 0.98], [1.44, 3.58]], YK = 5.02, der = 0.24;
  for (const [a, b] of AY) { parca(B, F, s(a), s(b), y(ZE - 0.3), y(TER), SOMON, 0); parca(B, F, s(a), s(b), y(ZE - 0.02), y(ZE + 0.95), DUVARK, 0.02); for (const [u, t] of [[a, -1], [b, 1]]) { if (Math.abs(u) > 3.9) continue; const f = t < 0 ? yuz(W(u, RV - der), W(u, RV)) : yuz(W(u, RV), W(u, RV - der)); parca(B, f, 0, der, y(ZE), y(TER), SOMONK, 0); } B.engel.push([...W(a + 0.15, RV - 0.2), ...W(b - 0.15, RV - 0.2), 0.16]); }
  for (const [a, b] of PAN) { const k = basamakli(s((a + b) / 2), 0.74, y(ZE - 0.2), y(YK)); kemerliPano(B, F, s(a), s(b), y(ZE - 0.2), y(TER), k, SOMON, -der, 0.22, SOMONK); for (const [c, d] of [[a, (a + b) / 2 - 0.74], [(a + b) / 2 + 0.74, b]]) { parca(B, F, s(c), s(d), y(ZE - 0.02), y(ZE + 0.95), DUVARK, -der + 0.015); B.engel.push([...W(c, RV - 0.35), ...W(d, RV - 0.35), 0.12]); }
    if (ince) cokgen(B, [q(a, RV, TER), q(b, RV, TER), q(b, RV - der, TER), q(a, RV - der, TER)], SOMONK, ALT); }
  parca(B, F, 0, F.L, y(TER), y(RUST), SOMON, 0); // kiriş ve parapet
  for (const t of [-1, 1]) { const f = t > 0 ? yuz(W(RU, RV), W(RU, 0)) : yuz(W(-RU, 0), W(-RU, RV)), m = t > 0 ? RV - 2.2 : 2.2; kemerliPano(B, f, 0, f.L, y(ZE + 0.95), y(RUST), basamakli(m, 0.95, y(ZE + 0.95), y(YK - 0.2)), t > 0 ? '#c99a70' : SOMON, 0, 0.25, SOMONK); parca(B, f, 0, f.L, y(-0.8), y(ZE + 0.95), DUVARK, 0); B.engel.push([...f.a, ...f.b, 0.16]);
    const g = t > 0 ? yuz(W(RU - 0.25, 0), W(RU - 0.25, RV)) : yuz(W(-RU + 0.25, RV), W(-RU + 0.25, 0)), mg = t > 0 ? 2.2 : RV - 2.2; parca(B, g, 0, g.L, y(ZE), y(ZE + 0.95), DUVARK, 0); if (ince) kemerliPano(B, g, 0, g.L, y(ZE + 0.95), y(TER - 0.12), basamakli(mg, 0.95, y(ZE + 0.95), y(YK - 0.2)), SOMONK, 0, 0.01, SOMONK); parca(B, g, 0, g.L, y(TER), y(RUST), SOMONK, 0); cokgen(B, [q(t * RU, 0, RUST), q(t * RU, RV, RUST), q(t * (RU - 0.25), RV, RUST), q(t * (RU - 0.25), 0, RUST)], '#b98f68', UST); }
  parca(B, yuz(W(RU, RV - 0.22), W(-RU, RV - 0.22)), 0, 2 * RU, y(TER), y(RUST), SOMONK, 0); cokgen(B, [q(-RU, RV, RUST), q(RU, RV, RUST), q(RU, RV - 0.22, RUST), q(-RU, RV - 0.22, RUST)], '#b98f68', UST);
  LEV = { F, s: [s(-1.78), s(1.32)], y: [y(6), y(6.99)] };
  // sac sundurma: duvarda 9,98, önde 9,3 m; dört ince direk, yanlarda kafes kiriş
  const V = 4.15, U = 4.05, SAC2 = '#5f4a40', h = (v) => 9.98 - (v * 0.68) / V, K = [[-U, 0], [U, 0], [U, V], [-U, V]]; for (const [d, e] of [[UST, 0.05], [ALT, 0]]) cokgen(B, K.map(([u, v]) => q(u, v, h(v) + e)), e ? '#7a6253' : '#3b2f2a', d, TIP.SAC); cokgen(B, [q(-C, -GIR, 10), q(C, -GIR, 10), q(C, 0, 9.98), q(-C, 0, 9.98)], '#7a6253', UST, TIP.SAC); cokgen(B, [q(-C, -GIR, 9.96), q(C, -GIR, 9.96), q(C, 0, 9.94), q(-C, 0, 9.94)], '#3b2f2a', ALT);
  { const f = yuz(W(-U, V), W(U, V)); parca(B, f, 0, f.L, y(9.2), y(9.36), SAC2, 0.01, TIP.PVC); } const cu = (a, b, r = 0.028) => B.boru(a, b, r, DEMIR, { m: ince ? 5 : 3, G: B.M });
  for (const u of [-3.5, 0.15, 3.75]) cu(q(u, RV - 0.1, RUST - 0.05), q(u, RV - 0.1, h(RV) - 0.02), 0.035); for (const u of ince ? [-U + 0.1, -2, 0, 2, U - 0.1] : [-U + 0.1, U - 0.1]) { cu(q(u, 0.02, 8.9), q(u, V - 0.05, h(V) - 0.04)); if (Math.abs(u) > 3) { cu(q(u, 0.05, 8.9), q(u, 0.05, 9.95)); if (ince) for (let i = 0; i < 6; i++) { const a = i * 0.62, b = a + 0.31, c = b + 0.31, al = (v) => 8.9 + (v * (h(V) - 8.94)) / V; cu(q(u, a, al(a)), q(u, b, h(b)), 0.014); cu(q(u, b, h(b)), q(u, c, al(c)), 0.014); } } }
}

// önde aşağı doğru genişleyip güneye kayan merdiven, iki yanında eğik kalın duvar; dibinde bir basamaklık döşeme
function on(B, { y, q, ince, zt }) {
  const n = 17, d = ZE / n, v0 = RV + 0.1, uc = v0 + (n - 1) * BAS, Vp = [W.V[0], 0, W.V[1]], t = terslik(W), DOS = 0.13;
  for (let i = 0; i < n; i++) { const v = v0 + i * BAS, h1 = ZE - d * i, h2 = h1 - d; if (i) B.A.cok([q(SOL(v - BAS), v - BAS, h1), q(SAG(v - BAS), v - BAS, h1), q(SAG(v), v, h1), q(SOL(v), v, h1)], i & 1 ? BASA : '#c1b59e', UST); B.A.cok([q(SOL(v), v, h2 - (i === n - 1 ? 0.3 : 0)), q(SAG(v), v, h2 - (i === n - 1 ? 0.3 : 0)), q(SAG(v), v, h1), q(SOL(v), v, h1)], '#85785f', Vp); }
  const f = (x, z) => { const [u, v] = t(x, z); if (v <= v0 || v > 13.2) return null; if (v > uc) return u > -6.8 && u < 4 ? zt + DOS : null; return u > SOL(v) - 0.1 && u < SAG(v) + 0.1 ? y(ZE - d * Math.min(n - 1, Math.ceil((v - v0) / BAS))) : null; }; f.yer = [W(0, 6), W(-3, 9), W(2, 9), W(-5, 11), W(2, 11.5)]; B.yuru.push(f);
  B.kutu(...W(-1.4, (uc + 13.2) / 2), 5.4, (13.2 - uc) / 2, y(-0.4), y(DOS), '#b9ae99', { U: W.U });
  for (const [U, s] of [[SOL, -1], [SAG, 1]]) { const e = uc + 0.12, k = 0.17 * s, A = (v, h, i) => q(U(v) + (i ? 2 * k : 0), v, h), ust = (v) => (v < RV ? 3.75 : 3.75 - ((v - RV) * 2.62) / (e - RV)); // iç ve dış yüz, sırt, uç
    for (const [i, r] of [[0, DUVARK], [1, '#9b8868']]) cokgen(B, [A(RV, -0.6, i), A(e, -0.6, i), A(e, ust(e), i), A(RV, ust(RV), i)], r, [W.U[0] * (i ? s : -s), 0, W.U[1] * (i ? s : -s)]); cokgen(B, [A(RV, ust(RV), 0), A(e, ust(e), 0), A(e, ust(e), 1), A(RV, ust(RV), 1)], '#c9bda3', UST); cokgen(B, [A(e, -0.6, 0), A(e, -0.6, 1), A(e, ust(e), 1), A(e, ust(e), 0)], '#ab9a7b', Vp); B.engel.push([...W(U(RV) + k, RV), ...W(U(e - 0.1) + k, e - 0.1), 0.17]); }
  const p = [[-7.0, 0.1], [-12.4, 0.1], [-12.4, 3.6], [-7, 3.6]].map(([u, v]) => W(u, v)); B.yama([p[1], p[2], p[3], p[0]], 0.05, '#cdc2ad'); // güney kanadın dibindeki açık renk beton (uydu)
}

// kuzey yüz boyunca arkaya çıkan ikinci merdiven, sahanlığı, küçük sundurması ve kapısı
function kuzeyKapi(B, { y, q, ince, zt }) {
  const u0 = L + 0.04, u1 = 13.5, v0 = -5.7, m = merdiven(B, W, { u0, u1, v0, ust: y(ZE), alt: zt, bas: 0.3, renk: ['#a89c85', '#9d917a'], alin: '#81755f' }), e = m.uc + 0.25, F = yuzler(TABAN.ana)[7];
  cokgen(B, [q(11, -9, ZE), q(u1, -9, ZE), q(u1, v0, ZE), q(11, v0, ZE)], '#a39780', UST, TIP.PVC); yuruAlan(B, W, [11, -9, u1 + 0.02, v0 + 0.02], y(ZE)); // sahanlık
  const D = [[-9.2, 3.65], [v0, 3.65], [e, 1.05]], d = u1 + 0.32; for (let i = 1; i < 3; i++) { const [a, ha] = D[i - 1], [b, hb] = D[i]; for (const [u, s, r] of [[u1, -1, '#9b8868'], [d, 1, DUVARK]]) cokgen(B, [q(u, a, -0.6), q(u, b, -0.6), q(u, b, hb), q(u, a, ha)], r, [W.U[0] * s, 0, W.U[1] * s]); cokgen(B, [q(u1, a, ha), q(u1, b, hb), q(d, b, hb), q(d, a, ha)], '#c3b69a', UST); }
  cokgen(B, [q(u1, e, -0.6), q(d, e, -0.6), q(d, e, 1.05), q(u1, e, 1.05)], DUVARK, [W.V[0], 0, W.V[1]]); B.engel.push([...W(u1 + 0.16, -9), ...W(u1 + 0.16, e - 0.1), 0.17]);
  B.kutu(...W((11 + d) / 2, -9.12), (d - 11) / 2, 0.12, y(-0.6), y(3.65), DUVARK, { U: W.U }); B.engel.push([...W(11, -9.12), ...W(d, -9.12), 0.14]);
  const s = 1.3; parca(B, F, s - 0.66, s + 0.66, y(ZE), y(ZE + 2.45), KOYU, 0.02, TIP.PVC); camKapi(B, F, s - 0.6, s + 0.6, y(ZE + 0.02), y(ZE + 2.4), { cerceve: '#5a4636', kanat: 0.6, o: 0.04 });
  for (const [n, h, r] of [[UST, 0.04, '#7a6253'], [ALT, 0, '#3b2f2a']]) cokgen(B, [F.P(0.1, y(6.05 + h), 0), F.P(2.5, y(6.05 + h), 0), F.P(2.5, y(5.5 + h), 1.5), F.P(0.1, y(5.5 + h), 1.5)], r, n, TIP.SAC); if (ince) for (const c of [0.2, 2.4]) { B.boru(F.P(c, y(5.35), 0.02), F.P(c, y(5.48), 1.45), 0.02, DEMIR, { m: 4, G: B.M }); B.boru(F.P(c, y(5.35), 0.02), F.P(c, y(6), 0.02), 0.02, DEMIR, { m: 4, G: B.M }); }
}

function avlu(B) {
  const ince = !B.mobil, T = { duvar: '#a99e8c', ust: '#bdb3a2', dh: 0.7, h: 1.65, demir: '#454b49', adim: 3, ince: false }, D = (P) => { for (let i = 1; i < P.length; i++) B.duvar(P[i - 1], P[i], 1.55, 0.22, '#a99e8c', { ust: '#bdb3a2' }); };
  D(KUZEY); D(DOGU); D(DOGU2); D(BATI); D(GUNEY); D(GUNEY2);
  for (const s of [-3.4, 3.4]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.24, 0.24, g - 0.5, g + 2, '#b4a894', { U: G.U }); B.kutu(...p, 0.31, 0.31, g + 2, g + 2.12, '#8f8574', { U: G.U, alt: true }); nokta(B, p, 0.26); }
  kanat(B, G(-3.35, -0.35), G(-5.9, -0.6), { h: 1.7, demir: '#3d4443' }); kanat(B, G(3.35, -0.35), G(5.9, -0.6), { h: 1.7, demir: '#3d4443' }); rampa(B, G, [-2.5, 2.5, -2.4, -5.1, -9.6]); // kanatlar avlu duvarına yaslı açık durur
  // kilit taşlı avlu ve ortasındaki oyun alanının soluk çizgileri (uydu)
  const ya = (...P) => B.yama(P, 0.03, '#a89c8a', { adim: ince ? 7 : 16 }); ya([-385.4, -2573.5], [-372.8, -2574.4], [-372.8, -2519.9], [-387.2, -2519.4]); ya([-373, -2574.4], [-341.9, -2581.4], [-341.9, -2520.7], [-373, -2519.9]); ya([-342.1, -2581.4], [-324.7, -2585.1], [-323.1, -2522.2], [-342.1, -2520.7]);
  if (ince) { const K = cerceve([-338.6, -2561.5], -90), c = (a, b) => B.yama([K(a[0], a[1]), K(b[0], a[1]), K(b[0], b[1]), K(a[0], b[1])], 0.055, '#d6cebd', { adim: 6 }); for (const v of [-4.5, 4.4]) c([-9, v], [9, v + 0.1]); for (const u of [-9, -0.05, 8.9]) c([u, -4.5], [u + 0.1, 4.5]); }
}
const levhalar = () => [{ F: LEV.F, s: LEV.s, y: LEV.y, o: 0.06, px: [1000, 320], isiksiz: true, ciz: (g, w, h) => {
  dolgu(g, '#e9edf0', 0, 0, w, h); dolgu(g, '#4c97c9', 9, 9, w - 18, h - 18); g.fillStyle = '#e6eaec'; g.beginPath(); g.arc(152, h / 2, 112, 0, 7); g.fill(); g.strokeStyle = '#8fb8d2'; g.lineWidth = 6; g.beginPath(); g.arc(152, h / 2, 84, 0, 7); g.stroke();
  yazi(g, 'T.C. AĞRI', 300, 62, 40, '#24435c', { hiza: 'left', kalin: 600 }); yazi(g, 'ERTUĞRUL GAZİ', 288, 142, 104, '#1f2a33', { hiza: 'left', en: w - 316 }); yazi(g, 'ORTAOKULU', 288, 244, 104, '#1f2a33', { hiza: 'left', en: w - 316 }); } }];
export const ertugrulKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_ertugrul', [['okul', O, yapi], ['avlu', [-345, -2553], avlu]], zemin, mobil); return levhaKur(R, 'merkez_ertugrul', O, zemin, levhalar(), { mobil, boy: 512 }); };
export const ERTUGRUL_OLCU = { TABAN, YURU: [[G(0, -3), G(0, -14), W(-1.4, 15), W(-1.4, 9), W(0, 5), W(0.33, 0)], [W(-1.4, 15), W(10, 6), W(12.6, 1.5), W(12.6, -8)], [W(-1.4, 15), W(-12, 15.5), W(-15, 6), W(-15, -18), W(8, -20.5), W(17, -14), W(17, 2)]] };
