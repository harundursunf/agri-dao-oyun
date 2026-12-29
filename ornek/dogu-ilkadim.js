// İlkadım Anaokulu (Büyük Ağrı Mah. Negrican Sk. 24, Doğubayazıt): tek katlı, beyaz sıvalı, kırmızı kırma çatılı, taş subasmanlı yapı.
// Kaynak: iletisim/kurumlar/foto-dogubayazit/ilkadim.jpg, ilkadim-giris.jpg; yer ve taban okul8-yerler.md + uydu (okul7-rapor/ilkadim).
// TAHMİN: ölçüler (fotoğraf oranı), arka ve doğu yüzleri, batı yüzünün arka pencereleri, rampa boyu, bahçe duvarının yüksekliği ve
// kapının genişliği.
import { bolumKur, cerceve, dunya, icinde, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, prizma, korkuluk, yuruAlan, tel, kanat, rampa, doguMi, yuvarla, duvarKes } from './okul-ortak.js';

const O = [-7028.3, -4294.05], W = cerceve(O, 26.8); // u doğu-güneydoğuya, +v güney-güneybatıya (ön yüz)
const G = cerceve([-7017.4, -4270.4], 264.4); // avlu kapısı: u kuzeye, +v sokağa
const HL = 9.3, HV = 8;
const F0 = 0.9, SA = 4.1, ALT = 0.5; // döşeme, saçak, subasman üstü
const BEYAZ = '#d6dad9', DAM = '#6e252b', SACAK = '#62262c', TAS = '#8b877e', BETON = '#a5a19a', CERCEVE = '#3a3533', SOVE = '#c2c5c3', MAVI = '#2c7693', TURKUAZ = '#5597a6', UST = [0, 1, 0];
const PV = 9.9, P0 = 0, P1 = 6.5, RU = 12.8; // sahanlığın ön kenarı ve u sınırları, rampanın ucu
const DUVARHAT = [G(3.2, 0), [-7017.8, -4274.5], [-7017.5, -4278.7], [-7010.2, -4303], [-7022, -4303], [-7027.5, -4308.5], [-7034.5, -4308.5], [-7046, -4297], [-7093, -4270.5], [-7060, -4266], [-7035, -4264.5], [-7017, -4266.3], G(-3.2, 0)];
const TABAN = { ana: [W(-HL, HV - 0.8), W(-1.9, HV - 0.8), W(-1.9, HV), W(5.2, HV), W(5.2, HV - 0.5), W(HL, HV - 0.5), W(HL, -HV), W(-HL, -HV)], teras: dunya(W, [P0, HV, P1, PV]) };
export const ILKADIM_YER = [{ x: -7045, z: -4292, r: 52 }];
export const ilkadimBos = (x, z) => x > -7095 && x < -7004 && z > -4320 && z < -4263 && icinde(x, z, DUVARHAT);
export function ilkadimVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!doguMi(sehir) || sehir.doguIlkadim) return 0; const n = yerAc(sehir, 'ilkadim', TABAN, { temiz: [dunya(W, [-HL, -HV, HL, PV + 2])] }); duvarAyikla(sehir, ilkadimBos); duvarKes(sehir, ilkadimBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(DUVARHAT), t: 'bahce' }, { p: yuvarla([G(3, -0.1), [-7027, -4280], W(-3, 13.5), W(-3, 9), W(7, 9), [-7019, -4276], G(-3, -0.1)]), t: 'otopark' });
  (sehir.agacOlculu ??= []).push(yuvarla(DUVARHAT)); sehir.doguIlkadim = true; return n;
}

let LEV = [];
const nokta = (B, w, r) => B.engel.push([...w, w[0] + 0.01, w[1], r]);

