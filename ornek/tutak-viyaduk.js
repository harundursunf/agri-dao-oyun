// Tutak çevre yolunun iki ikiz köprüsü: kuzeybatı vadisindeki 340 m'lik viyadük (30 m yüksek) ve güneybatıda Murat üstündeki 165 m'lik köprü. Kodla çizim.
//   VIYADUK_YER | viyadukVeri(sehir): dunyaKur'dan önce | viyadukBos(x, z) | viyadukKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Asfaltı oyun çizer (sahne.js: köprü şeridi iki ucu arasında düzdür); burada tabliye, kiriş, ayak, başlık, bariyer ve kenar ayak var.
// Yer, boy, en ve ek yerleri: uydudan (2023-04-19; ek yerleri 81 m arayla, demek 8 açıklık). Ayak sayısı ve biçimi: Harun'un videosu (v4 61–80 sn, yedi ayak, her tabliyede tek kalın kolon).
// Tahmin: Murat köprüsünün ayak yerleri (uyduda görünmüyor; açıklık viyadükteki gibi ~41 m sayıldı), kiriş ve başlık ölçüleri.
import { bolumKur, sirala, uz, cift, tutakMi, duvarAyikla, orta } from './tutak-ortak.js';

const PAY = 0.5, UST = [0, 1, 0], ALT = [0, -1, 0], TAB = '#c9c5ba', KIRIS = '#b9b4a8', KOYU = '#8d897f', AYAK = '#c4bfb3', ASF = '#47484a';
// [başı kuzeyde/batıda olan nokta dizileri]; viyadukVeri haritadaki köprü yollarıyla değiştirir
let YOL = [ // [bölüm, noktalar, asfalt eni, tabliyenin yarı eni, açıklık sayısı, kaldırım]
  ['viyaduk', [[-998.3, -942.9], [-685.5, -1076.1]], 8.5, 5.85, 8, 0], ['viyaduk', [[-1003.6, -954.5], [-690.4, -1089.3]], 8.5, 5.85, 8, 0],
  ['murat', [[-1684.7, 1481.5], [-1678.4, 1645]], 8.5, 6.2, 4, 1.4], ['murat', [[-1698.6, 1486.6], [-1694.6, 1655.4]], 8.5, 6.2, 4, 1.4],
];
export const VIYADUK_YER = [{ x: -845, z: -1015, r: 175 }, { x: -1688, z: 1566, r: 95 }];
const yakin = (x, z, pay) => YOL.some(([, P, , w]) => P.some((b, i) => { if (!i) return false; const a = P[i - 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < w + pay; }));
export const viyadukBos = (x, z) => ((x > -1015 && x < -675 && z > -1105 && z < -930) || (x > -1712 && x < -1665 && z > 1470 && z < 1665)) && yakin(x, z, 1.2);
export function viyadukVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!tutakMi(sehir) || sehir.tutakViyaduk) return 0; const K = sehir.yollar.filter((y) => y.k && y.s === 'ana').map((y) => [cift(y.p), y.g]);
  YOL = YOL.map((y) => { const m = orta([y[1][0], y[1].at(-1)]), e = K.map(([p, g]) => [uz(orta([p[0], p.at(-1)]), m), p, g]).filter((q) => q[0] < 6).sort((a, b) => a[0] - b[0])[0]; if (!e) return y; const p = e[1]; return [y[0], uz(p[0], y[1][0]) < uz(p.at(-1), y[1][0]) ? p : [...p].reverse(), e[2], ...y.slice(3)]; });
  const n = sehir.binalar.length; sehir.binalar = sehir.binalar.filter((b) => b.ozel || !b.p || !viyadukBos(...orta(cift(b.p)))); duvarAyikla(sehir, viyadukBos); sehir.tutakViyaduk = true; return n - sehir.binalar.length;
}

