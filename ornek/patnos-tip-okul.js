// Patnos'taki Bakanlık tip okulu (Yunus Emre, Selahaddin Eyyubi, Nadir Bayar): 14 Nisan Ortaokulu (patnos-ondortnisan.js) ile aynı proje.
//   tipOkul(ayar) → { YER, veri, bos, kur, OLCU }. Yer, renk, tabela, ayna, avlu, kapı ve ağaçlar ayardan gelir (kodla çizim).
// ayar.s: 1 giriş avludan bakınca solda (14 Nisan), -1 aynalı. u boyuna eksen, +v avluya (avludan bakana göre +u sağ).
// TAHMİN (üç okulda): görünmeyen yüzler, bodrum pencereleri, yan kapı, rampa duvarı ölçüsü, bahçe teli, araba kapısı, ağaçlar.
import { bolumKur, cerceve, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, kirma, basamak, icinde, TIP, yerAc, bayrak } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { merdiven, yuruAlan, tel, kanat, rampa, prizma, disliKose, patnosMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const UST = [0, 1, 0], YB = 22, EN = 10.5, SUB = 1.5, KH = 3.4, SA = SUB + 4 * KH + 0.3, ORTA = SUB + 2 * KH + 0.15;
const CIFT = [-9.36, -4.73, -0.15, 4.48, 9.01, 13.69, 18.3]; // ön yüzdeki pencere çiftlerinin ortası (14 Nisan'da u)
const DAM = '#7b3b36', BEYAZ = '#e8eae9', MAVI = '#2a68ad', DOGRAMA = '#f1efe9';
const PV = 14.4; // giriş sundurmasının ön yüzü

export function tipOkul(a) {
  const { kod, O, ACI, s = 1 } = a, W = cerceve(O, ACI), G = cerceve(a.kapi, a.kapiAci), TAS = a.tas ?? '#77716a';
  const KU = -11.1 * s, PU0 = KU - 3.3, PU1 = KU + 3.3, TU = a.tasUst ?? 0.4; // taş subasmanın üstü
  const sira = (x, y) => (x < y ? [x, y] : [y, x]);
  const PL = [[-YB, EN], [YB, EN], [YB, -EN], [-YB, -EN]]; // yüz sırası: 0 avlu, 1 +u ucu, 2 arka, 3 −u ucu
  const TABAN = { ana: PL.map(([u, v]) => W(u, v)) };
  const bos = (x, z) => icinde(x, z, a.kampus);
  const yolda = (x, z) => [...a.yol, G(0, -3)].some((q, i, L) => { if (!i) return false; const p = L[i - 1], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz) < 4; });

  function veri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
    const bayrak = `patnos${kod[0].toUpperCase()}${kod.slice(1)}`; if (!patnosMi(sehir) || sehir[bayrak]) return 0;
    const n = yerAc(sehir, kod, TABAN, { sil: a.sil, temiz: [a.kampus] }); duvarKes(sehir, bos, 2);
    (sehir.sehirZemin ??= []).push({ p: yuvarla(a.kampus), t: 'bahce' }, { p: yuvarla(a.avlu), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(a.kampus));
    sehir.mahalleAgac = (sehir.mahalleAgac ?? []).filter(([x, z]) => !bos(x, z) && !yolda(x, z)); sehir.mahalleAgac.push(...a.agac);
    yolEkle(sehir, [...a.yol, G(0, -3)], 5.5, a.yolTur ?? 'servis', { kose: 3 }); sehir[bayrak] = true; return n;
  }

  let LEV = null;
  function yapi(B) {
    const zt = B.Y(...W(KU, 20)), y = (h) => zt + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, on = [W.V[0], 0, W.V[1]];
    const L = duvarlar(B, TABAN.ana, y(-1.5), SA + 1.5, a.ust, { borusuz: true });
    const ust = { stil: 1, cerceve: DOGRAMA, sove: a.soveUst }, alt = { stil: 1, cerceve: DOGRAMA, sove: a.soveAlt };
    const pen = (F, sx, k) => tekPencere(B, F, sx, y(SUB + k * KH + 0.9), 1.3, 1.75, k > 1 ? ust : alt);
    const yan = s > 0 ? 1 : 3; // yan kapı, girişe uzak uçta
    L.forEach((F, i) => {
      parca(B, F, 0, F.L, y(TU), y(ORTA), a.alt, 0.02); parca(B, F, -0.02, F.L + 0.02, y(ORTA), y(ORTA + 0.12), a.bant, 0.04);
      parca(B, F, -0.03, F.L + 0.03, y(-1.5), y(TU), TAS, 0.06, TIP.TAS); parca(B, F, -0.05, F.L + 0.05, y(SA - 0.15), y(SA), a.sacak, 0.07);
      for (const [sx, yon] of [[0, 1], [F.L, -1]]) { disliKose(B, F, sx, yon, y(TU), y(ORTA), a.kose[0], { o: 0.05, ...a.dis }); disliKose(B, F, sx, yon, y(ORTA + 0.12), y(SA - 0.15), a.kose[1], { o: 0.05, ...a.dis }); }
      const S = i % 2 ? [4.6, 6.7, 14.3, 16.4] : CIFT.flatMap((c) => { const m = (i ? -c : c) * s + YB; return [m - 1.03, m + 1.03]; });
      for (const sx of S) for (let k = 0; k < 4; k++) { const u = sx - YB; if (i === 0 && k === 0 && u > PU0 - 0.7 && u < PU1 + 0.7) continue; if (i === yan && k === 0 && (s > 0 ? sx < 8 : sx > 13)) continue; pen(F, sx, k); }
      for (const sx of S) { const u = sx - YB; if (i === 0 && u > PU0 - 0.9 && u < PU1 + 0.9) continue; if (i === yan && (s > 0 ? sx < 8 : sx > 13)) continue; tekPencere(B, F, sx, y(0.45), 1.2, 0.6, { stil: 1, cerceve: '#4a4f55', sove: '#8f8a82', o: 0.09 }); }
    });
    kirma(B, W, [-YB, -EN, YB, EN], y(SA + 0.05), 0.95, 2.7, DAM, a.sacak, '#d9d4c9');
    // damın giriş tarafındaki yükselti
    { const [u0, u1] = sira(-17 * s, -3 * s), r = [u0, -4, u1, 4], P = [W(u0, 4), W(u1, 4), W(u1, -4), W(u0, -4)]; P.forEach((p, i) => { const F = yuz(p, P[(i + 1) % 4]); parca(B, F, 0, F.L, y(SA + 0.9), y(SA + 3.4), a.ust, 0); }); kirma(B, W, r, y(SA + 3.4), 0.5, 0.9, DAM, a.sacak); }

    // ---- giriş: kapı, sahanlık, merdiven, dört ayak, alınlık ----
    camKapi(B, L[0], KU - 1.6 + YB, KU + 1.6 + YB, y(SUB), y(SUB + 2.8), { cerceve: '#2b3035', kanat: 0.8 });
    [yuz(W(PU0, EN), W(PU0, PV)), yuz(W(PU1, PV), W(PU1, EN)), yuz(W(PU0, PV), W(PU1, PV))].forEach((f) => parca(B, f, 0, f.L, y(-1), y(SUB), TAS, 0, TIP.TAS));
    cokgen(B, [q(PU0, EN, SUB), q(PU1, EN, SUB), q(PU1, PV, SUB), q(PU0, PV, SUB)], '#a5a29b', UST, TIP.MERMER); yuruAlan(B, W, [PU0, EN - 0.05, PU1, PV + 0.01], y(SUB));
    const dip = B.Y(...W(KU, PV + 3)), mr = merdiven(B, W, { u0: PU0 + 0.4, u1: PU1 - 0.4, v0: PV, ust: y(SUB), alt: dip, bas: 0.34, h: 0.165, renk: ['#9a9791', '#92908a'], alin: '#7b7973' });
    const v2 = mr.uc + 0.3;
    for (const [u0, u1, uc] of [[PU0 - 0.05, PU0 + 0.4, PU0 + 0.17], [PU1 - 0.4, PU1 + 0.05, PU1 - 0.17]]) { prizma(B, W, [[EN, y(-1)], [v2, y(-1)], [v2, y(0.45)], [PV, y(SUB + 0.45)], [EN, y(SUB + 0.45)]], u0, u1, TAS, { tip: TIP.TAS, ust: '#b9b4aa' }); B.engel.push([...W(uc, EN), ...W(uc, v2), 0.2]); }
    for (const u of [PU0 + 0.25, PU1 - 0.25]) for (const v of [EN + 0.25, PV - 0.2]) { const p = W(u, v); B.kutu(...p, 0.2, 0.2, y(SUB), y(4.75), a.direk, { U: W.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.22]); }
    { const [u0, u1, v, h0, h1, h2] = [PU0 - 0.35, PU1 + 0.35, PV + 0.15, 4.7, 5.05, 6.95];
      for (const [p, r] of [[[u0, EN], [u0, v]], [[u0, v], [u1, v]], [[u1, v], [u1, EN]]]) { const F = yuz(W(...p), W(...r)); parca(B, F, 0, F.L, y(h0), y(h1), a.direk, 0); }
      cokgen(B, [q(u0, EN, h0), q(u1, EN, h0), q(u1, v, h0), q(u0, v, h0)], '#cfcbc2', [0, -1, 0]);
      cokgen(B, [q(u0, v, h1), q(u1, v, h1), q(KU, v, h2)], a.alinlik, on, TIP.PVC);
      for (const [u, d] of [[u0, -1], [u1, 1]]) { const n = [W.U[0] * d * 0.45, 0.89, W.U[1] * d * 0.45]; cokgen(B, [q(u + d * 0.25, v + 0.2, h1 - 0.02), q(KU, v + 0.2, h2 + 0.14), q(KU, EN, h2 + 0.14), q(u + d * 0.25, EN, h1 - 0.02)], DAM, n, TIP.SAC); B.boru(q(u, v + 0.16, h1), q(KU, v + 0.16, h2 + 0.1), 0.12, a.alinlik === MAVI ? BEYAZ : DAM, { m: 4 }); }
      LEV = { F: yuz(W(KU - 2.3, v), W(KU + 2.3, v)), y: [y(h1 + 0.02), y(h1 + 0.95)] }; }
    // rampa duvarları: girişin yakın uç tarafında
    { const [u0, u1] = s > 0 ? [-21, PU0 - 0.05] : [PU1 + 0.05, 21];
      for (const [v, h] of [[EN + 1.3, 2.1], [PV - 0.3, 1.15]]) { prizma(B, W, [[v - 0.2, y(-1)], [v + 0.2, y(-1)], [v + 0.2, y(h)], [v - 0.2, y(h)]], u0, u1, a.rampaRenk ?? TAS, { tip: a.rampaRenk ? undefined : TIP.TAS, ust: '#b9b4aa' }); B.engel.push([...W(u0, v), ...W(u1, v), 0.22]); } }
    // bayrak direği ve bayrak
    { const p = W(...a.bayrak); bayrak(B, p, 6.2, 0.95, Math.atan2(W.U[1], W.U[0])); B.engel.push([...p, p[0] + 0.01, p[1], 0.3]); }
    // yan uçtaki küçük sundurmalı kapı
    { const d = s > 0 ? 1 : -1, F = L[yan], s0 = s > 0 ? 4.9 : 14.5; camKapi(B, F, s0, s0 + 1.6, y(SUB), y(SUB + 2.4), { cerceve: '#2b3035', kanat: 0.8, o: 0.1 }); basamak(B, F, s0 + 0.8, 1.7, 1.6, y(SUB), ['#9a9791', '#92908a']);
      for (const v of [7.2, 2.4]) { const p = W(d * (YB + 1.75), v * d), g = B.Y(...p); B.kutu(...p, 0.16, 0.16, g - 0.3, y(4.5), a.direk, { U: W.U, ust: false }); B.engel.push([...p, p[0] + 0.01, p[1], 0.18]); }
      const c = W(d * (YB + 1.1), 4.8 * d); B.kutu(...c, 1.1, 2.8, y(4.5), y(4.8), a.sacak, { U: W.U, alt: true }); B.kutu(...c, 1.2, 2.9, y(4.8), y(5), DAM, { U: W.U }); }
  }

  function avlu(B) {
    const T = { duvar: '#8a857b', ust: '#aca699', dh: 0.9, kal: 0.3, h: 1.75, demir: '#3a3f44', adim: 3.2, ince: false };
    tel(B, [G(3.35, 0), ...a.tel, G(-3.35, 0)], T);
    for (const d of [-3.35, 3.35]) { const p = G(d, 0), g = B.Y(...p); B.kutu(...p, 0.25, 0.25, g - 0.5, g + 2.1, '#8a857b', { U: G.U }); B.engel.push([...p, p[0] + 0.01, p[1], 0.27]); }
    kanat(B, G(3.45, -0.32), G(6.2, -0.45)); kanat(B, G(-6.2, -0.45), G(-3.45, -0.32)); rampa(B, G, [-2.7, 2.7, -2.8, -5.75, -10], a.rampaYol ? 0.36 : 0.4, a.rampaYol);
    a.ek?.(B);
  }

  // tabela: mavi alınlıkta yazı doğrudan üstünde; düz alınlıkta mavi dikdörtgen levha
  const amblem = (g, x, y, r) => { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = MAVI; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r * 0.75, 0, 7); g.stroke(); };
  const levhalar = () => [{
    F: LEV.F, s: [0.55, 4.05], y: [LEV.y[0] + 0.02, LEV.y[0] + 0.9], o: 0.05, px: [640, 160], isiksiz: true,
    ciz: (g, w, h) => { dolgu(g, MAVI, 0, 0, w, h); amblem(g, 62, h / 2, 46); const x = (w + 120) / 2; a.yazi.forEach(([m, yy, boy]) => yazi(g, m, x, yy, boy, '#ffffff', { en: w - 140 })); },
  }];
  const kur = (zemin, { mobil = false } = {}) => { const R = bolumKur(`patnos_${kod}`, [['okul', O, (B) => { yapi(B); avlu(B); }]], zemin, mobil); return levhaKur(R, `patnos_${kod}`, O, zemin, levhalar(), { mobil, boy: 256 }); };
  const m = 8 * s;
  return { YER: [{ x: Math.round(O[0]), z: Math.round(O[1]), r: 55 }], veri, bos, kur, OLCU: { TABAN, YURU: [[G(0, -3), W(KU, 22), W(KU, 17), W(KU, 12)], [W(KU, 22), W(m, 18)]] } };
}
