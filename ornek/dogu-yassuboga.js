// Mustafa Yassuboğa İlkokulu ve Ortaokulu + Hani Baba Anaokulu (Doğubayazıt, Yeni Mahalle kuzeyi): aynı bahçede iki yapı, tek modül (kodla çizim).
//   YASSUBOGA_YER | yassubogaVeri(sehir): dunyaKur'dan önce | yassubogaBos(x, z) | yassubogaKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: iletisim/kurumlar/foto-dogubayazit/yassuboga.jpg ve hanibaba.jpg; taban, avlu, duvar, kapı uydudan (Bing ve Esri, ±2 m). Okulun tabelasında ad "YASUBUĞA" yazıyor, aynen alındı.
// TAHMİN: ilkokulun arka ve yan yüzleri, güney ucunun pencere sayısı; anaokulunun kuzey ve doğu yüzleri, güney yüzündeki renkli kapakların dizilişi; kulübe (uydudaki küçük kırmızı damlı yapı);
//   iki avlu arasındaki alçak duvar; demir parmaklık; saha çizgileri. Büst çizilmedi, amblem yerine boş daire.
import { bolumKur, cerceve, dunya, icinde, yuz, duvarlar, izgara, camKapi, parca, pano, cokgen, tekPencere, kirma, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, korkuluk, yuruAlan, tel, kanat, rampa, kulube, doguMi, yuvarla, duvarKes, yolEkle } from './okul-ortak.js';

// ilkokul: u güneye, +v batıya (ön yüz). anaokulu: aynı düzen
const O = [-4244.3, -5656.6], W = cerceve(O, 86.1), WD = cerceve(O, 176.1); // WD: u = W'nin +v'si, v = −u
const OA = [-4250.2, -5691.8], A = cerceve(OA, 78.5), AD = cerceve(OA, 168.5);
const G = cerceve([-4282, -5652], 81); // avlu kapısı, +v sokağa
const HL = 17.7, HV = 9.6, AL = 11, AV = 11.8;
const KREM = '#e6e0c8', MAVI = '#a6c3cb', KUSAK = '#83a8b5', SACAK = '#7f9ea9', DAM = '#963b32', TAS = '#8b877e', BETON = '#aaa69c', DEMIR = '#2f3336', CERCEVE = '#e8eae9', UST = [0, 1, 0];
const AKREM = '#ddd5c2', KIRMIZI = '#863836', ADAM = '#98403f', AALIN = '#64272b', SUBASMAN = '#b3a68c', KOYU = '#2b2d30';
const F0 = 1, KH = 3.3, SA = F0 + 3 * KH, AF = 0.9, AE = AF + 3.1;
const GU = -2.75, PV = HV + 2.6; // giriş ekseni ve sahanlığın ön kenarı

const KG = G(3.3, 0), KN = G(-3.3, 0);
const KAMPUS = [KG, [-4279.2, -5637], [-4280, -5613], [-4228.5, -5620], [-4229.5, -5672], [-4238, -5706], [-4265, -5706], [-4270, -5697], [-4287.5, -5692.5], [-4284.6, -5672], KN];
const KUL = [[-4280.2, -5644], [-4273.6, -5644], [-4273.6, -5638.8], [-4280.2, -5638.8]];
const TABAN = { ana: dunya(W, [-HL, -HV, HL, HV]), anaokulu: dunya(A, [-AL, -AV, AL, AV]), kulube: KUL, teras: dunya(W, [GU - 7, HV, GU + 7, PV]), teras2: dunya(A, [-4.3, AV, 4.3, AV + 2.6]) };
const YOL = [G(0, 7.4), G(0, 2), G(0, -3)];
export const YASSUBOGA_YER = [{ x: -4255, z: -5660, r: 58 }];
export const yassubogaBos = (x, z) => x > -4290 && x < -4226 && z > -5708 && z < -5611 && icinde(x, z, KAMPUS);
export function yassubogaVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguYassuboga) return 0; const n = yerAc(sehir, 'yassuboga', TABAN, { temiz: [KAMPUS] }); duvarAyikla(sehir, yassubogaBos); duvarKes(sehir, yassubogaBos);
  yolEkle(sehir, YOL, 4, 'servis', { kose: 1 });
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla([[-4281.5, -5668], [-4254, -5670], [-4252.5, -5642], [-4279.5, -5642]]), t: 'otopark' }, { p: yuvarla([[-4283.5, -5695], [-4261, -5699.5], [-4256, -5672], [-4281.5, -5668.5]]), t: 'otopark' });
  (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); sehir.doguYassuboga = true; return n;
}

