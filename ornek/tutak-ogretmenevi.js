// Tutak Öğretmenevi: yuvarlak camlı cephesi kuzeye bakan beş katlı yapı, batısında kafe eki (kodla çizim).
//   OGR_YER | ogrVeri(sehir): dunyaKur'dan önce | ogrBos(x, z) | ogrKur(zemin, { mobil }) → { grup, geceAyarla, sayi, engel, yuruY }
// Kaynak: cephe, renk, yazılar okulun sitesindeki fotoğraftan (tutakogretmenevi.meb.k12.tr, 2026-12); taban ve damdaki güneş panelleri uydudan (2023-04-19, ±1 m); kafe ekinin eni fotoğraftan (uydudan sonra değişmiş).
// TAHMİN: doğu ve arka cephenin pencereleri (drone videosunda seçilmiyor), kafe ekinin derinliği. Boyalı duvar resmi aynen kopyalanmadı, yalnız konusu ve renkleri (gece, tepeler, kitaplar); bakanlık arması ve portreler çizilmedi.
import { bolumKur, cerceve, dunya, icinde, bir, yuz, kotlu, pano, duvarlar, besik, izgara, camKapi, parca, cokgen, pencere, bayrak, TIP, SOGUK, yerAc, tutakMi, duvarAyikla } from './tutak-ortak.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';

const O = [-96, 19], W = cerceve(O, 87), UST = [0, 1, 0], ALT = [0, -1, 0]; // u güneye, v batıya; ön yüz −u
const ANA = [-11.1, -7.4, 11.6, 5.4], EK = [-10.5, 5.3, 5, 14.4], CB = -1, R = 4.6, H = 15.8; // CB, R: yuvarlak çıkmanın ortası ve yarıçapı
const nokta = (r, t) => W(ANA[0] - r * Math.sin(t), CB - r * Math.cos(t)), yon = (t) => { const s = Math.sin(t), c = Math.cos(t); return [-W.U[0] * s - W.V[0] * c, 0, -W.U[1] * s - W.V[1] * c]; }; // t: 0 doğu … π batı
const TABAN = { ana: [...dunya(W, ANA), ...[0, 1, 2, 3, 4, 5, 6].map((i) => nokta(R + 0.4, (Math.PI * i) / 6))], ek: dunya(W, EK) }, ON = dunya(W, [-21, -8, -9, 15]);
const MERCAN = '#d2654c', KREM = '#ece3d4', DUVAR = '#cfc5ba', KOYU = '#33383d', KAT = [0, 3.75, 7.05, 10.15, 13.25];
export const OGR_YER = [{ x: -97, z: 14, r: 22 }];
export const ogrBos = (x, z) => x > -122 && x < -74 && z > -6 && z < 34 && (icinde(x, z, ON) || Object.values(TABAN).some((p) => icinde(x, z, p)));
// Yapının önündeki dar sokak haritada 1–2 m güneyden geçiyor (gerçekte çıkma ile karşı binanın arası ~6 m): iki noktası kuzeye alınır
const KAY = [[-109.87, 0.08, -109.87, -0.6], [-101.12, -0.17, -101.12, -1.35, -93, -0.75]];
function yoluKaydir(sehir) { for (const y of sehir.yollar) for (const [a, b, ...yeni] of KAY) for (let i = 0; i < y.p.length; i += 2) if (Math.hypot(y.p[i] - a, y.p[i + 1] - b) < 0.3) { y.p.splice(i, 2, ...yeni); break; } }
export function ogrVeri(sehir) { // başka ilçede ve ikinci çağrıda iş yapmaz
  if (!tutakMi(sehir) || sehir.tutakOgr) return 0; const n = yerAc(sehir, 'ogr', TABAN), duz = (p) => p.flat().map(bir); duvarAyikla(sehir, ogrBos);
  (sehir.sehirZemin ??= []).push({ p: duz(ON), t: 'otopark' }); (sehir.agacOlculu ??= []).push(duz(ON)); (sehir.mahalleAgac ??= []).push([-76.6, 13.5, 1, 6.2], [-76.2, 45, 1, 7]); yoluKaydir(sehir); sehir.tutakOgr = true; return n;
}