let BARIYER = [], AYAKLAR = []; // tabliyedeki ve yerdeki engeller ayrı: oyuncu hangi kattaysa onunkiler geçerli
function kopru(B, [, P, G, w, acik, kal]) {
  const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + uz(P[i - 1], P[i])); const L = D.at(-1), y0 = B.Y(...P[0]) + PAY, y1 = B.Y(...P.at(-1)) + PAY, g = G / 2, ic = w - 0.95, KH = 2.05, DK = 0.42;
  const al = (s) => { let i = 1; while (i < P.length - 1 && s > D[i]) i++; const a = P[i - 1], b = P[i], l = uz(a, b), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = s - D[i - 1]; return { s, o: [a[0] + t[0] * e, a[1] + t[1] * e], t, y: y0 + ((y1 - y0) * s) / L }; };
  // köşelerde yan kaydırma iki parçanın ortalama yönüyle: dış kenarda açıklık kalmasın
  const yon = (s) => { const a = al(Math.max(0, s - 0.4)).t, b = al(Math.min(L, s + 0.4)).t, l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; }, kes = (s) => ({ ...al(s), t: yon(s) }), k = (q, v, y) => [q.o[0] - q.t[1] * v, y, q.o[1] + q.t[0] * v];
  const N = B.mobil ? acik : acik * 3, S = [...new Set([...sirala(N + 1, (i) => (L * i) / N), ...D.slice(1, -1)])].sort((a, b) => a - b).map(kes);
  for (let i = 1; i < S.length; i++) {
    const a = S[i - 1], b = S[i], q = (v0, h0, v1, h1, renk, n) => B.A.cok([k(a, v0, a.y + h0), k(b, v0, b.y + h0), k(b, v1, b.y + h1), k(a, v1, a.y + h1)], renk, n);
    q(-w, -0.06, w, -0.06, ASF, UST); q(-ic, -DK - KH, ic, -DK - KH, KOYU, ALT);
    for (const o of [1, -1]) { const n = [-a.t[1] * o, 0, a.t[0] * o], n2 = n.map((v) => -v);
      q(o * ic, -DK - KH, o * ic, -DK, KIRIS, n); q(o * ic, -DK, o * w, -DK + 0.06, KOYU, ALT); q(o * w, -DK + 0.06, o * w, 0.86, TAB, n); q(o * (w - 0.24), 0.86, o * w, 0.86, '#d6d2c8', UST);
      if (kal) { q(o * (w - 0.24), 0.18, o * (w - 0.24), 0.86, TAB, n2); q(o * (w - 0.24 - kal), 0.18, o * (w - 0.24), 0.18, '#bdb8ac', UST); q(o * (w - 0.24 - kal), -0.06, o * (w - 0.24 - kal), 0.18, '#d6d2c8', n2); } else { q(o * (w - 0.34), 0.26, o * (w - 0.24), 0.86, TAB, n2); q(o * (w - 0.52), -0.06, o * (w - 0.34), 0.26, TAB, n2); }
      const e = [k(a, o * (w - 0.35), 0), k(b, o * (w - 0.35), 0)]; BARIYER.push([e[0][0], e[0][2], e[1][0], e[1][2], 0.3]);
      if (!B.mobil) { const m = Math.max(1, Math.round((b.s - a.s) / 3.4)); q(o * (w - 0.17), 1.08, o * (w - 0.17), 1.16, '#a7afb3', n); q(o * (w - 0.17), 1.08, o * (w - 0.17), 1.16, '#a7afb3', n2); for (let j = 0; j < m; j++) { const c = al(a.s + ((b.s - a.s) * j) / m), r = k(c, o * (w - 0.12), 0); B.kutu(r[0], r[2], 0.05, 0.04, c.y + 0.86, c.y + 1.16, '#a7afb3', { U: c.t }); } } }
  }
  // kiriş araları (alttan görünen dört oluk) yalnız bilgisayarda; ek yerleri iki açıklıkta bir
  if (!B.mobil) { for (let i = 1; i < S.length; i++) for (const v of [-0.6, -0.2, 0.2, 0.6]) { const a = S[i - 1], b = S[i]; B.A.cok([k(a, ic * v - 0.18, a.y - DK - KH - 0.02), k(b, ic * v - 0.18, b.y - DK - KH - 0.02), k(b, ic * v + 0.18, b.y - DK - KH - 0.02), k(a, ic * v + 0.18, a.y - DK - KH - 0.02)], '#5f5c56', ALT); } for (let i = 0; i <= acik; i += 2) { const a = kes(Math.max(0.2, Math.min(L - 0.2, (L * i) / acik) - 0.2)), b = kes(Math.min(L, a.s + 0.4)); B.A.cok([k(a, -g, a.y + 0.05), k(b, -g, b.y + 0.05), k(b, g, b.y + 0.05), k(a, g, a.y + 0.05)], '#b7b8b6', UST); } }
  // ayaklar: köşeleri kırık tek kolon, üstte iki yana açılan başlık
  for (let i = 1; i < acik; i++) { const c = kes((L * i) / acik), ust = c.y - DK - KH, U = [-c.t[1], c.t[0]], dip = Math.min(B.Y(...c.o), B.Y(...k(c, 3, 0).filter((_, e) => e !== 1)), B.Y(...k(c, -3, 0).filter((_, e) => e !== 1))) - 1.5, by = ust - 0.12, bh = 1.9, a = 2.3, b = 1.15, kr = 0.45;
    const ku = (u, v, y) => [c.o[0] + U[0] * u + c.t[0] * v, y, c.o[1] + U[1] * u + c.t[1] * v], C = [[a - kr, b], [a, b - kr], [a, -b + kr], [a - kr, -b], [-a + kr, -b], [-a, -b + kr], [-a, b - kr], [-a + kr, b]], hb = Math.min(bh, Math.max(0.7, ust - B.Y(...c.o) - 0.6));
    C.forEach((p, j) => { const r = C[(j + 1) % 8], m = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2]; B.A.cok([ku(...p, dip), ku(...r, dip), ku(...r, by - hb + 0.1), ku(...p, by - hb + 0.1)], AYAK, [U[0] * m[0] + c.t[0] * m[1], 0, U[1] * m[0] + c.t[1] * m[1]]); });
    for (const o of [1, -1]) { const n = [c.t[0] * o, 0, c.t[1] * o], v = 1.3 * o; B.A.cok([ku(-a, v, by - hb), ku(a, v, by - hb), ku(ic, v, by - hb * 0.45), ku(ic, v, by), ku(-ic, v, by), ku(-ic, v, by - hb * 0.45)], TAB, n); B.A.cok([ku(o * ic, -1.3, by - hb * 0.45), ku(o * ic, 1.3, by - hb * 0.45), ku(o * ic, 1.3, by), ku(o * ic, -1.3, by)], TAB, [U[0] * o, 0, U[1] * o]); B.A.cok([ku(o * a, -1.3, by - hb), ku(o * a, 1.3, by - hb), ku(o * ic, 1.3, by - hb * 0.45), ku(o * ic, -1.3, by - hb * 0.45)], KOYU, ALT); }
    B.A.cok([ku(-a, -1.3, by - hb), ku(a, -1.3, by - hb), ku(a, 1.3, by - hb), ku(-a, 1.3, by - hb)], KOYU, ALT); AYAKLAR.push([...ku(-1.4, 0, 0).filter((_, e) => e !== 1), ...ku(1.4, 0, 0).filter((_, e) => e !== 1), 1.2]); }
  // kenar ayak: tabliyeyi karşılayan perde
  for (const [s, o] of [[0.4, 1], [L - 0.4, -1]]) { const c = kes(s), u = [c.o[0] + c.t[0] * o * 5, c.o[1] + c.t[1] * o * 5]; B.kutu(...c.o, 0.7, w - 0.05, Math.min(B.Y(...c.o), B.Y(...u)) - 3.2, c.y - DK, TAB, { U: c.t, ust: false }); }
}

