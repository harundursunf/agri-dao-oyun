// Naci Gökçe Anadolu Lisesi (Ağrı Merkez, Hürriyet Mahallesi, 1235. Sokak): iki alt katı gri, iki üst katı krem dört katlı yapı, çatıda geride duran beşinci kat, sarı üçgen alınlıklı giriş sundurması; sokakta sarı kemerli eski bahçe kapısı (kodla çizim).
//   NACIGOKCE_YER | nacigokceVeri(sehir): dunyaKur'dan önce | nacigokceBos(x, z) | nacigokceKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: giriş, pencere, renk ve kat düzeni ile sundurma okulun fotoğraflarından (iletisim/kurumlar/foto-merkez 40; üst katlar 05'in sağ kenarı), kemerli kapı ve taş duvar 05'ten (nacigokceanadolulisesi.meb.k12.tr); yer, taban, dam, avlu, çim, yollar uydudan (±2 m).
//   Yerin kanıtı: 05 ve 41'deki sarı-bordo kuşaklı eski yapı 2023'te yıkıldı (uydu arşivi), yerinde çim var; o yüzden çizilmedi. 40'taki camlarda eski yapının taş kalkanı yansıyor: bugünkü okul onun doğusundaki yapıdır, giriş batı yüzünde.
// TAHMİN: girişin batı yüzündeki yeri (±3 m), güney, doğu ve kuzey yüzler, çatıdaki kuzey bölümü, araba kapısının biçimi, kulübe. Kemerin eski yapı yıkıldıktan sonra durduğu uydudaki gölgesinden.
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, kirma, camKapi, parca, cokgen, tekPencere, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { duvarKaydet } from './tutak-cephe.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { yuruAlan, tel, kanat, kulube, rampa, ladin, merkezMi, yuvarla, yolEkle } from './okul-ortak.js';

const O = [562.8, -694.4], W = cerceve(O, 93), G = cerceve([540.8, -630], 1), A = cerceve([503.4, -632], 5), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u güneye, v batıya (avluya); G: araba kapısı, A: kemerli kapı, +v sokağa
const GRI = '#aa9b97', KREM = '#f0dcb0', BANT = '#e8dfcc', DAM = '#a4524e', SACAK = '#6b323a', DOGRAMA = '#80594a', SARI = '#f3cb58', KEMER = '#e8a850', TAS = '#857d72', DEMIR = '#2f3033';
const KH = 3.5, H = 14.3, ARA = 3.4, KAPI = 6 * ARA, CIZGI = [[0, 0], [47.6, 0], [47.6, -28.6], [26, -28.6], [26, -30.4], [0, -30.4]]; // ARA: pencere çiftlerinin aralığı; KAPI: girişin ortası
const TABAN = { govde: CIZGI.map((q) => W(...q)), kulube: dunya(G, [4.7, -8.4, 10.1, -2.8]) }, ESKI = [[[490, -703], [546, -703], [546, -641], [490, -641]]]; // ESKI: yıkılan yapıların yeri
const KAMPUS = [[482.4, -635.4], [490, -631.6], [500, -631], [530, -629.7], [544, -629.1], [560, -627.5], [586, -624.3], [597.8, -622.9], [599.2, -638.2], [602.8, -702.5], [549, -703.5], [494, -703], [494, -666], [482, -664]];
const AVLU = [[537.6, -630.2], [544, -630.2], [544.6, -639.8], [552, -640], [553.6, -643.8], [591, -642], [596.4, -645], [599.6, -702], [551, -703], [550.4, -667.6], [536, -667.6], [534.8, -634]], PATIKA = [[A(-1.5, 0), A(1.5, 0), [505.4, -657], [502.4, -657]], [[483.2, -660.2], [536.4, -659.6], [536.4, -656.4], [483.2, -656.8]]];
const YOL = [[541, -625.6], G(0, 0), G(0, -2)], RAMPA = [-2.7, 2.7, -1.8, -4.4, -9];
const AGAC = [[488.6, -639, 2, 8], [495.8, -637.4, 2, 7], [530.6, -634.4, 2, 5.6], [511, -692, 2, 8], [518.4, -689, 2, 8.6], [513.6, -681, 2, 9], [521, -677.6, 2, 8], [511.6, -671.6, 2, 7.4], [520, -669, 2, 7], [547, -696, 3, 4.4], [546.6, -686, 3, 4.6], [547, -676, 3, 4.2], ...[557, 564, 571, 578, 585, 592].flatMap((x, i) => [[x, -637.4 + (i % 2) * 0.8, 2, 4.6 + (i % 3) * 0.5], [x + 3, -632.4 + (i % 2), 2, 4.4 + ((i + 1) % 3) * 0.6]])], CAM = [[510.6, -636, 3.6], [517, -635.4, 5.6], [524.2, -634.8, 5]];
export const NACIGOKCE_YER = [{ x: 560, z: -664, r: 70 }];
export const nacigokceBos = (x, z) => x > 481 && x < 604 && z > -704 && z < -622 && icinde(x, z, KAMPUS);
export function nacigokceVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezNacigokce) return 0; const n = yerAc(sehir, 'nacigokce', TABAN, { temiz: ESKI }); duvarAyikla(sehir, nacigokceBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, ...[AVLU, ...PATIKA].map((P) => ({ p: yuvarla(P), t: 'otopark' }))); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 5, 'servis', { kose: 2 }); sehir.merkezNacigokce = true; return n;
}