// yarım silindir bant; ic verilirse altı ve üstü o yarıçapa kadar kapanır
function bant(B, r, y0, y1, renk, { ic, tip = TIP.SIVA, n = B.mobil ? 8 : 24 } = {}) {
  const q = (e, t, y) => { const w = nokta(e, t); return [w[0], y, w[1]]; }; for (let i = 0; i < n; i++) { const a = (Math.PI * i) / n, b = (Math.PI * (i + 1)) / n, na = yon(a), nb = yon(b); cokgen(B, [q(r, a, y0), q(r, b, y0), q(r, b, y1), q(r, a, y1)], renk, yon((a + b) / 2), tip, { nk: [na, nb, nb, na] });
    if (ic) { cokgen(B, [q(ic, a, y0), q(ic, b, y0), q(r, b, y0), q(r, a, y0)], renk, ALT, tip); cokgen(B, [q(ic, a, y1), q(ic, b, y1), q(r, b, y1), q(r, a, y1)], renk, UST, tip); } }
}
const camBant = (B, r, y0, y1) => { const n = B.mobil ? 8 : 12; for (let i = 0; i < n; i++) { const F = yuz(nokta(r, (Math.PI * i) / n), nokta(r, (Math.PI * (i + 1)) / n)); camKapi(B, F, 0, F.L, y0, y1, { kanat: F.L, cerceve: '#4a5055', stil: 1, o: 0 }); } };

