// Türkiye Odalar ve Borsalar Birliği (TOBB) Mesleki ve Teknik Anadolu Lisesi (Ağrı Merkez): dört katlı beyaz ve gri okul, dikey gri şeritler, sütunlu giriş, geniş merdiven, cam asansör, taş döşeli avlu, çevre duvarı (kodla çizim).
//   TOBB_YER | tobbVeri(sehir): dunyaKur'dan önce | tobbBos(x, z) | tobbKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: ön cephe, renkler, pencere düzeni, giriş, tabela okulun sitesindeki fotoğraflardan (agritobbmtal.meb.k12.tr, 2021-04) ve Anadolu Ajansı'nın hava görüntüsünden; yer, taban, avlu, duvar, kapı uydudan (±1 m).
//   Gövde 24 derslikli Bakanlık tip projesidir (okul-ortak.js MEB_CIZGI): uydudaki çatı bu planla yüzde 90 örtüşüyor, plan aynalanmamış (öne çıkan geniş pencereli kol girişin sağında, kuzeyde).
// TAHMİN: soldaki köşe, yan ve arka cepheler (ön cephenin düzeniyle), çatının eğimi, çevre duvarının boyu, kapının biçimi, kuzeydeki beton sahanın ayrıntısı. Kurum amblemleri çizilmedi (yerleri boş daire).
import { bolumKur, cerceve, dunya, icinde, yuz, yuzler, duvarlar, pano, kirma, izgara, camKapi, parca, cokgen, tekPencere, kamelya, bayrak, TIP, SOGUK, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { MEB_CIZGI, MEB_H, MEB_KH, merdiven, prizma, yuruAlan, korkuluk, tel, kanat, rampa, merkezMi, yuvarla, yolEkle, yay } from './okul-ortak.js';

const O = [-5311.2, 731.8], W = cerceve(O, -111.5), G = cerceve([-5320.7, 790.6], 67.4), S = cerceve([-5342.6, 669.3], -21.5), UST = [0, 1, 0]; // W: u kuzeybatıya, v doğuya (avluya); G: kapı, +v dışarıya; S: beton saha
const DUVAR = '#c1bfc0', ACIK = '#d5d4d3', GRI = '#7c7e83', TAS = '#6f7277', SIVA = '#8b8d91', DAM = '#e8eaeb', SACAK = '#dcdee0', DOGRAMA = '#f2f3f4', SIYAH = '#24272b', BETON = '#a8a8a6';
// tip plandan ayrılan yer: iki köşe daha dar (uydudaki çatı ve ön fotoğraf)
const CIZGI = MEB_CIZGI.map(([u, v, ad]) => [u === -18.4 ? -19.6 : u === 24.4 ? 23.1 : u, v, ad]);
const YERK = 1.1, KAT0 = 3.1, TASU = 2.3, BANT = 2.95; // yapının sıfırına göre: avlu, giriş katı, taş kaplamanın üstü, gri kuşağın üstü
const TERAS = [-5.7, 3.2, 12.1, 7.5], MER = [-0.45, 7.15], CIC = 1.15, SUTUN = [-0.3, 2.1, 4.5, 6.9]; // CIC: merdivenin iki yanındaki çiçekliğin eni
const TABAN = { ana: CIZGI.map((q) => W(q[0], q[1])), teras: dunya(W, TERAS) };
const KAMPUS = [[-5385.5, 629], [-5387.5, 633], [-5319.3, 796], [-5316.5, 798], [-5250.5, 774.5], [-5247.5, 768.5], [-5311.5, 611.5], [-5319, 607.7]]; // çevre duvarı
const AVLU = [[-5353, 690.5], [-5294.2, 671.5], [-5258.6, 765.5], [-5302.5, 779.8], [-5317.6, 795], [-5321.8, 787], [-5314.3, 779], [-5318.5, 768], [-5345, 706]];
const SAHA = dunya(S, [-16.2, -9.2, 16.2, 9.2]), YOLCUK = [[-5327.5, 673.5], [-5324.5, 672.3], [-5320.6, 681], [-5323.4, 682]];
const YOL = [[-5322, 827.6], [-5324.6, 806], ...yay([-5324.6, 806], [-5325.4, 792.5], [-5320.7, 790.6], 5.5), G(0, -1.5)], RAMPA = [-2.5, 2.5, -1.3, -4, -8.6];
const KAM = [[-5337.6, 686.4], [-5324.8, 681.8], [-5311.6, 677.3], [-5294.6, 673.2], [-5287.8, 688.8], [-5280, 706.6], [-5272.9, 724.7], [-5265.4, 742.2], [-5258.2, 761.6], [-5277.2, 767.4]]; // uyduda koyu yeşil kare görünen, biri ön fotoğrafın sağında seçilen kamelyalar
export const TOBB_YER = [{ x: -5315, z: 710, r: 105 }];
export const tobbBos = (x, z) => x > -5389 && x < -5246 && z > 606 && z < 799 && icinde(x, z, KAMPUS);
export function tobbVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezTobb) return 0; const n = yerAc(sehir, 'tobb', TABAN, { temiz: [AVLU], sil: [[-5262.8, 743]] }); duvarAyikla(sehir, tobbBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, ...[AVLU, SAHA, YOLCUK].map((p) => ({ p: yuvarla(p), t: 'otopark' }))); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS));
  yolEkle(sehir, YOL, 5); sehir.merkezTobb = true; return n;
}

