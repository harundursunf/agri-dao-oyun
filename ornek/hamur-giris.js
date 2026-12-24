// Hamur'un girişi (kodla çizim); ortak çizim araçları ornek/eleskirt-ortak.js (yalnız içe aktarılır).
//   1) D965'in (Ağrı – Tutak) ışıklı Hamur kavşağı: iki yöne boru portal sinyal, yandan direkli yön tabelaları, orta refüjde kenar dikmeleri, taş istinat duvarı.
//   2) Ana caddede, Patnos çatalının önündeki mavi tak.
//   GIRIS_YER | girisVeri(sehir): iş yapmaz (yollar haritadan) | girisBos(x, z) | girisKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: kavşak kullanıcının verdiği yeni-yol videosu (40–68. ve 176–179. sn); yerleri haritadaki şeritlere göre. Takın iki ucu uydudan (dam kayması düşüldü), biçimi ilce videosundan (24–25. sn).
//   Videodaki kavşak, D965'in sırtı aştığı kuzeydoğudaki kavşaktır: iki yanı yarma, Ağrı'ya giderken sağda duvar (arazi kotuyla uyuşuyor).
// TAHMİN: portalın ve direklerin yola göre santimetresi, duvarın tam boyu ve arkasındaki dolgunun eni, takın yüksekliği. Takın üstündeki yazı videoda okunmuyor: yalnız ilçe adı yazıldı, arma yok.
// Eksik: videoda karşı şeridin yanındaki ikinci yarma, geçici sarı levhalar. Işıklar videodaki gibi aralıklı yanar (kavşak kuralı işletilmez).
import * as THREE from './lib/three.module.js';
import { bolumKur, sirala, SOGUK } from './eleskirt-ortak.js';

// şerit çerçevesi: o başlangıç, d gidiş yönü; s ileri, v sağa (metre)
const cerceve = (o, d) => { const l = Math.hypot(...d), D = [d[0] / l, d[1] / l], R = [-D[1], D[0]]; return { o, d: D, r: R, yer: (s, v = 0) => [o[0] + D[0] * s + R[0] * v, o[1] + D[1] * s + R[1] * v], ters: (x, z) => [(x - o[0]) * D[0] + (z - o[1]) * D[1], (x - o[0]) * R[0] + (z - o[1]) * R[1]] }; };
const KUZEY = cerceve([1131.2, -1234.3], [0.345, -0.939]), GUNEY = cerceve([1123.5, -1296], [-0.462, 0.887]), GUNEY2 = cerceve([1110.8, -1265], [-0.274, 0.962]); // Ağrı yönü; Tutak yönü (kavşaktan önce ve kavşakta)
const YOL = 0.54, SOL = -6.1, SAG = 6.2; // asfaltın araziden yüksekliği (sokak.js); portal ayaklarının şerit eksenine uzaklığı
const LEVHA = [{ F: KUZEY, s: 25, v: SOL - 0.5, yan: 1, h: [0, 1] }, { F: GUNEY2, s: 0, v: 6.6, yan: -1, h: [2, 3] }]; // yan: tabelanın direğe göre tarafı (+ sağ)
const DUVAR = [[-12, 6.4], [-6, 7.3], [2, 7.5], [12, 7.3], [22, 6.2], [32, 3.8], [40, 1.4], [44, 0]], DV = 8.6, ARKA = 25; // istinat duvarı: s boyunca yükseklik; şerit ekseninden uzaklığı; dolgunun eni
const TAK = { a: [-78.9, -1.6], b: [-67.7, 22.7], h: 7, k: 1.5 }; // kuzeybatı ve güneydoğu ayağı; üst kenar, levha boyu
const duvarH = (s) => { for (let i = 1; i < DUVAR.length; i++) if (s <= DUVAR[i][0]) { const [a, p] = DUVAR[i - 1], [b, q] = DUVAR[i]; return s < a ? 0 : p + ((q - p) * (s - a)) / (b - a); } return 0; };