let ON_YUZ = null; // levhaların yerleri: çizimden sonra levhaKur okur
function yapi(B) {
  const { y0 } = kotlu(B, dunya(W, ANA)), L = duvarlar(B, dunya(W, ANA), y0, H, DUVAR, { borusuz: true }), on = L[3], y = (h) => y0 + h;
  // doğu, arka, batı pencereleri (batıda kafe ekinin arkasında kalanlar yok)
  izgara(B, L[2], { kat: 5, kh: 3.1, n: 7, P: L[2].L / 7, pay: 0, w: 1.15, h: 1.35, alt: 1.15, sove: KREM, stil: 0 }); izgara(B, L[1], { kat: 5, kh: 3.1, n: 4, P: L[1].L / 4, pay: 0, w: 1.15, h: 1.35, alt: 1.15, sove: KREM, stil: 0 });
  izgara(B, L[0], { kat: 5, kh: 3.1, n: 7, P: L[0].L / 7, pay: 0, w: 1.15, h: 1.35, alt: 1.15, sove: KREM, stil: 0, atla: (s, k) => k < 3 && s < 16.8 }); for (const F of L) pano(B, F, 0, F.L, y0, y(0.5), '#8f867c', 0.03);
  // köşelerde dişli krem taş, iki yatay silme
  for (const [F, uc] of [[on, 0], [on, 1], [L[2], 1], [L[0], 0]]) if (B.mobil) pano(B, F, uc ? F.L - 0.32 : 0, uc ? F.L : 0.32, y0 + 0.5, y(H), KREM, 0.03); else for (let k = 0; k < 24; k++) { const g = k & 1 ? 0.24 : 0.44, h = 0.5 + k * 0.64; pano(B, F, uc ? F.L - g : 0, uc ? F.L : g, y(h), y(Math.min(H, h + 0.6)), KREM, 0.035); }
  for (const h of [6.8, 12.4]) for (const [a, b] of [[0, 1.8], [on.L - 1.8, on.L]]) parca(B, on, a, b, y(h), y(h + 0.16), KREM, 0.07);
  besik(B, [W(ANA[2], ANA[3]), W(ANA[2], ANA[1]), W(ANA[0], ANA[1]), W(ANA[0], ANA[3])], y(H), 2, '#8a4a45', '#5f3431', { sacak: 0.4, duvar: DUVAR });
  // damda sekiz sıra güneş paneli, iki eğimde
  { const g = (ANA[3] - ANA[1]) / 2, vo = (ANA[3] + ANA[1]) / 2, q = (u, v, e) => { const w = W(u, v); return [w[0], y(H) + 2 * (1 - Math.abs(v - vo) / g) + e, w[1]]; }; for (let k = 0; k < 8; k++) for (const s of [-1, 1]) { const u = -8.2 + k * 2.1, N = [q(u, vo + s * 0.5, 0.2), q(u + 1.65, vo + s * 0.5, 0.2), q(u + 1.65, vo + s * 4.7, 0.2), q(u, vo + s * 4.7, 0.2)]; B.M.cok(N, '#1d2a3f', UST);
    if (!B.mobil) { for (let j = 1; j < 4; j++) { const v = 0.5 + j * 1.05; B.M.cok([q(u, vo + s * v, 0.22), q(u + 1.65, vo + s * v, 0.22), q(u + 1.65, vo + s * (v + 0.05), 0.22), q(u, vo + s * (v + 0.05), 0.22)], '#aeb7bf', UST); } B.M.cok([q(u + 0.8, vo + s * 0.5, 0.22), q(u + 0.85, vo + s * 0.5, 0.22), q(u + 0.85, vo + s * 4.7, 0.22), q(u + 0.8, vo + s * 4.7, 0.22)], '#aeb7bf', UST); } } }
  // yuvarlak çıkma: zeminde koyu cam ve mercan etek; üstünde dört kat cam, aralarında mercan parapet ve krem bilezik
  bant(B, R + 0.02, y0 - 0.5, y(1.2), MERCAN); camBant(B, R - 0.02, y(1.2), y(KAT[1] - 0.1)); bant(B, R + 0.14, y(KAT[1] - 0.2), y(KAT[1]), KREM, { ic: R - 0.1 }); bant(B, R + 0.04, y(KAT[1]), y(5.05), MERCAN, { ic: R - 0.1 }); camBant(B, R - 0.02, y(5.05), y(KAT[2] - 0.3));
  for (const k of [2, 3, 4]) { const t = KAT[k], son = k === 4 ? 16.25 : KAT[k + 1] - 0.34; bant(B, R + 0.62, y(t - 0.36), y(t - 0.05), KREM, { ic: R - 0.1 }); bant(B, R + 0.5, y(t - 0.05), y(t + 1.2), MERCAN, { ic: R - 0.1 }); camBant(B, R + (k === 4 ? 0.12 : 0), y(t + 1.2), y(son)); }
  { bant(B, R + 0.62, y(16.2), y(16.5), KOYU, { ic: R - 0.1, tip: TIP.METAL }); const n = B.mobil ? 8 : 24, N = Array.from({ length: n + 1 }, (_, i) => { const w = nokta(R + 0.6, (Math.PI * i) / n); return [w[0], y(16.5), w[1]]; }); cokgen(B, N, '#8f9293', UST, TIP.METAL); const a = nokta(R + 0.6, 0), b = nokta(R + 0.6, Math.PI); cokgen(B, [[a[0], y(H), a[1]], [b[0], y(H), b[1]], [b[0], y(16.5), b[1]], [a[0], y(16.5), a[1]]], DUVAR, [W.U[0], 0, W.U[1]]); }
  for (const s of [-1, 1]) { const p = nokta(R + 0.3, Math.PI / 2 + s * 0.56); B.boru([p[0], y(KAT[1] - 0.05), p[1]], [p[0], y(KAT[2] - 0.3), p[1]], 0.2, '#c8402f', { m: B.mobil ? 5 : 12 }); }
  { const n = 6; for (let i = 0; i < n; i++) B.engel.push([...nokta(R, (Math.PI * i) / n), ...nokta(R, (Math.PI * (i + 1)) / n), 0.2]); }
  // giriş: düz gri-mavi takı, camlı çift kapı, iki yanda koyu pano
  const PU = ANA[0] - R - 0.4, pf = yuz(W(PU, CB - 2.95), W(PU, CB + 2.95)); B.kutu(...W(PU + 0.9, CB), 0.9, 2.95, y0 - 0.5, y(3.85), '#93a4b1', { U: W.U, ustRenk: '#7f8d98' }); for (const [a, b] of [[0.55, 1.9], [4, 5.35]]) { parca(B, pf, a - 0.07, b + 0.07, y(0.12), y(2.52), '#b8c5ce', 0.03); parca(B, pf, a, b, y(0.2), y(2.45), '#2c3237', 0.05, TIP.PVC); } camKapi(B, pf, 2.05, 3.85, y0, y(2.45), { cerceve: '#aebfca', kanat: 0.9 }); B.engel.push([...W(PU, CB - 2.95), ...W(PU, CB + 2.95), 0.2]); B.lamba.push([...W(PU - 1, CB)].flatMap((v, i) => (i ? [y(3), v] : [v])));
  // önünde alçak yuvarlak sahanlık
  { const r = R + 2.1, n = B.mobil ? 8 : 20, N = Array.from({ length: n + 1 }, (_, i) => { const w = nokta(r, (Math.PI * i) / n); return [w[0], y0 - 0.02, w[1]]; }); bant(B, r, y0 - 0.9, y0 - 0.02, '#8d877d'); cokgen(B, N, '#aaa49a', UST); const o = W(ANA[0], CB), f = (x, z) => (Math.hypot(x - o[0], z - o[1]) < r && (x - o[0]) * W.U[0] + (z - o[1]) * W.U[1] < 0 ? y0 - 0.02 : null); f.yer = [o, W(ANA[0] - 5, CB)]; B.yuru.push(f); }
  // kafe eki: tek yana eğimli dam, kömür rengi alınlık, mercan kuşak, bant pencere
  const E = duvarlar(B, dunya(W, EK), y0, 7.6, DUVAR, { borusuz: true }), F = E[3], hB = 9.15, hS = 7.85, q = (u, v, h) => { const w = W(u, v); return [w[0], y(h), w[1]]; }; pano(B, F, 0, F.L, y(3.65), y(7.6), MERCAN, 0.03); camKapi(B, F, 1.65, 8, y(4.35), y(6.5), { cerceve: '#3f4549', kanat: 1.27, o: 0.07 }); pencere(B, F, 8.25, y(1.6), 0.8, 0.6, { stil: 1, sove: KREM }); parca(B, F, 0, F.L, y(3.58), y(3.7), KREM, 0.06);
  cokgen(B, [F.P(0, y(6.62), 0.12), F.P(F.L, y(6.62), 0.12), F.P(F.L, y(hS - 0.08), 0.12), F.P(0, y(hB - 0.08), 0.12)], KOYU, F.n, TIP.PVC); cokgen(B, [F.P(0, y(6.62), 0), F.P(F.L, y(6.62), 0), F.P(F.L, y(6.62), 0.12), F.P(0, y(6.62), 0.12)], KOYU, ALT, TIP.PVC);
  { const a = EK[0] - 0.35, b = EK[2] + 0.3, c = EK[3] + 0.3, N = [q(a, 5.4, hB), q(b, 5.4, hB), q(b, c, hS), q(a, c, hS)]; cokgen(B, N, '#8f3a38', UST, TIP.SAC); cokgen(B, N.map((p) => [p[0], p[1] - 0.14, p[2]]), '#c9c4ba', ALT, TIP.PVC); for (const [i, j, d] of [[0, 3, [-W.U[0], 0, -W.U[1]]], [3, 2, [W.V[0], 0, W.V[1]]], [2, 1, [W.U[0], 0, W.U[1]]]]) cokgen(B, [N[i], N[j], [N[j][0], N[j][1] - 0.14, N[j][2]], [N[i][0], N[i][1] - 0.14, N[i][2]]], '#a33136', d, TIP.METAL); const G = E[1]; cokgen(B, [G.P(0, y(7.6)), G.P(G.L, y(7.6)), G.P(G.L, y(hB - 0.1)), G.P(0, y(hS - 0.1))], DUVAR, G.n); }
  izgara(B, E[0], { kat: 2, kh: 3.7, n: 4, P: E[0].L / 4, pay: 0, w: 1.3, h: 1.3, alt: 1.6, sove: KREM, stil: 1 });
  // batıda demir kapı ve taş ayak, önde bayrak
  { const a = W(EK[0] + 0.5, EK[3] + 0.1), b = W(EK[0] + 0.5, EK[3] + 3.1), yb = B.Y(...a), n = B.mobil ? 5 : 16; B.kutu(...W(EK[0] + 0.5, EK[3] + 3.4), 0.3, 0.3, yb - 0.4, yb + 2, '#cfc6b8', { U: W.U }); B.duvar(W(EK[0] + 0.5, EK[3] + 3.7), W(EK[0] + 0.4, EK[3] + 6), 1, 0.25, '#cfc6b8'); for (let i = 0; i <= n; i++) { const p = W(EK[0] + 0.5, EK[3] + 0.1 + (3 * i) / n); B.kutu(...p, 0.02, 0.02, yb + 0.1, yb + 1.85, '#2e3134', { U: W.U, ust: false, G: B.M }); } for (const h of [0.15, 1.75]) B.kutu(...W(EK[0] + 0.5, EK[3] + 1.6), 0.025, 1.5, yb + h, yb + h + 0.06, '#2e3134', { U: W.U, G: B.M }); B.engel.push([...a, ...b, 0.12]); }
  const bp = W(-14.9, 5); bayrak(B, bp, 7.4, 1.15, 2.85); B.engel.push([...bp, bp[0] + 0.01, bp[1], 0.75]); ON_YUZ = { on, F, pf, y };
}

