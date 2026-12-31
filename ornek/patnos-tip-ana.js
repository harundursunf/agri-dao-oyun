// Patnos'taki Bakanlık tip anaokulu (Nene Hatun, Süphan, Çiçek Bahçesi): iki kat, kırmızı kırma dam, moloz taş subasman,
// dikey çerçeveli pencere sütunları, sağa yakın çıkık kapı kutusu, solunda rampa, sağ uçta küçük pencereler (kodla çizim).
//   tipAna(ayar) → { YER, veri, bos, kur, OLCU }. Yer, renk, tabela, avlu, kapı ve ağaçlar ayardan gelir.
// u boyuna eksen (avludan bakana göre +u sağ), +v giriş yüzüne.
// Kaynak: iletisim/kurumlar/foto-patnos/nenehatun.jpg (cephe düzeni, ölçüler fotoğraf oranından).
// TAHMİN (üç okulda): yan ve arka yüzler, dam yüksekliği ve baca, bahçe duvarı, kapının yeri, bayrak, ağaçlar.
import { bolumKur, cerceve, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, icinde, TIP, yerAc, bayrak } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const UST = [0, 1, 0], YB = 12.5, EN = 10, SA = 8.9, SH = 0.85, TU = 1.05;
const SUT = [-10.95, -7.55, -4.15, -0.75]; // ön yüzdeki dört pencere sütunu
const PU0 = 1.3, PU1 = 8.1, PM = (PU0 + PU1) / 2, VS = EN + 1.9; // giriş kutusu ve sahanlık
const R0 = PU0 - 7, VR = EN + 1.5; // rampa
const DAM = '#8a3a34', SACAK = '#4a3f40', DOGRAMA = '#e8eae9', TAS = '#77716a';