let LEV = [];
const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);
const kotlar = (B, F, w) => { const zt = B.Y(...w); return { zt, y: (h) => zt + h, q: (u, v, h) => { const p = F(u, v); return [p[0], zt + h, p[1]]; } }; };

function ilkokul(B) {
  const { y, q } = kotlar(B, W, W(GU, 12)), R = duvarlar(B, dunya(W, [-HL, -HV, HL, HV]), y(F0), SA - F0, KREM, { borusuz: true });
  R.forEach((F, i) => {
    parca(B, F, -0.05, F.L + 0.05, y(-1.4), y(F0 + 0.55), TAS, 0.05, TIP.TAS);
    pano(B, F, 0, F.L, y(F0 + 0.55), y(F0 + KH), MAVI, 0.012);
    for (const k of [1, 2]) parca(B, F, -0.06, F.L + 0.06, y(F0 + k * KH - 0.1), y(F0 + k * KH + 0.2), KUSAK, 0.07);
    parca(B, F, -0.06, F.L + 0.06, y(SA - 0.3), y(SA), SACAK, 0.08);
    const n = i % 2 ? 5 : 11, P = F.L / n;
    for (let k = 0; k <= n; k += i % 2 ? n : 1) { const s = Math.min(F.L - 0.2, Math.max(0.2, k * P)); parca(B, F, s - 0.2, s + 0.2, y(F0 + 0.55), y(F0 + 2 * KH), KUSAK, 0.05); }
    izgara(B, F, { kat: 3, kh: KH, n, P, pay: 0, w: 1.7, h: 1.8, alt: 0.9, stil: 1, sove: CERCEVE, atla: (s, k) => i === 0 && k === 0 && Math.abs(s - (HL + GU)) < 4.2 });
  });
  kirma(B, W, [-HL, -HV, HL, HV], y(SA + 0.24), 0.8, 3.2, DAM, SACAK);
  // giriş: çift koyu kapı, ayaklar, saçak döşemesi, tabela
  const F = R[0], sg = HL + GU;
  for (const s of [-1.8, 1.8]) camKapi(B, F, sg + s - 1.1, sg + s + 1.1, y(F0), y(F0 + 2.65), { cerceve: '#33302e', kanat: 1.1, o: 0.07 });
  const zf = y(F0 - 0.02), dip = B.Y(...W(GU, PV + 2));
  prizma(B, W, [[HV, dip - 0.8], [PV, dip - 0.8], [PV, zf], [HV, zf]], GU - 7, GU + 7, MAVI, { ust: '#b7b0a2' }); yuruAlan(B, W, [GU - 7, HV - 0.01, GU + 7, PV], zf);
  merdiven(B, W, { u0: GU - 4, u1: GU + 4, v0: PV, ust: zf, alt: dip, renk: ['#a9a59b', '#9d998f'], alin: '#85817a' });
  for (const s of [-4, 4]) B.engel.push([...W(GU + s, PV), ...W(GU + s, PV + 1.5), 0.08]);
  for (const [a, b] of [[-7, -4], [4, 7]]) korkuluk(B, [a, b].map((s) => q(GU + s, PV - 0.06, F0)), { h: 0.95, renk: DEMIR });
  for (const s of [-7, 7]) korkuluk(B, [q(GU + s, HV + 0.1, F0), q(GU + s, PV - 0.06, F0)], { h: 0.95, renk: DEMIR });
  for (const s of [-6.8, -2.4, 2.4, 6.8]) { const p = W(GU + s, PV - 0.35); B.kutu(...p, 0.22, 0.22, zf, y(F0 + 3.15), KUSAK, { U: W.U, ust: false }); nokta(B, p, 0.24); }
  const c = W(GU, HV + 1.35); B.kutu(...c, 7.15, 1.35, y(F0 + 3.15), y(F0 + 3.45), SACAK, { U: W.U, alt: true });
  { const L = yuz(W(GU - 7.1, PV), W(GU + 7.1, PV)); parca(B, L, 0, L.L, y(F0 + 3.45), y(F0 + 5.3), KUSAK, -0.02); LEV.push({ F: L, s: [0.1, L.L - 0.1], y: [y(F0 + 3.5), y(F0 + 5.25)], o: 0.05, px: [1024, 132], isiksiz: true, ciz: (g, w, h) => {
    dolgu(g, '#5da3c8', 0, 0, w, h); const r = '#ffffff'; for (const x of [58, w - 58]) { g.strokeStyle = '#b4545c'; g.lineWidth = 6; g.fillStyle = '#eef1f1'; g.beginPath(); g.arc(x, h / 2, 40, 0, 7); g.fill(); g.stroke(); }
    yazi(g, 'AĞRI / DOĞUBAYAZIT', w / 2, 22, 28, '#15344d', { en: w - 250 }); yazi(g, 'MUSTAFA YASUBUĞA', w / 2, 65, 58, r, { en: w - 240 }); yazi(g, 'İLK VE ORTAOKULU', w / 2, 112, 36, r, { en: w - 250 }); } }); }
  // duvardaki bayrak
  { const s = sg + 9.4; parca(B, F, s, s + 0.06, y(SA - 3.2), y(SA - 0.9), '#d8dbdd', 0.3, TIP.METAL); parca(B, F, s + 0.06, s + 0.6, y(SA - 1.9), y(SA - 0.95), '#c8102e', 0.3, TIP.PVC); B.lamba.push(q(GU, PV + 0.6, F0 + 3)); }
}