function okul(B) {
  const zt = B.Y(...W(1.4, PV + 2)), y = (h) => zt + h, q = (u, v, h) => { const p = W(u, v); return [p[0], y(h), p[1]]; };
  const R = duvarlar(B, TABAN.ana, y(ALT), SA - ALT, BEYAZ, { borusuz: true });
  for (const F of R) { parca(B, F, -0.04, F.L + 0.04, y(-1.4), y(ALT), TAS, 0.05, TIP.TAS); const h = Math.max(B.Y(...F.a), B.Y(...F.b)) + 0.45; if (h < y(ALT)) parca(B, F, -0.02, F.L + 0.02, h, y(ALT), BEYAZ, 0.07); parca(B, F, -0.02, F.L + 0.02, y(ALT), y(ALT + 0.55), BEYAZ, 0.02); parca(B, F, -0.04, F.L + 0.04, y(SA - 0.12), y(SA), SOVE, 0.05); }
  const pen = (F, s, h0, w, h) => tekPencere(B, F, s, y(h0), w, h, { stil: 1, cerceve: CERCEVE, sove: SOVE, sadeCam: B.mobil });
  const kucuk = (F, s) => pen(F, s, 2.35, 0.8, 0.95), dar = (F, s) => pen(F, s, 1.7, 0.55, 1.65), buyuk = (F, s) => pen(F, s, 1.8, 1.5, 1.5);
  // yüzler: 0 ön sol kanat, 2 giriş çıkıntısı, 4 ön sağ, 5 doğu, 6 arka, 7 batı
  for (const s of [1.5, 3.4, 5.5]) kucuk(R[0], s);
  dar(R[4], 0.75); buyuk(R[4], 2.6);
  for (const s of [3, 6.2]) buyuk(R[5], s); for (const s of [9.6, 11.4, 13.2]) kucuk(R[5], s);
  for (const s of [2.2, 5.4, 13.2, 16.4]) buyuk(R[6], s); for (const s of [8.4, 10.2]) kucuk(R[6], s);
  for (const s of [3, 6.2, 9.4]) buyuk(R[7], s); for (const s of [12.6, 13.5]) dar(R[7], s);
  // çatı: ana kırma ve girişin üstünde öne çıkan küçük kırma
  kirma(B, W, [-HL, -HV, HL, HV - 0.5], y(SA + 0.2), 0.7, 2.1, DAM, SACAK);
  kirma(B, W, [-1.9, 2.5, 5.2, HV], y(SA + 0.24), 0.7, 1.55, DAM, SACAK);
  for (const [u, v] of [[-6.8, 2], [3.6, 0.8]]) { const p = W(u, v); B.kutu(...p, 0.28, 0.28, y(SA + 0.8), y(SA + 2.3), BEYAZ, { U: W.U }); for (const s of [-0.2, 0.2]) B.kutu(...W(u + s, v), 0.04, 0.2, y(SA + 2.3), y(SA + 2.5), CERCEVE, { U: W.U, ust: false }); B.kutu(...p, 0.38, 0.38, y(SA + 2.5), y(SA + 2.6), SACAK, { U: W.U, alt: true }); }
  // giriş: mavi doğramalı çift kanat, üstünde camlı pencere sırası; sağında tabela
  { const F = R[2], s = 1.4 + 1.9;
    camKapi(B, F, s - 1.2, s + 1.2, y(F0), y(F0 + 2.1), { cerceve: MAVI, kanat: 1.2, o: 0.06 });
    camKapi(B, F, s - 1.2, s + 1.2, y(F0 + 2.1), y(F0 + 2.65), { cerceve: MAVI, kanat: 0.6, o: 0.06 });
    LEV.push({ F, s: [s + 1.4, s + 2.95], y: [y(F0 + 1.8), y(F0 + 2.6)], o: 0.05, px: [496, 256], isiksiz: true, ciz: (g, w, h) => {
      dolgu(g, '#c96a80', 0, 0, w, h); dolgu(g, '#e9e9e4', 14, 14, w - 28, h - 28); g.strokeStyle = '#a8424c'; g.lineWidth = 7; g.beginPath(); g.arc(88, h / 2, 56, 0, 7); g.stroke();
      yazi(g, 'AĞRI - DOĞUBAYAZIT', 312, 76, 30, '#2a2224', { en: w - 190 }); yazi(g, 'İLKADIM', 312, 138, 66, '#2a2224', { en: w - 190 }); yazi(g, 'ANAOKULU', 312, 198, 52, '#2a2224', { en: w - 190 }); } }); }
  // taş duvarlı sahanlık, basamaklar, doğuya inen rampa, turkuaz korkuluklar
  const zf = y(F0 - 0.02), dip = B.Y(...W(1.4, PV + 1.6)), ra = B.Y(...W(RU, 9)), va = HV - 0.5;
  prizma(B, W, [[va, dip - 0.8], [PV, dip - 0.8], [PV, zf], [va, zf]], P0, P1, TAS, { tip: TIP.TAS, ust: BETON }); yuruAlan(B, W, [P0, va, P1, PV], zf);
  const m = merdiven(B, W, { u0: P0, u1: 3, v0: PV, ust: zf, alt: dip, renk: [BETON, '#99958e'], alin: '#85817a' });
  for (const u of [P0 + 0.04, 2.96]) korkuluk(B, [q(u, PV - 0.05, F0), [W(u, PV + m.n * 0.3)[0], dip, W(u, PV + m.n * 0.3)[1]]], { renk: TURKUAZ, adim: 0.7 });
  korkuluk(B, [q(P0 + 0.04, HV + 0.1, F0), q(P0 + 0.04, PV - 0.05, F0)], { renk: TURKUAZ, adim: 0.6 });
  korkuluk(B, [q(3.05, PV - 0.05, F0), q(P1, PV - 0.05, F0)], { renk: TURKUAZ, adim: 0.6 });
  const vr = 8.1, p = (u, v, h) => { const w = W(u, v); return [w[0], h, w[1]]; };
  cokgen(B, [p(P1, vr, zf), p(RU, vr, ra + 0.01), p(RU, PV, ra + 0.01), p(P1, PV, zf)], BETON, UST);
  for (const [v, s] of [[PV, 1], [vr, -1]]) cokgen(B, [p(P1, v, ra - 0.4), p(RU, v, ra - 0.4), p(RU, v, ra + 0.01), p(P1, v, zf)], TAS, [s * W.V[0], 0, s * W.V[1]], TIP.TAS);
  yuruAlan(B, W, [P1 - 0.01, vr, RU, PV], (u) => zf + ((ra + 0.01 - zf) * (u - P1)) / (RU - P1));
  for (const v of [vr + 0.05, PV - 0.05]) korkuluk(B, [p(P1, v, zf), p(RU, v, ra + 0.01)], { renk: TURKUAZ, adim: 0.6 });
  // bayrak direği ve çanak antenli direk
  { const b = W(4.4, PV + 1.4); bayrak(B, b, 6.2, 0.8, 1.3); nokta(B, b, 0.15); }
  { const d = W(-2.8, HV + 0.7), g = B.Y(...d); B.kutu(...d, 0.04, 0.04, g - 0.2, g + 5.9, '#d5d8d8', { ust: false }); nokta(B, d, 0.1);
    const F = yuz(W(-3.5, HV + 0.78), W(-2.7, HV + 0.78)), n = B.mobil ? 6 : 12; cokgen(B, Array.from({ length: n }, (_, i) => F.P(0.4 + 0.38 * Math.cos((i * 2 * Math.PI) / n), g + 5.9 + 0.38 * Math.sin((i * 2 * Math.PI) / n), 0)), '#c4c8c8', F.n); }
}

function avlu(B) {
  tel(B, DUVARHAT, { duvar: '#c6c6c0', ust: '#d3d3cd', dh: 1.45, h: 1.45, kal: 0.24, adim: 6, ince: false });
  for (const s of [-3.2, 3.2]) { const p = G(s, 0), g = B.Y(...p); B.kutu(...p, 0.22, 0.22, g - 0.5, g + 1.9, '#c6c6c0', { U: G.U }); nokta(B, p, 0.24); }
  for (const s of [-1, 1]) kanat(B, G(3.15 * s, -0.35), G(3.45 * s, -3.1), { h: 1.6, demir: CERCEVE });
  rampa(B, G, [-2.4, 2.4, 2.1, 1.3, -5.5]);
}

export const ilkadimKur = (zemin, { mobil = false } = {}) => { LEV = []; const R = bolumKur('dogu_ilkadim', [['okul', O, (B) => { okul(B); avlu(B); }]], zemin, mobil); return levhaKur(R, 'dogu_ilkadim', O, zemin, LEV, { mobil, boy: 512 }); };
export const ILKADIM_OLCU = { TABAN, YURU: [[G(0, -6), W(1.4, PV + 4), W(1.4, PV - 0.8)]] };
