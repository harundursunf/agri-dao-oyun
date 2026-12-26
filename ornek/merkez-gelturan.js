// Öğretmen Nurgül Gelturan Kız Mesleki ve Teknik Anadolu Lisesi (Ağrı Merkez, Fevzi Çakmak 801. Sokak): bej ve pembe iki blok, kapalı bağlantı, pembe alınlıklı iki sundurma, terası ve merdiveni, kırmızı sokak duvarı (kodla çizim).
//   GELTURAN_YER | gelturanVeri(sehir): dunyaKur'dan önce | gelturanBos(x, z) | gelturanKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okul 2025 Ağustos'unda buraya, eski Serhat İlkokulu yapısına taşındı (okulun sitesindeki "Taşınıyoruz" duyurusu ve 2026-05 tarihli "Okulumuzun Tarihçesi" görseli, nurgulgelturankizmesleklisesi.meb.k12.tr).
//   Cephe, renkler ve tabela o sitedeki 2026-05 tarihli sokak fotoğrafından (1280×853); ölçüler fotoğrafın çözülmesinden (sapma 2,8 piksel), yer, çatı, avlu ve duvar uydudan (±1 m).
//   Lila ve krem renkli üç katlı eski yapı (cevap-merkez.md 20 ve 65. fotoğraf) yıkım kararlı eski yerdir: bilerek çizilmedi.
// TAHMİN: arka ve yan yüzler, sol bloğun boyu (fotoğraf 18, uydu 21 m gösterir; 19 m), araç kapısının yeri (sokak duvarı uyduda kesintisiz, doğu ucu açık), sundurmayı terasa bağlayan iç merdiven.
//   Avlu gerçekte sokaktan 1,7 m yüksekte: oyunda arazi düz, duvar alçak çizildi. Kaidedeki büst çizilmedi.
import { bolumKur, cerceve, dunya, icinde, yuz, duvarlar, besik, camKapi, parca, cokgen, tekPencere, bayrak, TIP, SOGUK, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, yuruAlan, korkuluk, tel, kanat, rampa, merkezMi, yuvarla, yolEkle } from './okul-ortak.js';

const ACI = -34, O = [-752.32, 176.85], W = cerceve(O, ACI), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: başlangıç sağ bloğun sokağa bakan sol köşesi; u kuzeydoğuya, v güneydoğuya (sokağa)
const BEJ = '#dcc9b2', PEMBE = '#c9747e', KPEMBE = '#b7606d', UC = '#ab6c70', TAS = '#8f8b86', SACAK = '#57504c', DAM = '#c2c5c4', DOGRAMA = '#f0efec', IHATA = '#a9604f', DEMIR = '#d79aa3', BETON = '#b3aea6', BEYAZ = '#e9e7e2';
const HN = 15.4, HS = 14.3, KH = 3.24, SB = 2.55, UL = -23, TV = 5.5, TER = 2.87, PLT = 4.85, KAT0 = 1.6; // HN, HS: sağ ve sol bloğun saçağı; SB: sol bloğun öne taşması; TV: terasın ön yüzü; TER, PLT: teras ve sundurma sahanlığı; KAT0: ana girişin kotu
const PL = [[UL, SB], [-4, SB], [-4, -2.5], [0, -2.5], [0, 0], [25, 0], [25, -8.2], [27, -8.2], [27, -16.5], [-7, -16.5], [-7, -12.7], [UL, -12.7]];
const TABAN = { ana: PL.map((q) => W(...q)), terasana: dunya(W, [-0.7, 0, 5.2, 8.2]), terassol: dunya(W, [-13.5, SB, -0.7, TV]) };
const HAT = [[-48, 12.6], [-33, 11.8], [-25, 10.9], [-17, 9.95], [-8, 9.8], [31, 9.3]], DUVAR = HAT.map((q) => W(...q)), KD = [W(31, 1.75), W(31, -18), [-741, 137.5], [-752, 146.2], [-759, 152]], G = cerceve(W(31, 4.6), ACI - 90); // G: araç kapısı, +v dışarıya
const KAMPUS = [[-798.4, 189.4], ...DUVAR, W(31, -18), [-741, 137.5], [-752, 146.2], [-759, 152], [-770.4, 162.7]];
const AVLU = [W(-15, 9.9), W(-8, 9.8), W(31.2, 9.2), W(31.2, -17.5), [-741, 138], [-752, 146.8], [-759, 152.6], [-770, 163.2], [-784, 176.4], W(-23.4, -12), W(-23.4, 3), W(-15, 3)];
const CIM = [[[-797.8, 189.4], [-784, 176.6], W(-23.6, -12), W(-23.6, 3), W(-15.2, 3), W(-15.2, 9.8), W(-25, 10.8), W(-33, 11.7), W(-47.6, 12.4)]];
const YOL = [[-709.5, 162.1], [-715.4, 160.3], W(36, 4.6), W(31, 4.6), W(27.5, 4.6)];
export const GELTURAN_YER = [{ x: -756, z: 176, r: 60 }];
export const gelturanBos = (x, z) => x > -799 && x < -720 && z > 136 && z < 216 && icinde(x, z, KAMPUS);
export function gelturanVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezGelturan) return 0; const n = yerAc(sehir, 'gelturan', TABAN); duvarAyikla(sehir, gelturanBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }, ...CIM.map((p) => ({ p: yuvarla(p), t: 'bahce' }))); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 4.4, 'servis', { kose: 2 }); sehir.merkezGelturan = true; return n;
}