function anaokulu(B) {
  const { y, q } = kotlar(B, A, A(1, AV + 5)), R = duvarlar(B, dunya(A, [-AL, -AV, AL, AV]), y(AF), AE - AF, AKREM, { borusuz: true });
  const pen = (F, s) => tekPencere(B, F, s, y(AF + 1.05), 1.15, 1.4, { stil: 1, cerceve: KOYU, sove: '#4a4d52', sadeCam: B.mobil });
  R.forEach((F, i) => {
    parca(B, F, -0.05, F.L + 0.05, y(-1.4), y(AF + 0.02), SUBASMAN, 0.06, TIP.TAS);
    for (const [a, b] of [[0, 0.8], [F.L - 0.8, F.L]]) parca(B, F, a, b, y(AF), y(AE), KIRMIZI, 0.05);
    if (i === 0) { for (const s of [2.2, 3.5, 4.8]) { pen(F, s); pen(F, F.L - s); } for (const s of [8.1, F.L - 8.1]) pen(F, s);
      for (const [a, b] of [[5.8, 6.7], [F.L - 6.7, F.L - 5.8]]) parca(B, F, a, b, y(AF), y(AE), KIRMIZI, 0.06);
      camKapi(B, F, F.L / 2 - 0.85, F.L / 2 + 0.85, y(AF), y(AF + 2.35), { cerceve: KOYU, kanat: 0.85 }); }
    else { const orta = i === 1; if (orta) parca(B, F, F.L / 2 - 3, F.L / 2 + 3, y(AF), y(AE), KIRMIZI, 0.04);
      [2, 4.6, 7.2].flatMap((s) => [s, F.L - s]).forEach((s, k) => { if (orta) pano(B, F, s - 0.6, s + 0.6, y(AF + 0.9), y(AF + 2.5), ['#2b3f9e', '#b9304a', '#2f7d4f', '#c9788a', '#b9304a', '#2b3f9e'][k], 0.06); else pen(F, s); });
      if (orta) for (const s of [F.L / 2 - 1.3, F.L / 2 + 1.3]) pen(F, s); }
  });
  kirma(B, A, [-AL, -AV, AL, AV], y(AE + 0.22), 0.8, 3.5, ADAM, AALIN);
  // yükselen fener kat
  { const r = [-3.8, 2, 3.8, 8], L = duvarlar(B, dunya(A, r), y(AE + 0.3), 3.4, KIRMIZI, { borusuz: true });
    for (const F of L) for (const [a, b] of [[0.4, F.L / 2 - 0.35], [F.L / 2 + 0.35, F.L - 0.4]]) camKapi(B, F, a, b, y(AF + 5.95), y(AF + 6.55), { cerceve: CERCEVE, kanat: 0.85, o: 0.04 });
    kirma(B, A, r, y(AE + 3.92), 0.55, 0.7, ADAM, AALIN); }
  // üçgen alınlıklı giriş
  const e = AF + 2.95, on = AV + 2.55;
  prizma(B, AD, [[-4.5, y(e)], [4.5, y(e)], [0, y(AF + 4.55)]], AV - 1.2, on, KIRMIZI, { ust: ADAM });
  { const c = A(0, AV + 1.3); B.kutu(...c, 4.35, 1.3, y(e - 0.3), y(e), AKREM, { U: A.U, alt: true }); }
  for (const s of [-4, 4]) { const p = A(s, AV + 2.25); B.kutu(...p, 0.3, 0.3, y(AF - 0.05), y(e), KIRMIZI, { U: A.U, ust: false }); nokta(B, p, 0.3); }
  { const F = yuz(A(-4.4, on), A(4.4, on)), m = F.L / 2, n = B.mobil ? 8 : 16; cokgen(B, Array.from({ length: n }, (_, i) => F.P(m + 0.36 * Math.cos((i * 2 * Math.PI) / n), y(AF + 3.9) + 0.36 * Math.sin((i * 2 * Math.PI) / n), 0.02)), KOYU, F.n);
    LEV.push({ F, s: [m - 1.75, m + 1.55], y: [y(AF + 2.9), y(AF + 3.45)], o: 0.05, px: [640, 112], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#d9488c', 0, 0, w, h); g.fillStyle = '#eef1f1'; g.beginPath(); g.arc(58, h / 2, 40, 0, 7); g.fill(); g.strokeStyle = '#8f2a2c'; g.lineWidth = 5; g.stroke();
      yazi(g, 'AĞRI - DOĞUBAYAZIT', 370, 30, 32, '#1c1c24', { en: w - 140 }); yazi(g, 'HANİ BABA ANAOKULU', 370, 76, 52, '#1c1c24', { en: w - 130 }); } }); }
  // sahanlık, basamaklar, soldan (kuzeyden) rampa
  const zf = y(AF - 0.02), dip = B.Y(...A(1, AV + 4.5)), ra = B.Y(...A(-9.6, AV + 1.1)), v1 = AV + 2.6;
  prizma(B, A, [[AV, dip - 0.8], [v1, dip - 0.8], [v1, zf], [AV, zf]], -4.3, 4.3, SUBASMAN, { ust: '#b7b0a2' }); yuruAlan(B, A, [-4.3, AV - 0.01, 4.3, v1], zf);
  merdiven(B, A, { u0: -1.9, u1: 3.9, v0: v1, ust: zf, alt: dip, renk: ['#b7ad98', '#aca28e'], alin: '#948b79' });
  for (const s of [-1.9, 3.9]) B.engel.push([...A(s, v1), ...A(s, v1 + 1.3), 0.08]);
  korkuluk(B, [q(-4.2, v1 - 0.05, AF), q(-1.95, v1 - 0.05, AF)], { renk: DEMIR });
  const u0 = -9.4, va = AV + 0.2, vb = AV + 1.85, p = (u, v, h) => { const w = A(u, v); return [w[0], h, w[1]]; };
  cokgen(B, [p(u0, va, ra + 0.01), p(-4.3, va, zf), p(-4.3, vb, zf), p(u0, vb, ra + 0.01)], '#a5a19a', UST);
  cokgen(B, [p(u0, vb, ra - 0.4), p(-4.3, vb, ra - 0.4), p(-4.3, vb, zf), p(u0, vb, ra + 0.01)], SUBASMAN, [A.V[0], 0, A.V[1]]);
  yuruAlan(B, A, [u0, AV - 0.01, -4.29, vb], (u) => ra + 0.01 + ((zf - ra - 0.01) * (u - u0)) / (-4.3 - u0));
  for (const v of [vb, va]) korkuluk(B, [p(u0, v, ra + 0.01), p(-4.35, v, zf)], { renk: DEMIR, adim: 0.6 });
  bayrak(B, A(6, AV + 3.3), 5.6, 0.8, 1.4); nokta(B, A(6, AV + 3.3), 0.7);
}