export function tipAna(a) {
  const { kod, O, ACI } = a, W = cerceve(O, ACI), G = cerceve(a.kapi, a.kapiAci), araba = !!a.yol, KY = araba ? 3.35 : 1.3;
  const PL = [[-YB, EN], [YB, EN], [YB, -EN], [-YB, -EN]]; // yüz sırası: 0 giriş, 1 +u ucu, 2 arka, 3 −u ucu
  const TABAN = { ana: PL.map(([u, v]) => W(u, v)) };
  const bos = (x, z) => icinde(x, z, a.kampus);
  const yolda = (x, z) => araba && [...a.yol, G(0, -3)].some((q, i, L) => { if (!i) return false; const p = L[i - 1], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz) < 4; });

  function veri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
    const im = `patnos${kod[0].toUpperCase()}${kod.slice(1)}`; if (!patnosMi(sehir) || sehir[im]) return 0;
    const n = yerAc(sehir, kod, TABAN, { sil: a.sil, temiz: [a.kampus] }); duvarKes(sehir, bos, 2);
    (sehir.sehirZemin ??= []).push({ p: yuvarla(a.kampus), t: 'bahce' }, { p: yuvarla(a.avlu), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(a.kampus));
    sehir.mahalleAgac = (sehir.mahalleAgac ?? []).filter(([x, z]) => !bos(x, z) && !yolda(x, z)); sehir.mahalleAgac.push(...a.agac);
    if (araba) yolEkle(sehir, [...a.yol, G(0, -3)], 5.5, a.yolTur ?? 'servis', { kose: 3 }); sehir[im] = true; return n;
  }

  let LEV = null;
  function yapi(B) {
    const zt = B.Y(...W(PM, VS + 2)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, on = [W.V[0], 0, W.V[1]];
    const L = duvarlar(B, TABAN.ana, y(-1.5), SA + 1.5, a.duvar, { borusuz: true });
    const pen = { stil: 1, cerceve: DOGRAMA, sove: DOGRAMA };
    const buyuk = (F, sx, h) => tekPencere(B, F, sx, y(h), 2.0, 1.9, pen);
    const kucuk = (F, sx, h) => tekPencere(B, F, sx, y(h), 0.75, 0.75, pen);
    // dikey çerçeve: iki pencere ve aralarındaki krem pano
    const sutun = (F, sx, renk, alt = true) => {
      const h0 = alt ? 1.95 : 6.25, h1 = 8.62;
      parca(B, F, sx - 1.25, sx + 1.25, y(h0), y(h1), a.pano, 0.03);
      if (renk) { for (const d of [-1.34, 1.16]) parca(B, F, sx + d, sx + d + 0.18, y(h0), y(h1), renk, 0.09); for (const h of [h0 - 0.12, h1]) parca(B, F, sx - 1.34, sx + 1.34, y(h), y(h + 0.14), renk, 0.09); }
      buyuk(F, sx, 6.5); if (alt) buyuk(F, sx, 2.25);
    };
    L.forEach((F, i) => {
      parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(TU), TAS, 0.07, TIP.TAS); parca(B, F, -0.05, F.L + 0.05, y(SA - 0.14), y(SA), SACAK, 0.08);
      if (i === 0) return;
      const S = i % 2 ? [2.8, 7.6, 12.4, 17.2] : [2.4, 6.2, 10.2, 14.8, 18.8, 22.6];
      S.forEach((sx, k) => sutun(F, sx, a.cerceveler?.[k % a.cerceveler.length]));
    });
    const F = L[0], S = (u) => u + YB;
    SUT.forEach((u, k) => sutun(F, S(u), a.cerceveler?.[k % a.cerceveler.length]));
    sutun(F, S(PM), a.ustCerceve, false); // girişin üstündeki pencere (tabela önünü kısmen örter)
    // sağ uçta küçük yatay pencereler, altlı üstlü
    for (const [h0, h1, renk] of [[6.55, 8.25, a.sagUst], [2.1, 3.75, a.sagAlt]]) {
      parca(B, F, S(8.55), S(12.1), y(h0), y(h1), a.pano, 0.03);
      if (renk) { for (const h of [h0 - 0.12, h1]) parca(B, F, S(8.5), S(12.2), y(h), y(h + 0.14), renk, 0.09); if (h0 > 5) for (const u of [8.5, 12.04]) parca(B, F, S(u), S(u + 0.16), y(h0), y(h1), renk, 0.09); }
      for (const u of [9.15, 11.45]) kucuk(F, S(u), h0 + 0.5);
    }
    kirma(B, W, [-YB, -EN, YB, EN], y(SA + 0.05), 0.55, 2.4, DAM, SACAK, '#d9d4c9');
    { const p = W(8.4, 4.5); B.kutu(...p, 0.45, 0.45, y(SA + 0.5), y(SA + 2.6), '#a0564a', { U: W.U }); B.kutu(...p, 0.6, 0.6, y(SA + 2.6), y(SA + 2.85), '#3f4348', { U: W.U }); }

    // ---- giriş: kapı, sahanlık, merdiven, iki ayak, kapı kutusu ----
    camKapi(B, F, S(PM - 1.75), S(PM + 1.75), y(SH), y(SH + 3), { cerceve: '#2b3035', kanat: 0.85 });
    B.kutu(...W(PM, (EN + VS) / 2), (PU1 - PU0) / 2, (VS - EN) / 2, y(-1), y(SH - 0.02), '#8d8981', { U: W.U, ust: false });
    cokgen(B, [q(PU0, EN, SH), q(PU1, EN, SH), q(PU1, VS, SH), q(PU0, VS, SH)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [PU0, EN - 0.05, PU1, VS + 0.01], y(SH));
    const dip = B.Y(...W(PM, VS + 2));
    merdiven(B, W, { u0: PU0 + 0.5, u1: PU1 - 0.5, v0: VS, ust: y(SH), alt: dip, bas: 0.34, h: 0.165, renk: ['#8f8c86', '#86837d'], alin: '#6f6d68' });
    for (const u of [PU0 + 0.24, PU1 - 0.24]) { const p = W(u, VS - 0.3); B.kutu(...p, 0.24, 0.24, y(SH - 0.05), y(5), a.kutu, { U: W.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.26]); }
    B.kutu(...W(PM, (EN + VS) / 2), (PU1 - PU0) / 2, (VS - EN) / 2, y(4.9), y(5.45), a.kutu, { U: W.U, alt: true });
    B.kutu(...W(PM, VS - 0.15), (PU1 - PU0) / 2 - 0.05, 0.12, y(5.45), y(7.45), a.kutu, { U: W.U });
    LEV = { F: L[0], s: [S(PU0 + 0.12), S(PU1 - 0.12)], y: [y(5.52), y(7.38)], o: VS - 0.02 - EN };
    // ---- rampa ve korkuluğu ----
    const d0 = B.Y(...W(R0, EN + 0.75)) + 0.02;
    cokgen(B, [[R0, EN, d0], [PU0, EN, y(SH)], [PU0, VR, y(SH)], [R0, VR, d0]].map(([u, v, h]) => { const w = W(u, v); return [w[0], h, w[1]]; }), '#9c9993', UST, TIP.MERMER);
    cokgen(B, [[R0, d0 - 0.4], [PU0, d0 - 0.4], [PU0, y(SH)], [R0, d0]].map(([u, h]) => { const w = W(u, VR); return [w[0], h, w[1]]; }), TAS, on, TIP.TAS);
    yuruAlan(B, W, [R0, EN - 0.05, PU0 + 0.02, VR], (u) => d0 + (y(SH) - d0) * Math.max(0, Math.min(1, (u - R0) / (PU0 - R0))));
    { const P = (u, h) => { const w = W(u, VR - 0.08); return [w[0], d0 + (y(SH) - d0) * ((u - R0) / (PU0 - R0)) + h, w[1]]; };
      for (let k = 0; k <= 4; k++) { const u = R0 + ((PU0 - R0) * k) / 4; B.boru(P(u, -0.05), P(u, 0.95), 0.025, '#b9bdc0', { m: 4 }); }
      for (const h of [0.55, 0.95]) B.boru(P(R0, h), P(PU0, h), 0.028, '#b9bdc0', { m: 4 });
      B.engel.push([...W(R0, VR - 0.08), ...W(PU0, VR - 0.08), 0.08]); }
    // merdiven küpeştesi (sağ yan)
    { const u = PU1 - 0.55; B.boru(q(u, VS, SH + 0.9), [W(u, VS + 1.6)[0], dip + 0.9, W(u, VS + 1.6)[1]], 0.028, '#b9bdc0', { m: 4 }); for (const [v, h] of [[VS, y(SH)], [VS + 1.6, dip]]) { const p = W(u, v); B.boru([p[0], h - 0.1, p[1]], [p[0], h + 0.9, p[1]], 0.025, '#b9bdc0', { m: 4 }); } }
    // bayrak direği
    { const p = W(11.9, EN + 1.6); bayrak(B, p, 6.6, 0.95, Math.atan2(W.U[1], W.U[0])); B.engel.push([...p, p[0] + 0.01, p[1], 0.25]); }
  }

  function avlu(B) {
    const T = { duvar: '#8a857b', ust: '#aca699', dh: 0.9, kal: 0.3, h: 1.75, demir: '#3a3f44', adim: 3.2, ince: false };
    tel(B, [G(KY, 0), ...a.tel, G(-KY, 0)], T);
    for (const d of [-KY, KY]) { const p = G(d, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#8a857b', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
    if (araba) { kanat(B, G(3.45, -0.32), G(6.2, -0.45)); kanat(B, G(-6.2, -0.45), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10], a.rampaRenk ? 0.36 : 0.4, a.rampaRenk); }
    else kanat(B, G(1.35, -0.3), G(1.6, -1.6));
  }

  const levhalar = () => [{
    F: LEV.F, s: LEV.s, y: LEV.y, o: LEV.o, px: [640, 184], isiksiz: true,
    ciz: (g, w, h) => {
      dolgu(g, a.tabela, 0, 0, w, h); g.fillStyle = '#f6f3f0'; g.beginPath(); g.roundRect(14, 12, w - 28, h - 24, 60); g.fill();
      g.strokeStyle = '#b4343c'; g.lineWidth = 5; for (const r of [52, 40]) { g.beginPath(); g.arc(90, h / 2, r, 0, 7); g.stroke(); }
      yazi(g, 'AĞRI - PATNOS', 372, 40, 25, '#2a2a30', { en: 440 }); yazi(g, a.yazi[0], 372, 90, 56, '#1f1f26', { en: 450 }); yazi(g, a.yazi[1], 372, 146, 56, '#1f1f26', { en: 450 });
    },
  }];
  const kur = (zemin, { mobil = false } = {}) => { const R = bolumKur(`patnos_${kod}`, [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, `patnos_${kod}`, O, zemin, levhalar(), { mobil, boy: 256 }); };
  return { YER: [{ x: Math.round(O[0]), z: Math.round(O[1]), r: 45 }], veri, bos, kur, OLCU: { TABAN, YURU: [[G(0, -3), W(PM, VS + 8), W(PM, VS + 4), W(PM, EN + 0.8)]] } };
}