let ON = null; // yazıların yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const y0 = B.Y(...W(KAPI, 2)) + 0.16, y = (h) => y0 + h, q = (u, v, e) => { const w = W(u, v); return [w[0], e, w[1]]; }, D = Object.create(B, { mobil: { value: true } }), pen = { stil: 3, sove: DOGRAMA, cerceve: DOGRAMA }; // D: oluksuz dam
  yuzler(TABAN.govde).forEach((F, i) => {
    duvarKaydet(B, F, y0, y(H), KREM); B.engel.push([...F.a, ...F.b, 0.15]); const g = Math.max(...[0, 0.5, 1].map((k) => { const p = F.P(F.L * k, 0); return B.Y(p[0], p[2]); }));
    parca(B, F, 0, F.L, y0 - 1.4, y(2 * KH), GRI, 0.02); parca(B, F, 0, F.L, y(KH - 0.13), y(KH + 0.13), BANT, 0.035); parca(B, F, 0, F.L, y0 - 1.4, Math.max(y(0.3), g + 0.35), '#6f6a69', 0.05); if (F.L < 3) return;
    const n = Math.round(F.L / ARA), P = F.L / n; for (let k = 0; k < 4; k++) for (let b = 0; b < n; b++) for (const d of [-0.7, 0.7]) { if (!i && !k && (b === 5 || b === 6)) continue; const s = (b + 0.5) * P + d, h = k ? 1.45 : 1.55; tekPencere(B, F, s, y(k * KH + 1), 0.98, h, { ...pen, sadeCam: i > 1 }); if (i > 1 || B.mobil) continue; const a = y(k * KH + 1), t = a + h - 0.42; parca(B, F, s - 0.03, s + 0.03, a + 0.05, t, DOGRAMA, 0.055, TIP.PVC); parca(B, F, s - 0.45, s + 0.45, t - 0.03, t + 0.03, DOGRAMA, 0.055, TIP.PVC); if (k && (b * 7 + k * 5 + (d > 0 ? 3 : 0)) % 4) parca(B, F, s - 0.43, s + 0.43, t + 0.03, a + h - 0.06, '#dfe3e4', 0.05, TIP.PVC); } // orta ve yatay kayıt, üst gözde beyaz stor
  });
  const F = yuz(W(0, 0), W(47.6, 0));
  // giriş: ortadaki ayağın iki yanında krem doğramalı camlı kapılar
  for (const [a, b] of [[KAPI - 3.35, KAPI - 0.2], [KAPI + 0.2, KAPI + 3.35]]) { camKapi(B, F, a, b, y(0.02), y(2.75), { cerceve: '#bdb08d', kanat: 1.05, o: 0.05 }); for (const h of [2.02, 1]) parca(B, F, a, b, y(h), y(h + 0.07), '#bdb08d', 0.07, TIP.PVC); if (!B.mobil) for (let s = a + 0.26; s < b; s += 0.26) parca(B, F, s - 0.012, s + 0.012, y(2.1), y(2.72), '#c9bd9c', 0.065, TIP.PVC); }
  { const a = KAPI - 4.2, b = KAPI + 4.2, d = 2.9; cokgen(B, [q(a, 0, y0), q(b, 0, y0), q(b, d, y0), q(a, d, y0)], '#a7a29a', UST, TIP.MERMER); for (const N of [yuz(W(a, d), W(b, d)), yuz(W(b, d), W(b, 0)), yuz(W(a, 0), W(a, d))]) parca(B, N, 0, N.L, y0 - 0.7, y0, '#8d8981', 0, TIP.MERMER); yuruAlan(B, W, [a, 0, b, d], y0); }
  // sundurma: öne çıkan üçgen alınlıklı sarı yüz, altında üç kiriş
  { const w = 3.73, d = 2.5, a = KAPI - w, b = KAPI + w, T = y(3), E = y(4.08), M = y(4.8), N = [W.V[0], 0, W.V[1]]; cokgen(B, [q(a, d, T), q(b, d, T), q(b, d, E), q(KAPI, d, M), q(a, d, E)], SARI, N, TIP.PVC);
    for (const [u, s] of [[a, -1], [b, 1]]) { cokgen(B, [q(u, 0, y(2.78)), q(u, d, T), q(u, d, E), q(u, 0, E)], '#d9d4c6', [W.U[0] * s, 0, W.U[1] * s]); cokgen(B, [q(u, 0, E), q(u, d, E), q(KAPI, d, M), q(KAPI, 0, M)], '#8f5350', UST, TIP.SAC); }
    cokgen(B, [q(a, 0, y(2.8)), q(b, 0, y(2.8)), q(b, d, T), q(a, d, T)], '#cfc5b0', ALT); for (const u of [a + 0.12, KAPI, b - 0.12]) B.kutu(...W(u, d / 2 - 0.05), 0.12, d / 2 - 0.05, y(2.6), y(2.96), '#d8cfba', { U: W.U, alt: true });
    const ce = (p, r) => { const l = [r[0] - p[0], r[1] - p[1]], L = Math.hypot(...l), n = [(-l[1] / L) * 0.07, (l[0] / L) * 0.07]; cokgen(B, [p, r, [r[0] + n[0], r[1] + n[1]], [p[0] + n[0], p[1] + n[1]]].map(([u, h]) => q(u, d + 0.03, h)), '#e6e4de', N, TIP.PVC); }; ce([b, E], [KAPI, M]); ce([KAPI, M], [a, E]); ce([a, T], [b, T]); ce([a + 0.07, T], [a + 0.07, E]); ce([b, T], [b, E]); // alınlığın ince beyaz çerçevesi
    B.lamba.push(q(KAPI - 1.8, 1.2, y(2.75)), q(KAPI + 1.8, 1.2, y(2.75))); ON = { F: yuz(W(a, d), W(b, d)), T, E, w }; }
  // çatı: kırma dam, üstünde geride duran beşinci kat ve kuzeydeki alçak bölüm
  const e = 0.3, dam = ([a, b, c, d], h, s = 0.55, yuk = (Math.min(c - a, d - b) / 2 + s) * e) => kirma(D, W, [a, b, c, d], y(h), s, yuk, DAM, SACAK); dam([0, -28.6, 47.6, 0], H + 0.2); dam([0, -30.4, 26, -4], H + 0.19);
  const kat = (r, alt, ust, yuk) => { yuzler(dunya(W, r)).forEach((N) => { parca(B, N, 0, N.L, y(alt), y(ust), KREM, 0); const n = Math.round(N.L / ARA), P = N.L / n; if (yuk < 1) for (let b = 0; b < n; b++) for (const d of [-0.7, 0.7]) tekPencere(B, N, (b + 0.5) * P + d, y(ust - 1.42), 0.86, 1, { ...pen, sadeCam: true }); }); dam(r, ust + 0.2, 0.5, yuk); };
  kat([16, -20, 36.2, -9], H + 1.2, H + 4.75, 0.9); kat([0.8, -17.5, 14.4, -8.6], H + 1, H + 3.4, 1.3); B.kutu(...W(10, -5.6), 0.45, 0.45, y(H + 1), y(H + 3.3), '#8d8781', { U: W.U, ustRenk: '#5d5855' });
}
// sokaktaki kemerli kapı (kaldırım kotunda, KM.kal): daire yayı kemer, iki alçak ayak, beyaz demir kanatlar
const KM = { a: 3.25, en: 0.5, ayak: 0.48, R: 3.64, o: 0.01, f: (63.3 * Math.PI) / 180, d: 0.22, kal: 0.55 }, YAZI = 'NACİ GÖKÇE ANADOLU LİSESİ', AGIR = (k) => (k === ' ' ? 0.55 : k === 'İ' ? 0.5 : 1);
function kemerKapi(B) {
  const y0 = B.Y(...A(0, 0)) + KM.kal, n = B.mobil ? 8 : 22, p = (f, r, v) => { const w = A(r * Math.sin(f), v); return [w[0], y0 + KM.o + r * Math.cos(f), w[1]]; }, Vp = [A.V[0], 0, A.V[1]], Vn = Vp.map((k) => -k), ri = KM.R - KM.en, d = KM.d, cz = (N, r, dis) => cokgen(B, N, r, dis);
  for (let i = 0; i < n; i++) { const f0 = KM.f * ((2 * i) / n - 1), f1 = KM.f * ((2 * (i + 1)) / n - 1), m = (f0 + f1) / 2, dis = [A.U[0] * Math.sin(m), Math.cos(m), A.U[1] * Math.sin(m)]; cz([p(f0, ri, d), p(f1, ri, d), p(f1, KM.R, d), p(f0, KM.R, d)], KEMER, Vp); cz([p(f0, ri, -d), p(f1, ri, -d), p(f1, KM.R, -d), p(f0, KM.R, -d)], KEMER, Vn); cz([p(f0, KM.R, -d), p(f1, KM.R, -d), p(f1, KM.R, d), p(f0, KM.R, d)], '#c8c2b4', dis); cz([p(f0, ri, -d), p(f1, ri, -d), p(f1, ri, d), p(f0, ri, d)], '#b9b3a6', dis.map((k) => -k)); }
  for (const s of [-1, 1]) { const u = s * (KM.a - KM.ayak / 2), t = KM.R * Math.cos(KM.f), w = A(u, 0); B.kutu(...w, KM.ayak / 2, d, y0 - 1.1, y0 + t + 0.02, KEMER, { U: A.U }); B.engel.push([...w, w[0] + 0.01, w[1], 0.34]); const a = A(s * 1.72, 0); B.kutu(...a, 0.21, 0.2, y0 - 1.1, y0 + 1.72, KEMER, { U: A.U, ustRenk: '#c8c2b4' }); B.engel.push([...a, a[0] + 0.01, a[1], 0.3]); B.duvar(A(s * 1.93, 0), A(s * 2.78, 0), 0.82 + KM.kal, 0.3, TAS, { ust: '#9c9488' }); kanat(B, A(s * 1.5, -0.1), A(s * 1.55, -1.5), { h: 1.95 + KM.kal, demir: '#dfdcd4' }); }
  rampa(B, A, [-1.48, 1.48, 0.75, -0.3, -5.2], KM.kal + 0.02, '#a09b92'); // kaldırım avludan yüksek: içeri beton eğim
  ON.kemer = y0;
}
function avlu(B) {
  kemerKapi(B); const T = { h: 2.4, dh: 1.35, kal: 0.34, duvar: TAS, ust: '#9f978b', demir: DEMIR, adim: 2.8 }, N = { h: 1.75, dh: 0.5, duvar: '#aaa497', ust: '#c1bbaf', demir: '#6b716e', adim: 3.6, ince: false };
  tel(B, [[482.8, -636.2], [490, -633.2], A(-3.3, 0)], T); tel(B, [A(3.3, 0), [520, -630.9], G(-3.1, 0)], T); tel(B, [G(3.1, 0), [560.6, -628.4], [586, -625.2], [597.2, -623.8]], T); tel(B, [[597.2, -623.8], [598.6, -638.2], [602.2, -701]], N);
  // araba kapısı: iki direk, üstünde ince kiriş
  const y0 = B.Y(...G(0, 0)); for (const s of [-1, 1]) { const p = G(s * 2.95, 0); B.kutu(...p, 0.13, 0.13, y0 - 0.5, y0 + 3.4, '#5c6063', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.2]); kanat(B, G(s * 2.8, -0.2), G(s * 2.86, -3), { h: 1.9, demir: '#4a4f52' }); } B.kutu(...G(0, 0), 3.08, 0.1, y0 + 3.4, y0 + 3.62, '#5c6063', { U: G.U, alt: true }); rampa(B, G, RAMPA);
  kulube(B, G, [4.7, -8.4, 10.1, -2.8], { duvar: '#e6dcc4', dam: '#b25650', sacak: '#6b323a', h: 2.7, tasma: 0.4, yuk: 0.9, pencere: [0, 2], kapi: 3 }); for (const [x, z, h] of CAM) ladin(B, [x, z], h);
  // iki çelik direk: bayrak ve boş beyaz flama
  bayrak(B, W(KAPI + 6.7, 3.3), 6.2, 0.9, Math.PI / 2); { const p = W(KAPI + 6.7, 3.3); B.engel.push([...p, p[0] + 0.01, p[1], 0.72]); } { const p = W(KAPI + 8.4, 3.3), y = B.Y(...p), t = y + 6.2; B.boru([p[0], y - 0.4, p[1]], [p[0], t, p[1]], 0.055, '#c9ccce', { m: 6 }); B.kutu(...p, 0.35, 0.35, y - 0.3, y + 0.25, '#c9c5bb', { U: W.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.4]); const q = (u, h) => { const w = W(KAPI + 8.46 + u, 3.3 + Math.sin(u * 4) * 0.06); return [w[0], t - 1.15 + h - u * u * 0.18, w[1]]; }; for (const s of [-1, 1]) for (const [a, b] of [[0, 0.65], [0.65, 1.3]]) B.A.cok([q(a, 0), q(b, 0), q(b, 0.9), q(a, 0.9)], '#eeeeec', [W.V[0] * s, 0, W.V[1] * s]); }
}
// kemerin yazısı: her harf kemerin kendi dilimine; F.P köşeyi yay üstüne taşır
const dilim = (f0, f1, y0) => ({ n: [A.V[0], 0, A.V[1]], P: (s, t, o) => { const f = f0 + (f1 - f0) * s, r = KM.R - KM.en + 0.02 + (KM.en - 0.04) * t, w = A(r * Math.sin(f), KM.d + o); return [w[0], y0 + KM.o + r * Math.cos(f), w[1]]; } });
function kemerYazi(y0) { const d = Math.PI / 180, a = -43.6 * d, b = 45.4 * d, top = [...YAZI].reduce((t, k) => t + AGIR(k), 0); let f = a; const L = [...YAZI].map((k) => { const g = ((b - a) * AGIR(k)) / top, F = dilim(f, f + g, y0); f += g; return { F, s: [0, 1], y: [0, 1], o: 0.015, px: [Math.round(50 * AGIR(k)), 96], ciz: (c, w, h) => { dolgu(c, KEMER, 0, 0, w, h); yazi(c, k, w / 2, h / 2 + 4, 78, '#17140f', { en: w * 0.96 }); } }; });
  for (const m of [-51.4, 53.2]) L.push({ F: dilim((m - 4) * d, (m + 4) * d, y0), s: [0, 1], y: [0, 1], o: 0.015, px: [94, 96], ciz: (c, w, h) => { dolgu(c, KEMER, 0, 0, w, h); c.fillStyle = '#eceae3'; c.beginPath(); c.arc(w / 2, h / 2, 40, 0, 7); c.fill(); } }); return L; }
