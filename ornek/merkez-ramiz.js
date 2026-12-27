// Ramiz Erdem İlkokulu (Ağrı Merkez, Cumhuriyet Mahallesi): altı mavi üstü sarı iki katlı uzun okul, koyu demir direkli gri alınlıklı sundurma, bordo kenarlı küçük pencereler, geniş saçaklı sac beşik dam, taş bahçe duvarı (kodla çizim).
//   RAMIZ_YER | ramizVeri(sehir): dunyaKur'dan önce | ramizBos(x, z) | ramizKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: okulun sitesindeki iki fotoğraf (ramizerdemilkokulu.meb.k12.tr; iletisim/kurumlar/foto-merkez/okul2/ramiz-erdem-ilk-1.jpg 2019-11: bütün cephe; -2.jpg 2026-04: bugünkü boya, sundurma, tabela). Yerleşim ilkinden (sapma 0,6 piksel), renk ve sundurma ikincisinden; boy, derinlik, dam uydudan (±1 m).
//   Yerin kanıtı: uydudaki mavi gri sac damlı yapıda 21,7 m'lik kuzey yüzü, sundurmanın yüzdeki yeri, solda kavak sırası, sağda çitin ardındaki iki üç katlı yapı ve sağ köşeden sokağa giden duvar çizgisi fotoğrafla aynı.
// TAHMİN: arka (güney) ve yan yüzler, bahçe kapısının ayakları, kuzey duvarının biçimi. Taş duvar 2019 fotoğrafından. Tabeladaki bakanlık amblemi çizilmedi, yeri boş daire.
import { bolumKur, cerceve, dunya, icinde, yuz, duvarlar, camKapi, parca, cokgen, tekPencere, bayrak, TIP, yerAc, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';
import { yuruAlan, tel, rampa, merkezMi, yuvarla, yolEkle, duvarKes } from './okul-ortak.js';

const O = [495.3, 318.4], ACI = 160, W = cerceve(O, ACI), UST = [0, 1, 0], ALT = [0, -1, 0]; // W: u batıya, v kuzeye (avluya, sokağa); başlangıç ön yüzün doğu köşesi (fotoğrafta sol)
const SARI = '#f8d5a0', MAVI = '#83bfe4', GRI = '#8b9196', BORDO = '#96595a', DAM = '#8fa1a5', SACAK = '#8d8579', DENIZ = '#cfbfa9', DEMIR = '#2c3843', ALINLIK = '#a2aebc', TAS = '#79726a', BEYAZ = '#f1efe9';
const L = 21.7, DER = -18, H = 5.78, BOYA = 3.12, EGIM = 0.21, SAC = 0.55, UC = 0.6, S = [7.15, 11, 3.3]; // BOYA: mavinin sarıya döndüğü kot; S: sundurma [u0, u1, önü]
const TABAN = { ana: dunya(W, [0, DER, L, 0]) };
const KAPI = 17.4, G = cerceve(W(KAPI, 15.7), ACI), YOL = [G(0, 7), G(0, 3), G(0, -3)]; // G: bahçe kapısı, +v sokağa
const KAMPUS = [W(-12, 13.3), W(-0.9, 15), W(13.8, 15.7), W(22.4, 15.7), W(22.4, 0), W(22.4, -20.4), W(-12, -20.6)], PASAJ = [W(22.2, 14), W(28, 11.5), W(31, 3), W(31, -19), W(21.5, -20)];
const AVLU = [W(-7.2, 10.4), W(9.5, 11.4), W(10.5, 15.5), W(22.3, 15.5), W(22.3, -20), W(-7.2, -20)];
const AGAC = [[-9.6, -9.8, 0, 14], [-10.8, -7.6, 0, 12.8], [-8.4, -11.8, 2, 7], [-9.8, -3, 2, 5], [-10, 1.6, 2, 5.6], [-9.8, 6, 2, 4.8], [-9.6, 10.2, 2, 4.4], [-5.8, 12.6, 2, 4.6], [-1.8, 13, 2, 5], [2.2, 13.2, 2, 4.4], [6.2, 13.6, 2, 4]].map(([u, v, t, h]) => [...yuvarla([W(u, v)]), t, h]);
export const RAMIZ_YER = [{ x: 488, z: 322, r: 42 }];
export const ramizBos = (x, z) => x > 462 && x < 516 && z > 298 && z < 348 && (icinde(x, z, KAMPUS) || icinde(x, z, PASAJ));
export function ramizVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!merkezMi(sehir) || sehir.merkezRamiz) return 0; const n = yerAc(sehir, 'ramiz', TABAN); duvarAyikla(sehir, ramizBos); duvarKes(sehir, ramizBos);
  (sehir.sehirZemin ??= []).push({ p: yuvarla(PASAJ), t: 'otopark' }, { p: yuvarla(KAMPUS), t: 'bahce' }, { p: yuvarla(AVLU), t: 'otopark' }); (sehir.agacOlculu ??= []).push(yuvarla(KAMPUS)); (sehir.mahalleAgac ??= []).push(...AGAC);
  yolEkle(sehir, YOL, 4.6, 'servis', { kose: 2 }); sehir.merkezRamiz = true; return n;
}