let ON = null; // levhanın yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const y0 = B.Y(...W(3, 10)) + 0.03 - YERK, y = (h) => y0 + h, q = (u, v, h) => { const w = W(u, v); return [w[0], h, w[1]]; }, H = MEB_H, KH = MEB_KH, L = duvarlar(B, TABAN.ana, y0, H, DUVAR, { borusuz: true });
  const pen = { kat: 5, kh: KH, w: 1.2, h: 1.5, alt: 0.75, stil: 1, cerceve: DOGRAMA, sove: '#a9abae' }, kenar = (ad) => L.filter((F, i) => CIZGI[i][2] === ad), seridi = (F, s, a = BANT, en = 0.36) => parca(B, F, Math.max(0, s - en / 2), Math.min(F.L, s + en / 2), y(a), y(H - 0.05), GRI, 0.06);
  // koyu taş kaplama: bütün çevrede, yerden 1,2 m
  L.forEach((F) => parca(B, F, 0, F.L, Math.min(...[0, 0.5, 1].map((t) => { const p = F.P(F.L * t, 0); return B.Y(p[0], p[2]); }), y0) - 0.8, y(TASU), TAS, 0.05, TIP.TAS));
  // dikey düzen: sütun aralıklarında gri şerit; çift sıradakilerin en üst katı bütünüyle gri (ters U), altı beyaz pano
  const dikey = (F, pay, P, n, { tek = 0, kapali = () => BANT } = {}) => { pano(B, F, pay, pay + n * P, y(BANT), y(H - 0.05), ACIK, 0.015); parca(B, F, pay - (tek ? 0.18 : pay), Math.min(F.L, pay + n * P + 0.3), y(TASU), y(BANT), GRI, 0.05); for (let k = 0; k <= n; k++) seridi(F, pay + k * P, kapali(k)); for (let e = tek; e < n; e += 2) pano(B, F, pay + e * P, pay + (e + 1) * P, y(12.65), y(H - 0.05), GRI, 0.035); };
  // geniş pencereli köşe: katlar arası gri, pencereler köşeyi döner
  const BANTLAR = [[3.75, 5.75], [7.05, 8.7], [10.22, 11.87], [13.39, 14.95]], genis = (F, a, b, c = a, d = b) => { pano(B, F, a, b, y(TASU), y(H - 0.05), GRI, 0.03); for (const [h0, h1] of BANTLAR) { camKapi(B, F, c, d, y(h0), y(h1), { cerceve: DOGRAMA, kanat: 2.1, o: 0.06 }); if (!B.mobil) { parca(B, F, c, d, y(h0 + (h1 - h0) * 0.52), y(h0 + (h1 - h0) * 0.52 + 0.07), DOGRAMA, 0.08, TIP.PVC); parca(B, F, c - 0.03, d + 0.03, y(h0 - 0.08), y(h0), '#c6c8ca', 0.14); } } };
  const kusak = (F) => { for (let k = 1; k < 5; k++) parca(B, F, 0, F.L, y(k * KH - 0.17), y(k * KH + 0.15), GRI, 0.03); };
  { // giriş cephesi: on sütun, üç kapı ve dört parmaklıklı pencere
    const [F, A] = kenar('orta'), sut = (e) => 0.3 + (e + 0.5) * 2.4; izgara(B, F, { ...pen, n: 10, P: 2.4, pay: 0.3, atla: (s, k) => !k || (k === 1 && s > 7.5) }); dikey(F, 0.3, 2.4, 10, { kapali: (k) => (k > 3 && k < 10 ? 6.8 : BANT) }); for (let e = 0; e < 3; e++) tekPencere(B, F, sut(e), y(1.78), 1.3, 0.42, { stil: 1, cerceve: DOGRAMA, sove: TAS, o: 0.08 });
    for (let e = 3; e < 10; e++) { const kapi = e > 4 && e < 8, a = sut(e) - 1, b = sut(e) + 1; parca(B, F, sut(e) - 1.2, sut(e) + 1.2, y(BANT - 0.02), y(5.9), ACIK, 0.055); camKapi(B, F, a, b, y(kapi ? KAT0 : KAT0 + 0.85), y(5.72), { cerceve: SIYAH, kanat: kapi ? 1 : 0.5, o: 0.07 }); if (kapi) parca(B, F, a, b, y(KAT0), y(KAT0 + 1.1), SIYAH, 0.085, TIP.METAL); }
    izgara(B, A, { ...pen, n: 10, P: 2.4, pay: 0.5, atla: (s, k) => !k }); dikey(A, 0.5, 2.4, 10); }
  for (const F of kenar('ic')) { izgara(B, F, { ...pen, n: 3, P: 2.4, pay: 1.9, atla: (s, k) => !k }); dikey(F, 1.9, 2.4, 3, { tek: 1 }); genis(F, 9.2, F.L, F.L - 0.96, F.L - 0.03); }
  for (const F of kenar('donus')) genis(F, 0, 1.15, 0.03, 0.96); for (const F of kenar('cikma')) genis(F, 0, F.L, 0.05, F.L - 0.05); for (const F of kenar('arka')) genis(F, 0, F.L, 0.9, F.L - 0.9);
  kusak(L[0]); kusak(L[12]); for (const i of [1, 11]) pano(B, L[i], 0, L[i].L, y(TASU), y(H - 0.05), GRI, 0.03);
  for (const [ad, sut] of [['dar', [2.4, 3.9, 5.4]], ['kule', [0.95, 2.4, 3.85]]]) for (const F of kenar(ad)) for (const h of [2.4, 5.6, 8.78, 11.95]) for (const s of sut) tekPencere(B, F, s, y(h), 0.45, 1.4, { stil: 1, cerceve: DOGRAMA, sove: '#a9abae' });
  for (const F of kenar('uzun')) { const n = Math.round(F.L / 3), P = F.L / n; izgara(B, F, { ...pen, n, P, pay: 0, atla: (s, k) => !k }); for (let k = 0; k <= n; k++) seridi(F, k * P, TASU); } for (const F of kenar('iki')) izgara(B, F, { ...pen, n: 2, P: F.L / 2, pay: 0, atla: (s, k) => !k });
  // çatı: açık renk sac, ince beyaz saçak; merdiven bölümünün damı biraz yüksek
  { const r = [12, -11, 18.9, 0.4]; yuzler(dunya(W, r)).forEach((F) => parca(B, F, 0, F.L, y(H - 0.2), y(H + 0.5), SACAK, 0, TIP.METAL)); kirma(B, W, r, y(H + 0.55), 0.4, 1.35, DAM, SACAK, '#c3c5c7'); }
  [[-24, -14.5, 20, 1.9], [-12.6, -16.7, 12, 3.2], [-30.7, -18.2, -18.4, 4], [-24, -21.7, -16.3, 1], [-24, -4, -19.6, 5.2], [18.9, -20.2, 29.7, 10.2], [18.9, -2, 23.1, 11.7], [15.8, -23.2, 22.5, -8]].forEach((r, i) => kirma(B, W, r, y(H + i * 0.012), 1, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 1) * 0.27, DAM, SACAK, '#c3c5c7'));

  // teras: gri sıvalı duvar terasın üstünde korkuluk olur; ortada geniş merdiven, iki yanında eğik çiçeklik
  const kot = B.Y(...W(3.3, 11)) + 0.01, ust = y(KAT0), [t0, , t1, tv] = TERAS, K = ust + 0.8, c0 = MER[0] - CIC, c1 = MER[1] + CIC;
  cokgen(B, [q(t0, 3.2, ust), q(t1, 3.2, ust), q(t1, tv, ust), q(t0, tv, ust)], '#b7b7b4', UST, TIP.MERMER); yuruAlan(B, W, [t0, 3.2, t1, tv + 0.02], ust);
  const cevre = (a, b) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], hu = Math.max(0.1, Math.abs(b[0] - a[0]) / 2), hv = Math.max(0.1, Math.abs(b[1] - a[1]) / 2), F = yuz(W(...a), W(...b)); parca(B, F, 0, F.L, kot - 0.7, K, SIVA, 0.1); parca(B, yuz(W(...b), W(...a)), 0, F.L, ust, K, SIVA, 0.1); cokgen(B, [q(m[0] - hu, m[1] - hv, K), q(m[0] + hu, m[1] - hv, K), q(m[0] + hu, m[1] + hv, K), q(m[0] - hu, m[1] + hv, K)], '#a9abad', UST, TIP.BETON); korkuluk(B, [q(...a, K), q(...b, K)], { h: 0.32, renk: '#b9bdc0', bar: [1] }); };
  cevre([t0 + 0.1, 3.2], [t0 + 0.1, tv]); cevre([t0, tv - 0.1], [c0, tv - 0.1]); cevre([c1, tv - 0.1], [t1, tv - 0.1]); cevre([t1 - 0.1, tv], [t1 - 0.1, 3.2]);
  const { uc } = merdiven(B, W, { u0: MER[0], u1: MER[1], v0: tv, ust, alt: kot, bas: 0.31, renk: ['#b3b2ac', '#a9a8a2'], alin: '#8a8984' });
  for (const [a, b] of [[c0, MER[0]], [MER[1], c1]]) { const e = uc + 0.35, h1 = kot + 1.3; prizma(B, W, [[tv - 0.2, kot - 0.5], [e, kot - 0.5], [e, h1], [e - 0.4, h1], [tv - 0.2, K]], a, b, SIVA, { ust: '#8d7a5f' }); if (!B.mobil) for (const [m, n] of [[a, a + 0.13], [b - 0.13, b]]) prizma(B, W, [[tv - 0.2, K - 0.05], [e - 0.4, h1 - 0.05], [e, h1 - 0.05], [e, h1 + 0.05], [e - 0.4, h1 + 0.05], [tv - 0.2, K + 0.05]], m, n, '#b4b6b8', { tip: TIP.BETON }); if (!B.mobil) prizma(B, W, [[e - 0.13, h1 - 0.05], [e, h1 - 0.05], [e, h1 + 0.05], [e - 0.13, h1 + 0.05]], a, b, '#b4b6b8', { tip: TIP.BETON });
    const u = a < 0 ? a + 0.07 : b - 0.07, i = a < 0 ? b - 0.07 : a + 0.07; for (const s of B.mobil ? [i] : [u, i]) korkuluk(B, [q(s, tv - 0.2, K + 0.05), q(s, e - 0.4, h1 + 0.05)], { h: 0.36, renk: '#b9bdc0', bar: [1], engel: false }); B.engel.push([...W((a + b) / 2, tv + 0.2), ...W((a + b) / 2, e - CIC / 2), CIC / 2]); }
  // giriş saçağı: dört yuvarlak sütun, alt kiriş, üstte dışa taşan beyaz tabla
  { const [a, b] = [-3.4, 10.2], m = (a + b) / 2, U = W.U, k = (u0, v0, u1, v1, h0, h1, r, o) => B.kutu(...W((u0 + u1) / 2, (v0 + v1) / 2), (u1 - u0) / 2, (v1 - v0) / 2, y(h0), y(h1), r, { U, ...o }); k(a, 3.2, b, 8.1, 6.42, 6.95, '#e9e9e8', { alt: true, ustRenk: '#b9bbbc' }); k(a + 0.25, 6.65, b - 0.25, 7.3, 5.82, 6.42, '#d4d4d3', { alt: true, ust: false });
    for (const u of SUTUN) { const p = W(u, 6.95); if (!B.mobil) k(u - 0.13, 3.2, u + 0.13, 6.7, 5.95, 6.42, '#cfcfce', { alt: true, ust: false }); B.boru([p[0], ust, p[1]], [p[0], y(5.82), p[1]], 0.22, '#dad9d8', { m: B.mobil ? 7 : 16 }); B.engel.push([...p, p[0] + 0.01, p[1], 0.24]); }
    const l = W(m, 5); B.lamba.push([l[0], y(5.7), l[1]]); B.kutu(...l, 1.2, 0.12, y(6.36), y(6.41), '#f4f2ea', { U, alt: true, gece: [SOGUK, 0.7] }); ON = { F: yuz(W(a, 8.1), W(b, 8.1)), y, a }; }
  // engelli asansörü: camlı kabin kulesi, terasın sağ ucunda
  { const [a, b, c, d] = [12.35, 5.5, 14.05, 7.2], U = W.U, h = kot + 4.55, G2 = B.mobil ? B.A : B.M; B.kutu(...W((a + c) / 2, (b + d) / 2), (c - a) / 2 - 0.05, (d - b) / 2 - 0.05, kot - 0.3, h - 0.2, '#75868b', { U, ust: false }); B.kutu(...W((a + c) / 2, (b + d) / 2), (c - a) / 2 + 0.12, (d - b) / 2 + 0.12, h - 0.2, h, '#a7abae', { U, G: G2, alt: true }); for (const u of [a, c]) for (const v of [b, d]) B.kutu(...W(u, v), 0.07, 0.07, kot - 0.3, h - 0.2, '#c2c6c8', { U, G: G2, ust: false });
    if (!B.mobil) for (const [e, f] of [[0.02, 0.12], [1.55, 1.66], [2.5, 2.6], [3.45, 3.53]]) B.kutu(...W((a + c) / 2, (b + d) / 2), (c - a) / 2 - 0.01, (d - b) / 2 - 0.01, kot + e, kot + f, '#c2c6c8', { U, G: G2 }); parca(B, yuz(W(a + 0.1, d), W(c - 0.55, d)), 0, 1.05, kot + 0.12, kot + 1.55, '#dfe2e3', 0.02, TIP.METAL); B.engel.push([...W(a + 0.7, b + 0.85), ...W(c - 0.7, b + 0.85), 0.85]); }
  { const p = W(-3, 12); bayrak(B, p, 8, 1, -0.4); B.engel.push([...p, p[0] + 0.01, p[1], 0.72]); const r = W(9.7, 12), h = B.Y(...r); B.boru([r[0], h - 0.4, r[1]], [r[0], h + 7.6, r[1]], 0.06, '#d8dbdd', { r2: 0.04, uc: true, G: B.M }); B.engel.push([...r, r[0] + 0.01, r[1], 0.12]); }
}