const levhalar = ({ F, T, E, w, kemer }) => { const k = 1024 / (2 * w), h1 = Math.round((E - T - 0.08) * k), daire = (g, x, y) => { g.fillStyle = '#efe9d8'; g.beginPath(); g.arc(x, y, 0.37 * k, 0, 7); g.fill(); }; return [ // sundurma: alt parça yazılar, üst parça boş dairenin tepesi
  { F, s: [0.06, 2 * w - 0.06], y: [T + 0.08, E], o: 0.02, px: [1008, h1], ciz: (g, W2, h) => { dolgu(g, SARI, 0, 0, W2, h); daire(g, W2 / 2, h - 1.03 * k); yazi(g, 'AĞRI', 106, 28, 42, '#4a4228', { hiza: 'left' }); yazi(g, 'NACİ GÖKÇE ANADOLU LİSESİ', W2 / 2 + 6, 98, 72, '#3c3624', { en: W2 - 190 }); } },
  { F, s: [w - 0.42, w + 0.42], y: [E, E + 0.44], o: 0.02, px: [Math.round(0.84 * k), Math.round(0.44 * k)], ciz: (g, W2, h) => { dolgu(g, SARI, 0, 0, W2, h); daire(g, W2 / 2, h - (T + 0.08 + 1.03 - E) * k); } }, ...kemerYazi(kemer)]; };
export const nacigokceKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_nacigokce', [['yapi', W(24, -14), yapi], ['avlu', [530, -645], avlu]], zemin, mobil); return levhaKur(R, 'merkez_nacigokce', [540, -650], zemin, levhalar(ON), { mobil, boy: 512 }); };
export const NACIGOKCE_OLCU = { TABAN, YURU: [[G(0, 4), G(0, -11), [548, -660], W(KAPI, 6), W(KAPI, 1)], [A(0, 3), A(0, -8), [504, -656], [534, -658], [548, -660]]] };