const UP = [8.33, 10.17, 16.65, 17.91, 19.4], AP = [13.32, 16.61, 19.27]; // üst ve alt pencerelerin ön yüzdeki yeri (fotoğraftan)
let YUZ = null; // levhanın yeri: çizimden sonra levhaKur okur
function yapi(B) {
  const z0 = B.Y(...W(10, 5)) + 0.02, y = (h) => z0 + h, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }, YUZLER = duvarlar(B, dunya(W, [0, DER, L, 0]), y(0), H, SARI, { borusuz: true }), [F, bati, arka, dogu] = [YUZLER[0], ...YUZLER.slice(1)];
  const kutu = (u0, v0, u1, v1, a, b, renk, o) => B.kutu(...W((u0 + u1) / 2, (v0 + v1) / 2), (u1 - u0) / 2, (v1 - v0) / 2, y(a), y(b), renk, { U: W.U, ...o });
  for (const N of YUZLER) { parca(B, N, 0, N.L, y(0.2), y(BOYA), MAVI, 0.02); parca(B, N, 0, N.L, y(-1.2), y(0.28), GRI, 0.035); }
  // üst pencere: tek kanat, üstte sabit cam; çevresi bordo, altı açık denizlik
  const denizlik = (N, s, h, w) => { parca(B, N, s - w / 2 - 0.13, s + w / 2 + 0.13, y(h - 0.09), y(h), DENIZ, 0.12); if (!B.mobil) cokgen(B, [N.P(s - w / 2 - 0.13, y(h), 0.12), N.P(s + w / 2 + 0.13, y(h), 0.12), N.P(s + w / 2 + 0.13, y(h), 0), N.P(s - w / 2 - 0.13, y(h), 0)], DENIZ, UST); };
  const ust = (N, s, h = 3.69, w = 0.75, hh = 1.33) => { parca(B, N, s - w / 2 - 0.08, s + w / 2 + 0.08, y(h), y(h + hh + 0.07), BORDO, 0.035); tekPencere(B, N, s, y(h), w, hh, { stil: 1, cerceve: BEYAZ, sadeCam: true, o: 0.055 }); parca(B, N, s - w / 2 + 0.03, s + w / 2 - 0.03, y(h + 0.83), y(h + 0.91), '#e9e7e1', 0.06); denizlik(N, s, h, w); };
  // alt pencere: üç göz, üst cam bandı, önünde siyah demir parmaklık
  const alt = (N, s, h = 0.78, demir = true) => { const w = 1.71, hh = 1.33, g = w / 3; parca(B, N, s - w / 2 - 0.07, s + w / 2 + 0.07, y(h), y(h + hh + 0.06), BORDO, 0.035); for (const k of [-1, 0, 1]) tekPencere(B, N, s + k * g, y(h), g, hh, { stil: 1, cerceve: BEYAZ, sadeCam: true, o: 0.055 }); parca(B, N, s - w / 2 + 0.03, s + w / 2 - 0.03, y(h + 0.86), y(h + 0.94), '#e9e7e1', 0.06); denizlik(N, s, h, w); if (demir && !B.mobil) { for (let i = 0; i <= 10; i++) { const x = s - w / 2 + (w * i) / 10; parca(B, N, x - 0.011, x + 0.011, y(h + 0.02), y(h + hh), '#1d2023', 0.1, TIP.METAL); } for (const t of [0.12, 0.48, 0.84, 1.2]) parca(B, N, s - w / 2, s + w / 2, y(h + t), y(h + t + 0.022), '#1d2023', 0.1, TIP.METAL); } };
  for (const s of UP) ust(F, s); for (const s of AP) alt(F, s);
  for (let k = 0; k < 7; k++) { const s = 1.85 + k * 3; alt(arka, s, 0.78); alt(arka, s, 3.66, false); } for (const N of [bati, dogu]) for (const s of [4.5, 13.5]) { ust(N, s); alt(N, s); }
  // cephede gezen kablo ve kapının sağındaki sarı levhacık
  if (!B.mobil) { for (const [a, b, h0, h1] of [[0, 7.6, 3.42, 3.36], [7.6, 13.4, 3.36, 3.52], [13.4, 21.7, 3.52, 3.44]]) B.boru(F.P(a, y(h0), 0.035), F.P(b, y(h1), 0.035), 0.013, '#54504a', { m: 3 }); B.boru(F.P(11, y(2.78), 0.04), F.P(14, y(2.72), 0.04), 0.016, '#4a6f8a', { m: 3 }); B.boru(F.P(14, y(2.72), 0.04), F.P(14.18, y(2.15), 0.04), 0.016, '#4a6f8a', { m: 3 }); } parca(B, F, 11.3, 11.78, y(2.2), y(2.52), '#dcc06a', 0.05, TIP.PVC);

  // geniş saçaklı oluklu sac dam, mahyası yüz boyunca
  { const m = DER / 2, Y0 = H + 0.06, e = (v) => Y0 + EGIM * (v > m ? -v : v - DER), a = -UC, c = L + UC; for (const [v, d, s] of [[SAC, 0, 1], [DER - SAC, DER, -1]]) { cokgen(B, [q(a, v, e(v) + 0.1), q(c, v, e(v) + 0.1), q(c, m, e(m) + 0.1), q(a, m, e(m) + 0.1)], DAM, UST, TIP.SAC); const N = s > 0 ? yuz(W(a, v), W(c, v)) : yuz(W(c, v), W(a, v)); parca(B, N, 0, N.L, y(e(v) - 0.07), y(e(v) + 0.07), SACAK, 0, TIP.METAL); parca(B, N, 0, N.L, y(e(v) + 0.07), y(e(v) + 0.115), '#b9c4c6', 0.02, TIP.METAL); cokgen(B, [q(a, v, e(v) - 0.07), q(c, v, e(v) - 0.07), q(c, d, e(d) - 0.07), q(a, d, e(d) - 0.07)], '#857f74', ALT, TIP.PVC);
      for (const [u, k] of [[a, -1], [c, 1]]) { for (const n of [k, -k]) cokgen(B, [q(u, v, e(v) - 0.07), q(u, m, e(m) - 0.07), q(u, m, e(m) + 0.11), q(u, v, e(v) + 0.11)], SACAK, [W.U[0] * n, 0, W.U[1] * n], TIP.METAL); const w = k < 0 ? 0 : L; cokgen(B, [q(u, v, e(v) - 0.07), q(u, m, e(m) - 0.07), q(w, m, e(m) - 0.07), q(w, v, e(v) - 0.07)], '#857f74', ALT, TIP.PVC); } }
    for (const N of [bati, dogu]) cokgen(B, [N.P(0, y(H - 0.02), 0), N.P(N.L, y(H - 0.02), 0), N.P(N.L / 2, y(e(m)), 0)], SARI, N.n); }

  // sundurma: dört sıra koyu demir direk, gri sac alınlık, siyah kenarlı sac örtü; altında kafes kirişler
  { const [a, c, V] = S, m = (a + c) / 2, H0 = 2.62, HU = 2.78, H1 = 3.5, u0 = a - 0.12, u1 = c + 0.12, sira = [V - 0.05, V * 0.66, V * 0.33, 0.08]; kutu(a - 0.25, 0, c + 0.25, V + 0.15, -0.4, 0.13, '#a9a69f'); yuruAlan(B, W, [a - 0.25, -0.02, c + 0.25, V + 0.15], y(0.13));
    for (const u of [a + 0.05, c - 0.05]) for (const v of sira) { kutu(u - 0.045, v - 0.045, u + 0.045, v + 0.045, 0.1, H0, DEMIR, { ust: false }); B.engel.push([...W(u, v), ...W(u, v + 0.01), 0.06]); }
    for (const v of B.mobil ? sira.slice(0, 1) : sira) { kutu(a, v - 0.04, c, v + 0.04, H0 - 0.06, H0 + 0.04, DEMIR, { alt: true }); if (!B.mobil) for (const [p, r] of [[[a, H0], [m, H1 - 0.14]], [[c, H0], [m, H1 - 0.14]]]) B.boru(q(p[0], v - 0.05, p[1]), q(r[0], v - 0.05, r[1]), 0.03, DEMIR, { m: 4 }); if (!B.mobil) for (const u of [a + 0.8, m, c - 0.8]) B.boru(q(u, v - 0.05, H0), q(u, v - 0.05, H1 - 0.16 - (Math.abs(u - m) * (H1 - H0)) / (m - a)), 0.022, DEMIR, { m: 4 }); } for (const u of [a + 0.05, c - 0.05]) kutu(u - 0.04, 0, u + 0.04, V, H0 - 0.06, H0 + 0.04, DEMIR, { alt: true });
    for (const k of [1, -1]) cokgen(B, [q(u0 + 0.05, V, H0), q(u1 - 0.05, V, H0), q(u1 - 0.05, V, HU), q(m, V, H1), q(u0 + 0.05, V, HU)], k > 0 ? ALINLIK : '#56606b', [W.V[0] * k, 0, W.V[1] * k], TIP.METAL);
    for (const [u, s] of [[u0, -1], [u1, 1]]) { cokgen(B, [q(u, 0, HU), q(u, V + 0.08, HU), q(m, V + 0.08, H1 + 0.06), q(m, 0, H1 + 0.06)], '#4a5560', UST, TIP.SAC); cokgen(B, [q(u, 0, HU - 0.04), q(u, V + 0.08, HU - 0.04), q(m, V + 0.08, H1 + 0.02), q(m, 0, H1 + 0.02)], '#59636d', ALT, TIP.PVC); for (const k of [s, -s]) cokgen(B, [q(u, 0, H0 - 0.02), q(u, V + 0.08, H0 - 0.02), q(u, V + 0.08, HU + 0.02), q(u, 0, HU + 0.02)], '#2c353f', [W.U[0] * k, 0, W.U[1] * k], TIP.PVC); for (const k of [1, -1]) cokgen(B, [q(u, V + 0.08, HU - 0.05), q(m, V + 0.08, H1 - 0.01), q(m, V + 0.08, H1 + 0.08), q(u, V + 0.08, HU + 0.03)], '#23292f', [W.V[0] * k, 0, W.V[1] * k], TIP.METAL); }
    // beyaz alüminyum kapı takımı: üstte üç cam, ortada çift kanat
    camKapi(B, F, 7.5, 10.88, y(0.13), y(2.4), { cerceve: '#e8eae9', kanat: 0.85, o: 0.06 }); const k = '#dfe1e0'; parca(B, F, 7.5, 10.88, y(1.9), y(1.98), k, 0.07); for (const s of [8.42, 9.98]) parca(B, F, s - 0.045, s + 0.045, y(0.13), y(2.4), k, 0.075); for (const [s0, s1] of [[7.43, 7.52], [10.86, 10.95]]) parca(B, F, s0, s1, y(0.13), y(2.46), k, 0.08); parca(B, F, 7.43, 10.95, y(2.38), y(2.46), k, 0.08); B.lamba.push(q(m, 1.6, 2.45)); }
  YUZ = { F, y };
}