function avlu(B) {
  tel(B, KAMPUS, { duvar: '#cfc9b8', ust: '#ded9ca', dh: 0.9, kal: 0.24, h: 1.7, demir: DEMIR, adim: 6, ince: false });
  // iki avlu arasındaki alçak duvar: binanın yanında geçit kalır
  B.duvar([-4284.4, -5668.6], [-4261, -5670.8], 1, 0.22, '#cfc9b8', { ust: '#ded9ca' }); B.engel.push([-4284.4, -5668.6, -4261, -5670.8, 0.14]);
  for (const s of [-3.3, 3.3]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.24, 0.24, g - 0.5, g + 2.1, '#cfc9b8', { U: G.U }); nokta(B, p, 0.26); }
  kanat(B, G(3.45, -0.3), G(6.2, -0.45), { h: 1.7, demir: DEMIR }); kanat(B, G(-3.45, -0.3), G(-6.2, -0.45), { h: 1.7, demir: DEMIR }); rampa(B, G, [-2, 2, -2.8, -5, -10]);
  // saha çizgileri
  for (const v of B.mobil ? [-5650] : [-5662, -5656, -5650]) B.yama([[-4274, v], [-4262, v - 0.3], [-4262, v - 0.18], [-4274, v + 0.12]], 0.05, '#dddbd2', { adim: 14 });
  // avludaki siyah beyaz direk
  { const p = [-4266.5, -5655], g = B.Y(...p); for (let i = 0; i < 6; i++) B.kutu(...p, 0.07, 0.07, g + i * 0.25, g + (i + 1) * 0.25, i % 2 ? '#e8e8e4' : '#222427', { ust: false }); B.kutu(...p, 0.065, 0.065, g + 1.5, g + 3.6, '#e8e8e4'); nokta(B, p, 0.12); }
  const K = cerceve([-4276.9, -5641.4], 0); kulube(B, K, [-3.3, -2.6, 3.3, 2.6], { duvar: AKREM, dam: DAM, sacak: AALIN, h: 2.5, pencere: [2], kapi: 1 });
}

export const yassubogaKur = (zemin, { mobil = false } = {}) => { LEV = []; const R = bolumKur('dogu_yassuboga', [['okul', O, (B) => { ilkokul(B); anaokulu(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_yassuboga', O, zemin, LEV, { mobil, boy: 512 }); };
export const YASSUBOGA_OLCU = { TABAN, YURU: [[G(0, -5), W(GU, 17), W(GU, PV + 2)], [G(0, -5), [-4264, -5662], [-4258.5, -5672], A(1, AV + 6), A(1, AV + 4)]] };
