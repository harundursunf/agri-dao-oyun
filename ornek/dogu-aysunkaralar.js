// Doğubayazıt, Öğretmen Aysun Karalar Anaokulu (Ahmedihani Mah.). Yer ve taban: Bing/Esri uydu karesi ile oyundaki g-ahmedi-hani-18.
// Görünüş: iletisim/kurumlar/foto-dogubayazit/aysunkaralar.jpg (tek kat, ayaklı beşik alınlıklı giriş, kırmızı kırma çatı, yükseltilmiş ışıklık).
// TAHMİN: ön yüzün doğuya (avluya) baktığı, yan ve arka yüzlerin pencere dizilişi, ışıklığın ölçüsü ve arka yüzleri, güney avlu duvarı, avlu zemini.
// Duvardaki resimler yalnız sade ağaç, mantar ve ev; fotoğraftaki çizgi film kahramanları bilerek çizilmedi.
import { bolumKur, cerceve, dunya, icinde, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, bayrak, TIP, yerAc } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, korkuluk, yuruAlan, doguMi, yuvarla, rampa } from './okul-ortak.js';

// u kuzeye, +v doğuya (ön yüz)
const O = [-4469.65, -3808.8], A = cerceve(O, -104.2), AD = cerceve(O, -14.2); // AD: u = A'nın +v'si, v = −u
const HU = 12, HV = 11.4, AF = 0.9, AE = 4.2, v1 = HV + 2.4;
const DUVAR = '#c4c8c1', MAVI = '#86adc0', SUBASMAN = '#a9a69c', KIRMIZI = '#8c3537', ADAM = '#96403f', AALIN = '#62262a', KOYU = '#2b2d30', DEMIR = '#2b2e31', CERCEVE = '#e8eae9', UST = [0, 1, 0];
const KAMPUS = [[-4492.5, -3819.6], [-4483, -3820.6], [-4461, -3828], [-4437.5, -3829], [-4434.5, -3803.5], [-4454.5, -3798.6], [-4478.6, -3793.4], [-4489.5, -3816.8]];
const TABAN = { ana: dunya(A, [-HU, -HV, HU, HV]), teras: dunya(A, [-5.8, HV, 2.3, v1]) };
export const AYSUNKARALAR_YER = [{ x: -4466, z: -3810, r: 24 }];
export const aysunkaralarBos = (x, z) => x > -4494 && x < -4434 && z > -3830 && z < -3792 && icinde(x, z, KAMPUS);
export function aysunkaralarVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguAysunkaralar) return 0; const n = yerAc(sehir, 'aysunkaralar', TABAN);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla([[-4461, -3827], [-4440, -3828], [-4437, -3805], [-4455, -3801]]), t: 'otopark' });
  (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); sehir.doguAysunkaralar = true; return n;
}

let LEV = [];
const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);