const esne = (x) => -4 + (x + 4.03) * 1.08; // sol bloğun fotoğraftan okunan yerleri uydudaki boya doğru esnetildi
const kalkan = (B, F, y, yuk, renk) => cokgen(B, [F.P(-0.1, y - 0.1, 0.5), F.P(F.L + 0.1, y - 0.1, 0.5), F.P(F.L / 2, y + yuk * 0.97, 0.5)], renk, F.n); // beşik damın ucundaki üçgen duvar
let YUZ = null; // levhanın yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const yer = B.Y(...W(3, 9)) + 0.02, y = (h) => yer + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, L = duvarlar(B, TABAN.ana, y(0), HS, BEJ, { borusuz: true }), [solOn, solYan, bag, donus, on, u1, u2, u3, arka, a1, arkaS, bati] = L;
  const P = (F, s, h, w = 1.02, b = 1.62, stil = 0) => { tekPencere(B, F, s, y(h), w, b, { stil, cerceve: DOGRAMA, sove: BEJ, o: 0.04 }); if (B.mobil) parca(B, F, s - w / 2 - 0.05, s + w / 2 + 0.05, y(h - 0.09), y(h), '#e4e0d6', 0.06); }, kut = (u0, v0, u1_, v1, a, b, r, o) => B.kutu(...W((u0 + u1_) / 2, (v0 + v1) / 2), (u1_ - u0) / 2, (v1 - v0) / 2, y(a), y(b), r, { U: W.U, ...o });
  const kafes = (F, s, c, w, h) => { parca(B, F, s - w / 2 - 0.08, s + w / 2 + 0.08, y(c - h / 2 - 0.08), y(c + h / 2 + 0.08), DOGRAMA, 0.03); camKapi(B, F, s - w / 2, s + w / 2, y(c - h / 2), y(c + h / 2), { cerceve: DOGRAMA, kanat: w / 4, o: 0.05, stil: 1 }); if (!B.mobil) for (const e of [1 / 3, 2 / 3]) parca(B, F, s - w / 2, s + w / 2, y(c - h / 2 + h * e) - 0.03, y(c - h / 2 + h * e) + 0.03, DOGRAMA, 0.065); };
  for (const F of [bag, donus, on, u1, u2, u3, arka, a1]) parca(B, F, 0, F.L, y(HS - 0.1), y(HN), F === bag ? KPEMBE : BEJ, 0); for (const [F, r] of [[solYan, PEMBE], [bag, KPEMBE], [u1, UC], [u2, UC], [u3, UC]]) parca(B, F, 0, F.L, y(-1), y(F === solYan ? HS : HN), r, 0.015); L.forEach((F) => { parca(B, F, 0, F.L, y(-1.4), y(F === on ? 1.2 : 0.75), TAS, 0.04); });
  // sağ blok, sokak yüzü: baştaki ve sondaki tek, arada beş çift pencere; altında bodrum pencereleri
  const S = [1.08]; for (let i = 0; i < 5; i++) S.push(3.6 + i * 4.03, 5.16 + i * 4.03); S.push(23.8); for (let k = 0; k < 4; k++) for (const s of S) if (k || s > 5.5) P(on, s, 2.88 + k * KH); for (const s of [7.6, 11.65, 15.7, 19.7, 22]) P(on, s, 0.62, 0.72, 0.5, 1);
  // sol blok: yedi pencere, sağda merdivenin küçük geniş pencereleri; altta solda üç bodrum penceresi
  const X = [-20.24, -18.11, -16.67, -14.6, -13.11, -11.2, -9.27].map((x) => esne(x) - UL); for (let k = 0; k < 3; k++) for (const [i, s] of X.entries()) if (k || i < 4) P(solOn, s, 4.9 + k * KH); for (const h of [6.4, 9.75, 13.05]) P(solOn, esne(-6.3) - UL, h, 0.95, 0.42, 1); for (const s of X.slice(0, 3)) P(solOn, s, 2.95, 0.75, 0.52, 1);
  for (const [v, H] of [[2.35, [7, 10.2, 13.5]], [4.2, [6, 9.3, 12.5]]]) for (const h of H) P(solYan, v, h - 0.3, 0.5, 0.6, 1); for (const c of [3.7, 6.94, 10.2, 13.42]) kafes(bag, 1.95, c, 2.1, 1.45);
  // yan ve arka yüzler: aynı pencerelerle sade düzen
  for (let k = 0; k < 4; k++) { for (let e = 0; e < 11; e++) P(arka, 2 + e * 3, 2.88 + k * KH); if (k < 3) for (let e = 0; e < 5; e++) P(arkaS, 1.8 + e * 3, 4.9 + k * KH); } for (const h of [6.2, 9.45, 12.7]) { P(u3, 4.15, h - 0.7); if (h < 12) P(bati, bati.L / 2, h - 0.4); }
  // çatılar: mahyası boyuna giden açık renk sac; kuzey yarının iki ucu uzun
  const cati = (a, b, c, d, h, r, k0, k1) => { besik(B, [W(c, d), W(c, b), W(a, b), W(a, d)], y(h), r, DAM, SACAK, { sacak: 0.42 }); kalkan(B, yuz(W(c, d), W(c, b)), y(h), r, k0); kalkan(B, yuz(W(a, b), W(a, d)), y(h), r, k1); }; cati(0, -16.5, 25, 0, HN + 0.2, 2.1, UC, BEJ); cati(UL, -12.7, -3.6, SB, HS + 0.2, 1.95, PEMBE, BEJ);
  for (const [a, b, r] of [[25, 27, UC], [-7, 0, BEJ]]) prizma(B, W, [[-16.75, y(HN - 0.2)], [-8.2, y(HN - 0.2)], [-8.2, y(HN + 2.12)], [-16.75, y(HN + 0.18)]], a, b + 0.2, r, { ust: DAM }); kut(-4.3, -9, 0.2, -2.2, HN, HN + 0.18, SACAK, { alt: true, ustRenk: DAM });

  // ana giriş: pembe beşik damlı sundurma, on basamak, camlı kapı
  { const v1 = 5.2; for (const [u, a] of [[0.15, 0.6], [4.45, 4.9]]) { kut(u, v1 - 0.45, a, v1, 0, 3.95, PEMBE, { ust: false }); B.engel.push([...W((u + a) / 2, v1 - 0.22), ...W((u + a) / 2 + 0.01, v1 - 0.22), 0.24]); } kut(0.15, 0, 5.6, v1, 3.95, 4.75, PEMBE, { alt: true });
    besik(B, [W(0.15, v1), W(5.6, v1), W(5.6, 0), W(0.15, 0)], y(4.85), 0.85, '#d9d4cf', BEYAZ, { sacak: 0.12 }); { const F = yuz(W(0.15, v1), W(5.6, v1)); cokgen(B, [F.P(0, y(4.75), 0.14), F.P(F.L, y(4.75), 0.14), F.P(F.L / 2, y(5.6), 0.14)], PEMBE, F.n); }
    const M = ['#8f8c8a', '#878482']; cokgen(B, [q(-0.7, 0, KAT0), q(4.95, 0, KAT0), q(4.95, v1, KAT0), q(-0.7, v1, KAT0)], '#b1aaa3', UST, TIP.MERMER); parca(B, yuz(W(4.95, v1), W(4.95, 0)), 0, v1, y(-0.5), y(KAT0), KPEMBE, 0); yuruAlan(B, W, [-0.72, 0, 4.95, v1 + 0.02], y(KAT0)); merdiven(B, W, { u0: -0.7, u1: 4.95, v0: v1, ust: y(KAT0), alt: B.Y(...W(2, 8.4)), bas: 0.3, renk: M, alin: '#6d6a69' });
    prizma(B, W, [[v1, y(-0.5)], [v1 + 2.8, y(-0.5)], [v1 + 2.8, y(0.05)], [v1, y(KAT0)]], 4.95, 5.12, TAS); prizma(B, W, [[v1, y(-0.5)], [v1 + 2.8, y(-0.5)], [v1 + 2.8, y(0.05)], [v1, y(KAT0)]], -0.86, -0.7, TAS); korkuluk(B, [q(5.03, 0.2, KAT0), q(5.03, v1, KAT0), q(5.03, v1 + 2.75, 0.08)], { h: 0.85, renk: '#9a9a9c' });
    camKapi(B, on, 0.7, 4.4, y(KAT0), y(3.85), { cerceve: '#3a3734', kanat: 0.92 }); B.kutu(...W(2.6, 2.6), 0.9, 0.1, y(3.88), y(3.94), '#f4f2ea', { U: W.U, alt: true, gece: [SOGUK, 0.7] }); B.lamba.push(q(2.6, 3, 3.7)); YUZ = { F: yuz(W(0.1, v1), W(5.65, v1)), y }; }

  // sol sundurma ve teras: önü dolu pembe duvar; sahanlıktan terasa inen merdiven, teras ana girişe içeriden bağlanır
  { const a = esne(-12.8), b = esne(-8.9), t = -6.45, e = -0.86, F = yuz(W(a, TV), W(e, TV)), R = PEMBE, s = (u) => u - a; cokgen(B, [[a, -0.8], [e, -0.8], [e, TER], [t, TER], [b, PLT], [a, PLT]].map(([u, h]) => F.P(s(u), y(h))), R, F.n); parca(B, F, 0, F.L, y(-0.8), y(0.55), '#a8a19b', 0.03);
    parca(B, yuz(W(a, SB), W(a, TV)), 0, TV - SB, y(-0.8), y(PLT), R, 0); parca(B, yuz(W(e, TV), W(e, SB - 0.1)), 0, TV - SB + 0.1, y(-0.8), y(TER), '#a85a50', 0); const dos = (u0, v0, u1_, v1, h) => cokgen(B, [q(u0, v0, h), q(u1_, v0, h), q(u1_, v1, h), q(u0, v1, h)], '#aaa49d', UST, TIP.BETON);
    dos(a, SB, b, TV, PLT); dos(t, SB, e, TV, TER); dos(-4, 0.2, -2.95, SB, TER); dos(-4, -2.5, 0, 0.2, TER); yuruAlan(B, W, [a, SB, b + 0.01, TV], y(PLT)); yuruAlan(B, W, [t - 0.01, SB - 0.02, e, TV], y(TER)); yuruAlan(B, W, [-4, 0.2, -2.94, SB], y(TER)); parca(B, yuz(W(-2.95, 0.2), W(0, 0.2)), 0, 2.95, y(KAT0 - 0.5), y(TER), '#a85a50', 0); parca(B, yuz(W(e, SB), W(-2.95, SB)), 0, 2.09, y(KAT0 - 0.5), y(TER), '#a85a50', 0);
    const K = cerceve(W(b, SB), ACI - 90), N = cerceve(W(-2.95, 0.2), ACI - 90); merdiven(B, K, { u0: -(TV - SB), u1: 0, v0: 0, ust: y(PLT), alt: y(TER), bas: 0.2555, renk: ['#a09a94', '#97918b'], alin: '#7b7671' }); merdiven(B, N, { u0: -(SB - 0.2), u1: 0, v0: 0, ust: y(TER), alt: y(KAT0), bas: 0.322, renk: ['#a09a94', '#97918b'], alin: '#7b7671' });
    // sundurma: dört ayak, kiriş, beşik dam
    for (const [u, v] of [[a, TV - 0.4], [b - 0.45, TV - 0.4], [a, SB], [b - 0.45, SB]]) { kut(u, v, u + 0.45, v + 0.4, PLT, 7.35, R, { ust: false }); B.engel.push([...W(u + 0.22, v + 0.2), ...W(u + 0.23, v + 0.2), 0.22]); } kut(a, SB, b, TV, 7, 7.55, R, { alt: true }); besik(B, [W(a, TV), W(b, TV), W(b, SB - 1.2), W(a, SB - 1.2)], y(7.62), 1.05, '#d9d4cf', BEYAZ, { sacak: 0.16 }); { const A = yuz(W(a, TV), W(b, TV)); cokgen(B, [A.P(0, y(7.5), 0.18), A.P(A.L, y(7.5), 0.18), A.P(A.L / 2, y(8.58), 0.18)], R, A.n); }
    camKapi(B, solOn, esne(-10.9) - UL, esne(-9.35) - UL, y(PLT), y(PLT + 2.15), { cerceve: '#3a3734', kanat: 0.6 }); const k = { h: 0.9, renk: BEYAZ, adim: 1.1 };
    korkuluk(B, [q(a + 0.5, TV - 0.08, PLT), q(b - 0.5, TV - 0.08, PLT)], k); korkuluk(B, [q(b, TV - 0.08, PLT), q(t, TV - 0.08, TER), q(e - 0.05, TV - 0.08, TER), q(e - 0.05, SB, TER), q(-2.95, SB, TER)], k); B.engel.push([...W(-2.9, 0.12), ...W(e, 0.12), 0.1], [...W(a + 0.05, SB), ...W(a + 0.05, TV), 0.12], [...W(a, TV), ...W(e, TV), 0.1]); }

  // bayrak direği, pembe lamba direkleri, anıt kaidesi
  { const p = W(6.8, 4.6); bayrak(B, p, 9.6, 1.1, 0.5); B.engel.push([...p, p[0] + 0.01, p[1], 0.75]); for (const [u, v] of [[-7, 7.6], [5.6, 6.4]]) { const l = W(u, v), yl = B.Y(...l); B.boru([l[0], yl - 0.3, l[1]], [l[0], yl + 5.6, l[1]], 0.07, '#d8a9b0', { r2: 0.05, uc: true, m: 6 }); B.kutu(...l, 0.14, 0.14, yl + 5.6, yl + 5.72, '#6d6a68', { U: W.U, alt: true }); B.engel.push([...l, l[0] + 0.01, l[1], 0.12]); } kut(9.05, 3.6, 9.85, 4.4, -0.4, 1.15, BEYAZ); kut(8.75, 3.3, 10.15, 4.7, -0.4, 0.14, '#cfcac3'); B.engel.push([...W(9.45, 4), ...W(9.46, 4), 0.6]); }
}