export const GIRIS_YER = [{ ad: 'Hamur kavşağı', x: 1125, z: -1265, r: 90 }, { ad: 'Hamur takı', x: -73, z: 10, r: 25 }];
export const girisVeri = () => 0;
export function girisBos(x, z) {
  { const [s, v] = KUZEY.ters(x, z); if (s > -14 && s < 46 && v > 6 && v < DV + ARKA + 1) return true; if (s > -112 && s < 4 && Math.abs(v - SOL + 0.4) < 1) return true; if (Math.abs(s) < 1.5 && Math.abs(v) < 8) return true; }
  if (LEVHA.some((L) => { const p = L.F.yer(L.s, L.v); return Math.hypot(x - p[0], z - p[1]) < 2.6; })) return true; { const [s, v] = GUNEY.ters(x, z); if (Math.abs(s) < 1.5 && Math.abs(v) < 8) return true; }
  return [TAK.a, TAK.b].some((p) => Math.hypot(x - p[0], z - p[1]) < 2.4);
}

// ---- kavşak ----
const GRI = '#8f979b', KOYU = '#2b2f31', TAS = ['#6a6b69', '#747470', '#7e7d77', '#5f615f', '#88867e'];
const lambalar = []; // [merkez, yön, yarıçap, renk]
function baslik(B, p, F, r, renk) { // üç gözlü sinyal başlığı: gelen araca (−d) bakar; p: başlığın orta noktası
  const [x, y, z] = p, on = [-F.d[0], 0, -F.d[1]], h = r * 3.7; B.kutu(x, z, r * 1.35, r * 0.95, y - h, y + h, '#15181a', { U: F.r, alt: true });
  const goz = (i, k) => { const m = [x + on[0] * (r * 0.95 + 0.012), y + (1 - i) * r * 2.35, z + on[2] * (r * 0.95 + 0.012)]; if (k) return lambalar.push([m, on, r, k]); B.A.cok(sirala(B.mobil ? 6 : 10, (j) => { const a = (j / (B.mobil ? 6 : 10)) * 2 * Math.PI; return [m[0] + F.r[0] * r * Math.cos(a), m[1] + r * Math.sin(a), m[2] + F.r[1] * r * Math.cos(a)]; }), ['#3a1010', '#3a3010', '#0e3018'][i], on); };
  goz(0, renk); goz(1); goz(2);
}
function portal(B, F) { // yolun üstünden geçen, köşeleri yuvarlak boru; üstte iki büyük, ayaklarda birer küçük başlık
  const { Y, mobil } = B, y0 = Y(...F.yer(0)) + YOL, H = y0 + 6.3, R = 0.11, k = 1, kose = mobil ? 2 : 4, m = mobil ? 5 : 8, P = [];
  const n3 = (v, y) => { const w = F.yer(0, v); return [w[0], y, w[1]]; };
  P.push([SOL, Y(...F.yer(0, SOL)) - 0.4]); for (let i = 0; i <= kose; i++) { const a = (i / kose) * (Math.PI / 2); P.push([SOL + k - k * Math.cos(a), H - k + k * Math.sin(a)]); } for (let i = 0; i <= kose; i++) { const a = (i / kose) * (Math.PI / 2); P.push([SAG - k + k * Math.sin(a), H - k + k * Math.cos(a)]); } P.push([SAG, Y(...F.yer(0, SAG)) - 0.4]);
  for (let i = 1; i < P.length; i++) B.boru(n3(...P[i - 1]), n3(...P[i]), R, GRI, { m, G: B.M });
  for (const v of [-1.9, 2.1]) baslik(B, n3(v, H + 0.1), F, 0.15, '#ffb21a'); for (const v of [SOL, SAG]) { const p = n3(v, y0 + 2.75), q = [p[0] - F.d[0] * 0.24, p[1], p[2] - F.d[1] * 0.24]; baslik(B, q, F, 0.11, '#ff4a1c'); const w = F.yer(0, v); B.engel.push([w[0], w[1], w[0] + 0.01, w[1], 0.2]); B.kutu(w[0], w[1], 0.3, 0.3, Y(...w) - 0.3, Y(...w) + 0.22, '#7c7d79', { U: F.r }); }
}
function levhaDirek(B, L) { // direk, iki kol, levhaların arkası; ön yüzler ayrı ağda (yazı dokusu)
  const { Y, mobil } = B, F = L.F, p = F.yer(L.s, L.v), y0 = Y(...p), yol = Y(...F.yer(L.s)) + YOL, U = yol + 7.9, on = [-F.d[0], 0, -F.d[1]], G = B.M, w = 3.5, h = 1.5;
  B.boru([p[0], y0 - 0.5, p[1]], [p[0], U, p[1]], 0.17, GRI, { m: mobil ? 6 : 10, uc: true, G }); B.engel.push([p[0], p[1], p[0] + 0.01, p[1], 0.3]);
  B.kutu(p[0], p[1], 2.1, 1, y0 - 0.4, y0 + 0.2, '#5d5f5e', { U: F.r, ustRenk: '#6a6458' }); // çevresindeki bordürlü ada
  const bas = 1.25, yuz = []; for (const [i, no] of L.h.entries()) { const orta = U - 0.35 - h / 2 - i * (h + 0.06), kv = (a, y, e = 0) => [p[0] + F.r[0] * L.yan * a + on[0] * (0.2 + e), y, p[1] + F.r[1] * L.yan * a + on[2] * (0.2 + e)]; B.boru([p[0], orta, p[1]], kv(bas + w, orta, -0.05), 0.06, GRI, { m: mobil ? 4 : 6, G });
    const K = [kv(bas, orta - h / 2), kv(bas + w, orta - h / 2), kv(bas + w, orta + h / 2), kv(bas, orta + h / 2)]; B.A.cok(K, '#a3a9ab', [-on[0], 0, -on[2]]); const X = K.map((q) => [q[0] + on[0] * 0.02, q[1], q[2] + on[2] * 0.02]); yuz.push({ no, k: L.yan > 0 ? X : [X[1], X[0], X[3], X[2]], n: on }); } // k: gelen sürücünün solundan sağına (sol alt, sağ alt, sağ üst, sol üst)
  // direğin dibinde sarı-siyah engel levhası, üstünde mavi yön dairesi
  const q = (a, y, e = 0) => [p[0] + F.r[0] * a + on[0] * (0.22 + e), y, p[1] + F.r[1] * a + on[2] * (0.22 + e)], c0 = y0 + 0.95; B.A.cok([q(-0.33, c0), q(0.33, c0), q(0.33, c0 + 0.95), q(-0.33, c0 + 0.95)], '#1b1b1a', on, { gece: [SOGUK, 0.05] });
  for (const t of [0.12, 0.52]) { for (const s of [-1, 1]) B.A.cok([q(0, c0 + t + 0.16, 0.01), q(0.3 * s, c0 + t - 0.06, 0.01), q(0.3 * s, c0 + t + 0.14, 0.01), q(0, c0 + t + 0.36, 0.01)], '#e8a818', on, { gece: [SOGUK, 0.08] }); }
  B.A.cok(sirala(mobil ? 8 : 14, (i) => { const a = (i / (mobil ? 8 : 14)) * 2 * Math.PI; return q(0.3 * Math.cos(a), c0 + 1.32 + 0.3 * Math.sin(a), 0.01); }), '#1557a8', on, { gece: [SOGUK, 0.06] }); return yuz;
}
function istinat(B) { // taş kafes duvar + arkasında araziye inen dolgu
  const { Y, A, mobil } = B, F = KUZEY, s0 = DUVAR[0][0], s1 = DUVAR.at(-1)[0], ds = mobil ? 4 : 1, dh = mobil ? 1.25 : 0.5, on = [-F.r[0], 0, -F.r[1]], taban = (s, v) => Y(...F.yer(s, v)), yz = (s, v, y) => { const w = F.yer(s, v); return [w[0], y, w[1]]; }, rast = (a, b) => { const q = Math.sin(a * 12.99 + b * 78.23) * 43758.5; return q - Math.floor(q); };
  const ust = (s) => taban(s, DV) + duvarH(s), kot = (s, v) => { const h = duvarH(s); if (h <= 0 || v < DV) return null; const t = (v - DV) / ARKA; if (t >= 1) return null; const g = taban(s, v); return Math.max(g, g + h * (1 - t) - h * 0.12 * Math.sin(Math.PI * t)); };
  for (let s = s0; s < s1; s += ds) { const a = s, b = Math.min(s1, s + ds), n = Math.max(1, Math.ceil(Math.max(duvarH(a), duvarH(b)) / dh)); for (let i = 0; i < n; i++) { const e = (t, k) => { const y0 = taban(t, DV) - 0.3; return Math.min(ust(t), y0 + (ust(t) - y0) * (k / n)); }, c = mobil ? 0 : (rast(a, i) - 0.5) * 0.09, q = i + 1 === n ? 0 : c; A.cok([yz(a, DV - c, e(a, i)), yz(b, DV - c, e(b, i)), yz(b, DV - q, e(b, i + 1)), yz(a, DV - q, e(a, i + 1))], TAS[Math.floor(rast(i * 3.7, a) * TAS.length)], on); } }
  if (!mobil) for (let s = s0; s < s1; s += 4) { const b = Math.min(s1, s + 4), e = 0.06; A.cok([yz(s, DV + e, taban(s, DV) - 0.3), yz(b, DV + e, taban(b, DV) - 0.3), yz(b, DV + e, ust(b) + 0.02), yz(s, DV + e, ust(s) + 0.02)], '#3a3b39', on); } // derz: girintili çıkıntılı taşların arkasındaki koyu yüz
  // üst kapak, dolgu
  const kS = sirala(Math.ceil((s1 - s0) / (mobil ? 8 : 4)) + 1, (i) => Math.min(s1 - 0.01, s0 + 0.01 + i * (mobil ? 8 : 4))), kV = mobil ? [0, 0.12, 0.45, 0.999] : [0, 0.03, 0.12, 0.28, 0.5, 0.75, 0.999], N = (s, v) => { const e = 1, y = (a, b) => kot(a, b) ?? taban(a, b), gs = (y(Math.min(s1 - 0.01, s + e), v) - y(Math.max(s0 + 0.01, s - e), v)) / (2 * e), gv = (y(s, v + e) - y(s, Math.max(DV, v - e))) / (v - e < DV ? e : 2 * e), n = [-(gs * F.d[0] + gv * F.r[0]), 1, -(gs * F.d[1] + gv * F.r[1])], l = Math.hypot(...n); return n.map((q) => q / l); };
  for (let i = 1; i < kS.length; i++) for (let j = 1; j < kV.length; j++) { const K = [[kS[i - 1], kV[j - 1]], [kS[i], kV[j - 1]], [kS[i], kV[j]], [kS[i - 1], kV[j]]].map(([s, t]) => [s, DV + t * ARKA]); if (K.every(([s]) => duvarH(s) <= 0)) continue; A.cok(K.map(([s, v]) => yz(s, v, (kot(s, v) ?? taban(s, v)) + 0.03)), j === 1 && !mobil ? '#8d8c86' : ['#77694f', '#7f7355', '#72664a'][Math.floor(rast(i, j) * 3)], [0, 1, 0], { nk: j === 1 && !mobil ? null : K.map(([s, v]) => N(s, v)) }); }
  // Tutak yanındaki uç: dik taş yüz ve üstünde inen beton şerit
  { const n = mobil ? 4 : 12, d = [-F.d[0], 0, -F.d[1]], y = (t) => { const v = DV + t * ARKA * 0.998; return (kot(s0 + 0.01, v) ?? taban(s0, v)) + 0.03; }, alt = (t) => taban(s0, DV + t * ARKA * 0.998) - 0.4, v = (t) => DV + t * ARKA * 0.998; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, m = Math.max(1, Math.ceil((y(a) - alt(a)) / (mobil ? 2 : 1))); for (let k = 0; k < m; k++) { const e = (t, q) => alt(t) + ((y(t) - alt(t)) * q) / m; A.cok([yz(s0, v(a), e(a, k)), yz(s0, v(b), e(b, k)), yz(s0, v(b), e(b, k + 1)), yz(s0, v(a), e(a, k + 1))], TAS[Math.floor(rast(i + 9, k) * TAS.length)], d); } A.cok([yz(s0 - 0.12, v(a), y(a) - 0.35), yz(s0 - 0.12, v(b), y(b) - 0.35), yz(s0 - 0.12, v(b), y(b) + 0.08), yz(s0 - 0.12, v(a), y(a) + 0.08)], '#9b9a94', d); A.cok([yz(s0 - 0.12, v(a), y(a) + 0.08), yz(s0 - 0.12, v(b), y(b) + 0.08), yz(s0 + 0.3, v(b), y(b) + 0.08), yz(s0 + 0.3, v(a), y(a) + 0.08)], '#a5a49d', [0, 1, 0]); } }
  const son = DUVAR.findLast(([, h]) => h > 1)[0]; for (let s = s0; s < son; s += 6) B.engel.push([...F.yer(s, DV), ...F.yer(Math.min(son, s + 6), DV), 0.25]); for (let v = DV; v < DV + ARKA * 0.72; v += 6) B.engel.push([...F.yer(s0, v), ...F.yer(s0, v + 6), 0.25]);
  const f = (x, z) => { const [s, v] = F.ters(x, z); return s <= s0 || s >= s1 ? null : kot(s, v); }; f.yer = []; for (let s = s0; s <= s1; s += 6) for (let v = DV; v <= DV + ARKA; v += 6) f.yer.push(F.yer(s, v)); B.yuru.push(f);
}
function kenar(B) { // orta refüjün sol kenarı: alçak koyu bordür ve kırmızı bantlı beyaz dikmeler
  const F = KUZEY, { Y, mobil } = B, v = SOL - 0.4; B.duvar(F.yer(-110, v), F.yer(-16, v), YOL + 0.12, 0.3, '#5a5c5b', { ust: '#6e6f6b', engel: false, adim: mobil ? 16 : 8 });
  for (let s = -108; s < -16; s += mobil ? 12 : 5) { const p = F.yer(s, v - 0.35), y = Y(...p); B.kutu(p[0], p[1], 0.06, 0.05, y - 0.2, y + 1.15, '#e6e6df', { U: F.r }); B.kutu(p[0], p[1], 0.065, 0.055, y + 0.88, y + 1.02, '#b3271e', { U: F.r, gece: [SOGUK, 0.04], ust: false }); }
  // sola dönenlerin iki küçük sinyali (refüjün içinde)
  for (const s of [20, 25.5]) { const p = F.yer(s, SOL - 4.6), y = Y(...p); B.boru([p[0], y - 0.3, p[1]], [p[0], y + 2.6, p[1]], 0.06, GRI, { m: mobil ? 4 : 6, G: B.M }); baslik(B, [p[0], y + 3, p[1]], F, 0.11, null); B.engel.push([p[0], p[1], p[0] + 0.01, p[1], 0.15]); }
}