function avlu(B) {
  const D = { h: 0, dh: 1.5, kal: 0.25, duvar: '#c2b9ab', ust: '#d2cabd' }, a = G(-3.6, 0), b = G(3.6, 0); tel(B, [b, KAMPUS[2], KAMPUS[3], KAMPUS[4], KAMPUS[5], KAMPUS[6], KAMPUS[7], KAMPUS[0], KAMPUS[1], a], D); // kesintisiz duvar: kapıdan başlar, kapıda biter
  for (const p of [a, b]) { const y = B.Y(...p); B.kutu(...p, 0.28, 0.28, y - 0.4, y + 2.1, '#b5aca0', { U: G.U, ustRenk: '#d2cabd' }); B.engel.push([...p, p[0] + 0.01, p[1], 0.32]); } kanat(B, G(-3.3, -0.3), G(-3.4, -3.5), { h: 1.8 }); kanat(B, G(3.3, -0.3), G(3.2, -3.5), { h: 1.8 }); rampa(B, G, RAMPA);
  for (const [i, [x, z]] of KAM.entries()) { if (B.mobil && i % 2) continue; kamelya(B, [x, z], -21.5, { yari: 1.55, duzDam: true, dam: '#2f4d3f', alt: '#22392f', ahsap: '#39423d' }); const K = cerceve([x, z], -21.5); B.engel.push([...K(-0.6, 0), ...K(0.6, 0), 1.2]); }
  // kuzeydeki beton saha: alçak beton kenar, avluya bakan köşesi açık
  const s = (u0, v0, u1, v1) => B.duvar(S(u0, v0), S(u1, v1), 0.45, 0.2, '#a9a79f', { ust: '#c3c0b7' }); s(-16.2, 9.2, -16.2, -9.2); s(-16.2, -9.2, 16.2, -9.2); s(16.2, -9.2, 16.2, 6.6); s(-16.2, 9.2, 13.2, 9.2);
}
const levhalar = ({ F, y, a }) => [{ F, s: [-0.7 - a, 7 - a], y: [y(5.86), y(6.99)], o: 0.08, px: [1024, 146], ciz: (g, w, h) => {
  dolgu(g, '#f3bd0c', 0, 0, w, h); for (const x of [0, 138, w - 142, w - 4]) dolgu(g, '#d9a406', x, 0, 4, h); for (const x of [71, w - 70]) { g.fillStyle = '#eef0f0'; g.beginPath(); g.arc(x, h / 2, 52, 0, 7); g.fill(); g.strokeStyle = '#c9cdce'; g.lineWidth = 3; g.stroke(); }
  g.lineJoin = 'round'; const t = (m, yy, px, en) => { g.strokeStyle = '#f7f4e6'; g.lineWidth = 6; g.font = `800 ${px}px "Barlow SC", Arial, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.strokeText(m, 166, yy, en); yazi(g, m, 166, yy, px, '#26262c', { hiza: 'left', en }); }; t('AĞRI - MERKEZ', 24, 26, 220); t('TÜRKİYE ODALAR VE BORSALAR BİRLİĞİ', 63, 44, 690); t('MESLEKİ VE TEKNİK ANADOLU LİSESİ', 108, 44, 660); } }];
export const tobbKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_tobb', [['yapi', O, yapi], ['avlu', [-5300, 715], avlu]], zemin, mobil); return levhaKur(R, 'merkez_tobb', O, zemin, levhalar(ON), { mobil, boy: 152 }); };
export const TOBB_OLCU = { TABAN, YURU: [[G(0, -9), G(0, -14), W(-32, 12), W(3.3, 14), W(3.3, 9), W(3.3, 6), W(3.3, 4)], [W(1, 12), W(1, 7.2), W(-0.9, 5.2), W(-4, 5.2)], [W(5.7, 12), W(5.7, 7.2), W(8.3, 5.2), W(10.5, 5.2)]] };