function avlu(B) {
  // sokak duvarı: kırmızı boyalı beton, başlıklı kalın ayaklar, arasında mızrak uçlu pembe demir
  const uz = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), yerV = (u) => { const i = Math.max(1, HAT.findIndex((q) => q[0] >= u)), [a, b] = [HAT[i - 1], HAT[i]]; return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]); }, AYAK = [-48, -41.5, -35, -28.5, -22, -15.4, -8.9, -2.9, 3, 9.9, 16.2, 23.5, 30.8].map((u) => W(u, yerV(u))), DH = 1.05;
  for (const [i, p] of AYAK.entries()) { const y = B.Y(...p); B.kutu(...p, 0.3, 0.27, y - 0.4, y + 1.5, IHATA, { U: W.U, ust: false }); B.kutu(...p, 0.35, 0.32, y + 1.5, y + 1.6, '#c4beb6', { U: W.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.32]); if (!i) continue; const a = AYAK[i - 1]; B.duvar(a, p, DH, 0.24, IHATA, { ust: '#b9a59b' }); const l = uz(a, p), n = Math.round(l / (B.mobil ? 1.7 : 0.45)), F = yuz(a, p), k = (s) => { const w = F.P(s, 0); return B.Y(w[0], w[2]); };
    for (let e = 1; e < n; e++) { const s = (l * e) / n; if (s < 0.4 || s > l - 0.4) continue; const w = F.P(s, 0), y0 = k(s); B.kutu(w[0], w[2], 0.013, 0.013, y0 + DH, y0 + 1.98, DEMIR, { U: F.d, ust: false }); if (!B.mobil) B.boru([w[0], y0 + 1.96, w[2]], [w[0], y0 + 2.1, w[2]], 0.028, DEMIR, { m: 4, r2: 0 }); }
    for (const h of [1.18, 1.86]) for (const t of [-1, 1]) B.A.cok([F.P(0.3, k(0) + h, t * 0.02), F.P(l - 0.3, k(l) + h, t * 0.02), F.P(l - 0.3, k(l) + h + 0.05, t * 0.02), F.P(0.3, k(0) + h + 0.05, t * 0.02)], DEMIR, [F.n[0] * t, 0, F.n[2] * t]); }
  const D = { dh: 0.6, h: 1.7, duvar: BETON, ust: '#c4beb6', demir: '#7f7a78', ince: false }; tel(B, [AYAK.at(-1), W(31, 7.45)], D); tel(B, KD, D); tel(B, [[-798.4, 189.4], AYAK[0]], D);
  for (const s of [-2.85, 2.85]) { const p = G(s, 0), y = B.Y(...p); B.kutu(...p, 0.26, 0.26, y - 0.4, y + 1.9, IHATA, { U: G.U, ustRenk: '#c4beb6' }); B.engel.push([...p, p[0] + 0.01, p[1], 0.28]); } kanat(B, G(-2.55, -0.25), G(-2.65, -2.95), { demir: DEMIR }); kanat(B, G(2.55, -0.25), G(2.65, -2.95), { demir: DEMIR }); rampa(B, G, [-2.1, 2.1, -3.3, -5.7, -10.5]);
  // ön ve doğu avlunun pembemsi taş döşemesi
  const T = '#c4a59a'; B.yama([W(5.3, 9.4), W(20.3, 9.2), W(20.3, 0.1), W(5.3, 0.1)], 0.045, T); B.yama([W(-13, 9.7), W(5.3, 9.5), W(5.3, 5.6), W(-13, 5.6)], 0.045, T); B.yama([W(27.1, 1.4), W(30.7, 1.4), W(30.7, -17), W(27.1, -17)], 0.045, T); B.yama([W(20.3, 9.2), W(30.7, 9), W(30.7, 7), W(20.3, 7)], 0.045, T); B.yama([W(20.3, 2.2), W(30.7, 2.2), W(30.7, 1.4), W(20.3, 0.1)], 0.045, T);
}
const levhalar = ({ F, y }) => [{ F, s: [0, F.L], y: [y(3.98), y(4.84)], o: 0.15, px: [1024, 160], ciz: (g, w, h) => { dolgu(g, '#e8804e', 0, 0, w, h); dolgu(g, '#eef1f4', 150, 12, w - 200, h - 24); g.fillStyle = '#f3e9e2'; g.beginPath(); g.arc(78, h / 2, 56, 0, 7); g.fill(); yazi(g, 'ÖĞRETMEN NURGÜL GELTURAN', 172, 52, 54, '#33415c', { en: 780, hiza: 'left' }); yazi(g, 'KIZ MESLEKİ VE TEKNİK ANADOLU LİSESİ', 172, 110, 54, '#33415c', { en: 780, hiza: 'left' }); } }];
export const gelturanKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_gelturan', [['yapi', O, yapi], ['avlu', W(5, 9), avlu]], zemin, mobil); return levhaKur(R, 'merkez_gelturan', O, zemin, levhalar(YUZ), { mobil, boy: 160 }); };
export const GELTURAN_OLCU = { TABAN, YURU: [[G(0, -3.4), G(0, -14), W(9, 7), W(5.8, 8.6), W(2.4, 8.6), W(2.4, 4), W(2.4, 0.8)], [W(2.4, 1.4), W(-0.5, 1.4), W(-3.4, 1.4), W(-3.4, 4), W(-7, 4), W(-10.4, 4)]] };