// ---- mavi tak ----
function tak(B) {
  const { Y } = B, { a, b, h, k } = TAK, L = Math.hypot(b[0] - a[0], b[1] - a[1]), U = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], y0 = Math.max(Y(...a), Y(...b), Y((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) + YOL), M = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], MAVI = '#1f6fc0', KM = '#174f8c', kal = 0.32;
  B.kutu(M[0], M[1], L / 2 + 0.7, kal, y0 + h - k, y0 + h, MAVI, { U, alt: true, ustRenk: KM, gece: [SOGUK, 0.06] }); for (const [p, e] of [[a, 1], [b, -1]]) { B.kutu(p[0], p[1], 0.7, kal, Y(...p) - 0.4, y0 + h - k, MAVI, { U, ust: false }); B.engel.push([p[0] - U[0] * 0.5, p[1] - U[1] * 0.5, p[0] + U[0] * 0.5, p[1] + U[1] * 0.5, kal]);
    const c = [p[0] + U[0] * 0.7 * e, p[1] + U[1] * 0.7 * e], N = [-U[1], U[0]]; for (const s of [-1, 1]) { const q = (u, y) => [c[0] + U[0] * u * e + N[0] * kal * s, y, c[1] + U[1] * u * e + N[1] * kal * s]; B.A.cok([q(0, y0 + h - k), q(1.1, y0 + h - k), q(0, y0 + h - k - 1.1)], MAVI, [N[0] * s, 0, N[1] * s]); } } // köşe takviyesi
  const N = [-U[1], U[0]], yuz = []; for (const s of [-1, 1]) { const q = (u, y) => [M[0] + U[0] * u + N[0] * (kal + 0.02) * s, y, M[1] + U[1] * u + N[1] * (kal + 0.02) * s], w = 3.4, X = [q(-w, y0 + h - k + 0.12), q(w, y0 + h - k + 0.12), q(w, y0 + h - 0.12), q(-w, y0 + h - 0.12)]; yuz.push({ no: 4, k: s < 0 ? [X[1], X[0], X[3], X[2]] : X, n: [N[0] * s, 0, N[1] * s] }); } return yuz;
}