function okul(B) {
  rampa(B, cerceve([-4494.1, -3818.9], 90), [-1.2, 1.2, 0.1, 0, -2.6], 0.47, '#b9b5ab'); // sokaktan avluya iniş (+v sokağa)
  const zt = B.Y(...A(0, HV + 4)), y = (h) => zt + h, q = (u, v, h) => { const p = A(u, v); return [p[0], zt + h, p[1]]; };
  const R = duvarlar(B, TABAN.ana, y(AF), AE - AF, DUVAR, { borusuz: true });
  const pen = (F, s, w = 1.35) => { tekPencere(B, F, s, y(AF + 1.3), w, 1.45, { stil: 1, cerceve: CERCEVE, sove: '#e8eae9', sadeCam: B.mobil });
    if (B.mobil) return; // beyaz demir parmaklık
    for (const h of [1.68, 2.02, 2.36]) parca(B, F, s - w / 2, s + w / 2, y(AF + h), y(AF + h + 0.045), CERCEVE, 0.07);
    for (const d of [-w / 4, 0, w / 4]) parca(B, F, s + d - 0.022, s + d + 0.022, y(AF + 1.3), y(AF + 2.75), CERCEVE, 0.075); };
  const F0 = R[0], w0 = A(-HU, HV), duz = Math.hypot(F0.a[0] - w0[0], F0.a[1] - w0[1]) < 1, S = (u) => (duz ? u + HU : HU - u); // u → ön yüzdeki s
  R.forEach((F, i) => {
    parca(B, F, -0.05, F.L + 0.05, y(-1.6), y(AF + 0.02), SUBASMAN, 0.06, TIP.TAS);
    if (i === 0) {
      parca(B, F, ...[S(-5.8), S(2.3)].sort((a, b) => a - b), y(-1.6), y(AF), MAVI, 0.08);
      for (const u of [-10.3, -8.6, -6.9, 6.9, 8.6, 10.3]) pen(F, S(u));
      for (const u of [-2.75, 2.75]) pen(F, S(u), 0.85);
      camKapi(B, F, F.L / 2 - 0.9, F.L / 2 + 0.9, y(AF), y(AF + 2.45), { cerceve: KOYU, kanat: 0.9 });
    } else for (const s of [2.4, 4.2, F.L / 2 - 1.1, F.L / 2 + 1.1, F.L - 4.2, F.L - 2.4]) pen(F, s);
  });
  resimler(B, F0, S, y);
  kirma(B, A, [-HU, -HV, HU, HV], y(AE + 0.2), 0.8, 3, ADAM, AALIN);
  // yükselen ışıklık
  { const r = [-4.5, -3.4, 4.5, 5], L = duvarlar(B, dunya(A, r), y(AE + 0.6), 4, KIRMIZI, { borusuz: true });
    for (const F of L) for (const [a, b] of [[0.5, F.L / 2 - 0.4], [F.L / 2 + 0.4, F.L - 0.5]]) camKapi(B, F, a, b, y(7.5), y(8.3), { cerceve: KOYU, kanat: 1.2, o: 0.04 });
    kirma(B, A, r, y(AE + 4.62), 0.8, 1, ADAM, AALIN); }
  // alınlıklı giriş saçağı
  const e = AE + 0.02, on = HV + 2.45;
  prizma(B, AD, [[-2.35, y(e)], [2.35, y(e)], [2.35, y(e + 0.8)], [0, y(e + 1.75)], [-2.35, y(e + 0.8)]], HV - 0.6, on, DUVAR, { ust: ADAM });
  for (const s of [-1, 1]) B.A.cok([q(s * 2.55, on + 0.1, e + 0.74), q(0, on + 0.1, e + 1.8), q(0, HV - 0.6, e + 1.8), q(s * 2.55, HV - 0.6, e + 0.74)], ADAM, UST, TIP.SAC);
  { const c = A(0, HV + 1.2); B.kutu(...c, 2.3, 1.25, y(e - 0.25), y(e), DUVAR, { U: A.U, alt: true }); }
  for (const s of [-1.85, 1.85]) { const p = A(s, HV + 2.15); B.kutu(...p, 0.22, 0.22, y(AF - 0.05), y(e - 0.2), '#d6d8d2', { U: A.U, ust: false }); nokta(B, p, 0.24); }
  { const F = yuz(A(-2.35, on), A(2.35, on)), m = F.L / 2;
    LEV.push({ F, s: [m - 1.8, m + 1.8], y: [y(e + 0.06), y(e + 0.8)], o: 0.05, px: [640, 132], isiksiz: true, ciz: (g, w, h) => { dolgu(g, '#e4e6e2', 0, 0, w, h); g.strokeStyle = '#8f2a2c'; g.lineWidth = 4; g.beginPath(); g.arc(52, h / 2, 34, 0, 7); g.stroke();
      yazi(g, 'AĞRI - DOĞUBAYAZIT', 250, 26, 24, '#1c1c24', { en: w - 160 }); yazi(g, 'ÖĞRETMEN AYSUN KARALAR', w / 2 + 40, 66, 40, '#1c1c24', { en: w - 120 }); yazi(g, 'ANAOKULU', w / 2 - 80, 106, 40, '#1c1c24', { en: w - 160 }); } }); }
  // sahanlık, merdiven, sağdan (kuzeyden) rampa
  const zf = y(AF - 0.02), dip = B.Y(...A(0, v1 + 1.6)), ra = B.Y(...A(11.2, HV + 1));
  prizma(B, A, [[HV, dip - 0.8], [v1, dip - 0.8], [v1, zf], [HV, zf]], -5.8, 2.3, MAVI, { ust: '#b3aea2' }); yuruAlan(B, A, [-5.8, HV - 0.01, 2.3, v1], zf);
  merdiven(B, A, { u0: -1.9, u1: 1.9, v0: v1, ust: zf, alt: dip, renk: ['#9a9a96', '#8e8e8a'], alin: '#6f706d' });
  for (const s of [-1.9, 1.9]) korkuluk(B, [q(s, v1, AF), [A(s, v1 + 1.3)[0], dip, A(s, v1 + 1.3)[1]]], { renk: DEMIR, bar: [0.95] });
  korkuluk(B, [q(-5.75, HV + 0.1, AF), q(-5.75, v1 - 0.05, AF), q(-1.95, v1 - 0.05, AF)], { renk: DEMIR, adim: 0.6 });
  korkuluk(B, [q(2.25, HV + 1.9, AF), q(2.25, v1 - 0.05, AF)], { renk: DEMIR, adim: 0.3 });
  const u1 = 11.4, va = HV + 0.15, vb = HV + 1.85, p = (u, v, h) => { const w = A(u, v); return [w[0], h, w[1]]; };
  cokgen(B, [p(2.3, va, zf), p(u1, va, ra + 0.01), p(u1, vb, ra + 0.01), p(2.3, vb, zf)], '#a5a19a', UST);
  cokgen(B, [p(2.3, vb, ra - 0.5), p(u1, vb, ra - 0.5), p(u1, vb, ra + 0.01), p(2.3, vb, zf)], MAVI, [A.V[0], 0, A.V[1]]);
  yuruAlan(B, A, [2.29, HV - 0.01, u1, vb], (u) => zf + ((ra + 0.01 - zf) * (u - 2.3)) / (u1 - 2.3));
  for (const v of [vb, va]) korkuluk(B, [p(2.35, v, zf), p(u1, v, ra + 0.01)], { renk: DEMIR, adim: 0.6 });
  bayrak(B, A(8, HV + 3.4), 5.6, 0.8, 1.4); nokta(B, A(8, HV + 3.4), 0.5);
  // güney avlu duvarı
  const a = [-4454.6, -3798.6], b = [-4434.5, -3803.5];
  B.duvar(a, b, 1.5, 0.24, '#bdb9ad', { ust: '#cbc7bb' }); B.engel.push([...a, ...b, 0.15]);
}