// Köprünün altı ve üstü: oyuncu tabliyeye başından girerse üstte, yandan (yerden 3 m'den alçakta) girerse altta sayılır. konum() her karede çağrılır (ilce.js: ilceYapiKur; merkez-altgecit.js ile aynı düzen).
function katKur(zemin, kopruler) {
  const yer = (x, z) => zemin.y(x, z), H = 8, goz = (x, z) => Math.floor(x / H) * 65536 + Math.floor(z / H), kovaKur = (E) => { const m = new Map(); E.forEach(([a, b, c, d, r], i) => { for (let p = Math.floor((Math.min(a, c) - r - 0.2) / H); p <= Math.floor((Math.max(a, c) + r + 0.2) / H); p++) for (let q = Math.floor((Math.min(b, d) - r - 0.2) / H); q <= Math.floor((Math.max(b, d) + r + 0.2) / H); q++) { const k = p * 65536 + q; if (!m.has(k)) m.set(k, []); m.get(k).push(i); } }); return (x, z) => (m.get(goz(x, z)) ?? []).some((i) => { const [a, b, c, d, r] = E[i], dx = c - a, dz = d - b, t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a + dx * t - x, b + dz * t - z) < r + 0.1; }); }, bariyerde = kovaKur(BARIYER), ayakta = kovaKur(AYAKLAR);
  const K = kopruler.map(([ad, P, , w]) => { const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + uz(P[i - 1], P[i])); return { ad, P, D, L: D.at(-1), w, y0: yer(...P[0]) + PAY, y1: yer(...P.at(-1)) + PAY, k: [Math.min(...P.map((p) => p[0])) - 8, Math.min(...P.map((p) => p[1])) - 8, Math.max(...P.map((p) => p[0])) + 8, Math.max(...P.map((p) => p[1])) + 8] }; });
  // noktanın üstündeki (altındaki) tabliye: { kot, bosluk } ya da null
  const tabliye = (x, z) => { for (const q of K) { if (x < q.k[0] || x > q.k[2] || z < q.k[1] || z > q.k[3]) continue; for (let i = 1; i < q.P.length; i++) { const a = q.P[i - 1], b = q.P[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, t = ((x - a[0]) * dx + (z - a[1]) * dz) / l2; if (t < (i === 1 ? 0 : -0.02) || t > (i === q.P.length - 1 ? 1 : 1.02)) continue; if (Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / Math.sqrt(l2) > q.w) continue; const kot = q.y0 + ((q.y1 - q.y0) * Math.min(q.L, Math.max(0, q.D[i - 1] + t * Math.sqrt(l2)))) / q.L; return { q, kot, yon: [dx / Math.sqrt(l2), dz / Math.sqrt(l2)], bosluk: kot - yer(x, z) }; } } return null; };
  let icinde_ = false, altta = false, ox = 1e9, oz = 1e9; // icinde_: oyuncu tabliyenin izinde; altta: yerde
  const konum = (x, z) => { const atla = Math.hypot(x - ox, z - oz) > 20; ox = x; oz = z; const t = tabliye(x, z); if (!t) { icinde_ = false; altta = false; return; } if (!icinde_ || atla) { altta = !atla && t.bosluk > 3; icinde_ = true; } };
  const alt = (x, z, t) => (icinde_ && Math.hypot(x - ox, z - oz) < 30 ? altta : t.bosluk > 3); // oyuncu dışarıdayken: yüksek tabliyenin altı yer sayılır
  let zorla = null; const kat = (x, z) => { const t = tabliye(x, z); return t && { ...t, alt: zorla === null ? alt(x, z, t) : zorla === 'alt' }; };
  const eskiK = zemin.kopruY; if (eskiK) zemin.kopruY = (x, z) => { const t = kat(x, z); return t ? (t.alt ? null : t.kot) : eskiK.call(zemin, x, z); };
  const eskiE = zemin.engelMi; zemin.engelMi = (x, z, ...k) => { const t = kat(x, z); if (t ? (t.alt ? ayakta(x, z) : bariyerde(x, z)) : ayakta(x, z)) return true; return eskiE ? !!eskiE.call(zemin, x, z, ...k) : false; };
  const eskiT = zemin.tavanY; zemin.tavanY = (x, z) => { const t = icinde_ && altta ? tabliye(x, z) : null; return t ? t.kot - 2.6 : eskiT?.call(zemin, x, z) ?? null; }; // kamera kirişin içine girmesin
  // oyuncudan başkaları: köprü boyunca giden araç tabliyede, enine giden yerde; yaya hep yerde
  const zorlu = (z2, f) => { const e = zorla; zorla = z2; const y = f(); zorla = e; return y; }, eskiYK = zemin.yuzeyKat, eskiUY = zemin.ustYuzey;
  zemin.yuzeyKat = (a, x, z) => { const t = tabliye(x, z); if (!t) return eskiYK ? eskiYK.call(zemin, a, x, z) : zemin.yuzeyY(x, z); const boyunca = Math.abs(Math.sin(a.yon) * t.yon[0] + Math.cos(a.yon) * t.yon[1]) > 0.7; return boyunca || t.bosluk < 3 ? t.kot : zorlu('alt', () => zemin.yuzeyY(x, z)); };
  zemin.ustYuzey = (x, z) => { const t = tabliye(x, z); return t && t.bosluk > 3 ? zorlu('alt', () => zemin.yuzeyY(x, z)) : eskiUY ? eskiUY.call(zemin, x, z) : zemin.yuzeyY(x, z); };
  return { konum, tabliye, altta: () => icinde_ && altta };
}

// deneme betiği için: tabliyede ve altında yürüyüş kat düzeniyle denenir (araclar/tutak-kat-dene.mjs)
export const VIYADUK_OLCU = { TABAN: [], KAT: true, YURU: [] };
export function viyadukKur(zemin, { mobil = false } = {}) {
  BARIYER = []; AYAKLAR = []; const R = bolumKur('tutak_viyaduk', [['kuzey', [-845, -1015], (B) => YOL.filter((y) => y[0] === 'viyaduk').forEach((y) => kopru(B, y))], ['murat', [-1688, 1566], (B) => YOL.filter((y) => y[0] === 'murat').forEach((y) => kopru(B, y))]], zemin, mobil);
  const K = katKur(zemin, YOL); return { ...R, konum: K.konum, kat: K, engel: [...BARIYER, ...AYAKLAR] };
}