// ---- yazılı yüzler: tek doku (2 × 3 göz) ----
const OK = { sol: (g, x, y) => { g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); ok(g); g.restore(); }, sag: (g, x, y) => { g.save(); g.translate(x, y); g.rotate(Math.PI / 2); ok(g); g.restore(); }, yukari: (g, x, y) => { g.save(); g.translate(x, y); ok(g); g.restore(); } };
function ok(g) { g.beginPath(); g.moveTo(0, -46); g.lineTo(30, -8); g.lineTo(9, -14); g.lineTo(9, 46); g.lineTo(-9, 46); g.lineTo(-9, -14); g.lineTo(-30, -8); g.closePath(); g.fill(); }
function yaziDoku() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 660; const g = c.getContext('2d'); g.textBaseline = 'middle'; const goz = (i, zemin, renk) => { const x = (i % 2) * 512, y = Math.floor(i / 2) * 220; g.fillStyle = zemin; g.fillRect(x, y, 512, 220); g.strokeStyle = renk; g.lineWidth = 6; g.strokeRect(x + 11, y + 11, 490, 198); g.fillStyle = renk; return [x, y]; }, yaz = (t, x, y, b = 74) => { g.font = `600 ${b}px Arial, sans-serif`; try { g.letterSpacing = '5px'; } catch {} g.fillText(t, x, y); };
  let [x, y] = goz(0, '#e7eaea', '#15181a'); OK.sol(g, x + 92, y + 110); yaz('Hamur', x + 190, y + 114); [x, y] = goz(1, '#1259a6', '#f3f6f8'); yaz('Ağrı', x + 48, y + 68); yaz('Erzurum', x + 48, y + 154); OK.yukari(g, x + 440, y + 110);
  [x, y] = goz(2, '#e7eaea', '#15181a'); yaz('Hamur', x + 48, y + 114); OK.sag(g, x + 412, y + 110); [x, y] = goz(3, '#1259a6', '#f3f6f8'); OK.yukari(g, x + 74, y + 110); yaz('Tutak', x + 190, y + 68); yaz('Van', x + 190, y + 154);
  g.fillStyle = '#1f6fc0'; g.fillRect(0, 440, 1024, 220); g.fillStyle = '#f4f7fa'; g.textAlign = 'center'; yaz('HAMUR', 512, 552, 170); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const UV = (no) => (no === 4 ? [0, 0, 1, 1 / 3] : [(no % 2) / 2, 1 - (Math.floor(no / 2) + 1) / 3, (no % 2) / 2 + 0.5, 1 - Math.floor(no / 2) / 3]);