// duvar resimleri: çim, ağaç, mantar ev, kemerli kule
function resimler(B, F, S, y) {
  const n = B.mobil ? 7 : 12;
  const cok = (P, renk, o) => cokgen(B, P.map(([u, h]) => F.P(S(u), y(h), o)), renk, F.n);
  const daire = (u, h, ru, rh, renk, o = 0.09, yarim = false) => cok(Array.from({ length: n }, (_, i) => { const t = yarim ? (i * Math.PI) / (n - 1) : (i * 2 * Math.PI) / n; return [u + ru * Math.cos(t), h + rh * Math.sin(t)]; }), renk, o);
  const kare = (u0, u1, h0, h1, renk, o = 0.08) => cok([[u0, h0], [u1, h0], [u1, h1], [u0, h1]], renk, o);
  const agac = (u, h, k) => { kare(u - 0.11 * k, u + 0.11 * k, 0.35, h, '#5d4232'); daire(u, h + 0.2 * k, 0.65 * k, 0.45 * k, '#2f6b48'); daire(u + 0.3 * k, h + 0.5 * k, 0.45 * k, 0.35 * k, '#3a7a50', 0.095); };
  const mantar = (u, h, k, govde, sapka) => { kare(u - 0.6 * k, u + 0.6 * k, 0.35, h, govde, 0.1); kare(u - 0.17 * k, u + 0.17 * k, 0.35, 0.35 + 0.6 * k, '#3d5f8c', 0.11); daire(u, h, 1.05 * k, 0.8 * k, sapka, 0.11, true); for (const [du, dh] of [[-0.5, 0.25], [0.05, 0.52], [0.52, 0.22]]) daire(u + du * k, h + dh * k, 0.17 * k, 0.12 * k, '#e2e0da', 0.12); };
  for (const [u0, u1] of [[-11.9, -5.85], [5.9, 11.9]]) { kare(u0, u1, 0.35, 1.05, '#3f8458', 0.075); for (let u = u0 + 0.6; u < u1 - 0.3; u += 1.2) daire(u, 1.02, 0.75, 0.4, '#4a9164', 0.078, true); }
  agac(-11, 2, 1.35); mantar(-9.1, 1.5, 1.35, '#c4a84a', '#8a5a66'); agac(-5.6, 1.75, 0.6);
  mantar(-4.6, 2.3, 0.9, '#c4a84a', '#8c3b35'); agac(2.25, 2.1, 0.75); agac(4.4, 2.6, 1.5);
  kare(5.6, 6.6, 0.35, 3.1, '#4f5a66', 0.1); daire(6.1, 3.1, 0.5, 0.55, '#4f5a66', 0.1, true); kare(5.9, 6.3, 2.2, 2.8, '#35598c', 0.11);
  mantar(10.8, 1.35, 1.05, '#d3cdbd', '#b9788a');
}

export const aysunkaralarKur = (zemin, { mobil = false } = {}) => { LEV = []; const R = bolumKur('dogu_aysunkaralar', [['okul', O, okul]], zemin, mobil); return levhaKur(R, 'dogu_aysunkaralar', O, zemin, LEV, { mobil, boy: 512 }); };
export const AYSUNKARALAR_OLCU = { TABAN, YURU: [[[-4497, -3818.8], [-4483, -3819.3], A(HU + 1.5, -HV + 6), A(HU + 1.5, HV + 4), A(0, HV + 5), A(0, HV + 1.2)], [A(0, HV + 5), A(10, HV + 5.5), A(13, HV + 3), A(13, HV + 1), A(10, HV + 1), A(1, HV + 1)]] };