const desen = (g, w, h) => { dolgu(g, '#a45a4c', 0, 0, w, h); g.strokeStyle = '#ead9cb'; g.lineWidth = 3; const b = w / 2; for (let j = 0; j * b < h + b; j++) for (let i = 0; i < 2; i++) { const x = (i + 0.5) * b, y = (j + 0.5) * b, r = b * 0.46; g.beginPath(); for (let k = 0; k <= 8; k++) { const a = (k * Math.PI) / 4 + Math.PI / 8; g[k ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + r * Math.sin(a)); } g.stroke(); g.beginPath(); g.moveTo(x - r * 0.6, y); g.lineTo(x, y - r * 0.6); g.lineTo(x + r * 0.6, y); g.lineTo(x, y + r * 0.6); g.closePath(); g.stroke(); } g.strokeRect(2, 2, w - 4, h - 4); };
function resim(g, w, h) { // gece göğü, ay, tepeler, kitaptan kuleler; iki yanda açılan perde
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#142c55'); q.addColorStop(1, '#2b5583'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) dolgu(g, i % 4 ? '#c8d8ea' : '#ffffff', (i * 97.3) % w, (i * 53.7) % (h * 0.6), 2.5, 2.5);
  g.fillStyle = '#e9ebe6'; g.beginPath(); g.arc(w * 0.27, h * 0.24, h * 0.14, 0, 7); g.fill(); g.fillStyle = '#c9cdc9'; for (const [x, y, r] of [[0.25, 0.2, 0.03], [0.29, 0.28, 0.022], [0.275, 0.17, 0.015]]) { g.beginPath(); g.arc(w * x, h * y, h * r, 0, 7); g.fill(); }
  for (const [renk, t, s] of [['#2f6f4e', 0.66, 0.9], ['#3f8a56', 0.78, 2.1]]) { g.fillStyle = renk; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * (t + 0.09 * Math.sin((x / w) * 6 + s * 2))); g.lineTo(w, h); g.fill(); }
  const K = ['#d8412f', '#e6b33c', '#e9e2d0', '#c9542c', '#3a7fb0', '#7a2f3a']; for (const [x, n, e] of [[0.33, 6, 0.1], [0.44, 8, 0.12], [0.56, 5, 0.11]]) for (let i = 0; i < n; i++) dolgu(g, K[(i + n) % 6], w * x + (i % 3) * 5, h * 0.8 - (i + 1) * h * 0.055, w * e, h * 0.05);
  for (const [a, s] of [[0, 1], [w, -1]]) { g.fillStyle = '#b9bcc0'; g.beginPath(); g.moveTo(a, 0); g.lineTo(a + s * w * 0.09, 0); g.quadraticCurveTo(a + s * w * 0.075, h * 0.55, a + s * w * 0.025, h * 0.72); g.lineTo(a + s * w * 0.06, h); g.lineTo(a, h); g.fill(); g.strokeStyle = '#8d9196'; g.lineWidth = 2; for (const k of [0.02, 0.045, 0.065]) { g.beginPath(); g.moveTo(a + s * w * k, 0); g.lineTo(a + s * w * k * 0.4, h * 0.7); g.stroke(); } }
}
const fincan = (g, x, y, b) => { g.strokeStyle = g.fillStyle = '#f2f2ee'; g.lineWidth = b * 0.09; g.beginPath(); g.moveTo(x, y); g.lineTo(x + b * 0.7, y); g.quadraticCurveTo(x + b * 0.68, y + b * 0.55, x + b * 0.35, y + b * 0.55); g.quadraticCurveTo(x + b * 0.02, y + b * 0.55, x, y); g.fill(); g.beginPath(); g.arc(x + b * 0.74, y + b * 0.2, b * 0.14, -1.5, 1.8); g.stroke(); g.fillRect(x - b * 0.1, y + b * 0.62, b * 0.9, b * 0.07); for (const k of [0.22, 0.45]) { g.beginPath(); g.moveTo(x + b * k, y - b * 0.1); g.quadraticCurveTo(x + b * (k + 0.1), y - b * 0.25, x + b * k, y - b * 0.4); g.stroke(); } };
const levhalar = ({ on, F, pf, y }) => [
  { F: pf, s: [0.05, 5.85], y: [y(2.6), y(3.8)], o: 0.03, px: [640, 132], ciz: (g, w, h) => { dolgu(g, '#9aabb8', 0, 0, w, h); for (let i = 1; i < 6; i++) dolgu(g, '#7f909d', 0, (h * i) / 6, w, 2); yazi(g, 'TUTAK', w / 2, 30, 34, '#39424a', { ara: 5 }); yazi(g, 'ÖĞRETMENEVİ', w / 2, 88, 74, '#2f373e', { en: w - 30, ara: 4 }); } },
  { F: on, s: [-0.35, 1.75], y: [y(4), y(5)], o: 0.3, px: [336, 160], ciz: (g, w, h) => { dolgu(g, '#2b5688', 0, 0, w, h); g.strokeStyle = '#dfe7ef'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); ['T.C.', 'AĞRI - TUTAK', 'ÖĞRETMENEVİ VE', 'A.S.O. MÜDÜRLÜĞÜ'].forEach((t, i) => yazi(g, t, w / 2, 27 + i * 36, i ? 32 : 24, '#f4f6f8', { en: w - 28 })); } },
  { F, s: [0.4, 7.9], y: [y(6.72), y(7.62)], o: 0.15, px: [768, 92], ciz: (g, w, h) => { dolgu(g, KOYU, 0, 0, w, h); fincan(g, 14, 42, 56); yazi(g, 'ÖĞRETMENEVİ KAFE', 88, h / 2 + 4, 76, '#f2f2ee', { hiza: 'left', en: w - 100, ara: 3 }); } },
  { F, s: [0.1, 6.9], y: [y(0.15), y(3.5)], o: 0.05, px: [900, 440], ciz: resim, isiksiz: true },
  ...[[0.72, 1.36], [on.L - 1.36, on.L - 0.72]].map((s) => ({ F: on, s, y: [y(7.05), y(11.6)], o: 0.05, px: [60, 420], ciz: desen, isiksiz: true })),
];
export const ogrKur = (zemin, { mobil = false } = {}) => { const A = bolumKur('tutak_ogretmenevi', [['yapi', O, yapi]], zemin, mobil); return levhaKur(A, 'tutak_ogretmenevi', O, zemin, levhalar(ON_YUZ), { mobil, boy: 704 }); };
export const OGR_OLCU = { TABAN, YURU: [[W(-22, -1), W(-17.2, -1)], [W(-20, 6), W(-20, 13)]] };