function agKur(P, N, I, ek) { const g = new THREE.BufferGeometry(), o = P.slice(0, 3), Q = P.map((v, i) => v - o[i % 3]); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); for (const [ad, d, n] of ek) g.setAttribute(ad, new THREE.Float32BufferAttribute(d, n)); g.setIndex(I); g.computeBoundingSphere(); return [g, o]; }

export function girisKur(zemin, { mobil = false } = {}) {
  lambalar.length = 0; const yuzler = [], S = bolumKur('hamur_giris', [['kavsak', [1125, -1265], (B) => { portal(B, KUZEY); portal(B, GUNEY); for (const L of LEVHA) yuzler.push(['tabela', ...levhaDirek(B, L)]); istinat(B); kenar(B); }], ['tak', [-73, 10], (B) => { yuzler.push(['tak_yazi', ...tak(B)]); }]], zemin, mobil), ekM = [];
  { const doku = typeof document === 'undefined' ? null : yaziDoku(), m = new THREE.MeshStandardMaterial({ map: doku, roughness: 0.55, emissive: '#ffffff', emissiveMap: doku, emissiveIntensity: 0 }), gruplar = { kavsak: yuzler.filter((y) => y[0] === 'tabela').flatMap((y) => y.slice(1)), tak: yuzler.filter((y) => y[0] !== 'tabela').flatMap((y) => y.slice(1)) }; m.userData.outlineParameters = { visible: false }; ekM.push(m);
    for (const [ad, L] of Object.entries(gruplar)) { const P = [], N = [], T = [], I = []; for (const { no, k, n } of L) { const b = P.length / 3, [u0, v0, u1, v1] = UV(no); for (const q of k) { P.push(...q); N.push(...n); } T.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(b, b + 1, b + 2, b, b + 2, b + 3); } const [g, o] = agKur(P, N, I, [['uv', T, 2]]), a = new THREE.Mesh(g, m); a.name = `hamur_giris_${ad}_yazi`; a.position.set(...o); S.grup.add(a); S.sayi.cizim++; S.sayi.ucgen += I.length / 3; } }
  { const P = [], N = [], C = [], I = [], n = mobil ? 7 : 12, c = new THREE.Color(); for (const [m, on, r, renk] of lambalar) { const b = P.length / 3, u = [-on[2], 0, on[0]]; c.set(renk); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI; P.push(m[0] + u[0] * r * Math.cos(a), m[1] + r * Math.sin(a), m[2] + u[2] * r * Math.cos(a)); N.push(...on); C.push(c.r, c.g, c.b); } for (let i = 1; i + 1 < n; i++) I.push(b, b + i + 1, b + i); }
    const [g, o] = agKur(P, N, I, [['color', C, 3]]), m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), a = new THREE.Mesh(g, m); m.userData.outlineParameters = { visible: false }; a.name = 'hamur_giris_sinyal'; a.position.set(...o); a.onBeforeRender = () => { m.color.setScalar(Math.floor(performance.now() / 550) % 2 ? 1 : 0.16); }; S.grup.add(a); S.sayi.cizim++; S.sayi.ucgen += I.length / 3; }
  S.grup.updateMatrixWorld(true); S.grup.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; }); S.grup.updateMatrixWorld(true); const eski = S.geceAyarla; S.geceAyarla = (g = 0) => { eski(g); for (const m of ekM) m.emissiveIntensity = 0.28 * g; }; S.geceAyarla(0); return S;
}
export const GIRIS_OLCU = { KUZEY, GUNEY, GUNEY2, LEVHA, TAK, DUVAR, DV, ARKA, SOL, SAG }; // deneme betiği için