function avlu(B) {
  // sokak ve doğu sınırı bej duvar (fotoğrafın sol ucundaki), batısı okulun köşesinden sokağa inen taş duvar; iki beton kapı ayağı
  const D0 = W(20.9, 0.35), D1 = W(22.1, 15.6), D = { duvar: '#b9b0a0', ust: '#c8c0b1', dh: 1.3, h: 1.3, kal: 0.22 }; tel(B, [W(KAPI - 2.8, 15.7), W(13.8, 15.7), W(-0.9, 15), W(-12, 13.3), W(-12, -20.6), W(22.4, -20.4)], D); tel(B, [W(KAPI + 2.8, 15.7), W(22.3, 15.7)], D); B.duvar(D1, D0, 1.25, 0.4, TAS, { ust: '#938b80' });
  if (!B.mobil) { const T = yuz(D0, D1); for (const k of [-1, 1]) for (let r = 0; r < 4; r++) for (let i = 0; i < 24; i++) { const v = 0.05 + i * 0.63 + (r & 1) * 0.3 + ((i * 7 + r * 5) % 5) * 0.02, e = Math.min(T.L, v + 0.42 + ((i * 3 + r) % 4) * 0.045), h = 0.05 + r * 0.3, p = T.P(v, 0, k * 0.21), c = T.P(e, 0, k * 0.21), y = B.Y(p[0], p[2]); B.A.cok([[p[0], y + h, p[2]], [c[0], y + h, c[2]], [c[0], y + h + 0.25, c[2]], [p[0], y + h + 0.25, p[2]]], ['#8b8479', '#7d766c', '#847c70', '#928a7d', '#766f66'][(i * 3 + r * 2) % 5], T.n.map((t) => t * k)); } } // duvarın kaba taşları
  for (const u of [KAPI - 2.8, KAPI + 2.8]) { const p = W(u, 15.7), y = B.Y(...p); B.kutu(...p, 0.2, 0.2, y - 0.4, y + 1.75, '#c3bcae', { U: W.U }); B.kutu(...p, 0.26, 0.26, y + 1.75, y + 1.84, '#d2ccbf', { U: W.U, alt: true }); B.engel.push([...p, p[0] + 0.01, p[1], 0.24]); }
  rampa(B, G, [-2.1, 2.1, -2.8, -5.3, -10]); bayrak(B, W(6.6, 5.2), 7.2, 0.85, 1.4); B.engel.push([...W(6.6, 5.2), ...W(6.61, 5.2), 0.72]);
}
const levhalar = ({ F, y }) => [{ F, s: [10.95, 13.92], y: [y(3.74), y(4.76)], o: 0.09, px: [1024, 352], ciz: (g, w, h) => {
  dolgu(g, '#e9ecee', 0, 0, w, h); dolgu(g, '#57a9d6', 8, 8, w - 16, h - 16); g.fillStyle = '#eceef2'; g.beginPath(); g.roundRect(30, 40, w - 60, h - 84, (h - 84) / 2); g.fill(); g.strokeStyle = '#d8b4b6'; g.lineWidth = 5; g.beginPath(); g.arc(158, h / 2 - 4, 98, 0, 7); g.stroke();
  yazi(g, 'AĞRI - MERKEZ', 292, 78, 42, '#3a3d46', { hiza: 'left' }); yazi(g, 'RAMİZ ERDEM', 286, 160, 112, '#33363f', { hiza: 'left', en: 670, kalin: 900 }); yazi(g, 'İLKOKULU', 286, 262, 104, '#33363f', { hiza: 'left', en: 460, kalin: 900 }); } }];
export const ramizKur = (zemin, { mobil = false } = {}) => { const R = bolumKur('merkez_ramiz', [['yapi', W(11, -9), yapi], ['avlu', W(6, 5), avlu]], zemin, mobil); return levhaKur(R, 'merkez_ramiz', O, zemin, levhalar(YUZ), { mobil, boy: 512 }); };
export const RAMIZ_OLCU = { TABAN, YURU: [[G(0, -2.9), W(17.4, 9), W(9.1, 6), W(9.1, 0.6)], [W(17.4, 9), W(3, 8), W(-4, 4), W(-4, -16)]] };
